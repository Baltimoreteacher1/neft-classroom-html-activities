// Rules for a hands-on tool spec (assets/math-studio/vis-tools.mjs): well formed, drawable, and its own answer checks as
// correct. Used by the visuals gate and the levels gate, so both accept exactly the same tools.
import {
  answerState,
  blankState,
  blanks,
  wrongParts,
} from "../../assets/math-studio/vis-check.mjs";
import {
  barsSvg,
  inequalitySvg,
  numberLineSvg,
  planeSvg,
  shadeSvg,
} from "../../assets/math-studio/vis-draw.mjs";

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

/** Every problem with one tool; `path` names it in the messages. */
export function toolProblems(err, path, tool) {
  let bad = false;
  checkTool(
    (m) => {
      bad = true;
      err(m);
    },
    path,
    tool,
  );
  if (bad) return;
  if (String(draws(tool)).includes("NaN")) err(`${path} draws NaN`);
  if (tool.free) return;
  if (wrongParts(tool, answerState(tool)).length)
    err(`${path}: its own answer does not check as correct`);
  if (!wrongParts(tool, blankState(tool)).length) err(`${path}: a blank answer checks as correct`);
}
