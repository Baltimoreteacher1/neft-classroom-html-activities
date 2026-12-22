// The Final Reality — simulation rules. No DOM. Deterministic.
//
// Player action -> mathematics -> state change -> visible result:
//   set the value a stopped wheel needs and throw its lever -> judge() compares the value
//   with what the wheel needs -> the machine runs on exactly that value -> right: the wheel
//   turns one notch and keeps turning; wrong: it grinds, slips or overshoots by the size of
//   the miss, and the same dials are free again at once.

import { judge, KINDS, legal } from "./math.js";

/** Ticks from the lever to the moment the machine has shown its answer. */
export const RUN = 126;
/** The ending, in ticks: four wheels turning, or the whole machine for twenty seconds. */
export const HALF = 420;
export const WHOLE = 1200;

export const task = (w) => (w.at < 0 ? null : w.tasks[w.at]);
export const left = (w) => w.done.filter((d) => !d).length;
/** Units 6 to 9 come second: with them the whole machine runs. */
export const whole = (w) => w.level % 2 === 1;
export const endAt = (w) => (whole(w) ? WHOLE : HALF);
/** Is the lever free: before the first try, or after a miss? */
export const free = (w) => w.phase === "set" || w.phase === "miss";

function step(w, _mask, _prev, ev) {
  if (w.phase === "hall" || w.over) return;
  w.t++;
  if (w.phase === "run" && w.t === RUN) {
    const k = task(w);
    const j = judge(k, w.v);
    const { lesson, mechanic } = KINDS[k.kind];
    if (j.ok) w.done[w.at] = 1;
    else w.misses[w.at]++;
    w.phase = j.ok ? "won" : "miss";
    ev.push({ type: "outcome", ok: j.ok, key: j.key, vars: j.vars, mechanic, lesson, misconception: j.tag, detail: { kind: k.kind, v: [...w.v] } });
  } else if (w.phase === "finale" && w.t >= endAt(w)) {
    w.over = 1;
    ev.push({ type: "complete" });
  }
}

function apply(w, a, ev) {
  switch (a.type) {
    case "open":
      if (w.phase === "run" || w.phase === "finale" || !w.tasks[a.i] || w.done[a.i]) return;
      w.at = a.i;
      w.phase = "set";
      w.t = 0;
      w.v = null;
      ev.push({ type: "open" });
      return;
    case "leave":
      if (w.phase === "run" || w.phase === "finale" || w.phase === "hall") return;
      w.at = -1;
      w.t = 0;
      w.v = null;
      w.phase = left(w) ? "hall" : "finale";
      ev.push({ type: w.phase === "finale" ? "finale" : "hall" });
      return;
    case "commit":
      if (!free(w) || !legal(task(w), a.v)) return;
      w.v = [...a.v];
      w.t = 0;
      w.phase = "run";
      ev.push({ type: "throw" });
      return;
    case "skip":
      if (w.phase === "finale") w.t = Math.max(w.t, endAt(w) - 1);
  }
}

export const rules = { step, apply };
