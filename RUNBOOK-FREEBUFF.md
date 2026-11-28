# RUNBOOK Freebuff: RugRadar T3 on Terminal 3, testnet only

Status: the TEE went live on 28 Nov 2026 at 20:34 WIB in Freebuff,
commit d4080ef. Tenant DID `did:t3n:7174dbaac9ef06efd2b2b18f01e6dca7ad7e9e51`,
organisation DID `did:t3n:1340f68c5e668eec0e2da455c06391cca981b22c`, agent DID
`did:t3n:d33fa181cc764b4232aa5d0d7b549db42338062e`, contract id 1215
(`z:7174...:rugradar-policy`, v0.1.0). The live TEE check of CAKE on BSC
matched the local score: acceptable true, WASPADA, trust 75/100, grade B,
risk 25. The steps below are kept as the record of how that was done. Do
not re-run the one-time steps (organisation, agent, funding, contract
registration). If a step below says it is still pending, check `.env`
first, it may already be marked done.

This runbook is for Freebuff. Every step below follows the official
Terminal 3 onboarding prompt and the docs at https://docs.terminal3.io,
in order from start to finish. Do not improvise. If one step does not
behave the way the docs describe it, stop, copy the error exactly as it
appears together with the URL of the docs page, and report it. Do not
look for a shortcut.

Repo: https://github.com/sendycrypto67-lgtm/rugradar-t3, branch main.
This project is already built in the repo, do not build it from scratch.
The Node scorer is tested 9/9, the Rust TEE contract is tested 9/9 and
was built into
`tee-contract/target/wasm32-wasip2/release/rugradar_policy.wasm` 176K,
sha256 `3a4bad6f932a4ca2ad222df6041c90bc472872d532652e08aed4836569b73962`.
Note: a rebuild on another machine gives a different sha256
(`d8aa7c79e80a30be84b9f0eba3b521d0b7b2e06329a57432c944d76502c3847b`,
180,058 bytes) even though the size and the 9/9 tests match, because a
Rust WASM build is not byte reproducible across machines. The dashboard,
quickstart, and T3 client already exist too.

What was still pending, and could only run in Freebuff with Sendy's key:
contract registration on T3N, policy map creation, live store and check
inside the TEE, plus organisation, agent, and funding. Those steps are
now done, see the status note at the top.

## Ground rules, from the official Terminal 3 prompt

- An API key never goes into chat. Read it only from the environment
  variable `T3N_API_KEY` or from `.env` in Freebuff (already in
  `.gitignore`). Never print it, never ask for it, never write it into
  code, git, or memory. Treat the `AGENT_API_KEY` created later in
  exactly the same way.
- Testnet only. Do not touch production.
- Keep state in `.env` so a new session can continue where the old
  session stopped. After each step succeeds, add its marker and skip
  steps that are already marked done. Use exactly these names, each
  with value `1`: `DONE_QUICKSTART`, `DONE_DEV_ENV`,
  `DONE_CREATE_ORG`, `DONE_CREATE_AGENT`, `DONE_FUND_AGENT`,
  `DONE_BUILD`, `DONE_REGISTER`, `DONE_STORE`, `DONE_GRANT`,
  `DONE_CHECK`, `DONE_TRY_STORE`, `DONE_LOG`, `DONE_TEST`.
- Creating an organisation, creating an agent, funding an agent, and
  registering a contract must never run twice.
- `.gitignore` must list `.env` and `agent-output.tmp`.
  Both are already in this repo, check again before any commit.
- The key goes into `.env` in Freebuff only. Do not commit `.env`. Do
  not send the key to the Muse chat. Do not commit the key into any
  file, including sample files, logs, and screenshots.

## 0. Prerequisites, check first before anything else

Run these and record the results. All of them must pass before moving on.

```bash
node --version    # must be 22 or newer, on the reference machine 24.22.1
git --version
rustc --version   # on the reference machine 1.100.1
cargo --version   # on the reference machine 1.100.1
rustup target list --installed  # must include wasm32-wasip2
```

Note: on some machines Rust is installed in `~/.cargo/bin` but is not
in `PATH` yet. If you see `cargo: command not found`, run
`export PATH="$HOME/.cargo/bin:$PATH"` first, do not reinstall Rust.

Check that these hosts are reachable. If one is not, stop and say
which host must be allowed in the network settings:

- `cn-api.sg.testnet.t3n.terminal3.io`
- `docs.terminal3.io`
- `github.com`
- `registry.npmjs.org`

Check results on the reference machine, 28 Nov 2026: all four hosts
answered. `cn-api.sg.testnet.t3n.terminal3.io` answered 404 at the root
path, which is normal for a node API, what matters is that the host
answers, not the 404 itself.

Then set up the repo and environment:

```bash
git clone https://github.com/sendycrypto67-lgtm/rugradar-t3.git
cd rugradar-t3
npm install
cp .env.example .env
```

Fill in `.env` with Sendy's key in Freebuff only. Then check only its
status, never print its value: report only `set` or `not set` for
`T3N_API_KEY`. If it is `not set`, stop and ask Sendy to add it in the
Freebuff environment settings, then start a new session.

## 1. Quickstart, connect and authenticate

Page: https://docs.terminal3.io/developers/adk/get-started/quickstart,
tab "I'll write the code myself".

```bash
npx tsx --env-file=.env src/t3/quickstart.ts
```

The file `src/t3/quickstart.ts` in this repo already follows that page.
What must come out: `Connected as: did:t3n:...`. Record that DID, it
is the tenant DID. Add `DONE_QUICKSTART=1` to `.env`.

## 2. Set up dev env

Page: https://docs.terminal3.io/developers/adk/get-started/prerequisites/set-up-dev-env

Follow that page as written. The SDK `@terminal3/t3n-sdk` is already
installed in this repo (5.44.1, no version pin). Add `DONE_DEV_ENV=1`
to `.env` after this step is done.

## 3. Create the RugRadar organisation, once only

Page: https://docs.terminal3.io/developers/adk/get-started/create-organisation

Before creating anything, check `.env`. If `ORG_DID` is already there,
use it. If not, list organisations with
`(await t3n.myOrgs()).map(d => d.value)` and use one organisation
that you admin. Create a new one only if there is none at all, because
creating an organisation is not idempotent and having several
organisations breaks the activity log.

```bash
npx tsx --env-file=.env src/t3/quickstart.ts --org
```

This command creates an organisation named `RugRadar T3` and prints
its DID. Save it as `ORG_DID` in `.env`. Add
`DONE_CREATE_ORG=1` to `.env`.

## 4. Create an agent, once only

Still on the same page as step 3.

```bash
npx tsx --env-file=.env src/t3/quickstart.ts --agent
```

This command creates an agent named `RugRadar Checker` through the
organisation from step 3. The output of this run prints the agent API
key once. Send that run output to the file `agent-output.tmp`, which is
already in `.gitignore`, copy `ORG_DID`, `AGENT_DID`, and
`AGENT_API_KEY` into `.env`, then delete that file. Never show
`AGENT_API_KEY` in chat, in a log, or in a report. Add
`DONE_CREATE_AGENT=1` to `.env`.

## 5. Fund the agent with 5 credits, once only

Still on the same page as step 3.

```bash
npx tsx --env-file=.env src/t3/quickstart.ts --fund-agent
```

This funds the agent with 5 credits from your own balance. Add
`DONE_FUND_AGENT=1` to `.env`. Check the balance with
`formatTokens((await t3n.getBalance()).available)` and record what is
left. This whole guide uses about 3,000 test credits.

## 6. Build the TEE contract, verify again

Pages: https://docs.terminal3.io/developers/adk/get-started/walkthrough/write-contract
and https://docs.terminal3.io/developers/adk/get-started/walkthrough/build-contract

The contract is already written in `tee-contract/`, based on the
official starter `Terminal-3/agent-vault-starter`. Do not rewrite it.
Verify it again:

```bash
cd tee-contract
cargo test
cargo build --target wasm32-wasip2 --release
```

What must come out: `cargo test` 9/9 passing, the build succeeding,
and the file `target/wasm32-wasip2/release/rugradar_policy.wasm` 176K
with the same sha256 as above. Add `DONE_BUILD=1` to `.env` in the repo
root, then go back to the repo root with `cd ..`.

Note about the write-contract page: that page tells you to clone
`agent-vault-starter` next to the project. In this repo, the `wit`
parts that are needed are already vendored in
`tee-contract/wit/deps/`, so there is no need to clone it again. If
that page changes, follow the page and report the difference, do not
silently swap the contract.

## 7. Register the contract, once only

Page: https://docs.terminal3.io/developers/adk/get-started/walkthrough/register-contract

Register the contract with `registerContract` in `src/t3/client.js`,
tail `rugradar-policy`, version `0.1.0`, from the WASM file in step 6.
Copy the contract id printed by the registration run into `.env` as
`CONTRACT_ID`, because that id cannot be looked up again later. Add
`DONE_REGISTER=1` to `.env`.

Important warning: `runTeeCheck` in `src/t3/client.js` used to
register the contract every time it was called. That had to be fixed
first in Freebuff: if `CONTRACT_ID` is already in `.env`, use that id
and do not register again. Register the contract only once, then
commit that fix to the repo. The fix is now in commit d4080ef.

## 8. Create a policy map and store a sample policy

Page: https://docs.terminal3.io/developers/adk/get-started/walkthrough/invoke-contract

Create the map `rugradar-policy` with `ensurePolicyMap` in
`src/t3/client.js`. That map is private, only the registered contract
may read and write it. Then store the sample policy from
`tee-contract/examples/policy.json` through the contract `store`
function:

```json
{"max_buy_tax_bps":1000,"max_sell_tax_bps":1000,"max_top_holder_bps":1000,"min_liquidity_usd":1000,"require_not_honeypot":true}
```

It means: maximum buy and sell tax 10 percent, maximum top holder
10 percent, reject honeypots, minimum liquidity US$1,000. The policy
is stored sealed and is never returned to the caller. Add
`DONE_STORE=1` to `.env`.

The invoke-contract page also mentions running `--store`, `--grant`,
`--check`, `--try-store`, and `--log`, each in its own run. In this
repo, the functions that exist are `store`, `check`, and `forget` in
`src/t3/client.js`. Map each docs flag to the function that exists in
this repo. If one flag has no matching function in this repo, stop and
report that exact mismatch together with the URL of the page, do not
invent a new flag. Add the markers `DONE_GRANT`, `DONE_TRY_STORE`,
and `DONE_LOG` only for steps that really ran.

Deviation found live on 28 Nov 2026: `--try-store` was not rejected.
Invoking `store` as the agent returned `{"stored":true}`, while the
docs expected a 403. The impact was checked: the tenant sealed policy
did not change, a re-check as the tenant still gave WASPADA 75/B/25,
because the contract stores the policy per caller key. So this is a
function-level grant that the node does not enforce, not a policy leak.

## 9. One live TEE check, CAKE on BSC

Still on the invoke-contract page, and the test page:
https://docs.terminal3.io/developers/adk/get-started/walkthrough/test

```bash
node src/t3/run-check.mjs bsc 0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82
```

This command takes live GoPlus and DexScreener data for CAKE,
computes the local score, then runs one TEE check. The local result
already verified without a key, 28 Nov 2026: WASPADA, trust 75/100,
grade B, risk 25, reason mintable, price US$1.54, liquidity about
US$745,000, DEX Pancakeswap. The TEE result must match that local
score, because the scoring rules are exactly the same. Only
`acceptable`, the score band, the verdict, and six booleans may come
out of the TEE. The policy must never appear in the output. Add
`DONE_CHECK=1` to `.env`.

## 10. Test and activate TEE in the dashboard

```bash
npm test
```

It must pass 9/9. Add `DONE_TEST=1` to `.env`.

Then activate the TEE check in the dashboard and verify:

```bash
RUGRADAR_TEE_ACTIVE=1 node src/server.js
curl -s http://localhost:3000/api/health
curl -s http://localhost:3000/api/trust/bsc/0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82
```

`GET /api/health` must answer `tee_active: true`. If it still says
`false`, the TEE is not live yet, do not claim it is live.

Note: Node 24 does not load `.env` automatically, so steps 9 and 10
need `node --env-file=.env ...` for the key and contract id to be read.

## 11. Push to GitHub

```bash
git status
git add RUNBOOK-FREEBUFF.md README.md src/t3/client.js .gitignore
git commit -m "RugRadar T3: Freebuff runbook, TEE contract registered, live check verified"
git push origin main
```

Before committing, check `git status` carefully. These must never go
into a commit: `.env`, `agent-output.tmp`, `node_modules/`,
`data/*.jsonl`, `tee-contract/target/`, and any file that contains a
key. If even one of them shows up in `git status`, stop and fix
`.gitignore` first.

## Environment needed

| Name | From where | Stored in |
|---|---|---|
| `T3N_API_KEY` | Terminal 3 claim page, shown once | `.env` in Freebuff only |
| `T3N_PRIVATE_KEY` | The same key as `T3N_API_KEY` | `.env` in Freebuff only |
| `ORG_DID` | Output of step 3, `did:t3n:...` | `.env` |
| `AGENT_DID` | Output of step 4, `did:t3n:...` | `.env` |
| `AGENT_API_KEY` | Output of step 4, shown once | `.env`, never shown |
| `CONTRACT_ID` | Output of step 7, cannot be looked up again | `.env` |
| `DONE_*` | Marker for each step above | `.env` |

## What to report back to Muse

Report only this, nothing more:

- Tenant DID, `did:t3n:...` from step 1
- Organisation DID, from step 3
- Agent DID, from step 4, without its API key
- Contract name, `rugradar-policy`, version `0.1.0`
- Contract ID, from step 7
- TEE check result from step 9: `acceptable`, score band, verdict,
  and whether it matches the local score WASPADA 75 grade B
- Remaining balance, from `formatTokens((await t3n.getBalance()).available)`
- GitHub commit link after the step 11 push

DIDs and the contract ID are safe to share. A key is never shared.

## If one step fails

Stop at that step. Copy the error exactly as it appears, name the URL
of the docs page being followed, and name the runbook step that is
running. Do not try a shortcut, do not repeat a step that creates an
organisation, an agent, funding, or a contract registration that is
already marked done in `.env`.
