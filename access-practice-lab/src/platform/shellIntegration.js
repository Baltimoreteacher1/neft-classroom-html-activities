/**
 * Integrates Role Switcher (Teacher | Student | Family View),
 * Global Home Language (L1) Selector (the site is light only — no theme toggle),
 * and Hidden Diagnostics Overlay (?debug=1 or Ctrl+Shift+D).
 */

import { readAudience } from "../audience.js";
import { BASE, html, toHtml } from "../util.js";
import { HOME_LANGUAGES } from "./data/platformData.js";
import { getLogEvents, isDebugEnabled, subscribeLogs } from "./services/logger.js";
import { resolveRole } from "./role.js";
import { STORAGE_KEYS, readStorage, updateStorage } from "./services/storageService.js";

// The Language Page is light only (Joel, 2026-11-24): any saved theme preference resolves to light.
function resolveEffectiveTheme() {
  return "light";
}

export function applyPlatformAttributes() {
  if (typeof document === "undefined") return;
  const prefs = readStorage(STORAGE_KEYS.PREFS);
  const root = document.documentElement;
  root.dataset.tlpRole = resolveRole(prefs.role, readAudience());
  root.dataset.tlpTheme = resolveEffectiveTheme(prefs.theme);
  root.dataset.tlpL1 = prefs.l1 || "es";
}

let debugBound = false;
let debugOpen = false;

function renderDiagnosticsDock() {
  if (typeof document === "undefined") return;
  let dock = document.getElementById("tlpDiagnostics");
  if (!debugOpen && !isDebugEnabled()) {
    dock?.remove();
    return;
  }
  if (!dock) {
    dock = document.createElement("aside");
    dock.id = "tlpDiagnostics";
    dock.className = "tlp-debug-dock no-print";
    dock.setAttribute("aria-label", "Platform Diagnostics");
    document.body.appendChild(dock);
  }
  const events = getLogEvents().slice(-8).reverse();
  const navTiming = typeof performance !== "undefined" && performance.now ? `${Math.round(performance.now())}ms` : "n/a";

  dock.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem">
      <strong>TLP Diagnostics (Ctrl+Shift+D)</strong>
      <button type="button" class="tlp-icon-btn" style="min-height:24px;padding:0 0.5rem" id="tlpDebugClose">✕</button>
    </div>
    <div style="margin-bottom:0.5rem">
      <span>Adapter: <strong>deterministic-local</strong></span> ·
      <span class="tlp-tabular">Uptime: ${navTiming}</span>
    </div>
    <div style="border-top:1px solid var(--tlp-border);padding-top:0.45rem;max-height:180px;overflow-y:auto">
      ${events.length
        ? events
            .map(
              (ev) => `<div style="margin-bottom:0.25rem"><code>${ev.category}:${ev.action}</code> <span class="tlp-muted">${JSON.stringify(ev.detail)}</span></div>`,
            )
            .join("")
        : `<p class="tlp-muted" style="margin:0">No state transitions logged yet.</p>`}
    </div>
  `;

  dock.querySelector("#tlpDebugClose")?.addEventListener("click", () => {
    debugOpen = false;
    dock.remove();
  });
}

// Home already presents the four Audience Doors right below the header; student views stay one calm column.
// family-start: parents get one calm page; the Teacher | Student | Family View pills and the L1 picker only confused it.
const CHROME_QUIET_VIEWS = new Set(["home", "students", "early", "session-done", "family-start", "family", "learning-path"]);

const STUDIO_HUB = { path: "", label: "Studio Hub" };
const STUDIO_PAGES = [
  { view: "bridge", path: "bridge", label: "1. Bridge" },
  { view: "architect", path: "architect", label: "2. Sentence Architect" },
  { view: "simulator", path: "simulator", label: "3. Speaking Simulator" },
  { view: "radar", path: "radar", label: "4. Radar & Sprints" },
  { view: "family-bridge", path: "family-bridge", label: "5. Family Bridge" },
];

/** The five studio pages are a sequence, with the hub before and after the sequence. */
export function getStudioNavigation(currentView) {
  const index = STUDIO_PAGES.findIndex((page) => page.view === currentView);
  if (index < 0) return null;
  return {
    current: STUDIO_PAGES[index],
    index: index + 1,
    total: STUDIO_PAGES.length,
    previous: index === 0 ? STUDIO_HUB : STUDIO_PAGES[index - 1],
    next: index === STUDIO_PAGES.length - 1 ? STUDIO_HUB : STUDIO_PAGES[index + 1],
  };
}

/** Studio links retain the grade selected in the shared lab header. */
export function studioHref(path, grade) {
  const query = new URLSearchParams();
  if (grade) query.set("grades", grade);
  const suffix = query.toString();
  return `${BASE}/${path}${suffix ? `?${suffix}` : ""}`;
}

export function mountPlatformControls(ctx) {
  if (typeof document === "undefined") return;
  applyPlatformAttributes();
  const prefs = readStorage(STORAGE_KEYS.PREFS);
  const role = resolveRole(prefs.role, readAudience());
  const l1 = prefs.l1 || "es";

  let bar = document.getElementById("tlpControlBar");
  const header = document.querySelector(".lab-top");
  if (!header) return;
  if (CHROME_QUIET_VIEWS.has(ctx?.route?.view) || document.body.hasAttribute("data-lab-student")) {
    bar?.remove();
    document.getElementById("tlpStudioSubnav")?.remove();
    return;
  }
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "tlpControlBar";
    bar.className = "tlp-control-bar no-print";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Workspace controls");
    header.after(bar);
  }

  bar.innerHTML = toHtml(html`
    <div class="tlp-role-pills" role="group" aria-label="Workspace Role">
      ${[
        ["teacher", "Teacher"],
        ["student", "Student"],
        ["family", "Family View"],
      ].map(
        ([id, label]) => html`<button
          type="button"
          class="tlp-role-pill"
          data-tlp-role-btn="${id}"
          aria-pressed="${role === id ? "true" : "false"}"
        >
          ${label}
        </button>`,
      )}
    </div>
    <div class="tlp-control-right">
      <label style="display:inline-flex;align-items:center;gap:0.35rem">
        <span class="tlp-muted" style="font-size:0.78rem">L1:</span>
        <select id="tlpGlobalL1" class="tlp-select-compact" aria-label="Home Language (L1)">
          ${HOME_LANGUAGES.map(
            (lang) => html`<option value="${lang.code}" ${lang.code === l1 ? "selected" : ""}>${lang.label}</option>`,
          )}
        </select>
      </label>
    </div>
  `);

  const studioViews = new Set(["bridge", "architect", "simulator", "radar", "family-bridge"]);
  const currentView = ctx?.route?.view || "";
  let subnav = document.getElementById("tlpStudioSubnav");
  if (studioViews.has(currentView)) {
    const navigation = getStudioNavigation(currentView);
    const grade = ctx?.route?.grades || ctx?.band || "";
    if (!subnav) {
      subnav = document.createElement("nav");
      subnav.id = "tlpStudioSubnav";
      subnav.className = "tlp-control-bar no-print";
      subnav.style.background = "var(--tlp-bg)";
      bar.after(subnav);
    }
    subnav.innerHTML = toHtml(html`
      <div style="display:grid;gap:0.45rem;width:100%">
        <div class="tlp-actions-row" style="justify-content:space-between;gap:0.5rem">
          <a
            class="tlp-tab"
            style="min-height:44px;text-decoration:none;padding:0.55rem 0.75rem"
            href="${studioHref(navigation.previous.path, grade)}"
          >
            ← Previous: ${navigation.previous.label}
          </a>
          <span class="tlp-muted" aria-label="Activity ${navigation.index} of ${navigation.total}">
            Activity ${navigation.index} of ${navigation.total}
          </span>
          <a
            class="tlp-tab"
            style="min-height:44px;text-decoration:none;padding:0.55rem 0.75rem"
            href="${studioHref(navigation.next.path, grade)}"
          >
            Next: ${navigation.next.label} →
          </a>
        </div>
        <div class="tlp-actions-row" role="group" aria-label="Studio activities" style="gap:0.35rem">
          <a class="tlp-tab" style="min-height:44px;text-decoration:none;padding:0.55rem 0.75rem" href="${studioHref(STUDIO_HUB.path, grade)}">
            ← Hub
          </a>
          ${STUDIO_PAGES.map(
            (page) => html`<a
            class="tlp-tab"
            style="min-height:44px;text-decoration:none;padding:0.55rem 0.75rem"
            href="${studioHref(page.path, grade)}"
            ${currentView === page.view ? 'aria-current="page"' : ""}
          >
            ${page.label}
          </a>`,
        )}
      </div>
      </div>
    `);
    subnav.setAttribute("aria-label", "Studio activity navigation");
  } else {
    subnav?.remove();
  }

  bar.querySelectorAll("[data-tlp-role-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      updateStorage(STORAGE_KEYS.PREFS, { role: btn.dataset.tlpRoleBtn });
      applyPlatformAttributes();
      ctx.rerender();
    });
  });

  bar.querySelector("#tlpGlobalL1")?.addEventListener("change", (e) => {
    updateStorage(STORAGE_KEYS.PREFS, { l1: e.target.value });
    applyPlatformAttributes();
    ctx.rerender();
  });


  if (!debugBound) {
    debugBound = true;
    subscribeLogs(() => {
      if (debugOpen || isDebugEnabled()) renderDiagnosticsDock();
    });
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "d") {
        e.preventDefault();
        debugOpen = !debugOpen;
        renderDiagnosticsDock();
      }
    });
    window.addEventListener("tlp:rerender", () => ctx.rerender());
  }
  renderDiagnosticsDock();
}
