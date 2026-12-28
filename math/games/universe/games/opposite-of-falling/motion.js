// The Opposite of Falling — how a flight feels. From the seconds since "Let go" to a
// pose: pull, held breath, drop, the rush through 0, the slowing, the stillness at
// the top, then the arms or the net. Pure arithmetic over the caller's pose object.

import { clamp01, inCubic, inOut, lerp, outBack, span } from "../../runtime/feel.js";
import { along, BACK, barAt, CAUGHT, FALL, geo, HALF, HANG, LOOK, RELEASE, TOP, WIND } from "./geo.js";

const bar = { x: 0, y: 0, a: 0 };
/** Read smooth keys: k = [time, value, time, value, ...]. */
function keys(k, u) {
  if (u <= k[0]) return k[1];
  for (let i = 2; i < k.length; i += 2) if (u < k[i]) return lerp(k[i - 1], k[i + 1], inOut((u - k[i - 2]) / (k[i] - k[i - 2])));
  return k[k.length - 1];
}
// Through half a swing: the body trails, snaps through the bottom, then leads with the feet.
const BODY = [0, 0.1, 0.24, 0.46, 0.5, 0.06, 0.74, -0.66, 0.92, -0.42, 1, -0.3];
const LEGS = [0, 0.1, 0.22, 0.62, 0.5, 0.12, 0.72, -0.74, 1, -0.12];
const KNEE = [0, 0.12, 0.24, 0.3, 0.5, 0.04, 0.7, 0.1, 0.9, 0.3, 1, 0.5];

/** The far net's sag under a landing: how deep at `since` seconds. */
export const sag = (since) => (since < 0 ? 0 : 40 * Math.exp(-since * 2.6) * Math.cos(since * 7.4));

function put(p, x, y, a, legA, bend, s, k, d) {
  p.x = x;
  p.y = y;
  p.a = a;
  const len = k.leg * 2 * s * (1 - bend * 0.46);
  // Down the legs: straight below the hips, swung by legA.
  const la = a + legA;
  const dx = -Math.sin(la);
  const dy = Math.cos(la);
  const w = 3.4 * s;
  p.f1x = x + dx * len - dy * -w * 0.4;
  p.f1y = y + dy * len;
  p.f2x = x + dx * len * 0.96 + w * d;
  p.f2y = y + dy * len * 0.96 - w * 0.6;
  p.toe = la * d * 0.6 + 0.9;
}
/** Hands `reach` from the shoulders at angle `b` (0 = straight up the page), `apart` of each other. */
function hands(p, k, s, b1, b2, reach = 1) {
  const sx = p.x + Math.sin(p.a) * k.torso * s;
  const sy = p.y - Math.cos(p.a) * k.torso * s;
  const r = k.arm * 2 * s * reach;
  p.h1x = sx + Math.sin(b1) * r;
  p.h1y = sy - Math.cos(b1) * r;
  p.h2x = sx + Math.sin(b2) * r;
  p.h2y = sy - Math.cos(b2) * r;
}

/**
 * A flyer `t` seconds after letting go from place v (a plain number).
 * o.caught, o.catcherY; returns the bar it is on (x, y, a) and writes the pose.
 * @param {any} p pose @param {any} k body @param {{caught: boolean, tuck?: number, spin?: number}} o
 */
export function fly(p, k, v, t, o) {
  const s = p.s;
  const d = v > 0 ? -1 : 1; // the way of the flight
  const stand = (k.torso + 26) * s; // hips below the bar while standing on the ladder
  const hang = (k.torso + k.arm * 1.92) * s;
  p.lx = d * 0.6;
  p.ly = 0;
  p.head = 0;
  p.sx = p.sy = 1;
  p.knee = 1;
  p.elbow = -1;
  p.face = d;
  if (t < WIND) {
    // Up on the toes, back against the rope, and a breath held.
    barAt(bar, v);
    const pull = t < 0 ? 0 : inOut(span(t, 0.04, 0.42));
    const go = inCubic(span(t, 0.56, WIND));
    const sink = pull * 7 * (1 - go);
    put(p, bar.x - d * (25 + pull * 8 - go * 14) * s, bar.y + (stand + sink * s) , -d * 0.04 - d * 0.2 * pull + d * 0.42 * go, 0, 0.1 + pull * 0.32, s, k, d);
    const fy = bar.y + stand + k.leg * 1.94 * s;
    p.f1x = bar.x - d * 31 * s;
    p.f2x = bar.x - d * 18 * s;
    p.f1y = p.f2y = fy;
    p.toe = 0;
    p.h1x = bar.x - d * 1.5 * s;
    p.h2x = bar.x + d * 1.5 * s;
    p.h1y = p.h2y = bar.y;
    p.mood = t < 0 ? "calm" : "hold";
    p.head = -0.05 - pull * 0.1;
    p.ly = pull * 0.4;
    return bar;
  }
  const u = clamp01((t - WIND) / HALF);
  if (t < TOP || t < TOP + HANG * 0.42) {
    barAt(bar, -v * along(t));
    const over = Math.min(1, Math.abs(v * geo.u) / 200); // a small hop has a small whip
    const amp = 0.45 + 0.55 * over;
    // t past TOP: weightless. The legs float up and everything goes quiet.
    const f = span(t, TOP - 0.2, TOP + HANG * 0.42);
    const a = -bar.a + d * (keys(BODY, u) * amp - f * 0.12);
    const off = o.air ? 0 : 1 - inOut(span(u, 0, 0.2)); // still stepping off the ladder
    const tuck = o.tuck || 0;
    const hx = bar.x - Math.sin(a) * hang * (1 - tuck * 0.3);
    const hy = bar.y + Math.cos(a) * hang * (1 - tuck * 0.3);
    put(p, lerp(hx, bar.x - d * 19 * s, off), lerp(hy, bar.y + stand, off), a + d * 0.38 * off, d * keys(LEGS, u) * amp - d * 1.5 * tuck, keys(KNEE, u) + f * 0.1 + tuck * 0.5, s, k, d);
    p.h1x = bar.x - 3.4 * s;
    p.h2x = bar.x + 3.4 * s;
    p.h1y = p.h2y = bar.y;
    p.mood = u < 0.2 ? "hold" : u < 0.86 ? "joy" : "wow";
    p.head = d * 0.0 + (u > 0.8 ? -0.12 : 0.1);
    p.ly = u > 0.8 ? 0.7 : 0;
    return bar;
  }
  // Past the top.
  barAt(bar, -v);
  const topA = -bar.a + d * (-0.3 * (0.45 + 0.55 * Math.min(1, Math.abs(v * geo.u) / 200)) - 0.12);
  const bx = bar.x - Math.sin(topA) * hang;
  const by = bar.y + Math.cos(topA) * hang;
  if (o.caught) {
    const h = span(t, TOP + HANG * 0.42, TOP + HANG);
    const f = span(t, TOP + HANG, CAUGHT);
    // Hands open, knees come up: hanging on nothing at all.
    const lap = -50 * s;
    const lift = Math.sin(h * Math.PI * 0.62) * 11 * s;
    const x = lerp(bx, bar.x + d * 9 * s, inOut(h));
    const y = lerp(by - lift, lap, f * f);
    const a = lerp(topA, -d * 1.18, inOut(Math.max(h * 0.55, f)));
    const since = t - CAUGHT;
    const dip = since > 0 ? Math.exp(-since * 6) * Math.sin(since * 19) * 9 * s : 0;
    put(p, x, y + dip, a, d * -0.7 * Math.max(h, f), 0.5 + 0.1 * h, s, k, d);
    if (since < 0) {
      hands(p, k, s, -0.9 - h * 0.5, 0.9 + h * 0.5, 0.92);
      p.mood = "wow";
    } else {
      // Held a moment, then up onto the shoulder with both arms wide.
      const up = inOut(span(since, 0.34, 0.78));
      const wave = Math.sin(since * 9) * 0.22 * span(since, 0.7, 1);
      if (up > 0) {
        const sx = bar.x - d * 7 * s;
        const sy = -101 * s - Math.sin(up * Math.PI) * 24 * s;
        put(p, lerp(x, sx, up), lerp(y + dip, sy, up), lerp(a, -d * 0.06, up), 0, 0.5, s, k, d);
        p.f1x = lerp(p.f1x, p.x + d * 17 * s, up);
        p.f2x = lerp(p.f2x, p.x - d * 17 * s, up);
        p.f1y = lerp(p.f1y, p.y + 27 * s, up);
        p.f2y = lerp(p.f2y, p.y + 24 * s, up);
        p.toe = 0.5;
      }
      hands(p, k, s, lerp(d * -0.4, -0.95 + wave, up), lerp(d * 0.75, 0.95 + wave, up), 0.96);
      p.mood = since < 0.12 ? "shut" : "joy";
    }
    p.head = -0.1;
    p.ly = since > 0 ? -0.2 : 0.8;
    if (o.free) o.free.v = h > 0.02 ? 1 : 0;
    return swingEmpty(-v, t - (TOP + HANG * 0.42));
  }
  if (t < BACK) {
    // Nobody there. One hand on the bar, a look down, a look around, a small shrug.
    const q = t - (TOP + HANG * 0.42);
    const settle = inOut(span(q, 0, 0.35));
    const sway = Math.sin(q * 3.2) * 0.05;
    const a = lerp(topA, -bar.a * 0.5, settle) + sway;
    put(p, bar.x - Math.sin(a) * hang, bar.y + Math.cos(a) * hang, a, lerp(-d * 0.12, 0, settle) - sway * 2, 0.2, s, k, d);
    hands(p, k, s, 0, d * 0.5, 0.9);
    p.h1x = bar.x;
    p.h1y = bar.y;
    // The free hand shades the eyes.
    const g = inOut(span(q, 0.12, 0.4)) * (1 - inOut(span(q, LOOK - 0.5, LOOK - 0.28)));
    const hx = p.x + Math.sin(a) * (k.torso + k.neck) * s;
    const hy = p.y - Math.cos(a) * (k.torso + k.neck) * s;
    p.h2x = lerp(p.h2x, hx + d * 15 * s, g);
    p.h2y = lerp(p.h2y, hy - 8 * s, g);
    p.mood = q < 0.45 ? "wow" : "worry";
    p.lx = q < 0.55 ? 0.8 : -0.8;
    p.ly = 0.8;
    p.head = q < 0.55 ? 0.16 : 0.02;
    return bar;
  }
  // Back down the same arc, a somersault, and the net.
  const q = t - BACK;
  const w = Math.PI / HALF;
  p.face = -d;
  if (q < RELEASE) {
    barAt(bar, -v * Math.cos(w * q));
    const a = -bar.a - d * 0.3 * Math.sin((q / RELEASE) * Math.PI * 0.8);
    put(p, bar.x - Math.sin(a) * hang, bar.y + Math.cos(a) * hang, a, -d * 0.3, 0.2, s, k, -d);
    p.h1x = bar.x - 3 * s;
    p.h2x = bar.x + 3 * s;
    p.h1y = p.h2y = bar.y;
    p.mood = "calm";
    return bar;
  }
  tumble(p, k, v, q - RELEASE, d, hang);
  barAt(bar, -v * Math.cos(w * q) * Math.exp(-(q - RELEASE) * 0.5));
  return bar;
}

const free = { x: 0, y: 0, a: 0 };
/** The empty bar rocks at the far end, then drifts home. */
function swingEmpty(v, q) {
  const w = Math.PI / HALF;
  return barAt(free, v * Math.cos(w * Math.max(0, q - 0.1)) * Math.exp(-Math.max(0, q) * 0.45));
}

export const NET_Y = -30;
/** Where the net is met: the point the fall itself leads to. */
export function netX(v) {
  const w = Math.PI / HALF;
  const x = -v * geo.u * Math.cos(w * RELEASE);
  const vx = v * geo.u * w * Math.sin(w * RELEASE);
  return Math.max(-geo.half * 0.6, Math.min(geo.half * 0.6, x + vx * 0.32));
}
const DROP = 0.42;
const HOP = 0.86;
function tumble(p, k, v, q, d, hang) {
  const s = p.s;
  const w = Math.PI / HALF;
  barAt(bar, -v * Math.cos(w * RELEASE));
  const a0 = -bar.a - d * 0.3 * Math.sin(Math.PI * 0.8);
  const x0 = bar.x - Math.sin(a0) * hang;
  const y0 = bar.y + Math.cos(a0) * hang;
  const x1 = netX(v);
  const y1 = NET_Y - 12 * s;
  if (q < DROP) {
    // One turn, tucked, on the way down.
    const f = q / DROP;
    const tk = Math.sin(f * Math.PI);
    put(p, lerp(x0, x1, f), y0 + (y1 - y0) * f * f - tk * 10 * s, a0 + (-d * Math.PI * 1.5 - a0) * inOut(f), d * 1.5 * tk, 0.3 + tk * 0.6, s, k, -d);
    hands(p, k, s, p.a - 2 * tk - 0.4, p.a + 2 * tk + 0.4, 0.8);
    p.mood = "wow";
    return;
  }
  const n = q - DROP;
  const deep = sag(n);
  if (n < HOP + 0.24) {
    // Deep into the net, up again, laughing.
    const hop = span(n, 0.24, HOP + 0.24);
    const up = Math.sin(hop * Math.PI) * 58 * s;
    const x = x1 - d * -14 * hop * s;
    put(p, x, y1 + Math.max(0, deep) * (hop > 0 ? 1 - hop : 1) - up, -d * (Math.PI * 1.5 + Math.PI * 0.5 * inOut(hop)), 0, 0.35, s, k, -d);
    hands(p, k, s, p.a - 1.1, p.a + 1.1, 0.95);
    p.mood = n < 0.16 ? "shut" : "joy";
    return;
  }
  // On the feet, a wobble, a bow to nobody in particular.
  const m = n - HOP - 0.24;
  const dip = Math.exp(-m * 4) * Math.cos(m * 15) * 8 * s;
  const y = NET_Y - k.leg * 1.8 * s + dip;
  const bow = inOut(span(m, 0.3, 0.6)) * (1 - inOut(span(m, 1, 1.3)));
  put(p, x1 + d * 14 * s, y, -d * 0.9 * bow, d * 0.9 * bow, 0.1, s, k, -d);
  p.f1x = p.x - 7 * s;
  p.f2x = p.x + 7 * s;
  p.f1y = p.f2y = NET_Y + Math.max(0, dip);
  p.toe = 0;
  hands(p, k, s, -d * (1 + bow * 0.6) - 0.6 * (1 - bow), d * 0.6 + 1.1 * (1 - bow), 0.9);
  p.mood = "joy";
}

/**
 * The one who catches, at x, t seconds after "Let go". `at`: when the flyer lands in
 * these arms (seconds) or -1; look: where the flyer is.
 */
export function stand(p, k, x, t, look, o) {
  const s = p.s;
  p.sx = p.sy = 1;
  p.knee = 1;
  p.elbow = 1;
  p.toe = 0;
  p.head = 0;
  const leg = k.leg * 2 * s;
  const breathe = Math.sin(p.t * 1.7 + p.seed) * 0.8 * s;
  const dx = look.x - x;
  if (Math.abs(dx) > 14) p.face = dx > 0 ? 1 : -1;
  // Arms open just before the flyer comes, a wind-up with a little overshoot.
  const open = t < 0 ? 0 : outBack(span(t, TOP - 0.42, TOP - 0.06));
  const land = o.caught ? t - CAUGHT : -1;
  const hit = land > 0 ? Math.exp(-land * 5.2) * Math.cos(land * 13) : 0;
  const drop = (land > 0 ? 9 * hit : 0) + open * 3;
  const y = -leg * 0.96 + drop * s + breathe * (1 - open);
  p.x = x - p.face * 2 * s;
  p.y = y;
  p.a = land > 0 ? -p.face * 0.1 * hit : p.face * -0.07 * open;
  p.f1x = x - p.face * (9 + open * 7) * s;
  p.f2x = x + p.face * (9 + open * 7) * s;
  p.f1y = p.f2y = -3.4 * s;
  const cy = y - k.torso * s;
  if (land > 0) {
    // Cradled: one arm under the back, one under the knees.
    p.face = o.from || p.face;
    const up = inOut(span(land, 0.34, 0.78));
    p.h1x = x - p.face * lerp(13, 34 + Math.sin(land * 9) * 3 * up, up) * s;
    p.h2x = x + p.face * lerp(15, 17, up) * s;
    p.h1y = lerp(-40 * s + 9 * hit * s, cy - 18 * s, up);
    p.h2y = lerp(-40 * s + 9 * hit * s, cy + 9 * s, up);
    p.mood = "joy";
    p.lx = 0;
    p.ly = -0.3;
    p.head = -0.08 + Math.sin(land * 9) * 0.03;
    return;
  }
  const idle = Math.sin(p.t * 1.1 + p.seed * 2) * 2;
  const up = o.caught ? open : open * (1 - inOut(span(t, BACK - 0.4, BACK + 0.1)));
  p.h1x = x - p.face * lerp(22, 35, up) * s;
  p.h2x = x + p.face * lerp(22, 35, up) * s;
  p.h1y = lerp(cy + 27 * s + idle, cy - 25 * s, up);
  p.h2y = lerp(cy + 27 * s - idle, cy - 25 * s, up);
  const far = Math.hypot(dx, look.y - cy) || 1;
  p.lx = (Math.abs(dx) / far) * 0.9;
  p.ly = ((look.y - cy) / far) * 0.9;
  p.head = -0.22 * Math.max(0, -p.ly);
  p.mood = t < 0 ? "calm" : t < TOP + HANG ? (t > TOP - 0.3 ? "wow" : "calm") : "worry";
}
export { FALL };

/** Several swings on end: `back` more after the first, a turn at each far end, then the last one lands. */
const NEXT = {};
export function manySwings(p, k, v, t, o, back, turn) {
  const lap = turn + TOP - WIND;
  const n = Math.max(0, Math.min(back, Math.floor((t - TOP - turn) / lap) + 1));
  const q = t - n * lap;
  const from = n % 2 ? -v : v;
  if (n < back && q >= TOP) return fly(p, k, from, TOP - 0.001, o);
  if (!n) return fly(p, k, from, q, o);
  NEXT.caught = o.caught;
  NEXT.tuck = o.tuck;
  NEXT.air = 1;
  return fly(p, k, from, q + 0.001, NEXT);
}

/** Standing in the light: t seconds since the light came, or less than 0 while it is dark. */
export function bow(p, k, x, t, dir, glum) {
  const s = p.s;
  const leg = k.leg * 2 * s;
  p.sx = p.sy = 1;
  p.knee = 1;
  p.elbow = 1;
  p.toe = 0;
  p.face = dir;
  const hop = t > 0 && !glum ? Math.abs(Math.sin(clamp01(t / 0.5) * Math.PI)) * 13 * s : 0;
  const b = t > 0 ? inOut(span(t, 0.55, 0.85)) * (1 - inOut(span(t, 1.5, 1.8))) : 0;
  p.x = x - dir * 2 * s;
  p.y = -leg * 0.96 - hop + Math.sin(p.t * 1.7 + p.seed) * 0.7 * s;
  p.a = glum ? 0 : dir * 0.55 * b;
  p.f1x = x - dir * 8 * s;
  p.f2x = x + dir * 8 * s;
  p.f1y = p.f2y = -3.4 * s - hop;
  const up = t > 0 ? inOut(span(t, 0, 0.25)) : 0;
  const cy = p.y - k.torso * s;
  const w = k.wide * s;
  const r = k.arm * 1.7 * s;
  if (glum) {
    // A shrug: both palms up.
    p.h1x = x - dir * (w + 13 * s * up);
    p.h2x = x + dir * (w + 13 * s * up);
    p.h1y = p.h2y = lerp(cy + r * 0.8, cy + 8 * s, up);
    p.mood = up > 0.5 ? "worry" : "calm";
  } else {
    p.h1x = x - dir * (w + r * 0.72 * up);
    p.h2x = lerp(x + dir * w, x + dir * (w + r * 0.8), up);
    p.h1y = lerp(cy + r * 0.8, cy + 4 * s, up);
    p.h2y = lerp(cy + r * 0.8, cy - r * 0.7, up * (1 - b)) + b * r * 0.6;
    p.mood = up > 0.4 ? "joy" : "calm";
  }
  p.head = 0;
  p.lx = 0;
  p.ly = 0;
}

/** The three still pictures of a flight, for reduced motion: the start, 0, the arrival. */
export const still = (t, caught) => (t < WIND ? -0.1 : t < TOP ? WIND + HALF / 2 : caught ? (t < CAUGHT ? TOP : CAUGHT + 0.7) : t < BACK ? TOP + HANG : 20);
/** From here on a caught flyer sits behind the catcher's head, up on the shoulders. */
export const ALOFT = CAUGHT + 0.56;
