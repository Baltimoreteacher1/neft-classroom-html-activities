#!/usr/bin/env node
// ART-B of the Language Atlas art manifest. Original SVG, generated deterministically from the palette tokens in
// engine/design/atlas.css. No third-party assets, no external references, no randomness other than a seeded PRNG.
//
//   node tools/art/atlas-icons.mjs            write access-practice-lab/pictures/atlas/*.svg
//   node tools/art/atlas-icons.mjs --check    also fail on > 24 KB, forbidden hues (255-335), non-hex colours
//
// Owns: tool-*, divider-*, pattern-*, state-*, math-*, viz-*. (ART-A owns scenes, emblems, grade/subject/audience.)

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = join(ROOT, "access-practice-lab", "pictures", "atlas");
const MAX_BYTES = 24 * 1024;

// ── palette (hex copies of the tokens in engine/design/atlas.css) ──
const C = {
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
  surface: "#fffdf8",
  white: "#ffffff",
  lf: "#0d7a80",
  li: "#0a5f66",
  ls: "#d8f0ef",
  lb: "#1fa6a2",
  ld: "#073f46",
  rf: "#2b5f9e",
  ri: "#1f4a7d",
  rs: "#e1ecf8",
  rb: "#4c8fd6",
  rd: "#14305a",
  sf: "#c0452a",
  si: "#a63a1d",
  ss: "#fce4db",
  sb: "#f2765a",
  sd: "#6e2412",
  wf: "#a5670a",
  wi: "#7a5200",
  ws: "#fdf1d3",
  wb: "#f2c15b",
  wd: "#4a3200",
  grid: "#d9d2bf",
  forecast: "#b8791a",
};
const FONT = "Inter, system-ui, sans-serif";

// ── helpers ──
const n1 = (v) => String(Math.round(v * 10) / 10);
const attrs = (o) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => ` ${k}="${typeof v === "number" ? n1(v) : v}"`)
    .join("");
const tag = (name, o = {}, inner) =>
  inner === undefined ? `<${name}${attrs(o)}/>` : `<${name}${attrs(o)}>${inner}</${name}>`;
const g = (o, ...kids) => tag("g", o, kids.join(""));
const rect = (x, y, width, height, fill, o = {}) =>
  tag("rect", { x, y, width, height, fill, ...o });
const circle = (cx, cy, r, fill, o = {}) => tag("circle", { cx, cy, r, fill, ...o });
const ellipse = (cx, cy, rx, ry, fill, o = {}) => tag("ellipse", { cx, cy, rx, ry, fill, ...o });
const path = (d, fill, o = {}) => tag("path", { d, fill, ...o });
const pts = (list) => list.map((p) => `${n1(p[0])},${n1(p[1])}`).join(" ");
const poly = (list, fill, o = {}) => tag("polygon", { points: pts(list), fill, ...o });
const stroke = (d, color, w = 2, o = {}) =>
  tag("path", {
    d,
    fill: "none",
    stroke: color,
    "stroke-width": w,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    ...o,
  });
const line = (x1, y1, x2, y2, color, w = 2, o = {}) =>
  tag("line", { x1, y1, x2, y2, stroke: color, "stroke-width": w, ...o });
const text = (x, y, s, { size = 13, fill = C.h800, weight = 500, anchor, ...o } = {}) =>
  tag(
    "text",
    { x, y, "font-size": size, "font-weight": weight, fill, "text-anchor": anchor, ...o },
    s,
  );
const D = (strings, ...vals) =>
  strings.reduce((a, s, i) => a + s + (i < vals.length ? n1(vals[i]) : ""), "");

const hexRgb = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, t) => {
  const A = hexRgb(a);
  const B = hexRgb(b);
  return `#${A.map((v, i) =>
    Math.round(v + (B[i] - v) * t)
      .toString(16)
      .padStart(2, "0"),
  ).join("")}`;
};
const shade = (c, t = 0.22) => mixHex(c, C.h800, t);
const lighten = (c, t) => mixHex(c, C.white, t);

/** Paper-cut slab: a one-step tone copy offset downward, then the face. */
const sheet = (x, y, w, h, fill, { rx = 8, dy = 4, sh } = {}) =>
  rect(x, y + dy, w, h, sh ?? shade(fill, 0.16), { rx }) + rect(x, y, w, h, fill, { rx });
const bar = (x, y, w, fill, h = 5) => rect(x, y, w, h, fill, { rx: h / 2 });
const rot = (deg, cx, cy) => `rotate(${n1(deg)} ${n1(cx)} ${n1(cy)})`;
const star = (cx, cy, R, fill) =>
  poly(
    Array.from({ length: 10 }, (_, i) => {
      const a = (-90 + i * 36) * (Math.PI / 180);
      const r = i % 2 ? R * 0.45 : R;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    }),
    fill,
  );
const check = (cx, cy, s, color, w = 3) =>
  stroke(D`M${cx - s} ${cy} L${cx - s * 0.3} ${cy + s * 0.7} L${cx + s} ${cy - s * 0.7}`, color, w);

/** Tiny domain motifs (listening arcs, reading page, speaking bubble, writing pencil) for tiles and thumbs. */
function motif(kind, cx, cy, color, s = 1) {
  const k = (v) => v * s;
  if (kind === "listen")
    return g(
      {},
      circle(cx - k(5), cy, k(2), color),
      stroke(D`M${cx - k(1)} ${cy - k(4)} a${k(5)} ${k(5)} 0 0 1 0 ${k(8)}`, color, 2 * s),
      stroke(D`M${cx + k(3)} ${cy - k(7)} a${k(9)} ${k(9)} 0 0 1 0 ${k(14)}`, color, 2 * s),
    );
  if (kind === "read")
    return path(
      D`M${cx - k(9)} ${cy - k(6)} q${k(4.5)} ${-k(2)} ${k(9)} ${k(1.5)} q${k(4.5)} ${-k(3.5)} ${k(9)} ${-k(1.5)} v${k(11)} q${-k(4.5)} ${-k(2)} ${-k(9)} ${k(1.5)} q${-k(4.5)} ${-k(3.5)} ${-k(9)} ${-k(1.5)} z`,
      color,
    );
  if (kind === "speak")
    return g(
      {},
      rect(cx - k(9), cy - k(7), k(18), k(12), color, { rx: k(4) }),
      poly(
        [
          [cx - k(4), cy + k(4)],
          [cx - k(7), cy + k(9)],
          [cx + k(1), cy + k(4)],
        ],
        color,
      ),
    );
  return g(
    { transform: rot(-40, cx, cy) },
    rect(cx - k(9), cy - k(2.5), k(14), k(5), color, { rx: k(1) }),
    poly(
      [
        [cx + k(5), cy - k(2.5)],
        [cx + k(10), cy],
        [cx + k(5), cy + k(2.5)],
      ],
      color,
    ),
  );
}

function svgDoc({ w, h, title, desc, defs = "", body, par, cls }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"${par ? ` preserveAspectRatio="${par}"` : ""} role="img" font-family="${FONT}"${cls ? ` class="${cls}"` : ""}><title>${title}</title>${desc ? `<desc>${desc}</desc>` : ""}${defs ? `<defs>${defs}</defs>` : ""}${body}</svg>\n`;
}

// ═══ 1. Tool vignettes, 320x200 ═══
const VIGNETTE_WAVES = [
  "M0 200V160C50 146 100 148 160 158S270 170 320 150V200z",
  "M0 200V152C70 168 130 170 190 156S280 138 320 150V200z",
  "M0 200V164C60 150 120 146 180 156S260 172 320 158V200z",
];
const VIGNETTE_DISCS = [
  [262, 44, 88],
  [58, 50, 82],
  [256, 150, 88],
];
function ground(tint, disc, wave, v = 0) {
  const [cx, cy, r] = VIGNETTE_DISCS[v % 3];
  return rect(0, 0, 320, 200, tint) + circle(cx, cy, r, disc) + path(VIGNETTE_WAVES[v % 3], wave);
}
const vignette = (title, body) => svgDoc({ w: 320, h: 200, title, body });

function toolGame() {
  const cols = [C.lb, C.rb, C.sb, C.wb];
  const kinds = ["listen", "read", "speak", "write"];
  const pos = [
    [62, 48],
    [114, 48],
    [166, 48],
    [218, 48],
    [218, 100],
    [166, 100],
    [114, 100],
    [62, 100],
  ];
  const tiles = pos.map(([x, y], i) => {
    const goal = i === 7;
    const fill = goal ? C.h800 : cols[i % 4];
    return (
      rect(x, y + 3, 44, 40, shade(fill, goal ? 0.5 : 0.28), { rx: 7 }) +
      rect(x, y, 44, 40, fill, { rx: 7 }) +
      (goal ? star(x + 22, y + 20, 13, C.wb) : motif(kinds[i % 4], x + 22, y + 20, C.h800, 0.9))
    );
  });
  const pawn = (cx, by, fill) =>
    g(
      {},
      ellipse(cx, by, 11, 4, C.h800, { opacity: 0.3 }),
      path(
        D`M${cx - 8} ${by - 1} Q${cx - 6} ${by - 15} ${cx} ${by - 18} Q${cx + 6} ${by - 15} ${cx + 8} ${by - 1} Z`,
        fill,
      ),
      path(
        D`M${cx} ${by - 18} Q${cx + 6} ${by - 15} ${cx + 8} ${by - 1} H${cx} Z`,
        shade(fill, fill === C.white ? 0.22 : 0.4),
      ),
      circle(cx, by - 23, 6.5, fill),
      path(
        D`M${cx} ${by - 29.5} a6.5 6.5 0 0 1 0 13 Z`,
        shade(fill, fill === C.white ? 0.22 : 0.4),
      ),
    );
  const pip = (x, y) => circle(x, y, 2.6, C.h800);
  const die = g(
    { transform: rot(-12, 279, 155) },
    sheet(264, 140, 30, 30, C.white, { rx: 6, dy: 3, sh: C.h300 }),
    pip(271, 147),
    pip(287, 147),
    pip(279, 155),
    pip(271, 163),
    pip(287, 163),
  );
  return vignette(
    "Game board with a winding path of domain tiles, two pawns and a die",
    ground(C.rs, lighten(C.rb, 0.55), C.deep, 0) +
      sheet(40, 30, 240, 128, C.surface, { rx: 14, dy: 5, sh: C.h300 }) +
      rect(48, 38, 224, 112, C.paper, { rx: 10 }) +
      tiles.join("") +
      pawn(136, 78, C.white) +
      pawn(188, 130, C.h800) +
      die,
  );
}

function toolActivity() {
  const grip = (x, y) =>
    [0, 7, 14].map((o) => circle(x, y + o, 1.7, C.white, { opacity: 0.8 })).join("");
  const b1 =
    sheet(76, 22, 168, 40, C.wb, { rx: 9 }) +
    grip(88, 35) +
    circle(110, 42, 11, C.white) +
    motif("write", 110, 42, C.wf, 0.8) +
    bar(130, 35, 80, C.h800, 6) +
    bar(130, 47, 52, C.wd, 5);
  const radio = (y, on) =>
    circle(88, y, 6, C.white) +
    (on ? circle(88, y, 3.2, C.lf) : "") +
    bar(102, y - 2.5, on ? 104 : 80, C.white, 5);
  const b2 =
    sheet(54, 68, 190, 58, C.lb, { rx: 9 }) +
    grip(66, 90) +
    radio(84, false) +
    radio(97, true) +
    radio(110, false);
  const b3 =
    sheet(86, 132, 160, 40, C.rb, { rx: 9 }) +
    grip(98, 145) +
    circle(120, 152, 11, C.white) +
    check(120, 152, 5, C.rf, 3) +
    bar(140, 145, 84, C.white, 6) +
    bar(140, 157, 56, C.rd, 5);
  const ghost = g(
    { transform: rot(9, 278, 112) },
    sheet(252, 96, 56, 32, C.sb, { rx: 8, dy: 4 }),
    bar(262, 107, 30, C.white, 5),
    bar(262, 117, 20, C.sd, 4),
  );
  return vignette(
    "Stacked activity blocks: a warm-up, a practice item and a check, with a fourth block being dropped in",
    ground(C.warm, lighten(C.wb, 0.55), C.deep, 1) + b1 + b2 + b3 + ghost,
  );
}

function toolFrames() {
  const rows = [
    ["I think", C.lf, 76, true],
    ["because", C.sf, 78, false],
    ["For example,", C.wf, 108, false],
  ];
  const body = rows
    .map(([word, fill, cw, filled], i) => {
      const y = 28 + i * 50;
      const sx = 38 + cw + 8;
      return (
        sheet(24, y, 272, 40, C.surface, { rx: 10, dy: 3, sh: C.deep }) +
        rect(34, y + 7, cw, 26, fill, { rx: 7 }) +
        text(34 + cw / 2, y + 25, word, {
          size: 13,
          fill: C.white,
          weight: 700,
          anchor: "middle",
        }) +
        rect(sx, y + 29, 284 - sx, 3, i === 0 ? C.lb : C.h300, { rx: 1.5 }) +
        (filled ? bar(sx + 6, y + 14, 58, C.h800, 7) + bar(sx + 70, y + 14, 38, C.h800, 7) : "") +
        (filled ? "" : rect(sx + 6, y + 11, 2.5, 16, C.h300, { rx: 1 }))
      );
    })
    .join("");
  return vignette(
    "Three sentence-frame strips: a starter chip followed by a blank slot to complete",
    ground(C.blush, lighten(C.sb, 0.62), C.deep, 2) + body,
  );
}

function toolScaffold() {
  const px = 86;
  const page =
    rect(px, 22, 148, 168, C.h300, { rx: 6 }) + // paper shadow
    path(
      D`M${px} 18 H${px + 120} L${px + 148} 46 V182 a6 6 0 0 1 -6 6 H${px + 6} a6 6 0 0 1 -6 -6 Z`,
      C.surface,
    ) +
    path(D`M${px + 120} 18 V40 a6 6 0 0 0 6 6 H${px + 148} Z`, C.deep);
  const chunk = (y, ws, color) =>
    rect(px + 8, y - 4, 3.5, ws.length * 11 + 1, color, { rx: 1.75 }) +
    ws.map((w, i) => bar(px + 20, y + i * 11, w, C.h700, 5)).join("");
  const badge = (y, n, fill, ink) =>
    circle(px, y, 9, fill) +
    text(px, y + 4, n, { size: 11, weight: 700, fill: ink, anchor: "middle" });
  const ruler = rect(px - 14, 96, 176, 34, C.lb, { rx: 6, opacity: 0.22 });
  return vignette(
    "A chunked text page with numbered chunks, a highlighted key phrase, a reading ruler and a bilingual tab",
    ground(C.sky, lighten(C.lb, 0.62), C.deep, 0) +
      page +
      bar(px + 20, 34, 62, C.h800, 8) +
      chunk(54, [112, 104, 66], C.lb) +
      chunk(100, [116, 98, 84], C.rb) +
      chunk(146, [108, 92, 60], C.sb) +
      ruler +
      rect(px + 58, 97, 46, 9, C.wb, { rx: 3, opacity: 0.85 }) +
      badge(54, "1", C.lb, C.h800) +
      badge(104, "2", C.rb, C.white) +
      badge(150, "3", C.sb, C.h800) +
      sheet(236, 146, 56, 26, C.sf, { rx: 6, dy: 3 }) +
      text(264, 163, "EN·ES", { size: 11, weight: 700, fill: C.white, anchor: "middle" }),
  );
}

function toolScores() {
  const fills = [lighten(C.h300, 0.5), C.h300, C.wb, C.h700, C.h800];
  const inks = [C.h800, C.h800, C.h800, C.white, C.white];
  const base = 172;
  const steps = fills
    .map((f, i) => {
      const hgt = 30 + i * 22;
      const x = 52 + i * 46;
      return (
        rect(x, base - hgt + 4, 40, hgt, shade(f, 0.2), { rx: 5 }) +
        rect(x, base - hgt, 40, hgt, f, { rx: 5 }) +
        text(x + 20, base - hgt + 22, String(i + 1), {
          size: 16,
          weight: 800,
          fill: inks[i],
          anchor: "middle",
        })
      );
    })
    .join("");
  const fx = 52 + 2 * 46 + 20;
  const top = base - (30 + 2 * 22);
  const flag =
    rect(fx - 1.5, top - 44, 3, 44, C.h800) +
    poly(
      [
        [fx + 1.5, top - 44],
        [fx + 30, top - 36],
        [fx + 1.5, top - 28],
      ],
      C.sb,
    ) +
    poly(
      [
        [fx + 1.5, top - 36],
        [fx + 30, top - 36],
        [fx + 1.5, top - 28],
      ],
      shade(C.sb, 0.22),
    ) +
    circle(fx, top - 45, 4, C.h800);
  const nx = 52 + 3 * 46 + 20;
  const ny = base - (30 + 3 * 22) - 16;
  const hop = stroke(
    D`M${fx + 14} ${top - 26} C${fx + 30} ${top - 56} ${nx - 6} ${ny - 30} ${nx} ${ny - 4}`,
    C.h800,
    2.5,
    {
      "stroke-dasharray": "2 6",
    },
  );
  const head = arrowHead(nx, ny + 2, 0.15, 1, C.h800, 11, 6);
  return vignette(
    "A five-step score ladder with the current step flagged",
    ground(C.deep, lighten(C.wb, 0.5), C.warm, 2) + steps + flag + hop + head,
  );
}

function toolCards() {
  const cx = 160;
  const cy = 100;
  const back =
    g(
      { transform: rot(-8, cx, cy) },
      sheet(64, 26, 192, 148, C.rs, { rx: 10, dy: 4, sh: C.h300 }),
    ) +
    g({ transform: rot(5, cx, cy) }, sheet(64, 26, 192, 148, C.ws, { rx: 10, dy: 4, sh: C.warm }));
  const quad = (x, y, fill) => rect(x, y, 93, 71, fill, { rx: 6 });
  const front =
    sheet(64, 26, 192, 148, C.surface, { rx: 10, dy: 4, sh: C.h300 }) +
    quad(67, 29, C.ls) +
    quad(160, 29, C.rs) +
    quad(67, 102, C.ss) +
    quad(160, 102, C.ws);
  const labels =
    text(74, 45, "Definition", { size: 11, weight: 700, fill: C.li }) +
    text(247, 45, "Facts", { size: 11, weight: 700, fill: C.ri, anchor: "end" }) +
    text(74, 165, "Examples", { size: 11, weight: 700, fill: C.si }) +
    text(247, 165, "Non-examples", { size: 11, weight: 700, fill: C.wi, anchor: "end" });
  const lines =
    bar(74, 54, 72, C.lb, 5) +
    bar(74, 64, 48, C.lb, 5) +
    bar(168, 54, 60, C.rb, 5) +
    bar(168, 64, 74, C.rb, 5) +
    bar(74, 130, 64, C.sb, 5) +
    bar(74, 140, 80, C.sb, 5) +
    bar(168, 130, 70, C.wb, 5) +
    bar(168, 140, 44, C.wb, 5);
  const word =
    ellipse(cx, cy + 3, 38, 19, C.h800) +
    ellipse(cx, cy, 38, 19, C.surface) +
    bar(cx - 19, cy - 3, 38, C.h800, 6);
  return vignette(
    "A Frayer vocabulary card with four labelled quadrants around a central word, stacked on two more cards",
    ground(C.ls, lighten(C.lb, 0.6), C.deep, 1) + back + front + lines + labels + word,
  );
}

function toolOrganizer() {
  const kids = [
    [26, C.lb, C.h800],
    [122, C.sb, C.h800],
    [218, C.wb, C.h800],
  ];
  const cxs = [64, 160, 256];
  const conn =
    rect(158.5, 58, 3, 20, C.h700) +
    rect(62.5, 76, 195, 3, C.h700) +
    cxs.map((x) => rect(x - 1.5, 76, 3, 18, C.h700)).join("");
  const nodes = kids
    .map(
      ([x, fill], i) =>
        sheet(x, 94, 76, 70, C.surface, { rx: 8, dy: 4, sh: C.deep }) +
        path(D`M${x} 102 a8 8 0 0 1 8 -8 h60 a8 8 0 0 1 8 8 v8 h-76 z`, fill) +
        circle(x + 12, 102, 3.5, C.h800) +
        bar(x + 10, 120, 56, C.h300, 5) +
        bar(x + 10, 131, 44 - i * 6, C.h300, 5) +
        bar(x + 10, 142, 50, C.h300, 5),
    )
    .join("");
  const pencil = g(
    { transform: rot(-35, 292, 176) },
    rect(262, 172, 44, 9, C.wb, { rx: 2 }),
    rect(262, 172, 44, 4, lighten(C.wb, 0.4), { rx: 2 }),
    poly(
      [
        [306, 172],
        [320, 176.5],
        [306, 181],
      ],
      C.deep,
    ),
    rect(256, 172, 8, 9, C.sb, { rx: 2 }),
  );
  return vignette(
    "A graphic organizer: a main idea box connected to three detail boxes, and a pencil",
    ground(C.ws, lighten(C.wb, 0.5), C.deep, 0) +
      sheet(112, 22, 96, 36, C.h800, { rx: 9, dy: 4, sh: C.h950 }) +
      text(160, 45, "Main idea", { size: 13, weight: 700, fill: C.white, anchor: "middle" }) +
      conn +
      nodes +
      pencil,
  );
}

function toolReadiness() {
  const rows = [58, 88, 118, 148];
  const list = rows
    .map(
      (y, i) =>
        rect(80, y - 8, 15, 15, i < 3 ? C.lf : C.h300, { rx: 4 }) +
        (i < 3
          ? check(87.5, y, 4, C.white, 2.5)
          : rect(81.5, y - 6.5, 12, 12, C.surface, { rx: 3 })) +
        bar(104, y - 5, [70, 60, 68, 48][i], C.h700, 6) +
        bar(104, y + 4, [44, 56, 38, 60][i] * 0.7, C.h300, 4),
    )
    .join("");
  const board =
    sheet(60, 26, 134, 156, C.wf, { rx: 10, dy: 4, sh: C.wd }) +
    sheet(70, 40, 114, 134, C.surface, { rx: 4, dy: 0, sh: C.deep }) +
    sheet(100, 18, 54, 16, C.h700, { rx: 6, dy: 3, sh: C.h950 }) +
    circle(127, 26, 3.5, C.h300);
  const cx = 254;
  const headset =
    stroke(D`M${cx - 44} 112 C${cx - 44} 56 ${cx + 44} 56 ${cx + 44} 112`, C.h950, 11, {
      transform: "translate(0 4)",
    }) +
    stroke(D`M${cx - 44} 112 C${cx - 44} 56 ${cx + 44} 56 ${cx + 44} 112`, C.h800, 11) +
    sheet(cx - 56, 98, 24, 42, C.lb, { rx: 10, dy: 4, sh: C.ld }) +
    sheet(cx + 32, 98, 24, 42, C.lb, { rx: 10, dy: 4, sh: C.ld }) +
    stroke(D`M${cx - 44} 138 C${cx - 40} 160 ${cx - 22} 164 ${cx - 6} 160`, C.h800, 5) +
    circle(cx - 3, 160, 7, C.sb) +
    circle(cx - 3, 160, 3, shade(C.sb, 0.3));
  return vignette(
    "A readiness checklist on a clipboard and a headset with a microphone",
    ground(C.rs, lighten(C.rb, 0.55), C.deep, 1) + board + list + headset,
  );
}

function toolWarmup() {
  const bx = 40;
  const by = 20;
  const rays = Array.from({ length: 9 }, (_, i) => {
    const a = -80 + i * 20;
    return rect(157, 54, 6, 22, C.wb, { rx: 3, opacity: 0.55, transform: rot(a, 160, 112) });
  }).join("");
  const scene =
    rect(bx, by, 240, 148, C.h800) +
    circle(160, 112, 68, C.wb, { opacity: 0.14 }) +
    circle(160, 112, 50, C.wb, { opacity: 0.22 }) +
    rays +
    circle(160, 112, 32, C.wb) +
    path("M40 128C90 104 126 106 168 122S250 116 280 104V168H40Z", C.sb) +
    path("M40 146C80 124 128 130 180 142S250 136 280 128V168H40Z", C.lb) +
    path("M40 160C100 146 180 150 280 158V168H40Z", C.ld);
  const legs =
    poly(
      [
        [98, 164],
        [112, 164],
        [96, 194],
        [82, 194],
      ],
      C.wf,
    ) +
    poly(
      [
        [208, 164],
        [222, 164],
        [238, 194],
        [224, 194],
      ],
      C.wf,
    ) +
    poly(
      [
        [150, 164],
        [170, 164],
        [170, 196],
        [150, 196],
      ],
      shade(C.wf, 0.3),
    );
  return vignette(
    "A sunrise warm-up board on an easel with a Do now tag and a five minute timer",
    ground(C.warm, lighten(C.sb, 0.62), C.deep, 2) +
      legs +
      rect(36, 166, 248, 9, C.wf, { rx: 4.5 }) +
      rect(bx, by + 4, 240, 148, C.h950, { rx: 14 }) +
      `<clipPath id="wu"><rect x="${bx}" y="${by}" width="240" height="148" rx="14"/></clipPath>` +
      g({ "clip-path": "url(#wu)" }, scene) +
      rect(54, 32, 68, 24, C.surface, { rx: 12 }) +
      text(88, 49, "Do now", { size: 12, weight: 700, anchor: "middle" }) +
      text(266, 50, "5:00", { size: 14, weight: 700, fill: C.white, anchor: "end" }),
  );
}

function prng(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toolPlaylist() {
  const rows = [
    ["listen", C.lb, "5 min"],
    ["read", C.rb, "8 min"],
    ["speak", C.sb, "6 min"],
    ["write", C.wb, "7 min"],
  ];
  const list = rows
    .map(([k, f, t], i) => {
      const y = 54 + i * 29;
      return (
        rect(36, y, 24, 24, f, { rx: 6 }) +
        motif(k, 48, y + 12, C.h800, 0.62) +
        bar(68, y + 5, [66, 54, 60, 48][i], C.h800, 6) +
        bar(68, y + 15, [40, 34, 44, 30][i], C.h300, 4) +
        text(192, y + 16, t, { size: 11, weight: 600, fill: C.h700, anchor: "end" })
      );
    })
    .join("");
  // decorative 21x21 module grid with three finder squares; not a working code
  const N = 21;
  const M = 3;
  const rnd = prng(20261201);
  const inFinder = (r, c) => (r < 8 && c < 8) || (r < 8 && c > N - 9) || (r > N - 9 && c < 8);
  let d = "";
  for (let r = 0; r < N; r++) {
    let c = 0;
    while (c < N) {
      if (inFinder(r, c) || rnd() < 0.5) {
        c++;
        continue;
      }
      let e = c;
      while (e < N && !inFinder(r, e) && rnd() < 0.62) e++;
      e = Math.max(e, c + 1);
      d += `M${c * M} ${r * M}h${(e - c) * M}v${M}h${-(e - c) * M}z`;
      c = e + 1;
    }
  }
  const finder = (x, y) =>
    rect(x, y, 7 * M, 7 * M, C.h800) +
    rect(x + M, y + M, 5 * M, 5 * M, C.white) +
    rect(x + 2 * M, y + 2 * M, 3 * M, 3 * M, C.h800);
  const qr = g(
    { transform: "translate(226 48)" },
    path(d, C.h800),
    finder(0, 0),
    finder((N - 7) * M, 0),
    finder(0, (N - 7) * M),
  );
  return vignette(
    "A playlist of four timed activities beside a decorative QR tile",
    ground(C.blush, lighten(C.sb, 0.62), C.deep, 0) +
      sheet(24, 22, 186, 140, C.surface, { rx: 12, dy: 4, sh: C.deep }) +
      text(36, 42, "Playlist", { size: 12, weight: 700, fill: C.h800 }) +
      list +
      sheet(214, 36, 84, 84, C.surface, { rx: 10, dy: 4, sh: C.deep }) +
      qr +
      sheet(214, 130, 84, 28, C.h800, { rx: 14, dy: 3, sh: C.h950 }) +
      text(256, 149, "Scan", { size: 12, weight: 700, fill: C.white, anchor: "middle" }),
  );
}

// ═══ 2. Dividers, 1440x80, stretched with preserveAspectRatio none ═══
function waveLayer(base, a1, l1, p1, a2, l2, p2) {
  const step = 24;
  const P = [];
  for (let x = 0; x <= 1440 + step; x += step) {
    const y =
      base +
      a1 * Math.sin((2 * Math.PI * x) / l1 + p1) +
      a2 * Math.sin((2 * Math.PI * x) / l2 + p2);
    P.push([x, y]);
  }
  let dd = D`M${P[0][0]} ${P[0][1]}`;
  for (let i = 1; i < P.length - 1; i++) {
    const mx = (P[i][0] + P[i + 1][0]) / 2;
    const my = (P[i][1] + P[i + 1][1]) / 2;
    dd += D`Q${P[i][0]} ${P[i][1]} ${mx} ${my}`;
  }
  return `${dd}L1440 ${P[P.length - 2][1].toFixed(1)}V81H0z`;
}
function divider(title, layers) {
  const body = layers
    .map(([fill, ...w]) => {
      const d = waveLayer(...w);
      return path(d, shade(fill, 0.1), { transform: "translate(0 3)" }) + path(d, fill);
    })
    .join("");
  return svgDoc({ w: 1440, h: 80, title, body, par: "none" });
}

// ═══ 3. Patterns, 120x120 tiles (low contrast, transparent) ═══
function patternQuad() {
  const mark = (x, y, s) => {
    const q = s / 2 - 0.6;
    return [C.h800, C.lb, C.sb, C.wb]
      .map((f, i) =>
        rect(x + (i % 2) * (q + 1.2), y + Math.floor(i / 2) * (q + 1.2), q, q, f, { rx: q * 0.3 }),
      )
      .join("");
  };
  const body =
    g({ opacity: 0.2 }, mark(22, 22, 20), mark(82, 82, 20)) +
    g({ opacity: 0.16 }, mark(82, 28, 10), mark(28, 88, 10)) +
    g({ opacity: 0.22, fill: C.h300 }, circle(60, 60, 2), circle(112, 8, 1.6), circle(8, 112, 1.6));
  return svgDoc({ w: 120, h: 120, title: "Subtle pattern of the four-square mark", body });
}
function patternLines() {
  let body = "";
  for (let k = 0; k < 3; k++) {
    const y = 40 * k;
    body += line(0, y + 7, 120, y + 7, C.h300, 1.2, { opacity: 0.5 });
    body += line(0, y + 19.5, 120, y + 19.5, C.sb, 1, { opacity: 0.3, "stroke-dasharray": "6 6" });
    body += line(0, y + 32, 120, y + 32, C.h300, 1.2, { opacity: 0.5 });
  }
  return svgDoc({ w: 120, h: 120, title: "Subtle ruled handwriting lines", body });
}

// ═══ 4. States, 360x260 ═══
const state = (title, desc, body, cls) => svgDoc({ w: 360, h: 260, title, desc, body, cls });

function stateEmpty() {
  const sparkle = (x, y, s) =>
    [C.h800, C.lb, C.sb, C.wb]
      .map((f, i) =>
        rect(x + (i % 2) * (s + 2), y + Math.floor(i / 2) * (s + 2), s, s, f, { rx: 2 }),
      )
      .join("");
  const body =
    circle(180, 124, 108, C.sky) +
    circle(284, 64, 22, lighten(C.wb, 0.5)) +
    ellipse(180, 214, 120, 14, C.deep) +
    g(
      { transform: rot(-5, 176, 120) },
      sheet(138, 60, 72, 92, C.surface, { rx: 6, dy: 4, sh: C.h300 }),
      bar(150, 78, 36, C.deep, 5),
      bar(150, 90, 48, C.deep, 5),
      bar(150, 102, 28, C.deep, 5),
    ) +
    g({ transform: rot(7, 226, 110) }, sheet(196, 70, 64, 82, C.ws, { rx: 6, dy: 4, sh: C.warm })) +
    rect(86, 126, 188, 28, mixHex(C.wf, C.h800, 0.25), { rx: 4 }) +
    poly(
      [
        [86, 126],
        [274, 126],
        [262, 108],
        [98, 108],
      ],
      mixHex(C.wf, C.h800, 0.45),
    ) +
    sheet(80, 140, 200, 66, C.wb, { rx: 8, dy: 5, sh: C.wf }) +
    rect(80, 140, 200, 10, lighten(C.wb, 0.35), { rx: 5 }) +
    sheet(152, 164, 56, 24, C.surface, { rx: 5, dy: 0, sh: C.deep }) +
    bar(162, 171, 36, C.h800, 5) +
    bar(162, 180, 22, C.h300, 4) +
    sparkle(54, 70, 7) +
    circle(300, 150, 5, C.sb) +
    circle(64, 170, 4, C.lb) +
    circle(110, 44, 3, C.wb);
  return state(
    "Nothing here yet: an open, empty tray",
    "An open cardboard tray with one blank sheet resting inside, used when a list or collection has no items yet.",
    body,
  );
}

function stateComplete() {
  const cx = 180;
  const cy = 118;
  const rosette = poly(
    Array.from({ length: 32 }, (_, i) => {
      const a = (i * 11.25 - 90) * (Math.PI / 180);
      const r = i % 2 ? 50 : 56;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    }),
    C.wb,
  );
  const confetti = [
    [62, 70, 9, C.sb, 20],
    [92, 38, 7, C.lb, -14],
    [292, 60, 10, C.rb, 32],
    [310, 118, 7, C.sb, 10],
    [48, 134, 7, C.wb, 40],
    [274, 30, 7, C.h800, -20],
    [320, 176, 8, C.lb, 25],
    [38, 188, 8, C.rb, -10],
  ]
    .map(([x, y, s, f, a]) =>
      rect(x, y, s, s, f, { rx: 2, transform: rot(a, x + s / 2, y + s / 2) }),
    )
    .join("");
  const body =
    circle(180, 124, 108, C.ws) +
    ellipse(180, 218, 110, 13, C.deep) +
    confetti +
    g(
      { transform: rot(-4, 180, 130) },
      sheet(112, 46, 136, 156, C.surface, { rx: 12, dy: 5, sh: C.h300 }),
    ) +
    poly(
      [
        [148, 150],
        [176, 150],
        [190, 226],
        [168, 214],
        [150, 226],
      ],
      C.rf,
    ) +
    poly(
      [
        [184, 150],
        [212, 150],
        [212, 226],
        [194, 214],
        [178, 226],
      ],
      C.sf,
    ) +
    circle(cx, cy + 4, 56, C.wf, { opacity: 0.9 }) +
    g({ transform: "translate(0 4)" }, rosette) +
    circle(cx, cy + 4, 40, C.wf) +
    circle(cx, cy + 3, 40, shade(C.lb, 0.3)) +
    circle(cx, cy, 40, C.lb) +
    check(cx, cy + 2, 17, C.white, 8);
  return state(
    "All done: a completion seal with a check mark",
    "A rosette seal with a white check mark and two ribbons on a page, with a little restrained confetti, used when a set is finished.",
    body,
  );
}

function stateLoading() {
  const body =
    circle(180, 118, 108, C.rs) +
    ellipse(180, 206, 120, 12, C.deep) +
    // cover and stacked pages
    path(
      "M54 112 Q118 100 180 126 Q242 100 306 112 V198 Q244 182 180 204 Q116 182 54 198 Z",
      C.h800,
    ) +
    // left page and right page, curved toward the spine
    path("M62 100 Q122 86 180 112 V190 Q122 170 62 184 Z", C.surface) +
    path("M180 112 Q238 86 298 100 V184 Q238 170 180 190 Z", C.deep) +
    // lines on the left page
    stroke("M80 118 Q116 110 158 128", C.h300, 4) +
    stroke("M80 136 Q116 128 158 146", C.h300, 4) +
    stroke("M80 154 Q112 148 140 162", C.h300, 4) +
    g(
      { class: "atlas-loading__page" },
      poly(
        [
          [180, 112],
          [228, 66],
          [276, 82],
          [228, 128],
        ],
        C.surface,
      ),
      poly(
        [
          [180, 112],
          [180, 190],
          [228, 142],
          [228, 128],
        ],
        C.h300,
        { opacity: 0.6 },
      ),
      poly(
        [
          [180, 112],
          [228, 66],
          [228, 74],
          [180, 120],
        ],
        C.deep,
      ),
      stroke("M200 108 L232 84", C.h300, 4),
      stroke("M208 120 L244 92", C.h300, 4),
    ) +
    poly(
      [
        [180, 112],
        [180, 172],
        [192, 160],
        [204, 172],
        [204, 118],
      ],
      C.sb,
    ) +
    g(
      { class: "atlas-loading__dots" },
      circle(156, 232, 6, C.h800, { class: "atlas-loading__dot atlas-loading__dot--1" }),
      circle(180, 232, 6, C.lb, { class: "atlas-loading__dot atlas-loading__dot--2" }),
      circle(204, 232, 6, C.wb, { class: "atlas-loading__dot atlas-loading__dot--3" }),
    ) +
    rect(296, 48, 8, 8, C.wb, { rx: 2, transform: rot(20, 300, 52) }) +
    rect(52, 56, 8, 8, C.sb, { rx: 2, transform: rot(-16, 56, 60) });
  return state(
    "Loading: an open book with a page being turned",
    "An open book with one page mid-turn and three dots beneath it. Class hooks atlas-loading__page and atlas-loading__dot--1..3 let a host page animate it; the file is static and uses no script or animation.",
    body,
    "atlas-loading",
  );
}

function stateError() {
  const panels = [
    [[66, 102], [138, 86], [138, 186], [66, 202], mixHex(C.ls, C.white, 0.2)],
    [[138, 86], [210, 102], [210, 202], [138, 186], mixHex(C.ls, C.h300, 0.35)],
    [[210, 102], [282, 86], [282, 186], [210, 202], mixHex(C.ls, C.white, 0.2)],
  ];
  const map = panels.map(([a, b, c, d, f]) => poly([a, b, c, d], f)).join("");
  const body =
    circle(180, 124, 108, C.blush) +
    ellipse(180, 220, 120, 12, C.deep) +
    poly(
      [
        [66, 210],
        [138, 194],
        [210, 210],
        [282, 194],
        [282, 202],
        [210, 218],
        [138, 202],
        [66, 218],
      ],
      C.h300,
      { opacity: 0.7 },
    ) +
    map +
    poly(
      [
        [138, 86],
        [210, 102],
        [210, 202],
        [138, 186],
      ],
      C.h300,
      { opacity: 0.25 },
    ) +
    path(
      "M66 132 C100 124 118 150 150 142 S200 118 210 130 S250 150 282 138 V150 C250 162 220 142 206 142 S168 164 148 156 S96 138 66 146 Z",
      C.rb,
      { opacity: 0.55 },
    ) +
    circle(96, 162, 9, C.lb, { opacity: 0.7 }) +
    circle(246, 170, 12, C.wb, { opacity: 0.7 }) +
    stroke("M82 184 C112 170 140 176 164 158 S196 150 206 150", C.h800, 3.5, {
      "stroke-dasharray": "2 7",
    }) +
    ellipse(236, 140, 12, 4.5, C.h800, { opacity: 0.25 }) +
    g(
      { transform: rot(24, 236, 112) },
      path("M236 138 L228 112 L244 112 Z", C.h700),
      circle(236, 100, 15, C.sb),
      path("M236 85 a15 15 0 0 1 0 30 Z", shade(C.sb, 0.22)),
      circle(236, 100, 5.5, C.white),
    ) +
    circle(292, 66, 17, C.wb) +
    text(292, 73, "!", { size: 22, weight: 800, fill: C.h800, anchor: "middle" }) +
    rect(52, 58, 8, 8, C.lb, { rx: 2, transform: rot(18, 56, 62) }) +
    circle(310, 176, 4, C.sb);
  return state(
    "Something went wrong: a folded map whose route stops short",
    "A folded three-panel map with a dotted route that stops, a coral pin lying beside the end of it and a small amber alert badge, used for errors and lost connections.",
    body,
  );
}

// ═══ 5. Mathematical illustrations, 400x260 ═══
// Convention: structure strokes are 2 px navy; grid hairlines are 1 px; teal marks given values,
// amber marks the answer or the point of interest; labels are real text, 12-26 px.
const M = {
  ink: C.h800,
  teal: C.lb,
  tealMid: lighten(C.lb, 0.5),
  amber: C.wb,
  amberMid: lighten(C.wb, 0.4),
};
const MINUS = "−";
const mathDoc = (title, desc, heading, body) =>
  svgDoc({
    w: 400,
    h: 260,
    title,
    desc,
    body:
      sheet(4, 4, 392, 244, C.surface, { rx: 14, dy: 4, sh: C.deep }) +
      text(24, 34, heading, { size: 14, weight: 700 }) +
      rect(350, 22, 8, 8, C.h800, { rx: 2 }) +
      rect(360, 22, 8, 8, C.lb, { rx: 2 }) +
      rect(350, 32, 8, 8, C.sb, { rx: 2 }) +
      rect(360, 32, 8, 8, C.wb, { rx: 2 }) +
      body,
  });
const arrowHead = (x, y, dx, dy, fill, len = 10, wid = 5) => {
  const m = Math.hypot(dx, dy);
  const ux = dx / m;
  const uy = dy / m;
  return poly(
    [
      [x, y],
      [x - ux * len - uy * wid, y - uy * len + ux * wid],
      [x - ux * len + uy * wid, y - uy * len - ux * wid],
    ],
    fill,
  );
};
const dot = (x, y, fill) => circle(x, y, 7, fill, { stroke: M.ink, "stroke-width": 2 });

function mathNumberLine() {
  const x0 = 200;
  const u = 50;
  const y = 130;
  let ticks = "";
  for (let i = -3; i <= 3; i++) {
    ticks += line(x0 + i * u, y - 10, x0 + i * u, y + 10, M.ink);
    ticks += text(x0 + i * u, y + 34, i < 0 ? `${MINUS}${-i}` : String(i), {
      size: 15,
      weight: i === 0 ? 800 : 600,
      anchor: "middle",
    });
    if (i < 3) ticks += line(x0 + (i + 0.5) * u, y - 5, x0 + (i + 0.5) * u, y + 5, M.ink);
  }
  const px = x0 - 1.5 * u;
  const body =
    line(30, y, 370, y, M.ink) +
    arrowHead(376, y, 1, 0, M.ink) +
    arrowHead(24, y, -1, 0, M.ink) +
    ticks +
    stroke(D`M${x0} ${y - 14} Q${(x0 + px) / 2} ${y - 56} ${px} ${y - 14}`, C.lf, 2) +
    arrowHead(px, y - 14, -0.7, 0.7, C.lf) +
    text((x0 + px) / 2, y - 50, "1.5 units from 0", {
      size: 13,
      weight: 600,
      fill: C.li,
      anchor: "middle",
    }) +
    dot(px, y, M.amber) +
    line(px, y + 44, px, y + 62, C.wi, 2) +
    text(px, y + 80, `P = ${MINUS}1.5`, { size: 15, weight: 800, fill: C.wi, anchor: "middle" }) +
    text(34, 232, `← negative`, { size: 12, weight: 600, fill: C.h700 }) +
    text(366, 232, "positive →", { size: 12, weight: 600, fill: C.h700, anchor: "end" });
  return mathDoc(
    "Number line from negative 3 to 3 with the point negative 1.5 marked",
    "A horizontal number line with integer ticks from minus 3 to 3 and half-unit ticks between them. An amber point P sits halfway between minus 2 and minus 1, at minus 1.5, and a teal arc shows it is 1.5 units from zero.",
    `Number line, ${MINUS}3 to 3`,
    body,
  );
}

function mathFractionBar() {
  const x = 40;
  const w = 320;
  const y = 98;
  const h = 52;
  const sw = w / 4;
  const segs = [0, 1, 2, 3]
    .map((i) => rect(x + i * sw, y, sw, h, i < 3 ? M.tealMid : C.deep))
    .join("");
  const seps = [1, 2, 3].map((i) => line(x + i * sw, y, x + i * sw, y + h, M.ink)).join("");
  const labelsAt = ["0", "1/4", "2/4", "3/4", "1"];
  const scale =
    rect(x + 3 * sw - 20, y + h + 12, 40, 24, M.amber, { rx: 12 }) +
    labelsAt
      .map(
        (s, i) =>
          line(x + i * sw, y + h, x + i * sw, y + h + 10, M.ink) +
          text(x + i * sw, y + h + 28, s, {
            size: 13,
            weight: i === 3 ? 800 : 600,
            fill: i === 3 ? C.wi : M.ink,
            anchor: "middle",
          }),
      )
      .join("");
  const body =
    segs +
    scale +
    rect(x, y, w, h, "none", { stroke: M.ink, "stroke-width": 2 }) +
    seps +
    stroke(D`M${x} ${y - 6} V${y - 16} H${x + 3 * sw} V${y - 6}`, C.lf, 2) +
    text(x + 1.5 * sw, y - 26, "3/4", { size: 24, weight: 800, fill: C.li, anchor: "middle" }) +
    text(x, 206, "3 of 4 equal parts are shaded", { size: 13, weight: 600 }) +
    text(x, 230, "3/4 = 0.75", { size: 16, weight: 800 });
  return mathDoc(
    "Fraction bar showing three fourths",
    "A bar divided into four equal parts with the first three shaded teal, labelled 3/4 above and marked on a scale from 0 to 1 below, so 3/4 equals 0.75.",
    "Fraction bar: 3/4",
    body,
  );
}

function mathTape() {
  const x = 40;
  const y = 100;
  const u = 40;
  const h = 46;
  let units = "";
  for (let i = 0; i < 8; i++) {
    units += rect(x + i * u, y, u, h, i < 3 ? M.tealMid : M.amberMid, {
      stroke: M.ink,
      "stroke-width": 2,
    });
    units += text(x + i * u + u / 2, y + 30, "3", { size: 18, weight: 700, anchor: "middle" });
  }
  const brk = (x1, x2, yy, up) =>
    stroke(
      up
        ? D`M${x1} ${yy + 8} V${yy} H${x2} V${yy + 8}`
        : D`M${x1} ${yy - 8} V${yy} H${x2} V${yy - 8}`,
      C.lf,
      2,
    );
  const body =
    units +
    brk(x + 2, x + 3 * u - 2, y - 10, true) +
    text(x + 1.5 * u, y - 20, "A: 3 units", {
      size: 13,
      weight: 700,
      fill: C.li,
      anchor: "middle",
    }) +
    stroke(D`M${x + 3 * u + 2} ${y - 2} V${y - 10} H${x + 8 * u - 2} V${y - 2}`, C.wi, 2) +
    text(x + 5.5 * u, y - 20, "B: 5 units", {
      size: 13,
      weight: 700,
      fill: C.wi,
      anchor: "middle",
    }) +
    brk(x + 2, x + 8 * u - 2, y + h + 12, false) +
    text(x + 4 * u, y + h + 36, "total = 24", { size: 17, weight: 800, anchor: "middle" }) +
    text(24, 212, `1 unit = 24 ÷ 8 = 3`, { size: 13, weight: 600 }) +
    text(24, 234, `A = 3 × 3 = 9`, { size: 13, weight: 600, fill: C.li }) +
    text(150, 234, `B = 5 × 3 = 15`, { size: 13, weight: 600, fill: C.wi });
  return mathDoc(
    "Tape diagram for the ratio 3 to 5 with a total of 24",
    "A tape of eight equal units, each worth 3. Three teal units are labelled A and five amber units are labelled B. The whole tape is labelled total 24, so A is 9 and B is 15.",
    "Tape diagram: ratio 3 : 5",
    body,
  );
}

function mathRatioTable() {
  const x = 112;
  const cw = 88;
  const ry = [88, 124, 160];
  const vals = [
    [2, 3],
    [4, 6],
    [6, 9],
  ];
  const rows = vals
    .map(([a, b], i) => {
      const f = i === 0 ? M.tealMid : C.surface;
      return (
        rect(x, ry[i], 2 * cw, 36, f) +
        text(x + cw / 2, ry[i] + 25, String(a), { size: 20, weight: 700, anchor: "middle" }) +
        text(x + cw * 1.5, ry[i] + 25, String(b), { size: 20, weight: 700, anchor: "middle" })
      );
    })
    .join("");
  const grid =
    rect(x, 54, 2 * cw, 34, M.ink) +
    text(x + cw / 2, 76, "Part A", { size: 14, weight: 700, fill: C.white, anchor: "middle" }) +
    text(x + cw * 1.5, 76, "Part B", { size: 14, weight: 700, fill: C.white, anchor: "middle" }) +
    rows +
    rect(x, 54, 2 * cw, 142, "none", { stroke: M.ink, "stroke-width": 2 }) +
    line(x + cw, 54, x + cw, 196, M.ink) +
    line(x, 124, x + 2 * cw, 124, M.ink) +
    line(x, 160, x + 2 * cw, 160, M.ink);
  const lx = x - 10;
  const rx = x + 2 * cw + 10;
  const scaleArrow =
    stroke(D`M${lx} 106 C${lx - 34} 106 ${lx - 34} 142 ${lx - 4} 142`, C.lf, 2) +
    arrowHead(lx - 2, 142, 1, 0, C.lf) +
    text(lx - 36, 128, "×2", { size: 17, weight: 800, fill: C.li, anchor: "end" }) +
    stroke(D`M${rx} 106 C${rx + 40} 106 ${rx + 40} 178 ${rx + 4} 178`, C.wi, 2) +
    arrowHead(rx + 2, 178, -1, 0, C.wi) +
    text(rx + 44, 146, "×3", { size: 17, weight: 800, fill: C.wi });
  const body =
    grid +
    scaleArrow +
    text(200, 232, "2 : 3 = 4 : 6 = 6 : 9", { size: 17, weight: 800, anchor: "middle" });
  return mathDoc(
    "Ratio table showing 2 to 3 equals 4 to 6 equals 6 to 9",
    "A two-column ratio table with rows 2 and 3, 4 and 6, 6 and 9. Multiplying the first row by 2 gives the second row and by 3 gives the third row, so all three ratios are equivalent.",
    "Ratio table: equivalent ratios",
    body,
  );
}

function mathCoordinate() {
  const cx = 216;
  const cy = 150;
  const u = 20;
  const px = (v) => cx + v * u;
  const py = (v) => cy - v * u;
  let grid = "";
  let marks = "";
  for (let i = -4; i <= 4; i++) {
    grid += line(px(i), py(-4), px(i), py(4), C.grid, 1);
    grid += line(px(-4), py(i), px(4), py(i), C.grid, 1);
    if (i !== 0) {
      marks += line(px(i), cy - 5, px(i), cy + 5, M.ink);
      marks += line(cx - 5, py(i), cx + 5, py(i), M.ink);
    }
    if (i % 2 === 0 && i !== 0) {
      marks += text(px(i), cy + 22, i < 0 ? `${MINUS}${-i}` : String(i), {
        size: 12,
        weight: 600,
        anchor: "middle",
      });
      marks += text(cx - 12, py(i) + 4, i < 0 ? `${MINUS}${-i}` : String(i), {
        size: 12,
        weight: 600,
        anchor: "end",
      });
    }
  }
  const guide = (a, b, f) =>
    line(px(a), cy, px(a), py(b), f, 2, { "stroke-dasharray": "4 4" }) +
    line(cx, py(b), px(a), py(b), f, 2, { "stroke-dasharray": "4 4" });
  const body =
    grid +
    line(px(-4.5), cy, px(4.5), cy, M.ink) +
    line(cx, py(-4.5), cx, py(4.5), M.ink) +
    arrowHead(px(4.5) + 6, cy, 1, 0, M.ink) +
    arrowHead(cx, py(4.5) - 6, 0, -1, M.ink) +
    text(px(4.5) + 10, cy + 5, "x", { size: 14, weight: 700, fill: M.ink }) +
    text(cx + 10, py(4.5) - 2, "y", { size: 14, weight: 700, fill: M.ink }) +
    marks +
    guide(2, 3, C.lf) +
    guide(-2, 1, C.lf) +
    dot(px(2), py(3), M.amber) +
    dot(px(-2), py(1), M.teal) +
    text(px(2) + 12, py(3) - 8, "A(2, 3)", { size: 14, weight: 800, fill: C.wi }) +
    text(px(-2) - 12, py(1) - 10, `B(${MINUS}2, 1)`, {
      size: 14,
      weight: 800,
      fill: C.li,
      anchor: "end",
    }) +
    text(24, 200, "A: right 2, up 3", { size: 12, weight: 600, fill: C.wi }) +
    text(24, 220, "B: left 2, up 1", { size: 12, weight: 600, fill: C.li });
  return mathDoc(
    "Coordinate grid with points A at 2, 3 and B at negative 2, 1",
    "A coordinate grid from minus 4 to 4 on both axes. Point A is at x equals 2, y equals 3 and point B is at x equals minus 2, y equals 1. Dashed guides run from each point to the axes.",
    "Coordinate plane, four quadrants",
    body,
  );
}

function mathPlaceValue() {
  const x = 12;
  const cw = 62.7;
  const names = ["Thousands", "Hundreds", "Tens", "Ones", "Tenths", "Hundredths"];
  const digits = ["3", "4", "0", "8", "5", "2"];
  const values = ["3,000", "400", "0", "8", "0.5", "0.02"];
  const whole = (i) => i < 4;
  const cols = names
    .map((nm, i) => {
      const cxm = x + i * cw + cw / 2;
      const f = whole(i) ? M.tealMid : M.amberMid;
      return (
        rect(x + i * cw, 54, cw, 28, whole(i) ? C.lf : C.wf) +
        text(cxm, 73, nm, {
          size: 11,
          weight: 600,
          fill: C.white,
          anchor: "middle",
          "letter-spacing": -0.25,
        }) +
        rect(x + i * cw, 82, cw, 62, f) +
        text(cxm, 126, digits[i], { size: 38, weight: 800, anchor: "middle" }) +
        rect(x + i * cw, 144, cw, 34, C.surface) +
        text(cxm, 166, values[i], { size: 14, weight: 600, anchor: "middle" })
      );
    })
    .join("");
  const seps = [1, 2, 3, 4, 5].map((i) => line(x + i * cw, 54, x + i * cw, 178, M.ink)).join("");
  const dx = x + 4 * cw;
  const body =
    cols +
    rect(x, 54, 6 * cw, 124, "none", { stroke: M.ink, "stroke-width": 2 }) +
    line(x, 82, x + 6 * cw, 82, M.ink) +
    line(x, 144, x + 6 * cw, 144, M.ink) +
    seps +
    circle(dx, 124, 6.5, M.ink, { stroke: C.surface, "stroke-width": 2.5 }) +
    text(x, 204, `3,000 + 400 + 0 + 8 + 0.5 + 0.02`, { size: 13, weight: 600 }) +
    text(x, 230, "= 3,408.52", { size: 18, weight: 800 });
  return mathDoc(
    "Place value chart for 3,408.52",
    "A place value chart with six columns: thousands 3, hundreds 4, tens 0, ones 8, then a decimal point, tenths 5 and hundredths 2. The values are 3,000, 400, 0, 8, 0.5 and 0.02, which sum to 3,408.52.",
    "Place value: 3,408.52",
    body,
  );
}

// ═══ 6. Data explainers for teachers, 560x260 ═══
const vizDoc = (title, desc, body) =>
  svgDoc({
    w: 560,
    h: 260,
    title,
    desc,
    defs: `<pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">${rect(0, 0, 2, 7, C.forecast)}</pattern>`,
    body: sheet(4, 4, 552, 244, C.surface, { rx: 14, dy: 4, sh: C.deep }) + body,
  });
const VIZ = { observed: C.h800, model: C.lf, forecast: C.forecast, grid: C.grid };

/** Catmull-Rom spline through points as a cubic Bezier path. */
function spline(P) {
  let dd = D`M${P[0][0]} ${P[0][1]}`;
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] ?? P[i];
    const p1 = P[i];
    const p2 = P[i + 1];
    const p3 = P[i + 2] ?? p2;
    dd += D`C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
  }
  return dd;
}

function vizObservedModelForecast() {
  const X0 = 76;
  const dx = 40;
  const sy = (s) => 212 - (s - 40) * 3.6;
  const sx = (i) => X0 + i * dx;
  const obs = [47, 49, 50, 53, 54, 57, 58, 60];
  const n = obs.length;
  const mx = (n - 1) / 2;
  const my = obs.reduce((a, b) => a + b, 0) / n;
  const slope =
    obs.reduce((a, v, i) => a + (i - mx) * (v - my), 0) /
    obs.reduce((a, _, i) => a + (i - mx) ** 2, 0);
  const model = (i) => my + slope * (i - mx);
  const today = n - 1;
  const last = 11;
  const half = (i) => 1.5 + (i - today) * 1.4;
  const upper = [];
  const lower = [];
  for (let i = today; i <= last; i++) {
    upper.push([sx(i), sy(model(i) + half(i))]);
    lower.unshift([sx(i), sy(model(i) - half(i))]);
  }
  const bandPath = `${D`M${upper[0][0]} ${upper[0][1]}`}${upper
    .slice(1)
    .map((p) => D`L${p[0]} ${p[1]}`)
    .join("")}${lower.map((p) => D`L${p[0]} ${p[1]}`).join("")}Z`;
  const grid = [40, 60, 80]
    .map(
      (s) =>
        line(X0 - 10, sy(s), 536, sy(s), VIZ.grid, 1) +
        text(X0 - 18, sy(s) + 4, String(s), { size: 11, weight: 600, fill: C.h700, anchor: "end" }),
    )
    .join("");
  const body =
    text(24, 32, "How to read a forecast", { size: 14, weight: 700 }) +
    text(24, 48, "Scores in points, week by week", { size: 11, weight: 500, fill: C.h700 }) +
    grid +
    line(sx(today), 66, sx(today), 212, C.h700, 1.5, { "stroke-dasharray": "2 4" }) +
    path(bandPath, C.wb, { "fill-opacity": 0.28 }) +
    path(bandPath, "url(#hatch)", { opacity: 0.7 }) +
    stroke(
      `M${n1(sx(0))} ${n1(sy(model(0)))}L${n1(sx(last))} ${n1(sy(model(last)))}`,
      VIZ.model,
      3,
      { "stroke-dasharray": "9 6", "stroke-linecap": "butt" },
    ) +
    stroke(`M${obs.map((v, i) => `${n1(sx(i))} ${n1(sy(v))}`).join("L")}`, VIZ.observed, 3) +
    obs
      .map((v, i) =>
        circle(
          sx(i),
          sy(v),
          i === today ? 5.5 : 4,
          VIZ.observed,
          i === today ? { stroke: C.surface, "stroke-width": 2 } : {},
        ),
      )
      .join("") +
    text(sx(0) + 4, 128, "observed scores (solid)", { size: 13, weight: 700, fill: VIZ.observed }) +
    text(sx(2) - 4, sy(model(2)) + 34, "model estimate (dashed)", {
      size: 13,
      weight: 700,
      fill: C.li,
    }) +
    text(sx(today) - 8, 232, "today", { size: 11, weight: 700, fill: C.h700, anchor: "end" }) +
    text(sx(today) + 8, 232, "week 8", { size: 11, weight: 500, fill: C.h700 }) +
    text(sx(0), 232, "week 1", { size: 11, weight: 500, fill: C.h700, anchor: "middle" }) +
    text(sx(last), 232, "week 12", { size: 11, weight: 500, fill: C.h700, anchor: "middle" }) +
    text(536, 56, "forecast: range, not a promise", {
      size: 13,
      weight: 700,
      fill: C.wi,
      anchor: "end",
    }) +
    line(sx(10) + 12, 62, sx(10) + 12, sy(model(10) + half(10)) - 4, C.wi, 1.5);
  return vizDoc(
    "Observed scores, a model estimate and a forecast range",
    "A line chart of illustrative data. A solid navy line shows observed scores for eight weeks. A dashed teal line shows the model estimate fitted to those scores and carried forward. After today, a hatched amber band widens around the estimate and is labelled forecast: range, not a promise.",
    body,
  );
}

function vizGrowthPath() {
  const sy = (s) => 212 - (s - 40) * 3.6;
  const win = [
    ["Fall", 92],
    ["Winter", 200],
    ["Spring", 308],
    ["Next fall", 448],
  ];
  const obs = [48, 55, 59];
  const mdl = [49, 54.5, 58.5, 63];
  const modelPts = win.map(([, x], i) => [x, sy(mdl[i])]);
  const spring = win[2][1];
  const next = win[3][1];
  const bandPath = `M${spring} ${n1(sy(59 + 2))}L${next} ${n1(sy(63 + 7.5))}L${next} ${n1(sy(63 - 7.5))}L${spring} ${n1(sy(59 - 2))}Z`;
  const grid = [40, 60, 80]
    .map(
      (s) =>
        line(56, sy(s), 536, sy(s), VIZ.grid, 1) +
        text(48, sy(s) + 4, String(s), { size: 11, weight: 600, fill: C.h700, anchor: "end" }),
    )
    .join("");
  const gain = (a, b, v) =>
    text((win[a][1] + win[b][1]) / 2, (sy(obs[a]) + sy(obs[b])) / 2 - 12, v, {
      size: 12,
      weight: 800,
      fill: VIZ.observed,
      anchor: "middle",
    });
  const goalY = sy(68);
  const body =
    text(24, 32, "Growth path across the year", { size: 14, weight: 700 }) +
    text(24, 48, "Scores in points, by testing window", { size: 11, weight: 500, fill: C.h700 }) +
    grid +
    line(spring, 66, spring, 212, C.h700, 1.5, { "stroke-dasharray": "2 4" }) +
    path(bandPath, C.wb, { "fill-opacity": 0.28 }) +
    path(bandPath, "url(#hatch)", { opacity: 0.7 }) +
    stroke(spline(modelPts), VIZ.model, 3, {
      "stroke-dasharray": "9 6",
      "stroke-linecap": "butt",
    }) +
    stroke(
      `M${win
        .slice(0, 3)
        .map(([, x], i) => `${n1(x)} ${n1(sy(obs[i]))}`)
        .join("L")}`,
      VIZ.observed,
      3,
    ) +
    win
      .slice(0, 3)
      .map(([, x], i) =>
        circle(
          x,
          sy(obs[i]),
          i === 2 ? 5.5 : 4,
          VIZ.observed,
          i === 2 ? { stroke: C.surface, "stroke-width": 2 } : {},
        ),
      )
      .join("") +
    gain(0, 1, "+7") +
    gain(1, 2, "+4") +
    poly(
      [
        [next + 14, goalY],
        [next + 24, goalY - 7],
        [next + 24, goalY + 7],
      ],
      VIZ.observed,
    ) +
    text(next + 28, goalY + 4, "goal 68", { size: 12, weight: 800, fill: VIZ.observed }) +
    text(66, 118, "observed (solid)", { size: 13, weight: 700, fill: VIZ.observed }) +
    text(win[0][1] + 40, sy(47) + 4, "model estimate (dashed)", {
      size: 13,
      weight: 700,
      fill: C.li,
      anchor: "start",
    }) +
    text(536, 56, "forecast: range, not a promise", {
      size: 13,
      weight: 700,
      fill: C.wi,
      anchor: "end",
    }) +
    line(next - 20, 62, next - 20, sy(63 + 7 * 0.7 + 1) - 4, C.wi, 1.5) +
    win
      .map(([nm, x]) =>
        text(x, 232, nm === "Spring" ? "Spring · today" : nm, {
          size: 11,
          weight: nm === "Spring" ? 800 : 500,
          fill: C.h700,
          anchor: "middle",
        }),
      )
      .join("");
  return vizDoc(
    "Growth path across testing windows with a forecast range",
    "A line chart of illustrative data across fall, winter, spring and next fall. A solid navy line shows observed scores of 48, 55 and 59, with gains of 7 and 4. A dashed teal line shows the model estimate continuing to next fall. A hatched amber band after spring shows the forecast range around a goal of 68, labelled forecast: range, not a promise.",
    body,
  );
}

// ═══ manifest ═══
const FILES = {
  "tool-game": toolGame,
  "tool-activity": toolActivity,
  "tool-frames": toolFrames,
  "tool-scaffold": toolScaffold,
  "tool-scores": toolScores,
  "tool-cards": toolCards,
  "tool-organizer": toolOrganizer,
  "tool-readiness": toolReadiness,
  "tool-warmup": toolWarmup,
  "tool-playlist": toolPlaylist,
  "divider-wave-paper": () =>
    divider("Layered paper-cut wave into the page", [
      [C.sky, 48, 8, 640, 0.4, 3, 300, 1.8],
      [C.deep, 57, 9, 820, 2.1, 3, 380, 0.6],
      [C.paper, 67, 6, 560, 4.2, 2.5, 260, 2.4],
    ]),
  "divider-wave-harbor": () =>
    divider("Layered paper-cut wave into a Harbor band", [
      [C.h700, 48, 8, 760, 1.2, 3, 340, 3.1],
      [C.h800, 57, 9, 640, 3.6, 3, 400, 0.9],
      [C.h900, 67, 6, 900, 0.3, 2.5, 280, 2.2],
    ]),
  "pattern-quad": patternQuad,
  "pattern-lines": patternLines,
  "state-empty": stateEmpty,
  "state-complete": stateComplete,
  "state-loading": stateLoading,
  "state-error": stateError,
  "math-number-line": mathNumberLine,
  "math-fraction-bar": mathFractionBar,
  "math-tape": mathTape,
  "math-ratio-table": mathRatioTable,
  "math-coordinate": mathCoordinate,
  "math-place-value": mathPlaceValue,
  "viz-observed-model-forecast": vizObservedModelForecast,
  "viz-growth-path": vizGrowthPath,
};

// ── self-check: size, colour discipline, accessibility basics ──
function hue([r, gg, b]) {
  const R = r / 255;
  const G = gg / 255;
  const B = b / 255;
  const mx = Math.max(R, G, B);
  const mn = Math.min(R, G, B);
  const d = mx - mn;
  const l = (mx + mn) / 2;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}
function audit(name, svg) {
  const problems = [];
  const bytes = Buffer.byteLength(svg);
  if (bytes > MAX_BYTES) problems.push(`${bytes} bytes > ${MAX_BYTES}`);
  for (const m of svg.matchAll(/#[0-9a-f]{6}\b/gi)) {
    const { h, s, l } = hue(hexRgb(m[0].toLowerCase()));
    if (s > 0.15 && l > 0.03 && l < 0.97 && h >= 255 && h <= 335)
      problems.push(`forbidden hue ${m[0]}`);
  }
  if (/(?:rgb|hsl)a?\(|href=|url\((?!#)|<image|@import|emoji/i.test(svg))
    problems.push("non-hex colour or external reference");
  if (!/<title>[^<]+<\/title>/.test(svg)) problems.push("missing <title>");
  if (!/width="\d+" height="\d+" viewBox=/.test(svg)) problems.push("missing width/height/viewBox");
  for (const m of svg.matchAll(/font-size="([\d.]+)"/g))
    if (Number(m[1]) < 11) problems.push(`font-size ${m[1]} < 11`);
  if (/^(math|viz|state)-/.test(name) && !/<desc>/.test(svg)) problems.push("missing <desc>");
  return { bytes, problems };
}

mkdirSync(OUT, { recursive: true });
let failed = false;
for (const [name, build] of Object.entries(FILES)) {
  const svg = build();
  writeFileSync(join(OUT, `${name}.svg`), svg);
  const { bytes, problems } = audit(name, svg);
  console.log(
    `${name.padEnd(30)} ${String(bytes).padStart(6)} B${problems.length ? `  !! ${problems.join("; ")}` : ""}`,
  );
  if (problems.length) failed = true;
}
if (process.argv.includes("--check") && failed) process.exit(1);
