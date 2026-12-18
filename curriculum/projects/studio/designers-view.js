/**
 * View factories for the designers in designers.mjs, by mission family. A factory receives
 * { project, fields, getState, save, applyDesign, announce, values, data, setData } and returns
 * { html(), render(), attach(section), detach(), restored(data), staticSVG?(values) }.
 * `data()`/`setData(next)` read and write `state.workbench[key]`; `applyDesign(patch, tag, message)`
 * changes design numbers through the workbench (clears checks, records design undo).
 */
import { createFloorDesigner } from "./floor-designer-view.js";
import { createMapDesigner } from "./coord-map-view.js";
import { createSupplyDesigner } from "./supply-plan-view.js";
import { createLockStudio } from "./lock-studio-view.js";
import { createRuleEditor } from "./rule-editor-view.js";
import { createPercentShop } from "./percent-shop-view.js";
import { createRatioLab } from "./ratio-lab-view.js";
import { createAppLab } from "./app-lab-view.js";

/** The App Pricing Engine (unit-6-b) teaches the same ideas inside the App Lab, so it skips the rule editor. */
export const DESIGNER_VIEWS = {
  area: createFloorDesigner,
  coordinates: createMapDesigner,
  division: createSupplyDesigner,
  expressions: (ctx) => (ctx.project.id === "unit-6-b" ? createAppLab(ctx) : createRuleEditor(ctx)),
  equations: createLockStudio,
  percent: createPercentShop,
  ratio: createRatioLab,
};
