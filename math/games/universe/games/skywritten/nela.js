// Skywritten — Nela: terracotta jacket, gold scarf, one long braid and a kite reel.
// A jointed rig: planted feet, a hand that always holds the string, cloth that lags.

import { steps } from "../../runtime/cast.js";
import { ease, Spring } from "../../runtime/feel.js";
import { paint, rr } from "../../runtime/materials.js";
import { Cord, gait, ik2 } from "../../runtime/rig.js";
import { bake } from "./scenery.js";

const TAU = Math.PI * 2;
const COAT = "#c05a34";
const LEG = "#24565c";
const SKIN = "#b9774c";
const SKIN_D = "#8f5533";
const HAIR = "#2a1812";
const FA = { x: 0, y: 0, down: 0, pitch: 0 };
const FB = { x: 0, y: 0, down: 0, pitch: 0 };
const J = { jx: 0, jy: 0, ex: 0, ey: 0 };

const torso = () =>
  bake.get("n-torso", 44, 50, (g) => {
    paint(g, "cloth", (q) => {
      q.beginPath();
      q.moveTo(15, 3);
      q.quadraticCurveTo(24, 0, 30, 5);
      q.quadraticCurveTo(35, 16, 34, 29);
      q.lineTo(39, 45);
      q.quadraticCurveTo(23, 50, 7, 45);
      q.lineTo(12, 28);
      q.quadraticCurveTo(10, 14, 15, 3);
      q.closePath();
    }, 6, 1, 34, 48, { tone: COAT, fold: 15, edge: 2 });
    // A stitched belt and hem in the kite's own gold.
    g.strokeStyle = "#f2b84b";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(12, 29);
    g.quadraticCurveTo(23, 32, 34, 29);
    g.stroke();
    g.lineWidth = 1.6;
    g.setLineDash([3, 2.4]);
    g.beginPath();
    g.moveTo(9, 42);
    g.quadraticCurveTo(23, 47, 37, 42);
    g.stroke();
  }, 1.5);

const head = (mood) =>
  bake.get(`n-head${mood}`, 46, 46, (g) => {
    g.fillStyle = HAIR;
    g.beginPath();
    g.arc(21, 21, 17, 0, TAU);
    g.fill();
    const s = g.createRadialGradient(22, 18, 3, 26, 24, 18);
    s.addColorStop(0, "#d2925f");
    s.addColorStop(0.65, SKIN);
    s.addColorStop(1, SKIN_D);
    g.fillStyle = s;
    g.beginPath();
    g.moveTo(17, 12);
    g.quadraticCurveTo(38, 8, 38.5, 22);
    g.quadraticCurveTo(41.500, 26, 38, 27.500);
    g.quadraticCurveTo(37, 37, 26, 38);
    g.quadraticCurveTo(15, 36, 15, 24);
    g.closePath();
    g.fill();
    g.fillStyle = "rgba(214,100,62,.42)";
    g.beginPath();
    g.ellipse(29, 29, 4, 2.6, 0, 0, TAU);
    g.fill();
    // Fringe, swept back into the braid, with one strand of light.
    g.fillStyle = HAIR;
    g.beginPath();
    g.moveTo(39, 17);
    g.quadraticCurveTo(36, 2, 20, 3);
    g.quadraticCurveTo(3, 6, 4, 24);
    g.quadraticCurveTo(6, 35, 15, 36);
    g.quadraticCurveTo(14, 26, 18, 21);
    g.quadraticCurveTo(28, 20, 32, 12);
    g.quadraticCurveTo(34, 16, 39, 17);
    g.fill();
    g.strokeStyle = "rgba(255,196,120,.5)";
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(20, 20, 13.5, Math.PI * 1.08, Math.PI * 1.62);
    g.stroke();
    g.fillStyle = SKIN_D;
    g.beginPath();
    g.ellipse(17.500, 25, 2.6, 3.6, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#f2b84b";
    g.beginPath();
    g.arc(17, 29.5, 1.6, 0, TAU);
    g.fill();
    // Face.
    g.strokeStyle = "#1c0f0a";
    g.lineCap = "round";
    g.lineWidth = 1.9;
    const eye = (x) => {
      if (mood === "glad") {
        g.beginPath();
        g.arc(x, 24.5, 2.6, Math.PI * 1.1, Math.PI * 1.9);
        g.stroke();
        return;
      }
      if (mood === "blink") {
        g.beginPath();
        g.moveTo(x - 2, 24);
        g.lineTo(x + 2, 24);
        g.stroke();
        return;
      }
      const up = mood === "up" ? -1 : 0;
      g.fillStyle = "#fff6e6";
      g.beginPath();
      g.ellipse(x, 23, 2.9, mood === "gasp" ? 3.9 : 3.3, 0, 0, TAU);
      g.fill();
      g.fillStyle = "#1c0f0a";
      g.beginPath();
      g.arc(x + 0.7, 23.2 + up, 2, 0, TAU);
      g.fill();
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(x, 22.2 + up, 0.7, 0, TAU);
      g.fill();
    };
    eye(27);
    eye(35);
    g.lineWidth = 1.5;
    const brow = mood === "sad" ? 1.6 : mood === "gasp" ? -2 : 0;
    g.beginPath();
    g.moveTo(24.500, 18 + brow);
    g.lineTo(29.500, 17.4 - brow);
    g.moveTo(33.500, 17.4 - brow);
    g.lineTo(37, 18 + brow);
    g.stroke();
    g.beginPath();
    if (mood === "gasp" || mood === "glad") {
      g.fillStyle = "#6d2117";
      g.ellipse(32.500, 31.4, 2.7, mood === "gasp" ? 3.2 : 2.4, 0, 0, mood === "gasp" ? TAU : Math.PI);
      g.fill();
    } else if (mood === "sad") {
      g.arc(32.500, 33.5, 2.8, Math.PI * 1.15, Math.PI * 1.85);
      g.stroke();
    } else {
      g.arc(32, 29.4, 3.2, Math.PI * 0.12, Math.PI * 0.82);
      g.stroke();
    }
  }, 1.6);

const reel = () =>
  bake.get("n-reel", 20, 20, (g) => {
    paint(g, "wood", (q) => rr(q, 7, 1, 6, 18, 2), 7, 1, 6, 18, { tone: "#8a5a30" });
    paint(g, "cloth", (q) => rr(q, 3, 5, 14, 10, 4), 3, 5, 14, 10, { tone: "#f2dfae", fold: 10 });
  }, 1.4);

function limb(ctx, x0, y0, x1, y1, x2, y2, w, tone, edge) {
  ctx.lineCap = ctx.lineJoin = "round";
  for (const [k, c] of [[w + 2, edge], [w, tone]]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = k;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
}

export class Nela {
  braid = new Cord(7, 5.2);
  scarf = new Cord(6, 5);
  lean = new Spring(120, 15);
  turn = 1;
  travel = 0;
  lastX = null;
  down = 0;
  run = 0;
  hand = { x: 0, y: 0 };
  hx = 12;
  hy = -58;
  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x: number, y: number, s: number, face: number, t: number, pose: string, calm: boolean, up: number}} p up: does she hold a string
   */
  draw(ctx, p, dt) {
    const { s, calm, pose } = p;
    const dx = this.lastX === null || Math.abs(p.x - this.lastX) > 70 ? 0 : (p.x - this.lastX) / s;
    this.lastX = p.x;
    this.travel += dx * p.face;
    const speed = dt ? Math.abs(dx) / dt : 0;
    const moving = speed > 12 && pose !== "drag";
    this.run += ((moving ? 1 : 0) - this.run) * ease(12, dt);
    this.turn += (p.face - this.turn) * (calm ? 1 : ease(16, dt));
    const flip = Math.abs(this.turn) < 0.16 ? 0.16 * Math.sign(this.turn || 1) : this.turn;
    const fast = Math.min(1, speed / 260);
    const lean = this.lean.step(pose === "drag" ? -0.42 : pose === "push" ? 0.24 : this.run * (0.08 + fast * 0.16), dt);
    gait(FA, this.travel, 0, 34, 13, 0.44);
    gait(FB, this.travel, 0.5, 34, 13, 0.44);
    const down = FA.down + FB.down * 2;
    if (moving && down & ~this.down) steps.n++;
    this.down = down;
    const beat = calm ? 0 : p.t;
    const hop = pose === "glad" && !calm ? Math.abs(Math.sin(beat * 6.4)) * 9 : 0;
    const bob = this.run * (calm ? 0 : Math.cos((this.travel / 77) * Math.PI * 4 + 0.9) * 2) + (1 - this.run) * Math.sin(beat * 2.2) * 0.6;
    const sit = pose === "sit" ? 17 : 0;
    const hipY = -38 + bob - hop + sit + (pose === "push" ? 3 : 0);

    // Her shadow, thrown right by the low sun.
    ctx.fillStyle = "rgba(6,28,38,.3)";
    ctx.beginPath();
    ctx.ellipse(p.x + 9 * s, p.y + 1, 27 * s, 4.6 * s, 0, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(s * flip, s);
    const r = this.run;
    const legs = [
      [FB, -4.5, "#173e44", "#0d2a30"],
      [FA, 3.5, LEG, "#123439"],
    ];
    const foot = (f, stand, i) => {
      if (pose === "drag") return [16 + i * 7, 0, -0.5];
      if (pose === "sit") return [25 + i * 5, -2, -0.9];
      return [f.x * r + stand * (1 - r) + (pose === "push" ? -6 + i * -9 : 0), -f.y * r - hop * 0.7, f.pitch * r];
    };
    const bodyX = Math.sin(lean) * 26;
    const shX = 1 + bodyX;
    const shY = hipY - 25 + Math.abs(lean) * 4;
    // Far arm swings, or helps with the push.
    const swing = Math.sin((this.travel / 77) * TAU) * 13 * r;
    let ax = shX - 3 - swing;
    let ay = shY + 24;
    if (pose === "push") {
      ax = shX + 21;
      ay = shY + 10;
    } else if (pose === "glad") {
      ax = shX - 15;
      ay = shY - 21;
    } else if (pose === "drag") {
      ax = shX + 17;
      ay = shY - 13;
    } else if (pose === "sit") {
      ax = shX - 14;
      ay = shY + 21;
    }
    ik2(J, shX - 2, shY + 5, ax, ay, 13.5, 13, 1);
    limb(ctx, shX - 2, shY + 5, J.jx, J.jy, J.ex, J.ey, 6.4, "#8d3f24", "#5d2715");
    legs.forEach(([f, stand, tone, edge], i) => {
      const [fx, fy, pitch] = foot(f, stand, i);
      ik2(J, i ? 2 : -2, hipY, fx, fy - 5, 18.5, 18, -1);
      limb(ctx, i ? 2 : -2, hipY, J.jx, J.jy, J.ex, J.ey, 8, tone, edge);
      ctx.save();
      ctx.translate(J.ex, J.ey);
      ctx.rotate(pitch);
      ctx.fillStyle = "#3a2013";
      rr(ctx, -5, -2, 15, 7.4, 3.4);
      ctx.fill();
      ctx.fillStyle = "#8a5226";
      rr(ctx, -4.4, -2.4, 13, 5, 2.8);
      ctx.fill();
      ctx.restore();
    });
    const headX = shX + 2 + Math.sin(lean) * 6;
    const headY = shY - 11 + (pose === "sad" ? 3 : 0) + (calm ? 0 : Math.sin(beat * 2.2 + 0.7) * 0.4);
    this.cloth(ctx, headX, headY, shX, shY, p, dt, speed);
    // Coat.
    const T = torso();
    ctx.save();
    ctx.translate(0, hipY + 9);
    ctx.rotate(lean * 0.9);
    ctx.scale(1, 1 + (calm ? 0 : Math.sin(beat * 2.2) * 0.012));
    ctx.drawImage(T.img, -22, -41, T.w, T.h);
    ctx.restore();
    const mood = pose === "glad" ? "glad" : pose === "drag" ? "gasp" : pose === "sad" || pose === "sit" ? "sad" : (beat + 1) % 4.1 < 0.13 ? "blink" : p.up ? "up" : "calm";
    const H = head(mood);
    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(lean * 0.4 + (p.up && pose === "fly" ? -0.12 : 0) + (pose === "sad" ? 0.16 : 0));
    ctx.drawImage(H.img, -21, -25, H.w, H.h);
    ctx.restore();
    // Scarf knot, over the collar.
    ctx.fillStyle = "#c98a1f";
    rr(ctx, shX - 8, shY - 2, 18, 8.4, 4.2);
    ctx.fill();
    ctx.fillStyle = "#f7c65f";
    rr(ctx, shX - 7.4, shY - 2.4, 16.6, 6, 3);
    ctx.fill();
    // Near arm: up on the string, or on the mast.
    let tx = shX + 5 + swing;
    let ty = shY + 25;
    if (pose === "push") {
      tx = shX + 23;
      ty = shY + 4;
    } else if (pose === "glad") {
      tx = shX + 15;
      ty = shY - 22;
    } else if (pose === "drag") {
      tx = shX + 20;
      ty = shY - 18;
    } else if (p.up) {
      tx = shX + 17;
      ty = shY - 7;
    } else if (pose === "sad") ty = shY + 22;
    const k = calm ? 1 : ease(15, dt);
    this.hx += (tx - this.hx) * k;
    this.hy += (ty - this.hy) * k;
    ik2(J, shX + 2, shY + 5, this.hx, this.hy, 13.5, 13.5, -1);
    limb(ctx, shX + 2, shY + 5, J.jx, J.jy, J.ex, J.ey, 7, COAT, "#7a3219");
    ctx.fillStyle = SKIN_D;
    ctx.beginPath();
    ctx.arc(J.ex, J.ey, 4.6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = SKIN;
    ctx.beginPath();
    ctx.arc(J.ex - 0.5, J.ey - 0.7, 3.8, 0, TAU);
    ctx.fill();
    if (p.up || pose === "glad") {
      const R = reel();
      ctx.drawImage(R.img, J.ex - 8, J.ey - 11, R.w, R.h);
    }
    ctx.restore();
    this.hand.x = p.x + J.ex * s * flip;
    this.hand.y = p.y + (J.ey - 4) * s;
  }

  /** Braid and scarf: hung from the head and neck in stage units, so turning swings them. */
  cloth(ctx, headX, headY, shX, shY, p, dt, speed) {
    const wind = p.calm ? 0 : -(40 + speed * 0.9) * p.face + Math.sin(p.t * 2.6) * 60;
    const step = p.calm ? 0.016 : dt;
    const a = this.braid;
    const b = this.scarf;
    // The cords live in her own frame, before it is flipped.
    a.step(headX - 13, headY + 3, wind * p.face, 640, step);
    b.step(shX - 6, shY + 2, wind * p.face * 2.2 - 60, 420, step);
    ctx.lineCap = ctx.lineJoin = "round";
    const trace = (c) => {
      ctx.beginPath();
      ctx.moveTo(c.x[0], c.y[0]);
      for (let i = 1; i < c.n; i++) ctx.lineTo(c.x[i], c.y[i]);
    };
    ctx.strokeStyle = "#8f5c12";
    ctx.lineWidth = 8;
    trace(b);
    ctx.stroke();
    ctx.strokeStyle = "#f2b84b";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = HAIR;
    for (let i = 0; i < a.n - 1; i++) {
      ctx.beginPath();
      ctx.ellipse((a.x[i] + a.x[i + 1]) / 2, (a.y[i] + a.y[i + 1]) / 2, 4.6 - i * 0.35, 4, 0, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = "#1fa6a2";
    ctx.beginPath();
    ctx.arc(a.x[a.n - 1], a.y[a.n - 1], 3.1, 0, TAU);
    ctx.fill();
  }
  rest() {
    this.lastX = null;
    this.braid.live = this.scarf.live = false;
  }
}
