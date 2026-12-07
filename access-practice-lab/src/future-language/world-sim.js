// Future Language Lab — World Simulations driven by parsed language.
//
// A mission with an `interaction` block runs the student's own words through one of five models. The result
// drives the reactive SVG world (world-scenes.js) and feeds evaluateResponse() as `simulation`:
//   route     — directions: landmarks in the ORDER the student wrote them become the path a traveler walks.
//   sequence  — process: concept steps in the student's order; the process plays (and jams) in that order.
//   choice    — diagnose / decide: the selected option (or one named in the text) is tried in the world.
//   steps     — precise vocabulary: each concept completes one mission step, in order.
//   evidence  — argue: cited evidence lands on the student's side of a balance; competing evidence appears.
// Nothing here reads the answer key out loud: issues describe what HAPPENED in the world, then ask a question.

import { firstMatchIndex, matchesAny, normalize } from "./action-engine.js";

const t = (en, es) => ({ en, es });

function conceptById(mission, id) {
  return mission.rubric.contentConcepts.find((c) => c.id === id) || null;
}

function issue(id, label, counter, repair) {
  return { id, label, modelCounterEvidence: counter, repairPrompt: repair };
}

// "Tunnel B is closed, so ..." or "avoid the stairs" names a place in order NOT to go there.
const AVOID_MARKERS = ["closed", "avoid", "instead of", "do not", "dont", "not", "skip", "around", "no"];

/** Where a place is first mentioned as a step (sentence order, then position). Avoided closures do not count. */
function stepPosition(sentences, node, closed) {
  for (let i = 0; i < sentences.length; i++) {
    const at = firstMatchIndex(sentences[i], node.keywords);
    if (at < 0) continue;
    if (closed && matchesAny(sentences[i], AVOID_MARKERS)) continue;
    return i * 100000 + at;
  }
  return -1;
}

function simulateRoute(text, ia) {
  const nodes = new Map(ia.nodes.map((n) => [n.id, n]));
  const linked = (a, b) => ia.edges.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const sentences = String(text).split(/[.!?;\n]+/).map(normalize).filter(Boolean);
  const mentioned = ia.nodes
    .filter((n) => n.id !== ia.start)
    .map((n) => ({ id: n.id, at: stepPosition(sentences, n, (ia.closed || []).includes(n.id)) }))
    .filter((n) => n.at >= 0)
    .sort((a, b) => a.at - b.at)
    .map((n) => n.id);
  const path = [ia.start];
  let stop = null;
  for (const id of mentioned) {
    const from = path[path.length - 1];
    if ((ia.closed || []).includes(id)) {
      stop = { kind: "closed", from, to: id };
      break;
    }
    if (!linked(from, id)) {
      stop = { kind: "gap", from, to: id };
      break;
    }
    path.push(id);
    if (id === ia.goal) break;
  }
  const reached = path[path.length - 1];
  const name = (id, lang) => (lang === "es" ? nodes.get(id).labelEs : nodes.get(id).labelEn);
  const who = ia.traveler || t("The traveler", "El viajero");
  const base = { type: "route", path, mentioned, reached, stop, goal: ia.goal };
  if (mentioned.length === 0) return { ...base, outcome: "idle", progress: 0 };
  if (stop?.kind === "closed") {
    return {
      ...base,
      outcome: "blocked",
      progress: path.length / (path.length + 2),
      issue: issue(
        "route-closed",
        t("Route goes through a closed area", "La ruta pasa por una zona cerrada"),
        t(
          `${who.en} walked to the ${name(stop.from, "en")}, but ${nodes.get(stop.to).closedEn || `the ${name(stop.to, "en")} is closed today.`}`,
          `${who.es} caminó hasta ${name(stop.from, "es")}, pero ${nodes.get(stop.to).closedEs || `${name(stop.to, "es")} está cerrado hoy.`}`,
        ),
        t(
          "Look at the map again. Which way goes around the closed area?",
          "Mira el mapa otra vez. ¿Qué camino rodea la zona cerrada?",
        ),
      ),
    };
  }
  if (stop?.kind === "gap") {
    return {
      ...base,
      outcome: "blocked",
      progress: path.length / (path.length + 2),
      issue: issue(
        "route-gap",
        t("A step in the directions is missing", "Falta un paso en las indicaciones"),
        t(
          `${who.en} reached the ${name(stop.from, "en")}, but there is no path straight from there to the ${name(stop.to, "en")}.`,
          `${who.es} llegó a ${name(stop.from, "es")}, pero no hay un camino directo de allí a ${name(stop.to, "es")}.`,
        ),
        t(
          "Which place does the traveler pass in between? Add it to your directions, in order.",
          "¿Por qué lugar pasa el viajero en medio? Agrégalo a tus indicaciones, en orden.",
        ),
      ),
    };
  }
  if (reached !== ia.goal) {
    return {
      ...base,
      outcome: "partial",
      progress: path.length / (path.length + 1),
      pending: t(
        `${who.en} stopped at the ${name(reached, "en")}. Where should they go next?`,
        `${who.es} se detuvo en ${name(reached, "es")}. ¿A dónde debe ir después?`,
      ),
    };
  }
  return { ...base, outcome: "success", progress: 1 };
}

/**
 * The order the student put the steps in. Sentence by sentence; when one sentence names two steps ("the signal
 * goes up to a satellite"), a step that comes back in a later sentence is that later sentence's subject, so the
 * step named only here is placed here.
 */
function placeSteps(text, ids, mission) {
  const sentences = String(text).split(/[.!?;\n]+/).map(normalize).filter(Boolean);
  const hits = new Map(ids.map((id) => [id, sentences.map((sn) => firstMatchIndex(sn, conceptById(mission, id)?.keywords || []))]));
  const placed = [];
  sentences.forEach((_, i) => {
    const here = ids.filter((id) => !placed.includes(id) && hits.get(id)[i] >= 0);
    const later = (id) => hits.get(id).some((at, k) => k > i && at >= 0);
    const only = here.filter((id) => !later(id));
    const pick = here.length > 1 && only.length ? only : here;
    placed.push(...pick.sort((x, y) => hits.get(x)[i] - hits.get(y)[i]));
  });
  return placed;
}

function simulateSequence(text, ia, mission) {
  const order = ia.order;
  const placed = placeSteps(text, order, mission);
  let jamAt = -1;
  for (let i = 1; i < placed.length; i++) {
    if (order.indexOf(placed[i]) < order.indexOf(placed[i - 1])) {
      jamAt = i;
      break;
    }
  }
  const base = {
    type: "sequence",
    order,
    placed,
    jamAt,
    missing: order.filter((id) => !placed.includes(id)),
  };
  if (placed.length === 0) return { ...base, outcome: "idle", progress: 0 };
  if (jamAt >= 0) {
    const early = conceptById(mission, placed[jamAt]).label;
    const late = conceptById(mission, placed[jamAt - 1]).label;
    return {
      ...base,
      outcome: "blocked",
      progress: jamAt / order.length,
      issue: issue(
        "sequence-order",
        t("Steps are out of order", "Los pasos están en desorden"),
        t(
          `The process ran in your order: "${late.en}" came before "${early.en}", and it jammed.`,
          `El proceso siguió tu orden: "${late.es}" vino antes de "${early.es}", y se trabó.`,
        ),
        t(
          "Which of those two steps has to happen first? Reorder your explanation.",
          "¿Cuál de esos dos pasos tiene que ocurrir primero? Cambia el orden de tu explicación.",
        ),
      ),
    };
  }
  if (base.missing.length) {
    return {
      ...base,
      outcome: "partial",
      progress: placed.length / order.length,
      pending: t(
        "The process stopped at a gap. Which step is missing?",
        "El proceso se detuvo en un hueco. ¿Qué paso falta?",
      ),
    };
  }
  return { ...base, outcome: "success", progress: 1 };
}

function pickOption(norm, options, choice) {
  if (choice && options.some((o) => o.id === choice)) return choice;
  const named = options.filter((o) => matchesAny(norm, o.keywords || []));
  return named.length === 1 ? named[0].id : "";
}

function simulateChoice(norm, ia, choice) {
  const picked = pickOption(norm, ia.options, choice);
  const opt = ia.options.find((o) => o.id === picked) || null;
  const base = { type: "choice", choice: picked };
  if (!opt) {
    return {
      ...base,
      outcome: "partial",
      progress: 0.25,
      pending: t(
        "Choose one option above, then explain why it fits the evidence.",
        "Elige una opción arriba y explica por qué encaja con la evidencia.",
      ),
    };
  }
  if (!opt.correct) {
    return {
      ...base,
      outcome: "blocked",
      progress: 0.4,
      issue: issue(
        "choice-mismatch",
        t("The choice does not match the evidence", "La opción no coincide con la evidencia"),
        t(opt.failEn, opt.failEs),
        t(
          "Look at the evidence again. Which option explains what you see?",
          "Mira la evidencia otra vez. ¿Qué opción explica lo que ves?",
        ),
      ),
    };
  }
  return { ...base, outcome: "success", progress: 1 };
}

function simulateSteps(norm, ia, mission) {
  const done = ia.order.filter((id) => matchesAny(norm, conceptById(mission, id)?.keywords || []));
  let streak = 0;
  while (streak < ia.order.length && done.includes(ia.order[streak])) streak++;
  const base = { type: "steps", order: ia.order, done, streak };
  if (!done.length) return { ...base, outcome: "idle", progress: 0 };
  if (streak < ia.order.length) {
    const next = conceptById(mission, ia.order[streak]);
    return {
      ...base,
      outcome: "partial",
      progress: streak / ia.order.length,
      pending: next.concernPrompt || next.hint,
    };
  }
  return { ...base, outcome: "success", progress: 1 };
}

function simulateEvidence(norm, ia, choice) {
  const claim = pickOption(norm, ia.claims, choice);
  const cited = ia.evidence.filter((e) => matchesAny(norm, e.keywords)).map((e) => e.id);
  const supports = (e) => e.supports.includes(claim);
  const support = ia.evidence.filter((e) => cited.includes(e.id) && supports(e)).map((e) => e.id);
  const competing = ia.evidence.filter((e) => !supports(e)).map((e) => e.id);
  const answered = competing.filter((id) => cited.includes(id));
  const needSupport = ia.minSupport || 1;
  const rebuttal =
    !ia.requireRebuttal || (answered.length > 0 && matchesAny(norm, ia.rebuttalMarkers || []));
  const tilt = Math.max(
    -1,
    Math.min(
      1,
      (support.length - (competing.length - answered.length) * 0.5) / Math.max(2, needSupport + 1),
    ),
  );
  const base = { type: "evidence", claim, cited, support, competing, answered, tilt };
  if (!claim) {
    return {
      ...base,
      outcome: "partial",
      progress: 0.2,
      pending: t(
        "Choose the claim you will defend, then give your evidence.",
        "Elige la postura que vas a defender y da tu evidencia.",
      ),
    };
  }
  if (cited.length > 0 && support.length === 0) {
    return {
      ...base,
      outcome: "blocked",
      progress: 0.3,
      issue: issue(
        "evidence-mismatch",
        t("Evidence does not support the claim", "La evidencia no apoya la postura"),
        t(
          "The evidence you named landed on the other side of the balance. It does not support your claim.",
          "La evidencia que nombraste cayó del otro lado de la balanza. No apoya tu postura.",
        ),
        t(
          "Which evidence card supports your claim? Use that one, or change your claim.",
          "¿Qué tarjeta de evidencia apoya tu postura? Usa esa o cambia tu postura.",
        ),
      ),
    };
  }
  if (support.length < needSupport) {
    return {
      ...base,
      outcome: "partial",
      progress: 0.5,
      pending:
        needSupport > 1
          ? t(
              `Give ${needSupport} pieces of evidence that support your claim.`,
              `Da ${needSupport} evidencias que apoyen tu postura.`,
            )
          : t(
              "Name one piece of evidence that supports your claim.",
              "Nombra una evidencia que apoye tu postura.",
            ),
    };
  }
  if (!rebuttal) {
    return {
      ...base,
      outcome: "partial",
      progress: 0.75,
      pending: t(
        "Competing evidence appeared. Name one card on the other side and answer it (However, ... / Although ...).",
        "Apareció evidencia en contra. Nombra una tarjeta del otro lado y respóndela (However, ... / Although ...).",
      ),
    };
  }
  return { ...base, outcome: "success", progress: 1 };
}

/**
 * Runs the student's words through the mission's world model. Returns null for missions without one.
 * @param {object} mission  a validated mission with `interaction`
 * @param {string} text     the student's response
 * @param {{choice?: string}} [opts]  the option or claim the student selected in the world
 */
export function simulateWorld(mission, text, { choice = "" } = {}) {
  const ia = mission?.interaction;
  if (!ia) return null;
  const norm = normalize(text);
  if (!norm) return { type: ia.type, outcome: "idle", progress: 0 };
  if (ia.type === "route") return simulateRoute(text, ia);
  if (ia.type === "sequence") return simulateSequence(text, ia, mission);
  if (ia.type === "choice") return simulateChoice(norm, ia, choice);
  if (ia.type === "steps") return simulateSteps(norm, ia, mission);
  if (ia.type === "evidence") return simulateEvidence(norm, ia, choice);
  return null;
}
