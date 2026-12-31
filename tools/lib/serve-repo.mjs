// A static server over the working tree for browser checks: free port, no caching, nothing outside the repo.
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import { REPO_ROOT } from "./curriculum-source.mjs";

const TYPES = {
  ".html": "text/html",
  ".json": "application/json",
  ".mjs": "text/javascript",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".wasm": "application/wasm",
};

/** @returns {Promise<{ server: import("node:http").Server, base: string }>} */
export async function serveRepo() {
  const server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (path.endsWith("/")) path += "index.html";
    let file = resolve(REPO_ROOT, `.${path}`);
    if (!file.startsWith(`${resolve(REPO_ROOT)}/`)) return res.writeHead(403).end();
    if (!existsSync(file)) file = join(REPO_ROOT, "public", path);
    if (!existsSync(file) || !statSync(file).isFile()) return res.writeHead(404).end();
    res
      .writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" })
      .end(readFileSync(file));
  });
  await new Promise((r) => server.listen(0, r));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}
