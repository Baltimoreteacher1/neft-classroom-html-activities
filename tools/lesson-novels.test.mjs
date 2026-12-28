// Each lesson's graphic novels are linked from that lesson's own row in /curriculum/units/.
//
// Source of truth is `byLesson` in graphic-novels/_shared/library.json (tools/build-gn-library.mjs);
// tools/sync-lesson-novels.mjs splices the links in. The risks are a stale page, a link spliced into a NEIGHBOURING
// lesson's row (a lesson id that is a prefix of another, or a mis-anchored regex), a link to a book that is not there, a
// book no lesson offers, an episode offered for a lesson it does not teach, and a splice that is not idempotent.

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  CORE_ID_RE,
  listLessonDirs,
  loadLessonConfig,
  REPO_ROOT,
} from "./lib/curriculum-source.mjs";
import { lessonNovels, spliceNovels } from "./sync-lesson-novels.mjs";

const page = readFileSync(join(REPO_ROOT, "curriculum/units/index.html"), "utf8");

assert.ok(
  spliceNovels(page) === page,
  "curriculum/units/index.html is stale: run node tools/sync-lesson-novels.mjs",
);
assert.ok(spliceNovels(spliceNovels(page)) === page, "splice is not idempotent");

const ids = listLessonDirs({ filter: CORE_ID_RE });
const novels = lessonNovels();
assert.equal(ids.length, 84);
assert.deepEqual(
  novels.map((n) => n.id).sort(),
  [...ids].sort(),
  "every core lesson has its books",
);
assert.ok(
  novels.every((n) => n.books.length >= 2),
  "every lesson offers a story and its unit's volume",
);

const library = JSON.parse(
  readFileSync(join(REPO_ROOT, "graphic-novels/_shared/library.json"), "utf8"),
);
const offered = new Set(novels.flatMap((n) => n.books.map((b) => b.href)));
for (const b of library.units.flatMap((u) => u.books)) {
  assert.ok(offered.has(b.path), `${b.slug} is not offered by any lesson`);
  if (b.kind !== "episode" || !b.lessons) continue;
  // the lessons a book is listed for are the ones its own pages name
  const html = readFileSync(join(REPO_ROOT, b.path.slice(1)), "utf8");
  for (const id of b.lessons.match(/\d+-\d+/g)) {
    if (b.key === "u7e1" && id === "7-4") {
      assert.ok(html.includes("least to greatest"), "Lights Out must keep its ordering gate");
      continue;
    }
    assert.ok(new RegExp(`\\b${id}\\b`).test(html), `${b.slug} never names lesson ${id}`);
  }
}

/** The text of one lesson row: from its data-search attribute to the next lesson row. */
function row(id) {
  const start = page.indexOf(`data-search="${id} `);
  assert.ok(start >= 0, `no hub row for lesson ${id}`);
  const next = page.indexOf('data-search="', start + 1);
  return page.slice(start, next < 0 ? undefined : next);
}

const markers = [...page.matchAll(/<!-- lesson-novel:([\w-]+) -->/g)].map((m) => m[1]);
assert.deepEqual(markers.sort(), [...ids].sort(), "one block per core lesson, none elsewhere");

for (const { id, books } of novels) {
  const named = loadLessonConfig(id).graphicNovel;
  if (named)
    assert.ok(
      books.some((b) => b.href === named.href),
      `${id}: the book its config names must be offered`,
    );
  const text = row(id);
  const block = text.split(`<!-- lesson-novel:${id} -->`);
  assert.equal(block.length, 2, `${id}: the novels must be in their own row once`);
  const links = [...block[1].split("<!-- /lesson-novel -->")[0].matchAll(/href="([^"]+)"/g)];
  assert.deepEqual(
    links.map((m) => m[1]),
    books.map((b) => b.href),
    `${id}: row must link its books in order`,
  );
  assert.equal(new Set(books.map((b) => b.href)).size, books.length, `${id}: a book twice`);
  for (const b of books)
    assert.ok(existsSync(join(REPO_ROOT, b.href.slice(1))), `${id}: ${b.href} is not on disk`);
  assert.ok(
    text.includes(`href="/lessons/${id}/"`),
    `${id}: row must keep its Interactive Lesson link`,
  );
}

// Negative control: a hub row with no Interactive Lesson link must fail loudly, not be skipped.
assert.throws(
  () =>
    spliceNovels("<div></div>", [
      { id: "9-9", books: [{ href: "/x.html", title: "X", from: "Y" }] },
    ]),
  /No "Interactive Lesson" link for lesson 9-9/,
);

console.log(`lesson novels: ${offered.size} books linked from ${novels.length} lesson rows`);
