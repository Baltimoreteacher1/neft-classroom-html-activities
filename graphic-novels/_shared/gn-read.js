// biome-ignore-all lint/correctness/noUndeclaredVariables: PAGES, VOLUME, page, storage, K, openBook, leftIndex, visiblePages are the book's own script-scope globals
/* Listen & read for the Axiom City lesson books: read aloud with the line marked, speed, bookmarks,
 * clues and the text view. Loaded lazily by gn-layer.js; if it fails the book is unchanged.
 *
 * Speech is the browser's own, on this device. Nothing is spoken until a student presses a button.
 * Books for Units 1 and 10 are held as they were (isHeldUnit in gn-lines.js).
 */

import { isHeldUnit, linesIn } from "./gn-lines.js";
import { createNotebook } from "./gn-notebook.js";
import { createReadingView, h } from "./gn-reading-view.js";
import { createPlayer, RATES, readRate, SPEED_NAMES, writeRate } from "./gn-speech.js";

const PLAY_LABEL = { idle: "▶ Read aloud", playing: "❚❚ Pause", paused: "▶ Resume" };

export function start() {
  if (typeof PAGES === "undefined" || typeof VOLUME === "undefined") return;
  if (isHeldUnit(VOLUME.unit) || document.getElementById("gnrBar")) return;
  const hud = document.querySelector("#hud .hudbtns");
  if (!hud) return;

  document.head.append(
    h("link", { rel: "stylesheet", href: "/graphic-novels/_shared/gn-read.css" }),
  );
  const notebook = createNotebook({
    get: (name, d) => storage.get(K(name), d),
    set: (name, value) => storage.set(K(name), value),
  });
  const synth = window.speechSynthesis;
  synth?.getVoices?.(); // browsers load the list on first ask; asking now speaks nothing
  const controlSets = [];
  let marked = null;
  let readingBook = false;

  function mark(line) {
    marked?.classList.remove("gnr-now");
    marked = line?.el || null;
    if (!marked) return;
    marked.classList.add("gnr-now");
    reveal(marked);
  }
  const player =
    synth && window.SpeechSynthesisUtterance
      ? createPlayer({
          synth,
          Utterance: window.SpeechSynthesisUtterance,
          getRate: () => readRate(),
          onLine: mark,
          onState: paint,
        })
      : null;

  function paint(state = player?.state, problem) {
    for (const c of controlSets) {
      c.play.textContent = PLAY_LABEL[state];
      c.stop.disabled = state === "idle";
      c.speed.value = String(readRate());
    }
    const message = problem === "failed" ? "The voice did not start. Press Read aloud again." : "";
    barStatus.textContent = message;
    if (view) view.status.textContent = message;
  }

  function speakFrom(lines, index, fromBook) {
    if (!player || !lines.length) return;
    readingBook = fromBook;
    player.play(lines, Math.max(0, index));
  }

  function controls(getLines, fromBook) {
    if (!player) return h("p", { class: "gnr-status", text: "This browser cannot read aloud." });
    const play = h("button", {
      type: "button",
      class: "gnr-btn gnr-play",
      onclick: () => {
        if (player.state === "playing") player.pause();
        else if (player.state === "paused") player.resume();
        else speakFrom(getLines(), 0, fromBook);
      },
    });
    const stop = h("button", {
      type: "button",
      class: "gnr-btn gnr-stop",
      text: "■ Stop",
      onclick: () => player.stop(),
    });
    const speed = h(
      "select",
      {
        class: "gnr-speed",
        onchange: () => {
          writeRate(Number(speed.value));
          paint();
          player.restartLine();
        },
      },
      ...RATES.map((r, i) => h("option", { value: String(r), text: SPEED_NAMES[i] })),
    );
    controlSets.push({ play, stop, speed });
    return h(
      "div",
      { class: "gnr-controls" },
      play,
      stop,
      h("label", { class: "gnr-speedlabel" }, h("span", { class: "gnr-speedword", text: "Speed" }), speed),
    );
  }

  // ---------------------------------------------------------------- book page
  const leaves = () =>
    [...document.querySelectorAll("#pageL,#pageR")].filter(
      (el) => !el.classList.contains("offscreen"),
    );
  const bookLines = () => leaves().flatMap((leaf) => linesIn(leaf));
  const pageIndex = () => (typeof leftIndex === "function" ? leftIndex() : page);
  const shown = () => (typeof visiblePages === "function" ? visiblePages() : [pageIndex()]);

  const bookmark = h("button", {
    type: "button",
    class: "gnr-btn gnr-mark",
    "aria-pressed": "false",
    onclick: () => {
      // a desktop spread shows two pages: a mark on either one is the mark on screen
      const marks = shown().filter((i) => notebook.hasMark(i));
      for (const i of marks.length ? marks : [pageIndex()]) notebook.toggleMark(i);
    },
  });
  const barStatus = h("p", { class: "gnr-status", role: "status" });
  const hudButton = h("button", {
    type: "button",
    class: "hudbtn gnr-hud",
    "aria-expanded": "false",
    "aria-controls": "gnrBar",
    text: "🔊 Listen",
    onclick: () => showBar(bar.hidden),
  });
  const bar = h(
    "div",
    {
      id: "gnrBar",
      class: "gnr-bar",
      role: "region",
      "aria-label": "Listen and read",
      "data-gn-skip": true,
      "data-nsr-ignore": true, // the speed menu is a setting, never part of a student's saved work
      hidden: true,
    },
    controls(bookLines, true),
    bookmark,
    h("button", {
      type: "button",
      class: "gnr-btn",
      text: "📄 Text view",
      onclick: () => openView(pageIndex()),
    }),
    h("button", {
      type: "button",
      class: "gnr-btn",
      text: "✕",
      "aria-label": "Close listen and read",
      onclick: () => {
        showBar(false);
        hudButton.focus();
      },
    }),
    barStatus,
  );
  // arrows and swipes used on these controls must not also turn the page
  bar.addEventListener("keydown", (e) => e.stopPropagation());
  for (const type of ["touchstart", "touchend"])
    bar.addEventListener(type, (e) => e.stopPropagation(), { passive: true });

  function showBar(on) {
    bar.hidden = !on;
    hudButton.setAttribute("aria-expanded", String(on));
    document.body.classList.toggle("gnr-bar-open", on);
    if (!on) {
      player?.stop();
      return;
    }
    paintBookmark();
    // the Listen button may be hidden now, and the bar is far from it in tab order
    bar.querySelector("button:not([disabled])")?.focus({ preventScroll: true });
  }
  function paintBookmark() {
    const on = shown().some((i) => notebook.hasMark(i));
    bookmark.setAttribute("aria-pressed", String(on));
    bookmark.textContent = on ? "🔖 Bookmarked" : "🔖 Bookmark";
  }

  /** The saved clues, shown under each open gate question on the page. */
  function paintGateClues() {
    for (const old of document.querySelectorAll("details.gnr-clues")) old.remove();
    const clues = notebook.clues();
    if (!clues.length) return;
    for (const prompt of document.querySelectorAll(":is(#pageL,#pageR) .gatebox .gateprompt")) {
      const items = clues.map((c) =>
        h("li", { text: `${c.who ? `${c.who}: ` : ""}${c.t} (page ${c.p + 1})` }),
      );
      prompt.after(
        h(
          "details",
          { class: "gnr-clues", "data-gnr": true, "data-gn-skip": true },
          h("summary", { text: `My clues (${clues.length})` }),
          h("ul", {}, ...items),
        ),
      );
    }
  }

  function openPage(i) {
    page = i;
    openBook();
    const leaf = document.getElementById("pageL");
    leaf?.setAttribute("tabindex", "-1");
    leaf?.focus({ preventScroll: true });
  }

  let view = null;
  view = createReadingView({
    notebook,
    tools: controls(() => view.lines(), false),
    readFrom: (lines, index) => speakFrom(lines, index, false),
    openPage,
    beforeClose: () => player?.stop(),
  });
  function openView(i) {
    player?.stop();
    view.open(i);
  }

  // ---------------------------------------------------------------- wiring
  hud.append(hudButton);
  document.getElementById("coverActions")?.append(
    h("button", {
      type: "button",
      class: "bigbtn alt gnr-cover",
      text: "TEXT VIEW",
      onclick: () => openView(0),
    }),
  );
  document.body.append(bar);
  // the book gives up exactly the room the bar takes (it wraps on a phone and with larger text)
  if (window.ResizeObserver)
    new ResizeObserver(() => {
      if (bar.offsetHeight)
        document.body.style.setProperty("--gnr-bar-h", `${bar.offsetHeight}px`);
    }).observe(bar);

  const stopBook = () => {
    if (readingBook) player?.stop();
  };
  const turned = new MutationObserver(() => {
    stopBook();
    paintBookmark();
    paintGateClues();
  });
  for (const leaf of document.querySelectorAll("#pageL,#pageR"))
    turned.observe(leaf, { childList: true });
  const covered = new MutationObserver(() => {
    const over =
      document.body.classList.contains("gnc-open") ||
      document.querySelector("#teacherModal.open,#workedModal.open");
    if (over) player?.stop();
    else paint(); // Panel View may have changed the speed
  });
  for (const el of [document.body, ...document.querySelectorAll("#teacherModal,#workedModal")])
    covered.observe(el, { attributes: true, attributeFilter: ["class"] });
  addEventListener("pagehide", () => player?.stop());
  notebook.onChange(() => {
    paintBookmark();
    paintGateClues();
  });
  paint("idle");
  paintBookmark();
  paintGateClues();
}

/** Scroll the marked line into view inside its own page, without moving anything else. */
function reveal(el) {
  const box = el.closest(".page-inner,.gnr-scroll");
  if (!box) return;
  const line = el.getBoundingClientRect();
  const port = box.getBoundingClientRect();
  if (line.top < port.top + 8) box.scrollTop -= port.top + 8 - line.top;
  else if (line.bottom > port.bottom - 8)
    box.scrollTop += Math.min(line.bottom - port.bottom + 8, line.top - port.top - 8);
}
