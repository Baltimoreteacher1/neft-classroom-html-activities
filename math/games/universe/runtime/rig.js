// The jointed rig: two-bone limbs, a gait whose feet stay where they land, and
// a hanging cord for scarves. Pure arithmetic, unit tested, no allocation per
// call: results are written into the object the caller passes.

/**
 * Two-bone IK. From root (ax, ay) reach for (tx, ty) with bones l1 and l2.
 * Writes the middle joint (jx, jy) and the end (ex, ey) into `o`; a target out of
 * reach gives a straight limb pointing at it. `bend` is +1 or -1.
 */
export function ik2(o, ax, ay, tx, ty, l1, l2, bend) {
  let dx = tx - ax;
  let dy = ty - ay;
  let d = Math.sqrt(dx * dx + dy * dy);
  if (d < 1e-6) {
    dx = 0;
    dy = 1;
    d = 1e-6;
  } else {
    dx /= d;
    dy /= d;
  }
  const reach = Math.min(d, (l1 + l2) * 0.9995);
  const r = Math.max(reach, Math.abs(l1 - l2) * 1.0005 + 1e-6);
  const along = (l1 * l1 - l2 * l2 + r * r) / (2 * r);
  const off = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * bend;
  o.jx = ax + dx * along - dy * off;
  o.jy = ay + dy * along + dx * off;
  o.ex = ax + dx * r;
  o.ey = ay + dy * r;
  return o;
}

/**
 * Where a foot is in the stride. `travel` is the distance the body has covered
 * (its world x times its facing), so a foot on the ground moves back under the
 * body exactly as fast as the body moves on: it is planted, at any speed.
 * Writes x (forward of the hip), y (up from the ground, >= 0), down (1 | 0) and
 * pitch (toe angle) into `o`.
 * @param {number} offset 0 for one foot, 0.5 for the other
 */
export function gait(o, travel, offset, stride, lift, duty = 0.42) {
  const cycle = stride / duty;
  let u = travel / cycle + offset;
  u -= Math.floor(u);
  if (u < duty) {
    const k = u / duty;
    o.x = stride * (0.5 - k);
    o.y = 0;
    o.down = 1;
    o.pitch = k < 0.18 ? -0.35 * (1 - k / 0.18) : k > 0.7 ? 0.7 * ((k - 0.7) / 0.3) : 0;
  } else {
    const k = (u - duty) / (1 - duty);
    const e = k * k * (3 - 2 * k);
    o.x = stride * (e - 0.5);
    // High and early behind, low in front: the heel comes up, then the knee drives.
    o.y = lift * Math.sin(Math.PI * Math.min(1, k * 1.06) ** 0.8);
    if (o.y < 0) o.y = 0;
    o.down = 0;
    o.pitch = 0.95 * (1 - k) ** 1.4 - 0.35 * k * k;
  }
  return o;
}

/** A hanging cord (Verlet): scarf, antenna, cable. Points in world units. */
export class Cord {
  constructor(n, seg) {
    this.n = n;
    this.seg = seg;
    this.x = new Float64Array(n);
    this.y = new Float64Array(n);
    this.px = new Float64Array(n);
    this.py = new Float64Array(n);
    this.live = false;
    this.left = 0;
  }
  /** Lay it out from the anchor in one direction, at rest. */
  reset(ax, ay, dx = -0.5, dy = 0.86) {
    for (let i = 0; i < this.n; i++) {
      this.x[i] = this.px[i] = ax + dx * this.seg * i;
      this.y[i] = this.py[i] = ay + dy * this.seg * i;
    }
    this.live = true;
    this.left = 0;
  }
  step(ax, ay, wind, gravity, dt) {
    if (!this.live || Math.abs(ax - this.x[0]) + Math.abs(ay - this.y[0]) > 220) this.reset(ax, ay);
    const h = 1 / 120;
    this.left = Math.min(this.left + dt, 0.05);
    const fromX = this.x[0];
    const fromY = this.y[0];
    const steps = Math.floor(this.left / h);
    for (let s = 1; s <= steps; s++) {
      this.left -= h;
      this.x[0] = fromX + ((ax - fromX) * s) / steps;
      this.y[0] = fromY + ((ay - fromY) * s) / steps;
      for (let i = 1; i < this.n; i++) {
        const vx = (this.x[i] - this.px[i]) * 0.965;
        const vy = (this.y[i] - this.py[i]) * 0.965;
        this.px[i] = this.x[i];
        this.py[i] = this.y[i];
        this.x[i] += vx + wind * h * h * (0.5 + i / this.n);
        this.y[i] += vy + gravity * h * h;
      }
      for (let it = 0; it < 4; it++)
        for (let i = 1; i < this.n; i++) {
          const dx = this.x[i] - this.x[i - 1];
          const dy = this.y[i] - this.y[i - 1];
          const d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
          const k = (d - this.seg) / d;
          if (i === 1) {
            this.x[i] -= dx * k;
            this.y[i] -= dy * k;
          } else {
            this.x[i] -= dx * k * 0.5;
            this.y[i] -= dy * k * 0.5;
            this.x[i - 1] += dx * k * 0.5;
            this.y[i - 1] += dy * k * 0.5;
          }
        }
    }
  }
}
