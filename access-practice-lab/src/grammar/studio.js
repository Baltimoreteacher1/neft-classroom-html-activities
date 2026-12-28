// A short revision studio using the lesson's own questions and explanations.
import { html, icon } from "../util.js";
import { hearHTML } from "./bits.js";
import { parsePick, pickSentence, shuffled } from "./model.js";

const pair = (I, values) => I.T(values[0], values[1]);
export function studioDeck(lesson, turn) {
  return shuffled(lesson.pick, `${lesson.id}:studio:${turn}`).slice(0, 3).map((source, index) => {
    const pick = parsePick(source);
    return { pick, order: shuffled(pick.options.map((_, i) => i), `${lesson.id}:${turn}:${index}`) };
  });
}

// Highlight the changed span after a correct choice. Compare whole words so
// punctuation and multiword revisions remain visible to the reader.
export function revisionParts(correct, other) {
  const a = correct.split(/\s+/), b = other.split(/\s+/);
  let start = 0, end = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  return { before: a.slice(0, start).join(" "), change: a.slice(start, a.length - end).join(" "), after: a.slice(a.length - end).join(" ") };
}
function marked(I, sentence, other) {
  const p = revisionParts(sentence, other);
  return html`<span lang="en">${p.before}${p.before ? " " : ""}<mark>${p.change || "…"}</mark>${p.after ? " " : ""}${p.after}</span>`;
}
export function studioHTML(I, lesson, state, ui) {
  const deck = studioDeck(lesson, state.turn);
  const entry = deck[state.at];
  if (!entry) return html`<section class="gp-studio">
    <p class="gp-studio-kicker">${I.T("Revision studio", "Estudio de revisión")}</p>
    <h2 id="gpStageH" tabindex="-1">${I.T("Set of revisions finished", "Terminaste las revisiones")}</h2>
    <p>${I.T("You checked three sentences and read the reasons for each change.", "Revisaste tres oraciones y leíste las razones de cada cambio.")}</p>
    <div class="gp-go"><button class="btn btn-primary" type="button" data-gp-studio="replay">${I.T("Try another set", "Probar otra serie")} ${icon("retry")}</button>
      <button class="btn" type="button" data-gp-open="write">${I.T("Write your own", "Escribe tu propia oración")} ${icon("writing")}</button>
      <button class="btn" type="button" data-gp-open="practice">${I.T("Go to practice", "Ir a la práctica")} ${icon("arrow-right")}</button></div>
  </section>`;
  const { pick, order } = entry;
  const correct = pickSentence(pick);
  const other = pickSentence(pick, ui.wrong ?? 1);
  return html`<section class="gp-studio">
    <p class="gp-studio-kicker">${I.T("Revision studio", "Estudio de revisión")}</p>
    <h2 id="gpStageH" tabindex="-1">${I.T("Choose the revision", "Elige la revisión")}</h2>
    <div class="gp-studio-progress" role="progressbar" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${state.at + Number(state.solved)}" aria-label="${I.S(`Revision ${state.at + 1} of ${deck.length}`, `Revisión ${state.at + 1} de ${deck.length}`)}">
      ${deck.map((_, i) => html`<span class="${i <= state.at ? "is-on" : ""}" aria-hidden="true"></span>`)}
    </div>
    <p class="gp-note">${I.T(`Revision ${state.at + 1} of ${deck.length}`, `Revisión ${state.at + 1} de ${deck.length}`)}</p>
    ${state.solved ? html`<div class="gp-studio-result">
      <h3 id="gpStudioResult" tabindex="-1">${I.T("What changed?", "¿Qué cambió?")}</h3>
      <p>${marked(I, correct, other)}</p>
      <p>${pair(I, pick.why)}</p>
      <p>${hearHTML(I, correct)}</p>
      <button type="button" class="btn btn-primary" data-gp-studio="next">${I.T("Continue", "Continuar")} ${icon("arrow-right")}</button>
    </div>` : html`<p>${I.T("Read each version. Choose the one that follows this lesson's rule.", "Lee cada versión. Elige la que sigue la regla de esta lección.")}</p>
      <div class="gp-studio-choices" role="group" aria-label="${I.S("Sentence versions", "Versiones de la oración")}">
        ${order.map((i) => html`<button type="button" class="btn" data-gp-studio="${i}" ${ui.wrong === i ? html`aria-disabled="true"` : ""}><span lang="en">${pickSentence(pick, i)}</span></button>`)}
      </div>
      ${ui.wrong !== null ? html`<p class="gp-studio-feedback" role="status">${I.T("Try another version. Read the rule if you need a clue.", "Prueba otra versión. Lee la regla si necesitas una pista.")}</p>` : ""}
      <button type="button" class="btn" data-gp-studio="hint" aria-expanded="${ui.hint}">${ui.hint ? I.T("Hide the rule", "Ocultar la regla") : I.T("Show the rule", "Mostrar la regla")}</button>
      ${ui.hint ? html`<p class="gp-studio-hint">${pair(I, lesson.rule)}</p>` : ""}`}
  </section>`;
}

export const freshStudioUI = () => ({ wrong: null, hint: false });
export function studioAction(lesson, state, ui, action) {
  if (action === "hint") return { state, ui: { ...ui, hint: !ui.hint } };
  if (action === "replay") return { state: { at: 0, solved: false, turn: state.turn + 1 }, ui: freshStudioUI() };
  if (action === "next" && state.solved) return { state: { ...state, at: Math.min(3, state.at + 1), solved: false }, ui: freshStudioUI() };
  const entry = studioDeck(lesson, state.turn)[state.at];
  const choice = Number(action);
  if (!entry || state.solved || !Number.isInteger(choice) || !entry.order.includes(choice)) return null;
  return choice === 0
    ? { state: { ...state, solved: true }, ui: { ...ui, wrong: null } }
    : { state, ui: { ...ui, wrong: choice } };
}
