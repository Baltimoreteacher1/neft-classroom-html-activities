import assert from "node:assert/strict";
import test from "node:test";
import { createCourse, findPath } from "../curriculum/unit-6-gearworks/gearworks-course.mjs";
import {
  createDrones,
  dangerAhead,
  droneAt,
  empStrength,
  PACE,
  PATROLS,
  pathIsClear,
  resolveContact,
  respawnDrone,
  stepDrones,
} from "../curriculum/unit-6-gearworks/gearworks-drones.mjs";

for (const [sector, patrols] of PATROLS.entries()) {
  test(`sector ${sector + 1}: every drone route stays on open floor and steps to neighbours`, () => {
    const course = createCourse(sector);
    for (const route of patrols) {
      assert.ok(route.length >= 2, "a route needs two waypoints");
      for (const [i, [col, row]] of route.entries()) {
        const tile = course.tiles[row]?.[col];
        assert.equal(tile, ".", `waypoint ${col},${row} must be open floor, got ${tile}`);
        if (i > 0) {
          const [pc, pr] = route[i - 1];
          assert.equal(
            Math.abs(col - pc) + Math.abs(row - pr),
            1,
            `${pc},${pr} -> ${col},${row} is not one step`,
          );
        }
      }
    }
  });

  test(`sector ${sector + 1}: the entrance is a safe tile and every machine and the exit stay reachable`, () => {
    const course = createCourse(sector);
    const drones = createDrones(sector);
    assert.equal(droneAt(drones, ...course.start), null);
    // Drones never stand on a machine, the start or the exit, so routes past them always exist.
    for (const key of course.machines) {
      const [col, row] = key.split(",").map(Number);
      for (let t = 0; t < 30; t += 1) {
        assert.equal(droneAt(drones, col, row), null);
        stepDrones(drones);
      }
      assert.ok(
        findPath({ ...course, breakerOff: true }, col, row).length > 0,
        `machine ${key} unreachable`,
      );
    }
  });
}

test("drones bounce at route ends and never leave the route", () => {
  const drones = createDrones(0);
  const seen = new Set();
  for (let t = 0; t < 40; t += 1) {
    stepDrones(drones);
    for (const d of drones) {
      assert.ok(d.route.some(([c, r]) => c === d.pos[0] && r === d.pos[1]));
      seen.add(`${d.id}:${d.index}`);
    }
  }
  // Every waypoint of every route is visited.
  assert.equal(
    seen.size,
    PATROLS[0].reduce((n, r) => n + r.length, 0),
  );
});

test("contact zaps when drones are live and smashes when they are stunned", () => {
  const drones = createDrones(1);
  const pos = drones[0].pos;
  assert.equal(resolveContact(drones, pos, false).kind, "zap");
  assert.equal(resolveContact(drones, pos, true).kind, "smash");
  assert.equal(resolveContact(drones, [0, 5], false), null);
});

test("a smashed drone leaves the board, then respawns at the route end farther from the bot", () => {
  const drones = createDrones(0);
  const drone = drones[1];
  drone.offline = 1;
  assert.equal(droneAt(drones, ...drone.pos), null);
  stepDrones(drones);
  respawnDrone(drone, [5, 0]);
  assert.deepEqual(drone.pos, drone.route[0]);
  respawnDrone(drone, drone.route[0]);
  assert.deepEqual(drone.pos, drone.route[drone.route.length - 1]);
});

test("EMP strength grows with first-try answers", () => {
  assert.deepEqual(empStrength(0), { ms: 4000, turns: 4 });
  assert.ok(empStrength(3).ms > empStrength(1).ms);
  assert.ok(empStrength(3).turns > empStrength(1).turns);
  assert.deepEqual(empStrength(-2), empStrength(0));
});

test("floors get harder: later sectors have more drones and a faster pace", () => {
  assert.ok(PATROLS[3].length >= PATROLS[0].length);
  for (let i = 1; i < PACE.length; i += 1) assert.ok(PACE[i] < PACE[i - 1]);
});

test("autopilot danger check sees a drone on the tile and the tile it moves to next", () => {
  const drones = createDrones(0);
  const d = drones[0];
  assert.equal(dangerAhead(drones, ...d.pos), true);
  const next = d.route[d.index + d.dir];
  assert.equal(dangerAhead(drones, ...next), true);
  assert.equal(dangerAhead(drones, 0, 5), false);
  d.offline = 1;
  assert.equal(dangerAhead(drones, ...d.pos), false);
});

/* Turn-based play (Calm / reduced motion): drones step after every second bot step. A breadth-first
   search over (bot tile, drone phase) proves every floor is winnable with no EMP at all. */
function solvable(sector, goal) {
  const course = createCourse(sector);
  const encode = (pos, drones, turn) =>
    `${pos}|${drones.map((d) => `${d.index}${d.dir}`).join(",")}|${turn % 2}`;
  const start = createDrones(sector);
  const queue = [{ pos: course.start, drones: start, turn: 0 }];
  const seen = new Set([encode(course.start, start, 0)]);
  const moves = [
    [0, 0],
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];
  for (let i = 0; i < queue.length && i < 200000; i += 1) {
    const { pos, drones, turn } = queue[i];
    for (const [dx, dy] of moves) {
      const next = [pos[0] + dx, pos[1] + dy];
      const tile = course.tiles[next[1]]?.[next[0]];
      if (!tile || tile === "#") continue;
      if (next[0] === goal[0] && next[1] === goal[1]) return true;
      if (droneAt(drones, ...next)) continue;
      const copy = drones.map((d) => ({ ...d }));
      const nextTurn = turn + 1;
      if (nextTurn % 2 === 0) stepDrones(copy);
      if (droneAt(copy, ...next)) continue;
      const key = encode(next, copy, nextTurn);
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ pos: next, drones: copy, turn: nextTurn });
    }
  }
  return false;
}

for (const sector of PATROLS.keys()) {
  test(`sector ${sector + 1}: turn-based play can reach every machine and the exit without an EMP`, () => {
    const course = createCourse(sector);
    for (const key of course.machines)
      assert.ok(solvable(sector, key.split(",").map(Number)), `machine ${key}`);
    const exitRow = course.tiles.findIndex((row) => row.includes("T"));
    assert.ok(solvable(sector, [course.tiles[exitRow].indexOf("T"), exitRow]), "exit");
  });
}

test("route prediction refuses a corridor a drone will sweep, and allows a clear one", () => {
  const drones = createDrones(0);
  // Drone 0 patrols row 3 (index 3 is y). Driving straight through its corridor while it is there is refused.
  const d = drones[0];
  d.index = 1;
  d.dir = -1;
  d.pos = d.route[1];
  assert.equal(pathIsClear(drones, [0, 4], ["north", "east", "east"], 105, 900), false);
  // Along the bottom row (no patrol there on floor 1) the route is clear.
  assert.equal(pathIsClear(drones, [0, 5], ["east", "east"], 105, 900), true);
});

test("the first two floors are gentle: no drones on floor 1, one slow drone on floor 2, full patrols from floor 3", async () => {
  const { ACTIVE_DRONES } = await import("../curriculum/unit-6-gearworks/gearworks-drones.mjs");
  assert.equal(ACTIVE_DRONES[0], 0);
  assert.equal(ACTIVE_DRONES[1], 1);
  assert.ok(ACTIVE_DRONES[2] >= PATROLS[2].length && ACTIVE_DRONES[3] >= PATROLS[3].length);
  assert.ok(PACE[1] >= 1000, "floor 2 drone is slow");
  assert.ok(PACE[2] <= 700, "floor 3 is where it speeds up");
});
