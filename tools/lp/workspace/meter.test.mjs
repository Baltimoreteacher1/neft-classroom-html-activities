// B2: metered teacher AI. The usage store is the in-memory copy of the real migrations.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { ROUTE_POLICY } from "../../../functions/_lib/ai-guard.js";
import { PLANS, SIGNED_IN_BASE } from "../../../functions/_lib/workspace/benefits.js";
import { ACCOUNT_RATE, DRAFT_ROUTES, meter } from "../../../functions/_lib/workspace/meter.js";
import { DAY, ORIGIN, STAFF_SECRET, START, world } from "./world.mjs";

const request = (who) =>
  new Request(`${ORIGIN}/api/studio/ai`, {
    method: "POST",
    headers: who ? { Cookie: who.cookie } : {},
  });
const draft = (w, who, route = "studio/ai") =>
  meter({ env: w.env, request: request(who), route, now: w.now });
const usage = (w) =>
  w.sqlite
    .prepare("SELECT * FROM workspace_usage ORDER BY route")
    .all()
    .map((r) => ({ ...r }));
/** Spend `n` drafts, moving the clock past the per-account rate window as needed. */
async function spend(w, who, n, route) {
  const out = [];
  for (let i = 0; i < n; i++) {
    if (i && i % ACCOUNT_RATE.max === 0) w.advance(ACCOUNT_RATE.windowMs);
    out.push(await draft(w, who, route));
  }
  return out;
}
const body = async (r) => ({ status: r.response.status, ...(await r.response.json()) });

test("the four teacher-draft routes are the metered ones, taken from the AI guard", () => {
  assert.deepEqual([...DRAFT_ROUTES].sort(), [
    "experience-compile",
    "language-guide/insights",
    "plan-notes/annotate",
    "studio/ai",
  ]);
});

test("entitlements off: unmetered and the usage store is never touched", async () => {
  for (const off of [{ WORKSPACE_ENTITLEMENTS: undefined }, { WORKSPACE_ENV: undefined }, {}]) {
    const w = await world({ WORKSPACE_ENTITLEMENTS: "0", ...off });
    const teacher = await w.person("teacher");
    w.env.WORKSPACE_DB = new Proxy({}, { get: () => assert.fail("usage store touched") });
    for (let i = 0; i < 200; i++)
      assert.deepEqual(await draft(w, teacher), { proceed: true, metered: false });
  }
  // Production refuses entitlements whatever the switch says.
  const prod = await world({ WORKSPACE_ENV: "production" });
  const t = await prod.person("teacher");
  prod.env.WORKSPACE_DB = new Proxy({}, { get: () => assert.fail("usage store touched") });
  assert.deepEqual(await draft(prod, t), { proceed: true, metered: false });
});

test("signed out, and non-teacher sessions, are not metered here", async () => {
  const w = await world();
  assert.deepEqual(await draft(w, null), { proceed: true, metered: false });
  assert.deepEqual(await draft(w, await w.person("student")), { proceed: true, metered: false });
  assert.deepEqual(usage(w), []);
});

test("quota boundary: the base allowance, exactly, then one sentence and one button", async () => {
  const w = await world();
  const teacher = await w.person("teacher");
  const results = await spend(w, teacher, SIGNED_IN_BASE.quotas.ai_drafts, "studio/ai");
  assert.ok(results.every((r) => r.proceed && r.metered));
  assert.equal(results.at(-1).remaining, 0);
  w.advance(ACCOUNT_RATE.windowMs);
  const over = await draft(w, teacher, "experience-compile");
  assert.equal(over.proceed, false);
  const b = await body(over);
  assert.equal(b.status, 429);
  assert.equal(b.error, "quota");
  assert.equal(typeof b.message, "string");
  assert.deepEqual(Object.keys(b.action), ["label", "href"]);
  // Counts only, keyed by the random adult id.
  const rows = usage(w);
  assert.deepEqual(Object.keys(rows[0]).sort(), [
    "amount",
    "month",
    "quota",
    "route",
    "teacher_id",
  ]);
  assert.equal(
    rows.reduce((s, r) => s + r.amount, 0),
    SIGNED_IN_BASE.quotas.ai_drafts,
  );
});

test("month rollover starts a fresh allowance", async () => {
  const w = await world();
  const teacher = await w.person("teacher");
  await spend(w, teacher, SIGNED_IN_BASE.quotas.ai_drafts);
  w.advance(ACCOUNT_RATE.windowMs);
  assert.equal((await draft(w, teacher)).proceed, false);
  // START is 15 December; 17 days later is January.
  w.advance(17 * DAY);
  const next = await draft(w, teacher);
  assert.equal(next.proceed, true);
  assert.equal(next.remaining, SIGNED_IN_BASE.quotas.ai_drafts - 1);
});

test("a plan raises the allowance; ending it brings back the base", async () => {
  const w = await world();
  const teacher = await w.person("teacher");
  const headers = { "X-Workspace-Staff": STAFF_SECRET };
  const grant = await w.call("staff/grant", {
    headers,
    body: { teacherId: teacher.id, plan: "teacher", days: 30, reason: "pilot" },
  });
  assert.equal(grant.status, 200);
  const first = await draft(w, teacher);
  assert.equal(first.remaining, PLANS.teacher.quotas.ai_drafts - 1);
  await w.call("staff/revoke", { headers, body: { grantId: grant.data.id, reason: "ended" } });
  assert.equal((await draft(w, teacher)).remaining, SIGNED_IN_BASE.quotas.ai_drafts - 2);
});

test("requests sent together never spend past the allowance", async () => {
  const w = await world();
  const teacher = await w.person("teacher");
  await spend(w, teacher, SIGNED_IN_BASE.quotas.ai_drafts - 3);
  w.advance(ACCOUNT_RATE.windowMs);
  const together = await Promise.all(
    Array.from({ length: 12 }, (_, i) => draft(w, teacher, DRAFT_ROUTES[i % DRAFT_ROUTES.length])),
  );
  assert.equal(together.filter((r) => r.proceed).length, 3);
  assert.equal(
    usage(w).reduce((s, r) => s + r.amount, 0),
    SIGNED_IN_BASE.quotas.ai_drafts,
  );
});

test("a per-account rate limit, apart from the monthly allowance", async () => {
  const w = await world();
  const teacher = await w.person("teacher");
  for (let i = 0; i < ACCOUNT_RATE.max; i++) assert.equal((await draft(w, teacher)).proceed, true);
  const slow = await draft(w, teacher);
  assert.equal(slow.proceed, false);
  assert.equal((await body(slow)).error, "slow-down");
  // Another teacher is not slowed by the first.
  assert.equal((await draft(w, await w.person("teacher", 2))).proceed, true);
  w.advance(ACCOUNT_RATE.windowMs);
  assert.equal((await draft(w, teacher)).proceed, true);
});

test("usage store down: these adult routes fail closed with an honest message", async () => {
  const w = await world();
  const teacher = await w.person("teacher");
  w.env.WORKSPACE_DB = {
    prepare: () => {
      throw new Error("down");
    },
  };
  const r = await draft(w, teacher);
  assert.equal(r.proceed, false);
  const b = await body(r);
  assert.equal(b.status, 503);
  assert.equal(b.error, "usage-unavailable");
});

test("only teacher-draft routes may be metered as drafts", async () => {
  const w = await world();
  for (const route of Object.keys(ROUTE_POLICY))
    if (!DRAFT_ROUTES.includes(route))
      await assert.rejects(() => meter({ env: w.env, request: request(null), route, now: START }));
});

test("student, family and answer-from-authored routes never import the meter", () => {
  const root = new URL("../../../functions/", import.meta.url).pathname;
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.js$/.test(name) && !/\.test\./.test(name)) files.push(p);
    }
  };
  walk(root);
  const callers = files
    // From elsewhere the path names workspace/meter.js; inside _lib/workspace it is ./meter.js.
    .filter((f) => /["'](?:[^"']*\/workspace\/|\.\/)meter\.js["']/.test(readFileSync(f, "utf8")))
    .filter((f) => !f.endsWith("_lib/workspace/meter.js"))
    .map((f) => f.slice(root.length))
    .sort();
  assert.deepEqual(
    callers,
    [
      "api/experience-compile.js",
      "api/language-guide/insights.js",
      "api/plan-notes/[[path]].js",
      "api/studio/ai.js",
      "_lib/workspace/narration.js",
    ].sort(),
  );
});

test("a failure the teacher did not cause gives the unit back", async () => {
  const w = await world();
  const teacher = await w.person("teacher");
  const first = await draft(w, teacher);
  assert.equal(first.remaining, SIGNED_IN_BASE.quotas.ai_drafts - 1);
  await first.refund();
  assert.equal(
    usage(w).reduce((s, r) => s + r.amount, 0),
    0,
  );
  // Never below zero, even if called twice.
  await first.refund();
  assert.equal(usage(w)[0].amount, 0);
});
