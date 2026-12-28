// Small helpers every arcade file shares: bilingual text, escaping, exact fractions for labels, seeded picks.
import { getLang } from "../lang-state.js";

export const L = (en, es) => ({ en, es });
export const pick = (value) =>
  value && typeof value === "object" ? value[getLang()] || value.en : (value ?? "");
export const isEs = () => getLang() === "es";
export const esc = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
// A real minus sign everywhere a number is shown.
export const minus = (value) => String(value).replace(/-(?=[\d.])/g, "−");

export const oneOf = (list, rng = Math.random) => list[Math.floor(rng() * list.length)];
export const between = (lo, hi, rng = Math.random) => lo + Math.floor(rng() * (hi - lo + 1));
export function shuffled(list, rng = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
// n/d as a simplified fraction or mixed number: 6/4 -> "1 1/2", 8/8 -> "1".
export function fractionText(n, d) {
  const sign = n < 0 ? "−" : "";
  const g = gcd(n, d) || 1;
  const top = Math.abs(n) / g;
  const bottom = d / g;
  const whole = Math.floor(top / bottom);
  const rest = top % bottom;
  if (!rest) return `${sign}${whole}`;
  return `${sign}${whole ? `${whole} ` : ""}${rest}/${bottom}`;
}
// Stars reward thinking: they fall with wrong tries, never with time.
export const starsFor = (misses) => (misses <= 1 ? 3 : misses <= 4 ? 2 : 1);
