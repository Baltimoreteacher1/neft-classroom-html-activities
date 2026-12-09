// Future Language Lab — one table from a simulation modelId to its geometry + template (sim-models-a/b.js).
// renderSimulationSVG (re-exported by illustrations.js) and updateSimulationSVG (sim-animator.js) both read it, so
// a fresh render and an in-place patch always apply the same geometry.

import { raw } from "../util.js";
import { plantGeometry, plantTemplate, shadeGeometry, shadeTemplate } from "./sim-models-a.js";
import { ecoGeometry, ecoTemplate, energyGeometry, energyTemplate } from "./sim-models-b.js";
import { a, clamp, FONT, num, simFrame, t } from "./sim-kit.js";

// Any other model (runSimulationModel's default branch returns { score }): one bar and its value.
const genericGeometry = (_vars, out) => ({
  bar: {
    style: `transform-origin:60px 0px;transform:scaleX(${(clamp(num(out?.score, 0), 0, 100) / 100).toFixed(3)})`,
  },
  "score-text": { text: `${num(out?.score, 0)}%` },
});
const genericTemplate = (g) =>
  simFrame(
    "generic",
    `<rect width="680" height="360" rx="18" fill="#fffcf5"/><rect x="60" y="150" width="560" height="44" rx="22" fill="#e3f2ee"/>
    <rect x="60" y="150" width="560" height="44" rx="22" fill="#0d7a74" class="fl-sim-tween" data-sim-ghost${a(g, "bar")}/>
    <text x="340" y="260" text-anchor="middle" font-family="${FONT}" font-size="32" font-weight="800" fill="#15324a"${a(g, "score-text")}>${t(g, "score-text")}</text>`,
  );

const MODELS = {
  "plant-growth": [plantGeometry, plantTemplate],
  "playground-shade": [shadeGeometry, shadeTemplate],
  "urban-energy": [energyGeometry, energyTemplate],
  "ecosystem-balance": [ecoGeometry, ecoTemplate],
};
const modelFor = (modelId) => MODELS[modelId] || [genericGeometry, genericTemplate];

/** The patchable state of a simulation drawing: { [data-sim-part]: { attr: value, text } }. */
export function simGeometry(modelId, vars = {}, output = {}, triggeredIds = []) {
  return modelFor(modelId)[0](vars || {}, output || {}, triggeredIds || []);
}

/** The drawing's markup as a string (the template is chosen by modelId; unknown ids draw the generic bar). */
export function simulationSVGString(modelId, vars = {}, output = {}, triggeredIds = []) {
  const [geometry, template] = modelFor(modelId);
  return template(geometry(vars || {}, output || {}, triggeredIds || []));
}

/**
 * Renders an illustrated simulation SVG driven by runSimulationModel() output. The structure is the same for any
 * values (parts hide with opacity), so updateSimulationSVG() can patch it in place on every slider step.
 */
export function renderSimulationSVG(modelId, vars, output, triggeredIds = []) {
  return raw(simulationSVGString(modelId, vars, output, triggeredIds));
}

/** The modelId a rendered drawing belongs to ("generic" for the fallback bar). */
export const drawnModel = (modelId) => (MODELS[modelId] ? modelId : "generic");
