// Exit Ticket Sorter, extended (Part 2 Feature 5): adds a by-error-type sort to the existing
// "Sort exit tickets" tally, plus a five-minute reteach-card print per group with tickets in it.
// Error types are generic and teacher-observable from a written answer (no per-unit authoring
// needed): missing the unit, missing the reason, wrong connector. Redirects reuse the unit's own
// already-authored misconception/connector data rather than inventing new text.
import registry from "../flags/registry.js";

export const EXIT_TICKET_SORTER_FLAG_KEY = "bcpss_exit_ticket_sorter_extended";

export function exitTicketSorterEnabled(overrideDefault) {
  if (typeof overrideDefault === "boolean") return overrideDefault;
  return registry.flags.find((f) => f.key === EXIT_TICKET_SORTER_FLAG_KEY)?.default === true;
}

export const ERROR_GROUPS = [
  ["no_unit", "Missing the unit", "answers with a bare number, no unit named"],
  ["no_reason", "Missing the reason", "states an answer with no because-clause"],
  ["wrong_connector", "Wrong connector", "uses because/so/since in a way that doesn't fit"],
];

/** The reteach card data for each error group that actually has tickets in it. Pure. */
export function errorGroupCards(studio, counts) {
  const redirect = studio?.misconception?.redirect || "Ask the student to explain their answer in a full sentence.";
  const connectors = studio?.connectors || [];
  return ERROR_GROUPS.filter(([key]) => (counts?.[key] || 0) > 0).map(([key, label]) => ({
    key,
    label,
    count: counts[key],
    redirect,
    connectors: key === "wrong_connector" ? connectors : undefined,
  }));
}
