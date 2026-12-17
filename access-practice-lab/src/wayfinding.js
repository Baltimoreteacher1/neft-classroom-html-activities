// The section bar: one slim strip under the header on every page that belongs to a section, so a learner always sees
// where they are (section › skill) and the places next to it, and can move sideways without going back home.
// It reads src/sitemap.js, the same registry as the navigation and /explore, so every page names the same section
// everywhere. Hidden on the home page, inside focused test mode, inside a guided-experience frame and in the K–3 band
// (which has its own picture-first home).
import { BAND_INFO, isEarlyBand } from "./bands.js";
import { GRADE_PICKS } from "./grade-bands.js";
import { SECTION_BY_ID, SKILLS, locate, siblings } from "./sitemap.js";
import { backLinkHTML } from "./components.js";
import { BASE, html, icon, raw, toHtml } from "./util.js";

const HIDDEN_VIEWS = new Set([
  "home",
  "learning-path",
  "students",
  "session-done",
  "early",
  "test",
  "assess",
  "explore",
  "play",
  "search",
  "activity",
]);

/** Pages that make sense for any grade band: switching grade keeps the learner on the same page. */
const GRADE_NEUTRAL_VIEWS = new Set([
  "home", "explore", "library", "passport", "family", "practice-together", "family-start", "start", "site-guide", "book-studio",
  "access-prep", "twr", "goals", "growth", "class", "privacy", "accessibility", "search", "games", "stories", "vocabulary",
  "flashcards", "puzzles", "grammar", "reader", "learn", "tests", "mentor", "ladder", "path", "scaffold",
]);

/**
 * Where the header grade switch sends the learner. With a current path, the switch preserves the page and its URL
 * state while updating the grade lens. The route-only fallback remains for callers that do not have location state.
 * Pure: no DOM, no storage.
 */
export function gradeSwitchTarget(
  route = {},
  band,
  { canOpen = () => true, currentPathname = "", currentSearch = "", currentHash = "" } = {},
) {
  const view = route.view || "home";
  const hub = (sectionId) => `${BASE}/explore/${sectionId}?grades=${band}`;
  // Keep deep links, activity IDs, selected tabs, filters, and anchors intact; each view renders from ctx.band.
  // A page the new band cannot open (an early band on a grades 3-8 activity) falls through to a hub it can open.
  if (currentPathname && canOpen({ ...route, grades: band })) {
    const params = new URLSearchParams(currentSearch);
    params.set("grades", band);
    if (view === "family-start") {
      const pick = GRADE_PICKS.find((p) => p.content.includes(band))?.id;
      if (pick) params.set("pick", pick);
    }
    return `${currentPathname}?${params}${currentHash}`;
  }
  if (view === "home" || view === "early") return `${BASE}/?grades=${band}`;
  if (view === "family-start") {
    const pick = GRADE_PICKS.find((p) => p.content.includes(band))?.id;
    return `${BASE}/family-start?${pick ? `pick=${pick}&` : ""}grades=${band}`;
  }
  if (view === "learning-path") {
    const source = new URLSearchParams(currentSearch);
    const params = new URLSearchParams();
    for (const key of ["for", "unit", "week", "focus", "support"]) if (source.has(key)) params.set(key, source.get(key));
    params.set("grades", band);
    return `${BASE}/learning-path?${params}`;
  }
  if (view === "search") {
    const source = new URLSearchParams(currentSearch);
    const params = new URLSearchParams();
    for (const key of ["q", "for", "all", "skill", "kind", "format", "time"])
      if (source.has(key)) params.set(key, source.get(key));
    params.set("grades", band);
    return `${BASE}/search?${params}`;
  }
  const hubRoute = { view: "explore", grades: band };
  if (view === "explore" && route.id) return canOpen(hubRoute) ? hub(route.id) : `${BASE}/?grades=${band}`;
  if (GRADE_NEUTRAL_VIEWS.has(view) && !(route.id && view !== "explore") && canOpen({ ...route, grades: band }))
    return `${BASE}/${view === "explore" ? "explore" : view}${route.id ? `/${route.id}` : ""}?grades=${band}`;
  const here = locate(route);
  if (here && canOpen(hubRoute)) return hub(here.section);
  return `${BASE}/?grades=${band}`;
}

/** The header grade switch: one native select, so it works with a keyboard, a screen reader and a phone's picker. */
export function gradeSelectHTML(ctx, I) {
  const bands = ctx.bands || [];
  if (bands.length < 2) return "";
  // The bare home is the grade chooser: nothing is selected until the learner picks.
  const choosing = ctx.route?.view === "home" && !ctx.route?.grades;
  return html`<label class="grade-select"
    ><span class="grade-select-label">${I.T("Grade", "Grado")}</span
    ><select data-grade-select aria-label="${I.S("Change grade", "Cambiar de grado")}">
      ${choosing ? html`<option value="" selected disabled>${I.S("Choose", "Elige")}</option>` : ""}
      ${bands.map(
        (b) => html`<option value="${b}" ${!choosing && b === ctx.band ? raw("selected") : ""}>${BAND_INFO[b]?.short || b}</option>`,
      )}
    </select></label
  >`;
}

export function sectionBarHTML(ctx, I) {
  const route = ctx.route || {};
  if (HIDDEN_VIEWS.has(route.view) || isEarlyBand(ctx.band)) return "";
  const here = locate(route);
  if (!here) return "";
  const section = SECTION_BY_ID[here.section];
  const band = ctx.band;
  const href = (d) =>
    d.href.startsWith("/")
      ? d.href
      : `${BASE}/${d.href}${d.href.includes("?") ? "&" : "?"}grades=${band}`;
  const skill = here.section === "practice" ? SKILLS.find((s) => s.id === here.skill) : null;
  const allHref = `${BASE}/explore/${section.id}?grades=${band}${skill ? `&skill=${skill.id}` : ""}`;
  const items = siblings(here, band);
  return html`<div class="sb-inner">
    ${backLinkHTML(`${BASE}/explore/${section.id}?grades=${band}`, I)}<p class="sb-where">
      <a class="sb-section" href="${BASE}/explore/${section.id}?grades=${band}"
        >${icon(section.icon)}<span>${I.T(...section.title)}</span></a
      >
      ${skill ? html`<span class="sb-sep" aria-hidden="true">›</span><span class="sb-skill">${I.T(...skill.title)}</span>` : ""}
    </p>
    <ul class="sb-links" role="list">
      ${items.map(
        (d) =>
          html`<li>
            <a href="${href(d)}" ${d.id === here.id ? raw('aria-current="page"') : ""}
              >${I.T(...d.title)}</a
            >
          </li>`,
      )}
    </ul>
    <a class="sb-all" href="${allHref}"
      >${I.T("See all", "Ver todo")}<span aria-hidden="true"> →</span></a
    >
  </div>`;
}

// A Back control for pages that draw no breadcrumb trail (most student pages, hubs, doors, lobbies). With history it
// steps back to the page the learner came from (main.js, data-nav-back); a learner who opened the link directly gets Home.


const NO_BACK_VIEWS = new Set(["home", "students", "early", "session-done", "test", "assess", "live-present", "live-join", "city-path"]);
const OWN_BACK = ".crumbs, .acc-crumbs, .am-crumbs, [data-nav-back], [data-hub-back], [data-fl-bar-back], [data-fl-labback]";
const inChrome = () => document.querySelector("#labSectionBar [data-nav-back]");

export function mountBackFallback(root, route, I) {
  root.querySelector(":scope > .back-bar")?.remove();
  if (NO_BACK_VIEWS.has(route.view || "home") || root.querySelector(OWN_BACK) || inChrome()) return;
  const bar = document.createElement("p");
  bar.className = "back-bar no-print";
  bar.innerHTML = toHtml(backLinkHTML(`${BASE}/`, I));
  root.prepend(bar);
}
