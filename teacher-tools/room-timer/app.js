// Classroom Timer page (teacher-tools/room-timer/app.js). Runs offline; the only thing saved is your settings.
import { registerKeys } from "/assets/tt-kit/backup.js";
import { chime, unlock } from "./chime.js";
import {
  adjust,
  adjustStep,
  agendaPosition,
  agendaTotalMs,
  cleanStationConfig,
  createClock,
  elapsedMs,
  EXAMPLE_AGENDA,
  formatClock,
  isDone,
  isRunning,
  parseAgenda,
  pause,
  PRESETS,
  remainingMs,
  reset,
  rotationTable,
  start,
  stationSteps,
  stepStartMs,
} from "./timer-logic.js";
import { keepAwake, supported as wakeSupported, watch } from "./wakelock.js";

const KEY = "ttkit:v1:room-timer";
const MODES = [
  { id: "down", label: "Countdown" },
  { id: "up", label: "Stopwatch" },
  { id: "agenda", label: "Agenda" },
  { id: "stations", label: "Stations" },
];
const THEMES = ["calm", "light", "board", "contrast"];
const SIZES = ["m", "l", "xl"];

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};

const prefs = {
  theme: "calm",
  size: "l",
  sound: true,
  mode: "down",
  minutes: 5,
  agendaText: EXAMPLE_AGENDA,
  st: { n: 4, minutes: 8, switchSec: 30, names: "" },
  helpSeen: false,
};

let storageOk = true;
let clock = createClock(0);
let steps = [];
let finished = false;
let lastIndex = 0;
let presetLabel = "";
let roundCells = [];
let lastView = "";
let lastRound = -2;

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!raw || typeof raw !== "object") return;
    if (THEMES.includes(raw.theme)) prefs.theme = raw.theme;
    if (SIZES.includes(raw.size)) prefs.size = raw.size;
    if (MODES.some((m) => m.id === raw.mode)) prefs.mode = raw.mode;
    prefs.sound = raw.sound !== false;
    prefs.helpSeen = raw.helpSeen === true;
    const min = Number(raw.minutes);
    if (min >= 0.5 && min <= 360) prefs.minutes = min;
    if (typeof raw.agendaText === "string") prefs.agendaText = raw.agendaText.slice(0, 4000);
    if (raw.st && typeof raw.st === "object") prefs.st = { ...prefs.st, ...raw.st, names: String(raw.st.names ?? "").slice(0, 300) };
  } catch {
    storageOk = false;
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, ...prefs }));
  } catch {
    storageOk = false;
  }
}

function announce(message) {
  const live = $("announce");
  live.textContent = "";
  setTimeout(() => {
    live.textContent = message;
  }, 50);
}

const stationCfg = () => cleanStationConfig(prefs.st);

/** Builds the clock and steps for the current mode and puts the timer back at the start. */
function applyMode() {
  finished = false;
  lastIndex = 0;
  lastRound = -2;
  lastView = "";
  keepAwake(false);
  const mode = prefs.mode;
  if (mode === "agenda") steps = parseAgenda(prefs.agendaText).steps;
  else if (mode === "stations") steps = stationSteps(stationCfg());
  else steps = [];
  const total = mode === "down" ? prefs.minutes * 60000 : mode === "up" ? 0 : agendaTotalMs(steps);
  clock = createClock(total);
  buildRotation();
  render();
}

function buildRotation() {
  const host = $("rotation");
  roundCells = [];
  host.hidden = prefs.mode !== "stations";
  if (host.hidden) return host.replaceChildren();
  const cfg = stationCfg();
  const rows = rotationTable(cfg);
  const head = el("tr", {}, el("th", { scope: "col", textContent: "Group" }));
  for (let r = 0; r < cfg.n; r++) {
    const th = el("th", { scope: "col", textContent: `Round ${r + 1}` });
    roundCells[r] = [th];
    head.append(th);
  }
  const body = rows.map((row) => {
    const tr = el("tr", {}, el("th", { scope: "row", textContent: row.group }));
    row.stations.forEach((name, r) => {
      const td = el("td", { textContent: name });
      roundCells[r].push(td);
      tr.append(td);
    });
    return tr;
  });
  host.replaceChildren(el("table", {}, el("caption", { className: "tt-sr", textContent: "Where each group goes in each round" }), el("thead", {}, head), el("tbody", {}, ...body)));
}

function activeRound(index) {
  for (let i = index; i < steps.length; i++) if (steps[i].round != null) return steps[i].round;
  return steps[index]?.round ?? -1;
}

function describe(now) {
  const e = elapsedMs(clock, now);
  if (prefs.mode === "up") return { text: formatClock(e, "down"), fill: 0, label: "Stopwatch", next: "", index: -1 };
  if (prefs.mode === "down") {
    const rem = remainingMs(clock, now);
    return { text: formatClock(rem), fill: clock.durationMs ? e / clock.durationMs : 0, label: presetLabel || "Countdown", next: "", index: -1 };
  }
  if (!steps.length) return { text: "0:00", fill: 0, label: "", next: "", index: -1, empty: true };
  const pos = agendaPosition(steps, e);
  const step = steps[pos.index];
  const nextStep = steps[pos.index + 1];
  return {
    text: formatClock(pos.stepRemainingMs),
    fill: pos.done ? 1 : pos.stepElapsedMs / (step.sec * 1000),
    label: step.label,
    next: nextStep ? `Next: ${nextStep.label} (${formatClock(nextStep.sec * 1000)})` : "Last step",
    index: pos.index,
  };
}

function render() {
  const now = Date.now();
  const v = describe(now);
  const stage = $("stage");
  const key = `${v.text}|${v.label}|${finished}|${isRunning(clock)}|${v.index}`;
  const bar = Math.min(100, Math.max(0, v.fill * 100));
  $("fill").style.width = `${bar.toFixed(1)}%`;
  if (key === lastView) return;
  lastView = key;
  $("clock").textContent = v.text;
  if (v.text.length > 5) stage.dataset.long = "";
  else delete stage.dataset.long;
  $("label").textContent = finished ? "Time is up" : v.empty ? "Add steps below to build an agenda." : v.label;
  $("next").textContent = finished ? "" : v.next;
  stage.dataset.state = finished ? "done" : isRunning(clock) ? "running" : "idle";
  const running = isRunning(clock);
  $("toggle").textContent = running ? "Pause" : finished ? "Restart" : elapsedMs(clock, now) > 0 ? "Resume" : "Start";
  document.title = running || finished ? `${finished ? "Time is up" : v.text} - Classroom Timer` : "Classroom Timer";
  const round = prefs.mode === "stations" && !finished ? activeRound(Math.max(0, v.index)) : -1;
  if (round !== lastRound) {
    lastRound = round;
    roundCells.forEach((cells, r) => {
      for (const c of cells) {
        if (r === round) c.setAttribute("aria-current", "step");
        else c.removeAttribute("aria-current");
      }
    });
  }
  renderAgendaMarker(v.index);
  $("minus").disabled = $("plus").disabled = prefs.mode === "up";
  $("skip").hidden = !(prefs.mode === "agenda" || prefs.mode === "stations");
}

function renderAgendaMarker(index) {
  $("agenda-list").querySelectorAll("li").forEach((li, i) => {
    if (i === index && isRunning(clock)) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  });
}

function finish() {
  finished = true;
  clock = { ...clock, accumulatedMs: clock.durationMs, startedAt: null };
  keepAwake(false);
  if (prefs.sound) chime("done");
  announce("Time is up.");
  render();
}

function tick() {
  if (isRunning(clock)) {
    const now = Date.now();
    if (steps.length && prefs.mode !== "down") {
      const pos = agendaPosition(steps, elapsedMs(clock, now));
      if (pos.done) return finish();
      if (pos.index !== lastIndex) {
        lastIndex = pos.index;
        if (prefs.sound) chime("step");
        announce(`Now: ${steps[pos.index].label}`);
      }
    } else if (prefs.mode === "down" && isDone(clock, now)) return finish();
  }
  render();
}

function toggle() {
  unlock();
  const now = Date.now();
  if (finished || (prefs.mode !== "up" && prefs.mode !== "down" && !steps.length)) {
    if (!finished) return announce("Add at least one agenda step first.");
    applyMode();
  }
  if (isRunning(clock)) {
    clock = pause(clock, now);
    keepAwake(false);
    announce("Paused.");
  } else {
    clock = start(clock, now);
    keepAwake(true);
    announce("Started.");
  }
  lastView = "";
  render();
}

function addMinute(sign) {
  if (prefs.mode === "up") return;
  const now = Date.now();
  if (prefs.mode === "down") {
    clock = adjust(clock, sign * 60000, now);
    if (finished && remainingMs(clock, now) > 0) finished = false;
  } else if (steps.length) {
    const index = agendaPosition(steps, elapsedMs(clock, now)).index;
    steps = adjustStep(steps, index, sign * 60);
    clock = { ...clock, durationMs: agendaTotalMs(steps) };
    finished = false;
  }
  announce(sign > 0 ? "Added a minute." : "Removed a minute.");
  lastView = "";
  render();
}

function skipStep() {
  const now = Date.now();
  const index = agendaPosition(steps, elapsedMs(clock, now)).index;
  if (index >= steps.length - 1) return finish();
  const target = stepStartMs(steps, index + 1);
  clock = { ...clock, accumulatedMs: target, startedAt: isRunning(clock) ? now : null };
  lastIndex = index + 1;
  announce(`Now: ${steps[index + 1].label}`);
  lastView = "";
  render();
}

function resetTimer() {
  applyMode();
  announce("Reset.");
}

function renderModes() {
  $("mode-choices").replaceChildren(
    ...MODES.map((m) => {
      const input = el("input", { type: "radio", name: "mode", value: m.id, checked: m.id === prefs.mode });
      input.addEventListener("change", () => {
        prefs.mode = m.id;
        presetLabel = "";
        save();
        showPanel();
        applyMode();
      });
      return el("label", {}, input, el("span", { textContent: m.label }));
    }),
  );
}

function showPanel() {
  for (const m of MODES) $(`panel-${m.id}`).hidden = m.id !== prefs.mode;
  $("minutes").value = prefs.minutes;
  renderPresets();
}

function renderPresets() {
  $("presets").replaceChildren(
    ...PRESETS.map((p) => {
      const b = el("button", { type: "button", textContent: `${p.label} ${p.minutes}` });
      b.setAttribute("aria-pressed", String(prefs.minutes === p.minutes && presetLabel === p.label));
      b.setAttribute("aria-label", `${p.label}, ${p.minutes} minute${p.minutes === 1 ? "" : "s"}`);
      b.addEventListener("click", () => {
        prefs.minutes = p.minutes;
        presetLabel = p.label;
        $("minutes").value = p.minutes;
        save();
        renderPresets();
        applyMode();
        $("toggle").focus();
      });
      return b;
    }),
  );
}

function renderAgendaPreview() {
  const { steps: parsed, errors } = parseAgenda(prefs.agendaText);
  $("agenda-errors").textContent = errors.length ? `Could not read: ${errors.join("; ")}. Start a line with the minutes, like "5 Do Now".` : "";
  $("agenda-list").replaceChildren(...parsed.map((s) => el("li", {}, s.label, el("span", { textContent: formatClock(s.sec * 1000) }))));
}

function syncStationInputs() {
  const cfg = stationCfg();
  $("st-n").value = cfg.n;
  $("st-min").value = cfg.minutes;
  $("st-sw").value = cfg.switchSec;
}

function setFull(on) {
  const stage = $("stage");
  if (on && stage.requestFullscreen) {
    stage.requestFullscreen().catch(() => stage.classList.add("is-stage"));
  } else if (on) {
    stage.classList.add("is-stage");
  } else {
    stage.classList.remove("is-stage");
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  syncFullLabel();
}

function syncFullLabel() {
  const on = Boolean(document.fullscreenElement) || $("stage").classList.contains("is-stage");
  $("full").textContent = on ? "Exit full screen" : "Full screen";
}

const inFull = () => Boolean(document.fullscreenElement) || $("stage").classList.contains("is-stage");

function setSound(on) {
  prefs.sound = on;
  $("sound").textContent = on ? "Sound on" : "Sound off";
  $("sound").setAttribute("aria-pressed", String(on));
  save();
}

function setHelp(open) {
  $("help").hidden = !open;
  $("help-toggle").setAttribute("aria-expanded", String(open));
}

function bind() {
  $("toggle").addEventListener("click", toggle);
  $("reset").addEventListener("click", resetTimer);
  $("plus").addEventListener("click", () => addMinute(1));
  $("minus").addEventListener("click", () => addMinute(-1));
  $("skip").addEventListener("click", skipStep);
  $("full").addEventListener("click", () => setFull(!inFull()));
  document.addEventListener("fullscreenchange", syncFullLabel);
  $("sound").addEventListener("click", () => {
    unlock();
    setSound(!prefs.sound);
    if (prefs.sound) chime("step");
  });
  $("minutes").addEventListener("change", (e) => {
    const n = Number(e.target.value);
    if (!(n >= 0.5 && n <= 360)) return announce("Enter between 0.5 and 360 minutes.");
    prefs.minutes = n;
    presetLabel = "";
    save();
    renderPresets();
    applyMode();
  });
  $("agenda-text").addEventListener("input", (e) => {
    prefs.agendaText = e.target.value;
    save();
    renderAgendaPreview();
    applyMode();
  });
  $("agenda-example").addEventListener("click", () => {
    prefs.agendaText = EXAMPLE_AGENDA;
    $("agenda-text").value = EXAMPLE_AGENDA;
    save();
    renderAgendaPreview();
    applyMode();
  });
  const stationInput = () => {
    prefs.st = { n: $("st-n").value, minutes: $("st-min").value, switchSec: $("st-sw").value, names: $("st-names").value };
    save();
    applyMode();
  };
  for (const id of ["st-n", "st-min", "st-sw", "st-names"]) $(id).addEventListener("change", stationInput);
  $("st-names").addEventListener("input", () => {
    prefs.st.names = $("st-names").value;
    save();
  });
  $("st-print").addEventListener("click", () => print());
  $("theme").addEventListener("change", (e) => {
    prefs.theme = e.target.value;
    $("stage").dataset.theme = prefs.theme;
    save();
  });
  $("size").addEventListener("change", (e) => {
    prefs.size = e.target.value;
    $("stage").dataset.size = prefs.size;
    save();
  });
  $("help-toggle").addEventListener("click", () => setHelp($("help").hidden));
  $("help-close").addEventListener("click", () => {
    prefs.helpSeen = true;
    save();
    setHelp(false);
  });
  addEventListener("keydown", onKey);
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && tick());
}

function onKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape" && $("stage").classList.contains("is-stage")) return setFull(false);
  const target = e.target;
  if (target.closest?.("input, textarea, select, [contenteditable]")) return;
  const key = e.key.toLowerCase();
  if (key === " ") {
    if (target.closest?.("button, a, summary")) return;
    e.preventDefault();
    toggle();
  } else if (key === "r") resetTimer();
  else if (key === "+" || key === "=") addMinute(1);
  else if (key === "-" || key === "_") addMinute(-1);
  else if (key === "n" && (prefs.mode === "agenda" || prefs.mode === "stations")) skipStep();
  else if (key === "f") setFull(!inFull());
  else if (key === "m") setSound(!prefs.sound);
}

load();
registerKeys(KEY);
$("stage").dataset.theme = prefs.theme;
$("stage").dataset.size = prefs.size;
$("theme").value = prefs.theme;
$("size").value = prefs.size;
$("agenda-text").value = prefs.agendaText;
$("st-names").value = prefs.st.names;
syncStationInputs();
renderModes();
showPanel();
renderAgendaPreview();
setSound(prefs.sound);
const wakeText = (active) =>
  !wakeSupported()
    ? "This browser cannot keep the screen awake. If the screen dims, turn off auto-lock on your device."
    : active
      ? "The screen is being kept awake while the timer runs."
      : "The screen stays awake while the timer runs.";
const setWakeNote = (active) => {
  $("wake-note").textContent = wakeText(active) + (storageOk ? "" : " This browser is blocking saved settings, so your choices will not be remembered.");
};
watch(setWakeNote);
setWakeNote(false);
bind();
applyMode();
setHelp(!prefs.helpSeen);
setInterval(tick, 250);
