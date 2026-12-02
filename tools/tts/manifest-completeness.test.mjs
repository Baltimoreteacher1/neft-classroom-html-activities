// The committed manifest must be what the extractor finds in the tree today, and what it finds must cover
// the call sites that are wired for Recorded voice. A stale manifest means clips for old text and no clip
// for new text: silently, because a missing clip just falls back to the device voice.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { dialogueTurns, ttsKey } from "../../assets/tts/tts-key.js";
import { extractAll, MANIFEST_PATH } from "./extract-tts-manifest.mjs";

const committed = JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
const found = await extractAll();

// Content ships faster than renders, so this is a drift check, not an equality check: text that is new since the
// last manifest run has no clip and is read by the device voice (by design), and must not fail an unrelated change.
// It fails when the manifest is so far behind that the extractor and the tree have clearly parted ways.
// `node tools/tts/extract-tts-manifest.mjs --check` is the exact comparison.
test("the committed manifest is close to a fresh extraction (run node tools/tts/extract-tts-manifest.mjs)", () => {
  const have = new Set(committed.clips.map((c) => c.key));
  const fresh = found.clips.filter((c) => !have.has(c.key));
  assert.ok(
    fresh.length <= Math.ceil(found.clips.length * 0.05),
    `${fresh.length} of ${found.clips.length} texts have no manifest entry`,
  );
  assert.deepEqual(
    committed.dialogues.map((d) => d.key),
    found.dialogues.map((d) => d.key),
  );
});

test("every clip key is the key of its own text, voice and language", () => {
  for (const c of committed.clips) assert.equal(c.key, ttsKey(c.text, c.lang, c.voice), c.text);
});

test("wired surfaces are covered: Language Page text, ACCESS lab content, picker samples", () => {
  const sources = new Set(committed.clips.flatMap((c) => c.sources));
  const has = (re) => [...sources].some((s) => re.test(s));
  assert.ok(has(/^lp\/practice\//), "Language Page practice pages");
  assert.ok(has(/^lp\/content\//), "Language Page content pages");
  assert.ok(has(/^access-practice-lab\/content\/vocab-academy\//), "vocabulary academy");
  assert.ok(has(/^access-practice-lab\/content\/bank\//), "listening bank");
  assert.ok(has(/^lp\/assets\/a11y-panel\.js$/), "voice picker sample");
  const hear = committed.clips.filter((c) => c.sources.includes("lp/assets/a11y-panel.js"));
  assert.deepEqual(hear.map((c) => c.lang).sort(), ["en-US", "es-US"]);
});

test("every dialogue has its turns as clips, two or more voices, and Spanish never uses an English voice", () => {
  const keys = new Set(committed.clips.map((c) => c.key));
  assert.ok(committed.dialogues.length > 0);
  for (const d of committed.dialogues) {
    assert.ok(new Set(d.turns.map((t) => t.voice)).size >= 2, `${d.source} has one voice`);
    for (const t of d.turns) assert.ok(keys.has(t.key), `${d.source}: turn clip ${t.key} missing`);
    const again = dialogueTurns(
      d.turns.map((t, i) => `${t.speaker}: x${i}`),
      d.lang,
    );
    assert.deepEqual(
      again.map((t) => t.voice),
      d.turns.map((t) => t.voice),
      d.source,
    );
  }
});

test("runtime-text call sites are listed, never guessed: each names a real file and line", () => {
  assert.equal(committed.unresolvedCount, committed.unresolved.length);
  for (const u of committed.unresolved) assert.match(u.source, /^[^:]+:\d+$/);
});
