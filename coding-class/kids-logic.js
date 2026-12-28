/* Pure game rules (no DOM), so a node test can prove every level can be won. */
(function (root) {
  "use strict";

  const DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };

  function parseMap(map) {
    const board = {
      cols: map[0].length,
      rows: map.length,
      walls: [],
      items: [],
      hero: null,
      goal: null,
    };
    map.forEach((line, y) =>
      [...line].forEach((ch, x) => {
        if (ch === "H") board.hero = [x, y];
        else if (ch === "G") board.goal = [x, y];
        else if (ch === "#") board.walls.push(`${x},${y}`);
        else if (ch === "K") board.items.push(`${x},${y}`);
      }),
    );
    return board;
  }

  /* "R3" -> three steps to the right, each remembering which block it came from. */
  function expand(program) {
    const steps = [];
    program.forEach((block, index) => {
      if (!block) return;
      const times = Number(block.slice(1)) || 1;
      for (let i = 0; i < times; i++) steps.push({ dir: block[0], index });
    });
    return steps;
  }

  /* Returns every frame of the walk, plus how it ended: "win", "bump" or "short". */
  function runWalk(level, program) {
    const board = parseMap(level.map);
    let [x, y] = board.hero;
    const left = new Set(board.items);
    const frames = [];
    for (const step of expand(program)) {
      const [dx, dy] = DIRS[step.dir];
      const nx = x + dx;
      const ny = y + dy;
      const blocked =
        nx < 0 ||
        ny < 0 ||
        nx >= board.cols ||
        ny >= board.rows ||
        board.walls.includes(`${nx},${ny}`);
      if (blocked) {
        frames.push({ x, y, index: step.index, bump: step.dir });
        return { frames, result: "bump", index: step.index };
      }
      x = nx;
      y = ny;
      const got = left.delete(`${x},${y}`) ? `${x},${y}` : null;
      frames.push({ x, y, index: step.index, got });
      if (x === board.goal[0] && y === board.goal[1] && left.size === 0)
        return { frames, result: "win" };
    }
    return { frames, result: "short", needsItem: left.size > 0 };
  }

  /* Shortest set of arrows that wins, or null when the way is closed. */
  function solve(level) {
    const board = parseMap(level.map);
    const full = (1 << board.items.length) - 1;
    const queue = [{ x: board.hero[0], y: board.hero[1], got: 0, path: [] }];
    const seen = new Set();
    while (queue.length) {
      const { x, y, got, path } = queue.shift();
      for (const [dir, [dx, dy]] of Object.entries(DIRS)) {
        const nx = x + dx;
        const ny = y + dy;
        const at = `${nx},${ny}`;
        if (nx < 0 || ny < 0 || nx >= board.cols || ny >= board.rows || board.walls.includes(at)) continue;
        const item = board.items.indexOf(at);
        const nextGot = item < 0 ? got : got | (1 << item);
        const next = [...path, dir];
        if (nx === board.goal[0] && ny === board.goal[1] && nextGot === full) return next;
        const key = `${at},${nextGot}`;
        if (seen.has(key)) continue;
        seen.add(key);
        queue.push({ x: nx, y: ny, got: nextGot, path: next });
      }
    }
    return null;
  }

  function sameMoves(level, program) {
    const made = program.filter(Boolean);
    return made.length === level.target.length && made.every((b, i) => b === level.target[i]);
  }

  /* First slot that differs from the answer, and the block that belongs there. */
  function hint(level, program) {
    for (let i = 0; i < level.sol.length; i++) {
      if (program[i] !== level.sol[i]) return { slot: i, block: level.sol[i], wrong: !!program[i] };
    }
    return {
      slot: level.sol.length,
      block: null,
      wrong: program.filter(Boolean).length > level.sol.length,
    };
  }

  const maxBlocks = (level) => {
    if (level.max) return level.max;
    if (level.type === "make") return 16;
    if (level.type === "free") return 8;
    return level.sol.length + (level.type === "walk" ? 3 : 0);
  };

  root.KidsLogic = { parseMap, expand, runWalk, sameMoves, hint, maxBlocks, solve };
})(typeof window === "undefined" ? globalThis : window);
