// The brief agent's reasoning layer.
//
// Inputs are plain data objects that came from live API responses:
//   wallet   - from src/solana.js readWallet()
//   markets  - CoinGecko /coins/markets rows for the known holdings
//   trending - CoinGecko /search/trending, normalised
//   global   - CoinGecko /global, normalised
// This module is pure (no I/O) so the scoring logic is unit-testable.
// It never invents a number: anything it cannot price is labelled unpriced,
// and every figure in the output traces back to one of the inputs above.

import { lookupMint } from "./known-mints.js";

const STABLE_IDS = new Set(["usd-coin", "tether"]);

function round(n, digits = 2) {
  if (n === null || n === undefined || Number.isNaN(n)) return null;
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

function band(score) {
  if (score >= 70) return "high";
  if (score >= 40) return "medium";
  return "low";
}

// Turn raw wallet holdings + CoinGecko market rows into priced positions.
export function pricePositions(wallet, markets) {
  const marketById = new Map(markets.map((m) => [m.id, m]));
  const positions = [];

  // Native SOL is always a position, priced via the "solana" coin id.
  if (wallet.solBalance > 0) {
    const m = marketById.get("solana");
    positions.push({
      symbol: "SOL",
      name: "Solana (native)",
      mint: null,
      amount: wallet.solBalance,
      priceUsd: m?.current_price ?? null,
      change24hPct: m?.price_change_percentage_24h ?? null,
      valueUsd: m ? wallet.solBalance * m.current_price : null,
      priced: Boolean(m),
    });
  }

  for (const token of wallet.tokens) {
    const known = lookupMint(token.mint);
    const m = known ? marketById.get(known.id) : undefined;
    positions.push({
      symbol: known?.symbol ?? "UNKNOWN",
      name: m?.name ?? null,
      mint: token.mint,
      coinId: known?.id ?? null,
      amount: token.amount,
      priceUsd: m?.current_price ?? null,
      change24hPct: m?.price_change_percentage_24h ?? null,
      valueUsd: m ? token.amount * m.current_price : null,
      priced: Boolean(m),
    });
  }

  positions.sort((a, b) => (b.valueUsd ?? -1) - (a.valueUsd ?? -1));
  return positions;
}

export function scoreBrief(positions, trending) {
  const priced = positions.filter((p) => p.priced && p.valueUsd !== null);
  const totalValueUsd = priced.reduce((sum, p) => sum + p.valueUsd, 0);

  for (const p of positions) {
    p.sharePct =
      p.priced && totalValueUsd > 0 ? round((p.valueUsd / totalValueUsd) * 100, 1) : null;
  }

  // Concentration: share of value in the single largest position, plus a
  // Herfindahl-style sum of squared shares for the whole book.
  const topShare = priced.length && totalValueUsd > 0
    ? Math.max(...priced.map((p) => p.valueUsd)) / totalValueUsd
    : 0;
  const hhi = priced.reduce(
    (sum, p) => sum + (totalValueUsd > 0 ? (p.valueUsd / totalValueUsd) ** 2 : 0),
    0,
  );
  const concentrationScore = Math.round(Math.min(100, (topShare * 0.6 + hhi * 0.4) * 100));

  // Volatility exposure: value-weighted absolute 24h move, stablecoins
  // excluded because their ~0% move would hide real exposure.
  const volatile = priced.filter((p) => !STABLE_IDS.has(p.coinId) && p.symbol !== "USDC" && p.symbol !== "USDT");
  const volatileValue = volatile.reduce((sum, p) => sum + p.valueUsd, 0);
  const weightedMove = volatileValue > 0
    ? volatile.reduce((sum, p) => sum + p.valueUsd * Math.abs(p.change24hPct ?? 0), 0) / volatileValue
    : 0;
  // A 10% weighted daily move saturates the score.
  const volatilityScore = Math.round(Math.min(100, weightedMove * 10));

  // Data confidence: how much of the book (by position count) we could price.
  const pricedShare = positions.length ? priced.length / positions.length : 0;
  const dataConfidenceScore = Math.round(pricedShare * 100);

  // Movers: priced positions with the largest absolute 24h change.
  const movers = [...priced]
    .filter((p) => p.change24hPct !== null)
    .sort((a, b) => Math.abs(b.change24hPct) - Math.abs(a.change24hPct))
    .slice(0, 3)
    .map((p) => ({
      symbol: p.symbol,
      change24hPct: round(p.change24hPct, 2),
      sharePct: p.sharePct,
    }));

  // Trending overlap: held coins that are also on CoinGecko trending.
  const trendingIds = new Set(trending.map((t) => t.id));
  const trendingHeld = priced
    .filter((p) => (p.coinId && trendingIds.has(p.coinId)) || (p.symbol === "SOL" && trendingIds.has("solana")))
    .map((p) => p.symbol);

  // Watch list: rules over the numbers above, each with its evidence.
  const watch = [];
  if (topShare >= 0.6 && priced.length > 1) {
    watch.push(
      `One position is ${round(topShare * 100, 1)}% of priced value — ` +
        "the brief's outcome mostly rides on a single asset.",
    );
  }
  for (const m of movers) {
    if (Math.abs(m.change24hPct) >= 8) {
      watch.push(
        `${m.symbol} moved ${m.change24hPct}% in 24h and is ${m.sharePct}% of priced value.`,
      );
    }
  }
  if (trendingHeld.length > 0) {
    watch.push(`Held and trending on CoinGecko right now: ${trendingHeld.join(", ")}.`);
  }
  const unpriced = positions.filter((p) => !p.priced);
  if (unpriced.length > 0) {
    watch.push(
      `${unpriced.length} position(s) could not be priced from the known-mint map ` +
        "and are excluded from value totals — treat totals as a floor, not the full book.",
    );
  }
  if (watch.length === 0) {
    watch.push("No concentration, mover, or trending signals crossed the watch thresholds today.");
  }

  return {
    totalValueUsd: round(totalValueUsd, 2),
    positionCount: positions.length,
    pricedCount: priced.length,
    unpricedCount: unpriced.length,
    scores: {
      concentration: { score: concentrationScore, band: band(concentrationScore) },
      volatilityExposure: { score: volatilityScore, band: band(volatilityScore) },
      dataConfidence: { score: dataConfidenceScore, band: band(dataConfidenceScore) },
    },
    movers,
    trendingHeld,
    watch,
  };
}

// Which CoinGecko ids to request for a wallet: SOL plus every known mint.
export function coinIdsForWallet(wallet) {
  const ids = new Set();
  if (wallet.solBalance > 0) ids.add("solana");
  for (const token of wallet.tokens) {
    const known = lookupMint(token.mint);
    if (known) ids.add(known.id);
  }
  return [...ids];
}

export function buildBrief({ wallet, markets, trending, global, sources, generatedAt }) {
  const positions = pricePositions(wallet, markets);
  const analysis = scoreBrief(positions, trending);
  return {
    wallet: wallet.address,
    generatedAt,
    summary: {
      totalValueUsd: analysis.totalValueUsd,
      positionCount: analysis.positionCount,
      pricedCount: analysis.pricedCount,
      unpricedCount: analysis.unpricedCount,
    },
    positions: positions.map((p) => ({
      symbol: p.symbol,
      name: p.name,
      mint: p.mint,
      amount: round(p.amount, 6),
      priceUsd: p.priceUsd,
      change24hPct: round(p.change24hPct, 2),
      valueUsd: round(p.valueUsd, 2),
      sharePct: p.sharePct,
      priced: p.priced,
    })),
    scores: analysis.scores,
    movers: analysis.movers,
    marketContext: global,
    trending: trending.slice(0, 7),
    trendingHeld: analysis.trendingHeld,
    watch: analysis.watch,
    sources,
    attribution: "Market data by CoinGecko. Holdings read from Solana mainnet RPC (read-only).",
    disclaimer:
      "Informational brief generated from public on-chain and market data. Not financial advice.",
  };
}
