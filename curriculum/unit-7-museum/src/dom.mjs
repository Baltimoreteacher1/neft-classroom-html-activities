// Small DOM helpers, the live region and motion preferences. No framework.
import { prefersCalm, rememberMotion, storedMotion } from "../../../shared/arena3d/motion.mjs";
import { html, text } from "./i18n/i18n.mjs";

export function h(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (k === "class") node.className = v;
    else if (k === "msg") node.innerHTML = html(v); // html() escapes every string and parameter it renders
    else if (k === "data") Object.assign(node.dataset, v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  node.append(...kids.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}
const NS = "http://www.w3.org/2000/svg";
export function s(tag, attrs = {}, ...kids) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined && v !== false) node.setAttribute(k, v);
  node.append(...kids.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}
export const btn = (msg, onclick, cls = "btn", attrs = {}) => h("button", { type: "button", class: cls, onclick, msg, ...attrs });

let live;
let timer;
/** Speak a message to screen readers. Repeated text is announced again. */
export function announce(msg) {
  live ??= document.getElementById("live");
  clearTimeout(timer);
  const line = typeof msg === "string" && msg.includes(" ") ? msg : text(msg);
  live.textContent = "";
  timer = setTimeout(() => {
    live.textContent = line;
  }, 60);
}

// The site-wide motion choice (ewl-motion) is the only motion setting: a student's choice beats the device.
const watchers = new Set();
export const isCalm = prefersCalm;
export const motionChoice = () => storedMotion() ?? "auto";
export function onMotion(fn) {
  watchers.add(fn);
}
export function syncMotion() {
  for (const fn of watchers) fn();
}
export function chooseMotion(choice) {
  if (choice !== "auto") rememberMotion(choice === "calm");
  else {
    try {
      localStorage.removeItem("ewl-motion");
    } catch {
      /* storage blocked: nothing was saved */
    }
  }
  syncMotion();
}
globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.addEventListener?.("change", syncMotion);
globalThis.addEventListener?.("storage", (e) => e.key === "ewl-motion" && syncMotion());

const PATHS = {
  sound: "M4 9v6h4l5 4V5L8 9zM17 9l4 6M21 9l-4 6", soundOn: "M4 9v6h4l5 4V5L8 9zM16 8.5a5 5 0 010 7",
  up: "M12 5l7 8h-4v6H9v-6H5z", down: "M12 19l-7-8h4V5h6v6h4z", left: "M5 12l8-7v4h6v6h-6v4z", right: "M19 12l-8 7v-4H5V9h6V5z",
  speak: "M4 9v6h4l5 4V5L8 9zM16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12", gear: "M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2",
  book: "M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14", cube: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9", list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  check: "M5 13l4 4L19 7", lock: "M6 11h12v9H6zM9 11V8a3 3 0 016 0v3", star: "M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2 6.4 20.3l1.2-6.3L3 9.6l6.3-.8z", back: "M15 5l-7 7 7 7", gem: "M7 4h10l4 5-9 11L3 9zM3 9h18M9 9l3 11 3-11",
  drop: "M12 4c4 5 6 7.5 6 10.5a6 6 0 01-12 0C6 11.500 8 9 12 4z", key: "M14 7a4 4 0 11-2.800 6.800L9 16H7v2H5v2H3v-3l7.200-7.200A4 4 0 0114 7z",
};
const FILLED = new Set(["up", "down", "left", "right"]);
export function icon(name, cls = "icon") {
  const solid = FILLED.has(name);
  return s("svg", { viewBox: "0 0 24 24", class: cls, "aria-hidden": "true", focusable: "false", fill: solid ? "currentColor" : "none", stroke: solid ? "none" : "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" }, s("path", { d: PATHS[name] }));
}
export const iconBtn = (name, label, onclick, cls = "icon-btn", attrs = {}) => h("button", { type: "button", class: cls, onclick, "aria-label": text(label), title: text(label), ...attrs }, icon(name));
