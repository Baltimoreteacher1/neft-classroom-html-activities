// Lantern Harbor (K to Grade 3 first, also open to 3-5 and 6-8). The lighthouse beam is on one thing in the harbor.
// The student builds a radio call to Captain Pip from word tiles ("the big red boat under the bridge"). Pip's crane
// lifts whatever the WORDS describe: exactly the lighted thing lights a festival lantern; a call that fits a different
// thing lifts the wrong cargo and a spark goes out; a call that fits several things makes Pip ask for more words.
// Three sparks a night: lose them all and the fog rolls in, the night's lanterns go dark and the night starts again
// on a new harbor (lanterns from earlier nights stay lit). A Clear Call star rewards using just enough words.
//
// Every outcome is decided by lantern-harbor-logic.js from the words alone; the 3D scene (lantern-harbor-scene.js)
// and the flat picture view only show it. No timer anywhere. State is plain JSON, so a reload resumes the same call.
//
// Help levels (support keys A, B, C, labelled Starter, Core, Stretch in the registry):
//   Starter: picture tiles with Spanish draft glosses, tile words are read aloud, things that fit the call glow, 3 hints.
//   Core:    word tiles, the count of things that fit the call is shown, 2 hints.
//   Stretch: tiles stay in the order tapped and English word order counts; a call that fits several things costs a
//            spark; no preview; 1 hint. Hints name the KIND of word Pip needs, never the word.
import { ensureStylesheet, html } from "../util.js";
import { icon, raw } from "./engine.js";
import * as L from "./lantern-harbor-logic.js";

const LEVELS = ["A", "B", "C"];
const lvOf = (env) => (LEVELS.includes(env.support) ? env.support : "A");
const HINTS = { A: 3, B: 2, C: 1 };
const LIT_TOTAL = L.NIGHTS * L.CALLS_PER_NIGHT;
const inBrowser = () => typeof window !== "undefined" && typeof window.document?.createElement === "function";

// ── optional browser-only helpers (sound, speech): loaded lazily so the rules run in Node tests too ─────────────
let SE = null;
let SPEECH = null;
if (inBrowser()) {
  import("../game-core/SoundEngine.js").then((m) => { SE = m.SoundEngine; }).catch(() => {});
  import("../speech.js").then((m) => { SPEECH = m; }).catch(() => {});
}
const sfx = (name) => { try { SE?.unlock?.(); SE?.[name]?.(); } catch {} };
const NARR_KEY = "lanternHarbor:narration";
function narrationOn(lv) {
  try {
    const v = localStorage.getItem(NARR_KEY);
    if (v === "on") return true;
    if (v === "off") return false;
  } catch {}
  return lv === "A";
}
function say(text) {
  try { if (SPEECH?.canSpeak?.()) SPEECH.speak(text, { lang: "en-US", persona: "narrator" }); } catch {}
}

// ── word lists for this band ────────────────────────────────────────────────────────────────────────────────────
const LIST = { size: "sizes", color: "colors", kind: "kinds", mark: "marks", place: "places" };
const tilesFor = (band) => {
  const cfg = L.BANDS[L.bandOf(band)];
  return cfg.cats.map((cat) => ({ cat, vals: cfg[LIST[cat]].filter(Boolean) }));
};
const wishOf = (s) => s.h.harbor.find((t) => t.id === s.h.wishId);
const T2 = (I, pair) => I.T(pair[0], pair[1]);
const S2 = (I, pair) => I.S(pair[0], pair[1]);

// ── small pictures (flat view, wish card and Starter tiles). Original, drawn here. ───────────────────────────────
const HEX = { red: "#d9483b", blue: "#2f6db5", yellow: "#f2c15b", green: "#3c9a5a" };
function thingSVG(t, { px = 56 } = {}) {
  const c = HEX[t.color] || "#8e9aa3";
  const s = t.size === "small" ? 0.66 : 1;
  const body = {
    boat: `<path d="M8 38h48l-7 11H15z" fill="${c}"/><path d="M31 9v29" stroke="#5e3b26" stroke-width="2.5"/><path d="M33 11l15 23H33z" fill="#f7f4ec" stroke="#17324d" stroke-width="1"/>`,
    fish: `<ellipse cx="30" cy="34" rx="18" ry="11" fill="${c}"/><path d="M47 34l11-9v18z" fill="${c}"/><circle cx="21" cy="31" r="2.4" fill="#111a24"/>`,
    duck: `<ellipse cx="32" cy="40" rx="18" ry="11" fill="${c}"/><circle cx="20" cy="24" r="9" fill="${c}"/><path d="M11 24l-8 2 8 3z" fill="#e0962c"/><circle cx="18" cy="22" r="1.8" fill="#111a24"/>`,
    ball: `<circle cx="32" cy="34" r="16" fill="${c}"/><path d="M20 26q12 8 24 0" stroke="#ffffff" stroke-opacity=".35" stroke-width="3" fill="none"/>`,
    star: `<path d="M32 14l5.5 11.5 12.5 1.6-9.2 8.7 2.4 12.4L32 42.3 20.8 48.2l2.4-12.4-9.2-8.7 12.5-1.6z" fill="${c}"/>`,
  }[t.kind] || "";
  const mark = t.mark === "flag"
    ? `<path d="M44 6v18" stroke="#5e3b26" stroke-width="2"/><path d="M44 6l11 4-11 4z" fill="#fffdf8" stroke="#17324d" stroke-width=".8"/>`
    : t.mark === "stripes"
      ? `<path d="M14 30h36M14 38h36" stroke="#fffdf8" stroke-width="3.2" stroke-linecap="round" opacity=".95"/>`
      : "";
  return `<svg class="lh-pic" viewBox="0 0 64 56" width="${px}" height="${Math.round(px * 0.875)}" aria-hidden="true" focusable="false"><g transform="translate(${32 - 32 * s} ${54 - 54 * s}) scale(${s})">${body}${mark}</g></svg>`;
}
const PLACE_PIC = {
  water: `<path d="M2 14q6-6 12 0t12 0 12 0 12 0" stroke="#1fa6a2" stroke-width="3" fill="none"/>`,
  dock: `<path d="M2 10h46v6H2z" fill="#8a5a3b"/><path d="M8 16v6M24 16v6M40 16v6" stroke="#5e3b26" stroke-width="3"/>`,
  bridge: `<path d="M2 20V8h46v12h-6a17 12 0 0 0-34 0z" fill="#8e9aa3"/>`,
  rock: `<path d="M12 22l4-12 12-4 10 8 2 8z" fill="#8e9aa3"/>`,
  rocks: `<path d="M2 22l3-9 8-3 7 7 1 5zM30 22l3-9 8-3 7 7 1 5z" fill="#8e9aa3"/>`,
};
const placeSVG = (p) => `<svg class="lh-place-pic" viewBox="0 0 50 26" width="44" height="23" aria-hidden="true" focusable="false">${PLACE_PIC[p] || ""}</svg>`;
const tilePic = (cat, val) => {
  if (cat === "color") return `<span class="lh-swatch" style="background:${HEX[val]}" aria-hidden="true"></span>`;
  if (cat === "kind") return thingSVG({ kind: val, color: "blue", size: "big" }, { px: 30 });
  if (cat === "size") return thingSVG({ kind: "ball", color: "yellow", size: val }, { px: 30 });
  if (cat === "mark") return thingSVG({ kind: "ball", color: "green", size: "big", mark: val }, { px: 30 });
  if (cat === "place") return placeSVG(val);
  return "";
};

// ── text ────────────────────────────────────────────────────────────────────────────────────────────────────────
const STORY = [
  ["Tonight the Festival of Lights begins. Captain Pip's crane can lift anything in the harbor, but Pip cannot see the lighthouse beam. You can. Call Pip on the radio and say exactly which thing the beam is on. Each thing Pip brings to the lighthouse becomes a festival lantern.",
    "Esta noche empieza el Festival de las Luces. La grúa de la capitana Pip puede levantar cualquier cosa del puerto, pero Pip no ve el rayo del faro. Tú sí. Llama a Pip por radio y di exactamente sobre qué cosa está el rayo. Cada cosa que Pip lleva al faro se convierte en un farol de la fiesta."],
  ["Night two. More boats came for the festival, and some of them look alike. Pip needs more words now.",
    "Segunda noche. Llegaron más barcos para la fiesta y algunos se parecen. Ahora Pip necesita más palabras."],
  ["The last night. The harbor is full. Use just enough words so Pip finds the right one the first time.",
    "La última noche. El puerto está lleno. Usa las palabras justas para que Pip encuentre la correcta a la primera."],
];
const catName = (I, cat) => T2(I, L.CAT_NAME[cat]);

function outcomeText(s, I) {
  const r = s.last;
  if (!r) return "";
  const call = r.call ? `“${r.call}”` : "";
  switch (r.type) {
    case "deliver":
      return r.clear
        ? I.T(`Pip lifts the right one to the lighthouse. A lantern lights! Clear call: you used just enough words.`, `Pip lleva la cosa correcta al faro. ¡Se enciende un farol! Llamada clara: usaste las palabras justas.`)
        : I.T(`Pip lifts the right one to the lighthouse. A lantern lights! Next time, see if fewer words can do it.`, `Pip lleva la cosa correcta al faro. ¡Se enciende un farol! La próxima vez, mira si te bastan menos palabras.`);
    case "many":
      return I.T(`${r.n} things fit ${call}. Pip can't tell which one you mean. Add a word.${r.cost ? " A spark went out." : ""}`, `${r.n} cosas encajan con ${call}. Pip no sabe cuál quieres. Añade una palabra.${r.cost ? " Se apagó una chispa." : ""}`);
    case "wrong":
      return I.T(`Pip lifted the ${r.thing}. That is not the lighted one, so a spark went out. Look at the beam again.`, `Pip levantó: ${r.thingEs}. No es la cosa iluminada, así que se apagó una chispa. Mira el rayo otra vez.`);
    case "none":
      return I.T(`Nothing in the harbor fits ${call}. Check your words. No spark lost.`, `Nada del puerto encaja con ${call}. Revisa tus palabras. No perdiste ninguna chispa.`);
    case "order":
      return I.T(`In English, the ${catName(I, r.before)} goes before the ${catName(I, r.after)}. Tap Clear and build it again. No spark lost.`, `En inglés, la ${catName(I, r.before)} va antes que la ${catName(I, r.after)}. Toca Borrar y vuelve a armarla. No perdiste ninguna chispa.`);
    case "empty":
      return I.T("Tap some words to build your call first.", "Primero toca algunas palabras para armar tu llamada.");
    case "nohint":
      return I.T("Pip has no more help tonight. You can do it!", "Pip ya no tiene más ayuda esta noche. ¡Tú puedes!");
    default:
      return "";
  }
}

function hintText(s, I) {
  const g = s.hint;
  if (!g) return "";
  if (g.wrong) return I.T(`One of your words does not match the lighted one. Check your ${catName(I, g.wrong)}.`, `Una de tus palabras no coincide con la cosa iluminada. Revisa tu ${catName(I, g.wrong)}.`);
  if (g.cat) return `${I.T(`Pip needs a ${catName(I, g.cat)}.`, `Pip necesita una ${catName(I, g.cat)}.`)} ${T2(I, L.CAT_HINT[g.cat])}`;
  return I.T("Your call is ready. Send it to Pip!", "Tu llamada está lista. ¡Envíasela a Pip!");
}

// ── state ───────────────────────────────────────────────────────────────────────────────────────────────────────
function newCall(s) {
  s.h = L.makeHarbor(s.band, s.night, s.call, s.seed + s.fogs * 7919 + s.night * 131);
  s.words = [];
  s.last = null;
  s.hint = null;
  s.tries = 0;
  s.hintsCall = 0;
}
function resetNight(s, env) {
  s.sparks = L.SPARKS;
  s.hintsLeft = HINTS[lvOf(env)];
  s.call = 0;
  s.litNight = 0;
  newCall(s);
}

// What a click changed, so mount() can put keyboard focus back where it belongs after the re-render.
let focusSel = "";

// ── the persistent 3D stage (kept across the host's re-renders, freed when the page leaves) ─────────────────────
let STAGE = null; // { node, ctrl, promise, lastEv, failed }
let noWebGL = false;
let labelI = null; // the last language helper, so a late 3D failure can relabel the toggle in the right language
const NO3D_LABEL = () => (labelI ? labelI.S("3D not available on this device", "3D no disponible en este equipo") : "3D not available on this device");
let webglChecked = false;
const motionOK = () => {
  try {
    if (document.documentElement.getAttribute("data-a11y-motion") === "reduce") return false;
    return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  } catch { return true; }
};
function disposeStage() {
  if (!STAGE) return;
  try { STAGE.ctrl?.dispose(); } catch {}
  STAGE.node?.remove();
  STAGE = null;
}
// The 3D view failed after the page was drawn: show the picture view and turn the toggle off to match.
function markFlat() {
  try {
    document.querySelector(".lh-world")?.classList.add("is-flat");
    const b = document.querySelector("[data-lh-flat]");
    if (b) { b.disabled = true; b.removeAttribute("aria-pressed"); const t = b.querySelector("span"); if (t) t.textContent = NO3D_LABEL(); }
  } catch {}
}
function webglPossible() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

export default {
  id: "lantern-harbor",

  init(env) {
    const band = L.bandOf(env.band);
    const s = {
      v: 1, band, seed: Math.floor(env.rng() * 1e6) + 1,
      nights: env.count(L.NIGHTS, 1), night: 0, call: 0, fogs: 0,
      sparks: L.SPARKS, hintsLeft: HINTS[lvOf(env)], lit: 0, litNight: 0, clears: 0,
      phase: "story", ev: 0, flat: false,
      h: null, words: [], last: null, hint: null, tries: 0, hintsCall: 0,
    };
    newCall(s);
    return s;
  },

  done: (s) => s.phase === "finished",
  progress: (s) => ({ done: s.night * L.CALLS_PER_NIGHT + s.litNight, total: s.nights * L.CALLS_PER_NIGHT }),

  view(s, env) {
    const I = env.I;
    labelI = I;
    const lv = lvOf(env);
    const cfg = L.BANDS[s.band];
    const wish = wishOf(s);
    const fit = s.words.length ? L.matches(s.h.harbor, s.words) : [];
    const callEn = L.callText(s.words, "en");
    const narr = narrationOn(lv);
    // Check once, before the first paint, so the view toggle never offers a 3D view this device can't draw.
    if (!webglChecked && typeof document !== "undefined") { webglChecked = true; if (!webglPossible()) noWebGL = true; }
    const flat = s.flat || noWebGL;
    const total = s.nights * L.CALLS_PER_NIGHT;

    const sparks = html`<span class="lh-sparks" role="img" aria-label="${I.S(`${s.sparks} of ${L.SPARKS} sparks left`, `Quedan ${s.sparks} de ${L.SPARKS} chispas`)}">${[0, 1, 2].map((i) => html`<span class="lh-spark${i < s.sparks ? " is-on" : ""}" aria-hidden="true"></span>`)}</span>`;
    const lanterns = html`<span class="lh-lanterns" role="img" aria-label="${I.S(`${s.lit} of ${total} lanterns lit`, `${s.lit} de ${total} faroles encendidos`)}">${Array.from({ length: total }, (_, i) => html`<span class="lh-lantern${i < s.lit ? " is-lit" : ""}" aria-hidden="true"></span>`)}</span>`;
    const hud = html`<div class="lh-hud">
      <p class="lh-night"><strong>${I.T(`Night ${s.night + 1} of ${s.nights}`, `Noche ${s.night + 1} de ${s.nights}`)}</strong>${s.phase === "call" ? html` · ${I.T(`Call ${s.call + 1} of ${L.CALLS_PER_NIGHT}`, `Llamada ${s.call + 1} de ${L.CALLS_PER_NIGHT}`)}` : ""}</p>
      ${lanterns}${sparks}
      <div class="lh-toggles">
        ${noWebGL
          ? html`<button type="button" class="lh-toggle" data-lh-flat disabled>${icon("grid")}<span>${I.T("3D not available on this device", "3D no disponible en este equipo")}</span></button>`
          : html`<button type="button" class="lh-toggle" data-lh-flat aria-pressed="${flat}">${icon(flat ? "worlds" : "grid")}<span>${flat ? I.T("3D view", "Vista 3D") : I.T("Picture view", "Vista de imágenes")}</span></button>`}
        <button type="button" class="lh-toggle" data-lh-narr aria-pressed="${narr}">${icon("listening")}<span>${I.T("Pip's voice", "Voz de Pip")}: ${narr ? I.T("on", "sí") : I.T("off", "no")}</span></button>
      </div>
    </div>`;

    // The harbor as pictures, grouped by place. With 3D on it is the screen-reader view; with 3D off it is the view.
    const places = cfg.places.filter((p) => s.h.harbor.some((t) => t.place === p));
    const flatView = html`<div class="lh-flat">
      <h3 class="lh-sr">${I.T("What is in the harbor", "Qué hay en el puerto")}</h3>
      ${places.map((p) => html`<section class="lh-place"><h4 class="lh-place-h">${raw(placeSVG(p))}<span class="lh-sr">${S2(I, L.WORDS.place[p])}</span></h4>
        <ul class="lh-things">${s.h.harbor.filter((t) => t.place === p).map((t) => {
          const isWish = t.id === s.h.wishId && s.phase !== "delivered";
          const glow = lv === "A" && s.phase === "call" && fit.some((x) => x.id === t.id);
          return html`<li class="lh-thing${isWish ? " is-wish" : ""}${glow ? " is-fit" : ""}" data-lh-thing="${t.id}">${raw(thingSVG(t))}<span class="lh-sr">${I.S(L.describe(t, "en"), L.describe(t, "es"))}${isWish ? I.S(". The beam is on this one.", ". El rayo está sobre esta.") : ""}${glow ? I.S(" Fits your call.", " Encaja con tu llamada.") : ""}</span></li>`;
        })}</ul></section>`)}
    </div>`;
    const world = html`<div class="lh-world${flat ? " is-flat" : ""}"><div class="lh-3d-slot" data-lh-3d></div>${flatView}</div>`;

    let panel;
    if (s.phase === "story") {
      panel = html`<div class="lh-panel lh-story">
        <h2 class="lh-title" tabindex="-1" data-lh-focus>${I.T("The Festival of Lights", "El Festival de las Luces")}</h2>
        <p class="lh-tale">${T2(I, STORY[0])}</p>
        <ul class="lh-howto">
          <li>${I.T("The lighthouse beam shows the thing to bring.", "El rayo del faro muestra la cosa que hay que traer.")}</li>
          <li>${I.T("Tap words to build your call, then send it.", "Toca palabras para armar tu llamada y envíala.")}</li>
          <li>${I.T("A wrong thing costs a spark. No sparks left: the fog comes and the night starts again.", "Una cosa equivocada cuesta una chispa. Sin chispas llega la niebla y la noche empieza de nuevo.")}</li>
        </ul>
        <div class="gs-actions"><button type="button" class="btn btn-primary btn-big" data-lh-start>${icon("play")}${I.T("Start the festival", "Empezar la fiesta")}</button></div>
      </div>`;
    } else if (s.phase === "call") {
      const tiles = tilesFor(s.band).map(({ cat, vals }) => html`<fieldset class="lh-group lh-group-${cat}"><legend>${catName(I, cat)}</legend>
        <div class="lh-tiles">${vals.map((val) => {
          const on = s.words.some((w) => w.cat === cat && w.val === val);
          const [en, es] = L.WORDS[cat][val];
          return html`<button type="button" class="lh-tile${on ? " is-on" : ""}" data-lh-word="${cat}:${val}" aria-pressed="${on}" lang="en">${lv !== "C" ? raw(tilePic(cat, val)) : ""}<span class="lh-tile-w">${en}</span>${lv === "A" ? html`<span class="lh-gloss" lang="es">${es}</span>` : ""}</button>`;
        })}</div></fieldset>`);
      const preview = !s.words.length ? "" : lv === "A"
        ? html`<p class="lh-preview">${I.T(fit.length === 1 ? "1 thing glows: it fits your call." : `${fit.length} things glow: they fit your call.`, fit.length === 1 ? "Brilla 1 cosa: encaja con tu llamada." : `Brillan ${fit.length} cosas: encajan con tu llamada.`)}</p>`
        : lv === "B" ? html`<p class="lh-preview">${I.T(fit.length === 1 ? "1 thing fits your call." : `${fit.length} things fit your call.`, fit.length === 1 ? "1 cosa encaja con tu llamada." : `${fit.length} cosas encajan con tu llamada.`)}</p>` : "";
      panel = html`<div class="lh-panel lh-call">
        <div class="lh-wish">
          <div class="lh-wish-pic">${raw(thingSVG(wish, { px: 72 }))}</div>
          <div><p class="lh-label">${I.T("The beam is on this one", "El rayo está sobre esta")}</p>
          <p class="lh-pip">${I.T("Pip: “Which one should I lift? Tell me so I pick the right one.”", "Pip: “¿Cuál levanto? Dímelo para elegir la correcta.”")}</p></div>
        </div>
        <div class="lh-radio">
          <p class="lh-label" id="lh-call-l">${I.T("Your radio call", "Tu llamada por radio")}</p>
          <p class="lh-callline" aria-labelledby="lh-call-l" role="status" aria-live="polite" lang="en">${s.words.length ? callEn : I.T("Tap words below.", "Toca palabras abajo.")}</p>
          ${lv === "A" && s.words.length ? html`<p class="lh-gloss-line" lang="es">${I.T("", `(${L.callText(s.words, "es")})`)}</p>` : ""}
          ${preview}
          <div class="lh-actions">
            <button type="button" class="btn btn-primary btn-big lh-send" data-lh-send>${icon("arrow-right")}${I.T("Send to Pip", "Enviar a Pip")}</button>
            <button type="button" class="btn" data-lh-say ${s.words.length ? "" : "disabled"}>${icon("listening")}${I.T("Hear my call", "Oír mi llamada")}</button>
            <button type="button" class="btn" data-lh-clear ${s.words.length ? "" : "disabled"}>${icon("x")}${I.T("Clear", "Borrar")}</button>
            <button type="button" class="btn" data-lh-hint>${icon("help")}${I.T(`Ask Pip (${s.hintsLeft} left)`, `Pedir ayuda (quedan ${s.hintsLeft})`)}</button>
          </div>
        </div>
        ${lv === "C" ? html`<p class="lh-rule fine">${I.T("Stretch: tiles stay in the order you tap them. English order: size, color, thing, then “with…” or a place.", "Reto: las fichas quedan en el orden en que las tocas. Orden en inglés: tamaño, color, cosa y luego “with…” o un lugar.")}</p>` : ""}
        <div class="lh-feedback" role="status" aria-live="polite">${s.last ? html`<p class="lh-out lh-out-${s.last.type}">${outcomeText(s, I)}</p>` : ""}${s.hint ? html`<p class="lh-hint">${icon("help")}${hintText(s, I)}</p>` : ""}</div>
        <div class="lh-board">${tiles}</div>
      </div>`;
    } else if (s.phase === "delivered") {
      panel = html`<div class="lh-panel lh-won">
        <h2 class="lh-title" tabindex="-1" data-lh-focus>${s.last?.clear ? I.T("Clear call! A lantern lights.", "¡Llamada clara! Se enciende un farol.") : I.T("A lantern lights!", "¡Se enciende un farol!")}</h2>
        <p class="lh-callline" lang="en">${s.last?.call || ""}</p>
        <p class="lh-out lh-out-deliver" role="status">${outcomeText(s, I)}</p>
        <div class="gs-actions"><button type="button" class="btn btn-primary btn-big" data-lh-next>${icon("arrow-right")}${s.call + 1 >= L.CALLS_PER_NIGHT ? I.T("Finish the night", "Terminar la noche") : I.T("Next call", "Siguiente llamada")}</button></div>
      </div>`;
    } else if (s.phase === "nightEnd") {
      const last = s.night + 1 >= s.nights;
      panel = html`<div class="lh-panel lh-night-end">
        <h2 class="lh-title" tabindex="-1" data-lh-focus>${I.T(`Night ${s.night + 1} is bright!`, `¡La noche ${s.night + 1} brilla!`)}</h2>
        <p>${I.T(`${s.lit} lanterns are lit. Clear calls so far: ${s.clears}.`, `Hay ${s.lit} faroles encendidos. Llamadas claras hasta ahora: ${s.clears}.`)}</p>
        ${last ? "" : html`<p class="lh-tale">${T2(I, STORY[Math.min(2, s.night + 1)])}</p>`}
        <div class="gs-actions"><button type="button" class="btn btn-primary btn-big" data-lh-night>${icon("arrow-right")}${last ? I.T("See the festival", "Ver la fiesta") : I.T("Start the next night", "Empezar la siguiente noche")}</button></div>
      </div>`;
    } else if (s.phase === "fog") {
      panel = html`<div class="lh-panel lh-fog">
        <h2 class="lh-title" tabindex="-1" data-lh-focus>${I.T("The fog rolled in", "Llegó la niebla")}</h2>
        <p>${I.T("All three sparks went out, so tonight's lanterns went dark. Lanterns from earlier nights still shine. The harbor will look different this time.", "Se apagaron las tres chispas, así que los faroles de esta noche se apagaron. Los de noches anteriores siguen brillando. Esta vez el puerto será distinto.")}</p>
        <p class="fine">${I.T("Tip: before you send, check that your words fit only the lighted one.", "Consejo: antes de enviar, revisa que tus palabras solo encajen con la cosa iluminada.")}</p>
        <div class="gs-actions"><button type="button" class="btn btn-primary btn-big" data-lh-retry>${icon("retry")}${I.T("Try the night again", "Intentar la noche otra vez")}</button></div>
      </div>`;
    } else {
      panel = html`<div class="lh-panel"><p role="status">${I.T("The festival is lit. Well done!", "La fiesta está iluminada. ¡Muy bien!")}</p></div>`;
    }

    return html`<section class="lh lh-band-${s.band} lh-lv-${lv}" data-mechanic="describe-to-deliver" data-lh-phase="${s.phase}" aria-label="${I.S("Lantern Harbor", "Puerto de los faroles")}">
      ${hud}
      <div class="lh-main">${world}${panel}</div>
      ${lv === "A" ? html`<p class="lh-draft fine">${I.T("Spanish words are an unreviewed draft.", "Las palabras en español son un borrador sin revisar.")}</p>` : ""}
    </section>`;
  },

  click(el, s, env) {
    const b = el.closest?.("button");
    if (!b || b.disabled) return false;
    const d = b.dataset || {};
    const lv = lvOf(env);
    const has = (a) => b.hasAttribute?.(a);
    const I = env.I;
    if (has("data-lh-flat")) { s.flat = !s.flat; focusSel = "[data-lh-flat]"; return true; }
    if (has("data-lh-narr")) {
      const next = !narrationOn(lv);
      try { localStorage.setItem(NARR_KEY, next ? "on" : "off"); } catch {}
      if (!next) try { SPEECH?.stop?.(); } catch {}
      focusSel = "[data-lh-narr]";
      return true;
    }
    if (has("data-lh-say")) { say(L.callText(s.words, "en")); return false; }
    if (has("data-lh-start")) {
      s.phase = "call"; focusSel = ".lh-tile";
      if (narrationOn(lv)) say("Which one should I lift? Tell me so I pick the right one.");
      return true;
    }
    if (has("data-lh-next")) {
      s.call += 1;
      if (s.call >= L.CALLS_PER_NIGHT) { s.phase = "nightEnd"; sfx("playWaveComplete"); focusSel = "[data-lh-focus]"; }
      else { newCall(s); s.phase = "call"; focusSel = ".lh-tile"; }
      return true;
    }
    if (has("data-lh-night")) {
      s.night += 1;
      if (s.night >= s.nights) { s.night = s.nights - 1; s.phase = "finished"; sfx("playVictory"); return true; }
      resetNight(s, env);
      s.phase = "call"; focusSel = ".lh-tile";
      return true;
    }
    if (has("data-lh-retry")) {
      s.fogs += 1;
      s.lit -= s.litNight;
      resetNight(s, env);
      s.phase = "call"; focusSel = ".lh-tile"; sfx("playRecovery");
      return true;
    }
    if (s.phase !== "call") return false;
    if (d.lhWord) {
      const [cat, val] = String(d.lhWord).split(":");
      if (!L.WORDS[cat]?.[val]) return false;
      const was = s.words.length;
      s.words = L.addWord(s.words, cat, val, { ordered: lv === "C" });
      s.last = null;
      sfx("playClick");
      if (lv === "A" && s.words.length > was) say(L.WORDS[cat][val][0]);
      focusSel = `[data-lh-word="${cat}:${val}"]`;
      return true;
    }
    if (has("data-lh-clear")) { s.words = []; s.last = null; focusSel = ".lh-tile"; return true; }
    if (has("data-lh-hint")) {
      if (s.hintsLeft <= 0) { s.last = { type: "nohint" }; focusSel = "[data-lh-hint]"; return true; }
      s.hintsLeft -= 1;
      s.hintsCall += 1;
      s.hint = L.missingGroup(s.h.harbor, s.h.wishId, s.words, L.BANDS[s.band].cats);
      env.use?.("hint");
      sfx("playHint");
      if (narrationOn(lv)) say(hintText(s, { T: (en) => en, S: (en) => en }));
      focusSel = "[data-lh-hint]";
      return true;
    }
    if (has("data-lh-send")) {
      focusSel = "[data-lh-send]";
      if (!s.words.length) { s.last = { type: "empty" }; return true; }
      const call = L.callText(s.words, "en");
      s.tries += 1;
      s.ev += 1;
      s.hint = null;
      if (lv === "C") {
        const order = L.orderProblem(s.words);
        if (order) { s.last = { type: "order", ...order, call }; sfx("playError"); return true; }
      }
      const r = L.judgeCall(s.h.harbor, s.h.wishId, s.words);
      if (r.type === "deliver") {
        const clear = s.words.length === s.h.fewest;
        s.lit += 1; s.litNight += 1;
        if (clear) s.clears += 1;
        s.last = { type: "deliver", ids: r.ids, clear, call };
        s.phase = "delivered";
        focusSel = "[data-lh-next]";
        env.report({ id: `n${s.night + 1}c${s.call + 1}`, skill: "Speaking", ok: true, first: s.tries === 1 && !s.hintsCall, hints: s.hintsCall, revised: s.tries > 1 });
        sfx("playCorrect");
        if (clear) sfx("playLevelUp");
      } else if (r.type === "wrong") {
        const t = s.h.harbor.find((x) => x.id === r.ids[0]);
        s.sparks -= 1;
        s.last = { type: "wrong", ids: r.ids, call, thing: L.describe(t, "en").split(", ")[0], thingEs: L.describe(t, "es").split(", ").slice(0, 3).join(" ") };
        sfx("playError");
      } else if (r.type === "many") {
        const cost = lv === "C";
        if (cost) s.sparks -= 1;
        s.last = { type: "many", ids: r.ids, n: r.ids.length, cost, call };
        sfx("playHint");
      } else {
        s.last = { type: "none", ids: [], call };
        sfx("playError");
      }
      if (s.sparks <= 0 && s.phase === "call") { s.phase = "fog"; focusSel = "[data-lh-focus]"; sfx("playGameOver"); }
      if (narrationOn(lv)) say(outcomeText(s, { T: (en) => en, S: (en) => en }));
      return true;
    }
    return false;
  },

  key(e, s) {
    // Escape clears the call; every other action is a real button, so Tab, Enter and Space already work.
    if (e.key === "Escape" && s.phase === "call" && s.words.length) { s.words = []; s.last = null; focusSel = ".lh-tile"; return true; }
    return false;
  },

  mount(root, s, env) {
    ensureStylesheet("lantern-harbor.css");
    const reduced = !motionOK();
    // keyboard focus back where the student was
    const want = focusSel && root.querySelector(focusSel);
    focusSel = "";
    if (want) try { want.focus({ preventScroll: true }); } catch {}
    const slot = root.querySelector("[data-lh-3d]");
    const worldEl = root.querySelector(".lh-world");
    if (!slot) return null;
    if (s.flat || noWebGL) {
      // flat view chosen: keep the 3D stage parked (not disposed) in case the student switches back
      return () => { setTimeout(() => { if (STAGE && !STAGE.node.isConnected && !document.querySelector(".lh")) disposeStage(); }, 0); };
    }
    if (!STAGE) {
      if (!webglPossible()) { noWebGL = true; worldEl?.classList.add("is-flat"); return null; }
      const node = document.createElement("div");
      node.className = "lh-3d";
      STAGE = { node, ctrl: null, lastEv: s.ev, promise: null };
      const st = STAGE;
      st.promise = import("./lantern-harbor-scene.js").then((m) => m.mountHarbor(node, {
        reduced,
        onFallback: () => {
          noWebGL = true;
          markFlat();
          disposeStage();
        },
      })).then((ctrl) => {
        if (STAGE !== st) { ctrl?.dispose(); return; }
        st.ctrl = ctrl;
        if (ctrl) sync(st, s, env, true);
      }).catch(() => { noWebGL = true; markFlat(); disposeStage(); });
    }
    slot.replaceWith(STAGE.node);
    worldEl?.classList.add("has-3d");
    if (STAGE.ctrl) sync(STAGE, s, env, false);
    const st = STAGE;
    return () => {
      // The host calls this before every re-render and when the page is left. If the stage is not put back on the
      // page by the next mount, the page was left: free the GPU memory and the WebGL context.
      setTimeout(() => { if (STAGE === st && !st.node.isConnected) disposeStage(); }, 0);
    };
  },

  unmount() { disposeStage(); },

  plan(s, { wrong } = {}, env) {
    if (s.phase === "story") return [{ click: "[data-lh-start]" }];
    if (s.phase === "delivered") return [{ click: "[data-lh-next]" }];
    if (s.phase === "nightEnd") return [{ click: "[data-lh-night]" }];
    if (s.phase === "fog") return [{ click: "[data-lh-retry]" }];
    if (s.phase !== "call") return [];
    const out = [];
    if (s.words.length) out.push({ click: "[data-lh-clear]" });
    const wish = wishOf(s);
    if (wrong) {
      const cat = s.h.need[0];
      const val = tilesFor(s.band).find((g) => g.cat === cat).vals.find((v) => v !== wish[cat]);
      out.push({ click: `[data-lh-word="${cat}:${val}"]` }, { click: "[data-lh-send]" });
      return out;
    }
    const need = [...s.h.need].sort((a, b) => L.CATS.indexOf(a) - L.CATS.indexOf(b));
    need.forEach((cat) => out.push({ click: `[data-lh-word="${cat}:${wish[cat]}"]` }));
    out.push({ click: "[data-lh-send]" }, { click: "[data-lh-next]" });
    return out;
  },

  validate(content) {
    const errors = [];
    for (const band of Object.keys(content.bands || {})) {
      if (!L.BANDS[band]) errors.push(`no harbor rules for band ${band}`);
      const b = content.bands[band];
      for (const cat of b.cats || []) if (!L.WORDS[cat]) errors.push(`${band}: unknown word group ${cat}`);
      try { L.makeHarbor(band, 0, 0, 7); } catch (err) { errors.push(`${band}: ${err.message}`); }
    }
    return errors;
  },
};

function sync(st, s, env, first) {
  const c = st.ctrl;
  if (!c) return;
  c.setHarbor(s.h.harbor, s.phase === "delivered" ? null : s.h.wishId, `${s.night}-${s.call}-${s.fogs}`);
  c.setLanterns(s.lit);
  c.setFog(s.sparks);
  const fit = lvOf(env) === "A" && s.phase === "call" && s.words.length ? L.matches(s.h.harbor, s.words).map((t) => t.id) : [];
  c.setGlow(fit, "teal");
  if (!first && s.ev > st.lastEv && s.last && ["deliver", "wrong", "many", "none", "order"].includes(s.last.type)) {
    c.play({ type: s.last.type, ids: s.last.ids || [] });
  }
  st.lastEv = s.ev;
}
