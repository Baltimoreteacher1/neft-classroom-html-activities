// Teacher-tools dock (assets/tt-kit/shell.js). Add to any tool page:
//   <link rel="stylesheet" href="/assets/tt-kit/kit.css"><script type="module" src="/assets/tt-kit/shell.js"></script>
// It adds a small "Class & tools" button (bottom right, hidden in print) that opens one dialog with the class list,
// back up / restore, and a tool finder. Ctrl/Cmd+K opens the finder from anywhere. window.ttKit exposes the roster.

import * as backup from "./backup.js";
import { backupPanel, jumpPanel, rosterPanel } from "./panels.js";
import * as roster from "./roster.js";

const PANELS = [rosterPanel, backupPanel, jumpPanel];
let dialog;
let toastTimer;

export function toast(message) {
  document.querySelector(".tt-toast")?.remove();
  const el = Object.assign(document.createElement("div"), {
    className: "tt-toast",
    textContent: message,
  });
  el.setAttribute("role", "status");
  document.body.append(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 3500);
}

const KIT_CSS = "/assets/tt-kit/kit.css";
function ensureStyles() {
  if ([...document.styleSheets].some((s) => s.href?.includes("/assets/tt-kit/kit.css"))) return;
  if (document.querySelector(`link[href^="${KIT_CSS}"]`)) return;
  document.head.append(
    Object.assign(document.createElement("link"), { rel: "stylesheet", href: KIT_CSS }),
  );
}

function build() {
  ensureStyles();
  dialog = document.createElement("dialog");
  dialog.className = "tt-dialog";
  dialog.setAttribute("aria-labelledby", "tt-dialog-title");
  dialog.innerHTML = `<div class="tt-dialog-head"><h2 id="tt-dialog-title">Class & tools</h2>
      <button type="button" class="tt-btn is-quiet" data-close aria-label="Close">Close</button></div>
    <div class="tt-tabs" role="tablist">${PANELS.map(
      (p) =>
        `<button type="button" role="tab" class="tt-chip" data-panel="${p.id}" aria-pressed="false">${p.label}</button>`,
    ).join("")}</div>
    <div class="tt-dialog-body" data-body></div>`;
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog || e.target.closest("[data-close]")) dialog.close();
    const tab = e.target.closest("[data-panel]");
    if (tab) show(tab.dataset.panel);
  });
  document.body.append(dialog);
}

function show(id) {
  const panel = PANELS.find((p) => p.id === id) || PANELS[0];
  dialog
    .querySelectorAll("[data-panel]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.panel === panel.id)));
  const body = dialog.querySelector("[data-body]");
  body.onclick = body.onchange = body.oninput = body.onsubmit = null;
  panel.render(body, { toast, close: () => dialog.close() });
}

export function open(id = "class") {
  if (!dialog) build();
  show(id);
  if (!dialog.open) dialog.showModal();
}

function start() {
  if (document.getElementById("tt-dock")) return;
  ensureStyles();
  const dock = document.createElement("div");
  dock.id = "tt-dock";
  dock.innerHTML = `<button type="button" class="tt-btn" aria-haspopup="dialog" title="Class list, backup, find a tool (Ctrl or Cmd + K)">Class & tools</button>`;
  dock.firstElementChild.addEventListener("click", () => open("class"));
  document.body.append(dock);
  addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      open("jump");
    }
  });
}

globalThis.ttKit = { open, toast, roster, backup };
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
else start();
