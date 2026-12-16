// Weeks between a device and an account, and deleting an account.
import assert from "node:assert/strict";
import test from "node:test";
import { cleanScope } from "../../../functions/_lib/workspace/org-library.js";
import { cleanSyncPlan } from "../../../functions/_lib/workspace/sync.js";
import {
  applyOutline,
  outlineOf,
  planFromScope,
  planSync,
  scopeOf,
} from "../../../lp/assets/strategies/account-sync.js";
import { cleanPlan } from "../../../lp/assets/strategies/workspace-store.js";
import { START, world } from "./world.mjs";

const iso = (ms) => new Date(ms).toISOString();
const plan = (over = {}) => ({
  id: "plan-a",
  title: "Maria's group",
  weekOf: "2026-12-14",
  note: "call Maria's family",
  updated: iso(START),
  items: [
    {
      id: "i1",
      kind: "activity",
      ref: "lab:g35-x",
      day: 0,
      support: "frames",
      note: "pair Ana and Leo",
      done: true,
    },
    {
      id: "i2",
      kind: "pack",
      ref: "compost-system",
      day: 1,
      support: "pictures",
      note: "",
      done: false,
      rev: 2,
      session: "s1",
    },
    { id: "i3", kind: "lesson", ref: "lesson-9", day: 2, support: "frames", note: "", done: false },
  ],
  ...over,
});

test("an outline passes the server's allowlist and carries no name, note, result or device-only item", () => {
  const out = outlineOf(plan());
  assert.deepEqual(cleanSyncPlan(out), out);
  assert.doesNotMatch(JSON.stringify(out), /Maria|Ana|note|done|title|lesson/);
  assert.equal(out.items.length, 2);
  assert.equal(outlineOf(plan({ weekOf: "" })), null);
  const scope = scopeOf(plan());
  assert.deepEqual(cleanScope(scope), scope);
  assert.doesNotMatch(JSON.stringify(scope), /Maria|Ana|note|2026/);
});

test("sync: new weeks go both ways, equal weeks are left alone, and the last change wins", () => {
  const mine = plan();
  const saved = (p, updatedAt) => [{ plan: outlineOf(p), revision: 7, updatedAt }];
  assert.deepEqual(planSync([mine], []).save, [{ plan: outlineOf(mine), baseRevision: 0 }]);
  assert.equal(planSync([], saved(mine, START)).bring.length, 1);
  const equal = planSync([mine], saved(mine, START + 9));
  assert.deepEqual([equal.save, equal.bring], [[], []]);
  const other = plan({ items: [{ ...plan().items[0], day: 4 }] });
  assert.equal(planSync([mine], saved(other, START - 1)).save[0].baseRevision, 7);
  const { bring, save } = planSync([mine], saved(other, START + 1));
  assert.equal(save.length, 0);
  // The note, the result, the title and the lesson made on this device survive a newer outline.
  const [got] = bring;
  assert.deepEqual([got.title, got.note], [mine.title, mine.note]);
  assert.deepEqual(got.items[0], { ...mine.items[0], day: 4 });
  assert.deepEqual(got.items.at(-1), mine.items[2]);
  // And a second sync has nothing left to do.
  const again = planSync([got], saved(other, START + 1));
  assert.deepEqual([again.save, again.bring], [[], []]);
});

test("what comes back is a valid plan on the device", () => {
  for (const p of [
    applyOutline(outlineOf(plan()), null, iso(START)),
    planFromScope(scopeOf(plan()), {
      id: "plan-b",
      weekOf: "2026-12-14",
      title: "T",
      updated: iso(START),
    }),
  ])
    assert.deepEqual(cleanPlan(p), p);
});

test("deleting an account removes everything about it, and never leaves a team without a lead", async () => {
  const w = await world({ WORKSPACE_ENV: "production" });
  const [a, b] = [await w.person("teacher", 1), await w.person("teacher", 2)];
  const erase = (who, body = { confirm: true, reference: who.id }) =>
    w.call("account/delete", { who, body });
  await w.call("sync/plan", { who: a, body: { plan: outlineOf(plan()), baseRevision: 0 } });
  const team = (await w.call("org/create", { who: a, body: { name: "Grade 4" } })).data.id;
  const alone = (await w.call("org/create", { who: a, body: { name: "Just me" } })).data.id;
  const { code } = (await w.call("org/invite", { who: a, body: { orgId: team, role: "teacher" } }))
    .data;
  await w.call("org/accept", { who: b, body: { code } });
  const scope = scopeOf(plan());
  await w.call("org/library-add", {
    who: a,
    body: { orgId: team, kind: "scope", grade: "4", scope },
  });

  assert.equal((await erase(a, {})).data.error, "confirm");
  assert.equal((await w.call("account/delete", { body: { confirm: true } })).status, 401);
  assert.equal((await erase(a)).data.error, "last-owner");
  // A refusal changes nothing.
  assert.equal((await w.call("sync", { who: a })).data.plans.length, 1);
  assert.equal((await w.call(`org/detail?id=${alone}`, { who: a })).status, 200);

  const members = (await w.call(`org/detail?id=${team}`, { who: a })).data.members;
  const other = members.find((m) => !m.you).id;
  await w.call("org/role", { who: a, body: { orgId: team, memberId: other, role: "owner" } });
  assert.equal((await erase(a)).status, 200);
  assert.equal((await w.call("sync", { who: a })).status, 401, "the session is gone");
  const count = (sql) => w.sqlite.prepare(sql).get(a.id).n;
  for (const table of [
    "workspace_account",
    "workspace_sync",
    "workspace_org_member",
    "workspace_org_seat",
  ])
    assert.equal(count(`SELECT COUNT(*) n FROM ${table} WHERE teacher_id=?`), 0, table);
  assert.equal(w.sqlite.prepare("SELECT COUNT(*) n FROM workspace_org WHERE id=?").get(alone).n, 0);
  const left = await w.env.CONNECT_DB.prepare("SELECT COUNT(*) n FROM connect_adult WHERE id=?")
    .bind(a.id)
    .first();
  assert.equal(left.n, 0);
  // The team goes on, with the shared week.
  const still = (await w.call(`org/detail?id=${team}`, { who: b })).data;
  assert.equal(still.library.length, 1);
  assert.equal(still.members.length, 1);
  // A tab that still shows someone else cannot delete this account.
  assert.equal((await erase(b, { confirm: true, reference: a.id })).data.error, "other-account");
  assert.equal((await w.call("me", { who: b })).data.signedIn, true);
  // Someone who never saved anything can delete too.
  const c = await w.person("teacher", 3);
  assert.equal((await erase(c)).status, 200);
});

test("what one account may write in ten minutes is bounded", async () => {
  const w = await world();
  const who = await w.person("teacher");
  let last;
  for (let i = 0; i < 301; i++) last = await w.call("sync/clear", { who, body: { confirm: true } });
  assert.equal(last.status, 429);
  assert.equal((await w.call("sync", { who })).status, 200, "reading still works");
});
