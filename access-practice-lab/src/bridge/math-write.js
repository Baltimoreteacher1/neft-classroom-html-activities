// Math -> Writing handoff: the one contract between the math surfaces (Math Literacy Studio, the Studio's Fluency Lab player)
// and the writing surfaces (/write for grades 3-8, the quick-write room for K-2). See docs/math-literacy/writing-bridge.md.
//
// A handoff carries IDS, never text: which skill, which seeded problem, which writing move, the support band, the language and,
// when the learner typed one, their short answer. The writing page regenerates the problem, the representation and the
// vocabulary from the lab's own content, and re-checks the answer itself, so a link cannot inject words, markup or URLs and
// cannot claim an answer was right. Every field is allowlisted and length-capped; any unknown, repeated or malformed field
// rejects the whole handoff (null). Nothing here names a learner, and nothing is sent anywhere: the handoff rides in the link
// and in this tab's sessionStorage only.

export const LAB = "/access-practice-lab";
export const MOVES = ["explain", "justify", "compare", "error", "graph", "investigate"];
/** The Key Language Use (src/lang/purpose.js) whose moves the feedback engine checks for each writing move. */
export const MOVE_KLU = {
  explain: "Explain",
  justify: "Argue",
  compare: "Explain",
  error: "Argue",
  graph: "Inform",
  investigate: "Inform",
};
/** Button labels on the math side, [en, es]. */
export const MOVE_LABEL = {
  explain: ["Explain your thinking in writing", "Explica tu razonamiento por escrito"],
  justify: ["Justify with evidence", "Justifica con evidencia"],
  compare: ["Compare two strategies", "Compara dos estrategias"],
  error: ["Analyze an error", "Analiza un error"],
  graph: ["Interpret the graph", "Interpreta la gráfica"],
  investigate: ["Report the investigation", "Informa sobre la investigación"],
};
export const SUPPORTS = ["more", "standard", "extension"];
export const LANGS = ["en", "es", "bi"];
export const FLUENCY_STAGES = ["practice", "investigate"];
export const MAX_TOKEN = 400;
/** A typed answer: digits, letters, and the signs a math answer uses. No quotes, angle brackets, slashes-then-slashes or URLs. */
export const ANSWER_RE = /^[0-9A-Za-z .,/:%()+\-−×÷=$¢°]{1,24}$/;
const SKILL_RE = /^g[0-8]\.[a-z][a-z0-9]{0,23}$/;
const SOURCE_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;
const CTX_RE = /^[a-z]{1,16}$/;
const MAX_SEED = 0xffffffff;
// @data field=accessPracticeLab:v1:math-write store=device purpose="Same-tab memory (sessionStorage) of up to 12 math-to-writing handoff tokens: skill id, problem seed and level, writing move, support band, language and the learner's short typed answer. No name or free text." retention="until the tab closes" delete="close the tab or clear site data" source=access-practice-lab/src/bridge/math-write.js
const SESSION_KEY = "accessPracticeLab:v1:math-write";
// Field order is part of the contract: the encoded token, and therefore the task id hash, is stable.
const FIELDS = [
  "v",
  "src",
  "skill",
  "grade",
  "seed",
  "item",
  "level",
  "ctx",
  "move",
  "support",
  "lang",
  "from",
  "studio",
  "count",
  "answer",
];

const seedOk = (s) => /^\d{1,10}$/.test(s) && Number(s) >= 1 && Number(s) <= MAX_SEED;
const str = (v) => (v == null ? "" : String(v));

/**
 * Validate a plain object of string-ish fields into a frozen handoff, or null. Both the builder (math side) and the parser
 * (writing side) go through here, so they can never disagree about what is valid.
 */
function validate(raw) {
  const f = {};
  for (const k of FIELDS) f[k] = str(raw[k]).trim();
  if (f.v !== "1") return null;
  if (!MOVES.includes(f.move) || !SUPPORTS.includes(f.support) || !LANGS.includes(f.lang))
    return null;
  if (!seedOk(f.seed) || !["1", "2", "3"].includes(f.level)) return null;
  if (f.answer && !ANSWER_RE.test(f.answer)) return null;
  const out = {
    v: 1,
    src: f.src,
    seed: Number(f.seed),
    level: Number(f.level),
    move: f.move,
    support: f.support,
    lang: f.lang,
  };
  if (f.answer) out.answer = f.answer;
  if (f.src === "mls") {
    if (!SKILL_RE.test(f.skill) || (f.ctx && !CTX_RE.test(f.ctx))) return null;
    if (f.item || f.studio || f.count) return null;
    const grade = Number(f.skill[1]);
    if (f.grade && f.grade !== String(grade)) return null;
    // "skill" (the skill page), "learn:<engine>", "play:<game>": where "Back to the math" returns.
    const m = f.from.match(/^(skill|learn|play)(?::([a-z0-9][a-z0-9-]{0,31}))?$/);
    if (!m || (m[1] === "skill") !== !m[2]) return null;
    Object.assign(out, { skill: f.skill, grade, from: f.from });
    if (f.ctx) out.ctx = f.ctx;
  } else if (f.src === "fluency") {
    if (!SOURCE_RE.test(f.skill) || !/^[0-8]$/.test(f.grade) || !FLUENCY_STAGES.includes(f.from))
      return null;
    if (f.ctx) return null;
    if (f.item && !/^(?:[0-9]|1[01])$/.test(f.item)) return null;
    if (f.studio && !SKILL_RE.test(f.studio)) return null;
    if (f.count && !["3", "5", "8"].includes(f.count)) return null;
    Object.assign(out, {
      skill: f.skill,
      grade: Number(f.grade),
      from: f.from,
      item: Number(f.item || 0),
    });
    if (f.studio) out.studio = f.studio;
    if (f.count) out.count = Number(f.count);
  } else return null;
  if (
    f.move === "investigate" &&
    !(out.from === "investigate" || out.from === "learn:modeling-workshop")
  )
    return null;
  return Object.freeze(out);
}

/** Build a handoff from the math side. Returns null for anything the contract does not allow. */
export function buildHandoff(input = {}) {
  const raw = { v: "1", ...input };
  // A typed answer that falls outside the allowlist is dropped (the learner types it in their writing instead); every
  // other bad field rejects the handoff.
  if (raw.answer != null && !ANSWER_RE.test(str(raw.answer).trim())) delete raw.answer;
  return validate(raw);
}

/** The handoff as a short query-string token, fields in contract order. */
export function encodeHandoff(h) {
  const v = h && validate(h);
  if (!v) return "";
  const q = new URLSearchParams();
  for (const k of FIELDS) if (v[k] !== undefined && v[k] !== "") q.set(k, String(v[k]));
  const token = q.toString();
  return token.length <= MAX_TOKEN ? token : "";
}

/** Parse a token from a link. Strict: any unknown or repeated field, or an over-long token, is rejected. */
export function parseHandoff(token) {
  if (typeof token !== "string" || !token || token.length > MAX_TOKEN) return null;
  let q;
  try {
    q = new URLSearchParams(token);
  } catch {
    return null;
  }
  const raw = {};
  for (const [k, v] of q) {
    if (!FIELDS.includes(k) || Object.hasOwn(raw, k)) return null;
    raw[k] = v;
  }
  return validate(raw);
}

/** 32-bit FNV-1a, base 36: a short, stable id for one problem + move, so the same problem reopens the same draft. */
export function handoffHash(h) {
  const v = h && validate(h);
  if (!v) return "";
  const key = [
    v.src,
    v.skill,
    v.grade,
    v.seed,
    v.item ?? "",
    v.level,
    v.ctx || "",
    v.move,
    v.answer || "",
  ].join("|");
  let x = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    x ^= key.charCodeAt(i);
    x = Math.imul(x, 0x01000193) >>> 0;
  }
  return x.toString(36);
}

/** Which writing band a grade writes in: K-2 uses the quick-write room (the Writing Studio tasks are grades 3-8, src/early/gate.js). */
export const writeBandOf = (grade) => (grade <= 2 ? "K-2" : grade <= 5 ? "3-5" : "6-8");
const PICKER = { 0: "K", 1: "1", 2: "2-3" };
export const templateIdFor = (h) =>
  `wrt-math-${h.move}-${{ "K-2": "k2", "3-5": "35", "6-8": "68" }[writeBandOf(h.grade)]}`;
const TASK_RE =
  /^(wrt-math-(explain|justify|compare|error|graph|investigate)-(35|68))(?:-([0-9a-z]{1,8}))?$/;
/** A /write task id: the template plus the problem hash. */
export function parseTaskId(id) {
  const m = TASK_RE.exec(String(id || ""));
  return m
    ? { template: m[1], move: m[2], band: m[3] === "35" ? "3-5" : "6-8", hash: m[4] || "" }
    : null;
}

/** Where the writing opens: /write/<task> for grades 3-8, the K-2 quick-write room otherwise. "" when invalid. */
export function writeHref(h) {
  const token = encodeHandoff(h);
  if (!token) return "";
  const math = encodeURIComponent(token);
  if (h.grade <= 2) return `${LAB}/write?tab=quick&grades=${PICKER[h.grade]}&math=${math}`;
  return `${LAB}/write/${templateIdFor(h)}-${handoffHash(h)}?grades=${h.grade <= 5 ? "4-5" : "6-8"}&math=${math}`;
}

/** "Back to the math": rebuilt from validated fields only, so it always names a lab route and the same seeded problem. */
export function returnHref(h) {
  const v = h && validate(h);
  if (!v) return `${LAB}/math-literacy`;
  if (v.src === "fluency") {
    // Same shape and order as fluencyHref (src/mls/fluency-launch.js); tools/mls-write-bridge.test.mjs proves they agree.
    const q = new URLSearchParams({
      stage: v.from,
      support: v.support,
      level: String(v.level),
      lang: v.lang,
      seed: String(v.seed),
    });
    if (v.count) q.set("count", String(v.count));
    if (v.studio) q.set("studio", v.studio);
    return `${LAB}/math-literacy/fluency/${v.grade}/${v.skill}?${q}`;
  }
  const path = v.skill.replace(".", "-");
  const [kind, sub] = v.from.split(":");
  const q = new URLSearchParams({
    support: v.support,
    level: String(v.level),
    seed: String(v.seed),
  });
  return kind === "skill"
    ? `${LAB}/math-literacy/skill/${path}?${q}`
    : `${LAB}/math-literacy/${kind}/${path}/${sub}?${q}`;
}

/** Same-tab memory (sessionStorage) of recent tokens by hash, so a reload or a link without ?math= keeps the evidence. */
export function rememberHandoff(token) {
  const h = parseHandoff(token);
  if (!h) return;
  try {
    const map = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "{}");
    const next = { [handoffHash(h)]: token, ...map };
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify(Object.fromEntries(Object.entries(next).slice(0, 12))),
    );
  } catch {
    /* storage blocked: the link still carries the handoff */
  }
}
export function recallHandoff(hash) {
  try {
    const token = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "{}")[hash];
    const h = parseHandoff(token);
    return h && handoffHash(h) === hash ? token : "";
  } catch {
    return "";
  }
}
