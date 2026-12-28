// Break a lock by logic: each guess reports exact and near matches.
import { button, el } from "../dom.js";
import { judge } from "../logic.js";
import { play } from "../sound.js";
import { actions, primary, sayer } from "./kit.js";

export function lock(spec, host, done) {
  let guess = [];
  const slots = el("div", { class: "dials", role: "status" });
  const log = el("ol", { class: "log", "aria-label": "Your guesses" });
  const draw = () => slots.replaceChildren(...spec.code.map((_, i) => el("span", {}, guess[i] ?? "·")));
  const enter = () => {
    if (guess.length < spec.code.length) return say("Fill every dial first.");
    const r = judge(spec.code, guess);
    log.prepend(el("li", {}, el("b", {}, guess.join(" ")), ` — ${r.exact} locked, ${r.near} loose`));
    if (r.exact === spec.code.length) return done();
    play([[200, 0.15]]);
    say(`${r.exact} in the right place. ${r.near} right but in the wrong place.`);
    guess = [];
    draw();
  };
  host.append(el("p", { class: "tally" }, "“Locked” = right symbol, right dial. “Loose” = right symbol, wrong dial."), slots,
    el("div", { class: "bank" }, spec.symbols.map((s) => button(s, () => { if (guess.length < spec.code.length) guess.push(s); draw(); }, { class: "card letter" }))));
  const say = sayer(host);
  host.append(actions(primary("Try code", enter), button("Erase", () => { guess.pop(); draw(); })), log);
  draw();
  return () => { guess = [...spec.code]; draw(); done(); };
}
