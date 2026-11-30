// Misconception Radar: named patterns across one family's session, computed on the device.
//
// Pure functions only (no DOM, no storage, no network) so the same code runs in the page, in the build
// gate and in the tests. A "pick" is one wrong choice a student made: { item, tag, t }. Nothing here knows
// a student's name; the page keeps the log in localStorage on this device and never sends it anywhere.
//
// Naming a pattern needs evidence, not a single slip: the SAME named misconception on two different
// problems. One pick is only "a hint of"; it is shown as a feedback line, never as a pattern, and never
// as a label on the child. Wording stays asset-based: "may have", the thinking behind the answer, never
// "wrong" or "bad at".

export const PATTERN_MIN_ITEMS = 2;
export const MINI_PRACTICE_COUNT = 3;

/** Normalised key for a problem stem, so a log entry survives a re-render and matches the sidecar. */
export function itemKey(stem) {
  return String(stem ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * Merge the radar-only patterns with the taxonomy. A radar id that is also a taxonomy key takes its label and
 * student text from the taxonomy (one source of truth for those 46); the radar file adds the rest.
 */
export function buildRegistry(radar, taxonomy) {
  const out = {};
  for (const [id, entry] of Object.entries(taxonomy || {})) {
    out[id] = {
      id,
      family: familyOf(id),
      insightTag: id,
      label: entry.label,
      labelEs: entry.labelEs,
      kind: entry.student,
      kindEs: entry.studentEs,
      ask: entry.watchFor,
      askEs: null,
      source: "taxonomy",
    };
  }
  for (const [id, entry] of Object.entries(radar?.patterns || {})) {
    if (out[id]) throw new Error(`radar pattern ${id} duplicates a taxonomy key`);
    out[id] = { id, ...entry, source: "radar" };
  }
  return out;
}

function familyOf(id) {
  const head = id.split("-")[0];
  return (
    {
      algebra: "expressions",
      equation: "equations",
      op: "operations",
      order: "operations",
      property: "operations",
      ratio: "ratios",
      rate: "ratios",
      fraction: "fractions",
      decimal: "decimals",
      division: "decimals",
      percent: "percent",
      compare: "integers",
      sign: "integers",
      coord: "coordinates",
      factors: "number-theory",
      factorization: "number-theory",
      exponent: "exponents",
      geom: "geometry",
      measure: "geometry",
      inequality: "inequalities",
      stat: "statistics",
      pattern: "patterns",
    }[head] || head
  );
}

/**
 * Record a wrong pick. Returns a new log; a repeat of the same item+tag is kept once.
 * `log` = { picks: [{item, tag, t}], fixed: [item], practiced: { [tag]: t } }
 */
export function recordPick(log, { item, tag, t }) {
  const next = normalise(log);
  if (!item || !tag) return next;
  if (!next.picks.some((p) => p.item === item && p.tag === tag))
    next.picks = [...next.picks, { item, tag, t: t ?? 0 }].slice(-60);
  return next;
}

/** A later correct answer on an item means the family worked it out: it stops counting toward a pattern. */
export function recordFixed(log, item) {
  const next = normalise(log);
  if (item && !next.fixed.includes(item)) next.fixed = [...next.fixed, item].slice(-120);
  return next;
}

export function recordPracticed(log, tag, t) {
  const next = normalise(log);
  next.practiced = { ...next.practiced, [tag]: t ?? 0 };
  return next;
}

export function normalise(log) {
  return {
    picks: Array.isArray(log?.picks) ? [...log.picks] : [],
    fixed: Array.isArray(log?.fixed) ? [...log.fixed] : [],
    practiced: { ...(log?.practiced || {}) },
  };
}

/**
 * Named patterns in a session, strongest first.
 * A pattern is one tag on at least `minItems` DIFFERENT problems that the family has not since fixed.
 * `hints` are single, unrepeated picks (shown as feedback only; never labelled as a pattern).
 */
export function detectPatterns(log, registry, { minItems = PATTERN_MIN_ITEMS } = {}) {
  const { picks, fixed, practiced } = normalise(log);
  const open = picks.filter((p) => !fixed.includes(p.item));
  const byTag = new Map();
  for (const p of open) {
    const row = byTag.get(p.tag) || { items: new Set(), last: 0 };
    row.items.add(p.item);
    row.last = Math.max(row.last, p.t || 0);
    byTag.set(p.tag, row);
  }
  const rows = [...byTag.entries()].map(([tag, row]) => ({
    tag,
    count: row.items.size,
    items: [...row.items],
    last: row.last,
    entry: registry[tag] || null,
    practiced: Boolean(practiced[tag]),
  }));
  const known = rows.filter((r) => r.entry);
  const sort = (a, b) => b.count - a.count || b.last - a.last || a.tag.localeCompare(b.tag);
  return {
    patterns: known.filter((r) => r.count >= minItems).sort(sort),
    hints: known.filter((r) => r.count < minItems).sort(sort),
  };
}

/**
 * What the Parent Coach (#4) reads. It names what the child's choice suggests and gives one question to
 * ask. It never carries a correct answer: the registry holds none.
 */
export function coachSnapshot(log, registry, lang = "en") {
  const { picks } = normalise(log);
  const { patterns, hints } = detectPatterns(log, registry);
  const es = lang === "es";
  const line = (tag) => {
    const e = registry[tag];
    if (!e) return null;
    return {
      tag,
      label: es ? e.labelEs || e.label : e.label,
      kind: es ? e.kindEs || e.kind : e.kind,
      ask: es ? e.askEs || e.ask : e.ask,
    };
  };
  const last = picks.length ? picks[picks.length - 1] : null;
  return {
    last: last ? { item: last.item, ...line(last.tag) } : null,
    patterns: patterns.map((p) => ({ count: p.count, practiced: p.practiced, ...line(p.tag) })),
    hints: hints.map((p) => ({ count: p.count, ...line(p.tag) })),
  };
}
