// Luma Show Me: runs validated actions on the page. Every action passes validateAction() first; there is no path
// from text (typed, spoken or model-written) to the DOM except through the allowlists in contract.js.
//   show   spotlight a [data-luma-target] element: dim the page, ring the element, scroll it into view, move focus
//          to it (or into it), and tell the avatar where to look and point.
//   go     a same-origin page from ROUTE_ALLOW. When the family is in the middle of something in Luma (a role-play,
//          a lesson), the caller confirms first.
import { ROUTE_ALLOW, TARGETS, validateAction } from "./contract.js";

/** Find a target on this page (only ids from TARGETS; never a free selector). */
export function findTarget(id) {
  if (!Object.prototype.hasOwnProperty.call(TARGETS, id)) return null;
  // The first one that is actually on screen (a header control can exist twice: one for phones, one for desktop).
  // A target may name the page's own selector (the language toggle's markup is pinned by its own test).
  const sel = TARGETS[id].select || `[data-luma-target="${id}"]`;
  for (const el of document.querySelectorAll(sel))
    if (el.getClientRects().length && !el.closest("[hidden]")) return el;
  return null;
}

/** Targets that exist on the current page, so Luma offers only what it can really show. */
export const presentTargets = () => Object.keys(TARGETS).filter((id) => findTarget(id));

let ring = null;
let shade = null;
let cleanup = null;

export const spotlightActive = () => Boolean(ring);

export function clearSpotlight() {
  cleanup?.();
  cleanup = null;
  ring?.remove();
  shade?.remove();
  ring = shade = null;
}

/**
 * Spotlight a target. `onPlace(x, y)` gets the target's centre (viewport px) so the avatar can look/point at it.
 * Escape, a click on the shade or `clearSpotlight()` ends it. Returns false when the target is not on this page.
 */
export function spotlight(id, { label = "", onPlace, reduced = false, returnFocus = null } = {}) {
  const el = findTarget(id);
  if (!el) return false;
  clearSpotlight();
  shade = document.createElement("div");
  shade.className = "luma-shade";
  shade.setAttribute("aria-hidden", "true");
  ring = document.createElement("div");
  ring.className = "luma-ring";
  ring.setAttribute("role", "status");
  ring.setAttribute("aria-live", "polite");
  const tag = document.createElement("span");
  tag.className = "luma-ring-tag";
  tag.textContent = label;
  ring.append(tag);
  document.body.append(shade, ring);
  const place = () => {
    const r = el.getBoundingClientRect();
    const pad = 8;
    ring.style.left = `${Math.max(4, r.left - pad)}px`;
    ring.style.top = `${Math.max(4, r.top - pad)}px`;
    ring.style.width = `${Math.min(window.innerWidth - 8, r.width + pad * 2)}px`;
    ring.style.height = `${r.height + pad * 2}px`;
    onPlace?.(r.left + r.width / 2, r.top + Math.min(r.height / 2, 60));
  };
  el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
  place();
  const onScroll = () => requestAnimationFrame(place);
  const onKey = (e) => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    clearSpotlight();
    returnFocus?.focus?.();
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  document.addEventListener("keydown", onKey, true);
  shade.addEventListener("click", clearSpotlight);
  const t = setTimeout(place, reduced ? 0 : 450);
  cleanup = () => {
    clearTimeout(t);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
    document.removeEventListener("keydown", onKey, true);
  };
  // Focus the element itself when it can take focus, else its first control, so keyboard users land there too.
  let focusable = el.matches("a,button,input,select,textarea,[tabindex]")
    ? el
    : el.querySelector("a,button,input,select,textarea,[tabindex]:not([tabindex='-1'])");
  // A plain region (a section of text) takes focus itself, so a screen reader reads what Luma is showing.
  if (!focusable) {
    el.setAttribute("tabindex", "-1");
    focusable = el;
  }
  if (focusable) setTimeout(() => focusable.focus({ preventScroll: true }), reduced ? 0 : 500);
  return true;
}

/** Navigate to an allowlisted route. Returns false (and does nothing) for anything else. */
export function go(route) {
  if (!ROUTE_ALLOW.includes(route)) return false;
  if (location.pathname === route) return true;
  location.assign(route);
  return true;
}

export { validateAction };
