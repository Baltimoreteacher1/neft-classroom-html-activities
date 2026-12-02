// Answer-key edition of a Visual Vocabulary activity: TEACHER ONLY. Imported by the gated Teacher Hub
// (access-teacher/visual-vocab-keys.js, behind the site's auth middleware), by the build-time packet generator and by
// tests. No student surface imports this module: the student menu and the online activity never build a key.
// It is the student document (doc.js) followed by one page of answers read from the same shared activity data, so the
// numbering, the shuffled order and the letters always match the student file.
import { finish } from "../download/model.js";
import { labelsFor } from "../download/labels.js";
import { studentDocument, wordText } from "./doc.js";
import { buildActivity } from "./activities.js";
import { SET_BY_ID, WORD_BY_ID } from "./words.js";

const KEY_TITLE = ["Answer key (teacher only)", "Clave de respuestas (solo para docentes)"];
const LETTER = (i) => String.fromCharCode(65 + i);

const matchKey = (a, es) =>
  a.items.map((it, i) => {
    const at = it.options.indexOf(it.answer);
    return `${i + 1}. ${LETTER(at)}. ${wordText(it.answer, es)}. ${it.explain}`;
  });

const sortKey = (a, es) => {
  const bins = Object.fromEntries(a.bins.map((b) => [b.id, es ? `${b.en} / ${b.es}` : b.en]));
  return a.items.map((c, i) => `${i + 1}. ${wordText(c.word, es)}: ${bins[c.bin]}. ${c.explain}`);
};

const clozeKey = (a, es) =>
  a.items.map(
    (it, i) =>
      `${i + 1}. ${wordText(it.answer, es)}: ${it.before}${WORD_BY_ID[it.answer].en}${it.after}`,
  );

const readKey = (a) =>
  a.items.map(
    (it, i) =>
      `${i + 1}. ${LETTER(it.options.indexOf(it.answer))}. ${it.answer.replace(/[.!?]$/, "")}. ${it.explain}`,
  );

const buildKey = (a, S) =>
  a.items.map((it, i) => {
    const word = WORD_BY_ID[it.word];
    if (it.write)
      return `${i + 1}. ${S("Sample sentence", "Oración de ejemplo")}: ${word.sentence} ${S("Accept any correct sentence that uses", "Acepten cualquier oración correcta que use")} “${word.en}”.`;
    return `${i + 1}. ${[...it.given, ...it.answer].join(" ")}`;
  });

/** The answer lines for one activity, numbered like the student file. */
export function keyLines(setId, act, level, lang = "en") {
  const a = buildActivity(setId, act, level);
  const { S, mode } = labelsFor(lang);
  const es = a.glossEs || mode !== "en";
  if (act === "match") return matchKey(a, es);
  if (act === "sort") return sortKey(a, es);
  if (act === "cloze") return clozeKey(a, es);
  if (act === "read") return readKey(a);
  return buildKey(a, S);
}

/** The teacher edition: the student document plus the key, on its own page in print. */
export function answerKeyDocument(setId, act, level, opts = {}) {
  const student = studentDocument(setId, act, level, opts);
  const lab = labelsFor(opts.lang);
  const set = SET_BY_ID[setId];
  const blocks = student.blocks.filter((b) => b.t !== "link");
  return finish(lab, {
    ...student,
    blocks: [
      ...blocks,
      { t: "pagebreak" },
      { t: "h", text: lab.S(...KEY_TITLE) },
      { t: "p", text: `${lab.S(set.en, set.es)}: ${student.title}`, lang: "en" },
      { t: "list", lang: "en", items: keyLines(setId, act, level, opts.lang) },
    ],
    slug: `${student.slug}-answer-key`,
  });
}
