// Checks for written lesson records (lesson-content/<unit>.mjs). Shared by the validator and its tests.
import { FUNCTIONS, needsTitle, resolveWord } from "../../../../functions/_lib/bcpss/lesson-generator.js";

const str = (v, min = 1, max = Infinity) =>
  typeof v === "string" && v.trim().length >= min && v.trim().length <= max;
const list = (v, min, max = min) => Array.isArray(v) && v.length >= min && v.length <= max;
const distinct = (a) => new Set(a.map((x) => String(x).trim().toLowerCase())).size === a.length;
const FIELDS = new Set(["ref", "t", "goal", "fn", "words", "model", "say", "do", "act", "check", "watch"]);
const SHAPES = ["sort", "steps", "fix", "match", "talk", "build"];

// ── Arithmetic in statements that claim to be true ───────────────────────────
const NUM = String.raw`\$?-?\d[\d,]*(?:\.\d+)?(?:\/\d+)?`;
const EQ = new RegExp(
  String.raw`(?<![\w./+×÷*=−)-]\s?)(${NUM}(?:\s*[+\-−×÷]\s*${NUM})+)\s*=\s*(${NUM})(?![\w/%°]|\s*[+\-−×÷(/^]|\.\d|,\d)`,
  "g",
);
const val = (t) => {
  const [a, b] = t.replace(/[$,]/g, "").replace("−", "-").split("/");
  return b ? Number(a) / Number(b) : Number(a);
};
/** Returns the false equations ("6 + 5 = 12") found in a text. Skips anything it cannot read for certain. */
export function falseEquations(text) {
  const bad = [];
  for (const [whole, left, right] of String(text).matchAll(EQ)) {
    const parts = left.split(/\s+([+\-−×÷])\s+/);
    if (parts.length % 2 === 0 || parts.some((p, i) => i % 2 === 0 && !Number.isFinite(val(p)))) continue;
    const terms = [val(parts[0])];
    const ops = [];
    for (let i = 1; i < parts.length; i += 2) {
      const n = val(parts[i + 1]);
      if (parts[i] === "×") terms[terms.length - 1] *= n;
      else if (parts[i] === "÷") terms[terms.length - 1] /= n;
      else {
        ops.push(parts[i]);
        terms.push(n);
      }
    }
    const got = terms.reduce((sum, n, i) => (i === 0 ? n : ops[i - 1] === "+" ? sum + n : sum - n), 0);
    if (Math.abs(got - val(right)) > 1e-6) bad.push(whole.trim());
  }
  return bad;
}

/** Every text in a record that claims something true (wrong choices and mistakes to fix are left out). */
function trueTexts(r) {
  const out = [r.goal, r.model.replace(/\|/g, " "), r.say[2], ...r.act, ...r.check.flatMap((c) => [c[1], c[4]])];
  for (const w of r.words) if (Array.isArray(w)) out.push(w[2], w[3]);
  for (const f of r.do.fix || []) out.push(f[1], f[4]);
  out.push(...(r.do.steps || []), ...(r.do.match || []).map(([a, b]) => `${a} ; ${b}`));
  return out;
}

export function checkRecord(r, { row, map, studio, unit }, add) {
  const c = `${unit.id} ${row.ref}${row.part ? ` part ${row.part}` : ""}`;
  const bad = (m) => add(`${c}: ${m}`);
  if (r.ref !== row.ref) return bad(`record says "${r.ref}"`);
  for (const k of Object.keys(r)) if (!FIELDS.has(k)) bad(`unknown field "${k}"`);
  if (needsTitle(map, row)) {
    if (!str(r.t, 6, 70)) bad("needs t, a 6-70 character title");
  } else if (r.t) bad("drop t: the curriculum title is used");
  if (!str(r.goal, 12, 110) || /^(I can|Students|to) |\.$/i.test(r.goal)) bad("goal is a 12-110 character verb phrase that follows “I can”, no period");
  if (!FUNCTIONS[r.fn]) bad(`fn must be one of ${Object.keys(FUNCTIONS).join(", ")}`);
  if (!list(r.words, 3)) return bad("exactly 3 words");
  const words = [];
  for (const w of r.words) {
    try {
      words.push(resolveWord(unit.id, studio, w));
    } catch (e) {
      bad(e.message);
      continue;
    }
    if (typeof w === "string") continue;
    const [term, pos, def, example, es, cognate, icon, cue] = w;
    if (w.length !== 8 || ![term, pos, es, icon].every((x) => str(x)) || !str(def, 8, 130) || !str(example, 8, 150) || !str(cue, 8, 110))
      bad(`word "${term}" needs [term, pos, def, example, es, cognate, icon, cue]`);
    else {
      if (!["true", "partial", "false_friend", "none"].includes(cognate)) bad(`word "${term}": cognate is true, partial, false_friend or none`);
      const has = (s) => new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i").test(s);
      if (has(def)) bad(`word "${term}": the meaning uses the word itself`);
      if (!example.toLowerCase().includes(term.toLowerCase().slice(0, Math.max(3, term.length - 2)))) bad(`word "${term}": the example must use the word`);
      if (studio.vocab.some((v) => v.term.toLowerCase() === term.toLowerCase())) bad(`word "${term}" is a unit word card: write it as a plain string`);
    }
  }
  if (!distinct(words.map((w) => w.term))) bad("words repeat");
  const chunks = String(r.model || "").split("|").map((s) => s.trim());
  if (!list(chunks, 3, 6) || chunks.some((s) => !s) || !distinct(chunks)) bad("model needs 3-6 different parts split by |");
  if (!/[.!?]$/.test(r.model || "") || (r.model || "").length > 230) bad("model ends with a period and stays under 230 characters");
  if (!(list(r.say, 3) && str(r.say[0], 12, 190) && str(r.say[1], 8, 160) && r.say[1].includes("___") && str(r.say[2], 20, 330))) bad("say is [question, frame with ___, model answer of 20+ characters]");
  const shape = Object.keys(r.do || {}).filter((k) => SHAPES.includes(k));
  if (shape.length !== 1) bad(`do needs exactly one of ${SHAPES.join(", ")}`);
  const d = r.do || {};
  if (d.sort) {
    const items = d.sort.flatMap((g) => g[1]);
    if (!list(d.sort, 2, 3) || !list(items, 6, 10) || !distinct(items) || d.sort.some((g) => !str(g[0]) || g[1].length < 2)) bad("sort is 2-3 groups [name, [cards]] with 6-10 different cards, 2+ in each");
  }
  if (d.steps && !(str(d.title, 6, 80) && list(d.steps, 4, 6) && distinct(d.steps))) bad("steps needs a title and 4-6 different steps in order");
  if (d.fix && !(list(d.fix, 2, 3) && d.fix.every((f) => list(f, 5) && f.every((x) => str(x, 1, 200)) && distinct(f.slice(0, 4)) && str(f[4], 12)))) bad("fix is 2-3 rows [mistake, best fix, other, other, why]");
  if (d.match && !(list(d.labels, 2) && list(d.match, 4, 6) && distinct(d.match.map((m) => m[0])) && distinct(d.match.map((m) => m[1])))) bad("match needs labels [left, right] and 4-6 different pairs");
  if (d.talk && !(list(d.talk, 3, 4) && d.talk.every((t) => list(t, 3) && t.every((x) => str(x, 6, 190))))) bad("talk is 3-4 rows [prompt, starter, follow-up]");
  if (d.build && !(list(d.build, 3, 5) && d.build.every((b) => list(b, 3) && list(b[1], 2, 4) && b[1].join("") === b[0] && str(b[2], 6)))) bad("build is 3-5 rows [word, [parts that join to it], meaning]");
  if (!(list(r.act, 3, 4) && r.act.every((a) => str(a, 8, 120)) && distinct(r.act))) bad("act is 3-4 different commands of 8-120 characters");
  if (!(list(r.check, 2, 3) && r.check.every((k) => list(k, 5) && str(k[0], 8, 220) && distinct(k.slice(1, 4)) && str(k[4], 12, 200)))) bad("check is 2-3 rows [question, right, wrong, wrong, why]");
  if (!str(r.watch, 20, 190)) bad("watch is one sentence on a likely mistake");
  const all = JSON.stringify(r);
  const banned = /—|\bESOL\b|this unit\b|\bwarrant|\bsyntax\b|academic language|tier 2|\bdelve|\bunlock|\btimer\b/i.exec(all);
  if (banned) bad(`do not write "${banned[0]}"`);
  if (problemsIn(r)) return;
  for (const t of trueTexts(r)) for (const e of falseEquations(t)) bad(`false equation: ${e}`);
}
const problemsIn = (r) => !r.model || !r.say || !r.act || !r.check || !r.do;

/** Longest answer is always right, or one lesson copied from another: both make practice guessable. */
export function checkUnitRecords(records, unitId, add) {
  const rows = records.filter(Boolean);
  const checks = rows.flatMap((r) => r.check || []);
  const longest = checks.filter((k) => k[1].length > Math.max(k[2].length, k[3].length) + 8).length;
  if (checks.length >= 10 && longest / checks.length > 0.45) add(`${unitId}: the right answer is clearly the longest in ${longest} of ${checks.length} checks`);
  const shapes = rows.map((r) => SHAPES.find((k) => r.do?.[k]));
  for (const k of SHAPES) {
    const n = shapes.filter((x) => x === k).length;
    if (rows.length >= 6 && n > rows.length / 2) add(`${unitId}: ${n} of ${rows.length} lessons use the "${k}" activity; vary them`);
  }
  for (const [name, get] of [
    ["goal", (r) => r.goal],
    ["model", (r) => r.model],
    ["question", (r) => r.say?.[0]],
    ["check question", (r) => r.check?.map((k) => `${k[0]} ${k[1]}`)],
  ]) {
    const seen = new Set();
    for (const v of rows.flatMap(get)) {
      const k = String(v).toLowerCase();
      if (seen.has(k)) add(`${unitId}: the same ${name} is used twice: ${k.slice(0, 80)}`);
      seen.add(k);
    }
  }
}
