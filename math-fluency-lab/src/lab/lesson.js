/** Step-by-step help. Each step asks one small question, moves the picture, and adds one line of math. */
import { $, app, hush, readWhole, speak, speech } from "./core.js";

const PLAY_MS = 5200;

/**
 * `box` holds the words. `stage` is the picture (null for ratios, whose scenes bring their own).
 * `ending` is an extra sentence for the last step. Returns { changed, close }.
 */
export function openLesson({ id, scenes, stage, opener, ending = "", onClose = () => {} }) {
  const { t, rich } = app;
  const box = $(id);
  let at = 0;
  let reached = 0;
  let misses = 0;
  let said = "";
  let timer = 0;
  const pause = () => {
    clearInterval(timer);
    timer = 0;
    const el = box.querySelector("[data-do=play]");
    if (el) el.textContent = t.play;
  };
  const draw = () => {
    hush();
    const s = scenes[at];
    const lines = scenes.slice(0, s.end ? at + 1 : at).map((x, i, all) => ({ html: x.work || rich(x.fact || ""), fresh: i === all.length - 1 })).filter((x) => x.html);
    const rail = scenes.map((x, i) => `<li><button type="button" data-step="${i}" aria-label="${t.stepName(i + 1, x.title)}"${i === at ? ' aria-current="step"' : ""}${i > reached ? " disabled" : ""}>${i < reached ? "✓" : i + 1}</button></li>`).join("");
    box.innerHTML = `${s.picture ? `<div class="walk-picture">${s.picture}</div>` : ""}<div class="walk-talk">
      <ol class="rail" aria-label="${t.stepsLabel}">${rail}</ol>
      ${said && `<p class="walk-said" id="${id}-said">${said}</p>`}
      <h2 tabindex="-1" aria-describedby="${id}-said ${id}-why ${id}-ask">${s.title}</h2>
      ${s.why ? `<p id="${id}-why">${rich(s.why)}</p>` : ""}
      ${s.doIt ? `<p class="walk-do">${rich(s.doIt)}</p>` : ""}
      <p class="walk-ask" id="${id}-ask">${rich(s.ask || s.end)}</p>
      ${s.ask ? `<div class="row"><input inputmode="numeric" autocomplete="off" maxlength="4" aria-label="${t.walkInput}" aria-describedby="${id}-why ${id}-ask"><button type="button" class="btn main" data-do="check">${t.check}</button><button type="button" class="btn" data-do="show">${t.showMe}</button></div><p class="walk-hint" role="status"></p>` : ending && `<p>${ending}</p>`}
      ${lines.length ? `<div class="work"><p>${t.workTitle}</p><ol>${lines.map((x) => `<li${x.fresh ? ' class="fresh"' : ""}>${x.html}</li>`).join("")}</ol></div>` : ""}
      <div class="row walk-foot">${at ? `<button type="button" class="btn small" data-do="back">${t.back}</button>` : ""}${s.ask ? `<button type="button" class="btn small" data-do="play">${timer ? t.pause : t.play}</button>` : `<button type="button" class="btn small" data-do="again">${t.startOver}</button>`}<button type="button" class="btn small" data-do="listen"${speech ? "" : " hidden"}>${t.listen}</button><button type="button" class="btn small" data-do="close">${t.close}</button></div></div>`;
    if (stage && s.from) {
      stage.set(s.from);
      stage.point(s.point);
    }
    box.querySelector(s.ask && !timer ? "input" : "h2").focus({ preventScroll: true });
    // On a small screen the picture stays above the steps, so they start below it.
    const card = box.closest("form, .helper")?.querySelector(".stage-card");
    const above = card && card.getBoundingClientRect().top < box.getBoundingClientRect().top && matchMedia("(max-width: 960px)").matches;
    const pinned = above && getComputedStyle(card).position === "sticky";
    box.style.scrollMarginTop = pinned ? `${card.offsetHeight + parseFloat(getComputedStyle(card).top) + 8}px` : "";
    box.scrollIntoView({ block: pinned ? "start" : "nearest" });
  };
  const go = (to) => {
    at = to;
    said = "";
    misses = 0;
    draw();
  };
  const next = (lead) => {
    said = `<b>${lead}</b> ${rich(scenes[at].fact)}`;
    misses = 0;
    at += 1;
    reached = Math.max(reached, at);
    if (scenes[at].end) pause();
    draw();
  };
  const answer = (v) => {
    if (v === scenes[at].answer) return next(t.correct);
    if (v !== null) misses += 1;
    box.querySelector(".walk-hint").innerHTML = v === null ? t.walkBlank : `<b>${t.notYet}</b> ${rich(scenes[at].hint(v))}${misses > 1 ? ` ${t.walkStuck}` : ""}`;
  };
  const check = () => {
    const input = box.querySelector("input");
    answer(readWhole(input));
    if (input.isConnected) input.select();
  };
  const close = (refocus) => {
    pause();
    hush();
    box.hidden = true;
    box.innerHTML = "";
    stage?.point("");
    onClose();
    if (refocus) opener.focus();
  };
  const tell = () => next(t.walkTold(scenes[at].answer));
  // Playing stops by itself when the student goes to do something else, so it never pulls them back.
  const tick = () => {
    const on = document.activeElement;
    if (!box.getClientRects().length || (on && on !== document.body && !box.contains(on))) return pause();
    tell();
  };
  const steps = {
    check,
    show: tell,
    back: () => go(at - 1),
    again: () => go(0),
    listen: (el) => speak(el, `${scenes[at].title}. ${scenes[at].why || ""} ${scenes[at].doIt || ""} ${scenes[at].ask || scenes[at].end}`, app.state.lang),
    close: () => close(true),
    play: () => {
      timer = setInterval(tick, PLAY_MS);
      tell();
    },
  };
  box.onclick = (e) => {
    const step = e.target.closest("[data-step]");
    const el = e.target.closest("[data-do]");
    if (!step && !el) return;
    const playing = timer;
    pause();
    if (step) return go(Number(step.dataset.step));
    if (el.dataset.do === "play" && playing) return;
    steps[el.dataset.do](el);
  };
  box.onkeydown = (e) => {
    if (e.key !== "Enter" || e.target.tagName !== "INPUT") return;
    e.preventDefault();
    check();
  };
  box.oninput = pause;
  box.hidden = false;
  draw();
  return {
    close,
    /** The student changed the picture: some steps can be answered there. */
    changed(state) {
      pause();
      const v = scenes[at].read?.(state) ?? null;
      if (v !== null) answer(v);
    },
  };
}
