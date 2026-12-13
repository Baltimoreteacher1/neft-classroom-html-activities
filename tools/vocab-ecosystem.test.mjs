import assert from "node:assert/strict";
import test from "node:test";
import {
  cloze,
  dueEntries,
  entryFromFields,
  entryFromItem,
  exportBook,
  filterEntries,
  frameForBand,
  importBook,
  matchRound,
  normalizeEntry,
  normalizeItem,
  passageCoverage,
  reviewEntry,
  senseId,
  upsertEntry,
} from "../access-practice-lab/src/vocab-ecosystem/model.js";

const item = normalizeItem({
  id: "ecosystem",
  word: "ecosystem",
  partOfSpeech: "noun",
  tier: "Tier 3",
  gradeBands: ["4-5", "6-8"],
  subject: "Science",
  widaUse: "Inform",
  accessDomains: ["Reading"],
  simpleDefinition: "All the living and nonliving things in one place.",
  extendedDefinition: "A community of organisms and their environment.",
  exampleSentence: "A pond is an ecosystem.",
  spanishTranslation: "ecosistema",
  isCognate: true,
  cognateNote: "True cognate.",
  visualKey: "ecosystem",
  imageAlt: "A pond",
  morphology: {
    root: "system",
    rootMeaning: "parts together",
    wordFamily: ["ecosystem", "ecology"],
  },
  widaFrames: {
    enteringEmerging: "I see ___.",
    developingExpanding: "___ depends on ___.",
    bridgingReaching: "If ___ changes, ___.",
  },
  synonyms: ["environment"],
  forms: ["ecosystems"],
});

test("normalizeItem fills safe defaults and rejects an empty row", () => {
  assert.equal(normalizeItem({}), null);
  assert.equal(normalizeItem(null), null);
  assert.deepEqual(item.gradeBands, ["4-5", "6-8"]);
  assert.equal(item.tier, "Tier 3");
  const bare = normalizeItem({ id: "x", word: "x" });
  assert.equal(bare.subject, "ELA");
  assert.equal(bare.reviewStatus, "unverified");
  assert.deepEqual(bare.gradeBands, ["K-1", "2-3", "4-5", "6-8"]);
});

test("sense ids stay unique and readable", () => {
  assert.equal(senseId(item), "ecosystem");
  assert.equal(senseId(item, 2), "ecosystem#2");
});

test("frameForBand chooses an entering frame for K-1 and a bridging frame for 6-8", () => {
  assert.equal(frameForBand(item, "K-1"), "I see ___.");
  assert.equal(frameForBand(item, "4-5"), "___ depends on ___.");
  assert.equal(frameForBand(item, "6-8"), "If ___ changes, ___.");
});

test("entryFromItem copies the bank word and keeps the student fields empty", () => {
  const entry = entryFromItem(item, {
    source: "Science passage",
    homeLanguage: "Spanish",
    gradeBand: "4-5",
    now: 1000,
  });
  assert.equal(entry.id, "ld-ecosystem");
  assert.equal(entry.vocabId, "ecosystem");
  assert.equal(entry.homeTranslation, "ecosistema");
  assert.equal(entry.personalNote, "");
  assert.equal(entry.mastery, "new");
  assert.equal(entry.createdAtMs, 1000);
});

test("upsert keeps a personal note when the same word is saved again", () => {
  const first = entryFromItem(item, { now: 1 });
  const withNote = { ...first, personalNote: "From our pond walk", homeTranslation: "mi estanque" };
  const second = entryFromItem(item, { now: 2 });
  const list = upsertEntry([withNote], second);
  assert.equal(list.length, 1);
  assert.equal(list[0].personalNote, "From our pond walk");
  assert.equal(list[0].homeTranslation, "mi estanque");
});

test("a manual entry needs a word and starts as the student's own", () => {
  assert.equal(entryFromFields({}), null);
  const entry = entryFromFields(
    { word: "tide", simpleDefinition: "The rise and fall of the sea." },
    { now: 5 },
  );
  assert.equal(entry.word, "tide");
  assert.equal(entry.tier, "Custom");
  assert.equal(entry.subject, "My Words");
});

test("review spacing moves 1 then 3 then 7 days and reaches mastered after three correct reviews", () => {
  const day = 86400000;
  let entry = normalizeEntry({ id: "x", word: "tide" });
  entry = reviewEntry(entry, true, 0);
  assert.equal(entry.due, 1);
  assert.equal(entry.mastery, "practicing");
  entry = reviewEntry(entry, true, day);
  assert.equal(entry.due, 1 + 3);
  entry = reviewEntry(entry, true, 4 * day);
  assert.equal(entry.due, 4 + 7);
  assert.equal(entry.mastery, "mastered");
  entry = reviewEntry(entry, false, 12 * day);
  assert.equal(entry.mastery, "practicing");
  assert.equal(entry.streak, 0);
});

test("dueEntries returns the words whose day has arrived", () => {
  const today = 5 * 86400000;
  const due = dueEntries(
    [
      normalizeEntry({ id: "a", word: "a", due: 5 }),
      normalizeEntry({ id: "b", word: "b", due: 6 }),
    ],
    today,
  );
  assert.deepEqual(
    due.map((row) => row.id),
    ["a"],
  );
});

test("filterEntries searches meaning, note, translation and source", () => {
  const entries = [
    normalizeEntry({
      id: "a",
      word: "tide",
      simpleDefinition: "Sea level",
      subject: "Science",
      source: "Pond",
    }),
    normalizeEntry({
      id: "b",
      word: "vote",
      simpleDefinition: "Choose",
      subject: "Social Studies",
      source: "Civics",
    }),
  ];
  assert.equal(filterEntries(entries, { q: "sea" }).length, 1);
  assert.equal(filterEntries(entries, { subject: "Social Studies" })[0].id, "b");
  assert.equal(filterEntries(entries, { q: "pond" })[0].id, "a");
  assert.equal(filterEntries(entries, { mastery: "mastered" }).length, 0);
});

test("cloze blanks the word in its own example and has a fallback", () => {
  const entry = normalizeEntry({
    id: "a",
    word: "tide",
    exampleSentence: "The tide came in.",
    subject: "Science",
  });
  assert.match(cloze(entry), /_____ came in/);
  const noExample = normalizeEntry({ id: "b", word: "tide", subject: "Science" });
  assert.match(cloze(noExample), /_____/);
});

test("export and import round-trip the student's fields", () => {
  const entry = entryFromFields(
    {
      word: "tide",
      simpleDefinition: "Sea level",
      personalNote: "Low tide at the harbor",
      homeTranslation: "marea",
      subject: "Science",
      mastery: "practicing",
    },
    { now: 10 },
  );
  const text = exportBook([entry]);
  const { entries, error } = importBook(text, { now: 20 });
  assert.equal(error, "");
  assert.equal(entries.length, 1);
  assert.equal(entries[0].word, "tide");
  assert.equal(entries[0].personalNote, "Low tide at the harbor");
  assert.equal(entries[0].mastery, "practicing");
});

test("import rejects a file that is not our export", () => {
  assert.match(importBook("not json").error, /JSON/);
  assert.match(importBook(JSON.stringify({ hello: 1 })).error, /Living Dictionary/);
});

test("matchRound is deterministic for a seed and never repeats a word", () => {
  const entries = ["a", "b", "c", "d", "e"].map((id) =>
    normalizeEntry({ id, word: id, simpleDefinition: `meaning ${id}` }),
  );
  const first = matchRound(entries, 7);
  const again = matchRound(entries, 7);
  assert.deepEqual(
    first.map((row) => row.id),
    again.map((row) => row.id),
  );
  assert.equal(first.length, 4);
  assert.equal(new Set(first.map((row) => row.id)).size, 4);
});

test("passageCoverage names a missing featured word instead of hiding it", () => {
  const coverage = passageCoverage(
    [
      {
        id: "p",
        title: "Pond",
        sectionLabel: "Reading Studio",
        gradeBand: "4-5",
        featuredWordIds: ["ecosystem", "ghost"],
      },
    ],
    [item],
  );
  assert.equal(coverage[0].linked, 1);
  assert.deepEqual(coverage[0].missing, ["ghost"]);
});
