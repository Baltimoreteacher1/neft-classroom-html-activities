#!/usr/bin/env node
// Loopback-only QA. All records are synthetic and discarded when this process exits.
import { pathToFileURL } from "node:url";
import { dispatchConnect } from "../../../functions/api/connect/[[path]].js";
import { startServer } from "../server.mjs";
import { localConnectDatabase } from "./sqlite.mjs";

const profiles = {
  teacher: { sub: "1", email: "teacher@example-test.edu", hd: "example-test.edu" },
  family: { sub: "2", email: "synthetic-family@gmail.com" },
};
const CONNECT_API = "/api/connect/";

function syntheticGoogle(endpoint, options) {
  if (endpoint !== "https://oauth2.googleapis.com/token") {
    throw new Error("Synthetic staging cannot connect to external services");
  }
  const [role, nonce] = options.body.get("code").split(".");
  if (!Object.hasOwn(profiles, role)) return Response.json({}, { status: 401 });
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    ...profiles[role],
    email_verified: true,
    iss: "https://accounts.google.com",
    aud: options.body.get("client_id"),
    nonce,
    iat: now,
    exp: now + 3600,
  };
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return Response.json({ id_token: `${encode({ alg: "RS256" })}.${encode(claims)}.synthetic` });
}

export function startConnectStaging({ port = 0, enabled = true, tls } = {}) {
  const { db } = localConnectDatabase();
  return startServer({
    port,
    tls,
    async extraRoute(req, res, url) {
      if (!url.pathname.startsWith(CONNECT_API)) return false;
      const path = url.pathname.slice(CONNECT_API.length);
      const env = {
        CONNECT_DB: db,
        CONNECT_ORIGIN: url.origin,
        CONNECT_ENABLED: enabled ? "1" : "0",
        CONNECT_PRIVACY_KEY: "local-fixture-privacy-key-has-no-production-value",
        CONNECT_GOOGLE_CLIENT_ID: "synthetic-staging-client.apps.googleusercontent.com",
        CONNECT_GOOGLE_CLIENT_SECRET: "synthetic-fixture-not-a-real-value",
        CONNECT_TEACHER_DOMAINS: profiles.teacher.hd,
        CONNECT_TEACHER: "1",
        CONNECT_STUDENT: "1",
        CONNECT_FAMILY: "1",
        CONNECT_ASSIGNMENTS: "1",
        CONNECT_PROGRESS: "1",
        CONNECT_RECOMMENDATIONS: "1",
      };
      const request = new Request(url, {
        method: req.method,
        headers: req.headers,
        ...(req.method === "POST" ? { body: req, duplex: "half" } : {}),
      });
      const out = await dispatchConnect(
        { env, request, params: { path: path.split("/") } },
        { fetcher: syntheticGoogle },
      );
      const headers = Object.fromEntries(out.headers);
      if (out.headers.has("Set-Cookie")) headers["set-cookie"] = out.headers.getSetCookie();
      if (path === "auth/start" && headers.location) {
        const authorization = new URL(headers.location).searchParams;
        const state = authorization.get("state");
        const role = url.searchParams.get("role");
        headers.location = `${CONNECT_API}auth/callback?${new URLSearchParams({ state, code: `${role}.${authorization.get("nonce")}` })}`;
      }
      res.writeHead(out.status, headers);
      res.end(Buffer.from(await out.arrayBuffer()));
      return true;
    },
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.argv[2] ?? 4842);
  const { base } = await startConnectStaging({ port });
  console.log(
    `Synthetic Connect staging at ${base}/connect/ (teacher@example-test.edu / synthetic-family@gmail.com)`,
  );
}
