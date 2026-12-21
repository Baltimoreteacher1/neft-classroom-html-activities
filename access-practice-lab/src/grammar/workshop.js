// Additional reading and game panels. Each tab keeps a small, unscored local state.
// Reading evidence supports Explain. The editing game supports Inform by applying the lesson's rule to a clean copy.
import { html } from "../util.js";
import { hearHTML } from "./bits.js";
import { parsePick, parseTap, pickSentence, plain, scrambled, shuffled } from "./model.js";
import { DRAFTS, READINGS } from "./workshop-readings.js";

const say = (I, pair) => I.S(pair[0], pair[1]);
const text = (I, pair) => I.T(pair[0], pair[1]);
const action = (value) => `[data-gp-workshop="${value}"]`;
const feedback = (right, message, detail = "") => html`<div class="gp-workshop-feedback ${right ? "is-right" : "is-retry"}">
  <strong>${message}</strong>${detail ? html`<p>${detail}</p>` : ""}
</div>`;

export function readingOf(lesson) {
  const [focus, ...lines] = READINGS[lesson.id];
  const passage = lines.map(plain);
  const { words, need } = parseTap(lines[focus]);
  return { focus, passage, words, need };
}

function readHTML(I, lesson, state) {
  const { focus, passage, words, need } = readingOf(lesson);
  const selected = state.selected || [];
  const draft = DRAFTS.has(lesson.id);
  const right = state.result === "right";
  const target = words.filter((word) => word.on).map((word) => plain(word.t)).join(" · ");
  return html`<section class="gp-workshop">
    <h2 id="gpStageH" tabindex="-1">${I.T("Read for evidence", "Lee y busca pistas")}</h2>
    <div class="gp-workshop-card">
      <p>${draft
        ? I.T("Read this draft. The highlighted sentence needs an edit.", "Lee este borrador. Hay que corregir la oración resaltada.")
        : I.T("Read the passage. Then look closely at the highlighted sentence.", "Lee el texto. Luego fíjate en la oración resaltada.")}</p>
      <p lang="en" class="gp-workshop-passage">${passage.map((line, index) =>
        index === focus ? html`<mark>${line}</mark> ` : html`${line} `)} ${hearHTML(I, passage.join(" "))}</p>
    </div>
    <div class="gp-workshop-card">
      <h3>${I.T("Find the evidence", "Encuentra las pistas")}</h3>
      <p>${text(I, lesson.tap[0])} ${need > 1 ? I.T(`Choose ${need} words.`, `Elige ${need} palabras.`) : ""}</p>
      <div class="gp-workshop-options" lang="en" role="group" aria-label="${I.S("Words from the sentence", "Palabras de la oración")}">
        ${words.map((word, index) =>
          !/[\p{L}\p{N}]/u.test(word.t)
            ? html`<span>${word.t}</span>`
            : html`<button class="btn" type="button" data-gp-workshop="word-${index}" aria-pressed="${selected.includes(index)}">${word.t}</button>`)}
      </div>
      <p class="gp-go">
        <button class="btn btn-primary" type="button" data-gp-workshop="read-check">${I.T("Check evidence", "Revisar las pistas")}</button>
        ${selected.length ? html`<button class="btn" type="button" data-gp-workshop="read-clear">${I.T("Clear choices", "Borrar las selecciones")}</button>` : ""}
      </p>
      ${right ? feedback(true, html`${I.T("You found it", "Lo encontraste")} · <span lang="en">${target}</span>`, text(I, lesson.rule))
        : state.result === "retry" ? feedback(false, I.T("Read the sentence again", "Vuelve a leer la oración"), text(I, lesson.rule))
        : state.result === "empty" ? feedback(false, I.T("Choose the words before you check.", "Elige las palabras antes de revisar.")) : ""}
    </div>
  </section>`;
}

export const gameDeck = (lesson, seed) =>
  shuffled(lesson.pick, `${lesson.id}:${seed || 0}`).map((source) => {
    const pick = parsePick(source);
    const options = scrambled(pick.options.map((_, index) => index), `${seed}:${source}`);
    // Rotate the right answer away from a fixed position even when a two-option shuffle
    // has only one order that differs from the catalog order.
    if (options.length === 2 && shuffled([0, 1], `${source}:${seed}`)[0] === 0) options.reverse();
    return { pick, options };
  });

function gameHTML(I, lesson, state) {
  const deck = gameDeck(lesson, state.seed);
  const at = state.at || 0;
  const entry = deck[at];
  const cleared = at + Number(state.choice === 0);
  const finished = !entry;
  return html`<section class="gp-workshop">
    <h2 id="gpStageH" tabindex="-1">${I.T("The Copy Desk", "La mesa de edición")}</h2>
    ${finished
      ? html`<div class="gp-workshop-card">
          <h3>${I.T("The copy is ready", "La copia está lista")}</h3>
          <p>${I.T("Read the sentences you approved.", "Lee las oraciones que aprobaste.")}</p>
          <ol class="gp-workshop-copy" lang="en">${deck.map(({ pick }) => html`<li>${plain(pickSentence(pick))}</li>`)}</ol>
          <p class="gp-go"><button class="btn btn-primary" type="button" data-gp-workshop="game-replay">${I.T("Shuffle and play again", "Mezclar y jugar otra vez")}</button></p>
        </div>`
      : html`<div class="gp-workshop-card">
        <div class="gp-workshop-progress">
          <p>${I.T(`${cleared} of ${deck.length} lines approved`, `${cleared} de ${deck.length} líneas aprobadas`)}</p>
          <progress value="${cleared}" max="${deck.length}" aria-label="${I.S("Lines approved", "Líneas aprobadas")}"></progress>
        </div>
        <h3 id="gpCopyHeading" tabindex="-1">${I.T(`Edit line ${at + 1}`, `Edita la línea ${at + 1}`)}</h3>
        <p>${I.T("Choose the wording that should go into the clean copy.", "Elige la versión que debería ir en la copia final.")}</p>
        ${state.choice === 0 ? html`
          ${feedback(true, html`<span lang="en">${plain(pickSentence(entry.pick))}</span>`, text(I, entry.pick.why))}
          <p class="gp-go"><button class="btn btn-primary" type="button" data-gp-workshop="game-next">${at + 1 === deck.length ? I.T("Read the clean copy", "Lee la copia final") : I.T("Edit the next line", "Edita la siguiente línea")}</button></p>
        ` : html`
          <div class="gp-workshop-options is-copy" lang="en" role="group" aria-label="${I.S("Possible edits", "Posibles correcciones")}">
            ${entry.options.map((index) => html`<button class="btn" type="button" data-gp-workshop="edit-${index}" aria-pressed="${state.choice === index}">${plain(pickSentence(entry.pick, index))}</button>`)}
          </div>
          ${state.choice > 0 ? feedback(false, I.T("Try a different edit", "Prueba otra corrección"), text(I, entry.pick.why)) : ""}
        `}
      </div>`}
  </section>`;
}

export function workshopHTML(I, lesson, kind, state) {
  return kind === "read" ? readHTML(I, lesson, state) : gameHTML(I, lesson, state);
}

export function workshopAction(I, lesson, kind, state, button) {
  const key = button.dataset.gpWorkshop;
  if (!key) return null;
  if (kind === "read") {
    const { words } = readingOf(lesson);
    const selected = state.selected || [];
    if (key.startsWith("word-")) {
      const index = Number(key.slice(5));
      state.selected = selected.includes(index) ? selected.filter((word) => word !== index) : [...selected, index];
      state.result = null;
      return { focus: action(key) };
    }
    if (key === "read-clear") {
      state.selected = [];
      state.result = null;
      return { focus: action("read-check") };
    }
    if (key === "read-check") {
      const right = words.every((word, index) => word.on === selected.includes(index));
      state.result = right ? "right" : selected.length ? "retry" : "empty";
      const message = right
        ? I.S("You found the evidence.", "Encontraste las pistas.")
        : selected.length
          ? I.S("Read the sentence again.", "Vuelve a leer la oración.")
          : I.S("Choose the words before you check.", "Elige las palabras antes de revisar.");
      return { focus: action(key), message: selected.length ? `${message} ${say(I, lesson.rule)}` : message };
    }
    return null;
  }
  const at = state.at || 0;
  const deck = gameDeck(lesson, state.seed);
  if (key === "game-next" && state.choice === 0 && at < deck.length) {
    state.at = at + 1;
    state.choice = null;
    return { focus: state.at === deck.length ? "#gpStageH" : "#gpCopyHeading" };
  }
  if (key === "game-replay" && at === deck.length) {
    state.seed = (state.seed || 0) + 1;
    state.at = 0;
    state.choice = null;
    return { focus: "#gpCopyHeading" };
  }
  if (key.startsWith("edit-") && deck[at] && state.choice !== 0) {
    state.choice = Number(key.slice(5));
    const right = state.choice === 0;
    const message = right
      ? I.S("Line approved.", "Línea aprobada.")
      : I.S("Try a different edit.", "Prueba otra corrección.");
    return { focus: action(right ? "game-next" : key), message: `${message} ${say(I, deck[at].pick.why)}` };
  }
  return null;
}
