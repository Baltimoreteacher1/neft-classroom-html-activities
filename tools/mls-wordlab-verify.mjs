#!/usr/bin/env node
// Word Problem Lab check: sweeps every Studio skill x N seeds and recomputes each answer with an exact-rational evaluator that is
// independent of the generators (scripts/lib/rational.mjs, BigInt fractions), then checks spans, Spanish, and that no problem states its
// own answer. Prints coverage. Exit 1 on any failure.
//   node tools/mls-wordlab-verify.mjs [--seeds 30] [--count 8] [--skills g3.,g6.percents] [--quiet]
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  getWordProblems,
  SKILL_KINDS,
  WORD_SKILL_IDS,
} from "../access-practice-lab/src/mls/wordlab.js";
import { evaluateExpression, Rat } from "../scripts/lib/rational.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const inventoryIds = () =>
  JSON.parse(
    readFileSync(join(ROOT, "access-practice-lab/content/mls/inventory.json"), "utf8"),
  ).skills.map((s) => s.id);

const ev = (e) => {
  const v = evaluateExpression(String(e));
  if (!v) throw new Error(`cannot evaluate "${e}"`);
  return v;
};
const lit = (v) => ev(String(v));
const SUPERS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const atoms = (text) =>
  new Set(
    (
      String(text)
        .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => SUPERS.indexOf(c))
        .replace(/(\d),(?=\d{3}\b)/g, "$1")
        .match(/\d+(?:\.\d+)?/g) || []
    ).map(Number),
  );
const strip = (s) => String(s).replace(/[−–]/g, "-");
const asRat = (s) => Rat.from(String(strip(s))) ?? evaluateExpression(strip(s));
const minutes = (t) => {
  const [h, m = "0"] = String(t).split(":");
  return ((Number(h) % 12) * 60 + Number(m)) % 720;
};
const gcdN = (a, b) => (b ? gcdN(b, a % b) : Math.abs(a));
const sorted = (vals) =>
  vals.map((v) => ev(v)).sort((a, b) => (a.sub(b).n < 0n ? -1 : a.sub(b).n > 0n ? 1 : 0));

/** Recompute a problem's answer from `solution` alone. Returns an error string, or null when it agrees. */
export function verifySolution(p) {
  const a = p.answer;
  const s = p.solution || {};
  const wantNumber = () => {
    if (a.kind !== "number") return "solution gives a number but the answer is not a number";
    return null;
  };
  const same = (rat) =>
    rat.eq(lit(a.value)) ? null : `recomputed ${rat} but the answer is ${a.value}`;
  if (s.expr !== undefined && s.power === undefined) return wantNumber() || same(ev(s.expr));
  if (s.expr !== undefined) {
    if (a.kind !== "number") return "power solution needs a number answer";
    return lit(a.value)
      .pow(Rat.from(BigInt(s.power)))
      .eq(ev(s.expr))
      ? null
      : `answer^${s.power} is not ${s.expr}`;
  }
  if (s.pair) {
    if (a.kind !== "pair") return "pair solution needs a pair answer";
    return s.pair.every((e, i) => ev(e).eq(lit(a.value[i])))
      ? null
      : `pair recomputes to ${s.pair.map((e) => ev(e))}, answer is ${a.value}`;
  }
  if (s.pick) {
    if (a.kind !== "choice") return "pick solution needs a choice answer";
    const vals = s.pick.values.map((e) => ev(e));
    const best = vals.reduce(
      (b, v, i) =>
        s.pick.rule === "min" ? (v.sub(vals[b]).n < 0n ? i : b) : v.sub(vals[b]).n > 0n ? i : b,
      0,
    );
    if (vals.filter((v) => v.eq(vals[best])).length > 1) return "pick has a tie";
    return best === a.index ? null : `pick recomputes to option ${best}, answer is ${a.index}`;
  }
  if (s.pattern) {
    // repeating pattern: the next item is unit[shown mod unit length]; the option with that English label must be the answer
    if (a.kind !== "choice") return "pattern solution needs a choice answer";
    const { unit, shown } = s.pattern;
    if (!Array.isArray(unit) || unit.length < 2 || !Number.isInteger(shown) || shown < unit.length)
      return "pattern needs a unit of 2 or more and at least one full repeat shown";
    const want = unit[shown % unit.length];
    const idx = a.options.findIndex((o) => o.en === want);
    return idx === a.index
      ? null
      : `pattern continues with ${want} (option ${idx}), answer is ${a.index}`;
  }
  if (s.truth) {
    if (a.kind !== "choice") return "truth solution needs a choice answer";
    const m = /^(.+?)(<=|>=|!=|==|<|>)(.+)$/.exec(s.truth);
    if (!m) return `bad truth "${s.truth}"`;
    const c = ev(m[1]).sub(ev(m[3]));
    const sign = c.n < 0n ? -1 : c.n > 0n ? 1 : 0;
    const t = {
      "<": sign < 0,
      "<=": sign <= 0,
      ">": sign > 0,
      ">=": sign >= 0,
      "==": sign === 0,
      "!=": sign !== 0,
    }[m[2]];
    return a.index === (t ? 0 : 1)
      ? null
      : `truth is ${t}, so option ${t ? 0 : 1} (Yes first, No second), answer is ${a.index}`;
  }
  if (s.lcm)
    return wantNumber() || same(Rat.from(BigInt(s.lcm.reduce((x, y) => (x * y) / gcdN(x, y)))));
  if (s.gcd) return wantNumber() || same(Rat.from(BigInt(s.gcd.reduce((x, y) => gcdN(x, y)))));
  if (s.factorPairs) {
    let c = 0;
    for (let i = 1; i * i <= s.factorPairs; i++) if (s.factorPairs % i === 0) c++;
    return wantNumber() || same(Rat.from(BigInt(c)));
  }
  if (s.isPrime) {
    let prime = s.isPrime > 1;
    for (let i = 2; i * i <= s.isPrime; i++) if (s.isPrime % i === 0) prime = false;
    return a.index === (prime ? 0 : 1)
      ? null
      : `isPrime(${s.isPrime}) is ${prime} (Yes first, No second)`;
  }
  if (s.time) {
    const got = (minutes(s.time.start) + (s.time.plus ?? 0) - (s.time.minus ?? 0) + 7200) % 720;
    return a.kind === "time" && got === minutes(a.value)
      ? null
      : `time recomputes to ${got} minutes past 12, answer ${a.value}`;
  }
  if (s.median) {
    const v = sorted(s.median);
    const m =
      v.length % 2
        ? v[(v.length - 1) / 2]
        : v[v.length / 2 - 1].add(v[v.length / 2]).div(Rat.from(2n));
    return wantNumber() || same(m);
  }
  if (s.mode) {
    const counts = new Map();
    for (const x of s.mode) counts.set(String(x), (counts.get(String(x)) ?? 0) + 1);
    const top = Math.max(...counts.values());
    const winners = [...counts].filter(([, n]) => n === top);
    return winners.length !== 1 ? "mode is not unique" : wantNumber() || same(ev(winners[0][0]));
  }
  if (s.system) {
    const { a1, b1, c1, a2, b2, c2, ask } = s.system;
    const det = a1 * b2 - a2 * b1;
    if (!det) return "system has no unique solution";
    const x = new Rat(BigInt(c1 * b2 - c2 * b1), BigInt(det));
    const y = new Rat(BigInt(a1 * c2 - a2 * c1), BigInt(det));
    return wantNumber() || same(ask === "y" ? y : x);
  }
  if (s.nearestSqrt)
    return wantNumber() || same(Rat.from(BigInt(Math.round(Math.sqrt(s.nearestSqrt)))));
  if (s.trend) {
    const n = s.trend.length;
    const mx = s.trend.reduce((t, q) => t + q[0], 0) / n;
    const my = s.trend.reduce((t, q) => t + q[1], 0) / n;
    const cov = s.trend.reduce((t, q) => t + (q[0] - mx) * (q[1] - my), 0);
    const r =
      cov /
      Math.sqrt(
        s.trend.reduce((t, q) => t + (q[0] - mx) ** 2, 0) *
          s.trend.reduce((t, q) => t + (q[1] - my) ** 2, 0),
      );
    const idx = r >= 0.7 ? 0 : r <= -0.7 ? 1 : Math.abs(r) < 0.3 ? 2 : -1;
    return idx >= 0 && idx === a.index
      ? null
      : `trend r=${r.toFixed(2)} gives option ${idx} (positive, negative, none), answer ${a.index}`;
  }
  return "problem has no recognised solution";
}

const FRENCH_LEAK = /\b(the|and|how many|has|have|each|with|from|which|what)\b/i;
const NUM_TOKEN = /\d[\d,]*(?:\.\d+)?(?:\/\d+)?/g;
const numTokens = (text) => (text.match(NUM_TOKEN) || []).map((t) => asRat(t)).filter(Boolean);

/** Every check for one problem. Returns a list of failure strings (empty when it passes). */
export function verifyProblem(p) {
  const bad = [];
  const fail = (m) => bad.push(m);
  try {
    const err = verifySolution(p);
    if (err) fail(`answer: ${err}`);
  } catch (e) {
    fail(`solution: ${e.message}`);
  }
  for (const [lang, text, spans] of [
    ["en", p.text, p.spans],
    ["es", p.textEs, p.spansEs],
  ]) {
    if (!text || text.length < 15) fail(`${lang} text missing`);
    if (/[[\]]/.test(text)) fail(`${lang} text still has markup: ${text}`);
    for (const [tool, list] of Object.entries(spans))
      for (const s of list)
        if (!(s.start >= 0 && s.end <= text.length && s.start < s.end))
          fail(`${lang} ${tool} span out of bounds`);
    if (spans.question.length !== 1) fail(`${lang} needs exactly one question span`);
    else {
      const q = text.slice(spans.question[0].start, spans.question[0].end);
      if (!/[?]$/.test(q.trim())) fail(`${lang} question span "${q}" does not end in ?`);
      if (!(spans.question[0].end >= text.trimEnd().length - 1))
        fail(`${lang} question is not the last sentence`);
      if (lang === "es" && !q.startsWith("¿")) fail(`es question "${q}" lacks ¿`);
    }
    if (!spans.numbers.length) fail(`${lang} has no number span`);
    if (!spans.clues.length) fail(`${lang} has no clue word span`);
    if (p.answer.kind === "number" && p.answer.unit && !spans.units.length)
      fail(`${lang} has a unit answer but no unit span`);
  }
  if (!p.textEs || p.textEs === p.text) fail("es text equals the English");
  else if (FRENCH_LEAK.test(p.textEs)) fail(`es text has English words: ${p.textEs}`);
  const en = [...atoms(p.text)].sort().join(",");
  const es = [...atoms(p.textEs)].sort().join(",");
  if (en !== es) fail(`English and Spanish numbers differ: ${en} vs ${es}`);
  for (const k of ["gloss", "plan", "strategy"])
    if (!p[k]?.en || !p[k]?.es) fail(`missing ${k} in both languages`);
  if (!p.model?.en || !p.model?.es) fail("missing draw-it model");
  if (!Array.isArray(p.think?.en) || p.think.en.length < 4 || p.think.es.length < 4)
    fail("missing think-aloud");
  // the answer is not written in the problem
  if (p.answer.kind === "number" && numTokens(p.text).some((t) => t.eq(lit(p.answer.value))))
    fail(`text writes its own answer ${p.answer.value}`);
  if (/\b(the answer is|answer:|respuesta:|la respuesta es)\b/i.test(`${p.text} ${p.textEs}`))
    fail("text announces an answer");
  // every number the expression uses comes from the text or is declared a constant
  const expr = p.solution?.expr ?? "";
  const known = new Set([...atoms(p.text), ...(p.constants || [])]);
  for (const x of atoms(expr))
    if (!known.has(x))
      fail(`expression uses ${x}, which is not in the text and not a declared constant`);
  if (p.answer.kind === "choice") {
    if (
      !(
        p.answer.options.length >= 2 &&
        Number.isInteger(p.answer.index) &&
        p.answer.index >= 0 &&
        p.answer.index < p.answer.options.length
      )
    )
      fail("choice answer is malformed");
    if (new Set(p.answer.options.map((o) => o.en)).size !== p.answer.options.length)
      fail("choice options repeat");
  }
  if (
    !p.check(
      p.answer.kind === "choice"
        ? p.answer.index
        : p.answer.kind === "pair"
          ? `(${p.answer.value.join(", ")})`
          : p.answer.value,
    ).ok
  )
    fail("the checker rejects the true answer");
  return bad;
}

export function sweep({ seeds = 30, count = 8, only = null, log = () => {} } = {}) {
  const failures = [];
  const coverage = [];
  const ids = inventoryIds().filter(
    (id) => !only || only.some((o) => id === o || id.startsWith(o)),
  );
  for (const id of ids) {
    if (!WORD_SKILL_IDS.includes(id)) {
      failures.push(`${id}: no word problems`);
      continue;
    }
    const texts = new Set();
    let n = 0;
    for (let seed = 1; seed <= seeds; seed++) {
      let set;
      try {
        set = getWordProblems(id, seed, count);
      } catch (e) {
        failures.push(`${id} seed ${seed}: ${e.message}`);
        continue;
      }
      if (new Set(set.map((x) => x.text)).size !== set.length)
        failures.push(`${id} seed ${seed}: repeated problem in one set`);
      for (const p of set) {
        n++;
        texts.add(p.text);
        for (const m of verifyProblem(p))
          failures.push(`${id} seed ${seed} #${p.index} (${p.kind}): ${m}`);
      }
    }
    if (texts.size < 4) failures.push(`${id}: only ${texts.size} distinct problems`);
    coverage.push({
      id,
      kinds: [...new Set(SKILL_KINDS[id].map((e) => e[0]))],
      variants: SKILL_KINDS[id].length,
      distinct: texts.size,
      checked: n,
    });
    log(
      `${id.padEnd(18)} kinds ${String(new Set(SKILL_KINDS[id].map((e) => e[0])).size).padStart(2)} variants ${String(SKILL_KINDS[id].length).padStart(2)}  distinct ${String(texts.size).padStart(4)}  checked ${n}`,
    );
  }
  for (const id of WORD_SKILL_IDS)
    if (!inventoryIds().includes(id)) failures.push(`${id}: not a Studio skill`);
  return { failures, coverage };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > 0 ? process.argv[i + 1] : fallback;
  };
  const quiet = process.argv.includes("--quiet");
  const only = arg("skills", "") ? arg("skills").split(",") : null;
  const { failures, coverage } = sweep({
    seeds: Number(arg("seeds", 30)),
    count: Number(arg("count", 8)),
    only,
    log: quiet ? () => {} : console.log,
  });
  const problems = coverage.reduce((t, c) => t + c.distinct, 0);
  const kinds = new Set(coverage.flatMap((c) => c.kinds));
  console.log(
    `\nword lab: ${coverage.length} skills, ${problems} distinct problems, ${kinds.size} kinds, ${coverage.reduce((t, c) => t + c.checked, 0)} checked`,
  );
  if (failures.length) {
    console.error(`\n${failures.length} failure(s):`);
    for (const f of failures.slice(0, 60)) console.error(`  ${f}`);
    if (failures.length > 60) console.error(`  ... and ${failures.length - 60} more`);
    process.exit(1);
  }
  console.log("word lab: ok");
}
