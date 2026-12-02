// "At a glance" card on the Language profile: the five scores with their margin of error (only when the
// teacher supplied one), the Overall proficiency level, growth, and a plain-language "what this means" line
// for each. The sentences come from student-card.js; this file only draws them.
import { h } from "./dom.js";
import { studentCard } from "./student-card.js";
import { heading } from "./view-common.js";

const levelText = (s) => (s.level != null ? `${s.level.toFixed(1)} ${s.levelName}` : "No level reported");

function scaleLine(s) {
  if (s.scale == null) return h("p", { class: "fine" }, "No scale score on file.");
  if (s.band)
    return h(
      "p",
      { class: "fine", "data-margin": "shown" },
      h("span", { "aria-label": `Scale score ${s.scale}, plus or minus ${s.margin}` }, `Scale ${s.scale} ± ${s.margin}`),
      " (95% margin of error from the SEM you entered)",
    );
  return h("p", { class: "fine", "data-margin": "none" }, `Scale ${s.scale}. No margin supplied.`);
}

const scoreCard = (s) =>
  h(
    "li",
    { class: "pi-card", "data-card-score": s.key },
    h("h4", {}, s.key),
    h("p", { class: "pi-card-value" }, levelText(s)),
    scaleLine(s),
    h("p", { class: "fine", "data-means": "" }, s.text),
  );

function growthBlock(g) {
  return h(
    "div",
    { class: "pi-card", "data-card-growth": "" },
    h("h4", {}, g.label ? `Growth: ${g.label}` : "Growth"),
    g.rows.length
      ? h("ul", { class: "pi-growth-lines" }, g.rows.map((r) => h("li", { "data-growth-row": r.key }, r.text)))
      : h("p", { class: "fine" }, g.text),
    g.note ? h("p", { class: "fine" }, g.note) : null,
  );
}

export function studentCardPanel(student) {
  const card = studentCard(student);
  if (!card) return null;
  return h(
    "section",
    { class: "pi-stack", "aria-label": `${card.name} at a glance`, "data-student-card": "" },
    heading(3, `${card.name} at a glance`),
    h("p", { class: "fine" }, `${card.recordLabel}. ${card.proficiency.text}`),
    h("p", { class: "pi-note", "data-margin-note": "" }, card.marginNote),
    h("ul", { class: "pi-cards" }, card.scores.map(scoreCard)),
    growthBlock(card.growth),
  );
}
