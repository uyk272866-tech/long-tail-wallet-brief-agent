# Wallet Brief Agent

Paste any Solana wallet address. An agent reads its holdings from Solana
mainnet RPC, prices them with live CoinGecko market data, and writes a
structured market brief — concentration risk, volatility exposure, top
movers, trending overlap, and an evidence-backed watch list.

Built for the **Superteam × CoinGecko Long Tail Hackathon** (AI Agents track).

![Live brief for a public wallet](screenshots/2-brief-state.png)

![Setup state without a CoinGecko key](screenshots/1-setup-state.png)

## Quick start

Requirements: Node.js 22 or later. No dependencies to install.

```bash
git clone https://github.com/uyk272866-tech/long-tail-wallet-brief-agent.git
cd long-tail-wallet-brief-agent
cp .env.example .env        # then add your free CoinGecko Demo key (see below)
npm start                   # web UI at http://localhost:4173
```

Or run the same brief in your terminal:

```bash
npm run demo -- <solana-wallet-address>
```

Run the unit tests (fixtures are clearly-labelled test data, never used by
the product path):

```bash
npm test
```

## Setup: CoinGecko Demo key

1. Get a free Demo key at <https://www.coingecko.com/en/api/pricing>.
2. Copy `.env.example` to `.env` and set `COINGECKO_API_KEY=your_key`.
3. Restart `npm start`.

The key is read from the environment only — it is never hard-coded, logged,
or committed (`.env` is git-ignored). Without a key, the UI and CLI show
setup guidance and refuse to display numbers: this agent briefs from live
data only and never shows placeholder figures.

Optional environment variables (see `.env.example`): `SOLANA_RPC_URL` to use
a different RPC endpoint, `PORT` for the web UI port.

## How CoinGecko data is used

CoinGecko is the market-data core of the brief. Three endpoints, all called
server-side with the `x-cg-demo-api-key` header:

| Endpoint | What it feeds in the brief |
| --- | --- |
| `GET /coins/markets?vs_currency=usd&ids=…&price_change_percentage=24h` | Price and 24h change for SOL and every recognised SPL holding; drives position values, shares, movers, and the volatility-exposure score |
| `GET /search/trending` | The trending strip, plus the "held and trending" overlap signal in the watch list |
| `GET /global` | Market context line: total market cap, 24h market-cap change, BTC dominance |

Design choices that keep the data honest:

- **Every number cites its source.** Each brief carries a `sources` list
  naming the exact endpoints that produced it, and the UI footer attributes
  "Market data by CoinGecko".
- **Unpriced stays unpriced.** Holdings whose mint is not in the hand-checked
  known-mint map (`src/known-mints.js`) are listed as unpriced and excluded
  from value totals, with a watch-list note that totals are a floor. The
  agent never guesses a price.
- **Data confidence is a score, not a footnote.** The brief reports what
  share of the book it could actually price.
- **Rate limits surface as errors**, not stale or fabricated numbers
  (HTTP 429 and 401/403 get explicit messages).

## Solana integration

Holdings come from Solana mainnet via JSON-RPC, strictly read-only:

- `getBalance` — native SOL balance.
- `getTokenAccountsByOwner` (SPL Token program, `jsonParsed`) — every SPL
  token account, merged by mint, empty accounts dropped.

No private key, no signing, no transactions. The default endpoint is the
public RPC (`https://api.mainnet-beta.solana.com`); point `SOLANA_RPC_URL`
at your own provider if you prefer. Wallet addresses are validated as
base58 before any call.

## How the agent reasons

`src/brief.js` is a pure, unit-tested reasoning layer over the two data
sources:

- **Concentration risk** — largest-position share blended with a
  Herfindahl-style sum of squared shares.
- **Volatility exposure** — value-weighted absolute 24h move across
  non-stablecoin positions (stables excluded so they cannot mask risk).
- **Data confidence** — share of positions that could be priced.
- **Watch list** — rule-based flags, each carrying its evidence
  (e.g. "SOL moved +9.2% in 24h and is 71% of priced value").

## Project layout

```
src/solana.js       read-only Solana RPC (getBalance, getTokenAccountsByOwner)
src/coingecko.js    CoinGecko Demo API client (markets, trending, global)
src/known-mints.js  hand-checked mint -> CoinGecko id map
src/brief.js        pure scoring + brief assembly (unit-tested)
src/agent.js        pipeline orchestration + .env loading
src/server.js       zero-dependency web server + JSON API
src/cli.js          terminal demo
public/index.html   single-page UI
test/               node:test unit tests (labelled test fixtures)
```

## Attribution & disclaimer

Market data by [CoinGecko](https://www.coingecko.com). Holdings read from
Solana mainnet RPC. The brief is informational only and is not financial
advice.

## License

MIT — see [LICENSE](LICENSE).
