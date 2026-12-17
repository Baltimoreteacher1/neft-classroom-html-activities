// Topic Studio: the pure half. A content topic and a grade band in, a whole language lesson out, with no network call,
// no AI and no clock or randomness, so the same input always builds the same lesson (tools/topic-studio.test.mjs).
//
// Data it reads (the view fetches it, the test reads it from disk):
//   content/topic-studio/topics.json     authored topic → subject synonym table and suggested words per topic
//   content/topic-studio/templates.json  authored lesson templates per WIDA Key Language Use, English and Spanish
//   content/subjects-index.json          practice per lab band and subject (tools/generate-lp-subjects.mjs)
//   content/glossary.json, content/units/g<band>.json   kid-friendly definitions and Spanish for words
//
// Privacy: the share link holds only topic, band, Key Language Use and words. Nothing about students exists here.

export const KLUS = ["Narrate", "Inform", "Explain", "Argue"];
export const SUBJECT_IDS = ["science", "math", "social-studies", "ela"];
export const SUPPORT_IDS = ["starting", "growing", "expanding"];
export const MAX_WORDS = 10;
export const MAX_TOPIC = 80;
const MAX_TERM = 40;
const DEFAULT_KLU = "Inform";

/** Topic Studio grade bands and the lab content bands each one draws practice from. */
export const BANDS = [
  { id: "K-1", labs: ["K", "1"], early: true, en: "Grades K–1", es: "Grados K–1" },
  { id: "2-3", labs: ["2-3"], early: true, en: "Grades 2–3", es: "Grados 2–3" },
  { id: "3-5", labs: ["3-5"], early: false, en: "Grades 3–5", es: "Grados 3–5" },
  { id: "6-8", labs: ["6-8"], early: false, en: "Grades 6–8", es: "Grados 6–8" },
];
export const BAND_IDS = BANDS.map((b) => b.id);
export const bandInfo = (id) => BANDS.find((b) => b.id === id) || BANDS[2];

/** Sample topics for the "Try one" row. */
export const SAMPLES = [
  { topic: "photosynthesis", band: "3-5" },
  { topic: "the water cycle", band: "2-3" },
  { topic: "fractions on a number line", band: "3-5" },
  { topic: "the American Revolution", band: "6-8" },
  { topic: "community helpers", band: "K-1" },
  { topic: "opinion writing", band: "6-8" },
];

// ── text normalisation ────────────────────────────────────────────────────────
const STOP = new Set(
  "the a an of on and or in to for how what about with our my your this that unit lesson week we are is its it s el la los las de del y".split(
    " ",
  ),
);
const stem = (w) => {
  if (w.length <= 3) return w;
  if (w.endsWith("ies") && w.length > 4) return `${w.slice(0, -3)}y`;
  if (/(ses|xes|ches|shes)$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us") && !w.endsWith("is"))
    return w.slice(0, -1);
  return w;
};
const fold = (text) =>
  String(text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
/** Content tokens: folded, stop words dropped, simple plurals removed. */
export const tokens = (text) =>
  fold(text)
    .split(" ")
    .filter((w) => w && !STOP.has(w))
    .map(stem);
/** One key per word or phrase, for lookups (glossary, dedupe). */
export const wordKey = (text) => fold(text).split(" ").filter(Boolean).map(stem).join(" ");

const hasRun = (hay, needle) => {
  if (!needle.length || needle.length > hay.length) return false;
  for (let i = 0; i + needle.length <= hay.length; i++)
    if (needle.every((t, j) => hay[i + j] === t)) return true;
  return false;
};

/** Plain-text clean-up for anything a teacher types: no control characters, single spaces, a length cap. */
export const cleanText = (text, max) =>
  String(text ?? "")
    .replace(/[\u0000-\u001f\u007f<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

// ── matching ──────────────────────────────────────────────────────────────────
function scoreKeys(keys, toks) {
  let best = 0;
  for (const key of keys) {
    const kt = tokens(key);
    if (hasRun(toks, kt))
      best = Math.max(best, 10 * kt.length + (kt.length === toks.length ? 5 : 0));
  }
  return best;
}

/**
 * Match a topic against the synonym table: a named topic first, then a subject's keywords, then the teacher's words.
 * Returns { via: "topic" | "subject" | "words" | "none", topic, subject }.
 */
export function matchTopic(text, table, words = []) {
  const toks = tokens(text);
  const pickTopic = (t) => {
    let best = null;
    let bestScore = 0;
    for (const topic of table.topics) {
      const s = scoreKeys(topic.keys, t);
      if (s > bestScore) [best, bestScore] = [topic, s];
    }
    return best;
  };
  const pickSubject = (t) => {
    let best = null;
    let bestScore = 0;
    for (const id of SUBJECT_IDS) {
      const s = scoreKeys(table.subjects[id].keys, t);
      if (s > bestScore) [best, bestScore] = [id, s];
    }
    return best;
  };
  if (toks.length) {
    const topic = pickTopic(toks);
    if (topic) return { via: "topic", topic, subject: topic.subject };
    const subject = pickSubject(toks);
    if (subject) return { via: "subject", topic: null, subject };
  }
  // The topic says nothing we know ("Unit 4", a novel's title): the teacher's words may still name the subject.
  const counts = new Map();
  for (const w of words) {
    const t = tokens(w.term);
    const key = wordKey(w.term);
    const listed = table.topics.find((tp) => tp.words.some((x) => wordKey(x) === key));
    const subject = pickTopic(t)?.subject || listed?.subject || pickSubject(t);
    if (subject) counts.set(subject, (counts.get(subject) || 0) + 1);
  }
  const ranked = SUBJECT_IDS.filter((id) => counts.get(id) >= 2).sort(
    (a, b) => counts.get(b) - counts.get(a),
  );
  if (ranked.length) return { via: "words", topic: null, subject: ranked[0] };
  return { via: "none", topic: null, subject: null };
}

// ── words ─────────────────────────────────────────────────────────────────────
/**
 * Word lookup built from the site's own vocabulary: glossary first, then unit vocabulary, then subject words. An exact
 * match wins over a plural-folded one ("leaves" the plant part, not "leave" the verb). `get(term)` returns an entry.
 */
export function buildLexicon({ glossary, units = [], subjectsIndex } = {}) {
  const exact = new Map();
  const folded = new Map();
  const put = (term, entry) => {
    const left = String(term).split(" / ")[0];
    const e = { term: left, ...entry };
    const k1 = fold(left);
    const k2 = wordKey(left);
    if (k1 && !exact.has(k1)) exact.set(k1, e);
    if (k2 && !folded.has(k2)) folded.set(k2, e);
  };
  for (const t of glossary?.terms || []) put(t.term, { def: t.def || "", es: t.es || "", esDef: t.esDef || "" });
  for (const file of units)
    for (const unit of file?.units || [])
      for (const v of unit.vocab || []) put(v.term, { def: v.def?.en || "", es: v.es || "", esDef: v.def?.es || "" });
  for (const band of Object.values(subjectsIndex?.bands || {}))
    for (const subject of Object.values(band))
      for (const w of subject.words || []) put(w.term, { def: "", es: String(w.es || "").split(" / ")[0], esDef: "" });
  return {
    size: exact.size,
    get: (term) => exact.get(fold(term)) || folded.get(wordKey(term)) || null,
  };
}
const EMPTY_LEX = { size: 0, get: () => null };

/**
 * Words from the teacher's box: one per line, Spanish optional after "=" (or ":" or a tab). A line with commas and
 * no Spanish is a comma list. Duplicates drop, at most MAX_WORDS.
 */
export function parseWords(text) {
  const out = [];
  const seen = new Set();
  for (const line of String(text ?? "").split(/\r?\n/)) {
    const sep = line.match(/\s*(=|:|\t)\s*/);
    const parts = sep
      ? [[line.slice(0, sep.index), line.slice(sep.index + sep[0].length)]]
      : line.split(/[,;]/).map((w) => [w, ""]);
    for (const [termRaw, esRaw] of parts) {
      const term = cleanText(termRaw, MAX_TERM);
      const key = wordKey(term);
      if (!term || !key || seen.has(key)) continue;
      seen.add(key);
      out.push({ term, es: cleanText(esRaw, MAX_TERM) });
      if (out.length >= MAX_WORDS) return out;
    }
  }
  return out;
}

/** Back to the box format. */
export const wordsToText = (words) =>
  words.map((w) => (w.es ? `${w.term} = ${w.es}` : w.term)).join("\n");

/** Each word with the library's definition and Spanish filled in where the teacher left them out. */
export function resolveWords(words, lex) {
  return words.map((w) => {
    const hit = lex.get(w.term) || null;
    const es = w.es || hit?.es || "";
    return {
      term: w.term,
      es,
      esFrom: w.es ? "teacher" : es ? "library" : "",
      def: hit?.def || "",
      defFrom: hit?.def ? "library" : "",
      esDef: hit?.esDef || "",
      inLibrary: Boolean(hit && (hit.def || hit.es)),
    };
  });
}

/** Suggested words for a matched topic, as { term, es } from the library. */
export const suggestedWords = (topic, lex) =>
  (topic?.words || []).map((term) => {
    const hit = lex.get(term);
    return { term: hit?.term || term, es: hit?.es || "" };
  });

// ── library practice and units ────────────────────────────────────────────────
function overlap(text, toks) {
  const set = new Set(tokens(text));
  return toks.filter((t) => set.has(t)).length;
}

/** Up to `n` practice items for the subject in the band's lab bands, closest to the topic, varied in kind. */
export function pickPractice(subjectsIndex, band, subject, klu, toks, n = 4) {
  if (!subject) return [];
  const pool = [];
  for (const lab of bandInfo(band).labs)
    for (const item of subjectsIndex?.bands?.[lab]?.[subject]?.practice || [])
      pool.push({ ...item, band: lab, order: pool.length });
  const scored = pool
    .map((item) => ({ item, score: 3 * overlap(item.title, toks) + (item.keyUse === klu ? 2 : 0) }))
    .sort((a, b) => b.score - a.score || a.item.order - b.item.order);
  const picked = [];
  const kinds = new Set();
  for (const pass of [0, 1])
    for (const { item } of scored) {
      if (picked.length >= n) break;
      const kind = item.domain || item.kind;
      if (picked.includes(item) || (pass === 0 && kinds.has(kind))) continue;
      picked.push(item);
      kinds.add(kind);
    }
  return picked.map(({ order, ...item }) => item);
}

/** The thematic unit in the band that shares the most with the topic and its words, or null. */
export function pickUnit(unitsByBand, band, toks) {
  let best = null;
  let bestScore = 0;
  for (const lab of bandInfo(band).labs)
    for (const unit of unitsByBand?.[lab]?.units || []) {
      const text = [
        unit.title?.en,
        unit.tagline?.en,
        ...(unit.vocab || []).map((v) => v.term),
      ].join(" ");
      const score = overlap(text, toks);
      if (score > bestScore)
        [best, bestScore] = [
          { id: unit.id, band: lab, title: unit.title, anchor: unit.texts?.anchor?.title || null },
          score,
        ];
    }
  return bestScore >= 2 ? best : null;
}

// ── assembly ──────────────────────────────────────────────────────────────────
export function normalizeInput(input = {}) {
  return {
    topic: cleanText(input.topic, MAX_TOPIC),
    band: BAND_IDS.includes(input.band) ? input.band : "3-5",
    klu: KLUS.includes(input.klu) ? input.klu : "",
    subject: SUBJECT_IDS.includes(input.subject) ? input.subject : "",
    words: (Array.isArray(input.words) ? input.words : [])
      .map((w) => ({ term: cleanText(w?.term, MAX_TERM), es: cleanText(w?.es, MAX_TERM) }))
      .filter((w) => w.term)
      .slice(0, MAX_WORDS),
  };
}

const fillPair = (pair, topic) => ({
  en: String(pair.en).replaceAll("{topic}", topic),
  es: String(pair.es).replaceAll("{topic}", topic),
});

/**
 * Build the lesson. `data` = { table, templates, lexicon, subjectsIndex, unitsByBand }.
 * Every text field is { en, es } (the topic already filled in, exactly as typed).
 */
export function buildLesson(rawInput, data) {
  const input = normalizeInput(rawInput);
  const { table, templates } = data;
  const words = resolveWords(input.words, data.lexicon || EMPTY_LEX);
  const match = matchTopic(input.topic, table, input.words);
  const subject = input.subject || match.subject || null;
  const suggestedKlu = match.topic?.klu || (subject && table.subjects[subject]?.klu) || DEFAULT_KLU;
  const klu = input.klu || suggestedKlu;
  const t = templates.klus[klu];
  const topic = input.topic || "our topic";
  const f = (pair) => fillPair(pair, topic);
  const early = bandInfo(input.band).early;
  const frameSet = t.frames[early ? "early" : "upper"];
  const toks = [
    ...tokens(input.topic),
    ...(match.topic ? match.topic.keys.flatMap(tokens) : []),
    ...input.words.flatMap((w) => tokens(w.term)),
  ];
  const practice = pickPractice(data.subjectsIndex, input.band, subject, klu, toks);
  const unit = pickUnit(data.unitsByBand, input.band, toks);
  const libraryWords = words.filter((w) => w.inLibrary).length;
  return {
    input,
    match: { via: match.via, topicId: match.topic?.id || null, subject: match.subject },
    subject,
    klu,
    suggestedKlu,
    early,
    words,
    suggestions: match.topic ? suggestedWords(match.topic, data.lexicon || EMPTY_LEX) : [],
    goal: f(t.goal),
    warmup: {
      minutes: templates.warmup.minutes,
      steps: [...templates.warmup.steps, t.warmupStep].map(f),
    },
    talk: {
      prompt: f(t.talk),
      routine: f(templates.talkRoutine),
      frames: Object.fromEntries(SUPPORT_IDS.map((id) => [id, frameSet[id].map(f)])),
    },
    mini: {
      kind: t.mini.kind,
      title: f(t.mini.title),
      steps: t.mini.steps.map(f),
      note: f(templates.miniNote),
    },
    write: { prompt: f(t.write), checklist: [...templates.writeChecklist, t.check].map(f) },
    practice,
    unit,
    family: {
      intro: f(templates.family.intro),
      kid: f(t.kid),
      questions: t.family.map(f),
      activity: f(templates.family.activity),
      anyLanguage: f(templates.family.anyLanguage),
    },
    sources: {
      library: { practice: practice.length, words: libraryWords, unit: Boolean(unit) },
      teacher: { topic: Boolean(input.topic), words: words.length },
    },
  };
}

// ── edits ─────────────────────────────────────────────────────────────────────
/** Every editable text field of a lesson, as dotted paths to { en, es } pairs. */
export function editablePaths(lesson) {
  const paths = [
    "goal",
    "talk.prompt",
    "talk.routine",
    "write.prompt",
    "family.intro",
    "family.activity",
  ];
  lesson.warmup.steps.forEach((_, i) => paths.push(`warmup.steps.${i}`));
  for (const id of SUPPORT_IDS)
    lesson.talk.frames[id].forEach((_, i) => paths.push(`talk.frames.${id}.${i}`));
  lesson.mini.steps.forEach((_, i) => paths.push(`mini.steps.${i}`));
  lesson.write.checklist.forEach((_, i) => paths.push(`write.checklist.${i}`));
  lesson.family.questions.forEach((_, i) => paths.push(`family.questions.${i}`));
  return paths;
}
const getPath = (obj, path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);

/**
 * Apply the teacher's edits: edits[path] replaces the English, edits[`${path}~es`] the Spanish. Editing the English of
 * a lesson line drops its Spanish gloss (it would no longer match); family-card lines keep both sides, edited apart.
 */
export function applyEdits(lesson, edits = {}) {
  let count = 0;
  for (const path of editablePaths(lesson)) {
    const pair = getPath(lesson, path);
    const en = edits[path];
    const es = edits[`${path}~es`];
    if (typeof en !== "string" && typeof es !== "string") continue;
    count++;
    if (typeof en === "string") {
      pair.en = en;
      if (!path.startsWith("family.") && typeof es !== "string") pair.es = "";
    }
    if (typeof es === "string") pair.es = es;
    pair.edited = true;
  }
  // A word's kid-friendly meaning: edits[`word:<wordKey>`] replaces the library's (or fills one in).
  for (const w of lesson.words) {
    const def = edits[`word:${wordKey(w.term)}`];
    if (typeof def !== "string") continue;
    count++;
    w.def = def;
    w.defFrom = "teacher";
  }
  lesson.edited = count;
  return lesson;
}

// ── share link ────────────────────────────────────────────────────────────────
export const SHARE_KEYS = ["topic", "band", "klu", "w"];

/** Query string with only topic, band, Key Language Use and words (term|Spanish). */
export function encodeShare(input) {
  const s = normalizeInput(input);
  const q = new URLSearchParams();
  if (s.topic) q.set("topic", s.topic);
  q.set("band", s.band);
  if (s.klu) q.set("klu", s.klu);
  for (const w of s.words) q.append("w", w.es ? `${w.term}|${w.es}` : w.term);
  return q.toString();
}

/** The input a share link describes, or null when the query is not a Topic Studio link. */
export function decodeShare(search) {
  const q = new URLSearchParams(search);
  if (!q.has("topic") && !q.has("w")) return null;
  return normalizeInput({
    topic: q.get("topic") || "",
    band: q.get("band") || "",
    klu: q.get("klu") || "",
    words: q.getAll("w").map((v) => {
      const [term, es = ""] = v.split("|");
      return { term, es };
    }),
  });
}
