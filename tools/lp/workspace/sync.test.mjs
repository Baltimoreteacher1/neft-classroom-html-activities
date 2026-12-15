import assert from "node:assert/strict";
import test from "node:test";
import { DAY, subscribed, world } from "./world.mjs";

const item = (extra = {}) => ({
  kind: "pack",
  ref: "ela-argument-4-5",
  rev: 2,
  day: 1,
  support: "frames",
  order: 0,
  ...extra,
});
const plan = (extra = {}) => ({
  id: "plan-m1",
  weekOf: "2026-12-14",
  items: [item(), item({ kind: "strategy", ref: "sentence-sort", rev: undefined, order: 1 })],
  ...extra,
});
// The free beta: sync on, nothing enforced.
const open = (extra) => world({ WORKSPACE_ENTITLEMENTS: "0", ...extra });

test("a plan outline saves, reads back, exports, updates and is removed", async () => {
  const w = await open();
  const who = await w.person("teacher");
  const first = await w.call("sync/plan", { who, body: { plan: plan(), baseRevision: 0 } });
  assert.equal(first.status, 200);
  const prefs = { language: "es", support: "pictures", density: "compact" };
  assert.equal((await w.call("sync/prefs", { who, body: { prefs, baseRevision: 0 } })).status, 200);
  const { data } = await w.call("sync", { who });
  assert.deepEqual(data.plans[0].plan, JSON.parse(JSON.stringify(plan())));
  assert.deepEqual(data.prefs.prefs, prefs);
  const file = (await w.call("sync/export", { who })).data;
  assert.equal(file.format, "thelanguagepage-workspace-sync");
  assert.equal(file.plans.length, 1);
  const base = { id: "plan-m1", baseRevision: first.data.revision };
  assert.equal((await w.call("sync/remove", { who, body: base })).status, 200);
  assert.deepEqual((await w.call("sync", { who })).data.plans, []);
});

test("anything outside the allowlist is refused whole", async () => {
  const w = await open();
  const who = await w.person("teacher");
  const bad = [
    plan({ title: "Maria's week" }),
    plan({ note: "x" }),
    plan({ updated: "2026-12-14" }),
    plan({ from: { curriculumId: "c" } }),
    plan({ id: "has space" }),
    plan({ id: "a@b.test" }),
    plan({ weekOf: "2026-02-31" }),
    plan({ weekOf: "soon" }),
    plan({ items: "x" }),
    plan({ items: Array.from({ length: 61 }, () => item()) }),
    ...[
      { note: "IEP meeting" },
      { done: true },
      { session: "s1" },
      { student: "x" },
      { score: 3 },
      { kind: "draft" },
      { kind: "curriculum" },
      { ref: "Maria Lopez" },
      { ref: "x".repeat(81) },
      { rev: undefined },
      { rev: 1.5 },
      { kind: "activity" }, // carries a pack revision
      { day: 5 },
      { support: "easy" },
      { order: -1 },
    ].map((patch) => plan({ items: [item(patch)] })),
  ];
  for (const p of bad) {
    const r = await w.call("sync/plan", { who, body: { plan: p, baseRevision: 0 } });
    assert.deepEqual([r.status, r.data.error], [400, "invalid"], JSON.stringify(p).slice(0, 120));
  }
  for (const body of [
    { plan: plan() },
    { plan: plan(), baseRevision: -1 },
    { plan: plan(), baseRevision: "0" },
    { plan: plan(), baseRevision: 0, roster: [] },
  ])
    assert.equal((await w.call("sync/plan", { who, body })).status, 400);
  for (const prefs of [{ name: "x" }, { language: "fr" }, { support: "Level 2" }])
    assert.equal(
      (await w.call("sync/prefs", { who, body: { prefs, baseRevision: 0 } })).status,
      400,
    );
  for (const path of ["sync/roster", "sync/writing", "sync/curricula"])
    assert.equal((await w.call(path, { who, body: {} })).status, 404);
  assert.equal(w.sqlite.prepare("SELECT COUNT(*) AS n FROM workspace_sync").get().n, 0);
});

test("a save over a revision someone else replaced is a conflict, and a retry is not", async () => {
  const w = await open();
  const who = await w.person("teacher");
  const send = (p, baseRevision) => w.call("sync/plan", { who, body: { plan: p, baseRevision } });
  const one = (await send(plan(), 0)).data.revision;
  assert.deepEqual((await send(plan(), 0)).data, { ok: true, revision: one });
  const later = plan({ weekOf: "2026-12-21" });
  const two = (await send(later, one)).data.revision;
  assert.ok(two > one);
  const stale = await send(plan({ items: [] }), one);
  assert.equal(stale.status, 409);
  assert.equal(stale.data.revision, two);
  assert.equal(stale.data.current.weekOf, "2026-12-21");
  assert.equal((await send(plan({ items: [] }), 0)).status, 409);
  const gone = await w.call("sync/remove", { who, body: { id: "plan-m1", baseRevision: one } });
  assert.equal(gone.status, 409);
  // Two saves at once from the same revision: exactly one wins.
  const both = await Promise.all([
    send(plan({ weekOf: "2027-01-04" }), two),
    send(plan({ weekOf: "2027-01-11" }), two),
  ]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
});

test("a revision from before a delete never matches the same id made again", async () => {
  const w = await open();
  const who = await w.person("teacher");
  const send = (p, baseRevision) => w.call("sync/plan", { who, body: { plan: p, baseRevision } });
  const old = (await send(plan(), 0)).data.revision;
  await w.call("sync/clear", { who, body: { confirm: true } });
  w.advance(1000);
  await send(plan({ weekOf: "2026-12-21" }), 0);
  assert.equal((await send(plan({ items: [] }), old)).status, 409);
});

test("one teacher never sees, changes or deletes another's copy", async () => {
  const w = await open();
  const [a, b] = [await w.person("teacher", 1), await w.person("teacher", 2)];
  const { revision } = (
    await w.call("sync/plan", { who: a, body: { plan: plan(), baseRevision: 0 } })
  ).data;
  assert.deepEqual((await w.call("sync", { who: b })).data.plans, []);
  const over = await w.call("sync/plan", {
    who: b,
    body: { plan: plan(), baseRevision: revision },
  });
  assert.deepEqual([over.status, over.data.current], [409, null]);
  await w.call("sync/remove", { who: b, body: { id: "plan-m1", baseRevision: revision } });
  await w.call("sync/clear", { who: b, body: { confirm: true } });
  assert.equal((await w.call("sync", { who: a })).data.plans.length, 1);
  assert.equal((await w.call("sync/clear", { who: a, body: {} })).status, 400);
  await w.call("sync/clear", { who: a, body: { confirm: true } });
  assert.equal(w.sqlite.prepare("SELECT COUNT(*) AS n FROM workspace_sync").get().n, 0);
});

test("the number of saved plans is capped, even for saves sent together", async () => {
  const w = await open();
  const who = await w.person("teacher");
  const results = await Promise.all(
    Array.from({ length: 63 }, (_, n) =>
      w.call("sync/plan", { who, body: { plan: plan({ id: `p${n}` }), baseRevision: 0 } }),
    ),
  );
  assert.equal(results.filter((r) => r.status === 200).length, 60);
  assert.ok(results.filter((r) => r.status !== 200).every((r) => r.data.error === "limit"));
});

test("after a subscription ends saving stops; reading, export and delete go on", async () => {
  const w = await world();
  const { teacher: who, customer } = await subscribed(w);
  const body = { plan: plan(), baseRevision: 0 };
  assert.equal((await w.call("sync/plan", { who, body })).status, 200);
  w.advance(DAY);
  w.provider.change(customer, { status: "canceled" });
  await w.deliver(w.event("customer.subscription.deleted", { customer }));
  const refused = await w.call("sync/plan", { who, body });
  assert.deepEqual([refused.status, refused.data.error], [403, "not-included"]);
  assert.equal((await w.call("sync/export", { who })).data.plans.length, 1);
  assert.equal((await w.call("sync/clear", { who, body: { confirm: true } })).status, 200);
});
