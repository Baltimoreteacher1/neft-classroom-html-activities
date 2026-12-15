// Static server for the ACCESS ecosystem, shared by the foundation, engine and browser checks.
// Serves the source tree the way Pages serves dist/: clean URLs resolve to index.html, the Practice Lab's
// deep links fall back to its app shell, and /access-practice-lab/sw.js is served so the worker can register.
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { REPO_ROOT } from "./access-lab-content.mjs";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};

/**
 * @param {{ port?: number, root?: string }} [options] `root`: a built dist-shaped tree to serve first (the bundled lab);
 *   anything it lacks falls back to the repository, so a trimmed fixture still finds pictures and shared chrome.
 */
export function serveAccess({ port = 0, root } = {}) {
  // ACCESS_E2E_BUILT_DIST=<built dist> serves ONLY that tree (no repository fallback), so a file the build left out is a 404.
  const builtDist = process.env.ACCESS_E2E_BUILT_DIST;
  const roots = builtDist ? [builtDist] : root ? [root, REPO_ROOT] : [REPO_ROOT];
  const locate = (p) => {
    for (const base of roots) {
      const file = join(base, p.endsWith("/") ? `${p}index.html` : p);
      if (existsSync(file) && !statSync(file).isDirectory()) return file;
      // Vite's public/ directory is served at the site root in production (fonts live in /assets/fonts).
      const pub = join(base, "public", p);
      if (existsSync(pub) && statSync(pub).isFile()) return pub;
      const dirIndex = join(base, p, "index.html");
      if (existsSync(dirIndex)) return dirIndex;
    }
    if (p.startsWith("/access-practice-lab/") && !/\.[a-z0-9]+$/i.test(p))
      return join(roots[0], "access-practice-lab/index.html");
    return null;
  };
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const file = locate(p);
    if (!file) {
      res.writeHead(404);
      return res.end();
    }
    // Pages answers the extensionless app-shell mirror as HTML (functions/access-practice-lab/[[path]].js); without it
    // the worker would cache an octet-stream shell and a cold offline reload would download instead of render.
    const type = p === "/access-practice-lab/app-shell" ? TYPES[".html"] : TYPES[extname(file)];
    res.writeHead(200, {
      "content-type": type || "application/octet-stream",
      "cache-control": "no-store",
    });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve) =>
    server.listen(port, "127.0.0.1", () =>
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` }),
    ),
  );
}
