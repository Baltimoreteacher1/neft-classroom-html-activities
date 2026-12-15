// Shared pieces for the strategy resource generator: language lookup, form validation, the strategy's own frames,
// organizer blocks, student-page headers and teacher notes. Pure apart from reading the page's i18n block.
// See activity-resources.js for the block model and the accuracy rule.
import { t } from "../ui.js";

let dict;
/** Text in a given language (not the interface language), from the page's i18n block, with {param} filled. */
export function tl(key, lang, params = {}) {
  dict ||= JSON.parse(document.getElementById("lp-i18n")?.textContent || "{}");
  const e = dict[key];
  const s = (e && (e[lang] || e.en)) || key;
  return s.replace(/\{(\w+)\}/g, (_, k) => params[k] ?? `{${k}}`);
}
export const list = (key, lang, params) => tl(key, lang, params).split("|");

export const TYPES = [
  "organizer",
  "frames",
  "vocab",
  "speaking",
  "collab",
  "reading",
  "writing",
  "exit",
  "group",
  "family",
  "interactive",
  "slides",
];
export const LIMITS = { topic: 120, word: 40, words: 10, content: 600, reading: 6000 };

/** Validate and normalise the generator form. Returns {input, errors: [{field, msg}]}. */
export function readInput(raw, type) {
  const errors = [];
  const topic = String(raw.topic || "")
    .trim()
    .replace(/\s+/g, " ");
  if (!topic) errors.push({ field: "topic", msg: t("ss.act.gen.errTopic") });
  else if (topic.length > LIMITS.topic)
    errors.push({ field: "topic", msg: t("ss.act.gen.errLong", { n: LIMITS.topic }) });
  const seen = new Set();
  const words = String(raw.words || "")
    .split(/[\n,;]+/)
    .map((w) => w.trim().replace(/\s+/g, " "))
    .filter((w) => w && !seen.has(w.toLowerCase()) && seen.add(w.toLowerCase()));
  if (words.length > LIMITS.words)
    errors.push({ field: "words", msg: t("ss.act.gen.errWords", { n: words.length }) });
  if (words.some((w) => w.length > LIMITS.word))
    errors.push({ field: "words", msg: t("ss.act.gen.errWordLong", { n: LIMITS.word }) });
  if (type === "vocab" && !words.length)
    errors.push({ field: "words", msg: t("ss.act.gen.errNeedWords") });
  const content = String(raw.content || "").trim();
  if (content.length > LIMITS.content)
    errors.push({ field: "content", msg: t("ss.act.gen.errLong", { n: LIMITS.content }) });
  const reading = String(raw.reading || "").trim();
  if (type === "reading" && !reading)
    errors.push({ field: "reading", msg: t("ss.act.gen.errReading") });
  if (reading.length > LIMITS.reading)
    errors.push({ field: "reading", msg: t("ss.act.gen.errLong", { n: LIMITS.reading }) });
  const grade = Math.min(12, Math.max(0, Number.parseInt(raw.grade, 10) || 0));
  const minutes = Math.min(60, Math.max(5, Number.parseInt(raw.minutes, 10) || 20));
  const lang = raw.lang === "es" ? "es" : "en";
  return {
    input: { topic, words, content, reading, grade, minutes, lang, org: String(raw.org || "") },
    errors,
  };
}

/* ---------- shared pieces ---------- */

export const gradeLabel = (g) => (g === 0 ? "K" : String(g));
export const orgFor = (a, id) => a.organizers.find((o) => o.id === id) || a.organizers[0];
export const orgContent = (org, lang) => org.content[lang] || org.content.en;
/** The strategy's own sentence frames: every "frames" section in its organizers. */
export function strategyFrames(a, lang) {
  return [
    ...new Set(
      a.organizers.flatMap((o) =>
        orgContent(o, lang)
          .sections.filter((s) => s.kind === "frames")
          .flatMap((s) => s.items),
      ),
    ),
  ];
}
export const kluKey = (k) => k.toLowerCase();
export const kluFrames = (k, lang) => list(`ss.act.r.f.${kluKey(k)}`, lang);
/** Organizer sections as model blocks (same kinds, so .docx and text match the printed sheet). */
export function orgBlocks(org, lang) {
  const c = orgContent(org, lang);
  const out = [{ k: "list", ordered: true, items: c.instructions }];
  for (const s of c.sections) {
    if (s.heading && s.kind !== "lines") out.push({ k: "h", text: s.heading });
    if (s.kind === "lines") out.push({ k: "lines", n: s.lines, label: s.heading || "" });
    else if (s.kind === "table") out.push({ k: "table", columns: s.columns, rows: s.rows });
    else if (s.kind === "boxes") out.push(...s.items.map((x) => ({ k: "box", label: x })));
    else if (s.kind === "steps") out.push({ k: "list", ordered: true, items: s.items });
    else out.push({ k: s.kind === "checklist" ? "checklist" : "frames", items: s.items });
  }
  return out;
}

/** Header lines every student page shows: topic and grade, in the student page language. */
export function head(input, lang) {
  return [
    { k: "p", cls: "topic", text: tl("ss.act.r.topic", lang, { topic: input.topic }) },
    { k: "p", cls: "meta", text: tl("ss.act.r.grade", lang, { g: gradeLabel(input.grade) }) },
  ];
}
export const wordsBlock = (input, lang) =>
  input.words.length
    ? [
        { k: "h", text: tl("ss.act.r.words", lang) },
        { k: "words", items: input.words },
      ]
    : [];
export const contentBlock = (input, lang) =>
  input.content
    ? [
        { k: "h", text: tl("ss.act.r.content", lang) },
        { k: "p", cls: "content", text: input.content },
      ]
    : [];
export const framesFor = (a, lang, n = 4) => [
  ...strategyFrames(a, lang).slice(0, 3),
  ...kluFrames(a.keyLanguageUses[0], lang).slice(0, n),
];

/** The teacher notes every resource carries: the strategy's steps, scaffolds and evidence of success. */
export function teacherNotes(a, input, extra = []) {
  const out = [{ k: "p", text: t("ss.act.tn.strategy", { title: a.title.en }) }];
  if (input.grade < a.gradeBand.min || input.grade > a.gradeBand.max)
    out.push({
      k: "p",
      cls: "note",
      text: t("ss.act.tn.grade", {
        g: gradeLabel(input.grade),
        min: gradeLabel(a.gradeBand.min),
        max: gradeLabel(a.gradeBand.max),
      }),
    });
  out.push(...extra);
  out.push({ k: "h", text: t("ss.act.tn.steps") });
  for (const [key, items] of [
    ["ss.u.before", a.understand.before],
    ["ss.u.during", a.understand.during],
    ["ss.u.after", a.understand.after],
  ])
    out.push({ k: "p", strong: true, text: t(key) }, { k: "list", ordered: true, items });
  out.push({ k: "h", text: t("ss.act.tn.scaffolds") });
  for (const tier of ["high", "moderate", "light"])
    out.push(
      {
        k: "p",
        strong: true,
        text: `${t(`ss.tier.${tier}`)} · ${t("ss.tier.levels")} ${a.scaffolds[tier].levels}`,
      },
      { k: "list", items: a.scaffolds[tier].tips },
    );
  out.push({ k: "h", text: t("ss.p.evidence") }, { k: "list", items: a.prepare.evidenceOfSuccess });
  return out;
}
export const draft = (lang) =>
  lang === "es" ? [{ k: "p", cls: "note", lang: "es", text: tl("ss.act.r.draft", "es") }] : [];


/* ---------- helpers ---------- */

/** Split pasted text into parts: by blank lines, or every three sentences when it is one paragraph. At most 8 parts. */
export function chunkText(text) {
  const paras = String(text)
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  let parts = paras;
  if (paras.length === 1) {
    const sentences = paras[0].match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) || [paras[0]];
    parts = [];
    for (let i = 0; i < sentences.length; i += 3)
      parts.push(
        sentences
          .slice(i, i + 3)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim(),
      );
  }
  if (parts.length > 8) parts = [...parts.slice(0, 7), parts.slice(7).join(" ")];
  return parts;
}
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Whole-word, case-insensitive match (letters in any script). */
export const hasWord = (text, w) =>
  new RegExp(`(^|[^\\p{L}\\p{N}])${reEsc(w)}($|[^\\p{L}\\p{N}])`, "iu").test(text);
/** Small-group timing: warm-up 15%, model 25%, guided 40%, check 20%; rounding goes to guided practice. */
export function timing(total) {
  const m = [0.15, 0.25, 0.4, 0.2].map((f) => Math.max(1, Math.round(total * f)));
  m[2] += total - m.reduce((x, y) => x + y, 0);
  return m;
}
