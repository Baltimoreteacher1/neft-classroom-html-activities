// Home Word Hunt (/access-practice-lab/word-hunt): vocabulary allowlist, detection gate, mission coverage, picture
// rooms, and the vendored MediaPipe files. Run: node --test tools/word-hunt.test.mjs
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  acceptDetection,
  buildIndex,
  MIN_CONFIDENCE,
  markFound,
  missionProgress,
  normalizeState,
  pickCandidate,
  reviewEntryFor,
  STABLE_FRAMES,
} from "../access-practice-lab/src/word-hunt/model.js";
import { OBJECTS } from "../access-practice-lab/src/word-hunt/objects.js";
import { SCENES, sceneSVG } from "../access-practice-lab/src/word-hunt/scenes.js";

const ROOT = new URL("..", import.meta.url).pathname;
const LAB = join(ROOT, "access-practice-lab");
const data = JSON.parse(readFileSync(join(LAB, "content/word-hunt/words.json"), "utf8"));
const index = buildIndex(data);

// labels.txt inside the vendored efficientdet_lite0.tflite (COCO, "???" = unused ids).
const MODEL_LABELS =
  "person|bicycle|car|motorcycle|airplane|bus|train|truck|boat|traffic light|fire hydrant|stop sign|parking meter|bench|bird|cat|dog|horse|sheep|cow|elephant|bear|zebra|giraffe|backpack|umbrella|handbag|tie|suitcase|frisbee|skis|snowboard|sports ball|kite|baseball bat|baseball glove|skateboard|surfboard|tennis racket|bottle|wine glass|cup|fork|knife|spoon|bowl|banana|apple|sandwich|orange|broccoli|carrot|hot dog|pizza|donut|cake|chair|couch|potted plant|bed|dining table|toilet|tv|laptop|mouse|remote|keyboard|cell phone|microwave|oven|toaster|sink|refrigerator|book|clock|vase|scissors|teddy bear|hair drier|toothbrush".split(
    "|",
  );
const ARTICLE = /^(el|la|los|las) \S/;

test("every allowlisted label maps to a complete bilingual word entry", () => {
  assert.ok(data.words.length >= 60, `${data.words.length} words`);
  const ids = new Set();
  for (const w of data.words) {
    assert.ok(MODEL_LABELS.includes(w.label), `${w.label} is a label the model can report`);
    assert.equal(acceptDetection(index, w.label, 0.9), w, `${w.label} maps to its word`);
    assert.ok(w.en?.trim(), `${w.label} en`);
    assert.match(w.es, ARTICLE, `${w.label} Spanish carries el/la/los/las`);
    assert.ok(w.frameEn?.trim().endsWith("."), `${w.label} frameEn`);
    assert.ok(w.frameEs?.trim().endsWith("."), `${w.label} frameEs`);
    assert.ok(Array.isArray(w.missions), `${w.label} missions`);
    assert.ok(!ids.has(w.id), `duplicate id ${w.id}`);
    ids.add(w.id);
  }
  for (const must of [
    "cup",
    "chair",
    "couch",
    "bed",
    "book",
    "clock",
    "bottle",
    "spoon",
    "bowl",
    "banana",
    "apple",
    "orange",
    "laptop",
    "tv",
    "remote",
    "cell phone",
    "keyboard",
    "scissors",
    "potted plant",
    "backpack",
    "umbrella",
    "toothbrush",
    "vase",
    "teddy bear",
  ])
    assert.ok(index.byLabel.has(must), `${must} is covered`);
  // Every model label is either taught or deliberately excluded with a reason.
  const decided = new Set([
    ...data.words.map((w) => w.label),
    ...data.excluded.map((e) => e.label),
  ]);
  for (const label of MODEL_LABELS)
    assert.ok(decided.has(label), `${label} is neither a word nor excluded`);
  for (const e of data.excluded) assert.ok(e.reason?.trim(), `${e.label} exclusion has a reason`);
});

test("person, weapons-adjacent and unlisted labels are rejected", () => {
  for (const label of [
    "person",
    "Person",
    "knife",
    "baseball bat",
    "wine glass",
    "skis",
    "giraffe-plushie",
    "",
    null,
    "???",
  ])
    assert.equal(acceptDetection(index, label, 0.99), null, `${label} rejected`);
  // The file cannot re-allow them: an entry for an always-rejected label is dropped by buildIndex.
  const sneaky = buildIndex({
    ...data,
    excluded: [],
    words: [
      ...data.words,
      {
        id: "person",
        label: "person",
        en: "x",
        es: "la x",
        frameEn: "x.",
        frameEs: "x.",
        missions: [],
      },
    ],
  });
  assert.equal(acceptDetection(sneaky, "person", 0.99), null);
  assert.equal(acceptDetection(sneaky, "knife", 0.99), null);
  const frame = [
    { categories: [{ categoryName: "person", score: 0.99 }] },
    { categories: [{ categoryName: "knife", score: 0.95 }] },
  ];
  let memory;
  for (let i = 0; i < 4; i++) ({ memory } = pickCandidate(index, frame, memory));
  assert.equal(pickCandidate(index, frame, memory).word, null);
});

test("confidence threshold holds at 0.6 and a suggestion needs stable frames", () => {
  assert.equal(MIN_CONFIDENCE, 0.6);
  assert.ok(index.threshold >= 0.6);
  assert.equal(
    buildIndex({ ...data, minConfidence: 0.2 }).threshold,
    0.6,
    "the file cannot lower the floor",
  );
  assert.equal(acceptDetection(index, "cup", 0.59), null);
  assert.equal(acceptDetection(index, "cup", 0.6)?.id, "cup");
  const cup = (score) => [{ categories: [{ categoryName: "cup", score }] }];
  let r = pickCandidate(index, cup(0.9));
  assert.equal(r.word, null, "one frame is not enough");
  for (let i = 1; i < STABLE_FRAMES; i++) r = pickCandidate(index, cup(0.9), r.memory);
  assert.equal(r.word?.id, "cup");
  r = pickCandidate(index, cup(0.55), r.memory);
  assert.equal(r.word, null, "below threshold resets");
  assert.equal(
    pickCandidate(index, cup(0.9), { label: "cup", frames: 5 }, new Set(["cup"])).word,
    null,
    "a 'Not quite' label is skipped",
  );
});

test("mission coverage is complete and each picture room draws exactly its words", () => {
  const ids = data.missions.map((m) => m.id);
  for (const id of ["kitchen", "bedroom", "classroom", "backpack", "outside", "free"])
    assert.ok(ids.includes(id), id);
  for (const m of index.missions) {
    assert.ok(m.en && m.es, `${m.id} names`);
    const scene = SCENES[m.id];
    assert.ok(scene, `${m.id} has a picture room`);
    const drawn = scene.items.map((it) => it.id).sort();
    assert.deepEqual(drawn, [...m.sceneIds].sort(), `${m.id} room shows exactly its tagged words`);
    assert.ok(drawn.length >= 6, `${m.id} has at least 6 words`);
    for (const it of scene.items) {
      assert.ok(OBJECTS[it.id], `${it.id} has a drawing`);
      assert.ok(it.whereEn && it.whereEs, `${m.id}/${it.id} location names`);
      assert.ok(it.s * 100 >= 80, `${m.id}/${it.id} big enough to tap`);
      assert.ok(
        it.x >= 0 && it.y >= 0 && it.x + it.s * 100 <= 800 + 1 && it.y + it.s * 100 <= 500 + 1,
        `${m.id}/${it.id} inside the room`,
      );
    }
    assert.match(sceneSVG(m.id), /^<svg[^>]+aria-hidden="true"/);
    if (m.free) assert.equal(m.wordIds.length, index.words.length, "free hunt counts every word");
    else assert.deepEqual(m.wordIds, m.sceneIds);
  }
  for (const w of data.words)
    for (const t of w.missions) assert.ok(ids.includes(t), `${w.id} tag ${t}`);
});

test("device record keeps no images and review entries are stable", () => {
  let state = normalizeState({
    found: { cup: { at: 1, via: "camera", image: "data:image/png;base64,AAA" }, "../x": { at: 1 } },
    mission: "kitchen",
  });
  assert.deepEqual(state.found, { cup: { at: 1, via: "camera" } });
  const kitchen = index.missions.find((m) => m.id === "kitchen");
  assert.deepEqual(missionProgress(kitchen, state.found), { done: 1, total: 8, complete: false });
  const r = markFound(state, "cup", "picture");
  assert.equal(r.isNew, false);
  state = markFound(state, "bowl", "picture").state;
  assert.equal(missionProgress(kitchen, state.found).done, 2);
  const entry = reviewEntryFor(index.byId.get("banana"), 5);
  assert.equal(entry.id, "ld-wordhunt-banana");
  assert.equal(entry.homeTranslation, "el banano");
});

test("vendored MediaPipe files exist and match the README sha256 table", () => {
  const dir = join(LAB, "vendor/mediapipe");
  const readme = readFileSync(join(dir, "README.md"), "utf8");
  const rows = [...readme.matchAll(/^\|\s*`([^`]+)`\s*\|\s*(\d+)\s*\|\s*`([0-9a-f]{64})`\s*\|/gm)];
  assert.ok(rows.length >= 5, `README lists ${rows.length} files`);
  for (const [, file, bytes, sha] of rows) {
    const buf = readFileSync(join(dir, file));
    assert.equal(statSync(join(dir, file)).size, Number(bytes), `${file} size`);
    assert.equal(createHash("sha256").update(buf).digest("hex"), sha, `${file} sha256`);
  }
  for (const need of [
    "vision_bundle.mjs",
    "LICENSE",
    "wasm/vision_wasm_internal.js",
    "wasm/vision_wasm_internal.wasm",
    "models/efficientdet_lite0.tflite",
  ])
    assert.ok(
      rows.some((r) => r[1] === need),
      `${need} listed`,
    );
  assert.match(readFileSync(join(dir, "LICENSE"), "utf8"), /Apache License/);
  const bundle = readFileSync(join(dir, "vision_bundle.mjs"), "utf8");
  assert.ok(!bundle.includes("odml.pa.googleapis.com"), "usage logging host is patched out");
  assert.ok(!/setInterval\(\(\)=>\{this\.flush\(\)\}/.test(bundle), "no logging timer");
});
