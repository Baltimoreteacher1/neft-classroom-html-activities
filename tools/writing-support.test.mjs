// The writing helpers (access-practice-lab/src/writing-support/): pictures for every task, plan boxes, build-a-sentence,
// word cards, hints, checklist and connecting words. Pure logic; the page itself is driven in a browser.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  ORGANIZERS,
  organizerFor,
  organizerText,
} from "../access-practice-lab/src/writing-support/organizers.js";
import {
  cardFor,
  sceneIdFor,
  writingPicture,
} from "../access-practice-lab/src/writing-support/scene-map.js";
import {
  buildPlan,
  isInOrder,
  sentenceOf,
} from "../access-practice-lab/src/writing-support/sentence-builder.js";
import {
  exampleFor,
  hintLadder,
  isCognate,
  wordCards,
} from "../access-practice-lab/src/writing-support/support-data.js";
import {
  checklist,
  connectorCounts,
  markConnectors,
} from "../access-practice-lab/src/writing-support/text-marks.js";

const BANDS = ["gK", "g1", "g2-3", "g3-5", "g6-8"];
const tasks = BANDS.flatMap((b) => {
  const data = JSON.parse(
    readFileSync(
      new URL(`../access-practice-lab/content/${b}/Writing.json`, import.meta.url),
      "utf8",
    ),
  );
  return Object.values(data.levels).flatMap((L) =>
    L.activities.filter((a) => a.type === "constructed"),
  );
});

test("every writing task has a picture: its own, a lab scene, or an idea card with alt text", () => {
  assert.ok(tasks.length > 150);
  for (const a of tasks) {
    if (a.picture?.src) {
      assert.equal(writingPicture(a), null, a.id);
      continue;
    }
    for (const lang of ["en", "es"]) {
      const pic = writingPicture(a, lang);
      assert.ok(pic?.svg.startsWith("<svg"), a.id);
      assert.ok(pic.alt.length > 10, `${a.id} alt`);
      assert.match(pic.svg, /role="img"|aria-label|<title>/, `${a.id} svg is not labelled`);
    }
  }
});

test("scene choice follows the topic and never draws a market for a math task", () => {
  assert.equal(sceneIdFor({ title: "How to Plant a Seed", skill: "" }), "seed-plant");
  assert.equal(sceneIdFor({ title: "Explain a Unit Price", skill: "" }), "");
  assert.equal(sceneIdFor({ title: "Street food", skill: "" }), "crosswalk"); // street, not tree
  assert.notEqual(sceneIdFor({ title: "A Street", skill: "" }), "garden");
  assert.equal(cardFor({ title: "Ratio of marbles", skill: "explain" })[0], "➗");
  const es = writingPicture({ title: "Ratio of marbles", skill: "x" }, "es").alt;
  assert.match(es, /números/);
});

test("each task kind gets the organizer that fits, with three labelled boxes in both languages", () => {
  assert.equal(organizerFor({ title: "How to Make a Snack", skill: "" }).id, "steps");
  assert.equal(organizerFor({ title: "Compare Two Habitats", skill: "" }).id, "compare");
  assert.equal(
    organizerFor({ title: "Write a CER Paragraph: Plants and Light", skill: "" }).id,
    "cer",
  );
  assert.equal(organizerFor({ title: "Best Class Pet", skill: "write an opinion" }).id, "argue");
  assert.equal(organizerFor({ title: "The Rain Story", skill: "retell a story" }).id, "story");
  for (const org of Object.values(ORGANIZERS)) {
    assert.equal(org.boxes.length, 3);
    for (const b of org.boxes)
      for (const side of [b.label, b.hint])
        assert.ok(side.en && side.es && side.en !== side.es, `${org.id}.${b.key}`);
  }
  assert.equal(
    organizerText(ORGANIZERS.argue, { claim: " A ", reason: "", evidence: "C" }),
    "A\nC",
  );
  for (const a of tasks) assert.ok(organizerFor(a), a.id);
});

test("build-a-sentence makes one natural sentence from the task's own data", () => {
  const a = { id: "t1", models: { A: "I see a park. A girl is on the swing." } };
  const plan = buildPlan(a, "A");
  assert.equal(plan.end, ".");
  const ids = plan.answer;
  assert.ok(isInOrder(plan, ids));
  assert.equal(sentenceOf(plan, ids), "I see a park.");
  assert.ok(!isInOrder(plan, [...ids].reverse()));
  assert.ok(!isInOrder(plan, ids.slice(0, 3)));
  assert.deepEqual(
    buildPlan(a, "A").chips.map((c) => c.id),
    plan.chips.map((c) => c.id),
    "shuffle is stable",
  );
  // a repeated word is refused, so chips never need to be told apart by position
  assert.equal(buildPlan({ id: "t2", models: { A: "The cat and the dog run." } }, "A"), null);
  // no example answer: no warm-up, never a guessed fill-in
  assert.equal(
    buildPlan(
      { id: "t3", frames: ["I see a ___."], vocabulary: [["park", "a place", "parque: un lugar"]] },
      "A",
    ),
    null,
  );
  assert.equal(buildPlan({ id: "t4", frames: ["Write here"] }, "A"), null);
});

test("for every task: no duplicate chips, a shuffled start, a capital first word and an end mark", () => {
  let built = 0;
  for (const a of tasks) {
    for (const level of ["A", "B", "C"]) {
      const plan = buildPlan(a, level);
      if (!plan) continue;
      if (level === "B") built += 1;
      const texts = plan.chips.map((c) => c.text.toLowerCase().replace(/[^\p{L}\p{N}'’-]/gu, ""));
      assert.equal(new Set(texts).size, texts.length, `${a.id}: duplicate chip`);
      assert.equal(new Set(plan.chips.map((c) => c.id)).size, plan.chips.length, a.id);
      assert.ok(plan.chips.length >= 3, a.id);
      assert.ok(
        plan.chips.some((c, i) => c.id !== plan.answer[i]),
        `${a.id}: chips start in answer order`,
      );
      assert.ok(
        !isInOrder(
          plan,
          plan.chips.map((c) => c.id),
        ),
        a.id,
      );
      const text = sentenceOf(plan, plan.answer);
      assert.match(text, /^["“]?\p{Lu}/u, `${a.id}: ${text}`);
      assert.match(text, /[.?!]$/, a.id);
      assert.ok(isInOrder(plan, plan.answer), a.id);
    }
  }
  assert.ok(built >= 150, `only ${built} of ${tasks.length} tasks build a sentence`);
});

test("word cards are the task's own vocabulary with an icon, a meaning and no frames", () => {
  const a = tasks.find((t) => t.id === "g35-w-a-park-scene");
  const park = wordCards(a).find((c) => c.word === "park");
  assert.ok(park.cognate && park.es === "parque" && park.def && park.defEs && park.emoji);
  assert.ok(isCognate("animal", "animal") && !isCognate("ball", "pelota"));
  for (const task of tasks) {
    const own = new Set((task.vocabulary || []).map((v) => String(v[0]).toLowerCase()));
    for (const card of wordCards(task)) {
      assert.ok(own.has(card.word), `${task.id}: ${card.word} is not in the vocabulary list`);
      assert.ok(card.emoji || card.letter, `${task.id}: ${card.word} has no icon`);
      assert.ok(card.def.length > 2, `${task.id}: ${card.word} has no meaning`);
      assert.ok(card.word.split(/\s+/).length <= 3, `${task.id}: ${card.word}`);
      assert.doesNotMatch(card.word, /___|\b(i think|supports this|helps students)\b/, task.id);
    }
  }
  const ladder = hintLadder(a, organizerFor(a));
  assert.ok(ladder.length >= 2 && ladder.length <= 3);
  assert.ok(ladder.every((h) => h.en));
  assert.equal(exampleFor(a, "A"), a.models.A);
  assert.equal(exampleFor({ models: { C: "x" } }, "A"), "x");
});

test("connecting words are found as real text, and the checklist reads only the text", () => {
  assert.deepEqual(connectorCounts("I like it because it is fun and red."), [
    { word: "because", n: 1 },
    { word: "and", n: 1 },
  ]);
  assert.equal(
    markConnectors("Brand new").some((s) => s.word),
    false,
    "'and' inside 'Brand' is not a connecting word",
  );
  assert.equal(markConnectors("First, we ran").filter((s) => s.word)[0].word, "first");
  assert.deepEqual(Object.values(checklist("")), [false, false, false, false]);
  const ok = checklist("The dog runs because it is happy. It is big.");
  assert.deepEqual(Object.values(ok), [true, true, true, true]);
  assert.equal(checklist("the dog runs").capital, false);
  assert.equal(checklist("The dog runs").endmark, false);
});
