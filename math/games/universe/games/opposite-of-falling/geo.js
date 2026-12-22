// The Opposite of Falling — where things are. Pure arithmetic, no DOM.
//
// World units: x = 0 is the 0 of the chalk line, y = 0 is the ring floor, up is
// negative. A bar hangs from ropes of one fixed length L whose pivot is straight
// above 0, so a bar pulled to v sits exactly over v, and what is drawn, what is
// reached and where it arrives all come from that one number.

export const geo = { W: 960, H: 540, half: 444, floor: 392, L: 821, rest: -142, s: 1.1, range: 8, u: 50, stack: false, strip: null };

/** Fit the ring to the stage (W x H world units) and the line to `range` whole numbers each way. */
export function fit(W, H, range, stack, fine) {
  const g = geo;
  g.W = W;
  g.H = H;
  g.stack = stack;
  g.range = range;
  g.half = Math.min(444, W / 2 - (stack ? 30 : 20));
  g.s = stack && W < 700 ? (H > 660 ? 1.06 : 0.98) : 1.12;
  g.L = g.half * 1.85;
  g.rest = -127 * g.s;
  g.u = g.half / (range + 0.4);
  // On a phone the lower part of the stage is the magnifier; a wide stage has it only for fine marks.
  const tall = H > 660 ? 146 : 118;
  g.floor = stack ? H - tall - 108 : fine ? H - 200 : H - 148;
  g.strip = stack ? { x: -W / 2 + 8, y: 62, w: W - 16, h: tall } : fine ? { x: -300, y: 58, w: 600, h: 60 } : null;
  return g;
}

/** The bar over place v (a plain number, for drawing only): writes x, y and the rope's angle. */
export function barAt(o, v, g = geo) {
  o.x = v * g.u;
  o.a = Math.asin(Math.max(-0.95, Math.min(0.95, o.x / g.L)));
  o.y = g.rest - g.L * (1 - Math.cos(o.a));
  return o;
}

/* ---------- one flight, in seconds from "Let go" ---------- */
/** A held breath, then half a swing. Every bar has the same length, so every flyer keeps this time. */
export const WIND = 0.72;
export const HALF = 1.72;
/** Stillness at the top. */
export const HANG = 0.62;
export const TOP = WIND + HALF;
/** From the top into the arms. */
export const FALL = 0.4;
export const CAUGHT = TOP + HANG + FALL;
/** After a miss: a look at the empty air, then the way back and the net. */
export const LOOK = 1.15;
export const BACK = TOP + LOOK;
export const RELEASE = 0.6;
export const NET = BACK + RELEASE + 0.42;

/** Where along the swing (-1 at the start, 1 at the far end) t seconds after letting go. */
export function along(t) {
  if (t <= WIND) return -1;
  if (t >= TOP) return 1;
  return -Math.cos((Math.PI * (t - WIND)) / HALF);
}
/** When the bar passes the fraction f of its reach (-1..1), in seconds. */
export const passes = (f) => WIND + (HALF * Math.acos(Math.max(-1, Math.min(1, -f)))) / Math.PI;
