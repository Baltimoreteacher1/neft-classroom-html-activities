// Role starts (access-practice-lab/src/start/, access-teacher/workspace-start.js): the returning visitor's bar, opening an
// assignment from a code or a link, sample lesson runs, "Practice together today", and what each device reset erases.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";

const win = new JSDOM("<!doctype html><body></body>", { url: "https://thelanguagepage.com/" })
  .window;
for (const k of [
  "document",
  "localStorage",
  "sessionStorage",
  "location",
  "HTMLElement",
  "Element",
])
  Object.defineProperty(globalThis, k, { value: win[k], configurable: true, writable: true });

const lab = "../access-practice-lab/src";
const { toHtml } = await import(`${lab}/util.js`);
const { makeI18n } = await import(`${lab}/i18n.js`);
const A = await import(`${lab}/audience.js`);
const { roleReturnHTML } = await import(`${lab}/start/role-return.js`);
const { mountOpenAssignment, openAssignment } = await import(`${lab}/start/open-assignment.js`);
const R = await import(`${lab}/start/lesson-runs.js`);
const { STARTERS, pickTogether, togetherHTML } = await import(`${lab}/start/together.js`);
const { RESET_TEXT, deviceNoteHTML, eraseScope, matchesScope } = await import(
  `${lab}/start/device-reset.js`
);
const { GRADE_PICKS, pickLabel } = await import(`${lab}/grade-bands.js`);
const { frontSearchHref } = await import(`${lab}/finder/help.js`);
const { readState, relaxations, untaggedFor, writeState } = await import(`${lab}/finder/facets.js`);

const en = makeI18n("en");
const es = makeI18n("es", "es");
const page = (markup) => {
  const el = document.createElement("div");
  el.innerHTML = toHtml(markup);
  return el;
};

test("the returning bar names the saved role, opens that role's own page, and offers Switch and Forget", () => {
  const href = (record) =>
    page(roleReturnHTML(en, record)).querySelector("a")?.getAttribute("href");
  assert.equal(href({ audience: "teacher", role: "classroom" }), "/access-teacher/classroom/");
  assert.equal(href({ audience: "teacher", role: "esol" }), "/access-teacher/?role=esol");
  assert.equal(href({ audience: "teacher", role: "" }), "/access-teacher/");
  assert.equal(href({ audience: "student", role: "" }), "/access-practice-lab/students");
  assert.equal(href({ audience: "family", role: "" }), "/access-practice-lab/family-start");
  const bar = page(roleReturnHTML(es, { audience: "family", role: "" }));
  assert.match(bar.textContent, /Continuar como familia/);
  assert.ok(bar.querySelector("[data-role-switch]") && bar.querySelector("[data-role-forget]"));
  assert.equal(roleReturnHTML(en, { audience: "", role: "" }), "", "a first visit has no bar");
});

test("forgetting removes the role and nothing else", () => {
  localStorage.setItem("accessPracticeLab:v1:prefs", "{}");
  A.rememberTeacherRole("esol");
  A.forgetAudience();
  assert.equal(A.readAudience(), "");
  assert.equal(localStorage.getItem("accessPracticeLab:v1:prefs"), "{}");
});

test("every grade button's name contains what the button shows, in both languages", () => {
  for (const p of GRADE_PICKS)
    pickLabel(p).forEach((name, i) => assert.ok(name.includes(p.short[i]), `${p.id}: ${name}`));
  assert.deepEqual(pickLabel(GRADE_PICKS[2]), ["Grades 2–3", "2–3: 2.º a 3.º grado"]);
});

test("an assignment opens from a class code or a student link of this site, and from nothing else", () => {
  const at = "https://thelanguagepage.com";
  const lesson = `${at}/practice/lesson/#l=abc`;
  assert.deepEqual(openAssignment(" abc 234 ", at), {
    href: "/access-practice-lab/class?join=ABC234",
  });
  assert.deepEqual(openAssignment(lesson, at), { href: lesson });
  assert.deepEqual(openAssignment("www.thelanguagepage.com/practice/lesson/#l=abc", at), {
    href: lesson,
  });
  assert.deepEqual(openAssignment("/access-practice-lab/play?ids=a", at), {
    href: `${at}/access-practice-lab/play?ids=a`,
  });
  assert.deepEqual(openAssignment("", at), { error: "empty" });
  assert.deepEqual(openAssignment("hello", at), { error: "code" });
  assert.deepEqual(openAssignment("ABC2345", at), { error: "code" });
  for (const bad of [
    "https://example.com/x",
    "javascript:alert(1)//.",
    "//evil.example/x",
    `${at}/access-teacher/`,
    `${at}@evil.example/`,
  ])
    assert.deepEqual(openAssignment(bad, at), { error: "site" }, bad);
});

test("a wrong link shows an error tied to the box, and typing again clears it", async () => {
  const { assignedHTML } = await import(`${lab}/views/students-assigned.js`);
  const host = page(await assignedHTML(en, null));
  document.body.append(host);
  const went = [];
  mountOpenAssignment(host, en, (href) => went.push(href));
  const input = host.querySelector("#stuClassCode");
  const submit = () =>
    input.form.dispatchEvent(new win.Event("submit", { cancelable: true, bubbles: true }));
  input.value = "https://example.com/a";
  submit();
  const error = document.getElementById(input.getAttribute("aria-describedby"));
  assert.ok(!error.hidden && error.textContent.length > 10);
  assert.equal(input.getAttribute("aria-invalid"), "true");
  assert.equal(document.activeElement, input);
  input.dispatchEvent(new win.Event("input", { bubbles: true }));
  assert.ok(error.hidden && !input.hasAttribute("aria-invalid"));
  input.value = "ABC234";
  submit();
  assert.deepEqual(went, ["/access-practice-lab/class?join=ABC234"]);
  host.remove();
});

test("a sample lesson is offered to continue only when it was started and not finished, and only on its own site", () => {
  const run = (over) =>
    JSON.stringify({ id: "puddle", rev: 1, at: "guess", path: ["listen"], answers: {}, ...over });
  const open = (value, here = true) =>
    R.openSampleRun({ read: (k) => (k === "lp:lesson:puddle" ? value : null), here })?.id || null;
  assert.equal(open(run()), "puddle");
  assert.equal(open(run({ at: "end" })), null);
  assert.equal(open(run({ path: [], answers: {} })), null);
  assert.equal(open(run({ id: "other" })), null);
  assert.equal(open("{broken"), null);
  assert.equal(open(run(), false), null);
  assert.deepEqual(
    R.samplesFor("6-8", true).map((l) => l.id),
    ["same-taste"],
  );
  assert.equal(R.samplesFor("", true).length, 2);
  assert.equal(R.samplesFor("", false).length, 0);
});

test("Practice together: one unfinished, most supported, short activity, with a goal, minutes and a starter to say", () => {
  const row = (id, domain, level, minutes, type = "multipleChoice") => ({
    id,
    title: id,
    domain,
    level,
    minutes,
    type,
  });
  const rows = [
    row("w", "Writing", "A", 4),
    row("long", "Speaking", "A", 12),
    row("short", "Speaking", "A", 4),
    row("b", "Speaking", "B", 4),
  ];
  assert.equal(pickTogether(rows, () => false).id, "short");
  assert.equal(pickTogether(rows, (r) => r.domain === "Speaking" && r.level === "A").id, "w");
  assert.equal(
    pickTogether(rows, () => true),
    null,
  );
  const args = { pick: "2-3", band: "2-3", rows, guideHref: "/guides", isDone: () => false };
  const el = page(togetherHTML(es, args));
  assert.match(el.textContent, /Unos \d+ minutos/);
  assert.ok(el.querySelector("[data-say]") && el.querySelector("[data-say-es]"));
  assert.match(
    el.querySelector('[data-family-start="together"]').getAttribute("href"),
    /\/Speaking\/A\/short\?grades=2-3/,
  );
  assert.equal(togetherHTML(en, { ...args, pick: "" }), "", "nothing before the grade is chosen");
  assert.deepEqual(Object.keys(STARTERS).sort(), GRADE_PICKS.map((p) => p.id).sort());
});

test("each reset erases its own role's work and keeps the others'", async () => {
  const keys = {
    student: ["lp:lesson:puddle", "lp:done:x", "lp:writing:y"],
    family: [
      "lp:family-conference-notes-v1",
      "lp:family-conference-draft-v1",
      "lp:family-talk-note-v1-a",
    ],
    teacher: [
      "lp:workspace",
      "lp:strategies",
      "accessTeacher:v1:roster",
      "accessPracticeLab:v1:wida:teacher-ratings",
      "accessPracticeLab:v1:book-teacher",
      "accessPracticeLab:v1:teacher-controls",
      "accessPracticeLab:v1:language-studio:teacher-bridge",
    ],
    nobody: [
      "lp:a11y",
      "lp:lang",
      "lp:strategies-old",
      "accessPracticeLabClass:v1:teacher-classes",
    ],
  };
  for (const key of keys.student)
    assert.ok(
      matchesScope("student", key) && matchesScope("family", key) && !matchesScope("teacher", key),
      key,
    );
  for (const key of keys.family)
    assert.ok(!matchesScope("student", key) && matchesScope("family", key), key);
  for (const key of keys.teacher)
    assert.ok(matchesScope("teacher", key) && !matchesScope("family", key), key);
  for (const key of keys.nobody)
    for (const s of ["student", "family", "teacher"]) assert.ok(!matchesScope(s, key), key);

  const map = new Map(
    [...Object.values(keys).flat(), "accessPracticeLab:v1:prefs"].map((k) => [k, "1"]),
  );
  const store = {
    keys: () => [...map.keys()],
    get: (k) => map.get(k) ?? null,
    set: (k, v) => map.set(k, v),
    remove: (k) => map.delete(k),
  };
  const signOut = async () => {
    for (const k of [...map.keys()]) if (/^accessPracticeLab/.test(k)) map.delete(k);
  };
  await eraseScope("student", { store, signOut });
  assert.equal(map.has("accessPracticeLab:v1:prefs"), false);
  assert.equal(
    map.get("accessPracticeLabClass:v1:teacher-classes"),
    "1",
    "a teacher's class codes stay",
  );
  for (const k of [...keys.teacher, ...keys.family]) assert.ok(map.has(k), k);
  await eraseScope("teacher", {
    store,
    signOut: () => assert.fail("a teacher reset never clears student practice"),
  });
  for (const k of keys.teacher) assert.ok(!map.has(k), k);
  for (const k of keys.family) assert.ok(map.has(k), k);
  for (const [scope, text] of Object.entries(RESET_TEXT)) {
    assert.ok(
      text.gone.length >= 3 && text.gone.every((t) => t.length === 2) && text.stays.length === 2,
      scope,
    );
    assert.match(page(deviceNoteHTML(en, scope)).textContent, /Saved only on this device\./);
  }
});

test("teacher start cards read the saved workspace defensively", () => {
  const src = readFileSync(
    new URL("../access-teacher/workspace-start.js", import.meta.url),
    "utf8",
  );
  const scope = {};
  new Function("globalThis", "document", src)(scope, undefined);
  const { lastWork, pageLang, TEXT } = scope.TeacherStart;
  const ws = {
    lastPlan: "p1",
    plans: [
      { id: "p1", title: " Ratios \n week " },
      { id: "p2", title: "x" },
    ],
    lessons: [
      { id: "a", title: { en: "Old" }, updated: "2026-12-01" },
      { id: "b", title: { en: "New" }, updated: "2026-12-14" },
      { id: '"><img>', title: "bad" },
    ],
  };
  assert.deepEqual(lastWork(JSON.stringify(ws)), {
    plan: { id: "p1", title: "Ratios week" },
    lesson: { id: "b", title: "New" },
  });
  for (const raw of [
    null,
    "",
    "{",
    "[]",
    "3",
    JSON.stringify({ plans: 4, lessons: {} }),
    '{"lastPlan":"p9","plans":[null]}',
  ])
    assert.deepEqual(lastWork(raw), { plan: null, lesson: null }, String(raw));
  assert.equal(
    pageLang("?lang=en", '{"lang":"es"}'),
    "en",
    "the address wins over the saved language",
  );
  assert.equal(pageLang("", '{"lang":"es"}'), "es");
  assert.equal(pageLang("", "{"), "en");
  for (const [k, v] of Object.entries(TEXT)) assert.ok(v.length === 2 && v.every(Boolean), k);
  assert.doesNotMatch(src, /innerHTML/);
});

test("finder: the interface language is never read as a filter, and no result says which filter to relax", () => {
  assert.equal(readState(new URLSearchParams("lang=en"), "3-5").lang, "");
  assert.equal(
    readState(new URLSearchParams("lang=bilingual"), "3-5").lang,
    "bilingual",
    "an old link keeps working",
  );
  assert.equal(
    writeState(
      readState(new URLSearchParams("lang=es&rl=en"), "3-5"),
      new URLSearchParams("lang=es&rl=en"),
    ).toString(),
    "lang=es&rl=en&grades=3-5",
  );
  const docs = [
    { id: "a", bands: ["3-5"], skill: "Reading", rk: "practice", minutes: 4 },
    { id: "b", bands: ["3-5"], skill: "Reading", rk: "practice" },
    { id: "c", bands: ["6-8"], skill: "Reading", rk: "practice", minutes: 30 },
  ];
  const state = { ...readState(new URLSearchParams("skill=Reading&time=long"), "3-5") };
  assert.deepEqual(
    untaggedFor(docs, state).map((x) => [x.doc.id, x.missing]),
    [["b", ["time"]]],
  );
  assert.deepEqual(relaxations(docs, state), [
    { facet: "time", count: 2 },
    { facet: "band", count: 1 },
  ]);
  assert.equal(
    frontSearchHref({ ...state, q: "main idea" }, "es"),
    "/search/?q=main+idea&grades=grades-4-5&skill=reading&lang=es",
  );
});
