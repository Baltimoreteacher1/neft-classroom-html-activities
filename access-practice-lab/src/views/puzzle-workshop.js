// Accessible game boards. Answer checking and progress remain in the puzzle engine.
import { BASE, html, icon } from "../util.js";
import { buildSentence, forBand, gridSolutions, puzzleSummary } from "../puzzles.js";

const names = {
  order: ["Sentence Builder", "Constructor de oraciones"],
  grid: ["Clue Detective", "Detective de pistas"],
  odd: ["Odd One Out", "La palabra distinta"],
};
const worlds = {
  order: ["The word workshop", "El taller de palabras"],
  grid: ["The case room", "La sala de casos"],
  odd: ["The word observatory", "El observatorio de palabras"],
};
const skills = {
  order: ["Build it. Read it. Make it yours.", "Construye. Lee. Crea tu propia versión."],
  grid: ["Read the clues. Connect the evidence.", "Lee las pistas. Conecta la evidencia."],
  odd: ["Spot the pattern. Defend your choice.", "Encuentra el patrón. Explica tu elección."],
};
export const gameName = (I, type) => I.T(...names[type]);
export const workshopCSS = () => html`<link rel="stylesheet" href="${BASE}/puzzle-workshop.css" />`;
const url = (p, band) => `${BASE}/puzzles/${p.id}?grades=${band}`;
const rank = (I, n) => I.T(...[
  ["Warm up", "Para empezar"], ["Think it through", "Piensa con atención"], ["Stretch your thinking", "Un reto más"],
][Math.max(0, Math.min(2, n - 1))]);

// Small state diagrams: their shapes correspond to the mechanics students will use.
export function emblem(type) {
  if (type === "order") return html`<svg viewBox="0 0 240 130" aria-hidden="true" class="pz-emblem"><path d="M22 96H216" class="pz-art-line"/><g class="pz-art-block"><rect x="22" y="48" width="53" height="38" rx="8"/><rect x="85" y="35" width="65" height="51" rx="8"/><rect x="160" y="21" width="56" height="65" rx="8"/></g><path d="m38 66 7 7 14-16m45 0h27m-27 13h18m42-23 8 8 17-19" class="pz-art-line"/></svg>`;
  if (type === "grid") return html`<svg viewBox="0 0 240 130" aria-hidden="true" class="pz-emblem"><path d="M50 36 118 75 194 34M50 96 118 75 194 104" class="pz-art-line"/><g class="pz-art-block"><rect x="26" y="19" width="48" height="34" rx="7"/><rect x="26" y="79" width="48" height="34" rx="7"/><rect x="169" y="17" width="48" height="34" rx="7"/><rect x="169" y="87" width="48" height="34" rx="7"/><circle cx="118" cy="75" r="24"/></g><path d="m108 74 8 8 15-17" class="pz-art-line"/></svg>`;
  return html`<svg viewBox="0 0 240 130" aria-hidden="true" class="pz-emblem"><g class="pz-art-block"><circle cx="51" cy="44" r="22"/><circle cx="111" cy="44" r="22"/><circle cx="81" cy="96" r="22"/><path d="m182 27 30 51-30 29-30-29Z"/></g><path d="M163 78h38M182 50v46" class="pz-art-line"/></svg>`;
}

export function lobby(I, puzzles, state, band) {
  const mine = forBand(puzzles, band);
  const summary = puzzleSummary(state, mine);
  const resumable = mine.find((p) => state.open[p.id]);
  return html`<div class="pz-world pz-lobby">
    <header class="pz-lobby-hero"><div><p class="pz-eyebrow">${I.T("Play with language", "Juega con el lenguaje")}</p>
      <h1 tabindex="-1">${I.T("Puzzle Den", "Rincón de rompecabezas")}</h1>
      <p class="lead">${I.T("Three ways to think. Pick a game and follow your curiosity.", "Tres formas de pensar. Elige un juego y sigue tu curiosidad.")}</p>
      <p class="pz-quiet">${I.T("No timer. Room to experiment. Your progress saves here.", "Sin reloj. Puedes experimentar. Tu progreso se guarda aquí.")}</p>
    </div><div class="pz-passport"><span class="pz-passport-count">${summary.solved}<small> / ${summary.total}</small></span><span>${I.T("challenges solved", "retos resueltos")}</span><progress value="${summary.solved}" max="${summary.total}" aria-label="${I.S("Challenges solved", "Retos resueltos")}"></progress></div></header>
    ${resumable ? html`<a class="pz-resume" href="${url(resumable, band)}">${icon("arrow-right")} ${I.T("Continue where you left off", "Continúa donde te quedaste")} <strong>${resumable.title}</strong></a>` : ""}
    <div class="pz-rooms">${["order", "grid", "odd"].map((type, index) => {
      const rows = mine.filter((p) => p.type === type).sort((a, b) => a.rank - b.rank);
      const complete = rows.filter((p) => state.solved[p.id]).length;
      const next = rows.find((p) => state.open[p.id]) || rows.find((p) => !state.solved[p.id]) || rows[0];
      return html`<section class="pz-room pz-${type}" aria-labelledby="pz-${type}">
        <div class="pz-room-art"><span class="pz-room-number">0${index + 1}</span>${emblem(type)}</div>
        <div class="pz-room-copy"><p class="pz-eyebrow">${I.T(...worlds[type])}</p><h2 id="pz-${type}">${gameName(I, type)}</h2><p>${I.T(...skills[type])}</p>
        <p class="pz-quiet">${I.T(`${complete} of ${rows.length} solved`, `${complete} de ${rows.length} resueltos`)}</p>
        ${next ? html`<a class="btn btn-primary pz-enter" href="${url(next, band)}">${complete === rows.length ? I.T("Play again", "Jugar otra vez") : state.open[next.id] ? I.T("Continue playing", "Continuar jugando") : I.T("Let's play", "Vamos a jugar")} ${icon("arrow-right")}</a>` : ""}
        <details class="pz-challenge-list"><summary>${I.T("Choose a challenge", "Elegir un reto")}</summary><ul class="gm-cards">${rows.map((p) => html`<li><a class="gm-card ${state.solved[p.id] ? "is-solved" : ""}" href="${url(p, band)}"><span class="gm-card-title">${p.title}</span><span class="gm-card-meta">${rank(I, p.rank)} · ${state.solved[p.id] ? I.T("Solved", "Resuelto") : state.open[p.id] ? I.T("In progress", "En progreso") : I.T("Ready to play", "Listo para jugar")}</span></a></li>`)}</ul></details>
        </div></section>`;
    })}</div>
    <p class="pz-quiet">${I.T("Practice is saved on this browser. Stars record the hints and attempts you used; they do not measure your language ability.", "La práctica se guarda en este navegador. Las estrellas registran las pistas y los intentos que usaste; no miden tu capacidad con el idioma.")}</p>
  </div>`;
}

export function steps(I, p, a, solved) {
  const middle = p.type === "order" ? ["Build", "Construye"] : p.type === "grid" ? ["Connect", "Conecta"] : ["Choose", "Elige"];
  return html`<ol class="pz-steps" aria-label="${I.S("How to play", "Cómo jugar")}">${[["Explore", "Explora"], middle, ["Discover", "Descubre"]].map((label, i) => html`<li class="${solved || i === 0 ? "is-done" : ""} ${!solved && i === 1 ? "is-current" : ""}"><span aria-hidden="true">${solved || i === 0 ? "✓" : i + 1}</span>${I.T(...label)}</li>`)}</ol>`;
}

export function sentenceBoard(I, p, a, locked) {
  const placed = a.placed.map((i) => p.tiles[i]);
  return html`<div class="pz-board-head"><h2>${I.T("Your sentence", "Tu oración")}</h2><span class="pz-counter">${a.placed.length} / ${p.tiles.length} ${I.T("words", "palabras")}</span></div>
    <p class="gm-sentence pz-sentence" aria-live="polite">${placed.length ? buildSentence(placed, a.placed.length === p.tiles.length ? p.end : "") : I.T("A sentence starts with your first word.", "Una oración empieza con tu primera palabra.")}</p>
    <div class="gm-tiles pz-built" role="group" aria-label="${I.S("Sentence words. Select a word to return it to the bank.", "Palabras de la oración. Elige una para devolverla al banco.")}">${a.placed.map((tile, pos) => html`<button type="button" class="gm-tile is-placed" data-pz-remove="${pos}" aria-label="${I.S(`Remove word ${pos + 1}: ${p.tiles[tile]}`, `Quitar palabra ${pos + 1}: ${p.tiles[tile]}`)}" ${locked ? "disabled" : ""}><small aria-hidden="true">${pos + 1}</small>${p.tiles[tile]}<span aria-hidden="true" class="pz-tile-x">×</span></button>`)}${Array.from({ length: p.tiles.length - a.placed.length }, (_, i) => html`<span class="pz-empty-slot" aria-hidden="true">${a.placed.length + i + 1}</span>`)}</div>
    ${!locked ? html`<div class="pz-bank-head"><h3>${I.T("Word bank", "Banco de palabras")}</h3><span class="pz-quiet">${I.T("Tap in order. Tap a placed word to take it back.", "Toca en orden. Toca una palabra colocada para quitarla.")}</span></div>
    <div class="gm-tiles pz-bank" role="group" aria-label="${I.S("Word tiles", "Fichas de palabras")}">${p.tiles.map((tile, i) => html`<button type="button" class="gm-tile" data-pz-tile="${i}" ${a.placed.includes(i) ? "disabled" : ""}>${tile}</button>`)}</div>
    <details class="pz-toolbox" ${a.insert !== null && a.insert !== undefined ? "open" : ""}><summary>${I.T("Revise the word order", "Revisar el orden de las palabras")}</summary><p>${I.T("Choose where the next word goes. Then tap a word in the bank.", "Elige dónde va la próxima palabra. Luego toca una palabra del banco.")}</p><div class="pz-insert-options" role="group" aria-label="${I.S("Insert next word", "Insertar la próxima palabra")}">${Array.from({ length: a.placed.length + 1 }, (_, i) => html`<button class="btn" type="button" data-pz-insert="${i}" aria-pressed="${a.insert === i}">${i === a.placed.length ? I.T("At the end", "Al final") : I.T(`Before word ${i + 1}`, `Antes de la palabra ${i + 1}`)}</button>`)}</div></details>
    <div class="gm-actions pz-primary-actions"><button class="btn btn-primary" type="button" data-pz-check ${a.placed.length === p.tiles.length ? "" : "disabled"}>${I.T("Check my sentence", "Revisar mi oración")}</button><button class="btn" type="button" data-pz-undo ${a.placed.length ? "" : "disabled"}>${I.T("Undo", "Deshacer")}</button><button class="btn" type="button" data-pz-clear ${a.placed.length ? "" : "disabled"}>${I.T("Start over", "Empezar de nuevo")}</button>${typeof window !== "undefined" && "speechSynthesis" in window ? html`<button class="btn" type="button" data-pz-listen ${a.placed.length ? "" : "disabled"}>${icon("listening")} ${I.T("Hear it", "Escuchar")}</button>` : ""}</div>` : ""}`;
}

export function detectiveBoard(I, p, a, locked) {
  const excluded = a.exclusions || [];
  const notes = a.clueNotes || [];
  return html`<div class="pz-detective-layout"><section class="pz-case-clues" aria-labelledby="pzEvidence"><div class="pz-board-head"><h2 id="pzEvidence">${I.T("Case notes", "Notas del caso")}</h2><span class="pz-counter">${p.clues.length} ${I.T("clues", "pistas")}</span></div><p class="pz-quiet">${I.T("Mark a clue when you have used it.", "Marca una pista cuando la hayas usado.")}</p><ol class="gm-clues pz-clues">${p.clues.map((c, i) => html`<li id="pz-clue-${i + 1}" class="${notes.includes(i) ? "is-reviewed" : ""}"><label><input type="checkbox" data-pz-clue="${i}" ${notes.includes(i) ? "checked" : ""} ${locked ? "disabled" : ""}/><span><small>${I.T(`Clue ${i + 1}`, `Pista ${i + 1}`)}</small>${c.text}</span></label></li>`)}</ol></section>
    <section class="pz-case-matrix" aria-labelledby="pzCaseBoard"><div class="pz-board-head"><h2 id="pzCaseBoard">${I.T("Evidence board", "Tablero de evidencia")}</h2><span class="pz-counter">${Object.keys(a.picks).length} / ${p.people.length}</span></div>
    ${!locked ? html`<div class="pz-tools" role="group" aria-label="${I.S("Board tool", "Herramienta del tablero")}"><button class="btn" type="button" data-pz-tool="pick" aria-pressed="${a.tool !== "exclude"}">✓ ${I.T("Match", "Unir")}</button><button class="btn" type="button" data-pz-tool="exclude" aria-pressed="${a.tool === "exclude"}">× ${I.T("Rule out", "Descartar")}</button></div><p class="pz-quiet" id="pzBoardHelp">${a.tool === "exclude" ? I.T("Tap a cell to mark it impossible. Tap it again to erase the mark.", "Toca una casilla para marcarla como imposible. Tócala otra vez para borrar la marca.") : I.T("Tap where a person and an option meet. Each option belongs to one person.", "Toca donde coinciden una persona y una opción. Cada opción corresponde a una persona.")}</p>` : ""}
    <div class="pz-matrix-wrap"><table class="pz-matrix"><caption class="pz-sr">${I.T("Match each person with one option", "Une a cada persona con una opción")}</caption><thead><tr><td></td>${p.options.map((o) => html`<th scope="col">${o}</th>`)}</tr></thead><tbody>${p.people.map((person, row) => html`<tr><th scope="row">${person}</th>${p.options.map((o, col) => {
      const chosen = a.picks[person] === o;
      const crossed = excluded.includes(`${row}:${col}`);
      return html`<td><button type="button" class="pz-cell ${chosen ? "is-match" : crossed ? "is-excluded" : ""}" data-pz-cell="${row}:${col}" aria-label="${I.S(`${person}: ${o}. ${chosen ? "Matched" : crossed ? "Ruled out" : "Undecided"}`, `${person}: ${o}. ${chosen ? "Unidos" : crossed ? "Descartado" : "Sin decidir"}`)}" ${locked ? "disabled" : ""}><span aria-hidden="true">${chosen ? "✓" : crossed ? "×" : "·"}</span></button></td>`;
    })}</tr>`)}</tbody></table></div>
    <details class="pz-toolbox" ${a.listMode ? "open" : ""}><summary>${I.T("Use a list instead", "Usar una lista")}</summary><table class="gm-grid"><caption class="pz-sr">${I.T("One option per person", "Una opción por persona")}</caption><tbody>${p.people.map((person) => html`<tr><th scope="row">${person}</th><td><select aria-label="${person}: ${p.label}" data-pz-select="${person}" ${locked ? "disabled" : ""}><option value="">${I.S("Choose…", "Elige…")}</option>${p.options.map((o) => html`<option value="${o}" ${a.picks[person] === o ? "selected" : ""}>${o}</option>`)}</select></td></tr>`)}</tbody></table></details>
    ${!locked ? html`<div class="gm-actions pz-primary-actions"><button type="button" class="btn btn-primary" data-pz-check>${I.T("Check the case", "Revisar el caso")}</button><button type="button" class="btn" data-pz-reset-grid>${I.T("Clear board", "Borrar el tablero")}</button></div>` : ""}</section></div>`;
}

export function oddBoard(I, p, a, locked) {
  return html`<div class="pz-board-head"><h2>${I.T("Which word breaks the pattern?", "¿Qué palabra rompe el patrón?")}</h2><span class="pz-counter">${I.T("Find 1 of 4", "Encuentra 1 de 4")}</span></div>
    <p class="pz-quiet">${I.T("Three words share a rule. Choose the one that does something different.", "Tres palabras comparten una regla. Elige la que tiene algo diferente.")}</p>
    <div class="gm-odd pz-word-cards" role="radiogroup" aria-label="${I.S("Choose the word that does not belong", "Elige la palabra que no pertenece")}">${p.words.map((word, i) => html`<label class="gm-odd-word pz-word-card ${a.odd === i ? "is-picked" : ""}"><input type="radio" name="gm-odd" value="${i}" data-pz-odd ${a.odd === i ? "checked" : ""} ${locked ? "disabled" : ""}/><span class="pz-word-number" aria-hidden="true">0${i + 1}</span><span class="pz-word">${word}</span><span class="pz-word-state" aria-hidden="true">${a.odd === i ? "✓" : "+"}</span></label>`)}</div>
    ${!locked ? html`<details class="pz-toolbox pz-group-tool" ${(a.group || []).length ? "open" : ""}><summary>${I.T("Try grouping three words", "Intenta agrupar tres palabras")}</summary><p>${I.T("Tap three words that you think belong together. What do they share?", "Toca tres palabras que crees que pertenecen al mismo grupo. ¿Qué comparten?")}</p><div class="pz-insert-options" role="group" aria-label="${I.S("Words in your group", "Palabras de tu grupo")}">${p.words.map((word, i) => html`<button type="button" class="btn" data-pz-group="${i}" aria-pressed="${(a.group || []).includes(i)}">${(a.group || []).includes(i) ? "✓ " : "+ "}${word}</button>`)}</div><p class="pz-quiet" aria-live="polite">${I.T(`${(a.group || []).length} of 3 words grouped`, `${(a.group || []).length} de 3 palabras agrupadas`)}</p><button type="button" class="btn" data-pz-use-group ${(a.group || []).length === 3 ? "" : "disabled"}>${I.T("Choose the remaining word", "Elegir la palabra restante")}</button></details><div class="pz-selection" aria-live="polite">${a.odd === null ? I.T("Look for meaning, word form, or how a word is used.", "Busca el significado, la forma de la palabra o cómo se usa.") : html`${I.T("Your choice", "Tu elección")}: <strong>${p.words[a.odd]}</strong><span>${I.T("You can change your mind before checking.", "Puedes cambiar de opinión antes de revisar.")}</span>`}</div><div class="gm-actions pz-primary-actions"><button class="btn btn-primary" type="button" data-pz-check ${a.odd === null ? "disabled" : ""}>${I.T("Check my choice", "Revisar mi elección")}</button></div>` : ""}`;
}

export function extension(I, p, state) {
  const note = state.notebook?.[p.id] || {};
  const checked = note.checked && Number.isInteger(note.reason);
  const correct = checked && note.reason === p.reasonAnswer;
  return html`<section class="pz-extension" aria-labelledby="pzExtend"><div class="pz-board-head"><h2 id="pzExtend">${I.T("Make it yours", "Hazlo tuyo")}</h2><span class="pz-counter">${I.T("Optional challenge", "Reto opcional")}</span></div>
    ${p.type === "odd" && p.reasons?.length ? html`<fieldset class="pz-reasons"><legend>${I.T("Which reason supports your answer?", "¿Qué razón apoya tu respuesta?")}</legend>${p.reasons.map((r, i) => html`<label class="pz-reason"><input type="radio" name="pz-reason" data-pz-reason value="${i}" ${note.reason === i ? "checked" : ""}/><span>${I.TARGET(r.en, r.es)}</span></label>`)}</fieldset><button type="button" class="btn" data-pz-reason-check ${note.reason === null || note.reason === undefined ? "disabled" : ""}>${I.T("Check my reason", "Revisar mi razón")}</button>${checked ? html`<p class="pz-reason-feedback" role="status">${correct ? I.T("That explains the pattern. Now try using one of the words in your own sentence.", "Eso explica el patrón. Ahora intenta usar una de las palabras en tu propia oración.") : I.T("Look again: your reason must explain what the other three words share. Try a different reason.", "Revisa: tu razón debe explicar lo que comparten las otras tres palabras. Prueba otra razón.")}</p>` : ""}` : ""}
    <p>${p.transfer ? I.TO(p.transfer) : p.type === "order" ? I.T("Change one detail and write a new sentence with the same structure.", "Cambia un detalle y escribe una oración nueva con la misma estructura.") : p.type === "grid" ? I.T("Explain one match: I know ___ has ___ because clue ___ says ___.", "Explica una pareja: Sé que ___ tiene ___ porque la pista ___ dice ___.") : I.T("Explain your choice: ___ is different because ___. The other words ___.", "Explica tu elección: ___ es diferente porque ___. Las otras palabras ___.")}</p>
    <label class="pz-draft-label" for="pzDraft">${I.T("Your thinking", "Tu razonamiento")}<textarea id="pzDraft" data-pz-draft rows="3" maxlength="1200" placeholder="${I.S("Write or talk it through with a partner…", "Escribe o coméntalo con un compañero…")}">${note.draft || ""}</textarea></label><p class="pz-quiet" data-pz-save-note>${I.T("Your notes stay on this browser. This writing is for practice; it is not automatically graded.", "Tus notas se quedan en este navegador. Este escrito es para practicar; no se califica automáticamente.")}</p></section>`;
}

export function solvedDetail(I, p, sentence) {
  return html`<div class="pz-solution-detail">${p.type === "order" ? html`<p class="pz-model-sentence">${sentence || buildSentence(p.answers[0], p.end)}</p>` : p.type === "grid" ? html`<div class="pz-matches">${Object.entries(gridSolutions(p)[0] || {}).map(([person, option]) => html`<span class="gm-pair">${person} <b>→ ${option}</b></span>`)}</div>` : html`<p><strong>${p.words[p.answer]}</strong> — ${p.rule}</p>`}${p.explanation ? html`<p>${I.TO(p.explanation)}</p>` : ""}</div>`;
}
