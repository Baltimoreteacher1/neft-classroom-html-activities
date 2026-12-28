// Skywritten — where a post and a height land on the screen. Presentation only.
//
// The whole stretch is always in the shot, so the sky is a true graph: post w is
// at X(w), height h at Y(h), and both scales are even. The camera itself only
// leans (an impact) and frames the title.

import { Camera } from "../../runtime/camera.js";
import { ease } from "../../runtime/feel.js";
import { stride } from "./rules.js";

export class SkyCamera extends Camera {
  /** What the lean closes in on, in stage units. */
  fx = 480;
  fy = 400;
  setBounds(_x, _y, w, h) {
    this.bounds = { x: 0, y: 0, w, h };
  }
  snap() {
    this.zoom = 1;
    this.pushed.set(0);
    this.x = this.y = 0;
  }
  follow(fx, fy, _face, dt) {
    const k = ease(4.2, dt);
    this.fx += (fx - this.fx) * k;
    this.fy += (fy - this.fy) * k;
    this.zoom += (1 - this.zoom) * k;
    if (Math.abs(this.zoom - 1) < 0.002) this.zoom = 1;
    this.pushed.step(0, dt);
    if (Math.abs(this.pushed.x) < 4e-4 && Math.abs(this.pushed.v) < 4e-3) this.pushed.set(0);
    const s = this.scale;
    this.x = Math.max(0, this.fx - this.fx / s);
    this.y = Math.max(0, this.fy - this.fy / s);
    if (this.shake > 0.01 && !this.reducedMotion) {
      this.seed = (this.seed * 16807) % 2147483647;
      this.sx = ((this.seed % 200) / 100 - 1) * this.shake;
      this.seed = (this.seed * 16807) % 2147483647;
      this.sy = ((this.seed % 200) / 100 - 1) * this.shake;
      this.shake *= Math.exp(-dt * 9);
    } else this.shake = this.sx = this.sy = 0;
  }
}

/** The projection. One object, eased toward the shot the scene and the open console ask for. */
export class Shot {
  x0 = 118;
  P = 62;
  K = 14;
  deck = 428;
  W = 960;
  H = 540;
  size = 1; // how large Nela and the kites are drawn
  ready = false;
  still = true;
  stack = false;
  /** @param {any} sc @param {{W: number, H: number, mode: string}} view @param {{r: number, b: number}} cover */
  aim(sc, view, cover, dt) {
    this.W = view.W;
    this.H = view.H;
    const stack = (this.stack = view.mode === "stack");
    const right = view.W - cover.r;
    const x0 = stack ? 70 : 128;
    const past = stride(sc) * (stack ? 0.7 : 1);
    const P = (right - x0 - (stack ? 20 : cover.r ? 26 : 50)) / (sc.W + past * (cover.r ? 0.2 : 0.7));
    // Beside the touch keys the words go under the numbered posts, so the road sits higher.
    const low = stack ? 148 : view.mode === "side" ? 176 : 140;
    const deck = cover.b ? Math.max(210, view.H - cover.b - 92) : view.H - low;
    const high = stack ? 34 : view.mode === "side" ? 40 : 84;
    const K = (deck - high) / sc.top;
    const k = !this.ready || dt === 0 ? 1 : ease(9, dt);
    // Still: big soft layers are painted to fit once, not on every frame of a move.
    this.still = k === 1 || Math.abs(P - this.P) * sc.W + Math.abs(deck - this.deck) + Math.abs(K - this.K) * sc.top < 0.6;
    if (this.still) {
      this.x0 = x0;
      this.P = P;
      this.K = K;
      this.deck = deck;
    }
    this.x0 += (x0 - this.x0) * k;
    this.P += (P - this.P) * k;
    this.K += (K - this.K) * k;
    this.deck += (deck - this.deck) * k;
    this.size = stack ? 0.9 : 0.86;
    this.ready = true;
  }
  X(w) {
    return this.x0 + w * this.P;
  }
  Y(h) {
    return this.deck - h * this.K;
  }
  /** Stage units back to a post and a height. */
  w(x) {
    return (x - this.x0) / this.P;
  }
  h(y) {
    return (this.deck - y) / this.K;
  }
}
