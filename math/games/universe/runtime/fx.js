// Shaped particles. Same `emit()` as the engine's ParticlePool (the games already
// call it), plus `burst(kind, ...)`: steam that swells, drops that stretch along
// their fall, crumbs that tumble, sparks, dust, rings and confetti. Typed arrays
// sized once; nothing is allocated while drawing.

import { Baker, dice } from "./materials.js";
import { PAL } from "./palette.js";

export const KIND = { spark: 0, steam: 1, drop: 2, crumb: 3, dust: 4, ring: 5, confetti: 6, splat: 7, heart: 8 };
//               gravity, drag, life, size, grow
const LAW = [
  [260, 2.4, 0.6, 3.2, 0], // spark
  [-46, 1.1, 1.7, 13, 26], // steam
  [760, 0.2, 0.9, 4, 0], // drop
  [820, 0.6, 1.3, 4.6, 0], // crumb
  [-14, 3.2, 0.75, 7, 20], // dust
  [0, 0, 0.42, 10, 190], // ring
  [170, 1.9, 2.1, 5, 0], // confetti
  [0, 0, 1.6, 9, 0], // splat
  [-60, 1.4, 1.3, 9, 3], // heart
];

const bake = new Baker();
const puff = (key, color) =>
  bake.get(key, 48, 48, (g) => {
    const r = dice(9);
    for (let i = 0; i < 9; i++) {
      const x = 24 + (r() - 0.5) * 18;
      const y = 24 + (r() - 0.5) * 18;
      const c = g.createRadialGradient(x, y, 0, x, y, 15);
      c.addColorStop(0, `rgba(${color},.26)`);
      c.addColorStop(1, `rgba(${color},0)`);
      g.fillStyle = c;
      g.fillRect(0, 0, 48, 48);
    }
  });

export class Fx {
  constructor(capacity, palette) {
    this.capacity = capacity;
    this.palette = palette;
    for (const k of ["x", "y", "vx", "vy", "life", "max", "size", "rot", "spin"])
      this[k] = new Float32Array(capacity);
    this.kind = new Uint8Array(capacity);
    this.color = new Uint8Array(capacity);
    this.cursor = 0;
    this.alive = 0;
    /** 0 turns particles off (low graphics); reduced motion keeps only what stands still. */
    this.scale = 1;
    this.calm = false;
    this.r = dice(20261221);
  }

  add(kind, x, y, vx, vy, size, life, color) {
    const i = this.cursor;
    this.cursor = (i + 1) % this.capacity;
    this.kind[i] = kind;
    this.x[i] = x;
    this.y[i] = y;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.size[i] = size;
    this.life[i] = this.max[i] = life;
    this.color[i] = color;
    this.rot[i] = this.r() * 6.28;
    this.spin[i] = (this.r() - 0.5) * 14;
    this.alive = 1;
  }

  /** The engine pool's call: a cone of sparks. */
  emit(x, y, count, speed, color, angle = -Math.PI / 2, spread = Math.PI, life = 0.7) {
    this.burst("spark", x, y, { count, speed, color, angle, spread, life });
    if (count >= 20) {
      this.burst("confetti", x, y, { count: Math.round(count * 0.6), speed: speed * 1.3, spread: 2.2 });
      this.burst("ring", x, y, { count: 1, speed: 0, color });
    }
  }

  /** @param {keyof typeof KIND} kind @param {{count?: number, speed?: number, color?: number, angle?: number, spread?: number, life?: number, size?: number, w?: number}} [o] */
  burst(kind, x, y, o = {}) {
    const k = KIND[kind];
    if (this.calm && k !== KIND.splat) return;
    const law = LAW[k];
    const r = this.r;
    const n = Math.round((o.count ?? 8) * this.scale);
    for (let i = 0; i < n; i++) {
      const a = (o.angle ?? -Math.PI / 2) + (r() - 0.5) * (o.spread ?? 1.4);
      const s = (o.speed ?? 90) * (0.35 + r() * 0.75);
      this.add(
        k,
        x + (r() - 0.5) * (o.w ?? 0),
        y,
        Math.cos(a) * s,
        Math.sin(a) * s,
        (o.size ?? law[3]) * (0.65 + r() * 0.7),
        (o.life ?? law[2]) * (0.7 + r() * 0.5),
        o.color ?? (kind === "confetti" ? Math.floor(r() * this.palette.length) : 0),
      );
    }
  }

  update(dt) {
    if (!this.alive) return;
    let alive = 0;
    for (let i = 0; i < this.capacity; i++) {
      if (this.life[i] <= 0) continue;
      alive = 1;
      const law = LAW[this.kind[i]];
      const damp = Math.max(0, 1 - law[1] * dt);
      this.life[i] -= dt;
      this.vx[i] *= damp;
      this.vy[i] = this.vy[i] * damp + law[0] * dt;
      this.x[i] += this.vx[i] * dt;
      this.y[i] += this.vy[i] * dt;
      this.size[i] += law[4] * dt;
      this.rot[i] += this.spin[i] * dt;
      if (this.kind[i] === KIND.confetti) this.x[i] += Math.sin(this.rot[i]) * 22 * dt;
    }
    this.alive = alive;
  }

  render(ctx) {
    if (!this.alive) return;
    const steam = puff("steam", "255,248,232");
    const dust = puff("dust", "196,178,142");
    ctx.lineCap = "round";
    for (let i = 0; i < this.capacity; i++) {
      const life = this.life[i];
      if (life <= 0) continue;
      const k = life / this.max[i];
      const x = this.x[i];
      const y = this.y[i];
      const s = this.size[i];
      const c = this.palette[this.color[i]];
      switch (this.kind[i]) {
        case KIND.steam:
        case KIND.dust:
          ctx.globalAlpha = Math.min(1, k * 1.5) * Math.min(1, (1 - k) * 6 + 0.2);
          ctx.drawImage((this.kind[i] === KIND.steam ? steam : dust).img, x - s, y - s, s * 2, s * 2);
          break;
        case KIND.spark:
        case KIND.drop: {
          const drop = this.kind[i] === KIND.drop;
          ctx.globalAlpha = Math.min(1, k * 2.4);
          ctx.strokeStyle = c;
          ctx.lineWidth = drop ? s : s * (0.35 + k * 0.65);
          const len = drop ? 0.022 : 0.045;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - this.vx[i] * len, y - this.vy[i] * len);
          ctx.stroke();
          break;
        }
        case KIND.ring:
          ctx.globalAlpha = k * 0.8;
          ctx.strokeStyle = c;
          ctx.lineWidth = 1 + k * 5;
          ctx.beginPath();
          ctx.ellipse(x, y, s, s * 0.8, 0, 0, Math.PI * 2);
          ctx.stroke();
          break;
        case KIND.splat:
          ctx.globalAlpha = Math.min(1, k * 2.5);
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.ellipse(x, y, s, s * 0.32, 0, 0, Math.PI * 2);
          ctx.ellipse(x + s * 1.2, y + 1, s * 0.3, s * 0.13, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        case KIND.heart: {
          ctx.globalAlpha = Math.min(1, k * 2);
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.moveTo(x, y + s * 0.8);
          ctx.bezierCurveTo(x - s * 1.3, y - s * 0.1, x - s * 0.6, y - s, x, y - s * 0.3);
          ctx.bezierCurveTo(x + s * 0.6, y - s, x + s * 1.3, y - s * 0.1, x, y + s * 0.8);
          ctx.fill();
          break;
        }
        default: {
          // Crumbs tumble; confetti turns edge-on as it falls.
          const a = this.rot[i];
          const w = s;
          const h = this.kind[i] === KIND.confetti ? s * 0.62 * Math.cos(a * 1.7) : s * 0.75;
          const cs = Math.cos(a);
          const sn = Math.sin(a);
          ctx.globalAlpha = Math.min(1, k * 3);
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.moveTo(x - cs * w + sn * h, y - sn * w - cs * h);
          ctx.lineTo(x + cs * w + sn * h * 0.7, y + sn * w - cs * h * 0.7);
          ctx.lineTo(x + cs * w * 0.8 - sn * h, y + sn * w * 0.8 + cs * h);
          ctx.lineTo(x - cs * w * 0.9 - sn * h * 0.8, y - sn * w * 0.9 + cs * h * 0.8);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  clear() {
    this.life.fill(0);
    this.alive = 0;
  }
}

/** The runtime's particle colours, by index. The first six are the ones games already use. */
export const FX_COLORS = [PAL.gold, PAL.tealGlow, PAL.cream, PAL.terra, PAL.ok, PAL.sage, "#c4552e", "#f6d98a", "#8a5a34"];
