// biome-ignore-all lint/correctness/noUndeclaredVariables: PAGES, VOLUME, GATES and solved are the book's own script-scope globals
/* The text view: the whole book as headings, pictures in words and lines, in reading order. It is the
 * transcript, the accessible reading view and the printable view. Built from the book's PAGES, so
 * it holds what a reader sees: never hints, worked examples or teacher notes.
 */

import { linesIn, plainText } from "./gn-lines.js";

const DROP = "svg,script,style,button,input,select,textarea,.gwidget,.sfx,.gn-face";
const KEEPABLE = new Set(["balloon", "caption", "sign", "text"]);

/** A small element builder. `attrs.text` and `attrs.html` set the content; `on*` adds a listener. */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "text") el.textContent = v;
    else if (k === "html") el.innerHTML = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, "");
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  el.append(...children.filter(Boolean));
  return el;
}

/** The lines of one page, read from its markup without rendering it (nothing loads or runs). */
export function pageLines(html) {
  const tpl = document.createElement("template");
  const box = tpl.content.ownerDocument.createElement("div");
  box.innerHTML = html;
  return linesIn(box, { pictures: true });
}

function copyInto(target, line, all) {
  if (all.some((o) => o !== line && line.el.contains(o.el))) {
    target.append(line.who ? h("span", { class: "who", text: line.who }) : "", line.text());
    return;
  }
  for (const n of line.el.childNodes) target.append(document.importNode(n, true));
  for (const n of target.querySelectorAll(DROP)) n.remove();
  for (const n of target.querySelectorAll("[style],[id]")) {
    n.removeAttribute("style");
    n.removeAttribute("id");
  }
}

function picture(line) {
  const art = document.importNode(line.el, true);
  for (const face of art.querySelectorAll(".gn-face")) face.remove();
  const figure = h("figure", { class: "gnr-pic" }, art);
  const look = h("button", {
    type: "button",
    class: "gnr-btn gnr-look",
    "aria-pressed": "false",
    text: "🔍 Look closer",
    onclick: () => look.setAttribute("aria-pressed", String(figure.classList.toggle("gnr-zoom"))),
  });
  figure.append(
    h(
      "figcaption",
      {},
      h("p", { class: "gnr-line gnr-picture", text: `Picture: ${line.text()}` }),
      look,
    ),
  );
  return figure;
}

/**
 * @param notebook     bookmarks and clues (gn-notebook.js)
 * @param tools        header controls for reading aloud
 * @param readFrom     (lines, index) starts reading aloud at a line of this view
 * @param openPage     (index) shows a page in the book
 * @param beforeClose  stops any reading of this view
 */
export function createReadingView({ notebook, tools, readFrom, openPage, beforeClose }) {
  let opener = null;
  let inerted = [];
  const column = h("div", { class: "gnr-col" });
  const scroll = h("div", { class: "gnr-scroll", tabindex: "0" }, column);
  const notes = h("section", { class: "gnr-notebook", "data-gnr": true, "data-gn-skip": true });
  const status = h("p", { class: "gnr-status", role: "status" });
  const root = h(
    "div",
    {
      id: "gnRead",
      class: "gnr-view",
      role: "dialog",
      "aria-modal": "true",
      "aria-labelledby": "gnrTitle",
      "data-nsr-ignore": true,
      hidden: true,
    },
    h(
      "header",
      { class: "gnr-head", "data-gn-skip": true },
      h("p", { id: "gnrTitle", class: "gnr-name", text: "Text view" }),
      tools,
      h("button", {
        type: "button",
        class: "gnr-btn",
        text: "🖨 Print",
        onclick: () => window.print(),
      }),
      h("button", { type: "button", class: "gnr-btn", text: "✕ Close", onclick: () => close() }),
      status,
    ),
    scroll,
  );
  document.body.append(root);

  const lines = () => linesIn(column);
  const goTo = (i) => {
    close(false);
    openPage(i);
  };
  const chapter = (i) => h("span", { html: PAGES[i].ch }).textContent;

  function markButton(i) {
    const b = h("button", {
      type: "button",
      class: "gnr-btn",
      "data-mark": String(i),
      "data-gn-skip": true,
      onclick: () => notebook.toggleMark(i),
    });
    return b;
  }

  function clueButton(clue) {
    const b = h("button", {
      type: "button",
      class: "gnr-btn gnr-clue",
      "data-gn-skip": true,
      "aria-label": `Keep as a clue: ${clue.t.slice(0, 80)}`,
      onclick: () => notebook.toggleClue(clue),
    });
    b.clue = clue;
    return b;
  }

  function gateBlock(i) {
    const id = PAGES[i].gate;
    const G = typeof GATES === "undefined" ? null : GATES[id];
    if (!G) return null;
    return h(
      "div",
      { class: "gnr-gate" },
      h("h3", { class: "gnr-line", html: G.title }),
      h("div", { class: "gateprompt gnr-line", html: G.prompt }),
      h("p", {
        "data-gnr": true,
        text: solved.has(id) ? "Solved." : "Not solved yet.",
      }),
      h("button", {
        type: "button",
        class: "gnr-btn",
        text: "Go to the question",
        onclick: () => goTo(i),
      }),
    );
  }

  function pageBlock(p, i) {
    const section = h(
      "section",
      { class: "gnr-page", "data-page": String(i), "aria-labelledby": `gnr-p${i}` },
      h("h2", {
        id: `gnr-p${i}`,
        class: "gnr-line",
        tabindex: "-1",
        text: `Page ${i + 1} of ${PAGES.length}. ${chapter(i)}`,
      }),
      h(
        "div",
        { class: "gnr-pagetools", "data-gnr": true, "data-gn-skip": true },
        h("button", {
          type: "button",
          class: "gnr-btn",
          text: "Open in the book",
          onclick: () => goTo(i),
        }),
        h("button", {
          type: "button",
          class: "gnr-btn gnr-here",
          text: "▶ Read from here",
          onclick: () => {
            const all = lines();
            readFrom(
              all,
              all.findIndex((l) => section.contains(l.el)),
            );
          },
        }),
        markButton(i),
      ),
    );
    const found = pageLines(p.html);
    for (const line of found) {
      if (line.kind === "picture") {
        section.append(picture(line));
        continue;
      }
      const title = line.kind === "title";
      const item = h(title ? "h3" : "p", { class: `gnr-line gnr-${line.kind}` });
      copyInto(item, line, found);
      if (!KEEPABLE.has(line.kind)) {
        section.append(item);
        continue;
      }
      const clue = { p: i, t: plainText(line.el), who: line.who };
      section.append(h("div", { class: "gnr-row" }, item, clueButton(clue)));
    }
    const gate = p.gate && gateBlock(i);
    if (gate) section.append(gate);
    return section;
  }

  function entry(label, open, remove) {
    return h(
      "li",
      {},
      h("button", { type: "button", class: "gnr-btn gnr-entry", text: label, onclick: open }),
      h("button", {
        type: "button",
        class: "gnr-btn",
        text: "Remove",
        "aria-label": `Remove: ${label.slice(0, 80)}`,
        onclick: remove,
      }),
    );
  }

  function paintNotes() {
    const marks = notebook.marks().filter((i) => PAGES[i]);
    const clues = notebook.clues().filter((c) => PAGES[c.p]);
    notes.replaceChildren(
      h("h2", { text: "My notebook" }),
      h("h3", { text: "Bookmarks" }),
      marks.length
        ? h(
            "ul",
            {},
            ...marks.map((i) =>
              entry(
                `Page ${i + 1}: ${chapter(i)}`,
                () => goTo(i),
                () => notebook.toggleMark(i),
              ),
            ),
          )
        : h("p", { text: "No bookmarks yet. Press Bookmark on a page you want to find again." }),
      h("h3", { text: "Clues" }),
      clues.length
        ? h(
            "ul",
            {},
            ...clues.map((c) =>
              entry(
                `${c.who ? `${c.who}: ` : ""}${c.t} (page ${c.p + 1})`,
                () => goTo(c.p),
                () => notebook.toggleClue(c),
              ),
            ),
          )
        : h("p", { text: "No clues yet. Press Clue next to a line that helps you solve a gate." }),
    );
    for (const b of column.querySelectorAll("[data-mark]")) {
      const on = notebook.hasMark(Number(b.dataset.mark));
      b.setAttribute("aria-pressed", String(on));
      b.textContent = on ? "🔖 Bookmarked" : "🔖 Bookmark";
    }
    for (const b of column.querySelectorAll(".gnr-clue")) {
      const on = notebook.hasClue(b.clue);
      b.setAttribute("aria-pressed", String(on));
      b.textContent = on ? "★ Kept" : "☆ Clue";
    }
  }

  function render() {
    column.replaceChildren(
      h("h1", { class: "gnr-booktitle", html: `${VOLUME.title}` }),
      h("p", { class: "gnr-unit", html: VOLUME.unit }),
      notes,
      ...PAGES.map(pageBlock),
    );
    paintNotes();
  }

  root.addEventListener("keydown", (e) => {
    e.stopPropagation(); // the book turns pages on arrow keys; this view scrolls with them
    if (e.key === "Escape") close();
  });
  for (const type of ["touchstart", "touchend"])
    root.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
  // focus can fall to <body> (a button hidden for printing): keys still belong to this view
  document.addEventListener("keydown", (e) => {
    if (root.hidden || e.target !== document.body) return;
    e.stopPropagation();
    if (e.key === "Escape") close();
  });
  notebook.onChange(() => {
    if (!root.hidden) paintNotes();
  });

  function open(i = 0) {
    opener = document.activeElement;
    render();
    root.hidden = false;
    document.body.classList.add("gnr-open");
    inerted = [...document.body.children].filter(
      (el) => el !== root && el.id !== "live" && !el.matches("#gnPopup,.gn-popup-backdrop,script"),
    );
    for (const el of inerted) {
      if (el.inert) inerted = inerted.filter((x) => x !== el);
      else el.inert = true;
    }
    const heading = column.querySelector(`#gnr-p${i}`);
    if (i > 0 && heading) {
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: "start" });
    } else {
      scroll.scrollTop = 0;
      scroll.focus({ preventScroll: true });
    }
  }

  function close(restoreFocus = true) {
    if (root.hidden) return;
    beforeClose();
    root.hidden = true;
    document.body.classList.remove("gnr-open");
    for (const el of inerted) el.inert = false;
    inerted = [];
    column.replaceChildren();
    if (restoreFocus) opener?.focus?.();
  }

  return { open, close, lines, status };
}
