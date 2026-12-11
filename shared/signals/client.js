// Anonymous activity signals: the browser side. One module for the front pages and the Practice Lab.
//
// What it does: counts that an activity was started, reached a point, asked for help, finished or left, and
// sends those counts in small batches to /api/signals/event. What it never does: create or store an id of any
// kind, set a cookie, read the user agent, or send text, a name, a class code or a time.
// The only thing kept on the device is the opt-out switch (OPT_OUT_KEY). Everything else lives in memory
// and is gone when the page closes.
//
// Nothing is sent when the browser sends Global Privacy Control or Do Not Track, when this device has opted
// out, on a teacher, class, family or writing page (PRIVATE_PATH_RE), or off thelanguagepage.com (SIGNAL_HOST_RE).
// The one exception to the private-page rule is reportOptIn(): an explicit, button-pressed total under a fixed
// opt-in id (OPT_IN_IDS) on the one page that id belongs to. Every other rule above still applies to it.
import {
  ACTIVITY_ID_RE,
  ENDPOINT,
  MAX_EVENTS_PER_REQUEST,
  OPT_IN_IDS,
  OPT_OUT_KEY,
  PRIVATE_PATH_RE,
  SIGNAL_HOST_RE,
  STEP_MAX,
} from "./vocab.js";

const FLUSH_MS = 4000;
const MAX_QUEUE = 60;
const MAX_HINTS_PER_VISIT = 12;

let queue = [];
let timer = 0;
const live = new Map();
/** Holds the choice for this tab when storage is blocked, so pressing "off" still stops counting. */
let memoryOff = false;

function readOptOut() {
  if (memoryOff) return true;
  try {
    return localStorage.getItem(OPT_OUT_KEY) === "1";
  } catch {
    return false;
  }
}

/** True when the browser itself asks not to be counted. */
export function browserSaysNo(nav = globalThis.navigator, win = globalThis.window) {
  const dnt = nav?.doNotTrack ?? win?.doNotTrack ?? nav?.msDoNotTrack;
  return nav?.globalPrivacyControl === true || dnt === "1" || dnt === "yes";
}

export const isOptedOut = () => readOptOut();

/** Why signals are off, or "" when they are on. Used by the tests and the toggle's status line. */
export function offReason(path = globalThis.location?.pathname || "") {
  return baseOffReason() || (PRIVATE_PATH_RE.test(path) ? "private-page" : "");
}

/** The rules that hold on every page, opt-in or not: the host, the browser's own signal, this device's switch. */
function baseOffReason() {
  const host = globalThis.location?.hostname;
  if (host && !SIGNAL_HOST_RE.test(host)) return "host";
  if (browserSaysNo()) return "browser";
  if (readOptOut()) return "device";
  return "";
}

export function setOptOut(off) {
  memoryOff = off;
  try {
    if (off) localStorage.setItem(OPT_OUT_KEY, "1");
    else localStorage.removeItem(OPT_OUT_KEY);
  } catch {
    /* storage blocked: the choice holds for this tab only */
  }
  if (off) {
    queue = [];
    live.clear();
  }
}

function send(events) {
  const body = JSON.stringify({ events });
  try {
    if (navigator.sendBeacon?.(ENDPOINT, new Blob([body], { type: "application/json" }))) return;
  } catch {
    /* fall through to fetch */
  }
  try {
    fetch(ENDPOINT, {
      method: "POST",
      body,
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      credentials: "omit",
    }).catch(() => {});
  } catch {
    /* a lost count is fine */
  }
}

/** Send what is queued. Called on a timer, when the queue is long, and when the page is hidden. */
export function flush() {
  clearTimeout(timer);
  timer = 0;
  if (!queue.length) return;
  if (offReason()) {
    queue = [];
    return;
  }
  while (queue.length) send(queue.splice(0, MAX_EVENTS_PER_REQUEST));
}

function push(id, event, step) {
  if (offReason()) return;
  queue.push([id, event, Math.max(0, Math.min(STEP_MAX, step | 0))]);
  if (queue.length >= MAX_QUEUE) queue.shift();
  if (queue.length >= MAX_EVENTS_PER_REQUEST) flush();
  else if (!timer) timer = setTimeout(flush, FLUSH_MS);
}

/** Tenths of the way through: position 0 of 5 is 0, the last item is 8, finishing is reported as 9. */
export const bucketOf = (position, total) =>
  total > 0 ? Math.max(0, Math.min(STEP_MAX - 1, Math.floor((position / total) * 10))) : 0;

/**
 * Begin counting one activity visit. Returns { step, hint, complete, end }. A second call for the same id
 * while one is open returns the open one, so a re-render never counts a second start.
 * `step(bucket)` reports reaching a point once; `hint()` counts a help request; `complete()` ends the visit as
 * finished; `end()` ends it, and counts a quit if it was not finished.
 */
export function trackActivity(id) {
  const none = { step() {}, hint() {}, complete() {}, end() {} };
  if (!ACTIVITY_ID_RE.test(id) || offReason()) return none;
  if (live.has(id)) return live.get(id);
  let reached = 0;
  let hints = 0;
  let done = false;
  const seen = new Set();
  const visit = {
    step(bucket) {
      const b = Math.max(1, Math.min(STEP_MAX - 1, bucket | 0));
      if (done || seen.has(b)) return;
      seen.add(b);
      reached = Math.max(reached, b);
      push(id, "step", b);
    },
    hint() {
      if (done || hints >= MAX_HINTS_PER_VISIT) return;
      hints++;
      push(id, "hint", reached);
    },
    complete() {
      if (done) return;
      done = true;
      push(id, "complete", STEP_MAX);
      live.delete(id);
    },
    end() {
      if (done) return;
      done = true;
      push(id, "quit", reached);
      live.delete(id);
    },
  };
  live.set(id, visit);
  push(id, "start", 0);
  return visit;
}

/**
 * Send an explicit opt-in total: `n` `complete` events under one OPT_IN_IDS id, sent at once and never queued.
 * Allowed on a private page only for that id's own page, and only inside the handler of a real user gesture
 * (pass the click event: it must be trusted, and the browser's transient activation must be live where it
 * reports one). GPC / Do Not Track, the device opt-out and the host rule still stop it. Nothing but the fixed
 * id, event and step bucket is sent. `n` is capped at MAX_EVENTS_PER_REQUEST.
 * Returns { sent, reason } where reason is "" when sent, else
 * "id" | "gesture" | "page" | "host" | "browser" | "device" | "none".
 */
export function reportOptIn(id, n, gesture) {
  const page = Object.hasOwn(OPT_IN_IDS, id) ? OPT_IN_IDS[id] : null;
  if (!page || !ACTIVITY_ID_RE.test(id)) return { sent: 0, reason: "id" };
  const activation = globalThis.navigator?.userActivation;
  if (gesture?.isTrusted !== true || activation?.isActive === false)
    return { sent: 0, reason: "gesture" };
  const path = globalThis.location?.pathname || "";
  if (![page, page.slice(0, -1), `${page}index.html`].includes(path))
    return { sent: 0, reason: "page" };
  const off = baseOffReason();
  if (off) return { sent: 0, reason: off };
  const count = Math.max(0, Math.min(MAX_EVENTS_PER_REQUEST, Math.floor(Number(n) || 0)));
  if (!count) return { sent: 0, reason: "none" };
  send(Array.from({ length: count }, () => [id, "complete", STEP_MAX]));
  return { sent: count, reason: "" };
}

/** End every open visit as a quit and send what is queued. */
export function endAll() {
  for (const visit of [...live.values()]) visit.end();
  flush();
}

/**
 * Wire every [data-signals-toggle] button. The page supplies all wording (so it follows the page's language);
 * this only sets data-state ("on" | "off" | "browser") on the button and on [data-signals-status], plus
 * aria-pressed, and the page's CSS shows the matching text. "browser" means GPC or Do Not Track is on: nothing
 * is counted and the button cannot turn counting back on.
 */
export function bindToggles(root = document) {
  for (const el of root.querySelectorAll("[data-signals-toggle]")) {
    if (el.dataset.signalsBound) continue;
    el.dataset.signalsBound = "1";
    const status = el.dataset.signalsStatus ? root.querySelector(el.dataset.signalsStatus) : null;
    const paint = () => {
      const state = browserSaysNo()
        ? "browser"
        : readOptOut() || offReason() === "host"
          ? "off"
          : "on";
      el.dataset.state = state;
      if (status) status.dataset.state = state;
      el.setAttribute("aria-pressed", String(state === "on"));
      el.disabled = state === "browser";
    };
    el.addEventListener("click", () => {
      setOptOut(!readOptOut());
      paint();
    });
    paint();
  }
}

if (typeof document !== "undefined" && typeof addEventListener === "function") {
  addEventListener("pagehide", endAll);
  addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", () => bindToggles());
  else bindToggles();
  // Pages that build their markup after load (the Practice Lab) ask for another pass.
  addEventListener("signals:bind", () => bindToggles());
}
