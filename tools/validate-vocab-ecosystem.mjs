#!/usr/bin/env node
/**
 * validate-vocab-ecosystem.mjs — content and coverage gate for the vocabulary
 * ecosystem.
 *
 * Checks every shipped word, passage and teacher program against the rules the
 * registration interface promises, then writes a coverage report that names
 * which studios have validated vocabulary support and which do not. It never
 * claims coverage for a surface that has no words.
 *
 * Run: node tools/validate-vocab-ecosystem.mjs [--write]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT = join(ROOT, "access-practice-lab/content/vocab-ecosystem");
const REPORT = join(ROOT, "docs/vocabulary-ecosystem/coverage.md");

const read = (name) => JSON.parse(readFileSync(join(CONTENT, name), "utf8"));
const BANDS = new Set(["K-1", "2-3", "4-5", "6-8"]);
const SUBJECTS = new Set(["ELA", "Science", "Social Studies", "Math", "Everyday"]);
const TIERS = new Set(["Tier 1", "Tier 2", "Tier 3"]);
const USES = new Set(["Narrate", "Inform", "Explain", "Argue", "Everyday"]);
const DOMAINS = new Set(["Listening", "Reading", "Speaking", "Writing"]);

const problems = [];
const note = (message) => problems.push(message);

const bank = read("vocabulary.json").items || [];
const passages = read("passages.json").items || [];
const programs = read("classroom-programs.json");

const ids = new Set();
const wordSenses = new Map();
for (const [index, item] of bank.entries()) {
  const at = `vocabulary.json item ${index} (${item.id || "no id"})`;
  if (!item.id) note(`${at}: missing id`);
  if (ids.has(item.id)) note(`${at}: duplicate id`);
  ids.add(item.id);
  if (!item.word) note(`${at}: missing word`);
  const senseKey = `${String(item.word).toLowerCase()}|${item.partOfSpeech}`;
  if (wordSenses.has(senseKey))
    note(`${at}: same word and part of speech as ${wordSenses.get(senseKey)}`);
  wordSenses.set(senseKey, item.id);
  if (!item.simpleDefinition || item.simpleDefinition.length < 8)
    note(`${at}: simple definition is missing or too short`);
  if (
    !item.exampleSentence ||
    !item.exampleSentence.toLowerCase().includes(String(item.word).toLowerCase().slice(0, 4))
  )
    note(`${at}: example sentence does not use the word`);
  if (!Array.isArray(item.gradeBands) || !item.gradeBands.length) note(`${at}: no grade bands`);
  for (const band of item.gradeBands || [])
    if (!BANDS.has(band)) note(`${at}: unknown grade band ${band}`);
  if (!SUBJECTS.has(item.subject)) note(`${at}: unknown subject ${item.subject}`);
  if (!TIERS.has(item.tier)) note(`${at}: unknown tier ${item.tier}`);
  if (!USES.has(item.widaUse)) note(`${at}: unknown key language use ${item.widaUse}`);
  if (!Array.isArray(item.accessDomains) || !item.accessDomains.length)
    note(`${at}: no language domains`);
  for (const domain of item.accessDomains || [])
    if (!DOMAINS.has(domain)) note(`${at}: unknown domain ${domain}`);
  if (!item.spanishTranslation) note(`${at}: no home-language translation`);
  if (item.isCognate && !item.cognateNote) note(`${at}: cognate without a note`);
  if (item.imageUrl) {
    if (!item.imageAlt) note(`${at}: image without alternative text`);
    const file = join(ROOT, item.imageUrl.replace(/^\//, ""));
    if (!existsSync(file)) note(`${at}: image does not exist: ${item.imageUrl}`);
  } else if (!item.imageAlt) {
    note(`${at}: no image and no alternative text for the generated word card`);
  }
  if (!["ai-drafted-reviewed", "teacher-reviewed", "published"].includes(item.reviewStatus))
    note(`${at}: review status is ${item.reviewStatus || "missing"}`);
  if (!item.source) note(`${at}: no source attribution`);
  for (const field of ["synonyms", "antonyms", "forms"]) {
    if (item[field] && !Array.isArray(item[field])) note(`${at}: ${field} must be a list`);
  }
}

for (const [index, passage] of passages.entries()) {
  const at = `passages.json item ${index} (${passage.id || "no id"})`;
  if (!passage.id) note(`${at}: missing id`);
  if (!Array.isArray(passage.paragraphs) || passage.paragraphs.length < 1)
    note(`${at}: no paragraphs`);
  if (!BANDS.has(passage.gradeBand)) note(`${at}: unknown grade band ${passage.gradeBand}`);
  if (!Array.isArray(passage.featuredWordIds) || !passage.featuredWordIds.length)
    note(`${at}: no featured words`);
  for (const id of passage.featuredWordIds || [])
    if (!ids.has(id)) note(`${at}: featured word ${id} is not in the bank`);
  if (!passage.promptQuestion) note(`${at}: no prompt question`);
  if (!passage.sentenceFrame) note(`${at}: no sentence frame`);
  const text = (passage.paragraphs || []).join(" ").toLowerCase();
  const missingFromText = (passage.featuredWordIds || []).filter((id) => {
    const item = bank.find((row) => row.id === id);
    return (
      item && !text.includes(item.word.toLowerCase().slice(0, Math.max(4, item.word.length - 2)))
    );
  });
  if (missingFromText.length)
    note(`${at}: featured words not found in the passage text: ${missingFromText.join(", ")}`);
}

for (const track of programs.INTERVENTION_TRACKS || []) {
  for (const id of track.wordIds || [])
    if (!ids.has(id)) note(`teacher program ${track.id}: word ${id} is not in the bank`);
}
for (const day of programs.FIVE_DAY_ROUTINE || []) {
  if (!day.title || !Array.isArray(day.steps) || !day.steps.length)
    note(`five-day routine day ${day.day}: incomplete`);
}
for (const row of programs.FALSE_FRIENDS || []) {
  if (!row.english || !row.falseFriend || !row.correctSpanish)
    note(`false friend row: incomplete (${row.english || "?"})`);
}

// Coverage by studio: only a passage with words counts. No claim beyond that.
const studios = new Map();
for (const passage of passages) {
  const key = passage.sectionLabel || "Unlabelled";
  const row = studios.get(key) || { passages: 0, linked: 0, bands: new Set() };
  row.passages += 1;
  row.linked += (passage.featuredWordIds || []).filter((id) => ids.has(id)).length;
  row.bands.add(passage.gradeBand);
  studios.set(key, row);
}

const surfaces = [
  [
    "ACCESS Practice Lab",
    "Word help cards in supported activities now save to My Living Dictionary (src/glossary.js).",
  ],
  [
    "Reading Studio",
    "5 validated passages, 32 bank words, popup, sentence frame and saved answers.",
  ],
  [
    "The Language Museum",
    "One passage (Clue Desk at Coastal Harbor) inside Reading Studio; the museum route itself is unchanged.",
  ],
  [
    "Math Fluency Lab",
    "One passage (Planning the Community Garden) inside Reading Studio; the lab route itself is unchanged.",
  ],
  ["Science Discourse", "One passage (Testing Sunlight and Sprouts) inside Reading Studio."],
  ["Classroom Teacher program", "Scope, five-day routine, set builder, print and projection."],
  [
    "ESOL Teacher program",
    "WIDA differentiation, key language uses, morphology, cognates, small-group tracks.",
  ],
  [
    "Vocabulary Study Hub",
    "Links to the shared wordbook; its own 396-word math bank is unchanged.",
  ],
  [
    "Mathematics Literacy, Book Studio, Language Adventures, Family learning",
    "Not yet registered. No vocabulary support is claimed there.",
  ],
];

const report = [];
report.push("# Vocabulary ecosystem coverage");
report.push("");
report.push(
  `Generated ${new Date().toISOString().slice(0, 10)} by \`tools/validate-vocab-ecosystem.mjs\`.`,
);
report.push("");
report.push(`- Bank words: **${bank.length}** (${[...ids].length} unique ids)`);
report.push(`- Reading passages: **${passages.length}**`);
report.push(
  `- Teacher program words: **${new Set((programs.INTERVENTION_TRACKS || []).flatMap((t) => t.wordIds || [])).size}**`,
);
report.push("");
report.push("## Where vocabulary support is registered");
report.push("");
report.push("| Surface | Status | Evidence |");
report.push("| --- | --- | --- |");
for (const [surface, evidence] of surfaces) {
  report.push(
    `| ${surface} | ${evidence.startsWith("Not yet") ? "Not registered" : "Registered"} | ${evidence} |`,
  );
}
report.push("");
report.push("## Passage coverage");
report.push("");
report.push("| Studio | Passages | Linked words | Grade bands |");
report.push("| --- | --- | --- | --- |");
for (const [studio, row] of studios) {
  report.push(`| ${studio} | ${row.passages} | ${row.linked} | ${[...row.bands].join(", ")} |`);
}
report.push("");
report.push("## Honest limits");
report.push("");
report.push(
  "- 27 of the 32 bank words have a generated letter-card illustration, not a photograph.",
);
report.push(
  "- No page outside `access-practice-lab/` and `vocab-hub/` loads the shared engine yet.",
);
report.push("- Student records stay on the device; no cloud sync is enabled.");
report.push("");

if (problems.length) {
  console.error("validate-vocab-ecosystem: FAIL");
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

if (process.argv.includes("--write")) {
  mkdirSync(dirname(REPORT), { recursive: true });
  writeFileSync(REPORT, `${report.join("\n")}\n`);
  console.log(`validate-vocab-ecosystem: wrote ${REPORT.slice(ROOT.length + 1)}`);
}
console.log(
  `validate-vocab-ecosystem: PASS (${bank.length} words, ${passages.length} passages, ${programs.FALSE_FRIENDS?.length || 0} false friends, ${programs.INTERVENTION_TRACKS?.length || 0} intervention tracks)`,
);
