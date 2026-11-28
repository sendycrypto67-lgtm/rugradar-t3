// Run one TEE policy check for a real token.
// Usage: node src/t3/run-check.mjs <chain> <address>
// Needs T3N_PRIVATE_KEY in the environment, plus a registered contract
// (runTeeCheck registers it from the built WASM file). Prints only the
// TEE answer: acceptable, score band, verdict. Never prints the policy.
import { fetchTokenMarket, fetchTokenSecurity, resolveChain, validAddress } from "../goplus.js";
import { scoreToken, toSignals } from "../scorer.js";
import { runTeeCheck } from "./client.js";

const [chainArg, address] = process.argv.slice(2);
const chainId = resolveChain(chainArg);
if (!chainId || !address || !validAddress(address, chainId)) {
  console.error("Usage: node src/t3/run-check.mjs <chain> <address>");
  process.exit(1);
}
const info = await fetchTokenSecurity(address, chainId);
const market = await fetchTokenMarket(address, chainId).catch(() => null);
const local = scoreToken(info);
console.log("Local score:", local.verdict, `${local.trust}/100`, `grade ${local.grade}`);
const result = await runTeeCheck(toSignals(info, market));
console.log("TEE check:", JSON.stringify(result, null, 2));
