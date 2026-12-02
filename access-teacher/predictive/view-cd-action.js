// Class data > Action Plan, Student cards, What-if lab, Teacher guide and the Save-and-share panel (CSV and report;
// project files live in the importer). Every string is a text node (dom.js h()); files are built in the browser and nothing is sent anywhere.
import { clamp, pct } from "./cd-core.js";
import { actionPlanData, planContext, studentCardData, whatIf } from "./cd-plan.js";
import { buildCSV, buildPortableReportHTML } from "./cd-plan-files.js";
import { buildActionPlanText, buildGroupsText, buildSummaryText } from "./cd-plan-text.js";
import { h, table } from "./dom.js";
import { actionBar, noClassData, privacyNote } from "./view-cd-io.js";
import { sectionHead } from "./view-common.js";

const ctxOf = (ws) => planContext(ws.cd, ws.cdData(), ws.students || []);
const card = (title, lead, ...kids) =>
  h(
    "section",
    { class: "pi-card cd-card" },
    h("h3", {}, title),
    lead ? h("p", { class: "cd-lead" }, lead) : null,
    ...kids,
  );
const stamp = () => new Date().toISOString().slice(0, 10);

export function renderClassSavePanel(ws) {
  const ctx = ctxOf(ws);
  return card(
    "Save and share",
    "Export for meetings, spreadsheets or a backup. Files are made in this browser and are not uploaded.",
    privacyNote(),
    actionBar(ws, [
      { label: "Copy summary", copy: () => buildSummaryText(ctx), done: "Summary copied." },
      { label: "Copy groups", copy: () => buildGroupsText(ctx), done: "Groups copied." },
      {
        label: "Export report",
        download: () => ({
          name: "class-data-report.html",
          text: buildPortableReportHTML(ctx),
          type: "text/html",
        }),
      },
      {
        label: "Export CSV",
        download: () => ({
          name: `class-data-filtered-records-${stamp()}.csv`,
          text: buildCSV(ctx.data),
          type: "text/csv",
        }),
      },
    ]),
    h(
      "p",
      { class: "cd-hint" },
      "To keep your scores, column choices and plans between devices, save a project file under Import / manage class data.",
    ),
  );
}

export function renderClassActionPlan(ws) {
  if (!ws.cdData().length) return noClassData();
  const ctx = ctxOf(ws);
  const plan = actionPlanData(ctx);
  const stepText = (s) => {
    if (!s.bold) return s.text;
    const [before, ...after] = s.text.split(s.bold);
    return [before, h("strong", {}, s.bold), after.join(s.bold)];
  };
  return h(
    "div",
    { class: "cd-view cd-action" },
    sectionHead(
      "Action Plan",
      "A one-week plan from the analysis: what to reteach, who needs support, and what evidence to collect next.",
    ),
    actionBar(ws, [
      {
        label: "Copy action plan",
        primary: true,
        copy: () => buildActionPlanText(ctx),
        done: "Action plan copied.",
      },
      {
        label: "Export report",
        download: () => ({
          name: "class-data-report.html",
          text: buildPortableReportHTML(ctx),
          type: "text/html",
        }),
      },
    ]),
    h(
      "div",
      { class: "cd-two" },
      h(
        "ol",
        { class: "cd-steps" },
        plan.steps.map((s) =>
          h(
            "li",
            { class: "cd-step" },
            h("span", { class: "cd-step-n", "aria-hidden": "true" }, s.n),
            h("div", {}, h("h3", {}, s.title), h("p", {}, stepText(s))),
          ),
        ),
      ),
      card(
        "Teacher Brief",
        null,
        h("p", { class: "cd-translation" }, h("strong", {}, "Bottom line: "), plan.bottomLine),
        h(
          "ul",
          { class: "cd-moves" },
          plan.moves.map(([lead, text]) => h("li", {}, h("strong", {}, `${lead} `), text)),
        ),
      ),
    ),
    h(
      "div",
      { class: "cd-two" },
      card(
        "Priority Reteach List",
        "Use this to decide the lesson focus.",
        table(
          "Priority reteach list",
          ["Rank", "Standard / Skill", "Average", "Below target", "Records"],
          plan.priorityRows,
        ),
      ),
      card(
        "Small-Group Launch",
        "Flexible groups for the next support cycle.",
        table("Small-group launch", ["Group", "Count", "Teacher move"], plan.groupRows),
      ),
    ),
    renderClassSavePanel(ws),
  );
}

export function renderClassStudentCards(ws) {
  if (!ws.cdData().length) return noClassData();
  const ctx = ctxOf(ws);
  return h(
    "div",
    { class: "cd-view" },
    sectionHead(
      "Student Insight Cards",
      "A fast student-by-student planning view. Bands describe the work to do next, not the child.",
    ),
    privacyNote(),
    h(
      "div",
      { class: "cd-student-grid" },
      ctx.summaries.map((s) => {
        const c = studentCardData(s, ctx.target);
        return h(
          "article",
          { class: "cd-student-card" },
          h("h3", {}, c.student),
          h("p", { class: `cd-tag is-${c.band.id}` }, `${c.band.label} · ${pct(c.avg)}`),
          h("meter", {
            class: "cd-meter",
            min: "0",
            max: "100",
            value: clamp(c.avg, 0, 100),
            "aria-label": `${c.student} average ${pct(c.avg)}`,
          }),
          h("p", {}, h("strong", {}, "Growth: "), c.growth),
          h("p", {}, h("strong", {}, "Focus: "), c.focus),
          h("p", {}, h("strong", {}, "Move: "), c.move),
        );
      }),
    ),
  );
}

export function renderClassWhatIf(ws) {
  if (!ws.cdData().length) return noClassData();
  const w = whatIf(ctxOf(ws));
  const scenario = (tag, value, title, text) =>
    h(
      "div",
      { class: "cd-scenario" },
      h("p", { class: "cd-command-label" }, tag),
      h("p", { class: "cd-scenario-value" }, value),
      h("h3", {}, title),
      h("p", {}, text),
    );
  return h(
    "div",
    { class: "cd-view" },
    sectionHead(
      "What-If Planning Lab",
      "Simple scenarios: what might happen if scores improve, the target rises, or the current trend continues.",
    ),
    h(
      "div",
      { class: "cd-scenarios" },
      scenario(
        "Scenario A",
        pct(w.plus5),
        "If the class improves +5 points",
        `A focused reteach cycle could move the average from ${pct(w.currentAvg)} to ${pct(w.plus5)}.`,
      ),
      scenario(
        "Scenario B",
        pct(w.plus10),
        "If intervention adds +10 points",
        "This is a stretch scenario for students receiving intensive support and repeated feedback.",
      ),
      scenario(
        "Scenario C",
        pct(w.changedTargetProf),
        `If target rises to ${w.newTarget}%`,
        "This shows how many current records would still meet a more rigorous target.",
      ),
    ),
    h(
      "p",
      { class: "cd-translation" },
      h("strong", {}, "Prediction connection: "),
      Number.isFinite(w.projected)
        ? `The trend-based projection is ${pct(w.projected)}. Compare that to the +5 and +10 scenarios to decide whether the next step should be light review, guided reteach, or intensive intervention.`
        : "Add another assessment window to unlock trend-based prediction.",
    ),
    card(
      "Scenario Planning Notes",
      "Copy-ready interpretation for planning.",
      h(
        "ul",
        { class: "cd-moves" },
        [
          [
            "Light review:",
            "Use when the class is near target and the priority standard has a manageable below-target rate.",
          ],
          [
            "Guided reteach:",
            "Use when average performance is below target but many students are close.",
          ],
          [
            "Intensive support:",
            "Use when both average and growth are low, or when the same standard stays below target across assessments.",
          ],
        ].map(([lead, text]) => h("li", {}, h("strong", {}, `${lead} `), text)),
      ),
    ),
  );
}

const GUIDE = [
  [
    "1. Add clean score data",
    "Best columns: Student Name, Score, Standard/Skill, Assessment, Class/Period. CSV or Excel files both work.",
  ],
  [
    "2. Check the column mapping",
    "If the wrong column was picked, remap Student, Score, Standard, Assessment and Class in the data settings.",
  ],
  [
    "3. Start with the Action Plan",
    "It turns the data into a reteach focus, a grouping suggestion and an evidence plan.",
  ],
  [
    "4. Use the deeper analysis carefully",
    "Prediction, correlation, subgroup and reliability checks are planning signals. Confirm them with student work.",
  ],
  [
    "5. Add supplemental data",
    "Attendance, missing work, an intervention group or tutoring minutes can feed correlation and subgroup analysis. ACCESS levels from the roster join in by student name.",
  ],
  [
    "6. Export for meetings",
    "Use Export report for a portable HTML page, Export CSV for spreadsheets, Print or save as PDF for sharing, and the project file under Import / manage class data to pick up later.",
  ],
];
export function renderClassGuide() {
  return h(
    "div",
    { class: "cd-view" },
    sectionHead(
      "Teacher Guide",
      "A short operating guide so Class data works for teachers at any comfort level with data.",
    ),
    h(
      "div",
      { class: "cd-guide-grid" },
      GUIDE.map(([title, text]) =>
        h("article", { class: "cd-guide-card" }, h("h3", {}, title), h("p", {}, text)),
      ),
    ),
  );
}
