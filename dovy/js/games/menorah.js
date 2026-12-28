// Set up and light a pretend hanukkiah in the right order.
import { button, el } from "../dom.js";
import { lightOrder, placeOrder } from "../logic.js";
import { play } from "../sound.js";
import { sayer } from "./kit.js";

export function menorah(spec, host, done) {
  let lighting = false;
  let taken = [];
  const step = el("h3", {});
  const row = el("div", { class: "hanukkiah" });
  const shamash = el("p", { class: "shamash" });
  const draw = (focus) => {
    shamash.textContent = lighting ? "🔥 The shamash (helper candle) is lit." : "🕯️ The shamash (helper candle) is waiting.";
    step.textContent = lighting
      ? "Step 2: Light the candles in order. Tap them."
      : `Step 1: It is night ${spec.night}. Put the candles in the holders, in order.`;
    // Position 8 is drawn first so position 1 sits at the right.
    row.replaceChildren(...[8, 7, 6, 5, 4, 3, 2, 1].map((p) => {
      const placed = lighting ? p <= spec.night : taken.includes(p);
      const lit = lighting && taken.includes(p);
      const label = `Holder ${p} from the right: ${lit ? "lit" : placed ? "candle" : "empty"}`;
      return button(el("span", { "aria-hidden": "true", class: "wick" }, lit ? "🔥" : placed ? "🕯️" : "◡"),
        () => choose(p), { class: "holder", "aria-label": label, "data-p": p });
    }));
    if (focus) row.querySelector(`[data-p="${focus}"]`)?.focus();
  };
  const choose = (p) => {
    const want = (lighting ? lightOrder : placeOrder)(spec.night)[taken.length];
    if (p !== want)
      return say(lighting
        ? "Look for the newest candle. It is on the left. Light it first, then move right."
        : "Candles go in starting at the right side. Add the next one beside the last.");
    taken.push(p);
    say("");
    play([[440 + taken.length * 40, 0.18]]);
    if (taken.length === spec.night) {
      if (lighting) { draw(p); return done(); }
      lighting = true;
      taken = [];
      say("All placed. Now light them.", true);
    }
    draw(p);
  };
  host.append(step, shamash, row);
  const say = sayer(host);
  draw();
  return () => { lighting = true; taken = lightOrder(spec.night); draw(); done(); };
}

