// Keyboard shortcuts with a visible help sheet. Shortcuts are off while typing in a field.
import { h } from "../dom.js";

export const SHORTCUTS = [
  ["?", "Show or hide this list"],
  ["1 to 7", "Go to a tab (Workspace, Blueprint, Plan, Groups, Progress, Evidence, Methods)"],
  ["[ and ]", "Previous and next student"],
  ["B", "Build the plan for the chosen student and subject"],
  ["P", "Print the plan (on the Plan tab)"],
  ["Esc", "Close this list"],
];

export function helpDialog() {
  let dlg = document.getElementById("msxHelp");
  if (dlg) return dlg;
  dlg = h(
    "dialog",
    { id: "msxHelp", class: "msx-dialog no-print", "aria-labelledby": "msxHelpTitle" },
    h("h2", { id: "msxHelpTitle" }, "Keyboard shortcuts"),
    h("dl", { class: "msx-dl" }, SHORTCUTS.map(([k, d]) => h("div", {}, h("dt", {}, h("kbd", {}, k)), h("dd", {}, d)))),
    h("form", { method: "dialog" }, h("button", { class: "btn msx-btn btn-primary", type: "submit" }, "Close")),
  );
  document.body.append(dlg);
  return dlg;
}

export function toggleHelp() {
  const dlg = helpDialog();
  if (dlg.open) dlg.close();
  else dlg.showModal();
}

/** ctl supplies: tabs, go(i), step(delta), build(), printPlan(). */
export function installShortcuts(ctl) {
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (document.getElementById("msxHelp")?.open && e.key !== "?") return;
    if (e.key === "?") toggleHelp();
    else if (/^[1-7]$/.test(e.key)) ctl.go(ctl.tabs[Number(e.key) - 1].id, true);
    else if (e.key === "[") ctl.step(-1);
    else if (e.key === "]") ctl.step(1);
    else if (e.key.toLowerCase() === "b") ctl.build();
    else if (e.key.toLowerCase() === "p") ctl.printPlan();
    else return;
    e.preventDefault();
  });
}
