import { framesFor, promptFor } from "../../../math/fluency-lab/language-frames.js";
import { languageProfile } from "../../../math/fluency-lab/language-terms.js";
import { CALM_PACES, rivalAt, TRACK, winner } from "../../../math/fluency-lab/race-core.js";
import { choicesEs, isWordy, questionEs } from "../../../math/fluency-lab/question-es.js";
import { stepLeaks } from "../../../math/fluency-lab/step-leak.js";
import { scaffold } from "../../../math/fluency-lab/studio/adaptive.js";
import { feedbackFor } from "../../../math/fluency-lab/tutor-engine.js";
import { activeSlot, emptyProgress, emptyTally, harderOffer, progressFor, selectSlot, SLOTS, starsEarned } from "./fluency-progress.js";
import { hasStretchRange, practiceProblem, sourceSkill, validateAnswer } from "./fluency-problems.js";
import { h, speak, speechAvailable, stopSpeech } from "./ui-kit.js";
import { fluencyWriteLinks } from "../bridge/math-write-links.js";

const EXAMPLE_OFFSET = 10007;
const FRAME_LEVEL = { more: 1, standard: 2, extension: 4, "1-2": 1, "3-4": 2, "5-6": 4 };
const maxSeed = 0xffffffff;
const encodeSeed = (seed, index) => (seed + index) >>> 0;
const plainText = (text) => String(text || "").replace(/<[^>]+>/g, "");

export function questionIn(item, lang = "en") {
  const translated = lang !== "en" && questionEs(item);
  return translated
    ? { text: translated, lang: "es", original: lang === "bi" ? item.question : "" }
    : { text: item.question, lang: lang !== "en" && !isWordy(item.question) ? "es" : "en", original: "" };
}

export function parallelExample(skill, current, seed, level) {
  for (let i = 0; i < 32; i += 1) {
    const example = practiceProblem(skill, encodeSeed(seed, EXAMPLE_OFFSET + i), level);
    if (example.question !== current.question && !example.answers.some((answer) => validateAnswer(answer, current))) return example;
  }
  return null;
}

// Use only a source strategy or misconception that survives the source's answer-leak guard.
export function safeStrategy(item, candidate) {
  const tip = plainText(candidate);
  if (!tip || stepLeaks(tip, item)) return "";
  // A number can repeat a number already in the question yet still state the solution.
  const normalized = tip.replaceAll("−", "-").replace(/,(?=\d{3}\b)/g, "");
  const containsResult = item.answers.some((answer) => {
    const result = String(answer).replaceAll("−", "-").replace(/,(?=\d{3}\b)/g, "").trim();
    if (!result || /^[-+<>=≤≥]$/.test(result)) return false;
    const escaped = result.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?<![\\w./-])${escaped}(?![\\w/]|\\.\\d)`, "i").test(normalized);
  });
  return containsResult ? "" : tip;
}

// Praise names what the learner did. Each line is true for every problem in its family, and the line is picked
// from the item's own seed (never Math.random), so a reload or a replay shows the same words for the same problem.
const PRAISE = {
  number: [
    ["You read the number and put it in the right place.", "Leíste el número y lo pusiste en el lugar correcto."],
    ["You counted carefully and checked your count.", "Contaste con cuidado y revisaste tu conteo."],
    ["You noticed how the numbers are built.", "Notaste cómo están formados los números."],
  ],
  operations: [
    ["You chose a strategy and followed it through.", "Elegiste una estrategia y la seguiste hasta el final."],
    ["You broke the problem into steps that worked.", "Dividiste el problema en pasos que funcionaron."],
    ["You used what you know about the operation.", "Usaste lo que sabes de la operación."],
  ],
  parts: [
    ["You matched the part to the whole.", "Relacionaste la parte con el todo."],
    ["You kept the amounts in proportion.", "Mantuviste las cantidades en proporción."],
    ["You compared the amounts fairly.", "Comparaste las cantidades de forma justa."],
  ],
  shapes: [
    ["You picked the measure that fits the shape.", "Elegiste la medida que corresponde a la figura."],
    ["You looked closely at the figure.", "Observaste la figura con atención."],
    ["You used the right unit.", "Usaste la unidad correcta."],
  ],
  data: [
    ["You read the data carefully.", "Leíste los datos con atención."],
    ["You found the pattern in the numbers.", "Encontraste el patrón en los números."],
    ["You used the data to answer the question.", "Usaste los datos para responder la pregunta."],
  ],
  algebra: [
    ["You kept both sides balanced.", "Mantuviste los dos lados en equilibrio."],
    ["You undid each step in the right order.", "Deshiciste cada paso en el orden correcto."],
    ["You found the rule that connects the numbers.", "Encontraste la regla que conecta los números."],
  ],
  system: [
    ["You placed the number where it belongs.", "Colocaste el número donde le corresponde."],
    ["You paid attention to the sign and the size.", "Prestaste atención al signo y al tamaño."],
    ["You compared the numbers with care.", "Comparaste los números con cuidado."],
  ],
  retry: [
    ["You tried again and found it.", "Volviste a intentarlo y lo encontraste."],
    ["You kept going and fixed it.", "Seguiste adelante y lo corregiste."],
  ],
  help: [
    ["You used a hint well and solved it.", "Usaste bien una pista y lo resolviste."],
    ["You asked for help and then finished it yourself.", "Pediste ayuda y luego lo terminaste por tu cuenta."],
  ],
  general: [
    ["You thought it through and checked it.", "Lo pensaste bien y lo comprobaste."],
    ["You stayed with the problem until it worked.", "Te quedaste con el problema hasta resolverlo."],
  ],
};
const PRAISE_FAMILY = {
  "Number sense": "number", Counting: "number", "Number relationships": "number", Patterns: "number", "Place value": "number",
  Operations: "operations", Addition: "operations", Subtraction: "operations", Multiplication: "operations", Division: "operations",
  Fluency: "operations", Money: "operations", Exponents: "operations", "Number theory": "operations",
  Fractions: "parts", Decimals: "parts", Percents: "parts", Ratios: "parts", Proportions: "parts",
  Geometry: "shapes", Measurement: "shapes", "Geometry extension": "shapes",
  Data: "data", Statistics: "data",
  Expressions: "algebra", Equations: "algebra", "Linear relationships": "algebra", Functions: "algebra", Systems: "algebra",
  "Number system": "system", "Rational numbers": "system", "Real numbers": "system", "Scientific notation": "system",
};

// A first-try answer is praised for the skill itself; a retry or a hint is praised for persisting or for using help.
export function praiseFor(skill, seed, { tries = 1, helped = false } = {}, lang = "en") {
  const pool = tries > 1 ? PRAISE.retry : helped ? PRAISE.help : PRAISE[PRAISE_FAMILY[skill?.strand]] || PRAISE.general;
  return pool[(Number(seed) >>> 0) % pool.length][lang === "es" ? 1 : 0];
}

// The rival's space omits "of 6", which the learner's own line already says.
const where = (spot, es, own = false) => spot <= 0 ? (es ? "en la salida" : "at the start")
  : spot >= TRACK ? (es ? "en la meta" : "on the finish line")
  : es ? `en el espacio ${spot}${own ? ` de ${TRACK}` : ""}` : `on space ${spot}${own ? ` of ${TRACK}` : ""}`;
export const trackLine = (you, rival, lang = "en") => lang === "es"
  ? `Estás ${where(you, true, true)}. El rival está ${where(rival, true)}.`
  : `You are ${where(you, false, true)}. The rival is ${where(rival, false)}.`;

const svgNode = (name, attrs) => {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
};
// Decorative mark: the word next to it carries the meaning. Animation is in CSS (transform and opacity only).
function starMark(filled, extra = "") {
  const svg = svgNode("svg", { viewBox: "0 0 24 24", class: `ml-star ${filled ? "ml-star-on" : "ml-star-off"} ${extra}`.trim(), "aria-hidden": "true", focusable: "false" });
  svg.append(svgNode("polygon", { points: "12,2.5 14.9,8.7 21.7,9.4 16.6,14 18.1,20.8 12,17.3 5.9,20.8 7.4,14 2.3,9.4 9.1,8.7" }));
  return svg;
}

// Two labelled lanes: each has a progress bar (label wraps it) and a token moved by transform.
// The nodes persist between turns so the token slides instead of jumping. One polite line says the same in words.
function raceLane(name, mark, tone) {
  const text = document.createTextNode("");
  const bar = h("progress", { max: TRACK, value: 0 });
  const runner = h("span", { class: "ml-race-runner" }, h("span", { class: "ml-race-token" }, mark));
  const road = h("div", { class: "ml-race-road", "aria-hidden": "true" }, h("span", { class: "ml-race-rail" }, runner), h("span", { class: "ml-race-finish" }));
  const node = h("div", { class: `ml-race-lane ml-race-${tone}` }, h("label", {}, text, bar), road);
  node.style.setProperty("--track", String(TRACK));
  return {
    node,
    set(step) {
      text.data = `${name} · ${step}/${TRACK}`;
      bar.value = step;
      runner.style.setProperty("--step", String(step));
    },
  };
}

function raceTrack(tr, lang, tip) {
  const you = raceLane(tr("You", "Tú"), tr("Y", "T"), "you");
  const rival = raceLane(tr("Rival", "Rival"), "R", "rival");
  const line = h("p", { class: "ml-race-line", role: "status", "aria-live": "polite" });
  return {
    node: h("div", { class: "ml-fluency-track" }, h("p", { class: "fine" }, tip), you.node, rival.node, line),
    paint(mine, theirs) {
      you.set(mine);
      rival.set(theirs);
      const words = trackLine(mine, theirs, lang);
      if (line.textContent !== words) line.textContent = words;
    },
  };
}

function earlyPicture(item, tr) {
  const model = item.model;
  if (model?.type === "dotpattern") {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("width", "132");
    svg.setAttribute("height", "132");
    svg.setAttribute("role", "img");
    // Announce the spatial groups, so that counting or subitizing the groups remains the learner's task.
    const groups = [...new Set(model.dots.map(([, y]) => y))].sort((a, b) => a - b)
      .map((y) => model.dots.filter(([, row]) => row === y).length).join(", ");
    svg.setAttribute("aria-label", tr(`Dots by row: ${groups}.`, `Puntos en cada fila: ${groups}.`));
    for (const [x, y] of model.dots) {
      const dot = document.createElementNS(svg.namespaceURI, "circle");
      dot.setAttribute("cx", x);
      dot.setAttribute("cy", y);
      dot.setAttribute("r", 6);
      dot.setAttribute("fill", "currentColor");
      svg.append(dot);
    }
    return svg;
  }
  if (model?.type === "dataTable") {
    return h("table", {},
      h("thead", { lang: "en" }, h("tr", {}, ...model.headers.map((name) => h("th", { scope: "col" }, name)))),
      h("tbody", { lang: "en" }, ...model.rows.map((row) => h("tr", {}, ...row.map((value) => h("td", {}, value))))),
    );
  }
  if (model?.type === "coins") {
    return h("ul", { class: "ml-fluency-coins", "aria-label": tr("Coins", "Monedas") }, ...model.counts.map((n, i) =>
      h("li", {}, `${n} × ${[25, 10, 5, 1][i]}¢`),
    ));
  }
  if (model?.type !== "counters") return null;
  const filled = model.kind === "takeAway" ? model.target : model.filled;
  const countSet = model.kind === "countSet";
  const columns = countSet && model.layout === "pairs" ? 2 : countSet && model.layout === "line" ? 10 : 5;
  const rows = Array.from({ length: Math.ceil((countSet ? filled : model.total) / columns) }, (_, n) =>
    Math.max(0, Math.min(columns, filled - n * columns)),
  );
  return h("div", {
    role: "img",
    class: "ml-fluency-counters",
    "aria-label": tr(`Filled dots by row: ${rows.join(", ")}.`, `Fichas en cada fila: ${rows.join(", ")}.`),
  }, ...rows.map((n) => h("div", { "aria-hidden": "true" }, "●".repeat(n) + (countSet ? "" : "○".repeat(columns - n)))));
}

export function mountFluency(root, options) {
  const skill = sourceSkill(options.grade, options.sourceId);
  const controller = new AbortController();
  const { signal } = controller;
  const requestedLang = ["en", "es", "bi"].includes(options.lang) ? options.lang : "en";
  const lang = requestedLang === "es" ? "es" : "en";
  const racing = options.stage === "game";
  const resume = options.resume !== false && !racing;
  const tr = (en, es) => lang === "es" ? es : en;
  const pick = (text) => text[lang];
  const level = [1, 2, 3].includes(options.level) ? options.level : 2;
  const chosenSeed = Number(options.seed);
  const seed = Number.isInteger(chosenSeed) && chosenSeed >= 1 && chosenSeed <= maxSeed ? chosenSeed : 1;
  const count = racing ? CALM_PACES[0] : Math.max(1, Math.min(12, Math.trunc(Number(options.count)) || 8));
  const config = { grade: options.grade, sourceId: options.sourceId, level, seed, count, learnerId: options.learnerId };
  let destroyModel = null;
  let itemController;
  let currentSlot;
  let revision = 0;
  let spoke = false;
  const speech = (text, language) => {
    if (speechAvailable()) spoke = speak(text, { lang: language === "es" ? "es-US" : "en-US" });
  };
  const stop = () => { if (spoke) stopSpeech(); spoke = false; };
  const fail = () => root.replaceChildren(h("p", { role: "status" }, tr(
    "This activity could not load. Refresh to try again.",
    "No se pudo cargar esta actividad. Actualiza la página para intentarlo de nuevo.",
  )));
  const cancelItem = () => {
    itemController?.abort();
    destroyModel?.();
    destroyModel = null;
    stop();
  };
  const cleanup = () => {
    controller.abort();
    cancelItem();
    root.replaceChildren();
  };
  if (!skill) {
    fail();
    return cleanup;
  }
  root.lang = lang;
  const body = h("div");
  // The optional investigation (math/fluency-lab/investigations): the same prediction, model, explanation and fresh item as
  // the Fluency Lab, mounted in the Studio. It reads and writes no learner records; only this tab remembers its place.
  if (options.stage === "investigate") {
    root.replaceChildren(body);
    body.append(h("p", { role: "status" }, tr("Loading the investigation…", "Cargando la investigación…")));
    import("./fluency-investigate.js").then(({ mountInvestigationStage }) => {
      if (signal.aborted) return;
      destroyModel = mountInvestigationStage(body, options, lang);
      if (destroyModel) root.append(...fluencyWriteLinks({ ...options, seed, level, lang: requestedLang, stage: "investigate" }).map((l) => h("p", {}, h("a", { class: "btn", href: l.href }, l.label))));
      if (!destroyModel) fail();
    }).catch(() => { if (!signal.aborted) fail(); });
    return cleanup;
  }
  const saveStatus = h("p", { class: "fine", role: "status" });
  const settings = h("details", {}, h("summary", {}, tr("Shared device", "Dispositivo compartido")));
  const slot = h("select", {}, ...SLOTS.map((n) => h("option", { value: n }, tr(`Learner ${n}`, `Estudiante ${n}`))));
  slot.value = String(activeSlot());
  settings.append(
    h("label", { class: "ml-inline" }, tr("Local learner", "Estudiante en este dispositivo"), slot),
    h("p", { class: "fine" }, tr(
      "Use a different number for each learner. Progress stays under that number on this browser.",
      "Usa un número diferente para cada estudiante. El progreso queda bajo ese número en este navegador.",
    )),
  );
  if (options.stage === "model") {
    root.replaceChildren(body);
    body.append(h("p", { role: "status" }, tr("Loading the example…", "Cargando el ejemplo…")));
    const baseline = practiceProblem(skill, seed, level);
    const example = parallelExample(skill, baseline, seed, level) || practiceProblem(skill, encodeSeed(seed, EXAMPLE_OFFSET), level);
    import("./fluency-model.js").then(({ mountWorkedExample }) => {
      if (signal.aborted) return;
      const model = h("div");
      body.replaceChildren(model);
      destroyModel = mountWorkedExample(model, example, { lang, question: questionIn(example, requestedLang), speak: speech });
      if (options.practiceHref) body.append(h("p", {}, h("a", { class: "btn btn-primary", href: options.practiceHref }, tr("Practice this skill", "Practicar esta destreza"))));
    }).catch(() => { if (!signal.aborted) fail(); });
    return cleanup;
  }

  root.replaceChildren(body, saveStatus);
  if (level === 3 && !hasStretchRange(skill)) root.append(h("p", { class: "fine" }, tr(
    "Challenge keeps the grade-level problems and folds away the hints until you need them.",
    "El desafío mantiene los problemas del grado y deja las pistas ocultas hasta que las necesites.",
  )));
  if (resume && !options.learnerId) root.append(settings);
  async function start(slotId) {
    cancelItem();
    const turn = ++revision;
    body.replaceChildren(h("p", { role: "status" }, tr("Opening practice…", "Abriendo la práctica…")));
    saveStatus.textContent = "";
    let progress;
    try {
      progress = resume
        ? await progressFor(config, slotId)
        : { state: emptyProgress(), persistent: false, tally: emptyTally(), save: async () => {}, saveTally: async () => {}, saveStars: async (stars) => stars };
    } catch {
      if (turn === revision && !signal.aborted) fail();
      return;
    }
    if (signal.aborted || turn !== revision) return;
    currentSlot = slotId;
    const state = progress.state;
    let playerPosition = 0;
    let round = 0;
    let result = null;
    // First-try tally for this set (null when the set began before tallies existed). Races keep no tally.
    let tally = racing ? null : progress.tally;
    const declined = new Set();
    const race = racing ? raceTrack(tr, lang, tr(
      `Each correct answer moves you one space. The rival finishes after ${count} turns. There is no clock. Space ${TRACK} is the finish line.`,
      `Cada respuesta correcta te mueve un espacio. El rival llega al final tras ${count} turnos. No hay reloj. El espacio ${TRACK} es la meta.`,
    )) : null;
    const paintTrack = (turn) => race.paint(playerPosition, rivalAt(turn, count));
    if (race) {
      root.insertBefore(race.node, body);
      paintTrack(0);
    }
    const nextSet = (extra = {}) => {
      if (!options.practiceHref) return "";
      const url = new URL(options.practiceHref, location.href);
      // A whole new set of numbers: the next set starts after this one's last problem.
      url.searchParams.set("seed", String(((seed + count - 1) % maxSeed) + 1));
      for (const [name, value] of Object.entries(extra)) url.searchParams.set(name, value);
      return url.pathname + url.search;
    };
    if (resume && !progress.persistent) saveStatus.textContent = tr(
      "Progress lasts for this visit. This browser could not save it.",
      "El progreso dura lo que dura esta visita. El navegador no pudo guardarlo.",
    );
    const persist = (write = progress.save(state)) => write.catch(() => {
      if (!signal.aborted && currentSlot === slotId) saveStatus.textContent = tr(
        "This browser could not save the latest change.",
        "El navegador no pudo guardar el último cambio.",
      );
    });

    function next(pass = false) {
      if (!state.correct && !(racing && pass)) return;
      if (racing) {
        playerPosition += Number(state.correct);
        result = winner(playerPosition, rivalAt(state.index + 1, count));
        paintTrack(state.index + 1);
      }
      if (result || state.index + 1 === count) {
        state.finished = true;
      } else {
        state.index += 1;
        state.correct = false;
        state.tries = 0;
        state.helped = false;
      }
      persist();
      draw(true);
    }

    const starWord = (n) => n === 1 ? tr("1 star", "1 estrella") : tr(`${n} stars`, `${n} estrellas`);
    const raceResult = () => h("p", {}, result === "you"
      ? tr("You reached the finish line first. Nice racing.", "Llegaste primero a la meta. ¡Buena carrera!")
      : tr("The rival reached the line first this time. Race again?", "El rival llegó primero a la línea esta vez. ¿Jugamos otra carrera?"));

    // The finish screen: first-try count, stars for effort and accuracy, and where to go next. Stars are never a score.
    function practiceSummary(replay) {
      if (!tally) return [h("p", {}, tr(`You checked all ${count} problems.`, `Comprobaste los ${count} problemas.`)), replay];
      const firstTry = tally.clean.length;
      const stars = starsEarned(firstTry, count);
      const best = h("p", { class: "fine ml-stars-best" });
      if (resume && progress.persistent) progress.saveStars(stars).then((top) => {
        if (top > stars && root.contains(best)) best.textContent = tr(`Your best so far on this device is ${starWord(top)}.`, `Tu mejor resultado en este dispositivo es ${starWord(top)}.`);
      }).catch(() => {});
      const fresh = nextSet();
      const challenge = level !== 3 && hasStretchRange(skill) ? nextSet({ level: 3 }) : "";
      return [
        h("p", {}, tr(`You got ${firstTry} of ${count} on the first try.`, `Acertaste ${firstTry} de ${count} al primer intento.`)),
        h("div", { class: "ml-stars" },
          h("span", { class: "ml-stars-row" }, ...[1, 2, 3].map((n) => starMark(n <= stars, n <= stars ? "ml-star-pop" : ""))),
          h("strong", {}, starWord(stars)),
          h("span", { class: "fine" }, tr(
            "Stars are for effort and accuracy. They are not a score or a grade.",
            "Las estrellas son por esfuerzo y precisión. No son una puntuación ni una nota.",
          ))),
        best,
        h("div", { class: "ml-finish-actions" },
          fresh ? h("a", { class: "btn btn-primary", href: fresh }, tr("Try new numbers", "Probar con números nuevos")) : null,
          challenge ? h("a", { class: "btn", href: challenge }, tr("Try the challenge level", "Probar el nivel de desafío")) : null,
          replay,
          // Write about the last problem answered at this level (src/bridge/math-write-card.js); every problem was answered correctly to finish.
          ...((i) => (i < 0 ? [] : fluencyWriteLinks({ ...options, seed, level, lang: requestedLang, index: i, stage: "practice", item: practiceProblem(skill, encodeSeed(seed, i), level) })))([...Array(count).keys()].reverse().find((i) => !tally.hard.includes(i)) ?? -1).map((l) => h("a", { class: "btn", href: l.href }, l.label))),
      ];
    }

    function draw(focus = false) {
      cancelItem();
      itemController = new AbortController();
      const itemSignal = itemController.signal;
      const bind = (node, event, handle) => node.addEventListener(event, handle, { signal: itemSignal });
      if (state.finished) {
        const finished = result === "you" ? tr("You won the race", "Ganaste la carrera")
          : result === "rival" ? tr("Race complete", "Carrera terminada")
          : tr("Practice complete", "Práctica terminada");
        const heading = h("h2", { tabindex: "-1" }, finished);
        const replay = h("button", { class: "btn", type: "button" }, racing
          ? tr("Race again", "Jugar otra carrera")
          : tr("Practice this set again", "Volver a practicar este conjunto"));
        bind(replay, "click", () => {
          const recent = state.recent;
          Object.assign(state, emptyProgress(), { recent });
          playerPosition = 0;
          result = null;
          round += 1;
          persist();
          if (!racing) {
            tally = emptyTally();
            persist(progress.saveTally(tally));
          }
          draw(true);
        });
        body.replaceChildren(heading, ...(racing ? [raceResult(), replay] : practiceSummary(replay)));
        if (focus) heading.focus();
        return;
      }

      const itemSeed = encodeSeed(seed, state.index + (racing ? round * count : 0));
      // A learner can choose a harder next problem, so one item may sit at the challenge level.
      const itemLevel = tally?.hard.includes(state.index) ? 3 : level;
      const item = practiceProblem(skill, itemSeed, itemLevel);
      const question = questionIn(item, requestedLang);
      const prompt = h("h2", { tabindex: "-1", lang: question.lang, class: "ml-fluency-question" }, question.text);
      const position = h("p", { class: "eyebrow" }, racing
        ? tr(`Turn ${state.index + 1} of ${count}`, `Turno ${state.index + 1} de ${count}`)
        : tr(`Problem ${state.index + 1} of ${count}`, `Problema ${state.index + 1} de ${count}`));
      const feedback = h("p", { class: "ml-fb", role: "status", "aria-live": "polite" });
      const form = h("form", { autocomplete: "off" });
      const translations = requestedLang !== "en" && choicesEs(item);
      const choiceLabels = translations || item.choices;
      const read = h("button", { type: "button", class: "btn small" }, tr("Read aloud", "Leer en voz alta"));
      const answerArea = h("div");
      const response = h("input", { type: "text", name: "fluency-answer", maxlength: 280, required: true, "aria-invalid": "false", spellcheck: "false" });
      const check = h("button", { type: "submit", class: "btn btn-primary" }, tr("Check answer", "Comprobar respuesta"));
      const raceOver = racing && winner(playerPosition + 1, rivalAt(state.index + 1, count));
      const moveOn = h("button", { type: "button", class: "btn btn-primary" },
        raceOver ? tr("Finish race", "Terminar la carrera")
        : state.index + 1 === count ? tr("Finish practice", "Terminar la práctica")
        : tr("Next problem", "Siguiente problema"),
      );
      const pass = h("button", { type: "button", class: "btn small" }, tr("Pass this turn", "Pasar este turno"));
      const hint = h("button", { type: "button", class: "btn small" }, tr("Show a hint", "Ver una pista"));
      const hintText = h("p", { class: "ml-man-sum", role: "status", hidden: true });
      const worked = h("details", {}, h("summary", {}, tr("See a different worked example", "Ver otro ejemplo resuelto")));
      const modelLink = h("a", { class: "btn small", href: options.modelHref || "#" }, tr("See a worked example like this", "Ver un ejemplo resuelto como este"));
      const workedPane = h("div");
      worked.append(workedPane);
      const supportLevel = level === 1 ? 3 : Math.min(level === 3 ? 1 : 3, scaffold(state.recent));
      const helpOptions = h("details", {}, h("summary", {}, tr("Help with this problem", "Ayuda con este problema")));
      const model = skill.grade <= 2 ? earlyPicture(item, tr) : null;
      const words = languageProfile(skill).terms.filter(Boolean);
      const vocab = h("details", {}, h("summary", {}, tr("Math words", "Palabras de matemáticas")),
        h("dl", { class: "ml-words" }, ...words.flatMap((word) => [
          h("dt", {}, requestedLang === "bi" ? `${word.en} · ${word.es}` : word[lang]),
          h("dd", {}, lang === "es" ? word.defEs : word.defEn),
        ])),
      );
      if (FRAME_LEVEL[options.support] === 1) vocab.open = true;
      const more = h("div");
      let attempt = null;
      let workedStarted = false;
      const markHelp = () => {
        if (state.correct || state.helped) return;
        state.helped = true;
        persist();
      };
      const defaultHint = tr(
        "Name what you know and what you need to find. Try the first step.",
        "Nombra lo que sabes y lo que necesitas encontrar. Intenta el primer paso.",
      );
      const hintFor = () => lang === "es" ? defaultHint
        : safeStrategy(item, hintText.hidden && state.tries >= 2 ? item.steps[0] : item.hint) || defaultHint;
      bind(hint, "click", () => {
        markHelp();
        hintText.textContent = hintFor();
        hintText.hidden = false;
        hint.disabled = true;
      });
      bind(worked, "toggle", () => {
        if (!worked.open || workedStarted) return;
        workedStarted = true;
        markHelp();
        const example = parallelExample(skill, item, itemSeed, itemLevel);
        if (!example) {
          workedPane.textContent = defaultHint;
          return;
        }
        workedPane.textContent = tr("Loading the example…", "Cargando el ejemplo…");
        import("./fluency-model.js").then(({ mountWorkedExample }) => {
          if (itemSignal.aborted) return;
          destroyModel = mountWorkedExample(workedPane, example, {
            lang, question: questionIn(example, requestedLang), guided: false, speak: speech,
          });
        }).catch(() => {
          if (!itemSignal.aborted) workedPane.textContent = defaultHint;
        });
      });
      if (speechAvailable()) bind(read, "click", () => speech(
        [question.text, choiceLabels?.join(", ")].filter(Boolean).join(". "),
        question.lang,
      ));
      bind(moveOn, "click", () => next());
      if (racing) bind(pass, "click", () => next(true));
      if (choiceLabels) {
        answerArea.append(h("fieldset", {},
          h("legend", {}, tr("Choose an answer", "Elige una respuesta")),
          ...choiceLabels.map((label, i) => h("label", { class: "ml-fluency-choice" },
            h("input", { type: "radio", name: "fluency-answer", value: i, required: true }),
            h("span", { lang: translations ? "es" : "en" }, label),
          )),
        ));
      } else {
        const format = item.kind === "order" ? tr("Separate the values with commas.", "Separa los valores con comas.")
          : item.kind === "inequality" ? tr("Include the variable and the inequality symbol.", "Incluye la variable y el símbolo de desigualdad.")
          : item.kind === "fraction" ? tr("Use a slash to write a fraction.", "Usa una barra para escribir una fracción.")
          : "";
        if (format) answerArea.append(h("p", { class: "fine", id: "ml-fluency-format" }, format));
        if (format) response.setAttribute("aria-describedby", "ml-fluency-format");
        answerArea.append(h("label", {}, tr("Your answer", "Tu respuesta"), item.unit ? ` (${item.unit})` : "", response));
      }
      form.append(answerArea, check);
      bind(form, "input", () => response.setAttribute("aria-invalid", "false"));
      bind(form, "submit", (event) => {
        event.preventDefault();
        if (state.correct) return;
        const raw = new FormData(form).get("fluency-answer");
        const answer = choiceLabels ? item.choices[Number(raw)] : raw;
        if (!String(answer || "").trim()) return;
        const ok = validateAnswer(answer, item);
        const supported = state.helped || state.tries > 0;
        // One independent result per problem. Retries can be kept as supported evidence.
        state.recent = [...state.recent, { kind: "try", ok, supported }].slice(-12);
        state.tries = Math.min(99, state.tries + 1);
        state.correct = ok;
        persist();
        if (ok) {
          // First try with no hint is the only thing the stars count; a retry or a hint is never held against the learner elsewhere.
          if (tally && !supported && !tally.clean.includes(state.index)) {
            tally.clean = [...tally.clean, state.index];
            persist(progress.saveTally(tally));
          }
          showCorrect(true);
          return;
        }
        attempt = lang === "es" ? defaultHint : safeStrategy(item, feedbackFor(skill, item, answer)) || defaultHint;
        showRetry();
        if (!choiceLabels) {
          response.setAttribute("aria-invalid", "true");
          response.focus();
          response.select();
        }
      });

      function showRetry() {
        feedback.className = "ml-fb ml-fb-try";
        feedback.textContent = `${tr("Try again.", "Inténtalo de nuevo.")} ${attempt || hintFor()}`;
        if (state.tries >= 2 && !more.contains(worked)) more.append(worked);
        if (state.tries >= 2 && options.modelHref && !more.contains(modelLink)) more.append(modelLink);
        if (more.contains(helpOptions)) helpOptions.open = true;
      }

      function showCorrect(moveFocus) {
        feedback.className = "ml-fb ml-fb-ok";
        // "Correct." stays alone in its own element; the star and the praise line sit beside it.
        feedback.replaceChildren(
          starMark(true, moveFocus ? "ml-star-pop" : ""),
          h("span", { class: "ml-fb-word" }, tr("Correct.", "Correcto.")),
          " ",
          h("span", { class: "ml-fb-praise" }, praiseFor(skill, itemSeed, state, lang)),
        );
        form.hidden = true;
        more.replaceChildren();
        if (resume && ((state.index + 1) % 3 === 0 || state.index + 1 === count)) {
          const fn = (state.index + 1) % 6 === 0 ? "check" : "explain";
          more.append(explain(fn));
        }
        const nudge = harderNudge();
        if (nudge) more.append(nudge);
        more.append(moveOn);
        if (moveFocus) moveOn.focus();
      }

      // Optional and dismissible: nothing changes unless the learner says yes, and only for the very next problem.
      function harderNudge() {
        const offer = { level, count, stretch: hasStretchRange(skill) };
        if (!tally || declined.has(state.index) || !harderOffer(tally, state.index, offer)) return null;
        const question = h("p", {}, tr("Want a harder one next?", "¿Quieres el siguiente más difícil?"));
        const yes = h("button", { type: "button", class: "btn small" }, tr("Yes, a harder one", "Sí, uno más difícil"));
        const no = h("button", { type: "button", class: "btn small" }, tr("Not now", "Ahora no"));
        const note = h("p", { role: "status" });
        const box = h("div", { class: "ml-nudge", role: "group", "aria-label": tr("Optional challenge", "Desafío opcional") }, question, yes, no, note);
        bind(yes, "click", () => {
          tally.hard = [...tally.hard, state.index + 1];
          persist(progress.saveTally(tally));
          for (const node of [question, yes, no]) node.hidden = true;
          note.textContent = tr("Okay. The next problem will be a harder one.", "Está bien. El siguiente problema será más difícil.");
          moveOn.focus();
        });
        bind(no, "click", () => {
          declined.add(state.index);
          box.remove();
          moveOn.focus();
        });
        return box;
      }

      function explain(fn) {
        const box = h("details", {}, h("summary", {}, tr("Explain your thinking", "Explica tu razonamiento")));
        const textarea = h("textarea", { maxlength: 500, rows: 3 });
        const save = h("button", { type: "button", class: "btn small" }, tr("Save explanation on this device", "Guardar la explicación en este dispositivo"));
        const journalStatus = h("p", { class: "fine", role: "status" });
        const frame = framesFor(FRAME_LEVEL[options.support] || 2, fn)[0];
        let opened = false;
        bind(box, "toggle", () => {
          if (!box.open || opened) return;
          opened = true;
          progress.journal().then((entry) => {
            // Restore the saved entry only into an empty box, so words already typed are never replaced.
            if (!itemSignal.aborted && !textarea.value && typeof entry === "string") textarea.value = entry;
          }).catch(() => {});
        });
        bind(save, "click", () => {
          const text = textarea.value;
          if (!text.trim()) return;
          journalStatus.textContent = "";
          progress.saveExplanation(text).then(() => {
            if (itemSignal.aborted) return;
            journalStatus.textContent = progress.persistent
              ? tr("Saved as your latest explanation for this skill.", "Guardada como tu última explicación para esta destreza.")
              : tr("Saved for this visit.", "Guardada para esta visita.");
          }).catch(() => {
            if (!itemSignal.aborted) journalStatus.textContent = tr("Could not save the explanation.", "No se pudo guardar la explicación.");
          });
        });
        box.append(
          h("p", {}, pick(promptFor(fn))),
          frame ? h("p", {}, pick(frame)) : null,
          h("label", {}, tr("Optional explanation", "Explicación opcional"), textarea),
          save, journalStatus,
        );
        return box;
      }

      const tools = h("div", { class: "ml-inline" }, speechAvailable() ? read : null);
      if (racing) paintTrack(state.index);
      body.replaceChildren(position, ...(itemLevel !== level ? [h("p", { class: "fine" }, tr(
        "Challenge problem: you chose a harder one.",
        "Problema de desafío: elegiste uno más difícil.",
      ))] : []), ...(model ? [model] : []), prompt,
        ...(question.original ? [h("p", { lang: "en" }, question.original)] : []), tools, vocab, form, feedback, more);
      helpOptions.append(hint, hintText);
      more.append(helpOptions);
      if (racing) more.append(pass);
      if (supportLevel >= 2 && level !== 3) helpOptions.open = true;
      if (state.correct) showCorrect(false);
      else if (state.tries) showRetry();
      if (focus) prompt.focus();
    }
    draw();
  }

  slot.addEventListener("change", () => {
    const selected = Number(slot.value);
    selectSlot(selected);
    start(selected);
  }, { signal });
  start(Number(slot.value));
  return cleanup;
}
