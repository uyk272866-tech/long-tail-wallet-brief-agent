#!/usr/bin/env node
// CLI demo: npm run demo -- <solana-wallet-address>
// Prints the same brief the web UI renders, as readable text.

import { loadDotEnv, configFromEnv, runBrief } from "./agent.js";

loadDotEnv();
const address = process.argv[2];

if (!address) {
  console.error("Usage: npm run demo -- <solana-wallet-address>");
  process.exit(2);
}

function fmtUsd(n) {
  return n === null || n === undefined
    ? "unpriced"
    : "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

try {
  const brief = await runBrief(address, configFromEnv());
  const lines = [];
  lines.push(`Wallet Brief — ${brief.wallet}`);
  lines.push(`Generated ${brief.generatedAt}`);
  lines.push("");
  lines.push(
    `Priced value ${fmtUsd(brief.summary.totalValueUsd)} across ` +
      `${brief.summary.pricedCount} priced position(s)` +
      (brief.summary.unpricedCount ? `, ${brief.summary.unpricedCount} unpriced` : ""),
  );
  lines.push("");
  lines.push("Positions:");
  for (const p of brief.positions) {
    const change = p.change24hPct === null ? "" : ` (${p.change24hPct >= 0 ? "+" : ""}${p.change24hPct}% 24h)`;
    lines.push(
      `  ${p.symbol.padEnd(8)} ${String(p.amount).padStart(14)}  ${fmtUsd(p.valueUsd).padStart(12)}${change}`,
    );
  }
  lines.push("");
  lines.push(
    `Scores — concentration ${brief.scores.concentration.score}/100 (${brief.scores.concentration.band}), ` +
      `volatility exposure ${brief.scores.volatilityExposure.score}/100 (${brief.scores.volatilityExposure.band}), ` +
      `data confidence ${brief.scores.dataConfidence.score}/100 (${brief.scores.dataConfidence.band})`,
  );
  if (brief.marketContext?.totalMarketCapUsd) {
    lines.push(
      `Market context — total market cap ${fmtUsd(brief.marketContext.totalMarketCapUsd)}, ` +
        `BTC dominance ${brief.marketContext.btcDominancePct?.toFixed(1)}%`,
    );
  }
  lines.push("");
  lines.push("Watch list:");
  for (const w of brief.watch) lines.push(`  - ${w}`);
  lines.push("");
  lines.push(`Sources: ${brief.sources.join("; ")}`);
  lines.push(brief.attribution);
  lines.push(brief.disclaimer);
  console.log(lines.join("\n"));
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
