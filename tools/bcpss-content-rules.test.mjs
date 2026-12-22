// Language Studio content rules, checked against every unit: errors a student would see that no screen test catches.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const DIR = new URL("../db/seeds/bcpss/v2/units/", import.meta.url);
const activities = [];
for (const f of readdirSync(DIR).filter((n) => n.endsWith(".mjs"))) {
  const unit = (await import(new URL(f, DIR))).default;
  unit.activities.forEach((a, i) => activities.push({ at: `${f.slice(0, -4)} a${i + 1}`, ...a }));
}
const of = (kind) => activities.filter((a) => a.kind === kind);
const bare = (s) =>
  String(s)
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "")
    .toLowerCase();

test("find the error: no choice is the wrong sentence unchanged", () => {
  assert.ok(of("error_analysis").length > 100);
  const bad = of("error_analysis").flatMap(({ at, payload }) =>
    payload.items
      .filter((it) => it.options.some((o) => bare(o) === bare(it.wrong)))
      .map((it) => `${at}: ${it.wrong}`),
  );
  assert.deepEqual(bad, []);
});

test("sentence combining: two whole ideas joined by and, but or so take a comma", () => {
  assert.ok(of("sentence_combine").length > 100);
  const bad = of("sentence_combine").flatMap(({ at, payload }) =>
    payload.items
      .filter(({ sentences, model }) => {
        if (/[^,;\s]\s+(but|so(?!\s+that))\s/i.test(model)) return true;
        // "and" needs one only when both sentences arrive whole. "Both cats and dogs run." is one idea, so it does not.
        if (sentences.length !== 2) return false;
        const m = bare(model);
        const second = bare(sentences[1]).split(" ").slice(0, 2).join(" ");
        return m.startsWith(`${bare(sentences[0])} and ${second}`);
      })
      .map(({ model }) => `${at}: ${model}`),
  );
  assert.deepEqual(bad, []);
});

test("dictogloss: every key word is said in the recording", () => {
  const bad = of("dictogloss").flatMap(({ at, payload }) =>
    payload.key_words
      .filter(
        (w) =>
          !new RegExp(
            `(^|[^\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(s|es|d|ed|ing)?(?![\\p{L}])`,
            "iu",
          ).test(payload.text),
      )
      .map((w) => `${at}: ${w}`),
  );
  assert.deepEqual(bad, []);
});

test("sequence: nothing comes after Finally", () => {
  const bad = of("sequence")
    .filter(({ payload }) => {
      const i = (payload.signals || []).findIndex((s) => /^finally/i.test(s));
      return i >= 0 && i < payload.signals.length - 1;
    })
    .map(({ at }) => at);
  assert.deepEqual(bad, []);
});

// bcpss-teachers/wida/data/*.json are copies of this content (built by tools/build-bcpss-wida.mjs).
test("WIDA Practice copies carry the same combined sentences and recordings as the units", () => {
  const WIDA = new URL("../bcpss-teachers/wida/data/", import.meta.url);
  const models = new Set(
    of("sentence_combine").flatMap((a) => a.payload.items.map((it) => it.model)),
  );
  const recordings = new Set(of("dictogloss").map((a) => a.payload.text));
  let seen = 0;
  const stale = [];
  const walk = (node, file) => {
    if (!node || typeof node !== "object") return;
    if (node.sentences && node.model) {
      seen++;
      if (!models.has(node.model)) stale.push(`${file}: ${node.model}`);
    }
    if (node.key_words && node.text && !recordings.has(node.text))
      stale.push(`${file}: ${node.text.slice(0, 60)}`);
    for (const child of Object.values(node)) walk(child, file);
  };
  for (const f of readdirSync(WIDA).filter((n) => n.endsWith(".json")))
    walk(JSON.parse(readFileSync(new URL(f, WIDA), "utf8")), f);
  assert.ok(seen > 100, `${seen} combining items in the WIDA packs`);
  assert.deepEqual(stale, []);
});
