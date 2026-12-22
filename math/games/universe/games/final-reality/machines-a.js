// The Final Reality — the machines of units 2 to 5: towers, gears, a tank, a cube house and a sail.
//
// Every machine lives in one 600 x 440 space with its deck at y = 404 and answers four things:
//   spots(k, v, out)   where its knobs are     pull(k, v, i, x, y)  the value under the finger
//   labels(k, say)     its words               draw(ctx, k, v, p, L)
// p: { set, t, now, calm, grab, j } — `set` before the lever, `t` seconds after it.
// After the lever everything is drawn from the student's own number, never from the right one.

import { put } from "../../runtime/materials.js";
import { block, C, clamp01, disc, gear, hollow, INK, knob, line, part, rr, sign, solid, words } from "./kit.js";
import { answer } from "./math.js";

const BASE = 396;
const spot = (out, i, x, y, s = 46) => {
  const o = (out[i] ||= { id: "", x: 0, y: 0, w: 0, h: 0 });
  o.x = x - s / 2;
  o.y = y - s / 2;
  o.w = o.h = s;
  return out;
};

// ---------- unit 2: towers and a level beam ----------
const S = 26;
const BW = 56;
const pierX = (n, i) => 345 + (i - (n - 1) / 2) * Math.min(98, 430 / n);
const plan = { k: null, v: -1, list: [], left: 0 };
/** Which block moves where when the beam comes down at `level`. */
function flight(k, v) {
  if (plan.k === k && plan.v === v[0]) return plan;
  const mean = k.kind === "mean";
  const h = mean ? k.h : [...k.h, v[0]];
  const level = mean ? v[0] : k.m;
  const gaps = [];
  h.forEach((n, i) => {
    for (let r = n; r < level; r++) gaps.push([i, r]);
  });
  gaps.sort((a, b) => a[1] - b[1]);
  plan.list = [];
  plan.left = 0;
  h.forEach((n, i) => {
    for (let r = n - 1; r >= level; r--) {
      const g = gaps.shift();
      plan.list.push({ i, r, to: g ? g[0] : -1, row: g ? g[1] : 0, slot: g ? 0 : plan.left++ });
    }
  });
  plan.gaps = gaps;
  plan.k = k;
  plan.v = v[0];
  plan.h = h;
  plan.level = level;
  return plan;
}
const TOWER_TONES = ["#d9734e", "#e2a13f", "#c65f45", "#e8b765", "#d08152"];
export const towers = {
  spots: (k, v, out) => (k.kind === "mean" ? spot(out, 0, 572, BASE - v[0] * S) : spot(out, 0, pierX(k.h.length + 1, k.h.length), BASE - v[0] * S - 22)),
  pull: (k, _v, _i, _x, y) => (BASE - y - (k.kind === "mean" ? 0 : 22)) / S,
  labels: (_k, say) => ({ beam: say("lBeam") }),
  draw(ctx, k, v, p, L) {
    const mean = k.kind === "mean";
    const n = k.h.length + (mean ? 0 : 1);
    const f = p.set ? null : flight(k, v);
    const level = mean ? v[0] : k.m;
    const y = BASE - level * S;
    for (let i = 0; i < n; i++) {
      const x = pierX(n, i);
      const own = !mean && i === n - 1;
      const h = own ? v[0] : k.h[i];
      solid(ctx, x - BW / 2 - 8, BASE, BW + 16, 12, 4, C.wood, "rgba(255,226,170,.4)");
      const img = own ? block("stone", "#35b0a8", BW, S) : block("stone", TOWER_TONES[i % 5], BW, S);
      const rows = p.set ? h : Math.min(h, level);
      for (let r = 0; r < rows; r++) put(ctx, img, x - BW / 2 - 2, BASE - (r + 1) * S - 2);
    }
    if (f) {
      for (const [i, r] of f.gaps) if (part(p, 1.3, 1.7) > 0.4) hollow(ctx, pierX(n, i) - BW / 2 + 3, BASE - (r + 1) * S + 3, BW - 6, S - 6);
      const m = f.list.length;
      f.list.forEach((b, q) => {
        const u = part(p, 0.35 + (0.7 * q) / Math.max(1, m), 0.95 + (0.8 * q) / Math.max(1, m));
        const x0 = pierX(n, b.i);
        const y0 = BASE - (b.r + 1) * S;
        // Blocks with no gap to fall into stay on the beam, in rows, to be counted.
        const x1 = b.to < 0 ? 160 + (b.slot % 6) * (BW + 6) + BW / 2 : pierX(n, b.to);
        const y1 = b.to < 0 ? y - 8 - (Math.floor(b.slot / 6) + 1) * S : BASE - (b.row + 1) * S;
        const own = !mean && b.i === n - 1;
        const img = own ? block("stone", "#35b0a8", BW, S) : block("stone", TOWER_TONES[b.i % 5], BW, S);
        put(ctx, img, x0 + (x1 - x0) * u - BW / 2 - 2, y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 46 - 2);
      });
    }
    // The beam: a brass bar with a bubble level in it. With gaps under it, it cannot rest.
    const sag = p.set || p.j.off <= 0 ? 0 : Math.min(6, p.j.off) * 0.006 * part(p, 1.4, 1.8);
    ctx.save();
    ctx.translate(345, y);
    ctx.rotate(sag);
    solid(ctx, -225, -7, 450, 13, 6, C.gold, C.goldLt);
    solid(ctx, -26, -5, 52, 9, 4, "#d8f3ea", null, 1.6);
    disc(ctx, sag * -300, -0.5, 4.5, C.teal, 1.4);
    ctx.restore();
    if (p.set)
      for (let i = 0; i < n; i++) {
        const own = !mean && i === n - 1;
        const h = own ? v[0] : k.h[i];
        const ty = BASE - h * S;
        words(ctx, String(h), pierX(n, i) + (own ? 48 : 0), own ? ty + 4 : Math.abs(ty - 18 - y) < 18 && h !== level ? ty + 15 : ty - 20, 26);
      }
    // The beam's height moves to its other end once the lever has swung down past this one.
    sign(ctx, String(level), p.set ? 136 : 562, y - 1, 24, mean ? C.goldLt : "#fff3d8");
    if (!mean) words(ctx, L.beam, 345, Math.min(y - 24, BASE - 60), 19);
    if (mean) knob(ctx, 572, y, "y", p);
    else knob(ctx, pierX(n, n - 1), BASE - v[0] * S - 22, "y", p);
  },
};

// ---------- unit 3: two gears ----------
/** Pitch radius of one tooth: as large as both gears still stand on the deck. */
const pitch = (k) => Math.min(6.4, 200 / (k.n + answer(k)[0]));
const AY = 282;
const HX = 452;
const HY = 166;
const TONE = [[C.gold, C.goldLt, C.goldDk], [C.teal, C.tealLt, C.tealDk]];
export const gears = {
  spots: (k, v, out) => spot(out, 0, HX + (v[0] * pitch(k) + 12) * 0.77, HY + (v[0] * pitch(k) + 12) * 0.64),
  pull: (k, _v, _i, x, y) => (Math.hypot(x - HX, y - HY) - 12) / pitch(k),
  labels: (k, say) => ({ gold: say("lGold"), teal: say("lTeal"), pair: `${k.p[0]} : ${k.p[1]}` }),
  draw(ctx, k, v, p, L) {
    const M = pitch(k);
    const need = answer(k)[0];
    const d = (k.n + need) * M;
    const ax = 318 - d / 2;
    const bx = ax + d;
    const mineT = TONE[1 - k.know];
    const fixed = TONE[k.know];
    // The pattern: a small pair that always meshes.
    solid(ctx, 116, 14, 196, 132, 12, C.cream);
    const s = 2.7;
    const [g0, g1] = k.p;
    const px = 214 - ((g0 + g1) * s) / 2;
    const spin = p.calm ? 0 : p.now * 0.5;
    gear(ctx, px + ((g0 - g0) * s) / 2, 58, g0, s, spin, ...TONE[0]);
    gear(ctx, px + (g0 + g1) * s, 58, g1, s, Math.PI + Math.PI / g1 - (spin * g0) / g1, ...TONE[1]);
    words(ctx, L.pair, 214, 108, 25, INK, "center", null);
    words(ctx, L.gold, 122, 130, 17, C.goldDk, "left", null);
    words(ctx, L.teal, 306, 130, 17, C.tealDk, "right", null);
    // Posts. The second post stays under its shutter until the lever goes down.
    const open = part(p, 0.1, 0.45);
    solid(ctx, ax - 9, AY, 18, 120, 4, C.wood);
    if (!p.set) solid(ctx, bx - 9, AY, 18, 120, 4, C.wood);
    const down = part(p, 0.4, 0.95);
    // Too many teeth and the gear cannot sit down: it rides up on the other one.
    const reach = (k.n + v[0]) * M;
    const rise = v[0] > need ? Math.sqrt(reach * reach - d * d) : 0;
    const x = HX + (bx - HX) * down;
    const y = HY + (AY - rise - HY) * down;
    const go = p.set ? 0 : p.calm ? 0 : Math.max(0, p.t - 1);
    const jam = !p.set && v[0] > need;
    const turn = jam ? Math.sin(go * 30) * 0.02 * clamp01(2.4 - go) : go * 1.1;
    gear(ctx, ax, AY, k.n, M, turn, ...fixed);
    disc(ctx, ax, AY, 8, C.cream);
    if (open < 1) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(100, 200, 500, 198);
      ctx.clip();
      solid(ctx, ax + k.n * M + 12, 252 + open * 160, 590 - ax - k.n * M - 12, 152, 10, "#6fa79c", "rgba(255,250,232,.5)");
      for (let q = 0; q < 4; q++) line(ctx, ax + k.n * M + 26, 282 + q * 30 + open * 160, 576, 282 + q * 30 + open * 160, "rgba(22,50,74,.35)", 2);
      ctx.restore();
    }
    line(ctx, x, 0, x, y - v[0] * M * 0.2, INK, 3);
    const mate = v[0] === need ? Math.PI + Math.PI / v[0] - (turn * k.n) / v[0] : jam ? -turn * 1.4 : 0;
    gear(ctx, x, y, v[0], M, mate, ...mineT);
    disc(ctx, x, y, 8, C.cream);
    sign(ctx, String(k.n), ax, AY + 34 < 380 ? AY - k.n * M - 26 : AY, 24, k.know ? C.tealLt : C.goldLt);
    if (!p.set && v[0] < need && down === 1) {
      line(ctx, ax + k.n * M + 5, AY, bx - v[0] * M - 5, AY, C.bad, 4);
      line(ctx, ax + k.n * M + 5, AY - 14, ax + k.n * M + 5, AY + 14, C.bad, 4);
      line(ctx, bx - v[0] * M - 5, AY - 14, bx - v[0] * M - 5, AY + 14, C.bad, 4);
    }
    sign(ctx, String(v[0]), x, p.set ? y : y - v[0] * M - 26, 24, k.know ? C.goldLt : C.tealLt);
    const r = v[0] * M + 12;
    knob(ctx, HX + r * 0.77, HY + r * 0.64, "xy", p);
  },
};

// ---------- unit 4: a jug and a glass tank ----------
const T = { x: 340, y: 62, w: 184, h: 326 };
const J = { x: 130, y: 176, w: 104, h: 210 };
/** Water with a moving top, a light line and bubbles. */
function water(ctx, x, base, w, h, p, still) {
  if (h <= 0.5) return;
  const top = base - h;
  ctx.fillStyle = C.water;
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.lineTo(x, top);
  for (let q = 0; q <= 8; q++) ctx.lineTo(x + (w * q) / 8, top + (still || p.calm ? 0 : Math.sin(p.now * 3 + q * 1.1) * 2));
  ctx.lineTo(x + w, base);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = C.waterLt;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let q = 0; q <= 8; q++) ctx.lineTo(x + (w * q) / 8, top + 2 + (still || p.calm ? 0 : Math.sin(p.now * 3 + q * 1.1) * 2));
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.28)";
  ctx.fillRect(x + w * 0.1, top + 6, w * 0.08, Math.max(0, h - 12));
}
function vessel(ctx, b) {
  ctx.fillStyle = C.glass;
  rr(ctx, b.x, b.y, b.w, b.h, 8);
  ctx.fill();
}
function rim(ctx, b) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(b.x, b.y + b.h);
  ctx.lineTo(b.x + b.w, b.y + b.h);
  ctx.lineTo(b.x + b.w, b.y);
  ctx.stroke();
  solid(ctx, b.x - 7, b.y + b.h - 4, b.w + 14, 14, 5, C.gold, C.goldLt);
  solid(ctx, b.x - 6, b.y - 6, b.w + 12, 10, 5, C.gold, C.goldLt);
}
export const tank = {
  spots: (k, v, out) => (k.kind === "fill" ? spot(out, 0, J.x + J.w + 14, J.y + J.h - (v[0] / k.W) * J.h) : spot(out, 0, T.x + T.w + 26, T.y + T.h * (1 - v[0] / 100))),
  pull: (k, _v, _i, _x, y) => (k.kind === "fill" ? ((J.y + J.h - y) / J.h) * k.W : ((T.y + T.h - y) / T.h) * 100),
  labels: (k, say) => ({ W: say("lLitres", { n: k.W }), zero: say("lLitres", { n: 0 }), g: k.g === undefined ? "" : say("lLitres", { n: k.g }), v: (n) => say("lLitres", { n }), empty: k.empty ? say("lEmpty", { p: k.p }) : "", full: "100%" }),
  draw(ctx, k, v, p, L) {
    const fill = k.kind === "fill";
    const amount = fill ? v[0] : k.g;
    const flow = part(p, 0.4, 1.5);
    // The pipe between them, with its valve.
    solid(ctx, J.x + J.w - 8, 360, T.x - J.x - J.w + 16, 18, 6, "#b9683f", "rgba(255,220,180,.5)");
    if (flow > 0 && flow < 1) solid(ctx, J.x + J.w, 365, T.x - J.x - J.w, 8, 3, C.waterLt, null, 0);
    ctx.save();
    ctx.translate(284, 369);
    ctx.rotate(flow > 0 ? Math.PI / 2 : 0);
    solid(ctx, -5, -24, 10, 48, 4, C.terra);
    ctx.restore();
    disc(ctx, 284, 369, 11, C.gold);
    vessel(ctx, J);
    water(ctx, J.x + 2, J.y + J.h - 3, J.w - 4, (amount / k.W) * (J.h - 3) * (1 - flow), p);
    rim(ctx, J);
    words(ctx, L.W, J.x + J.w / 2, J.y - 24, 21);
    if (p.set) sign(ctx, fill ? L.v(v[0]) : L.g, J.x + J.w / 2, Math.min(J.y + J.h - 26, J.y + J.h - (amount / k.W) * J.h + 24), 21);
    vessel(ctx, T);
    const top = (amount / k.W) * (T.h - 3) * flow;
    water(ctx, T.x + 2, T.y + T.h - 3, T.w - 4, top, p);
    for (let q = 1; q < 10; q++) line(ctx, T.x + 2, T.y + (T.h * q) / 10, T.x + (q === 5 ? 24 : 13), T.y + (T.h * q) / 10, "rgba(22,50,74,.55)", 2);
    rim(ctx, T);
    words(ctx, `${L.full} = ${L.W}`, T.x + T.w / 2, T.y - 26, 23);
    // The brass ring is where the water has to stand.
    const at = fill ? answer(k)[0] / k.W : v[0] / 100;
    const ry = T.y + T.h * (1 - at);
    if (!fill || !k.empty || part(p, 1.3, 1.6) > 0) {
      ctx.globalAlpha = fill && k.empty ? part(p, 1.3, 1.6) : 1;
      solid(ctx, T.x - 11, ry - 6, T.w + 22, 12, 6, C.gold, C.goldLt);
      ctx.globalAlpha = 1;
    }
    if (fill && k.empty) sign(ctx, L.empty, T.x + T.w / 2, T.y + 36, 21);
    else sign(ctx, `${fill ? k.p : v[0]}%`, T.x + T.w / 2, ry < 90 ? ry + 28 : ry - 26, 23, C.goldLt);
    const wy = T.y + T.h - 3 - top;
    if (!p.set && !p.j.ok && part(p, 1.4, 1.7) > 0.5) {
      line(ctx, T.x + T.w + 24, wy, T.x + T.w + 24, ry, C.bad, 5);
      line(ctx, T.x + T.w + 14, wy, T.x + T.w + 34, wy, C.bad, 5);
      line(ctx, T.x + T.w + 14, ry, T.x + T.w + 34, ry, C.bad, 5);
    }
    if (fill) knob(ctx, J.x + J.w + 14, J.y + J.h - (v[0] / k.W) * J.h, "y", p);
    else knob(ctx, T.x + T.w + 26, ry, "y", p);
  },
};

// ---------- unit 5: a house for cubes ----------
const BX = 178;
const edge = (k) => Math.min(34, 344 / (9 + 0.35 * (k.w2 / 2)), 200 / (k.l + 0.25 * k.w2));
/** `n` layers of jade cubes, l long and w deep, with a half row where the width has a half. */
function layers(ctx, x, base, k, n, e) {
  if (n <= 0) return;
  const w = k.w2 / 2;
  const [dx, dy] = [e * 0.5, -e * 0.35];
  const [L, H] = [k.l * e, n * e];
  ctx.lineJoin = "round";
  const face = (pts, fill) => {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  };
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  face([x, base, x + L, base, x + L, base - H, x, base - H], "#5fb59a");
  face([x + L, base, x + L + w * dx, base + w * dy, x + L + w * dx, base + w * dy - H, x + L, base - H], "#3a8773");
  face([x, base - H, x + L, base - H, x + L + w * dx, base - H + w * dy, x + w * dx, base - H + w * dy], "#a9dfc4");
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(22,50,74,.75)";
  ctx.beginPath();
  for (let i = 1; i < k.l; i++) {
    ctx.moveTo(x + i * e, base);
    ctx.lineTo(x + i * e, base - H);
    ctx.lineTo(x + i * e + w * dx, base - H + w * dy);
  }
  for (let j = 1; j < n; j++) {
    ctx.moveTo(x, base - j * e);
    ctx.lineTo(x + L, base - j * e);
    ctx.lineTo(x + L + w * dx, base - j * e + w * dy);
  }
  for (let q = 1; q < w; q++) {
    ctx.moveTo(x + L + q * dx, base + q * dy);
    ctx.lineTo(x + L + q * dx, base + q * dy - H);
    ctx.lineTo(x + q * dx, base + q * dy - H);
  }
  ctx.stroke();
}
function hopper(ctx, text, tip, p) {
  ctx.save();
  ctx.translate(518, 262);
  ctx.rotate(-tip * 0.5);
  ctx.globalAlpha = 1 - part(p, 1.2, 1.5) * 0.999;
  solid(ctx, -76, -46, 152, 92, 12, C.woodLt, "rgba(255,240,206,.6)", 3);
  for (let i = 0; i < 5; i++) solid(ctx, -62 + i * 26, -66 + (i % 2) * 5, 22, 22, 3, i % 2 ? "#a9dfc4" : "#5fb59a", null, 2);
  solid(ctx, -76, -46, 152, 20, 8, C.wood, null, 2.4);
  words(ctx, text, 0, 12, 23, INK);
  ctx.restore();
}
export const house = {
  spots: (k, v, out) => spot(out, 0, BX + (k.l * edge(k)) / 2, 392 - v[0] * edge(k)),
  pull: (k, _v, _i, _x, y) => (392 - y) / edge(k),
  labels: (k, say) => ({ load: say("lCubes", { n: k.V }), w: String(k.w2 / 2) }),
  draw(ctx, k, v, p, L) {
    const e = edge(k);
    const w = k.w2 / 2;
    const h = v[0];
    const need = answer(k)[0];
    const base = 392;
    const [dx, dy] = [w * e * 0.5, -w * e * 0.35];
    const [X, Y] = [BX + k.l * e, base - h * e];
    solid(ctx, BX - 12, base, k.l * e + dx + 24, 13, 4, C.gold, C.goldLt);
    // Back edges, then the cubes, then the glass in front of them.
    line(ctx, BX + dx, base + dy, BX + dx, Y + dy, "rgba(22,50,74,.5)", 2);
    line(ctx, BX, base, BX + dx, base + dy, "rgba(22,50,74,.5)", 2);
    line(ctx, BX + dx, base + dy, X + dx, base + dy, "rgba(22,50,74,.5)", 2);
    if (p.set) {
      // The floor plan stands ready: one row of squares each way.
      ctx.strokeStyle = "rgba(22,50,74,.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 1; i < k.l; i++) {
        ctx.moveTo(BX + i * e, base);
        ctx.lineTo(BX + i * e + dx, base + dy);
      }
      for (let q = 1; q < w; q++) {
        ctx.moveTo(BX + (dx * q) / w, base + (dy * q) / w);
        ctx.lineTo(X + (dx * q) / w, base + (dy * q) / w);
      }
      ctx.stroke();
    }
    const poured = p.set ? 0 : Math.floor(need * part(p, 0.4, 1.4) + 0.001);
    layers(ctx, BX, base, k, Math.min(h, poured), e);
    // What does not fit slides off beside it, still in layers.
    if (poured > h) layers(ctx, X + dx + 26, base + 6, k, poured - h, e);
    ctx.fillStyle = "rgba(196,238,232,.26)";
    ctx.fillRect(BX, Y, k.l * e, h * e);
    ctx.strokeStyle = C.goldDk;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.rect(BX, Y, k.l * e, h * e);
    ctx.moveTo(X, base);
    ctx.lineTo(X + dx, base + dy);
    ctx.lineTo(X + dx, Y + dy);
    ctx.lineTo(X, Y);
    ctx.moveTo(BX, Y);
    ctx.lineTo(BX + dx, Y + dy);
    ctx.lineTo(X + dx, Y + dy);
    ctx.stroke();
    if (!p.set && h > need && part(p, 1.4, 1.7) > 0.5) hollow(ctx, BX + 6, Y + 6, k.l * e - 12, (h - need) * e - 12);
    words(ctx, String(k.l), BX + (k.l * e) / 2, base + 24, 24);
    words(ctx, L.w, X + dx / 2 + 16, base + dy / 2 + 8, 24);
    sign(ctx, String(h), BX - 2, Y + Math.min(h * e * 0.5, 60), 24, C.goldLt);
    if (part(p, 1.2, 1.5) < 1) hopper(ctx, L.load, part(p, 0.2, 0.5), p);
    knob(ctx, BX + (k.l * e) / 2, Y, "y", p);
  },
};

// ---------- unit 5 again: a sail of glass panes ----------
const U = 26;
const SX = 178;
export const sail = {
  spots: (_k, v, out) => spot(out, 0, SX, 392 - v[0] * U),
  pull: (_k, _v, _i, _x, y) => (392 - y) / U,
  labels: (k, say) => ({ load: say("lPanes", { n: k.A }) }),
  draw(ctx, k, v, p, L) {
    const base = 392;
    const h = v[0];
    const T2 = (k.b * h) / 2;
    const pour = part(p, 0.4, 1.4);
    const inside = Math.min(k.A * pour, T2);
    const X = SX + k.b * U;
    const Y = base - h * U;
    solid(ctx, SX - 14, base, k.b * U + 28, 13, 4, C.wood);
    ctx.beginPath();
    ctx.moveTo(SX, base);
    ctx.lineTo(X, base);
    ctx.lineTo(SX, Y);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,248,224,.72)";
    ctx.fill();
    if (inside > 0) {
      // Filled from the bottom until exactly that many squares of glass are in.
      const y = h * U * (1 - Math.sqrt(Math.max(0, 1 - inside / T2)));
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "#58bfb0";
      ctx.fillRect(SX, base - y, k.b * U, y);
      ctx.fillStyle = "#f0b54d";
      for (let i = 0; i < k.b; i++) for (let j = 0; j * U < y; j++) if ((i + j) % 2) ctx.fillRect(SX + i * U, base - Math.min(y, (j + 1) * U), U, Math.min(y, (j + 1) * U) - j * U);
      ctx.restore();
    }
    ctx.strokeStyle = "rgba(22,50,74,.4)";
    ctx.lineWidth = 1.5;
    ctx.save();
    ctx.clip();
    ctx.beginPath();
    for (let i = 1; i < k.b; i++) {
      ctx.moveTo(SX + i * U, base);
      ctx.lineTo(SX + i * U, Y);
    }
    for (let j = 1; j < h; j++) {
      ctx.moveTo(SX, base - j * U);
      ctx.lineTo(X, base - j * U);
    }
    ctx.stroke();
    ctx.restore();
    line(ctx, SX, base, SX, Y - 6, C.woodDk, 9);
    ctx.strokeStyle = C.goldDk;
    ctx.lineWidth = 6;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(SX, base);
    ctx.lineTo(X, base);
    ctx.lineTo(SX, Y);
    ctx.closePath();
    ctx.stroke();
    words(ctx, String(k.b), SX + (k.b * U) / 2, base + 24, 24);
    sign(ctx, String(h), SX - 34, base - (h * U) / 2, 24, C.goldLt);
    if (part(p, 1.2, 1.5) < 1) hopper(ctx, L.load, part(p, 0.2, 0.5), p);
    // Panes left over lie in rows of eight.
    const extra = p.set ? 0 : Math.round(Math.max(0, k.A * pour - T2));
    for (let i = 0; i < extra; i++) solid(ctx, 412 + (i % 8) * 22, base - 22 - Math.floor(i / 8) * 22, 20, 20, 2, i % 2 ? "#f0b54d" : "#58bfb0", null, 1.8);
    if (!p.set && T2 > k.A && part(p, 1.4, 1.7) > 0.5) {
      ctx.setLineDash([6, 5]);
      const y = h * U * (1 - Math.sqrt(Math.max(0, 1 - k.A / T2)));
      line(ctx, SX + 5, base - y, SX + 5, Y + 12, C.bad, 5);
      ctx.setLineDash([]);
    }
    knob(ctx, SX, Y, "y", p);
  },
};
