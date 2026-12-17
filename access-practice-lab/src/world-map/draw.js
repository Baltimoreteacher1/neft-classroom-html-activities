// Drawing kit for the world map: small functions that return SVG strings. Light comes from the upper left, so every
// solid has a light front, a darker right side and a shadow on the ground. `pen(night)` gives one set of colors for
// day and one for dusk: a building is drawn once and the pen turns the paint down and the windows on.
const parts = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
  const [p, q] = [parts(a), parts(b)];
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
};
const n = (v) => Math.round(v * 10) / 10;

export const poly = (pts, fill, more = "") => `<path d="M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z" fill="${fill}"${more}/>`;
export const path = (d, fill, more = "") => `<path d="${d}" fill="${fill}"${more}/>`;
export const line = (d, stroke, w, more = "") =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;
export const rect = (x, y, w, h, fill, r = 0, more = "") =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"${r ? ` rx="${r}"` : ""}${more}/>`;
export const oval = (x, y, rx, ry, fill, more = "") => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${more}/>`;
export const disc = (x, y, r, fill, more = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"${more}/>`;

const NIGHT = "#122a4e";
const SHADE = "#1b3157";

export function pen(night = false) {
  const t = (h) => (night ? mix(h, NIGHT, 0.22) : h);
  const p = {
    night,
    /** Front face, shaded side, lit top. */
    c: t,
    dk: (h, k = 0.24) => t(mix(h, SHADE, k)),
    lt: (h, k = 0.35) => t(mix(h, "#ffffff", k)),
    glass: night ? "#ffd27a" : "#8fd0ec",
    glassDark: night ? "#f0a848" : "#4f9fc9",
    shadow: (x = 112, y = 152, rx = 88, ry = 13) => oval(x, y, rx, ry, night ? "#061328" : "#0f3a3a", ` opacity="${night ? 0.42 : 0.2}"`),
    /** A block: front, right side and top. (x, y) is the front's lower left corner. */
    box(x, y, w, h, d, col, top = col) {
      const u = d * 0.46;
      return (
        rect(x, y - h, w, h, t(col)) +
        poly([[x + w, y], [x + w + d, y - u], [x + w + d, y - h - u], [x + w, y - h]], p.dk(col, 0.3)) +
        poly([[x, y - h], [x + d, y - h - u], [x + w + d, y - h - u], [x + w, y - h]], p.lt(top, 0.3))
      );
    },
    /** A pitched roof over a block: a lit slope in front and the gable end on the right. */
    roof(x, y, w, h, d, col, wall, over = 5) {
      const u = d * 0.46;
      const ridge = y - h - u / 2;
      return (
        poly([[x + w, y], [x + w + d, y - u], [x + w + d / 2, ridge]], p.dk(wall, 0.3)) +
        poly([[x - over, y + 3], [x + d / 2 - over, ridge], [x + w + d / 2 + over / 2, ridge], [x + w + over / 2, y + 3]], t(col)) +
        poly([[x + w + over / 2, y + 3], [x + w + d / 2 + over / 2, ridge], [x + w + d + over, y - u + 2], [x + w + d + over, y - u - 3], [x + w + d / 2 + over / 2, ridge - 5], [x + w + over / 2, y - 2]], p.dk(col, 0.34)) +
        line(`M${n(x - over + 2)} ${n(y - 1)}L${n(x + w)} ${n(y - 1)}`, p.lt(col, 0.4), 1.6, ' opacity=".7"')
      );
    },
    win(x, y, w, h, r = 1) {
      return (
        (night ? rect(x - 3, y - 3, w + 6, h + 6, "#ffc765", r + 3, ' opacity=".22"') : "") +
        rect(x, y, w, h, p.glass, r) +
        (night ? "" : poly([[x, y + h], [x, y + h * 0.45], [x + w * 0.8, y], [x + w, y], [x + w, y + h * 0.1]], "#ffffff", ' opacity=".38"'))
      );
    },
    /** A grid of windows. */
    wins(x, y, cols, rows, w, h, gx, gy, skip = []) {
      let out = "";
      for (let r = 0; r < rows; r++)
        for (let k = 0; k < cols; k++) {
          const dark = skip.includes(r * cols + k);
          out += rect(x + k * gx, y + r * gy, w, h, dark ? (night ? "#2b4a70" : "#4f9fc9") : p.glass, 0.8);
        }
      return out;
    },
    door(x, y, w, h, col, arch = true) {
      const r = w / 2;
      return (
        path(arch ? `M${x} ${y}V${y - h + r}a${r} ${r} 0 0 1 ${w} 0V${y}Z` : `M${x} ${y}V${y - h}h${w}V${y}Z`, t(col)) +
        path(arch ? `M${x + r} ${y}V${y - h}a${r} ${r} 0 0 1 ${r} ${r}V${y}Z` : `M${x + r} ${y}V${y - h}h${r}V${y}Z`, p.dk(col, 0.2)) +
        disc(x + w * 0.72, y - h * 0.42, 1.3, night ? "#ffe2a3" : "#ffe9b0")
      );
    },
    flag(x, y, col, h = 24) {
      return line(`M${x} ${y}V${y - h}`, p.dk("#8a6a45", 0.1), 2) + `<path class="wm-flag" style="transform-origin:${x}px ${y - h}px" d="M${x} ${y - h}q8-5 14 0t10 0l-3 6 3 6q-5 4-10 0t-14 0z" fill="${t(col)}"/>`;
    },
    bush: (x, y, r = 9) => oval(x, y - r * 0.6, r * 1.25, r * 0.85, p.dk("#3f9a52", 0.25)) + oval(x - r * 0.25, y - r * 0.75, r, r * 0.7, t("#5bb863")),
  };
  return p;
}

// ── smooth shapes ────────────────────────────────────────────────────────────────────────────────────────────────
/** Catmull-Rom curve through the points, as an SVG path. */
export function curve(pts, closed = false) {
  const at = (i) => (closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))]);
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  for (let i = 0; i < (closed ? pts.length : pts.length - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return d + (closed ? "Z" : "");
}
/** The same curve as a list of points, for hit tests and lamp posts. */
export function sample(pts, closed = false, step = 8) {
  const at = (i) => (closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))]);
  const out = [];
  for (let i = 0; i < (closed ? pts.length : pts.length - 1); i++)
    for (let s = 0; s < step; s++) {
      const t = s / step;
      const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t * t * t)));
    }
  if (!closed) out.push(pts.at(-1));
  return out;
}
export function inside([x, y], ring) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[a, b], [c, d]] = [ring[i], ring[j]];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
}
/** A small repeatable random source, so the map looks the same on every visit. */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
