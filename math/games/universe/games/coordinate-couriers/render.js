// Coordinate Couriers — the picture. It reads the world and never writes it.
//
// The city is a lit table seen from above: the two canals are the axes, so every
// point on screen is where the mathematics says it is. Wren waits on the wharf.
// Numbers and signs are drawn last, so nothing ever covers them.

import { drawOri, drawWren } from "../../runtime/art.js";
import { motion, Person } from "../../runtime/cast.js";
import { clamp01, ease, inOut, lerp, outBack, span } from "../../runtime/feel.js";
import { glow, pool, skyline } from "../../runtime/light.js";
import { Baker, dice, paint, put, rivet, rr } from "../../runtime/materials.js";
import { boardOf, SHOW, stakesFor } from "./rules.js";
import { axisLabels, bareRects, num, pointText, reflect } from "./math.js";

const TAU = Math.PI * 2;
const FONT = '"Atkinson Hyperlegible", system-ui, sans-serif';
const ROOFS = ["#7c4a3c", "#4b6a52", "#265a5c", "#80683f", "#2f4a66"];
const LETTERS = "ABCDEF";

/** Where the board and the wharf stand, in stage units, for each shape of screen. */
export function geometry(view) {
  const { W, H, mode } = view;
  if (mode === "wide") return { x: 272, y: 22, s: 496, wren: { x: 108, y: H - 22, scale: 1.55 }, client: { x: 214, y: H - 26 } };
  if (mode === "side") return { x: 6, y: 6, s: Math.min(H - 12, 528), wren: null, client: null };
  const s = Math.min(W - 10, H - 10);
  const spare = H - s - 10;
  return { x: (W - s) / 2, y: 5, s, wren: spare > 90 ? { x: 70, y: H - 3, scale: Math.min(1.1, spare / 100) } : null, client: null };
}

/** The projection: units to stage. */
export function frameOf(view, w) {
  const g = geometry(view);
  const { R } = boardOf(w);
  const pad = 26;
  const U = (g.s - 2 * pad) / (2 * R);
  const cx = g.x + g.s / 2;
  const cy = g.y + g.s / 2;
  return { ...g, R, U, cx, cy, X: (x) => cx + x * U, Y: (y) => cy - y * U, at: (X, Y) => ({ x: (X - cx) / U, y: (cy - Y) / U }) };
}

export class Stage {
  constructor() {
    this.bake = new Baker();
    this.people = [
      new Person({ skin: "#8d5a3a", coat: "#c7643f", hair: "scarf", hairTone: "#1f9c98", build: 1.05, seed: 3, habit: "sway" }),
      new Person({ skin: "#d9a074", coat: "#5f8368", hair: "cap", hairTone: "#c99a46", glasses: true, build: 1.1, seed: 8, habit: "tap" }),
    ];
    this.cur = { x: 0, y: 0 };
    this.key = "";
    this.signs = [];
    this.pose = { x: 0, y: 0, face: 1, vx: 0, vy: 0, ground: 1, dash: 0, landed: 99, t: 0, scale: 1.5, pose: "", look: { x: 0, y: 0 } };
  }

  /* ---------- the sky behind ---------- */
  backdrop(ctx, view) {
    const { W, H } = view;
    put(
      ctx,
      this.bake.get(`sky${W}x${H}`, W, H, (g) => {
        const v = g.createLinearGradient(0, 0, 0, H);
        v.addColorStop(0, "#0d2f40");
        v.addColorStop(0.45, "#1d5b62");
        v.addColorStop(0.68, "#c9a067");
        v.addColorStop(0.72, "#14474c");
        v.addColorStop(1, "#082630");
        g.fillStyle = v;
        g.fillRect(0, 0, W, H);
        glow(g, W * 0.16, H * 0.55, 120, "rgba(255,214,140,.7)", 0.8);
        g.save();
        g.translate(0, H * 0.7 - 190);
        skyline(g, W, 190, { tone: "#14404a", seed: 7, width: 58, lights: "#ffd98a" });
        g.restore();
        const r = dice(12);
        for (let i = 0; i < 130; i++) {
          g.fillStyle = r() < 0.7 ? "rgba(255,214,140,.28)" : "rgba(111,227,216,.22)";
          g.fillRect(r() * W, H * 0.73 + r() * H * 0.27, 6 + r() * 26, 1.6);
        }
      }),
      0,
      0,
    );
  }

  /* ---------- the table ---------- */
  city(f, w) {
    const { s } = f;
    const { grid, R } = boardOf(w);
    return this.bake.get(`city${w.level}-${R}-${grid}-${Math.round(s)}`, s + 24, s + 24, (g) => {
      const o = 12;
      paint(g, "wood", (c) => rr(c, 2, 2, s + 20, s + 20, 18), 2, 2, s + 20, s + 20, { tone: "#8a5a34", plank: 40, drop: 6 });
      for (const [x, y] of [[10, 10], [s + 14, 10], [10, s + 14], [s + 14, s + 14]]) rivet(g, x, y, 4, "#e0b45a");
      g.save();
      rr(g, o, o, s, s, 10);
      g.clip();
      const v = g.createLinearGradient(o, o, o + s, o + s);
      v.addColorStop(0, grid ? "#3a6a6c" : "#5d8466");
      v.addColorStop(1, grid ? "#193a46" : "#2c5148");
      g.fillStyle = v;
      g.fillRect(o, o, s, s);
      const mid = o + s / 2;
      const r = dice(31 + w.level * 7);
      if (grid) {
        const U = (s - 52) / (2 * R);
        for (let i = -R - 1; i <= R; i++)
          for (let j = -R - 1; j <= R; j++) block(g, mid + i * U + 3.5, mid + j * U + 3.5, U - 7, r);
        g.strokeStyle = "rgba(244,236,216,.6)";
        g.lineWidth = 1.6;
        g.beginPath();
        for (let k = -R; k <= R; k++) {
          g.moveTo(mid + k * U, mid - R * U);
          g.lineTo(mid + k * U, mid + R * U);
          g.moveTo(mid - R * U, mid + k * U);
          g.lineTo(mid + R * U, mid + k * U);
        }
        g.stroke();
      } else {
        // Survey country: lawns, groves and roofs scattered off the grid, so there is nothing to count.
        for (let i = 0; i < 26; i++) {
          g.fillStyle = r() < 0.5 ? "rgba(160,190,120,.22)" : "rgba(20,60,60,.24)";
          g.beginPath();
          g.ellipse(o + r() * s, o + r() * s, 20 + r() * 60, 14 + r() * 40, r() * 3, 0, TAU);
          g.fill();
        }
        for (let i = 0; i < 150; i++) tree(g, o + r() * s, o + r() * s, 3 + r() * 6);
        for (let i = 0; i < 46; i++) {
          g.save();
          g.translate(o + r() * s, o + r() * s);
          g.rotate(r() * TAU);
          block(g, -7, -5, 14 + r() * 8, r);
          g.restore();
        }
      }
      // The canals that are the axes.
      for (const [x, y, bw, bh] of [[mid - 7, o, 14, s], [o, mid - 7, s, 14]]) {
        g.fillStyle = "#c9b287";
        g.fillRect(x - 3, y - 3, bw + 6, bh + 6);
      }
      g.fillStyle = "#1f7f86";
      g.fillRect(mid - 7, o, 14, s);
      g.fillRect(o, mid - 7, s, 14);
      g.fillStyle = "#8ff0e4";
      g.fillRect(mid - 1.2, o, 2.4, s);
      g.fillRect(o, mid - 1.2, s, 2.4);
      const lamp = g.createRadialGradient(o + s * 0.2, o + s * 0.15, 10, o + s * 0.2, o + s * 0.15, s);
      lamp.addColorStop(0, "rgba(255,224,160,.16)");
      lamp.addColorStop(1, "rgba(2,16,24,.26)");
      g.fillStyle = lamp;
      g.fillRect(o, o, s, s);
      g.restore();
    });
  }

  /** The ticks on the two axes, baked; the numbers are placed each frame, clear of the markers. */
  ticks(f, w) {
    const { s } = f;
    const { R, every } = boardOf(w);
    return this.bake.get(`ticks${R}-${every}-${Math.round(s)}`, s, s, (g) => {
      const U = (s - 52) / (2 * R);
      const mid = s / 2;
      g.fillStyle = "#e9fffb";
      for (let k = -R; k <= R; k += 1) {
        if (!k || k % every) continue;
        g.fillRect(mid + k * U - 1.2, mid - 6, 2.4, 12);
        g.fillRect(mid - 6, mid - k * U - 1.2, 12, 2.4);
      }
    });
  }

  /** Axis numbers on enamel chips, over everything and never on a marked point. */
  numbers(ctx, f, w) {
    const { R, every } = boardOf(w);
    const points = [...this.signs, w.cur, ...w.stakes, ...(w.job.kind === "read" ? [w.job.p] : [])];
    const marks = points.map((p) => ({ x: f.X(p.x) - f.x, y: f.Y(p.y) - f.y }));
    const labels = axisLabels(f.s, R, every, marks, (text, size) => {
      ctx.font = `700 ${size}px ${FONT}`;
      return ctx.measureText(text).width;
    });
    for (const l of labels) chip(ctx, l, f.x, f.y);
    return labels.map((l) => ({ x: f.x + l.x, y: f.y + l.y, w: l.w, h: l.h }));
  }

  /* ---------- one frame ---------- */
  draw(ctx, w, g) {
    const { view, t, show } = g;
    const f = frameOf(view, w);
    const j = w.job;
    const calm = motion.calm || g.reduced;
    const a = w.anim;
    const k = !a ? 0 : calm ? 1 : clamp01(a.t / (SHOW * 0.6));
    const key = `${w.level}.${w.i}.${w.rng}`;
    const c = this.cur;
    if (key !== this.key || calm) {
      this.key = key;
      c.x = w.cur.x;
      c.y = w.cur.y;
    } else {
      const e = ease(18, show);
      c.x += (w.cur.x - c.x) * e;
      c.y += (w.cur.y - c.y) * e;
    }
    this.signs.length = 0;
    this.wharf(ctx, f, w, t, a, calm);
    put(ctx, this.city(f, w), f.x - 12, f.y - 12);
    ctx.save();
    rr(ctx, f.x, f.y, f.s, f.s, 10);
    ctx.clip();
    this[j.kind](ctx, f, w, t, k, calm);
    ctx.restore();
    put(ctx, this.ticks(f, w), f.x, f.y);
    this.drawSigns(ctx, f, this.numbers(ctx, f, w));
  }

  wharf(ctx, f, w, t, a, calm) {
    if (!f.wren) return;
    const { x, y, scale } = f.wren;
    if (f.client) {
      // A timber deck under Wren and the customer, lit by one lamp.
      put(
        ctx,
        this.bake.get("deck", 268, 90, (g) => {
          paint(g, "wood", (c) => rr(c, 2, 8, 260, 70, 8), 2, 8, 260, 70, { tone: "#7a4e2e", plank: 26, drop: 6 });
          for (let i = 0; i < 5; i++) rivet(g, 20 + i * 55, 16, 3, "#e0b45a");
        }),
        0,
        y - 18,
      );
      ctx.fillStyle = "#24404a";
      ctx.fillRect(16, y - 190, 6, 176);
      glow(ctx, 19, y - 196, 46, "rgba(255,206,110,.85)", 0.8);
      ctx.fillStyle = "#ffe2a0";
      ctx.beginPath();
      ctx.arc(19, y - 196, 8, 0, TAU);
      ctx.fill();
      if (!motion.low) pool(ctx, 90, y - 4, 130, "rgba(255,190,110,.35)", 0.8, 0.18);
      const who = this.people[(w.i + w.level) % 2];
      who.draw(ctx, { x: f.client.x, y: f.client.y, t: calm ? 0 : t, scale: 1.35, mood: a && a.t > SHOW * 0.5 ? (a.ok ? "glad" : "sad") : "wait", look: { x: 1, y: -0.3 } });
    }
    const p = this.pose;
    p.x = x;
    p.y = y;
    p.scale = scale;
    p.t = t;
    p.look.x = f.cx;
    p.look.y = f.cy;
    p.pose = !a ? "carry" : a.t < SHOW * 0.5 ? "operate" : a.ok ? "celebrate" : "worry";
    p.hand = null;
    drawWren(ctx, p);
    drawOri(ctx, { x: x + 62 * Math.min(1, scale), y: y - 150 * scale * 0.9, face: -1, mood: a && a.t > SHOW * 0.5 ? (a.ok ? "eureka" : "worried") : "curious", t, scale: scale * 0.8 });
  }

  /* ---------- signs ---------- */
  /** A sign for the point (x, y): its words go beside it where no other sign or number stands. */
  sign(x, y, text, tone = "#ffe2a0") {
    this.signs.push({ x, y, text, tone });
  }

  drawSigns(ctx, f, taken) {
    for (const s of this.signs) taken.push({ x: f.X(s.x) - 9, y: f.Y(s.y) - 9, w: 18, h: 18 });
    ctx.font = `700 19px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const s of this.signs) {
      const px = f.X(s.x);
      const py = f.Y(s.y);
      const w = ctx.measureText(s.text).width + 14;
      const h = 25;
      let best = null;
      let cost = Infinity;
      for (const d of [14, 30, 48])
        for (const [dx, dy] of [[1, -1], [-1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [1, 0], [-1, 0]]) {
          const r = { x: px + dx * (d + w / 2) - w / 2, y: py + dy * (d + h / 2) - h / 2, w, h };
          let c = d;
          if (r.x < f.x + 2 || r.x + w > f.x + f.s - 2 || r.y < f.y + 2 || r.y + h > f.y + f.s - 2) c += 1e6;
          for (const o of taken) c += Math.max(0, Math.min(r.x + w, o.x + o.w) - Math.max(r.x, o.x)) * Math.max(0, Math.min(r.y + h, o.y + o.h) - Math.max(r.y, o.y)) * 10;
          if (c < cost) {
            cost = c;
            best = r;
          }
        }
      taken.push(best);
      ctx.strokeStyle = s.tone;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(Math.max(best.x, Math.min(best.x + w, px)), Math.max(best.y, Math.min(best.y + h, py)));
      ctx.stroke();
      ctx.fillStyle = "rgba(6,28,38,.94)";
      rr(ctx, best.x, best.y, w, h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = s.tone;
      ctx.fillText(s.text, best.x + w / 2, best.y + h / 2 + 1);
    }
  }

  /* ---------- jobs ---------- */
  drop(ctx, f, w, t, k) {
    const a = w.anim;
    const c = this.cur;
    if (a) {
      const fall = inOut(span(k, 0, 0.6));
      const X = f.X(a.at.x);
      const Y = f.Y(a.at.y);
      if (a.ok && k > 0.6) {
        house(ctx, X, Y, "#e0a04a", true);
        burst(ctx, X, Y, span(k, 0.6, 1), "#ffe2a0");
      } else if (k > 0.6) burst(ctx, X, Y, span(k, 0.6, 1), "#e07a55");
      parcel(ctx, X + 14 * (a.ok ? 1 : 0), Y - (1 - fall) * 46 - (a.ok && k > 0.6 ? 2 : 0), a.ok ? 1 : 1 + 0.2 * (1 - fall));
    }
    // Once the parcel is away the balloon lifts aside, so the landing can be seen.
    const off = a ? inOut(span(k, 0, 0.5)) : 0;
    courier(ctx, f.X(c.x) + off * 30, f.Y(c.y) - off * 34, t, !a);
  }

  read(ctx, f, w, t, k) {
    const { p } = w.job;
    lantern(ctx, f.X(p.x), f.Y(p.y), t, 1);
    const a = w.anim;
    if (!a && (w.cur.x || w.cur.y)) reticle(ctx, f.X(this.cur.x), f.Y(this.cur.y), t);
    if (!a) return;
    if (a.ok) {
      house(ctx, f.X(p.x), f.Y(p.y), "#e0a04a", true);
      burst(ctx, f.X(p.x), f.Y(p.y), k, "#ffe2a0");
    } else if (Math.abs(a.at.x) <= f.R && Math.abs(a.at.y) <= f.R) {
      // The address as written is another house: the parcel goes there.
      house(ctx, f.X(a.at.x), f.Y(a.at.y), "#7d8f96", false);
      parcel(ctx, f.X(a.at.x), f.Y(a.at.y) - (1 - inOut(k)) * 60, 1);
      this.sign(a.at.x, a.at.y, pointText(a.at), "#ffb08f");
    }
  }

  wind(ctx, f, w, t, k) {
    const { a, b } = w.job;
    const L = w.anim ? w.n : 0;
    ride(ctx, f, a, b, L, k, t);
    tower(ctx, f.X(a.x), f.Y(a.y), "A");
    tower(ctx, f.X(b.x), f.Y(b.y), "B");
    this.sign(a.x, a.y, `A ${pointText(a)}`);
    this.sign(b.x, b.y, `B ${pointText(b)}`);
  }

  far(ctx, f, w, t, k) {
    const { a, L } = w.job;
    const c = this.cur;
    const moved = w.cur.x !== a.x || w.cur.y !== a.y;
    // The one street tower B may stand on.
    ctx.strokeStyle = "rgba(255,226,160,.7)";
    ctx.setLineDash([3, 7]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (w.job.lock === "x") {
      ctx.moveTo(f.X(a.x), f.Y(-f.R));
      ctx.lineTo(f.X(a.x), f.Y(f.R));
    } else {
      ctx.moveTo(f.X(-f.R), f.Y(a.y));
      ctx.lineTo(f.X(f.R), f.Y(a.y));
    }
    ctx.stroke();
    ctx.setLineDash([]);
    if (w.anim) ride(ctx, f, a, w.cur, L, k, t);
    tower(ctx, f.X(a.x), f.Y(a.y), "A");
    this.sign(a.x, a.y, `A ${pointText(a)}`);
    if (moved) {
      tower(ctx, f.X(c.x), f.Y(c.y), "B");
      this.sign(w.cur.x, w.cur.y, `B ${pointText(w.cur)}`, "#8ff0e4");
    } else reticle(ctx, f.X(c.x), f.Y(c.y), t);
  }

  choose(ctx, f, w, t, k) {
    const { towers, L } = w.job;
    const [a, b] = w.sel.map((i) => towers[i]);
    if (a && b) {
      if (w.anim) ride(ctx, f, a, b, L, k, t);
      else cable(ctx, f.X(a.x), f.Y(a.y), f.X(b.x), f.Y(b.y));
    }
    towers.forEach((p, i) => {
      tower(ctx, f.X(p.x), f.Y(p.y), LETTERS[i], w.sel.includes(i));
      this.sign(p.x, p.y, `${LETTERS[i]} ${pointText(p)}`, w.sel.includes(i) ? "#8ff0e4" : "#ffe2a0");
    });
    if (!w.anim) reticle(ctx, f.X(this.cur.x), f.Y(this.cur.y), t);
  }

  mirror(ctx, f, w, t, k) {
    this.light(ctx, f, w, w.cur, w.job.axes, t, k);
  }
  pad(ctx, f, w, t, k) {
    const { pads } = w.job;
    pads.forEach((p, i) => {
      disc(ctx, f.X(p.x), f.Y(p.y), "#8ff0e4");
      this.sign(p.x, p.y, LETTERS[i], "#8ff0e4");
    });
    this.light(ctx, f, w, w.cur, w.mir, t, k);
  }
  predict(ctx, f, w, t, k) {
    const { from, axes } = w.job;
    const X = f.X(from.x);
    const Y = f.Y(from.y);
    glass(ctx, f, axes, t);
    disc(ctx, X, Y, "#8ff0e4");
    this.sign(from.x, from.y, pointText(from), "#8ff0e4");
    const c = this.cur;
    const a = w.anim;
    if (a) beam(ctx, f, from, axes, k);
    flag(ctx, f.X(c.x), f.Y(c.y), t);
    const at = a && k > 0.7 ? a.at : null;
    courier(ctx, f.X(at ? at.x : from.x), f.Y(at ? at.y : from.y), t, false);
    if (a && k > 0.7) burst(ctx, f.X(a.at.x), f.Y(a.at.y), span(k, 0.7, 1), a.ok ? "#ffe2a0" : "#e07a55");
  }

  /** Stand somewhere, flash the raised mirrors, arrive at the reflection. */
  light(ctx, f, w, from, axes, t, k) {
    glass(ctx, f, axes, t);
    const a = w.anim;
    const c = this.cur;
    if (a) beam(ctx, f, from, axes, k);
    const there = a && k > 0.7;
    if (there) {
      if (a.ok) house(ctx, f.X(a.at.x), f.Y(a.at.y), "#e0a04a", true);
      burst(ctx, f.X(a.at.x), f.Y(a.at.y), span(k, 0.7, 1), a.ok ? "#ffe2a0" : "#e07a55");
    }
    courier(ctx, f.X(there ? a.at.x : c.x), f.Y(there ? a.at.y : c.y), t, !a);
  }

  rect(ctx, f, w, t, k) {
    const { given } = w.job;
    const posts = [...given, ...w.stakes];
    const mid = posts.reduce((m, p) => ({ x: m.x + p.x / posts.length, y: m.y + p.y / posts.length }), { x: 0, y: 0 });
    const order = [...posts].sort((p, q) => Math.atan2(p.y - mid.y, p.x - mid.x) - Math.atan2(q.y - mid.y, q.x - mid.x));
    if (w.stakes.length === 2) fence(ctx, f, order, true, w.anim, k);
    for (const p of posts) post(ctx, f.X(p.x), f.Y(p.y), given.includes(p));
    for (const p of given) this.sign(p.x, p.y, pointText(p));
    if (!w.anim) reticle(ctx, f.X(this.cur.x), f.Y(this.cur.y), t);
  }

  shape(ctx, f, w, t, k) {
    const full = w.stakes.length === stakesFor(w.job);
    if (w.stakes.length > 1) fence(ctx, f, w.stakes, full, w.anim, k);
    w.stakes.forEach((p, i) => {
      post(ctx, f.X(p.x), f.Y(p.y), false);
      this.sign(p.x, p.y, LETTERS[i], "#8ff0e4");
    });
    if (!w.anim) reticle(ctx, f.X(this.cur.x), f.Y(this.cur.y), t);
  }

  build(ctx, f, w, t, k) {
    const { a, b, F } = w.job;
    const c = w.cur;
    const moved = c.y !== b.y;
    ctx.strokeStyle = "rgba(255,226,160,.7)";
    ctx.setLineDash([3, 7]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(f.X(b.x), f.Y(-f.R));
    ctx.lineTo(f.X(b.x), f.Y(f.R));
    ctx.stroke();
    ctx.setLineDash([]);
    const loop = [a, b, c, { x: a.x, y: c.y }];
    if (moved && !w.anim) {
      ctx.fillStyle = "rgba(143,240,228,.14)";
      trace(ctx, f, loop);
      ctx.fill();
      ctx.strokeStyle = "rgba(143,240,228,.8)";
      ctx.setLineDash([9, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (w.anim) roll(ctx, f, loop, F, k);
    for (const [p, name] of [[a, "A"], [b, "B"]]) {
      post(ctx, f.X(p.x), f.Y(p.y), true);
      this.sign(p.x, p.y, `${name} ${pointText(p)}`);
    }
    if (moved) {
      post(ctx, f.X(this.cur.x), f.Y(this.cur.y), false);
      this.sign(c.x, c.y, `C ${pointText(c)}`, "#8ff0e4");
    } else reticle(ctx, f.X(this.cur.x), f.Y(this.cur.y), t);
  }

  sod(ctx, f, w, t, k) {
    const j = w.job;
    const a = w.anim;
    ctx.fillStyle = "#8a5f3c";
    trace(ctx, f, j.v);
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (const tile of w.tiles) grass(ctx, f.X(Math.min(tile.a.x, tile.b.x)), f.Y(Math.max(tile.a.y, tile.b.y)), Math.abs(tile.a.x - tile.b.x) * f.U, Math.abs(tile.a.y - tile.b.y) * f.U);
    if (a && !a.ok && w.n < j.area) {
      // Too few rolls: exactly that many square units stay bare.
      ctx.fillStyle = "#8a5f3c";
      for (const r of bareRects(j, (j.area - w.n) * inOut(k))) ctx.fillRect(f.X(r.x0), f.Y(r.y1), (r.x1 - r.x0) * f.U, (r.y1 - r.y0) * f.U);
    }
    ctx.restore();
    ctx.strokeStyle = "#ffe2a0";
    ctx.lineWidth = 3.5;
    trace(ctx, f, j.v);
    ctx.stroke();
    for (const p of j.v) {
      post(ctx, f.X(p.x), f.Y(p.y), true);
      this.sign(p.x, p.y, pointText(p));
    }
    if (a && !a.ok && w.n > j.area) {
      // Too many rolls: the spare turf, exactly as large as the excess, in one piece below the park.
      const spare = w.n - j.area;
      const h = Math.max(spare < 3 ? 1 : 3, spare / (2 * f.R - 1));
      const [x, y, wide, tall] = [f.X(0.5 - f.R), f.Y(h - f.R), (spare / h) * f.U, h * f.U];
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, wide, tall);
      ctx.clip();
      ctx.globalAlpha = inOut(k);
      grass(ctx, x, y, wide, tall);
      ctx.restore();
    }
    if (w.tap) disc(ctx, f.X(w.tap.x), f.Y(w.tap.y), "#8ff0e4");
    if (!a && !w.n) reticle(ctx, f.X(this.cur.x), f.Y(this.cur.y), t);
  }

  render(ctx, w, g) {
    this.job = w.job;
    this.draw(ctx, w, g);
  }
}

/* ---------- pieces ---------- */
function block(g, x, y, s, r) {
  const roll = r();
  if (roll < 0.12) {
    for (let i = 0; i < 4; i++) tree(g, x + 6 + r() * (s - 12), y + 6 + r() * (s - 12), s * 0.14);
    return;
  }
  const tone = ROOFS[Math.floor(r() * ROOFS.length)];
  g.fillStyle = "rgba(2,14,22,.34)";
  g.fillRect(x + s * 0.1, y + s * 0.14, s, s);
  g.fillStyle = tone;
  g.fillRect(x, y, s, s);
  g.fillStyle = "rgba(255,240,210,.18)";
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + s, y);
  g.lineTo(x + s / 2, y + s / 2);
  g.lineTo(x, y + s);
  g.fill();
  g.fillStyle = "rgba(255,217,138,.55)";
  if (roll > 0.55) g.fillRect(x + s * 0.62, y + s * 0.6, s * 0.14, s * 0.14);
}
function tree(g, x, y, r) {
  g.fillStyle = "rgba(2,14,22,.3)";
  g.beginPath();
  g.arc(x + 2, y + 3, r, 0, TAU);
  g.fill();
  g.fillStyle = "#4f7f56";
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.fillStyle = "rgba(220,240,160,.3)";
  g.beginPath();
  g.arc(x - r * 0.3, y - r * 0.3, r * 0.5, 0, TAU);
  g.fill();
}
function chip(ctx, l, x, y) {
  ctx.font = `700 ${l.size}px ${FONT}`;
  ctx.fillStyle = "rgba(6,28,38,.86)";
  rr(ctx, x + l.x, y + l.y, l.w, l.h, 5);
  ctx.fill();
  ctx.fillStyle = l.tone || "#fff4d6";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(l.text, x + l.x + l.w / 2, y + l.y + l.size / 2 + 3);
}
/** The courier's little balloon; the brass pin under it is the exact point. */
function courier(ctx, x, y, t, live) {
  const bob = motion.calm ? 0 : Math.sin(t * 2.4) * 2.5;
  ctx.fillStyle = "rgba(2,14,22,.4)";
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 14, 6, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#ffe2a0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 30 + bob);
  ctx.stroke();
  ctx.fillStyle = "#8a5a34";
  rr(ctx, x - 9, y - 36 + bob, 18, 11, 3);
  ctx.fill();
  const g = ctx.createRadialGradient(x - 7, y - 66 + bob, 3, x, y - 58 + bob, 22);
  g.addColorStop(0, "#ffe9b8");
  g.addColorStop(0.45, "#e0a04a");
  g.addColorStop(1, "#8a4a26");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y - 57 + bob, 19, 21, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#1f9c98";
  ctx.fillRect(x - 19, y - 60 + bob, 38, 5);
  ctx.strokeStyle = "rgba(255,240,210,.7)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 15, y - 45 + bob);
  ctx.lineTo(x - 8, y - 36 + bob);
  ctx.moveTo(x + 15, y - 45 + bob);
  ctx.lineTo(x + 8, y - 36 + bob);
  ctx.stroke();
  if (live) reticle(ctx, x, y, t);
  disc(ctx, x, y, "#ffe2a0", 4.5);
}
function reticle(ctx, x, y, t) {
  const r = 11 + (motion.calm ? 0 : Math.sin(t * 4) * 1.5);
  ctx.strokeStyle = "#fff4d6";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    ctx.moveTo(x + dx * (r - 4), y + dy * (r - 4));
    ctx.lineTo(x + dx * (r + 6), y + dy * (r + 6));
  }
  ctx.stroke();
}
function disc(ctx, x, y, tone, r = 6.5) {
  ctx.fillStyle = "#06222c";
  ctx.beginPath();
  ctx.arc(x, y, r + 2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = tone;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}
function parcel(ctx, x, y, s) {
  const h = 9 * s;
  ctx.fillStyle = "#c99a62";
  rr(ctx, x - h, y - h, 2 * h, 2 * h, 3);
  ctx.fill();
  ctx.fillStyle = "#8a5a34";
  ctx.fillRect(x - h, y + h * 0.3, 2 * h, h * 0.7);
  ctx.fillStyle = "#1f9c98";
  ctx.fillRect(x - 2, y - h, 4, 2 * h);
}
function house(ctx, x, y, tone, lit) {
  if (lit && !motion.low) glow(ctx, x, y - 8, 36, "rgba(255,214,120,.9)", 0.8);
  ctx.fillStyle = "#f4ecd8";
  ctx.fillRect(x - 11, y - 14, 22, 16);
  ctx.fillStyle = tone;
  ctx.beginPath();
  ctx.moveTo(x - 15, y - 13);
  ctx.lineTo(x, y - 27);
  ctx.lineTo(x + 15, y - 13);
  ctx.fill();
  ctx.fillStyle = lit ? "#ffb84b" : "#35505c";
  ctx.fillRect(x - 4, y - 8, 8, 10);
}
function lantern(ctx, x, y, t, a) {
  if (!motion.low) glow(ctx, x, y, 30 + (motion.calm ? 0 : Math.sin(t * 3) * 4), "rgba(255,206,110,.95)", a);
  disc(ctx, x, y, "#ffd166", 7);
  ctx.strokeStyle = "#fff4d6";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, TAU);
  ctx.stroke();
}
function tower(ctx, x, y, name, on) {
  ctx.fillStyle = "rgba(2,14,22,.4)";
  ctx.beginPath();
  ctx.ellipse(x + 5, y + 5, 13, 7, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = on ? "#8ff0e4" : "#c9d3cf";
  rr(ctx, x - 9, y - 9, 18, 18, 4);
  ctx.fill();
  ctx.fillStyle = "#24406b";
  rr(ctx, x - 6, y - 6, 12, 12, 2);
  ctx.fill();
  disc(ctx, x, y, "#ffd166", 2.5);
}
function cable(ctx, x0, y0, x1, y1) {
  ctx.strokeStyle = "rgba(4,20,28,.5)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.strokeStyle = "#f4ecd8";
  ctx.lineWidth = 2.5;
  ctx.stroke();
}
/** A car runs exactly L units from a toward b: it docks, stops short, or runs past (off the map if need be). */
function ride(ctx, f, a, b, L, k, t) {
  const d = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
  const street = a.x === b.x || a.y === b.y;
  cable(ctx, f.X(a.x), f.Y(a.y), f.X(b.x), f.Y(b.y));
  // Past the edge of the map there is nothing to see, so the car need not travel farther than that.
  const run = inOut(span(k, 0, 0.8)) * Math.min(L, d + 2 * f.R);
  let x = a.x + ((b.x - a.x) / d) * run;
  let y = a.y + ((b.y - a.y) / d) * run;
  if (!street && k > 0.3) y -= (k - 0.3) * 4;
  const shake = !motion.calm && k > 0.8 && L !== d ? Math.sin(t * 50) * 2 : 0;
  // Red: the cable that stops short of the tower, or the length that overshoots it.
  const red = L < d ? (L > 0 ? a : null) : run > d ? b : null;
  if (red) {
    ctx.strokeStyle = "#e07a55";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(f.X(red.x), f.Y(red.y));
    ctx.lineTo(f.X(x), f.Y(y));
    ctx.stroke();
  }
  const X = f.X(x) + shake;
  const Y = f.Y(y);
  ctx.fillStyle = "#e07a55";
  rr(ctx, X - 13, Y - 9, 26, 18, 5);
  ctx.fill();
  ctx.fillStyle = "#ffe9b8";
  ctx.fillRect(X - 9, Y - 4, 7, 7);
  ctx.fillRect(X + 2, Y - 4, 7, 7);
}
/** The mirrors stand on the axes: a raised one is a bright pane of glass. */
function glass(ctx, f, axes, t) {
  const sway = motion.calm ? 0 : Math.sin(t * 2) * 0.06;
  for (const axis of axes) {
    const flat = axis === "x";
    const g = flat ? ctx.createLinearGradient(0, f.cy - 16, 0, f.cy + 16) : ctx.createLinearGradient(f.cx - 16, 0, f.cx + 16, 0);
    g.addColorStop(0, "rgba(143,240,228,0)");
    g.addColorStop(0.5, `rgba(214,255,248,${0.62 + sway})`);
    g.addColorStop(1, "rgba(143,240,228,0)");
    ctx.fillStyle = g;
    if (flat) ctx.fillRect(f.x, f.cy - 16, f.s, 32);
    else ctx.fillRect(f.cx - 16, f.y, 32, f.s);
  }
}
function beam(ctx, f, from, axes, k) {
  let p = from;
  ctx.strokeStyle = "#fff4c2";
  ctx.lineWidth = 4;
  const list = [...axes];
  list.forEach((axis, i) => {
    const q = reflect(p, axis);
    const u = span(k, (0.7 * i) / list.length, (0.7 * (i + 1)) / list.length);
    if (u > 0) {
      ctx.beginPath();
      ctx.moveTo(f.X(p.x), f.Y(p.y));
      ctx.lineTo(f.X(lerp(p.x, q.x, u)), f.Y(lerp(p.y, q.y, u)));
      ctx.stroke();
    }
    p = q;
  });
}
function flag(ctx, x, y, t) {
  ctx.strokeStyle = "#f4ecd8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 28);
  ctx.stroke();
  ctx.fillStyle = "#e07a55";
  ctx.beginPath();
  ctx.moveTo(x, y - 28);
  ctx.lineTo(x + 19, y - 22 + (motion.calm ? 0 : Math.sin(t * 5) * 2));
  ctx.lineTo(x, y - 15);
  ctx.fill();
  disc(ctx, x, y, "#ffe2a0", 4.5);
}
function post(ctx, x, y, fixed) {
  ctx.fillStyle = "rgba(2,14,22,.4)";
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 3, 9, 5, 0, 0, TAU);
  ctx.fill();
  disc(ctx, x, y, fixed ? "#e0b45a" : "#8ff0e4", 7);
  disc(ctx, x, y, "#8a5a34", 2);
}
function trace(ctx, f, v) {
  ctx.beginPath();
  v.forEach((p, i) => (i ? ctx.lineTo(f.X(p.x), f.Y(p.y)) : ctx.moveTo(f.X(p.x), f.Y(p.y))));
  ctx.closePath();
}
function fence(ctx, f, v, closed, a, k) {
  if (closed) {
    ctx.fillStyle = a?.ok ? `rgba(130,190,100,${0.25 + 0.5 * k})` : "rgba(130,190,100,.22)";
    trace(ctx, f, v);
    ctx.fill();
  }
  ctx.beginPath();
  v.forEach((p, i) => (i ? ctx.lineTo(f.X(p.x), f.Y(p.y)) : ctx.moveTo(f.X(p.x), f.Y(p.y))));
  if (closed) ctx.closePath();
  ctx.strokeStyle = a && !a.ok ? "#e07a55" : "#e8d3a4";
  ctx.lineWidth = a ? 6 : 4;
  ctx.stroke();
  ctx.strokeStyle = "#6b4428";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 8]);
  ctx.stroke();
  ctx.setLineDash([]);
}
/** A fence of length F unrolled from A round the rectangle: it closes, runs out, or has some left. */
function roll(ctx, f, loop, F, k) {
  let left = F * inOut(span(k, 0, 0.85));
  ctx.strokeStyle = "#e8d3a4";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(f.X(loop[0].x), f.Y(loop[0].y));
  let end = loop[0];
  for (let i = 0; i < 4 && left > 0; i++) {
    const p = loop[i];
    const q = loop[(i + 1) % 4];
    const d = Math.abs(q.x - p.x) + Math.abs(q.y - p.y);
    const u = d ? Math.min(1, left / d) : 1;
    end = { x: lerp(p.x, q.x, u), y: lerp(p.y, q.y, u) };
    ctx.lineTo(f.X(end.x), f.Y(end.y));
    left -= d;
  }
  ctx.stroke();
  if (left > 0) {
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#e07a55";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(f.X(end.x) + 16 + i * 3, f.Y(end.y) + 14, 10, 7, 0.4, 0, TAU);
      ctx.stroke();
    }
  }
}
function grass(ctx, x, y, w, h) {
  ctx.fillStyle = "#6f9a52";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(220,240,160,.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = -h; i < w; i += 11) {
    ctx.moveTo(x + i, y + h);
    ctx.lineTo(x + i + h, y);
  }
  ctx.stroke();
  ctx.strokeStyle = "#cfe0a8";
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
}
function burst(ctx, x, y, k, tone) {
  if (motion.calm || k <= 0 || k >= 1) return;
  ctx.strokeStyle = tone;
  ctx.globalAlpha = 1 - k;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 8 + outBack(k) * 26, 0, TAU);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    ctx.moveTo(x + Math.cos(a) * (14 + k * 26), y + Math.sin(a) * (14 + k * 26));
    ctx.lineTo(x + Math.cos(a) * (22 + k * 34), y + Math.sin(a) * (22 + k * 34));
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}
