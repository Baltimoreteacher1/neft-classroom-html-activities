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
      "The move above every question, a sentence starter on screen and a word bank.",
      "La estrategia arriba de cada pregunta, un comienzo de oración en pantalla y un banco de palabras.",
    ],
  },
  {
    level: 1,
    name: ["Some supports", "Algunos apoyos"],
    what: [
      "A starter and a word bank when you want them. Tap “Show the move” for a reminder.",
      "Un comienzo y un banco de palabras cuando los quieras. Toca “Ver la estrategia” para recordarla.",
    ],
  },
  {
    level: 0,
    name: ["On my own + stretch", "Por mi cuenta + reto"],
    what: [
      "No starter or word bank, and a stretch goal for your writing. Help is still one tap away.",
      "Sin comienzo ni banco de palabras, y un reto para tu escritura. La ayuda sigue a un toque.",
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
      aria-label="${I.S("Remember the move", "Recuerda la estrategia")}"
    >
      ${icon("bulb")}
      <span
        ><strong>${I.T("Remember the move:", "Recuerda la estrategia:")}</strong>
        ${I.T(set.learn.rule, set.learn.ruleEs)}</span
      >
    </aside>`;
  return html`<p class="twr-move-ask">
    <button type="button" class="btn small" data-prep-act="hint">
      ${icon("bulb")} ${I.T("Show the move", "Ver la estrategia")}
    </button>
  </p>`;
}

/** One stretch goal per strategy for "On my own + stretch": optional, never part of the checklist or the stars. */
const STRETCH = {
  "sentence-sense": [
    "Add a second complete sentence that tells why this matters.",
    "Agrega una segunda oración completa que diga por qué esto importa.",
  ],
  "because-but-so": [
    "Add an appositive (a phrase that renames a noun, set off by commas) to one of your sentences.",
    "Agrega una aposición (una frase que renombra un sustantivo, entre comas) a una de tus oraciones.",
  ],
  expand: [
    "Start with your when or where detail, then a comma: “During the experiment, …”",
    "Empieza con el detalle de cuándo o dónde y luego una coma: “During the experiment, …”",
  ],
  appositives: [
    "Write one more sentence with an appositive about a different noun from the lesson.",
    "Escribe otra oración con una aposición sobre otro sustantivo de la lección.",
  ],
  conjunctions: [
    "Write a second sentence that starts with a different clue word: although, since, unless or whenever.",
    "Escribe otra oración que empiece con otra palabra clave: although, since, unless o whenever.",
  ],
  combine: [
    "Combine three short ideas into one sentence, then read it aloud to check that it flows.",
    "Combina tres ideas cortas en una oración y léela en voz alta para ver si fluye.",
  ],
  transitions: [
    "Use a transition that shows contrast (however, on the other hand) somewhere in your writing.",
    "Usa una transición de contraste (however, on the other hand) en tu escritura.",
  ],
  "paragraph-parts": [
    "End with a concluding sentence that says the big idea in new words.",
    "Termina con una oración de conclusión que diga la idea principal con otras palabras.",
  ],
  outline: [
    "Add a concluding sentence that explains why the topic matters, and use one academic word from the unit.",
    "Agrega una conclusión que explique por qué importa el tema y usa una palabra académica de la unidad.",
  ],
  summarize: [
    "Cut your summary to one sentence of 20 words or fewer that still keeps who, what and why.",
    "Reduce tu resumen a una oración de 20 palabras o menos que aún diga quién, qué y por qué.",
  ],
  revise: [
    "Make one more revision: replace a general word with a precise one from the lesson.",
    "Haz una revisión más: cambia una palabra general por una precisa de la lección.",
  ],
  thesis: [
    "Add a “because” reason to your thesis so a reader knows what your paragraphs will prove.",
    "Agrega una razón con “because” a tu tesis para que el lector sepa qué probarán tus párrafos.",
  ],
};

export function stretchHTML(I, slug, s) {
  const goal = s.level === 0 ? STRETCH[slug] : null;
  if (!goal) return "";
  return html`<aside class="twr-stretch" aria-label="${I.S("Stretch goal", "Reto")}">
    <p class="twr-stretch-k">
      ${icon("growth")} ${I.T("Stretch goal (optional)", "Reto (opcional)")}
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
    "Nice work on your own. Supports stepped back one level. You can bring them back any time.",
    "Buen trabajo por tu cuenta. Los apoyos bajaron un nivel. Puedes recuperarlos cuando quieras.",
  ],
  restored: [
    "Supports are back to help with this one.",
    "Los apoyos regresaron para ayudarte con esta.",
  ],
};
