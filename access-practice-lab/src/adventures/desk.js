// Adventure Worlds — the Evidence Desk beside a written (or spoken) response. The clues the student pinned earlier
// sit on the desk as cards; while they write, a card lights up when their own words use that piece of evidence, and
// the Claim → Evidence → Reasoning strip fills as the explanation takes shape. It is a transparent word check (the
// same mentionsClue/connector rules the "Check my work" button uses), labelled as such: not AI, not a score. It never
// inserts text, so the student still composes every sentence.
//
//   deskHTML(I, scene, text, clues)   markup string ("" when the scene does not draw on clues)
//   patchDesk(root, scene, text, clues)  live update in place on each keystroke (no re-render, focus stays put)

import { esc } from "../util.js";
import { connectorsOfJob, countWords, mentionsClue } from "./checks.js";

const S = (I, en, es) => esc(I.S(en, es));
const REASON_JOBS = ["cause", "result", "contrast"];

/** What the draft does so far (pure, Node-testable). */
export function deskState(scene, text = "", clues = []) {
  const cited = clues.filter((c) => mentionsClue(text, c)).map((c) => c.id);
  const jobs = scene.check?.needConnectors?.length ? scene.check.needConnectors : REASON_JOBS;
  const connectors = jobs.flatMap((j) => connectorsOfJob(text, j));
  const words = countWords(text);
  return {
    cited,
    connectors: [...new Set(connectors)],
    claim: words >= 4,
    evidence: cited.length > 0,
    reasoning: connectors.length > 0 && cited.length > 0,
    words,
  };
}

const stripStep = (on, label, key) =>
  `<li class="adv-desk-step${on ? " is-on" : ""}" data-desk-step="${key}">${on ? "✓ " : ""}${label}</li>`;

function nudge(I, st, clues) {
  if (!st.claim)
    return S(
      I,
      "Start with your answer to the question.",
      "Empieza con tu respuesta a la pregunta.",
    );
  if (!st.evidence && clues.length)
    return S(
      I,
      "Which card on your desk proves it? Say that clue in your own words.",
      "¿Qué tarjeta de tu escritorio lo prueba? Di esa pista con tus palabras.",
    );
  if (!st.reasoning)
    return S(
      I,
      "Now explain why: link the clue to your answer with because, so or this shows.",
      "Ahora explica por qué: une la pista con tu respuesta usando because, so o this shows.",
    );
  if (st.cited.length < Math.min(2, clues.length))
    return S(
      I,
      "Strong. Can a second card make your case even stronger?",
      "Muy bien. ¿Otra tarjeta puede hacer tu explicación aún más fuerte?",
    );
  return S(
    I,
    "Claim, evidence and reasoning are all there. Read it once more and press Check my work.",
    "Tienes afirmación, evidencia y razonamiento. Léelo otra vez y presiona Revisar mi trabajo.",
  );
}

export function deskHTML(I, scene, text, clues = []) {
  if (scene.check?.evidenceFrom !== "clues") return "";
  const st = deskState(scene, text, clues);
  const cards = clues.length
    ? clues
        .map(
          (c, k) =>
            `<li class="adv-desk-card${st.cited.includes(c.id) ? " is-cited" : ""}" data-desk-card="${esc(c.id)}"><span class="adv-desk-pin" aria-hidden="true">${k + 1}</span><span lang="en">${esc(c.text.en)}</span><span class="adv-desk-used">${S(I, "used", "usada")}</span></li>`,
        )
        .join("")
    : `<li class="adv-desk-empty">${S(I, "Your evidence board is empty. You can still explain what you noticed.", "Tu tablero está vacío. Igual puedes explicar lo que notaste.")}</li>`;
  return `<aside class="adv-desk" aria-labelledby="advDeskH" data-desk>
    <h3 id="advDeskH">${S(I, "Your evidence desk", "Tu escritorio de evidencia")}</h3>
    <ol class="adv-desk-strip" aria-label="${S(I, "Parts of your explanation", "Partes de tu explicación")}">
      ${stripStep(st.claim, S(I, "Claim", "Afirmación"), "claim")}
      ${stripStep(st.evidence, S(I, "Evidence", "Evidencia"), "evidence")}
      ${stripStep(st.reasoning, S(I, "Reasoning", "Razonamiento"), "reasoning")}
    </ol>
    <ul class="adv-desk-cards">${cards}</ul>
    <p class="adv-desk-nudge" data-desk-nudge aria-live="polite">${nudge(I, st, clues)}</p>
    <p class="fine adv-desk-note">${S(I, "A word check lights a card when your words name that clue. It is practice feedback, not a score.", "Una revisión de palabras ilumina una tarjeta cuando tus palabras nombran esa pista. Es práctica, no una calificación.")}</p>
  </aside>`;
}

/** Update the desk in place while the student types. */
export function patchDesk(root, I, scene, text, clues = []) {
  const desk = root?.querySelector?.("[data-desk]");
  if (!desk) return;
  const st = deskState(scene, text, clues);
  for (const card of desk.querySelectorAll("[data-desk-card]"))
    card.classList.toggle("is-cited", st.cited.includes(card.dataset.deskCard));
  const labels = {
    claim: I.S("Claim", "Afirmación"),
    evidence: I.S("Evidence", "Evidencia"),
    reasoning: I.S("Reasoning", "Razonamiento"),
  };
  for (const step of desk.querySelectorAll("[data-desk-step]")) {
    const on = st[step.dataset.deskStep];
    step.classList.toggle("is-on", on);
    step.textContent = `${on ? "✓ " : ""}${labels[step.dataset.deskStep]}`;
  }
  const n = desk.querySelector("[data-desk-nudge]");
  const next = nudge(I, st, clues);
  // Only announce when the advice actually changes, so a screen reader is not interrupted on every keystroke.
  if (n && n.dataset.last !== next) {
    n.dataset.last = next;
    n.innerHTML = next;
  }
}
