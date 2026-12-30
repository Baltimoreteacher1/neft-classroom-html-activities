/* The harder paths. Every puzzle is seeded (same for everyone) and checked with the solver,
   so it can be won and really needs the number of steps it claims. */
(function (root) {
  "use strict";
  const P = root.KidsPuzzles;
  const L = root.KidsLogic;
  const DIRS = ["U", "D", "L", "R"];
  const TURNS = ["^", "<", ">"];

  const PATHS = [
    { id: "explorer", icon: "🚀", name: "Explorer", say: "Bigger puzzles to try." },
    { id: "master", icon: "🔥", name: "Master", say: "Big brain puzzles." },
  ];

  /* Random board with a hero, goal, rocks and stars, kept only if the best way is long enough. */
  function field(rand, o) {
    for (let tries = 0; tries < 4000; tries++) {
      const cells = [];
      for (let y = 0; y < o.rows; y++) for (let x = 0; x < o.cols; x++) cells.push([x, y]);
      const mixed = rand.mix(cells);
      const grid = Array.from({ length: o.rows }, () => Array(o.cols).fill("."));
      const put = (ch) => {
        const [x, y] = mixed.pop();
        grid[y][x] = ch;
      };
      put("H");
      put("G");
      for (let i = 0; i < (o.stars || 0); i++) put("K");
      for (let i = 0; i < o.walls; i++) put("#");
      const level = { type: "walk", map: grid.map((r) => r.join("")) };
      if (o.turns) Object.assign(level, { turns: true, face: rand.int(4) });
      const sol = L.solve(level);
      if (sol && sol.length >= o.min && sol.length <= o.most) return { ...level, sol };
    }
    throw new Error(`no field ${JSON.stringify(o)}`);
  }

  /* True when some code with fewer blocks than the answer also wins. */
  function shortcut(level, count) {
    const tryOne = (program) =>
      program.length &&
      L.runWalk(level, program).result === "win" &&
      program.length < count;
    const search = (program) =>
      tryOne(program) ||
      (program.length < count - 1 && level.blocks.some((b) => search([...program, b])));
    return search([]);
  }

  /* Repeat blocks that hold two moves, like "right, down" three times. */
  function stairs(rand, { groups, extra }) {
    const step = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
    for (let tries = 0; tries < 4000; tries++) {
      const sol = [];
      for (let g = 0; g < groups; g++) {
        const unit = rand.from(["L", "R"]) + rand.from(["U", "D"]);
        sol.push(`${rand() < 0.5 ? unit : unit[1] + unit[0]}${2 + rand.int(2)}`);
      }
      for (let e = 0; e < extra; e++) sol.push(`${rand.from(DIRS)}${2 + rand.int(2)}`);
      const order = rand.mix(sol);
      let x = 0;
      let y = 0;
      const cells = [[0, 0]];
      for (const s of L.expand(order)) {
        x += step[s.dir][0];
        y += step[s.dir][1];
        cells.push([x, y]);
      }
      if (new Set(cells.map(String)).size !== cells.length) continue;
      const xs = cells.map((c) => c[0]);
      const ys = cells.map((c) => c[1]);
      const cols = Math.max(...xs) - Math.min(...xs) + 1;
      const rows = Math.max(...ys) - Math.min(...ys) + 1;
      if (cols > 8 || rows > 7 || cols < 3 || rows < 3) continue;
      const moved = cells.map(([cx, cy]) => [cx - Math.min(...xs), cy - Math.min(...ys)]);
      const grid = Array.from({ length: rows }, () => Array(cols).fill("."));
      const free = [];
      for (let cy = 0; cy < rows; cy++)
        for (let cx = 0; cx < cols; cx++)
          if (!moved.some(([a, b]) => a === cx && b === cy)) free.push([cx, cy]);
      for (const [cx, cy] of rand.mix(free).slice(0, Math.ceil(free.length / 3))) grid[cy][cx] = "#";
      grid[moved[0][1]][moved[0][0]] = "H";
      const end = moved[moved.length - 1];
      grid[end[1]][end[0]] = "G";
      const other = `${order[0].replace(/\d+$/, "")}${order[0].endsWith("2") ? 3 : 2}`;
      const blocks = rand.mix([...new Set([...order, other, `${rand.from(DIRS)}2`])]);
      const level = {
        type: "walk",
        say: `Repeat blocks do 2 moves again and again. Use only ${order.length} blocks.`,
        map: grid.map((r) => r.join("")),
        blocks,
        sol: order,
        max: order.length,
      };
      if (L.runWalk(level, order).result === "win" && !shortcut(level, order.length)) return level;
    }
    throw new Error("no stairs");
  }

  const ramp = (from, to, i, n) => Math.round(from + ((to - from) * i) / Math.max(1, n - 1));

  /* [id, icon, name, count, make(rand, i, hard)] */
  const KINDS = [
    [
      "maze",
      "🧭",
      "Big Maze",
      8,
      (r, i, hard) => ({
        ...field(r, {
          cols: hard ? 7 : 5,
          rows: hard ? 6 : 5,
          walls: hard ? 14 : 7,
          min: hard ? ramp(9, 15, i, 8) : ramp(6, 9, i, 8),
          most: hard ? 22 : 14,
        }),
        say: "Find a way through the big maze.",
        blocks: DIRS,
        smart: true,
      }),
    ],
    [
      "stars",
      "⭐",
      "Get All Stars",
      8,
      (r, i, hard) => ({
        ...field(r, {
          cols: hard ? 6 : 5,
          rows: hard ? 5 : 4,
          walls: hard ? 7 : 3,
          stars: hard ? 3 : 2,
          min: hard ? ramp(9, 13, i, 8) : ramp(5, 8, i, 8),
          most: hard ? 18 : 12,
        }),
        item: "⭐",
        say: "Get every star. Then go to the goal.",
        blocks: DIRS,
        smart: true,
      }),
    ],
    [
      "robot",
      "🤖",
      "Robot Turns",
      8,
      (r, i, hard) => ({
        ...field(r, {
          cols: hard ? 5 : 4,
          rows: hard ? 5 : 4,
          walls: hard ? 6 : 2,
          turns: true,
          min: hard ? ramp(7, 11, i, 8) : ramp(3, 7, i, 8),
          most: hard ? 14 : 9,
        }),
        say: "Robot code! Go forward, or turn. The orange arrow shows the front.",
        blocks: TURNS,
        smart: true,
      }),
    ],
    [
      "repeat",
      "🔁",
      "Repeat Power",
      8,
      (r, i, hard) => {
        if (hard) return stairs(r, { groups: i < 4 ? 1 : 2, extra: 1 });
        for (;;) {
          const level = P.loops(r, { legs: i < 4 ? 2 : 3, long: 4 });
          if (!shortcut(level, level.max)) return level;
        }
      },
    ],
    [
      "bugs",
      "🐞",
      "Bug Hunt",
      8,
      (r, i, hard) => {
        const level = field(r, {
          cols: hard ? 6 : 5,
          rows: hard ? 5 : 4,
          walls: hard ? 8 : 4,
          min: hard ? ramp(7, 11, i, 8) : ramp(4, 7, i, 8),
          most: 14,
        });
        const bugs = hard ? 2 : 1;
        let start;
        do {
          start = [...level.sol];
          for (const at of r.mix(level.sol.map((_, k) => k)).slice(0, bugs))
            start[at] = r.from(DIRS.filter((d) => d !== level.sol[at]));
        } while (L.runWalk(level, start).result === "win");
        return {
          ...level,
          say: bugs > 1 ? "Two arrows are wrong. Find both bugs!" : "One arrow is wrong. Find the bug.",
          blocks: DIRS,
          start,
          max: level.sol.length,
        };
      },
    ],
    [
      "guess",
      "🔮",
      "Where Will It Stop?",
      8,
      (r, i, hard) => {
        const level = field(r, {
          cols: hard ? 6 : 5,
          rows: hard ? 5 : 4,
          walls: hard ? 6 : 3,
          turns: hard,
          min: hard ? ramp(5, 10, i, 8) : ramp(3, 7, i, 8),
          most: hard ? 14 : 10,
        });
        const end = L.runWalk(level, level.sol).end;
        return {
          ...level,
          type: "guess",
          map: level.map.map((row) => row.replace("G", ".")),
          code: level.sol,
          answer: `${end.x},${end.y}`,
          say: "Read the code. Tap the square where it stops.",
        };
      },
    ],
    [
      "short",
      "✂️",
      "Fewest Blocks",
      8,
      (r, i, hard) => {
        const level = field(r, {
          cols: hard ? 7 : 5,
          rows: hard ? 5 : 4,
          walls: hard ? 11 : 5,
          min: hard ? ramp(8, 13, i, 8) : ramp(5, 8, i, 8),
          most: hard ? 18 : 11,
        });
        return {
          ...level,
          say: `Find the shortest way. You only get ${level.sol.length} blocks.`,
          blocks: DIRS,
          max: level.sol.length,
          smart: true,
        };
      },
    ],
  ];

  /* A bonus that fits the week's own idea. */
  const DANCE = { blocks: ["jump", "spin", "shake", "grow"], say: "Copy the long dance." };
  const TACO = {
    blocks: ["shell", "meat", "cheese", "leaf", "tomato"],
    say: "Make the giant taco. Go in order.",
  };
  const SPECIALS = {
    2: ["dance", "🕺", "Mega Dance", 8, (r, i, hard) =>
      P.copy(r, { ...DANCE, length: hard ? ramp(8, 12, i, 8) : ramp(5, 8, i, 8) })],
    4: ["taco", "🌮", "Giant Taco", 8, (r, i, hard) =>
      P.copy(r, { ...TACO, length: hard ? ramp(8, 12, i, 8) : ramp(5, 8, i, 8) })],
    7: ["patterns", "🧩", "Tricky Patterns", 8, (r, i, hard) =>
      P.pattern(r, { units: hard ? ["ABCB", "AABBC", "ABCCB", "AABAC"] : ["ABC", "AABB", "ABAC"] })],
    9: ["rules", "🚦", "Fast Rules", 8, (r, i, hard) =>
      P.rule(r, { set: 3 + (i % 3), rounds: hard ? 10 : 6 })],
  };

  const builder = (cols, rows, rocks, say) => ({
    type: "make",
    say,
    rocks,
    max: 30,
    blocks: DIRS,
    map: Array.from({ length: rows }, (_, y) =>
      Array.from({ length: cols }, (_, x) =>
        x === 0 && y === 0 ? "H" : x === cols - 1 && y === rows - 1 ? "G" : ".",
      ).join(""),
    ),
  });

  function build(weekNum, pathId) {
    const at = PATHS.findIndex((p) => p.id === pathId);
    const hard = pathId === "master";
    const kinds = SPECIALS[weekNum] ? [SPECIALS[weekNum], ...KINDS] : KINDS;
    const seen = new Set();
    const stops = kinds.map(([id, icon, name, count, makeOne]) => {
      const salt = [...id].reduce((sum, ch) => sum * 31 + ch.charCodeAt(0), 7);
      const list = [];
      for (let seed = 0; list.length < count; seed++) {
        const rand = P.seeded(salt * 1000 + weekNum * 97 + at * 13 + seed * 7919);
        const level = makeOne(rand, list.length, hard);
        const key = JSON.stringify([level.map, level.sol, level.row, level.rounds]);
        if (seen.has(key)) continue;
        seen.add(key);
        list.push(level);
      }
      return { id, icon, name, list };
    });
    stops.push({
      id: "builder",
      icon: "🎨",
      name: "Maze Builder",
      list: hard
        ? [
            builder(7, 6, 10, "Build a giant maze with 10 rocks or more. Then code it."),
            builder(7, 6, 14, "Make it very tricky: 14 rocks. Then code it."),
            builder(8, 6, 16, "Boss maze! A friend builds it, you code it."),
          ]
        : [
            builder(6, 5, 6, "Build a maze with 6 rocks or more. Then code it."),
            builder(6, 5, 8, "Add 8 rocks. Then code your way out."),
            builder(6, 5, 7, "A friend builds the maze. You code it."),
          ],
    });
    const activities = [];
    for (const stop of stops) {
      stop.from = activities.length;
      stop.count = stop.list.length;
      activities.push(...stop.list);
    }
    return { stops, activities };
  }

  root.KidsPaths = { PATHS, build };
})(typeof window === "undefined" ? globalThis : window);
