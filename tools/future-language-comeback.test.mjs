// Words that come back (comeback.js) and Lines I kept (keep-lines.js): the lab's memory between missions.
// Pure rules first; then the markup over every mission, in English, Spanish and bilingual.
import assert from "node:assert/strict";
import test from "node:test";

import { ALL_MISSIONS, missionById } from "../access-practice-lab/src/future-language/catalog.js";
import {
  bringBack,
  COMEBACK_KEY,
  cleanComeback,
  comebackCardHTML,
  dueWords,
  GAPS_MS,
  gapFor,
  listenText,
  loadComeback,
  MAX_DUE,
  nextGapText,
  postponeComeback,
  STAGE_MAX,
  saveComeback,
  seedComeback,
  sentenceUses,
  waitingCount,
} from "../access-practice-lab/src/future-language/comeback.js";
import {
  addLine,
  cleanLines,
  dropLine,
  hasLine,
  LINES_KEY,
  linesHTML,
  lineToKeep,
  loadLines,
  MAX_LINES,
  saveLines,
} from "../access-practice-lab/src/future-language/keep-lines.js";
import { makeI18n } from "../access-practice-lab/src/i18n.js";
import { toHtml } from "../access-practice-lab/src/util.js";

const NOW = Date.UTC(2026, 11, 12, 15, 0, 0);
const mission = missionById("fw35-transit-hub");
const memoryStore = () => {
  const map = new Map();
  return { map, read: (k) => map.get(k) ?? null, write: (k, v) => map.set(k, v) };
};

test("a damaged or unknown record becomes an empty queue, never a broken page", () => {
  assert.deepEqual(cleanComeback(null), { v: 1, words: {} });
  assert.deepEqual(cleanComeback({ words: "no" }), { v: 1, words: {} });
  assert.deepEqual(cleanComeback({ words: { x: null, y: { word: "", missionId: "m", due: 1 } } }), {
    v: 1,
    words: {},
  });
  const cleaned = cleanComeback({
    words: {
      landmark: { word: "landmark", missionId: "fw35-transit-hub", stage: 99, due: NOW },
      " ": { word: "landmark", missionId: "other", due: NOW },
      broken: { word: "elevator", missionId: "fw35-transit-hub", due: "soon" },
    },
  });
  assert.deepEqual(cleaned.words.landmark, {
    word: "landmark",
    missionId: "fw35-transit-hub",
    stage: STAGE_MAX,
    due: NOW,
  });
  assert.equal(Object.keys(cleaned.words).length, 1);
});

test("a mission's words join the queue and a second test never moves a due date", () => {
  const seeded = seedComeback({ v: 1, words: {} }, mission, NOW);
  const words = mission.vocabulary.map((v) => v.word);
  assert.deepEqual(
    Object.values(seeded.words)
      .map((w) => w.word)
      .sort(),
    words.slice().sort(),
  );
  for (const entry of Object.values(seeded.words)) {
    assert.equal(entry.stage, 0);
    assert.equal(entry.due, NOW + gapFor(0));
    assert.equal(entry.missionId, mission.id);
  }
  const later = seedComeback(seeded, mission, NOW + 60_000);
  assert.deepEqual(
    later.words,
    seeded.words,
    "the same mission must not push its words further away",
  );
  assert.equal(waitingCount(seeded), words.length);
});

test("words become due on their gap and never more than three arrive at once", () => {
  const seeded = seedComeback({ v: 1, words: {} }, mission, NOW);
  const early = dueWords(seeded, { now: NOW + gapFor(0) - 1, missionFor: missionById });
  assert.equal(early.length, 0, "nothing is due before its gap");
  const due = dueWords(seeded, { now: NOW + gapFor(0), missionFor: missionById });
  assert.equal(due.length, MAX_DUE);
  assert.ok(
    due.every((w) => w.vocab && w.missionTitle?.en),
    "every due word carries its meaning and mission",
  );
  // A word whose mission is gone, or no longer defines the word, is dropped rather than shown without meaning.
  assert.equal(dueWords(seeded, { now: NOW + gapFor(0), missionFor: () => null }).length, 0);
});

test("bringing a word back moves it further away each time, up to a week", () => {
  const seeded = seedComeback({ v: 1, words: {} }, mission, NOW);
  const key = Object.keys(seeded.words)[0];
  let store = bringBack(seeded, key, NOW);
  assert.equal(store.words[key].stage, 1);
  assert.equal(store.words[key].due, NOW + GAPS_MS[1]);
  for (let i = 0; i < 6; i++) store = bringBack(store, key, NOW);
  assert.equal(store.words[key].stage, STAGE_MAX);
  assert.equal(store.words[key].due, NOW + GAPS_MS[GAPS_MS.length - 1]);
  assert.equal(
    bringBack(store, "no-such-word").words[key].stage,
    STAGE_MAX,
    "an unknown key changes nothing",
  );
});

test("'Not now' keeps the word but moves it out of the way for five minutes", () => {
  const seeded = seedComeback({ v: 1, words: {} }, mission, NOW);
  const key = Object.keys(seeded.words)[0];
  const later = postponeComeback(seeded, key, NOW);
  assert.equal(later.words[key].stage, 0);
  assert.equal(later.words[key].due, NOW + gapFor(0));
  assert.equal(dueWords(later, { now: NOW, missionFor: missionById }).length, 0);
});

test("the sentence check is plain: the word is there and it is a sentence", () => {
  const vocab = mission.vocabulary.find((v) => !v.word.includes(" "));
  assert.ok(vocab, "a single-word mission word to check with");
  assert.equal(sentenceUses("", vocab).used, false);
  assert.equal(sentenceUses(vocab.word, vocab).long, false, "one word is not a sentence");
  const ok = sentenceUses(`I use the ${vocab.word} every day.`, vocab);
  assert.deepEqual({ used: ok.used, long: ok.long }, { used: true, long: true });
  const plural = sentenceUses(`The ${vocab.word}s help me find my way.`, vocab);
  assert.equal(plural.used, true, "a listed or inflected form counts");
  if (vocab.aliases?.length) {
    const alias = sentenceUses(`We need a ${vocab.aliases[0]} right here now.`, vocab);
    assert.equal(alias.used, true);
  }
});

test("the queue survives a save and load, and a blocked write never throws", () => {
  const s = memoryStore();
  const seeded = seedComeback({ v: 1, words: {} }, mission, NOW);
  assert.equal(saveComeback(seeded, s.write), true);
  assert.deepEqual(loadComeback(s.read), seeded);
  assert.equal(s.map.has(COMEBACK_KEY), true);
  const blocked = () => {
    throw new Error("storage blocked");
  };
  assert.equal(saveComeback(seeded, blocked), false);
});

test("the hub card is calm: one word, one sentence box, a plain meaning and no score", () => {
  const due = dueWords(seedComeback({ v: 1, words: {} }, mission, NOW), {
    now: NOW + gapFor(0),
    missionFor: missionById,
  });
  for (const mode of ["en", "es", "bi"]) {
    const I = makeI18n(mode);
    const out = toHtml(comebackCardHTML(I, due));
    assert.match(out, /data-fl-comeback/);
    assert.match(out, /data-fl-cb-check="/);
    assert.match(out, /data-fl-cb-input/);
    assert.match(out, /data-fl-cb-later="/);
    assert.ok(!out.includes("undefined"), mode);
    assert.ok(!/%|puntos/i.test(out.replace(/aria-[a-z]+="[^"]*"/g, "")), "no score on the card");
    if (mode === "en") assert.match(out, /Nothing here is scored/);
    assert.equal((out.match(/data-fl-cb-input/g) || []).length, 1, "one word at a time");
    assert.ok(out.includes(due[0].vocab.word));
  }
  const done = toHtml(
    comebackCardHTML(makeI18n("en"), [], { done: { word: due[0].vocab.word, next: "tomorrow" } }),
  );
  assert.match(done, /Back: “/);
  assert.ok(!done.includes("data-fl-cb-input"), "the finished state asks for nothing");
});

test("the listening text teaches the word, not just the sound", () => {
  const vocab = mission.vocabulary[0];
  assert.ok(listenText(vocab).startsWith(vocab.word));
  assert.ok(listenText(vocab).includes(vocab.def.en));
  assert.match(nextGapText(1, makeI18n("en")), /tomorrow/);
  assert.match(nextGapText(2, makeI18n("es")), /tres días/);
});

test("every mission can seed, fall due and draw its card in every language mode", () => {
  for (const m of ALL_MISSIONS) {
    const seeded = seedComeback({ v: 1, words: {} }, m, NOW);
    assert.equal(waitingCount(seeded), m.vocabulary.length, m.id);
    const due = dueWords(seeded, { now: NOW + GAPS_MS[0], missionFor: missionById });
    assert.ok(due.length >= 1, m.id);
    for (const v of m.vocabulary) assert.ok(v.def?.en, `${m.id}: ${v.word} has no meaning to show`);
    for (const mode of ["en", "es", "bi"]) {
      assert.ok(!toHtml(comebackCardHTML(makeI18n(mode), due)).includes("undefined"), m.id);
    }
  }
});

// ── Lines I kept ─────────────────────────────────────────────────────────────────────────────────
test("kept lines are cleaned, kept newest first, deduplicated and capped", () => {
  assert.deepEqual(cleanLines(null), { v: 1, lines: [] });
  assert.deepEqual(
    cleanLines({ lines: [{ missionId: "", text: "x" }, { missionId: "a", text: "  " }, 7] }),
    {
      v: 1,
      lines: [],
    },
  );
  let store = { v: 1, lines: [] };
  store = addLine(store, { missionId: "a", text: "First line.", at: "2026-01-01T00:00:00Z" });
  store = addLine(store, { missionId: "b", text: "Second line.", at: "2026-01-02T00:00:00Z" });
  assert.deepEqual(
    store.lines.map((l) => l.text),
    ["Second line.", "First line."],
  );
  store = addLine(store, { missionId: "a", text: "First line.", at: "2026-01-03T00:00:00Z" });
  assert.equal(store.lines.length, 2, "the same line is kept once");
  assert.equal(store.lines[0].text, "First line.");
  for (let i = 0; i < MAX_LINES + 4; i++)
    store = addLine(store, { missionId: "a", text: `Line ${i}.` });
  assert.equal(store.lines.length, MAX_LINES);
  store = dropLine(store, "Line 3.");
  assert.equal(hasLine(store, "Line 3."), false);
  assert.equal(hasLine(store, store.lines[0].text), true);
});

test("the line to keep is the one on screen, and never an empty box", () => {
  assert.equal(lineToKeep({}, ""), "");
  assert.equal(lineToKeep({ draft: "first try" }, ""), "first try");
  assert.equal(lineToKeep({ draft: "first try", revisedDraft: "better try" }, ""), "better try");
  assert.equal(
    lineToKeep({ draft: "first try", revisedDraft: "better try" }, "new place"),
    "new place",
  );
});

test("saving lines never throws when the device refuses to store", () => {
  const s = memoryStore();
  const store = addLine(
    { v: 1, lines: [] },
    { missionId: mission.id, text: "We should go up in the elevator." },
  );
  assert.equal(saveLines(store, s.write), true);
  assert.deepEqual(loadLines(s.read), store);
  assert.equal(s.map.has(LINES_KEY), true);
  assert.equal(
    saveLines(store, () => {
      throw new Error("blocked");
    }),
    false,
  );
});

test("the Passport lists kept lines with their mission, in every language mode", () => {
  const store = addLine(
    { v: 1, lines: [] },
    {
      missionId: mission.id,
      text: "Grandma Rosa should take the elevator because she cannot use the stairs.",
    },
  );
  for (const mode of ["en", "es", "bi"]) {
    const out = toHtml(linesHTML(makeI18n(mode), store, missionById));
    assert.match(out, /fl-kept/);
    assert.match(out, /data-fl-drop-line="/);
    assert.ok(out.includes("Grandma Rosa should take the elevator"));
    assert.ok(
      out.includes(mission.title.en) || out.includes(mission.title.es),
      `${mode}: the kept line names its mission`,
    );
    assert.ok(!out.includes("undefined"), mode);
  }
  assert.equal(
    toHtml(linesHTML(makeI18n("en"), { v: 1, lines: [] }, missionById)),
    "",
    "nothing kept, nothing shown",
  );
});
