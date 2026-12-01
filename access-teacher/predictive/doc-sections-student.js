// Student sections of the Document Studio section library: scores, strengths, growth, focus, supports, practice,
// evidence, goals, notes and the planning sections that also serve groups. Pure builders returning AST blocks.
import {
  absUrl,
  addDays,
  CALL,
  clip,
  FIELD,
  H,
  isNum,
  isoDate,
  latestOf,
  longDate,
  officialRecs,
  OL,
  P,
  PB,
  recLabel,
  TBL,
  UL,
  verifiedView,
} from "./doc-ast.js";
import { AGG_SECTIONS, bandOfGroup, focusOfGroup, GROUP_SECTIONS } from "./doc-sections-group.js";
import {
  COMMON,
  DOMAIN_NAME,
  domainLabel,
  FAMILY,
  LEVEL_TEXT,
  levelText,
  TERMS,
} from "./doc-strings.js";
import { comparableSteps, domainProfile, guidanceFor, levelName } from "./interpret.js";
import { findingsFor, hrefOf, RESOURCES, titleOf } from "./planner.js";
import { activitiesFor, bandForGrade, practicePlan } from "./practice.js";
import {
  ASSESSMENTS,
  COMPOSITE_INFO,
  COMPOSITES,
  DOMAINS,
  levelComparable,
  LEVEL_WORDS,
  SCALE_WORDS,
  SOURCES,
  whyNotComparable,
} from "./rules.js";
import { TEMPLATE_BY_ID } from "./doc-templates.js";

const f1 = (x) => (isNum(x) ? x.toFixed(1) : "—");
const lvText = (sc) => (sc.status === "not-assessed" ? "Not assessed" : f1(sc.level));
const sign = (x) => `${x > 0 ? "+" : ""}${x.toFixed(1)}`;
const shortVersions = (r) =>
  `${r.scaleVersion.match(/\d{4}/)?.[0] || "MODEL"} scale, ${r.levelVersion.replace("-", " ")}`;
const NO_RESULT =
  "No verified official ACCESS results are on file for this student. Add or verify a result before using the score sections.";

/** Language domains a section covers: the teacher's choice, an explicit list, or the lowest reported. */
function focusDomains(ctx, opt = {}) {
  const rec = ctx.student ? latestOf(ctx.student) : null;
  const group = ctx.student ? null : focusOfGroup(ctx);
  const levelOf = (d) =>
    rec ? rec.domains[d].level : (group?.find((x) => x.domain === d)?.level ?? null);
  let list;
  if (ctx.domain) list = [ctx.domain];
  else if (opt.domains) list = opt.domains;
  else if (rec) list = findingsFor(rec).map((f) => f.domain);
  else list = (group || []).slice(0, 2).map((x) => x.domain);
  if (!list.length) list = ["Speaking", "Writing"];
  return list.map((domain) => ({
    domain,
    level: levelOf(domain),
    g: guidanceFor(levelOf(domain) ?? 3),
  }));
}
/** The first language function for a reported level, e.g. "describe" ("describe, sequence, compare..."). */
const focusVerb = (level) => (guidanceFor(level ?? 3).functions.split(",")[0] || "explain").trim();
const who = (ctx) => (ctx.student ? "The student" : "Students");

const evidenceRows = (ctx) =>
  (Array.isArray(ctx.state.evidence[ctx.student?.id]) ? ctx.state.evidence[ctx.student.id] : [])
    .map((e) => {
      const sc = e.rubric?.scores;
      const parts =
        sc && typeof sc === "object"
          ? Array.isArray(sc)
            ? sc.map(String)
            : Object.entries(sc).map(([k, v]) => `${k}: ${v}`)
          : sc != null
            ? [String(sc)]
            : [];
      return [
        clip(e.date, 20),
        clip(e.domain, 20),
        clip(e.kind, 40),
        clip([e.rubric?.id, parts.join(", ")].filter(Boolean).join(": "), 120),
        clip(e.note),
      ];
    })
    .sort((a, b) => a[0].localeCompare(b[0]));

const link = (ctx, id) => {
  const href = hrefOf(id);
  return href ? { text: titleOf(id), href: absUrl(ctx, href) } : null;
};

export const STUDENT_SECTIONS = {
  scores: {
    title: "Verified ACCESS scores",
    build(ctx) {
      const recs = officialRecs(ctx.student);
      const rec = recs.at(-1);
      if (!rec) return [P(NO_RESULT)];
      const prev = recs.at(-2);
      const why = prev && !levelComparable(prev, rec) ? whyNotComparable(prev, rec, "level") : null;
      const hidden = ctx.student.official.length + ctx.student.interim.length - recs.length;
      const sc = (x) => (isNum(x.scale) ? String(x.scale) : "—");
      return [
        P(`${ASSESSMENTS[rec.assessmentType].label}, school year ${rec.academicYear}`, {
          label: "Assessment",
        }),
        P(
          `${rec.administrationDate || "not recorded"}; tested grade ${rec.grade ?? "not recorded"}`,
          { label: "Date and grade" },
        ),
        P(`${SCALE_WORDS[rec.scaleVersion]}; ${LEVEL_WORDS[rec.levelVersion]}`, {
          label: "Scale and levels",
        }),
        TBL(
          "Verified official scores",
          ["Score", "Proficiency level", "Level name", "Scale score"],
          [
            ...DOMAINS.map((d) => [
              d,
              lvText(rec.domains[d]),
              levelName(rec.domains[d].level),
              sc(rec.domains[d]),
            ]),
            ...COMPOSITES.filter(
              (c) => isNum(rec.composites[c].level) || isNum(rec.composites[c].scale),
            ).map((c) => [
              `${COMPOSITE_INFO[c].label} (composite)`,
              lvText(rec.composites[c]),
              levelName(rec.composites[c].level),
              sc(rec.composites[c]),
            ]),
          ],
        ),
        why
          ? CALL(`Levels are not comparable with the earlier result (${recLabel(prev)}). ${why}`)
          : null,
        P(
          "WIDA proficiency levels are grade-specific. Levels are never averaged to make a composite; composites shown here are reported scores.",
          { note: true },
        ),
        hidden > 0
          ? P(
              `${hidden} other result${hidden === 1 ? "" : "s"} on file ${hidden === 1 ? "is" : "are"} not shown because ${hidden === 1 ? "it is" : "they are"} unverified or interim (MODEL).`,
              { note: true },
            )
          : null,
      ].filter(Boolean);
    },
  },
  scoreHistory: {
    title: "Verified results over time",
    build(ctx) {
      const recs = officialRecs(ctx.student);
      if (!recs.length) return [P(NO_RESULT)];
      const bad = comparableSteps(verifiedView(ctx.student)).filter((s) => !s.levelsComparable);
      return [
        TBL(
          "Verified official results",
          [
            "Year and date",
            "Grade",
            "Assessment",
            "Scale and levels",
            "Listening",
            "Speaking",
            "Reading",
            "Writing",
            "Overall",
          ],
          recs.map((r) => [
            `${r.academicYear}${r.administrationDate ? ` (${r.administrationDate})` : ""}`,
            String(r.grade ?? "—"),
            ASSESSMENTS[r.assessmentType].short,
            shortVersions(r),
            ...DOMAINS.map((d) => lvText(r.domains[d])),
            lvText(r.composites.Overall),
          ]),
        ),
        bad.length
          ? UL(
              bad.map(
                (s) =>
                  `${recLabel(s.from)} to ${recLabel(s.to)}: levels are not compared. ${s.why}`,
              ),
            )
          : null,
        P(
          "Levels from different grades, scales or cut-score versions are not on one scale and are not compared.",
          { note: true },
        ),
      ].filter(Boolean);
    },
  },
  scoreMeaning: {
    title: "What the scores mean",
    build(ctx) {
      return [
        TBL(
          "The six proficiency levels",
          ["Level", "Name", "In plain words"],
          [1, 2, 3, 4, 5, 6].map((n) => [String(n), LEVEL_TEXT[n].en[0], LEVEL_TEXT[n].en[1]]),
        ),
        UL(
          COMPOSITES.map(
            (c) =>
              `${COMPOSITE_INFO[c].label} (${COMPOSITE_INFO[c].parts}): ${COMPOSITE_INFO[c].means}`,
          ),
        ),
        UL([
          "A level is grade-specific. The decimal shows how far into the level a student is.",
          "Scale scores compare only on the same scale. ACCESS reset its scale in 2025-26.",
          "Every score has measurement error. Small differences may not be real differences.",
        ]),
        P("WIDA ACCESS Interpretive Guide for Score Reports", { href: SOURCES.interpretiveGuide }),
      ];
    },
  },
  domainStrengths: {
    title: "Strengths across the four domains",
    build(ctx) {
      const rec = latestOf(ctx.student);
      if (!rec) return [P(NO_RESULT)];
      const prof = domainProfile(rec);
      const reported = DOMAINS.filter((d) => isNum(rec.domains[d].level));
      let lead = prof.text;
      if (prof.strength && prof.gap > 0) {
        lead = `Relative strength: ${prof.strength} (level ${f1(rec.domains[prof.strength].level)}). Next focus: ${prof.need} (level ${f1(rec.domains[prof.need].level)}).`;
        if (prof.basis !== "scale" ? prof.gap < 1 : !prof.clear)
          lead +=
            " The difference is small or within measurement error; confirm it with classroom evidence.";
      }
      return [
        P(lead),
        UL(
          reported.map(
            (d) =>
              `${d}: level ${f1(rec.domains[d].level)} (${levelName(rec.domains[d].level)}). ${levelText(rec.domains[d].level, "en")[1]}`,
          ),
        ),
      ];
    },
  },
  growth: {
    title: "Growth between comparable results",
    build(ctx) {
      const steps = comparableSteps(verifiedView(ctx.student));
      if (!steps.length)
        return [
          P(
            officialRecs(ctx.student).length < 2
              ? "Growth cannot be computed: fewer than two verified official results are on file, so there is no change to report."
              : "Growth cannot be computed: no two verified results are of the same assessment family.",
          ),
        ];
      const out = steps.flatMap((s) => {
        const cap = `${recLabel(s.from)} to ${recLabel(s.to)}`;
        if (s.levelsComparable)
          return [
            TBL(
              cap,
              ["Score", "Before", "After", "Observed change"],
              s.rows.map((r) => [
                r.key,
                f1(r.from.level),
                f1(r.to.level),
                r.levelChange == null
                  ? "—"
                  : `${sign(r.levelChange)}${r.beyondError === false ? " (within measurement error)" : ""}`,
              ]),
            ),
          ];
        const scale = s.scalesComparable ? s.rows.filter((r) => r.scaleChange != null) : [];
        return [
          P(`${cap}: levels are not compared. ${s.why}`),
          scale.length
            ? TBL(
                `${cap}, scale scores`,
                ["Score", "Before", "After", "Observed change"],
                scale.map((r) => [
                  r.key,
                  String(r.from.scale),
                  String(r.to.scale),
                  `${r.scaleChange > 0 ? "+" : ""}${r.scaleChange}${r.beyondError === false ? " (within measurement error)" : ""}`,
                ]),
              )
            : null,
        ].filter(Boolean);
      });
      return [
        ...out,
        P(
          "Changes are observed differences between two reported results. With two results there is no trend, and proficiency levels are not equal steps.",
          { note: true },
        ),
      ];
    },
  },
  priorities: {
    title: "Instructional focus",
    build(ctx) {
      const fs = findingsFor(latestOf(ctx.student));
      if (!fs.length)
        return [
          P(
            "No domain levels are on file, so no focus is suggested. Add verified results or collect classroom evidence first.",
          ),
        ];
      return [
        ...fs.map((f) =>
          P(
            `${f.gather} First move: model how to ${focusVerb(f.level)} with a think-aloud.`,
            { label: `${f.domain} (level ${f1(f.level)})` },
          ),
        ),
        FIELD(
          "focus",
          "Agreed instructional focus",
          `Next focus: ${fs.map((f) => f.domain.toLowerCase()).join(" and ")}. Gather classroom evidence before changing the plan.`,
        ),
      ];
    },
  },
  supports: {
    title: "Supports to try",
    build(ctx, opt) {
      return [
        ...focusDomains(ctx, opt).flatMap(({ domain, g }) => [
          P("", { label: domain }),
          UL([
            `Sentence supports: ${g.sentence}`,
            `Vocabulary: ${g.vocabulary}`,
            `Talk and discourse: ${g.discourse}`,
          ]),
        ]),
        P(
          "Starting points by reported level, informed by WIDA proficiency level descriptors. They are not a prescription; confirm with classroom evidence.",
          { note: true },
        ),
        FIELD("extra", "Additional supports (teacher entered)", ""),
      ];
    },
  },
  languageObjectives: {
    title: "Language objectives",
    build(ctx, opt) {
      return focusDomains(ctx, opt).map(({ domain, g }) =>
        FIELD(
          `obj-${domain}`,
          `Language objective: ${domain}`,
          `${who(ctx)} will ${g.functions} during [content task], using ${g.sentence}.`,
          "Replace [content task] with this lesson's task.",
        ),
      );
    },
  },
  successCriteria: {
    title: "Success criteria",
    build(ctx, opt) {
      const I = ctx.student ? "I can" : "Students can";
      const line = {
        Listening: (g) => `${I} ${g.functions} after listening.`,
        Reading: (g) => `${I} ${g.functions} using the text.`,
        Speaking: (g) => `${I} ${g.speaking}.`,
        Writing: (g) => `${I} ${g.writing}.`,
      };
      return focusDomains(ctx, opt).flatMap(({ domain, g }) => [
        FIELD(`crit-${domain}`, `Success criteria: ${domain}`, line[domain](g)),
        FIELD(
          `look-${domain}`,
          `What to look for: ${domain}`,
          g.discourse.charAt(0).toUpperCase() + g.discourse.slice(1) + ".",
        ),
      ]);
    },
  },
  activities: {
    title: "Practice activities",
    build(ctx) {
      const item = (d, a) => ({
        text: `${d}: ${a.title}${a.why ? `. ${a.why}` : ""}`,
        href: absUrl(ctx, a.href),
      });
      let items;
      if (ctx.student) {
        const rec = latestOf(ctx.student);
        if (ctx.domain)
          items = activitiesFor(
            ctx.domain,
            rec?.domains[ctx.domain].level ?? null,
            bandForGrade(rec?.grade),
            3,
          ).map((a) => item(ctx.domain, a));
        else items = practicePlan(rec).flatMap((p) => p.activities.map((a) => item(p.domain, a)));
      } else {
        const band = bandOfGroup(ctx);
        items = focusDomains(ctx).flatMap(({ domain, level }) =>
          activitiesFor(domain, level, band, 3).map((a) => item(domain, a)),
        );
        items.push(...activitiesFor("Vocabulary", null, band, 2).map((a) => item("Vocabulary", a)));
      }
      return items.length
        ? [
            UL(items),
            P(
              "Links open Language Page activities for the grade band. They carry no student information.",
              { note: true },
            ),
          ]
        : [P("No matching Language Page activities were found for this domain and grade band.")];
    },
  },
  resources: {
    title: "Resources",
    build(ctx) {
      const ids = [
        ...new Set([
          ...focusDomains(ctx).flatMap((d) => RESOURCES[d.domain].slice(0, 3)),
          ...RESOURCES.Teacher,
        ]),
      ];
      return [
        UL([
          ...ids.map((id) => link(ctx, id)).filter(Boolean),
          { text: "WIDA: ACCESS scores and reports", href: SOURCES.scores },
          { text: "WIDA language charts", href: SOURCES.languageCharts },
        ]),
        P("These links carry no student information.", { note: true }),
      ];
    },
  },
  formativeAssessment: {
    title: "Checking progress",
    build(ctx) {
      const fs = ctx.student
        ? findingsFor(latestOf(ctx.student)).map((f) => [
            f.domain,
            f.gather.replace(/^Collect /, ""),
          ])
        : focusOfGroup(ctx)
            .slice(0, 3)
            .map((d) => [d.domain, d.items[0].finding.gather.replace(/^Collect /, "")]);
      if (!fs.length)
        return [
          P("No domain levels are on file. Choose a domain and a short task to collect evidence."),
        ];
      return [
        TBL(
          "Evidence to collect",
          ["Domain", "Evidence to collect", "Date", "Result"],
          fs.map(([d, g]) => [d, g, "", ""]),
        ),
      ];
    },
  },
  evidence: {
    title: "Classroom evidence",
    build(ctx) {
      const rows = evidenceRows(ctx);
      return [
        CALL(
          "Classroom evidence, not an ACCESS score. It is shown separately from the scores and never combined with them.",
        ),
        rows.length
          ? TBL("Classroom evidence", ["Date", "Domain", "Kind", "Rubric and scores", "Note"], rows)
          : P("No classroom evidence has been recorded in the studio for this student yet."),
      ];
    },
  },
  evidenceCollect: {
    title: "Collect new evidence",
    build() {
      return [
        TBL(
          "New evidence",
          ["Date", "Domain", "Task or prompt", "Criteria or rubric", "Result", "Notes"],
          DOMAINS.flatMap((d) => [
            ["", d, "", "", "", ""],
            ["", d, "", "", "", ""],
          ]),
        ),
      ];
    },
  },
  goals: {
    title: "Goals",
    build(ctx) {
      const list = (ctx.state.goals[ctx.student?.id] || []).slice(-3);
      if (!list.length) return [FIELD("goal", "Goal", "", "Add a goal here or in the Goals tool.")];
      return list.flatMap((g, i) =>
        [
          FIELD(`goal-${i}`, `Goal (${clip(g.domain, 20)})`, clip(g.teacher, 300)),
          g.student ? FIELD(`kid-${i}`, "In the student's words", clip(g.student, 200)) : null,
        ].filter(Boolean),
      );
    },
  },
  studentVoice: {
    title: "In my words",
    build(ctx) {
      const goal = (ctx.state.goals[ctx.student?.id] || []).at(-1);
      return [
        ["good", "I am good at"],
        ["better", "I want to get better at"],
      ]
        .map(([id, label]) => FIELD(id, label, "", "The student answers first."))
        .concat([
          FIELD("goal", "My goal", clip(goal?.student, 200)),
          FIELD("do", "What I will do this week", ""),
          FIELD("know", "How I will know it is working", ""),
        ]);
    },
  },
  teacherNotes: {
    title: "Teacher notes",
    build(ctx) {
      return [
        FIELD(
          "notes",
          "Teacher notes",
          clip(ctx.state.notes[ctx.student ? `student:${ctx.student.id}` : "class"], 1200),
        ),
      ];
    },
  },
  accommodations: {
    title: "Documented accommodations",
    build() {
      return [
        FIELD(
          "acc",
          "Documented accommodations",
          "",
          "Enter only what is written in the student's official plan. This studio never infers accommodations, disability or IEP status from a language score.",
        ),
      ];
    },
  },
  limitations: {
    title: "Limits of this data",
    build(ctx) {
      const items = [
        "Scores come from verified official ACCESS results entered or imported on this device. Unverified results and interim (MODEL) results are not used.",
        "A score is one measure on one day. Levels are grade-specific and are not averaged.",
        "Growth appears only between results on the same assessment, scale and cut-score version, in the same tested grade for levels.",
        "Classroom evidence is kept separate from ACCESS scores.",
      ];
      const f =
        ctx.forecast && ctx.student
          ? ["Listening", "Speaking", "Reading", "Writing", "Overall"].some(
              (k) => ctx.forecast(ctx.student, k, null)?.numbers,
            )
          : false;
      if (f)
        items.push(
          "A validated forecast range exists for this student in the Forecasts view. It is not a placement or exit decision and is not used in this document.",
        );
      return [UL(items)];
    },
  },
  vocabularyPlan: {
    title: "Academic vocabulary plan",
    build(ctx) {
      const g = focusDomains(ctx)[0].g;
      return [
        FIELD(
          "words",
          "Content topic and words to teach (teacher entered)",
          "",
          "Choose general academic and topic words students will use in talk and writing.",
        ),
        OL([
          "Preview four to six words with a picture, gesture or the home language.",
          "Say each word, then use it in a sentence frame.",
          "Use the words in a speaking task, then a writing task.",
          "Review at the start of the next session; retire words students use on their own.",
        ]),
        FIELD(
          "support",
          "Vocabulary support for this group",
          g.vocabulary.charAt(0).toUpperCase() + g.vocabulary.slice(1) + ".",
        ),
      ];
    },
  },
  weeklyPlan: {
    title: "Week at a glance",
    build(ctx) {
      const [a, b = a] = focusDomains(ctx);
      const fn = (x) => x.g.functions.split(",")[0].trim();
      return [
        [
          "Monday",
          `Introduce ${a.domain.toLowerCase()}: model how to ${fn(a)} with a think-aloud, then offer ${a.g.sentence}.`,
        ],
        [
          "Tuesday",
          `Practice ${a.domain.toLowerCase()}: a partner or small-group task with specific feedback.`,
        ],
        [
          "Wednesday",
          `Introduce ${b.domain.toLowerCase()}: model how to ${fn(b)}, then offer ${b.g.sentence}.`,
        ],
        [
          "Thursday",
          `Practice ${b.domain.toLowerCase()}: a task with feedback, then a second attempt.`,
        ],
        [
          "Friday",
          `Check: an independent transfer task in ${a.domain.toLowerCase()} or ${b.domain.toLowerCase()}; record the evidence.`,
        ],
      ].map(([day, text]) => FIELD(day.toLowerCase(), day, text));
    },
  },
  scaffoldGuide: {
    title: "Scaffolds by reported level",
    build() {
      const bands = [
        ["Below 2.5", 1.5],
        ["2.5 to 3.4", 3],
        ["3.5 to 4.9", 4.5],
        ["5.0 and above", 5.5],
      ];
      return [
        TBL(
          "Starting points by reported level",
          ["Level", "Language functions", "Sentence supports", "Vocabulary", "Speaking", "Writing"],
          bands.map(([label, lv]) => {
            const g = guidanceFor(lv);
            return [label, g.functions, g.sentence, g.vocabulary, g.speaking, g.writing];
          }),
        ),
        P(
          "Informed by WIDA proficiency level descriptors. These are starting points, not a prescription.",
          { note: true },
        ),
      ];
    },
  },
  meetingAgenda: {
    title: "Agenda",
    build(ctx, opt) {
      return [
        OL(
          opt.items || [
            "Welcome and purpose",
            "What the data shows",
            "Decisions",
            "Actions, owners and dates",
            "Next meeting",
          ],
        ),
        FIELD("decisions", "Decisions and actions (who, what, by when)", ""),
      ];
    },
  },
  questionsForTeam: {
    title: "Questions for the team",
    build(ctx, opt) {
      return [
        UL(opt.items || ["What do we know?", "What do we still need to find out?"]),
        FIELD("answers", "What we heard", ""),
      ];
    },
  },
  prompts: {
    title: "Notes",
    build(ctx, opt) {
      return (opt.fields || []).map(([label, text, hint], i) =>
        FIELD(`p${i}`, label, text || "", hint || ""),
      );
    },
  },
  followUpDate: {
    title: { en: "Follow-up", es: "Seguimiento" },
    build(ctx) {
      if (ctx.lang === "es" || ctx.fam) {
        const F = FAMILY[ctx.lang];
        return [FIELD("date", F.followUp, longDate(addDays(ctx.today, 14), ctx.lang))];
      }
      return [
        FIELD(
          "date",
          "Follow-up date",
          isoDate(addDays(ctx.today, 21)),
          "A suggested date three weeks out. Change it to fit your schedule.",
        ),
      ];
    },
  },
};

