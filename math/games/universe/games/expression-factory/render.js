// Expression Factory — the picture. It reads the world and never writes it.
// Every position comes from layout.js, the same rectangles the buttons use.

import { drawOri, drawWren, motion } from "../../runtime/cast.js";
import { glow, pool, shaft } from "../../runtime/light.js";
import { Baker, dice, paint, put, rivet, rr } from "../../runtime/materials.js";
import { GAP, RIDE } from "./rules.js";
import { evaluate, fracText, trace } from "./math.js";

const FONT = '"Atkinson Hyperlegible", system-ui, sans-serif';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

function text(ctx, s, x, y, size, color, maxWidth) {
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(s, x, y, maxWidth);
}

export class Stage {
  constructor() {
    this.bake = new Baker();
    this.stamps = [];
    this.key = "";
    this.wren = { x: 0, y: 0, face: 1, vx: 0, vy: 0, ground: 1, dash: 0, landed: 99, t: 0, scale: 1, pose: "", hand: null, look: null, id: "wren" };
    this.ori = { x: 0, y: 0, face: 1, mood: "curious", t: 0, scale: 0.8 };
  }

  /** The press hall: windows of low sun, pipes, a plank floor. Painted once per size. */
  hall(W, H, floor) {
    const key = `hall:${W}:${H}:${Math.round(floor)}`;
    if (this.key !== key) {
      this.bake.clear();
      this.key = key;
    }
    return this.bake.get("hall", W, H, (g) => {
      const sky = g.createLinearGradient(0, 0, 0, floor);
      sky.addColorStop(0, "#08222b");
      sky.addColorStop(0.55, "#14454a");
      sky.addColorStop(1, "#56715c");
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);
      const r = dice(7);
      g.fillStyle = "rgba(255,240,205,.045)";
      for (let y = 0; y < floor; y += 26)
        for (let x = (y / 26) % 2 ? -30 : 0; x < W; x += 62) if (r() > 0.45) g.fillRect(x + 2, y + 2, 56, 21);
      const n = Math.max(2, Math.round(W / 230));
      for (let i = 0; i < n; i++) {
        const x = (W * (i + 0.5)) / n;
        const w = Math.min(92, W / n - 40);
        const top = floor * 0.12;
        const h = floor * 0.5;
        const sun = g.createLinearGradient(0, top, 0, top + h);
        sun.addColorStop(0, "#ffe6ab");
        sun.addColorStop(1, "#d98c58");
        g.fillStyle = sun;
        rr(g, x - w / 2, top, w, h, w / 2);
        g.fill();
        g.strokeStyle = "#0b2a30";
        g.lineWidth = 5;
        g.stroke();
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(x, top);
        g.lineTo(x, top + h);
        for (let y = top + h / 3; y < top + h; y += h / 3) {
          g.moveTo(x - w / 2, y);
          g.lineTo(x + w / 2, y);
        }
        g.stroke();
        shaft(g, x, top + h * 0.5, w, floor - top - h * 0.5, "#ffcf86", 0.16);
      }
      for (const [y, tone] of [[floor * 0.08, "#2f6a68"], [floor * 0.7, "#8a5a3a"]]) {
        paint(g, "metal", (c) => rr(c, -10, y, W + 20, 13, 6), -10, y, W + 20, 13, { tone, round: "y" });
        for (let x = 40; x < W; x += 150) paint(g, "brass", (c) => rr(c, x, y - 2, 12, 17, 3), x, y - 2, 12, 17, {});
      }
      paint(g, "wood", (c) => rr(c, -10, floor, W + 20, H - floor + 10, 2), -10, floor, W + 20, H - floor + 10, { tone: "#6e4a30", plank: 26 });
      g.fillStyle = "rgba(2,14,18,.38)";
      g.fillRect(0, floor, W, 7);
      pool(g, W * 0.5, floor + 8, W * 0.45, "rgba(255,196,120,.3)", 0.8, 0.14);
    });
  }

  gear(ctx, x, y, r, a) {
    const s = this.bake.get(`gear${Math.round(r)}`, r * 2 + 8, r * 2 + 8, (g) => {
      const c = r + 4;
      g.beginPath();
      for (let i = 0; i < 48; i++) {
        const q = (i / 48) * Math.PI * 2;
        const d = i % 4 < 2 ? r : r * 0.84;
        g.lineTo(c + Math.cos(q) * d, c + Math.sin(q) * d);
      }
      g.closePath();
      g.fillStyle = "rgba(9,34,40,.5)";
      g.fill();
      g.beginPath();
      g.arc(c, c, r * 0.3, 0, Math.PI * 2);
      g.fillStyle = "rgba(120,160,140,.35)";
      g.fill();
    });
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.drawImage(s.img, -s.w / 2, -s.h / 2, s.w, s.h);
    ctx.restore();
  }

  /** The brass housing round a plate, and its stamping foot above the belt. */
  press(ctx, head, beltY, drop, editable, lit) {
    const w = head.w + 10;
    const h = head.h + 10;
    const s = this.bake.get(`head${Math.round(w)}:${Math.round(h)}:${editable}`, w + 8, h + 12, (g) => {
      paint(g, editable ? "brass" : "metal", (c) => rr(c, 4, 4, w, h, 12), 4, 4, w, h, { drop: 5 });
      for (const [x, y] of [[10, 10], [w - 2, 10], [10, h - 2], [w - 2, h - 2]]) rivet(g, x, y, 2);
    });
    const cx = head.x + head.w / 2;
    const top = head.y + head.h + 4;
    const reach = Math.max(8, beltY - top - 62);
    const foot = top + reach * (0.35 + 0.65 * drop);
    ctx.fillStyle = "#5e7e86";
    ctx.fillRect(cx - 7, top, 14, foot - top);
    ctx.fillStyle = "#c7dcd8";
    ctx.fillRect(cx - 4, top, 3, foot - top);
    const fw = Math.min(64, head.w * 0.6);
    const block = this.bake.get(`foot${Math.round(fw)}`, fw, 16, (g) =>
      paint(g, "enamel", (c) => rr(c, 0, 0, fw, 13, 4), 0, 0, fw, 13, { drop: 2 }),
    );
    put(ctx, block, cx - fw / 2, foot);
    put(ctx, s, head.x - 9, head.y - 9);
    if (lit && !motion.low) glow(ctx, cx, head.y + head.h + 4, head.w * 0.55, "rgba(111,227,216,.55)", 0.7);
  }

  belt(ctx, b, roll) {
    ctx.fillStyle = "#132b31";
    rr(ctx, b.x, b.y, b.w, b.h, 6);
    ctx.fill();
    ctx.fillStyle = "#5d7b78";
    for (let x = b.x + 8 + (roll % 24); x < b.x + b.w - 10; x += 24) ctx.fillRect(x, b.y + 1, 10, 3);
    for (let x = b.x + 14; x < b.x + b.w - 6; x += 46) {
      ctx.beginPath();
      ctx.arc(x, b.y + b.h, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#b98a3a";
      ctx.fill();
      ctx.fillStyle = "#2a1c10";
      ctx.fillRect(x + Math.cos(roll / 6) * 3 - 1.5, b.y + b.h + Math.sin(roll / 6) * 3 - 1.5, 3, 3);
    }
  }

  crate(ctx, x, y, w, h, label, size) {
    const s = this.bake.get(`crate${Math.round(w)}:${Math.round(h)}`, w + 4, h + 8, (g) => {
      paint(g, "wood", (c) => rr(c, 2, 2, w, h, 5), 2, 2, w, h, { tone: "#c08a50", plank: 12, drop: 4 });
      g.fillStyle = "#f4ecd8";
      rr(g, 7, h / 2 - 11, w - 10, 26, 5);
      g.fill();
    });
    put(ctx, s, x - w / 2 - 2, y - h - 2);
    text(ctx, label, x, y - h / 2 + 2, size, "#1d2a30", w - 12);
  }

  /** One crate's place at the scale: what it carries in, and after the run what it weighs. */
  bay(ctx, r, info, size, settle) {
    const sink = info.weight === "heavy" ? 7 : info.weight === "light" ? -5 : 0;
    const y = r.y + (info.done ? sink * settle : 0);
    const good = info.weight === "ok";
    ctx.fillStyle = "rgba(4,22,28,.5)";
    rr(ctx, r.x + 2, r.y + r.h - 9, r.w - 4, 8, 4);
    ctx.fill();
    ctx.fillStyle = "#8fa6ad";
    ctx.fillRect(r.x + r.w / 2 - 4, y + r.h - 16, 8, r.y - y + 9);
    ctx.fillStyle = info.done ? (good ? "#2f7d54" : "#8c3d28") : "#10343d";
    rr(ctx, r.x + 2, y, r.w - 4, r.h - 13, 8);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = info.done ? (good ? "#a8f0b8" : "#ffb08f") : "#4f8a86";
    ctx.setLineDash(info.done ? [] : [5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    const rows = info.lines;
    const step = Math.min(size + 5, (r.h - 17) / Math.max(1, rows.length));
    const top = y + (r.h - 13) / 2 - (step * (rows.length - 1)) / 2;
    rows.forEach((s, i) => text(ctx, s, r.x + r.w / 2, top + i * step, Math.min(size, step), "#fff6e0", r.w - 10));
  }

  stamp(k, t) {
    this.stamps[k] = t;
  }

  draw(ctx, w, v) {
    const { layout: L, W, H, t, words, mode } = v;
    const floor = mode === "title" || mode === "done" ? H * (L.tall ? 0.56 : 0.82) : L.hero.y + L.hero.h - 6;
    ctx.drawImage(this.hall(W, H, floor).img, -8, -8, W + 16, H + 16);
    const spin = motion.calm ? 0.3 : t * 0.15;
    this.gear(ctx, W * 0.08, floor * 0.34, Math.min(70, W * 0.11), spin);
    this.gear(ctx, W * 0.9, floor * 0.55, Math.min(50, W * 0.08), -spin * 1.4);
    if (mode === "title" || mode === "done") return this.poster(ctx, w, v, floor);

    const o = w.order;
    const n = o.xs.length;
    const running = w.phase === "run";
    const done = w.phase === "judged" || w.phase === "done";
    const roll = running && !motion.calm ? w.t * 2.2 : 0;
    const size = Math.max(14, Math.min(20, L.bays[0].w * 0.17));
    this.belt(ctx, L.belt, roll);

    let machine = -1;
    v.plates.forEach((p, i) => {
      const head = L.heads[i];
      if (!head) return;
      const isMachine = p.type === "machine" || p.type === "fixed";
      if (isMachine) machine++;
      const hit = isMachine ? this.stamps[machine] : p.type === "expr" ? this.stamps[0] : undefined;
      const drop = hit !== undefined && !motion.calm ? clamp(1 - (t - hit) / 0.28) : 0;
      this.press(ctx, head, L.belt.y, drop, p.type !== "fixed", w.phase === "set" && v.sel === p.edit);
    });

    // Crates on the belt: the number changes as each machine's foot passes over.
    const cw = Math.min(92, L.belt.w / 4.6);
    const ch = 40;
    if (running && !motion.calm) {
      const count = w.line.length;
      o.xs.forEach((_, c) => {
        const row = w.rows[c];
        const f = clamp((w.t - c * GAP) / (RIDE * 0.8));
        if (w.t < c * GAP || f >= 1) return;
        let label = `${o.letter} = ${row.x}`;
        if (count) {
          const passed = Math.min(count, Math.floor(f * (count + 1)));
          if (passed) label = fracText(trace(w.line, row.x)[passed]);
        } else if (f >= 0.5) label = row.got;
        const x = L.belt.x + cw / 2 + f * (L.belt.w - cw);
        const k = count ? Math.floor(f * (count + 1)) : 0;
        const bob = motion.calm ? 0 : Math.abs(Math.sin(f * 30 + k)) * 1.5;
        this.crate(ctx, x, L.belt.y - bob, cw, ch, label, size);
      });
    }

    o.xs.forEach((x0, c) => {
      const row = w.rows[c];
      const arrived = done || (running && w.t >= c * GAP + RIDE * 0.8);
      const x = arrived || running ? (row?.x ?? x0) : x0;
      const lines = [`${o.letter} = ${x}`];
      const reference = o.kind === "twin" || o.kind === "streamline";
      const old = reference ? fracText(evaluate(o.target, x)) : "";
      if (arrived) {
        if (reference) lines.push(words("old", { v: old }), words("yours", { v: row.got }));
        else if (o.kind === "identify") lines.push(words("line", { v: row.want }), words("yours", { v: row.got }));
        else lines.push(`→ ${row.got}`, words(row.weight === "ok" ? "right" : row.weight));
        if ((reference || o.kind === "identify") && row.weight === "ok") lines[0] = `✓ ${lines[0]}`;
      } else if (reference) lines.push(words("old", { v: old }));
      // A single crate takes the middle bay.
      this.bay(ctx, L.bays[n === 1 ? 1 : c], { lines, done: arrived, weight: row?.weight }, size, 1);
    });

    const hero = L.hero;
    const wren = this.wren;
    wren.x = hero.x + hero.w * 0.52;
    wren.y = hero.y + hero.h - 6;
    wren.t = t;
    wren.scale = clamp((hero.h + 8) / 100, 0.55, 1.2);
    wren.pose = running ? "operate" : done ? (w.ok ? "celebrate" : "worry") : "";
    drawWren(ctx, wren);
  }

  /** Title and level's end: the hall at work, Wren beside a press. */
  poster(ctx, w, v, floor) {
    const { W, H, t, layout: L } = v;
    const s = L.tall ? 1.3 : Math.min(2.3, H / 250);
    const cx = L.tall ? W * 0.5 : W * 0.23;
    const belt = { x: L.tall ? 10 : W * 0.02, y: floor - 46, w: L.tall ? W - 20 : W * 0.46, h: 12 };
    this.belt(ctx, belt, motion.calm ? 0 : t * 30);
    const head = { x: cx - 2, y: Math.max(16, floor - (L.tall ? 190 : s * 148)), w: Math.min(150, W * 0.3), h: 58 };
    const beat = motion.calm ? 0 : Math.max(0, Math.sin(t * 2.4)) ** 8;
    this.press(ctx, head, belt.y, beat, true, false);
    text(ctx, "3x + 2", head.x + head.w / 2, head.y + head.h / 2, 28, "#2a1a02", head.w - 10);
    this.crate(ctx, head.x + head.w / 2, belt.y, 74, 46, "x = 4", 18);
    const wren = this.wren;
    wren.x = cx - 46 * s;
    wren.y = floor + 14;
    wren.t = t;
    wren.scale = s;
    wren.pose = v.mode === "done" ? "celebrate" : "";
    drawWren(ctx, wren);
    const ori = this.ori;
    ori.free = true;
    ori.x = Math.max(24 * s, wren.x - 34 * s);
    ori.y = wren.y - 128 * s;
    ori.t = t;
    ori.scale = s * 0.62;
    ori.mood = v.mode === "done" ? "eureka" : "curious";
    drawOri(ctx, ori);
  }
}
