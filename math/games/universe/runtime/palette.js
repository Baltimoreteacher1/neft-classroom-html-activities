// The Math Universe palette, and the rule that keeps every blend inside it.
//
// The site allows no violet, and `validate:no-purple` reads real pixels. A dark
// blue whose hue sits at 220 drifts to indigo as soon as a warm glow or a dusk
// sky is laid over it, so every cool colour here sits on the teal side of navy
// (hue 196..206) and `safe()` moves any colour a game passes in to the same side.

export const PAL = {
  navy: "#0b2030",
  navy2: "#12344a",
  navy3: "#1f4e69",
  teal: "#1fa6a2",
  tealInk: "#0f6f6c",
  tealGlow: "#6fe3d8",
  sage: "#9cb99a",
  sageDeep: "#5f8368",
  gold: "#f2b84b",
  goldDeep: "#c98a1f",
  terra: "#d9734e",
  terraDeep: "#a84f31",
  cream: "#f4ecd8",
  ink: "#eef6f8",
  muted: "#a9c2cd",
  ok: "#7bdc8f",
  warn: "#f2b45a",
  shadow: "rgba(2,13,18,0.45)",
};

/** "#rgb" | "#rrggbb" | "rgb(a)(...)" -> [r, g, b, a]. */
export function parse(c) {
  if (c[0] === "#") {
    const s = c.length < 6 ? c.replace(/^#(.)(.)(.)$/, "#$1$1$2$2$3$3") : c;
    const n = Number.parseInt(s.slice(1, 7), 16);
    return [n >> 16, (n >> 8) & 255, n & 255, 1];
  }
  const m = c.match(/[\d.]+/g) || [0, 0, 0];
  return [+m[0], +m[1], +m[2], m[3] === undefined ? 1 : +m[3]];
}

const css = (r, g, b, a = 1) =>
  a >= 1
    ? `#${((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1)}`
    : `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;

/** Blend two colours; bake-time only (it builds a string). */
export function mix(a, b, k) {
  const p = parse(a);
  const q = parse(b);
  return css(
    p[0] + (q[0] - p[0]) * k,
    p[1] + (q[1] - p[1]) * k,
    p[2] + (q[2] - p[2]) * k,
    p[3] + (q[3] - p[3]) * k,
  );
}
export const lighten = (c, k) => mix(c, "#fff6e0", k);
export const darken = (c, k) => mix(c, "#04141c", k);
export function alpha(c, a) {
  const p = parse(c);
  return `rgba(${p[0]},${p[1]},${p[2]},${a})`;
}

export function hueOf(r, g, b) {
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const d = mx - mn;
  if (!d) return { h: 0, s: 0, l: mx / 255 };
  const l = (mx + mn) / 510;
  const s = d / 255 / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}

/** The gate's own pixel rule (tools/validate-no-purple.mjs), for tests and for safe(). */
export function isViolet(r, g, b) {
  if (Math.max(r, g, b) < 72 || Math.max(r, g, b) - Math.min(r, g, b) < 36) return false;
  const { h, s, l } = hueOf(r, g, b);
  return l > 0.08 && s > 0.1 && h >= 230 && h <= 320 && (h >= 235 || s >= 0.35);
}

const COOL = 203;
const memo = new Map();
/**
 * The same colour on the teal side of navy. Blues past 206 turn back to 203 and
 * roses past 330 turn to terracotta; everything else is returned as it came.
 */
export function safe(c) {
  const had = memo.get(c);
  if (had) return had;
  const [r, g, b, a] = parse(c);
  const { h, s, l } = hueOf(r, g, b);
  let out = c;
  if (s > 0.06 && h > COOL + 3 && h < 356) {
    const t = h < 330 ? COOL : 13;
    const k = (1 - Math.abs(2 * l - 1)) * s;
    const x = k * (1 - Math.abs(((t / 60) % 2) - 1));
    const m = l - k / 2;
    const rgb = t < 60 ? [k, x, 0] : [0, x, k];
    out = css((rgb[0] + m) * 255, (rgb[1] + m) * 255, (rgb[2] + m) * 255, a);
  }
  if (memo.size < 500) memo.set(c, out);
  return out;
}
