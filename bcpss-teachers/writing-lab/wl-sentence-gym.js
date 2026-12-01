// Sentence Gym (Part 2 Feature 9) — pure logic, no DOM, no network.
// A 3-rung combining/expansion ladder using the unit's own connectors (because, so, since, ...):
//   1. combine: two short given sentences become one, joined with one of the unit's connectors.
//   2. add-reason: the combined sentence gets a reason clause added.
//   3. add-unit: the sentence gets a measurement unit added to a bare number.
// Starter/Core/Stretch set the STARTING rung (Starter always starts at combine; Stretch can start
// past it when the unit's own frame already supplies a reason) — the same starting-rung pattern as
// Fading Frames (Part 1 Feature 3), not a cosmetic relabeling.

import registry from "../../shared/flags/registry.js";

export const sentenceGymEnabled = (override) =>
  typeof override === "boolean"
    ? override
    : registry.flags.find((f) => f.key === "bcpss_sentence_gym")?.default === true;

export const RUNGS = ["combine", "add-reason", "add-unit"];

const STARTING_RUNG = { l1_2: 0, l3_4: 0, l5_6: 1 };
const REASON_WORDS = ["because", "since", "so", "as", "given that"];
const UNIT_WORDS = [
  "cm",
  "centimeter",
  "centimeters",
  "m",
  "meter",
  "meters",
  "km",
  "kilometer",
  "kilometers",
  "in",
  "inch",
  "inches",
  "ft",
  "foot",
  "feet",
  "yd",
  "yard",
  "yards",
  "kg",
  "kilogram",
  "kilograms",
  "g",
  "gram",
  "grams",
  "lb",
  "pound",
  "pounds",
  "square",
  "cubic",
  "percent",
  "%",
  "dollar",
  "dollars",
];
const NUMBER = /\b\d+(?:\.\d+)?\b/;

export function startingRung(level) {
  return STARTING_RUNG[level] ?? 0;
}

const norm = (t) =>
  String(t || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);

/** The share of a's content words that also appear in b (0..1). */
function covers(a, b) {
  const A = norm(a);
  const B = new Set(norm(b));
  if (!A.length) return 1;
  return A.filter((w) => B.has(w)).length / A.length;
}

/** Rung 1: did `combined` really join both sentences with one of the unit's own connectors? */
export function checkCombine(sentence1, sentence2, combined, connectors = []) {
  const text = String(combined || "").trim();
  if (!text) return { ok: false, issue: "empty" };
  const used = connectors.find((c) =>
    new RegExp(`\\b${c.replace(/[^\w\s]/g, "\\$&")}\\b`, "i").test(text),
  );
  if (!used) return { ok: false, issue: "no-connector" };
  if (covers(sentence1, text) < 0.5 || covers(sentence2, text) < 0.5)
    return { ok: false, issue: "lost-content" };
  return { ok: true, issue: null, connectorUsed: used };
}

const countMatches = (text, re) => (String(text).match(re) || []).length;

/**
 * Rung 2: did the new text keep the prior sentence's content and add a GENUINELY NEW reason word —
 * not just repeat one the prior sentence (from the combine rung) already had?
 */
export function checkAddReason(prior, withReason) {
  const text = String(withReason || "").trim();
  if (!text) return { ok: false, issue: "empty" };
  const added = REASON_WORDS.some((w) => {
    const re = new RegExp(`\\b${w}\\b`, "gi");
    return countMatches(text, re) > countMatches(prior, re);
  });
  if (!added) return { ok: false, issue: "no-reason-word" };
  if (covers(prior, text) < 0.6) return { ok: false, issue: "lost-content" };
  return { ok: true, issue: null };
}

/** Rung 3: did the new text keep the prior sentence and attach a measurement unit to a number? */
export function checkAddUnit(prior, withUnit) {
  const text = String(withUnit || "").trim();
  if (!text) return { ok: false, issue: "empty" };
  if (!NUMBER.test(text)) return { ok: false, issue: "no-number" };
  if (!UNIT_WORDS.some((u) => new RegExp(`\\b${u.replace(/[^\w%]/g, "\\$&")}\\b`, "i").test(text)))
    return { ok: false, issue: "no-unit-word" };
  if (covers(prior, text) < 0.6) return { ok: false, issue: "lost-content" };
  return { ok: true, issue: null };
}
