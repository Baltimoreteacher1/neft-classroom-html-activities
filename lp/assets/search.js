// Client-side search over lp/assets/search-index.json (built with the site). Filters: type, grades, skill, content
// area, proficiency level and Key Language Use. The query lives in the URL (?q=) so results can be shared.
// Matching, synonyms and Spanish are in search-core.js; the words come from search-aliases.json.
import { $, escapeHtml, tr, uiLang } from "./lib.js";
import { loadSearchData, matchingTerms, parseQuery, searchScore } from "./search-core.js";

const form = $("[data-search-form]");
const q = $("#q");
const results = $("[data-search-results]");
const count = $("[data-search-count]");
const empty = $("[data-search-empty]");
const narrow = $("[data-search-narrow]");
const suggest = $("[data-search-suggest]");
const F = { kind: $("#f-kind"), g: $("#f-cluster"), dom: $("#f-domain"), a: $("#f-area"), pl: $("#f-level"), klu: $("#f-klu") };
const KIND = { practice: "Practice", tool: "Teacher tool", content: "Content + Language", guide: "ACCESS Guide", lab: "Practice Lab" };
let index = [];
let aliases = null;
let announce;

const link = (text) => `<li><a href="?q=${encodeURIComponent(text)}" data-q="${escapeHtml(text)}">${escapeHtml(text)}</a></li>`;
const matchesFilters = (e) =>
  (!F.kind.value || e.k === F.kind.value) && (!F.g.value || e.g === F.g.value) && (!F.dom.value || e.dom === F.dom.value) &&
  (!F.a.value || e.a === F.a.value) && (!F.pl.value || (e.pl || []).includes(F.pl.value)) && (!F.klu.value || e.klu === F.klu.value);

function render() {
  const terms = parseQuery(q.value, aliases);
  const hits = index
    .map((e) => ({ e, s: searchScore(e, terms, KIND[e.k]) }))
    .filter(({ e, s }) => s > 0 && matchesFilters(e))
    .sort((a, b) => b.s - a.s)
    .slice(0, 60);
  const any = q.value.trim() || Object.values(F).some((s) => s.value);
  const none = any && !hits.length;
  results.innerHTML = hits
    .map(({ e }) => `<li><a href="${e.u}">${escapeHtml(e.t)}</a> <span class="chip">${KIND[e.k]}</span><p class="muted">${escapeHtml(e.d)}</p></li>`)
    .join("");
  const words = none ? matchingTerms(index.filter(matchesFilters), terms, (e) => KIND[e.k]) : [];
  narrow.hidden = !words.length;
  narrow.innerHTML = words.length ? `${escapeHtml(tr("search.narrow", "These words match on their own:"))} ${words.map((w) => `<a href="?q=${encodeURIComponent(w)}" data-q="${escapeHtml(w)}">${escapeHtml(w)}</a>`).join(", ")}` : "";
  suggest.innerHTML = (aliases?.suggestions[uiLang() === "es" ? "es" : "en"] || []).map(link).join("");
  empty.hidden = !(none || !any);
  $("h2", empty).textContent = none ? tr("search.emptyTitle", "No matches yet") : tr("search.try", "Try searching for");
  $("[data-i18n=\"search.emptyHelp\"]", empty).hidden = !none;
  // The count is announced after typing pauses, so a screen reader does not read it on every keystroke.
  const text = !any ? "" : none ? tr("search.zero", "0 results. Suggestions are below.") : `${hits.length} ${tr("search.results", "results")}`;
  clearTimeout(announce);
  announce = setTimeout(() => (count.textContent = text), 400);
  const params = new URLSearchParams();
  if (q.value.trim()) params.set("q", q.value.trim());
  history.replaceState(null, "", params.toString() ? `?${params}` : location.pathname);
}
form.addEventListener("submit", (e) => e.preventDefault());
form.addEventListener("input", render);
form.addEventListener("change", render);
// A suggestion fills the box, searches and keeps focus in the box, so the next keystroke edits it.
empty.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-q]");
  if (!a) return;
  e.preventDefault();
  q.value = a.dataset.q;
  render();
  q.focus();
});
(async () => {
  try {
    ({ index, aliases } = await loadSearchData());
  } catch {
    count.textContent = tr("search.unavailable", "Search is not available right now.");
    return;
  }
  q.value = new URLSearchParams(location.search).get("q") || "";
  render();
  q.focus();
})();
