// Future Language Lab: depth. The mission picture and the character card tilt a few degrees toward the pointer and
// catch a moving highlight, so the scene reads as a lit object with layers instead of a flat card. One delegated
// listener, presentation only. Off for calm motion and for touch (no hover): the static shading still shows.
import { reducedMotion } from "./stage-motion.js";

const TARGETS = ".fl-stage-card, .fl-live";
const MAX_TILT = 4.5; // degrees
let bound = false;

/** Tilt and highlight position for a pointer at fractional (fx, fy) inside the card, each in 0..1. */
export function tiltFor(fx, fy, max = MAX_TILT) {
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const x = clamp(fx) - 0.5;
  const y = clamp(fy) - 0.5;
  return { rx: +(-y * 2 * max).toFixed(2), ry: +(x * 2 * max).toFixed(2), gx: Math.round(clamp(fx) * 100), gy: Math.round(clamp(fy) * 100) };
}

function reset(card) {
  card.style.removeProperty("--fl-rx");
  card.style.removeProperty("--fl-ry");
  card.removeAttribute("data-tilting");
}

export function bindDepth() {
  if (bound || typeof document === "undefined") return;
  bound = true;
  let active = null;
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || reducedMotion()) return;
    const card = e.target.closest?.(TARGETS);
    if (active && active !== card) reset(active);
    active = card || null;
    if (!card) return;
    const r = card.getBoundingClientRect();
    const t = tiltFor((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    card.style.setProperty("--fl-rx", `${t.rx}deg`);
    card.style.setProperty("--fl-ry", `${t.ry}deg`);
    card.style.setProperty("--fl-gx", `${t.gx}%`);
    card.style.setProperty("--fl-gy", `${t.gy}%`);
    card.setAttribute("data-tilting", "");
  });
  document.addEventListener("pointerleave", () => active && reset(active), true);
}
