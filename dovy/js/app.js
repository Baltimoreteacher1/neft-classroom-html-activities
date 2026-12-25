import { button, el } from "./dom.js";
import { BOOKS } from "./books/index.js";
import { build } from "./build.js";
import { drawPanel } from "./scenes.js";
import { choicePage, gamePage, story } from "./pages.js";
import { reset, save, state } from "./store.js";
import { chime, readAloud, stopReading } from "./sound.js";

const main = document.getElementById("main");
const link = (label, href, cls = "button") => el("a", { href, class: cls }, label);
const pageCount = (book) => book.pages.length + 1; // the last page is the debrief

function shelf() {
  const { cores, pages } = state();
  const won = BOOKS.filter((b) => cores.includes(b.id));
  const wall = el("ul", { class: "wall", "aria-label": `Light Cores recovered: ${won.length} of ${BOOKS.length}` },
    BOOKS.map((b, i) => el("li", { class: cores.includes(b.id) ? "have" : "", style: `--core:${b.core}` }, i + 1)));
  const files = BOOKS.map((b, i) => {
    const page = pages[b.id] || 0;
    if (i && !cores.includes(BOOKS[i - 1].id) && !page)
      return el("li", {}, el("div", { class: "cover sealed" },
        el("div", {}, el("span", { class: "num" }, `File ${i + 1} · ${b.theme}`), el("h2", {}, "Classified"),
          el("p", {}, `Close File ${i} to unseal this one.`))));
    const status = cores.includes(b.id) ? "✔ Case closed" : page ? `In progress: page ${page + 1}` : "Unopened";
    return el("li", {}, el("a", { class: "cover", href: `#/book/${b.id}/${page}` },
      el("span", { html: drawPanel(b.cover, `Cover of ${b.title}`) }),
      el("div", {},
        el("span", { class: "num" }, `File ${i + 1} · ${b.theme}`),
        el("h2", {}, b.title),
        el("p", {}, b.blurb),
        el("span", { class: "got" }, status))));
  });
  return [
    el("div", { class: "hero-banner" },
      el("h1", {}, "Dovy: The Seven Lights"),
      el("p", {}, "Seven cores. One thief. A neighborhood going dark."),
      wall),
    won.length ? el("section", { class: "gear" }, el("h2", {}, "Your gear"),
      el("ul", {}, won.map((b) => el("li", { style: `--core:${b.core}` }, el("b", {}, b.gadget[0]), " ", b.gadget[1])))) : null,
    el("ul", { class: "shelf" }, files),
    el("div", { class: "extras" },
      link("Open the Workshop", "#/lab"),
      button("Erase saved progress", (e) => {
        if (e.target.dataset.sure) { reset(); return render(); }
        e.target.dataset.sure = "1";
        e.target.textContent = "Tap again to erase everything";
      }, { class: "ghost" })),
  ];
}

function progress(book, n) {
  const total = pageCount(book);
  return el("div", { class: "progress" },
    el("span", {}, `Page ${n + 1} of ${total}`),
    el("ol", { "aria-hidden": "true" }, Array.from({ length: total }, (_, i) =>
      el("li", { class: i < n ? "done" : i === n ? "here" : "" }))));
}

function debrief(book) {
  save((d) => { if (!d.cores.includes(book.id)) d.cores.push(book.id); });
  const i = BOOKS.indexOf(book);
  const next = BOOKS[i + 1];
  return el("section", { class: "card-page reward" },
    el("h2", {}, `${book.coreName} recovered`),
    el("div", { html: drawPanel({ ...book.cover, sfx: "CORE ONLINE", props: [["core", 200, 120, 1.6, book.core]] }, `${book.coreName} glowing above Dovy`) }),
    el("p", {}, el("b", {}, `New gear: ${book.gadget[0]}. `), book.gadget[1]),
    el("div", { class: "fact" }, el("b", {}, "Workshop challenge: "), book.mission),
    el("p", {}, `Cores: ${state().cores.length} of ${BOOKS.length}`),
    el("div", { class: "actions" },
      next ? link(`Open File ${i + 2}`, `#/book/${next.id}/0`, "button primary") : link("Back to HQ", "#/", "button primary"),
      button("Print my agent card", () => window.print())));
}

function reader(book, n) {
  save((d) => { d.pages[book.id] = n === book.pages.length ? 0 : n; });
  const go = (to) => { location.hash = `#/book/${book.id}/${to}`; };
  const next = button("Next ▶", () => go(n + 1), { class: "primary" });
  const why = el("span", { class: "why" }, "");
  const unlock = () => { next.disabled = false; why.textContent = ""; };
  const lock = (text) => { next.disabled = true; why.textContent = text; };
  const page = book.pages[n];
  let body;
  if (!page) body = debrief(book);
  else if (page.kind === "story") body = story(page);
  else if (page.kind === "choice") { lock("Make the call to continue."); body = choicePage(page, unlock); }
  else { lock("Clear the mission to continue."); body = gamePage(page, `${book.id}-${n}`, unlock); }
  const nav = el("nav", { class: "nav", "aria-label": "Turn pages" },
    n ? button("◀ Back", () => go(n - 1)) : link("◀ HQ", "#/"),
    why,
    page ? next : link("HQ", "#/"));
  return [
    progress(book, n),
    el("h1", { class: "page-title" }, book.title),
    body,
    nav,
  ];
}

function lab() {
  const host = el("section", { class: "challenge" },
    el("h1", {}, "Workshop"),
    el("p", { class: "ask" }, "Design anything. It stays saved on this device."));
  build({ rows: 12, cols: 12, start: state().lab, onchange: (cells) => save((d) => { d.lab = [...cells]; }) }, host);
  host.append(el("div", { class: "actions" }, button("Clear the board", () => { save((d) => { d.lab = []; }); render(); })));
  return [host];
}

function render() {
  stopReading();
  const [, view, id, num] = location.hash.split("/");
  const book = BOOKS.find((b) => b.id === id);
  let nodes;
  if (view === "book" && book) nodes = reader(book, Math.max(0, Math.min(book.pages.length, Number(num) || 0)));
  else nodes = view === "lab" ? lab() : shelf();
  main.replaceChildren(...nodes.filter(Boolean));
}

const sound = document.getElementById("sound");
const showSound = () => {
  sound.setAttribute("aria-pressed", state().sound);
  sound.textContent = state().sound ? "Sound: on" : "Sound: off";
};
sound.addEventListener("click", () => { save((d) => { d.sound = !d.sound; }); showSound(); chime(); });
document.getElementById("calm").addEventListener("click", () => document.getElementById("calm-box").showModal());
document.getElementById("read").addEventListener("click", () => {
  const skip = "nav, .progress, svg, .bank, .board, .grid, .beamgrid, .deck, .arrows, .actions, .atbash";
  const copy = main.cloneNode(true);
  copy.querySelectorAll(skip).forEach((n) => n.remove());
  copy.querySelectorAll("h1,h2,h3,p,b,li,figcaption,button").forEach((n) => n.append(". "));
  readAloud(copy.textContent.replace(/\s+/g, " "));
});
document.querySelector(".skip").addEventListener("click", (e) => { e.preventDefault(); main.focus(); });
window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); main.focus({ preventScroll: true }); });
showSound();
render();
