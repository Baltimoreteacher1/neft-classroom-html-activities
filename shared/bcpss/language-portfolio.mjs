// Language Goals and Portfolio (Part 2 Feature 14): a student adopts the unit's real language
// can-do goal at the start of a unit; at the end, a one-page portfolio compiles their best
// sentence, revised draft, recording count and rungs reached - device-local only, with a growth
// view across units. The unit API's can_do shape is {content, language} - ONE language goal per
// unit, not several to pick from, so "picks one" here means adopting that unit's real goal
// (never inventing alternatives to choose among).
import { allRungsForUnit, RUNGS } from "./retell-ladder.mjs";
import registry from "../flags/registry.js";

export const LANGUAGE_GOALS_PORTFOLIO_FLAG_KEY = "bcpss_language_goals_portfolio";
const STORAGE_KEY = "bcpss:language-portfolio:v1";

export function languageGoalsPortfolioEnabled(overrideDefault) {
  if (typeof overrideDefault === "boolean") return overrideDefault;
  return registry.flags.find((f) => f.key === LANGUAGE_GOALS_PORTFOLIO_FLAG_KEY)?.default === true;
}

function readAll(store) {
  try {
    return JSON.parse(store?.getItem?.(STORAGE_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

function writeAll(store, all) {
  try {
    store?.setItem?.(STORAGE_KEY, JSON.stringify(all));
  } catch {
    /* storage blocked: nothing is remembered, same as never adopting a goal */
  }
}

/** Adopt the unit's real language can-do goal. Never invents a goal when the unit has none. */
export function adoptGoal(unitId, canDo, store = globalThis.localStorage) {
  if (!unitId || typeof canDo?.language !== "string" || !canDo.language) return null;
  const all = readAll(store);
  all[unitId] = { ...(all[unitId] || {}), goal: canDo.language, adoptedAt: Date.now() };
  writeAll(store, all);
  return all[unitId];
}

/** Record the student's own best sentence or revised draft - never generated, always the
 * student's typed text, passed in by the caller. */
export function recordDraft(unitId, field, text, store = globalThis.localStorage) {
  if (!unitId || (field !== "bestSentence" && field !== "revisedDraft")) return null;
  const all = readAll(store);
  all[unitId] = { ...(all[unitId] || {}), [field]: String(text || "") };
  writeAll(store, all);
  return all[unitId];
}

/** Everything the portfolio page shows for one unit: the adopted goal, the two drafts, the
 * recording count and highest rung reached (both read live from Retell Ladder's own storage -
 * not duplicated here, so the two features can never drift apart on the same device). */
export function portfolioFor(unitId, store = globalThis.localStorage) {
  const all = readAll(store);
  const entry = all[unitId] || {};
  const rungs = allRungsForUnit(unitId, store);
  // "Highest" means furthest up the ladder (retell < add_detail < add_reason) across every
  // item attempted, not whichever item was reached most recently.
  const highestIndex = rungs.reduce((max, r) => Math.max(max, RUNGS.indexOf(r.rung)), -1);
  return {
    goal: entry.goal || null,
    bestSentence: entry.bestSentence || "",
    revisedDraft: entry.revisedDraft || "",
    recordingCount: rungs.length,
    highestRung: highestIndex >= 0 ? RUNGS[highestIndex] : null,
  };
}

/** Growth view: every unit this device has a portfolio entry for, oldest adoption first. */
export function growthAcrossUnits(store = globalThis.localStorage) {
  const all = readAll(store);
  return Object.keys(all)
    .map((unitId) => ({ unitId, ...portfolioFor(unitId, store), adoptedAt: all[unitId].adoptedAt || 0 }))
    .filter((row) => row.goal) // a unit with no adopted goal isn't part of the growth view yet
    .sort((a, b) => a.adoptedAt - b.adoptedAt);
}

const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

/** A one-page printable portfolio. Pure string output - no DOM required. */
export function portfolioPrintHtml(unitTitle, portfolio) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>Language Portfolio</title>
<style>
  @page { size: letter; margin: 0.6in; }
  body { font: 15px/1.5 system-ui, sans-serif; color: #111; max-width: 7in; }
  h1 { font-size: 20px; margin-bottom: 0.1em; }
  .goal { font-weight: 600; padding: 0.5em; border: 1px solid #ccc; border-radius: 6px; }
  .block { margin-top: 1em; }
  .block h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.04em; color: #555; margin-bottom: 0.2em; }
  .stat-row { display: flex; gap: 1.5em; margin-top: 1em; }
</style>
</head><body>
<h1>Language Portfolio — ${esc(unitTitle)}</h1>
<p class="goal">${portfolio.goal ? esc(portfolio.goal) : "No language goal adopted yet for this unit."}</p>
<div class="block"><h2>Best sentence</h2><p>${portfolio.bestSentence ? esc(portfolio.bestSentence) : "—"}</p></div>
<div class="block"><h2>Revised draft</h2><p>${portfolio.revisedDraft ? esc(portfolio.revisedDraft) : "—"}</p></div>
<div class="stat-row">
  <span><strong>${portfolio.recordingCount}</strong> recording${portfolio.recordingCount === 1 ? "" : "s"}</span>
  <span>Highest rung reached: <strong>${portfolio.highestRung ? esc(portfolio.highestRung) : "none yet"}</strong></span>
</div>
</body></html>`;
}
