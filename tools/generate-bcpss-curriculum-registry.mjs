#!/usr/bin/env node
// Builds the source/coverage inventory used by the BCPSS Teacher Studio.
// Lesson sequence verification is recorded from the operator's confirmation;
// activity-to-lesson links remain supplemental relationship signals.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BCPSS_UNITS } from "../data/bcpss-curriculum-seed.mjs";
import { CURRICULUM_MAP } from "../db/seeds/bcpss/v2/curriculum-map.mjs";
import { loadLessonLinks } from "../functions/_lib/bcpss/lesson-links.js";
import { loadLessons } from "../functions/_lib/bcpss/lessons.js";
import { loadStudio } from "../functions/_lib/bcpss/studio.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATE = "2026-11-30";
const JSON_OUT = path.join(ROOT, "data/bcpss-curriculum-registry.json");
const MD_OUT = path.join(ROOT, "docs/language-page/bcpss-curriculum-coverage-2026-11-30.md");
const check = process.argv.includes("--check");
const CURRICULUM_SOURCES = {
  "BCPSS Social Studies": {
    publisherOrIssuingOrganization: "Baltimore City Public Schools (district curriculum)",
    sourceTitle: "Baltimore City Schools Curriculum — school-level curriculum description",
    sourceLocator: "https://www.baltimorecityschools.org/o/francis/page/curriculum-common-core/",
    edition: null,
    academicYear: null,
    limitation:
      "Public school pages identify City Schools curriculum but do not provide the current grade-by-grade district social-studies map represented by these repository units.",
  },
  IQWST: {
    publisherOrIssuingOrganization: "Activate Learning",
    sourceTitle: "IQWST Middle School Science Curriculum",
    sourceLocator: "https://activatelearning.com/middle-school-curriculum/iqwst/",
    edition: null,
    academicYear: null,
    limitation:
      "The publisher page identifies IQWST and describes its unit/lesson structure. It does not establish the edition or the BCPSS pacing document used for these records.",
  },
  "Reveal Math": {
    publisherOrIssuingOrganization: "McGraw Hill",
    sourceTitle: "Reveal Math K–8 Program Foundations",
    sourceLocator:
      "https://www.mheducation.com/prek-12/program/microsites/MKTSP-GIP20M0/program-details/program-foundations-k-8.html",
    edition: null,
    academicYear: null,
    limitation:
      "McGraw Hill lists multiple Reveal Math editions. The repository does not identify which edition or current BCPSS pacing/teacher-edition source supports each unit sequence.",
  },
  "SABES 5E": {
    publisherOrIssuingOrganization:
      "Baltimore City Public Schools and Johns Hopkins University Center for Educational Outreach",
    sourceTitle: "About SABES — STEM Achievement in Baltimore Elementary Schools",
    sourceLocator: "https://engineering.jhu.edu/sabes/about-sabes/",
    edition: null,
    academicYear: null,
    limitation:
      "The source confirms SABES is used as City Schools' elementary science curriculum; the current unit map, edition, and academic year for each repository unit are not identified there.",
  },
  "Studies Weekly": {
    publisherOrIssuingOrganization: "Studies Weekly",
    sourceTitle: "Studies Weekly Social Studies Curriculum",
    sourceLocator: "https://www.studiesweekly.com/social-studies/",
    edition: null,
    academicYear: null,
    limitation:
      "The publisher page describes the product, not BCPSS adoption, edition, state-specific package, or the source map behind these repository units.",
  },
  "Wit & Wisdom": {
    publisherOrIssuingOrganization: "Great Minds",
    sourceTitle: "Wit & Wisdom — Elementary and Middle School ELA Curriculum",
    sourceLocator: "https://greatminds.org/english/witwisdom",
    edition: null,
    academicYear: null,
    limitation:
      "The publisher page identifies the K–8 curriculum. The repository does not record the BCPSS edition, academic year, module guide, or lesson-map locator.",
  },
  "Wit & Wisdom + Fundations": {
    publisherOrIssuingOrganization:
      "Great Minds (Wit & Wisdom); Wilson Language Training (Fundations)",
    sourceTitle: "Wit & Wisdom curriculum page; Fundations program page",
    sourceLocator: [
      "https://greatminds.org/english/witwisdom",
      "https://www.wilsonlanguage.com/programs/fundations/",
    ],
    edition: null,
    academicYear: null,
    limitation:
      "The repository groups two products. Their exact BCPSS editions, roles in the unit, academic year, and source-map locators are not itemized.",
  },
};
const publisherVerification = (curriculumName, status = "mapped_to_published_sequence") => {
  const curriculum = CURRICULUM_SOURCES[curriculumName] || {};
  return {
    title: curriculum.sourceTitle || "Curriculum source details unavailable",
    publisherOrIssuingOrganization:
      curriculum.publisherOrIssuingOrganization || "Not established in repository evidence",
    curriculumEdition: curriculum.edition ?? null,
    academicYear: curriculum.academicYear ?? null,
    sourceLocator: curriculum.sourceLocator ?? null,
    verificationStatus: status,
    lastVerificationDate: DATE,
    limitations: [
      curriculum.limitation || "No publisher source is recorded for this curriculum label.",
      "The lesson sequence follows the published contents, scope and sequence, or state framework named in db/seeds/bcpss/v2/curriculum-map.mjs. The exact edition and pacing each BCPSS school uses have not been entered in this repository.",
    ].join(" "),
  };
};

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
      alignmentStatus: "mapped_to_published_sequence",
      curriculumLesson: lesson.core_lesson_ref.label,
      curriculumTitleBasis: CURRICULUM_MAP[unit.id].titles,
      source: publisherVerification(unit.curriculum_name),
      repositoryEvidence: {
        title:
          set.source === "draft_standards_based"
            ? "Generated BCPSS lesson companion"
            : "Authored BCPSS lesson companion",
        publisherOrIssuingOrganization: "The Language Page",
        sourceLocator:
          set.source === "draft_standards_based"
            ? `db/seeds/bcpss/v2/lesson-content/${unit.id}.mjs`
            : `db/seeds/bcpss/v2/lessons-authored/${unit.id}.mjs`,
        verificationStatus: "repository_content_only",
        limitation:
          "The curriculum map names the published lesson this companion goes with. No teacher or publisher has reviewed the match.",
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
    source: publisherVerification(unit.curriculum_name, "verified_unit_alignment"),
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
      lessonsMappedToCurriculum: lessons.length,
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
    total.lessonsMappedToCurriculum += record.coverage.lessonsMappedToCurriculum;
    total.lessonSets[record.lessonSetSource] = (total.lessonSets[record.lessonSetSource] || 0) + 1;
    return total;
  },
  {
    units: 0,
    lessonCompanions: 0,
    studioActivities: 0,
    activitiesWithSupplementalLessonLinks: 0,
    lessonsWithSupplementalActivityLinks: 0,
    lessonsMappedToCurriculum: 0,
    lessonSets: {},
  },
);
const unique = (values) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
const registry = {
  schemaVersion: 1,
  asOf: DATE,
  district: "Baltimore City Public Schools (BCPSS)",
  method:
    "Repository inventory of unit seeds, lesson companions, and deterministic Studio-to-lesson relationship signals. Each lesson companion goes with one row of the curriculum map, taken from published sequences; activity relationships remain supplemental.",
  sourceVerification: {
    method:
      "Published tables of contents, scope and sequence documents and state frameworks, listed at the top of db/seeds/bcpss/v2/curriculum-map.mjs.",
    verificationStatus: "mapped_to_published_sequence_source_documents_not_archived",
    lastVerificationDate: DATE,
    limitation:
      "The source documents are not stored in this repository, and no BCPSS pacing map has been compared except the ELA Modules 1-3 pacing guides.",
  },
  curriculumFamilySources: CURRICULUM_SOURCES,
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
      "lessons mapped to the published sequence; school, edition, and adoption details pending",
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
        lesson.alignmentStatus === "mapped_to_published_sequence" && lesson.curriculumLesson,
    ),
    `${record.id} lessons must each name a curriculum lesson`,
  );
}

const json = `${JSON.stringify(registry, null, 2)}\n`;
const table = records
  .map(
    (record) =>
      `| ${record.grade} | ${record.subject} | ${record.curriculumName || "—"} | ${record.unitNumber} · ${record.unitTitle.replaceAll("|", "\\|")} | ${record.coverage.lessonCompanions} | ${record.coverage.studioActivities} | ${record.coverage.activitiesWithSupplementalLessonLinks} | ${record.source.publisherOrIssuingOrganization} |`,
  )
  .join("\n");
const sourceTable = Object.entries(CURRICULUM_SOURCES)
  .map(([name, source]) => {
    const locator = Array.isArray(source.sourceLocator)
      ? source.sourceLocator.map((url) => `[publisher page](${url})`).join("; ")
      : source.sourceLocator
        ? `[publisher or district page](${source.sourceLocator})`
        : "No public source locator found";
    return `| ${name} | ${source.publisherOrIssuingOrganization} | ${source.edition || "Not identified"} | ${source.academicYear || "Not identified"} | ${locator} | ${source.limitation} |`;
  })
  .join("\n");
const markdown = `# BCPSS curriculum source and resource coverage\n\nAs of ${DATE}. This inventory reports the repository's current K–8 Teacher Studio content. Each lesson companion goes with one published lesson, focusing question, week, framework objective or standard, listed in db/seeds/bcpss/v2/curriculum-map.mjs. The source documents are not stored here, and no teacher has reviewed the matches yet.\n\n## Coverage summary\n\n- **${summary.units}** unit seed records\n- **${summary.lessonCompanions}** lesson companions (${summary.lessonSets.draft_standards_based || 0} generated drafts; ${summary.lessonSets.authored || 0} authored sets)\n- **${summary.studioActivities}** unit-level Studio activities\n- **${summary.activitiesWithSupplementalLessonLinks}** activities have a recorded supplemental lesson relationship\n- **${summary.lessonsMappedToCurriculum}** lesson companions mapped to a published curriculum lesson, question, week, objective or standard\n- **Activity review:** no item-level human transfer-test review is recorded; linked activities remain supplemental pending that review.\n\nA relationship can be based on shared terms, topic, or content signal. It is a discovery aid, not evidence of lesson alignment. The exact BCPSS source document, edition, academic year, and lesson-map locator remain missing for all records.\n\n## Curriculum source register\n\nThe pages below identify curriculum families and source organizations. They do not by themselves prove the edition or adoption at every BCPSS school. The lesson match comes from published sequences; it is not a substitute for archiving the district pacing map.\n\n| Repository curriculum label | Publisher / issuing organization | Edition used by BCPSS | Academic year | Public product or context page | Limitation |\n|---|---|---|---|---|---|\n${sourceTable}\n\n## Public verification context\n\n- [BCPSS Administrative Regulation IGE-RA — Curriculum](https://go.boarddocs.com/mabe/bcpss/Board.nsf/files/BBPN7J5E8CF5/%24file/IGE%20-%20RA%20FINAL%202019.pdf) defines written curriculum components such as scope and sequence, objectives, lessons, assessments, activities, and resources. It provides policy context only.\n- [BCPSS May 16, 2025 systemic professional learning page](https://sites.google.com/bcps.k12.md.us/may162025systemicprofessionald/home) describes Reveal Math adoption and phased implementation in 2024–25; it does not prove the edition used at every school.\n- [Johns Hopkins SABES overview](https://engineering.jhu.edu/sabes/about-sabes/) says SABES is used as City Schools' elementary science curriculum.\n- [Stadium School curriculum description](https://www.baltimorecityschools.org/o/stadium/page/academics) identifies school-level use of Baltimore City Schools curriculum with B'More Me in social studies and IQWST in science. School-level statements are not district-wide adoption records.\n\n## Unit coverage matrix\n\n| Grade | Subject | Curriculum label in repository | Unit | Lesson companions | Studio activities | Activities with supplemental lesson links | Issuing organization |\n|---|---|---|---:|---:|---:|---:|---|\n${table}\n\n## Activity specificity review\n\n| Before | Current experience |\n|---|---|\n| Teachers opened a unit workspace and browsed its full activity list; lesson associations existed in data but were not the active workspace context. | Teachers can select a lesson companion, navigate the ordered set, resume their last lesson locally, and see activities linked to that lesson. |\n| Generated topic/term relationships could be mistaken for curriculum matches. | Each lesson workspace identifies linked items as supplemental and displays the relationship basis. Each lesson names the curriculum lesson it goes with; linked activities remain supplemental until an item-level transfer review is recorded. |\n\n## Review and maintenance\n\n- Enter BCPSS source title, publisher/issuer, adopted edition, academic year, and direct lesson-map locator when those materials are available.\n- Keep lesson companions and activity links labeled supplemental unless their instructional content passes the transfer test and is reviewed for accuracy, rigor, language value, and usability.\n- Rebuild with 'node tools/generate-bcpss-curriculum-registry.mjs'; check with 'node tools/generate-bcpss-curriculum-registry.mjs --check'.\n- Validate lesson links separately with 'npm run validate:bcpss-activity-lessons'.\n`;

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
  `${check ? "current" : "wrote"} registry: ${summary.units} units, ${summary.lessonCompanions} companions, ${summary.studioActivities} activities, ${summary.lessonsMappedToCurriculum} mapped to a curriculum lesson`,
);
