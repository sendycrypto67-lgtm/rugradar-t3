//! Native tests for the risk-policy logic (run with `cargo test`).
//! These mirror test/scorer.test.js, the same cases, the same expectations.

use rugradar_policy::logic::{evaluate, grade_for, risk_score, verdict_for, Policy, Signals};

fn policy() -> Policy {
    Policy {
        max_buy_tax_bps: 1000,
        max_sell_tax_bps: 1000,
        max_top_holder_bps: 1000,
        require_not_honeypot: true,
        min_liquidity_usd: 1000.0,
    }
}

fn clean() -> Signals {
    Signals {
        is_honeypot: false,
        cannot_sell_all: false,
        buy_tax_bps: 0,
        sell_tax_bps: 0,
        is_mintable: false,
        hidden_owner: false,
        is_proxy: false,
        top_holder_bps: 200,
        creator_bps: 100,
        liquidity_usd: 50000.0,
    }
}

#[test]
fn clean_token_is_acceptable_with_trust_100_grade_a() {
    let ev = evaluate(&policy(), &clean());
    assert!(ev.acceptable);
    assert_eq!(ev.risk_score, 0);
    assert_eq!(ev.trust_score, 100);
    assert_eq!(ev.grade, "A");
    assert_eq!(ev.verdict, "AMAN");
}

#[test]
fn honeypot_is_rejected_with_risk_100() {
    let mut s = clean();
    s.is_honeypot = true;
    let ev = evaluate(&policy(), &s);
    assert!(!ev.acceptable);
    assert!(!ev.answers.not_honeypot);
    assert_eq!(ev.risk_score, 100);
    assert_eq!(ev.trust_score, 0);
    assert_eq!(ev.grade, "D");
    assert_eq!(ev.verdict, "BAHAYA");
}

#[test]
fn cannot_sell_all_is_rejected_with_risk_100() {
    let mut s = clean();
    s.cannot_sell_all = true;
    let ev = evaluate(&policy(), &s);
    assert!(!ev.acceptable);
    assert!(!ev.answers.can_sell_all);
    assert_eq!(risk_score(&s), 100);
    assert_eq!(verdict_for(&s), "BAHAYA");
}

#[test]
fn buy_tax_above_policy_is_rejected_with_risk_15() {
    let mut s = clean();
    s.buy_tax_bps = 1500;
    let ev = evaluate(&policy(), &s);
    assert!(!ev.acceptable);
    assert!(!ev.answers.buy_tax_ok);
    assert_eq!(ev.risk_score, 15);
    assert_eq!(ev.trust_score, 85);
    assert_eq!(ev.grade, "A");
    assert_eq!(ev.verdict, "WASPADA");
}

#[test]
fn mintable_hidden_owner_proxy_is_risk_65() {
    let mut s = clean();
    s.is_mintable = true;
    s.hidden_owner = true;
    s.is_proxy = true;
    assert_eq!(risk_score(&s), 65);
    assert_eq!(grade_for(100 - 65), "D");
    assert_eq!(verdict_for(&s), "WASPADA");
}

#[test]
fn both_taxes_above_10_percent_is_risk_30() {
    let mut s = clean();
    s.buy_tax_bps = 1100;
    s.sell_tax_bps = 2000;
    assert_eq!(risk_score(&s), 30);
}

#[test]
fn top_holder_above_policy_is_rejected_with_risk_10() {
    let mut s = clean();
    s.top_holder_bps = 2000;
    let ev = evaluate(&policy(), &s);
    assert!(!ev.acceptable);
    assert!(!ev.answers.top_holder_ok);
    assert_eq!(ev.risk_score, 10);
}

#[test]
fn low_liquidity_is_rejected() {
    let mut s = clean();
    s.liquidity_usd = 500.0;
    let ev = evaluate(&policy(), &s);
    assert!(!ev.acceptable);
    assert!(!ev.answers.liquidity_ok);
}

#[test]
fn tax_at_exactly_10_percent_is_not_a_warning() {
    let mut s = clean();
    s.buy_tax_bps = 1000;
    s.sell_tax_bps = 1000;
    assert_eq!(risk_score(&s), 0);
    assert_eq!(verdict_for(&s), "AMAN");
}
