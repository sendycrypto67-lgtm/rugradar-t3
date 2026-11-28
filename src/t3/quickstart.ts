// RugRadar T3 quickstart, following docs.terminal3.io Quickstart.
// Run: npx tsx src/t3/quickstart.ts
// Needs T3N_API_KEY in the environment (never in a file). Claim one at
// https://www.terminal3.io/claim-page
// Optional flags:
//   --org         create an organisation (required even solo, before any
//                 agent can be created or funded). Guarded by ORG_DID.
//   --agent       create the RugRadar agent through that organisation.
//                 Guarded by AGENT_DID. The agent apiKey is shown once.
//   --fund-agent  fund the agent with 5 credits from your own balance.

import {
  T3nClient,
  createEthAuthInput,
  eth_get_address,
  loadWasmComponent,
  metamask_sign,
  resolveTrustAnchor,
  setEnvironment,
  toBaseUnits,
} from "@terminal3/t3n-sdk";

setEnvironment("testnet");

const T3N_API_KEY = process.env.T3N_API_KEY;
if (!T3N_API_KEY) {
  console.error("T3N_API_KEY is not set. Export it in your shell (never in a file).");
  console.error("Claim a key at https://www.terminal3.io/claim-page");
  process.exit(1);
}

const wasmComponent = await loadWasmComponent();
const address = eth_get_address(T3N_API_KEY);
const t3n = new T3nClient({
  trustAnchor: await resolveTrustAnchor("testnet"),
  wasmComponent,
  handlers: {
    EthSign: metamask_sign(address, undefined, T3N_API_KEY),
  },
});
await t3n.handshake();
const did = await t3n.authenticate(createEthAuthInput(address));
const tenantDid = did.value;
console.log("Connected as:", tenantDid);

let orgDid = process.env.ORG_DID;
if (process.argv.includes("--org")) {
  if (!orgDid) {
    orgDid = (await t3n.createOrganisation("RugRadar T3")).value;
    console.log(`Created organisation ${orgDid}, run: export ORG_DID="${orgDid}"`);
  } else {
    console.log(`Reusing organisation ${orgDid}`);
  }
}

let agentDid = process.env.AGENT_DID;
if (process.argv.includes("--agent")) {
  if (!orgDid) {
    console.error("Set ORG_DID first (run with --org, or reuse an existing organisation).");
    process.exit(1);
  }
  if (!agentDid) {
    const agent = await t3n.createAgent(orgDid, "RugRadar Checker");
    agentDid = agent.agentDid.value;
    console.log(`Created agent ${agentDid}`);
    console.log("Agent apiKey is shown once, store it encrypted straight away.");
    console.log(`run: export AGENT_DID="${agentDid}" AGENT_API_KEY="<the key just printed by the SDK>"`);
    console.log("Agent apiKey value:", agent.apiKey);
  } else {
    console.log(`Reusing agent ${agentDid}`);
  }
}

if (process.argv.includes("--fund-agent")) {
  if (!agentDid) {
    console.error("Set AGENT_DID first (run with --agent).");
    process.exit(1);
  }
  await t3n.fundAgent(agentDid, toBaseUnits(5));
  console.log(`Funded ${agentDid} with 5 credits`);
}
