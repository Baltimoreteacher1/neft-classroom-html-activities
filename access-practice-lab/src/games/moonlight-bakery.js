// Moonlight Bakery (Kindergarten first, open to every band). Mabel, a sleepy owl baker, has to bake the village's
// morning orders, but she only does what the student TELLS her. Each order's steps are jumbled on the counter. The
// student narrates the steps as sentences built from tiles: a time word plus a step ("First, mix the dough."). Mabel
// acts out the sentences in the order the time words say. A time word that puts a step before something it needs
// makes Mabel do it anyway: the bake comes out flat and one of three oven lamps dims. A step with no time word, two
// "First"s, no "Last" or steps left on the counter make Mabel stop and ask (no cost). Lose all three lamps and morning
// comes with an empty shelf: the night starts again with new orders (orders from earlier nights stay on the shelf).
// Grades 2-3 end each night by picking the past-tense sentence that says what Mabel did; grades 3-5 and 6-8 build a
// short written retell with "After …ing," "Before …ing," and "While …," judged by order alone.
//
// Every outcome is decided by moonlight-bakery-logic.js from the plan's time words and the recipe's needs; the 3D
// bakery (moonlight-bakery-scene.js) and the flat picture view only show it. No timer anywhere: the moon in the window
// moves with orders finished. State is plain JSON, so a reload resumes the same order.
//
// Help levels (support keys A, B, C, labelled Starter, Core, Stretch in the registry):
//   Starter: picture step tiles with Spanish draft glosses, Mabel's voice on, the time word that fits the chosen
//            sentence glows faintly, 3 peeks a night.
//   Core:    words only, only "First" glows on an empty plan, 2 peeks a night.
//   Stretch: words only, no glow, sentences can be moved up and down freely, a peek costs 2 of 2.
//   Peeks show which step needs which (from the recipe card), never an order word.
import { ensureStylesheet, html } from "../util.js";
import { icon, raw } from "./engine.js";
import * as L from "./moonlight-bakery-logic.js";

const LEVELS = ["A", "B", "C"];
const lvOf = (env) => (LEVELS.includes(env.support) ? env.support : "A");
const HINTS = { A: 3, B: 2, C: 2 };
const PEEK_COST = { A: 1, B: 1, C: 2 };
const inBrowser = () => typeof window !== "undefined" && typeof window.document?.createElement === "function";

// ── optional browser-only helpers (sound, speech): loaded lazily so the rules run in Node tests too ─────────────
let SE = null;
let SPEECH = null;
if (inBrowser()) {
  import("../game-core/SoundEngine.js").then((m) => { SE = m.SoundEngine; }).catch(() => {});
  import("../speech.js").then((m) => { SPEECH = m; }).catch(() => {});
}
const sfx = (name) => { try { SE?.unlock?.(); SE?.[name]?.(); } catch {} };
const NARR_KEY = "moonlightBakery:narration";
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

const recipeNow = (s) => L.recipeOf(s.band, s.orders[s.order].recipe);
const T2 = (I, pair) => I.T(pair[0], pair[1]);
const ENV_EN = { T: (en) => en, S: (en) => en };

// ── small pictures (flat view, order card and Starter tiles). Original, drawn here. ────────────────────────────────
const C = { navy: "#17324d", teal: "#1fa6a2", paper: "#f7f4ec", amber: "#f2c15b", ink: "#24323f", dough: "#f1dcb0", crust: "#c98a3e", berry: "#2f6db5", coral: "#c85a38", steel: "#8e9aa3" };
const PIC = {
  mix: `<path d="M8 22h32l-4 14H12z" fill="${C.teal}"/><path d="M10 22q14-8 28 0" fill="${C.dough}"/><path d="M30 6l-6 18" stroke="${C.crust}" stroke-width="3" stroke-linecap="round"/>`,
  wash: `<path d="M8 22h32l-4 14H12z" fill="${C.teal}"/><circle cx="20" cy="20" r="4" fill="${C.berry}"/><circle cx="28" cy="19" r="4" fill="${C.berry}"/><path d="M14 8v6M22 6v6M30 8v6" stroke="${C.teal}" stroke-width="2.4" stroke-linecap="round"/>`,
  shape: `<ellipse cx="24" cy="28" rx="15" ry="8" fill="${C.dough}"/><path d="M12 14q6 6 12 2t12 2" stroke="${C.ink}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  roll: `<rect x="6" y="28" width="36" height="6" rx="3" fill="${C.dough}"/><rect x="10" y="16" width="28" height="8" rx="4" fill="${C.crust}"/><path d="M4 20h6M38 20h6" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>`,
  cut: `<rect x="6" y="28" width="36" height="6" rx="3" fill="${C.dough}"/><path d="M24 8l5 9h-10z" fill="${C.steel}"/><path d="M24 17v9" stroke="${C.steel}" stroke-width="3"/>`,
  fill: `<path d="M8 26h10l-2 10h-6zM20 26h10l-2 10h-6zM32 26h10l-2 10h-6z" fill="${C.teal}"/><path d="M10 26q3-4 6 0M22 26q3-4 6 0M34 26q3-4 6 0" fill="${C.dough}"/>`,
  twist: `<path d="M12 30q0-14 12-14t12 14q-6 6-12-4t-12 4z" fill="none" stroke="${C.crust}" stroke-width="4.5" stroke-linecap="round"/>`,
  top: `<ellipse cx="24" cy="30" rx="16" ry="6" fill="${C.crust}"/><circle cx="16" cy="24" r="2" fill="${C.coral}"/><circle cx="24" cy="21" r="2" fill="${C.teal}"/><circle cx="32" cy="24" r="2" fill="${C.amber}"/><circle cx="20" cy="15" r="2" fill="${C.amber}"/><circle cx="29" cy="14" r="2" fill="${C.coral}"/>`,
  spread: `<rect x="6" y="28" width="36" height="6" rx="3" fill="${C.dough}"/><path d="M10 28q14-6 28 0" fill="#8a5a3b"/><path d="M36 10l-12 14" stroke="${C.steel}" stroke-width="3.4" stroke-linecap="round"/>`,
  heat: `<rect x="8" y="8" width="32" height="30" rx="4" fill="${C.navy}"/><rect x="12" y="18" width="24" height="16" rx="2" fill="#ffb84d"/><circle cx="14" cy="13" r="2" fill="${C.amber}"/><circle cx="21" cy="13" r="2" fill="${C.amber}"/>`,
  bake: `<rect x="8" y="8" width="32" height="30" rx="4" fill="${C.navy}"/><rect x="12" y="18" width="24" height="16" rx="2" fill="#ffb84d"/><ellipse cx="24" cy="29" rx="8" ry="4" fill="${C.crust}"/>`,
  cool: `<path d="M8 30h32M8 24h32" stroke="${C.steel}" stroke-width="2"/><ellipse cx="24" cy="22" rx="11" ry="5" fill="${C.crust}"/><path d="M18 12q2-4 0-7M26 12q2-4 0-7" stroke="${C.steel}" stroke-width="2" fill="none"/>`,
  shelf: `<rect x="6" y="30" width="36" height="4" fill="#8a5a3b"/><path d="M10 34v6M38 34v6" stroke="#5e3b26" stroke-width="3"/><ellipse cx="24" cy="25" rx="11" ry="5" fill="${C.crust}"/>`,
  flip: `<ellipse cx="22" cy="30" rx="14" ry="4" fill="${C.steel}"/><ellipse cx="22" cy="17" rx="10" ry="3.5" fill="${C.crust}"/><path d="M36 12q4 6-2 12" stroke="${C.ink}" stroke-width="2.4" fill="none"/>`,
  pour: `<ellipse cx="24" cy="32" rx="15" ry="4" fill="${C.steel}"/><path d="M30 6l8 6-6 6z" fill="${C.teal}"/><path d="M32 16q-4 8-6 14" stroke="${C.dough}" stroke-width="3.4" fill="none"/>`,
};
const stepSVG = (pic, px = 40) => `<svg class="mb-pic" viewBox="0 0 48 44" width="${px}" height="${Math.round(px * 0.92)}" aria-hidden="true" focusable="false">${PIC[pic] || ""}</svg>`;
const ITEM = {
  bread: `<path d="M8 34q0-18 24-18t24 18z" fill="${C.crust}"/><path d="M22 22l4 8M32 20l4 8M42 22l4 8" stroke="#a66a28" stroke-width="2.5" stroke-linecap="round"/>`,
  muffins: `<path d="M10 30h14l-2 10H12zM26 30h14l-2 10H28zM42 30h14l-2 10H44z" fill="${C.teal}"/><circle cx="17" cy="28" r="7" fill="${C.crust}"/><circle cx="33" cy="28" r="7" fill="${C.crust}"/><circle cx="49" cy="28" r="7" fill="${C.crust}"/>`,
  cookies: `<circle cx="18" cy="30" r="9" fill="${C.crust}"/><circle cx="34" cy="26" r="9" fill="#d9a35a"/><circle cx="48" cy="32" r="8" fill="${C.crust}"/><circle cx="16" cy="28" r="1.6" fill="#5e3b26"/><circle cx="35" cy="24" r="1.6" fill="#5e3b26"/>`,
  pie: `<path d="M8 32h48l-4 8H12z" fill="#a66a28"/><path d="M10 32q22-16 44 0z" fill="${C.crust}"/><path d="M20 28l6-4M30 26l6-4M40 28l6-4" stroke="#a66a28" stroke-width="2"/>`,
  pretzels: `<path d="M18 36q-8-16 14-18t14 18q-10 4-14-10t-14 10z" fill="none" stroke="${C.crust}" stroke-width="5.5" stroke-linecap="round"/><circle cx="24" cy="24" r="1.2" fill="#fff"/><circle cx="40" cy="26" r="1.2" fill="#fff"/>`,
  rolls: `<circle cx="20" cy="30" r="9" fill="${C.crust}"/><circle cx="36" cy="28" r="10" fill="#d9a35a"/><circle cx="50" cy="32" r="8" fill="${C.crust}"/>`,
  pancakes: `<ellipse cx="32" cy="38" rx="22" ry="4" fill="${C.steel}"/><ellipse cx="32" cy="33" rx="18" ry="4" fill="${C.crust}"/><ellipse cx="32" cy="28" rx="18" ry="4" fill="#d9a35a"/><ellipse cx="32" cy="23" rx="18" ry="4" fill="${C.crust}"/><circle cx="32" cy="19" r="3" fill="${C.berry}"/>`,
};
const itemSVG = (item, px = 64, cls = "") => `<svg class="mb-item ${cls}" viewBox="0 0 64 44" width="${px}" height="${Math.round(px * 0.69)}" aria-hidden="true" focusable="false">${ITEM[item] || ITEM.bread}</svg>`;
const lampHTML = (on) => html`<span class="mb-lamp${on ? " is-on" : ""}" aria-hidden="true"></span>`;

// ── text ────────────────────────────────────────────────────────────────────────────────────────────────────────
const STORY = [
  ["The village wakes up hungry, and the bakery opens at sunrise. Mabel the owl bakes all night, but she is very sleepy: she only does what you tell her, in the order your time words say. Tell her the steps for each order. Each good bake goes on the morning shelf.",
    "El pueblo se despierta con hambre y la panadería abre al amanecer. La búho Mabel hornea toda la noche, pero tiene mucho sueño: solo hace lo que tú le dices, en el orden que dicen tus palabras de tiempo. Dile los pasos de cada pedido. Cada buen horneado va al estante de la mañana."],
  ["Night two. More orders came in. Some recipes have more steps now.",
    "Segunda noche. Llegaron más pedidos. Ahora algunas recetas tienen más pasos."],
  ["The last night before the big market. Tell Mabel every step, in order, so the shelf is full by morning.",
    "La última noche antes del gran mercado. Dile a Mabel cada paso, en orden, para que el estante esté lleno por la mañana."],
];
const quote = (x) => `“${x}”`;
const stepName = (recipe, id, lang = "en") => L.stepOf(recipe, id)?.t[lang === "es" ? 1 : 0] || "";

function outcomeText(s, I) {
  const r = s.last;
  if (!r) return "";
  const recipe = recipeNow(s);
  const name = recipe.name;
  switch (r.type) {
    case "bake":
      return r.smooth && recipe.par
        ? I.T(`Mabel did every step in order, two at once! The ${name[0]} came out golden. Smooth morning star!`, `¡Mabel hizo cada paso en orden, dos a la vez! ${name[1]}: salió dorado. ¡Estrella de mañana tranquila!`)
        : recipe.par
          ? I.T(`Mabel did every step in order. The ${name[0]} came out golden! Next time, could Mabel do something ${L.timeText("while", recipe, "en").toLowerCase().replace(/,$/, "")}?`, `Mabel hizo cada paso en orden. ${name[1]}: ¡salió dorado! La próxima vez, ¿podría Mabel hacer algo ${L.timeText("while", recipe, "es").toLowerCase().replace(/,$/, "")}?`)
          : I.T(`Mabel did every step in order. The ${name[0]} came out golden and went on the shelf!`, `Mabel hizo cada paso en orden. ${name[1]}: ¡salió dorado y fue al estante!`);
    case "broken":
      return I.T(`Mabel did ${quote(stepName(recipe, r.at))} too soon: something it needs was not ready yet. The ${name[0]} came out flat, and an oven lamp went dark. Peek at the recipe card or check your time words.`, `Mabel hizo ${quote(stepName(recipe, r.at, "es"))} demasiado pronto: algo que necesita no estaba listo. ${name[1]}: salió aplastado y se apagó una luz del horno. Mira la tarjeta de la receta o revisa tus palabras de tiempo.`);
    case "confused": {
      const ask = {
        noword: ["“What do I do first? One of the steps has no time word.”", "“¿Qué hago primero? Uno de los pasos no tiene palabra de tiempo.”"],
        first: ["“What do I do first?” Use First one time.", "“¿Qué hago primero?” Usa Primero una vez."],
        nolast: ["“What do I do last?” Tell Mabel which step is last.", "“¿Qué hago al final?” Dile a Mabel cuál es el último paso."],
        twolast: ["“Which step is last? I heard two.”", "“¿Cuál es el último paso? Escuché dos.”"],
        counter: ["“There are still steps on the counter. What about them?”", "“Todavía hay pasos en el mostrador. ¿Y esos?”"],
        meanwhile: ["“Meanwhile… while what? Meanwhile needs a step told just before it.”", "“Mientras tanto… ¿mientras qué? Mientras tanto necesita un paso justo antes.”"],
        while: [`“${L.timeText("while", recipe, "en")} what? Tell me that step too, and put this time word on a different step.”`, `“${L.timeText("while", recipe, "es")} ¿qué? Dime ese paso también y pon esta palabra en otro paso.”`],
        twice: ["“I heard one step two times.”", "“Escuché un paso dos veces.”"],
      }[r.reason] || ["“What do I do first?”", "“¿Qué hago primero?”"];
      if (r.reason === "empty") return I.T("Tap a step on the counter to start your plan.", "Toca un paso en el mostrador para empezar tu plan.");
      return `${I.T("Mabel stops and asks:", "Mabel se detiene y pregunta:")} ${T2(I, ask)} ${I.T("No lamp lost.", "No se apagó ninguna luz.")}`;
    }
    case "nohint":
      return I.T("No more peeks tonight. You can do it!", "No quedan más miradas esta noche. ¡Tú puedes!");
    case "pickword":
      return I.T("Tap a step first, then a time word for it.", "Primero toca un paso y luego una palabra de tiempo para él.");
    default:
      return "";
  }
}

function hintText(s, I) {
  const g = s.hint;
  if (!g) return "";
  const recipe = recipeNow(s);
  if (g.ok) return I.T("Your plan follows the recipe card. Tell Mabel!", "Tu plan sigue la tarjeta de la receta. ¡Díselo a Mabel!");
  const words = g.words ? I.T(" Check your time words too.", " Revisa también tus palabras de tiempo.") : "";
  if (!g.step) return I.T("The steps look fine. Check your time words.", "Los pasos se ven bien. Revisa tus palabras de tiempo.");
  if (!g.needs?.length) return `${I.T(`Recipe card: ${quote(stepName(recipe, g.step))} does not need anything done before it.`, `Tarjeta de la receta: ${quote(stepName(recipe, g.step, "es"))} no necesita nada antes.`)}${words}`;
  const en = g.needs.map((n) => quote(stepName(recipe, n))).join(" and ");
  const es = g.needs.map((n) => quote(stepName(recipe, n, "es"))).join(" y ");
  return `${I.T(`Recipe card: to ${quote(stepName(recipe, g.step))}, Mabel needs ${en} done.`, `Tarjeta de la receta: para ${quote(stepName(recipe, g.step, "es"))}, Mabel necesita ${es} hecho.`)}${words}`;
}

// ── state ───────────────────────────────────────────────────────────────────────────────────────────────────────
function newOrder(s) {
  s.plan = [];
  s.sel = -1;
  s.pending = "";
  s.last = null;
  s.hint = null;
  s.tries = 0;
  s.hintsOrder = 0;
}
function resetNight(s, env) {
  s.lamps = L.LAMPS;
  s.hintsLeft = HINTS[lvOf(env)];
  s.order = 0;
  s.bakedNight = 0;
  s.orders = L.makeNight(s.band, s.night, s.seed + s.losses * 7919);
  s.retell = null;
  newOrder(s);
}
function startRetell(s) {
  const kind = L.BANDS[s.band].retell;
  const lb = s.lastBake;
  const recipe = L.recipeOf(s.band, lb.recipe);
  if (kind === "pick") s.retell = { kind, recipe: lb.recipe, slots: lb.slots, ...L.makePick(recipe, lb.slots, s.seed + s.night), chosen: -1, tries: 0, ok: false };
  else s.retell = { kind, recipe: lb.recipe, slots: lb.slots, lines: [], draft: { conn: "", ing: "", main: "" }, tries: 0, last: null, ok: false };
}

// Where keyboard focus goes after the re-render.
let focusSel = "";

// ── the persistent 3D stage (kept across the host's re-renders, freed when the page leaves) ─────────────────────
let STAGE = null; // { node, ctrl, promise, lastEv }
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
    document.querySelector(".mb-world")?.classList.add("is-flat");
    const b = document.querySelector("[data-mb-flat]");
    if (b) { b.disabled = true; b.removeAttribute("aria-pressed"); const t = b.querySelector("span"); if (t) t.textContent = NO3D_LABEL(); }
  } catch {}
}
function webglPossible() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

// ── view pieces ─────────────────────────────────────────────────────────────────────────────────────────────────
function slotsList(recipe, slots, I) {
  return html`<ol class="mb-did">${slots.map((slot) => html`<li>${slot.map((id, k) => html`${k ? html`<span class="mb-also">${I.T(" and at the same time ", " y al mismo tiempo ")}</span>` : ""}${raw(stepSVG(L.stepOf(recipe, id).pic, 28))}<span>${stepName(recipe, id)}</span>`)}</li>`)}</ol>`;
}

function retellPanel(s, env) {
  const I = env.I;
  const lv = lvOf(env);
  const r = s.retell;
  const recipe = L.recipeOf(s.band, r.recipe);
  const did = lv !== "C" ? html`<details class="mb-did-box" open><summary>${I.T("What Mabel did", "Lo que hizo Mabel")}</summary>${slotsList(recipe, r.slots, I)}</details>` : "";
  if (r.kind === "pick") {
    const why = r.chosen >= 0 && !r.choices[r.chosen].ok ? r.choices[r.chosen].why : "";
    return html`<div class="mb-panel mb-retell">
      <h2 class="mb-title" tabindex="-1" data-mb-focus>${I.T("Tell the story of the night", "Cuenta la historia de la noche")}</h2>
      <p>${I.T(`Mabel is telling her friends how she made the ${recipe.name[0]}. Which sentence says what she did?`, `Mabel les cuenta a sus amigos cómo hizo: ${recipe.name[1]}. ¿Qué oración dice lo que hizo?`)}</p>
      ${did}
      <div class="mb-choices" role="group" aria-label="${I.S("Sentences", "Oraciones")}">${r.choices.map((c, i) => html`<button type="button" class="mb-choice${r.chosen === i ? (c.ok ? " is-right" : " is-wrong") : ""}" data-mb-pickline="${i}" aria-pressed="${r.chosen === i}" lang="en" ${r.ok ? "disabled" : ""}>${c.text}</button>`)}</div>
      <div class="mb-feedback" role="status" aria-live="polite">${r.ok ? html`<p class="mb-out mb-out-bake">${I.T("Yes! That is what Mabel did, told in the past.", "¡Sí! Eso es lo que hizo Mabel, contado en pasado.")}</p>` : why === "tense" ? html`<p class="mb-out mb-out-confused">${I.T("Mabel already did it, so the sentence needs the past: she …ed.", "Mabel ya lo hizo, así que la oración necesita el pasado.")}</p>` : why === "order" ? html`<p class="mb-out mb-out-confused">${I.T(`That step was not the ${r.at === 0 ? "first" : "last"} thing Mabel did. Look at what she did.`, `Ese paso no fue lo ${r.at === 0 ? "primero" : "último"} que hizo Mabel. Mira lo que hizo.`)}</p>` : ""}</div>
      <div class="gs-actions"><button type="button" class="btn btn-primary btn-big" data-mb-finish ${r.ok ? "" : "disabled"}>${icon("arrow-right")}${I.T("Finish the night", "Terminar la noche")}</button></div>
    </div>`;
  }
  const d = r.draft;
  const conns = ["after", "before", ...(recipe.par ? ["while"] : [])];
  const connText = (c) => (c === "while" ? recipe.whilePast : c === "after" ? "After …ing," : "Before …ing,");
  const connPart = d.conn === "while" ? recipe.whilePast : d.conn ? `${d.conn === "after" ? "After" : "Before"} ${L.stepOf(recipe, d.ing)?.ing || "…"},` : "…";
  const preview = d.main || d.ing || d.conn ? `${connPart} she ${L.stepOf(recipe, d.main)?.past || "…"}.` : I.T("Build a sentence with the tiles below.", "Arma una oración con las fichas de abajo.");
  const fb = r.last;
  const fbText = !fb ? "" : fb.ok
    ? fb.same ? I.T("That is true! Now use a different connector.", "¡Es verdad! Ahora usa otro conector.") : I.T("True! That is what happened.", "¡Verdad! Eso es lo que pasó.")
    : fb.why === "same" ? I.T("Use two different steps in one sentence.", "Usa dos pasos distintos en una oración.")
      : fb.why === "parts" ? I.T("Choose a connector, a step and what she did.", "Elige un conector, un paso y lo que hizo.")
        : I.T("That did not happen in that order. Check what Mabel did first.", "Eso no pasó en ese orden. Revisa qué hizo Mabel primero.");
  return html`<div class="mb-panel mb-retell">
    <h2 class="mb-title" tabindex="-1" data-mb-focus>${I.T("Write what Mabel did", "Escribe lo que hizo Mabel")}</h2>
    <p>${I.T(`Write two true sentences about the ${recipe.name[0]}. Use two different connectors.`, `Escribe dos oraciones verdaderas sobre: ${recipe.name[1]}. Usa dos conectores distintos.`)}</p>
    ${did}
    ${r.lines.length ? html`<ol class="mb-lines" lang="en">${r.lines.map((l) => html`<li>${L.retellText(recipe, l)}</li>`)}</ol>` : ""}
    ${r.ok ? "" : html`<p class="mb-planline" role="status" aria-live="polite" lang="en">${preview}</p>
    <fieldset class="mb-group"><legend>${I.T("Connector", "Conector")}</legend><div class="mb-tiles">${conns.map((c) => html`<button type="button" class="mb-tile mb-tw${d.conn === c ? " is-on" : ""}" data-mb-conn="${c}" aria-pressed="${d.conn === c}" lang="en">${connText(c)}</button>`)}</div></fieldset>
    ${d.conn === "while" ? "" : html`<fieldset class="mb-group"><legend>${I.T("…ing step", "Paso con …ing")}</legend><div class="mb-tiles">${recipe.steps.map((x) => html`<button type="button" class="mb-tile${d.ing === x.id ? " is-on" : ""}" data-mb-ing="${x.id}" aria-pressed="${d.ing === x.id}" lang="en">${x.ing}</button>`)}</div></fieldset>`}
    <fieldset class="mb-group"><legend>${I.T("What she did", "Lo que hizo")}</legend><div class="mb-tiles">${recipe.steps.map((x) => html`<button type="button" class="mb-tile${d.main === x.id ? " is-on" : ""}" data-mb-main="${x.id}" aria-pressed="${d.main === x.id}" lang="en">she ${x.past}</button>`)}</div></fieldset>
    <div class="mb-actions"><button type="button" class="btn btn-primary" data-mb-add>${icon("check")}${I.T("Add my sentence", "Agregar mi oración")}</button></div>`}
    <div class="mb-feedback" role="status" aria-live="polite">${fbText ? html`<p class="mb-out ${fb.ok ? "mb-out-bake" : "mb-out-confused"}">${fbText}</p>` : ""}</div>
    <div class="gs-actions"><button type="button" class="btn btn-primary btn-big" data-mb-finish ${r.ok ? "" : "disabled"}>${icon("arrow-right")}${I.T("Finish the night", "Terminar la noche")}</button></div>
  </div>`;
}

export default {
  id: "moonlight-bakery",

  init(env) {
    const band = L.bandOf(env.band);
    const s = {
      v: 1, band, seed: Math.floor(env.rng() * 1e6) + 1,
      nights: env.count(L.NIGHTS, 1), night: 0, order: 0, losses: 0,
      lamps: L.LAMPS, hintsLeft: HINTS[lvOf(env)], baked: 0, bakedNight: 0, smooths: 0,
      phase: "story", ev: 0, flat: false,
      orders: [], plan: [], sel: -1, pending: "", last: null, hint: null, tries: 0, hintsOrder: 0,
      lastBake: null, retell: null,
    };
    resetNight(s, env);
    return s;
  },

  done: (s) => s.phase === "finished",
  progress: (s) => ({ done: s.night * L.ORDERS_PER_NIGHT + s.bakedNight, total: s.nights * L.ORDERS_PER_NIGHT }),

  view(s, env) {
    const I = env.I;
    labelI = I;
    const lv = lvOf(env);
    const recipe = recipeNow(s);
    const narr = narrationOn(lv);
    if (!webglChecked && typeof document !== "undefined") { webglChecked = true; if (!webglPossible()) noWebGL = true; }
    const flat = s.flat || noWebGL;
    const total = s.nights * L.ORDERS_PER_NIGHT;

    const lamps = html`<span class="mb-lamps" role="img" aria-label="${I.S(`${s.lamps} of ${L.LAMPS} oven lamps lit`, `${s.lamps} de ${L.LAMPS} luces del horno encendidas`)}">${[0, 1, 2].map((i) => lampHTML(i < s.lamps))}</span>`;
    const shelf = html`<span class="mb-shelfbar" role="img" aria-label="${I.S(`${s.baked} of ${total} orders on the shelf`, `${s.baked} de ${total} pedidos en el estante`)}">${Array.from({ length: total }, (_, i) => html`<span class="mb-loaf${i < s.baked ? " is-on" : ""}" aria-hidden="true"></span>`)}</span>`;
    const hud = html`<div class="mb-hud">
      <p class="mb-night"><strong>${I.T(`Night ${s.night + 1} of ${s.nights}`, `Noche ${s.night + 1} de ${s.nights}`)}</strong>${s.phase === "order" ? html` · ${I.T(`Order ${s.order + 1} of ${L.ORDERS_PER_NIGHT}`, `Pedido ${s.order + 1} de ${L.ORDERS_PER_NIGHT}`)}` : ""}</p>
      ${shelf}${lamps}
      <div class="mb-toggles">
        ${noWebGL
          ? html`<button type="button" class="mb-toggle" data-mb-flat disabled>${icon("grid")}<span>${I.T("3D not available on this device", "3D no disponible en este equipo")}</span></button>`
          : html`<button type="button" class="mb-toggle" data-mb-flat aria-pressed="${flat}">${icon(flat ? "worlds" : "grid")}<span>${flat ? I.T("3D view", "Vista 3D") : I.T("Picture view", "Vista de imágenes")}</span></button>`}
        <button type="button" class="mb-toggle" data-mb-narr aria-pressed="${narr}">${icon("listening")}<span>${I.T("Mabel's voice", "Voz de Mabel")}: ${narr ? I.T("on", "sí") : I.T("off", "no")}</span></button>
      </div>
    </div>`;

    // The bakery as pictures. With 3D on it is the screen-reader view; with 3D off it is the view.
    const moonAt = Math.round((s.baked / Math.max(1, total)) * 100);
    const lastSlots = s.last?.slots;
    const flatView = html`<div class="mb-flat">
      <h3 class="mb-sr">${I.T("The bakery", "La panadería")}</h3>
      <div class="mb-window" aria-hidden="true"><span class="mb-moon" style="left:${8 + moonAt * 0.78}%"></span></div>
      <p class="mb-sr">${I.T(`The moon has moved ${moonAt} percent across the window.`, `La luna avanzó ${moonAt} por ciento por la ventana.`)}</p>
      <div class="mb-flat-row">
        <div class="mb-flat-order">${raw(itemSVG(recipe.item, 72, s.last?.type === "broken" ? "is-flat-bake" : ""))}<span>${I.T(`Order: ${recipe.name[0]}`, `Pedido: ${recipe.name[1]}`)}</span></div>
        <div class="mb-flat-oven">${lamps}<span>${I.T("Oven lamps", "Luces del horno")}</span></div>
      </div>
      ${lastSlots ? html`<div class="mb-flat-did"><p class="mb-label">${s.last.type === "bake" ? I.T("What Mabel did", "Lo que hizo Mabel") : I.T("What Mabel did before it went wrong", "Lo que hizo Mabel antes de que saliera mal")}</p>${slotsList(recipe, s.last.type === "broken" ? lastSlots.slice(0, s.last.slot + 1) : lastSlots, I)}</div>` : ""}
    </div>`;
    const world = html`<div class="mb-world${flat ? " is-flat" : ""}"><div class="mb-3d-slot" data-mb-3d></div>${flatView}</div>`;

    let panel;
    if (s.phase === "story") {
      panel = html`<div class="mb-panel mb-story">
        <h2 class="mb-title" tabindex="-1" data-mb-focus>${I.T("Moonlight Bakery", "La panadería de la luna")}</h2>
        <p class="mb-tale">${T2(I, STORY[0])}</p>
        <ul class="mb-howto">
          <li>${I.T("Tap a step on the counter, then a time word for it.", "Toca un paso del mostrador y luego una palabra de tiempo.")}</li>
          <li>${I.T("Mabel does the steps in the order your time words say.", "Mabel hace los pasos en el orden que dicen tus palabras de tiempo.")}</li>
          <li>${I.T("A step done too soon dims an oven lamp. No lamps left: morning comes and the night starts again.", "Un paso hecho demasiado pronto apaga una luz del horno. Sin luces llega la mañana y la noche empieza de nuevo.")}</li>
        </ul>
        <div class="gs-actions"><button type="button" class="btn btn-primary btn-big" data-mb-start>${icon("play")}${I.T("Open the bakery", "Abrir la panadería")}</button></div>
      </div>`;
    } else if (s.phase === "order") {
      const told = new Set(s.plan.map((p) => p.step));
      const counter = s.orders[s.order].counter.filter((id) => !told.has(id));
      const words = L.wordsFor(s.band, recipe);
      const selIndex = s.sel >= 0 ? s.sel : s.plan.length;
      const nSteps = recipe.steps.length;
      const glow = lv === "A" ? L.glowWord(s.band, selIndex, Math.max(s.plan.length, selIndex + 1), nSteps) : lv === "B" && !s.plan.length ? "first" : "";
      const stepTiles = html`<fieldset class="mb-group"><legend>${I.T("Steps on the counter", "Pasos en el mostrador")}</legend>
        ${counter.length ? html`<div class="mb-tiles">${counter.map((id) => {
          const x = L.stepOf(recipe, id);
          return html`<button type="button" class="mb-tile mb-step" data-mb-step="${id}" lang="en">${lv === "A" ? raw(stepSVG(x.pic, 34)) : ""}<span class="mb-tile-w">${x.t[0]}</span>${lv === "A" ? html`<span class="mb-gloss" lang="es">${x.t[1]}</span>` : ""}</button>`;
        })}</div>` : html`<p class="fine">${I.T("Every step is in your plan.", "Todos los pasos están en tu plan.")}</p>`}
      </fieldset>`;
      const wordTiles = html`<fieldset class="mb-group"><legend>${s.sel >= 0 ? I.T(`Time word for sentence ${s.sel + 1}`, `Palabra de tiempo para la oración ${s.sel + 1}`) : I.T("Time words", "Palabras de tiempo")}</legend>
        <div class="mb-tiles">${words.map((w) => {
          const on = s.sel >= 0 ? s.plan[s.sel]?.word === w : s.pending === w;
          return html`<button type="button" class="mb-tile mb-tw${on ? " is-on" : ""}${glow === w ? " is-glow" : ""}" data-mb-word="${w}" aria-pressed="${on}" lang="en">${L.timeText(w, recipe, "en")}${lv === "A" ? html`<span class="mb-gloss" lang="es">${L.timeText(w, recipe, "es")}</span>` : ""}${glow === w ? html`<span class="mb-sr">${I.S(" (fits here)", " (encaja aquí)")}</span>` : ""}</button>`;
        })}</div></fieldset>`;
      const planList = s.plan.length
        ? html`<ol class="mb-plan" aria-label="${I.S("Your plan", "Tu plan")}">${s.plan.map((p, i) => html`<li class="mb-sentence${s.sel === i ? " is-sel" : ""}${p.word ? "" : " is-open"}">
            <button type="button" class="mb-say-line" data-mb-sel="${i}" aria-pressed="${s.sel === i}" lang="en">${lv === "A" ? raw(stepSVG(L.stepOf(recipe, p.step).pic, 28)) : ""}<span>${L.sentenceText(recipe, p, "en")}</span><span class="mb-sr">${s.sel === i ? I.S(" Chosen: tap a time word to change it.", " Elegida: toca una palabra de tiempo para cambiarla.") : I.S(" Tap to choose this sentence.", " Toca para elegir esta oración.")}</span></button>
            ${lv === "C" ? html`<button type="button" class="mb-mini" data-mb-up="${i}" ${i === 0 ? "disabled" : ""} aria-label="${I.S(`Move sentence ${i + 1} up`, `Subir la oración ${i + 1}`)}">${icon("chevron-down", "mb-up")}</button><button type="button" class="mb-mini" data-mb-down="${i}" ${i === s.plan.length - 1 ? "disabled" : ""} aria-label="${I.S(`Move sentence ${i + 1} down`, `Bajar la oración ${i + 1}`)}">${icon("chevron-down")}</button>` : ""}
            <button type="button" class="mb-mini" data-mb-remove="${i}" aria-label="${I.S(`Take sentence ${i + 1} back to the counter`, `Devolver la oración ${i + 1} al mostrador`)}">${icon("x")}</button>
          </li>`)}</ol>`
        : html`<p class="mb-planline">${I.T("Tap a step on the counter to start.", "Toca un paso del mostrador para empezar.")}</p>`;
      panel = html`<div class="mb-panel mb-order">
        <div class="mb-card">
          <div class="mb-card-pic">${raw(itemSVG(recipe.item, 76))}</div>
          <div><p class="mb-label">${I.T("Tonight's order", "Pedido de esta noche")}</p>
          <p class="mb-card-name" lang="en">${recipe.name[0]}${lv === "A" ? html` <span class="mb-gloss" lang="es">(${recipe.name[1]})</span>` : ""}</p>
          <p class="mb-mabel">${I.T("Mabel: “Yawn… tell me the steps. Use time words so I know the order.”", "Mabel: “Uaaah… dime los pasos. Usa palabras de tiempo para que sepa el orden.”")}</p></div>
        </div>
        <div class="mb-planbox">
          <p class="mb-label" id="mb-plan-l">${I.T("Your plan for Mabel", "Tu plan para Mabel")}</p>
          ${planList}
          <p class="mb-sr" role="status" aria-live="polite" lang="en">${s.plan.length ? L.planText(recipe, s.plan, "en") : ""}</p>
          ${lv === "A" && s.plan.length ? html`<p class="mb-gloss-line" lang="es">(${L.planText(recipe, s.plan, "es")})</p>` : ""}
          <div class="mb-actions">
            <button type="button" class="btn btn-primary btn-big mb-send" data-mb-send>${icon("arrow-right")}${I.T("Tell Mabel", "Decírselo a Mabel")}</button>
            <button type="button" class="btn" data-mb-say ${s.plan.length ? "" : "disabled"}>${icon("listening")}${I.T("Hear my plan", "Oír mi plan")}</button>
            <button type="button" class="btn" data-mb-clear ${s.plan.length ? "" : "disabled"}>${icon("x")}${I.T("Clear", "Borrar")}</button>
            <button type="button" class="btn" data-mb-hint>${icon("help")}${I.T(`Peek at the recipe card (${s.hintsLeft} left${PEEK_COST[lv] > 1 ? `, costs ${PEEK_COST[lv]}` : ""})`, `Mirar la receta (quedan ${s.hintsLeft}${PEEK_COST[lv] > 1 ? `, cuesta ${PEEK_COST[lv]}` : ""})`)}</button>
          </div>
        </div>
        ${lv === "C" ? html`<p class="mb-rule fine">${I.T("Stretch: move sentences anywhere. Mabel follows the time words, not the list.", "Reto: mueve las oraciones a cualquier lugar. Mabel sigue las palabras de tiempo, no la lista.")}</p>` : ""}
        <div class="mb-feedback" role="status" aria-live="polite">${s.last ? html`<p class="mb-out mb-out-${s.last.type}">${outcomeText(s, I)}</p>` : ""}${s.hint ? html`<p class="mb-hint">${icon("help")}${hintText(s, I)}</p>` : ""}</div>
        <div class="mb-board">${stepTiles}${wordTiles}</div>
      </div>`;
    } else if (s.phase === "baked") {
      panel = html`<div class="mb-panel mb-won">
        <h2 class="mb-title" tabindex="-1" data-mb-focus>${s.last?.smooth && recipe.par ? I.T("Smooth morning! On the shelf.", "¡Mañana tranquila! Al estante.") : I.T("Golden! On the shelf.", "¡Dorado! Al estante.")}</h2>
        <p class="mb-planline" lang="en">${L.planText(recipe, s.plan, "en")}</p>
        <p class="mb-out mb-out-bake" role="status">${outcomeText(s, I)}</p>
        <div class="gs-actions"><button type="button" class="btn btn-primary btn-big" data-mb-next>${icon("arrow-right")}${s.order + 1 >= L.ORDERS_PER_NIGHT ? I.T("Finish the night", "Terminar la noche") : I.T("Next order", "Siguiente pedido")}</button></div>
      </div>`;
    } else if (s.phase === "retell") {
      panel = retellPanel(s, env);
    } else if (s.phase === "nightEnd") {
      const last = s.night + 1 >= s.nights;
      panel = html`<div class="mb-panel mb-night-end">
        <h2 class="mb-title" tabindex="-1" data-mb-focus>${I.T(`Night ${s.night + 1} is done!`, `¡La noche ${s.night + 1} terminó!`)}</h2>
        <p>${I.T(`${s.baked} orders are on the shelf.`, `Hay ${s.baked} pedidos en el estante.`)}${L.BANDS[s.band].words.includes("meanwhile") ? I.T(` Smooth morning stars: ${s.smooths}.`, ` Estrellas de mañana tranquila: ${s.smooths}.`) : ""}</p>
        ${last ? "" : html`<p class="mb-tale">${T2(I, STORY[Math.min(2, s.night + 1)])}</p>`}
        <div class="gs-actions"><button type="button" class="btn btn-primary btn-big" data-mb-night>${icon("arrow-right")}${last ? I.T("Open the shop at sunrise", "Abrir la tienda al amanecer") : I.T("Start the next night", "Empezar la siguiente noche")}</button></div>
      </div>`;
    } else if (s.phase === "morning") {
      panel = html`<div class="mb-panel mb-morning">
        <h2 class="mb-title" tabindex="-1" data-mb-focus>${I.T("Morning came too soon", "La mañana llegó muy pronto")}</h2>
        <p>${I.T("All three oven lamps went dark, so tonight's shelf is empty. Orders from earlier nights are still there. Mabel had a nap, and new orders are waiting.", "Las tres luces del horno se apagaron, así que el estante de esta noche está vacío. Los pedidos de noches anteriores siguen ahí. Mabel durmió un poco y hay pedidos nuevos.")}</p>
        <p class="fine">${I.T("Tip: before you tell Mabel, check that every step comes after the steps it needs.", "Consejo: antes de decírselo a Mabel, revisa que cada paso venga después de los pasos que necesita.")}</p>
        <div class="gs-actions"><button type="button" class="btn btn-primary btn-big" data-mb-retry>${icon("retry")}${I.T("Try the night again", "Intentar la noche otra vez")}</button></div>
      </div>`;
    } else {
      panel = html`<div class="mb-panel"><p role="status">${I.T("The shelf is full and the shop is open. Well done!", "El estante está lleno y la tienda está abierta. ¡Muy bien!")}</p></div>`;
    }

    return html`<section class="mb mb-band-${s.band} mb-lv-${lv}" data-mechanic="narrate-to-bake" data-mb-phase="${s.phase}" aria-label="${I.S("Moonlight Bakery", "La panadería de la luna")}">
      ${hud}
      <div class="mb-main">${world}${panel}</div>
      ${lv === "A" ? html`<p class="mb-draft fine">${I.T("Spanish words are an unreviewed draft.", "Las palabras en español son un borrador sin revisar.")}</p>` : ""}
    </section>`;
  },

  click(el, s, env) {
    const b = el.closest?.("button");
    if (!b || b.disabled) return false;
    const d = b.dataset || {};
    const lv = lvOf(env);
    const has = (a) => b.hasAttribute?.(a);
    if (has("data-mb-flat")) { s.flat = !s.flat; focusSel = "[data-mb-flat]"; return true; }
    if (has("data-mb-narr")) {
      const next = !narrationOn(lv);
      try { localStorage.setItem(NARR_KEY, next ? "on" : "off"); } catch {}
      if (!next) try { SPEECH?.stop?.(); } catch {}
      focusSel = "[data-mb-narr]";
      return true;
    }
    if (has("data-mb-say")) { say(L.planText(recipeNow(s), s.plan, "en")); return false; }
    if (has("data-mb-start")) {
      s.phase = "order"; focusSel = ".mb-step";
      if (narrationOn(lv)) say("Yawn. Tell me the steps. Use time words so I know the order.");
      return true;
    }
    if (has("data-mb-next")) {
      if (s.phase !== "baked") return false;
      s.order += 1;
      if (s.order >= L.ORDERS_PER_NIGHT) {
        s.order = L.ORDERS_PER_NIGHT - 1;
        if (L.BANDS[s.band].retell && s.lastBake) { startRetell(s); s.phase = "retell"; }
        else s.phase = "nightEnd";
        sfx("playWaveComplete"); focusSel = "[data-mb-focus]";
      } else { newOrder(s); s.phase = "order"; focusSel = ".mb-step"; }
      return true;
    }
    if (has("data-mb-night")) {
      s.night += 1;
      if (s.night >= s.nights) { s.night = s.nights - 1; s.phase = "finished"; sfx("playVictory"); return true; }
      resetNight(s, env);
      s.phase = "order"; focusSel = ".mb-step";
      return true;
    }
    if (has("data-mb-retry")) {
      s.losses += 1;
      s.baked -= s.bakedNight;
      resetNight(s, env);
      s.phase = "order"; focusSel = ".mb-step"; sfx("playRecovery");
      return true;
    }
    if (s.phase === "retell") return retellClick(b, d, s, env);
    if (s.phase !== "order") return false;
    const recipe = recipeNow(s);
    if (d.mbStep) {
      const id = String(d.mbStep);
      if (!L.stepOf(recipe, id) || s.plan.some((p) => p.step === id)) return false;
      s.plan.push({ step: id, word: s.pending || "" });
      s.sel = s.pending ? -1 : s.plan.length - 1;
      s.pending = "";
      s.last = null;
      sfx("playClick");
      if (lv === "A") say(L.stepOf(recipe, id).t[0]);
      focusSel = s.sel >= 0 ? ".mb-tw" : ".mb-step";
      return true;
    }
    if (d.mbWord) {
      const w = String(d.mbWord);
      if (!L.wordsFor(s.band, recipe).includes(w)) return false;
      if (s.sel >= 0 && s.plan[s.sel]) {
        s.plan[s.sel].word = s.plan[s.sel].word === w ? "" : w;
        s.sel = s.plan[s.sel].word ? -1 : s.sel;
      } else s.pending = s.pending === w ? "" : w;
      s.last = null;
      sfx("playClick");
      if (lv === "A") say(L.timeText(w, recipe, "en"));
      focusSel = s.plan.length < recipe.steps.length ? ".mb-step" : "[data-mb-send]";
      return true;
    }
    if (d.mbSel !== undefined) {
      const i = Number(d.mbSel);
      if (!s.plan[i]) return false;
      s.sel = s.sel === i ? -1 : i;
      focusSel = s.sel >= 0 ? ".mb-tw" : `[data-mb-sel="${i}"]`;
      return true;
    }
    if (d.mbRemove !== undefined) {
      const i = Number(d.mbRemove);
      if (!s.plan[i]) return false;
      s.plan.splice(i, 1);
      s.sel = -1; s.last = null;
      focusSel = s.plan.length ? `[data-mb-sel="${Math.min(i, s.plan.length - 1)}"]` : ".mb-step";
      return true;
    }
    if (lv === "C" && (d.mbUp !== undefined || d.mbDown !== undefined)) {
      const i = Number(d.mbUp ?? d.mbDown);
      const j = d.mbUp !== undefined ? i - 1 : i + 1;
      if (!s.plan[i] || !s.plan[j]) return false;
      [s.plan[i], s.plan[j]] = [s.plan[j], s.plan[i]];
      s.sel = -1;
      focusSel = `[data-mb-${d.mbUp !== undefined ? "up" : "down"}="${j}"]`;
      return true;
    }
    if (has("data-mb-clear")) { s.plan = []; s.sel = -1; s.pending = ""; s.last = null; focusSel = ".mb-step"; return true; }
    if (has("data-mb-hint")) {
      const cost = PEEK_COST[lv];
      if (s.hintsLeft < cost) { s.last = { type: "nohint" }; focusSel = "[data-mb-hint]"; return true; }
      s.hintsLeft -= cost;
      s.hintsOrder += 1;
      s.hint = L.peek(recipe, s.plan);
      env.use?.("hint");
      sfx("playHint");
      if (narrationOn(lv)) say(hintText(s, ENV_EN));
      focusSel = "[data-mb-hint]";
      return true;
    }
    if (has("data-mb-send")) {
      focusSel = "[data-mb-send]";
      s.hint = null;
      const v = L.judgePlan(recipe, s.plan);
      if (v.type === "confused") {
        s.ev += 1;
        s.last = { type: "confused", reason: v.reason };
        sfx("playHint");
      } else {
        s.tries += 1;
        s.ev += 1;
        if (v.type === "bake") {
          s.baked += 1; s.bakedNight += 1;
          if (v.smooth && recipe.par) s.smooths += 1;
          s.last = { type: "bake", slots: v.slots, smooth: v.smooth };
          s.lastBake = { recipe: recipe.id, slots: v.slots };
          s.phase = "baked";
          focusSel = "[data-mb-next]";
          env.report({ id: `n${s.night + 1}o${s.order + 1}`, skill: "Speaking", ok: true, first: s.tries === 1 && !s.hintsOrder, hints: s.hintsOrder, revised: s.tries > 1 });
          sfx("playCorrect");
          if (v.smooth && recipe.par) sfx("playLevelUp");
        } else {
          s.lamps -= 1;
          s.last = { type: "broken", slots: v.slots, at: v.at, slot: v.slot };
          sfx("playError");
          if (s.lamps <= 0) { s.phase = "morning"; focusSel = "[data-mb-focus]"; sfx("playGameOver"); }
        }
      }
      if (narrationOn(lv)) say(outcomeText(s, ENV_EN));
      return true;
    }
    return false;
  },

  key(e, s) {
    // Escape lets go of the chosen sentence; every action is a real button, so Tab, Enter and Space already work.
    if (e.key === "Escape" && s.phase === "order" && (s.sel >= 0 || s.pending)) { s.sel = -1; s.pending = ""; focusSel = ".mb-step"; return true; }
    return false;
  },

  mount(root, s, env) {
    ensureStylesheet("moonlight-bakery.css");
    const reduced = !motionOK();
    const want = focusSel && root.querySelector(focusSel);
    focusSel = "";
    if (want) try { want.focus({ preventScroll: true }); } catch {}
    const slot = root.querySelector("[data-mb-3d]");
    const worldEl = root.querySelector(".mb-world");
    if (!slot) return null;
    if (s.flat || noWebGL) {
      return () => { setTimeout(() => { if (STAGE && !STAGE.node.isConnected && !document.querySelector(".mb")) disposeStage(); }, 0); };
    }
    if (!STAGE) {
      if (!webglPossible()) { noWebGL = true; worldEl?.classList.add("is-flat"); return null; }
      const node = document.createElement("div");
      node.className = "mb-3d";
      STAGE = { node, ctrl: null, lastEv: s.ev, promise: null };
      const st = STAGE;
      st.promise = import("./moonlight-bakery-scene.js").then((m) => m.mountBakery(node, {
        reduced,
        onFallback: () => { noWebGL = true; markFlat(); disposeStage(); },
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
      // Called before every re-render and when the page is left. If the stage is not back on the page by the next
      // mount, the page was left: free the GPU memory and the WebGL context.
      setTimeout(() => { if (STAGE === st && !st.node.isConnected) disposeStage(); }, 0);
    };
  },

  unmount() { disposeStage(); },

  plan(s, { wrong } = {}, env) {
    if (s.phase === "story") return [{ click: "[data-mb-start]" }];
    if (s.phase === "baked") return [{ click: "[data-mb-next]" }];
    if (s.phase === "nightEnd") return [{ click: "[data-mb-night]" }];
    if (s.phase === "morning") return [{ click: "[data-mb-retry]" }];
    if (s.phase === "retell") {
      const r = s.retell;
      const recipe = L.recipeOf(s.band, r.recipe);
      if (r.kind === "pick") return [{ click: `[data-mb-pickline="${r.answer}"]` }, { click: "[data-mb-finish]" }];
      const out = [];
      for (const line of L.sampleRetell(recipe, r.slots)) out.push({ click: `[data-mb-conn="${line.conn}"]` }, { click: `[data-mb-ing="${line.ing}"]` }, { click: `[data-mb-main="${line.main}"]` }, { click: "[data-mb-add]" });
      out.push({ click: "[data-mb-finish]" });
      return out;
    }
    if (s.phase !== "order") return [];
    const recipe = recipeNow(s);
    const out = [];
    if (s.plan.length) out.push({ click: "[data-mb-clear]" });
    const order = L.rightOrder(recipe);
    if (wrong) order.reverse(); // the last step told first: it runs before what it needs
    const words = L.sequenceWords(s.band, order.length);
    order.forEach((id, i) => out.push({ click: `[data-mb-step="${id}"]` }, { click: `[data-mb-word="${words[i]}"]` }));
    out.push({ click: "[data-mb-send]" });
    if (!wrong) out.push({ click: "[data-mb-next]" });
    return out;
  },

  validate(content) {
    const errors = [];
    for (const band of Object.keys(content.bands || {})) {
      if (!L.BANDS[band]) { errors.push(`no bakery rules for band ${band}`); continue; }
      const b = content.bands[band];
      for (const w of b.words || []) if (!L.TIME[w]) errors.push(`${band}: unknown time word ${w}`);
      for (const r of b.recipes || []) if (!L.recipeOf(band, r.id)) errors.push(`${band}: unknown recipe ${r.id}`);
      try {
        for (const o of L.makeNight(band, 0, 7)) {
          const recipe = L.recipeOf(band, o.recipe);
          const order = L.rightOrder(recipe);
          if (L.judgePlan(recipe, order.map((step, i) => ({ step, word: L.sequenceWords(band, order.length)[i] }))).type !== "bake") errors.push(`${band}: ${o.recipe} has no right plan`);
        }
      } catch (err) { errors.push(`${band}: ${err.message}`); }
    }
    return errors;
  },
};

function retellClick(b, d, s, env) {
  const r = s.retell;
  if (!r) return false;
  const has = (a) => b.hasAttribute?.(a);
  const recipe = L.recipeOf(s.band, r.recipe);
  if (has("data-mb-finish")) {
    if (!r.ok) return false;
    s.phase = "nightEnd"; focusSel = "[data-mb-focus]";
    return true;
  }
  if (r.kind === "pick") {
    if (d.mbPickline === undefined || r.ok) return false;
    const i = Number(d.mbPickline);
    if (!r.choices[i]) return false;
    r.chosen = i;
    r.tries += 1;
    if (r.choices[i].ok) {
      r.ok = true;
      env.report({ id: `n${s.night + 1}retell`, skill: "Writing", ok: true, first: r.tries === 1, hints: 0, revised: r.tries > 1 });
      sfx("playCorrect"); focusSel = "[data-mb-finish]";
    } else { sfx("playError"); focusSel = `[data-mb-pickline="${i}"]`; }
    return true;
  }
  if (r.ok) return false;
  if (d.mbConn) { r.draft.conn = String(d.mbConn); if (r.draft.conn === "while") r.draft.ing = ""; r.last = null; focusSel = `[data-mb-conn="${r.draft.conn}"]`; return true; }
  if (d.mbIng) { if (!L.stepOf(recipe, d.mbIng)) return false; r.draft.ing = String(d.mbIng); r.last = null; focusSel = `[data-mb-ing="${r.draft.ing}"]`; return true; }
  if (d.mbMain) { if (!L.stepOf(recipe, d.mbMain)) return false; r.draft.main = String(d.mbMain); r.last = null; focusSel = `[data-mb-main="${r.draft.main}"]`; return true; }
  if (has("data-mb-add")) {
    const verdict = L.judgeRetell(recipe, r.slots, r.draft);
    focusSel = "[data-mb-add]";
    if (!verdict.ok) { r.tries += 1; r.last = verdict; sfx("playError"); return true; }
    if (r.lines.some((l) => l.conn === r.draft.conn)) { r.last = { ok: true, same: true }; return true; }
    r.lines.push({ ...r.draft });
    r.draft = { conn: "", ing: "", main: "" };
    r.last = { ok: true };
    sfx("playCorrect");
    if (L.retellDone(r.lines)) {
      r.ok = true;
      env.report({ id: `n${s.night + 1}retell`, skill: "Writing", ok: true, first: r.tries === 0, hints: 0, revised: r.tries > 0 });
      focusSel = "[data-mb-finish]";
    } else focusSel = "[data-mb-conn]";
    return true;
  }
  return false;
}

function sync(st, s, env, first) {
  const c = st.ctrl;
  if (!c) return;
  const recipe = recipeNow(s);
  const total = s.nights * L.ORDERS_PER_NIGHT;
  c.setOrder(recipe.item, `${s.night}-${s.order}-${s.losses}`, s.phase !== "order" && s.phase !== "morning" && s.phase !== "story");
  // play first: a bake in flight holds the new shelf count until it lands on the shelf
  if (!first && s.ev > st.lastEv && s.last && ["bake", "broken", "confused"].includes(s.last.type)) {
    const acts = (s.last.slots || []).map((slot) => slot.map((id) => L.stepOf(recipe, id).pic));
    c.play({ type: s.last.type, acts, at: s.last.slot ?? -1, item: recipe.item });
  }
  st.lastEv = s.ev;
  c.setLamps(s.lamps);
  c.setShelf(s.baked);
  c.setMoon(s.baked / Math.max(1, total));
}
