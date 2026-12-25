import { button, el } from "../dom.js";

/** A status line; returns a function that sets it. */
export function sayer(host) {
  const box = el("p", { class: "feedback", role: "status" });
  host.append(box);
  return (text, good = false) => {
    box.textContent = text;
    box.classList.toggle("good", good);
  };
}
export const actions = (...kids) => el("div", { class: "actions" }, ...kids);
export const primary = (label, onclick) => button(label, onclick, { class: "primary" });
export const calmMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Step through frames; jumps to the last one when the reader prefers less motion. */
export function animate(node, frames, show, after, ms = 230) {
  if (calmMotion() || !frames.length) {
    if (frames.length) show(frames.at(-1));
    after();
    return () => {};
  }
  let i = 0;
  const id = setInterval(() => {
    if (!node.isConnected) return clearInterval(id);
    show(frames[i]);
    if (++i >= frames.length) { clearInterval(id); after(); }
  }, ms);
  return () => clearInterval(id);
}
