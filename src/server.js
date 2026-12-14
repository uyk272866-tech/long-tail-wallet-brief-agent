#!/usr/bin/env node
// Zero-dependency HTTP server: serves the single-page UI and one JSON API.
//   GET /                 -> public/index.html
//   GET /api/status       -> { hasKey } so the UI can show setup guidance
//   GET /api/brief?address=<wallet> -> the agent's brief as JSON

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { loadDotEnv, configFromEnv, runBrief, hasKey } from "./agent.js";

loadDotEnv();
const config = configFromEnv();
const here = dirname(fileURLToPath(import.meta.url));
const indexPath = join(here, "..", "public", "index.html");

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  try {
    if (url.pathname === "/" || url.pathname === "/index.html") {
      const html = await readFile(indexPath, "utf8");
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }
    if (url.pathname === "/api/status") {
      sendJson(res, 200, { hasKey: hasKey(config) });
      return;
    }
    if (url.pathname === "/api/brief") {
      const address = url.searchParams.get("address") ?? "";
      const brief = await runBrief(address, config);
      sendJson(res, 200, brief);
      return;
    }
    sendJson(res, 404, { error: "not found" });
  } catch (err) {
    const status =
      err.code === "INVALID_ADDRESS" ? 400 : err.code === "MISSING_COINGECKO_KEY" ? 503 : 502;
    sendJson(res, status, { error: err.message, code: err.code ?? "UPSTREAM_ERROR" });
  }
});

server.listen(config.port, () => {
  console.log(`Wallet Brief Agent listening on http://localhost:${config.port}`);
  if (!hasKey(config)) {
    console.log(
      "No COINGECKO_API_KEY set: the UI will show setup guidance until you " +
        "copy .env.example to .env and add a free CoinGecko Demo key.",
    );
  }
});
