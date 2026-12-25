// Span a gap with a limited set of beams, then roll the cart across to test it.
import { button, el } from "../dom.js";
import { checkBeams, solveBeams } from "../logic.js";
import { play } from "../sound.js";
import { actions, animate, primary, sayer } from "./kit.js";

export function beams(spec, host, done) {
  let used = []; // indexes into spec.beams
  const deck = el("div", { class: "deck", role: "img" });
  const stock = el("div", { class: "bank stock" });
  const pct = (n) => `${(n / spec.span) * 100}%`;
  const lengths = () => used.map((i) => spec.beams[i]);
  const draw = (cart = 0, fail = null) => {
    let x = 0;
    const laid = lengths().map((len, i) => {
      const node = el("span", { class: `beam${fail === i ? " broke" : ""}`, style: `left:${pct(x)};width:${pct(len)}` }, String(len));
      x += len;
      return node;
    });
    const pillars = spec.pillars.map((p) => el("span", { class: "pillar", style: `left:${pct(p)}` }, el("b", {}, String(p))));
    deck.replaceChildren(...pillars, ...laid, el("span", { class: "cart", style: `left:${pct(cart)}` }, "🛻"));
    deck.setAttribute("aria-label", `Gap of ${spec.span}. Pillars at ${spec.pillars.join(", ") || "none"}. Beams laid: ${lengths().join(", ") || "none"}.`);
    stock.replaceChildren(...spec.beams.map((len, i) =>
      button(`Beam ${len}`, () => { used.push(i); draw(); say(""); (stock.querySelector("button:not([disabled])") || host.querySelector(".actions button")).focus(); }, { class: "card", disabled: used.includes(i) })));
  };
  const test = () => {
    const r = checkBeams(spec, lengths());
    const reach = Math.min(r.end, spec.span);
    const frames = Array.from({ length: Math.ceil(reach) + 1 }, (_, i) => Math.min(i, reach));
    animate(deck, frames, (c) => draw(c, c === reach && !r.ok ? r.at ?? null : null), () => {
      if (r.ok) return done();
      play([[160, 0.3]]);
      if (r.why === "joint") return say(`The joint at ${r.end} has no pillar under it. It sags. Move things around.`);
      if (r.why === "too long") return say(`That is ${r.end} long. The gap is only ${spec.span}.`);
      say(`The deck stops at ${r.end}. The gap is ${spec.span}.`);
    }, 110);
  };
  host.append(el("p", { class: "tally" }, `Gap: ${spec.span}. Every joint must sit on a pillar.`), deck, stock);
  const say = sayer(host);
  host.append(actions(primary("▶ Test drive", test),
    button("Remove last", () => { used.pop(); draw(); say(""); }),
    button("Clear", () => { used = []; draw(); say(""); })));
  draw();
  return () => {
    const rest = spec.beams.map((len, i) => ({ len, i }));
    used = solveBeams(spec).map((len) => rest.splice(rest.findIndex((b) => b.len === len), 1)[0].i);
    draw(spec.span);
    done();
  };
}
