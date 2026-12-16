// Connect sign-in and the workspace API for the local server, set up as production is: any Google account, saved weeks and
// teams, nothing about money or students. Synthetic, in memory, loopback only. Google is never contacted: its
// sign-in page is skipped (the X-Test-Account header says who "signed in") and its token exchange is answered here.
import { dispatchConnect } from "../../../functions/api/connect/[[path]].js";
import { dispatchWorkspace } from "../../../functions/api/workspace/[[path]].js";
import { localConnectDatabase } from "../connect/sqlite.mjs";
import { startServer } from "../server.mjs";
import { localWorkspaceDatabase } from "./sqlite.mjs";

/** `code` is "<account number>.<nonce>", as skipGoogle() makes it. */
function syntheticGoogle(endpoint, options) {
  if (endpoint !== "https://oauth2.googleapis.com/token") throw new Error("no network here");
  const [sub, nonce] = options.body.get("code").split(".");
  const now = Math.floor(Date.now() / 1000);
  const part = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
  const claims = {
    sub,
    email: `teacher${sub}@example.test`,
    email_verified: true,
    iss: "https://accounts.google.com",
    aud: options.body.get("client_id"),
    nonce,
    iat: now,
    exp: now + 3600,
  };
  return Response.json({ id_token: `${part({ alg: "RS256" })}.${part(claims)}.synthetic` });
}

/** The address Google would send the browser back to once this account signed in. */
function skipGoogle(location, account) {
  const google = new URL(location);
  if (google.hostname !== "accounts.google.com") return location;
  const q = google.searchParams;
  if (q.get("scope") !== "openid email") throw new Error("sign-in asks for more than an email");
  const back = new URL(q.get("redirect_uri"));
  back.search = new URLSearchParams({
    state: q.get("state"),
    code: `${account}.${q.get("nonce")}`,
  });
  return back.href;
}

export function startAccountStaging({ overrides = {} } = {}) {
  const connect = localConnectDatabase();
  const { db } = localWorkspaceDatabase();
  const key = "local-staging-key-with-no-production-value";
  return startServer({
    port: 0,
    async extraRoute(req, res, url) {
      const api = /^\/api\/(connect|workspace)\/(.*)$/.exec(url.pathname);
      if (!api) return false;
      const env = {
        CONNECT_DB: connect.db,
        CONNECT_ENABLED: "1",
        CONNECT_ORIGIN: url.origin,
        CONNECT_PRIVACY_KEY: key,
        CONNECT_GOOGLE_CLIENT_ID: "synthetic-client.apps.googleusercontent.com",
        CONNECT_GOOGLE_CLIENT_SECRET: "synthetic-fixture-not-a-real-value",
        CONNECT_TEACHER: "1",
        CONNECT_TEACHER_OPEN: "1",
        WORKSPACE_DB: db,
        WORKSPACE_ENABLED: "1",
        WORKSPACE_ORIGIN: url.origin,
        WORKSPACE_PRIVACY_KEY: key,
        WORKSPACE_SYNC: "1",
        WORKSPACE_TEAMS: "1",
        ...overrides,
      };
      const request = new Request(url, {
        method: req.method,
        headers: req.headers,
        ...(req.method === "POST" ? { body: req, duplex: "half" } : {}),
      });
      const params = { path: api[2].split("/") };
      const out =
        api[1] === "connect"
          ? await dispatchConnect({ env, request, params }, { fetcher: syntheticGoogle })
          : await dispatchWorkspace({ env, request, params });
      const headers = {};
      for (const [k, v] of out.headers) if (k !== "set-cookie") headers[k] = v;
      if (headers.location)
        headers.location = skipGoogle(
          new URL(headers.location, url.origin).href,
          req.headers["x-test-account"],
        );
      const cookies = out.headers.getSetCookie();
      if (cookies.length) headers["Set-Cookie"] = cookies;
      res.writeHead(out.status, headers);
      res.end(Buffer.from(await out.arrayBuffer()));
      return true;
    },
  });
}
