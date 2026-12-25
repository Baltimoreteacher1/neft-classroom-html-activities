// Pure puzzle rules and solvers, shared by the games and the tests.

export const STEP = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };

/* Drone maps: "#" wall, "S" start, "G" goal, "k" key, "D" door (opens once every key is held),
   "1".."9" items that only count when collected in number order. */
export function readMap(map) {
  const m = { cols: map[0].length, rows: map.length, walls: new Set(), doors: new Set(), keys: [], items: [] };
  map.forEach((row, y) => [...row].forEach((c, x) => {
    const at = `${x},${y}`;
    if (c === "S") m.start = [x, y];
    else if (c === "G") m.goal = [x, y];
    else if (c === "#") m.walls.add(at);
    else if (c === "D") m.doors.add(at);
    else if (c === "k") m.keys.push(at);
    else if (c >= "1" && c <= "9") m.items[Number(c) - 1] = at;
  }));
  return m;
}

export const droneStart = (m) => ({ x: m.start[0], y: m.start[1], keys: [], next: 0 });

/** Apply one command such as "R3" (three right) or "JR" (hop two right). Returns the cells visited. */
export function droneMove(m, s, cmd) {
  const jump = cmd[0] === "J";
  const [dx, dy] = STEP[jump ? cmd[1] : cmd[0]];
  const count = jump ? 1 : Number(cmd.slice(1));
  const hop = jump ? 2 : 1;
  const path = [];
  let { x, y, keys, next } = s;
  for (let i = 0; i < count; i++) {
    const nx = x + dx * hop;
    const ny = y + dy * hop;
    const at = `${nx},${ny}`;
    const locked = m.doors.has(at) && keys.length < m.keys.length;
    if (nx < 0 || ny < 0 || nx >= m.cols || ny >= m.rows || m.walls.has(at) || locked)
      return { state: { x, y, keys, next }, path, bumped: locked ? "door" : "wall" };
    x = nx;
    y = ny;
    if (m.keys.includes(at) && !keys.includes(at)) keys = [...keys, at].sort();
    if (m.items[next] === at) next++;
    path.push({ x, y, keys, next });
  }
  return { state: { x, y, keys, next }, path };
}

export const droneWon = (m, s) =>
  s.x === m.goal[0] && s.y === m.goal[1] && s.keys.length === m.keys.length && s.next === m.items.length;

export function runDrone(spec, program) {
  const m = readMap(spec.map);
  let state = droneStart(m);
  const path = [state];
  for (let i = 0; i < program.length; i++) {
    const r = droneMove(m, state, program[i]);
    path.push(...r.path);
    state = r.state;
    if (r.bumped) return { path, state, solved: false, bumpedAt: i, bumped: r.bumped };
  }
  return { path, state, solved: droneWon(m, state) };
}

export const droneCommands = (spec) => [
  ..."UDLR".split("").flatMap((d) => [1, 2, 3, 4, 5].map((n) => d + n)),
  ...(spec.jump ? ["JU", "JD", "JL", "JR"] : []),
];

/** Shortest program (fewest command blocks), or null. */
export function solveDrone(spec) {
  const m = readMap(spec.map);
  const key = (s) => `${s.x},${s.y},${s.keys.join("|")},${s.next}`;
  const queue = [[droneStart(m), []]];
  const seen = new Set([key(queue[0][0])]);
  while (queue.length) {
    const [state, program] = queue.shift();
    if (droneWon(m, state)) return program;
    if (program.length >= 16) continue;
    for (const cmd of droneCommands(spec)) {
      const r = droneMove(m, state, cmd);
      if (r.bumped || seen.has(key(r.state))) continue;
      seen.add(key(r.state));
      queue.push([r.state, [...program, cmd]]);
    }
  }
  return null;
}

/* Laser maps: "> < ^ v" emitter, "T" target, "/" "\" turnable mirror, "#" wall, "X" must stay dark. */
const BOUNCE = { "/": { R: "U", U: "R", L: "D", D: "L" }, "\\": { R: "D", D: "R", L: "U", U: "L" } };
const EMIT = { ">": "R", "<": "L", "^": "U", v: "D" };

export const mirrors = (map) => map.join("").split("").filter((c) => c === "/" || c === "\\");

export function traceLaser(map, angles) {
  const cols = map[0].length;
  const cells = map.join("").split("");
  let turn = 0;
  const at = cells.map((c) => (c === "/" || c === "\\" ? angles[turn++] : c));
  const source = at.findIndex((c) => EMIT[c]);
  let dir = EMIT[at[source]];
  let x = source % cols;
  let y = Math.floor(source / cols);
  const lit = [];
  const seen = new Set();
  for (;;) {
    x += STEP[dir][0];
    y += STEP[dir][1];
    const i = y * cols + x;
    if (x < 0 || y < 0 || x >= cols || y >= map.length || at[i] === "#" || EMIT[at[i]]) break;
    if (seen.has(`${i}${dir}`)) break;
    seen.add(`${i}${dir}`);
    lit.push(i);
    if (BOUNCE[at[i]]) dir = BOUNCE[at[i]][dir];
  }
  const targets = at.flatMap((c, i) => (c === "T" ? [i] : []));
  const spoiled = lit.some((i) => at[i] === "X");
  return { lit, spoiled, hit: targets.filter((i) => lit.includes(i)).length, targets: targets.length,
    solved: !spoiled && targets.every((i) => lit.includes(i)) };
}

export function solveLaser(map) {
  const n = mirrors(map).length;
  for (let bits = 0; bits < 2 ** n; bits++) {
    const angles = Array.from({ length: n }, (_, i) => ((bits >> i) & 1 ? "\\" : "/"));
    if (traceLaser(map, angles).solved) return angles;
  }
  return null;
}

/** Beams laid left to right must reach exactly `span`, and every joint must rest on a pillar. */
export function checkBeams(spec, chosen) {
  let end = 0;
  for (let i = 0; i < chosen.length; i++) {
    end += chosen[i];
    if (end > spec.span) return { ok: false, why: "too long", at: i, end };
    if (end < spec.span && !spec.pillars.includes(end)) return { ok: false, why: "joint", at: i, end };
  }
  return end === spec.span ? { ok: true, end } : { ok: false, why: "short", end };
}

export function solveBeams(spec, chosen = [], left = [...spec.beams]) {
  if (checkBeams(spec, chosen).ok) return chosen;
  for (let i = 0; i < left.length; i++) {
    const next = [...chosen, left[i]];
    const r = checkBeams(spec, next);
    if (!r.ok && r.why !== "short") continue;
    const found = solveBeams(spec, next, left.filter((_, j) => j !== i));
    if (found) return found;
  }
  return null;
}

/** Code-breaker feedback: exact = right symbol, right place; near = right symbol, wrong place. */
export function judge(code, guess) {
  const exact = code.filter((c, i) => guess[i] === c).length;
  const shared = [...new Set(code)].reduce((n, s) => n + Math.min(code.filter((c) => c === s).length, guess.filter((c) => c === s).length), 0);
  return { exact, near: shared - exact };
}

const A = 65;
const letters = (text, fn) => text.replace(/[A-Z]/g, (c) => String.fromCharCode(A + fn(c.charCodeAt(0) - A)));
export const atbash = (text) => letters(text, (n) => 25 - n);
export const shift = (text, by) => letters(text, (n) => (n + by + 26) % 26);

export function buildErrors(spec, cells) {
  const want = spec.blueprint.join("").split("");
  return want.flatMap((c, i) => ((cells[i] || ".") === c ? [] : [i]));
}

/** Hanukkiah positions are numbered 1 (rightmost) to 8 (leftmost). */
export const placeOrder = (night) => Array.from({ length: night }, (_, i) => i + 1);
export const lightOrder = (night) => placeOrder(night).reverse();

/** Stable shuffle so a puzzle looks the same every visit. */
export function mix(list, seed) {
  const out = [...list];
  let n = seed * 9301 + 49297;
  for (let i = out.length - 1; i > 0; i--) {
    n = (n * 9301 + 49297) % 233280;
    const j = Math.floor((n / 233280) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
