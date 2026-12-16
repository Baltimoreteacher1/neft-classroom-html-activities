// "Easy plan": the default MSTAR screen. Pick a student (or the whole class) and a subject; the plan appears on
// this one screen in plain words, ready to print or share. Everything else in the lab stays under "More tools".
// Pure presentation over the same readiness and plan builders the other tabs use. It never shows a score,
// a probability or a cut score: no outcome model exists, and models.js keeps that gate closed.
import { h } from "../dom.js";
import { escapeHTML, familySummary } from "./exports.js";
import { recommendGroups } from "./grouping.js";
import { bandFor, PARTS_NOTE, classReadinessByPart, readinessByPart, takeaway } from "./parts.js";
import { buildClassPlan, buildPlan } from "./plan.js";
import { SUBJECTS } from "./registry.js";
import { planToolbar } from "./toolbar.js";
import { button, pill, printHTML, select } from "./ui.js";

const MORE = [
  ["subject", "Blueprint & demands", "What the state test asks, and the language it needs."],
  ["groups", "Small groups", "Sort students who need the same thing."],
  ["progress", "Progress & what-if", "Log what you see and compare plans."],
  ["evidence", "Evidence & import", "Add test results or a class file."],
  ["methods", "Methods & sources", "Where every number and standard comes from."],
];

/** The saved plan if the teacher already made one, otherwise a fresh one that is not saved until they edit it. */
export function easyPlan(ctl) {
  const { ws } = ctl;
  const saved = ctl.currentPlan();
  if (saved) return saved;
  if (ws.studentId === ctl.CLASS) {
    const bundles = Object.fromEntries(ws.students.map((s) => [s.id, ctl.bundleFor(s.id)]));
    return buildClassPlan({ students: ws.students, bundles, weeks: ws.weeks, subject: ws.subject });
  }
  const r = ctl.currentReadiness();
  const student = ctl.currentStudent();
  if (!r || !student) return null;
  return buildPlan({
    student,
    readiness: r,
    weeks: ws.weeks,
    subject: ws.subject,
    grade: r.grade,
    synthetic: ws.mode === "demo",
  });
}

const step = (n, title, ...kids) =>
  h(
    "section",
    { class: "msx-easy-step" },
    h("h3", {}, h("span", { class: "msx-step-n", "aria-hidden": "true" }, String(n)), ` ${title}`),
    ...kids,
  );

function chooser(ctl) {
  const { ws } = ctl;
  return h(
    "div",
    { class: "msx-easy-pick" },
    h(
      "div",
      { class: "msx-modes", role: "group", "aria-label": "Which class" },
      ["real", "demo"].map((m) =>
        button(m === "real" ? "My class" : "Demo class", () => ctl.setMode(m), {
          kind: `msx-mode${ws.mode === m ? " is-on" : ""}`,
        }),
      ),
    ),
    ctl.studentSelect(),
    h(
      "div",
      { class: "msx-subject-pills", role: "group", "aria-label": "Subject" },
      ctl.subjectIds.map((id) =>
        h(
          "button",
          {
            type: "button",
            class: `msx-subject-pill${ws.subject === id ? " is-on" : ""}`,
            "aria-pressed": String(ws.subject === id),
            on: { click: () => ctl.selectSubject(id) },
          },
          SUBJECTS[id].label,
        ),
      ),
    ),
  );
}

function teachFirst(plan, r) {
  const items = plan.priorities.map((p) =>
    h("li", {}, h("strong", {}, p.label), h("span", {}, ` ${p.why}`)),
  );
  const strong = plan.strengths?.length
    ? h("p", { class: "msx-hint" }, `Already strong: ${plan.strengths.join(", ")}.`)
    : null;
  const test = r?.applicable?.note ? h("p", { class: "msx-hint" }, r.applicable.note) : null;
  return [h("ul", { class: "msx-easy-list" }, items), strong, test];
}

function weeks(plan) {
  const per = Math.max(
    1,
    Math.round(plan.weeklyActions.length / Math.max(1, plan.priorities.length)),
  );
  const list = plan.weeklyActions.slice(0, per);
  const show = (items) =>
    h(
      "ol",
      { class: "msx-easy-list" },
      items.map((a) => h("li", {}, a.replace(/^Week \d+: /, ""))),
    );
  return [
    show(list.slice(0, 4)),
    list.length > 4
      ? h(
          "details",
          { class: "msx-more" },
          h("summary", {}, `Show weeks 5 to ${list.length}`),
          h(
            "ol",
            { class: "msx-easy-list", start: 5 },
            list.slice(4).map((a) => h("li", {}, a.replace(/^Week \d+: /, ""))),
          ),
        )
      : null,
  ];
}

function words(plan) {
  const ex = plan.studentExamples?.[0];
  if (!ex) return null;
  return [
    h("p", {}, h("strong", {}, "Sentence frames: "), ex.frames.join("  ·  ")),
    h("p", {}, h("strong", {}, "Words to teach: ")),
    h(
      "p",
      { class: "msx-easy-words" },
      ex.words.map((w) => pill(w)),
    ),
  ];
}

function classGroups(ctl) {
  const { ws } = ctl;
  const bundles = Object.fromEntries(ws.students.map((s) => [s.id, ctl.bundleFor(s.id)]));
  const { groups } = recommendGroups({ students: ws.students, bundles, subject: ws.subject });
  return h(
    "ul",
    { class: "msx-easy-list" },
    groups.map((g) =>
      h(
        "li",
        {},
        h("strong", {}, g.name),
        h("span", {}, `: ${g.members.map((m) => m.name).join(", ")}`),
      ),
    ),
  );
}

function familyButtons(plan) {
  const doc = (lang) => {
    const f = familySummary(plan, lang);
    printHTML(
      `<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${escapeHTML(f.title)}</title><body style="font:18px/1.6 system-ui;max-width:42em;margin:2em auto"><h1>${escapeHTML(f.title)}</h1><p><em>${escapeHTML(f.note)}</em></p><ul>${f.lines.map((l) => `<li>${escapeHTML(l)}</li>`).join("")}</ul></body></html>`,
    );
  };
  return [
    button("Family note (English)", () => doc("en"), { kind: "btn-secondary" }),
    button("Nota para la familia (Español)", () => doc("es"), { kind: "btn-secondary" }),
  ];
}

/** Readiness by test part as plain bars with the number printed, so colour is never the only signal. */
const partsFor = (ctl, r) =>
  ctl.ws.studentId === ctl.CLASS
    ? classReadinessByPart(ctl.ws.students.map((s) => ctl.bundleFor(s.id)?.readinessBySubject?.[ctl.ws.subject]).filter(Boolean))
    : readinessByPart(r);

function partsView(parts) {
  if (!parts.length) return h("p", { class: "msx-hint" }, "No test parts to show for this subject.");
  const said = takeaway(parts);
  return [
    said ? h("p", { class: "msx-easy-takeaway", role: "status" }, said) : null,
    h("ul", { class: "msx-easy-parts", "aria-label": "Language readiness by test part" }, parts.map((p) =>
      h("li", {},
        h("span", { class: "msx-part-name" }, p.label),
        h("span", { class: "msx-bar-track", "aria-hidden": "true" }, h("span", { class: "msx-bar-fill", style: `width:${p.pct ?? 0}%` })),
        h("strong", { class: "msx-part-pct" }, p.pct == null ? "No data" : `${p.pct}%`),
        h("span", { class: "msx-part-band" }, bandFor(p.pct)),
        p.detail?.length ? h("details", { class: "msx-more" }, h("summary", {}, `How is ${p.label} worked out?`),
          h("ul", { class: "msx-easy-list" }, p.detail.map((d) => h("li", {}, `${d.label}: lowest WIDA level ${d.low.toFixed(1)} of the ${d.need.toFixed(1)} it usually needs = ${d.pct}%.`)))) : null,
      ))),
    h("p", { class: "msx-hint" }, PARTS_NOTE),
  ];
}

export function easyView(ctl) {
  const { ws } = ctl;
  const isClass = ws.studentId === ctl.CLASS;
  const base = easyPlan(ctl);
  const r = isClass ? null : ctl.currentReadiness();
  const who = isClass
    ? `the whole class (${ws.students.length})`
    : ctl.currentStudent()?.name || "this student";
  const parts = partsFor(ctl, r);
  const plan = base ? { ...base, readinessParts: parts } : null;
  return h(
    "section",
    { class: "msx-easy", "aria-labelledby": "msxEasyTitle" },
    h("h2", { id: "msxEasyTitle" }, "Easy plan"),
    h(
      "p",
      { class: "msx-lead" },
      "Pick who and what. Your plan appears below. Print it or edit it. Nothing leaves this browser.",
    ),
    step(1, "Who and what?", chooser(ctl)),
    !plan
      ? h(
          "p",
          { class: "msx-note" },
          "This student has no WIDA result yet. Add one in the WIDA Data Studio, then come back.",
        )
      : [
          step(2, `Teach this first for ${who}`, teachFirst(plan, r)),
          step(3, "How ready is the language for each part of the test?", partsView(parts)),
          step(4, `Your ${plan.weeks}-week plan`, weeks(plan), words(plan)),
          step(
            5,
            "How will you know it worked?",
            h(
              "p",
              {},
              plan.transfer?.task ||
                "Give a new, similar task with no support and compare it with the first one.",
            ),
          ),
          isClass
            ? step(
                6,
                "Small groups for this subject",
                classGroups(ctl),
                h(
                  "button",
                  { type: "button", class: "msx-linkbtn", on: { click: () => ctl.go("groups") } },
                  "Open group tools",
                ),
              )
            : null,
          h(
            "div",
            { class: "msx-easy-actions no-print" },
            planToolbar(ctl.planActions(plan), { id: "msxEasyBar" }),
            h(
              "div",
              { class: "msx-toolbar", role: "group", "aria-label": "Family notes" },
              isClass ? null : familyButtons(plan),
            ),
            button("Edit this plan", () => ctl.build(), { kind: "btn-quiet", id: "msxBuild" }),
          ),
        ],
    h(
      "details",
      { class: "msx-more no-print" },
      h("summary", {}, "Change school year or plan length"),
      h("div", { class: "msx-selectors" }, select(ctl.years.map((y) => ({ value: y, label: y })), { id: "msxYearEasy", value: ws.year, label: "School year", onChange: ctl.setYear }),
        select(ctl.cycleWeeks.map((w) => ({ value: w, label: `${w} weeks` })), { id: "msxWeeksEasy", value: ws.weeks, label: "Plan length", onChange: (v) => ctl.setWeeks(Number(v)) })),
    ),
    h(
      "section",
      { class: "msx-easy-more no-print", "aria-labelledby": "msxMoreTitle" },
      h("h3", { id: "msxMoreTitle" }, "More tools"),
      h(
        "ul",
        { class: "msx-easy-tools" },
        MORE.map(([id, name, why]) =>
          h(
            "li",
            {},
            h(
              "button",
              {
                type: "button",
                class: "btn msx-btn btn-secondary",
                on: { click: () => ctl.go(id) },
              },
              name,
            ),
            h("span", { class: "msx-hint" }, ` ${why}`),
          ),
        ),
      ),
    ),
  );
}

/** One large, always-visible way home from every other tab. */
export const backToEasy = (ctl) =>
  h("p", { class: "msx-easy-back no-print" }, button("← Back to Easy plan", () => ctl.go("easy"), { kind: "btn-secondary" }));
