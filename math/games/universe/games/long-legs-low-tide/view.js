// Long Legs, Low Tide — where a metre lands on the screen. Presentation only.
//
// One act fits one shot, at one true scale: X(x) and Y(h) are even in both directions,
// so a 48 cm leg beside a 408 cm leg is drawn exactly as wrong as it is.

import { Camera } from "../../runtime/camera.js";
import { ease } from "../../runtime/feel.js";
import { place } from "./rules.js";

/** The stage does not scroll; the camera only leans on an impact and frames the title. */
export class TideCamera extends Camera {
  fx = 480;
  fy = 300;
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
    this.zoom = 1;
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

export class Shot {
  aim(act, view) {
    const g = (this.g = place(act));
    this.W = view.W;
    this.H = view.H;
    this.mode = view.mode;
    const stack = view.mode === "stack";
    const deep = g.D / g.u > 0.9;
    const low = stack ? 188 : deep ? 206 : view.mode === "side" ? 150 : 140;
    const top = stack ? 26 : view.mode === "side" ? 24 : 84;
    this.G = view.H - low;
    this.u = Math.min(view.W / (g.x1 - g.x0), (this.G - top) / g.high);
    // A wide screen has sand to spare on both sides; the way itself stays in the middle.
    this.ox = view.W / 2 - (this.u * (g.x0 + g.x1)) / 2;
    this.key = `${view.W}x${view.H}x${this.u.toFixed(3)}x${g.C}x${g.D}x${this.ox.toFixed(1)}`;
  }
  X(x) {
    return this.ox + x * this.u;
  }
  Y(h) {
    return this.G - h * this.u;
  }
}
