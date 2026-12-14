// Families (/family and /family/<page>). A thin router over src/family/*: each page renders itself,
// and every string comes through the language mode (src/i18n.js), so English, Español and bilingual
// all work on every page.
//   /family            home            /family/start     setup (language, grade, who, time)
//   /family/practice   planner+finder  /family/trip      guided six-stop trip
//   /family?mission=mNN  Family Mission Companion (Learning Journey)
//   /family/story      Family Language Story (a teacher's note, opened from a link)
//   /family/progress   what we practiced
//   /family/help       help center     /family/save      Save & Continue Later
// Old /family?skill=…&minutes=…&level=… links (teacher shares) open the planner's finder.
import { i18nFor } from "../i18n.js";
import { familyHubCardHTML } from "../pathways/family-card.js";
import { ensureStylesheet, html } from "../util.js";
import { familyCornerClick, familyCornerHTML, familyCornerMount, familyCornerUnmount } from "./family-corner-part.js";
import * as help from "../family/help.js";
import * as hub from "../family/hub.js";
import { continueSectionHTML, companionPageFor } from "../family/journey-companion.js";
import { curiosityRecapHTML, onCuriosityRecapClick } from "../family/curiosity-recap.js";
import { familyToolkitHTML, onFamilyToolkitClick } from "../family/toolkit.js";
import * as planner from "../family/planner.js";
import * as progress from "../family/progress.js";
import * as save from "../family/save.js";
import * as setup from "../family/setup.js";
import { storyCardHTML } from "../family/story/card.js";
import * as story from "../family/story/page.js";
import * as trip from "../family/trip.js";
import * as understand from "../family/understand.js";
import * as today from "../family/today.js";
import { tonightCardHTML } from "../family/tonight.js";
import { momentsCardHTML, onFamilyMomentsClick, unmountMoments } from "../family/moments.js";
import { onFamilyKitClick, kitPreviewAsync } from "../family/kit.js";

const PAGES = {
  "": hub,
  start: setup,
  understand,
  practice: planner,
  trip,
  progress,
  help,
  save,
  story,
  today,
};
const LEGACY_FILTERS = ["skill", "minutes", "level"];

const COMPANION = {};
let current = hub;
let lastPath = "";

function pageFor(route) {
  const id = route.id || "";
  if (id === "" && LEGACY_FILTERS.some((k) => new URLSearchParams(location.search).has(k)))
    return planner;
  return PAGES[id] || hub;
}

export async function render(ctx) {
  await ensureStylesheet("family.css");
  await ensureStylesheet("language-studio.css");
  const I = i18nFor(ctx);
  const isHome = (ctx.route.id || "") === "";
  const companion = isHome ? await companionPageFor(ctx, I) : null;
  if (companion) {
    current = COMPANION; // no page-level handlers: the shared shell already handles print and the grade switch
    return companion;
  }
  current = pageFor(ctx.route);
  if (location.pathname !== lastPath) {
    lastPath = location.pathname;
    current.enter?.(ctx);
  }
  let extras = null;
  if (current === hub) {
    // Learning Journey: a "Continue Family Practice" card (never blocks the page if it cannot render); the Connected
    // Pathways family conversation card; the teacher's Language Story entry; the curiosity recap and Co-Pilot launcher.
    const { familyCoPilotHTML } = await import("./family-copilot.js");
    extras = {
      cont: await continueSectionHTML(ctx, I).catch(() => ""),
      talk: familyHubCardHTML(I),
      note: storyCardHTML(I),
      recap: curiosityRecapHTML(I, { band: ctx.band }),
      copilot: familyCoPilotHTML(ctx),
      toolkit: await familyToolkitHTML(I, ctx.band).catch(() => ""),
      tonight: await tonightCardHTML(I, ctx.band),
      kit: await kitPreviewAsync(I, ctx.band).catch(() => ""),
      moments: await momentsCardHTML(I, ctx.band).catch(() => ""),
    };
  }
  const page = await current.render(ctx, I, extras);
  if (current === hub) page.html = html`${page.html}${familyCornerHTML(ctx)}`;
  const slug = ctx.route.id || "home";
  return { ...page, html: html`<div class="fam-page fam-page--${slug}">${page.html}</div>` };
}

export const mount = (root, ctx) => {
  if (current === hub) familyCornerMount();
  current.mount?.(root, ctx);
};
export const unmount = () => {
  unmountMoments();
  familyCornerUnmount();
  current.unmount?.();
};
export const onClick = async (e, ctx) => {
  const I = i18nFor(ctx);
  if (current === hub && familyCornerClick(e, ctx) === true) return true;
  if (onFamilyMomentsClick(e, ctx)) return true;
  if (onFamilyKitClick(e, ctx, I)) return true;
  if (onFamilyToolkitClick(e, ctx)) return true;
  if (await onCuriosityRecapClick(e, I)) return true;
  const { onFamilyCoPilotClick } = await import("./family-copilot.js");
  if (onFamilyCoPilotClick(e, ctx)) return true;
  return current.onClick?.(e, ctx, I) ?? false;
};
export const onChange = (e, ctx) => current.onChange?.(e, ctx, i18nFor(ctx));
export const onInput = (e, ctx) => current.onInput?.(e, ctx, i18nFor(ctx));
