import assert from "node:assert/strict";
import test from "node:test";
import {
  CAPABILITIES,
  CONFIRM_GRACE,
  capabilitiesFor,
  PAST_DUE_GRACE,
  subscriptionAccess,
} from "../../../functions/_lib/workspace/benefits.js";
import { DAY, key, STAFF_SECRET, START, subscribed, world } from "./world.mjs";

const LIVE_STRIPE = { WORKSPACE_STRIPE_SECRET_KEY: key("sk", "live", "synthetic") };

test("with nothing configured every feature is false and account routes do not exist", async () => {
  const w = await world();
  for (const name of Object.keys(w.env)) delete w.env[name];
  const config = await w.call("config");
  assert.equal(config.status, 200);
  assert.ok(Object.values(config.data).every((v) => v === false));
  for (const path of ["me", "sync", "org/detail", "staff/grants"])
    assert.deepEqual(await w.call(path), {
      status: 404,
      data: { ok: false, error: "unavailable" },
    });
  for (const path of ["billing/checkout", "billing/webhook", "org/create", "staff/grant"])
    assert.equal((await w.call(path, { body: {} })).status, 404);
  assert.equal(w.network(), 0);
  assert.deepEqual(w.provider.calls, []);
});

test("switches are independent and accept only the exact value 1", async () => {
  const flags = {
    WORKSPACE_SYNC: "sync",
    WORKSPACE_ENTITLEMENTS: "entitlements",
    WORKSPACE_BILLING_SANDBOX: "billing",
    WORKSPACE_TEAMS: "org",
    WORKSPACE_STAFF_GRANTS: "staff",
  };
  for (const [flag, feature] of Object.entries(flags))
    for (const value of ["true", "0", "", "1 ", undefined]) {
      const { data } = await (await world({ [flag]: value })).call("config");
      assert.equal(data[feature], false, `${flag}=${value}`);
      for (const other of Object.values(flags))
        if (other !== feature) assert.equal(data[other], true);
    }
  for (const off of [
    { WORKSPACE_ENABLED: "0" },
    { WORKSPACE_ORIGIN: "https://elsewhere.test" },
    { WORKSPACE_DB: undefined },
    { WORKSPACE_PRIVACY_KEY: "short" },
    { CONNECT_TEACHER: "0" },
  ]) {
    const { data } = await (await world(off)).call("config");
    assert.ok(
      Object.values(data).every((v) => v === false),
      JSON.stringify(Object.keys(off)),
    );
  }
});

test("production refuses billing and staff grants whatever is set; teams are free there", async () => {
  for (const WORKSPACE_ENV of [undefined, "", "production", "prod", "Staging", "preview"]) {
    const w = await world({ WORKSPACE_ENV });
    const teacher = await w.person("teacher");
    const { data } = await w.call("config");
    assert.deepEqual([data.billing, data.org, data.staff], [false, true, false]);
    assert.equal(data.entitlements, false);
    assert.equal(
      (await w.call("billing/checkout", { who: teacher, body: { plan: "teacher" } })).status,
      404,
    );
    assert.equal((await w.deliver(w.event("invoice.paid", { customer: "cus_x" }))).status, 404);
    const team = await w.call("org/create", { who: teacher, body: { name: "A" } });
    assert.equal(team.status, 200);
    // No quote, no plan and no price anywhere a teacher's browser can ask.
    assert.equal((await w.call(`org/quote?id=${team.data.id}`, { who: teacher })).status, 404);
    const mine = (await w.call("me", { who: teacher })).data;
    assert.deepEqual([mine.billing, mine.usage, mine.enforced], [undefined, undefined, false]);
    const headers = { "X-Workspace-Staff": STAFF_SECRET };
    assert.equal((await w.call("staff/grant", { headers, body: {} })).status, 404);
    assert.deepEqual(w.provider.calls, []);
  }
});

test("anything but a complete set of test-mode billing values makes no provider call", async () => {
  const cases = [
    LIVE_STRIPE,
    { WORKSPACE_STRIPE_SECRET_KEY: key("rk", "live", "synthetic") },
    { WORKSPACE_STRIPE_SECRET_KEY: key("pk", "test", "synthetic") },
    { WORKSPACE_STRIPE_SECRET_KEY: undefined },
    { WORKSPACE_STRIPE_WEBHOOK_SECRET: "not-a-signing-secret-000000" },
    { WORKSPACE_STRIPE_WEBHOOK_SECRET: undefined },
    { WORKSPACE_STRIPE_PRICE_TEACHER: undefined },
    { WORKSPACE_BILLING_SANDBOX: "0" },
    { WORKSPACE_ENV: undefined },
    { WORKSPACE_ENV: undefined, ...LIVE_STRIPE },
    { WORKSPACE_ENABLED: undefined },
  ];
  for (const overrides of cases) {
    const w = await world(overrides);
    const teacher = await w.person("teacher");
    // No injected provider: this is the code path a deployed request takes.
    const options = { who: teacher, injected: null };
    for (const [path, body] of [
      ["billing/checkout", { plan: "teacher" }],
      ["billing/portal", {}],
    ])
      assert.equal(
        (await w.call(path, { ...options, body })).status,
        404,
        JSON.stringify(overrides),
      );
    await w.deliver(w.event("invoice.paid", { customer: "cus_x" }), { injected: null });
    await w.call("me", options);
    assert.equal(w.network(), 0, JSON.stringify(overrides));
  }
});

test("students and families are refused on every account route; nobody signed in gets 401", async () => {
  const w = await world();
  const routes = [
    ["me"],
    ["sync"],
    ["sync/export"],
    ["sync/plan", {}],
    ["sync/clear", { confirm: true }],
    ["billing/checkout", { plan: "teacher" }],
    ["billing/portal", {}],
    ["org/detail?id=x"],
    ["org/create", { name: "Synthetic School" }],
    ["org/accept", { code: "x" }],
    ["staff/grant", {}],
  ];
  for (const role of ["student", "family"]) {
    const who = await w.person(role);
    for (const [path, body] of routes) {
      const r = await w.call(path, { who, body, headers: { "X-Workspace-Staff": STAFF_SECRET } });
      assert.deepEqual([r.status, r.data.error], [403, "adults-only"], `${role} ${path}`);
    }
  }
  assert.deepEqual((await w.call("me")).data, { ok: true, signedIn: false });
  assert.equal((await w.call("sync")).status, 401);
  assert.equal((await w.call("billing/checkout", { body: { plan: "teacher" } })).status, 401);
  assert.deepEqual(w.provider.calls, []);
});

test("requests are hardened: origin, method, body type and size, unknown routes", async () => {
  const w = await world();
  const who = await w.person("teacher");
  for (const Origin of ["https://evil.test", "", "null"])
    for (const path of ["sync/clear", "pack-notes", "source", "org/create"])
      assert.equal((await w.call(path, { who, body: {}, headers: { Origin } })).status, 403);
  assert.equal((await w.call("sync", { who, method: "DELETE" })).status, 405);
  assert.equal((await w.call("pack-notes")).status, 405);
  // Sample answers stay closed until WORKSPACE_PACK_NOTES is set, whoever asks.
  assert.equal((await w.call("pack-notes", { who, body: { id: "compost-system" } })).status, 404);
  const bad = async (options) => (await w.call("sync/clear", { who, ...options })).data.error;
  assert.equal(await bad({ raw: "[]" }), "invalid-body");
  assert.equal(await bad({ raw: "{" }), "invalid-body");
  assert.equal(await bad({ raw: "{}", headers: { "Content-Type": "text/plain" } }), "invalid-body");
  assert.equal(await bad({ raw: JSON.stringify({ a: "x".repeat(70_000) }) }), "invalid-body");
  for (const path of ["nope", "constructor", "__proto__", "sync/nope", "me/x/y"])
    assert.equal((await w.call(path, { who })).status, 404, path);
  assert.equal((await w.call("org/constructor", { who, body: {} })).status, 404);
});

test("plans map to named capabilities; the free beta gives all of them until enforced", () => {
  assert.deepEqual(capabilitiesFor({ enforced: false }), [...CAPABILITIES]);
  // Signed in with no grant: AI drafting stays (it is free today), with the base allowance.
  assert.deepEqual(capabilitiesFor({ enforced: true }), ["ai_drafting"]);
  const of = (plan) => capabilitiesFor({ enforced: true, sources: [{ source: "staff", plan }] });
  assert.deepEqual(of("teacher"), [
    "adult_sync",
    "expanded_packs",
    "ai_drafting",
    "bundle_exports",
    "narration",
  ]);
  assert.deepEqual(of("school"), [...CAPABILITIES]);
  assert.deepEqual(of("platinum"), ["ai_drafting"]);
  assert.deepEqual(of("constructor"), ["ai_drafting"]);
});

test("the subscription rule table", () => {
  const start = START;
  const end = START + 30 * DAY;
  const sub = (status, extra = {}) => ({
    status,
    plan_id: "teacher",
    period_start: start,
    period_end: end,
    cancel_at: null,
    ...extra,
  });
  const mid = start + 10 * DAY;
  const rows = [
    // [row, now, refunded charge, access, state, until]
    [null, mid, null, false, "none", null],
    [sub("trialing"), mid, null, true, "trial", end],
    [sub("active"), mid, null, true, "active", end],
    [sub("active"), end + CONFIRM_GRACE - 1, null, true, "active", end],
    [sub("active"), end + CONFIRM_GRACE, null, false, "unconfirmed", null],
    [sub("past_due"), start + DAY, null, true, "past-due", start + PAST_DUE_GRACE],
    [sub("past_due"), start + PAST_DUE_GRACE, null, false, "past-due", start + PAST_DUE_GRACE],
    [sub("unpaid"), mid, null, false, "unpaid", null],
    [sub("paused"), mid, null, false, "paused", null],
    [sub("incomplete"), mid, null, false, "incomplete", null],
    [sub("incomplete_expired"), mid, null, false, "incomplete-expired", null],
    [sub("active", { cancel_at: end }), mid, null, true, "ending", end],
    [sub("trialing", { cancel_at: end }), mid, null, true, "ending", end],
    [sub("active", { cancel_at: end }), end, null, false, "ended", null],
    [sub("canceled"), mid, null, false, "ended", null],
    [sub("active"), mid, start, false, "refunded", null],
    [sub("active"), mid, start - DAY, true, "active", end],
    [sub("something_new"), mid, null, false, "unknown", null],
    [sub("active", { plan_id: null }), mid, null, false, "unknown", null],
  ];
  for (const [row, now, refund, access, state, until] of rows)
    assert.deepEqual(subscriptionAccess(row, now, refund), { access, state, until }, state);
});

test("with entitlements off everyone keeps the free beta, whatever their subscription says", async () => {
  const w = await world({ WORKSPACE_ENTITLEMENTS: "0" });
  const { teacher, customer } = await subscribed(w);
  w.provider.change(customer, { status: "canceled" });
  await w.deliver(w.event("customer.subscription.deleted", { customer }));
  const me = await w.access(teacher);
  assert.equal(me.enforced, false);
  assert.deepEqual(me.capabilities, [...CAPABILITIES]);
});

test("staff grants: secret required, recorded once, expire, revoke", async () => {
  const w = await world();
  const teacher = await w.person("teacher");
  const headers = { "X-Workspace-Staff": STAFF_SECRET };
  const body = { teacherId: teacher.id, plan: "teacher", days: 30, reason: "pilot" };
  for (const wrong of ["", "wrong", `${STAFF_SECRET}x`])
    assert.equal(
      (await w.call("staff/grant", { headers: { "X-Workspace-Staff": wrong }, body })).status,
      403,
    );
  // A teacher's own session is not the operator's secret.
  assert.equal((await w.call("staff/grant", { who: teacher, body })).status, 403);
  for (const patch of [
    { days: 0 },
    { days: 400 },
    { plan: "x" },
    { reason: "Ms. Rivera" },
    { x: 1 },
  ])
    assert.equal(
      (await w.call("staff/grant", { headers, body: { ...body, ...patch } })).status,
      400,
    );
  const nobody = { ...body, teacherId: "a".repeat(24) };
  assert.equal((await w.call("staff/grant", { headers, body: nobody })).status, 404);

  const made = await w.call("staff/grant", { headers, body });
  assert.equal(made.status, 200);
  assert.deepEqual((await w.access(teacher)).sources, [
    { source: "staff", plan: "teacher", until: START + 30 * DAY },
  ]);
  const revoke = { grantId: made.data.id, reason: "ended" };
  assert.equal((await w.call("staff/revoke", { headers, body: revoke })).status, 200);
  assert.equal((await w.call("staff/revoke", { headers, body: revoke })).status, 404);
  assert.deepEqual((await w.access(teacher)).capabilities, ["ai_drafting"]);
  const { data } = await w.call(`staff/grants?teacherId=${teacher.id}`, { headers });
  assert.deepEqual(
    data.audit.map((a) => [a.action, a.reason]),
    [
      ["grant", "pilot"],
      ["revoke", "ended"],
    ],
  );
  await w.call("staff/grant", { headers, body: { ...body, days: 1 } });
  assert.equal((await w.access(teacher)).capabilities.length, 5);
  w.advance(DAY);
  assert.deepEqual((await w.access(teacher)).capabilities, ["ai_drafting"]);
});

test("guessing the staff secret is rate limited", async () => {
  const w = await world();
  let status;
  for (let i = 0; i < 31; i++) ({ status } = await w.call("staff/grant", { body: {} }));
  assert.equal(status, 429);
});

test("a storage failure answers 503 with nothing in it, and open routes still answer", async () => {
  const w = await world();
  const who = await w.person("teacher");
  const logged = [];
  const original = { ...console };
  for (const m of ["log", "info", "warn", "error", "debug"]) console[m] = (...a) => logged.push(a);
  try {
    w.env.WORKSPACE_DB = {
      prepare() {
        throw new Error(`D1 failed for ${who.id}`);
      },
    };
    for (const [path, body] of [
      ["me"],
      ["sync"],
      ["billing/checkout", { plan: "teacher" }],
      ["org/create", { name: "Synthetic School" }],
    ])
      assert.deepEqual(await w.call(path, { who, body }), {
        status: 503,
        data: { ok: false, error: "temporarily-unavailable" },
      });
    assert.equal((await w.call("config")).status, 200);
    assert.notEqual((await w.call("pack-notes", { body: {} })).status, 503);
  } finally {
    Object.assign(console, original);
  }
  assert.deepEqual(logged, []);
  assert.deepEqual(w.provider.calls, []);
});
