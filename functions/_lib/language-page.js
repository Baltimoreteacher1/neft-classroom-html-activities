// The Language Page (thelanguagepage.com) is the ACCESS Practice Lab served from this same Pages project and
// codebase under its own hostname: one engine, one deploy, no second copy to drift. This module is the single
// place that says which hostnames those are and which paths the lab host serves.
//
// Everything outside the lab's own surface (lessons, curriculum, teacher tools) lives on eduwonderlab.com, so
// the lab host redirects it there instead of serving a duplicate of the whole site. The one exception is the
// teacher tools that keep their data in the browser: access-teacher/tools-catalog.js names them, the Teacher Hub's
// "Teacher tools" tab lists them, and only those exact folders are served here (Joel, 2026-12-03). The Teacher Hub (/access-teacher/)
// IS served here, with no password (LAB_HOST_OPEN), so a teacher can run a class on thelanguagepage.com: its Class panel is
// backed by /api/class, which lives on this origin next to the students' progress. Its browser-local panels (rosters
// and typed scores) are per origin, as before. The WIDA Data Studio (/access-teacher/predictive/) is served here
// too, open like the Hub (Joel, 2026-11-17: "just this site").
//
// The other way too: Language Page surfaces opened on eduwonderlab.com go to the same address on thelanguagepage.com
// (movedToLanguagePage; Joel, 2026-12-17: "It should all be merged on to thelanguagepage.com"). Saved work lives in each
// origin's localStorage and does not cross, so /access-practice-lab/move stays on the old origin for good, and ?stay=1
// opens an old page in place so a teacher can reach data saved there (docs/language-page-migration.md).

import { STUDIO_APP_PAGES } from "../../access-practice-lab/src/studio-app.js";
import { STUDIOS, studioFor, studioPath } from "../../access-practice-lab/src/studios.js";
import { isLpToolPath } from "../../access-teacher/tools-catalog.js";
import { alternates } from "../../lp/assets/lang.js";
import { accountBarHtml } from "./account-bar.js";
import { HOME_PICKER, HOME_SUBJECTS } from "./language-page-home.js";
import { LAB_SEO } from "./language-page-lab-seo.js";
import { studioLabHtml } from "./language-page-studios.js";
import { LIVE_LANGUAGES } from "./language-registry.js";
import { frontRoute, isFrontPath } from "./lp-front.js";
import { LP_SITEMAP } from "./lp-routes.js";
import { isTeacherSurface } from "./teacher-surface.js";

export const LANGUAGE_PAGE_HOST = "thelanguagepage.com";
export const LEGACY_HOST = "eduwonderlab.com";
export const LAB_BASE = "/access-practice-lab";
/** The Language Page adventures app: a static export mounted here (tools/sync-static-apps.mjs). */
export const ADVENTURES_BASE = "/language-adventures";
/** The Language Studio app: a second static export mounted here, beside the adventures app. */
export const STUDIO_BASE = "/language-studio";
/** The Learning Studios landing page: a static page that lists every studio and links into /studios. */
export const LEARNING_STUDIOS_BASE = "/learning-studios";
/** The Learning Studios app, proxied from its own Worker (functions/_lib/studios-proxy.js). */
export const STUDIOS_APP_BASE = "/studios";

/** The live, presentable tour of The Language Page: the projector at /tour/, audience phones at /tour/join/. */
export const TOUR_BASE = "/tour";

/** Paths the lab itself loads, measured against the live lab (shell, fonts, Save/Resume, ping, Cloudflare). */
const LAB_PREFIXES = [
  `${LAB_BASE}/`,
  `${ADVENTURES_BASE}/`,
  `${STUDIO_BASE}/`,
  `${LEARNING_STUDIOS_BASE}/`,
  `${STUDIOS_APP_BASE}/`,
  "/assets/",
  // Pre-rendered Recorded-voice clips (functions/audio/[name].js, R2): the player fetches them from the
  // page's own origin, so the lab host must answer instead of redirecting to eduwonderlab.com.
  "/audio/",
  "/data/",
  "/shared/",
  "/engine/",
  "/math/",
  "/cdn-cgi/",
  // The class platform (functions/api/class, docs/class-platform.md): class sync, live quiz and voice notes
  // must answer on the lab's own origin, because lab progress lives in that origin's storage.
  "/api/class/",
  "/api/connect/",
  // The teacher workspace's optional helpers (functions/api/workspace). Every account part is off until configured.
  "/api/workspace/",
  // Human review of the lab's Spanish and lesson checks: the public "pending review / reviewed" status the lab pages
  // read, and the reviewer queue (teacher key). Only this sub-path; the rest of /api/review still answers on the main site.
  "/api/review/lp/",
  // BCPSS Teachers Curriculum-to-Language Hub, Family Cards, and public/private APIs.
  "/bcpss-teachers/",
  "/api/bcpss/",
  "/family/bcpss/",
  "/api/public/",
  // The presented tour of the site (/tour/, generated nowhere: hand-built) and its live audience room. The room
  // must answer on this origin, next to the page whose phones call it.
  `${TOUR_BASE}/`,
  "/api/tour-room/",
  // Live Class Mode (functions/api/live): the room answers on the origin of the page that opened it.
  "/api/live/",
  // Anonymous activity counts and the owner's report on them (functions/api/signals, docs/language-page/privacy.md).
  "/api/signals/",
];
const LAB_EXACT = new Set([
  LAB_BASE,
  TOUR_BASE,
  "/bcpss-teachers",
  "/family/bcpss",
  "/family-app/home-link.js",
  "/api/signal",
  "/api/signal/",
  // Page-speed vitals from assets/nt-usage.js: same-origin POST, so it must not redirect to eduwonderlab.com.
  "/api/signal/vital",
  // CSP violation reports from the /bcpss-teachers/ pages (functions/_lib/security/csp.js report-uri); a
  // cross-site redirect drops every report.
  "/api/csp-report",
  // Mr. Neft, the guide on the teacher and family pages (functions/api/language-guide.js).
  "/api/language-guide",
  // Its anonymous question log, read with the teacher key (functions/api/language-guide/questions.js).
  "/api/language-guide/questions",
  // The same log grouped into themes and gaps by a model, teacher key only (functions/api/language-guide/insights.js).
  "/api/language-guide/insights",
  // The Book Studio writing coach; text is sent only on a learner's button press (functions/api/book-coach.js).
  "/api/book-coach",
  // The Experience Builder's teacher-only "Suggest improvements" (functions/api/experience-compile.js).
  "/api/experience-compile",
  STUDIOS_APP_BASE,
]);
/** The Teacher Hub and its WIDA Data Studio (/predictive). */
export const HUB_BASE = "/access-teacher";
const isHubPath = (p) => p === HUB_BASE || p.startsWith(`${HUB_BASE}/`);

/**
 * Lab routes that render only what the visitor has saved on their own device (portfolio, passport, growth map, path,
 * collection book, journey). The server holds nothing about anyone, so each is an empty shell to a crawler: not worth
 * indexing, and not listed in the sitemap. The pages still answer exactly as before; only a robots meta is added.
 */
export const NOINDEX_LAB_PATHS = [
  `${LAB_BASE}/path`,
  `${LAB_BASE}/passport`,
  `${LAB_BASE}/growth`,
  `${LAB_BASE}/portfolio`,
  `${LAB_BASE}/collection`,
  `${LAB_BASE}/journey`,
  // A shared practice set and its completion code: a shell around the visitor's own saved practice.
  `${LAB_BASE}/set`,
];

/** Public lab pages listed in the sitemap: clean URLs the SPA serves through the one rewrite rule. */
export const SITEMAP_PATHS = [
  // The front layer (lp/, tools/lp/build-site.mjs): home, Practice, Teacher Tools, Content + Language, ACCESS Guide, About.
  ...LP_SITEMAP,
  `${LAB_BASE}/`,
  `${LAB_BASE}/access-prep`,
  `${LAB_BASE}/access-prep/daily-drill`,
  `${LAB_BASE}/access-prep/extempore-speak`,
  `${LAB_BASE}/twr`,
  `${LAB_BASE}/goals`,
  `${LAB_BASE}/scaffold`,
  `${LAB_BASE}/learn`,
  `${LAB_BASE}/speak`,
  `${LAB_BASE}/voice`,
  `${LAB_BASE}/units`,
  `${LAB_BASE}/arena`,
  `${LAB_BASE}/mentor`,
  `${LAB_BASE}/sentences`,
  `${LAB_BASE}/wordlab`,
  `${LAB_BASE}/scenarios`,
  `${LAB_BASE}/newsroom`,
  `${LAB_BASE}/warmup`,
  `${LAB_BASE}/search`,
  `${LAB_BASE}/write`,
  `${LAB_BASE}/missions`,
  `${LAB_BASE}/detective`,
  `${LAB_BASE}/classroom`,
  `${LAB_BASE}/diagnostic`,
  `${LAB_BASE}/launch-studio`,
  `${LAB_BASE}/road`,
  `${LAB_BASE}/vocabulary`,
  `${LAB_BASE}/grammar`,
  `${LAB_BASE}/reading-room`,
  `${LAB_BASE}/worlds`,
  `${LAB_BASE}/worlds/science-lab`,
  `${LAB_BASE}/class`,
  `${LAB_BASE}/move`,
  `${LAB_BASE}/reading-path`,
  `${LAB_BASE}/science-of-reading`,
  `${LAB_BASE}/science-of-reading/k-2`,
  `${LAB_BASE}/science-of-reading/k`,
  `${LAB_BASE}/science-of-reading/1`,
  `${LAB_BASE}/science-of-reading/2`,
  `${LAB_BASE}/science-of-reading/path`,
  `${LAB_BASE}/science-of-reading/subject-reading`,
  `${LAB_BASE}/vocab-curriculum`,
  `${LAB_BASE}/language-studios`,
  // Learn English in every class (access-practice-lab/src/views/subjects.js): the hub and one page per subject.
  `${LAB_BASE}/subjects`,
  `${LAB_BASE}/subjects/math`,
  `${LAB_BASE}/subjects/science`,
  `${LAB_BASE}/subjects/social-studies`,
  `${LAB_BASE}/subjects/ela`,
  // The video hub: a generated static page (scripts/generate-studio-videos.mjs), not an app route.
  `${LAB_BASE}/videos/`,
  // The Learning Studios app (proxied at /studios), one public page each, from access-practice-lab/src/studio-app.js.
  // Teacher-only pages are left out of the crawler sitemap.
  ...STUDIO_APP_PAGES.filter((page) => page.for.some((who) => who !== "teacher")).map(
    (page) => page.path,
  ),
  // The introduction: one entrance (/start) for teachers, a family page and the Site Guide (src/intro/data.js ROUTES).
  `${LAB_BASE}/start`,
  `${LAB_BASE}/start/tour`,
  `${LAB_BASE}/start/explore`,
  `${LAB_BASE}/start/guide`,
  `${LAB_BASE}/start/lesson`,
  `${LAB_BASE}/family-tour/`,
  `${LAB_BASE}/practice-together`,
  `${LAB_BASE}/family-start`,
  `${LAB_BASE}/site-guide`,
  // The trust pages: how it works, privacy and accessibility (access-practice-lab/src/views/{method,privacy,accessibility}.js).
  `${LAB_BASE}/method`,
  `${LAB_BASE}/privacy`,
  `${LAB_BASE}/accessibility`,
  // Kindergarten, Grade 1 and Grades 2–3 home (access-practice-lab/src/views/early-hub.js) and studios.
  `${LAB_BASE}/early`,
  `${LAB_BASE}/early/story`,
  `${LAB_BASE}/early/phonics`,
  `${LAB_BASE}/early/progression`,
  `${LAB_BASE}/early/swap`,
  `${LAB_BASE}/early/rhyme`,
  `${LAB_BASE}/early/picture-writing`,
  `${LAB_BASE}/early/words`,
  `${LAB_BASE}/early/sight-words`,
  `${LAB_BASE}/early/sentences`,
  `${LAB_BASE}/early/discover`,
  `${LAB_BASE}/early/family`,
  // The WIDA ACCESS practice studios (access-practice-lab/src/studios.js); the school dashboard and the portfolio
  // gradebook under /wida-access/ are not on this host.
  ...STUDIOS.map((s) => studioPath(s.slug)),
  // BCPSS Teachers Curriculum-to-Language Hub.
  "/bcpss-teachers",
  "/bcpss-teachers/insights",
  "/bcpss-teachers/pathways",
  "/family/bcpss",
];

/**
 * The lab host has no username/password gate for now: every page it serves, teacher pages included, is open.
 * API routes keep their own key checks (class rosters, the question log), since those guard stored data.
 */
export const LAB_HOST_OPEN = true;

export const isLanguagePageHost = (hostname) =>
  hostname === LANGUAGE_PAGE_HOST || hostname === `www.${LANGUAGE_PAGE_HOST}`;

const servesOnLabHost = (pathname) => {
  const p = pathname.toLowerCase();
  // /math/ is shared for student assets, but teacher pages there belong on the
  // password-protected classroom host, including project answer keys.
  if (p.startsWith("/math/") && isTeacherSurface(p)) return false;
  return (
    LAB_EXACT.has(p) ||
    LAB_PREFIXES.some((prefix) => p.startsWith(prefix)) ||
    // The front layer's clean URLs, answered by functions/_lib/lp-front.js on this host only.
    isFrontPath(p) ||
    isHubPath(p) ||
    // Only the catalog's "lp" tools; every other /teacher-tools/ path (NeftOS, dashboards, key-gated tools) still
    // goes to eduwonderlab.com. LAB_HOST_OPEN would otherwise make an unlisted teacher page public here.
    isLpToolPath(p) ||
    Boolean(studioFor(p))
  );
};

/**
 * What the lab host should do with a request before the normal gate runs.
 * Returns null for a host that is not the lab host, otherwise one of:
 *   { kind: "redirect", status, location, cacheControl? }   www -> apex, "/" -> the lab, everything else -> eduwonderlab.com
 *   { kind: "robots" } | { kind: "sitemap" } generated per host (the static files name eduwonderlab.com)
 *   { kind: "serve" }                        fall through to the lab
 */
// Addresses a teacher can say out loud or write on the board. Each one was a 404 on eduwonderlab.com before it was
// claimed here. /join/ABC234 carries the class code into the join box.
const STUDENT_SHORT = Object.freeze({
  "/students": "students",
  "/student": "students",
  "/class": "class",
  "/join": "class",
  // Live Class Mode: the address on the teacher's big screen. The QR code adds ?code=. /access-practice-lab/live is another page.
  "/live": "live-join",
  "/play": "games",
  // The Future Language Lab missions: one word a teacher can write on the board.
  "/future": "future-language",
  "/missions": "future-language",
});

function studentShortcut(url) {
  const path = url.pathname.replace(/\/$/, "").toLowerCase();
  const code = /^\/join\/([a-z0-9]{6})$/.exec(path)?.[1];
  const view = code ? "class" : STUDENT_SHORT[path];
  if (!view) return null;
  const search = code ? `?join=${code.toUpperCase()}` : url.search;
  return { kind: "redirect", status: 302, location: `${url.origin}${LAB_BASE}/${view}${search}` };
}

/** Surfaces that belong to The Language Page and are opened there even when the link names eduwonderlab.com. */
const MOVED_BASES = [
  LAB_BASE,
  HUB_BASE,
  "/access-guide",
  "/bcpss-teachers",
  "/family/bcpss",
  LEARNING_STUDIOS_BASE,
  TOUR_BASE,
];
/** Never moved: "Move my progress" must run where the old work is saved; app-shell is fetched by the offline worker. */
const MOVED_EXCEPT = new Set([`${LAB_BASE}/move`, `${LAB_BASE}/app-shell`]);

/**
 * Where an eduwonderlab.com page that now lives on thelanguagepage.com should go, or null. Pages only: scripts,
 * styles, data and the build stamp keep answering, because other eduwonderlab.com pages and /move load them. Only a path
 * the lab host serves itself can move, so the two hosts can never bounce a visitor back and forth. 302 and no-store,
 * so it can be undone.
 */
export function movedToLanguagePage(url) {
  if (url.hostname !== LEGACY_HOST || url.searchParams.get("stay") === "1") return null;
  const p = url.pathname.toLowerCase();
  if (!MOVED_BASES.some((base) => p === base || p.startsWith(`${base}/`))) return null;
  if (MOVED_EXCEPT.has(p.replace(/\/+$/, ""))) return null;
  if (/\.[a-z0-9]+$/.test(p) && !p.endsWith(".html")) return null;
  if (!servesOnLabHost(url.pathname)) return null;
  // The front layer answers only the pages it lists and sends any other /access-guide/... path back to eduwonderlab.com:
  // moving one of those would loop between the two hosts.
  if (isFrontPath(p) && ["missing", "next"].includes(frontRoute(url.pathname).kind)) return null;
  return {
    kind: "redirect",
    status: 302,
    location: `https://${LANGUAGE_PAGE_HOST}${url.pathname}${url.search}`,
  };
}

export function languagePageRoute(url) {
  if (!isLanguagePageHost(url.hostname)) return movedToLanguagePage(url);
  // www and the apex are one site: a stored sign-in or bookmark must not split across them.
  if (url.hostname !== LANGUAGE_PAGE_HOST) {
    const target = new URL(url);
    target.hostname = LANGUAGE_PAGE_HOST;
    return { kind: "redirect", status: 308, location: target.toString() };
  }
  if (url.pathname === "/robots.txt") return { kind: "robots" };
  if (url.pathname === "/sitemap.xml") return { kind: "sitemap" };
  // Joel, 2026-12-02: the lab opens directly at "/" on thelanguagepage.com without redirecting to /access-practice-lab/.
  if (url.pathname === "/") return { kind: "serve" };
  const shortcut = studentShortcut(url);
  if (shortcut) return shortcut;
  if (url.pathname === "/access-prep" || url.pathname === "/access-prep/")
    return {
      kind: "redirect",
      status: 302,
      location: `${url.origin}${LAB_BASE}/access-prep${url.search}`,
    };
  // The old Family Expedition address opens the Family Tour, which lives inside the lab.
  if (url.pathname === "/access-family-tour" || url.pathname === "/access-family-tour/")
    return {
      kind: "redirect",
      status: 302,
      location: `${url.origin}${LAB_BASE}/family-tour/${url.search}`,
    };
  // Short Language Page entry points for the practice library and Reading Path letter cards.
  if (url.pathname === "/library" || url.pathname === "/library/")
    return {
      kind: "redirect",
      status: 302,
      location: `${url.origin}${LAB_BASE}/library${url.search}`,
    };
  if (
    url.pathname === "/letters" ||
    url.pathname === "/letters/" ||
    url.pathname.startsWith("/letters/")
  )
    return {
      kind: "redirect",
      status: 302,
      location: `${url.origin}${LAB_BASE}/reading-path${url.pathname.replace(/\/$/, "")}${url.search}`,
    };
  // thelanguagepage.com/twr is the TWR card's short address.
  if (url.pathname === "/twr" || url.pathname.startsWith("/twr/"))
    return {
      kind: "redirect",
      status: 302,
      location: `${url.origin}${LAB_BASE}${url.pathname.replace(/\/$/, "")}${url.search}`,
    };
  // Math Literacy Studio: the teacher-facing address (Joel, 2026-11-28: "Yes" to a /teachers/ alias) opens the Studio inside the lab.
  // Only this path is claimed; every other /teachers/ path still goes to eduwonderlab.com.
  if (
    url.pathname === "/teachers/math-literacy" ||
    url.pathname.startsWith("/teachers/math-literacy/")
  )
    return {
      kind: "redirect",
      status: 302,
      location: `${url.origin}${LAB_BASE}/math-literacy${url.pathname.slice("/teachers/math-literacy".length).replace(/\/$/, "")}${url.search}`,
    };
  // Activity Studio: a teacher's short address and the student links they share (/do/<id>) live inside the lab.
  if (
    url.pathname === "/activity-studio" ||
    url.pathname.startsWith("/activity-studio/") ||
    /^\/do\/[a-z0-9]+\/?$/.test(url.pathname)
  )
    return {
      kind: "redirect",
      status: 302,
      location: `${url.origin}${LAB_BASE}${url.pathname.replace(/\/$/, "")}${url.search}`,
    };
  if (url.pathname.startsWith("/access-prep/"))
    return {
      kind: "redirect",
      status: 302,
      location: `${url.origin}${LAB_BASE}${url.pathname}${url.search}`,
    };
  if (servesOnLabHost(url.pathname)) return { kind: "serve" };
  return {
    kind: "redirect",
    status: 308,
    location: `https://${LEGACY_HOST}${url.pathname}${url.search}`,
  };
}

/**
 * The Family Tour is for thelanguagepage.com only. eduwonderlab.com sends its paths there (movedToLanguagePage); any
 * other host (previews) sends them to its own Family Corner instead. Returns the redirect target or null.
 */
export function familyTourElsewhere(url) {
  if (isLanguagePageHost(url.hostname) || movedToLanguagePage(url)) return null;
  const p = url.pathname.toLowerCase();
  if (p !== `${LAB_BASE}/family-tour` && !p.startsWith(`${LAB_BASE}/family-tour/`)) return null;
  return `${url.origin}${LAB_BASE}/family`;
}

/**
 * The HTML the lab host serves names The Language Page for crawlers and link previews, not only after
 * JavaScript runs: the shell is one file shared with eduwonderlab.com, so the rename happens on the way out.
 */
/** Bump when assets/lp-brand-guard.js changes, so browsers fetch the new copy. */
export const BRAND_GUARD_VERSION = "2026-12-08";

export const LAB_BRAND = {
  name: "The Language Page",
  // Joel, 2026-11-24 (data/product-decisions.json "lp-site-name-the-language-page"): one name and one plain promise.
  // "ACCESS Practice Lab" names one section, the test-practice area, not the site.
  descriptor: "English for school, in your language, K–8",
};

/** The share card (tools/generate-og-card.mjs), served from the lab's own prefix so no other host is involved. */
export const OG_IMAGE_PATH = `${LAB_BASE}/pictures/og-the-language-page.png`;
const OG_ALT = `${LAB_BRAND.name}: ${LAB_BRAND.descriptor}`;
const attr = (v) => String(v).replace(/"/g, "&quot;");

/**
 * Open Graph and Twitter tags for a page, from the page's own (already branded) <title> and meta description, so a link
 * pasted into a chat or a post shows a title, a sentence and a picture. Nothing is added when the page already sets
 * og:image, and a page with no description gets the product's plain promise and its honesty line.
 */
export function shareMeta(html) {
  if (/property=["']og:image["']/.test(html)) return "";
  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1] || LAB_BRAND.name;
  const description =
    /<meta\s+name=["']description["']\s+content=["']([^"']*)["']/.exec(
      html.replace(/\s+/g, " "),
    )?.[1] || `${LAB_BRAND.descriptor}. Original practice, not an official WIDA or ACCESS test.`;
  const image = `https://${LANGUAGE_PAGE_HOST}${OG_IMAGE_PATH}`;
  return [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${attr(title)}" />`,
    `<meta property="og:description" content="${attr(description)}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${attr(OG_ALT)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join("\n");
}

/** Hub pages are the teacher area of The Language Page, not "ACCESS Practice Lab". */
export function hubTitle(html) {
  return html.replace(/<title>([^<]*?) — (?:ACCESS )?Teacher Hub<\/title>/, (_, page) =>
    /^ACCESS Practice Lab$/.test(page)
      ? `<title>Teacher Hub · ${LAB_BRAND.name}</title>`
      : `<title>${page} · Teacher Hub · ${LAB_BRAND.name}</title>`,
  );
}

const escHtml = (v) =>
  String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
// The shell's inline home script. The picker goes just before it, because the script reads the picker.
const HOME_PICKER_MARK =
  '<script>if(document.documentElement.classList.contains("lab-home-first"))';
const NOSCRIPT_RE = /<noscript><p class="panel">[^<]*needs JavaScript turned on\.<\/p><\/noscript>/;

/** Lab routes made for families. Without JavaScript they point to the family pages that work as plain pages. */
const FAMILY_LAB_KEYS = new Set([
  "/family",
  "/family-start",
  "/practice-together",
  "/early/family",
]);
const FAMILY_NOSCRIPT =
  '<p>The activities on this page need JavaScript. These family pages open without it: <span lang="es">Las actividades de esta página necesitan JavaScript. Estas páginas para familias se abren sin él:</span></p>' +
  '<ul><li><a href="/access-guide/families/">For families · <span lang="es">Para familias</span></a></li>' +
  '<li><a href="/access-guide/families/resources/">Family Resources · <span lang="es">Recursos para familias</span></a></li>' +
  '<li><a href="/access-guide/families/conference-guide/">Conference Kit · <span lang="es">Kit para la conferencia</span></a></li>' +
  '<li><a href="/access-guide/families/language-at-home/">Language at home · <span lang="es">El idioma en casa</span></a></li></ul>';

/**
 * Per-route title, description and a readable summary for the lab shell, so a crawler, a link preview and a reader
 * without JavaScript get this route's own words and not the shared shell's. The words are what the route itself renders
 * (tools/generate-language-page-lab-seo.mjs). A personal-state route gets `noindex` instead. The page the browser
 * runs is unchanged: the app sets its own title and heading once it starts.
 */
export function labSeoHtml(html, pathname) {
  const key = pathname.replace(LAB_BASE, "").replace(/\/$/, "") || "/";
  const seo = LAB_SEO[key];
  if (NOINDEX_LAB_PATHS.includes(`${LAB_BASE}${key}`))
    return html.replace("</head>", `<meta name="robots" content="noindex, follow" />\n</head>`);
  const family = FAMILY_LAB_KEYS.has(key);
  // A family route with no row of its own still gets the family links instead of the bare "needs JavaScript" line.
  if (!seo && family)
    return html.replace(
      NOSCRIPT_RE,
      `<noscript><main class="panel">${FAMILY_NOSCRIPT}</main></noscript>`,
    );
  if (!seo || key === "/") return html;
  const title = `${seo.title} · ${LAB_BRAND.name}`;
  const more = family
    ? FAMILY_NOSCRIPT
    : `<p>The activities on this page need JavaScript. Without it, <a href="/practice/">practice sets</a>, <a href="/content/">content units</a>, <a href="/tools/">teacher tools</a> and <a href="/about/">about this site</a> still open as plain pages.</p>`;
  const summary = `<noscript><main class="panel"><h1>${escHtml(seo.h1)}</h1><p>${escHtml(seo.description)}</p>${more}</main></noscript>`;
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${escHtml(title)}</title>`)
    .replace(
      "</head>",
      `<meta name="description" content="${escHtml(seo.description)}" />\n</head>`,
    )
    .replace(NOSCRIPT_RE, summary);
}

/**
 * The Language Page's mathematical visual language (docs/design/lp-atlas/MATH/README.md). Math pages are static files
 * shared with eduwonderlab.com, so this is the one place the lab host adds its own presentation: a stylesheet and a
 * `data-lpm` surface marker, written into the HTML on the way out. Other hosts never run this, so their pages are
 * byte-identical. The stylesheet is inert without the marker; the marker names which surface the page is.
 */
export const MATH_ATLAS = {
  dir: "/math/lp-atlas/",
  // Short hash of the three sheets, in file order; functions/lp-math-atlas.test.mjs fails when it is stale.
  version: "1b8fa53f",
  fonts: "/assets/fonts/inter-jetbrains-mono-plus-jakarta-sans-source-serif-4-lp.css",
  // The front layer already loads its own fonts; every other surface gets the Atlas font bundle.
  sheets: {
    front: ["lp-math.css", "lp-math-front.css"],
    other: ["lp-math.css", "lp-math-lab.css"],
  },
};
const MATH_SURFACES = [
  [/^\/content\/math(?:\/|$)/, "front"],
  [/^\/math\/fluency-lab\/family(?:\/|$)/, "family"],
  [/^\/math\/fluency-lab\/lab\.html$/, "lab"],
  [/^\/math\/fluency-lab\/(?:adults\.html|privacy\.html)?$/, "shell"],
  [/^\/math\/fluency-lab\/(?:today|skills|progress|grade-(?:k|[1-8]))(?:\/|$)/, "shell"],
];
export const mathSurface = (pathname) =>
  MATH_SURFACES.find(([re]) => re.test(pathname.toLowerCase()))?.[1] ?? null;

export function mathAtlasHtml(html, pathname) {
  const surface = mathSurface(pathname);
  if (!surface || html.includes("data-lpm=")) return html;
  const sheets = MATH_ATLAS.sheets[surface === "front" ? "front" : "other"];
  const fonts = surface === "front" ? [] : [MATH_ATLAS.fonts];
  const links = `${[...fonts, ...sheets.map((f) => `${MATH_ATLAS.dir}${f}?v=${MATH_ATLAS.version}`)]
    .map((href) => `<link rel="stylesheet" href="${href}" />`)
    .join("\n")}\n`;
  return html
    .replace(/<html(\s[^>]*)?>/i, (_, attrs = "") => `<html${attrs} data-lpm="${surface}">`)
    .replace("</head>", `${links}</head>`);
}

/**
 * A teacher tool served here gets one script that adds a "Back to Teacher Hub" bar and points its links at the
 * Teacher Hub or at eduwonderlab.com where a tool lives there (assets/lp-tool-bridge.js). Other hosts never run this.
 */
export function toolBridgeHtml(html, pathname) {
  if (!isLpToolPath(pathname) || html.includes("lp-tool-bridge")) return html;
  const tag = `<script type="module" src="/assets/lp-tool-bridge.js?v=${TOOL_BRIDGE_VERSION}"></script>\n`;
  return /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${tag}</body>`) : `${html}\n${tag}`;
}
/** Short sha256 of assets/lp-tool-bridge.js; functions/lp-teacher-tools.test.mjs fails when it is stale. */
export const TOOL_BRIDGE_VERSION = "c020d484";

/** The page as this host serves it, with the account bar every layout shares (account-bar.js). */
export const brandLabHtml = (html, pathname) => accountBarHtml(brandHtml(html, pathname), pathname);

function brandHtml(html, pathname) {
  if (isLpToolPath(pathname)) return toolBridgeHtml(html, pathname);
  // Front-layer pages carry their own title, canonical and share tags (tools/lp/site/layout.mjs).
  if (html.includes('<meta name="lp-front"')) return mathAtlasHtml(html, pathname);
  const studio = studioFor(pathname);
  if (studio) return studioLabHtml(html, studio, pathname);
  // The Learning Studios landing page is shared with eduwonderlab.com. Here it names this site and drops the links that
  // only lead back to eduwonderlab.com (Joel, 2026-12-08: "Separate it from eduwonderlab").
  if (pathname === LEARNING_STUDIOS_BASE || pathname.startsWith(`${LEARNING_STUDIOS_BASE}/`))
    html = html
      .replace(/<a href="\/">EduWonderLab<\/a>/g, `<a href="/">${LAB_BRAND.name}</a>`)
      .replace(/\s*<a href="\/curriculum\/">[^<]*<\/a>/g, "");
  // The Math Fluency Lab (/math/fluency-lab/) is served here too: its own masthead, titles and kicker name this site,
  // and its eduwonderlab.com canonical gives way to this host's own (added below). Scripts, styles and lowercase
  // eduwonderlab.com URLs are left alone; only the visible brand word changes.
  if (pathname.toLowerCase().startsWith("/math/fluency-lab/"))
    html = html
      .replace(/<link rel="canonical" href="https:\/\/eduwonderlab\.com[^"]*"\s*\/?>\s*/g, "")
      // The class dashboard is a password-protected teacher page on eduwonderlab.com; from here the button only bounced there.
      .replace(/\s*<a\b[^>]*\shref="class\/teacher\.html"[^>]*>[\s\S]*?<\/a>/g, "")
      // Same for the 4 Operations answer keys on adults.html: password-protected files on eduwonderlab.com only.
      .replace(/\s*<section\b[^>]*\sid="keys"[^>]*>[\s\S]*?<\/section>/, "")
      .split(/(<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>)/i)
      .map((part, i) =>
        i % 2
          ? part
          : part.replace(/EduWonderLab/gi, (w) =>
              w === w.toUpperCase() ? LAB_BRAND.name.toUpperCase() : LAB_BRAND.name,
            ),
      )
      .join("")
      // The Lab's own scripts set titles and draw text after load; this keeps those saying the same thing.
      .replace(
        "</head>",
        `<script src="/assets/lp-brand-guard.js?v=${BRAND_GUARD_VERSION}" defer></script>\n</head>`,
      );
  const canonicalPath = pathname === LAB_BASE || pathname === `${LAB_BASE}/` ? "/" : pathname;
  // The home route gets the full picker (tools/sync-access-shell.mjs): the page without JavaScript, and what the shell's
  // script copies in before any module loads. Every other route keeps the shell as it is.
  if (canonicalPath === "/") {
    html = html
      .replace(
        HOME_PICKER_MARK,
        `<noscript><style>#app>.boot{display:none}#app{visibility:visible}</style></noscript><noscript id="labHomeNoJs">${HOME_PICKER}</noscript><noscript>${HOME_SUBJECTS}</noscript>${HOME_PICKER_MARK}`,
      )
      .replace(
        "</head>",
        `<link rel="stylesheet" href="/assets/language-home-mobile.css?v=a7648d81" />\n</head>`,
      );
  }
  const canonical = `https://${LANGUAGE_PAGE_HOST}${canonicalPath}`;
  const titled = hubTitle(html)
    .replace(
      /<title>(?:ELL Lab|ACCESS Practice Lab)<\/title>/,
      `<title>${LAB_BRAND.name} · ${LAB_BRAND.descriptor}</title>`,
    )
    .replace(
      /<strong>(?:ELL Lab|ACCESS Practice Lab)<\/strong><small>EduWonderLab<\/small>/,
      `<strong>${LAB_BRAND.name}</strong><small>${LAB_BRAND.descriptor}</small>`,
    )
    // The Teacher Hub's own masthead and kicker, and the BCPSS Teacher Studio's home crumb: the teacher area of
    // The Language Page, not a second product (decision lp-site-name-the-language-page).
    .replace(
      /<strong>ACCESS Practice Lab<\/strong><small>Teacher Hub<\/small>/,
      `<strong>${LAB_BRAND.name}</strong><small>Teacher Hub</small>`,
    )
    .replace(
      /<p class="th-kicker">ACCESS Practice Lab · EduWonderLab<\/p>/,
      `<p class="th-kicker">${LAB_BRAND.name} · for teachers</p>`,
    )
    .replace(
      /(<a href="\/access-practice-lab\/" class="bh-home-link">[\s\S]*?<\/span>\s*)<span>ACCESS Practice Lab<\/span>/,
      `$1<span>${LAB_BRAND.name}</span>`,
    );
  const described = labSeoHtml(titled, pathname);
  return mathAtlasHtml(
    described.replace(
      "</head>",
      `<link rel="canonical" href="${canonical}" />\n<meta property="og:site_name" content="${LAB_BRAND.name}" />\n<meta property="og:url" content="${canonical}" />\n${shareMeta(described)}\n</head>`,
    ),
    pathname,
  );
}

/**
 * Joel, 2026-11-24 (data/product-decisions.json "lp-no-third-party-analytics"): thelanguagepage.com loads no third-party
 * analytics. Cloudflare Web Analytics is switched on for the zone and injects its beacon into HTML AT THE EDGE
 * (static.cloudflareinsights.com plus a POST to /cdn-cgi/rum), so it is not in the repository and cannot be removed
 * from source. Cloudflare does not rewrite a response marked `no-transform`, so the lab host's HTML carries it.
 * tools/validate-language-page-network.mjs measures the result in a browser; if the beacon ever returns, turn Web Analytics
 * off for this hostname in the Cloudflare dashboard.
 */
export function setNoTransform(headers) {
  const current = headers.get("cache-control") || "";
  if (/(^|,)\s*no-transform\s*(,|$)/i.test(current)) return;
  headers.set("Cache-Control", current ? `${current}, no-transform` : "no-transform");
}

const isHtml = (response) => (response.headers.get("content-type") || "").includes("text/html");

/**
 * `no-transform` has a cost: Cloudflare's edge will not compress the response either. Measured 2026-11-27, the lab shell
 * went out as 208,906 bytes on thelanguagepage.com and 30,646 (brotli) on eduwonderlab.com, the same page. So the lab
 * host asks the Workers runtime to encode its HTML: a Content-Encoding header with the default encodeBody "automatic"
 * makes the runtime compress the body for the visitor's real Accept-Encoding (measured in workerd: brotli 29,732 bytes for a
 * br client, gzip 34,102 for gzip, the plain 208,906 for `identity`). The header is a request to the runtime, not a claim
 * about the bytes, which is why it is not paired with a pre-compressed body.
 */
export async function brandLabResponse(response, url) {
  if (!isLanguagePageHost(url.hostname) || !response.ok) return response;
  if (!isHtml(response)) return response;
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("etag");
  setNoTransform(headers);
  headers.set("Content-Encoding", "gzip");
  const vary = headers.get("vary");
  if (!/(^|,)\s*accept-encoding\s*(,|$)/i.test(vary || ""))
    headers.set("Vary", vary ? `${vary}, Accept-Encoding` : "Accept-Encoding");
  return new Response(brandLabHtml(await response.text(), url.pathname), {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function robotsTxt() {
  return `User-agent: *\nAllow: /\n\nSitemap: https://${LANGUAGE_PAGE_HOST}/sitemap.xml\n`;
}

const LP_FRONT = new Set(LP_SITEMAP);

/**
 * The sitemap. Front-layer pages switch interface language in place, so each lists its live-language alternates
 * (hreflang, from data/languages/registry.json). Draft and planned languages are not in LIVE_LANGUAGES, so never appear.
 */
export function sitemapXml() {
  const origin = `https://${LANGUAGE_PAGE_HOST}`;
  const urls = SITEMAP_PATHS.map((path) => {
    const alts = LP_FRONT.has(path)
      ? alternates(LIVE_LANGUAGES, path, origin).map(
          (a) =>
            `<xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${a.href.replaceAll("&", "&amp;")}"/>`,
        )
      : [];
    return `  <url><loc>${origin}${path}</loc>${alts.join("")}</url>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
}
