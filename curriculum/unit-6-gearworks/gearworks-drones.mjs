/**
 * Surge drones — the opponents on each factory floor.
 *
 * Drones patrol fixed routes. Touching an active drone zaps the repair bot back to the entrance
 * (powered machines stay powered). Powering a machine fires an EMP: drones freeze and turn harmless,
 * and the bot can ram a stunned drone for a bonus bolt. When every machine is on, the alarm sounds
 * and drones move faster until the bot reaches the exit.
 *
 * The math never runs on a clock: the drones are paused whenever a question is open. In Calm mode or
 * with reduced motion, drones move one step each time the bot moves (turn-based), so the floor is a
 * planning puzzle instead of a reflex one.
 *
 * This file is pure state; gearworks.mjs owns timing and drawing.
 */

/* Patrol routes, as [col, row] waypoints walked back and forth. Each step is to an adjacent open tile,
   never onto a wall, wire, machine, start or exit (tools/gearworks-drones.test.mjs checks this). */
export const PATROLS = [
  [
    [[0, 3], [1, 3], [2, 3], [3, 3]],
    [[4, 4], [5, 4], [5, 3], [6, 3], [6, 2], [6, 1], [5, 1], [5, 0]],
  ],
  [
    [[2, 2], [2, 3], [2, 4]],
    [[2, 5], [3, 5], [4, 5]],
    [[1, 0], [2, 0], [3, 0], [4, 0], [5, 0]],
  ],
  [
    [[6, 1], [6, 2], [6, 3], [6, 4]],
    [[4, 1], [4, 2], [4, 3], [4, 4]],
    [[1, 2], [2, 2], [2, 1], [2, 0], [1, 0]],
  ],
  [
    [[3, 5], [4, 5], [5, 5], [6, 5]],
    [[2, 2], [3, 2], [4, 2]],
    [[6, 1], [6, 2], [6, 3], [6, 4]],
    [[0, 1], [0, 2], [0, 3]],
  ],
];

/** Milliseconds per drone step, by sector. The alarm multiplies these by ALARM_PACE. */
export const PACE = [1500, 1300, 680, 520];
/**
 * How many of a floor's patrols actually run. Floor 1 has none and floor 2 has a single slow drone, so students
 * learn to steer and to find the gold machine before the floor becomes a maze of surge drones from floor 3.
 */
export const ACTIVE_DRONES = [0, 1, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
export const ALARM_PACE = 0.7;
/** How long a smashed drone stays offline before it rolls back onto its route. */
export const RESPAWN_MS = 7000;
export const RESPAWN_TURNS = 8;

export function createDrones(sector) {
  return (PATROLS[sector] || []).map((route, id) => {
    const index = Math.floor(route.length / 2);
    return { id, route, index, dir: 1, pos: route[index], offline: 0, smashedOnce: false };
  });
}

/** Advances every active drone one waypoint along its route, bouncing at the ends. */
export function stepDrones(drones) {
  for (const drone of drones) {
    if (drone.offline > 0) continue;
    if (drone.route.length < 2) continue;
    let next = drone.index + drone.dir;
    if (next < 0 || next >= drone.route.length) {
      drone.dir *= -1;
      next = drone.index + drone.dir;
    }
    drone.index = next;
    drone.pos = drone.route[next];
  }
}

/** The drone on a tile, or null. Offline (smashed) drones are not on the board. */
export function droneAt(drones, col, row) {
  return drones.find((d) => d.offline <= 0 && d.pos[0] === col && d.pos[1] === row) || null;
}

/** Puts a smashed drone back at the far end of its route from the bot. */
export function respawnDrone(drone, botPos) {
  const first = drone.route[0];
  const last = drone.route[drone.route.length - 1];
  const dist = ([c, r]) => Math.abs(c - botPos[0]) + Math.abs(r - botPos[1]);
  drone.index = dist(first) >= dist(last) ? 0 : drone.route.length - 1;
  drone.dir = drone.index === 0 ? 1 : -1;
  drone.pos = drone.route[drone.index];
  drone.offline = 0;
}

/**
 * Stun length earned by powering a machine: a base EMP, plus more for each first-try answer.
 * Returned in both units so real-time and turn-based play feel the same.
 */
export function empStrength(firstTryCount) {
  const clean = Math.max(0, Math.trunc(Number(firstTryCount) || 0));
  return { ms: 4000 + clean * 2500, turns: 4 + clean * 3 };
}

/**
 * Resolves the bot sharing a tile with a drone.
 * "zap": an active drone caught the bot. "smash": the bot rammed a stunned drone.
 */
export function resolveContact(drones, botPos, stunned) {
  const drone = droneAt(drones, botPos[0], botPos[1]);
  if (!drone) return null;
  return { drone, kind: stunned ? "smash" : "zap" };
}

/**
 * True when stepping onto [col, row] now would meet a live drone: one is there, or one is about to
 * move there. Autopilot waits (real time) or stops (turn-based) instead of driving into it.
 */
export function dangerAhead(drones, col, row) {
  return drones.some((d) => {
    if (d.offline > 0) return false;
    if (d.pos[0] === col && d.pos[1] === row) return true;
    let next = d.index + d.dir;
    if (next < 0 || next >= d.route.length) next = d.index - d.dir;
    const [nc, nr] = d.route[next] || d.pos;
    return nc === col && nr === row;
  });
}

const STEP = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] };

/**
 * Predicts whether driving `steps` from `start` (one step every `stepMs`) meets a live drone.
 * `firstTickMs` is when the next drone step lands (the page knows its own timer); each step after
 * that comes every `paceMs`. A `marginMs` treats ticks that land just after the bot arrives as
 * already landed. Autopilot only sets off when this is clear.
 */
export function pathIsClear(drones, start, steps, stepMs, paceMs, firstTickMs = 0, marginMs = 80) {
  const sim = drones.map((d) => ({ ...d }));
  const ticksBy = (t) => (t + marginMs < firstTickMs ? 0 : 1 + Math.floor((t + marginMs - firstTickMs) / paceMs));
  let [x, y] = start;
  let done = 0;
  for (const [i, dir] of steps.entries()) {
    const [dx, dy] = STEP[dir];
    x += dx;
    y += dy;
    // Drones that stepped before the bot arrives, then every step while it stands on this tile.
    const arrive = (i + 1) * stepMs;
    const leave = (i + 2) * stepMs;
    while (done < ticksBy(arrive)) {
      stepDrones(sim);
      done += 1;
    }
    if (droneAt(sim, x, y)) return false;
    const last = i === steps.length - 1;
    while (!last && done < ticksBy(leave)) {
      stepDrones(sim);
      done += 1;
      if (droneAt(sim, x, y)) return false;
    }
  }
  return true;
}
