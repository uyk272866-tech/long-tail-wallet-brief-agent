# Demo video script (≤3 minutes)

Record after the CoinGecko Demo key is in `.env` so every number on screen
is live. Use a wallet with real holdings for the brief shot (your own, or
any public wallet). Target runtime ≈ 2:30.

## 0:00–0:20 — Hook

- **Screen:** Wallet Brief Agent home page.
- **Say:** "Checking a Solana wallet usually means three tabs: an explorer
  for holdings, CoinGecko for prices, and a spreadsheet to make sense of
  it. Wallet Brief Agent does it in one paste."

## 0:20–0:45 — The paste

- **Screen:** Paste a wallet address, click **Generate brief**. Let the
  loading state show.
- **Say:** "I paste any Solana address. The agent reads holdings from
  Solana mainnet RPC — read-only, no signing — and pulls live prices,
  trending, and global market data from CoinGecko."

## 0:45–1:30 — The brief

- **Screen:** Scroll slowly: priced value, positions table, scores.
- **Say:** "Here's the brief. Every position priced from CoinGecko's
  markets endpoint with its 24-hour move. Anything the agent can't price
  is labelled unpriced and excluded — it never guesses. Then three
  scores: concentration risk, volatility exposure, and data confidence —
  how much of the book it could actually price."

## 1:30–2:05 — Context and watch list

- **Screen:** Market context + trending chips, then the watch list.
- **Say:** "CoinGecko's global and trending endpoints add context: total
  market cap, BTC dominance, what's trending — and whether you hold any
  of it. The watch list turns that into evidence-backed flags, each with
  the number behind it."

## 2:05–2:30 — Honesty + close

- **Screen:** Footer attribution, then terminal: `npm run demo -- <address>`
  printing the same brief; flash `npm test` passing.
- **Say:** "Every figure cites its endpoint, market data is attributed to
  CoinGecko, and without an API key the agent shows setup guidance
  instead of fake numbers. Zero dependencies, one command to run.
  Wallet Brief Agent — your wallet, briefed."
