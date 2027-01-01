import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { interactiveVisualHost } from "@eduwonderlab/engine/core/interactive-visual.js";
import {
  augmentVocabWithGlossary,
  MATH_ACRONYMS,
} from "@eduwonderlab/engine/core/math-glossary.js";
import { toolMeta } from "@eduwonderlab/engine/core/tool-catalog.js";
import {
  hasRealVocabImage,
  resolveVocabImage,
  vocabImageAlt,
} from "@eduwonderlab/engine/core/vocab-images.js";
import { buildVocabMatcher } from "@eduwonderlab/engine/core/vocab-match.js";
import {
  detectVisualTopic,
  isPrintableProblem,
  selectMorePracticeProblems,
  selectTieredQuickCheckProblems,
} from "./homework-alignment.mjs";
import { ANSWER_MATCH_JS } from "./homework-answer-match.mjs";
import { HOMEWORK_GAME_JS } from "./homework-games.mjs";
import {
  displayLessonId,
  familyTitlesEs,
  HOMEWORK_TABS_JS,
  homeworkPageLabel,
  learningTonight,
  renderCheckTab,
  renderDoneTab,
  renderHelpContent,
  renderHelpDrawer,
  renderHelpModal,
  renderHomeworkTabs,
  renderLearnTab,
  renderMoreContent,
  renderPhotoboothTab,
  renderPlayTabPanel,
  renderProblemHintButton,
  renderQuickCheckIntro,
  renderRefrigeratorSheet,
  renderWelcomeBanner,
  renderWordsTab,
  renderWordsToKnow,
  renderWorkbenchTools,
  selectQuickCheckProblems,
  vocabQuizItems,
} from "./homework-guided-notes.mjs";
import { MATH_INPUT_JS, renderMathKeypad } from "./homework-math-input.mjs";
import { STUDIO_SKIN_JS } from "./homework-studio-skin.mjs";
import { renderVisualMathLab, SAME_VALUE_LAB_JS, VISUAL_LABS_JS } from "./homework-visual-labs.mjs";
import { renderIconSprite } from "./lib/family-icons.mjs";
import { vocabKey, withPlainDefinitions } from "./lib/family-plain-definitions.mjs";
import { familyTable, familyTableHead, familyTableTag } from "./lib/family-table.mjs";
import { WEB_PRINT_CSS } from "./lib/family-takehome-css.mjs";
import { stampForUnit, WORKSPACE_JS, workspaceHtml } from "./lib/family-workspace.mjs";
import { A11Y_CSS, a11yMarkup } from "./lib/homework-a11y.mjs";
import { act, actOn, EL, EV, HOMEWORK_ACTIONS_JS } from "./lib/homework-actions.mjs";
import { backgroundBundle, backgroundRuntime } from "./lib/homework-background.mjs";
import { CASE_FILE_JS, renderCaseFile } from "./lib/homework-case-file.mjs";
import { CONFUSED_GROWNUP_JS } from "./lib/homework-confused-grownup.mjs";
import { LEGACY_SHELL_CSS } from "./lib/homework-design-links.mjs";
import { DOMINO_DUO_JS } from "./lib/homework-domino-duo.mjs";
import {
  MISSION_PRACTICE_COUNT,
  pickMystery,
  renderExperienceDialogs,
  renderGoalPips,
} from "./lib/homework-experience.mjs";
import { EXPERIENCE_JS } from "./lib/homework-experience-js.mjs";
import { renderImprove } from "./lib/homework-flow.mjs";
import { FLOW_JS } from "./lib/homework-flow-js.mjs";
import { HOMEWORK_FRACTIONS_JS } from "./lib/homework-fractions.mjs";
import { HERO_JS, READER_BOOT_JS } from "./lib/homework-hero.mjs";
import { labFiles, labHold, labTag } from "./lib/homework-lab.mjs";
import { renderExploreMoreSheet } from "./lib/homework-mission.mjs";
import { MISSION_JS } from "./lib/homework-mission-js.mjs";
import { renderMathMysterySection } from "./lib/homework-mystery-engine.mjs";
import { PRACTICE_JS } from "./lib/homework-practice-js.mjs";
import { applyPracticeReview, loadPracticeReview } from "./lib/homework-practice-review.mjs";
import { PRINT_JS } from "./lib/homework-print.mjs";
import {
  PRINT_PLAN_JS,
  renderPrintPlanButton,
  renderPrintPlanSheets,
} from "./lib/homework-print-plan.mjs";
import {
  answerKeyLines,
  englishChoiceFeedback,
  familyCoachLevels,
  matchingPairs,
  normalizeDragSort,
  questionGuide,
  renderPercentBarSvg,
  renderProblemVisualModel,
  spanishChoiceFeedback,
  tableModel,
} from "./lib/homework-problems.mjs";
import {
  radarAssets,
  radarNotes,
  radarOptionsAttrs,
  radarPageScript,
  withRadar,
} from "./lib/homework-radar.mjs";
import { SCRATCHPAD_JS } from "./lib/homework-scratchpad.mjs";
import { SESSION_FLOW_JS } from "./lib/homework-session-flow.mjs";
import {
  DESIGN_HEAD_MARK,
  externalizeSharedCode,
  staleSharedFiles,
  writeSharedFiles,
} from "./lib/homework-shared-assets.mjs";
import { sparkFiles, sparkTag } from "./lib/homework-spark.mjs";
import { renderStudioButtons, STUDIO_JS } from "./lib/homework-studio.mjs";
import { STUDIO_PLUS_JS } from "./lib/homework-studio-plus-js.mjs";
import { tryFirstFiles, tryFirstHead, tryFirstTag } from "./lib/homework-try-first.mjs";
import { renderPrintFooter, renderProblemAsk } from "./lib/homework-v3-learn.mjs";
import { V3_LEARN_JS } from "./lib/homework-v3-learn-assets.mjs";
import { v4Files, v4Tags } from "./lib/homework-v4.mjs";
import { vocabHolds } from "./lib/homework-vocab-hold.mjs";
import { popFiles, popTag } from "./lib/homework-vocab-pop.mjs";
import { VOICE_JS } from "./lib/homework-voice.mjs";
import { workedExampleFor } from "./lib/homework-worked-example.mjs";
import { ROLE_LABELS, selectYourTurn } from "./lib/homework-your-turn.mjs";
import { compareFamilyHomeworkIds, generatesFamilyHomework } from "./lib/lesson-scope.mjs";
import { isGeneratedFresh, writeGenerated } from "./lib/preserve-injected.mjs";
import { toHomeworkShape } from "./lib/review-lesson-shape.mjs";

const tableSpanishPath = new URL("../data/homework-table-spanish.json", import.meta.url);
const tableSpanish = existsSync(tableSpanishPath)
  ? JSON.parse(readFileSync(tableSpanishPath, "utf8"))
  : {};
const choiceSpanish = JSON.parse(
  readFileSync(new URL("../data/homework-choices-spanish.json", import.meta.url), "utf8"),
);
/* Spanish for open-response sentence starters, keyed by the exact English.
   54 of 56 starters had none, so a Spanish-mode page offered an English
   frame to insert. */
const startersSpanishPath = new URL("../data/homework-starters-spanish.json", import.meta.url);
const startersSpanish = existsSync(startersSpanishPath)
  ? JSON.parse(readFileSync(startersSpanishPath, "utf8"))
  : {};
const tableEs = (en, authored) => authored || tableSpanish[String(en)] || "";
/** What a table row already prints, in both languages: copying it into a blank is not an answer. */
const rowGivens = (row) =>
  row
    .filter((cell) => !cell.isEditable)
    .flatMap((cell) => [cell.val, tableEs(cell.val, cell.valEs)])
    .filter(Boolean);
function langOption(value, en, es = "") {
  return `<option value="${esc(value)}" data-text-en="${esc(en)}" data-text-es="${esc(es || en)}">${esc(en)}</option>`;
}

/** --check writes nothing and exits non-zero if any committed page has drifted. */
const CHECK = process.argv.includes("--check");
/** --only=4-5,5-1 regenerates just those pages (and keeps older shared files). Never the way to ship. */
const ONLY = process.argv
  .find((a) => a.startsWith("--only="))
  ?.slice(7)
  .split(",")
  .filter(Boolean);

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

/** Authored Session 2 practice, keyed by part2 lesson id. See the file's own
 *  $comment, and tools/part-two-session2-practice.test.mjs for the answer key
 *  verification. Absent file = every Part 2 keeps its inherited pool. */
const SESSION2_PRACTICE = (() => {
  const path = join(root, "data", "part-two-session2-practice.json");
  if (!existsSync(path)) return {};
  try {
    return applyFeedbackAdditions(
      JSON.parse(readFileSync(path, "utf8")).lessons || {},
      loadFeedbackAdditions(root),
    );
  } catch (e) {
    throw new Error(`data/part-two-session2-practice.json is unreadable: ${e.message}`);
  }
})();

import { LESSONS_DIR as lessonsDir } from "../tools/lib/curriculum-source.mjs";
import {
  applyFeedbackAdditions,
  loadFeedbackAdditions,
} from "./lib/part-two-feedback-additions.mjs";

/** Off-skill pool items to hide, and authored replacements — see lib/homework-practice-review.mjs. */
const PRACTICE_REVIEW = loadPracticeReview(root);

// Match core/flagship lessons like "3-2" or "3-2-flagship"
// Folders this generator will consider at all. `generatesFamilyHomework` then
// decides: core lessons always, anything else only when its config opts in.
const HOMEWORK_DIR_RE = /^[0-9][0-9a-z-]*$/;
/** Spanish lesson titles (the same file the hero reads), for the Studio 4.0 trophy cubes. */
const V4_TITLES_ES = JSON.parse(
  readFileSync(join(root, "data", "family-homework-titles-es.json"), "utf8"),
);

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escAttr(s) {
  return String(s ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'");
}

// Precompute the tap-to-define vocab glossary the family homework page ships as
// data. The page is standalone HTML, so it cannot import the engine: the match
// index is built here in Node with the SAME shared code the lesson pages use —
// `augmentVocabWithGlossary` (lesson words plus the grade-6 glossary and its
// acronyms) fed to `buildVocabMatcher` (longest-surface-first, plural-tolerant,
// alias-aware) — and handed to the browser as `regexSource` + `lookup`.
//
// This used to be a hand-copied subset of that matcher over `config.vocabulary`
// ALONE, which is why a family opening the homework never got a popup for
// "fraction": the word is in the shared glossary, not in any lesson's own list,
// so the homework page underlined it nowhere while the lesson page underlined it
// everywhere. The copy had also drifted — no "-ies" plural (so "identity
// properties" matched nothing), no property aliases, no case-sensitivity rule.
// Building from the shared index is what keeps the two in step.
//
// Returns null when nothing is matchable. `entries` is indexed to the AUGMENTED
// list so the lookup's stored indices resolve directly; the Word Wall tab keeps
// rendering the lesson's own vocabulary only, so family flashcards do not
// suddenly grow 96 glossary cards.
let _cachedBankItems = null;
function loadFullVocabBank() {
  if (_cachedBankItems) return _cachedBankItems;
  try {
    const bankPath = join(root, "vocab-hub/vocab-bank.json");
    if (existsSync(bankPath)) {
      const data = JSON.parse(readFileSync(bankPath, "utf8"));
      _cachedBankItems = Array.isArray(data.items) ? data.items : [];
      return _cachedBankItems;
    }
  } catch (_e) {}
  return [];
}

/**
 * Words a parent does not need a popup for.
 *
 * `buildVocabGlossary` loads the FULL 349-term Grade 6 bank into the matcher so
 * a family can tap any math word on the page. That is right for the Tier-3
 * vocabulary a lesson is actually teaching — reciprocal, quotient, dividend —
 * and wrong for the everyday arithmetic words that carry the sentences around
 * it. On lesson 6-1 the Learn panel opened with five buttons in its first
 * sentence, on "divide", "whole number" and "fraction", which is what makes a
 * family page read as technical: the page appears to think you might not know
 * what a fraction is.
 *
 * These stay ordinary words HERE, on the family page. They keep their glossary
 * entries everywhere else — the lesson, the slides, the Words stop's own
 * flashcards — because a sixth grader learning "divide" is a different reader
 * from the adult sitting next to them at 8pm.
 */
const FAMILY_VOCAB_STOPLIST = new Set([
  // Everyday arithmetic words that carry the sentences around the real terms.
  "add",
  "addition",
  "answer",
  "difference",
  "divide",
  "division",
  "double",
  "equal",
  "equation",
  "fraction",
  "half",
  "height",
  "length",
  "less",
  "measure",
  "model",
  "more",
  "multiply",
  "multiplication",
  "number",
  "pattern",
  "picture",
  "power",
  "share",
  "size",
  "subtract",
  "subtraction",
  "sum",
  "total",
  "whole",
  "whole number",
  "width",
  // Ordinary English that happens to be a glossary key. Each of these was
  // observed linkified on lesson 6-1, in a sentence about something else:
  // "What does 3 ÷ 1/4 MEAN?" (the statistical mean), "how many PER file?",
  // "Say each TERM out loud", "Choose one TOOL above", "MULTIPLE CHOICE" (the
  // problem-type badge, offering the definition of a multiple).
  "combine",
  "compare",
  "count",
  "graph",
  "greater than",
  "group",
  "less than",
  "line",
  "mean",
  "multiple",
  "origin",
  "part",
  "per",
  "piece",
  "point",
  "predict",
  "quadrant",
  // Bare "rate"; the real Grade-6 term is "unit rate", which is its own key and
  // is NOT stoplisted.
  "rate",
  "side",
  "term",
  "tool",
  "unit",
  "value",
]);

/** Acronym -> the full term whose definition it repeats ("LCM" -> "least common multiple"). */
const ACRONYM_BASE = new Map(
  MATH_ACRONYMS.flatMap((row) =>
    [row.acronym, ...[row.es].flat()].filter(Boolean).map((a) => [a, row.term]),
  ),
);

/**
 * Entries for the tap-to-define popup, plain wording first.
 *
 * `vocab` is the lesson's own list; `lessonId` picks the sense of a word that
 * means different things in different lessons ("base" in a percent lesson, a
 * parallelogram lesson, a power lesson). Everything the lesson does not list —
 * the shared glossary, the bank, the acronyms — gets the default sense, so the
 * shared file and every page agree on those entries (see buildVocabGlossary).
 *
 * `def` / `defEs` are the family wording (data/family-plain-definitions.json);
 * `formal` / `formalEs` keep the lesson's own authored definition for a "More
 * precisely" line; `example` is the plain example when there is one (else the
 * authored visual caption, kept as `exampleFormal`), with `exampleEs` beside it.
 */
function buildVocabEntries(vocab, lessonId = "") {
  const lessonList = withPlainDefinitions(Array.isArray(vocab) ? vocab : [], lessonId);
  // Terms THIS lesson declares are never suppressed: if tonight is about
  // fractions, the family page should still define "fraction". The stoplist
  // only trims what the shared glossary and the 349-term bank add on top.
  const lessonOwn = new Set(lessonList.map((v) => vocabKey(v && v.term)));
  const keep = (term) => {
    const key = vocabKey(term);
    return lessonOwn.has(key) || !FAMILY_VOCAB_STOPLIST.has(key);
  };
  let list = augmentVocabWithGlossary(lessonList).filter((v) => keep(v && v.term));
  const fullBank = loadFullVocabBank();
  const seen = new Set(list.map((v) => vocabKey(v && v.term)));
  for (const item of fullBank) {
    if (!item || !item.term) continue;
    const key = vocabKey(item.term);
    if (seen.has(key) || !keep(item.term)) continue;
    seen.add(key);
    list.push({
      term: item.term,
      termEs: item.termEs || "",
      definition: item.definition || "",
      definitionEs: item.definitionEs || "",
      visual: item.visual || "",
      image: item.image || "",
      caseSensitive: !!item.caseSensitive,
    });
  }
  // Words the lesson did not list take the default sense; an acronym repeats
  // its full term's wording, so "LCM" and "least common multiple" never differ.
  list = withPlainDefinitions(
    list.map((v) => (v.acronym ? { ...v, plain: true } : v)),
    "",
  );
  const byKey = new Map(list.filter((v) => !v.acronym).map((v) => [vocabKey(v.term), v]));
  list = list.map((v) => {
    const base = v.acronym && byKey.get(vocabKey(ACRONYM_BASE.get(v.term)));
    if (!base || !base.plain) return v;
    const { definition, definitionEs, formal, formalEs, plainExample } = base;
    return { ...v, definition, definitionEs, formal, formalEs, plainExample };
  });
  const matcher = buildVocabMatcher(list);
  if (!matcher) return null;

  const asText = (text) => String(text || "");
  const entries = list.map((v) => {
    const term = String((v && v.term) || "").trim();
    // A glossary example can turn the picture off ("image": "") when the shared picture shows different numbers.
    const noImage = v?.plainExample?.image === "";
    const img = noImage
      ? ""
      : hasRealVocabImage(term, v && v.image)
        ? resolveVocabImage(term, v && v.image)
        : v && v.image
          ? String(v.image)
          : "";
    const def = asText(v && v.definition);
    const defEs = asText(v && v.definitionEs);
    const plainExample = v && v.plainExample;
    const entry = {
      term,
      termEs: v && v.termEs ? String(v.termEs) : "",
      def,
      defEs,
      example: asText(plainExample ? plainExample.en : v && v.visual),
      img,
      imgAlt: img ? vocabImageAlt(term, def) : "",
      // Acronym entries ("MAD", "SA") answer only to their exact written form,
      // so the browser can tell them apart from the ordinary English word.
      cs: !!(v && v.caseSensitive),
    };
    if (v && v.formal) entry.formal = asText(v.formal);
    if (v && v.formalEs) entry.formalEs = asText(v.formalEs);
    if (plainExample) {
      entry.exampleEs = asText(plainExample.es);
      if (v.visual) entry.exampleFormal = asText(v.visual);
    }
    return entry;
  });

  return { entries, match: { regexSource: matcher.regexSource, lookup: matcher.lookup } };
}

// The glossary every lesson shares: the math-glossary terms plus the whole
// Grade 6 bank, in bank order, with no lesson's own terms. ~170 KB that used to
// be inlined byte-for-byte on every homework page. It is written once to a
// content-hashed file; a page ships only the entries that differ from it.
let _sharedVocab = null;
function sharedVocabEntries() {
  _sharedVocab ??= buildVocabEntries([])?.entries ?? [];
  return _sharedVocab;
}

/**
 * Split one lesson's glossary into what the page inlines and what it takes from
 * the shared file. `head` = entries this lesson adds (placed first, as before);
 * `skip` = indices of shared entries the page must not append because the head
 * already carries that term; `patch` = shared entries this lesson words
 * differently (same term, same position), keyed by shared index. The browser
 * rebuilds `head + (shared with patch) minus skip`, which is asserted here to
 * equal the old full list entry for entry, so every index in `match.lookup`
 * still points at the same entry. Patching keeps one differently-worded term
 * near the end of the list from inlining the whole glossary (2-4 inlined 97
 * entries for two acronym rows).
 */
function buildVocabGlossary(vocab, lessonId = "") {
  const built = buildVocabEntries(vocab, lessonId);
  if (!built) return null;
  const shared = sharedVocabEntries();
  const all = built.entries;
  for (let k = 0; k <= all.length; k++) {
    const head = all.slice(0, k);
    const headKeys = new Set(head.map((e) => vocabKey(e.term)));
    const skip = [];
    shared.forEach((e, i) => {
      if (headKeys.has(vocabKey(e.term))) skip.push(i);
    });
    if (all.length - k !== shared.length - skip.length) continue;
    const skipSet = new Set(skip);
    const restIdx = shared.map((_, i) => i).filter((i) => !skipSet.has(i));
    if (!restIdx.every((si, j) => vocabKey(shared[si].term) === vocabKey(all[k + j].term)))
      continue;
    const patch = {};
    restIdx.forEach((si, j) => {
      if (JSON.stringify(shared[si]) !== JSON.stringify(all[k + j])) patch[si] = all[k + j];
    });
    return { head, skip, patch, match: built.match, entries: all };
  }
  throw new Error("homework glossary: the lesson list is not head + shared entries");
}

const PROBLEM_TYPE_LABELS = {
  "multiple-choice": { en: "MULTIPLE CHOICE", es: "OPCIÓN MÚLTIPLE" },
  "drag-sort": { en: "DRAG SORT", es: "CLASIFICAR ARRASTRANDO" },
  "drag-order": { en: "DRAG ORDER", es: "ORDENAR ARRASTRANDO" },
  "fill-table": { en: "FILL TABLE", es: "COMPLETAR LA TABLA" },
  "matching-game": { en: "MATCHING GAME", es: "JUEGO DE PAREJAS" },
  "open-response": { en: "OPEN RESPONSE", es: "RESPUESTA ABIERTA" },
  "error-analysis": { en: "ERROR ANALYSIS", es: "ANÁLISIS DE ERRORES" },
};

function renderProblemTypeChip(displayType) {
  const fallback = String(displayType || "")
    .replace(/-/g, " ")
    .toUpperCase();
  const label = PROBLEM_TYPE_LABELS[displayType];
  if (!label) return `<div class="problem-type-badge">${esc(fallback)}</div>`;
  return `<div class="problem-type-badge"><span class="lang-en">${esc(label.en)}</span><span class="lang-es" lang="es">${esc(label.es)}</span></div>`;
}

/* Bilingual problem text. Every other surface on the page uses the
   .lang-en / .lang-es span pair that the language selector toggles; the math
   problems themselves were the one place that emitted bare English, so
   "Solo Español" left the whole Check tab in English even for the problems
   whose config already carried curated Spanish.

   Falls back to English-only markup when no Spanish is authored — an
   untranslated stem must still be readable, never blank. Curated Spanish is
   the ONLY source: nothing here derives or machine-translates. */
function bi(en, es) {
  const enText = String(en ?? "");
  const esText = String(es ?? "").trim();
  if (!esText || esText === enText) return esc(enText);
  return `<span class="lang-en">${esc(enText)}</span><span class="lang-es" lang="es">${esc(esText)}</span>`;
}

/* True when a stem/choice carries no Spanish, so the page can mark itself for
   the coverage validator without changing what a family sees. */
function esMissing(en, es) {
  const enText = String(en ?? "").trim();
  const esText = String(es ?? "").trim();
  return !!enText && !esText;
}

// Deterministic 32-bit string hash → seed. Keeps the generator reproducible so a
// no-op regeneration produces a zero diff (Math.random() previously reshuffled
// ~23 files on every run, burying real changes in noise).
function seedFrom(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// mulberry32 — small, fast, well-distributed seeded PRNG.
function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleSteps(steps, correctOrder, seedKey = "") {
  const out = [...steps];
  const rand = seededRandom(seedFrom(`${seedKey}|${steps.join("|")}`));
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (correctOrder.length > 1 && out.every((s, i) => s === correctOrder[i])) {
    return [out[out.length - 1], ...out.slice(0, -1)];
  }
  return out;
}

function _isPrintable(it) {
  if (!it || typeof it !== "object") return false;
  return [
    "multiple-choice",
    "fill-table",
    "matching-game",
    "drag-sort",
    "error-analysis",
    "open-response",
  ].includes(it.type);
}

function _selectProblems(practice = {}, config = {}) {
  return selectQuickCheckProblems(practice, config);
}

function lessonConfigs() {
  const out = [];
  for (const dir of readdirSync(lessonsDir, { withFileTypes: true })) {
    if (!dir.isDirectory() || !HOMEWORK_DIR_RE.test(dir.name)) continue;
    const cfgPath = join(lessonsDir, dir.name, "config.json");
    if (!existsSync(cfgPath)) continue;
    try {
      const config = JSON.parse(readFileSync(cfgPath, "utf8"));
      if (!generatesFamilyHomework(dir.name, config)) continue;
      // A bridge/Apply-Day lesson states its practice as `groupLevels`; restate
      // it in the numbered-lesson shape every consumer below was written for.
      const shaped = toHomeworkShape(config);
      // Merge curated bilingual family-homework notes from sidecar data file.
      // Sidecar keeps lesson configs lean; inline config.familyNotes wins on conflict.
      const notesPath = join(root, "data", "family-homework-notes", `${dir.name}.json`);
      if (existsSync(notesPath)) {
        try {
          const notes = JSON.parse(readFileSync(notesPath, "utf8"));
          shaped.familyNotes = { ...notes, ...(shaped.familyNotes || {}) };
          /* A Part 2 config carries the CORE lesson's vocabulary verbatim —
             `generate-part-two.mjs` lists it under CARRIED — so the Words step
             offers session ONE's terms on a page whose whole subject is session
             two's. 3-1's Part 2 teaches scale factor and equivalent ratios and
             named neither. A sidecar may therefore state the session's own word
             list; it replaces rather than appends, because the family page shows
             every term it is given and a session-one term is not wrong, just not
             tonight's. The lesson's own `vocabulary` is untouched — worksheets,
             slides and the printable all render that field. */
          if (Array.isArray(notes.vocabulary) && notes.vocabulary.length) {
            shaped.vocabulary = notes.vocabulary;
          }
        } catch (e) {
          console.error(`Bad family-homework sidecar for ${dir.name}: ${e.message}`);
        }
      }
      /* A `-part2` page is the lesson's SECOND SESSION, taught with the same
         manipulative as the first — but the Apply-Day config carries only the
         Apply problem, so 13 of them declare no diagram at all and the family
         page came out with no interactive model where every other homework has
         one. Borrow the core lesson's, which is the tool that was on screen
         both days. Only when the Part 2 config offers none of its own. */
      if (dir.name.endsWith("-part2") && !selectLessonInteractiveModel(shaped)) {
        const baseId = dir.name.slice(0, -"-part2".length);
        const basePath = join(lessonsDir, baseId, "config.json");
        if (existsSync(basePath)) {
          try {
            const base = JSON.parse(readFileSync(basePath, "utf8"));
            const baseNotesPath = join(root, "data", "family-homework-notes", `${baseId}.json`);
            if (existsSync(baseNotesPath)) {
              base.familyNotes = JSON.parse(readFileSync(baseNotesPath, "utf8"));
            }
            const inherited = lessonModelCandidates(base)[0];
            if (inherited) shaped.reviewDiagram = inherited;
          } catch (e) {
            console.error(`Could not read ${baseId} for ${dir.name}: ${e.message}`);
          }
        }
      }
      /* The lesson's living scene (launch.conceptIntro.livingScene) is the concept's film. A
         later session of the same lesson (-part2, -part3) or a combined practice page
         (6-1-6-2-practice) is the same concept again, so it shows its base lesson's scene: the
         first lesson id in the page id. Those configs carry no launch block of their own; nothing
         else about the page changes. */
      const livingBase = dir.name.match(/^(\d+-\d+)-/)?.[1];
      if (livingBase && !shaped.launch?.conceptIntro?.livingScene) {
        const basePath = join(lessonsDir, livingBase, "config.json");
        if (existsSync(basePath)) {
          try {
            const living = JSON.parse(readFileSync(basePath, "utf8")).launch?.conceptIntro
              ?.livingScene;
            if (living) {
              shaped.launch = {
                ...(shaped.launch || {}),
                conceptIntro: { ...(shaped.launch?.conceptIntro || {}), livingScene: living },
              };
            }
          } catch (e) {
            console.error(
              `Could not read ${livingBase} living scene for ${dir.name}: ${e.message}`,
            );
          }
        }
      }
      /* A Part 2 whose session has AUTHORED practice uses it instead of the
         pool it inherits from day one. `buildGroupLevels` in
         generate-part-two.mjs sources every Part 2's items from the PARENT
         lesson's parallel banks, which drill the parent's skill — so 3-1
         session 2 taught splitting a total with a tape diagram and then asked
         "write the ratio" fifteen times. This replaces the tiers rather than
         appending, because leaving the inherited items in place leaves the
         family answering the other session's questions. Lessons absent from the
         file are untouched and are listed by `npm run report:part-two-practice`. */
      const authoredPractice = SESSION2_PRACTICE[dir.name];
      if (authoredPractice) {
        shaped.practice = {
          ...(shaped.practice || {}),
          approaching: authoredPractice.approaching || [],
          onLevel: authoredPractice.onLevel || [],
          extending: authoredPractice.extending || [],
          optional: [],
        };
      }
      shaped.practice = applyPracticeReview(dir.name, shaped.practice, PRACTICE_REVIEW[dir.name]);
      out.push({ id: dir.name, config: shaped });
    } catch (err) {
      console.error(`Skipping ${dir.name}: ${err.message}`);
    }
  }
  out.sort((a, b) => compareFamilyHomeworkIds(a.id, b.id));
  return out;
}

// ---------------------------------------------------------------------------
// Family-homework problem scaffolding
// Every Quick Check problem gets clear step-by-step guidance, a visual model to
// reason with, and room to show work — on screen (saved) and in print.
// ---------------------------------------------------------------------------

// Neutral drawing space: the authored question supplies the mathematical method.
const SVG_GRID = `<svg viewBox="0 0 320 160" class="hw-visual-svg" role="img" aria-label="Blank grid to draw a model"><rect x="10" y="10" width="300" height="140" fill="var(--fm-raised)" stroke="var(--fm-primary)" stroke-width="1.5"/>${Array.from({ length: 14 }, (_, i) => `<line x1="${10 + (i + 1) * 20}" y1="10" x2="${10 + (i + 1) * 20}" y2="150" stroke="var(--fm-m-whole)" stroke-width="1"/>`).join("")}${Array.from({ length: 6 }, (_, i) => `<line x1="10" y1="${10 + (i + 1) * 20}" x2="310" y2="${10 + (i + 1) * 20}" stroke="var(--fm-m-whole)" stroke-width="1"/>`).join("")}</svg>`;

// Visual model + "show your work" space. Persists (saveState) and prints with lines.
function renderWorkspace(pIdx, g, topic, customVisual = null, unit = 0) {
  const visual = customVisual || SVG_GRID;
  // Restore the graphing surfaces while keeping the corrected question-specific
  // coaching. Do not use number lines for fraction division or statistics.
  const itype =
    {
      "number-line": "number-line",
      inequalities: "number-line",
      "coordinate-plane": "coordinate-plane",
      area: "grid",
    }[topic] || null;

  // Interactive graphing topics (number line, coordinate plane, grid): the static
  // SVG is hydrated into a tap-to-graph widget by NeftGraph. A hidden input lets
  // the answer persist through the existing saveState()/loadState() pipeline.
  const interactivePad = itype
    ? `<div class="hw-visual-frame hw-interactive" data-interactive="${itype}" data-pidx="${pIdx}">
            ${visual}
            <div class="hw-graph-controls" data-graph-controls></div>
            <button type="button" class="hw-graph-reset" data-graph-reset><span class="lang-en">↺ Reset</span><span class="lang-es" lang="es">↺ Reiniciar</span></button>
            <div class="hw-graph-readout" data-graph-readout role="status" aria-live="polite"></div>
            <input type="hidden" class="custom-input" name="graph_${pIdx}" data-graph-state value="" />
          </div>`
    : "";

  const caption = itype
    ? { en: `👆 Tap to graph: ${g.draw}`, es: `👆 Toca para graficar: ${g.drawEs}` }
    : { en: `✏️ Draw your model: ${g.draw}`, es: `✏️ Dibuja tu modelo: ${g.drawEs}` };

  /* Closed by default. Every problem used to carry an open drawing grid AND a
     work box under it, which is most of why the Check stop ran ~15 phone
     screens for "about 7 minutes". One tap opens the whole workspace (pad,
     notes and the optional guide); saved work reopens it. The workspace is
     one component shared with the family word-problems page. */
  return workspaceHtml({
    key: `p${pIdx}`,
    notesId: `work_${pIdx}`,
    notesAttr: actOn("input", "saveState"),
    caption,
    tip: g.coach ? { en: g.coach, es: g.coachEs } : null,
    model: customVisual || "",
    stamp: stampForUnit(unit),
    padHtml: itype ? interactivePad : "",
    hostClass: "hw-workspace-toggle",
  });
}

/* The family answer key. Every practice problem ends with a closed
   <details> a parent can open to CHECK the work — the whole reason a family
   page exists is that someone at the kitchen table can say "yes, that's it"
   or "look again", and until now only multiple-choice ever showed its answer
   (after three misses), while matching, sorting, ordering, tables and
   open-response only ever said ✓ or ✗. The block is closed by default so the
   student still works first, and it prints closed so a paper copy stays a
   worksheet. The lines come from answerKeyLines() in lib/homework-problems.mjs,
   the same normalized models the problem itself renders from, so the key can
   never disagree with the auto-checker. */
/* The results a written answer should reach: every number the authored
   model answer states right after an "=" (2⁶ = … = 64 → 64). A student's
   explanation is compared against these to say whether it shows the key
   result — never to call it correct, which a string match cannot know. */
function openResponseKeyNumbers(it) {
  const model = String(
    it.modelAnswer || it.sampleAnswer || it.answer || it.exemplar || it.explanation || "",
  );
  /* The result of a chain is what follows its LAST "=" (2⁶ = 2 × 2 × … = 64
     → 64, not the 2 after the first). The first sentence with a chain states
     the answer; later ones are usually the contrast ("adding would give 13"). */
  for (const sentence of model.split(/(?<=[.!?])\s+/)) {
    const results = [...sentence.matchAll(/=\s*\$?(-?\d[\d,]*(?:\.\d+)?)/g)];
    if (results.length) return [results[results.length - 1][1].replace(/,/g, "")];
  }
  return [];
}

/* One printable page with every core answer, for families who work on paper.
   Printed only through its own button; the on-screen keys stay closed and
   hidden in a normal print so a paper copy is still a worksheet. */
function renderAnswerSheet(items, title) {
  const rows = items
    .map(({ it, labelEn, labelEs }) => {
      const { lines, note } = answerKeyLines(it, { translate: tableEs });
      const body =
        (lines.length
          ? `<ul>${lines.map((l) => `<li>${bi(l.en, l.es)}</li>`).join("")}</ul>`
          : "") + (note ? `<p>${bi(note.en, note.es)}</p>` : "");
      if (!body) return "";
      return `<li><strong>${bi(labelEn, labelEs)}</strong>${body}</li>`;
    })
    .join("");
  if (!rows) return "";
  return `
<section class="hw-answer-sheet" aria-hidden="true">
  <h2>${bi("Answer sheet", "Hoja de respuestas")} · ${esc(title)}</h2>
  <p>${bi("Try first. Then check and say why.", "Intenten primero. Luego revisen y digan por qué.")}</p>
  <ol>${rows}</ol>
</section>`;
}

// One sentence per line, for easier reading. "A." choice letters and titles do not end a sentence.
const SENTENCE_BREAK =
  /(?<!\b(?:[A-Z]|Mr|Mrs|Dr|Sr|Sra|vs)\.)(?<=[.?!]["”»]?)\s+(?=["“«¿¡]?[A-ZÁÉÍÓÚÑ])/;

function sentenceLines(html) {
  const parts = html.split(SENTENCE_BREAK);
  if (parts.length < 2) return html;
  return parts.map((part) => `<span class="hw-line">${part} </span>`).join("");
}

function renderAnswerKey(it, pIdx, solvedVisualSvg = "") {
  const { lines, note } = answerKeyLines(it, { translate: tableEs });
  if (!lines.length && !note) return "";
  const lineHtml = lines.map((line) => `<li>${bi(line.en, line.es)}</li>`).join("");
  // With no answer line above it, the note IS the answer (an open-response
  // whose worked reasoning lives in `explanation`), so call it that.
  const noteLabel = lines.length
    ? bi("Why:", "Por qué:")
    : bi("Sample answer:", "Respuesta de ejemplo:");
  const noteBody = note ? bi(note.en, note.es) : "";
  const noteLines = noteBody.includes("<span")
    ? noteBody.replace(/>([^<>]+)<\/span>/g, (_, text) => `>${sentenceLines(text)}</span>`)
    : sentenceLines(noteBody);
  const noteHtml = note
    ? `<p class="hw-answer-key-note"><strong>${noteLabel}</strong> ${noteLines}</p>`
    : "";
  const visualHtml = solvedVisualSvg
    ? `<div class="hw-answer-key-visual" style="margin:12px 0; text-align:center;">${solvedVisualSvg}</div>`
    : "";
  return `
      <details class="hw-answer-key" id="answer_key_${pIdx}">
        <summary>
          <span class="hw-answer-key-icon" aria-hidden="true">🔑</span>
          <span class="lang-en">Show the answer</span><span class="lang-es" lang="es">Ver la respuesta</span>
        </summary>
        <div class="hw-answer-key-body">
          <p class="hw-answer-key-label">${bi("Answer key for families — compare, then talk about why.", "Clave de respuestas para la familia — comparen y hablen del porqué.")}</p>
          <p class="hw-answer-key-try">${bi("Try it first! A wrong try still helps.", "¡Inténtenlo primero! Equivocarse también ayuda.")}</p>
          ${lineHtml ? `<ul class="hw-answer-key-lines">${lineHtml}</ul>` : ""}
          ${visualHtml}
          ${noteHtml}
        </div>
      </details>`;
}

/* The spoken name of a control, in both languages; setLanguageMode picks one.
   Units 1 and 10 are held and keep the English-only label they had. */
function spokenLabel(unit, en, es) {
  const held = unit === 1 || unit === 10;
  return `aria-label="${en}"` + (held ? "" : ` data-aria-en="${en}" data-aria-es="${es}"`);
}

function renderProblem(it, pIdx, topic = "fallback", opts = {}) {
  const type = it.type;
  let problemSubtype = "";

  const visualSvg = renderProblemVisualModel(it, "question");
  const solvedVisualSvg = renderProblemVisualModel(it, "solved");
  const workspaceSvg = renderProblemVisualModel(it, "workspace");
  const visualWrap = visualSvg
    ? `<div class="problem-visual-wrap">${visualSvg}</div>`
    : it.image
      ? `<div class="problem-visual-wrap"><img src="${esc(it.image)}" alt="${esc(it.imageAlt || it.stem || "Problem visual")}" class="problem-visual-img" /></div>`
      : "";

  let content = "";

  if (type === "multiple-choice") {
    const stem = it.stem || "";
    const stemEs = it.stemEs || "";
    const choices = it.choices || [];
    const choicesEs = choices.map(
      (choice, index) =>
        it.choicesEs?.[index] ||
        choiceSpanish[String(choice)] ||
        tableSpanish[String(choice)] ||
        "",
    );
    const correctIdx = it.correctIndex !== undefined ? it.correctIndex : 0;
    // Same rule as the answer key: the short family wording wins when there is one.
    const explanation = it.familyReason || it.explanation || "";
    const explanationEs = (it.familyReason ? it.familyReasonEs : it.explanationEs) || "";

    content = `
      <div class="problem-body">
        <p class="problem-stem"${esMissing(stem, stemEs) ? ' data-es-missing="stem"' : ""}>${bi(stem, stemEs)}</p>
        ${visualWrap}
        <div class="mc-options" data-correct="${correctIdx}" data-explanation="${esc(explanation)}"${explanationEs ? ` data-explanation-es="${esc(explanationEs)}"` : ""} data-hints='${esc(JSON.stringify(it.hints || []))}' data-hints-es='${esc(JSON.stringify(it.hintsEs || []))}' data-choice-feedback='${esc(JSON.stringify(englishChoiceFeedback(it)))}' data-choice-feedback-es='${esc(JSON.stringify(spanishChoiceFeedback(it)))}' data-choice-evidence='${esc(JSON.stringify(it.choiceEvidence || []))}' data-topic="${esc(topic)}"${radarOptionsAttrs(it)}>
          ${shuffleSteps(
            choices.map((_, index) => index),
            [],
            `${stem}|${pIdx}`,
          )
            .map(
              (cIdx) => `
            <label class="mc-option-label" id="label_q_${pIdx}_${cIdx}">
              <input type="radio" name="q_${pIdx}" value="${cIdx}" ${actOn("change", "saveState updateProgress", [])}>
              <span class="custom-radio"></span>
              <span class="choice-text">${bi(choices[cIdx], choicesEs[cIdx])}</span>
            </label>
          `,
            )
            .join("")}
        </div>
      </div>
    `;
  } else if (type === "matching-game") {
    const label =
      it.label || it.instructions || it.stem || "Match each item to its correct partner.";
    const labelEs =
      it.labelEs ||
      it.instructionsEs ||
      it.stemEs ||
      (it.label || it.instructions || it.stem ? "" : "Une cada elemento con su pareja correcta.");
    const pairs = matchingPairs(it);

    // Get unique sorted matches for dropdown options
    const allMatches = pairs.map((p) => p.match);
    const sortedMatches = [...new Set(allMatches)].sort();

    content = `
      <div class="problem-body">
        <p class="problem-stem"${esMissing(label, labelEs) ? ' data-es-missing="stem"' : ""}>${bi(label, labelEs)}</p>
        <div class="matching-pairs">
          ${pairs
            .map(
              (p, pairIdx) => `
            <div class="matching-row" data-term="${esc(p.term)}" data-correct="${esc(p.match)}">
              <div class="matching-term">${bi(p.term, p.termEs)}</div>
              <div class="matching-select-container">
                <select name="q_${pIdx}_pair_${pairIdx}" class="custom-select matching-select" aria-label="${esc(p.term)} / ${esc(p.termEs || p.term)}" ${actOn("change", "saveState updateProgress", [])}>
                  ${langOption("", "Choose a match", "Elige una pareja")}
                  ${sortedMatches.map((m) => langOption(m, m, pairs.find((p) => p.match === m)?.matchEs)).join("")}
                </select>
                <span class="feedback-badge"></span>
              </div>
            </div>
          `,
            )
            .join("")}
        </div>
        <div class="drag-controls" style="margin-top:10px;">
          <button class="btn btn-sm btn-secondary" type="button" ${act("resetMatchingProblem", pIdx)}>${bi("Reset matching", "Reiniciar parejas")}</button>
        </div>
      </div>
    `;
  } else if (type === "drag-sort") {
    const norm = normalizeDragSort(it);

    if (norm.kind === "order") {
      problemSubtype = "drag-order";
      const shuffledSteps = shuffleSteps(norm.steps, norm.correctOrder, `${pIdx}|${norm.label}`);
      content = `
      <div class="problem-body">
        <p class="problem-stem"${esMissing(norm.label, norm.labelEs) ? ' data-es-missing="stem"' : ""}>${bi(norm.label, norm.labelEs)}</p>
        <div class="drag-order-workspace" id="dragorder_${pIdx}" data-correct-order='${esc(JSON.stringify(norm.correctOrder))}' data-initial-order='${esc(JSON.stringify(shuffledSteps))}'>
          <div class="drag-order-list" id="orderlist_${pIdx}">
            ${shuffledSteps
              .map(
                (step, stepIdx) => `
              <div class="drag-order-row" draggable="true" id="order_${pIdx}_${stepIdx}" data-step-text="${esc(step)}" ${actOn("dragstart", "handleOrderDragStart", [EV])} ${actOn("dragend", "handleDragEnd", [EV])}>
                <span class="drag-order-handle" aria-hidden="true">☰</span>
                <span class="drag-order-num">${stepIdx + 1}</span>
                <span class="drag-order-text">${bi(step, it.itemsEs?.[norm.steps.indexOf(step)])}</span>
                <div class="drag-order-controls">
                  <button type="button" class="btn btn-sm btn-secondary order-move-btn" ${act("moveOrderRowByEl", pIdx, EL, -1)} aria-label="Move up">▲</button>
                  <button type="button" class="btn btn-sm btn-secondary order-move-btn" ${act("moveOrderRowByEl", pIdx, EL, 1)} aria-label="Move down">▼</button>
                </div>
              </div>`,
              )
              .join("")}
          </div>
        </div>
        <div class="drag-controls">
          <button class="btn btn-sm btn-secondary" type="button" ${act("resetDragOrder saveState updateProgress", pIdx)}>${bi("Reset order", "Reiniciar orden")}</button>
        </div>
      </div>
    `;
    } else {
      problemSubtype = "drag-sort";
      const categories = norm.categories || [];
      const items = norm.items || [];
      content = `
      <div class="problem-body">
        <p class="problem-stem"${esMissing(norm.label, norm.labelEs) ? ' data-es-missing="stem"' : ""}>${bi(norm.label, norm.labelEs)}</p>
        ${
          norm.hints?.length
            ? `<div class="family-hint-box">${norm.hints.map((h, hIdx) => `<p>💡 ${bi(h, norm.hintsEs?.[hIdx])}</p>`).join("")}</div>`
            : ""
        }
        <div class="drag-sort-workspace" id="dragsort_${pIdx}">
          <div class="drag-columns">
            ${categories
              .map(
                (cat) => `
              <div class="drag-column" data-category-id="${esc(cat.id)}" ${actOn("dragover", "allowDrop", [EV])} ${actOn("drop", "handleDrop", [EV, pIdx, escAttr(cat.id)])}>
                <div class="drag-column-header">${bi(cat.label, cat.labelEs)}</div>
                <div class="drag-column-slots" id="slots_${pIdx}_${esc(cat.id)}" ${actOn("dragover", "allowDrop", [EV])} ${actOn("drop", "handleDrop", [EV, pIdx, escAttr(cat.id)])}></div>
              </div>`,
              )
              .join("")}
          </div>
          <div class="drag-source-section">
            <div class="drag-source-header">${bi("Drag or tap each card into a group, or use its menu.", "Arrastra o toca cada tarjeta para ponerla en un grupo, o usa su menú.")}</div>
            <div class="drag-source-pile" id="pile_${pIdx}" ${actOn("dragover", "allowDrop", [EV])} ${actOn("drop", "handleDrop", [EV, pIdx, ""])}>
              ${items
                .map(
                  (item, itemIdx) => `
                <div class="drag-card${items.every((x) => String(x.text).length <= 10) ? " drag-card--short" : ""}"
                     draggable="true"
                     id="card_${pIdx}_${itemIdx}"
                     data-item-index="${itemIdx}"
                     data-correct-category="${esc(item.category)}"
                     ${actOn("dragstart", "handleDragStart", [EV])}
                     ${actOn("dragend", "handleDragEnd", [EV])}>
                  <span class="drag-handle" aria-hidden="true">☰</span>
                  <span class="card-text">${bi(item.text, item.textEs)}</span>
                  <select class="mobile-cat-select" aria-label="${esc(item.text)} / ${esc(item.textEs || item.text)}" ${actOn("change", "mobileMoveCard saveState updateProgress", [EL, `card_${pIdx}_${itemIdx}`, pIdx])}>
                    ${langOption("", "Move to…", "Mover a…")}
                    ${categories.map((cat) => langOption(cat.id, cat.label, cat.labelEs)).join("")}
                    ${langOption("", "Unsorted pile", "Sin clasificar")}
                  </select>
                </div>`,
                )
                .join("")}
            </div>
          </div>
        </div>
        <div class="drag-controls">
          <button class="btn btn-sm btn-secondary" type="button" ${act("resetDragSort saveState updateProgress", pIdx)}>${bi("Reset sorting", "Reiniciar clasificación")}</button>
        </div>
      </div>
    `;
    }
  } else if (type === "fill-table") {
    const label = it.label || it.instructions || it.stem || "Complete the table.";
    const labelEs =
      it.labelEs ||
      it.instructionsEs ||
      it.stemEs ||
      (it.label || it.instructions || it.stem ? "" : "Completa la tabla.");

    const { headers, headersEs, rows: rowsData } = tableModel(it);

    content = `
      <div class="problem-body">
        <p class="problem-stem"${esMissing(label, labelEs) ? ' data-es-missing="stem"' : ""}>${bi(label, labelEs)}</p>
        <div class="table-responsive">
          <table class="fill-table">
            <thead>
              <tr>
                ${headers.map((h, i) => `<th scope="col">${bi(h, tableEs(h, headersEs[i]))}</th>`).join("")}
              </tr>
            </thead>
            <tbody>
              ${rowsData
                .map(
                  (row, rIdx) => `
                <tr>
                  ${row
                    .map((cell, cIdx) => {
                      // Phones stack each row into a card; the column heading
                      // rides along inside the cell so every value keeps its label.
                      const cellLabel = headers[cIdx]
                        ? `<span class="fill-cell-label" aria-hidden="true" data-no-vocab>${bi(headers[cIdx], tableEs(headers[cIdx], headersEs[cIdx]))}</span>`
                        : "";
                      if (cell.isEditable) {
                        return `
                        <td>${cellLabel}
                          <div class="table-input-wrapper">
                            <input type="text"
                                   class="custom-input table-input"
                                   name="q_${pIdx}_table_${rIdx}_${cIdx}"
                                   data-correct="${esc(cell.correctValue)}" data-self-review="${cell.selfReview ? "true" : "false"}" data-correct-es="${esc(tableEs(cell.correctValue, cell.valEs))}"
                                   data-row-context="${esc(JSON.stringify({ accept: cell.accept?.length ? cell.accept : undefined, givens: rowGivens(row) }))}"
                                   aria-label="${esc(headers[cIdx])}, row ${rIdx + 1}: ${esc(row[0]?.val || "")} / ${esc(tableEs(headers[cIdx], headersEs[cIdx]))}, fila ${rIdx + 1}"
                                   placeholder="${cell.selfReview ? "Explain / Explica" : "Answer / Respuesta"}"
                                   ${actOn("input", "saveState updateProgress", [])}>
                            <span class="feedback-badge"></span>
                          </div>
                        </td>
                      `;
                      } else {
                        return `<td>${cellLabel}${bi(cell.val, tableEs(cell.val, cell.valEs))}</td>`;
                      }
                    })
                    .join("")}
                </tr>
              `,
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (type === "error-analysis") {
    // Canonical schema (see ERROR_ANALYSIS_SCHEMA in generate-worksheets.mjs):
    // errorStep (0-based) + correctWork + optional explanation (the "why").
    const title = it.title || "Analyze the worked steps";
    const titleEs = it.titleEs || (it.title ? "" : "Analiza los pasos resueltos");
    const workedExample = it.workedExample || [];
    const errorStep = it.errorStep !== undefined ? it.errorStep : 0;
    const correctWork = it.correctWork || "";
    const explanation = it.familyReason || it.explanation || "";
    const explanationEs = it.familyReason ? it.familyReasonEs : it.explanationEs;

    content = `
      <div class="problem-body">
        <h3 class="error-analysis-title"${esMissing(title, titleEs) ? ' data-es-missing="title"' : ""}>⚠️ ${bi(title, titleEs)}</h3>
        <p class="problem-stem">${bi(
          "Review the steps below. Identify which step contains the error, and explain why.",
          "Revisa los pasos de abajo. Identifica cuál paso tiene el error y explica por qué.",
        )}</p>

        <div class="clipboard-box">
          <div class="clipboard-top"></div>
          <div class="clipboard-paper">
            ${workedExample
              .map(
                (step, sIdx) => `
              <div class="worked-step" id="step_q_${pIdx}_${sIdx + 1}">
                <span class="step-badge">Step ${sIdx + 1} / Paso ${sIdx + 1}</span>
                <span class="step-label">${bi(step.label, step.labelEs)}:</span>
                <span class="step-work">${bi(step.work, step.workEs)}</span>
              </div>
            `,
              )
              .join("")}
          </div>
        </div>

        <div class="error-controls">
          <div class="error-select-row">
            <label for="error_step_select_${pIdx}">${bi("Which step has the error?", "¿Qué paso tiene el error?")}</label>
            <select id="error_step_select_${pIdx}" class="custom-select error-step-select" data-correct="${errorStep + 1}" ${actOn("change", "saveState updateProgress", [])}>
              ${langOption("", "Choose a step", "Elige un paso")}
              ${workedExample.map((_, sIdx) => `<option value="${sIdx + 1}">Step ${sIdx + 1}</option>`).join("")}
            </select>
            <span class="feedback-badge"></span>
          </div>

          <div class="error-explain-row">
            <label for="error_explain_input_${pIdx}">${bi("Explain the error and write the correct calculation:", "Explica el error y escribe el cálculo correcto:")}</label>
            <textarea id="error_explain_input_${pIdx}" class="custom-textarea error-explain-textarea" placeholder="Describe what went wrong and write the correct steps..." ${actOn("input", "saveState updateProgress", [])}></textarea>
            <span class="feedback-badge"></span>
          </div>

          <div class="reveal-box" id="error_correct_work_${pIdx}" style="display:none;">
            <strong>${bi("Correct work:", "Trabajo correcto:")}</strong> ${bi(correctWork, it.correctWorkEs)}
            ${explanation ? `<br /><strong>${bi("Why:", "Por qué:")}</strong> ${bi(explanation, explanationEs)}` : ""}
          </div>
        </div>
      </div>
    `;
  } else if (type === "open-response") {
    /* Authored Session 2 items (data/part-two-session2-practice.json) state
       their question as `stem`, like every other type; lesson configs say
       `prompt`. Reading only `prompt` left the English side of every authored
       open-response EMPTY while the Spanish side (which already fell back to
       stemEs) rendered — an English-only family saw a blank question. */
    const prompt = it.prompt || it.stem || "";
    const promptEs = it.promptEs || it.stemEs || "";
    const sentenceFrame = it.sentenceFrame || "";
    const sentenceFrameEs = it.sentenceFrameEs || startersSpanish[sentenceFrame] || "";
    const keywords = it.keywords || [];
    const minLength = it.minLength || 15;
    const keyNumbers = openResponseKeyNumbers(it);

    content = `
      <div class="problem-body">
        <p class="problem-stem"${esMissing(prompt, promptEs) ? ' data-es-missing="stem"' : ""}>${bi(prompt, promptEs)}</p>

        ${
          sentenceFrame
            ? `
          <div class="sentence-frame-card">
            <span class="sentence-frame-tag">${bi("Sentence starter:", "Inicio de oración:")}</span>
            <button type="button" class="sentence-frame-text" data-starter-en="${esc(sentenceFrame)}" data-starter-es="${esc(sentenceFrameEs)}" ${act("hwInsertSentenceStarter", pIdx)}>${bi(sentenceFrame, sentenceFrameEs)}</button>
            <span class="click-to-insert-hint">${bi("Tap to insert", "Toca para insertar")}</span>
          </div>
        `
            : ""
        }

        <div class="open-response-wrapper">
          <textarea id="open_response_${pIdx}"
                    class="custom-textarea open-response-textarea" aria-label="${esc(prompt)} / ${esc(promptEs)}"
                    data-min-length="${minLength}"
                    data-keywords="${esc(JSON.stringify(keywords))}"
                    data-key-numbers="${esc(JSON.stringify(keyNumbers))}"
                    placeholder="Write your mathematical explanation here..."
                    ${actOn("input", "saveState updateProgress", [])}></textarea>
          <span class="feedback-badge"></span>
        </div>

        ${
          keywords.length > 0
            ? `
          <div class="word-bank-container">
            <div class="word-bank-label">${bi("Vocabulary: tap to insert", "Vocabulario: toca para insertar")}</div>
            <div class="word-bank-chips">
              ${keywords.map((kw, i) => `<button type="button" class="word-chip" data-word-en="${esc(kw)}" data-word-es="${esc(it.keywordsEs?.[i] || kw)}" ${act("hwInsertWord", pIdx)}>${bi(kw, it.keywordsEs?.[i])}</button>`).join("")}
            </div>
          </div>
        `
            : ""
        }
      </div>
    `;
  }

  const displayType = problemSubtype || type;
  const typeChip = renderProblemTypeChip(displayType);
  const guide = questionGuide(it, topic);
  const scaffold = renderWorkspace(pIdx, guide, topic, workspaceSvg, opts.unit);
  const coachLevels = familyCoachLevels(it, topic);
  const coachLadder = {
    levels: coachLevels,
    visualSvg: visualSvg || "",
  };
  return `
    <section class="problem-section card" id="problem_${pIdx}"${opts.role ? ` data-role="${opts.role}"` : ""} data-problem-index="${pIdx}" data-set-id="${escAttr(opts.setId || "confidence")}" data-problem-type="${type}" data-topic="${esc(it.topic || it.skill || it.standard || topic)}"${problemSubtype ? ` data-problem-subtype="${problemSubtype}"` : ""}>
      <div class="problem-header-row">
        <div class="problem-number-badge"${opts.role ? ` data-role="${opts.role}"` : ""}><span class="lang-en">${esc(opts.badgeEn || "Quick Check")}</span><span class="lang-es" lang="es">${esc(opts.badgeEs || opts.badgeEn || "Quick Check")}</span>${opts.num === "" ? "" : ` ${opts.num || pIdx + 1}`}</div>
        <button type="button" class="btn-listen-prob" ${act("hwSpeakProblem", pIdx)} title="Listen to question / Escuchar pregunta" ${spokenLabel(opts.unit, "Listen to question", "Escuchar la pregunta")}>🔊 <span class="lang-en">Listen</span><span class="lang-es" lang="es">Escuchar</span></button>
        ${opts.role ? "" : typeChip}
      </div>
      <div class="problem-hint-row">${renderProblemHintButton(it, SVG_GRID, coachLadder)}</div>
      ${content}
      ${scaffold}
      <div class="problem-check-row">
        <button type="button" class="btn btn-primary btn-check-one" ${act("checkProblem", pIdx)} ${spokenLabel(opts.unit, `Check answer for problem ${pIdx + 1}`, `Revisar la respuesta del problema ${pIdx + 1}`)}>
          ✓ Check This Problem / Revisar
        </button>
        <div class="problem-check-result" id="problem_result_${pIdx}" role="status" aria-live="polite" aria-atomic="true"></div>
      </div>
      <aside class="hw-intelligence-card" id="problem_intelligence_${pIdx}" aria-live="polite" hidden>
        <p data-intelligence-guidance></p>
        <p class="hw-intelligence-frame" data-intelligence-frame hidden></p>
        <p data-intelligence-coach hidden></p>
        <div class="hw-intelligence-actions" data-intelligence-diagnostics hidden>
          <button type="button" class="btn btn-sm btn-secondary" ${act("hwChooseHelp", pIdx, "calculation-check")}><span class="lang-en">Check my calculation</span><span class="lang-es" lang="es">Revisar mi cálculo</span></button>
          <button type="button" class="btn btn-sm btn-secondary" ${act("hwChooseHelp", pIdx, "strategy-clarification")}><span class="lang-en">See a model</span><span class="lang-es" lang="es">Ver un modelo</span></button>
          <button type="button" class="btn btn-sm btn-secondary" ${act("hwChooseHelp", pIdx, "language-access")}><span class="lang-en">Read in Spanish</span><span class="lang-es" lang="es">Leer en español</span></button>
        </div>
        <button type="button" class="btn btn-sm btn-primary" data-intelligence-next ${act("hwGoToNextPractice", pIdx)} hidden><span class="lang-en">Next</span><span class="lang-es" lang="es">Siguiente</span></button>
      </aside>
      ${renderProblemAsk(it, pIdx, coachLevels)}
      ${renderAnswerKey(it, pIdx, solvedVisualSvg)}
    </section>
  `;
}

function lessonModelCandidates(config) {
  const candidates = [];
  const add = (value) => {
    if (Array.isArray(value)) value.forEach(add);
    else if (value && typeof value === "object" && typeof value.kind === "string") {
      candidates.push(value);
    }
  };

  /* An AUTHORED family model wins. The lesson's own `practice.diagram` is
     chosen for the lesson's surfaces, and it is not always the right thing to
     hand a parent: 3-1 teaches "write a ratio, part-to-part and part-to-whole",
     and its practice diagram is a 20-cup bowl split into 4 equal batches, which
     the tape-diagram lab reads as "the whole is 20, split into 4 equal parts —
     what is ONE part worth?". That is division for a unit value, the Part 2
     session's mathematics, and no wording of the TOUCH & TRY prompts can make
     it ask for a ratio. Authoring the family model in the sidecar fixes the
     family page without editing lesson content the worksheets also render. */
  add(config.familyNotes?.model);
  // Match the lesson flow: practice is the most actionable family model,
  // followed by explore/connect, the launch visual, and review diagram.
  add(config.practice?.diagram);
  add(config.explore?.diagram);
  add(config.connect?.diagram);
  add(config.launch?.visual);
  add(config.reviewDiagram);
  return candidates;
}

function selectLessonInteractiveModel(config) {
  /* A model with no title of its own borrows the lesson's — and a Part 2's own
     title is "7.1 · Part II", so all 76 Part 2 pages headed their TOUCH & TRY
     with a section number and no mathematics, next to a page header that
     already says "Lesson 7-1 · Part 2". The page title already prefers the
     sidecar's sessionTitle for exactly this reason; the model title did not. */
  const lessonTitle = config.familyNotes?.sessionTitle || config.title;
  const candidates = lessonModelCandidates(config);
  if (String(config.lessonId || config.id) === "9-3")
    candidates.sort(
      (a, b) => Number(b.kind === "line-grapher") - Number(a.kind === "line-grapher"),
    );
  for (const candidate of candidates) {
    /* A model with no title of its own takes the TOOL's catalogued name
       ("Powers & Exponents Lab"), not the lesson title: the lesson title was
       printed a second time as the Touch & Try heading right under the hero. */
    const meta = toolMeta(candidate);
    const candidateTitle =
      candidate.title ||
      (candidate.kind === "fraction-divide"
        ? "Fraction Division Visualizer & Lab"
        : meta.catalogued
          ? meta.name
          : lessonTitle || "Interactive Lesson Model");
    const html = interactiveVisualHost(candidate, {
      ariaLabel: `Interactive ${candidateTitle}`,
      fallback: "Turn on JavaScript to use the interactive lesson model.",
    });
    if (html) {
      return {
        kind: candidate.kind,
        manip: candidate.manip,
        title: candidateTitle,
        titleEs:
          candidate.titleEs ||
          (!candidate.title && meta.catalogued ? meta.nameEs : meta.nameEs || ""),
        purposeEs: candidate.purposeEs || meta.purposeEs,
        html,
      };
    }
  }
  return null;
}

/** The lesson's own worked-example opening line, in both languages. Only a
 *  core lesson's worked example opens with a situation: on a Part 2, practice
 *  or review page the same field holds a numbered instruction or a test
 *  prompt, which is not a scene. */
function sceneOf(lessonId, config) {
  if (config.familyNotes?.scene?.en) {
    return {
      en: config.familyNotes.scene.en,
      es: config.familyNotes.scene.es || config.familyNotes.scene.en,
    };
  }
  if (!/^\d+-\d+$/.test(lessonId)) return null;
  const iDo = config.launch?.conceptIntro?.iDo;
  const en = iDo?.lines?.[0];
  return en ? { en, es: iDo.linesEs?.[0] || en } : null;
}

function generateHtml(lessonId, config, vocabDataUrl = "", vocabPanelUrl = "") {
  config.lessonId = config.lessonId || lessonId;
  config.id = config.id || lessonId;
  // Misconception Radar: a lesson with data/misconception-radar/<id>.json gets named-pattern tags and per-choice
  // feedback; every other lesson comes back unchanged (same object), so its page cannot change.
  config.familyNotes = radarNotes(lessonId, config.familyNotes);
  /* A `-part2` config titles itself "2.1 · Part II" — the label the lesson page
     needs, and a redundancy on a family page whose own header already reads
     "Lesson 2-1 · Part 2". The two sessions teach DIFFERENT mathematics (2-1
     session 1 is statistical questions, session 2 is dot plots and shape), so
     what a family needs there is the session's topic. It is authored beside the
     rest of the parent-facing content, in the sidecar, because the part2
     configs are generated and carry a "do not hand-edit" banner. */
  const title = config.familyNotes?.sessionTitle || config.title || "Lesson Practice";
  const rawVocab = withPlainDefinitions(config.vocabulary || [], lessonId);
  const vocab =
    config.familyNotes?.prioritizeV3Vocab && Array.isArray(config.familyNotes?.v3?.vocab)
      ? [
          ...config.familyNotes.v3.vocab
            .map((v) => rawVocab.find((t) => t.term === v.term))
            .filter(Boolean),
          ...rawVocab.filter((t) => !config.familyNotes.v3.vocab.some((v) => v.term === t.term)),
        ]
      : rawVocab;
  const vocabGlossary = buildVocabGlossary(vocab, lessonId);
  // Serialize for an inline <script>; escape "<" so authored text can never
  // break out with a literal "</script>".
  const jsonForScript = (v) => JSON.stringify(v).replace(/</g, "\\u003c");

  // Two-tier Quick Check: easy "warm-up" problems first to practice the concept,
  // then a harder "level up" set — clearly sectioned. Indices stay contiguous so
  // per-problem checking/scoring keeps working across all sections.
  const radarOf = (p) => withRadar(lessonId, p);
  const tiered = selectTieredQuickCheckProblems(config.practice || {}, config);
  const warmup = tiered.warmup.map(radarOf);
  const challenge = tiered.challenge.map(radarOf);
  /* Basic practice: a short run of plain skill reps authored for THIS lesson (sidecar "basicPractice"), shown before the
     warm-up. The warm-ups ask students to reason about the idea; a student who cannot yet do the basic move needs reps
     first. Kept in the same problem shape as config.practice, so scoring, coaching and the answer sheet are unchanged. */
  const authoredBasic = (
    Array.isArray(config.familyNotes?.basicPractice) ? config.familyNotes.basicPractice : []
  ).filter(isPrintableProblem);
  /* Your Turn: A understand it, B solve it, C use it (the lesson's own transfer problem), then the rest. */
  const {
    ordered: basicOrdered,
    roles: yourTurnRoles,
    transferUsed,
  } = selectYourTurn(authoredBasic, config.familyNotes, config);
  const basic = basicOrdered.map(radarOf);
  config.yourTurnUsesTransfer = transferUsed;
  const coreSelected = [...basic, ...warmup, ...challenge];
  // Selection excludes by identity, so it is given the original objects, never the radar copies.
  const coreOriginal = [...basicOrdered, ...tiered.warmup, ...tiered.challenge];
  const moreSelected = selectMorePracticeProblems(config.practice || {}, config, coreOriginal).map(
    radarOf,
  );
  const topic = detectVisualTopic(config);
  const lessonModel = selectLessonInteractiveModel(config);

  const unitNum = parseInt(config.unit || String(lessonId).split("-")[0] || 1, 10);
  const familyStyle = ["arcade", "case-file", "unlock"].includes(
    config.familyNotes?.experience?.style,
  )
    ? config.familyNotes.experience.style
    : "standard";
  const mystery = pickMystery(challenge, basic.length + warmup.length);
  const welcomeHtml = renderWelcomeBanner(config, lessonId);
  const quickCheckIntroHtml = renderQuickCheckIntro(coreSelected.length, moreSelected.length > 0);
  const basicHtml = basic
    .map((p, idx) =>
      renderProblem(p, idx, topic, {
        badgeEn: yourTurnRoles[idx]
          ? ROLE_LABELS[yourTurnRoles[idx]].en
          : "Set 1: Build Confidence",
        badgeEs: yourTurnRoles[idx]
          ? ROLE_LABELS[yourTurnRoles[idx]].es
          : "Serie 1: Desarrollar confianza",
        role: yourTurnRoles[idx] || "",
        num: "",
        unit: unitNum,
        setId: "confidence",
        totalCount: coreSelected.length,
      }),
    )
    .join("\n");
  const warmupHtml = warmup
    .map((p, idx) =>
      renderProblem(p, basic.length + idx, topic, {
        badgeEn: "Set 2: Apply It",
        badgeEs: "Serie 2: Aplicarlo",
        num: idx + 1,
        unit: unitNum,
        setId: "apply",
        totalCount: coreSelected.length,
      }),
    )
    .join("\n");
  const challengeHtml = challenge
    .map((p, idx) =>
      renderProblem(p, basic.length + warmup.length + idx, topic, {
        badgeEn: "Set 3: Think Deeper",
        badgeEs: "Serie 3: Pensar más profundo",
        num: idx + 1,
        unit: unitNum,
        setId: "deeper",
        totalCount: coreSelected.length,
      }),
    )
    .join("\n");
  const morePracticeHtml = moreSelected
    .map((p, idx) =>
      renderProblem(p, coreSelected.length + idx, topic, {
        badgeEn: "Practice More",
        badgeEs: "Más práctica",
        num: idx + 1,
        unit: unitNum,
        setId: "more",
        totalCount: coreSelected.length + moreSelected.length,
      }),
    )
    .join("\n");

  // Panel order IS tab order (HOMEWORK_TABS), and both are the order a family
  // is asked to walk. Four panels that used to be tabs now sit where they get
  // used: the manipulatives inside Learn, the two orphan games inside the
  // Play arcade, and help + the online links behind a button that floats over
  // every stop.
  const caseFileHtml = renderCaseFile({
    lessonId,
    title: { en: title, es: familyTitlesEs[lessonId] || title },
    tonight: learningTonight(config),
    scene: sceneOf(lessonId, config),
    vocab,
  });
  const mission = renderLearnTab(
    config,
    renderVisualMathLab(topic, config, lessonModel),
    renderWorkbenchTools(config),
    mystery,
    caseFileHtml,
  );
  const mysteryStudioHtml = renderMathMysterySection(config, lessonId);
  const tabPanels = [
    mission.connect,
    mission.explore.replace(/<\/div>\s*$/, `${mysteryStudioHtml}</div>`),
    renderCheckTab(
      quickCheckIntroHtml,
      warmupHtml,
      challengeHtml,
      morePracticeHtml,
      coreSelected.length,
      basicHtml,
      Boolean(mystery),
      unitNum !== 1 && unitNum !== 10,
    ),
    renderImprove(lessonId),
    renderDoneTab(config, lessonId),
    mission.talk,
    mission.apply,
    renderWordsTab(vocab, resolveVocabImage, vocabImageAlt, vocabDataUrl, vocabPanelUrl),
    renderPlayTabPanel(config, lessonId),
    renderPhotoboothTab(config, lessonId),
  ].join("\n");

  const tabsHtml = renderHomeworkTabs(
    tabPanels,
    renderHelpDrawer(renderHelpContent(config), renderMoreContent(config, lessonId)),
    config.unit,
    renderStudioButtons(),
  );
  const helpModalHtml = renderHelpModal();
  const refrigeratorSheetHtml = renderRefrigeratorSheet(config, lessonId);
  const printSocraticFooterHtml = renderPrintFooter(config, lessonId);
  const printPlanSheetsHtml = renderPrintPlanSheets(lessonId);
  const answerSheetHtml = renderAnswerSheet(
    [
      ...basic.map((it, i) => ({
        it,
        labelEn: `Basic practice ${i + 1}`,
        labelEs: `Práctica básica ${i + 1}`,
      })),
      ...warmup.map((it, i) => ({
        it,
        labelEn: `Warm-up ${i + 1}`,
        labelEs: `Calentamiento ${i + 1}`,
      })),
      ...challenge.map((it, i) => ({
        it,
        labelEn: `Level up ${i + 1}`,
        labelEs: `Sube de nivel ${i + 1}`,
      })),
    ],
    title,
  );

  const page = `<!doctype html>
<html lang="en" data-unit="${unitNum}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Family Math Studio — ${esc(homeworkPageLabel(lessonId))}: ${esc(title)}</title>
<script>${READER_BOOT_JS}</script>
${DESIGN_HEAD_MARK}
<style>
${LEGACY_SHELL_CSS}
${A11Y_CSS}
${WEB_PRINT_CSS}
</style>
  <!-- nsr-injected:begin (multi-day save/resume — tools/inject-save-resume.js) -->
  <link rel="stylesheet" href="/shared/save-resume/save-resume-styles.css?v=20260714-v2">
  <!-- nsr-injected:end -->
  <!-- mobile-access-injected:begin (shared mobile a11y — tools/inject-mobile-access.js) -->
  <link rel="stylesheet" href="/assets/mobile-access.css">
  <!-- mobile-access-injected:end -->

  <script type="module" src="/assets/learning-supports/ls-boot.js"></script>
  <!-- enthead-injected:begin (enterprise head/meta — tools/inject-enterprise-head.js) -->
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/assets/favicon.svg">
  <meta name="theme-color" content="#12355b">
  <link rel="canonical" href="https://eduwonderlab.com/lessons/${esc(lessonId)}/homework.html">
  <meta name="description" content="Neft Teacher Grade 6 Reveal Math resource — Family Math Studio — ${esc(homeworkPageLabel(lessonId))}: ${esc(title)}.">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Neft Teacher">
  <meta property="og:title" content="Family Math Studio — ${esc(homeworkPageLabel(lessonId))}: ${esc(title)}">
  <meta property="og:description" content="Neft Teacher Grade 6 Reveal Math resource — Family Math Studio — ${esc(homeworkPageLabel(lessonId))}: ${esc(title)}.">
  <meta property="og:url" content="https://eduwonderlab.com/lessons/${esc(lessonId)}/homework.html">
  <meta property="og:image" content="https://eduwonderlab.com/assets/og-curriculum.png">
  <!-- enthead-injected:end -->
${labHold()}${tryFirstHead(lessonId)}${familyTableHead(lessonId)}
</head>
<body${familyStyle === "standard" ? "" : ` data-family-style="${familyStyle}"`}>
${renderIconSprite()}
<a class="hw-skip" href="#hw_tab_panels" ${actOn("click", "startHomework", [], { prevent: true })}><span class="lang-en">Skip to tonight's math</span><span class="lang-es" lang="es">Ir a la matemática de hoy</span></a>
<nav class="family-shell"></nav>

<script>
/* Language mode, BEFORE first paint. restoreParentSignoff sets the same class
   on DOMContentLoaded, but by then the page has already painted every sentence
   in both languages and then dropped half of them — a visible reflow of the
   whole document. Same rule as the boot script below it: fail toward showing
   something readable, which here is English. */
(function () {
  /* Blocked site data makes every localStorage access throw, which would stop the
     page's own startup. Fall back to storage that lasts for this visit. */
  try {
    window.localStorage.getItem('hw_probe');
  } catch (blocked) {
    var memory = {};
    var stand = {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(memory, k) ? memory[k] : null; },
      setItem: function (k, v) { memory[k] = String(v); },
      removeItem: function (k) { delete memory[k]; },
      clear: function () { memory = {}; },
      key: function (i) { return Object.keys(memory)[i] || null; },
      get length() { return Object.keys(memory).length; }
    };
    try { Object.defineProperty(window, 'localStorage', { configurable: true, get: function () { return stand; } }); } catch (unsupported) {}
  }
  var mode = 'en';
  try {
    var requested = new URLSearchParams(location.search).get('lang');
    var saved = localStorage.getItem('hw_lang_mode');
    if (requested === 'en' || requested === 'es' || requested === 'bilingual') {
      mode = requested;
    } else if (saved === 'en' || saved === 'es' || saved === 'bilingual') {
      mode = saved;
    } else {
      var langs = (navigator.languages && navigator.languages.length)
        ? navigator.languages : [navigator.language || ''];
      for (var i = 0; i < langs.length; i++) {
        if (String(langs[i]).toLowerCase().indexOf('es') === 0) { mode = 'es'; break; }
      }
    }
  } catch (e) {}
  document.body.classList.add('lang-mode-' + mode);
  // Stamp the document language in the same breath as the class, so assistive
  // tech and browser translation see Spanish from the first paint rather than
  // from whenever setLanguageMode() runs on DOMContentLoaded.
  document.documentElement.lang = mode === 'es' ? 'es' : 'en';
})();
</script>

<script>
/* Unified teacher-mode bootstrap. Reads the site-wide sticky key
   (localStorage nt-teacher-mode, same key as engine/core/teacher-mode.js,
   assets/curriculum-enhancements.js and shared/projects/answer-key-gate.js)
   and flips on body.teacher-mode so any teacher-only content becomes
   visible. Practice answers are NOT gated by it any more: every problem and
   every Try Together ladder item carries a family-visible "Show the answer"
   reveal, because a parent checking the work at home is the audience of this
   page. ?student=1 / ?teacher=0 still force student view. */
(function () {
  try {
    var params = new URLSearchParams(window.location.search);
    if (params.get("student") === "1" || params.get("teacher") === "0") return;
    var v = (localStorage.getItem("nt-teacher-mode") || "").toLowerCase();
    if (v === "1" || v === "true" || v === "on" || v === "yes") {
      document.body.classList.add("teacher-mode");
    }
  } catch (e) {}
})();
</script>

<div class="container" role="main">

  ${welcomeHtml}
${familyTable(lessonId)}
  ${tabsHtml}
  ${refrigeratorSheetHtml}
  ${printSocraticFooterHtml}
  ${renderPrintPlanButton()}

</div>
${printPlanSheetsHtml}

${helpModalHtml}
${renderExperienceDialogs()}
${renderExploreMoreSheet()}
${answerSheetHtml}

${renderMathKeypad()}

<!-- Sticky bottom actions bar. It belongs to the Check stop and only appears
     there: on Learn, Words, Play and Done it was 139px of "Progress: 0 / 6" and
     a Check All button for problems that were not on screen, over a phone
     viewport that had already given 80px to the tab bar. The labels are
     language-switched spans rather than hardcoded "X / Y" strings, which is why
     the bar used to read "Progress / Progreso:" on an all-English page. -->
<div class="bottom-status-bar" data-status-for="check">
  <div class="status-bar-wrapper">

    <div class="score-progress-container">
      <div class="score-text">
        <span class="hw-stack hw-goal-label"><span class="lang-en">Tonight's goal</span><span class="lang-es" lang="es">Meta de hoy</span></span>
        <span id="progress_text" role="status">0 / ${Math.min(MISSION_PRACTICE_COUNT, coreSelected.length)}</span>
        ${renderGoalPips("hw-pips-bar")}
        <span class="hw-bonus" data-hw-bonus hidden>+<span data-hw-bonus-count>0</span> <span class="lang-en">challenge</span><span class="lang-es" lang="es">reto</span></span>
      </div>
      <div class="progress-bar-outer">
        <div class="progress-bar-inner" id="progress_bar"></div>
      </div>
    </div>

  </div>
</div>

<script>
window.LESSON_ID = "${escAttr(lessonId)}";
window.LESSON_TITLE = "${escAttr(title)}";
window.LESSON_TITLE_ES = "${escAttr(familyTitlesEs[lessonId] || title)}";
/* The number of core problems, so the celebration fires on the goal the page
   actually states. It was hardcoded to 3 while the page showed 6 and the status
   bar counted to 6: a family could hit "Goal Reached! 3 Stars Earned!" and read
   "0 / 6 Completed" in the same glance. */
window.HW_CORE_COUNT = ${coreSelected.length};
window.__HW_VOCAB__ = ${vocabGlossary ? jsonForScript(vocabGlossary.head) : "[]"};
window.__HW_VOCAB_SKIP__ = ${vocabGlossary ? jsonForScript(vocabGlossary.skip) : "[]"};
window.__HW_VOCAB_PATCH__ = ${vocabGlossary ? jsonForScript(vocabGlossary.patch) : "{}"};
window.__HW_VOCAB_MATCH__ = ${vocabGlossary ? jsonForScript(vocabGlossary.match) : "null"};
window.__HW_VOCAB_HOLD__ = {};
window.__HW_WORKED__ = ${jsonForScript(workedExampleFor(config, coreSelected))};
${radarPageScript(lessonId)}
/*hw-shared-js:begin*/
${HOMEWORK_ACTIONS_JS}
${HOMEWORK_FRACTIONS_JS}
${backgroundRuntime()}
${HOMEWORK_TABS_JS}
${PRINT_JS}
${PRINT_PLAN_JS}
${STUDIO_SKIN_JS}
${HOMEWORK_GAME_JS}
${VOICE_JS}
${CONFUSED_GROWNUP_JS}
${SCRATCHPAD_JS}
${WORKSPACE_JS}
${SESSION_FLOW_JS}
${EXPERIENCE_JS}
${MISSION_JS}
${FLOW_JS}
${STUDIO_JS}
${STUDIO_PLUS_JS}
${PRACTICE_JS}
${CASE_FILE_JS}
${V3_LEARN_JS}
${HERO_JS}
${DOMINO_DUO_JS}
${VISUAL_LABS_JS}${lessonId === "6-6" ? `\n${SAME_VALUE_LAB_JS}` : ""}
${MATH_INPUT_JS}
// Sound engine
let soundEnabled = true;
let audioCtx = null;
let currentStreak = 0;

/* How many times each problem has been checked, so a multiple-choice question
   can coach before it answers itself.
   The page used to reveal on the FIRST wrong tap: it turned the chosen option
   red, the right one green, and printed the full walkthrough — and its own
   Parent Coach line then asked "why does the highlighted green choice fit
   best?", which only makes sense once the answer is already exposed. A family
   guessing gets the answer for free, and the page's own framing ("Ask
   questions — let your student do the thinking") stops being true at the first
   mistake. Now: attempt 1 wrong shows the trap written for THAT choice and
   invites another go; attempt 2 reveals, and so does the explicit
   "Show me how" button, because a stuck family should never have to burn a
   wrong answer to get help. */
const problemAttempts = {};
const revealForced = {};
function revealIsDue(idx) {
  return (problemAttempts[idx] || 0) >= 3 || revealForced[idx] === true;
}
function forceReveal(idx) {
  revealForced[idx] = true;
  checkProblem(idx);
}

/* The lesson's own worked example, added to Hint 2. Built with textContent, never
   innerHTML, because it is authored lesson text. */
function appendWorkedExample(host) {
  const w = window.__HW_WORKED__;
  if (!w || !w.lines || !w.lines.length) return;
  const box = document.createElement("div");
  box.className = "exp-worked";
  const head = document.createElement("strong");
  head.textContent = "📘 " + pickLangText("Worked example from tonight's lesson", "Ejemplo resuelto de la lección de esta noche") +
    (w.title ? " — " + pickLangText(w.title, w.titleEs) : "");
  box.appendChild(head);
  const list = document.createElement("ol");
  const spanish = document.body.classList.contains("lang-mode-es") && w.linesEs;
  (spanish ? w.linesEs : w.lines).forEach((line) => {
    const li = document.createElement("li");
    li.textContent = line;
    list.appendChild(li);
  });
  box.appendChild(list);
  const note = document.createElement("p");
  note.className = "exp-worked-note";
  note.textContent = pickLangText("This is a different problem. Use the same steps on yours.", "Este es otro problema. Usa los mismos pasos en el tuyo.");
  box.appendChild(note);
  host.appendChild(box);
}

/* Matching, sorting and table problems used to answer a wrong try with red marks and nothing
   else, which is a dead end at a kitchen table. Same three-step ladder as multiple choice:
   1 look again, 2 see the lesson's worked example, 3 open the answer key to compare. Only a
   real try counts: an empty problem is not an attempt. */
function hasRealAttempt(section, type) {
  if (type === "fill-table") return Array.from(section.querySelectorAll(".table-input")).some((i) => i.value.trim() !== "");
  if (type === "matching-game") return Array.from(section.querySelectorAll(".matching-select")).some((s) => s.value !== "");
  if (type === "drag-sort") return section.dataset.problemSubtype === "drag-order" || !!section.querySelector(".drag-column .drag-card");
  return false;
}

function escalateHint(section, idx, type) {
  const items = section.querySelectorAll(".table-input, .matching-select, .drag-card, .drag-order-row");
  const right = section.querySelectorAll(".table-input.is-correct, .matching-select.is-correct, .drag-card.is-correct, .drag-order-row.is-correct").length;
  const attempts = problemAttempts[idx] || 1;
  const tier = revealForced[idx] ? 3 : Math.min(3, attempts);
  const card = document.createElement("div");
  card.className = "visual-explanation-card explanation-box";
  if (tier < 3) card.classList.add("is-nudge");
  card.setAttribute("role", "status");
  const count = right + " / " + items.length + " " + pickLangText("are right.", "están bien.");
  let html = "";
  if (tier === 1) {
    html = '<div class="exp-header"><span>🤔 ' + pickLangText("Hint 1 of 3 — Look again", "Pista 1 de 3 — Mira otra vez") + '</span></div>' +
      '<div class="exp-why">' + count + " " + pickLangText("Look at the ones marked red. What is each one asking for?", "Mira las marcadas en rojo. ¿Qué pide cada una?") + '</div>' +
      '<div class="exp-coach"><strong>💬 ' + pickLangText("Parent Coach Tip:", "Consejo para el tutor:") + '</strong> ' +
      pickLangText("Ask: <em>“How did you decide on this one?”</em> Then change it and check again. The coach ladder below has more help.", "Pregunta: <em>“¿Cómo decidiste esta?”</em> Luego cámbiala y revisa otra vez. La escalera de ayuda de abajo tiene más pistas.") + '</div>';
    section.querySelector(".problem-coach-ladder")?.setAttribute("open", "");
  } else if (tier === 2) {
    html = '<div class="exp-header"><span>💡 ' + pickLangText("Hint 2 of 3 — See it worked", "Pista 2 de 3 — Míralo resuelto") + '</span></div>' +
      '<div class="exp-why">' + count + " " + pickLangText("Read the worked example, then fix the red ones.", "Lee el ejemplo resuelto y corrige las rojas.") + '</div>';
    section.querySelector(".problem-coach-ladder")?.setAttribute("open", "");
  } else {
    html = '<div class="exp-header"><span>🔍 ' + pickLangText("Hint 3 of 3 — Step by step", "Pista 3 de 3 — Paso a paso") + '</span></div>' +
      '<div class="exp-why">' + count + " " + pickLangText("The answer key is open below. Compare it with your work one step at a time, fix what is red, and check again.", "La clave de respuestas está abierta abajo. Compárenla con su trabajo paso a paso, corrijan lo rojo y revisen otra vez.") + '</div>';
    const key = section.querySelector(".hw-answer-key");
    if (key) key.open = true;
  }
  card.innerHTML = html;
  if (tier === 2) appendWorkedExample(card);
  if (tier < 3) {
    const retry = document.createElement("div");
    retry.className = "exp-retry";
    retry.style.cssText = "display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px;";
    retry.innerHTML = '<button type="button" class="btn btn-sm btn-secondary hw-reveal-btn" data-act="forceReveal" data-args="[' + idx + ']">' +
      '<span class="lang-en">Show me how</span><span class="lang-es" lang="es">Muéstrame cómo</span></button>';
    card.appendChild(retry);
  }
  const resultEl = document.getElementById("problem_result_" + idx);
  if (resultEl) resultEl.insertAdjacentElement("afterend", card);
  else section.appendChild(card);
}

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  const btn = document.getElementById("sound_toggle");
  if (btn) {
    btn.textContent = soundEnabled ? "🔊" : "🔇";
    btn.title = soundEnabled ? "Mute Sound Effects" : "Unmute Sound Effects";
  }
}

function playTabSwitchSound() {
  if (!soundEnabled) return;
  try {
    initAudio();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.05);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  } catch (e) {}
}

function playMatchSound() {
  if (!soundEnabled) return;
  try {
    initAudio();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    [440, 659.25].forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now + i * 0.08);
      gain.gain.setValueAtTime(0.08, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.22);
    });
  } catch (e) {}
}

function playFanfareSound() {
  if (!soundEnabled) return;
  try {
    initAudio();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now + i * 0.1);
      gain.gain.setValueAtTime(0.09, now + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.35);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.4);
    });
  } catch (e) {}
}

function speakMathWord(termEn, termEs) {
  hwVoice.speak(termEn, termEs, { single: true });
}

// Confetti Particle Engine
function triggerConfettiBurst(originX, originY, count = 50) {
  if (typeof hwReducedMotion === "function" && hwReducedMotion()) return;
  try {
    let canvas = document.getElementById("hw_confetti_canvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "hw_confetti_canvas";
      canvas.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;";
      document.body.appendChild(canvas);
    }
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext("2d");
    const colors = ["var(--fm-m-part)", "var(--fm-m-unknown)", "var(--fm-m-unknown)", "var(--fm-primary)", "var(--fm-success)", "var(--fm-m-whole)"];
    const particles = [];
    const startX = originX || window.innerWidth / 2;
    const startY = originY || window.innerHeight / 3;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 4 + Math.random() * 8;
      particles.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3,
        size: 6 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rSpeed: (Math.random() - 0.5) * 12,
        life: 1,
        decay: 0.016 + Math.random() * 0.016,
      });
    }

    function frame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let active = false;
      for (let p of particles) {
        if (p.life > 0) {
          active = true;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.22;
          p.rotation += p.rSpeed;
          p.life -= p.decay;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          ctx.restore();
        }
      }
      if (active) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    requestAnimationFrame(frame);
  } catch (e) {}
}

// Skill Power-Up Challenge Engine
function checkSkillPowerUp(btn, choiceIdx, correctIdx) {
  const container = document.getElementById("powerup_choices");
  const feedbackBox = document.getElementById("powerup_feedback_box");
  const contentEl = document.getElementById("powerup_feedback_content");
  if (!container || !feedbackBox || !contentEl) return;

  const buttons = container.querySelectorAll(".powerup-choice-btn");
  const isCorrect = choiceIdx === correctIdx;

  if (isCorrect) {
    btn.classList.add("is-correct");
    btn.classList.remove("is-wrong");
    buttons.forEach((b) => {
      if (b !== btn) b.disabled = true;
    });
    feedbackBox.className = "powerup-feedback-box is-success";
    feedbackBox.hidden = false;
    contentEl.innerHTML = '<span class="lang-en">🎉 <strong>Power-Up Unlocked!</strong> You earned +1 Star and mastered the key concept.</span><span class="lang-es" lang="es">🎉 <strong>¡Poder Desbloqueado!</strong> Ganaste +1 Estrella y dominaste el concepto clave.</span>';
    const badge = document.getElementById("tab_badge_learn");
    if (badge) badge.textContent = "★";
    const starBadge = document.getElementById("powerup_star_badge");
    if (starBadge) {
      starBadge.classList.add("is-unlocked");
      starBadge.innerHTML = '<span class="lang-en">★ Earned!</span><span class="lang-es" lang="es">★ ¡Ganada!</span>';
    }
    if (typeof playFanfareSound === "function") playFanfareSound();
    if (typeof triggerConfettiBurst === "function") triggerConfettiBurst();
    try {
      localStorage.setItem(STORAGE_KEY + "_powerup_solved", "1");
    } catch (e) {}
  } else {
    btn.classList.add("is-wrong");
    feedbackBox.className = "powerup-feedback-box is-hint";
    feedbackBox.hidden = false;
    const hintEn = btn.dataset.hintEn || "Think carefully about the visual model!";
    const hintEs = btn.dataset.hintEs || "¡Piensa cuidadosamente en el modelo visual!";
    contentEl.innerHTML = '<span class="lang-en">💡 <strong>Almost!</strong> ' + hintEn + ' Give it another shot!</span><span class="lang-es" lang="es">💡 <strong>¡Casi!</strong> ' + hintEs + ' ¡Inténtalo de nuevo!</span>';
    if (typeof playFailureSound === "function") playFailureSound();
    setTimeout(() => btn.classList.remove("is-wrong"), 600);
  }
}

// Vocab Match & Master Challenge Engine
let selectedVocabChip = null;
let matchedVocabCount = 0;

function selectVocabMatchChip(chip) {
  if (chip.classList.contains("is-matched")) return;

  if (!selectedVocabChip) {
    selectedVocabChip = chip;
    chip.classList.add("is-selected");
    if (typeof playTabSwitchSound === "function") playTabSwitchSound();
    return;
  }

  if (selectedVocabChip === chip) {
    chip.classList.remove("is-selected");
    selectedVocabChip = null;
    return;
  }

  if (selectedVocabChip.dataset.side === chip.dataset.side) {
    selectedVocabChip.classList.remove("is-selected");
    selectedVocabChip = chip;
    chip.classList.add("is-selected");
    return;
  }

  const id1 = selectedVocabChip.dataset.vocabId;
  const id2 = chip.dataset.vocabId;
  const c1 = selectedVocabChip;
  const c2 = chip;
  selectedVocabChip = null;
  c1.classList.remove("is-selected");

  if (id1 === id2) {
    c1.classList.add("is-matched");
    c2.classList.add("is-matched");
    c1.disabled = true;
    c2.disabled = true;
    matchedVocabCount++;
    const countEl = document.getElementById("vocab_match_count");
    if (countEl) countEl.textContent = matchedVocabCount;
    if (typeof playMatchSound === "function") playMatchSound();

    const shell = document.getElementById("vocab_match_shell");
    const total = parseInt(shell?.dataset.vocabTotal || "0", 10);
    if (matchedVocabCount >= total && total > 0) {
      const winEl = document.getElementById("vocab_match_win");
      if (winEl) winEl.hidden = false;
      const badge = document.getElementById("tab_badge_words");
      if (badge) badge.textContent = "★";
      if (typeof triggerConfettiBurst === "function") triggerConfettiBurst(null, null, 70);
      if (typeof playSuccessArpeggio === "function") playSuccessArpeggio();
      try {
        localStorage.setItem(STORAGE_KEY + "_vocab_won", "1");
      } catch (e) {}
    }
  } else {
    c1.classList.add("is-mismatch");
    c2.classList.add("is-mismatch");
    if (typeof playFailureSound === "function") playFailureSound();
    setTimeout(() => {
      c1.classList.remove("is-mismatch");
      c2.classList.remove("is-mismatch");
    }, 600);
  }
}

function resetVocabMatchGame() {
  matchedVocabCount = 0;
  selectedVocabChip = null;
  const countEl = document.getElementById("vocab_match_count");
  if (countEl) countEl.textContent = "0";
  const winEl = document.getElementById("vocab_match_win");
  if (winEl) winEl.hidden = true;
  document.querySelectorAll(".vocab-match-chip").forEach((c) => {
    c.classList.remove("is-matched", "is-selected", "is-mismatch");
    c.disabled = false;
  });
}

// Word Quiz: a picture and a meaning, then three words to choose from.
const vocabQuiz = { items: [], order: [], step: 0, firstTry: 0, tried: false, loading: false };

function vocabQuizBilingual(parent, en, es) {
  const a = document.createElement("span");
  a.className = "lang-en";
  a.textContent = en;
  const b = document.createElement("span");
  b.className = "lang-es";
  b.lang = "es";
  b.textContent = es || en;
  parent.appendChild(a);
  parent.appendChild(b);
}

function vocabQuizShuffle(list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function startVocabQuiz() {
  const data = document.getElementById("vocab_quiz_data");
  if (!data) return;
  if (!data.textContent.trim() && data.dataset.src) {
    if (vocabQuiz.loading) return;
    vocabQuiz.loading = true;
    fetch(data.dataset.src, { credentials: "same-origin" })
      .then((response) => {
        if (!response.ok) throw new Error("Vocabulary data unavailable");
        return response.json();
      })
      .then((items) => {
        vocabQuiz.loading = false;
        data.textContent = JSON.stringify(items);
        startVocabQuiz();
      })
      .catch(() => {
        vocabQuiz.loading = false;
        document.getElementById("vocab_quiz_feedback").textContent =
          document.documentElement.lang === "es"
            ? "No se pudo cargar el repaso de palabras. Inténtalo de nuevo."
            : "The vocabulary review could not load. Please try again.";
      });
    return;
  }
  try {
    vocabQuiz.items = JSON.parse(data.textContent);
  } catch (e) {
    vocabQuiz.items = [];
  }
  if (vocabQuiz.items.length < 2) return;
  vocabQuiz.order = vocabQuizShuffle(vocabQuiz.items.map((_, i) => i));
  vocabQuiz.step = 0;
  vocabQuiz.firstTry = 0;
  const stars = document.getElementById("vocab_quiz_stars");
  stars.textContent = "";
  vocabQuiz.order.forEach(() => {
    const star = document.createElement("span");
    star.className = "vq-star";
    star.textContent = "\u2605";
    stars.appendChild(star);
  });
  document.getElementById("vocab_quiz_done").hidden = true;
  document.getElementById("vocab_quiz_play").hidden = false;
  showVocabQuizQuestion();
}

function showVocabQuizQuestion() {
  const index = vocabQuiz.order[vocabQuiz.step];
  const q = vocabQuiz.items[index];
  vocabQuiz.tried = false;
  const img = document.getElementById("vocab_quiz_img");
  img.hidden = !q.img;
  img.src = q.img || "";
  img.alt = q.alt || "";
  const prompt = document.getElementById("vocab_quiz_prompt");
  prompt.textContent = "";
  vocabQuizBilingual(prompt, q.def, q.defEs);
  const others = vocabQuizShuffle(vocabQuiz.items.map((_, i) => i).filter((i) => i !== index)).slice(0, 2);
  const box = document.getElementById("vocab_quiz_choices");
  box.textContent = "";
  vocabQuizShuffle([index].concat(others)).forEach((i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "vq-choice";
    btn.dataset.correct = i === index ? "1" : "0";
    btn.onclick = () => answerVocabQuiz(btn);
    vocabQuizBilingual(btn, vocabQuiz.items[i].term, vocabQuiz.items[i].termEs);
    box.appendChild(btn);
  });
  document.getElementById("vocab_quiz_feedback").textContent = "";
  document.getElementById("vocab_quiz_next").hidden = true;
}

function answerVocabQuiz(btn) {
  if (btn.disabled) return;
  const feedback = document.getElementById("vocab_quiz_feedback");
  feedback.textContent = "";
  if (btn.dataset.correct !== "1") {
    vocabQuiz.tried = true;
    btn.disabled = true;
    btn.classList.add("is-wrong");
    vocabQuizBilingual(feedback, "Not quite. Look at the picture and try another word.", "Casi. Mira el dibujo y prueba otra palabra.");
    if (typeof playFailureSound === "function") playFailureSound();
    return;
  }
  document.querySelectorAll("#vocab_quiz_choices .vq-choice").forEach((c) => {
    c.disabled = true;
  });
  btn.classList.add("is-right");
  const star = document.querySelectorAll("#vocab_quiz_stars .vq-star")[vocabQuiz.step];
  if (!vocabQuiz.tried) {
    vocabQuiz.firstTry++;
    if (star) star.classList.add("is-earned");
  }
  vocabQuizBilingual(feedback, "Yes! That is it.", "\u00a1S\u00ed! Esa es.");
  if (typeof playMatchSound === "function") playMatchSound();
  document.getElementById("vocab_quiz_next").hidden = false;
}

function nextVocabQuiz() {
  vocabQuiz.step++;
  if (vocabQuiz.step < vocabQuiz.order.length) {
    showVocabQuizQuestion();
    return;
  }
  document.getElementById("vocab_quiz_play").hidden = true;
  document.getElementById("vocab_quiz_done").hidden = false;
  document.getElementById("vocab_quiz_score").textContent = vocabQuiz.firstTry + " / " + vocabQuiz.order.length;
  const badge = document.getElementById("tab_badge_words");
  if (badge) badge.textContent = "\u2605";
  if (typeof triggerConfettiBurst === "function") triggerConfettiBurst(null, null, 70);
  if (typeof playSuccessArpeggio === "function") playSuccessArpeggio();
  try {
    localStorage.setItem(STORAGE_KEY + "_vocab_won", "1");
  } catch (e) {}
}

function markVocabCardKnown(idx, known) {
  const card = document.getElementById("vocab_card_" + idx);
  if (known) {
    if (card) card.classList.add("is-known");
    if (typeof playMatchSound === "function") playMatchSound();
  } else {
    if (card) card.classList.remove("is-known");
  }
  try {
    localStorage.setItem(STORAGE_KEY + "_vocab_known_" + idx, known ? "1" : "0");
    const termEl = card ? card.querySelector('.term-text') : null;
    const term = termEl ? termEl.textContent.trim() : '';
    if (term) {
      let reviewDeck = JSON.parse(localStorage.getItem('hw_vocab_review_deck') || '[]');
      if (!known) {
        if (!reviewDeck.includes(term)) reviewDeck.push(term);
      } else {
        reviewDeck = reviewDeck.filter(t => t !== term);
      }
      localStorage.setItem('hw_vocab_review_deck', JSON.stringify(reviewDeck));
    }
  } catch (e) {}
}

// Celebration & High-Five Engine
function triggerHighFive() {
  if (typeof triggerConfettiBurst === "function") triggerConfettiBurst(null, null, 90);
  if (typeof playSuccessArpeggio === "function") playSuccessArpeggio();
  const btn = document.querySelector(".btn-high-five");
  if (btn) {
    btn.classList.add("is-celebrating");
    setTimeout(() => btn.classList.remove("is-celebrating"), 1000);
  }
}

function updateCelebrationTab() {
  const problems = activeCoreProblems();
  const correctCount = problems.filter((s) => s.classList.contains("correct") || s.classList.contains("reviewed")).length;
  const practiceGoal = hwGoalSnapshot().goal;

  const bLearn = document.getElementById("badge_achieve_learn");
  const bVocab = document.getElementById("badge_achieve_vocab");
  const bPractice = document.getElementById("badge_achieve_practice");
  const bArcade = document.getElementById("badge_achieve_arcade");
  const bMission = document.getElementById("badge_achieve_mission");

  if (bLearn) bLearn.classList.add("is-unlocked");
  // Game Master is earned on the Play stop, not handed out on arrival.
  try {
    const journey = JSON.parse(localStorage.getItem("hw_journey_" + (window.LESSON_ID || location.pathname)) || "{}");
    if (bArcade && journey.play) bArcade.classList.add("is-unlocked");
  } catch (e) {}

  /* Say how much is actually done. "Finished for today" and a badge shelf
     appeared at 2/6 exactly as at 6/6. */
  const summary = document.getElementById("hw_done_summary");
  if (summary) {
    const total = problems.length;
    const left = total - correctCount;
    if (total && left <= 0) {
      summary.className = "done-summary is-complete";
      summary.innerHTML = '<span class="lang-en">✓ All ' + total + ' problems checked. Great work tonight!</span><span class="lang-es" lang="es">✓ Revisaste los ' + total + ' problemas. ¡Buen trabajo hoy!</span>';
    } else if (total) {
      summary.className = "done-summary is-partial";
      summary.innerHTML = '<span class="lang-en">You checked ' + correctCount + ' of ' + total + ' problems. ' + left + ' left to finish.</span><span class="lang-es" lang="es">Revisaste ' + correctCount + ' de ' + total + ' problemas. Faltan ' + left + '.</span>' +
        '<br><button type="button" class="btn btn-secondary" data-act="switchHomeworkTab" data-args="[&quot;check&quot;]"><span class="lang-en">Back to the problems</span><span class="lang-es" lang="es">Volver a los problemas</span></button>';
    }
  }
  /* One chip per problem, so a family sees WHICH ones are open and can jump
     straight to them instead of re-scanning the whole Check stop. */
  const list = document.getElementById("hw_done_problems");
  if (list) {
    window.__hwDoneProblems = problems;
    list.innerHTML = problems
      .map((s, i) => {
        const done = s.classList.contains("correct") || s.classList.contains("reviewed");
        return '<li><button type="button" class="done-problem-chip' + (done ? " is-done" : "") + '" data-act="jumpToHomeworkProblem" data-args="[' + i + ']" aria-label="' + (document.documentElement.lang === "es" ? "Problema " + (i + 1) + (done ? ", revisado" : ", sin revisar") : "Problem " + (i + 1) + (done ? ", checked" : ", not checked yet")) + '"><span aria-hidden="true">' + (i + 1) + (done ? " ✓" : "") + '</span></button></li>';
      })
      .join("");
  }
  if (bPractice && correctCount >= practiceGoal) bPractice.classList.add("is-unlocked");
  try {
    if (bVocab && localStorage.getItem(STORAGE_KEY + "_vocab_won")) {
      bVocab.classList.add("is-unlocked");
    }
    if (bMission && localStorage.getItem("hw_family_mission_" + (window.LESSON_ID || location.pathname)) !== null) {
      bMission.classList.add("is-unlocked");
    }
  } catch (e) {}

  if (correctCount >= practiceGoal) {
    if (typeof triggerConfettiBurst === "function") triggerConfettiBurst(null, null, 60);
  }
}

function jumpToHomeworkProblem(i) {
  const target = (window.__hwDoneProblems || [])[i];
  if (!target) return;
  switchHomeworkTab("check");
  if (typeof fpShowProblem === "function") fpShowProblem(i);
  setTimeout(() => target.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
}

function updateCertStudentName(val) {
  try {
    localStorage.setItem(STORAGE_KEY + "_student_name", val);
  } catch (e) {}
}

function playSuccessArpeggio() {
  if (!soundEnabled) return;
  try {
    initAudio();
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    const now = audioCtx.currentTime;
    const freqs = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5 major chord
    freqs.forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now + i * 0.1);

      gain.gain.setValueAtTime(0.1, now + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.3);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.35);
    });
  } catch (e) {
    console.error("Audio error:", e);
  }
}

function playFailureSound() {
  if (!soundEnabled) return;
  try {
    initAudio();
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    const now = audioCtx.currentTime;
    const freqs = [180, 140]; // Two low warning blips
    freqs.forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(f, now + i * 0.12);

      gain.gain.setValueAtTime(0.08, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.2);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.25);
    });
  } catch (e) {
    console.error("Audio error:", e);
  }
}

// Drag & Drop engine
function allowDrop(ev) {
  ev.preventDefault();
  const zone = ev.currentTarget;
  if (zone && zone.classList) {
    zone.classList.add("over");
  }
}

function handleDragStart(ev) {
  const card = ev.currentTarget.closest(".drag-card");
  if (!card) return;
  ev.dataTransfer.setData("text/plain", card.id);
  ev.dataTransfer.effectAllowed = "move";
  card.classList.add("dragging");
}

function handleDragEnd(ev) {
  const el = ev.currentTarget;
  if (el) el.classList.remove("dragging");
  clearDragOver();
}

function clearDragOver() {
  document.querySelectorAll(".drag-column.over, .drag-source-pile.over, .drag-column-slots.over")
    .forEach((el) => el.classList.remove("over"));
}

function handleDrop(ev, probIdx, categoryId) {
  ev.preventDefault();
  clearDragOver();
  const cardId = ev.dataTransfer.getData("text/plain") || ev.dataTransfer.getData("text");
  const card = document.getElementById(cardId);
  if (!card) return;

  document.querySelectorAll(".drag-card.dragging").forEach((el) => el.classList.remove("dragging"));

  const prefix = "card_" + probIdx + "_";
  if (!card.id.startsWith(prefix)) return;

  let targetContainer;
  if (categoryId) {
    targetContainer = document.getElementById("slots_" + probIdx + "_" + categoryId);
  } else {
    targetContainer = document.getElementById("pile_" + probIdx);
  }

  if (targetContainer) {
    targetContainer.appendChild(card);
    const select = card.querySelector(".mobile-cat-select");
    if (select) select.value = categoryId || "";
    saveState();
    updateProgress();
  }
}

function handleOrderDragStart(ev) {
  const row = ev.currentTarget.closest(".drag-order-row");
  if (!row) return;
  ev.dataTransfer.setData("text/plain", row.id);
  ev.dataTransfer.effectAllowed = "move";
  row.classList.add("dragging");
}

function handleOrderDrop(ev, probIdx) {
  ev.preventDefault();
  const list = document.getElementById("orderlist_" + probIdx);
  const rowId = ev.dataTransfer.getData("text/plain") || ev.dataTransfer.getData("text");
  const row = document.getElementById(rowId);
  if (!list || !row || !row.id.startsWith("order_" + probIdx + "_")) return;
  document.querySelectorAll(".drag-order-row.dragging").forEach((el) => el.classList.remove("dragging"));

  const afterEl = getOrderInsertBefore(list, ev.clientY);
  if (afterEl) {
    list.insertBefore(row, afterEl);
  } else {
    list.appendChild(row);
  }
  renumberOrderRows(probIdx);
  saveState();
  updateProgress();
}

function getOrderInsertBefore(list, clientY) {
  const rows = Array.from(list.querySelectorAll(".drag-order-row"));
  for (const child of rows) {
    const box = child.getBoundingClientRect();
    if (clientY < box.top + box.height / 2) return child;
  }
  return null;
}

function moveOrderRowByEl(probIdx, btn, direction) {
  const row = btn.closest(".drag-order-row");
  const list = document.getElementById("orderlist_" + probIdx);
  if (!row || !list) return;
  const rows = Array.from(list.querySelectorAll(".drag-order-row"));
  const rowIdx = rows.indexOf(row);
  const nextIdx = rowIdx + direction;
  if (nextIdx < 0 || nextIdx >= rows.length) return;
  const neighbor = rows[nextIdx];
  if (direction < 0) {
    list.insertBefore(row, neighbor);
  } else {
    list.insertBefore(neighbor, row.nextSibling);
  }
  renumberOrderRows(probIdx);
  saveState();
  updateProgress();
}

function renumberOrderRows(probIdx) {
  const list = document.getElementById("orderlist_" + probIdx);
  if (!list) return;
  list.querySelectorAll(".drag-order-row").forEach((row, idx) => {
    const num = row.querySelector(".drag-order-num");
    if (num) num.textContent = String(idx + 1);
  });
}

function restoreOrderList(probIdx, order) {
  const list = document.getElementById("orderlist_" + probIdx);
  if (!list || !Array.isArray(order)) return;
  const rows = Array.from(list.querySelectorAll(".drag-order-row"));
  const byText = new Map(rows.map((row) => [row.dataset.stepText, row]));
  list.innerHTML = "";
  order.forEach((text) => {
    const row = byText.get(text);
    if (row) {
      list.appendChild(row);
      row.classList.remove("is-correct", "is-incorrect");
    }
  });
  rows.forEach((row) => {
    if (!list.contains(row)) list.appendChild(row);
  });
  renumberOrderRows(probIdx);
}

function resetDragOrder(probIdx) {
  const workspace = document.getElementById("dragorder_" + probIdx);
  if (!workspace) return;
  let initial = [];
  try {
    initial = JSON.parse(workspace.dataset.initialOrder || "[]");
  } catch (e) {
    initial = [];
  }
  if (!initial.length) {
    shuffleOrderRows(probIdx);
  } else {
    restoreOrderList(probIdx, initial);
  }
  const pCard = document.getElementById("problem_" + probIdx);
  if (pCard) pCard.classList.remove("correct", "incorrect", "reviewed");
}

function shuffleOrderRows(probIdx) {
  const list = document.getElementById("orderlist_" + probIdx);
  if (!list) return;
  const rows = Array.from(list.querySelectorAll(".drag-order-row"));
  if (rows.length < 2) return;
  for (let i = rows.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rows[i], rows[j]] = [rows[j], rows[i]];
  }
  list.innerHTML = "";
  rows.forEach((row) => list.appendChild(row));
  if (rows.every((row, idx) => row.dataset.stepText === JSON.parse(document.getElementById("dragorder_" + probIdx).dataset.correctOrder || "[]")[idx])) {
    const last = rows.pop();
    rows.unshift(last);
    list.innerHTML = "";
    rows.forEach((row) => list.appendChild(row));
  }
  renumberOrderRows(probIdx);
}

function mobileMoveCard(select, cardId, probIdx) {
  const card = document.getElementById(cardId);
  if (!card) return;
  const categoryId = select.value;
  let targetContainer;
  if (categoryId) {
    targetContainer = document.getElementById("slots_" + probIdx + "_" + categoryId);
  } else {
    targetContainer = document.getElementById("pile_" + probIdx);
  }
  if (targetContainer) {
    targetContainer.appendChild(card);
  }
}

function resetDragSort(probIdx) {
  const pile = document.getElementById("pile_" + probIdx);
  const slots = document.querySelectorAll("[id^='slots_" + probIdx + "_']");
  slots.forEach(slot => {
    const cards = Array.from(slot.children);
    cards.forEach(card => {
      pile.appendChild(card);
      const select = card.querySelector(".mobile-cat-select");
      if (select) select.value = "";
    });
  });

  // Clean all validation classes on items of this problem
  const allCards = pile.querySelectorAll(".drag-card");
  allCards.forEach(card => {
    card.classList.remove("is-correct", "is-incorrect");
  });

  const pCard = document.getElementById("problem_" + probIdx);
  if (pCard) pCard.classList.remove("correct", "incorrect", "reviewed");
}

// Open Response Word chip inserters
function insertWord(probIdx, word) {
  const textarea = document.getElementById("open_response_" + probIdx);
  if (!textarea) return;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const text = textarea.value;
  const before = text.substring(0, start);
  const after = text.substring(end, text.length);

  // Insert word with trailing space
  textarea.value = before + (start > 0 && text[start - 1] !== " " ? " " : "") + word + " " + after;
  textarea.focus();

  // Move cursor after the inserted word
  const newPos = start + (start > 0 && text[start - 1] !== " " ? 1 : 0) + word.length + 1;
  textarea.setSelectionRange(newPos, newPos);

  saveState();
  updateProgress();
}

function insertSentenceStarter(probIdx, starter) {
  const textarea = document.getElementById("open_response_" + probIdx);
  if (!textarea) return;
  if (textarea.value.trim() === "") {
    textarea.value = starter + " ";
  } else {
    // Append at end if not empty
    textarea.value = textarea.value.trim() + " " + starter + " ";
  }
  textarea.focus();
  const len = textarea.value.length;
  textarea.setSelectionRange(len, len);
  saveState();
  updateProgress();
}

// State Persistence (localStorage)
const STORAGE_KEY = "hw_state_lesson_" + window.LESSON_ID;

function saveState() {
  const state = {
    inputs: {},
    dragPositions: {},
    orderPositions: {}
  };

  // Save text inputs, select dropdowns, textareas, and radios
  const inputs = document.querySelectorAll(".custom-input, .custom-select, .custom-textarea, input[type='radio']:checked");
  inputs.forEach(input => {
    if (input.type === "radio") {
      state.inputs[input.name] = input.value;
    } else {
      state.inputs[input.name || input.id] = input.value;
    }
  });

  const studentNameInput = document.getElementById("student_name_input");
  if (studentNameInput && studentNameInput.value) {
    state.studentName = studentNameInput.value;
  }
  state.currentStreak = currentStreak;

  // Save drag-sort item locations
  const dragCards = document.querySelectorAll(".drag-card");
  dragCards.forEach(card => {
    const parentContainer = card.parentElement;
    if (parentContainer) {
      state.dragPositions[card.id] = parentContainer.id;
    }
  });

  document.querySelectorAll(".drag-order-list").forEach((list) => {
    const probIdx = list.id.replace("orderlist_", "");
    state.orderPositions[probIdx] = Array.from(list.querySelectorAll(".drag-order-row")).map((row) => row.dataset.stepText);
  });

  let json = JSON.stringify(state);
  try {
    const previous = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    if (previous && previous.instructionalEvidence) state.instructionalEvidence = previous.instructionalEvidence;
    json = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, json);
  } catch (e) {
    /* Photos and voice notes from earlier nights are the bulk of what is stored.
       Free them, keep every answer, and try once more. */
    if (typeof hwFreeSignoffMedia === "function") hwFreeSignoffMedia(window.LESSON_ID);
    try {
      localStorage.setItem(STORAGE_KEY, json);
    } catch (e2) {
      hwNotice("This device is full, so tonight's work cannot be saved here. / Este dispositivo está lleno y no se puede guardar el trabajo de hoy.");
    }
  }
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;
  try {
    const state = JSON.parse(raw);
    window.__HW_INSTRUCTIONAL_EVIDENCE__ = state.instructionalEvidence || null;

    // Restore text inputs, selects, textareas
    if (state.inputs) {
      for (const [id, val] of Object.entries(state.inputs)) {
        const input = document.getElementById(id) || document.querySelector("[name='" + id + "']");
        if (input) {
          if (input.type === "radio") {
            const rad = document.querySelector("input[name='" + id + "'][value='" + val + "']");
            if (rad) rad.checked = true;
          } else {
            input.value = val;
          }
        }
      }
    }

    // Restored ladder choices answer back again.
    document.querySelectorAll(".ladder-choices input:checked").forEach((i) => checkLadderChoice(i, true));

    if (state.studentName) {
      const studentNameInput = document.getElementById("student_name_input");
      if (studentNameInput) studentNameInput.value = state.studentName;
    }
    if (typeof state.currentStreak === "number") {
      currentStreak = state.currentStreak;
      const streakBanner = document.getElementById("hw_streak_banner");
      const streakCount = document.getElementById("hw_streak_count");
      const streakCountEs = document.getElementById("hw_streak_count_es");
      if (streakBanner && streakCount && currentStreak >= 2 && typeof hwUnitHeld === "function" && hwUnitHeld()) {
        streakCount.textContent = currentStreak;
        if (streakCountEs) streakCountEs.textContent = currentStreak;
        streakBanner.hidden = false;
      }
    }
    try {
      if (localStorage.getItem(STORAGE_KEY + "_powerup_solved") === "1") {
        const badge = document.getElementById("tab_badge_learn");
        if (badge) badge.textContent = "★";
        const btn = document.querySelector(".powerup-choice-btn[data-is-correct='true']");
        if (btn) btn.classList.add("is-correct");
        const starBadge = document.getElementById("powerup_star_badge");
        if (starBadge) {
          starBadge.classList.add("is-unlocked");
          starBadge.innerHTML = '<span class="lang-en">★ Earned!</span><span class="lang-es" lang="es">★ ¡Ganada!</span>';
        }
      }
      if (localStorage.getItem(STORAGE_KEY + "_vocab_won") === "1") {
        const badge = document.getElementById("tab_badge_words");
        if (badge) badge.textContent = "★";
      }
      document.querySelectorAll(".vocab-card").forEach((card) => {
        const idx = card.id.replace("vocab_card_", "");
        if (localStorage.getItem(STORAGE_KEY + "_vocab_known_" + idx) === "1") card.classList.add("is-known");
      });
    } catch(e) {}

    // Restore drag card positions
    if (state.dragPositions) {
      for (const [cardId, parentId] of Object.entries(state.dragPositions)) {
        const card = document.getElementById(cardId);
        const parent = document.getElementById(parentId);
        if (card && parent) {
          parent.appendChild(card);
          const select = card.querySelector(".mobile-cat-select");
          if (select) {
            const parts = parentId.split("_");
            if (parts.length >= 3 && parts[0] === "slots") {
              select.value = parts.slice(2).join("_");
            } else {
              select.value = "";
            }
          }
        }
      }
    }

    if (state.orderPositions) {
      for (const [probIdx, order] of Object.entries(state.orderPositions)) {
        const list = document.getElementById("orderlist_" + probIdx);
        if (!list || !Array.isArray(order)) continue;
        const rows = Array.from(list.querySelectorAll(".drag-order-row"));
        const byText = new Map(rows.map((row) => [row.dataset.stepText, row]));
        list.innerHTML = "";
        order.forEach((text) => {
          const row = byText.get(text);
          if (row) list.appendChild(row);
        });
        rows.forEach((row) => {
          if (!list.contains(row)) list.appendChild(row);
        });
        renumberOrderRows(probIdx);
      }
    }
  } catch (e) {
    console.error("Error restoring state:", e);
  }
}

${ANSWER_MATCH_JS}

function activeHomeworkGoal() {
  return hwGoalSnapshot().goal;
}

function updateProgress() {
  // Answers typed or chosen are saved by saveState(); what counts toward tonight's
  // goal is a problem that is solved (or compared with the key), so the meter,
  // the pips and the mystery lock all move together, from one place.
  hwRenderGoal(true);
  if (typeof fpUpdatePipsState === "function") {
    fpUpdatePipsState();
  }
}

function setProblemCheckResult(idx, isCorrect, message, tone) {
  const resultEl = document.getElementById("problem_result_" + idx);
  if (!resultEl) return;
  resultEl.textContent = message || "";
  resultEl.className = "problem-check-result";
  if (message) {
    resultEl.classList.add(tone || (isCorrect ? "is-correct" : "is-incorrect"));
  }
}

// Shared, local-only evidence enrichment. It loads only when a family checks
// work and degrades silently if the production bridge is unavailable.
const hwPendingHelp = Object.create(null);
let hwInstructionalEnginePromise;
function hwEvidenceState() {
  return {
    get() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch (e) { return {}; }
    },
    set(patch) {
      try {
        const saved = this.get();
        const next = { ...saved, ...patch };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        window.__HW_INSTRUCTIONAL_EVIDENCE__ = next.instructionalEvidence || null;
      } catch (e) { /* optional evidence cannot interrupt homework save/resume */ }
    },
  };
}

function hwChoiceEvidence(section) {
  const selected = section?.querySelector(".mc-options input[type='radio']:checked");
  if (!selected) return {};
  try {
    const entries = JSON.parse(section.querySelector(".mc-options")?.dataset.choiceEvidence || "[]");
    const item = entries[Number(selected.value)];
    const tag = typeof item?.misconception === "string" ? item.misconception.trim() : "";
    return {
      misconception: /^[a-z0-9][a-z0-9._-]{0,59}$/i.test(tag) ? tag : null,
      computationalSlip: item?.computationalSlip === true,
    };
  } catch (e) { return {}; }
}

function hwEvidenceActivity(section) {
  const topic = String(section?.dataset.topic || "lesson").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").slice(0, 80);
  return "family-homework-" + String(window.LESSON_ID || "lesson") + ":" + (topic || "lesson");
}

function hwShowInstructionalFeedback(idx, evidence, move) {
  const card = document.getElementById("problem_intelligence_" + idx);
  const section = document.getElementById("problem_" + idx);
  if (!card || !section) return;
  card.hidden = false;
  const guidance = card.querySelector("[data-intelligence-guidance]");
  const frame = card.querySelector("[data-intelligence-frame]");
  const coach = card.querySelector("[data-intelligence-coach]");
  const diagnostics = card.querySelector("[data-intelligence-diagnostics]");
  const next = card.querySelector("[data-intelligence-next]");
  const miss = evidence.kind !== "correct";
  card.dataset.nextLane = move.move === "targeted-repair" || miss ? "support" : move.move === "independent-transfer" ? "challenge" : "same-type";

  if (move.move === "check-the-calculation") {
    guidance.innerHTML = '<span class="lang-en">Check each operation and estimate whether the result makes sense.</span><span class="lang-es" lang="es">Revisa cada operación y estima si el resultado tiene sentido.</span>';
  } else if (move.move === "targeted-repair") {
    guidance.innerHTML = '<span class="lang-en">Use the model below to revisit this idea, then try a new problem.</span><span class="lang-es" lang="es">Usa el modelo de abajo para revisar esta idea y después intenta otro problema.</span>';
  } else if (move.move === "language-access") {
    guidance.innerHTML = '<span class="lang-en">Read the question in Spanish, then explain or show how you chose your step.</span><span class="lang-es" lang="es">Lee la pregunta en español y explica o muestra cómo elegiste el paso.</span>';
  } else if (move.move === "ask-targeted-math-question") {
    guidance.innerHTML = '<span class="lang-en">Look at the quantities. What changes, and what stays the same?</span><span class="lang-es" lang="es">Observa las cantidades. ¿Qué cambia y qué permanece igual?</span>';
  } else if (miss) {
    guidance.innerHTML = '<span class="lang-en">This check does not show your strategy yet. Choose the kind of help that would move you forward.</span><span class="lang-es" lang="es">Esta revisión todavía no muestra tu estrategia. Elige la ayuda que te serviría para avanzar.</span>';
  } else if (move.move === "independent-transfer") {
    guidance.innerHTML = '<span class="lang-en">You used the idea independently on a new problem. Try it again with a different example.</span><span class="lang-es" lang="es">Usaste la idea sin ayuda en un problema nuevo. Inténtalo otra vez con otro ejemplo.</span>';
  } else {
    guidance.innerHTML = '<span class="lang-en">You solved this one. Choose another problem when you are ready.</span><span class="lang-es" lang="es">Resolviste este problema. Elige otro cuando estés listo.</span>';
  }

  frame.hidden = !miss;
  frame.innerHTML = '<span class="lang-en">I noticed ___ . I chose ___ because ___.</span><span class="lang-es" lang="es">Noté ___ . Elegí ___ porque ___.</span>';
  coach.hidden = !miss;
  coach.innerHTML = '<strong><span class="lang-en">Family coach:</span><span class="lang-es" lang="es">Guía para familias:</span></strong> <span class="lang-en">Ask, “What do you notice in the model or the question?” Let the learner do the explaining.</span><span class="lang-es" lang="es">Pregunta: “¿Qué notas en el modelo o en la pregunta?” Deja que el estudiante explique.</span>';
  diagnostics.hidden = !miss || !!evidence.learnerSignal;
  next.hidden = false;
  next.innerHTML = '<span class="lang-en">' + (miss ? "Try another problem" : "Go to the next problem") + '</span><span class="lang-es" lang="es">' + (miss ? "Intentar otro problema" : "Ir al siguiente problema") + '</span>';
}

function hwRecordInstructionalEvidence(idx, section, correct, priorAttempts = 0) {
  const type = section.dataset.problemType;
  // Written explanations and self-review tables are not machine-judged as math.
  if (type === "open-response" || type === "error-analysis" || section.querySelector('[data-self-review="true"]')) return;
  hwInstructionalEnginePromise ||= import("/assets/game-studio-intelligence.js").catch(() => null);
  const authored = type === "multiple-choice" ? hwChoiceEvidence(section) : {};
  const supported = priorAttempts > 0 || revealForced[idx] === true;
  const activity = hwEvidenceActivity(section);
  const itemId = "problem-" + String(idx);
  const help = hwPendingHelp[idx] || {};
  delete hwPendingHelp[idx];
  hwInstructionalEnginePromise.then((engine) => {
    if (!engine?.recordInstructionalEvidence || !engine?.decideInstruction) return;
    const evidence = engine.recordInstructionalEvidence(hwEvidenceState(), {
      activity,
      itemId,
      correct: correct === true,
      misconception: authored.misconception,
      computationalSlip: authored.computationalSlip === true,
      supported,
      learnerSignal: help.signal,
      languageAccess: help.signal === "language-access" ? "learner-requested" : "none",
    });
    if (!evidence) return;
    const stemEs = section.querySelector(".problem-stem .lang-es")?.textContent.trim() || "";
    const stemEn = section.querySelector(".problem-stem .lang-en")?.textContent.trim() || "";
    const priorRepair = engine.readInstructionalEvidence(hwEvidenceState()).some((event) =>
      event.activity === activity && event.itemId !== itemId &&
      (event.condition === "supported" || event.kind === "misconception" || event.kind === "computational-slip"),
    );
    const move = engine.decideInstruction(evidence, {
      hasAuthoredTranslation: !!stemEs && stemEs !== stemEn,
      nextIndependent: evidence.kind === "correct" && evidence.condition === "independent" && priorRepair,
    });
    hwShowInstructionalFeedback(idx, evidence, move);
  });
}

function hwRestoreInstructionalFeedback() {
  const savedEvents = hwEvidenceState().get()?.instructionalEvidence?.events;
  if (!Array.isArray(savedEvents) || !savedEvents.length) return;
  hwInstructionalEnginePromise ||= import("/assets/game-studio-intelligence.js").catch(() => null);
  hwInstructionalEnginePromise.then((engine) => {
    if (!engine?.decideInstruction) return;
    const prefix = "family-homework-" + String(window.LESSON_ID || "lesson") + ":";
    const events = engine.readInstructionalEvidence(hwEvidenceState()).filter((event) => event.activity.startsWith(prefix));
    const latest = events.slice().reverse().find((event) => {
      const match = /^problem-(\d+)$/.exec(event.itemId || "");
      const section = match && document.getElementById("problem_" + match[1]);
      return section && hwEvidenceActivity(section) === event.activity;
    });
    const match = /^problem-(\d+)$/.exec(latest?.itemId || "");
    if (!match) return;
    const section = document.getElementById("problem_" + match[1]);
    const priorRepair = events.some((event) =>
      event.activity === latest.activity && event.itemId !== latest.itemId &&
      (event.condition === "supported" || event.kind === "misconception" || event.kind === "computational-slip"),
    );
    const move = engine.decideInstruction(latest, {
      nextIndependent: latest.kind === "correct" && latest.condition === "independent" && priorRepair,
    });
    hwShowInstructionalFeedback(Number(match[1]), latest, move);
  });
}

function hwChooseHelp(idx, signal) {
  if (!["calculation-check", "strategy-clarification", "language-access"].includes(signal)) return;
  hwPendingHelp[idx] = { signal };
  const section = document.getElementById("problem_" + idx);
  if (signal === "strategy-clarification") {
    const workspace = section?.querySelector(".hw-workspace-toggle");
    if (workspace) workspace.open = true;
  }
  const guidance = document.querySelector("#problem_intelligence_" + idx + " [data-intelligence-guidance]");
  if (!guidance) return;
  if (signal === "calculation-check") guidance.innerHTML = '<span class="lang-en">Recheck one operation at a time. Does your estimate agree?</span><span class="lang-es" lang="es">Revisa una operación a la vez. ¿Coincide con tu estimación?</span>';
  else if (signal === "strategy-clarification") guidance.innerHTML = '<span class="lang-en">Use the visual workspace. What does each part represent?</span><span class="lang-es" lang="es">Usa el espacio visual. ¿Qué representa cada parte?</span>';
  else {
    document.querySelector('[data-lang-mode="es"]')?.click();
    guidance.innerHTML = '<span class="lang-en">Read the authored Spanish version and use the sentence frame to explain your thinking.</span><span class="lang-es" lang="es">Lee la versión en español y usa el marco de oración para explicar tu razonamiento.</span>';
  }
}

function hwGoToNextPractice(idx) {
  const current = document.getElementById("problem_" + idx);
  if (!current) return;
  /* In order: the next problem not yet done after this one, then any earlier one still open, then Finish. */
  const list = fpGetAllActiveProblems();
  const from = list.indexOf(current);
  const open = (item) => item !== current && !item.classList.contains("correct") && !item.classList.contains("reviewed");
  const next = list.slice(from + 1).find(open) || list.slice(0, Math.max(0, from)).find(open);
  if (!next) {
    switchHomeworkTab("done");
    return;
  }
  hwShowProblem(next);
}

/* Bring a problem on screen: its stop, the extended set or bonus practice if it lives there, and
   the one-at-a-time stepper's current problem. Scrolling alone does nothing to a stepped-away problem. */
function hwShowProblem(next) {
  const bonus = next.closest(".more-practice");
  if (bonus) bonus.open = true;
  if (next.hidden) setHomeworkRoute("full", { silent: true, keepTab: true });
  const stop = next.closest("[data-tab-panel]")?.dataset.tabPanel;
  if (stop && document.body.dataset.activeTab !== stop) switchHomeworkTab(stop);
  const box = next.parentElement;
  const bar = box?.previousElementSibling;
  if (bar?.classList.contains("hw-stepper-bar")) {
    const items = [...box.querySelectorAll(":scope > .problem-section")];
    bar.querySelectorAll(".hw-stepper-dot")[items.indexOf(next)]?.click();
  }
  const at = fpGetAllActiveProblems().indexOf(next);
  if (at > -1) fpShowProblem(at);
  next.scrollIntoView({ behavior: "smooth", block: "start" });
  fpFocusProblem(next);
}

function playCheckSound(isCorrect) {
  if (isCorrect) {
    if (!soundEnabled) return;
    try {
      initAudio();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523.25, now);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    } catch (e) {}
  } else {
    playFailureSound();
  }
}

/* Feedback text is built in JS, so it cannot use the .lang-en/.lang-es span
   pair the rest of the page toggles. Pick the language the family is actually
   reading; fall back to English whenever no Spanish was authored. */
function pickLangText(en, es) {
  const esText = (es || "").trim();
  if (esText && document.body.classList.contains("lang-mode-es")) return esText;
  return en || "";
}


/* A workspace with saved work reopens; printing opens them all so paper
   still has room to work. */
document.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    document.querySelectorAll(".hw-workspace-toggle").forEach((d) => {
      const work = d.querySelector(".hw-work-input");
      const graph = d.querySelector("[data-graph-state]");
      if ((work && work.value.trim()) || (graph && graph.value)) d.open = true;
    });
  }, 0);
});
window.addEventListener("beforeprint", () => {
  document.querySelectorAll(".hw-workspace-toggle").forEach((d) => { d.open = true; });
});

/* Try Together ladder: a tapped choice answers back at once — green with the
   explanation when right, the authored reason for THAT mistake when not. */
function checkLadderChoice(input, silent) {
  const item = input.closest(".ladder-item");
  if (!item) return;
  const fbEl = item.querySelector(".ladder-feedback");
  item.querySelectorAll(".ladder-choice").forEach((l) => l.classList.remove("is-correct", "is-incorrect"));
  const right = input.dataset.correct === "true";
  input.closest(".ladder-choice")?.classList.add(right ? "is-correct" : "is-incorrect");
  if (fbEl) {
    const why = pickLangText(input.dataset.fb, input.dataset.fbEs);
    fbEl.className = "ladder-feedback " + (right ? "is-correct" : "is-incorrect");
    fbEl.textContent = right
      ? [pickLangText("✓ Yes!", "✓ ¡Sí!"), why].filter(Boolean).join(" ")
      : [pickLangText("Not quite.", "Todavía no."), why || pickLangText("Try another choice.", "Prueba otra opción.")].join(" ");
  }
  if (!silent) saveState();
}


function translateProblemOptions() {
  const es = document.body.classList.contains("lang-mode-es");
  document.querySelectorAll("option[data-text-en]").forEach(option => { option.textContent = es ? option.dataset.textEs : option.dataset.textEn; });
}
new MutationObserver(translateProblemOptions).observe(document.body, { attributes: true, attributeFilter: ["class"] });
document.addEventListener("DOMContentLoaded", translateProblemOptions);

// Tighten each lesson diagram's viewBox to its drawing, so the figure fills its card instead of a third of it.
function tightenDiagrams() {
  const fit = (svg) => {
    if (svg.dataset.tight) return;
    let box;
    try {
      box = svg.getBBox();
    } catch (e) {
      return;
    }
    if (!box.width || !box.height) return;
    const pad = Math.max(box.width, box.height) * 0.06;
    svg.setAttribute("viewBox", [box.x - pad, box.y - pad, box.width + 2 * pad, box.height + 2 * pad].join(" "));
    svg.dataset.tight = "1";
  };
  document.querySelectorAll(".family-specific-model svg").forEach((svg) => {
    if (!("ResizeObserver" in window)) return fit(svg);
    new ResizeObserver((_, ro) => {
      if (svg.getBoundingClientRect().width > 0) {
        fit(svg);
        ro.disconnect();
      }
    }).observe(svg);
  });
}
document.addEventListener("DOMContentLoaded", tightenDiagrams);

// A screen reader hears the question with its choices. Set here so it adds nothing to first paint. Units 1 and 10 are held.
function nameAnswerGroups() {
  if (typeof hwUnitHeld === "function" && hwUnitHeld()) return;
  document.querySelectorAll(".mc-options").forEach((group, i) => {
    const stem = group.closest(".problem-body")?.querySelector(".problem-stem");
    if (!stem) return;
    stem.id ||= "stem_" + i;
    group.setAttribute("role", "radiogroup");
    group.setAttribute("aria-labelledby", stem.id);
  });
}
document.addEventListener("DOMContentLoaded", nameAnswerGroups);

// Speech Rate & Big Idea Narration
let vocabSpeechRate = 0.9;
function toggleVocabSpeed() {
  const btn = document.getElementById("vocab_speed_btn");
  const label = document.getElementById("vocab_speed_label");
  if (vocabSpeechRate === 0.9) {
    vocabSpeechRate = 0.65;
    if (label) label.textContent = "Slow";
  } else {
    vocabSpeechRate = 0.9;
    if (label) label.textContent = "Normal";
  }
}

function speakBigIdea(textEn, textEs) {
  hwVoice.speak(textEn, textEs);
}

// Math Talk Prompt Spinner
const mathTalkList = [
  {
    qEn: "Can you show me how you see that in your work or a quick sketch?",
    qEs: "¿Puedes mostrarme cómo ves eso en tu trabajo o en un dibujo rápido?",
    fEn: "Follow-up: Point to where each number from the problem shows up.",
    fEs: "Seguimiento: Señala dónde aparece cada número del problema.",
  },
  {
    qEn: "What would happen if we doubled the numbers in this problem?",
    qEs: "¿Qué pasaría si duplicamos los números de este problema?",
    fEn: "Follow-up: Does the relationship stay the same or change?",
    fEs: "Seguimiento: ¿La relación se mantiene igual o cambia?",
  },
  {
    qEn: "What is another way we could solve or explain this together?",
    qEs: "¿De qué otra forma podríamos resolverlo o explicarlo juntos?",
    fEn: "Follow-up: Can we check it using another model or tool?",
    fEs: "Seguimiento: ¿Podemos comprobarlo usando otra herramienta o modelo?",
  },
  {
    qEn: "How would you explain this step to a 5th grader?",
    qEs: "¿Cómo le explicarías este paso a un estudiante de 5.º grado?",
    fEn: "Follow-up: What vocabulary word makes the explanation clearest?",
    fEs: "Seguimiento: ¿Qué palabra de vocabulario hace más clara la explicación?",
  },
  {
    qEn: "Before we calculate, what is a reasonable estimate for the answer?",
    qEs: "¿Antes de calcular, cuál es una estimación razonable para la respuesta?",
    fEn: "Follow-up: Should the answer be bigger or smaller than the starting numbers?",
    fEs: "Seguimiento: ¿La respuesta debe ser mayor o menor que los números iniciales?",
  }
];
let currentTalkIdx = 0;

function spinMathTalkPrompt() {
  currentTalkIdx = (currentTalkIdx + 1) % mathTalkList.length;
  const item = mathTalkList[currentTalkIdx];
  const qEn = document.getElementById("math_talk_en");
  const qEs = document.getElementById("math_talk_es");
  const fEn = document.getElementById("math_talk_follow_en");
  const fEs = document.getElementById("math_talk_follow_es");
  if (qEn) qEn.textContent = item.qEn;
  if (qEs) qEs.textContent = item.qEs;
  if (fEn) fEn.textContent = item.fEn;
  if (fEs) fEs.textContent = item.fEs;
  if (typeof playTabSwitchSound === "function") playTabSwitchSound();
  const card = document.getElementById("math_talk_card");
  if (card) {
    card.classList.add("is-spinning");
    setTimeout(() => card.classList.remove("is-spinning"), 300);
  }
}

// In-Page Workbench Tools
function openWorkbench(tool) {
  if (typeof switchHomeworkTab === "function") switchHomeworkTab("connect");
  const drawer = document.querySelector(".workbench-drawer");
  if (!drawer) return;
  if (drawer) {
    drawer.open = true;
    drawer.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const lessonTool = tool || drawer.dataset.workbenchTool || "";
  if (lessonTool && typeof switchWorkbenchTool === "function") {
    switchWorkbenchTool(lessonTool);
  }
}

function workbenchActionButton(labelEn, labelEs) {
  if (!document.querySelector(".workbench-drawer")) return "";
  return '<button type="button" class="btn btn-sm btn-outline-secondary" data-act="openWorkbench">' +
    '🧮 <span class="lang-en">' + labelEn + '</span><span class="lang-es" lang="es">' + labelEs + '</span></button>';
}

function switchWorkbenchTool(tool) {
  document.querySelectorAll(".wb-tool-tab").forEach(t => t.classList.remove("is-active"));
  document.querySelectorAll(".wb-panel").forEach(p => p.hidden = true);
  const activeTab = document.getElementById("wb_tab_" + tool);
  const activePanel = document.getElementById("wb_panel_" + tool);
  if (activeTab) activeTab.classList.add("is-active");
  if (activePanel) activePanel.hidden = false;
  if (tool === "coords") drawCoordGrid();
  if (tool === "tapes") updateTapeDiagram();
  if (typeof playTabSwitchSound === "function") playTabSwitchSound();
}

function addFractionBar(denom) {
  const stage = document.getElementById("fraction_stage_canvas");
  if (!stage) return;
  const row = document.createElement("div");
  row.className = "fraction-row";
  for (let i = 0; i < denom; i++) {
    const tile = document.createElement("div");
    tile.className = "frac-tile tile-" + denom;
    tile.textContent = "1/" + denom;
    row.appendChild(tile);
  }
  stage.appendChild(row);
  if (typeof playMatchSound === "function") playMatchSound();
}

function clearFractionBars() {
  const stage = document.getElementById("fraction_stage_canvas");
  if (!stage) return;
  stage.innerHTML = '<div class="fraction-row ref-row"><div class="frac-tile tile-1"><span class="lang-en">1 Whole (1.0)</span><span class="lang-es" lang="es">1 Entero (1.0)</span></div></div>';
}

function loadFractionComparison(type) {
  const stage = document.getElementById("fraction_stage_canvas");
  if (!stage) return;
  clearFractionBars();
  if (type === "half") {
    addFractionBar(2);
    addFractionBar(4);
  } else if (type === "third") {
    addFractionBar(3);
    addFractionBar(6);
  } else if (type === "threefourths") {
    addFractionBar(4);
    addFractionBar(8);
  }
  if (typeof playMatchSound === "function") playMatchSound();
}

function drawCoordGrid() {
  const svg = document.getElementById("interactive_coord_svg");
  if (!svg || svg.dataset.drawn) return;
  svg.dataset.drawn = "1";
  let content = "";
  for (let i = -5; i <= 5; i++) {
    const pos = i * 20;
    content += '<line x1="' + pos + '" y1="-100" x2="' + pos + '" y2="100" stroke="var(--fm-m-whole)" stroke-width="1" />';
    content += '<line x1="-100" y1="' + pos + '" x2="100" y2="' + pos + '" stroke="var(--fm-m-whole)" stroke-width="1" />';
  }
  content += '<line x1="-105" y1="0" x2="105" y2="0" stroke="var(--fm-primary)" stroke-width="2" />';
  content += '<line x1="0" y1="-105" x2="0" y2="105" stroke="var(--fm-primary)" stroke-width="2" />';
  // Every gridline numbered on the axes; the origin's 0 once, below-left.
  const tick = (x, y, v, anchor) =>
    '<text x="' + x + '" y="' + y + '" text-anchor="' + anchor + '" font-size="10" font-weight="700" fill="var(--fm-text-muted)">' + (v < 0 ? "−" + -v : v) + "</text>";
  content += tick(-4, 13, 0, "end");
  for (let i = -5; i <= 5; i++) {
    if (!i) continue;
    content += tick(i * 20, 13, i, "middle") + tick(-4, -i * 20 + 4, i, "end");
  }
  content += '<circle id="coord_plot_dot" cx="0" cy="0" r="5" fill="var(--fm-m-unknown)" />';
  svg.innerHTML = content;
}

function plotCoordPoint(x, y) {
  drawCoordGrid();
  const dot = document.getElementById("coord_plot_dot");
  if (dot) {
    dot.setAttribute("cx", x * 20);
    dot.setAttribute("cy", -y * 20);
  }
  let quad = "Axes";
  let quadEs = "Ejes";
  if (x > 0 && y > 0) { quad = "Quadrant I (+, +)"; quadEs = "Cuadrante I (+, +)"; }
  else if (x < 0 && y > 0) { quad = "Quadrant II (−, +)"; quadEs = "Cuadrante II (−, +)"; }
  else if (x < 0 && y < 0) { quad = "Quadrant III (−, −)"; quadEs = "Cuadrante III (−, −)"; }
  else if (x > 0 && y < 0) { quad = "Quadrant IV (+, −)"; quadEs = "Cuadrante IV (+, −)"; }
  else if (x === 0 && y === 0) { quad = "Origin (0, 0)"; quadEs = "Origen (0, 0)"; }
  const readout = document.getElementById("coord_readout");
  if (readout) {
    readout.innerHTML = "(x: " + x + ", y: " + y + ') — <span class="lang-en">' + quad + '</span><span class="lang-es" lang="es">' + quadEs + "</span>";
  }
  if (typeof playTabSwitchSound === "function") playTabSwitchSound();
}

function clickCoordGrid(e) {
  const svg = document.getElementById("interactive_coord_svg");
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  const rawX = e.clientX - rect.left;
  const rawY = e.clientY - rect.top;
  const gridX = Math.round(((rawX / rect.width) * 240 - 120) / 20);
  const gridY = Math.round(-(((rawY / rect.height) * 240 - 120) / 20));
  const clampedX = Math.max(-5, Math.min(5, gridX));
  const clampedY = Math.max(-5, Math.min(5, gridY));
  plotCoordPoint(clampedX, clampedY);
}

function loadRatioPreset(a, b, f) {
  const slA = document.getElementById("tape_slider_a");
  const slB = document.getElementById("tape_slider_b");
  const slF = document.getElementById("tape_slider_factor");
  if (slA) slA.value = a;
  if (slB) slB.value = b;
  if (slF) slF.value = f;
  updateTapeDiagram();
  if (typeof playTabSwitchSound === "function") playTabSwitchSound();
}

function loadDecimalPreset(topStr, botStr) {
  const table = document.querySelector(".dec-grid-table tbody");
  if (!table) return;
  const rows = table.querySelectorAll("tr");
  if (rows.length < 2) return;

  function populateRow(row, valStr) {
    const inputs = row.querySelectorAll("input.dg-cell");
    inputs.forEach(inp => inp.value = "");
    const parts = String(valStr).split(".");
    const whole = parts[0] || "";
    const frac = parts[1] || "";
    if (whole.length >= 1) inputs[2].value = whole[whole.length - 1];
    if (whole.length >= 2) inputs[1].value = whole[whole.length - 2];
    if (whole.length >= 3) inputs[0].value = whole[whole.length - 3];
    if (frac.length >= 1) inputs[3].value = frac[0];
    if (frac.length >= 2) inputs[4].value = frac[1];
    if (frac.length >= 3) inputs[5].value = frac[2];
  }

  populateRow(rows[0], topStr);
  populateRow(rows[1], botStr);
  if (typeof playMatchSound === "function") playMatchSound();
}

function updateTapeDiagram() {
  const a = parseInt(document.getElementById("tape_slider_a")?.value || "3", 10);
  const b = parseInt(document.getElementById("tape_slider_b")?.value || "4", 10);
  const f = parseInt(document.getElementById("tape_slider_factor")?.value || "2", 10);
  const valA = document.getElementById("tape_val_a");
  const valB = document.getElementById("tape_val_b");
  const valF = document.getElementById("tape_val_factor");
  if (valA) valA.textContent = a * f + " (" + a + "×" + f + ")";
  if (valB) valB.textContent = b * f + " (" + b + "×" + f + ")";
  if (valF) valF.textContent = "×" + f;

  const render = document.getElementById("tape_diagram_render");
  if (!render) return;
  let html = '<div class="tape-bar-row"><span class="tape-label">Part A (' + (a*f) + '):</span><div class="tape-blocks">';
  for (let i = 0; i < a; i++) html += '<div class="tape-block tape-block-a">' + f + '</div>';
  html += '</div></div><div class="tape-bar-row"><span class="tape-label">Part B (' + (b*f) + '):</span><div class="tape-blocks">';
  for (let j = 0; j < b; j++) html += '<div class="tape-block tape-block-b">' + f + '</div>';
  html += '</div></div>';
  render.innerHTML = html;
}

function setCertRibbon(theme, btn) {
  document.querySelectorAll(".theme-btn").forEach(b => b.classList.remove("is-active"));
  if (btn) btn.classList.add("is-active");
  const cert = document.querySelector(".print-cert-card");
  if (!cert) return;
  cert.classList.remove("theme-emerald", "theme-sapphire", "theme-ruby");
  if (theme !== "gold") cert.classList.add("theme-" + theme);
  if (typeof playTabSwitchSound === "function") playTabSwitchSound();
}

function updateCertParentName(val) {
  const pName = document.getElementById("cert_parent_name");
  if (pName) pName.textContent = val || "Family Coach";
}

/* Family Coach: Explain opens after a real answer. An answer is any checked choice or
   any filled answer box in the problem; it is also re-read on load so a restored
   answer keeps Explain open. */
function unlockCoachExplain(section) {
  if (!section) return;
  section.querySelectorAll("[data-coach-explain]").forEach((btn) => {
    btn.disabled = false;
    const lock = btn.closest(".coach-explain-step")?.querySelector("[data-coach-lock]");
    if (lock) lock.hidden = true;
  });
}

function refreshCoachExplain(section) {
  if (!section) return;
  const answered = Array.from(section.querySelectorAll("input, textarea, select"))
    .filter((el) => !el.closest(".hw-workspace-toggle, .workspace-svg-wrapper"))
    .some((el) => (el.type === "radio" || el.type === "checkbox" ? el.checked : String(el.value || "").trim() !== ""));
  if (answered) unlockCoachExplain(section);
}

document.addEventListener("change", (e) => refreshCoachExplain(e.target.closest && e.target.closest(".problem-section")));
document.addEventListener("input", (e) => refreshCoachExplain(e.target.closest && e.target.closest(".problem-section")));
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".problem-section").forEach(refreshCoachExplain);
});

function checkProblem(idx, options) {
  const silent = options && options.silent;
  const priorAttempts = problemAttempts[idx] || 0;
  const section = document.getElementById("problem_" + idx);
  if (!section) return { correct: false, message: "" };
  refreshCoachExplain(section);

  const type = section.dataset.problemType;
  let isProblemCorrect = true;
  let reviewOnly = false;
  let feedbackMessage = "";

  section.classList.remove("correct", "incorrect", "reviewed");
  const explanationBoxes = section.querySelectorAll(".explanation-box, .visual-explanation-card");
  explanationBoxes.forEach((b) => b.remove());

  if (type === "multiple-choice") {
      const container = section.querySelector(".mc-options");
      const selected = container.querySelector("input[type='radio']:checked");
      const correctIdx = container.dataset.correct;
      const explanation = pickLangText(container.dataset.explanation, container.dataset.explanationEs);
      let ownHints = [];
      let ownHintsEs = [];
      try {
        ownHints = JSON.parse(container.dataset.hints || "[]");
        ownHintsEs = JSON.parse(container.dataset.hintsEs || "[]");
      } catch (e) {
        ownHints = [];
        ownHintsEs = [];
      }
      const ownHint = (n) => pickLangText(ownHints[n] || "", ownHintsEs[n] || ownHints[n] || "");
      let choiceFeedback = [];
      let choiceFeedbackEs = [];
      try {
        choiceFeedback = JSON.parse(container.dataset.choiceFeedback || "[]");
        choiceFeedbackEs = JSON.parse(container.dataset.choiceFeedbackEs || "[]");
      } catch (e) {
        choiceFeedback = [];
        choiceFeedbackEs = [];
      }

      // Reset radio option styles
      const labels = container.querySelectorAll(".mc-option-label");
      labels.forEach(l => l.classList.remove("is-correct", "is-incorrect"));

      let selectedFeedback = "";
      // A miss only counts as an attempt once an answer is actually chosen —
      // tapping Check on an empty question is not a try, and must not burn the
      // one coaching turn the student gets.
      let firstMiss = false;
      if (!selected) {
        isProblemCorrect = false;
      } else {
        const val = selected.value;
        if (val === correctIdx) {
          // Highlight selected label as correct
          const correctLabel = document.getElementById("label_q_" + idx + "_" + val);
          if (correctLabel) correctLabel.classList.add("is-correct");
        } else {
          isProblemCorrect = false;
          problemAttempts[idx] = (problemAttempts[idx] || 0) + 1;
          firstMiss = !revealIsDue(idx);
          // Highlight selected label as incorrect
          const incorrectLabel = document.getElementById("label_q_" + idx + "_" + val);
          if (incorrectLabel) incorrectLabel.classList.add("is-incorrect");
          // Show where the answer IS only once coaching has had its turn.
          if (!firstMiss) {
            const correctLabel = document.getElementById("label_q_" + idx + "_" + correctIdx);
            if (correctLabel) correctLabel.classList.add("is-correct");
          }
          const fbEn = choiceFeedback[val] || "";
          const fbEs = choiceFeedbackEs[val] || "";
          selectedFeedback = pickLangText(fbEn, fbEs);
        }
      }

      // Append visual explanation if checked
      if (selected) {
        const expDiv = document.createElement("div");
        expDiv.className = "visual-explanation-card explanation-box";
        if (isProblemCorrect) {
          let html = '<div class="exp-header"><span>✅ ' + pickLangText("Right. Why it works", "Correcto. Por qué funciona") + '</span></div>';
          const keyVisual = section.querySelector(".hw-answer-key-visual");
          if (keyVisual) {
            html += '<div class="exp-visual" style="margin:10px 0;">' + keyVisual.innerHTML + '</div>';
          }
          if (explanation) {
            html += '<div class="exp-why"><strong>💡 ' + pickLangText("Key Step:", "Paso clave:") + '</strong> ' + explanation + '</div>';
          }
          html += '<div class="exp-coach"><strong>💬 ' + pickLangText("Parent Coach Tip:", "Consejo para el tutor:") + '</strong> ' +
            pickLangText(
              'Ask your student: <em>“In your own words, why does this choice make mathematical sense?”</em>',
              'Pregunta a tu estudiante: <em>“En tus propias palabras, ¿por qué esta opción tiene sentido matemático?”</em>'
            ) + '</div>';
          expDiv.innerHTML = html;
        } else {
          const attempts = problemAttempts[idx] || 1;
          const tier = revealForced[idx] ? 3 : Math.min(3, attempts);

          if (tier === 1) {
            // Tier 1: Clarify & Trap
            expDiv.classList.add("is-nudge");
            let html = '<div class="exp-header"><span>🤔 ' + pickLangText("Not yet: what that answer shows", "Todavía no: qué muestra esa respuesta") + '</span></div>';
            if (selectedFeedback) {
              html += '<div class="exp-trap"><strong>⚠️ ' + pickLangText("What happened:", "Qué pasó:") + '</strong> ' + selectedFeedback + '</div>';
            } else {
              html += '<div class="exp-trap"><strong>⚠️ ' + pickLangText("Clarify:", "Aclaración:") + '</strong> ' +
                pickLangText("Check what quantity the question asks for and look at your units carefully.", "Revisa qué cantidad pide la pregunta y observa las unidades con atención.") + '</div>';
            }
            html += '<div class="exp-coach"><strong>💬 ' + pickLangText("Parent Coach Tip:", "Consejo para el tutor:") + '</strong> ' +
              pickLangText(
                'Ask your student: <em>“What is this problem asking you to find or compare?”</em> Then try another choice.',
                'Pregunta a tu estudiante: <em>“¿Qué te pide hallar o comparar este problema?”</em> Luego intenta otra opción.'
              ) + '</div>';
            html += '<div class="exp-retry" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px;">' +
              '<button type="button" class="btn btn-sm btn-secondary hw-reveal-btn" data-act="forceReveal" data-args="[' + idx + ']">' +
              '<span class="lang-en">Show me how</span><span class="lang-es" lang="es">Muéstrame cómo</span></button>' +
              workbenchActionButton("Try with tonight's tool", "Probar con la herramienta de hoy") + '</div>';
            expDiv.innerHTML = html;
          } else if (tier === 2) {
            // Tier 2: Strategy Clue & Model
            expDiv.classList.add("is-nudge");
            let html = '<div class="exp-header"><span>💡 ' + pickLangText("Look again: a strategy clue", "Mira otra vez: una pista de estrategia") + '</span></div>';
            if (selectedFeedback) {
              html += '<div class="exp-trap"><strong>⚠️ ' + pickLangText("Remember:", "Recuerda:") + '</strong> ' + selectedFeedback + '</div>';
            }
            /* The clue is THIS problem's own second hint. The neutral line below is only for an item
               an author left without hints; it names no operation or concept. */
            html += '<div class="exp-why"><strong>🎯 ' + pickLangText("Strategy Clue:", "Pista de estrategia:") + '</strong> ' +
              (ownHint(1) || ownHint(0) || pickLangText(
                'Draw or model the situation. What does each number in the problem stand for?',
                'Dibuja o modela la situación. ¿Qué representa cada número del problema?'
              )) + '</div>';
            html += '<div class="exp-coach"><strong>💬 ' + pickLangText("Parent Coach Tip:", "Consejo para el tutor:") + '</strong> ' +
              pickLangText(
                'Ask: <em>“What does each number in the problem stand for? What is the question asking for?”</em>',
                'Pregunta: <em>“¿Qué representa cada número del problema? ¿Qué se pide encontrar?”</em>'
              ) + '</div>';
            html += '<div class="exp-retry" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px;">' +
              '<button type="button" class="btn btn-sm btn-secondary hw-reveal-btn" data-act="forceReveal" data-args="[' + idx + ']">' +
              '<span class="lang-en">Show me how</span><span class="lang-es" lang="es">Muéstrame cómo</span></button>' +
              workbenchActionButton("Open tonight's tool", "Abrir la herramienta de hoy") + '</div>';
            expDiv.innerHTML = html;
            appendWorkedExample(expDiv);
          } else {
            // Tier 3: Full Step-by-Step Walkthrough
            let html = '<div class="exp-header"><span>🔍 ' + pickLangText("A worked example, step by step", "Un ejemplo resuelto, paso a paso") + '</span></div>';
            const keyVisual = section.querySelector(".hw-answer-key-visual");
            if (keyVisual) {
              html += '<div class="exp-visual" style="margin:10px 0;">' + keyVisual.innerHTML + '</div>';
            }
            if (selectedFeedback) {
              html += '<div class="exp-trap"><strong>⚠️ ' + pickLangText("Trap to avoid:", "Trampa a evitar:") + '</strong> ' + selectedFeedback + '</div>';
            }
            if (explanation) {
              html += '<div class="exp-why"><strong>💡 ' + pickLangText("Key Step & Solution:", "Paso clave y solución:") + '</strong> ' + explanation + '</div>';
            }
            html += '<div class="exp-coach"><strong>💬 ' + pickLangText("Parent Coach Tip:", "Consejo para el tutor:") + '</strong> ' +
              pickLangText(
                'Ask your student: <em>“In your own words, how does the highlighted green answer solve the problem?”</em>',
                'Pregunta a tu estudiante: <em>“En tus propias palabras, ¿cómo la respuesta verde destacada resuelve el problema?”</em>'
              ) + '</div>';
            const workbenchButton = workbenchActionButton("Model with tonight's tool", "Modelar con la herramienta de hoy");
            if (workbenchButton) html += '<div class="exp-tool" style="margin-top:8px;">' + workbenchButton + '</div>';
            expDiv.innerHTML = html;
          }
        }
        container.appendChild(expDiv);
      }

    } else if (type === "matching-game") {
      const rows = section.querySelectorAll(".matching-row");

      rows.forEach(row => {
        const select = row.querySelector(".matching-select");
        const correct = row.dataset.correct;
        const feedbackBadge = row.querySelector(".feedback-badge");

        select.classList.remove("is-correct", "is-incorrect");
        feedbackBadge.className = "feedback-badge";

        if (select.value === "") {
          isProblemCorrect = false;
          select.classList.add("is-incorrect");
          feedbackBadge.classList.add("error-cross");
        } else if (select.value === correct) {
          select.classList.add("is-correct");
          feedbackBadge.classList.add("success-check");
        } else {
          isProblemCorrect = false;
          select.classList.add("is-incorrect");
          feedbackBadge.classList.add("error-cross");
        }
      });

    } else if (type === "drag-sort") {
      if (section.dataset.problemSubtype === "drag-order") {
        const workspace = section.querySelector(".drag-order-workspace");
        const list = section.querySelector(".drag-order-list");
        let correct = [];
        try {
          correct = JSON.parse(workspace?.dataset.correctOrder || "[]");
        } catch (e) {
          correct = [];
        }
        const rows = Array.from(list?.querySelectorAll(".drag-order-row") || []);
        rows.forEach((row, i) => {
          row.classList.remove("is-correct", "is-incorrect");
          if (row.dataset.stepText === correct[i]) {
            row.classList.add("is-correct");
          } else {
            isProblemCorrect = false;
            row.classList.add("is-incorrect");
          }
        });
      } else {
        const dragCards = section.querySelectorAll(".drag-card");

        dragCards.forEach(card => {
          card.classList.remove("is-correct", "is-incorrect");
          const correctCat = card.dataset.correctCategory;
          const parentCol = card.parentElement;

          const column = card.closest(".drag-column");
          if (column) {
            const actualCat = column.dataset.categoryId;
            if (actualCat === correctCat) {
              card.classList.add("is-correct");
            } else {
              isProblemCorrect = false;
              card.classList.add("is-incorrect");
            }
          } else {
            isProblemCorrect = false;
            card.classList.add("is-incorrect");
          }
        });
      }

    } else if (type === "fill-table") {
      const inputs = section.querySelectorAll(".table-input");
      let unconfirmed = 0;

      inputs.forEach(input => {
        input.parentElement.querySelector(".table-sample")?.remove();
        if (input.dataset.selfReview === "true" && input.value.trim()) {
          const sample = document.createElement("p"); sample.className = "table-sample";
          sample.textContent = pickLangText("Compare your response with this example: ", "Compara tu respuesta con este ejemplo: ") + pickLangText(input.dataset.correct, input.dataset.correctEs);
          input.parentElement.append(sample);
        }
        input.classList.remove("is-correct", "is-incorrect");
        const wrapper = input.parentElement;
        const feedbackBadge = wrapper.querySelector(".feedback-badge");
        feedbackBadge.className = "feedback-badge";

        const correctVal = input.dataset.correct;
        const studentVal = input.value;
        const row = JSON.parse(input.dataset.rowContext || "{}");
        const review = input.dataset.selfReview === "true";
        // A self-review cell with listed forms gets no mark for other wording: the example is there
        // to compare, and the problem is then neither right nor wrong.

        if (studentVal.trim() === "") {
          isProblemCorrect = false;
          input.classList.add("is-incorrect");
          feedbackBadge.classList.add("error-cross");
        } else if ((review && !row.accept) || NTAnswerMatch.isRight(studentVal, [correctVal, input.dataset.correctEs], row)) {
          input.classList.add("is-correct");
          feedbackBadge.classList.add("success-check");
        } else if (!review) {
          isProblemCorrect = false;
          input.classList.add("is-incorrect");
          feedbackBadge.classList.add("error-cross");
        } else {
          unconfirmed++;
        }
      });

      if (isProblemCorrect && unconfirmed) {
        reviewOnly = true;
        feedbackMessage = pickLangText(
          "Saved. What you wrote is not marked right or wrong here. Compare it with the example beside the box.",
          "Guardado. Lo que escribiste no se marca como correcto ni incorrecto. Compáralo con el ejemplo junto a la casilla."
        );
      }

    } else if (type === "error-analysis") {
      const select = section.querySelector(".error-step-select");
      const textarea = section.querySelector(".error-explain-textarea");
      const revealBox = section.querySelector(".reveal-box");

      // Clean select and textarea validation states
      select.classList.remove("is-correct", "is-incorrect");
      textarea.classList.remove("is-correct", "is-incorrect");

      const selectBadge = select.parentElement.querySelector(".feedback-badge");
      const textareaBadge = textarea.parentElement.querySelector(".feedback-badge");
      selectBadge.className = "feedback-badge";
      textareaBadge.className = "feedback-badge";

      const correctStep = select.dataset.correct;

      // Highlight worked steps inside paper clipboard based on selection
      const workedSteps = section.querySelectorAll(".worked-step");
      workedSteps.forEach(s => s.classList.remove("highlighted"));

      if (select.value !== "") {
        const stepElement = document.getElementById("step_q_" + idx + "_" + select.value);
        if (stepElement) stepElement.classList.add("highlighted");
      }

      // Check step selection
      if (select.value === correctStep) {
        select.classList.add("is-correct");
        selectBadge.classList.add("success-check");
      } else {
        isProblemCorrect = false;
        select.classList.add("is-incorrect");
        selectBadge.classList.add("error-cross");
      }

      // Check written explanation
      if (textarea.value.trim().length >= 15) {
        textarea.classList.add("is-correct");
        textareaBadge.classList.add("success-check");
      } else {
        isProblemCorrect = false;
        textarea.classList.add("is-incorrect");
        textareaBadge.classList.add("error-cross");
      }

      // Show correct work reference for reinforcement
      if (revealBox) {
        revealBox.style.display = "block";
      }

    } else if (type === "open-response") {
      const textarea = section.querySelector(".open-response-textarea");
      textarea.classList.remove("is-correct", "is-incorrect");
      const badge = textarea.parentElement.querySelector(".feedback-badge");
      badge.className = "feedback-badge";

      const minLen = parseInt(textarea.dataset.minLength) || 15;
      const text = textarea.value.trim();

      /* A written explanation cannot be marked right by a script. It used to
         turn green and count as correct for ANY 15+ characters — a long wrong
         answer ("12 because you add 2 six times") scored 2/6. Now a long
         enough answer is SAVED for review: neutral colour, the answer key
         opens beside it, and the only thing claimed is whether the key result
         appears in what the student wrote. */
      if (text.length >= minLen) {
        reviewOnly = true;
        let keyNumbers = [];
        try { keyNumbers = JSON.parse(textarea.dataset.keyNumbers || "[]"); } catch (e) {}
        const said = (text.replace(/,/g, "").match(/-?\\d+(?:\\.\\d+)?/g) || []);
        const hit = keyNumbers.find((n) => said.includes(n));
        feedbackMessage = !keyNumbers.length
          ? pickLangText("Saved. Now open the answer key below and compare your reasoning with it.", "Guardado. Ahora abre la clave de respuestas y compara tu razonamiento.")
          : hit
            ? pickLangText("Saved. Your answer includes " + hit + " — compare your reasoning with the answer key below.", "Guardado. Tu respuesta incluye " + hit + ": compara tu razonamiento con la clave de abajo.")
            : pickLangText("Saved, but the key result is not in your answer yet. Check your numbers against the answer key below.", "Guardado, pero el resultado clave todavía no aparece. Revisa tus números con la clave de abajo.");
        const key = section.querySelector(".hw-answer-key");
        if (key && !silent) key.open = true;
      } else {
        isProblemCorrect = false;
        textarea.classList.add("is-incorrect");
        badge.classList.add("error-cross");
        feedbackMessage = pickLangText("Write a bit more to explain your reasoning.", "Escribe un poco más para explicar tu razonamiento.");
      }
    }

  // Build per-problem feedback message
  if (!feedbackMessage) {
    if (type === "multiple-choice") {
      const container = section.querySelector(".mc-options");
      const explanation = pickLangText(container?.dataset.explanation, container?.dataset.explanationEs);
      if (isProblemCorrect) {
        // Name the idea the answer used: the problem's own first explanation sentence.
        var ideaMatch = explanation ? explanation.match(/^.*?[.!?](?=\\s|$)/) : null;
        var idea = ideaMatch ? ideaMatch[0] : (explanation || "");
        feedbackMessage = idea
          ? pickLangText("✓ Correct. You used this idea: " + idea, "✓ Correcto. Usaste esta idea: " + idea)
          : pickLangText("✓ Correct! Read the explanation above.", "✓ ¡Correcto! Lee la explicación de arriba.");
      } else if (!section.querySelector("input[type='radio']:checked")) {
        feedbackMessage = pickLangText("Choose an answer, then check again.", "Elige una respuesta y revisa otra vez.");
      } else if (!revealIsDue(idx)) {
        const att = problemAttempts[idx] || 1;
        feedbackMessage = att === 1
          ? pickLangText("Not yet. Read what happened above, then try again.", "Todavía no. Lee qué pasó arriba e inténtalo de nuevo.")
          : pickLangText("Still tricky — review Hint 2 above and test with Math Tools.", "Casi: revisa la Pista 2 arriba y prueba con las herramientas.");
      } else {
        feedbackMessage = pickLangText(
          "Review complete — the correct choice is highlighted in green. Review the visual walkthrough above!",
          "Repaso completo: la opción correcta está resaltada en verde. ¡Revisa la solución paso a paso arriba!"
        );
      }
    } else if (type === "matching-game") {
      const rows = section.querySelectorAll(".matching-row");
      const right = Array.from(rows).filter((row) => {
        const sel = row.querySelector(".matching-select");
        return sel && sel.value === row.dataset.correct;
      }).length;
      feedbackMessage = isProblemCorrect
        ? pickLangText("All " + rows.length + " matches are correct!", "¡Las " + rows.length + " parejas son correctas!")
        : pickLangText(right + " of " + rows.length + " matches correct. Fix the red dropdowns and check again.", right + " de " + rows.length + " parejas correctas. Revisa los menús rojos e intenta otra vez.");
    } else if (type === "drag-sort") {
      if (section.dataset.problemSubtype === "drag-order") {
        const rows = section.querySelectorAll(".drag-order-row");
        const right = Array.from(rows).filter((r) => r.classList.contains("is-correct")).length;
        feedbackMessage = isProblemCorrect
          ? pickLangText("Every step is in the right sequence!", "¡Todos los pasos están en el orden correcto!")
          : pickLangText(right + " of " + rows.length + " steps in the right spot. Use ▲ ▼ to rearrange.", right + " de " + rows.length + " pasos en el lugar correcto. Usa ▲ ▼ para reordenar.");
      } else {
        const cards = section.querySelectorAll(".drag-card");
        const right = Array.from(cards).filter((c) => c.classList.contains("is-correct")).length;
        feedbackMessage = isProblemCorrect
          ? pickLangText("Every card is sorted into the correct column!", "¡Todas las tarjetas están en la columna correcta!")
          : pickLangText(right + " of " + cards.length + " cards in the right place. Move the highlighted cards.", right + " de " + cards.length + " tarjetas en el lugar correcto. Mueve las tarjetas resaltadas.");
      }
    } else if (type === "fill-table") {
      const inputs = section.querySelectorAll(".table-input");
      const right = Array.from(inputs).filter((i) => i.classList.contains("is-correct")).length;
      feedbackMessage = isProblemCorrect
        ? (section.querySelector('[data-self-review="true"]') ? pickLangText("Responses recorded. Compare your explanations with the examples; other valid explanations are possible.", "Respuestas guardadas. Compara tus explicaciones con los ejemplos; hay otras explicaciones válidas.") : pickLangText("Table complete — checked answers are correct!", "Tabla completa: las respuestas comprobadas son correctas."))
        : pickLangText(right + " of " + inputs.length + " cells checked. Revisit the red boxes.", right + " de " + inputs.length + " casillas revisadas. Revisa las casillas rojas.");
    } else if (type === "error-analysis") {
      feedbackMessage = isProblemCorrect
        ? pickLangText("You found the error and wrote an explanation. Compare it with the reference.", "Encontraste el error y escribiste una explicación. Compárala con la referencia.")
        : pickLangText("Check the step you selected and write a fuller explanation (at least 15 characters).", "Revisa el paso elegido y escribe una explicación más completa (al menos 15 caracteres).");
    } else if (type === "open-response") {
      feedbackMessage = isProblemCorrect
        ? pickLangText("Response recorded. Read it back and check that it explains your reasoning.", "Respuesta guardada. Léela y comprueba que explique tu razonamiento.")
        : pickLangText(feedbackMessage || "Add more detail or key vocabulary, then check again.", "Agrega más detalles o vocabulario y revisa otra vez.");
    }
  }

  if (!isProblemCorrect && !reviewOnly && !silent && type !== "multiple-choice" && hasRealAttempt(section, type)) {
    problemAttempts[idx] = (problemAttempts[idx] || 0) + 1;
    escalateHint(section, idx, type);
  }

  if (reviewOnly) {
    section.classList.add("reviewed");
    setProblemCheckResult(idx, true, feedbackMessage, "is-reviewed");
    if (typeof hwNoteSolved === "function") hwNoteSolved(section);
    if (!silent) updateScoreSummary();
    return { correct: false, done: true, message: feedbackMessage };
  }

  if (isProblemCorrect) {
    section.classList.add("correct");
    currentStreak++;
  } else {
    section.classList.add("incorrect");
    currentStreak = 0;
  }
  if (typeof hwNoteSolved === "function") hwNoteSolved(section);

  // Update live streak banner
  const streakBanner = document.getElementById("hw_streak_banner");
  const streakCount = document.getElementById("hw_streak_count");
  const streakCountEs = document.getElementById("hw_streak_count_es");
  if (streakBanner && streakCount) {
    if (currentStreak >= 2 && typeof hwUnitHeld === "function" && hwUnitHeld()) {
      streakCount.textContent = currentStreak;
      if (streakCountEs) streakCountEs.textContent = currentStreak;
      streakBanner.hidden = false;
    } else {
      streakBanner.hidden = true;
    }
  }

  const shouldRecord = !silent || (options && options.recordEvidence === true);
  const hasScoredResponse = type === "multiple-choice"
    ? !!section.querySelector(".mc-options input[type='radio']:checked")
    : type === "matching-game"
      ? Array.from(section.querySelectorAll(".matching-select")).some((input) => input.value !== "")
      : type === "fill-table"
        ? Array.from(section.querySelectorAll(".table-input")).some((input) => input.value.trim() !== "")
        : type === "drag-sort"
          ? hasRealAttempt(section, type)
          : false;
  if (shouldRecord && hasScoredResponse && !reviewOnly) {
    hwRecordInstructionalEvidence(idx, section, isProblemCorrect, priorAttempts);
  }

  setProblemCheckResult(idx, isProblemCorrect, feedbackMessage);

  if (!silent) {
    playCheckSound(isProblemCorrect);
    if (isProblemCorrect) {
      triggerConfettiBurst(null, null, 40);
    }
    updateScoreSummary();
  }

  return { correct: isProblemCorrect, message: feedbackMessage };
}

function updateScoreSummary() {
  hwRenderGoal(true);
}

function checkWorksheet() {
  const problems = activeCoreProblems();
  let correctCount = 0;

  problems.forEach((section) => {
    const idx = parseInt((section.id || "").replace("problem_", ""), 10);
    if (Number.isNaN(idx)) return;
    const result = checkProblem(idx, { silent: true, recordEvidence: true });
    if (result.correct || result.done) correctCount++;
  });

  const snap = hwGoalSnapshot();
  hwRenderGoal(true);
  if (correctCount >= snap.goal) return;
  if (correctCount === problems.length && problems.length > 0) playSuccessArpeggio();
  else playFailureSound();
}

function resetWorksheet() {
  hwConfirm(
    "Reset all your work on this page?",
    "¿Borrar todo tu trabajo en esta página?",
    "Yes, reset",
    "Sí, borrar",
    "Keep my work",
    "Conservar mi trabajo",
    resetWorksheetNow,
  );
}

function resetWorksheetNow() {
  localStorage.removeItem(STORAGE_KEY);
  window.__HW_INSTRUCTIONAL_EVIDENCE__ = null;
  Object.keys(hwPendingHelp).forEach((idx) => delete hwPendingHelp[idx]);
  document.querySelectorAll(".hw-intelligence-card").forEach((card) => { card.hidden = true; });
  hwClearProgress();
  Object.keys(problemAttempts).forEach((k) => delete problemAttempts[k]);
  Object.keys(revealForced).forEach((k) => delete revealForced[k]);
  currentStreak = 0;

  // Clear normal text inputs, textareas, dropdowns, and radios
  const textareas = document.querySelectorAll("textarea");
  textareas.forEach(t => {
    t.value = "";
    t.classList.remove("is-correct", "is-incorrect");
  });

  const inputs = document.querySelectorAll("input[type='text']");
  inputs.forEach(i => {
    i.value = "";
    i.classList.remove("is-correct", "is-incorrect");
  });

  const selects = document.querySelectorAll("select:not(.mobile-cat-select)");
  selects.forEach(s => {
    s.value = "";
    s.classList.remove("is-correct", "is-incorrect");
  });

  const radios = document.querySelectorAll("input[type='radio']");
  radios.forEach(r => r.checked = false);

  const labels = document.querySelectorAll(".mc-option-label, .ladder-choice");
  labels.forEach(l => l.classList.remove("is-correct", "is-incorrect"));
  document.querySelectorAll(".ladder-feedback").forEach((el) => { el.textContent = ""; el.className = "ladder-feedback"; });

  // Clear feedback badges and sections
  const badges = document.querySelectorAll(".feedback-badge");
  badges.forEach(b => b.className = "feedback-badge");

  const sections = document.querySelectorAll(".problem-section");
  document.querySelectorAll(".problem-check-result").forEach((el) => {
    el.textContent = "";
    el.className = "problem-check-result";
  });

  sections.forEach(s => {
    s.classList.remove("correct", "incorrect", "reviewed");
    const expBoxes = s.querySelectorAll(".explanation-box");
    expBoxes.forEach(b => b.remove());

    const workedSteps = s.querySelectorAll(".worked-step");
    workedSteps.forEach(ws => ws.classList.remove("highlighted"));

    const reveal = s.querySelector(".reveal-box");
    if (reveal) reveal.style.display = "none";

    const type = s.dataset.problemType;
    if (type === "drag-sort") {
      const parts = s.id.split("_");
      const idx = parts[1];
      if (s.dataset.problemSubtype === "drag-order") {
        resetDragOrder(idx);
        shuffleOrderRows(idx);
      } else {
        resetDragSort(idx);
      }
    }
  });

  // Save blank state
  saveState();
  updateProgress();

  // Play a reset click sound
  if (soundEnabled) {
    try {
      initAudio();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(200, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch (e) {}
  }
}

// ---- Interactive tap-to-graph widgets (number line / coordinate plane / grid) ----
// Progressive enhancement: hydrates the static .hw-visual-svg fallbacks into
// structured manipulatives. State persists via the hidden [data-graph-state] input,
// which rides the existing saveState()/loadState() pipeline.
var NeftGraph = (function () {
  var SVGNS = "http://www.w3.org/2000/svg";
  function el(name, attrs) {
    var e = document.createElementNS(SVGNS, name);
    if (attrs) { for (var k in attrs) e.setAttribute(k, attrs[k]); }
    return e;
  }
  function bi(en, es) {
    return '<span class="lang-en">' + en + '</span><span class="lang-es" lang="es">' + es + '</span>';
  }
  function readState(frame) {
    var inp = frame.querySelector("[data-graph-state]");
    if (!inp || !inp.value) return null;
    try { return JSON.parse(inp.value); } catch (e) { return null; }
  }
  function writeState(frame, state) {
    var inp = frame.querySelector("[data-graph-state]");
    if (inp) inp.value = state ? JSON.stringify(state) : "";
    if (typeof saveState === "function") saveState();
  }
  function setReadout(frame, html) {
    var r = frame.querySelector("[data-graph-readout]");
    if (r) r.innerHTML = html || "";
  }
  function makeBtn(html, onClick) {
    var b = document.createElement("button");
    b.type = "button";
    b.innerHTML = html;
    b.addEventListener("click", onClick);
    return b;
  }

  function graphNumberInput(container, label, value) {
    var wrap = document.createElement("label");
    wrap.innerHTML = label + " ";
    var input = document.createElement("input");
    input.type = "number"; input.step = "any"; input.value = value;
    input.style.width = "6em"; input.style.minHeight = "44px";
    wrap.appendChild(input); container.appendChild(wrap);
    return input;
  }
  // en and es are separate so the label is read in one language; setLanguageMode swaps it.
  function graphHit(node, en, es, action) {
    node.setAttribute("role", "button"); node.setAttribute("tabindex", "0");
    node.dataset.ariaEn = en; node.dataset.ariaEs = es;
    node.setAttribute("aria-label", document.documentElement.lang === "es" ? es : en);
    node.addEventListener("click", action);
    node.addEventListener("keydown", function(e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); action(); }
    });
  }

  // ----- Number line: tap a tick to set the boundary, toggle open/closed, shade a ray -----
  function initNumberLine(frame) {
    var MIN = -5, MAX = 5, x0 = 24, x1 = 320, y = 46;
    var stepX = (x1 - x0) / (MAX - MIN);
    var state = readState(frame) || { v: null, closed: true, dir: null };
    var oldSvg = frame.querySelector(".hw-visual-svg");
    var svg = el("svg", { viewBox: "0 0 344 96", "class": "hw-visual-svg", role: "group", "aria-label": "Interactive number line" });
    var tickLayer = el("g"), rayLayer = el("g"), pointLayer = el("g");
    svg.appendChild(tickLayer);
    svg.appendChild(el("line", { x1: 14, y1: y, x2: 330, y2: y, stroke: "var(--fm-primary)", "stroke-width": 2 }));
    svg.appendChild(el("polygon", { points: "330," + y + " 320," + (y - 5) + " 320," + (y + 5), fill: "var(--fm-primary)" }));
    svg.appendChild(el("polygon", { points: "14," + y + " 24," + (y - 5) + " 24," + (y + 5), fill: "var(--fm-primary)" }));
    function xFor(v) { return x0 + (v - MIN) * stepX; }
    function drawTicks() {
      tickLayer.replaceChildren();
      var tickStep = Math.max(1, Math.ceil(MAX / 5));
      for (var v = MIN; v <= MAX; v += tickStep) {
        var x = xFor(v);
        tickLayer.appendChild(el("line", { x1:x, y1:y-6, x2:x, y2:y+6, stroke:"var(--fm-primary)" }));
        var lbl = el("text", { x:x, y:y+22, "text-anchor":"middle", "class":"ng-tick-lbl" });
        lbl.textContent = String(v); tickLayer.appendChild(lbl);
        (function(val, cx) {
          var hit = el("rect", { x:cx-stepX*tickStep/2, y:6, width:stepX*tickStep, height:60, "class":"ng-hit" });
          graphHit(hit, "Plot " + val, "Marcar " + val, function() { state.v=val; render(); });
          tickLayer.appendChild(hit);
        })(v,x);
      }
    }
    svg.appendChild(rayLayer);
    svg.appendChild(pointLayer);
    oldSvg.parentNode.replaceChild(svg, oldSvg);

    var controls = frame.querySelector("[data-graph-controls]");
    controls.innerHTML = "";
    var boundary = graphNumberInput(controls, bi("Boundary", "Límite"), state.v ?? "");
    boundary.addEventListener("change", function() {
      if (boundary.value === "") { state.v = null; render(); return; }
      var value = Number(boundary.value);
      if (Number.isFinite(value)) { state.v = value; render(); }
    });
    var bCircle = makeBtn("", function () { state.closed = !state.closed; render(); });
    var bLeft = makeBtn(bi('<span aria-hidden="true">◀</span> Shade left', '<span aria-hidden="true">◀</span> Sombrear izq.'), function () { state.dir = state.dir === "left" ? null : "left"; render(); });
    var bRight = makeBtn(bi('Shade right <span aria-hidden="true">▶</span>', 'Sombrear der. <span aria-hidden="true">▶</span>'), function () { state.dir = state.dir === "right" ? null : "right"; render(); });
    controls.appendChild(bCircle); controls.appendChild(bLeft); controls.appendChild(bRight);

    function render() {
      MAX = Math.max(5, Math.ceil(Math.abs(state.v || 0) / 5) * 5);
      MIN = -MAX; stepX = (x1-x0)/(MAX-MIN);
      boundary.value = state.v ?? "";
      drawTicks();
      while (rayLayer.firstChild) rayLayer.removeChild(rayLayer.firstChild);
      while (pointLayer.firstChild) pointLayer.removeChild(pointLayer.firstChild);
      bCircle.innerHTML = state.closed ? bi("● Closed", "● Cerrado") : bi("○ Open", "○ Abierto");
      bLeft.setAttribute("aria-pressed", state.dir === "left" ? "true" : "false");
      bRight.setAttribute("aria-pressed", state.dir === "right" ? "true" : "false");
      if (state.v != null) {
        var px = xFor(state.v);
        if (state.dir === "left") rayLayer.appendChild(el("line", { x1: 14, y1: y, x2: px, y2: y, "class": "ng-ray" }));
        if (state.dir === "right") rayLayer.appendChild(el("line", { x1: px, y1: y, x2: 330, y2: y, "class": "ng-ray" }));
        var pt = el("circle", { cx: px, cy: y, r: 7, "class": "ng-point" + (state.closed ? "" : " is-open") });
        pt.addEventListener("click", function () { state.closed = !state.closed; render(); });
        pointLayer.appendChild(pt);
      }
      if (state.v == null) {
        setReadout(frame, "");
      } else if (!state.dir) {
        setReadout(frame, bi("Point at " + state.v, "Punto en " + state.v));
      } else {
        var op = state.dir === "right" ? (state.closed ? "≥" : ">") : (state.closed ? "≤" : "<");
        setReadout(frame, bi("Your graph: x " + op + " " + state.v, "Tu gráfica: x " + op + " " + state.v));
      }
      writeState(frame, (state.v == null && state.dir == null) ? null : state);
    }
    frame.querySelector("[data-graph-reset]").addEventListener("click", function () {
      state = { v: null, closed: true, dir: null }; render();
    });
    render();
  }

  // ----- Coordinate plane: tap a lattice point to plot/remove an ordered pair -----
  function initCoordinatePlane(frame) {
    var MIN = -5, MAX = 5, O = 120, STEP = 20; // origin at (120,120); 5*20=100 -> 20..220
    var state = readState(frame) || { pts: [] };
    var oldSvg = frame.querySelector(".hw-visual-svg");
    var svg = el("svg", { viewBox: "0 0 240 240", "class": "hw-visual-svg", role: "group", "aria-label": "Interactive coordinate plane" });
    function sx(x) { return O + x * STEP; }
    function sy(yv) { return O - yv * STEP; }
    for (var i = MIN; i <= MAX; i++) {
      svg.appendChild(el("line", { x1: sx(i), y1: sy(MAX), x2: sx(i), y2: sy(MIN), stroke: "var(--fm-m-whole)", "stroke-width": 1 }));
      svg.appendChild(el("line", { x1: sx(MIN), y1: sy(i), x2: sx(MAX), y2: sy(i), stroke: "var(--fm-m-whole)", "stroke-width": 1 }));
    }
    svg.appendChild(el("line", { x1: O, y1: sy(MAX) - 6, x2: O, y2: sy(MIN) + 6, stroke: "var(--fm-primary)", "stroke-width": 2 }));
    svg.appendChild(el("line", { x1: sx(MIN) - 6, y1: O, x2: sx(MAX) + 6, y2: O, stroke: "var(--fm-primary)", "stroke-width": 2 }));
    var xlbl = el("text", { x: sx(MAX) + 2, y: O + 14, "class": "ng-axis-lbl" }); xlbl.textContent = "x"; svg.appendChild(xlbl);
    var ylbl = el("text", { x: O + 4, y: sy(MAX) + 2, "class": "ng-axis-lbl" }); ylbl.textContent = "y"; svg.appendChild(ylbl);
    var plotLayer = el("g"), hitLayer = el("g");
    svg.appendChild(hitLayer);
    svg.appendChild(plotLayer);
    oldSvg.parentNode.replaceChild(svg, oldSvg);

    var controls = frame.querySelector("[data-graph-controls]");
    var xInput = graphNumberInput(controls, "x", 0);
    var yInput = graphNumberInput(controls, "y", 0);
    controls.appendChild(makeBtn(bi("Plot / remove point", "Marcar / quitar punto"), function() {
      if (xInput.value === "" || yInput.value === "") return;
      var x = Number(xInput.value), y = Number(yInput.value);
      if (Number.isFinite(x) && Number.isFinite(y)) toggle(x,y);
    }));
    function drawGrid() {
      MAX = Math.max(5, ...state.pts.flat().map(function(v) { return Math.ceil(Math.abs(v)/5)*5; }));
      MIN = -MAX; STEP = 100/MAX;
      // Remove the old fixed grid and labels, keeping the plot and hit layers.
      Array.from(svg.children).forEach(function(child) {
        if (child !== plotLayer && child !== hitLayer) child.remove();
      });
      hitLayer.replaceChildren();
      var tickStep = Math.max(1, Math.ceil(MAX/5));
      for (var i=MIN; i<=MAX; i+=tickStep) {
        var shade = i === 0 ? "var(--fm-primary)" : "var(--fm-m-whole-tint)";
        svg.insertBefore(el("line", {x1:sx(i),y1:sy(MAX),x2:sx(i),y2:sy(MIN),stroke:shade}), hitLayer);
        svg.insertBefore(el("line", {x1:sx(MIN),y1:sy(i),x2:sx(MAX),y2:sy(i),stroke:shade}), hitLayer);
        // x numbers just below the x-axis, y numbers just left of the y-axis; the origin's 0 once, below-left.
        var label = el("text", {x:i ? sx(i) : O-4, y:O+14, "class":"ng-tick-lbl", "text-anchor":i ? "middle" : "end"});
        label.textContent = i; svg.insertBefore(label,hitLayer);
        if (i) {
          var yLabel = el("text", {x:O-4,y:sy(i)+4,"class":"ng-tick-lbl","text-anchor":"end"});
          yLabel.textContent=i; svg.insertBefore(yLabel,hitLayer);
        }
        for (var j=MIN; j<=MAX; j+=tickStep) {
          (function(x,y) {
            var hit = el("circle", {cx:sx(x),cy:sy(y),r:8,"class":"ng-hit"});
            graphHit(hit,"Plot ("+x+", "+y+")","Marcar ("+x+", "+y+")",function(){toggle(x,y);});
            hitLayer.appendChild(hit);
          })(i,j);
        }
      }
    }
    function toggle(x, y) {
      var idx = -1;
      for (var i = 0; i < state.pts.length; i++) { if (state.pts[i][0] === x && state.pts[i][1] === y) { idx = i; break; } }
      if (idx >= 0) state.pts.splice(idx, 1); else state.pts.push([x, y]);
      render();
    }
    function render() {
      drawGrid();
      while (plotLayer.firstChild) plotLayer.removeChild(plotLayer.firstChild);
      var parts = [];
      for (var i = 0; i < state.pts.length; i++) {
        var p = state.pts[i];
        plotLayer.appendChild(el("circle", { cx: sx(p[0]), cy: sy(p[1]), r: 4.5, "class": "ng-plot" }));
        var t = el("text", { x: sx(p[0]) + 6, y: sy(p[1]) - 5, "class": "ng-plot-lbl" });
        t.textContent = "(" + p[0] + ", " + p[1] + ")";
        plotLayer.appendChild(t);
        parts.push("(" + p[0] + ", " + p[1] + ")");
      }
      if (!parts.length) setReadout(frame, "");
      else setReadout(frame, bi("Points: " + parts.join("  "), "Puntos: " + parts.join("  ")));
      writeState(frame, state.pts.length ? state : null);
    }
    frame.querySelector("[data-graph-reset]").addEventListener("click", function () { state = { pts: [] }; render(); });
    render();
  }

  // ----- Grid: tap cells to shade a model / count square units -----
  function initGrid(frame) {
    var COLS = 12, ROWS = 6, CELL = 24, PAD = 6;
    var W = COLS * CELL + PAD * 2, H = ROWS * CELL + PAD * 2;
    var state = readState(frame) || { cells: [] };
    var on = {}; for (var i = 0; i < state.cells.length; i++) on[state.cells[i]] = true;
    var oldSvg = frame.querySelector(".hw-visual-svg");
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, "class": "hw-visual-svg", role: "group", "aria-label": "Interactive grid" });
    svg.appendChild(el("rect", { x: PAD, y: PAD, width: COLS * CELL, height: ROWS * CELL, fill: "var(--fm-raised)", stroke: "var(--fm-primary)", "stroke-width": 1.5 }));
    var cellLayer = el("g");
    svg.appendChild(cellLayer);
    for (var c = 0; c <= COLS; c++) svg.appendChild(el("line", { x1: PAD + c * CELL, y1: PAD, x2: PAD + c * CELL, y2: PAD + ROWS * CELL, stroke: "var(--fm-m-whole)", "stroke-width": 1 }));
    for (var r = 0; r <= ROWS; r++) svg.appendChild(el("line", { x1: PAD, y1: PAD + r * CELL, x2: PAD + COLS * CELL, y2: PAD + r * CELL, stroke: "var(--fm-m-whole)", "stroke-width": 1 }));
    for (var rr = 0; rr < ROWS; rr++) {
      for (var cc = 0; cc < COLS; cc++) {
        (function (row, col) {
          var key = row + "," + col;
          var rect = el("rect", { x: PAD + col * CELL, y: PAD + row * CELL, width: CELL, height: CELL, "class": "ng-cell" + (on[key] ? " is-on" : "") });
          graphHit(rect, "Square " + (row+1) + ", " + (col+1), "Cuadro " + (row+1) + ", " + (col+1), function () {
            if (on[key]) { delete on[key]; rect.setAttribute("class", "ng-cell"); }
            else { on[key] = true; rect.setAttribute("class", "ng-cell is-on"); }
            commit();
          });
          cellLayer.appendChild(rect);
        })(rr, cc);
      }
    }
    oldSvg.parentNode.replaceChild(svg, oldSvg);
    function commit() {
      var keys = Object.keys(on);
      if (!keys.length) setReadout(frame, "");
      else setReadout(frame, bi("Shaded: " + keys.length + " square units", "Sombreado: " + keys.length + " unidades cuadradas"));
      writeState(frame, keys.length ? { cells: keys } : null);
    }
    frame.querySelector("[data-graph-reset]").addEventListener("click", function () {
      on = {};
      var rects = cellLayer.querySelectorAll(".ng-cell");
      for (var i = 0; i < rects.length; i++) rects[i].setAttribute("class", "ng-cell");
      commit();
    });
    commit();
  }

  function initAll() {
    var frames = document.querySelectorAll(".hw-visual-frame.hw-interactive");
    for (var i = 0; i < frames.length; i++) {
      var f = frames[i];
      if (f.getAttribute("data-ng-ready")) continue;
      f.setAttribute("data-ng-ready", "1");
      var type = f.getAttribute("data-interactive");
      try {
        if (type === "number-line") initNumberLine(f);
        else if (type === "coordinate-plane") initCoordinatePlane(f);
        else if (type === "grid") initGrid(f);
      } catch (e) { /* fail safe: keep static fallback */ }
    }
  }
  return { initAll: initAll };
})();

// ── Family Practice: Single-Problem Pagination & Sets ──
function fpGetCoreProblems() {
  const panel = document.getElementById("hw_panel_check") || document.querySelector('[data-tab-panel="check"]');
  if (!panel) return [];
  return Array.from(panel.querySelectorAll(".problem-section")).filter((p) => !p.closest(".more-practice-wrap") && !p.closest(".more-practice"));
}

function fpGetAllActiveProblems() {
  const panel = document.getElementById("hw_panel_check") || document.querySelector('[data-tab-panel="check"]');
  if (!panel) return [];
  return Array.from(panel.querySelectorAll(".problem-section")).filter((p) => {
    const parent = p.closest(".more-practice-wrap") || p.closest(".more-practice");
    return !p.hidden && (!parent || !parent.hidden);
  });
}

function fpRenderPips(currentIdx) {
  const track = document.getElementById("fp_pips_track");
  if (!track) return;
  const problems = fpGetAllActiveProblems();
  track.innerHTML = "";
  problems.forEach((p, idx) => {
    const pip = document.createElement("button");
    pip.type = "button";
    pip.className = "fp-pip" + (idx === currentIdx ? " is-current" : "");
    if (p.classList.contains("correct") || p.classList.contains("reviewed")) {
      pip.classList.add("is-correct");
    } else if (p.classList.contains("incorrect")) {
      pip.classList.add("is-incorrect");
    }
    pip.setAttribute("aria-label", "Go to problem " + (idx + 1));
    pip.addEventListener("click", function () { fpShowProblem(idx, true); });
    track.appendChild(pip);
  });
}

function fpUpdatePipsState() {
  const problems = fpGetAllActiveProblems();
  const activeIdx = problems.findIndex((p) => p.classList.contains("is-active-problem"));
  fpRenderPips(activeIdx >= 0 ? activeIdx : 0);
}

// Explicit learner navigation moves keyboard focus with the visible card.
function fpFocusProblem(problem) {
  const stem = problem?.querySelector(".problem-stem") || problem;
  if (!stem) return;
  stem.setAttribute("tabindex", "-1");
  stem.focus({ preventScroll: true });
}

function fpShowProblem(targetIdx, moveFocus = false) {
  const problems = fpGetAllActiveProblems();
  if (!problems.length) return;
  const clampedIdx = Math.max(0, Math.min(targetIdx, problems.length - 1));
  problems.forEach((p, idx) => {
    if (idx === clampedIdx) {
      p.classList.add("is-active-problem");
    } else {
      p.classList.remove("is-active-problem");
    }
  });

  const currEl = document.getElementById("fp_curr_prob_num");
  if (currEl) currEl.textContent = clampedIdx + 1;
  const totalEl = document.getElementById("fp_total_prob_num");
  if (totalEl) totalEl.textContent = problems.length;

  const activeProb = problems[clampedIdx];
  // A problem in the closed "More practice" box is off screen until the box opens. Units 1 and 10 are held.
  const box = activeProb?.closest("details.more-practice");
  if (box && !(typeof hwUnitHeld === "function" && hwUnitHeld())) box.open = true;
  const setId = activeProb ? (activeProb.dataset.setId || "confidence") : "confidence";
  document.querySelectorAll(".fp-set-chip").forEach((chip) => {
    if (chip.dataset.set === setId) chip.classList.add("is-active");
    else chip.classList.remove("is-active");
  });

  fpRenderPips(clampedIdx);
  if (activeProb && typeof activeProb.scrollIntoView === "function") {
    activeProb.scrollIntoView({ behavior: "smooth", block: "nearest" });
    if (moveFocus) fpFocusProblem(activeProb);
  }
}

function fpNextProblem(currIdx) {
  const problems = fpGetAllActiveProblems();
  const nextIdx = (typeof currIdx === "number" ? currIdx : 0) + 1;
  if (nextIdx < problems.length) {
    fpShowProblem(nextIdx, true);
  } else {
    if (typeof switchHomeworkTab === "function") {
      switchHomeworkTab("done");
    }
  }
}

function fpPrevProblem(currIdx) {
  const prevIdx = (typeof currIdx === "number" ? currIdx : 1) - 1;
  if (prevIdx >= 0) {
    fpShowProblem(prevIdx, true);
  }
}

function fpNextCurrent() {
  const problems = fpGetAllActiveProblems();
  const activeIdx = problems.findIndex((p) => p.classList.contains("is-active-problem"));
  fpNextProblem(activeIdx >= 0 ? activeIdx : 0);
}

function fpPrevCurrent() {
  const problems = fpGetAllActiveProblems();
  const activeIdx = problems.findIndex((p) => p.classList.contains("is-active-problem"));
  fpPrevProblem(activeIdx >= 0 ? activeIdx : 0);
}

function fpSwitchSet(setName) {
  const problems = fpGetAllActiveProblems();
  const firstInSet = problems.findIndex((p) => p.dataset.setId === setName);
  if (firstInSet !== -1) {
    fpShowProblem(firstInSet, true);
  }
}

function fpPracticeMore() {
  const moreSection = document.querySelector(".more-practice-wrap") || document.querySelector(".more-practice");
  if (moreSection) {
    moreSection.removeAttribute("hidden");
    moreSection.style.display = "block";
  }
  if (typeof switchHomeworkTab === "function") {
    switchHomeworkTab("check");
  }
  const problems = fpGetAllActiveProblems();
  const firstMore = problems.findIndex((p) => p.dataset.setId === "more");
  if (firstMore !== -1) {
    fpShowProblem(firstMore);
  } else if (problems.length > 0) {
    fpShowProblem(problems.length - 1);
  }
}

function fpInitSingleProblemView() {
  const panel = document.getElementById("hw_panel_check") || document.querySelector('[data-tab-panel="check"]');
  if (!panel) return;
  panel.classList.add("fp-paginated-view");

  const problems = fpGetAllActiveProblems();
  if (!problems.length) return;

  if (!problems.some((p) => p.classList.contains("is-active-problem"))) {
    problems[0].classList.add("is-active-problem");
  }

  const activeIdx = problems.findIndex((p) => p.classList.contains("is-active-problem"));
  const clampedIdx = activeIdx >= 0 ? activeIdx : 0;

  const currEl = document.getElementById("fp_curr_prob_num");
  if (currEl) currEl.textContent = clampedIdx + 1;
  const totalEl = document.getElementById("fp_total_prob_num");
  if (totalEl) totalEl.textContent = problems.length;

  fpRenderPips(clampedIdx);
}

window.fpShowProblem = fpShowProblem;
window.fpNextProblem = fpNextProblem;
window.fpPrevProblem = fpPrevProblem;
window.fpNextCurrent = fpNextCurrent;
window.fpPrevCurrent = fpPrevCurrent;
window.fpSwitchSet = fpSwitchSet;
window.fpPracticeMore = fpPracticeMore;
window.fpInitSingleProblemView = fpInitSingleProblemView;
window.fpUpdatePipsState = fpUpdatePipsState;

// Initial configuration
function initializeHomeworkState() {
  const hadSavedState = !!localStorage.getItem(STORAGE_KEY);
  loadState();
  hwRestoreInstructionalFeedback();
  if (!hadSavedState) {
    document.querySelectorAll(".drag-order-workspace").forEach((workspace) => {
      const probIdx = workspace.id.replace("dragorder_", "");
      shuffleOrderRows(probIdx);
    });
  }
  updateProgress();
  NeftGraph.initAll();
  fpInitSingleProblemView();

  document.addEventListener("dragend", function() {
    document.querySelectorAll(".drag-card.dragging, .drag-order-row.dragging")
      .forEach((el) => el.classList.remove("dragging"));
    clearDragOver();
  });

  document.querySelectorAll(".drag-card").forEach((card) => {
    card.addEventListener("dragend", () => card.classList.remove("dragging"));
  });

  // Tap-to-move fallback for touch devices
  let selectedDragCard = null;
  document.querySelectorAll(".drag-card").forEach((card) => {
    card.addEventListener("click", function(e) {
      if (e.target.tagName === "SELECT" || e.target.tagName === "OPTION") return;
      e.stopPropagation();
      if (selectedDragCard === this) {
        this.style.borderColor = "var(--line)";
        selectedDragCard = null;
      } else {
        if (selectedDragCard) selectedDragCard.style.borderColor = "var(--line)";
        selectedDragCard = this;
        this.style.borderColor = "var(--teal)";
      }
    });
  });

  document.querySelectorAll(".drag-column, .drag-source-pile, .drag-column-slots").forEach((zone) => {
    zone.addEventListener("click", function(e) {
      if (!selectedDragCard) return;
      if (e.target.closest('.drag-card')) return;
      const probIdx = selectedDragCard.id.split("_")[1];
      if (this.closest('.drag-sort-workspace') !== selectedDragCard.closest('.drag-sort-workspace')) return;
      e.stopPropagation();

      let targetContainer = null;
      let categoryId = "";
      if (this.classList.contains("drag-column")) {
        categoryId = this.dataset.categoryId || "";
        targetContainer = this.querySelector(".drag-column-slots");
      } else if (this.classList.contains("drag-column-slots")) {
        categoryId = this.id.split("_").slice(2).join("_");
        targetContainer = this;
      } else if (this.classList.contains("drag-source-pile")) {
        targetContainer = this;
      }

      if (targetContainer) {
        targetContainer.appendChild(selectedDragCard);
        const select = selectedDragCard.querySelector(".mobile-cat-select");
        if (select) select.value = categoryId;
        selectedDragCard.style.borderColor = "var(--line)";
        selectedDragCard = null;
        saveState();
        updateProgress();
      }
    });
  });

  document.querySelectorAll(".drag-order-list").forEach((list) => {
    const probIdx = list.id.replace("orderlist_", "");
    list.addEventListener("dragover", allowDrop);
    list.addEventListener("drop", (ev) => handleOrderDrop(ev, probIdx));
    list.querySelectorAll(".drag-order-row").forEach((row) => {
      row.addEventListener("dragend", () => row.classList.remove("dragging"));
    });
  });
}
// Restore before images and optional resources finish loading.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeHomeworkState, { once: true });
} else {
  initializeHomeworkState();
}
</script>
<script type="module" src="/assets/homework-lesson-models.js"></script>
<script type="module" src="/curriculum/family-connections/shared/family-shell.js"></script>
${v4Tags({ id: lessonId, unit: unitNum, title, titleEs: V4_TITLES_ES[lessonId] || title, vocabUrl: vocabDataUrl })}${popTag(unitNum)}${sparkTag(unitNum)}
${labTag()}${tryFirstTag(lessonId)}
${familyTableTag(lessonId)}<!-- nsr-injected:begin (multi-day save/resume — tools/inject-save-resume.js) -->
  <script src="/shared/save-resume/save-resume-engine.js?v=20260714-v2" defer></script>
  <!-- nsr-injected:end -->
    <!-- canvas-bridge-injected:begin (Canvas grade bridge — tools/inject-canvas-bridge.js) -->
  <script src="/assets/canvas-bridge.js" defer></script>
  <!-- canvas-bridge-injected:end -->
<!-- mwb-injected:begin (lesson-matched tools only — family homework opt-out) -->
  <!-- The family page embeds only the manipulative selected for this lesson. -->
  <!-- mwb-injected:end -->
</body>
</html>
`;
  return page.replace(
    "window.__HW_VOCAB_HOLD__ = {};",
    () =>
      `window.__HW_VOCAB_HOLD__ = ${jsonForScript(vocabHolds(page, vocabGlossary?.entries ?? []))};`,
  );
}

// Split an inline-bilingual label ("🔵 English / Español") into language spans so
// the existing language-mode toggle (body.lang-mode-es hides .lang-en, etc.) can
// show only the chosen language. A leading icon/symbol cluster is kept outside the
// spans so it stays visible in every mode. Text without a " / " separator is left
// untouched (nothing to split — e.g. content that has no Spanish counterpart).
function wrapBilingualLabel(raw) {
  if (!raw || !raw.includes(" / ")) return raw;
  const text = raw.trim();
  const iconMatch = text.match(/^([^\p{L}\p{N}]*)(.*)$/u);
  const icon = iconMatch[1] || "";
  const rest = iconMatch[2];
  const sep = rest.indexOf(" / ");
  if (sep === -1) return raw;
  const en = rest.slice(0, sep).trim();
  const es = rest.slice(sep + 3).trim();
  if (!en || !es) return raw;
  const iconHtml = icon ? `${icon.trim()} ` : "";
  return `${iconHtml}<span class="lang-en">${en}</span><span class="lang-es" lang="es">${es}</span>`;
}

// Build-time pass over the assembled homework HTML. Each rule targets a stable
// class/handler so only known UI labels (never per-lesson math text) are rewritten.
function localizeBilingualLabels(html) {
  const rules = [
    /* Section headings. This used to require the WHOLE heading to be plain text
       (`>([^<]*)</h2>`), so any heading carrying a nested control kept both
       languages forever — the Big Idea heading has a Listen button injected
       into it, and read "🎯 The big idea / La idea principal" on a page the
       family had set to English. Match the leading text run instead, and stop
       at the first tag. */
    /(<h[23] class="section-title">)([^<]*?)(?=<)/g,
    /(<h[23] class="section-title">)([^<]*)(<\/h[23]>)/g,
    // Guided-step badges, vocab flip prompt.
    /(<span class="step-badge">)([^<]*)(<\/span>)/g,
    /(<div class="flip-prompt">)([^<]*)(<\/div>)/g,
    // Bilingual action buttons, keyed on stable class or handler.
    /(<button[^>]*class="[^"]*print-all-btn[^"]*"[^>]*>)([^<]*)(<\/button>)/g,
    /(<button[^>]*class="[^"]*btn-check-one[^"]*"[^>]*>)([^<]*)(<\/button>)/g,
    /(<button[^>]*class="[^"]*hw-game-restart[^"]*"[^>]*>)([^<]*)(<\/button>)/g,
    /(<button[^>]*class="[^"]*help-pop-btn[^"]*"[^>]*>)([^<]*)(<\/button>)/g,
    /(<button[^>]*onclick="checkWorksheet\(\)"[^>]*>)([^<]*)(<\/button>)/g,
    /* Badges and eyebrow labels. These carried a hardcoded "ENGLISH / ESPAÑOL"
       string, so they printed BOTH languages even with a language chosen —
       "🧮 VIRTUAL MANIPULATIVE STUDIO / ESTUDIO DIGITAL" over a page otherwise
       entirely in English, which is most of what made the chrome feel noisy. */
    /(<span class="spotlight-badge">)([^<]*)(<\/span>)/g,
    /(<span class="workbench-badge">)([^<]*)(<\/span>)/g,
    /(<div class="math-talk-badge">)([^<]*)(<\/div>)/g,
    /(<span class="fam-game-badge">)([^<]*)(<\/span>)/g,
    /(<span class="help-frame-tag">)([^<]*)(<\/span>)/g,
    /(<span class="practice-tier-label">)([^<]*)(<\/span>)/g,
    /(<div class="powerup-badge-star"[^>]*>)([^<]*)(<\/div>)/g,
    /(<div class="hw-game-score"[^>]*>)([^<]*)(<\/div>)/g,
  ];
  let out = html;
  for (const re of rules) {
    out = out.replace(
      re,
      // The heading rule ends in a LOOKAHEAD, so it has only two capture
      // groups — and String.replace then passes the match OFFSET as the third
      // argument. Appending it printed the offset into the page: the Play
      // stop's heading rendered as "Play together 386225". Only treat the
      // third argument as a captured closing tag when it is one.
      (_m, open, inner, close) =>
        `${open}${wrapBilingualLabel(inner)}${typeof close === "string" ? close : ""}`,
    );
  }
  return out;
}

/**
 * The template's explanatory HTML comments are for whoever edits the generator; shipped, they are bytes in a first
 * view that sits at its budget (data/family-performance-budget.json). Sentinel comments (injected layers, glyph and
 * design-head markers) are what other tools look for, so they stay.
 */
function stripAuthorComments(html) {
  return html.replace(/<!--[\s\S]*?-->/g, (c) =>
    /injected|glyph|fm-design|:begin|:end|\[if /i.test(c) ? c : "",
  );
}

/**
 * The language switch keeps the served aria-label as the English name, so a second copy in data-aria-en is only bytes
 * in that same first view. Units 1 and 10 are held and keep their markup.
 */
function stripRepeatedNames(html, lessonId) {
  if (/^(1|10)-/.test(lessonId)) return html;
  return html.replace(/(\saria-label="([^"]*)") data-aria-en="\2"/g, "$1");
}

function main() {
  const lessons = lessonConfigs().filter(({ id }) => !ONLY || ONLY.includes(id));
  if (ONLY && lessons.length !== ONLY.length) {
    throw new Error(
      `--only named ${ONLY.length} lessons but ${lessons.length} generate a homework page`,
    );
  }
  let count = 0;

  const staleHomework = [];
  const sharedFiles = {};
  for (const { id, config } of lessons) {
    const vocab = withPlainDefinitions(config.vocabulary || [], id);
    const vocabItems = vocabQuizItems(vocab, resolveVocabImage, vocabImageAlt);
    let vocabDataUrl = "";
    if (Array.isArray(vocabItems) && vocabItems.length >= 2) {
      const json = `${JSON.stringify(vocabItems).replace(/</g, "\\u003c")}\n`;
      const stamp = createHash("sha256").update(json).digest("hex").slice(0, 10);
      const asset = `homework-vocab-${id}-${stamp}.json`;
      sharedFiles[asset] = json;
      vocabDataUrl = `/assets/homework/${asset}`;
    }
    let vocabPanelUrl = "";
    const vocabPanelHtml = renderWordsToKnow(vocab, resolveVocabImage, vocabImageAlt, vocabDataUrl);
    if (vocabPanelHtml) {
      const processedPanel = a11yMarkup(localizeBilingualLabels(vocabPanelHtml))
        .replace(/[ \t]+$/gm, "")
        .trimEnd();
      const panelMarkup = `${processedPanel}\n`;
      const asset = `homework-words-${id}-${createHash("sha256").update(panelMarkup).digest("hex").slice(0, 10)}.html`;
      sharedFiles[asset] = panelMarkup;
      vocabPanelUrl = `/assets/homework/${asset}`;
    }
    const homeworkHtml = stripRepeatedNames(
      stripAuthorComments(
        a11yMarkup(localizeBilingualLabels(generateHtml(id, config, vocabDataUrl, vocabPanelUrl))),
      ),
      id,
    );
    const lessonPath = join(lessonsDir, id, "homework.html");
    const split = externalizeSharedCode(
      `${homeworkHtml.replace(/[ \t]+$/gm, "").trimEnd()}\n`,
      sharedVocabEntries(),
    );
    Object.assign(sharedFiles, split.files);
    Object.assign(
      sharedFiles,
      radarAssets(id)?.files,
      v4Files(),
      popFiles(),
      sparkFiles(),
      labFiles(),
      tryFirstFiles(id),
    );
    const normalizedHtml = split.html;
    // --check: report drift, write nothing. This page does NOT run in
    // `npm run build`, so it rots whenever a config field it renders is added
    // later — which is exactly how 18 pages ended up missing the vocabulary
    // `visual` hints two enrichment waves had already authored.
    if (CHECK) {
      if (!isGeneratedFresh(lessonPath, normalizedHtml))
        staleHomework.push(`lessons/${id}/homework.html`);
      continue;
    }
    // writeGenerated, NOT writeFileSync: this generator rebuilds the page from
    // the config alone, so a raw write drops every sentinel layer injected into
    // it afterwards. Each homework.html carries five (mobile-access, nsr, mwb,
    // enthead, canvas-bridge), and losing them is invisible here — the page
    // still renders — but `npm run validate:injection` fails with "N page(s)
    // lost a layer" and the Canvas/mobile/save-resume wiring is gone in class.
    writeGenerated(lessonPath, normalizedHtml);
    count++;
  }

  // Background knowledge: one bundle for every lesson, fetched when a family opens the sheet.
  const bg = backgroundBundle();
  sharedFiles[bg.name] = bg.content;
  if (CHECK) staleHomework.push(...staleSharedFiles(root, sharedFiles));
  else writeSharedFiles(root, sharedFiles, { prune: !ONLY });
  if (CHECK) {
    if (staleHomework.length) {
      console.error(
        `${staleHomework.length} homework page(s) are STALE — the committed HTML no longer matches its config.json:\n  ${staleHomework
          .slice(0, 20)
          .join("\n  ")}\n\nFix: node scripts/generate-homework-html.mjs`,
      );
      process.exit(1);
    }
    console.log(`Homework pages up to date (${lessons.length} lessons).`);
    return;
  }
  console.log(
    `Successfully generated ${count} interactive homework HTML files (${Object.keys(sharedFiles).length} shared files in assets/homework/).`,
  );
}

main();
