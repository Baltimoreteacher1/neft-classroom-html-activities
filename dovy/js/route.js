// Program a path: queue arrows, then run them. A first taste of coding.
import { button, el } from "./dom.js";
import { runRoute } from "./logic.js";
import { icon, PROPS } from "./scenes.js";

const art = (name) => (name === "dovy" || PROPS[name] ? el("i", { html: icon(name) }) : name);

const ARROWS = { U: ["↑", "Up"], D: ["↓", "Down"], L: ["←", "Left"], R: ["→", "Right"] };
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function route(spec, host, done) {
  let program = "";
  let walking = 0;
  const board = el("div", { class: "board", role: "img", style: `--cols:${spec.cols}` });
  const queue = el("p", { class: "queue", role: "status" });
  const cellName = (x, y, at, got) => {
    if (at[0] === x && at[1] === y) return spec.hero;
    if ((spec.walls || []).some((w) => w[0] === x && w[1] === y)) return spec.wall;
    if ((spec.items || []).some((i) => i[0] === x && i[1] === y && !got.has(String(i)))) return spec.item;
    if (spec.goal[0] === x && spec.goal[1] === y) return spec.flag;
    return "";
  };
  const draw = (at = spec.start, got = new Set()) => {
    const cells = [];
    for (let y = 0; y < spec.rows; y++)
      for (let x = 0; x < spec.cols; x++) cells.push(el("span", {}, art(cellName(x, y, at, got))));
    board.replaceChildren(...cells);
    board.setAttribute("aria-label",
      `Grid ${spec.cols} wide and ${spec.rows} tall. You are in column ${at[0] + 1}, row ${at[1] + 1}. Goal is column ${spec.goal[0] + 1}, row ${spec.goal[1] + 1}.` +
      (spec.walls?.length ? ` Blocked: ${spec.walls.map((w) => `column ${w[0] + 1} row ${w[1] + 1}`).join(", ")}.` : "") +
      (spec.items?.length ? ` Collect: ${spec.items.map((w) => `column ${w[0] + 1} row ${w[1] + 1}`).join(", ")}.` : ""));
    queue.textContent = program ? [...program].map((c) => ARROWS[c][0]).join(" ") : "Your steps show up here.";
  };
  const stop = () => { clearInterval(walking); walking = 0; };
  const finish = (result) => {
    if (result.solved) return done();
    if (result.bumpedAt != null) return say(`Step ${result.bumpedAt + 1} bumps into something. Change that step.`);
    if (result.atGoal) return say(`You reached the goal. Collect every ${spec.itemName || "item"} on the way.`);
    say("The path stops before the goal. Add more steps.");
  };
  const run = () => {
    if (walking || !program) return;
    const result = runRoute(spec, program);
    const got = new Set();
    let i = 0;
    const show = () => {
      got.add(String(result.path[i]));
      draw(result.path[i], got);
    };
    if (calm()) {
      result.path.forEach((p) => got.add(String(p)));
      draw(result.path.at(-1), got);
      return finish(result);
    }
    walking = setInterval(() => {
      if (!board.isConnected) return stop();
      show();
      if (++i >= result.path.length) { stop(); finish(result); }
    }, 420);
  };
  host.append(board, queue,
    el("div", { class: "arrows" }, Object.entries(ARROWS).map(([k, [sym, name]]) =>
      button(sym, () => { stop(); if (program.length < 30) program += k; draw(); say(""); }, { "aria-label": name, class: `dir-${k}` }))));
  const say = sayer(host);
  host.append(el("div", { class: "actions" },
    button("Run my steps", run, { class: "primary" }),
    button("Erase last", () => { stop(); program = program.slice(0, -1); draw(); say(""); }),
    button("Clear", () => { stop(); program = ""; draw(); say(""); })));
  draw();
  return () => { stop(); program = spec.solution; draw(spec.goal, new Set((spec.items || []).map(String))); done(); };
}

function sayer(host) {
  const box = el("p", { class: "feedback", role: "status" });
  host.append(box);
  return (text) => { box.textContent = text; };
}
