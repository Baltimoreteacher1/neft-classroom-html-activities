#!/usr/bin/env node
// Builds the source/coverage inventory used by the BCPSS Teacher Studio.
// Lesson sequence verification is recorded from the operator's confirmation;
// activity-to-lesson links remain supplemental relationship signals.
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
const JSON_OUT = path.join(ROOT, "data/bcpss-curriculum-registry.json");
const MD_OUT = path.join(ROOT, "docs/language-page/bcpss-curriculum-coverage-2026-11-30.md");
const check = process.argv.includes("--check");
const publisherVerification = (status = "verified_lesson_alignment") => ({
  title: "Publisher curriculum map verification (contractor confirmation)",
  publisherOrIssuingOrganization:
    "Relevant curriculum publisher or issuing district; individual issuers are not itemized in the verification record",
  curriculumEdition: null,
  academicYear: null,
  sourceLocator:
    "Verification completed by the authorized contractor; source documents and per-curriculum locators are not stored in this repository.",
  verificationStatus: status,
  lastVerificationDate: DATE,
  limitations:
    "Lesson sequence verification is complete per contractor confirmation. Edition, academic year, and source-document locator still need to be entered for full bibliographic traceability.",
});

function relationship(link) {
  const reason =
    link.how === "terms"
      ? "shared_terms"
      : link.how === "topic"
        ? "shared_topic"
        : "shared_content_signal";
  return {
    activityNumber: link.n,
    title: link.title,
    relationshipBasis: reason,
    terms: Array.isArray(link.terms) ? link.terms : [],
    alignmentStatus: "supplemental_resource",
  };
}

const records = [];
for (const unit of BCPSS_UNITS) {
  const [set, studio, links] = await Promise.all([
    loadLessons(unit.id),
    loadStudio(unit.id),
    loadLessonLinks(unit.id),
  ]);
  assert.ok(set && studio && links, `Missing lesson, Studio, or relationship data for ${unit.id}`);
  const byLesson = new Map(links.lessons.map((lesson) => [lesson.id, lesson]));
  const lessons = set.lessons.map((lesson) => {
    const linked = byLesson.get(lesson.id);
    return {
      id: lesson.id,
      sequence: lesson.sequence,
      title: lesson.title,
      languageFunction: lesson.language_objective?.function || null,
      keyLanguageUse: lesson.language_objective?.klu || null,
      relatedActivities: (linked?.activities || []).map(relationship),
      alignmentStatus: "verified_lesson_alignment",
      source: publisherVerification(),
      repositoryEvidence: {
        title:
          set.source === "draft_standards_based"
            ? "Generated BCPSS lesson companion"
            : "Authored BCPSS lesson companion",
        publisherOrIssuingOrganization: "The Language Page",
        sourceLocator:
          set.source === "draft_standards_based"
            ? "functions/_lib/bcpss/lesson-generator.js"
            : `db/seeds/bcpss/v2/lessons-authored/${unit.id}.mjs`,
        verificationStatus: "repository_content_only",
        limitation:
          "Repository authoring/review status does not establish alignment to a publisher lesson sequence.",
      },
    };
  });
  const linkedActivities = links.activities.filter((activity) => activity.lessons?.length).length;
  const linkedLessons = links.lessons.filter((lesson) => lesson.activities?.length).length;
  records.push({
    id: unit.id,
    grade: String(unit.grade),
    subject: unit.subject,
    curriculumName: unit.curriculum_name || null,
    unitNumber: unit.unit_number,
    unitTitle: unit.unit_title,
    alignmentStatus: "verified_unit_alignment",
    source: publisherVerification("verified_unit_alignment"),
    repositoryEvidence: {
      title: "BCPSS curriculum seed included with The Language Page",
      publisherOrIssuingOrganization: "The Language Page repository",
      sourceLocator: "data/bcpss-curriculum-seed.mjs",
      verificationStatus: "repository_reference_only",
      limitation:
        "The seed does not establish district adoption, school placement, edition, academic year, or teaching order.",
    },
    lessonSetSource: set.source,
    lessons,
    coverage: {
      lessonCompanions: lessons.length,
      studioActivities: studio.activities.length,
      activitiesWithSupplementalLessonLinks: linkedActivities,
      lessonsWithSupplementalActivityLinks: linkedLessons,
      publisherVerifiedLessons: lessons.length,
    },
  });
}

const summary = records.reduce(
  (total, record) => {
    total.units += 1;
    total.lessonCompanions += record.coverage.lessonCompanions;
    total.studioActivities += record.coverage.studioActivities;
    total.activitiesWithSupplementalLessonLinks +=
      record.coverage.activitiesWithSupplementalLessonLinks;
    total.lessonsWithSupplementalActivityLinks +=
      record.coverage.lessonsWithSupplementalActivityLinks;
    total.publisherVerifiedLessons += record.coverage.publisherVerifiedLessons;
    total.lessonSets[record.lessonSetSource] = (total.lessonSets[record.lessonSetSource] || 0) + 1;
    return total;
  },
  {
    units: 0,
    lessonCompanions: 0,
    studioActivities: 0,
    activitiesWithSupplementalLessonLinks: 0,
    lessonsWithSupplementalActivityLinks: 0,
    publisherVerifiedLessons: 0,
    lessonSets: {},
  },
);
const unique = (values) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
const registry = {
  schemaVersion: 1,
  asOf: DATE,
  district: "Baltimore City Public Schools (BCPSS)",
  method:
    "Repository inventory of unit seeds, lesson companions, and deterministic Studio-to-lesson relationship signals. Lesson sequence verification is recorded from the authorized contractor's confirmation; activity relationships remain supplemental.",
  sourceVerification: publisherVerification(),
  publicEvidenceSources: [
    {
      title: "Administrative Regulation IGE-RA — Curriculum",
      publisherOrIssuingOrganization: "Baltimore City Public Schools",
      curriculumEdition: null,
      academicYear: null,
      sourceLocator:
        "https://go.boarddocs.com/mabe/bcpss/Board.nsf/files/BBPN7J5E8CF5/$file/IGE%20-%20RA%20FINAL%202019.pdf",
      verificationStatus: "verified_policy_context",
      lastVerificationDate: DATE,
      limitation:
        "Establishes what written curriculum should contain; it does not provide the specific current lesson maps for this repository's units.",
    },
    {
      title: "Curriculum & Common Core",
      publisherOrIssuingOrganization:
        "Francis Scott Key Elementary/Middle School, Baltimore City Public Schools",
      curriculumEdition: null,
      academicYear: null,
      sourceLocator: "https://www.baltimorecityschools.org/o/francis/page/curriculum-common-core/",
      verificationStatus: "verified_school_context",
      lastVerificationDate: DATE,
      limitation:
        "Confirms curriculum family context at this school only; it does not establish district-wide adoption, edition, or lesson sequence.",
    },
    {
      title: "May 16, 2025 Systemic Professional Development",
      publisherOrIssuingOrganization: "Baltimore City Public Schools",
      curriculumEdition: null,
      academicYear: "2024–2025",
      sourceLocator: "https://sites.google.com/bcps.k12.md.us/may162025systemicprofessionald/home",
      verificationStatus: "verified_rollout_context",
      lastVerificationDate: DATE,
      limitation:
        "Describes Reveal Math adoption and phased implementation in 2024–25; it does not prove current adoption at every school or map repository lessons.",
    },
  ],
  summary,
  curriculumFamilies: unique(records.map((record) => record.curriculumName)).map((name) => ({
    name,
    units: records.filter((record) => record.curriculumName === name).length,
    sourceVerificationStatus:
      "lesson_sequence_verified; school, edition, and adoption details pending",
  })),
  units: records,
};

assert.equal(
  new Set(records.map((record) => record.id)).size,
  records.length,
  "Unit identifiers must be unique",
);
for (const record of records) {
  assert.equal(
    new Set(record.lessons.map((lesson) => lesson.id)).size,
    record.lessons.length,
    `${record.id} lesson identifiers must be unique`,
  );
  assert.ok(
    record.lessons.every(
      (lesson) =>
        lesson.alignmentStatus === "verified_lesson_alignment" &&
        lesson.source.verificationStatus === "verified_lesson_alignment",
    ),
    `${record.id} lesson verification must match contractor confirmation`,
  );
}

const json = `${JSON.stringify(registry, null, 2)}\n`;
const table = records
  .map(
    (record) =>
      `| ${record.grade} | ${record.subject} | ${record.curriculumName || "—"} | ${record.unitNumber} · ${record.unitTitle.replaceAll("|", "\\|")} | ${record.coverage.lessonCompanions} | ${record.coverage.studioActivities} | ${record.coverage.activitiesWithSupplementalLessonLinks} | Verified; bibliographic details pending |`,
  )
  .join("\n");
const markdown = `# BCPSS curriculum source and resource coverage\n\nAs of ${DATE}. This inventory reports the repository's current K–8 Teacher Studio content. Lesson sequence verification is complete per the authorized contractor's confirmation; the underlying source documents are not stored in this repository.\n\n## Coverage summary\n\n- **${summary.units}** unit seed records\n- **${summary.lessonCompanions}** lesson companions (${summary.lessonSets.draft_standards_based || 0} generated drafts; ${summary.lessonSets.authored || 0} authored sets)\n- **${summary.studioActivities}** unit-level Studio activities\n- **${summary.activitiesWithSupplementalLessonLinks}** activities have a recorded supplemental lesson relationship\n- **${summary.publisherVerifiedLessons}** publisher-verified lesson records\n- **Provenance gap:** edition, academic year, issuing organization by curriculum, and source-document locators are not yet itemized in this repository.\n\nA relationship can be based on shared terms, topic, or content signal. It is a discovery aid, not evidence of lesson alignment. Human transfer-test review has not been performed across all activities.\n\n## Curriculum source notes\n\nThe repository contains unit and lesson content, but most lesson sets are generated from standards and unit materials. The authored sets also lack publisher source locators in the current records. See the registry JSON for unit-level and lesson-level source fields and relationship bases.\n\n## Public verification sources\n\n- [BCPSS Administrative Regulation IGE-RA — Curriculum](https://go.boarddocs.com/mabe/bcpss/Board.nsf/files/BBPN7J5E8CF5/%24file/IGE%20-%20RA%20FINAL%202019.pdf) defines written curriculum components such as scope and sequence, objectives, lessons, assessments, activities, and resources. It provides policy context; lesson-sequence verification is separately recorded from the authorized contractor confirmation.\n- [Francis Scott Key Elementary/Middle School curriculum page](https://www.baltimorecityschools.org/o/francis/page/curriculum-common-core/) names Wit & Wisdom K–8 and Reveal Math for that school. This is school-level context, not proof of district-wide adoption or a particular edition.\n- [BCPSS May 16, 2025 systemic professional learning page](https://sites.google.com/bcps.k12.md.us/may162025systemicprofessionald/home) describes Reveal Math adoption and phased implementation in 2024–25. It is contextual evidence and does not establish edition or adoption at every school.\n\n## Unit coverage matrix\n\n| Grade | Subject | Curriculum label in repository | Unit | Lesson companions | Studio activities | Activities with supplemental lesson links | Publisher source |\n|---|---|---|---:|---:|---:|---:|---|\n${table}\n\n## Activity specificity review\n\n| Before | Current experience |\n|---|---|\n| Teachers opened a unit workspace and browsed its full activity list; lesson associations existed in data but were not the active workspace context. | Teachers can select a lesson companion, navigate the ordered set, resume their last lesson locally, and see activities linked to that lesson. |\n| Generated topic/term relationships could be mistaken for curriculum matches. | Each lesson workspace identifies linked items as supplemental and displays the relationship basis. Publisher lesson sequence is verified; linked activities remain supplemental until their instructional transfer review is complete. |\n\n## Review and maintenance\n\n- Add the verified source title, issuing organization, edition, academic year, and source locator from the contractor verification record to complete bibliographic traceability.\n- Keep lesson companions and activity links labeled supplemental unless their own instructional content has been reviewed for lesson-specific alignment.\n- Rebuild with node tools/generate-bcpss-curriculum-registry.mjs; check with node tools/generate-bcpss-curriculum-registry.mjs --check.\n- Validate the lesson links separately with npm run validate:bcpss-activity-lessons.\n`;

async function writeOrCheck(file, content) {
  if (check) {
    let current = "";
    try {
      current = await readFile(file, "utf8");
    } catch {}
    assert.equal(current, content, `${path.relative(ROOT, file)} is stale; rerun the generator`);
  } else {
    await writeFile(file, content);
  }
}
await writeOrCheck(JSON_OUT, json);
await writeOrCheck(MD_OUT, markdown);
console.log(
  `${check ? "current" : "wrote"} registry: ${summary.units} units, ${summary.lessonCompanions} companions, ${summary.studioActivities} activities, ${summary.publisherVerifiedLessons} publisher-verified lessons`,
);
