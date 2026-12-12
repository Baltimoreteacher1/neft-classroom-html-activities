// The garden map for the Community Garden mission: an SVG string from a plan. Pure (no DOM), so the generator draws the
// starting map into the page and lp/assets/mission.js redraws it from the student's own choices. The words beside the
// map say the same thing, so nothing depends on seeing colour or the drawing.

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

/** plan: { gate: "main" | "side" | "", when: string, pending: boolean, who: string }. */
export function gardenMap(plan = {}, { id = "garden-map", title = "Garden map" } = {}) {
  const gate = plan.gate === "main" || plan.gate === "side" ? plan.gate : "";
  const desc = gate
    ? `${plan.who ? `${plan.who}'s plan: ` : ""}come in through the ${gate === "main" ? "main gate on Elm Street, along the paved path" : "side gate on Pine Street, along the gravel path"}${plan.when ? `, ${plan.when}` : ""}.${plan.pending ? " Waiting for Ms. Rivera's answer." : ""}`
    : "Two ways in: the main gate on Elm Street with a paved path and raised beds, and the side gate on Pine Street with a gravel path and ground-level beds. No plan chosen yet.";
  const on = (g) => (gate === g ? " is-chosen" : gate ? " is-other" : "");
  const banner = gate
    ? `<g class="gm-banner${plan.pending ? " is-pending" : ""}"><rect x="12" y="6" width="300" height="26" rx="8"/><text x="22" y="24">${esc(plan.pending ? `Plan, if approved: ${plan.when}` : `Plan: ${plan.when}`)}</text></g>`
    : `<g class="gm-banner is-open"><rect x="12" y="6" width="226" height="26" rx="8"/><text x="22" y="24">Which way in? Which time?</text></g>`;
  const marker = (x, y) =>
    `<g class="gm-marker"><circle cx="${x}" cy="${y}" r="11"/><path d="M${x - 5} ${y} l4 4 l7 -8"/><text x="${x - 16}" y="${y + 4}" text-anchor="end">Team meets here</text></g>`;
  return `<svg class="garden-map" lang="en" viewBox="0 0 400 270" role="img" aria-labelledby="${id}-t ${id}-d" focusable="false">
<title id="${id}-t">${esc(title)}</title><desc id="${id}-d">${esc(desc)}</desc>
<rect class="gm-ground" x="0" y="0" width="400" height="270"/>
<rect class="gm-street" x="0" y="228" width="400" height="42"/><text class="gm-street-label" x="18" y="254">Elm Street</text>
<rect class="gm-street" x="352" y="0" width="48" height="228"/><text class="gm-street-label" transform="translate(381 150) rotate(-90)">Pine Street</text>
<rect class="gm-fence" x="24" y="42" width="320" height="178" rx="10"/>
<g class="gm-beds"><rect x="56" y="112" width="70" height="30" rx="5" class="gm-raised"/><rect x="56" y="156" width="70" height="30" rx="5" class="gm-raised"/>
<text x="60" y="104">raised beds</text>
<rect x="232" y="132" width="44" height="60" rx="4" class="gm-low"/><rect x="286" y="132" width="44" height="60" rx="4" class="gm-low"/><text x="232" y="206">ground-level beds</text></g>
<g class="gm-route gm-route--main${on("main")}"><path class="gm-path-paved" d="M156 222 V96"/><text x="166" y="170">paved, 5 ft wide</text></g>
<g class="gm-route gm-route--side${on("side")}"><path class="gm-path-gravel" d="M346 96 H214 V120"/><text x="230" y="88">loose gravel</text></g>
<g class="gm-gate${on("main")}"><rect x="138" y="212" width="36" height="16" rx="3"/><text x="132" y="246">Main gate</text></g>
<g class="gm-gate${on("side")}"><rect x="338" y="80" width="16" height="32" rx="3"/><text x="286" y="128">Side gate</text></g>
${gate === "main" ? marker(156, 196) : gate === "side" ? marker(318, 66) : ""}
${banner}
</svg>`;
}
