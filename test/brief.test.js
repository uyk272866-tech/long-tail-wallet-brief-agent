// Unit tests for the brief logic. All fixtures below are TEST DATA with
// round numbers chosen for arithmetic checks — they never enter the product
// path, which only ever renders live Solana RPC + CoinGecko responses.

import { test } from "node:test";
import assert from "node:assert/strict";
import { pricePositions, scoreBrief, coinIdsForWallet, buildBrief } from "../src/brief.js";
import { isValidSolanaAddress } from "../src/solana.js";
import { createCoinGeckoClient, MissingKeyError } from "../src/coingecko.js";

// TEST DATA wallet: 10 SOL, 100 USDC, 5 of an unknown mint.
const wallet = {
  address: "BprP4bKAXtMSF8F6kzXHZVGh3gQVSBEFVpGcoHQmDWY3",
  solBalance: 10,
  tokens: [
    { mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", amount: 100, decimals: 6 },
    { mint: "UnknownMint1111111111111111111111111111111", amount: 5, decimals: 6 },
  ],
};

// TEST DATA market rows: SOL at $200 (+10% 24h), USDC at $1 (0%).
const markets = [
  { id: "solana", name: "Solana", current_price: 200, price_change_percentage_24h: 10 },
  { id: "usd-coin", name: "USDC", current_price: 1, price_change_percentage_24h: 0 },
];

test("address validation accepts base58 and rejects junk", () => {
  assert.equal(isValidSolanaAddress(wallet.address), true);
  assert.equal(isValidSolanaAddress("not an address!"), false);
  assert.equal(isValidSolanaAddress(""), false);
});

test("coin ids requested cover SOL and known mints only", () => {
  assert.deepEqual(coinIdsForWallet(wallet).sort(), ["solana", "usd-coin"]);
});

test("positions are priced from market rows; unknown mint stays unpriced", () => {
  const positions = pricePositions(wallet, markets);
  const sol = positions.find((p) => p.symbol === "SOL");
  const unknown = positions.find((p) => p.symbol === "UNKNOWN");
  assert.equal(sol.valueUsd, 2000);
  assert.equal(sol.priced, true);
  assert.equal(unknown.priced, false);
  assert.equal(unknown.valueUsd, null);
});

test("scores: concentration high, volatility from SOL move, confidence 2/3", () => {
  const positions = pricePositions(wallet, markets);
  const analysis = scoreBrief(positions, [{ id: "solana", symbol: "SOL", rank: 1 }]);
  assert.equal(analysis.totalValueUsd, 2100);
  // Top position is 2000/2100 = 95.2% of priced value.
  assert.equal(analysis.scores.concentration.band, "high");
  // Volatile book is 100% SOL moving 10% -> score saturates at 100.
  assert.equal(analysis.scores.volatilityExposure.score, 100);
  assert.equal(analysis.scores.dataConfidence.score, 67);
  assert.deepEqual(analysis.trendingHeld, ["SOL"]);
  assert.ok(analysis.watch.some((w) => w.includes("unpriced") || w.includes("could not be priced")));
});

test("empty wallet briefs cleanly with zero totals", () => {
  const empty = { address: wallet.address, solBalance: 0, tokens: [] };
  const brief = buildBrief({
    wallet: empty,
    markets: [],
    trending: [],
    global: {},
    sources: ["test"],
    generatedAt: "2026-12-14T00:00:00.000Z",
  });
  assert.equal(brief.summary.totalValueUsd, 0);
  assert.equal(brief.summary.positionCount, 0);
});

test("missing CoinGecko key fails loudly instead of faking data", () => {
  assert.throws(() => createCoinGeckoClient(""), MissingKeyError);
  assert.throws(() => createCoinGeckoClient("your_demo_key_here"), MissingKeyError);
});
