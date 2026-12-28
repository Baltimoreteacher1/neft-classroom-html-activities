// Math at the table: the front door on the lesson page. Everything else loads when a family taps Start.
import { BEATS, nextBeat, readState } from "./state.mjs";

const html = document.documentElement;
const root = document.getElementById("family_table");

function paint() {
  const state = readState(root.dataset.lesson);
  const next = nextBeat(state);
  const all = BEATS.every((b) => state.done[b]);
  for (const beat of BEATS) {
    const done = Boolean(state.done[beat]);
    for (const el of root.querySelectorAll(`[data-beat="${beat}"]`)) {
      el.toggleAttribute("data-done", done);
      el.toggleAttribute("data-next", !all && beat === next);
    }
  }
  root.toggleAttribute("data-started", Object.keys(state.done).length > 0 && !all);
}

async function open(beat, options = {}) {
  root.setAttribute("aria-busy", "true");
  try {
    const app = await import("./app.mjs");
    await app.open({ root, beat, onclose: paint, ...options });
  } catch (error) {
    // Offline or a failed download: the whole lesson is still on this page, so show it.
    console.error(error);
    html.dataset.ftMore = "";
    html.removeAttribute("data-ft-live");
  } finally {
    root.removeAttribute("aria-busy");
  }
}

function toggleMore() {
  const on = html.toggleAttribute("data-ft-more");
  root.querySelector("[data-ft-more-btn]").setAttribute("aria-expanded", String(on));
  if (on) document.querySelector(".homework-tabs-shell")?.scrollIntoView({ block: "start" });
}

if (root) {
  root.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn?.closest(".ft-home, .ft-mural-card, .ft-under")) return;
    if (btn.matches("[data-ft-start]")) open(nextBeat(readState(root.dataset.lesson)));
    else if (btn.matches("[data-beat]")) open(btn.dataset.beat);
    else if (btn.matches("[data-ft-mural]")) open("mural");
    else if (btn.matches("[data-ft-join]")) open("play", { join: true });
    else if (btn.matches("[data-ft-more-btn]")) toggleMore();
  });
  root.querySelector("[data-ft-more-btn]").setAttribute("aria-expanded", String("ftMore" in html.dataset));
  paint();
  const ask = new URLSearchParams(location.search);
  if (ask.get("seat") === "guide") open("play", { join: true, table: Number(ask.get("deal")) });
}
