// Pointer dragging for cards and tiles. It is always an extra: every card is also a button (pick it up) and every
// place is also a button (put it down), so nothing depends on being able to drag.
const START = 6; // px of travel before a press becomes a drag

/**
 * @param root   the area that holds the cards and places
 * @param card   selector of something that can be dragged; on touch it must be gripped by [data-eg-grip]
 * @param place  selector of somewhere it can land
 * @param onDrop (cardEl, placeEl) => void
 * @returns cleanup
 */
export function enableDrag(root, { card, place, onDrop }) {
  let now = null; // { el, x, y, ghost, over }
  const over = (x, y) => document.elementFromPoint(x, y)?.closest(place) || null;
  const mark = (next) => {
    if (now.over === next) return;
    now.over?.classList.remove("is-over");
    next?.classList.add("is-over");
    now.over = next;
  };
  const stop = () => {
    if (!now) return;
    now.over?.classList.remove("is-over");
    now.ghost?.remove();
    now.el.classList.remove("is-lifted");
    now = null;
  };
  const down = (e) => {
    const el = e.target.closest(card);
    if (!el || el.disabled || !root.contains(el) || (e.pointerType === "mouse" ? e.button !== 0 : !e.target.closest("[data-eg-grip]"))) return;
    now = { el, x: e.clientX, y: e.clientY, pointer: e.pointerId, ghost: null, over: null };
  };
  const move = (e) => {
    if (!now || e.pointerId !== now.pointer) return;
    const dx = e.clientX - now.x;
    const dy = e.clientY - now.y;
    if (!now.ghost) {
      if (Math.hypot(dx, dy) < START) return;
      const box = now.el.getBoundingClientRect();
      const ghost = now.el.cloneNode(true);
      ghost.removeAttribute("id");
      ghost.setAttribute("aria-hidden", "true");
      ghost.classList.add("eg-ghost");
      Object.assign(ghost.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px` });
      document.body.append(ghost);
      now.ghost = ghost;
      now.el.classList.add("is-lifted");
    }
    e.preventDefault();
    now.ghost.style.transform = `translate(${dx}px, ${dy}px) rotate(1.5deg)`;
    mark(over(e.clientX, e.clientY));
  };
  const up = (e) => {
    if (!now || e.pointerId !== now.pointer) return;
    const { el, ghost, over: target } = now;
    stop();
    if (!ghost) return;
    // The browser sends a click after a drag: swallow that one, so the card is not also picked up.
    const swallow = (c) => {
      c.stopPropagation();
      c.preventDefault();
    };
    window.addEventListener("click", swallow, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);
    if (target && root.contains(target)) onDrop(el, target);
  };
  root.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", move, { passive: false });
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", stop);
  return () => {
    stop();
    root.removeEventListener("pointerdown", down);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", stop);
  };
}
