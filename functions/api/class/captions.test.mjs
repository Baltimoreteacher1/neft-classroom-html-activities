/* Tests for /api/class/captions/*: auth, validation, dedupe, ephemerality, logging and the migration. */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { mock } from "node:test";
import { fileURLToPath } from "node:url";
import { CAPTION_LIMITS } from "../../../shared/live-captions/contract.js";
import { d1, freshDb } from "../../../tools/privacy-d1-fake.mjs";
import { CAPTION_SCHEMA } from "../../_lib/class-platform/caption-schema.js";
import { setLogSink } from "../../_lib/security/log.js";
import { onRequest } from "./[[path]].js";

const KEY = "teacher-secret-for-tests";
let ip = 0;
let clock = Date.now();
mock.method(Date, "now", () => clock);
setLogSink(() => {});

const makeEnv = () => {
  const sqlite = freshDb();
  return { DB: d1(sqlite), TEACHER_KEY: KEY, sqlite };
};

async function call(env, path, { method = "GET", body, headers = {} } = {}) {
  const res = await onRequest({
    request: new Request(`https://example.test/api/class/${path}`, {
      method,
      headers: {
        "cf-connecting-ip": `10.1.${Math.floor(++ip / 250)}.${ip % 250}`,
        ...(body ? { "content-type": "application/json" } : {}),
        ...headers,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    }),
    env,
    params: { path: path.split("?")[0].split("/").filter(Boolean) },
  });
  return { status: res.status, data: await res.json() };
}

async function makeClass(env, aliases = ["Mina"]) {
  const created = await call(env, "create", {
    method: "POST",
    headers: { "x-teacher-key": KEY },
    body: { app: "language", title: "Period 2" },
  });
  const { code, teacherPasscode } = created.data;
  const students = [];
  for (const alias of aliases) {
    const j = await call(env, "join", { method: "POST", body: { code, alias } });
    students.push({ header: `${j.data.studentId}.${j.data.studentKey}`, id: j.data.studentId });
  }
  return { code, T: { "x-class-teacher": teacherPasscode }, S: { "x-class-student": students[0].header }, students };
}

const seg = (n, text = "Open your notebook.") => ({ segId: `seg-${String(n).padStart(4, "0")}`, text });

test("migration 0026_caption_room.sql matches CAPTION_SCHEMA", () => {
  const sql = readFileSync(
    fileURLToPath(new URL("../../../migrations/0026_caption_room.sql", import.meta.url)),
    "utf8",
  )
    .replace(/--.*$/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  assert.equal(sql, `${CAPTION_SCHEMA.map((s) => s.replace(/\s+/g, " ").trim()).join("; ")};`);
});

test("503 offline-safe when the D1 binding is missing", async () => {
  const res = await call({}, "captions/poll?code=ABCDEF", { headers: { "x-class-teacher": "X" } });
  assert.equal(res.status, 503);
  assert.equal(res.data.error, "backend-not-configured");
});

test("auth: teacher writes need the class passcode; student writes need the student key; polls need either", async () => {
  const env = makeEnv();
  const c = await makeClass(env);
  const open = (headers) => call(env, "captions/open", { method: "POST", headers, body: { code: c.code } });
  assert.equal((await open({})).status, 401);
  assert.equal((await open(c.S)).status, 401);
  assert.equal((await open({ "x-class-teacher": "WRONGPASS" })).status, 401);
  assert.equal((await open(c.T)).status, 200);
  const send = (headers, body) => call(env, "captions/segment", { method: "POST", headers, body: { code: c.code, ...body } });
  assert.equal((await send({}, seg(1))).status, 401);
  assert.equal((await send(c.S, seg(1))).status, 401, "a student cannot write a caption");
  assert.equal((await send(c.T, seg(1))).status, 200);
  const reply = (headers) =>
    call(env, "captions/reply", { method: "POST", headers, body: { code: c.code, segId: "reply-0001", text: "I am ready." } });
  assert.equal((await reply(c.T)).status, 401, "a teacher key is not a student");
  assert.equal((await reply({})).status, 401);
  assert.equal((await reply(c.S)).status, 200);
  assert.equal((await call(env, `captions/poll?code=${c.code}&since=0`)).status, 401);
  assert.equal((await call(env, `captions/poll?code=${c.code}&since=0`, { headers: { "x-class-student": "sdeadbeef00.ZZZZZZZZ" } })).status, 401);
  assert.equal((await call(env, `captions/poll?code=${c.code}&since=0`, { headers: c.S })).status, 200);
  const other = await makeClass(env);
  assert.equal(
    (await call(env, `captions/poll?code=${other.code}&since=0`, { headers: c.S })).status,
    401,
    "a student of one class cannot read another class's captions",
  );
});

test("segments flow to students in order with since=seq; a retry never duplicates", async () => {
  const env = makeEnv();
  const c = await makeClass(env);
  await call(env, "captions/open", { method: "POST", headers: c.T, body: { code: c.code } });
  const post = (s) => call(env, "captions/segment", { method: "POST", headers: c.T, body: { code: c.code, ...s } });
  const a = await post(seg(1, "First line."));
  const b = await post(seg(2, "Second line."));
  assert.deepEqual([a.data.seq, b.data.seq, a.data.dup], [1, 2, false]);
  const again = await post(seg(1, "First line."));
  assert.deepEqual([again.data.seq, again.data.dup], [1, true], "same segId answers with the first seq");
  const poll = (since, headers = c.S) => call(env, `captions/poll?code=${c.code}&since=${since}&v=1`, { headers });
  const all = await poll(0);
  assert.deepEqual(all.data.segments.map((s) => s.text), ["First line.", "Second line."]);
  assert.deepEqual((await poll(1)).data.segments.map((s) => s.seq), [2]);
  assert.deepEqual((await poll(2)).data.segments, []);
  assert.equal(all.data.room.seq, 2);
  assert.equal(all.data.room.glossary, undefined, "glossary is sent only when the client's version is stale");
  assert.ok(Array.isArray((await poll(0, c.S).then(() => call(env, `captions/poll?code=${c.code}&since=0&v=0`, { headers: c.S }))).data.room.glossary));
});

test("bad inputs are rejected", async () => {
  const env = makeEnv();
  const c = await makeClass(env);
  await call(env, "captions/open", { method: "POST", headers: c.T, body: { code: c.code } });
  const post = (b) => call(env, "captions/segment", { method: "POST", headers: c.T, body: { code: c.code, ...b } });
  assert.equal((await post({ text: "no id" })).data.error, "invalid-seg-id");
  assert.equal((await post({ segId: "BAD ID!", text: "x" })).data.error, "invalid-seg-id");
  assert.equal((await post({ segId: "seg-0001", text: "" })).data.error, "empty-text");
  assert.equal((await post({ segId: "seg-0001", text: "x".repeat(CAPTION_LIMITS.maxTextChars + 1) })).data.error, "text-too-long");
  assert.equal((await post({ segId: "seg-0001", text: "ok", source: "cloud" })).data.error, "invalid-source");
  assert.equal((await post({ segId: "seg-0001", text: "ok", conf: 3 })).data.error, "invalid-confidence");
  assert.equal((await post({ segId: "seg-0001", text: "ok", flags: ["bogus"] })).data.error, "invalid-flags");
  const bad = await call(env, "captions/open", { method: "POST", headers: c.T, body: { code: "ZZZZZZ" } });
  assert.equal(bad.status, 404);
  const glossary = await call(env, "captions/control", {
    method: "POST", headers: c.T, body: { code: c.code, glossary: Array.from({ length: 13 }, (_, i) => ({ term: `t${i}` })) },
  });
  assert.equal(glossary.data.error, "invalid-glossary");
  const status = await call(env, "captions/control", { method: "POST", headers: c.T, body: { code: c.code, status: "weird" } });
  assert.equal(status.data.error, "invalid-status");
  const r = (body) => call(env, "captions/reply", { method: "POST", headers: c.S, body: { code: c.code, segId: "reply-aaaa", ...body } });
  assert.equal((await r({ text: "email me at a@b.co" })).data.error, "reply-contact");
  assert.equal((await r({ text: "call 4105551234" })).data.error, "reply-contact");
  assert.equal((await r({ text: "ok", originalLang: "Spanish" })).data.error, "invalid-lang");
});

test("room must be open and live; pause blocks writes and is shown to students", async () => {
  const env = makeEnv();
  const c = await makeClass(env);
  const post = (s) => call(env, "captions/segment", { method: "POST", headers: c.T, body: { code: c.code, ...s } });
  assert.equal((await post(seg(1))).data.error, "room-not-open");
  const closed = await call(env, `captions/poll?code=${c.code}&since=0`, { headers: c.S });
  assert.deepEqual([closed.status, closed.data.open], [200, false]);
  await call(env, "captions/open", { method: "POST", headers: c.T, body: { code: c.code } });
  await call(env, "captions/control", { method: "POST", headers: c.T, body: { code: c.code, status: "paused" } });
  assert.equal((await post(seg(1))).data.error, "room-not-live");
  const paused = await call(env, `captions/poll?code=${c.code}&since=0&v=0`, { headers: c.S });
  assert.equal(paused.data.room.status, "paused");
});

test("EPHEMERAL: rows expire at the TTL, are never returned after it, and nothing is left in D1", async () => {
  const env = makeEnv();
  const c = await makeClass(env);
  await call(env, "captions/open", { method: "POST", headers: c.T, body: { code: c.code } });
  const post = (s) => call(env, "captions/segment", { method: "POST", headers: c.T, body: { code: c.code, ...s } });
  const t0 = clock;
  await post(seg(1, "Secret classroom words."));
  await call(env, "captions/reply", { method: "POST", headers: c.S, body: { code: c.code, segId: "reply-0001", text: "I understand." } });
  const count = () => env.sqlite.prepare("SELECT COUNT(*) n FROM class_platform_caption").get().n;
  assert.equal(count(), 2);
  assert.ok(CAPTION_LIMITS.ttlMs <= 120_000, "the brief caps the TTL at two minutes");
  clock = t0 + CAPTION_LIMITS.ttlMs - 1;
  assert.equal((await call(env, `captions/poll?code=${c.code}&since=0`, { headers: c.S })).data.segments.length, 1);
  clock = t0 + CAPTION_LIMITS.ttlMs;
  const late = await call(env, `captions/poll?code=${c.code}&since=0`, { headers: c.S });
  assert.deepEqual(late.data.segments, [], "never returned after expiry");
  assert.equal(count(), 0, "the read purged both rows");
  const teacherLate = await call(env, `captions/poll?code=${c.code}&since=0`, { headers: c.T });
  assert.deepEqual(teacherLate.data.segments, []);
  // A write purges other rows too (expired rows of any class).
  await post(seg(2, "Another."));
  clock += CAPTION_LIMITS.ttlMs + 1;
  const other = await makeClass(env);
  await call(env, "captions/open", { method: "POST", headers: other.T, body: { code: other.code } });
  assert.equal(count(), 0, "a write in another class purged the expired row");
  const text = JSON.stringify(env.sqlite.prepare("SELECT * FROM class_platform_caption").all());
  assert.ok(!text.includes("Secret classroom words"));
});

test("student replies reach the teacher with the alias and original; students never see replies; rate limit", async () => {
  const env = makeEnv();
  const c = await makeClass(env, ["Mina", "Luis"]);
  await call(env, "captions/open", { method: "POST", headers: c.T, body: { code: c.code } });
  const r = (header, n, body) =>
    call(env, "captions/reply", { method: "POST", headers: { "x-class-student": header }, body: { code: c.code, segId: `reply-${n}000`, ...body } });
  const ok = await r(c.students[0].header, 1, { text: "I need help.", original: "Necesito ayuda.", originalLang: "es", machine: true });
  assert.equal(ok.status, 200);
  assert.equal((await r(c.students[0].header, 2, { text: "Again." })).data.error, "reply-too-soon");
  assert.equal((await r(c.students[1].header, 3, { text: "Hello." })).status, 200);
  const teacher = await call(env, `captions/poll?code=${c.code}&since=0`, { headers: c.T });
  const first = teacher.data.segments[0];
  assert.deepEqual([first.kind, first.alias, first.text, first.original, first.originalLang, first.machine], ["reply", "Mina", "I need help.", "Necesito ayuda.", "es", true]);
  const student = await call(env, `captions/poll?code=${c.code}&since=0`, { headers: { "x-class-student": c.students[1].header } });
  assert.deepEqual(student.data.segments, [], "a student poll never contains replies");
  clock += CAPTION_LIMITS.replyGapMs;
  assert.equal((await r(c.students[0].header, 4, { text: "Now ok." })).status, 200);
});

test("close with clear / end drops readable rows; the room reopens with a fresh glossary", async () => {
  const env = makeEnv();
  const c = await makeClass(env);
  await call(env, "captions/open", { method: "POST", headers: c.T, body: { code: c.code, glossary: [{ term: "ratio", def: "a comparison", translations: { es: "razón" } }] } });
  await call(env, "captions/segment", { method: "POST", headers: c.T, body: { code: c.code, ...seg(1) } });
  const ended = await call(env, "captions/control", { method: "POST", headers: c.T, body: { code: c.code, status: "ended" } });
  assert.equal(ended.data.room.status, "ended");
  assert.equal(env.sqlite.prepare("SELECT COUNT(*) n FROM class_platform_caption").get().n, 0);
  const re = await call(env, "captions/open", { method: "POST", headers: c.T, body: { code: c.code } });
  assert.equal(re.data.room.status, "live");
  assert.deepEqual(re.data.room.glossary, []);
});

test("request logs carry no caption text", async () => {
  const env = makeEnv();
  const c = await makeClass(env);
  const lines = [];
  setLogSink((l) => lines.push(l));
  try {
    await call(env, "captions/open", { method: "POST", headers: c.T, body: { code: c.code } });
    await call(env, "captions/segment", { method: "POST", headers: c.T, body: { code: c.code, ...seg(1, "Purple elephants dance quietly") } });
    await call(env, `captions/poll?code=${c.code}&since=0`, { headers: c.S });
  } finally {
    setLogSink(null);
  }
  assert.ok(lines.length >= 3);
  for (const l of lines) assert.ok(!/elephants|dance/.test(l), l);
});

test("deleting a class removes the caption room; removing a student removes their replies", async () => {
  const env = makeEnv();
  const c = await makeClass(env, ["Mina", "Luis"]);
  await call(env, "captions/open", { method: "POST", headers: c.T, body: { code: c.code } });
  await call(env, "captions/reply", { method: "POST", headers: { "x-class-student": c.students[0].header }, body: { code: c.code, segId: "reply-0001", text: "Hi" } });
  const rm = await call(env, "remove-student", { method: "POST", headers: c.T, body: { code: c.code, studentId: c.students[0].id } });
  assert.equal(rm.status, 200);
  assert.equal(env.sqlite.prepare("SELECT COUNT(*) n FROM class_platform_caption WHERE student_id = ?").get(c.students[0].id).n, 0);
  const del = await call(env, "delete", { method: "POST", headers: c.T, body: { code: c.code, confirm: c.code } });
  assert.equal(del.status, 200);
  assert.equal(env.sqlite.prepare("SELECT COUNT(*) n FROM class_platform_caption_room").get().n, 0);
});
