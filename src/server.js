// RugRadar T3 public dashboard, zero dependencies (Node >= 18).
// Serves the dashboard plus a tiny JSON API, with live GoPlus and
// DexScreener data (both free, no API key).
//
//   GET /                              dashboard
//   GET /api/trust/:chain/:address     live score card for one token
//   GET /api/leaderboard               most checked tokens, total checks,
//                                      and unique users (traction proof)
//   GET /api/health                    status, including TEE state
//
// No signup, no wallet, no user data stored. A check is logged as one
// line in data/checks.jsonl with a hashed client id (IP plus user agent,
// SHA-256, truncated). The raw IP is never stored.
//
// TEE state: TEE check is NOT active until a T3 key is claimed, the
// contract is registered, and RUGRADAR_TEE_ACTIVE=1 is set. Until then
// the server uses the local scorer (same rules as the TEE contract) and
// says so clearly in every response. See README.md.

import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CHAIN_NAMES,
  DEFAULT_CHAIN,
  fetchTokenMarket,
  fetchTokenSecurity,
  resolveChain,
  validAddress,
} from "./goplus.js";
import { scoreToken, toSignals } from "./scorer.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const DATA_DIR = join(ROOT, "data");
const LOG_FILE = join(DATA_DIR, "checks.jsonl");
const PORT = Number(process.env.PORT ?? 3000);
const STARTED_AT = Date.now();

export const TEE_ACTIVE = process.env.RUGRADAR_TEE_ACTIVE === "1";
export const TEE_NOTE = TEE_ACTIVE
  ? "TEE check aktif, policy privat dicek di dalam enclave Terminal 3."
  : "TEE check belum aktif, skor dihitung lokal dengan aturan yang sama seperti kontrak TEE. Butuh kunci T3 yang diklaim Sendy sendiri, lihat README.md.";

// In-memory traction log, loaded from data/checks.jsonl on start.
const checks = [];
const uniqueClients = new Set();

function loadLog() {
  try {
    if (!existsSync(LOG_FILE)) return;
    for (const line of readFileSync(LOG_FILE, "utf8").split("\n")) {
      if (!line.trim()) continue;
      try {
        const row = JSON.parse(line);
        checks.push(row);
        if (row.client) uniqueClients.add(row.client);
      } catch {
        // Skip one corrupt line, keep the rest.
      }
    }
  } catch {
    // No usable log yet, start empty.
  }
}

function clientHash(req) {
  const ip = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ?? req.socket?.remoteAddress ?? "unknown";
  const ua = req.headers["user-agent"] ?? "";
  return createHash("sha256").update(`${ip}|${ua}`).digest("hex").slice(0, 16);
}

function logCheck(req, chain, address, score) {
  const row = {
    at: new Date().toISOString(),
    chain,
    address: address.toLowerCase(),
    token: score.tokenSymbol ?? score.tokenName ?? address,
    verdict: score.verdict,
    trust: score.trust,
    grade: score.grade,
    client: clientHash(req),
  };
  checks.push(row);
  uniqueClients.add(row.client);
  try {
    mkdirSync(DATA_DIR, { recursive: true });
    appendFileSync(LOG_FILE, JSON.stringify(row) + "\n");
  } catch {
    // Logging must never break a check response.
  }
  return row;
}

function leaderboard() {
  const byToken = new Map();
  for (const row of checks) {
    const key = `${row.chain}:${row.address}`;
    const prev = byToken.get(key) ?? {
      chain: row.chain,
      address: row.address,
      token: row.token,
      checks: 0,
      last_verdict: row.verdict,
      last_trust: row.trust,
      last_at: row.at,
    };
    prev.checks += 1;
    prev.last_verdict = row.verdict;
    prev.last_trust = row.trust;
    prev.last_at = row.at;
    byToken.set(key, prev);
  }
  const topTokens = [...byToken.values()].sort((a, b) => b.checks - a.checks).slice(0, 10);
  return {
    total_checks: checks.length,
    unique_users: uniqueClients.size,
    top_tokens: topTokens,
    recent: checks.slice(-10).reverse(),
  };
}

function json(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

// One authenticated tenant session, reused for every TEE check. Connecting
// per request would redo the SIWE handshake on every page view.
let teeTenant = null;
let teeLastError = null;

async function getTeeTenant() {
  if (!teeTenant) {
    const { connectTenant } = await import("./t3/client.js");
    teeTenant = (await connectTenant()).tenant;
  }
  return teeTenant;
}

async function teeCheck(signals) {
  if (!TEE_ACTIVE) {
    return { status: "not_active", note: TEE_NOTE };
  }
  try {
    // checkToken needs the authenticated tenant: the contract keys the policy
    // by the calling DID, so a tenant-less call can never work.
    const { checkToken } = await import("./t3/client.js");
    const tenant = await getTeeTenant();
    const result = await checkToken(tenant, signals);
    teeLastError = null;
    return { status: "active", ...result };
  } catch (err) {
    teeLastError = err.message;
    return { status: "error", note: `TEE check gagal, skor lokal dipakai: ${err.message}` };
  }
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    const path = url.pathname;

    if (path === "/" || path === "/index.html") {
      const html = readFileSync(join(ROOT, "public", "index.html"), "utf8");
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(html);
      return;
    }

    if (path === "/api/health") {
      json(res, 200, {
        ok: true,
        service: "rugradar-t3",
        version: "0.1.0",
        tee_active: TEE_ACTIVE,
        tee_note: TEE_NOTE,
        tee_last_error: teeLastError,
        checks: checks.length,
        unique_users: uniqueClients.size,
        uptime_seconds: Math.floor((Date.now() - STARTED_AT) / 1000),
      });
      return;
    }

    if (path === "/api/leaderboard") {
      json(res, 200, leaderboard());
      return;
    }

    const trustMatch = path.match(/^\/api\/trust\/([^/]+)\/([^/]+)$/);
    if (trustMatch) {
      const chainId = resolveChain(decodeURIComponent(trustMatch[1]));
      const address = decodeURIComponent(trustMatch[2]).trim();
      if (!chainId) {
        json(res, 400, { error: "Chain tidak dikenal. Pakai bsc, eth, base, arbitrum, polygon, optimism, atau solana." });
        return;
      }
      if (!validAddress(address, chainId)) {
        json(res, 400, { error: "Format alamat kontrak tidak valid untuk chain ini." });
        return;
      }
      const info = await fetchTokenSecurity(address, chainId).catch((err) => {
        if (String(err.message).includes("unknown")) {
          const e = new Error("Token tidak dikenal GoPlus atau datanya belum tersedia.");
          e.status = 404;
          throw e;
        }
        throw err;
      });
      let market = null;
      let marketError = null;
      try {
        market = await fetchTokenMarket(address, chainId);
      } catch (err) {
        marketError = err.message;
      }
      const score = scoreToken(info);
      const signals = toSignals(info, market);
      const tee = await teeCheck(signals);
      logCheck(req, chainId, address, score);
      json(res, 200, {
        chain: chainId,
        chain_name: CHAIN_NAMES[chainId] ?? chainId,
        address,
        score,
        market,
        market_error: marketError,
        signals,
        tee,
        checked_at: new Date().toISOString(),
      });
      return;
    }

    json(res, 404, { error: "not found" });
  } catch (err) {
    json(res, err.status ?? 500, { error: err.message });
  }
});

loadLog();

if (import.meta.url === `file://${process.argv[1]}`) {
  server.listen(PORT, () => {
    console.log(`RugRadar T3 listening on http://localhost:${PORT}`);
    console.log(`TEE: ${TEE_NOTE}`);
  });
}

export { server };
