// Reading comfort in the lab shell: the header button and the "C" shortcut that open the shared access profile panel
// (lp/assets/a11y-panel.js), plus the keyboard-reachable scroll regions. The choices themselves (theme, text size,
// spacing, font, calm motion, ruler, voice) live in the profile (lp/assets/a11y-profile.js), which the page loads in
// <head> so they apply before the first paint; lab/comfort.css only maps its theme tokens onto the lab's.
import { html, icon } from "./util.js";

let installed = false;

/** Header button that opens the panel. */
export const comfortButtonHTML = (Ix) =>
  html`<button type="button" class="top-link lab-comfort-btn" data-a11y-open aria-haspopup="dialog" aria-keyshortcuts="C" title="${Ix.S("Reading comfort (C)", "Comodidad de lectura (C)")}">${icon("text-size")}<span>${Ix.T("Comfort", "Comodidad")}</span></button>`;

/**
 * WCAG 2.1.1: a table that scrolls sideways must be reachable from the keyboard. Any wrapper around a <table> that
 * actually overflows (or a table that scrolls itself) gets tabindex="0" and a name (the caption, else its nearest
 * heading; a wrapper also gets role="region"), so arrow keys scroll it. Wrappers that fit are left alone. Idempotent; runs after each render and on resize.
 */
export function focusableScrollRegions(root = document) {
  for (const el of root.querySelectorAll("table, :has(> table)")) {
    const isTable = el.localName === "table"; // assets/mobile-access.css makes bare tables scroll inside themselves
    const scrolls = /auto|scroll/.test(getComputedStyle(el).overflowX) && el.scrollWidth > el.clientWidth + 1;
    if (scrolls && !el.hasAttribute("tabindex")) {
      const name = el.querySelector(":scope > table > caption")?.textContent?.trim()
        || el.closest("section, figure")?.querySelector("h2, h3, figcaption")?.textContent?.trim()
        || (/^es/i.test(document.documentElement.lang) ? "Tabla desplazable" : "Scrollable table");
      el.tabIndex = 0;
      if (!isTable) el.setAttribute("role", "region"); // a table keeps its own role
      const named = el.hasAttribute("aria-label") || el.hasAttribute("aria-labelledby") || (isTable && el.querySelector(":scope > caption"));
      if (!named) el.setAttribute("aria-label", name);
      el.dataset.scrollRegion = "";
    } else if (!scrolls && el.hasAttribute("data-scroll-region")) {
      el.removeAttribute("tabindex");
      if (!isTable) el.removeAttribute("role");
      el.removeAttribute("aria-label");
      el.removeAttribute("data-scroll-region");
    }
  }
}
let scrollFrame = 0;
const queueScrollRegions = () => {
  cancelAnimationFrame(scrollFrame);
  scrollFrame = requestAnimationFrame(() => focusableScrollRegions());
};

const typing = (el) => !!el?.closest?.("input, textarea, select, [contenteditable=''], [contenteditable='true']");

/** Called by the shell on every render. Wires the shortcut once and names scroll regions on first paint. */
export function installComfort() {
  if (!installed) {
    installed = true;
    const app = document.getElementById("app");
    if (app) new MutationObserver(queueScrollRegions).observe(app, { childList: true, subtree: true });
    addEventListener("resize", queueScrollRegions);
    document.addEventListener("keydown", (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      if ((e.key === "c" || e.key === "C") && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        window.lpA11y.openPanel(document.querySelector("[data-a11y-open]"));
      }
    });
  }
  queueScrollRegions(); // the shell calls this after every render, so scroll regions are named on first paint too
}
