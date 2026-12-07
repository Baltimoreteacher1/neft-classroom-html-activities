// Context Lab (access-practice-lab/src/domain-lab/): task data contract and the honest checks.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canAnswerListening,
  checkListening,
  checkOrder,
  checkReading,
  checkSlots,
  cleanTaskState,
  emptyTaskState,
  fromSource,
  KINDS,
  moveItem,
  outcomeVisible,
  startOrder,
  supportForTurn,
  turnStatus,
  validateTask,
  writingChecks,
  writingComplete,
  writingFields,
} from "../access-practice-lab/src/domain-lab/model.js";
import { diagramSVG, sceneSVG, wrapLabel } from "../access-practice-lab/src/domain-lab/scenes.js";
import T35 from "../access-practice-lab/src/domain-lab/tasks-35.js";
import T68 from "../access-practice-lab/src/domain-lab/tasks-68.js";

const ALL = [...T35, ...T68];

test("every task passes the content contract", () => {
  const errs = ALL.flatMap(validateTask);
  assert.deepEqual(errs, []);
  assert.equal(new Set(ALL.map((t) => t.id)).size, ALL.length, "ids are unique");
});

test("each band covers every brief item", () => {
  for (const [name, list] of [
    ["3-5", T35],
    ["6-8", T68],
  ]) {
    const contexts = list.filter((t) => t.domain === "Listening").map((t) => t.context);
    for (const c of [
      "Classroom announcement",
      "Science demonstration",
      "Multistep directions",
      "Collaborative problem solving",
    ])
      assert.ok(contexts.includes(c), `${name} listening: ${c}`);
    for (const d of ["Reading", "Writing"]) {
      const kinds = new Set(list.filter((t) => t.domain === d).map((t) => t.kind));
      assert.deepEqual([...kinds].sort(), [...KINDS[d]].sort(), `${name} ${d} kinds`);
    }
    assert.ok(
      list.filter((t) => t.domain === "Speaking").length >= 3,
      `${name} speaking scenarios`,
    );
    assert.ok(
      T35.every((t) => t.id.startsWith("g35-")) && T68.every((t) => t.id.startsWith("g68-")),
      "band prefix",
    );
  }
});

test("listening scenes never give the answer away", () => {
  for (const t of ALL.filter((x) => x.domain === "Listening")) {
    const before = sceneSVG(t, { outcome: false });
    assert.ok(!before.includes("is-hit"), `${t.id}: no highlighted prop before the answer`);
    assert.ok(!/dl-pop/.test(before), `${t.id}: no outcome badges before the answer`);
    // All options look the same: every prop tile has the same stroke before the answer.
    const strokes = [...before.matchAll(/<g class="dl-prop"><rect [^>]*stroke="([^"]+)"/g)].map(
      (m) => m[1],
    );
    assert.equal(strokes.length, t.scene.props.length);
    assert.equal(new Set(strokes).size, 1, `${t.id}: props drawn identically`);
    const after = sceneSVG(t, { outcome: true });
    assert.ok(after.includes("dl-pop"), `${t.id}: outcome appears after a right answer`);
    assert.ok(after.includes("<svg") && after.includes('role="img"'));
  }
});

test("listening checks: pick, order, outcome gate, listen-first gate", () => {
  const choice = T35.find((t) => t.id === "g35-scene-assembly");
  const s = emptyTaskState();
  assert.equal(canAnswerListening(s), false);
  assert.equal(
    canAnswerListening(s, { speechAvailable: false }),
    true,
    "no speech: transcript path, never blocked",
  );
  s.played = 1;
  assert.equal(canAnswerListening(s), true);
  s.pick = "gym";
  assert.equal(checkListening(choice, s).ok, false);
  s.pick = "library";
  assert.equal(checkListening(choice, s).ok, true);
  assert.equal(outcomeVisible({ solved: false }), false);
  assert.equal(outcomeVisible({ solved: true }), true);
  const ord = T68.find((t) => t.answerType === "order");
  const right = ord.steps.map((x) => x.id);
  assert.equal(checkListening(ord, { order: right }).ok, true);
  const swapped = moveItem(right, right[0], 1);
  const r = checkListening(ord, { order: swapped });
  assert.equal(r.ok, false);
  assert.equal(r.right, right.length - 2);
});

test("ordering helpers", () => {
  const ids = ["a", "b", "c", "d"];
  for (let seed = 1; seed < 60; seed++) {
    const o = startOrder(ids, seed);
    assert.deepEqual([...o].sort(), ids, "a permutation");
    assert.notDeepEqual(o, ids, `seed ${seed} is not already solved`);
  }
  assert.deepEqual(moveItem(ids, "a", -1), ids, "cannot move above the top");
  assert.deepEqual(moveItem(ids, "d", 1), ids, "cannot move below the bottom");
  assert.deepEqual(moveItem(ids, "b", -1), ["b", "a", "c", "d"]);
  assert.equal(checkOrder(ids, ["a", "b"]).ok, false, "a short list is not solved");
});

test("reading checks and graphics follow the learner's picks, not the key", () => {
  for (const t of ALL.filter((x) => x.domain === "Reading")) {
    if (t.kind === "sequence") {
      const right = t.events.map((e) => e.id);
      assert.equal(checkReading(t, { order: right }).ok, true);
      assert.equal(checkReading(t, { order: [...right].reverse() }).ok, false);
      continue;
    }
    const empty = diagramSVG(t, { picks: {} });
    for (const s of t.slots)
      assert.ok(
        !empty.includes(`>${s.answer}<`) || t.kind === "chain",
        `${t.id}: empty graphic does not print answer ${s.answer}`,
      );
    const all = Object.fromEntries(t.slots.map((s) => [s.id, s.answer]));
    assert.equal(checkReading(t, { picks: all }).ok, true);
    const wrongPick = t.slots[0].options.find((o) => o !== t.slots[0].answer);
    const res = checkReading(t, { picks: { ...all, [t.slots[0].id]: wrongPick } });
    assert.equal(res.ok, false);
    assert.deepEqual(res.wrong, [t.slots[0].id]);
    assert.ok(
      diagramSVG(t, { picks: all, solved: true }).includes("dl-flow"),
      `${t.id}: solved graphic animates`,
    );
  }
  assert.deepEqual(checkSlots([{ id: "x", answer: "1" }], {}).empty, ["x"]);
});

test("speaking supports fade across turns and the self-check is honest", () => {
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => supportForTurn(i, 4)),
    ["frames", "folded", "words", "independent"],
  );
  assert.deepEqual(
    [0, 1, 2].map((i) => supportForTurn(i, 3)),
    ["frames", "words", "independent"],
  );
  assert.equal(turnStatus({}).ready, false);
  assert.equal(
    turnStatus({ recorded: true }).ready,
    false,
    "a recording alone is not a finished turn",
  );
  assert.equal(turnStatus({ aloud: true, checks: { reason: true } }).ready, true);
  assert.deepEqual(turnStatus({ aloud: true, checks: { reason: true } }).missing, [
    "answer",
    "words",
    "clear",
  ]);
});

test("cleanTaskState survives junk", () => {
  assert.deepEqual(cleanTaskState(null), emptyTaskState());
  const s = cleanTaskState({ tries: -3, order: [1, 2], picks: [], solved: "yes", played: 2 });
  assert.equal(s.tries, 0);
  assert.equal(s.order, null);
  assert.deepEqual(s.picks, {});
  assert.equal(s.solved, false);
  assert.equal(s.played, 2);
});

// A strong and a weak response for every writing task: the strong one passes every line, the weak one does not.
const STRONG = {
  "g35-write-expand": {
    what: "the old green sea",
    when: "early this morning",
    where: "across the bay",
    final: "Early this morning, the old green sea turtle swam across the bay.",
  },
  "g68-write-expand": {
    when: "in 1920",
    what: "on the Nineteenth Amendment",
    why: "to give women the vote",
    final: "In 1920, the Senate voted on the Nineteenth Amendment to give women the vote.",
  },
  "g35-write-bbs": {
    because: "kids need time to move their bodies",
    but: "it can be too cold in winter",
    so: "some schools have indoor recess",
  },
  "g68-write-bbs": {
    because: "a large roof gets hours of sunlight",
    but: "panels make little power on cloudy days",
    so: "the school still needs a backup supply",
  },
  "g35-write-appositive": {
    phrase: "a brave conductor",
    final: "Harriet Tubman, a brave conductor, led many people to freedom.",
  },
  "g68-write-appositive": {
    phrase: "the process plants use to make food",
    final: "Photosynthesis, the process plants use to make food, happens inside plant cells.",
  },
  "g35-write-sequence": {
    __order: ["pot", "hole", "seed", "water"],
    final:
      "First, fill a pot with soil. Next, poke a hole. Then drop the seed in and cover it. Finally, water it.",
  },
  "g68-write-sequence": {
    __order: ["intro", "committee", "vote", "sign"],
    final:
      "First, a member of Congress introduces a bill. Next, a committee studies it. Then both houses vote. Finally, the president signs it.",
  },
  "g35-write-spo": {
    ts: "Our school should have a garden for everyone.",
    d1: "fresh food lunch",
    d2: "science outside",
    d3: "teamwork",
    cs: "A garden would help our whole school.",
    final:
      "Our school should have a garden. We could grow fresh food for lunch. Students could learn science outside. We would practice teamwork while we plant. A garden would help our whole school.",
  },
  "g68-write-spo": {
    ts: "Middle schools should start later in the morning.",
    d1: "teens need sleep",
    d2: "fewer tardies",
    d3: "better focus",
    cs: "A later start would help students learn.",
    final:
      "Middle schools should start later. Teens need more sleep than adults. A later bell would mean fewer tardies. Students would have better focus in first period. A later start would help students learn.",
  },
  "g35-write-claim": {
    claim: "Students should have a longer recess.",
    e1: "Doctors say children need sixty minutes of active play every day.",
    e2: "Students pay better attention in class after recess.",
    reason: "This shows that more play time helps students learn and stay healthy.",
  },
  "g68-write-claim": {
    claim: "Middle schools should not require uniforms.",
    e1: "Researchers have not found clear proof that uniforms raise test scores.",
    e2: "Students say uniforms limit their ability to express who they are.",
    reason: "This shows that uniforms take away choice without helping learning.",
  },
  "g35-write-revise": {
    final:
      "On Saturday, I went to the big park with my cousin. It was fun because we played tag. Then I saw a fluffy brown dog. Finally, I went home.",
  },
  "g68-write-revise": {
    final:
      "The Erie Canal was built between 1817 and 1825. It was 363 miles long, so it connected the Hudson River to Lake Erie. Farmers and merchants used it to ship goods cheaply. Eventually, New York City grew into the busiest port.",
  },
};

test("writing checks: a strong response passes, a weak one does not", () => {
  for (const t of ALL.filter((x) => x.domain === "Writing")) {
    const strong = STRONG[t.id];
    assert.ok(strong, `${t.id}: has a strong sample`);
    const fails = writingChecks(t, strong).filter((c) => !c.ok);
    assert.deepEqual(
      fails.map((c) => c.id),
      [],
      `${t.id}: strong sample passes every line`,
    );
    assert.equal(writingComplete(t, strong), true);
    assert.equal(writingComplete(t, {}), false, `${t.id}: empty is not complete`);
    for (const c of writingChecks(t, {}))
      assert.ok(c.en && c.es, `${t.id}: bilingual checklist line ${c.id}`);
    assert.ok(writingFields(t).length >= 1);
  }
  const claim = T35.find((t) => t.id === "g35-write-claim");
  assert.equal(
    fromSource("My opinion is that recess is great fun.", claim.source.join(" ")),
    false,
    "made-up evidence is not from the text",
  );
  const bbs = T35.find((t) => t.id === "g35-write-bbs");
  assert.equal(
    writingComplete(bbs, { because: "it is fun", but: "it is fun", so: "it is fun" }),
    false,
    "three identical endings do not pass",
  );
  const app = T35.find((t) => t.id === "g35-write-appositive");
  assert.equal(
    writingComplete(app, {
      phrase: "a brave leader",
      final: "Harriet Tubman a brave leader led many people to freedom.",
    }),
    false,
    "no commas, no pass",
  );
  assert.equal(
    writingChecks(app, {
      phrase: "a brave leader",
      final: "I read about Harriet Tubman, a brave leader.",
    }).find((c) => c.id === "close").ok,
    true,
    "an appositive can end the sentence",
  );
});

test("wrapLabel keeps lines short", () => {
  assert.deepEqual(wrapLabel("Cup in the shade by the door", 12), [
    "Cup in the",
    "shade by the",
    "door",
  ]);
  assert.equal(wrapLabel("a b c d e f g h i j k l m n o p", 3, 2).length, 2);
});
