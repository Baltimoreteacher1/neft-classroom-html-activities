import { button, el } from "./dom.js";
import { BOOKS } from "./books/index.js";
import { CHALLENGES } from "./challenges.js";
import { build } from "./build.js";
import { NAMES } from "./art.js";
import { AIR, drawPanel } from "./scenes.js";
import { reset, save, state } from "./store.js";
import { chime, readAloud, stopReading } from "./sound.js";

const main = document.getElementById("main");
const link = (label, href, cls = "button") => el("a", { href, class: cls }, label);
const narrow = () => window.matchMedia("(max-width: 680px)").matches;
const pageCount = (book) => book.pages.length + 1; // the last page is the reward

function shelf() {
  const { bricks, pages } = state();
  const wall = el("ul", { class: "wall", "aria-label": `Light Bricks collected: ${bricks.length} of ${BOOKS.length}` },
    BOOKS.map((b, i) => el("li", { class: bricks.includes(b.id) ? "have" : "", style: `--brick:${b.brick}` }, bricks.includes(b.id) ? "★" : i + 1)));
  const covers = BOOKS.map((b, i) => {
    const page = pages[b.id] || 0;
    const status = bricks.includes(b.id) ? "★ Brick collected" : page ? `Keep going: page ${page + 1}` : "";
    return el("li", {}, el("a", { class: "cover", href: `#/book/${b.id}/${page}` },
      el("span", { html: drawPanel(b.cover, `Cover of ${b.title}`) }),
      el("div", {},
        el("span", { class: "num" }, `Book ${i + 1} · ${b.theme}`),
        el("h2", {}, b.title),
        el("p", {}, b.blurb),
        status ? el("span", { class: "got" }, status) : null)));
  });
  return [
    el("div", { class: "hero-banner" },
      el("h1", {}, "Dovy and the Seven Light Bricks"),
      el("p", {}, "You are the hero. Build, solve, and help. Pick any book. There are no timers, and you can try as many times as you like."),
      wall),
    el("ul", { class: "shelf" }, covers),
    el("div", { class: "extras" },
      link("🧱 Open the Brick Lab", "#/lab"),
      button("Start all books again", (e) => {
        if (e.target.dataset.sure) { reset(); return render(); }
        e.target.dataset.sure = "1";
        e.target.textContent = "Tap again to erase saved progress";
      })),
  ];
}

function progress(book, n) {
  const total = pageCount(book);
  return el("div", { class: "progress" },
    el("span", {}, `Page ${n + 1} of ${total}`),
    el("ol", { "aria-hidden": "true" }, Array.from({ length: total }, (_, i) =>
      el("li", { class: i < n ? "done" : i === n ? "here" : "" }))));
}

// On wide screens, the last panel of an odd run of half-width panels takes the whole row.
function fullRow(panels, i) {
  if (panels[i].shape) return false;
  let start = i;
  while (start > 0 && !panels[start - 1].shape) start--;
  return (i - start) % 2 === 0 && (i === panels.length - 1 || Boolean(panels[i + 1].shape));
}

function story(page) {
  return el("div", { class: "panels" }, page.panels.map((p, i) => {
    const spoken = p.say || [];
    const seen = (p.actors || []).map(([who]) => NAMES[who]).join(", ");
    const side = (who) => ((p.actors || []).find(([n]) => n === who)?.[1] > 200 ? "right" : "left");
    const dark = ["dining", "night", "hill"].includes(p.bg);
    return el("figure", { class: `panel ${p.shape || "box"}${fullRow(page.panels, i) ? " full" : ""}` },
      p.cap ? el("figcaption", { class: "caption" }, p.cap) : null,
      spoken.length ? el("div", { class: dark ? "bubbles dark" : "bubbles", style: `--air:${AIR[p.bg]}` }, spoken.map(([who, text]) =>
        el("p", { class: `bubble ${side(who)}` }, el("b", {}, NAMES[who]), text))) : null,
      el("div", { class: "art", html: drawPanel(narrow() && p.shape === "wide" ? { ...p, shape: "box" } : p, p.alt || (seen ? `Comic picture with ${seen}` : "Comic picture")) }));
  }));
}

function challenge(page, key, unlock) {
  const host = el("section", { class: "challenge" },
    el("span", { class: "badge" }, page.badge || "Hero challenge"),
    el("h2", {}, page.title),
    el("p", { class: "ask" }, page.ask));
  let shown = false;
  let showingHow = false;
  const show = CHALLENGES[page.kind](page, host, () => {
    if (shown) return;
    shown = true;
    save((d) => { d.solved[key] = true; });
    chime();
    const box = el("div", { class: "solved", role: "status" },
      el("h3", {}, showingHow ? "Here is how it works" : "You did it!"), el("p", {}, page.win));
    host.append(box);
    unlock();
    box.scrollIntoView({ block: "nearest" });
  });
  if (state().solved[key]) {
    host.append(el("p", { class: "fact" }, "You already solved this one. Play it again, or tap Next."));
    unlock();
  }
  const hints = el("div", { class: "hints" });
  let used = 0;
  const more = button("💡 Give me a hint", () => {
    if (used < page.hints.length) {
      hints.insertBefore(el("p", { role: "status" }, page.hints[used++]), more);
      if (used === page.hints.length && show) more.textContent = "👀 Show me how";
      else if (used === page.hints.length) more.remove();
      return;
    }
    showingHow = true;
    show();
    more.remove();
  });
  hints.append(more);
  host.append(hints);
  return host;
}

function choice(page, key, unlock) {
  const reply = el("div", { role: "status" });
  if (state().solved[key]) unlock();
  return el("section", { class: "challenge" },
    el("span", { class: "badge" }, "Hero choice"),
    el("h2", {}, page.title),
    el("p", { class: "ask" }, page.ask),
    el("p", {}, "There is more than one good answer. Tap one to see what happens."),
    el("div", { class: "choices" }, page.options.map(([label, result]) => button(label, () => {
      reply.replaceChildren(el("p", { class: "solved" }, result));
      save((d) => { d.solved[key] = true; });
      unlock();
    }))),
    reply);
}

function reward(book) {
  save((d) => { if (!d.bricks.includes(book.id)) d.bricks.push(book.id); });
  const i = BOOKS.indexOf(book);
  const next = BOOKS[i + 1];
  return el("section", { class: "card-page reward" },
    el("h2", {}, `You earned the ${book.brickName}!`),
    el("div", { html: drawPanel({ ...book.cover, sfx: "LIGHT BRICK!", props: [["brick", 200, 110, 1.8, book.brick]] }, `${book.brickName} shining above Dovy`) }),
    el("p", {}, el("b", {}, `New hero power: ${book.power[0]}. `), book.power[1]),
    el("div", { class: "fact" }, el("b", {}, "Real-life building mission: "), book.mission),
    el("p", {}, `Bricks collected: ${state().bricks.length} of ${BOOKS.length}`),
    el("div", { class: "actions" },
      next ? link(`Read Book ${i + 2}`, `#/book/${next.id}/0`, "button primary") : link("See your Light Brick wall", "#/", "button primary"),
      button("🖨️ Print my hero card", () => window.print())));
}

function reader(book, n) {
  save((d) => { d.pages[book.id] = n === book.pages.length ? 0 : n; });
  const go = (to) => { location.hash = `#/book/${book.id}/${to}`; };
  const next = button("Next ➡", () => go(n + 1), { class: "primary" });
  const why = el("span", { class: "why" }, "");
  const unlock = () => { next.disabled = false; why.textContent = ""; };
  const lock = (text) => { next.disabled = true; why.textContent = text; };
  const page = book.pages[n];
  const key = `${book.id}-${n}`;
  let body;
  if (!page) body = reward(book);
  else if (page.kind === "story") body = story(page);
  else if (page.kind === "choice") { lock("Tap one choice to keep going."); body = choice(page, key, unlock); }
  else if (page.optional) body = challenge(page, key, unlock);
  else { lock("Solve this to keep going. Hints are here to help."); body = challenge(page, key, unlock); }
  const nav = el("nav", { class: "nav", "aria-label": "Turn pages" },
    n ? button("⬅ Back", () => go(n - 1)) : link("⬅ Books", "#/"),
    why,
    page ? next : link("All books", "#/"));
  return [
    progress(book, n),
    el("h1", { class: "page-title" }, book.title),
    n ? null : el("p", { class: "badge" }, `A ${book.theme} adventure`),
    body,
    nav,
  ];
}

function lab() {
  const host = el("section", { class: "challenge" },
    el("h1", {}, "Brick Lab"),
    el("p", { class: "ask" }, "Build anything you like. Your build is saved on this device."));
  build({ rows: 10, cols: 10, start: state().lab, onchange: (cells) => save((d) => { d.lab = [...cells]; }) }, host);
  host.append(el("div", { class: "actions" }, button("Clear the board", () => { save((d) => { d.lab = []; }); render(); })));
  return [host];
}

function render() {
  stopReading();
  const [, view, id, num] = location.hash.split("/");
  const book = BOOKS.find((b) => b.id === id);
  let nodes;
  if (view === "book" && book) {
    const n = Math.max(0, Math.min(book.pages.length, Number(num) || 0));
    nodes = reader(book, n);
  } else nodes = view === "lab" ? lab() : shelf();
  main.replaceChildren(...nodes.filter(Boolean));
}

const sound = document.getElementById("sound");
const showSound = () => {
  sound.setAttribute("aria-pressed", state().sound);
  sound.textContent = state().sound ? "🔊 Sounds: on" : "🔈 Sounds: off";
};
sound.addEventListener("click", () => { save((d) => { d.sound = !d.sound; }); showSound(); chime(); });
document.getElementById("calm").addEventListener("click", () => document.getElementById("calm-box").showModal());
document.getElementById("read").addEventListener("click", () => {
  const skip = "nav, .progress, svg, .bank, .grid, .board, .arrows, .actions, .hanukkiah, .palette, .slots";
  const copy = main.cloneNode(true);
  copy.querySelectorAll(skip).forEach((n) => n.remove());
  copy.querySelectorAll("h1,h2,h3,p,b,figcaption,button").forEach((n) => n.append(". "));
  readAloud(copy.textContent.replace(/\s+/g, " "));
});
document.querySelector(".skip").addEventListener("click", (e) => { e.preventDefault(); main.focus(); });
window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); main.focus({ preventScroll: true }); });
showSound();
render();
