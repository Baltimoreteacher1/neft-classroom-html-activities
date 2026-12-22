import {
  circle,
  ellipse,
  g,
  HAIR,
  light,
  P,
  path,
  person,
  rect,
  rrect,
  SKIN,
  shade,
  stroke,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { joints } from "../lib/d.mjs";
import { room, shelf, wallClock, whiteboard } from "../lib/e.mjs";

// Science class with simple circuit parts. On the table: a battery, a small bulb in a holder and two wires, laid out
// but not yet joined (one wire end lies loose), so the bulb is dark and no one is holding a wire. Ali and Zara lean
// over the parts and Mrs. Ford listens. A light switch on the classroom wall. Nothing shows what lit up or who moved
// the wire.

const TOP = 352;

const battery = (x, y) =>
  ellipse(x, y + 2, 52, 6, "#1c2f4a", 'opacity=".18"') +
  rrect(x - 48, y - 30, 82, 30, 10, "#2f3a48") +
  rrect(x - 48, y - 30, 82, 12, 8, light("#2f3a48", 0.18)) +
  rrect(x + 2, y - 30, 32, 30, 8, P.gold) +
  rect(x + 2, y - 30, 14, 30, P.gold) +
  rect(x + 2, y - 30, 32, 8, light(P.gold, 0.3), 'rx="4"') +
  rrect(x + 34, y - 21, 8, 12, 3, "#b9c0c6") +
  rrect(x - 52, y - 24, 6, 18, 2, "#8f99a3");

/** Bulb in a little holder; dark (not lit). */
const bulb = (x, y) =>
  ellipse(x, y + 2, 34, 5, "#1c2f4a", 'opacity=".18"') +
  rrect(x - 30, y - 12, 60, 12, 4, P.woodLight) +
  rect(x - 30, y - 12, 60, 4, light(P.woodLight, 0.3)) +
  circle(x - 20, y - 6, 3, "#b9c0c6") +
  circle(x + 20, y - 6, 3, "#b9c0c6") +
  rect(x - 9, y - 30, 18, 18, "#9aa3ad") +
  stroke(`M${x - 9} ${y - 25}h18M${x - 9} ${y - 20}h18M${x - 9} ${y - 15}h18`, "#7d8792", 1.4) +
  path(
    `M${x - 9} ${y - 30} C${x - 24} ${y - 44} ${x - 18} ${y - 70} ${x} ${y - 70} C${x + 18} ${y - 70} ${x + 24} ${y - 44} ${x + 9} ${y - 30}Z`,
    "#e8f0f2",
    'opacity=".92"',
  ) +
  stroke(`M${x - 4} ${y - 30} L${x - 4} ${y - 46} q4 -8 8 0 L${x + 4} ${y - 30}`, "#7d8792", 1.4) +
  path(
    `M${x - 10} ${y - 60} q-4 10 0 22`,
    "none",
    `stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".8"`,
  );

const wireEnd = (x, y, c) => rrect(x - 5, y - 3, 10, 6, 2, "#c9a24a") + circle(x, y, 3.2, c);

const ali = {
  pose: "point",
  skin: SKIN[3],
  hair: HAIR[0],
  hairStyle: "short",
  top: P.blue,
  bottom: P.navy,
  facing: 1,
  mouth: "open",
};
const zara = {
  pose: "think",
  skin: SKIN[1],
  hair: HAIR[1],
  hairStyle: "long",
  top: P.coral,
  bottom: "#3e4a5c",
  facing: -1,
  mouth: "smile",
};
const ford = {
  pose: "stand",
  age: "adult",
  skin: SKIN[4],
  hair: HAIR[5],
  hairStyle: "curly",
  glasses: true,
  top: P.teal,
  bottom: P.navy,
  facing: 1,
  scarf: P.gold,
};

const draw = () => {
  let s = room(640, 400, 290, { wall: "#ece2cd" });
  // ceiling lights
  for (const x of [150, 470])
    s +=
      rrect(x - 70, 0, 140, 10, 3, "#f7f3e6") + ellipse(x, 10, 90, 22, "#fff6dc", 'opacity=".4"');
  s += whiteboard(196, 40, 250, 118);
  // light switch by the door frame
  s += rect(574, 64, 60, 226, "#d8c9aa") + rect(580, 70, 60, 220, P.teal);
  s +=
    rrect(538, 140, 22, 34, 4, "#fbf8f1") +
    rrect(545, 146, 8, 22, 3, "#d7dde2") +
    rrect(545, 146, 8, 10, 3, "#b9c0c6");
  s += shelf(30, 290, 120, 170, { seed: 4 });
  s += wallClock(500, 60, 16, { hr: 1, min: 40 });
  // Mrs. Ford listening behind the students
  s += person(320, 384, 222, ford);
  // the students lean over the table
  const aJ = joints(150, 396, 214, ali);
  s += person(150, 396, 214, ali);
  s += person(494, 396, 210, zara);
  void aJ;
  // table
  s += path(
    `M30 ${TOP - 36} H610 L640 ${TOP} H0Z`,
    vgrad([
      [0, "#ecd9b8"],
      [1, "#ddc39c"],
    ]),
  );
  s +=
    rect(0, TOP, 640, 14, shade("#ddc39c", 0.2)) +
    rect(
      0,
      TOP + 14,
      640,
      100,
      vgrad([
        [0, "#c9b08a"],
        [1, "#b89c74"],
      ]),
    );
  s += rect(0, TOP + 14, 640, 4, shade("#ddc39c", 0.45), 'opacity=".5"');
  // the circuit parts (not joined)
  const by = TOP - 10;
  s += battery(236, by);
  s += bulb(402, by - 4);
  // wire 1: battery + end to bulb holder (connected)
  s += stroke(`M282 ${by - 15} C310 ${by - 6} 340 ${by + 2} 382 ${by - 10}`, P.red, 4.4);
  s += wireEnd(382, by - 10, P.red);
  // wire 2: from the bulb holder, its far end lying loose near the battery
  s += stroke(
    `M422 ${by - 10} C456 ${by + 6} 420 ${by + 12} 300 ${by + 6} C240 ${by + 2} 190 ${by + 4} 168 ${by - 4}`,
    P.blue,
    4.4,
  );
  s += wireEnd(168, by - 4, P.blue);
  // worksheet and pencil on the table
  s += `<g transform="translate(560 ${TOP - 16}) rotate(6)">${rect(-30, -14, 60, 26, "#ffffff")}${stroke("M-24 -6h48M-24 0h48M-24 6h30", "#9aa7b4", 1.2)}</g>`;
  s += `<g transform="translate(86 ${TOP - 12}) rotate(-10)">${rect(-24, -3, 48, 6, P.yellow)}${rect(-28, -3, 4, 6, P.coral)}</g>`;
  return g(s);
};

export default {
  file: "cov-circuit-lights-out.svg",
  w: 640,
  h: 400,
  title:
    "Two students lean over a table in science class. On the table are a battery, a small bulb in a holder and two wires, not yet joined. Their teacher stands behind them and listens. A light switch is on the classroom wall.",
  draw,
};
