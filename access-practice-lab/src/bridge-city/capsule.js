// Bridge City time capsule (flag memorable_time_capsule): the pure rules and the device-only record.
// A learner seals ONE sentence about themselves. When a season ends it opens beside the newest sentence the learner wrote on
// their own that season, and only differences the language checker (analyze.js) really finds are named. No score, no level.
// The capsule lives in its own key on this device (not in the city record, not in the ledger, not in the Passport code, not in
// the window or Tilo's facts), is text only (F2), and nothing in this file makes a request.
import { analyzeResponse } from "../lang/analyze.js";
import { safeJson, storage } from "../util.js";
import { PER_SEASON, schoolDays } from "./model.js";

export const CAPSULE_KEY = "accessPracticeLab:v1:bcCapsule";
export const MAX_WORDS = 40;
export const MAX_CHARS = 240;
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const str = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");

// ── what this device holds ───────────────────────────────────────────────────
// { v: 1, bands: { "4-5": { text, t, opened: { "1": { id, line, t, at } } } } }
export function cleanCapsule(raw) {
  const out = { v: 1, bands: {} };
  for (const [band, c] of Object.entries(isObject(raw?.bands) ? raw.bands : {})) {
    if (!isObject(c) || !str(c.text, 1) || !str(c.t, 1)) continue;
    const opened = {};
    for (const [n, o] of Object.entries(isObject(c.opened) ? c.opened : {}))
      if (/^[1-3]$/.test(n) && isObject(o) && str(o.line, 1) && str(o.t, 1))
        opened[n] = {
          id: str(o.id, 12),
          line: str(o.line, 700),
          t: str(o.t, 40),
          at: str(o.at, 40),
        };
    out.bands[band] = { text: str(c.text, MAX_CHARS), t: str(c.t, 40), opened };
  }
  return out;
}
export const loadCapsule = () => cleanCapsule(safeJson(storage.get(CAPSULE_KEY), null));
export const saveCapsule = (c) => storage.set(CAPSULE_KEY, JSON.stringify(c));
export const capsuleOf = (c, band) => c.bands[band] || null;

// ── sealing ──────────────────────────────────────────────────────────────────
const wordCount = (s) => s.split(/\s+/).filter(Boolean).length;
/** { ok, text } or { ok: false, why: "empty" | "short" | "long" | "many" }. One sentence, in the learner's own words. */
export function checkSeal(raw) {
  const text = String(raw ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return { ok: false, why: "empty" };
  if (wordCount(text) < 2) return { ok: false, why: "short" };
  if (wordCount(text) > MAX_WORDS || text.length > MAX_CHARS) return { ok: false, why: "long" };
  if (analyzeResponse(text).sentenceCount > 1) return { ok: false, why: "many" };
  return { ok: true, text };
}
/** Seals a sentence once. A sealed capsule is never replaced or edited. Returns the new record, or null when one exists. */
export function seal(capsule, band, text, now = new Date()) {
  const c = checkSeal(text);
  if (!c.ok || capsule.bands[band]) return null;
  capsule.bands[band] = { text: c.text, t: now.toISOString(), opened: {} };
  return capsule.bands[band];
}

// ── when a season has ended, and what sits beside the capsule ────────────────
/** A season has ended for this learner when its finale is done, or when the school days since the learner's first day passed it. */
export function seasonEnded(season, progress, today, off = []) {
  if (!progress?.start) return false;
  const finale = `s${season}-${String(PER_SEASON).padStart(2, "0")}`;
  return (
    Boolean(progress.done?.[finale]) || schoolDays(progress.start, today, off) > season * PER_SEASON
  );
}
/**
 * The newest sentence the learner wrote alone in a season, written after the capsule was sealed. "Alone" = the stored record says
 * independent (no help opened) and not spoken. "Matching prompt" = a write episode: `modeOf(id)` gives the line mode from the
 * season pack, because the saved record cannot tell a written sentence from a chosen or built one. Newest is by time, not number.
 */
export function newestAlone(progress, season, sealedAt, modeOf) {
  const rows = Object.entries(progress?.done || {})
    .filter(
      ([id, d]) =>
        id.startsWith(`s${season}-`) &&
        d?.stage === "independent" &&
        !d.spoken &&
        d.line &&
        modeOf(id) === "write" &&
        String(d.again || d.t) > sealedAt,
    )
    .map(([id, d]) => ({ id, line: d.line, t: String(d.again || d.t) }));
  return rows.sort((a, b) => b.t.localeCompare(a.t))[0] || null;
}

// ── true differences ─────────────────────────────────────────────────────────
// Link words a learner may be told about. analyze.js also tags ordinary words as links ("like", "should", "evidence"), so only
// words that are always a link are named.
export const LINK_WORDS = Object.freeze([
  "because",
  "then",
  "next",
  "finally",
  "first",
  "also",
  "but",
  "however",
  "although",
  "while",
  "when",
  "after",
  "before",
  "since",
  "after that",
  "for example",
  "for instance",
]);
const LONGER_BY = 3; // the longest sentence must grow by this many words before it is called longer
const lower = (s) => String(s).toLowerCase();

const linksIn = (a) => {
  const seen = new Map();
  for (const d of a.cohesion.devices)
    if (LINK_WORDS.includes(lower(d.text)) && !seen.has(lower(d.text)))
      seen.set(lower(d.text), { word: lower(d.text), start: d.start, end: d.end });
  return [...seen.values()];
};
const longest = (a) =>
  a.sentenceStats.shapes.reduce((m, s) => (s.words > (m?.words || 0) ? s : m), null);
const errorsIn = (a) => {
  const seen = new Map();
  for (const e of a.errors)
    if (e.confidence === "high" && !seen.has(e.id))
      seen.set(e.id, { id: e.id, name: e.name, start: e.start, end: e.end });
  return [...seen.values()];
};

/**
 * What really differs between the sealed sentence (`before`) and the newer one (`after`), as the checker sees them:
 *   link    a link word in the new sentence that the first one did not have
 *   longer  the longest sentence grew by at least LONGER_BY words
 *   error   an error pattern the checker found in the first sentence and does not find in the new one. `earlier` holds the
 *           learner's other texts from before the new one: only when one of them also shows the pattern is it called "again".
 * Returns { items: [{ kind, … }], none, checked }. Each item carries the spans (in `before` or `after`) it is about.
 * Nothing is added up and nothing is graded; a sentence that got worse in some way is simply not reported on.
 */
export function diffSentences(before, after, earlier = []) {
  const a = analyzeResponse(before);
  const b = analyzeResponse(after);
  const items = [];
  const had = new Set(linksIn(a).map((x) => x.word));
  const fresh = linksIn(b).filter((x) => !had.has(x.word));
  if (fresh.length)
    items.push({
      kind: "link",
      words: fresh.map((x) => x.word),
      spans: fresh.map(({ start, end }) => ({ start, end })),
      in: "after",
    });
  const la = longest(a);
  const lb = longest(b);
  if (la && lb && lb.words - la.words >= LONGER_BY)
    items.push({
      kind: "longer",
      from: la.words,
      to: lb.words,
      spans: [{ start: lb.start, end: lb.end }],
      in: "after",
    });
  const now = new Set(errorsIn(b).map((e) => e.id));
  const others = earlier.map((t) => new Set(errorsIn(analyzeResponse(t)).map((e) => e.id)));
  for (const e of errorsIn(a))
    if (!now.has(e.id))
      items.push({
        kind: "error",
        id: e.id,
        name: e.name,
        again: others.some((s) => s.has(e.id)),
        spans: [{ start: e.start, end: e.end }],
        in: "before",
      });
  return { items, none: items.length === 0, checked: ["links", "longest", "errors"] };
}

/** Cuts a text into pieces at the spans, so a page can mark them with real elements: [{ text, mark }]. Spans may overlap or run past the text. */
export function segments(text, spans = []) {
  const s = String(text ?? "");
  const cuts = spans
    .map((x) => [Math.max(0, x.start), Math.min(s.length, x.end)])
    .filter(([a, z]) => z > a)
    .sort((p, q) => p[0] - q[0]);
  const out = [];
  let at = 0;
  for (const [from, to] of cuts) {
    if (to <= at) continue;
    const start = Math.max(from, at);
    if (start > at) out.push({ text: s.slice(at, start), mark: false });
    const last = out.at(-1);
    if (last?.mark) last.text += s.slice(start, to);
    else out.push({ text: s.slice(start, to), mark: true });
    at = to;
  }
  if (at < s.length) out.push({ text: s.slice(at), mark: false });
  return out;
}

// ── one season: what the capsule page shows ──────────────────────────────────
/**
 * The state of one season's opening: { state, pair?, diff? }.
 *   "sealed"   no capsule yet for this band
 *   "later"    the season has not ended
 *   "waiting"  the season ended but no sentence written alone since the sealing: the capsule stays sealed and does not expire
 *   "open"     the pair, kept from the first time it opened so it never changes under the learner
 * options = { off, modeOf(id) -> "write" | ..., earlier: [texts] or (pair) => [texts] }. Pure: the dates come in as arguments.
 */
export function seasonView(
  capsule,
  band,
  season,
  progress,
  today,
  { off = [], modeOf = () => "", earlier = [] } = {},
) {
  const c = capsuleOf(capsule, band);
  if (!c) return { state: "sealed" };
  const others = (pair) => (typeof earlier === "function" ? earlier(pair) : earlier);
  const open = (pair, extra) => ({
    state: "open",
    ...extra,
    pair,
    diff: diffSentences(pair.first, pair.mine, others(pair)),
  });
  const kept = c.opened[season];
  if (kept) return open({ first: c.text, sealedAt: c.t, mine: kept.line, id: kept.id, t: kept.t });
  if (!seasonEnded(season, progress, today, off)) return { state: "later" };
  const mine = newestAlone(progress, season, c.t, modeOf);
  return mine
    ? open({ first: c.text, sealedAt: c.t, mine: mine.line, id: mine.id, t: mine.t }, { fresh: true })
    : { state: "waiting" };
}
/** Keeps what a season's opening showed. Returns true when something was written. */
export function keepOpening(capsule, band, season, view, now = new Date()) {
  const c = capsuleOf(capsule, band);
  if (!c || !view.fresh || c.opened[season]) return false;
  c.opened[season] = {
    id: view.pair.id,
    line: view.pair.mine,
    t: view.pair.t,
    at: now.toISOString(),
  };
  return true;
}
