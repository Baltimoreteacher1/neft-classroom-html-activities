// Live layer for the skill room (src/views/room.js mount/unmount): the progress-ring celebration. It is a class plus
// a status line, so calm motion (html[data-a11y-motion="reduce"]) and the device's reduced-motion setting still get the
// readable text; only the animation is skipped (room-studio.css). The memory is this tab's visit only (studio.js).
import { ringAdvance } from "./studio.js";

const ringMemory = new Map();

/** Celebrate a rise in finished activities seen since this room was last drawn in this tab. `cheerText(n)` is bilingual. */
export function mountCelebration(root, { cheerText }) {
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

export const unmountCelebration = () => {};
