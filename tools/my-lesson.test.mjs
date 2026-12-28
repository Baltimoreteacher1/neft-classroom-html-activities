// The student lesson made from a teacher's own lesson (access-practice-lab/src/my-lesson/) and the teacher kit that makes
// it (access-teacher/classroom/). Pins: the lesson survives its link and its QR spelling exactly; a link cannot smuggle
// anything in; Sol reacts to language and never judges facts; saved work and saved lessons are read defensively; and the
// kit never overwrites what a teacher typed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  LINKS,
  linkSentence,
  mapSpots,
  missingMove,
  notesFrom,
  solReply,
  uses,
  workText,
} from "../access-practice-lab/src/my-lesson/engine.js";
import { USES } from "../access-practice-lab/src/my-lesson/frames.js";
import {
  cleanLesson,
  codeInHash,
  decodeLesson,
  encodeLesson,
  lessonHref,
  lessonId,
  questionFor,
  readLesson,
  scanHref,
} from "../access-practice-lab/src/my-lesson/lesson.js";
import { packCode } from "../access-practice-lab/src/quick-builder/codec.js";
import { buildLexicon } from "../access-practice-lab/src/topic-studio/model.js";
import { studentLinks } from "../access-practice-lab/src/topic-studio/student.js";
import { wordRows, wordsForTopic } from "../access-teacher/classroom/lesson-words.js";
import {
  MAX_SAVED,
  readSaved,
  savedId,
  withoutSaved,
  withSaved,
  writeSaved,
} from "../access-teacher/classroom/saved-lessons.js";
import { lessonLinks, readyHTML } from "../access-teacher/classroom/student-lesson.js";

const memory = new Map();
globalThis.localStorage ??= {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, v) => memory.set(k, String(v)),
  removeItem: (k) => memory.delete(k),
};
const { cleanWork, addDraft } = await import("../access-practice-lab/src/my-lesson/store.js");

const words = [
  { w: "chlorophyll", m: "the green part of a plant that takes in light", s: "clorofila" },
  { w: "glucose", m: "a kind of sugar", s: "glucosa" },
  { w: "sunlight", m: "", s: "" },
  { w: "carbon dioxide", m: "", s: "dióxido de carbono" },
];
const form = {
  grade: "5",
  topic: "photosynthesis",
  question: "How do plants make their own food?",
  use: "explain",
  words,
};
const lesson = cleanLesson(form).lesson;
const hashOf = (href) => new URL(href, "https://x.org").hash;

test("a lesson comes back from its link, its board link and its QR spelling exactly as the teacher made it", async () => {
  const code = await encodeLesson(lesson);
  for (const href of [lessonHref(code), lessonHref(code, { board: true }), scanHref(code)])
    assert.deepEqual(await decodeLesson(codeInHash(hashOf(href))), lesson, href.slice(0, 60));
  assert.match(scanHref(code), /#n=\d+$/, "the QR spelling is digits only");
  assert.equal(
    new URL(lessonHref(code), "https://x.org").search,
    "",
    "nothing about the lesson is sent to a server",
  );
});

test("the plain spelling (a browser without compression) also survives the digits", async () => {
  const keep = globalThis.CompressionStream;
  globalThis.CompressionStream = undefined;
  try {
    const code = await encodeLesson(lesson);
    assert.equal(code[0], "p");
    assert.equal(codeInHash(hashOf(scanHref(code))), code);
  } finally {
    globalThis.CompressionStream = keep;
  }
});

test("a damaged, foreign or oversized link opens nothing", async () => {
  const code = await encodeLesson(lesson);
  for (const hash of [
    "",
    "#",
    "#l=",
    "#l=zzzz",
    "#s=zabc",
    "#n=123",
    `#n=${"9".repeat(200)}`,
    `#n=${"0".repeat(40)}`,
    `#n=${"1".repeat(4000)}`,
    `#l=${code.slice(0, 40)}`,
  ])
    assert.equal(await decodeLesson(codeInHash(hash)), null, hash.slice(0, 20));
  assert.equal(await decodeLesson(await packCode([1, "5", 1, "x", "", "a".repeat(20_000)])), null);
});

test("the reader is strict: only what the teacher's form could have made", () => {
  const ok = { ...lesson };
  assert.deepEqual(readLesson(ok), lesson);
  for (const [why, bad] of Object.entries({
    version: { ...ok, v: 2 },
    grade: { ...ok, grade: "12" },
    use: { ...ok, use: "shout" },
    "no topic": { ...ok, topic: "" },
    "a link in the topic": { ...ok, topic: "see https://example.com" },
    "an email in the question": { ...ok, question: "write to a@b.org" },
    "a phone number in a meaning": {
      ...ok,
      words: [{ w: "x", m: "call 410 555 0199", s: "" }, ...words.slice(1)],
    },
    "too few words": { ...ok, words: words.slice(0, 2) },
    "too many words": {
      ...ok,
      words: Array.from({ length: 11 }, (_, i) => ({ w: `word ${i}`, m: "", s: "" })),
    },
    "the same word twice": { ...ok, words: [words[0], words[0], words[1]] },
    "hidden characters": { ...ok, topic: "photo\u202esynthesis" },
    "markup as a word": { ...ok, words: [{ w: "<img src=x>", m: "", s: "" }, ...words] },
  }))
    assert.equal(readLesson(bad), null, why);
  assert.deepEqual(Object.keys(readLesson({ ...ok, extra: 1 })).sort(), [
    "grade",
    "question",
    "topic",
    "use",
    "v",
    "words",
  ]);
});

test("the teacher's form drops what cannot be shared, says so, and keeps the rest", () => {
  const { lesson: out, problems } = cleanLesson({
    ...form,
    words: [
      ...words,
      { w: "a@b.org", m: "", s: "" },
      { w: "stoma", m: "see www.example.com", s: "" },
    ],
  });
  assert.equal(out.words.length, 5);
  assert.equal(out.words.at(-1).m, "", "a meaning with a link is left out");
  assert.equal(problems.length, 2);
  const few = cleanLesson({ ...form, topic: " ", words: words.slice(0, 1) });
  assert.equal(few.lesson, null);
  assert.deepEqual(
    few.problems.map((p) => p.field),
    ["topic", "words"],
  );
});

test("the same lesson has one id, so a link opened twice finds the saved work; a changed lesson has another", () => {
  assert.equal(lessonId(lesson), lessonId(structuredClone(lesson)));
  assert.notEqual(lessonId(lesson), lessonId({ ...lesson, question: "" }));
  assert.equal(questionFor(lesson), form.question);
  for (const u of USES)
    assert.match(questionFor({ ...lesson, question: "", use: u.id }), /^\p{Lu}.*\?$/u, u.id);
});

test("Sol reacts to the language that is there: words, length, the job of the language use, then an unused new word", () => {
  const say = (text, opts) => solReply(lesson, text, opts).kind;
  assert.equal(say(""), "empty");
  assert.equal(say("Plants are green and they grow in the garden near my school."), "words");
  assert.equal(say("Sunlight is good."), "more");
  assert.equal(
    say("Chlorophyll is in the leaf and sunlight is on the leaf and glucose is there."),
    "move",
  );
  const good =
    "Chlorophyll takes in sunlight because the plant needs energy. Then the plant makes glucose.";
  assert.equal(say(good), "clear");
  const reply = solReply(lesson, good, { fresh: ["carbon dioxide"] });
  assert.equal(reply.kind, "word");
  assert.equal(
    reply.word,
    "carbon dioxide",
    "a word the student marked as new is asked about first",
  );
});

test("each language use asks for its own move", () => {
  assert.equal(missingMove("argue", "The river is dirty."), "claim");
  assert.equal(missingMove("argue", "I think the city should clean the river."), "reason");
  assert.equal(missingMove("argue", "I think the city should clean it because fish die."), "");
  assert.equal(missingMove("compare", "Both are planets."), "different");
  assert.equal(missingMove("compare", "Both are planets, but Mars is cold."), "");
  assert.equal(missingMove("narrate", "The egg hatches."), "order");
  assert.equal(missingMove("narrate", "First the egg hatches. Then the caterpillar eats."), "");
});

test("Sol never judges facts, spelling or accent, and never gives a score", () => {
  const lines = [
    "",
    "x",
    "Sunlight.",
    "Chlorophyll eats glucose because sunlight is a dog and the sky is loud today.",
    "Both sunlight and glucose are green.",
  ].flatMap((t) => USES.map((u) => solReply({ ...lesson, use: u.id }, t).line.join(" ")));
  for (const line of lines)
    assert.doesNotMatch(
      line,
      /\b(wrong|incorrect|right answer|correct|true|false|score|points?|percent|level|spell|grammar|accent)\b/i,
      line,
    );
});

test("notes hold the student's own sentences, and plural or singular forms count", () => {
  const notes = notesFrom(lesson, "Sunlight hits the leaf. Glucose is food.");
  assert.deepEqual(
    notes.map((n) => n.line),
    ["", "Glucose is food.", "Sunlight hits the leaf.", ""],
  );
  assert.ok(uses("Two planets move.", "planet") && uses("One planet moves.", "planets"));
  assert.ok(!uses("The plane moves.", "planet"));
});

test("the map keeps every word inside its box, and every use has five ways to connect two words", () => {
  for (let n = 3; n <= 10; n++)
    for (const s of mapSpots(n))
      assert.ok(s.x >= 15 && s.x <= 85 && s.y >= 6 && s.y <= 58, `${n} words`);
  for (const u of USES) assert.equal(LINKS[u.id].length, 5, u.id);
  assert.equal(linkSentence("chlorophyll", "needs", "sunlight"), "Chlorophyll needs sunlight.");
});

test("saved work is read defensively, and drafts keep the first try", () => {
  const work = cleanWork(
    {
      step: "nope",
      sort: { glucose: "new", other: "new", sunlight: "??" },
      links: [
        { a: "glucose", b: "glucose", s: "x" },
        { a: "glucose", b: "sunlight", s: "ok" },
      ],
      level: 9,
      draft: 4,
      drafts: ["a", 3, "b"],
    },
    lesson,
  );
  assert.equal(work.step, "words");
  assert.deepEqual(work.sort, { glucose: "new" });
  assert.equal(work.links.length, 1);
  assert.deepEqual([work.level, work.draft, work.drafts], ["more", "", ["a", "b"]]);
  assert.equal(cleanWork(null, lesson).step, "words");
  let w = cleanWork(null, lesson);
  for (let i = 0; i < 9; i++) w = { ...w, drafts: addDraft(w, `try ${i}`) };
  assert.equal(w.drafts[0], "try 0");
  assert.equal(w.drafts.at(-1), "try 8");
  assert.match(workText(lesson, w, form.question), /My answer:\ntry 8[^]*My first try:\ntry 0/);
});

const glossary = {
  terms: [
    { term: "glucose", def: "a sugar", es: "glucosa", esDef: "" },
    { term: "leaf", def: "a part of a plant", es: "hoja", esDef: "" },
  ],
};
test("kit: suggestions fill empty fields only; what a teacher typed or cleared stays", () => {
  const lexicon = buildLexicon({ glossary });
  const rows = wordRows("glucose, leaf, stoma", {
    lexicon,
    edits: { glucose: { m: "food for the plant" }, leaf: { s: "" } },
    unitTerms: [{ w: "leaf", m: "the flat green part", s: "hoja" }],
  });
  assert.deepEqual(
    rows.map((r) => [r.m, r.mFrom, r.s, r.sFrom]),
    [
      ["food for the plant", "you", "glucosa", "glossary"],
      ["the flat green part", "unit", "", "you"],
      ["", "", "", ""],
    ],
  );
});

test("kit: topic words come from the site's table and skip words already on the list", () => {
  const table = JSON.parse(
    readFileSync(
      new URL("../access-practice-lab/content/topic-studio/topics.json", import.meta.url),
      "utf8",
    ),
  );
  const library = { table, lexicon: buildLexicon({ glossary }) };
  const more = wordsForTopic("photosynthesis", library, ["glucose"]);
  assert.ok(
    more.includes("sunlight") && !more.includes("glucose") && !more.includes("photosynthesis"),
  );
  assert.deepEqual(wordsForTopic("zzz", library), []);
  assert.deepEqual(wordsForTopic("photosynthesis", null), []);
});

test("kit: links appear when the lesson is ready, and the page says what is missing in plain words", async () => {
  const ready = await lessonLinks({ ...form, rows: words });
  assert.equal(ready.ready, true);
  assert.deepEqual(await decodeLesson(codeInHash(hashOf(ready.student))), lesson);
  assert.deepEqual(await decodeLesson(codeInHash(hashOf(ready.scan))), lesson);
  assert.equal(readyHTML(ready), "");
  const not = await lessonLinks({ ...form, topic: "", rows: words.slice(0, 2) });
  assert.deepEqual(
    [not.ready, not.student, not.missing],
    [false, "", ["Add a topic.", "Add 3 or more key words. You have 2."]],
  );
  const odd = await lessonLinks({ ...form, rows: [...words, { w: "<b>x</b>", m: "", s: "" }] });
  assert.ok(odd.ready);
  assert.ok(!readyHTML(odd).includes("<b>") && readyHTML(odd).includes("left out"));
});

test("kit: saved lessons update in place, stay capped, and a broken store never breaks the page", () => {
  const m = new Map();
  const store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  const one = {
    grade: "5",
    topic: "Photosynthesis ",
    question: "",
    words: "a, b",
    use: "explain",
    edits: {},
    unitTerms: [],
    unit: "",
  };
  let list = withSaved([], one);
  list = withSaved(list, { ...one, topic: "photosynthesis", words: "a, b, c" });
  assert.equal(list.length, 1);
  assert.equal(list[0].words, "a, b, c");
  assert.equal(savedId(one), list[0].id);
  for (let i = 0; i < MAX_SAVED + 5; i++) list = withSaved(list, { ...one, topic: `t${i}` });
  assert.equal(list.length, MAX_SAVED);
  assert.ok(writeSaved(list, store));
  assert.equal(readSaved(store).length, MAX_SAVED);
  assert.equal(withoutSaved(list, list[0].id).length, MAX_SAVED - 1);
  m.set("accessTeacher:v1:classroomLessons", '{"x":1}');
  assert.deepEqual(readSaved(store), []);
  assert.equal(
    writeSaved(list, {
      setItem() {
        throw new Error("full");
      },
    }),
    false,
  );
});

test("Topic Studio makes the same kind of lesson from its own words", async () => {
  const input = { topic: "photosynthesis", band: "3-5" };
  const studio = { klu: "Explain", words: words.map((r) => ({ term: r.w, def: r.m, es: r.s })) };
  const links = await studentLinks(studio, input);
  const back = await decodeLesson(codeInHash(hashOf(links.student)));
  assert.deepEqual([back.topic, back.use, back.words.length], ["photosynthesis", "explain", 4]);
  assert.equal(await studentLinks({ ...studio, words: studio.words.slice(0, 2) }, input), null);
});

test("a student page never loads a file from the teacher area, and the lesson never leaves the device by itself", () => {
  for (const f of ["board", "engine", "frames", "lesson", "parts", "store", "view"]) {
    const src = readFileSync(
      new URL(`../access-practice-lab/src/my-lesson/${f}.js`, import.meta.url),
      "utf8",
    );
    assert.doesNotMatch(src, /access-teacher\/[\w/]+\.js["']/, f);
    assert.doesNotMatch(src, /\bfetch\(|sendBeacon|XMLHttpRequest/, f);
  }
});
