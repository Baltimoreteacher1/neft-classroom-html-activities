// Rate Works — screens, controls, saving. All decisions come from logic.js;
// this file only shows them. Every control is a real button, input or select,
// so the whole game runs from the keyboard and a screen reader, with or
// without the 3D island.

import { LEVELS, MACHINES, MACHINE_BY_ID, PARTS, STORY, VOCAB, CELLS_PER_CHALLENGE } from "./content.js";
import {
  SAVE_KEY,
  applyResult,
  fmt,
  gradeContract,
  gradeCrane,
  gradeOrder,
  gradeWire,
  hintsFor,
  makeChallenge,
  needsFreshOrder,
  newGame,
  totalStars,
  validateSave,
} from "./logic.js";
import { graphSVG, tableHTML } from "./mathvis.js";
import * as audio from "./audio.js";

/* ------------------------------------------------------------ storage -- */
// Progress stays on this device only. Nothing is sent anywhere.
const storage = {
  _memory: {},
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      this._memory[key] = value;
    }
  },
  get(key, def = null) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : def;
    } catch {
      return this._memory[key] ?? def;
    }
  },
};
const SETTINGS_KEY = "ewl_u9_rate_works_settings_v1";

/* -------------------------------------------------------------- setup -- */
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const els = {
  screen: $("#screen"),
  feedback: $("#feedback"),
  ines: $("#ines-line"),
  level: $("#lvl-name"),
  cells: $("#cells"),
  stars: $("#stars"),
  world: $("#world"),
  flat: $("#flat"),
  settings: $("#settings"),
  stage: $("#stage"),
};

const prefersReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const settings = Object.assign(
  { sfx: false, music: false, voice: false, reduced: prefersReduced, flat: false, big: false },
  storage.get(SETTINGS_KEY, {}),
);

function randomSeed() {
  try {
    return crypto.getRandomValues(new Uint32Array(1))[0];
  } catch {
    return (Date.now() * 2654435761) >>> 0;
  }
}

let state = validateSave(storage.get(SAVE_KEY)) || null;
let view = "title"; // title | intro | level-intro | play | level-done | finale
let world = null; // 3D world, or the flat diagram, same API
let busy = false;
let placement = {}; // level 1: socket id -> cable id
let heldCable = null;
let lastResult = null; // the last graded attempt, for the feedback panel
let wordFound = null; // level 0: the island line after a correct find

const save = () => state && storage.set(SAVE_KEY, state);
const challenge = () => makeChallenge(state.level, state.index, state.seed, state.regen, state.misses);

/* ------------------------------------------------------ flat diagram -- */
// The 2D fallback: the same machine parts, drawn flat. Used when WebGL is
// missing or the student picks the flat view. Same API as the 3D world.
function flatDiagram(host) {
  host.hidden = false;
  const partSvg = {
    lever: '<g data-part="lever"><rect x="40" y="70" width="12" height="80" rx="4"/><circle cx="46" cy="66" r="11"/></g>',
    gear: '<g data-part="gear"><circle cx="180" cy="115" r="26"/><circle class="hole" cx="180" cy="115" r="8"/></g>',
    hopper: '<g data-part="hopper"><path d="M268 80 L322 80 L306 128 L284 128 Z"/></g>',
    table:
      '<g data-part="table"><rect x="62" y="150" width="62" height="50" rx="3"/><line x1="70" y1="164" x2="116" y2="164"/><line x1="70" y1="176" x2="116" y2="176"/><line x1="70" y1="188" x2="116" y2="188"/></g>',
    plotter:
      '<g data-part="plotter"><rect x="146" y="22" width="68" height="46" rx="4"/><circle class="dot" cx="162" cy="56" r="3"/><circle class="dot" cx="178" cy="46" r="3"/><circle class="dot" cx="194" cy="36" r="3"/></g>',
    console: '<g data-part="console"><rect x="236" y="150" width="60" height="44" rx="4"/></g>',
  };
  const labels = {
    lever: [46, 44, "Crank lever"],
    gear: [180, 160, "Gear"],
    hopper: [295, 70, "Output hopper"],
    table: [93, 214, "Logbook"],
    plotter: [180, 14, "Plotter screen"],
    console: [266, 210, "Console"],
  };
  let machine = "lantern";
  let restored = new Set();
  let lit = null;
  function draw() {
    const m = MACHINE_BY_ID[machine] || MACHINES[0];
    host.innerHTML = `<figure class="rw-flat-fig">
<svg viewBox="0 0 360 230" class="rw-flat-svg${restored.has(machine) ? " restored" : ""}" aria-hidden="true">
<rect class="base" x="60" y="128" width="240" height="22" rx="6"/>
<rect class="body" x="120" y="74" width="120" height="58" rx="18"/>
<circle class="lamp" cx="180" cy="90" r="0"/>
${Object.values(partSvg).join("")}
${Object.entries(labels)
  .map(([id, [x, y, t]]) => `<text class="lbl" data-for="${id}" x="${x}" y="${y}" text-anchor="middle">${t}</text>`)
  .join("")}
</svg>
<figcaption>${esc(m.name)}${restored.has(machine) ? " · running" : ""}</figcaption></figure>
<p class="rw-lamps" aria-hidden="true">${MACHINES.map((x) => `<span class="${restored.has(x.id) ? "on" : ""}" title="${esc(x.name)}"></span>`).join("")}</p>`;
    if (lit) host.querySelectorAll(`[data-part="${lit}"], [data-for="${lit}"]`).forEach((n) => n.classList.add("on"));
  }
  const pulse = (cls, ms) =>
    new Promise((r) => {
      const svg = host.querySelector("svg");
      if (!svg || settings.reduced) return r();
      svg.classList.add(cls);
      setTimeout(() => {
        svg.classList.remove(cls);
        r();
      }, ms);
    });
  draw();
  return {
    focus(id) {
      machine = id || "lantern";
      draw();
      return Promise.resolve();
    },
    highlightPart(id, part) {
      machine = id || machine;
      lit = part;
      draw();
    },
    crank: () => pulse("crank", 450),
    emit: () => Promise.resolve(),
    jam: () => pulse("jam", 500),
    restore(id) {
      restored.add(id);
      draw();
      return pulse("glow", 600);
    },
    setRestored(ids) {
      restored = new Set(ids);
      draw();
    },
    sail: () => Promise.resolve(),
    clearCrates() {},
    setReduced() {},
    dispose() {
      host.innerHTML = "";
      host.hidden = true;
    },
  };
}

/* ------------------------------------------------------------- world -- */
// Cheap check before downloading the 3D library, so devices without WebGL
// never wait on it.
function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
}

let worldToken = 0;
async function startWorld() {
  const token = ++worldToken;
  if (world) world.dispose();
  world = null;
  els.world.hidden = true;
  els.flat.hidden = true;
  // The flat diagram shows at once, so the stage is never empty while the
  // 3D library downloads on a slow connection.
  world = flatDiagram(els.flat);
  els.stage.dataset.mode = "flat";
  syncWorld();
  if (settings.flat || !hasWebGL()) return;
  try {
    const mod = await import("./world3d.js");
    if (token !== worldToken || settings.flat) return;
    if (!mod.webglAvailable()) throw new Error("no webgl");
    els.world.hidden = false;
    const w3 = mod.createWorld(els.world, { reducedMotion: settings.reduced, onPick });
    world.dispose();
    world = w3;
    els.stage.dataset.mode = "3d";
    syncWorld();
  } catch (e) {
    if (token !== worldToken) return;
    console.info("Rate Works: using the flat view.", e?.message || e);
    els.world.hidden = true;
  }
}

function restoredIds() {
  return state?.restored || [];
}

function syncWorld() {
  if (!world || !state) return;
  world.setRestored(restoredIds());
  if (view !== "play") {
    world.highlightPart?.(null, null);
    world.focus(null);
    return;
  }
  const ch = challenge();
  const mid = ch.machine || (ch.machines ? ch.machines[0] : ch.type === "word" ? "lantern" : null);
  world.focus(mid);
  world.highlightPart?.(mid, ch.type === "word" && wordFound ? ch.answer : null);
}

function onPick(machine, part) {
  if (view !== "play" || busy) return;
  const ch = challenge();
  if (ch.type === "word" && !wordFound && PARTS.some((p) => p.id === part)) choosePart(part);
}

/* ----------------------------------------------------------- top bar -- */
function renderTop() {
  if (!state || view === "title") {
    els.level.textContent = "Unit 9 · Relationships Between Two Variables";
    els.cells.innerHTML = "";
    els.cells.removeAttribute("aria-label");
    els.stars.textContent = "";
    return;
  }
  const lv = LEVELS[state.level];
  els.level.textContent = `${lv.lesson} · ${lv.title}`;
  const showCells = view === "play" && state.level > 0;
  els.cells.hidden = !showCells;
  if (showCells) {
    els.cells.setAttribute("aria-label", `Power cells: ${state.cells} of ${CELLS_PER_CHALLENGE}`);
    els.cells.innerHTML = Array.from(
      { length: CELLS_PER_CHALLENGE },
      (_, i) => `<span class="cell${i < state.cells ? " full" : ""}"></span>`,
    ).join("");
  }
  els.stars.textContent = `★ ${totalStars(state)}`;
  els.stars.setAttribute("aria-label", `${totalStars(state)} stars earned`);
}

function setInes(text) {
  els.ines.textContent = text;
  audio.say(text);
}

function say(msg, tone = "info") {
  els.feedback.className = `rw-feedback ${tone}`;
  els.feedback.innerHTML = msg;
}

/* ----------------------------------------------------------- screens -- */
function go(next) {
  view = next;
  lastResult = null;
  placement = {};
  heldCable = null;
  wordFound = null;
  say("");
  render();
  syncWorld();
  const h = els.screen.querySelector("h2");
  if (h) h.focus({ preventScroll: false });
}

function render() {
  renderTop();
  const r = { title: renderTitle, intro: renderIntro, "level-intro": renderLevelIntro, play: renderPlay, "level-done": renderLevelDone, finale: renderFinale }[view];
  r();
}

function renderTitle() {
  setInes("Welcome to Rate Works. Every machine on this island turns one quantity into another at a steady rate.");
  const has = !!state;
  els.screen.innerHTML = `
<h2 tabindex="-1">Restart the island</h2>
<p>${esc(STORY.intro)}</p>
<div class="rw-actions">
  ${has ? '<button class="rw-btn primary" data-act="continue">Continue</button>' : ""}
  <button class="rw-btn ${has ? "" : "primary"}" data-act="new">${has ? "New island numbers" : "Start"}</button>
</div>
${
  has
    ? `<h3>Island map</h3><ol class="rw-map">${LEVELS.map((lv) => {
        const open = lv.n <= state.unlocked;
        const st = (state.stars[lv.n] || []).filter(Boolean);
        const earned = st.reduce((a, b) => a + b, 0);
        return `<li><button class="rw-btn map" data-level="${lv.n}" ${open ? "" : "disabled"} aria-label="${esc(
          `${lv.title}, ${lv.lesson}. ${open ? `${earned} of ${lv.count * 3} stars` : "Locked"}`,
        )}"><span>${esc(lv.title)}</span><small>${esc(lv.lesson)}</small><b aria-hidden="true">${open ? `★ ${earned}/${lv.count * 3}` : "Locked"}</b></button></li>`;
      }).join("")}</ol>`
    : ""
}
<p class="rw-note">No timer. Take your time. Progress is saved on this device.</p>`;
  els.screen.querySelector('[data-act="continue"]')?.addEventListener("click", () => go(state.done ? "finale" : "level-intro"));
  els.screen.querySelector('[data-act="new"]').addEventListener("click", () => {
    if (state) {
      state = { ...state, seed: randomSeed(), regen: 0, index: 0, misses: 0, hintTier: 0, cells: CELLS_PER_CHALLENGE, extraRows: [] };
      save();
      go("level-intro");
    } else {
      state = { ...newGame(randomSeed()), restored: [] };
      save();
      go("intro");
    }
  });
  els.screen.querySelectorAll("[data-level]").forEach((b) =>
    b.addEventListener("click", () => {
      const n = +b.dataset.level;
      state = { ...state, level: n, index: 0, regen: 0, misses: 0, hintTier: 0, cells: CELLS_PER_CHALLENGE, extraRows: [], done: false };
      save();
      go("level-intro");
    }),
  );
}

function renderIntro() {
  setInes("I'm Inés, the island's engineer. The storm stopped every machine. Will you be my apprentice?");
  els.screen.innerHTML = `
<h2 tabindex="-1">The storm</h2>
<p>${esc(STORY.intro)}</p>
<p>You will learn the machine words, wire the machines, fill orders, program the crane, and decide which contracts the island can take.</p>
<div class="rw-actions"><button class="rw-btn primary" data-act="go">I'm in</button></div>`;
  els.screen.querySelector('[data-act="go"]').addEventListener("click", () => go("level-intro"));
}

function renderLevelIntro() {
  const lv = LEVELS[state.level];
  setInes(lv.ines);
  els.screen.innerHTML = `
<h2 tabindex="-1">${esc(lv.title)}</h2>
<p class="rw-kicker">${esc(lv.lesson)}</p>
<p>${esc(lv.goal)}</p>
${state.level > 0 ? `<p class="rw-note">You have ${CELLS_PER_CHALLENGE} power cells for each job. A wrong run uses one. If they run out, the generator restarts the job with new numbers.</p>` : '<p class="rw-note">The Word Bench costs no power. Try as many parts as you need.</p>'}
<div class="rw-actions"><button class="rw-btn primary" data-act="go">Start</button><button class="rw-btn" data-act="map">Island map</button></div>`;
  els.screen.querySelector('[data-act="go"]').addEventListener("click", () => go("play"));
  els.screen.querySelector('[data-act="map"]').addEventListener("click", () => go("title"));
}

function renderLevelDone() {
  const prev = LEVELS[state.level - 1];
  const st = state.stars[prev.n].filter(Boolean);
  setInes(`${prev.title} is done. Nice work, apprentice.`);
  els.screen.innerHTML = `
<h2 tabindex="-1">${esc(prev.title)}: done</h2>
<p class="rw-big" aria-label="${st.reduce((a, b) => a + b, 0)} of ${prev.count * 3} stars">${st.map((n) => "★".repeat(n) + "☆".repeat(3 - n)).join(" · ")}</p>
<p>Next: <strong>${esc(LEVELS[state.level].title)}</strong> (${esc(LEVELS[state.level].lesson)}).</p>
<div class="rw-actions"><button class="rw-btn primary" data-act="go">Keep going</button><button class="rw-btn" data-act="map">Island map</button></div>`;
  els.screen.querySelector('[data-act="go"]').addEventListener("click", () => go("level-intro"));
  els.screen.querySelector('[data-act="map"]').addEventListener("click", () => go("title"));
}

function renderFinale() {
  setInes(STORY.finale);
  const opts = MACHINES.map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join("");
  els.screen.innerHTML = `
<h2 tabindex="-1">Rate Works is running</h2>
<p>${esc(STORY.finale)}</p>
<p class="rw-big" aria-label="${totalStars(state)} stars in all">★ ${totalStars(state)}</p>
<h3>Explain it like an engineer</h3>
<p>Pick a machine and finish the sentences. This stays on your screen only.</p>
<label class="rw-field"><span>Machine</span><select id="fin-m">${opts}</select></label>
<div id="fin-frames" class="rw-frames"></div>
<div class="rw-actions"><button class="rw-btn primary" data-act="map">Island map</button><button class="rw-btn" data-act="again">Play again with new numbers</button></div>`;
  const frames = () => {
    const m = MACHINE_BY_ID[$("#fin-m").value];
    $("#fin-frames").innerHTML = `
<label class="rw-field"><span>The independent variable is <em>___</em> because I choose it.</span><textarea rows="2" aria-label="The independent variable is"></textarea></label>
<label class="rw-field"><span>The ${esc(m.y.noun)} depend on <em>___</em>.</span><textarea rows="2" aria-label="The ${esc(m.y.noun)} depend on"></textarea></label>
<label class="rw-field"><span>The equation <em>${esc(m.y.letter)} = ___ × ${esc(m.x.letter)}</em> shows that for every one ${esc(m.x.one)}, the machine makes <em>___</em>.</span><textarea rows="2" aria-label="What the equation shows"></textarea></label>`;
  };
  $("#fin-m").addEventListener("change", frames);
  frames();
  els.screen.querySelector('[data-act="map"]').addEventListener("click", () => go("title"));
  els.screen.querySelector('[data-act="again"]').addEventListener("click", () => {
    state = { ...state, seed: randomSeed(), level: 1, index: 0, regen: 0, misses: 0, hintTier: 0, cells: CELLS_PER_CHALLENGE, extraRows: [], done: false };
    save();
    go("level-intro");
  });
}

/* -------------------------------------------------------------- play -- */
function hintBlock(ch) {
  const hints = hintsFor(ch, state.seed);
  const shown = hints.slice(0, state.hintTier);
  const more = state.hintTier < hints.length;
  return `<div class="rw-hints">
${shown.length ? `<ol class="rw-hint-list" aria-label="Hints">${shown.map((h) => `<li>${esc(h)}</li>`).join("")}</ol>` : ""}
${more ? `<button class="rw-btn ghost" data-act="hint">${state.hintTier ? "Another hint" : "Hint"} (${state.hintTier + 1} of 3)</button>` : ""}
</div>`;
}

function bindHint(ch) {
  els.screen.querySelector('[data-act="hint"]')?.addEventListener("click", () => {
    state.hintTier = Math.min(3, state.hintTier + 1);
    save();
    renderPlay();
    els.screen.querySelector(".rw-hint-list li:last-child")?.setAttribute("tabindex", "-1");
    els.screen.querySelector(".rw-hint-list li:last-child")?.focus();
  });
}

function progressLine() {
  const lv = LEVELS[state.level];
  return `<p class="rw-kicker">Job ${state.index + 1} of ${lv.count}</p>`;
}

function renderPlay() {
  renderTop();
  const ch = challenge();
  const r = { word: playWord, wire: playWire, order: playOrder, crane: playCrane, contract: playContract }[ch.type];
  r(ch);
  bindHint(ch);
}

/* Level 0 — Word Bench */
function playWord(ch) {
  const v = VOCAB.find((x) => x.id === ch.vocab);
  if (!wordFound) setInes(v.find);
  els.screen.innerHTML = `
<h2 tabindex="-1">Word ${state.index + 1} of 6</h2>
<div class="rw-word"><p class="rw-term">${esc(v.term)}</p><p class="rw-term-es" lang="es">${esc(v.termEs)}</p>
<p>${esc(v.definition)}</p><p class="rw-es" lang="es">${esc(v.definitionEs)}</p></div>
<p><strong>${esc(v.find)}</strong></p>
<div class="rw-grid" role="group" aria-label="Machine parts">${PARTS.map(
    (p) => `<button class="rw-btn part" data-part="${p.id}" ${wordFound ? "disabled" : ""}>${esc(p.label)}</button>`,
  ).join("")}</div>
${wordFound ? `<p class="rw-found">${esc(wordFound)}</p><div class="rw-actions"><button class="rw-btn primary" data-act="next">Next word</button></div>` : hintBlock(ch)}`;
  els.screen.querySelectorAll("[data-part]").forEach((b) => b.addEventListener("click", () => choosePart(b.dataset.part)));
  els.screen.querySelector('[data-act="next"]')?.addEventListener("click", () => advance(lastResult));
}

const PART_INFO = {
  lever: "You pull it to choose how many turns the machine makes.",
  gear: "It sets how much comes out for each single turn.",
  hopper: "Whatever the machine makes comes out here.",
  table: "It lists matched pairs of numbers, one pair per row.",
  plotter: "It draws each pair of numbers as a point.",
  console: "The machine's rule is typed here, with an equals sign.",
};

function choosePart(part) {
  const ch = challenge();
  audio.sfx.tap();
  const ok = part === ch.answer;
  if (ok) {
    const v = VOCAB.find((x) => x.id === ch.vocab);
    wordFound = v.island;
    lastResult = { ok: true };
    audio.sfx.good();
    world.highlightPart?.("lantern", part);
    say(`<strong>Found it.</strong> ${esc(v.island)}`, "good");
    setInes(v.island);
    playWord(ch);
    els.screen.querySelector('[data-act="next"]')?.focus();
    return;
  }
  const label = PARTS.find((p) => p.id === part).label;
  const res = applyResult(state, { ok: false });
  state = res.state;
  save();
  world.highlightPart?.("lantern", part);
  say(`That's the <strong>${esc(label)}</strong>. ${esc(PART_INFO[part])} Does that match the meaning? Try another part.`, "warn");
  playWord(ch);
  bindHint(ch);
  els.screen.querySelector(`[data-part="${part}"]`)?.focus();
}

/* Level 1 — Wire It */
function playWire(ch) {
  setInes(LEVELS[1].ines);
  const placed = new Set(Object.values(placement));
  const cableBtn = (c) =>
    `<button class="rw-btn cable${heldCable === c.id ? " held" : ""}" data-cable="${c.id}" aria-pressed="${heldCable === c.id}" ${
      placed.has(c.id) ? "disabled" : ""
    }>${esc(c.label)}</button>`;
  const socketBtn = (s) => {
    const c = ch.cables.find((x) => x.id === placement[s.id]);
    return `<button class="rw-btn socket${c ? " filled" : ""}" data-socket="${s.id}" aria-label="${esc(s.label)}: ${
      c ? esc(c.label) + ". Press to unplug." : "empty"
    }"><span>${esc(s.label.split(" ").pop())}</span><b>${c ? esc(c.label) : "empty"}</b></button>`;
  };
  els.screen.innerHTML = `
<h2 tabindex="-1">Wire the machines</h2>${progressLine()}
<p>Pick a cable, then pick the socket it goes in. Each machine needs one cable in INPUT and one in OUTPUT.</p>
<div class="rw-cables" role="group" aria-label="Loose cables">${ch.cables.map(cableBtn).join("")}</div>
${ch.machines
  .map((mid) => {
    const m = MACHINE_BY_ID[mid];
    const v = lastResult?.machines?.[mid];
    return `<fieldset class="rw-machine${v && v !== "ok" ? " jammed" : ""}${v === "ok" ? " running" : ""}"><legend>${esc(m.name)}</legend>
<div class="rw-sockets">${ch.sockets.filter((s) => s.machine === mid).map(socketBtn).join("")}</div></fieldset>`;
  })
  .join("")}
<div class="rw-actions"><button class="rw-btn primary" data-act="run" ${Object.keys(placement).length < 4 ? "disabled" : ""}>Run both machines</button></div>
${hintBlock(ch)}`;
  els.screen.querySelectorAll("[data-cable]").forEach((b) =>
    b.addEventListener("click", () => {
      heldCable = heldCable === b.dataset.cable ? null : b.dataset.cable;
      audio.sfx.tap();
      playWire(ch);
      bindHint(ch);
      els.screen.querySelector(`[data-cable="${b.dataset.cable}"]`)?.focus();
      say(heldCable ? `Holding the cable "${esc(ch.cables.find((c) => c.id === heldCable).label)}". Now pick a socket.` : "");
    }),
  );
  els.screen.querySelectorAll("[data-socket]").forEach((b) =>
    b.addEventListener("click", () => {
      const sid = b.dataset.socket;
      if (heldCable) {
        placement[sid] = heldCable;
        heldCable = null;
        audio.sfx.place();
      } else if (placement[sid]) {
        delete placement[sid];
        audio.sfx.tap();
      } else {
        say("Pick a cable first, then the socket.");
        return;
      }
      lastResult = null;
      say("");
      playWire(ch);
      bindHint(ch);
      const nextCable = els.screen.querySelector("[data-cable]:not([disabled])");
      (nextCable || els.screen.querySelector('[data-act="run"]') || els.screen.querySelector(`[data-socket="${sid}"]`))?.focus();
    }),
  );
  els.screen.querySelector('[data-act="run"]').addEventListener("click", () => runWire(ch));
}

async function runWire(ch) {
  if (busy) return;
  const g = gradeWire(ch, placement);
  if (!g.complete) return say("Every socket needs a cable before you run.");
  busy = true;
  lastResult = g;
  for (const mid of ch.machines) {
    await world.focus(mid);
    if (g.machines[mid] === "ok") {
      audio.sfx.crank();
      await world.crank(mid, 3);
      audio.sfx.item();
      await world.emit(mid, 3);
    } else {
      audio.sfx.jam();
      await world.jam(mid);
    }
  }
  world.clearCrates();
  busy = false;
  if (g.ok) {
    state.restored = [...new Set([...restoredIds(), ...ch.machines])];
    for (const mid of ch.machines) await world.restore(mid);
    return finish(g, `<strong>Both machines are running.</strong> In each one, the quantity you choose drives the quantity that responds.`);
  }
  const lines = ch.machines
    .filter((mid) => g.machines[mid] !== "ok")
    .map((mid) => {
      const m = MACHINE_BY_ID[mid];
      return g.machines[mid] === "foreign"
        ? `The <strong>${esc(m.name)}</strong> jammed: one of its sockets holds a cable from the other machine.`
        : `The <strong>${esc(m.name)}</strong> jammed: it was told to choose its output and work out its input. Which quantity do you control?`;
    });
  miss(g, lines.join(" "));
}

/* Level 2 — Fill the Order */
function playOrder(ch) {
  const m = MACHINE_BY_ID[ch.machine];
  const rows = [...ch.rows, ...state.extraRows.filter((r) => !ch.rows.some((k) => k[0] === r[0])).map((r) => [r[0], r[1], "run"])];
  const fill = ch.mode === "fill";
  setInes(
    fill
      ? `The boat needs exactly ${fmt(ch.target)} ${m.y.short} from the ${m.name}. Set the input so the crate is exact.`
      : `A captain will run the ${m.name} for ${ch.n} ${m.x.short}. Label the crate before the machine runs.`,
  );
  els.screen.innerHTML = `
<h2 tabindex="-1">${fill ? "Fill the order" : "Label the crate"}</h2>${progressLine()}
<p><strong>${esc(m.name)}</strong>. The logbook and the graph show runs from earlier today.</p>
<div class="rw-vis">${tableHTML(m.id, rows)}${graphSVG(m.id, rows, { target: fill ? ch.target : undefined, xMax: 12 })}</div>
<form class="rw-form" novalidate>
${
  fill
    ? `<label class="rw-field"><span>The order is <strong>${fmt(ch.target)} ${esc(m.y.short)}</strong>. Set the ${esc(m.x.noun)} to:</span>
<input id="ans" inputmode="numeric" autocomplete="off" aria-describedby="feedback" /></label>`
    : `<label class="rw-field"><span>The captain runs <strong>${ch.n} ${esc(m.x.short)}</strong>. How many ${esc(m.y.short)} will come out?</span>
<input id="ans" inputmode="numeric" autocomplete="off" aria-describedby="feedback" /></label>`
}
<button class="rw-btn primary" type="submit">${fill ? "Run the machine" : "Seal the label"}</button>
</form>
${hintBlock(ch)}`;
  els.screen.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    runOrder(ch, $("#ans").value);
  });
}

async function runOrder(ch, raw) {
  if (busy) return;
  const m = MACHINE_BY_ID[ch.machine];
  const g = gradeOrder(ch, raw);
  if (g.invalid) {
    return say(`Type a whole number of ${esc(ch.mode === "fill" ? m.x.short : m.y.short)}${ch.mode === "fill" ? ` from 1 to ${ch.maxInput}` : ""}.`, "warn");
  }
  busy = true;
  const turns = ch.mode === "fill" ? g.x : ch.n;
  audio.sfx.crank();
  await world.crank(m.id, turns);
  audio.sfx.item();
  await world.emit(m.id, ch.k * turns);
  busy = false;
  if (g.ok) {
    // The last try's rows no longer describe the crane; show this shift instead.
    const rows = els.screen.querySelectorAll(".rw-runs tbody tr");
    g.runs.forEach((r, i) => {
      if (!rows[i]) return;
      rows[i].className = "ok";
      rows[i].cells[2].textContent = fmt(r.made);
      rows[i].cells[3].textContent = "✓ right";
    });
    state.restored = [...new Set([...restoredIds(), m.id])];
    await world.sail();
    await world.restore(m.id);
    return finish(
      g,
      ch.mode === "fill"
        ? `<strong>Exactly ${fmt(ch.target)} ${esc(m.y.short)}.</strong> The crate is sealed and on the boat.`
        : `<strong>The label was right.</strong> The machine made exactly what you wrote.`,
    );
  }
  world.clearCrates();
  if (ch.mode === "fill") {
    return miss(
      g,
      `The machine made <strong>${fmt(g.made)} ${esc(m.y.short)}</strong>. The order is ${fmt(ch.target)}, so that's too ${g.over ? "many" : "few"}. Your run was added to the logbook.`,
    );
  }
  miss(
    g,
    `The captain ran it and the crate didn't match your label of ${fmt(g.predicted)}. That run is now in the logbook. A new captain is coming with a different number.`,
  );
}

/* Level 3 — Program the Crane */
function playCrane(ch) {
  const m = MACHINE_BY_ID[ch.machine];
  setInes(`Write the ${m.name}'s rule so the crane can run the shift without me.`);
  const letters = [m.y, m.x];
  const opt = (sel) =>
    `<option value="">choose</option>${letters
      .map((v) => `<option value="${v.letter}" ${sel === v.letter ? "selected" : ""}>${esc(v.letter)} (${esc(v.short)})</option>`)
      .join("")}`;
  const prev = lastResult?.input || {};
  const runs = lastResult?.runs;
  els.screen.innerHTML = `
<h2 tabindex="-1">Program the crane</h2>${progressLine()}
<p><strong>${esc(m.name)}</strong>: ${esc(m.x.letter)} is the ${esc(m.x.noun)}, ${esc(m.y.letter)} is the ${esc(m.y.noun)}.</p>
<div class="rw-vis">${ch.show === "graph" ? graphSVG(m.id, ch.rows, { xMax: 8 }) : tableHTML(m.id, ch.rows)}</div>
<form class="rw-form rw-eq" novalidate>
<fieldset><legend>The crane's rule</legend>
<div class="rw-eq-row">
<label><span class="rw-sr">Left side</span><select id="eq-l">${opt(prev.left)}</select></label>
<span aria-hidden="true">=</span>
<label><span class="rw-sr">Number</span><input id="eq-k" inputmode="decimal" autocomplete="off" size="5" value="${esc(prev.coef || "")}" /></label>
<span aria-hidden="true">×</span>
<label><span class="rw-sr">Right side</span><select id="eq-r">${opt(prev.right)}</select></label>
</div></fieldset>
<button class="rw-btn primary" type="submit">Run the shift</button>
</form>
${
  runs
    ? `<table class="rw-table rw-runs"><caption>The crane's shift with your rule</caption><thead><tr><th scope="col">${esc(m.x.short)}</th><th scope="col">${esc(
        m.y.short,
      )} needed</th><th scope="col">crane made</th><th scope="col">result</th></tr></thead><tbody>${runs
        .map((r) => `<tr class="${r.ok ? "ok" : "bad"}"><td>${r.x}</td><td>${fmt(r.need)}</td><td>${fmt(r.made)}</td><td>${r.ok ? "✓ right" : "✗ wrong"}</td></tr>`)
        .join("")}</tbody></table>`
    : ""
}
${hintBlock(ch)}`;
  els.screen.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    runCrane(ch, { left: $("#eq-l").value, coef: $("#eq-k").value, right: $("#eq-r").value });
  });
}

async function runCrane(ch, input) {
  if (busy) return;
  const m = MACHINE_BY_ID[ch.machine];
  const g = gradeCrane(ch, input);
  if (g.invalid) return say("Choose a letter for each side and type a number.", "warn");
  g.input = input;
  busy = true;
  audio.sfx.crank();
  await world.crank(m.id, 4);
  if (g.ok) {
    audio.sfx.item();
    await world.emit(m.id, 12);
  }
  busy = false;
  if (g.ok) {
    // The last try's rows no longer describe the crane; show this shift instead.
    const rows = els.screen.querySelectorAll(".rw-runs tbody tr");
    g.runs.forEach((r, i) => {
      if (!rows[i]) return;
      rows[i].className = "ok";
      rows[i].cells[2].textContent = fmt(r.made);
      rows[i].cells[3].textContent = "✓ right";
    });
    state.restored = [...new Set([...restoredIds(), m.id])];
    await world.sail();
    await world.restore(m.id);
    return finish(g, `<strong>The crane ran the whole shift without a single mistake.</strong> Your rule works for any number of ${esc(m.x.short)}.`);
  }
  let why;
  if (g.sameSide) why = "Both sides of your rule use the same letter, so it can't connect two quantities.";
  else if (g.swapped) why = `The crane read your rule backwards: it worked out the ${esc(m.x.noun)} from the ${esc(m.y.noun)}. Which quantity must the crane compute?`;
  else if (g.reciprocal) why = "The crane made far too little on every run. Check: is your number the amount of output for one input, or the other way round?";
  else if (!g.kOk) why = `The crane is wrong on every run by the same factor. Check your number against a pair in the ${ch.show === "graph" ? "graph" : "logbook"}.`;
  else why = "The rule needs the output on the left and the input on the right.";
  miss(g, why);
}

/* Level 4 — Take the Contract */
function contractText(ch) {
  if (ch.kind === "capacity")
    return {
      title: "The sail contract",
      body: `The Sail Loom weaves <strong>${fmt(ch.k)} sails every hour</strong>. Before the order is due it can run <strong>${ch.shifts} shifts of ${ch.hoursPerShift} hours</strong>. The mainland wants <strong>${fmt(ch.order)} sails</strong>.`,
      ask: "How many sails can the loom make before the order is due?",
      unit: "sails",
      decide: true,
    };
  if (ch.kind === "goal")
    return {
      title: "The dock fund",
      body: `Last season the island sold <strong>${ch.lastItems} carved floats</strong> and earned <strong>$${fmt(ch.lastEarned)}</strong>. Every float sold for the same price. This season the island wants to raise <strong>at least $${fmt(ch.goal)}</strong> for a new dock.`,
      ask: "What is the fewest floats the island must sell to reach the goal?",
      unit: "floats",
      decide: false,
    };
  return {
    title: "The bread rush",
    body: `The Bread Oven fills <strong>${ch.k} crates every hour</strong>. The boat needs <strong>${ch.order} crates</strong>. It sails in <strong>${ch.deadline} hours</strong>.`,
    ask: "How many hours does the oven need to fill the order?",
    unit: "hours",
    decide: true,
  };
}

function playContract(ch) {
  const t = contractText(ch);
  setInes(LEVELS[4].ines);
  const prev = lastResult?.input || {};
  els.screen.innerHTML = `
<h2 tabindex="-1">${esc(t.title)}</h2>${progressLine()}
<p>${t.body}</p>
<form class="rw-form" novalidate>
<label class="rw-field"><span>${esc(t.ask)}</span> <input id="ans" inputmode="decimal" autocomplete="off" value="${esc(prev.value || "")}" aria-describedby="feedback" /> <span>${esc(t.unit)}</span></label>
${
  t.decide
    ? `<fieldset class="rw-choice"><legend>Can the island promise this order?</legend>
<label><input type="radio" name="dec" value="accept" ${prev.decision === "accept" ? "checked" : ""}/> Accept the contract</label>
<label><input type="radio" name="dec" value="decline" ${prev.decision === "decline" ? "checked" : ""}/> Decline the contract</label></fieldset>`
    : ""
}
<button class="rw-btn primary" type="submit">Send to the mainland</button>
</form>
${hintBlock(ch)}`;
  els.screen.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const decision = els.screen.querySelector('input[name="dec"]:checked')?.value;
    runContract(ch, { value: $("#ans").value, decision });
  });
}

async function runContract(ch, input) {
  if (busy) return;
  const t = contractText(ch);
  if (t.decide && !input.decision) return say("Choose Accept or Decline too.", "warn");
  const g = gradeContract(ch, input.value, input.decision);
  if (g.invalid) return say("Type a number. You can use a decimal like 2.5.", "warn");
  g.input = input;
  if (g.ok) {
    busy = true;
    await world.sail();
    busy = false;
    return finish(g, t.decide ? `<strong>The mainland signed.</strong> Your number and your decision both check out.` : `<strong>The dock fund is set.</strong> That many floats reaches the goal, and one fewer would not.`);
  }
  let why;
  if (g.numOk && !g.decisionOk) why = "Your number is right. Now compare it with what the contract asks for, and decide again.";
  else if (g.roundedDown) why = "Check that number: would that many floats really reach the goal? Multiply it back.";
  else why = `The mainland's clerk got a different number of ${esc(t.unit)}. Write the equation first, then check each step.`;
  miss(g, why);
}

/* ---------------------------------------------------- results flow -- */
function finish(result, msg) {
  lastResult = result;
  audio.sfx.good();
  const { state: s, event } = applyResult(state, { ok: true });
  state = s;
  save();
  renderTop();
  say(msg, "good");
  // Show the result with a single "next" step, so the student reads it first.
  const next = document.createElement("div");
  next.className = "rw-actions";
  next.innerHTML = `<button class="rw-btn primary" data-act="next">${event === "solved" ? "Next job" : "Continue"}</button>`;
  els.screen.querySelectorAll("form button, [data-act='run']").forEach((b) => (b.disabled = true));
  els.screen.querySelector(".rw-hints")?.remove();
  els.screen.appendChild(next);
  next.querySelector("button").addEventListener("click", () => afterSolve(event));
  next.querySelector("button").focus();
}

function advance(res) {
  const { state: s, event } = applyResult(state, res || { ok: true });
  state = s;
  save();
  afterSolve(event);
}

function afterSolve(event) {
  if (event === "finale") {
    audio.sfx.level();
    return go("finale");
  }
  if (event === "level-up") {
    audio.sfx.level();
    return go("level-done");
  }
  go("play");
}

function miss(result, msg) {
  const ch = challenge();
  const { state: s, event } = applyResult(state, result);
  state = s;
  save();
  if (event === "power-out") {
    audio.sfx.powerOut();
    lastResult = null;
    placement = {};
    render();
    syncWorld();
    say(`${msg}<br><strong>The power cells are empty.</strong> Inés restarts the generator, and this job gets new numbers.`, "bad");
    els.screen.querySelector("h2")?.focus();
    return;
  }
  audio.sfx.jam();
  lastResult = result;
  if (needsFreshOrder(ch, event)) lastResult = null;
  render();
  say(msg, "bad");
  const focusTarget = els.screen.querySelector("#ans, #eq-k, [data-socket]");
  focusTarget?.focus();
}

/* ---------------------------------------------------------- settings -- */
function renderSettings() {
  const box = (id, label, help) => `<label class="rw-toggle"><input type="checkbox" id="set-${id}" ${settings[id] ? "checked" : ""}/> <span>${label}${help ? `<small>${help}</small>` : ""}</span></label>`;
  $("#settings-body").innerHTML = [
    box("sfx", "Sound effects", "Every sound also shows on screen."),
    box("music", "Music"),
    box("voice", "Read Inés's lines aloud", "Uses your device's voice."),
    box("reduced", "Reduce motion", "No camera moves, shaking or sparks."),
    box("flat", "Flat view", "A simple diagram instead of the 3D island. Faster on older devices."),
    box("big", "Larger text"),
  ].join("");
  for (const id of ["sfx", "music", "voice", "reduced", "flat", "big"]) {
    $(`#set-${id}`).addEventListener("change", (e) => {
      settings[id] = e.target.checked;
      storage.set(SETTINGS_KEY, settings);
      applySettings(id);
    });
  }
}

function applySettings(changed) {
  document.documentElement.classList.toggle("rw-reduced", !!settings.reduced);
  document.documentElement.classList.toggle("rw-bigtext", !!settings.big);
  for (const ch of ["sfx", "music", "voice"]) audio.setChannel(ch, settings[ch]);
  if (changed === "reduced") world?.setReduced(settings.reduced);
  if (changed === "flat") startWorld();
}

/* --------------------------------------------------------------- exit -- */
function exitGame() {
  worldToken++; // a 3D load still in flight must not start after exit
  audio.shutdown();
  world?.dispose();
  world = null;
  if (history.length > 1) history.back();
  else {
    els.screen.innerHTML = '<h2 tabindex="-1">Rate Works is closed</h2><p>Your progress is saved on this device. You can close this tab.</p>';
    els.screen.querySelector("h2").focus();
  }
}

/* --------------------------------------------------------------- boot -- */
function boot() {
  applySettings();
  renderSettings();
  $("#btn-settings").addEventListener("click", () => els.settings.showModal());
  $("#settings-close").addEventListener("click", () => els.settings.close());
  $("#btn-exit").addEventListener("click", exitGame);
  const unlock = () => audio.unlock();
  for (const ev of ["pointerdown", "keydown", "touchstart"]) addEventListener(ev, unlock, { passive: true });
  addEventListener("pagehide", () => {
    worldToken++;
    world?.dispose();
    world = null;
    audio.shutdown();
  });
  if (state && !state.restored) state.restored = [];
  render();
  startWorld();
  document.documentElement.classList.add("rw-ready");
}

try {
  boot();
} catch (e) {
  console.error("Rate Works failed to start", e);
  els.screen.innerHTML = '<h2>Something went wrong</h2><p>Refresh the page to try again.</p>';
}

// Test hook for automated checks (no effect on play).
window.__rw = { get state() { return state; }, get view() { return view; }, challenge: () => state && challenge() };
