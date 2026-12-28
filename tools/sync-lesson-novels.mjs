#!/usr/bin/env node
/**
 * Put each lesson's graphic novels on that lesson's row in /curriculum/units/, where the page's script lists them in the
 * lesson's "Graphic Novels" drop-down.
 *
 * Source of truth: `byLesson` in graphic-novels/_shared/library.json (tools/build-gn-library.mjs, which also reads
 * `graphicNovel` in lessons/<id>/config.json). Run that first after adding a book or changing a config.
 * Output: one `<!-- lesson-novel:<id> -->` block spliced in front of the lesson's "Interactive Lesson" link, the same
 * slot the hand-written Unit 2 "Lesson Novel" links use. Nothing is composed here and the student lesson page is
 * untouched.
 *
 *   node tools/sync-lesson-novels.mjs          write curriculum/units/index.html
 *   node tools/sync-lesson-novels.mjs --check  exit 1 if the page is stale, or a book file or hub row is missing
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";

const UNITS_PAGE = join(REPO_ROOT, "curriculum/units/index.html");
const SLOT_INDENT = " ".repeat(16);
const MARKER = new RegExp(
  `<!-- lesson-novel:[\\w-]+ -->[\\s\\S]*?<!-- /lesson-novel -->\\n${SLOT_INDENT}`,
  "g",
);
const esc = (/** @type {string} */ s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const LIBRARY = join(REPO_ROOT, "graphic-novels/_shared/library.json");

/** @typedef {{href: string, title: string, from: string}} Novel */
/** @returns {{id: string, books: Novel[]}[]} every core lesson with its books, best match first */
export function lessonNovels() {
  const { units, byLesson } = JSON.parse(readFileSync(LIBRARY, "utf8"));
  /** @type {Map<string, any>} */
  const shelf = new Map(units.flatMap((u) => u.books).map((b) => [b.slug, b]));
  return Object.entries(byLesson).map(([id, list]) => ({
    id,
    books: list.map((entry) => {
      const b = typeof entry === "string" ? shelf.get(entry) : entry;
      if (!b) throw new Error(`library.json byLesson ${id}: no book ${entry}`);
      if (!existsSync(join(REPO_ROOT, b.path.replace(/^\//, ""))))
        throw new Error(`lesson ${id}: missing graphic novel file: ${b.path}`);
      return { href: b.path, title: b.title, from: b.from || `${b.world}, ${b.label}` };
    }),
  }));
}

const link = (/** @type {{id: string, books: Novel[]}} */ n) =>
  `<!-- lesson-novel:${n.id} -->${n.books
    .map(
      (b) =>
        `<a class="res" href="${b.href}">📖 Graphic Novel: ${esc(b.title)} <span class="res-sub">${esc(b.from)}</span></a>`,
    )
    .join(`\n${SLOT_INDENT}`)}<!-- /lesson-novel -->\n${SLOT_INDENT}`;

export function spliceNovels(/** @type {string} */ html, novels = lessonNovels()) {
  let out = html.replace(MARKER, "");
  for (const n of novels) {
    const anchor = new RegExp(`(<a\\b[^>]*href="/lessons/${n.id}/"[^>]*>\\s*Interactive Lesson)`);
    if (!anchor.test(out))
      throw new Error(`No "Interactive Lesson" link for lesson ${n.id} in the hub`);
    out = out.replace(anchor, (m) => `${link(n)}${m}`);
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const current = readFileSync(UNITS_PAGE, "utf8");
  const next = spliceNovels(current);
  const novels = lessonNovels();
  const count = `${novels.reduce((n, l) => n + l.books.length, 0)} links, ${novels.length} lessons`;
  if (process.argv.includes("--check")) {
    if (next !== current) {
      console.error(
        "curriculum/units/index.html is stale: run `node tools/sync-lesson-novels.mjs`",
      );
      process.exit(1);
    }
    console.log(`lesson novels current (${count})`);
  } else {
    writeFileSync(UNITS_PAGE, next);
    console.log(`Wrote lesson novels (${count}) into curriculum/units/index.html`);
  }
}
