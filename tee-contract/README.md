# rugradar-policy, TEE contract

Scores a token against a user's **sealed** private risk policy, inside a
Terminal 3 TEE. The agent asking the question only ever gets booleans plus
a score band and a verdict back, it never sees the policy.

## Shape

Follows the official Terminal 3 "private customer vault" walkthrough
(docs.terminal3.io, 1. Write your TEE contract):

- Rust crate compiled to a WASM **component** (`wit-bindgen` 0.49,
  `world rugradar-policy`, `contracts` interface, `generic-input` envelope).
- `tenant-base` world only: `host:tenant/tenant-context@2.0.0`,
  `host:interfaces/logging@2.4.0`, `host:interfaces/kv-store@2.4.0`.
  No HTTP import, so a sealed policy can never leave the enclave.
- Functions: `store` (user saves policy, self only), `check`
  (user or a granted agent asks, answers only), `forget`
  (user deletes policy, self only).
- Policy rows are keyed by `hex(calling_user_did)` in map
  `z:<tid>:rugradar-policy`. An agent can only ever reach the user
  who granted it, and `store` and `forget` refuse delegated calls.

## Policy and signals

Policy (`examples/policy.json`, all tax and holder values in basis
points, 100 bps is 1 percent):

- `max_buy_tax_bps`, `max_sell_tax_bps`, `max_top_holder_bps`
- `require_not_honeypot`
- `min_liquidity_usd`

Signals (`examples/signals.json`, built by `src/scorer.js` `toSignals`):

- `is_honeypot`, `cannot_sell_all`, `buy_tax_bps`, `sell_tax_bps`,
  `is_mintable`, `hidden_owner`, `is_proxy`, `top_holder_bps`,
  `creator_bps`, `liquidity_usd`

`check` returns only `{ acceptable, risk_score, trust_score, grade,
verdict, answers }`. `answers` is six booleans: `not_honeypot`,
`can_sell_all`, `buy_tax_ok`, `sell_tax_ok`, `top_holder_ok`,
`liquidity_ok`. No policy value is ever returned, logged, or put in an
error message.

Scoring mirrors `src/scorer.js` exactly: honeypot or cannot_sell_all
is risk 100, mintable 25, hidden owner 20, proxy 20, tax above 10
percent 15 per side, top holder above 10 percent 10, creator above 10
percent 10, capped at 100. Trust is 100 minus risk. Grade A from 80,
B from 60, C from 40, otherwise D. Verdict BAHAYA if honeypot or
cannot_sell_all, WASPADA if a tax is above 10 percent, mintable,
hidden owner, or proxy, otherwise AMAN.

## Files

| Path | What it is |
|---|---|
| `wit/world.wit` | The world plus `contracts` interface |
| `wit/deps/` | Vendored from `github.com/Terminal-3/agent-vault-starter` (host interfaces `host:interfaces@2.4.0`, `host:tenant@2.0.0`, Trinity release `testnet-v1.0.12`) |
| `src/lib.rs` | wit-bindgen entry point plus Guest impl (wasm32 only) |
| `src/logic.rs` | Pure scoring, no host calls, same weights as `src/scorer.js` |
| `tests/logic.rs` | Native tests, run with `cargo test` |
| `examples/` | Sample policy plus signals JSON |

## Build

```bash
# Native unit tests (logic only, no WASM needed)
cargo test

# Build the WASM component
rustup target add wasm32-wasip2
cargo build --target wasm32-wasip2 --release
# artifact: target/wasm32-wasip2/release/rugradar_policy.wasm
```

## Register and invoke (from the Node app)

```js
import { connectTenant, registerContract, checkToken } from "../src/t3/client.js";
import { readFileSync } from "node:fs";

const { tenant } = await connectTenant();
const wasm = readFileSync("target/wasm32-wasip2/release/rugradar_policy.wasm");
const reg = await registerContract(tenant, wasm);
const answer = await checkToken(tenant, signals);
// → { acceptable, risk_score, trust_score, grade, verdict, answers }
```

Or run one live check end to end (needs a claimed T3 key):

```bash
node src/t3/run-check.mjs bsc 0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82
```

## Rules this contract follows (from the T3 docs)

- Export functions on the `contracts` interface, each takes `generic-input`
  and returns `result<list<u8>, string>`.
- `kv-store` calls take the **full** `z:<tid>:<map>` name.
- Key data by `calling_user_did()`, never by a DID taken from the input.
- Return answers, not values, never put a value in a log line, an error,
  or a `custom` label.
- Import only the host interfaces you use.
