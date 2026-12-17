// The toolkit's button, toolbar and panels. It lives in <body> beside the lab, so a page render never redraws it.
import { animate, motionOK } from "../engage/motion.js";
import { playSound, setSound, soundLabel, soundOn } from "../engage/sound.js";
import { applyTokens } from "../engage/tokens.js";
import { isPresenting } from "../present-mode.js";
import { paintTimer, shape, TEAMS, timerHTML } from "../live-class/parts.js";
import { announce, ensureStylesheet, html, icon, raw, safeJson, toHtml } from "../util.js";
import { addPoint, CORNERS, freeCorner, newBoard, parseNames, pickName, undo } from "./state.js";

const CORNER_KEY = "accessPracticeLab:v1:presenterCorner";
const NAMES_KEY = "accessPracticeLab:v1:presenterNames";
const MINUTES = [1, 2, 3, 5];
const doc = document.documentElement;
const S = { I: null, open: false, panel: "", corner: "end-bottom", names: null, called: [], picked: "", board: null, timer: null, left: 0, frozen: false };
let box = null;
let tick = 0;

const read = (store, key) => {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
};
const write = (store, key, value) => {
  try {
    store.setItem(key, value);
  } catch {
    /* it is kept until the page closes */
  }
};

/** Names from the class list when that page is open on this screen, else none. */
const rosterNames = () => [...document.querySelectorAll(".cls-card tbody th[scope=row]")].map((th) => th.textContent.trim()).filter(Boolean);

// ── drawing ──────────────────────────────────────────────────────────────────
function panelHTML() {
  const { T, S: say } = S.I;
  const close = html`<button type="button" class="pt-close" data-pt="close-panel" aria-label="${say("Close", "Cerrar")}">${icon("close")}</button>`;
  if (S.panel === "timer")
    return html`<h2 tabindex="-1">${T("Timer", "Temporizador")}</h2>${close}<div class="pt-row">${MINUTES.map((m) => html`<button type="button" data-pt-minutes="${m}">${say(`${m} min`, `${m} min`)}</button>`)}</div>
      ${S.timer ? html`<div class="pt-row"><button type="button" data-pt="pause">${S.left ? T("Continue", "Continuar") : T("Pause", "Pausar")}</button><button type="button" data-pt="stop">${T("Stop", "Detener")}</button></div>` : ""}
      <button type="button" data-pt="sound" aria-pressed="${String(soundOn())}">${icon("volume")}${soundLabel(S.I)}</button>`;
  if (S.panel === "names")
    return html`<h2 tabindex="-1">${T("Pick a name", "Elegir un nombre")}</h2>${close}<p class="pt-picked" data-pt-picked role="status">${S.picked || raw("&nbsp;")}</p>
      <button type="button" class="pt-main" data-pt="pick" ${S.names.length ? "" : raw("disabled")}>${T("Pick", "Elegir")}</button>
      <label for="ptNames">${T("First names or nicknames, one on each line", "Nombres o apodos, uno en cada línea")}</label><textarea id="ptNames" rows="4" data-pt-names data-nsr-ignore>${S.names.join("\n")}</textarea>
      <p>${T("The list stays in this tab and is gone when you close it.", "La lista queda en esta pestaña y desaparece al cerrarla.")}</p>`;
  if (S.panel === "teams")
    return html`<h2 tabindex="-1">${T("Team points", "Puntos por equipo")}</h2>${close}${
      S.board
        ? html`<ul class="pt-teams">${Object.entries(S.board.totals).map(([id, n]) => html`<li><button type="button" data-pt-team="${id}" aria-label="${say(`${TEAMS[id].name[0]}: ${n}. Add a point`, `${TEAMS[id].name[1]}: ${n}. Sumar un punto`)}">${shape(id)}<span>${T(...TEAMS[id].name)}</span><b>${n}</b></button></li>`)}</ul>
          <div class="pt-row"><button type="button" data-pt="undo" ${S.board.log.length ? "" : raw("disabled")}>${T("Take back the last tap", "Deshacer el último toque")}</button><button type="button" data-pt="teams-off">${T("Turn off", "Apagar")}</button></div>`
        : html`<p>${T("Off. Turn it on for this lesson when you want teams. Points only go up.", "Apagado. Actívelo en esta lección cuando quiera equipos. Los puntos solo suben.")}</p><div class="pt-row">${[2, 3, 4].map((n) => html`<button type="button" data-pt-board="${n}">${T(`${n} teams`, `${n} equipos`)}</button>`)}</div>`
    }`;
  return "";
}

const HTML = () => {
  const { T, S: say } = S.I;
  const on = isPresenting();
  const tool = (name, ic, label, attrs = "") => html`<button type="button" data-pt="${name}" ${raw(attrs)}>${icon(ic)}<span>${label}</span></button>`;
  const panel = (name) => `aria-expanded="${String(S.panel === name)}"`;
  return html`${S.panel ? html`<section class="pt-panel" aria-label="${say("Tool", "Herramienta")}">${panelHTML()}</section>` : ""}
    <div class="pt-bar"><button type="button" class="pt-toggle" data-pt="toggle" aria-expanded="${String(S.open)}" aria-label="${S.open ? say("Close presenter tools", "Cerrar las herramientas de presentación") : say("Presenter tools", "Herramientas de presentación")}">${icon(S.open ? "close" : "settings")}</button>
      ${S.open
        ? html`<div class="pt-tools" role="toolbar" aria-label="${say("Presenter tools", "Herramientas de presentación")}">
            ${on ? html`<button type="button" data-present="smaller" aria-label="${say("Smaller text", "Texto más pequeño")}"><b aria-hidden="true">A−</b></button><button type="button" data-present="larger" aria-label="${say("Larger text", "Texto más grande")}"><b aria-hidden="true">A+</b></button>` : ""}
            <button type="button" data-present="${on ? "off" : "on"}" aria-pressed="${String(on)}">${icon("launch")}<span>${on ? T("Stop projecting", "Dejar de proyectar") : T("Project", "Proyectar")}</span></button>
            ${on ? html`<button type="button" data-present="fullscreen">${icon("external")}<span>${T("Full screen", "Pantalla completa")}</span></button>` : ""}
            ${tool("timer", "clock", T("Timer", "Temporizador"), panel("timer"))}${tool("names", "user", T("Pick a name", "Elegir un nombre"), panel("names"))}${tool("teams", "flag", T("Teams", "Equipos"), panel("teams"))}
            ${tool("freeze", S.frozen ? "sparkle" : "lock", S.frozen ? T("Reveal answers", "Mostrar respuestas") : T("Freeze answers", "Ocultar respuestas"), `aria-pressed="${String(S.frozen)}"`)}
            ${tool("move", "arrow-right", T("Move", "Mover"))}</div>`
        : html`${S.frozen ? html`<button type="button" class="pt-chip" data-pt="freeze">${icon("sparkle")}${T("Reveal answers", "Mostrar respuestas")}</button>` : ""}`}
      <span class="pt-timer" data-pt-timer ${S.timer ? "" : raw("hidden")}>${timerHTML("pt-disc")}</span></div>`;
};

function draw(focus = "") {
  if (!box) return;
  const active = box.contains(document.activeElement) ? document.activeElement : null;
  const key = active && [...active.attributes].find((a) => /^data-(pt|present)/.test(a.name));
  box.innerHTML = toHtml(HTML());
  box.classList.toggle("is-open", S.open);
  place();
  paint();
  const sel = focus || (key ? `[${key.name}="${CSS.escape(key.value)}"]` : "");
  if (sel) (box.querySelector(`${sel}:not([disabled])`) || box.querySelector("h2") || box.querySelector(".pt-toggle")).focus({ preventScroll: true });
}

/** Puts the toolkit in the teacher's corner, or in a free one when the page's main button is there. */
function place() {
  const bar = box.querySelector(".pt-bar").getBoundingClientRect();
  const busy = [...document.querySelectorAll("#app :is(.btn-primary, [data-check], [type=submit], .lv-main)")].filter((el) => el.checkVisibility?.() !== false).map((el) => el.getBoundingClientRect());
  const header = document.querySelector(".lab-top");
  const top = header && getComputedStyle(header).position === "sticky" && !isPresenting() ? header.getBoundingClientRect().bottom : 0;
  box.style.setProperty("--pt-top", `${Math.max(0, top)}px`);
  box.dataset.corner = freeCorner(S.corner, bar, { width: doc.clientWidth, height: innerHeight, top: Math.max(0, top) }, busy);
}

function paint() {
  const now = Date.now();
  const timer = S.left ? { endsAt: now + S.left, total: S.timer.total } : S.timer;
  const left = paintTimer(box, timer, now);
  if (S.timer && !S.left && !left && !S.timer.rang) {
    S.timer.rang = true;
    playSound("time");
    announce(S.I.S("Time is up.", "Se acabó el tiempo."));
  }
}

// ── actions ──────────────────────────────────────────────────────────────────
function setFrozen(on) {
  S.frozen = on;
  doc.toggleAttribute("data-answers-frozen", on);
  announce(on ? S.I.S("Answers are hidden until you press Reveal answers.", "Las respuestas quedan ocultas hasta que pulse Mostrar respuestas.") : S.I.S("Answers are showing.", "Ya se ven las respuestas."), { toast: false });
  if (!on) for (const el of document.querySelectorAll("#app :is([class*=feedback], .is-right, .is-correct)")) animate(el, [{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }], { time: "reveal" });
}

async function pick() {
  const result = pickName(S.names, S.called);
  Object.assign(S, { called: result.called, picked: result.name });
  const el = box.querySelector("[data-pt-picked]");
  if (motionOK() && S.names.length > 2) {
    // Screen readers hear only the final name: the shuffle is drawn on a copy they cannot see.
    const roll = Object.assign(document.createElement("span"), { className: "pt-roll" });
    roll.setAttribute("aria-hidden", "true");
    el.replaceChildren(roll);
    for (let i = 0; i < 9; i++) {
      roll.textContent = S.names[(i * 7 + 3) % S.names.length];
      await new Promise((r) => setTimeout(r, 50 + i * 12));
      if (!el.isConnected) return;
    }
  }
  el.textContent = result.name;
  animate(el, [{ transform: "scale(.7)" }, { transform: "scale(1.12)", offset: 0.6 }, { transform: "none" }], { ease: "spring" });
}

const ACTIONS = {
  toggle() {
    S.open = !S.open;
    S.panel = "";
    draw(".pt-toggle");
    if (S.open) animate(box.querySelector(".pt-tools"), [{ opacity: 0, transform: "scale(.9)" }, { opacity: 1, transform: "none" }], { ease: "spring" });
  },
  "close-panel"() {
    const from = S.panel;
    S.panel = "";
    draw(`[data-pt="${from}"]`);
  },
  freeze() {
    setFrozen(!S.frozen);
    draw(S.frozen || S.open ? '[data-pt="freeze"]' : ".pt-toggle");
  },
  move() {
    S.corner = CORNERS[(CORNERS.indexOf(S.corner) + 1) % CORNERS.length];
    write(localStorage, CORNER_KEY, S.corner);
    draw('[data-pt="move"]');
  },
  pause() {
    if (S.left) Object.assign(S, { timer: { ...S.timer, endsAt: Date.now() + S.left }, left: 0 });
    else S.left = Math.max(1, S.timer.endsAt - Date.now());
    draw();
  },
  stop() {
    Object.assign(S, { timer: null, left: 0 });
    draw("[data-pt-minutes]");
  },
  sound() {
    setSound(!soundOn());
    draw();
  },
  pick: () => void pick(),
  undo() {
    S.board = undo(S.board);
    draw();
  },
  "teams-off"() {
    S.board = null;
    draw("h2");
  },
};

function onClick(e) {
  const t = e.target.closest("button");
  if (!t) return;
  const d = t.dataset;
  if (d.ptMinutes) {
    const total = Number(d.ptMinutes) * 60;
    Object.assign(S, { timer: { total, endsAt: Date.now() + total * 1000 }, left: 0 });
    draw();
  } else if (d.ptBoard) {
    S.board = newBoard(Number(d.ptBoard));
    draw("[data-pt-team]");
  } else if (d.ptTeam) {
    S.board = addPoint(S.board, d.ptTeam);
    draw();
    playSound("tile");
    const b = box.querySelector(`[data-pt-team="${d.ptTeam}"] b`);
    animate(b, [{ transform: "scale(1.7)" }, { transform: "none" }], { ease: "spring" });
    announce(`${S.I.S(...TEAMS[d.ptTeam].name)}: ${b.textContent}`, { toast: false });
  } else if (ACTIONS[d.pt]) ACTIONS[d.pt]();
  else if (d.pt) {
    S.panel = S.panel === d.pt ? "" : d.pt;
    if (S.panel === "names" && !S.names.length) S.names = parseNames(rosterNames().join("\n"));
    draw(S.panel ? "h2" : `[data-pt="${d.pt}"]`);
  }
}

// ── mounting ─────────────────────────────────────────────────────────────────
export async function showToolkit(I) {
  S.I = I;
  if (box) {
    draw();
    return;
  }
  applyTokens();
  await Promise.all(["present.css", "presenter.css", "live-class.css"].map(ensureStylesheet));
  if (box) return;
  const corner = read(localStorage, CORNER_KEY);
  S.corner = CORNERS.includes(corner) ? corner : CORNERS[0];
  S.names = parseNames((safeJson(read(sessionStorage, NAMES_KEY), null) || []).join("\n"));
  box = Object.assign(document.createElement("aside"), { className: "pt no-print" });
  box.setAttribute("aria-label", I.S("Presenter tools", "Herramientas de presentación"));
  box.addEventListener("click", onClick);
  box.addEventListener("input", (e) => {
    if (!e.target.matches("[data-pt-names]")) return;
    S.names = parseNames(e.target.value);
    S.called = [];
    write(sessionStorage, NAMES_KEY, JSON.stringify(S.names));
    box.querySelector('[data-pt="pick"]').disabled = !S.names.length;
  });
  box.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !S.open) return;
    e.stopPropagation();
    ACTIONS[S.panel ? "close-panel" : "toggle"]();
  });
  document.body.append(box);
  doc.setAttribute("data-presenter-tools", "");
  draw();
  tick = setInterval(() => S.timer && paint(), 250);
  let wait = 0;
  const later = () => {
    clearTimeout(wait);
    wait = setTimeout(() => box && place(), 120);
  };
  addEventListener("scroll", later, { passive: true });
  addEventListener("resize", later);
  // Projecting starts and stops in src/present-mode.js (its button, Escape, or a new page).
  new MutationObserver(() => draw(box?.contains(document.activeElement) || isPresenting() && S.open ? `[data-present="${isPresenting() ? "off" : "on"}"]` : "")).observe(doc, { attributes: true, attributeFilter: ["data-present"] });
}

export function hideToolkit() {
  clearInterval(tick);
  if (S.frozen) setFrozen(false);
  box?.remove();
  box = null;
  Object.assign(S, { open: false, panel: "", timer: null, left: 0 });
  doc.removeAttribute("data-presenter-tools");
}
