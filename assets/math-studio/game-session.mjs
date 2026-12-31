import { createDuel, createRun, MODES, SPECIALS } from "./skill-game/run.mjs";
import { optionText } from "./skill-game/view.mjs";

const int = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

export function snapshotRun(run) {
  return {
    order: [...run.order],
    queue: run.queue.map((q) => ({ ...q, opts: [...q.opts] })),
    results: run.results.map((r) => ({ ...r })),
    pos: run.pos,
    tried: [...run.tried],
    solved: run.solved,
  };
}

export function restoreRun(rounds, saved, seed) {
  const n = rounds.length;
  if (!saved || !Array.isArray(saved.order) || saved.order.length !== n) return null;
  if (new Set(saved.order).size !== n || saved.order.some((i) => !int(i, 0, n - 1))) return null;
  if (!Array.isArray(saved.queue) || saved.queue.length < n || saved.queue.length > 2 * n) return null;
  if (!Array.isArray(saved.results) || saved.results.length !== n || !Array.isArray(saved.tried)) return null;
  if (!int(saved.pos, 0, saved.queue.length - 1) || typeof saved.solved !== "boolean") return null;
  if (
    saved.queue.some(
      (q) =>
        !q ||
        !int(q.index, 0, n - 1) ||
        typeof q.again !== "boolean" ||
        !Array.isArray(q.opts) ||
        q.opts.length !== rounds[q.index].wrong.length + 1 ||
        new Set(q.opts).size !== q.opts.length ||
        q.opts.some((i) => !int(i, 0, rounds[q.index].wrong.length)) ||
        !q.opts.includes(0),
    )
  )
    return null;
  if (saved.results.some((r) => !r || !int(r.misses, 0, 100) || !(r.back === null || typeof r.back === "boolean")))
    return null;
  const current = saved.queue[saved.pos];
  if (
    saved.tried.some(
      (i, at) => !int(i, 0, current.opts.length - 1) || current.opts[i] === 0 || saved.tried.indexOf(i) !== at,
    )
  )
    return null;
  const run = createRun(rounds, { seed });
  run.order.splice(0, run.order.length, ...saved.order);
  run.queue.splice(0, run.queue.length, ...saved.queue.map((q) => ({ ...q, opts: [...q.opts] })));
  run.results.splice(0, run.results.length, ...saved.results.map((r) => ({ ...r })));
  run.pos = saved.pos;
  run.tried = [...saved.tried];
  run.solved = saved.solved;
  return run;
}

export function snapshotDuel(duel) {
  return {
    full: duel.full,
    power: duel.power,
    meter: duel.meter,
    special: duel.special,
    active: duel.active,
    choose: duel.choose,
  };
}

export function restoreDuel(total, saved) {
  const duel = createDuel(total);
  if (
    !saved ||
    saved.full !== duel.full ||
    !int(saved.power, 0, duel.full) ||
    !int(saved.meter, 0, 1) ||
    !(saved.special === null || SPECIALS.includes(saved.special)) ||
    !(saved.active === null || SPECIALS.includes(saved.active)) ||
    typeof saved.choose !== "boolean"
  )
    return null;
  Object.assign(duel, {
    power: saved.power,
    meter: saved.meter,
    special: saved.special,
    active: saved.active,
    choose: saved.choose,
  });
  return duel;
}

export function saveGameSession(state) {
  return {
    v: 1,
    level: state.level,
    mode: state.mode,
    seed: state.seed,
    phase: state.phase,
    move: state.move,
    removed: state.removed,
    clock: state.clock,
    lights: state.lights,
    grand: state.grand,
    speedRun: state.speedRun,
    run: snapshotRun(state.run),
    duel: state.duel ? snapshotDuel(state.duel) : null,
    cardPlace: Number.isInteger(state.card?.place) ? state.card.place : null,
    card: state.card ? { hit: state.card.hit, back: state.card.back, shielded: state.card.shielded } : null,
  };
}

export function gameSession(initial, onSave) {
  let saved = initial;
  return {
    active: (level, rounds) => restoreGameSession(saved, level, rounds),
    save: (state) => {
      saved = saveGameSession(state);
      onSave?.(saved);
    },
    clear: () => {
      saved = null;
      onSave?.(null);
    },
  };
}

export function restoreGameSession(data, level, rounds) {
  if (!data || data.v !== 1 || data.level !== level || !MODES.includes(data.mode) || !Number.isInteger(data.seed))
    return null;
  const run = restoreRun(rounds, data.run, data.seed);
  if (!run?.current) return null;
  const duel = data.mode === "duel" ? restoreDuel(rounds.length, data.duel) : null;
  if (data.mode === "duel" && !duel) return null;
  let card = null;
  if (data.phase === "act" || data.phase === "card") {
    const place = data.cardPlace;
    const option = run.current.opts[place];
    if (!int(place, 0, run.current.opts.length - 1) || option === undefined || (option === 0) !== run.solved) return null;
    if (option !== 0 && !run.tried.includes(place)) return null;
    const question = run.round;
    const correct = option === 0;
    const why = correct ? question.why : question.wrong[option - 1]?.why;
    if (!why) return null;
    card = {
      correct,
      first: correct ? run.tried.length === 0 : run.tried.length === 1,
      again: run.current.again,
      why,
      whyEs: correct ? question.whyEs || why : question.wrong[option - 1].whyEs || why,
      last: correct && run.last,
      picked: optionText(question, option, "en"),
      pickedEs: optionText(question, option, "es"),
      piece: correct && !run.current.again ? run.cleared - 1 : -1,
      place,
    };
    if (duel) {
      card.hit = int(data.card?.hit, 0, duel.full) ? data.card.hit : 0;
      card.back = int(data.card?.back, 0, duel.full) ? data.card.back : 0;
      card.shielded = data.card?.shielded === true;
      card.choose = duel.choose;
    }
  } else if (data.phase !== "ask" || run.solved) return null;
  return {
    mode: data.mode,
    run,
    duel,
    card,
    phase: data.phase === "act" ? "card" : data.phase,
    move: data.move === "charge" ? "charge" : "steady",
    removed:
      int(data.removed, 0, run.current.opts.length - 1) &&
      run.current.opts[data.removed] > 0 &&
      !run.tried.includes(data.removed)
        ? data.removed
        : -1,
    clock: Number.isFinite(data.clock) && data.clock >= 0 ? Math.min(86400, data.clock) : 0,
    lights: int(data.lights, 0, run.total) ? data.lights : 0,
    grand: data.grand === true,
    speedRun: data.speedRun === true,
    seed: data.seed,
  };
}

export function resumeMarkup(data, lang) {
  if (!data) return "";
  const names = {
    flight: ["Flight", "Vuelo"],
    duel: ["Showdown", "Duelo"],
    build: ["Build", "Construye"],
  };
  const mode = names[data.mode][lang === "es" ? 1 : 0];
  const n = Math.min(data.run.pos + 1, data.run.queue.length);
  const t = data.run.queue.length;
	const title = lang === "es" ? `Continúa tu juego de ${mode}` : `Continue your ${mode} game`;
	const progress = lang === "es" ? `Pregunta ${n} de ${t} · guardado en este dispositivo` : `Question ${n} of ${t} · saved on this device`;
  return `<button type="button" class="sg-resume" data-do="resume" data-k="resume"><span class="sg-resume__icon" aria-hidden="true">↻</span><span class="sg-resume__copy"><strong>${title}</strong><small>${progress}</small></span><span class="sg-resume__go" aria-hidden="true">→</span></button>`;
}
