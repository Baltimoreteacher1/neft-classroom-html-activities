// Classroom Timer logic (teacher-tools/room-timer/timer-logic.js): pure functions, no DOM, no clock of their own.
// Time always comes from a timestamp passed in, never from counting ticks, so background tabs stay correct.

export const MAX_MS = 6 * 3600 * 1000;
const MIN_STEP_SEC = 5;
const MAX_STEP_SEC = 3 * 3600;
export const MAX_STATIONS = 10;

export const PRESETS = [
  { id: "quick", label: "Quick think", minutes: 1 },
  { id: "talk", label: "Turn and talk", minutes: 2 },
  { id: "exit", label: "Exit ticket", minutes: 3 },
  { id: "donow", label: "Do Now", minutes: 5 },
  { id: "write", label: "Silent write", minutes: 8 },
];

export const EXAMPLE_AGENDA = "5 Do Now\n3 Teacher model\n10 Partner practice\n2 Share out\n3 Exit ticket";

/** Seconds to "M:SS" (or "H:MM:SS"). Countdown rounds up so 0:00 only shows when time is truly up. */
export function formatClock(ms, round = "up") {
  const total = Math.max(0, round === "up" ? Math.ceil(ms / 1000) : Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

const clampMs = (ms) => Math.min(MAX_MS, Math.max(0, ms));

export const createClock = (durationMs = 0) => ({ durationMs: clampMs(durationMs), accumulatedMs: 0, startedAt: null });
export const isRunning = (c) => c.startedAt !== null;
export const elapsedMs = (c, now) => c.accumulatedMs + (isRunning(c) ? Math.max(0, now - c.startedAt) : 0);
export const remainingMs = (c, now) => Math.max(0, c.durationMs - elapsedMs(c, now));
export const start = (c, now) => (isRunning(c) ? c : { ...c, startedAt: now });
export const pause = (c, now) => (isRunning(c) ? { ...c, accumulatedMs: elapsedMs(c, now), startedAt: null } : c);
export const reset = (c) => ({ ...c, accumulatedMs: 0, startedAt: null });
export const setDuration = (c, durationMs) => ({ ...reset(c), durationMs: clampMs(durationMs) });
/** Adds or removes time without restarting. Never drops the total below what has already passed. */
export function adjust(c, deltaMs, now) {
  return { ...c, durationMs: clampMs(Math.max(elapsedMs(c, now), c.durationMs + deltaMs)) };
}
export const isDone = (c, now) => c.durationMs > 0 && elapsedMs(c, now) >= c.durationMs;

// Agenda ---------------------------------------------------------------------------------------------------

const TIME = String.raw`(\d+(?:\.\d+)?|\d+:\d{2})`;
const UNIT = String.raw`(?:\s*(?:m|min|mins|minutes?)\b)?`;
const LEAD = new RegExp(`^${TIME}${UNIT}\\s*[-:,.)]?\\s+(.+)$`, "i");
const LEAD_TIGHT = new RegExp(`^${TIME}\\s*(?:m|min|mins|minutes?)\\s*[-:,.)]?\\s*(.+)$`, "i");
const TRAIL = new RegExp(`^(.+?)[\\s,;-]+${TIME}${UNIT}$`, "i");

function toSeconds(text) {
  if (text.includes(":")) {
    const [m, s] = text.split(":").map(Number);
    return m * 60 + s;
  }
  return Math.round(Number(text) * 60);
}

/** "5 Do Now", "2:30 Write", "Share, 3" -> { steps: [{label, sec}], errors: [line text] }. */
export function parseAgenda(text) {
  const steps = [];
  const errors = [];
  for (const raw of String(text ?? "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(LEAD_TIGHT) || line.match(LEAD) || line.match(TRAIL);
    const [label, time] = m ? (LEAD_TIGHT.test(line) || LEAD.test(line) ? [m[2], m[1]] : [m[1], m[2]]) : [];
    const sec = time ? toSeconds(time) : 0;
    if (!label || !sec) {
      errors.push(line);
      continue;
    }
    steps.push({ label: label.trim().slice(0, 60), sec: Math.min(MAX_STEP_SEC, Math.max(MIN_STEP_SEC, sec)) });
  }
  return { steps, errors };
}

export function agendaToText(steps) {
  return steps
    .map((s) => `${s.sec % 60 ? `${Math.floor(s.sec / 60)}:${String(s.sec % 60).padStart(2, "0")}` : s.sec / 60} ${s.label}`)
    .join("\n");
}

export const agendaTotalMs = (steps) => steps.reduce((n, s) => n + s.sec * 1000, 0);

/** Where the agenda is after elapsedMs: current step, time left in it, and whether it has finished. */
export function agendaPosition(steps, elapsed) {
  let left = elapsed;
  for (let i = 0; i < steps.length; i++) {
    const len = steps[i].sec * 1000;
    if (left < len) return { index: i, stepRemainingMs: len - left, stepElapsedMs: left, done: false };
    left -= len;
  }
  return { index: Math.max(0, steps.length - 1), stepRemainingMs: 0, stepElapsedMs: 0, done: steps.length > 0 };
}

/** Elapsed time at which step `index` starts. Used to skip to the next step. */
export const stepStartMs = (steps, index) => steps.slice(0, index).reduce((n, s) => n + s.sec * 1000, 0);

/** Changes the length of one step by deltaSec (never below 5 seconds). */
export function adjustStep(steps, index, deltaSec) {
  return steps.map((s, i) => (i === index ? { ...s, sec: Math.min(MAX_STEP_SEC, Math.max(MIN_STEP_SEC, s.sec + deltaSec)) } : s));
}

// Stations -------------------------------------------------------------------------------------------------

export const groupLetter = (g) => String.fromCharCode(65 + g);

/** The station index group g visits in round r, with n stations and n groups. */
export const stationFor = (g, r, n) => (g + r) % n;

export function cleanStationConfig({ n, minutes, switchSec, names }) {
  const count = Math.min(MAX_STATIONS, Math.max(2, Math.round(Number(n)) || 4));
  const list = (Array.isArray(names) ? names : String(names ?? "").split(/[,\n]/))
    .map((x) => String(x).trim().slice(0, 30))
    .filter(Boolean);
  return {
    n: count,
    minutes: Math.min(60, Math.max(1, Math.round(Number(minutes)) || 8)),
    switchSec: Math.min(300, Math.max(0, Math.round(Number(switchSec)) || 0)),
    names: Array.from({ length: count }, (_, i) => list[i] || `Station ${i + 1}`),
  };
}

/** Agenda steps for a rotation: n rounds of `minutes`, with an optional switch step between rounds. */
export function stationSteps(cfg) {
  const steps = [];
  for (let r = 0; r < cfg.n; r++) {
    steps.push({ label: `Round ${r + 1} of ${cfg.n}`, sec: cfg.minutes * 60, round: r });
    if (cfg.switchSec && r < cfg.n - 1) steps.push({ label: "Rotate to your next station", sec: cfg.switchSec, round: null });
  }
  return steps;
}

/** Rows of { group: "A", stations: [name per round] }. */
export function rotationTable(cfg) {
  return Array.from({ length: cfg.n }, (_, g) => ({
    group: groupLetter(g),
    stations: Array.from({ length: cfg.n }, (_, r) => cfg.names[stationFor(g, r, cfg.n)]),
  }));
}
