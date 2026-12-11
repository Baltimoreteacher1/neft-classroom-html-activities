// Search shared by /search/ and Quick Find (one implementation). A separate module, not lib.js, so a visitor whose
// service worker still holds an older lib.js never gets a module that lacks these exports.
//
// A query becomes TERMS. Every term must match (AND); a term matches when any of its forms is found (OR): the typed
// word, its singular, and every other form of the same concept in search-aliases.json (EN and ES), so "hablar" finds
// "Speaking practice" and "newcomers" finds "Newcomer resource packs". Matching ignores accents and case and starts
// at a word boundary, so "ratio" no longer matches "rational".

export const normText = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[–—]/g, "-");

const plain = (s) =>
  normText(s)
    .replace(/[^a-z0-9-]+/g, " ")
    .trim();
const wordsOf = (s) => plain(s).replace(/-+/g, " ").split(" ").filter(Boolean);

/** Singular form of a plural English or Spanish word ("fractions", "cognados", "reclasificaciones"); else the word. */
export function singular(w) {
  if (w.length < 5) return w;
  if (w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (/(ones|ores|ases|ses|ches|shes|xes)$/.test(w)) return w.slice(0, -2);
  return w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
}

/** Load the index and the concept file together (both are small, same-origin and cached by the service worker). */
export async function loadSearchData() {
  const [index, aliases] = await Promise.all([
    fetch("/lp/assets/search-index.json").then((r) => r.json()),
    fetch("/lp/assets/search-aliases.json")
      .then((r) => r.json())
      .catch(() => null),
  ]);
  return { index, aliases: compileAliases(aliases) };
}

/** form -> Map(other form -> is it the concept's first English form, the name searchers expect), built once per page. */
export function compileAliases(raw) {
  const forms = new Map();
  const maxWords = { n: 1 };
  for (const c of raw?.concepts || []) {
    const all = [...new Set([...(c.en || []), ...(c.es || [])].map(plain).filter(Boolean))];
    const canon = plain(c.en?.[0] || "");
    for (const f of all) {
      for (const key of new Set([f, f.split(" ").map(singular).join(" ")])) {
        if (!forms.has(key)) forms.set(key, new Map());
        for (const g of all) if (g !== key) forms.get(key).set(g, g === canon);
      }
      maxWords.n = Math.max(maxWords.n, f.split(" ").length);
    }
  }
  return {
    forms,
    maxWords: maxWords.n,
    stop: new Set([...(raw?.stop?.en || []), ...(raw?.stop?.es || [])].map(plain)),
    suggestions: raw?.suggestions || { en: [], es: [] },
  };
}

const gradeToken = (x) => x.replace(/^grades?$/, "").replace(/^(\d)-(\d)$/, "grades-$1-$2");

/** A query -> terms: [{ forms: [{ w, direct }] }]. "grades 6-8" and "6-8" both become the "grades-6-8" cluster key. */
export function parseQuery(q, aliases = null) {
  const raw = plain(q)
    .split(" ")
    .map(gradeToken)
    .filter((x) => x && (x.length > 1 || aliases?.forms.has(x)));
  const terms = [];
  const stop = aliases?.stop || new Set();
  for (let i = 0; i < raw.length;) {
    let hit = null;
    for (let n = Math.min(aliases?.maxWords || 1, raw.length - i); n >= 1 && !hit; n--) {
      const phrase = raw.slice(i, i + n).join(" ");
      const key = aliases?.forms.has(phrase)
        ? phrase
        : n === 1
          ? singular(phrase)
          : raw
              .slice(i, i + n)
              .map(singular)
              .join(" ");
      if (aliases?.forms.has(key)) hit = { n, phrase, key };
    }
    const len = hit?.n || 1;
    const word = hit?.phrase || raw[i];
    const forms = [{ w: word, direct: true }];
    if (singular(word) !== word) forms.push({ w: singular(word), direct: true });
    if (hit) for (const [f, canon] of aliases.forms.get(hit.key)) forms.push({ w: f, direct: canon });
    terms.push({ forms, stop: !hit && stop.has(word) });
    i += len;
  }
  const kept = terms.filter((t) => !t.stop);
  return kept.length ? kept : terms;
}

const cache = new WeakMap();
function haystack(entry, kindLabel) {
  let h = cache.get(entry);
  if (!h) {
    const title = ` ${wordsOf(entry.t).join(" ")} `;
    // kw is curated per page in search-aliases.json, so a hit there counts like a title hit.
    const kw = ` ${wordsOf(entry.kw).join(" ")} `;
    const rest = [entry.d, entry.x, entry.dom, entry.a, entry.klu, kindLabel].map(wordsOf).flat().join(" ");
    h = { top: `${title}${kw}`, all: `${title}${kw}${rest} ${plain(entry.g || "")} ` };
    cache.set(entry, h);
  }
  return h;
}

/** 0 = no match. Every term must match; the typed word beats a synonym, a title or curated hit beats any other field. */
export function searchScore(entry, terms, kindLabel = "") {
  const h = haystack(entry, kindLabel);
  let s = 0;
  for (const term of terms) {
    let best = 0;
    for (const { w, direct } of term.forms) {
      const needle = ` ${w}`;
      if (!h.all.includes(needle)) continue;
      best = Math.max(best, (h.top.includes(needle) ? 3 : 1) * (direct ? 2 : 1));
    }
    if (!best) return 0;
    s += best;
  }
  return s || 1;
}

/** Terms that match something on their own: the way out of "no results" for a long query. */
export function matchingTerms(index, terms, kindOf = () => "") {
  return terms.length < 2
    ? []
    : terms
        .filter((t) => index.some((e) => searchScore(e, [t], kindOf(e)) > 0))
        .map((t) => t.forms[0].w);
}
