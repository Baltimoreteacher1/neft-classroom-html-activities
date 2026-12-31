/**
 * Tonight's Game: the family practice for one lesson, played in about seven minutes.
 *
 *   mystery + guess -> two rounds -> one team question -> the mystery solved -> a small celebration
 *
 * Loaded only when a family opens it (game-entry.mjs). It fills the screen with one thing to do at a
 * time, for two people or one. No clock, no score, no grade; a wrong call shows why and moves on.
 * It can be closed at any screen and picks up at the same round. Everything stays on this device.
 * Spec: docs/specs/family-homework-v3.md, "Tonight's Game".
 */
import { dealGame } from "./game-deck.mjs";
import { screenFx, setSound, sfx, soundOn } from "./game-fx.mjs";
import { addTile, party, reveal, story, team } from "./game-end.mjs";
import { gameFlow } from "./game-flow.mjs";
import { ariaText, button, el, line, screenShown, t } from "./game-kit.mjs";
import { pageQuestions } from "./game-page.mjs";
import { ROUNDS } from "./game-rounds.mjs";
import { bi, langMode, lessonId, store } from "./kit.mjs";

const LANGS = [["en", "EN", "English"], ["es", "ES", "Español"], ["bilingual", "EN + ES", "English + Español"]];
let game = null;
let loading = null;

const json = (url) => fetch(url, { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${url}: ${r.status}`))));

function styles() {
  return Promise.all(
    ["studio.css", "game.css"].map((name) => {
      const href = new URL(`./${name}`, import.meta.url).href;
      if ([...document.styleSheets].some((s) => s.href === href)) return null;
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      return new Promise((done, fail) => {
        link.addEventListener("load", done, { once: true });
        link.addEventListener("error", () => {
          link.remove(); // or the next try would take it for loaded
          fail(new Error(`${name} did not load`));
        }, { once: true });
        document.head.append(link);
      });
    }),
  );
}

/** The page's own word list: every math word with its Spanish. */
function pageWords() {
  try {
    const url = JSON.parse(document.getElementById("hw_v4_cfg")?.textContent || "{}").vocab;
    return url ? json(url).catch(() => []) : Promise.resolve([]);
  } catch {
    return Promise.resolve([]);
  }
}

/** The next lesson's mystery, told early. */
async function nextMystery() {
  const id = document.querySelector("[data-next-lesson]")?.getAttribute("data-next-lesson") || "";
  if (!/^\d+-[\w-]+$/.test(id)) return null;
  return json(`/data/family-homework-notes/${id}.json`).then((n) => n.v3?.hook || null, () => null);
}

/** Tonight counts as a family math night: the page's own record, or the shared event when that is not there. */
function countTonight() {
  if (typeof window.hwRecordNight === "function") {
    window.hwRecordNight();
    window.hwRenderNights?.();
  } else document.dispatchEvent(new CustomEvent("family-math-complete"));
}

function languages(onChange) {
  const box = el("div", "fg-lang");
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "Language / Idioma");
  const mark = () => {
    for (const b of box.children) b.setAttribute("aria-pressed", String(b.dataset.mode === langMode()));
  };
  for (const [mode, label, name] of LANGS) {
    const b = button(label, () => {
      window.hwVoice?.stop();
      window.setLanguageMode?.(mode);
      mark();
      onChange();
    }, "fg-lang__b");
    b.dataset.mode = mode;
    b.setAttribute("aria-label", `${label}, ${name}`);
    box.append(b);
  }
  mark();
  return box;
}

/** Sound effects on or off. On a phone with the ringer off they are quiet anyway; this is for everywhere else. */
function speaker() {
  const b = button("", () => {
    setSound(!soundOn());
    mark();
    sfx("flip");
  }, "fg-sound");
  const mark = () => {
    b.innerHTML = `<span aria-hidden="true">${soundOn() ? "🔊" : "🔇"}</span><span class="fg-sr">${bi("Sound effects", "Efectos de sonido")}</span>`;
    b.setAttribute("aria-pressed", String(soundOn()));
  };
  mark();
  return b;
}

/** What was kept on this device, or a fresh start for any part of it that makes no sense. */
function savedState(kept) {
  const { at, solo, quick, plays, done } = kept || {};
  const steps = quick === true ? 5 : 6;
  return {
    at: Number.isInteger(at) && at >= 0 && at < steps ? at : 0,
    solo: solo === true,
    quick: quick === true,
    plays: Number.isInteger(plays) && plays >= 0 ? plays : 0,
    done: done === true,
  };
}

function build(notes, words, pictureFor) {
  const id = lessonId();
  const unit = id.split("-")[0];
  const saved = store("game");
  const state = savedState(saved.read({}));
  const save = () => saved.write(state);

  const dialog = el("dialog", "fg-game");
  dialog.id = "fg_game";
  dialog.setAttribute("aria-labelledby", "fg_name");
  dialog.setAttribute("data-no-listen", "");
  const top = el("header", "fg-top-bar");
  const name = el("h2", "fg-sr", bi("Tonight’s Game", "El juego de hoy"));
  name.id = "fg_name";
  const x = button(`<span aria-hidden="true">✕</span><span class="fg-sr">${bi("Close the game. Your place is saved.", "Cerrar el juego. El avance queda guardado.")}</span>`, () => ctx.close(), "fg-x");
  const bar = el("div", "fg-bar");
  bar.setAttribute("role", "progressbar");
  bar.setAttribute("aria-label", ariaText(["Game progress", "Progreso del juego"]));
  bar.setAttribute("aria-valuemin", "1");
  const stage = el("div", "fg-stage");
  let refreshScreenLanguage = () => {};
  top.append(
    name,
    x,
    bar,
    speaker(),
    languages(() => {
      paintBar();
      refreshScreenLanguage();
    }),
  );
  dialog.append(top, stage);

  const paintBar = () => {
    const steps = state.quick ? 5 : 6;
    const at = Math.min(state.at, steps - 1);
    bar.setAttribute("aria-label", ariaText(["Game progress", "Progreso del juego"]));
    bar.setAttribute("aria-valuenow", String(at + 1));
    bar.setAttribute("aria-valuemax", String(steps));
    const text = ariaText([`Part ${at + 1} of ${steps}`, `Parte ${at + 1} de ${steps}`]);
    bar.setAttribute("aria-valuetext", text);
    bar.innerHTML = `<span class="fg-sr">${text}</span>${Array.from({ length: steps }, (_, i) => `<i aria-hidden="true" class="${i < at ? "is-done" : i === at ? "is-now" : ""}"></i>`).join("")}`;
  };

  const ctx = {
    id,
    unit,
    get quick() {
      return state.quick;
    },
    pictureFor,
    solo: state.solo,
    luck: 0,
    deal: null,
    sceneUrl: `/assets/design/family/art/scenes/unit-${unit.padStart(2, "0")}.svg`,
    upcoming: nextMystery,
    tiles: () => ctx.opened,
    /** One screen: a heading, what to do, and the buttons that move on. */
    screen({ title, step, body, actions = [], scene = false, cheer = false, big = false }) {
      window.hwVoice?.stop();
      const page = el("section", `fg-screen${cheer ? " fg-screen--cheer" : ""}${big ? " fg-screen--big" : ""}`);
      if (scene) page.append(el("div", "fg-scene", `<img src="${ctx.sceneUrl}" alt="">`));
      const head = el("h3", "fg-title", `${t(title)}${step ? ` <span class="fg-step">${t(step)}</span>` : ""}`);
      head.tabIndex = -1;
      head.setAttribute("data-no-vocab", "");
      const main = el("div", "fg-body");
      main.append(head, ...body.filter(Boolean));
      page.append(main);
      if (actions.length) {
        const foot = el("div", "fg-actions");
        foot.append(...actions);
        page.append(foot);
      }
      stage.replaceChildren(page);
      stage.scrollTop = 0;
      screenShown();
      screenFx(page, cheer);
      head.focus({ preventScroll: true });
    },
    begin(solo) {
      state.solo = solo;
      ctx.solo = solo;
      ctx.next();
    },
    chooseMode(quick) {
      if (state.at !== 0) return;
      state.quick = quick;
      save();
      paintBar();
    },
    setLanguageRefresh(refresh) {
      refreshScreenLanguage = refresh;
    },
    next() {
      state.at += 1;
      if (state.at === flow().length - 1) finish();
      save();
      show();
    },
    close: () => dialog.close(),
    problems() {
      dialog.close();
      document.querySelector('.hw-lab-start [data-act="startFamilyPath"]')?.click();
    },
    again() {
      state.at = 0;
      save();
      start();
    },
  };

  function finish() {
    state.done = true;
    state.plays += 1;
    let storage = null;
    try {
      storage = localStorage;
    } catch {
      /* no storage: the piece still shows */
    }
    ctx.opened = addTile(storage || { getItem: () => null, setItem() {} }, unit, id);
    countTonight();
  }

  function intro(round) {
    const r = ROUNDS[round.kind];
    ctx.screen({
      big: true,
      title: r.name,
      body: [el("p", "fg-icon", `<span aria-hidden="true">${r.icon}</span>`), line((ctx.solo && r.soloHow) || r.how, "fg-line fg-big")],
      actions: [button(["Play", "Jugar"], () => r.play(ctx, round), "is-main")],
    });
  }

  function show() {
    paintBar();
    flow()[state.at]();
  }

  function flow() {
    return gameFlow({
      quick: state.quick,
      rounds: ctx.deal.rounds,
      story: () => story(ctx),
      intro,
      team: () => team(ctx),
      reveal: () => reveal(ctx),
      party: () => party(ctx),
    });
  }

  function start() {
    // The last screen is already counted, so opening again after it is a new game.
    ctx.luck = [...id].reduce((sum, c) => sum + c.charCodeAt(0), state.plays * 3);
    ctx.deal = dealGame(notes, words, id, state.plays, pageQuestions(document, id));
    if (state.at >= flow().length - 1) state.at = 0;
    show();
  }

  dialog.addEventListener("close", () => {
    window.hwVoice?.stop();
    document.body.classList.remove("fg-open");
    dialog.dispatchEvent(new CustomEvent("fg:closed", { bubbles: true, detail: { ...state } }));
    if (!document.activeElement || document.activeElement === document.body) document.querySelector("[data-fg-open]")?.focus({ preventScroll: true });
  });
  document.body.append(dialog);
  return {
    open() {
      document.body.classList.add("fg-open");
      dialog.showModal();
      start();
    },
    dialog,
  };
}

/** Open tonight's game. Rejects when it cannot load, so the caller can fall back to the lesson. */
export async function openGame() {
  // Taps while it loads share one load, so there is only ever one game on the page.
  loading ??= Promise.all([
    json(`/data/family-homework-notes/${lessonId()}.json`),
    pageWords(),
    import("./picture.mjs").then((m) => m.pictureFor, () => null),
    styles(),
  ]).then(([notes, words, pictureFor]) => {
    game = build(notes, words, pictureFor);
  });
  try {
    await loading;
  } catch (error) {
    loading = null;
    throw error;
  }
  if (!game.dialog.open) game.open();
}
