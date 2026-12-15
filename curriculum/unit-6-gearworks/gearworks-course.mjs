// Floors 1 and 2 are open and forgiving so every student can find the gold machine on the first try.
// Floors 3 and 4 are the real mazes. The drones and pace ramp up on the same schedule (gearworks-drones.mjs).
const maps = [
  [
    "......T",
    "..C....",
    ".#.....",
    ".......",
    ".......",
    "S..C.C.",
  ],
  [
    "C.....T",
    ".#.#.#.",
    "...=..C",
    ".#.#.#.",
    "...#...",
    "S....C.",
  ],
  [
    "T..#..C",
    "##.#.#.",
    "C..#.#.",
    ".#.=.#.",
    ".###.#.",
    "S....C.",
  ],
  [
    "C..T..C",
    ".##=##.",
    ".#...#.",
    "....=..",
    ".###.#.",
    "S.C....",
  ],
];

const sectorScraps = [
  ["0,0", "6,5"],
  ["6,5", "3,0"],
  ["6,5", "2,1"],
  ["6,5", "2,2"],
];

const sectorBoosts = [
  ["3,3"],
  ["2,2"],
  ["4,3"],
  ["0,3"],
];

export const DIRECTIONS = {
  north: [0, -1],
  south: [0, 1],
  west: [-1, 0],
  east: [1, 0],
};

export function createCourse(sector, collectedScrapKeys = []) {
  const tiles = maps[sector];
  const cells = new Set();
  let start;
  for (const [row, line] of tiles.entries()) {
    for (const [col, tile] of [...line].entries()) {
      if (tile === "C") cells.add(`${col},${row}`);
      if (tile === "S") start = [col, row];
    }
  }
  const machines = [];
  let position = start;
  while (cells.size > machines.length) {
    const nearest = [...cells]
      .filter((key) => !machines.includes(key))
      .map((key) => {
        const [x, y] = key.split(",").map(Number);
        return { key, distance: Math.abs(x - position[0]) + Math.abs(y - position[1]) };
      })
      .sort((a, b) => a.distance - b.distance)[0];
    machines.push(nearest.key);
    position = nearest.key.split(",").map(Number);
  }
  const alreadyCollected = new Set(collectedScrapKeys);
  const scraps = new Set(
    (sectorScraps[sector] || []).filter((key) => !alreadyCollected.has(`${sector}:${key}`)),
  );
  const boosts = new Set(sectorBoosts[sector] || []);
  return {
    sector,
    tiles,
    start,
    position: start,
    cells,
    machines,
    scraps,
    boosts,
    total: cells.size,
    event: "",
    pickup: "",
  };
}

export function nextMachine(course) {
  return course.machines.find((key) => course.cells.has(key));
}

export function wireIsLive(course) {
  // The second machine cuts power to the exposed wires on this floor.
  return !course.breakerOff && course.cells.has(course.machines[1]);
}

export function moveBot(course, direction) {
  const delta = DIRECTIONS[direction];
  if (!delta) return;
  const [dx, dy] = delta;
  const [col, row] = course.position;
  const x = col + dx;
  const y = row + dy;
  const tile = course.tiles[y]?.[x];
  course.pickup = "";
  if (!tile || tile === "#") {
    course.event = "blocked";
    return;
  }
  if (tile === "T" && course.cells.size) {
    course.event = "locked";
    return;
  }
  if (tile === "=" && wireIsLive(course)) {
    course.position = course.start;
    course.event = "shock";
    return;
  }
  course.position = [x, y];
  const key = `${x},${y}`;
  if (course.scraps?.has(key)) {
    course.scraps.delete(key);
    course.pickup = "scrap";
  } else if (course.boosts?.has(key)) {
    course.pickup = "boost";
  }
  course.event = tile === "T" ? "dock"
    : key === nextMachine(course) ? "machine"
    : course.cells.has(key) ? "pending"
    : "move";
}

/**
 * Finds the shortest safe sequence of moves from `course.position` to `[targetCol, targetRow]`.
 * Avoids walls, live wires, and locked exits so click/tap navigation never walks into a hazard.
 */
export function findPath(course, targetCol, targetRow) {
  const goalKey = `${targetCol},${targetRow}`;
  const startKey = `${course.position[0]},${course.position[1]}`;
  if (goalKey === startKey) return [];
  const goalTile = course.tiles[targetRow]?.[targetCol];
  if (!goalTile || goalTile === "#") return [];
  if (goalTile === "=" && wireIsLive(course)) return [];
  if (goalTile === "T" && course.cells.size) return [];

  const activeTarget = nextMachine(course);
  const queue = [{ pos: course.position, steps: [] }];
  const visited = new Set([startKey]);

  for (const { pos: [x, y], steps } of queue) {
    for (const [dir, [dx, dy]] of Object.entries(DIRECTIONS)) {
      const nx = x + dx;
      const ny = y + dy;
      const nKey = `${nx},${ny}`;
      if (visited.has(nKey)) continue;
      const tile = course.tiles[ny]?.[nx];
      if (!tile || tile === "#") continue;
      if (tile === "=" && wireIsLive(course)) continue;
      if (tile === "T" && course.cells.size) continue;
      const nextSteps = [...steps, dir];
      if (nKey === goalKey) return nextSteps;
      // Stepping onto the active gold machine or unlocked exit opens/docks immediately, so don't path through them.
      if (nKey === activeTarget || (tile === "T" && !course.cells.size)) {
        visited.add(nKey);
        continue;
      }
      visited.add(nKey);
      queue.push({ pos: [nx, ny], steps: nextSteps });
    }
  }
  return [];
}
