// B4: the school team library, the lead's approval, seats, and the server-made quote.

import assert from "node:assert/strict";
import test from "node:test";
import { SEAT_LIMIT } from "../../../functions/_lib/workspace/org.js";
import { SCHOOL_QUOTE } from "../../../functions/_lib/workspace/org-library.js";
import { world } from "./world.mjs";

async function school(w, n = 1) {
  const owner = await w.person("teacher", n);
  const post = (path, body, who = owner) => w.call(`org/${path}`, { who, body });
  const orgId = (await post("create", { name: `Synthetic School ${n}` })).data.id;
  const s = {
    owner,
    orgId,
    post,
    get: (path, who = owner) =>
      w.call(`org/${path}${path.includes("?") ? "&" : "?"}id=${orgId}`, { who }),
    async join(m) {
      const who = await w.person("teacher", m);
      const code = (await post("invite", { orgId, role: "teacher" })).data.code;
      assert.equal((await post("accept", { code }, who)).status, 200);
      const { members } = (await s.get("detail")).data;
      return { ...who, memberId: members.at(-1).id };
    },
  };
  return s;
}
const lesson = (extra = {}) => ({
  id: "ratio-tables",
  steps: [{ kind: "model", origin: "teacher", support: "frames", order: 0 }],
  ratio: { look: "drink", base: [1, 4] },
  vocabulary: ["ratio table"],
  sources: [{ kind: "strategy", ref: "sentence-sort" }],
  ...extra,
});
const scope = { id: "g6-unit-2", items: [{ kind: "pack", ref: "ratios-pack", week: 3, order: 0 }] };

test("seated members share lessons and scopes by grade; a lead approves, and an edit clears it", async () => {
  const w = await world();
  const s = await school(w);
  const t = await s.join(2);
  const add = (body, who = t) => s.post("library-add", { orgId: s.orgId, ...body }, who);
  assert.equal((await add({ kind: "lesson", grade: "6", lesson: lesson() })).status, 200);
  assert.equal((await add({ kind: "scope", grade: "6", scope })).status, 200);
  const approve = { orgId: s.orgId, kind: "lesson", id: "ratio-tables", approved: true };
  // A teacher cannot approve; the lead can, and who and when are kept.
  assert.equal((await s.post("library-approve", approve, t)).status, 403);
  w.advance(60_000);
  assert.equal((await s.post("library-approve", approve)).status, 200);
  const seen = (await s.get("library", t)).data.items;
  assert.deepEqual(
    seen.map((i) => [i.kind, i.grade, Boolean(i.approved)]),
    [
      ["lesson", "6", true],
      ["scope", "6", false],
    ],
  );
  assert.equal(seen[0].approved.at, w.now);
  assert.equal(seen[0].approved.byYou, false);
  assert.equal((await s.get("library")).data.items[0].approved.byYou, true);
  // Saving the same content keeps the badge; a change clears it.
  await add({ kind: "lesson", grade: "6", lesson: lesson() });
  assert.ok((await s.get("library")).data.items[0].approved);
  await add({ kind: "lesson", grade: "6", lesson: lesson({ vocabulary: ["unit rate"] }) });
  assert.equal((await s.get("library")).data.items[0].approved, null);
  // The detail view carries the library for seated members.
  assert.equal((await s.get("detail", t)).data.library.length, 2);
  const shown = JSON.stringify((await s.get("library")).data);
  assert.ok(!shown.includes(t.id) && !shown.includes(s.owner.id), "no account id is shown");
});

test("library content is the allowlisted outline; anything else is refused", async () => {
  const w = await world();
  const s = await school(w);
  const add = (body) => s.post("library-add", { orgId: s.orgId, ...body });
  for (const body of [
    { kind: "lesson", grade: "6", lesson: lesson({ notes: "x" }) },
    { kind: "lesson", grade: "6", lesson: lesson({ vocabulary: ["Maria Lopez"] }) },
    { kind: "lesson", grade: "13", lesson: lesson() },
    { kind: "lesson", grade: "6", lesson: lesson(), roster: ["x"] },
    { kind: "scope", grade: "6", scope: { ...scope, title: "Unit 2" } },
    {
      kind: "scope",
      grade: "6",
      scope: { id: "x", items: [{ kind: "pack", ref: "p", week: 41, order: 0 }] },
    },
    { kind: "notes", grade: "6", notes: {} },
  ])
    assert.equal((await add(body)).status, 400, JSON.stringify(body).slice(0, 80));
});

test("without a seat a member reads nothing and shares nothing; removing the seat ends both", async () => {
  const w = await world();
  const s = await school(w);
  const t = await s.join(2);
  await s.post("library-add", { orgId: s.orgId, kind: "scope", grade: "K", scope });
  await s.post("seat", { orgId: s.orgId, memberId: t.memberId, assigned: false });
  assert.equal((await s.get("detail", t)).data.library, undefined);
  const r = await s.post("library-add", { orgId: s.orgId, kind: "scope", grade: "K", scope }, t);
  assert.equal(r.status, 403);
  await s.post("seat", { orgId: s.orgId, memberId: t.memberId, assigned: true });
  assert.equal((await s.get("detail", t)).data.library.length, 1);
});

test("one team never sees, changes, approves or removes another team's items", async () => {
  const w = await world();
  const a = await school(w, 1);
  const b = await school(w, 2);
  await a.post("library-add", { orgId: a.orgId, kind: "lesson", grade: "6", lesson: lesson() });
  // B's owner names A's school: answered as if it does not exist.
  for (const path of ["library", "quote", "detail"])
    assert.equal((await w.call(`org/${path}?id=${a.orgId}`, { who: b.owner })).status, 404, path);
  for (const [action, body] of [
    ["library-add", { kind: "lesson", grade: "6", lesson: lesson({ vocabulary: ["x"] }) }],
    ["library-approve", { kind: "lesson", id: "ratio-tables", approved: true }],
    ["library-remove", { kind: "lesson", id: "ratio-tables" }],
  ])
    assert.equal((await b.post(action, { orgId: a.orgId, ...body })).status, 404, action);
  // B's own copy of the same id is its own.
  await b.post("library-add", { orgId: b.orgId, kind: "lesson", grade: "6", lesson: lesson() });
  await b.post("library-remove", { orgId: b.orgId, kind: "lesson", id: "ratio-tables" });
  const left = (await a.get("library")).data.items;
  assert.deepEqual(left[0].lesson, lesson());
  assert.equal(left[0].approved, null);
});

test("removal: the owner or the person who added it; nobody else", async () => {
  const w = await world();
  const s = await school(w);
  const t1 = await s.join(2);
  const t2 = await s.join(3);
  await s.post("library-add", { orgId: s.orgId, kind: "scope", grade: "3", scope }, t1);
  const gone = { orgId: s.orgId, kind: "scope", id: scope.id };
  assert.equal((await s.post("library-remove", gone, t2)).status, 404);
  assert.equal((await s.post("library-remove", gone, t1)).status, 200);
});

test("the quote: every number from the server, owner only, seats bounded", async () => {
  const w = await world();
  const s = await school(w);
  const t = await s.join(2);
  assert.equal((await s.get("quote", t)).status, 403);
  const q = (await s.get("quote")).data;
  assert.equal(q.preview, true);
  assert.equal(q.seats, SEAT_LIMIT);
  assert.equal(q.seatsInUse, 2);
  assert.equal(q.unitPrice, SCHOOL_QUOTE.volumePrice);
  assert.equal(q.total, SEAT_LIMIT * SCHOOL_QUOTE.volumePrice);
  assert.equal(q.school, "Synthetic School 1");
  const volume = (await s.get(`quote?seats=${SCHOOL_QUOTE.volumeFrom}`)).data;
  assert.equal(volume.unitPrice, SCHOOL_QUOTE.volumePrice);
  assert.equal(volume.total, SCHOOL_QUOTE.volumeFrom * SCHOOL_QUOTE.volumePrice);
  for (const bad of ["0", "501", "2.5", "x", "-1"])
    assert.equal((await s.get(`quote?seats=${bad}`)).status, 400, bad);
});

test("a team always keeps one owner, with the library in place", async () => {
  const w = await world();
  const s = await school(w);
  await s.post("library-add", { orgId: s.orgId, kind: "scope", grade: "1", scope });
  const { members } = (await s.get("detail")).data;
  const r = await s.post("remove", { orgId: s.orgId, memberId: members[0].id });
  assert.equal(r.status, 409);
  assert.equal(r.data.error, "last-owner");
});

test("with teams off, none of it exists", async () => {
  const w = await world({ WORKSPACE_TEAMS: "0" });
  const who = await w.person("teacher");
  assert.equal((await w.call("org/library?id=x", { who })).status, 404);
  assert.equal((await w.call("org/library-add", { who, body: { orgId: "x" } })).status, 404);
  const prod = await world({ WORKSPACE_ENV: "production" });
  const t = await prod.person("teacher");
  assert.equal((await prod.call("org/quote?id=x", { who: t })).status, 404);
});

test("review fixes: unseated read, a colleague's item, and edits at the cap", async () => {
  const w = await world();
  const s = await school(w);
  const t1 = await s.join(2);
  const t2 = await s.join(3);
  const add = (body, who) => s.post("library-add", { orgId: s.orgId, ...body }, who);
  assert.equal((await add({ kind: "lesson", grade: "6", lesson: lesson() }, t1)).status, 200);
  // A seated colleague cannot take over t1's item, even with identical content; the owner can edit it.
  const taken = await add({ kind: "lesson", grade: "6", lesson: lesson() }, t2);
  assert.deepEqual([taken.status, taken.data.error], [403, "not-yours"]);
  assert.equal(
    (await s.post("library-remove", { orgId: s.orgId, kind: "lesson", id: "ratio-tables" }, t2))
      .status,
    404,
  );
  assert.equal((await add({ kind: "lesson", grade: "7", lesson: lesson() }, s.owner)).status, 200);
  assert.equal((await s.get("library", t1)).data.items[0].addedByYou, true);
  // Unseated: GET library is refused, not just hidden in the detail view.
  await s.post("seat", { orgId: s.orgId, memberId: t2.memberId, assigned: false });
  const read = await s.get("library", t2);
  assert.deepEqual([read.status, read.data.error], [403, "no-seat"]);
  // Fill the library to its cap: a new item is refused, an existing one can still be edited.
  const fill = w.sqlite.prepare(
    "INSERT INTO workspace_org_item(org_id, kind, item_id, grade, data, added_by, added_at) VALUES (?,?,?,?,?,?,?)",
  );
  for (let i = 1; i < 200; i++) fill.run(s.orgId, "scope", `s-${i}`, "6", "{}", "x", w.now);
  assert.equal((await add({ kind: "scope", grade: "6", scope }, t1)).status, 409);
  assert.equal(
    (await add({ kind: "lesson", grade: "6", lesson: lesson({ vocabulary: ["rate"] }) }, t1))
      .status,
    200,
  );
});

test("a shared week too large for the table is refused in words, not as an outage", async () => {
  const w = await world();
  const s = await school(w);
  const items = Array.from({ length: 60 }, (_, order) => ({
    kind: "activity",
    ref: `a${String(order).padStart(2, "0")}${"x".repeat(77)}`,
    week: 1,
    order,
    day: order % 5,
  }));
  const r = await s.post("library-add", {
    orgId: s.orgId,
    kind: "scope",
    grade: "4",
    scope: { id: "big", items },
  });
  assert.deepEqual([r.status, r.data.error], [409, "limit"]);
});
