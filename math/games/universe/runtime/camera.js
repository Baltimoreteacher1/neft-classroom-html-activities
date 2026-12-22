// Camera for the Math Gaming Runtime. Presentation only: it reads the world and
// is never part of it, so it is free to smooth, look ahead and shake without
// touching determinism.

import { setLevelView } from "./materials.js";
import { Spring } from "./feel.js";

export class Camera {
  constructor(viewW, viewH) {
    this.w = viewW;
    this.h = viewH;
    this.x = 0;
    this.y = 0;
    this.zoom = 1;
    this.targetZoom = 1;
    this.look = 0;
    this.shake = 0;
    this.sx = 0;
    this.sy = 0;
    this.bounds = { x: 0, y: 0, w: viewW, h: viewH };
    /** World units of the view a console covers, on the right and at the bottom. */
    this.cover = { r: 0, b: 0 };
    this.reducedMotion = false;
    this.seed = 1;
    /** Device pixels per unit, so the world lands on whole pixels and stays sharp. */
    this.px = 1;
    /** A push in: extra zoom that springs back to nothing (see push()). */
    this.pushed = new Spring(120, 15);
  }

  get scale() {
    return this.zoom * (1 + Math.max(-0.05, Math.min(0.14, this.pushed.x)));
  }

  /** The part of the world the student can see, in world units. */
  get viewW() {
    return (this.w - this.cover.r) / this.scale;
  }

  get viewH() {
    return (this.h - this.cover.b) / this.scale;
  }

  resize(viewW, viewH) {
    this.w = viewW;
    this.h = viewH;
  }

  setBounds(x, y, w, h) {
    this.bounds = { x, y, w, h };
  }

  /** Jump straight to a focus point (level start, rewind, reality switch). */
  snap(fx, fy) {
    this.x = fx - this.viewW / 2;
    this.y = fy - this.viewH / 2;
    this.look = 0;
    this.pushed.set(0);
    this.clamp();
  }

  /** Hold a composed shot: (x, y) sits at the fractions (fx, fy) of the view. */
  frame(x, y, zoom, fx, fy) {
    this.zoom = zoom;
    this.look = 0;
    this.pushed.set(0);
    this.x = x - this.viewW * fx;
    this.y = y - this.viewH * fy;
    this.clamp();
  }

  /** Lean in on an impact and spring back. Presentation only; still under reduced motion. */
  push(amount) {
    if (!this.reducedMotion) this.pushed.kick(amount * 22);
  }

  /**
   * Ease toward a focus point with look-ahead in the facing direction.
   * @param {number} fx @param {number} fy focus (world px)
   * @param {number} face -1 | 0 | 1
   * @param {number} dt seconds of display time
   */
  follow(fx, fy, face, dt) {
    const k = 1 - Math.exp(-dt * 6);
    this.look += (face * 90 - this.look) * (1 - Math.exp(-dt * 2.2));
    this.zoom += (this.targetZoom - this.zoom) * k;
    this.pushed.step(0, dt);
    // Come to rest exactly, so still layers can be copied instead of resampled.
    if (Math.abs(this.pushed.x) < 4e-4 && Math.abs(this.pushed.v) < 4e-3) this.pushed.set(0);
    const vw = this.viewW;
    const vh = this.viewH;
    this.x += (fx + this.look - vw / 2 - this.x) * k;
    // Vertical: a soft dead zone so small hops do not move the frame.
    const ty = fy - vh * 0.56;
    const dy = ty - this.y;
    // Beside an open console there is no height to spare for one.
    const slack = this.cover.b ? 0 : 28;
    if (Math.abs(dy) > slack) this.y += (dy - Math.sign(dy) * slack) * k;
    this.clamp();
    if (this.shake > 0.01 && !this.reducedMotion) {
      this.seed = (this.seed * 16807) % 2147483647;
      this.sx = ((this.seed % 200) / 100 - 1) * this.shake;
      this.seed = (this.seed * 16807) % 2147483647;
      this.sy = ((this.seed % 200) / 100 - 1) * this.shake;
      this.shake *= Math.exp(-dt * 9);
    } else {
      this.shake = 0;
      this.sx = this.sy = 0;
    }
  }

  clamp() {
    const b = this.bounds;
    const vw = this.viewW;
    const vh = this.viewH;
    this.x = Math.max(b.x, Math.min(b.x + b.w - vw, this.x));
    this.y = Math.max(b.y, Math.min(b.y + b.h - vh, this.y));
    if (b.w < vw) this.x = b.x + (b.w - vw) / 2;
    if (b.h < vh) this.y = b.y + (b.h - vh) / 2;
  }

  /** Small impact kick; ignored under reduced motion (a flash-free alternative is the caller's cue). */
  kick(amount) {
    if (!this.reducedMotion) this.shake = Math.min(7, Math.max(this.shake, amount));
  }

  /** Apply the world transform; pair with ctx.restore(). */
  begin(ctx) {
    ctx.save();
    const z = this.scale;
    const p = z * this.px;
    setLevelView(z === 1);
    ctx.scale(z, z);
    ctx.translate(-Math.round((this.x + this.sx) * p) / p, -Math.round((this.y + this.sy) * p) / p);
  }

  /** Offset for a parallax layer at `depth` (0 = fixed sky, 1 = world). */
  parallax(depth) {
    return -(this.x + this.sx) * depth;
  }
}
