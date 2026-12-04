#!/usr/bin/env node
/* ==========================================================================
 * participation.test.mjs — the participation equity tracker.
 *
 * Two things are asserted, and the first one is the whole reason this tool is a
 * local page rather than a dashboard.
 *
 *  1. THE TALLY NEVER LEAVES THE DEVICE. A per-student record of who spoke in
 *     class, sitting on a server, is a fundamentally different artifact from a
 *     teacher's own notes — and one that a classroom does not need. The roster
 *     is allowed to come DOWN; nothing about participation may go UP. There is
 *     deliberately no endpoint to write it to, and this test is what keeps it
 *     that way when someone later thinks "it would be handy to sync this".
 *
 *  2. THE RANDOM PICKER IS ACTUALLY EQUITABLE. A uniform pick over the whole
 *     class re-creates precisely the distribution the tool exists to correct,
 *     while looking fair. The pool must be restricted to the least-heard-from
 *     tier, and that is a property no amount of clicking would reveal.
 * ========================================================================== */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { heard, pickStudent, weekKey } from "../teacher-tools/participation/participation-model.js";

// The page is index.html plus the modules beside it (script type="module"), so every source check reads all of them.
const dir = "../teacher-tools/participation/";
const read = (f) => readFileSync(new URL(dir + f, import.meta.url), "utf8");
const model = read("participation-model.js");
const page = ["index.html", "participation.js", "participation-view.js", "participation-model.js"]
  .map(read)
  .join("\n");

let checks = 0;

// ── 1. Nothing about participation is transmitted ──────────────────────────
{
  const fetches = page.match(/fetch\(\s*["'`][^"'`]+/g) || [];
  checks += 1;
  assert.equal(fetches.length, 1, "the page makes exactly one network call");
  checks += 1;
  assert.ok(
    fetches[0].includes("/api/roster/get"),
    "and it is the read-only roster fetch — the roster comes down, nothing goes up",
  );

  checks += 1;
  assert.equal(
    /method:\s*["']POST/i.test(page),
    false,
    "the tracker must never POST — a per-student speech record on a server is not what a classroom needs",
  );
  checks += 1;
  assert.equal(/method:\s*["']PUT/i.test(page), false, "nor PUT");
  checks += 1;
  assert.equal(
    /sendBeacon|XMLHttpRequest|WebSocket/i.test(page),
    false,
    "nor beacon, XHR or socket it out",
  );

  checks += 1;
  assert.ok(
    /no participation data is ever sent anywhere/i.test(page.replace(/\s+/g, " ")),
    "and the page states the promise to the teacher",
  );
  checks += 1;
  assert.ok(/localStorage/.test(page), "the tally is kept in localStorage");
  checks += 1;
  assert.ok(
    /thelanguagepage\\\.com/.test(page),
    "the roster-code import is switched off on thelanguagepage.com, where the endpoint does not exist",
  );
}

// ── 2. The picker draws only from the least-heard-from ─────────────────────
{
  checks += 1;
  assert.ok(/Math\.min\(/.test(model), "the picker computes the minimum heard-from count");
  checks += 1;
  assert.ok(
    /heardOf\(s\.id\) === min/.test(model),
    "and restricts the pool to students at that minimum",
  );

  const students = ["a", "b", "c", "d"].map((id) => ({ id, name: id }));
  const counts = { a: 5, b: 0, c: 1, d: 0 };
  const draws = new Set();
  for (let i = 0; i < 100; i++) {
    const s = pickStudent({
      mode: "least",
      students,
      heardOf: (id) => counts[id],
      rng: () => i / 100,
    });
    draws.add(s.id);
  }
  checks += 1;
  assert.deepEqual(
    [...draws].sort(),
    ["b", "d"],
    "with a=5, b=0, c=1, d=0 only the silent students can come up",
  );
  checks += 1;
  assert.equal(
    /students\[Math\.floor\(Math\.random/.test(page),
    false,
    "it must NOT pick uniformly across the whole class — that reproduces the bias it exists to fix",
  );
}

// ── 3. The tally ───────────────────────────────────────────────────────────
{
  const store = { w: { a: { spoke: 3, wrote: 1 }, b: { spoke: 0, wrote: 0 }, c: { spoke: 1 } } };
  checks += 1;
  assert.equal(heard(store, "w", "a"), 4, "spoken and written both count toward being heard from");
  checks += 1;
  assert.equal(heard(store, "w", "b"), 0, "a silent student counts zero");
  checks += 1;
  assert.equal(heard(store, "w", "c"), 1, "a partial record still counts");
  checks += 1;
  assert.equal(heard(store, "w", "zzz"), 0, "an unknown student is zero, not a crash");
}

// ── 4. Week boundary ───────────────────────────────────────────────────────
{
  checks += 1;
  assert.equal(
    weekKey("2026-07-30T10:00:00"),
    weekKey("2026-07-27T08:00:00"),
    "Thursday and the Monday before it fall in the same week",
  );
  checks += 1;
  assert.notEqual(
    weekKey("2026-07-30T10:00:00"),
    weekKey("2026-07-24T08:00:00"),
    "the previous Friday is a different week",
  );
  checks += 1;
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(weekKey("2026-07-30T10:00:00")), "the key is a plain date");
}

// ── 5. Non-deficit framing ─────────────────────────────────────────────────
for (const [label, pattern] of [
  ["quiet kids", /\bquiet kids?\b/i],
  ["non-participant", /\bnon-?participan/i],
  ["problem students", /\bproblem students?\b/i],
  ["lazy", /\blazy\b/i],
]) {
  checks += 1;
  assert.equal(pattern.test(page), false, `the tool must not label students ("${label}")`);
}
checks += 1;
assert.ok(
  /have not been heard from/i.test(page),
  "the framing is about the teacher's reach, not the student's deficiency",
);

// ── 6. Reachable ───────────────────────────────────────────────────────────
{
  const hub = readFileSync(new URL("../teacher-tools/index.html", import.meta.url), "utf8");
  checks += 1;
  assert.ok(hub.includes("/teacher-tools/participation/"), "linked from the teacher tools hub");
  const routes = JSON.parse(readFileSync(new URL("../data/routes.json", import.meta.url), "utf8"));
  checks += 1;
  assert.ok(
    routes.routes.some((r) => r.path === "/teacher-tools/participation/"),
    "and registered in routes.json",
  );
}

console.log(`participation tracker: ${checks} checks passed.`);
