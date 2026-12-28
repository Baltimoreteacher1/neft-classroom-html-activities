// Feel: how things move. Pure arithmetic (no DOM), so it is unit tested.
//
// Everything here is PRESENTATION. The simulation never waits for a hit-stop,
// never reads a spring and never sees a camera push: the world is still the plain
// JSON in sim.js, stepping at its own fixed rate, so rewind and replay hash the same.

export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a, b, k) => a + (b - a) * k;
/** 0..1 progress of `t` through [a, b]. */
export const span = (t, a, b) => clamp01((t - a) / (b - a));
/** Frame-rate independent smoothing: how far to move toward a target in `dt`. */
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

export const inOut = (x) => x * x * (3 - 2 * x);
export const outCubic = (x) => 1 - (1 - x) ** 3;
export const inCubic = (x) => x * x * x;
export const outBack = (x, s = 1.70158) => 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2;
export function outBounce(x) {
  if (x < 1 / 2.75) return 7.5625 * x * x;
  if (x < 2 / 2.75) return 7.5625 * (x -= 1.5 / 2.75) * x + 0.75;
  if (x < 2.5 / 2.75) return 7.5625 * (x -= 2.25 / 2.75) * x + 0.9375;
  return 7.5625 * (x -= 2.625 / 2.75) * x + 0.984375;
}

/**
 * Anticipation, action, settle, as one curve: 0 -> dips to -wind -> strikes past
 * 1 -> rings down to exactly 1. `t` in seconds since the machine was told to move.
 * @param {number} t
 * @param {{wind?: number, windT?: number, strikeT?: number, ring?: number, settleT?: number}} [o]
 */
export function strike(t, o = STRIKE) {
  const windT = o.windT ?? 0.16;
  const strikeT = o.strikeT ?? 0.12;
  const settleT = o.settleT ?? 0.5;
  const wind = o.wind ?? 0.14;
  if (t <= 0) return 0;
  if (t < windT) return -wind * Math.sin((t / windT) * Math.PI * 0.5);
  if (t < windT + strikeT) return lerp(-wind, 1, inCubic((t - windT) / strikeT));
  const u = (t - windT - strikeT) / settleT;
  if (u >= 1) return 1;
  return 1 + (o.ring ?? 0.16) * Math.sin(u * Math.PI * 3) * (1 - u) ** 2;
}
const STRIKE = {};

/** A damped spring. Fixed sub-steps: the same frames give the same motion. */
export class Spring {
  constructor(stiffness = 170, damping = 16, x = 0) {
    this.k = stiffness;
    this.c = damping;
    this.x = x;
    this.v = 0;
  }
  step(target, dt) {
    let left = Math.min(dt, 0.1);
    while (left > 1e-6) {
      const h = left > 1 / 120 ? 1 / 120 : left;
      this.v += ((target - this.x) * this.k - this.v * this.c) * h;
      this.x += this.v * h;
      left -= h;
    }
    return this.x;
  }
  kick(v) {
    this.v += v;
  }
  set(x) {
    this.x = x;
    this.v = 0;
  }
}

/**
 * The show's clock. It runs with real time until `hit()` holds it for a few
 * hundredths of a second, so an impact lands. The simulation's clock is separate.
 */
export class ShowClock {
  constructor() {
    this.t = 0;
    this.hold = 0;
    this.debt = 0;
    this.enabled = true;
  }
  hit(seconds) {
    if (this.enabled) this.hold = Math.max(this.hold, Math.min(0.14, seconds));
  }
  /** Advance by real `dt`; returns how much show time passed. A hold is paid back at once. */
  step(dt) {
    const held = Math.min(this.hold, dt);
    this.hold -= held;
    this.debt += held;
    const back = held ? 0 : Math.min(this.debt, dt * 0.5);
    this.debt -= back;
    const passed = dt - held + back;
    this.t += passed;
    return passed;
  }
}

/**
 * Cues in order on the show's clock: wind up, hit, dust, line. Built when a thing
 * happens, never in a frame.
 *   seq.play(show.t, [[0, windUp], [0.18, hit], [0.5, settle]])
 */
export class Sequencer {
  constructor() {
    this.cues = [];
  }
  play(now, cues) {
    for (const [at, run] of cues) this.cues.push({ at: now + at, run });
    this.cues.sort((a, b) => a.at - b.at);
  }
  step(now) {
    while (this.cues.length && this.cues[0].at <= now) this.cues.shift().run();
  }
  clear() {
    this.cues.length = 0;
  }
}

/** A screen transition: an iris that closes on (x, y) and opens again. Screen space. */
export class Wipe {
  constructor() {
    this.t = 1;
    this.len = 0.55;
    this.x = 0.5;
    this.y = 0.55;
  }
  /** Start fully closed and open on the point (fractions of the frame). */
  open(x = 0.5, y = 0.55, len = 0.55) {
    this.t = 0;
    this.len = len;
    this.x = x;
    this.y = y;
  }
  step(dt) {
    if (this.t < 1) this.t = Math.min(1, this.t + dt / this.len);
  }
  draw(ctx, w, h, color = "#04141c") {
    if (this.t >= 1) return;
    const far = Math.hypot(w, h);
    const r = far * inOut(this.t);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.arc(w * this.x, h * this.y, Math.max(0.01, r), 0, Math.PI * 2, true);
    ctx.fill();
  }
}
