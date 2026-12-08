// Pure state behind the wetland-scene Rive asset (access-practice-lab/src/future-language/wetland-model.js).
// Rive never decides anything: these tests prove the scene's values come from the simulator's own model and the
// mission's own data, and that the text equivalent is announced at most once per second.
import assert from "node:assert/strict";
import { test } from "node:test";
import { runSimulationModel } from "../access-practice-lab/src/future-language/action-engine.js";
import { missionById } from "../access-practice-lab/src/future-language/catalog.js";
import {
  FISH_MAX,
  createThrottle,
  missionTargets,
  wetlandViewModel,
} from "../access-practice-lab/src/future-language/wetland-model.js";

const mission = missionById("s68-wetland-ecosystem");

test("the mission exists and uses the ecosystem-balance model", () => {
  assert.ok(mission);
  assert.equal(mission.modelId, "ecosystem-balance");
});

test("targets are read from the mission's own purpose", () => {
  assert.deepEqual(missionTargets(mission), { oxygen: 65, fish: 110 });
});

test("the parsed targets agree with the simulator's own stable rule on every slider setting", () => {
  const t = missionTargets(mission);
  const [w, r] = mission.controls;
  let flips = 0;
  for (let wetland = w.min; wetland <= w.max; wetland += w.step)
    for (let runoff = r.min; runoff <= r.max; runoff += r.step) {
      const out = runSimulationModel(mission.modelId, { wetland, runoff });
      const expected = out.oxygen >= t.oxygen && out.fishPop >= t.fish;
      assert.equal(out.stable, expected, `wetland ${wetland}, runoff ${runoff}`);
      const vm = wetlandViewModel(mission, { wetland, runoff }, out);
      assert.equal(vm.stable, out.stable, "stable is passed through, never recomputed");
      if (out.stable) flips++;
    }
  assert.ok(flips > 0, "some setting is stable, so the agreement is not vacuous");
});

test("default sliders: stressed wetland, values inside the contract ranges", () => {
  const vars = { wetland: 25, runoff: 75 };
  const out = runSimulationModel(mission.modelId, vars);
  const vm = wetlandViewModel(mission, vars, out);
  assert.equal(vm.oxygenPct, out.oxygen);
  assert.equal(vm.fishCount, out.fishPop);
  assert.equal(vm.plantGrowth, 0.25);
  assert.equal(vm.waterClarity, out.oxygen / 100);
  assert.equal(vm.stable, false);
  assert.equal(vm.oxygenTarget, 65);
  assert.equal(vm.fishTarget, 110);
});

test("restored marsh and low runoff: stable, fish saturate at the scene maximum", () => {
  const vars = { wetland: 100, runoff: 0 };
  const out = runSimulationModel(mission.modelId, vars);
  const vm = wetlandViewModel(mission, vars, out);
  assert.equal(vm.stable, true);
  assert.equal(vm.plantGrowth, 1);
  assert.ok(out.fishPop > FISH_MAX, "the simulator can exceed the drawn range");
  assert.equal(vm.fishCount, FISH_MAX);
  assert.ok(vm.oxygenPct <= 100 && vm.waterClarity <= 1);
});

test("negative: no model output gives no view model; a purpose without targets gives no target marks", () => {
  assert.equal(wetlandViewModel(mission, {}, null), null);
  assert.equal(wetlandViewModel(mission, {}, { oxygen: Number.NaN, fishPop: 3 }), null);
  const bare = { ...mission, purpose: { en: "Explain the wetland." } };
  assert.equal(missionTargets(bare), null);
  const vm = wetlandViewModel(bare, { wetland: 50 }, { oxygen: 70, fishPop: 120, stable: true });
  assert.equal("oxygenTarget" in vm, false);
  assert.equal("fishTarget" in vm, false);
  // A slider value outside the control's range is clamped, never extrapolated.
  assert.equal(
    wetlandViewModel(mission, { wetland: 400 }, { oxygen: 50, fishPop: 50 }).plantGrowth,
    1,
  );
  assert.equal(
    wetlandViewModel(mission, { wetland: -20 }, { oxygen: 50, fishPop: 50 }).plantGrowth,
    0,
  );
  // `stable` must be the boolean true, not a truthy string.
  assert.equal(
    wetlandViewModel(mission, {}, { oxygen: 50, fishPop: 50, stable: "yes" }).stable,
    false,
  );
});

function fakeClock() {
  let t = 0;
  let id = 0;
  const timers = new Map();
  return {
    now: () => t,
    setTimeout(fn, ms) {
      timers.set(++id, { at: t + ms, fn });
      return id;
    },
    clearTimeout(i) {
      timers.delete(i);
    },
    advance(ms) {
      const end = t + ms;
      for (;;) {
        const due = [...timers.entries()]
          .filter(([, v]) => v.at <= end)
          .sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        timers.delete(due[0]);
        t = due[1].at;
        due[1].fn();
      }
      t = end;
    },
  };
}

test("throttle: first update at once, a burst collapses to one trailing update with the latest text", () => {
  const clock = fakeClock();
  const calls = [];
  const announce = createThrottle((s) => calls.push([clock.now(), s]), 1000, clock);
  announce("a");
  assert.deepEqual(calls, [[0, "a"]]);
  for (let i = 0; i < 20; i++) {
    clock.advance(40);
    announce(`b${i}`);
  }
  assert.equal(calls.length, 1, "nothing more inside the first second");
  clock.advance(1000);
  assert.deepEqual(calls, [
    [0, "a"],
    [1000, "b19"],
  ]);
});

test("throttle: never more than one update in any 1000 ms window under a long drag", () => {
  const clock = fakeClock();
  const times = [];
  const announce = createThrottle(() => times.push(clock.now()), 1000, clock);
  for (let i = 0; i < 500; i++) {
    announce(i);
    clock.advance(16);
  }
  clock.advance(2000);
  assert.ok(times.length >= 8, `kept announcing during the drag (${times.length})`);
  for (let i = 1; i < times.length; i++)
    assert.ok(times[i] - times[i - 1] >= 1000, `gap ${times[i] - times[i - 1]} ms`);
});

test("throttle negative: cancel drops a pending update", () => {
  const clock = fakeClock();
  const calls = [];
  const announce = createThrottle((s) => calls.push(s), 1000, clock);
  announce("first");
  announce("second");
  announce.cancel();
  clock.advance(5000);
  assert.deepEqual(calls, ["first"]);
});
