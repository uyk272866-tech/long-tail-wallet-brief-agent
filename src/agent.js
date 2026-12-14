// Orchestration: read the wallet from Solana, pull market data from
// CoinGecko, and hand both to the pure brief builder. Also loads a local
// .env file (KEY=value lines) so judges only need `cp .env.example .env`.

import { readFileSync, existsSync } from "node:fs";
import { readWallet, isValidSolanaAddress } from "./solana.js";
import { createCoinGeckoClient, MissingKeyError } from "./coingecko.js";
import { buildBrief, coinIdsForWallet } from "./brief.js";

export function loadDotEnv(path = ".env") {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

export function configFromEnv() {
  return {
    apiKey: process.env.COINGECKO_API_KEY ?? "",
    rpcUrl: process.env.SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com",
    port: Number(process.env.PORT ?? 4173),
  };
}

export function hasKey(config) {
  return Boolean(config.apiKey) && config.apiKey !== "your_demo_key_here";
}

// Runs the full agent pipeline for one wallet address.
// Throws MissingKeyError before any network call when no key is configured,
// so the UI/CLI can show setup guidance instead of fake numbers.
export async function runBrief(address, config, fetchImpl = fetch) {
  if (!isValidSolanaAddress(address ?? "")) {
    const err = new Error("That does not look like a Solana wallet address (base58, 32-44 chars).");
    err.code = "INVALID_ADDRESS";
    throw err;
  }
  if (!hasKey(config)) throw new MissingKeyError();

  const cg = createCoinGeckoClient(config.apiKey, fetchImpl);
  const wallet = await readWallet(config.rpcUrl, address, fetchImpl);
  const ids = coinIdsForWallet(wallet);

  const [markets, trending, global] = await Promise.all([
    cg.markets(ids),
    cg.trending(),
    cg.global(),
  ]);

  return buildBrief({
    wallet,
    markets: markets.data,
    trending: trending.data,
    global: global.data,
    sources: [
      "Solana RPC getBalance + getTokenAccountsByOwner (read-only)",
      markets.source,
      trending.source,
      global.source,
    ],
    generatedAt: new Date().toISOString(),
  });
}
