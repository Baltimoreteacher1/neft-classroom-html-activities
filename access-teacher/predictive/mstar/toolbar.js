// One consistent plan toolbar (print, CSV, copy) plus a small "Undo" toast used after destructive edits.
import { h } from "../dom.js";
import { planHTML, OFFICIAL_NOTE, toCSV } from "./exports.js";
import { partLines } from "./parts.js";
import { button, download, printHTML } from "./ui.js";

export const slug = (s) =>
  String(s || "student")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function planCSV(plan) {
  const rows = [
    ["Plan", plan.studentName, plan.subjectLabel, `${plan.weeks} weeks from ${plan.startDate}`],
    ["Evidence", plan.evidence.wida, plan.evidence.academic, plan.evidence.completeness],
    ...partLines(plan.readinessParts).map((l) => ["Language readiness", l, "", ""]),
    ...plan.priorities.map((p) => ["Priority", p.label, p.className, p.why]),
    ...plan.standards.map((s) => ["Standard", s.academic, s.wida, ""]),
    ...plan.objectives.flatMap((o) => [["Objective", o.content, o.language, ""]]),
    ...plan.successCriteria.map((c) => ["Success criterion", c, "", ""]),
    ...plan.weeklyActions.map((a) => ["Weekly action", a, "", ""]),
    ...plan.monitoring.measure.map((m) => ["Monitoring", m, "", ""]),
    ["Limitation", OFFICIAL_NOTE, "", ""],
  ];
  return toCSV(["Section", "Text", "Text 2", "Text 3"], rows);
}

/** print / csv / copy handlers for one plan. announce(msg) reports status to the live region. */
export function planActions(plan, announce) {
  return {
    print: () => printHTML(planHTML(plan)),
    csv: () => download(`mstar-plan-${slug(plan.studentName)}.csv`, planCSV(plan), "text/csv"),
    copy: async () => {
      try {
        await navigator.clipboard.writeText(planSummaryText(plan));
        announce("Plan summary copied.");
      } catch {
        announce("Copy was blocked by the browser. Use Download CSV instead.");
      }
    },
  };
}

/** Plain-text summary a teacher can paste into an email or a PLC doc. */
export function planSummaryText(plan) {
  const lines = [
    `${plan.studentName} - ${plan.subjectLabel} (${plan.weeks}-week plan, starts ${plan.startDate})`,
    "",
    ...(plan.readinessParts?.length ? ["Language readiness by test part:", ...partLines(plan.readinessParts).map((l) => `- ${l}`), ""] : []),
    "Focus first:",
    ...plan.priorities.slice(0, 3).map((p) => `- ${p.label}: ${p.why}`),
    "",
    "Objectives:",
    ...plan.objectives.slice(0, 2).flatMap((o) => [`- Content: ${o.content}`, `- Language: ${o.language}`]),
    "",
    "Each week:",
    ...plan.weeklyActions.map((a, i) => `${i + 1}. ${a}`),
  ];
  return lines.join("\n");
}

/** actions: { print(), csv(), copy() } - supplied by the controller so this file stays presentation only. */
export function planToolbar(actions, { id = "msxPlanBar" } = {}) {
  return h(
    "div",
    { class: "msx-toolbar no-print", role: "group", "aria-label": "Plan actions", id },
    button("Print plan", actions.print, { kind: "btn-primary" }),
    button("Download CSV", actions.csv, { kind: "btn-secondary" }),
    button("Copy summary", actions.copy, { kind: "btn-secondary" }),
  );
}

let timer = null;
/** Shows a toast with an Undo button for 12 seconds. The toast region is a polite live region. */
export function showUndo(message, undo) {
  let box = document.getElementById("msxToast");
  if (!box) {
    box = h("div", { id: "msxToast", class: "msx-toast no-print", role: "status", "aria-live": "polite" });
    document.body.append(box);
  }
  clearTimeout(timer);
  box.replaceChildren(
    h("span", {}, message),
    button("Undo", () => {
      box.replaceChildren();
      undo();
    }, { kind: "btn-secondary" }),
    h("button", { type: "button", class: "msx-toast-x", "aria-label": "Dismiss message", on: { click: () => box.replaceChildren() } }, "×"),
  );
  timer = setTimeout(() => box.replaceChildren(), 12000);
}
