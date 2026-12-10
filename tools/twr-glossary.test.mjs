// TWR tap-a-word glossaries (tools/build-twr-glossary.mjs -> access-practice-lab/content/twr/<band>/glossary.json):
// every meaningful word in every set has an entry with a simple meaning and a picture, function words stay plain on
// purpose, and the committed files match the sources. A new set with a new word fails here until the word is added
// to tools/data/twr-glossary-words.json (or core) and the build is rerun.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildBand } from "./build-twr-glossary.mjs";

const BANDS = ["K", "1", "2-3", "3-5", "6-8"];
const UNSAFE = /[🍶🍺🍻🍷🍸🍹🥃🍾🔪🗡⚔🔫💣🎰🃏💀☠🚬]/u;

for (const band of BANDS) {
  test(`${band}: every meaningful word has a meaning and a picture, and the file is current`, () => {
    const built = buildBand(band);
    assert.deepEqual(built.missing, [], `words with no glossary entry in ${band}`);
    assert.ok(built.terms.length > 50, `${band} has a real glossary (${built.terms.length})`);
    for (const t of built.terms) {
      assert.ok(t.def && t.def.length >= 3, `${band} ${t.term}: meaning`);
      assert.ok(t.emoji || t.image, `${band} ${t.term}: picture`);
      assert.ok(
        !UNSAFE.test(t.emoji || ""),
        `${band} ${t.term}: classroom-safe picture ${t.emoji}`,
      );
    }
    const file = JSON.parse(
      readFileSync(
        new URL(`../access-practice-lab/content/twr/${band}/glossary.json`, import.meta.url),
        "utf8",
      ),
    );
    assert.deepEqual(
      file.terms,
      built.terms,
      `${band} glossary.json is stale: run node tools/build-twr-glossary.mjs`,
    );
  });
}

test("function words stay plain and TWR connectors carry their writing meaning", () => {
  const six = buildBand("6-8").terms;
  const k = buildBand("K").terms;
  const by = (list, w) => list.find((t) => t.term.toLowerCase() === w);
  for (const w of ["the", "is", "a", "of"]) assert.equal(by(six, w), undefined, `${w} stays plain`);
  assert.match(by(six, "because")?.def || "", /reason|cause/);
  assert.match(by(k, "because")?.def || "", /why/, "K gets the simplest meaning");
});
