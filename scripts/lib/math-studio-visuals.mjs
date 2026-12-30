// Lesson pictures for the Learning Labs: data/math-studio/visuals/<lesson>.json says what each part of a lesson shows.
//   ido / wedo  { frames: [{ at: <step number>, figure }] }  a picture that grows with "Show the next step"
//   youdo       { tool }                                    a hands-on task with a check
//   items       { "<question id>": { figure } }             the givens of a check or Reflect question, never its answer
//   apply       { word|scenario|reasoning|create: { tool } }
//   none        { "<slot>": "why this part needs no picture" }
// Figures use the kinds of engine/core/small-group-build-figures.js; tools use assets/math-studio/vis-tools.mjs.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { figureMarkup } from "@eduwonderlab/engine/core/small-group-build-figures.js";
import { REPO_ROOT } from "../../tools/lib/curriculum-source.mjs";

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

export const visualsPath = (id) => join(REPO_ROOT, "data/math-studio/visuals", `${id}.json`);

export function loadVisuals(id) {
  const path = visualsPath(id);
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
}

export function figureHtml(figure) {
  if (!figure) return "";
  const { caption, captionEs } = figure;
  const cap = caption
    ? `<span class="t-en">${esc(caption)}</span>${captionEs ? `<span class="t-es" lang="es">${esc(captionEs)}</span>` : ""}`
    : "";
  const en = spokenPoints(figureMarkup(figure, { caption: cap }));
  const es = spanishLabels(en);
  if (figure.kind === "shape")
    return `<div class="ms-fig-en">${spokenShape(en, figure)}</div><div class="ms-fig-es" lang="es">${spokenShape(es, figure, true)}</div>`;
  return es === en
    ? en
    : `<div class="ms-fig-en">${en}</div><div class="ms-fig-es" lang="es">${es}</div>`;
}

/**
 * A grid's description says where each point sits, as a sighted student sees it, and leaves the ordered pair to the
 * student: "name this point" questions would otherwise be read out with their answer.
 */
function spokenPoints(html) {
  const steps = (n, more, less) => (Number(n) < 0 ? `${n.slice(1)} ${less}` : `${n} ${more}`);
  return html.replace(/(aria-label="Coordinate grid with points )([^"]*)"/g, (_, head, pts) => {
    const said = pts.replace(
      /\(([^,()]+), ([^,()]+)\)/g,
      (_m, x, y) => `${steps(x, "right", "left")} and ${steps(y, "up", "down")} from the origin`,
    );
    return `${head}${said}"`;
  });
}

/** A shape's description names every measurement drawn on it, heights and part labels included, not only the sides. */
function spokenShape(html, { sides, heights, polygons }, spanish = false) {
  const say = (en, es, list) => {
    const said = (list || []).filter(Boolean).map((t) => (spanish ? labelEs(String(t)) : t));
    return said.length ? ` ${spanish ? es : en}: ${said.join(", ")}.` : "";
  };
  const parts = (cut) => (polygons || []).filter((p) => !!p.cut === cut).map((p) => p.label);
  const said =
    (spanish ? "Figura." : "Shape.") +
    say(
      "Sides",
      "Lados",
      sides?.map((x) => x.text),
    ) +
    say(
      "Heights",
      "Alturas",
      heights?.map((x) => x.text),
    ) +
    say("Parts", "Partes", parts(false)) +
    say("Cut out", "Recortado", parts(true));
  return html.replace(/aria-label="Figure with sides [^"]*"/, () => `aria-label="${esc(said)}"`);
}

/** The shared label list, plus the labels a lesson's levels file adds for its own figures. The shared list wins. */
function loadLabels() {
  const read = (rel) => JSON.parse(readFileSync(join(REPO_ROOT, rel), "utf8"));
  const dir = "data/math-studio/plus";
  const own = readdirSync(join(REPO_ROOT, dir))
    .filter((f) => f.endsWith(".json"))
    .map((f) => read(`${dir}/${f}`).labelsEs);
  return Object.assign({}, ...own, read("data/math-studio/figure-labels-es.json"));
}

let labelsEs;
/** A drawn word or unit in Spanish, or unchanged when the text is only numbers and symbols. */
export function labelEs(text) {
  labelsEs ||= loadLabels();
  if (Object.hasOwn(labelsEs, text)) return labelsEs[text];
  // A unit after a stacked fraction is drawn with a no-break space; the list spells it with a plain one.
  const plain = text.replace(/\u00a0/g, " ");
  if (plain !== text && Object.hasOwn(labelsEs, plain))
    return labelsEs[plain].replace(/ /g, "\u00a0");
  return text.replace(/^([\d.,]+) ft(²?)$/, "$1 pies$2").replace(/^([\d.,]+) in(²?)$/, "$1 pulg$2");
}

// Only drawn text nodes change, never attributes such as view or face names that the drawing code reads.
function spanishLabels(html) {
  return html.replace(
    /(<(?:text|tspan|title|th|td)\b[^>]*>)([^<]+)(?=<)/g,
    (_, tag, text) => tag + labelEs(text),
  );
}

export function framesHtml(slot) {
  if (!slot?.frames?.length) return "";
  return `<div class="ms-vframes" data-frames>${slot.frames
    .map(
      (f, i) =>
        `<div data-frame-at="${Number(f.at)}"${i ? " hidden" : ""}>${figureHtml(f.figure)}</div>`,
    )
    .join("")}</div>`;
}

const slotOf = (vis, key) => key.split(".").reduce((o, k) => o?.[k], vis);
export const toolSlot = (vis, key) =>
  slotOf(vis, key)?.tool ? `<div class="ms-vtool" data-vtool="${key}"></div>` : "";

/** Only the tool specs travel to the page; figures are already drawn into the HTML. */
export function visData(vis) {
  const tools = {};
  for (const key of ["youdo", "apply.word", "apply.scenario", "apply.reasoning", "apply.create"]) {
    const tool = slotOf(vis, key)?.tool;
    if (tool) tools[key] = tool;
  }
  return { tools };
}

/** The parts of a lesson that need a picture, a tool, or a written reason for neither. */
export function slotsOf(L) {
  const u = L.understand;
  // Same choice the page makes for its two "Check yourself" questions (studio.mjs).
  const regular = L.practice.regular.filter((it) => it.kind !== "expr");
  const harder =
    regular.find((it) => /^onLevel/.test(it.id) && it !== regular[0]) ||
    regular[regular.length - 1];
  const checks = [regular[0], harder !== regular[0] ? harder : regular[1]].filter(Boolean);
  const items = [...checks, ...(L.reflect.checks || []), L.reflect.errorAnalysis].filter(Boolean);
  return {
    items,
    slots: [
      u.iDo && "ido",
      u.weDo && "wedo",
      u.youDo && "youdo",
      ...items.map((it) => `items.${it.id}`),
      ...["word", "scenario", "reasoning", "create"]
        // The spec calls the word problem "word"; the lesson calls it "wordProblem".
        .filter((k) => L.apply[k === "word" ? "wordProblem" : k])
        .map((k) => `apply.${k}`),
    ].filter(Boolean),
  };
}

/** A copy of the lesson whose check and Reflect questions carry their picture. */
export function withItemFigures(lesson, vis) {
  const items = vis.items || {};
  // "Your turn" wording that names the tool on the page, where the source line points at something that is not there.
  const { lines, linesEs } = vis.youdo || {};
  if (lines?.length && lesson.understand.youDo)
    lesson = {
      ...lesson,
      understand: {
        ...lesson.understand,
        youDo: { ...lesson.understand.youDo, lines, linesEs },
      },
    };
  if (!Object.keys(items).length) return lesson;
  const give = (item) =>
    items[item.id]?.figure ? { ...item, diagramHtml: figureHtml(items[item.id].figure) } : item;
  const list = (a) => a?.map((item) => give(item));
  const { errorAnalysis } = lesson.reflect;
  return {
    ...lesson,
    practice: {
      ...lesson.practice,
      regular: list(lesson.practice.regular),
      challenge: list(lesson.practice.challenge),
    },
    reflect: {
      ...lesson.reflect,
      checks: list(lesson.reflect.checks),
      errorAnalysis: errorAnalysis && give(errorAnalysis),
    },
  };
}
