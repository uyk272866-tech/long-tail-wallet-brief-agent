// A small, hand-checked map from well-known Solana SPL mint addresses to
// CoinGecko coin ids. This is deliberately conservative: a mint that is not
// listed here is reported as "unpriced" in the brief rather than guessed at.
// Extending coverage is a one-line change per token.

export const KNOWN_MINTS = {
  // Wrapped SOL (native SOL balance is handled separately via getBalance)
  So11111111111111111111111111111111111111112: { id: "solana", symbol: "SOL" },
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: { id: "usd-coin", symbol: "USDC" },
  Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: { id: "tether", symbol: "USDT" },
  JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN: { id: "jupiter-exchange-solana", symbol: "JUP" },
  DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263: { id: "bonk", symbol: "BONK" },
  EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm: { id: "dogwifcoin", symbol: "WIF" },
  HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3: { id: "pyth-network", symbol: "PYTH" },
  jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL: { id: "jito-governance-token", symbol: "JTO" },
  "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R": { id: "raydium", symbol: "RAY" },
  mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So: { id: "msol", symbol: "mSOL" },
};

export function lookupMint(mint) {
  return KNOWN_MINTS[mint] ?? null;
}
