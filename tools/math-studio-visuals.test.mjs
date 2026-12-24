// Gate for the Learning Lab pictures and hands-on tools (data/math-studio/visuals). Every lesson part has a picture, a
// tool or a written reason for neither; figures and tools are well formed; every answer can be reached on the drawing;
// and no question's picture shows its answer. `node tools/math-studio-visuals.test.mjs 3-4 5-2` checks only those.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  answerState,
  blankState,
  blanks,
  cleanState,
  num,
  wrongParts,
} from "../assets/math-studio/vis-check.mjs";
import {
  barsSvg,
  inequalitySvg,
  numberLineSvg,
  planeSvg,
  shadeSvg,
} from "../assets/math-studio/vis-draw.mjs";
import { buildRegistry } from "../scripts/lib/math-studio-registry.mjs";
import {
  figureHtml,
  loadVisuals,
  slotsOf,
  visualsPath,
} from "../scripts/lib/math-studio-visuals.mjs";
import { checkFigure } from "./lib/small-group-build-figure-rules.mjs";

const TOOL_SLOTS = ["youdo", "apply.word", "apply.scenario", "apply.reasoning", "apply.create"];
const at = (o, path) => path.split(".").reduce((v, k) => v?.[k], o);
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const onStep = (v, min, max, step) =>
  isNum(v) &&
  v >= min - 1e-9 &&
  v <= max + 1e-9 &&
  Math.abs((v - min) / step - Math.round((v - min) / step)) < 1e-6;

function checkTool(err, path, t) {
  const need = (ok, message) => ok || err(`${path} (${t.kind}): ${message}`);
  need(t.ask && t.askEs, "ask and askEs are required");
  need(!t.done === !t.doneEs, "done and doneEs go together");
  need(!t.tip === !t.tipEs, "tip and tipEs go together");
  const axis = () =>
    need(
      isNum(t.min) && isNum(t.max) && t.min < t.max && t.step > 0 && (t.max - t.min) / t.step <= 80,
      "needs min < max, step > 0, at most 80 ticks",
    );
  if (t.kind === "line") {
    axis();
    need(t.targets?.length >= 1 && t.targets.length <= 6, "1 to 6 targets");
    for (const p of t.targets || []) {
      need(p.name && p.nameEs, "target name and nameEs");
      if (!t.free)
        need(onStep(p.v, t.min, t.max, t.step), `target ${p.v} is not a tick on the line`);
    }
    for (const g of t.given || [])
      need(onStep(g.v, t.min, t.max, t.step), `given ${g.v} is not a tick on the line`);
  } else if (t.kind === "inequality") {
    axis();
    need(
      onStep(t.at, t.min, t.max, t.step) &&
        typeof t.closed === "boolean" &&
        ["left", "right"].includes(t.dir),
      "needs at (on a tick), closed, dir",
    );
  } else if (t.kind === "plane") {
    const ok = ["xMin", "xMax", "yMin", "yMax", "xStep", "yStep"].every((k) => isNum(t[k]));
    need(
      ok && (t.xMax - t.xMin) / t.xStep <= 24 && (t.yMax - t.yMin) / t.yStep <= 24,
      "needs all six axis numbers, at most 24 grid lines each way",
    );
    need(t.targets?.length >= 1 && t.targets.length <= 6, "1 to 6 targets");
    for (const p of [...(t.targets || []), ...(t.given || [])]) {
      if (t.free && p.x === undefined) continue;
      need(
        onStep(p.x, t.xMin, t.xMax, t.xStep) && onStep(p.y, t.yMin, t.yMax, t.yStep),
        `(${p.x}, ${p.y}) is not a grid point`,
      );
    }
    for (const p of t.targets || []) need(p.name && p.nameEs, "target name and nameEs");
    need(
      [undefined, "none", "line", "path", "polygon"].includes(t.connect),
      "connect is none, line, path or polygon",
    );
  } else if (t.kind === "table") {
    need(
      t.headers?.length && t.headersEs?.length === t.headers.length,
      "headers and headersEs of the same length",
    );
    need(
      t.rows?.length && t.rows.length <= 8 && t.rows.every((r) => r.length === t.headers?.length),
      "1 to 8 rows matching the headers",
    );
    need(blanks(t).length >= 1, "needs at least one blank cell { a: … }");
    for (const c of blanks(t))
      need(
        t.free || (c.a !== undefined && c.a !== null && c.a !== ""),
        "every blank needs an answer (a)",
      );
  } else if (t.kind === "shade") {
    if (t.grid)
      need(
        Number.isInteger(t.answer) && t.answer >= 0 && t.answer <= 100,
        "grid answer is 0 to 100",
      );
    else
      need(
        t.rows?.length >= 1 &&
          t.rows.length <= 4 &&
          t.rows.every(
            (r) =>
              r.label &&
              r.labelEs &&
              Number.isInteger(r.parts) &&
              r.parts >= 1 &&
              r.parts <= 40 &&
              (t.free || (Number.isInteger(r.answer) && r.answer >= 0 && r.answer <= r.parts)),
          ),
        "1 to 4 rows with label, labelEs, parts ≤ 40, answer ≤ parts",
      );
  } else if (t.kind === "bars") {
    need(
      t.labels?.length >= 2 && t.labels.length <= 10 && Number.isInteger(t.max) && t.max <= 30,
      "2 to 10 labels, max ≤ 30",
    );
    need(
      t.free ||
        (t.answer?.length === t.labels?.length &&
          t.answer.every((v) => Number.isInteger(v) && v >= 0 && v <= t.max)),
      "answer needs one whole count ≤ max per label",
    );
  } else if (t.kind === "sort") {
    need(
      t.bins?.length >= 2 && t.bins.length <= 4 && t.bins.every((b) => b.label && b.labelEs),
      "2 to 4 bins with label and labelEs",
    );
    need(
      t.items?.length >= 2 &&
        t.items.length <= 8 &&
        t.items.every(
          (i) =>
            i.text &&
            i.textEs &&
            (t.free || (Number.isInteger(i.bin) && i.bin >= 0 && i.bin < t.bins.length)),
        ),
      "2 to 8 items with text, textEs, bin",
    );
  } else return err(`${path}: unknown tool kind "${t.kind}"`);
}

function draws(t) {
  const state = t.free ? blankState(t) : answerState(t);
  if (t.kind === "line")
    return numberLineSvg(
      t,
      state.filter(isNum).map((v) => ({ v, label: "A" })),
      "x",
      320,
    );
  if (t.kind === "inequality") return inequalitySvg(t, state, "x", 320);
  if (t.kind === "plane") return planeSvg(t, state.filter(Boolean), "x", 320);
  if (t.kind === "bars") return barsSvg(t, state, "x", 320);
  if (t.kind === "shade") return shadeSvg(t.grid ? 100 : t.rows[0].parts, 1, t.grid, "x");
  return "ok";
}

/** Text and data a figure shows, leaving out axis settings. */
function shown(node, key = "", out = []) {
  if (
    [
      "kind",
      "min",
      "max",
      "step",
      "xMin",
      "xMax",
      "yMin",
      "yMax",
      "xStep",
      "yStep",
      "labelEvery",
      "axisMin",
      "axisMax",
      "parts",
      "captionEs",
    ].includes(key)
  )
    return out;
  if (Array.isArray(node)) node.forEach((n) => shown(n, "", out));
  else if (node && typeof node === "object")
    Object.entries(node).forEach(([k, v]) => shown(v, k, out));
  else if (node !== null && node !== undefined && typeof node !== "boolean") out.push(String(node));
  return out;
}
const squash = (s) => String(s).replace(/−/g, "-").replace(/\s+/g, "").toLowerCase();
function leaks(item, figure) {
  const answer =
    item.kind === "mc" ? item.choices?.[item.correct] : item.kind === "num" ? item.answer : null;
  if (answer === null || answer === undefined) return false;
  const want = squash(answer);
  if (squash(item.prompt).includes(want)) return false;
  const n = num(answer);
  return shown(figure).some(
    (s) =>
      squash(s) === want ||
      (n !== null && num(s) === n) ||
      (want.length > 4 && squash(s).includes(want)),
  );
}

export function problems(lesson, vis) {
  const out = [];
  const err = (m) => out.push(`${lesson.id}: ${m}`);
  const { slots, items } = slotsOf(lesson);
  if (vis.lesson !== lesson.id) err(`"lesson" must be "${lesson.id}"`);
  const none = vis.none || {};
  for (const slot of slots) {
    const value = at(vis, slot);
    const filled = value?.frames?.length || value?.tool || value?.figure;
    if (!filled && !(String(none[slot] || "").length >= 12))
      err(`${slot} has no picture or tool (or a reason under "none")`);
  }
  for (const slot of Object.keys(none))
    if (!slots.includes(slot)) err(`none["${slot}"] is not a part of this lesson`);
  for (const id of Object.keys(vis.items || {}))
    if (!items.some((it) => it.id === id)) err(`items["${id}"] is not a check or Reflect question`);
  for (const [key, list] of [
    ["ido", lesson.understand.iDo],
    ["wedo", lesson.understand.weDo],
  ]) {
    let last = 0;
    for (const f of vis[key]?.frames || []) {
      if (!(Number.isInteger(f.at) && f.at > last && f.at <= (list?.lines.length || 0)))
        err(`${key} frame "at" ${f.at} must rise and stay within ${list?.lines.length} steps`);
      last = f.at;
      checkFigure((m) => err(m), `${key} frame ${f.at}`, f.figure);
      if (f.figure?.kind && figureHtml(f.figure).includes("NaN"))
        err(`${key} frame ${f.at} draws NaN`);
    }
  }
  for (const [id, { figure } = {}] of Object.entries(vis.items || {})) {
    if (!figure) continue;
    checkFigure((m) => err(m), `items.${id}`, figure);
    if (figureHtml(figure).includes("NaN")) err(`items.${id} draws NaN`);
    const item = items.find((it) => it.id === id);
    if (item && leaks(item, figure)) err(`items.${id} figure shows the answer`);
  }
  if (vis.youdo?.lines && !(vis.youdo.linesEs?.length === vis.youdo.lines.length))
    err("youdo.lines needs linesEs of the same length");
  for (const slot of TOOL_SLOTS) {
    const tool = at(vis, slot)?.tool;
    if (!tool) continue;
    const before = out.length;
    checkTool(err, slot, tool);
    if (out.length > before) continue;
    if (String(draws(tool)).includes("NaN")) err(`${slot} draws NaN`);
    if (!tool.free) {
      if (wrongParts(tool, answerState(tool)).length)
        err(`${slot}: its own answer does not check as correct`);
      if (!wrongParts(tool, blankState(tool)).length)
        err(`${slot}: a blank answer checks as correct`);
    }
  }
  return out;
}

// Saved work is untrusted: off-shape values fall back to blank and never reach the page as markup.
const bad = '"><img src=x onerror=alert(1)>';
const bars = { kind: "bars", labels: ["a", "b"], max: 5, answer: [1, 2] };
assert.deepEqual(cleanState(bars, [bad, 1e9]), [0, 0]);
assert.deepEqual(cleanState(bars, { 0: 1, 1: 2 }), [0, 0]);
assert.deepEqual(cleanState(bars, null), [0, 0]);
assert.deepEqual(cleanState(bars, [1, 2]), [1, 2]);
assert.deepEqual(cleanState({ kind: "line", min: 0, max: 5, targets: [{ v: 1 }] }, [bad]), [null]);

const only = process.argv.slice(2);
const registry = await buildRegistry();
const lessons = (registry.lessons || registry).filter((l) => !only.length || only.includes(l.id));
assert.ok(lessons.length, "no lessons matched");
const all = lessons.flatMap((lesson) =>
  existsSync(visualsPath(lesson.id))
    ? problems(lesson, loadVisuals(lesson.id))
    : [`${lesson.id}: no data/math-studio/visuals/${lesson.id}.json`],
);
if (all.length) {
  console.error(all.join("\n"));
  console.error(`\n${all.length} problem(s) in Learning Lab visuals.`);
  process.exit(1);
}
console.log(`PASS Learning Lab visuals: ${lessons.length} lessons.`);

// Every word drawn inside a figure has a Spanish label.
{
  const { figureHtml, labelEs, loadVisuals } = await import(
    "../scripts/lib/math-studio-visuals.mjs"
  );
  const { readdirSync } = await import("node:fs");
  const missing = new Set();
  const walk = (o) => {
    if (!o || typeof o !== "object") return;
    if (o.figure) {
      const english = figureHtml({ ...o.figure, caption: undefined, captionEs: undefined }).split(
        '<div class="ms-fig-es"',
      )[0];
      for (const m of english.matchAll(/<(?:text|tspan|title)\b[^>]*>([^<]+)</g))
        if (
          /\p{L}{4,}/u.test(m[1]) &&
          labelEs(m[1]) === m[1] &&
          !["Pizza", "Toronto 9", "Sundaes", "total", "base", "variable"].includes(m[1])
        )
          missing.add(m[1]);
    }
    for (const [key, value] of Object.entries(o)) if (key !== "tool") walk(value);
  };
  for (const file of readdirSync(new URL("../data/math-studio/visuals/", import.meta.url)))
    walk(loadVisuals(file.replace(".json", "")));
  if (missing.size)
    throw new Error(
      `Figure labels with no Spanish in data/math-studio/figure-labels-es.json: ${[...missing].join(", ")}`,
    );
}
