// Terminal 3 ADK client for RugRadar T3.
//
// Flow, in the official ADK shape (docs.terminal3.io):
//   1. Authenticate with SIWE (Ethereum wallet) to a TEE node.
//   2. Create an organisation first (required even solo), create an agent
//      through it, and fund the agent (see ensureOrganisationAndAgent).
//   3. Register the RugRadar TEE contract (tee-contract/) and create the
//      private policy map, readable and writable only by that contract.
//   4. Store the risk policy through the contract store function, then
//      invoke its check function: the contract reads the sealed policy,
//      scores the token signals supplied in the input, and answers with
//      acceptable plus a score band. The agent NEVER sees the policy.
//
// Needs, before first use:
//   - npm install @terminal3/t3n-sdk (optional dependency in package.json)
//   - a claimed T3 key plus test credits plus an organisation:
//     https://www.terminal3.io/claim-page (self-serve, free)
//   - T3N_PRIVATE_KEY in the environment, the private key of the ETH wallet
//     registered with Terminal 3. NEVER put it in a file, never commit it.
//     T3N_API_KEY is accepted as a fallback for the same key.
//
// API notes, verified against the installed @terminal3/t3n-sdk 5.44.1
// dist/index.d.ts (not guessed from older walkthroughs):
//   - TenantClient takes a config object: { t3n, tenantDid, environment,
//     baseUrl }. NOT (client, did).
//   - contracts.register({ tail, version, wasm }) returns
//     { name, contract_id }.
//   - contracts.execute(tail, { version, functionName, input }) takes the
//     input as a plain OBJECT. Passing a JSON string double-encodes it.
//   - maps.create({ tail, visibility, writers, readers }). ReaderSet and
//     WriterSet are "all" or { only: number[] } (contract ids). Omitting
//     readers defaults to deny-all.
//   - TenantMapsNamespace in 5.44.1 has NO list() method, so map existence
//     is checked with maps.getStatus(tail): "absent" means the name is free.
//   - The contract reads the policy from map z:<tid>:rugradar-policy under
//     the CALLER DID hex as key, so the policy must be stored through the
//     contract store export, NOT via maps entrySet.
//   - t3n.createOrganisation(name) returns a Did object, take .value.
//   - t3n.createAgent(orgDid, name) returns { agentDid, apiKey, keyId }.
//     The apiKey is shown once. Leave out initialCredits, it funds the
//     agent from the organisation balance, which is zero, so creation fails.
//   - t3n.fundAgent(agentDid, toBaseUnits(5)) funds 5 credits from your
//     own balance. 1 credit is 1,000,000 base units.
//
// The SDK is imported dynamically so the zero-dependency core (scorer,
// server) keeps working without it installed.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const POLICY_MAP_NAME = "rugradar-policy";
export const CONTRACT_TAIL = "rugradar-policy";
export const CONTRACT_VERSION = "0.1.0";
export const WASM_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "tee-contract",
  "target",
  "wasm32-wasip2",
  "release",
  "rugradar_policy.wasm",
);

// Default private risk policy. Stored sealed, never returned to a caller.
// Units are basis points (100 bps is 1 percent), liquidity is USD.
export const DEFAULT_POLICY = {
  max_buy_tax_bps: 1000,
  max_sell_tax_bps: 1000,
  max_top_holder_bps: 1000,
  require_not_honeypot: true,
  min_liquidity_usd: 1000,
};

async function loadSdk() {
  try {
    return await import("@terminal3/t3n-sdk");
  } catch {
    throw new Error(
      "T3 SDK not installed, run: npm install @terminal3/t3n-sdk " +
        "(after claiming a key at https://www.terminal3.io/claim-page)",
    );
  }
}

function requireKey() {
  const key = process.env.T3N_PRIVATE_KEY ?? process.env.T3N_API_KEY;
  if (!key) {
    throw new Error(
      "T3N_PRIVATE_KEY is not set, export it in your shell (never in a file). " +
        "It is the private key of the ETH wallet registered with Terminal 3.",
    );
  }
  return key;
}

export async function connectTenant(opts = {}) {
  const sdk = await loadSdk();
  const privateKey = requireKey();
  sdk.setEnvironment("testnet");
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  if (fetchImpl && fetchImpl !== globalThis.fetch) globalThis.fetch = fetchImpl;
  const wasmComponent = await sdk.loadWasmComponent();
  const address = sdk.eth_get_address(privateKey);
  const client = new sdk.T3nClient({
    wasmComponent,
    trustAnchor: await sdk.resolveTrustAnchor("testnet"),
    handlers: {
      EthSign: sdk.metamask_sign(address, undefined, privateKey),
    },
  });
  await client.handshake();
  const did = await client.authenticate(
    sdk.createEthAuthInput(sdk.eth_get_address(privateKey)),
  );
  const didValue = did?.value ?? did;
  const tenant = new sdk.TenantClient({
    t3n: client,
    tenantDid: didValue,
    environment: "testnet",
    baseUrl: sdk.NODE_URLS.testnet,
    fetch: fetchImpl,
  });
  return { sdk, client, tenant, did: didValue };
}

// Create the organisation (once, guarded by ORG_DID), create the agent
// through it (guarded by AGENT_DID), and fund the agent with 5 credits.
// Returns { orgDid, agentDid, agentApiKey }. The agent apiKey is shown
// once, store it encrypted straight away, it cannot be recovered.
export async function ensureOrganisationAndAgent(client, opts = {}) {
  const sdk = await loadSdk();
  let orgDid = process.env.ORG_DID ?? opts.orgDid;
  if (!orgDid) {
    orgDid = (await client.createOrganisation("RugRadar T3")).value;
    console.log(`Created organisation ${orgDid}, save it as ORG_DID.`);
  }
  let agentDid = process.env.AGENT_DID ?? opts.agentDid;
  let agentApiKey = process.env.AGENT_API_KEY ?? opts.agentApiKey;
  if (!agentDid) {
    const agent = await client.createAgent(orgDid, "RugRadar Checker");
    agentDid = agent.agentDid.value;
    agentApiKey = agent.apiKey;
    console.log(`Created agent ${agentDid}. Its apiKey is shown once, save it encrypted now.`);
  }
  if (opts.fund !== false) {
    await client.fundAgent(agentDid, sdk.toBaseUnits(5));
  }
  return { orgDid, agentDid, agentApiKey };
}

export async function registerContract(tenant, wasmBytes) {
  const reg = await tenant.contracts.register({
    tail: CONTRACT_TAIL,
    version: CONTRACT_VERSION,
    wasm: wasmBytes,
  });
  return reg;
}

export async function ensurePolicyMap(tenant, contractId) {
  const status = await tenant.maps.getStatus(POLICY_MAP_NAME);
  if (status !== "absent") return { tail: POLICY_MAP_NAME, status };
  return tenant.maps.create({
    tail: POLICY_MAP_NAME,
    visibility: "private",
    writers: { only: [contractId] },
    readers: { only: [contractId] },
  });
}

export async function storePolicy(tenant, policy = DEFAULT_POLICY) {
  return tenant.contracts.execute(CONTRACT_TAIL, {
    version: CONTRACT_VERSION,
    functionName: "store",
    input: policy,
  });
}

export async function forgetPolicy(tenant) {
  return tenant.contracts.execute(CONTRACT_TAIL, {
    version: CONTRACT_VERSION,
    functionName: "forget",
    input: {},
  });
}

// Ask the TEE contract: is this token acceptable under my sealed policy?
// signals is the public token signal object from src/scorer.js toSignals.
// The contract returns only { acceptable, risk_score, trust_score, grade,
// verdict, answers }, never the policy.
export async function checkToken(tenant, signals) {
  return tenant.contracts.execute(CONTRACT_TAIL, {
    version: CONTRACT_VERSION,
    functionName: "check",
    input: { signals },
  });
}

// One-shot flow for scripts: authenticate, reuse the registered contract
// (or register it exactly once if CONTRACT_ID is not set yet), create the
// policy map, store the policy, then run one TEE check. Returns the check
// result.
//
// Registering is a one-time, non-idempotent step: every registration mints
// a NEW contract_id and strands the policy map ACLs that were scoped to the
// old one. So CONTRACT_ID from .env always wins, and it is printed when a
// registration happens so it can be recorded immediately.
export async function runTeeCheck(signals, policy = DEFAULT_POLICY) {
  const { tenant } = await connectTenant();
  let contractId = process.env.CONTRACT_ID;
  if (contractId) {
    console.log(`Reusing registered contract ${contractId}`);
  } else {
    const wasmBytes = readFileSync(WASM_PATH);
    const reg = await registerContract(tenant, wasmBytes);
    contractId = reg.contract_id;
    console.log(`Registered contract ${CONTRACT_TAIL} v${CONTRACT_VERSION}: ${contractId}`);
    console.log(`Save it as CONTRACT_ID="${contractId}", it cannot be looked up again.`);
  }
  await ensurePolicyMap(tenant, contractId);
  await storePolicy(tenant, policy);
  return checkToken(tenant, signals);
}
