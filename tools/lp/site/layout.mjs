// Page shell: head, shared header navigation, breadcrumbs, footer with the disclaimer.
import fs from "node:fs";
import { alternates } from "../../../lp/assets/lang.js";
import { lumaEntry } from "../../../lp/assets/luma/entry.js";
import { heroBand } from "./atlas.mjs";
import { icon } from "./icons.mjs";
import { esc, html, jsonBlock, raw, SITE, t } from "./util.mjs";

// Latin subset files of the Atlas faces, read from the stylesheet so a re-hashed font cannot leave a stale preload.
const CSS = fs.readFileSync(new URL("../../../lp/assets/site.css", import.meta.url), "utf8");
function latinFace(family, style, weight) {
  for (const [block] of CSS.matchAll(/@font-face\s*\{[^}]*\}/g)) {
    if (!block.includes(`font-family: "${family}"`) || !block.includes(`font-style: ${style}`))
      continue;
    if (
      !new RegExp(`font-weight: ${weight};`).test(block) ||
      !/unicode-range:\s*U\+0000-00FF/.test(block)
    )
      continue;
    return block.match(/url\((\/assets\/fonts\/[^)]+\.woff2)\)/)[1];
  }
  throw new Error(`layout: no latin ${family} ${style} ${weight} face in site.css`);
}
const FONT_UI = latinFace("Inter", "normal", 400);
const FONT_DISPLAY = latinFace("Plus Jakarta Sans", "normal", 700);
const FONT_READ = latinFace("Source Serif 4", "normal", 400);
const FONT_VOICE = latinFace("Source Serif 4", "italic", 400);
const preload = (f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`;

// Navigation links shared with the Practice Lab and Teacher Hub, with one clear Search button in header-tools
// (and .nav-search on narrow screens) so Find Resources / Search are never duplicated. The front layer's own
// sections (Practice, Teacher Tools, Content + Language, ACCESS Guide, About) are in the footer.
export const NAV = [
  { key: "teachers", href: "/access-teacher/", i18n: "nav.teachers", label: "Teachers" },
  { key: "strategies", href: "/strategies/", i18n: "nav.strategies", label: "Strategy Studio" },
  {
    key: "students",
    href: "/access-practice-lab/students",
    i18n: "nav.students",
    label: "Students",
  },
  {
    key: "families",
    href: "/access-practice-lab/family-start",
    i18n: "nav.families",
    label: "Families",
  },
  { key: "connect", href: "/connect/", i18n: "nav.connect", label: "Connect" },
  { key: "help", href: "/access-practice-lab/site-guide", i18n: "nav.help", label: "Help" },
];

/** Which header link a front-layer page belongs under: its audience, from its section and path. */
export function audienceFor(navKey, path = "") {
  if (path.startsWith("/strategies/")) return "strategies";
  if (path.startsWith("/access-guide/families")) return "families";
  if (navKey === "connect") return "connect";
  if (navKey === "practice") return "students";
  if (navKey === "tools" || navKey === "content" || navKey === "guide") return "teachers";
  return "";
}

export const DISCLAIMER =
  "The Language Page offers original practice inspired by the WIDA ELD Standards Framework. It is not affiliated with, endorsed by, or sponsored by WIDA or the WIDA Consortium. WIDA and WIDA ACCESS (formerly ACCESS for ELLs) are trademarks of the Board of Regents of the University of Wisconsin System.";

const LOGO = `<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><rect x="2" y="2" width="17" height="17" rx="5.5" fill="#17324d"/><rect x="21" y="2" width="17" height="17" rx="5.5" fill="#1fa6a2"/><rect x="2" y="21" width="17" height="17" rx="5.5" fill="#f2765a"/><rect x="21" y="21" width="17" height="17" rx="5.5" fill="#f2c15b"/></svg>`;
const FAVICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect x='2' y='2' width='17' height='17' rx='5.5' fill='%2317324d'/%3E%3Crect x='21' y='2' width='17' height='17' rx='5.5' fill='%231fa6a2'/%3E%3Crect x='2' y='21' width='17' height='17' rx='5.5' fill='%23f2765a'/%3E%3Crect x='21' y='21' width='17' height='17' rx='5.5' fill='%23f2c15b'/%3E%3C/svg%3E";

export { t };

/**
 * The language control. One live language besides English: the original one-button toggle. Two or more: a labelled select.
 * None: nothing. The list comes from the registry (page.languages), so this function names no language.
 */
function langPicker(languages) {
  if (!languages.length) return "";
  if (languages.length === 1) {
    const [l] = languages;
    return html`<button class="icon-btn" type="button" data-lang-toggle lang="${l.code}">${raw(icon("lang"))}<span class="label" data-i18n="header.lang">${l.endonym}</span></button>`;
  }
  return html`<div class="lang-picker">${raw(icon("lang"))}<label class="visually-hidden" for="lang-select" data-i18n="header.langLabel">Language</label><select id="lang-select" data-lang-select><option value="en" lang="en">English</option>${languages.map((l) => html`<option value="${l.code}" lang="${l.code}">${l.endonym}</option>`)}</select></div>`;
}

function header(navKey, languages, path = "") {
  const current = audienceFor(navKey, path);
  return html`<header class="site-header">
  <div class="wrap">
    <a class="brand" href="/">${raw(LOGO)}<span>${SITE.name}<small data-i18n="brand.tagline">${SITE.promise}</small></span></a>
    <nav class="nav" id="site-nav" aria-label="Main" data-i18n-label="nav.label">
      <ul>${NAV.map((n) => raw(`<li><a href="${n.href}"${n.key === current ? ' aria-current="true"' : ""} data-i18n="${n.i18n}">${esc(n.label)}</a></li>`))}<li class="nav-search"><a href="/search/" data-i18n="header.search">Search</a></li></ul>
    </nav>
    <div class="header-tools">
      <a class="icon-btn search-btn" href="/search/" data-luma-target="header-search" aria-label="Search" data-i18n-label="header.search">${raw(icon("search"))}</a>
      <button class="icon-btn" type="button" data-a11y-open aria-haspopup="dialog">${raw(icon("settings"))}<span class="label" data-i18n="header.display">Display</span></button>
      ${langPicker(languages)}
      <button class="icon-btn menu-btn" type="button" aria-expanded="false" aria-controls="site-nav" data-menu aria-label="Menu" data-i18n-label="header.menu">${raw(icon("menu"))}</button>
    </div>
  </div>
</header>`;
}

function breadcrumbs(crumbs) {
  if (!crumbs?.length) return "";
  const items = [{ label: "Home", href: "/", i18n: "crumb.home" }, ...crumbs];
  return html`<nav class="breadcrumb wrap" aria-label="Breadcrumb" data-i18n-label="crumb.label"><ol>${items.map(
    (c, i) =>
      i === items.length - 1
        ? raw(
            `<li><span aria-current="page"${c.i18n ? ` data-i18n="${c.i18n}"` : ""}>${esc(c.label)}</span></li>`,
          )
        : raw(
            `<li><a href="${c.href}"${c.i18n ? ` data-i18n="${c.i18n}"` : ""}>${esc(c.label)}</a></li>`,
          ),
  )}</ol></nav>`;
}

/** The site-wide switch for anonymous activity counts. shared/signals/client.js wires it and sets data-state; the
 *  wording is the page's own so it follows the language choice. Pass a status id to add the explanatory line. */
export function signalsToggle(statusId) {
  const spans = [
    ["on", "signals.btnOn", "Activity counts: on"],
    ["off", "signals.btnOff", "Activity counts: off"],
    ["browser", "signals.btnBrowser", "Activity counts: off (your browser asks not to be tracked)"],
  ].map(([state, key, en]) =>
    raw(`<span data-show="${state}" data-i18n="${key}">${esc(en)}</span>`),
  );
  return html`<button type="button" class="signals-toggle" data-signals-toggle${statusId ? raw(` data-signals-status="#${statusId}" aria-describedby="${statusId}"`) : ""}>${spans}</button>`;
}

export function signalsStatus(id) {
  const spans = [
    ["on", "signals.statusOn", "Anonymous counts are on. Press the button to turn them off."],
    [
      "off",
      "signals.statusOff",
      "Nothing from this browser is counted. Press the button to turn counts back on.",
    ],
    [
      "browser",
      "signals.statusBrowser",
      "Your browser sends a Global Privacy Control or Do Not Track signal, so nothing is counted.",
    ],
  ].map(([state, key, en]) =>
    raw(`<span data-show="${state}" data-i18n="${key}">${esc(en)}</span>`),
  );
  return html`<p class="muted" id="${id}" data-signals-status role="status">${spans}</p>`;
}

function footer(noSignals) {
  const col = (key, title, links) =>
    html`<div><h2 data-i18n="${key}">${title}</h2><ul>${links.map(([href, label, k]) => raw(`<li><a href="${href}"${k ? ` data-i18n="${k}"` : ""}>${esc(label)}</a></li>`))}</ul></div>`;
  return html`<footer class="site-footer">
  <div class="wrap">
    <div class="footer-cols">
      ${col("footer.practice", "Practice", [
        ["/practice/", "All practice", "nav.practice"],
        ["/practice/early-primary/", "Early grades K–3", "footer.early"],
        ["/practice/grades-2-3/", "Grades 2–3"],
        ["/practice/grades-4-5/", "Grades 4–5"],
        ["/practice/grades-6-8/", "Grades 6–8"],
        ["/access-practice-lab/", "Full Practice Lab", "footer.lab"],
        ["/math/fluency-lab/", "Math Fluency Lab (K–8)", "footer.fluencyLab"],
      ])}
      ${col("footer.teachers", "Teachers", [
        ["/tools/", "Teacher Tools", "nav.tools"],
        ["/content/", "Content + Language", "nav.content"],
        ["/access-teacher/", "Teacher Hub", "footer.hub"],
        ["/strategies/", "Strategy Studio", "footer.strategies"],
        ["/bcpss-teachers", "BCPSS curriculum bridges", "footer.bcpss"],
        [
          "/math/fluency-lab/lab.html?view=teacher",
          "Fluency Lab teacher studio",
          "footer.fluencyTeacher",
        ],
      ])}
      ${col("footer.families", "Families", [
        ["/access-guide/families/resources/", "Family Resources", "footer.familyResources"],
        [
          "/access-guide/families/conference-guide/",
          "Parent–teacher conference kit",
          "footer.conference",
        ],
        ["/access-guide/families/", "Guide for families", "footer.familyGuide"],
        ["/access-practice-lab/family-start", "Practice together", "footer.familyPractice"],
        ["/math/fluency-lab/family/", "Practice math together (K–8)", "footer.fluencyFamily"],
      ])}
      ${col("footer.site", "This site", [
        ["/access-guide/", "ACCESS Guide", "nav.guide"],
        ["/about/", "About", "nav.about"],
        ["/about/how-we-make-this/", "How we make this"],
        ["/about/privacy/", "Privacy", "footer.privacy"],
        ["/about/accessibility/", "Accessibility", "footer.accessibility"],
      ])}
    </div>
${
  noSignals
    ? ""
    : html`    <p class="signals-line">${signalsToggle()} <a href="/about/privacy/#activity-counts" data-i18n="footer.counts">How activity is counted</a></p>
`
}    <p class="muted" data-draft-note hidden data-i18n="display.draftNote">Interface text in this language is a draft awaiting review by a native speaker.</p>
    <p class="disclaimer" data-disclaimer><span data-i18n="disclaimer">${DISCLAIMER}</span></p>
  </div>
</footer>`;
}

/**
 * Render a full page.
 * page: { path, title, description, navKey, crumbs, body, assets: {css, profile, profileCss, site}, scripts: [src], styles: [href], data: {id: obj},
 *         bodyClass, jsonld, speaking, i18n (strings for client), noindex }
 */
export function page(p) {
  const entry = lumaEntry(p.path);
  const i18n = entry ? { ...p.i18n, "luma.entry": { en: entry.en, es: entry.es } } : p.i18n;
  const canonical = `${SITE.origin}${p.path}`;
  const languages = p.languages ?? [];
  const hreflang = p.noindex
    ? ""
    : alternates(languages, p.path, SITE.origin).map((a) =>
        raw(`<link rel="alternate" hreflang="${esc(a.hreflang)}" href="${esc(a.href)}">`),
      );
  const title = p.path === "/" ? `${SITE.name} · ${SITE.promise}` : `${p.title} · ${SITE.name}`;
  const v = p.assets;
  const scripts = (p.scripts || []).map((s) => raw(`<script type="module" src="${s}"></script>`));
  const styles = (p.styles || []).map((s) => raw(`<link rel="stylesheet" href="${s}">`));
  const data = Object.entries(p.data || {}).map(([id, obj]) =>
    raw(`<script type="application/json" id="${id}">${jsonBlock(obj)}</script>`),
  );
  // Pages that set reading text (passages, practice) preload the reading font so its late swap cannot shift the page.
  const readFont = /class="(?:[^"]* )?(?:reading|passage|out)[" ]/.test(String(p.body))
    ? raw(preload(FONT_READ))
    : "";
  // BreadcrumbList from the same crumbs the page renders, so the trail a crawler reads is the trail a visitor sees.
  const trail = p.crumbs?.length
    ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [{ label: "Home", href: "/" }, ...p.crumbs].map((c, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: c.label,
          item: `${SITE.origin}${c.href}`,
        })),
      }
    : null;
  const ld = raw(
    [p.jsonld, trail]
      .filter(Boolean)
      .map((o) => `<script type="application/ld+json">${jsonBlock(o)}</script>`)
      .join("\n"),
  );
  return `<!doctype html>
${html`<html lang="en" dir="ltr" data-a11y-themed>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${p.description}">
<meta name="lp-front" content="1">
${p.noindex ? raw('<meta name="robots" content="noindex">') : ""}
<link rel="canonical" href="${canonical}">
<meta name="theme-color" content="#17324d">
<link rel="icon" href="${raw(FAVICON)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${p.description}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE.origin}${SITE.ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${SITE.name}: ${SITE.promise}">
<meta name="twitter:card" content="summary_large_image">
${raw(preload(FONT_UI))}
${raw(preload(FONT_DISPLAY))}
${raw(preload(FONT_VOICE))}
${readFont}
${hreflang}
<link rel="stylesheet" href="/lp/assets/a11y-profile.css?v=${v.profileCss}">
<link rel="stylesheet" href="/lp/assets/site.css?v=${v.css}">
<script src="/lp/assets/a11y-profile.js?v=${v.profile}"></script>
${styles}
<script type="application/json" id="lp-languages">${raw(jsonBlock(languages))}</script>
<script src="/lp/assets/prefs.js?v=${v.prefs}"></script>
<script type="module" src="/lp/assets/site.js?v=${v.site}"></script>
${p.noSignals ? "" : raw('<script type="module" src="/shared/signals/client.js"></script>')}
${scripts}
${ld}
</head>
<body${p.bodyClass ? raw(` class="${p.bodyClass}"`) : ""}>
<a class="skip-link" href="#main" data-i18n="skip">Skip to main content</a>
${header(p.navKey, languages, p.path)}
${p.hero ? "" : breadcrumbs(p.crumbs)}
<main id="main" tabindex="-1"${p.hero ? raw(' class="has-hero"') : ""}>
${p.hero ? heroBand(p.hero, breadcrumbs(p.crumbs)) : ""}
${raw(String(p.body))}
${entry ? html`<p class="section"><a class="btn" href="${entry.href}" data-luma-handoff data-i18n="luma.entry">${entry.en}</a></p>` : ""}
</main>
${footer(p.noSignals)}
<div class="toast" role="status" aria-live="polite" hidden data-toast></div>
<script type="application/json" id="lp-i18n">${raw(jsonBlock(i18n))}</script>
${data}
</body>
</html>`}
`;
}
