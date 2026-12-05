// "Copy student link" and "Assign to class": the pure rules (access-practice-lab/src/class/share-link.js), the finder
// card markup that offers them, and that the Hub wires the same module. Bad input must be refused, not copied or queued.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  assignableId,
  assignHubUrl,
  assignMessage,
  PENDING_ASSIGN_KEY,
  QUEUE_MAX,
  queueAssignment,
  readQueue,
  shareText,
  studentLink,
} from "../access-practice-lab/src/class/share-link.js";
import { resultCard } from "../access-practice-lab/src/finder/card.js";
import { makeI18n } from "../access-practice-lab/src/i18n.js";
import { toHtml } from "../access-practice-lab/src/util.js";

const ORIGIN = "https://thelanguagepage.com";
const memory = (seed = {}) => {
  const data = { ...seed };
  return {
    data,
    get: (k) => (k in data ? data[k] : null),
    set: (k, v) => {
      data[k] = String(v);
    },
  };
};

test("studentLink: same-site paths become absolute links", () => {
  assert.equal(
    studentLink("/access-practice-lab/Reading/A/find-the-seed?grades=3-5", ORIGIN),
    `${ORIGIN}/access-practice-lab/Reading/A/find-the-seed?grades=3-5`,
  );
  assert.equal(studentLink(" /practice/ ", ORIGIN), `${ORIGIN}/practice/`);
  assert.equal(studentLink(`${ORIGIN}/language-studio/`, ORIGIN), `${ORIGIN}/language-studio/`);
});

test("studentLink: refuses other sites, scripts, teacher surfaces and junk", () => {
  const bad = [
    "https://evil.example/x",
    "//evil.example/x",
    "javascript:alert(1)",
    "data:text/html,<p>x</p>",
    "mailto:a@b.c",
    "https://user:pw@thelanguagepage.com/x",
    "/access-teacher/",
    "/access-teacher/#accAssign",
    "/api/class",
    "/bcpss-teachers/",
    "/access-practice-lab/teacher-experience/abc",
    "",
    "   ",
    "/ok\nnewline",
    "/".padEnd(2001, "a"),
    null,
    undefined,
    42,
    {},
  ];
  for (const href of bad) assert.equal(studentLink(href, ORIGIN), null, String(href));
  assert.equal(studentLink("/x", undefined), null);
});

test("assignableId: only real lab activities, never worksheets or other documents", () => {
  assert.equal(assignableId({ id: "act:3-5:find-the-seed" }), "find-the-seed");
  assert.equal(
    assignableId({ id: "act:6-8:r-main-idea-1", meta: { type: "practice" } }),
    "r-main-idea-1",
  );
  for (const doc of [
    { id: "act:6-8:x", meta: { type: "worksheet" } },
    { id: "dest:search" },
    { id: "print:3-5:Reading:A" },
    { id: "act:6-8:Bad Id" },
    { id: "act:6-8:" },
    { id: "act:6-8:" + "a".repeat(41) },
    {},
    null,
  ])
    assert.equal(assignableId(doc), null, JSON.stringify(doc));
});

test("queueAssignment: validates, dedupes, caps, and never throws on corrupt storage", () => {
  const s = memory();
  assert.deepEqual(queueAssignment("a1", s), { ok: true, ids: ["a1"], added: true });
  assert.deepEqual(queueAssignment("a1", s), { ok: true, ids: ["a1"], added: false });
  assert.deepEqual(queueAssignment("b2", s).ids, ["a1", "b2"]);
  for (const bad of ["", "Bad Id", "../x", "x".repeat(41), null, undefined, 7, "<img>"]) {
    const r = queueAssignment(bad, s);
    assert.equal(r.ok, false, String(bad));
    assert.equal(r.reason, "bad-id");
  }
  assert.deepEqual(JSON.parse(s.data[PENDING_ASSIGN_KEY]), ["a1", "b2"], "bad ids wrote nothing");
  const corrupt = memory({ [PENDING_ASSIGN_KEY]: "{not json" });
  assert.deepEqual(readQueue(corrupt), []);
  assert.equal(queueAssignment("ok", corrupt).ok, true);
  const mixed = memory({
    [PENDING_ASSIGN_KEY]: JSON.stringify(["good", 5, "Bad Id", "good", { a: 1 }]),
  });
  assert.deepEqual(readQueue(mixed), ["good"]);
  const full = memory({
    [PENDING_ASSIGN_KEY]: JSON.stringify(Array.from({ length: QUEUE_MAX }, (_, i) => `a${i}`)),
  });
  assert.equal(queueAssignment("extra", full).reason, "full");
  const broken = {
    get: () => "[]",
    set: () => {
      throw new Error("quota");
    },
  };
  assert.equal(queueAssignment("x1", broken).reason, "storage");
});

test("the Hub link carries the queue and nothing else", () => {
  assert.equal(assignHubUrl(["a1", "b2"]), "/access-teacher/?assignIds=a1%2Cb2#accAssign");
});

test("messages exist in English and Spanish for every outcome", () => {
  for (const key of [
    "copyStudent",
    "copied",
    "copyFailed",
    "noLink",
    "assign",
    "queued",
    "already",
    "full",
    "failed",
  ]) {
    const en = shareText(key, "en");
    const es = shareText(key, "es");
    assert.ok(en && es && en !== es, key);
  }
  assert.equal(assignMessage({ ok: true, added: true }, "es"), shareText("queued", "es"));
  assert.equal(assignMessage({ ok: true, added: false }, "en"), shareText("already", "en"));
  assert.equal(assignMessage({ ok: false, reason: "full" }, "en"), shareText("full", "en"));
  assert.equal(assignMessage({ ok: false, reason: "bad-id" }, "en"), shareText("failed", "en"));
});

const cardFor = (doc, share, mode = "en") => {
  const I = makeI18n(mode, "en");
  return toHtml(resultCard(I, { doc }, 0, "3-5", [], new Set(), share));
};
const activity = {
  id: "act:3-5:find-the-seed",
  title: "Find the Seed",
  kind: "practice",
  path: "Reading/A/find-the-seed",
  for: ["student", "teacher"],
  rk: "practice",
  meta: { domain: "Reading", level: "A", type: "practice" },
};

test("finder card: student-facing activity offers Copy student link; a teacher also gets Assign to class", () => {
  const student = cardFor(activity, { origin: ORIGIN, teacher: false, enabled: true });
  assert.match(student, /data-fx-student/);
  assert.match(student, /Copy student link/);
  assert.doesNotMatch(student, /data-fx-assign=/);
  const teacher = cardFor(activity, { origin: ORIGIN, teacher: true, enabled: true });
  assert.match(teacher, /data-fx-assign="act:3-5:find-the-seed"/);
  assert.match(teacher, /Assign to class/);
});

test("finder card: Spanish labels", () => {
  const html = cardFor(activity, { origin: ORIGIN, teacher: true, enabled: true }, "es");
  assert.match(html, /Copiar enlace para estudiantes/);
  assert.match(html, /Asignar a la clase/);
});

test("finder card: teacher-facing, non-activity and switched-off cases keep plain Copy link and no Assign", () => {
  const teacherOnly = { ...activity, for: ["teacher"] };
  const t = cardFor(teacherOnly, { origin: ORIGIN, teacher: true, enabled: true });
  assert.doesNotMatch(t, /data-fx-student/);
  assert.match(t, /Copy link/);
  const page = {
    id: "dest:games",
    title: "Games",
    kind: "page",
    href: "/access-practice-lab/games",
    for: ["student"],
    rk: "page",
  };
  const p = cardFor(page, { origin: ORIGIN, teacher: true, enabled: true });
  assert.match(p, /data-fx-student/);
  assert.doesNotMatch(p, /data-fx-assign=/, "a page is not an assignable activity");
  const off = cardFor(activity, { origin: ORIGIN, teacher: true, enabled: false });
  assert.doesNotMatch(off, /data-fx-student|data-fx-assign=/);
  const hubLink = { ...page, href: "/access-teacher/#accAssign" };
  const h = cardFor(hubLink, { origin: ORIGIN, teacher: true, enabled: true });
  assert.doesNotMatch(
    h,
    /data-fx-student/,
    "a teacher-only URL is never offered as a student link",
  );
});

test("the Hub and the finder use the shared module, behind the flag", () => {
  const hub = readFileSync(new URL("../access-teacher/teacher.js", import.meta.url), "utf8");
  assert.match(hub, /class\/share-link\.js/);
  assert.match(hub, /share_assign_links/);
  assert.match(hub, /data-copy-student/);
  assert.match(hub, /data-assign-id/);
  const search = readFileSync(
    new URL("../access-practice-lab/src/views/search.js", import.meta.url),
    "utf8",
  );
  assert.match(search, /share_assign_links/);
  assert.match(search, /studentLink\(href, location\.origin\)/);
});
