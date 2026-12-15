import assert from "node:assert/strict";
import test from "node:test";
import {
  createCourse,
  DIRECTIONS,
  findPath,
  moveBot,
  nextMachine,
  wireIsLive,
} from "../curriculum/unit-6-gearworks/gearworks-course.mjs";

function route(course, goal) {
  const queue = [{ position: course.position, steps: [] }];
  const visited = new Set();
  for (const {
    position: [x, y],
    steps,
  } of queue) {
    const key = `${x},${y}`;
    const tile = course.tiles[y]?.[x];
    if (
      visited.has(key) ||
      !tile ||
      tile === "#" ||
      tile === "=" ||
      (tile === "T" && course.cells.size)
    )
      continue;
    if (key === goal) return steps;
    visited.add(key);
    for (const [direction, [dx, dy]] of Object.entries(DIRECTIONS)) {
      queue.push({ position: [x + dx, y + dy], steps: [...steps, direction] });
    }
  }
  assert.fail(`No path to ${goal}`);
}

test("each sector allows every cell to be collected and the terminal reached", () => {
  for (let sector = 0; sector < 4; sector += 1) {
    const course = createCourse(sector);
    assert.equal(course.total, 3);
    for (const key of course.machines) {
      assert.equal(nextMachine(course), key);
      for (const direction of route(course, key)) moveBot(course, direction);
      assert.equal(course.event, "machine");
      assert.equal(course.cells.has(key), true);
      course.cells.delete(key);
    }
    const row = course.tiles.findIndex((line) => line.includes("T"));
    const terminal = `${course.tiles[row].indexOf("T")},${row}`;
    for (const direction of route(course, terminal)) moveBot(course, direction);
    assert.equal(course.event, "dock");
  }
});

test("walls and locked terminals block movement, and wires reset position without restoring cells", () => {
  const course = createCourse(1);
  course.position = [5, 0];
  moveBot(course, "east");
  assert.equal(course.event, "locked");
  assert.deepEqual(course.position, [5, 0]);
  moveBot(course, "south");
  assert.equal(course.event, "blocked");
  assert.deepEqual(course.position, [5, 0]);
  course.cells.delete([...course.cells][0]);
  course.position = [4, 0];
  moveBot(course, "south");
  assert.equal(course.event, "shock");
  assert.deepEqual(course.position, course.start);
  assert.equal(course.cells.size, 2);
  assert.equal(wireIsLive(course), true);

  course.cells.delete(course.machines[1]);
  course.position = [4, 0];
  moveBot(course, "south");
  assert.equal(course.event, "move");
  assert.deepEqual(course.position, [4, 1]);
});

test("findPath navigates safely to machines and scraps without crossing live wires or locked exits", () => {
  for (let sector = 0; sector < 4; sector += 1) {
    const course = createCourse(sector);
    assert.equal(course.scraps.size, 2, `sector ${sector} starts with 2 scrap bolts`);
    for (const scrapKey of course.scraps) {
      const [sx, sy] = scrapKey.split(",").map(Number);
      assert.equal(course.tiles[sy][sx], ".", `scrap ${scrapKey} sits on clear floor`);
    }
    const firstTarget = nextMachine(course);
    const [mx, my] = firstTarget.split(",").map(Number);
    const steps = findPath(course, mx, my);
    assert.ok(steps.length > 0, `sector ${sector} has path to first machine`);
    for (const dir of steps) moveBot(course, dir);
    assert.equal(course.event, "machine");
  }

  // Locked exit and live wire are rejected by findPath
  const sector1 = createCourse(1);
  assert.deepEqual(findPath(sector1, 6, 0), [], "cannot path onto locked exit");
  assert.deepEqual(findPath(sector1, 4, 1), [], "cannot path onto live wire");

  // Collecting a scrap removes it and sets pickup = scrap; reload omits already-collected scraps
  const sector0 = createCourse(0);
  const pathToScrap = findPath(sector0, 6, 5);
  assert.ok(pathToScrap.length > 0);
  for (const dir of pathToScrap) moveBot(sector0, dir);
  assert.equal(sector0.pickup, "scrap");
  assert.equal(sector0.scraps.has("6,5"), false);

  const reloaded = createCourse(0, ["0:6,5"]);
  assert.equal(reloaded.scraps.has("6,5"), false);
  assert.equal(reloaded.scraps.has("0,0"), true);
});
