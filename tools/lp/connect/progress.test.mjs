import assert from "node:assert/strict";
import test from "node:test";
import { handleProgress } from "../../../functions/_lib/connect/progress.js";
import * as mission from "../../../lp/assets/mission-model.js";
import garden from "../data/missions/grades-6-8/community-garden.json" with { type: "json" };
import { localConnectDatabase } from "./sqlite.mjs";

const now = Date.UTC(2026, 11, 12);
const activityId = garden.id;
const opaque = (value) => value.repeat(24);
const classOne = opaque("A");
const classTwo = opaque("B");
const first = opaque("L");
const second = opaque("M");
const teacher = opaque("T");
const other = opaque("Q");
const caregiver = opaque("F");
const chosen = Object.keys(garden.teammates)[0];

function world(t) {
  const { sqlite, db } = localConnectDatabase();
  t.after(() => sqlite.close());
  sqlite.exec(`
    INSERT INTO connect_adult VALUES
      ('${teacher}','teacher','sub1','email1',${now}),
      ('${other}','teacher','sub2','email2',${now}),
      ('${caregiver}','family','sub3','email3',${now});
    INSERT INTO connect_classroom(id,teacher_id,name,grade_band,created_at,archived_at) VALUES
      ('${classOne}','${teacher}','Class one','6-8',${now},NULL),
      ('${classTwo}','${other}','Class two','6-8',${now},NULL);
    INSERT INTO connect_learner(id,alias,home_classroom_id,created_at) VALUES
      ('${first}','Comet','${classOne}',${now}),
      ('${second}','Star','${classOne}',${now});
    INSERT INTO connect_membership(classroom_id,learner_id) VALUES
      ('${classOne}','${first}'), ('${classOne}','${second}'), ('${classTwo}','${first}');
    INSERT INTO connect_family_link VALUES ('${classOne}','${caregiver}','${first}');
  `);
  function session(role, subjectId) {
    const sessionId = crypto.randomUUID();
    sqlite
      .prepare("INSERT INTO connect_session VALUES (?,?,?,?)")
      .run(sessionId, role, subjectId, now + 60_000);
    return { role, subjectId, sessionId };
  }
  async function call(identity, { path = "progress", scope = {}, body } = {}) {
    const query = new URLSearchParams({ classroomId: classOne, activityId, ...scope });
    const url = new URL(`https://example.test/api/connect/${path}?${query}`);
    const request = new Request(url, { method: body ? "POST" : "GET" });
    const response = await handleProgress(
      {
        env: { CONNECT_PRIVACY_KEY: "progress-synthetic-test-key-with-32-bytes" },
        db,
        session: identity,
        body,
        url,
        request,
        now,
      },
      path,
    );
    return { status: response.status, headers: response.headers, data: await response.json() };
  }
  return { sqlite, call, session };
}

function upload(state, baseRevision = 0, scope = {}) {
  return {
    classroomId: classOne,
    learnerId: first,
    activityId,
    schemaVersion: mission.VERSION,
    mutationId: crypto.randomUUID(),
    baseRevision,
    state,
    ...scope,
  };
}

function partial() {
  return { ...mission.chooseTeammate(mission.blank(now), chosen, garden), reached: 1, step: 1 };
}

function completed() {
  const teammate = garden.teammates[chosen];
  let state = partial();
  for (const { id, choices } of garden.listen) {
    state = mission.answerListen(
      state,
      garden,
      id,
      choices.findIndex((c) => c.correct),
    ).r;
  }
  state = mission.askQuestion(
    state,
    garden,
    teammate.questions.find((q) => q.quality === "strong").id,
  ).r;
  state = mission.submitEvidence(
    state,
    garden,
    Object.keys(teammate.evidence).filter((id) => teammate.evidence[id][0] === "key"),
  ).r;
  state.talk = { mode: "say", said: true, checks: [true, true, true] };
  state = mission.chooseDecision(
    state,
    garden,
    teammate.decisions.find((d) => d.verdict === "supported").id,
  ).r;
  state.draft = "I recommend opening the gate because the path is gravel.";
  return mission.finish(state, garden, now);
}

test("student and caregiver resume exact content, classroom reports expose summaries only", async (t) => {
  const { call, session } = world(t);
  const student = session("student", first);
  const family = session("family", caregiver);
  const instructor = session("teacher", teacher);
  const otherInstructor = session("teacher", other);
  const state = partial();
  state.draft = "Synthetic draft stays out of reports.";
  const saved = await call(student, { body: upload(state) });
  assert.equal(saved.status, 200, JSON.stringify(saved.data));
  assert.equal(saved.data.snapshot.state.draft, state.draft);
  assert.equal(saved.data.snapshot.summary.milestone, "listen");
  assert.equal(saved.data.snapshot.summary.completed, false);
  const learnerScope = { learnerId: first };
  const home = await call(family, { scope: learnerScope });
  assert.equal(home.status, 200);
  assert.equal(home.data.snapshot.state.draft, state.draft);
  assert.match(home.headers.get("Cache-Control"), /private, no-store/);
  assert.match(home.data.queueKey, /^[A-Za-z0-9_-]{43}$/);
  assert.equal((await call(family, { scope: learnerScope })).data.queueKey, home.data.queueKey);
  assert.notEqual(
    (await call(session("family", caregiver), { scope: learnerScope })).data.queueKey,
    home.data.queueKey,
  );
  assert.notEqual((await call(student)).data.queueKey, home.data.queueKey);
  const report = await call(instructor, { path: "progress/report" });
  assert.equal(report.data.activities.length, 1);
  assert.equal(report.data.activities[0].learnerId, first);
  assert.ok(!("state" in report.data.activities[0]));
  assert.equal(
    (await call(family, { path: "progress/list", scope: learnerScope })).data.activities.length,
    1,
  );
  assert.equal(
    (await call(instructor)).status,
    403,
    "teacher cannot retrieve draft in this release",
  );
  assert.equal((await call(otherInstructor, { path: "progress/report" })).status, 403);
  assert.equal((await call(family, { path: "progress/report" })).status, 403);
});

test("CAS preserves newer revisions, retries re-acknowledge and distinct payload reuse is detected", async (t) => {
  const { sqlite, call, session } = world(t);
  const a = session("student", first);
  const b = session("student", first);
  const body = upload(partial());
  const firstWrite = await call(a, { body });
  assert.equal(firstWrite.data.acknowledgedRevision, 1);
  const staleWrite = await call(b, { body: upload(mission.blank(now)) });
  assert.equal(staleWrite.status, 409);
  assert.equal(staleWrite.data.snapshot.state.teammate, chosen);
  const secondWrite = await call(b, { body: upload(partial(), 1) });
  assert.equal(secondWrite.data.acknowledgedRevision, 2);
  const delayed = await call(a, { body });
  assert.equal(delayed.data.acknowledgedRevision, 1);
  assert.equal(delayed.data.snapshot.revision, 2);
  assert.equal(
    (await call(a, { body: { ...body, state: mission.blank(now) } })).data.error,
    "mutation-reused",
  );
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM connect_progress_receipt").get().n, 2);
  assert.equal(sqlite.prepare("SELECT revision FROM connect_progress").get().revision, 2);
});

test("sharing, archive, session revocation and malformed versions are enforced", async (t) => {
  const { sqlite, call, session } = world(t);
  const a = session("student", first);
  const b = session("student", second);
  const f = session("family", caregiver);
  assert.equal((await call(b, { scope: { learnerId: first } })).status, 403);
  assert.equal((await call(f, { scope: { learnerId: second } })).status, 403);
  assert.equal((await call(f, { scope: { classroomId: classTwo, learnerId: first } })).status, 403);
  assert.equal((await call(a, { body: upload(partial(), 0, { schemaVersion: 99 }) })).status, 400);
  assert.equal((await call(a, { body: upload(partial(), 1) })).status, 409);
  assert.equal(
    (await call(a, { body: upload(partial(), 0, { classroomId: classTwo }) })).status,
    200,
  );
  assert.equal(
    (await call(a)).data.snapshot,
    null,
    "second teacher's class has a separate snapshot",
  );
  sqlite.prepare("UPDATE connect_classroom SET archived_at=? WHERE id=?").run(now, classTwo);
  assert.equal((await call(a, { scope: { classroomId: classTwo } })).status, 403);
  sqlite.prepare("DELETE FROM connect_session WHERE id=?").run(a.sessionId);
  assert.equal((await call(a, { body: upload(partial()) })).status, 403);
  sqlite.prepare("DELETE FROM connect_family_link WHERE family_id=?").run(caregiver);
  assert.equal((await call(f, { path: "progress/list", scope: { learnerId: first } })).status, 403);
});

test("completion requires model evidence and remains one completion after repeated sync or another run", async (t) => {
  const { sqlite, call, session } = world(t);
  const student = session("student", first);
  const forged = { ...mission.blank(now), doneAt: now, step: 6, reached: 6 };
  const invalid = await call(student, { body: upload(forged) });
  assert.equal(invalid.data.snapshot.summary.completed, false);
  assert.equal(invalid.data.snapshot.state.step, 0);
  const complete = completed();
  assert.equal(complete.doneAt, now);
  const body = upload(complete, 1);
  const scored = await call(student, { body });
  assert.equal(scored.data.snapshot.summary.completed, true);
  assert.equal((await call(student, { body })).data.snapshot.revision, 2);
  const restarted = await call(student, { body: upload(partial(), 2) });
  assert.equal(restarted.data.snapshot.summary.completed, true);
  assert.equal(restarted.data.snapshot.state.doneAt, 0);
  assert.equal(
    sqlite
      .prepare("SELECT COUNT(*) AS n FROM connect_progress WHERE completed_at IS NOT NULL")
      .get().n,
    1,
  );
});
