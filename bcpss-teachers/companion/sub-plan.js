// Plan & Respond — Sub Plan Mode (Part 2 Feature 3). One tap produces a self-running, one-page
// substitute plan built from the unit's real lesson_arc. Behind `bcpss_sub_plan_mode` (default off).
import { openPrint, subPlanDoc } from "./companion-print.js";
import { buildSubPlan, subPlanEnabled } from "../../shared/bcpss/sub-plan.mjs";
import { esc } from "./util.js";

export const subplan = {
  id: "subplan",
  render(_st, detail, flagOverride) {
    if (!subPlanEnabled(flagOverride)) return "";
    const plan = buildSubPlan(detail);
    if (!plan)
      return `<p class="cp-note">This unit has no lesson arc yet, so no sub plan can be built.</p>`;
    return `<div class="cp-subplan">
      <p class="cp-muted">A one-page, self-running plan for a substitute. No language-teaching background needed — every line is a script to read aloud.</p>
      <p class="cp-prompt">${esc(plan.question)}</p>
      <p class="cp-muted">About ${esc(plan.totalMinutes)} minutes, ${esc(plan.steps.length)} parts.</p>
      <button type="button" class="cp-btn cp-btn--solid" data-cp-act="subplan:print">Print the sub plan</button>
    </div>`;
  },
  act(_st, action, _arg, ctx) {
    if (action === "print") {
      const plan = buildSubPlan(ctx.detail);
      if (plan) openPrint(subPlanDoc(plan), `sub-plan-${ctx.detail.unit.id}.html`);
    }
    return false;
  },
};
