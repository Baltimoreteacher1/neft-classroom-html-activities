// Tidepool Twins (K to Grade 8). Low tide: sea creatures sit in a rock pool, and the gull keeps mixing up two of them
// (three at grades 3-8). The student builds a TRUE comparison sentence from word tiles that tells them apart:
// "The crab is bigger than the snail." A true sentence that tells them apart sends each creature home to its own rock
// pool and a pearl lights; a false one (reversed, wrong comparing word, "bigger" when it is smaller) lets a wave wash in
// and one of three shells is lost; a true sentence about a feature they SHARE costs nothing ("they're both the same
// size, tell me a difference"). All three shells gone: the tide comes in and the round starts again with new
// creatures (pearls from earlier rounds stay lit).
//
// Every outcome is decided by tidepool-twins-logic.js from the tiles alone; the 3D pool (tidepool-twins-scene.js) and
// the flat picture view only show it. No timer anywhere. State is plain JSON, so a reload resumes the same pair.
//
// Help levels (support keys A, B, C, labelled Starter, Core, Stretch in the registry):
//   Starter: picture tiles with Spanish draft glosses, the sentence frame is built for you, tiles read aloud, tiles
//            that could finish a true sentence glow, Pip-style narration on, 3 free hints a round.
//   Core:    word tiles in the same frames, only the comparing words glow (after both names are in), 2 free hints.
//   Stretch: free building: every word, "than", "is", "but", "whereas" included, goes in the order you tap it;
//            look-alike forms ("less legs") are in the bank; no glows; a hint costs a shell.
// Hints name a feature FAMILY ("count what each one walks on"), never the word.
import { ensureStylesheet, html } from "../util.js";
import { icon, raw } from "./engine.js";
import * as L from "./tidepool-twins-logic.js";

const LEVELS = ["A", "B", "C"];
const lvOf = (env) => (LEVELS.includes(env.support) ? env.support : "A");
const HINTS = { A: 3, B: 2, C: 2 };
const PEARL_TOTAL = L.ROUNDS * L.PAIRS_PER_ROUND;
const inBrowser = () => typeof window !== "undefined" && typeof window.document?.createElement === "function";

// ── optional browser-only helpers (sound, speech): loaded lazily so the rules run in Node tests too ─────────────
let SE = null;
let SPEECH = null;
if (inBrowser()) {
  import("../game-core/SoundEngine.js").then((m) => { SE = m.SoundEngine; }).catch(() => {});
  import("../speech.js").then((m) => { SPEECH = m; }).catch(() => {});
}
const sfx = (name) => { try { SE?.unlock?.(); SE?.[name]?.(); } catch {} };
const NARR_KEY = "tidepoolTwins:narration";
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
const T2 = (I, pair) => I.T(pair[0], pair[1]);
const S2 = (I, pair) => I.S(pair[0], pair[1]);
const tileEn = (id) => L.TILES[id]?.en || "";

// ── pictures (flat view, gull card and Starter tiles). Original, drawn here. ─────────────────────────────────────
export const HEX = { red: "#d9483b", orange: "#e8843a", yellow: "#f2c15b", blue: "#2f6db5", green: "#3c9a5a" };
const SPOT = "#fffdf8";
const BAND_C = "#17324d";
const CENTER = { crab: [32, 33], snail: [37, 28], starfish: [32, 30], fish: [29, 31], shrimp: [30, 30], octopus: [32, 22] };
function creatureBody(kind, c) {
  switch (kind) {
    case "crab": {
      const legs = [0, 1, 2, 3].map((i) => `<path d="M21 ${31 + i * 4}l-11 ${-3 + i * 3}M43 ${31 + i * 4}l11 ${-3 + i * 3}" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`).join("");
      return `${legs}<path d="M22 28l-8-10M42 28l8-10" stroke="${c}" stroke-width="3" stroke-linecap="round"/><path d="M8 16a6 5 0 1 0 9-3l-4 3z" fill="${c}"/><path d="M56 16a6 5 0 1 1-9-3l4 3z" fill="${c}"/><ellipse cx="32" cy="34" rx="14" ry="10" fill="${c}"/><path d="M27 25v-5M37 25v-5" stroke="${c}" stroke-width="2"/><circle cx="27" cy="19" r="2.4" fill="#111a24"/><circle cx="37" cy="19" r="2.4" fill="#111a24"/>`;
    }
    case "snail":
      return `<path d="M6 46q2-8 14-8h30q8 0 8 8z" fill="#c9b79a"/><path d="M12 39l-4-9M16 38l-1-9" stroke="#c9b79a" stroke-width="2.4" stroke-linecap="round"/><circle cx="8" cy="29" r="2" fill="#111a24"/><circle cx="15" cy="28" r="2" fill="#111a24"/><circle cx="37" cy="28" r="14" fill="${c}"/><path d="M37 28m-9 0a9 9 0 1 1 9 9a6 6 0 1 1-6-6a3 3 0 1 1 3 3" stroke="#17324d" stroke-opacity=".45" stroke-width="2" fill="none"/>`;
    case "starfish":
      return `<path d="M32 6l6.4 15.2 16.4 1.6-12.4 10.8 3.8 16.1L32 41.3 17.8 49.7l3.8-16.1L9.2 22.8l16.4-1.6z" fill="${c}" stroke="#17324d" stroke-opacity=".25" stroke-width="1"/>`;
    case "fish":
      return `<ellipse cx="29" cy="31" rx="19" ry="11" fill="${c}"/><path d="M46 31l13-10v20z" fill="${c}"/><path d="M26 21l6-7 4 8z" fill="${c}"/><circle cx="18" cy="28" r="2.6" fill="#111a24"/>`;
    case "shrimp": {
      const legs = [0, 1, 2, 3, 4].map((i) => `<path d="M${18 + i * 6} 38l-2 7M${20 + i * 6} 38l1 7" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`).join("");
      return `${legs}<path d="M10 30q4-14 22-14t22 14q-2 6-8 6H16q-6 0-6-6z" fill="${c}"/><path d="M22 17v19M32 16v20M42 18v18" stroke="#17324d" stroke-opacity=".3" stroke-width="1.4"/><path d="M54 30l7-6v12z" fill="${c}"/><path d="M12 24q-8-10-6-18M14 23q-2-10 6-16" stroke="${c}" stroke-width="1.4" fill="none"/><circle cx="15" cy="26" r="2.2" fill="#111a24"/>`;
    }
    case "octopus": {
      const arms = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const x = 12 + i * 5.7; const bend = i % 2 ? 4 : -4; return `<path d="M${x} 28q${bend} 10 0 20" stroke="${c}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`; }).join("");
      return `${arms}<ellipse cx="32" cy="22" rx="16" ry="14" fill="${c}"/><circle cx="26" cy="22" r="2.6" fill="#111a24"/><circle cx="38" cy="22" r="2.6" fill="#111a24"/>`;
    }
    default:
      return "";
  }
}
function spots(kind, colorful) {
  if (colorful < 2) return "";
  const [x, y] = CENTER[kind];
  const dots = `<circle cx="${x - 5}" cy="${y - 1}" r="2.4" fill="${SPOT}"/><circle cx="${x + 4}" cy="${y + 2}" r="2" fill="${SPOT}"/><circle cx="${x + 1}" cy="${y - 5}" r="1.7" fill="${SPOT}"/>`;
  const band = colorful >= 3 ? `<path d="M${x - 9} ${y + 5}h18" stroke="${BAND_C}" stroke-width="3" stroke-linecap="round"/>` : "";
  return dots + band;
}
const SCALE = [0, 0.55, 0.7, 0.85, 1];
export function creatureSVG(c, { px = 64 } = {}) {
  const s = SCALE[c.size] || 1;
  const fill = HEX[c.color] || "#8e9aa3";
  return `<svg class="tt-pic" viewBox="0 0 64 56" width="${px}" height="${Math.round(px * 0.875)}" aria-hidden="true" focusable="false"><g transform="translate(${32 - 32 * s} ${54 - 52 * s}) scale(${s})">${creatureBody(c.kind, fill)}${spots(c.kind, c.colorful)}</g></svg>`;
}
/** The fixed "how far it moved" trail: dots on the sand, longer for a faster creature. Not a timer. */
const trailSVG = (speed) => `<svg class="tt-trail" viewBox="0 0 104 12" width="104" height="12" aria-hidden="true" focusable="false">${Array.from({ length: speed * 3 }, (_, i) => `<circle cx="${100 - i * 8.4}" cy="6" r="${2.6 - i * 0.12}" fill="#8a6b45" opacity="${0.9 - i * 0.05}"/>`).join("")}</svg>`;
const FEAT_PIC = {
  size: (dir) => `<circle cx="11" cy="14" r="${dir > 0 ? 8 : 4}" fill="#1fa6a2"/><circle cx="25" cy="14" r="${dir > 0 ? 4 : 8}" fill="#c9d3db"/>`,
  speed: (dir) => Array.from({ length: dir > 0 ? 5 : 2 }, (_, i) => `<circle cx="${30 - i * 6}" cy="14" r="2.4" fill="#8a6b45"/>`).join(""),
  legs: (dir) => Array.from({ length: dir > 0 ? 5 : 2 }, (_, i) => `<path d="M${6 + i * 6} 6l-2 14" stroke="#d9483b" stroke-width="2.4" stroke-linecap="round"/>`).join(""),
  arms: (dir) => Array.from({ length: dir > 0 ? 5 : 2 }, (_, i) => { const a = (i / (dir > 0 ? 5 : 2)) * Math.PI * 2; return `<path d="M18 14l${Math.cos(a) * 10} ${Math.sin(a) * 10}" stroke="#e8843a" stroke-width="3" stroke-linecap="round"/>`; }).join(""),
  colorful: (dir) => (dir > 0 ? ["#d9483b", "#f2c15b", "#1fa6a2"] : ["#8e9aa3"]).map((c, i) => `<circle cx="${8 + i * 10}" cy="14" r="4.5" fill="${c}"/>`).join(""),
};
function tilePic(id, item) {
  const tile = L.TILES[id];
  if (!tile) return "";
  if (tile.role === "n") {
    const c = item.creatures.find((x) => x.kind === id);
    return creatureSVG({ ...c, size: 4 }, { px: 32 });
  }
  if (tile.role === "a") {
    if (tile.attr === "color") return `<span class="tt-swatch" style="background:${HEX[id]}" aria-hidden="true"></span>`;
    return `<svg viewBox="0 0 36 28" width="30" height="24" aria-hidden="true" focusable="false"><circle cx="18" cy="15" r="10" fill="#e3c9a0"/><path d="M18 15m-6 0a6 6 0 1 1 6 6a4 4 0 1 1-4-4" stroke="#8a6b45" stroke-width="1.6" fill="none"/></svg>`;
  }
  if (tile.feat && FEAT_PIC[tile.feat]) return `<svg viewBox="0 0 36 28" width="30" height="24" aria-hidden="true" focusable="false">${FEAT_PIC[tile.feat](tile.dir)}</svg>`;
  return "";
}

// ── text ────────────────────────────────────────────────────────────────────────────────────────────────────────
const STORY = [
  ["The tide is low and the rock pool is full of sea animals. The gull is helping them get home to their own little pools, but some of them look alike and the gull keeps mixing them up. Build a true sentence that shows how they are different. Each pair you sort lights a pearl.",
    "La marea está baja y la poza está llena de animales marinos. La gaviota los ayuda a volver a sus pocitas, pero algunos se parecen y la gaviota los confunde. Arma una oración verdadera que muestre en qué son diferentes. Cada pareja que separas enciende una perla."],
  ["Round two. More look-alikes came in with the water. Choose what to compare: some differences are easier to prove than others.",
    "Segunda ronda. Llegaron más animales parecidos con el agua. Elige qué comparar: algunas diferencias son más fáciles de demostrar que otras."],
  ["The last round. Look closely, choose a difference, and say it in one true sentence.",
    "La última ronda. Mira con cuidado, elige una diferencia y dila en una oración verdadera."],
];
const ROLE_NAME = {
  n: ["Sea animals", "Animales marinos"],
  c: ["Comparing words", "Palabras para comparar"],
  s: ["“The most” words", "Palabras de “el más”"],
  p: ["Describing words", "Palabras para describir"],
  j: ["Joining words", "Palabras para unir"],
  a: ["Same for both", "Igual en los dos"],
  v: ["Verbs", "Verbos"],
  w: ["Small words", "Palabras pequeñas"],
};
const FRAME_NAME = {
  cmp: ["Compare two", "Comparar dos"],
  both: ["Both … but", "Los dos … pero"],
  contrast: ["Whereas / However", "Mientras que / Sin embargo"],
  shell: ["Has a shell, whereas", "Tiene caparazón, mientras que"],
  sup: ["The most", "El más"],
};
const famHint = (I, feat) => (L.FAMILY[feat] ? T2(I, L.FAMILY[feat].hint) : "");

function outcomeText(s, I) {
  const r = s.last;
  if (!r) return "";
  const said = r.text ? `“${r.text}” ` : "";
  switch (r.type) {
    case "home":
      return s.it.n === 3
        ? I.T(`${said}True, and only one of them is that. The gull sends it home to its own rock pool. A pearl lights!`, `${said}Es verdad y solo uno de ellos es así. La gaviota lo manda a su pocita. ¡Se enciende una perla!`)
        : I.T(`${said}True, and it tells them apart! The gull sends each one home to its own rock pool. A pearl lights!`, `${said}¡Es verdad y los distingue! La gaviota manda a cada uno a su pocita. ¡Se enciende una perla!`);
    case "wave":
      if (r.why === "both") return I.T(`${said}They are not both like that, so the sentence is not true. A wave washed in and took a shell.`, `${said}No los dos son así, así que la oración no es verdad. Entró una ola y se llevó una concha.`);
      if (r.why === "notMost") return I.T(`${said}That one is not the most, so the sentence is not true. A wave washed in and took a shell. ${famHint(I, r.feat)}`, `${said}Ese no es el que más, así que la oración no es verdad. Entró una ola y se llevó una concha. ${famHint(I, r.feat)}`);
      return I.T(`${said}That is not true. A wave washed in and took a shell. Look again: ${famHint(I, r.feat)}`, `${said}Eso no es verdad. Entró una ola y se llevó una concha. Mira otra vez: ${famHint(I, r.feat)}`);
    case "same":
      return I.T(`${said}That's true, but ${T2(I, L.FAMILY[r.feat].same).toLowerCase()} The gull still can't tell them apart. Tell me a difference. No shell lost.`, `${said}Es verdad, pero ${T2(I, L.FAMILY[r.feat].same).toLowerCase()} La gaviota todavía no los distingue. Dime una diferencia. No perdiste ninguna concha.`);
    case "form":
      switch (r.code) {
        case "fewer": return I.T("We say “fewer” with things we can count, like legs and arms. No shell lost.", "En inglés se dice “fewer” con cosas que se cuentan, como patas y brazos. No perdiste ninguna concha.");
        case "er": return I.T("A short word like “big” takes -er. We don't say “more big”. No shell lost.", "Una palabra corta como “big” lleva -er. No se dice “more big”. No perdiste ninguna concha.");
        case "verb": return I.T(`Use “${r.want}” with “${tileEn(r.tile)}”. No shell lost.`, `Usa “${r.want}” con “${tileEn(r.tile)}”. No perdiste ninguna concha.`);
        case "both": return I.T(`Use “${tileEn(r.want)}” with “${tileEn(r.tile)}”. No shell lost.`, `Usa “${tileEn(r.want)}” con “${tileEn(r.tile)}”. No perdiste ninguna concha.`);
        case "twoNames": return I.T("Use two different sea animals. No shell lost.", "Usa dos animales marinos distintos. No perdiste ninguna concha.");
        case "contrast": return I.T("“Whereas” and “however” join two opposite words, like big and small or fast and slow. No shell lost.", "“Whereas” y “however” unen dos palabras opuestas, como grande y pequeño o rápido y lento. No perdiste ninguna concha.");
        default: return I.T("That is not an English sentence yet. Try: a sea animal, is or has, a comparing word, than, a sea animal. No shell lost.", "Todavía no es una oración en inglés. Prueba: un animal, is o has, una palabra para comparar, than, un animal. No perdiste ninguna concha.");
      }
    case "empty":
      return r.free
        ? I.T("Tap words to build your sentence first.", "Primero toca palabras para armar tu oración.")
        : I.T("Fill in every blank first.", "Primero completa todos los espacios.");
    case "nohint":
      return I.T("The crab-keeper has no more help this round. You can do it!", "La cuidadora de cangrejos ya no tiene más ayuda en esta ronda. ¡Tú puedes!");
    case "hintcost":
      return I.T("In Stretch a hint costs a shell, and you only have one left. Try on your own!", "En Reto una pista cuesta una concha y solo te queda una. ¡Inténtalo solo!");
    default:
      return "";
  }
}

function hintText(s, I) {
  const g = s.hint;
  if (!g) return "";
  if (g.wrong) return I.T(`The crab-keeper says: one part of your sentence is not true. ${famHint(I, g.wrong)}`, `La cuidadora de cangrejos dice: una parte de tu oración no es verdad. ${famHint(I, g.wrong)}`);
  if (g.feat) return I.T(`The crab-keeper says: ${famHint(I, g.feat)}${s.it.n === 3 ? " Look at all three." : ""}`, `La cuidadora de cangrejos dice: ${famHint(I, g.feat)}${s.it.n === 3 ? " Mira a los tres." : ""}`);
  return "";
}

// ── state ───────────────────────────────────────────────────────────────────────────────────────────────────────
function newItem(s) {
  s.it = L.makeItem(s.band, s.round, s.idx, s.seed + s.tides * 7919 + s.round * 131);
  s.frame = s.it.forms[0];
  s.slots = [];
  s.tokens = [];
  s.last = null;
  s.hint = null;
  s.tries = 0;
  s.hintsItem = 0;
}
function resetRound(s, env) {
  s.shells = L.SHELLS;
  s.hintsLeft = HINTS[lvOf(env)];
  s.idx = 0;
  s.pearlsRound = 0;
  newItem(s);
}
const tokensOf = (s, lv) => (lv === "C" ? s.tokens : L.FRAMES[s.frame].build(L.FRAMES[s.frame].slots.map((_, i) => s.slots[i] || null)));
const hasWords = (s, lv) => (lv === "C" ? s.tokens.length > 0 : s.slots.some(Boolean));

let focusSel = "";

// ── the persistent 3D stage (kept across the host's re-renders, freed when the page leaves) ─────────────────────
let STAGE = null;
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
function markFlat() {
  try {
    document.querySelector(".tt-world")?.classList.add("is-flat");
    const b = document.querySelector("[data-tt-flat]");
    if (b) { b.disabled = true; b.removeAttribute("aria-pressed"); const t = b.querySelector("span"); if (t) t.textContent = NO3D_LABEL(); }
  } catch {}
}
function webglPossible() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

// Token positions of the frame's slots, for drawing the sentence with its blanks.
const SLOT_POS = { cmp: [0, 2, 4], both: [1, 3, 5, 7], contrast: [0, 2, 3, 4, 6], shell: [0, 3, 4], sup: [0, 2] };

export default {
  id: "tidepool-twins",

  init(env) {
    const band = L.bandOf(env.band);
    const s = {
      v: 1, band, seed: Math.floor(env.rng() * 1e6) + 1,
      rounds: env.count(L.ROUNDS, 1), round: 0, idx: 0, tides: 0,
      shells: L.SHELLS, hintsLeft: HINTS[lvOf(env)], pearls: 0, pearlsRound: 0,
      phase: "story", ev: 0, flat: false,
      it: null, frame: "cmp", slots: [], tokens: [], last: null, hint: null, tries: 0, hintsItem: 0, hintSeq: 0,
    };
    newItem(s);
    return s;
  },

  done: (s) => s.phase === "finished",
  progress: (s) => ({ done: s.round * L.PAIRS_PER_ROUND + s.pearlsRound, total: s.rounds * L.PAIRS_PER_ROUND }),

  view(s, env) {
    const I = env.I;
    labelI = I;
    const lv = lvOf(env);
    const narr = narrationOn(lv);
    if (!webglChecked && typeof document !== "undefined") { webglChecked = true; if (!webglPossible()) noWebGL = true; }
    const flat = s.flat || noWebGL;
    const total = s.rounds * L.PAIRS_PER_ROUND;
    const it = s.it;

    const shells = html`<span class="tt-shells" role="img" aria-label="${I.S(`${s.shells} of ${L.SHELLS} shells left`, `Quedan ${s.shells} de ${L.SHELLS} conchas`)}">${[0, 1, 2].map((i) => html`<span class="tt-shell${i < s.shells ? " is-on" : ""}" aria-hidden="true"></span>`)}</span>`;
    const pearls = html`<span class="tt-pearls" role="img" aria-label="${I.S(`${s.pearls} of ${total} pearls lit`, `${s.pearls} de ${total} perlas encendidas`)}">${Array.from({ length: total }, (_, i) => html`<span class="tt-pearl${i < s.pearls ? " is-lit" : ""}" aria-hidden="true"></span>`)}</span>`;
    const hud = html`<div class="tt-hud">
      <p class="tt-round"><strong>${I.T(`Round ${s.round + 1} of ${s.rounds}`, `Ronda ${s.round + 1} de ${s.rounds}`)}</strong>${s.phase === "item" ? html` · ${I.T(`Pair ${s.idx + 1} of ${L.PAIRS_PER_ROUND}`, `Pareja ${s.idx + 1} de ${L.PAIRS_PER_ROUND}`)}` : ""}</p>
      ${pearls}${shells}
      <div class="tt-toggles">
        ${noWebGL
          ? html`<button type="button" class="tt-toggle" data-tt-flat disabled>${icon("grid")}<span>${I.T("3D not available on this device", "3D no disponible en este equipo")}</span></button>`
          : html`<button type="button" class="tt-toggle" data-tt-flat aria-pressed="${flat}">${icon(flat ? "worlds" : "grid")}<span>${flat ? I.T("3D view", "Vista 3D") : I.T("Picture view", "Vista de imágenes")}</span></button>`}
        <button type="button" class="tt-toggle" data-tt-narr aria-pressed="${narr}">${icon("listening")}<span>${I.T("Gull's voice", "Voz de la gaviota")}: ${narr ? I.T("on", "sí") : I.T("off", "no")}</span></button>
      </div>
    </div>`;

    // The pool as pictures. With 3D on it is the screen-reader view; with 3D off it is the view.
    const flatView = html`<div class="tt-flat">
      <h3 class="tt-sr">${I.T("Who is in the rock pool", "Quién está en la poza")}</h3>
      <ul class="tt-creatures">${it.creatures.map((c) => html`<li class="tt-creature${s.phase === "home" ? " is-home" : ""}" data-tt-creature="${c.kind}">
        <span class="tt-creature-pic">${raw(creatureSVG(c))}</span>${raw(trailSVG(c.speed))}
        <span class="tt-creature-name" lang="en">${L.TILES[c.kind].en.replace(/^the /, "")}</span>
        <span class="tt-sr">${I.S(L.describe(c, "en"), L.describe(c, "es"))}</span></li>`)}</ul>
    </div>`;
    const world = html`<div class="tt-world${flat ? " is-flat" : ""}"><div class="tt-3d-slot" data-tt-3d></div>${flatView}</div>`;

    let panel;
    if (s.phase === "story") {
      panel = html`<div class="tt-panel tt-story">
        <h2 class="tt-title" tabindex="-1" data-tt-focus>${I.T("Low tide at the rock pool", "Marea baja en la poza")}</h2>
        <p class="tt-tale">${T2(I, STORY[0])}</p>
        <ul class="tt-howto">
          <li>${I.T("Look at the twins the gull mixes up.", "Mira a los gemelos que la gaviota confunde.")}</li>
          <li>${I.T("Build a true sentence that shows a difference, then send it to the gull.", "Arma una oración verdadera que muestre una diferencia y envíasela a la gaviota.")}</li>
          <li>${I.T("A sentence that is not true lets a wave in, and you lose a shell. Lose all three: the tide comes in and the round starts again.", "Una oración que no es verdad deja entrar una ola y pierdes una concha. Si pierdes las tres, sube la marea y la ronda empieza de nuevo.")}</li>
        </ul>
        <div class="gs-actions"><button type="button" class="btn btn-primary btn-big" data-tt-start>${icon("play")}${I.T("Go to the rock pool", "Ir a la poza")}</button></div>
      </div>`;
    } else if (s.phase === "item") {
      const toks = tokensOf(s, lv);
      const text = L.sentenceText(toks, "en");
      const glow = new Set(L.glowTiles(it, s.band, s.frame, s.slots, lv));
      const tile = (id) => {
        const [en, es] = [L.TILES[id].en, L.TILES[id].es];
        const on = lv !== "C" && s.slots.includes(id);
        return html`<button type="button" class="tt-tile${on ? " is-on" : ""}${glow.has(id) ? " is-glow" : ""}" data-tt-tile="${id}" ${lv !== "C" ? html`aria-pressed="${on}"` : ""} lang="en">${lv === "A" ? raw(tilePic(id, it)) : ""}<span class="tt-tile-w">${en}</span>${lv === "A" ? html`<span class="tt-gloss" lang="es">${es}</span>` : ""}${glow.has(id) ? html`<span class="tt-sr">${I.S(" (could make a true sentence)", " (podría formar una oración verdadera)")}</span>` : ""}</button>`;
      };
      let groups;
      if (lv === "C") {
        const bank = L.bankTiles(it, s.band);
        const order = ["n", "v", "c", "s", "p", "a", "j", "w"];
        groups = order.map((r) => ({ r, ids: bank.filter((id) => L.TILES[id].role === r) })).filter((g) => g.ids.length);
      } else {
        const shape = L.FRAMES[s.frame].slots;
        groups = [...new Set(shape)].map((r) => ({ r, ids: L.slotTiles(r, it, s.band, { distract: lv === "B" }) }));
      }
      const board = html`<div class="tt-board">${groups.map((g) => html`<fieldset class="tt-group tt-group-${g.r}"><legend>${T2(I, ROLE_NAME[g.r])}</legend><div class="tt-tiles">${g.ids.map(tile)}</div></fieldset>`)}</div>`;
      let builder;
      if (lv === "C") {
        builder = html`<div class="tt-build" role="group" aria-label="${I.S("Your sentence. Tap a word to take it out.", "Tu oración. Toca una palabra para quitarla.")}">${s.tokens.length ? s.tokens.map((id, i) => html`<button type="button" class="tt-chip" data-tt-chip="${i}" lang="en" aria-label="${I.S(`${tileEn(id)}: take out`, `${tileEn(id)}: quitar`)}">${tileEn(id)}</button>`) : html`<span class="tt-empty">${I.T("Tap words in order to build your sentence.", "Toca palabras en orden para armar tu oración.")}</span>`}</div>`;
      } else {
        const pos = SLOT_POS[s.frame];
        const shape = L.FRAMES[s.frame].slots;
        builder = html`<div class="tt-build" role="group" aria-label="${I.S("Your sentence. Tap a filled blank to empty it.", "Tu oración. Toca un espacio lleno para vaciarlo.")}">${toks.map((id, i) => {
          const si = pos.indexOf(i);
          const cap = i === 0;
          if (si >= 0) {
            const v = s.slots[si];
            return v
              ? html`<button type="button" class="tt-slot is-full" data-tt-slot="${si}" lang="en" aria-label="${I.S(`${tileEn(v)}: empty this blank`, `${tileEn(v)}: vaciar este espacio`)}">${cap ? tileEn(v).charAt(0).toUpperCase() + tileEn(v).slice(1) : tileEn(v)}</button>`
              : html`<span class="tt-slot is-empty" aria-label="${I.S(`blank: ${ROLE_NAME[shape[si]][0]}`, `espacio: ${ROLE_NAME[shape[si]][1]}`)}" role="img">___</span>`;
          }
          if (!id) {
            // Until the word is chosen the verb is open, unless every word on offer takes the same one (K: always "is").
            const role0 = s.frame === "both" && i === 0 ? "a" : s.frame === "sup" ? "s" : "c";
            const opts = [...new Set(L.slotTiles(role0, it, s.band).map((x) => (role0 === "a" ? L.TILES[x].both : L.TILES[x].verb)))];
            if (opts.length === 1) return html`<span class="tt-fixed" lang="en">${i === 0 ? tileEn(opts[0]) : opts[0]}</span>`;
            return html`<span class="tt-fixed is-wait" lang="en">${role0 === "a" ? "Both are / Both have" : "is / has"}</span>`;
          }
          return html`<span class="tt-fixed" lang="en">${tileEn(id)}</span>`;
        })}</div>`;
      }
      const frames = lv !== "C" && it.forms.length > 1
        ? html`<div class="tt-frames" role="group" aria-label="${I.S("Sentence pattern", "Tipo de oración")}">${it.forms.map((f) => html`<button type="button" class="tt-frame" data-tt-frame="${f}" aria-pressed="${f === s.frame}">${T2(I, FRAME_NAME[f])}</button>`)}</div>`
        : "";
      const gullAsk = it.n === 3
        ? I.T("Gull: “These three look alike to me! Tell me one thing only ONE of them is the most of.”", "Gaviota: “¡Estos tres se parecen! Dime algo en lo que solo UNO de ellos sea el que más.”")
        : I.T("Gull: “These two look alike to me! Tell me one true difference, so I send each one to the right pool.”", "Gaviota: “¡Estos dos se parecen! Dime una diferencia verdadera para mandar a cada uno a su pocita.”");
      panel = html`<div class="tt-panel tt-item">
        <div class="tt-gull">
          <div class="tt-twins">${it.creatures.map((c) => raw(creatureSVG(c, { px: 56 })))}</div>
          <p class="tt-ask">${gullAsk}</p>
        </div>
        ${frames}
        <div class="tt-radio">
          <p class="tt-label">${I.T("Your sentence", "Tu oración")}</p>
          ${builder}
          <p class="tt-sr" role="status" aria-live="polite" lang="en">${hasWords(s, lv) ? text : ""}</p>
          <div class="tt-actions">
            <button type="button" class="btn btn-primary btn-big tt-send" data-tt-send>${icon("arrow-right")}${I.T("Tell the gull", "Decírselo a la gaviota")}</button>
            <button type="button" class="btn" data-tt-say ${hasWords(s, lv) ? "" : "disabled"}>${icon("listening")}${I.T("Hear my sentence", "Oír mi oración")}</button>
            <button type="button" class="btn" data-tt-clear ${hasWords(s, lv) ? "" : "disabled"}>${icon("x")}${I.T("Clear", "Borrar")}</button>
            <button type="button" class="btn" data-tt-hint>${icon("help")}${lv === "C" ? I.T(`Ask the crab-keeper (costs a shell, ${s.hintsLeft} left)`, `Preguntar a la cuidadora (cuesta una concha, quedan ${s.hintsLeft})`) : I.T(`Ask the crab-keeper (${s.hintsLeft} left)`, `Preguntar a la cuidadora (quedan ${s.hintsLeft})`)}</button>
          </div>
        </div>
        ${lv === "C" ? html`<p class="tt-rule fine">${I.T("Stretch: you place every word yourself, “than”, “is” and “but” too. Some tiles are not real English: choose carefully.", "Reto: tú pones cada palabra, también “than”, “is” y “but”. Algunas fichas no son inglés correcto: elige con cuidado.")}</p>` : ""}
        <div class="tt-feedback" role="status" aria-live="polite">${s.last ? html`<p class="tt-out tt-out-${s.last.type}">${outcomeText(s, I)}</p>` : ""}${s.hint ? html`<p class="tt-hint">${icon("help")}${hintText(s, I)}</p>` : ""}</div>
        ${board}
      </div>`;
    } else if (s.phase === "home") {
      panel = html`<div class="tt-panel tt-won">
        <h2 class="tt-title" tabindex="-1" data-tt-focus>${I.T("Sorted! A pearl lights.", "¡Separados! Se enciende una perla.")}</h2>
        <p class="tt-sentence" lang="en">${s.last?.text || ""}</p>
        <p class="tt-out tt-out-home" role="status">${outcomeText(s, I)}</p>
        <div class="gs-actions"><button type="button" class="btn btn-primary btn-big" data-tt-next>${icon("arrow-right")}${s.idx + 1 >= L.PAIRS_PER_ROUND ? I.T("Finish the round", "Terminar la ronda") : I.T("Next twins", "Siguientes gemelos")}</button></div>
      </div>`;
    } else if (s.phase === "roundEnd") {
      const last = s.round + 1 >= s.rounds;
      panel = html`<div class="tt-panel tt-round-end">
        <h2 class="tt-title" tabindex="-1" data-tt-focus>${I.T(`Round ${s.round + 1} is sorted!`, `¡Ronda ${s.round + 1} terminada!`)}</h2>
        <p>${I.T(`${s.pearls} pearls are lit.`, `Hay ${s.pearls} perlas encendidas.`)}</p>
        ${last ? "" : html`<p class="tt-tale">${T2(I, STORY[Math.min(2, s.round + 1)])}</p>`}
        <div class="gs-actions"><button type="button" class="btn btn-primary btn-big" data-tt-round>${icon("arrow-right")}${last ? I.T("See the pearls", "Ver las perlas") : I.T("Start the next round", "Empezar la siguiente ronda")}</button></div>
      </div>`;
    } else if (s.phase === "tide") {
      panel = html`<div class="tt-panel tt-tide">
        <h2 class="tt-title" tabindex="-1" data-tt-focus>${I.T("The tide came in", "Subió la marea")}</h2>
        <p>${I.T("All three shells washed away, so the water covered the pool for a while. Pearls from earlier rounds still shine. When the tide goes out, new twins will be waiting.", "Las tres conchas se fueron con el agua y la marea cubrió la poza un rato. Las perlas de rondas anteriores siguen brillando. Cuando baje la marea, habrá gemelos nuevos.")}</p>
        <p class="fine">${I.T("Tip: before you send, check your sentence against both animals.", "Consejo: antes de enviar, compara tu oración con los dos animales.")}</p>
        <div class="gs-actions"><button type="button" class="btn btn-primary btn-big" data-tt-retry>${icon("retry")}${I.T("Try the round again", "Intentar la ronda otra vez")}</button></div>
      </div>`;
    } else {
      panel = html`<div class="tt-panel"><p role="status">${I.T("Every twin is home. Well done!", "Todos los gemelos están en casa. ¡Muy bien!")}</p></div>`;
    }

    return html`<section class="tt tt-band-${s.band} tt-lv-${lv}" data-mechanic="compare-to-sort" data-tt-phase="${s.phase}" aria-label="${I.S("Tidepool Twins", "Gemelos de la poza")}">
      ${hud}
      <div class="tt-main">${world}${panel}</div>
      ${lv === "A" ? html`<p class="tt-draft fine">${I.T("Spanish words are an unreviewed draft.", "Las palabras en español son un borrador sin revisar.")}</p>` : ""}
    </section>`;
  },

  click(el, s, env) {
    const b = el.closest?.("button");
    if (!b || b.disabled) return false;
    const d = b.dataset || {};
    const lv = lvOf(env);
    const has = (a) => b.hasAttribute?.(a);
    const plain = { T: (en) => en, S: (en) => en };
    if (has("data-tt-flat")) { s.flat = !s.flat; focusSel = "[data-tt-flat]"; return true; }
    if (has("data-tt-narr")) {
      const next = !narrationOn(lv);
      try { localStorage.setItem(NARR_KEY, next ? "on" : "off"); } catch {}
      if (!next) try { SPEECH?.stop?.(); } catch {}
      focusSel = "[data-tt-narr]";
      return true;
    }
    if (has("data-tt-say")) { say(L.sentenceText(tokensOf(s, lv), "en")); return false; }
    if (has("data-tt-start")) {
      s.phase = "item"; focusSel = ".tt-tile";
      if (narrationOn(lv)) say("These two look alike to me! Tell me one true difference.");
      return true;
    }
    if (has("data-tt-next")) {
      s.idx += 1;
      if (s.idx >= L.PAIRS_PER_ROUND) { s.phase = "roundEnd"; sfx("playWaveComplete"); focusSel = "[data-tt-focus]"; }
      else { newItem(s); s.phase = "item"; focusSel = ".tt-tile"; }
      return true;
    }
    if (has("data-tt-round")) {
      s.round += 1;
      if (s.round >= s.rounds) { s.round = s.rounds - 1; s.phase = "finished"; sfx("playVictory"); return true; }
      resetRound(s, env);
      s.phase = "item"; focusSel = ".tt-tile";
      return true;
    }
    if (has("data-tt-retry")) {
      s.tides += 1;
      s.pearls -= s.pearlsRound;
      resetRound(s, env);
      s.phase = "item"; focusSel = ".tt-tile"; sfx("playRecovery");
      return true;
    }
    if (s.phase !== "item") return false;
    if (d.ttFrame) {
      if (!s.it.forms.includes(d.ttFrame)) return false;
      if (d.ttFrame !== s.frame) { s.frame = d.ttFrame; s.slots = []; s.last = null; }
      focusSel = `[data-tt-frame="${d.ttFrame}"]`;
      return true;
    }
    if (d.ttTile) {
      const id = String(d.ttTile);
      if (!L.TILES[id]) return false;
      if (lv === "C") {
        if (!L.bankTiles(s.it, s.band).includes(id)) return false;
        s.tokens = [...s.tokens, id];
      } else {
        const r = L.TILES[id].role;
        if (!L.FRAMES[s.frame].slots.includes(r)) return false;
        const was = s.slots.filter(Boolean).length;
        s.slots = L.fillSlot(s.frame, s.slots, id);
        if (lv === "A" && s.slots.filter(Boolean).length > was) say(tileEn(id));
      }
      s.last = null;
      sfx("playClick");
      focusSel = `[data-tt-tile="${id}"]`;
      return true;
    }
    if (d.ttChip !== undefined && d.ttChip !== "") {
      const i = Number(d.ttChip);
      s.tokens = s.tokens.filter((_, k) => k !== i);
      focusSel = s.tokens.length ? `[data-tt-chip="${Math.min(i, s.tokens.length - 1)}"]` : ".tt-tile";
      return true;
    }
    if (d.ttSlot !== undefined && d.ttSlot !== "") {
      const i = Number(d.ttSlot);
      s.slots = L.FRAMES[s.frame].slots.map((_, k) => (k === i ? null : s.slots[k] || null));
      focusSel = ".tt-tile";
      return true;
    }
    if (has("data-tt-clear")) { s.slots = []; s.tokens = []; s.last = null; focusSel = ".tt-tile"; return true; }
    if (has("data-tt-hint")) {
      focusSel = "[data-tt-hint]";
      if (s.hintsLeft <= 0) { s.last = { type: "nohint" }; return true; }
      if (lv === "C") {
        if (s.shells <= 1) { s.last = { type: "hintcost" }; return true; }
        s.shells -= 1;
      }
      s.hintsLeft -= 1;
      s.hintsItem += 1;
      s.hint = L.hintFor(s.it, s.band, tokensOf(s, lv), s.hintSeq);
      s.hintSeq += 1;
      env.use?.("hint");
      sfx("playHint");
      if (narrationOn(lv)) say(hintText(s, plain));
      return true;
    }
    if (has("data-tt-send")) {
      focusSel = "[data-tt-send]";
      const toks = tokensOf(s, lv);
      const text = L.sentenceText(toks, "en");
      const r = L.judgeSentence(s.it, toks);
      s.hint = null;
      if (r.type === "empty" || r.type === "form") {
        s.last = { ...r, text: r.type === "form" ? text : "", free: lv === "C" };
        sfx("playError");
        if (narrationOn(lv)) say(outcomeText(s, plain));
        return true;
      }
      s.tries += 1;
      s.ev += 1;
      if (r.type === "home") {
        s.pearls += 1; s.pearlsRound += 1;
        s.last = { ...r, text };
        s.phase = "home";
        focusSel = "[data-tt-next]";
        env.report({ id: s.it.id, skill: "Reading", ok: true, first: s.tries === 1 && !s.hintsItem, hints: s.hintsItem, revised: s.tries > 1 });
        sfx("playCorrect");
      } else if (r.type === "wave") {
        s.shells -= 1;
        s.last = { ...r, text };
        sfx("playError");
      } else {
        s.last = { ...r, text };
        sfx("playHint");
      }
      if (s.shells <= 0 && s.phase === "item") { s.phase = "tide"; focusSel = "[data-tt-focus]"; sfx("playGameOver"); }
      if (narrationOn(lv)) say(outcomeText(s, plain));
      return true;
    }
    return false;
  },

  key(e, s, env) {
    // Escape clears the sentence; Backspace takes out the last word in Stretch. Every other action is a real button.
    if (s.phase !== "item") return false;
    if (e.key === "Escape" && (s.tokens.length || s.slots.some(Boolean))) { s.tokens = []; s.slots = []; s.last = null; focusSel = ".tt-tile"; return true; }
    if (e.key === "Backspace" && lvOf(env || {}) === "C" && s.tokens.length && !/input|textarea/i.test(e.target?.tagName || "")) {
      s.tokens = s.tokens.slice(0, -1);
      focusSel = ".tt-tile";
      return true;
    }
    return false;
  },

  mount(root, s, env) {
    ensureStylesheet("tidepool-twins.css");
    const reduced = !motionOK();
    const want = focusSel && root.querySelector(focusSel);
    focusSel = "";
    if (want) try { want.focus({ preventScroll: true }); } catch {}
    const slot = root.querySelector("[data-tt-3d]");
    const worldEl = root.querySelector(".tt-world");
    if (!slot) return null;
    if (s.flat || noWebGL) {
      return () => { setTimeout(() => { if (STAGE && !STAGE.node.isConnected && !document.querySelector(".tt")) disposeStage(); }, 0); };
    }
    if (!STAGE) {
      if (!webglPossible()) { noWebGL = true; worldEl?.classList.add("is-flat"); return null; }
      const node = document.createElement("div");
      node.className = "tt-3d";
      STAGE = { node, ctrl: null, lastEv: s.ev, promise: null };
      const st = STAGE;
      st.promise = import("./tidepool-twins-scene.js").then((m) => m.mountTidepool(node, {
        reduced,
        onFallback: () => {
          noWebGL = true;
          markFlat();
          disposeStage();
        },
      })).then((ctrl) => {
        if (STAGE !== st) { ctrl?.dispose(); return; }
        st.ctrl = ctrl;
        if (ctrl) sync(st, s, true);
      }).catch(() => { noWebGL = true; markFlat(); disposeStage(); });
    }
    slot.replaceWith(STAGE.node);
    worldEl?.classList.add("has-3d");
    if (STAGE.ctrl) sync(STAGE, s, false);
    const st = STAGE;
    return () => {
      // The host calls this before every re-render and when the page is left. If the stage is not put back on the
      // page by the next mount, the page was left: free the GPU memory and the WebGL context.
      setTimeout(() => { if (STAGE === st && !st.node.isConnected) disposeStage(); }, 0);
    };
  },

  unmount() { disposeStage(); },

  plan(s, { wrong } = {}, env) {
    if (s.phase === "story") return [{ click: "[data-tt-start]" }];
    if (s.phase === "home") return [{ click: "[data-tt-next]" }];
    if (s.phase === "roundEnd") return [{ click: "[data-tt-round]" }];
    if (s.phase === "tide") return [{ click: "[data-tt-retry]" }];
    if (s.phase !== "item") return [];
    const lv = lvOf(env || {});
    const out = [];
    if (hasWords(s, lv)) out.push({ click: "[data-tt-clear]" });
    const all = L.candidates(s.it, s.band);
    const pick = wrong
      ? all.find((c) => c.type === "wave" && c.frame === s.frame) || all.find((c) => c.type === "wave")
      : all.find((c) => c.type === "home" && c.frame === s.frame) || all.find((c) => c.type === "home");
    if (lv === "C") pick.tokens.forEach((id) => out.push({ click: `[data-tt-tile="${id}"]` }));
    else {
      if (pick.frame !== s.frame) out.push({ click: `[data-tt-frame="${pick.frame}"]` });
      pick.slots.forEach((id) => out.push({ click: `[data-tt-tile="${id}"]` }));
    }
    out.push({ click: "[data-tt-send]" });
    if (!wrong) out.push({ click: "[data-tt-next]" });
    return out;
  },

  validate(content) {
    const errors = [];
    for (const band of Object.keys(content.bands || {})) {
      if (!L.BANDS[band]) { errors.push(`no rock-pool rules for band ${band}`); continue; }
      const b = content.bands[band];
      for (const id of b.tiles || []) if (!L.TILES[id]) errors.push(`${band}: unknown tile ${id}`);
      for (const f of b.feats || []) if (!L.FEATS.includes(f)) errors.push(`${band}: unknown feature ${f}`);
      try {
        for (let r = 0; r < L.ROUNDS; r += 1) L.makeItem(band, r, 0, 7);
      } catch (err) { errors.push(`${band}: ${err.message}`); }
    }
    return errors;
  },
};

function sync(st, s, first) {
  const c = st.ctrl;
  if (!c) return;
  c.setItem(s.it.creatures, `${s.round}-${s.idx}-${s.tides}`);
  c.setPearls(s.pearls);
  c.setShells(s.shells);
  if (!first && s.ev > st.lastEv && s.last && ["home", "wave", "same"].includes(s.last.type)) {
    c.play({ type: s.last.type, subject: s.last.subject, kinds: s.it.creatures.map((x) => x.kind) });
  }
  st.lastEv = s.ev;
}
