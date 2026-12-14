// Live layer for the skill-room studio (src/views/room.js mount/unmount): pointer parallax on the diorama and the
// progress-ring celebration. Pointer movement only adds depth; keyboard and touch users see the same complete
// scene. Calm motion (html[data-a11y-motion="reduce"]) and the device's reduced-motion setting keep the still
// pose. The celebration is a class plus a status line; its memory is this tab's visit only (studio.js).
import { characterMotionAllowed } from "../ui/character-state.js";
import { ringAdvance } from "./studio.js";

const ringMemory = new Map();
let teardown = null;

function mountParallax(root) {
  const hero = root.querySelector(".room-hero.is-studio");
  const stage = hero?.querySelector(".studio-diorama");
  if (!hero || !stage || !characterMotionAllowed()) return () => {};
  let frame = 0;
  let px = 0;
  let py = 0;
  const paint = () => {
    frame = 0;
    stage.style.setProperty("--px", px.toFixed(3));
    stage.style.setProperty("--py", py.toFixed(3));
  };
  const queue = () => {
    if (!frame) frame = requestAnimationFrame(paint);
  };
  const onMove = (e) => {
    if (e.pointerType === "touch") return;
    const box = hero.getBoundingClientRect();
    if (!box.width || !box.height) return;
    px = Math.max(-1, Math.min(1, ((e.clientX - box.left) / box.width) * 2 - 1));
    py = Math.max(-1, Math.min(1, ((e.clientY - box.top) / box.height) * 2 - 1));
    stage.classList.add("is-tracking");
    queue();
  };
  const onLeave = () => {
    px = 0;
    py = 0;
    stage.classList.remove("is-tracking");
    queue();
  };
  hero.addEventListener("pointermove", onMove, { passive: true });
  hero.addEventListener("pointerleave", onLeave);
  return () => {
    hero.removeEventListener("pointermove", onMove);
    hero.removeEventListener("pointerleave", onLeave);
    if (frame) cancelAnimationFrame(frame);
  };
}

function mountCelebration(root, cheerText) {
  const box = root.querySelector(".room-hero-progress[data-ring-key]");
  if (!box) return;
  const done = Number(box.dataset.ringDone);
  if (!Number.isFinite(done)) return;
  const more = ringAdvance(ringMemory, box.dataset.ringKey, done);
  if (!more) return;
  box.classList.add("is-celebrating");
  const cheer = box.querySelector("[data-ring-cheer]");
  if (cheer) {
    cheer.textContent = cheerText(more);
    cheer.hidden = false;
  }
}

/** Start the live layer; `cheerText(n)` is the view's bilingual "+n done" line. */
export function mountStudio(root, { cheerText }) {
  teardown?.();
  const stopParallax = mountParallax(root);
  mountCelebration(root, cheerText);
  teardown = () => {
    stopParallax();
    teardown = null;
  };
}

export const unmountStudio = () => teardown?.();
