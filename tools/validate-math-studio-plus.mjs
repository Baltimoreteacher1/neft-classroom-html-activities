// Gate for the two-level Learning Lab data (data/math-studio/plus/<lesson>.json; contract: docs/math-studio/LEVELS.md).
// Shape, both languages, keys proved by arithmetic, figures and tools that draw, and student writing limits.
// `node tools/validate-math-studio-plus.mjs 7-4 7-5` checks only those; with no ids every lesson must have a file.
import { existsSync, readFileSync } from "node:fs";
import { buildRegistry } from "../scripts/lib/math-studio-registry.mjs";
import { plusPath } from "../scripts/lib/math-studio-stages.mjs";
import { figureHtml, labelEs } from "../scripts/lib/math-studio-visuals.mjs";
import { proves } from "./lib/math-facts.mjs";
import { toolProblems } from "./lib/math-studio-tool-rules.mjs";
import { checkFigure } from "./lib/small-group-build-figure-rules.mjs";

const CLAIMS = ["content", "reasoning", "modeling"];
const KINDS = { 1: ["mc", "num"], 2: ["ms"], 3: ["tool", "two"], 4: ["cr"] };
const BANNED =
  /—|–(?=\s)|(?<!\p{L})(?:utiliz|scaffold|(?:IEP|SPED|WIDA|ELL|ESOL|tier|homework)(?!\p{L}))/iu;
const words = (s) =>
  String(s)
    .split(/\s+/)
    .filter((w) => /[\p{L}\d]/u.test(w)).length;
/** The numbers in a string, so the two languages can be compared. */
const numbers = (s) =>
  (
    String(s)
      .replace(/−/g, "-")
      .replace(/(\d),(?=\d{3}\b)/g, "$1")
      .match(/\d+(?:\.\d+)?/g) || []
  )
    .sort()
    .join(" ");
const symbolic = (s) => !/\p{L}{2,}/u.test(String(s));

export function problems(id, plus) {
  const out = [];
  const err = (m) => out.push(`${id}: ${m}`);
  const text = (path, en, es, max) => {
    if (typeof en !== "string" || !en.trim()) return err(`${path}: missing text`);
    if (!es && !symbolic(en)) err(`${path}: missing Spanish`);
    if (es && numbers(en) !== numbers(es))
      err(`${path}: numbers differ, "${numbers(en)}" and "${numbers(es)}"`);
    const minus = (s) => (String(s).match(/−/g) || []).length;
    if (es && minus(en) !== minus(es)) err(`${path}: minus signs differ between languages`);
    for (const s of [en, es || ""])
      if (BANNED.test(s)) err(`${path}: banned word or dash in "${s.slice(0, 60)}"`);
    if (max && en.length > max) err(`${path}: ${en.length} characters, at most ${max}`);
    for (const sentence of en.split(/(?<=[.?!])\s+|\n+/))
      if (words(sentence) > 22)
        err(`${path}: a ${words(sentence)}-word sentence, "${sentence.slice(0, 50)}…"`);
  };
  const figure = (path, f) => {
    if (!f) return;
    checkFigure((m) => err(m), path, f);
    let html = "";
    try {
      html = figureHtml(f);
    } catch (e) {
      return err(`${path}: does not draw (${e.message})`);
    }
    if (html.includes("NaN")) err(`${path}: draws NaN`);
    if (f.caption && !f.captionEs) err(`${path}: captionEs missing`);
    for (const m of figureHtml({ ...f, caption: undefined, captionEs: undefined })
      .split('<div class="ms-fig-es"')[0]
      .matchAll(/<(?:text|tspan|th|td)\b[^>]*>([^<]+)</g))
      if (/\p{L}{3,}/u.test(m[1]) && labelEs(m[1]) === m[1] && !plus.labelsEs?.[m[1]])
        err(`${path}: figure label "${m[1]}" needs Spanish; add it to "labelsEs"`);
  };
  const verify = (path, o) => {
    if (!Array.isArray(o.verify)) return err(`${path}: verify must be a list`);
    if (!o.verify.length && !o.verbal) err(`${path}: verify is empty (or set "verbal": true)`);
    for (const fact of o.verify) {
      const why = proves(fact);
      if (why) err(`${path}: verify "${fact}" ${why}`);
    }
  };
  const list = (path, v, min, max) => {
    if (Array.isArray(v) && v.length >= min && v.length <= max) return v;
    err(`${path}: needs ${min === max ? min : `${min} to ${max}`}`);
    return Array.isArray(v) ? v : [];
  };
  const choices = (path, o, min, max) => {
    const c = list(`${path}.choices`, o.choices, min, max);
    if (o.choicesEs && o.choicesEs.length !== c.length) err(`${path}: choicesEs length`);
    c.forEach((t, i) => text(`${path}.choices[${i}]`, String(t), o.choicesEs?.[i], 110));
    if (new Set(c.map((t) => String(t).trim().toLowerCase())).size !== c.length)
      err(`${path}: two choices are the same`);
    const keys = [].concat(o.correct ?? []);
    if (!keys.length || !keys.every((k) => Number.isInteger(k) && k >= 0 && k < c.length))
      err(`${path}: correct is not a choice`);
    if (new Set(keys).size !== keys.length) err(`${path}: correct repeats`);
    return keys;
  };

  if (plus.lesson !== id) err(`"lesson" must be "${id}"`);
  const idea = list("idea", plus.idea, 2, 4);
  idea.forEach((s, i) => {
    text(`idea[${i}]`, s.en, s.es, 110);
    figure(`idea[${i}].figure`, s.figure);
  });
  if (!idea.some((s) => s.figure)) err("idea: at least one step needs a figure");

  const adv = plus.advanced || {};
  text("advanced.title", adv.title, adv.titleEs, 70);
  text("advanced.ask", adv.ask, adv.askEs, 260);
  const lines = list("advanced.lines", adv.lines, 3, 5);
  lines.forEach((l, i) => text(`advanced.lines[${i}]`, l.en, l.es, 190));
  let last = 0;
  if (!adv.frames?.length && !adv.figure) err("advanced: needs a figure or frames");
  figure("advanced.figure", adv.figure);
  for (const f of adv.frames || []) {
    if (!(Number.isInteger(f.at) && f.at > last && f.at <= lines.length))
      err(`advanced frame "at" ${f.at} must rise and stay within the lines`);
    last = f.at;
    figure(`advanced.frames[${f.at}]`, f.figure);
  }
  for (const key of ["regular", "advanced"])
    list(`tips.${key}`, plus.tips?.[key], 2, 3).forEach((t, i) =>
      text(`tips.${key}[${i}]`, t.en, t.es, 120),
    );
  list("starters", plus.starters, 2, 3).forEach((s, i) => {
    text(`starters[${i}]`, s.en, s.es, 100);
    if (!s.en?.includes("___")) err(`starters[${i}]: needs a ___ blank`);
  });

  for (const level of ["regular", "advanced"]) {
    const keysUsed = [];
    list(`mstar.${level}`, plus.mstar?.[level], 4, 4).forEach((it, i) => {
      const path = `mstar.${level}[${i}]`;
      if (it.id !== `${level[0]}${i + 1}`) err(`${path}: id must be ${level[0]}${i + 1}`);
      if (!KINDS[i + 1]?.includes(it.kind))
        err(`${path}: kind "${it.kind}", expected ${KINDS[i + 1]?.join(" or ")}`);
      if (!CLAIMS.includes(it.claim)) err(`${path}: claim`);
      text(`${path}.prompt`, it.prompt, it.promptEs, 420);
      text(`${path}.explain`, it.explain, it.explainEs, 260);
      figure(`${path}.figure`, it.figure);
      verify(path, it);
      if (it.kind !== "cr" && it.points !== 1) err(`${path}: points must be 1`);
      if (it.kind === "mc" || it.kind === "ms") {
        const keys = choices(path, it, it.kind === "mc" ? 4 : 5, it.kind === "mc" ? 4 : 6);
        if (it.kind === "mc" && !Number.isInteger(it.correct)) err(`${path}: correct is one index`);
        if (it.kind === "ms") {
          if (keys.length < 2 || keys.length > 3) err(`${path}: 2 or 3 correct answers`);
          if (!/select (the )?(two|three|all)\b/i.test(it.prompt || ""))
            err(`${path}: say "Select the two…", "Select the three…" or "Select all…"`);
        }
        keysUsed.push(...keys);
        (it.choices || []).forEach((_, k) => {
          const why = it.why?.[k];
          if (keys.includes(k) ? why : !why) err(`${path}: why[${k}]`);
          if (why) text(`${path}.why[${k}]`, why, it.whyEs?.[k], 150);
        });
      } else if (it.kind === "num") {
        if (typeof it.answer !== "number") err(`${path}: answer must be a number`);
        if (it.unit && !it.unitEs) err(`${path}: unitEs`);
      } else if (it.kind === "two") {
        for (const part of ["a", "b"]) {
          text(`${path}.${part}.prompt`, it[part]?.prompt, it[part]?.promptEs, 220);
          choices(`${path}.${part}`, it[part] || {}, 4, 4);
          if (!Number.isInteger(it[part]?.correct)) err(`${path}.${part}: correct is one index`);
        }
      } else if (it.kind === "tool") {
        toolProblems(err, `${path}.tool`, it.tool || {});
        if (it.tool?.free) err(`${path}: the tool must have an answer`);
      } else if (it.kind === "cr") {
        const want = level === "regular" ? 3 : 4;
        if (it.points !== want) err(`${path}: points must be ${want}`);
        list(`${path}.parts`, it.parts, 2, 3).forEach((p, k) =>
          text(`${path}.parts[${k}]`, p.en, p.es, 220),
        );
        const rubric = list(`${path}.rubric`, it.rubric, 2, 4);
        rubric.forEach((r, k) => text(`${path}.rubric[${k}]`, r.en, r.es, 130));
        if (rubric.reduce((n, r) => n + (r.pts || 0), 0) !== want)
          err(`${path}: rubric points must add to ${want}`);
        text(`${path}.sample`, it.sample, it.sampleEs, 520);
      }
    });

    const seen = new Set();
    list(`game.${level}`, plus.game?.[level], 8, 8).forEach((r, i) => {
      const path = `game.${level}[${i}]`;
      if (!r.id || seen.has(r.id)) err(`${path}: id missing or repeated`);
      seen.add(r.id);
      text(`${path}.q`, r.q, r.qEs, 90);
      text(`${path}.a`, r.a, r.aEs, 22);
      text(`${path}.why`, r.why, r.whyEs, 110);
      if ((r.aEs || "").length > 28) err(`${path}.aEs: at most 28 characters`);
      const wrong = list(`${path}.wrong`, r.wrong, 3, 3);
      wrong.forEach((w, k) => {
        text(`${path}.wrong[${k}]`, w.t, w.tEs, 22);
        text(`${path}.wrong[${k}].why`, w.why, w.whyEs, 110);
      });
      const all = [r.a, ...wrong.map((w) => w.t)].map((s) => String(s).trim().toLowerCase());
      if (new Set(all).size !== all.length) err(`${path}: two answers are the same`);
      figure(`${path}.figure`, r.figure);
      verify(path, r);
    });
  }
  const firsts = ["regular", "advanced"]
    .map((l) => plus.mstar?.[l]?.[0]?.correct)
    .filter(Number.isInteger);
  if (firsts.length === 2 && firsts[0] === firsts[1])
    err("mstar: r1 and a1 have the key in the same place; move one");
  const spelled = JSON.stringify(plus).match(/[^\\]"\s*-\d|[ (<>=]-\d/g);
  const shownText = JSON.stringify(plus, (k, v) => (["verify", "id"].includes(k) ? undefined : v));
  if (spelled && /: "[^"]*(?<![\d\w)])-\d/.test(shownText.replace(/":"/g, '": "')))
    err('use the minus sign "−" in text, not a hyphen');
  return out;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const only = process.argv.slice(2);
  const registry = await buildRegistry();
  const ids = (registry.lessons || registry)
    .map((l) => l.id)
    .filter((id) => !only.length || only.includes(id));
  if (!ids.length) throw new Error("no lessons matched");
  const all = ids.flatMap((id) => {
    if (!existsSync(plusPath(id))) return [`${id}: no data/math-studio/plus/${id}.json`];
    try {
      return problems(id, JSON.parse(readFileSync(plusPath(id), "utf8")));
    } catch (e) {
      return [`${id}: ${e.message}`];
    }
  });
  if (all.length) {
    console.error(`${all.join("\n")}\n\n${all.length} problem(s) in Learning Lab levels data.`);
    process.exit(1);
  }
  console.log(`PASS Learning Lab levels: ${ids.length} lessons.`);
}
