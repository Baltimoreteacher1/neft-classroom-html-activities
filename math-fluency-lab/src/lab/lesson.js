/**
 * Guided step-by-step help. One thing at a time: do it on the picture, see why it worked, then answer about it.
 * The scenes come from walk.js. `stage` is the picture the student works on.
 */
import { $, app, hush, readable, readWhole, speak, speech } from "./core.js";

const PLAY_MS = 6500;
/** A moment to see what happened before the words change. */
const SETTLE_MS = 450;

/**
 * `box` holds the words. `finish` ({ label, run }) is what the last step offers next.
 * Returns { changed, close }.
 */
export function openLesson({ id, scenes, stage, opener, finish = null, onClose = () => {} }) {
  const { t, rich } = app;
  const c = t.coach;
  const box = $(id);
  let at = 0;
  let reached = 0;
  let misses = 0;
  let said = "";
  let pending = null; // What the student is being asked to do on the picture.
  let did = false; // They did it themselves.
  let timer = 0;
  let settle = 0;
  const pause = () => {
    clearInterval(timer);
    timer = 0;
    const el = box.querySelector("[data-do=play]");
    if (el) el.textContent = t.play;
  };
  /** Sets the picture up for a step. Only when arriving, so the student's own work is never undone. */
  const enter = (to) => {
    clearTimeout(settle);
    at = to;
    reached = Math.max(reached, at);
    misses = 0;
    did = false;
    const s = scenes[at];
    if (s.from) stage.set(s.from);
    pending = s.task && !s.task.done(stage.get()) ? s.task : null;
  };
  const coach = () => stage.coach(pending ? pending.target(stage.get()) : "");
  /** The latest thing done on the picture that this step still stands on. */
  const standing = () => (scenes[at].end ? null : scenes.slice(0, at + 1).findLast((x) => x.task)?.task);
  const read = (html, cls = "", tag = "p") => `<${tag} class="walk-read ${cls}">${html}</${tag}>`;
  const action = (s) => {
    if (pending) {
      return `<div class="walk-do"><p class="walk-tag">${c.doNow}</p><p class="walk-read walk-say" role="status">${rich(pending.say(stage.get()))}</p></div>
        ${pending.tip ? read(rich(pending.tip), "walk-tip") : ""}<div class="row"><button type="button" class="btn" data-do="show">${c.show}</button></div>`;
    }
    const done = s.after
      ? `<div class="walk-done">${did ? `<p class="walk-did">✓ ${c.did}</p>` : ""}${read(rich(s.after))}</div>`
      : "";
    if (s.ask) {
      return `${done}${read(rich(s.ask), "walk-ask")}<div class="row"><input inputmode="numeric" autocomplete="off" maxlength="4" aria-label="${t.walkInput}" aria-describedby="${id}-title"><button type="button" class="btn main" data-do="check">${t.check}</button><button type="button" class="btn" data-do="show">${t.showMe}</button></div><p class="walk-hint" role="status"></p>`;
    }
    if (s.end) {
      return `<ol class="walk-end">${s.end.map((x) => read(rich(x), "", "li")).join("")}</ol>${finish ? `<div class="row"><button type="button" class="btn main" data-do="finish">${finish.label}</button></div>` : ""}`;
    }
    return `${done}<div class="row"><button type="button" class="btn main" data-do="onward">${c.onward}</button></div>`;
  };
  /** `stay`: the student's hand or keyboard is on the picture, so change the words only. */
  const draw = (stay = false) => {
    hush();
    const s = scenes[at];
    const lines = scenes
      .slice(0, s.end ? at + 1 : at)
      .map((x, i, all) => ({ html: x.work || rich(x.fact || ""), fresh: i === all.length - 1 }))
      .filter((x) => x.html);
    const rail = scenes
      .map(
        (x, i) =>
          `<li><button type="button" data-step="${i}" aria-label="${t.stepName(i + 1, x.title).replace(/\{(\d+)\/(\d+)\}/g, `$1 ${t.over} $2`)}"${i === at ? ' aria-current="step"' : ""}${i > reached ? " disabled" : ""}>${i < reached ? "✓" : i + 1}</button></li>`,
      )
      .join("");
    box.innerHTML = `<div class="walk-talk">
      <ol class="rail" aria-label="${t.stepsLabel}">${rail}</ol>
      ${said && `<p class="walk-said">${said}</p>`}
      <p class="walk-of">${c.stepOf(at + 1, scenes.length)}</p>
      <h2 class="walk-read" id="${id}-title" tabindex="-1">${rich(s.title)}</h2>
      ${s.intro && (pending || !s.task) ? read(rich(s.intro)) : ""}
      ${action(s)}
      ${lines.length ? `<div class="work"><p>${t.workTitle}</p><ol>${lines.map((x) => `<li${x.fresh ? ' class="fresh"' : ""}>${x.html}</li>`).join("")}</ol></div>` : ""}
      <div class="row walk-foot">${at ? `<button type="button" class="btn small" data-do="back">${t.back}</button>` : ""}${s.end ? `<button type="button" class="btn small" data-do="again">${t.startOver}</button>` : `<button type="button" class="btn small" data-do="play">${timer ? t.pause : t.play}</button>`}<button type="button" class="btn small" data-do="listen"${speech ? "" : " hidden"}>${t.listen}</button><button type="button" class="btn small" data-do="close">${t.close}</button></div></div>`;
    stage.point(s.point);
    coach();
    if (stay) return;
    const focus = timer ? "[data-do=play]" : !pending && s.ask ? "input" : "h2";
    box.querySelector(focus)?.focus({ preventScroll: true });
    // On a small screen the picture stays above the steps, so they start below it.
    const card = box.closest("form, .helper, .panel")?.querySelector(".stage-card");
    const above =
      card &&
      card.getBoundingClientRect().top < box.getBoundingClientRect().top &&
      matchMedia("(max-width: 960px)").matches;
    const pinned = above && getComputedStyle(card).position === "sticky";
    // There, start at this step's own words so the instruction is on screen with the picture.
    const from = pinned ? box.querySelector(".walk-said, .walk-of") : box;
    from.style.scrollMarginTop = pinned ? `${card.offsetHeight + parseFloat(getComputedStyle(card).top) + 8}px` : "";
    from.scrollIntoView({ block: pinned ? "start" : "nearest" });
    const todo = box.querySelector(".walk-do");
    const frame = pending && stage.frame?.();
    if (frame) frame.scrollIntoView({ block: "start" });
    else if (pinned && todo) window.scrollBy(0, Math.max(0, todo.getBoundingClientRect().bottom + 8 - innerHeight));
  };
  const go = (to) => {
    said = "";
    enter(to);
    draw();
  };
  const next = (lead) => {
    const { fact } = scenes[at];
    said = lead && fact ? `<b>${lead}</b> ${rich(fact)}` : "";
    enter(at + 1);
    if (scenes[at].end) pause();
    draw();
  };
  const answer = (v) => {
    if (v === scenes[at].answer) return next(t.correct);
    if (v !== null) misses += 1;
    box.querySelector(".walk-hint").innerHTML =
      v === null
        ? t.walkBlank
        : `<b>${t.notYet}</b> ${rich(scenes[at].hint(v))}${misses > 1 ? ` ${t.walkStuck}` : ""}`;
  };
  const check = () => {
    const input = box.querySelector("input");
    answer(readWhole(input));
    if (input.isConnected) input.select();
  };
  const close = (refocus) => {
    clearTimeout(settle);
    pause();
    hush();
    box.hidden = true;
    box.innerHTML = "";
    stage.point("");
    stage.coach("");
    onClose();
    if (refocus) opener.focus();
  };
  /** "Show me": the picture does the step. "Tell me": the answer, then on. */
  const show = () => {
    if (pending) {
      clearTimeout(settle);
      stage.set(pending.apply(stage.get()));
      pending = null;
      return draw();
    }
    const s = scenes[at];
    if (s.ask) return next(t.walkTold(s.answer));
    if (!s.end) next("");
  };
  // Playing stops by itself when the student goes to do something else, so it never pulls them back.
  const tick = () => {
    const on = document.activeElement;
    if (!box.getClientRects().length || (on && on !== document.body && !box.contains(on)))
      return pause();
    show();
  };
  const steps = {
    check,
    show,
    onward: () => next(t.correct),
    back: () => go(at - 1),
    again: () => go(0),
    finish: () => {
      close(false);
      finish.run();
    },
    listen: (el) => speak(el, readable(`#${id} .walk-read`), app.state.lang),
    close: () => close(true),
    play: () => {
      timer = setInterval(tick, PLAY_MS);
      show();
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
  enter(0);
  draw();
  /** Looks at the picture once the hand has let go. */
  const look = () => {
    if (!pending || box.hidden) return;
    if (stage.busy?.()) {
      settle = setTimeout(look, SETTLE_MS);
      return;
    }
    if (!pending.done(stage.get())) return;
    pending = null;
    did = true;
    draw();
  };
  return {
    close,
    /** The student changed the picture: say what to do next, or move on if it is done. */
    changed() {
      pause();
      clearTimeout(settle);
      if (!pending) {
        const task = standing();
        if (task && !task.done(stage.get())) {
          pending = task;
          did = false;
          draw(true);
        }
        return;
      }
      // A finished step has nothing left to ask for: praise it and ring nothing.
      const finished = pending.done(stage.get());
      box.querySelector(".walk-say").innerHTML = finished ? c.did : rich(pending.say(stage.get()));
      stage.coach(finished ? "" : pending.target(stage.get()));
      settle = setTimeout(look, SETTLE_MS);
    },
  };
}
