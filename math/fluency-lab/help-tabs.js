// Help tools as tabs: "Math tools" and "Scratchpad" sit on one row and open one at a time.
// The two <details> drawers stay in place (app.js still opens them, and opening the math tools still
// counts as help); the tab row is a second way to drive the same `open` state.
import { t } from "./i18n.js";

const TABS = [
  { id: "help-tab-math", panel: "#drill-toolbox", icon: "🧮", label: () => t("Math tools") },
  { id: "help-tab-pad", panel: ".scratchpad-wrap", icon: "✏️", label: () => t("Show your work") },
];

let strip = null;
let tabs = [];
let panels = [];

function sync() {
  const openIndex = panels.findIndex((panel) => panel.open && !panel.hidden);
  tabs.forEach((tab, i) => {
    const on = i === openIndex;
    tab.setAttribute("aria-selected", String(on));
    tab.tabIndex = on || (openIndex < 0 && i === firstVisible()) ? 0 : -1;
    tab.hidden = panels[i].hidden;
  });
  strip.hidden = panels.every((panel) => panel.hidden);
  strip.classList.toggle("has-open", openIndex >= 0);
}

function firstVisible() {
  return panels.findIndex((panel) => !panel.hidden);
}

function choose(index) {
  const panel = panels[index];
  panel.open = !panel.open;
}

export function labelHelpTabs() {
  if (!strip) return;
  strip.setAttribute("aria-label", t("Tools for this problem"));
  tabs.forEach((tab, i) => {
    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    icon.className = "help-tab-icon";
    icon.textContent = TABS[i].icon;
    tab.replaceChildren(icon, TABS[i].label());
  });
}

export function wireHelpTabs() {
  panels = TABS.map((tab) => document.querySelector(tab.panel));
  if (strip || panels.some((panel) => !panel)) return;
  strip = document.createElement("div");
  strip.className = "help-tabs";
  strip.setAttribute("role", "tablist");
  tabs = TABS.map((spec, i) => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.id = spec.id;
    tab.className = "help-tab";
    tab.setAttribute("role", "tab");
    panels[i].id ||= "scratchpad-panel";
    tab.setAttribute("aria-controls", panels[i].id);
    panels[i].setAttribute("role", "tabpanel");
    panels[i].setAttribute("aria-labelledby", spec.id);
    panels[i].classList.add("help-panel");
    tab.addEventListener("click", () => choose(i));
    tab.addEventListener("keydown", (event) => {
      const visible = tabs.filter((candidate) => !candidate.hidden);
      const at = visible.indexOf(tab);
      const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: visible.length - 1 }[event.key];
      if (to === undefined || !visible.length) return;
      event.preventDefault();
      // Arrow keys only move focus; Enter or Space opens the tab, so browsing never counts as asking for help.
      visible[(to + visible.length) % visible.length].focus();
    });
    strip.append(tab);
    return tab;
  });
  panels[0].before(strip);
  panels.forEach((panel, i) => {
    panel.addEventListener("toggle", () => {
      if (panel.open) panels.forEach((other, j) => (other.open = j === i ? true : false));
      sync();
    });
    // Hidden-state changes only need watching where MutationObserver exists (every real browser);
    // without it the "toggle" listener above still keeps the tabs in sync with open/close.
    if (typeof MutationObserver === "function") {
      new MutationObserver(sync).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
    }
  });
  labelHelpTabs();
  sync();
}
