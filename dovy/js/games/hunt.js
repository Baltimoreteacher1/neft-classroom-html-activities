// Search a scene for clues. Some spots are real evidence, some are just stuff.
import { button, el } from "../dom.js";
import { drawPanel } from "../scenes.js";
import { play } from "../sound.js";
import { sayer } from "./kit.js";

export function hunt(spec, host, done) {
  const found = new Set();
  const need = spec.spots.filter((s) => s.clue).length;
  const notes = el("ul", { class: "evidence", "aria-label": "Evidence collected" });
  const stage = el("div", { class: "search" }, el("div", { html: drawPanel(spec.scene, spec.alt) }));
  const look = (spot, node) => {
    node.classList.add("seen");
    say(spot.text, Boolean(spot.clue));
    if (!spot.clue || found.has(spot)) return;
    found.add(spot);
    play([[780, 0.08], [1040, 0.1]]);
    notes.append(el("li", {}, spot.clue));
    if (found.size === need) finish();
  };
  const verdict = el("div", { class: "accuse" });
  const finish = () => {
    if (!spec.suspects) return done();
    verdict.replaceChildren(el("h3", {}, spec.accuse), el("div", { class: "bank" }, spec.suspects.map(([label, right, reply]) =>
      button(label, () => { say(reply, right); if (right) done(); }, { class: "card" }))));
  };
  const spots = spec.spots.map((spot) => {
    const b = button("🔍", () => look(spot, b), { class: "spot", style: `left:${spot.x}%;top:${spot.y}%`, "aria-label": `Search ${spot.name}` });
    return b;
  });
  stage.append(...spots);
  host.append(el("p", { class: "tally" }, `Find ${need} pieces of evidence.`), stage);
  const say = sayer(host);
  host.append(notes, verdict);
  return () => {
    spec.spots.forEach((spot, i) => { if (spot.clue) look(spot, spots[i]); });
    const answer = spec.suspects?.find((x) => x[1]);
    if (answer) { say(answer[2], true); done(); }
  };
}
