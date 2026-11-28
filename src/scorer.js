// RugRadar trust scoring, ported exactly from token-check-bot/goplus.py.
// Pure function, no I/O, no network. The same weights and bands are
// implemented in tee-contract/src/logic.rs. Change them in both places,
// or the TEE score and the local score diverge.
//
// GoPlus info shape (fields used here):
// {
//   is_honeypot: "1" | "0", cannot_sell_all: "1" | "0",
//   buy_tax: number, sell_tax: number,
//   is_mintable: "1" | "0", hidden_owner: "1" | "0", is_proxy: "1" | "0",
//   holders: [{ percent: number, is_locked: boolean }],
//   creator_percent: number, holder_count: number,
//   token_name: string, token_symbol: string
// }

export function flag(info, key) {
  return String(info?.[key]) === "1";
}

export function num(info, key) {
  const v = Number(info?.[key] ?? 0);
  return Number.isFinite(v) ? v : 0;
}

export function topHolderPercent(info) {
  let top = 0;
  for (const h of info?.holders ?? []) {
    const pct = Number(h?.percent ?? 0);
    if (Number.isFinite(pct) && pct > top) top = pct;
  }
  return top;
}

const REASON_TEXT = {
  honeypot: "This token is a honeypot, buyers cannot sell.",
  cannot_sell_all: "This token cannot be fully sold.",
  high_buy_tax: (v) => `Buy tax is high: ${v} percent.`,
  high_sell_tax: (v) => `Sell tax is high: ${v} percent.`,
  mintable: "The owner can mint more tokens.",
  hidden_owner: "The contract owner is hidden.",
  proxy: "The contract uses a proxy, its logic can be changed.",
};

// Verdict codes are product labels, kept in Indonesian for compatibility
// with the live TEE contract (tee-contract/src/logic.rs returns the same
// codes). Their English meanings: AMAN is SAFE, WASPADA is WATCH OUT,
// BAHAYA is DANGER. Do not rename the codes, the TEE contract and its
// registered contract id depend on them.
//
// Verdict, same rule as goplus.py _verdict_parts:
// BAHAYA if honeypot or cannot_sell_all.
// WASPADA if buy or sell tax above 10 percent, mintable, hidden owner,
// or proxy. Otherwise AMAN.
export function verdictParts(info) {
  const parts = [];
  if (flag(info, "is_honeypot")) parts.push({ key: "honeypot" });
  if (flag(info, "cannot_sell_all")) parts.push({ key: "cannot_sell_all" });
  if (parts.length > 0) return { verdict: "BAHAYA", parts };
  const buyTax = num(info, "buy_tax");
  const sellTax = num(info, "sell_tax");
  if (buyTax > 10) parts.push({ key: "high_buy_tax", value: buyTax });
  if (sellTax > 10) parts.push({ key: "high_sell_tax", value: sellTax });
  if (flag(info, "is_mintable")) parts.push({ key: "mintable" });
  if (flag(info, "hidden_owner")) parts.push({ key: "hidden_owner" });
  if (flag(info, "is_proxy")) parts.push({ key: "proxy" });
  if (parts.length > 0) return { verdict: "WASPADA", parts };
  return { verdict: "AMAN", parts };
}

export function verdict(info) {
  const { verdict: code, parts } = verdictParts(info);
  const reasons = parts.map((p) => {
    const text = REASON_TEXT[p.key];
    return typeof text === "function" ? text(p.value) : text;
  });
  return { verdict: code, reasons };
}

// Risk score 0-100, same rule as goplus.py _risk_score:
// honeypot or cannot_sell_all is 100 at once. Other findings add points:
// mintable 25, hidden owner 20, proxy 20, tax above 10 percent 15 per
// side, top holder above 10 percent 10, creator above 10 percent 10.
// Score is capped at 100.
export function riskScore(info) {
  if (flag(info, "is_honeypot") || flag(info, "cannot_sell_all")) return 100;
  let score = 0;
  if (flag(info, "is_mintable")) score += 25;
  if (flag(info, "hidden_owner")) score += 20;
  if (flag(info, "is_proxy")) score += 20;
  if (num(info, "buy_tax") > 10) score += 15;
  if (num(info, "sell_tax") > 10) score += 15;
  if (topHolderPercent(info) > 10) score += 10;
  if (num(info, "creator_percent") > 10) score += 10;
  return Math.min(score, 100);
}

export function gradeFor(trust) {
  if (trust >= 80) return "A";
  if (trust >= 60) return "B";
  if (trust >= 40) return "C";
  return "D";
}

// Full score card for one token. Trust score is 100 minus risk.
export function scoreToken(info) {
  const risk = riskScore(info);
  const trust = 100 - risk;
  const { verdict: verdictCode, reasons } = verdict(info);
  return {
    verdict: verdictCode,
    reasons,
    risk,
    trust,
    grade: gradeFor(trust),
    buyTax: num(info, "buy_tax"),
    sellTax: num(info, "sell_tax"),
    isHoneypot: flag(info, "is_honeypot"),
    cannotSellAll: flag(info, "cannot_sell_all"),
    isMintable: flag(info, "is_mintable"),
    hiddenOwner: flag(info, "hidden_owner"),
    isProxy: flag(info, "is_proxy"),
    topHolderPercent: topHolderPercent(info),
    creatorPercent: num(info, "creator_percent"),
    holderCount: num(info, "holder_count"),
    tokenName: info?.token_name ?? null,
    tokenSymbol: info?.token_symbol ?? null,
  };
}

// Convert GoPlus info plus DexScreener market data into the signal shape
// the TEE contract check function expects (see tee-contract/src/logic.rs).
// Taxes and holder shares are converted to basis points (100 bps = 1 percent).
export function toSignals(info, market) {
  return {
    is_honeypot: flag(info, "is_honeypot"),
    cannot_sell_all: flag(info, "cannot_sell_all"),
    buy_tax_bps: Math.round(num(info, "buy_tax") * 100),
    sell_tax_bps: Math.round(num(info, "sell_tax") * 100),
    is_mintable: flag(info, "is_mintable"),
    hidden_owner: flag(info, "hidden_owner"),
    is_proxy: flag(info, "is_proxy"),
    top_holder_bps: Math.round(topHolderPercent(info) * 100),
    creator_bps: Math.round(num(info, "creator_percent") * 100),
    liquidity_usd: Number(market?.liquidity_usd ?? 0) || 0,
  };
}
