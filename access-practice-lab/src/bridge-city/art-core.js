// Bridge City art: the drawing tools every other art file uses. Pure strings, no DOM. Direction: CITY-ART.md.
export const INK = "#24323F";
export const C = Object.freeze({ navy: "#17324D", teal: "#1FA6A2", paper: "#F7F4EC", amber: "#F2C15B", brick: "#C8643C", leaf: "#6FA55A", river: "#5FB3C4", stone: "#B9B4A6", wood: "#B98450", cream: "#F3E3C3", sky: "#BFE0EA", rose: "#D98A86", white: "#FFFFFF", glass: "#CFE7EC", lit: "#FFE39A" });
const f = (n) => Math.round(n * 10) / 10;

/** Lighter (k > 0) or darker (k < 0) version of a hex color. */
export function tone(hex, k) {
  const n = Number.parseInt(hex.slice(1), 16);
  const to = k > 0 ? 255 : 0;
  const a = Math.abs(k);
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (to - v) * a));
  return `#${ch.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
export const path = (d, fill = "none", o = "") => `<path d="${d}" fill="${fill}" ${o}/>`;
export const line = (d, color = INK, w = 2.5, o = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" ${o}/>`;
export const rect = (x, y, w, h, fill, r = 0, o = "") => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" ${r ? `rx="${r}"` : ""} fill="${fill}" ${o}/>`;
export const circle = (x, y, r, fill, o = "") => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" ${o}/>`;
export const oval = (x, y, rx, ry, fill, o = "") => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${o}/>`;
export const NO = 'stroke="none"';
export const at = (x, y, body, s = 1, flip = false) => `<g transform="translate(${f(x)} ${f(y)}) scale(${flip ? -s : s} ${s})">${body}</g>`;
export const shade = (x, y, rx = 40) => oval(x, y, rx, rx * 0.22, "#17324D", `opacity=".16" ${NO}`);

/** An isometric pen at (ox, oy) with `u` pixels per unit. x goes down-right, y goes down-left, z goes up. */
export function iso(ox, oy, u) {
  const p = (x, y, z = 0) => `${f(ox + (x - y) * 0.866 * u)} ${f(oy + (x + y) * 0.5 * u - z * u)}`;
  const poly = (pts, fill, o = "") => path(`M${pts.map((q) => p(...q)).join("L")}z`, fill, o);
  const pen = {
    p,
    poly,
    /** A solid: top, left wall (toward the viewer's left) and right wall. */
    box: (x, y, z, w, d, h, c, top) =>
      poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], c) +
      poly([[x + w, y + d, z], [x + w, y, z], [x + w, y, z + h], [x + w, y + d, z + h]], tone(c, -0.16)) +
      poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], top || tone(c, 0.35)),
    /** A pitched roof over a box, with its ridge along x. */
    roof: (x, y, z, w, d, h, c) => {
      const e = 0.18;
      const m = y + d / 2;
      return (
        poly([[x - e, y - e, z - e / 2], [x + w + e, y - e, z - e / 2], [x + w + e, m, z + h], [x - e, m, z + h]], tone(c, -0.22)) +
        poly([[x + w, y + d, z], [x + w, y, z], [x + w, m, z + h]], tone(c, 0.3)) +
        poly([[x - e, y + d + e, z - e / 2], [x + w + e, y + d + e, z - e / 2], [x + w + e, m, z + h], [x - e, m, z + h]], c)
      );
    },
    /** A rectangle on the left wall (plane y = const) or the right wall (plane x = const). */
    onL: (x, y, z, w, h, fill, o) => poly([[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]], fill, o),
    onR: (x, y, z, d, h, fill, o) => poly([[x, y, z], [x, y + d, z], [x, y + d, z + h], [x, y, z + h]], fill, o),
    tile: (x, y, w, d, fill, z = 0, o) => poly([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]], fill, o),
  };
  return pen;
}

/** A house: walls, pitched or flat roof, door and windows. `lit` gives the windows evening light. */
export function house(g, { x, y, w = 3, d = 3, h = 2.4, wall = C.cream, roof = C.brick, flat = false, lit = false, door = C.navy, awning = "" }) {
  const glass = lit ? C.lit : C.glass;
  let s = g.box(x, y, 0, w, d, h, wall);
  const n = Math.max(1, Math.round(w / 1.4));
  for (let i = 0; i < n; i++) {
    const wx = x + 0.4 + (i * (w - 0.5)) / n;
    s += i === 0 ? g.onL(wx, y + d, 0, 0.7, 1.35, door) : g.onL(wx, y + d, 0.75, 0.7, 0.75, glass);
    if (h > 3) s += g.onL(wx, y + d, 2.2, 0.7, 0.8, glass);
  }
  const m = Math.max(1, Math.round(d / 1.5));
  for (let i = 0; i < m; i++) {
    s += g.onR(x + w, y + 0.4 + (i * (d - 0.4)) / m, 0.75, 0.7, 0.75, tone(glass, -0.06));
    if (h > 3) s += g.onR(x + w, y + 0.4 + (i * (d - 0.4)) / m, 2.2, 0.7, 0.8, tone(glass, -0.06));
  }
  if (awning)
    for (let i = 0; i < 6; i++) {
      const a = x + (i * w) / 6;
      s += g.poly([[a, y + d, 1.75], [a + w / 6, y + d, 1.75], [a + w / 6, y + d + 0.7, 1.35], [a, y + d + 0.7, 1.35]], i % 2 ? C.white : awning);
    }
  return s + (flat ? g.box(x - 0.1, y - 0.1, h, w + 0.2, d + 0.2, 0.25, tone(wall, -0.1)) : g.roof(x, y, h, w, d, d * 0.42, roof));
}

export const tree = (x, y, s = 1, c = C.leaf) =>
  at(x, y, `${shade(0, 0, 22)}${rect(-5, -30, 10, 30, C.wood)}${circle(0, -52, 27, c)}${circle(-17, -38, 16, tone(c, -0.08))}${circle(17, -38, 16, tone(c, 0.12))}`, s);

/** One drawing: the outline style lives here and nowhere else. */
export const frame = (w, h, body, cls = "bc-art") =>
  `<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false"><g stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
