// Print / Word / PDF on every lesson and skill page, without editing each view. main.js calls mountPageDownload after a
// view renders; it adds one download strip under the page's heading block unless the view already offers downloads
// (activities, rooms, Writing and Speaking Studio tasks, missions have their own) or the page is not learning
// content (home, search, progress, family and class dashboards, games, recorders, tests). The strip reads the page
// at click time (page.js), so it carries what the learner has typed so far.
import { bandLabel, bandLabelEs } from "../bands.js";
import { i18nFor } from "../i18n.js";
import { downloadMenuHTML, onDownloadClick } from "./menu.js";
import { toHtml } from "../util.js";

/** Views that are tools, dashboards, games or recorders rather than lessons and skills to take to paper. */
const NOT_PAGES = new Set(
  (
    "city-path future-quick book-studio learning-path daily-discovery museum art-museum home search explore start passport growth efficacy students family family-start family-bridge practice-together " +
    "class class-quiz class-teacher class-quest live-class live-present live-join quick-builder quick-set my-lesson classroom session-done privacy accessibility method styleguide site-guide " +
    "test tests test-adaptive test-live-tools test-modes test-report test-rehearsal assess arena games language-games puzzles " +
    "play skill-arcade mission voice speak say-it-right simulator radar bridge architect lesson-scanner snap-a-page essentials"
  ).split(" "),
);

/** Hubs whose first screen must hold their one call to action: the strip goes at the end of the page, not under the header. */
const STRIP_AT_END = new Set(["future-language"]);

export const pageDownloadEligible = (route) =>
  Boolean(route?.view) &&
  !NOT_PAGES.has(route.view) &&
  !(route.view === "write" && route.id === "start") &&
  // The lab's front page and its four picture menus are navigation; a mission is a page to take to paper.
  !(route.view === "future-language" && !route.id);

/** The block after which the strip goes: the hero/header holding the h1, else the h1's first crowded ancestor. */
function anchorFor(root) {
  const h1 = root.querySelector("h1");
  if (!h1) return null;
  // The OUTERMOST hero block under root: the nearest match can be an inner column (".sk-hero-copy"), and a strip
  // inserted there lands inside the hero's grid and paints over its art.
  const HERO = "header, [class*='hero'], [class*='-head']";
  let hero = null;
  for (
    let el = h1.closest(HERO);
    el && el !== root && root.contains(el);
    el = el.parentElement?.closest(HERO)
  )
    hero = el;
  if (hero) return hero;
  let el = h1;
  while (el.parentElement && el.parentElement !== root && el.parentElement.children.length < 2)
    el = el.parentElement;
  return el;
}

/** Adds the strip for the page in `root`. Returns the strip, or null when this page does not get one. */
export function mountPageDownload(root, ctx, route) {
  root.querySelector(".dl-page")?.remove();
  if (!pageDownloadEligible(route)) return null;
  if (root.querySelector(".dl-menu, .dl-room, .lp-page, [data-page-downloads]")) return null;
  const atEnd = STRIP_AT_END.has(route.view) ? root.querySelector(".fl-page, .gp") : null;
  const anchor = atEnd || anchorFor(root);
  if (!anchor) return null;
  const I = i18nFor(ctx);
  const key = `${route.view}${route.domain ? `-${route.domain}` : ""}${route.id ? `-${route.id}` : ""}`;
  const meta = `${I.S(bandLabel(ctx.band), bandLabelEs(ctx.band))} · The Language Page`;
  const strip = document.createElement("div");
  strip.className = "dl-page no-print";
  const menu = toHtml(downloadMenuHTML(ctx, "page", { id: key, meta }));
  // Keep the lesson task in view; paper options remain available on demand.
  strip.innerHTML = route.view === "vocab-academy"
    ? `<details class="va-download-details"><summary></summary>${menu}</details>`
    : menu;
  if (route.view === "vocab-academy") {
    strip.querySelector("summary").textContent = I.S("Print or download", "Imprimir o descargar");
  }
  strip.addEventListener("click", (e) => {
    if (onDownloadClick(e, ctx)) e.stopPropagation();
  });
  const academy = route.view === "vocab-academy" && root.querySelector(".va");
  if (academy) {
    const footer = academy.querySelector(".va-foot");
    if (footer) footer.before(strip);
    else academy.append(strip);
  } else if (atEnd) atEnd.append(strip);
  else anchor.after(strip);
  return strip;
}
