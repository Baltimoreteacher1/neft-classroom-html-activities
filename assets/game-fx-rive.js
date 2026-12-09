// Rive mark for the shared coach toast (assets/game-fx.js showCoachToast). Loaded lazily and only when motion is
// allowed; the toast's emoji, text and aria-live announcement are the whole feedback without it. Rive draws a star
// (right answer) or a lightbulb (teaching tip) and never decides which: game-fx passes the kind the page's own
// checker already produced. Contract: rive/answer-cue/contract.json.
import { mountRiveAsset } from "/assets/rive/rive-stage.js";

let host = null;
let emoji = null;
let ctl = null;

/** Draws the cue inside the toast's icon span. `kind` is "good" or "tip". */
export function cueToast(icon, kind) {
  if (!icon) return;
  if (!host) {
    host = document.createElement("span");
    host.className = "gfx-cue";
    emoji = document.createElement("span");
    emoji.className = "gfx-cue-emoji";
    host.append(emoji);
    ctl = mountRiveAsset(host, "answer-cue", { fallback: emoji });
  }
  emoji.textContent = icon.textContent;
  icon.textContent = "";
  icon.append(host);
  const name = kind === "good" ? "good" : "tip";
  if (ctl.active) ctl.fire(name);
  else ctl.ready.then((ok) => ok && ctl.fire(name));
}
