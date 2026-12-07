/**
 * Grades 5-8 manipulative library (Math Fluency Lab). Import from any surface:
 *
 *   import { MANIPULATIVES, getManipulative, mountManipulative } from "/math/fluency-lab/manipulatives/g5-8/index.js";
 *   const { model, view } = getManipulative("balance");          // or "algebra-tiles", "slope", ...
 *   const problem = model.generate(seed);                          // plain JSON, reproducible from the seed
 *   let state = model.start(problem);                              // plain JSON, safe to save
 *   const ui = mountManipulative(hostEl, model, view, problem, state, {
 *     lang: "en" | "es",
 *     onChange(next) { state = next; ui.update(problem, state); },
 *   });
 *   ui.explain();                                                  // text equivalent of what the drawing shows
 *   model.check(problem, state, typed);                            // { ok, code }; code names a misconception
 *
 * Model contract (pure, no DOM; exact arithmetic from algebra-balance-scale/rational.js):
 *   id, grade, title {en, es}
 *   answer       "typed" | "state" | "choice", or a function of the problem returning one of those
 *   generate(seed) -> problem          start(problem) -> state
 *   controls(problem, state) -> [{ key, label {en,es}, min, max, value }]   integer controls
 *   set(problem, state, key, value) -> state                                   clamps
 *   actions?(problem, state) -> [{ id, label }]  and  act(problem, state, id) -> state   (balance moves)
 *   choices?(problem) -> [{ value, label }]     (answer "choice")
 *   prompt(problem) -> {en, es}        predict {en, es}       frame {en, es} (sentence frame)
 *   check(problem, state, response) -> { ok, code }   never returns the answer
 *   feedback { code: {en, es} }        hints [{en, es}, {en, es}]   (neither states the answer)
 *   solution(problem)                  for tests and teacher tools only; the page never shows it
 *   explain(problem, state, lang) -> string
 *
 * View contract: render(problem, state, lang) -> { viewBox, body, handles: [{ x, y, keyX?, keyY?, label, map }] }.
 * mountManipulative() turns handles into drag + arrow-key sliders, data-tap regions into tap targets, and every
 * control into a 44px stepper. The balance and algebra-tile views are the ones the curriculum may reuse.
 */
import * as A from "./models-algebra.js";
import * as G from "./models-geometry.js";
import * as N from "./models-number.js";
import { mountManipulative } from "./svg-kit.js";
import * as VA from "./views-algebra.js";
import * as VG from "./views-geometry.js";
import * as VN from "./views-number.js";

export const MANIPULATIVES = [
  [N.decimalPlaceValue, VN.decimalPlaceValueView],
  [N.fractionOps, VN.fractionOpsView],
  [G.areaVolume, VG.areaVolumeView],
  [N.ratioTable, VN.ratioTableView],
  [N.doubleNumberLine, VN.doubleNumberLineView],
  [N.tapeDiagram, VN.tapeDiagramView],
  [N.percentGrid, VN.percentGridView],
  [N.unitRate, VN.unitRateView],
  [G.coordinatePlane, VG.coordinatePlaneView],
  [N.signedNumbers, VN.signedNumbersView],
  [A.algebraTiles, VA.algebraTilesView],
  [A.balance, VA.balanceView],
  [A.proportional, VA.proportionalView],
  [G.similarity, VG.similarityView],
  [A.slope, VA.slopeView],
  [A.linearGraph, VA.linearGraphView],
  [A.systems, VA.systemsView],
  [G.transformations, VG.transformationsView],
  [A.exponents, VA.exponentsView],
  [G.pythagorean, VG.pythagoreanView],
  [A.scatterplot, VA.scatterplotView],
].map(([model, view]) => ({ id: model.id, grade: model.grade, model, view }));

export function getManipulative(id) {
  const found = MANIPULATIVES.find((m) => m.id === id);
  if (!found) throw new Error(`Unknown manipulative: ${id}`);
  return found;
}

export const answerMode = (model, problem) =>
  typeof model.answer === "function" ? model.answer(problem) : model.answer;

export { mountManipulative };
export * from "./models-algebra.js";
export * from "./models-geometry.js";
export * from "./models-number.js";
export * from "./views-algebra.js";
export * from "./views-geometry.js";
export * from "./views-number.js";
