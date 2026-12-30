#!/usr/bin/env node
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  lessonPath,
  listLessonDirs,
  loadLessonConfig,
  REPO_ROOT,
} from "../tools/lib/curriculum-source.mjs";
/**
 * Generate Practice Studio v2 for every core lesson in Units 2-9 (Unit 4 has its own hand-built set):
 *
 *   /math/practice-studio/<lesson>/index.html             the Practice studio
 *   /math/practice-studio/<lesson>/challenge/index.html   the Challenge studio
 *   /math/practice-studio/index.html                      the finder, with the student's passport
 *   assets/studio-worlds.css                              one daylight + one night palette per world
 *   assets/studio-gen/traps.js                            generator tag -> misconception id, and those traps' names
 *   curriculum/units/index.html                           "HTML practice" and "HTML practice (Challenge)" links on each lesson row
 *
 * Sources (nothing is composed here): the lesson's config.json (warm-up, practice tiers, connect check, exit ticket),
 * data/practice-studio/<lesson>.json (the authored studio content, validated against docs/specs/practice-studio-v2.md),
 * data/practice-studio/worlds.json (look, voice and section names) and data/practice-studio/misconceptions.json (the named
 * misconceptions behind wrong choices, shown in "My thinking"), and data/practice-studio/generator-traps.json (which trap
 * each generator's own wrong-answer tag means). data/practice-studio/clear/<lesson>.json, when a lesson has one, holds
 * clearer wording for what the student reads (scripts/lib/practice-clear.mjs). `--check` fails if any generated file is stale.
 */
import { curiosityForLesson, validateCuriosityManifest } from "./lib/curiosity-content.mjs";
import { typographizeItems } from "./lib/math-typography.mjs";
import { motionSpecFor } from "./lib/motion-spec.mjs";
import {
  applyClear,
  CLEAR_DIR,
  clearFile,
  clearProblems,
  studioStrings,
} from "./lib/practice-clear.mjs";
import { benchProblems } from "./lib/practice-studio-bench.mjs";
import { buildSections } from "./lib/practice-studio-config.mjs";
import {
  moveProblems,
  pedagogyLayerProblems,
  validateLessonData,
} from "./lib/practice-studio-data.mjs";
import { withLessonFigures } from "./lib/practice-studio-figures.mjs";
import { languageFor, loadLayer } from "./lib/practice-studio-language.mjs";
import { boostPage, indexPage, pageFor } from "./lib/practice-studio-pages.mjs";
import { applyPedagogy, pedagogyData } from "./lib/practice-studio-pedagogy.mjs";
import { TRAPS_JS, trapsJs } from "./lib/practice-studio-traps.mjs";
import { worldsCss } from "./lib/practice-studio-worlds.mjs";

/** Units that get a generated studio. Unit 4's studios are hand-built; Units 1 and 10 are not in scope. */
export const STUDIO_UNITS = [2, 3, 5, 6, 7, 8, 9];
const MIN_ITEMS = 2;
const read = (/** @type {string} */ rel) => readFileSync(join(REPO_ROOT, rel), "utf8");
const jsFiles = (/** @type {string} */ dir) =>
  existsSync(join(REPO_ROOT, dir))
    ? readdirSync(join(REPO_ROOT, dir))
        .filter((f) => f.endsWith(".js"))
        .sort()
    : [];
const coreFirst = (/** @type {string[]} */ fs) => [
  ...fs.filter((f) => f === "core.js"),
  ...fs.filter((f) => f !== "core.js"),
];

/** Unit 4 keeps its hand-built pages; the finder links to them. */
export const UNIT4 = [
  ["4-1", "percent-practice-studio", "percent-practice-studio-challenging"],
  ["4-2", "4-2-practice-studio", "4-2-practice-studio-challenging"],
  ["4-3", "4-3-practice-studio", "4-3-practice-studio-challenging"],
  ["4-4", "4-4-practice-studio", "4-4-practice-studio-challenging"],
  ["4-5", "4-5-practice-studio", "4-5-practice-studio-challenging"],
];

/**
 * Script and stylesheet URLs in load order, each stamped with a hash of everything the studios load. `built` holds the
 * assets this generator writes (path -> content), hashed as written rather than as they sit on disk.
 */
function assetPlan(/** @type {Map<string, string>} */ built) {
  // traps.js is generated below, so it is listed even before its first write
  const genFiles = new Set([
    ...jsFiles("assets/studio-gen"),
    TRAPS_JS.replace("assets/studio-gen/", ""),
  ]);
  const gen = coreFirst([...genFiles].sort()).map((f) => `assets/studio-gen/${f}`);
  const act = coreFirst(jsFiles("assets/studio-act")).map((f) => `assets/studio-act/${f}`);
  const vizAll = jsFiles("assets").filter((f) => /^studio-viz.*\.js$/.test(f));
  const viz = [
    ...vizAll.filter((f) => f === "studio-viz.js"),
    ...vizAll.filter((f) => f !== "studio-viz.js"),
  ].map((f) => `assets/${f}`);
  const runtime = [
    "store",
    "typeset",
    "attempts",
    "pedagogy",
    "pulse-core",
    "pulse",
    "kinds-basic",
    "kinds-hands",
    "kinds-lab",
    "contrast",
    "rookie",
    "capstone",
    "insight",
    "seals",
    "repair",
    "reflect",
    "trapbook",
    "worked",
    "language-core",
    "language",
    "language-write",
    "language-words",
    "workbench",
    "runtime",
    "pathways",
  ].map((f) => `assets/studio/${f}.js`);
  const scripts = [
    "assets/studio/clarity.js",
    "assets/u4-studio.js",
    "assets/studio-comfort.js",
    "assets/studio/store.js",
    "assets/studio/learner.js",
    ...viz,
    ...gen,
    ...act,
    "assets/workspace/problem-workspace.js",
    "assets/studio/boost-core.js",
    "assets/studio/boost.js",
    "assets/studio/chrome.js",
    "assets/studio/focus.js",
    ...runtime.slice(1),
    "assets/studio/quest-model.js",
    "assets/studio/quest.js",
    "assets/studio/compact.js",
  ];
  const styles = [
    "assets/u4-studio.css",
    "assets/studio-v2.css",
    "assets/studio-worlds.css",
    "assets/studio/clarity.css",
    "assets/workspace/problem-workspace.css",
    "assets/studio-comfort.css",
    "assets/dimension.css",
    "assets/studio-dimension.css",
    "assets/studio-polish.css",
    "assets/studio/compact.css",
    "math/studio/figures.css", // the lesson page's drawn figures (written by scripts/generate-math-studio.mjs)
    "assets/studio/workbench.css",
  ];
  // The studio typefaces, self-hosted (public/assets/fonts, served at /assets/fonts). Content-named, so never stamped.
  const fonts = ["/assets/fonts/inter-aee799.css", "/assets/fonts/plus-jakarta-sans-4f1f37.css"];
  const h = createHash("sha1");
  for (const f of [...styles, ...scripts, "assets/studio/finder.js"])
    h.update(built.get(f) ?? (existsSync(join(REPO_ROOT, f)) ? read(f) : ""));
  const v = h.digest("hex").slice(0, 10);
  const url = (/** @type {string} */ f) => `/${f}?v=${v}`;
  // The learning-lab modules the lab items import at runtime. Stamped separately so a lab fix reaches every studio
  // and a studio-only change does not churn the lab URLs.
  const labDir = "curriculum/learning-labs/shared";
  const lh = createHash("sha1");
  for (const dir of [labDir, `${labDir}/models`])
    for (const f of readdirSync(join(REPO_ROOT, dir)).sort())
      if (/\.(mjs|css)$/.test(f)) lh.update(read(`${dir}/${f}`));
  return {
    styles: [...fonts, ...styles.map(url)],
    scripts: scripts.map(url),
    stamp: v,
    labV: lh.digest("hex").slice(0, 10),
  };
}

/**
 * Student-facing materials a lesson has on disk, offered from the studio footer so nothing about the lesson is more than one tap
 * away. Answer keys and teacher notes are never listed: they stay behind their own gate.
 */
const STUDENT_FILES = [
  ["notes.html", "Guided notes"],
  ["worksheet.html", "Worksheet"],
  ["worksheet-2.html", "Worksheet B"],
  ["homework.html", "Homework"],
  ["vocab.html", "Vocabulary"],
  ["family/index.html", "Family page"],
];
function studentResources(
  /** @type {string} */ id,
  /** @type {any} */ labs,
  /** @type {boolean} */ withLab,
) {
  const links = STUDENT_FILES.filter(([f]) => existsSync(lessonPath(id, f))).map(([f, label]) => ({
    href: `/lessons/${id}/${f.replace(/index\.html$/, "")}`,
    label,
  }));
  if (existsSync(lessonPath(`${id}-part2`, "index.html")))
    links.push({ href: `/lessons/${id}-part2/`, label: "Part 2 · Apply" });
  const lab = withLab && labs.labs.find((/** @type {any} */ l) => l.lessons.includes(id));
  if (lab) links.push({ href: lab.href, label: `Learning Lab: ${lab.title}` });
  return links;
}

const HUB = "curriculum/units/index.html";
const MARK = /\s*<!-- practice-studio:[\w-]+ -->[\s\S]*?<!-- \/practice-studio -->/g;
/** Unit 4 has hand-built studios, so only the Lesson Path link is spliced for its rows. */
const MARK_PATH = /\s*<!-- lesson-path:[\w-]+ -->[\s\S]*?<!-- \/lesson-path -->/g;
/** Math Studio is the lesson's connected experience, so it leads the row. */
const STUDIO_LINK = (/** @type {string} */ id) =>
  `<a class="res res--studio" href="/math/studio/${id}/">Learning Lab (Practice HTML)</a>`;
const PATH_LINK = (/** @type {string} */ id) =>
  `<a class="res" href="/math/lesson-path/${id}/">Lesson path (one page)</a>`;
/** The lesson's animated figure lives in step 3 of its Lesson Path page (shared/motion); the row links straight to it. */
const SEE_IT_MOVE_LINK = (/** @type {string} */ id) =>
  motionSpecFor(id)
    ? `<a class="res" href="/math/lesson-path/${id}/#lp-motion">See it move</a>`
    : "";

/** Every file this generator owns, as path → content. */
/**
 * @param {{only?: string[], curiosityManifest?: any, onText?: (lesson: any) => void}} [opts] `only` builds a subset of lessons
 *   (smoke tests); the real build never passes it. `onText` receives each lesson's original wording, before
 *   data/practice-studio/clear/ is applied (tools/report-practice-clarity.mjs).
 */
export function outputs(opts = {}) {
  const curiosityManifest = validateCuriosityManifest(opts.curiosityManifest);
  const worlds = JSON.parse(read("data/practice-studio/worlds.json"));
  const { traps } = JSON.parse(read("data/practice-studio/misconceptions.json"));
  const labs = JSON.parse(read("data/learning-labs.json"));
  const css = worldsCss(worlds);
  const pedagogy = JSON.parse(read("data/practice-studio/pedagogy-layer.json"));
  const layerProblems = pedagogyLayerProblems(pedagogy, traps);
  if (layerProblems.length)
    throw new Error(
      `data/practice-studio/pedagogy-layer.json is invalid:\n  ${layerProblems.slice(0, 8).join("\n  ")}`,
    );
  const languageLayer = loadLayer();
  const skillGraph = new Map(
    JSON.parse(read("data/practice-studio/skill-graph.json")).lessons.map(
      (/** @type {any} */ lesson) => [lesson.id, lesson],
    ),
  );
  const trapsSource = trapsJs(JSON.parse(read("data/practice-studio/generator-traps.json")), traps);
  const assets = assetPlan(
    new Map([
      ["assets/studio-worlds.css", css],
      [TRAPS_JS, trapsSource],
    ]),
  );
  const ids = listLessonDirs({ filter: /^\d+-\d+$/ })
    .filter((id) => STUDIO_UNITS.includes(Number(id.split("-")[0])))
    .filter((id) => !opts.only || opts.only.includes(id))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  const files = new Map();
  files.set("assets/studio-worlds.css", css);
  files.set(TRAPS_JS, trapsSource);
  const entries = [];
  const report = [];
  /** every generated skill, with the first lesson that uses it: what the Daily Boost draws from */
  const boostCatalog = new Map();
  for (const id of ids) {
    const cfg = loadLessonConfig(id);
    const dataFile = `data/practice-studio/${id}.json`;
    if (!existsSync(join(REPO_ROOT, dataFile))) throw new Error(`${id}: missing ${dataFile}`);
    const ld = JSON.parse(read(dataFile));
    const concept = skillGraph.get(id);
    const curiosity = curiosityForLesson(id, curiosityManifest) || undefined;
    if (!concept) throw new Error(`${id}: missing skill graph entry`);
    const problems = [
      ...validateLessonData(id, ld, worlds),
      ...(ld.bench ? benchProblems(id, ld.bench, labs) : []),
      ...(ld.moves ? moveProblems(id, ld.moves) : []),
    ];
    if (problems.length)
      throw new Error(`${dataFile} is invalid:\n  ${problems.slice(0, 8).join("\n  ")}`);
    const worldId = worlds.lessons[id];
    const world = { id: worldId, ...worlds.worlds[worldId] };
    const built = buildSections(cfg, ld, worlds, id);
    const { lang } = languageFor(
      id,
      ld,
      {
        sections: Object.fromEntries(
          ["practice", "challenge"].map((m) => [
            m,
            applyPedagogy(built.sections[m], pedagogy.lessons[id], m),
          ]),
        ),
      },
      languageLayer,
    );
    // Last step before typography: ids, tags, figures and the word bank above were all matched on the original wording.
    const original = {
      practice: applyPedagogy(
        withLessonFigures(id, built.sections.practice),
        pedagogy.lessons[id],
        "practice",
      ),
      challenge: applyPedagogy(
        withLessonFigures(id, built.sections.challenge),
        pedagogy.lessons[id],
        "challenge",
      ),
      ...(built.sections.part2 ? { part2: built.sections.part2 } : {}),
      story: ld.story,
      storyEs: ld.storyEs,
      challengeStory: ld.challengeStory,
      challengeStoryEs: ld.challengeStoryEs,
    };
    const terms = (lang.wb || []).map((/** @type {any} */ g) => String(g.t));
    const wording = clearFile(id);
    if (wording) {
      const refused = clearProblems(id, wording, studioStrings(original), terms);
      if (refused.length)
        throw new Error(
          `${CLEAR_DIR}/${id}.json is refused:\n  ${refused.slice(0, 20).join("\n  ")}`,
        );
    }
    opts.onText?.({ id, original, built, terms, wording });
    const shown = applyClear(original, wording);
    const page = {
      id,
      cfg,
      ld: {
        ...ld,
        story: shown.story,
        storyEs: shown.storyEs,
        challengeStory: shown.challengeStory,
        challengeStoryEs: shown.challengeStoryEs,
      },
      world,
      assets,
      resources: studentResources(id, labs, ld.bench?.studio !== false),
      traps,
      pedagogy: pedagogyData(pedagogy.lessons[id]),
      lang,
      concept,
    };
    for (const mode of /** @type {const} */ (["practice", "challenge", "part2"])) {
      if (!shown[mode]) continue;
      for (const s of shown[mode])
        if (s.items.length < MIN_ITEMS)
          throw new Error(
            `${id} ${mode}: section "${s.name}" has ${s.items.length} items (need ${MIN_ITEMS})`,
          );
      const sections = typographizeItems(shown[mode]);
      if (mode === "part2")
        files.set(
          `math/practice-studio/${id}/part-2/index.html`,
          pageFor({ ...page, mode: "practice", part2: true, sections }),
        );
      else
        files.set(
          `math/practice-studio/${id}/${mode === "practice" ? "" : "challenge/"}index.html`,
          pageFor({ ...page, mode, sections, curiosity }),
        );
    }
    entries.push({ id, title: cfg.title || id, emoji: world.emoji, world: worldId });
    for (const sec of built.sections.practice)
      for (const spec of sec.items)
        if (spec.k === "gen" && !boostCatalog.has(spec.g))
          boostCatalog.set(spec.g, {
            g: spec.g,
            lesson: id,
            unit: Number(id.split("-")[0]),
            title: spec.lab || "",
          });
    report.push({
      id,
      left: built.left,
      items: ["practice", "challenge"].map((m) =>
        built.sections[m].reduce((a, s) => a + s.items.length, 0),
      ),
    });
  }
  const unit4 = UNIT4.map(([id, p, c]) => ({
    id,
    title: loadLessonConfig(id).title || id,
    practice: `/math/unit-4/${p}/`,
    challenge: `/math/unit-4/${c}/`,
  }));
  files.set("math/practice-studio/index.html", indexPage(entries, unit4, assets));
  if (!opts.only)
    files.set(
      "math/practice-studio/boost/index.html",
      boostPage({
        world: { id: "arcade", ...worlds.worlds.arcade },
        catalog: [...boostCatalog.values()].sort((a, b) => a.g.localeCompare(b.g)),
        assets,
      }),
    );

  let hub = read(HUB).replace(MARK, "");
  for (const { id } of entries) {
    const pattern = new RegExp(`(<a\\b[^>]*href="/lessons/${id}/"[^>]*>[\\s\\S]*?</a\\s*>)`);
    if (!pattern.test(hub)) throw new Error(`Missing curriculum lesson anchor: ${id}`);
    hub = hub.replace(
      pattern,
      `$1\n                <!-- practice-studio:${id} -->${STUDIO_LINK(id)}${PATH_LINK(id)}${SEE_IT_MOVE_LINK(id)}<!-- /practice-studio -->`,
    );
  }
  hub = hub.replace(MARK_PATH, "");
  for (const { id } of unit4) {
    const pattern = new RegExp(`(<a\\b[^>]*href="/lessons/${id}/"[^>]*>[\\s\\S]*?</a\\s*>)`);
    if (!pattern.test(hub)) throw new Error(`Missing curriculum lesson anchor: ${id}`);
    hub = hub.replace(
      pattern,
      `$1\n                <!-- lesson-path:${id} -->${STUDIO_LINK(id)}${PATH_LINK(id)}${SEE_IT_MOVE_LINK(id)}<!-- /lesson-path -->`,
    );
  }
  files.set(HUB, hub);
  return { files, report, stamp: assets.stamp };
}

function main() {
  const check = process.argv.includes("--check");
  const { files, report } = outputs();
  let stale = 0;
  for (const [rel, content] of files) {
    const path = join(REPO_ROOT, rel);
    const current = existsSync(path) ? readFileSync(path, "utf8") : null;
    if (check) {
      if (current !== content) {
        console.error(`Stale: ${rel}`);
        stale++;
      }
    } else if (current !== content) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, content);
    }
  }
  const items = report.reduce((a, r) => a + r.items[0] + r.items[1], 0);
  const left = report.reduce((a, r) => a + Object.values(r.left).reduce((x, y) => x + y, 0), 0);
  if (check) {
    if (stale) {
      console.error("Run: node scripts/generate-practice-studios.mjs");
      process.exitCode = 1;
    } else
      console.log(
        `Practice studios are current: ${report.length} lessons x 2 versions, ${items} items.`,
      );
  } else
    console.log(
      `Generated ${report.length} lessons x 2 studios with ${items} items; ${left} authored config items stay in their lessons (needs a manipulative or free text).`,
    );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
