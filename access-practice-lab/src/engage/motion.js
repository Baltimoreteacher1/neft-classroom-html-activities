// Motion for the engagement layer. Under calm motion (the Comfort setting or the OS request) nothing travels, spins or
// bursts: animate() runs a short fade at most, so a state change is still visible.
import { characterMotionAllowed } from "../ui/character-state.js";
import { TOKENS } from "./tokens.js";

export const motionOK = () => characterMotionAllowed();

/** Web Animations with the calm-motion rule built in. Resolves when the animation ends, is cancelled or cannot run. */
export function animate(el, frames, { time = "pop", ease = "out", ...rest } = {}) {
  if (!el?.animate) return Promise.resolve();
  const calm = !motionOK();
  const run = el.animate(calm ? [{ opacity: 0.6 }, { opacity: 1 }] : frames, {
    duration: calm ? 120 : (TOKENS.time[time] ?? time),
    easing: calm ? "linear" : (TOKENS.ease[ease] ?? ease),
    ...(calm ? {} : rest),
  });
  return run.finished.then(
    () => {},
    () => {},
  );
}

export const pop = (el) =>
  animate(el, [{ transform: "scale(1)" }, { transform: "scale(1.045)", offset: 0.4 }, { transform: "scale(1)" }], { ease: "spring" });

export const shake = (el) =>
  animate(
    el,
    [0, -5, 5, -3, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
    { time: "shake", ease: "inOut" },
  );

/** A ring of color from the middle of `el`. Decoration only, hidden from assistive technology, gone when it ends. */
export function burst(el, { count = 14 } = {}) {
  if (!el || !motionOK()) return;
  const box = el.getBoundingClientRect();
  if (!box.width) return;
  const layer = Object.assign(document.createElement("div"), { className: "eg-burst" });
  layer.setAttribute("aria-hidden", "true");
  layer.style.left = `${box.left + box.width / 2}px`;
  layer.style.top = `${box.top + box.height / 2}px`;
  const colors = TOKENS.color.burst;
  for (let i = 0; i < count; i++) {
    const dot = document.createElement("i");
    const angle = (i / count) * Math.PI * 2;
    const far = Math.min(150, box.width / 2) * (i % 2 ? 0.75 : 1);
    dot.style.background = colors[i % colors.length];
    layer.append(dot);
    dot.animate(
      [
        { transform: "translate(0,0) scale(1)", opacity: 1 },
        { transform: `translate(${Math.cos(angle) * far}px, ${Math.sin(angle) * far * 0.6}px) scale(1)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${Math.cos(angle) * far * 1.1}px, ${Math.sin(angle) * far * 0.6 + 18}px) scale(.3)`, opacity: 0 },
      ],
      { duration: TOKENS.time.burst, easing: TOKENS.ease.out, fill: "forwards" },
    );
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), TOKENS.time.burst + 50);
}
