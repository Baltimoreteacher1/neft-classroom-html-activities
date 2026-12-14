import assert from "node:assert/strict";
import test from "node:test";
import {
  createCourse,
  DIRECTIONS,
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
