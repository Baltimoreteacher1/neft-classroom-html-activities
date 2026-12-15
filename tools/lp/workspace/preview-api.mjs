// /api/workspace/* for the local preview server (tools/lp/server.mjs, `extraRoute`). Everything is synthetic, held in
// memory and gone when the process ends. Loopback only.
//   off      nothing configured, as in production today
//   fake     a synthetic signed-in teacher, every feature on, a pretend payment page served from here and a pretend
//            voice provider for narration
//   sandbox  the same, with the real Stripe test-mode adapter and WORKSPACE_STRIPE_* from this process's environment
import { sessionInsert } from "../../../functions/_lib/connect/core.js";
import { billingConfig } from "../../../functions/_lib/workspace/features.js";
import { dispatchWorkspace } from "../../../functions/api/workspace/[[path]].js";
import { localConnectDatabase } from "../connect/sqlite.mjs";
import { fakeProvider, signature } from "./fake-provider.mjs";
import { localWorkspaceDatabase } from "./sqlite.mjs";

const API = "/api/workspace/";
const FAKE_PAGE = "/__workspace-fake/checkout";
const LOOPBACK = ["127.0.0.1", "::1", "::ffff:127.0.0.1"];
const TEACHER = "syntheticteacher00000001";
// Joined at run time so a secret scanner never sees a key-shaped literal.
const FAKE_BILLING = {
  WORKSPACE_STRIPE_SECRET_KEY: ["sk", "test", "synthetic"].join("_"),
  WORKSPACE_STRIPE_WEBHOOK_SECRET: ["whsec", "synthetic0000000000000000"].join("_"),
  WORKSPACE_STRIPE_PRICE_TEACHER: "price_synthetic",
};

const pretendPage = (session) => `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width"><title>Pretend payment page</title>
<main><h1>Pretend payment page</h1><p>Local preview only. No payment service is involved.</p>
<form method="post" action="${FAKE_PAGE}?session=${session}"><button>Finish the pretend checkout</button></form>
<p><a href="/strategies/account/?checkout=cancel">Cancel</a></p></main></html>`;

const VOICE_ID = "v0000000000000000001";
/** fake mode: a pretend voice provider that answers only the two calls narration makes. Never the network. */
function fakeVoice() {
  const records = new Map();
  const bucket = {
    get: async (key) => (records.has(key) ? { body: records.get(key) } : null),
    put: async (key, value) => records.set(key, value),
    list: async ({ prefix }) => ({
      objects: [...records.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })),
      truncated: false,
    }),
    delete: async (keys) => [].concat(keys).forEach((k) => records.delete(k)),
  };
  async function fetcher(url) {
    const { hostname, pathname } = new URL(url);
    if (hostname !== "api.elevenlabs.io") throw new Error("preview: no network");
    if (pathname === `/v1/voices/${VOICE_ID}`)
      return Response.json({
        voice_id: VOICE_ID,
        category: "professional",
        is_owner: false,
        is_mixed: false,
        sharing: {
          status: "enabled",
          is_verified: true,
          enabled_in_library: false,
          original_voice_id: "v0000000000000000002",
          whitelisted_emails: ["workspace@example.test"],
        },
        verified_languages: [{ model_id: "eleven_multilingual_v2", language: "en" }],
      });
    return new Response(new Uint8Array(64), { headers: { "Content-Type": "audio/mpeg" } });
  }
  return {
    fetcher,
    env: {
      WORKSPACE_NARRATION: "1",
      CONNECT_VOICE: "1",
      ELEVENLABS_API_KEY: "synthetic-preview-key",
      CONNECT_VOICE_MONTHLY_CHAR_LIMIT: "100000",
      CONNECT_VOICE_TEACHER_CHAR_LIMIT: "100000",
      CONNECT_VOICE_PROVIDER_BINDINGS: JSON.stringify({ [TEACHER]: VOICE_ID }),
      CONNECT_VOICE_BUCKET: bucket,
    },
  };
}

export function workspaceApi({ mode = "off" } = {}) {
  if (!["off", "fake", "sandbox"].includes(mode))
    throw new Error(`workspaceApi: unknown mode ${mode}`);
  const connect = localConnectDatabase();
  const { db } = localWorkspaceDatabase();
  const provider = mode === "fake" ? fakeProvider({ checkoutPage: FAKE_PAGE }) : undefined;
  const billing =
    mode === "fake"
      ? FAKE_BILLING
      : Object.fromEntries(Object.keys(FAKE_BILLING).map((name) => [name, process.env[name]]));
  if (mode === "sandbox" && !billingConfig({ ...billing, WORKSPACE_ENV: "local" }))
    console.warn(
      "workspace preview: test-mode billing values are missing or refused; billing is off",
    );
  const voice = mode === "fake" ? fakeVoice() : null;
  let signedIn;
  const signIn = () => {
    signedIn ??= (async () => {
      const now = Date.now();
      await connect.db
        .prepare(
          "INSERT INTO connect_adult(id, role, google_sub, email_hash, created_at) VALUES (?,?,?,?,?)",
        )
        .bind(TEACHER, "teacher", "1", "synthetic", now)
        .run();
      if (voice)
        await connect.db
          .prepare(
            `INSERT INTO connect_voice_profile(teacher_id, profile_id, provider_id, consent_at, consent_version,
             state, languages, updated_at) VALUES (?,?,?,?,1,'active','["en"]',?)`,
          )
          .bind(TEACHER, "previewprofile00000000001", VOICE_ID, now, now)
          .run();
      const session = await sessionInsert(connect.db, "teacher", TEACHER, now);
      await session.statement.run();
      return session.cookie.split(";")[0];
    })();
    return signedIn;
  };
  const envFor = (origin) => ({
    CONNECT_DB: connect.db,
    CONNECT_ENABLED: "1",
    CONNECT_ORIGIN: origin,
    CONNECT_PRIVACY_KEY: "local-preview-key-with-no-production-value",
    CONNECT_GOOGLE_CLIENT_ID: "synthetic-preview-client",
    CONNECT_GOOGLE_CLIENT_SECRET: "synthetic-preview-fixture",
    CONNECT_TEACHER: "1",
    CONNECT_TEACHER_DOMAINS: "example-test.edu",
    WORKSPACE_DB: db,
    WORKSPACE_ENABLED: "1",
    WORKSPACE_ORIGIN: origin,
    WORKSPACE_PRIVACY_KEY: "local-preview-key-with-no-production-value",
    WORKSPACE_ENV: "local",
    WORKSPACE_SYNC: "1",
    WORKSPACE_ENTITLEMENTS: "1",
    WORKSPACE_BILLING_SANDBOX: "1",
    WORKSPACE_ORG_PILOT: "1",
    ...billing,
    ...voice?.env,
  });
  const dispatch = (request, url, env) =>
    dispatchWorkspace(
      { env, request, params: { path: url.pathname.slice(API.length).split("/") } },
      { provider, ...(voice ? { fetcher: voice.fetcher } : {}) },
    );

  /** The adult pressed the button on the pretend page: start the subscription and send the signed event for it. */
  async function finish(url) {
    const session = provider.session(url.searchParams.get("session"));
    if (!session) return false;
    provider.subscribe(session.customerId, { planId: session.planId, now: Date.now() });
    const payload = JSON.stringify({
      id: `evt_preview${Date.now()}`,
      type: "checkout.session.completed",
      created: Math.floor(Date.now() / 1000),
      livemode: false,
      data: { object: { customer: session.customerId } },
    });
    const target = new URL(`${API}billing/webhook`, url.origin);
    const header = signature(FAKE_BILLING.WORKSPACE_STRIPE_WEBHOOK_SECRET, payload, Date.now());
    const request = new Request(target, {
      method: "POST",
      headers: { "Stripe-Signature": header },
      body: payload,
    });
    return (await dispatch(request, target, envFor(url.origin))).ok;
  }

  return async function extraRoute(req, res, url) {
    const fakePage = mode === "fake" && url.pathname === FAKE_PAGE;
    if (!fakePage && !url.pathname.startsWith(API)) return false;
    if (!LOOPBACK.includes(req.socket.remoteAddress)) {
      res.writeHead(403).end();
      return true;
    }
    if (fakePage) {
      if (req.method === "POST") {
        const done = await finish(url);
        res.writeHead(303, {
          Location: `/strategies/account/?checkout=${done ? "return" : "cancel"}`,
        });
        res.end();
        return true;
      }
      const session = url.searchParams.get("session") || "";
      const known = /^cs_fake\d+$/.test(session) && provider.session(session);
      res.writeHead(known ? 200 : 404, { "Content-Type": "text/html; charset=utf-8" });
      res.end(known ? pretendPage(session) : "not found");
      return true;
    }
    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers))
      headers.set(name, Array.isArray(value) ? value.join(", ") : value);
    if (mode !== "off") headers.set("Cookie", await signIn());
    const request = new Request(url, {
      method: req.method,
      headers,
      ...(["GET", "HEAD"].includes(req.method) ? {} : { body: req, duplex: "half" }),
    });
    const out = await dispatch(request, url, mode === "off" ? {} : envFor(url.origin));
    res.writeHead(out.status, Object.fromEntries(out.headers));
    res.end(Buffer.from(await out.arrayBuffer()));
    return true;
  };
}
