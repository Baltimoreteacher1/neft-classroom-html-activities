// Family audio guide: a five-step spoken walkthrough of the family home, in English and Spanish.
// Why: a caregiver who reads little English (or little Spanish) can still find the one action that matters tonight.
// Every step is on screen as text too, so the guide works with no voice, no sound and no network.
// Interactive on purpose, and still one tap to start: Play reads all five steps, each sentence is its own button
// (tap it to hear just that sentence), and "Go there" jumps to the real section. Nothing is stored, sent or scored.
// ES-REVIEW: the Spanish below is a machine-assisted draft with no native review (same status as the rest of the
// family Spanish, see FAMILY.md). Keep it short and plain until a native speaker reads it.
import { i18nFor } from "../i18n.js";
import { announce, esc, html, icon } from "../util.js";

/**
 * Five steps, top to bottom of the page. `anchor` is an id already in the markup (`famMoments`, `famTonightTitle`,
 * `famKit`, `famChooseTitle`, `famMoreTitle`), so "Go there" moves to the real section instead of a copy of it.
 */
export const GUIDE = [
  {
    id: "talk",
    anchor: "famMoments",
    label: { en: "A talk for right now", es: "Una conversación para ahora" },
    text: {
      en: "Tap where you are: at the table, in the car, or on a walk. Choose two, five, or ten minutes. Read the questions out loud. Your child can answer in any language.",
      es: "Toque dónde están: en la mesa, en el carro o en un paseo. Elijan dos, cinco o diez minutos. Lean las preguntas en voz alta. Su hijo o hija puede responder en cualquier idioma.",
    },
  },
  {
    id: "tonight",
    anchor: "famTonightTitle",
    label: { en: "Five minutes tonight", es: "Cinco minutos esta noche" },
    text: {
      en: "This card shows one activity and one question for today. Do them in any order. There is no timer and no grade.",
      es: "Esta tarjeta muestra una actividad y una pregunta para hoy. Háganlas en cualquier orden. No hay cronómetro ni calificación.",
    },
  },
  {
    id: "kit",
    anchor: "famKitTitle",
    label: { en: "Take it home on paper", es: "Llévenlo a casa en papel" },
    text: {
      en: "Tap Print tonight's kit. You get one page for the table. After you print it, it works with no internet.",
      es: "Toque Imprimir el kit de esta noche. Recibe una página para la mesa. Después de imprimirla, funciona sin internet.",
    },
  },
  {
    id: "activity",
    anchor: "famChooseTitle",
    label: { en: "One short activity", es: "Una actividad corta" },
    text: {
      en: "Pick one card. Each activity takes five to ten minutes. Start an Activity opens the practice. You do not need an account.",
      es: "Elijan una tarjeta. Cada actividad toma de cinco a diez minutos. Empezar una actividad abre la práctica. No necesitan una cuenta.",
    },
  },
  {
    id: "more",
    anchor: "famMoreTitle",
    label: { en: "Progress and help", es: "Progreso y ayuda" },
    text: {
      en: "Everything your child practices stays on this device. Under More for families you can see progress and open the help center. Help has answers in English and Spanish.",
      es: "Todo lo que practica su hijo o hija queda en este dispositivo. En Más para familias puede ver el progreso y abrir el centro de ayuda. La ayuda tiene respuestas en inglés y en español.",
    },
  },
];

const stepText = (step, lang) => step.text[lang === "es" ? "es" : "en"];

/**
 * One step as spoken sentences. Pure, so a test can check both languages without a browser, and so each sentence
 * can be its own tap target. Spanish keeps its opening "¿" and "¡" marks.
 */
export function sentences(text) {
  return String(text || "")
    .split(/(?<=[.!?…])\s+/u)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** The lines the guide speaks, in order, for one language. */
export const guideLines = (lang) => GUIDE.flatMap((step) => sentences(stepText(step, lang)));

const shownLang = (I) => (state.lang === "es" || (!state.lang && I.spanish) ? "es" : "en");
const state = { i: 0, step: -1, lang: "", playing: false, token: 0, done: new Set() };
let host = null;
let pageI = null;

export function audioGuideHTML(I) {
  return html`<section class="fam-guide no-print" id="famGuide" aria-labelledby="famGuideTitle" data-fam-guide>
    <div class="fam-guide-copy">
      <p class="eyebrow">${icon("volume")} ${I.T("Listen and follow along", "Escuche y siga")}</p>
      <h2 id="famGuideTitle">${I.T("New here? Listen first.", "¿Es su primera vez? Escuche primero.")}</h2>
      <p class="fam-guide-lead">
        ${I.T(
          "Five short steps. About two minutes. Tap Play, or tap any sentence to hear it.",
          "Cinco pasos cortos. Unos dos minutos. Toque Reproducir o toque cualquier oración para escucharla.",
        )}
      </p>
      <div class="fam-guide-dots" data-fam-guide-dots aria-hidden="true">
        ${GUIDE.map((s, n) => html`<span class="fam-guide-dot" data-fam-guide-dot="${n}"></span>`)}
      </div>
      <div class="fam-guide-controls" role="group" aria-label="${I.S("Audio guide", "Guía de audio")}">
        <button
          type="button"
          class="btn ${I.spanish ? "" : "btn-primary"} fam-guide-play"
          data-fam-guide-play="en"
          aria-pressed="false"
        >
          ${icon("play")} ${I.T("Play in English", "Reproducir en inglés")}
        </button>
        <button
          type="button"
          class="btn ${I.spanish ? "btn-primary" : ""} fam-guide-play"
          data-fam-guide-play="es"
          aria-pressed="false"
        >
          ${icon("volume")} ${I.T("Listen in Spanish", "Escuchar en español")}
        </button>
        <button type="button" class="btn fam-guide-stop" data-fam-guide-stop hidden>
          ${icon("stop")} ${I.T("Stop", "Detener")}
        </button>
        <span class="fam-guide-steps">
          <button type="button" class="btn small" data-fam-guide-prev>
            ${icon("arrow-left")}<span class="visually-hidden">${I.T("Previous step", "Paso anterior")}</span>
          </button>
          <span class="fam-guide-count" data-fam-guide-count>${I.T("Step 1 of 5", "Paso 1 de 5")}</span>
          <button type="button" class="btn small" data-fam-guide-next>
            ${icon("arrow-right")}<span class="visually-hidden">${I.T("Next step", "Paso siguiente")}</span>
          </button>
        </span>
      </div>
      <p class="visually-hidden" role="status" data-fam-guide-live></p>
      <div class="fam-guide-now" data-fam-guide-now>
        <p class="fam-guide-n" aria-hidden="true" data-fam-guide-n>1</p>
        <div class="fam-guide-line" data-fam-guide-line lang="${I.spanish ? "es" : "en"}"></div>
      </div>
      <details class="fam-guide-words">
        <summary>${I.T("Show all five steps", "Ver los cinco pasos")}</summary>
        <ol class="fam-guide-list">
          ${GUIDE.map(
            (step, n) => html`<li data-fam-guide-row="${n}">
              <div class="fam-guide-row">
                <a class="fam-guide-go" href="#${step.anchor}" data-fam-guide-go="${n}">
                  <span class="fam-guide-chip" aria-hidden="true">${n + 1}</span>
                  <strong>${I.T(step.label.en, step.label.es)}</strong>
                  <span class="fam-guide-jump">${I.T("Go there", "Ir allí")}</span>
                </a>
                <button type="button" class="btn small" data-fam-guide-hear="${n}" aria-pressed="false">
                  ${icon("volume")} ${I.T("Hear this step", "Escuchar este paso")}
                </button>
              </div>
              <p lang="en">${step.text.en}</p>
              <p lang="es" class="bi-es">${step.text.es}</p>
            </li>`,
          )}
        </ol>
      </details>
      <p class="fine">
        ${I.T(
          "Audio uses your device voice. The words are always on the screen.",
          "El audio usa la voz de su dispositivo. Las palabras siempre están en la pantalla.",
        )}
      </p>
    </div>
  </section>`;
}

/** One sentence as a button, so a caregiver can hear a single line again without replaying everything. */
function sentenceMarkup(lang, text) {
  return sentences(text)
    .map(
      (line) =>
        `<button type="button" class="fam-guide-sentence" data-fam-guide-sentence="${esc(line)}" data-fam-guide-sentence-lang="${esc(lang)}">${esc(line)}</button>`,
    )
    .join(" ");
}

/** Update the visible line, the dots, the counter and pressed states without re-rendering the page. */
function paint() {
  if (!host?.isConnected) return;
  const I = pageI || i18nFor({ prefs: {} });
  const step = GUIDE[state.i] || GUIDE[0];
  const lang = shownLang(I);
  const line = host.querySelector("[data-fam-guide-line]");
  if (line) {
    line.lang = lang;
    line.innerHTML = sentenceMarkup(lang, stepText(step, lang));
  }
  const n = host.querySelector("[data-fam-guide-n]");
  if (n) n.textContent = String(state.i + 1);
  const count = host.querySelector("[data-fam-guide-count]");
  if (count)
    count.textContent = I.S(`Step ${state.i + 1} of 5`, `Paso ${state.i + 1} de 5`);
  for (const row of host.querySelectorAll("[data-fam-guide-row]"))
    row.toggleAttribute("data-active", Number(row.dataset.famGuideRow) === state.i);
  for (const dot of host.querySelectorAll("[data-fam-guide-dot]")) {
    const i = Number(dot.dataset.famGuideDot);
    dot.toggleAttribute("data-done", state.done.has(i));
    dot.toggleAttribute("data-now", i === state.i);
  }
  for (const play of host.querySelectorAll("[data-fam-guide-play]"))
    play.setAttribute(
      "aria-pressed",
      state.playing && state.lang === play.dataset.famGuidePlay ? "true" : "false",
    );
  for (const hear of host.querySelectorAll("[data-fam-guide-hear]"))
    hear.setAttribute(
      "aria-pressed",
      state.playing && state.step === Number(hear.dataset.famGuideHear) ? "true" : "false",
    );
  const stop = host.querySelector("[data-fam-guide-stop]");
  if (stop) stop.hidden = !state.playing;
}

const sayLoud = (I, en, es) => announce(I.S(en, es));

function stopSpeech() {
  state.token += 1;
  state.playing = false;
  state.lang = "";
  state.step = -1;
  import("../speech.js")
    .then((mod) => mod.stop?.())
    .catch(() => {});
  paint();
}

async function speakOne(text, lang) {
  const { speak } = await import("../speech.js").catch(() => ({}));
  if (!speak) return false;
  try {
    return await speak(text, { lang: lang === "es" ? "es-US" : "en-US" });
  } catch {
    return false;
  }
}

/** Read one step aloud, sentence by sentence, so the line on screen matches the voice. */
async function playStep(index, lang) {
  const token = ++state.token;
  state.i = Math.max(0, Math.min(GUIDE.length - 1, index));
  state.step = state.i;
  state.lang = lang;
  state.playing = true;
  paint();
  const I = pageI || i18nFor({ prefs: {} });
  const live = host?.querySelector("[data-fam-guide-live]");
  if (live) live.textContent = I.S(`Step ${state.i + 1} of 5`, `Paso ${state.i + 1} de 5`);
  for (const line of sentences(stepText(GUIDE[state.i], lang))) {
    if (state.token !== token) return;
    const spoke = await speakOne(line, lang);
    if (state.token !== token) return;
    if (!spoke) {
      state.playing = false;
      state.lang = "";
      paint();
      sayLoud(
        I,
        "No sound this time. The words are on the screen.",
        "No hubo sonido esta vez. Las palabras están en la pantalla.",
      );
      return;
    }
  }
  state.done.add(state.i);
  if (state.token !== token) return;
  if (state.i < GUIDE.length - 1) {
    playStep(state.i + 1, lang);
    return;
  }
  state.playing = false;
  state.lang = "";
  paint();
}

/** Play one sentence, from the "now" line. */
async function playSentence(text, lang) {
  const token = ++state.token;
  state.lang = lang;
  state.playing = true;
  paint();
  const spoke = await speakOne(text, lang);
  if (state.token !== token) return;
  state.playing = false;
  state.lang = "";
  paint();
  if (!spoke)
    sayLoud(
      pageI || i18nFor({ prefs: {} }),
      "No sound this time. The words are on the screen.",
      "No hubo sonido esta vez. Las palabras están en la pantalla.",
    );
}

function goTo(index) {
  const next = Math.max(0, Math.min(GUIDE.length - 1, index));
  const lang = state.lang || (pageI?.spanish ? "es" : "en");
  state.token += 1;
  state.playing = false;
  state.i = next;
  state.step = -1;
  paint();
}

/** Buttons of the guide. Returns false for every other click, so the page can keep handling it. */
export function onFamilyGuideClick(e, ctx) {
  if (!e.target?.closest?.("[data-fam-guide]")) return false;
  pageI = i18nFor(ctx);
  const play = e.target.closest("[data-fam-guide-play]");
  if (play) {
    const lang = play.dataset.famGuidePlay === "es" ? "es" : "en";
    if (state.playing && state.lang === lang) stopSpeech();
    else playStep(0, lang);
    return true;
  }
  const hear = e.target.closest("[data-fam-guide-hear]");
  if (hear) {
    const n = Number(hear.dataset.famGuideHear) || 0;
    const lang = state.lang || (pageI.spanish ? "es" : "en");
    state.i = n;
    playStep(n, lang);
    return true;
  }
  const sentence = e.target.closest("[data-fam-guide-sentence]");
  if (sentence) {
    playSentence(
      sentence.dataset.famGuideSentence || "",
      sentence.dataset.famGuideSentenceLang === "es" ? "es" : "en",
    );
    return true;
  }
  if (e.target.closest("[data-fam-guide-stop]")) {
    stopSpeech();
    return true;
  }
  if (e.target.closest("[data-fam-guide-next]")) {
    goTo(state.i + 1);
    return true;
  }
  if (e.target.closest("[data-fam-guide-prev]")) {
    goTo(state.i - 1);
    return true;
  }
  const go = e.target.closest("[data-fam-guide-go]");
  if (go) {
    goTo(Number(go.dataset.famGuideGo) || 0);
    return false; // let the anchor jump to the real section
  }
  return false;
}

export function mountAudioGuide(root, ctx) {
  pageI = i18nFor(ctx);
  host = root?.querySelector?.("[data-fam-guide]") || null;
  state.i = 0;
  state.lang = "";
  state.playing = false;
  state.step = -1;
  state.done = new Set();
  paint();
  if (typeof window !== "undefined" && !mountAudioGuide.wired) {
    mountAudioGuide.wired = true;
    window.addEventListener("pagehide", stopSpeech);
  }
}

export function unmountAudioGuide() {
  state.token += 1;
  state.playing = false;
  host = null;
}
