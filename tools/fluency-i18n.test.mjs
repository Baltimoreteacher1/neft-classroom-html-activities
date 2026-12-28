// Spanish coverage: every learner-facing string the Fluency Lab passes through t(), plus the trail data it
// shows (stop names, ideas, focus lines, tips, stickers, ranks), has a Spanish entry with the same placeholders.
import { readdirSync, readFileSync } from "node:fs";

Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: { getItem: () => null, setItem() {}, removeItem() {} },
});
Object.defineProperty(globalThis, "window", { configurable: true, value: globalThis });
const dir = new URL("../math/fluency-lab/", import.meta.url);
const { ES: ES_BASE } = await import("../math/fluency-lab/i18n-es.js");
const { ES_MODELS } = await import("../math/fluency-lab/i18n-es-models.js");
const { ES_WORLDS } = await import("../math/fluency-lab/i18n-es-worlds.js");
const { ES_LAB4_ANIMATIONS } = await import("../math/fluency-lab/i18n-es-lab4-animations.js");
const { ES_LAB4_LESSONS } = await import("../math/fluency-lab/i18n-es-lab4-lessons.js");
const { ES_STUDIO } = await import("../math/fluency-lab/i18n-es-studio.js");
const { ES_COMPETITOR, ES_SHOP_TEAMS } = await import("../math/fluency-lab/i18n-es-competitor.js");
const { ES_DUEL } = await import("../math/fluency-lab/i18n-es-duel.js");
const { PETS, PET_STAGES, QUESTS, SPELLS, ZONES } = await import(
  "../math/fluency-lab/duel-data.js"
);
const ES = {
  ...ES_STUDIO,
  ...ES_BASE,
  ...ES_MODELS,
  ...ES_WORLDS,
  ...ES_COMPETITOR,
  ...ES_SHOP_TEAMS,
  ...ES_DUEL,
  ...ES_LAB4_ANIMATIONS,
  ...ES_LAB4_LESSONS,
};
const { setLang, t } = await import("../math/fluency-lab/i18n.js");
const { TRAILS, BANDS } = await import("../math/fluency-lab/fact-trail.js");
const { STRATEGIES, TIPS } = await import("../math/fluency-lab/strategies.js");
const { RANKS, STICKERS } = await import("../math/fluency-lab/rewards.js");
const { GAMES_BY_ID_NAME } = await import("../math/fluency-lab/game-names.js");
const { SCENES } = await import("../math/fluency-lab/scenes.js");
const { PUZZLE_WORLDS, worldLevel } = await import("../math/fluency-lab/puzzle-worlds.js");
const { ITEMS } = await import("../math/fluency-lab/buddy-items.js");
const { TEAMS } = await import("../math/fluency-lab/team-relay-game.js");
const { LEVELS, FUNCTIONS } = await import("../math/fluency-lab/language-frames.js");
const { MOVE_FN, MOVE_LABELS, STAT_LABELS } = await import("../math/fluency-lab/language-card.js");

const { ALL_SKILLS } = await import("../math/fluency-lab/problem-bank.js");
const { kidLearnFor } = await import("../math/fluency-lab/kid-learn.js");

const failures = [];
const keys = new Set();
// Animation and mini-lesson copy is stored as data and translated by key at render time.
for (const key of [...Object.keys(ES_LAB4_ANIMATIONS), ...Object.keys(ES_LAB4_LESSONS)])
  keys.add(key);
// New Fluency Lab workstreams can own small subdirectories (for example interactive
// graphics). Include their learner-facing t() strings so Spanish coverage is checked
// before those modules are imported by the main app.
function sourceFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = `${folder}/${entry.name}`;
    // manipulatives/g5-8 keys its own { en, es } dictionary (strings.js); tools/manipulatives-g5-8.test.mjs
    // checks that every key it passes to t() has both.
    if (path.endsWith("manipulatives/g5-8")) return [];
    if (entry.isDirectory()) return sourceFiles(path);
    return entry.isFile() && entry.name.endsWith(".js") && !entry.name.startsWith("i18n-es")
      ? [path]
      : [];
  });
}
// Enterprise 8 modules pass a few keys to t() by name; list them so their Spanish is checked.
const { PROGRESS_I18N_KEYS } = await import("../math/fluency-lab/e8/progress-visual.js");
for (const key of PROGRESS_I18N_KEYS) keys.add(key);
// Built answers pass their nudges and part names to t() by variable.
const { RESPONSE_I18N_KEYS } = await import("../math/fluency-lab/response-check.js");
for (const key of RESPONSE_I18N_KEYS) keys.add(key);
const { WORK_CHECK_I18N_KEYS } = await import("../math/fluency-lab/work-check-ui.js");
for (const key of WORK_CHECK_I18N_KEYS) keys.add(key);
const { LD_MISTAKE_KEYS } = await import("../math/fluency-lab/long-division-model.js");
for (const key of LD_MISTAKE_KEYS) keys.add(key);
// The studio home passes its headlines and landscape state words to t() by variable.
const { ATELIER_I18N_KEYS } = await import("../math/fluency-lab/atelier/copy.js");
for (const key of ATELIER_I18N_KEYS) keys.add(key);
// Math Reality passes mission text, step names and control labels to t() by variable; list them here.
const { missionKeys } = await import("../math/fluency-lab/reality/stadium-missions.js");
const { STEP_LABELS } = await import("../math/fluency-lab/reality/engine.js");
const { CONTROL_LABELS } = await import("../math/fluency-lab/reality/controls.js");
for (const key of [...missionKeys(), ...Object.values(STEP_LABELS), ...CONTROL_LABELS])
  keys.add(key);
// MathSense passes mission text, cut names and form names to t() by variable; list them here.
const { MATHSENSE_I18N_KEYS } = await import("../math/fluency-lab/mathsense/i18n-keys.js");
for (const key of MATHSENSE_I18N_KEYS) keys.add(key);
// The young-learner "big idea" and "watch out" lines pass through t() on the Learn page.
for (const skill of ALL_SKILLS)
  if (kidLearnFor(skill, skill.grade)) {
    keys.add(skill.learn.rule);
    keys.add(skill.learn.watch);
  }
// Teacher, family and fact-fluency tools: the fact session views in moby/ and the labels, rules, hints and question
// templates they pass to t() by variable.
const { AUTO_LABELS, AUTO_RULES, HOW_LABELS } = await import(
  "../math/fluency-lab/moby/fact-automaticity.js"
);
const { HINTS_68, QUESTION_TEMPLATES_68 } = await import(
  "../math/fluency-lab/moby/fact-keys-68.js"
);
for (const key of [
  ...Object.values(AUTO_LABELS),
  ...Object.values(AUTO_RULES),
  ...Object.values(HOW_LABELS),
  ...HINTS_68,
  ...QUESTION_TEMPLATES_68,
])
  keys.add(key);
const sources = [
  new URL("moby/fact-practice.js", dir),
  new URL("moby/moby-hub.js", dir),
  ...readdirSync(dir)
    .filter((f) => f.endsWith(".js") && !f.startsWith("i18n-es"))
    .map((f) => new URL(f, dir)),
  ...sourceFiles(new URL("graphics", dir).pathname),
  ...sourceFiles(new URL("studio", dir).pathname),
  ...sourceFiles(new URL("e8", dir).pathname),
  ...sourceFiles(new URL("reality", dir).pathname),
  ...sourceFiles(new URL("atelier", dir).pathname),
  ...sourceFiles(new URL("class", dir).pathname),
  ...sourceFiles(new URL("mathsense", dir).pathname),
  ...sourceFiles(new URL("manip", dir).pathname),
  ...sourceFiles(new URL("manipulatives", dir).pathname),
];
for (const file of sources) {
  const source = readFileSync(file, "utf8");
  for (const match of source.matchAll(/\bt\(\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/g))
    keys.add((match[1] ?? match[2]).replace(/\\["']/g, (escaped) => escaped.slice(1)));
  for (const match of source.matchAll(/\bt\(\s*`((?:[^`\\]|\\.)*)`/g))
    if (!match[1].includes("${")) keys.add(match[1]);
  if (String(file).endsWith("family-page.js"))
    for (const match of source.matchAll(/(?:add|mul): "((?:[^"\\]|\\.)*)"/g)) keys.add(match[1]);
  for (const match of source.matchAll(/(?:name|blurb): "((?:[^"\\]|\\.)*)"/g))
    if (String(file).endsWith("games.js") || String(file).endsWith("skill-path.js"))
      keys.add(match[1]);
}
for (const page of ["lab.html", "class/teacher.html", "class/live.html", "class/family.html"])
  for (const match of readFileSync(new URL(page, dir), "utf8").matchAll(/data-i18n[^>]*>([^<]+)</g))
    keys.add(match[1].trim());
// MathSense's static labels; the formatter wraps long lines, so whitespace is folded before a label is a key.
for (const match of readFileSync(new URL("mathsense/index.html", dir), "utf8").matchAll(
  /data-i18n[^>]*>([^<]+)</g,
))
  keys.add(match[1].replace(/\s+/g, " ").trim());
// Hands-on Math Models' static labels, folded the same way.
for (const match of readFileSync(new URL("manipulatives/index.html", dir), "utf8").matchAll(
  /data-i18n[^>]*>([^<]+)</g,
))
  keys.add(match[1].replace(/\s+/g, " ").trim());
// The class platform passes its error lines and room states to t() by variable.
const { CLASS_I18N_KEYS } = await import("../math/fluency-lab/class-link-view.js");
for (const key of CLASS_I18N_KEYS) keys.add(key);
// A data-i18n-en attribute overrides the text as the key (context keys such as "Play ##nav").
for (const match of readFileSync(new URL("lab.html", dir), "utf8").matchAll(
  /data-i18n-en="([^"]+)"/g,
))
  keys.add(match[1]);
for (const grade of Object.values(TRAILS)) {
  keys.add(grade.focus);
  for (const stop of grade.stations) {
    keys.add(stop.name);
    keys.add(stop.idea);
  }
}
for (const band of Object.values(BANDS))
  for (const [name, value] of Object.entries(band)) {
    if (typeof value === "string" && name !== "keypad") keys.add(value);
    if (Array.isArray(value)) for (const word of value) keys.add(word);
  }
for (const strategy of Object.values(STRATEGIES)) keys.add(strategy.label);
for (const list of Object.values(TIPS))
  for (const tip of list) {
    keys.add(tip.title);
    keys.add(tip.tip);
  }
for (const rank of RANKS) keys.add(rank.name);
for (const sticker of STICKERS) {
  keys.add(sticker.name);
  keys.add(sticker.hint);
}
for (const name of Object.values(GAMES_BY_ID_NAME)) keys.add(name);
for (const match of readFileSync(new URL("puzzle-worlds.js", dir), "utf8").matchAll(
  /hint: "([^"]+)"/g,
))
  keys.add(match[1]);
for (const world of PUZZLE_WORLDS) {
  keys.add(world.name);
  keys.add(world.blurb);
  for (let grade = 0; grade <= 8; grade += 1)
    for (let round = 0; round < 5; round += 1) {
      const level = worldLevel(world.id, grade, round);
      if (level?.label) keys.add(level.label);
      for (const choice of level?.choices || []) if (Number.isNaN(Number(choice))) keys.add(choice);
      for (const unit of [level?.model?.unitA, level?.model?.unitB]) if (unit) keys.add(unit);
    }
}
for (const scene of Object.values(SCENES)) keys.add(scene.title);
// Spell Duel names are data passed to t() at render time.
for (const zone of ZONES)
  for (const name of [zone.name, ...zone.creatures.map((c) => c.name)]) keys.add(name);
for (const entry of [...SPELLS, ...PETS, ...QUESTS]) keys.add(entry.name);
for (const stage of PET_STAGES) keys.add(stage);
for (let n = 1; n <= 8; n += 1) keys.add(`Grade ${n} skills`);
keys.add("Trail stops");
// These labels/prompts are selected from data at runtime rather than passed as
// string literals directly to t(), so include them in the coverage inventory.
for (const key of [
  "count",
  "overlap",
  "connected",
  "Number Quest",
  "Array Architect",
  "Number Garden",
  "That is the same fraction. Show the same amount with a different number of equal parts.",
  // Problem-bank hints the Game Room shows with t(item.hint).
  "Multiply the sizes first. Then choose the sign.",
  "Use a number line. Watch which way you move.",
  "Grade {n} · {name}",
  "Find the two tens around {target}. Compare how far the target is from each one.",
  "Your marker is at {point}. Move it closer to {target}, then compare the distances.",
  "Your marker is at {point}. Move it to {target} to plant the seeds.",
  "Equation Factory",
  "Ratio City",
  "left",
  "right",
  "There is a gap or overlap. Compare the total length with the target.",
  "The pans are not equal yet. Make the same change to both sides.",
  "The city quantities changed by different factors. Keep the ratio constant.",
  "That route does not return to the stated output. Check the inverse steps.",
  "Multiply a three-digit number by a one-digit number",
  "Use place value to multiply a three-digit number by a one-digit number.",
  "Addition facts: sums of 10 or less",
  "Add two numbers whose sum is 10 or less.",
  "Did that strategy help?",
  "Yes",
  "Not sure yet",
  "Save reflection",
  "Reflection saved on this device.",
  "Three-part fluency evidence",
  "Evidence threshold reached",
  "Building evidence",
  "Helpful strategies",
  "independent sessions",
  "strategies named",
  "sessions where a strategy helped",
  "hint use is rising",
  "hint use is not rising",
])
  keys.add(key);
for (const team of TEAMS) keys.add(team.name);
for (const item of ITEMS) {
  keys.add(item.name);
  keys.add(item.hint);
}
for (const word of ["Blue", "Green", "Pink", "Orange", "Turquoise", "Teal", "Hat", "Face", "Back"])
  keys.add(word);
keys.add("Everything on my trail");
for (const level of LEVELS) {
  keys.add(level.name);
  keys.add(level.blurb);
}
for (const fn of FUNCTIONS) keys.add(fn.en);
for (const label of [
  ...Object.values(MOVE_FN),
  ...Object.values(MOVE_LABELS),
  ...STAT_LABELS.map(([, label]) => label),
])
  keys.add(label);
keys.add("Grade");
// Enterprise 8 game cards render title and blurb from the family definitions.
const { listFamilies } = await import("../math/fluency-lab/e8/games.js");
for (const family of listFamilies()) {
  keys.add(family.title.en);
  keys.add(family.blurb.en);
}

const holes = (text) =>
  [...text.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1])
    .sort()
    .join();
for (const key of keys) {
  if (ES[key] === undefined) failures.push(`No Spanish for: ${key}`);
  else if (holes(ES[key]) !== holes(key)) failures.push(`Placeholders differ for: ${key}`);
}
for (const key of Object.keys(ES))
  if (!keys.has(key)) failures.push(`Unused Spanish entry (remove or wire it): ${key}`);

setLang("es");
if (t("Game Room") !== "Sala de juegos") failures.push("Spanish lookup failed.");
if (t("{n} of {m} found", { n: 2, m: 4 }) !== "2 de 4 encontradas")
  failures.push("Placeholders are not filled in Spanish.");
if (t("Not in the dictionary {n}", { n: 3 }) !== "Not in the dictionary 3")
  failures.push("Unknown text should stay English.");
setLang("en");
if (t("Game Room") !== "Game Room") failures.push("English lookup failed.");

if (failures.length) {
  console.error(failures.join("\n"));
  console.error(`fluency-i18n: ${failures.length} problem(s)`);
  process.exit(1);
}
console.log(
  `fluency-i18n: ${keys.size} learner-facing strings all have Spanish with matching placeholders`,
);
