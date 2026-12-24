// Challenge controllers. Each takes (spec, host, done) and draws into host.
// No timers, no scores, unlimited tries. done() is called once the puzzle is solved.
import { button, el } from "./dom.js";
import { countSolved, lightOrder, mix, orderErrors, patternSolved, pickSolved, placeOrder } from "./logic.js";
import { play } from "./sound.js";
import { route } from "./route.js";
import { build } from "./build.js";

const sayer = (host) => {
  const box = el("p", { class: "feedback", role: "status" });
  host.append(box);
  return (text, good = false) => {
    box.textContent = text;
    box.classList.toggle("good", good);
  };
};

const actions = (...kids) => el("div", { class: "actions" }, ...kids);

function order(spec, host, done) {
  let chosen = [];
  const slots = el("ol", { class: "slots" });
  const bank = el("div", { class: "bank" });
  const cards = mix(spec.steps, spec.seed || spec.steps.length);
  const draw = (wrong = []) => {
    slots.replaceChildren(...spec.steps.map((_, i) =>
      el("li", { class: wrong.includes(i) ? "slot check-me" : "slot" },
        chosen[i]
          ? button(chosen[i], () => { chosen.splice(i, 1); draw(); bank.querySelector("button")?.focus(); }, { "aria-label": `Step ${i + 1}: ${chosen[i]}. Tap to take it back.` })
          : el("span", {}, "?"))));
    bank.replaceChildren(...cards.filter((c) => !chosen.includes(c)).map((c) =>
      button(c, () => { chosen.push(c); draw(); (bank.querySelector("button") || host.querySelector(".actions button"))?.focus(); }, { class: "card" })));
  };
  host.append(slots, bank);
  const say = sayer(host);
  host.append(actions(
    button("Check my order", () => {
      if (chosen.length < spec.steps.length) return say("Put every card in a box first.");
      const wrong = orderErrors(spec, chosen);
      draw(wrong);
      if (!wrong.length) return done();
      say(`${spec.steps.length - wrong.length} are in the right spot. Tap a striped card to move it.`);
    }, { class: "primary" }),
    button("Start over", () => { chosen = []; draw(); say(""); })));
  draw();
  return () => { chosen = [...spec.steps]; draw(); done(); };
}

function pick(spec, host, done) {
  const chosen = new Set();
  const grid = el("div", { class: "bank picks" }, spec.items.map((item, i) => {
    const b = button(item.label, () => {
      chosen.has(i) ? chosen.delete(i) : chosen.add(i);
      b.setAttribute("aria-pressed", chosen.has(i));
      say("");
    }, { class: "card", "aria-pressed": "false" });
    return b;
  }));
  host.append(grid);
  const say = sayer(host);
  host.append(actions(button("Check my choices", () => {
    if (pickSolved(spec, [...chosen])) return done();
    const extra = [...chosen].find((i) => !spec.items[i].ok);
    if (extra != null) return say(`Look again at “${spec.items[extra].label}”. ${spec.items[extra].why}`);
    say("Everything you picked works. There is at least one more to find.");
  }, { class: "primary" })));
  return () => {
    spec.items.forEach((item, i) => {
      item.ok ? chosen.add(i) : chosen.delete(i);
      grid.children[i].setAttribute("aria-pressed", String(Boolean(item.ok)));
    });
    done();
  };
}

function count(spec, host, done) {
  const values = spec.items.map(() => 0);
  const outs = [];
  const rows = spec.items.map((item, i) => {
    const out = el("output", { "aria-live": "polite" }, "0");
    outs.push(out);
    const change = (d) => () => {
      values[i] = Math.max(0, Math.min(99, values[i] + d));
      out.textContent = values[i];
    };
    return el("div", { class: "counter" },
      el("span", { class: "counter-name" }, item.label),
      button("−", change(-1), { "aria-label": `One less: ${item.label}` }),
      out,
      button("+", change(1), { "aria-label": `One more: ${item.label}` }),
      item.big ? button("+10", change(10), { "aria-label": `Ten more: ${item.label}` }) : null);
  });
  host.append(...rows);
  const say = sayer(host);
  host.append(actions(button("Check my numbers", () => {
    if (countSolved(spec, values)) return done();
    const i = spec.items.findIndex((it, j) => values[j] !== it.answer);
    say(`Try “${spec.items[i].label}” again. Your number is too ${values[i] > spec.items[i].answer ? "big" : "small"}.`);
  }, { class: "primary" })));
  return () => {
    spec.items.forEach((item, i) => { values[i] = item.answer; outs[i].textContent = item.answer; });
    done();
  };
}

const TONES = { Tekiah: [[370, 1.1]], Shevarim: [[392, 0.35], [392, 0.35], [392, 0.35]], Teruah: Array(9).fill([415, 0.07]), "Tekiah Gedolah": [[370, 2.4]] };
const SHAPES = { Tekiah: "▬▬▬▬", Shevarim: "▬ ▬ ▬", Teruah: "•••••••••", "Tekiah Gedolah": "▬▬▬▬▬▬▬▬" };

function pattern(spec, host, done) {
  let chosen = [];
  const chip = (name) => el("span", { class: "signal" }, el("b", {}, name), el("span", { "aria-hidden": "true" }, SHAPES[name]));
  const target = el("div", { class: "signals", "aria-label": "The signal to copy" }, spec.pattern.map(chip));
  const mine = el("div", { class: "signals mine", "aria-label": "Your signal" });
  const draw = () => mine.replaceChildren(...(chosen.length ? chosen.map(chip) : [el("span", {}, "Your signal shows up here.")]));
  host.append(el("h3", {}, "Copy this signal"), target,
    actions(button("Hear it (turn sound on first)", () => play(spec.pattern.flatMap((n) => TONES[n])))),
    el("h3", {}, "Your signal"), mine,
    el("div", { class: "bank" }, spec.choices.map((n) => button(n, () => {
      if (chosen.length >= spec.pattern.length) return;
      chosen.push(n);
      play(TONES[n]);
      draw();
    }, { class: "card" }))));
  const say = sayer(host);
  host.append(actions(
    button("Send signal", () => {
      if (patternSolved(spec, chosen)) return done();
      const i = spec.pattern.findIndex((p, j) => chosen[j] !== p);
      say(`Sound number ${i + 1} is different. Compare the two rows.`);
    }, { class: "primary" }),
    button("Erase last", () => { chosen.pop(); draw(); say(""); })));
  draw();
  return () => { chosen = [...spec.pattern]; draw(); done(); };
}

const SYMBOLS = ["★", "▲", "●", "■", "◆", "♥", "☀", "☾", "✚", "♣"];

function code(spec, host, done) {
  const letters = [...new Set(spec.word)];
  const symbolFor = Object.fromEntries(letters.map((l, i) => [l, SYMBOLS[i]]));
  let typed = "";
  const key = el("div", { class: "cipher-key" }, mix([...letters], letters.length).map((l) =>
    el("span", {}, el("b", { "aria-hidden": "true" }, symbolFor[l]), ` = ${l}`)));
  const secret = el("p", { class: "secret", "aria-label": "Secret message in symbols" }, [...spec.word].map((l) => symbolFor[l]).join(" "));
  const answer = el("p", { class: "answer", role: "status" });
  const draw = () => { answer.textContent = [...spec.word].map((_, i) => typed[i] || "_").join(" "); };
  host.append(key, secret, answer, el("div", { class: "bank" }, mix([...letters], 7).map((l) =>
    button(l, () => { if (typed.length < spec.word.length) typed += l; draw(); }, { class: "card letter" }))));
  const say = sayer(host);
  host.append(actions(
    button("Unlock", () => {
      if (typed === spec.word) return done();
      say("Not yet. Match one symbol at a time, from left to right.");
    }, { class: "primary" }),
    button("Erase last", () => { typed = typed.slice(0, -1); draw(); say(""); })));
  draw();
  return () => { typed = spec.word; draw(); done(); };
}

function menorah(spec, host, done) {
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

export const CHALLENGES = { order, pick, count, pattern, code, menorah, route, build };
