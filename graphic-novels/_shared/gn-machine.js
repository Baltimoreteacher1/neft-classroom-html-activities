// Axiom City gate machine (loaded by gn-layer.js in every book; Rive source rive/gate-machine/).
//
// Above each gate the book renders (.gatemount), this adds the machine that gate guards. Its state comes only from
// the book's own engine, which is never edited:
//   locked    the gate is waiting for an answer
//   jammed    the book's checker marked the last answer wrong (.gatefeedback.bad): the gears grind, the student
//             reads the book's own feedback and hint, revises, and checks again
//   unlocked  the gate is solved (.gatesolved)
// and the bar is the share of the book's gates solved (#badges). The machine is decoration of a consequence the
// page already states in words, so it is aria-hidden; the gate's own live region does the announcing.
// Without Rive (reduced motion, offline, unlicensed asset) the same status shows as a plain HTML strip.
import { mountRiveAsset } from "/assets/rive/rive-stage.js";

const LABEL = {
  locked: "Gate locked",
  jammed: "Jammed: revise and check again",
  unlocked: "Unlocked",
};

const CSS = `
.gn-machine{width:min(240px,100%);flex:none;align-self:center;margin:0 auto 8px}
.gn-machine-static{position:relative;aspect-ratio:2/1;border-radius:14px;background:#17324D;border:3px solid #0d1f33;color:#fff;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:10px;padding:10px 16px;font:700 .85rem/1.2 'Segoe UI',system-ui,sans-serif}
.gn-machine-light{width:14px;height:14px;border-radius:50%;background:#F2C15B;border:2px solid #0d1f33}
.gn-machine[data-status="jammed"] .gn-machine-light{background:#E2674A}
.gn-machine[data-status="unlocked"] .gn-machine-light{background:#4cc38a}
.gn-machine-bar{width:100%;height:6px;border-radius:3px;background:#2c4a66;overflow:hidden}
.gn-machine-bar i{display:block;height:100%;width:0;background:#1FA6A2}
`;

export function statusOf(mount) {
  if (mount.querySelector(".gatesolved")) return "unlocked";
  if (mount.querySelector(".gatefeedback.bad")) return "jammed";
  return "locked";
}

export function progressOf(doc = document) {
  const all = doc.querySelectorAll("#badges .badge").length;
  return all ? doc.querySelectorAll("#badges .badge.earned").length / all : 0;
}

const machines = new Map(); // .gatemount -> { host, ctl }

function build(mount) {
  const host = document.createElement("div");
  host.className = "gn-machine";
  host.setAttribute("aria-hidden", "true");
  host.dataset.gnSkip = "";
  host.innerHTML =
    '<div class="gn-machine-static"><span class="gn-machine-light"></span><span class="gn-machine-label"></span><span class="gn-machine-bar"><i></i></span></div>';
  mount.before(host);
  const ctl = mountRiveAsset(host, "gate-machine", { fallback: host.firstElementChild });
  return { host, ctl };
}

function paint(entry, mount) {
  const status = statusOf(mount);
  const progress = progressOf();
  const { host, ctl } = entry;
  if (host.dataset.status !== status) {
    host.dataset.status = status;
    host.querySelector(".gn-machine-label").textContent = LABEL[status];
  }
  host.querySelector(".gn-machine-bar i").style.width = `${Math.round(progress * 100)}%`;
  ctl.set("status", status);
  ctl.set("progress", progress);
}

function sweep() {
  for (const [mount, entry] of machines) {
    if (!mount.isConnected) {
      entry.ctl.dispose();
      entry.host.remove();
      machines.delete(mount);
    }
  }
  for (const mount of document.querySelectorAll(".gatemount[data-gate]")) {
    let entry = machines.get(mount);
    if (!entry || !entry.host.isConnected) {
      entry = build(mount);
      machines.set(mount, entry);
    }
    paint(entry, mount);
  }
}

let started = false;
export function start() {
  if (started || typeof document === "undefined") return;
  started = true;
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.append(style);
  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      sweep();
    });
  };
  new MutationObserver(schedule).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class"],
  });
  sweep();
}
