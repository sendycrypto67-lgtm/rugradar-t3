// Live token data, ported from token-check-bot/goplus.py and dexscreener.py.
// Both APIs are free and need no API key.
// GoPlus: GET https://api.gopluslabs.io/api/v1/token_security/{chain_id}?contract_addresses={address}
// DexScreener: GET https://api.dexscreener.com/tokens/v1/{chain}/{address}

const GOPLUS_BASE = "https://api.gopluslabs.io/api/v1/token_security";
const DEX_BASE = "https://api.dexscreener.com/tokens/v1";

export const CHAINS = {
  eth: "1",
  ethereum: "1",
  1: "1",
  bsc: "56",
  bnb: "56",
  56: "56",
  polygon: "137",
  matic: "137",
  137: "137",
  arbitrum: "42161",
  arb: "42161",
  42161: "42161",
  optimism: "10",
  op: "10",
  10: "10",
  base: "8453",
  8453: "8453",
  solana: "solana",
  sol: "solana",
};

export const CHAIN_NAMES = {
  1: "Ethereum",
  56: "BSC",
  137: "Polygon",
  42161: "Arbitrum",
  10: "Optimism",
  8453: "Base",
  solana: "Solana",
};

const DEX_CHAIN_IDS = {
  1: "ethereum",
  56: "bsc",
  137: "polygon",
  42161: "arbitrum",
  10: "optimism",
  8453: "base",
  solana: "solana",
};

export const DEFAULT_CHAIN = "56";

export function resolveChain(text) {
  if (text === null || text === undefined) return DEFAULT_CHAIN;
  return CHAINS[String(text).trim().toLowerCase()] ?? null;
}

export function validAddress(address, chainId) {
  if (!address) return false;
  const a = address.trim();
  if (chainId === "solana") return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a);
  return /^0x[0-9a-fA-F]{40}$/.test(a);
}

async function getJson(url, timeoutMs = 20000) {
  const res = await fetch(url, {
    headers: { "User-Agent": "rugradar-t3/0.1.0" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).host}`);
  return res.json();
}

export async function fetchTokenSecurity(address, chainId) {
  const url = `${GOPLUS_BASE}/${chainId}?contract_addresses=${address.trim()}`;
  const data = await getJson(url);
  if (data?.code !== 1) throw new Error(`GoPlus server code ${data?.code}`);
  const result = data?.result ?? {};
  const info = result[address] ?? result[address.toLowerCase()] ?? {};
  if (!info || (info.token_name === undefined && info.is_honeypot === undefined)) {
    throw new Error("Token unknown or data not available.");
  }
  return info;
}

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function normImageUrl(url) {
  if (!url || typeof url !== "string") return null;
  const u = url.trim();
  if (u.startsWith("ipfs://")) return `https://ipfs.io/ipfs/${u.slice("ipfs://".length)}`;
  if (u.startsWith("http://") || u.startsWith("https://")) return u;
  return null;
}

export async function fetchTokenMarket(address, chainId) {
  const dexChain = DEX_CHAIN_IDS[chainId];
  const empty = {
    has_pairs: false,
    image_url: null,
    liquidity_usd: null,
    price_usd: null,
    market_cap: null,
    fdv: null,
    volume_h24: null,
    dex_id: null,
    price_change_h24: null,
  };
  if (!dexChain) return empty;
  const pairs = await getJson(`${DEX_BASE}/${dexChain}/${address.trim()}`, 10000);
  if (!Array.isArray(pairs)) throw new Error("DexScreener unexpected response");
  let best = null;
  let bestLiq = -1;
  for (const pair of pairs) {
    const base = pair?.baseToken ?? {};
    if (String(base.address ?? "").toLowerCase() !== address.trim().toLowerCase()) continue;
    const liq = Number(pair?.liquidity?.usd ?? 0) || 0;
    if (liq > bestLiq) {
      best = pair;
      bestLiq = liq;
    }
  }
  if (!best) return empty;
  const info = best.info ?? {};
  return {
    has_pairs: true,
    image_url: normImageUrl(info.imageUrl),
    liquidity_usd: num(best.liquidity?.usd),
    price_usd: num(best.priceUsd),
    market_cap: num(best.marketCap),
    fdv: num(best.fdv),
    volume_h24: num(best.volume?.h24),
    dex_id: best.dexId ?? null,
    price_change_h24: num(best.priceChange?.h24),
  };
}
