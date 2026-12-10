// TWR for one unit: picks the TWR writing sets that best fit a classroom unit, one per stage (build sentences ->
// join ideas -> write paragraphs), from the generated index twr-sets.json (tools/build-twr-unit-index.mjs).
// Pure functions plus one lazy fetch; units.js renders the result. A set fits when it is about the same subject area
// and shares topic words with the unit's title, question, summary and key words.

/** Classroom grade -> TWR content band (same mapping as the lab's picker bands, src/bands.js). */
export function twrContentBand(grade) {
  const g = String(grade ?? "");
  if (g === "K" || g === "1") return g;
  if (g === "2" || g === "3") return "2-3";
  if (g === "4" || g === "5") return "3-5";
  return "6-8";
}

/** Classroom grade -> the lab's picker band (?grades=). */
export function twrPickerBand(grade) {
  const g = String(grade ?? "");
  if (g === "K" || g === "1") return g;
  if (g === "2" || g === "3") return "2-3";
  if (g === "4" || g === "5") return "4-5";
  return "6-8";
}

const AREA_OF = {
  ELA: "Literature",
  Math: "Math",
  Science: "Science",
  "Social Studies": "Social Studies",
};
const STAGE_ORDER = ["sentences", "join", "paragraphs"];
/** Same subject beats any topic overlap: a Science unit gets Science sets first. */
const AREA_WEIGHT = 30;
/** Topic words a set must share before the page calls it "about this unit". */
const MIN_OVERLAP = 2;

/** Lower-case word stems long enough to carry topic meaning. */
export function unitTopicWords(detail) {
  const unit = detail?.unit || {};
  const vocab = Array.isArray(detail?.studio?.vocab) ? detail.studio.vocab.map((v) => v?.term) : [];
  const text = [unit.unit_title, unit.essential_question, unit.unit_summary, ...vocab]
    .filter(Boolean)
    .join(" ");
  const out = new Set();
  for (const w of text.toLowerCase().split(/[^a-z'-]+/)) {
    const clean = w.replace(/^['-]+|['-]+$/g, "");
    if (clean.length > 3) out.add(stem(clean));
  }
  return out;
}

function stem(w) {
  return w.replace(/(ings|ing|ers|er|ies|es|s|ed)$/, "").slice(0, 7);
}

/** Score one set against the unit's topic words and subject. */
export function scoreSet(set, topic, subject) {
  let overlap = 0;
  for (const w of set.words || []) if (topic.has(stem(w))) overlap++;
  const area = AREA_OF[subject];
  return overlap * 3 + (area && set.area === area ? AREA_WEIGHT : 0);
}

/** The deep link that opens one TWR set for a grade, with the teacher bar on. */
export function twrSetUrl(set, grade, subject) {
  const q = new URLSearchParams({ grades: twrPickerBand(grade) });
  if (AREA_OF[subject]) q.set("subject", subject);
  q.set("from", "teacher");
  return `/access-practice-lab/twr/${encodeURIComponent(set.slug)}/${encodeURIComponent(set.id)}?${q}`;
}

/**
 * Up to one set per stage, in learning order, each the best fit for the unit. `matched` is true when the set shares
 * topic words with the unit (not just the subject), so the view can say "about this unit" honestly.
 */
export function pickUnitSets(index, detail, { grade, subject } = {}) {
  const band = twrContentBand(grade ?? detail?.unit?.grade);
  const sets = index?.bands?.[band] || [];
  const topic = unitTopicWords(detail);
  const picks = [];
  for (const stage of STAGE_ORDER) {
    let best = null;
    let bestScore = -1;
    for (const set of sets) {
      if (set.stage !== stage) continue;
      const s = scoreSet(set, topic, subject);
      if (s > bestScore) {
        best = set;
        bestScore = s;
      }
    }
    if (best) {
      const area = AREA_OF[subject];
      const matched = (bestScore - (area && best.area === area ? AREA_WEIGHT : 0)) / 3 >= MIN_OVERLAP;
      picks.push({ ...best, matched, url: twrSetUrl(best, grade ?? detail?.unit?.grade, subject) });
    }
  }
  return picks;
}

let indexPromise = null;
/** The generated set index, fetched once per page. Resolves to null when it cannot load. */
export function loadTwrIndex(fetcher = (...a) => fetch(...a)) {
  indexPromise ||= Promise.resolve(fetcher(new URL("./twr-sets.json", import.meta.url).href))
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  return indexPromise;
}
