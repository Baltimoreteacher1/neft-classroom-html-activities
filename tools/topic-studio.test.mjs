// Topic Studio (/topic-studio): topic matching, deterministic assembly, bilingual templates, no "(add Spanish)" on
// student or family output, the no-match path, and a share link that carries only topic, band, KLU and words.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

const LAB = join(REPO_ROOT, "access-practice-lab");
const readJson = (p) => JSON.parse(readFileSync(join(LAB, p), "utf8"));
const m = await import(join(LAB, "src/topic-studio/model.js"));
const parts = await import(join(LAB, "src/topic-studio/parts.js"));
const { makeI18n } = await import(join(LAB, "src/i18n.js"));
const { toHtml } = await import(join(LAB, "src/util.js"));
const { practiceHref } = await import(join(LAB, "src/subjects/model.js"));

const table = readJson("content/topic-studio/topics.json");
const templates = readJson("content/topic-studio/templates.json");
const subjectsIndex = readJson("content/subjects-index.json");
const u35 = readJson("content/units/g3-5.json");
const u68 = readJson("content/units/g6-8.json");
const lexicon = m.buildLexicon({
  glossary: readJson("content/glossary.json"),
  units: [u35, u68],
  subjectsIndex,
});
const data = { table, templates, subjectsIndex, lexicon, unitsByBand: { "3-5": u35, "6-8": u68 } };
const build = (input) => m.buildLesson(input, data);
const hrefFor = (item) => practiceHref("/access-practice-lab", item, item.band);
const unitHref = (u) => `/access-practice-lab/units/${u.id}?grades=${u.band}`;
const kindLabel = (item) => item.kind;
const renderAll = (I, lesson, edit) =>
  [
    toHtml(parts.lessonHTML(I, lesson, { edit, hrefFor, kindLabel, unitHref, templates })),
    ...parts.projectorSlides(I, lesson, templates).map((s) => toHtml(s.title) + toHtml(s.body)),
    toHtml(parts.familyCardHTML(lesson)),
    toHtml(
      parts.printHTML(lesson, { templates, hrefFor, unitHref, origin: "https://example.test" }),
    ),
  ].join("\n");

const CASES = [
  ["photosynthesis", "3-5", "science", "photosynthesis"],
  ["The Water Cycle", "2-3", "science", "water-cycle"],
  ["fractions on a number line", "3-5", "math", "fractions"],
  ["the American Revolution", "6-8", "social-studies", "american-revolution"],
  ["Community Helpers", "K-1", "social-studies", "community"],
  ["opinion writing", "6-8", "ela", "opinion-writing"],
  ["phases of the moon", "3-5", "science", "space"],
  ["Ancient Egypt", "6-8", "social-studies", "ancient-civilizations"],
  ["multiplying fractions", "3-5", "math", "fractions"],
  ["states of matter", "2-3", "science", "matter"],
  ["rocks and minerals", "3-5", "science", "earth-surface"],
  ["adding three-digit numbers", "2-3", "math", "add-subtract"],
  ["character traits in Charlotte's Web", "3-5", "ela", "story-elements"],
  ["the solar system", "6-8", "science", "space"],
  ["plants", "K-1", "science", "plant-life-cycle"],
  ["Food webs", "6-8", "science", "food-chains"],
  ["area and perimeter", "3-5", "math", "area-perimeter"],
  ["voting and elections", "6-8", "social-studies", "government"],
  ["main idea and details", "2-3", "ela", "main-idea"],
  ["ratios and unit rates", "6-8", "math", "ratios"],
  ["the Civil War", "6-8", "social-studies", null],
  ["la fotosíntesis", "3-5", "science", "photosynthesis"],
];

test("topics land on the right subject across subjects and bands", () => {
  assert.ok(CASES.length >= 15);
  for (const [topic, band, subject, topicId] of CASES) {
    const lesson = build({ topic, band });
    assert.equal(lesson.subject, subject, `${topic} → ${subject}`);
    assert.equal(lesson.match.topicId, topicId, `${topic} → topic ${topicId}`);
    const pool = m.BANDS.find((b) => b.id === band).labs.flatMap(
      (lab) => subjectsIndex.bands[lab]?.[subject]?.practice || [],
    );
    if (subject && pool.length)
      assert.ok(lesson.practice.length > 0, `${topic} (${band}) has lab practice`);
  }
  const bands = new Set(CASES.map((c) => c[1]));
  assert.deepEqual([...bands].sort(), [...m.BAND_IDS].sort(), "every band is covered");
});

test("the same input builds the same lesson", () => {
  for (const [topic, band] of CASES) {
    const input = { topic, band, words: m.parseWords("energy\nsunlight = luz del sol\nblorp") };
    assert.deepEqual(build(input), build(input), topic);
    assert.equal(
      JSON.stringify(build(input)),
      JSON.stringify(build(structuredClone(input))),
      topic,
    );
  }
});

test("every template string has English and Spanish", () => {
  let n = 0;
  const walk = (o, where) => {
    if (Array.isArray(o)) return o.forEach((v, i) => walk(v, `${where}[${i}]`));
    if (!o || typeof o !== "object") return;
    if ("en" in o) {
      n++;
      assert.ok(String(o.en).trim(), `${where}: English`);
      assert.ok(String(o.es ?? "").trim(), `${where}: Spanish`);
      assert.notEqual(o.es, o.en, `${where}: Spanish is not a copy`);
      assert.equal(o.en.includes("{topic}"), o.es.includes("{topic}"), `${where}: {topic} in both`);
      return;
    }
    for (const [k, v] of Object.entries(o)) walk(v, `${where}.${k}`);
  };
  walk(templates, "templates");
  assert.ok(n > 100, `${n} pairs checked`);
  for (const k of m.KLUS) {
    const t = templates.klus[k];
    for (const key of [
      "name",
      "kid",
      "goal",
      "warmupStep",
      "talk",
      "frames",
      "mini",
      "write",
      "check",
      "family",
    ])
      assert.ok(t[key], `${k}.${key}`);
    for (const set of ["early", "upper"])
      for (const s of m.SUPPORT_IDS)
        assert.ok(t.frames[set][s].length >= 2, `${k} ${set} ${s} frames`);
  }
  for (const id of m.SUBJECT_IDS)
    assert.ok(table.subjects[id].name.en && table.subjects[id].name.es, id);
});

test("every suggested word comes from the site's library with Spanish", () => {
  for (const topic of table.topics) {
    assert.ok(m.SUBJECT_IDS.includes(topic.subject), topic.id);
    assert.ok(m.KLUS.includes(topic.klu), topic.id);
    for (const w of topic.words) {
      const hit = lexicon.get(w);
      assert.ok(hit?.es, `${topic.id}: "${w}" has Spanish in the library`);
    }
  }
});

test("library words fill meaning and Spanish; the teacher's Spanish wins", () => {
  const lesson = build({
    topic: "photosynthesis",
    words: m.parseWords("chlorophyll\nleaves\nsunlight = sol"),
  });
  const [c, l, s] = lesson.words;
  assert.ok(c.def && c.es && c.esFrom === "library");
  assert.equal(l.es, "hojas", "leaves is the plant part, not the verb");
  assert.equal(s.es, "sol");
  assert.equal(s.esFrom, "teacher");
  assert.equal(m.parseWords("a, b, c, d, e, f, g, h, i, j, k, l").length, m.MAX_WORDS);
});

test('"(add Spanish)" shows only in the teacher edit view', () => {
  const lesson = build({
    topic: "zorbles",
    words: m.parseWords("zorble\nflimwhack\nquandary-ish"),
  });
  assert.ok(lesson.words.every((w) => !w.es));
  for (const mode of ["en", "es", "bi"]) {
    const I = makeI18n(mode);
    assert.ok(
      !renderAll(I, lesson, false).includes(parts.ADD_SPANISH),
      `${mode}: none in read, projector, family, print`,
    );
    assert.ok(
      toHtml(
        parts.lessonHTML(I, lesson, { edit: true, hrefFor, kindLabel, unitHref, templates }),
      ).includes(parts.ADD_SPANISH),
      `${mode}: edit view asks for it`,
    );
  }
});

test("a topic that matches nothing still builds a whole lesson and says so", () => {
  const lesson = build({
    topic: "blorptastic zang",
    band: "6-8",
    words: m.parseWords("wibble\nzonk\nfrap"),
  });
  assert.equal(lesson.match.via, "none");
  assert.equal(lesson.subject, null);
  assert.deepEqual(lesson.practice, []);
  assert.equal(lesson.unit, null);
  assert.ok(
    lesson.warmup.steps.length &&
      lesson.talk.prompt.en &&
      lesson.mini.steps.length &&
      lesson.write.prompt.en,
  );
  assert.ok(
    lesson.family.intro.es.includes("blorptastic zang"),
    "topic inserted as given in Spanish",
  );
  const I = makeI18n("en");
  const out = renderAll(I, lesson, false);
  assert.ok(!/undefined|null|NaN|\{topic\}/.test(out), "no template leaks");
  const sources = toHtml(parts.sourcesHTML(I, lesson, { en: "", es: "" }));
  assert.match(sources, /data-ts-sources="none"/);
  assert.match(sources, /Nothing in the site(&#39;|')s library matched/);
  // The teacher may still pick a subject to bring in practice.
  assert.ok(
    build({ topic: "blorptastic zang", band: "6-8", subject: "science" }).practice.length > 0,
  );
  // Words alone can name the subject when the topic says nothing.
  assert.equal(
    build({ topic: "Unit 4", words: m.parseWords("fraction\nnumerator\ndenominator") }).subject,
    "math",
  );
});

test("the share link holds only topic, band, KLU and words", () => {
  const input = {
    topic: "the water cycle",
    band: "2-3",
    klu: "Explain",
    subject: "science",
    edits: { goal: "x" },
    student: "Ana",
    words: [
      { term: "evaporation", es: "evaporación" },
      { term: "cloud", es: "" },
    ],
  };
  const q = new URLSearchParams(m.encodeShare(input));
  assert.deepEqual([...new Set(q.keys())].sort(), ["band", "klu", "topic", "w"]);
  for (const k of q.keys()) assert.ok(m.SHARE_KEYS.includes(k), k);
  const back = m.decodeShare(`?${q}`);
  assert.deepEqual(back, m.normalizeInput({ ...input, subject: "" }));
  assert.equal(m.decodeShare("?grades=3-5"), null);
  const hostile = m.decodeShare("?topic=%3Cscript%3Ealert(1)%3C%2Fscript%3E&band=9-12&klu=Hack");
  assert.ok(!hostile.topic.includes("<"));
  assert.equal(hostile.band, "3-5");
  assert.equal(hostile.klu, "");
});

test("edits apply by path and editing English drops a lesson line's Spanish gloss", () => {
  const lesson = m.applyEdits(build({ topic: "magnets" }), {
    "talk.prompt": "Talk!",
    "family.intro~es": "Hola.",
  });
  assert.equal(lesson.talk.prompt.en, "Talk!");
  assert.equal(lesson.talk.prompt.es, "");
  assert.equal(lesson.family.intro.es, "Hola.");
  assert.ok(lesson.family.intro.en.includes("magnets"));
  assert.equal(lesson.edited, 2);
});

test("practice links point at items in the subject index; KLU follows the topic and the teacher's choice", () => {
  const lesson = build({ topic: "photosynthesis", band: "3-5" });
  assert.equal(lesson.klu, "Explain");
  assert.equal(build({ topic: "photosynthesis", band: "3-5", klu: "Argue" }).klu, "Argue");
  const ids = new Set(subjectsIndex.bands["3-5"].science.practice.map((p) => p.id));
  for (const item of lesson.practice) {
    assert.ok(ids.has(item.id), item.id);
    assert.match(hrefFor(item), /^\/access-practice-lab\/.+\?grades=3-5$/);
  }
  assert.ok(lesson.unit && lesson.unit.id === "growing-things", "the plants unit is offered");
  const k1 = build({ topic: "community helpers", band: "K-1" });
  assert.ok(k1.early && k1.practice.every((p) => ["K", "1"].includes(p.band)));
});

test("word meanings are editable; the check note shows only in the edit view", () => {
  const input = { topic: "light and sound", words: m.parseWords("light\nshadow\nzorble") };
  const plain = build(input);
  assert.equal(plain.words[0].defFrom, "library");
  const lesson = m.applyEdits(build(input), {
    [`word:${m.wordKey("light")}`]: "energy that lets us see",
    [`word:${m.wordKey("zorble")}`]: "a made-up word",
  });
  assert.equal(lesson.words[0].def, "energy that lets us see");
  assert.equal(lesson.words[0].defFrom, "teacher");
  assert.equal(lesson.words[2].def, "a made-up word");
  assert.equal(lesson.edited, 2);
  const I = makeI18n("en");
  const editView = toHtml(
    parts.lessonHTML(I, plain, { edit: true, hrefFor, kindLabel, unitHref, templates }),
  );
  assert.match(editView, /data-ts-word-def="light"/);
  assert.match(editView, /Check this meaning/);
  assert.ok(
    !renderAll(I, plain, false).includes("Check this meaning"),
    "not on read, projector, family or print",
  );
  const edited = toHtml(
    parts.lessonHTML(I, lesson, { edit: true, hrefFor, kindLabel, unitHref, templates }),
  );
  assert.equal(
    (edited.match(/data-ts-check-meaning/g) || []).length,
    1,
    "only the unedited library meaning (shadow) is flagged",
  );
  assert.ok(
    toHtml(parts.printHTML(lesson, { templates, hrefFor, unitHref })).includes(
      "energy that lets us see",
    ),
  );
});
