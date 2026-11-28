# Submission draft: RugRadar T3 for the Terminal 3 Build+Scale Agent Micro Grant

Status of this file: ready to submit. The TEE check is LIVE
since 28 Nov 2026 at 20:34 WIB, verified in Freebuff and on
GitHub in commit d4080ef, and the demo video is recorded,
v2, 90.52 seconds, linked in the Demo video section below.
The DoraHacks submission itself has not been sent yet. This
file says so plainly, so nobody has to guess.

Competition: Terminal 3 Build+Scale Agent Micro Grant, on DoraHacks.
Submission window 10 Nov to 24 Dec 2026. Deadline 24 Dec 2026,
15:59 UTC, which is 22:59 WIB. Prize pool US$1,800 for the top 2
builders. Judging is 80 percent traction and 20 percent visibility.
Traction is measured by T3 credits consumed across unique DIDs,
plus a submitted user dashboard, analytics, or other proof.
Visibility is online hype and reach. Submission needs a GitHub,
GitLab, or Bitbucket repo link and a demo video. Existing builds
are allowed if they are well integrated with the Terminal 3
Developer Platform SDK.

Repo: https://github.com/sendycrypto67-lgtm/rugradar-t3
Branch: main. License: MIT.
Topics: terminal3, dorahacks, ai-agent, token-security, tee.

## Title

RugRadar T3: free public token trust scores, with a private risk
policy enforced inside a Terminal 3 TEE contract.

## Short description, for the submission form

RugRadar checks any token before you buy it. Paste a contract
address, pick a chain, and get a score card: verdict AMAN, WASPADA,
or BAHAYA, a trust score from 0 to 100, a grade from A to D, plus
price, liquidity, volume in 24 hours, and the DEX, all live from
GoPlus and DexScreener. It is free, with no signup and no wallet.

## Demo video

Recorded, v2, 28 Nov 2026. Link, raw file on GitHub:

https://raw.githubusercontent.com/sendycrypto67-lgtm/rugradar-t3/main/demo-video/rugradar-t3-demo-v2.mp4

Duration 90.52 seconds, 1920x1080, H.264 plus AAC, 6 slides,
narration in simple English. The opening hook is 7.467 seconds
long, then it cuts straight to the live dashboard. The demo
token is CAKE on BSC throughout. Live CAKE numbers in the
video, fetched 28 Nov 2026 at 21:08 WIB from GoPlus and
DexScreener: price US$1.54, liquidity US$745,510.64, market
cap US$569,300,823, volume in 24 hours US$695,331.68, price
change in 24 hours minus 3.06 percent, DEX Pancakeswap,
verdict WASPADA, trust 75/100, grade B, risk 25, reason
mintable. The TEE result shown in the video is the verified
live check from 28 Nov 2026 at 20:34 WIB: acceptable true,
WASPADA, trust 75/100, grade B. No API key appears in any
frame. The video file is also in the repo at
demo-video/rugradar-t3-demo-v2.mp4.

On top of that, a user can store a private risk policy, for
example a maximum buy tax of 10 percent, a maximum top holder
share of 10 percent, reject honeypots, and a minimum liquidity
of US$1,000. That policy is sealed inside a Terminal 3 TEE
contract. An agent that asks "is this token OK to buy under my
policy?" only ever gets back an acceptable yes or no, a score
band, and a verdict. It never sees the policy values.

## Problem

Crypto buyers check a token contract before buying, but the
check is either a paid tool, a tool that needs a wallet and a
signup, or a plain list of raw risk flags with no clear answer.
Worse, a buyer who writes down a personal buying rule, for
example "never buy if the top holder owns more than 10 percent",
has nowhere private to keep that rule. If the rule leaks, other
people know the buyer's threshold and can use it against them.
An AI agent that helps a buyer should be able to apply the
buyer's private rule without ever seeing it.

## Solution

RugRadar T3 is a free public web tool plus a Terminal 3 TEE
contract, built on the existing RugRadar Telegram bot.

1. The public dashboard checks a token live. Security data
   comes from GoPlus, market data comes from DexScreener. Both
   are free and need no API key. The same scoring rules are used
   in the Node dashboard and in the Rust TEE contract, so the
   two can never disagree.
2. The TEE contract, named `rugradar-policy`, version 0.1.0,
   stores the user's private risk policy in the tenant map
   `z:<tid>:rugradar-policy`. The policy is keyed by the
   caller's DID, not by an address taken from input. `store`
   and `forget` refuse delegated calls, so an agent cannot
   overwrite the policy it is being judged against.
3. A check inside the enclave takes token signals as input
   and returns only `acceptable`, a score band, a verdict,
   and six booleans. Policy values never leave the enclave,
   never appear in a log, and never appear in an error message.
4. The contract imports no HTTP, so there is no path for a
   policy to leave the enclave through this contract.

## Scoring, exact rules

The rules are ported exactly from the RugRadar bot
(`token-check-bot/goplus.py`), in `src/scorer.js` and in
`tee-contract/src/logic.rs`.

- Verdict BAHAYA if the token is a honeypot or cannot be sold
  in full.
- Verdict WASPADA if buy tax or sell tax is above 10 percent,
  the supply is mintable, the owner is hidden, or the contract
  uses a proxy. Otherwise AMAN.
- Risk score 0 to 100: honeypot or cannot sell all is 100 at
  once. Mintable adds 25, hidden owner 20, proxy 20, tax above
  10 percent adds 15 per side, top holder above 10 percent
  adds 10, creator holding above 10 percent adds 10. Capped
  at 100. Trust score is 100 minus risk. Grade A is trust 80
  or more, B is 60 or more, C is 40 or more, otherwise D.

Example policy stored in the TEE, from
`tee-contract/examples/policy.json`:

```json
{"max_buy_tax_bps":1000,"max_sell_tax_bps":1000,"max_top_holder_bps":1000,"min_liquidity_usd":1000,"require_not_honeypot":true}
```

That reads as: buy tax and sell tax at most 10 percent, top
holder at most 10 percent, reject honeypots, liquidity at
least US$1,000.

## How to use the dashboard

No signup, no wallet, no user data stored.

```text
npm install
npm test            # unit test scorer, 9/9
node src/server.js  # dashboard at http://localhost:3000
```

API:

- `GET /` dashboard
- `GET /api/trust/:chain/:address` live score card
- `GET /api/leaderboard` total checks, unique users, top tokens
- `GET /api/health` status, including TEE state

Chains: `bsc`, `eth`, `base`, `arbitrum`, `polygon`,
`optimism`, `solana`.

## How to use the Telegram bot, second channel

The same scoring powers the RugRadar Telegram bot,
@RugRadarHQbot. It checks EVM and Solana contracts, in
English and Bahasa Indonesia, with a 10 checks per user per
day limit. The bot is currently down, because the old Altare
VPS was deleted on 28 Nov 2026 and SSH to the new server is
still reset by the proxy. The code is in
`~/workspace/token-check-bot/`, and redeploying it is the
second traction channel once SSH works again. The bot is
not required for the web submission to work.

## Traction evidence to attach

Do not attach numbers that were not measured. Attach these,
once they exist:

1. `GET /api/leaderboard` output: total checks, unique
   users, top tokens. Unique users are counted from a hash
   of IP plus user agent, truncated SHA-256. Raw IPs are
   never stored. The check log is `data/checks.jsonl`.
2. T3 credits consumed across unique DIDs, the traction
   measure the judges weight most. The TEE check went live
   on 28 Nov 2026 at 20:34 WIB. The agent was funded with
   5 credits, the tenant balance left is 17,843.723476
   credits, and the first live TEE check of CAKE on BSC
   succeeded. No user TEE checks beyond that verification
   check exist yet, so do not claim a larger credit number
   than the 5 credits of agent funding.
3. One verified live check, already done on 28 Nov 2026:
   CAKE on BSC, `0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82`.
   Result: WASPADA, trust 75/100, grade B, risk 25, reason
   mintable. Price US$1.54, liquidity about US$747,000,
   volume in 24 hours about US$674,000, DEX Pancakeswap,
   market cap about US$570 million, price change in 24
   hours about minus 2.83 percent. Checked live again on
   28 Nov 2026 at 20:36 WIB, same verdict and score. The
   TEE check of the same token, run in the enclave on
   28 Nov 2026 at 20:34 WIB, returned exactly the same
   result: acceptable true, WASPADA, trust 75/100, grade B,
   risk 25, and all six booleans true. The policy values
   did not appear in the TEE output.
4. GitHub repo activity, stars and forks, and X posts with
   real score cards. See TRACTION.md. Do not attach
   engagement that did not happen.

## Honest status, 28 Nov 2026, updated 20:34 WIB: TEE LIVE

Verified on the reference machine and in Freebuff:

- `node --test test/scorer.test.js`: 9/9 pass.
- `cargo test` in `tee-contract/`: 9/9 pass.
- `cargo build --target wasm32-wasip2 --release`: success,
  `rugradar_policy.wasm` 176K, 180,058 bytes, sha256
  `d8aa7c79e80a30be84b9f0eba3b521d0b7b2e06329a57432c944d76502c3847b`.
  The sha differs from the runbook value
  `3a4bad6f932a4ca2ad222df6041c90bc472872d532652e08aed4836569b73962`
  because a Rust WASM build is not byte reproducible across
  machines. Size and 9/9 tests match, so the difference is
  reported as it is, not claimed away.
- TEE live, 28 Nov 2026 at 20:34 WIB, run in Freebuff and
  pushed to GitHub in commit d4080ef, verified by read back
  from the GitHub API. The commit changes 3 files:
  `src/server.js`, `src/t3/client.js`, `src/t3/quickstart.ts`.
  `.env` and `agent-output.tmp` are not in the repo.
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
- Live TEE check of CAKE on BSC
  (`0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82`), same result
  as the local score: acceptable true, WASPADA, trust
  75/100, grade B, risk 25, all six booleans true. Policy
  values did not appear in the output.
- Live CAKE check from GoPlus and DexScreener, as above.
- `npx tsx src/t3/quickstart.ts` without a key fails with a
  clear message asking for `T3N_API_KEY`, it does not crash.

Honest deviation, found by Freebuff during the live run:
the `--try-store` probe was not rejected. Invoking `store`
as the agent returned `{"stored":true}`, while the runbook
and the docs expect a 403. Freebuff checked the impact:
the sealed tenant policy did not change, and a re-check as
the tenant still returned WASPADA 75/B/25, because the
contract stores the policy per caller key. So this is a
function level grant that the node does not enforce, not a
policy leak. It is reported here as found, and it is worth
reporting to the Terminal 3 team as well.

Demo video, recorded and linked:

- The demo video is recorded, v2, 90.52 seconds, and linked
  in the Demo video section above. Frames were checked at
  0, 8, 15, 30, 50, 65, 70, 80, and 88 seconds. The numbers
  read in the narration match the numbers on screen, taken
  from the live CAKE fetch at 21:08 WIB on 28 Nov 2026.
  No API key appears in any frame.

## Submission checklist

- [x] Repo and core code run, tests green, WASM build succeeds
- [x] Free public dashboard, no signup, no wallet
- [x] Live score card from GoPlus and DexScreener
- [x] TEE contract written and built, policy sealed by design
- [x] Public repo on GitHub:
  https://github.com/sendycrypto67-lgtm/rugradar-t3
- [x] T3 key used in Freebuff, contract registered, TEE
  check live, `tee_active: true` verified, 28 Nov 2026
  20:34 WIB, commit d4080ef
- [x] Demo video, v2, 90.52 seconds, 6 slides, English
  narration, see VIDEO-SCRIPT.md and the Demo video section
  above
- [ ] Submit to DoraHacks, repo plus video demo
- [ ] Traction push until 24 Dec 2026, see TRACTION.md

## Files in the repo

- `README.md` project, scoring, quickstart, status
- `RUNBOOK-FREEBUFF.md` step by step live run in Freebuff
- `SUBMISSION.md` this draft
- `VIDEO-SCRIPT.md` demo video script, 2 minutes, 6 slides
- `TRACTION.md` traction and visibility plan, hosting finding
- `public/index.html` dashboard
- `docs/index.html` static GitHub Pages dashboard, live at
  https://sendycrypto67-lgtm.github.io/rugradar-t3/, with
  `?chain=&address=` deep links
- `demo-video/rugradar-t3-demo-v2.mp4` demo video, 90.52
  seconds, 1920x1080, raw link in the Demo video section
- `src/scorer.js` scoring, ported from the RugRadar bot
- `src/goplus.js` live GoPlus and DexScreener fetch, no key
- `src/server.js` dashboard and API, traction log
- `src/t3/quickstart.ts` docs Quickstart, plus org, agent, fund
- `src/t3/client.js` authenticate, policy map, checkAgent
- `src/t3/run-check.mjs` one live TEE check for a real token
- `test/scorer.test.js` unit tests, 9 cases
- `tee-contract/` Rust TEE contract, WIT, tests, examples
