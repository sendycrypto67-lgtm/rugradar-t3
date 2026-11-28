// Unit tests for src/scorer.js, mirroring token-check-bot/goplus.py.
// Run: node --test test/scorer.test.js
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { riskScore, scoreToken, toSignals, verdict } from "../src/scorer.js";

const clean = {
  is_honeypot: "0",
  cannot_sell_all: "0",
  buy_tax: "0",
  sell_tax: "0",
  is_mintable: "0",
  hidden_owner: "0",
  is_proxy: "0",
  holders: [{ percent: "2", is_locked: false }],
  creator_percent: "1",
  holder_count: "1200",
  token_name: "Clean Token",
  token_symbol: "CLEAN",
};

describe("scorer", () => {
  it("clean token is AMAN with risk 0, trust 100, grade A", () => {
    const s = scoreToken(clean);
    assert.equal(s.verdict, "AMAN");
    assert.equal(s.risk, 0);
    assert.equal(s.trust, 100);
    assert.equal(s.grade, "A");
    assert.deepEqual(s.reasons, []);
  });

  it("honeypot is BAHAYA with risk 100, trust 0, grade D", () => {
    const s = scoreToken({ ...clean, is_honeypot: "1" });
    assert.equal(s.verdict, "BAHAYA");
    assert.equal(s.risk, 100);
    assert.equal(s.trust, 0);
    assert.equal(s.grade, "D");
    assert.equal(verdict({ ...clean, is_honeypot: "1" }).reasons.length, 1);
  });

  it("cannot_sell_all is BAHAYA with risk 100", () => {
    const s = scoreToken({ ...clean, cannot_sell_all: "1" });
    assert.equal(s.verdict, "BAHAYA");
    assert.equal(s.risk, 100);
    assert.equal(s.trust, 0);
    assert.equal(s.grade, "D");
  });

  it("buy tax above 10 percent is WASPADA with risk 15, trust 85, grade A", () => {
    const s = scoreToken({ ...clean, buy_tax: "15" });
    assert.equal(s.verdict, "WASPADA");
    assert.equal(s.risk, 15);
    assert.equal(s.trust, 85);
    assert.equal(s.grade, "A");
  });

  it("sell tax above 10 percent plus top holder and creator above 10 percent is risk 35", () => {
    const s = scoreToken({
      ...clean,
      sell_tax: "12",
      holders: [{ percent: "20", is_locked: false }],
      creator_percent: "15",
    });
    assert.equal(s.verdict, "WASPADA");
    assert.equal(s.risk, 35);
    assert.equal(s.trust, 65);
    assert.equal(s.grade, "B");
  });

  it("mintable plus hidden owner plus proxy is risk 65, trust 35, grade D", () => {
    const s = scoreToken({
      ...clean,
      is_mintable: "1",
      hidden_owner: "1",
      is_proxy: "1",
    });
    assert.equal(s.verdict, "WASPADA");
    assert.equal(s.risk, 65);
    assert.equal(s.trust, 35);
    assert.equal(s.grade, "D");
  });

  it("both taxes above 10 percent is risk 30", () => {
    assert.equal(riskScore({ ...clean, buy_tax: "11", sell_tax: "20" }), 30);
  });

  it("tax at exactly 10 percent is not a warning", () => {
    const s = scoreToken({ ...clean, buy_tax: "10", sell_tax: "10" });
    assert.equal(s.verdict, "AMAN");
    assert.equal(s.risk, 0);
  });

  it("toSignals converts taxes and shares to basis points", () => {
    const sig = toSignals(
      { ...clean, buy_tax: "2.5", sell_tax: "12", holders: [{ percent: "15.5" }], creator_percent: "3" },
      { liquidity_usd: 12345.6 },
    );
    assert.equal(sig.buy_tax_bps, 250);
    assert.equal(sig.sell_tax_bps, 1200);
    assert.equal(sig.top_holder_bps, 1550);
    assert.equal(sig.creator_bps, 300);
    assert.equal(sig.liquidity_usd, 12345.6);
    assert.equal(sig.is_honeypot, false);
  });
});
