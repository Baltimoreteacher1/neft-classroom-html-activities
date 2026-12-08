// Living version of the hero art (rive/hero-board). Decoration only: the bars are illustrative, never student
// data. The hero sits outside #piApp and survives renders, so it mounts once, after load, and is then updated.
// The <img> stays on the page and is hidden only once the graphic has drawn.
//
// Parallax is a CSS shift here, not a Rive listener: the art lies behind the hero text, so its canvas never
// receives the pointer. The domain pills are aria-hidden decoration, so they respond to hover only.
import { readPrefs } from "./prefs.js";

const DOMAINS = ["listening", "reading", "speaking", "writing"];
const SHIFT_PX = 12;
let classMode = "sample";
let scheduled = false;
let handle = null;

const whenIdle = (fn) =>
  globalThis.requestIdleCallback ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200);

function listen(hero, host) {
  const legend = hero.querySelector(".pi-domain-legend");
  legend?.addEventListener("pointerover", (e) => {
    handle.update({ focusDomain: DOMAINS.find((d) => e.target.closest(`.is-${d}`)) || "all" });
  });
  legend?.addEventListener("pointerleave", () => handle.update({ focusDomain: "all" }));
  hero.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const box = hero.getBoundingClientRect();
    const x = readPrefs().prefersReducedMotion
      ? 0
      : (0.5 - (e.clientX - box.left) / box.width) * SHIFT_PX;
    host.style.setProperty("--pi-hero-shift", `${x.toFixed(1)}px`);
  });
  hero.addEventListener("pointerleave", () => host.style.removeProperty("--pi-hero-shift"));
}

function build(mount) {
  const hero = document.querySelector(".pi-hero");
  const img = hero?.querySelector(".pi-hero-scene");
  if (!img || img.hidden) return;
  const art = document.createElement("div");
  art.className = "pi-hero-art-box";
  art.setAttribute("aria-hidden", "true");
  const host = document.createElement("div");
  host.className = "pi-rive pi-rive-hero-art";
  art.append(host);
  img.before(art);
  handle = mount(host, {
    id: "hero-board",
    bind: { classMode, focusDomain: "all" },
    fit: "contain",
    fallback: () => {
      img.hidden = false;
      art.remove();
    },
  });
  handle.ready.then((drawn) => {
    if (!drawn) return;
    // Two frames so the canvas has painted before the image goes.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        art.classList.add("is-on");
        img.hidden = true;
        listen(hero, host);
      }),
    );
  });
}

export function attach({ ws, mount }) {
  classMode = ws.mode === "demo" ? "sample" : "mine";
  handle?.update({ classMode });
  if (scheduled) return;
  scheduled = true;
  const start = () => whenIdle(() => build(mount));
  if (document.readyState === "complete") start();
  else addEventListener("load", start, { once: true });
}
