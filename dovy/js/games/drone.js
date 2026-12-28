// Program the drone: queue command blocks, then launch. Few slots means using repeat counts.
import { button, el } from "../dom.js";
import { droneStart, readMap, runDrone, solveDrone } from "../logic.js";
import { icon } from "../scenes.js";
import { play } from "../sound.js";
import { actions, animate, primary, sayer } from "./kit.js";

const ARROW = { U: "↑", D: "↓", L: "←", R: "→" };
const WORD = { U: "up", D: "down", L: "left", R: "right" };
const label = (c) => (c[0] === "J" ? `⤴${ARROW[c[1]]}` : `${ARROW[c[0]]}${c.slice(1)}`);
const spoken = (c) => (c[0] === "J" ? `hop ${WORD[c[1]]}` : `${WORD[c[0]]} ${c.slice(1)}`);

export function drone(spec, host, done) {
  const m = readMap(spec.map);
  const par = solveDrone(spec).length;
  let program = [];
  let times = 1;
  let stop = () => {};
  const board = el("div", { class: "board", role: "img", style: `--cols:${m.cols}` });
  const queue = el("ol", { class: "queue", "aria-label": "Your program" });
  const tally = el("p", { class: "tally" });

  const draw = (at = droneStart(m)) => {
    const cells = [];
    for (let y = 0; y < m.rows; y++)
      for (let x = 0; x < m.cols; x++) {
        const id = `${x},${y}`;
        const item = m.items.indexOf(id);
        const open = at.keys.length === m.keys.length;
        let inside = "", cls = "";
        if (at.x === x && at.y === y) { inside = el("i", { html: icon("chip") }); cls = "me"; }
        else if (m.walls.has(id)) cls = "wall";
        else if (m.doors.has(id)) { cls = open ? "door open" : "door"; inside = open ? "▫" : "🔒"; }
        else if (m.keys.includes(id) && !at.keys.includes(id)) inside = "🔑";
        else if (item >= 0 && item >= at.next) { inside = String(item + 1); cls = "item"; }
        else if (m.goal[0] === x && m.goal[1] === y) { inside = "◎"; cls = "goal"; }
        cells.push(el("span", { class: cls }, inside));
      }
    board.replaceChildren(...cells);
    const where = (id) => `column ${Number(id.split(",")[0]) + 1} row ${Number(id.split(",")[1]) + 1}`;
    board.setAttribute("aria-label",
      `Grid ${m.cols} wide, ${m.rows} tall. Drone at ${where(`${at.x},${at.y}`)}. Target ${where(String(m.goal))}.` +
      (m.walls.size ? ` Walls: ${[...m.walls].map(where).join("; ")}.` : "") +
      (m.keys.length ? ` Keys: ${m.keys.map(where).join("; ")}. Doors: ${[...m.doors].map(where).join("; ")}.` : "") +
      (m.items.length ? ` Collect in order: ${m.items.map((id, i) => `${i + 1} at ${where(id)}`).join("; ")}.` : ""));
  };
  const list = () => {
    queue.replaceChildren(...Array.from({ length: spec.slots }, (_, i) =>
      el("li", { class: program[i] ? "block" : "" }, program[i]
        ? button(label(program[i]), () => { program.splice(i, 1); reset(); (queue.querySelectorAll("button")[Math.min(i, program.length - 1)] || pad.querySelector("button")).focus(); }, { "aria-label": `Block ${i + 1}: ${spoken(program[i])}. Tap to remove.` })
        : "")));
    tally.textContent = `${program.length} of ${spec.slots} blocks used. Best known: ${par}.`;
  };
  const reset = () => { stop(); list(); draw(); say(""); };
  const add = (cmd) => {
    if (program.length >= spec.slots) return say("Every slot is full. Use a repeat count to do more with one block, or remove a block.");
    program.push(cmd);
    reset();
  };
  const counts = [1, 2, 3, 4, 5].map((n) => button(`×${n}`, () => {
    times = n;
    counts.forEach((b, i) => b.setAttribute("aria-pressed", String(i + 1 === n)));
  }, { "aria-pressed": String(n === 1), "aria-label": `Repeat ${n}` }));
  const pad = el("div", { class: "arrows" }, "UDLR".split("").map((d) =>
    button(ARROW[d], () => add(d + times), { "aria-label": `Add move ${WORD[d]}`, class: `dir-${d}` })));
  const hops = spec.jump ? el("div", { class: "bank hops" }, "UDLR".split("").map((d) =>
    button(`⤴${ARROW[d]}`, () => add(`J${d}`), { "aria-label": `Add hop ${WORD[d]}` }))) : null;

  const launch = () => {
    stop();
    const result = runDrone(spec, program);
    stop = animate(board, result.path, (p) => { draw(p); play([[520, 0.04]]); }, () => {
      if (result.solved) return done();
      if (result.bumped === "door") return say(`Block ${result.bumpedAt + 1}: the door is locked. Get every key first.`);
      if (result.bumped) return say(`Block ${result.bumpedAt + 1} crashes. The drone stays where it stopped. Change that block.`);
      if (result.state.keys.length < m.keys.length) return say("Program ended with a key still out there.");
      if (result.state.next < m.items.length) return say(`Program ended. Next to collect: number ${result.state.next + 1}.`);
      say("Program ended short of the target ◎.");
    });
  };
  host.append(el("div", { class: "console" }, board, el("div", {},
    el("p", { class: "tally" }, "Repeat count"), el("div", { class: "bank counts" }, counts), pad, hops)), tally, queue);
  const say = sayer(host);
  host.append(actions(primary("▶ Launch", launch), button("Clear program", () => { program = []; reset(); })));
  reset();
  return () => { program = solveDrone(spec); reset(); draw({ x: m.goal[0], y: m.goal[1], keys: m.keys, next: m.items.length }); done(); };
}
