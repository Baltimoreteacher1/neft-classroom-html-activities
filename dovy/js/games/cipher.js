// Decode intercepted messages: a shift dial, or the Hebrew Atbash mirror applied to English letters.
import { button, el } from "../dom.js";
import { atbash, shift } from "../logic.js";
import { play } from "../sound.js";
import { actions, primary, sayer } from "./kit.js";

const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function cipher(spec, host, done) {
  const secret = spec.mode === "atbash" ? atbash(spec.answer) : shift(spec.answer, spec.shift);
  host.append(el("p", { class: "secret", "aria-label": `Coded message: ${secret.split("").join(" ")}` }, secret));
  if (spec.mode === "atbash") return mirror(spec, secret, host, done);
  let by = 0;
  const out = el("p", { class: "answer", role: "status" });
  const dial = el("output", {}, "0");
  const draw = () => { out.textContent = shift(secret, -by); dial.textContent = by; };
  const turn = (d) => () => { by = (by + d + 26) % 26; play([[500 + by * 10, 0.03]]); draw(); say(""); };
  host.append(el("div", { class: "dial" }, button("◀ Turn back", turn(-1)), el("span", {}, "Dial: ", dial), button("Turn forward ▶", turn(1))), out);
  const say = sayer(host);
  host.append(actions(primary("Send decoded message", () => (by === spec.shift ? done() : say("That still reads like static. Keep turning until real words appear.")))));
  draw();
  return () => { by = spec.shift; draw(); done(); };
}

function mirror(spec, secret, host, done) {
  const goal = spec.answer.replace(/[^A-Z]/g, "");
  let typed = "";
  const out = el("p", { class: "answer", role: "status" });
  const draw = () => {
    let i = 0;
    out.textContent = spec.answer.replace(/[A-Z]/g, () => typed[i++] || "_");
  };
  const table = el("div", { class: "atbash", role: "img", "aria-label": "Atbash table: A swaps with Z, B with Y, C with X, and so on to M with N." },
    [...ABC.slice(0, 13)].map((c) => el("span", {}, el("b", {}, c), el("b", {}, atbash(c)))));
  host.append(el("p", { class: "tally" }, "Atbash: each letter swaps with its partner."), table, out,
    el("div", { class: "bank keys" }, [...ABC].map((c) => button(c, () => {
      if (typed.length < goal.length) typed += c;
      draw();
    }, { class: "letter" }))));
  const say = sayer(host);
  host.append(actions(
    primary("Send decoded message", () => {
      if (typed === goal) return done();
      const i = [...goal].findIndex((c, j) => typed[j] !== c);
      say(`Letter ${i + 1} is off. The coded letter there is ${secret.replace(/[^A-Z]/g, "")[i]}.`);
    }),
    button("Erase", () => { typed = typed.slice(0, -1); draw(); say(""); })));
  draw();
  return () => { typed = goal; draw(); done(); };
}
