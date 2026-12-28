// Coordinate Couriers — the mathematics. Pure functions, no DOM.
// Lessons 7-5 (rational numbers on the plane), 7-6 (distance), 7-7 (polygons),
// 7-8 (all four quadrants) and 7-9 (reflections across the axes).

/** Quadrant of a point: 1-4, or 0 on an axis. */
export function quadrant(p) {
  if (p.x === 0 || p.y === 0) return 0;
  if (p.x > 0) return p.y > 0 ? 1 : 4;
  return p.y > 0 ? 2 : 3;
}

export const same = (a, b) => a.x === b.x && a.y === b.y;

/** Distance between two points that share an x or a y; null when they share neither. */
export function gridDistance(a, b) {
  if (a.x === b.x) return Math.abs(a.y - b.y);
  if (a.y === b.y) return Math.abs(a.x - b.x);
  return null;
}

/** The slip "subtract the absolute values" across an axis: |5| − |3| instead of 5 + 3. */
export function absDifference(a, b) {
  if (a.x === b.x) return Math.abs(Math.abs(a.y) - Math.abs(b.y));
  if (a.y === b.y) return Math.abs(Math.abs(a.x) - Math.abs(b.x));
  return null;
}

/** Reflection across an axis: "x" flips y, "y" flips x. `+ 0` keeps 0 from becoming −0. */
export function reflect(p, axis) {
  return axis === "x" ? { x: p.x, y: 0 - p.y } : { x: 0 - p.x, y: p.y };
}

/** Reflect across each axis named in `axes` ("x", "y" or "xy"). */
export const reflectAll = (p, axes) => [...axes].reduce(reflect, p);

/** A number with a true minus sign. */
export const num = (v) => (v < 0 ? `−${Math.abs(v)}` : String(v));

/** "(−3, 4)", "(2.5, −1)". */
export const pointText = (p) => `(${num(p.x)}, ${num(p.y)})`;

/** The first number of an ordered pair as a direction along the x-axis. */
export function firstStep(p) {
  return { key: p.x > 0 ? "right" : p.x < 0 ? "left" : "zero", n: Math.abs(p.x) };
}

/** What kind of slip a wrong point is, compared with the right one. Site misconception tags. */
export function slipOf(want, at) {
  if (same(want, at)) return null;
  if (at.x === want.y && at.y === want.x) return "coord-xy-swapped";
  if (Math.abs(at.x) === Math.abs(want.x) && Math.abs(at.y) === Math.abs(want.y)) return "sign-dropped";
  return null;
}

/** Perimeter and area of a polygon whose sides all run along grid lines. */
export function measures(v) {
  let p = 0;
  let a = 0;
  for (let i = 0; i < v.length; i++) {
    const s = v[i];
    const t = v[(i + 1) % v.length];
    p += Math.abs(s.x - t.x) + Math.abs(s.y - t.y);
    a += s.x * t.y - t.x * s.y;
  }
  return { perimeter: p, area: Math.abs(a) / 2 };
}

/** The part of an L-shaped park left bare when only `area − bare` rolls arrive: exact rectangles, from the top down. */
export function bareRects(job, bare) {
  const out = [];
  let left = bare;
  for (const j of [1, 0]) {
    const cols = [0, 1].filter((i) => i !== job.cut[0] || j !== job.cut[1]);
    const x0 = job.xs[cols[0]];
    const x1 = job.xs[cols[cols.length - 1] + 1];
    const h = Math.min(job.ys[j + 1] - job.ys[j], left / (x1 - x0));
    if (h > 0) out.push({ x0, x1, y0: job.ys[j + 1] - h, y1: job.ys[j + 1] });
    left -= h * (x1 - x0);
  }
  return out;
}

/**
 * Where the axis numbers stand on a board `s` wide (board pixels). A number moves to
 * the other side of its axis rather than cover a marker or another number.
 * `marks` are the pixel points that must stay clear; `width(text, size)` measures.
 */
export function axisLabels(s, R, every, marks, width) {
  const U = (s - 52) / (2 * R);
  const mid = s / 2;
  const size = R > 6 && every === 1 ? 15 : 18;
  const out = [];
  const box = (text, x, y, pt, tone) => ({ text, x, y, w: width(text, pt) + 7, h: pt + 4, size: pt, tone });
  const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const pins = marks.map((m) => ({ x: m.x - 9, y: m.y - 9, w: 18, h: 18 }));
  const place = (list, must = true) => {
    const free = (r) => !out.some((o) => hits(r, o));
    const best = list.find((r) => free(r) && !pins.some((p) => hits(r, p))) || (must ? list.find(free) || list[0] : null);
    if (best) out.push(best);
  };
  // Beside the x-axis: below or above. Beside the y-axis: left or right. 10px clear of the axis,
  // and a row farther out when both nearer places are taken.
  const onX = (k, up, out2 = 0) => {
    const r = box(num(k), 0, 0, size);
    r.x = mid + k * U - r.w / 2;
    r.y = up ? mid - 10 - r.h - out2 : mid + 10 + out2;
    return r;
  };
  const onY = (k, right, out2 = 0) => {
    const r = box(num(k), 0, 0, size);
    r.x = right ? mid + 10 + out2 : mid - 10 - r.w - out2;
    r.y = mid - k * U - r.h / 2;
    return r;
  };
  const ticks = [];
  for (let k = -R; k <= R; k++) if (k && !(k % every)) ticks.push(k);
  // Where every unit is numbered, the four numbers nearest the origin take one quadrant each.
  const tight = every === 1;
  const sides = (at, k, first) => [0, size + 8, 2 * size + 16].flatMap((d) => [at(k, first, d), at(k, !first, d)]);
  const near = (k) => tight && Math.abs(k) === 1;
  for (const k of ticks.filter(near)) {
    place(sides(onX, k, k < 0));
    place(sides(onY, k, k > 0));
  }
  for (const k of ticks.filter((k) => !near(k))) {
    place(sides(onX, k, false));
    place(sides(onY, k, false));
  }
  const corner = (text, right, up, pt, tone) => {
    const r = box(text, 0, 0, pt, tone);
    r.x = right ? mid + 10 : mid - 10 - r.w;
    r.y = up ? mid - 10 - r.h : mid + 10;
    return r;
  };
  const letter = (text, x, y) => {
    const r = box(text, 0, 0, 19, "#ffd98a");
    r.x = x - r.w / 2;
    r.y = y - r.h / 2;
    return r;
  };
  place([-20, 20, -44, 44, -64, 64].map((d) => letter("x", s - 14, mid + d)));
  place([18, -18, 44, -44, 64, -64].map((d) => letter("y", mid + d, 14)));
  place([corner("0", true, false, size), corner("0", false, false, size), corner("0", false, true, size), corner("0", true, true, size)], false);
  return out;
}
