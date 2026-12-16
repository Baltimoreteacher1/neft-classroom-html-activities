#!/usr/bin/env node
// The activity registry: every learning experience on thelanguagepage.com with a stable id, its address, grade bands,
// language domains and what an account can do with it. Built from the lists the site already keeps, never by hand:
//   access-practice-lab/src/sitemap.js        every place in the Practice Lab, games, stories and studios
//   access-practice-lab/content/index.json    every Practice Lab activity
//   tools/lp/data/practice, missions, content the front layer's practice sets, mission and units
// Writes shared/accounts/activities.json (browser), functions/_lib/connect/registry.generated.js (server) and
// data/language-page/account-coverage.json (the coverage report). --check fails when any is stale.
//
// level  full  saves and resumes; a teacher can see the student's own answers once they are turned in
//        save  saves and resumes; the student writes a note when turning it in, because the answers are not in one place
//        open  can be assigned and opened, but the page saves nothing an account can keep
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DESTINATIONS } from "../../../access-practice-lab/src/sitemap.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8"));
const LAB = "/access-practice-lab";
const BAND = { K: "K-2", 1: "K-2", "2-3": "K-2", "3-5": "3-5", "6-8": "6-8" };
const CLUSTER = { "grades-2-3": "K-2", "grades-4-5": "3-5", "grades-6-8": "6-8" };
const ALL = ["K-2", "3-5", "6-8"];
const SKILL = {
  Listening: "listening",
  Speaking: "speaking",
  Reading: "reading",
  Writing: "writing",
};

// Places about the student's own record, help pages and tools are not activities.
const NOT_ACTIVITIES = new Set(
  "class pairs scenes move explore path passport trip-journal portfolio growth collection choice-boards captions lens teach-back family-corner time-machine".split(
    " ",
  ),
);
const places = DESTINATIONS.filter(
  (d) =>
    (d.for.includes("student") || d.for.includes("family")) &&
    ["practice", "play", "prep", "progress", "family"].includes(d.section) &&
    !NOT_ACTIVITIES.has(d.id),
).map((d) => {
  const own = !d.href.startsWith("/");
  const href = own ? `${LAB}/${d.href}` : d.href;
  // /studios is a separate app with its own storage, and /learning-studios/ is a page of links.
  const open = /^\/(?:studios|learning-studios)\b/.test(href);
  return {
    id: `place:${d.id}`,
    en: d.title[0],
    es: d.title[1],
    href,
    area: d.section === "play" ? "play" : d.section,
    bands: d.bands ? [...new Set(d.bands.map((b) => BAND[b]).filter(Boolean))] : ALL,
    domains: SKILL[d.skill] ? [SKILL[d.skill]] : [],
    level: open ? "open" : "save",
  };
});

const extra = [
  {
    id: "place:math-fluency",
    en: "Math Fluency Lab",
    es: "Laboratorio de fluidez matemática",
    href: "/math/fluency-lab/",
    area: "math",
    bands: ALL,
    domains: [],
    level: "save",
  },
  {
    id: "place:our-place",
    en: "Courtyard",
    es: "El patio",
    href: "/practice/our-place/",
    area: "practice",
    bands: ["K-2", "3-5"],
    domains: [],
    level: "open",
  },
  {
    id: "place:family-resources",
    en: "Family Resources",
    es: "Recursos para familias",
    href: "/access-guide/families/resources/",
    area: "family",
    bands: ALL,
    domains: [],
    level: "open",
  },
];

const sets = [];
for (const cluster of Object.keys(CLUSTER))
  for (const domain of ["listening", "reading", "speaking", "writing"]) {
    const file = `tools/lp/data/practice/${cluster}/${domain}.json`;
    for (const s of read(file).sets)
      sets.push({
        id: s.id,
        en: s.title,
        es: s.titleEs ?? s.title,
        href: `/practice/${cluster}/${domain}/${s.slug}/`,
        area: "sets",
        bands: [CLUSTER[cluster]],
        domains: [domain],
        level: "full",
      });
  }
for (const cluster of fs.readdirSync(path.join(ROOT, "tools/lp/data/missions")))
  for (const file of fs.readdirSync(path.join(ROOT, "tools/lp/data/missions", cluster))) {
    const m = read(`tools/lp/data/missions/${cluster}/${file}`);
    sets.push({
      id: m.id,
      en: m.title.en,
      es: m.title.es,
      href: `/practice/${cluster}/missions/${m.slug}/`,
      area: "sets",
      bands: [CLUSTER[cluster]],
      domains: ["reading", "listening", "speaking", "writing"],
      level: "full",
    });
  }

const index = read("access-practice-lab/content/index.json");
const items = [];
for (const [band, info] of Object.entries(index.bands))
  for (const [domain, { levels }] of Object.entries(info.domains))
    for (const [level, { activities }] of Object.entries(levels))
      for (const [id, title, type] of activities)
        if (type !== "worksheet" && /^[a-z0-9][a-z0-9:_-]{0,60}$/.test(id))
          items.push([`lab:${band}:${domain}:${level}:${id}`, title]);

const surfaces = [...sets, ...places, ...extra];
const seen = new Set();
for (const { id, href, en, es } of surfaces) {
  if (seen.has(id)) throw new Error(`registry: ${id} is listed twice`);
  if (!href.startsWith("/") || !en || !es)
    throw new Error(`registry: ${id} needs an address and both titles`);
  seen.add(id);
}
const tally = (list, key) =>
  list.reduce((sum, x) => ({ ...sum, [x[key]]: (sum[x[key]] ?? 0) + 1 }), {});
const coverage = {
  note: "Generated by tools/lp/accounts/build-registry.mjs. 'level' says what an account can do with each activity; see that file for the meanings.",
  totals: {
    experiences: surfaces.length + items.length,
    full: sets.length + items.length,
    ...Object.fromEntries(
      ["save", "open"].map((l) => [l, surfaces.filter((x) => x.level === l).length]),
    ),
  },
  byArea: { ...tally(surfaces, "area"), "practice-lab-activities": items.length },
  notTracked: surfaces.filter((x) => x.level === "open").map(({ id, href }) => ({ id, href })),
  surfaces: surfaces.map(({ id, href, area, level, bands, domains }) => ({
    id,
    href,
    area,
    level,
    bands,
    domains,
  })),
  practiceLabActivities: {
    idPattern: "lab:<grades>:<domain>:<level>:<activity>",
    level: "full",
    count: items.length,
  },
};
const server = Object.fromEntries(
  surfaces.map((x) => [
    x.id,
    [x.en, x.es, x.href, x.domains.length === 1 ? x.domains[0] : "mixed", x.level],
  ]),
);
// The generated module is written the way the repository's formatter leaves it, so a commit cannot make it stale.
const formatted = (file, text) =>
  execFileSync(
    path.join(ROOT, "node_modules/.bin/biome"),
    ["format", `--stdin-file-path=${file}`],
    {
      cwd: ROOT,
      input: text,
      encoding: "utf8",
    },
  );
const outputs = {
  "shared/accounts/activities.json": `${JSON.stringify({ v: 1, totals: coverage.totals, surfaces, items })}\n`,
  "functions/_lib/connect/registry.generated.js": formatted(
    "functions/_lib/connect/registry.generated.js",
    `// Generated by tools/lp/accounts/build-registry.mjs. Do not edit. id: [title, titulo, href, domain, level]\nexport default ${JSON.stringify(server, null, 1)};\n`,
  ),
  "data/language-page/account-coverage.json": `${JSON.stringify(coverage, null, 2)}\n`,
};
const check = process.argv.includes("--check");
let stale = 0;
for (const [file, text] of Object.entries(outputs)) {
  const full = path.join(ROOT, file);
  if (check) {
    if (!fs.existsSync(full) || fs.readFileSync(full, "utf8") !== text) {
      console.error(`stale: ${file} (run node tools/lp/accounts/build-registry.mjs)`);
      stale++;
    }
  } else {
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, text);
  }
}
if (stale) process.exit(1);
console.log(
  `accounts registry: ${JSON.stringify(coverage.totals)} ${JSON.stringify(coverage.byArea)}`,
);
