// Plan & Respond — KLU Skeletons (Part 2 Feature 10). One organizer per Key Language Use, built
// from the unit's own syntax_pattern - only the KLU this unit actually teaches gets real slots; the
// other three say plainly that this unit doesn't teach them. Behind `bcpss_klu_skeletons` (default
// on).
import { buildKluSkeletons, kluSkeletonsEnabled, KLUS } from "../../shared/bcpss/klu-skeletons.mjs";
import { esc, vstate } from "./util.js";
import { openPrint } from "./companion-print.js";
import { skeletonPrintableHtml } from "../../shared/bcpss/klu-skeletons.mjs";

export const klu = {
  id: "klu",
  render(st, detail, flagOverride) {
    if (!kluSkeletonsEnabled(flagOverride)) return "";
    const vs = vstate(st, "klu", { active: null });
    const connections = Array.isArray(detail?.connections)
      ? detail.connections[0]
      : detail?.connections;
    const organizers = buildKluSkeletons(connections);
    // Open on the one Key Language Use this unit actually teaches, not on "Narrate".
    const taughtAt = organizers.findIndex((o) => o.taught);
    const current = vs.active ?? Math.max(taughtAt, 0);
    const active = organizers[current] || organizers[0];
    const tabs = organizers
      .map(
        (o, i) =>
          `<button type="button" class="cp-btn${i === current ? " cp-btn--solid" : ""}" data-cp-act="klu:pick" data-cp-arg="${i}" aria-pressed="${i === current}">${esc(o.klu)}</button>`,
      )
      .join("");
    const body = active.taught
      ? `<ol class="cp-klu-slots">${active.slots.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>`
      : `<p class="cp-note">This unit does not teach the "${esc(active.klu)}" Key Language Use.</p>`;
    return `<div class="cp-klu">
      <p class="cp-muted">One organizer per Key Language Use, built from this unit's own syntax pattern.</p>
      <div class="cp-stepper">${tabs}</div>
      ${body}
      ${active.taught ? `<button type="button" class="cp-btn cp-btn--solid" data-cp-act="klu:print">Print this organizer</button>` : ""}
    </div>`;
  },
  act(st, action, arg, ctx) {
    const vs = vstate(st, "klu", { active: null });
    if (action === "pick") {
      const i = Number(arg);
      if (Number.isFinite(i) && i >= 0 && i < KLUS.length) vs.active = i;
      else return false;
    } else if (action === "print") {
      const connections = Array.isArray(ctx.detail?.connections)
        ? ctx.detail.connections[0]
        : ctx.detail?.connections;
      const organizers = buildKluSkeletons(connections);
      const active = organizers[vs.active ?? Math.max(organizers.findIndex((o) => o.taught), 0)];
      if (!active?.taught) return false;
      openPrint(
        skeletonPrintableHtml(active, ctx.detail.unit.title),
        `klu-${active.klu.toLowerCase()}-${ctx.detail.unit.id}.html`,
      );
      return false;
    } else return false;
    return true;
  },
};
