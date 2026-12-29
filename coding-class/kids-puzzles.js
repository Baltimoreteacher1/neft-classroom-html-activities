/* Makes the extra Practice and Challenge puzzles. Seeded, so every student gets the same
   puzzles and the node test can prove each one can be won. */
(function (root) {
  "use strict";

  function seeded(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    next.int = (n) => Math.floor(next() * n);
    next.from = (list) => list[next.int(list.length)];
    next.mix = (list) => {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i--) {
        const j = next.int(i + 1);
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    };
    return next;
  }

  const STEP = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  const DIRS = ["U", "D", "L", "R"];

  /* A path that never crosses itself. Returns visited cells and the moves. */
  function path(rand, cols, rows, length) {
    for (let tries = 0; tries < 500; tries++) {
      const cells = [[rand.int(cols), rand.int(rows)]];
      const moves = [];
      while (moves.length < length) {
        const [x, y] = cells[cells.length - 1];
        const open = DIRS.filter((d) => {
          const nx = x + STEP[d][0];
          const ny = y + STEP[d][1];
          return (
            nx >= 0 &&
            ny >= 0 &&
            nx < cols &&
            ny < rows &&
            !cells.some(([cx, cy]) => cx === nx && cy === ny)
          );
        });
        if (!open.length) break;
        /* Lean towards going straight, so paths are easy to read. */
        const last = moves[moves.length - 1];
        const dir = open.includes(last) && rand() < 0.55 ? last : rand.from(open);
        moves.push(dir);
        cells.push([x + STEP[dir][0], y + STEP[dir][1]]);
      }
      if (moves.length === length) return { cells, moves };
    }
    throw new Error(`no path ${cols}x${rows} of ${length}`);
  }

  function drawMap(rand, cols, rows, cells, walls, keyAt) {
    const grid = Array.from({ length: rows }, () => Array(cols).fill("."));
    const free = [];
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++)
        if (!cells.some(([cx, cy]) => cx === x && cy === y)) free.push([x, y]);
    for (const [x, y] of rand.mix(free).slice(0, walls)) grid[y][x] = "#";
    const [hx, hy] = cells[0];
    const [gx, gy] = cells[cells.length - 1];
    grid[hy][hx] = "H";
    grid[gy][gx] = "G";
    if (keyAt) grid[cells[keyAt][1]][cells[keyAt][0]] = "K";
    return grid.map((row) => row.join(""));
  }

  function walk(rand, { cols, rows, steps, walls = 0, key = false }) {
    const { cells, moves } = path(rand, cols, rows, steps);
    const map = drawMap(rand, cols, rows, cells, walls, key ? Math.ceil(steps / 2) : 0);
    return {
      type: "walk",
      say: key ? "Get the key. Then go to the goal." : "Help me get there!",
      map,
      blocks: DIRS,
      sol: moves,
    };
  }

  /* Straight legs that turn, answered with repeat blocks. */
  function loops(rand, { legs, long }) {
    const cols = long + 1;
    const rows = long + 1;
    for (let tries = 0; tries < 500; tries++) {
      let x = rand.int(cols);
      let y = rand.int(rows);
      const cells = [[x, y]];
      const sol = [];
      let flat = rand() < 0.5;
      for (let leg = 0; leg < legs; leg++, flat = !flat) {
        const times = 2 + rand.int(long - 1);
        const dir = rand.from(flat ? ["L", "R"] : ["U", "D"]);
        const made = [];
        for (let i = 0; i < times; i++) {
          x += STEP[dir][0];
          y += STEP[dir][1];
          if (
            x < 0 ||
            y < 0 ||
            x >= cols ||
            y >= rows ||
            cells.some(([cx, cy]) => cx === x && cy === y)
          )
            break;
          made.push([x, y]);
        }
        if (made.length !== times) break;
        cells.push(...made);
        sol.push(`${dir}${times}`);
      }
      if (sol.length !== legs) continue;
      const extra = `${rand.from(DIRS)}${2 + rand.int(long - 1)}`;
      return {
        type: "walk",
        say: `Use only ${legs} big blocks.`,
        map: drawMap(rand, cols, rows, cells, 2),
        blocks: rand.mix([...new Set([...sol, extra])]),
        sol,
        max: legs,
      };
    }
    throw new Error("no loop path");
  }

  /* A walk with one wrong arrow already in the code. */
  function bug(rand, shape) {
    const level = walk(rand, shape);
    let start;
    /* Some wrong arrows still reach the goal; keep picking until the bug really breaks it. */
    do {
      const at = rand.int(level.sol.length);
      start = [...level.sol];
      start[at] = rand.from(DIRS.filter((d) => d !== level.sol[at]));
    } while (root.KidsLogic.runWalk(level, start).result === "win");
    return { ...level, say: "One arrow is wrong. Find the bug and fix it.", start };
  }

  function copy(rand, { say, blocks, length }) {
    const target = Array.from({ length }, () => rand.from(blocks));
    return { type: "copy", say, blocks, target, sol: target };
  }

  const SETS = [
    ["⭐", "🌙", "☀️"],
    ["🐸", "🦆", "🐶"],
    ["🍎", "🍌", "🍇"],
    ["🔴", "🔵", "🟢"],
    ["👑", "💎", "🧙"],
    ["🎈", "🎂", "🎁"],
  ];
  function pattern(rand, { units }) {
    const set = rand.mix(rand.from(SETS));
    const unit = [...rand.from(units)].map((ch) => set["ABC".indexOf(ch)]);
    const length = unit.length * 2 + rand.int(unit.length);
    const row = Array.from({ length }, (_, i) => unit[i % unit.length]);
    return {
      type: "pattern",
      say: "What comes next?",
      row,
      options: rand.mix(set),
      answer: unit[length % unit.length],
    };
  }

  const RULES = [
    {
      say: "Ghost says BOO. Cat says MEOW.",
      rules: [
        ["👻", "BOO"],
        ["🐱", "MEOW"],
      ],
    },
    {
      say: "Rain: umbrella. Sun: hat.",
      rules: [
        ["🌧️", "☂️"],
        ["☀️", "🧢"],
      ],
    },
    {
      say: "Red means stop. Green means go.",
      rules: [
        ["🔴", "✋"],
        ["🟢", "🏃"],
      ],
    },
    {
      say: "Feed the pets!",
      rules: [
        ["🐶", "🦴"],
        ["🐰", "🥕"],
        ["🐱", "🐟"],
      ],
    },
    {
      say: "Put each thing away.",
      rules: [
        ["🍎", "🧺"],
        ["📘", "🎒"],
        ["🧸", "📦"],
      ],
    },
    {
      say: "Where does it go?",
      rules: [
        ["🐟", "🌊"],
        ["🐦", "🌳"],
        ["🐝", "🌸"],
      ],
    },
  ];
  function rule(rand, { set, rounds }) {
    const pick = RULES[set % RULES.length];
    return {
      type: "rule",
      say: pick.say,
      rules: pick.rules,
      rounds: Array.from({ length: rounds }, () => {
        const [item, answer] = rand.from(pick.rules);
        return { item, answer };
      }),
    };
  }

  root.KidsPuzzles = { seeded, walk, loops, bug, copy, pattern, rule };
})(typeof window === "undefined" ? globalThis : window);
