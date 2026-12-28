// Memorize a shofar sequence, hide it, and send it back.
import { button, el } from "../dom.js";
import { play } from "../sound.js";
import { actions, primary, sayer } from "./kit.js";

const TONES = { Tekiah: [[370, 1.1]], Shevarim: [[392, 0.35], [392, 0.35], [392, 0.35]], Teruah: Array(9).fill([415, 0.07]), "Tekiah Gedolah": [[370, 2.4]] };
const SHAPES = { Tekiah: "▬▬▬▬", Shevarim: "▬ ▬ ▬", Teruah: "•••••••••", "Tekiah Gedolah": "▬▬▬▬▬▬▬▬" };

export function signal(spec, host, done) {
  let typed = [];
  let showing = true;
  const chip = (name) => el("span", { class: "signal" }, el("b", {}, name), el("span", { "aria-hidden": "true" }, SHAPES[name]));
  const target = el("div", { class: "signals" });
  const mine = el("div", { class: "signals mine", "aria-label": "Your signal", role: "status" });
  const draw = () => {
    target.replaceChildren(...(showing ? spec.pattern.map(chip) : [el("span", {}, "Hidden. You can peek again any time.")]));
    mine.replaceChildren(...(typed.length ? typed.map(chip) : [el("span", {}, "Your signal appears here.")]));
    toggle.textContent = showing ? "I have it — hide it" : "Peek again";
  };
  const toggle = button("", () => { showing = !showing; typed = []; draw(); say(""); });
  host.append(el("h3", {}, "Incoming signal"), target,
    actions(toggle, button("Hear it (turn sound on first)", () => play(spec.pattern.flatMap((n) => TONES[n])))),
    el("h3", {}, "Send it back"), mine,
    el("div", { class: "bank" }, Object.keys(TONES).map((n) => button(n, () => {
      if (typed.length >= spec.pattern.length) return;
      showing = false;
      typed.push(n);
      play(TONES[n]);
      draw();
    }, { class: "card" }))));
  const say = sayer(host);
  host.append(actions(
    primary("Transmit", () => {
      if (spec.pattern.length === typed.length && spec.pattern.every((p, i) => typed[i] === p)) return done();
      const i = spec.pattern.findIndex((p, j) => typed[j] !== p);
      say(`Sound ${i + 1} does not match. Peek and try again.`);
    }),
    button("Erase last", () => { typed.pop(); draw(); })));
  draw();
  return () => { typed = [...spec.pattern]; showing = true; draw(); done(); };
}
