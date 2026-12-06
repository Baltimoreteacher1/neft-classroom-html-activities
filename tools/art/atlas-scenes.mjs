#!/usr/bin/env node
/**
 * ART-A: "Language Atlas" scenes, emblems, grade, subject and audience illustrations.
 * Original layered flat-vector cut-paper SVG, deterministic, palette from engine/design/atlas.css.
 * Run: node tools/art/atlas-scenes.mjs   (writes access-practice-lab/pictures/atlas/*.svg)
 * Depth comes from stacked tinted shapes and opacity steps of token colours; no outlines, no raster, no fonts
 * beyond a system fallback stack for the few real <text> numerals.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "access-practice-lab",
  "pictures",
  "atlas",
);
const MAX_BYTES = 24 * 1024;

/* ── palette (atlas.css tokens) ── */
const dom = (fill, ink, soft, bright, deep) => ({ fill, ink, soft, bright, deep });
const D = {
  l: dom("#0d7a80", "#0a5f66", "#d8f0ef", "#1fa6a2", "#073f46"),
  r: dom("#2b5f9e", "#1f4a7d", "#e1ecf8", "#4c8fd6", "#14305a"),
  s: dom("#c0452a", "#a63a1d", "#fce4db", "#f2765a", "#6e2412"),
  w: dom("#a5670a", "#7a5200", "#fdf1d3", "#f2c15b", "#4a3200"),
};
const N = {
  h950: "#0a1b2c",
  h900: "#0f2438",
  h800: "#17324d",
  h700: "#21486b",
  h300: "#9fc0dc",
  paper: "#f7f4ec",
  deep: "#efe7d3",
  warm: "#f6e9cf",
  sky: "#e3f0f1",
  blush: "#fbe6dd",
  white: "#ffffff",
  surface: "#fffdf8",
  muted: "#c9d6e2",
};
/* five skin tones (base, one-step shadow) and three hair tones */
const SK = [
  ["#f6d3b3", "#e6b890"],
  ["#e8b88a", "#d09a6c"],
  ["#c98e5f", "#aa7248"],
  ["#9b6540", "#7d4d2f"],
  ["#6b4429", "#523320"],
];
const HR = ["#231a17", "#6a4128", "#d4b483"];
const ALLOWED = new Set(
  [...Object.values(N), ...Object.values(D).flatMap(Object.values), ...SK.flat(), ...HR].map((c) =>
    c.toLowerCase(),
  ),
);
const DOMS = [D.l, D.r, D.s, D.w];
const SHADE = new Map([
  [N.h800, N.h900],
  [N.h700, N.h800],
  [N.h300, N.h700],
  [N.paper, N.deep],
  [N.white, N.deep],
  [N.deep, N.h300],
  [N.warm, N.deep],
]);
for (const d of DOMS) {
  SHADE.set(d.bright, d.fill);
  SHADE.set(d.fill, d.deep);
  SHADE.set(d.soft, d.bright);
}
const shade = (c) => SHADE.get(c) ?? N.h900;

/* ── primitives ── */
const cv = { w: 1200, h: 520 };
let defs = [];
let uid = 0;
const n = (v) => String(Math.round(v * 10) / 10);
const R = (x, y, w, h, f, rx = 0, x2 = "") =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${rx ? ` rx="${n(rx)}"` : ""} fill="${f}"${x2}/>`;
const C = (x, y, r, f, x2 = "") =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}"${x2}/>`;
const E = (x, y, rx, ry, f, x2 = "") =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}"${x2}/>`;
const P = (d, f, x2 = "") => `<path d="${d}" fill="${f}"${x2}/>`;
const S = (d, c, w, x2 = "") =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"${x2}/>`;
const G = (inner, t = "", x2 = "") => `<g${t ? ` transform="${t}"` : ""}${x2}>${inner}</g>`;
const op = (v) => ` opacity="${v}"`;
const poly = (pts, f, x2 = "") =>
  P(`M${pts.map((p) => `${n(p[0])} ${n(p[1])}`).join("L")}z`, f, x2);
const rng = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const clip = (shape, inner) => {
  const id = `c${++uid}`;
  defs.push(`<clipPath id="${id}">${shape.replace(/ fill="#000"/g, "")}</clipPath>`);
  return `<g clip-path="url(#${id})">${inner}</g>`;
};
const shadow = (x, y, rx, ry = rx * 0.14, o = 0.16) => E(x, y, rx, ry, N.h800, op(o));
/** paper-cut drop: the shape once in navy at low alpha, offset, then the shape itself */
const lift = (fn, dy = 5, dx = 0, o = 0.16) =>
  G(fn(N.h800, op(o)), `translate(${dx} ${dy})`) + fn("", "");
const arc = (cx, cy, r, a0, a1) => {
  const p = (a) =>
    `${n(cx + r * Math.cos((a * Math.PI) / 180))} ${n(cy + r * Math.sin((a * Math.PI) / 180))}`;
  return `M${p(a0)}A${n(r)} ${n(r)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p(a1)}`;
};
/** concentric sound arcs fading with distance */
const arcs = (cx, cy, r0, step, count, a0, a1, c, w = 9) =>
  Array.from({ length: count }, (_, i) =>
    S(arc(cx, cy, r0 + i * step, a0, a1), c, w * (1 - i * 0.07), op(Math.max(0.18, 1 - i * 0.16))),
  ).join("");

/* ── scenery ── */
const hills = (y, amp, seed, f, x2 = "", step = 170) => {
  const r = rng(seed);
  const pts = [];
  for (let x = -step; x <= cv.w + step; x += step) pts.push([x, y + (r() * 2 - 1) * amp]);
  let d = `M${n(pts[0][0])} ${n(cv.h)}V${n(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const mx = (pts[i - 1][0] + pts[i][0]) / 2;
    d += `C${n(mx)} ${n(pts[i - 1][1])} ${n(mx)} ${n(pts[i][1])} ${n(pts[i][0])} ${n(pts[i][1])}`;
  }
  return P(`${d}V${cv.h}z`, f, x2);
};
const skyline = (y, seed, f1, f2, lo, hi, win = "", x0 = 0, x1 = cv.w) => {
  const r = rng(seed);
  let pat = "";
  if (win) {
    pat = `p${++uid}`;
    defs.push(
      `<pattern id="${pat}" width="16" height="20" patternUnits="userSpaceOnUse"><rect x="4" y="5" width="7" height="10" rx="1.5" fill="${win}"/></pattern>`,
    );
  }
  let s = "";
  for (let x = x0, i = 0; x < x1; i++) {
    const w = 38 + r() * 50;
    const h = lo + r() * (hi - lo);
    const f = i % 2 ? f1 : f2;
    s += R(x, y - h, w, h, f);
    if (r() < 0.4)
      s += poly(
        [
          [x - 3, y - h],
          [x + w / 2, y - h - 20 - r() * 14],
          [x + w + 3, y - h],
        ],
        i % 2 ? f2 : f1,
      );
    if (win) s += R(x + 4, y - h + 8, w - 8, h - 14, `url(#${pat})`);
    x += w + r() * 6;
  }
  return s;
};
const sailboat = (x, y, s, hull, s1, s2) =>
  G(
    P("M-26 0H26L18 12H-18z", hull) +
      poly(
        [
          [-2, -4],
          [-2, -58],
          [-26, -4],
        ],
        s1,
      ) +
      poly(
        [
          [3, -4],
          [3, -46],
          [22, -4],
        ],
        s2,
      ),
    `translate(${n(x)} ${n(y)}) scale(${s})`,
  );
const sun = (x, y, r, f) =>
  C(x, y, r * 1.9, f, op(0.12)) + C(x, y, r * 1.4, f, op(0.2)) + C(x, y, r, f);
const books = (x, y, w, seed, cols, hmin = 36, hmax = 70) => {
  const r = rng(seed);
  const by = new Map();
  let lean = "";
  let i = 0;
  for (let bx = x; bx < x + w - 14; ) {
    const bw = 11 + r() * 10;
    const bh = hmin + r() * (hmax - hmin);
    const c = cols[Math.floor(r() * cols.length)];
    if (i % 9 === 4) lean += G(R(bx, y - bh, bw, bh, c), `rotate(-8 ${n(bx)} ${n(y)})`);
    else by.set(c, `${by.get(c) ?? ""}M${n(bx)} ${n(y)}v${n(-bh)}h${n(bw)}v${n(bh)}z`);
    bx += bw + (i % 9 === 4 ? 12 : 1.5);
    i++;
  }
  return [...by].map(([c, d]) => P(d, c)).join("") + lean;
};
const shelf = (x, y, w, h, rows, seed, cols, wood = D.w.ink, back = D.w.deep) => {
  const rh = h / rows;
  let s = R(x, y, w, h, back) + R(x, y, w, h, N.h900, 0, op(0.12));
  for (let i = 0; i < rows; i++)
    s +=
      books(x + 8, y + (i + 1) * rh - 6, w - 16, seed + i * 7, cols, rh * 0.5, rh * 0.8) +
      R(x - 4, y + (i + 1) * rh - 6, w + 8, 8, wood);
  return (
    s +
    R(x - 6, y - 6, 8, h + 14, wood) +
    R(x + w - 2, y - 6, 8, h + 14, wood) +
    R(x - 8, y - 10, w + 16, 8, wood)
  );
};
const plant = (x, y, s, pot, l1, l2) => {
  const leaf = (a, len) =>
    `<g transform="rotate(${a})">${P(`M0 0C-${n(len * 0.2)} -${n(len * 0.4)} -${n(len * 0.14)} -${n(len * 0.8)} 0 -${len}z`, l1)}${P(`M0 0C${n(len * 0.2)} -${n(len * 0.4)} ${n(len * 0.14)} -${n(len * 0.8)} 0 -${len}z`, l2)}</g>`;
  return (
    G(
      [
        [-58, 70],
        [52, 66],
        [-34, 98],
        [30, 104],
        [-8, 118],
        [8, 84],
      ]
        .map((p) => leaf(p[0], p[1]))
        .join("") +
        P("M-20-16H20L15 34H-15z", pot) +
        P("M4-16H20L15 34H4z", shade(pot)) +
        R(-22, -20, 44, 8, shade(pot), 3),
      `translate(${n(x)} ${n(y - 34 * s)}) scale(${s})`,
    ) + shadow(x, y, 24 * s, 3.5 * s)
  );
};
const rug = (cx, cy, rx, ry, cols) =>
  cols.map((c, i) => E(cx, cy, rx * (1 - i * 0.18), ry * (1 - i * 0.18), c)).join("");
const win = (x, y, w, h, inner, frame = N.paper, arch = false, bars = true) => {
  const shape = (i) =>
    arch
      ? P(
          `M${n(x + i)} ${n(y + h - i)}V${n(y + w / 2)}A${n(w / 2 - i)} ${n(w / 2 - i)} 0 0 1 ${n(x + w - i)} ${n(y + w / 2)}V${n(y + h - i)}z`,
          "#000",
        )
      : R(x + i, y + i, w - 2 * i, h - 2 * i, "#000");
  const outer = arch
    ? P(
        `M${n(x)} ${n(y + h)}V${n(y + w / 2)}A${n(w / 2)} ${n(w / 2)} 0 0 1 ${n(x + w)} ${n(y + w / 2)}V${n(y + h)}z`,
        frame,
      )
    : R(x, y, w, h, frame, 4);
  return (
    G(
      arch
        ? P(
            `M${n(x)} ${n(y + h)}V${n(y + w / 2)}A${n(w / 2)} ${n(w / 2)} 0 0 1 ${n(x + w)} ${n(y + w / 2)}V${n(y + h)}z`,
            N.h800,
            op(0.1),
          )
        : R(x, y, w, h, N.h800, 4, op(0.1)),
      "translate(8 10)",
    ) +
    outer +
    clip(shape(9), inner) +
    (bars
      ? R(x + w / 2 - 3, y + 8, 6, h - 8, frame) + R(x + 8, y + h * 0.45, w - 16, 6, frame)
      : "")
  );
};
const bubble = (x, y, w, h, f, tx, ty, flip = 0) => {
  const bx = flip ? x + w - 46 : x + 22;
  const mk = (fl, x2) =>
    R(x, y, w, h, fl, Math.min(h / 2, 34), x2) +
    poly(
      [
        [bx, y + h - 4],
        [bx + 26, y + h - 4],
        [tx, ty],
      ],
      fl,
      x2,
    );
  return G(mk(N.h800, op(0.15)), "translate(0 5)") + mk(f, "");
};
const bars = (x, y, w, fr, f, h = 8, gap = 15, x2 = "") =>
  fr.map((k, i) => R(x, y + i * gap, w * k, h, f, h / 2, x2)).join("");
const bunting = (x0, y0, x1, y1, sag, cols, k = 9) => {
  let s = S(
    `M${n(x0)} ${n(y0)}Q${n((x0 + x1) / 2)} ${n((y0 + y1) / 2 + sag)} ${n(x1)} ${n(y1)}`,
    N.h800,
    2,
    op(0.6),
  );
  for (let i = 1; i <= k; i++) {
    const t = i / (k + 1);
    const px = x0 + (x1 - x0) * t;
    const py = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + sag) + t * t * y1;
    s += poly(
      [
        [px - 11, py],
        [px + 11, py + 2],
        [px, py + 26],
      ],
      cols[i % cols.length],
    );
  }
  return s;
};
const deskFurn = (x, y, w, h, top, leg) =>
  R(x + 8, y + 10, 7, h - 10, leg) +
  R(x + w - 15, y + 10, 7, h - 10, leg) +
  R(x, y, w, 12, top, 3) +
  R(x, y + 8, w, 4, shade(top), 0) +
  shadow(x + w / 2, y + h + 1, w * 0.55, 4);

const openBook = (x, y, w, h, cover, page, line) => {
  const pg = (k, f) =>
    P(
      `M${x + (k * w) / 2} ${y + 3}Q${x + (k * w) / 4} ${y - 6} ${x} ${y + 3}V${y + h}Q${x + (k * w) / 4} ${y + h - 8} ${x + (k * w) / 2} ${y + h}z`,
      f,
    );
  let l = "";
  for (let i = 0; i < 4; i++)
    l +=
      R(x - w / 2 + 12, y + 14 + (i * (h - 24)) / 4, w / 2 - 26, 4, line, 2, op(0.55)) +
      R(x + 12, y + 14 + (i * (h - 24)) / 4, w / 2 - 26, 4, line, 2, op(0.55));
  return R(x - w / 2 - 5, y + 5, w + 10, h, cover, 4) + pg(-1, page) + pg(1, shade(page)) + l;
};
const pencil = (x, y, len, ang, body, w = 22) =>
  G(
    R(-14 - w * 0.4, -w / 2, w * 0.4, w, D.s.bright, 5) +
      R(-14, -w / 2, 14, w, N.deep) +
      R(0, -w / 2, len, w, body) +
      R(0, 0, len, w / 2, shade(body)) +
      poly(
        [
          [len, -w / 2],
          [len + w * 1.1, 0],
          [len, w / 2],
        ],
        N.warm,
      ) +
      poly(
        [
          [len + w * 0.78, -w * 0.17],
          [len + w * 1.1, 0],
          [len + w * 0.78, w * 0.17],
        ],
        N.h800,
      ),
    `translate(${n(x)} ${n(y)}) rotate(${ang})`,
  );
const laptop = (x, y, w, scr, key = N.h700) =>
  P(`M${x + 8} ${y - w * 0.55}H${x + w - 8}L${x + w - 2} ${y}H${x + 2}z`, N.h800) +
  P(`M${x + 14} ${y - w * 0.55 + 6}H${x + w - 14}L${x + w - 8} ${y - 6}H${x + 8}z`, scr) +
  R(x - 6, y, w + 12, 7, key, 3);
const cup = (x, y, f, r = 9) =>
  R(x - r, y - r * 1.4, r * 2, r * 1.4, f, 3) +
  S(`M${x + r} ${y - r}h4q4 0 4 4t-4 4h-4`, f, 3) +
  R(x - r, y - r * 1.4, r * 2, 3, N.white, 1, op(0.5));
/* ── people ── */
/** simple geometric figure. Feet at (x,y); s scales a 100-unit adult. Returns {s: svg, hand: {l,r}} in world space. */
function person(o) {
  const {
    x,
    y,
    s = 1,
    sk = 1,
    hr = 0,
    hs = "short",
    top = D.l.fill,
    bot = N.h800,
    kid = 0,
    pose = "stand",
  } = o;
  const { la = [-8, 24], ra = [8, 24], tilt = 0, lean = 0, flip = 1, dress = 0, bk } = o;
  const skin = SK[sk];
  const hair = HR[hr];
  const hrad = kid ? 12 : 10.5;
  const hy = kid ? -68 : -88;
  const sy = kid ? -52 : -70;
  const hip = kid ? -28 : -38;
  const tw = o.w ?? (kid ? 12 : 14);
  const dy = pose === "floor" ? -hip - 14 : 0;
  const tsh = shade(top);
  const arm = (side, [dx, dyy], f) => {
    const px = side * (tw - 3);
    const py = sy + 5;
    return (
      S(
        `M${n(px)} ${n(py)}Q${n(px + dx * 0.5 + side * 4)} ${n(py + dyy * 0.5 + 3)} ${n(px + dx)} ${n(py + dyy)}`,
        f,
        6.6,
      ) + C(px + dx, py + dyy, 3.6, skin[side < 0 ? 0 : 1])
    );
  };
  const torso =
    P(
      `M${-tw + 5} ${sy}L${tw - 5} ${sy}Q${tw} ${sy} ${tw} ${sy + 6}L${tw + 1} ${hip}L${-tw - 1} ${hip}L${-tw} ${sy + 6}Q${-tw} ${sy} ${-tw + 5} ${sy}z`,
      top,
    ) + P(`M2 ${sy}L${tw - 5} ${sy}Q${tw} ${sy} ${tw} ${sy + 6}L${tw + 1} ${hip}L2 ${hip}z`, tsh);
  let lower = "";
  if (pose === "floor")
    lower =
      E(0, hip + 4, tw + 12, 9, bot) +
      E(0, hip + 9, tw + 12, 5, shade(bot)) +
      E(-tw - 6, hip + 8, 7, 4, N.h950) +
      E(tw + 6, hip + 8, 7, 4, N.h950);
  else if (dress)
    lower =
      P(`M${-tw - 1} ${hip - 6}L${-tw - 10} ${hip + 34}H${tw + 10}L${tw + 1} ${hip - 6}z`, top) +
      P(`M3 ${hip - 6}L3 ${hip + 34}H${tw + 10}L${tw + 1} ${hip - 6}z`, tsh) +
      R(-7.5, hip + 34, 6, -hip - 38, skin[0], 2) +
      R(1.5, hip + 34, 6, -hip - 38, skin[1], 2) +
      E(-4.5, -2, 6.5, 3, N.h950) +
      E(4.5, -2, 6.5, 3, N.h950);
  else if (pose === "stand")
    lower =
      R(-9, hip, 8, -hip - 3, bot, 3) +
      R(1, hip, 8, -hip - 3, shade(bot), 3) +
      E(-5.5, -2, 6.5, 3.2, N.h950) +
      E(5.5, -2, 6.5, 3.2, N.h950);
  const face =
    hs === "scarf" ? E(0, hy + 1, hrad - 1, hrad + 0.5, skin[0]) : C(0, hy + 1.2, hrad, skin[0]);
  let hairBack = "";
  let hairTop = "";
  let longBack = "";
  if (hs === "long")
    longBack = R(-hrad - 3, hy - hrad - 3, 2 * hrad + 6, 2 * hrad + 30, hair, hrad + 3);
  if (hs === "scarf")
    hairBack =
      C(0, hy, hrad + 4.2, top) +
      P(`M0 ${hy - hrad - 4}A${hrad + 4.2} ${hrad + 4.2} 0 0 1 0 ${hy + hrad + 4}z`, tsh, op(0.9)) +
      P(
        `M${-hrad - 3} ${hy + 8}Q0 ${hy + hrad + 16} ${hrad + 3} ${hy + 8}L${hrad + 6} ${sy + 4}H${-hrad - 6}z`,
        top,
      );
  if (["short", "long", "bun"].includes(hs)) hairTop = C(0, hy - 1.4, hrad + 1.3, hair);
  if (hs === "bun") hairTop += C(0, hy - hrad - 5, 5.5, hair);
  if (hs === "curly")
    hairBack =
      [-165, -135, -108, -80, -50, -15, 180, 0]
        .map((a) =>
          C(
            (hrad + 1.5) * Math.cos((a * Math.PI) / 180),
            hy + (hrad + 1.5) * Math.sin((a * Math.PI) / 180) + 1,
            6.2,
            hair,
          ),
        )
        .join("") + C(0, hy - 2, hrad + 1, hair);
  const phones = o.phones
    ? S(
        `M${-hrad - 3} ${hy + 1}A${hrad + 3} ${hrad + 4} 0 0 1 ${hrad + 3} ${hy + 1}`,
        N.h800,
        3.2,
      ) +
      R(-hrad - 6.5, hy - 3, 6.5, 12, o.phones, 3) +
      R(hrad, hy - 3, 6.5, 12, shade(o.phones), 3)
    : "";
  const fringe = ["short", "long", "bun"].includes(hs)
    ? P(
        `M${-hrad - 0.4} ${hy + 0.6}A${hrad + 0.4} ${hrad + 0.4} 0 0 1 ${hrad + 0.4} ${hy + 0.6}Q${hrad * 0.4} ${hy - hrad * 0.45} ${-hrad * 0.15} ${hy - hrad * 0.2}Q${-hrad * 0.65} ${hy + 1.5} ${-hrad - 0.4} ${hy + 0.6}z`,
        hair,
      )
    : "";
  const head = G(
    R(-3.6, hy + hrad - 3, 7.2, 9, skin[1]) + hairBack + hairTop + face + fringe + phones,
    tilt ? `rotate(${tilt} 0 ${hy + hrad})` : "",
  );
  const pack = bk ? R(-tw - 7, sy + 2, 9, 30, bk, 4) : "";
  const arms = arm(-1, la, top) + arm(1, ra, tsh);
  const upper = G(
    longBack + pack + torso + (o.front ? head + arms : arms + head),
    lean ? `rotate(${lean} 0 ${hip})` : "",
  );
  const sx = flip * s;
  const t = `translate(${n(x)} ${n(y + dy * s)}) scale(${n(sx)} ${n(s)})`;
  const hand = (side, [ax, ay]) => {
    const px = side * (tw - 3) + ax;
    const py = sy + 5 + ay;
    const a = (lean * Math.PI) / 180;
    const rx = px * Math.cos(a) - (py - hip) * Math.sin(a);
    const ry = px * Math.sin(a) + (py - hip) * Math.cos(a) + hip;
    return [x + rx * sx, y + (ry + dy) * s];
  };
  return {
    s: shadow(x, y, 24 * s, 3.8 * s) + G(lower + upper, t),
    hand: { l: hand(-1, la), r: hand(1, ra) },
    head: [x, y + (hy + dy) * s],
  };
}

/* ── assembly ── */
const files = new Map();
function canvas(name, w, h, title, build, { role = false } = {}) {
  cv.w = w;
  cv.h = h;
  defs = [];
  uid = 0;
  const body = build();
  const aria = role ? ' role="img"' : "";
  files.set(
    name,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"${aria}><title>${title}</title>${defs.length ? `<defs>${defs.join("")}</defs>` : ""}${body}</svg>\n`,
  );
}
const text = (x, y, size, f, str, x2 = "") =>
  `<text x="${n(x)}" y="${n(y)}" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-weight="700" font-size="${size}" fill="${f}"${x2}>${str}</text>`;

/* ── 1200x520 hero scenes ── */
canvas(
  "scene-listening",
  1200,
  520,
  "Children listening with headphones in a reading corner while sound arcs ripple from a speaker",
  () => {
    let s = R(0, 0, 1200, 520, D.l.soft);
    for (let i = 0; i < 5; i++)
      s += P(
        `M${430 + i * 190} 400V150A80 80 0 0 1 ${590 + i * 190} 150V400z`,
        D.l.bright,
        op(0.1),
      );
    const sea =
      R(100, 60, 260, 330, N.sky) +
      sun(300, 170, 22, D.w.bright) +
      hills(235, 16, 3, D.l.bright, op(0.35)) +
      hills(262, 14, 5, D.l.bright, op(0.6)) +
      R(90, 296, 290, 120, D.r.bright, op(0.5)) +
      sailboat(205, 306, 1.1, N.h800, N.white, N.paper) +
      sailboat(300, 330, 0.7, N.h700, N.paper, N.white);
    s += win(100, 60, 260, 330, sea, N.paper, true);
    s += G(
      P(
        "M10-100C-50-100-75-55-70-5C-66 40-40 60-35 95C-32 125-5 140 25 130C55 118 55 88 45 68C38 52 70 38 82 5C95-45 65-100 10-100z",
        D.l.bright,
      ) +
        P(
          "M8-68C-28-66-42-35-38-2C-35 22-10 38-8 62C-7 80 18 82 22 62C25 45 52 28 58 2C66-35 40-66 8-68z",
          D.l.bright,
        ) +
        S("M10-38C34-34 30-6 12 6", D.l.soft, 9),
      "translate(880 215) scale(1.3)",
      op(0.24),
    );
    s +=
      R(0, 400, 1200, 120, N.deep) +
      R(0, 392, 1200, 10, D.l.fill, 0, op(0.3)) +
      R(0, 446, 1200, 3, N.h800, 0, op(0.05)) +
      R(0, 496, 1200, 3, N.h800, 0, op(0.05));
    s += shelf(1020, 96, 150, 268, 3, 11, [D.l.fill, D.r.bright, D.s.bright, D.w.bright, N.paper]);
    s += rug(740, 458, 380, 54, [D.l.fill, D.l.soft, D.l.bright, D.l.soft]);
    s +=
      arcs(612, 304, 56, 40, 6, -48, 48, D.l.bright, 10) +
      arcs(466, 304, 56, 40, 3, 132, 228, D.l.bright, 8);
    s +=
      R(445, 338, 190, 60, D.w.ink) +
      R(445, 338, 190, 9, D.w.bright) +
      R(460, 396, 8, 24, D.w.deep) +
      R(612, 396, 8, 24, D.w.deep) +
      shadow(540, 421, 120, 6);
    s +=
      lift((f, x2) => R(470, 266, 140, 72, f || N.h800, 14, x2)) +
      C(515, 302, 24, N.h700) +
      C(515, 302, 14, D.l.bright) +
      C(515, 302, 5, N.h900) +
      R(556, 282, 44, 8, D.l.soft, 4) +
      R(556, 298, 30, 8, D.l.bright, 4) +
      C(584, 322, 7, D.w.bright) +
      S("M495 266Q540 232 585 266", N.h800, 6);
    const t = person({
      x: 940,
      y: 446,
      s: 2.7,
      sk: 3,
      hr: 0,
      hs: "curly",
      top: D.s.bright,
      la: [-32, -2],
      ra: [4, 30],
      lean: -2,
      tilt: -6,
      front: 1,
    });
    const k1 = person({
      x: 650,
      y: 482,
      s: 2.3,
      sk: 1,
      hr: 1,
      hs: "bun",
      top: D.w.bright,
      bot: N.h700,
      kid: 1,
      pose: "floor",
      phones: D.r.fill,
      la: [8, 20],
      ra: [-8, 20],
      tilt: 4,
    });
    const k2 = person({
      x: 808,
      y: 492,
      s: 2.6,
      sk: 4,
      hr: 0,
      hs: "short",
      top: D.r.bright,
      kid: 1,
      pose: "floor",
      phones: D.s.bright,
      la: [8, 22],
      ra: [-8, 22],
      tilt: -6,
      flip: -1,
    });
    s += t.s + k1.s + k2.s;
    s += arcs(...k2.head, 42, 15, 3, 205, 335, D.s.bright, 6);
    s +=
      plant(80, 534, 2.3, D.s.bright, D.l.fill, D.l.deep) +
      plant(1130, 540, 1.6, D.w.bright, D.l.fill, D.l.deep);
    s += R(40, 500, 0, 0, N.paper);
    return s;
  },
);

const stack = (x, y, list) =>
  list.reduce((acc, [w, h, c], i, a) => {
    const yy = y - a.slice(0, i + 1).reduce((t, v) => t + v[1], 0);
    return (
      acc +
      R(x + (i % 2 ? 6 : 0), yy, w, h, c, 3) +
      R(x + (i % 2 ? 6 : 0) + 8, yy + 4, w - 16, 3, N.paper, 2, op(0.55))
    );
  }, "") + shadow(x + 80, y + 2, 110, 5);
const handDot = (p, sk, r = 7) => C(p[0], p[1], r, SK[sk][0]);

canvas(
  "scene-reading",
  1200,
  520,
  "A child reads in an armchair in a library nook while words drift up from the open book",
  () => {
    const rs = rng(77);
    let sky =
      R(770, 40, 300, 360, D.r.deep) + C(950, 142, 28, D.w.bright) + C(963, 134, 26, D.r.deep);
    for (let i = 0; i < 16; i++)
      sky += C(790 + rs() * 260, 60 + rs() * 160, 1.2 + rs() * 1.8, N.white, op(0.85));
    sky +=
      hills(300, 18, 2, D.r.ink) +
      hills(338, 12, 8, D.r.fill, op(0.55)) +
      skyline(400, 9, D.r.deep, D.r.ink, 24, 78, D.w.bright, 770, 1070);
    let s = R(0, 0, 1200, 520, D.r.soft);
    for (let i = 0; i < 4; i++)
      s += P(
        `M${540 + i * 190} 400V170A80 80 0 0 1 ${700 + i * 190} 170V400z`,
        D.r.bright,
        op(0.09),
      );
    s +=
      win(770, 40, 300, 360, sky, N.paper, true) +
      P("M735 30H775C770 130 782 260 772 420H735z", D.s.bright) +
      P("M1105 30H1065C1070 130 1058 260 1068 420H1105z", D.s.bright) +
      P("M1105 30H1085C1090 130 1078 260 1088 420H1105z", D.s.fill);
    s +=
      R(0, 400, 1200, 120, N.deep) +
      R(0, 392, 1200, 10, D.r.fill, 0, op(0.25)) +
      R(0, 450, 1200, 3, N.h800, 0, op(0.05)) +
      R(0, 498, 1200, 3, N.h800, 0, op(0.05));
    s += shelf(
      50,
      60,
      440,
      330,
      4,
      21,
      [D.r.bright, D.s.bright, D.w.bright, D.l.bright, N.paper, D.r.fill],
      D.r.ink,
      D.r.deep,
    );
    s += S("M452 46L430 404", D.w.ink, 7) + S("M510 46L494 404", D.w.ink, 7);
    for (let i = 0; i < 6; i++) {
      const y = 96 + i * 54;
      const k = (y - 46) / 358;
      s += S(`M${452 - 22 * k} ${y}L${510 - 16 * k} ${y}`, D.w.ink, 6);
    }
    s += rug(655, 462, 330, 46, [D.r.fill, D.r.soft, D.r.bright]);
    s +=
      R(857.5, 232, 5, 178, N.h800) +
      P("M826 232L840 192H880L894 232z", D.w.bright) +
      P("M860 192H880L894 232H860z", D.w.fill, op(0.55)) +
      E(860, 411, 28, 5, N.h800) +
      shadow(860, 414, 40, 4);
    s +=
      R(560, 258, 190, 160, D.s.fill, 46) +
      R(655, 258, 95, 160, D.s.deep, 46, op(0.28)) +
      shadow(655, 432, 150, 8);
    const adult = person({
      x: 250,
      y: 456,
      s: 2.7,
      sk: 0,
      hr: 1,
      hs: "long",
      top: D.l.bright,
      bot: N.h800,
      la: [-3, 28],
      ra: [8, -48],
      lean: -2,
    });
    s +=
      adult.s +
      R(adult.hand.r[0] - 9, adult.hand.r[1] - 26, 18, 30, D.s.bright, 2) +
      R(adult.hand.l[0] - 9, adult.hand.l[1] - 12, 20, 6, D.w.bright, 2);
    const kid = person({
      x: 655,
      y: 459,
      s: 2.4,
      sk: 2,
      hr: 0,
      hs: "short",
      top: D.w.bright,
      kid: 1,
      pose: "bust",
      la: [-6, 8],
      ra: [6, 8],
      tilt: 5,
    });
    s +=
      kid.s +
      R(560, 392, 190, 46, D.s.bright, 16) +
      R(540, 330, 44, 100, D.s.fill, 16) +
      R(726, 330, 44, 100, D.s.deep, 16) +
      R(570, 432, 14, 22, D.w.ink) +
      R(726, 432, 14, 22, D.w.ink);
    s +=
      openBook(655, 350, 124, 58, D.r.fill, N.surface, D.r.fill) +
      handDot(kid.hand.l, 2) +
      handDot(kid.hand.r, 2);
    const cols = [D.r.bright, D.w.bright, D.s.bright, D.l.bright];
    for (let i = 0; i < 7; i++)
      s += R(
        0,
        0,
        54 - i * 4,
        8,
        cols[i % 4],
        4,
        ` transform="translate(${n(596 + (i % 2) * 70 + i * 6)} ${n(236 - i * 24)}) rotate(${-12 + i * 3})"${op(Math.max(0.4, 1 - i * 0.1))}`,
      );
    s +=
      stack(960, 500, [
        [170, 24, D.s.fill],
        [150, 22, D.r.bright],
        [160, 22, D.w.bright],
        [120, 20, D.l.fill],
      ]) + plant(1140, 544, 1.7, D.w.bright, D.l.fill, D.l.deep);
    return s;
  },
);

canvas(
  "scene-speaking",
  1200,
  520,
  "Two people talk in a harbor square under speech bubbles while a student waves hello",
  () => {
    let s = R(0, 0, 1200, 520, D.s.soft) + sun(1090, 112, 38, D.w.bright);
    s +=
      R(0, 300, 1200, 110, D.r.bright, 0, op(0.25)) +
      sailboat(300, 330, 0.9, N.h800, N.white, N.paper) +
      sailboat(930, 346, 0.7, N.h700, N.paper, N.white);
    s +=
      G(skyline(390, 31, D.s.bright, D.w.bright, 110, 220, N.surface), "", op(0.3)) +
      G(skyline(408, 17, D.s.bright, D.s.fill, 70, 150, N.warm), "", op(0.55));
    s += bunting(0, 36, 1200, 62, 40, [D.s.bright, D.w.bright, D.l.bright, D.r.bright], 14);
    s += R(0, 404, 1200, 116, N.deep);
    for (let i = 0; i < 9; i++)
      s += S(`M${i * 150 - 40} 520L${i * 105 + 100} 404`, N.h800, 2, op(0.07));
    s += R(0, 462, 1200, 3, N.h800, 0, op(0.06));
    // market stall
    s +=
      R(70, 130, 7, 290, D.w.ink) +
      R(363, 130, 7, 290, D.w.ink) +
      R(70, 300, 300, 120, D.w.ink) +
      R(60, 294, 320, 14, D.w.bright);
    const vendor = person({
      x: 218,
      y: 366,
      s: 1.9,
      sk: 3,
      hr: 0,
      hs: "short",
      top: N.white,
      pose: "bust",
      la: [-10, 6],
      ra: [10, 6],
    });
    s += vendor.s;
    for (let i = 0; i < 7; i++)
      s +=
        poly(
          [
            [60 + i * 46, 100],
            [106 + i * 46, 100],
            [112 + i * 46, 146],
            [66 + i * 46, 146],
          ],
          i % 2 ? N.white : D.s.fill,
        ) + C(89 + i * 46, 146, 23, i % 2 ? N.white : D.s.fill);
    s += R(56, 92, 330, 12, D.s.deep, 4);
    const fruit = [D.s.bright, D.w.bright, D.l.bright, D.s.fill, D.w.bright];
    for (let i = 0; i < 12; i++)
      s += C(96 + i * 22, 286 - (i % 3 === 1 ? 14 : 0), 11, fruit[i % 5]);
    s += R(90, 322, 260, 10, D.w.deep, 2, op(0.6));
    // two speakers
    const A = person({
      x: 560,
      y: 458,
      s: 2.8,
      sk: 2,
      hr: 0,
      hs: "short",
      top: D.l.fill,
      la: [-4, 24],
      ra: [15, -8],
      tilt: 8,
      front: 1,
    });
    const B = person({
      x: 760,
      y: 462,
      s: 2.8,
      sk: 0,
      hr: 1,
      hs: "long",
      top: D.w.bright,
      flip: -1,
      la: [-4, 24],
      ra: [15, -8],
      tilt: 8,
      front: 1,
    });
    s += A.s + B.s;
    const K = person({
      x: 1020,
      y: 470,
      s: 2.2,
      sk: 4,
      hr: 0,
      hs: "curly",
      top: D.r.bright,
      kid: 1,
      bk: D.l.fill,
      ra: [10, -36],
      la: [-6, 24],
      tilt: -5,
    });
    s += K.s;
    s +=
      bubble(360, 52, 250, 116, D.s.bright, 560, 188, 1) +
      bars(388, 84, 190, [1, 0.72, 0.88], N.white, 9, 22);
    let wave = bubble(700, 40, 250, 110, N.white, 764, 184, 0);
    for (let i = 0; i < 15; i++) {
      const h = 14 + Math.abs(Math.sin(i * 0.9 + 0.4)) * 44;
      wave += R(732 + i * 14, 95 - h / 2, 8, h, D.s.fill, 4);
    }
    s +=
      wave +
      bubble(900, 180, 130, 72, D.w.bright, 1004, 290, 1) +
      C(938, 216, 8, N.h800) +
      C(965, 216, 8, N.h800) +
      C(992, 216, 8, N.h800);
    s +=
      plant(60, 540, 1.9, D.w.bright, D.l.fill, D.l.deep) +
      plant(1150, 540, 1.5, D.s.bright, D.l.fill, D.l.deep);
    return s;
  },
);

canvas(
  "scene-writing",
  1200,
  520,
  "Students write at desks and a chalkboard in morning light with a giant pencil drawing an underline",
  () => {
    let s = R(0, 0, 1200, 520, D.w.soft) + R(0, 280, 1200, 130, D.w.bright, 0, op(0.2));
    for (let i = 0; i < 4; i++)
      s += P(
        `M${600 + i * 170} 400V160A70 70 0 0 1 ${740 + i * 170} 160V400z`,
        D.w.bright,
        op(0.1),
      );
    s += R(80, 56, 480, 262, D.w.ink, 12) + R(94, 70, 452, 234, N.h800, 6);
    for (let k = 0; k < 4; k++)
      s += S(
        `M116 ${114 + k * 46}q15-30 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0${k % 2 ? "" : "t30 0"}`,
        N.paper,
        4,
        op(0.85),
      );
    s +=
      S("M116 130H300", D.w.bright, 6) +
      S("M116 268H430", D.w.bright, 6) +
      R(80, 316, 480, 10, D.w.ink) +
      R(120, 306, 26, 8, N.white, 3) +
      R(156, 308, 18, 6, D.s.bright, 3);
    const view =
      R(850, 50, 250, 300, N.sky) +
      sun(1040, 120, 20, D.w.bright) +
      hills(250, 14, 12, D.l.bright, op(0.4)) +
      hills(290, 10, 4, D.l.fill, op(0.6));
    s +=
      win(850, 50, 250, 300, view, N.paper, false) +
      poly(
        [
          [870, 350],
          [1090, 350],
          [880, 520],
          [420, 520],
        ],
        D.w.bright,
        op(0.16),
      ) +
      poly(
        [
          [1100, 350],
          [1130, 350],
          [1000, 520],
          [900, 520],
        ],
        D.w.bright,
        op(0.14),
      );
    s +=
      R(0, 400, 1200, 120, N.deep) +
      R(0, 392, 1200, 10, D.w.fill, 0, op(0.25)) +
      R(0, 452, 1200, 3, N.h800, 0, op(0.05)) +
      R(0, 500, 1200, 3, N.h800, 0, op(0.05));
    const board = person({
      x: 360,
      y: 456,
      s: 2.6,
      sk: 3,
      hr: 0,
      hs: "bun",
      top: D.s.bright,
      bot: N.h700,
      la: [-4, 26],
      ra: [12, -31],
      tilt: -4,
      front: 1,
    });
    s += board.s + R(board.hand.r[0] - 4, board.hand.r[1] - 14, 8, 20, N.white, 3);
    const desk = (x, y, w) =>
      poly(
        [
          [x + 20, y],
          [x + w - 20, y],
          [x + w, y + 30],
          [x, y + 30],
        ],
        D.w.bright,
      ) +
      R(x, y + 30, w, 10, D.w.ink) +
      R(x + 12, y + 40, 8, 70, D.w.ink) +
      R(x + w - 20, y + 40, 8, 70, D.w.ink) +
      shadow(x + w / 2, y + 112, w * 0.55, 5);
    const wr = person({
      x: 700,
      y: 450,
      s: 2.5,
      sk: 1,
      hr: 2,
      hs: "short",
      top: D.l.bright,
      kid: 1,
      pose: "bust",
      la: [-6, 20],
      ra: [6, 22],
      tilt: 14,
    });
    s +=
      wr.s +
      desk(590, 376, 240) +
      poly(
        [
          [660, 382],
          [770, 382],
          [782, 402],
          [648, 402],
        ],
        N.white,
      ) +
      bars(668, 387, 94, [1], D.r.bright, 2);
    s += pencil(wr.hand.r[0] - 4, wr.hand.r[1] + 8, 60, 152, D.w.bright, 9);
    const th = person({
      x: 990,
      y: 452,
      s: 2.5,
      sk: 4,
      hr: 0,
      hs: "curly",
      top: D.r.bright,
      kid: 1,
      pose: "bust",
      la: [7, -29],
      ra: [6, 20],
      tilt: 7,
    });
    s += th.s + desk(890, 380, 200);
    s +=
      rug(660, 502, 300, 20, [D.w.bright, D.w.soft, D.w.bright]).replace(
        /<ellipse/g,
        '<ellipse opacity=".55"',
      ) +
      stack(30, 514, [
        [170, 22, D.w.fill],
        [150, 20, D.r.bright],
        [160, 20, D.s.bright],
      ]) +
      pencil(40, 448, 100, -3, D.l.bright, 14);
    const cupP = (a, c, l) =>
      G(
        R(-7, -l, 14, l, c, 3) +
          poly(
            [
              [-7, -l],
              [0, -l - 24],
              [7, -l],
            ],
            N.warm,
          ) +
          poly(
            [
              [-2.5, -l - 14],
              [0, -l - 24],
              [2.5, -l - 14],
            ],
            N.h800,
          ) +
          R(-7, -l + 8, 14, 5, N.deep),
        `translate(1140 470) rotate(${a})`,
      );
    s +=
      cupP(-16, D.l.bright, 250) +
      cupP(10, D.s.bright, 205) +
      cupP(-3, D.r.bright, 150) +
      P("M1090 440H1190V520H1100z", D.r.fill) +
      P("M1150 440H1190V520H1150z", D.r.deep) +
      R(1086, 430, 108, 14, D.r.ink, 6) +
      shadow(1140, 520, 70, 6);
    return s;
  },
);

canvas(
  "scene-home",
  1200,
  520,
  "A harbor of four landmarks, a lighthouse, library, cafe and pencil tower, with students at a signpost",
  () => {
    const cloud = (x, y, k) =>
      G(
        E(0, 0, 62, 15, N.white) + C(-18, -10, 18, N.white) + C(14, -15, 23, N.white),
        `translate(${x} ${y}) scale(${k})`,
        op(0.9),
      );
    let s =
      R(0, 0, 1200, 520, N.sky) +
      sun(720, 84, 32, D.w.bright) +
      cloud(110, 120, 0.9) +
      cloud(470, 70, 1) +
      cloud(930, 100, 0.8) +
      cloud(600, 40, 0.5);
    s +=
      hills(250, 24, 2, D.r.bright, op(0.18)) +
      hills(285, 16, 6, D.l.bright, op(0.22)) +
      G(skyline(312, 41, N.h300, N.sky, 28, 84), "", op(0.5));
    s += R(0, 300, 1200, 76, D.r.bright, 0, op(0.32));
    for (let i = 0; i < 8; i++)
      s += S(`M${40 + i * 150} ${320 + (i % 3) * 16}q20-8 40 0t40 0t40 0`, N.white, 3, op(0.55));
    s +=
      sailboat(330, 336, 0.8, N.h800, N.white, N.paper) +
      sailboat(690, 350, 0.6, N.h700, N.paper, N.white) +
      sailboat(1130, 338, 0.7, D.s.fill, N.white, N.paper);
    s += R(0, 372, 1200, 148, N.deep) + R(0, 366, 1200, 7, N.h700);
    for (let i = 0; i < 25; i++) s += R(i * 50 + 10, 352, 5, 16, N.h700);
    const at = (x, inner) => G(inner, `translate(${x} 372)`);
    const hh = (h) => 30 - (10 * h) / 230;
    const band = (h0, h1) =>
      poly(
        [
          [-hh(h0), -h0],
          [hh(h0), -h0],
          [hh(h1), -h1],
          [-hh(h1), -h1],
        ],
        D.l.fill,
      );
    s += at(
      240,
      R(-70, -34, 140, 34, D.l.fill) +
        poly(
          [
            [-78, -34],
            [0, -74],
            [78, -34],
          ],
          D.l.deep,
        ) +
        P("M-30 -30L-20 -230H20L30 -30z", N.white) +
        band(40, 84) +
        band(120, 164) +
        band(200, 230) +
        P("M5 -30L30 -30L20 -230H5z", N.h800, op(0.12)) +
        R(-26, -238, 52, 8, D.l.deep) +
        R(-18, -272, 36, 34, D.w.bright) +
        poly(
          [
            [-26, -272],
            [0, -304],
            [26, -272],
          ],
          D.l.deep,
        ) +
        R(-9, -30, 18, 30, D.l.deep, 4) +
        arcs(28, -255, 34, 30, 4, -52, 52, D.l.bright, 7) +
        arcs(-28, -255, 34, 30, 3, 128, 232, D.l.bright, 7) +
        shadow(0, 2, 90, 5),
    );
    s += at(
      540,
      R(-120, -8, 240, 8, N.paper) +
        R(-110, -132, 220, 124, D.r.fill) +
        R(0, -132, 110, 124, D.r.deep, 0, op(0.25)) +
        poly(
          [
            [-128, -132],
            [0, -198],
            [128, -132],
          ],
          D.r.deep,
        ) +
        P("M-34 -144L-2 -152V-122L-34 -114z", N.white) +
        P("M2 -152L34 -144V-114L2 -122z", N.paper) +
        [0, 1, 2, 3, 4]
          .map(
            (i) => R(-92 + i * 46, -132, 16, 124, N.paper) + R(-84 + i * 46, -132, 8, 124, N.deep),
          )
          .join("") +
        R(-14, -98, 28, 90, D.r.deep, 3) +
        shadow(0, 2, 150, 6),
    );
    s += at(
      820,
      R(-96, -112, 192, 112, D.s.bright) +
        R(0, -112, 96, 112, D.s.fill, 0, op(0.28)) +
        [0, 1, 2, 3, 4, 5]
          .map(
            (i) =>
              R(-96 + i * 32, -112, 32, 30, i % 2 ? N.white : D.s.deep) +
              C(-80 + i * 32, -82, 16, i % 2 ? N.white : D.s.deep),
          )
          .join("") +
        R(-18, -62, 36, 62, D.s.deep, 6) +
        C(-62, -34, 16, N.paper) +
        C(62, -34, 16, N.paper) +
        R(-4, -150, 8, 40, N.h800) +
        bubble(-60, -212, 112, 62, N.white, -24, -122, 0) +
        C(-28, -181, 7, D.s.fill) +
        C(-4, -181, 7, D.s.fill) +
        C(20, -181, 7, D.s.fill) +
        shadow(0, 2, 120, 5),
    );
    s += at(
      1070,
      R(-34, -222, 20, 198, D.w.bright) +
        R(-14, -222, 28, 198, D.w.fill) +
        R(14, -222, 20, 198, D.w.ink) +
        poly(
          [
            [-34, -222],
            [0, -294],
            [34, -222],
          ],
          N.warm,
        ) +
        poly(
          [
            [0, -294],
            [34, -222],
            [0, -222],
          ],
          N.deep,
        ) +
        poly(
          [
            [-11, -270],
            [0, -294],
            [11, -270],
          ],
          N.h800,
        ) +
        R(-34, -26, 68, 26, D.s.bright, 4) +
        R(-34, -36, 68, 10, N.deep) +
        R(-8, -180, 16, 26, D.w.deep, 8) +
        R(-8, -130, 16, 26, D.w.deep, 8) +
        R(-8, -82, 16, 26, D.w.deep, 8) +
        shadow(0, 2, 70, 5),
    );
    s +=
      bunting(246, 140, 530, 188, 28, [D.s.bright, D.w.bright, D.l.bright, D.r.bright], 9) +
      bunting(552, 190, 810, 150, 24, [D.w.bright, D.r.bright, D.s.bright, D.l.bright], 8);
    const board = (y, dir, f) =>
      poly(
        dir > 0
          ? [
              [600, y],
              [692, y],
              [712, y + 14],
              [692, y + 28],
              [600, y + 28],
            ]
          : [
              [600, y],
              [508, y],
              [488, y + 14],
              [508, y + 28],
              [600, y + 28],
            ],
        f,
      ) + R(dir > 0 ? 616 : 524, y + 11, 52, 6, N.white, 3, op(0.85));
    s +=
      R(594, 366, 12, 156, D.w.ink) +
      C(600, 366, 11, D.w.bright) +
      board(380, -1, D.l.fill) +
      board(416, -1, D.r.fill) +
      board(452, 1, D.s.fill) +
      board(488, 1, D.w.fill) +
      shadow(600, 520, 40, 4);
    const mk = (o) => person(o).s;
    s += mk({
      x: 330,
      y: 500,
      s: 1.7,
      sk: 1,
      hr: 1,
      hs: "bun",
      top: D.w.bright,
      bot: N.h700,
      kid: 1,
      bk: D.r.fill,
      tilt: 6,
      la: [-6, 26],
      ra: [24, -14],
    });
    s += mk({
      x: 410,
      y: 512,
      s: 1.85,
      sk: 4,
      hr: 0,
      hs: "curly",
      top: D.l.bright,
      kid: 1,
      bk: D.s.fill,
      tilt: 6,
      la: [-6, 26],
      ra: [8, 26],
    });
    s += mk({
      x: 800,
      y: 508,
      s: 1.95,
      sk: 2,
      hs: "scarf",
      top: D.r.bright,
      flip: -1,
      dress: 1,
      tilt: 4,
      la: [-4, 26],
      ra: [30, -16],
    });
    s += mk({
      x: 890,
      y: 502,
      s: 1.65,
      sk: 0,
      hr: 2,
      hs: "short",
      top: D.s.bright,
      kid: 1,
      bk: D.w.fill,
      flip: -1,
      tilt: 5,
      la: [-6, 26],
      ra: [8, 26],
    });
    s +=
      plant(60, 540, 1.7, D.s.bright, D.l.fill, D.l.deep) +
      plant(1150, 544, 1.5, D.w.bright, D.l.fill, D.l.deep);
    return s;
  },
);

canvas(
  "scene-educators",
  1200,
  520,
  "A teacher points to a data chart on a wall screen while a colleague works on a laptop",
  () => {
    let s =
      R(0, 0, 1200, 520, N.sky) +
      R(0, 0, 660, 410, N.h800) +
      R(0, 0, 660, 410, N.h900, 0, op(0.35));
    for (let i = 0; i < 3; i++)
      s += P(
        `M${690 + i * 170} 400V150A70 70 0 0 1 ${830 + i * 170} 150V400z`,
        D.l.bright,
        op(0.1),
      );
    const view =
      R(820, 70, 250, 340, N.sky) +
      sun(1010, 150, 18, D.w.bright) +
      hills(260, 14, 12, D.l.bright, op(0.4)) +
      R(800, 290, 290, 140, D.r.bright, op(0.45)) +
      sailboat(930, 300, 0.9, N.h800, N.white, N.paper) +
      sailboat(1020, 322, 0.6, D.s.fill, N.paper, N.white);
    s += win(820, 70, 250, 330, view, N.paper, true);
    s +=
      R(0, 400, 1200, 120, N.deep) +
      R(0, 392, 1200, 10, N.h700, 0, op(0.5)) +
      R(0, 450, 1200, 3, N.h800, 0, op(0.05));
    s +=
      lift((f, x2) => R(70, 50, 520, 290, f || N.h700, 10, x2), 7, 0, 0.3) +
      R(84, 64, 492, 262, N.paper, 4);
    for (let i = 0; i < 5; i++) s += R(118, 130 + i * 42, 432, 2, N.deep);
    const hs = [
      [70, 98, 130],
      [60, 84, 110],
      [82, 100, 142],
      [50, 76, 96],
    ];
    DOMS.forEach((d, g) =>
      [d.bright, d.fill, d.deep].forEach((c, b) => {
        s += R(130 + g * 108 + b * 27, 298 - hs[g][b], 22, hs[g][b], c, 3);
      }),
    );
    s +=
      R(118, 298, 432, 3, N.h800) +
      S("M128 240C220 222 300 196 380 180S500 140 548 112", N.h800, 4, ` stroke-dasharray="1 11"`) +
      poly(
        [
          [440, 110],
          [548, 86],
          [548, 190],
          [440, 186],
        ],
        D.w.bright,
        op(0.3),
      );
    DOMS.forEach((d, i) => {
      s += R(110 + i * 90, 78, 14, 14, d.bright, 4) + R(130 + i * 90, 82, 52, 6, N.h300, 3);
    });
    s += shelf(
      1105,
      90,
      86,
      262,
      3,
      5,
      [D.l.bright, D.r.bright, D.s.bright, D.w.bright, N.paper],
      D.w.ink,
      D.w.deep,
    );
    const T = person({
      x: 642,
      y: 468,
      s: 2.7,
      sk: 2,
      hr: 1,
      hs: "short",
      top: D.s.bright,
      bot: N.h700,
      la: [-34, -12],
      ra: [6, 28],
      tilt: -5,
      front: 1,
    });
    s += T.s + R(T.hand.l[0] - 46, T.hand.l[1] - 2, 50, 4, N.white, 2);
    const W = person({
      x: 880,
      y: 492,
      s: 2.5,
      sk: 3,
      hr: 0,
      hs: "bun",
      top: D.l.bright,
      pose: "bust",
      la: [-6, 18],
      ra: [14, 14],
      tilt: 5,
    });
    s +=
      W.s +
      R(770, 396, 330, 16, D.w.ink) +
      R(770, 396, 330, 5, D.w.bright) +
      R(786, 412, 10, 80, D.w.ink) +
      R(1074, 412, 10, 80, D.w.ink) +
      shadow(935, 496, 190, 6);
    s +=
      laptop(950, 396, 120, D.l.soft) +
      stack(790, 396, [
        [84, 16, D.r.fill],
        [76, 14, D.s.bright],
        [80, 12, D.w.bright],
      ]) +
      cup(900, 396, D.s.bright) +
      plant(1150, 546, 1.5, D.w.bright, D.l.fill, D.l.deep);
    return s;
  },
);

canvas(
  "scene-families",
  1200,
  520,
  "A family shares a book and conversation around a kitchen table in the evening",
  () => {
    let s = R(0, 0, 1200, 520, N.warm);
    for (let i = 0; i < 5; i++)
      s += P(
        `M${40 + i * 250} 420V190A60 60 0 0 1 ${160 + i * 250} 190V420z`,
        D.s.bright,
        op(0.07),
      );
    const dusk =
      R(60, 60, 240, 330, D.r.fill) +
      R(60, 190, 240, 120, D.r.bright) +
      R(60, 250, 240, 160, D.w.bright) +
      C(180, 290, 34, D.s.bright) +
      hills(318, 12, 21, D.r.ink) +
      skyline(390, 4, D.r.deep, D.r.ink, 20, 60, D.w.bright, 60, 300);
    s +=
      win(60, 60, 240, 330, dusk, N.paper, true) +
      P("M34 54H70C64 140 76 260 66 400H34z", D.s.bright) +
      P("M326 54H290C296 140 284 260 294 400H326z", D.s.bright) +
      P("M326 54H306C312 140 300 260 310 400H326z", D.s.fill);
    s +=
      R(900, 84, 96, 120, D.w.ink, 4) +
      R(908, 92, 80, 104, N.surface) +
      C(948, 128, 14, D.w.bright) +
      P("M908 196V168Q930 150 948 164T988 160V196z", D.l.fill) +
      R(1020, 110, 90, 90, D.w.ink, 4) +
      R(1028, 118, 74, 74, N.surface) +
      C(1065, 155, 22, D.s.bright) +
      C(1065, 155, 10, N.surface);
    s +=
      R(0, 420, 1200, 100, N.deep) +
      R(0, 410, 1200, 12, D.w.bright, 0, op(0.3)) +
      rug(600, 480, 420, 40, [D.s.bright, N.warm, D.w.bright]);
    s +=
      S("M600 0V120", N.h800, 3) +
      C(600, 190, 180, D.w.bright, op(0.14)) +
      C(600, 190, 110, D.w.bright, op(0.2)) +
      P("M556 160L574 118H626L644 160z", D.w.bright) +
      P("M600 118H626L644 160H600z", D.w.fill, op(0.55));
    const M = person({
      x: 470,
      y: 500,
      s: 2.6,
      sk: 2,
      hs: "scarf",
      top: D.l.fill,
      pose: "bust",
      la: [-4, 20],
      ra: [14, 8],
      tilt: 6,
    });
    const K = person({
      x: 612,
      y: 466,
      s: 2.3,
      sk: 1,
      hr: 1,
      hs: "bun",
      top: D.w.bright,
      kid: 1,
      pose: "bust",
      la: [-5, 10],
      ra: [5, 10],
      tilt: -3,
    });
    const F = person({
      x: 790,
      y: 500,
      s: 2.6,
      sk: 3,
      hr: 2,
      hs: "short",
      top: D.r.bright,
      pose: "bust",
      la: [-8, 20],
      ra: [-2, 22],
      tilt: -6,
    });
    s += M.s + K.s + F.s;
    s +=
      R(260, 400, 700, 18, D.w.ink) +
      R(260, 400, 700, 6, D.w.bright) +
      R(290, 418, 12, 90, D.w.ink) +
      R(918, 418, 12, 90, D.w.ink) +
      shadow(610, 506, 380, 8, 0.12);
    s +=
      openBook(612, 336, 112, 60, D.s.fill, N.surface, D.s.fill) +
      handDot(K.hand.l, 1) +
      handDot(K.hand.r, 1);
    s +=
      E(500, 398, 44, 8, D.s.deep) +
      P("M456 398Q500 440 544 398z", D.s.fill) +
      C(482, 386, 13, D.s.bright) +
      C(506, 382, 13, D.w.bright) +
      C(522, 390, 12, D.l.bright) +
      cup(700, 400, D.w.bright) +
      cup(870, 400, D.r.bright);
    s +=
      bubble(370, 96, 168, 84, D.s.bright, 466, 236, 0) +
      bars(392, 118, 108, [1, 0.7], N.white, 8, 20) +
      bubble(770, 100, 176, 84, D.l.bright, 810, 238, 0) +
      bars(792, 122, 116, [0.8, 1], N.white, 8, 20) +
      S("M888 164q10-8 20 0", N.white, 4, op(0.9));
    const chair = (x, f) =>
      R(x, 330, 14, 190, D.w.ink, 5) +
      R(x + 86, 330, 14, 190, D.w.ink, 5) +
      R(x - 6, 322, 112, 20, D.w.ink, 8) +
      R(x + 14, 372, 72, 14, f, 5) +
      R(x + 14, 408, 72, 14, f, 5) +
      R(x + 14, 444, 72, 14, f, 5);
    s += chair(10, D.w.fill) + chair(1090, D.w.fill);
    return s;
  },
);

canvas(
  "scene-games",
  1200,
  520,
  "Students cheer around a four-colour board game with a die and pawns",
  () => {
    const r = rng(5);
    let s =
      R(0, 0, 1200, 520, N.h800) +
      C(600, 250, 330, N.h700, op(0.55)) +
      C(600, 250, 220, N.h700, op(0.6)) +
      G(skyline(400, 3, N.h900, N.h950, 90, 210, D.w.bright), "", op(0.28));
    s += poly(
      [
        [480, 0],
        [720, 0],
        [900, 400],
        [300, 400],
      ],
      N.white,
      op(0.05),
    );
    const pf = (y) => {
      const f = (y - 396) / 104;
      return [270 - 110 * f, 930 + 110 * f];
    };
    const kids = [
      [330, 1, D.s.bright, 1, [-12, -34], [12, -34]],
      [600, 4, D.l.bright, 1, [-8, -12], [10, -36]],
      [870, 0, D.w.bright, 1, [-6, -38], [8, -10]],
    ];
    kids.forEach(([x, sk, top, kid, la, ra], i) => {
      s += person({
        x,
        y: 464,
        s: 2.5,
        sk,
        hr: i === 2 ? 2 : i === 0 ? 0 : 0,
        hs: ["bun", "curly", "short"][i],
        top,
        kid,
        pose: "bust",
        la,
        ra,
        tilt: (i - 1) * 6,
        front: 1,
      }).s;
    });
    s +=
      poly(
        [
          [160, 396],
          [1040, 396],
          [1160, 520],
          [40, 520],
        ],
        D.w.ink,
      ) +
      poly(
        [
          [160, 396],
          [1040, 396],
          [1042, 402],
          [158, 402],
        ],
        D.w.bright,
      );
    s +=
      poly(
        [
          [250, 408],
          [950, 408],
          [1056, 508],
          [144, 508],
        ],
        N.paper,
      ) +
      poly(
        [
          [250, 408],
          [950, 408],
          [956, 414],
          [244, 414],
        ],
        N.deep,
      );
    const tile = (row, j, c) => {
      const y0 = 420 + row * 34;
      const [l0, r0] = pf(y0);
      const [l1, r1] = pf(y0 + 28);
      const a = (l, rr, k) => l + ((rr - l) * k) / 12;
      return poly(
        [
          [a(l0, r0, j) + 2, y0],
          [a(l0, r0, j + 1) - 2, y0],
          [a(l1, r1, j + 1) - 2, y0 + 28],
          [a(l1, r1, j) + 2, y0 + 28],
        ],
        c,
      );
    };
    const cols = [D.l.bright, D.r.bright, D.s.bright, D.w.bright];
    for (let j = 0; j < 12; j++) s += tile(0, j, cols[j % 4]) + tile(2, j, cols[(j + 2) % 4]);
    s += tile(1, 11, D.w.bright) + tile(1, 0, D.l.bright);
    const pawn = (x, y, k, f) =>
      G(
        E(0, 2, 11, 3, N.h800, op(0.25)) +
          P("M-11 0Q-11-16-3-22H3Q11-16 11 0z", f) +
          P("M2-22Q11-16 11 0H2z", shade(f)) +
          C(0, -30, 8.5, f),
        `translate(${x} ${y}) scale(${k})`,
      );
    s +=
      pawn(330, 446, 1.3, D.s.fill) + pawn(600, 478, 1.5, D.r.fill) + pawn(790, 440, 1.2, D.w.fill);
    s +=
      G(
        poly(
          [
            [0, 0],
            [38, -14],
            [76, 0],
            [38, 14],
          ],
          N.white,
        ) +
          poly(
            [
              [0, 0],
              [38, 14],
              [38, 54],
              [0, 40],
            ],
            N.paper,
          ) +
          poly(
            [
              [76, 0],
              [38, 14],
              [38, 54],
              [76, 40],
            ],
            N.deep,
          ) +
          [
            [38, 0],
            [24, -3],
            [52, 3],
          ]
            .map((p) => C(p[0], p[1], 3.4, N.h800))
            .join("") +
          [
            [19, 28],
            [19, 40],
            [14, 33],
            [24, 35],
          ]
            .slice(0, 2)
            .map((p) => C(p[0], p[1], 3.4, N.h800))
            .join("") +
          [
            [58, 24],
            [58, 36],
            [64, 30],
          ]
            .map((p) => C(p[0], p[1], 3.4, N.h800))
            .join(""),
        "translate(540 438) rotate(-8) scale(1.4)",
      ) + shadow(596, 506, 70, 6);
    s += G(
      P("M-18-30H18C18-8 10-2 4 0V14H12V20H-12V14H-4V0C-10-2-18-8-18-30z", D.w.bright) +
        P(
          "M-18-26Q-34-26-30-10Q-26 0-12-2M18-26Q34-26 30-10Q26 0 12-2",
          D.w.bright,
          ` stroke="${D.w.bright}" stroke-width="3"`,
        ) +
        R(-14, 20, 28, 8, D.w.fill, 2),
      "translate(112 422) scale(1.1)",
    );
    const sh = [D.s.bright, D.l.bright, D.w.bright, D.r.bright];
    for (let i = 0; i < 34; i++) {
      const c = sh[i % 4];
      const x = r() * 1200;
      const y = r() * 300;
      const k = 8 + r() * 10;
      s +=
        i % 3 === 0
          ? C(x, y, k / 2, c, op(0.9))
          : R(
              -k / 2,
              -k / 2,
              k,
              k * (i % 3 === 1 ? 1 : 0.5),
              c,
              2,
              ` transform="translate(${n(x)} ${n(y)}) rotate(${n(r() * 90)})"`,
            );
    }
    return s;
  },
);

/* ── 96x96 emblems: bright tile, deep glyph, readable at 24px ── */
const emblem = (name, title, d, glyph) =>
  canvas(name, 96, 96, title, () => R(0, 0, 96, 96, d.bright, 22) + glyph(d.deep, d.bright), {
    role: true,
  });
emblem(
  "emblem-listening",
  "Listening",
  D.l,
  (g) =>
    C(26, 48, 8, g) +
    [20, 36, 52].map((r, i) => S(arc(26, 48, r, -52, 52), g, 8 - i * 0.6)).join(""),
);
emblem(
  "emblem-reading",
  "Reading",
  D.r,
  (g, t) =>
    P("M10 28Q30 24 46 32V78Q30 70 10 74z", g) +
    P("M86 28Q66 24 50 32V78Q66 70 86 74z", g) +
    [42, 54, 66]
      .map((y) => S(`M18 ${y}Q28 ${y - 2} 38 ${y + 2}M58 ${y + 2}Q68 ${y - 2} 78 ${y}`, t, 4))
      .join(""),
);
emblem(
  "emblem-speaking",
  "Speaking",
  D.s,
  (g, t) =>
    R(12, 18, 72, 48, g, 22) +
    poly(
      [
        [26, 62],
        [48, 62],
        [26, 82],
      ],
      g,
    ) +
    [32, 48, 64].map((x) => C(x, 42, 5.5, t)).join(""),
);
emblem(
  "emblem-writing",
  "Writing",
  D.w,
  (g, t) =>
    G(
      R(0, -9, 40, 18, g, 3) +
        poly(
          [
            [40, -9],
            [58, 0],
            [40, 9],
          ],
          g,
        ) +
        R(8, -9, 4, 18, t),
      "translate(70 20) rotate(135)",
    ) + S("M16 80H76", g, 8),
);

/* ── 640x400 shared room ── */
const room = (wall, floor = N.deep, accent = N.h700) =>
  R(0, 0, 640, 400, wall) +
  R(0, 300, 640, 100, floor) +
  R(0, 293, 640, 9, accent, 0, op(0.35)) +
  R(0, 350, 640, 2, N.h800, 0, op(0.05));
const blockTile = (x, y, c, kind) =>
  R(x, y, 36, 36, c, 5) +
  R(x, y + 24, 36, 12, shade(c), 5) +
  (kind === 0
    ? C(x + 18, y + 16, 8, N.white)
    : kind === 1
      ? poly(
          [
            [x + 8, y + 24],
            [x + 28, y + 24],
            [x + 18, y + 8],
          ],
          N.white,
        )
      : R(x + 10, y + 8, 16, 16, N.white, 2));

canvas(
  "grade-k-1",
  640,
  400,
  "Kindergarten and first grade: children build with shape blocks on a rainbow rug",
  () => {
    let s = R(0, 0, 640, 400, N.warm);
    [D.l.bright, D.r.bright, D.s.bright, D.w.bright].forEach((c, i) => {
      s += S(arc(320, 310, 250 - i * 36, 180, 360), c, 28).replace("round", "butt");
    });
    s +=
      sun(560, 70, 24, D.w.bright) +
      bunting(0, 16, 640, 28, 26, [D.s.bright, D.w.bright, D.l.bright, D.r.bright], 9);
    s +=
      R(0, 300, 640, 100, N.deep) +
      R(0, 293, 640, 9, D.w.fill, 0, op(0.3)) +
      R(20, 130, 112, 170, D.w.ink, 8);
    [
      [0, D.s.bright],
      [1, D.l.bright],
      [2, D.w.bright],
      [3, D.r.bright],
      [4, D.l.fill],
      [5, D.s.fill],
    ].forEach(([i, c]) => {
      s +=
        R(28 + (i % 2) * 52, 140 + Math.floor(i / 2) * 52, 46, 44, c, 6) +
        R(28 + (i % 2) * 52, 170 + Math.floor(i / 2) * 52, 46, 14, shade(c), 6);
    });
    s += rug(330, 350, 270, 34, [D.s.bright, N.warm, D.l.bright]);
    s +=
      blockTile(334, 296, D.s.bright, 0) +
      blockTile(334, 260, D.r.bright, 1) +
      blockTile(338, 224, D.w.bright, 2) +
      blockTile(300, 296, D.l.bright, 2);
    const a = person({
      x: 210,
      y: 380,
      s: 1.75,
      sk: 1,
      hr: 1,
      hs: "bun",
      top: D.s.fill,
      bot: N.h700,
      kid: 1,
      pose: "floor",
      la: [8, 18],
      ra: [34, -22],
      tilt: 6,
      front: 1,
    });
    const b = person({
      x: 480,
      y: 384,
      s: 1.8,
      sk: 4,
      hr: 0,
      hs: "curly",
      top: D.l.fill,
      kid: 1,
      pose: "floor",
      la: [-30, -18],
      ra: [-8, 20],
      tilt: -6,
      flip: -1,
      front: 1,
    });
    s +=
      a.s +
      b.s +
      blockTile(a.hand.r[0] - 4, a.hand.r[1] - 40, D.w.bright, 1) +
      plant(594, 380, 1.1, D.s.bright, D.l.fill, D.l.deep);
    return s;
  },
);

canvas(
  "grade-2-3",
  640,
  400,
  "Second and third grade: two students share a book at a table beside a word wall",
  () => {
    let s = room(N.sky, N.deep, D.r.fill);
    const cols = [D.l.soft, D.r.soft, D.s.soft, D.w.soft];
    for (let i = 0; i < 12; i++)
      s +=
        R(
          30 + (i % 4) * 56,
          46 + Math.floor(i / 4) * 44,
          48,
          36,
          cols[(i + Math.floor(i / 4)) % 4],
          4,
        ) +
        R(
          38 + (i % 4) * 56,
          58 + Math.floor(i / 4) * 44,
          32,
          5,
          [D.l.fill, D.r.fill, D.s.fill, D.w.fill][(i + Math.floor(i / 4)) % 4],
          2,
        ) +
        R(38 + (i % 4) * 56, 70 + Math.floor(i / 4) * 44, 20, 4, N.h300, 2);
    s += win(
      268,
      40,
      130,
      180,
      R(268, 40, 130, 180, N.sky) +
        sun(360, 92, 14, D.w.bright) +
        hills(170, 10, 3, D.l.bright, op(0.5)) +
        hills(196, 8, 8, D.l.fill, op(0.6)),
      N.paper,
      false,
    );
    s += shelf(
      440,
      60,
      160,
      200,
      3,
      17,
      [D.l.bright, D.r.bright, D.s.bright, D.w.bright, N.paper],
      D.w.ink,
      D.w.deep,
    );
    s +=
      C(560, 228, 22, D.r.bright) +
      P(
        "M548 216Q560 222 552 236Q542 228 548 216zM566 224Q576 228 572 240Q562 236 566 224z",
        D.l.fill,
      ) +
      R(554, 248, 12, 8, D.w.ink);
    s += rug(320, 352, 250, 30, [D.r.fill, D.r.soft, D.r.bright]);
    const A = person({
      x: 218,
      y: 322,
      s: 1.9,
      sk: 2,
      hr: 0,
      hs: "short",
      top: D.s.bright,
      kid: 1,
      pose: "bust",
      la: [-4, 10],
      ra: [10, 12],
      tilt: 5,
    });
    const B = person({
      x: 412,
      y: 322,
      s: 1.9,
      sk: 0,
      hr: 1,
      hs: "long",
      top: D.l.fill,
      kid: 1,
      pose: "bust",
      la: [-10, 12],
      ra: [4, 10],
      tilt: -5,
    });
    s +=
      A.s +
      B.s +
      deskFurn(150, 268, 340, 70, D.w.bright, D.w.ink) +
      openBook(318, 238, 120, 34, D.r.fill, N.surface, D.r.fill) +
      cup(520, 268, D.s.bright, 8);
    return s;
  },
);

canvas(
  "grade-4-5",
  640,
  400,
  "Fourth and fifth grade: three students plan a presentation with a chart, a laptop and a timeline",
  () => {
    let s = room(D.r.soft, N.deep, D.r.fill) + R(40, 70, 320, 4, D.r.fill, 2);
    [
      [60, D.l.bright],
      [140, D.s.bright],
      [220, D.w.bright],
      [300, D.r.bright],
    ].forEach(([x, c], i) => {
      s +=
        C(x, 72, 9, c) +
        R(x - 32, i % 2 ? 84 : 36, 64, 28, N.surface, 5) +
        R(x - 22, (i % 2 ? 84 : 36) + 8, 44, 4, N.h300, 2) +
        R(x - 22, (i % 2 ? 84 : 36) + 17, 30, 4, N.h300, 2);
    });
    s +=
      R(448, 232, 6, 70, D.w.ink) +
      R(536, 232, 6, 70, D.w.ink) +
      lift((f, x2) => R(420, 60, 150, 176, f || N.surface, 6, x2), 5, 0, 0.18);
    [
      [0, 60, D.l.bright],
      [1, 90, D.r.bright],
      [2, 46, D.s.bright],
      [3, 110, D.w.bright],
    ].forEach(([i, h, c]) => {
      s += R(436 + i * 34, 204 - h, 24, h, c, 3);
    });
    s += R(432, 206, 124, 3, N.h800) + bars(436, 80, 100, [0.9, 0.6], N.h300, 6, 14);
    const ppl = [
      [160, 3, 0, "bun", D.s.bright],
      [270, 0, 2, "short", D.l.fill],
      [370, 4, 0, "curly", D.w.bright],
    ];
    ppl.forEach(([x, sk, hr, hs, top], i) => {
      s += person({
        x,
        y: 332,
        s: 1.95,
        sk,
        hr,
        hs,
        top,
        kid: i !== 1,
        pose: "bust",
        la: [-6, 14],
        ra: i === 0 ? [30, -34] : [6, 12],
        tilt: (i - 1) * 6,
        front: 1,
      }).s;
    });
    s +=
      deskFurn(100, 268, 330, 72, D.w.bright, D.w.ink) +
      laptop(250, 268, 90, D.r.soft) +
      cup(380, 268, D.s.bright, 8) +
      R(120, 258, 50, 10, N.white, 2) +
      plant(600, 380, 1.3, D.w.bright, D.l.fill, D.l.deep);
    return s;
  },
);

canvas(
  "grade-6-8",
  640,
  400,
  "Middle school: students analyse a world map and a data chart at a lab bench",
  () => {
    let s = room(N.h800, N.h900, N.h700) + R(0, 0, 640, 400, N.h900, 0, op(0.22));
    s += R(40, 36, 330, 190, N.h700, 8) + R(50, 46, 310, 170, N.h900, 4);
    for (let i = 1; i < 6; i++) s += R(50 + i * 52, 46, 1.5, 170, N.h300, 0, op(0.25));
    for (let i = 1; i < 4; i++) s += R(50, 46 + i * 42, 310, 1.5, N.h300, 0, op(0.25));
    s +=
      P(
        "M80 90Q110 70 150 84Q170 96 160 120Q150 150 120 170Q100 150 96 120Q70 112 80 90z",
        D.l.fill,
      ) +
      P(
        "M190 80Q230 66 270 86Q300 94 290 120Q270 130 252 116Q236 140 214 128Q196 110 190 80z",
        D.l.bright,
      ) +
      P("M232 150Q264 142 278 170Q268 196 244 190Q226 176 232 150z", D.w.bright) +
      P("M300 120Q330 114 342 140Q326 156 306 148z", D.s.bright) +
      S("M120 120Q190 70 250 110", N.white, 3, ` stroke-dasharray="1 9"`) +
      C(120, 120, 6, N.white) +
      C(250, 110, 6, D.s.bright);
    s += win(
      430,
      36,
      170,
      220,
      R(430, 36, 170, 220, D.r.deep) +
        skyline(256, 6, D.r.ink, D.r.fill, 40, 150, D.w.bright, 430, 600) +
        C(560, 80, 16, D.w.bright),
      N.h700,
      false,
    );
    s +=
      R(40, 232, 560, 16, D.w.ink) +
      R(40, 232, 560, 5, D.w.bright) +
      R(56, 248, 520, 56, N.h700) +
      R(56, 248, 520, 56, N.h900, 0, op(0.3)) +
      [90, 300, 520].map((x) => R(x, 252, 40, 48, N.h800, 4)).join("");
    const T = person({
      x: 150,
      y: 372,
      s: 2.1,
      sk: 3,
      hr: 0,
      hs: "short",
      top: D.l.fill,
      bot: N.h700,
      w: 12.5,
      la: [-4, 24],
      ra: [28, -30],
      tilt: -4,
      front: 1,
    });
    const U = person({
      x: 450,
      y: 372,
      s: 2.05,
      sk: 0,
      hr: 1,
      hs: "long",
      top: N.paper,
      bot: N.h700,
      w: 12.5,
      phones: D.s.bright,
      la: [-8, 22],
      ra: [10, 22],
      tilt: 5,
    });
    s +=
      T.s +
      U.s +
      laptop(300, 232, 100, D.r.bright, N.h300) +
      P("M232 232l-6-30h28l-6 30z", D.l.bright) +
      R(226, 196, 28, 6, D.l.soft) +
      P("M232 232l-4-14h24l-4 14z", D.s.bright);
    return s;
  },
);

/* ── subjects ── */
canvas(
  "subject-math",
  640,
  400,
  "Math: a ratio table and a number line on a whiteboard with a student pointing",
  () => {
    let s =
      room(D.r.soft, N.deep, D.r.fill) +
      lift((f, x2) => R(30, 30, 400, 240, f || D.r.deep, 10, x2), 6, 0, 0.2) +
      R(40, 40, 380, 220, N.surface, 5) +
      R(30, 268, 400, 10, D.r.deep, 4);
    for (let r = 0; r < 2; r++)
      for (let c = 0; c < 4; c++)
        s +=
          R(110 + c * 76, 58 + r * 44, 70, 40, r ? D.l.soft : D.s.soft, 4) +
          text(
            145 + c * 76,
            86 + r * 44,
            26,
            r ? D.l.deep : D.s.deep,
            [
              [2, 4, 6, 8],
              [3, 6, 9, 12],
            ][r][c],
            ` text-anchor="middle"`,
          );
    s += C(76, 78, 12, D.s.bright) + C(76, 122, 12, D.l.bright) + R(94, 146, 316, 2, N.deep);
    s += R(60, 205, 340, 4, N.h800, 2);
    for (let i = 0; i < 9; i++)
      s +=
        R(70 + i * 40, 196, 3, 22, N.h800, 1.5) +
        (i % 2 === 0 ? text(71 + i * 40, 240, 22, N.h800, i, ` text-anchor="middle"`) : "");
    [
      [70, 150],
      [150, 230],
    ].forEach(([a, b], i) => {
      s +=
        S(`M${a + 2} 196Q${(a + b) / 2} 160 ${b} 196`, i ? D.s.fill : D.l.fill, 5) +
        poly(
          [
            [b - 7, 190],
            [b + 4, 196],
            [b - 8, 203],
          ],
          i ? D.s.fill : D.l.fill,
        );
    });
    s +=
      text(110, 168, 22, D.l.deep, "+2", ` text-anchor="middle"`) +
      text(190, 168, 22, D.s.deep, "+2", ` text-anchor="middle"`);
    const K = person({
      x: 540,
      y: 372,
      s: 2.1,
      sk: 2,
      hr: 0,
      hs: "bun",
      top: D.w.bright,
      bot: N.h700,
      kid: 0,
      la: [-34, -22],
      ra: [6, 24],
      tilt: -5,
      front: 1,
    });
    s += K.s + R(K.hand.l[0] - 44, K.hand.l[1] - 2, 46, 4, D.w.ink, 2);
    [
      [40, D.s.bright],
      [74, D.l.bright],
      [108, D.w.bright],
    ].forEach(([x, c], i) => {
      s += R(x, 340 - (i % 2) * 30, 28, 28, c, 4);
    });
    return s;
  },
  { role: true },
);

canvas(
  "subject-science",
  640,
  400,
  "Science: the water cycle above a plant growing in soil, observed by a student with a magnifier",
  () => {
    const ah = (x, y, a, c) =>
      G(
        poly(
          [
            [-9, -7],
            [9, 0],
            [-9, 7],
          ],
          c,
        ),
        `translate(${x} ${y}) rotate(${a})`,
      );
    let s = room(D.l.soft, N.deep, D.l.fill) + sun(66, 62, 24, D.w.bright);
    s +=
      E(250, 76, 80, 22, N.white) +
      C(210, 66, 28, N.white) +
      C(262, 52, 34, N.white) +
      C(304, 70, 22, N.white);
    for (let i = 0; i < 6; i++)
      s += S(`M${204 + i * 24} ${108 + (i % 2) * 8}l-8 22`, D.r.bright, 5);
    s +=
      S("M110 190C110 150 130 120 170 100", D.s.bright, 6) +
      ah(172, 99, -25, D.s.bright) +
      S("M390 100C420 130 420 170 400 196", D.r.fill, 6) +
      ah(400, 198, 100, D.r.fill) +
      S("M120 240C128 230 112 220 120 210", D.s.bright, 5, op(0.7)) +
      S("M150 240C158 230 142 220 150 210", D.s.bright, 5, op(0.7));
    s +=
      R(60, 250, 360, 110, D.w.ink, 10) +
      R(60, 250, 360, 24, D.w.fill, 10) +
      R(60, 300, 360, 60, D.w.deep, 0) +
      R(60, 332, 360, 28, D.r.bright, 10, op(0.8));
    s +=
      P("M240 252V160", "none") +
      S("M240 252V176", D.l.fill, 7) +
      P("M240 196C200 196 188 168 190 150C226 150 240 172 240 196z", D.l.bright) +
      P("M240 176C280 176 294 148 292 130C256 130 240 152 240 176z", D.l.fill) +
      C(240, 168, 6, D.s.bright);
    s += S(
      "M240 252C236 280 220 296 206 316M240 252C240 284 246 300 262 322M240 262C260 276 290 284 300 298",
      N.warm,
      4,
    );
    s += [
      [330, 290],
      [160, 304],
      [358, 316],
    ]
      .map((p) => E(p[0], p[1], 9, 6, D.w.bright))
      .join("");
    const K = person({
      x: 540,
      y: 372,
      s: 2,
      sk: 4,
      hr: 0,
      hs: "curly",
      top: N.white,
      bot: N.h700,
      kid: 0,
      la: [-24, -28],
      ra: [6, 24],
      tilt: -5,
      front: 1,
    });
    s +=
      K.s +
      C(K.hand.l[0] - 8, K.hand.l[1] - 8, 18, D.r.soft, op(0.8)) +
      S(
        `M${n(K.hand.l[0] + 4)} ${n(K.hand.l[1] + 4)}L${n(K.hand.l[0] + 18)} ${n(K.hand.l[1] + 22)}`,
        D.w.ink,
        6,
      ) +
      S(
        `M${n(K.hand.l[0] - 8)} ${n(K.hand.l[1] - 8)}m-18 0a18 18 0 1 0 36 0a18 18 0 1 0-36 0`,
        D.w.ink,
        5,
      );
    return s;
  },
  { role: true },
);

canvas(
  "subject-ela",
  640,
  400,
  "English language arts: a quotation card, a stack of books and a student reading",
  () => {
    let s = room(D.s.soft, N.deep, D.s.fill);
    s += lift((f, x2) => R(50, 40, 380, 230, f || N.surface, 8, x2), 7, 0, 0.18);
    const qm = (x, y) =>
      C(x, y, 17, D.s.bright) +
      P(
        `M${x - 17} ${y}Q${x - 17} ${y + 32} ${x - 40} ${y + 42}L${x - 34} ${y + 28}Q${x - 24} ${y + 22} ${x - 22} ${y + 8}z`,
        D.s.bright,
      );
    s +=
      qm(112, 98) +
      qm(176, 98) +
      bars(80, 164, 320, [1, 0.92, 0.78], N.h300, 10, 24) +
      R(80, 238, 120, 6, D.s.fill, 3) +
      poly(
        [
          [404, 40],
          [430, 40],
          [430, 66],
        ],
        D.s.soft,
      ) +
      P("M404 40L430 66H404z", N.deep);
    s += stack(40, 372, [
      [190, 26, D.r.fill],
      [170, 24, D.w.bright],
      [180, 24, D.l.fill],
      [140, 22, D.s.fill],
    ]);
    s +=
      openBook(330, 332, 150, 44, D.r.deep, N.surface, D.r.fill) +
      pencil(260, 352, 80, -10, D.w.bright, 12);
    const K = person({
      x: 540,
      y: 372,
      s: 2,
      sk: 1,
      hr: 1,
      hs: "long",
      top: D.r.bright,
      bot: N.h700,
      kid: 0,
      la: [-12, -6],
      ra: [10, -4],
      tilt: 6,
      front: 1,
    });
    s +=
      K.s +
      R(K.hand.l[0] - 2, K.hand.l[1] - 24, 40, 30, D.l.fill, 3) +
      R(K.hand.l[0] + 2, K.hand.l[1] - 20, 32, 24, N.surface, 2) +
      handDot(K.hand.l, 1, 6) +
      handDot(K.hand.r, 1, 6);
    return s;
  },
  { role: true },
);

canvas(
  "subject-social",
  640,
  400,
  "Social studies: a civic building, a flag and a map with a route that two students explore",
  () => {
    let s =
      R(0, 0, 640, 400, N.sky) +
      hills(240, 16, 4, D.l.bright, op(0.25)) +
      R(0, 300, 640, 100, N.deep);
    s += G(
      R(-46, -196, 92, 80, N.paper) +
        R(0, -196, 46, 80, N.deep) +
        P("M-52-196A52 52 0 0 1 52-196z", D.w.bright) +
        P("M0-248A52 52 0 0 1 52-196H0z", D.w.fill, op(0.5)) +
        R(-3, -292, 6, 48, N.h800) +
        P("M3-292L40-281L3-268z", D.s.bright) +
        R(-150, -12, 300, 12, N.paper) +
        R(-130, -26, 260, 14, N.deep) +
        R(-120, -118, 240, 92, D.r.fill) +
        R(0, -118, 120, 92, D.r.deep, 0, op(0.25)) +
        poly(
          [
            [-132, -118],
            [0, -170],
            [132, -118],
          ],
          N.paper,
        ) +
        poly(
          [
            [0, -170],
            [132, -118],
            [0, -118],
          ],
          N.deep,
        ) +
        [0, 1, 2, 3, 4, 5]
          .map(
            (i) => R(-108 + i * 38, -118, 14, 92, N.white) + R(-100 + i * 38, -118, 6, 92, N.deep),
          )
          .join(""),
      "translate(400 310) scale(0.9)",
    );
    s += R(612, 250, 8, 50, D.w.ink) + C(616, 232, 32, D.l.fill) + C(630, 246, 24, D.l.bright);
    s +=
      lift((f, x2) => R(60, 200, 250, 160, f || D.w.ink, 8, x2), 6, 0, 0.2) +
      R(70, 210, 230, 140, D.r.bright, 4, op(0.6)) +
      P("M82 226Q130 214 170 238Q200 262 176 292Q130 306 96 286Q74 260 82 226z", N.paper) +
      P("M200 226Q250 220 288 244Q290 280 258 312Q228 320 214 296Q232 266 200 226z", D.w.soft) +
      S(
        "M110 262C140 240 170 280 206 252S250 276 268 262",
        D.s.fill,
        4,
        ` stroke-dasharray="1 9"`,
      ) +
      C(110, 262, 7, D.l.fill) +
      C(268, 262, 7, D.s.fill) +
      C(268, 262, 3, N.white) +
      G(
        poly(
          [
            [0, -17],
            [4, -4],
            [17, 0],
            [4, 4],
            [0, 17],
            [-4, 4],
            [-17, 0],
            [-4, -4],
          ],
          N.white,
        ),
        "translate(266 226)",
      );
    const A = person({
      x: 440,
      y: 380,
      s: 1.95,
      sk: 2,
      hr: 0,
      hs: "short",
      top: D.w.bright,
      bot: N.h700,
      la: [-28, -10],
      ra: [6, 24],
      tilt: -5,
      front: 1,
    });
    const B = person({
      x: 540,
      y: 384,
      s: 1.8,
      sk: 0,
      hr: 1,
      hs: "bun",
      top: D.l.bright,
      kid: 1,
      bk: D.s.fill,
      flip: -1,
      la: [-6, 24],
      ra: [28, -20],
      tilt: 4,
      front: 1,
    });
    s += A.s + B.s;
    return s;
  },
  { role: true },
);

/* ── audiences ── */
canvas(
  "aud-student",
  640,
  400,
  "Students: a learner with headphones works on a laptop beside the four language squares",
  () => {
    let s = room(N.sky, N.deep, D.l.fill);
    [
      [N.h800, 0, 0],
      [D.l.bright, 80, 0],
      [D.s.bright, 0, 80],
      [D.w.bright, 80, 80],
    ].forEach(([c, dx, dy]) => {
      s += R(40 + dx, 40 + dy, 72, 72, c, 14);
    });
    s += win(
      420,
      40,
      170,
      210,
      R(420, 40, 170, 210, N.sky) +
        sun(540, 90, 14, D.w.bright) +
        hills(190, 12, 9, D.l.bright, op(0.5)) +
        R(420, 200, 170, 60, D.r.bright, op(0.5)),
      N.paper,
      true,
    );
    const S1 = person({
      x: 260,
      y: 330,
      s: 2.1,
      sk: 3,
      hr: 0,
      hs: "curly",
      top: D.s.bright,
      kid: 1,
      pose: "bust",
      phones: D.l.fill,
      la: [-4, 16],
      ra: [14, 18],
      tilt: 5,
      front: 1,
    });
    s +=
      S1.s + deskFurn(160, 270, 320, 70, D.w.bright, D.w.ink) + laptop(300, 270, 110, D.l.bright);
    s +=
      R(284, 224, 94, 4, N.h800, 0, op(0)) +
      [0, 1, 2, 3]
        .map((i) =>
          R(
            324 + i * 20,
            262 - 14 - i * 7,
            12,
            14 + i * 7,
            [D.l.fill, D.r.fill, D.s.fill, D.w.fill][i],
            2,
          ),
        )
        .join("") +
      pencil(180, 266, 40, -8, D.w.bright, 10) +
      plant(560, 380, 1.4, D.s.bright, D.l.fill, D.l.deep);
    return s;
  },
  { role: true },
);

canvas(
  "aud-family",
  640,
  400,
  "Families: a parent and child share a book on the sofa under two speech bubbles",
  () => {
    let s = room(N.warm, N.deep, D.s.fill);
    s +=
      P("M30 300V150A50 50 0 0 1 130 150V300z", D.s.bright, op(0.08)) +
      R(540, 60, 80, 100, D.w.ink, 4) +
      R(548, 68, 64, 84, N.surface) +
      C(580, 98, 12, D.w.bright) +
      P("M548 152V132Q566 116 582 128T612 124V152z", D.l.fill);
    s +=
      S("M320 0V70", N.h800, 3) +
      C(320, 120, 100, D.w.bright, op(0.14)) +
      P("M290 100L304 66H336L350 100z", D.w.bright) +
      P("M320 66H336L350 100H320z", D.w.fill, op(0.55));
    const P1 = person({
      x: 250,
      y: 326,
      s: 2,
      sk: 2,
      hs: "scarf",
      top: D.l.fill,
      pose: "bust",
      la: [-6, 12],
      ra: [10, 12],
      tilt: 5,
    });
    const K1 = person({
      x: 372,
      y: 326,
      s: 1.75,
      sk: 1,
      hr: 1,
      hs: "bun",
      top: D.w.bright,
      kid: 1,
      pose: "bust",
      la: [-6, 8],
      ra: [6, 8],
      tilt: -5,
    });
    s +=
      R(110, 180, 420, 140, D.s.fill, 36) +
      R(110, 180, 420, 140, D.s.deep, 36, op(0.2)) +
      P1.s +
      K1.s +
      R(110, 270, 420, 64, D.s.bright, 22) +
      R(90, 240, 60, 100, D.s.fill, 24) +
      R(490, 240, 60, 100, D.s.deep, 24) +
      R(130, 334, 10, 20, D.w.ink) +
      R(500, 334, 10, 20, D.w.ink);
    s +=
      openBook(312, 262, 120, 40, D.r.fill, N.surface, D.r.fill) +
      handDot(K1.hand.l, 1, 6) +
      handDot(P1.hand.r, 2, 6);
    s +=
      bubble(110, 50, 150, 74, D.s.bright, 226, 150, 1) +
      bars(130, 70, 100, [1, 0.7], N.white, 8, 18) +
      bubble(350, 56, 160, 74, D.l.bright, 376, 186, 0) +
      bars(370, 76, 108, [0.8, 1], N.white, 8, 18) +
      S("M468 112q10-8 20 0", N.white, 4);
    return s + plant(600, 384, 1.2, D.w.bright, D.l.fill, D.l.deep);
  },
  { role: true },
);

canvas(
  "aud-educator",
  640,
  400,
  "Teachers: an educator reviews four domain progress bars on a board beside a laptop",
  () => {
    let s = room(N.sky, N.deep, N.h700) + R(0, 0, 400, 293, N.h800);
    s +=
      lift((f, x2) => R(40, 44, 320, 200, f || N.h700, 10, x2), 6, 0, 0.3) +
      R(52, 56, 296, 176, N.paper, 4);
    DOMS.forEach((d, i) => {
      s +=
        R(70, 78 + i * 38, 14, 14, d.bright, 4) +
        R(96, 80 + i * 38, 240, 10, N.deep, 5) +
        R(96, 80 + i * 38, [190, 140, 220, 100][i], 10, d.fill, 5);
    });
    s += shelf(
      440,
      50,
      140,
      200,
      3,
      9,
      [D.l.bright, D.r.bright, D.s.bright, D.w.bright, N.paper],
      D.w.ink,
      D.w.deep,
    );
    const T = person({
      x: 420,
      y: 380,
      s: 2.1,
      sk: 3,
      hr: 1,
      hs: "short",
      top: D.s.bright,
      bot: N.h700,
      la: [-34, -14],
      ra: [6, 24],
      tilt: -5,
      front: 1,
    });
    s +=
      T.s +
      R(T.hand.l[0] - 40, T.hand.l[1] - 2, 44, 4, N.white, 2) +
      deskFurn(500, 296, 130, 70, D.w.bright, D.w.ink) +
      laptop(520, 296, 84, D.l.bright) +
      cup(612, 296, D.s.bright, 7);
    return s;
  },
  { role: true },
);

canvas(
  "aud-esol-educator",
  640,
  400,
  "ESOL teachers: an educator works with three students at a small-group table with picture cards",
  () => {
    let s = room(N.paper, N.deep, D.l.fill);
    const lv = [D.l.soft, D.r.bright, D.l.bright, D.w.bright, D.s.bright];
    lv.forEach((c, i) => {
      const h = 30 + i * 22;
      s +=
        R(30 + i * 30, 150 - h, 24, h, c, 4) + R(30 + i * 30, 150 - h, 24, 5, N.white, 2, op(0.5));
    });
    [
      [250, D.w.bright],
      [330, D.l.bright],
      [410, D.s.bright],
    ].forEach(([x, c], i) => {
      s +=
        R(x - 32, 40, 64, 74, N.surface, 5) +
        C(x, 72, i === 0 ? 14 : 12, c) +
        (i === 0
          ? [0, 1, 2, 3, 4, 5, 6, 7]
              .map((k) =>
                R(
                  x - 1.5,
                  72,
                  3,
                  8,
                  c,
                  1.5,
                  ` transform="rotate(${k * 45} ${x} 72) translate(0 -21)"`,
                ),
              )
              .join("")
          : i === 1
            ? poly(
                [
                  [x - 16, 60],
                  [x, 46],
                  [x + 16, 60],
                ],
                D.s.fill,
              ) + R(x - 12, 60, 24, 18, D.w.bright)
            : "") +
        R(x - 20, 98, 40, 4, N.h300, 2);
    });
    const t = person({
      x: 320,
      y: 322,
      s: 2,
      sk: 1,
      hr: 0,
      hs: "long",
      top: D.s.bright,
      pose: "bust",
      la: [-12, 6],
      ra: [18, -10],
      tilt: 3,
    });
    const stu = [
      [130, 4, 0, "curly", D.r.bright, -5],
      [220, 2, 1, "bun", D.w.bright, -3],
      [520, 3, 0, "short", D.l.fill, 6],
    ]
      .map(
        ([x, sk, hr, hs, top, tl]) =>
          person({
            x,
            y: 326,
            s: 1.85,
            sk,
            hr,
            hs,
            top,
            kid: 1,
            pose: "bust",
            la: [-6, 12],
            ra: [6, 12],
            tilt: tl,
          }).s,
      )
      .join("");
    s +=
      t.s +
      stu +
      bubble(476, 96, 108, 62, N.white, 516, 184, 0) +
      C(506, 127, 9, D.w.bright) +
      R(524, 121, 36, 6, D.s.fill, 3) +
      R(524, 133, 24, 5, N.h300, 2.5);
    s +=
      E(320, 322, 300, 32, D.w.ink) +
      E(320, 316, 300, 32, D.w.bright) +
      E(320, 318, 270, 26, D.w.bright, op(0.5)) +
      R(60, 330, 10, 56, D.w.ink) +
      R(570, 330, 10, 56, D.w.ink);
    [
      [250, D.s.soft],
      [296, D.l.soft],
      [342, D.r.soft],
      [388, D.w.soft],
    ].forEach(([x, c]) => {
      s +=
        poly(
          [
            [x, 312],
            [x + 38, 312],
            [x + 42, 326],
            [x - 4, 326],
          ],
          c,
        ) + C(x + 19, 319, 3.4, N.h800);
    });
    return s;
  },
  { role: true },
);

/* @@SCENES */

/* ── write + self-check ── */
mkdirSync(OUT, { recursive: true });
let bad = 0;
for (const [name, svg] of files) {
  const bytes = Buffer.byteLength(svg);
  const stray = [...new Set(svg.match(/#[0-9a-f]{3,8}\b/gi) ?? [])].filter(
    (c) => !ALLOWED.has(c.toLowerCase()) && c !== "#000",
  );
  if (bytes > MAX_BYTES || stray.length) {
    bad++;
    console.error(
      `FAIL ${name}: ${bytes} bytes${stray.length ? `, off-palette ${stray.join(",")}` : ""}`,
    );
  }
  writeFileSync(join(OUT, `${name}.svg`), svg);
}
console.log(`atlas-scenes: wrote ${files.size} SVG to ${OUT}${bad ? ` (${bad} failing)` : ""}`);
if (bad) process.exit(1);
