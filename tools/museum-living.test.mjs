#!/usr/bin/env node
// Phase II living-language foundations: character states, in-experience scaffold fading, and the Language Museum's
// exhibit rules (radio relay, revision clarity, evidence pins, word machine). Pure modules; no browser.
import assert from "node:assert/strict";
import {
  CLUE_EVIDENCE,
  MUSEUM_EXHIBITS,
  museumContent,
} from "../access-practice-lab/src/content/museum.js";
import {
  clarity,
  evidenceSentences,
  explainsChoice,
  explainsOrder,
  hopperOrder,
  isClueWord,
  MAX_RELAY,
  machineOutput,
  machineValues,
  RELAY_GRID,
  RELAY_START,
  radioSentence,
  relayArrived,
  relayGap,
  relayRocks,
  relayTarget,
  runRoute,
  SENTENCE_MIN_WORDS,
  strongClues,
  supportsAnswer,
  textTokens,
  tierOf,
  useFrame,
  usesWord,
  wordParts,
} from "../access-practice-lab/src/museum/living.js";
import {
  CHARACTER_STATES,
  characterMotionAllowed,
  EVENT_STATES,
  isCharacterState,
  STATE_LABELS,
  stateForEvent,
} from "../access-practice-lab/src/ui/character-state.js";
import {
  FADE_AFTER,
  FADE_AFTER_RESTORE,
  freshSupport,
  readSupport,
  recordAttempt,
  restoreSupport,
} from "../access-practice-lab/src/ui/support-fade.js";

let n = 0;
const test = (name, fn) => {
  fn();
  n += 1;
  console.log(`PASS ${name}`);
};

test("character: the nine authored states each have English and Spanish labels", () => {
  assert.deepEqual(CHARACTER_STATES, [
    "greet",
    "listen",
    "think",
    "clarify",
    "demonstrate",
    "revise",
    "react",
    "acknowledge",
    "conclude",
  ]);
  for (const s of CHARACTER_STATES) assert.ok(STATE_LABELS[s]?.[0] && STATE_LABELS[s]?.[1], s);
});
test("character: every event maps to a real state; unknown events keep listening", () => {
  for (const s of Object.values(EVENT_STATES)) assert.ok(isCharacterState(s), s);
  assert.equal(stateForEvent("correct"), "acknowledge");
  assert.equal(stateForEvent("miss"), "revise");
  assert.equal(stateForEvent("nonsense"), "listen");
});
test("character: calm motion or OS reduced motion stops character motion", () => {
  const doc = (v) => ({ documentElement: { getAttribute: () => v } });
  const win = (m) => ({ matchMedia: () => ({ matches: m }) });
  assert.equal(characterMotionAllowed(doc("reduce"), win(false)), false);
  assert.equal(characterMotionAllowed(doc(null), win(true)), false);
  assert.equal(characterMotionAllowed(doc(null), win(false)), true);
});

const first = { correct: true, firstTry: true, helpUsed: false };
test("fade: two help-free first tries step supports down one level, never below zero", () => {
  let s = freshSupport();
  for (let i = 0; i < FADE_AFTER - 1; i++) s = recordAttempt(s, first).support;
  const r = recordAttempt(s, first);
  assert.equal(r.change, "faded");
  assert.equal(r.support.level, 1);
  let z = r.support;
  for (let i = 0; i < 10; i++) z = recordAttempt(z, first).support;
  assert.equal(z.level, 0);
});
test("fade: opening help or needing a retry resets the streak without fading", () => {
  let s = recordAttempt(freshSupport(), first).support;
  s = recordAttempt(s, { correct: true, firstTry: true, helpUsed: true }).support;
  assert.equal(s.streak, 0);
  assert.equal(s.level, 2);
});
test("fade: two misses in a row bring one level of support back", () => {
  const low = { level: 0, streak: 0, misses: 0, restored: false };
  const a = recordAttempt(low, { correct: false });
  assert.equal(a.change, null);
  const b = recordAttempt(a.support, { correct: false });
  assert.equal(b.change, "restored");
  assert.equal(b.support.level, 1);
});
test("fade: restored supports need a longer streak before they fade again", () => {
  let s = restoreSupport();
  for (let i = 0; i < FADE_AFTER_RESTORE - 1; i++) {
    const r = recordAttempt(s, first);
    assert.equal(r.change, null);
    s = r.support;
  }
  assert.equal(recordAttempt(s, first).change, "faded");
});
test("fade: malformed stored values read as full supports", () => {
  assert.deepEqual(readSupport(null), freshSupport());
  assert.deepEqual(
    readSupport({ level: 7, streak: -1, misses: "x", restored: "yes" }),
    freshSupport(),
  );
});

const reachable = (tier, target) => {
  const rocks = relayRocks(tier);
  const seen = new Set([RELAY_START.join()]);
  const queue = [[...RELAY_START, 0]];
  while (queue.length) {
    const [x, y, d] = queue.shift();
    if (x === target[0] && y === target[1]) return d;
    for (const [dx, dy] of [
      [0, -1],
      [0, 1],
      [1, 0],
      [-1, 0],
    ]) {
      const nx = x + dx;
      const ny = y + dy;
      if (
        nx < 0 ||
        ny < 0 ||
        nx >= RELAY_GRID.cols ||
        ny >= RELAY_GRID.rows ||
        rocks.some((r) => r[0] === nx && r[1] === ny) ||
        seen.has(`${nx},${ny}`)
      )
        continue;
      seen.add(`${nx},${ny}`);
      queue.push([nx, ny, d + 1]);
    }
  }
  return -1;
};
test("relay: every buoy is reachable within one message, never on a rock or the dock", () => {
  for (const tier of ["early", "middle", "upper"])
    for (let i = 0; i < 4; i++) {
      const t = relayTarget(tier, i);
      const d = reachable(tier, t);
      assert.ok(d > 0 && d <= MAX_RELAY, `${tier} ${i} distance ${d}`);
      assert.ok(!relayRocks(tier).some((r) => r[0] === t[0] && r[1] === t[1]));
    }
});
test("relay: the boat does only what the message says and stops at edges and rocks", () => {
  assert.deepEqual(runRoute(["east", "east"]).end, [2, 3]);
  const edge = runRoute(["south"]);
  assert.equal(edge.blocked, "edge");
  assert.deepEqual(edge.end, RELAY_START);
  const rock = runRoute(["east", "north", "north"], { rocks: [[1, 2]] });
  assert.equal(rock.blocked, "rock");
  assert.deepEqual(rock.end, [1, 3]);
  assert.deepEqual(runRoute(["north"], { start: [2, 2] }).end, [2, 1]);
});
test("relay: the gap names what is still needed and arrival is exact", () => {
  assert.deepEqual(relayGap([0, 3], [2, 1]), [
    ["north", 2],
    ["east", 2],
  ]);
  assert.deepEqual(relayGap([2, 1], [2, 1]), []);
  assert.ok(relayArrived([2, 1], [2, 1]));
  assert.ok(!relayArrived([2, 2], [2, 1]));
});
test("tiers follow museumContent's band mapping", () => {
  assert.equal(tierOf("K"), "early");
  assert.equal(tierOf("1"), "early");
  assert.equal(tierOf("3-5"), "middle");
  assert.equal(tierOf("6-8"), "upper");
  for (const band of ["K", "1", "2-3", "3-5", "6-8"]) {
    const t = tierOf(band);
    const expect =
      t === "early"
        ? museumContent("K")
        : t === "middle"
          ? museumContent("3-5")
          : museumContent("6-8");
    assert.equal(museumContent(band), expect, band);
  }
});

for (const band of ["K", "3-5", "6-8"]) {
  const content = museumContent(band);
  test(`content ${band}: every clue has at least one evidence sentence that comes from its notes`, () => {
    for (const t of content.clue) {
      const ev = evidenceSentences(t.text);
      assert.ok(ev.length >= 1, t.id);
      for (const s of ev) assert.ok(t.text.includes(s), `${t.id}: ${s}`);
    }
  });
  test(`content ${band}: clarity counts in-place pieces and the answer order is fully clear`, () => {
    for (const t of content.sentence) {
      const c = clarity(t.order, t.order);
      assert.equal(c.inPlace, c.total, t.id);
      assert.ok(clarity([...t.order].reverse(), t.order).inPlace < c.total, t.id);
    }
  });
  test(`content ${band}: the word machine starts shuffled and only the right order builds the word`, () => {
    for (const t of content.words) {
      const parts = wordParts(t);
      const hop = hopperOrder(t);
      assert.deepEqual(
        [...hop].sort(),
        parts.map((_, i) => i),
        t.id,
      );
      if (parts.length > 1)
        assert.notDeepEqual(
          hop,
          parts.map((_, i) => i),
          `${t.id} hopper already in order`,
        );
      assert.equal(
        machineOutput(
          t,
          parts.map((_, i) => i),
        ).word,
        t.word,
      );
      if (parts.length > 1) assert.equal(machineOutput(t, [...parts.keys()].reverse()).ok, false);
    }
  });
}
test("clue evidence: every clue is tagged, tags point at real sentences, and at least one sentence is not evidence or all are", () => {
  const all = [
    ...museumContent("K").clue,
    ...museumContent("3-5").clue,
    ...museumContent("6-8").clue,
  ];
  assert.deepEqual(Object.keys(CLUE_EVIDENCE).sort(), all.map((t) => t.id).sort());
  for (const t of all) {
    const n = evidenceSentences(t.text).length;
    const ev = CLUE_EVIDENCE[t.id];
    assert.ok(ev.length >= 1 && ev.every((i) => Number.isInteger(i) && i >= 0 && i < n), t.id);
    for (const i of ev) assert.ok(supportsAnswer(ev, i));
    assert.equal(supportsAnswer(ev, n), false, t.id);
  }
});
test("evidence sentences keep a closing quotation mark", () => {
  assert.deepEqual(evidenceSentences("She said, 'It could be.' Then it left."), [
    "She said, 'It could be.'",
    "Then it left.",
  ]);
});
test("word workshop: a sentence needs the word as a whole word and a complete idea", () => {
  assert.equal(usesWord("redo", "redo").ok, false);
  assert.equal(usesWord("I will redo my drawing after lunch.", "redo").ok, true);
  assert.equal(usesWord("I will redoable my drawing after lunch.", "redo").ok, false);
  assert.equal(usesWord("Redo it.", "redo").ok, false);
  const short = usesWord("I redo it.", "redo");
  assert.equal(short.ok, false);
  assert.equal(short.has, true);
  assert.equal(short.words, 3);
  assert.equal(short.needed, SENTENCE_MIN_WORDS);
  assert.equal(usesWord("", "redo").ok, false);
});
test("word workshop: the Rive slots follow the machine and never light a word the machine did not build", () => {
  const task = { prefix: "re", root: "do", suffix: "", word: "redo" };
  assert.deepEqual(machineValues(task, []), {
    slotsTotal: 2,
    slot1Filled: 0,
    slot2Filled: 0,
    slot3Filled: 0,
    wordReal: false,
  });
  assert.deepEqual(machineValues(task, [1, 0]), {
    slotsTotal: 2,
    slot1Filled: 1,
    slot2Filled: 1,
    slot3Filled: 0,
    wordReal: false,
  });
  assert.equal(machineValues(task, [0, 1]).wordReal, true);
  assert.equal(machineValues(task, [0]).wordReal, false);
  assert.equal(
    machineValues({ prefix: "", root: "care", suffix: "less", word: "careless" }, [0, 1])
      .slot3Filled,
    0,
  );
  assert.equal(
    machineValues({ prefix: "un", root: "help", suffix: "ful", word: "unhelpful" }, [0, 1, 2])
      .slotsTotal,
    3,
  );
});
for (const band of ["K", "1", "2-3", "3-5", "6-8"]) {
  test(`word workshop ${band}: every word task gives the sentence frame a meaning in both languages`, () => {
    for (const t of museumContent(band).words) {
      assert.ok(t.meaning && t.esMeaning, t.id);
      const [en, es] = useFrame(t);
      assert.ok(en.includes(t.word) && en.includes(t.meaning), t.id);
      assert.ok(es.includes(t.word) && es.includes(t.esMeaning), t.id);
    }
  });
}
test("written steps: the clue explanation must cite the chosen answer and carry an idea", () => {
  assert.equal(explainsChoice("Rainy", "Rainy").ok, false);
  assert.equal(explainsChoice("I chose Rainy because the umbrella was wet.", "Rainy").ok, true);
  assert.equal(explainsChoice("I chose it because the umbrella was wet.", "Rainy").ok, false);
  assert.equal(
    explainsChoice("It was likely wet outside today.", "It was likely rainy").ok,
    false,
    "light words in the answer do not count as citing it",
  );
});
test("written steps: the workshop reason needs a short sentence", () => {
  assert.equal(explainsOrder("Because.").ok, false);
  assert.equal(explainsOrder("I put The first because a sentence names the thing.").ok, true);
});
test("written steps: the radio message must name a direction", () => {
  assert.equal(radioSentence("I told the captain where to go.").named, 0);
  assert.equal(radioSentence("I told the captain where to go.").ok, false);
  assert.equal(radioSentence("Sail east two squares, then north three squares.").ok, true);
  assert.equal(radioSentence("Navega al este y luego al norte.").ok, true);
});
for (const band of ["K", "1", "2-3", "3-5", "6-8"]) {
  test(`written steps ${band}: every clue answer has a word a student can cite`, () => {
    for (const t of museumContent(band).clue) {
      const answer = t.options[t.answer].text;
      assert.equal(
        explainsChoice(`I chose ${answer} because the notes show it.`, answer).ok,
        true,
        t.id,
      );
      assert.equal(explainsChoice("I chose it because I think so.", answer).ok, false, t.id);
    }
  });
}
test("clue hunt: notes split into words and punctuation, and only the evidence words are clues", () => {
  const text = "A child closes a wet umbrella. Water drips from the child's coat.";
  const tokens = textTokens(text);
  assert.equal(tokens.filter((t) => t.word).length, 12);
  assert.equal(
    tokens.filter((t) => !t.word).every((t) => !/\p{L}/u.test(t.text)),
    true,
  );
  assert.ok(tokens.filter((t) => !t.word).length >= 2, "spaces and stops stay plain text");
  assert.equal(tokens.map((t) => t.text).join(""), text, "the words reassemble the note");
  const strong = strongClues(text, [1]);
  assert.ok(strong.has("water") && strong.has("drips") && strong.has("child"));
  assert.equal(strong.has("umbrella"), false, "a word from another sentence is a detail");
  const of = (w) => tokens.find((t) => t.text === w);
  assert.equal(isClueWord(of("child's"), strong), true, "a possessive still finds its word");
  assert.equal(isClueWord(of("umbrella"), strong), false);
  assert.equal(isClueWord(of("."), strong), false);
  assert.equal(isClueWord(of("Water"), strong), true, "case does not matter");
});
for (const band of ["K", "3-5", "6-8"]) {
  test(`clue hunt ${band}: every clue has at least one word a student can mark`, () => {
    for (const t of museumContent(band).clue) {
      const strong = strongClues(t.text, CLUE_EVIDENCE[t.id]);
      assert.ok(strong.size >= 2, `${t.id}: needs two clue words, has ${strong.size}`);
      const tokens = textTokens(t.text);
      assert.ok(
        tokens.some((tok) => isClueWord(tok, strong)),
        t.id,
      );
    }
  });
}
test("museum still has its four exhibits (keys and stamps depend on these ids)", () => {
  assert.deepEqual(
    MUSEUM_EXHIBITS.map((e) => e.id),
    ["clue", "sentence", "listening", "words"],
  );
});
console.log(`museum-living: ${n} checks passed`);
