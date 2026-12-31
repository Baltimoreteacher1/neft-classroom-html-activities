import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { controls } from "../curriculum/learning-labs/shared/math.mjs";
import { esc } from "../curriculum/learning-labs/shared/model.mjs";
import { launchHref, GAMES as UNIVERSE_GAMES } from "../math/games/universe/registry.js";
import { labBar } from "../scripts/lib/math-studio-page.mjs";
import { MATH_STUDIO_UNITS } from "../scripts/lib/math-studio-registry.mjs";
import { UNMAPPED_REVEAL_LESSONS } from "../scripts/lib/worksheet-reveal.mjs";
import { injectUtilityBar } from "./inject-curriculum-utility-bar.mjs";
import { blueprints, unitNames } from "./learning-labs/blueprints.mjs";
import { catalogBody } from "./learning-labs/catalog-page.mjs";
import { labAssets } from "./learning-labs/lab-assets.mjs";
import { modelQuestion } from "./learning-labs/model-question.mjs";
import { originalPractice } from "./learning-labs/practice.mjs";
import { isLessonName, vocabKey } from "./learning-labs/vocabulary.mjs";
import { courseNav, withCurriculumShell } from "./lib/curriculum-shell.mjs";
import {
  CORE_ID_RE,
  listLessonDirs,
  loadLessonConfig,
  REPO_ROOT,
} from "./lib/curriculum-source.mjs";
import { labEmblem } from "./lib/iso-art.mjs";

/** The Math Studio bar for a lab: one link per in-scope lesson, or nothing when every lesson is out of scope. */
// A lesson with its own Explore model (data/math-studio/explore-overrides.json) does not use this lab as its Explore stage.
const ownExplore = JSON.parse(
  readFileSync(join(REPO_ROOT, "data/math-studio/explore-overrides.json"), "utf8"),
).lessons;
const mathStudioBar = (b) => {
  const lessons = b.lessons.filter(
    (l) => MATH_STUDIO_UNITS.includes(Number(l.split("-")[0])) && !ownExplore[l],
  );
  return lessons.length ? labBar({ lessons }) : "";
};

const destination = join(REPO_ROOT, "curriculum/learning-labs");
const LEVELS = { support: "approaching", core: "onLevel", stretch: "extending" };
const revealConcepts = JSON.parse(
  readFileSync(join(REPO_ROOT, "tools/learning-labs/reveal-concept-source.json"), "utf8"),
);
const palette = [
  "#175d76",
  "#315ba7",
  "#076859",
  "#785000",
  "#0b7285",
  "#086575",
  "#315ba7",
  "#155e75",
  "#075f80",
  "#176746",
];
const sources = new Map(
  listLessonDirs({ filter: CORE_ID_RE }).map((id) => [id, loadLessonConfig(id)]),
);
const covered = blueprints.flatMap((b) => b.lessons);
if (
  covered.length !== sources.size ||
  new Set(covered).size !== covered.length ||
  covered.some((id) => !sources.has(id))
)
  throw new Error("Lab coverage must match every core lesson exactly once.");
const version = createHash("sha256")
  .update(
    [
      "app.mjs",
      "activities.mjs",
      "progress.mjs",
      "math.mjs",
      "model.mjs",
      "rate-pictures.mjs",
      "games.mjs",
      "unit2.mjs",
      "unit3.mjs",
      "unit4.mjs",
      "unit5.mjs",
      "unit6.mjs",
      "unit7.mjs",
      "unit8.mjs",
      "unit9.mjs",
      "unit-missions.mjs",
      "expedition.mjs",
      "expedition-worlds.mjs",
      "catalog.mjs",
      "direct.mjs",
      "challenge.mjs",
      "predict.mjs",
      "snapshot.mjs",
      "watch.mjs",
      "sound.mjs",
      "celebrate.mjs",
      "scratchpad.mjs",
      "number-feedback.mjs",
      "practice-model.mjs",
      "nextgen.mjs",
      "bridge-math.mjs",
      "bridge-language-es.mjs",
      "bridge.mjs",
      "recorder.mjs",
      "lens.mjs",
      "lens-math.mjs",
      "lens-kit.mjs",
      "lens-second.mjs",
      "lens-design.mjs",
      "lens-number.mjs",
      "lens-relations.mjs",
      "lab-supports.mjs",
      "loop.mjs",
      "phone-shell.mjs",
      "phone-shell.css",
      ...readdirSync(join(destination, "shared", "models"))
        .filter((f) => f.endsWith(".mjs"))
        .sort()
        .map((f) => `models/${f}`),
      "lab.css",
      "lab-dimension.css",
      "studio.css",
    ]
      .map((f) => readFileSync(join(destination, "shared", f)))
      .join(""),
  )
  .digest("hex")
  .slice(0, 10);
// Units 1 and 10 keep the prediction colour in studio.css; every other lab overrides it.
const predictVersion = createHash("sha256")
  .update(readFileSync(join(destination, "shared", "studio-predict.css")))
  .digest("hex")
  .slice(0, 10);
const predictStyles = (unit) =>
  unit === 1 || unit === 10
    ? ""
    : `<link rel="stylesheet" href="/curriculum/learning-labs/shared/studio-predict.css?v=${predictVersion}">`;
const page = (title, body, extra = "") => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} | EduWonderLab</title><meta name="description" content="Interactive Grade 6 mathematics: learn, investigate, practice at three levels, create, and play."><link rel="icon" href="/assets/favicon.svg"><link rel="stylesheet" href="/assets/fonts/hub-curriculum.css"><link rel="stylesheet" href="/assets/curriculum-system.css"><link rel="stylesheet" href="/curriculum/learning-labs/shared/lab.css?v=${version}"><link rel="stylesheet" href="/curriculum/learning-labs/shared/lab-dimension.css?v=${version}"><link rel="stylesheet" href="/curriculum/learning-labs/shared/studio.css?v=${version}">${extra}</head><body class="curriculum-product">${body}</body></html>\n`;

function standalone(question) {
  return (
    question.type === "multiple-choice" &&
    Array.isArray(question.choices) &&
    question.choices.length >= 2 &&
    Number.isInteger(question.correctIndex) &&
    typeof question.stem === "string" &&
    question.explanation &&
    !/(shown|above|below|this graph|this table|the diagram|in the picture|the previous)/i.test(
      question.stem,
    )
  );
}
const lessonTitles = new Set([...sources.values()].map((c) => c.title.trim().toLowerCase()));
const catalog = [];

/** `{ universe: [...] }` when a Math Universe game teaches one of these lessons, else `{}`. */
function universeFor(labLessons) {
  const games = UNIVERSE_GAMES.filter((g) => g.lessons.some((l) => labLessons.includes(l)));
  if (!games.length) return {};
  return {
    universe: games.map((g) => ({
      id: g.id,
      title: g.title,
      genre: g.genre,
      tagline: g.tagline,
      href: launchHref(
        g,
        labLessons.find((l) => g.lessons.includes(l)),
      ),
    })),
  };
}
for (const blueprint of blueprints) {
  const unit = Number(blueprint.lessons[0].split("-")[0]);
  if (
    blueprint.lessons.length > 2 ||
    blueprint.lessons.some((id) => Number(id.split("-")[0]) !== unit)
  )
    throw new Error(`Invalid lesson grouping: ${blueprint.id}`);
  const lessons = blueprint.lessons.map((id) => {
    const c = sources.get(id),
      intro = c.launch?.conceptIntro;
    if (!intro?.iDo?.lines?.length) throw new Error(`Missing worked example ${id}`);
    return {
      id,
      title: c.title,
      standard: c.standard,
      objective: c.contentObjective,
      languageObjective: c.languageObjective,
      concept: {
        heading: intro.heading,
        intro: intro.intro,
        keyIdea: intro.keyIdea,
        worked: intro.iDo,
        together: intro.weDo,
      },
      vocabulary: c.vocabulary
        .map((v) => ({ term: v.term, definition: v.definition, example: v.visual || "" }))
        .filter((v) => v.term && v.definition && !isLessonName(v.term, lessonTitles)),
    };
  });
  const vocabulary = [
    ...new Map(lessons.flatMap((l) => l.vocabulary).map((v) => [vocabKey(v.term), v])).values(),
  ];
  const practice = {};
  for (const [level, sourceLevel] of Object.entries(LEVELS)) {
    const tier = Object.keys(LEVELS).indexOf(level),
      bank = [];
    for (const id of blueprint.lessons) {
      const candidates = sources.get(id).practice[sourceLevel] || [];
      const mc = candidates.filter(standalone).slice(0, 4);
      for (const [i, p] of mc.entries())
        bank.push({
          id: `${level}-${id}-choice-${i}`,
          lesson: id,
          type: "choice",
          prompt: p.stem,
          choices: p.choices,
          answer: p.correctIndex,
          explanation: p.explanation,
          feedback: p.choiceFeedback || [],
          hints: p.hints || [p.hint].filter(Boolean),
        });
      const error = candidates.find(
        (p) =>
          p.type === "error-analysis" && p.workedExample?.length && Number.isInteger(p.errorStep),
      );
      if (error)
        bank.push({
          id: `${level}-${id}-repair`,
          lesson: id,
          type: "repair",
          prompt: error.title || "Find the first incorrect step",
          steps: error.workedExample.map((s) => `${s.label}: ${s.work}`),
          answer: error.errorStep,
          explanation: error.correctWork || error.explanation,
          hints: error.hints || [],
        });
      const reflection = candidates.find(
        (p) =>
          p.type === "open-response" &&
          (p.stem || p.prompt) &&
          !/(shown|above|below|this graph|this table|the diagram|in the picture|in your book|the previous)/i.test(
            p.stem || p.prompt,
          ),
      );
      if (reflection)
        bank.push({
          id: `${level}-${id}-explain`,
          lesson: id,
          type: "explain",
          prompt: reflection.stem || reflection.prompt,
          frame: reflection.sentenceFrame || reflection.sentenceStems?.[0] || "",
          explanation:
            reflection.modelAnswer ||
            reflection.sampleAnswer ||
            reflection.explanation ||
            "Compare your reasoning with the lesson objective. Identify the quantities, show a valid representation or calculation, and explain why the result makes sense.",
          hints: reflection.hints || [reflection.hint].filter(Boolean),
        });
      // Keep session boundaries: a core lab uses only the current Session 1
      // fresh check. Session 2 remains in the separately assigned Apply Day.
      const sourceLesson = id.replace("-", ".");
      const sourceCheck = UNMAPPED_REVEAL_LESSONS.has(id)
        ? null
        : revealConcepts.lessons[sourceLesson]?.[0];
      if (sourceCheck)
        bank.push({
          id: `${level}-${id}-reveal-fresh-check`,
          lesson: id,
          type: "explain",
          evidenceMode: "fresh-check",
          prompt: sourceCheck.check,
          explanation: sourceCheck.check_key,
          frame:
            level === "support"
              ? "My claim is ___. My mathematical evidence is ___. This supports my claim because ___."
              : "",
          hints: [
            "Identify the quantities and what the question asks you to find.",
            "Choose a model or calculation. Label the quantities and check that your evidence supports your claim.",
          ],
          source: {
            path: revealConcepts.sourcePath,
            sha256: revealConcepts.sha256,
            lesson: sourceLesson,
            session: 1,
          },
        });
    }
    const values = [...blueprint.model.values],
      fields = controls(blueprint.model);
    if (blueprint.model.kind === "division" && tier > 0) {
      // A count of shipments has to come out whole: 15.6 ÷ 1.2 = 13 and 16.8 ÷ 1.2 = 14.
      values.splice(0, 2, Number((1.2 * (12 + tier)).toFixed(1)), 1.2);
    } else {
      values[0] = Math.min(
        fields[0].max,
        Math.max(fields[0].min, values[0] + tier * fields[0].step),
      );
    }
    bank.push({
      id: `${level}-model`,
      type: "number",
      ...modelQuestion(blueprint.model, values, fields, 0.000051),
    });
    for (const [i, task] of originalPractice(blueprint.model).entries())
      bank.push({ id: `${level}-original-${i}`, type: "number", ...task, tolerance: 0.000051 });
    if (bank.length < 5) throw new Error(`Insufficient practice for ${blueprint.id} ${level}`);
    practice[level] = bank;
  }
  const lab = {
    schemaVersion: 1,
    ...blueprint,
    unit,
    unitName: unitNames[unit - 1],
    accent: palette[unit - 1],
    emblem: labEmblem(blueprint.model.kind),
    lessons,
    vocabulary,
    practice,
    // Math Universe games for these lessons: the Games stage launches straight into them.
    ...universeFor(blueprint.lessons),
    source:
      "Instruction and selected practice adapted from the connected EduWonderLab lesson content. Investigations, creation tasks, and model puzzles are original supplementary activities.",
  };
  const dir = join(destination, blueprint.id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "content.json"), `${JSON.stringify(lab, null, 2)}\n`);
  const label = blueprint.lessons.map((x) => x.replace("-", ".")).join(" & ");
  const assets = labAssets(blueprint.id);
  writeFileSync(
    join(dir, "index.html"),
    injectUtilityBar(
      page(
        blueprint.title,
        `<a class="skip-link" href="#workspace">Skip to activity</a>${courseNav("labs")}${mathStudioBar(blueprint)}<div id="lab-root" data-lab="${blueprint.id}"><nav class="crumbs" aria-label="Breadcrumb"><a href="/curriculum/">Curriculum</a><a href="/curriculum/learning-labs/">Learning labs</a></nav><main><h1>${esc(blueprint.title)}</h1><p>${esc(blueprint.mission)}</p><p>Lessons ${label}. Loading your activities…</p><noscript>This lab needs JavaScript. You can still <a href="/lessons/${blueprint.lessons[0]}/">open the connected lesson</a>.</noscript></main></div><script type="module" src="/curriculum/learning-labs/shared/app.mjs?v=${version}"></script>${assets.body}`,
        `${predictStyles(unit)}<link rel="canonical" href="https://eduwonderlab.com/curriculum/learning-labs/${blueprint.id}/"><link rel="stylesheet" href="/curriculum/learning-labs/shared/phone-shell.css?v=${version}">${mathStudioBar(blueprint) ? '<link rel="stylesheet" href="/assets/math-studio/stage-bar.css">' : ""}${assets.head}`,
      ),
      join(dir, "index.html"),
    ),
  );
  catalog.push({
    id: blueprint.id,
    title: blueprint.title,
    icon: blueprint.icon,
    unit,
    unitName: lab.unitName,
    lessons: blueprint.lessons,
    lessonTitles: lessons.map((l) => l.title),
    mission: blueprint.mission,
    model: blueprint.model.kind,
    mode: blueprint.model.mode,
    finale: blueprint.finale,
    href: `/curriculum/learning-labs/${blueprint.id}/`,
    accent: lab.accent,
  });
}
writeFileSync(
  join(REPO_ROOT, "data/learning-labs.json"),
  JSON.stringify(
    {
      schemaVersion: 1,
      category: "Interactive Learning Labs",
      lessonCount: covered.length,
      labCount: catalog.length,
      labs: catalog,
    },
    null,
    2,
  ) + "\n",
);
const catalogHtml = catalogBody({ catalog, unitNames, lessonCount: covered.length, version });
writeFileSync(
  join(destination, "index.html"),
  withCurriculumShell(
    page(
      "Interactive Learning Labs",
      catalogHtml,
      `<link rel="stylesheet" href="/curriculum/learning-labs/shared/catalog.css" />`,
    ),
    "labs",
  ),
);

// Additive splice: preserve hand-edited curriculum content and all other links.
const unitPath = join(REPO_ROOT, "curriculum/units/index.html");
let unitHtml = readFileSync(unitPath, "utf8").replace(
  /\s*<!-- learning-lab:[\w-]+ -->[\s\S]*?<!-- \/learning-lab -->/g,
  "",
);
for (const item of catalog)
  for (const id of item.lessons) {
    const practiceSlot = new RegExp(
      `(<!-- (?:practice-studio|lesson-path):${id} -->[\\s\\S]*?<!-- /(?:practice-studio|lesson-path) -->)`,
    );
    const pattern = practiceSlot.test(unitHtml)
      ? practiceSlot
      : new RegExp(`(<a\\b[^>]*href="/lessons/${id}/"[^>]*>[\\s\\S]*?</a\\s*>)`);
    if (!pattern.test(unitHtml)) throw new Error(`Missing curriculum lesson anchor: ${id}`);
    unitHtml = unitHtml.replace(
      pattern,
      `$1\n                <!-- learning-lab:${id} --><a class="res" href="${item.href}">Interactive Learning Lab: ${esc(item.title)}</a><!-- /learning-lab -->`,
    );
  }
writeFileSync(unitPath, unitHtml);
console.log(
  `Generated ${catalog.length} distinct labs, ${covered.length} lesson connections, three practice levels per lab.`,
);
