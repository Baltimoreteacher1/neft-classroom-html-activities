// Living-exhibit markup for the Language Museum (Phase II). museum.js owns state and events; this file draws the
// scripted guides, the language mechanisms (evidence pin, revision drafts, radio relay, word machine), the support
// bar and the harbor map. Rules live in src/museum/living.js. Guides are scripted characters, never a live AI.
import { characterHTML } from "../ui/character-state.js";
import { SUPPORT_LABELS } from "../ui/support-fade.js";
import { html, raw } from "../util.js";
import {
  ORDER_MIN_WORDS,
  RELAY_DIRECTIONS,
  RELAY_GRID,
  RELAY_PHRASES,
  RELAY_START,
  SENTENCE_MIN_WORDS,
  WRITE_MIN_WORDS,
  clarity,
  textTokens,
  evidenceSentences,
  hopperOrder,
  machineOutput,
  relayRocks,
  relayTarget,
  runRoute,
  useFrame,
  wordParts,
} from "../museum/living.js";

export const GUIDES = {
  clue: {
    id: "lmGuide",
    name: "Ines",
    role: "Gallery docent",
    esRole: "Guía de la galería",
    portrait: "docent",
  },
  sentence: {
    id: "lmGuide",
    name: "Mae",
    role: "Workshop editor",
    esRole: "Editora del taller",
    portrait: "editor",
  },
  listening: {
    id: "lmGuide",
    name: "Captain Rafa",
    role: "Harbor radio operator",
    esRole: "Operador de radio del puerto",
    portrait: "radio",
  },
  words: {
    id: "lmGuide",
    name: "Theo",
    role: "Word machinist",
    esRole: "Mecánico de palabras",
    portrait: "machinist",
  },
};

const DIR_ES = { north: "norte", south: "sur", east: "este", west: "oeste" };
const gapText = (gap) => [
  gap.map(([d, n]) => `${n} ${n === 1 ? "square" : "squares"} ${d}`).join(" and "),
  gap.map(([d, n]) => `${n} ${n === 1 ? "casilla" : "casillas"} al ${DIR_ES[d]}`).join(" y "),
];

/** Every line a guide can say. Functions take the details the line reacts to. */
export const LINES = {
  greet: {
    clue: () => [
      "Welcome to the clue gallery. Read the field notes, then tell me what you think happened.",
      "Bienvenido a la galería de pistas. Lee las notas de campo y dime qué crees que pasó.",
    ],
    sentence: () => [
      "Bring me the pieces in an order a reader can follow. I will read your draft back to you.",
      "Tráeme las piezas en un orden que un lector pueda seguir. Te leeré tu borrador.",
    ],
    listening: () => [
      "Harbor radio here. Listen to the call, answer it, then radio the boat to its buoy.",
      "Aquí la radio del puerto. Escucha la llamada, respóndela y luego guía el barco por radio hasta su boya.",
    ],
    words: () => [
      "Feed the word parts into the hopper in order, and the machine will build the word.",
      "Mete las partes de la palabra en la tolva en orden y la máquina construirá la palabra.",
    ],
  },
  select: () => [
    "I'm listening. Check your idea against the details.",
    "Te escucho. Compara tu idea con los detalles.",
  ],
  miss: {
    clue: () => [
      "I don't see that in the notes. Read them again and try another answer.",
      "No veo eso en las notas. Léelas otra vez y prueba otra respuesta.",
    ],
    listening: () => [
      "That's not what the call said. Play it again and listen for the key words.",
      "Eso no es lo que dijo la llamada. Escúchala otra vez y busca las palabras clave.",
    ],
    words: () => [
      "Hmm, that meaning doesn't match the parts. Look at each part again.",
      "Mmm, ese significado no coincide con las partes. Mira cada parte otra vez.",
    ],
  },
  hint: () => [
    "Here's how I would start: find one detail, then ask what it tells you.",
    "Así empezaría yo: busca un detalle y pregúntate qué te dice.",
  ],
  correct: {
    clue: () => [
      "That fits the evidence. Now show me which sentence in the notes told you.",
      "Eso coincide con la evidencia. Ahora muéstrame qué oración de las notas te lo dijo.",
    ],
    listening: () => [
      "Copy that. Now radio the boat: send directions to the buoy.",
      "Entendido. Ahora habla por radio con el barco: envía direcciones hasta la boya.",
    ],
    words: () => [
      "Right! The parts explain the meaning.",
      "¡Correcto! Las partes explican el significado.",
    ],
  },
  pinned: (answer, sentence) => [`Pinned to the wall: I chose "${answer.replace(/\.$/, "")}" because the notes say, "${sentence}" Your explanation opens the next case.`, `Fijado en la pared: Elegí "${answer.replace(/\.$/, "")}" porque las notas dicen: "${sentence}" Tu explicación abre el siguiente caso.`],
  draft: (text, c) =>
    c.inPlace === c.total
      ? [
          `I read: "${text}" Every piece is where a reader expects it. Clear!`,
          `Leo: "${text}" Cada pieza está donde un lector la espera. ¡Claro!`,
        ]
      : [
          `I read: "${text}" ${c.inPlace} of ${c.total} pieces are where I expect them. Move one piece and I'll read it again.`,
          `Leo: "${text}" ${c.inPlace} de ${c.total} piezas están donde las espero. Mueve una pieza y lo leo otra vez.`,
        ],
  relay: (run, gap, arrived) =>
    arrived
      ? [
          "The boat reached the buoy. Clear directions, captain!",
          "El barco llegó a la boya. ¡Direcciones claras, capitán!",
        ]
      : run.blocked === "rock"
        ? [
            `The boat stopped before the rocks. It still needs to go ${gapText(gap)[0]}. Send a way around.`,
            `El barco se detuvo antes de las rocas. Todavía tiene que ir ${gapText(gap)[1]}. Envía un camino que las rodee.`,
          ]
        : run.blocked === "edge"
          ? [
              `The boat reached the edge of the harbor and stopped. It still needs to go ${gapText(gap)[0]}.`,
              `El barco llegó al borde del puerto y se detuvo. Todavía tiene que ir ${gapText(gap)[1]}.`,
            ]
          : [
              `The boat followed your message and stopped. It still needs to go ${gapText(gap)[0]}. What is your next message?`,
              `El barco siguió tu mensaje y se detuvo. Todavía tiene que ir ${gapText(gap)[1]}. ¿Cuál es tu siguiente mensaje?`,
            ],
  machine: (out) =>
    out.ok
      ? [
          `Click, whirr: "${out.word}". Now, what does it mean?`,
          `Clic, zum: "${out.word}". Ahora, ¿qué significa?`,
        ]
      : [
          `The machine printed "${out.word}". That is not a word I know. Which part goes first?`,
          `La máquina imprimió "${out.word}". No conozco esa palabra. ¿Qué parte va primero?`,
        ],
  notEvidence: (answer) => [`That sentence is in the notes, but does it show why you chose "${answer.replace(/\.$/, "")}"? Find the detail that points to your answer.`, `Esa oración está en las notas, pero ¿muestra por qué elegiste "${answer.replace(/\.$/, "")}"? Busca el detalle que apunta a tu respuesta.`],
  pointEvidence: () => ["Let me show you where I would look. Read the sentence I am pointing to, then pin it if it fits.", "Te muestro dónde miraría yo. Lee la oración que señalo y fíjala si encaja."],
  complete: () => [
    "This room is complete. Everything you did here stays on the walls for your next visit.",
    "Esta sala está completa. Todo lo que hiciste aquí queda en las paredes para tu próxima visita.",
  ],
  faded: () => [
    "You are doing this on your own now, so I put the model away. Bring it back any time.",
    "Ahora lo haces por tu cuenta, así que guardé el modelo. Puedes recuperarlo cuando quieras.",
  ],
  restored: () => [
    "Supports are back. Use them as long as they help.",
    "Los apoyos volvieron. Úsalos mientras te ayuden.",
  ],
};

export const lineFor = (event, exhibit, ...args) => {
  const entry = LINES[event];
  if (!entry) return null;
  return typeof entry === "function" ? entry(...args) : (entry[exhibit] || entry.clue)(...args);
};

export const guideHTML = (I, exhibit, state, line) =>
  characterHTML(I, { ...GUIDES[exhibit], state, line });

const MODELS = {
  clue: [
    "Find one detail in the notes. Ask: what does this detail tell me? Then say: I chose … because the notes say …",
    "Busca un detalle en las notas. Pregúntate: ¿qué me dice este detalle? Luego di: Elegí … porque las notas dicen …",
  ],
  sentence: [
    "Who or what comes first. Then what it does. Then where, when or why.",
    "Primero quién o qué. Luego qué hace. Después dónde, cuándo o por qué.",
  ],
  listening: [
    "Listen for the place and the action. Say them back: Go to …, then …",
    "Escucha el lugar y la acción. Repítelos: Ve a …, luego …",
  ],
  words: [
    "Read the first part, then the root, then the ending. Each part adds meaning.",
    "Lee la primera parte, luego la raíz y después la terminación. Cada parte añade significado.",
  ],
};

/** The support bar: what supports are showing, the worked model at full support, and a way to bring them back. */
export function supportHTML(I, exhibit, level) {
  const [en, es] = SUPPORT_LABELS[level];
  return html`<div class="lm-support" data-support-level="${level}">
    <p class="lm-support-level">
      <span aria-hidden="true">${"●".repeat(level + 1)}${"○".repeat(2 - level)}</span>
      ${I.T(`Supports: ${en}`, `Apoyos: ${es}`)}
    </p>
    ${level === 2 ? html`<p class="lm-model"><strong>${I.T("Model", "Modelo")}</strong> ${I.T(...MODELS[exhibit])}</p>` : ""}
    ${level < 2 ? html`<button type="button" class="lm-text-button" data-museum-supports>${I.T("Bring back my supports", "Recuperar mis apoyos")}</button>` : ""}
  </div>`;
}

/**
 * Clue gallery: the field notes as tappable words. A tap hears the word and marks it when it points to the answer; the
 * tray counts the clues found. Punctuation stays text, so the notes still read as a paragraph.
 */
export function notesHTML(I, task, marked = []) {
  const markedSet = new Set(marked);
  return html`<div
    class="lm-notes"
    data-clue-text
    role="group"
    aria-label="${I.S("Field notes. Tap a word to hear it. Tap a word that points to the answer to mark it.", "Notas de campo. Toca una palabra para escucharla. Toca una palabra que apunte a la respuesta para marcarla.")}"
  >
    ${textTokens(task.text).map((t) =>
      t.word
        ? html`<button
            type="button"
            class="lm-note-word ${markedSet.has(t.i) ? "is-marked" : ""}"
            data-clue-word="${t.i}"
            aria-pressed="${markedSet.has(t.i)}"
            lang="en"
            >${t.text}</button
          >`
        : `${t.text}`,
    )}
  </div>
  <p class="lm-clue-count" data-clue-count>
    ${I.T(`Clues marked: ${marked.length}`, `Pistas marcadas: ${marked.length}`)}
  </p>`;
}

/** Words in a transcript or message as tappable buttons, so one word can be heard on its own. */
export function tapWordsHTML(I, text, label) {
  return html`<span class="lm-notes lm-notes-inline" role="group" aria-label="${label}">
    ${textTokens(text).map((t) =>
      t.word
        ? html`<button type="button" class="lm-note-word" data-say-word="${t.text}" lang="en">${t.text}</button>`
        : `${t.text}`,
    )}
  </span>`;
}

/** Clue gallery: pin the sentence that is your evidence. */
export function evidenceHTML(I, task, pinned, level, pointAt = null) {
  const answer = task.options[task.answer].text;
  return html`<fieldset class="lm-evidence">
    <legend>
      ${I.T("Explain it to Ines: which sentence in the notes is your evidence?", "Explícaselo a Ines: ¿qué oración de las notas es tu evidencia?")}
    </legend>
    ${level > 0 ? html`<p class="lm-frame" lang="en">I chose <strong>${answer.replace(/\.$/, "")}</strong> because the notes say …</p>` : ""}
    <div class="lm-evidence-options">
      ${evidenceSentences(task.text).map((s, n) => html`<button type="button" class="lm-evidence-option" data-museum-evidence="${n}" aria-pressed="${pinned === n}" lang="en">${pointAt === n ? html`<span class="lm-point">${I.T("Ines points here", "Ines señala aquí")}</span> ` : ""}${s}</button>`)}
    </div>
  </fieldset>`;
}

/** Gallery wall: the pinned evidence and the student's own explanation stay between visits. */
export function wallHTML(I, tasks, explained, written = {}) {
  const pins = tasks.filter((t) => Number.isInteger(explained[t.id]) || written[t.id]);
  if (!pins.length) return "";
  return html`<section
    class="lm-wall"
    aria-label="${I.S("Your explanations on the gallery wall", "Tus explicaciones en la pared de la galería")}"
  >
    <h3>${I.T("Gallery wall", "Pared de la galería")}</h3>
    <ul>
      ${pins.map((t) => html`<li><strong lang="en">${t.title}</strong>${written[t.id] ? html`<span class="lm-wall-why">${written[t.id]}</span>` : ""}${Number.isInteger(explained[t.id]) ? html`<span class="lm-wall-evidence" lang="en">${evidenceSentences(t.text)[explained[t.id]] || ""}</span>` : ""}<button type="button" class="lm-revise" data-revise="${t.id}">${I.T("Revise", "Revisar")}</button></li>`)}
    </ul>
  </section>`;
}

const WRITE_COPY = {
  clue: {
    title: ["Explain your choice to Ines", "Expl\u00edcale tu elecci\u00f3n a Ines"],
    prompt: [
      "Write one sentence: what you chose, and why. Use the notes as your reason.",
      "Escribe una oraci\u00f3n: qu\u00e9 elegiste y por qu\u00e9. Usa las notas como raz\u00f3n.",
    ],
    // The evidence step already prints "I chose … because the notes say …", so this frame adds the reasoning.
    frame: [
      (t) => `The notes say, \u201c\u2026\u201d That tells me ${t.options[t.answer].text.replace(/\.$/, "")}.`,
      (t) => `Las notas dicen: \u201c\u2026\u201d Eso me dice ${t.options[t.answer].text.replace(/\.$/, "")}.`,
    ],
    action: ["Add it to the gallery wall", "A\u00f1adirlo a la pared de la galer\u00eda"],
    min: WRITE_MIN_WORDS,
  },
  sentence: {
    title: ["Tell Mae why this order works", "Dile a Mae por qu\u00e9 funciona este orden"],
    prompt: [
      "Which piece comes first, and why? Use one short sentence.",
      "\u00bfQu\u00e9 pieza va primero y por qu\u00e9? Usa una oraci\u00f3n corta.",
    ],
    frame: [
      (t) => `I put ${t.chunks[t.order[0]]} first because a sentence \u2026`,
      (t) => `Puse ${t.chunks[t.order[0]]} primero porque una oraci\u00f3n \u2026`,
    ],
    action: ["Add it to the workshop board", "A\u00f1adirlo al tablero del taller"],
    min: ORDER_MIN_WORDS,
  },
  listening: {
    title: ["Write the message you sent", "Escribe el mensaje que enviaste"],
    prompt: [
      "Write the directions you gave the captain, in order.",
      "Escribe las direcciones que le diste al capit\u00e1n, en orden.",
    ],
    frame: [() => 'I told the captain: \u201cSail \u2026, then \u2026\u201d', () => 'Le dije al capit\u00e1n: \u201cNavega \u2026, luego \u2026\u201d'],
    action: ["Add it to the radio log", "A\u00f1adirlo al registro de radio"],
    min: WRITE_MIN_WORDS,
  },
};

/**
 * The written step each room shares: the clue gallery's explanation, the workshop's reason for the order, and the
 * radio log. A saved sentence is what adds the discovery, so the student leaves with language they made.
 */
export function writeHTML(I, room, task, value, message, level) {
  const copy = WRITE_COPY[room];
  return html`<section class="lm-use lm-write" aria-labelledby="lmWriteTitle">
    <h3 id="lmWriteTitle">${I.T(...copy.title)}</h3>
    <p class="lm-small">${I.T(...copy.prompt)}</p>
    ${level > 0 ? html`<p class="lm-frame" lang="en">${copy.frame[0](task)}</p>` : ""}
    ${level > 0 ? html`<p class="lm-small" lang="es">${copy.frame[1](task)}</p>` : ""}
    <label class="lm-use-label" for="lmWriteInput">${I.T("My writing", "Mi texto")}</label>
    <textarea id="lmWriteInput" data-museum-write rows="3" maxlength="240" aria-describedby="lmWriteHelp">${value || ""}</textarea>
    <p id="lmWriteHelp" class="lm-small">
      ${I.T(`At least ${copy.min} words. You can write in English or Spanish.`, `Al menos ${copy.min} palabras. Puedes escribir en ingl\u00e9s o en espa\u00f1ol.`)}
    </p>
    <div class="lm-actions">
      <button type="button" class="btn btn-primary" data-museum-write-save>${I.T(...copy.action)}</button>
      <button type="button" class="lm-audio" data-museum-write-say>${I.T("Hear my writing", "Escucha mi texto")}</button>
    </div>
    <p class="lm-use-note" role="status" aria-live="polite" data-museum-write-feedback>${message ? I.T(message[0], message[1]) : ""}</p>
  </section>`;
}

/** Workshop board and radio log: the sentences the student wrote stay in the room between visits. */
export function boardHTML(I, tasks, written, titleEn, titleEs, labelEn, labelEs) {
  const made = tasks.filter((t) => written[t.id]);
  if (!made.length) return "";
  return html`<section class="lm-word-wall lm-board" aria-label="${I.S(titleEn, titleEs)}">
    <h3>${I.T(titleEn, titleEs)}</h3>
    <ul>
      ${made.map((t) => html`<li><strong>${I.T(labelEn, labelEs)}: <span lang="en">${t.word || t.prompt || t.title || ""}</span></strong><span>${written[t.id]}</span><button type="button" class="lm-revise" data-revise="${t.id}">${I.T("Revise", "Revisar")}</button></li>`)}
    </ul>
  </section>`;
}

/** Sentence workshop: every checked draft stays visible, so the student can see the message get clearer. */
export function draftsHTML(I, task, drafts) {
  if (!drafts.length) return "";
  return html`<ol class="lm-drafts" aria-label="${I.S("Your drafts", "Tus borradores")}">
    ${drafts.map((order, n) => {
      const c = clarity(order, task.order);
      return html`<li class="${c.inPlace === c.total ? "is-clear" : ""}">
        <span class="lm-draft-label">${I.T(`Draft ${n + 1}`, `Borrador ${n + 1}`)}</span
        ><span lang="en">${order.map((i) => task.chunks[i]).join(" ")}</span>
        <span
          class="lm-clarity"
          role="img"
          aria-label="${I.S(`${c.inPlace} of ${c.total} pieces in place`, `${c.inPlace} de ${c.total} piezas en su lugar`)}"
          >${task.order.map((_, i) => html`<i class="${i < c.inPlace ? "on" : ""}"></i>`)}</span
        >
      </li>`;
    })}
  </ol>`;
}

/** The route a student already sailed can be replayed: the boat re-sails and the radio says each direction. */
export const crossingHTML = (I, sent) =>
  sent?.length
    ? html`<div class="lm-actions">
        <button type="button" class="btn" data-relay-play>
          ${I.T("Play my crossing", "Reproducir mi travesía")}
        </button>
      </div>`
    : "";

/** Harbor radio relay: a message of directions, a chart the boat moves on, and a text log of where it went. */
export function relayHTML(I, tier, index, route, result, reduced) {
  const target = relayTarget(tier, index);
  const rocks = relayRocks(tier);
  const at = result ? result.end : RELAY_START;
  const phrases = RELAY_PHRASES[tier];
  const cells = [];
  for (let y = 0; y < RELAY_GRID.rows; y++)
    for (let x = 0; x < RELAY_GRID.cols; x++) {
      const kind =
        x === target[0] && y === target[1]
          ? "buoy"
          : rocks.some((r) => r[0] === x && r[1] === y)
            ? "rock"
            : x === RELAY_START[0] && y === RELAY_START[1]
              ? "dock"
              : "";
      const trail = result?.path.some((p) => p[0] === x && p[1] === y);
      cells.push(
        html`<span class="lm-cell ${kind ? `is-${kind}` : ""} ${trail ? "is-trail" : ""}"
          >${kind === "rock" ? raw('<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 16l4-8 4 3 3-6 4 11z" fill="#24323F"/></svg>') : kind === "buoy" ? raw('<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6" fill="#F2C15B" stroke="#17324D" stroke-width="2"/></svg>') : ""}</span
        >`,
      );
    }
  const boat = `left:calc(${at[0]} * 100% / ${RELAY_GRID.cols});top:calc(${at[1]} * 100% / ${RELAY_GRID.rows})`;
  return html`<section class="lm-relay" aria-labelledby="lmRelayTitle">
    <h3 id="lmRelayTitle">
      ${I.T("Radio the boat to the buoy", "Guía el barco por radio hasta la boya")}
    </h3>
    <p class="lm-small">
      ${I.T("Build a message one direction at a time, then send it. The boat does exactly what your message says.", "Arma un mensaje una dirección a la vez y envíalo. El barco hace exactamente lo que dice tu mensaje.")}
    </p>
    <div
      class="lm-chart ${reduced ? "is-still" : ""}"
      role="img"
      aria-label="${I.S(`Harbor chart. The boat is ${describeSpot(at)}. The buoy is ${describeSpot(target)}.${rocks.length ? " Rocks block some squares." : ""}`, `Mapa del puerto. El barco está ${describeSpot(at, true)}. La boya está ${describeSpot(target, true)}.${rocks.length ? " Hay rocas en algunas casillas." : ""}`)}"
    >
      ${cells}<span class="lm-boat" style="${boat}"
        >${raw('<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 24h28l-5 8H11z" fill="#17324D"/><path d="M19 6v17h-11z" fill="#F7F4EC" stroke="#17324D" stroke-width="2"/><path d="M21 9v14h9z" fill="#1FA6A2"/></svg>')}</span
      >
    </div>
    <div
      class="lm-radio-keys"
      role="group"
      aria-label="${I.S("Add a direction to your message", "Añade una dirección a tu mensaje")}"
    >
      ${RELAY_DIRECTIONS.map((d) => html`<button type="button" class="lm-radio-key" data-relay-add="${d}" lang="en"><span aria-hidden="true">${{ north: "↑", south: "↓", east: "→", west: "←" }[d]}</span>${phrases[d][0]}</button>`)}
    </div>
    <div class="lm-message" aria-live="off">
      <span class="lm-message-label">${I.T("Your message", "Tu mensaje")}</span>
      <p lang="en" data-relay-message>
        ${route.length ? route.map((d) => phrases[d][0]).join(" ") : I.T("(empty: add a direction)", "(vacío: añade una dirección)")}
      </p>
    </div>
    <div class="lm-actions">
      <button
        type="button"
        class="btn btn-primary"
        data-relay-send
        ${route.length ? "" : raw("disabled")}
      >
        ${I.T("Send the message", "Enviar el mensaje")}</button
      ><button type="button" class="btn" data-relay-undo ${route.length ? "" : raw("disabled")}>
        ${I.T("Remove the last direction", "Quitar la última dirección")}
      </button>
    </div>
  </section>`;
}

const COLS = ["far west", "west", "middle", "east", "far east"];
const COLS_ES = [
  "en el extremo oeste",
  "al oeste",
  "en el centro",
  "al este",
  "en el extremo este",
];
const ROWS = ["north edge", "north", "south", "south edge"];
const ROWS_ES = ["borde norte", "norte", "sur", "borde sur"];
function describeSpot([x, y], es = false) {
  return es
    ? `${COLS_ES[x]}, ${ROWS_ES[y]} (columna ${x + 1}, fila ${y + 1})`
    : `${COLS[x]}, ${ROWS[y]} (column ${x + 1}, row ${y + 1})`;
}

/**
 * The machine's slots as text: the fallback under the Rive word-part stage, and its accessible name. It shows which
 * parts are in the machine, never whether the meaning question is right.
 */
export function slotsHTML(I, task, fed) {
  const parts = wordParts(task);
  const out = fed.length === parts.length ? machineOutput(task, fed) : null;
  const read = out
    ? out.ok
      ? I.T(`The machine made the word ${out.word}.`, `La máquina formó la palabra ${out.word}.`)
      : I.T("The machine made something that is not a word. Which part goes first?", "La máquina formó algo que no es una palabra. ¿Qué parte va primero?")
    : I.T("Feed a part into the hopper and the first slot fills.", "Mete una parte en la tolva y se llena la primera casilla.");
  return html`<div
    class="lm-wp-fallback"
    data-wp-fallback
    role="group"
    aria-label="${I.S(`Word slots: ${fed.length} of ${parts.length} filled. ${read}`, `Casillas de la palabra: ${fed.length} de ${parts.length} llenas. ${read}`)}"
  >
    ${parts.map((_, n) => html`<span class="lm-wp-slot ${fed[n] === undefined ? "" : "is-filled"}" data-wp-slot="${n + 1}"><span class="lm-wp-dots" aria-hidden="true">${"●".repeat(n + 1)}</span><span lang="en">${fed[n] === undefined ? "" : parts[fed[n]]}</span></span>`)}
    <p class="lm-wp-read" data-wp-read>${read}</p>
  </div>`;
}

/** Word machine: parts wait in the hopper; the student feeds them in, and the machine prints what it gets. */
export function machineHTML(I, task, fed) {
  const parts = wordParts(task);
  const out = fed.length === parts.length ? machineOutput(task, fed) : null;
  return html`<div class="lm-machine ${out ? (out.ok ? "is-built" : "is-jammed") : ""}">
    <p class="lm-small">
      ${I.T("Feed the parts into the hopper in the order that makes a word.", "Mete las partes en la tolva en el orden que forma una palabra.")}
    </p>
    <div class="lm-wp-stage" data-wp-stage>${slotsHTML(I, task, fed)}</div>
    <div
      class="lm-hopper"
      role="group"
      aria-label="${I.S("Word parts in the hopper", "Partes de la palabra en la tolva")}"
    >
      ${hopperOrder(task).map((n) => html`<button type="button" class="lm-part" data-machine-part="${n}" ${fed.includes(n) ? raw("disabled") : ""} lang="en">${parts[n]}</button>`)}
    </div>
    <div class="lm-belt" aria-label="${I.S("Parts fed in", "Partes introducidas")}">
      <span class="lm-belt-label">${I.T("In the machine", "En la máquina")}</span
      >${fed.length ? fed.map((n) => html`<span class="lm-fed" lang="en">${parts[n]}</span>`) : html`<span class="lm-small">${I.T("(empty)", "(vacía)")}</span>`}
    </div>
    ${out ? html`<p class="lm-output ${out.ok ? "is-ok" : ""}"><span>${I.T("Output", "Resultado")}</span> <strong lang="en">${out.word}</strong></p>` : ""}
    ${out?.ok && task.word === "reusable" ? html`<p class="lm-small">${I.T("Drop the final e in use before adding -able: reusable.", "Quita la e final de use antes de añadir -able: reusable.")}</p>` : ""}
    <div class="lm-actions">
      <button type="button" class="btn" data-machine-reset ${fed.length ? "" : raw("disabled")}>
        ${I.T("Empty the machine", "Vaciar la máquina")}</button
      ><button type="button" class="lm-audio" data-museum-say="${task.word}">
        ${I.T("Hear the word", "Escucha la palabra")}
      </button>
    </div>
  </div>`;
}

/**
 * Word workshop: use the word the machine built in a sentence. The sentence, not the meaning question, is what adds
 * the word to the wall, so the student leaves with language they made.
 */
export function useHTML(I, task, sentence, level, message) {
  const [en, es] = useFrame(task);
  return html`<section class="lm-use" aria-labelledby="lmUseTitle">
    <h3 id="lmUseTitle">${I.T("Use the word in a sentence", "Usa la palabra en una oración")}</h3>
    <p class="lm-small">
      ${I.T("Your sentence joins the word wall. Use the word and say a complete idea.", "Tu oración se une a la pared de palabras. Usa la palabra y expresa una idea completa.")}
    </p>
    ${level > 0 ? html`<p class="lm-frame" lang="en">${en}</p>` : ""}
    ${level > 0 ? html`<p class="lm-small" lang="es">${es}</p>` : ""}
    <label class="lm-use-label" for="lmUseInput">${I.T("My sentence", "Mi oración")}</label>
    <textarea id="lmUseInput" data-museum-use rows="3" maxlength="220" aria-describedby="lmUseHelp">${sentence || ""}</textarea>
    <p id="lmUseHelp" class="lm-small">${I.T(`At least ${SENTENCE_MIN_WORDS} words. You can write about home, class, or a game.`, `Al menos ${SENTENCE_MIN_WORDS} palabras. Puedes escribir sobre tu casa, tu clase o un juego.`)}</p>
    <div class="lm-actions">
      <button type="button" class="btn btn-primary" data-museum-use-save>${I.T("Add it to the word wall", "Añadirla a la pared de palabras")}</button>
      <button type="button" class="lm-audio" data-museum-say-self>${I.T("Hear my sentence", "Escucha mi oración")}</button>
    </div>
    <p class="lm-use-note" role="status" aria-live="polite" data-museum-use-feedback>${message ? I.T(message[0], message[1]) : ""}</p>
  </section>`;
}

/** Word wall: the words the student built and the sentences they wrote with them stay in the room between visits. */
export function wordWallHTML(I, tasks, used) {
  const built = tasks.filter((t) => used[t.id]);
  if (!built.length) return "";
  return html`<section class="lm-word-wall" aria-label="${I.S("Your word wall", "Tu pared de palabras")}">
    <h3>${I.T("Word wall", "Pared de palabras")}</h3>
    <ul>
      ${built.map((t) => html`<li><strong lang="en">${t.word}</strong><span>${used[t.id]}</span><button type="button" class="lm-revise" data-revise="${t.id}">${I.T("Revise", "Revisar")}</button></li>`)}
    </ul>
  </section>`;
}

export const relayRun = (tier, route, start = RELAY_START) => runRoute(route, { start, rocks: relayRocks(tier) });

/** Lobby harbor map: each building's windows light up for the discoveries saved in that room. */
export function harborMapHTML(I, exhibits, state, content, hrefFor) {
  const spots = { clue: [8, 34], sentence: [32, 52], listening: [58, 18], words: [80, 48] };
  return html`<section class="lm-harbor-map" aria-labelledby="lmMapTitle">
    <h2 id="lmMapTitle">
      ${I.T("The museum harbor remembers your visit", "El puerto del museo recuerda tu visita")}
    </h2>
    <p>
      ${I.T("Each window lights up for a discovery you saved. Choose a building to go inside.", "Cada ventana se ilumina por un descubrimiento guardado. Elige un edificio para entrar.")}
    </p>
    <div class="lm-map">
      ${raw('<svg class="lm-map-art" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="60" fill="#17324D"/><path d="M0 44q25-6 50 0t50 0V60H0z" fill="#1FA6A2" opacity=".55"/><path d="M0 50q25-5 50 0t50 0V60H0z" fill="#1FA6A2"/><circle cx="88" cy="10" r="4" fill="#F2C15B" opacity=".9"/></svg>')}
      ${exhibits.map((ex) => {
        const done = state[ex.id].completed.length;
        const total = content[ex.id].length;
        return html`<a
          class="lm-building lm-building-${ex.id}"
          style="left:${spots[ex.id][0]}%;top:${spots[ex.id][1]}%"
          href="${hrefFor(ex.id)}"
          ><span class="lm-windows" aria-hidden="true"
            >${Array.from({ length: total }, (_, i) => html`<i class="${i < done ? "lit" : ""}"></i>`)}</span
          ><span class="lm-building-name">${I.T(ex.title, ex.esTitle)}</span
          ><span class="visually-hidden"
            >${I.T(`, ${done} of ${total} windows lit`, `, ${done} de ${total} ventanas encendidas`)}</span
          ></a
        >`;
      })}
    </div>
  </section>`;
}
