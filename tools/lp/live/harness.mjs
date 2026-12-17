// Live Class Mode on the real Workers runtime: the Pages functions and the tlp-live-room Worker in one local workerd,
// with a small server in front that serves the lab from source. Local only. Everyone in it is made up.
//
// Live Mode is off in this repository, because student content may not leave a device until the owner turns that switch
// on. The harness copies the functions to a throwaway folder and turns the switch on in THAT copy of the registry.
// `egress: false` keeps the copy as it is, so the closed state is tested too.
import { execFileSync, spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { hashSecret, SCHEMA } from "../../../functions/_lib/class-platform/store.js";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".wasm": "application/wasm",
};
// The routes a live room uses, behind the site's real middleware.
const COPY = [
  "functions/_lib",
  "functions/_middleware.js",
  "functions/api/live",
  "functions/api/connect",
  "shared",
  "workers/live-room",
  "access-practice-lab/src",
  "access-teacher",
  "lp/assets",
];
/** A made-up class and its teacher passcode, the second way to prove a teacher. */
export const CLASS = Object.freeze({ code: "KPQMNR", passcode: "ABCD2345" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () =>
  new Promise((resolve) => {
    const s = net.createServer().listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });

export const hasWrangler = () => {
  try {
    execFileSync(process.env.WRANGLER || "wrangler", ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};

/** The lab from source. With `inner`, /api/ goes to the local Workers runtime on that port. */
function serveLab({ origin, inner = 0, registry = path.join(ROOT, "shared/flags/registry.js") }) {
  return http.createServer((req, res) => {
    const url = new URL(req.url, origin);
    if (inner && url.pathname.startsWith("/api/")) {
      // A browser will not store a __Host- cookie for plain http, so the test browser carries it under another name.
      const headers = {
        ...req.headers,
        ...(req.headers.cookie
          ? { cookie: req.headers.cookie.replace("local-connect=", "__Host-tlp-connect=") }
          : {}),
      };
      const up = http.request(
        { host: "127.0.0.1", port: inner, path: req.url, method: req.method, headers },
        (r) => {
          res.writeHead(r.statusCode, r.headers);
          r.pipe(res);
        },
      );
      up.on("error", () => res.writeHead(502).end());
      return req.pipe(up);
    }
    // What functions/_lib/language-page.js does on thelanguagepage.com (functions/language-page-host.test.mjs pins it).
    if (url.pathname === "/live")
      return res.writeHead(302, { location: `/access-practice-lab/live-join${url.search}` }).end();
    const p = decodeURIComponent(url.pathname);
    let file =
      p === "/shared/flags/registry.js"
        ? registry
        : path.join(ROOT, p.endsWith("/") ? `${p}index.html` : p);
    if (!fs.existsSync(file)) file = path.join(ROOT, "public", p);
    // ENGAGE_CSS=<file> stands in for access-practice-lab/engage.css on a branch that does not have it yet.
    if (!fs.existsSync(file) && p.endsWith("/engage.css") && process.env.ENGAGE_CSS)
      file = process.env.ENGAGE_CSS;
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      if (!p.startsWith("/access-practice-lab/") || /\.[a-z0-9]+$/i.test(p))
        return res.writeHead(404).end();
      file = path.join(ROOT, "access-practice-lab/index.html");
    }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
}

/** The lab alone, for a check that needs no room. */
export async function startStatic() {
  const port = await freePort();
  const origin = `http://localhost:${port}`;
  const server = serveLab({ origin });
  await new Promise((r) => server.listen(port, r));
  return {
    origin,
    stop() {
      server.closeAllConnections?.();
      server.close();
    },
  };
}

export async function startLive({ egress = true, roomService = true } = {}) {
  const wrangler = process.env.WRANGLER || "wrangler";
  const state = fs.mkdtempSync(path.join(os.tmpdir(), "tlp-live-"));
  const site = path.join(state, "site");
  for (const dir of COPY) {
    fs.mkdirSync(path.dirname(path.join(site, dir)), { recursive: true });
    fs.cpSync(path.join(ROOT, dir), path.join(site, dir), { recursive: true, dereference: true });
  }
  for (const name of ["node_modules", "data", "engine", "assets", "package.json"])
    fs.symlinkSync(path.join(ROOT, name), path.join(site, name));
  fs.mkdirSync(path.join(site, "dist"));
  fs.writeFileSync(path.join(site, "dist", "index.html"), "local");
  const registry = path.join(site, "shared/flags/registry.js");
  if (egress) {
    const text = fs.readFileSync(registry, "utf8");
    const at = text.indexOf('key: "student_content_egress"');
    fs.writeFileSync(
      registry,
      text.slice(0, at) + text.slice(at).replace("default: false", "default: true"),
    );
  }
  const date = /compatibility_date = "([^"]+)"/.exec(
    fs.readFileSync(path.join(ROOT, "wrangler.toml"), "utf8"),
  )[1];
  const db = (binding, name, n) =>
    `[[d1_databases]]\nbinding = "${binding}"\ndatabase_name = "${name}"\ndatabase_id = "00000000-0000-0000-0000-00000000000${n}"\n`;
  fs.writeFileSync(
    path.join(site, "wrangler.toml"),
    `name = "live-check"\npages_build_output_dir = "dist"\ncompatibility_date = "${date}"\n${db("CONNECT_DB", "tlp-connect", 1)}${db("DB", "live-db", 2)}${roomService ? '[[services]]\nbinding = "LIVE_ROOM"\nservice = "tlp-live-room"\n' : ""}`,
  );
  const env = { ...process.env, CI: "1", WRANGLER_SEND_METRICS: "false" };
  const d1 = (...args) => d1of("tlp-connect", ...args);
  const d1of = (name, ...args) =>
    execFileSync(
      wrangler,
      ["d1", "execute", name, "--local", "--persist-to", state, "--yes", ...args],
      { cwd: site, env, stdio: "pipe", encoding: "utf8" },
    );
  for (const file of fs.readdirSync(path.join(ROOT, "migrations-connect")).sort())
    d1("--file", path.join(ROOT, "migrations-connect", file));
  const cookie = randomBytes(32).toString("base64url");
  const teacher = "t".repeat(24);
  d1(
    "--command",
    `INSERT INTO connect_adult VALUES ('${teacher}','teacher','1','synthetic',1);INSERT INTO connect_session VALUES ('${createHash("sha256").update(cookie).digest("base64url")}','teacher','${teacher}',${Date.now() + 86_400_000});`,
  );
  const salt = "synthetic";
  const now = Date.now();
  d1of(
    "live-db",
    "--command",
    `${SCHEMA[0]};INSERT INTO class_platform_class (code, app, title, salt, teacher_hash, created_at, last_active_at, expires_at) VALUES ('${CLASS.code}','language','Made up','${salt}','${await hashSecret(salt, CLASS.passcode)}',${now},${now},${now + 86_400_000});`,
  );

  const inner = await freePort();
  const front = await freePort();
  const origin = `http://localhost:${front}`;
  const bindings = {
    CONNECT_ORIGIN: origin,
    CONNECT_ENABLED: "1",
    CONNECT_TEACHER: "1",
    CONNECT_TEACHER_OPEN: "1",
    CONNECT_PRIVACY_KEY: "local-check-key-with-no-production-value",
    CONNECT_GOOGLE_CLIENT_ID: "synthetic.apps.googleusercontent.com",
    CONNECT_GOOGLE_CLIENT_SECRET: "synthetic-fixture-not-a-real-value",
  };
  const child = spawn(
    wrangler,
    [
      "pages",
      "dev",
      "dist",
      "-c",
      "wrangler.toml",
      ...(roomService ? ["-c", "workers/live-room/wrangler.jsonc"] : []),
      "--port",
      String(inner),
      "--persist-to",
      state,
      ...Object.entries(bindings).flatMap(([k, v]) => ["--binding", `${k}=${v}`]),
    ],
    { cwd: site, env, stdio: ["ignore", "pipe", "pipe"], detached: true },
  );
  let log = "";
  for (const stream of [child.stdout, child.stderr]) stream.on("data", (chunk) => (log += chunk));

  const server = serveLab({ origin, inner, registry });
  // The WebSocket upgrade is passed through byte for byte.
  server.on("upgrade", (req, socket, head) => {
    const up = net.connect(inner, "127.0.0.1", () => {
      up.write(
        `${req.method} ${req.url} HTTP/1.1\r\n${req.rawHeaders.reduce((out, v, i) => out + (i % 2 ? `${v}\r\n` : `${v}: `), "")}\r\n`,
      );
      if (head.length) up.write(head);
      up.pipe(socket).pipe(up);
    });
    for (const s of [up, socket]) s.on("error", () => (up.destroy(), socket.destroy()));
  });
  await new Promise((r) => server.listen(front, r));

  const stop = () => {
    server.closeAllConnections?.();
    server.close();
    try {
      process.kill(-child.pid);
    } catch {
      /* already gone */
    }
    fs.rmSync(state, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
  for (let i = 0; ; i++) {
    const up = await fetch(`${origin}/api/live/status`).then(
      (r) => r.ok,
      () => false,
    );
    if (up) break;
    if (i > 240 || child.exitCode !== null) {
      stop();
      throw new Error(`the local runtime did not start:\n${log.slice(-3000)}`);
    }
    await wait(500);
  }
  return { origin, cookie, stop, log: () => log, state };
}
