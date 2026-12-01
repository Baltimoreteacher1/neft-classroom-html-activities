// Anchor Chart Builder (Part 2 Feature 4): a printable/projectable anchor chart built from the
// unit's own frames, connectors, vocabulary and the essential question. The "grow it across the
// week" option reveals more content as `stage` increases, following the unit's real lesson_arc
// PHASE ORDER (Launch -> Build words -> Talk it out -> Read and write) rather than a day number —
// lesson_arc is phase-indexed, not day-indexed, so this maps growth to that real sequence: stage 1
// is just the question (Launch), stage 2 adds vocabulary (Build words), stage 3 adds connectors and
// frames (Talk it out), stage 4 shows everything (Read and write, when students need every tool).
import registry from "../flags/registry.js";

export const ANCHOR_CHART_FLAG_KEY = "bcpss_anchor_chart_builder";
export const MAX_STAGE = 4;

export function anchorChartEnabled(overrideDefault) {
  if (typeof overrideDefault === "boolean") return overrideDefault;
  return registry.flags.find((f) => f.key === ANCHOR_CHART_FLAG_KEY)?.default === true;
}

/**
 * Build the chart's content for a given growth stage (1-4, clamped). Pure — no DOM.
 * Returns null when the unit has no studio content yet.
 */
export function buildAnchorChart(detail, stage = MAX_STAGE) {
  const studio = detail?.studio;
  if (!studio) return null;
  const n = Number(stage);
  const s = Math.min(MAX_STAGE, Math.max(1, Number.isFinite(n) ? n : MAX_STAGE));

  const vocab = s >= 2 ? (studio.vocab || []).slice(0, s >= 4 ? 6 : 3) : [];
  const connectors = s >= 3 ? studio.connectors || [] : [];
  const frames = s >= 3 ? studio.frames?.l3_4 || studio.frames?.l1_2 || [] : [];
  const visual = s >= 4 ? studio.visual_cue || studio.mentor?.text || "" : "";

  return {
    unit: detail.unit,
    stage: s,
    question: studio.essential_question || "",
    vocab: vocab.map((v) => ({ term: v.term, es: v.es || "", cue: v.cue || "" })),
    connectors,
    frames,
    visual,
  };
}
