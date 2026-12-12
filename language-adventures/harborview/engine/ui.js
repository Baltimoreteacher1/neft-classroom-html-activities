// Interface, navigation, accessibility and boot for Harborview.

import {
  DISTRICTS,
  LEVELS,
  MISSIONS,
  VOCAB,
  missionAvailable,
  currentMission,
  districtOf,
  npcOf,
} from "./content.js";
import {
  SAVE_KEY,
  addJournal,
  addPhone,
  exportState,
  loadState,
  resetState,
  saveState,
  setProgress,
} from "./store.js";
import { createWorld } from "./world.js";
import { canListen, listenOnce, speak, stopSpeaking } from "./speech.js";
import { createSession } from "./session.js";

const $ = (id) => document.getElementById(id);
const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const SKINS = ["#f6d9c0", "#e8c09a", "#c58c62", "#a9744d", "#8d5a3b", "#5f3a24"];
const HAIRS = [
  { id: "short", label: "Short" },
  { id: "wave", label: "Wavy" },
  { id: "braids", label: "Braids" },
  { id: "bun", label: "Bun" },
];
const HAIR_COLORS = ["#2b1c14", "#4a3324", "#8c6239", "#f2c15b", "#8c8c8c", "#1a2a2f"];
const SHIRTS = ["#1fa6a2", "#e8705a", "#f2c15b", "#17324d", "#f7f4ec", "#7fb069"];
const BODIES = [
  { id: "small", label: "Small" },
  { id: "medium", label: "Medium" },
  { id: "large", label: "Broad" },
];

let state = loadState();
let world = null;
let session = null;
let currentLine = "";
let lastFocus = null;
let clockTimer = null;
let activeNpc = "lumi";

function hasSave() {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
}

/* ── settings ───────────────────────────────────────────────────────── */

function applySettings() {
  const { textScale, contrast, reduceMotion } = state.settings;
  document.documentElement.style.fontSize = `${(Number(textScale) || 1) * 16}px`;
  document.body.classList.toggle("high-contrast", Boolean(contrast));
  document.body.classList.toggle("reduce-motion", Boolean(reduceMotion));
  world?.setReduceMotion?.(Boolean(reduceMotion));
}

/* ── sheets ─────────────────────────────────────────────────────────── */

function openSheet(id, trigger) {
  const sheet = $(id);
  if (!sheet) return;
  lastFocus = trigger || document.activeElement;
  sheet.hidden = false;
  document.body.classList.add("sheet-open");
  const focusTarget = sheet.querySelector("input, select, button:not([data-close]), a[href]");
  if (!focusTarget) {
    sheet.tabIndex = -1;
    sheet.focus({ preventScroll: true });
    return;
  }
  focusTarget?.focus({ preventScroll: true });
}

function closeSheet(sheet) {
  if (!sheet || sheet.id === "sheet-start") return;
  sheet.hidden = true;
  if (![...document.querySelectorAll(".sheet")].some((s) => !s.hidden)) {
    document.body.classList.remove("sheet-open");
  }
  lastFocus?.focus?.({ preventScroll: true });
}

document.addEventListener("click", (event) => {
  const closer = event.target.closest("[data-close]");
  if (closer) closeSheet($(closer.dataset.close));
  if (event.target.classList?.contains("sheet")) closeSheet(event.target);
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  const open = [...document.querySelectorAll(".sheet")].filter((s) => !s.hidden);
  if (open.length) closeSheet(open[open.length - 1]);
});

/* ── avatar and start screen ────────────────────────────────────────── */

function swatch(key, value, label, current) {
  const pressed = String(current) === String(value);
  return `<button type="button" class="swatch" data-key="${key}" data-value="${escapeHtml(
    value,
  )}" aria-pressed="${pressed}" aria-label="${escapeHtml(label)}" style="--sw:${escapeHtml(value)}"></button>`;
}

function renderSwatches() {
  const avatar = state.profile.avatar;
  $("swatch-skin").innerHTML = SKINS.map((c) => swatch("skin", c, `Skin tone ${c}`, avatar.skin)).join("");
  $("swatch-hair").innerHTML = HAIRS.map((h) => swatch("hair", h.id, h.label, avatar.hair)).join("");
  $("swatch-haircolor").innerHTML = HAIR_COLORS.map((c) =>
    swatch("hairColor", c, `Hair color ${c}`, avatar.hairColor),
  ).join("");
  $("swatch-shirt").innerHTML = SHIRTS.map((c) => swatch("shirt", c, `Shirt ${c}`, avatar.shirt)).join("");
  $("swatch-body").innerHTML = BODIES.map((b) => swatch("body", b.id, b.label, avatar.body)).join("");
  $("swatch-hair").querySelectorAll(".swatch").forEach((button) => {
    button.style.setProperty("--sw", "#d9c7a8");
    button.style.width = "auto";
    button.style.padding = "0 0.6rem";
    button.textContent = HAIRS.find((h) => h.id === button.dataset.value)?.label || "";
  });
  $("swatch-body").querySelectorAll(".swatch").forEach((button) => {
    button.style.setProperty("--sw", "#cbb79a");
    button.textContent = BODIES.find((b) => b.id === button.dataset.value)?.label.slice(0, 1) || "";
  });
}

function renderAvatarPreview() {
  const avatar = state.profile.avatar;
  const face = $("avatar-face");
  face.style.setProperty("--skin", avatar.skin);
  face.style.setProperty("--hair", avatar.hairColor);
  face.dataset.hair = avatar.hair;
  face.dataset.body = avatar.body;
}

$("start-form").addEventListener("click", (event) => {
  const button = event.target.closest(".swatch");
  if (!button) return;
  state.profile.avatar[button.dataset.key] = button.dataset.value;
  renderSwatches();
  renderAvatarPreview();
  world?.setAvatar(state.profile.avatar, state.profile.avatar.body);
  saveState(state);
});

function buildLevelSelect(select) {
  select.innerHTML = Object.entries(LEVELS)
    .map(
      ([value, level]) =>
        `<option value="${value}" ${Number(state.profile.level) === Number(value) ? "selected" : ""}>${value} · ${escapeHtml(level.label)}</option>`,
    )
    .join("");
}

function renderStart() {
  renderSwatches();
  renderAvatarPreview();
  buildLevelSelect($("level-select"));
  $("player-name").value = state.profile.name || "";
  const bandRadio = document.querySelector(`input[name="band"][value="${state.profile.band}"]`);
  if (bandRadio) bandRadio.checked = true;
  $("continue-btn").hidden = !hasSave();
}

$("start-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("player-name").value.trim().slice(0, 18);
  const band = document.querySelector('input[name="band"]:checked')?.value || "3-5";
  const level = Number($("level-select").value) || 2;
  state.profile.name = name;
  state.profile.band = band;
  state.profile.level = level;
  for (const key of ["listening", "speaking", "reading", "writing"]) {
    state.profile.domains[key] = Math.max(1, Math.min(6, level));
  }
  saveState(state);
  beginGame();
});

$("continue-btn").addEventListener("click", () => {
  beginGame();
});

function beginGame() {
  const sheet = $("sheet-start");
  sheet.hidden = true;
  document.body.classList.remove("sheet-open");
  world?.setAvatar(state.profile.avatar, state.profile.avatar.body);
  applySettings();
  refreshHud();
  toast(`Welcome${state.profile.name ? `, ${state.profile.name}` : ""}. Omar is at the café.`);
  setTimeout(() => $("world-hint")?.classList.add("dim"), 14000);
  const params = new URLSearchParams(location.search);
  const missionId = params.get("mission");
  if (missionId && MISSIONS.some((m) => m.id === missionId)) {
    session.open(missionId);
  } else if (!state.progress["missing-1"]) {
    $("first-mission")?.focus({ preventScroll: true });
  }
}

/* ── HUD ────────────────────────────────────────────────────────────── */

function nearestDistrict(x, z) {
  let best = DISTRICTS[0];
  let bestDistance = Infinity;
  for (const d of DISTRICTS) {
    const distance = Math.hypot(x - d.x, z - d.z);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = d;
    }
  }
  return best;
}

function clockLabel(hour) {
  const h24 = Math.floor(hour) % 24;
  const minutes = Math.round((hour % 1) * 60);
  const suffix = h24 >= 12 ? "p.m." : "a.m.";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(minutes === 60 ? 0 : minutes).padStart(2, "0")} ${suffix}`;
}

function refreshHud() {
  const player = world?.getPlayer?.() || state.position;
  const district = nearestDistrict(player.x, player.z);
  $("hud-location").textContent = district.name;
  $("hud-clock").textContent = clockLabel(state.clock);
  $("hud-coins").textContent = String(state.coins);
  const current = session?.getMission?.();
  const currentDone = current && state.progress[current.id]?.status === "done";
  if (current && !currentDone) {
    $("hud-objective").textContent = `${current.title} · step ${session.getStepIndex() + 1} of ${current.steps.length}`;
  } else {
    const next = currentMission(state);
    $("hud-objective").textContent = next
      ? `Next: ${next.title} — talk to ${npcOf(next.npc).name}`
      : "Every mission is done. Explore, replay, or read your journal.";
  }
  const unread = state.phone.filter((m) => !m.read).length;
  const badge = $("phone-badge");
  badge.hidden = unread === 0;
  badge.textContent = unread ? String(unread) : "";
  state.position = { x: player.x, z: player.z, district: district.id };
}

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 4200);
}

/* ── view for the session ───────────────────────────────────────────── */

const view = {
  setSpeaker(npcId, line = "") {
    activeNpc = npcId;
    const npc = npcOf(npcId);
    $("speaker-name").textContent = npc.name;
    $("speaker-role").textContent = npc.role;
    const portrait = $("speaker-portrait");
    portrait.textContent = npc.name.charAt(0);
    portrait.style.setProperty("--portrait", npc.palette?.apron || npc.palette?.hair || "#1fa6a2");
    portrait.style.setProperty("--portrait-ink", "#17324d");
    currentLine = line || "";
  },
  setStage(html) {
    const line = currentLine;
    const speaker = $("speaker-name").textContent;
    $("stage").innerHTML = `${
      line
        ? `<p class="says"><span class="says-name">${escapeHtml(speaker)}</span> “${escapeHtml(
            line,
          )}” <button class="inline-hear" type="button" id="hear-line" aria-label="Hear that line again">🔊</button></p>`
        : ""
    }${html}`;
    currentLine = "";
    $("hear-line")?.addEventListener("click", () => speak(line, { rate: state.settings.rate }));
    $("stage").scrollTop = 0;
  },
  setReply(html) {
    const reply = $("reply");
    reply.innerHTML = html;
    return reply;
  },
  setTools(tools) {
    const container = $("stage-tools");
    container.innerHTML = tools
      .map(
        (tool) =>
          `<button class="tool-btn" type="button" data-tool="${tool.id}">${escapeHtml(tool.label)}${
            tool.count ? ` <span class="count">${tool.count}</span>` : ""
          }</button>`,
      )
      .join("");
    container.querySelectorAll("[data-tool]").forEach((button) => {
      button.addEventListener("click", () => session.handleTool(button.dataset.tool));
    });
  },
  feedback(html, kind = "good") {
    const el = $("feedback");
    if (!el) return;
    el.className = `feedback ${kind}`;
    el.innerHTML = html;
    if (window.innerWidth < 900) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  },
  afterPass({ onNext, isLast }) {
    const reply = $("reply");
    reply.querySelectorAll("input, textarea, button").forEach((el) => {
      el.disabled = true;
    });
    const actions = document.createElement("div");
    actions.className = "reply-actions";
    actions.innerHTML = `<button class="btn primary" id="next-step" type="button">${
      isLast ? "Finish this mission" : "Next step"
    }</button>`;
    reply.appendChild(actions);
    const button = actions.querySelector("#next-step");
    button.focus({ preventScroll: true });
    button.addEventListener("click", onNext);
  },
  setObjective(text) {
    $("hud-objective").textContent = text;
  },
  showPanel() {
    $("panel-dialogue").classList.add("active");
  },
  hidePanel() {
    $("panel-dialogue").classList.remove("active");
  },
  openLens(words) {
    const lens = $("lens");
    const list = $("lens-list");
    if (!words?.length) {
      toast("No new words on this step. Ask for a clue instead.");
      return;
    }
    list.innerHTML = words
      .map(
        (word) => `<li class="lens-item">
          <button class="lens-word" type="button" data-hear="${escapeHtml(word.word)}">
            <span class="lens-word-text">${escapeHtml(word.word)}</span>
            <span class="lens-es">${escapeHtml(word.es || "")}</span>
          </button>
          <p class="lens-plain">${escapeHtml(word.plain || "")}</p>
        </li>`,
      )
      .join("");
    lens.hidden = false;
    lens.querySelectorAll("[data-hear]").forEach((button) => {
      button.addEventListener("click", () => speak(button.dataset.hear, { rate: Math.min(0.9, state.settings.rate) }));
    });
    lens.querySelector("#lens-close").onclick = () => {
      lens.hidden = true;
    };
    lens.scrollIntoView({ block: "nearest", behavior: state.settings.reduceMotion ? "auto" : "smooth" });
  },
  closeLens() {
    $("lens").hidden = true;
  },
  focusSupport() {
    $("support")?.scrollIntoView({ block: "nearest", behavior: state.settings.reduceMotion ? "auto" : "smooth" });
  },
  speak(text, opts = {}) {
    if (!state.settings.voice) return;
    speak(text, { rate: opts.rate ?? state.settings.rate });
  },
  canListen,
  listen() {
    return listenOnce();
  },
  complete({ mission, steps, independent, next, hasNext, onNext, onAgain }) {
    $("done-eyebrow").textContent = `${mission.campaign} · mission complete`;
    $("done-title").textContent = mission.title;
    const nextText =
      hasNext && next ? `Next up: ${next.title}` : "That is the end of this mission chain. Open the map to pick another.";
    $("done-body").innerHTML = `
      <p class="done-lede">You kept the content task and handled the language. That is the point.</p>
      <ul class="done-stats">
        <li><strong>${steps}</strong> steps completed</li>
        <li><strong>${independent}</strong> answered without help</li>
        <li><strong>+${5 + independent}</strong> harbor coins</li>
        <li><strong>${state.journal.length}</strong> phrases in your journal</li>
      </ul>
      <p class="muted">${escapeHtml(nextText)}</p>`;
    const actions = $("done-actions");
    actions.innerHTML = "";
    if (hasNext && next) {
      const nextButton = document.createElement("button");
      nextButton.className = "btn primary";
      nextButton.type = "button";
      nextButton.textContent = "Go to the next mission";
      nextButton.addEventListener("click", () => {
        closeSheet($("sheet-done"));
        onNext();
      });
      actions.appendChild(nextButton);
    }
    const again = document.createElement("button");
    again.className = "btn ghost";
    again.type = "button";
    again.textContent = "Practice this mission again";
    again.addEventListener("click", () => {
      closeSheet($("sheet-done"));
      onAgain();
    });
    actions.appendChild(again);
    const back = document.createElement("button");
    back.className = "btn ghost";
    back.type = "button";
    back.textContent = "Back to town";
    back.addEventListener("click", () => closeSheet($("sheet-done")));
    actions.appendChild(back);
    openSheet("sheet-done");
    refreshHud();
    renderMissions();
    renderPhone();
  },
};

/* ── world interaction ──────────────────────────────────────────────── */

function talkToNpc(npcId) {
  const npc = npcOf(npcId);
  const active = state.progress;
  const mission =
    MISSIONS.find((m) => m.npc === npcId && active[m.id]?.status === "active") ||
    MISSIONS.find((m) => m.npc === npcId && missionAvailable(m, state));
  if (mission) {
    closeAllSheets();
    session.open(mission.id);
    return;
  }
  const done = MISSIONS.filter((m) => m.npc === npcId && active[m.id]?.status === "done");
  view.setSpeaker(npcId, npc.intro[state.profile.band]);
  view.setStage(`<div class="step-head"><p class="kicker">${escapeHtml(npc.role)}</p><h2 id="stage-title">${escapeHtml(
    npc.name,
  )}</h2></div>
    <p class="prompt">${
      done.length
        ? `We already finished ${done.length} task${done.length > 1 ? "s" : ""}. You can replay one, or look around town.`
        : "Nothing needed right now. Look around town, or open Missions."
    }</p>`);
  view.setTools([]);
  const reply = view.setReply(
    `<div class="mini-list">${done
      .map(
        (m) =>
          `<button class="btn ghost" type="button" data-replay="${m.id}">Replay: ${escapeHtml(m.title)}</button>`,
      )
      .join("")}<button class="btn" type="button" id="open-missions">Open missions</button></div>`,
  );
  reply.querySelectorAll("[data-replay]").forEach((button) => {
    button.addEventListener("click", () => session.open(button.dataset.replay));
  });
  reply.querySelector("#open-missions")?.addEventListener("click", () => openSheet("sheet-missions"));
  view.speak(npc.intro[state.profile.band], { rate: state.settings.rate });
}

function examine(object) {
  view.setSpeaker("lumi", object.line);
  view.setStage(`<div class="step-head"><p class="kicker">Object</p><h2 id="stage-title">${escapeHtml(
    object.name,
  )}</h2></div><p class="prompt">${escapeHtml(object.line)}</p>`);
  session.stop();
  view.setReply(`<div class="reply-actions"><button class="btn ghost" type="button" id="hear-object">Hear this</button></div>`);
  $("hear-object")?.addEventListener("click", () => view.speak(object.line, { rate: state.settings.rate }));
  if (object.words?.length) {
    $("stage-tools").innerHTML = `<button class="tool-btn" type="button" id="object-lens">Word help <span class="count">${object.words.length}</span></button>`;
    $("object-lens").addEventListener("click", () => {
      view.openLens(object.words.map((key) => ({ key, ...VOCAB[key] })).filter((w) => w.word));
    });
  } else {
    $("stage-tools").innerHTML = "";
  }
  view.speak(object.line, { rate: state.settings.rate });
}

function updateNearby({ npc, object }) {
  const el = $("nearby");
  const button = $("nearby-btn");
  if (npc) {
    const person = npcOf(npc);
    button.textContent = `Talk to ${person.name}  (E)`;
    button.dataset.action = `npc:${npc}`;
    el.hidden = false;
  } else if (object) {
    button.textContent = `Examine ${object.name}  (E)`;
    button.dataset.action = `object:${object.id}`;
    el.hidden = false;
  } else {
    el.hidden = true;
    button.dataset.action = "";
  }
}

let nearbyObjectCache = null;
$("nearby-btn").addEventListener("click", () => {
  const action = $("nearby-btn").dataset.action || "";
  if (action.startsWith("npc:")) talkToNpc(action.slice(4));
  if (action.startsWith("object:") && nearbyObjectCache) examine(nearbyObjectCache);
});

/* ── sheets: map, missions, journal, phone, settings ────────────────── */

function closeAllSheets() {
  [...document.querySelectorAll(".sheet")].forEach((sheet) => {
    if (sheet.id !== "sheet-start") sheet.hidden = true;
  });
  document.body.classList.remove("sheet-open");
}

function renderMap() {
  $("district-list").innerHTML = DISTRICTS.map((district) => {
    const people = MISSIONS.filter((m) => districtOf(m.district).id === district.id)
      .map((m) => npcOf(m.npc).name)
      .filter((name, index, all) => all.indexOf(name) === index);
    return `<li class="district-row" style="--district:${district.color}">
      <div>
        <h3>${escapeHtml(district.name)}</h3>
        <p class="muted small">${escapeHtml(district.blurb)}${
          people.length ? ` · ${escapeHtml(people.join(", "))}` : ""
        }</p>
      </div>
      <button class="btn ghost" type="button" data-travel="${district.id}">Travel</button>
    </li>`;
  }).join("");
  $("district-list").querySelectorAll("[data-travel]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.travel;
      if (world) world.focusDistrict(id);
      else view.setSpeaker("lumi", `You are now at ${districtOf(id).name}.`);
      state.position = { x: districtOf(id).x, z: districtOf(id).z, district: id };
      saveState(state);
      refreshHud();
      closeAllSheets();
      toast(`You traveled to ${districtOf(id).name}.`);
    });
  });
}

function renderMissions() {
  const groups = new Map();
  for (const mission of MISSIONS) {
    if (!groups.has(mission.campaign)) groups.set(mission.campaign, []);
    groups.get(mission.campaign).push(mission);
  }
  const previous = MISSIONS.find((m) => m.next === MISSIONS[0].id);
  const html = [...groups.entries()]
    .map(([campaign, missions]) => {
      const rows = missions
        .map((mission) => {
          const progress = state.progress[mission.id];
          const done = progress?.status === "done";
          const active = progress?.status === "active";
          const unlocked = done || active || missionAvailable(mission, state);
          const blocker = MISSIONS.find((m) => m.next === mission.id && state.progress[m.id]?.status !== "done");
          const status = done ? "Done" : active ? "In progress" : unlocked ? "Ready" : "Locked";
          const action = done ? "Replay" : active ? "Resume" : unlocked ? "Start" : "Locked";
          return `<li class="mission-row ${done ? "done" : active ? "active" : unlocked ? "" : "locked"}">
            <div class="mission-main">
              <h4>${escapeHtml(mission.title)}</h4>
              <p class="muted small">${escapeHtml(districtOf(mission.district).name)} · ${escapeHtml(
                mission.use,
              )} · ${escapeHtml(mission.domain)} · ${
                mission.band.length === 2 ? "both bands" : escapeHtml(mission.band[0])
              }</p>
              <p class="mission-lang">${escapeHtml(mission.language)}</p>
            </div>
            <div class="mission-side">
              <span class="chip ${done ? "ok" : active ? "go" : ""}">${status}</span>
              <button class="btn ${unlocked ? "primary" : "ghost"}" type="button" data-mission="${mission.id}" ${
                unlocked ? "" : "disabled"
              }>${action}</button>
            </div>
          </li>`;
        })
        .join("");
      return `<section class="mission-group"><h3>${escapeHtml(campaign)}</h3><ul>${rows}</ul></section>`;
    })
    .join("");
  $("mission-groups").innerHTML = html;
  $("mission-groups").querySelectorAll("[data-mission]").forEach((button) => {
    button.addEventListener("click", () => {
      closeAllSheets();
      session.open(button.dataset.mission);
    });
  });
  void previous;
}

function renderJournal() {
  const list = $("journal-list");
  if (!state.journal.length) {
    list.innerHTML = `<li class="empty">Nothing saved yet. Finish a speaking or writing step and your sentence lands here.</li>`;
    return;
  }
  list.innerHTML = [...state.journal]
    .reverse()
    .map(
      (entry) => `<li class="journal-item">
        <p>“${escapeHtml(entry.phrase)}”</p>
        <p class="muted small">${escapeHtml(entry.note || "Saved expression")} · ${new Date(entry.at).toLocaleDateString()}</p>
      </li>`,
    )
    .join("");
}

function renderPhone() {
  const list = $("phone-list");
  if (!state.phone.length) {
    list.innerHTML = `<li class="empty">No messages yet. Help someone in town and they will write to you.</li>`;
    return;
  }
  list.innerHTML = [...state.phone]
    .reverse()
    .map(
      (message) => `<li class="phone-item ${message.read ? "" : "unread"}">
        <p class="phone-from">${escapeHtml(npcOf(message.from).name)}</p>
        <p>${escapeHtml(message.text)}</p>
        <p class="muted small">${new Date(message.at).toLocaleString()}</p>
      </li>`,
    )
    .join("");
}

function markPhoneRead() {
  let changed = false;
  for (const message of state.phone) {
    if (!message.read) {
      message.read = true;
      changed = true;
    }
  }
  if (changed) {
    saveState(state);
    refreshHud();
  }
}

/* ── nav wiring ─────────────────────────────────────────────────────── */

$("btn-map").addEventListener("click", (event) => {
  renderMap();
  openSheet("sheet-map", event.currentTarget);
});
$("btn-missions").addEventListener("click", (event) => {
  renderMissions();
  openSheet("sheet-missions", event.currentTarget);
});
$("btn-journal").addEventListener("click", (event) => {
  renderJournal();
  openSheet("sheet-journal", event.currentTarget);
});
$("btn-phone").addEventListener("click", (event) => {
  renderPhone();
  markPhoneRead();
  openSheet("sheet-phone", event.currentTarget);
});
$("btn-settings").addEventListener("click", (event) => {
  $("set-voice").checked = state.settings.voice;
  $("set-captions").checked = state.settings.captions;
  $("set-motion").checked = state.settings.reduceMotion;
  $("set-contrast").checked = state.settings.contrast;
  $("set-scale").value = String(state.settings.textScale);
  $("set-rate").value = String(state.settings.rate);
  openSheet("sheet-settings", event.currentTarget);
});

$("journal-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const value = $("journal-input").value.trim();
  if (!value) return;
  addJournal(state, value, "Your own phrase");
  saveState(state);
  $("journal-input").value = "";
  renderJournal();
});

for (const [id, key] of [
  ["set-voice", "voice"],
  ["set-captions", "captions"],
  ["set-motion", "reduceMotion"],
  ["set-contrast", "contrast"],
]) {
  $(id).addEventListener("change", (event) => {
    state.settings[key] = event.target.checked;
    saveState(state);
    applySettings();
    if (key === "voice" && !event.target.checked) stopSpeaking();
  });
}
$("set-scale").addEventListener("change", (event) => {
  state.settings.textScale = Number(event.target.value);
  saveState(state);
  applySettings();
});
$("set-rate").addEventListener("change", (event) => {
  state.settings.rate = Number(event.target.value);
  saveState(state);
});

$("settings-export").addEventListener("click", () => {
  const blob = new Blob([exportState(state)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "harborview-my-work.json";
  link.click();
  URL.revokeObjectURL(url);
  toast("Downloaded your work as a JSON file.");
});

$("settings-reset").addEventListener("click", () => {
  if (!confirm("Remove this browser's Harborview save and start again?")) return;
  resetState();
  location.reload();
});

$("first-mission").addEventListener("click", () => {
  const mission = currentMission(state);
  if (mission) session.open(mission.id);
  else openSheet("sheet-missions");
});

/* ── world and clock ───────────────────────────────────────────────── */

function startWorld() {
  const container = $("world");
  world = createWorld({
    container,
    reduceMotion: () => state.settings.reduceMotion,
    onInteract: talkToNpc,
    onObject: (object) => {
      nearbyObjectCache = object;
      examine(object);
    },
    onVicinity: (data) => {
      updateNearby(data);
      if (data.object) nearbyObjectCache = data.object;
    },
  });
  if (!world) {
    $("world-fallback").hidden = false;
    $("world-hint").hidden = true;
    $("world-controls")?.setAttribute("hidden", "");
    $("fallback-grid").innerHTML = DISTRICTS.map(
      (district) => `<button class="btn ghost" type="button" data-go="${district.id}">${escapeHtml(district.name)}</button>`,
    ).join("");
    $("fallback-grid").querySelectorAll("[data-go]").forEach((button) => {
      button.addEventListener("click", () => {
        const id = button.dataset.go;
        state.position = { x: districtOf(id).x, z: districtOf(id).z, district: id };
        saveState(state);
        refreshHud();
        toast(`You are at ${districtOf(id).name}. Open Missions or the Map.`);
      });
    });
    return;
  }
  world.setAvatar(state.profile.avatar, state.profile.avatar.body);
  const saved = state.position;
  if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.z)) {
    world.setPlayerPosition(saved.x, saved.z);
  }
  world.setHour(state.clock);
  $("cam-left").addEventListener("click", () => world.rotate(-0.28));
  $("cam-right").addEventListener("click", () => world.rotate(0.28));
  $("cam-in").addEventListener("click", () => world.zoom(-2.5));
  $("cam-out").addEventListener("click", () => world.zoom(2.5));
  $("cam-reset").addEventListener("click", () => world.recenter());
}

function startClock() {
  clearInterval(clockTimer);
  clockTimer = setInterval(() => {
    state.clock = Math.min(21, state.clock + 0.2);
    if (state.clock >= 21) state.clock = 9;
    world?.setHour(state.clock);
    refreshHud();
    saveState(state);
  }, 60000);
}

/* ── boot ───────────────────────────────────────────────────────────── */

function applyQueryParams() {
  const params = new URLSearchParams(location.search);
  const band = params.get("band");
  const level = Number(params.get("level"));
  if (band === "3-5" || band === "6-8") state.profile.band = band;
  if (Number.isInteger(level) && level >= 1 && level <= 6) state.profile.level = level;
  const name = params.get("name");
  if (name) state.profile.name = name.slice(0, 18);
  const mission = params.get("mission");
  if (mission && MISSIONS.some((m) => m.id === mission)) {
    const m = MISSIONS.find((x) => x.id === mission);
    if (!state.progress[m.id] || state.progress[m.id].status === "done") {
      setProgress(state, m.id, { status: "active", step: 0 });
    }
  }
}

function boot() {
  applyQueryParams();
  applySettings();
  session = createSession({ state, view, onSave: () => saveState(state) });
  startWorld();
  renderStart();
  refreshHud();
  startClock();
  renderMissions();
  renderEditorButton();

  const params = new URLSearchParams(location.search);
  if (params.get("new") === "1" || !hasSave()) {
    openSheet("sheet-start");
    $("sheet-start").hidden = false;
    document.body.classList.add("sheet-open");
  } else {
    $("sheet-start").hidden = true;
    const saved = state.flags.lastMission;
    if (saved) {
      const mission = MISSIONS.find((m) => m.id === saved);
      if (mission && state.progress[mission.id]?.status === "active") {
        view.setObjective(`${mission.title} · in progress`);
      }
    }
    if (!state.phone.length) {
      addPhone(state, "omar", "Festival in two days. My order never came. Can you help?");
      saveState(state);
    }
    const missionId = params.get("mission");
    if (missionId && MISSIONS.some((m) => m.id === missionId)) session.open(missionId);
  }
  window.addEventListener("beforeunload", () => saveState(state));
}

function renderEditorButton() {
  const actions = $("sheet-settings").querySelector(".sheet-actions");
  if (!actions || actions.querySelector("#settings-profile")) return;
  const button = document.createElement("button");
  button.className = "btn ghost";
  button.type = "button";
  button.id = "settings-profile";
  button.textContent = "Change character, grade or level";
  button.addEventListener("click", () => {
    closeSheet($("sheet-settings"));
    renderStart();
    openSheet("sheet-start");
    $("sheet-start").hidden = false;
    document.body.classList.add("sheet-open");
  });
  actions.appendChild(button);
}

boot();
