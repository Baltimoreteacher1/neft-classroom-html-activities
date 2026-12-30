// Gate for the Learning Lab pictures and hands-on tools (data/math-studio/visuals). Every lesson part has a picture, a
// tool or a written reason for neither; figures and tools are well formed; every answer can be reached on the drawing;
// and no question's picture shows its answer. `node tools/math-studio-visuals.test.mjs 3-4 5-2` checks only those.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { cleanState, num } from "../assets/math-studio/vis-check.mjs";
import { buildRegistry } from "../scripts/lib/math-studio-registry.mjs";
import {
  figureHtml,
  loadVisuals,
  slotsOf,
  visualsPath,
} from "../scripts/lib/math-studio-visuals.mjs";
import { toolProblems } from "./lib/math-studio-tool-rules.mjs";
import { checkFigure } from "./lib/small-group-build-figure-rules.mjs";

const TOOL_SLOTS = ["youdo", "apply.word", "apply.scenario", "apply.reasoning", "apply.create"];
const at = (o, path) => path.split(".").reduce((v, k) => v?.[k], o);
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
    toolProblems(err, slot, tool);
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
// A missing brace does not error: the browser quietly drops every rule after it. (It once showed the English and the
// Spanish drawing stacked, because the rules after a print block had become print-only.)
{
  const { readdirSync, readFileSync } = await import("node:fs");
  const dir = new URL("../assets/math-studio/", import.meta.url);
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".css"))) {
    const css = readFileSync(new URL(file, dir), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    let depth = 0;
    for (const c of css) {
      if (c === "{") depth += 1;
      if (c === "}") depth -= 1;
      assert.ok(depth >= 0, `${file}: an extra closing brace`);
    }
    assert.equal(depth, 0, `${file}: a block is never closed`);
    if (file === "vis.css") {
      const screenOnly = css.replace(/@media print \{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
      assert.match(
        screenOnly,
        /body\.ms \.ms-fig-es \{ display: none; \}/,
        "Spanish drawing is not hidden on screen",
      );
    }
  }
}
