#!/usr/bin/env node
// Local server for the front layer that behaves like thelanguagepage.com: the same routing decision
// (functions/_lib/lp-front.js frontRoute) and the same security headers, serving files from the source tree.
//   node tools/lp/server.mjs [--port 4810]          or import { startServer } for tests.
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import zlib from "node:zlib";
import { frontHeaders, frontRoute, isFrontPath } from "../../functions/_lib/lp-front.js";
import { workspaceFeatures } from "../../functions/_lib/workspace/features.js";
import { onRequest as audioRoute } from "../../functions/audio/[name].js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
  ".txt": "text/plain; charset=utf-8",
};
// Where a URL prefix lives in the source tree (public/ is copied to the dist root by Vite).
const MOUNTS = [
  ["/lp/", "lp/"],
  // The membership page's own code. It is not in lp/ because production has no such page; move it there to launch it.
  ["/lp/assets/strategies/", "tools/lp/workspace/client/"],
  // The same for the pack detail pages: production has none until a pack is approved.
  ["/lp/assets/strategies/", "tools/lp/packs/client/"],
  ["/assets/fonts/", "public/assets/fonts/"],
  ["/assets/", "assets/"],
  ["/shared/", "shared/"],
  ["/bcpss-teachers/", "bcpss-teachers/"], // the word popup imports its term matcher and speech helper from here
  ["/access-practice-lab/pictures/", "access-practice-lab/pictures/"],
  // Negative-control fixtures for tools/lp/check.mjs. Local server only; production never serves this path.
  ["/__fixtures/", "tools/lp/fixtures/"],
  // The vitals adapter imports the bare specifier "web-vitals", which Vite bundles in production. Locally the adapter is
  // served with that import pointed here, so pages load without a module-resolution error. Local server only.
  ["/__node_modules/web-vitals/", "node_modules/web-vitals/"],
];

function resolveFile(urlPath) {
  for (const [prefix, dir] of MOUNTS) {
    if (!urlPath.startsWith(prefix)) continue;
    let rel = urlPath.slice(prefix.length);
    if (rel === "" || rel.endsWith("/")) rel += "index.html";
    const abs = path.join(ROOT, dir, decodeURIComponent(rel));
    if (!abs.startsWith(path.join(ROOT, dir))) return null;
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) return abs;
  }
  return null;
}

// Production (Cloudflare) sends text assets as Brotli/gzip; without it byte weights and Lighthouse mobile scores read far worse
// locally than live. Compressed bodies are cached per file, encoding and mtime.
const COMPRESSIBLE = /^(text\/|application\/json|image\/svg\+xml|application\/wasm)/;
const packed = new Map();
function compress(req, filePath, type, body) {
  const accept = String(req.headers["accept-encoding"] || "");
  const enc = /\bbr\b/.test(accept) ? "br" : /\bgzip\b/.test(accept) ? "gzip" : "";
  if (!enc || !COMPRESSIBLE.test(type) || body.length < 1024) return { body };
  const key = `${filePath}|${enc}|${fs.statSync(filePath).mtimeMs}|${body.length}`;
  if (!packed.has(key))
    packed.set(
      key,
      enc === "br"
        ? zlib.brotliCompressSync(body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } })
        : zlib.gzipSync(body),
    );
  return { body: packed.get(key), enc };
}

/** An R2-like bucket over a directory of rendered clips, so /audio/ runs the real Pages Function locally. */
function directoryBucket(dir) {
  return {
    async get(key) {
      const file = path.join(dir, key.replace(/^audio\//, ""));
      if (!fs.existsSync(file)) return null;
      const body = fs.readFileSync(file);
      return { body, size: body.length, httpEtag: `"${body.length}"` };
    },
  };
}

/** audioDir: serve /audio/<key>.(mp3|marks.json|dialogue.json) from this folder through functions/audio. */
export function startServer({ port = 4810, audioDir = "", extraRoute, tls } = {}) {
  const protocol = tls ? "https" : "http";
  const handle = async (req, res) => {
    const url = new URL(req.url, `${protocol}://localhost:${server.address().port}`);
    if (extraRoute && (await extraRoute(req, res, url))) return;
    // What a deployed site answers while every optional workspace part is off.
    if (url.pathname === "/api/workspace/config") {
      res.writeHead(200, { "content-type": TYPES[".json"], "cache-control": "no-store" });
      return res.end(JSON.stringify(workspaceFeatures({}, url)));
    }
    if (audioDir && url.pathname.startsWith("/audio/")) {
      const out = await audioRoute({
        request: new Request(url, { method: req.method, headers: req.headers }),
        env: { DOWNLOADS: directoryBucket(audioDir) },
        params: { name: url.pathname.slice("/audio/".length) },
      });
      res.writeHead(out.status, Object.fromEntries(out.headers));
      return res.end(Buffer.from(await out.arrayBuffer()));
    }
    const route = isFrontPath(url.pathname) ? frontRoute(url.pathname) : { kind: "asset" };
    if (route.kind === "redirect") {
      res.writeHead(route.status, { Location: `${route.location}${url.search}` });
      return res.end();
    }
    if (route.kind === "missing") {
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("not a front-layer page (production sends this to eduwonderlab.com)");
    }
    const filePath = route.kind === "page" ? resolveFile(route.asset) : resolveFile(url.pathname);
    if (!filePath) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("not found");
    }
    const headers = new Headers({
      "Content-Type": TYPES[path.extname(filePath)] || "application/octet-stream",
    });
    const final = route.kind === "page" ? frontHeaders(url.pathname, headers) : headers;
    if (route.kind === "sw") final.set("Service-Worker-Allowed", "/");
    // Plain-http localhost: upgrading subresources to https would break every request.
    if (!tls && final.has("content-security-policy"))
      final.set(
        "content-security-policy",
        final.get("content-security-policy").replace("; upgrade-insecure-requests", ""),
      );
    let body = fs.readFileSync(filePath);
    if (url.pathname === "/assets/nt-web-vitals.js")
      body = Buffer.from(
        String(body).replace(
          /from "web-vitals"/,
          'from "/__node_modules/web-vitals/dist/web-vitals.js"',
        ),
      );
    const packedBody = compress(req, filePath, final.get("content-type") || "", body);
    if (packedBody.enc) final.set("content-encoding", packedBody.enc);
    final.set("vary", "Accept-Encoding");
    const out = {};
    for (const [k, v] of final) out[k] = v;
    res.writeHead(200, out);
    res.end(req.method === "HEAD" ? undefined : packedBody.body);
  };
  const server = tls ? https.createServer(tls, handle) : http.createServer(handle);
  return new Promise((resolve) =>
    server.listen(port, "127.0.0.1", () =>
      resolve({ server, base: `${protocol}://localhost:${server.address().port}` }),
    ),
  );
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(
    process.argv.includes("--port") ? process.argv[process.argv.indexOf("--port") + 1] : 4810,
  );
  const { base } = await startServer({ port });
  console.log(`lp server: ${base}`);
}
