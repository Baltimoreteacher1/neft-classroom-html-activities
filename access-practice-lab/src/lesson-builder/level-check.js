// Lesson Builder: optional reading-level check for the student-facing text of one phase.
// Teacher-facing and on-device: the text is analysed in this page by the authored level engine (src/level/). Nothing
// is sent, stored or scored, no model writes anything, and the level is a TARGET the teacher picks, never a student
// attribute. "Use this text" only copies the engine's rule-based rewrite into the teacher's own field on request.
import { esc, html, raw, toHtml } from "../util.js";

const LEVELS = [1, 2, 3, 4, 5, 6];
const MAX_REASONS = 4;

/** The collapsed panel under a phase's "Student-facing text" box. `i` is the phase index. */
export function levelCheckHTML(I, i) {
  const options = LEVELS.map(
    (n) => html`<option value="${n}" ${n === 3 ? "selected" : ""}>${n}</option>`,
  );
  return html`<details class="lb-level" lang="en">
    <summary>
      ${I.T("Check the reading level (optional)", "Revisar el nivel de lectura (opcional)")}
    </summary>
    <p class="fine">
      ${I.T("Compares this text with the language level you pick. The level is a target for the text, not a score for anyone.", "Compara este texto con el nivel de lenguaje que usted elija. El nivel es una meta para el texto, no una puntuación para nadie.")}
    </p>
    <label class="field"
      >${I.T("Target level", "Nivel meta")}
      <select data-lb-level-target="${i}">
        ${options}
      </select>
    </label>
    <button type="button" class="btn small ghost" data-lb-level-check="${i}">
      ${I.T("Check this text", "Revisar este texto")}
    </button>
    <div data-lb-level-out="${i}" role="status" aria-live="polite"></div>
  </details>`;
}

function reasonItems(I, reasons) {
  return reasons
    .slice(0, MAX_REASONS)
    .map((r) => `<li>${esc(I.S(r.message, r.messageEs || r.message))}</li>`)
    .join("");
}

async function engine() {
  const mod = await import("../level/index.js");
  const ui = await import("../ui/shared/index.js");
  await ui.ensureSharedUi();
  return { ...mod, renderLevelChipHTML: ui.renderLevelChipHTML };
}

function resultHTML(I, e, i, target, text, fit) {
  const chip = e.renderLevelChipHTML({ I, level: target, kind: "reading" });
  if (fit.reasons.length === 1 && fit.reasons[0].code === "empty")
    return toHtml(
      html`<p>${raw(chip)}</p>
        <p>
          ${I.T("Type or paste the student text first.", "Escriba o pegue primero el texto para los estudiantes.")}
        </p>`,
    );
  const verdict = fit.ok
    ? I.T(`This text fits level ${target}.`, `Este texto es adecuado para el nivel ${target}.`)
    : fit.aboveTop
      ? I.T("This text reads above level 6.", "Este texto se lee por encima del nivel 6.")
      : I.T(
          `This text reads closer to level ${fit.estimatedLevel}.`,
          `Este texto se lee más cercano al nivel ${fit.estimatedLevel}.`,
        );
  const simpler = fit.ok
    ? ""
    : `<button type="button" class="btn small ghost" data-lb-level-simpler="${i}">${esc(I.S("Show a simpler version", "Mostrar una versión más sencilla"))}</button>`;
  return toHtml(
    html`<p>${raw(chip)}</p>
      <p><strong>${verdict}</strong></p>
      ${raw(fit.reasons.length ? `<ul class="fine">${reasonItems(I, fit.reasons)}</ul>` : "")}
      ${raw(simpler)}
      <div data-lb-level-alt="${i}"></div>
      <p class="fine">${raw(esc(I.S(e.NOTICE.en, e.NOTICE.es)))}</p>`,
  );
}

function simplerHTML(I, i, out) {
  if (!out.changes.length)
    return toHtml(
      html`<p class="fine">
        ${I.T("No safe rewrite was found. The words that are hard here are subject words, so only you can choose to replace them.", "No se encontró una reescritura segura. Las palabras difíciles aquí son palabras del tema, así que solo usted puede elegir cambiarlas.")}
      </p>`,
    );
  return toHtml(
    html`<p class="fine">
        ${I.T("A rule-based rewrite. Read it before you use it; it changes only the words and splits listed in the engine's authored rules.", "Una reescritura basada en reglas. Léala antes de usarla; solo cambia las palabras y divisiones de las reglas redactadas por personas.")}
      </p>
      <blockquote lang="en" class="lb-level-alt">${out.text}</blockquote>
      <button type="button" class="btn small" data-lb-level-use="${i}">
        ${I.T("Use this text", "Usar este texto")}
      </button>`,
  );
}

const field = (i) => document.querySelector(`[data-lb-text="${i}:student"]`);
const targetOf = (i) => Number(document.querySelector(`[data-lb-level-target="${i}"]`)?.value) || 3;
const outOf = (i) => document.querySelector(`[data-lb-level-out="${i}"]`);

/**
 * Click handler for the three buttons. Returns true when the click was one of them.
 * `phases` is the lesson's phase array; "Use this text" writes the chosen rewrite into it.
 */
export async function levelCheckClick(t, I, phases) {
  const check = t.dataset.lbLevelCheck;
  const simpler = t.dataset.lbLevelSimpler;
  const use = t.dataset.lbLevelUse;
  const i = check ?? simpler ?? use;
  if (i === undefined) return false;
  const box = field(i);
  const target = targetOf(i);
  const text = box?.value ?? "";
  const e = await engine();
  if (check !== undefined) {
    outOf(i).innerHTML = resultHTML(I, e, i, target, text, e.levelFit(text, target));
  } else if (simpler !== undefined) {
    const alt = document.querySelector(`[data-lb-level-alt="${i}"]`);
    const out = e.simplify(text, target);
    alt.innerHTML = simplerHTML(I, i, out);
    alt.dataset.text = out.text;
  } else {
    const alt = document.querySelector(`[data-lb-level-alt="${i}"]`);
    const phase = phases[Number(i)];
    if (box && phase && alt?.dataset.text) {
      box.value = alt.dataset.text;
      Object.assign(phase, { student: alt.dataset.text, edited: true });
      outOf(i).innerHTML = "";
      box.focus();
    }
  }
  return true;
}
