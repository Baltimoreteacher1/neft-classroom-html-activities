// The visitor's raised-line drawing: what Imani draws from the learner's description, and nothing more.
// layout() turns the choices into boxes (tested: every choice moves, resizes or reshapes something);
// drawingSVG() draws them as embossed lines on film, so it never looks like, or competes with, the artwork.
import { detailOf, sizeTarget } from "./curator-model.js";
import { surfaceSVG } from "./scene-surface.js";

export const PAPER = Object.freeze({ w: 360, h: 240 });
const INK = "#17324D";
const FILM = "#F7F4EC";

// Each detail has a plain shape (the visitor has not been told what it looks like) and the shape after they have.
// body = closed outline (hides what is behind it); lines = open strokes on top.
const c = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const kid = (x, y, s = 1) => `${c(x, y, 6 * s)}`;
const GLYPHS = {
  wave: {
    plain: { w: 150, h: 78, body: ["M0 78C24 22 60 6 92 12C124 18 140 46 150 78Z"], lines: ["M26 66C44 36 70 28 96 32", "M58 68C74 52 96 50 114 58"] },
    look: {
      w: 168, h: 118,
      body: ["M0 118C10 66 40 18 92 6C124 -1 150 10 160 32L168 40L157 44L160 56L148 52L145 64L136 54C130 44 114 42 104 52C92 66 104 96 136 118Z"],
      lines: ["M22 112C30 74 54 38 92 26", "M44 114C48 82 66 54 94 42", "M68 115C68 92 78 70 92 60", "M120 22C132 22 142 28 146 36", "M104 30C118 28 130 34 136 42"],
    },
  },
  mountain: {
    plain: { w: 120, h: 72, body: ["M0 72L60 2L120 72Z"], lines: [] },
    look: { w: 120, h: 76, body: ["M0 76C28 60 42 34 50 8Q60 -2 70 8C78 34 92 60 120 76Z"], lines: ["M40 34L48 44L55 33L62 46L69 34L80 42", "M34 58L38 66", "M60 56V68", "M84 58L88 67", "M48 54L50 62", "M73 54L75 62"] },
  },
  boats: {
    plain: { w: 150, h: 42, body: ["M0 6H82L70 38H12Z", "M68 10H150L138 42H80Z"], lines: [] },
    look: { w: 172, h: 44, body: ["M0 0C40 30 124 34 172 4C164 26 130 44 88 44C46 44 14 28 0 0Z"], lines: ["M18 16C60 34 122 34 156 16", "M50 28V38", "M74 31V42", "M98 31V42", "M122 28V38"] },
  },
  people: {
    plain: { w: 78, h: 46, body: ["M2 46V30Q12 18 22 30V46Z", "M28 46V30Q38 18 48 30V46Z", "M54 46V30Q64 18 74 30V46Z", c(12, 12, 8), c(38, 12, 8), c(64, 12, 8)], lines: [] },
    look: { w: 124, h: 44, body: [0, 24, 48, 72].flatMap((x) => [`M${x} 44C${x + 2} 26 ${x + 14} 18 ${x + 28} 22L${x + 26} 44Z`, c(x + 34, 15, 8)]), lines: [] },
  },
  foam: {
    plain: { w: 110, h: 46, body: ["M8 46C-6 34 6 20 20 24C22 4 48 2 54 16C66 2 90 8 88 24C106 20 116 36 102 46Z"], lines: [] },
    look: { w: 134, h: 70, body: ["M0 22C20 2 60 -2 88 8C108 14 124 26 134 42C126 38 122 40 122 48C116 40 110 42 110 52C104 42 96 44 98 56C90 44 82 44 82 54C74 42 64 42 62 52C56 40 46 38 42 46C36 34 24 32 18 38C14 30 8 26 0 22Z"], lines: [c(112, 64, 2), c(96, 68, 2), c(126, 58, 2), "M30 16C54 6 80 12 100 26", "M52 24C70 22 84 28 94 36"] },
  },
  barn: {
    plain: { w: 100, h: 88, body: ["M10 88V36H90V88Z", "M0 38L50 0L100 38Z"], lines: [] },
    look: { w: 100, h: 88, body: ["M10 88V36H90V88Z", "M0 38L50 0L100 38Z", "M36 88V52H64V88Z"], lines: ["M36 52L64 88", "M64 52L36 88"] },
  },
  cow: {
    plain: { w: 96, h: 60, body: ["M12 40V60H20V40Z", "M58 40V60H66V40Z", "M4 28a36 19 0 1 0 72 0a36 19 0 1 0 -72 0Z", c(82, 16, 12)], lines: [] },
    look: { w: 96, h: 60, body: ["M12 40V60H20V40Z", "M58 40V60H66V40Z", "M4 28a36 19 0 1 0 72 0a36 19 0 1 0 -72 0Z", c(82, 16, 12)], solid: [c(24, 24, 7), c(52, 33, 8), c(46, 17, 4)], lines: ["M74 6L70 0", "M90 6L94 0"] },
  },
  sun: {
    plain: { w: 60, h: 60, body: [c(30, 30, 28)], lines: [] },
    look: { w: 104, h: 104, body: [c(52, 52, 28)], lines: [...Array(8)].map((_, i) => { const a = (i * Math.PI) / 4; return `M${(52 + 35 * Math.cos(a)).toFixed(1)} ${(52 + 35 * Math.sin(a)).toFixed(1)}L${(52 + 51 * Math.cos(a)).toFixed(1)} ${(52 + 51 * Math.sin(a)).toFixed(1)}`; }) },
  },
  flowers: {
    plain: { w: 70, h: 42, body: [c(12, 10, 9), c(35, 10, 9), c(58, 10, 9)], lines: ["M12 19V42", "M35 19V42", "M58 19V42"] },
    look: { w: 190, h: 40, body: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => c(10 + i * 24, 9, 7)), lines: [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [`M${10 + i * 24} 16V40`, `M${10 + i * 24} 32l6 -6`]) },
  },
  boys: {
    plain: { w: 74, h: 78, body: ["M8 78L12 34Q20 24 28 34L32 78Z", "M42 78L46 34Q54 24 62 34L66 78Z", c(20, 14, 11), c(54, 14, 11)], lines: [] },
    look: {
      w: 196, h: 86,
      body: [0, 56, 112].flatMap((x) => [`M${x + 18} 30Q${x + 30} 22 ${x + 40} 32L${x + 38} 56H${x + 20}Z`, kid(x + 28, 12, 1.7)]).concat(["M186 30Q176 22 170 34L172 56H188Z", kid(180, 12, 1.7)]),
      lines: [0, 56, 112].flatMap((x) => [`M${x + 23} 56L${x + 8} 72L${x} 68`, `M${x + 35} 56L${x + 48} 70L${x + 46} 86`, `M${x + 40} 36L${x + 74} 38`]).concat(["M175 56L164 72L158 70", "M185 56L192 72L188 86"]),
    },
  },
  school: {
    plain: { w: 120, h: 70, body: ["M8 70V30H112V70Z", "M0 32L24 4H96L120 32Z"], lines: [] },
    look: { w: 120, h: 80, body: ["M78 16V0H90V16Z", "M8 80V40H112V80Z", "M0 42L24 12H96L120 42Z", "M52 80V52H68V80Z", "M22 50H38V66H22Z", "M82 50H98V66H82Z"], lines: ["M30 50V66", "M90 50V66", "M22 58H38", "M82 58H98"] },
  },
  trees: {
    plain: { w: 110, h: 74, body: ["M22 74V50H30V74Z", "M78 74V50H86V74Z", c(26, 28, 25), c(82, 28, 25)], lines: [] },
    look: { w: 210, h: 78, body: ["M0 78C-4 56 8 40 24 42C28 20 56 14 66 30C76 6 108 2 118 24C132 8 162 14 164 34C186 28 210 46 210 78Z"], lines: ["M22 62l8 -8", "M50 50l8 -8", "M62 66l8 -8", "M92 40l8 -8", "M104 62l8 -8", "M136 46l8 -8", "M150 66l8 -8", "M182 58l8 -8"] },
  },
  houses: {
    plain: { w: 130, h: 62, body: ["M6 62V28H56V62Z", "M0 30L31 2L62 30Z", "M74 62V28H124V62Z", "M68 30L99 2L130 30Z"], lines: [] },
    look: { w: 130, h: 66, body: ["M6 66V32H56V66Z", "M74 66V32H124V66Z", "M-2 34Q0 24 31 0Q62 24 64 34Q56 42 48 35Q40 43 31 36Q22 43 14 36Q4 42 -2 34Z", "M66 34Q68 24 99 0Q130 24 132 34Q124 42 116 35Q108 43 99 36Q90 43 82 36Q72 42 66 34Z", "M24 66V48H38V66Z", "M92 66V48H106V66Z"], lines: [] },
  },
  moon: {
    plain: { w: 46, h: 60, body: ["M34 0A30 30 0 1 0 46 52A24 28 0 0 1 34 0Z"], lines: [] },
    look: { w: 64, h: 64, body: [c(32, 32, 31)], lines: [c(22, 24, 5), c(42, 38, 7), c(26, 46, 3)] },
  },
  skaters: {
    plain: { w: 96, h: 58, body: [0, 36, 72].flatMap((x) => [`M${x + 4} 58V28Q${x + 12} 18 ${x + 20} 28V58Z`, c(x + 12, 10, 9)]), lines: [] },
    look: { w: 124, h: 66, body: [0, 44, 88].flatMap((x) => [`M${x + 8} 44V28Q${x + 18} 18 ${x + 28} 28V44Z`, c(x + 18, 10, 9)]), lines: [0, 44, 88].flatMap((x) => [`M${x + 14} 44L${x + 2} 62H${x - 4}`, `M${x + 22} 44L${x + 34} 62H${x + 40}`]) },
  },
  smoke: {
    plain: { w: 30, h: 70, body: [], lines: ["M15 70C2 54 28 44 14 28C4 16 20 10 16 0"] },
    look: { w: 60, h: 92, body: [c(16, 78, 10), c(26, 54, 14), c(40, 22, 19)], lines: [] },
  },
};
const glyphFor = (d, look) => GLYPHS[d.glyph][look ? "look" : "plain"];

/**
 * Where each thing goes on the film. Returns boxes back to front: { id, x, y, w, h, look, guess }.
 * `guess` marks a thing whose place the learner has not given (drawn dashed).
 */
export function layout(work, s) {
  const a = detailOf(work, s.a);
  const b = detailOf(work, s.b);
  if (!a || !b || !s.rel) return [];
  const target = detailOf(work, sizeTarget(s));
  const third = target && target.id !== b.id && target.id !== a.id && s.size ? target : null;
  const size = (d, look, scale) => {
    const g = glyphFor(d, look);
    // Same visual weight for every glyph at scale 1, so "bigger" and "smaller" come only from the learner's words.
    const k = (Math.sqrt(9200 / (g.w * g.h)) * scale);
    return { id: d.id, w: g.w * k, h: g.h * k, look, guess: false };
  };
  const sized = s.size && !third;
  const A = size(a, Boolean(s.look), sized && s.size === "smaller" ? 0.52 : sized && s.size === "bigger" ? 1.25 : third ? 0.8 : 0.95);
  const B = size(b, false, sized && s.size === "bigger" ? 0.6 : third ? 0.8 : 1);
  B.x = -B.w / 2;
  B.y = -B.h;
  const mid = () => { A.x = -A.w / 2; };
  let order = [A, B];
  if (s.rel === "behind") { mid(); if (A.w > B.w) A.x += B.w * 0.12; A.y = B.y - A.h + Math.min(A.h * 0.4, B.h * 0.6); }
  else if (s.rel === "front") { mid(); A.x -= B.w * 0.16; A.y = -Math.min(A.h * 0.4, B.h * 0.6); order = [B, A]; }
  else if (s.rel === "above") { mid(); A.y = B.y - A.h - 16; }
  else if (s.rel === "below") { mid(); A.y = 16; }
  else { const left = s.at === "left"; A.x = left ? B.x - A.w - 22 : B.x + B.w + 22; A.y = -A.h; }
  if (third) {
    const T = size(third, false, s.size === "smaller" ? 1.75 : s.size === "bigger" ? 0.42 : 0.8);
    T.guess = true;
    const left = Math.min(A.x, B.x);
    const right = Math.max(A.x + A.w, B.x + B.w);
    T.x = s.at === "left" ? right + 18 : left - T.w - 18;
    T.y = Math.max(A.y + A.h, 0) - T.h;
    order = [T, ...order];
  }
  // Fit the group on the film, then slide it so the described thing lands left, middle or right as the learner said.
  const M = 16;
  const box = () => ({ l: Math.min(...order.map((o) => o.x)), r: Math.max(...order.map((o) => o.x + o.w)), t: Math.min(...order.map((o) => o.y)), b: Math.max(...order.map((o) => o.y + o.h)) });
  const b0 = box();
  const k = Math.min(third ? 1 : 1.5, (PAPER.w - 2 * M) / (b0.r - b0.l), (PAPER.h - 2 * M) / (b0.b - b0.t));
  for (const o of order) for (const f of ["x", "y", "w", "h"]) o[f] *= k;
  const b1 = box();
  const want = { left: PAPER.w * 0.22, middle: PAPER.w * 0.5, right: PAPER.w * 0.78 }[s.at];
  const center = (PAPER.w - (b1.r - b1.l)) / 2 - b1.l;
  const dx = want === undefined ? center : Math.max(M - b1.l, Math.min(PAPER.w - M - b1.r, want - (A.x + A.w / 2)));
  const dy = (PAPER.h - (b1.b - b1.t)) / 2 - b1.t;
  return order.map((o) => ({ ...o, x: o.x + dx, y: o.y + dy }));
}

/** One thing as raised lines: a soft shadow below each line and a highlight above it, so the line looks pushed up. */
function glyphMarkup(d, o) {
  const g = glyphFor(d, o.look);
  const k = o.w / g.w;
  const sw = (n) => (n / k).toFixed(2);
  const body = g.body.map((x) => `<path d="${x}"/>`).join("");
  const lines = g.lines.map((x) => `<path d="${x}"/>`).join("");
  const solid = (g.solid || []).map((x) => `<path d="${x}" fill="${INK}"/>`).join("");
  const dash = o.guess ? ` stroke-dasharray="${sw(7)} ${sw(6)}"` : "";
  return `<g transform="translate(${o.x.toFixed(1)} ${o.y.toFixed(1)}) scale(${k.toFixed(3)})" stroke-linecap="round" stroke-linejoin="round"><g fill="${FILM}" stroke="#c9c1ae" stroke-width="${sw(5)}" transform="translate(${sw(1.6)} ${sw(2)})">${body}<g fill="none">${lines}</g></g><g fill="${FILM}" stroke="${o.guess ? "#5b6b78" : INK}" stroke-width="${sw(3)}"${dash}>${body}<g fill="none">${lines}</g></g>${solid}</g>`;
}

const dots = (() => {
  let out = "";
  for (let y = 12; y < PAPER.h; y += 12) for (let x = 12; x < PAPER.w; x += 12) out += `<circle cx="${x}" cy="${y}" r=".7"/>`;
  return `<g fill="#ddd6c6">${out}</g>`;
})();

/** The whole drawing. `label` is the same words printed under it. */
export function drawingSVG(work, s, label = "") {
  const body = layout(work, s).map((o) => glyphMarkup(detailOf(work, o.id), o)).join("");
  return surfaceSVG({ ...PAPER, label, body: dots + body, paper: FILM, cls: "am-scene cu-film-svg" });
}

/** A small icon of one thing, for picture choices. Always beside its word. */
export function detailIcon(d) {
  const g = glyphFor(d, true);
  const k = Math.min(84 / g.w, 52 / g.h);
  return surfaceSVG({ w: 96, h: 64, paper: "none", cls: "cu-icon", body: glyphMarkup(d, { look: true, x: (96 - g.w * k) / 2, y: (64 - g.h * k) / 2, w: g.w * k }) });
}
/** A ball and a box showing one position word. */
export function relIcon(rel) {
  const box = (x, y) => `<rect x="${x}" y="${y}" width="28" height="22" rx="2" fill="${FILM}"/>`;
  const ball = (x, y) => `<circle cx="${x}" cy="${y}" r="10" fill="#F2C15B"/>`;
  const m = { above: box(34, 36) + ball(48, 16), below: box(34, 8) + ball(48, 46), beside: box(50, 24) + ball(26, 35), behind: ball(48, 24) + box(34, 26), front: box(34, 18) + ball(44, 40) }[rel];
  return surfaceSVG({ w: 96, h: 64, paper: "none", cls: "cu-icon", body: `<g stroke="${INK}" stroke-width="2.6">${m}</g>` });
}
