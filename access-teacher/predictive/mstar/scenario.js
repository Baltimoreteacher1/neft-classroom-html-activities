// Scenario explorer and learning trajectory for the MSTAR lab.
//
// A scenario answers one question: "if this evidence were different, what would the SAME rules say?" It reruns
// the transparent readiness rules on hypothetical inputs and reports which statements changed. It is a
// conditional analysis, not an intervention effect, and it never touches a forecast: no activated model exists
// for MSTAR, so no probability moves when the inputs move.
import { demandsFor, demandPressure, languageContentClass } from "./demands.js";
import { differentiate, standingOf } from "./evidence.js";

export const SCENARIO_VERSION = "2026-12-12.1";

export const DISCLAIMER =
  "A scenario shows what these rules would say with different inputs. It is not evidence that a teaching move works, and it is not a prediction of a state score.";

/**
 * @param readiness output of evidence.js readiness()
 * @param changes { listening, speaking, reading, writing, academicLevel } — levels may rise by small amounts;
 *                academicLevel is a hypothetical standing on the same scale the teacher entered.
 */
export function runScenario(readiness, changes = {}) {
  const before = readiness.wida.levels || {};
  const after = { ...before };
  for (const d of ["Listening", "Speaking", "Reading", "Writing"]) {
    if (changes[d] != null && Number.isFinite(changes[d])) after[d] = Math.max(1, Math.min(6, Number(changes[d])));
  }
  const demands = demandsFor(readiness.subject, readiness.grade ?? 7);
  const rowsBefore = demands.map((d) => ({ demand: d, ...demandPressure(d, before), class: languageContentClass(d) }));
  const rowsAfter = demands.map((d) => ({ demand: d, ...demandPressure(d, after), class: languageContentClass(d) }));
  const deltas = demands
    .map((d, i) => ({
      demandId: d.id,
      label: d.label,
      before: rowsBefore[i].status,
      after: rowsAfter[i].status,
      changed: rowsBefore[i].status !== rowsAfter[i].status,
    }))
    .filter((r) => r.changed);
  const academicRecord =
    changes.academicLevel != null
      ? { ...(readiness.academic || { kind: "hypothetical", year: "—" }), level: Number(changes.academicLevel) }
      : readiness.academic;
  const standing = standingOf(academicRecord);
  const afterDifferentiation = differentiate({
    wida: { hasData: true, levels: after },
    academicRecord,
    standing,
    limiting: rowsAfter.filter((r) => r.status === "may-limit"),
  });
  const limitingAfter = rowsAfter.filter((r) => r.status === "may-limit").length;
  return {
    version: SCENARIO_VERSION,
    conditional: true,
    disclaimer: DISCLAIMER,
    before,
    after,
    limitingBefore: rowsBefore.filter((r) => r.status === "may-limit").length,
    limitingAfter,
    deltas,
    differentiation: afterDifferentiation,
    summary:
      limitingAfter < rowsBefore.filter((r) => r.status === "may-limit").length
        ? `With these inputs, ${rowsBefore.filter((r) => r.status === "may-limit").length - limitingAfter} demand${rowsBefore.filter((r) => r.status === "may-limit").length - limitingAfter === 1 ? "" : "s"} would no longer sit above the student's profile. That is a statement about the inputs, not about teaching.`
        : limitingAfter > rowsBefore.filter((r) => r.status === "may-limit").length
          ? "With these inputs, more demands would sit above the student's profile. Check the inputs are what you meant to enter."
          : "These inputs would not change which demands sit above the student's profile.",
    forecast: {
      status: "not-computed",
      reason: "No activated model predicts MSTAR, so a scenario cannot move a probability. Only the readiness rules are recomputed.",
    },
  };
}

/** Which hypothetical inputs would change the most statements, ranked. A practical "what to try" list. */
export function scenarioLeverage(readiness) {
  const base = readiness.wida.levels || {};
  const out = [];
  for (const d of ["Listening", "Speaking", "Reading", "Writing"]) {
    if (base[d] == null) continue;
    const bumped = { ...base, [d]: Math.min(6, base[d] + 0.5) };
    const changed = demandsFor(readiness.subject, readiness.grade ?? 7).filter(
      (dm) => demandPressure(dm, base).status !== demandPressure(dm, bumped).status,
    );
    if (changed.length)
      out.push({
        domain: d,
        from: base[d],
        to: bumped[d],
        clears: changed.map((c) => c.label),
        text: `Half a level more ${d.toLowerCase()} evidence would move ${changed.length} demand${changed.length === 1 ? "" : "s"} into the manageable range under these rules.`,
      });
  }
  return out.sort((a, b) => b.clears.length - a.clears.length);
}

/**
 * The learning trajectory: observed, comparable WIDA change (from the studio's own comparability rules), the
 * classroom evidence timeline, and the plan snapshots. Observed growth and revised readiness are kept apart:
 * only the first is a measurement, and the lab says which is which.
 */
export function trajectory({ wida, observations = [], snapshots = [] }) {
  const observed = (wida?.steps || []).flatMap((step) =>
    step.rows
      .filter((r) => r.key === "Overall" || r.key === "Writing" || r.key === "Reading")
      .filter((r) => r.levelChange != null)
      .map((r) => ({
        key: r.key,
        fromYear: step.from.academicYear,
        toYear: step.to.academicYear,
        change: r.levelChange,
        beyondError: r.beyondError,
        note:
          r.levelChange === 0
            ? "No change in the reported level."
            : r.beyondError === false
              ? "The change is within the reported measurement error; do not treat it as growth on its own."
              : "A change in the reported level between comparable reports.",
      })),
  );
  const events = [
    ...observations.map((o) => ({
      date: o.date,
      kind: o.kind,
      label: `${o.kind === "transfer" ? "Independent transfer" : o.kind === "formative" ? "Formative check" : "Observation"}${o.subject ? ` · ${o.subject}` : ""}`,
      text: o.note || (o.score != null ? `Score ${o.score} of 3` : ""),
      score: o.score ?? null,
    })),
    ...snapshots.map((s) => ({
      date: s.date,
      kind: "snapshot",
      label: "Readiness snapshot",
      text: s.text || "",
      score: null,
    })),
  ].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  return {
    observed,
    events,
    revised: {
      status: "none",
      reason:
        "Readiness is recomputed from the evidence on file each time you open the workspace. There is no model that revises a prediction, because no MSTAR model is activated.",
    },
    separation: [
      "Observed: a reported score from two comparable administrations, with its error.",
      "Observed: a classroom attempt you recorded.",
      "Not growth: a change in the readiness analysis, which moves when you add evidence.",
      "Not growth: the difference between a plan and its outcome.",
    ],
  };
}

/** Small helper for the progress view: first and latest independent attempt per demand. */
export function attemptSummary(observations = []) {
  const byDemand = new Map();
  for (const o of observations) {
    if (o.score == null) continue;
    const k = o.demandId || o.subject || "general";
    if (!byDemand.has(k)) byDemand.set(k, []);
    byDemand.get(k).push(o);
  }
  return [...byDemand.entries()].map(([k, list]) => {
    const sorted = [...list].sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const first = sorted[0];
    const last = sorted.at(-1);
    return {
      key: k,
      n: sorted.length,
      first: first.score,
      last: last.score,
      transfer: sorted.filter((o) => o.kind === "transfer").length,
      trend: last.score - first.score,
      note:
        sorted.length === 1
          ? "One observation: no trend to describe yet."
          : last.score > first.score
            ? "The later attempt scored higher. With no comparison group, this does not show the support caused it."
            : last.score === first.score
              ? "The later attempt scored the same."
              : "The later attempt scored lower. Look at the task and the day before concluding anything.",
    };
  });
}
