/**
 * Gearworks — the page layer for /curriculum/unit-6-gearworks/.
 *
 * The order of authority: gearworks-model.mjs decides what is true, this file decides what the student sees and
 * what is saved, and the 3D world and Rive draw that state. If either visual layer fails,
 * every question, hint, retry and save still works.
 */

import {
  PROBLEMS_BY_ID,
  SAVE_KEY,
  STATIONS,
  buildSave,
  emptyRecords,
  gradeProblem,
  optionFeedback,
  recordAttempt,
  recordHint,
  reviewList,
  sanitizeSave,
  stationCharges,
  stationProblems,
  summarize,
  TOTAL_CHARGES,
  toNumber,
} from "./gearworks-model.mjs";

import { createCourse, DIRECTIONS, moveBot, nextMachine, wireIsLive } from "./gearworks-course.mjs";

const $ = (sel, root = document) => root.querySelector(sel);

const state = {
  started: false,
  station: 0,
  docked: null,
  queue: [],
  current: null,
  lang: "en",
  sound: true,
  calm: false,
  tries: 0,
  chain: 0,
  attempts: {},
  repair: null,
  hintLevel: 0,
  correct: false,
  records: emptyRecords(),
  guides: {},
  guideTried: {},
};

const els = {
  boot: $("#boot"),
  play: $("#play"),
  finale: $("#finale"),
  finaleCard: $("#finale-card"),
  stem: $("#stem"),
  stemNote: $("#stem-note"),
  answer: $("#answer"),
  feedback: $("#feedback"),
  hint: $("#hint-btn"),
  show: $("#show-btn"),
  check: $("#check-btn"),
  next: $("#next-btn"),
  pips: $("#pips"),
  stationPill: $("#station-pill"),
  count: $("#problem-count"),
  energyFill: $("#energy-fill"),
  energyCount: $("#energy-count"),
  boltCount: $("#bolt-count"),
  chainCount: $("#chain-count"),
  mapReadout: $("#map-readout"),
  routeProgress: $("#route-progress"),
  routeRunner: $("#route-runner"),
  routeStops: [...document.querySelectorAll("[data-route-stop]")],
  chargeChip: $("#boot-charge-chip"),
  resumeNote: $("#resume-note"),
  banner: $("#banner"),
  bannerCard: $("#banner-card"),
  bannerKicker: $("#banner-kicker"),
  bannerTitle: $("#banner-title"),
  bannerBody: $("#banner-body"),
  bannerStat: $("#banner-stat"),
  bannerNext: $("#banner-next"),
  saveState: $("#save-state"),
  start: $("#start-btn"),
};

/* ------------------------------------------------------------------ language -- */

const t = (copy) => (copy && (copy[state.lang] ?? copy.en)) || "";

function staticCopy() {
  for (const el of document.querySelectorAll("[data-en]")) {
    const value = state.lang === "es" ? el.dataset.es : el.dataset.en;
    if (value) el.textContent = value;
  }
  document.documentElement.lang = state.lang;
  const langBtn = $("#lang-btn");
  langBtn.setAttribute("aria-label", state.lang === "es" ? "Cambiar a inglés" : "Switch to Spanish");
  langBtn.firstElementChild.textContent = state.lang === "es" ? "EN" : "ES";
}

/* ---------------------------------------------------------------------- text -- */

/** Turns 5/6 into a stacked fraction, leaving everything else as plain text nodes. */
function mathFragment(value) {
  const text = String(value ?? "");
  const frag = document.createDocumentFragment();
  const pattern = /(\d+)\s*\/\s*(\d+)/g;
  let last = 0;
  let match = pattern.exec(text);
  while (match) {
    if (match.index > last) frag.append(text.slice(last, match.index));
    const wrap = document.createElement("span");
    wrap.className = "mo";
    // The visual fraction has no slash, so give assistive tech the words instead of "five six".
    wrap.setAttribute("role", "img");
    wrap.setAttribute("aria-label", `${match[1]} over ${match[2]}`);
    const frac = document.createElement("span");
    frac.className = "frac";
    frac.setAttribute("aria-hidden", "true");
    const top = document.createElement("span");
    top.textContent = match[1];
    const bottom = document.createElement("span");
    bottom.textContent = match[2];
    frac.append(top, bottom);
    wrap.append(frac);
    frag.append(wrap);
    last = pattern.lastIndex;
    match = pattern.exec(text);
  }
  if (last < text.length) frag.append(text.slice(last));
  return frag;
}

function setMath(el, text) {
  el.textContent = "";
  el.append(mathFragment(text));
}

/* --------------------------------------------------------------------- sound -- */

let audio = null;
function tone(freq, start, length, type = "sine", gain = 0.055) {
  if (!state.sound || !audio) return;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0.0001, audio.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(gain, audio.currentTime + start + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + start + length);
  osc.connect(amp).connect(audio.destination);
  osc.start(audio.currentTime + start);
  osc.stop(audio.currentTime + start + length + 0.03);
}

function play(kind) {
  if (!audio) {
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return;
    }
  }
  try {
    if (audio.state === "suspended") audio.resume();
    if (kind === "good") {
      tone(523.25, 0, 0.16, "triangle");
      tone(659.25, 0.09, 0.18, "triangle");
      tone(783.99, 0.2, 0.26, "triangle");
    } else if (kind === "bad") {
      tone(196, 0, 0.2, "sawtooth", 0.035);
      tone(146.8, 0.12, 0.24, "sine", 0.045);
    } else if (kind === "complete") {
      [392, 523.25, 659.25, 783.99].forEach((f, i) => tone(f, i * 0.11, 0.4, "triangle", 0.05));
    } else {
      tone(330, 0, 0.07, "square", 0.03);
    }
  } catch {
    /* sound is optional */
  }
}

/* ---------------------------------------------------------------------- save -- */

const storage = {
  read() {
    try {
      return sanitizeSave(JSON.parse(localStorage.getItem(SAVE_KEY) || "null"));
    } catch {
      return null;
    }
  },
  write() {
    if (state.repair) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(buildSave({ station: state.station, records: state.records, docked: state.docked })));
      if (els.saveState) els.saveState.dataset.saved = String(Date.now());
    } catch {
      /* private mode: the shift still works, it just cannot resume later */
    }
  },
  clear() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      /* nothing to clear */
    }
  },
};

function snapshot() {
  const summary = summarize(state.records);
  els.energyFill.style.width = `${Math.round(summary.energy * 100)}%`;
  els.energyCount.textContent = `${summary.charges} / ${summary.totalCharges}`;
  els.boltCount.textContent = String(summary.firstTry + summary.comboBolts);
  els.chainCount.textContent = String(state.chain);
  els.chainCount.parentElement?.classList.toggle("is-combo", state.chain > 0 && state.chain % 3 === 0);
  els.energyFill.parentElement?.setAttribute("aria-hidden", "true");
  const routePercent = summary.total ? summary.solved / summary.total : 0;
  els.routeProgress.style.width = `${Math.round(routePercent * 100)}%`;
  els.routeRunner.style.left = `${12.5 + routePercent * 75}%`;
  for (const [index, stop] of els.routeStops.entries()) {
    const stats = stationStats(index);
    stop.classList.toggle("is-cleared", stats.solved === stats.total);
    stop.classList.toggle("is-current", state.started && index === state.station && stats.solved < stats.total);
    stop.classList.toggle("is-locked", index > state.station && stats.solved < stats.total);
  }
  if (state.started && els.mapReadout) {
    const station = STATIONS[state.station];
    const stats = stationStats(state.station);
    els.mapReadout.textContent = state.lang === "es"
      ? `Sector ${state.station + 1} de ${STATIONS.length} · ${stats.solved} de ${stats.total} cargas · ${t(station.name)}`
      : `Sector ${state.station + 1} of ${STATIONS.length} · ${stats.solved} of ${stats.total} charges · ${t(station.name)}`;
  }
  return summary;
}

/* -------------------------------------------------------------------- helpers -- */

function currentProblems() {
  return stationProblems(STATIONS[state.station].id);
}

function solvedInStation() {
  return currentProblems().filter((p) => state.records[p.id]?.solved).length;
}

function updatePips() {
  const problems = currentProblems();
  els.pips.textContent = "";
  for (const p of problems) {
    const li = document.createElement("li");
    const record = state.records[p.id];
    if (record?.solved) li.className = record.first ? "done" : "repair";
    if (p.id === state.current?.id) li.classList.add("now");
    els.pips.append(li);
  }
  els.pips.setAttribute("aria-hidden", "true");
}

/* ------------------------------------------------------------------- rendering -- */

function clearFeedback() {
  els.feedback.className = "feedback";
  els.feedback.textContent = "";
}

function feedback(kind, text, worked, label) {
  els.feedback.className = `feedback has ${kind}`;
  els.feedback.textContent = "";
  const strong = document.createElement("strong");
  strong.textContent =
    label ||
    (kind === "good"
      ? state.lang === "es"
        ? "Eso es correcto. "
        : "That's right. "
      : kind === "tip"
        ? state.lang === "es"
          ? "Pista: "
          : "Hint: "
        : state.lang === "es"
          ? "Todavía no. "
          : "Not yet. ");
  els.feedback.append(strong);
  const p = document.createElement("span");
  p.append(mathFragment(text));
  els.feedback.append(p);
  if (worked) {
    const div = document.createElement("div");
    div.className = "worked";
    div.append(mathFragment(worked));
    els.feedback.append(div);
  }
}

function emptyAnswerNote(message) {
  els.answer.textContent = "";
  const note = document.createElement("p");
  note.className = "stem-note";
  note.textContent = message;
  els.answer.append(note);
}

function buildOptions(problem) {
  const wrap = document.createElement("div");
  wrap.className = "options";
  const short = problem.options.every((o) => t(o).length <= 24);
  if (short) wrap.classList.add("options--two");
  wrap.setAttribute("role", "group");
  wrap.setAttribute(
    "aria-label",
    problem.type === "multi"
      ? state.lang === "es"
        ? "Elige todas las respuestas correctas"
        : "Choose every correct answer"
      : state.lang === "es"
        ? "Elige una respuesta"
        : "Choose one answer",
  );

  for (const opt of problem.options) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "opt";
    button.dataset.id = opt.id;
    button.setAttribute("aria-pressed", "false");
    const key = document.createElement("span");
    key.className = "key";
    key.textContent = opt.id;
    key.setAttribute("aria-hidden", "true");
    const val = document.createElement("span");
    val.className = "val";
    val.append(mathFragment(t(opt)));
    button.append(key, val);
    button.addEventListener("click", () => {
      if (button.disabled || state.correct) return;
      if (problem.type === "choice") {
        for (const other of wrap.querySelectorAll(".opt")) {
          other.setAttribute("aria-pressed", "false");
          other.classList.remove("is-wrong", "is-right");
        }
        button.setAttribute("aria-pressed", "true");
      } else {
        button.setAttribute("aria-pressed", button.getAttribute("aria-pressed") === "true" ? "false" : "true");
      }
      button.classList.remove("is-wrong");
      play("click");
    });
    wrap.append(button);
  }
  return wrap;
}

function buildPower(problem) {
  const wrap = document.createElement("div");
  wrap.className = "power-build";
  const picked = { base: null, exponent: "" };

  const preview = document.createElement("div");
  preview.className = "power-preview";
  const eq = document.createElement("span");
  eq.className = "eq";
  eq.textContent = "?";
  const words = document.createElement("span");
  words.className = "words";
  preview.append(eq, words);

  const draw = () => {
    const base = picked.base ? mathFragment(picked.base) : document.createTextNode("?");
    eq.textContent = "";
    eq.append(base);
    if (picked.exponent !== "") {
      const sup = document.createElement("sup");
      sup.textContent = String(picked.exponent);
      eq.append(sup);
    }
    if (picked.base && picked.exponent !== "" && Number.isFinite(Number(picked.exponent))) {
      words.textContent =
        state.lang === "es"
          ? `${picked.exponent} factores de ${picked.base}`
          : `${picked.exponent} factors of ${picked.base}`;
    } else {
      words.textContent =
        state.lang === "es" ? "Elige la base y el exponente." : "Choose the base and the exponent.";
    }
  };

  const makeRow = (label, items, key, format) => {
    const row = document.createElement("div");
    row.className = "power-row";
    const lab = document.createElement("span");
    lab.className = "power-label";
    lab.textContent = label;
    const tiles = document.createElement("div");
    tiles.className = "tiles";
    for (const item of items) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tile";
      button.dataset.value = String(item);
      button.setAttribute("aria-pressed", "false");
      const inner = document.createElement("span");
      if (format) inner.append(mathFragment(String(item)));
      else inner.textContent = String(item);
      button.append(inner);
      button.addEventListener("click", () => {
        if (state.correct) return;
        picked[key] = item;
        for (const other of tiles.querySelectorAll(".tile")) other.setAttribute("aria-pressed", "false");
        button.setAttribute("aria-pressed", "true");
        draw();
        if (activeMachine && picked.base && picked.exponent !== "" && Number.isFinite(Number(picked.exponent))) {
          const value = picked.base.split("·").map(toNumber).reduce((product, factor) => product * factor, 1);
          worldRenderer?.previewPower(value, picked.exponent);
        }
        play("click");
      });
      tiles.append(button);
    }
    row.append(lab, tiles);
    return row;
  };

  wrap.append(
    makeRow(state.lang === "es" ? "Base" : "Base", problem.baseOptions, "base", true),
    preview,
  );
  const exponentRow = document.createElement("label");
  exponentRow.className = "power-row exponent-entry";
  const exponentLabel = document.createElement("span");
  exponentLabel.className = "power-label";
  exponentLabel.textContent = state.lang === "es" ? "Escribe el exponente" : "Enter the exponent";
  const entry = document.createElement("input");
  entry.className = "exponent-input";
  entry.type = "text";
  entry.inputMode = "numeric";
  entry.pattern = "[0-9]+";
  entry.autocomplete = "off";
  entry.setAttribute("aria-label", exponentLabel.textContent);
  entry.addEventListener("input", () => {
    picked.exponent = entry.value;
    draw();
    const exponent = Number(picked.exponent);
    if (activeMachine && picked.base && Number.isInteger(exponent) && exponent > 0) {
      const value = picked.base.split("·").map(toNumber).reduce((product, factor) => product * factor, 1);
      worldRenderer?.previewPower(value, exponent);
    }
  });
  exponentRow.append(exponentLabel, entry);
  wrap.insertBefore(exponentRow, preview);
  const baseLabel = wrap.querySelector(".power-row .power-label");
  if (baseLabel) baseLabel.textContent = state.lang === "es" ? "Haz clic en la base" : "Click a base";
  draw();
  wrap.readResponse = () => ({ base: picked.base, exponent: Number(picked.exponent) });
  wrap.lock = () => {
    for (const button of wrap.querySelectorAll(".tile")) button.disabled = true;
    entry.disabled = true;
  };
  return wrap;
}

function buildFields(problem) {
  const wrap = document.createElement("div");
  wrap.className = "fields";
  const inputs = new Map();
  for (const field of problem.fields || []) {
    const label = document.createElement("label");
    label.className = `field w-${field.width || "md"}`;
    const caption = document.createElement("span");
    caption.className = "field-label";
    caption.textContent = t(field.label);
    const row = document.createElement("span");
    row.className = "field-row";
    if (field.prefix) {
      const pre = document.createElement("span");
      pre.textContent = field.prefix;
      row.append(pre);
    }
    let input;
    if (field.type === "select") {
      input = document.createElement("select");
      const blank = document.createElement("option");
      blank.value = "";
      blank.textContent = state.lang === "es" ? "Elige…" : "Choose…";
      input.append(blank);
      for (const opt of field.options) {
        const option = document.createElement("option");
        option.value = opt.id;
        option.textContent = t(opt);
        input.append(option);
      }
    } else {
      input = document.createElement("input");
      input.type = "text";
      input.autocomplete = "off";
      input.spellcheck = false;
      input.inputMode = field.numeric !== undefined ? "decimal" : "text";
      input.placeholder = field.placeholder || "";
      input.setAttribute("aria-label", t(field.label));
    }
    label.append(caption, row);
    row.append(input);
    if (field.suffix) {
      const suffix = document.createElement("span");
      suffix.textContent = field.suffix;
      row.append(suffix);
    }
    const packing = problem.packing?.field === field.key ? problem.packing : null;
    if (activeMachine && (problem.machinePeriods || packing)) {
      const readout = document.createElement("span");
      readout.className = "signal-readout";
      readout.setAttribute("role", "status");
      input.addEventListener("input", () => {
        const value = toNumber(input.value);
        if (packing) worldRenderer?.previewCrates(packing.totals, value);
        else worldRenderer?.previewSignals(problem.machinePeriods, value);
        if (!Number.isInteger(value) || value < 1) {
          readout.textContent = "";
          return;
        }
        const es = state.lang === "es";
        if (packing) {
          const [a, b] = packing.totals;
          readout.textContent = es
            ? `${a} ÷ ${value}: sobran ${a % value} · ${b} ÷ ${value}: sobran ${b % value}`
            : `${a} ÷ ${value}: ${a % value} left over · ${b} ÷ ${value}: ${b % value} left over`;
          return;
        }
        readout.textContent = problem.machinePeriods.map((period) => {
          const lit = value % period === 0;
          return es ? `Baliza de ${period} s: ${lit ? "encendida" : "apagada"}` : `${period}s beacon: ${lit ? "on" : "off"}`;
        }).join(" · ");
      });
      wrap.append(readout);
    }
    inputs.set(field.key, { field, input, label });
    wrap.append(label);
  }
  wrap.readResponse = () => {
    const fields = {};
    for (const [key, { input }] of inputs) fields[key] = input.value;
    return { fields };
  };
  wrap.lock = () => {
    for (const { input } of inputs.values()) input.disabled = true;
  };
  wrap.mark = (parts) => {
    for (const part of parts) {
      const entry = inputs.get(part.key);
      if (!entry) continue;
      entry.label.classList.toggle("is-right", part.correct);
      entry.label.classList.toggle("is-wrong", !part.correct);
    }
  };
  wrap.focus = () => {
    const first = [...inputs.values()].find(({ field }) => field.type !== "select") || [...inputs.values()][0];
    first?.input.focus();
  };
  return wrap;
}

function guideKey() {
  const id = STATIONS[state.station].id;
  return id === "reactor" ? "core" : id;
}

function guideCopy(problem) {
  const stationId = STATIONS[state.station].id;
  if (stationId === "reactor") {
    return {
      values: {
        shown: 5,
        h1: 0.2,
        h2: 0.4,
        h3: 0.6,
        h4: 0.8,
        h5: 1,
        productH: 0.3,
        status: state.correct ? "solved" : "idle",
      },
      caption:
        state.lang === "es"
          ? "Todas las ideas juntas: una potencia, una expresión y un factor común."
          : "Every idea at once: a power, an expression, and a common factor.",
    };
  }
  if (stationId === "core") {
    let base = 2;
    let exponent = 5;
    if (problem?.type === "power") {
      base = toNumber(problem.answer.base);
      exponent = problem.answer.exponent;
    } else if (problem?.id === "core-cube-gift") {
      base = 4.2;
      exponent = 3;
    } else if (problem?.id === "core-evaluate-2-6") {
      base = 3;
      exponent = 4;
    } else if (problem?.id === "core-nine-to-sixth") {
      base = 9;
      exponent = 6;
    } else if (problem?.id === "core-fraction-power") {
      base = 0.5;
      exponent = 4;
    } else if (problem?.id === "core-cube-volume") {
      base = 6;
      exponent = 3;
    }
    const shown = Math.max(1, Math.min(5, exponent));
    const values = { shown, status: state.correct ? "solved" : "idle" };
    for (let i = 1; i <= 5; i += 1) {
      const value = Math.min(1, base ** i / base ** Math.min(5, exponent));
      values[`h${i}`] = i <= exponent ? value : 0;
    }
    values.productH = Math.min(1, (base * exponent) / base ** Math.min(5, exponent));
    return {
      values,
      caption:
        state.lang === "es"
          ? `Base ${problem?.type === "power" ? problem.answer.base : base}, exponente ${exponent}. Cada barra es el siguiente factor.`
          : `Base ${problem?.type === "power" ? problem.answer.base : base}, exponent ${exponent}. Each bar is the next factor.`,
    };
  }
  if (stationId === "line") {
    const terms = {
      "line-parts": 5,
      "line-write-miles": 2,
      "line-ribbon": 2,
      "line-snacks": 2,
      "line-equivalent-or-not": 2,
      "line-6x18": 2,
      "line-evaluate-n": 2,
      "line-distribute-four": 4,
    };
    const groups = Math.min(6, terms[problem?.id] || 2);
    const twoExpressions = problem?.id === "line-equivalent-or-not" || problem?.id === "line-6x18";
    return {
      values: {
        groups,
        xScale: 1,
        unitScale: 0.45,
        distributed: Boolean(state.correct),
        status: state.correct ? "solved" : "grouped",
      },
      caption: state.lang === "es"
        ? twoExpressions
          ? "Dos expresiones. Distribuye y compara los términos semejantes."
          : `${groups} partes. Los términos iguales se combinan; los distintos no.`
        : twoExpressions
          ? "Two expressions. Distribute, then compare like terms."
          : `${groups} parts. Like terms combine; unlike terms stay apart.`,
    };
  }
  if (stationId === "gears") {
    const table = {
      "gears-trays": { mode: "gcf", a: 36, b: 60, g: 12 },
      "gears-gcf-3648": { mode: "gcf", a: 84, b: 126, g: 42 },
      "gears-tanks": { mode: "gcf", a: 32, b: 48, g: 16 },
      "gears-factor-24b60": { mode: "gcf", a: 18, b: 30, g: 6 },
      "gears-skaters": { mode: "lcm", a: 8, b: 10, m: 40 },
      "gears-lcm-69": { mode: "lcm", a: 8, b: 12, m: 24 },
      "gears-teeth": { mode: "lcm", a: 12, b: 18, m: 36 },
      "gears-18x24": { mode: "gcf", a: 18, b: 24, g: 6 },
    };
    const row = table[problem?.id] || { mode: "gcf", a: 36, b: 60, g: 12 };
    const values = { mode: row.mode, status: state.correct ? "solved" : "idle" };
    if (row.mode === "lcm") {
      const span = Math.min(180, row.m);
      values.stepA = row.a / span;
      values.stepB = row.b / span;
      values.meet = row.m / span;
    } else {
      const span = Math.max(row.a, row.b);
      values.lenA = row.a / span;
      values.lenB = row.b / span;
      values.blockFrac = row.g / span;
    }
    return {
      values,
      caption:
        row.mode === "lcm"
          ? state.lang === "es"
            ? `${row.a} y ${row.b}: primer encuentro en ${row.m}.`
            : `${row.a} and ${row.b} first meet at ${row.m}.`
          : state.lang === "es"
            ? `Bloques de ${row.g} forman ${row.a} y ${row.b}.`
            : `Blocks of ${row.g} build both ${row.a} and ${row.b}.`,
    };
  }
  return {
    values: { mode: "gcf", stepA: 0.33, stepB: 0.55, meet: 1, status: state.correct ? "solved" : "idle" },
    caption: state.lang === "es" ? "Todas las ideas juntas." : "Every idea at once.",
  };
}

function syncGuide(problem) {
  const copy = guideCopy(problem);
  const caption = document.getElementById(`guide-cap-${guideKey()}`);
  if (caption) caption.textContent = copy.caption;
  const guide = state.guides[guideKey()];
  if (!guide) return;
  for (const [key, value] of Object.entries(copy.values)) {
    if (value !== undefined) guide.set(key, value);
  }
}

function showGuideArt() {
  const id = guideKey();
  for (const art of document.querySelectorAll(".guide-art")) art.hidden = art.id !== `guide-${id}`;
  for (const cap of document.querySelectorAll(".guide-cap")) cap.hidden = cap.id !== `guide-cap-${id}`;
}

async function mountGuides() {
  const ids = [
    ["core", "exponent-grow"],
    ["line", "algebra-tiles"],
    ["gears", "factor-multiple"],
  ];
  let mountRiveAsset;
  try {
    ({ mountRiveAsset } = await import("/assets/rive/rive-stage.js"));
  } catch {
    return;
  }
  const key = guideKey();
  const host = document.getElementById(`guide-${key}`);
  if (!host || state.guideTried[key]) return;
  state.guideTried[key] = true;
  const asset = ids.find(([id]) => id === key)?.[1];
  if (!asset) return;
  try {
    state.guides[key] = mountRiveAsset(host, asset, {
      values: guideCopy(state.current).values,
      onFail: () => {
        host.dataset.rive = "fallback";
      },
    });
  } catch {
    /* the SVG fallback stays and carries the explanation */
  }
}

/* ------------------------------------------------------------------- problem -- */

function current() {
  return state.current ? PROBLEMS_BY_ID.get(state.current) : null;
}

function setProblemChrome(problem) {
  const station = STATIONS[state.station];
  els.stationPill.textContent = `${state.station + 1}. ${t(station.name)}`;
  const solved = solvedInStation();
  els.count.textContent =
    state.lang === "es"
      ? `Carga ${Math.min(solved + 1, currentProblems().length)} de ${currentProblems().length}`
      : `Charge ${Math.min(solved + 1, currentProblems().length)} of ${currentProblems().length}`;
  els.saveState.textContent =
    state.lang === "es"
      ? "El progreso se guarda en este navegador. Sin temporizador."
      : "Progress saves in this browser. No timer runs.";
  if (problem) els.stem.setAttribute("aria-label", t(problem.prompt));
}

function renderProblem() {
  const problem = current();
  if (!problem) return;
  state.correct = false;
  state.tries = state.attempts[problem.id] ?? state.records[problem.id]?.tries ?? 0;
  state.hintLevel = 0;

  setProblemChrome(problem);
  if (activeMachine) labelMachine();
  else {
    $("#work-title").textContent = state.lang === "es" ? "Pregunta" : "Question";
    els.check.textContent = state.lang === "es" ? "Comprobar carga" : "Check charge";
  }
  worldRenderer?.previewPower(null, null);
  setMath(els.stem, t(problem.prompt));
  if (problem.stem) {
    els.stemNote.hidden = false;
    setMath(els.stemNote, t(problem.stem));
  } else {
    els.stemNote.hidden = true;
    els.stemNote.textContent = "";
  }

  els.answer.textContent = "";
  let control;
  if (problem.type === "choice" || problem.type === "multi") control = buildOptions(problem);
  else if (problem.type === "power") control = buildPower(problem);
  else control = buildFields(problem);
  els.answer.append(control);
  els.answer._control = control;

  clearFeedback();
  els.hint.disabled = false;
  els.show.disabled = false;
  els.check.hidden = false;
  els.check.disabled = false;
  els.next.hidden = true;
  updatePips();
  syncGuide(problem);
  showGuideArt();
  void mountGuides();
  snapshot();
}

function readResponse() {
  const problem = current();
  const control = els.answer._control;
  if (!problem || !control) return {};
  if (problem.type === "power" && control.readResponse) return control.readResponse();
  return control.readResponse ? control.readResponse() : {};
}

function hasResponse(response) {
  const problem = current();
  if (!problem) return false;
  if (problem.type === "power") return Boolean(response.base && response.exponent);
  if (problem.type === "choice") return Boolean(response.choice);
  if (problem.type === "multi") return (response.selected || []).length > 0;
  return Object.values(response.fields || {}).some((v) => String(v).trim() !== "");
}

function readPicked() {
  const problem = current();
  if (!problem) return {};
  if (problem.type === "choice") {
    const picked = els.answer.querySelector('.opt[aria-pressed="true"]');
    return { choice: picked?.dataset.id };
  }
  if (problem.type === "multi") {
    return { selected: [...els.answer.querySelectorAll('.opt[aria-pressed="true"]')].map((b) => b.dataset.id) };
  }
  return readResponse();
}

function lockControl() {
  const control = els.answer._control;
  if (control?.lock) control.lock();
  for (const button of els.answer.querySelectorAll(".opt")) button.disabled = true;
}

/* --------------------------------------------------------------------- check -- */

function revealSolution() {
  const problem = current();
  if (!problem) return;
  state.hintLevel = 3;
  state.records = recordHint(state.records, problem.id);
  storage.write();
  els.hint.disabled = true;
  feedback(
    "tip",
    t(problem.sol),
    null,
    state.lang === "es" ? "Así se resuelve. " : "How it works. ",
  );
  if (els.answer._control?.mark) {
    const grade = gradeProblem(problem, readPicked());
    els.answer._control.mark(grade.parts);
  }
  syncGuide(problem);
}

function check() {
  const problem = current();
  if (!problem || state.correct) return;
  const response = readPicked();
  if (!hasResponse(response)) {
    feedback(
      "tip",
      state.lang === "es"
        ? "Elige una respuesta o escribe una expresión antes de comprobar."
        : "Choose an answer, or type an expression, before you check.",
    );
    els.answer._control?.focus?.();
    return;
  }

  const firstAttempt = state.tries === 0 && state.hintLevel === 0 && !state.records[problem.id]?.hint;
  const grade = gradeProblem(problem, response);

  if (grade.correct) {
    state.correct = true;
    state.chain = firstAttempt ? state.chain + 1 : 0;
    state.records = recordAttempt(state.records, problem.id, {
      correct: true,
      hintShown: state.hintLevel > 0,
      firstAttempt,
    });
    storage.write();
    lockControl();
    els.answer._control?.mark?.(grade.parts);
    for (const button of els.answer.querySelectorAll(".opt")) {
      if (problem.answer?.includes?.(button.dataset.id) || problem.answer === button.dataset.id) {
        button.classList.add("is-right");
      }
    }
    const reward = firstAttempt
      ? state.chain > 0 && state.chain % 3 === 0
        ? state.lang === "es"
          ? `Perno extra de racha · ${state.chain} respuestas seguidas al primer intento.`
          : `Combo bonus bolt · ${state.chain} clean solves in a row.`
        : state.lang === "es"
          ? `Perno recogido · racha de ${state.chain}.`
          : `Gear bolt collected · ${state.chain} in a row.`
      : state.lang === "es"
        ? "Circuito reparado. Tu progreso sigue intacto."
        : "Circuit repaired. Your progress stays intact.";
    feedback("good", t(problem.sol), reward);
    els.check.hidden = true;
    els.next.hidden = false;
    els.hint.disabled = true;
    els.show.disabled = true;
    if (activeMachine) {
      const machineIndex = course.machines.indexOf(activeMachine);
      const progress = machineProblems(machineIndex).filter(({ id }) => state.records[id]?.solved).length;
      worldRenderer?.chargeMachine(activeMachine, progress);
      if (problem.machinePeriods) {
        course.breakerOff = true;
        course.event = "bridge";
        paintCourse();
      }
      els.next.textContent = state.queue.length === 1
        ? state.lang === "es" ? "Encender máquina" : "Power on machine"
        : state.lang === "es" ? "Siguiente ajuste" : "Next setting";
    } else els.next.textContent =
      solvedInStation() >= currentProblems().length
        ? state.lang === "es"
          ? "Cerrar la turbina"
          : "Power up the turbine"
        : state.lang === "es"
          ? "Siguiente carga"
          : "Next charge";
    els.next.focus();
    play("good");
    syncGuide(problem);
    snapshot();
    updatePips();
    return;
  }

  /* Wrong: name what went wrong, never print the answer. */
  state.tries += 1;
  state.chain = 0;
  state.attempts[problem.id] = state.tries;
  state.records = recordAttempt(state.records, problem.id, { correct: false });
  storage.write();

  const notes = [];
  if (problem.type === "multi") {
    for (const id of grade.wrongIds || []) {
      const why = optionFeedback(problem, id);
      if (why) notes.push(`${id}: ${t(why)}`);
    }
    if (!notes.length && grade.missed?.length) {
      notes.push(
        state.lang === "es"
          ? "Falta al menos una expresión equivalente. Revisa cada opción otra vez."
          : "At least one equivalent expression is still missing. Check each option again.",
      );
    }
  } else if (problem.type === "choice") {
    const why = optionFeedback(problem, response.choice);
    if (why) notes.push(t(why));
  } else if (problem.fields) {
    for (const part of grade.parts.filter((p) => !p.correct)) {
      const field = problem.fields.find((f) => f.key === part.key);
      if (field?.type === "select") {
        const why = optionFeedback(problem, response.fields?.[field.key], part.key);
        if (why) notes.push(t(why));
      } else {
        const label =
          t(field?.label ?? { en: "that part", es: "esa parte" }) ||
          (state.lang === "es" ? "esa parte" : "that part");
        notes.push(
          state.lang === "es"
            ? `Revisa ${label.toLowerCase()}: el número o la expresión todavía no coincide.`
            : `Check ${label.toLowerCase()}: that value does not match yet.`,
        );
      }
    }
    els.answer._control?.mark?.(grade.parts);
  }

  if (!notes.length) {
    notes.push(
      state.lang === "es"
        ? "Todavía no coincide. Vuelve a leer el problema y prueba otra vez."
        : "That does not match yet. Read the problem again and try once more.",
    );
  }

  feedback("bad", notes.join(" "));
  if (state.tries >= 2 && state.hintLevel === 0) {
    state.hintLevel = 1;
    els.feedback.append(document.createElement("br"));
    const hint = document.createElement("div");
    hint.className = "worked";
    hint.append(mathFragment(`${state.lang === "es" ? "Pista: " : "Hint: "}${t(problem.hint)}`));
    els.feedback.append(hint);
    state.records = recordHint(state.records, problem.id);
    storage.write();
  }
  for (const button of els.answer.querySelectorAll('.opt[aria-pressed="true"]')) {
    if (problem.answer !== button.dataset.id) button.classList.add("is-wrong");
  }
  play("bad");
  snapshot();
}

function next() {
  if (!state.correct) return;
  state.queue.shift();
  if (!state.queue.length) {
    if (state.repair) advanceRepair();
    else completeMachine();
    return;
  }
  state.current = state.queue[0];
  renderProblem();
  els.stem.setAttribute("tabindex", "-1");
  els.stem.focus({ preventScroll: false });
  window.scrollTo({ top: 0, behavior: state.calm ? "auto" : "smooth" });
}

/* -------------------------------------------------------------- station flow -- */

function stationStats(stationIndex) {
  const problems = stationProblems(STATIONS[stationIndex].id);
  let first = 0;
  let repaired = 0;
  let solved = 0;
  let charges = 0;
  for (const p of problems) {
    const record = state.records[p.id];
    if (!record?.solved) continue;
    solved += 1;
    charges += p.pts;
    if (record.first) first += 1;
    else repaired += 1;
  }
  return { first, repaired, solved, total: problems.length, charges, totalCharges: stationCharges(STATIONS[stationIndex].id) };
}

function finishStation() {
  const station = STATIONS[state.station];
  const stats = stationStats(state.station);
  snapshot();
  play("complete");

  const isLast = state.station >= STATIONS.length - 1;
  els.bannerKicker.textContent = isLast
    ? state.lang === "es"
      ? "Prueba completa"
      : "Reactor check cleared"
    : state.lang === "es"
      ? "Turbina en línea"
      : "Turbine online";
  els.bannerTitle.textContent = isLast
    ? state.lang === "es"
      ? "El reactor está encendido"
      : "The reactor is running"
    : state.lang === "es"
      ? `${t(station.name)} está funcionando`
      : `${t(station.name)} is running`;
  els.bannerBody.textContent = isLast
    ? state.lang === "es"
      ? "Las tres ideas están conectadas. Revisa tu informe del turno."
      : "All three ideas are wired together. Your shift report is next."
    : t(station.idea);
  els.bannerStat.textContent = "";
  const tiles = [
    [stats.solved, state.lang === "es" ? "resueltas" : "solved"],
    [stats.first, state.lang === "es" ? "a la primera" : "first try"],
    [stats.repaired, state.lang === "es" ? "con ayuda" : "with help"],
  ];
  for (const [value, label] of tiles) {
    const div = document.createElement("div");
    const b = document.createElement("b");
    b.textContent = String(value);
    const span = document.createElement("span");
    span.textContent = label;
    div.append(b, span);
    els.bannerStat.append(div);
  }
  els.bannerNext.textContent = isLast
    ? state.lang === "es"
      ? "Ver el informe"
      : "See the report"
    : state.lang === "es"
      ? "Siguiente estación"
      : "Next station";
  els.banner.hidden = false;
  els.bannerNext.onclick = () => {
    els.banner.hidden = true;
    if (isLast) finishRun();
    else enterCourse(state.station + 1);
  };
  els.bannerNext.focus();
}

function finishRun() {
  const summary = snapshot();
  const review = reviewList(state.records);
  els.play.hidden = true;
  els.boot.hidden = true;
  els.finale.hidden = false;
  document.body.classList.add("is-finale");

  const es = state.lang === "es";
  els.finaleCard.textContent = "";

  const eyebrow = document.createElement("p");
  eyebrow.className = "eyebrow";
  eyebrow.textContent = es ? "Informe del turno" : "Shift report";
  const h1 = document.createElement("h1");
  h1.id = "finale-title";
  h1.textContent =
    summary.solved === summary.total
      ? es
        ? "Reactor encendido"
        : "Reactor online"
      : es
        ? "Progreso del reactor"
        : "Reactor progress";
  const lede = document.createElement("p");
  lede.className = "lede";
  lede.style.color = "var(--ink-soft)";
  lede.textContent = es
    ? `Resolviste ${summary.solved} de ${summary.total} problemas y ganaste ${summary.charges} de ${summary.totalCharges} cargas.`
    : `You solved ${summary.solved} of ${summary.total} problems and earned ${summary.charges} of ${summary.totalCharges} charges.`;

  const grid = document.createElement("div");
  grid.className = "finale-grid";
  const cards = [
    [summary.charges, es ? "cargas ganadas" : "charges earned"],
    [summary.firstTry, es ? "a la primera" : "first try"],
    [summary.repaired, es ? "resueltas con ayuda" : "solved with help"],
    [`${Math.round(summary.energy * 100)}%`, es ? "del reactor" : "of the reactor"],
  ];
  for (const [value, label] of cards) {
    const div = document.createElement("div");
    div.className = "stat";
    const b = document.createElement("b");
    b.textContent = String(value);
    const span = document.createElement("span");
    span.textContent = label;
    div.append(b, span);
    grid.append(div);
  }

  const h2 = document.createElement("h2");
  h2.textContent = es ? "Por estación" : "By station";
  const list = document.createElement("ul");
  list.className = "review-list";
  for (let i = 0; i < STATIONS.length; i += 1) {
    const stats = stationStats(i);
    const li = document.createElement("li");
    li.style.background = "#eef3f2";
    li.style.borderLeftColor = "var(--teal-deep)";
    li.textContent = `${t(STATIONS[i].name)}: ${stats.solved}/${stats.total} · ${stats.first} ${es ? "a la primera" : "first try"} · ${stats.charges}/${stats.totalCharges} ${es ? "cargas" : "charges"}`;
    list.append(li);
  }

  const reviewTitle = document.createElement("h2");
  reviewTitle.textContent = es ? "Ideas para repasar" : "Ideas to revisit";
  const reviewListEl = document.createElement("ul");
  reviewListEl.className = "review-list";
  if (review.length) {
    for (const item of review) {
      const li = document.createElement("li");
      li.textContent = `${t(STATIONS.find((s) => s.id === item.station)?.name) || ""}: ${item.title}`;
      reviewListEl.append(li);
    }
  } else {
    const li = document.createElement("li");
    li.style.background = "var(--good-soft)";
    li.style.borderLeftColor = "var(--good)";
    li.textContent = es
      ? "Ninguna: cada problema salió a la primera."
      : "None: every problem landed on the first try.";
    reviewListEl.append(li);
  }

  const h3 = document.createElement("h2");
  h3.textContent = es ? "Qué sigue" : "What next";
  const steps = document.createElement("div");
  steps.className = "next-steps";
  const links = [
    ["/curriculum/unit-6-test-practice/", es ? "Práctica del examen" : "Test practice", es ? "13 preguntas como el examen de la unidad" : "13 questions shaped like the unit test"],
    ["/math/unit-6/study-guide/", es ? "Guía de estudio" : "Study guide", es ? "Ideas, ejemplos y vocabulario" : "Ideas, examples and vocabulary"],
    ["/lessons/6-review/homework.html", es ? "Repaso para la familia" : "Family review", es ? "Práctica en inglés y español" : "Practice in English and Spanish"],
  ];
  for (const [href, label, sub] of links) {
    const a = document.createElement("a");
    a.href = href;
    a.textContent = label;
    const span = document.createElement("span");
    span.textContent = sub;
    a.append(span);
    steps.append(a);
  }

  const actions = document.createElement("div");
  actions.className = "actions";
  const print = document.createElement("button");
  print.type = "button";
  print.className = "btn btn-ghost";
  print.textContent = es ? "Imprimir el informe" : "Print this report";
  print.addEventListener("click", () => window.print());
  const again = document.createElement("button");
  again.type = "button";
  again.className = "btn btn-teal";
  again.textContent = es ? "Repasar solo lo que me costó" : "Practise what needed help";
  again.addEventListener("click", () => {
    if (!review.length) {
      again.blur();
      return;
    }
    startRepairPass(review.map((r) => r.id));
  });
  const fresh = document.createElement("button");
  fresh.type = "button";
  fresh.className = "btn btn-primary";
  fresh.textContent = es ? "Nuevo turno completo" : "Start a fresh shift";
  fresh.addEventListener("click", () => {
    storage.clear();
    state.records = emptyRecords();
    state.attempts = {};
    state.station = 0;
    document.body.classList.remove("is-finale");
    snapshot();
    state.chain = 0;
    enterCourse(0);
  });
  actions.append(print, again, fresh);

  const note = document.createElement("p");
  note.className = "boot-note";
  note.style.color = "var(--ink-soft)";
  note.textContent = es
    ? "Abrir un turno nuevo borra el progreso guardado en este navegador."
    : "A fresh shift clears the progress saved in this browser.";

  els.finaleCard.append(eyebrow, h1, lede, grid, h2, list, reviewTitle, reviewListEl, h3, steps, actions, note);
  window.scrollTo({ top: 0, behavior: "auto" });
}

/**
 * A repair pass replays only the problems that needed help, in their original station order, with the same
 * first-try bookkeeping. It never wipes the record; the shift report still shows the first run.
 */
function startRepairPass(ids) {
  const stationOf = (id) => STATIONS.findIndex((s) => s.id === PROBLEMS_BY_ID.get(id)?.station);
  const sorted = [...new Set(ids)].sort((a, b) => stationOf(a) - stationOf(b));
  const first = stationOf(sorted[0]);
  state.repair = sorted;
  state.station = first < 0 ? 0 : first;
  state.queue = sorted.filter((id) => stationOf(id) === state.station);
  state.current = state.queue[0];
  state.started = true;
  els.boot.hidden = true;
  els.finale.hidden = true;
  els.play.hidden = false;
  document.body.classList.remove("is-finale");
  renderProblem();
  window.scrollTo({ top: 0, behavior: "auto" });
}

/** After the last repaired problem in a station, move to the next station that still has one. */
function advanceRepair() {
  const stationOf = (id) => STATIONS.findIndex((s) => s.id === PROBLEMS_BY_ID.get(id)?.station);
  const upcoming = (state.repair || []).filter((id) => stationOf(id) > state.station);
  if (!upcoming.length) {
    state.repair = null;
    state.station = STATIONS.length - 1;
    state.docked = state.station;
    finishRun();
    return;
  }
  state.station = stationOf(upcoming[0]);
  state.queue = upcoming.filter((id) => stationOf(id) === state.station);
  state.current = state.queue[0];
  showGuideArt();
  snapshot();
  renderProblem();
  window.scrollTo({ top: 0, behavior: "auto" });
}

/* ---------------------------------------------------------------------- boot -- */

function describeSave(save) {
  const summary = summarize(save.records);
  if (!summary.solved) return state.lang === "es" ? "Terminal alcanzada." : "Repair terminal reached.";
  return state.lang === "es"
    ? `Progreso guardado: ${summary.charges} de ${summary.totalCharges} cargas.`
    : `Saved progress: ${summary.charges} of ${summary.totalCharges} charges.`;
}

function boot() {
  staticCopy();
  els.energyCount.textContent = `0 / ${summarize({}).totalCharges}`;
  if (els.chargeChip) {
    els.chargeChip.textContent = state.lang === "es" ? `${TOTAL_CHARGES} celdas de energía` : `${TOTAL_CHARGES} energy cells`;
  }
  els.boot.hidden = false;
  els.play.hidden = true;
  els.finale.hidden = true;

  const save = storage.read();
  if (save && (save.docked !== null || summarize(save.records).solved > 0)) {
    state.records = save.records;
    state.station = save.station;
    state.docked = save.docked;
    state.chain = summarize(save.records).cleanChain;
    els.start.textContent = state.lang === "es" ? "Continuar misión" : "Resume mission";
    els.resumeNote.hidden = false;
    els.resumeNote.textContent = describeSave(save);
    const fresh = document.createElement("button");
    fresh.type = "button";
    fresh.className = "btn btn-ghost btn-sm";
    fresh.style.marginLeft = "10px";
    fresh.textContent = state.lang === "es" ? "Empezar de nuevo" : "Start over";
    fresh.addEventListener("click", () => {
      storage.clear();
      state.records = emptyRecords();
      state.station = 0;
      state.docked = null;
      state.chain = 0;
      els.resumeNote.hidden = true;
      fresh.remove();
      els.start.textContent = state.lang === "es" ? "Lanzar misión" : "Launch mission";
      els.energyFill.style.width = "0%";
      els.energyCount.textContent = `0 / ${summarize({}).totalCharges}`;
    });
    els.resumeNote.append(fresh);
  }
  snapshot();
}

const worldView = $("#world");
const worldCanvas = $("#world-canvas");
const worldGrid = $("#world-grid");
const moveButtons = [...worldView.querySelectorAll("[data-move]")];
const worldCopy = {
  en: {
    intro: "Drive to the gold machine and use its controls to turn it on.",
    pending: "This machine is waiting for power. Find the gold machine first.",
    machine: "Connected to machine.",
    blocked: "A wall blocks that way.",
    locked: "Bring all three machines online to unlock the exit.",
    shock: "Live wire! Back at the entrance. Your powered machines are still on.",
    cell: "Machine online. Head to the next gold machine.",
    bridge: "Machine online. The red wires are now safe to cross.",
    ready: "Exit unlocked. Drive onto the exit pad.",
    directions: ["North", "South", "West", "East"],
    tile: { "#": "wall", "=": "live wire", T: "exit", C: "machine", ".": "clear" },
  },
  es: {
    intro: "Llega a la máquina dorada y usa sus controles para encenderla.",
    pending: "Esta máquina necesita energía. Busca primero la máquina dorada.",
    machine: "Robot conectado a la máquina.",
    blocked: "Hay una pared en esa dirección.",
    locked: "Enciende las tres máquinas para abrir la salida.",
    shock: "¡Cable con corriente! Volviste a la entrada. Las máquinas encendidas siguen funcionando.",
    cell: "Máquina encendida. Ve a la siguiente máquina dorada.",
    bridge: "Máquina encendida. Ya puedes cruzar los cables rojos sin peligro.",
    ready: "Salida abierta. Lleva el robot hasta la plataforma de salida.",
    directions: ["Norte", "Sur", "Oeste", "Este"],
    tile: { "#": "pared", "=": "cable con corriente", T: "salida", C: "máquina", ".": "libre" },
  },
};
let course;
let worldRenderer;
let activeMachine;
const machineTitles = [
  [["Power calibrator", "Calibrador de potencia"], ["Cube fabricator", "Fabricador de cubos"], ["Backup generator", "Generador de reserva"]],
  [["Parts sorter", "Clasificador de piezas"], ["Conveyor controller", "Control de la cinta"], ["Expression press", "Prensa de expresiones"]],
  [["Supply packer", "Empacadora de suministros"], ["Signal synchronizer", "Sincronizador de señales"], ["Gear press", "Prensa de engranajes"]],
  [["Core regulator", "Regulador del núcleo"], ["Reactor controls", "Controles del reactor"], ["Final release", "Palanca final"]],
];

function machineProblems(index) {
  const problems = currentProblems();
  const start = Math.ceil(index * problems.length / course.total);
  const end = Math.ceil((index + 1) * problems.length / course.total);
  return problems.slice(start, end);
}

function openMachine() {
  activeMachine = nextMachine(course);
  const index = course.machines.indexOf(activeMachine);
  state.queue = machineProblems(index).filter(({ id }) => !state.records[id]?.solved).map(({ id }) => id);
  state.current = state.queue[0];
  for (const button of moveButtons) button.disabled = true;
  worldView.classList.add("is-operating");
  els.play.classList.add("machine-console");
  els.play.hidden = false;
  renderProblem();
  els.stem.setAttribute("tabindex", "-1");
  els.stem.focus({ preventScroll: window.matchMedia("(min-width: 900px)").matches });
}

function completeMachine() {
  const index = course.machines.indexOf(activeMachine);
  course.cells.delete(activeMachine);
  activeMachine = null;
  state.current = null;
  worldRenderer?.previewPower(null, null);
  course.event = index === 1 && course.tiles.some((row) => row.includes("=")) ? "bridge" : "cell";
  els.play.hidden = true;
  worldView.classList.remove("is-operating");
  els.play.classList.remove("machine-console");
  for (const button of moveButtons) button.disabled = false;
  paintCourse();
  play("complete");
  $("#world-title").focus();
  window.scrollTo(0, 0);
}

function labelMachine() {
  if (!activeMachine) return;
  const i = course.machines.indexOf(activeMachine);
  const labels = machineTitles[state.station][i];
  const name = labels[state.lang === "es" ? 1 : 0];
  els.stationPill.textContent = name;
  const settings = machineProblems(i);
  const position = settings.findIndex(({ id }) => id === state.current) + 1;
  els.count.textContent = state.lang === "es"
    ? `Ajuste ${position} de ${settings.length}`
    : `Setting ${position} of ${settings.length}`;
  $("#work-title").textContent = name;
  els.check.textContent = state.lang === "es" ? "Aplicar ajuste" : "Apply setting";
  const progress = machineProblems(i).filter(({ id }) => state.records[id]?.solved).length;
  worldRenderer?.chargeMachine(activeMachine, progress);
}


function paintCourse() {
  const copy = worldCopy[state.lang];
  const es = state.lang === "es";
  const [x, y] = course.position;
  const collected = course.total - course.cells.size;
  $("#world-title").textContent = t(STATIONS[state.station].name);
  $("#world-sector").textContent = `Sector ${state.station + 1} / ${STATIONS.length}`;
  $("#world-cells").textContent = `${collected} / ${course.total} ${es ? "máquinas" : "machines"}`;
  const nearby = Object.entries(DIRECTIONS).map(([name, [dx, dy]], index) => {
    const tile = course.tiles[y + dy]?.[x + dx];
    const symbol = course.cells.has(`${x + dx},${y + dy}`) ? "C" : tile === "C" || tile === "S" ? "." : tile || "#";
    const description = symbol === "=" && !wireIsLive(course) ? (es ? "cable seguro" : "safe wire") : copy.tile[symbol];
    moveButtons.find((button) => button.dataset.move === name).setAttribute("aria-label", copy.directions[index]);
    return `${copy.directions[index]}: ${description}`;
  });
  const goals = [];
  for (const [row, line] of course.tiles.entries()) {
    const col = line.indexOf("T");
    if (col >= 0) goals.push([copy.tile.T, col, row]);
  }
  const target = nextMachine(course);
  if (target) goals.unshift([es ? "Máquina dorada" : "Gold machine", ...target.split(",").map(Number)]);
  const coordinate = (col, row) => es ? `fila ${row + 1}, columna ${col + 1}` : `row ${row + 1}, column ${col + 1}`;
  $("#world-navigation").textContent = [...nearby, ...goals.map(([label, col, row]) => `${label}: ${coordinate(col, row)}`)].join(". ");
  const tile = course.tiles[y][x];
  const atExit = tile === "T";
  const message = !course.cells.size && !atExit && ["", "cell", "move"].includes(course.event)
    ? copy.ready : copy[course.event] ?? (course.event ? "" : copy.intro);
  $("#world-status").textContent = [message, coordinate(x, y)].filter(Boolean).join(" · ");

  if (worldRenderer) {
    worldRenderer.render(state.calm);
    return;
  }
  for (const tile of worldGrid.children) {
    const { col, row, kind } = tile.dataset;
    const bot = Number(col) === x && Number(row) === y;
    const cell = course.cells.has(`${col},${row}`);
    const symbols = { T: course.cells.size ? "×" : "▣", "=": wireIsLive(course) ? "⚡" : "✓", "#": "▪", C: "✓" };
    const isTarget = `${col},${row}` === target;
    tile.textContent = bot ? "◆" : cell ? isTarget ? "⬢" : "◌" : symbols[kind] ?? "";
    tile.classList.toggle("safe-wire", kind === "=" && !wireIsLive(course));
    tile.classList.toggle("has-bot", bot);
    tile.classList.toggle("has-cell", isTarget);
    tile.classList.toggle("is-ready", kind === "T" && !course.cells.size);
  }
}

async function enterCourse(index) {
  if (index >= STATIONS.length) {
    finishRun();
    return;
  }

  state.station = index;
  state.docked = null;
  state.started = true;
  els.boot.hidden = true;
  els.play.hidden = true;
  els.finale.hidden = true;
  worldView.hidden = false;
  worldCanvas.hidden = true;
  worldGrid.hidden = false;
  const currentCourse = createCourse(index);
  course = currentCourse;
  if (index === 2) course.breakerOff = Boolean(state.records["gears-lcm-69"]?.solved);
  activeMachine = null;
  for (const [machine, key] of course.machines.entries()) {
    if (machineProblems(machine).every(({ id }) => state.records[id]?.solved)) course.cells.delete(key);
  }
  worldGrid.replaceChildren();
  for (const [row, line] of course.tiles.entries()) {
    for (const [col, kind] of [...line].entries()) {
      const square = document.createElement("span");
      Object.assign(square.dataset, { row, col, kind });
      worldGrid.append(square);
    }
  }
  paintCourse();
  snapshot();
  $("#world-title").focus();
  window.scrollTo(0, 0);
  try {
    const { createWorld } = await import("./gearworks-world.mjs");
    if (course !== currentCourse) return;
    worldRenderer = createWorld(worldCanvas, course, index);
    for (const [machine, key] of course.machines.entries()) {
      const progress = machineProblems(machine).filter(({ id }) => state.records[id]?.solved).length;
      worldRenderer.chargeMachine(key, progress);
    }
    worldGrid.hidden = true;
    worldCanvas.hidden = false;
    paintCourse();
  } catch {
    // The same map and controls remain playable without WebGL.
  }
}

function steer(direction) {
  if (!course || activeMachine) return;
  moveBot(course, direction);
  if (course.event === "machine") {
    paintCourse();
    openMachine();
    return;
  }
  if (course.event === "shock") play("bad");
  if (course.event !== "dock") {
    paintCourse();
    return;
  }
  course = null;
  state.docked = state.station;
  storage.write();
  worldRenderer?.dispose();
  worldRenderer = null;
  worldView.hidden = true;
  finishStation();
}

for (const button of moveButtons) button.addEventListener("click", () => steer(button.dataset.move));

const movementKeys = {
  ArrowUp: "north", w: "north",
  ArrowDown: "south", s: "south",
  ArrowLeft: "west", a: "west",
  ArrowRight: "east", d: "east",
};
document.addEventListener("keydown", (event) => {
  if (!course || activeMachine || !worldView.contains(document.activeElement) || event.altKey || event.metaKey || event.ctrlKey) return;
  const direction = movementKeys[event.key] ?? movementKeys[event.key.toLowerCase()];
  if (!direction) return;
  event.preventDefault();
  steer(direction);
});

worldCanvas.addEventListener("webglcontextlost", (event) => {
  if (!worldRenderer || !course) return;
  event.preventDefault();
  worldRenderer.dispose();
  worldRenderer = null;
  worldCanvas.hidden = true;
  worldGrid.hidden = false;
  paintCourse();
});

function start() {
  const save = storage.read();
  if (save && !state.started) {
    state.records = save.records;
    state.station = save.station;
    state.docked = save.docked;
  }
  state.started = true;
  state.repair = null;
  const index = STATIONS[state.station] ? state.station : 0;
  const solved = stationProblems(STATIONS[index].id).every(({ id }) => state.records[id]?.solved);
  enterCourse(state.docked === index && solved ? index + 1 : index);
}

/* ------------------------------------------------------------------- wiring -- */

$("#start-btn").addEventListener("click", () => start());

$("#work").addEventListener("submit", (event) => {
  event.preventDefault();
  if (state.correct) {
    next();
  } else {
    check();
  }
});

els.hint.addEventListener("click", () => {
  const problem = current();
  if (!problem || state.correct) return;
  state.hintLevel = Math.min(2, state.hintLevel + 1);
  state.records = recordHint(state.records, problem.id);
  storage.write();
  const text = state.hintLevel === 1 ? t(problem.hint) : t(problem.hint2 || problem.hint);
  feedback("tip", text);
  if (state.hintLevel >= 2) els.hint.disabled = true;
  snapshot();
});

els.show.addEventListener("click", () => {
  if (!state.correct) revealSolution();
});

els.next.addEventListener("click", () => next());

$("#lang-btn").addEventListener("click", () => {
  state.lang = state.lang === "es" ? "en" : "es";
  staticCopy();
  if (course) {
    paintCourse();
    if (activeMachine && !state.correct) renderProblem();
    else if (activeMachine) labelMachine();
    return;
  }
  if (!els.finale.hidden) {
    const summary = snapshot();
    finishRun();
    void summary;
  } else if (!els.play.hidden && state.current) {
    renderProblem();
    if (state.tries > 0) {
      feedback(
        "tip",
        state.lang === "es"
          ? "Cambiaste de idioma. Sigue con el mismo problema."
          : "You changed language. The same problem is still here.",
      );
    }
  } else {
    boot();
  }
});

$("#sound-btn").addEventListener("click", (event) => {
  state.sound = !state.sound;
  event.currentTarget.setAttribute("aria-pressed", String(state.sound));
  $("#sound-icon").textContent = state.sound ? "🔊" : "🔇";
  if (state.sound) play("click");
});

$("#calm-btn").addEventListener("click", (event) => {
  state.calm = !state.calm;
  event.currentTarget.setAttribute("aria-pressed", String(state.calm));
  document.body.classList.toggle("calm", state.calm);
  if (course) paintCourse();
});

document.addEventListener("keydown", (event) => {
  if (els.play.hidden || event.metaKey || event.ctrlKey || event.altKey) return;
  const tag = document.activeElement?.tagName;
  const typing = tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA";
  if (/^[1-9]$/.test(event.key) && !typing) {
    const options = [...els.answer.querySelectorAll(".opt")];
    const target = options[Number(event.key) - 1];
    if (target && !target.disabled) {
      target.click();
      event.preventDefault();
    }
  }
});

window.addEventListener("pagehide", () => {
  if (state.docked !== null || Object.keys(state.records).length) storage.write();
});

/* -------------------------------------------------------------------- startup -- */

const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
if (prefersReduced) {
  state.calm = true;
  document.body.classList.add("calm");
  $("#calm-btn").setAttribute("aria-pressed", "true");
}

staticCopy();
boot();
