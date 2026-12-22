// The frame around every arcade game: title bar, 3D window, flat board, control panel, spoken notes, help and the
// finish screen. A game only draws its world and its controls.
import { chime, setSound, soundOn } from "../../sounds.js";
import { canSpeak, speak } from "../../speech.js";
import { bankEs, stepsEs } from "../../shell/bank-es.js";
import { readAloudOn } from "../../shell/prefs.js";
import { STRATEGIES, TEACH_BACK } from "../../strategies.js";
import { createDeck } from "../models/quest-model.js";
import { L, esc, isEs, pick, starsFor } from "../kit.js";
import { saveGame, saveQuestion, saveThinking } from "../save.js";
import { calm, createStage } from "./stage3.js";

const STRATEGY_ES = { know: "Ya lo sabía", count: "Conté", picture: "Usé un dibujo o modelo", friendly: "Usé un número fácil", apart: "Separé los números", fact: "Usé una operación que ya sé", check: "Estimé y luego revisé" };
export const starsHtml = (n, big = false) =>
  `<span class="ar-stars${big ? " big" : ""}" role="img" aria-label="${esc(pick(L(`${n} of 3 stars`, `${n} de 3 estrellas`)))}">${[1, 2, 3].map((i) => `<span aria-hidden="true" class="${i <= n ? "on" : ""}">${i <= n ? "★" : "☆"}</span>`).join("")}</span>`;

const dotsSvg = (dots, w = 100, h = 100) =>
  `<svg class="ar-dots" viewBox="0 0 ${w} ${h}" aria-hidden="true">${dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7"/>`).join("")}</svg>`;
function pictureHtml(p) {
  if (!p) return "";
  if (p.dots) return dotsSvg(p.dots);
  return dotsSvg(Array.from({ length: p.count }, (_, i) => [12 + (i % 5) * 19, 14 + Math.floor(i / 5) * 20]), 100, 14 + Math.ceil(p.count / 5) * 20);
}

export function openFrame(root, world, { grade, skills = [], rng = Math.random, onExit, onAgain, practiceHref }) {
  const cleanups = [];
  const timers = new Set();
  let alive = true;
  let stage = null;
  let flat = false;
  let game = null;
  let missed = null;
  root.innerHTML = `
    <section class="ar-game" data-world="${world.id}" aria-labelledby="ar-title">
      <header class="ar-bar">
        <button type="button" class="ar-btn quiet" data-exit><span aria-hidden="true">←</span> ${esc(pick(L("All games", "Todos los juegos")))}</button>
        <h1 id="ar-title" tabindex="-1">${esc(pick(world.name))}</h1>
        <div class="ar-steps" data-steps></div>
        <div class="ar-tools">
          <button type="button" class="ar-btn quiet" data-flat aria-pressed="false" hidden>${esc(pick(L("Flat board", "Tablero plano")))}</button>
          <button type="button" class="ar-btn quiet" data-sound aria-pressed="${soundOn()}">${esc(pick(L("Sound", "Sonido")))}</button>
          <button type="button" class="ar-btn quiet" data-how>${esc(pick(L("How to play", "Cómo jugar")))}</button>
        </div>
      </header>
      <div class="ar-main">
        <div class="ar-view"><div class="ar-world" data-host></div><div class="ar-board" data-board hidden></div><p class="ar-banner" data-banner aria-hidden="true"></p></div>
        <div class="ar-side"><div class="ar-panel" data-panel></div><p class="ar-note" data-note role="status" aria-live="polite"></p></div>
      </div>
      <dialog class="ar-dialog" data-dialog aria-labelledby="ar-how-title">
        <h2 id="ar-how-title">${esc(pick(L("How to play", "Cómo jugar")))}</h2>
        <ol>${world.how.map((step) => `<li>${esc(pick(step))}</li>`).join("")}</ol>
        <p>${esc(pick(L("Take all the time you need. Nothing here is timed.", "Tómate todo el tiempo que necesites. Aquí nada tiene límite de tiempo.")))}</p>
        <form method="dialog"><button class="ar-btn primary">${esc(pick(L("Let’s play", "A jugar")))}</button></form>
      </dialog>
    </section>`;
  const $ = (s) => root.querySelector(s);
  const [host, board, panel, note, banner, steps, dialog] = ["host", "board", "panel", "note", "banner", "steps", "dialog"].map((k) => $(`[data-${k}]`));
  const flatBtn = $("[data-flat]");

  const say = (text, tone = "") => {
    note.className = `ar-note ${tone}`;
    note.textContent = pick(text);
  };
  const showFlat = (on) => {
    flat = on;
    flatBtn.setAttribute("aria-pressed", String(on));
    host.hidden = on;
    board.hidden = !on;
    if (!on) stage?.resize();
  };
  const ctx = {
    grade, rng, panel, board, say, pick,
    get stage() { return stage; },
    get flat() { return flat; },
    reduced: calm,
    listen: (target, type, fn, options) => {
      target.addEventListener(type, fn, options);
      cleanups.push(() => target.removeEventListener(type, fn, options));
    },
    onEnd: (fn) => cleanups.push(fn),
    later: (ms, fn) => {
      const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, calm() ? Math.min(ms, 250) : ms);
      timers.add(id);
    },
    wait: (ms) => new Promise((done) => ctx.later(ms, done)),
    get alive() { return alive; },
    // Opens the 3D window. `board: true` says the game also keeps a flat board, offered as a choice and used when
    // this device has no 3D.
    openStage(options, { board: hasBoard = false } = {}) {
      try {
        stage = createStage(host, options);
      } catch {
        stage = null;
      }
      flatBtn.hidden = !hasBoard || !stage;
      if (!stage) {
        root.firstElementChild.classList.add("no-3d");
        if (hasBoard) showFlat(true);
        else host.innerHTML = `<p class="ar-no3d">${esc(pick(L("This device cannot show the 3D picture. The game works the same with the buttons.", "Este aparato no puede mostrar la imagen 3D. El juego funciona igual con los botones.")))}</p>`;
      }
      return stage;
    },
    progress(done, total) {
      steps.innerHTML = `<span class="sr-only">${esc(pick(L(`Step ${Math.min(done + 1, total)} of ${total}`, `Paso ${Math.min(done + 1, total)} de ${total}`)))}</span>${Array.from({ length: total }, (_, i) => `<i aria-hidden="true" class="${i < done ? "done" : i === done ? "now" : ""}"></i>`).join("")}`;
    },
    banner(text, ms = 1500) {
      banner.textContent = pick(text);
      banner.classList.add("on");
      ctx.later(ms, () => banner.classList.remove("on"));
    },
    sound: (kind) => chime(kind),
    deck: () => createDeck({ grade, skills, rng }),
    // First tries go to the learner's practice record as supported work: a game never claims mastery by itself.
    answered: (q, { correct, firstTry, raw }) => {
      if (!correct) missed = q.skill;
      saveQuestion(q, { correct, firstTry, raw });
    },
    questionHtml: (q) => `<div class="ar-question"><p class="ar-q" data-q lang="${isEs() ? "es" : "en"}">${esc(pick(q.text))}</p>${pictureHtml(q.picture)}${q.unit ? `<p class="ar-unit">${esc(pick(L("Answer in", "Responde en")))} <b>${esc(q.unit)}</b></p>` : ""}
      <div class="ar-row">${canSpeak() && readAloudOn(grade) ? `<button type="button" class="ar-btn quiet" data-read><span aria-hidden="true">🔊</span> ${esc(pick(L("Listen", "Escuchar")))}</button>` : ""}<button type="button" class="ar-btn quiet" data-help>${esc(pick(L("Help me think", "Ayúdame a pensar")))}</button></div><div class="ar-help" data-help-box hidden></div></div>`,
    bindQuestion(q) {
      panel.querySelector("[data-read]")?.addEventListener("click", () => speak(pick(q.text), isEs() ? "es" : "en"));
      let level = 0;
      panel.querySelector("[data-help]")?.addEventListener("click", async (event) => {
        const button = event.currentTarget;
        const box = panel.querySelector("[data-help-box]");
        const { helpLadder } = await import("../../shell/content.js");
        if (!box.isConnected) return;
        const rungs = helpLadder(q.skill, q.item).filter((r) => r.kind !== "visual");
        const rung = rungs[level];
        if (!rung) {
          box.innerHTML = `<p>${esc(pick(L("Try a smaller problem like this one first. What do you do in each step?", "Prueba primero con un problema parecido y más pequeño. ¿Qué haces en cada paso?")))}</p>`;
        } else {
          const lines = rung.kind === "hint" ? [rung.text] : rung.steps;
          const spanish = isEs() ? (rung.kind === "hint" ? [bankEs(rung.text)] : stepsEs(lines)) : null;
          const use = spanish?.every(Boolean) ? spanish : lines;
          box.innerHTML = use.map((line) => `<p${isEs() && use === lines ? ' lang="en"' : ""}>${esc(line)}</p>`).join("");
        }
        level += 1;
        box.hidden = false;
        button.disabled = level >= Math.max(1, rungs.length);
        if (!button.disabled) button.textContent = pick(L("More help", "Más ayuda"));
        say(box.textContent);
      });
    },
    // The end of a game: stars for careful thinking, a word about what happened, and a way to say how you thought.
    finish(result) {
      if (!alive) return;
      const { misses, story, extra = [], stars = starsFor(misses) } = result;
      // Coming back from free play shows the same result again without paying the coins twice.
      const saved = ctx.paid || (ctx.paid = saveGame(world.id, stars));
      ctx.finishAgain = () => ctx.finish(result);
      ctx.sound("win");
      const ways = TEACH_BACK[grade <= 2 ? "early" : grade <= 5 ? "middle" : "upper"];
      panel.innerHTML = `
        <div class="ar-finish">
          ${starsHtml(stars, true)}
          <h2 tabindex="-1" data-done>${esc(pick(L("You did it!", "¡Lo lograste!")))}</h2>
          <p>${esc(pick(story))}</p>
          <p class="ar-coins">${esc(pick(L(`+${stars} coins for your Buddy. You have ${saved.coins}.`, `+${stars} monedas para tu amigo. Tienes ${saved.coins}.`)))}</p>
          <fieldset class="ar-ways"><legend>${esc(pick(L("What helped you most?", "¿Qué te ayudó más?")))}</legend>${ways.map((id) => `<button type="button" class="ar-chip" data-way="${id}" aria-pressed="false">${esc(isEs() ? STRATEGY_ES[id] : STRATEGIES[id].label)}</button>`).join("")}</fieldset>
          <div class="ar-row">
            <button type="button" class="ar-btn primary" data-again>${esc(pick(L("Play again", "Jugar otra vez")))}</button>
            ${extra.map((b, i) => `<button type="button" class="ar-btn" data-extra="${i}">${esc(pick(b.label))}</button>`).join("")}
            ${practiceHref ? `<a class="ar-btn" href="${esc(practiceHref(missed))}">${esc(pick(L("Practice this skill", "Practicar esta habilidad")))}</a>` : ""}
            <button type="button" class="ar-btn quiet" data-leave>${esc(pick(L("All games", "Todos los juegos")))}</button>
          </div>
        </div>`;
      say(pick(L(`You earned ${stars} of 3 stars.`, `Ganaste ${stars} de 3 estrellas.`)), "good");
      panel.querySelector("[data-done]").focus({ preventScroll: true });
      panel.scrollIntoView?.({ block: "nearest" });
      panel.querySelector("[data-again]").addEventListener("click", onAgain);
      panel.querySelector("[data-leave]").addEventListener("click", onExit);
      panel.querySelectorAll("[data-extra]").forEach((b) => b.addEventListener("click", () => extra[Number(b.dataset.extra)].run()));
      panel.querySelectorAll("[data-way]").forEach((b) =>
        b.addEventListener("click", () => {
          const first = !panel.querySelector('[data-way][aria-pressed="true"]');
          panel.querySelectorAll("[data-way]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
          if (first) saveThinking(b.dataset.way);
          say(L("Thanks for sharing how you think.", "Gracias por contar cómo piensas."), "good");
        }),
      );
    },
  };
  $("[data-exit]").addEventListener("click", onExit);
  $("[data-how]").addEventListener("click", () => dialog.showModal());
  $("[data-sound]").addEventListener("click", (e) => {
    setSound(!soundOn());
    e.currentTarget.setAttribute("aria-pressed", String(soundOn()));
    chime("good");
  });
  flatBtn.addEventListener("click", () => { showFlat(!flat); game?.redraw?.(); });
  $("#ar-title").focus({ preventScroll: true });

  world.load().then((module) => {
    if (!alive) return;
    game = module.play(ctx);
    root.firstElementChild.dataset.ready = "1";
    root.firstElementChild.__game = game;
  }).catch((error) => {
    console.error(error);
    if (!alive) return;
    panel.innerHTML = `<p>${esc(pick(L("This game did not load. Check your connection and try again.", "Este juego no se cargó. Revisa tu conexión e intenta otra vez.")))}</p><button type="button" class="ar-btn primary" data-retry>${esc(pick(L("Try again", "Intentar otra vez")))}</button>`;
    panel.querySelector("[data-retry]").addEventListener("click", onAgain);
  });
  return {
    dispose() {
      alive = false;
      for (const id of timers) clearTimeout(id);
      cleanups.splice(0).forEach((fn) => fn());
      game?.dispose?.();
      stage?.dispose();
      globalThis.speechSynthesis?.cancel?.();
      root.replaceChildren();
    },
  };
}
