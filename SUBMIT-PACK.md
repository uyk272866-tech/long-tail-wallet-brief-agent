# Superteam Long Tail submission pack

Fill the Superteam Earn submission form with the values below. Items marked
are yours to complete tonight (wallet binding, demo video, X post).

## Title

Wallet Brief Agent — paste a Solana wallet, get a CoinGecko market brief

## Track

AI Agents

## One-line description

An agent that reads any Solana wallet's holdings from mainnet RPC, prices
them with live CoinGecko market data, and writes a structured brief:
concentration risk, volatility exposure, movers, trending overlap, and an
evidence-backed watch list.

## Long description

Checking a wallet today means an explorer for holdings, CoinGecko for
prices, and mental maths to join them. Wallet Brief Agent does it in one
paste.

How it works:
- Solana integration (read-only): getBalance + getTokenAccountsByOwner on
mainnet RPC. No private key, no signing, no transactions.
- CoinGecko data is the core: /coins/markets prices every recognised
holding with 24h change; /search/trending powers the trending strip and
the "held and trending" signal; /global adds total market cap and BTC
dominance context.
- Agent reasoning: concentration risk (largest share + Herfindahl blend),
volatility exposure (value-weighted 24h move, stablecoins excluded),
data confidence (share of the book actually priced), and a watch list
where every flag carries its evidence.
- Data honesty: unpriced holdings are labelled and excluded from totals;
every figure cites its source endpoint; without a CoinGecko key the app
shows setup guidance instead of placeholder numbers.
- Zero dependencies, Node 22, one command to run (npm start), plus a CLI
demo and unit tests.

## Links

- GitHub repo: https://github.com/uyk272866-tech/long-tail-wallet-brief-agent
- Demo video: https://youtu.be/yOHurWolgnk
- X build-in-public post: https://x.com/sliugq3w/status/2132496397375279613
- X account: @sliugq3w

## Setup for judges

1. git clone the repo (Node 22+, nothing to install)
2. cp.env.example.env and add a free CoinGecko Demo key
3. npm start → http://localhost:4173, paste any Solana wallet address
(or: npm run demo -- <address>)

## Checklist before submitting

- [] Superteam account wallet bound (Solflare address)
- [] CoinGecko Demo key in local.env only (never committed)
- [] Demo video ≤3 min recorded with live data, link above
- [] X post published tagging @coingecko_api and @superteam, link above
- [] Repo public, README +.env.example present, attribution visible
- [] Submit before 2026-12-16 07:59 CST (15 Dec 23:59 UTC)
