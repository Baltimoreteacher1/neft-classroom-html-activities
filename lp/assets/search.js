// Client-side search over lp/assets/search-index.json (built with the site). Filters: type, grades, skill, content
// area, proficiency level and Key Language Use. The words and every filter live in the URL, so a search can be shared
// and the browser's Back brings it back, also after opening a result.
// Matching, synonyms and Spanish are in search-core.js (words: search-aliases.json); filter rules are in search-filters.js.
import { $, escapeHtml, tr, uiLang } from "./lib.js";
import { loadSearchData, matchingTerms, parseQuery, searchScore } from "./search-core.js";
import { activeFilters, filterMatch, labSearchHref, missingTags, readFilters, relaxations, writeSearch } from "./search-filters.js";

const form = $("[data-search-form]");
const q = $("#q");
const results = $("[data-search-results]");
const count = $("[data-search-count]");
const empty = $("[data-search-empty]");
const narrow = $("[data-search-narrow]");
const suggest = $("[data-search-suggest]");
const relax = $("[data-search-relax]");
const more = $("[data-search-untagged]");
const labLink = $("[data-search-lab]");
const clear = $("[data-search-clear]");
const gradeNote = $("[data-search-grade-note]");
const F = { type: $("#f-kind"), grades: $("#f-cluster"), skill: $("#f-domain"), area: $("#f-area"), level: $("#f-level"), use: $("#f-klu") };
const KIND = { practice: "Practice", tool: "Teacher tool", content: "Content + Language", guide: "ACCESS Guide", lab: "Practice Lab" };
const SHOW = 60;
const SHOW_UNTAGGED = 20;
let index = [];
let aliases = null;
let announce;

const link = (text) => `<li><a href="?q=${encodeURIComponent(text)}" data-q="${escapeHtml(text)}">${escapeHtml(text)}</a></li>`;
const values = () => Object.fromEntries(Object.entries(F).map(([id, el]) => [id, el.value]));
const nameOf = (id) => document.querySelector(`label[for="${F[id].id}"]`).textContent;
const chosen = (id) => F[id].selectedOptions[0].textContent;
const kind = (e) => tr(`search.k.${e.k}`, KIND[e.k]);
// Titles and descriptions are the pages' own English; marked so a Spanish page keeps an English voice for them.
const row = (e, tag = "") =>
  `<li><a href="${e.u}" lang="en">${escapeHtml(e.t)}</a> <span class="chip">${escapeHtml(kind(e))}</span>${tag}<p class="muted" lang="en">${escapeHtml(e.d)}</p></li>`;

function render() {
  const terms = parseQuery(q.value, aliases);
  const filters = values();
  const found = index
    .map((e) => ({ e, s: searchScore(e, terms, KIND[e.k]) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.e);
  const on = activeFilters(filters);
  const any = Boolean(q.value.trim() || on.length);
  const hits = any ? found.filter((e) => filterMatch(e, filters) === "yes") : [];
  const untagged = any ? found.filter((e) => filterMatch(e, filters) === "untagged") : [];
  const none = any && !hits.length;

  results.innerHTML = hits.slice(0, SHOW).map((e) => row(e)).join("");

  // Pages with no tag for a chosen filter are offered apart, with what is missing: never hidden, never guessed.
  more.hidden = !untagged.length;
  $("summary", more).textContent = tr("search.untagged", "Not tagged for your filters, but the words match: {n}").replace("{n}", untagged.length);
  $("ul", more).innerHTML = untagged
    .slice(0, SHOW_UNTAGGED)
    .map((e) => row(e, ` <span class="chip amber">${escapeHtml(`${tr("search.notTagged", "Not tagged")}: ${missingTags(e, filters).map(nameOf).join(", ")}`)}</span>`))
    .join("");

  // Nothing left: say which one filter is in the way, and offer to take it off.
  const ways = none ? relaxations(found, filters) : [];
  relax.hidden = !(none && on.length && found.length);
  relax.innerHTML = relax.hidden
    ? ""
    : `<p>${escapeHtml(ways.length ? tr("search.relax", "A filter is hiding results. Take one off:") : tr("search.relaxAll", "No single filter is the cause. Clear them all to see results:"))}</p><ul class="search-suggest">${
        ways.length
          ? ways.map((w) => `<li><button type="button" class="btn secondary" data-relax="${w.id}">${escapeHtml(`${nameOf(w.id)}: ${chosen(w.id)}`)} (${w.count})</button></li>`).join("")
          : `<li><button type="button" class="btn secondary" data-relax="all">${escapeHtml(tr("search.clear", "Clear filters"))} (${found.length})</button></li>`
      }</ul>`;

  const words = none ? matchingTerms(index.filter((e) => filterMatch(e, filters) !== "no"), terms, (e) => KIND[e.k]) : [];
  narrow.hidden = !words.length;
  narrow.innerHTML = words.length ? `${escapeHtml(tr("search.narrow", "These words match on their own:"))} ${words.map((w) => `<a href="?q=${encodeURIComponent(w)}" data-q="${escapeHtml(w)}">${escapeHtml(w)}</a>`).join(", ")}` : "";
  suggest.innerHTML = (aliases?.suggestions[uiLang() === "es" ? "es" : "en"] || []).map(link).join("");
  empty.hidden = !(none || !any);
  $("h2", empty).textContent = none ? tr("search.emptyTitle", "No matches yet") : tr("search.try", "Try searching for");
  $("[data-i18n=\"search.emptyHelp\"]", empty).hidden = !none || !relax.hidden;
  clear.hidden = !on.length;
  gradeNote.hidden = filters.grades !== "grades-4-5";
  labLink.href = labSearchHref({ q: q.value, filters, lang: uiLang() });

  // The count is announced after typing pauses, so a screen reader does not read it on every keystroke.
  const shown = hits.length > SHOW ? tr("search.first", "{n} results. The first {m} are shown.").replace("{n}", hits.length).replace("{m}", SHOW) : `${hits.length} ${hits.length === 1 ? tr("search.result", "result") : tr("search.results", "results")}`;
  const text = !any ? "" : none ? tr("search.zero", "0 results. Suggestions are below.") : shown;
  clearTimeout(announce);
  announce = setTimeout(() => (count.textContent = text), 400);
  const params = writeSearch(new URLSearchParams(location.search), q.value, filters).toString();
  history.replaceState(history.state, "", params ? `?${params}` : location.pathname);
}

/** Take one filter off ("all" for every one), search again and land on the filter that changed. */
function turnOff(id) {
  for (const [key, el] of Object.entries(F)) if (id === "all" || key === id) el.value = "";
  render();
  (F[id] || q).focus();
}
function fromUrl() {
  const params = new URLSearchParams(location.search);
  q.value = params.get("q") || "";
  const allowed = Object.fromEntries(Object.entries(F).map(([id, el]) => [id, [...el.options].map((o) => o.value).filter(Boolean)]));
  for (const [id, value] of Object.entries(readFilters(params, allowed))) F[id].value = value;
}

form.addEventListener("submit", (e) => e.preventDefault());
// "input" covers the box and the menus. Not "change": it fires as the box loses focus, and redrawing the list between a
// press and its release on a result would lose that click.
form.addEventListener("input", render);
clear.addEventListener("click", () => turnOff("all"));
relax.addEventListener("click", (e) => {
  const b = e.target.closest("[data-relax]");
  if (b) turnOff(b.dataset.relax);
});
// A suggestion fills the box, searches and keeps focus in the box, so the next keystroke edits it.
empty.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-q]");
  if (!a) return;
  e.preventDefault();
  q.value = a.dataset.q;
  render();
  q.focus();
});
// Switching the language redraws the words this script writes. A ?lang= in the address follows the switch, or a reload
// or a shared link would bring the old language back.
document.addEventListener("lp:lang", (e) => {
  const params = new URLSearchParams(location.search);
  if (params.has("lang")) {
    params.set("lang", e.detail.lang);
    history.replaceState(history.state, "", `?${params}`);
  }
  if (index.length) render();
});
(async () => {
  try {
    ({ index, aliases } = await loadSearchData());
  } catch {
    count.textContent = tr("search.unavailable", "Search is not available right now.");
    return;
  }
  fromUrl();
  render();
  // Back from a result keeps the reader's place in the list; any other arrival starts in the box.
  if (performance.getEntriesByType("navigation")[0]?.type !== "back_forward") q.focus();
})();
