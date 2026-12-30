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

  /* "R3" -> three steps right; "RD2" -> right, down, right, down. Each step remembers its block. */
  function expand(program) {
    const steps = [];
    program.forEach((block, index) => {
      if (!block) return;
      const [, moves, count] = /^(\D+)(\d*)$/.exec(block);
      for (let i = 0; i < (Number(count) || 1); i++)
        for (const dir of moves) steps.push({ dir, index });
    });
    return steps;
  }

  /* Robot blocks: ^ forward, < turn left, > turn right. Heading 0 up, 1 right, 2 down, 3 left. */
  const HEADS = ["U", "R", "D", "L"];
  function move(board, x, y, h, dir) {
    if (dir === "<") return { x, y, h: (h + 3) % 4 };
    if (dir === ">") return { x, y, h: (h + 1) % 4 };
    const [dx, dy] = DIRS[dir === "^" ? HEADS[h] : dir];
    const nx = x + dx;
    const ny = y + dy;
    const blocked =
      nx < 0 || ny < 0 || nx >= board.cols || ny >= board.rows || board.walls.includes(`${nx},${ny}`);
    return blocked ? null : { x: nx, y: ny, h };
  }

  /* Returns every frame of the walk, how it ended ("win", "bump" or "short") and where. */
  function runWalk(level, program) {
    const board = parseMap(level.map);
    let [x, y] = board.hero;
    let h = level.face || 0;
    const left = new Set(board.items);
    const frames = [];
    const end = () => ({ x, y, h, got: board.items.filter((at) => !left.has(at)) });
    for (const step of expand(program)) {
      const next = move(board, x, y, h, step.dir);
      if (!next) {
        frames.push({ x, y, h, index: step.index, bump: step.dir });
        return { frames, result: "bump", index: step.index, end: end() };
      }
      ({ x, y, h } = next);
      const got = left.delete(`${x},${y}`) ? `${x},${y}` : null;
      frames.push({ x, y, h, index: step.index, got });
      if (board.goal && x === board.goal[0] && y === board.goal[1] && left.size === 0)
        return { frames, result: "win", end: end() };
    }
    return { frames, result: "short", needsItem: left.size > 0, end: end() };
  }

  /* Shortest set of blocks that wins (from the start, or from a spot reached so far). */
  function solve(level, from) {
    const board = parseMap(level.map);
    const full = (1 << board.items.length) - 1;
    const mask = (list) => list.reduce((bits, at) => bits | (1 << board.items.indexOf(at)), 0);
    const start = from
      ? { x: from.x, y: from.y, h: from.h, got: mask(from.got), path: [] }
      : { x: board.hero[0], y: board.hero[1], h: level.face || 0, got: 0, path: [] };
    const moves = level.turns ? ["^", "<", ">"] : Object.keys(DIRS);
    const queue = [start];
    const seen = new Set();
    while (queue.length) {
      const { x, y, h, got, path } = queue.shift();
      for (const dir of moves) {
        const spot = move(board, x, y, h, dir);
        if (!spot) continue;
        const at = `${spot.x},${spot.y}`;
        const item = board.items.indexOf(at);
        const nextGot = item < 0 ? got : got | (1 << item);
        const next = [...path, dir];
        if (board.goal && spot.x === board.goal[0] && spot.y === board.goal[1] && nextGot === full)
          return next;
        const key = `${at},${spot.h},${nextGot}`;
        if (seen.has(key)) continue;
        seen.add(key);
        queue.push({ ...spot, got: nextGot, path: next });
      }
    }
    return null;
  }

  /* Help for open mazes, where many answers are right: keep what works, fix what does not. */
  function smartHint(level, program) {
    const made = program.filter(Boolean);
    const run = runWalk(level, made);
    if (run.result === "win") return { slot: made.length, block: null, wrong: false };
    if (run.result === "bump") return { slot: run.index, block: made[run.index], wrong: true };
    const rest = solve(level, run.end);
    if (!rest || made.length + rest.length > maxBlocks(level))
      return { slot: made.length - 1, block: made[made.length - 1], wrong: true };
    return { slot: made.length, block: rest[0], wrong: false };
  }

  function sameMoves(level, program) {
    const made = program.filter(Boolean);
    return made.length === level.target.length && made.every((b, i) => b === level.target[i]);
  }

  /* First slot that differs from the answer, and the block that belongs there. */
  function hint(level, program) {
    if (level.smart) return smartHint(level, program);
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
