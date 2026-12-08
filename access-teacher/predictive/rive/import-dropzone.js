// Import status beside the score drop zone: a file moves onto a locked device. view-data.js reports the phase
// with "lp:import" (counts only); drag-over comes from the zone's own events. The zone, file input, parsing
// and messages are untouched. The studio re-renders between phases, so the last phase is kept here.
import { actionsFor } from "../actions.js";
import { h } from "../dom.js";

const ZONES = '[data-import-page] [data-dropzone], [data-welcome="import"] [data-dropzone]';
const IDLE = Object.freeze({ phase: "idle", studentCount: 0, okCount: 0, issueCount: 0 });

let last = IDLE;
let ws = null;
const views = new Set();

const needFix = (n) => `${n} row${n === 1 ? " needs" : "s need"} a fix.`;

function words(phase, saved) {
  const { okCount, issueCount } = last;
  if (phase === "dragover") return "Drop to read it here.";
  if (phase === "reading") return "Reading the file.";
  if (phase === "checking") return "File read.";
  if (phase === "needsFix") return needFix(issueCount);
  if (phase === "error") return "Not read. See the message.";
  if (phase !== "ready") return "";
  if (saved) return "Saved.";
  return okCount ? `${okCount} ready to import.` : "Rows checked.";
}

const hasFixItems = () =>
  actionsFor({ students: ws.students, state: ws.state, today: ws.today }).some((a) => a.kind === "fix-data");

function paint(view, phase = last.phase) {
  const saved = Boolean(view.root.querySelector("[data-import-done]"));
  view.handle.update({ ...last, phase });
  view.status.textContent = words(phase, saved);
  view.today.hidden = !((phase === "needsFix" || saved) && hasFixItems());
}

// view-data.js announces what it reads, rejects, checks and saves. Only the moments it is silent about are
// added here: the start of a read, and a correction in the review table changing the outcome.
function announce(before) {
  const settled = (p) => p === "ready" || p === "needsFix";
  if (last.phase === "reading") ws?.announce("Reading the file on this device.");
  else if (settled(before) && settled(last.phase) && document.querySelector("[data-import-page] .pi-review"))
    ws?.announce(last.phase === "ready" ? "No rows need a fix now." : needFix(last.issueCount));
}

document.addEventListener("lp:import", (e) => {
  const before = last.phase;
  last = { ...IDLE, ...e.detail };
  for (const view of views) {
    if (!view.box.isConnected) {
      views.delete(view);
      continue;
    }
    if (last.phase === "idle" && before !== "idle") view.handle.update({ reset: true });
    paint(view);
  }
  if (before !== last.phase) announce(before);
});

/** The score drop zones; once the wizard has left them behind, the wizard's step list. A read error belongs
    beside the zone and its message only, never beside a later step. */
function anchors(root) {
  const zones = [...root.querySelectorAll(ZONES)];
  if (zones.length || last.phase === "idle" || last.phase === "error") return zones;
  const steps = root.querySelector("[data-import-page] .pi-wizard-steps");
  return steps ? [steps] : [];
}

function watchDrag(view, zone) {
  const over = () => paint(view, "dragover");
  zone.addEventListener("dragenter", over);
  zone.addEventListener("dragover", over);
  zone.addEventListener("dragleave", (e) => !zone.contains(e.relatedTarget) && paint(view));
  zone.addEventListener("drop", () => paint(view));
}

export function attach(ctx) {
  ws = ctx.ws;
  for (const view of views) if (!view.box.isConnected) views.delete(view);
  for (const anchor of anchors(ctx.root)) {
    if (anchor.nextElementSibling?.classList.contains("pi-importviz")) continue;
    const isZone = anchor.matches("[data-dropzone]");
    const host = h("div", { class: "pi-rive pi-rive-import" });
    const status = h("p", { class: "pi-importviz-state", "data-import-phase": "" });
    const today = h(
      "button",
      { type: "button", class: "linkish pi-rive-ui pi-importviz-today", "data-import-today": "", on: { click: () => ws.go("today") } },
      "Open Today: saved results have data to fix",
    );
    today.hidden = true;
    const box = h(
      "div",
      { class: `pi-importviz${isZone ? "" : " is-compact"}` },
      host,
      h("div", { class: "pi-importviz-words" }, h("p", { class: "pi-importviz-cap" }, "Stays in this browser"), status, today),
    );
    anchor.after(box);
    const handle = ctx.mount(host, { id: "import-dropzone", bind: { ...last }, fit: "contain", fallback: () => box.remove() });
    const view = { box, status, today, handle, root: ctx.root };
    views.add(view);
    paint(view);
    if (isZone) watchDrag(view, anchor);
    handle.ready.then((drawn) => drawn && box.classList.add("is-drawn"));
  }
}
