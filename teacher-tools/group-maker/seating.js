// Seating chart layouts (teacher-tools/group-maker/seating.js): pure functions. A layout is { cols, rows, slots }
// where each slot is { r, c, pod? } in seat order; seats are an array of student ids (or null), one per slot.

export const PRESETS = [
  { id: "rows", label: "Rows", note: "Desks in rows facing the front." },
  { id: "pairs", label: "Desk pairs", note: "Pairs side by side, in rows." },
  { id: "pods", label: "Pods", note: "Each group at its own table." },
  { id: "u", label: "U shape", note: "Desks along the left, back, and right." },
];

const PODS_PER_ROW = 3;

function rowsLayout(n, cols) {
  const c = Math.max(1, Math.min(cols, n));
  const slots = Array.from({ length: n }, (_, i) => ({ r: Math.floor(i / c), c: i % c }));
  return { cols: c, rows: Math.ceil(n / c), slots };
}

function pairsLayout(n, perRow = PODS_PER_ROW) {
  const slots = Array.from({ length: n }, (_, i) => {
    const pair = Math.floor(i / 2);
    return { r: Math.floor(pair / perRow), c: (pair % perRow) * 3 + (i % 2) };
  });
  const rows = Math.floor((Math.ceil(n / 2) - 1) / perRow) + 1;
  const used = Math.min(perRow, Math.ceil(n / 2));
  return { cols: used * 3 - 1, rows, slots };
}

function podsLayout(n, podSizes) {
  const sizes = podSizes.length ? podSizes : chunk(n, 4);
  const tall = Math.ceil(Math.max(...sizes) / 2);
  const perRow = Math.min(PODS_PER_ROW, sizes.length);
  const podRows = Math.ceil(sizes.length / perRow);
  const slots = [];
  sizes.forEach((size, p) => {
    const r0 = Math.floor(p / perRow) * (tall + 1);
    const c0 = (p % perRow) * 3;
    for (let j = 0; j < size; j++) slots.push({ r: r0 + Math.floor(j / 2), c: c0 + (j % 2), pod: p });
  });
  return { cols: perRow * 3 - 1, rows: podRows * (tall + 1) - 1, slots };
}

function uLayout(n) {
  const w = Math.max(3, Math.ceil((n + 2) / 3));
  const h = Math.max(2, Math.ceil((n - w + 2) / 2));
  const ring = [];
  for (let r = 0; r < h; r++) ring.push({ r, c: 0 });
  for (let c = 1; c < w - 1; c++) ring.push({ r: h - 1, c });
  for (let r = h - 1; r >= 0; r--) ring.push({ r, c: w - 1 });
  return { cols: w, rows: h, slots: ring.slice(0, n) };
}

function chunk(n, size) {
  const out = [];
  for (let left = n; left > 0; left -= size) out.push(Math.min(size, left));
  return out;
}

/** Layout for a preset. opts.cols sets the width of "rows"; opts.podSizes is the size of each group for "pods". */
export function layoutFor(preset, n, { cols = 5, podSizes = [] } = {}) {
  if (n < 1) return { cols: 1, rows: 1, slots: [] };
  if (preset === "pairs") return pairsLayout(n);
  if (preset === "pods") return podsLayout(n, podSizes);
  if (preset === "u") return uLayout(n);
  return rowsLayout(n, cols);
}

/** Seats students so each group sits together, in the layout's slot order. Returns an array of ids by slot. */
export function autoSeat(layout, groups, ids) {
  const order = groups.length ? groups.flat() : ids;
  const seats = layout.slots.map(() => null);
  order.forEach((id, i) => {
    if (i < seats.length) seats[i] = id;
  });
  return seats;
}

export function swapSeats(seats, a, b) {
  const next = [...seats];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

/** Fits saved seats to the current student list: unknown ids become empty, missing students fill empty seats. */
export function fitSeats(seats, studentIds, slotCount) {
  const have = new Set(studentIds);
  const out = Array.from({ length: slotCount }, (_, i) => (have.has(seats?.[i]) ? seats[i] : null));
  const seated = new Set(out.filter(Boolean));
  const unseated = studentIds.filter((id) => !seated.has(id));
  for (let i = 0; i < out.length && unseated.length; i++) if (!out[i]) out[i] = unseated.shift();
  return out;
}
