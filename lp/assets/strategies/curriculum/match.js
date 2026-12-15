// Which catalog activity fits a lesson. Grade is a limit; everything else is a score with its reasons. A title that
// merely looks similar is not alignment, so the result always says what matched and what is not known.
import { clean } from "./limits.js";
import { gradeNumber, lessonKey, subjectId, value, words } from "./facts.js";

const STOP = new Set(
  `a an and are as at be by can do does each find for from grade has have how i in into is it its lesson make of on one
  or our part problem problems show solve students student that the their them they this three to two unit use used uses
  using what when where which who why will with write word words work you your day days week describe explain compare
  develop model identify discuss different practice activity text tell read about per retell draw label respond step form mean language move evidence argue claim change affect
  note help happen need character word tell give show work kind way new un una el la los las de del en para
  con que como y o se su por time amount number numbers`.split(/\s+/),
);
const stem = (w) =>
  w.length > 4 ? w.replace(/ies$/, "y").replace(/(ss|us|is)$/, "$1~").replace(/s$/, "").replace("~", "") : w;
/** The meaningful words of a text, in one comparable form. */
export const tokens = (s) =>
  new Set(
    (clean(s).toLowerCase().match(/[\p{L}]{3,}/gu) || [])
      .filter((w) => !STOP.has(w))
      .map(stem)
      .filter((w) => !STOP.has(w)),
  );

const rowTokens = new WeakMap();
function wordsOf(row) {
  if (!rowTokens.has(row))
    rowTokens.set(row, tokens([row.t, Array.isArray(row.kw) ? row.kw.join(" ") : row.kw].join(" ")));
  return rowTokens.get(row);
}

/** How rare each word is in the catalog: a word on every page says little about a lesson. */
export function makeMatcher(catalog) {
  const df = new Map();
  for (const row of catalog) for (const w of wordsOf(row)) df.set(w, (df.get(w) || 0) + 1);
  const weight = (w) => Math.log((catalog.length + 2) / ((df.get(w) || 0) + 1));

  /** Ranked [{row, score, topic, why: {words, subject, domain, klu}, unknown: []}] for one lesson. */
  return function rank(lesson, { limit = 5, klu = lesson.map?.klu, domain = lesson.map?.domain } = {}) {
    const grade = gradeNumber(value(lesson, "grade"));
    if (grade == null) return [];
    const subject = subjectId(value(lesson, "subject"));
    const named = tokens([value(lesson, "title"), words(lesson).join(" ")].join(" "));
    const all = new Set([...named, ...tokens(value(lesson, "objective"))]);
    const name = lessonKey(value(lesson, "title"));
    const out = [];
    for (const row of catalog) {
      if (!row.g || grade < row.g[0] || grade > row.g[1]) continue;
      if (row.subj && subject && row.subj !== subject) continue;
      const shared = [...wordsOf(row)].filter((w) => all.has(w));
      const why = {
        words: shared,
        subject: Boolean(subject && row.subj === subject),
        domain: Boolean(domain && row.dom?.includes(domain)),
        klu: Boolean(klu && row.klu === klu),
      };
      // The topic counts as shared with two words, or one that the lesson's own title or word list names.
      const topic = shared.length >= 2 || shared.some((w) => named.has(w));
      const score =
        shared.reduce((n, w) => n + weight(w) * (named.has(w) ? 1.5 : 1), 0) +
        (name.length > 5 && topic && clean(row.t).toLowerCase().includes(name) ? 5 : 0) +
        (why.subject ? 1 : 0) +
        (why.domain ? 1 : 0) +
        (why.klu ? 1 : 0);
      const unknown = [
        !row.subj && "subject",
        !row.dom?.length && "domain",
        !row.klu && "klu",
        !row.pl && "level",
        row.rev !== "reviewed" && "review",
      ].filter(Boolean);
      out.push({ row, score: Math.round(score * 100) / 100, topic, why, unknown });
    }
    return out
      .sort((a, b) => b.topic - a.topic || b.score - a.score || a.row.id.localeCompare(b.row.id))
      .slice(0, limit);
  };
}

/** Catalog search for "replace": every typed word must be in the title or key words. Grade still limits the list. */
export function searchCatalog(catalog, query, { grade = null, limit = 12 } = {}) {
  const need = clean(query).toLowerCase().split(" ").filter(Boolean);
  if (!need.length) return [];
  return catalog
    .filter((r) => grade == null || !r.g || (grade >= r.g[0] && grade <= r.g[1]))
    .filter((r) => {
      const hay = `${r.t} ${r.es || ""} ${[].concat(r.kw || []).join(" ")}`.toLowerCase();
      return need.every((w) => hay.includes(w));
    })
    .slice(0, limit);
}
