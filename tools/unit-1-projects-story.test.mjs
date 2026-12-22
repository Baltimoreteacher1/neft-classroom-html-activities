/* Regression pin. The Unit 1 projects (Block Party Planner, Build-a-Bot Budget Lab) were made from
   the Pre-Unit "Launch Day" page and shipped with its title, its bus and supply story, its project
   id, and (in version B) its numbers. The strong-work examples also used each page's own numbers,
   so they showed students the answers. */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../math/", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const PAGES = {
  "unit-1-a": { dir: "unit-1/projects/version-a", title: "Block Party Planner" },
  "unit-1-b": { dir: "unit-1/projects/version-b", title: "Build-a-Bot Budget Lab" },
  "pre-unit-a": { dir: "pre-unit/projects/version-a", title: "Launch Day Supply Depot" },
};
const bank = (html, name) => {
  const body = html.match(new RegExp(`const ${name} = \\{([^}]*)\\}`))[1];
  return Object.fromEntries(
    [...body.matchAll(/"([\w-]+)": "?([^",\n]+)"?/g)].map((m) => [m[1], m[2]]),
  );
};
const num = (text) =>
  String(text)
    .split(" ")
    .reduce((sum, part) => {
      const [n, d = 1] = part.split("/").map(Number);
      return sum + n / d;
    }, 0);

const LEFTOVER =
  /Launch Day|Lanzamiento|\bdepot\b|almac[eé]n\b|\b(?:Supply )?Chief\b|Jefe de|\bbuses\b|\bone bus\b|autob[uú]s|\briders?\b|pasajeros|sidewalk|acera|trail.mix|frutos secos|pancarta|Pre-Unit|Pre-Unidad|estudiantes que sobran|leftover students|\bmetres?\b/i;

for (const id of ["unit-1-a", "unit-1-b"]) {
  test(`${id} tells its own story in English and Spanish`, () => {
    const { dir, title } = PAGES[id];
    const html = read(`${dir}/index.html`);
    // Element ids and saved keys keep their old names on purpose: saved work depends on them.
    const visible = html
      .slice(html.indexOf("<body"))
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\b(?:id|for|class|on\w+)="[^"]*"/g, "")
      .replace(/"[a-z]+(?:-[a-z]+)+"/g, "");
    assert.equal(visible.match(LEFTOVER)?.[0], undefined);
    assert.match(html, new RegExp(`<h1>\\s*<span class="en-text">${title}</span>`));
    assert.match(html, new RegExp(`<meta name="nt-project-id" content="${id}"`));
    assert.match(html, new RegExp(`data-project="${id}"`));
  });
}

test("version B loads the numbers its answer key and visuals use", () => {
  const html = read(`${PAGES["unit-1-b"].dir}/index.html`);
  const p = bank(html, "PRESETS");
  assert.equal(num(p["rope-total"]) / num(p["rope-each"]), 24);
  assert.equal(num(p["mix-total"]) / num(p["mix-each"]), 7);
  assert.equal(num(p["sup-total"]) / num(p["sup-unit"]), 21);
  assert.equal(Math.ceil(num(p["bus-students"]) / num(p["bus-seats"])), 26);
  assert.match(html, /const TRUE_ANSWER = 24; \/\/ 15 ÷ 5\/8/);
  const key = read("unit-1/projects/answer-key/index.html");
  for (const text of [
    "620 ÷ 24",
    "$78.75 ÷ $3.75",
    "15 ÷ (5/8)",
    "8 3/4 ÷ 1 1/4",
    "15 × (8/5) = 24 harnesses",
  ])
    assert.ok(key.includes(text), text);
  // A fixed value would stop the level buttons from loading Level 0 numbers.
  for (const id of Object.keys(p))
    assert.doesNotMatch(html.match(new RegExp(`<input[^>]*id="${id}"[^>]*>`))[0], /\svalue=/, id);
});

for (const [id, { dir }] of Object.entries(PAGES)) {
  test(`${id} examples never work the student's own division`, () => {
    const html = read(`${dir}/index.html`);
    const { exemplar } = JSON.parse(read(`${dir}/publisher.json`));
    const samples = exemplar.traits.map((t) => t.sample).join(" ");
    for (const name of ["PRESETS", "PRESETS_LV0"]) {
      const p = bank(html, name);
      const people = `${p["bus-students"]} ÷ ${p["bus-seats"]}`;
      assert.ok(!html.includes(people), `${id} prints ${people}`);
      const total = num(p["sup-total"]);
      const unit = num(p["sup-unit"]);
      for (const scale of [10, 100]) {
        const solved = `${Math.round(total * scale)} ÷ ${Math.round(unit * scale)}`;
        assert.ok(!html.includes(solved), `${id} prints ${solved}`);
        assert.ok(!samples.includes(solved), `${id} example works ${solved}`);
      }
      assert.ok(
        !samples.includes(`${p["bus-students"]} `),
        `${id} example uses ${p["bus-students"]}`,
      );
      assert.ok(
        !samples.includes(`${p["rope-total"]} × (`),
        `${id} example works the ${p["rope-total"]} m cut`,
      );
    }
  });
}

test("strong-work examples are correct", () => {
  assert.deepEqual([Math.floor(340 / 16), 340 % 16, 432 / 27, 320 / 16], [21, 4, 16, 20]);
  assert.deepEqual([Math.floor(455 / 32), 455 % 32, 672 / 48, 480 / 32], [14, 7, 14, 15]);
  assert.deepEqual([(9 * 5) / 3, (14 * 8) / 7], [15, 16]);
});

test("the save-code button opens the real save panel and never shows a made-up code", () => {
  const banner = read("../shared/projects/projects-declutter.js");
  const engine = read("../shared/save-resume/save-resume-engine.js");
  assert.doesNotMatch(
    banner,
    /WORK-SAVED|SaveResume\.openModal|saved automatically|se guarda automáticamente/,
  );
  assert.match(banner, /NeftSaveResume;[\s\S]{0,120}saver\.open\(\)/);
  assert.match(engine, /window\.NeftSaveResume = Engine;/);
  assert.match(engine, /\n {4}open: function \(\) \{\s*openPanel\(this\);/);
});

test("the picker, catalog and Resource Finder use each project's current unit, not its folder number", () => {
  const load = (file) => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));
  const { hubs } = load("data/project-registry.json");
  const catalog = load("data/catalog.json").entries;
  for (const hub of hubs.filter((h) => h.currentUnit > 0)) {
    const pages = catalog.filter((e) => e.path.startsWith(hub.route));
    assert.ok(pages.length, `${hub.route} is missing from the catalog`);
    for (const page of pages) assert.equal(page.unit, hub.currentUnit, page.path);
  }
  for (const row of load("data/curriculum-launch-manifest.json").endOfUnit) {
    const hub = hubs.find((h) => h.route === row.resources.lesson);
    if (hub) assert.equal(hub.currentUnit, row.unit, row.title);
    else assert.match(row.resources.lesson, new RegExp(`studio/\\?unit=${row.unit}$`));
  }
  const map = JSON.stringify(load("data/asset-concept-map.json"));
  assert.doesNotMatch(map, /"Unit (1|10) Culminating Projects/);
});
