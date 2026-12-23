// Dialogs: words, settings and the story. Native <dialog> gives focus trapping, Escape and a backdrop.
import { btn, chooseMotion, h, iconBtn, motionChoice, s } from "../dom.mjs";
import { text } from "../i18n/i18n.mjs";
import { WORDS } from "../data/museum.mjs";
import { canSpeak, speak } from "../speech.mjs";

function open(title, cls, ...content) {
  const from = document.activeElement;
  const d = h("dialog", { class: `sheet ${cls}`, "aria-labelledby": "sheet-title" }, h("div", { class: "sheet-head" }, h("h2", { id: "sheet-title", tabindex: "-1", msg: title }), btn("dialog.close", () => d.close(), "btn quiet")), content);
  d.addEventListener("click", (e) => e.target === d && d.close());
  d.addEventListener("close", () => {
    d.remove();
    if (from?.isConnected) from.focus();
  });
  document.body.append(d);
  d.showModal();
  return d;
}

const L = (x1, y1, x2, y2, c = "g-line") => s("line", { x1, y1, x2, y2, class: c });
const dotAt = (cx, cy, c = "g-dot") => s("circle", { cx, cy, r: 5, class: c });
const line = (...extra) => [L(6, 34, 114, 34), ...[20, 40, 60, 80, 100].map((x) => L(x, x === 60 ? 26 : 30, x, x === 60 ? 42 : 38)), s("text", { x: 60, y: 56, "text-anchor": "middle", class: "g-num" }, "0"), ...extra];
const axes = (...extra) => [L(12, 34, 108, 34), L(60, 4, 60, 64), ...extra];
// One small picture for each word.
const PICTURES = {
  integer: () => line(dotAt(20, 34), dotAt(40, 34), dotAt(60, 34), dotAt(80, 34), dotAt(100, 34)),
  opposite: () => line(dotAt(20, 34), dotAt(100, 34, "g-dot two"), s("path", { d: "M20 22Q60 -2 100 22", class: "g-arc" })),
  rational: () => line(dotAt(50, 34), s("text", { x: 46, y: 20, "text-anchor": "middle", class: "g-num" }, "−1/2")),
  absolute: () => line(L(20, 34, 60, 34, "g-beam"), dotAt(20, 34)),
  quadrant: () => axes(s("rect", { x: 60, y: 4, width: 48, height: 30, class: "g-fill" })),
  pair: () => axes(L(60, 34, 90, 34, "g-beam"), L(90, 34, 90, 14, "g-beam"), dotAt(90, 14)),
  origin: () => axes(dotAt(60, 34)),
  reflection: () => axes(dotAt(85, 16), dotAt(85, 52, "g-dot two"), s("path", { d: "M85 16V52", class: "g-arc" })),
  xaxis: () => axes(L(12, 34, 108, 34, "g-beam")),
  yaxis: () => axes(L(60, 4, 60, 64, "g-beam")),
};

export function wordsDialog(focusWord) {
  const d = open("words.title", "words", h("ul", { class: "word-list" }, WORDS.map((w) => h("li", { class: "word", id: `word-${w}`, tabindex: "-1" }, s("svg", { viewBox: "0 0 120 68", "aria-hidden": "true", class: "word-pic" }, PICTURES[w]()), h("div", {}, h("p", { class: "term" }, h("span", { msg: `word.${w}` }), " ", h("span", { class: "other", lang: document.documentElement.lang === "es" ? "en" : "es" }, text(`word.${w}`, document.documentElement.lang === "es" ? "en" : "es")), canSpeak() ? iconBtn("speak", { k: "words.hear", p: { w: { k: `word.${w}` } } }, () => speak(`word.${w}`, `def.${w}`), "icon-btn soft") : null), h("p", { msg: `def.${w}` }))))));
  if (focusWord) {
    const row = d.querySelector(`#word-${focusWord}`);
    row.scrollIntoView({ block: "center" });
    row.focus({ preventScroll: true });
  }
}

export function storyDialog() {
  open("story.title", "story", [1, 2, 3].map((i) => h("p", { msg: `story.${i}` })), h("h3", { msg: "story.how" }), h("ol", {}, [1, 2, 3].map((i) => h("li", { msg: `story.how.${i}` }))));
}

/** @param app { save, store, applySettings, reset } */
export function settingsDialog(app) {
  const st = app.save().settings;
  const set = (k, v) => {
    app.store.update((x) => { x.settings[k] = v; });
    app.applySettings();
  };
  const toggle = (k, label, on = st[k], write = (v) => v) => h("label", { class: "switch" }, h("input", { type: "checkbox", checked: on, onchange: (e) => set(k, write(e.target.checked)) }), h("span", { msg: label }));
  const motion = h("select", { id: "set-motion", onchange: (e) => chooseMotion(e.target.value) }, ["auto", "calm", "full"].map((v) => h("option", { value: v, selected: motionChoice() === v, msg: `set.motion.${v}` })));
  const ask = h("div", { class: "reset" }, btn("set.reset", () => {
    const yes = btn("set.reset.yes", () => {
      d.close();
      app.reset();
    }, "btn danger");
    ask.replaceChildren(h("p", { msg: "set.reset.ask" }), h("div", { class: "actions" }, yes, btn("set.reset.no", () => d.close(), "btn quiet")));
    yes.focus();
  }, "btn quiet"));
  const d = open("set.title", "settings", toggle("sound", "set.sound"), toggle("contrast", "set.contrast"), toggle("big", "set.big"), h("div", { class: "field" }, h("label", { for: "set-motion", msg: "set.motion" }), motion), h("p", { class: "tip", msg: "set.saved" }), ask);
}
