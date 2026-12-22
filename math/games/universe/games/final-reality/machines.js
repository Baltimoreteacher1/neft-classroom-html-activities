// The Final Reality — the five machines. Each is drawn in its own 500 × 390 frame and says
// where its controls stand, so what is seen is what is touched. Reads only.

import { glow, PAL, rr } from "../../runtime/art.js";
import { Baker, paint, put, rivet } from "../../runtime/materials.js";
import { crates, num, probes, targetAt, targetText, tiltOf } from "./rules.js";

export const RIG = { w: 500, h: 390 };
const bake = new Baker();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (v) => {
  const k = clamp(v, 0, 1);
  return k * k * (3 - 2 * k);
};

/** Letters never smaller than `L.min` rig units, which is 13 px on the smallest screen. */
export function text(ctx, L, str, x, y, size = 18, color = PAL.cream, align = "center", max) {
  ctx.font = `800 ${Math.max(size, L.min)}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(str, x, y, max);
}

/** A block of one material, painted once. */
function block(ctx, key, kind, x, y, w, h, o = {}) {
  const pad = 10;
  const s = bake.get(`${key}:${w}x${h}`, w + pad * 2, h + pad * 2, (g) => {
    paint(g, kind, (c) => rr(c, pad, pad, w, h, o.r ?? 10), pad, pad, w, h, { drop: 4, ...o });
    if (o.rivets)
      for (const [rx, ry] of [
        [9, 9],
        [w - 9, 9],
        [9, h - 9],
        [w - 9, h - 9],
      ])
        rivet(g, pad + rx, pad + ry);
  });
  put(ctx, s, x - pad, y - pad);
}

function sign(ctx, L, str, cx, cy, w, h = 30, size = 17, edge = "#c9932f") {
  ctx.fillStyle = "rgba(6,27,39,.94)";
  rr(ctx, cx - w / 2, cy - h / 2, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, L, str, cx, cy + 1, size, "#ffe9b8", "center", w - 10);
}

// ---------- the controls, shared ----------
/** A brass drum: the upper half turns it up, the lower half down; dragging rolls it. */
function wheel(ctx, L, c, value, label) {
  const x = c.x - c.w / 2;
  const y = c.y - c.h / 2;
  block(ctx, "wheel", "brass", x, y, c.w, c.h, { r: 16, rivets: false });
  ctx.fillStyle = "#061b27";
  rr(ctx, x + 6, c.y - 25, c.w - 12, 50, 8);
  ctx.fill();
  text(ctx, L, value, c.x, c.y + 2, 30, "#ffe9b8", "center", c.w - 16);
  ctx.fillStyle = "#1b2b22";
  for (const d of [-1, 1]) {
    const ay = c.y + d * (c.h / 2 - 16);
    ctx.beginPath();
    ctx.moveTo(c.x - 13, ay - d * 5);
    ctx.lineTo(c.x + 13, ay - d * 5);
    ctx.lineTo(c.x, ay + d * 7);
    ctx.fill();
  }
  if (label) sign(ctx, L, label, c.x, y - 18, c.labelW || Math.max(c.w + 20, 110), 28, 15);
}

function button(ctx, L, c, label, kind = "enamel", tone = "#c4772e") {
  const x = c.x - c.w / 2;
  const y = c.y - c.h / 2;
  block(ctx, `btn${tone}`, kind, x, y, c.w, c.h, { r: 14, tone });
  text(ctx, L, label, c.x, c.y + 1, 20, "#fffaf0", "center", c.w - 14);
}

export const HINT = { id: "hint", type: "button", x: 40, y: 356, w: 72, h: 64 };
const go = () => ({ id: "go", type: "button", x: 426, y: 356, w: 136, h: 64 });

// ---------- ring 1: the housing ----------
const U = 30;
// Far enough left that the longest housing's grip stops short of the lever.
const BASE = { x: 168, y: 348 };
const grip = (s, h) => ({ x: BASE.x + s.l * U + 34, y: BASE.y - h * U });

const structure = {
  controls(s, d) {
    const g = grip(s, d.h);
    return [{ id: "h", type: "grip", x: g.x, y: g.y - 4, w: 66, h: 62, unit: U / 2 }, go(), HINT];
  },
  draw(ctx, L, s, d, v) {
    const h = v.show ? v.action.h : d.h;
    const need = s.volume / (s.l * s.w);
    const fill = v.show ? Math.min(need, h) * ease((v.p - 0.08) / 0.55) : 0;
    const dx = s.w * 15;
    const dy = -s.w * 9;
    const x0 = BASE.x;
    const x1 = x0 + s.l * U;
    const at = (z) => BASE.y - z * U;
    const quad = (pts, style) => {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = style;
      ctx.fill();
    };
    // The tank of energy, with exactly what the core needs.
    block(ctx, "tank", "glass", 30, 80, 100, 190, { r: 20 });
    const left = v.show ? 1 - fill / need : 1;
    ctx.fillStyle = "rgba(111,227,216,.75)";
    rr(ctx, 38, 262 - 172 * left, 84, Math.max(0, 172 * left), 14);
    ctx.fill();
    block(ctx, "tankcap", "brass", 24, 62, 112, 24, {});
    sign(ctx, L, v.t("tank", { v: num(s.volume) }), 92, 40, 170, 32, 17, PAL.tealGlow);
    // Base tiles: one square for each square unit.
    quad(
      [
        [x0, BASE.y],
        [x1, BASE.y],
        [x1 + dx, BASE.y + dy],
        [x0 + dx, BASE.y + dy],
      ],
      "#2d5a60",
    );
    ctx.strokeStyle = "rgba(244,236,216,.55)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i <= s.l; i++) {
      ctx.moveTo(x0 + i * U, BASE.y);
      ctx.lineTo(x0 + i * U + dx, BASE.y + dy);
    }
    for (let j = 0; j <= s.w; j++) {
      ctx.moveTo(x0 + (j / s.w) * dx, BASE.y + (j / s.w) * dy);
      ctx.lineTo(x1 + (j / s.w) * dx, BASE.y + (j / s.w) * dy);
    }
    ctx.stroke();
    if (fill > 0) {
      const y = at(fill);
      quad(
        [
          [x0, BASE.y],
          [x1, BASE.y],
          [x1, y],
          [x0, y],
        ],
        "rgba(111,227,216,.6)",
      );
      quad(
        [
          [x1, BASE.y],
          [x1 + dx, BASE.y + dy],
          [x1 + dx, y + dy],
          [x1, y],
        ],
        "rgba(31,166,162,.7)",
      );
      quad(
        [
          [x0, y],
          [x1, y],
          [x1 + dx, y + dy],
          [x0 + dx, y + dy],
        ],
        "rgba(190,255,244,.75)",
      );
    }
    // Glass walls and the lid the student lifts.
    const top = at(h);
    ctx.strokeStyle = "rgba(230,250,255,.85)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (const [x, y] of [
      [x0, 0],
      [x1, 0],
      [x1 + dx, dy],
      [x0 + dx, dy],
    ]) {
      ctx.moveTo(x, BASE.y + y);
      ctx.lineTo(x, top + y);
    }
    ctx.stroke();
    quad(
      [
        [x0, top],
        [x1, top],
        [x1 + dx, top + dy],
        [x0 + dx, top + dy],
      ],
      v.ok && v.p > 0.65 ? "rgba(123,220,143,.85)" : "rgba(233,198,122,.5)",
    );
    ctx.strokeStyle = "#f2b84b";
    ctx.stroke();
    if (v.show && !v.ok && v.p > 0.62) {
      if (need > h) {
        // More energy than room: it pours over the lid's edges.
        ctx.fillStyle = "rgba(111,227,216,.85)";
        for (let i = 0; i < 16; i++) {
          const k = (i * 0.137 + v.p * 3) % 1;
          const side = i % 2 ? x1 + 4 + k * 22 : x0 - 4 - k * 22;
          ctx.beginPath();
          ctx.arc(side, top + k * k * (BASE.y - top), 4.5, 0, 7);
          ctx.fill();
        }
      } else {
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = PAL.warn;
        ctx.strokeRect(x0 + 4, top + 3, x1 - x0 - 8, (h - need) * U - 6);
        ctx.setLineDash([]);
      }
    }
    // Left of the grip, which sits past the box's front corner.
    sign(ctx, L, v.t("length", { n: num(s.l) }), Math.min((x0 + x1) / 2, x1 - 62), BASE.y + 24, 110, 28, 15);
    sign(ctx, L, v.t("width", { n: num(s.w) }), x0 - 60, BASE.y - 46, 104, 28, 15);
    const g = grip(s, h);
    ctx.strokeStyle = "#f2b84b";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x1, top);
    ctx.lineTo(g.x - 24, top);
    ctx.stroke();
    block(ctx, "grip", "brass", g.x - 26, g.y - 22, 52, 44, { r: 12 });
    text(ctx, L, "⇕", g.x, g.y, 24, "#26180a");
    sign(ctx, L, `${v.t("height")} ${num(h)}`, g.x + 80, clamp(g.y, 70, 290), 100, 30, 15);
  },
};

// ---------- ring 2: the conduit ----------
function pipe(ctx, key, y, tone) {
  block(ctx, key, "enamel", 20, y - 28, 460, 56, { r: 28, tone, round: "y" });
  for (const x of [20, 452]) block(ctx, "flange", "brass", x, y - 36, 28, 72, { r: 6 });
}

const power = {
  controls() {
    return [
      { id: "a", type: "wheel", x: 150, y: 206, w: 86, h: 118, labelW: 86 },
      { id: "b", type: "wheel", x: 320, y: 206, w: 86, h: 118, labelW: 86 },
      go(),
      HINT,
    ];
  },
  draw(ctx, L, s, d, v) {
    const a = v.show ? v.action.a : d.a;
    const b = v.show ? v.action.b : d.b;
    pipe(ctx, "enginepipe", 56, "#a84f31");
    sign(ctx, L, `${v.t("engine")}:  ${targetText(s)}`, 250, 56, 300, 46, 25, PAL.terra);
    pipe(ctx, "mypipe", 206, "#1f6f70");
    const [wa, wb] = this.controls();
    wheel(ctx, L, wa, a === null ? "▢" : String(a));
    wheel(ctx, L, wb, b === null ? "▢" : String(b));
    sign(ctx, L, "x", 217, 206, 40, 46, 30);
    text(ctx, L, "+", 255, 206, 34);
    sign(ctx, L, v.t("yours"), 420, 206, 92, 34, 17, PAL.tealGlow);
    if (v.show && a !== null) {
      probes(s, a, b).forEach((x, i) => {
        if (v.p < 0.15 + i * 0.25) return;
        const want = targetAt(s, x);
        const got = a * x + b;
        const y = 286 + i * 36;
        sign(
          ctx,
          L,
          `${v.t("probe", { x })}:  ${v.t("engine")} ${want}  ${want === got ? "=" : "≠"}  ${v.t("yours")} ${got}`,
          215,
          y,
          270,
          32,
          17,
          want === got ? PAL.ok : PAL.warn,
        );
      });
    }
  },
};

// ---------- ring 3: the shuttle ----------
const DOCK = 40;
const GATE = 420;
function ship(ctx, x, y, tone, ghost) {
  ctx.save();
  ctx.translate(x, y);
  if (ghost) ctx.globalAlpha = 0.75;
  ctx.fillStyle = tone;
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.quadraticCurveTo(10, -20, -26, -14);
  ctx.lineTo(-26, 14);
  ctx.quadraticCurveTo(10, 20, 34, 0);
  ctx.fill();
  ctx.fillStyle = "#061b27";
  ctx.beginPath();
  ctx.arc(8, -2, 7, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#f2b84b";
  ctx.fillRect(-34, -9, 8, 18);
  ctx.restore();
}

const transport = {
  controls() {
    return [
      { id: "r", type: "wheel", x: 125, y: 318, w: 86, h: 106, labelW: 170, step: 0.5 },
      { id: "T", type: "wheel", x: 312, y: 318, w: 86, h: 106, labelW: 200 },
      go(),
      HINT,
    ];
  },
  draw(ctx, L, s, d, v) {
    const r = v.show ? v.action.r : d.r;
    const T = v.show ? v.action.T : d.T;
    sign(ctx, L, v.t("log", { d: num(s.d), t: num(s.t) }), 250, 24, 400, 38, 21, PAL.terra);
    block(ctx, "rail", "metal", 14, 148, 472, 18, { r: 6 });
    block(ctx, "rail2", "metal", 14, 112, 472, 8, { r: 4 });
    const tau = v.show ? Math.min(1, v.p / 0.7) * T : 0;
    const where = (rate) => DOCK + ((rate * tau) / s.far) * (GATE - DOCK);
    const open = v.show && v.p >= 0.7;
    // The gate at the far mark.
    block(ctx, "post", "stone", GATE + 36, 62, 22, 104, { r: 4 });
    ctx.fillStyle = v.ok && open ? "rgba(123,220,143,.5)" : "rgba(217,115,78,.8)";
    if (!open) ctx.fillRect(GATE + 30, 68, 8, 92);
    else ctx.fillRect(GATE + 30, 68, 8, 16);
    sign(ctx, L, v.t("miles", { n: num(s.far) }), GATE + 30, 188, 90, 30, 17);
    sign(ctx, L, v.t("miles", { n: 0 }), DOCK + 6, 188, 76, 30, 17);
    if (v.show) {
      ship(ctx, Math.min(470, where(s.d / s.t)), 96, "#d9734e", true);
      sign(ctx, L, v.t("them"), 90, 66, 130, 26, 15, PAL.terra);
      sign(ctx, L, v.t("minute", { n: num(Math.round(tau * 10) / 10) }), 250, 216, 150, 30, 18);
    }
    const x = Math.min(472, where(r || 0));
    ship(ctx, x, 132, "#1fa6a2");
    if (v.show && !v.ok && open) glow(ctx, x, 132, 44, "rgba(242,180,90,.9)", 0.6);
    const [wr, wt] = this.controls();
    wheel(ctx, L, wr, r === null ? "▢" : num(r), v.t("rate"));
    wheel(ctx, L, wt, T === null ? "▢" : num(T), v.t("gate"));
  },
};

// ---------- ring 4: the barrier ----------
const LINE = { x0: 24, x1: 476, y: 282 };
export const lineX = (s, k) =>
  LINE.x0 + ((k - s.line[0]) / (s.line[1] - s.line[0])) * (LINE.x1 - LINE.x0);
export const lineK = (s, x) =>
  clamp(
    Math.round(s.line[0] + ((x - LINE.x0) / (LINE.x1 - LINE.x0)) * (s.line[1] - s.line[0])),
    s.line[0],
    s.line[1],
  );
const HEIGHT = [46, 124];
const symOf = (p) => (p.dir > 0 ? (p.dot ? "≥" : ">") : p.dot ? "≤" : "<");

const barrier = {
  controls(s, d) {
    return [
      ...d.posts.flatMap((p, i) => {
        const x = lineX(s, p.k);
        return [
          { id: `p${i}`, type: "post", x, y: HEIGHT[i], w: 66, h: 66, tap: `d${i}` },
          { id: `w${i}`, type: "button", x: x > 380 ? x - 72 : x + 72, y: HEIGHT[i], w: 66, h: 62 },
        ];
      }),
      go(),
      HINT,
    ];
  },
  draw(ctx, L, s, d, v) {
    const posts = v.show
      ? v.action.rules.map((r) => ({
          k: r.k,
          dir: ">≥".includes(r.sym) ? 1 : -1,
          dot: "≥≤".includes(r.sym) ? 1 : 0,
        }))
      : d.posts;
    const tone = ["#6fe3d8", "#f2b84b"];
    block(ctx, "bar", "metal", LINE.x0 - 14, LINE.y - 6, LINE.x1 - LINE.x0 + 28, 14, { r: 6 });
    for (let k = s.line[0]; k <= s.line[1]; k++) {
      const x = lineX(s, k);
      ctx.fillStyle = PAL.cream;
      ctx.fillRect(x - 1, LINE.y - 8, 2, 18);
      text(ctx, L, num(k), x, LINE.y + 24, 15);
    }
    posts.forEach((p, i) => {
      const x = lineX(s, p.k);
      const y = HEIGHT[i];
      ctx.strokeStyle = tone[i];
      ctx.lineWidth = 3;
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.moveTo(x, y + 30);
      ctx.lineTo(x, LINE.y - 8);
      ctx.stroke();
      ctx.setLineDash([]);
      if (p.dir) {
        ctx.lineWidth = 10;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(x + p.dir * 30, y);
        ctx.lineTo(p.dir > 0 ? LINE.x1 + 14 : LINE.x0 - 14, y);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    });
    posts.forEach((p, i) => {
      const x = lineX(s, p.k);
      const y = HEIGHT[i];
      block(ctx, "knob", "brass", x - 29, y - 29, 58, 58, { r: 29 });
      ctx.beginPath();
      ctx.arc(x, y, 15, 0, 7);
      ctx.fillStyle = p.dot === 1 ? "#061b27" : "#fffaf0";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#061b27";
      ctx.stroke();
      if (p.dot === null) text(ctx, L, "?", x, y + 1, 20, "#061b27");
      const wx = x > 380 ? x - 72 : x + 72;
      block(ctx, `arrow${i}`, "enamel", wx - 28, y - 24, 56, 48, {
        r: 12,
        tone: i ? "#a8741f" : "#1f7a78",
      });
      text(ctx, L, p.dir > 0 ? "▶" : p.dir < 0 ? "◀" : "◀▶", wx, y + 1, 22);
      if (p.dir && p.dot !== null)
        sign(ctx, L, `x ${symOf(p)} ${num(p.k)}`, clamp(x, 56, 444), y + 46, 96, 28, 17, tone[i]);
    });
    // The codes waiting on the line, on two rows so close ones stay readable.
    s.codes.forEach((c, i) => {
      let x = lineX(s, c);
      let y = i % 2 ? 214 : 257;
      let mark = "";
      if (v.show && v.p > 0.12 + i * 0.09) {
        const mine = v.action.rules.every((r) => cmp(r, c));
        const want = s.want.every((r) => cmp(r, c));
        const k = ease((v.p - 0.12 - i * 0.09) / 0.12);
        if (mine) y -= k * 16;
        mark = mine === want ? (mine ? "✓" : "–") : "!";
        if (mine !== want) x += Math.sin(v.p * 90) * 3;
      }
      const wide = String(c).length > 2 ? 44 : 34;
      sign(
        ctx,
        L,
        num(c),
        x,
        y,
        wide,
        27,
        16,
        mark === "!" ? PAL.warn : mark === "✓" ? PAL.ok : "#7ba7b5",
      );
      if (mark) text(ctx, L, mark, x, y - 23, 20, mark === "!" ? PAL.warn : PAL.ok);
    });
  },
};
const cmp = (r, v) =>
  r.sym === "<" ? v < r.k : r.sym === "≤" ? v <= r.k : r.sym === ">" ? v > r.k : v >= r.k;

// ---------- ring 5: the balance lock ----------
function balloons(ctx, x, y) {
  for (const k of [0, 1]) {
    ctx.strokeStyle = PAL.cream;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + k * 18, y);
    ctx.lineTo(x + k * 18, y - 40 - k * 8);
    ctx.stroke();
    ctx.fillStyle = "#d9734e";
    ctx.beginPath();
    ctx.ellipse(x + k * 18, y - 52 - k * 8, 11, 14, 0, 0, 7);
    ctx.fill();
  }
}
export const PAN = { L: 112, R: 388 };
const shutdown = {
  controls() {
    return [
      { id: "L", type: "button", x: PAN.L, y: 145, w: 176, h: 108 },
      { id: "B", type: "button", x: 250, y: 46, w: 96, h: 64 },
      { id: "R", type: "button", x: PAN.R, y: 145, w: 176, h: 108 },
      { id: "tool", type: "button", x: 62, y: 296, w: 112, h: 66 },
      { id: "k", type: "wheel", x: 162, y: 308, w: 76, h: 108 },
      { id: "x", type: "wheel", x: 290, y: 322, w: 82, h: 104, labelW: 156 },
      { id: "hint", type: "button", x: 426, y: 270, w: 72, h: 60 },
      { id: "go", type: "button", x: 426, y: 350, w: 136, h: 64 },
    ];
  },
  draw(ctx, L, s, d, v) {
    const eq = s.eq;
    const den = eq.d || 1;
    const x = v.show && !v.move ? v.action.x : d.x;
    const tilt = !v.show || (v.move && v.ok) ? 0 : tiltOf(s, v.move ? v.action : { type: "open", x });
    const swing = v.show
      ? tilt * 0.09 * ease(v.p * 3) * (v.move && v.p > 0.7 ? ease((1 - v.p) / 0.3) : 1)
      : 0;
    block(ctx, "stem", "brass", 238, 66, 24, 146, { r: 8 });
    const arm = (side) => ({ x: side, y: 74 + (side - 250) * swing });
    ctx.strokeStyle = "#c9932f";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(PAN.L, arm(PAN.L).y);
    ctx.lineTo(PAN.R, arm(PAN.R).y);
    ctx.stroke();
    for (const side of [PAN.L, PAN.R]) {
      const top = arm(side).y;
      const y = 170 + (side - 250) * swing;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(side - 80, y);
      ctx.lineTo(side, top);
      ctx.lineTo(side + 80, y);
      ctx.stroke();
      block(ctx, "pan", "brass", side - 90, y, 180, 20, { r: 9 });
      if (side === PAN.L) {
        // One crate for each x, and the part of a crate that a split leaves.
        const { full, part } = crates(eq);
        for (let i = 0; i < full + (part ? 1 : 0); i++) {
          const wide = i < full ? 24 : Math.max(6, Math.round(24 * part));
          block(ctx, "crate", "wood", side - 78 + (i % 5) * 27, y - 26 - Math.floor(i / 5) * 27, wide, 24, {
            r: 3,
            plank: 8,
            tone: "#a06a3c",
            drop: 2,
          });
        }
        const b = eq.b / den;
        if (b > 0) {
          block(ctx, "weight", "metal", side + 54, y - 34, 34, 34, { r: 5 });
        } else if (b < 0) balloons(ctx, side + 62, y);
        sign(ctx, L, leftOf(eq), side, y + 38, 170, 32, 22, PAL.tealGlow);
      } else {
        // What the right pan really holds: a weight, balloons when below zero, or nothing.
        if (eq.c > 0) block(ctx, "sum", "metal", side - 66, y - 40, 132, 40, { r: 8 });
        else if (eq.c < 0) balloons(ctx, side - 9, y);
        sign(ctx, L, s.rhs.replaceAll("-", "−"), side, y + 38, 170, 32, 22, PAL.tealGlow);
      }
    }
    const list = this.controls();
    const at = (id) => list.find((c) => c.id === id);
    button(ctx, L, at("B"), v.t("bothSides"), "brass", "#b98a3c");
    // Which pans the tool can be set on.
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = "rgba(244,236,216,.45)";
    ctx.lineWidth = 2;
    for (const id of ["L", "R"]) {
      const c = at(id);
      rr(ctx, c.x - c.w / 2, c.y - c.h / 2 + 6, c.w, c.h - 18, 14);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    button(ctx, L, at("tool"), v.t(d.tool), "metal", "#41616e");
    wheel(ctx, L, at("k"), d.k === null ? "▢" : String(d.k));
    wheel(ctx, L, at("x"), x === null ? "▢" : num(x), v.t("holds"));
  },
};
const leftOf = (eq) => {
  const d = eq.d || 1;
  const frac = (n) => {
    let [a, b] = [Math.abs(n), d];
    while (b) [a, b] = [b, a % b];
    const t = d / a;
    return t === 1 ? `${Math.abs(n) / a}` : `${Math.abs(n) / a}/${t}`;
  };
  const a = frac(eq.a);
  return `${a === "1" ? "" : a.includes("/") ? `(${a})` : a}x${eq.b ? ` ${eq.b > 0 ? "+" : "−"} ${frac(eq.b)}` : ""}`;
};

export const MACHINES = { structure, power, transport, barrier, shutdown };

/** The hint lamp and the lever that lets go, the same on every machine. */
export function commons(ctx, L, list, v, kind) {
  const hint = list.find((c) => c.id === "hint");
  const lever = list.find((c) => c.id === "go");
  button(ctx, L, hint, v.t("hint"), "enamel", "#1f6f70");
  const word = { structure: "charge", power: "flow", transport: "launch", barrier: "raise", shutdown: "unlock" }[kind];
  button(ctx, L, lever, v.t(word), "enamel", "#b96a24");
}
