const maps = [
  [
    "..#...T",
    ".C#.#..",
    "..#.#C.",
    "....#..",
    ".##...#",
    "S..C...",
  ],
  [
    "C.....T",
    ".###=##",
    "...#..C",
    ".#...#.",
    ".#=###.",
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

export const DIRECTIONS = {
  north: [0, -1],
  south: [0, 1],
  west: [-1, 0],
  east: [1, 0],
};

export function createCourse(sector) {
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
  return { tiles, start, position: start, cells, machines, total: cells.size, event: "" };
}

export function nextMachine(course) {
  return course.machines.find((key) => course.cells.has(key));
}

export function wireIsLive(course) {
  // The second machine cuts power to the exposed wires on this floor.
  return !course.breakerOff && course.cells.has(course.machines[1]);
}

export function moveBot(course, direction) {
  const [dx, dy] = DIRECTIONS[direction];
  const [col, row] = course.position;
  const x = col + dx;
  const y = row + dy;
  const tile = course.tiles[y]?.[x];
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
  course.event = tile === "T" ? "dock"
    : key === nextMachine(course) ? "machine"
    : course.cells.has(key) ? "pending"
    : "move";
}
