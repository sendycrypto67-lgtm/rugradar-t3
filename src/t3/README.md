# RugRadar T3, Terminal 3 client

## Files

| Path | What it is |
|---|---|
| `quickstart.ts` | Docs Quickstart: connect and authenticate, print `did:t3n`. Optional `--org`, `--agent`, `--fund-agent` steps from the create-organisation walkthrough. |
| `client.js` | Full flow: `connectTenant`, `ensureOrganisationAndAgent`, `registerContract`, `ensurePolicyMap`, `storePolicy`, `checkToken`, `forgetPolicy`, `runTeeCheck`. |
| `run-check.mjs` | CLI: fetch live GoPlus and DexScreener data for one token, score it locally, then run one TEE check. |

## One-time setup (needs a claimed key)

```bash
# 1. Claim a key, self-serve and free, in your own browser:
#    https://www.terminal3.io/claim-page
#    The key is shown once. Save it in your shell, never in a file.
export T3N_API_KEY="<key>"
export T3N_PRIVATE_KEY="<same key>"

# 2. Connect, prints did:t3n
npm run quickstart

# 3. Organisation (once), agent, fund with 5 credits
npx tsx src/t3/quickstart.ts --org
npx tsx src/t3/quickstart.ts --agent
npx tsx src/t3/quickstart.ts --fund-agent

# 4. Register the contract, create the policy map, store the policy,
#    and run one live TEE check (BSC example, a real token address)
node src/t3/run-check.mjs bsc 0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82
```

## API notes, verified against installed @terminal3/t3n-sdk 5.44.1

- `TenantClient` takes a config object `{ t3n, tenantDid, environment, baseUrl }`.
- `contracts.register({ tail, version, wasm })` returns `{ name, contract_id }`.
- `contracts.execute(tail, { version, functionName, input })` takes the input as a plain object.
- `maps.create({ tail, visibility, writers, readers })`, readers and writers are `"all"` or `{ only: [contractId] }`. Omitting readers defaults to deny-all.
- `TenantMapsNamespace` in 5.44.1 has no `list()` method. Map existence is checked with `maps.getStatus(tail)`, where `"absent"` means the name is free.
- The policy is stored through the contract `store` export, not through `maps.entrySet`, because the contract keys rows by the caller DID hex.
- `createOrganisation(name)` returns a `Did` object, take `.value`. `createAgent(orgDid, name)` returns `{ agentDid, apiKey, keyId }`, apiKey shown once. Leave out `initialCredits`, it would fund from the organisation balance, which is zero. `fundAgent(agentDid, toBaseUnits(5))` funds 5 credits from your own balance.
