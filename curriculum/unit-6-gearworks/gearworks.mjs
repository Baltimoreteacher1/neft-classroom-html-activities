/**
 * Gearworks — the page layer for /curriculum/unit-6-gearworks/.
 *
 * The order of authority: gearworks-model.mjs decides what is true, this file decides what the student sees and
 * what is saved, and the 3D world and Rive draw that state. If either visual layer fails,
 * every question, hint, retry and save still works.
 */

import {
  BOT_PAINTS,
  BOT_TOPPERS,
  BOT_TRAILS,
  buildSave,
  computeBadges,
  DEFAULT_COSMETICS,
  emptyRecords,
  generateBonusSpark,
  gradeProblem,
  optionFeedback,
  PROBLEMS_BY_ID,
  recordAttempt,
  recordHint,
  reviewList,
  SAVE_KEY,
  SPARK_TOPICS,
  STATIONS,
  sanitizeCosmetics,
  sanitizeSave,
  stationCharges,
  stationProblems,
  summarize,
  TOTAL_CHARGES,
  toNumber,
  totalBoltsEarned,
} from "./gearworks-model.mjs";

import { createCourse, DIRECTIONS, findPath, moveBot, nextMachine, wireIsLive } from "./gearworks-course.mjs";
import { mountBattle } from "./gearworks-battle.mjs";
import { ACTIVE_DRONES, ALARM_PACE, createDrones, dangerAhead, pathIsClear, empStrength, PACE, RESPAWN_MS, RESPAWN_TURNS, resolveContact, respawnDrone, stepDrones } from "./gearworks-drones.mjs";
import { chainTier, createFx, mountCrates, rankFor } from "./gearworks-fx.mjs";
import { buildSymbolPad, createHoloBench, renderBotAvatarSVG } from "./gearworks-bench.mjs";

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
  bestChain: 0,
  attempts: {},
  repair: null,
  bonusMode: false,
  bonusTopic: "powers",
  bonusSeed: 1,
  bonusProblem: null,
  returnScreen: "boot",
  hintLevel: 0,
  correct: false,
  records: emptyRecords(),
  scraps: [],
  sparkBolts: 0,
  tinkered: false,
  cosmetics: { ...DEFAULT_COSMETICS },
  coachMood: "idle",
  camMode: "iso",
  knownBadges: new Set(),
  guides: {},
  guideTried: {},
  rankIndex: null,
  tierId: "idle",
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
  badgeCount: $("#badge-count"),
  hudBotAvatar: $("#hud-bot-avatar"),
  coachAvatar: $("#coach-avatar"),
  coachLine: $("#coach-line"),
  sparkBar: $("#spark-bar"),
  sparkTopics: $("#spark-topics"),
  sparkExit: $("#spark-exit-btn"),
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
  garageModal: $("#garage-modal"),
  garageClose: $("#garage-close"),
  garagePreview: $("#garage-preview"),
  garageBoltTotal: $("#garage-bolt-total"),
  garageCosmetics: $("#garage-cosmetics"),
  badgeGrid: $("#badge-grid"),
  fxToast: $("#fx-toast"),
  saveState: $("#save-state"),
  start: $("#start-btn"),
};

let bgScene = null;
let holoBench = null;
let toastTimer = 0;
let autoWalkTimer = 0;
let garageReturnFocus = null;
let fx = null;
let crates = null;
let hudRank = null;
let hudHeat = null;
let bossBar = null;
let battle = null;

const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
const quiet = () => state.calm || Boolean(reducedMotion?.matches);

/** Builds the excitement layer once: particles, crates, rank and heat chips, boss bar. */
function mountFx() {
  if (fx) return;
  $("#route-hint-btn")?.addEventListener("click", showRouteHint);
  fx = createFx({ isQuiet: quiet });
  crates = mountCrates({
    anchor: $("#garage-btn"),
    getLang: () => state.lang,
    play,
    fx,
    onToast: showToast,
  });
  hudHeat = document.createElement("span");
  hudHeat.className = "heat-label";
  hudHeat.setAttribute("aria-hidden", "true");
  els.chainCount.parentElement?.append(hudHeat);
  hudRank = document.createElement("span");
  hudRank.className = "rank-chip";
  $(".run-score")?.append(hudRank);
  battle = mountBattle({
    getLang: () => state.lang,
    play,
    fx,
    isQuiet: quiet,
    botAvatar: () => renderBotAvatarSVG(state.cosmetics, "happy"),
    onReward: ({ firstWin }) => {
      crates?.award(1, state.lang === "es" ? "guardián vencido" : "guardian down");
      if (!firstWin) return state.lang === "es" ? "+1 caja." : "+1 crate.";
      state.sparkBolts += 3;
      storage.write();
      snapshot();
      return state.lang === "es" ? "+3 pernos y +1 caja por la primera victoria." : "+3 bolts and +1 crate for the first win.";
    },
  });
  bossBar = document.createElement("div");
  bossBar.className = "boss-bar";
  bossBar.hidden = true;
  bossBar.innerHTML = '<span class="boss-name"></span><span class="boss-track"><span class="boss-hp"></span></span><b class="boss-num"></b>';
  els.pips.before(bossBar);
}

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

/**
 * Prompt layout for students: "Part A:" / "Part B:" start their own line, and each question sentence is
 * highlighted so the task stands out from the story around it. Text and order are unchanged.
 */
function setPrompt(el, text) {
  el.textContent = "";
  const source = String(text ?? "");
  const pieces = source.split(/(?<=[.?!])\s+(?=[A-Z¿¡])|\s+(?=Part [A-Z]:|Parte [A-Z]:)/);
  if (pieces.length < 2) {
    el.append(mathFragment(source));
    return;
  }
  for (const piece of pieces) {
    const line = document.createElement("span");
    const isPart = /^(Part|Parte) [A-Z]:/.test(piece);
    const isAsk = /[?]\s*$/.test(piece) || /^(Find|Write|Choose|Pack|Explain|Simplify|Halla|Escribe|Elige|Explica)\b/.test(piece);
    line.className = `prompt-line${isPart ? " is-part" : ""}${isAsk ? " is-ask" : ""}`;
    line.append(mathFragment(piece));
    el.append(line, " ");
  }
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
  if (!state.sound) return;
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
    } else if (kind === "combo") {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.075, 0.28, "triangle", 0.06));
    } else if (kind === "bolt") {
      tone(880, 0, 0.1, "sine", 0.05);
      tone(1174.66, 0.08, 0.18, "triangle", 0.055);
    } else if (kind === "chirp") {
      tone(660, 0, 0.07, "sine", 0.045);
      tone(990, 0.07, 0.09, "triangle", 0.05);
      tone(784, 0.15, 0.1, "sine", 0.045);
    } else if (kind === "boost") {
      tone(330, 0, 0.09, "triangle", 0.04);
      tone(494, 0.06, 0.12, "triangle", 0.05);
      tone(659, 0.12, 0.15, "triangle", 0.05);
    } else if (kind === "alarm") {
      [880, 660, 880, 660].forEach((f, i) => tone(f, i * 0.18, 0.16, "square", 0.035));
    } else if (kind === "rank") {
      [392, 523.25, 659.25, 784, 1046.5, 1318.5].forEach((f, i) => tone(f, i * 0.09, 0.34, "triangle", 0.06));
    } else if (kind === "crate") {
      tone(220, 0, 0.12, "square", 0.03);
      tone(440, 0.1, 0.12, "triangle", 0.05);
      tone(880, 0.2, 0.3, "triangle", 0.06);
    } else if (kind === "hit") {
      tone(110, 0, 0.14, "sawtooth", 0.05);
      tone(660, 0.05, 0.2, "triangle", 0.05);
    } else if (kind === "tier") {
      [659.25, 880, 1174.66].forEach((f, i) => tone(f, i * 0.06, 0.2, "sine", 0.05));
    } else if (kind === "step") {
      tone(260, 0, 0.04, "sine", 0.02);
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

/* ----------------------------------------------------------- FX & SPARK-6 UI -- */

function showToast(message) {
  if (!els.fxToast || !message) return;
  clearTimeout(toastTimer);
  els.fxToast.textContent = message;
  els.fxToast.hidden = false;
  toastTimer = window.setTimeout(() => {
    els.fxToast.hidden = true;
  }, 2800);
}

function setCoach(mood, text) {
  state.coachMood = mood;
  if (els.coachAvatar) {
    els.coachAvatar.replaceChildren(renderBotAvatarSVG(state.cosmetics, mood));
  }
  if (els.coachLine && text) {
    els.coachLine.textContent = text;
  }
}

function refreshBotAvatars() {
  if (els.hudBotAvatar) els.hudBotAvatar.replaceChildren(renderBotAvatarSVG(state.cosmetics, "idle"));
  if (els.coachAvatar) els.coachAvatar.replaceChildren(renderBotAvatarSVG(state.cosmetics, state.coachMood));
  if (els.garagePreview) els.garagePreview.replaceChildren(renderBotAvatarSVG(state.cosmetics, "happy"));
  worldRenderer?.setCosmetics(state.cosmetics);
}

function extraStats() {
  return {
    scraps: state.scraps,
    sparkBolts: state.sparkBolts,
    bestChain: state.bestChain,
    tinkered: state.tinkered,
  };
}

function checkNewBadges(silent = false) {
  const badges = computeBadges(state.records, extraStats());
  const unlocked = badges.filter((b) => b.unlocked);
  if (els.badgeCount) els.badgeCount.textContent = `${unlocked.length}/${badges.length}`;
  let newlyEarned = null;
  for (const b of unlocked) {
    if (!state.knownBadges.has(b.id)) {
      state.knownBadges.add(b.id);
      if (!silent && !newlyEarned) newlyEarned = b;
    }
  }
  if (newlyEarned) {
    const label = state.lang === "es"
      ? `${newlyEarned.icon} ¡Insignia desbloqueada: ${t(newlyEarned.name)}!`
      : `${newlyEarned.icon} Badge unlocked: ${t(newlyEarned.name)}!`;
    showToast(label);
  }
  return badges;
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
      const payload = buildSave({
        station: state.station,
        records: state.records,
        docked: state.docked,
        scraps: state.scraps,
        sparkBolts: state.sparkBolts,
        bestChain: state.bestChain,
        tinkered: state.tinkered,
        cosmetics: state.cosmetics,
      });
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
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

function syncHeat() {
  const tier = chainTier(state.chain);
  const chip = els.chainCount.parentElement;
  if (chip) chip.dataset.tier = tier.id;
  if (hudHeat) hudHeat.textContent = state.chain > 0 ? t(tier.name) : "";
  return tier;
}

function syncRank(bolts) {
  const { index, rank, next } = rankFor(bolts);
  if (hudRank) {
    hudRank.textContent = t(rank.name);
    hudRank.title = next
      ? state.lang === "es"
        ? `Próximo rango a ${next.min} pernos`
        : `Next rank at ${next.min} bolts`
      : "";
  }
  if (state.rankIndex !== null && index > state.rankIndex) {
    showToast(state.lang === "es" ? `🏅 ¡Nuevo rango: ${t(rank.name)}!` : `🏅 New rank: ${t(rank.name)}!`);
    play("rank");
    fx?.burst("mega", hudRank);
    crates?.award(1, state.lang === "es" ? "ascenso" : "rank-up");
  }
  state.rankIndex = index;
}

function updateBoss() {
  if (!bossBar) return;
  const isBoss = state.started && !state.bonusMode && !state.repair && state.station === STATIONS.length - 1;
  bossBar.hidden = !isBoss;
  if (!isBoss) return;
  const total = currentProblems().length;
  const left = Math.max(0, total - solvedInStation());
  const hp = total ? left / total : 0;
  bossBar.querySelector(".boss-name").textContent = state.lang === "es" ? "Núcleo del reactor" : "Reactor Core";
  bossBar.querySelector(".boss-hp").style.width = `${Math.round(hp * 100)}%`;
  bossBar.querySelector(".boss-num").textContent = left === 0
    ? state.lang === "es" ? "¡Estabilizado!" : "Stabilized!"
    : state.lang === "es" ? `${left} de ${total} sobrecargas` : `${left} of ${total} overloads`;
  bossBar.classList.toggle("is-low", hp > 0 && hp <= 0.34);
}

function snapshot() {
  const summary = summarize(state.records);
  const bolts = totalBoltsEarned(state.records, extraStats());
  els.energyFill.style.width = `${Math.round(summary.energy * 100)}%`;
  els.energyCount.textContent = `${summary.charges} / ${summary.totalCharges}`;
  els.boltCount.textContent = String(bolts);
  els.chainCount.textContent = String(state.chain);
  els.chainCount.parentElement?.classList.toggle("is-combo", state.chain >= 3);
  syncHeat();
  syncRank(bolts);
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
    if (state.bonusMode) {
      els.mapReadout.textContent = state.lang === "es"
        ? `Laboratorio de Chispas extra · ${state.sparkBolts} pernos extra ganados`
        : `Bonus Spark Lab · ${state.sparkBolts} bonus bolts earned`;
    } else {
      const station = STATIONS[state.station];
      const stats = stationStats(state.station);
      els.mapReadout.textContent = state.lang === "es"
        ? `Sector ${state.station + 1} de ${STATIONS.length} · ${stats.solved} de ${stats.total} cargas · ${t(station.name)}`
        : `Sector ${state.station + 1} of ${STATIONS.length} · ${stats.solved} of ${stats.total} charges · ${t(station.name)}`;
    }
  }
  bgScene?.setEnergy(summary.energy);
  checkNewBadges(false);
  return summary;
}

/* -------------------------------------------------------------------- helpers -- */

function activeStationId() {
  const prob = current();
  if (state.bonusMode && prob) return prob.station;
  return STATIONS[state.station]?.id || "core";
}

function currentProblems() {
  return stationProblems(STATIONS[state.station].id);
}

function solvedInStation() {
  return currentProblems().filter((p) => state.records[p.id]?.solved).length;
}

function updatePips() {
  els.pips.textContent = "";
  updateBoss();
  if (state.bonusMode) {
    const li = document.createElement("li");
    li.className = state.correct ? "done" : "now";
    els.pips.append(li);
    els.pips.setAttribute("aria-hidden", "true");
    return;
  }
  const problems = activeMachine
    ? machineProblems(course.machines.indexOf(activeMachine))
    : currentProblems();
  for (const p of problems) {
    const li = document.createElement("li");
    const record = state.records[p.id];
    if (record?.solved) li.className = record.first ? "done" : "repair";
    if (p.id === state.current) li.classList.add("now");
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

/**
 * Step guide for distributive-property problems: shows the multiply-both steps on the expression in the prompt.
 * It never computes a product, so it shows the method without giving the answer.
 */
function buildDistributeGuide(problem) {
  const hintText = `${problem.hint?.en ?? ""} ${problem.prompt?.en ?? ""}`;
  if (!/distribut/i.test(hintText) || problem.type === "power") return null;
  const pattern = /(\d+)\s*\(\s*([0-9a-z]+)\s*([+-])\s*([0-9a-z]+)\s*\)/i;
  const match = pattern.exec(problem.prompt?.en ?? "");
  if (!match) return null;
  const [, outside, first, sign, second] = match;
  const es = state.lang === "es";
  const box = document.createElement("div");
  box.className = "dist-guide";
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", es ? "Guía para distribuir" : "How to distribute");
  const title = document.createElement("p");
  title.className = "dist-title";
  title.textContent = es ? "3 pasos para distribuir" : "3 steps to distribute";
  const row = document.createElement("div");
  row.className = "dist-row";
  row.setAttribute("aria-hidden", "true");
  for (const [cls, text] of [
    ["dist-out", outside],
    ["dist-sym", "("],
    ["dist-a", first],
    ["dist-sym", sign],
    ["dist-b", second],
    ["dist-sym", ")"],
  ]) {
    const span = document.createElement("span");
    span.className = cls;
    span.textContent = text;
    row.append(span);
  }
  const steps = document.createElement("ol");
  steps.className = "dist-steps";
  const lines = es
    ? [
        `Multiplica ${outside} por el primer término (${first}).`,
        `Multiplica ${outside} por el segundo término (${second}).`,
        `Une los dos resultados con ${sign}.`,
      ]
    : [
        `Multiply ${outside} by the first term (${first}).`,
        `Multiply ${outside} by the second term (${second}).`,
        `Join the two results with ${sign}.`,
      ];
  for (const text of lines) {
    const li = document.createElement("li");
    li.textContent = text;
    steps.append(li);
  }
  box.append(title, row, steps);
  return box;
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

  const syncPowerVisuals = () => {
    const exponent = Number(picked.exponent);
    if (picked.base && Number.isInteger(exponent) && exponent > 0) {
      const value = picked.base.split("·").map(toNumber).reduce((product, factor) => product * factor, 1);
      if (activeMachine) worldRenderer?.previewPower(value, exponent);
      bgScene?.setTower(Math.min(6, exponent));
    }
  };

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
        syncPowerVisuals();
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
    syncPowerVisuals();
  });
  const stepper = document.createElement("span");
  stepper.className = "exponent-stepper";
  const nudge = (delta) => {
    if (state.correct || entry.disabled) return;
    const next = Math.min(12, Math.max(1, (Number.parseInt(entry.value, 10) || 0) + delta));
    entry.value = String(next);
    entry.dispatchEvent(new Event("input", { bubbles: true }));
    play("click");
  };
  const stepButton = (symbol, delta, en, es) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "step-btn";
    button.textContent = symbol;
    button.setAttribute("aria-label", state.lang === "es" ? es : en);
    button.addEventListener("click", () => nudge(delta));
    return button;
  };
  entry.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      nudge(1);
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      nudge(-1);
    }
  });
  stepper.append(
    stepButton("−", -1, "Make the exponent smaller", "Bajar el exponente"),
    entry,
    stepButton("+", 1, "Make the exponent bigger", "Subir el exponente"),
  );
  exponentRow.append(exponentLabel, stepper);
  wrap.insertBefore(exponentRow, preview);
  const baseLabel = wrap.querySelector(".power-row .power-label");
  if (baseLabel) baseLabel.textContent = state.lang === "es" ? "Haz clic en la base" : "Click a base";
  draw();
  wrap.readResponse = () => ({ base: picked.base, exponent: Number(picked.exponent) });
  wrap.lock = () => {
    for (const button of wrap.querySelectorAll(".tile, .step-btn")) button.disabled = true;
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
    caption.textContent = (problem.fields.length > 1 ? `${inputs.size + 1}. ` : "") + t(field.label);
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
    if (problem.machinePeriods || packing) {
      const readout = document.createElement("span");
      readout.className = "signal-readout";
      readout.setAttribute("role", "status");
      input.addEventListener("input", () => {
        const value = toNumber(input.value);
        if (activeMachine) {
          if (packing) worldRenderer?.previewCrates(packing.totals, value);
          else worldRenderer?.previewSignals(problem.machinePeriods, value);
        }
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

  const symbolPad = buildSymbolPad([...inputs.values()], () => state.lang, () => play("click"));
  if (symbolPad) wrap.append(symbolPad);

  wrap.readResponse = () => {
    const fields = {};
    for (const [key, { input }] of inputs) fields[key] = input.value;
    return { fields };
  };
  wrap.lock = () => {
    for (const { input } of inputs.values()) input.disabled = true;
    for (const btn of wrap.querySelectorAll(".sym-chip")) btn.disabled = true;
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
  const id = activeStationId();
  return id === "reactor" ? "core" : id;
}

/**
 * Computes Rive/SVG companion state without leaking the unsolved problem's answer.
 * Before `state.correct`, shows a neutral structural model; once solved, shows the verified values.
 */
function guideCopy(problem, statusOverride) {
  const stationId = activeStationId();
  const status = statusOverride || (state.correct ? "solved" : "idle");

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
        status,
      },
      caption:
        state.lang === "es"
          ? "Todas las ideas juntas: una potencia, una expresión y un factor común."
          : "Every idea at once: a power, an expression, and a common factor.",
    };
  }
  if (stationId === "core") {
    // Before solve, show neutral 2^4 model so we never give away the answer in the caption.
    let base = 2;
    let exponent = 4;
    let baseLabel = "2";
    if (state.correct && problem) {
      if (problem.type === "power") {
        base = toNumber(problem.answer.base) || 2;
        baseLabel = problem.answer.base;
        exponent = problem.answer.exponent;
      } else if (problem.id === "core-equivalent-3-5") {
        base = 2;
        baseLabel = "2";
        exponent = 5;
      } else if (problem.id === "core-power-meaning") {
        base = 5;
        baseLabel = "5";
        exponent = 3;
      } else if (problem.id === "core-cube-gift") {
        base = 3.5;
        baseLabel = "3.5";
        exponent = 3;
      } else if (problem.id === "core-evaluate-2-6") {
        base = 4;
        baseLabel = "4";
        exponent = 4;
      } else if (problem.id === "core-nine-to-sixth") {
        base = 7;
        baseLabel = "7";
        exponent = 5;
      } else if (problem.id === "core-fraction-power") {
        base = 0.2;
        baseLabel = "1/5";
        exponent = 3;
      } else if (problem.id === "core-cube-volume") {
        base = 8;
        baseLabel = "8";
        exponent = 3;
      }
    }
    const shown = Math.max(1, Math.min(5, exponent));
    const values = { shown, status };
    for (let i = 1; i <= 5; i += 1) {
      const value = Math.min(1, base ** i / Math.max(0.0001, base ** Math.min(5, exponent)));
      values[`h${i}`] = i <= exponent ? value : 0;
    }
    values.productH = Math.min(1, (base * exponent) / Math.max(0.0001, base ** Math.min(5, exponent)));
    return {
      values,
      caption: state.correct
        ? state.lang === "es"
          ? `Resuelto: base ${baseLabel}, exponente ${exponent}. Cada barra multiplica por la base.`
          : `Solved: base ${baseLabel}, exponent ${exponent}. Each bar multiplies by the base.`
        : state.lang === "es"
          ? "Cada barra multiplica por la base. Prueba valores en el Holo-Banco de abajo."
          : "Each bar multiplies by the base. Test powers hands-on in the Holo-Bench below.",
    };
  }
  if (stationId === "line") {
    const twoExpressions = problem?.id === "line-equivalent-or-not" || problem?.id === "line-6x18";
    const groups = state.correct ? 4 : 2;
    return {
      values: {
        groups,
        xScale: 1,
        unitScale: 0.45,
        distributed: Boolean(state.correct),
        status: statusOverride === "miss" ? "unlike_terms" : state.correct ? "solved" : "grouped",
      },
      caption: state.lang === "es"
        ? twoExpressions
          ? "Distribuye a cada término del paréntesis y compara términos semejantes."
          : "Los términos con la misma variable y potencia se combinan; los distintos no."
        : twoExpressions
          ? "Distribute to every term inside parentheses, then compare like terms."
          : "Terms with the same variable and power combine; unlike terms stay apart.",
    };
  }
  if (stationId === "gears") {
    const isLcm = Boolean(problem?.machinePeriods || /lcm|skaters|teeth/i.test(problem?.id || ""));
    if (isLcm) {
      return {
        values: { mode: "lcm", stepA: 0.25, stepB: 0.33, meet: 1, status },
        caption: state.lang === "es"
          ? "El mcm es el primer punto donde las dos pistas coinciden."
          : "The LCM is the first point where both skip-count tracks meet.",
      };
    }
    return {
      values: { mode: "gcf", lenA: 0.67, lenB: 1, blockFrac: 0.33, status },
      caption: state.lang === "es"
        ? "El MCD es el bloque igual más grande que divide ambas cantidades sin sobrar."
        : "The GCF is the largest equal block that builds both totals with 0 left over.",
    };
  }
  return {
    values: { mode: "gcf", stepA: 0.33, stepB: 0.55, meet: 1, status },
    caption: state.lang === "es" ? "Todas las ideas juntas." : "Every idea at once.",
  };
}

function syncGuide(problem, statusOverride) {
  const copy = guideCopy(problem, statusOverride);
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
      values: guideCopy(current()).values,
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
  if (state.bonusMode) return state.bonusProblem;
  return state.current ? PROBLEMS_BY_ID.get(state.current) : null;
}

function setProblemChrome(problem) {
  if (state.bonusMode) {
    const topicObj = SPARK_TOPICS.find((item) => item.id === state.bonusTopic) || SPARK_TOPICS[0];
    els.stationPill.textContent = `⚡ ${t(topicObj.name)}`;
    els.count.textContent = state.lang === "es"
      ? `Chispa #${state.bonusSeed}`
      : `Spark #${state.bonusSeed}`;
    $("#work-title").textContent = t(topicObj.name);
    els.check.textContent = state.lang === "es" ? "Comprobar chispa" : "Check spark";
  } else {
    const station = STATIONS[state.station];
    els.stationPill.textContent = `${state.station + 1}. ${t(station.name)}`;
    const solved = solvedInStation();
    els.count.textContent =
      state.lang === "es"
        ? `Carga ${Math.min(solved + 1, currentProblems().length)} de ${currentProblems().length}`
        : `Charge ${Math.min(solved + 1, currentProblems().length)} of ${currentProblems().length}`;
  }
  els.saveState.textContent =
    state.lang === "es"
      ? "El progreso se guarda en este navegador. Sin temporizador."
      : "Progress saves in this browser. No timer runs.";
  if (problem) els.stem.setAttribute("aria-label", t(problem.prompt));
}

function defaultCoachGreeting() {
  const es = state.lang === "es";
  if (state.bonusMode) {
    return es
      ? "¡Modo Chispas extra! Cada acierto limpio al primer intento suma +1 perno ⚙ para el Taller."
      : "Bonus Spark Lab! Every clean first-try solve earns +1 bolt ⚙ for your Bot Garage.";
  }
  const sid = activeStationId();
  if (sid === "core") {
    return es
      ? "Recuerda: el exponente cuenta cuántas copias de la base se multiplican. ¡Pruébalo en el Holo-Banco!"
      : "Remember: the exponent counts how many copies of the base multiply together. Test it on the Holo-Bench!";
  }
  if (sid === "line") {
    return es
      ? "Usa las teclas rápidas para escribir variables o potencias, y distribuye con fichas en el Holo-Banco."
      : "Tap the quick symbol keys to type variables or powers, and test tiles on the Holo-Bench!";
  }
  if (sid === "gears") {
    return es
      ? "¿Grupos iguales sin sobrar? Eso es MCD. ¿Primer encuentro de dos ciclos? Eso es mcm."
      : "Equal groups with 0 left over? That's GCF. First time two cycles meet? That's LCM!";
  }
  return es
    ? "¡Jefe final del Reactor! Cambia entre Potencias, Fichas y Engranajes en el Holo-Banco."
    : "Reactor Boss! Switch freely between Powers, Tiles, and Gears on your Holo-Bench.";
}

function renderProblem() {
  const problem = current();
  if (!problem) return;
  state.correct = false;
  state.tries = state.bonusMode ? 0 : (state.attempts[problem.id] ?? state.records[problem.id]?.tries ?? 0);
  state.hintLevel = 0;

  els.sparkBar.hidden = !state.bonusMode;
  setProblemChrome(problem);
  if (activeMachine && !state.bonusMode) labelMachine();
  else if (!state.bonusMode) {
    $("#work-title").textContent = state.lang === "es" ? "Pregunta" : "Question";
    els.check.textContent = state.lang === "es" ? "Comprobar carga" : "Check charge";
  }
  worldRenderer?.previewPower(null, null);
  setCoach("idle", defaultCoachGreeting());

  setPrompt(els.stem, t(problem.prompt));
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
  const guide = buildDistributeGuide(problem);
  if (guide) els.answer.append(guide);
  els.answer.append(control);
  els.answer._control = control;

  clearFeedback();
  els.hint.disabled = false;
  els.show.disabled = false;
  els.check.hidden = false;
  els.check.disabled = false;
  els.next.hidden = true;
  updatePips();
  holoBench?.setStationMode(activeStationId());
  syncGuide(problem);
  showGuideArt();
  void mountGuides();
  snapshot();
}

function readResponse() {
  const problem = current();
  const control = els.answer._control;
  if (!problem || !control) return {};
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
  if (!state.bonusMode) {
    state.records = recordHint(state.records, problem.id);
    storage.write();
  }
  els.hint.disabled = true;
  feedback(
    "tip",
    t(problem.sol),
    null,
    state.lang === "es" ? "Así se resuelve. " : "How it works. ",
  );
  setCoach(
    "idle",
    state.lang === "es"
      ? "Lee el ejemplo paso a paso y escribe la respuesta para avanzar."
      : "Read the step-by-step model, then enter the answer to power forward!",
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

  const firstAttempt = state.tries === 0 && state.hintLevel === 0 && (state.bonusMode || !state.records[problem.id]?.hint);
  const grade = gradeProblem(problem, response);

  if (grade.correct) {
    state.correct = true;
    const tierBefore = chainTier(state.chain).id;
    state.chain = firstAttempt ? state.chain + 1 : 0;
    if (state.chain > state.bestChain) state.bestChain = state.chain;

    if (state.bonusMode) {
      if (firstAttempt) state.sparkBolts += 1;
      storage.write();
    } else {
      state.records = recordAttempt(state.records, problem.id, {
        correct: true,
        hintShown: state.hintLevel > 0,
        firstAttempt,
      });
      storage.write();
    }

    lockControl();
    els.answer._control?.mark?.(grade.parts);
    for (const button of els.answer.querySelectorAll(".opt")) {
      if (problem.answer?.includes?.(button.dataset.id) || problem.answer === button.dataset.id) {
        button.classList.add("is-right");
      }
    }

    const hitCombo = firstAttempt && state.chain > 0 && state.chain % 3 === 0;
    const reward = firstAttempt
      ? hitCombo
        ? state.lang === "es"
          ? `✦ ¡Perno extra de racha! · ${state.chain} respuestas seguidas al primer intento.`
          : `✦ Combo bonus bolt! · ${state.chain} clean solves in a row.`
        : state.lang === "es"
          ? `⚙ Perno recogido · racha de ${state.chain}.`
          : `⚙ Gear bolt collected · ${state.chain} in a row.`
      : state.lang === "es"
        ? "Circuito reparado. Tu progreso sigue intacto."
        : "Circuit repaired. Your progress stays intact.";

    feedback("good", t(problem.sol), reward);
    setCoach(
      "happy",
      hitCombo
        ? state.lang === "es"
          ? `¡SOBRECARGA x${state.chain}! ¡Ganaste un perno extra para personalizar mi chasis!`
          : `OVERDRIVE x${state.chain}! You earned a bonus bolt to upgrade my chassis!`
        : firstAttempt
          ? state.lang === "es"
            ? "¡Bip-bup! ¡Limpio al primer intento! Perno añadido al Taller."
            : "Beep-boop! Clean first-try solve! Bolt banked in the Garage."
          : state.lang === "es"
            ? "¡Eso es! Revisar el error y corregirlo es pura ingeniería."
            : "Nailed it! Diagnosing a miss and fixing it is real engineering.",
    );
    if (hitCombo) {
      showToast(state.lang === "es" ? `✦ ¡RACHA x${state.chain}! +1 Perno` : `✦ OVERDRIVE x${state.chain}! +1 Bolt`);
    }

    celebrate({ firstAttempt, hitCombo, tierBefore });
    els.play.classList.remove("is-popping");
    void els.play.offsetWidth;
    els.play.classList.add("is-popping");
    els.check.hidden = true;
    els.next.hidden = false;
    els.hint.disabled = true;
    els.show.disabled = true;

    if (state.bonusMode) {
      els.next.textContent = state.lang === "es" ? "Siguiente chispa ⚡" : "Next Bonus Spark ⚡";
    } else if (activeMachine) {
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
    } else {
      els.next.textContent =
        solvedInStation() >= currentProblems().length
          ? state.lang === "es"
            ? "Cerrar la turbina"
            : "Power up the turbine"
          : state.lang === "es"
            ? "Siguiente carga"
            : "Next charge";
    }
    els.next.focus();
    play(hitCombo ? "combo" : "good");
    bgScene?.pulse("good");
    syncGuide(problem, "solved");
    snapshot();
    updatePips();
    return;
  }

  /* Wrong: name what went wrong, never print the answer. */
  state.tries += 1;
  state.chain = 0;
  if (!state.bonusMode) {
    state.attempts[problem.id] = state.tries;
    state.records = recordAttempt(state.records, problem.id, { correct: false });
    storage.write();
  }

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
  } else if (problem.type === "power") {
    const pickedBase = response.base;
    const pickedExp = Number(response.exponent);
    if (pickedBase !== problem.answer.base && pickedExp === problem.answer.exponent) {
      notes.push(
        state.lang === "es"
          ? "El exponente es correcto, pero revisa qué factor completo se repite como base."
          : "Your exponent count is right, but check which complete repeated factor is the base.",
      );
    } else if (pickedBase === problem.answer.base) {
      notes.push(
        state.lang === "es"
          ? "La base es correcta. Cuenta otra vez cuántas copias se multiplican."
          : "Your base is right! Count again how many copies multiply together.",
      );
    }
  }

  if (!notes.length) {
    notes.push(
      state.lang === "es"
        ? "Todavía no coincide. Vuelve a leer el problema y prueba otra vez."
        : "That does not match yet. Read the problem again and try once more.",
    );
  }

  feedback("bad", notes.join(" "));
  setCoach(
    "zap",
    state.lang === "es"
      ? "¡Casi! Lee la pista de diagnóstico o pruébalo en el Holo-Banco. No pierdes progreso."
      : "Close! Check the diagnostic note or model it on the Holo-Bench — zero progress lost.",
  );
  if (state.tries >= 2 && state.hintLevel === 0) {
    state.hintLevel = 1;
    els.feedback.append(document.createElement("br"));
    const hint = document.createElement("div");
    hint.className = "worked";
    hint.append(mathFragment(`${state.lang === "es" ? "Pista: " : "Hint: "}${t(problem.hint)}`));
    els.feedback.append(hint);
    if (!state.bonusMode) {
      state.records = recordHint(state.records, problem.id);
      storage.write();
    }
  }
  for (const button of els.answer.querySelectorAll('.opt[aria-pressed="true"]')) {
    if (problem.answer !== button.dataset.id && !(Array.isArray(problem.answer) && problem.answer.includes(button.dataset.id))) {
      button.classList.add("is-wrong");
    }
  }
  play("bad");
  bgScene?.pulse("bad");
  syncGuide(problem, "miss");
  snapshot();
}

/** Particles, floating reward, heat-tier jump, boss hit and a crate on every third clean solve. */
function celebrate({ firstAttempt, hitCombo, tierBefore }) {
  if (!fx) return;
  const anchor = els.check.hidden ? els.next : els.check;
  const tier = chainTier(state.chain);
  fx.burst(hitCombo ? "combo" : "spark", anchor, firstAttempt ? 1 : 0.6);
  fx.floatText(firstAttempt ? (hitCombo ? "+2 ⚙" : "+1 ⚙") : "✓", anchor);
  if (firstAttempt && tier.id !== tierBefore && tier.id !== "idle" && tier.id !== "warm") {
    window.setTimeout(() => {
      showToast(state.lang === "es" ? `🔥 Racha: ${t(tier.name)}` : `🔥 Heat: ${t(tier.name)}`);
      play("tier");
    }, hitCombo ? 900 : 250);
  }
  if (!quiet()) navigator.vibrate?.(hitCombo ? [20, 40, 20] : 12);
  if (hitCombo) crates?.award(1, state.lang === "es" ? `racha x${state.chain}` : `chain x${state.chain}`);
  if (bossBar && !bossBar.hidden) {
    play("hit");
    fx.shake(bossBar);
    bossBar.classList.add("is-hit");
    window.setTimeout(() => bossBar.classList.remove("is-hit"), 420);
  }
}

function next() {
  if (!state.correct) return;
  if (state.bonusMode) {
    state.bonusSeed += 1;
    state.bonusProblem = generateBonusSpark(state.bonusTopic, state.bonusSeed);
    renderProblem();
    els.stem.setAttribute("tabindex", "-1");
    els.stem.focus({ preventScroll: false });
    return;
  }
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

/* ----------------------------------------------------------- Bonus Spark Lab -- */

function renderSparkTopics() {
  if (!els.sparkTopics) return;
  els.sparkTopics.textContent = "";
  for (const topic of SPARK_TOPICS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "spark-topic-btn";
    btn.setAttribute("aria-pressed", String(state.bonusTopic === topic.id));
    btn.textContent = t(topic.name);
    btn.addEventListener("click", () => {
      state.bonusTopic = topic.id;
      state.bonusSeed += 1;
      state.bonusProblem = generateBonusSpark(state.bonusTopic, state.bonusSeed);
      renderSparkTopics();
      renderProblem();
      play("click");
    });
    els.sparkTopics.append(btn);
  }
}

function openBonusSparks() {
  if (state.bonusMode) return;
  stopAutoWalk();
  if (!els.finale.hidden) state.returnScreen = "finale";
  else if (!worldView.hidden && activeMachine) state.returnScreen = "machine";
  else if (!worldView.hidden) state.returnScreen = "world";
  else if (!els.play.hidden) state.returnScreen = "play";
  else state.returnScreen = "boot";

  state.bonusMode = true;
  state.bonusProblem = generateBonusSpark(state.bonusTopic, state.bonusSeed);
  els.boot.hidden = true;
  els.finale.hidden = true;
  worldView.hidden = true;
  document.body.classList.remove("is-finale");
  els.play.classList.remove("machine-console");
  els.play.hidden = false;
  renderSparkTopics();
  renderProblem();
  els.stem.setAttribute("tabindex", "-1");
  els.stem.focus();
  play("boost");
}

function exitBonusSparks() {
  if (!state.bonusMode) return;
  state.bonusMode = false;
  state.bonusProblem = null;
  els.sparkBar.hidden = true;

  if (state.returnScreen === "finale") {
    finishRun();
  } else if (state.returnScreen === "machine" && course && activeMachine) {
    worldView.hidden = false;
    worldView.classList.add("is-operating");
    els.play.classList.add("machine-console");
    els.play.hidden = false;
    renderProblem();
  } else if (state.returnScreen === "world" && course) {
    els.play.hidden = true;
    worldView.hidden = false;
    paintCourse();
    $("#world-title").focus();
  } else if (state.returnScreen === "play" && state.current) {
    els.play.hidden = false;
    renderProblem();
  } else {
    els.play.hidden = true;
    boot();
  }
}

/* ------------------------------------------------ Bot Garage & Badge Locker -- */

function renderGarageModal() {
  const es = state.lang === "es";
  const bolts = totalBoltsEarned(state.records, extraStats());
  els.garageBoltTotal.textContent = String(bolts);
  refreshBotAvatars();

  els.garageCosmetics.textContent = "";
  const groups = [
    {
      key: "paint",
      title: es ? "Pintura del chasis" : "Chassis Paint",
      items: BOT_PAINTS,
    },
    {
      key: "topper",
      title: es ? "Módulo superior" : "Bot Topper",
      items: BOT_TOPPERS,
    },
    {
      key: "trail",
      title: es ? "Estela de movimiento" : "Drive Trail",
      items: BOT_TRAILS,
    },
  ];

  for (const group of groups) {
    const sec = document.createElement("div");
    sec.className = "cosmetic-group";
    const h3 = document.createElement("h3");
    h3.textContent = group.title;
    const list = document.createElement("div");
    list.className = "cosmetic-list";

    for (const item of group.items) {
      const unlocked = item.cost <= bolts;
      const equipped = state.cosmetics[group.key] === item.id;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cosmetic-chip";
      btn.disabled = !unlocked;
      btn.setAttribute("aria-pressed", String(equipped));
      if (item.body) {
        const dot = document.createElement("span");
        dot.className = "swatch-dot";
        dot.style.background = item.body;
        dot.setAttribute("aria-hidden", "true");
        btn.append(dot);
      }
      const txt = document.createElement("span");
      txt.textContent = unlocked
        ? t(item.name)
        : `🔒 ${t(item.name)} (${item.cost} ⚙)`;
      btn.append(txt);
      btn.addEventListener("click", () => {
        if (!unlocked) return;
        state.cosmetics = sanitizeCosmetics({ ...state.cosmetics, [group.key]: item.id }, bolts);
        storage.write();
        play("chirp");
        renderGarageModal();
      });
      list.append(btn);
    }
    sec.append(h3, list);
    els.garageCosmetics.append(sec);
  }

  const badges = checkNewBadges(true);
  els.badgeGrid.textContent = "";
  for (const badge of badges) {
    const li = document.createElement("li");
    li.className = `badge-item${badge.unlocked ? " is-unlocked" : ""}`;
    const icon = document.createElement("span");
    icon.className = "badge-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = badge.unlocked ? badge.icon : "🔒";
    const copy = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = t(badge.name);
    const desc = document.createElement("span");
    desc.textContent = t(badge.desc);
    copy.append(strong, desc);
    li.append(icon, copy);
    els.badgeGrid.append(li);
  }
}

function openGarage(triggerEl) {
  garageReturnFocus = triggerEl || document.activeElement;
  renderGarageModal();
  els.garageModal.hidden = false;
  els.garageClose.focus();
  play("click");
}

function closeGarage() {
  if (els.garageModal.hidden) return;
  els.garageModal.hidden = true;
  garageReturnFocus?.focus?.();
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
  fx?.burst("mega", { x: window.innerWidth / 2, y: window.innerHeight * 0.4 });
  crates?.award(1, state.lang === "es" ? "sector completo" : "sector cleared");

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
  const bolts = totalBoltsEarned(state.records, extraStats());
  const badges = computeBadges(state.records, extraStats()).filter((b) => b.unlocked);
  const review = reviewList(state.records);
  els.play.hidden = true;
  els.boot.hidden = true;
  worldView.hidden = true;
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
    ? `Resolviste ${summary.solved} de ${summary.total} problemas, ganaste ${summary.charges} de ${summary.totalCharges} cargas y reuniste ${bolts} pernos.`
    : `You solved ${summary.solved} of ${summary.total} problems, earned ${summary.charges} of ${summary.totalCharges} charges, and collected ${bolts} gear bolts.`;

  const grid = document.createElement("div");
  grid.className = "finale-grid";
  const cards = [
    [summary.charges, es ? "cargas ganadas" : "charges earned"],
    [summary.firstTry, es ? "a la primera" : "first try"],
    [bolts, es ? "pernos totales ⚙" : "total bolts ⚙"],
    [`${badges.length}/9`, es ? "insignias ganadas" : "badges earned"],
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

  const actions = document.createElement("div");
  actions.className = "actions";
  const garage = document.createElement("button");
  garage.type = "button";
  garage.className = "btn btn-ghost";
  garage.textContent = es ? "🤖 Taller e insignias" : "🤖 Bot Garage & Badges";
  garage.addEventListener("click", () => openGarage(garage));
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
      openBonusSparks();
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
    state.scraps = [];
    state.sparkBolts = 0;
    state.bestChain = 0;
    state.tinkered = false;
    state.cosmetics = { ...DEFAULT_COSMETICS };
    state.knownBadges = new Set();
    state.station = 0;
    document.body.classList.remove("is-finale");
    refreshBotAvatars();
    snapshot();
    state.chain = 0;
    enterCourse(0);
  });
  actions.append(garage, print, again, fresh);

  const note = document.createElement("p");
  note.className = "boot-note";
  note.style.color = "var(--ink-soft)";
  note.textContent = es
    ? "Abrir un turno nuevo borra el progreso guardado en este navegador."
    : "A fresh shift clears the progress saved in this browser.";

  els.finaleCard.append(eyebrow, h1, lede, grid, h2, list, reviewTitle, reviewListEl, actions, note);
  window.scrollTo({ top: 0, behavior: "auto" });
}

function startRepairPass(ids) {
  const stationOf = (id) => STATIONS.findIndex((s) => s.id === PROBLEMS_BY_ID.get(id)?.station);
  const sorted = [...new Set(ids)].sort((a, b) => stationOf(a) - stationOf(b));
  const first = stationOf(sorted[0]);
  state.repair = sorted;
  state.bonusMode = false;
  state.station = first < 0 ? 0 : first;
  state.queue = sorted.filter((id) => stationOf(id) === state.station);
  state.current = state.queue[0];
  state.started = true;
  els.boot.hidden = true;
  els.finale.hidden = true;
  worldView.hidden = true;
  els.play.classList.remove("machine-console");
  els.play.hidden = false;
  document.body.classList.remove("is-finale");
  bgScene?.setStation(state.station);
  renderProblem();
  window.scrollTo({ top: 0, behavior: "auto" });
}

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
  bgScene?.setStation(state.station);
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

function applySavedState(save) {
  state.records = save.records;
  state.station = save.station;
  state.docked = save.docked;
  state.scraps = save.scraps || [];
  state.sparkBolts = save.sparkBolts || 0;
  state.bestChain = save.bestChain || 0;
  state.tinkered = Boolean(save.tinkered);
  state.cosmetics = save.cosmetics || { ...DEFAULT_COSMETICS };
  state.chain = summarize(save.records).cleanChain;
}

function boot() {
  staticCopy();
  mountFx();
  els.energyCount.textContent = `0 / ${summarize({}).totalCharges}`;
  if (els.chargeChip) {
    els.chargeChip.textContent = state.lang === "es" ? `${TOTAL_CHARGES} celdas de energía` : `${TOTAL_CHARGES} energy cells`;
  }
  els.boot.hidden = false;
  els.play.hidden = true;
  els.finale.hidden = true;
  worldView.hidden = true;

  const save = storage.read();
  if (save && (save.docked !== null || summarize(save.records).solved > 0 || (save.scraps?.length ?? 0) > 0 || save.sparkBolts > 0)) {
    applySavedState(save);
    checkNewBadges(true);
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
      state.scraps = [];
      state.sparkBolts = 0;
      state.bestChain = 0;
      state.tinkered = false;
      state.cosmetics = { ...DEFAULT_COSMETICS };
      state.knownBadges = new Set();
      state.station = 0;
      state.docked = null;
      state.chain = 0;
      els.resumeNote.hidden = true;
      fresh.remove();
      els.start.textContent = state.lang === "es" ? "Lanzar misión" : "Launch mission";
      els.energyFill.style.width = "0%";
      els.energyCount.textContent = `0 / ${summarize({}).totalCharges}`;
      refreshBotAvatars();
      snapshot();
    });
    els.resumeNote.append(fresh);
  }
  refreshBotAvatars();
  snapshot();
}

const worldView = $("#world");
const worldCanvas = $("#world-canvas");
const worldGrid = $("#world-grid");
const moveButtons = [...worldView.querySelectorAll("[data-move]")];
const camButtons = [...worldView.querySelectorAll("[data-cam]")];
const worldCopy = {
  en: {
    intro: "Dodge the red surge drones and reach the gold machine. Powering a machine fires an EMP that freezes them.",
    intro0: "Welcome! Tap any floor tile or use the arrows to drive SPARK-6 to the glowing gold machine. This floor is wide open: no drones, no hazards.",
    intro1: "Nice driving! Reach the gold machines again. One slow drone patrols this floor, and it only moves when you do in Calm mode. Walk around it.",
    empCalm: "Machine online. Head to the next gold machine.",
    alarmCalm: "Every machine is on! Drive to the exit.",
    drone: "ZAPPED! Shields gone, so you are back at the entrance. Your powered machines are still on.",
    smash: "Smashed a frozen drone! +1 bonus bolt.",
    hit: "Drone hit! One shield gone. You blink for a moment: push past it!",
    autopilot: "Autopilot stopped: a drone is in the way. Steer around it, or press Space to wait a turn.",
    wait: "SPARK-6 waits a turn. The drones move.",
    smashAgain: "Smashed a frozen drone! It will reboot soon.",
    emp: "EMP blast! The drones are frozen. Ram them for bonus bolts!",
    alarm: "ALARM! Every machine is on. The drones are angry. Race to the exit!",
    pending: "This machine is waiting for power. Find the gold machine first.",
    machine: "Connected to machine.",
    blocked: "A wall blocks that way.",
    locked: "Bring all three machines online to unlock the exit.",
    shock: "Live wire! Back at the entrance. Your powered machines are still on.",
    cell: "Machine online. Head to the next gold machine.",
    bridge: "Machine online. The red wires are now safe to cross!",
    ready: "Exit unlocked! Drive or tap onto the exit pad.",
    scrap: "Scrap Bolt collected (+1 ⚙)! Check the Bot Garage for upgrades.",
    boost: "Turbo pad engaged! SPARK-6 is supercharged!",
    emote: "SPARK-6 did a victory hop!",
    directions: ["North", "South", "West", "East"],
    tile: { "#": "wall", "=": "live wire", T: "exit", C: "machine", ".": "clear" },
  },
  es: {
    intro: "Esquiva los drones rojos y llega a la máquina dorada. Al encender una máquina sale un pulso EMP que los congela.",
    intro0: "¡Bienvenido! Toca cualquier casilla o usa las flechas para llevar a SPARK-6 hasta la máquina dorada brillante. Este piso está despejado: sin drones ni peligros.",
    intro1: "¡Buen manejo! Llega otra vez a las máquinas doradas. Un dron lento patrulla este piso y, en modo Calma, solo se mueve cuando tú te mueves. Rodéalo.",
    empCalm: "Máquina encendida. Ve a la siguiente máquina dorada.",
    alarmCalm: "¡Todas las máquinas están encendidas! Ve a la salida.",
    drone: "¡Un dron te electrocutó! Volviste a la entrada. Las máquinas encendidas siguen funcionando.",
    smash: "¡Destrozaste un dron congelado! +1 perno extra.",
    hit: "¡Golpe de dron! Pierdes un escudo. Parpadeas un momento: ¡pasa de largo!",
    autopilot: "Piloto automático detenido: hay un dron en el camino. Rodéalo o pulsa Espacio para esperar un turno.",
    wait: "SPARK-6 espera un turno. Los drones se mueven.",
    smashAgain: "¡Destrozaste un dron congelado! Se reiniciará pronto.",
    emp: "¡Pulso EMP! Los drones están congelados. ¡Chócalos para ganar pernos!",
    alarm: "¡ALARMA! Todas las máquinas están encendidas. ¡Los drones se enfurecen! ¡Corre a la salida!",
    pending: "Esta máquina necesita energía. Busca primero la máquina dorada.",
    machine: "Robot conectado a la máquina.",
    blocked: "Hay una pared en esa dirección.",
    locked: "Enciende las tres máquinas para abrir la salida.",
    shock: "¡Cable con corriente! Volviste a la entrada. Las máquinas encendidas siguen funcionando.",
    cell: "Máquina encendida. Ve a la siguiente máquina dorada.",
    bridge: "Máquina encendida. ¡Ya puedes cruzar los cables rojos sin peligro!",
    ready: "¡Salida abierta! Lleva o toca la plataforma de salida.",
    scrap: "¡Perno oculto recogido (+1 ⚙)! Mira el Taller para mejoras.",
    boost: "¡Plataforma turbo activada! ¡SPARK-6 cargado!",
    emote: "¡SPARK-6 hizo un salto de celebración!",
    directions: ["Norte", "Sur", "Oeste", "Este"],
    tile: { "#": "pared", "=": "cable con corriente", T: "salida", C: "máquina", ".": "libre" },
  },
};
let course;
let worldRenderer;
let activeMachine;

/* ------------------------------------------------------------- surge drones -- */

const fleet = { drones: [], turn: 0, timer: 0, nextTickAt: 0, hull: 3, invulnUntil: 0, invulnTurns: 0, stunUntil: 0, stunTurns: 0, stunMax: 1, alarm: false };

/** Real time unless the student chose Calm or asked the system for reduced motion. */
const realtimeDrones = () => !quiet();

function dronesStunned() {
  return realtimeDrones() ? Date.now() < fleet.stunUntil : fleet.stunTurns > 0;
}

/** Drones wait while a question, banner or dialog is open, or the tab is hidden. The math never runs on a clock. */
function dronesPaused() {
  return !course || Boolean(activeMachine) || worldView.hidden || document.hidden
    || !els.banner.hidden || !els.garageModal.hidden || Boolean(crates?.isOpen()) || Boolean(battle?.isOpen());
}

function stopDrones() {
  clearTimeout(fleet.timer);
  fleet.timer = 0;
}

function startDrones(sector) {
  stopDrones();
  fleet.drones = createDrones(sector).slice(0, ACTIVE_DRONES[sector] ?? Number.POSITIVE_INFINITY);
  fleet.stunUntil = 0;
  fleet.stunTurns = 0;
  fleet.alarm = !course.cells.size;
  fleet.hull = 3;
  fleet.invulnUntil = 0;
  fleet.invulnTurns = 0;
  syncEmp();
  drawDrones();
  scheduleDrones();
}

function scheduleDrones() {
  clearTimeout(fleet.timer);
  if (!course || !realtimeDrones()) return;
  const pace = PACE[course.sector] * (fleet.alarm ? ALARM_PACE : 1);
  fleet.nextTickAt = performance.now() + pace;
  fleet.timer = window.setTimeout(droneTick, pace);
}

function droneTick() {
  if (!course) return;
  if (!dronesPaused() && realtimeDrones()) {
    const now = Date.now();
    for (const drone of fleet.drones) {
      if (drone.offline > 0 && now >= (drone.offlineUntil || 0)) respawnDrone(drone, course.position);
    }
    if (!dronesStunned()) stepDrones(fleet.drones);
    if (fleet.stunUntil && now >= fleet.stunUntil) {
      fleet.stunUntil = 0;
      syncEmp();
    }
    checkDroneContact();
    drawDrones();
  }
  scheduleDrones();
}

/**
 * Turn-based mode: the drones step after every second bot step, so a careful route always beats
 * them (an equal-speed drone in a one-tile corridor could never be passed).
 */
function droneTurn() {
  if (!course || realtimeDrones()) return;
  fleet.turn += 1;
  for (const drone of fleet.drones) {
    if (drone.offline > 0) {
      drone.offline -= 1;
      if (drone.offline <= 0) respawnDrone(drone, course.position);
    }
  }
  if (fleet.invulnTurns > 0) fleet.invulnTurns -= 1;
  if (fleet.stunTurns > 0) {
    fleet.stunTurns -= 1;
  } else if (fleet.turn % 2 === 0) {
    stepDrones(fleet.drones);
  }
  syncEmp();
  checkDroneContact();
  drawDrones();
}

/** Returns true when the bot was zapped back to the entrance. */
function checkDroneContact() {
  if (!course || activeMachine) return false;
  const contact = resolveContact(fleet.drones, course.position, dronesStunned());
  if (!contact) return false;
  const copy = worldCopy[state.lang];
  if (contact.kind === "smash") {
    const drone = contact.drone;
    drone.offline = realtimeDrones() ? 1 : RESPAWN_TURNS;
    drone.offlineUntil = Date.now() + RESPAWN_MS;
    const firstSmash = !drone.smashedOnce;
    drone.smashedOnce = true;
    if (firstSmash) {
      state.sparkBolts += 1;
      storage.write();
      fx?.floatText("+1 ⚙", worldView.querySelector(".world-screen"));
    }
    fx?.burst("combo", worldView.querySelector(".world-screen"), 0.8);
    play("hit");
    course.event = firstSmash ? "smash" : "smashAgain";
    if (!quiet()) navigator.vibrate?.([15, 30, 15]);
    snapshot();
  } else {
    // A hit costs one shield and gives a short blink of safety, so a drone in a corridor can
    // always be pushed past. Only the last shield sends the bot back to the entrance.
    const invulnerable = realtimeDrones() ? Date.now() < fleet.invulnUntil : fleet.invulnTurns > 0;
    if (invulnerable) return false;
    fleet.hull -= 1;
    fx?.shake(worldView.querySelector(".world-screen"));
    if (!quiet()) navigator.vibrate?.(120);
    play("bad");
    if (fleet.hull > 0) {
      fleet.invulnUntil = Date.now() + 1600;
      fleet.invulnTurns = 3;
      course.event = "hit";
      worldView.classList.add("is-blink");
      window.setTimeout(() => worldView.classList.remove("is-blink"), 1600);
      showToast(state.lang === "es" ? `🛡 ¡Golpe! Quedan ${fleet.hull} escudos` : `🛡 Hit! ${fleet.hull} shield${fleet.hull > 1 ? "s" : ""} left`);
      syncHull();
      paintCourse();
      drawDrones();
      return false;
    }
    stopAutoWalk();
    fleet.hull = 3;
    fleet.invulnUntil = Date.now() + 1600;
    fleet.invulnTurns = 3;
    clearRouteHint();
    course.position = course.start;
    course.event = "drone";
    showToast(state.lang === "es" ? "⚡ ¡Sin escudos! De vuelta a la entrada" : "⚡ Shields gone! Back to the entrance");
    syncHull();
  }
  paintCourse();
  drawDrones();
  return contact.kind === "zap";
}

let routeHintTiles = new Set();

/** Where the bot should head now: the next gold machine, else the exit. */
function goalTile() {
  const target = nextMachine(course);
  if (target) return target.split(",").map(Number);
  const row = course.tiles.findIndex((line) => line.includes("T"));
  return [course.tiles[row].indexOf("T"), row];
}

/** Hint button: shows the route to the goal as teal dots plus words ("up 2, right 3"). */
function showRouteHint() {
  if (!course) return;
  const es = state.lang === "es";
  const [gx, gy] = goalTile();
  const steps = findPath({ ...course, breakerOff: true }, gx, gy);
  const out = $("#route-hint");
  if (!steps.length) {
    if (out) out.textContent = es ? "¡Ya estás ahí! Choca con la meta." : "You're right there! Bump into the goal.";
    return;
  }
  const words = es
    ? { north: "arriba", south: "abajo", west: "izquierda", east: "derecha" }
    : { north: "up", south: "down", west: "left", east: "right" };
  const runs = [];
  for (const dir of steps) {
    const last = runs.at(-1);
    if (last && last.dir === dir) last.n += 1;
    else runs.push({ dir, n: 1 });
  }
  let [x, y] = course.position;
  const tiles = [];
  for (const dir of steps) {
    x += DIRECTIONS[dir][0];
    y += DIRECTIONS[dir][1];
    tiles.push([x, y]);
  }
  routeHintTiles = new Set(tiles.map(([cx, cy]) => `${cx},${cy}`));
  worldRenderer?.setHint?.(tiles);
  updateWorldGridDOM();
  const route = runs.map(({ dir, n }) => `${words[dir]} ${n}`).join(", ");
  if (out) out.textContent = (es ? "🧭 Ruta: " : "🧭 Route: ") + route + (es ? ". Sigue los puntos turquesa." : ". Follow the teal dots.");
  play("chirp");
}

function clearRouteHint() {
  if (!routeHintTiles.size) return;
  routeHintTiles = new Set();
  worldRenderer?.setHint?.([]);
  const out = $("#route-hint");
  if (out) out.textContent = "";
}

/** The big "where do I go" banner over the map, plus the 3D beam over the same tile. */
function syncGoal() {
  const banner = $("#goal-banner");
  if (!course) return;
  const es = state.lang === "es";
  const target = nextMachine(course);
  const goal = goalTile();
  let text;
  if (target) {
    text = es ? "🎯 META: Ve a la máquina DORADA del anillo" : "🎯 GOAL: Drive to the GOLD machine in the ring";
  } else {
    text = es ? "🎯 META: ¡Llega a la SALIDA del anillo!" : "🎯 GOAL: Reach the EXIT in the ring!";
  }
  const [x, y] = course.position;
  const steps = x === goal[0] && y === goal[1] ? 0 : findPath({ ...course, breakerOff: true }, goal[0], goal[1]).length;
  const away = steps > 0 ? (es ? ` · a ${steps} pasos` : ` · ${steps} step${steps === 1 ? "" : "s"} away`) : "";
  const label = $("#goal-text");
  if (label) {
    label.textContent = text + away;
  }
  banner?.classList.toggle("is-exit", !target);
  worldRenderer?.setGoal?.(goal, quiet());
}

function syncHull() {
  const el = $("#hull-pill");
  if (!el) return;
  el.textContent = "🛡".repeat(fleet.hull) + "▫".repeat(3 - fleet.hull);
  el.setAttribute("aria-label", state.lang === "es" ? `Escudos: ${fleet.hull} de 3` : `Shields: ${fleet.hull} of 3`);
}

/** The mission checklist beside the floor: what to do now, and what comes next. */
function syncObjectives() {
  const list = $("#world-objectives");
  if (!list || !course) return;
  const es = state.lang === "es";
  const powered = course.total - course.cells.size;
  const scraps = state.scraps.filter((k) => k.startsWith(`${state.station}:`)).length;
  const items = [
    { done: powered === course.total, text: es ? `Enciende las máquinas doradas (${powered}/${course.total}). Cada una pide preguntas de matemáticas.` : `Power the gold machines (${powered}/${course.total}). Each one asks math questions.` },
    !fleet.drones.length ? null : { done: false, optional: true, text: es ? "Esquiva los drones rojos. Al encender una máquina se congelan: ¡chócalos para ganar pernos!" : "Dodge the red drones. Powering a machine freezes them: ram them for bolts!" },
    { done: scraps >= 2, optional: true, text: es ? `Bonus: recoge los pernos dorados ocultos (${scraps}/2).` : `Bonus: grab the hidden gold scrap bolts (${scraps}/2).` },
    { done: false, text: es ? "Llega a la salida cuando se abra (la alarma suena)." : "Reach the exit once it opens (the alarm sounds)." },
    { done: false, text: es ? "Derrota al guardián de la salida en un combate de matemáticas." : "Beat the exit guardian in a math battle." },
  ];
  const shown = items.filter(Boolean);
  const current = powered < course.total ? 0 : shown.length - 2;
  list.textContent = "";
  for (const [i, item] of shown.entries()) {
    const li = document.createElement("li");
    li.textContent = item.text;
    if (item.done) li.className = "is-done";
    else if (i === current) li.className = "is-now";
    if (item.optional) li.classList.add("is-optional");
    if (i === current) li.setAttribute("aria-current", "step");
    list.append(li);
  }
}

function drawDrones() {
  worldRenderer?.setDrones?.(fleet.drones, { stunned: dronesStunned(), alarm: fleet.alarm, calm: quiet() });
  updateWorldGridDOM();
  const line = $("#world-drones");
  if (!line) return;
  const es = state.lang === "es";
  const spots = fleet.drones
    .filter((d) => d.offline <= 0)
    .map((d) => (es ? `fila ${d.pos[1] + 1}, columna ${d.pos[0] + 1}` : `row ${d.pos[1] + 1}, column ${d.pos[0] + 1}`));
  const label = dronesStunned() ? (es ? "Drones congelados" : "Frozen drones") : "Drones";
  line.textContent = spots.length ? `${label}: ${spots.join("; ")}.` : "";
}

/** The EMP meter drains in real time (a CSS transition) or by turns in turn-based mode. */
function syncEmp() {
  const pill = $("#emp-pill");
  if (!pill) return;
  const fill = pill.querySelector(".emp-fill");
  const stunned = dronesStunned();
  pill.hidden = !stunned;
  worldView.classList.toggle("is-emp", stunned);
  if (!stunned) return;
  if (realtimeDrones()) {
    const left = Math.max(0, fleet.stunUntil - Date.now());
    fill.style.transition = "none";
    fill.style.width = `${Math.round((left / fleet.stunMax) * 100)}%`;
    void fill.offsetWidth;
    fill.style.transition = `width ${left}ms linear`;
    fill.style.width = "0%";
  } else {
    fill.style.transition = "none";
    fill.style.width = `${Math.round((fleet.stunTurns / fleet.stunMax) * 100)}%`;
  }
}

/** Fired when a machine powers on: stronger for every first-try answer at that machine. */
function fireEmp(firstTryCount) {
  const { ms, turns } = empStrength(firstTryCount);
  if (realtimeDrones()) {
    fleet.stunUntil = Date.now() + ms;
    fleet.stunMax = ms;
  } else {
    fleet.stunTurns = turns;
    fleet.stunMax = turns;
  }
  syncEmp();
  drawDrones();
  fx?.burst("mega", worldView.querySelector(".world-screen"), 0.7);
  play("combo");
}

function soundAlarm() {
  if (fleet.alarm) return;
  fleet.alarm = true;
  worldView.classList.add("is-alarm");
  play("alarm");
  scheduleDrones();
}
const machineTitles = [
  [["Power calibrator", "Calibrador de potencia"], ["Cube fabricator", "Fabricador de cubos"], ["Backup generator", "Generador de reserva"]],
  [["Parts sorter", "Clasificador de piezas"], ["Conveyor controller", "Control de la cinta"], ["Expression press", "Prensa de expresiones"]],
  [["Supply packer", "Empacadora de suministros"], ["Signal synchronizer", "Sincronizador de señales"], ["Gear press", "Prensa de engranajes"]],
  [["Core regulator", "Regulador del núcleo"], ["Reactor controls", "Controles del reactor"], ["Final release", "Palanca final"]],
];

function stopAutoWalk() {
  if (autoWalkTimer) {
    clearTimeout(autoWalkTimer);
    autoWalkTimer = 0;
  }
}

function machineProblems(index) {
  const problems = currentProblems();
  const start = Math.ceil(index * problems.length / course.total);
  const end = Math.ceil((index + 1) * problems.length / course.total);
  return problems.slice(start, end);
}

function openMachine() {
  stopAutoWalk();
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
  els.stem.focus({ preventScroll: window.matchMedia("(min-width: 1020px)").matches });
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
  const firstTries = machineProblems(index).filter(({ id }) => state.records[id]?.first).length;
  fleet.hull = Math.min(3, fleet.hull + 1);
  fireEmp(firstTries);
  if (!course.cells.size) {
    soundAlarm();
    course.event = "alarm";
    showToast(state.lang === "es" ? "🚨 ¡ALARMA! ¡Corre a la salida!" : "🚨 ALARM! Race to the exit!");
  } else if (course.event === "cell") {
    course.event = "emp";
  }
  if (course.cells.size && fleet.drones.length) showToast(state.lang === "es" ? "⚡ ¡EMP! Drones congelados" : "⚡ EMP! Drones frozen");
  else if (course.cells.size) showToast(state.lang === "es" ? "⚡ ¡Máquina encendida!" : "⚡ Machine online!");
  paintCourse();
  play("complete");
  worldRenderer?.emote(state.calm);
  scheduleDrones();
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

function updateWorldGridDOM() {
  if (!course) return;
  const [x, y] = course.position;
  const target = nextMachine(course);
  for (const tile of worldGrid.children) {
    const { col, row, kind } = tile.dataset;
    const key = `${col},${row}`;
    const bot = Number(col) === x && Number(row) === y;
    const cell = course.cells.has(key);
    const hasScrap = Boolean(course.scraps?.has(key));
    const hasBoost = Boolean(course.boosts?.has(key));
    const symbols = { T: course.cells.size ? "×" : "▣", "=": wireIsLive(course) ? "⚡" : "✓", "#": "▪", C: "✓" };
    const isTarget = key === target;
    const drone = fleet.drones.find((d) => d.offline <= 0 && d.pos[0] === Number(col) && d.pos[1] === Number(row));
    tile.classList.toggle("has-drone", Boolean(drone));
    tile.classList.toggle("is-frozen", Boolean(drone) && dronesStunned());
    tile.textContent = drone && !bot
      ? dronesStunned() ? "❄" : "✹"
      : bot
      ? "◆"
      : cell
        ? isTarget
          ? "⬢"
          : "◌"
        : hasScrap
          ? "⚙"
          : hasBoost
            ? "»"
            : symbols[kind] ?? "";
    tile.classList.toggle("safe-wire", kind === "=" && !wireIsLive(course));
    tile.classList.toggle("has-bot", bot);
    tile.classList.toggle("has-cell", isTarget);
    tile.classList.toggle("is-hint", routeHintTiles.has(key));
    tile.classList.toggle("has-scrap", hasScrap);
    tile.classList.toggle("has-boost", hasBoost && !bot);
    tile.classList.toggle("is-ready", kind === "T" && !course.cells.size);
  }
}

function paintCourse() {
  if (!course) return;
  const copy = worldCopy[state.lang];
  const es = state.lang === "es";
  const [x, y] = course.position;
  const collected = course.total - course.cells.size;
  const sectorScrapsCollected = state.scraps.filter((k) => k.startsWith(`${state.station}:`)).length;
  $("#world-title").textContent = t(STATIONS[state.station].name);
  $("#world-sector").textContent = `Sector ${state.station + 1} / ${STATIONS.length}`;
  $("#world-cells").textContent = `${collected} / ${course.total} ${es ? "máquinas" : "machines"}`;
  const scrapEl = $("#world-scraps");
  if (scrapEl) {
    scrapEl.textContent = `🧲 ${sectorScrapsCollected} / 2 ${es ? "pernos" : "scraps"}`;
  }
  const nearby = Object.entries(DIRECTIONS).map(([name, [dx, dy]], index) => {
    const nKey = `${x + dx},${y + dy}`;
    const tile = course.tiles[y + dy]?.[x + dx];
    const symbol = course.cells.has(nKey) ? "C" : tile === "C" || tile === "S" ? "." : tile || "#";
    let description = symbol === "=" && !wireIsLive(course) ? (es ? "cable seguro" : "safe wire") : copy.tile[symbol];
    if (course.scraps?.has(nKey)) description += es ? " (perno oculto)" : " (scrap bolt)";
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
  const pickupMsg = course.pickup === "scrap" ? copy.scrap : course.pickup === "boost" ? copy.boost : "";
  const message = pickupMsg
    || (!course.cells.size && !atExit && ["", "cell", "move"].includes(course.event)
      ? copy.ready
      : (fleet.drones.length ? null : copy[`${course.event}Calm`]) ?? copy[course.event] ?? (course.event ? "" : copy[`intro${course.sector}`] ?? copy.intro));
  $("#world-status").textContent = [message, coordinate(x, y)].filter(Boolean).join(" · ");

  updateWorldGridDOM();
  syncObjectives();
  syncHull();
  syncGoal();
  if (worldRenderer && state.camMode !== "grid") {
    worldRenderer.render(state.calm);
  }
}

function applyCameraMode(mode) {
  state.camMode = mode;
  for (const btn of camButtons) {
    btn.setAttribute("aria-pressed", String(btn.dataset.cam === mode));
  }
  if (!course) return;
  if (mode === "grid" || !worldRenderer) {
    worldCanvas.hidden = true;
    worldGrid.hidden = false;
    updateWorldGridDOM();
  } else {
    worldGrid.hidden = true;
    worldCanvas.hidden = false;
    worldRenderer.setCameraView(mode);
  }
}

async function enterCourse(index) {
  stopAutoWalk();
  stopDrones();
  if (index >= STATIONS.length) {
    finishRun();
    return;
  }

  state.station = index;
  state.docked = null;
  state.started = true;
  state.bonusMode = false;
  els.boot.hidden = true;
  els.play.hidden = true;
  els.finale.hidden = true;
  worldView.hidden = false;
  worldView.classList.remove("is-operating");
  els.play.classList.remove("machine-console");
  worldCanvas.hidden = true;
  worldGrid.hidden = false;
  bgScene?.setStation(index);

  clearRouteHint();
  const currentCourse = createCourse(index, state.scraps);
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
      square.addEventListener("click", () => autoDriveTo(col, row));
      worldGrid.append(square);
    }
  }
  worldView.classList.remove("is-alarm", "is-emp");
  startDrones(index);
  if (fleet.alarm) worldView.classList.add("is-alarm");
  paintCourse();
  snapshot();
  $("#world-title").focus();
  window.scrollTo(0, 0);

  worldRenderer?.dispose();
  worldRenderer = null;
  try {
    const { createWorld } = await import("./gearworks-world.mjs");
    if (course !== currentCourse) return;
    worldRenderer = createWorld(worldCanvas, course, index);
    worldRenderer.setCosmetics(state.cosmetics);
    drawDrones();
    for (const [machine, key] of course.machines.entries()) {
      const progress = machineProblems(machine).filter(({ id }) => state.records[id]?.solved).length;
      worldRenderer.chargeMachine(key, progress);
    }
    if (state.camMode === "grid") {
      worldGrid.hidden = false;
      worldCanvas.hidden = true;
    } else {
      worldRenderer.setCameraView(state.camMode);
      worldGrid.hidden = true;
      worldCanvas.hidden = false;
    }
    paintCourse();
  } catch {
    // The same map and controls remain playable without WebGL.
  }
}

function handlePickupRewards() {
  if (!course) return;
  if (course.pickup === "scrap") {
    const [x, y] = course.position;
    const scrapId = `${state.station}:${x},${y}`;
    if (!state.scraps.includes(scrapId)) {
      state.scraps.push(scrapId);
      storage.write();
    }
    play("bolt");
    showToast(state.lang === "es" ? "⚙ ¡+1 Perno oculto encontrado!" : "⚙ +1 Scrap Bolt found!");
    snapshot();
  } else if (course.pickup === "boost") {
    play("boost");
    worldRenderer?.emote(state.calm);
  }
}

function steer(direction, fromAuto = false) {
  if (!course || activeMachine) return;
  if (!fromAuto) stopAutoWalk();
  moveBot(course, direction);
  // Walking the hinted route eats its dots; stepping off it clears the hint.
  if (routeHintTiles.size) {
    const here = course.position.join(",");
    if (routeHintTiles.has(here)) {
      routeHintTiles.delete(here);
      worldRenderer?.setHint?.([...routeHintTiles].map((k) => k.split(",").map(Number)));
      if (!routeHintTiles.size) clearRouteHint();
    } else if (course.event !== "blocked" && course.event !== "locked") {
      clearRouteHint();
    }
  }
  handlePickupRewards();
  if (course.event !== "machine" && course.event !== "dock" && checkDroneContact()) return;
  if (course.event !== "machine" && course.event !== "dock" && !["blocked", "locked"].includes(course.event)) {
    droneTurn();
    if (course?.event === "drone") return;
  }
  if (course.event === "machine") {
    stopAutoWalk();
    paintCourse();
    openMachine();
    return;
  }
  if (course.event === "shock") {
    stopAutoWalk();
    play("bad");
  } else if (course.event === "move" && !course.pickup) {
    play("step");
  }
  if (course.event !== "dock") {
    paintCourse();
    return;
  }
  stopAutoWalk();
  paintCourse();
  if (battle) {
    battle.open(state.station, dockStation);
    return;
  }
  dockStation();
}

/** Leaves the floor after the exit (and its guardian) is cleared. */
function dockStation() {
  if (!course) return;
  stopDrones();
  worldView.classList.remove("is-alarm", "is-emp");
  course = null;
  state.docked = state.station;
  storage.write();
  worldRenderer?.dispose();
  worldRenderer = null;
  worldView.hidden = true;
  finishStation();
}

const AUTO_STEP_MS = 105;

/**
 * Would the autopilot meet a live drone? Real time predicts the whole remaining route; turn-based
 * play checks the next tile. Frozen drones are fair game while the EMP lasts.
 */
function stepIsRisky(steps) {
  if (!course) return false;
  if (!realtimeDrones()) {
    if (dronesStunned()) return false;
    const [dx, dy] = DIRECTIONS[steps[0]];
    return dangerAhead(fleet.drones, course.position[0] + dx, course.position[1] + dy);
  }
  // Look 6 tiles ahead: long enough to clear any corridor, short enough that a window opens.
  const ahead = steps.slice(0, 6);
  if (dronesStunned() && fleet.stunUntil - Date.now() > ahead.length * AUTO_STEP_MS + 300) return false;
  const pace = PACE[course.sector] * (fleet.alarm ? ALARM_PACE : 1);
  const firstTick = Math.max(0, fleet.nextTickAt - performance.now());
  return !pathIsClear(fleet.drones, course.position, ahead, AUTO_STEP_MS, pace, firstTick);
}

function autoDriveTo(targetCol, targetRow) {
  if (!course || activeMachine) return;
  stopAutoWalk();
  const [curX, curY] = course.position;
  if (curX === targetCol && curY === targetRow) {
    triggerEmote();
    return;
  }
  const steps = findPath(course, targetCol, targetRow);
  if (!steps.length) {
    // Try direct 1-tile nudge so walls/locked gates still report their status message clearly.
    const dx = targetCol - curX;
    const dy = targetRow - curY;
    if (Math.abs(dx) + Math.abs(dy) === 1) {
      const dir = Object.entries(DIRECTIONS).find(([, [ox, oy]]) => ox === dx && oy === dy)?.[0];
      if (dir) steer(dir);
    }
    return;
  }
  if (state.calm) {
    for (const [i, dir] of steps.entries()) {
      if (!course || activeMachine) break;
      if (stepIsRisky(steps.slice(i))) {
        course.event = "autopilot";
        paintCourse();
        break;
      }
      steer(dir, true);
      if (course?.event === "drone") break;
    }
    return;
  }
  let waits = 0;
  let lastDir = null;
  const opposite = { north: "south", south: "north", east: "west", west: "east" };
  const runNextStep = () => {
    if (!course || activeMachine || !steps.length) return;
    // Real time: hold position until the drone passes (up to ~5 s), so a tap never drives into one.
    if (stepIsRisky(steps)) {
      // Waiting on a tile a drone is about to enter is a trap: back off the way we came, then retry.
      const here = course.position;
      if (lastDir && !dronesStunned() && dangerAhead(fleet.drones, here[0], here[1])) {
        const back = opposite[lastDir];
        const [bx, by] = DIRECTIONS[back];
        if (!dangerAhead(fleet.drones, here[0] + bx, here[1] + by)) {
          steer(back, true);
          steps.unshift(lastDir);
          lastDir = null;
          if (course && !activeMachine && course.event !== "drone") autoWalkTimer = window.setTimeout(runNextStep, 120);
          return;
        }
      }
      waits += 1;
      // No safe window after ~2 s: drive on and let the shields take the hit.
      if (waits <= 16) {
        autoWalkTimer = window.setTimeout(runNextStep, 120);
        return;
      }
    }
    waits = 0;
    const dir = steps.shift();
    lastDir = dir;
    steer(dir, true);
    if (course && !activeMachine && steps.length && course.event !== "drone") {
      autoWalkTimer = window.setTimeout(runNextStep, AUTO_STEP_MS);
    }
  };
  runNextStep();
}

function triggerEmote() {
  if (!course) return;
  course.event = "emote";
  course.pickup = "";
  worldRenderer?.emote(state.calm);
  play("chirp");
  paintCourse();
}

for (const button of moveButtons) button.addEventListener("click", () => steer(button.dataset.move));
for (const button of camButtons) {
  button.addEventListener("click", () => {
    applyCameraMode(button.dataset.cam);
    play("click");
  });
}
$("#emote-btn")?.addEventListener("click", () => triggerEmote());

worldCanvas.addEventListener("pointermove", (event) => {
  if (!worldRenderer || !course || activeMachine) return;
  const hit = worldRenderer.pickTile(event.clientX, event.clientY);
  if (hit) worldRenderer.highlightTile(hit[0], hit[1]);
  else worldRenderer.highlightTile(null, null);
});

worldCanvas.addEventListener("pointerleave", () => {
  worldRenderer?.highlightTile(null, null);
});

worldCanvas.addEventListener("click", (event) => {
  if (!worldRenderer || !course || activeMachine) return;
  const hit = worldRenderer.pickTile(event.clientX, event.clientY);
  if (hit) autoDriveTo(hit[0], hit[1]);
});

let lastKeyStep = 0;
const movementKeys = {
  ArrowUp: "north", w: "north",
  ArrowDown: "south", s: "south",
  ArrowLeft: "west", a: "west",
  ArrowRight: "east", d: "east",
};
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !els.garageModal.hidden) {
    event.preventDefault();
    closeGarage();
    return;
  }
  if (!els.garageModal.hidden || crates?.isOpen() || battle?.isOpen()) return;
  if (!course || activeMachine || worldView.hidden || !els.banner.hidden || event.altKey || event.metaKey || event.ctrlKey) return;
  // Arrows and WASD drive the bot from anywhere on the floor screen, except while typing in a field.
  const focus = document.activeElement;
  if (focus?.closest?.("input, select, textarea, [contenteditable='true']")) return;
  if (event.key === "e" || event.key === "E") {
    event.preventDefault();
    triggerEmote();
    return;
  }
  if ((event.key === " " || event.key === ".") && !realtimeDrones() && !focus?.closest?.("button, a, summary")) {
    event.preventDefault();
    course.event = "wait";
    droneTurn();
    if (course?.event === "wait") paintCourse();
    return;
  }
  const direction = movementKeys[event.key] ?? movementKeys[event.key.toLowerCase()];
  if (!direction) return;
  event.preventDefault();
  // A held key repeats at a steady, controllable pace instead of the OS repeat rate.
  const now = performance.now();
  if (event.repeat && now - lastKeyStep < 130) return;
  lastKeyStep = now;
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
    applySavedState(save);
  }
  state.started = true;
  state.repair = null;
  state.bonusMode = false;
  const index = STATIONS[state.station] ? state.station : 0;
  const solved = stationProblems(STATIONS[index].id).every(({ id }) => state.records[id]?.solved);
  enterCourse(state.docked === index && solved ? index + 1 : index);
}

/* ------------------------------------------------------------------- wiring -- */

$("#start-btn").addEventListener("click", () => start());
$("#garage-btn").addEventListener("click", (e) => openGarage(e.currentTarget));
$("#boot-garage-btn")?.addEventListener("click", (e) => openGarage(e.currentTarget));
els.garageClose.addEventListener("click", () => closeGarage());
els.garageModal.addEventListener("click", (e) => {
  if (e.target === els.garageModal) closeGarage();
});

$("#spark-btn").addEventListener("click", () => openBonusSparks());
els.sparkExit.addEventListener("click", () => exitBonusSparks());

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
  if (!state.bonusMode) {
    state.records = recordHint(state.records, problem.id);
    storage.write();
  }
  const text = state.hintLevel === 1 ? t(problem.hint) : t(problem.hint2 || problem.hint);
  feedback("tip", text);
  setCoach(
    "idle",
    state.lang === "es"
      ? "¡Buena idea pedir pista! Las pistas son gratis y te guían sin quitarte progreso."
      : "Smart move using a hint! Hints are free and narrow the path without losing progress.",
  );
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
  holoBench?.refresh();
  if (!els.garageModal.hidden) renderGarageModal();
  crates?.refresh();
  syncHeat();
  syncRank(totalBoltsEarned(state.records, extraStats()));
  updateBoss();
  if (state.bonusMode) {
    renderSparkTopics();
    renderProblem();
    return;
  }
  if (course) {
    paintCourse();
    if (activeMachine && !state.correct) renderProblem();
    else if (activeMachine) labelMachine();
    return;
  }
  if (!els.finale.hidden) {
    finishRun();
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
  bgScene?.setCalm(state.calm);
  if (course) {
    // Switching modes drops any running EMP so the two clocks (time vs turns) never mix.
    fleet.stunUntil = 0;
    fleet.stunTurns = 0;
    syncEmp();
    drawDrones();
    scheduleDrones();
    paintCourse();
  }
});

document.addEventListener("keydown", (event) => {
  if (els.play.hidden || !els.garageModal.hidden || crates?.isOpen() || event.metaKey || event.ctrlKey || event.altKey) return;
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
  if (state.docked !== null || Object.keys(state.records).length || state.scraps.length || state.sparkBolts > 0) {
    storage.write();
  }
});

/* -------------------------------------------------------------------- startup -- */

const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
if (prefersReduced) {
  state.calm = true;
  document.body.classList.add("calm");
  $("#calm-btn").setAttribute("aria-pressed", "true");
}

holoBench = createHoloBench($("#holo-bench"), {
  getLang: () => state.lang,
  isUnsolved: (id) => !state.records[id]?.solved,
  onTinker: () => {
    if (!state.tinkered) {
      state.tinkered = true;
      storage.write();
      checkNewBadges(false);
    }
    play("click");
  },
  onPreview: (tab, values, raw) => {
    const guide = state.guides[tab];
    if (guide) {
      for (const [k, v] of Object.entries(values)) {
        if (v !== undefined) guide.set(k, v);
      }
    }
    if (tab === "core" && raw) {
      bgScene?.setTower(Math.min(6, raw.exp));
      if (activeMachine) worldRenderer?.previewPower(raw.base, raw.exp);
    } else if (tab === "gears" && values.meet !== undefined) {
      bgScene?.setGears({ meet: values.meet });
    }
  },
});

async function mountAmbientScene() {
  const stageCanvas = $("#stage");
  if (!stageCanvas) return;
  try {
    const { createScene } = await import("./gearworks-scene.mjs");
    bgScene = createScene(stageCanvas, { calm: state.calm });
    if (bgScene) {
      document.body.classList.remove("no-scene");
      bgScene.setStation(state.station);
      bgScene.setEnergy(summarize(state.records).energy);
    }
  } catch {
    /* SVG stage-fallback stays visible */
  }
}

staticCopy();
boot();
if ("requestIdleCallback" in window) {
  window.requestIdleCallback(() => void mountAmbientScene());
} else {
  window.setTimeout(() => void mountAmbientScene(), 120);
}
