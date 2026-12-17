// Checks for lesson companions beyond JSON Schema: new-kind payloads, machine-checkable answer keys,
// template leaks, coverage. Shared by tools/validate-bcpss-lessons.mjs and the API tests.

import { hasPicture, namesWord } from "../../../../shared/bcpss/word-clues.js";
import { coreLessonLabel } from "../../../../functions/_lib/bcpss/lesson-generator.js";
import { CURRICULUM_MAP } from "./curriculum-map.mjs";
import { figureProblems } from "../../../../shared/bcpss/lesson-figures.js";

const isStr = (v, min = 1) => typeof v === "string" && v.trim().length >= min;
const isArr = (v, min, max = Infinity) => Array.isArray(v) && v.length >= min && v.length <= max;
const TONES = ["concept", "connector", "evidence", "precision"];
const LEAK = /\[slot\]|\{[A-Za-z_]\w*\}|\bundefined\b|\bnull\b|\bNaN\b|\s{2,}(?=\S)/;

function mcq(items, add, ctx, min, max) {
  if (!isArr(items, min, max)) return add(`${ctx}: ${min}-${max} items required`);
  items.forEach((it, i) => {
    const opts = it.options;
    if (!(isArr(opts, 3, 3) && Number.isInteger(it.answer) && it.answer >= 0 && it.answer < 3)) return add(`${ctx} item ${i + 1}: 3 options and a valid answer index`);
    const labels = opts.map((o) => (typeof o === "string" ? o : o.label));
    if (new Set(labels.map((l) => String(l).toLowerCase())).size !== 3) add(`${ctx} item ${i + 1}: options must be distinct`);
    if (!isStr(it.why, 12)) add(`${ctx} item ${i + 1}: why (kind feedback) required`);
  });
}

const PAYLOAD = {
  flash_retrieval: (p, add, c) => {
    if (!isArr(p.cards, 3, 6) || !p.cards.every((x) => isStr(x.prompt, 8) && isStr(x.answer))) add(`${c}: 3-6 cards {prompt, answer}`);
    for (const x of p.cards || []) for (const k of ["def", "example"]) if (x[k] != null && !isStr(x[k], 3)) add(`${c}: card ${k} must be text`);
  },
  listen_and_show: (p, add, c) => {
    mcq(p.items, add, c, 3, 5);
    for (const it of p.items || []) if (!isStr(it.say, 12)) add(`${c}: each item needs a sentence to say`);
  },
  sentence_xray: (p, add, c) => {
    if (!(isStr(p.text, 20) && isArr(p.chunks, 3, 6))) return add(`${c}: text + 3-6 chunks`);
    if (p.chunks.map((x) => x.text).join(" ").replace(/\s+/g, " ").trim() !== p.text.replace(/\s+/g, " ").trim()) add(`${c}: chunks must join to text exactly`);
    for (const x of p.chunks) if (!(isStr(x.role) && TONES.includes(x.tone))) add(`${c}: chunk "${x.text}" needs role and tone`);
  },
  speak_and_record: (p, add, c) => {
    if (!(isStr(p.prompt, 12) && isStr(p.frame, 8) && isStr(p.model, 12) && isArr(p.checklist, 3, 3))) add(`${c}: prompt, frame, model, checklist(3)`);
  },
  exit_check: (p, add, c) => {
    if (!isStr(p.can_do, 12) || !/^I can /.test(p.can_do)) add(`${c}: can_do must start with "I can"`);
    mcq(p.items, add, c, 2, 3);
  },
  point_and_say: (p, add, c) => {
    if (!isArr(p.items, 3, 5) || !p.items.every((x) => isStr(x.term) && isStr(x.cue, 8) && isStr(x.say, 8))) add(`${c}: 3-5 items {term, cue, say}`);
  },
  tpr_cards: (p, add, c) => {
    if (!isArr(p.items, 3, 6) || !p.items.every((x) => isStr(x.command, 8))) add(`${c}: 3-6 commands`);
  },
  home_language_bridge: (p, add, c) => {
    if (!isArr(p.items, 2, 4) || !p.items.every((x) => isStr(x.term) && isStr(x.es) && isStr(x.note, 6))) add(`${c}: 2-4 items {term, es, note}`);
  },
  cognate_detective: (p, add, c) => {
    if (
      !isArr(p.items, 4, 8) ||
      !p.items.every(
        (x) =>
          isStr(x.term) &&
          isStr(x.es) &&
          ["true", "false_friend", "none"].includes(x.status) &&
          isStr(x.why, 10),
      )
    )
      add(`${c}: 4-8 items {term, es, status: true|false_friend|none, why}`);
  },
  morph_lab: (p, add, c) => {
    if (
      !isArr(p.items, 3, 5) ||
      !p.items.every(
        (x) =>
          isStr(x.word) &&
          isArr(x.parts, 2, 4) &&
          x.parts.every((pt) => isStr(pt)) &&
          x.parts.join("") === x.word &&
          isStr(x.meaning, 6),
      )
    )
      add(`${c}: 3-5 items {word, parts(2-4 joining to word), meaning}`);
  },
  paragraph_builder: (p, add, c) => {
    const KLUS = ["Narrate", "Inform", "Explain", "Argue"];
    if (
      !(
        KLUS.includes(p.klu) &&
        isArr(p.slots, 2, 6) &&
        p.slots.every((s) => isStr(s.label) && isStr(s.frame, 6)) &&
        isArr(p.connectors, 2) &&
        p.connectors.every((cn) => isStr(cn)) &&
        isArr(p.checklist, 2, 6) &&
        p.checklist.every((ck) => isStr(ck, 6)) &&
        isStr(p.model, 20)
      )
    )
      add(`${c}: klu, slots(2-6 {label, frame}), connectors(2+), checklist(2-6), model`);
  },
  mission_escape: (p, add, c) => {
    if (!isArr(p.locks, 5, 7)) return add(`${c}: 5-7 locks required`);
    if (
      !(
        p.certificate &&
        isStr(p.certificate.title, 6) &&
        isStr(p.certificate.badge, 4) &&
        isArr(p.certificate.can_do, 1, 4)
      )
    )
      add(`${c}: certificate {title, badge, can_do(1-4)} required`);
    p.locks.forEach((lk, i) => {
      if (!isStr(lk.title, 4)) add(`${c} lock ${i + 1}: title required`);
      if (!isStr(lk.q, 10)) add(`${c} lock ${i + 1}: q required`);
      mcq([lk], add, `${c} lock ${i + 1}`, 1, 1);
    });
  },
  secret_word: (p, add, c) => {
    if (!isArr(p.words, 4, 8) || !p.words.every((w) => isStr(w.term) && isStr(w.def, 4)) || !isArr(p.starters, 2, 4)) add(`${c}: 4-8 words {term, def} and 2-4 starters`);
    if (new Set((p.words || []).map((w) => w.term.toLowerCase())).size !== p.words?.length) add(`${c}: words must be distinct`);
  },
  talk_dice: (p, add, c) => {
    if (!isArr(p.words, 3, 8) || !p.words.every((w) => isStr(w.term))) add(`${c}: 3-8 words`);
    if (!isArr(p.jobs, 6, 6) || !p.jobs.every((j) => isStr(j.label, 4) && isStr(j.frame, 8) && j.frame.includes("[word]"))) add(`${c}: 6 jobs {label, frame with [word]}`);
    if (!(isStr(p.question, 12) && isStr(p.frame, 8) && isStr(p.model, 12))) add(`${c}: question, frame and model required`);
  },
  sentence_bridge: (p, add, c) => PAYLOAD.sentence_xray(p, add, c),
  picture_reveal: (p, add, c) => {
    if (!isArr(p.rounds, 3, 5)) return add(`${c}: 3-5 rounds`);
    for (const r of p.rounds) {
      if (!(isStr(r.term) && isArr(r.clues, 2, 3) && r.clues.every((x) => isStr(x, 8)) && isStr(r.say, 8))) add(`${c}: "${r.term}" needs 2-3 clues and a sentence`);
      if (!hasPicture(r.icon)) add(`${c}: "${r.term}" has no picture to hide`);
      const term = new RegExp(`(?<![\\p{L}\\p{N}])${r.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu");
      if (r.clues?.some((x) => term.test(x))) add(`${c}: a clue says its own answer, "${r.term}"`);
    }
  },
};
const OLD_KEYS = {
  word_sort: ["categories", "items"], match: ["pairs"], cloze: ["text", "answers", "bank"], unscramble: ["items"],
  dictogloss: ["text", "key_words"], info_gap: ["a", "b"], error_analysis: ["items"], sentence_combine: ["items"], quiz: ["items"],
  talk_cards: ["cards", "moves"], write_scaffold: ["prompt", "model"], sequence: ["steps"], clue_game: ["cards"], read_annotate: ["text", "questions"],
};

/** Optional parts any activity may carry: figures, a line per wrong choice, and the thinking path of write_scaffold. */
function checkThinking(p, add, c) {
  const choices = [p.items, p.questions, p.locks].filter(Array.isArray).flat();
  for (const problem of [p, ...choices].flatMap((x) => figureProblems(x?.figure))) add(`${c}: ${problem}`);
  for (const it of choices) {
    if (!it || !Array.isArray(it.feedback)) continue;
    if (it.feedback.length !== it.options?.length) add(`${c}: feedback needs one entry per option`);
    it.feedback.forEach((line, k) => {
      if (k === it.answer ? line !== null : !isStr(line, 12)) add(`${c}: feedback ${k + 1} must be ${k === it.answer ? "null (right answer)" : "a written line"}`);
    });
    if (new Set(it.feedback).size !== it.feedback.length) add(`${c}: each wrong choice needs its own feedback`);
  }
  if (!p.decide && !p.evidence) return;
  const d = p.decide;
  if (!(isStr(d?.q, 12) && isArr(d.options, 2, 4) && d.options.every((o) => isStr(o.label) && isStr(o.note, 12)) && Number.isInteger(d.answer) && d.options[d.answer]))
    add(`${c}: decide needs q, 2-4 options {label, note} and an answer for the teacher key`);
  const e = p.evidence;
  if (!(isStr(e?.ask, 12) && isArr(e.items, 3, 5) && e.items.every((x) => isStr(x.text) && typeof x.fits === "boolean" && isStr(x.why, 12)) && e.items.some((x) => x.fits) && e.items.some((x) => !x.fits)))
    add(`${c}: evidence needs ask and 3-5 items {text, fits, why}, at least one of each`);
  if (!isArr(p.revise, 1, 4)) add(`${c}: revise needs 1-4 questions for the second look`);
}

export function checkActivity(a, add, ctx) {
  const c = `${ctx} "${a.title}" [${a.kind}]`;
  if (PAYLOAD[a.kind]) PAYLOAD[a.kind](a.payload || {}, add, c);
  else if (OLD_KEYS[a.kind]) for (const k of OLD_KEYS[a.kind]) if (!(k in (a.payload || {}))) add(`${c}: payload.${k} missing`);
  checkThinking(a.payload || {}, add, c);
  if (/\b(timer|countdown|beat the clock|seconds left)\b/i.test(`${a.mission} ${a.tip}`)) add(`${c}: no timers`);
}

function* strings(v, path = "") {
  if (typeof v === "string") yield [path, v];
  else if (Array.isArray(v)) for (const [i, x] of v.entries()) yield* strings(x, `${path}[${i}]`);
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) yield* strings(x, path ? `${path}.${k}` : k);
}

export function checkLesson(lesson, unit, add) {
  const ctx = lesson.id;
  const steps = lesson.arc.map((s) => s.step).join(",");
  if (steps !== "warm_up,input,notice,interact,produce,check") add(`${ctx}: arc must run warm_up,input,notice,interact,produce,check`);
  for (const s of lesson.arc) {
    checkActivity(s.activity, add, `${ctx} ${s.step}`);
    // The closing label ("from Grade 5 ELA, Unit 4, Lesson 1") is not a clue, even for a word such as "unite".
    if (s.activity.kind === "picture_reveal")
      for (const r of s.activity.payload.rounds)
        if (namesWord(r.term, s.activity.mission.replace(/ from (Grade \d|Kindergarten) .*$/, ""))) add(`${ctx}: the directions name the hidden word "${r.term}"`);
  }
  for (const a of lesson.newcomer_path) checkActivity(a, add, `${ctx} newcomer`);
  if (lesson.extension) checkActivity(lesson.extension, add, `${ctx} extension`);
  checkActivity(lesson.exit_check, add, `${ctx} exit`);
  if (lesson.exit_check.kind !== "exit_check") add(`${ctx}: exit_check must be kind exit_check`);
  const noReading = new Set(["point_and_say", "tpr_cards", "home_language_bridge", "cognate_detective", "listen_and_show"]);
  if (!lesson.newcomer_path.every((a) => noReading.has(a.kind))) add(`${ctx}: newcomer path may only use no-reading kinds`);
  const m = lesson.mentor_sentence;
  if (m.chunks.map((c) => c.text).join(" ").replace(/\s+/g, " ").trim() !== m.text.replace(/\s+/g, " ").trim()) add(`${ctx}: mentor chunks must join to the sentence`);
  for (const [path, s] of strings(lesson)) {
    if (LEAK.test(s)) add(`${ctx}: unresolved token or double space at ${path}`);
  }
}

export function checkCoverage(unit, lessons, add) {
  const map = CURRICULUM_MAP[unit.id];
  if (lessons.length !== map.lessons.length) add(`${unit.id}: ${lessons.length} lessons for ${map.lessons.length} curriculum rows`);
  lessons.forEach((l, i) => {
    if (map.lessons[i] && l.core_lesson_ref.label !== coreLessonLabel(map, map.lessons[i])) add(`${l.id}: names "${l.core_lesson_ref.label}", not its own curriculum row`);
  });
  // A template that pastes the unit title into its sentences shows up in lesson after lesson. One lesson may use the
  // same words naturally ("the five senses"), and the published lesson name may contain them.
  const title = String(unit.unit_title || "").trim().toLowerCase();
  if (title.length >= 14) {
    const pasted = lessons.filter((l) =>
      [...strings({ ...l, title: "", core_lesson_ref: null })].some(([, s]) => s.toLowerCase().includes(title)),
    );
    if (pasted.length > Math.max(2, lessons.length / 4)) add(`${unit.id}: unit title pasted into ${pasted.length} of ${lessons.length} lessons`);
  }
  const shape = (l) => l.arc.map((s) => s.activity.kind).join(",");
  lessons.forEach((l, i) => {
    if (i && shape(l) === shape(lessons[i - 1])) add(`${l.id}: plays exactly like the lesson before it`);
  });
  lessons.forEach((l, i) => {
    if (l.sequence !== i + 1) add(`${l.id}: sequence must run 1..n`);
  });
  const dom = (d) => lessons.reduce((n, l) => n + [...l.arc.map((s) => s.activity), ...l.newcomer_path].filter((a) => a.domain === d).length, 0);
  const total = lessons.reduce((n, l) => n + l.arc.length + l.newcomer_path.length, 0);
  if (dom("Listening") / total < 0.2) add(`${unit.id}: Listening is ${Math.round((100 * dom("Listening")) / total)}% of activities, need 20%`);
}
