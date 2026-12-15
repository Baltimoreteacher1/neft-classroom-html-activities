// Future Language Lab: the Language-to-Action Engine map.
//
// Computes, from the learner's own on-device evidence, how far they have travelled in each of the six labs for
// their grade band. This is the only place that progress is decided. The static SVG constellation
// (renderEngineSVG in illustrations.js), its text legend, and the Rive engine (rive/fl-engine/) all draw the
// numbers returned here; none of them computes anything.
//
// A mission counts as "done" once its transfer task was recorded (the same rule the explore view uses for its
// check marks) and as "started" once any evidence exists for it.

import { SYSTEM_IDS } from "./schema.js";
import { isFinished } from "./state.js";

// The constellation's layout, shared by the static SVG (illustrations.js) and the Rive source generator
// (scripts/rive/generate-future-engine-rml.mjs) so the two drawings cannot drift apart. Angles start at the top
// and go clockwise around an ellipse centred in a 460 x 280 frame.
export const ENGINE_FRAME = Object.freeze({ width: 460, height: 280, cx: 230, cy: 140, rx: 168, ry: 100 });
export const ENGINE_LABS = Object.freeze([
  { id: "worlds", color: "#1fa6a2", angle: -90 },
  { id: "simulations", color: "#e3f2ee", angle: -30 },
  { id: "encounters", color: "#f0b443", angle: 30 },
  { id: "voice", color: "#c85a38", angle: 90 },
  { id: "director", color: "#2fa36c", angle: 150 },
  { id: "council", color: "#fde18c", angle: 210 },
]);

/** Centre of a lab star in the 460 x 280 frame. */
export function enginePoint(angle) {
  const { cx, cy, rx, ry } = ENGINE_FRAME;
  const r = (angle * Math.PI) / 180;
  return { x: cx + rx * Math.cos(r), y: cy + ry * Math.sin(r) };
}

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * @param {{ evidence: Array<{ missionId: string, transferred?: boolean }> }} state
 * @param {string} band
 * @param {Array<{ id: string, gradeBand: string, system: string }>} missions
 */
export function labProgress(state, band, missions) {
  const bandMissions = missions.filter((m) => m.gradeBand === band);
  const evidence = Array.isArray(state?.evidence) ? state.evidence : [];
  const done = new Set(evidence.filter(isFinished).map((e) => e.missionId));
  const started = new Set(evidence.map((e) => e?.missionId));

  const systems = SYSTEM_IDS.map((id) => {
    const list = bandMissions.filter((m) => m.system === id);
    const doneCount = list.filter((m) => done.has(m.id)).length;
    const startedCount = list.filter((m) => started.has(m.id)).length;
    return {
      id,
      total: list.length,
      done: doneCount,
      started: startedCount,
      value: list.length ? round2(doneCount / list.length) : 0,
    };
  });

  const missionTotal = systems.reduce((s, x) => s + x.total, 0);
  const doneTotal = systems.reduce((s, x) => s + x.done, 0);
  return {
    systems,
    missionTotal,
    doneTotal,
    labsLit: systems.filter((s) => s.done > 0).length,
    overall: missionTotal ? round2(doneTotal / missionTotal) : 0,
  };
}

/** View-model values for rive/fl-engine (see its contract.json). `focus` is the lab filter the learner chose. */
export function engineValues(progress, focus = "all") {
  const values = { focus: SYSTEM_IDS.includes(focus) ? focus : "all", overall: progress.overall };
  for (const s of progress.systems) values[s.id] = s.value;
  return values;
}
