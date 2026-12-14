# Build-in-public X posts

Post from your own X account. Attach a screenshot or the demo video to
post 1. Replace the repo link if it changes.

## Post 1 — launch (attach demo video or UI screenshot)

Building in public for the Long Tail hackathon 🧵

Wallet Brief Agent: paste any Solana wallet → an agent reads holdings from
Solana RPC, prices them with live @coingecko_api data, and writes a market
brief — concentration, volatility, movers, trending overlap.

@superteam
https://github.com/uyk272866-tech/long-tail-wallet-brief-agent

## Post 2 — design decision

One rule for my Long Tail build: no fake numbers.

No CoinGecko key? The agent shows setup guidance.
Token it can't price? Labelled "unpriced", excluded from totals.
Every figure cites the endpoint that produced it.

Data honesty is a feature. @coingecko_api @superteam

## Post 3 — how it works

Under the hood:
• Solana RPC getBalance + getTokenAccountsByOwner (read-only)
• CoinGecko /coins/markets, /search/trending, /global
• Pure scoring layer: concentration, volatility exposure, data confidence
• Zero dependencies, Node 22, one command to run

@coingecko_api @superteam
