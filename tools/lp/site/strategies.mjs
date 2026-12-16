// Strategy Studio (/strategies/): a teacher workspace for multilingual learners. Static pages for every strategy,
// module and reference page; tool pages (My Class, planner, goals...) are static shells their module scripts fill.
// Content: tools/lp/data/strategies/** (validated by tools/lp/strategies/schema.mjs). UI strings: i18n/strategies.json.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { organizerHtml } from "../../../lp/assets/strategies/organizer.js";
import { loadPacks } from "../packs/load.mjs";
import { packErrors } from "../packs/validate.mjs";
import {
  validateCatalog,
  validateForms,
  validateHomeActivities,
  validateLetters,
  validateModules,
  validateSupports,
} from "../strategies/schema.mjs";
import { accountBody } from "./account-page.mjs";
import { curriculumBody } from "./curriculum-page.mjs";
import { lessonPages, sampleData } from "./lessons.mjs";
import {
  isDraft,
  isStudentKey,
  packCatalogBody,
  packStudentBody,
  packTeacherBody,
  studentPath,
  teacherPath,
} from "./packs.mjs";
import { esc, hashFile, html, raw } from "./util.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const ASSET_DIR = path.join(ROOT, "lp/assets/strategies");
export const BASE = "/strategies/";
/** Local review build: adds draft packs and the membership page, both marked. Never set for a committed build. */
export const PREVIEW = process.env.LP_PREVIEW === "1";
/** The packs this build may publish: only those with a person's approval of the exact text, unless previewing. */
export function packsForBuild() {
  const errors = packErrors(ROOT);
  if (errors.length)
    throw new Error(`Packs invalid (${errors.length}):\n  ${errors.slice(0, 20).join("\n  ")}`);
  return loadPacks(ROOT, { preview: PREVIEW });
}
const ver = (f) => {
  try {
    return hashFile(path.join(ASSET_DIR, f));
  } catch {
    return "0";
  }
};
const js = (f) => `/lp/assets/strategies/${f}?v=${ver(f)}`;

/**
 * Every module a page script imports, as the URLs the browser will request, so the page can list them up front and the
 * browser fetches the whole graph in parallel instead of one import at a time. Only static `from "…"` imports count;
 * the export bundle is a lazy import() and stays out.
 */
function moduleGraph(entry) {
  const seen = new Set();
  const walk = (url) => {
    const file = path.join(ROOT, url.replace(/^\//, ""));
    if (!fs.existsSync(file)) return;
    for (const m of fs
      .readFileSync(file, "utf8")
      .matchAll(/^\s*(?:import|export)\b[^;]*?\bfrom\s+"([^"]+)"/gm)) {
      const dep = m[1].startsWith("/")
        ? m[1]
        : path.posix.normalize(path.posix.join(path.posix.dirname(url), m[1]));
      if (!dep.endsWith(".js") || seen.has(dep)) continue;
      seen.add(dep);
      walk(dep);
    }
  };
  walk(entry);
  return [...seen];
}
const pageScripts = (name) => [
  js(`pages/${name}.js`),
  ...moduleGraph(`/lp/assets/strategies/pages/${name}.js`),
];
export const STUDIO_CSS = () => js("studio.css");

/** Fail the build on any content error, with every message. */
export function assertStrategyData(sd) {
  const missionIds = new Set(sd.missions.map((m) => m.id));
  const slugs = new Set(sd.activities.map((a) => a.slug));
  const errs = [
    ...validateCatalog(sd.activities, sd.taxonomy, { missionIds }),
    ...validateModules(sd.modules, sd.taxonomy, slugs, sd.pathways),
    ...validateSupports(sd.supports, sd.taxonomy),
    ...validateLetters(sd.letters),
    ...validateForms(sd.forms),
    ...validateHomeActivities(sd.homeActivities, sd.taxonomy),
  ];
  if (errs.length)
    throw new Error(
      `Strategy Studio content invalid (${errs.length}):\n  ${errs.slice(0, 40).join("\n  ")}`,
    );
}

/* ---------- i18n per page ---------- */

// Page scripts keep their strings in one fragment per area (tools/lp/data/i18n/ss-<area>.json). A page embeds only the
// shared Strategy Studio strings plus its own area's, so no page carries the other areas' text.
const AREAS = [
  "ws",
  "cls",
  "pln",
  "fam",
  "act",
  "lsn",
  "find",
  "week",
  "pack",
  "cur",
  "acct",
  "bun",
];
const AREA_KEYS = Object.fromEntries(
  AREAS.map((a) => {
    const f = path.join(ROOT, "tools/lp/data/i18n", `ss-${a}.json`);
    return [
      a,
      new Set(fs.existsSync(f) ? Object.keys(JSON.parse(fs.readFileSync(f, "utf8")).strings) : []),
    ];
  }),
);
const PAGE_AREA = {
  workspace: "ws",
  library: "ws",
  compare: "ws",
  insights: "ws",
  class: "cls",
  snapshot: "cls",
  groups: "cls",
  planner: "pln",
  writing: "pln",
  goals: "pln",
  letters: "fam",
  forms: "fam",
  export: "fam",
  modules: "fam",
  module: "fam",
  families: "fam",
  activity: "act",
  lesson: "lsn",
  "lesson-play": "lsn-play",
  find: "find",
  start: "week",
  week: "week",
  packs: "pack",
  pack: "pack",
  curriculum: "cur",
  account: "acct",
  downloads: "bun",
};
const PLAY_KEYS = new Set(
  [
    "more",
    "grade",
    "allPractice",
    "noscript",
    "sampleNote",
    "home",
    "homeNote",
    "playTitle",
    "playDesc",
  ].map((k) => `ss.lsn.${k}`),
);
/** The i18n strings a Strategy Studio page embeds: everything outside other areas' fragments. */
export function stringsForPage(all, script) {
  // A student's lesson page carries only the handful of lesson strings its own markup uses, and no teacher text.
  if (script === "lesson-play")
    return Object.fromEntries(
      Object.entries(all).filter(([k]) => !k.startsWith("ss.") || PLAY_KEYS.has(k)),
    );
  if (script === "pk-student")
    return Object.fromEntries(
      Object.entries(all).filter(([k]) => !k.startsWith("ss.") || isStudentKey(k)),
    );
  const own = PAGE_AREA[script];
  const drop = AREAS.filter((a) => a !== own).map((a) => AREA_KEYS[a]);
  return Object.fromEntries(Object.entries(all).filter(([k]) => !drop.some((set) => set.has(k))));
}
/** The page script's name (pages/<name>.js) a page loads, which picks its i18n area; "none" for script-free pages. */
const scriptName = (scripts = []) =>
  scripts.map((u) => /\/pages\/([a-z-]+)\.js/.exec(u)?.[1]).find(Boolean) || "none";

/* ---------- derived data ---------- */

const label = (list, id, l = "en") => list.find((x) => x.id === id)?.[l] ?? id;
const overlap = (a, b) => a.min <= b.max && b.min <= a.max;

/** Missions that practise what a strategy teaches: same grade range, a shared domain and a shared Key Language Use. */
export function missionsFor(a, missions, limit = 3) {
  return missions
    .filter((m) => overlap(a.gradeBand, m.grades) && m.domains.some((d) => a.domains.includes(d)))
    .map((m) => ({
      m,
      s:
        (m.domains.includes(a.domains[0]) ? 2 : 1) +
        (m.keyUses.some((k) => a.keyLanguageUses.includes(k)) ? 2 : 0),
    }))
    .filter((x) => x.s >= 3)
    .sort((x, y) => y.s - x.s || x.m.id.localeCompare(y.m.id))
    .slice(0, limit)
    .map((x) => x.m);
}
/** Strategies to teach before a mission: primary domain in the mission, a shared KLU, overlapping grades. */
export function strategiesForMission(m, activities, limit = 4) {
  return activities
    .filter(
      (a) =>
        overlap(a.gradeBand, m.grades) &&
        m.domains.includes(a.domains[0]) &&
        a.keyLanguageUses.some((k) => m.keyUses.includes(k)),
    )
    .sort(
      (x, y) =>
        (x.format === "routine" ? 0 : 1) - (y.format === "routine" ? 0 : 1) ||
        x.slug.localeCompare(y.slug),
    )
    .slice(0, limit)
    .map((a) => ({
      slug: a.slug,
      title: a.title,
      domain: a.domains[0],
      href: `${BASE}${a.slug}/`,
    }));
}
/** Practice Lab and front-layer practice pages for a strategy's grades and primary domain. */
export function practiceFor(a) {
  const d = a.domains[0].toLowerCase();
  const out = [];
  if (a.gradeBand.min <= 3) out.push({ href: "/practice/early-primary/", key: "ss.prac.early" });
  for (const [min, max, slug] of [
    [2, 3, "grades-2-3"],
    [4, 5, "grades-4-5"],
    [6, 8, "grades-6-8"],
  ])
    if (overlap(a.gradeBand, { min, max }))
      out.push({ href: `/practice/${slug}/${d}/`, key: `ss.prac.${slug}`, domain: a.domains[0] });
  return out.slice(0, 3);
}

/** The compact catalog row the browser filters, ranks and compares. */
export function indexRow(a, tax) {
  return {
    slug: a.slug,
    title: a.title,
    objective: a.objective,
    practice: a.practice,
    practiceLabel: label(tax.practices, a.practice),
    sub: a.subStrand,
    subLabel:
      tax.practices.find((p) => p.id === a.practice)?.subStrands.find((s) => s.id === a.subStrand)
        ?.en ?? a.subStrand,
    domains: a.domains,
    g: [a.gradeBand.min, a.gradeBand.max],
    klu: a.keyLanguageUses,
    best: a.lessonFit.bestUsedAs,
    also: a.lessonFit.alsoGreatFor || [],
    focus: a.focus,
    format: a.format,
    minutes: [a.minutes.min, a.minutes.max],
    grouping: a.grouping,
    prep: a.prepLevel,
    wr: a.writingRoutine,
    tags: [a.purpose, ...a.focus, a.writingRoutine || ""].join(" "),
  };
}

/** Files the browser reads (written under lp/assets/strategies/ by build-site). */
export function strategyFiles(sd) {
  const files = new Map();
  const index = sd.activities.map((a) => indexRow(a, sd.taxonomy));
  files.set("assets/strategies/index.json", `${JSON.stringify(index)}\n`);
  for (const a of sd.activities) {
    const { $comment, ...rest } = a;
    files.set(
      `assets/strategies/data/${a.slug}.json`,
      `${JSON.stringify({ ...rest, missions: missionsFor(a, sd.missions).map((m) => ({ id: m.id, href: m.href, title: m.title })), practiceLinks: practiceFor(a) })}\n`,
    );
  }
  files.set(
    "assets/strategies/mission-links.json",
    `${JSON.stringify(Object.fromEntries(sd.missions.map((m) => [m.id, strategiesForMission(m, sd.activities)])))}\n`,
  );
  files.set(
    "assets/strategies/reference.json",
    `${JSON.stringify({ taxonomy: sd.taxonomy, supports: sd.supports, letters: sd.letters, forms: sd.forms, homeActivities: sd.homeActivities, modules: sd.modules.map((m) => ({ id: m.id, kind: m.kind, minutes: m.minutes, title: m.title, selfCheck: m.selfCheck })), pathways: sd.pathways })}\n`,
  );
  return files;
}

/* ---------- shared bits ---------- */

const yrs = (g) => (g.min === g.max ? gradeName(g.min) : `${gradeName(g.min)}–${gradeName(g.max)}`);
const gradeName = (n) => (n === 0 ? "K" : String(n));
const chip = (text, cls = "") => html`<span class="chip${cls ? ` ${cls}` : ""}">${text}</span>`;
const list = (items, tag = "ul") =>
  raw(`<${tag}>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</${tag}>`);

/** A string from the strategies i18n fragment, as an element site.js swaps when the language changes. */
export function makeT(strings) {
  const en = (k) => {
    if (!strings[k]) throw new Error(`strategies: i18n key "${k}" is missing`);
    return strings[k].en;
  };
  const T = (k, tag = "span", attrs = "") =>
    raw(`<${tag} data-i18n="${k}"${attrs ? ` ${attrs}` : ""}>${esc(en(k))}</${tag}>`);
  return { T, en };
}

function appShell(T, id, intro, extra = "") {
  return html`<div class="wrap ss-wrap">
${intro ? T(intro, "p", 'class="at-lede ss-intro"') : ""}
<div class="ss-app ss-app-full" data-ss-app="${id}" aria-live="polite"><p class="muted" data-ss-loading>${T("ss.loading")}</p></div>
${raw(extra)}
<noscript><p class="note">${T("ss.noscript")}</p></noscript>
${privacyLine(T)}
</div>`;
}
const privacyLine = (T) =>
  html`<p class="ss-privacy no-print">${T("ss.privacy.line")} <a href="${BASE}evidence/#privacy">${T("ss.privacy.more")}</a></p>`;

/* ---------- activity page ---------- */

function activityBody(a, sd, T, en) {
  const tax = sd.taxonomy;
  const missions = missionsFor(a, sd.missions);
  const practice = practiceFor(a);
  const subLabel = tax.practices
    .find((p) => p.id === a.practice)
    ?.subStrands.find((s) => s.id === a.subStrand)?.en;
  const review = (l) =>
    a.reviewed[l] ? "" : html` <span class="badge ss-review">${T("ss.review.badge")}</span>`;
  const tier = (k) => html`<section class="ss-tier ss-tier-${k}" aria-labelledby="tier-${k}">
  <h3 id="tier-${k}">${T(`ss.tier.${k}`)} <span class="muted">· ${T("ss.tier.levels")} ${a.scaffolds[k].levels}</span></h3>
  ${list(a.scaffolds[k].tips)}
  <div class="ss-tier-class" data-ss-tier="${k}" hidden></div>
</section>`;
  const ex = (s) => a.understand.contentExamples.find((e) => e.subject === s);
  return html`<div class="wrap ss-wrap ss-activity" data-ss-activity="${a.slug}">
<div class="ss-actions btn-row no-print">
  <button type="button" class="btn secondary" data-ss-save aria-pressed="false">${T("ss.act.save")}</button>
  <button type="button" class="btn secondary" data-ss-plan>${T("ss.act.plan")}</button>
  <a class="btn secondary" href="${BASE}compare/?ids=${a.slug}">${T("ss.act.compare")}</a>
  <button type="button" class="btn secondary" data-ss-print-org>${T("ss.act.print")}</button>
</div>
<div class="ss-plan-pop" data-ss-plan-pop hidden></div>
<dl class="ss-facts">
  <div><dt>${T("ss.f.domains")}</dt><dd>${a.domains.join(", ")}</dd></div>
  <div><dt>${T("ss.f.grades")}</dt><dd>${yrs(a.gradeBand)}</dd></div>
  <div><dt>${T("ss.f.time")}</dt><dd>${a.minutes.min}–${a.minutes.max} min · ${T(`ss.format.${a.format}`)}</dd></div>
  <div><dt>${T("ss.f.klu")}</dt><dd>${a.keyLanguageUses.join(", ")}</dd></div>
  <div><dt>${T("ss.f.fit")}</dt><dd>${label(tax.lessonPhases, a.lessonFit.bestUsedAs)}${a.lessonFit.alsoGreatFor?.length ? `; ${a.lessonFit.alsoGreatFor.map((p) => label(tax.lessonPhases, p)).join(", ")}` : ""}</dd></div>
  <div><dt>${T("ss.f.grouping")}</dt><dd>${a.grouping.map((g) => label(tax.groupings, g)).join(", ")} · ${T("ss.f.prep")} ${T(`ss.prep.${a.prepLevel}`)}</dd></div>
  <div><dt>${T("ss.f.practice")}</dt><dd><a href="${BASE}modules/${a.practice}/">${label(tax.practices, a.practice)}</a> · ${subLabel}</dd></div>
  ${a.writingRoutine ? html`<div><dt>${T("ss.f.writing")}</dt><dd><a href="${BASE}writing/?routine=${a.writingRoutine}">${label(tax.writingRoutines, a.writingRoutine)}</a></dd></div>` : ""}
</dl>
<section class="ss-objectives card" aria-labelledby="obj-h">
  <h2 id="obj-h">${T("ss.obj.title")}</h2>
  <p><strong>${T("ss.obj.content")}</strong> ${a.objective.en}</p>
  <p><strong>${T("ss.obj.language")}</strong> ${a.languageObjective.en}</p>
  <details class="accordion"><summary><span>${T("ss.obj.es")}</span></summary><div class="body" lang="es">
    <p><strong>${a.title.es}</strong>${review("es")}</p><p>${a.objective.es}</p><p>${a.languageObjective.es}</p>
  </div></details>
  <p class="muted">${T("ss.obj.purpose")} ${a.purpose}</p>
</section>
<div class="tabs ss-tabs" data-tabs>
<div role="tablist" aria-label="${en("ss.tabs.label")}" data-i18n-label="ss.tabs.label" class="no-print">
  <button type="button" role="tab" id="t-u" aria-controls="p-u" aria-selected="true">${T("ss.tab.understand")}</button>
  <button type="button" role="tab" id="t-s" aria-controls="p-s" aria-selected="false" tabindex="-1">${T("ss.tab.scaffold")}</button>
  <button type="button" role="tab" id="t-p" aria-controls="p-p" aria-selected="false" tabindex="-1">${T("ss.tab.prepare")}</button>
</div>
<div role="tabpanel" id="p-u" aria-labelledby="t-u" class="ss-panel">
  <p class="ss-blurb">${a.understand.practiceBlurb}</p>
  <div class="grid cols-2">
    <section><h3>${T("ss.u.teacher")}</h3>${list(a.teacherModeling)}</section>
    <section><h3>${T("ss.u.students")}</h3>${list(a.studentActions)}</section>
  </div>
  <h3>${T("ss.u.steps")}</h3>
  <div class="grid cols-3 ss-bda">
    <section><h4>${T("ss.u.before")}</h4>${list(a.understand.before, "ol")}</section>
    <section><h4>${T("ss.u.during")}</h4>${list(a.understand.during, "ol")}</section>
    <section><h4>${T("ss.u.after")}</h4>${list(a.understand.after, "ol")}</section>
  </div>
  <h3>${T("ss.u.examples")}</h3>
  <dl class="ss-examples">${["math", "science", "ela", "social-studies"].map((s) => html`<div><dt>${label(tax.subjects, s)}</dt><dd>${ex(s)?.example ?? ""}</dd></div>`)}</dl>
  <h3>${T("ss.u.why")}</h3>${list(a.understand.mlBenefits)}
</div>
<div role="tabpanel" id="p-s" aria-labelledby="t-s" class="ss-panel" hidden>
  <p class="muted">${T("ss.s.intro")}</p>
  <div class="ss-class-pick no-print" data-ss-class-pick hidden></div>
  ${["high", "moderate", "light"].map(tier)}
  <section class="ss-tier ss-tier-unscored" data-ss-unscored hidden><h3>${T("ss.tier.unscored")}</h3><div data-ss-tier="unscored"></div></section>
  <div class="grid cols-2">
    <section><h3>${T("ss.s.fading")}</h3>${list(a.fading)}</section>
    <section><h3>${T("ss.s.struggle")}</h3>${list(a.ifStruggling)}</section>
  </div>
  <h3>${T("ss.s.extensions")}</h3>${list(a.extensions)}
</div>
<div role="tabpanel" id="p-p" aria-labelledby="t-p" class="ss-panel" hidden>
  <div class="grid cols-2">
    <section><h3>${T("ss.p.materials")}</h3>${list(a.prepare.materials)}</section>
    <section><h3>${T("ss.p.tips")}</h3>${list(a.prepare.quickTips)}</section>
    <section><h3>${T("ss.p.watch")}</h3>${list(a.prepare.watchOutFor)}</section>
    <section><h3>${T("ss.p.evidence")}</h3>${list(a.prepare.evidenceOfSuccess)}</section>
  </div>
  <h3>${T("ss.p.assess")}</h3>${list(a.assessment)}
  <h3>${T("ss.p.organizers")}</h3>
  ${a.organizers.map(
    (o) => html`<section class="ss-org" data-ss-org="${o.id}">
    <div class="btn-row no-print"><strong>${o.name.en}</strong>${review("es")}
      <button type="button" class="btn ghost" data-ss-org-print="${o.id}" data-lang="en">${T("ss.org.printEn")}</button>
      <button type="button" class="btn ghost" data-ss-org-print="${o.id}" data-lang="es">${T("ss.org.printEs")}</button>
      <button type="button" class="btn ghost" data-ss-org-docx="${o.id}">${T("ss.org.docx")}</button>
      <button type="button" class="btn ghost" data-ss-org-copy="${o.id}">${T("ss.org.copy")}</button>
    </div>
    <div class="ss-sheet-wrap">${raw(organizerHtml(o, "en"))}</div>
  </section>`,
  )}
  <section class="ss-generator no-print" aria-labelledby="gen-h"><h3 id="gen-h">${T("ss.gen.title")}</h3><p class="muted">${T("ss.gen.lede")}</p><div data-ss-generator></div></section>
</div>
</div>
<section class="ss-related" aria-labelledby="rel-h">
  <h2 id="rel-h">${T("ss.rel.title")}</h2>
  ${missions.length ? html`<h3>${T("ss.rel.quest")}</h3><ul class="ss-links">${missions.map((m) => html`<li><a href="${m.href}">${T("ss.rel.questGo")} ${typeof m.title === "string" ? m.title : m.title.en}</a></li>`)}</ul>` : ""}
  <h3>${T("ss.rel.lab")}</h3><ul class="ss-links">${practice.map((p) => html`<li><a href="${p.href}">${T(p.key)}${p.domain ? ` · ${p.domain}` : ""}</a></li>`)}<li><a href="/access-practice-lab/">${T("ss.rel.fullLab")}</a></li></ul>
  <h3>${T("ss.rel.similar")}</h3><div data-ss-similar><ul class="ss-links">${sd.activities
    .filter((b) => b.slug !== a.slug && b.subStrand === a.subStrand)
    .slice(0, 4)
    .map((b) => html`<li><a href="${BASE}${b.slug}/">${b.title.en}</a></li>`)}</ul></div>
  <p><a href="${BASE}modules/${a.practice}/">${T("ss.rel.module")}</a></p>
</section>
${privacyLine(T)}
</div>`;
}

/* ---------- library (catalog) ---------- */

function libraryBody(sd, T, en) {
  const tax = sd.taxonomy;
  const facet = (key, title, opts) =>
    html`<fieldset class="ss-facet" data-facet="${key}"><legend>${T(title)}</legend>${opts.map(
      (o) =>
        html`<label class="check"><input type="checkbox" name="${key}" value="${o.id}"> <span>${o.en}</span></label>`,
    )}</fieldset>`;
  return html`<div class="wrap ss-wrap ss-library">
<form class="ss-filters no-print" data-ss-filters role="search" aria-label="${en("ss.lib.filters")}" data-i18n-label="ss.lib.filters">
  <div class="field"><label for="ss-q">${T("ss.lib.search")}</label><input type="search" id="ss-q" name="q" autocomplete="off" placeholder="${en("ss.lib.searchPh")}" data-i18n-placeholder="ss.lib.searchPh"></div>
  <details class="accordion ss-more" open><summary><span>${T("ss.lib.refine")}</span></summary><div class="body ss-facets">
  ${facet("domain", "ss.f.domains", tax.domains)}
  ${facet("grade", "ss.f.grades", tax.gradeBands)}
  ${facet("phase", "ss.f.fit", tax.lessonPhases)}
  ${facet("klu", "ss.f.klu", tax.keyLanguageUses)}
  ${facet("format", "ss.f.format", tax.formats)}
  ${facet("practice", "ss.f.practice", tax.practices)}
  ${facet("focus", "ss.f.focus", tax.focus)}
  </div></details>
  <div class="btn-row"><label class="check"><input type="checkbox" name="show" value="saved"> <span>${T("ss.lib.savedOnly")}</span></label><button type="reset" class="btn ghost">${T("ss.lib.clear")}</button></div>
</form>
<h2 class="visually-hidden">${T("ss.lib.results")}</h2>
<p class="ss-count" data-ss-count role="status">${T("ss.lib.all")} (${sd.activities.length})</p>
<ul class="ss-cards" data-ss-cards>${sd.activities.map(
    (
      a,
    ) => html`<li class="card ss-card" data-slug="${a.slug}"><h3><a class="card-link" href="${BASE}${a.slug}/">${a.title.en}</a></h3>
  <p>${a.objective.en}</p>
  <p class="meta">${chip(a.domains.join(" · "), "teal")} ${chip(`${a.minutes.min}–${a.minutes.max} min`)} ${chip(`Gr ${yrs(a.gradeBand)}`)} ${chip(label(tax.practices, a.practice), "amber")}</p></li>`,
  )}</ul>
<div class="empty" data-ss-empty hidden><p>${T("ss.lib.none")}</p></div>
${privacyLine(T)}
</div>`;
}

/* ---------- workspace landing ---------- */

function workspaceBody(_sd, T, en) {
  const tile = (href, k) =>
    html`<li class="card"><h3><a class="card-link" href="${href}">${T(`ss.ws.${k}`)}</a></h3><p>${T(`ss.ws.${k}.d`)}</p></li>`;
  const block = (k, items) =>
    html`<section class="ss-ws-sec" aria-labelledby="ws-${k}"><h2 id="ws-${k}">${T(`ss.ws.sec.${k}`)}</h2><ul class="grid cols-3 ss-tiles">${items}</ul></section>`;
  return html`<div class="wrap ss-wrap ss-workspace">
<nav class="ss-make no-print" aria-label="${en("ss.ws.make")}">
  <span class="ss-make-label">${T("ss.ws.make")}</span>
  <a href="/strategies/start/">${T("ss.ws.make.start")}</a>
  <a href="/strategies/lesson/">${T("ss.ws.make.lesson")}</a>
  <a href="/strategies/packs/">${T("ss.ws.packs")}</a>
  <a href="/strategies/curriculum/">${T("ss.ws.make.curriculum")}</a>
</nav>
<section class="ss-five card" aria-labelledby="ws-five">
  <h2 id="ws-five">${T("ss.ws.five")}</h2>
  <ol class="ss-five-list" data-ss-five>
    <li><a href="${BASE}class/snapshot/">${T("ss.ws.q1")}</a> <span class="muted" data-ss-a1></span></li>
    <li><a href="${BASE}library/">${T("ss.ws.q2")}</a> <span class="muted" data-ss-a2></span></li>
    <li><a href="${BASE}planner/">${T("ss.ws.q3")}</a> <span class="muted" data-ss-a3></span></li>
    <li><a href="${BASE}goals/">${T("ss.ws.q4")}</a> <span class="muted" data-ss-a4></span></li>
    <li><a href="${BASE}families/">${T("ss.ws.q5")}</a> <span class="muted" data-ss-a5></span></li>
  </ol>
</section>
<form class="ss-quick no-print" action="${BASE}library/" method="get" role="search" aria-label="${en("ss.ws.find")}" data-i18n-label="ss.ws.find">
  <div class="field"><label for="ws-q">${T("ss.ws.find")}</label><input type="search" id="ws-q" name="q" autocomplete="off"></div>
  <button class="btn" type="submit">${T("ss.ws.findGo")}</button>
</form>
<div data-ss-app="workspace" class="ss-app" aria-live="polite"></div>
${block("classes", [tile(`${BASE}class/`, "class"), tile(`${BASE}class/snapshot/`, "snapshot"), tile(`${BASE}groups/`, "groups")])}
${block("strategies", [tile(`${BASE}library/`, "library"), tile(`${BASE}compare/`, "compare"), tile(`${BASE}writing/`, "writing")])}
${block("plan", [tile("/strategies/packs/", "packs"), tile("/strategies/lesson/", "lesson"), tile("/strategies/week/", "weekplan"), tile("/strategies/curriculum/", "curriculum"), tile("/strategies/downloads/", "downloads"), tile("/strategies/account/", "account"), tile(`${BASE}planner/`, "planner"), tile(`${BASE}planner/#week`, "week")])}
${block("monitor", [tile(`${BASE}goals/`, "goals"), tile(`${BASE}insights/`, "insights"), tile(`${BASE}export/`, "export")])}
${block("learn", [tile(`${BASE}modules/`, "modules"), tile(`${BASE}evidence/`, "evidence")])}
${block("family", [tile(`${BASE}letters/`, "letters"), tile(`${BASE}forms/`, "forms"), tile(`${BASE}families/`, "families")])}
${privacyLine(T)}
</div>`;
}

/* ---------- modules (PD academy) ---------- */

function modulesBody(sd, T) {
  const byId = new Map(sd.modules.map((m) => [m.id, m]));
  return html`<div class="wrap ss-wrap">
<p class="note">${T("ss.mod.note")}</p>
<h2>${T("ss.mod.pathways")}</h2>
<ul class="grid cols-3 ss-tiles">${sd.pathways.map(
    (p) =>
      html`<li class="card" data-ss-path="${p.id}"><h3>${p.title.en}</h3><p>${p.audience.en}</p><ol class="ss-path">${p.modules.map((id) => html`<li><a href="${BASE}modules/${id}/">${byId.get(id)?.title.en ?? id}</a> <span class="ss-done" data-ss-done="${id}" hidden>✓</span></li>`)}</ol></li>`,
  )}</ul>
<h2>${T("ss.mod.practice")}</h2>
<ul class="grid cols-3 ss-tiles">${sd.modules.filter((m) => m.kind === "practice").map((m) => modCard(m, T))}</ul>
<h2>${T("ss.mod.topics")}</h2>
<ul class="grid cols-3 ss-tiles">${sd.modules.filter((m) => m.kind === "topic").map((m) => modCard(m, T))}</ul>
<div class="ss-app ss-app-full" data-ss-app="modules"></div>
${privacyLine(T)}
</div>`;
}
const modCard = (m, T) =>
  html`<li class="card"><h3><a class="card-link" href="${BASE}modules/${m.id}/">${m.title.en}</a></h3><p>${m.overview.en[0].split(". ")[0]}.</p><p class="meta">${chip(`${m.minutes} min`)} <span class="ss-done chip teal" data-ss-done="${m.id}" hidden>${T("ss.mod.done")}</span></p></li>`;

function moduleBody(m, sd, T) {
  const acts = m.activities.map((s) => sd.activities.find((a) => a.slug === s)).filter(Boolean);
  return html`<div class="wrap ss-wrap ss-module" data-ss-module="${m.id}">
<p class="note">${T("ss.mod.note")}</p>
<section><h2>${T("ss.mod.overview")}</h2>${m.overview.en.map((p) => html`<p>${p}</p>`)}</section>
<section><h2>${T("ss.mod.why")}</h2>${list(m.why.en)}</section>
<section class="card"><h2>${T("ss.mod.scenario")}</h2><p>${m.scenario.en}</p></section>
<section><h2>${T("ss.mod.worked")}</h2>${list(m.workedExample.en, "ol")}</section>
<section><h2>${T("ss.mod.try")}</h2><ul class="ss-links">${acts.map((a) => html`<li><a href="${BASE}${a.slug}/">${a.title.en}</a> <span class="muted">· ${a.minutes.min}–${a.minutes.max} min</span></li>`)}</ul></section>
<section><h2>${T("ss.mod.check")}</h2><div data-ss-quiz><ol>${m.selfCheck.map((q) => html`<li>${q.prompt.en}<ul>${q.choices.en.map((c) => html`<li>${c}</li>`)}</ul></li>`)}</ol></div></section>
<section><h2>${T("ss.mod.reflect")}</h2>${list(m.reflection.en)}<div data-ss-reflect></div></section>
<section class="card"><h2>${T("ss.mod.task")}</h2><p>${m.task.en}</p></section>
<details class="accordion"><summary><span>${T("ss.obj.es")}</span></summary><div class="body" lang="es"><p><strong>${m.title.es}</strong> <span class="badge ss-review">${T("ss.review.badge")}</span></p>${m.overview.es.map((p) => html`<p>${p}</p>`)}<p>${m.scenario.es}</p><p>${m.task.es}</p></div></details>
<div class="ss-app ss-app-full" data-ss-app="module"></div>
${privacyLine(T)}
</div>`;
}

/* ---------- evidence + privacy ---------- */

function evidenceBody(sd, T) {
  const tax = sd.taxonomy;
  return html`<div class="wrap ss-wrap prose">
<p class="note">${T("ss.ev.note")}</p>
<h2>${T("ss.ev.sources")}</h2>
<ol class="ss-sources">${sd.evidence.sources.map(
    (s) =>
      html`<li id="src-${s.id}"><p>${s.cite} <a href="${s.url}" rel="noopener">${s.url.replace(/^https:\/\//, "")}</a></p><p class="muted">${s.use}</p>${s.practices.length && s.practices[0] !== "*" ? html`<p class="meta">${s.practices.map((p) => chip(label(tax.practices, p)))}</p>` : ""}</li>`,
  )}</ol>
<h2 id="data-types">${T("ss.ev.data")}</h2>
<dl class="ss-datatypes">${["official", "teacher", "estimate", "practice", "predicted"].map((k) => html`<div><dt>${T(`ss.src.${k}`)}</dt><dd>${T(`ss.src.${k}.d`)}</dd></div>`)}</dl>
<h2 id="privacy">${T("ss.ev.privacy")}</h2>
${["p1", "p2", "p3", "p4", "p5", "p6"].map((k) => T(`ss.ev.${k}`, "p"))}
<h2>${T("ss.ev.limits")}</h2>
${["l1", "l2", "l3", "l4"].map((k) => T(`ss.ev.${k}`, "p"))}
</div>`;
}

/* ---------- home activities (family resource center) ---------- */

function familiesBody(sd, T) {
  const bands = [
    ["all", 0, 12],
    ["k2", 0, 2],
    ["g35", 3, 5],
    ["g612", 6, 12],
  ];
  return html`<div class="wrap ss-wrap">
<h2>${T("ss.fam.tools")}</h2>
<ul class="grid cols-3 ss-tiles">
  <li class="card"><h3><a class="card-link" href="${BASE}letters/">${T("ss.ws.letters")}</a></h3><p>${T("ss.ws.letters.d")}</p></li>
  <li class="card"><h3><a class="card-link" href="${BASE}forms/">${T("ss.ws.forms")}</a></h3><p>${T("ss.ws.forms.d")}</p></li>
  <li class="card"><h3><a class="card-link" href="/access-guide/families/resources/">${T("ss.fam.site")}</a></h3><p>${T("ss.fam.site.d")}</p></li>
</ul>
<p class="note">${T("ss.fam.note")}</p>
<h2>${T("ss.fam.home")}</h2>
<div class="ss-app" data-ss-app="families"></div>
${bands.map(([k, min, max]) => {
  const allAges = (h) => h.grades.min === 0 && h.grades.max === 12;
  // Activities for every grade get their own "Any age" section instead of repeating in all three bands.
  const acts = sd.homeActivities.filter((h) =>
    k === "all" ? allAges(h) : !allAges(h) && h.grades.min <= max && h.grades.max >= min,
  );
  return html`<section class="ss-home" aria-labelledby="fam-${k}"><h3 id="fam-${k}">${T(`ss.fam.${k}`)}</h3><ul class="grid cols-2 ss-tiles">${acts.map(
    (h) =>
      html`<li class="card ss-home-card" data-ss-home="${h.id}"><h4>${h.title.en}</h4><p class="meta">${chip(h.domain, "teal")} ${chip(`${h.minutes} min`)}</p>${list(h.steps.en, "ol")}<details class="accordion"><summary><span>Español</span></summary><div class="body" lang="es"><p><strong>${h.title.es}</strong> <span class="badge ss-review">${T("ss.review.badge")}</span></p>${list(h.steps.es, "ol")}</div></details></li>`,
  )}</ul></section>`;
})}
${privacyLine(T)}
</div>`;
}

/* ---------- routes ---------- */

const hero = (_T, en, k, { lede } = {}) => ({
  tone: "harbor",
  mini: true,
  noPrint: true,
  eyebrow: { t: en("ss.name"), k: "ss.name" },
  title: [{ t: en(`${k}.title`), k: `${k}.title` }],
  size: "md",
  lede: lede === false ? null : { t: en(`${k}.lede`), k: `${k}.lede` },
});

/** Every Strategy Studio page. add() is renderAll's page adder; push() adds search entries. */
export function strategyPages(sd, strings, { add: addPage, push }) {
  const add = (p) => addPage({ ...p, i18nScript: scriptName(p.scripts) });
  assertStrategyData(sd);
  const { T, en } = makeT(strings);
  const styles = [STUDIO_CSS(), js("workspace-polish.css")];
  const home = { label: "Strategy Studio", href: BASE, i18n: "ss.name" };
  const tool = (
    seg,
    k,
    script,
    { body, extra, crumbsOver, desc, css = [], data, heading, area, noindex } = {},
  ) => {
    const href = `${BASE}${seg}`;
    const [titleKey, ledeKey] = heading || [`${k}.title`, `${k}.lede`];
    addPage({
      i18nScript: area || script || "none",
      path: href,
      title: en(titleKey),
      description: desc || en(ledeKey),
      navKey: "tools",
      crumbs: crumbsOver || [home, { label: en(titleKey), href, i18n: titleKey }],
      hero: heading
        ? {
            ...hero(T, en, k),
            title: [{ t: en(titleKey), k: titleKey }],
            lede: { t: en(ledeKey), k: ledeKey },
          }
        : hero(T, en, k),
      body: body || appShell(T, script, null, extra),
      scripts: script ? pageScripts(script) : [],
      styles: [...styles, ...css.map(js)],
      ...(data ? { data } : {}),
      ...(noindex ? { noindex } : {}),
      noSignals: true,
    });
    if (noindex) return;
    push({
      k: "tool",
      t: `${en(titleKey)} · Strategy Studio`,
      u: href,
      d: desc || en(ledeKey),
    });
  };

  add({
    path: BASE,
    title: "Strategy Studio",
    description: en("ss.ws.lede"),
    navKey: "tools",
    crumbs: [home],
    hero: {
      ...hero(T, en, "ss.ws"),
      mini: false,
      actions: [
        { label: { t: en("ss.ws.start"), k: "ss.ws.start" }, href: `${BASE}library/` },
        {
          label: { t: en("ss.ws.demo"), k: "ss.ws.demo" },
          href: `${BASE}?demo=1`,
          kind: "secondary",
          attrs: "data-ss-demo-start",
        },
      ],
    },
    body: workspaceBody(sd, T, en),
    scripts: pageScripts("workspace"),
    styles,
    noSignals: true,
  });
  push({ k: "tool", t: "Strategy Studio", u: BASE, d: en("ss.ws.lede") });

  tool("lesson/", "ss.lsn", "lesson", {
    css: ["lesson/player.css", "lesson/paper.css", "lesson/editor.css", "lesson/start.css"],
    data: { "lesson-samples": sampleData() },
  });
  // "This week" and "My week" are one script over the same saved plans; data-page picks the view.
  const week = (view) => ({
    css: ["week.css", "week-empty.css"],
    body: appShell(T, "week")
      .toString()
      .replace('class="wrap ss-wrap"', `class="wrap ss-wrap" data-page="${view}"`),
  });
  tool("start/", "ss.week", "week", {
    ...week("start"),
    heading: ["ss.week.startTitle", "ss.week.startLede"],
  });
  tool("find/", "ss.find", "find", { css: ["week.css"] });
  tool("week/", "ss.week", "week", week("week"));
  tool("curriculum/", "ss.cur", "curriculum", { css: ["cur.css"], body: curriculumBody(T) });
  tool("downloads/", "ss.bun", "downloads", {
    css: ["downloads.css"],
    body: html`<div class="wrap ss-wrap bun">
<p class="visually-hidden" role="status" data-bun-status></p>
<div class="ss-app ss-app-full" data-ss-app="downloads"><p class="muted" data-ss-loading>${T("ss.loading")}</p></div>
<noscript><p class="note">${T("ss.bun.noscript")}</p></noscript>
</div>`,
  });
  tool("account/", "ss.acct", "account", { css: ["acct.css"], body: accountBody(T) });
  const packs = packsForBuild();
  tool("packs/", "ss.pack", packs.length ? "packs" : null, {
    css: ["pack.css", "pack-premium.css"],
    body: packCatalogBody(packs, T, en),
    area: "packs",
  });
  for (const p of packs) {
    const href = teacherPath(p.id);
    const draft = isDraft(p);
    add({
      path: href,
      title: p.title.en,
      description: p.contentObjective.en.slice(0, 155),
      navKey: "tools",
      crumbs: [
        home,
        { label: en("ss.pack.title"), href: `${BASE}packs/`, i18n: "ss.pack.title" },
        { label: p.title.en, href },
      ],
      hero: {
        tone: "harbor",
        mini: true,
        noPrint: true,
        eyebrow: { t: en("ss.pack.title"), k: "ss.pack.title" },
        title: [p.title.en],
        size: "md",
        lede: p.contentObjective.en,
      },
      body: packTeacherBody(p, T, en),
      scripts: pageScripts("pack"),
      styles: [...styles, js("pack.css"), js("pack-premium.css")],
      noSignals: true,
      noindex: draft,
    });
    if (!draft)
      push({
        k: "tool",
        t: `${p.title.en} · weekly pack`,
        u: href,
        d: p.contentObjective.en.slice(0, 140),
      });
  }
  tool("library/", "ss.lib", "library", { body: libraryBody(sd, T, en) });
  tool("compare/", "ss.cmp", "compare");
  tool("planner/", "ss.plan", "planner");
  tool("writing/", "ss.wr", "writing");
  tool("class/", "ss.class", "class");
  tool("class/snapshot/", "ss.snap", "snapshot", {
    crumbsOver: [
      home,
      { label: en("ss.class.title"), href: `${BASE}class/`, i18n: "ss.class.title" },
      { label: en("ss.snap.title"), href: `${BASE}class/snapshot/`, i18n: "ss.snap.title" },
    ],
  });
  tool("groups/", "ss.grp", "groups");
  tool("goals/", "ss.goal", "goals");
  tool("letters/", "ss.let", "letters");
  tool("forms/", "ss.form", "forms");
  tool("export/", "ss.exp", "export");
  tool("insights/", "ss.ins", "insights");
  tool("modules/", "ss.mod", "modules", { body: modulesBody(sd, T) });
  tool("families/", "ss.fam", "families", { body: familiesBody(sd, T) });
  tool("evidence/", "ss.ev", null, { body: evidenceBody(sd, T) });

  for (const m of sd.modules) {
    const href = `${BASE}modules/${m.id}/`;
    add({
      path: href,
      title: m.title.en,
      description: m.overview.en[0].slice(0, 155),
      navKey: "tools",
      crumbs: [
        home,
        { label: en("ss.mod.title"), href: `${BASE}modules/`, i18n: "ss.mod.title" },
        { label: m.title.en, href },
      ],
      hero: {
        tone: "harbor",
        mini: true,
        noPrint: true,
        eyebrow: { t: en("ss.mod.title"), k: "ss.mod.title" },
        title: [m.title.en],
        size: "md",
        lede: `${m.minutes} min`,
      },
      body: moduleBody(m, sd, T),
      scripts: pageScripts("module"),
      styles,
      noSignals: true,
    });
    push({
      k: "guide",
      t: `${m.title.en} · Strategy Studio module`,
      u: href,
      d: m.overview.en[0].slice(0, 140),
    });
  }

  for (const a of sd.activities) {
    const href = `${BASE}${a.slug}/`;
    add({
      path: href,
      title: a.title.en,
      description: a.objective.en.slice(0, 155),
      navKey: "tools",
      crumbs: [
        home,
        { label: en("ss.lib.title"), href: `${BASE}library/`, i18n: "ss.lib.title" },
        { label: a.title.en, href },
      ],
      hero: {
        tone: "harbor",
        mini: true,
        noPrint: true,
        eyebrow: { t: label(sd.taxonomy.practices, a.practice) },
        title: [a.title.en],
        size: "md",
        lede: a.purpose,
      },
      body: activityBody(a, sd, T, en),
      scripts: pageScripts("activity"),
      styles,
      data: { "ss-activity": { slug: a.slug, organizers: a.organizers } },
      noSignals: true,
    });
    push({ k: "tool", t: `${a.title.en} · strategy`, u: href, d: a.objective.en.slice(0, 140) });
  }
}

/** Student lesson pages live under /practice/ but share this module's hashing, strings and i18n block. */
export function practiceLessonPages(strings, { add, push }) {
  const { T, en } = makeT(strings);
  lessonPages({
    add: (p) => add({ ...p, i18nScript: "lesson-play" }),
    push,
    T,
    en,
    scripts: pageScripts("lesson-play"),
    styles: [js("lesson/player.css"), js("lesson/paper.css"), js("lesson/editor.css")],
  });
}

/** Student pages of the published packs: /practice/packs/<id>/. They carry no teacher text and no teacher strings. */
export function practicePackPages(strings, { add, push }) {
  const { T, en } = makeT(strings);
  for (const p of packsForBuild()) {
    const draft = isDraft(p);
    const path = studentPath(p.id);
    add({
      path,
      title: p.title.en,
      description: p.contentObjective.en.slice(0, 155),
      navKey: "practice",
      crumbs: [
        { label: "Practice", href: "/practice/", i18n: "nav.practice" },
        { label: p.title.en, href: path },
      ],
      hero: {
        tone: "harbor",
        mini: true,
        title: [p.title.en],
        size: "md",
        lede: { t: en("ss.pack.st.lede"), k: "ss.pack.st.lede" },
      },
      body: packStudentBody(p, T),
      scripts: pageScripts("pk-student"),
      styles: [STUDIO_CSS(), js("pack.css"), js("pack-premium.css")],
      i18nScript: "pk-student",
      noSignals: true,
      noindex: draft,
    });
    if (!draft)
      push({ k: "practice", t: p.title.en, u: path, d: p.contentObjective.en.slice(0, 140) });
  }
}

/** The "Teach it with these strategies" block on a front-layer Language Mission page. */
export function missionStrategiesBlock(missionId, sd, strings) {
  const m = sd.missions.find((x) => x.id === missionId);
  if (!m) return "";
  const picks = strategiesForMission(m, sd.activities);
  if (!picks.length) return "";
  const { T } = makeT(strings);
  return html`<section class="section wrap ss-mission-link no-print" aria-labelledby="ss-teach-h"><h2 id="ss-teach-h">${T("ss.x.teach")}</h2><p class="muted">${T("ss.x.teach.d")}</p><ul class="ss-links">${picks.map((p) => html`<li><a href="${p.href}">${p.title.en}</a> <span class="muted">· ${p.domain}</span></li>`)}</ul></section>`;
}
