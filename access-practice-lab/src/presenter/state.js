// The rules of the toolkit's tools. Pure: no DOM and no storage, so Node can test them.

export const NAME_LIMIT = 60;
/** One name per line or comma, trimmed, without repeats. */
export function parseNames(text) {
  const seen = new Set();
  return String(text || "")
    .split(/[\n,;]+/)
    .map((n) => n.replace(/\s+/g, " ").trim().slice(0, 40))
    .filter((n) => n && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase()))
    .slice(0, NAME_LIMIT);
}

/** The next name. Everyone is called once before anyone is called again, and never twice in a row. */
export function pickName(names, called, random = Math.random) {
  if (!names.length) return { name: "", called: [] };
  let left = names.filter((n) => !called.includes(n));
  let before = called.filter((n) => names.includes(n));
  if (!left.length) {
    const last = before.at(-1);
    left = names.length > 1 ? names.filter((n) => n !== last) : names;
    before = [];
  }
  const name = left[Math.min(left.length - 1, Math.floor(random() * left.length))];
  return { name, called: [...before, name] };
}

export const TEAM_IDS = Object.freeze(["circle", "triangle", "square", "star"]);
export const newBoard = (count) => ({ totals: Object.fromEntries(TEAM_IDS.slice(0, Math.max(2, Math.min(4, count))).map((id) => [id, 0])), log: [] });
/** Points only go up. `undo` takes back a tap made by mistake, not a team's work. */
export const addPoint = (board, id) => (id in board.totals ? { totals: { ...board.totals, [id]: board.totals[id] + 1 }, log: [...board.log, id] } : board);
export function undo(board) {
  const id = board.log.at(-1);
  return id ? { totals: { ...board.totals, [id]: board.totals[id] - 1 }, log: board.log.slice(0, -1) } : board;
}

export const CORNERS = Object.freeze(["end-bottom", "start-bottom", "start-top", "end-top"]);
const hits = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
/** The teacher's corner when it is free, else the first corner that covers none of `busy` (the page's main buttons). */
export function freeCorner(wanted, size, view, busy, gap = 12) {
  const at = (corner) => {
    const left = corner.startsWith("end") ? view.width - gap - size.width : gap;
    const top = corner.endsWith("bottom") ? view.height - gap - size.height : view.top + gap;
    return { left, top, right: left + size.width, bottom: top + size.height };
  };
  return [wanted, ...CORNERS.filter((c) => c !== wanted)].find((c) => !busy.some((b) => hits(at(c), b))) || wanted;
}
