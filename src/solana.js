// Read-only Solana RPC access.
//
// The agent only ever calls two read methods on the public mainnet RPC:
//   - getBalance            -> native SOL balance (lamports)
//   - getTokenAccountsByOwner (jsonParsed, SPL Token program)
//                           -> every SPL token account the wallet owns
// It never signs, never sends a transaction, and needs no private key.

const TOKEN_PROGRAM_ID = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const LAMPORTS_PER_SOL = 1_000_000_000;

// Base58 alphabet used by Solana addresses (no 0, O, I, l).
const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function isValidSolanaAddress(address) {
  return typeof address === "string" && BASE58_RE.test(address.trim());
}

async function rpcCall(rpcUrl, method, params, fetchImpl) {
  const res = await fetchImpl(rpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!res.ok) {
    throw new Error(`Solana RPC ${method} failed with HTTP ${res.status}`);
  }
  const body = await res.json();
  if (body.error) {
    throw new Error(`Solana RPC ${method} error: ${body.error.message ?? "unknown"}`);
  }
  return body.result;
}

// Returns { address, solBalance, tokens: [{ mint, amount, decimals }] }
// amount is the UI amount (already divided by 10^decimals) as a number.
export async function readWallet(rpcUrl, address, fetchImpl = fetch) {
  const owner = address.trim();

  const balanceResult = await rpcCall(rpcUrl, "getBalance", [owner], fetchImpl);
  const solBalance = balanceResult.value / LAMPORTS_PER_SOL;

  const accountsResult = await rpcCall(
    rpcUrl,
    "getTokenAccountsByOwner",
    [owner, { programId: TOKEN_PROGRAM_ID }, { encoding: "jsonParsed" }],
    fetchImpl,
  );

  const tokens = [];
  for (const entry of accountsResult.value ?? []) {
    const info = entry?.account?.data?.parsed?.info;
    if (!info?.mint || !info?.tokenAmount) continue;
    const uiAmount = info.tokenAmount.uiAmount;
    // Skip empty token accounts: they carry no economic signal for a brief.
    if (!uiAmount || uiAmount <= 0) continue;
    tokens.push({
      mint: info.mint,
      amount: uiAmount,
      decimals: info.tokenAmount.decimals,
    });
  }

  // Merge duplicate mints (a wallet can hold several accounts for one mint).
  const byMint = new Map();
  for (const t of tokens) {
    const prev = byMint.get(t.mint);
    if (prev) prev.amount += t.amount;
    else byMint.set(t.mint, { ...t });
  }

  return { address: owner, solBalance, tokens: [...byMint.values()] };
}
