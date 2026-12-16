import { courtyardPage } from "./courtyard.mjs";
// Every route of the front layer, rendered. Returns pages, the client search index and the route list.

import fs from "node:fs";
import { pickerEntries } from "../../lib/language-registry.mjs";
import { accountPages } from "./account-pages.mjs";
import { aiSupportClientData, aiSupportHero, aiSupportPage } from "./ai-support-page.mjs";
import { art } from "./atlas.mjs";
import {
  conferenceGuideData,
  conferenceGuideHero,
  conferenceGuidePage,
  conferenceScoresData,
} from "./conference-page.mjs";
import {
  areaHero,
  areaPage,
  contentHero,
  contentHome,
  gradeHero,
  gradePage,
  unitHero,
  unitPage,
  unitPath,
  unitToolData,
} from "./content.mjs";
import { AREAS } from "./data.mjs";
import { earlyHero, earlyPage } from "./early.mjs";
import { editorial, editorialHero } from "./editorial.mjs";
import { familyExplainersHero, familyExplainersPage } from "./family-explainers-page.mjs";
import { familyResourcesHero, familyResourcesPage } from "./family-resources.mjs";
import {
  about,
  aboutHero,
  accessibility,
  accessibilityHero,
  CHAPTERS,
  chapterHero,
  guideHero,
  guideHome,
  guideShell,
  privacy,
  privacyHero,
} from "./guide.mjs";
import { page } from "./layout.mjs";
import { LUMA_ASSETS, lumaPage } from "./luma-page.mjs";
import {
  missionAssets,
  missionClientData,
  missionHero,
  missionIndexEntry,
  missionPage,
  missionPath,
  nextStepData,
  nextStepPanel,
} from "./missions.mjs";
import { pathfinderSection } from "./pathfinder.mjs";
import { postcardHero, postcardPage } from "./postcard-page.mjs";
import {
  clusterHero,
  clusterPage,
  domainHero,
  domainPage,
  myPracticePage,
  onPageDisclaimer,
  playlistPage,
  practiceHero,
  practiceHome,
  setClientData,
  setHero,
  setPage,
  setPath,
  setsIndex,
  speakingCss,
} from "./practice.mjs";
import { retellCss, retellData } from "./retell.mjs";
import { completeSearchIndex } from "./search-index.mjs";
import { signalsReportHero, signalsReportPage } from "./signals-page.mjs";
import {
  missionStrategiesBlock,
  practiceLessonPages,
  practicePackPages,
  strategyPages,
  stringsForPage,
} from "./strategies.mjs";
import { styleguide, styleguideHero } from "./styleguide.mjs";
import * as tp from "./tools-pages.mjs";
import { CLUSTERS, DOMAINS, ELD, gradeName, html, raw, SITE } from "./util.mjs";
import { vizAssets } from "./visualize.mjs";
import { buildWordLab } from "./wordlab.mjs";
import { setGlossary, wordEntries } from "./words.mjs";

const TOOL_RENDER = {
  "game-maker": tp.gameMakerPage,
  "activity-builder": tp.activityBuilderPage,
  "frame-generator": tp.frameGeneratorPage,
  "scaffold-generator": tp.scaffoldGeneratorPage,
  "score-interpreter": tp.scoreInterpreterPage,
  "vocabulary-cards": tp.vocabCardsPage,
  "graphic-organizers": tp.organizersPage,
  "readiness-kit": tp.readinessPage,
  "warm-ups": tp.warmupsPage,
  "playlist-maker": tp.playlistMakerPage,
};

/* ---------- home ---------- */
const homeHero = () => ({
  size: "lg",
  eyebrow: { t: "WIDA ACCESS practice", k: "at.home.eyebrow" },
  title: [
    { t: "Practice for WIDA ACCESS.", k: "at.home.h1a" },
    { t: "Tools", em: true, k: "at.home.h1b" },
    { t: "for the teachers who teach it.", k: "at.home.h1c" },
  ],
  lede: {
    t: "Free, original language practice from Kindergarten through Grade 8: picture-rich, listen-first paths for K–3, four-skill practice for older grades, and classroom tools for teachers. No login needed.",
    k: "home.lede",
  },
  scene: "scene-home",
});

const TRYIT = JSON.parse(fs.readFileSync(new URL("../data/tryit.json", import.meta.url), "utf8"));

/** Home "Try it now": the shell is plain HTML (readable without script); lp/assets/tryit.js runs the loop. */
function tryItSection() {
  const ui = TRYIT.ui;
  const json = JSON.stringify(TRYIT).replace(/</g, "\\u003c");
  return raw(`<section class="section tryit" id="tryit" aria-labelledby="tryit-title" data-tryit>
<h2 id="tryit-title" data-tryit-title>${ui.title.en}</h2><p data-tryit-lede>${ui.lede.en}</p>
<div class="tryit-stage" data-tryit-stage></div>
<p class="tryit-live visually-hidden" role="status" aria-live="polite" data-tryit-live></p>
<script type="application/json" id="lp-tryit">${json}</script></section>`);
}

function home(data, assets) {
  const door = (cls, art_, key, title, textKey, text, goKey, go, href) =>
    html`<li class="at-door at-door--${cls}"><span class="at-door-art">${art(art_)}</span>
  <h2><a class="at-stretch" href="${href}" data-i18n="${key}">${title}</a></h2>
  <p data-i18n="${textKey}">${text}</p><p class="at-go"><span data-i18n="${goKey}">${go}</span> <span aria-hidden="true">→</span></p></li>`;
  return html`<div class="wrap at-main">
<section class="at-doors-band" aria-label="Choose your path">
<ul class="at-doors">
${door("student", "aud-student", "door.student", "I'm a student", "door.student.text", "Pick your grade and a skill. Start practicing right away.", "door.student.go", "Start practicing", "/practice/")}
${door("teacher", "aud-educator", "door.teacher", "I'm a teacher", "door.teacher.text", "Make a game, an activity, sentence frames or a score summary in two minutes.", "door.teacher.go", "Open Teacher Tools", "/tools/")}
${door("plan", "aud-esol-educator", "door.plan", "I'm planning a lesson", "door.plan.text", "Find a math, science, ELA or social studies lesson with the language demands already mapped.", "door.plan.go", "Browse Content + Language", "/content/")}
</ul>
</section>
${pathfinderSection(data, assets)}
${tryItSection()}
<section class="section at-early-callout" aria-labelledby="early-start"><h2 id="early-start" data-i18n="early.homeTitle">Starting in Kindergarten, Grade 1, or Grades 2–3?</h2><p data-i18n="early.homeText">Open the early-grade paths for picture-rich stories, sound and word play, short writing, and six guided Grades 2–3 lessons.</p><p><a class="btn secondary" href="/practice/early-primary/" data-i18n="early.homeCta">Explore K–3 practice</a></p></section>
<p class="below-doors"><span data-i18n="home.also">Also here:</span> <a href="/access-guide/families/" data-i18n="home.families">Families: practice at home</a> · <a href="/access-guide/families/resources/" data-i18n="home.familyResources">Family Resources</a> · <a href="/bcpss-teachers" data-i18n="home.bcpss">Baltimore City teachers: curriculum bridges</a> · <a href="/access-practice-lab/" data-i18n="home.lab">The full ACCESS Practice Lab</a> · <a href="/strategies/" data-i18n="home.strategies">Teachers: Strategy Studio</a></p>
<section class="strip" aria-labelledby="new-title"><h2 id="new-title"><span data-i18n="home.new">New this month</span> · ${data.updates.month}</h2>
<ul>${data.updates.items.slice(0, 4).map((u) => html`<li><a href="${u.href}">${u.label}</a></li>`)}</ul></section>
</div>`;
}

/* ---------- search ---------- */
const searchHero = () => ({
  eyebrow: { t: "Search", k: "header.search" },
  title: [{ t: "Find a set, a tool or a lesson", k: "at.search.h1" }],
  size: "lg",
  mini: true,
});

function searchPage() {
  // Every label and option carries its i18n key, so the filters read in the visitor's language (tools/lp/data/i18n/search-page.json).
  const sel = (id, [key, label], options) =>
    html`<div class="field"><label for="${id}" data-i18n="${key}">${label}</label><select id="${id}"><option value="" data-i18n="search.all">All</option>${options.map(([v, l, k]) => html`<option value="${v}" data-i18n="${k}">${l}</option>`)}</select></div>`;
  return html`<div class="wrap at-main">
<form class="filter-bar" role="search" data-search-form>
  <div class="field"><label for="q" data-i18n="search.label">Search the site</label><input type="search" id="q" name="q" placeholder="Try: reading grades 6-8, sentence frames, ratios" data-i18n-placeholder="search.placeholder" autocomplete="off"></div>
  ${sel(
    "f-kind",
    ["search.f.type", "Type"],
    [
      ["practice", "Practice", "search.k.practice"],
      ["tool", "Teacher tool", "search.k.tool"],
      ["content", "Content + Language", "search.k.content"],
      ["guide", "ACCESS Guide", "search.k.guide"],
      ["lab", "Practice Lab", "search.k.lab"],
    ],
  )}
  ${sel(
    "f-cluster",
    ["search.f.grades", "Grades"],
    [
      ["kindergarten-grade-3", "Kindergarten–Grade 3", "search.g.kindergarten-grade-3"],
      ...CLUSTERS.map((c) => [c.slug, c.label, `search.g.${c.slug}`]),
    ],
  )}
  ${sel(
    "f-domain",
    ["at.skill", "Skill"],
    DOMAINS.map((d) => [d.slug, d.label, `at.d.${d.slug}`]),
  )}
  ${sel(
    "f-area",
    ["class.area", "Content area"],
    [
      ...AREAS.map((a) => [a.label, a.label, `search.a.${a.slug}`]),
      ["School life", "School life", "search.a.school-life"],
    ],
  )}
  ${sel(
    "f-level",
    ["search.f.level", "Proficiency level"],
    [
      ["1-2", "Levels 1–2", "search.l.1-2"],
      ["3-4", "Levels 3–4", "search.l.3-4"],
      ["5", "Level 5", "search.l.5"],
    ],
  )}
  ${sel(
    "f-klu",
    ["class.klu", "Key Language Use"],
    ["Narrate", "Inform", "Explain", "Argue"].map((k) => [k, k, `search.u.${k.toLowerCase()}`]),
  )}
</form>
<p class="muted" data-search-grade-note data-i18n="search.gradeNote" hidden>This page uses Grades 4–5. The Practice Lab keeps the same practice under Grades 3–5.</p>
<p data-search-clear hidden><button type="button" class="btn secondary" data-i18n="search.clear">Clear filters</button></p>
<p class="muted" data-search-count role="status" aria-live="polite" aria-atomic="true"></p>
<ul class="search-results" data-search-results></ul>
<section class="search-empty" data-search-empty hidden aria-labelledby="search-empty-h">
  <h2 id="search-empty-h" data-i18n="search.emptyTitle">No matches yet</h2>
  <div data-search-relax hidden></div>
  <p class="muted" data-i18n="search.emptyHelp">Check the spelling, use fewer words, or try one of these. Spanish works too.</p>
  <p class="muted" data-search-narrow hidden></p>
  <ul class="search-suggest" data-search-suggest></ul>
</section>
<details class="at-section" data-search-untagged hidden><summary></summary><ul class="search-results"></ul></details>
<p><a data-search-lab href="/access-practice-lab/search" data-i18n="search.lab">Search the Practice Lab for this: games, activities and pages to print</a></p>
<noscript><p>Search needs JavaScript. Browse from the menu above instead.</p></noscript>
</div>`;
}

/* ---------- assemble ---------- */
export function renderAll(data, assets) {
  const i18n = data.i18n.strings;
  const languages = pickerEntries(data.languages);
  const pages = [];
  const routes = [];
  const searchIndex = [];
  // Strategy Studio strings (ss.*) ship only on /strategies/ pages, so every other page keeps its i18n block size.
  const i18nOther = Object.fromEntries(Object.entries(i18n).filter(([k]) => !k.startsWith("ss.")));
  const add = (p) => {
    const strings = p.i18nScript ? stringsForPage(i18n, p.i18nScript) : i18nOther;
    const htmlText = page({ ...p, assets, i18n: strings, languages });
    pages.push({ path: p.path, html: htmlText });
    routes.push({ path: p.path, title: p.title, noindex: !!p.noindex, mic: !!p.mic });
  };
  const CRUMB_KEY = {
    "/practice/": "nav.practice",
    "/tools/": "nav.tools",
    "/content/": "nav.content",
    "/access-guide/": "nav.guide",
    "/about/": "nav.about",
  };
  const crumb = (label, href) => ({ label, href, i18n: CRUMB_KEY[href] });

  add({
    path: "/",
    title: SITE.name,
    description:
      "Free, original language practice from Kindergarten through Grade 8, including picture-rich K–3 learning paths, four-skill practice for older grades, and classroom tools. No login needed.",
    navKey: "",
    hero: homeHero(),
    body: home(data, assets),
    scripts: [`/lp/assets/pathfinder.js?v=${assets.pathfinderJs}`],
    jsonld: {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE.name,
      url: `${SITE.origin}/`,
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE.origin}/search/?q={query}`,
        "query-input": "required name=query",
      },
    },
  });

  for (const p of accountPages()) add(p);

  // Practice
  add(courtyardPage());
  add({
    path: "/practice/",
    title: "Practice",
    description:
      "Picture-rich language and literacy practice for Kindergarten through Grade 3, plus original four-skill WIDA ACCESS practice for grades 2–3, 4–5 and 6–8. Free, no login.",
    navKey: "practice",
    crumbs: [crumb("Practice", "/practice/")],
    hero: practiceHero(),
    body: practiceHome(data),
  });
  add({
    path: "/practice/early-primary/",
    title: "Early language practice · Kindergarten through Grade 3",
    description:
      "Picture-rich, listen-first English language and literacy practice for Kindergarten, Grade 1, and the WIDA grades 2–3 cluster. Stories, sounds, words, speaking and writing.",
    navKey: "practice",
    crumbs: [
      crumb("Practice", "/practice/"),
      { label: "Early language practice", i18n: "early.crumb" },
    ],
    hero: earlyHero(),
    body: earlyPage(),
  });
  searchIndex.push({
    k: "practice",
    t: "Early language practice, Kindergarten through Grade 3",
    u: "/practice/early-primary/",
    d: "Picture-rich stories, sound and word play, oral language, short writing, and six guided Grades 2–3 lessons.",
    g: "kindergarten-grade-3",
  });
  data.setsIndex = [...setsIndex(data), ...data.missions.map(missionIndexEntry)];
  const mAssets = missionAssets();
  add({
    path: "/practice/playlist/",
    title: "Practice playlist",
    description: "A practice playlist from your teacher. Your progress stays on this device.",
    navKey: "practice",
    crumbs: [crumb("Practice", "/practice/"), crumb("Playlist", "/practice/playlist/")],
    body: playlistPage(),
    scripts: ["/lp/assets/playlist.js"],
    data: { "sets-index": data.setsIndex },
    noindex: true,
  });
  add({
    path: "/practice/my-practice/",
    title: "My practice",
    description:
      "Every practice set you finished on this device, ready to print for your teacher. The list stays on your device.",
    navKey: "practice",
    crumbs: [crumb("Practice", "/practice/"), crumb("My practice", "/practice/my-practice/")],
    body: myPracticePage(),
    scripts: ["/lp/assets/my-practice.js"],
    data: { "sets-index": data.setsIndex },
  });
  for (const c of CLUSTERS) {
    const ns = nextStepData(data.missions, c);
    add({
      path: `/practice/${c.slug}/`,
      title: `${c.label} practice`,
      description: `WIDA ACCESS practice for ${c.label.toLowerCase()}: listening, reading, speaking and writing.`,
      navKey: "practice",
      crumbs: [crumb("Practice", "/practice/"), crumb(c.label, `/practice/${c.slug}/`)],
      hero: clusterHero(c),
      body: clusterPage(data, c, nextStepPanel(data.missions, c)),
      ...(ns
        ? {
            scripts: [mAssets.entry],
            styles: [mAssets.style],
            data: {
              "next-step-data": ns,
              "sets-index": data.setsIndex.filter((s) => s.c === c.slug),
            },
          }
        : {}),
    });
    for (const m of data.missions.filter((x) => x.cluster === c.slug)) {
      add({
        path: missionPath(m),
        title: `${m.title.en} · Language mission ${c.short}`,
        description: m.card.en,
        navKey: "practice",
        crumbs: [
          crumb("Practice", "/practice/"),
          crumb(c.label, `/practice/${c.slug}/`),
          { label: m.title.en, href: missionPath(m) },
        ],
        hero: missionHero(m),
        body: `${missionPage(m)}${missionStrategiesBlock(m.id, data.strategies, i18n)}`,
        scripts: [mAssets.script],
        styles: [mAssets.style],
        data: { "mission-data": missionClientData(m, c), "sets-index": data.setsIndex },
        jsonld: {
          "@context": "https://schema.org",
          "@type": "LearningResource",
          name: m.title.en,
          description: m.card.en,
          learningResourceType: "Practice activity",
          educationalLevel: c.label,
          inLanguage: "en",
          isAccessibleForFree: true,
          teaches: m.skill.en,
          url: `${SITE.origin}${missionPath(m)}`,
        },
      });
      searchIndex.push({
        k: "practice",
        t: m.title.en,
        u: missionPath(m),
        d: m.card.en,
        g: m.cluster,
        klu: m.klu,
      });
    }
    for (const d of DOMAINS) {
      add({
        path: `/practice/${c.slug}/${d.slug}/`,
        title: `${d.label} · ${c.label}`,
        description: `${d.label} practice sets for ${c.label.toLowerCase()}, tiered from levels 1–2 to level 5.`,
        navKey: "practice",
        crumbs: [
          crumb("Practice", "/practice/"),
          crumb(c.label, `/practice/${c.slug}/`),
          crumb(d.label, `/practice/${c.slug}/${d.slug}/`),
        ],
        hero: domainHero(c, d),
        body: domainPage(data, c, d),
        styles: d.slug === "speaking" ? [speakingCss()] : [],
      });
      searchIndex.push({
        k: "practice",
        t: `${d.label} practice, ${c.label}`,
        u: `/practice/${c.slug}/${d.slug}/`,
        d: d.verb,
        g: c.slug,
        dom: d.slug,
      });
    }
  }
  for (const s of data.practice) {
    const c = CLUSTERS.find((x) => x.slug === s.cluster);
    const d = DOMAINS.find((x) => x.slug === s.domain);
    const levels = [...new Set((s.items || s.tasks).map((x) => x.pl))];
    add({
      path: setPath(s),
      title: `${s.title} · ${d.label} ${c.short}`,
      description: s.summary,
      navKey: "practice",
      crumbs: [
        crumb("Practice", "/practice/"),
        crumb(c.label, `/practice/${c.slug}/`),
        crumb(d.label, `/practice/${c.slug}/${d.slug}/`),
        crumb(s.title, setPath(s)),
      ],
      hero: setHero(s),
      body: setPage(s, data),
      scripts: [
        "/lp/assets/practice.js",
        "/lp/assets/wordlab.js",
        ...(s.items ? ["/lp/assets/retell.js"] : []),
        ...vizAssets(s).scripts,
      ],
      styles: [
        "/lp/assets/wordlab.css",
        ...(s.items ? [retellCss()] : []),
        ...vizAssets(s).styles,
        ...(s.domain === "speaking" ? [speakingCss()] : []),
      ],
      data: {
        "set-data": setClientData(s),
        "wordlab-data": buildWordLab(s, data.pictures),
        ...(s.items ? { "retell-data": retellData(s, data.pictures) } : {}),
        ...vizAssets(s).data,
        "lp-words": wordEntries(setGlossary(s), data.pictures, s.id),
      },
      mic: s.domain === "speaking" || s.domain === "listening", // listening: Class voices record the script
      jsonld: {
        "@context": "https://schema.org",
        "@type": "LearningResource",
        name: s.title,
        description: s.summary,
        learningResourceType: "Practice activity",
        educationalLevel: c.label,
        inLanguage: "en",
        isAccessibleForFree: true,
        teaches: `${ELD[s.eld]} (${s.klu})`,
        url: `${SITE.origin}${setPath(s)}`,
      },
    });
    searchIndex.push({
      k: "practice",
      t: s.title,
      u: setPath(s),
      d: s.summary,
      g: s.cluster,
      dom: s.domain,
      a: s.contentArea,
      pl: levels,
      klu: s.klu,
    });
  }

  // Tools
  add({
    path: "/tools/",
    title: "Teacher Tools",
    description:
      "Free classroom tools for teachers of multilingual learners: Game Maker, Activity Builder, sentence frames, scaffolds, ACCESS score interpreter and more.",
    navKey: "tools",
    crumbs: [crumb("Teacher Tools", "/tools/")],
    hero: tp.toolsHero(),
    body: tp.toolsHome(data),
    styles: ["/lp/assets/strategies/workspace-polish.css"],
  });
  for (const tool of data.tools.tools) {
    add({
      path: `/tools/${tool.slug}/`,
      title: tool.title,
      description: tool.summary,
      navKey: "tools",
      crumbs: [crumb("Teacher Tools", "/tools/"), crumb(tool.title, `/tools/${tool.slug}/`)],
      hero: tp.toolHero(tool),
      body: TOOL_RENDER[tool.slug](tool, data),
      scripts: [`/lp/assets/tools/${tool.slug}.js`],
      styles: ["/lp/assets/strategies/workspace-polish.css"],
      mic: tool.slug === "readiness-kit",
      data:
        tool.slug === "frame-generator" ||
        tool.slug === "warm-ups" ||
        tool.slug === "scaffold-generator"
          ? { banks: data.banks }
          : tool.slug === "playlist-maker"
            ? { "sets-index": data.setsIndex }
            : undefined,
    });
    searchIndex.push({ k: "tool", t: tool.title, u: `/tools/${tool.slug}/`, d: tool.summary });
  }
  add({
    path: "/tools/game-maker/play/",
    title: "Play a game",
    description: "Play a game made with The Language Page Game Maker.",
    navKey: "tools",
    crumbs: [
      crumb("Teacher Tools", "/tools/"),
      crumb("Game Maker", "/tools/game-maker/"),
      crumb("Play", "/tools/game-maker/play/"),
    ],
    body: tp.gamePlayPage(),
    scripts: ["/lp/assets/tools/game-play.js"],
    noindex: true,
  });

  // Owner report on anonymous activity counts: noindex, not in the navigation, key-gated data (functions/api/signals).
  add({
    path: "/tools/activity-signals/",
    title: "Activity signals",
    description: "Owner report on anonymous activity counts.",
    navKey: "tools",
    crumbs: [
      crumb("Teacher Tools", "/tools/"),
      crumb("Activity signals", "/tools/activity-signals/"),
    ],
    hero: signalsReportHero(),
    body: signalsReportPage(),
    scripts: ["/lp/assets/tools/activity-signals.js"],
    noindex: true,
  });

  // Content + Language
  add({
    path: "/content/",
    title: "Content + Language",
    description:
      "Math, science, ELA and social studies lessons with WIDA language demands, frames in three proficiency bands, vocabulary and activities.",
    navKey: "content",
    crumbs: [crumb("Content + Language", "/content/")],
    hero: contentHero(),
    body: contentHome(data),
  });
  for (const a of AREAS) {
    const units = data.units.filter((u) => u.area === a.slug);
    if (!units.length) continue;
    add({
      path: `/content/${a.slug}/`,
      title: `${a.label} · Content + Language`,
      description: `${a.label} units with language demands mapped to ${a.eld}.`,
      navKey: "content",
      crumbs: [crumb("Content + Language", "/content/"), crumb(a.label, `/content/${a.slug}/`)],
      hero: areaHero(a),
      body: areaPage(data, a),
    });
    for (const g of [...new Set(units.map((u) => u.grade))]) {
      add({
        path: `/content/${a.slug}/grade-${g}/`,
        title: `${gradeName(g)} ${a.label}`,
        description: `${gradeName(g)} ${a.label} units with language objectives, frames and vocabulary.`,
        navKey: "content",
        crumbs: [
          crumb("Content + Language", "/content/"),
          crumb(a.label, `/content/${a.slug}/`),
          crumb(`${gradeName(g)}`, `/content/${a.slug}/grade-${g}/`),
        ],
        hero: gradeHero(a, g, units.filter((u) => u.grade === g).length),
        body: gradePage(data, a, g),
      });
    }
  }
  for (const u of data.units) {
    const a = AREAS.find((x) => x.slug === u.area);
    const words = wordEntries(u.vocabulary, data.pictures, u.id);
    add({
      path: unitPath(u),
      title: `${u.title} · ${gradeName(u.grade)} ${a.label}`,
      description: u.summary,
      navKey: "content",
      crumbs: [
        crumb("Content + Language", "/content/"),
        crumb(a.label, `/content/${a.slug}/`),
        crumb(`${gradeName(u.grade)}`, `/content/${a.slug}/grade-${u.grade}/`),
        crumb(u.title, unitPath(u)),
      ],
      hero: unitHero(u),
      body: unitPage(u, words),
      data: { "lp-words": words },
      jsonld: {
        "@context": "https://schema.org",
        "@type": "LearningResource",
        name: u.title,
        description: u.summary,
        educationalLevel: `${gradeName(u.grade)}`,
        learningResourceType: "Lesson plan",
        isAccessibleForFree: true,
        educationalAlignment: [
          {
            "@type": "AlignmentObject",
            alignmentType: "teaches",
            educationalFramework: u.standard.framework,
            targetName: u.standard.code,
          },
          {
            "@type": "AlignmentObject",
            alignmentType: "teaches",
            educationalFramework: "WIDA ELD Standards Framework 2020",
            targetName: u.eld,
          },
        ],
        url: `${SITE.origin}${unitPath(u)}`,
      },
    });
    searchIndex.push({
      k: "content",
      t: u.title,
      u: unitPath(u),
      d: `${u.summary} ${u.standard.code}. ${u.vocabulary.map((v) => v.term).join(", ")}`,
      x: `${u.vocabulary
        .map((v) => v.es)
        .filter(Boolean)
        .join(
          ", ",
        )}. vocabulary key words${u.vocabulary.some((v) => v.cognate) ? " cognates" : ""}`,
      a: a.label,
      g: u.grade <= 3 ? "grades-2-3" : u.grade <= 5 ? "grades-4-5" : "grades-6-8",
      klu: u.klu,
    });
  }

  // ACCESS guide
  add({
    path: "/access-guide/",
    title: "ACCESS Guide",
    description:
      "Plain-language help with the WIDA ACCESS test for teachers, students and families.",
    navKey: "guide",
    crumbs: [crumb("ACCESS Guide", "/access-guide/")],
    hero: guideHero(),
    body: guideHome(),
  });
  searchIndex.push({
    k: "guide",
    t: "ACCESS Guide",
    u: "/access-guide/",
    d: "Plain-language help with the WIDA ACCESS test for teachers, students and families.",
  });
  const chapterDescription = {
    "what-is-access":
      "The four domains, grade clusters, proficiency levels 1–6, composite scores and the online test format.",
    scores: "What WIDA ACCESS proficiency levels and composite scores mean, in plain language.",
    "test-day": "Device checks, practice screens and calm routines for WIDA ACCESS test day.",
    families: "What the WIDA ACCESS test is and how families can help, in English and Spanish.",
  };
  for (const [i, ch] of CHAPTERS.entries()) {
    add({
      path: ch.href,
      title: ch.title,
      description: chapterDescription[ch.key],
      navKey: "guide",
      crumbs: [crumb("ACCESS Guide", "/access-guide/"), crumb(ch.title, ch.href)],
      hero: chapterHero(ch, i),
      body: guideShell(ch.key, ch.body(data)),
      ...LUMA_ASSETS,
    });
    searchIndex.push({ k: "guide", t: ch.title, u: ch.href, d: chapterDescription[ch.key] });
  }

  // Family Resources Hub & Grade-Level Conference Support Sheet
  add({
    path: "/access-guide/families/resources/",
    title: "Family Resources · Recursos para familias",
    description:
      "Organized, grade-level family resources for K–8: family-teacher conference reference sheets, subject guides, calm home routines, teacher message templates, school terms, and multilingual family rights.",
    navKey: "guide",
    crumbs: [
      crumb("ACCESS Guide", "/access-guide/"),
      crumb("For families", "/access-guide/families/"),
      { label: "Family Resources", href: "/access-guide/families/resources/", i18n: "fr.crumb" },
    ],
    hero: familyResourcesHero(),
    body: familyResourcesPage(data),
    scripts: [
      "/lp/assets/family-resources.js",
      "/lp/assets/family-drawing.js",
      ...LUMA_ASSETS.scripts,
    ],
    styles: LUMA_ASSETS.styles,
  });
  searchIndex.push({
    k: "guide",
    t: "Family Resources · Recursos para familias",
    u: "/access-guide/families/resources/",
    d: "Grade-level family resources for K–8: conference supports, subject guides, home routines, teacher messages, school terms, and family rights.",
  });

  add({
    path: "/access-guide/families/conference-guide/",
    title: "Family–Teacher Conference Kit · Kit para la conferencia",
    description:
      "Family–teacher conference kit for K–8 families: grade-level questions for the teacher, i-Ready scores and class grades with what they mean, photos of report cards and other papers, notes for each teacher during the meeting, questions to talk through with your child, and a plan with calendar reminders. English, Spanish, or both. Phone, print, or Word. Private on your device.",
    navKey: "guide",
    crumbs: [
      crumb("ACCESS Guide", "/access-guide/"),
      crumb("For families", "/access-guide/families/"),
      { label: "Family Resources", href: "/access-guide/families/resources/", i18n: "fr.crumb" },
      {
        label: "Conference Kit",
        href: "/access-guide/families/conference-guide/",
        i18n: "fr.conf.crumb",
      },
    ],
    hero: conferenceGuideHero(),
    body: conferenceGuidePage(data),
    data: { "cn-data": conferenceGuideData(data), "cn-scores": conferenceScoresData() },
    scripts: ["/lp/assets/family-resources.js", ...LUMA_ASSETS.scripts],
    styles: LUMA_ASSETS.styles,
  });
  searchIndex.push({
    k: "guide",
    t: "Family–Teacher Conference Kit",
    u: "/access-guide/families/conference-guide/",
    d: "Pictures, questions for the teacher, i-Ready scores and grades, grade-level questions to talk through with your child, and a plan to bring to a conference. Phone, PDF, or Word.",
  });

  add({
    path: "/access-guide/families/ai-help/",
    title: "Supporting your student with AI · Apoyar a su estudiante con IA",
    description:
      "How families can use AI like Gemini to help with homework in any subject without it doing the thinking: a simple rule, a copy-and-paste prompt builder, three quick checks, and a family agreement. English and Spanish. Private on your device.",
    navKey: "guide",
    crumbs: [
      crumb("ACCESS Guide", "/access-guide/"),
      crumb("For families", "/access-guide/families/"),
      { label: "Family Resources", href: "/access-guide/families/resources/", i18n: "fr.crumb" },
      {
        label: "Supporting your student with AI",
        href: "/access-guide/families/ai-help/",
        i18n: "fr.ai.crumb",
      },
    ],
    hero: aiSupportHero(),
    body: aiSupportPage(data.aiSupport),
    data: { "ai-data": aiSupportClientData(data.aiSupport) },
    scripts: ["/lp/assets/family-resources.js", "/lp/assets/ai-support.js", ...LUMA_ASSETS.scripts],
    styles: LUMA_ASSETS.styles,
  });

  // Teach-Back Postcard family view (docs/teach-back-echo.md). The postcard itself is in the URL fragment, never sent.
  add({
    path: "/family/postcard/",
    title: "A postcard from school · Una postal de la escuela",
    description:
      "A Teach-Back Postcard: three words, one sentence and a three-minute routine your child teaches you at home, in English and Spanish. Optional, not homework. Nothing you tap leaves this device.",
    navKey: "guide",
    crumbs: [
      crumb("ACCESS Guide", "/access-guide/"),
      crumb("For families", "/access-guide/families/"),
      { label: "Postcard", href: "/family/postcard/", i18n: "pc.crumb" },
    ],
    hero: postcardHero(),
    body: postcardPage(data),
    scripts: ["/lp/assets/teachback/family.js", "/lp/assets/teachback/suggest.js"],
    styles: ["/lp/assets/teachback/teachback.css"],
  });

  // Language at home: optional family explainers (shared source: assets/family-explainers/).
  add({
    path: "/access-guide/families/language-at-home/",
    title: "Language at home · El idioma en casa",
    description:
      "Two short, optional guides for families: five-minute language routines for home in any language, and how speaking, listening, reading and writing help each other. Tap to try. English and Spanish. No account.",
    navKey: "guide",
    crumbs: [
      crumb("ACCESS Guide", "/access-guide/"),
      crumb("For families", "/access-guide/families/"),
      { label: "Family Resources", href: "/access-guide/families/resources/", i18n: "fr.crumb" },
      { label: "Language at home", href: "/access-guide/families/language-at-home/" },
    ],
    hero: familyExplainersHero(),
    body: familyExplainersPage(),
    scripts: ["/assets/family-explainers/player.js"],
    styles: ["/assets/family-explainers/explainers.css"],
  });
  searchIndex.push({
    k: "guide",
    t: "Language at home",
    u: "/access-guide/families/language-at-home/",
    d: "Five-minute language routines for home, in any language, and how speaking, listening, reading and writing help each other. Optional, English and Spanish.",
  });

  // Luma, the family guide, on its own page: the immersive full-screen view (lp/assets/luma, docs in LUMA.md).
  add({
    path: "/access-guide/families/luma/",
    title: "Luma, your family guide · Luma, su guía para familias",
    description:
      "Luma is a free family guide for The Language Page: ask in English or Spanish, get help supporting your child, practice English for school and daily life, and understand ESOL and the WIDA ACCESS test. No account, and your settings stay on your device.",
    navKey: "guide",
    crumbs: [
      crumb("ACCESS Guide", "/access-guide/"),
      crumb("For families", "/access-guide/families/"),
      { label: "Luma", href: "/access-guide/families/luma/" },
    ],
    body: lumaPage(),
    ...LUMA_ASSETS,
  });
  searchIndex.push({
    k: "guide",
    t: "Luma, your family guide",
    u: "/access-guide/families/luma/",
    d: "Ask Luma in English or Spanish: help your child, practice English for real life, and understand school, ESOL and WIDA ACCESS.",
  });
  searchIndex.push({
    k: "guide",
    t: "Supporting your student with AI",
    u: "/access-guide/families/ai-help/",
    d: "A simple, any-subject guide for families: how to use AI like Gemini for homework help, a prompt builder, three quick checks, and a family agreement.",
  });

  // About
  add({
    path: "/about/",
    title: "About",
    description: "The mission of The Language Page and who makes it.",
    navKey: "about",
    crumbs: [crumb("About", "/about/")],
    hero: aboutHero(),
    body: about(),
  });
  add({
    path: "/about/how-we-make-this/",
    title: "How we make this",
    description:
      "How The Language Page practice is made, what has and has not been reviewed, where AI is used, and what practice here cannot tell you.",
    navKey: "about",
    crumbs: [crumb("About", "/about/"), crumb("How we make this", "/about/how-we-make-this/")],
    hero: editorialHero(),
    body: editorial(data),
  });
  add({
    path: "/about/privacy/",
    title: "Privacy",
    description:
      "No account needed. Teachers may sign in to keep their weeks. The Language Page keeps anonymous counts of how activities are used, which you can turn off. Apart from questions to the guides, what you type stays on your device.",
    navKey: "about",
    crumbs: [crumb("About", "/about/"), crumb("Privacy", "/about/privacy/")],
    hero: privacyHero(),
    body: privacy(),
  });
  add({
    path: "/about/accessibility/",
    title: "Accessibility",
    description: "How The Language Page supports every learner, and how we test it.",
    navKey: "about",
    crumbs: [crumb("About", "/about/"), crumb("Accessibility", "/about/accessibility/")],
    hero: accessibilityHero(),
    body: accessibility(),
  });
  searchIndex.push(
    {
      k: "guide",
      t: "How we make this",
      u: "/about/how-we-make-this/",
      d: "Methodology, what has been reviewed, where AI is used, and what practice here cannot tell you.",
    },
    {
      k: "guide",
      t: "Privacy",
      u: "/about/privacy/",
      d: "No account needed; teacher sign-in is optional. Anonymous activity counts you can turn off. Apart from questions to the guides, what you type stays on your device.",
    },
    {
      k: "guide",
      t: "Accessibility",
      u: "/about/accessibility/",
      d: "Display settings, read-aloud, keyboard use and how we test.",
    },
  );

  add({
    path: "/search/",
    title: "Search",
    description:
      "Search practice sets, teacher tools, content units and guides on The Language Page.",
    navKey: "",
    crumbs: [crumb("Search", "/search/")],
    hero: searchHero(),
    body: searchPage(),
    scripts: ["/lp/assets/search.js"],
  });
  add({
    path: "/styleguide/",
    title: "Style guide",
    description: "Design tokens and components for The Language Page.",
    navKey: "",
    crumbs: [crumb("Style guide", "/styleguide/")],
    hero: styleguideHero(),
    body: styleguide(),
    scripts: ["/lp/assets/styleguide.js"],
    noindex: true,
  });

  strategyPages(data.strategies, i18n, { add, push: (e) => searchIndex.push(e) });
  practiceLessonPages(i18n, { add, push: (e) => searchIndex.push(e) });
  practicePackPages(i18n, { add, push: (e) => searchIndex.push(e) });

  return {
    pages,
    searchIndex: completeSearchIndex(searchIndex, data.searchAliases),
    routes,
    unitsForTools: data.units.map(unitToolData),
  };
}
