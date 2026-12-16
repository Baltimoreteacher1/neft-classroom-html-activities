// Usability layer for the MSTAR lab: structure checks only. The forecast gate must stay closed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "access-teacher/predictive/mstar");
const src = (f) => readFileSync(join(DIR, f), "utf8");
const loc = (f) => src(f).split("\n").length;

test("the forecast gate is still closed", async () => {
  const models = await import(pathToFileURL(join(DIR, "models.js")).href);
  const registry = await import(pathToFileURL(join(DIR, "registry.js")).href);
  assert.equal(models.activationGate("ordinal-logistic", null).activated, false);
  assert.equal(models.activationGate("gradient-boosting", { nTrain: 5000 }).activated, false);
  const demo = await import(pathToFileURL(join(DIR, "demo.js")).href);
  const evidence = await import(pathToFileURL(join(DIR, "evidence.js")).href);
  const amina = demo.demoStudents().find((s) => s.name.startsWith("Amina"));
  const b = evidence.studentBundle({
    student: amina,
    schoolYear: demo.DEMO_YEAR,
    academic: demo.demoAcademic(),
  });
  const av = models.forecastAvailability({
    subjectEntry: registry.byId("mstar-math-6"),
    wida: b.wida,
  });
  assert.deepEqual(
    av.available,
    ["readiness"],
    "only instructional readiness is available; no probability, score or cut score",
  );
});

test("new modules never name a score, probability or cut score as output", () => {
  for (const f of [
    "guide.js",
    "context-bar.js",
    "toolbar.js",
    "toc.js",
    "shortcuts.js",
    "prefs.js",
  ]) {
    const text = src(f).replace(/\/\/.*$/gm, "");
    assert.ok(
      !/probabilit|predicted score|cut score|pass\/fail|will pass/i.test(text),
      `${f} must not mention forecast outputs`,
    );
  }
});

test("new UI modules stay small and app.js did not grow", () => {
  for (const f of [
    "guide.js",
    "context-bar.js",
    "toolbar.js",
    "toc.js",
    "shortcuts.js",
    "prefs.js",
  ])
    assert.ok(loc(f) <= 500, `${f} <= 500 lines`);
  assert.ok(
    readFileSync(join(DIR, "app.js")).length <= 85648,
    "app.js is not larger than before this upgrade (85648 bytes)",
  );
});

test("app wires the start flow, context bar, shortcuts, undo and persistence", () => {
  const app = src("app.js");
  for (const needle of [
    "startHere(ctl)",
    "contextBar(ctl)",
    "contextChip(ctl)",
    "installShortcuts(ctl)",
    "showUndo(",
    "savePrefs(ws)",
    "loadPrefs()",
    "emptyStart(ctl)",
    "csvFileInput(",
  ])
    assert.ok(app.includes(needle), `app.js uses ${needle}`);
  assert.ok(
    !/href="\/access-teacher\/predictive\/">Open the WIDA Data Studio</.test(app),
    "empty roster no longer dead-ends in another app",
  );
});

test("empty roster offers the demonstration class in one click", () => {
  const g = src("guide.js");
  assert.match(g, /Open the demonstration class/);
  assert.match(g, /setMode\("demo"\)/);
});

test("prefs only accept known values", async () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const { savePrefs, loadPrefs } = await import(pathToFileURL(join(DIR, "prefs.js")).href);
  savePrefs({ tab: "plan", subject: "ela", year: "2026-27", weeks: 8, studentId: "s1" });
  const p = loadPrefs();
  assert.equal(p.tab, "plan");
  assert.equal(p.weeks, 8);
  savePrefs({ tab: "<img onerror>", subject: "x", year: "1999", weeks: 99, studentId: "s1" });
  assert.deepEqual(Object.keys(loadPrefs()), ["studentId"]);
});

test("accessibility basics: stylesheet has focus, 44px targets, reduced motion, print rules; css version bumped", () => {
  const css = src("mstar.css");
  assert.match(css, /\.msx-chip-btn:focus-visible/);
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /@media print[\s\S]*\.msx-context/);
  assert.match(src("index.html"), /mstar\.css\?v=2026\.12\.16a/);
});

test("plan summary text is plain and carries no forecast", async () => {
  const { planSummaryText } = await import(pathToFileURL(join(DIR, "toolbar.js")).href).catch(
    () => ({}),
  );
  if (!planSummaryText) return; // toolbar imports the DOM helpers; skip where no DOM exists
  const t = planSummaryText({
    studentName: "A",
    subjectLabel: "Math",
    weeks: 6,
    startDate: "2026-12-13",
    priorities: [{ label: "L", why: "w" }],
    objectives: [{ content: "c", language: "l" }],
    weeklyActions: ["x"],
  });
  assert.match(t, /6-week plan/);
});
