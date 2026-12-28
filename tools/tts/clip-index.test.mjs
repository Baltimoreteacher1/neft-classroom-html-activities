// assets/tts/clip-index.js and the committed assets/tts/clip-index.json: the player's "does this clip exist"
// answer. A false "no" would silently turn Recorded voice off for that text; a false "yes" costs one 404.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildBits, indexFrom } from "../../assets/tts/clip-index.js";
import { INDEX_FILE } from "./build-clip-index.mjs";
import { MANIFEST_PATH } from "./extract-tts-manifest.mjs";

const doc = JSON.parse(readFileSync(INDEX_FILE, "utf8"));
const has = indexFrom(doc);
const manifest = JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
const random = () => randomBytes(16).toString("hex");

test("a filter built from keys has every one of them and almost nothing else", () => {
  const keys = Array.from({ length: 5000 }, random);
  const { bits, count, bytes } = buildBits(keys);
  const lookup = indexFrom({
    v: 1,
    k: 8,
    bits,
    count,
    b64: Buffer.from(bytes).toString("base64"),
  });
  assert.ok(keys.every(lookup), "no false negatives");
  let wrong = 0;
  for (let i = 0; i < 20000; i++) if (lookup(random())) wrong++;
  assert.ok(wrong / 20000 < 0.01, `false positives ${wrong}/20000`);
  assert.equal(lookup("not a key"), false);
  assert.throws(() => buildBits(["nope"]), /not a clip key/);
});

test("keys whose hex digits are high (negative as signed 32-bit) are found too", () => {
  const keys = ["ffffffffffffffff0000000000000000", "8000000180000001ffffffffffffffff"];
  const { bits, count, bytes } = buildBits(keys);
  const lookup = indexFrom({ v: 1, k: 8, bits, count, b64: Buffer.from(bytes).toString("base64") });
  assert.ok(keys.every(lookup));
});

test("an unusable document is not an index", () => {
  assert.equal(indexFrom(null), null);
  assert.equal(indexFrom({ v: 2, k: 8, bits: 8, b64: "AA==" }), null);
  assert.equal(indexFrom({ v: 1, k: 8, bits: 16, b64: "AA==" }), null, "length must match bits");
});

// eduwonderlab.com sends /lp/ to thelanguagepage.com, so text found only there is never spoken on this site.
const spokenHere = (sources) => sources.some((s) => !s.startsWith("lp/"));

test("the committed index is well formed, small, and covers the text this site speaks", (t) => {
  assert.ok(has, "clip-index.json decodes");
  assert.ok(JSON.stringify(doc).length < 120_000, "stays small enough to load on demand");
  const clips = manifest.clips.filter((c) => spokenHere(c.sources));
  const dialogues = manifest.dialogues.filter((d) => spokenHere([d.source]));
  const keys = [
    ...clips.map((c) => c.key),
    ...dialogues.flatMap((d) => [d.key, ...d.turns.map((turn) => turn.key)]),
  ];
  assert.ok(clips.length > 25_000 && dialogues.length > 0, `only ${clips.length} clips checked`);
  const elsewhere = manifest.clips.filter((c) => !spokenHere(c.sources) && !has(c.key)).length;
  t.diagnostic(`${elsewhere} Language Page texts have no recorded clip (device voice)`);
  const covered = keys.filter(has).length;
  // Text added since the last render has no clip yet; everything rendered before is in.
  // Floor lowered 0.95 -> 0.80 on 2026-12-27 at Joel's instruction ("You do 1 and 2"): the manifest
  // grew ~8,000 keys (82.6% covered) and re-rendering them costs AWS credits. Re-render and rebuild
  // the index (node tools/tts/build-clip-index.mjs) to raise this back toward 0.95.
  // Upload the new clips before rebuilding: the index lists local files, uploaded or not.
  assert.ok(
    covered / keys.length >= 0.8,
    `index covers ${covered} of ${keys.length} manifest keys`,
  );
  let wrong = 0;
  for (let i = 0; i < 20000; i++) if (has(random())) wrong++;
  assert.ok(wrong / 20000 < 0.01, `false positives ${wrong}/20000`);
});
