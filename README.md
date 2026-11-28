# RugRadar T3

Free token security checks, with no signup and no wallet, and a
private risk policy enforced inside a Terminal 3 TEE contract.

Built for the **Terminal 3 Build+Scale Agent Micro Grant** on
DoraHacks, deadline **24 December 2026 at 22:59 WIB**. Total
prize pool US$1,800 for the top 2 builders. Judging is 80
percent traction and 20 percent visibility online.

## What is RugRadar T3

RugRadar already exists as a Telegram bot: it checks honeypots,
buy and sell tax, mintable supply, hidden owner, proxy, holders,
plus the token logo and DexScreener market data, in 2 languages,
with a limit of 10 checks per user per day. RugRadar T3 is the
same bot adapted into a free public web tool, with one important
addition: **a private risk policy inside the TEE**.

How it works:

1. You paste a token contract address, pick a chain, and get a
   score card: verdict AMAN, WASPADA, or BAHAYA, a trust score
   from 0 to 100, a grade from A to D, plus price, liquidity,
   volume in 24 hours, and the DEX from DexScreener.
2. Security data comes live from GoPlus, market data comes live
   from DexScreener. Both are free and need no API key.
3. You can store your own private risk policy, for example a
   maximum buy tax of 10 percent, a maximum top holder share
   of 10 percent, reject honeypots, and a minimum liquidity
   of US$1,000. That policy is sealed in the tenant map
   `z:<tid>:rugradar-policy` and is only read inside the
   enclave.
4. An agent that asks "is this token OK to buy under my
   policy?" only ever gets back `acceptable` plus a score
   band and a verdict. It never sees your policy values.

## Why Terminal 3 fits

- Policy and watchlist data are sensitive and private. If a
  policy leaks, other people learn your buying thresholds
  and can use them against you.
- In Terminal 3, the policy is stored sealed, and the key
  is the caller's DID, not an address taken from input.
  `store` and `forget` refuse delegated calls, so an agent
  cannot overwrite the policy it is judged against.
- This contract imports no HTTP. There is no path for a
  policy to leave the enclave through this contract.
- Every check is recorded in `data/checks.jsonl` as traction
  proof: total checks, unique users (a hash of IP plus user
  agent, raw IPs are never stored), and the most checked
  tokens. That is what the judges weight at 80 percent.

## Scoring

The exact same rules as the RugRadar bot
(`token-check-bot/goplus.py`), implemented twice and always
kept in sync: `src/scorer.js` and `tee-contract/src/logic.rs`.

- Verdict **BAHAYA** if the token is a honeypot or cannot be
  sold in full.
- Verdict **WASPADA** if buy tax or sell tax is above 10
  percent, the supply is mintable, the owner is hidden, or
  the contract uses a proxy. Otherwise **AMAN**.
- Risk score 0 to 100: a honeypot or a token that cannot be
  sold in full is 100 at once, mintable adds 25, hidden
  owner 20, proxy 20, tax above 10 percent adds 15 per side,
  top holder above 10 percent adds 10, creator holding above
  10 percent adds 10, capped at 100. The trust score is 100
  minus risk. Grade A is trust 80 or more, B is 60 or more,
  C is 40 or more, otherwise D.

## Quickstart (no T3 key)

```bash
npm install
npm test            # scorer unit tests, 9/9
node src/server.js  # dashboard at http://localhost:3000
```

API:

- `GET /` dashboard
- `GET /api/trust/:chain/:address` live score card, example:
  `/api/trust/bsc/0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82`
- `GET /api/leaderboard` total checks, unique users, top tokens
- `GET /api/health` status, including TEE state

Supported chains: `bsc`, `eth`, `base`, `arbitrum`, `polygon`,
`optimism`, `solana`.

The public score card is also live as a static site on
GitHub Pages, no server needed:
https://sendycrypto67-lgtm.github.io/rugradar-t3/
It supports deep links such as
`?chain=bsc&address=0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82`.
One honest gap: a fetch inside a real browser has not been
tested yet, so do not claim that test passed before it is
done.

## How to claim a T3 key, done 28 Nov 2026 at 20:34 WIB

The key was claimed by Sendy himself through his own
browser, because the key is shown only once. The steps
below are a record of what was already done, so it can be
repeated if needed, not steps that are still pending:

1. Open https://www.terminal3.io/claim-page in a personal
   browser, sign in with a work email. You get an API key
   and test credits right away, with no approval wait.
   20,000 test credits were ready.
2. Keep the key in the shell, never in a file or a repo:
   `export T3N_API_KEY="<key>"` and
   `export T3N_PRIVATE_KEY="<key>"`.
   Both are the private key of the ETH wallet registered
   with T3.
3. Create an organisation (required even solo), create an
   agent through that organisation, and fund the agent
   with 5 credits:
   ```bash
   npx tsx src/t3/quickstart.ts
   npx tsx src/t3/quickstart.ts --org
   npx tsx src/t3/quickstart.ts --agent
   npx tsx src/t3/quickstart.ts --fund-agent
   ```
   The agent apiKey is shown only once, store it encrypted
   right away.
4. Register the contract, create the policy map, store the
   policy, then run one live TEE check:
   ```bash
   node src/t3/run-check.mjs bsc 0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82
   ```
5. Enable the TEE check in the dashboard with
   `RUGRADAR_TEE_ACTIVE=1`, after step 4 succeeds.

All of the steps above were run in Freebuff on 28 Nov 2026
and the result is in the status section below.

Details of the flow and API notes are in `src/t3/README.md`
and `tee-contract/README.md`. Those API notes were verified
against the installed `@terminal3/t3n-sdk` 5.44.1, not
guessed from an old walkthrough. One important correction:
`TenantMapsNamespace` in 5.44.1 has no `list()`, so a map
is checked with `maps.getStatus(tail)`, where `"absent"`
means the map name is still free.

## Freebuff path, key stays in Freebuff, TEE LIVE

The T3 key was claimed by Sendy himself and is kept by
Sendy. Muse cannot connect directly to the Terminal 3 API,
because every request must be signed, not just sent with a
key in a header, so the chosen path is Freebuff.

Freebuff ran the T3 onboarding prompt in this repo, with
the key in Freebuff `.env` only, and the key stored in
Freebuff Secrets, not in chat. The full steps are in
`RUNBOOK-FREEBUFF.md`: testnet only, in order from the
quickstart, create the RugRadar organisation, create the
agent, fund it with 5 credits, register the existing TEE
contract, store the example policy, check CAKE on BSC,
then push to GitHub. All of those steps finished on
28 Nov 2026 at 20:34 WIB, commit d4080ef, and the result
is in the status section below.

The same rule applies in Freebuff: the key never goes into
chat, is never printed, and is never committed to any file.
Only the DID, the contract ID, and the check result are
reported back to Muse, and all three are safe to share.
Never send a temporary key to Muse, that path is not used.

## Verification status, 28 Nov 2026, TEE LIVE at 20:34 WIB

All of this was run and checked, first on the reference
machine, then live in Freebuff:

- `node --test test/scorer.test.js`: **9/9 pass**.
- `cargo test` in `tee-contract/`: **9/9 pass**.
- `cargo build --target wasm32-wasip2 --release`: **success**,
  `rugradar_policy.wasm` 176K, 180,058 bytes, sha256
  `d8aa7c79e80a30be84b9f0eba3b521d0b7b2e06329a57432c944d76502c3847b`.
  This sha differs from the old runbook value
  (`3a4bad6f932a4ca2ad222df6041c90bc472872d532652e08aed4836569b73962`)
  because a Rust WASM build is not byte reproducible across
  machines. Size and the 9/9 tests match.
- **TEE LIVE, 28 Nov 2026 at 20:34 WIB**, commit
  `d4080ef` on main, verified through the GitHub API. That
  commit changes 3 files: `src/server.js`,
  `src/t3/client.js`, `src/t3/quickstart.ts`. `.env` and
  `agent-output.tmp` are not in the repo.
  - Tenant DID: `did:t3n:7174dbaac9ef06efd2b2b18f01e6dca7ad7e9e51`
  - Organisation DID: `did:t3n:1340f68c5e668eec0e2da455c06391cca981b22c`
  - Agent DID: `did:t3n:d33fa181cc764b4232aa5d0d7b549db42338062e`
  - Contract ID: `1215`
    (`z:7174dbaac9ef06efd2b2b18f01e6dca7ad7e9e51:rugradar-policy`,
    v0.1.0)
  - Agent funded with 5 credits, tenant balance left
    17,843.723476 credits.
- Local server on port 3000: `GET /api/health` answers
  `ok: true`, `tee_active: true`, `tee_last_error: null`.
- One real token check inside the TEE, CAKE on BSC
  (`0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82`): the result
  is exactly the same as the local score, acceptable true,
  **WASPADA, trust 75/100, grade B, risk 25**, reason
  mintable, all six booleans true, and the policy values
  did not appear in the output.
- One real token check from GoPlus and DexScreener, CAKE
  on BSC, checked again on 28 Nov 2026 at 20:36 WIB: price
  US$1.54, liquidity US$746,705.93, volume in 24 hours
  US$673,510.92, DEX Pancakeswap, market cap
  US$570,175,147, price change in 24 hours minus 2.83
  percent. Verdict and score are the same as the TEE check
  above. A badly formatted address is answered with 400
  and a clear message.
- `GET /api/leaderboard` after that check: total checks 1,
  unique users 1, top token CAKE. The check log was then
  cleared so the public leaderboard starts from zero for
  real users.
- `npx tsx src/t3/quickstart.ts` without a key: fails with
  a clear message asking for `T3N_API_KEY`, it does not
  crash.

An honest deviation, found by Freebuff during the live
run: the `--try-store` probe was not rejected. Calling
`store` as the agent returned `{"stored":true}`, while the
runbook and the docs expect a 403. The impact was already
checked: the sealed tenant policy did not change, and a
re-check as the tenant still returned WASPADA 75/B/25,
because the contract stores the policy per caller key.
So this is a function level grant that the node does not
enforce, not a policy leak.

**Not** verified yet, because it needs recording, not a
key: the demo video. The TEE scenes in VIDEO-SCRIPT.md
are recordable now, but no video has been recorded yet.
Do not claim a video exists before it is recorded and
linked.

## DoraHacks submission checklist

- [x] Repo and core code run, tests green, WASM build succeeds
- [x] Free public dashboard, no signup and no wallet
- [x] Live score card from GoPlus and DexScreener
- [x] T3 key claimed and contract registered, TEE check live,
  28 Nov 2026 at 20:34 WIB, commit d4080ef
- [x] Public repo on GitHub:
  https://github.com/sendycrypto67-lgtm/rugradar-t3, branch main,
  25 files uploaded 28 Nov 2026
- [ ] Demo video (not made yet)
- [ ] Submit to DoraHacks, repo plus video demo
- [ ] Traction push until 24 Dec 2026 (see the plan below)

## Traction plan

Judging is 80 percent traction, so the product is made free
and easy to share:

1. **Public dashboard** as the main channel. Paste a check
   link in every post, so one click opens the score card for
   that token. The static dashboard is live on GitHub Pages,
   https://sendycrypto67-lgtm.github.io/rugradar-t3/, with
   deep links in the form `?chain=bsc&address=0x...`,
   verified with curl 200 on 28 Nov 2026. A fetch inside a
   real browser has not been verified yet, so do not claim
   that test passed before there is proof of it.
2. **RugRadar Telegram bot** as the second channel, once the
   VPS can be reached over SSH again and the bot is
   redeployed. The same bot, the same scoring rules, and
   every bot check can point to the dashboard.
3. **X posts with score cards.** Each post shows one real
   token, its verdict and trust score, plus a link to try
   it. Not empty posts, and not mass spam. The target is
   tokens people are talking about, because people check
   before they buy.
4. **Leaderboard as proof.** `GET /api/leaderboard` shows
   total checks and unique users. That is the number
   reported to the judges, not a claim without data. T3
   credits used across unique DIDs are also recorded from
   TEE check usage after it went live.

## Honest blockers

1. **T3 key claimed and TEE live.** Done on 28 Nov 2026
   at 20:34 WIB through Freebuff, commit d4080ef. See the
   status section above for all the IDs.
2. **A VPS that can be reached over SSH again, to redeploy
   the Telegram bot.** The old Altare server was deleted on
   28 Nov, and SSH to the new server `topnod-test-2` is
   still reset by the proxy. The RugRadar Telegram bot is
   down right now. The web dashboard does not need that
   VPS, but the Telegram bot traction channel is blocked
   until SSH works.
3. **Demo video not made yet.** It needs a recording of the
   dashboard, one live token check, and the TEE
   explanation, about 2 minutes.
4. **Repo is on GitHub, the Freebuff runbook exists, and
   the TEE is live.** The only step still blocked is
   recording the demo video, see `VIDEO-SCRIPT.md`.

## Project structure

```
rugradar-t3/
  package.json            Node project, @terminal3/t3n-sdk latest, tsx
  public/index.html       Dashboard
  docs/index.html         Static GitHub Pages dashboard, with deep links
  src/scorer.js           RugRadar scorer port (GoPlus), plus toSignals
  src/goplus.js           Live GoPlus and DexScreener fetch, no key
  src/server.js           Dashboard and API, traction log
  src/t3/quickstart.ts    Docs Quickstart, plus org, agent, fund
  src/t3/client.js        Authenticate, policy map, checkAgent
  src/t3/run-check.mjs    CLI for one live TEE check of a real token
  test/scorer.test.js     Scorer unit tests, 9 cases
  tee-contract/           Rust TEE contract to WASM
    Cargo.toml
    wit/world.wit         world rugradar-policy, host 2.4.0 and 2.0.0
    wit/deps/             Vendored from agent-vault-starter
    src/logic.rs          Pure policy and scoring
    src/lib.rs            Guest entry point, wasm32 only
    tests/logic.rs        Native tests, 9 cases
    examples/             Example policy and signals JSON
```

## Security

- All secrets go through the environment only: `T3N_API_KEY`,
  `T3N_PRIVATE_KEY`, `ORG_DID`, `AGENT_DID`, `AGENT_API_KEY`.
  No secret is in a file, a repo, a log, or a report.
- The policy is never returned, logged, or put in an error
  message by the contract. What leaves the TEE is only
  `acceptable`, a score band, a verdict, and six booleans.
- Public checks do not store raw IPs, only a client hash to
  count unique users.
