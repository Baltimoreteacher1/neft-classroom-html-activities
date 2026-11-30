// Word Problem Lab (Math Literacy Studio): pure logic, no DOM. Launch links, deterministic word problems for every Studio skill,
// the answer checker, and the parallel worked example. Reading strategies and written-response guidance are in wordlab-guide.js;
// the annotation tools in wordlab-marks.js (both re-exported here).
//
// A problem's mathematics is exact (rational arithmetic) and identical in every language and support level: only the words around
// it change. Problems are original; none is copied from a published curriculum.
import { CORE } from "./wordlab-kinds-core.js";
import { KINDS as KK, SKILLS as SK } from "./wordlab-skills-gk.js";
import { KINDS as K12, SKILLS as S12 } from "./wordlab-skills-g12.js";
import { KINDS as K34, SKILLS as S34 } from "./wordlab-skills-g34.js";
import { KINDS as K56, SKILLS as S56 } from "./wordlab-skills-g56.js";
import { KINDS as K78, SKILLS as S78 } from "./wordlab-skills-g78.js";
import { compile, fr, groupSpans, makeRng, MODELS, N, num, ratText, X } from "./wordlab-kit.js";

export * from "./wordlab-guide.js";
export * from "./wordlab-marks.js";

export const WORDS_ROOT = "/access-practice-lab/math-literacy/words";
const registry = { ...CORE };
for (const group of [KK, K12, K34, K56, K78])
  for (const [name, fn] of Object.entries(group)) {
    if (registry[name]) throw new Error(`word problem kind defined twice: ${name}`);
    registry[name] = fn;
  }
/** skillId -> [[kindName, params?], ...] */
export const SKILL_KINDS = { ...SK, ...S12, ...S34, ...S56, ...S78 };
export const WORD_SKILL_IDS = Object.keys(SKILL_KINDS);
export const hasWordProblems = (skillId) => Object.hasOwn(SKILL_KINDS, skillId);

// ------------------------------------------------------------------------------------------------------------ launch links
const BANDS_RANGE = [1, 2, 3, 4, 5];
const SUPPORT_LEVEL = { more: 2, standard: 3, extension: 5 };
const oneOf = (v, list, fallback) => (typeof v === "string" && list.includes(v) ? v : fallback);
const intIn = (v, lo, hi, fallback) => {
  const t = typeof v === "number" ? String(v) : v;
  return typeof t === "string" && /^\d{1,10}$/.test(t) && Number(t) >= lo && Number(t) <= hi
    ? Number(t)
    : fallback;
};
const idOf = (raw) => {
  const t = typeof raw === "string" ? raw.replace(/^(g[0-8])-/, "$1.") : "";
  return hasWordProblems(t) ? t : "";
};
export const wordsPath = (skillId) => skillId.replace(".", "-");

/**
 * Validate and clamp launch options against an allowlist. Returns null for an unknown skill. Anything else falls back to a default,
 * so a copied or hostile link can only select settings, never content: { skillId, n 1-8, seed 1..4294967295, band 1-5 (the
 * written-response support level), lang en|es|bi, support more|standard|extension, item index }.
 */
export function wordsLaunch(skillId, opts = {}) {
  const id = idOf(skillId);
  if (!id) return null;
  const src = opts && typeof opts === "object" && !Array.isArray(opts) ? opts : {};
  // only own properties count, so an inherited value can never select a setting
  const o = Object.fromEntries(["n", "seed", "band", "lang", "support", "item"].filter((k) => Object.hasOwn(src, k)).map((k) => [k, src[k]]));
  const support = oneOf(o.support, ["more", "standard", "extension"], "standard");
  const n = intIn(o.n, 1, 8, 4);
  return {
    skillId: id,
    n,
    seed: intIn(o.seed, 1, 0xffffffff, 1),
    band: intIn(o.band, 1, 5, SUPPORT_LEVEL[support]),
    lang: oneOf(o.lang, ["en", "es", "bi"], "en"),
    support,
    item: intIn(o.item, 0, n - 1, 0),
  };
}
/** The Word Lab link for a skill. Only validated settings reach the query string. */
export function wordsHref(skillId, opts = {}) {
  const c = wordsLaunch(skillId, opts);
  if (!c) return "";
  const q = new URLSearchParams({
    n: c.n,
    seed: c.seed,
    band: c.band,
    lang: c.lang,
    support: c.support,
  });
  if (c.item) q.set("item", c.item);
  return `${WORDS_ROOT}/${wordsPath(c.skillId)}?${q}`;
}
export { BANDS_RANGE };

// ------------------------------------------------------------------------------------------------------------ number reading
/** A typed number to an exact rational, or null. Accepts 12, 2.5, 3/4, 2 1/2, -3, 1,200, $4.50, 75%, and a trailing unit word. */
export function parseNumber(text) {
  const s = String(text ?? "")
    .replace(/[−–]/g, "-")
    .replace(/\$/g, "")
    .replace(/(\d),(?=\d{3}(\D|$))/g, "$1")
    .trim();
  const m =
    /^(-?)\s*(?:(\d+)\s+(\d+)\s*\/\s*(\d+)|(\d+)\s*\/\s*(\d+)|(\d+\.\d+|\.\d+|\d+))\s*(%|[A-Za-zÀ-ÿ°².\s/]*)$/.exec(
      s,
    );
  if (!m) return null;
  const sign = m[1] ? -1 : 1;
  let v;
  if (m[2]) v = m[4] === "0" ? null : fr(Number(m[2]) * Number(m[4]) + Number(m[3]), Number(m[4]));
  else if (m[5]) v = m[6] === "0" ? null : fr(Number(m[5]), Number(m[6]));
  else {
    const [i, f = ""] = m[7].split(".");
    v = fr(Number((i || "0") + f), 10 ** f.length);
  }
  return v ? fr(sign * v.n, v.d) : null;
}
const parsePair = (text) => {
  const parts = String(text ?? "")
    .replace(/^[\s(]+|[\s)]+$/g, "")
    .split(/\s*[,;]\s*/);
  if (parts.length !== 2) return null;
  const [a, b] = parts.map(parseNumber);
  return a && b ? [a, b] : null;
};
const minutesOf = (text) => {
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*(?:am|pm|a\.m\.|p\.m\.|o'clock)?\s*$/i.exec(
    String(text ?? ""),
  );
  return m && Number(m[1]) <= 12 && Number(m[2] ?? 0) < 60
    ? ((Number(m[1]) % 12) * 60 + Number(m[2] ?? 0)) % 720
    : null;
};
const norm = (s) =>
  String(s ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
const eqFr = (a, b) => a && b && a.n === b.n && a.d === b.d;
/** "$9.40" style display for a rational: integer, exact decimal, or fraction. */
export function showNumber(v) {
  if (v.d === 1) return num(v.n);
  let d = v.d;
  for (const p of [2, 5]) while (d % p === 0) d /= p;
  if (d !== 1) return `${v.n}/${v.d}`;
  for (let places = 1; places < 9; places++)
    if ((v.n * 10 ** places) % v.d === 0) return (v.n / v.d).toFixed(places);
  return `${v.n}/${v.d}`;
}
const toFr = (v) => {
  if (v && typeof v === "object" && "n" in v && "d" in v) return fr(v.n, v.d);
  if (Number.isInteger(v)) return fr(v);
  const f = typeof v === "string" ? parseNumber(v) : null;
  if (!f)
    throw new Error(`word problem answer must be an integer, an exact string or a Fr, got ${v}`);
  return f;
};
const both = (v) => (typeof v === "string" ? { en: v, es: v } : v);

function finishAnswer(a) {
  const unit = a.unit ? both(a.unit) : null;
  if (a.kind === "number") {
    const v = toFr(a.value);
    return { kind: "number", value: ratText(v), unit, show: both(a.show ?? showNumber(v)) };
  }
  if (a.kind === "pair") {
    const v = a.value.map(toFr);
    return {
      kind: "pair",
      value: v.map(ratText),
      unit,
      show: both(`(${v.map(showNumber).join(", ")})`),
    };
  }
  if (a.kind === "time") return { kind: "time", value: a.value, unit: null, show: both(a.value) };
  if (a.kind === "choice")
    return {
      kind: "choice",
      options: a.options.map(both),
      index: a.index,
      unit: null,
      show: a.options[a.index] ? both(a.options[a.index]) : both(""),
    };
  throw new Error(`unknown answer kind ${a.kind}`);
}
/** Is a typed answer right? { ok, reason: "empty" | "format" | "wrong" | null } */
export function checkAnswer(problem, input) {
  const a = problem.answer;
  if (a.kind === "choice") {
    const t = typeof input === "number" ? input : null;
    const byText = a.options.findIndex(
      (o) => norm(o.en) === norm(input) || norm(o.es) === norm(input),
    );
    const idx = t ?? (byText >= 0 ? byText : null);
    if (idx === null) return { ok: false, reason: "empty" };
    return { ok: idx === a.index, reason: idx === a.index ? null : "wrong" };
  }
  if (!String(input ?? "").trim()) return { ok: false, reason: "empty" };
  if (a.kind === "number") {
    const got = parseNumber(input);
    return got
      ? {
          ok: eqFr(got, parseNumber(a.value)),
          reason: eqFr(got, parseNumber(a.value)) ? null : "wrong",
        }
      : { ok: false, reason: "format" };
  }
  if (a.kind === "pair") {
    const got = parsePair(input);
    const ok = Boolean(got) && got.every((g, i) => eqFr(g, parseNumber(a.value[i])));
    return { ok, reason: ok ? null : got ? "wrong" : "format" };
  }
  const got = minutesOf(input);
  return got === null
    ? { ok: false, reason: "format" }
    : { ok: got === minutesOf(a.value), reason: got === minutesOf(a.value) ? null : "wrong" };
}

// ------------------------------------------------------------------------------------------------------------ building problems
const EXTRAS = [
  { en: () => "It is a sunny day.", es: () => "Es un día soleado." },
  { en: (n) => `The classroom has ${N(n)} windows.`, es: (n) => `El salón tiene ${N(n)} ventanas.` },
  { en: () => "The class meets on Tuesday.", es: () => "La clase se reúne los martes." },
  { en: () => "The walls are painted blue.", es: () => "Las paredes están pintadas de azul." },
  { en: (n) => `A bus passes by ${N(n)} times a day.`, es: (n) => `Un autobús pasa ${n} veces al día.` },
];
/** Add one sentence the problem does not need (grade 3 and up, about half the time), just before the question. */
function withExtra(spec, r) {
  const e = r.pick(EXTRAS);
  const n = r.int(3, 9);
  const place = (text, add) => {
    const at = text.lastIndexOf("[q ");
    return at < 0 ? text : `${text.slice(0, at)}${X(add)} ${text.slice(at)}`;
  };
  return { ...spec, en: place(spec.en, e.en(n)), es: place(spec.es, e.es(n)) };
}
const tokensIn = (text) =>
  (text.match(/\d[\d,]*(?:\.\d+)?(?:\/\d+)?/g) || []).map(parseNumber).filter(Boolean);
const prettyExpr = (e) =>
  String(e)
    .replace(/\*/g, " × ")
    .replace(/([)(])\/|\/([)(])/g, (m) => m.replace("/", " ÷ "))
    .replace(/\+/g, " + ")
    .replace(/-/g, " − ")
    .replace(/\s+/g, " ")
    .trim();
const STRATEGY = [
  "Read the question again. Say in your own words what you must find. Then decide: do you put together, take away, compare, or share?",
  "Lee la pregunta otra vez. Di con tus propias palabras qué tienes que hallar. Luego decide: ¿juntas, quitas, comparas o repartes?",
];

function think(spec, answer, solution) {
  const unitEn =
    answer.unit && answer.unit.en !== "%" ? ` ${answer.unit.en}` : (answer.unit?.en ?? "");
  const unitEs =
    answer.unit && answer.unit.es !== "%" ? ` ${answer.unit.es}` : (answer.unit?.es ?? "");
  const work =
    spec.work ??
    (solution.expr
      ? [
          `${prettyExpr(solution.expr)} = ${answer.show.en}`,
          `${prettyExpr(solution.expr)} = ${answer.show.es}`,
        ]
      : [
          "Compare, then choose what the question asks for.",
          "Compara y elige lo que pide la pregunta.",
        ]);
  return {
    en: [
      `Read: ${spec.gloss[0]}`,
      `Plan: ${spec.plan[0]}`,
      `Solve: ${work[0]}${spec.work ? "" : unitEn}`,
      `Check: my answer is ${answer.show.en}${answer.unit?.en === "%" ? "" : unitEn}. It answers the question, and the unit matches what the question asks about.`,
    ],
    es: [
      `Leo: ${spec.gloss[1]}`,
      `Planeo: ${spec.plan[1]}`,
      `Resuelvo: ${work[1]}${spec.work ? "" : unitEs}`,
      `Compruebo: mi respuesta es ${answer.show.es}${answer.unit?.es === "%" ? "" : unitEs}. Responde la pregunta, y la unidad coincide con lo que pregunta el problema.`,
    ],
  };
}

function finish(skillId, seed, index, name, params, spec, r, taken) {
  const grade = Number(skillId[1]);
  const s = grade >= 3 && !spec.noExtra && r.chance(0.5) ? withExtra(spec, r) : spec;
  const en = compile(s.en);
  const es = compile(s.es);
  const answer = finishAnswer(s.answer);
  if (taken.has(en.text)) return null;
  // a problem never states its own answer: no number written in it equals the answer
  if (answer.kind === "number" && tokensIn(en.text).some((t) => eqFr(t, parseNumber(answer.value))))
    return null;
  const spans = groupSpans(en.spans);
  const spansEs = groupSpans(es.spans);
  if (spans.question.length !== 1 || spansEs.question.length !== 1)
    throw new Error(`${name}: exactly one question mark needed in ${en.text}`);
  const solution = s.solution ?? {};
  const out = {
    id: `${skillId}:${seed}:${index}`,
    skillId,
    seed,
    index,
    kind: name,
    params,
    text: en.text,
    textEs: es.text,
    spans,
    spansEs,
    answer,
    solution,
    gloss: { en: s.gloss[0], es: s.gloss[1] },
    strategy: { en: (s.strategy ?? STRATEGY)[0], es: (s.strategy ?? STRATEGY)[1] },
    plan: { en: s.plan[0], es: s.plan[1] },
    model: { key: s.model ?? "sketch", ...MODELS[s.model ?? "sketch"] },
    think: think(s, answer, solution),
    constants: s.constants ?? solution.constants ?? [],
    extras: groupSpans(en.spans).extra.length,
  };
  Object.defineProperty(out, "check", {
    value: (input) => checkAnswer(out, input),
    enumerable: false,
  });
  return out;
}

function buildOne(skillId, seed, index, entry, tag, taken) {
  const [name, params = {}] = entry;
  const fn = registry[name];
  if (!fn) throw new Error(`unknown word problem kind ${name} for ${skillId}`);
  for (let a = 0; a < 80; a++) {
    const r = makeRng(`wl:${skillId}:${seed}:${index}:${name}:${tag}:${a}`);
    const p = finish(skillId, seed, index, name, params, fn(r, params), r, taken);
    if (p) return p;
  }
  throw new Error(`no valid ${name} problem for ${skillId} seed ${seed}`);
}

/** `count` deterministic word problems for a skill, kinds rotated from the seed, all distinct. [] for an unknown skill. */
export function getWordProblems(skillId, seed = 1, count = 4) {
  const id = idOf(skillId);
  if (!id) return [];
  const sd = intIn(seed, 1, 0xffffffff, 1);
  const entries = SKILL_KINDS[id];
  const n = Math.max(1, Math.min(12, Math.trunc(Number(count)) || 1));
  const taken = new Set();
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = buildOne(id, sd, i, entries[(sd + i) % entries.length], "p", taken);
    taken.add(p.text);
    out.push(p);
  }
  return out;
}

/** A solved parallel problem of the same kind with DIFFERENT numbers, for the last hint. Deterministic from the problem. */
export function workedExample(problem) {
  const entry = SKILL_KINDS[problem.skillId].find((e) => e[0] === problem.kind);
  const mine = new Set(tokensIn(problem.text).map((t) => ratText(t)));
  let best = null;
  for (let a = 0; a < 40; a++) {
    const p = buildOne(
      problem.skillId,
      problem.seed,
      problem.index,
      entry,
      `ex${a}`,
      new Set([problem.text]),
    );
    if (p.answer.show.en === problem.answer.show.en && p.answer.kind !== "choice") continue;
    best ??= p;
    if (!tokensIn(p.text).some((t) => mine.has(ratText(t)))) return p;
  }
  return best;
}

/** How many kinds and which kinds each skill uses, for coverage reports. */
export const kindsFor = (skillId) => (SKILL_KINDS[skillId] || []).map((e) => e[0]);
export const KIND_NAMES = Object.keys(registry);
