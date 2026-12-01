// Group and aggregate sections for the Document Studio. Group sections (teacher documents) may list names; the
// aggregate sections (leadership documents) never do, and report no group of fewer than MIN_GROUP students.
import { classSummary, comparableSteps, quartiles } from "./interpret.js";
import { classFindings } from "./planner.js";
import { bandForGrade, supportLevelFor } from "./practice.js";
import { ASSESSMENTS, DOMAINS, LEVEL_WORDS } from "./rules.js";
import {
  addDays,
  CALL,
  clip,
  FIELD,
  H,
  isNum,
  isoDate,
  latestOf,
  MIN_GROUP,
  P,
  SUPPRESSED,
  TBL,
  UL,
  verifiedView,
} from "./doc-ast.js";

const f1 = (x) => (isNum(x) ? x.toFixed(1) : "—");
const median = (xs) => quartiles(xs.filter(isNum))?.median ?? null;
const groupLabel = (g) =>
  `${ASSESSMENTS[g.type].short} ${g.year}, ${g.grade == null ? "grade not recorded" : `grade ${g.grade}`}`;

/** Domains ranked by how many students have them as a lower reported domain: [{ domain, items, n, level }]. */
export function focusOfGroup(ctx) {
  return classFindings(ctx.students.map(verifiedView))
    .map((d) => ({
      domain: d.domain,
      items: d.items,
      n: d.items.length,
      level: median(d.items.map((i) => i.finding.level)),
    }))
    .sort((a, b) => b.n - a.n || DOMAINS.indexOf(a.domain) - DOMAINS.indexOf(b.domain));
}
/** The grade band most students' latest results fall in. */
export function bandOfGroup(ctx) {
  const tally = new Map();
  for (const s of ctx.students) {
    const r = latestOf(s);
    if (r) tally.set(bandForGrade(r.grade), (tally.get(bandForGrade(r.grade)) || 0) + 1);
  }
  return [...tally.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "3-5";
}

const profileRows = (ctx, suppress) =>
  classSummary(ctx.students.map(verifiedView)).groups.map((g) => {
    const recs = g.records.map((x) => x.record);
    if (suppress && recs.length < MIN_GROUP)
      return [groupLabel(g), "Fewer than 10", "—", "—", "—", "—", "—"];
    const at = (d) =>
      f1(
        median(
          recs.map((r) => (d === "Overall" ? r.composites.Overall.level : r.domains[d].level)),
        ),
      );
    return [groupLabel(g), String(recs.length), ...DOMAINS.map(at), at("Overall")];
  });
const PROFILE_HEAD = [
  "Assessment and tested grade",
  "Students",
  "Listening",
  "Speaking",
  "Reading",
  "Writing",
  "Overall",
];
const LEVEL_NOTE =
  "Median proficiency levels. WIDA levels are grade-specific, so each row is one tested grade and cut-score version. Levels are never averaged into a composite.";

export const GROUP_SECTIONS = {
  groupProfile: {
    title: "Group profile",
    build(ctx) {
      const rows = profileRows(ctx, false);
      if (!rows.length) return [P("No verified results are on file for these students.")];
      return [
        TBL("Median levels by assessment and tested grade", PROFILE_HEAD, rows),
        P(LEVEL_NOTE, { note: true }),
      ];
    },
  },
  groupRoster: {
    title: "Roster with latest verified levels",
    build(ctx) {
      const rows = [...ctx.students]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((s) => {
          const r = latestOf(s);
          return r
            ? [
                s.name,
                String(r.grade ?? "—"),
                ...DOMAINS.map((d) => f1(r.domains[d].level)),
                f1(r.composites.Overall.level),
              ]
            : [s.name, "—", "No verified result", "", "", "", ""];
        });
      return [
        TBL(
          "Latest verified official levels",
          ["Student", "Tested grade", ...DOMAINS, "Overall"],
          rows,
        ),
        P("Levels are grade-specific. Compare students only within the same tested grade.", {
          note: true,
        }),
      ];
    },
  },
  groupFocus: {
    title: "Students by focus domain",
    build(ctx) {
      const focus = focusOfGroup(ctx);
      if (!focus.length)
        return [P("No domain levels are on file, so no focus groups are suggested.")];
      return [
        P(
          "Each student appears under the two domains reported lowest in their own profile. Groups are a starting point and change as classroom evidence comes in.",
          { note: true },
        ),
        ...focus.map((d) =>
          P(d.items.map((i) => i.student.name).join(", "), {
            label: `${d.domain} (${d.n} student${d.n === 1 ? "" : "s"}, median level ${f1(d.level)})`,
          }),
        ),
        FIELD(
          "notes",
          "Grouping notes",
          "",
          "Group names, who meets when, and what you will change after the next evidence.",
        ),
      ];
    },
  },
  groupingTable: {
    title: "Flexible grouping roster",
    build(ctx) {
      const rows = ctx.students
        .map((s) => {
          const r = latestOf(s);
          const ranked = r
            ? DOMAINS.filter((d) => isNum(r.domains[d].level)).sort(
                (a, b) => r.domains[a].level - r.domains[b].level,
              )
            : [];
          const d = ranked[0];
          return d
            ? [
                s.name,
                String(r.grade ?? "—"),
                d,
                f1(r.domains[d].level),
                supportLevelFor(r.domains[d].level),
                `${d} group`,
                "",
              ]
            : [s.name, "—", "No verified result", "—", "—", "", ""];
        })
        .sort((a, b) => a[5].localeCompare(b[5]) || a[0].localeCompare(b[0]));
      return [
        TBL(
          "Flexible groups",
          ["Student", "Tested grade", "Focus domain", "Level", "Support level", "Group", "Notes"],
          rows,
        ),
        P(
          "Support level is the Language Page choice that fits the reported level: A gives the most help, C the least. Groups are flexible: review after each cycle.",
          { note: true },
        ),
      ];
    },
  },
  schedule: {
    title: "Six-week evidence schedule",
    build(ctx) {
      const focus = focusOfGroup(ctx);
      const order = focus.length ? focus.map((d) => d.domain) : [...DOMAINS];
      const rows = Array.from({ length: 6 }, (_, w) => {
        const d = order[w % order.length];
        const hit = focus.find((x) => x.domain === d);
        const gather =
          hit?.items[0]?.finding.gather.replace(/^Collect /, "") || "a short task for this domain";
        return [
          `Week ${w + 1}`,
          isoDate(addDays(ctx.today, 7 * w)),
          d,
          gather,
          hit ? String(hit.n) : "",
          "",
          "",
        ];
      });
      return [
        TBL(
          "Evidence to collect, by week",
          ["Week", "Week of", "Domain", "Evidence to collect", "Students", "Done", "Notes"],
          rows,
        ),
      ];
    },
  },
  groupEvidence: {
    title: "Classroom evidence recorded",
    build(ctx) {
      const entries = ctx.students.flatMap((s) =>
        Array.isArray(ctx.state.evidence[s.id]) ? ctx.state.evidence[s.id] : [],
      );
      const rows = DOMAINS.map((d) => {
        const mine = entries.filter((e) => e.domain === d);
        const who = new Set(
          ctx.students
            .filter((s) => (ctx.state.evidence[s.id] || []).some((e) => e.domain === d))
            .map((s) => s.id),
        );
        return [d, String(mine.length), String(who.size)];
      });
      return [
        CALL(
          "Classroom evidence, not an ACCESS score. Counts only; nothing here is combined with scores.",
        ),
        TBL("Evidence entries by domain", ["Domain", "Entries", "Students with an entry"], rows),
      ];
    },
  },
};

const cell = (n) => (n < MIN_GROUP ? "Fewer than 10" : String(n));
const tooSmall = (ctx) => ctx.students.length < MIN_GROUP;
const smallNote = () =>
  P("The students in this workspace number fewer than 10, so no aggregate is reported.");

export const AGG_SECTIONS = {
  aggOverview: {
    title: "Overview",
    build(ctx) {
      if (tooSmall(ctx))
        return [
          CALL(
            "Fewer than 10 students are included, so this aggregate document reports no counts or groups. Choose a larger group.",
            "warn",
          ),
        ];
      const views = ctx.students.map(verifiedView);
      const sum = classSummary(views);
      const shown = sum.groups.filter((g) => g.records.length >= MIN_GROUP).length;
      return [
        TBL(
          "Overview",
          ["Measure", "Value"],
          [
            ["Students included", String(sum.total)],
            ["Students with a verified official result", cell(sum.total - sum.missing)],
            ["Groups reported (10 or more students)", String(shown)],
            ["Groups suppressed (fewer than 10 students)", String(sum.groups.length - shown)],
          ],
        ),
        P(
          "This summarizes only the students in this workspace. It is not a school or district total.",
          { note: true },
        ),
      ];
    },
  },
  aggDistribution: {
    title: "Results by assessment and tested grade",
    build(ctx) {
      if (tooSmall(ctx)) return [smallNote()];
      const rows = profileRows(ctx, true).map((r) =>
        r[1] === "Fewer than 10" ? [r[0], SUPPRESSED, "—", "—", "—", "—", "—"] : r,
      );
      return [TBL("Median levels by group", PROFILE_HEAD, rows), P(LEVEL_NOTE, { note: true })];
    },
  },
  aggGrowth: {
    title: "Growth between comparable results",
    build(ctx) {
      if (tooSmall(ctx)) return [smallNote()];
      const by = new Map();
      for (const s of ctx.students) {
        const step = comparableSteps(verifiedView(s))
          .filter((x) => x.levelsComparable)
          .at(-1);
        if (!step) continue;
        const key = `${ASSESSMENTS[step.to.assessmentType].short} ${step.from.academicYear} to ${step.to.academicYear}, grade ${step.to.grade}`;
        if (!by.has(key)) by.set(key, []);
        by.get(key).push(step);
      }
      if (!by.size)
        return [
          P(
            "Cohort growth cannot be computed. No student has two verified results of the same assessment, tested grade, scale and cut-score version. WIDA levels are grade-specific and are not compared across grades or across the 2025-26 scale reset.",
          ),
        ];
      const rows = [...by.entries()].map(([label, steps]) => {
        if (steps.length < MIN_GROUP) return [label, SUPPRESSED, "—", "—", "—", "—", "—"];
        const at = (k) => {
          const v = median(steps.map((x) => x.rows.find((r) => r.key === k)?.levelChange));
          return isNum(v) ? `${v > 0 ? "+" : ""}${v.toFixed(1)}` : "—";
        };
        return [label, String(steps.length), ...DOMAINS.map(at), at("Overall")];
      });
      return [
        TBL(
          "Median observed change in level",
          ["Comparison", "Students", ...DOMAINS, "Overall"],
          rows,
        ),
        P(
          "Observed differences between two results are not a trend, and levels are not equal steps. Groups under 10 are suppressed.",
          { note: true },
        ),
      ];
    },
  },
  aggPriorities: {
    title: "Domains most often a lower reported domain",
    build(ctx) {
      if (tooSmall(ctx)) return [smallNote()];
      const rows = focusOfGroup(ctx).map((d) => [d.domain, cell(d.n)]);
      if (!rows.length) return [P("No domain levels are on file.")];
      return [
        TBL(
          "Students with this domain among their two lowest reported",
          ["Domain", "Students"],
          rows,
        ),
        P(
          "Counts under 10 are not shown. This is a prompt for instructional planning, not a label for any student.",
          { note: true },
        ),
      ];
    },
  },
  aggImplementation: {
    title: "Classroom evidence recorded in the last 30 days",
    build(ctx) {
      if (tooSmall(ctx)) return [smallNote()];
      const since = addDays(ctx.today, -30).getTime();
      const recent = (s, d) =>
        (Array.isArray(ctx.state.evidence[s.id]) ? ctx.state.evidence[s.id] : []).some(
          (e) => Date.parse(e.date) >= since && (!d || e.domain === d),
        );
      const rows = [
        ["Any domain", cell(ctx.students.filter((s) => recent(s)).length)],
        ...DOMAINS.map((d) => [d, cell(ctx.students.filter((s) => recent(s, d)).length)]),
      ];
      return [
        CALL(
          "Classroom evidence, not an ACCESS score. These counts show how much evidence teachers entered in the studio, not how much was collected elsewhere.",
        ),
        TBL("Students with at least one evidence entry", ["Domain", "Students"], rows),
      ];
    },
  },
  aggDiscussion: {
    title: "Questions for discussion",
    build() {
      return [
        UL([
          "Which domains come up most often, and how much instructional time already goes to them?",
          "Where is classroom evidence missing, and what would make it easier to collect?",
          "What do teachers say they need to plan and teach the next cycle?",
          "What should we look at again next term?",
        ]),
        FIELD(
          "notes",
          "Discussion notes and decisions",
          clip(""),
          "Record what was discussed. This studio sets no policy.",
        ),
      ];
    },
  },
};

