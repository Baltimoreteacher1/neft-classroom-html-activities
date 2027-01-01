/**
 * The way in to Tonight's Game (game.mjs) on a family homework page: the first button in the hero,
 * and links that say ?play=1 (the hub's Tonight card). The game itself downloads on that first tap.
 * If it cannot load, the page stays as it was and says so.
 */
import { gameUnderWay } from "../../curriculum/family-connections/shared/try-first.js";
import { bi, el, store } from "./kit.mjs";

const load = () => import("./game.mjs");

function label(b) {
  const kept = store("game").read({});
  const done = kept?.done === true;
  b.innerHTML = gameUnderWay(kept) ? bi("Keep playing", "Seguir jugando") : done ? bi("Play again", "Jugar otra vez") : bi("Play tonight’s game", "Jugar el juego de hoy");
}

function open(note) {
  // The first tap downloads the game: say something is happening.
  const play = document.querySelector("[data-fg-open]");
  play?.setAttribute("aria-busy", "true");
  note.innerHTML = bi("Opening the game…", "Abriendo el juego…");
  return load()
    .then((m) => m.openGame())
    .then(
      () => {
        note.textContent = "";
        play?.removeAttribute("aria-busy");
      },
      (error) => {
        console.warn(error);
        play?.removeAttribute("aria-busy");
        note.innerHTML = bi("The game did not load. Reload the page to try again. The lesson below still works.", "El juego no se cargó. Vuelvan a cargar la página para intentarlo otra vez. La lección de abajo sí funciona.");
      },
    );
}

function mount(actions) {
  if (document.querySelector("[data-fg-open]")) return;
  const lesson = actions.querySelector('[data-lab="start"]');
  const about = actions.querySelector(".hw-lab-done");
  const play = el("button", "hw-lab-btn hw-lab-btn--start fg-open-btn");
  play.type = "button";
  play.dataset.fgOpen = "";
  label(play);
  const note = el("p", "fg-note");
  note.setAttribute("role", "status");
  play.addEventListener("click", () => open(note));
  // One main button. "Start the lesson" keeps working beside it, in the quieter style.
  lesson?.classList.replace("hw-lab-btn--start", "hw-lab-btn--go");
  actions.prepend(play);
  // Units 1 and 10 are on hold, so they keep the earlier wording.
  const held = /\/lessons\/(1|10)-/.test(globalThis.location?.pathname ?? "");
  if (about) about.innerHTML = held
    ? bi("About 7 minutes, for one or two. No grade. Grown-up, you don’t need to know the math.", "Unos 7 minutos, para una o dos personas. Sin calificación. Adultos: no necesitan saber la matemática.")
    : bi("7 minutes. 1 or 2 players. No grade. Grown-ups don’t need to know the math.", "7 minutos. 1 o 2 personas. Sin nota. Los adultos no necesitan saber las matemáticas.");
  actions.append(note);
  document.addEventListener("fg:closed", () => label(play));

  const url = new URL(location.href);
  if (url.searchParams.get("play") !== "1") return;
  url.searchParams.delete("play");
  history.replaceState(history.state, "", url.href);
  open(note);
}

/** The Learning Lab draws the hero's buttons after the page's own scripts run, so wait for them. */
export function mountGame() {
  const find = () => document.querySelector(".hw-hero .hw-lab-start");
  if (find()) return mount(find());
  const watch = new MutationObserver(() => {
    if (!find()) return;
    watch.disconnect();
    mount(find());
  });
  watch.observe(document.querySelector(".hw-hero") || document.body, { childList: true, subtree: true });
}
