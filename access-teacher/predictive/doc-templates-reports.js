// Reports family of the Document Studio: four ready-to-share sheets built from the shared section library
// (doc-model.js) and the report sections (doc-sections-report.js). Data only. doc-templates.js turns each entry into a
// template with the same defaults as every other template, so these appear beside them and export the same way.
//   facing   "family": written for a family, so it carries the family confidentiality line and family wording.
const prompts = (key, title, ...fields) => ({ id: "prompts", key, title, fields });

export const REPORT_FAMILY_ID = "report";

export const REPORT_DEFS = Object.freeze([
  {
    id: "report-student-progress",
    title: "Student progress sheet",
    subject: "student",
    purpose:
      "Verified results over time, growth with its margin-of-error status, strengths, goals and your notes, with the data source and date.",
    sections: [
      "reportSource",
      "scores",
      "scoreHistory",
      "reportGrowth",
      "domainStrengths",
      "goals",
      "evidence",
      "reportNotes",
      "followUpDate",
      "reportLimits",
    ],
    rest: { audience: "Teacher and student support team" },
  },
  {
    id: "report-class-summary",
    title: "Class summary",
    subject: "class",
    purpose:
      "Median levels, how many students are at each level, and growth counts for a class of any size, with the data source and date. Names stay off by default.",
    sections: [
      "reportSource",
      "groupProfile",
      "classDistribution",
      "classGrowth",
      "groupFocus",
      "groupRoster",
      "reportNotes",
      "followUpDate",
      "reportLimits",
    ],
    rest: { audience: "Teacher", off: ["groupFocus", "groupRoster"] },
  },
  {
    id: "report-family-conference",
    title: {
      en: "Family conference sheet: progress and next steps",
      es: "Hoja de reunión con la familia: avance y próximos pasos",
    },
    subject: "student",
    purpose:
      "A plain-language sheet to bring to a family conference and send home: strengths first, levels, growth, next steps, home ideas and your note. English and Spanish.",
    sections: [
      "familyExplain",
      "familyStrengths",
      "familyLevels",
      "familyGrowth",
      "familySource",
      "familyGlossary",
      "familyNext",
      "conferenceSummary",
      "homeActivities",
      "familyMessage",
      "followUpDate",
    ],
    rest: { audience: "Family", langs: ["en", "es", "both"], facing: "family" },
  },
  {
    id: "report-el-committee",
    title: "EL committee sheet",
    subject: "student",
    purpose:
      "Verified results, growth with its margin-of-error status, classroom evidence and a team record, for a placement, reclassification or IEP-ELL conference. It informs the team and decides nothing.",
    sections: [
      "committeeCallout",
      { id: "meetingAgenda", items: [
        "Purpose and who is present",
        "Verified results and what they show",
        "Classroom evidence",
        "Questions for the team",
        "What the team records and by when",
      ] },
      "reportSource",
      "scoreHistory",
      "scores",
      "reportGrowth",
      "domainStrengths",
      "evidence",
      "accommodations",
      prompts(
        "record",
        "Team record (enter from your school's official process)",
        ["The question the team is answering", ""],
        ["Criteria from your official source (copy them here; this sheet does not supply them)", ""],
        ["What the verified results and classroom evidence show, in the team's words", ""],
        ["What the team decided and who recorded it", ""],
        ["Next review date", ""],
      ),
      "reportNotes",
      "reportLimits",
    ],
    rest: { audience: "Team", off: ["accommodations"], process: ["process"] },
  },
]);
