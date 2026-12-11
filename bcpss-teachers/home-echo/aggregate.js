// Home Echo teacher panel: the pure part. Parses pasted or scanned codes, dedupes them by their canonical code,
// keeps the on-device record shape (localStorage `lp.homeEcho.v1`) and turns it into counts and next steps.
// No DOM, no storage, no network: home-echo.js does those. Imported by the page and by
// tools/teachback-echo-store.test.mjs. Decoding is the shared codec's job (lp/assets/teachback/codec.js).
import {
  decodeEcho,
  ECHO_FIELDS,
  ECHO_LANGS,
  GRADE_BANDS,
  isoWeek,
  REFLECTIONS,
} from "../../lp/assets/teachback/codec.js";

export const STORE_KEY = "lp.homeEcho.v1";
export const STORE_VERSION = 1;
/** The one opt-in id the panel may report under (shared/signals/vocab.js OPT_IN_IDS). */
export const OPT_IN_ID = "lp:home-echo";
/** Under this many Echoes the panel says there is no pattern yet. */
export const PATTERN_MIN = 5;
/** The existing warm-up tool on thelanguagepage.com. */
export const WARM_UPS_HREF = "/tools/warm-ups/";

/** Extra fields the teacher's device keeps beside the decoded Echo fields. */
const LOCAL_FIELDS = ["addedWeek", "reported"];

export const REASON_TEXT = Object.freeze({
  empty: "Nothing to read here.",
  version: "This code comes from a newer version of Home Echo. Ask the family for the paper code.",
  format: "This does not look like a Home Echo code. Codes start with E1 and have six parts.",
  checksum: "One character looks miscopied. Check the code against the paper and try again.",
});

export const LANG_LABELS = Object.freeze({
  en: "English",
  es: "Spanish",
  both: "English and Spanish",
  other: "Another home language",
});

export const REFLECTION_LABELS = Object.freeze({
  taught: "My child taught me",
  cognate: "We found a cognate",
  "home-language": "We talked about the idea in our home language",
  "more-help": "We need more help",
});

export const emptyStore = () => ({ v: STORE_VERSION, echoes: {} });

/** Keep only well-formed records: the code must still decode and the stored fields must match it. */
export function parseStore(raw) {
  let data;
  try {
    data = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return emptyStore();
  }
  const out = emptyStore();
  if (!data || data.v !== STORE_VERSION || typeof data.echoes !== "object" || !data.echoes)
    return out;
  for (const [code, rec] of Object.entries(data.echoes)) {
    const d = decodeEcho(code);
    if (!d.ok || d.code !== code || !rec || typeof rec !== "object") continue;
    out.echoes[code] = {
      ...d.echo,
      addedWeek: /^\d{4}$/.test(rec.addedWeek) ? rec.addedWeek : d.echo.week,
      reported: rec.reported === true,
    };
  }
  return out;
}

/** The exact record written to storage: decoded Echo fields plus addedWeek and reported, nothing else. */
export function serializeStore(store) {
  const echoes = {};
  for (const [code, rec] of Object.entries(store.echoes)) {
    const row = {};
    for (const f of [...ECHO_FIELDS, ...LOCAL_FIELDS]) row[f] = rec[f];
    echoes[code] = row;
  }
  return JSON.stringify({ v: STORE_VERSION, echoes });
}

/**
 * Split pasted text into candidate codes. Newlines, commas and semicolons always separate. Inside one line, the
 * whole line is tried first (a code copied by hand with spaces between its parts), then each space-separated piece.
 */
export function splitInput(text) {
  const items = [];
  for (const line of String(text ?? "").split(/[\n\r,;]+/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const pieces = trimmed.split(/\s+/);
    if (pieces.length === 1 || decodeEcho(trimmed).ok) {
      items.push(trimmed);
      continue;
    }
    if (pieces.some((p) => decodeEcho(p).ok)) items.push(...pieces);
    else items.push(trimmed);
  }
  return items;
}

/**
 * Add every code in `text` to a copy of `store`. Never throws.
 * Each result: { input, status: "added" | "duplicate" | "invalid", code?, reason?, message? }.
 */
export function ingest(store, text, { week = isoWeek() } = {}) {
  const next = { v: STORE_VERSION, echoes: { ...store.echoes } };
  const results = [];
  for (const input of splitInput(text)) {
    const d = decodeEcho(input);
    if (!d.ok) {
      results.push({ input, status: "invalid", reason: d.reason, message: REASON_TEXT[d.reason] });
      continue;
    }
    if (next.echoes[d.code]) {
      results.push({ input, status: "duplicate", code: d.code, message: "Already counted." });
      continue;
    }
    next.echoes[d.code] = { ...d.echo, addedWeek: week, reported: false };
    results.push({ input, status: "added", code: d.code, message: "Counted." });
  }
  return { store: next, results };
}

/** Catalog title of an activity key, or the key itself when the catalog does not know it yet. */
export function titleOf(catalog, key) {
  const t = catalog?.entries?.[key]?.title;
  return (t && (typeof t === "string" ? t : t.en)) || key;
}

const tally = (keys) => Object.fromEntries(keys.map((k) => [k, 0]));

/** Counts for the panel and the Impact Brief. Everything is a count of distinct codes. */
export function summarize(store, { week = isoWeek(), catalog = null } = {}) {
  const all = Object.values(store.echoes);
  const langs = tally(Object.values(ECHO_LANGS));
  const reflections = tally(Object.values(REFLECTIONS));
  // Youngest band first (the object's own order puts numeric keys ahead of "K").
  const bands = Object.values(GRADE_BANDS).filter(Boolean);
  const grades = tally([...bands.filter((b) => b.startsWith("K")), ...bands.filter((b) => !b.startsWith("K")), "not given"]);
  const byKey = new Map();
  let completed = 0;
  for (const e of all) {
    langs[e.lang] += 1;
    reflections[e.reflection] += 1;
    grades[e.grade ?? "not given"] += 1;
    if (e.completed) completed += 1;
    const row = byKey.get(e.key) || {
      key: e.key,
      title: titleOf(catalog, e.key),
      count: 0,
      moreHelp: 0,
    };
    row.count += 1;
    if (e.reflection === "more-help") row.moreHelp += 1;
    byKey.set(e.key, row);
  }
  const activities = [...byKey.values()].sort(
    (a, b) => b.count - a.count || a.title.localeCompare(b.title),
  );
  return {
    week,
    total: all.length,
    // "This week" is the week the teacher entered the code, not the week printed on the postcard.
    thisWeek: all.filter((e) => e.addedWeek === week).length,
    completed,
    langs,
    reflections,
    grades,
    activities,
  };
}

/** Whole-number percent, or 0 when there is nothing to divide. */
export const percent = (n, total) => (total > 0 ? Math.round((n / total) * 100) : 0);

/**
 * Deterministic suggestions from the counts. Each: { id, text, href?, linkText?, words? }.
 * - at least one "more-help" -> a warm-up for the activity families asked about most
 * - at least PATTERN_MIN Echoes and a third or more talked in the home language -> invite home-language talk
 * - fewer than PATTERN_MIN Echoes -> no pattern yet
 */
export function nextSteps(summary, catalog = null) {
  const steps = [];
  const help = summary.reflections["more-help"];
  if (help > 0) {
    const top = [...summary.activities].sort(
      (a, b) => b.moreHelp - a.moreHelp || b.count - a.count || a.title.localeCompare(b.title),
    )[0];
    const words = (catalog?.entries?.[top.key]?.words || [])
      .slice(0, 4)
      .map((w) => w.en)
      .filter(Boolean);
    steps.push({
      id: "more-help",
      text: `${help} ${help === 1 ? "family" : "families"} asked for more help. Try a warm-up on “${top.title}”:`,
      href: WARM_UPS_HREF,
      linkText: "Open the Warm-Up Generator",
      words,
    });
  }
  const home = summary.reflections["home-language"];
  if (summary.total >= PATTERN_MIN && home * 3 >= summary.total) {
    steps.push({
      id: "home-language",
      text: `${home} of ${summary.total} families talked about the idea in their home language. Invite students to share a home-language word or explanation in class.`,
    });
  }
  if (summary.total < PATTERN_MIN) {
    steps.push({
      id: "few",
      text: `Not enough Echoes yet to see a pattern (${summary.total} so far; patterns start at ${PATTERN_MIN}).`,
    });
  }
  return steps;
}

/** Codes entered in the current ISO week that have not been added to the opt-in total yet, oldest first, capped. */
export function unreportedThisWeek(store, { week = isoWeek(), cap = Infinity } = {}) {
  return Object.entries(store.echoes)
    .filter(([, e]) => e.addedWeek === week && !e.reported)
    .map(([code]) => code)
    .sort()
    .slice(0, cap);
}

export function markReported(store, codes) {
  const next = { v: STORE_VERSION, echoes: { ...store.echoes } };
  for (const code of codes)
    if (next.echoes[code]) next.echoes[code] = { ...next.echoes[code], reported: true };
  return next;
}
