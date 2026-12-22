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
