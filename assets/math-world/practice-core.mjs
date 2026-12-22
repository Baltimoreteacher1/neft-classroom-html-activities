// The pure half of the mixed-practice page: which questions a set holds and whether a typed answer is right.
// `G` is window.StudioGen, passed in so tools/math-world.test.mjs runs every rule in Node.
export const COUNT = 6;

/** A generator item as a Math Studio question card. */
export function toCard(item, id, diagramHtml = '') {
  const unit = item.unit && item.unitEs && item.unitEs !== item.unit ? `${item.unit} / ${item.unitEs}` : item.unit;
  const base = { id, prompt: item.q, promptEs: item.qEs, hints: item.h, hintsEs: item.hEs, explanation: item.x, explanationEs: item.xEs, diagramHtml };
  if (item.k === 'mc') return { ...base, kind: 'mc', choices: item.c, choicesEs: item.cEs, correct: item.a, feedback: item.f, feedbackEs: item.fEs, tags: item.tag };
  return { ...base, kind: 'num', answer: item.a, unit, tol: item.tol, slips: item.fw || [] };
}

export function checkTyped(G, card, text) {
  const value = G.value(text);
  if (!Number.isFinite(value)) return { correct: false, parsed: false, feedback: '' };
  const tol = Number.isFinite(card.tol) ? card.tol : 0.005;
  const close = (other) => Math.abs(G.value(other) - value) <= tol;
  const correct = close(card.answer);
  const slip = correct ? null : card.slips.find((w) => close(w.v));
  return { correct, parsed: true, value, feedback: slip?.f || '', feedbackEs: slip?.fEs };
}

/** The questions of one set: the region's generators in a seeded order, each question with its own seed. */
export function buildSet(G, region, level, set) {
  const order = G.rng(`${region.id}|${level}|${set}`).shuffle(region.gens);
  return Array.from({ length: COUNT }, (_, i) => G.make(order[i % order.length], level, `${region.id}-${set}-${i}`));
}
