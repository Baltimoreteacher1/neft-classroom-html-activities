// Mystery Picture: solve a tile's problem to clear the fog from one piece of a hidden picture.
// The learner types every answer. A step is available on request and never includes the answer.
import { answerInputMode } from "./arcade-shared.js";
import { feedbackAction, feedbackNoteHtml, phaseFor } from "./feedback-host.js";
import { validateAnswer } from "./problem-bank.js";
import { SCENES } from "./scenes.js";
import { gameProblems } from "./game-pool.js";
import { t } from "./i18n.js";
import { canSpeak, speak, syncLive } from "./speech.js";
import { peekCap } from "./step-leak.js";
import { mathText, stepsBlock } from "./trail-pictures.js";

const TILES = 12;
const pictureStars = (firstTry, total) => (firstTry >= total - 1 ? 3 : firstTry >= total - 4 ? 2 : 1);
// Calm mode starts with half the fog already cleared, in a checkerboard.
const CALM_START = [0, 2, 5, 7, 8, 10];
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export function playPicture(host, { grade, stop, scene, calm, finish, onFact }) {
  const art = SCENES[scene];
  const items = gameProblems(grade, stop, TILES);
  const cleared = new Set(calm ? CALM_START : []);
  const total = TILES - cleared.size;
  const firstTry = new Set();
  const missedItems = new Map();
  let active = null;
  let misses = 0;
  let peek = 0;
  let note = "";
  let fb = null; // shared feedback panel state
  let settled = null; // the tile just cleared, shown with its result until the learner taps Next

  const fog = (i) => {
    const done = cleared.has(i);
    return `<button type="button" class="gm-tile${done ? " clear" : ""}${active === i ? " on" : ""}" data-tile="${i}" ${done ? "disabled" : ""} aria-label="${t("Tile {n}", { n: i + 1 })}${done ? t(", cleared") : ""}"><span>${done ? "" : i + 1}</span></button>`;
  };

  function panel() {
    if (settled)
      return `<div class="gm-ask-form"><p class="gm-q">${mathText(settled.question)}</p>${feedbackNoteHtml(esc(note), fb)}</div>`;
    if (active == null)
      return `<p class="gm-ask">${t("Pick a tile to clear the fog. {n} left.", { n: TILES - cleared.size })}</p>`;
    const item = items[active];
    const steps = item.steps || [];
    return `<form class="gm-ask-form" autocomplete="off">
      <p class="gm-q" id="gm-q">${mathText(item.question)}</p>
      ${canSpeak() ? `<button type="button" class="tr-tool" data-gm-read>${t("Read to me")}</button>` : ""}
      <div class="tr-answer">
        <label class="tr-sr" for="gm-input">${t("Your answer")}</label>
        <input id="gm-input" class="tr-input" inputmode="${answerInputMode(item, grade)}" spellcheck="false" aria-describedby="gm-q" />
        <button type="submit" class="tr-check">${t("Clear tile")}</button>
      </div>
      ${feedbackNoteHtml(esc(note), fb)}
      ${misses ? `<p class="tr-tip">${mathText(item.hint)}</p>` : ""}
      ${peekCap(item) > 0 && peek ? stepsBlock(steps, peek, { id: "gm-steps", cap: peekCap(item) }) : ""}
      ${peekCap(item) > 0 && !peek ? `<button type="button" class="tr-tool" data-gm-peek>${t("Show a step")}</button>` : ""}
    </form>`;
  }

  function render() {
    host.innerHTML = `<div class="gm-play gm-picture">
      <div class="gm-bar"><button type="button" class="tr-back" data-gm-menu>${t("← Games")}</button><b>${t("Mystery Picture")}</b><span>${t("{a} of {b} cleared", { a: cleared.size, b: TILES })}</span></div>
      <div class="gm-stage">
        <div class="gm-scene">
          <svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${cleared.size === TILES ? t(art.title) : t("A hidden picture covered by fog tiles")}">${art.svg}</svg>
          <div class="gm-fog">${Array.from({ length: TILES }, (_, i) => fog(i)).join("")}</div>
        </div>
        <div class="gm-side">${panel()}</div>
      </div></div>`;
    if (settled) host.querySelector("[data-gm-next]")?.focus();
    else host.querySelector("#gm-input")?.focus();
    syncLive(host);
  }

  function submit(value) {
    if (active == null || settled) return;
    const item = items[active];
    if (!String(value).trim()) return;
    if (validateAnswer(value, item)) {
      const first = !missedItems.has(active);
      if (first) {
        firstTry.add(active);
        onFact?.(item, true);
      }
      cleared.add(active);
      settled = item;
      note = t("Tile cleared!");
      fb = {
        phase: phaseFor("picture", first ? "right" : "right-after-miss"),
        ctx: { expected: String(item.displayAnswer ?? item.answers?.[0] ?? ""), next: cleared.size === TILES ? t("See results") : t("Next") },
      };
      active = null;
      misses = 0;
      peek = 0;
      render();
      return;
    }
    if (!missedItems.has(active)) {
      missedItems.set(active, item);
      onFact?.(item, false);
    }
    misses += 1;
    note = t("Not yet. Look at the clue and try again.");
    fb = { phase: phaseFor("picture", "miss"), ctx: { submitted: String(value).trim() } };
    const typed = host.querySelector("#gm-input").value;
    render();
    host.querySelector("#gm-input").value = typed;
  }

  function leaveResult() {
    settled = null;
    fb = null;
    note = "";
    if (cleared.size === TILES) {
      return finish({ game: "picture", stars: pictureStars(firstTry.size, total), scene, missed: [...missedItems.values()], line: t(art.title) });
    }
    render();
    host.querySelector(".gm-tile:not(.clear)")?.focus();
  }

  host.onclick = (event) => {
    const action = feedbackAction(event);
    if (action === "next") return settled ? leaveResult() : undefined;
    if (action === "try-again") return host.querySelector("#gm-input")?.focus();
    const tile = event.target.closest("[data-tile]");
    if (tile && !tile.disabled) {
      active = Number(tile.dataset.tile);
      settled = null;
      fb = null;
      misses = 0;
      peek = 0;
      note = "";
      render();
      return;
    }
    if (event.target.closest("[data-gm-read]")) speak(items[active].question);
    else if (event.target.closest("[data-gm-peek]")) {
      peek = 1;
      const typed = host.querySelector("#gm-input").value;
      render();
      host.querySelector("#gm-input").value = typed;
    } else if (event.target.closest('[data-step="gm-steps"]')) {
      peek += 1;
      const typed = host.querySelector("#gm-input").value;
      render();
      host.querySelector("#gm-input").value = typed;
    }
  };
  host.onsubmit = (event) => {
    event.preventDefault();
    submit(host.querySelector("#gm-input").value);
  };
  render();
  return () => {
    host.onclick = null;
    host.onsubmit = null;
  };
}
