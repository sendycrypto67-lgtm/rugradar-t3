//! Pure risk-policy logic for the RugRadar T3 TEE contract.
//!
//! No host calls in this file: it is unit-testable natively with
//! `cargo test` and mirrors `src/scorer.js` exactly (same weights, same
//! bands, same verdict rule). If you change a weight here, change it in
//! `src/scorer.js` too.
//!
//! The policy is private. `evaluate` returns only booleans, a score band
//! and a verdict, never a policy value.

use serde::{Deserialize, Serialize};

pub const POLICY_MAP_TAIL: &str = "rugradar-policy";

/// A user's private risk policy. Sealed in the tenant map, never returned
/// to any caller. Taxes and holder shares are basis points
/// (100 bps is 1 percent), liquidity is USD.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Policy {
    pub max_buy_tax_bps: u64,
    pub max_sell_tax_bps: u64,
    pub max_top_holder_bps: u64,
    #[serde(default = "default_true")]
    pub require_not_honeypot: bool,
    pub min_liquidity_usd: f64,
}

fn default_true() -> bool {
    true
}

/// Public token signals supplied in the `check` input. Same shape as the
/// object built by `src/scorer.js` `toSignals`.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Signals {
    pub is_honeypot: bool,
    pub cannot_sell_all: bool,
    pub buy_tax_bps: u64,
    pub sell_tax_bps: u64,
    pub is_mintable: bool,
    pub hidden_owner: bool,
    pub is_proxy: bool,
    pub top_holder_bps: u64,
    pub creator_bps: u64,
    pub liquidity_usd: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Answers {
    pub not_honeypot: bool,
    pub can_sell_all: bool,
    pub buy_tax_ok: bool,
    pub sell_tax_ok: bool,
    pub top_holder_ok: bool,
    pub liquidity_ok: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Evaluation {
    pub acceptable: bool,
    pub risk_score: u64,
    pub trust_score: u64,
    pub grade: String,
    pub verdict: String,
    pub answers: Answers,
}

pub fn validate_policy(policy: &Policy) -> Result<(), String> {
    if policy.max_buy_tax_bps > 10_000 {
        return Err("max_buy_tax_bps must be 0-10000".to_string());
    }
    if policy.max_sell_tax_bps > 10_000 {
        return Err("max_sell_tax_bps must be 0-10000".to_string());
    }
    if policy.max_top_holder_bps > 10_000 {
        return Err("max_top_holder_bps must be 0-10000".to_string());
    }
    if !policy.min_liquidity_usd.is_finite() || policy.min_liquidity_usd < 0.0 {
        return Err("min_liquidity_usd must be 0 or more".to_string());
    }
    Ok(())
}

/// Only the user themself may write or delete their policy. Refused on a
/// delegated call, so an agent can never overwrite the policy it is being
/// judged against. Returns the storage key: hex of the calling user DID.
pub fn self_only_key(calling: Option<&[u8]>, delegated: bool) -> Result<Vec<u8>, String> {
    if delegated {
        return Err("delegated calls cannot write policies".to_string());
    }
    calling
        .map(|did| hex::encode(did).into_bytes())
        .ok_or_else(|| "no calling user DID".to_string())
}

/// The record of whoever is being acted for. On an agent call, the user
/// who granted it. The agent cannot name anyone else.
pub fn subject_key(calling: Option<&[u8]>) -> Result<Vec<u8>, String> {
    calling
        .map(|did| hex::encode(did).into_bytes())
        .ok_or_else(|| "no calling user DID".to_string())
}

// Risk score 0-100, same rule as src/scorer.js riskScore and
// token-check-bot/goplus.py _risk_score: honeypot or cannot_sell_all is
// 100 at once. Other findings add points: mintable 25, hidden owner 20,
// proxy 20, tax above 10 percent (1000 bps) 15 per side, top holder above
// 10 percent 10, creator above 10 percent 10. Capped at 100.
pub fn risk_score(signals: &Signals) -> u64 {
    if signals.is_honeypot || signals.cannot_sell_all {
        return 100;
    }
    let mut score: u64 = 0;
    if signals.is_mintable {
        score += 25;
    }
    if signals.hidden_owner {
        score += 20;
    }
    if signals.is_proxy {
        score += 20;
    }
    if signals.buy_tax_bps > 1000 {
        score += 15;
    }
    if signals.sell_tax_bps > 1000 {
        score += 15;
    }
    if signals.top_holder_bps > 1000 {
        score += 10;
    }
    if signals.creator_bps > 1000 {
        score += 10;
    }
    score.min(100)
}

pub fn grade_for(trust: u64) -> String {
    if trust >= 80 {
        "A".to_string()
    } else if trust >= 60 {
        "B".to_string()
    } else if trust >= 40 {
        "C".to_string()
    } else {
        "D".to_string()
    }
}

// Verdict, same rule as src/scorer.js verdictParts: BAHAYA if honeypot or
// cannot_sell_all, WASPADA if a tax is above 10 percent, mintable, hidden
// owner, or proxy, otherwise AMAN.
pub fn verdict_for(signals: &Signals) -> String {
    if signals.is_honeypot || signals.cannot_sell_all {
        "BAHAYA".to_string()
    } else if signals.buy_tax_bps > 1000
        || signals.sell_tax_bps > 1000
        || signals.is_mintable
        || signals.hidden_owner
        || signals.is_proxy
    {
        "WASPADA".to_string()
    } else {
        "AMAN".to_string()
    }
}

/// Evaluate one token against a sealed policy. Only booleans, a score
/// band and a verdict come back, never the policy itself.
pub fn evaluate(policy: &Policy, signals: &Signals) -> Evaluation {
    let risk = risk_score(signals);
    let trust = 100 - risk;
    let answers = Answers {
        not_honeypot: !policy.require_not_honeypot || !signals.is_honeypot,
        can_sell_all: !signals.cannot_sell_all,
        buy_tax_ok: signals.buy_tax_bps <= policy.max_buy_tax_bps,
        sell_tax_ok: signals.sell_tax_bps <= policy.max_sell_tax_bps,
        top_holder_ok: signals.top_holder_bps <= policy.max_top_holder_bps,
        liquidity_ok: signals.liquidity_usd >= policy.min_liquidity_usd,
    };
    let acceptable = answers.not_honeypot
        && answers.can_sell_all
        && answers.buy_tax_ok
        && answers.sell_tax_ok
        && answers.top_holder_ok
        && answers.liquidity_ok;
    Evaluation {
        acceptable,
        risk_score: risk,
        trust_score: trust,
        grade: grade_for(trust),
        verdict: verdict_for(signals),
        answers,
    }
}
