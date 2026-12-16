#!/usr/bin/env node
// The site with student accounts switched on, over a database in memory. Loopback only; every person is made up, Google
// is never contacted, and everything is gone when this stops.
//   node tools/lp/accounts/staging.mjs [port]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { accountBarHtml } from "../../../functions/_lib/account-bar.js";
import { dispatchConnect } from "../../../functions/api/connect/[[path]].js";
import { localConnectDatabase } from "../connect/sqlite.mjs";
import { ephemeralLoopbackTls } from "../connect/test-tls.mjs";
import { startServer } from "../server.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const API = "/api/connect/";
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
};

/** Pages of the site that are not front-layer pages, served the way the lab host serves them. */
function labPage(url, res) {
  if (
    !/^\/(?:access-practice-lab|access-teacher|math|language-adventures|data|engine)\//.test(
      url.pathname,
    )
  )
    return false;
  const wanted = decodeURIComponent(url.pathname);
  const inside = (p) =>
    p.startsWith(`${ROOT}${path.sep}`) && fs.existsSync(p) && fs.statSync(p).isFile();
  let file = path.join(ROOT, wanted.endsWith("/") ? `${wanted}index.html` : wanted);
  if (!inside(file) && wanted.startsWith("/access-practice-lab/") && !path.extname(wanted))
    file = path.join(ROOT, "access-practice-lab/index.html");
  if (!inside(file)) return false;
  let body = fs.readFileSync(file);
  if (file.endsWith(".html")) body = accountBarHtml(String(body), url.pathname);
  res.writeHead(200, {
    "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream",
    "Cache-Control": "no-store",
  });
  res.end(body);
  return true;
}

export async function startAccountsStaging({ port = 0, env: overrides = {} } = {}) {
  const { db, sqlite } = localConnectDatabase();
  const stage = {
    sqlite,
    as: { teacher: "owner@gmail.com", family: "guardian@gmail.com" },
    env: {},
    down: false,
    dropReply: false,
  };
  const subs = new Map();
  const google = async (_, options) => {
    const [role, nonce] = options.body.get("code").split(".");
    const email = stage.as[role];
    if (!subs.has(email)) subs.set(email, String(subs.size + 1));
    const now = Math.floor(Date.now() / 1000);
    const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const claims = {
      sub: subs.get(email),
      email,
      email_verified: true,
      iss: "https://accounts.google.com",
      aud: options.body.get("client_id"),
      nonce,
      iat: now,
      exp: now + 3600,
    };
    return Response.json({ id_token: `${encode({ alg: "RS256" })}.${encode(claims)}.synthetic` });
  };
  const { server, base } = await startServer({
    port,
    tls: ephemeralLoopbackTls(),
    async extraRoute(req, res, url) {
      if (!url.pathname.startsWith(API)) return labPage(url, res);
      const route = url.pathname.slice(API.length);
      if (stage.down) {
        req.destroy();
        return true;
      }
      const out = await dispatchConnect(
        {
          env: {
            CONNECT_DB: db,
            CONNECT_ORIGIN: url.origin,
            CONNECT_ENABLED: "1",
            CONNECT_PRIVACY_KEY: "local-fixture-privacy-key-has-no-production-value",
            CONNECT_GOOGLE_CLIENT_ID: "synthetic-staging-client.apps.googleusercontent.com",
            CONNECT_GOOGLE_CLIENT_SECRET: "synthetic-fixture-not-a-real-value",
            CONNECT_TEACHER: "1",
            CONNECT_TEACHER_OPEN: "1",
            CONNECT_ACCOUNTS: "1",
            CONNECT_REAL_STUDENTS: "1",
            CONNECT_OWNER_EMAILS: "owner@gmail.com",
            ...overrides,
            ...stage.env,
          },
          request: new Request(url, {
            method: req.method,
            headers: req.headers,
            ...(req.method === "POST" ? { body: req, duplex: "half" } : {}),
          }),
          params: { path: route.split("/") },
        },
        { fetcher: google },
      );
      if (stage.dropReply && route === "sync" && req.method === "POST") {
        // The server took the save, but the answer never arrives.
        stage.dropReply = false;
        req.destroy();
        return true;
      }
      const headers = Object.fromEntries(out.headers);
      if (out.headers.has("Set-Cookie")) headers["set-cookie"] = out.headers.getSetCookie();
      if (route === "auth/start" && headers.location?.startsWith("https://accounts.google.com")) {
        const auth = new URL(headers.location).searchParams;
        headers.location = `${API}auth/callback?${new URLSearchParams({ state: auth.get("state"), code: `${url.searchParams.get("role")}.${auth.get("nonce")}` })}`;
      }
      res.writeHead(out.status, headers);
      res.end(Buffer.from(await out.arrayBuffer()));
      return true;
    },
  });
  return Object.assign(stage, { base, close: () => server.close() });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { base } = await startAccountsStaging({ port: Number(process.argv[2] ?? 4850) });
  console.log(
    `Accounts staging: ${base}/connect/ (teacher and owner sign-in is owner@gmail.com, made up)`,
  );
}
