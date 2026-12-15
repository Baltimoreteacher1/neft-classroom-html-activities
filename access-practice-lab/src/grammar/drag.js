// Dragging in the grammar activities. A drop presses the same buttons a tap would, so there is one set of rules and
// nothing here knows an answer. Mouse, pen and touch; the keyboard and tapping never need this file.
const TARGET = { card: ".gp-bin", word: ".gp-built" };
const FAR = 6;

/** What a drop does, in button presses. */
function drop(kind, source, target) {
  if (kind === "card") target.querySelector("[data-ga-bin]")?.click();
  if (kind === "word") source.click();
}

export function wireDrag(stage) {
  let now = null;
  const over = (e) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest(TARGET[now.kind]);
    return el && stage.contains(el) ? el : null;
  };
  const light = (el) => {
    if (now.target === el) return;
    now.target?.classList.remove("is-over");
    el?.classList.add("is-over");
    now.target = el;
  };
  const end = (e, cancel = false) => {
    if (!now || e.pointerId !== now.id) return;
    const { source, kind, moved } = now;
    const target = moved && !cancel ? over(e) : null;
    light(null);
    source.classList.remove("is-drag");
    source.style.translate = "";
    now = null;
    if (!moved) return;
    // The browser may send its own click after a drag; only the drop below counts.
    const stop = (c) => {
      if (!c.isTrusted) return;
      c.stopPropagation();
      c.preventDefault();
    };
    document.addEventListener("click", stop, true);
    setTimeout(() => document.removeEventListener("click", stop, true), 0);
    if (target) drop(kind, source, target);
  };
  stage.addEventListener("pointerdown", (e) => {
    const source = e.target.closest("[data-drag]");
    if (now || !source || source.disabled || e.button > 0 || e.target.closest(".gp-hear")) return;
    now = { id: e.pointerId, source, kind: source.dataset.drag, x: e.clientX, y: e.clientY, moved: false, target: null };
  });
  stage.addEventListener("pointermove", (e) => {
    if (!now || e.pointerId !== now.id) return;
    const dx = e.clientX - now.x;
    const dy = e.clientY - now.y;
    if (!now.moved) {
      if (Math.hypot(dx, dy) < FAR) return;
      now.moved = true;
      now.source.setPointerCapture?.(e.pointerId);
      now.source.classList.add("is-drag");
    }
    e.preventDefault();
    now.source.style.translate = `${dx}px ${dy}px`;
    light(over(e));
  });
  stage.addEventListener("pointerup", (e) => end(e));
  stage.addEventListener("pointercancel", (e) => end(e, true));
}
