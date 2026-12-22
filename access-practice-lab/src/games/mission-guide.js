// Shared visual route and optional language coaching for the game players.
import { html, icon } from "../util.js";

const GUIDE = {
  Listening: ["Listen for the action, then the detail that changes it.", "Escucha la acción y luego el detalle que la cambia.", "Say the direction back in your own words.", "Repite la instrucción con tus propias palabras."],
  Reading: ["Find the words that support your idea.", "Busca las palabras que apoyan tu idea.", "What detail would you point to if someone asked why?", "¿Qué detalle señalarías si alguien preguntara por qué?"],
  Speaking: ["Plan your idea before you say it.", "Prepara tu idea antes de decirla.", "Say it once, then add a detail or reason.", "Dilo una vez y luego añade un detalle o una razón."],
  Writing: ["Check how your ideas connect.", "Revisa cómo se conectan tus ideas.", "Read your sentence aloud. What could you make clearer?", "Lee tu oración en voz alta. ¿Qué podrías aclarar?"],
  Integrated: ["Notice the clue, then decide how to use it.", "Observa la pista y decide cómo usarla.", "Explain your choice with a detail from the task.", "Explica tu elección con un detalle de la tarea."],
};

// These prompts point to a strategy, never to the answer in the current round.
const FOCUS = {
  "grammar-jungle": ["Read the whole sentence before tagging a word.", "Lee toda la oración antes de señalar una palabra."],
  "vocab-quest": ["Try the word in the sentence. Does its meaning still fit?", "Prueba la palabra en la oración. ¿Sigue encajando su significado?"],
  "story-detective": ["Separate what the text says from what it suggests.", "Separa lo que dice el texto de lo que sugiere."],
  "sentence-strategy": ["Check whether the ideas agree, contrast or give a reason.", "Revisa si las ideas coinciden, se oponen o dan una razón."],
  "sound-word-studio": ["Say the word slowly and listen for its beats.", "Di la palabra despacio y escucha sus golpes de voz."],
  "read-along-theater": ["Pause at punctuation and picture what happens next.", "Haz una pausa en la puntuación e imagina qué pasa después."],
  "fluency-echo": ["Group words that belong together as you read aloud.", "Agrupa las palabras que van juntas al leer en voz alta."],
  "story-world": ["Look for time words and what caused each event.", "Busca palabras de tiempo y qué causó cada hecho."],
  "word-bingo": ["Listen to the whole clue before marking a word.", "Escucha toda la pista antes de marcar una palabra."],
  "sentence-factory": ["Read the blocks as a sentence. Check its ending.", "Lee los bloques como una oración. Revisa el final."],
  "spelling-expedition": ["Say each word part and think about its meaning.", "Di cada parte de la palabra y piensa en su significado."],
  "word-search-adventure": ["Use the clue to predict the word before searching.", "Usa la pista para anticipar la palabra antes de buscarla."],
  "story-creator": ["Connect what the character does to what happens next.", "Conecta lo que hace el personaje con lo que pasa después."],
  "language-arcade": ["Read the gate and check which detail matters.", "Lee la puerta y revisa qué detalle importa."],
  "escape-room": ["Use the clues together before opening the lock.", "Combina las pistas antes de abrir el candado."],
  "word-jeopardy": ["Listen to the clue and explain how the word fits.", "Escucha la pista y explica cómo encaja la palabra."],
  "match-mania": ["Compare meanings before pairing the cards.", "Compara los significados antes de unir las tarjetas."],
  "mystery-word": ["Check each letter clue before your next guess.", "Revisa cada pista de letras antes de tu próximo intento."],
  "connector-climb": ["Name the relationship between the ideas first.", "Nombra primero la relación entre las ideas."],
  "direction-dash": ["Listen for the object and where it should go.", "Escucha qué objeto es y adónde debe ir."],
  "evidence-hunt": ["Choose evidence that directly supports the claim.", "Elige evidencia que apoye directamente la afirmación."],
  "language-expeditions": ["Use the clue from this stop to explain your move.", "Usa la pista de esta parada para explicar tu decisión."],
  "conversation-crossroads": ["Listen to the speaker's goal before replying.", "Escucha la intención de quien habla antes de responder."],
  "lantern-harbor": ["Say the message in clear steps for your listener.", "Di el mensaje en pasos claros para quien escucha."],
  "tidepool-twins": ["Compare the two texts for a shared detail and a difference.", "Compara los dos textos para encontrar un detalle común y una diferencia."],
  "moonlight-bakery": ["Take turns and make your request clear.", "Toma tu turno y haz tu petición con claridad."],
};

// A short rehearsal of the process, separate from the scored game task.
const MOVES = {
  Listening: {
    right: ["Catch the action and repeat the key detail.", "Identifica la acción y repite el detalle clave."],
    miss: [["Guess after hearing one word.", "Adivina al oír una palabra."], ["Skip the direction after the first pause.", "Salta la instrucción después de la primera pausa."]],
    reason: ["The action and its detail tell you what to do.", "La acción y su detalle te dicen qué hacer."],
  },
  Reading: {
    right: ["Point to a detail that supports the idea.", "Señala un detalle que apoye la idea."],
    miss: [["Choose the longest sentence.", "Elige la oración más larga."], ["Use only the title to decide.", "Decide usando solo el título."]],
    reason: ["A relevant detail helps you explain your reading.", "Un detalle pertinente te ayuda a explicar lo que lees."],
  },
  Speaking: {
    right: ["State the idea and give a reason.", "Di la idea y da una razón."],
    miss: [["Repeat the question without a reason.", "Repite la pregunta sin dar una razón."], ["Start with an unrelated detail.", "Empieza con un detalle que no se relaciona."]],
    reason: ["A reason helps your listener follow your idea.", "Una razón ayuda a quien escucha a seguir tu idea."],
  },
  Writing: {
    right: ["Read the ideas together and check their connection.", "Lee las ideas juntas y revisa su relación."],
    miss: [["Add a longer word without rereading.", "Añade una palabra más larga sin releer."], ["Check only the first letter.", "Revisa solo la primera letra."]],
    reason: ["Checking the connection makes your meaning clearer.", "Revisar la relación aclara tu significado."],
  },
  Integrated: {
    right: ["Use a clue and explain how it fits.", "Usa una pista y explica cómo encaja."],
    miss: [["Pick a clue without reading it.", "Elige una pista sin leerla."], ["Skip the reason for your choice.", "Omite la razón de tu elección."]],
    reason: ["Connecting a clue to your idea makes your reasoning clear.", "Conectar una pista con tu idea aclara tu razonamiento."],
  },
};

export function coachMoves(skill, game = "") {
  const m = MOVES[skill] || MOVES.Integrated;
  const offset = [...game].reduce((n, ch) => n + ch.charCodeAt(0), 0) % 3;
  const choices = [m.right, ...m.miss];
  return { choices: [...choices.slice(offset), ...choices.slice(0, offset)], correct: (3 - offset) % 3, reason: m.reason };
}

export function guideHTML(I, { skill = "Integrated", game = "", open = false, choice = null, attr = "data-g-strategy" } = {}) {
  const g = GUIDE[skill] || GUIDE.Integrated;
  const f = FOCUS[game] || [g[0], g[1]];
  const moves = coachMoves(skill, game);
  return html`<div class="mission-guide">
    <button type="button" class="mission-guide-toggle" ${attr === "data-lg-strategy" ? html`data-lg-strategy` : html`data-g-strategy`} aria-expanded="${open}">
      ${icon("help")} ${I.T("Language coach", "Guía de lenguaje")}
    </button>
    ${open ? html`<div class="mission-guide-body">
      <p>${I.T(...f)}</p><p>${I.T(g[2], g[3])}</p>
      <fieldset class="mission-moves"><legend>${I.T("Practice: which move helps?", "Práctica: ¿qué paso ayuda?")}</legend>
        ${moves.choices.map((c, i) => html`<button type="button" data-coach-choice="${i}" aria-pressed="${choice === i}">${I.T(...c)}</button>`)}
      </fieldset>
      ${Number.isInteger(choice) ? html`<p class="mission-move-feedback" role="status">${choice === moves.correct ? I.T(...moves.reason) : I.T("Try another move. Think about what helps you explain your work.", "Prueba otro paso. Piensa qué te ayuda a explicar tu trabajo.")}</p>` : ""}
    </div>` : ""}
  </div>`;
}

const COLORS = {
  jungle: ["#105b46", "#b8e5bc"], quest: ["#185c81", "#b6e4f3"],
  detective: ["#334f70", "#cbdcf0"], strategy: ["#854321", "#f6d4a9"],
  studio: ["#225a70", "#bce8eb"], theater: ["#77502e", "#f1dbb5"],
  echo: ["#265d80", "#c9e6f5"], world: ["#226444", "#c3e6bb"],
  bingo: ["#7a451f", "#f4d69b"], factory: ["#285d72", "#c4e3ee"],
  expedition: ["#385677", "#c6ddef"], search: ["#225d59", "#bde6da"],
  theater2: ["#77502e", "#f1dbb5"],
};
const PATHS = {
  Listening: "M6 13v-2a6 6 0 0 1 12 0v2M6 12h2v6H6a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2Zm12 0h-2v6h2a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2Z",
  Reading: "M3 5h6l3 2 3-2h6v13h-6l-3 2-3-2H3zM12 7v13",
  Speaking: "M4 5h16v11H9l-5 4zM8 9h8M8 12h5",
  Writing: "M4 20l2-6L16 4l4 4-10 10zM14 6l4 4",
  Integrated: "M12 3l3 6 6 3-6 3-3 6-3-6-6-3 6-3z",
};

/** A route uses at most eight checkpoints; the label always reports the exact count. */
export function missionMapHTML(I, { done, total }, g) {
  const n = Math.min(8, Math.max(1, total || 1));
  const [ink, wash] = COLORS[g.art] || COLORS.quest;
  const points = Array.from({ length: n }, (_, i) => ({
    x: n === 1 ? 300 : 30 + i * 540 / (n - 1),
    y: i % 2 ? 30 : 23,
    complete: (i + 1) * total / n <= done,
  }));
  const current = points.findIndex((p) => !p.complete);
  const path = points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
  return html`<div class="mission-map gs-journey-track" style="--map-ink:${ink};--map-wash:${wash}" role="progressbar" aria-label="${I.S("Mission checkpoints", "Puestos de la misión")}" aria-valuemin="0" aria-valuemax="${Math.max(total, 1)}" aria-valuenow="${done}">
    <span class="mission-map-label">${icon("worlds")} ${I.T("Mission route", "Ruta de misión")}</span>
    <svg viewBox="0 0 600 54" aria-hidden="true" focusable="false">
      <path d="M0 44 Q80 27 150 43 T300 42 T450 40 T600 42 V54 H0Z" fill="var(--map-wash)" opacity=".7"/>
      <path d="${path}" fill="none" stroke="var(--map-ink)" stroke-width="2" stroke-dasharray="5 5" opacity=".65"/>
      ${points.map((p, i) => html`<g transform="translate(${p.x} ${p.y})">
        ${i === current && done > 0 && total > n ? html`<circle r="16" fill="none" stroke="#176447" stroke-width="2.5" pathLength="100" stroke-dasharray="${Math.max(0, Math.min(100, (done * n / total - i) * 100))} 100" transform="rotate(-90)"/>` : ""}
        <circle r="13" fill="${p.complete ? "#176447" : i === current ? ink : wash}" stroke="${ink}" stroke-width="2"/>
        ${p.complete ? html`<path d="M-6 0l4 4 8-9" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`
          : i === current ? html`<path d="${PATHS[g.skill] || PATHS.Integrated}" transform="translate(-9 -9) scale(.75)" fill="none" stroke="white" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`
          : html`<circle r="3" fill="var(--map-ink)"/>`}
      </g>`)}
    </svg>
    <span class="mission-map-count">${I.T(`${done} / ${total} complete`, `${done} / ${total} completos`)}</span>
  </div>`;
}
