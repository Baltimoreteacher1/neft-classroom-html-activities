// Shared set-up for the workspace tests: both databases, synthetic sessions, a clock and a network that always fails.
import assert from "node:assert/strict";
import { sessionInsert } from "../../../functions/_lib/connect/core.js";
import { dispatchWorkspace } from "../../../functions/api/workspace/[[path]].js";
import { localConnectDatabase } from "../connect/sqlite.mjs";
import { fakeProvider, signature } from "./fake-provider.mjs";
import { localWorkspaceDatabase } from "./sqlite.mjs";

export const ORIGIN = "https://thelanguagepage.test";
export const START = Date.UTC(2026, 11, 15, 12);
export const DAY = 86_400_000;
export const STAFF_SECRET = "synthetic-staff-secret-of-32-bytes!";
// Joined at run time so a secret scanner never sees a key-shaped literal.
export const key = (...parts) => parts.join("_");
export const WEBHOOK_SECRET = key("whsec", "synthetic0000000000000000");

export const baseEnv = (connect, workspace) => ({
  CONNECT_DB: connect,
  CONNECT_ENABLED: "1",
  CONNECT_ORIGIN: ORIGIN,
  CONNECT_PRIVACY_KEY: "synthetic-connect-key-32-bytes-long",
  CONNECT_GOOGLE_CLIENT_ID: "synthetic-client.apps.googleusercontent.com",
  CONNECT_GOOGLE_CLIENT_SECRET: "synthetic-fixture-not-a-real-value",
  CONNECT_TEACHER: "1",
  CONNECT_TEACHER_DOMAINS: "example-test.edu",
  CONNECT_STUDENT: "1",
  CONNECT_FAMILY: "1",
  WORKSPACE_DB: workspace,
  WORKSPACE_ENABLED: "1",
  WORKSPACE_ORIGIN: ORIGIN,
  WORKSPACE_PRIVACY_KEY: "synthetic-workspace-key-32-bytes-long",
  WORKSPACE_ENV: "staging",
  WORKSPACE_SYNC: "1",
  WORKSPACE_ENTITLEMENTS: "1",
  WORKSPACE_BILLING_SANDBOX: "1",
  WORKSPACE_TEAMS: "1",
  WORKSPACE_STAFF_GRANTS: "1",
  WORKSPACE_STAFF_SECRET: STAFF_SECRET,
  WORKSPACE_STRIPE_SECRET_KEY: key("sk", "test", "synthetic"),
  WORKSPACE_STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
  WORKSPACE_STRIPE_PRICE_TEACHER: "price_synthetic",
});

/** A synthetic signed-in person. Returns the cookie and the subject id. */
export async function signIn(db, role, n, now) {
  const subject = `synthetic${role}`.slice(0, 20).padEnd(20, "0") + String(n).padStart(4, "0");
  if (role !== "student")
    await db
      .prepare(
        "INSERT INTO connect_adult(id, role, google_sub, email_hash, created_at) VALUES (?,?,?,?,?)",
      )
      .bind(subject, role, String(n), "synthetic", now)
      .run();
  const session = await sessionInsert(db, role, subject, now);
  await session.statement.run();
  return { id: subject, cookie: session.cookie.split(";")[0] };
}

export async function world(overrides = {}) {
  const connect = localConnectDatabase();
  const { sqlite, db } = localWorkspaceDatabase();
  const env = { ...baseEnv(connect.db, db), ...overrides };
  const provider = fakeProvider();
  let now = START;
  let requests = 0;
  let events = 0;
  const w = {
    env,
    sqlite,
    provider,
    get now() {
      return now;
    },
    /** Move the clock. Sessions move with it, so a test about billing is not stopped by a sign-out. */
    advance: (ms) => {
      now += ms;
      connect.sqlite.prepare("UPDATE connect_session SET expires_at=expires_at+?").run(ms);
    },
    /** Requests that reached the (always failing) network. */
    network: () => requests,
    fetcher: async () => {
      requests += 1;
      throw new Error("network is closed in tests");
    },
    person: (role, n = 1) => signIn(connect.db, role, n, now),
    async call(path, { who, body, headers = {}, raw, method, injected = provider, fetcher } = {}) {
      const [pathname, query = ""] = path.split("?");
      const verb = method ?? (body === undefined && raw === undefined ? "GET" : "POST");
      const response = await dispatchWorkspace(
        {
          env,
          params: { path: pathname.split("/") },
          request: new Request(`${ORIGIN}/api/workspace/${pathname}${query && `?${query}`}`, {
            method: verb,
            headers: {
              ...(verb === "POST" ? { Origin: ORIGIN, "Content-Type": "application/json" } : {}),
              ...(who ? { Cookie: who.cookie } : {}),
              ...headers,
            },
            ...(verb === "POST" ? { body: raw ?? JSON.stringify(body) } : {}),
          }),
        },
        { now, fetcher: fetcher ?? w.fetcher, provider: injected ?? undefined },
      );
      assert.equal(response.headers.get("Cache-Control"), "private, no-store");
      assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
      return { status: response.status, data: await response.json() };
    },
    event(type, object, extra = {}) {
      events += 1;
      return {
        id: `evt_synthetic${events}`,
        object: "event",
        type,
        created: Math.floor(now / 1000),
        livemode: false,
        data: { object },
        ...extra,
      };
    },
    deliver(event, { header, injected, fetcher } = {}) {
      const raw = JSON.stringify(event);
      return w.call("billing/webhook", {
        raw,
        injected,
        fetcher,
        headers: {
          Origin: "",
          "Stripe-Signature": header ?? signature(WEBHOOK_SECRET, raw, now),
        },
      });
    },
    customer: (teacher) =>
      sqlite.prepare("SELECT customer_id FROM workspace_account WHERE teacher_id=?").get(teacher.id)
        ?.customer_id,
    access: async (teacher) => (await w.call("me", { who: teacher })).data,
  };
  return w;
}

/** A teacher with a paid test subscription that a webhook has confirmed. */
export async function subscribed(w, n = 1, options = {}) {
  const teacher = await w.person("teacher", n);
  const checkout = await w.call("billing/checkout", { who: teacher, body: { plan: "teacher" } });
  assert.equal(checkout.status, 200);
  const customer = w.customer(teacher);
  w.provider.subscribe(customer, { now: w.now, ...options });
  const told = await w.deliver(w.event("checkout.session.completed", { customer }));
  assert.equal(told.data.outcome, "applied");
  return { teacher, customer };
}
