// Four local-only practice exhibits. Completion records visits, never proficiency or test readiness.
import { CLUE_EVIDENCE, MUSEUM_EXHIBITS, museumContent } from "../content/museum.js";
import { labBackHTML } from "../future-language/lab-bar.js";
import { i18nFor } from "../i18n.js";
import { canSpeak, speak, stop } from "../speech.js";
import { BASE, ensureStylesheet, html, raw, safeJson, storage, toHtml } from "../util.js";
import { RELAY_PHRASES, clarity, evidenceSentences, explainsChoice, explainsOrder, isClueWord, supportsAnswer, machineOutput, machineValues, radioSentence, relayArrived, relayGap, relayRocks, relayTarget, runRoute, strongClues, textTokens, tierOf, usesWord, wordParts } from "../museum/living.js";
import { characterMotionAllowed, createCharacter } from "../ui/character-state.js";
import { readSupport, recordAttempt, restoreSupport } from "../ui/support-fade.js";
import { boardHTML, crossingHTML, draftsHTML, evidenceHTML, guideHTML, harborMapHTML, lineFor, machineHTML, notesHTML, relayHTML, relayRun, supportHTML, tapWordsHTML, useHTML, wallHTML, wordWallHTML, writeHTML } from "./museum-living.js";
import { createKeptStage } from "./rive-keep.js";

const CONFIG = Object.freeze({ version: 1, key: "accessPracticeLab:v1:museum:", maxNote: 1200, maxSentence: 220, maxWrite: 240 });
// The Word Parts stage (assets/rive/word-parts.riv): the machine's slots. It draws what the machine already shows.
const wordStage = createKeptStage("word-parts", { slot: "[data-wp-stage]", fallback: "[data-wp-fallback]" });
const SCENES = { clue: "harbor", sentence: "garden", listening: "observatory", words: "machine" };
const ART = `${BASE}/pictures/museum`;
const href = (id, band) => `${BASE}/museum${id ? `/${id}` : ""}?grades=${encodeURIComponent(band)}`;
const key = (band) => CONFIG.key + band;
const LAST_KEY = "accessPracticeLab:v1:museum-last";
const BANDS = [["K", "Kindergarten", "Kínder"], ["1", "Grade 1", "Grado 1"], ["2-3", "Grades 2–3", "Grados 2–3"], ["3-5", "Grades 4–5", "Grados 4–5"], ["6-8", "Grades 6–8", "Grados 6–8"]];
const readLast = () => { const v = safeJson(storage.get(LAST_KEY), null); return v && BANDS.some(([b]) => b === v.band) ? v : null; };
const doorsHref = () => `${BASE}/museum?doors=1`;
function doorsHTML(I, ctx) {
  return html`<ul class="lm-doors" aria-label="${I.S("Choose your grade", "Elige tu grado")}">${BANDS.map(([band, en, es]) => {
    const clue = museumContent(band).clue?.[0];
    return html`<li><a class="lm-door" href="${href("", band)}" data-museum-door><span class="lm-door-frame" aria-hidden="true"><span class="lm-door-leaf"></span></span><strong>${I.T(en, es)}</strong><span class="lm-door-peek" lang="en">${clue?.title || ""}</span></a></li>`;
  })}</ul>`;
}

function readState(band, content) {
  const stored = safeJson(storage.get(key(band)), {}) || {};
  const state = {};
  for (const exhibit of MUSEUM_EXHIBITS) {
    const tasks = content[exhibit.id];
    const old = stored[exhibit.id] || {};
    state[exhibit.id] = {
      index: Number.isInteger(old.index) ? Math.max(0, Math.min(tasks.length, old.index)) : 0,
      completed: Array.isArray(old.completed) ? old.completed.filter((id) => tasks.some((t) => t.id === id)) : [],
      orders: Object.fromEntries(tasks.map((t) => [t.id, Array.isArray(old.orders?.[t.id]) && t.chunks ? [...new Set(old.orders[t.id].filter((n) => Number.isInteger(n) && n >= 0 && n < t.chunks.length))] : []])),
      notes: Object.fromEntries(tasks.map((t) => [t.id, typeof old.notes?.[t.id] === "string" ? old.notes[t.id].slice(0, CONFIG.maxNote) : ""])),
      explained: Object.fromEntries(tasks.filter((t) => Number.isInteger(old.explained?.[t.id]) && old.explained[t.id] >= 0 && old.explained[t.id] < 8).map((t) => [t.id, old.explained[t.id]])),
      relayed: Array.isArray(old.relayed) ? old.relayed.filter((id) => tasks.some((t) => t.id === id)) : [],
      used: Object.fromEntries(tasks.map((t) => [t.id, typeof old.used?.[t.id] === "string" ? old.used[t.id].slice(0, CONFIG.maxSentence) : ""])),
      // The written step each reading and listening room saves (clue explanation, workshop reason, radio log).
      written: Object.fromEntries(tasks.map((t) => [t.id, typeof old.written?.[t.id] === "string" ? old.written[t.id].slice(0, CONFIG.maxWrite) : ""])),
      // Word-level work: words the student marked as clues, and the direction message they sailed.
      marked: Object.fromEntries(tasks.map((t) => [t.id, Array.isArray(old.marked?.[t.id]) ? old.marked[t.id].filter((n) => Number.isInteger(n) && n >= 0 && n < 400) : []])),
      sent: Object.fromEntries(tasks.map((t) => [t.id, Array.isArray(old.sent?.[t.id]) ? old.sent[t.id].filter((d) => ["north", "south", "east", "west"].includes(d)).slice(0, 10) : []])),
      support: readSupport(old.support),
      // A replay re-runs every language step; saved pins, relays and stamps stay until the replay redoes them.
      replay: old.replay === true,
      answered: Array.isArray(old.answered) ? old.answered.filter((id) => tasks.some((t) => t.id === id)) : [],
    };
  }
  return state;
}

const completedCount = (state) => MUSEUM_EXHIBITS.reduce((sum, ex) => sum + state[ex.id].completed.length, 0);
const titleOf = (I, ex) => I.T(ex.title, ex.esTitle);
const stamps = (state, content) => MUSEUM_EXHIBITS.filter((ex) => state[ex.id].completed.length === content[ex.id].length).length;

function collectionHTML(I, state, content) {
  const entries = MUSEUM_EXHIBITS.flatMap((ex) => content[ex.id].filter((t) => state[ex.id].notes[t.id]).map((t) => ({ ex, task: t, text: state[ex.id].notes[t.id] })));
  return html`<section class="lm-notebook" id="museumNotebook"><div><h2>${I.T("Your field notebook", "Tu cuaderno de campo")}</h2>
    <p>${I.T("Keep an explanation, a new word, or a question from each room. Your notes stay on this device.", "Guarda una explicación, una palabra nueva o una pregunta de cada sala. Tus notas quedan en este dispositivo.")}</p></div>
    <div class="lm-actions"><button type="button" class="btn" data-museum-export>${I.T("Download notebook", "Descargar cuaderno")}</button><button type="button" class="btn" data-museum-print>${I.T("Print notebook", "Imprimir cuaderno")}</button></div>
    <ul class="lm-shelf" aria-label="${I.S("Objects you collected", "Objetos que coleccionaste")}">${MUSEUM_EXHIBITS.flatMap((ex) => content[ex.id].filter((t) => state[ex.id].completed.includes(t.id)).map(() => html`<li class="lm-shelf-item lm-shelf-${ex.id}" title="${titleOf(I, ex)}"><span aria-hidden="true">${ex.id === "clue" ? "?" : ex.id === "sentence" ? "Aa" : ex.id === "listening" ? "◉" : "+"}</span><span class="visually-hidden">${titleOf(I, ex)}</span></li>`))}</ul>
    ${entries.length ? html`<div class="lm-notes-list">${entries.map((entry) => html`<article><h3>${titleOf(I, entry.ex)}</h3><p class="lm-note-context" lang="en">${entry.task.title || entry.task.prompt || entry.task.word || entry.task.direction}</p><p class="lm-note-text">${entry.text}</p></article>`)}</div>` : html`<p class="lm-empty">${I.T("Your first note can start with: I noticed…", "Tu primera nota puede empezar con: Observé que…")}</p>`}
  </section>`;
}

function roomCardsHTML(I, band, state, content) {
  return html`<div class="lm-rooms">${MUSEUM_EXHIBITS.map((ex) => {
    const room = state[ex.id];
    const done = room.completed.length;
    return html`<a class="lm-room lm-room-${ex.id}" href="${href(ex.id, band)}">
      <div class="lm-room-art"><img src="${ART}/${SCENES[ex.id]}.svg" width="960" height="640" loading="lazy" alt=""/><span class="lm-room-marker" aria-hidden="true">${ex.id === "clue" ? "?" : ex.id === "sentence" ? "Aa" : ex.id === "listening" ? "◉" : "+"}</span></div>
      <div class="lm-room-copy"><span class="lm-skill">${I.T(ex.skill, ex.esSkill)}</span><h3>${titleOf(I, ex)}</h3><p>${I.T(ex.description, ex.esDescription)}</p>
      <span class="lm-room-status">${done === content[ex.id].length ? I.T("Room stamp collected", "Sello de la sala conseguido") : done ? I.T(`${done} of ${content[ex.id].length} discoveries saved`, `${done} de ${content[ex.id].length} descubrimientos guardados`) : I.T("Step inside", "Entrar")}</span></div></a>`;
  })}</div>`;
}

function lobbyHTML(ctx, I, state, content) {
  return html`<div class="lm-museum">${labBackHTML(I, ctx.band)}<section class="lm-welcome"><div class="lm-welcome-copy"><p class="lm-location">${I.T("The Language Museum", "El Museo del Lenguaje")}</p>
    <h1 tabindex="-1">${I.T("English is a place to explore.", "El inglés es un lugar para explorar.")}</h1><p>${I.T("Follow a clue. Put an idea together. Hear something new. Choose a room and see what you discover.", "Sigue una pista. Construye una idea. Escucha algo nuevo. Elige una sala y descubre.")}</p>
    <div class="lm-actions"><a class="btn btn-primary" href="${href("clue", ctx.band)}">${I.T("Start at the harbor", "Empieza en el puerto")}</a><a class="lm-text-link" href="#museumRooms">${I.T("Choose a room", "Elige una sala")}</a><a class="lm-text-link" href="${doorsHref()}">${I.T("Change grade", "Cambiar de grado")}</a></div>
    <p class="lm-small">${I.T("Four rooms. No timer. Hints whenever you need them.", "Cuatro salas. Sin cronómetro. Pistas cuando las necesites.")}</p>
    <p class="lm-small"><a class="lm-text-link" href="${BASE}/language-museum?grades=${encodeURIComponent(ctx.band)}" data-museum-wing>${I.T("Visit the Studio Wing: five painted exhibits and TWR writing labs", "Visita el Ala del Estudio: cinco salas pintadas y talleres de escritura TWR")}</a></p></div>
    <div class="lm-hero-art"><img src="${ART}/harbor.svg" width="960" height="640" fetchpriority="high" alt="${I.S("An illustrated harbor with a lighthouse, sailboat, and winding waterfront path.", "Un puerto ilustrado con un faro, un velero y un camino junto al agua.")}"/><span class="lm-art-caption">${I.T("A little curiosity opens a lot of doors.", "Un poco de curiosidad abre muchas puertas.")}</span></div></section>
    ${harborMapHTML(I, MUSEUM_EXHIBITS, state, content, (id) => href(id, ctx.band))}
    <section class="lm-passport" aria-label="${I.S("Museum visit progress", "Progreso de la visita al museo")}"><div><strong>${I.T("Your museum trail", "Tu recorrido por el museo")}</strong><p>${I.T("Collect a room stamp by completing its four discoveries. Revisit any room.", "Completa los cuatro descubrimientos de una sala para conseguir su sello. Vuelve a cualquier sala.")}</p></div>
      <div class="lm-stamps">${MUSEUM_EXHIBITS.map((ex) => html`<a class="lm-stamp ${state[ex.id].completed.length === content[ex.id].length ? "is-collected" : ""}" href="${href(ex.id, ctx.band)}"><span aria-hidden="true">${state[ex.id].completed.length === content[ex.id].length ? "✓" : "○"}</span>${titleOf(I, ex)}</a>`)}</div><p class="lm-trail-total">${I.T(`${stamps(state, content)} of 4 room stamps`, `${stamps(state, content)} de 4 sellos`)}</p></section>
    <section id="museumRooms" class="lm-gallery"><div class="lm-gallery-heading"><h2>${I.T("Where will you go first?", "¿Adónde irás primero?")}</h2><p>${I.T("Each room gives you a different way to use English.", "Cada sala te da una forma distinta de usar el inglés.")}</p></div>${roomCardsHTML(I, ctx.band, state, content)}</section>
    ${collectionHTML(I, state, content)}
    <section class="lm-daily-invitation"><div><h2>${I.T("A small discovery for today", "Un pequeño descubrimiento para hoy")}</h2><p>${I.T("Link words, read a short story, and save vocabulary to revisit. A different story from the collection is featured each day.", "Relaciona palabras, lee un cuento corto y guarda vocabulario para repasar. Cada día destacamos un cuento distinto de la colección.")}</p></div><a class="btn btn-primary" href="${BASE}/daily-discovery?grades=${ctx.band}">${I.T("Open Daily Discovery", "Abrir Descubrimiento del día")}</a></section><aside class="lm-guide"><h2>${I.T("Make it your own", "Hazlo a tu manera")}</h2><p>${I.T("Choose your grade in the menu for different challenges. Use English, Spanish help, or both. Younger explorers can listen and work with an adult. These are practice activities, not an assessment.", "Elige tu grado en el menú para ver otros retos. Usa inglés, ayuda en español o ambos. Los exploradores más pequeños pueden escuchar y trabajar con una persona adulta. Estas actividades son práctica, no una evaluación.")}</p><a href="${BASE}/explore/play?grades=${ctx.band}">${I.T("Explore more games and worlds", "Explora más juegos y mundos")}</a></aside>
    <p class="lm-storage-note" data-museum-save role="status">${I.T("Progress and notes save on this device.", "El progreso y las notas se guardan en este dispositivo.")}</p></div>`;
}

const SPECIMENS = {
  harbor: [
    [23, 40, "lighthouse", "faro", "A lighthouse helps people find the shore.", "Un faro ayuda a las personas a encontrar la costa."],
    [67, 65, "sail", "vela", "A sail catches the wind to move a boat.", "Una vela aprovecha el viento para mover un barco."],
    [30, 81, "dock", "muelle", "A dock is a place where boats stop beside the shore.", "Un muelle es un lugar donde los barcos se detienen junto a la costa."],
  ],
  garden: [
    [27, 43, "greenhouse", "invernadero", "A greenhouse lets in light and shelters plants.", "Un invernadero deja entrar la luz y protege las plantas."],
    [23, 77, "seedling", "plántula", "A seedling is a young plant that has grown from a seed.", "Una plántula es una planta joven que ha crecido de una semilla."],
    [56, 81, "path", "camino", "A path is a way to walk from one place to another.", "Un camino permite ir a pie de un lugar a otro."],
  ],
  observatory: [
    [42, 50, "dome", "cúpula", "A dome is a roof shaped like half a ball.", "Una cúpula es un techo con forma de media esfera."],
    [77, 65, "telescope", "telescopio", "A telescope helps people see objects that are far away.", "Un telescopio ayuda a ver objetos lejanos."],
    [24, 27, "constellation", "constelación", "A constellation is a group of stars that people imagine as a pattern.", "Una constelación es un grupo de estrellas que las personas imaginan como una figura."],
  ],
  machine: [
    [50, 24, "arch", "arco", "An arch is a curved structure with space beneath it.", "Un arco es una estructura curva con un espacio debajo."],
    [21, 59, "part", "parte", "A part is one piece of a whole. Word parts can carry meaning.", "Una parte es una pieza de un todo. Las partes de las palabras pueden tener significado."],
    [50, 68, "dial", "perilla", "Turn a dial to change a setting on a machine.", "Gira una perilla para cambiar un ajuste de una máquina."],
  ],
  "clue-early-wet": [
    [34, 52, "umbrella", "paraguas", "An umbrella keeps rain off your head.", "Un paraguas evita que la lluvia te moje la cabeza."],
    [67, 88, "puddle", "charco", "A puddle is a small pool of water on the ground.", "Un charco es una pequeña cantidad de agua en el suelo."],
    [64, 66, "raindrop", "gota de lluvia", "A raindrop is one small drop of water from a cloud.", "Una gota de lluvia es una gota pequeña de agua que cae de una nube."],
  ],
  "clue-early-sprout": [
    [24, 72, "seed", "semilla", "A seed is the small part of a plant that can grow into a new plant.", "Una semilla es la parte pequeña de una planta que puede crecer y convertirse en otra."],
    [76, 54, "leaf", "hoja", "A leaf is a flat green part of a plant.", "Una hoja es una parte plana y verde de una planta."],
    [67, 72, "soil", "tierra", "Soil is the earth where plants grow.", "La tierra es el suelo donde crecen las plantas."],
  ],
  "clue-early-night": [
    [79, 23, "moon", "luna", "The moon is the bright round object we see in the night sky.", "La luna es el objeto redondo y brillante que vemos en el cielo de noche."],
    [54, 11, "star", "estrella", "A star is a tiny, bright light in the night sky.", "Una estrella es una luz pequeña y brillante en el cielo de noche."],
    [16, 73, "hill", "colina", "A hill is a high place on the land, smaller than a mountain.", "Una colina es un terreno alto, más pequeño que una montaña."],
  ],
  "clue-early-boat": [
    [50, 63, "rope", "cuerda", "A rope is a thick, strong cord used to tie things.", "Una cuerda es un cordel grueso y fuerte que sirve para atar cosas."],
    [26, 60, "dock", "muelle", "A dock is a place where boats stop beside the shore.", "Un muelle es un lugar donde los barcos se detienen junto a la costa."],
    [63, 75, "boat", "barco", "A boat is a small vehicle that travels on water.", "Un barco es un vehículo que viaja sobre el agua."],
  ],
  "clue-middle-bridge": [
    [50, 59, "gap", "hueco", "A gap is an empty space between two things.", "Un hueco es un espacio vacío entre dos cosas."],
    [80, 36, "sign", "letrero", "A sign is a board with words that gives information.", "Un letrero es una tabla con palabras que da información."],
    [27, 46, "board", "tabla", "A board is a long, flat piece of wood.", "Una tabla es una pieza larga y plana de madera."],
  ],
  "clue-middle-shade": [
    [25, 47, "leaves", "hojas", "Leaves are the flat green parts that grow on a plant.", "Las hojas son las partes planas y verdes que crecen en una planta."],
    [11, 17, "sunlight", "luz del sol", "Sunlight is light that comes from the sun.", "La luz del sol es la luz que viene del sol."],
    [75, 31, "cupboard", "armario", "A cupboard is a closed space with doors for storing things.", "Un armario es un espacio cerrado con puertas para guardar cosas."],
  ],
  "clue-middle-cloud": [
    [44, 16, "cloud", "nube", "A cloud is a white or gray mass of tiny water drops in the sky.", "Una nube es una masa blanca o gris de gotitas de agua en el cielo."],
    [69, 45, "telescope", "telescopio", "A telescope helps people see objects that are far away.", "Un telescopio ayuda a ver objetos lejanos."],
    [20, 47, "sunset", "atardecer", "A sunset is the time when the sun goes down at the end of the day.", "El atardecer es el momento en que el sol se pone al final del día."],
  ],
  "clue-middle-tide": [
    [7, 35, "step", "escalón", "A step is a flat place where you put your foot to go up or down.", "Un escalón es un lugar plano donde pones el pie para subir o bajar."],
    [31, 84, "water level", "nivel del agua", "The water level is how high the water reaches.", "El nivel del agua es la altura que alcanza el agua."],
    [76, 13, "clock", "reloj", "A clock tells you what time it is.", "Un reloj te dice qué hora es."],
  ],
  "clue-upper-runoff": [
    [42, 54, "drain", "desagüe", "A drain is a pipe or opening that carries water away.", "Un desagüe es un tubo o abertura que lleva el agua a otra parte."],
    [54, 66, "runoff", "escorrentía", "Runoff is rainwater that flows over the ground and into other water.", "La escorrentía es agua de lluvia que corre por el suelo y llega a otras aguas."],
    [20, 36, "construction site", "obra", "A construction site is a place where workers build or repair things.", "Una obra es un lugar donde los trabajadores construyen o reparan cosas."],
  ],
  "clue-upper-fair": [
    [14, 55, "fertilizer", "fertilizante", "Fertilizer is something added to soil to help plants grow.", "El fertilizante es algo que se añade a la tierra para ayudar a que crezcan las plantas."],
    [11, 16, "sunlight", "luz del sol", "Sunlight is light that comes from the sun.", "La luz del sol es la luz que viene del sol."],
    [75, 31, "shade", "sombra", "Shade is a darker place where direct sunlight does not reach.", "La sombra es un lugar más oscuro donde no llega la luz directa del sol."],
  ],
  "clue-upper-observation": [
    [74, 27, "satellite", "satélite", "A satellite is an object that moves around Earth.", "Un satélite es un objeto que se mueve alrededor de la Tierra."],
    [50, 9, "telescope view", "campo de visión", "The telescope view is the circle of sky you can see through the telescope.", "El campo de visión del telescopio es el círculo de cielo que se ve a través de él."],
    [50, 47, "path", "trayectoria", "A path is the line something follows as it moves.", "La trayectoria es la línea que sigue algo al moverse."],
  ],
  "clue-upper-wetland": [
    [23, 81, "marsh", "marisma", "A marsh is a wet area of land with grasses growing in it.", "Una marisma es una zona de tierra húmeda donde crecen hierbas."],
    [65, 66, "wave", "ola", "A wave is a moving ridge of water.", "Una ola es una cresta de agua en movimiento."],
    [79, 92, "shoreline", "costa", "A shoreline is the edge where land meets water.", "La costa es el borde donde la tierra se encuentra con el agua."],
  ],
};
function specimensHTML(I, scene) {
  return html`<div class="lm-specimen-buttons" role="group" aria-label="${I.S("Explore three details in the illustration", "Explora tres detalles de la ilustración")}">${(SPECIMENS[scene] || SPECIMENS.harbor).map(([x, y, word, esWord], n) => html`<button type="button" class="lm-specimen-button" style="--spot-x:${x}%;--spot-y:${y}%" data-museum-specimen="${n}" data-museum-art="${scene}" aria-pressed="false" aria-label="${I.S(`Explore: ${word}`, `Explorar: ${esWord}`)}"><span aria-hidden="true">+</span></button>`)}</div>`;
}

/** The first language step of a room: pinning evidence or delivering the boat. Saved, so a reload keeps it. */
function firstStepDone(id, task, room, ui) {
  if (ui.stepDone) return true;
  if (id === "clue") return !room.replay && Number.isInteger(room.explained[task.id]);
  if (id === "listening") return !room.replay && room.relayed.includes(task.id);
  return true;
}

/** Whether the language step that opens the next discovery is done. It is saved, so a reload never skips it. */
function stepDone(id, task, room, ui) {
  // The word room opens its next discovery only after the word is used in a saved sentence.
  if (id === "words") return (!room.replay && Boolean(room.used[task.id])) || ui.used;
  // The sentence workshop needs a clear draft and the student's reason for the order.
  if (id === "sentence") return (!room.replay && Boolean(room.written[task.id])) || ui.written;
  // The clue gallery and the radio room need their first step, then the student's own words.
  if (id === "clue" || id === "listening")
    return firstStepDone(id, task, room, ui) && ((!room.replay && Boolean(room.written[task.id])) || ui.written);
  return true;
}

function taskHTML(I, exhibit, task, room, content, ui) {
  const id = exhibit.id;
  const done = room.completed.includes(task.id);
  const unlocked = (done && !room.replay) || ui.correct;
  const ready = unlocked && stepDone(id, task, room, ui);
  const level = room.support.level;
  const built = id !== "words" || ui.wasDone || (ui.fed.length === wordParts(task).length && machineOutput(task, ui.fed).ok);
  const source = id === "clue" ? task.text : id === "listening" ? task.direction : id === "words" ? task.word : task.prompt;
  return html`<div class="lm-task-heading"><span class="lm-skill">${I.T(exhibit.skill, exhibit.esSkill)}</span><p>${I.T(`Discovery ${room.index + 1} of ${content[id].length}`, `Descubrimiento ${room.index + 1} de ${content[id].length}`)}</p></div>
    ${supportHTML(I, id, level)}
    <h2 id="museumTaskTitle" tabindex="-1">${id === "clue" ? I.TARGET(task.title, task.esTitle) : id === "sentence" ? I.TARGET(task.prompt, task.esPrompt) : id === "listening" ? I.T("Listen for the details", "Escucha los detalles") : I.T("What can word parts tell you?", "¿Qué te dicen las partes de las palabras?")}</h2>
    ${id === "clue" ? html`    <div class="lm-source"><span class="lm-source-label">${I.T("Field notes", "Notas de campo")}</span>${notesHTML(I, task, room.marked[task.id])}<button type="button" class="lm-audio" data-museum-say="${source}">${I.T("Listen to the notes", "Escucha las notas")}</button><p class="lm-small">${I.T("Tap a word to hear it. Mark the words that point to the answer.", "Toca una palabra para escucharla. Marca las palabras que apuntan a la respuesta.")}</p></div>` : ""}
    ${id === "listening" ? html`<div class="lm-listening"><div class="lm-sound-art" aria-hidden="true">${[24, 40, 64, 34, 80, 52, 28, 64, 40, 24].map((h) => html`<i style="--wave-height:${h}px"></i>`)}</div><button type="button" class="btn btn-primary" data-museum-say="${source}">${I.T("Play the message", "Escucha el mensaje")}</button><button type="button" class="btn" data-museum-say="${source}" data-slow>${I.T("Play slowly", "Escucha despacio")}</button><button type="button" class="lm-audio" data-museum-stop>${I.T("Stop audio", "Detener audio")}</button><details class="lm-transcript"><summary>${I.T("Read the message", "Leer el mensaje")}</summary><p lang="en">${tapWordsHTML(I, task.direction, I.S("Message words. Tap a word to hear it.", "Palabras del mensaje. Toca una palabra para escucharla."))}</p></details><p class="lm-small">${I.T("Replay as often as you like. If audio is unavailable, open the message.", "Repite las veces que quieras. Si no hay audio, abre el mensaje.")}</p></div>` : ""}
    ${id === "words" ? machineHTML(I, task, ui.fed) : ""}
    ${id === "sentence" ? html`<p>${I.T("Tap the pieces in order to build an English sentence. Tap a placed piece to lift it, then tap another piece to swap them. Tap the lifted piece again to take it back. Mae reads every draft you check.", "Toca las piezas en orden para construir una oración en inglés. Toca una pieza colocada para levantarla y luego toca otra pieza para cambiarlas. Toca la pieza levantada otra vez para quitarla. Mae lee cada borrador que revisas.")}</p>
      <div class="lm-sentence-output" role="group" aria-label="${I.S("Your sentence. Tap a piece to lift it, tap another to swap them, tap it again to take it back.", "Tu oración. Toca una pieza para levantarla, toca otra para cambiarlas y tócala otra vez para quitarla.")}">${ui.order.length ? ui.order.map((n) => html`<button type="button" class="lm-sent-piece ${ui.swap === n ? "is-lifted" : ""}" data-museum-remove="${n}" aria-pressed="${ui.swap === n}" lang="en">${task.chunks[n]}</button>`) : html`<span>${I.T("Your sentence will grow here.", "Tu oración aparecerá aquí.")}</span>`}</div>
      <div class="lm-chunks" role="group" aria-label="${I.S("Sentence pieces", "Piezas de la oración")}">${task.chunks.map((chunk, n) => html`<button type="button" data-museum-chunk="${n}" ${ui.order.includes(n) ? raw("disabled") : ""} lang="en">${chunk}</button>`)}</div>
      <div class="lm-actions"><button type="button" class="btn btn-primary" data-museum-check>${I.T("Ask Mae to read my draft", "Pedir a Mae que lea mi borrador")}</button><button type="button" class="btn" data-sentence-read ${ui.order.length ? "" : raw("disabled")}>${I.T("Hear it piece by piece", "Escúchala pieza por pieza")}</button><button type="button" class="btn" data-museum-clear>${I.T("Start the sentence again", "Empezar de nuevo")}</button></div>
      ${draftsHTML(I, task, ui.drafts)}` : built ? html`<h3 class="lm-question" lang="en">${I.TARGET(task.question || "Answer the question at the end of the message.", task.esQuestion || "Responde la pregunta al final del mensaje.")}</h3>
      <div class="lm-options" role="group" aria-label="${I.S("Choose an answer", "Elige una respuesta")}">${task.options.map((option, n) => html`<button type="button" class="lm-option ${ui.choice === n ? "is-selected" : ""}" data-museum-choice="${n}" aria-pressed="${ui.choice === n}" lang="en"><span aria-hidden="true">${String.fromCharCode(65 + n)}</span>${I.TARGET(option.text, option.esText)}</button>`)}</div>` : ""}
    <div class="lm-feedback ${ui.correct ? "is-correct" : ""}" role="status" aria-live="polite">${ui.message ? I.T(ui.message[0], ui.message[1]) : ""}</div>
    <details class="lm-hint" ${ui.hint ? raw("open") : ""}><summary>${I.T("Give me a hint", "Dame una pista")}</summary><p>${I.T(task.hint, task.esHint)}</p></details>
    ${id === "words" && built ? useHTML(I, task, ui.sentence || room.used[task.id] || "", level, ui.useMessage) : ""}
    ${id === "sentence" && unlocked ? writeHTML(I, "sentence", task, ui.writing || room.written[task.id] || "", ui.writeMessage, level) : ""}
    ${id === "clue" && unlocked ? evidenceHTML(I, task, ui.stepDone || !room.replay ? (Number.isInteger(room.explained[task.id]) ? room.explained[task.id] : null) : null, level, ui.pointAt) : ""}
    ${id === "clue" && unlocked && firstStepDone(id, task, room, ui) ? writeHTML(I, "clue", task, ui.writing || room.written[task.id] || "", ui.writeMessage, level) : ""}
    ${id === "listening" && unlocked && !firstStepDone(id, task, room, ui) ? relayHTML(I, ui.tier, room.index, ui.route, ui.relay, ui.reduced) : ""}
    ${id === "listening" && unlocked && firstStepDone(id, task, room, ui) ? html`<p class="lm-relay-done"><span aria-hidden="true">⚓</span> ${I.T("Boat delivered to the buoy. Logged in the harbor radio book.", "Barco entregado en la boya. Anotado en el registro de la radio del puerto.")}</p>${crossingHTML(I, room.sent[task.id])}` : ""}
    ${id === "listening" && unlocked && firstStepDone(id, task, room, ui) ? writeHTML(I, "listening", task, ui.writing || room.written[task.id] || "", ui.writeMessage, level) : ""}
    ${ready ? html`<div class="lm-discovery-saved"><span aria-hidden="true">✓</span>${I.T("Discovery saved. What would you like to remember?", "Descubrimiento guardado. ¿Qué te gustaría recordar?")}</div>` : ""}
    <div class="lm-reflection"><label for="museumReflection">${I.T("A note for your field notebook (optional)", "Una nota para tu cuaderno de campo (opcional)")}</label>${level > 0 ? html`<p id="museumReflectionHelp">${I.T("Try: I noticed… I think… because… You can write in any language.", "Prueba: Observé que… Pienso que… porque… Puedes escribir en cualquier idioma.")}</p>` : html`<p id="museumReflectionHelp">${I.T("You can write in any language.", "Puedes escribir en cualquier idioma.")}</p>`}<textarea id="museumReflection" data-museum-note rows="3" maxlength="${CONFIG.maxNote}" aria-describedby="museumReflectionHelp">${room.notes[task.id] || ""}</textarea></div>
    <div class="lm-task-footer"><a href="#museumNotebook" data-museum-notebook-link>${I.T("My field notebook", "Mi cuaderno de campo")}</a>${ready ? html`<button type="button" class="btn btn-primary" data-museum-next>${room.index === content[id].length - 1 ? I.T("Collect my room stamp", "Conseguir el sello de la sala") : I.T("Next discovery", "Siguiente descubrimiento")}</button>` : html`            <span class="lm-small">${unlocked ? (id === "clue" ? (firstStepDone(id, task, room, ui) ? I.T("Write your explanation to open the next case.", "Escribe tu explicación para abrir el siguiente caso.") : I.T("Pin your evidence first.", "Primero fija tu evidencia.")) : id === "listening" ? (firstStepDone(id, task, room, ui) ? I.T("Write the message you sent to log this call.", "Escribe el mensaje que enviaste para registrar esta llamada.") : I.T("Guide the boat to the buoy to log this call.", "Guía el barco hasta la boya para registrar esta llamada.")) : id === "words" ? I.T("Use the word in a sentence to add this discovery.", "Usa la palabra en una oración para añadir este descubrimiento.") : id === "sentence" ? I.T("Build a clear sentence, then explain the order.", "Construye una oración clara y explica el orden.") : I.T("Finish this discovery to move on.", "Termina este descubrimiento para continuar.")) : I.T("Try an answer. You can always try again.", "Elige una respuesta. Siempre puedes volver a intentarlo.")}</span>`}</div>`;
}

/** Line names that are not activity events, mapped to the event whose state they show. */
const SAY_EVENT = { greet: "enter", pinned: "correct", restored: "hint", faded: "correct", draft: "partial", relay: "partial", machine: "partial" };

/** Per-visit interaction state for one discovery. wasDone: saved on an earlier visit, so its next step stays open. */
const freshUi = (room, task, band) => ({ order: task ? room.orders[task.id] || [] : [], choice: null, message: null, correct: !!task && room.answered.includes(task.id), hint: false, tries: 0, hintUsed: false, drafts: [], fed: [], route: [], relay: null, wasDone: !!task && room.completed.includes(task.id) && !room.replay, scored: !!task && room.answered.includes(task.id), stepDone: false, wrongPins: 0, pointAt: null, swap: null, sentence: "", used: false, useMessage: null, writing: "", written: false, writeMessage: null, tier: tierOf(band), reduced: !characterMotionAllowed() });

function finishedHTML(I, ex, band) {
  return html`<div class="lm-finished"><div class="lm-stamp-large" aria-hidden="true">✓</div><h2 id="museumTaskTitle" tabindex="-1">${I.T("A new room stamp for your trail.", "Un nuevo sello para tu recorrido.")}</h2><p>${I.T("You explored all four discoveries in this room. Choose another room, or return to your notes.", "Exploraste los cuatro descubrimientos de esta sala. Elige otra sala o vuelve a tus notas.")}</p><div class="lm-actions"><a href="${href("", band)}" class="btn btn-primary">${I.T("Choose another room", "Elige otra sala")}</a><button type="button" class="btn" data-museum-replay>${I.T("Explore this room again", "Explorar esta sala de nuevo")}</button></div><a href="#museumNotebook">${I.T("Open my notebook", "Abrir mi cuaderno")}</a></div>`;
}

export async function render(ctx) {
  await Promise.all([ensureStylesheet("museum.css"), ensureStylesheet("living.css"), ensureStylesheet("fl-bar.css")]);
  const I = i18nFor(ctx);
  const content = museumContent(ctx.band);
  const state = readState(ctx.band, content);
  const ex = MUSEUM_EXHIBITS.find((item) => item.id === ctx.route.id);
  if (!ctx.route.grades) {
    const last = readLast();
    const inHref = last ? href(last.room || "", last.band) : href(ex?.id || "", ctx.band);
    return {
      title: I.S("The Language Museum", "El Museo del Lenguaje"),
      html: html`<div class="lm-museum">${labBackHTML(I, ctx.band)}<section class="lm-welcome"><div class="lm-welcome-copy"><p class="lm-location">${I.T("The Language Museum", "El Museo del Lenguaje")}</p><h1>${I.T("Your next discovery starts here.", "Tu próximo descubrimiento empieza aquí.")}</h1><p>${I.T("Open the door for your grade. Each grade gets its own challenges.", "Abre la puerta de tu grado. Cada grado tiene sus propios retos.")}</p><div class="lm-actions"><a class="btn btn-primary" href="${inHref}" data-museum-in>${I.T("Just take me in", "Llévame adentro")}</a></div>${doorsHTML(I, ctx)}<p class="lm-small">${I.T("You can change your grade in the menu at any time. No timer, no score.", "Puedes cambiar de grado en el menú cuando quieras. Sin cronómetro ni puntos.")}</p></div><div class="lm-hero-art" data-museum-parallax><img src="${ART}/observatory.svg" width="960" height="640" alt="" data-museum-layer/><span class="lm-twinkle lm-twinkle-1" aria-hidden="true"></span><span class="lm-twinkle lm-twinkle-2" aria-hidden="true"></span><span class="lm-twinkle lm-twinkle-3" aria-hidden="true"></span></div></section></div>`,
    };
  }
  if (!ex) return { title: I.S("The Language Museum", "El Museo del Lenguaje"), html: lobbyHTML(ctx, I, state, content) };
  const room = state[ex.id];
  const task = content[ex.id][room.index];
  return { chrome: "activity", title: I.S(ex.title, ex.esTitle), html: html`<div class="lm-museum lm-exhibit" data-exhibit="${ex.id}"><nav class="lm-breadcrumb" aria-label="${I.S("Museum", "Museo")}"><a href="${href("", ctx.band)}">${I.T("The Language Museum", "El Museo del Lenguaje")}</a><span aria-hidden="true">/</span><span>${titleOf(I, ex)}</span></nav>
    <header class="lm-room-heading"><div><p class="lm-location">${I.T("Choose your own pace", "Avanza a tu ritmo")}</p><h1>${titleOf(I, ex)}</h1></div><span class="lm-visit-count" data-museum-count>${I.T(`${room.completed.length} of ${content[ex.id].length} discoveries`, `${room.completed.length} de ${content[ex.id].length} descubrimientos`)}</span></header>
    <nav class="lm-room-nav" aria-label="${I.S("Museum rooms", "Salas del museo")}">${MUSEUM_EXHIBITS.map((item) => html`<a href="${href(item.id, ctx.band)}" ${item.id === ex.id ? raw('aria-current="page"') : ""}>${titleOf(I, item)}</a>`)}</nav>
    <div class="lm-exhibit-layout"><aside class="lm-scene">${guideHTML(I, ex.id, task ? "greet" : "conclude", task ? lineFor("greet", ex.id) : lineFor("complete"))}<div class="lm-scene-image"><img data-museum-scene src="${ART}/${task?.scene || SCENES[ex.id]}.svg" width="960" height="640" alt=""/><div data-museum-specimens>${specimensHTML(I, task?.scene || SCENES[ex.id])}</div></div><div class="lm-specimen-note" data-museum-specimen-note role="status">${I.T("Tap a + in the scene to discover a word.", "Toca un + de la escena para descubrir una palabra.")}</div><div class="lm-scene-label"><span class="lm-location">${I.T("Look closely. Think out loud.", "Observa con atención. Piensa en voz alta.")}</span><p>${I.T(ex.description, ex.esDescription)}</p></div><div data-museum-wall>${ex.id === "clue" ? wallHTML(I, content.clue, room.explained, room.written) : ex.id === "words" ? wordWallHTML(I, content.words, room.used) : ex.id === "sentence" ? boardHTML(I, content.sentence, room.written, "Workshop board", "Tablero del taller", "Sentence", "Oración") : ex.id === "listening" ? boardHTML(I, content.listening, room.written, "Radio log", "Registro de radio", "Call", "Llamada") : ""}</div><details class="lm-talk"><summary>${I.T("Try it with a partner", "Inténtalo en pareja")}</summary><p>${I.T("One person explains an idea. The other asks: Which detail helped you? Then switch roles.", "Una persona explica una idea. La otra pregunta: ¿Qué detalle te ayudó? Después cambien de rol.")}</p></details></aside>
    <section class="lm-task" data-museum-player aria-label="${I.S("Interactive discovery", "Descubrimiento interactivo")}">${task ? taskHTML(I, ex, task, room, content, freshUi(room, task, ctx.band)) : finishedHTML(I, ex, ctx.band)}</section></div>
    <div data-museum-collection>${collectionHTML(I, state, content)}</div><p class="lm-storage-note" data-museum-save role="status">${I.T("Progress and notes save on this device.", "El progreso y las notas se guardan en este dispositivo.")}</p></div>` };
}

export function mount(root, ctx) {
  const host = root.querySelector(".lm-museum");
  if (!host) return;
  const I = i18nFor(ctx);
  const reduced = !characterMotionAllowed();
  if (!ctx.route.grades) {
    // Returning learners go straight to their last room unless they came here to change grade (?doors=1).
    const last = readLast();
    if (last && !/[?&]doors=1/.test(location.search)) { location.replace(href(last.room || "", last.band)); return; }
    const art = host.querySelector("[data-museum-parallax]");
    if (art && !reduced) {
      const layer = art.querySelector("[data-museum-layer]");
      let raf = 0;
      art.addEventListener("pointermove", (e) => {
        const r = art.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => { layer.style.transform = `translate3d(${(-x * 14).toFixed(1)}px, ${(-y * 10).toFixed(1)}px, 0) scale(1.04)`; });
      });
      art.addEventListener("pointerleave", () => { layer.style.transform = ""; });
    }
    if (art && "IntersectionObserver" in window) new IntersectionObserver(([en]) => art.classList.toggle("is-live", en.isIntersecting)).observe(art);
  } else {
    storage.set(LAST_KEY, JSON.stringify({ band: ctx.band, room: ctx.route.id || "" }));
  }
  // Arrow keys move between doors and rooms; Enter opens (they are links).
  host.addEventListener("keydown", (e) => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (!(e.key in keys) || !e.target.matches?.(".lm-door, .lm-room")) return;
    const items = [...e.target.closest("ul, .lm-rooms").querySelectorAll("a.lm-door, a.lm-room")];
    const next = items[(items.indexOf(e.target) + keys[e.key] + items.length) % items.length];
    if (next) { e.preventDefault(); next.focus(); }
  });
  const content = museumContent(ctx.band);
  const state = readState(ctx.band, content);
  const ex = MUSEUM_EXHIBITS.find((item) => item.id === ctx.route.id);
  let ui = ex ? freshUi(state[ex.id], content[ex.id][state[ex.id].index], ctx.band) : freshUi({ orders: {}, completed: [] }, null, ctx.band);
  const guide = createCharacter(host.querySelector("[data-character]"), I);
  const say = (event, ...args) => { const words = lineFor(event, ex?.id, ...args); if (words) guide.react(SAY_EVENT[event] || event, words); };
  const sayAs = (state, words, opts) => guide.set(state, words, opts);
  // After a choice or a check, .lm-feedback announces; the guide's line updates quietly so the two never talk over each other.
  const QUIET = { quiet: true };
  // Scaffold fading: a first-try answer with no hint counts toward independence; misses bring supports back.
  const attempt = (correct) => {
    const room = state[ex.id];
    // One scored attempt per discovery: repeat clicks after a correct answer neither fade nor restore supports.
    if (ui.scored) return null;
    if (correct) ui.scored = true;
    else ui.tries += 1;
    const { support, change } = recordAttempt(room.support, { correct, firstTry: ui.tries === 0, helpUsed: ui.hintUsed });
    room.support = support;
    return change;
  };
  const save = () => {
    const persisted = storage.set(key(ctx.band), JSON.stringify(state));
    if (!persisted) host.querySelector("[data-museum-save]").textContent = I.S("Storage is unavailable. Download your notebook before leaving this page.", "El almacenamiento no está disponible. Descarga tu cuaderno antes de salir.");
  };
  const refreshNotes = () => { const target = host.querySelector("[data-museum-collection]"); if (target) target.innerHTML = toHtml(collectionHTML(I, state, content)); };
  const drawWall = () => {
    const w = host.querySelector("[data-museum-wall]");
    if (!w) return;
    if (ex?.id === "clue") w.innerHTML = toHtml(wallHTML(I, content.clue, state.clue.explained, state.clue.written));
    if (ex?.id === "words") w.innerHTML = toHtml(wordWallHTML(I, content.words, state.words.used));
    if (ex?.id === "sentence") w.innerHTML = toHtml(boardHTML(I, content.sentence, state.sentence.written, "Workshop board", "Tablero del taller", "Sentence", "Oración"));
    if (ex?.id === "listening") w.innerHTML = toHtml(boardHTML(I, content.listening, state.listening.written, "Radio log", "Registro de radio", "Call", "Llamada"));
  };
  let sailing = 0;
  const sail = (path) => {
    // Move the boat square by square along the path it actually sailed; calm motion jumps straight to the end.
    const boat = host.querySelector(".lm-boat");
    if (!boat || !characterMotionAllowed() || path.length < 2) return;
    clearInterval(sailing);
    let i = 0;
    const place = ([x, y]) => { boat.style.left = `calc(${x} * 100% / 5)`; boat.style.top = `calc(${y} * 100% / 4)`; };
    place(path[0]);
    sailing = setInterval(() => { i += 1; if (i >= path.length) { clearInterval(sailing); return; } place(path[i]); }, 320);
  };
  const draw = (focus = false) => {
    const room = state[ex.id];
    const task = content[ex.id][room.index];
    host.querySelector("[data-museum-player]").innerHTML = toHtml(task ? taskHTML(I, ex, task, room, content, ui) : finishedHTML(I, ex, ctx.band));
    // The word stage stays live across re-renders; every other room shows plain HTML only.
    if (ex.id === "words" && task) wordStage.mount(host.querySelector("[data-museum-player]"), `${ex.id}:${room.index}:${task.id}`, machineValues(task, ui.fed));
    else wordStage.dispose();
    host.querySelector("[data-museum-count]").textContent = I.S(`${room.completed.length} of ${content[ex.id].length} discoveries`, `${room.completed.length} de ${content[ex.id].length} descubrimientos`);
    const art = host.querySelector("[data-museum-scene]");
    const scene = task?.scene || SCENES[ex.id];
    if (!art.src.endsWith(`/${scene}.svg`)) {
      art.src = `${ART}/${scene}.svg`;
      host.querySelector("[data-museum-specimens]").innerHTML = toHtml(specimensHTML(I, scene));
      host.querySelector("[data-museum-specimen-note]").textContent = I.S("Tap a + in the scene to discover a word.", "Toca un + de la escena para descubrir una palabra.");
    }
    // Keep the live region empty on insertion; announce feedback after the replacement DOM exists.
    const feedback = host.querySelector(".lm-feedback");
    if (feedback && ui.message) {
      feedback.textContent = "";
      const message = [...ui.message];
      requestAnimationFrame(() => { if (feedback.isConnected) feedback.textContent = I.S(...message); });
    }
    if (focus) host.querySelector("#museumTaskTitle")?.focus({ preventScroll: true });
    if (!task) sayAs("conclude", lineFor("complete"));
  };
  const complete = (task) => {
    const room = state[ex.id];
    if (!room.completed.includes(task.id)) room.completed.push(task.id);
    save();
  };
  host.addEventListener("toggle", (event) => {
    if (!ex || !event.target.matches?.(".lm-hint")) return;
    if (!event.target.open) { ui.hint = false; return; }
    if (ui.hint) return; // re-rendered already open: not a new request for help
    ui.hintUsed = true; ui.hint = true; say("hint");
  }, true);
  host.addEventListener("input", (event) => {
    if (!ex) return;
    if (event.target.matches("[data-museum-use]")) {
      // The draft lives in memory until it is saved, so a re-render never overwrites a word being typed.
      ui.sentence = String(event.target.value || "").slice(0, CONFIG.maxSentence);
      return;
    }
    if (event.target.matches("[data-museum-write]")) {
      ui.writing = String(event.target.value || "").slice(0, CONFIG.maxWrite);
      return;
    }
    if (!event.target.matches("[data-museum-note]")) return;
    const room = state[ex.id];
    const task = content[ex.id][room.index];
    if (!task) return;
    room.notes[task.id] = event.target.value.slice(0, CONFIG.maxNote);
    save();
    refreshNotes();
  });
  host.addEventListener("click", (event) => {
    const button = event.target.closest("button, a");
    if (!button) return;
    if (button.hasAttribute("data-museum-print")) { window.print(); return; }
    if (button.hasAttribute("data-museum-export")) {
      const lines = [I.S("My Language Museum notebook", "Mi cuaderno del Museo del Lenguaje"), I.S(`Grade band: ${ctx.band}`, `Grados: ${ctx.band}`), ""];
      for (const item of MUSEUM_EXHIBITS) {
        lines.push(I.S(item.title, item.esTitle));
        for (const task of content[item.id]) {
          if (!state[item.id].notes[task.id]) continue;
          lines.push(task.title || task.prompt || task.word || task.direction, state[item.id].notes[task.id], "");
        }
        // The walls travel with the notebook: the student's own sentences are the work.
        if (item.id === "words") {
          for (const task of content.words) if (state.words.used[task.id]) lines.push(`${task.word}: ${state.words.used[task.id]}`);
        } else {
          for (const task of content[item.id]) if (state[item.id].written[task.id]) lines.push(`${task.title || task.prompt || task.direction}: ${state[item.id].written[task.id]}`, "");
        }
      }
      lines.push(I.S(`${completedCount(state)} discoveries completed. Practice only.`, `${completedCount(state)} descubrimientos completados. Solo práctica.`));
      const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }));
      const link = document.createElement("a"); link.href = url; link.download = "language-museum-notebook.txt"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    if (button.hasAttribute("data-museum-say")) {
      if (canSpeak()) speak(button.dataset.museumSay, { lang: "en-US", rate: button.hasAttribute("data-slow") ? 0.7 : 0.9 });
      else host.querySelector("[data-museum-save]").textContent = I.S("Audio is unavailable. Read the text, or open Read the message.", "No hay audio. Lee el texto o abre Leer el mensaje.");
      return;
    }
    if (button.hasAttribute("data-museum-stop")) { stop(); return; }
    if (button.hasAttribute("data-museum-specimen")) {
      const specimen = SPECIMENS[button.dataset.museumArt]?.[Number(button.dataset.museumSpecimen)];
      if (!specimen) return;
      host.querySelectorAll("[data-museum-specimen]").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      const [, , word, esWord, definition, esDefinition] = specimen;
      host.querySelector("[data-museum-specimen-note]").innerHTML = toHtml(html`<strong lang="en">${I.TARGET(word, esWord)}</strong><p>${I.TARGET(definition, esDefinition)}</p><button type="button" class="lm-audio" data-museum-say="${word}">${I.T("Hear the word", "Escucha la palabra")}</button>`);
      return;
    }
    if (!ex) return;
    const room = state[ex.id];
    const task = content[ex.id][room.index];
    if (button.hasAttribute("data-museum-replay")) {
      room.index = 0; room.orders = {}; room.replay = true; room.answered = []; ui = freshUi(room, content[ex.id][0], ctx.band); save(); draw(true); say("greet"); return;
    }
    if (button.hasAttribute("data-museum-supports")) {
      room.support = restoreSupport(); save(); draw(); say("restored"); host.querySelector("#museumTaskTitle")?.focus({ preventScroll: true }); return;
    }
    // Any wall item can be reopened: the room jumps to that discovery with the saved words in the box.
    if (button.hasAttribute("data-revise")) {
      const index = content[ex.id].findIndex((t) => t.id === button.dataset.revise);
      if (index < 0) return;
      room.index = index;
      ui = freshUi(room, content[ex.id][index], ctx.band);
      ui.writing = room.written[button.dataset.revise] || "";
      ui.sentence = room.used[button.dataset.revise] || "";
      save();
      draw(true);
      host.querySelector("[data-museum-write], [data-museum-use]")?.focus({ preventScroll: true });
      return;
    }
    if (!task) return;
    // One tap on a word in the notes hears it, and marks it when it points to the answer.
    if (button.hasAttribute("data-clue-word") || button.hasAttribute("data-say-word")) {
      const token = button.hasAttribute("data-clue-word") ? textTokens(task.text)[Number(button.dataset.clueWord)] : { text: button.dataset.sayWord, word: true };
      if (!token) return;
      if (canSpeak()) speak(token.text, { lang: "en-US", rate: 0.85 });
      if (!button.hasAttribute("data-clue-word")) return;
      const marked = room.marked[task.id] || [];
      const strong = strongClues(task.text, CLUE_EVIDENCE[task.id]);
      if (!isClueWord(token, strong)) {
        sayAs("clarify", ["That is a detail in the notes. Does it show why you chose the answer?", "Ese es un detalle de las notas. ¿Muestra por qué elegiste la respuesta?"], QUIET);
        return;
      }
      const already = marked.includes(token.i);
      room.marked[task.id] = already ? marked.filter((n) => n !== token.i) : [...marked, token.i].slice(0, 40);
      save();
      draw();
      sayAs(already ? "react" : "acknowledge", already ? ["Clue removed. The notes are back as they were.", "Pista quitada. Las notas vuelven a estar como antes."] : [`That word points to the answer. Clues marked: ${room.marked[task.id].length}.`, `Esa palabra apunta a la respuesta. Pistas marcadas: ${room.marked[task.id].length}.`], QUIET);
      host.querySelector(`[data-clue-word="${token.i}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (button.hasAttribute("data-sentence-read")) {
      if (!ui.order.length || !canSpeak()) {
        if (!canSpeak()) host.querySelector("[data-museum-save]").textContent = I.S("Audio is unavailable. Read your sentence aloud.", "No hay audio. Lee tu oración en voz alta.");
        return;
      }
      const pieces = [...host.querySelectorAll("[data-museum-remove]")];
      const lines = ui.order.map((n) => task.chunks[n]);
      speak(lines, {
        lang: "en-US",
        rate: 0.85,
        onSegment: (i) => pieces.forEach((p, n) => p.classList.toggle("is-reading", n === i)),
      }).then(() => pieces.forEach((p) => p.classList.remove("is-reading")));
      host.querySelector("[data-museum-check]")?.focus({ preventScroll: true });
      return;
    }
    ui.hint = !!host.querySelector(".lm-hint[open]");
    if (ui.hint) ui.hintUsed = true;
    if (button.hasAttribute("data-machine-part")) {
      ui.fed.push(Number(button.dataset.machinePart));
      const out = ui.fed.length === wordParts(task).length ? machineOutput(task, ui.fed) : null;
      if (out) { sayAs(out.ok ? "acknowledge" : "clarify", lineFor("machine", ex.id, out)); if (!out.ok) { attempt(false); save(); } }
      else sayAs("listen", null);
      draw();
      wordStage.fire(out && !out.ok ? "notAWord" : "place");
      (host.querySelector("[data-machine-part]:not([disabled])") || host.querySelector(".lm-option") || host.querySelector("[data-machine-reset]"))?.focus({ preventScroll: true });
      return;
    }
    if (button.hasAttribute("data-machine-reset")) { ui.fed = []; draw(); wordStage.fire("reset"); host.querySelector("[data-machine-part]")?.focus({ preventScroll: true }); return; }
    if (button.hasAttribute("data-museum-say-self")) {
      const draft = String(host.querySelector("[data-museum-use]")?.value || room.used[task.id] || "").trim();
      if (canSpeak() && draft) speak(draft, { lang: "en-US", rate: 0.9 });
      else host.querySelector("[data-museum-save]").textContent = I.S("Audio is unavailable. Read your sentence aloud.", "No hay audio. Lee tu oración en voz alta.");
      return;
    }
    if (button.hasAttribute("data-museum-use-save")) {
      const draft = String(host.querySelector("[data-museum-use]")?.value || ui.sentence || "").trim();
      const check = usesWord(draft, task.word);
      if (!check.ok) {
        ui.sentence = draft;
        ui.useMessage = !check.has
          ? [`Your sentence needs the word ${task.word}. Try the frame, then add where or when.`, `Tu oración necesita la palabra ${task.word}. Prueba la estructura y añade dónde o cuándo.`]
          : [`Add a little more: ${check.words} of ${check.needed} words. What is one example?`, `Añade un poco más: ${check.words} de ${check.needed} palabras. ¿Cuál es un ejemplo?`];
        draw();
        sayAs("clarify", ui.useMessage, QUIET);
        host.querySelector("[data-museum-use]")?.focus({ preventScroll: true });
        return;
      }
      room.used[task.id] = draft.slice(0, CONFIG.maxSentence);
      ui.sentence = draft;
      ui.used = true;
      ui.useMessage = null;
      // Both moves open the next discovery: the meaning question and the sentence.
      const answered = ui.correct || room.answered.includes(task.id);
      if (answered) complete(task);
      save();
      refreshNotes();
      drawWall();
      draw();
      sayAs(
        "acknowledge",
        answered
          ? [`That sentence goes on the word wall: ${draft}`, `Esa oración va a la pared de palabras: ${draft}`]
          : ["Saved on the wall. Now answer the question above to open the next discovery.", "Guardada en la pared. Ahora responde la pregunta de arriba para abrir el siguiente descubrimiento."],
        QUIET,
      );
      (host.querySelector("[data-museum-next]") || host.querySelector('[data-museum-choice="0"]'))?.focus({ preventScroll: true });
      return;
    }
    if (button.hasAttribute("data-museum-write-say")) {
      const draft = String(host.querySelector("[data-museum-write]")?.value || room.written[task.id] || "").trim();
      if (canSpeak() && draft) speak(draft, { lang: "en-US", rate: 0.9 });
      else host.querySelector("[data-museum-save]").textContent = I.S("Audio is unavailable. Read your writing aloud.", "No hay audio. Lee tu texto en voz alta.");
      return;
    }
    if (button.hasAttribute("data-museum-write-save")) {
      const value = String(host.querySelector("[data-museum-write]")?.value || ui.writing || "").trim();
      const check =
        ex.id === "clue"
          ? explainsChoice(value, task.options[task.answer].text)
          : ex.id === "sentence"
            ? explainsOrder(value)
            : radioSentence(value);
      if (!check.ok) {
        ui.writing = value;
        ui.writeMessage =
          ex.id === "clue" && !check.cited
            ? [`Name what you chose, then add your reason. ${check.words} of ${check.needed} words.`, `Nombra lo que elegiste y añade tu razón. ${check.words} de ${check.needed} palabras.`]
            : ex.id === "listening" && !check.named
              ? ["Use a direction word: north, south, east or west.", "Usa una palabra de dirección: norte, sur, este u oeste."]
              : [`A little more: ${check.words} of ${check.needed} words. What happened next?`, `Un poco más: ${check.words} de ${check.needed} palabras. ¿Qué pasó después?`];
        draw();
        sayAs("clarify", ui.writeMessage, QUIET);
        host.querySelector("[data-museum-write]")?.focus({ preventScroll: true });
        return;
      }
      room.written[task.id] = value.slice(0, CONFIG.maxWrite);
      ui.writing = value;
      ui.written = true;
      ui.writeMessage = null;
      const first = ex.id === "sentence" ? ui.correct || room.answered.includes(task.id) : firstStepDone(ex.id, task, room, ui);
      if (first) complete(task);
      save();
      refreshNotes();
      drawWall();
      draw();
      sayAs(
        "acknowledge",
        first
          ? [`Saved: ${value}`, `Guardado: ${value}`]
          : ["Saved. Now finish the first step to open the next discovery.", "Guardado. Ahora termina el primer paso para abrir el siguiente descubrimiento."],
        QUIET,
      );
      (host.querySelector("[data-museum-next]") || host.querySelector('[data-museum-choice="0"]') || host.querySelector('[data-museum-evidence="0"]'))?.focus({ preventScroll: true });
      return;
    }
    if (button.hasAttribute("data-museum-evidence")) {
      const n = Number(button.dataset.museumEvidence);
      const answer = task.options[task.answer].text;
      if (!supportsAnswer(CLUE_EVIDENCE[task.id], n)) {
        // A true sentence that does not point to the answer: Ines asks again; after two tries she points to one.
        ui.wrongPins += 1;
        if (ui.wrongPins >= 2) ui.pointAt = CLUE_EVIDENCE[task.id]?.[0] ?? null;
        draw();
        sayAs(ui.pointAt === null ? "revise" : "demonstrate", lineFor(ui.pointAt === null ? "notEvidence" : "pointEvidence", ex.id, answer));
        host.querySelector(`[data-museum-evidence="${ui.pointAt ?? n}"]`)?.focus({ preventScroll: true });
        return;
      }
      room.explained[task.id] = n; ui.stepDone = true; ui.pointAt = null; save(); drawWall();
      say("pinned", answer, evidenceSentences(task.text)[n] || "");
      draw(); host.querySelector("[data-museum-write]")?.focus({ preventScroll: true });
      return;
    }
    if (button.hasAttribute("data-relay-add")) {
      if (ui.route.length < 10) ui.route.push(button.dataset.relayAdd);
      sayAs("listen", null); draw();
      host.querySelector(`[data-relay-add="${button.dataset.relayAdd}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (button.hasAttribute("data-relay-undo")) { ui.route.pop(); draw(); (host.querySelector("[data-relay-undo]:not([disabled])") || host.querySelector("[data-relay-add]"))?.focus({ preventScroll: true }); return; }
    if (button.hasAttribute("data-relay-send")) {
      const run = relayRun(ui.tier, ui.route, ui.relay ? ui.relay.end : undefined);
      const target = relayTarget(ui.tier, room.index);
      const arrived = relayArrived(run.end, target);
        if (arrived) {
        if (!room.relayed.includes(task.id)) room.relayed.push(task.id);
        room.sent[task.id] = [...ui.route];
        ui.stepDone = true; ui.route = []; ui.relay = null; save(); drawWall(); draw();
        sayAs("acknowledge", lineFor("relay", ex.id, run, [], true));
        host.querySelector("[data-museum-write]")?.focus({ preventScroll: true });
        return;
      }
      // The boat stays where the message left it; the next message starts from there.
      ui.relay = run; ui.route = [];
      draw(); sail(run.path); sayAs(run.blocked ? "clarify" : "react", lineFor("relay", ex.id, run, relayGap(run.end, target), false));
      host.querySelector("[data-relay-add]")?.focus({ preventScroll: true });
      return;
    }
    if (button.hasAttribute("data-relay-play")) {
      const sent = room.sent[task.id];
      if (!sent?.length) return;
      const run = runRoute(sent, { rocks: relayRocks(ui.tier) });
      sail(run.path);
      if (canSpeak()) speak(sent.map((d) => RELAY_PHRASES[ui.tier][d][0]), { lang: "en-US", rate: 0.85 });
      return;
    }
    if (button.hasAttribute("data-museum-chunk")) {
      const n = Number(button.dataset.museumChunk);
      if (!ui.order.includes(n)) ui.order.push(n);
      ui.message = null; ui.correct = false; room.orders[task.id] = [...ui.order]; save(); draw();
      host.querySelector(`[data-museum-remove="${n}"]`)?.focus({ preventScroll: true });
    } else if (button.hasAttribute("data-museum-remove")) {
      const n = Number(button.dataset.museumRemove);
      if (ui.swap === null) {
        // Lift a piece: the next piece swaps with it, and this one again takes it back out.
        ui.swap = n;
        draw();
        sayAs("react", ["Piece lifted. Tap another piece to swap them, or tap it again to take it back.", "Pieza levantada. Toca otra pieza para cambiarlas o tócala otra vez para quitarla."], QUIET);
        host.querySelector(`[data-museum-remove="${n}"]`)?.focus({ preventScroll: true });
        return;
      }
      if (ui.swap === n) {
        ui.swap = null; ui.order = ui.order.filter((v) => v !== n); ui.message = null; ui.correct = false;
        room.orders[task.id] = [...ui.order]; save(); draw();
        host.querySelector(`[data-museum-chunk="${n}"]`)?.focus({ preventScroll: true });
        return;
      }
      const a = ui.order.indexOf(ui.swap);
      const b = ui.order.indexOf(n);
      if (a < 0 || b < 0) return;
      [ui.order[a], ui.order[b]] = [ui.order[b], ui.order[a]];
      ui.swap = null; ui.message = null; ui.correct = false; room.orders[task.id] = [...ui.order]; save(); draw();
      host.querySelector(`[data-museum-remove="${n}"]`)?.focus({ preventScroll: true });
    } else if (button.hasAttribute("data-museum-clear")) {
      ui.swap = null;
      ui.order = []; ui.message = null; ui.correct = false; room.orders[task.id] = [...ui.order]; save(); draw(); host.querySelector("[data-museum-chunk]")?.focus({ preventScroll: true });
    } else if (button.hasAttribute("data-museum-check")) {
      const actual = ui.order.map((n) => task.chunks[n]).join(" ");
      const expected = task.order.map((n) => task.chunks[n]).join(" ");
      ui.correct = ui.order.length === task.order.length && actual === expected;
      ui.message = ui.correct ? [task.explanation, task.esExplanation] : ["Read your sentence aloud. Check which idea comes first and how the pieces connect. Try moving a piece.", "Lee tu oración en voz alta. Revisa qué idea va primero y cómo se conectan las piezas. Prueba a mover una pieza."];
      if (ui.order.length) ui.drafts.push([...ui.order]);
      const change = attempt(ui.correct);
      // A clear draft is the first move; the student's reason for the order is what adds the discovery.
      if (ui.correct) {
        if (!room.answered.includes(task.id)) room.answered.push(task.id);
        if (room.written[task.id] || ui.written) complete(task);
        save();
      } else save();
      draw();
      const c = clarity(ui.order, task.order);
      sayAs(ui.correct ? "acknowledge" : c.inPlace ? "react" : "revise", change ? lineFor(change) : lineFor("draft", ex.id, actual || "…", c), QUIET);
      host.querySelector("[data-museum-check]")?.focus({ preventScroll: true });
    } else if (button.hasAttribute("data-museum-choice")) {
      ui.choice = Number(button.dataset.museumChoice); ui.correct = ui.choice === task.answer;
      ui.message = ui.correct ? [task.feedback, task.esFeedback] : ["Look for the detail that fits the whole message. Try another answer, or open the hint.", "Busca el detalle que coincide con todo el mensaje. Prueba otra respuesta o abre la pista."];
      const change = attempt(ui.correct);
      // The clue, radio and word rooms have a second language step, so the answer alone does not complete them.
      if (ui.correct && ex.id !== "sentence") {
        if (!room.answered.includes(task.id)) room.answered.push(task.id);
        // The word room needs both moves: read the meaning and use the word in a sentence.
        if (ex.id === "words" && (ui.used || room.used[task.id])) complete(task);
        save();
      } else if (ui.correct) complete(task); else save();
      draw();
      if (change) sayAs(change === "faded" ? "acknowledge" : "demonstrate", lineFor(change), QUIET);
      else sayAs(ui.correct ? "acknowledge" : "revise", lineFor(ui.correct ? "correct" : "miss", ex.id), QUIET);
      host.querySelector(`[data-museum-choice="${ui.choice}"]`)?.focus({ preventScroll: true });
    } else if (button.hasAttribute("data-museum-next")) {
      stop(); clearInterval(sailing); room.index += 1; if (room.index >= content[ex.id].length) room.replay = false; ui = freshUi(room, content[ex.id][room.index], ctx.band); save(); refreshNotes(); draw(true); if (content[ex.id][room.index]) say("greet");
    }
  });
}

export function unmount() { stop(); wordStage.dispose(); }
