#!/usr/bin/env node
/**
 * Phase 1 contract for the ACCESS enterprise layer: one token set, one route registry, one disclaimer,
 * no unrelated EduWonderLab apps loaded into ACCESS pages. Pure file checks plus WCAG contrast arithmetic.
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { CHROME } from "../access-practice-lab/src/acc/copy.js";
import { ACC_ROUTES, trail } from "../access-practice-lab/src/acc/routes.js";
import { crumbsHTML, ecoBarHTML, footerHTML } from "../access-practice-lab/src/acc/shell.js";
import { isTeacherSurface } from "../functions/_lib/teacher-surface.js";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

const read = (p) => readFileSync(join(REPO_ROOT, p), "utf8");
const CSS = read("access-practice-lab/acc.css");
const token = (name) => CSS.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1].toLowerCase();

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test("the core --acc-* palette is exactly the published contract", () => {
  const contract = {
    "acc-slate": "#0f172a",
    "acc-canvas": "#f8fafc",
    "acc-border": "#cbd5e1",
    "acc-focus": "#1d63ed",
    "acc-success": "#15803d",
    "acc-error": "#dc2626",
    "acc-highlight-yellow": "#fef08a",
    "acc-highlight-blue": "#bae6fd",
    "acc-highlight-green": "#bbf7d0",
  };
  for (const [name, value] of Object.entries(contract))
    assert.equal(token(name), value, `--${name}`);
});

test("text, focus and feedback colours meet WCAG AA on the surfaces they sit on", () => {
  const pairs = [
    ["acc-slate", "acc-canvas", 4.5],
    ["acc-text-muted", "acc-surface", 4.5],
    ["acc-text-subtle", "acc-canvas", 4.5],
    ["acc-text-subtle", "acc-surface", 4.5],
    ["acc-focus", "acc-surface", 3],
    ["acc-focus", "acc-canvas", 3],
    ["acc-control-border", "acc-surface", 3],
    ["acc-success", "acc-surface", 4.5],
    ["acc-error", "acc-surface", 4.5],
    ["acc-link", "acc-surface", 4.5],
    ["acc-warn", "acc-warn-soft", 4.5],
    ["acc-on-primary", "acc-primary", 4.5],
    ["acc-slate", "acc-highlight-yellow", 7],
    ["acc-slate", "acc-highlight-blue", 7],
    ["acc-slate", "acc-highlight-green", 7],
    ["acc-d-listening", "acc-surface", 4.5],
    ["acc-d-reading", "acc-surface", 4.5],
    ["acc-d-speaking", "acc-surface", 4.5],
    ["acc-d-writing", "acc-surface", 4.5],
    ["acc-error-ink", "acc-error-soft", 4.5],
    ["acc-success", "acc-success-soft", 4.5],
  ];
  const failures = [];
  for (const [fg, bg, min] of pairs) {
    const a = token(fg);
    const b = token(bg);
    assert.ok(a && b, `token missing: ${fg} or ${bg}`);
    const r = ratio(a, b);
    if (r < min) failures.push(`${fg} on ${bg} = ${r.toFixed(2)} (needs ${min})`);
  }
  assert.deepEqual(failures, []);
});

test("targets are 48px, focus is visible, motion is reduced on request", () => {
  assert.match(CSS, /--acc-target:\s*3rem/);
  assert.match(CSS, /:focus-visible\s*\{[^}]*var\(--acc-focus\)/);
  assert.match(CSS, /prefers-reduced-motion:\s*reduce/);
});

test("the ecosystem ships English and Spanish only", () => {
  assert.deepEqual(Object.keys(CHROME).sort(), ["en", "es"]);
  assert.ok(!/:lang\((ar|vi|ht)\)/.test(CSS), "no Arabic, Vietnamese or Haitian Creole styles");
});

test("every registered ACCESS route resolves to a page and trails end at the lab", () => {
  for (const r of ACC_ROUTES) {
    const dir = r.path.replace(/^\//, "").replace(/\/$/, "");
    const app = r.path.startsWith("/access-practice-lab/");
    assert.ok(app || existsSync(join(REPO_ROOT, dir, "index.html")), `${r.path} has no index.html`);
    assert.equal(trail(r.id)[0].id, "lab", `${r.id} trail does not start at the lab`);
  }
  assert.equal(new Set(ACC_ROUTES.map((r) => r.id)).size, ACC_ROUTES.length);
  assert.equal(new Set(ACC_ROUTES.map((r) => r.path)).size, ACC_ROUTES.length);
});

test("standalone ACCESS pages load tokens and the shell, and carry a section", () => {
  const pages = {
    "access-teacher/index.html": "teacher",
    "access-family-tour/index.html": "tour",
    "access-family-expedition/index.html": "adventure",
    "access-expedition/index.html": "expedition",
  };
  for (const [file, section] of Object.entries(pages)) {
    const html = read(file);
    assert.match(html, /\/access-practice-lab\/acc\.css/, `${file} loads acc.css`);
    assert.match(html, /\/access-practice-lab\/src\/acc\/shell\.js/, `${file} loads the shell`);
    assert.match(html, new RegExp(`<body[^>]*data-acc-section="${section}"`), `${file} section`);
  }
  assert.match(read("access-practice-lab/index.html"), /acc\.css\?v=[0-9a-f]{5}/);
});

test("ACCESS pages do not load Math Workbench or formula pop-up scripts", () => {
  for (const f of [
    "access-practice-lab/index.html",
    "access-practice-lab/app-shell",
    "access-teacher/index.html",
    "access-family-tour/index.html",
    "access-family-expedition/index.html",
    "access-expedition/index.html",
  ])
    assert.ok(
      !/math-workbench-launcher|formula-popup/.test(read(f)),
      `${f} still loads a math tool`,
    );
  const injector = read("tools/inject-math-workbench.js");
  for (const dir of [
    "access-practice-lab",
    "access-teacher",
    "access-expedition",
    "access-family-expedition",
    "access-family-tour",
  ])
    assert.ok(injector.includes(`"${dir}"`), `inject-math-workbench must skip ${dir}`);
});

test("shell markup is accessible and states the practice-material disclaimer", () => {
  assert.match(ecoBarHTML("teacher"), /aria-label="ACCESS sections"/);
  assert.match(ecoBarHTML("teacher"), /aria-current="page"[^>]*>Teacher Hub/);
  assert.match(
    crumbsHTML("tour"),
    /Practice Lab[\s\S]*Family Corner[\s\S]*aria-current="page">Family Expedition/,
  );
  for (const lang of ["en", "es"]) {
    const foot = footerHTML(lang);
    assert.match(
      foot,
      lang === "en"
        ? /not an official WIDA or DRC assessment/
        : /No es una evaluación oficial de WIDA ni de DRC/,
    );
    assert.ok(
      !/certif|FERPA|endorsed by (?!WIDA)/i.test(
        CHROME[lang].disclaimer.replace(/respaldado por|not affiliated with or endorsed by/g, ""),
      ),
      "no certification or compliance claims",
    );
  }
  assert.match(read("access-practice-lab/src/nav.js"), /CHROME\.en\.disclaimer/);
});

// Production regression (2026-11-03): the student app imported locales/es-teacher.js, whose path contains "teacher", so the site's
// teacher gate answered 401 and every page that loaded the Spanish dictionary rendered blank. Local servers have no gate, so no
// browser test could see it. The real predicate is asked about every shipped file instead.
test("no file the student Practice Lab loads is behind the teacher gate", () => {
  const walk = (d) =>
    readdirSync(d).flatMap((f) =>
      statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)],
    );
  // The social panel is dynamically imported only by the teacher roster. Keep it gated;
  // its source is not a dependency of a student view.
  const allowed = new Set([
    "access-practice-lab/paper-passport/language-passport-teacher-key.pdf",
    "access-practice-lab/src/class/social-teacher.js",
    "access-practice-lab/src/download/answer-key.js",
    // Teacher-only pages, imported only on their own teacher routes (pinned below): the live captions teacher
    // console (28037b121d) and the Teach + create studio with its stylesheet (2d8def0f91).
    "access-practice-lab/src/captions/teacher.js",
    "access-practice-lab/src/views/teacher-experience.js",
    "access-practice-lab/teacher-experience.css",
    // The Rain Garden teacher guide and its stylesheet: password protected on purpose (tools/living-evidence/READINESS.md).
    // The student investigation in the same folder loads neither (pinned below).
    "access-practice-lab/living-evidence/teacher.css",
    "access-practice-lab/living-evidence/teacher.html",
    // Learning Cycle teacher plans hold expected student answers. Only the teacher view fetches them (checked below).
    ...[
      "m6-equivalent-expressions",
      "sc6-particle-motion",
      "la6-character-resilience",
      "ss6-hammurabi-fairness",
    ].map((id) => `access-practice-lab/content/cycle/teacher/${id}.json`),
  ]);
  const cycleView = readFileSync("access-practice-lab/src/views/learn-cycle.js", "utf8");
  assert.match(cycleView, /kind === "teacher" \? await loadJSON\(`teacher\//);
  assert.deepEqual(
    walk("access-practice-lab/src").filter(
      (f) => f.endsWith(".js") && /loadJSON\(`teacher\//.test(readFileSync(f, "utf8")),
    ),
    ["access-practice-lab/src/views/learn-cycle.js"],
  );
  const panel = readFileSync("access-practice-lab/src/class/roster-panel.js", "utf8");
  assert.match(panel, /import\("\.\/social-teacher\.js"\)/);
  const importers = walk("access-practice-lab/src").filter(
    (f) => f.endsWith(".js") && readFileSync(f, "utf8").includes("./social-teacher.js"),
  );
  assert.deepEqual(importers, ["access-practice-lab/src/class/roster-panel.js"]);
  const importersOf = (needle) =>
    walk("access-practice-lab/src").filter(
      (f) => f.endsWith(".js") && readFileSync(f, "utf8").includes(needle),
    );
  assert.deepEqual(importersOf('import("../captions/teacher.js")'), [
    "access-practice-lab/src/views/captions.js",
  ]);
  const captions = readFileSync("access-practice-lab/src/views/captions.js", "utf8");
  assert.equal(
    captions.match(
      /view === "captions-teacher"\)\s*(?:\{\s*const \{ mountTeacher \} = )?(?:return \()?await import\("\.\.\/captions\/teacher\.js"\)/g,
    )?.length,
    2,
    "the captions teacher module loads only on the captions-teacher view",
  );
  assert.deepEqual(importersOf("views/teacher-experience.js"), ["access-practice-lab/src/main.js"]);
  assert.deepEqual(importersOf('"teacher-experience.css"'), [
    "access-practice-lab/src/views/teacher-experience.js",
  ]);
  // A link a teacher clicks ("For teachers (password needed)") is fine; loading either file is not.
  const rainGarden = walk("access-practice-lab/living-evidence").filter(
    (f) =>
      !f.endsWith("/teacher.html") &&
      /teacher\.(css|html)/.test(
        readFileSync(f, "utf8").replace(/<a [^>]*href="\.\/teacher\.html"/g, ""),
      ),
  );
  assert.deepEqual(
    rainGarden,
    [],
    "the student investigation never loads the teacher guide's files",
  );
  const gated = walk("access-practice-lab")
    .filter((f) => !/\.(md|test\.mjs)$/.test(f) && isTeacherSurface(`/${f}`))
    .filter((f) => !allowed.has(f));
  assert.deepEqual(
    gated,
    [],
    "rename these: the gate treats any path containing 'teacher' as teacher-only",
  );
  assert.equal(
    isTeacherSurface("/access-practice-lab/src/acc/i18n/locales/es-teacher.js"),
    true,
    "the predicate still gates that name, which is why it was renamed",
  );
});
