// Scene answers: plain rules on ids and order, no DOM and no drawing. An animation never decides whether an answer is
// right; stage.js asks these functions first and only then moves anything.
//
//   scenePlace   answer { pieceId: spotId }   right when every piece is on a spot it accepts
//   sceneFollow  answer [spotId, ...]         right when it equals the steps in order
//   sceneBuild   answer { pieceId: spotId }, or a list for `stack` and `route`; no single right scene, only "enough"
export const SCENE_TYPES = ["scenePlace", "sceneFollow", "sceneBuild"];
export const isScene = (item) => SCENE_TYPES.includes(item?.type);

const listOf = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);
/** Answers kept as an ordered list: a followed path, a stack, or a route. */
export const isListScene = (d) => d.type === "sceneFollow" || Boolean(d.stack || d.route);
export const emptyAnswer = (d) => (isListScene(d) ? [] : {});
export const accepts = (piece, spot) => Boolean(spot) && listOf(piece?.answer).includes(spot);
export const linked = (route, a, b) =>
  (route?.links || []).some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** Is `answer` finished and right (for a build: complete enough to talk or write about)? */
export function sceneCorrect(d, answer) {
  if (d.type === "scenePlace")
    return (d.pieces || []).length > 0 && d.pieces.every((p) => accepts(p, answer?.[p.id]));
  if (d.type === "sceneFollow") {
    const want = (d.steps || []).map((s) => s.answer);
    return want.length > 0 && listOf(answer).length === want.length && want.every((s, i) => answer[i] === s);
  }
  if (d.route) {
    const path = [d.route.from, ...listOf(answer)];
    return (
      path.length > 1 &&
      path.at(-1) === d.route.to &&
      path.every((s, i) => i === 0 || linked(d.route, path[i - 1], s))
    );
  }
  const n = d.stack ? listOf(answer).length : Object.values(answer || {}).filter(Boolean).length;
  return d.type === "sceneBuild" && n >= (d.min || 1);
}

/** Has the learner done everything there is to do, right or not? */
export function sceneFull(d, answer) {
  if (d.type === "scenePlace") return d.pieces.every((p) => answer?.[p.id]);
  if (d.type === "sceneFollow") return listOf(answer).length >= d.steps.length;
  return sceneCorrect(d, answer);
}

/**
 * What one move would mean: true, false, or null when the scene has no single right answer. `move` is { piece, spot }.
 * A route move is false only when the two places are not next to each other.
 */
export function judgeMove(d, answer, { piece, spot }) {
  if (d.type === "scenePlace") return accepts(d.pieces.find((p) => p.id === piece), spot);
  if (d.type === "sceneFollow") return d.steps[listOf(answer).length]?.answer === spot;
  if (d.route) return linked(d.route, listOf(answer).at(-1) || d.route.from, spot);
  return null;
}

/** The answer after a move. One thing per spot unless the spot says `many`; a displaced piece goes back to the tray. */
export function applyMove(d, answer, { piece, spot }) {
  if (d.type === "sceneFollow")
    return listOf(answer).length >= d.steps.length ? answer : [...listOf(answer), spot];
  if (d.route) return [...listOf(answer), spot];
  if (d.stack) return listOf(answer).includes(piece) ? answer : [...listOf(answer), piece];
  const next = { ...(answer || {}) };
  if (!(d.spots || []).find((s) => s.id === spot)?.many)
    for (const [p, s] of Object.entries(next)) if (s === spot) delete next[p];
  next[piece] = spot;
  return next;
}

/** Takes back the last list step, or one piece. */
export function undoMove(d, answer, piece) {
  if (isListScene(d)) return listOf(answer).slice(0, -1);
  const next = { ...(answer || {}) };
  delete next[piece ?? Object.keys(next).at(-1)];
  return next;
}

/** Drops ids a saved answer no longer has, so an edited scene can never open broken. */
export function cleanAnswer(d, answer) {
  const spots = new Set((d.spots || []).map((s) => s.id));
  const pieces = new Set((d.pieces || []).map((p) => p.id));
  if (isListScene(d)) {
    const ok = d.stack ? pieces : spots;
    return Array.isArray(answer) && answer.every((x) => ok.has(x)) ? answer : [];
  }
  return Object.fromEntries(
    Object.entries(answer && !Array.isArray(answer) ? answer : {}).filter(([p, s]) => pieces.has(p) && spots.has(s)),
  );
}

/** Problems with one descriptor, for the content validator. */
export function sceneProblems(d) {
  const p = [];
  if (!SCENE_TYPES.includes(d?.type)) return [`unknown scene type "${d?.type}"`];
  const spots = new Set((d.spots || []).map((s) => s.id));
  const pieces = new Set((d.pieces || []).map((x) => x.id));
  if (!d.stack && spots.size < 3) p.push("needs at least 3 spots");
  if (spots.size !== (d.spots || []).length) p.push("spot ids repeat");
  if (pieces.size !== (d.pieces || []).length) p.push("piece ids repeat");
  for (const x of [...(d.spots || []), ...(d.pieces || [])]) if (!x.en || !x.es) p.push(`${x.id} needs en and es names`);
  if (!d.job?.en || !d.job?.es) p.push("needs job.en and job.es");
  if (d.type === "scenePlace") {
    if (!pieces.size) p.push("needs pieces");
    for (const x of d.pieces || []) {
      const ok = listOf(x.answer);
      if (!ok.length || ok.some((s) => !spots.has(s))) p.push(`piece ${x.id} answer is not a spot`);
      if (ok.length >= spots.size) p.push(`piece ${x.id} accepts every spot`);
      for (const s of Object.keys(x.notes || {})) {
        if (!spots.has(s)) p.push(`piece ${x.id} has a note for unknown spot ${s}`);
        if (ok.includes(s)) p.push(`piece ${x.id} has a wrong-place note for a right spot ${s}`);
      }
    }
    // The tray and the spots must not line up, or the first-to-first habit solves the scene.
    const order = (d.spots || []).map((s) => s.id);
    if (d.pieces?.length > 2 && d.pieces.every((x, i) => listOf(x.answer).includes(order[i])))
      p.push("pieces and spots are listed in matching order");
  }
  if (d.type === "sceneFollow") {
    const want = (d.steps || []).map((s) => s.answer);
    if (want.length < 2) p.push("needs at least 2 steps");
    for (const s of want) if (!spots.has(s)) p.push(`step answer "${s}" is not a spot`);
    const order = (d.spots || []).map((s) => s.id);
    if (want.join() === order.slice(0, want.length).join()) p.push("spots are listed in the answer order");
  }
  if (d.type === "sceneBuild") {
    if (d.route) {
      for (const s of [d.route.from, d.route.to, ...(d.route.links || []).flat()])
        if (!spots.has(s)) p.push(`route names unknown spot "${s}"`);
    } else if (pieces.size < (d.min || 1)) p.push("has fewer pieces than it needs");
  }
  return p;
}
