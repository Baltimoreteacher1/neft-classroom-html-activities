// Pure state for the Chesapeake Wetland Rive scene (rive/wetland-scene/, contract rive/wetland-scene/contract.json).
//
// Rive never decides anything: the simulator's own runSimulationModel("ecosystem-balance") computes oxygen, fish
// and `stable`; this module only maps that output (and the mission's own slider ranges and stated targets) onto
// the scene's view model. No DOM, no timers of its own, so node:test can prove it (tools/wetland-scene-rive.test.mjs).

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const finite = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

/** Scene ranges from the contract: fishCount is drawn 0..200 (the simulator can report more; the scene saturates). */
export const FISH_MAX = 200;

/**
 * The mission's own targets, read from its stated purpose ("Stabilize oxygen (≥65%) and fish population (≥110)"),
 * so the scene's target marks are never retyped. Returns null when the purpose does not state both.
 */
export function missionTargets(mission) {
  const text = String(mission?.purpose?.en || "");
  // A target is written either "oxygen ≥ 65%" or in plain words, "oxygen to 65% or more".
  const target = (word) => {
    const m = text.match(
      new RegExp(`${word}[^≥\\d]*(?:≥\\s*(\\d+(?:\\.\\d+)?)|(\\d+(?:\\.\\d+)?)\\s*%?\\s*or more)`, "i"),
    );
    return m ? Number(m[1] ?? m[2]) : null;
  };
  const oxygen = target("oxygen");
  const fish = target("fish");
  if (oxygen === null || fish === null) return null;
  return { oxygen, fish };
}

/** 0..1 position of `value` inside a mission control's own min..max. */
function controlFraction(mission, id, value) {
  const c = (mission?.controls || []).find((x) => x.id === id);
  const min = finite(c?.min, 0);
  const max = finite(c?.max, 100);
  if (max <= min) return 0;
  return clamp((finite(value, min) - min) / (max - min), 0, 1);
}

/**
 * View-model values for the wetland scene.
 *   mission  the s68-wetland-ecosystem mission (controls, purpose)
 *   vars     the slider values the simulator ran with ({ wetland, runoff })
 *   out      runSimulationModel("ecosystem-balance", vars) → { oxygen, fishPop, stable }
 */
export function wetlandViewModel(mission, vars, out) {
  if (!out || !Number.isFinite(Number(out.oxygen)) || !Number.isFinite(Number(out.fishPop)))
    return null;
  const oxygenPct = clamp(Math.round(Number(out.oxygen)), 0, 100);
  const values = {
    oxygenPct,
    fishCount: clamp(Math.round(Number(out.fishPop)), 0, FISH_MAX),
    // Marsh grass height = how much of the marsh the student restored (the wetland slider, in its own range).
    plantGrowth: Number(controlFraction(mission, "wetland", vars?.wetland).toFixed(3)),
    // Water clarity follows the simulator's dissolved oxygen: murky, low-oxygen water clears as oxygen rises.
    waterClarity: Number((oxygenPct / 100).toFixed(3)),
    stable: out.stable === true,
  };
  const t = missionTargets(mission);
  if (t) {
    values.oxygenTarget = clamp(t.oxygen, 0, 100);
    values.fishTarget = clamp(t.fish, 0, FISH_MAX);
  }
  return values;
}

/**
 * At most one call per `intervalMs`: the first call runs at once, later calls inside the window collapse into one
 * trailing call with the latest arguments. `clock` is injectable for tests ({ now, setTimeout, clearTimeout }).
 */
export function createThrottle(fn, intervalMs = 1000, clock = globalThis) {
  const now = () => (clock.now ? clock.now() : Date.now());
  let last = Number.NEGATIVE_INFINITY;
  let timer = null;
  let pending = null;
  const run = () => {
    timer = null;
    last = now();
    const args = pending;
    pending = null;
    fn(...args);
  };
  const throttled = (...args) => {
    pending = args;
    const wait = last + intervalMs - now();
    if (wait <= 0 && timer === null) run();
    else if (timer === null) timer = clock.setTimeout(run, Math.max(0, wait));
  };
  throttled.cancel = () => {
    if (timer !== null) clock.clearTimeout(timer);
    timer = null;
    pending = null;
  };
  return throttled;
}
