// CoinGecko API client (Demo plan).
//
// Base: https://api.coingecko.com/api/v3
// Auth: header `x-cg-demo-api-key`, read from the COINGECKO_API_KEY
// environment variable. The key is never hard-coded and never logged.
//
// Endpoints used by the brief agent:
//   - coins/markets   prices + 24h change for the wallet's known holdings
//   - search/trending what the market is paying attention to right now
//   - global          total market cap / BTC dominance context
//
// Every response is returned together with the endpoint that produced it so
// the brief can cite its sources line by line.

const BASE_URL = "https://api.coingecko.com/api/v3";

export class MissingKeyError extends Error {
  constructor() {
    super(
      "COINGECKO_API_KEY is not set. Copy .env.example to .env, add a free " +
        "CoinGecko Demo key from https://www.coingecko.com/en/api/pricing, " +
        "and restart. The brief needs live CoinGecko data, so it will not " +
        "show placeholder numbers without a key.",
    );
    this.name = "MissingKeyError";
    this.code = "MISSING_COINGECKO_KEY";
  }
}

export function createCoinGeckoClient(apiKey, fetchImpl = fetch) {
  if (!apiKey || apiKey === "your_demo_key_here") {
    throw new MissingKeyError();
  }

  async function get(path, params = {}) {
    const url = new URL(BASE_URL + path);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    const res = await fetchImpl(url, {
      headers: { accept: "application/json", "x-cg-demo-api-key": apiKey },
    });
    if (res.status === 401 || res.status === 403) {
      throw new Error(
        `CoinGecko rejected the API key (HTTP ${res.status}). ` +
          "Check COINGECKO_API_KEY is a valid Demo key.",
      );
    }
    if (res.status === 429) {
      throw new Error(
        "CoinGecko rate limit hit (HTTP 429). The Demo plan is limited; " +
          "wait a minute and run the brief again.",
      );
    }
    if (!res.ok) {
      throw new Error(`CoinGecko ${path} failed with HTTP ${res.status}`);
    }
    return { data: await res.json(), source: `CoinGecko GET ${path}` };
  }

  return {
    // ids: array of CoinGecko coin ids, e.g. ["solana", "usd-coin"]
    async markets(ids) {
      if (ids.length === 0) return { data: [], source: "CoinGecko GET /coins/markets" };
      return get("/coins/markets", {
        vs_currency: "usd",
        ids: ids.join(","),
        price_change_percentage: "24h",
      });
    },

    async trending() {
      const { data, source } = await get("/search/trending");
      const coins = (data.coins ?? []).map((entry, i) => ({
        rank: i + 1,
        id: entry.item.id,
        name: entry.item.name,
        symbol: entry.item.symbol,
        marketCapRank: entry.item.market_cap_rank ?? null,
      }));
      return { data: coins, source };
    },

    async global() {
      const { data, source } = await get("/global");
      const d = data.data ?? {};
      return {
        data: {
          totalMarketCapUsd: d.total_market_cap?.usd ?? null,
          marketCapChange24hPct: d.market_cap_change_percentage_24h_usd ?? null,
          btcDominancePct: d.market_cap_percentage?.btc ?? null,
          ethDominancePct: d.market_cap_percentage?.eth ?? null,
          activeCryptocurrencies: d.active_cryptocurrencies ?? null,
        },
        source,
      };
    },
  };
}
