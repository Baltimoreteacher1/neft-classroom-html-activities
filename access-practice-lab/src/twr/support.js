// TWR support levels, built on the shared fading model (src/ui/support-fade.js): 2 = full supports, 1 = some,
// 0 = on your own. The level is one small record on this device (`accessPracticeLab:v1:twr:support`), shared by every
// set, so a learner who needs a starter keeps it from set to set. Supports step back after help-free first tries and
// come back after two misses; the learner (or a teacher link with ?support=0|1|2) can pick any level at any time.
// Nothing here labels, scores or sends anything: it only decides which scaffolds the player shows.
import { PREFIX } from "../store.js";
import { readSupport, recordAttempt, restoreSupport } from "../ui/support-fade.js";
import { html, icon, safeJson, storage } from "../util.js";

const KEY = `${PREFIX}:twr:support`;

export const loadSupport = () => readSupport(safeJson(storage.get(KEY), null));
export const saveSupport = (s) => storage.set(KEY, JSON.stringify(readSupport(s)));

/** A level the learner picked: full supports count as "brought back", so they fade only after a longer streak. */
export const pickLevel = (level) =>
  level === 2 ? restoreSupport() : readSupport({ level, streak: 0, misses: 0 });

/** ?support=0|1|2 on a set link (teacher differentiation): applied once when the set opens. */
export function levelFromUrl(search = typeof location === "undefined" ? "" : location.search) {
  const v = new URLSearchParams(search).get("support");
  return ["0", "1", "2"].includes(v) ? Number(v) : null;
}

/** Record one checked question. Returns "faded" | "restored" | null so the player can say what changed. */
export function recordCheck({ correct, firstTry, helpUsed }) {
  const { support, change } = recordAttempt(loadSupport(), { correct, firstTry, helpUsed });
  saveSupport(support);
  return change;
}

export const LEVELS = [
  {
    level: 2,
    name: ["Full supports", "Todos los apoyos"],
    what: [
      "You see a tip with every question, a sentence starter and a word bank.",
      "Ves un consejo en cada pregunta, un comienzo de oración y un banco de palabras.",
    ],
  },
  {
    level: 1,
    name: ["Some supports", "Algunos apoyos"],
    what: [
      "You can open a sentence starter and a word bank. Tap “Show the tip” to remember what to do.",
      "Puedes abrir un comienzo de oración y un banco de palabras. Toca “Ver el consejo” para recordar qué hacer.",
    ],
  },
  {
    level: 0,
    name: ["On my own + stretch", "Por mi cuenta + reto"],
    what: [
      "You write without a starter or a word bank. You get an extra challenge. You can still open help.",
      "Escribes sin comienzo ni banco de palabras. Tienes un reto extra. Todavía puedes abrir ayuda.",
    ],
  },
];

/** The support switch at the top of every step: three buttons, the current one pressed, and what it gives. */
export function supportBarHTML(I, s) {
  const on = LEVELS.find((l) => l.level === s.level) || LEVELS[0];
  return html`<div class="twr-support" role="group" aria-labelledby="twrSupportL">
    <span class="twr-support-label" id="twrSupportL"
      >${icon("level")} ${I.T("Supports", "Apoyos")}</span
    >
    <span class="twr-support-opts">
      ${LEVELS.map(
        (l) =>
          html`<button
            type="button"
            class="twr-support-opt lv-${l.level} ${l.level === s.level ? "is-on" : ""}"
            data-prep-act="support"
            data-level="${l.level}"
            aria-pressed="${l.level === s.level ? "true" : "false"}"
          >
            ${I.T(l.name[0], l.name[1])}
          </button>`,
      )}
    </span>
    <span class="twr-support-what">${I.T(on.what[0], on.what[1])}</span>
  </div>`;
}

/** "Remember the move" above a question: shown at full supports, one tap away ("Show the move") otherwise. */
export function moveHintHTML(I, set, s, opened) {
  if (s.level === 2 || opened)
    return html`<aside
      class="twr-move-hint"
      aria-label="${I.S("Remember the tip", "Recuerda el consejo")}"
    >
      ${icon("bulb")}
      <span
        ><strong>${I.T("Remember:", "Recuerda:")}</strong>
        ${I.T(set.learn.rule, set.learn.ruleEs)}</span
      >
    </aside>`;
  return html`<p class="twr-move-ask">
    <button type="button" class="btn small" data-prep-act="hint">
      ${icon("bulb")} ${I.T("Show the tip", "Ver el consejo")}
    </button>
  </p>`;
}

/** One stretch goal per strategy for "On my own + stretch": optional, never part of the checklist or the stars. */
const STRETCH = {
  "sentence-sense": [
    "Write one more whole sentence. Tell why this matters.",
    "Escribe una oración completa más. Di por qué esto importa.",
  ],
  "because-but-so": [
    "Add an appositive to one of your sentences. It renames a noun and has commas around it.",
    "Agrega una aposición a una de tus oraciones. Nombra otra vez al sustantivo y va entre comas.",
  ],
  expand: [
    "Start with your when or where detail, then a comma: “During the experiment, …”",
    "Empieza con el detalle de cuándo o dónde y luego una coma: “During the experiment, …”",
  ],
  appositives: [
    "Pick a different noun from the lesson. Write one more sentence with an appositive.",
    "Elige otro sustantivo de la lección. Escribe una oración más con una aposición.",
  ],
  conjunctions: [
    "Write one more sentence. Start with a different clue word: although, since, unless or whenever.",
    "Escribe una oración más. Empieza con otra palabra clave: although, since, unless o whenever.",
  ],
  combine: [
    "Join three short ideas in one sentence. Then read it out loud. Does it sound smooth?",
    "Une tres ideas cortas en una oración. Luego léela en voz alta. ¿Suena bien?",
  ],
  transitions: [
    "Use words that show a difference, like however or on the other hand.",
    "Usa palabras que muestran una diferencia, como however u on the other hand.",
  ],
  "paragraph-parts": [
    "Write one last sentence. Say the big idea in new words.",
    "Escribe una última oración. Di la idea principal con otras palabras.",
  ],
  outline: [
    "Write one last sentence. Tell why the topic matters. Use one important word from the unit.",
    "Escribe una última oración. Di por qué importa el tema. Usa una palabra importante de la unidad.",
  ],
  summarize: [
    "Make your summary shorter. Use one sentence with 20 words or fewer. Keep who, what and why.",
    "Haz tu resumen más corto. Usa una oración de 20 palabras o menos. Deja quién, qué y por qué.",
  ],
  revise: [
    "Make one more change. Find a word that is not exact. Use an exact word from the lesson.",
    "Haz un cambio más. Busca una palabra que no sea exacta. Usa una palabra exacta de la lección.",
  ],
  thesis: [
    "Add a reason with “because” to your thesis. It tells your reader what you will show.",
    "Agrega una razón con “because” a tu tesis. Le dice al lector lo que vas a mostrar.",
  ],
};

export function stretchHTML(I, slug, s) {
  const goal = s.level === 0 ? STRETCH[slug] : null;
  if (!goal) return "";
  return html`<aside class="twr-stretch" aria-label="${I.S("Extra challenge", "Reto extra")}">
    <p class="twr-stretch-k">
      ${icon("growth")} ${I.T("Extra challenge (if you want)", "Reto extra (si quieres)")}
    </p>
    <p>${I.T(goal[0], goal[1])}</p>
  </aside>`;
}

/** What the Write step shows at each level. The model always waits for three words of the learner's own, so it is
 *  something to compare with, not something to copy. Help shown at full supports is not recorded as help asked for. */
export const writeSupports = (s) => ({
  starterCard: s.level === 2,
  starterButton: s.level >= 1,
  wordBank: s.level >= 1,
});

export const FADE_NOTE = {
  faded: [
    "Nice work on your own. Now you get a little less help. You can bring it back any time.",
    "Buen trabajo por tu cuenta. Ahora tienes un poco menos de ayuda. Puedes recuperarla cuando quieras.",
  ],
  restored: [
    "The help is back for this one.",
    "La ayuda regresó para esta.",
  ],
};
