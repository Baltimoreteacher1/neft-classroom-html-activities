// Small DOM helpers for the player. No page dependencies: the same file runs on the site and inside a downloaded lesson.
export function el(tag, attrs = {}, ...kids) {
  const n = ["svg", "g", "rect", "circle", "line", "path", "text", "ellipse"].includes(tag)
    ? document.createElementNS("http://www.w3.org/2000/svg", tag)
    : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "on") for (const [e, f] of Object.entries(v)) n.addEventListener(e, f);
    else if (k === "text") n.textContent = v;
    else if (k === "css") for (const [p, x] of Object.entries(v)) n.style.setProperty(p, x); // CSSOM: allowed by the page's CSP
    else n.setAttribute(k, v === true ? "" : String(v));
  }
  n.append(...kids.flat(3).filter((c) => c != null && c !== false));
  return n;
}
export const btn = (text, click, attrs = {}) => el("button", { type: "button", class: "lx-btn", text, on: { click }, ...attrs });
/** Bilingual lesson text: English is the learning language; Spanish sits under it when the page is in Spanish. */
export function both(t, lang, tag = "p", attrs = {}) {
  const n = el(tag, { lang: "en", ...attrs, text: t?.en || "" });
  if (lang !== "es" || !t?.es) return n;
  return el(tag === "span" ? "span" : "div", { class: "lx-both" }, n, el(tag === "span" ? "span" : "p", { lang: "es", class: "lx-es", text: t.es }));
}
export const calm = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches ||
  document.documentElement.hasAttribute("data-a11y-motion");
export const wait = (ms) => new Promise((r) => setTimeout(r, calm() ? 0 : ms));
export const fmt = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));
let uid = 0;
export const nextId = (p) => `lx-${p}-${++uid}`;

/** Read text aloud with the device's own voice. `host.speak` lets the site use the reader's saved voice and speed. */
export function listenButton(text, say, host = {}) {
  const ready = host.speak || ("speechSynthesis" in window && "SpeechSynthesisUtterance" in window);
  if (!ready) return el("p", { class: "lx-note", text: say("noVoice") });
  let on = false;
  const b = btn(say("listen"), () => {
    if (on) {
      speechSynthesis.cancel();
      return done();
    }
    on = true;
    b.textContent = say("stop");
    if (host.speak) return Promise.resolve(host.speak(text)).then(done, done);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = 0.9;
    u.onend = done;
    u.onerror = done;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }, { class: "lx-btn lx-quiet" });
  function done() {
    on = false;
    b.textContent = say("listen");
  }
  return b;
}
export const hush = () => globalThis.speechSynthesis?.cancel();
