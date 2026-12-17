// Bridge City festivals and growing characters (flags memorable_festivals, memorable_growing_characters): the pure rules.
// No DOM, no storage, no network, so the tests and the gate run the code the page runs.
// Content: content/city/festivals.json (calendar, greetings, sources), festival-episodes.json, remember.json.
import { PATH_BANDS } from "./model.js";

export const CRAFT_FLAGS = Object.freeze([
  "memorable_festivals",
  "memorable_growing_characters",
  "memorable_polish",
]);

// ── dates: a documented rule or an authored per-year table, never a network call ─────────────────
const DAY = 864e5;
const pad = (n) => String(n).padStart(2, "0");
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const ms = (day) => Date.parse(`${day}T12:00:00Z`);
export const addDays = (day, n) => iso(ms(day) + n * DAY);

/** First day of a festival in one calendar year, or "" when no rule or table row covers that year. */
export function startIn(f, year) {
  const r = f.rule || {};
  if (r.kind === "fixed") return `${year}-${pad(r.month)}-${pad(r.day)}`;
  if (r.kind === "nth") {
    // the nth `weekday` (0 = Sunday) of `month`
    const first = new Date(Date.UTC(year, r.month - 1, 1, 12)).getUTCDay();
    const day = 1 + ((r.weekday - first + 7) % 7) + (r.n - 1) * 7;
    return `${year}-${pad(r.month)}-${pad(day)}`;
  }
  if (r.kind === "table") return r.years?.[String(year)] || "";
  return "";
}
/** { start, end, from, to }: the festival days, and the days its banner shows (`lead` before, `tail` after). */
export function windowIn(f, year) {
  const start = startIn(f, year);
  if (!start) return null;
  const end = addDays(start, Math.max(1, f.days || 1) - 1);
  return { start, end, from: addDays(start, -(f.lead ?? 3)), to: addDays(end, f.tail ?? 1) };
}
/** Every festival whose banner shows on a local day: [{ id, phase: "soon" | "now" | "just", start, end }]. */
export function activeOn(cal, day) {
  const y = Number(day.slice(0, 4));
  const out = [];
  for (const f of cal.festivals)
    for (const year of [y - 1, y, y + 1]) {
      const w = windowIn(f, year);
      if (!w || day < w.from || day > w.to) continue;
      out.push({
        id: f.id,
        phase: day < w.start ? "soon" : day <= w.end ? "now" : "just",
        start: w.start,
        end: w.end,
      });
      break;
    }
  return out;
}
/** The next start on or after a day, across the years the rules cover: { id, start } or null. */
export function nextOn(cal, day) {
  const y = Number(day.slice(0, 4));
  let best = null;
  for (const f of cal.festivals)
    for (const year of [y, y + 1]) {
      const s = startIn(f, year);
      if (s && s >= day && (!best || s < best.start)) best = { id: f.id, start: s };
    }
  return best;
}

// ── the greeting wall: only greetings that name a source and a review note reach a student ───────────
/** A greeting may ship only with status "sourced", a source that has a title and a quote, and a review note naming that source. */
export function isShippable(g) {
  return (
    g?.status === "sourced" &&
    Boolean(g.source?.title && g.source?.quote && g.review) &&
    g.review.includes(g.source.title)
  );
}
export const wallOf = (f) => (f.greetings || []).filter(isShippable);
export const withheldOf = (cal) =>
  cal.festivals.flatMap((f) =>
    (f.greetings || [])
      .filter((g) => !isShippable(g))
      .map((g) => ({ festival: f.id, text: g.text, status: g.status })),
  );

// ── characters that grow: from this device's record only ────────────────────────────────────────────
/** The highest lower band where this device has a finished episode, or "". */
export function cameUpFrom(city, band) {
  for (let i = PATH_BANDS.indexOf(band) - 1; i >= 0; i--) if (Object.keys(city?.bands?.[PATH_BANDS[i]]?.done || {}).length) return PATH_BANDS[i];
  return "";
}
/** The band a learner has just come up from: a lower band has finished episodes, this one has none yet, and the story is not seen. "" otherwise. */
export function movedUpFrom(city, band, seen = {}) {
  if (PATH_BANDS.indexOf(band) < 1 || seen[`remember:${band}`] === true) return "";
  if (Object.keys(city?.bands?.[band]?.done || {}).length) return "";
  return cameUpFrom(city, band);
}

/** The dates to show for a festival on a local day: the current or next window, else the latest one. A festival never expires. */
export function shownWindow(f, day) {
  const y = Number(day.slice(0, 4));
  const all = [y - 1, y, y + 1, y + 2].map((yr) => windowIn(f, yr)).filter(Boolean);
  return all.find((w) => w.to >= day) || all.at(-1) || null;
}
