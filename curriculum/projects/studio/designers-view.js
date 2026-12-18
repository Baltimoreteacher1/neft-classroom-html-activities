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

/** The App Pricing Engine mission gets the App Lab on top of the rule editor; both share workbench.rules. */
function createAppStudio(ctx) {
  const lab = createAppLab(ctx);
  const rules = createRuleEditor(ctx);
  return {
    html: () => lab.html() + rules.html(),
    render() {
      lab.render();
      rules.render();
    },
    attach(section) {
      lab.attach(section);
      rules.attach(section);
    },
    detach() {
      lab.detach();
      rules.detach();
    },
    restored(data) {
      rules.restored(data);
      lab.restored();
    },
  };
}

export const DESIGNER_VIEWS = {
  area: createFloorDesigner,
  coordinates: createMapDesigner,
  division: createSupplyDesigner,
  expressions: (ctx) => (ctx.project.id === "unit-6-b" ? createAppStudio(ctx) : createRuleEditor(ctx)),
  equations: createLockStudio,
  percent: createPercentShop,
  ratio: createRatioLab,
};
