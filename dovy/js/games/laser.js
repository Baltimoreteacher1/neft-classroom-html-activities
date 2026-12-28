// Turn mirrors to steer a beam onto every target.
import { button, el } from "../dom.js";
import { mirrors, solveLaser, traceLaser } from "../logic.js";
import { play } from "../sound.js";
import { sayer } from "./kit.js";

export function laser(spec, host, done) {
  const cols = spec.map[0].length;
  const cells = spec.map.join("").split("");
  const angles = mirrors(spec.map);
  const where = (i) => `row ${Math.floor(i / cols) + 1} column ${(i % cols) + 1}`;
  const grid = el("div", { class: "beamgrid", style: `--cols:${cols}` });
  let turn = 0;
  const nodes = cells.map((c, i) => {
    if (c !== "/" && c !== "\\") return el("span", { role: "img" });
    const n = turn++;
    return button("", () => {
      angles[n] = angles[n] === "/" ? "\\" : "/";
      play([[660, 0.05]]);
      draw();
      check();
    });
  });
  const name = { "#": "wall", T: "target", X: spec.avoid || "must stay dark", ">": "emitter", "<": "emitter", "^": "emitter", v: "emitter" };
  const mark = { "#": "", T: "◎", X: spec.avoidMark || "🐢", ">": "▶", "<": "◀", "^": "▲", v: "▼" };
  const draw = () => {
    const r = traceLaser(spec.map, angles);
    const lit = new Set(r.lit);
    let t = 0;
    cells.forEach((c, i) => {
      const mirror = c === "/" || c === "\\";
      const shown = mirror ? angles[t++] : c;
      const node = nodes[i];
      node.className = [mirror ? "mirror" : "", c === "#" ? "wall" : "", c === "T" ? "target" : "", c === "X" ? "avoid" : "", lit.has(i) ? "lit" : ""].join(" ").trim();
      node.textContent = mirror ? (shown === "/" ? "╱" : "╲") : mark[c] || "";
      node.setAttribute("aria-label", `${where(i)}: ${mirror ? `mirror leaning ${shown === "/" ? "right" : "left"}` : name[c] || "empty"}${lit.has(i) ? ", beam here" : ""}`);
    });
    return r;
  };
  host.append(grid);
  grid.append(...nodes);
  const say = sayer(host);
  const check = () => {
    const r = traceLaser(spec.map, angles);
    if (r.solved) return done();
    say(r.spoiled ? `The beam is touching the ${spec.avoid || "dark zone"}. Reroute it.` : `Targets lit: ${r.hit} of ${r.targets}. Tap a mirror to turn it.`);
  };
  draw();
  return () => { solveLaser(spec.map).forEach((a, i) => { angles[i] = a; }); draw(); done(); };
}
