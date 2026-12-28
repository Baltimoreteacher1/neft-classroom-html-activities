// The lesson pictures a Practice Studio question borrows (scripts/lib/practice-studio-figures.mjs), read from the
// published pages: each is intact markup and fits its own question.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";

const root = join(REPO_ROOT, "math/practice-studio");
const drawn = readdirSync(root)
  .filter((d) => /^\d+-\d+$/.test(d))
  .flatMap((id) => ["", "challenge/"].map((mode) => `${id}/${mode}index.html`))
  .filter((page) => existsSync(join(root, page)))
  .flatMap((page) => {
    const html = readFileSync(join(root, page), "utf8");
    const data = JSON.parse(/id="studio-data"[^>]*>([\s\S]*?)<\/script>/.exec(html)[1]);
    return data.sections.flatMap((s) => s.items.filter((it) => it.fig).map((it) => ({ page, it })));
  });

test("the lesson pictures reach the studios", () =>
  assert.ok(drawn.length >= 180, `${drawn.length} pictures`));

test("no picture has a typographic minus inside a drawing attribute", () => {
  for (const { page, it } of drawn)
    for (const [, name, value] of it.fig.matchAll(
      /\s(transform|d|points|viewBox|x|y|x1|x2|y1|y2|cx|cy)="([^"]*)"/g,
    ))
      assert.ok(!value.includes("\u2212"), `${page} ${it.id}: ${name}="${value}"`);
});

test("a question about the median is not drawn as a mean", () => {
  for (const { page, it } of drawn)
    if (/\bmedian\b/i.test(it.q) && !/\bmean\b/i.test(it.q))
      assert.doesNotMatch(it.fig, />Mean:/, `${page} ${it.id}`);
});

test("every large number in a picture's table is in its question", () => {
  const plain = (s) =>
    String(s)
      .replace(/<[^>]+>/g, " ")
      .replace(/(\d),(?=\d{3})/g, "$1");
  for (const { page, it } of drawn) {
    const asked = plain(`${it.ctx || ""} ${it.q} ${(it.c || []).join(" ")}`);
    for (const [, cell] of it.fig.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g))
      for (const [n] of plain(cell).matchAll(/\b\d{4,}\b/g))
        assert.ok(asked.includes(n), `${page} ${it.id}: ${n} is not in the question`);
  }
});
