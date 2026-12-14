// Pure deterministic telemetry and milestone model for the 4-Domain 3D + Rive Studios (Listening, Reading, Speaking, Writing).
// Zero DOM dependencies; unit-tested by tools/domain-studios-3d.test.mjs.
//
// Computes visual state (progress 0..1, stage 0..3, active boolean, energy 0..1, 4 domain node milestones) strictly
// from observable practice actions on the device. Makes no WIDA proficiency, score, or placement claims.

import { DOMAIN_STUDIO_META, normalizeDomain } from "./studio-art.js";

const LINKING_RE =
  /\b(because|however|therefore|although|for example|for instance|in addition|as a result|consequently|first|second|finally|on the other hand|since|while|so that)\b/gi;

export function countLinkingWords(text = "") {
  const matches = String(text || "").match(LINKING_RE);
  return matches ? new Set(matches.map((m) => m.toLowerCase())).size : 0;
}

export function countSentences(text = "") {
  const s = String(text || "").trim();
  if (!s) return 0;
  return s.split(/[.!?]+/).filter((part) => part.trim().split(/\s+/).filter(Boolean).length >= 2).length;
}

export function countWords(text = "") {
  const s = String(text || "").trim();
  return s ? s.split(/\s+/).filter(Boolean).length : 0;
}

const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));

/**
 * Computes normalized 3D + Rive studio state from domain-specific observable inputs.
 *
 * @param {string} domainInput - Listening | Reading | Speaking | Writing
 * @param {object} raw - observable activity/studio facts
 */
export function computeStudioState(domainInput, raw = {}) {
  const domain = normalizeDomain(domainInput);
  const meta = DOMAIN_STUDIO_META[domain];
  let steps = [false, false, false, false];
  let stage = 0;
  let active = Boolean(raw.active);
  let energy = clamp01(raw.energy ?? 0.2);

  if (domain === "Listening") {
    const plays = Number(raw.plays) || 0;
    const clues = Number(raw.clues) || 0;
    const answered = Boolean(raw.answered);
    const solved = Boolean(raw.solved);
    const checked = Boolean(raw.checked);
    active = Boolean(raw.playing || raw.active);
    steps = [
      plays > 0 || solved,
      clues > 0 || plays >= 2 || answered || solved,
      answered || solved,
      solved,
    ];
    stage = solved ? 3 : checked && !solved ? 2 : plays > 0 || clues > 0 ? 1 : 0;
  } else if (domain === "Reading") {
    const read = Boolean(raw.read) || (Number(raw.pins) || 0) > 0 || Boolean(raw.answered) || Boolean(raw.solved);
    const pins = Number(raw.pins) || 0;
    const answered = Boolean(raw.answered);
    const solved = Boolean(raw.solved);
    const checked = Boolean(raw.checked);
    active = Boolean(raw.scanning || raw.active);
    steps = [
      read,
      pins > 0 || answered || solved,
      answered || pins >= 2 || solved,
      solved,
    ];
    stage = solved ? 3 : checked && !solved ? 2 : pins > 0 || read ? 1 : 0;
  } else if (domain === "Speaking") {
    const planned = Boolean(raw.planned) || (Number(raw.planCount) || 0) > 0;
    const wordsPinned = (Number(raw.pins) || 0) > 0 || Boolean(raw.rehearsed);
    const recorded = (Number(raw.takes) || 0) > 0 || (Number(raw.turns) || 0) > 0 || Boolean(raw.recorded);
    const selfChecked = (Number(raw.checks) || 0) > 0 || Boolean(raw.solved);
    active = Boolean(raw.speaking || raw.recording || raw.active);
    energy = clamp01(raw.energy ?? (active ? 0.78 : recorded ? 0.45 : 0.2));
    steps = [
      planned || wordsPinned || recorded || selfChecked,
      wordsPinned || recorded || selfChecked,
      recorded || selfChecked,
      selfChecked,
    ];
    stage = selfChecked && recorded ? 3 : recorded ? 2 : planned || wordsPinned ? 1 : 0;
  } else {
    // Writing
    const text = String(raw.text || "");
    const words = raw.words != null ? Number(raw.words) : countWords(text);
    const sentences = raw.sentences != null ? Number(raw.sentences) : countSentences(text);
    const links = raw.connectors != null ? Number(raw.connectors) : countLinkingWords(text);
    const planned = Boolean(raw.planned) || (Number(raw.evidence) || 0) > 0 || words >= 5;
    const hasEvidence = (Number(raw.evidence) || 0) > 0 || sentences >= 2 || words >= 18;
    const hasCohesion = links >= 1 || words >= 32;
    const polished = Boolean(raw.solved) || Boolean(raw.revised) || (Boolean(raw.checked) && words >= 20 && links >= 1);
    active = Boolean(raw.drafting || raw.active);
    steps = [planned, hasEvidence, hasCohesion, polished];
    stage = polished ? 3 : hasCohesion ? 2 : words > 0 || planned ? 1 : 0;
  }

  const litCount = steps.filter(Boolean).length;
  const computedProgress = raw.progress != null ? clamp01(raw.progress) : clamp01(litCount / 4);

  const nodes = meta.nodes.map(([en, es], idx) => ({
    index: idx,
    en,
    es,
    done: Boolean(steps[idx]) || computedProgress >= (idx + 1) * 0.25,
  }));

  return {
    domain,
    assetId: meta.id,
    title: meta.title,
    progress: computedProgress,
    stage,
    active,
    energy,
    litCount: nodes.filter((n) => n.done).length,
    nodes,
  };
}

/** Coaching callout for each 3D milestone node when clicked or focused by keyboard. */
export const NODE_COACHING = Object.freeze({
  Listening: [
    ["Start with the whole scene. Who is speaking, and where are they?", "Empieza por la escena completa. ¿Quién habla y dónde está?"],
    ["Listen for words like first, instead, however, and before. They can show that the message is changing.", "Escucha palabras como first, instead, however y before. Pueden indicar que el mensaje cambia."],
    ["Match what you heard to the question. Check each choice before you pick one.", "Relaciona lo que escuchaste con la pregunta. Revisa cada opción antes de elegir."],
    ["Tell how your answer explains what happened in the scene.", "Explica cómo tu respuesta cuenta lo que pasó en la escena."],
  ],
  Reading: [
    ["Read once for the big idea. What does the text explain, compare, or tell you about?", "Lee una vez para encontrar la idea principal. ¿Qué explica, compara o cuenta el texto?"],
    ["Mark the sentence or data point that supports your answer.", "Marca la oración o el dato que apoya tu respuesta."],
    ["Notice how the paragraphs fit together: cause and effect, order, or contrast.", "Observa cómo se conectan los párrafos: causa y efecto, orden o contraste."],
    ["Check each part of your answer against the text.", "Compara cada parte de tu respuesta con el texto."],
  ],
  Speaking: [
    ["Write two or three key ideas. Think about how you will begin and end.", "Anota dos o tres ideas clave. Piensa cómo vas a empezar y terminar."],
    ["Say the key words aloud to practice using them in a sentence.", "Di en voz alta las palabras clave para practicar cómo usarlas en una oración."],
    ["Share a full idea. Connect your reason with words like because, for example, or so.", "Comparte una idea completa. Une la razón con palabras como because, for example o so."],
    ["Listen back or check your list. Name one strength and one detail to improve.", "Escucha tu grabación o revisa tu lista. Nombra un logro y un detalle que quieras mejorar."],
  ],
  Writing: [
    ["Write a clear main idea or topic sentence that answers the question.", "Escribe una idea principal o una oración temática clara que responda la pregunta."],
    ["Add specific facts, numbers, or examples from the source.", "Agrega datos, números o ejemplos específicos de la fuente."],
    ["Connect your ideas with words such as because, however, therefore, and for instance. These words show how ideas relate.", "Une tus ideas con palabras como because, however, therefore y for instance. Estas palabras muestran cómo se relacionan las ideas."],
    ["Read your draft aloud. Revise one sentence to make it more exact and clear.", "Lee tu borrador en voz alta. Revisa una oración para que sea más precisa y clara."],
  ],
});
