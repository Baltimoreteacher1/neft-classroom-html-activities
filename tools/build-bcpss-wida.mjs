#!/usr/bin/env node
// WIDA Domain Practice for BCPSS content classes (/bcpss-teachers/wida/).
//
// One JSON pack per class (grade × subject), written to bcpss-teachers/wida/data/. Every activity is built from
// content that already exists and is already checked for each unit: the authored Language Studio unit
// (db/seeds/bcpss/v2/units/<unitId>.mjs, validated by its own schema) and the unit's leveled reading
// (db/seeds/bcpss/readings). Nothing here writes new facts; it re-shapes verified content into the four WIDA
// domains, three activities each, so a multilingual learner can practise Listening, Speaking, Reading and Writing
// inside the unit their content class is teaching.
//
//   node tools/build-bcpss-wida.mjs           write the packs
//   node tools/build-bcpss-wida.mjs --check   fail if any pack is stale (tools/bcpss-wida.test.mjs runs this)
//
// Anything the builder cannot prove (an evidence quote not found in the passage, a highlight target that overlaps
// another) is dropped, never guessed: a wrong answer key here would teach the mistake.

import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BCPSS_UNITS, UNIT_READINGS } from "../data/bcpss-curriculum-seed.mjs";
import { STUDIO_LOADERS } from "../db/seeds/bcpss/v2/index.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const OUT = join(ROOT, "bcpss-teachers/wida/data");
const REGISTRY = JSON.parse(
  readFileSync(join(ROOT, "data/bcpss-curriculum-registry.json"), "utf8"),
);

const SUBJECT_CODE = { ELA: "ela", Math: "math", Science: "sci", "Social Studies": "ss" };
const SUBJECT_ORDER = ["ELA", "Math", "Science", "Social Studies"];
const GRADE_ORDER = ["K", "1", "2", "3", "4", "5", "6", "7", "8"];
const LEVELS = ["1_2", "3_4", "5_6"];

export const classIdFor = (grade, subject) =>
  `g${String(grade).toLowerCase()}-${SUBJECT_CODE[subject]}`;

// ---------------------------------------------------------------------------------------------- deterministic helpers

/** A small seeded generator so a rebuild is byte-identical (the --check gate depends on it). */
function seeded(seedText) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => {
    h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5) >>> 0;
    return h / 4294967296;
  };
}
function shuffled(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/** Shuffle choices and return the new index of the right one, so the key never settles at one position. */
function shuffleChoices(options, answer, rand) {
  const order = shuffled(
    options.map((_, i) => i),
    rand,
  );
  return { options: order.map((i) => options[i]), answer: order.indexOf(answer) };
}

const clean = (s) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim();

/** Sentences of a passage, keeping paragraph breaks as their own boundary. */
export function sentencesOf(text) {
  const out = [];
  for (const para of String(text).split(/\n\s*\n/)) {
    const parts = para
      .replace(/\s+/g, " ")
      .trim()
      .split(/(?<=[.!?]["”’)]?)\s+(?=["“‘(]?[A-Z0-9])/);
    for (const p of parts) if (p.trim()) out.push(p.trim());
  }
  return out;
}

const norm = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[“”"’']/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Index of the sentence that holds an evidence quote, or -1 when it cannot be proven. */
function evidenceSentence(sentences, quote) {
  const q = norm(quote).replace(/[.!?]+$/, "");
  if (q.length < 4) return -1;
  const hits = sentences.map((s, i) => (norm(s).includes(q) ? i : -1)).filter((i) => i >= 0);
  return hits.length === 1 ? hits[0] : -1;
}

// ---------------------------------------------------------------------------------------------- activity builders

const supportOf = (a) =>
  a?.support ? { l1_2: a.support.l1_2, l3_4: a.support.l3_4, l5_6: a.support.l5_6 } : null;

/** LISTENING 1 — Listen and rebuild: hear a short story, catch the key words, put the ideas in order, retell. */
function listenRebuild(act, vocabTerms, rand) {
  const p = act.payload;
  // A key word a student is asked to "hear" must be in the story they hear (one authored word, "longhouse",
  // is not: the story says "long wooden houses"). Words not spoken are dropped, never invented.
  const keyWords = p.key_words.filter((w) => norm(p.text).includes(norm(w)));
  if (keyWords.length < 2) return null;
  const pool = new Set(keyWords.map((w) => w.toLowerCase()));
  const distractors = vocabTerms
    .filter((t) => !pool.has(t.toLowerCase()) && !norm(p.text).includes(norm(t)))
    .slice(0, 4);
  return {
    type: "listen_rebuild",
    title: act.title,
    mission: "Listen to the story. Catch the key words, put the ideas in order, then retell it.",
    tip: act.tip,
    support: supportOf(act),
    text: p.text,
    keyWords,
    wordPool: shuffled([...keyWords, ...distractors], rand),
    ideas: p.checks,
    ideaOrder: shuffled(
      p.checks.map((_, i) => i),
      rand,
    ),
    frame: p.frame,
  };
}

/** LISTENING 2 — Hear the word: a definition is read aloud; choose the word it describes. */
function hearWord(vocab, rand) {
  const items = shuffled(vocab, rand)
    .slice(0, Math.min(6, vocab.length))
    .map((v) => {
      const others = shuffled(
        vocab.filter((o) => o.term !== v.term),
        rand,
      )
        .slice(0, 3)
        .map((o) => o.term);
      const { options, answer } = shuffleChoices([v.term, ...others], 0, rand);
      return {
        say: v.def,
        example: v.example,
        term: v.term,
        es: v.es || null,
        icon: v.icon || null,
        options,
        answer,
      };
    });
  return {
    type: "hear_word",
    title: "Hear It, Find It",
    mission: "Listen to each meaning. Choose the word that matches.",
    tip: "Play each meaning once before students look at the choices. Replay as often as needed.",
    support: {
      l1_2: "Listen two times. Look at the picture clue after you choose.",
      l3_4: "Listen once, choose, then say the word in a sentence.",
      l5_6: "Listen once, choose, then explain how you knew.",
    },
    items,
  };
}

/** LISTENING 3 — True or not true: a statement about a unit word is read aloud; decide if it is true. */
function trueOrNot(vocab, rand) {
  const pool = shuffled(vocab, rand).slice(0, Math.min(6, vocab.length));
  const items = pool.map((v, i) => {
    const truthful = i % 2 === 0 ? rand() < 0.7 : rand() < 0.3;
    if (truthful || vocab.length < 2)
      return { say: `${v.term} means ${v.def}.`, truth: true, term: v.term, def: v.def };
    const other = shuffled(
      vocab.filter((o) => o.term !== v.term),
      rand,
    )[0];
    return {
      say: `${v.term} means ${other.def}.`,
      truth: false,
      term: v.term,
      def: v.def,
      heard: other.term,
    };
  });
  // Never an all-true or all-false set: flip the last item if it happened.
  if (items.every((it) => it.truth) && pool.length > 1) {
    const v = pool[pool.length - 1];
    const other = pool[0];
    items[items.length - 1] = {
      say: `${v.term} means ${other.def}.`,
      truth: false,
      term: v.term,
      def: v.def,
      heard: other.term,
    };
  }
  if (items.every((it) => !it.truth)) {
    const v = pool[0];
    items[0] = { say: `${v.term} means ${v.def}.`, truth: true, term: v.term, def: v.def };
  }
  return {
    type: "true_or_not",
    title: "True or Not True?",
    mission: "Listen to each sentence about a unit word. Decide: is it true?",
    tip: "Ask students to fix every 'not true' sentence out loud: 'No, ___ means ___.'",
    support: {
      l1_2: "Listen for the word first. Then listen for the meaning.",
      l3_4: "After each answer, say the true sentence.",
      l5_6: "After each answer, give an example of the word.",
    },
    items,
  };
}

/** SPEAKING 1 — Talk cards: a partner conversation with starters and follow-ups. */
function talk(act) {
  const p = act.payload;
  return {
    type: "talk",
    title: act.title,
    mission: "Take turns with a partner. Answer the question, then ask the follow-up.",
    tip: act.tip,
    support: supportOf(act),
    roles: p.roles || { a: "Speaker", b: "Listener" },
    cards: p.cards.map((c) => ({ prompt: c.prompt, starter: c.starter, followUp: c.follow_up })),
    moves: (p.talk_moves || p.moves || []).slice(0, 4),
  };
}

/** SPEAKING 2 — Info gap: each partner holds facts the other needs; ask and tell to fill the gap. */
function infoGap(act) {
  const p = act.payload;
  const side = (s) => ({
    title: s.title,
    has: s.has.map((x) => ({ k: x.k, v: x.v })),
    needs: s.needs,
  });
  return {
    type: "info_gap",
    title: act.title,
    mission: "Each partner has secret facts. Ask questions to find what you need. No peeking!",
    tip: act.tip,
    support: supportOf(act),
    goal: p.goal,
    a: side(p.a),
    b: side(p.b),
    askFrames: p.ask_frames || [],
    tellFrames: p.tell_frames || [],
  };
}

/** SPEAKING 3 — Say it, then make it yours: echo the mentor sentence chunk by chunk, then build your own. */
function mentorSpeak(studio) {
  const m = studio.mentor;
  return {
    type: "mentor_speak",
    title: "Say It Like an Expert",
    mission:
      "Listen to an expert sentence, say it piece by piece, then make a sentence of your own.",
    tip: "Have students echo each chunk, then say the whole sentence with a partner before they record.",
    support: {
      l1_2: "Say each piece after you hear it. Use the first starter for your own sentence.",
      l3_4: "Say the whole sentence, then use a starter with a reason word.",
      l5_6: "Say the whole sentence, then build your own with two reason words.",
    },
    text: m.text,
    gist: m.gist,
    chunks: (m.chunks || []).map((c) => ({ text: c.text, role: c.role, ask: c.ask })),
    frames: studio.frames,
    connectors: studio.connectors,
  };
}

/** READING 1 — Read and prove: a leveled passage; answer, then tap the sentence that proves it. */
function readProve(reading, rand) {
  const texts = {};
  const sentences = {};
  for (const lv of LEVELS) {
    texts[lv] = reading.texts[lv];
    sentences[lv] = sentencesOf(reading.texts[lv]);
  }
  const questions = [];
  for (const q of reading.questions || []) {
    if (!Array.isArray(q.options) || q.answer == null || !q.options[q.answer]) continue;
    const proof = {};
    for (const lv of LEVELS) {
      const idx = q.evidence?.[lv] ? evidenceSentence(sentences[lv], q.evidence[lv]) : -1;
      if (idx >= 0) proof[lv] = idx;
    }
    const { options, answer } = shuffleChoices(q.options, q.answer, rand);
    questions.push({ q: q.q, type: q.type || null, options, answer, proof });
  }
  return {
    type: "read_prove",
    title: reading.title,
    mission:
      "Read the passage. Answer each question, then tap the sentence that proves your answer.",
    tip: "The proof step is the language work: ask 'Which words told you?' before moving on.",
    support: {
      l1_2: "Read with a partner. Point to each sentence as you read.",
      l3_4: "Read on your own. Underline words you are not sure of.",
      l5_6: "Read on your own. Be ready to explain each answer in your own words.",
    },
    genre: reading.genre || null,
    texts,
    sentences,
    questions,
  };
}

/** READING 2 — Word detectives: tap the phrases in a passage that match each label, then answer. */
function annotate(act, rand) {
  const p = act.payload;
  const text = clean(p.text);
  // Claim every target span in the text, longest first; a target that overlaps a claimed one is dropped.
  const spans = [];
  const targets = [];
  p.marks.forEach((m, mi) => {
    for (const t of m.targets) targets.push({ t: clean(t), mi });
  });
  targets.sort((x, y) => y.t.length - x.t.length);
  for (const { t, mi } of targets) {
    const at = text.indexOf(t);
    if (at < 0 || text.indexOf(t, at + 1) >= 0) continue; // missing or ambiguous: cannot be proven
    if (spans.some((s) => at < s.end && at + t.length > s.start)) continue;
    spans.push({ start: at, end: at + t.length, mi });
  }
  spans.sort((a, b) => a.start - b.start);
  const segments = [];
  let pos = 0;
  const pushPlain = (chunk) => {
    // Plain text becomes tappable clauses too, so a wrong tap has something to teach.
    for (const piece of chunk.split(/(?<=[,.;:!?])(\s+)/)) {
      if (!piece) continue;
      const lead = piece.match(/^\s*/)[0];
      const trail = piece.slice(lead.length).match(/\s*$/)[0];
      const body = piece.slice(lead.length, piece.length - trail.length);
      if (lead) segments.push({ t: lead, m: null, plain: true });
      if (/[A-Za-z]{2}/.test(body) && body.length > 3) segments.push({ t: body, m: null });
      else if (body) segments.push({ t: body, m: null, plain: true });
      if (trail) segments.push({ t: trail, m: null, plain: true });
    }
  };
  for (const s of spans) {
    if (s.start > pos) pushPlain(text.slice(pos, s.start));
    segments.push({ t: text.slice(s.start, s.end), m: s.mi });
    pos = s.end;
  }
  if (pos < text.length) pushPlain(text.slice(pos));
  const marks = p.marks
    .map((m, mi) => ({
      label: m.label,
      instruction: m.instruction,
      count: spans.filter((s) => s.mi === mi).length,
    }))
    .filter((m) => m.count > 0);
  const keep = new Map();
  p.marks.forEach((_m, mi) => {
    if (spans.some((s) => s.mi === mi)) keep.set(mi, keep.size);
  });
  for (const seg of segments) if (seg.m != null) seg.m = keep.get(seg.m);
  const questions = (p.questions || [])
    .filter((q) => Array.isArray(q.options) && q.options[q.answer] != null)
    .map((q) => {
      const { options, answer } = shuffleChoices(q.options, q.answer, rand);
      return { q: q.q, options, answer, why: q.why || null };
    });
  return {
    type: "annotate",
    title: act.title,
    mission:
      "Read like a detective. Choose a label, tap the words that match it, then answer the questions.",
    tip: act.tip,
    support: supportOf(act),
    text,
    segments,
    marks,
    questions,
  };
}

/** READING 3 — Fill the gaps: choose the right unit word for every gap. */
function clozeFromAct(act) {
  const p = act.payload;
  return {
    type: "cloze",
    title: act.title,
    mission: "Read the story. Tap a gap, then tap the word that fits.",
    tip: act.tip,
    support: supportOf(act),
    text: p.text,
    answers: p.answers,
    bank: [...p.bank].sort((a, b) => a.localeCompare(b)),
  };
}

/** Fallback cloze from the unit's own example sentences (only those that really contain the word). */
function clozeFromVocab(vocab) {
  const lines = [];
  const answers = [];
  for (const v of vocab) {
    const re = new RegExp(`\\b${v.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (!re.test(v.example)) continue;
    answers.push(v.term);
    lines.push(v.example.replace(re, `{${answers.length}}`));
    if (answers.length === 6) break;
  }
  if (answers.length < 3) return null;
  const extras = vocab
    .map((v) => v.term)
    .filter((t) => !answers.includes(t))
    .slice(0, 2);
  return {
    type: "cloze",
    title: "Fill the Gaps",
    mission: "Read each sentence. Tap a gap, then tap the word that fits.",
    tip: "Two bank words may be extras: students must decide which ones do not fit.",
    support: {
      l1_2: "Read the sentence out loud with each word until it sounds right.",
      l3_4: "Fill every gap, then read the sentences to a partner.",
      l5_6: "Fill every gap, then write one new sentence with a bank word.",
    },
    text: lines.join(" "),
    answers,
    bank: [...answers, ...extras].sort((a, b) => a.localeCompare(b)),
  };
}

/** WRITING 1 — Sentence builder: put phrase pieces in order to build a correct sentence. */
function buildFromAct(act) {
  return {
    type: "build",
    title: act.title,
    mission: "Tap the pieces in order to build each sentence.",
    tip: act.tip,
    support: supportOf(act),
    items: act.payload.items.map((it) => ({ parts: it.parts })),
  };
}

/** Fallback builder from the mentor sentence and the combine models, split at their own phrase boundaries. */
function buildFromModels(studio, combine) {
  const items = [];
  if (studio.mentor?.chunks?.length >= 3)
    items.push({ parts: studio.mentor.chunks.map((c) => c.text) });
  for (const it of combine?.payload?.items || []) {
    const parts = it.model.split(
      /(?<=,)\s+|\s+(?=(?:because|so|but|and|which|that|when|since|although|after|before|while)\b)/,
    );
    if (parts.length >= 3 && parts.length <= 6) items.push({ parts });
    if (items.length === 4) break;
  }
  if (items.length < 2) return null;
  return {
    type: "build",
    title: "Sentence Builder",
    mission: "Tap the pieces in order to build each sentence.",
    tip: "Ask: Which piece has the capital letter? Which piece ends the sentence?",
    support: {
      l1_2: "Find the capital letter first. Find the period last.",
      l3_4: "Find the joining word, then build around it.",
      l5_6: "After you build it, change one piece to make a new sentence.",
    },
    items,
  };
}

/** WRITING 2 — Link it up: join two short sentences with a connector. */
function combineFromAct(act) {
  return {
    type: "combine",
    title: act.title,
    mission: "Join each pair of sentences into one sentence. Use the joining word.",
    tip: act.tip,
    support: supportOf(act),
    items: act.payload.items.map((it) => ({
      sentences: it.sentences,
      connector: it.connector,
      model: it.model,
    })),
  };
}

/** WRITING 2 (fallback) — Fix it: choose the best correction for a sentence with a language mistake. */
function fixFromAct(act, rand) {
  return {
    type: "fix",
    title: act.title,
    mission: "Each sentence has a mistake. Choose the best fix.",
    tip: act.tip,
    support: supportOf(act),
    items: act.payload.items.map((it) => {
      const { options, answer } = shuffleChoices(it.options, it.answer, rand);
      return { wrong: it.wrong, options, answer, why: it.why || null };
    }),
  };
}

/** WRITING 3 — Write it up: a short paragraph with frames, a word bank, a live checklist and a model. */
function writeUp(act, studio) {
  const p = act.payload;
  return {
    type: "write",
    title: act.title,
    mission:
      "Write a short answer in parts. Use the starters and the word bank, then check your work.",
    tip: act.tip,
    support: supportOf(act),
    prompt: p.prompt,
    structure: p.structure.map((s) => ({ part: s.part, frame: s.frame })),
    wordBank: p.word_bank,
    checklist: p.checklist,
    model: p.model,
    connectors: studio.connectors,
  };
}

// ---------------------------------------------------------------------------------------------- unit + class packs

function kluForUnit(unitId) {
  const u = REGISTRY.units.find((x) => x.id === unitId);
  const counts = {};
  for (const l of u?.lessons || [])
    if (l.keyLanguageUse) counts[l.keyLanguageUse] = (counts[l.keyLanguageUse] || 0) + 1;
  return (
    Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] || null
  );
}

async function buildUnit(unit) {
  const studio = (await STUDIO_LOADERS[unit.id]()).default;
  const reading = UNIT_READINGS.find((r) => r.unit_id === unit.id);
  if (!reading) throw new Error(`${unit.id}: no leveled reading`);
  const rand = seeded(unit.id);
  const acts = studio.activities;
  const first = (kind) => acts.find((a) => a.kind === kind);
  const vocab = studio.vocab.map((v) => ({
    term: v.term,
    pos: v.pos || null,
    def: v.def,
    example: v.example,
    es: v.es || null,
    icon: v.icon || null,
  }));
  const terms = vocab.map((v) => v.term);

  const listening = [
    listenRebuild(first("dictogloss"), terms, rand),
    hearWord(vocab, rand),
    trueOrNot(vocab, rand),
  ];
  const speaking = [talk(first("talk_cards")), infoGap(first("info_gap")), mentorSpeak(studio)];
  const clozeAct = first("cloze");
  const reading3 = clozeAct ? clozeFromAct(clozeAct) : clozeFromVocab(vocab);
  const readingActs = [
    readProve(reading, rand),
    annotate(first("read_annotate"), rand),
    reading3,
  ].filter(Boolean);
  const combineAct = first("sentence_combine");
  const unscramble = first("unscramble");
  const fixAct = first("error_analysis");
  let build = unscramble ? buildFromAct(unscramble) : buildFromModels(studio, combineAct);
  let link = combineAct ? combineFromAct(combineAct) : null;
  // A unit with no sentence pieces to build practises fixing sentences instead; one with no pairs to join, too.
  if (!build && fixAct) build = fixFromAct(fixAct, rand);
  else if (!link && fixAct) link = fixFromAct(fixAct, rand);
  const writing = [build, link, writeUp(first("write_scaffold"), studio)].filter(Boolean);

  return {
    id: unit.id,
    number: unit.unit_number,
    title: unit.unit_title,
    summary: unit.unit_summary,
    question: studio.essential_question,
    standards: unit.core_standards || [],
    klu: kluForUnit(unit.id),
    canDo: studio.can_do,
    vocab,
    frames: studio.frames,
    connectors: studio.connectors,
    teacher: {
      exitTicket: studio.exit_ticket || null,
      watchouts: studio.watchouts || [],
      misconception: studio.misconception || null,
    },
    domains: { listening, speaking, reading: readingActs, writing },
  };
}

export async function buildPacks() {
  const byClass = new Map();
  for (const unit of BCPSS_UNITS) {
    const id = classIdFor(unit.grade, unit.subject);
    if (!byClass.has(id)) byClass.set(id, { unit, units: [] });
    byClass.get(id).units.push(unit);
  }
  const files = {};
  const classes = [];
  const ids = [...byClass.keys()].sort((a, b) => {
    const [ga, sa] = [byClass.get(a).unit.grade, byClass.get(a).unit.subject];
    const [gb, sb] = [byClass.get(b).unit.grade, byClass.get(b).unit.subject];
    return (
      GRADE_ORDER.indexOf(ga) - GRADE_ORDER.indexOf(gb) ||
      SUBJECT_ORDER.indexOf(sa) - SUBJECT_ORDER.indexOf(sb)
    );
  });
  for (const id of ids) {
    const { unit, units } = byClass.get(id);
    units.sort((a, b) => a.unit_number - b.unit_number);
    const built = [];
    for (const u of units) built.push(await buildUnit(u));
    const pack = {
      schema: 1,
      id,
      grade: unit.grade,
      subject: unit.subject,
      curriculum: unit.curriculum_name,
      units: built,
    };
    files[`${id}.json`] = `${JSON.stringify(pack)}\n`;
    classes.push({
      id,
      grade: unit.grade,
      subject: unit.subject,
      curriculum: unit.curriculum_name,
      units: built.map((u) => ({ id: u.id, number: u.number, title: u.title, klu: u.klu })),
    });
  }
  files["classes.json"] = `${JSON.stringify({ schema: 1, classes }, null, 1)}\n`;
  return files;
}

async function main() {
  const check = process.argv.includes("--check");
  const files = await buildPacks();
  if (check) {
    const stale = [];
    let onDisk = [];
    try {
      onDisk = readdirSync(OUT).filter((f) => f.endsWith(".json"));
    } catch {}
    for (const [name, body] of Object.entries(files)) {
      let cur = null;
      try {
        cur = readFileSync(join(OUT, name), "utf8");
      } catch {}
      if (cur !== body) stale.push(name);
    }
    for (const f of onDisk) if (!files[f]) stale.push(`${f} (no longer generated)`);
    if (stale.length) {
      console.error(`bcpss-wida: ${stale.length} stale pack(s): ${stale.slice(0, 8).join(", ")}`);
      console.error("Run: node tools/build-bcpss-wida.mjs");
      process.exit(1);
    }
    console.log(`bcpss-wida: ${Object.keys(files).length} packs fresh`);
    return;
  }
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  for (const [name, body] of Object.entries(files)) writeFileSync(join(OUT, name), body);
  console.log(`bcpss-wida: wrote ${Object.keys(files).length} files to bcpss-teachers/wida/data/`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
