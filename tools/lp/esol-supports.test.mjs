import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { keyWordsIn } from "./site/words.mjs";

const read = (p) => fs.readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const gl = [
  { term: "community", es: "comunidad" },
  { term: "arrive", es: "llegar" },
  { term: "no-es", definition: "x" },
];

test("keyWordsIn matches whole words with plain endings, only entries with Spanish", () => {
  assert.deepEqual(
    keyWordsIn("Which community helps?", gl).map((w) => w.term),
    ["community"],
  );
  assert.deepEqual(
    keyWordsIn("They arrived and arrives.", gl).map((w) => w.term),
    ["arrive"],
  );
  assert.deepEqual(keyWordsIn("Communities grow", gl), []);
  assert.deepEqual(keyWordsIn("a no-es word", gl), []);
  assert.deepEqual(keyWordsIn("", gl), []);
});

test("every practice page carries question words or the speaking and writing helpers", () => {
  const manifest = fs.readdirSync(new URL("../../lp/practice", import.meta.url));
  assert.ok(manifest.length);
  let pages = 0;
  const need = {
    reading: ["esol-qwords"],
    listening: ["esol-qwords"],
    speaking: ["esol-bank", "esol-tip"],
    writing: ["esol-bank", "esol-tip"],
  };
  for (const band of fs.readdirSync(new URL("../../lp/practice", import.meta.url), {
    withFileTypes: true,
  })) {
    if (!band.isDirectory()) continue;
    for (const dom of Object.keys(need)) {
      const dir = new URL(`../../lp/practice/${band.name}/${dom}/`, import.meta.url);
      if (!fs.existsSync(dir)) continue;
      for (const set of fs.readdirSync(dir, { withFileTypes: true })) {
        if (!set.isDirectory()) continue;
        const page = read(`lp/practice/${band.name}/${dom}/${set.name}/index.html`);
        for (const c of need[dom])
          assert.ok(page.includes(c), `${band.name}/${dom}/${set.name} lacks ${c}`);
        pages++;
      }
    }
  }
  assert.ok(pages >= 72, `swept ${pages} pages`);
});

test("key words under questions always show Spanish and are not printed", () => {
  const page = read("lp/practice/grades-4-5/listening/circuit-lights-out/index.html");
  assert.match(page, /class="esol-words no-print no-read"/);
  assert.match(page, /<span lang="es">[^<]+<\/span>/);
});

test("the four interface strings exist in English and Spanish", () => {
  const s = JSON.parse(read("tools/lp/data/i18n.json")).strings;
  for (const k of ["esol.keyWords", "esol.qwords", "esol.connectors", "esol.planTip"]) {
    assert.ok(s[k].en && s[k].es, k);
  }
});

test("the generated stylesheet carries the ESOL chip styles (source: styles/23-esol-supports.css)", () => {
  assert.ok(read("lp/assets/site.css").includes(".esol-chip"));
});
