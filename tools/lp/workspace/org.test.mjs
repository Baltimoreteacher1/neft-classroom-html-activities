import assert from "node:assert/strict";
import test from "node:test";
import { CAPABILITIES } from "../../../functions/_lib/workspace/benefits.js";
import { INVITE_AGE } from "../../../functions/_lib/workspace/org.js";
import { world } from "./world.mjs";

async function school(w, n = 1, seats = 10) {
  const owner = await w.person("teacher", n);
  const post = (path, body, who = owner) => w.call(`org/${path}`, { who, body });
  const { data } = await post("create", { name: `Synthetic School ${n}` });
  w.sqlite.prepare("UPDATE workspace_org SET seat_limit=? WHERE id=?").run(seats, data.id);
  const orgId = data.id;
  return {
    owner,
    orgId,
    post,
    invite: async (role = "teacher") => (await post("invite", { orgId, role })).data.code,
    detail: async (who = owner) => w.call(`org/detail?id=${orgId}`, { who }),
    async join(m, role) {
      const who = await w.person("teacher", m);
      const r = await post("accept", { code: await this.invite() }, who);
      assert.equal(r.status, 200);
      const { members } = (await this.detail()).data;
      const memberId = members.at(-1).id;
      if (role === "owner") await post("role", { orgId, memberId, role });
      return { ...who, memberId };
    },
  };
}

test("a school is created, joined by invite, and gives its members' seats the school benefits", async () => {
  const w = await world();
  const s = await school(w);
  const teacher = await s.join(2);
  const me = await w.access(teacher);
  assert.deepEqual(me.sources, [{ source: "org", plan: "school", until: null }]);
  assert.ok(me.capabilities.includes("team_sharing"));
  const seen = (await s.detail(teacher)).data;
  assert.equal(seen.role, "teacher");
  assert.equal(seen.members, undefined, "only owners list members and invites");
  const all = JSON.stringify((await s.detail()).data);
  assert.ok(!all.includes(teacher.id) && !all.includes(s.owner.id), "no account id is shown");
});

test("an invite works once, expires, can be revoked, and is stored only as a hash", async () => {
  const w = await world();
  const s = await school(w);
  const [a, b] = [await w.person("teacher", 2), await w.person("teacher", 3)];
  const code = await s.invite();
  assert.ok(
    !JSON.stringify(w.sqlite.prepare("SELECT * FROM workspace_org_invite").all()).includes(code),
  );
  const race = await Promise.all([a, b].map((who) => s.post("accept", { code }, who)));
  assert.deepEqual(race.map((r) => r.status).sort(), [200, 400]);
  const late = await w.person("teacher", 4);
  assert.equal((await s.post("accept", { code }, late)).data.error, "invite");

  const old = await s.invite();
  w.advance(INVITE_AGE);
  assert.equal((await s.post("accept", { code: old }, late)).data.error, "invite");
  const revoked = await s.invite();
  const { invites } = (await s.detail()).data;
  await s.post("invite-revoke", { orgId: s.orgId, inviteId: invites.at(-1).id });
  assert.equal((await s.post("accept", { code: revoked }, late)).data.error, "invite");
  for (const bad of ["", "x", "A".repeat(43), 5])
    assert.equal((await s.post("accept", { code: bad }, late)).data.error, "invite");
  // A member who opens another code does not use it up.
  const spare = await s.invite();
  assert.equal((await s.post("accept", { code: spare })).data.error, "already-member");
  assert.equal((await s.post("accept", { code: spare }, late)).status, 200);
});

test("seats cannot be oversold by invites or assignments that arrive together", async () => {
  const w = await world();
  const s = await school(w, 1, 3);
  const people = await Promise.all([2, 3, 4, 5].map((n) => w.person("teacher", n)));
  const codes = [];
  for (const _ of people) codes.push(await s.invite());
  const joined = await Promise.all(
    people.map((who, i) => s.post("accept", { code: codes[i] }, who)),
  );
  assert.deepEqual(joined.map((r) => r.data.error ?? "ok").sort(), [
    "ok",
    "ok",
    "seats-full",
    "seats-full",
  ]);
  const seats = () => w.sqlite.prepare("SELECT COUNT(*) AS n FROM workspace_org_seat").get().n;
  assert.equal(seats(), 3);
  // A refused invite is not spent: it works once a seat is free.
  const lost = joined.findIndex((r) => r.status === 409);
  const member = (await s.detail()).data.members.find((m) => !m.you);
  const seat = (memberId, assigned) => s.post("seat", { orgId: s.orgId, memberId, assigned });
  assert.equal((await seat(member.id, false)).status, 200);
  assert.equal((await s.post("accept", { code: codes[lost] }, people[lost])).status, 200);
  assert.equal((await seat(member.id, true)).data.error, "seats-full");
  // Two members without a seat, one seat free.
  const [, x, y] = (await s.detail()).data.members;
  w.sqlite.prepare("UPDATE workspace_org SET seat_limit=2").run();
  for (const m of (await s.detail()).data.members) if (!m.you) await seat(m.id, false);
  const both = await Promise.all([seat(x.id, true), seat(y.id, true)]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
  assert.equal(seats(), 2);
});

test("losing a seat or the membership ends the school's benefits at once", async () => {
  const w = await world();
  const s = await school(w);
  const teacher = await s.join(2);
  // Every signed-in adult keeps the base (AI drafting); the seat adds the rest.
  const BASE = 1;
  const caps = async () => (await w.access(teacher)).capabilities.length;
  assert.equal(await caps(), CAPABILITIES.length);
  await s.post("seat", { orgId: s.orgId, memberId: teacher.memberId, assigned: false });
  assert.equal(await caps(), BASE);
  await s.post("seat", { orgId: s.orgId, memberId: teacher.memberId, assigned: true });
  assert.equal(await caps(), CAPABILITIES.length);
  await s.post("remove", { orgId: s.orgId, memberId: teacher.memberId });
  assert.equal(await caps(), BASE);
  assert.equal((await s.detail(teacher)).status, 404);
});

test("the last owner cannot leave or step down, even when two owners try at once", async () => {
  const w = await world();
  const s = await school(w);
  const me = (await s.detail()).data.members[0].id;
  const gone = await s.post("remove", { orgId: s.orgId });
  assert.deepEqual([gone.status, gone.data.error], [409, "last-owner"]);
  const down = { orgId: s.orgId, memberId: me, role: "teacher" };
  assert.equal((await s.post("role", down)).data.error, "last-owner");
  const second = await s.join(2, "owner");
  const both = await Promise.all([
    s.post("remove", { orgId: s.orgId }),
    s.post("remove", { orgId: s.orgId }, second),
  ]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
});

test("a lead who is removed, steps down or deletes their account cannot come back on an old invitation", async () => {
  for (const how of ["removed", "demoted", "left", "erased"]) {
    const w = await world();
    const s = await school(w);
    const second = await s.join(2, "owner");
    const { data } = await s.post("invite", { orgId: s.orgId, role: "teacher" }, second);
    const one = { orgId: s.orgId, memberId: second.memberId };
    if (how === "removed") await s.post("remove", one);
    if (how === "demoted") await s.post("role", { ...one, role: "teacher" });
    if (how === "left") await s.post("remove", { orgId: s.orgId }, second);
    if (how === "erased")
      assert.equal(
        (
          await w.call("account/delete", {
            who: second,
            body: { confirm: true, reference: second.id },
          })
        ).status,
        200,
      );
    const again = await w.person("teacher", 9);
    assert.equal((await s.post("accept", { code: data.code }, again)).data.error, "invite", how);
  }
  // A teacher leaving does not cancel the lead's invitations, and nobody can be invited straight in as a lead.
  const w = await world();
  const s = await school(w);
  const code = await s.invite();
  const teacher = await s.join(2);
  await s.post("remove", { orgId: s.orgId }, teacher);
  assert.equal((await s.post("accept", { code }, await w.person("teacher", 3))).status, 200);
  assert.equal((await s.post("invite", { orgId: s.orgId, role: "owner" })).data.error, "invalid");
});

test("a whole team can join from one building", async () => {
  const w = await world();
  const s = await school(w, 1, 40);
  for (let n = 2; n <= 30; n++) await s.join(n);
  assert.equal((await s.detail()).data.members.length, 30);
});

test("teachers cannot do an owner's work, but can leave", async () => {
  const w = await world();
  const s = await school(w);
  const teacher = await s.join(2);
  const { orgId } = s;
  const ownerId = (await s.detail()).data.members[0].id;
  for (const [path, body] of [
    ["invite", { role: "owner" }],
    ["invite-revoke", { inviteId: ownerId }],
    ["seat", { memberId: ownerId, assigned: false }],
    ["role", { memberId: teacher.memberId, role: "owner" }],
    ["remove", { memberId: ownerId }],
    ["pack", { packId: "p", revision: 1 }],
    ["pack-remove", { packId: "p" }],
    ["delete", { confirm: true }],
  ])
    assert.equal((await s.post(path, { orgId, ...body }, teacher)).data.error, "owner-only", path);
  assert.equal((await s.post("remove", { orgId }, teacher)).status, 200);
});

test("schools are isolated: an outsider's every request looks like a school that does not exist", async () => {
  const w = await world();
  const [a, b] = [await school(w, 1), await school(w, 5)];
  const target = await a.join(2);
  await a.invite();
  await a.post("pack", { orgId: a.orgId, packId: "pack-a", revision: 1 });
  const inviteId = (await a.detail()).data.invites[0].id;
  const bodies = [
    ["invite", { role: "teacher" }],
    ["invite-revoke", { inviteId }],
    ["seat", { memberId: target.memberId, assigned: false }],
    ["role", { memberId: target.memberId, role: "owner" }],
    ["remove", { memberId: target.memberId }],
    ["pack", { packId: "pack-a", revision: 9 }],
    ["pack-remove", { packId: "pack-a" }],
    ["delete", { confirm: true }],
  ];
  const before = JSON.stringify((await a.detail()).data);
  assert.equal((await a.detail(b.owner)).status, 404);
  for (const [path, body] of bodies) {
    const into = await b.post(path, { orgId: a.orgId, ...body });
    assert.deepEqual([into.status, into.data.error], [404, "not-found"], path);
  }
  // Naming one's own school with the other school's ids reaches nothing either.
  for (const [path, body] of bodies.slice(1, 5))
    assert.equal((await b.post(path, { orgId: b.orgId, ...body })).status, 404, path);
  await b.post("pack-remove", { orgId: b.orgId, packId: "pack-a" });
  assert.equal(JSON.stringify((await a.detail()).data), before);
});

test("shared items are pack ids and revisions only, and need a seat", async () => {
  const w = await world();
  const s = await school(w);
  const teacher = await s.join(2);
  const { orgId } = s;
  const add = (body) => s.post("pack", { orgId, ...body });
  assert.equal((await add({ packId: "ela-argument-4-5", revision: 2 })).status, 200);
  assert.equal((await add({ packId: "ela-argument-4-5", revision: 3 })).status, 200);
  for (const bad of [
    { packId: "Has Space", revision: 1 },
    { packId: "p" },
    { packId: "p", revision: 0 },
    { packId: "p", revision: 1, note: "for Ms. Rivera" },
  ])
    assert.equal((await add(bad)).status, 400);
  assert.deepEqual((await s.detail(teacher)).data.packs, [
    { packId: "ela-argument-4-5", revision: 3 },
  ]);
  await s.post("seat", { orgId, memberId: teacher.memberId, assigned: false });
  assert.equal((await s.detail(teacher)).data.packs, undefined);
});

test("school names take no contact details, and one person can own three at most", async () => {
  const w = await world();
  const who = await w.person("teacher");
  const create = (name) => w.call("org/create", { who, body: { name } });
  for (const name of ["", "a@b.test", "https://x.test", "x".repeat(61), 4, "<b>"])
    assert.equal((await create(name)).status, 400);
  const made = await Promise.all([1, 2, 3, 4].map((n) => create(`Escuela Sintética ${n}`)));
  assert.deepEqual(made.map((r) => r.status).sort(), [200, 200, 200, 409]);
});

test("an owner can close the school, and everything in it goes", async () => {
  const w = await world();
  const s = await school(w);
  await s.join(2);
  await s.invite();
  assert.equal((await s.post("delete", { orgId: s.orgId })).status, 400);
  assert.equal((await s.post("delete", { orgId: s.orgId, confirm: true })).status, 200);
  for (const table of ["org", "org_member", "org_seat", "org_invite", "org_pack"])
    assert.equal(w.sqlite.prepare(`SELECT COUNT(*) AS n FROM workspace_${table}`).get().n, 0);
});
