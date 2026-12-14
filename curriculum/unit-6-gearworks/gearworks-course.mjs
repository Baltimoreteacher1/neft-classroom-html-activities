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
  return { tiles, start, position: start, cells, total: cells.size, event: "" };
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
  if (tile === "=") {
    course.position = course.start;
    course.event = "shock";
    return;
  }
  course.position = [x, y];
  const collected = course.cells.delete(`${x},${y}`);
  course.event = tile === "T" ? "dock" : collected ? "cell" : "move";
}
