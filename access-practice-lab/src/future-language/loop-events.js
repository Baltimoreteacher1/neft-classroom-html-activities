// One event reader for every listen-loop screen: a click or a change becomes one engine move, the screen is painted
// again inside its own root, and focus goes back to the control the learner used (or to the new heading).

import * as rec from "../recorder.js";
import { speak, stop as stopSpeech } from "../speech.js";
import { announce, toHtml } from "../util.js";
import { act, listen, missingParts, roundOf } from "./loop-engine.js";
import { missingText } from "./loop-parts.js";

export const calmMotion = () =>
  typeof matchMedia !== "undefined" &&
  (matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.a11yMotion === "reduce");

/** Put the new markup in the root and keep the keyboard where it was. `focus` is an element id to move to instead. */
export function paint(root, view, focus = "") {
  if (!root) return;
  const was = document.activeElement?.id;
  const open = new Set([...root.querySelectorAll("details[open]")].map((d) => d.querySelector("summary")?.textContent));
  root.innerHTML = toHtml(view);
  if (!focus)
    for (const d of root.querySelectorAll("details"))
      if (open.has(d.querySelector("summary")?.textContent)) d.open = true;
  const el = document.getElementById(focus || was || "");
  if (!el || !root.contains(el)) return;
  el.focus({ preventScroll: true });
  if (focus) el.scrollIntoView({ behavior: calmMotion() ? "auto" : "smooth", block: "start" });
}

const PAYS = (id) => ({ type: "plan", plan: { [id]: 1 } });

/** The move a control stands for, or null. */
export function moveFor(el, play) {
  const d = el.dataset;
  if (d.lpPick === "lever") return PAYS(el.value);
  if (d.lpPick === "reply") return { type: "reply", id: el.value };
  if (d.lpPick) return { type: "pick", part: d.lpPick, id: el.value };
  if ("lpTarget" in d) return { type: "pick", part: "target", id: el.checked ? "hot" : "" };
  if (d.lpUnit) return el.getAttribute("aria-disabled") === "true" ? null : { type: "units", lever: d.lpUnit, by: Number(d.by) };
  if ("lpSend" in d) return { type: "send" };
  if ("lpUndo" in d) return { type: "undo" };
  if ("lpUpdate" in d) return { type: "update" };
  if (d.lpGo) return d.lpGo === "update" && !play.now.decision && play.first ? { type: "update" } : { type: "go", stage: d.lpGo };
  return null;
}

/**
 * Run one move and say where focus should go: { play, focus, animate, say }.
 * A send that is missing a part keeps the page and names what is missing; a held one goes to the listener's reply.
 */
export function runMove(I, spec, play, move, { stageId, replyId }) {
  if (move.type === "send") {
    const res = listen(spec, play.now, { round: roundOf(play), first: play.first });
    if (res.status === "incomplete")
      return { play, focus: "", say: missingText(I, missingParts(spec, play.now, roundOf(play)), spec.budget.units) };
    const next = act(spec, play, move);
    return { play: next, focus: next.held ? "lpHeld" : replyId, animate: !next.held };
  }
  const next = act(spec, play, move);
  const turned = next.stage !== play.stage;
  return { play: next, focus: turned ? stageId : "", animate: ["units", "plan"].includes(move.type) };
}

/** Read-aloud and jump buttons, the same on every screen. Returns true when it handled the click. */
export function commonClick(e, ctx) {
  const say = e.target.closest?.("[data-lp-say]");
  if (say) {
    stopSpeech();
    speak(say.dataset.lpSay, { lang: "en-US", rate: ctx.prefs?.rate || 0.92 });
    return true;
  }
  const jump = e.target.closest?.("[data-lp-jump]");
  if (jump) {
    const to = document.getElementById(jump.dataset.lpJump);
    to?.focus({ preventScroll: true });
    to?.scrollIntoView({ behavior: calmMotion() ? "auto" : "smooth", block: "start" });
    return true;
  }
  return false;
}

/** Optional private rehearsal. A refused or missing microphone changes nothing else on the page. */
export async function toggleRecording(key, I, repaint) {
  if (rec.isRecording(key)) {
    await rec.stop();
    return false;
  }
  try {
    await rec.start(key, { maxSeconds: 60, onStop: repaint });
    return false;
  } catch {
    announce(I.S("The microphone is off. You can keep going without it.", "El micrófono está apagado. Puedes seguir sin él."));
    return true;
  }
}
