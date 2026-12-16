import assert from "node:assert/strict";
import test from "node:test";
import {
  evidenceFrom,
  isWorkKey,
  responsesFrom,
} from "../../../functions/_lib/connect/evidence.js";
import { resolveActivity } from "../../../functions/_lib/connect/registry.js";
import { item, uuid, world } from "./world.mjs";

const SET = "grades-6-8-writing-1";
const TEXT = `lp:writing:${SET}-t1`;
const DONE = `lp:done:${SET}`;
async function room() {
  const w = world();
  const school = await w.school();
  const { cookie: teacher, teacherId } = await w.teacher(school);
  const classroomId = await w.class(teacher);
  const cards = await w.students(teacher, classroomId, ["Comet", "Maple"]);
  return { w, school, teacher, teacherId, classroomId, cards };
}

test("everything is off without CONNECT_ACCOUNTS, and open teacher sign-in keeps its landing page", async () => {
  const w = world({ CONNECT_ACCOUNTS: undefined });
  assert.equal((await w.get("config")).data.features.accounts, false);
  for (const path of ["account", "learn/home", "teach/home", "admin/overview"])
    assert.equal((await w.get(path)).status, 404, path);
  assert.equal((await w.post("pin/signin", { loginId: "otter-ABCDE", pin: "4821" })).status, 404);
  assert.equal((await w.google("teacher", "anyone@gmail.com")).location, "/strategies/account/");
  const on = world();
  assert.equal((await on.google("teacher", "anyone@gmail.com")).location, "/strategies/account/");
  assert.equal(
    (await on.google("teacher", "anyone@gmail.com", "classroom")).location,
    "/connect/classroom/",
  );
  assert.equal(
    (await on.google("teacher", "anyone@gmail.com", "https://evil.test")).location,
    "/strategies/account/",
  );
});

test("a Google sign-in alone opens no class, and only the owner can approve", async () => {
  const { w, school, classroomId } = await room();
  const stranger = (await w.google("teacher", "stranger@gmail.com")).cookie;
  assert.equal((await w.get("teach/home", stranger)).data.access.status, "none");
  assert.equal(
    (await w.post("teach/classes", { name: "X", gradeBand: "6-8" }, stranger)).data.error,
    "not-approved",
  );
  assert.equal((await w.get(`teach/class?id=${classroomId}`, stranger)).status, 403);
  await w.ok(w.post("teach/request", { label: "Stranger" }, stranger));
  assert.equal(
    (await w.post("teach/classes", { name: "X", gradeBand: "6-8" }, stranger)).status,
    403,
  );
  for (const path of ["admin/overview", "admin/audit"])
    assert.equal((await w.get(path, stranger)).status, 404);
  for (const path of [
    "admin/org",
    "admin/authorize",
    "admin/teacher",
    "admin/flag",
    "admin/sweep",
    "admin/data",
  ])
    assert.equal((await w.post(path, { name: "x" }, stranger)).status, 404, path);
  w.now += 3 * 3_600_000;
  assert.equal((await w.get("admin/overview", school.owner)).data.error, "sign-in-again");
});

test("suspending a teacher ends their sessions and their access", async () => {
  const { w, school, teacher, teacherId, classroomId } = await room();
  await w.ok(w.post("admin/teacher", { teacherId, status: "suspended" }, school.owner));
  assert.equal((await w.get(`teach/class?id=${classroomId}`, teacher)).status, 401);
  const again = (await w.google("teacher", "teacher@gmail.com")).cookie;
  assert.equal((await w.get(`teach/class?id=${classroomId}`, again)).status, 403);
});

test("a student signs in with a name and PIN; only a keyed hash is stored", async () => {
  const { w, cards } = await room();
  const [card] = cards;
  assert.match(card.loginId, /^[a-z]+-[A-Z2-9]{5}$/);
  assert.match(card.pin, /^\d{4}$/);
  const stored = JSON.stringify(w.sqlite.prepare("SELECT * FROM connect_credential").all());
  assert.ok(!new RegExp(`"${card.pin}"|\\$${card.pin}\\b`).test(stored));
  const shared = await w.post("pin/signin", { loginId: card.loginId.toUpperCase(), pin: card.pin });
  assert.equal(shared.status, 200);
  assert.ok(
    !/Max-Age/.test(shared.cookies[0]),
    "a classroom computer gets a cookie that ends with the browser",
  );
  assert.match(shared.cookies[0], /Secure; HttpOnly; SameSite=Lax/);
  assert.equal((await w.get("account", shared.cookie)).data.name, "Comet");
  w.now += 11 * 3_600_000;
  assert.equal((await w.get("account", shared.cookie)).data.role, null);
  const own = await w.signin(card, { trusted: true });
  w.now += 20 * 86_400_000;
  assert.equal((await w.get("account", own)).data.role, "student");
});

test("guessing: real and unknown names answer the same, lock the same, and parallel tries cannot slip past", async () => {
  const { w, cards, teacher, classroomId } = await room();
  const [card] = cards;
  const wrong = card.pin === "8305" ? "8306" : "8305";
  const attack = () => w.post("pin/signin", { loginId: card.loginId, pin: wrong });
  for (const loginId of [card.loginId, "otter-ZZZZZ"]) {
    const answers = [];
    for (let i = 0; i < 7; i++) {
      const r = await w.post("pin/signin", { loginId, pin: wrong });
      answers.push(`${r.status} ${r.data.error}`);
    }
    assert.deepEqual(
      answers,
      [...Array(5).fill("401 wrong-login"), "429 locked", "429 locked"],
      loginId,
    );
  }
  assert.equal(
    (await w.post("pin/signin", { loginId: card.loginId, pin: card.pin })).status,
    429,
    "the right PIN waits too, from that place",
  );
  w.now += 301_000;
  const burst = await Promise.all(Array.from({ length: 20 }, attack));
  assert.equal(
    burst.filter((r) => r.status === 401).length,
    1,
    "one try per unlock after the first five",
  );
  // Somebody else's wrong tries do not keep the student out at home.
  w.ip = "198.51.100.7";
  await w.signin(card);
  // Guessing from many places still runs out, and then only the teacher can open the name.
  let tried = 0;
  for (let n = 1; n <= 30; n++) {
    w.ip = `203.0.113.${n}`;
    for (let i = 0; i < 5; i++) if ((await attack()).status === 401) tried++;
  }
  assert.equal(tried, 100);
  w.ip = "198.51.100.7";
  assert.equal(
    (await w.post("pin/signin", { loginId: card.loginId, pin: card.pin })).data.error,
    "ask-teacher",
  );
  const { cards: fresh } = await w.ok(
    w.post("teach/reset", { classroomId, learnerIds: [card.learnerId] }, teacher),
  );
  w.ip = "203.0.113.1";
  await w.signin(fresh[0]);
});

test("a reset stops the old PIN and every open session", async () => {
  const { w, cards, teacher, classroomId } = await room();
  const old = await w.signin(cards[0]);
  const other = await w.signin(cards[1]);
  const { cards: fresh } = await w.ok(
    w.post("teach/reset", { classroomId, learnerIds: [cards[0].learnerId] }, teacher),
  );
  assert.equal((await w.get("learn/home", old)).status, 401);
  assert.equal((await w.get("learn/home", other)).status, 200);
  assert.equal(fresh[0].loginId, cards[0].loginId);
  if (fresh[0].pin !== cards[0].pin)
    assert.equal((await w.post("pin/signin", cards[0])).status, 401);
  const session = await w.signin(fresh[0]);
  assert.equal((await w.get("account", session)).data.mustChange, true);
  assert.equal(
    (await w.post("pin/change", { pin: fresh[0].pin, newPin: "1234" }, session)).data.error,
    "weak-pin",
  );
  assert.equal((await w.post("pin/change", { pin: "0000", newPin: "7306" }, session)).status, 401);
  await w.ok(w.post("pin/change", { pin: fresh[0].pin, newPin: "7306" }, session));
  await w.signin({ loginId: fresh[0].loginId, pin: "7306" });
});

test("work saves, resumes on another device, and a repeated save changes nothing", async () => {
  const { w, cards } = await room();
  const a = await w.signin(cards[0]);
  const save = item(TEXT, { text: "First words." });
  const first = await w.ok(w.post("sync", { items: [save] }, a));
  assert.deepEqual(first.saved, [{ key: TEXT, revision: 1 }]);
  assert.deepEqual((await w.ok(w.post("sync", { items: [save] }, a))).saved, [
    { key: TEXT, revision: 1 },
  ]);
  const b = await w.signin(cards[0]);
  const pulled = await w.ok(w.get("sync?since=0", b));
  assert.equal(JSON.parse(pulled.items[0].value).text, "First words.");
  assert.equal(
    (
      await w.ok(
        w.get(
          `sync?since=${pulled.cursor.since}&after=${encodeURIComponent(pulled.cursor.after)}`,
          b,
        ),
      )
    ).items.length,
    0,
  );
});

test("two devices: the second save is told, nothing is lost, and the replaced text is kept once joined", async () => {
  const { w, cards } = await room();
  const [a, b] = [await w.signin(cards[0]), await w.signin(cards[0])];
  await w.ok(w.post("sync", { items: [item(TEXT, { text: "One" })] }, a));
  await w.ok(w.post("sync", { items: [item(TEXT, { text: "Two" }, 1)] }, a));
  const late = await w.ok(w.post("sync", { items: [item(TEXT, { text: "Three" }, 1)] }, b));
  assert.equal(late.saved.length, 0);
  assert.equal(late.conflicts[0].revision, 2);
  assert.equal(JSON.parse(late.conflicts[0].value).text, "Two");
  await w.ok(w.post("sync", { items: [{ ...item(TEXT, { text: "Three" }, 2), merged: true }] }, b));
  assert.match(w.sqlite.prepare("SELECT previous FROM connect_work").get().previous, /Two/);
});

test("only learner work is accepted", async () => {
  for (const key of [
    TEXT,
    DONE,
    "accessPracticeLab:v1:Reading:A",
    "accessPracticeLab:v1:g3-5:Writing:B",
    "ewl-fluency-progress-v1",
    "tlp-passport",
  ])
    assert.ok(isWorkKey(key), key);
  for (const key of [
    "lp:strategies",
    "lp:lang",
    "lp:workspace",
    "accessTeacher:v1:roster",
    "accessPracticeLabClass:v1:link",
    "accessPracticeLabClass:v1:site-key",
    "accessPracticeLab:v1:teacher-controls",
    "accessPracticeLab:v1:wida:teacher-ratings",
    "accessPracticeLab:v1:studentName",
    "x",
    "",
    null,
  ])
    assert.ok(!isWorkKey(key), String(key));
  const { w, cards } = await room();
  const a = await w.signin(cards[0]);
  for (const bad of [
    item("accessTeacher:v1:roster", {}),
    { ...item(TEXT, {}), base: -1 },
    { ...item(TEXT, {}), mutationId: "x" },
    { ...item(TEXT, {}), value: "x".repeat(300_001) },
  ])
    assert.equal((await w.post("sync", { items: [bad] }, a)).data.error, "invalid-work");
});

test("another student's record cannot be opened by changing an id", async () => {
  const { w, cards } = await room();
  const a = await w.signin(cards[0]);
  const other = cards[1].learnerId;
  for (const path of [`learn/home?learnerId=${other}`, `sync?since=0&learnerId=${other}`])
    assert.equal((await w.get(path, a)).status, 404, path);
  assert.equal(
    (await w.post("sync", { learnerId: other, items: [item(TEXT, {})] }, a)).status,
    404,
  );
  for (const path of ["teach/home", "family/home"])
    assert.notEqual((await w.get(path, a)).status, 200);
  for (const path of ["learn/home", "sync?since=0"])
    assert.equal((await w.get(path)).status, 401, path);
});

test("assign, do, submit, feedback, revise, compare", async () => {
  const { w, cards, teacher, classroomId } = await room();
  await w.ok(
    w.post(
      "teach/assign",
      {
        classroomIds: [classroomId],
        activityId: SET,
        instructions: "Use two reasons.",
        support: "some",
      },
      teacher,
    ),
  );
  const a = await w.signin(cards[0]);
  const home = await w.ok(w.get("learn/home", a));
  const [task] = home.assignments;
  assert.equal(task.href, resolveActivity(SET).href);
  assert.equal(task.instructions, "Use two reasons.");
  assert.equal(
    (await w.post("learn/submit", { assignmentId: task.id, response: "", mutationId: uuid() }, a))
      .data.error,
    "nothing-to-submit",
  );
  await w.ok(
    w.post(
      "sync",
      { items: [item(TEXT, { text: "The car wash is best." }), item(DONE, { at: w.now - 1000 })] },
      a,
    ),
  );
  const mutationId = uuid();
  assert.equal(
    (
      await w.ok(
        w.post(
          "learn/submit",
          { assignmentId: task.id, response: "I gave two reasons.", mutationId },
          a,
        ),
      )
    ).attempt,
    1,
  );
  assert.equal(
    (
      await w.ok(
        w.post(
          "learn/submit",
          { assignmentId: task.id, response: "I gave two reasons.", mutationId },
          a,
        ),
      )
    ).attempt,
    1,
    "a retry is not a second version",
  );
  const queue = (await w.ok(w.get(`teach/review?id=${classroomId}`, teacher))).submissions;
  assert.equal(queue.length, 1);
  const open = (id) =>
    w.get(`teach/submission?classroomId=${classroomId}&submissionId=${id}`, teacher);
  const detail = await w.ok(open(queue[0].id));
  assert.deepEqual(detail.versions[0].work.items, [
    { kind: "writing", text: "The car wash is best." },
  ]);
  assert.equal(
    (
      await w.post(
        "teach/feedback",
        { classroomId, submissionId: queue[0].id, body: "", decision: "revise" },
        teacher,
      )
    ).data.error,
    "feedback-empty",
  );
  await w.ok(
    w.post(
      "teach/feedback",
      {
        classroomId,
        submissionId: queue[0].id,
        body: "Add a number from the table.",
        rubric: { details: 2, bogus: 9 },
        decision: "revise",
      },
      teacher,
    ),
  );
  const back = await w.ok(w.get("learn/home", a));
  assert.equal(back.assignments[0].status, "revise");
  assert.equal(back.assignments[0].newFeedback, 1);
  const mine = await w.ok(w.get(`learn/assignment?assignmentId=${task.id}`, a));
  assert.equal(mine.versions[0].feedback[0].body, "Add a number from the table.");
  assert.deepEqual(mine.versions[0].feedback[0].rubric, { details: 2 });
  await w.ok(w.post("learn/feedback-seen", { assignmentId: task.id }, a));
  await w.ok(
    w.post("sync", { items: [item(TEXT, { text: "The car wash is best. It made $240." }, 1)] }, a),
  );
  assert.equal(
    (
      await w.ok(
        w.post("learn/submit", { assignmentId: task.id, response: "", mutationId: uuid() }, a),
      )
    ).attempt,
    2,
  );
  assert.equal(
    (
      await w.post(
        "teach/feedback",
        { classroomId, submissionId: queue[0].id, body: "Late", decision: "reviewed" },
        teacher,
      )
    ).data.error,
    "newer-version",
  );
  const second = (await w.ok(w.get(`teach/review?id=${classroomId}`, teacher))).submissions[0];
  const both = await w.ok(open(second.id));
  assert.deepEqual(
    both.versions.map((v) => v.work.items[0].text),
    ["The car wash is best.", "The car wash is best. It made $240."],
  );
  await w.ok(
    w.post(
      "teach/feedback",
      { classroomId, submissionId: second.id, body: "Clear.", decision: "reviewed" },
      teacher,
    ),
  );
  assert.equal((await w.ok(w.get("learn/home", a))).assignments[0].status, "reviewed");
});

test("a selected assignment reaches only those students, and a group from another class adds nobody", async () => {
  const { w, cards, teacher, classroomId } = await room();
  const otherClass = await w.class(teacher, "Second", "602");
  const [far] = await w.students(teacher, otherClass, ["River"]);
  const { groupId } = await w.ok(
    w.post(
      "teach/group",
      { classroomId, name: "Blue group", learnerIds: [cards[1].learnerId, far.learnerId] },
      teacher,
    ),
  );
  await w.ok(
    w.post(
      "teach/assign",
      {
        classroomIds: [classroomId],
        activityId: SET,
        groupIds: [groupId],
        learnerIds: [far.learnerId],
      },
      teacher,
    ),
  );
  const list = async (card) =>
    (await w.ok(w.get("learn/home", await w.signin(card)))).assignments.length;
  assert.deepEqual([await list(cards[0]), await list(cards[1]), await list(far)], [0, 1, 0]);
  const { assignments } = await w.ok(w.get(`teach/assignments?id=${classroomId}`, teacher));
  assert.deepEqual(
    assignments[0].students.map((s) => s.alias),
    ["Maple"],
  );
});

test("one teacher cannot reach another teacher's class by any route; a co-teacher can, until removed", async () => {
  const { w, school, cards, teacher, classroomId } = await room();
  const two = await w.teacher(school, "two@gmail.com", "Teacher Two");
  const own = await w.class(two.cookie, "Theirs", "603");
  await w.ok(w.post("teach/assign", { classroomIds: [classroomId], activityId: SET }, teacher));
  const a = await w.signin(cards[0]);
  const [task] = (await w.ok(w.get("learn/home", a))).assignments;
  await w.ok(
    w.post("learn/submit", { assignmentId: task.id, response: "Mine", mutationId: uuid() }, a),
  );
  const [sent] = (await w.ok(w.get(`teach/review?id=${classroomId}`, teacher))).submissions;
  const learnerId = cards[0].learnerId;
  const reads = ["class?id=", "assignments?id=", "review?id=", "report?id="]
    .map((p) => `teach/${p}${classroomId}`)
    .concat([
      `teach/student?classroomId=${classroomId}&learnerId=${learnerId}`,
      `teach/student?classroomId=${own}&learnerId=${learnerId}`,
      `teach/export?classroomId=${own}&learnerId=${learnerId}`,
      `teach/submission?classroomId=${own}&submissionId=${sent.id}`,
      `teach/submission?classroomId=${classroomId}&submissionId=${sent.id}`,
    ]);
  for (const path of reads) assert.equal((await w.get(path, two.cookie)).status, 404, path);
  const writes = [
    ["teach/class", { classroomId, name: "Taken", gradeBand: "6-8" }],
    ["teach/class", { classroomId, archived: true }],
    ["teach/class", { classroomId, remove: true, confirm: "Room" }],
    ["teach/students", { classroomId, names: ["Spy"] }],
    ["teach/code", { classroomId, seats: 5 }],
    ["teach/group", { classroomId, name: "g", learnerIds: [learnerId] }],
    ["teach/student", { classroomId, learnerId, action: "remove" }],
    ["teach/student", { classroomId: own, learnerId, action: "remove" }],
    ["teach/assign", { classroomIds: [own, classroomId], activityId: SET }],
    ["teach/assignment", { classroomId, assignmentId: task.id, archive: true }],
    ["teach/assignment", { classroomId: own, assignmentId: task.id, archive: true }],
    ["teach/feedback", { classroomId, submissionId: sent.id, body: "x", decision: "reviewed" }],
    [
      "teach/feedback",
      { classroomId: own, submissionId: sent.id, body: "x", decision: "reviewed" },
    ],
    ["teach/co-teacher", { classroomId, shareCode: "T-XXXXXXXXXX" }],
    ["teach/guardian", { classroomId, learnerId, email: "a@b.co" }],
  ];
  for (const [path, body] of writes)
    assert.equal((await w.post(path, body, two.cookie)).status, 404, path);
  assert.equal(
    (await w.post("teach/reset", { classroomId: own, learnerIds: [learnerId] }, two.cookie)).status,
    403,
  );
  assert.equal(
    (await w.ok(w.get(`teach/assignments?id=${own}`, two.cookie))).assignments.length,
    0,
    "a refused assign leaves nothing behind",
  );
  const { access } = await w.ok(w.get("teach/home", two.cookie));
  await w.ok(w.post("teach/co-teacher", { classroomId, shareCode: access.shareCode }, teacher));
  assert.equal((await w.get(`teach/class?id=${classroomId}`, two.cookie)).status, 200);
  assert.equal(
    (await w.post("teach/class", { classroomId, archived: true }, two.cookie)).status,
    404,
    "a co-teacher cannot close the class",
  );
  await w.ok(w.post("teach/co-teacher", { classroomId, remove: two.teacherId }, teacher));
  assert.equal((await w.get(`teach/class?id=${classroomId}`, two.cookie)).status, 404);
});

test("class code: a request waits for the teacher, shows nothing about the class, and can be turned off", async () => {
  const { w, teacher, classroomId } = await room();
  const { code } = await w.ok(w.post("teach/code", { classroomId, seats: 2 }, teacher));
  assert.match(code, /^[A-Z2-9]{8}$/);
  assert.equal(
    (await w.post("join", { code: "ZZZZZZZZ", alias: "Lark", pin: "7306" })).data.error,
    "invalid-code",
  );
  assert.equal(
    (await w.post("join", { code, alias: "lark@example.com", pin: "7306" })).data.error,
    "invalid-alias",
  );
  const asked = await w.ok(w.post("join", { code, alias: "Lark", pin: "7306" }));
  assert.deepEqual(Object.keys(asked).sort(), ["loginId", "ok", "waiting"]);
  assert.equal(
    (await w.post("pin/signin", { loginId: asked.loginId, pin: "7306" })).data.error,
    "waiting",
  );
  assert.equal(
    (await w.post("pin/signin", { loginId: asked.loginId, pin: "7307" })).data.error,
    "wrong-login",
  );
  const { requests } = await w.ok(w.get(`teach/class?id=${classroomId}`, teacher));
  assert.equal(requests[0].alias, "Lark");
  await w.ok(
    w.post("teach/requests", { classroomId, requestId: requests[0].id, accept: true }, teacher),
  );
  const session = await w.signin({ loginId: asked.loginId, pin: "7306" });
  assert.equal((await w.get("account", session)).data.mustChange, false);
  await w.ok(w.post("teach/code", { classroomId, off: true }, teacher));
  assert.equal(
    (await w.post("join", { code, alias: "Wren", pin: "7306" })).data.error,
    "invalid-code",
  );
});

test("a family makes a profile only after consent; export and delete work; other families see nothing", async () => {
  const { w, teacher, classroomId } = await room();
  const family = (await w.google("family", "guardian@gmail.com", "family")).cookie;
  const { consentVersion } = await w.ok(w.get("family/home", family));
  const child = { alias: "Juno", gradeBand: "3-5", lang: "es" };
  assert.equal((await w.post("family/children", child, family)).data.error, "consent-needed");
  assert.equal(
    w.sqlite.prepare("SELECT COUNT(*) AS n FROM connect_learner WHERE alias='Juno'").get().n,
    0,
  );
  const { cards } = await w.ok(
    w.post("family/children", { ...child, consent: consentVersion }, family),
  );
  const session = await w.signin(cards[0]);
  await w.ok(w.post("sync", { items: [item(TEXT, { text: "Hola" })] }, session));
  const id = cards[0].learnerId;
  assert.equal((await w.ok(w.get(`learn/home?learnerId=${id}`, family))).work.length, 1);
  const otherFamily = (await w.google("family", "other@gmail.com")).cookie;
  for (const path of [
    `learn/home?learnerId=${id}`,
    `family/export?learnerId=${id}`,
    `sync?since=0&learnerId=${id}`,
  ])
    assert.equal((await w.get(path, otherFamily)).status, 404, path);
  assert.equal(
    (await w.post("family/child", { learnerId: id, action: "delete" }, otherFamily)).status,
    404,
  );
  assert.equal(
    (await w.get(`teach/student?classroomId=${classroomId}&learnerId=${id}`, teacher)).status,
    404,
  );
  // Asking to join a teacher: still the teacher's decision, and only work done after that shows.
  w.now += 60_000;
  const { code } = await w.ok(w.post("teach/code", { classroomId, seats: 1 }, teacher));
  await w.ok(w.post("family/join", { learnerId: id, code }, family));
  const { requests } = await w.ok(w.get(`teach/class?id=${classroomId}`, teacher));
  await w.ok(
    w.post("teach/requests", { classroomId, requestId: requests[0].id, accept: true }, teacher),
  );
  assert.equal(
    (await w.ok(w.get(`teach/student?classroomId=${classroomId}&learnerId=${id}`, teacher)))
      .evidence.length,
    0,
  );
  assert.equal(
    (await w.post("teach/reset", { classroomId, learnerIds: [id] }, teacher)).status,
    403,
    "the school cannot reset a family's PIN",
  );
  assert.equal(
    (await w.ok(w.get(`family/export?learnerId=${id}`, family))).consents[0].version,
    consentVersion,
  );
  await w.ok(w.post("family/child", { learnerId: id, action: "delete" }, family));
  for (const table of ["connect_work", "connect_credential", "connect_consent", "connect_evidence"])
    assert.equal(
      w.sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE learner_id=?`).get(id).n,
      0,
      table,
    );
  assert.equal((await w.get("learn/home", session)).status, 401);
});

test("a teacher's guardian invitation fits one email and one child, and can be taken back", async () => {
  const { w, cards, teacher, classroomId } = await room();
  const learnerId = cards[0].learnerId;
  const { code } = await w.ok(
    w.post("teach/guardian", { classroomId, learnerId, email: "Guardian@gmail.com" }, teacher),
  );
  const wrong = (await w.google("family", "other@gmail.com")).cookie;
  assert.equal((await w.post("family/link", { code }, wrong)).data.error, "invalid-code");
  const right = (await w.google("family", "guardian@gmail.com")).cookie;
  await w.ok(w.post("family/link", { code }, right));
  assert.equal((await w.post("family/link", { code }, right)).status, 401, "works once");
  assert.equal((await w.get(`learn/home?learnerId=${learnerId}`, right)).status, 200);
  assert.equal((await w.get(`learn/home?learnerId=${cards[1].learnerId}`, right)).status, 404);
  assert.equal((await w.get(`teach/class?id=${classroomId}`, right)).status, 401);
  await w.ok(w.post("teach/assign", { classroomIds: [classroomId], activityId: SET }, teacher));
  const [task] = (await w.ok(w.get(`learn/home?learnerId=${learnerId}`, right))).assignments;
  assert.equal(
    (
      await w.post(
        "learn/submit",
        { assignmentId: task.id, learnerId, response: "x", mutationId: uuid() },
        right,
      )
    ).data.error,
    "student-only",
  );
  assert.equal(
    (await w.post("family/child", { learnerId, action: "delete" }, right)).status,
    404,
    "a school account is not the family's to delete here",
  );
  const { guardians } = await w.ok(
    w.get(`teach/guardians?classroomId=${classroomId}&learnerId=${learnerId}`, teacher),
  );
  await w.ok(
    w.post("teach/guardian-remove", { classroomId, learnerId, familyId: guardians[0].id }, teacher),
  );
  assert.equal((await w.get(`learn/home?learnerId=${learnerId}`, right)).status, 404);
  assert.ok(
    !JSON.stringify(w.sqlite.prepare("SELECT * FROM connect_invite").all()).includes("guardian@"),
  );
});

test("real students off: made-up names only, no class code, no family accounts, and an authorized school is paused", async () => {
  const w = world({ CONNECT_REAL_STUDENTS: undefined });
  const school = await w.school({ authorized: false });
  const { cookie: teacher } = await w.teacher(school);
  const classroomId = await w.class(teacher);
  assert.equal(
    (await w.post("teach/students", { classroomId, names: ["Real Name"] }, teacher)).data.error,
    "made-up-only",
  );
  const { cards } = await w.ok(w.post("teach/students", { classroomId, count: 3 }, teacher));
  assert.deepEqual(
    cards.map((c) => c.alias),
    ["Blue Panda", "Green Otter", "Gold Heron"],
  );
  await w.signin(cards[0]);
  assert.equal(
    (
      await w.post(
        "teach/student",
        { classroomId, learnerId: cards[0].learnerId, action: "rename", alias: "Real" },
        teacher,
      )
    ).data.error,
    "made-up-only",
  );
  assert.equal(
    (await w.post("teach/code", { classroomId, seats: 3 }, teacher)).data.error,
    "made-up-only",
  );
  assert.equal((await w.raw("GET", "auth/start?role=family")).status, 404);
  assert.equal(
    (
      await w.post(
        "admin/authorize",
        {
          orgId: school.orgId,
          authorized: true,
          note: "A long enough note for this.",
          confirm: "school agreement on file",
        },
        school.owner,
      )
    ).data.error,
    "real-students-off",
  );
  w.sqlite.prepare("UPDATE connect_org SET data_mode='authorized'").run();
  assert.equal(
    (await w.get(`teach/class?id=${classroomId}`, teacher)).data.error,
    "real-students-off",
  );
});

test("made-up and real students never share an organization", async () => {
  const { w, school } = await room();
  assert.equal(
    (await w.post("admin/authorize", { orgId: school.orgId, authorized: false }, school.owner)).data
      .error,
    "org-has-students",
  );
});

test("moving, archiving and deleting a student", async () => {
  const { w, cards, teacher, classroomId } = await room();
  const next = await w.class(teacher, "Next", "602");
  const session = await w.signin(cards[0]);
  const act = (action, extra = {}) =>
    w.post(
      "teach/student",
      { classroomId, learnerId: cards[0].learnerId, action, ...extra },
      teacher,
    );
  await w.ok(act("archive"));
  assert.equal((await w.get("learn/home", session)).status, 401);
  assert.equal((await w.post("pin/signin", cards[0])).status, 401);
  await w.ok(act("restore"));
  await w.signin(cards[0]);
  await w.ok(act("transfer", { toClassroomId: next }));
  assert.deepEqual(
    (await w.ok(w.get(`teach/class?id=${next}`, teacher))).students.map((s) => s.alias),
    ["Comet"],
  );
  assert.equal((await act("remove")).status, 404);
  assert.equal(
    (await w.post("teach/class", { classroomId: next, remove: true, confirm: "wrong" }, teacher))
      .data.error,
    "confirm-needed",
  );
  await w.ok(w.post("teach/class", { classroomId: next, remove: true, confirm: "Next" }, teacher));
  assert.equal(
    w.sqlite.prepare("SELECT COUNT(*) AS n FROM connect_learner WHERE alias='Comet'").get().n,
    0,
  );
});

test("retention deletes unused accounts and keeps current ones", async () => {
  const { w, school, cards } = await room();
  await w.signin(cards[0]);
  w.now += 401 * 86_400_000;
  w.sqlite
    .prepare("UPDATE connect_credential SET last_active_at=? WHERE learner_id=?")
    .run(w.now - 1000, cards[0].learnerId);
  const owner = (await w.google("teacher", "owner@gmail.com")).cookie;
  assert.equal((await w.ok(w.post("admin/sweep", {}, owner))).learners, 1);
  assert.deepEqual(
    w.sqlite
      .prepare("SELECT alias FROM connect_learner")
      .all()
      .map((r) => r.alias),
    ["Comet"],
  );
  assert.ok(school.orgId);
});

test("the audit record and the owner's page hold no names, answers, login names or PINs", async () => {
  const { w, school, cards, teacher, classroomId } = await room();
  await w.ok(w.post("teach/reset", { classroomId, learnerIds: [cards[0].learnerId] }, teacher));
  const text = JSON.stringify([
    w.sqlite.prepare("SELECT * FROM connect_audit").all(),
    await w.ok(w.get("admin/overview", school.owner)),
    await w.ok(w.get("admin/audit", school.owner)),
  ]);
  for (const word of ["Comet", "Maple", cards[0].loginId]) assert.ok(!text.includes(word), word);
});

test("cross-site posts and oversized bodies are refused", async () => {
  const { w, cards } = await room();
  assert.equal(
    (await w.post("pin/signin", cards[0], undefined, { Origin: "https://evil.test" })).status,
    403,
  );
  const a = await w.signin(cards[0]);
  assert.equal(
    (await w.post("learn/submit", { assignmentId: "x", response: "y".repeat(70_000) }, a)).data
      .error,
    "invalid-body",
  );
});

test("evidence says only what was recorded", () => {
  const now = Date.UTC(2026, 11, 16);
  const rows = evidenceFrom(
    "accessPracticeLab:v1:g3-5:Reading:B",
    JSON.stringify({
      complete: ["a1", "a3"],
      attempts: { a1: 2 },
      attemptHistory: { a1: [1, 2, 3] },
      results: {
        a1: { ok: true, score: 3, total: 4, date: "2026-12-10T10:00:00Z" },
        a2: { ok: false },
        a3: { words: 40, date: "2026-12-11" },
        "BAD ID": {},
      },
    }),
    { now },
  );
  assert.deepEqual(
    rows.map((r) => [r.activityId, r.attempts, r.correct, r.total, Boolean(r.completedAt)]),
    [
      ["lab:3-5:Reading:B:a1", 3, 3, 4, true],
      ["lab:3-5:Reading:B:a2", 1, 0, 1, false],
      ["lab:3-5:Reading:B:a3", 1, null, null, true],
    ],
  );
  assert.deepEqual(evidenceFrom("accessPracticeLab:v1:games", "{}"), []);
  assert.deepEqual(evidenceFrom("lp:done:no-such-set", '{"at":1}', { setDomain: () => "" }), []);
  assert.deepEqual(
    responsesFrom("lab:6-8:Writing:A:w1", [
      {
        key: "accessPracticeLab:v1:Writing:A",
        value: JSON.stringify({ drafts: { w1: "Mine", w2: "Other" } }),
      },
    ]),
    [{ kind: "writing", text: "Mine" }],
  );
});

test("activity ids: unknown ones are refused, and no id can choose an outside address", () => {
  assert.equal(
    resolveActivity("lab:3-5:Reading:A:r1", "Title").href,
    "/access-practice-lab/Reading/A/r1?grades=3-5",
  );
  for (const bad of [
    "lab:9:Reading:A:x",
    "lab:3-5:Reading:A:../x",
    "https://evil.test",
    "__proto__",
    "constructor",
    "",
    null,
    {},
  ])
    assert.equal(resolveActivity(bad), null, String(bad));
});

test("review fixes: family routes wait for the real-students switch even when family sign-in is on", async () => {
  const w = world({ CONNECT_REAL_STUDENTS: undefined, CONNECT_FAMILY: "1" });
  const family = (await w.google("family", "guardian@gmail.com")).cookie;
  for (const [path, body] of [
    ["family/children", { alias: "Juno", gradeBand: "3-5", consent: "2026-12-16" }],
    ["family/link", { code: "x" }],
    ["family/join", {}],
  ])
    assert.equal((await w.post(path, body, family)).data.error, "family-off", path);
  assert.equal(w.sqlite.prepare("SELECT COUNT(*) AS n FROM connect_learner").get().n, 0);
});

test("review fixes: a linked guardian sees the class's work, never the whole account, and loses it when archived", async () => {
  const { w, cards, teacher, classroomId } = await room();
  const learnerId = cards[0].learnerId;
  const student = await w.signin(cards[0]);
  await w.ok(w.post("sync", { items: [item(TEXT, { text: "Private draft" })] }, student));
  const { code } = await w.ok(
    w.post("teach/guardian", { classroomId, learnerId, email: "guardian@gmail.com" }, teacher),
  );
  const family = (await w.google("family", "guardian@gmail.com")).cookie;
  await w.ok(w.post("family/link", { code }, family));
  await w.ok(w.post("teach/assign", { classroomIds: [classroomId], activityId: SET }, teacher));
  const home = await w.ok(w.get(`learn/home?learnerId=${learnerId}`, family));
  assert.deepEqual(home.work, []);
  const detail = await w.ok(
    w.get(`learn/assignment?learnerId=${learnerId}&assignmentId=${home.assignments[0].id}`, family),
  );
  assert.ok(!JSON.stringify(detail).includes("Private draft"));
  assert.equal((await w.get(`sync?since=0&learnerId=${learnerId}`, family)).status, 404);
  assert.equal(
    (await w.post("sync", { learnerId, items: [item(TEXT, { text: "x" }, 1)] }, family)).status,
    404,
  );
  assert.equal(
    (await w.post("learn/preferences", { learnerId, preferences: { lang: "es" } }, family)).status,
    404,
  );
  await w.ok(w.post("teach/student", { classroomId, learnerId, action: "archive" }, teacher));
  assert.equal((await w.get(`learn/home?learnerId=${learnerId}`, family)).status, 404);
});

test("review fixes: work from before joining a class stays out of that class's view after later saves", async () => {
  const { w, cards, teacher, classroomId } = await room();
  const key = "accessPracticeLab:v1:Reading:A";
  const student = await w.signin(cards[0]);
  const before = { complete: [], results: { "old-one": { ok: false, score: 1, total: 4 } } };
  await w.ok(w.post("sync", { items: [item(key, before)] }, student));
  w.now += 86_400_000;
  const later = await w.class(teacher, "Later", "602");
  w.sqlite
    .prepare("INSERT INTO connect_membership(classroom_id,learner_id,joined_at) VALUES (?,?,?)")
    .run(later, cards[0].learnerId, w.now);
  w.now += 60_000;
  const again = await w.signin(cards[0], { trusted: true });
  await w.ok(
    w.post(
      "sync",
      {
        items: [
          item(
            key,
            {
              ...before,
              results: { ...before.results, "new-one": { ok: true, score: 4, total: 4 } },
            },
            1,
          ),
        ],
      },
      again,
    ),
  );
  const seen = async (room) =>
    (
      await w.ok(
        w.get(`teach/student?classroomId=${room}&learnerId=${cards[0].learnerId}`, teacher),
      )
    ).evidence
      .map((e) => e.activityId.split(":").at(-1))
      .sort();
  assert.deepEqual(await seen(later), ["new-one"]);
  assert.deepEqual(await seen(classroomId), ["new-one", "old-one"]);
  const { students } = await w.ok(w.get(`teach/class?id=${later}`, teacher));
  assert.equal(students[0].loginId, null, "a second class never sees the login name");
});

test("review fixes: one seat takes one request, even when several arrive together", async () => {
  const { w, teacher, classroomId } = await room();
  const { code } = await w.ok(w.post("teach/code", { classroomId, seats: 1 }, teacher));
  const all = await Promise.all(
    ["Lark", "Wren", "Finch", "Robin"].map((alias) => w.post("join", { code, alias, pin: "7306" })),
  );
  assert.equal(all.filter((r) => r.status === 200).length, 1);
  assert.equal(w.sqlite.prepare("SELECT COUNT(*) AS n FROM connect_join_request").get().n, 1);
});

test("review fixes: an old archived class is kept while one of its students is still active elsewhere", async () => {
  const { w, cards, teacher, classroomId } = await room();
  const next = await w.class(teacher, "Next", "602");
  for (const c of cards)
    w.sqlite
      .prepare("INSERT INTO connect_membership(classroom_id,learner_id,joined_at) VALUES (?,?,?)")
      .run(next, c.learnerId, w.now);
  await w.ok(w.post("teach/class", { classroomId, archived: true }, teacher));
  w.now += 380 * 86_400_000;
  w.sqlite.prepare("UPDATE connect_credential SET last_active_at=?").run(w.now - 86_400_000);
  const owner = (await w.google("teacher", "owner@gmail.com")).cookie;
  assert.deepEqual(await w.ok(w.post("admin/sweep", {}, owner)), {
    ok: true,
    learners: 0,
    classes: 0,
  });
  assert.equal(w.sqlite.prepare("SELECT COUNT(*) AS n FROM connect_learner").get().n, 2);
});

test("review fixes: sizes are measured in bytes, and deleting an item drops the copy a merge kept", async () => {
  const { w, cards } = await room();
  const a = await w.signin(cards[0]);
  assert.equal(
    (
      await w.post(
        "sync",
        { items: [{ ...item(TEXT, {}), value: "\u{1F600}".repeat(149_000) }] },
        a,
      )
    ).status,
    200,
  );
  assert.equal(
    (await w.post("sync", { items: [{ ...item(DONE, {}), value: "\u20AC".repeat(250_000) }] }, a))
      .data.error,
    "invalid-work",
  );
  await w.ok(w.post("sync", { items: [{ ...item(TEXT, { text: "b" }, 1), merged: true }] }, a));
  await w.ok(w.post("sync", { items: [{ ...item(TEXT, {}, 2), value: null }] }, a));
  assert.deepEqual(
    { ...w.sqlite.prepare("SELECT value,previous FROM connect_work WHERE item_key=?").get(TEXT) },
    { value: null, previous: null },
  );
});
