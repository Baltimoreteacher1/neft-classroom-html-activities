#!/usr/bin/env node
// Builds an item-level review queue. Relationship metadata is a discovery signal,
// never a substitute for the human transfer test or lesson-alignment review.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BCPSS_UNITS } from "../data/bcpss-curriculum-seed.mjs";
import { loadLessonLinks } from "../functions/_lib/bcpss/lesson-links.js";
import { loadLessons } from "../functions/_lib/bcpss/lessons.js";
import { loadStudio } from "../functions/_lib/bcpss/studio.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATE = "2026-11-30";
const CSV_OUT = path.join(
  ROOT,
  "docs/language-page/bcpss-activity-specificity-review-queue-2026-11-30.csv",
);
const MD_OUT = path.join(ROOT, "docs/language-page/bcpss-activity-specificity-audit-2026-11-30.md");
const check = process.argv.includes("--check");
const csvCell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const rows = [];
const summary = {
  units: 0,
  lessons: 0,
  activities: 0,
  linkedActivities: 0,
  relationEdges: 0,
  bases: {},
  subjects: {},
  kinds: {},
  domains: {},
};

for (const unit of BCPSS_UNITS) {
  const [studio, set, links] = await Promise.all([
    loadStudio(unit.id),
    loadLessons(unit.id),
    loadLessonLinks(unit.id),
  ]);
  assert.ok(studio && set && links, `Missing Studio, lesson, or relationship data for ${unit.id}`);
  summary.units += 1;
  summary.lessons += set.lessons.length;
  const lessonById = new Map(set.lessons.map((lesson) => [lesson.id, lesson]));
  assert.equal(links.activities.length, studio.activities.length, `${unit.id} activity link count`);

  studio.activities.forEach((activity, index) => {
    const activityNumber = index + 1;
    const mapped = links.activities[index]?.lessons || [];
    const lessonIds = [...new Set(mapped.map((entry) => entry.id))];
    const unknown = lessonIds.filter((id) => !lessonById.has(id));
    assert.deepEqual(unknown, [], `${unit.id} activity ${activityNumber} has an unknown lesson`);
    const bases = [...new Set(mapped.map((entry) => entry.how || "unspecified"))];
    const terms = [...new Set(mapped.flatMap((entry) => entry.terms || []))];
    const sampleObjective = lessonIds
      .map((id) => lessonById.get(id)?.language_objective?.function)
      .filter(Boolean)
      .join("; ");
    const payloadText =
      activity.payload?.text || activity.payload?.prompt || activity.payload?.question || "";

    summary.activities += 1;
    summary.subjects[unit.subject] = (summary.subjects[unit.subject] || 0) + 1;
    summary.kinds[activity.kind] = (summary.kinds[activity.kind] || 0) + 1;
    summary.domains[activity.domain] = (summary.domains[activity.domain] || 0) + 1;
    summary.relationEdges += mapped.length;
    for (const basis of bases)
      summary.bases[basis] =
        (summary.bases[basis] || 0) +
        mapped.filter((entry) => (entry.how || "unspecified") === basis).length;
    if (lessonIds.length) summary.linkedActivities += 1;

    rows.push({
      unitId: unit.id,
      grade: unit.grade,
      subject: unit.subject,
      curriculum: unit.curriculum_name || "",
      unitNumber: unit.unit_number,
      unitTitle: unit.unit_title,
      activityNumber,
      kind: activity.kind,
      domain: activity.domain,
      activityTitle: activity.title,
      minutes: activity.minutes,
      mission: activity.mission,
      lessonIds: lessonIds.join("; "),
      lessonTitles: mapped
        .map((entry) => entry.title)
        .filter(Boolean)
        .join("; "),
      relationshipBasis: bases.join("; "),
      relationshipTerms: terms.join("; "),
      mappedLanguageObjectives: sampleObjective,
      supplementalStatus: "supplemental_resource",
      transferTest: "not_reviewed",
      contentAccuracy: "not_reviewed",
      curriculumAlignment: "not_reviewed",
      lessonSpecificity: "not_reviewed",
      academicRigor: "not_reviewed",
      languageDevelopment: "not_reviewed",
      proficiencyDifferentiation: "not_reviewed",
      instructionalSequence: "not_reviewed",
      classroomUsability: "not_reviewed",
      disposition: "retain_as_supplemental_pending_human_review",
      reviewer: "",
      reviewDate: "",
      evidenceOrNotes: payloadText
        ? "Activity payload retained in source data; use original activity and selected lesson during review."
        : "Review the activity source payload before scoring.",
    });
  });
}

assert.equal(summary.units, 162, "Expected the complete BCPSS unit seed");
assert.equal(summary.activities, 2335, "Expected the complete current Studio activity set");
assert.equal(
  summary.linkedActivities,
  summary.activities,
  "Every activity should appear in the link review queue",
);

const columns = Object.keys(rows[0]);
const csv = `${columns.map(csvCell).join(",")}\n${rows.map((row) => columns.map((key) => csvCell(row[key])).join(",")).join("\n")}\n`;
const table = (values) =>
  Object.entries(values)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `| ${key} | ${value} |`)
    .join("\n");
const markdown = `# BCPSS activity specificity audit and review queue\n\nAs of ${DATE}. This is a complete item-level inventory and automated triage snapshot, not a completed human instructional audit. All records remain supplemental until a reviewer records evidence.\n\n## Scope\n\n- Units represented: **${summary.units}**\n- Lessons represented: **${summary.lessons}**\n- Studio activities represented: **${summary.activities}**\n- Activities with at least one lesson relationship signal: **${summary.linkedActivities}**\n- Relationship edges: **${summary.relationEdges}**\n- Human transfer tests completed in this queue: **0**\n\n## Relationship signals\n\nThe existing relationship builder emits discovery signals. It does not certify curriculum alignment. An activity may have multiple signals and multiple lesson links.\n\n| Signal | Relationship edges |\n|---|---:|\n${table(summary.bases)}\n\n## Activity distribution\n\n### By subject\n\n| Subject | Activities |\n|---|---:|\n${table(summary.subjects)}\n\n### By instructional domain\n\n| Domain | Activities |\n|---|---:|\n${table(summary.domains)}\n\n### By activity kind\n\n| Kind | Activities |\n|---|---:|\n${table(summary.kinds)}\n\n## Disposition and limits\n\nEvery activity is currently classified **supplemental**. Relationship bases, terms, lesson titles, and objectives are included to help a reviewer find the intended context. They are not a finding that the activity passes the transfer test. The CSV pre-fills each review dimension as 'not_reviewed'; do not change that state without examining the activity task and expected response alongside its cited lesson.\n\nThis snapshot does not determine whether an activity is accurate, sufficiently rigorous, lesson-specific, well differentiated, sequenced appropriately, or usable in a classroom. Those judgments require the independent human review protocol. No reviewers, classroom users, or timing results are represented as having completed a review.\n\n## Files\n\n- Item-level queue: 'bcpss-activity-specificity-review-queue-${DATE}.csv'\n- Machine validation: 'node tools/generate-bcpss-activity-specificity-audit.mjs --check'\n- Source and lesson coverage registry: 'data/bcpss-curriculum-registry.json'\n`;

async function writeOrCheck(file, content) {
  if (check) {
    const current = await readFile(file, "utf8").catch(() => "");
    assert.equal(current, content, `${path.relative(ROOT, file)} is stale; rerun this generator`);
  } else {
    await writeFile(file, content);
  }
}

await writeOrCheck(CSV_OUT, csv);
await writeOrCheck(MD_OUT, markdown);
console.log(
  `${check ? "current" : "wrote"} activity specificity review queue: ${summary.activities} activities / ${summary.relationEdges} relationship edges; none marked human-reviewed`,
);
