// TWR Sentence X-Ray gate: the pure rules in src/twr/xray.js, the hand marks in src/twr/xray-marks.js and the
// because-but-so lanes in src/twr/write-tools.js. Every shipped model sentence is X-rayed, and the parts must join
// back into the exact sentence (so the X-ray never edits a learner's words). Marks must point at real phrases, in
// reading order. Usage: node --test tools/twr-xray.test.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { TWR_BANDS } from "../access-practice-lab/src/twr/registry.js";
import {
  composeLanes,
  hasLanes,
  LANES,
  lanesFromText,
} from "../access-practice-lab/src/twr/write-tools.js";
import {
  noticeLabels,
  ROLES,
  sentencesOf,
  xray,
  xrayText,
} from "../access-practice-lab/src/twr/xray.js";
import { LAB_TRIES } from "../access-practice-lab/src/twr/xray-lab.js";
import { XRAY_MARKS } from "../access-practice-lab/src/twr/xray-marks.js";

const ROOT = join(
  fileURLToPath(new URL("..", import.meta.url)),
  "access-practice-lab",
  "content",
  "twr",
);
const STRATEGIES = [
  "sentence-sense",
  "expand",
  "because-but-so",
  "appositives",
  "summarize",
  "combine",
  "paragraph-parts",
  "outline",
  "thesis",
];

/** Every shipped set as { id, slug, band, set }. */
const allSets = [];
for (const band of TWR_BANDS) {
  for (const slug of STRATEGIES) {
    const file = join(ROOT, band, `${slug}.json`);
    if (!existsSync(file)) continue;
    for (const set of JSON.parse(readFileSync(file, "utf8")).sets || [])
      allSets.push({ id: set.id, slug, band, set });
  }
}

const rolesOf = (x) => x.roles;
const partWith = (x, role) => x.parts.filter((p) => p.role === role).map((p) => p.text.trim());

test("every shipped model sentence X-rays without changing a word", () => {
  assert.ok(allSets.length > 100, `only ${allSets.length} sets found`);
  for (const { id, slug, set } of allSets) {
    const x = xray(slug, set.learn.model, set.learn.notice, XRAY_MARKS[id] || null);
    if (!x) continue;
    assert.equal(xrayText(x.parts), set.learn.model, `${id}: X-ray must rebuild the model`);
    for (const role of x.roles) assert.ok(ROLES[role], `${id}: unknown role ${role}`);
    for (const p of x.parts) {
      assert.equal(typeof p.text, "string", `${id}: part without text`);
      if (p.role) assert.ok(ROLES[p.role], `${id}: unknown role ${p.role}`);
    }
  }
});

test("hand marks point at real phrases, in reading order, with known roles", () => {
  const byId = new Map(allSets.map((s) => [s.id, s]));
  for (const [id, marks] of Object.entries(XRAY_MARKS)) {
    const entry = byId.get(id);
    assert.ok(entry, `${id}: marks for a set that is not shipped`);
    const model = entry.set.learn.model;
    let at = 0;
    for (const [phrase, role] of marks) {
      assert.ok(ROLES[role], `${id}: unknown role ${role}`);
      const i = model.indexOf(phrase, at - phrase.length);
      assert.ok(i >= 0, `${id}: "${phrase}" is not in the model`);
      assert.ok(i >= at - phrase.length, `${id}: "${phrase}" is out of reading order`);
      at = i + phrase.length;
    }
  }
});

test("a because sentence is split into the main idea, the joining word and the reason", () => {
  const x = xray(
    "because-but-so",
    "The ice cube melted quickly because the sun warmed the sidewalk.",
  );
  assert.ok(x);
  assert.deepEqual(rolesOf(x), ["main", "join", "reason"]);
  assert.deepEqual(partWith(x, "join"), ["because"]);
  assert.deepEqual(partWith(x, "reason"), ["the sun warmed the sidewalk."]);
});

test("but is a contrast and so is a result", () => {
  const but = xray("because-but-so", "The bridge was strong, but the storm was stronger.");
  assert.deepEqual(partWith(but, "join"), ["but"]);
  assert.deepEqual(partWith(but, "contrast"), ["the storm was stronger."]);
  const so = xray("because-but-so", "The city built a seawall, so the harbor stayed dry.");
  assert.deepEqual(partWith(so, "join"), ["so"]);
  assert.deepEqual(partWith(so, "result"), ["the harbor stayed dry."]);
});

test("an opening contrast word is a signal, and the reason after it still shows", () => {
  const x = xray(
    "because-but-so",
    "However, the seeds did not sprout because the soil was too dry.",
  );
  assert.deepEqual(rolesOf(x), ["signal", "main", "join", "reason"]);
  assert.deepEqual(partWith(x, "signal"), ["However"]);
});

test("a sentence that opens with the joining word keeps its comma in the main idea", () => {
  const x = xray("auto", "Although the river looked calm, a strong current pulled at the boat.");
  assert.deepEqual(partWith(x, "join"), ["Although"]);
  assert.deepEqual(partWith(x, "main"), ["a strong current pulled at the boat."]);
  assert.deepEqual(partWith(x, "contrast"), ["the river looked calm"]);
});

test("an appositive is the phrase between the commas that renames the noun", () => {
  const x = xray("appositives", "Jupiter, the largest planet, has a huge storm.");
  assert.deepEqual(partWith(x, "noun"), ["Jupiter"]);
  assert.deepEqual(partWith(x, "appositive"), ["the largest planet"]);
  const list = xray("appositives", "We packed apples, pears, and plums for the trip.");
  assert.equal(list, null, "a list is not an appositive");
});

test("a short text is read as topic, details and a closing", () => {
  const x = xray(
    "paragraph-parts",
    "Bees help gardens grow. They carry pollen from flower to flower. In short, bees keep plants healthy.",
  );
  assert.deepEqual(rolesOf(x), ["topic", "detail", "closing", "signal"]);
  assert.equal(x.parts.filter((p) => p.sentence).length, 3, "each sentence is tagged");
  assert.deepEqual(partWith(x, "signal"), ["In short"]);
});

test("sentence sense marks the who and the what happens", () => {
  const x = xray(
    "sentence-sense",
    "The bat sleeps upside down all day.",
    "",
    XRAY_MARKS["g23-sentence-sense-1"],
  );
  assert.deepEqual(partWith(x, "who"), ["The bat"]);
  assert.deepEqual(partWith(x, "does"), ["sleeps upside down all day"]);
});

test("a stem with no readable part returns null, never a guess", () => {
  assert.equal(xray("auto", "The frog hops."), null);
  assert.equal(xray("auto", ""), null);
  assert.equal(xray("auto", "   "), null);
});

test("sentence boundaries keep times and decimals inside one sentence", () => {
  const one = sentencesOf("The bus left at 8:30 a.m. because the driver was early.");
  assert.equal(one.length, 1);
  assert.equal(sentencesOf("It was 2.5 meters long. We measured twice.").length, 2);
  assert.equal(sentencesOf("First, we mix. Next, we paint.").length, 2);
});

test("a notice names the parts it puts in parentheses", () => {
  const labels = noticeLabels("Find where (in the garden) and when (in the fall).");
  assert.deepEqual(
    labels.map((l) => l.role),
    ["where", "when"],
  );
  assert.deepEqual(
    labels.map((l) => l.phrase),
    ["in the garden", "in the fall"],
  );
});

test("every X-ray Lab example shows parts on its own", () => {
  for (const [band, tries] of Object.entries(LAB_TRIES)) {
    assert.ok(tries.length >= 4, `${band}: fewer than 4 examples`);
    for (const text of tries) {
      const x = xray("auto", text);
      assert.ok(x, `${band}: "${text}" shows no parts`);
      assert.equal(xrayText(x.parts), text, `${band}: X-ray changed the example`);
    }
  }
});

test("the three lanes join into three sentences, in because · but · so order", () => {
  assert.deepEqual(LANES, ["because", "but", "so"]);
  const text = composeLanes("Plants need water", {
    so: "they stay green",
    because: "their leaves use it",
    but: "too much water hurts them",
  });
  assert.equal(
    text,
    "Plants need water because their leaves use it. Plants need water, but too much water hurts them. Plants need water, so they stay green.",
  );
  assert.equal(
    composeLanes("Plants need water", { because: "because their leaves use it." }),
    "Plants need water because their leaves use it.",
    "a repeated joining word is tidied, not doubled",
  );
  assert.equal(composeLanes("Plants need water", {}), "", "no endings, no text");
});

test("typing in one box and switching to lanes keeps the words", () => {
  const lanes = lanesFromText(
    "Plants need water because their leaves use it. Plants need water, but too much water hurts them.",
  );
  assert.deepEqual(Object.keys(lanes).sort(), ["because", "but"]);
  assert.equal(lanes.because.trim(), "their leaves use it.");
});

test("lanes are offered to written because-but-so sets only", () => {
  let on = 0;
  for (const { id, slug, set } of allSets) {
    const asked = new Set(
      (set.write?.checks || []).flatMap((c) => c.any || []).map((w) => String(w).toLowerCase()),
    );
    const want =
      slug === "because-but-so" &&
      !set.write?.say &&
      Boolean(set.write?.text) &&
      LANES.every((w) => asked.has(w));
    assert.equal(hasLanes(slug, set.write), want, `${id}: lane switch`);
    if (want) on += 1;
  }
  assert.ok(on >= 9, `only ${on} sets get the lane builder`);
  assert.equal(
    hasLanes("because-but-so", { text: "Plants need water", say: ["because"], checks: [] }),
    false,
    "a spoken set keeps the single box",
  );
});
