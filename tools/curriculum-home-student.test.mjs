// The student hub's quick actions link to three pages per lesson. Every lesson in
// the pacing plan must have all three, or a "Get ready" tap would 404.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";

const window = {};
new Function("window", readFileSync(`${REPO_ROOT}/assets/pacing-days.generated.js`, "utf8"))(
  window,
);
const plan = window.__NT_PACING_CALENDAR;
const bases = new Set(plan.days.filter((d) => d[3]).map((d) => d[3].replace(/-catchup$/, "")));
assert.ok(bases.size > 50, "pacing plan lists lessons");

// The hub loads both calendars; neither may overwrite the other, or readers of the dated rows get the
// object-shaped plan instead.
const both = {};
for (const file of ["assets/pacing-unit-dates.generated.js", "assets/pacing-days.generated.js"])
  new Function("window", readFileSync(`${REPO_ROOT}/${file}`, "utf8"))(both);
assert.ok(Array.isArray(both.__NT_PACING_DAYS), "the dated rows survive the hub's calendar");

const pages = ["readiness/index.html", "worksheet.html", "student-help/index.html"];
for (const base of bases)
  for (const page of pages)
    assert.ok(existsSync(`${REPO_ROOT}/lessons/${base}/${page}`), `lessons/${base}/${page} exists`);

const source = readFileSync(`${REPO_ROOT}/assets/curriculum-home.js`, "utf8");
for (const route of ["/readiness/", "/worksheet.html", "/student-help/"])
  assert.ok(source.includes(route), `curriculum-home.js links ${route}`);
assert.ok(source.includes("/^\\/(?!\\/)/"), "resume card only links same-site paths");
// Lesson finder: markup ships hidden (no script = no dead search box) and every
// lesson in the plan has a bilingual title for it to match.
const hub = readFileSync(`${REPO_ROOT}/curriculum/index.html`, "utf8");
assert.match(hub, /<div class="hub-find" data-hub-find hidden>/, "finder ships hidden");
assert.match(
  hub,
  /<label class="hub-find__label" for="hub-find-input"/,
  "finder input is labelled",
);
for (const base of bases) {
  const [title, titleEs] = plan.lessons[base] || [];
  assert.ok(title && titleEs, `lesson ${base} has English and Spanish titles for the finder`);
}
// Vocabulary search reads the launch manifest: every lesson needs a vocabulary array.
const manifest = JSON.parse(
  readFileSync(`${REPO_ROOT}/data/curriculum-launch-manifest.json`, "utf8"),
);
for (const base of bases) {
  const entry = manifest.lessons.find((l) => l.id === base);
  assert.ok(
    entry && Array.isArray(entry.vocabulary),
    `lesson ${base} has vocabulary for the finder`,
  );
}
// Teacher home → Teach today links seven pages per lesson; every lesson in the
// plan must have them, and the panel must stay out of the student and family views.
const teachPages = [
  "index.html",
  "slides.html",
  "teacher-notes/index.html",
  "worksheet.html",
  "homework.html",
  "family/index.html",
];
for (const base of bases) {
  for (const page of teachPages)
    assert.ok(existsSync(`${REPO_ROOT}/lessons/${base}/${page}`), `lessons/${base}/${page} exists`);
  assert.ok(
    existsSync(`${REPO_ROOT}/lessons/${base}-group1/index.html`),
    `lessons/${base}-group1 exists`,
  );
}
for (const route of [
  "/slides.html",
  "/teacher-notes/",
  "-group1/",
  "/homework.html",
  "student-launch/?lesson=",
])
  assert.ok(source.includes(route), `curriculum-home.js links ${route}`);
assert.match(
  hub,
  /<section id="hub-home-organize" class="hub-home-organize hub-teacher-only"/,
  "Teacher home is teacher-only",
);
const teachBlock = hub.slice(
  hub.indexOf("<div data-hub-teach>"),
  hub.indexOf("</details>", hub.indexOf("<div data-hub-teach>")),
);
assert.ok(teachBlock.length > 20, "Teach today fallback markup present");
assert.doesNotMatch(teachBlock, /\/lessons\/\d/, "Teach today names no hard-coded lesson");
console.log(`curriculum-home-student: ${bases.size} lessons x ${pages.length} pages ok`);
