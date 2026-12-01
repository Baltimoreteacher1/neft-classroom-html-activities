// Plan & Respond — Anchor Chart Builder (Part 2 Feature 4). A printable/projectable anchor chart
// that grows across the week, following the unit's real lesson_arc phase order. Behind
// `bcpss_anchor_chart_builder` (default off).
import { anchorChartDoc, openPrint } from "./companion-print.js";
import {
  anchorChartEnabled,
  buildAnchorChart,
  MAX_STAGE,
} from "../../shared/bcpss/anchor-chart.mjs";
import { esc, vstate } from "./util.js";

export const anchor = {
  id: "anchor",
  render(st, detail, flagOverride) {
    if (!anchorChartEnabled(flagOverride)) return "";
    const vs = vstate(st, "anchor", { stage: MAX_STAGE });
    const chart = buildAnchorChart(detail, vs.stage);
    if (!chart)
      return `<p class="cp-note">This unit has no studio content yet, so no anchor chart can be built.</p>`;
    return `<div class="cp-anchor">
      <p class="cp-muted">A class anchor chart built from this unit's own words, connectors and frames.</p>
      <div class="cp-stepper">
        <button type="button" class="cp-btn" data-cp-act="anchor:back" aria-label="Show less (earlier in the week)" ${vs.stage <= 1 ? "disabled" : ""}>−</button>
        <output aria-live="polite">Day ${vs.stage} of ${MAX_STAGE}</output>
        <button type="button" class="cp-btn" data-cp-act="anchor:grow" aria-label="Grow the chart (later in the week)" ${vs.stage >= MAX_STAGE ? "disabled" : ""}>+</button>
      </div>
      <p class="cp-prompt">${esc(chart.question)}</p>
      ${chart.vocab.length ? `<p class="cp-muted">Words so far: ${chart.vocab.map((v) => esc(v.term)).join(", ")}</p>` : ""}
      ${chart.connectors.length ? `<p class="cp-muted">Connectors so far: ${chart.connectors.map(esc).join(", ")}</p>` : ""}
      <button type="button" class="cp-btn cp-btn--solid" data-cp-act="anchor:print">Print / project this chart</button>
    </div>`;
  },
  act(st, action, _arg, ctx) {
    const vs = vstate(st, "anchor", { stage: MAX_STAGE });
    if (action === "grow") vs.stage = Math.min(MAX_STAGE, vs.stage + 1);
    else if (action === "back") vs.stage = Math.max(1, vs.stage - 1);
    else if (action === "print") {
      const chart = buildAnchorChart(ctx.detail, vs.stage);
      if (chart) openPrint(anchorChartDoc(chart), `anchor-chart-${ctx.detail.unit.id}.html`);
      return false;
    } else return false;
    return true;
  },
};
