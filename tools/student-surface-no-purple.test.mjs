// Owner rule: no purple anywhere a student looks (purple, violet, indigo, lavender, plum).
// validate-no-purple.mjs only reads the files a change touches. This reads every student surface, in every way a
// colour is written here: #hex, 0xRRGGBB (canvas and Three.js), rgb(), hsl(), named colours and purple emoji.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { posix, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { LESSONS_DIR, REPO_ROOT } from "./lib/curriculum-source.mjs";
import { findForbiddenPaints } from "./validate-no-purple.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

// Every tracked text file under these folders, plus whatever those files load.
const SURFACE_DIRS = [
  // The lessons folder, as tools/lib/curriculum-source.mjs defines it.
  `${relative(REPO_ROOT, LESSONS_DIR)}/`,
  "data/family/",
  "data/practice/",
  "data/family-background/",
  "families/lessons/",
  "games/3d/",
  "assets/family-table/",
  ...[
    "games",
    "practice-studio",
    "studio",
    "fluency-lab",
    "statistics",
    "student-board",
    "my-progress",
    "review-arcade",
  ].map((dir) => `math/${dir}/`),
  ...["1/6-ns-b-2game", "1/6-ns-b-3game", "1/6-ns-b-4game", "10/games"].map(
    (d) => `math/unit-${d}/`,
  ),
  ...["2/games", "3/games", "3/6-rp-1game", "3/recipe-factory-line"].map((d) => `math/unit-${d}/`),
  ...["4/games", "4/6-rp-a-3game", "5/games", "6/games", "8/games", "9/games"].map(
    (d) => `math/unit-${d}/`,
  ),
  ...[2, 3, 4, 5].flatMap((n) => [
    `math/unit-4/4-${n}-practice-studio/`,
    `math/unit-4/4-${n}-practice-studio-challenging/`,
  ]),
  "math/unit-4/percent-practice-studio/",
  "math/unit-4/percent-practice-studio-challenging/",
  ...["3", "5", "6", "8"].map((n) => `math/unit-7/6-ns-c-${n}game/`),
  "math/unit-7/coordinate-quest/",
  ...[
    "3-4-activity",
    "about",
    "activities",
    "ai-hub",
    "almost-right-lab",
    "arcade",
    "axiom-legends",
    "class-boss",
    "class-investigation",
    "division-foundry",
    "expression-lab",
    "extra-help",
    "family",
    "family-connections",
    "family-letter",
    "fieldwork",
    "fluency",
    "forge",
    "learning-labs",
    "manipulatives",
    "math-canvas",
    "math-workbench",
    "monster-math-academy",
    "my-progress",
    "nexus",
    "notes-studio",
    "planning",
    "practice",
    "practice-workbooks",
    "ratio-quest",
    "ratio-rate-review-mission",
    "ratio-studio",
    "reality-lab",
    "review-expeditions",
    "student-supports",
    "studio",
    "teach-the-machine",
    "unit-2-adventure-review",
    "unit-3-adventure-review",
    "unit-3-test-review",
    "unit-4-adventure-review",
    "unit-4-test-practice",
    "unit-4-test-practice-challenge",
    "unit-4-test-review",
    "unit-5-adventure-review",
    "unit-6-adventure-review",
    "unit-6-gearworks",
    "unit-6-test-practice",
    "unit-7-adventure-review",
    "unit-7-museum",
    "unit-8-adventure-review",
    "unit-9-adventure-review",
    "unit-rate-market-mission",
  ].map((dir) => `curriculum/${dir}/`),
];
// Loaded by URL strings the reference walk cannot see.
const SURFACE_FILES = [
  "curriculum/index.html",
  "assets/small-group-designsystem.css",
  "scripts/lib/learn-figures.mjs",
  "scripts/lib/worksheet-figures.mjs",
  "tools/mstar-worksheet-engine/lib/svg-manipulatives.mjs",
];
// Not this repo's to repaint, or not in scope.
const SKIP =
  /(^|\/)(vendor|node_modules|dist|_next)\/|\.min\.|\.generated\.|\.bundle\.|lumen-harbor\/|^shared\/projects\/|(^|\/)projects\/|monster-math-academy\/assets|\.test\.m?js$/;

const UNIT_1_OR_10 = "Unit 1 or Unit 10: must look and read exactly as before";
// What stays, and why. The count is exact, so a new purple in an excused file still fails, and an entry that no
// longer matches fails too.
const ALLOWED = {
  "math/unit-1/6-ns-b-4game/index.html": { why: UNIT_1_OR_10, count: 21 },
  "math/games/u1-decimal-dash/expedition.js": { why: UNIT_1_OR_10, count: 2 },
  "math/games/u1-factor-frenzy/expedition.js": { why: UNIT_1_OR_10, count: 1 },
  "math/games/u10-volume-blast/expedition-math.js": { why: UNIT_1_OR_10, count: 1 },
  "math/games/u10-volume-blast/expedition.js": { why: UNIT_1_OR_10, count: 1 },
  "games/3d/unit-10/game.js": { why: UNIT_1_OR_10, count: 1 },
  "math/games/practice-arcade/map.html": {
    why: "one file holds the Unit 1 card and the Unit 4 card; any edit to it re-gates the Unit 1 card",
    count: 4,
  },
  "curriculum/learning-labs/shared/studio.css": {
    why: "every lab loads it, Units 1 and 10 included; other units override it with studio-predict.css",
    count: 2,
  },
  "assets/small-group-designsystem.css": {
    why: "the Iris token is a recorded 2026-11-11 design choice and Unit 1 and 10 small groups load it",
    count: 1,
  },
  "math/games/practice-arcade/index.html": {
    why: "World 1 is the Unit 1 palette, and the near-black HUD fills are drawn for every unit, 1 and 10 included",
    count: 11,
  },
  "games/3d/boss-battle-3d/game.js": {
    why: "the old shield colour, applied only when the round is Unit 1 or Unit 10",
    count: 1,
  },
  "games/3d/boss-battle-3d/scene.js": {
    why: "initial shield colour and glow; the first phase of every battle is Unit 1",
    count: 2,
  },
};

const PURPLE_EMOJI = /[\u{1F7E3}\u{1F7EA}\u{1F49C}]/gu;

/** Every purple in a piece of source, as `{ line, text }`. */
export function findPurple(source) {
  const paints = findForbiddenPaints(source.replace(/\b0x([0-9a-fA-F]{6})\b/g, "#$1"));
  const emoji = source
    .split("\n")
    .flatMap((text, i) =>
      [...text.matchAll(PURPLE_EMOJI)].map((m) => ({ line: i + 1, text: m[0] })),
    );
  return [...paints, ...emoji];
}

const REFERENCE =
  /["'`(]\s*(?:url\()?\s*((?:\.{0,2}\/)?[A-Za-z0-9_@\-./]+\.(?:css|js|mjs|svg|json))(?:[?#][^"'`)\s]*)?\s*["'`)]/g;

function read(file) {
  return readFileSync(`${ROOT}/${file}`, "utf8");
}

export function studentSurface() {
  const tracked = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 1 << 28,
  }).split("\n");
  const known = new Set(tracked);
  const seen = new Set(
    tracked.filter(
      (f) =>
        /\.(html|css|js|mjs|svg|json)$/.test(f) &&
        !SKIP.test(f) &&
        (SURFACE_FILES.includes(f) || SURFACE_DIRS.some((dir) => f.startsWith(dir))),
    ),
  );
  const queue = [...seen];
  const files = new Map();
  while (queue.length) {
    const file = queue.pop();
    let source;
    try {
      source = read(file);
    } catch {
      continue; // tracked but deleted in this checkout
    }
    files.set(file, source);
    for (const [, ref] of source.matchAll(REFERENCE)) {
      if (ref.startsWith("//")) continue;
      const target = posix.normalize(
        ref.startsWith("/") ? ref.slice(1) : posix.join(posix.dirname(file), ref),
      );
      if (!known.has(target) || seen.has(target) || SKIP.test(target)) continue;
      seen.add(target);
      queue.push(target);
    }
  }
  return files;
}

// The scanner sees each notation, so a clean run means something.
for (const sample of [
  "a { color: #7c3aed; }",
  "const c = 0x7c3aed;",
  "a { color: rgb(124, 58, 237); }",
  "a { color: hsl(262, 83%, 58%); }",
  "a { color: purple; }",
  "label: '\u{1F7E3} Group 2'",
]) {
  assert.ok(findPurple(sample).length > 0, `scanner misses: ${sample}`);
}
assert.equal(findPurple("a { color: #17324d; } // Case #408").length, 0);

const surface = studentSurface();
assert.ok(surface.size > 5000, `only ${surface.size} student files found; the walk is broken`);
for (const must of [
  "math/games/shared/flagship-puzzles.js",
  "math/games/shared/adventure-worlds/variable.svg",
  "assets/family-table/finish.css",
  "curriculum/learning-labs/shared/studio.css",
]) {
  assert.ok(surface.has(must), `the walk no longer reaches ${must}`);
}

const problems = [];
const matched = new Set();
for (const [file, source] of surface) {
  const hits = findPurple(source);
  const allowed = ALLOWED[file];
  if (allowed) {
    matched.add(file);
    if (hits.length !== allowed.count)
      problems.push(
        `${file}: allow list says ${allowed.count} (${allowed.why}), found ${hits.length}`,
      );
  } else if (hits.length) {
    problems.push(`${file}: ${hits.map((h) => `${h.line}:${h.text}`).join(" ")}`);
  }
}
for (const file of Object.keys(ALLOWED))
  if (!matched.has(file)) problems.push(`${file}: allow list names a file the walk does not reach`);

// studio.css keeps the old prediction colour for Units 1 and 10; every other lab must override it, after it.
const OVERRIDE = "curriculum/learning-labs/shared/studio-predict.css";
if (!surface.has(OVERRIDE)) problems.push(`${OVERRIDE}: missing`);
const labs = [...surface.keys()].filter((f) =>
  /^curriculum\/learning-labs\/[^/]+\/index\.html$/.test(f),
);
let overridden = 0;
for (const file of labs) {
  const html = surface.get(file);
  if (!html.includes("studio.css")) continue;
  const unit = Number(html.match(/data-unit="(\d+)"/)?.[1]);
  const at = html.indexOf("studio-predict.css");
  if (!unit) problems.push(`${file}: cannot read its unit`);
  else if (unit === 1 || unit === 10) {
    if (at !== -1) problems.push(`${file}: a Unit ${unit} lab must not load studio-predict.css`);
  } else if (at === -1 || at < html.indexOf("studio.css")) {
    problems.push(`${file}: must load studio-predict.css after studio.css`);
  } else overridden += 1;
}
if (!overridden) problems.push("no learning lab loads the prediction colour override");

assert.equal(problems.length, 0, `purple on student surfaces:\n${problems.join("\n")}`);
console.log(
  `student surfaces: ${surface.size} files read, ${Object.keys(ALLOWED).length} excused, ${overridden} labs overridden, no other purple`,
);
