#!/usr/bin/env node
/* validate-living-school-lessons — the Living School games must be reachable
 * from the lessons that teach them, and the three places that say so must agree.
 *
 * Source of truth: LESSON_LIVING_SCHOOL in assets/curriculum-hub-search.js.
 * Checks (wired into `npm run validate`):
 *   1. every chapter folder under living-school/ appears exactly once in the map;
 *   2. every href resolves to a chapter folder with an index.html;
 *   3. every key is a core lesson in data/curriculum-launch-manifest.json
 *      (a renumber-stale key would offer the game on the wrong lesson);
 *   4. every label starts "Living School Game · Ch N" with N the chapter number
 *      printed on the chapter's own page (this is what the teacher searches for);
 *   5. living-school/index.html names the same lesson ("Fits Lesson X-Y") on the
 *      chapter's card.
 * Self-tests the parser and the detectors against known-bad fixtures first. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ANCHOR = "  var LESSON_LIVING_SCHOOL = {";
const LABEL_RE = /^\S+ Living School Game · Ch (\d+) \S/u;

/** Parse the inline map into [{ lesson, text, href }]. */
export function parseMap(src) {
  const start = src.indexOf(ANCHOR);
  if (start === -1) throw new Error("LESSON_LIVING_SCHOOL not found in hub search");
  const end = src.indexOf("\n  };", start);
  const literal = src.slice(start + ANCHOR.length - 1, end + 4);
  // The map is plain JS object-literal syntax with unquoted `text`/`href`/`isBonus`.
  const map = new Function(`return (${literal});`)();
  return Object.entries(map).flatMap(([lesson, list]) =>
    list.map((e) => ({ lesson, text: e.text, href: e.href, isBonus: e.isBonus })),
  );
}

export function findProblems({ entries, chapters, lessons, landing, chapterNumber }) {
  const out = [];
  const seen = new Map();
  for (const e of entries) {
    const m = e.href.match(/^\/living-school\/([^/]+)\/$/);
    if (!m || !chapters.includes(m[1])) {
      out.push(`${e.lesson}: href ${e.href} is not a chapter folder under living-school/`);
      continue;
    }
    const slug = m[1];
    seen.set(slug, (seen.get(slug) || 0) + 1);
    if (!lessons.includes(e.lesson))
      out.push(
        `${e.lesson}: not a core lesson in the launch manifest (${slug} would sit on the wrong lesson)`,
      );
    const label = e.text.match(LABEL_RE);
    if (!label)
      out.push(`${e.lesson}: label "${e.text}" must read "<emoji> Living School Game · Ch N …"`);
    else if (Number(label[1]) !== chapterNumber(slug))
      out.push(
        `${e.lesson}: label says Ch ${label[1]} but ${slug} is chapter ${chapterNumber(slug)}`,
      );
    if (!e.isBonus)
      out.push(`${e.lesson}: ${slug} entry lost isBonus (it drops the bonus styling and kind tag)`);
    const card = landing.cards[slug];
    if (!card || !card.includes(`Fits Lesson ${e.lesson} `))
      out.push(`${slug}: landing card does not say "Fits Lesson ${e.lesson}"`);
  }
  for (const c of chapters) {
    const n = seen.get(c) || 0;
    if (n !== 1) out.push(`${c}: offered ${n} times in LESSON_LIVING_SCHOOL (want exactly 1)`);
  }
  return out;
}

function selfTest() {
  const base = {
    entries: [
      {
        lesson: "2-8",
        text: "🏙️ Living School Game · Ch 1 Data Crisis",
        href: "/living-school/a/",
        isBonus: true,
      },
    ],
    chapters: ["a"],
    lessons: ["2-8"],
    landing: { cards: { a: "Fits Lesson 2-8 · x" } },
    chapterNumber: () => 1,
  };
  const bad = (name, patch) => {
    if (!findProblems({ ...base, ...patch }).length)
      throw new Error(`self-test: ${name} not detected`);
  };
  if (findProblems(base).length) throw new Error("self-test: clean fixture reported problems");
  bad("missing chapter", { chapters: ["a", "b"] });
  bad("unknown lesson", { lessons: ["2-9"] });
  bad("wrong chapter number", { chapterNumber: () => 2 });
  bad("landing disagrees", { landing: { cards: { a: "Fits Lesson 2-9 · x" } } });
  bad("dead href", { entries: [{ ...base.entries[0], href: "/living-school/zz/" }] });
  bad("lost isBonus", { entries: [{ ...base.entries[0], isBonus: false }] });
  bad("label drift", { entries: [{ ...base.entries[0], text: "🏙️ Data Crisis" }] });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  selfTest();
  const entries = parseMap(readFileSync(join(ROOT, "assets/curriculum-hub-search.js"), "utf8"));
  const chapters = readdirSync(join(ROOT, "living-school"), { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(ROOT, "living-school", d.name, "index.html")))
    .map((d) => d.name)
    .sort();
  const manifest = JSON.parse(
    readFileSync(join(ROOT, "data/curriculum-launch-manifest.json"), "utf8"),
  );
  const lessons = manifest.lessons.map((l) => l.id).filter((id) => /^\d+-\d+$/.test(id));
  const landingHtml = readFileSync(join(ROOT, "living-school/index.html"), "utf8");
  const cards = {};
  for (const m of landingHtml.matchAll(/<a class="chapter" href="\.\/([^/]+)\/">([\s\S]*?)<\/a>/g))
    cards[m[1]] = m[2];
  const chapterNumber = (slug) => {
    const m = (cards[slug] || "").match(/Chapter (\d+)/);
    return m ? Number(m[1]) : -1;
  };
  if (!chapters.length) {
    console.error("validate-living-school-lessons FAILED: found zero chapters");
    process.exit(1);
  }
  const problems = findProblems({ entries, chapters, lessons, landing: { cards }, chapterNumber });
  if (problems.length) {
    console.error(`validate-living-school-lessons FAILED (${problems.length}):`);
    for (const p of problems) console.error(`  ✗ ${p}`);
    process.exit(1);
  }
  console.log(
    `validate-living-school-lessons OK — ${entries.length} chapters across ${new Set(entries.map((e) => e.lesson)).size} lessons`,
  );
}
