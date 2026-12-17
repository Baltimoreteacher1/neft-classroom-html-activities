#!/usr/bin/env node
// The family resource graph Luma recommends from. Every record is derived from a source the site already keeps
// (rendered pages, practice-set and unit data, Luma's own banks, the service worker's cache list); nothing is
// described twice by hand. A field with no source stays null or empty and is counted in `coverage`.
// tools/lp/build-site.mjs writes data/luma-resource-graph.json and the browser's practice index, and its --check
// (gate G-14, in validate:lp and CI) fails when either is stale or the graph does not validate.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ACTIVITIES } from "../../lp/assets/luma/activities.js";
import { ROUTE_ALLOW } from "../../lp/assets/luma/contract.js";
import { INTENTS } from "../../lp/assets/luma/knowledge.js";
import { LESSONS } from "../../lp/assets/luma/lessons.js";
import { SCENARIOS } from "../../lp/assets/luma/scenarios.js";
import { actionLabel } from "../../lp/assets/luma/settings.js";
import { STORIES } from "../../lp/assets/luma/stories.js";
import { loadData } from "./site/data.mjs";
import { CLUSTERS, DOMAINS } from "./site/util.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const GRAPH_FILE = "data/luma-resource-graph.json";
export const INDEX_FILE = "lp/assets/luma/practice-index.generated.js";
const LUMA_PAGE = "/access-guide/families/luma/";
const TOOLS = [
  "phrasebook",
  "letter",
  "meeting",
  "report",
  "week",
  "homework",
  "talk",
  "school",
  "read",
  "together",
];
const GRADE_BANDS = ["K-1", "K-3", "2-3", "4-5", "6-8"];
const DOMAIN_IDS = DOMAINS.map((d) => d.slug);

// Where a Practice Lab view declares its own title (the lab is a single page app, so there is no built HTML).
const LAB_TITLES = {
  "/access-practice-lab/family-start": "access-practice-lab/src/intro/family-start.js",
  "/access-practice-lab/family": "access-practice-lab/src/family/hub.js",
};
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const band = (cluster) => cluster.replace("grades-", "");
const unescapeHtml = (s) =>
  s.replace(
    /&(amp|lt|gt|quot|#39);/g,
    (_, e) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[e],
  );
const meta = (htmlText, re) => {
  const m = htmlText.match(re);
  return m ? unescapeHtml(m[1]).trim() : null;
};

/** How a route is known to exist: a built page, a file, or a view the Practice Lab registers. */
export function verifyRoute(route) {
  const clean = route.replace(/^\//, "");
  if (fs.existsSync(path.join(ROOT, "lp", clean, "index.html")))
    return { method: "built-page", file: path.posix.join("lp", clean, "index.html") };
  if (route !== "/" && fs.existsSync(path.join(ROOT, clean, "index.html")))
    return { method: "file", file: path.posix.join(clean, "index.html") };
  const view = route.match(/^\/access-practice-lab\/([a-z-]+)\/?$/)?.[1];
  if (view) {
    const main = read("access-practice-lab/src/main.js");
    if (
      new RegExp(
        `"?${view}"?: \\(\\) => import\\(|\\["[^\\]]*"${view}"[^\\]]*\\]\\.includes\\(a\\)`,
      ).test(main)
    )
      return { method: "lab-view", file: "access-practice-lab/src/main.js" };
  }
  return null;
}

const offlineState = (precache, route) =>
  precache.has(route) ? "cached-on-install" : "cached-after-first-visit";

const record = (r) => ({
  id: r.id,
  kind: r.kind,
  route: r.route,
  action: r.action ?? null,
  title: r.title,
  description: r.description ?? null,
  audience: r.audience,
  gradeBands: r.gradeBands ?? [],
  subject: r.subject ?? null,
  domains: r.domains ?? [],
  objectives: r.objectives ?? [],
  alignment: r.alignment ?? null,
  languages: r.languages,
  prerequisites: r.prerequisites ?? null,
  minutes: r.minutes ?? null,
  interaction: r.interaction ?? [],
  offline: r.offline,
  accessibility: r.accessibility ?? [],
  guidance: { family: r.guidance?.family ?? null, student: r.guidance?.student ?? null },
  related: r.related ?? [],
});

const audienceOf = (route) => {
  if (route.startsWith("/access-guide/families/")) return ["family"];
  if (route.startsWith("/practice/")) return ["student", "family"];
  if (route.startsWith("/content/")) return ["teacher"];
  if (/family/.test(route)) return ["family"];
  return ["family", "student", "teacher"];
};

/** "Family Tour | Recorrido familiar" -> { en, es }. */
const splitTitle = (title) => {
  const [en, es] = title.split(" | ");
  return es ? { en, es } : { en: title };
};

function pageRecord(route, precache) {
  const found = verifyRoute(route);
  if (!found) throw new Error(`resource graph: no page answers ${route}`);
  const text = found.method === "lab-view" ? "" : read(found.file);
  const declared =
    found.method === "lab-view"
      ? read(LAB_TITLES[route] ?? found.file).match(/\btitle: I\.S\("([^"]+)", "([^"]+)"\)/)
      : null;
  const title =
    declared?.[1] ??
    meta(text, /<title>([^<]*)<\/title>/)?.replace(/ · (The Language Page|EduWonderLab)$/, "");
  const cluster = route.match(/^\/practice\/(grades-\d-\d)\//)?.[1];
  const domain = route.match(/^\/practice\/grades-\d-\d\/([a-z]+)\/$/)?.[1];
  const lp = found.method === "built-page";
  return record({
    id: `page:${route}`,
    kind: "page",
    route,
    title: declared ? { en: title, es: declared[2] } : splitTitle(title),
    description: meta(text, /<meta name="description" content="([^"]*)"/),
    audience: audienceOf(route),
    gradeBands: cluster ? [band(cluster)] : route === "/practice/early-primary/" ? ["K-3"] : [],
    domains: DOMAIN_IDS.includes(domain) ? [domain] : [],
    languages: {
      en: "author",
      es: declared || splitTitle(title).es || /lang="es"/.test(text) ? "draft" : null,
    },
    interaction: ["read"],
    offline: lp ? offlineState(precache, route) : "unknown",
    accessibility: text.includes("a11y-profile.js") ? ["display-settings"] : [],
  });
}

function setRecords(data, precache) {
  return data.practice.map((s) => {
    const route = `/practice/${s.cluster}/${s.domain}/${s.slug}/`;
    if (!verifyRoute(route)) throw new Error(`resource graph: set ${s.id} has no page at ${route}`);
    const siblings = data.practice.filter(
      (o) => o.cluster === s.cluster && o.domain === s.domain && o !== s,
    );
    return record({
      id: `set:${s.id}`,
      kind: "practice-set",
      route,
      title: { en: s.title },
      description: s.summary,
      audience: ["student", "family"],
      gradeBands: [band(s.cluster)],
      subject: s.contentArea,
      domains: [s.domain],
      alignment: { eld: s.eld, klu: s.klu },
      languages: { en: "author", es: null },
      minutes: s.minutes,
      interaction: s.items ? ["multiple-choice"] : [s.domain === "speaking" ? "speak" : "write"],
      offline: offlineState(precache, route),
      accessibility: ["display-settings"],
      related: [`page:/practice/${s.cluster}/${s.domain}/`, ...siblings.map((o) => `set:${o.id}`)],
    });
  });
}

const unitRecords = (data, precache) =>
  data.units.map((u) => {
    const route = `/content/${u.area}/grade-${u.grade}/${u.slug}/`;
    if (!verifyRoute(route))
      throw new Error(`resource graph: unit ${u.id} has no page at ${route}`);
    return record({
      id: `unit:${u.id}`,
      kind: "unit",
      route,
      title: { en: u.title },
      description: u.summary,
      audience: ["teacher"],
      gradeBands: [u.grade <= 1 ? "K-1" : u.grade <= 3 ? "2-3" : u.grade <= 5 ? "4-5" : "6-8"],
      subject: u.area,
      objectives: [u.contentObjective, u.languageObjective].filter(Boolean),
      alignment: { eld: u.eld, klu: u.klu, standard: u.standard?.code ?? null },
      languages: { en: "author", es: null },
      interaction: ["lesson-plan"],
      offline: offlineState(precache, route),
      accessibility: ["display-settings"],
    });
  });

function lumaRecords() {
  const base = {
    route: LUMA_PAGE,
    offline: "cached-on-install",
    languages: { en: "author", es: "draft" },
    accessibility: ["typed-input", "device-read-aloud"],
  };
  const text = (t) => (t ? { en: t.en, es: t.es } : null);
  return [
    ...LESSONS.map((l) =>
      record({
        ...base,
        id: `lesson:${l.id}`,
        kind: "visual-lesson",
        action: { type: "canvas", lesson: l.id },
        title: text(l.title),
        description: null,
        objectives: l.goal ? [l.goal.en] : [],
        audience: ["family", "student"],
        interaction: [...new Set(l.steps.map((s) => s.kind))],
      }),
    ),
    ...SCENARIOS.map((s) =>
      record({
        ...base,
        id: `scenario:${s.id}`,
        kind: "role-play",
        action: { type: "studio", scenario: s.id },
        title: text(s.place),
        description: s.goal.en,
        objectives: [s.goal.en],
        audience: ["adult-learner"],
        domains: ["speaking", "listening"],
        interaction: ["role-play", "type-or-speak"],
        related: [`scenario:${s.transfer}`],
      }),
    ),
    ...ACTIVITIES.map((a) =>
      record({
        ...base,
        id: `activity:${a.id}`,
        kind: "family-activity",
        action: { type: "together" },
        title: text(a.title),
        description: a.why.en,
        audience: ["family", "student"],
        gradeBands: a.grades,
        subject: a.goal === "math" ? "Math" : null,
        domains:
          { talk: ["speaking"], read: ["reading"], write: ["writing"], listen: ["listening"] }[
            a.goal
          ] ?? [],
        minutes: a.minutes,
        interaction: ["conversation"],
        prerequisites: a.needs.filter((n) => n !== "none"),
        guidance: { family: a.why.en, student: a.child.map((c) => c.en).join(" ") },
        related: a.route ? [`page:${a.route}`] : [],
      }),
    ),
    ...STORIES.map((s) =>
      record({
        ...base,
        id: `story:${s.id}`,
        kind: "read-along",
        action: { type: "read" },
        title: text(s.title),
        audience: ["family", "student"],
        gradeBands: [s.band].flat(),
        domains: ["reading"],
        minutes: s.minutes,
        interaction: ["read-along"],
      }),
    ),
    ...TOOLS.map((type) =>
      record({
        ...base,
        id: `tool:${type}`,
        kind: "family-tool",
        action: { type },
        title: { en: actionLabel({ type }, "en", "en"), es: actionLabel({ type }, "es", "es") },
        audience: ["family"],
        interaction: ["tool"],
      }),
    ),
  ];
}

export function buildGraph() {
  const data = loadData(ROOT);
  const precache = new Set([...read("lp/sw.js").matchAll(/^\s*"(\/[^"]*)",?$/gm)].map((m) => m[1]));
  const sets = setRecords(data, precache);
  const practicePages = CLUSTERS.flatMap((c) =>
    DOMAINS.map((d) => `/practice/${c.slug}/${d.slug}/`),
  );
  const routes = [...new Set([...ROUTE_ALLOW, ...practicePages])];
  const pages = routes.map((route) => {
    const page = pageRecord(route, precache);
    page.related = sets.filter((s) => s.related[0] === page.id).map((s) => s.id);
    return page;
  });
  const resources = [...pages, ...sets, ...unitRecords(data, precache), ...lumaRecords()];
  const fields = [
    "description",
    "gradeBands",
    "subject",
    "domains",
    "objectives",
    "minutes",
    "prerequisites",
  ];
  const coverage = Object.fromEntries(
    [...fields, "guidance.family"].map((f) => [
      f,
      resources.filter((r) => {
        const v = f === "guidance.family" ? r.guidance.family : r[f];
        return Array.isArray(v) ? v.length > 0 : v !== null;
      }).length,
    ]),
  );
  return { total: resources.length, coverage, resources };
}

export function validateGraph(graph) {
  const errors = [];
  const ids = new Set();
  for (const r of graph.resources) {
    if (ids.has(r.id)) errors.push(`${r.id}: duplicate id`);
    ids.add(r.id);
    if (!r.title?.en) errors.push(`${r.id}: no title`);
    if (!r.audience?.length) errors.push(`${r.id}: no audience`);
    if (!verifyRoute(r.route)) errors.push(`${r.id}: route ${r.route} does not exist`);
    if (r.gradeBands.some((g) => !GRADE_BANDS.includes(g)))
      errors.push(`${r.id}: grade ${r.gradeBands}`);
    if (r.domains.some((d) => !DOMAIN_IDS.includes(d))) errors.push(`${r.id}: domain ${r.domains}`);
    if (r.minutes !== null && !(r.minutes > 0)) errors.push(`${r.id}: minutes ${r.minutes}`);
  }
  for (const r of graph.resources)
    for (const other of r.related)
      if (!ids.has(other)) errors.push(`${r.id}: related ${other} is missing`);
  // Everything Luma can offer must be in the graph.
  const need = (id, from) =>
    ids.has(id) || errors.push(`${from}: offers ${id}, which is not in the graph`);
  for (const route of ROUTE_ALLOW) need(`page:${route}`, "ROUTE_ALLOW");
  for (const i of INTENTS)
    for (const a of i.actions ?? []) {
      if (a.type === "go") need(`page:${a.route}`, `intent ${i.id}`);
      if (a.type === "canvas") need(`lesson:${a.lesson}`, `intent ${i.id}`);
      if (a.type === "studio" && a.scenario) need(`scenario:${a.scenario}`, `intent ${i.id}`);
    }
  for (const a of ACTIVITIES) if (a.route) need(`page:${a.route}`, `activity ${a.id}`);
  return errors;
}

/** The browser's slice: one row per grade band and skill, so Luma can answer "reading, grade 4" exactly. */
export function practiceIndex(data = loadData(ROOT)) {
  return CLUSTERS.flatMap((c) =>
    DOMAINS.map((d) => {
      const sets = data.practice.filter((s) => s.cluster === c.slug && s.domain === d.slug);
      const minutes = sets.map((s) => s.minutes);
      return {
        route: `/practice/${c.slug}/${d.slug}/`,
        grade: band(c.slug),
        domain: d.slug,
        sets: sets.length,
        minutes: sets.length ? [Math.min(...minutes), Math.max(...minutes)] : null,
      };
    }),
  ).filter((row) => row.sets > 0);
}

export const indexText = (
  rows,
) => `// GENERATED by tools/lp/build-site.mjs (resource-graph.mjs) from the practice sets. Do not edit.
export const PRACTICE_INDEX = Object.freeze(${JSON.stringify(rows, null, 2)});
`;

export const graphText = (graph) =>
  `${JSON.stringify(
    {
      $comment:
        "GENERATED by tools/lp/build-site.mjs (resource-graph.mjs). Do not edit. null or [] means no source records that field.",
      ...graph,
    },
    null,
    1,
  )}\n`;
