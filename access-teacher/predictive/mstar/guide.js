// "Start here": a three-step path (class -> what matters -> plan) and the Top 3 actions card.
// Pure presentation: the controller (ctl) owns state and plan building.
import { h } from "../dom.js";
import { SUBJECTS } from "./registry.js";
import { button, note, section } from "./ui.js";
import { planToolbar } from "./toolbar.js";

/** Up to three plain-language next steps for the current student or class. */
export function topActions(ctl) {
  const { ws } = ctl;
  const plan = ctl.currentPlan();
  if (ws.studentId === ctl.CLASS) {
    return [
      { text: plan ? "Review the whole-class plan." : "Build the whole-class plan.", go: plan ? "plan" : null },
      { text: "Sort students into small groups for this subject.", go: "groups" },
      { text: "Check which students are missing evidence.", go: "evidence" },
    ];
  }
  const r = ctl.currentReadiness();
  const b = ctl.bundleFor(ws.studentId);
  const out = [];
  const top = r?.priorities?.[0];
  if (top) out.push({ text: `Teach first: ${top.demand.label}.`, why: top.basis, go: "subject" });
  else out.push({ text: "No language demand stands above this profile. Keep grade-level rigor.", go: "subject" });
  const gap = b?.gaps?.[0];
  if (gap) out.push({ text: `Add: ${gap.what}.`, why: gap.why, go: "evidence" });
  out.push(
    plan
      ? { text: "Review your plan and check the review dates.", go: "plan" }
      : { text: `Build a ${ws.weeks}-week plan (one click, below).`, go: null },
  );
  return out.slice(0, 3);
}

function step(n, title, done, ...kids) {
  return h(
    "li",
    { class: `msx-step${done ? " is-done" : ""}` },
    h("h3", {}, h("span", { class: "msx-step-n", "aria-hidden": "true" }, done ? "✓" : String(n)), ` ${title}`, done ? h("span", { class: "visually-hidden" }, " (done)") : null),
    ...kids,
  );
}

/** Three steps. Step 2 is the Top 3 list so the teacher sees what matters before building. */
export function startHere(ctl) {
  const { ws } = ctl;
  const plan = ctl.currentPlan();
  const who = ws.studentId === ctl.CLASS ? `the whole class (${ws.students.length})` : ctl.currentStudent()?.name || "this student";
  const subj = SUBJECTS[ws.subject].label;
  const classLabel = ws.mode === "demo" ? "Demonstration class (fictional)" : `My class (${ws.students.length} students)`;
  return h(
    "section",
    { class: "msx-start", "aria-labelledby": "msxStartTitle" },
    h("h2", { id: "msxStartTitle" }, "Start here"),
    h("p", { class: "msx-lead" }, "Three steps to a plan you can print. Change the student, subject, year or weeks in the bar above at any time."),
    h(
      "ol",
      { class: "msx-steps-list" },
      step(1, "Pick your class", true, h("p", {}, `${classLabel}. Use the buttons above to switch. Everything stays in this browser; nothing is uploaded.`), h("details", { class: "msx-more" }, h("summary", {}, "Which state tests apply this year?"), h("p", { class: "msx-hint" }, "Phase 1 (2026-27, spring 2027): Grades 3-8 Math & ELA/L move to MSTAR. Phase 2 (2027-28): Grade 10 ELA/L, Science 5 & 8, Social Studies 8, Life Science & American Government."))),
      step(2, `See what matters for ${who} in ${subj}`, true, topActionsList(ctl)),
      step(
        3,
        "Get the plan",
        Boolean(plan),
        plan
          ? h("div", {}, h("p", {}, `Your ${plan.weeks}-week plan is ready.`), planToolbar(ctl.planActions(plan), { id: "msxStartBar" }), button("Open and edit the plan", () => ctl.go("plan"), { kind: "btn-quiet" }))
          : h("div", {}, button(`Build ${ws.weeks}-week plan for ${ws.studentId === ctl.CLASS ? "the class" : who}`, () => ctl.build(), { kind: "btn-primary", id: "msxBuild" }), h("p", { class: "msx-hint" }, "You can edit every part, then print or download it.")),
      ),
    ),
  );
}

const topActionsList = (ctl) =>
  h(
    "ul",
    { class: "msx-top3" },
    topActions(ctl).map((a) =>
      h("li", {}, h("strong", {}, a.text), a.why ? h("span", { class: "msx-hint" }, ` ${a.why}`) : null, a.go ? h("button", { type: "button", class: "msx-linkbtn", on: { click: () => ctl.go(a.go) } }, "Open") : null),
    ),
  );

/** Shown when the roster is empty: one click to the demonstration class, one link to the data studio. */
export function emptyStart(ctl) {
  return section(
    "msx-empty",
    "Your roster is empty, so start with the demonstration class",
    "This lab reads the roster and WIDA results that the Teacher Hub already holds. Try it with 12 fictional students first, then switch to your own class from the bar above.",
    h(
      "div",
      { class: "msx-actions" },
      button("Open the demonstration class", () => ctl.setMode("demo"), { kind: "btn-primary", id: "msxOpenDemo" }),
      h("a", { class: "btn msx-btn btn-secondary", href: "/access-teacher/predictive/" }, "Add my students in the WIDA Data Studio"),
    ),
    note("Nothing is uploaded. Everything stays in this browser.", "info"),
  );
}
