// The fox guide: one small SVG with five poses. The pose is picture only; the words beside it carry the message, so the
// drawing is hidden from assistive technology. foxHTML() draws it, setFox() changes the pose and the line.
import { html, raw } from "../util.js";
import { animate, motionOK } from "./motion.js";

export const POSES = Object.freeze(["idle", "listening", "thinking", "cheer", "encourage"]);

const EYES = {
  idle: '<circle cx="46" cy="56" r="3.6"/><circle cx="74" cy="56" r="3.6"/>',
  listening: '<circle cx="46" cy="56" r="3.6"/><circle cx="74" cy="56" r="3.6"/>',
  thinking: '<circle cx="48" cy="53" r="3.6"/><circle cx="76" cy="53" r="3.6"/>',
  cheer: '<path d="M41 57q5-7 10 0M69 57q5-7 10 0" fill="none" stroke-width="3.4" stroke-linecap="round" class="fx-line"/>',
  encourage: '<circle cx="46" cy="57" r="3.6"/><circle cx="74" cy="57" r="3.6"/>',
};
const MOUTH = {
  idle: "M54 75q6 5 12 0",
  listening: "M55 75q5 3 10 0",
  thinking: "M56 76h8",
  cheer: "M52 73q8 12 16 0z",
  encourage: "M53 74q7 6 14 0",
};
const PAWS = {
  idle: '<ellipse cx="44" cy="112" rx="9" ry="6"/><ellipse cx="76" cy="112" rx="9" ry="6"/>',
  listening: '<ellipse cx="44" cy="112" rx="9" ry="6"/><path d="M84 100q16-14 14-38" class="fx-arm"/>',
  thinking: '<ellipse cx="44" cy="112" rx="9" ry="6"/><path d="M82 104q4-14-10-20" class="fx-arm"/>',
  cheer: '<path d="M36 100Q18 88 16 68M84 100q18-12 20-32" class="fx-arm"/>',
  encourage: '<ellipse cx="44" cy="112" rx="9" ry="6"/><path d="M84 102q14-4 20-18" class="fx-arm"/>',
};
const EXTRA = {
  idle: "",
  listening: '<path d="M106 44q8 10 0 22M112 38q13 16 0 34" class="fx-wave"/>',
  thinking: '<circle cx="98" cy="30" r="4" class="fx-dot"/><circle cx="108" cy="18" r="6" class="fx-dot"/>',
  cheer: '<path d="m14 34 3 7 7 3-7 3-3 7-3-7-7-3 7-3zM108 30l2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4z" class="fx-star"/>',
  encourage: "",
};
// Head tilt and ear lean per pose (degrees), so the change reads even without motion.
const TILT = { idle: 0, listening: 7, thinking: -6, cheer: 0, encourage: 4 };

export function foxSVG(pose = "idle") {
  const p = POSES.includes(pose) ? pose : "idle";
  return `<svg class="fx fx-${p}" viewBox="-4 0 128 124" aria-hidden="true" focusable="false">
    <path class="fx-fur" d="M88 112c26 4 36-16 26-34-2 10-12 12-20 12z"/><path class="fx-cream" d="M117 88c2-4 0-8-3-10-1 5-4 8-8 10z"/>
    <path class="fx-fur" d="M34 116c0-28 8-40 26-40s26 12 26 40z"/><path class="fx-cream" d="M46 116c0-18 5-26 14-26s14 8 14 26z"/>
    <g transform="rotate(${TILT[p]} 60 70)"><path class="fx-fur" d="M22 12 46 30h28L98 12c4 22 2 38-4 50C86 78 72 88 60 88S34 78 26 62c-6-12-8-28-4-50z"/>
    <path class="fx-dark" d="m28 22 12 11-11 9c-1-7-2-14-1-20zM92 22 80 33l11 9c1-7 2-14 1-20z"/>
    <path class="fx-cream" d="M24 58c10 0 20 4 25 12 3 5 7 6 11 6s8-1 11-6c5-8 15-12 25-12-6 18-22 30-36 30S30 76 24 58z"/>
    <g class="fx-ink">${EYES[p]}<ellipse cx="60" cy="67" rx="5" ry="3.6"/></g><path class="fx-mouth" d="${MOUTH[p]}"/></g>
    <g class="fx-paws">${PAWS[p]}</g>${EXTRA[p]}</svg>`;
}

export const foxHTML = (pose = "idle", line = "") =>
  html`<div class="eg-fox" data-eg-fox="${pose}"><span class="eg-fox-art">${raw(foxSVG(pose))}</span><span class="eg-fox-line" data-eg-fox-line ${line ? "" : raw("hidden")}>${line}</span></div>`;

/** Changes the fox in `root`. `line` is plain text and is shown, not announced: feedback() does the announcing. */
export function setFox(root, pose, line = "") {
  for (const fox of root?.querySelectorAll?.("[data-eg-fox]") || []) {
    const next = POSES.includes(pose) ? pose : "idle";
    const text = fox.querySelector("[data-eg-fox-line]");
    if (text) {
      text.textContent = line;
      text.hidden = !line;
    }
    if (fox.dataset.egFox === next) continue;
    fox.dataset.egFox = next;
    const art = fox.querySelector(".eg-fox-art");
    art.innerHTML = foxSVG(next);
    if (motionOK())
      animate(
        art,
        next === "cheer"
          ? [{ transform: "translateY(0)" }, { transform: "translateY(-10px)", offset: 0.4 }, { transform: "translateY(0)" }]
          : [{ transform: "scale(.94)" }, { transform: "scale(1)" }],
        { ease: "spring" },
      );
  }
}
