// Math Literacy Studio: the Thinking Board model, the scratch space beside the Language Quest listening station.
//
// A learner hears a math situation and can draw it, move counters and bars, build a stack of cubes in 3D, or jot
// notes while it plays. This file is the pure state behind that: no DOM, so tools/mls-board.test.mjs covers it.
// The board never reads or writes quest progress and never says whether a drawing is right. It is scratch space.
//
// Board shape (all coordinates are in the logical stage, STAGE.w x STAGE.h, whatever size it is drawn at):
//   strokes  [{ k: "pen"|"hl", c: colour id, w: width, p: [x, y, x, y, ...] }]
//   pieces   [{ id, t: "counterA"|"counterB"|"bar"|"tenframe"|"label", x, y, n?, s? }]
//   cubes    number[CUBE_N * CUBE_N]  cube count per column, row-major
//   view     0..3  quarter turns of the 3D stack
//   bg       "blank"|"grid"|"line"|"dline"|"table"
//   notes    string

export const STAGE = Object.freeze({ w: 600, h: 380, unit: 40 });
export const CUBE_N = 5;
export const CUBE_MAX = 5;
export const BAR_MAX = 12;
export const LABEL_MAX = 24;
export const NOTES_MAX = 1200;
const STROKES_MAX = 400;
const PIECES_MAX = 80;
const HISTORY_MAX = 60;
const SAVE_MAX = 120000;

export const COLORS = Object.freeze([
  { id: "ink", hex: "#1f2937", en: "Black", es: "Negro" },
  { id: "blue", hex: "#1d4ed8", en: "Blue", es: "Azul" },
  { id: "red", hex: "#b91c1c", en: "Red", es: "Rojo" },
  { id: "green", hex: "#047857", en: "Green", es: "Verde" },
  { id: "purple", hex: "#7e22ce", en: "Purple", es: "Morado" },
]);
export const SIZES = Object.freeze({ s: 2.5, m: 4.5, l: 8 });
export const PIECE_NAMES = Object.freeze({
  counterA: ["Counter", "Ficha"],
  counterB: ["Counter (other kind)", "Ficha (otro tipo)"],
  bar: ["Bar", "Barra"],
  tenframe: ["Ten frame", "Marco de diez"],
  label: ["Label", "Etiqueta"],
});
export const BG_NAMES = Object.freeze({
  blank: ["Blank", "En blanco"],
  grid: ["Grid", "Cuadrícula"],
  line: ["Number line", "Recta numérica"],
  dline: ["Double number line", "Recta numérica doble"],
  table: ["Ratio table", "Tabla de razones"],
});

/** Which pieces and backgrounds suit a grade band. Grade 0 is kindergarten. */
export function toolsFor(grade) {
  // A page with no grade of its own (the landing, a station of a lesson plan) gets every tool.
  if (!Number.isInteger(grade))
    return { pieces: Object.keys(PIECE_NAMES), backgrounds: Object.keys(BG_NAMES) };
  const g = grade;
  if (g <= 2)
    return {
      pieces: ["counterA", "counterB", "tenframe", "label"],
      backgrounds: ["blank", "grid", "line"],
    };
  if (g <= 5)
    return {
      pieces: ["counterA", "counterB", "bar", "label"],
      backgrounds: ["blank", "grid", "line", "dline"],
    };
  return {
    pieces: ["bar", "counterA", "label"],
    backgrounds: ["blank", "grid", "line", "dline", "table"],
  };
}

export const emptyBoard = () => ({
  strokes: [],
  pieces: [],
  cubes: new Array(CUBE_N * CUBE_N).fill(0),
  view: 0,
  bg: "blank",
  notes: "",
});

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round1 = (v) => Math.round(v * 10) / 10;
let seq = 0;
const newId = () => `p${Date.now().toString(36)}${(seq++).toString(36)}`;

/* ---------------------------------------------------------------- freehand */
export function addStroke(b, { k = "pen", c = "ink", w = SIZES.m, p }) {
  if (!Array.isArray(p) || p.length < 2) return b;
  const pts = p.map((v) => round1(Number(v) || 0));
  if (pts.length === 2) pts.push(pts[0], pts[1]); // a tap is a dot
  const color = COLORS.some((x) => x.id === c) ? c : "ink";
  const stroke = {
    k: k === "hl" ? "hl" : "pen",
    c: color,
    w: clamp(Number(w) || SIZES.m, 1, 24),
    p: pts,
  };
  return { ...b, strokes: [...b.strokes, stroke].slice(-STROKES_MAX) };
}

function segDist2(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 ? clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1) : 0;
  const ex = ax + t * dx - px;
  const ey = ay + t * dy - py;
  return ex * ex + ey * ey;
}

/** Whole-stroke eraser: removes every stroke within r of the point. Returns the same board when nothing is hit. */
export function eraseAt(b, x, y, r = 10) {
  const keep = b.strokes.filter((s) => {
    const reach = r + s.w / 2;
    for (let i = 0; i + 3 < s.p.length; i += 2)
      if (segDist2(x, y, s.p[i], s.p[i + 1], s.p[i + 2], s.p[i + 3]) <= reach * reach) return false;
    return true;
  });
  return keep.length === b.strokes.length ? b : { ...b, strokes: keep };
}

/* ---------------------------------------------------------------- pieces */
export function pieceBox(p) {
  const u = STAGE.unit;
  if (p.t === "counterA" || p.t === "counterB") return { w: 28, h: 28 };
  if (p.t === "bar") return { w: (p.n || 1) * u, h: 34 };
  if (p.t === "tenframe") return { w: 5 * u, h: 2 * u };
  return { w: clamp(((p.s || "").length || 1) * 9 + 18, 36, 260), h: 28 };
}

/** Counters are positioned by their centre; every other piece by its top-left corner. */
const isCounter = (p) => p.t === "counterA" || p.t === "counterB";
function clampPiece(p) {
  const { w, h } = pieceBox(p);
  const c = isCounter(p);
  const x = clamp(p.x, c ? w / 2 : 0, STAGE.w - (c ? w / 2 : w));
  const y = clamp(p.y, c ? h / 2 : 0, STAGE.h - (c ? h / 2 : h));
  return { ...p, x: round1(x), y: round1(y) };
}

/** Where the next piece of a kind goes, so new pieces fan out instead of stacking on each other. */
function spot(b, t) {
  const same = b.pieces.filter((p) => p.t === t).length;
  if (isCounter({ t })) return { x: 50 + (same % 12) * 34, y: 50 + Math.floor(same / 12) * 34 };
  if (t === "bar") return { x: 20, y: 110 + (same % 6) * 44 };
  if (t === "tenframe") return { x: 20 + (same % 2) * 220, y: 200 + Math.floor(same / 2) * 90 };
  return { x: 20 + (same % 3) * 150, y: 20 + Math.floor(same / 3) * 36 };
}

export function addPiece(b, t, extra = {}) {
  if (!PIECE_NAMES[t] || b.pieces.length >= PIECES_MAX) return { board: b, id: null };
  const piece = clampPiece({
    id: newId(),
    t,
    ...spot(b, t),
    ...(t === "bar" ? { n: clamp(Math.round(extra.n) || 3, 1, BAR_MAX) } : {}),
    ...(t === "label" ? { s: String(extra.s ?? "").slice(0, LABEL_MAX) || "?" } : {}),
  });
  return { board: { ...b, pieces: [...b.pieces, piece] }, id: piece.id };
}

const mapPiece = (b, id, fn) => {
  let hit = false;
  const pieces = b.pieces.map((p) => {
    if (p.id !== id) return p;
    hit = true;
    return clampPiece(fn(p));
  });
  return hit ? { ...b, pieces } : b;
};
export const movePiece = (b, id, x, y) => mapPiece(b, id, (p) => ({ ...p, x, y }));
export const nudgePiece = (b, id, dx, dy) =>
  mapPiece(b, id, (p) => ({ ...p, x: p.x + dx, y: p.y + dy }));
export const resizeBar = (b, id, d) =>
  mapPiece(b, id, (p) => (p.t === "bar" ? { ...p, n: clamp((p.n || 1) + d, 1, BAR_MAX) } : p));
export const setLabel = (b, id, s) =>
  mapPiece(b, id, (p) => (p.t === "label" ? { ...p, s: String(s).slice(0, LABEL_MAX) } : p));
export const removePiece = (b, id) => ({ ...b, pieces: b.pieces.filter((p) => p.id !== id) });
export function copyPiece(b, id) {
  const src = b.pieces.find((p) => p.id === id);
  if (!src || b.pieces.length >= PIECES_MAX) return { board: b, id: null };
  const dup = clampPiece({ ...src, id: newId(), x: src.x + 16, y: src.y + 16 });
  return { board: { ...b, pieces: [...b.pieces, dup] }, id: dup.id };
}

/* ---------------------------------------------------------------- 3D cube stack */
const cubeIx = (r, c) => r * CUBE_N + c;
export const cubeAt = (b, r, c) => b.cubes[cubeIx(r, c)] || 0;
export const cubeTotal = (b) => b.cubes.reduce((a, n) => a + n, 0);

export function addCube(b, r, c, d = 1) {
  if (r < 0 || c < 0 || r >= CUBE_N || c >= CUBE_N) return b;
  const i = cubeIx(r, c);
  const n = clamp((b.cubes[i] || 0) + d, 0, CUBE_MAX);
  if (n === b.cubes[i]) return b;
  const cubes = b.cubes.slice();
  cubes[i] = n;
  return { ...b, cubes };
}

/** Model cell -> position on screen after `view` quarter turns. */
export function toView(view, r, c) {
  const n = CUBE_N - 1;
  const v = ((view % 4) + 4) % 4;
  return v === 0 ? [r, c] : v === 1 ? [c, n - r] : v === 2 ? [n - r, n - c] : [n - c, r];
}
/** Screen position -> model cell (the inverse of toView). */
export function fromView(view, rr, cc) {
  for (let r = 0; r < CUBE_N; r++)
    for (let c = 0; c < CUBE_N; c++) {
      const [a, b] = toView(view, r, c);
      if (a === rr && b === cc) return [r, c];
    }
  return [rr, cc];
}
export const turnView = (b, d) => ({ ...b, view: (((b.view + d) % 4) + 4) % 4 });

/** Isometric corner of a cube at screen position (rr, cc) and height z. Painter order is ascending rr + cc. */
export function isoPoint(rr, cc, z, ox = STAGE.w / 2, oy = 150, tw = 80, th = 40, ch = 30) {
  return [ox + ((cc - rr) * tw) / 2, oy + ((cc + rr) * th) / 2 - z * ch];
}

/* ---------------------------------------------------------------- whole board */
export const setBackground = (b, bg) => (BG_NAMES[bg] ? { ...b, bg } : b);
export const setNotes = (b, s) => ({ ...b, notes: String(s).slice(0, NOTES_MAX) });
export const clearDrawing = (b) => ({
  ...b,
  strokes: [],
  pieces: [],
  cubes: new Array(CUBE_N * CUBE_N).fill(0),
});
export const isEmpty = (b) =>
  !b.strokes.length && !b.pieces.length && !cubeTotal(b) && !b.notes && b.bg === "blank";

/** A plain-language account of what is on the board, so the picture is never the only way to read it. */
export function summary(b, T) {
  const parts = [];
  const n = b.strokes.length;
  const m = b.pieces.length;
  const k = cubeTotal(b);
  if (n)
    parts.push(
      T(`${n} ${n === 1 ? "drawing" : "drawings"}`, `${n} ${n === 1 ? "dibujo" : "dibujos"}`),
    );
  if (m)
    parts.push(T(`${m} ${m === 1 ? "piece" : "pieces"}`, `${m} ${m === 1 ? "pieza" : "piezas"}`));
  if (k) parts.push(T(`${k} ${k === 1 ? "cube" : "cubes"}`, `${k} ${k === 1 ? "cubo" : "cubos"}`));
  return parts.length
    ? parts.join(", ")
    : T("Nothing on the board yet.", "Todavía no hay nada en el tablero.");
}

/* ---------------------------------------------------------------- undo and redo */
export function createHistory(start) {
  let past = [];
  let future = [];
  let now = start;
  const snap = (b) => ({
    strokes: b.strokes,
    pieces: b.pieces,
    cubes: b.cubes,
    view: b.view,
    bg: b.bg,
  });
  return {
    get: () => now,
    push(next) {
      if (next === now) return now;
      past = [...past, snap(now)].slice(-HISTORY_MAX);
      future = [];
      now = next;
      return now;
    },
    /** Replace the board without making an undo step (notes typing, restores). */
    set(next) {
      now = next;
      return now;
    },
    undo() {
      if (!past.length) return now;
      future = [...future, snap(now)];
      now = { ...now, ...past[past.length - 1] };
      past = past.slice(0, -1);
      return now;
    },
    redo() {
      if (!future.length) return now;
      past = [...past, snap(now)];
      now = { ...now, ...future[future.length - 1] };
      future = future.slice(0, -1);
      return now;
    },
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
  };
}

/* ---------------------------------------------------------------- saving on this device */
/** JSON for storage, or null when the board is empty or too big to keep. */
export function serialize(b) {
  if (isEmpty(b)) return null;
  const json = JSON.stringify(b);
  return json.length > SAVE_MAX ? null : json;
}

/** Rebuild a board from stored JSON, dropping anything that is not the shape above. Never throws. */
export function restore(raw) {
  const out = emptyBoard();
  let v;
  try {
    v = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return out;
  }
  if (!v || typeof v !== "object") return out;
  let b = out;
  for (const s of Array.isArray(v.strokes) ? v.strokes : []) b = addStroke(b, s || {});
  const pieces = [];
  for (const p of Array.isArray(v.pieces) ? v.pieces : []) {
    if (!p || !PIECE_NAMES[p.t] || typeof p.id !== "string" || pieces.length >= PIECES_MAX)
      continue;
    pieces.push(
      clampPiece({
        id: p.id.slice(0, 24),
        t: p.t,
        x: Number(p.x) || 0,
        y: Number(p.y) || 0,
        ...(p.t === "bar" ? { n: clamp(Math.round(p.n) || 1, 1, BAR_MAX) } : {}),
        ...(p.t === "label" ? { s: String(p.s ?? "").slice(0, LABEL_MAX) } : {}),
      }),
    );
  }
  b = { ...b, pieces };
  if (Array.isArray(v.cubes))
    b.cubes = b.cubes.map((_, i) => clamp(Math.round(v.cubes[i]) || 0, 0, CUBE_MAX));
  b.view = (((Math.round(v.view) || 0) % 4) + 4) % 4;
  b = setBackground(b, v.bg);
  return setNotes(b, v.notes ?? "");
}
