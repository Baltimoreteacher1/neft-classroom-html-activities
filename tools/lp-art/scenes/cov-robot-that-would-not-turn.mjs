import {
  circle,
  contact,
  ellipse,
  g,
  HAIR,
  light,
  line,
  P,
  path,
  person,
  rect,
  rrect,
  SKIN,
  shade,
  stroke,
  tr,
  vgrad,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { floorSitter, lightShaft, room, wallClock } from "../lib/e.mjs";

// Two days before the robotics contest, in the school lab. A small wheeled robot, Bolt, sits stopped on a practice
// mat marked with a white tape course. One teammate kneels beside it and peers at a wheel, a second holds a
// screwdriver, and a third stands back and watches. A workbench along the wall holds a
// toolbox, spare wheels and a closed laptop; pennants hang above. No arrows or text that say which way the robot fails,
// and nobody is shown at the laptop (a question asks the narrator's job).

const FLOOR = 228;

/** Bolt: a boxy wheeled robot facing right; ground at y. */
const bolt = (x, y, s = 1) => {
  const body = P.gold;
  let b = contact(0, 0, 46, 7, 0.26);
  // wheels
  b +=
    circle(-24, -12, 13, "#2b2f36") +
    circle(-24, -12, 6, "#8a96a3") +
    circle(26, -12, 13, "#2b2f36") +
    circle(26, -12, 6, "#8a96a3");
  // chassis
  b +=
    rrect(-40, -40, 80, 26, 6, body) +
    rect(16, -40, 24, 26, shade(body, 0.18), 'opacity=".7"') +
    rect(-40, -40, 80, 5, light(body, 0.3), 'opacity=".8"');
  b +=
    rrect(-34, -30, 22, 10, 2, "#3e4a5c") +
    circle(-29, -25, 2, P.tealLight) +
    circle(-22, -25, 2, P.coral);
  // head with sensor eyes
  b += rect(-4, -52, 8, 14, "#5d6772");
  b += rrect(-20, -76, 50, 28, 8, "#e9eef2") + rect(14, -76, 16, 28, "#c8d0d7", 'opacity=".7"');
  b +=
    circle(2, -62, 7, "#1b2430") +
    circle(20, -62, 7, "#1b2430") +
    circle(4, -64, 2.4, "#9fe3f0") +
    circle(22, -64, 2.4, "#9fe3f0");
  // antenna
  b +=
    stroke("M-6 -76 Q-10 -92 -4 -100", "#5d6772", 2.4, 'fill="none"') +
    circle(-4, -101, 4, P.coral);
  return tr(x, y, b, s);
};

/** Pegboard with tools hanging on it. */
const pegboard = (x, y, w, h) => {
  let b = rrect(x, y, w, h, 3, "#d9b98f") + rect(x, y + h - 4, w, 4, shade("#d9b98f", 0.2));
  let d = "";
  for (let i = 10; i < w; i += 14) for (let j = 10; j < h; j += 14) d += `M${x + i} ${y + j}h0.1`;
  b += stroke(d, "#a9875f", 2.4, 'stroke-linecap="round"');
  // wrench, screwdriver, pliers, tape roll
  b +=
    stroke(`M${x + 24} ${y + 18} V${y + 62}`, "#8a96a3", 5) +
    circle(x + 24, y + 16, 7, "none", `stroke="#8a96a3" stroke-width="4"`);
  b += rrect(x + 48, y + 16, 8, 24, 3, P.coral) + rect(x + 51, y + 40, 2, 22, "#8a96a3");
  b += stroke(
    `M${x + 78} ${y + 16} L${x + 72} ${y + 60} M${x + 82} ${y + 16} L${x + 88} ${y + 60}`,
    P.blue,
    4,
  );
  b += circle(x + 116, y + 34, 13, "#e9eef2") + circle(x + 116, y + 34, 6, "#d9b98f");
  b += stroke(`M${x + 146} ${y + 16} V${y + 58}`, P.teal, 6, 'stroke-linecap="round"');
  return g(b);
};

/** A string of triangular pennants (no letters). */
const pennants = (x0, x1, y) => {
  let b = stroke(
    `M${x0} ${y} Q${(x0 + x1) / 2} ${y + 16} ${x1} ${y}`,
    "#5d6772",
    1.4,
    'fill="none"',
  );
  const cols = [P.teal, P.gold, P.coral, P.blue];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const px = x0 + (x1 - x0) * t;
    const py = y + 16 * 4 * t * (1 - t) * 0.5 * 2 * 0.5 + 1;
    b += path(`M${px - 9} ${py} H${px + 9} L${px} ${py + 18}Z`, cols[i % 4]);
  }
  return g(b);
};

/** Workbench along the back wall with toolbox, wheels and a closed laptop; legs on y. */
const workbench = (x, y, w) => {
  let b = contact(x + w / 2, y, w * 0.5, 5, 0.2);
  b +=
    rect(x + 6, y - 64, 8, 64, "#5d6772") +
    rect(x + w - 14, y - 64, 8, 64, "#5d6772") +
    rect(x + 10, y - 22, w - 20, 5, "#7d8792");
  b += rrect(x, y - 72, w, 10, 2, P.woodLight) + rect(x, y - 63, w, 3, shade(P.woodLight, 0.3));
  // toolbox
  b +=
    rrect(x + 16, y - 100, 52, 28, 3, P.red) +
    rect(x + 16, y - 88, 52, 3, shade(P.red, 0.3)) +
    stroke(`M${x + 32} ${y - 100} V${y - 108} H${x + 52} V${y - 100}`, "#3e4a5c", 3, 'fill="none"');
  // spare wheels
  b +=
    circle(x + 92, y - 82, 10, "#2b2f36") +
    circle(x + 92, y - 82, 4, "#8a96a3") +
    circle(x + 112, y - 80, 8, "#2b2f36") +
    circle(x + 112, y - 80, 3, "#8a96a3");
  // closed laptop
  b += rrect(x + w - 96, y - 78, 70, 6, 2, "#8a96a3") + rect(x + w - 94, y - 78, 66, 2, "#c9d1d8");
  // a box of parts
  b +=
    rect(x + w - 150, y - 96, 40, 24, "#c8a06a") +
    rect(x + w - 150, y - 96, 40, 4, light("#c8a06a", 0.2));
  return g(b);
};

/** Practice mat with a white tape course (a long loop seen at an angle). */
const mat = () => {
  let b = path(
    "M60 262 H600 L640 400 H0 L0 330Z",
    vgrad([
      [0, "#4f6474"],
      [1, "#3e5263"],
    ]),
  );
  b += path("M60 262 H600 L604 272 H58Z", "#5f7686", 'opacity=".7"');
  // tape: an outer rounded loop and inner loop make a lane
  b += stroke(
    "M120 286 H520 Q560 286 572 312 L590 360 Q598 384 560 384 H70 Q30 384 44 356 L70 310 Q82 286 120 286Z",
    "#f4f1e8",
    4,
    'fill="none" opacity=".92"',
  );
  b += stroke(
    "M156 316 H486 Q512 316 518 332 L526 350 Q530 360 510 360 H120 Q100 360 106 348 L116 330 Q124 316 156 316Z",
    "#f4f1e8",
    4,
    'fill="none" opacity=".92"',
  );
  return b;
};

export default {
  file: "cov-robot-that-would-not-turn.svg",
  w: 640,
  h: 400,
  title:
    "In a school lab, a small yellow robot on wheels sits stopped on a practice mat with a white tape course. One student kneels to look at a wheel, one holds a screwdriver, and one stands back and watches. A workbench behind them holds a toolbox, spare wheels and a closed laptop.",
  draw: () =>
    room(640, 400, FLOOR, { wall: "#e4e8e3", floor: "tile" }) +
    wallWindow(36, 40, 90, 104, { view: "day" }) +
    lightShaft(
      [
        [36, 150],
        [126, 150],
        [250, FLOOR],
        [70, FLOOR],
      ],
      0.15,
    ) +
    pennants(160, 620, 26) +
    pegboard(164, 62, 168, 82) +
    wallClock(380, 84, 17, { hr: 3, min: 40 }) +
    g(
      rect(448, 128, 170, 6, P.woodDark) +
        [0, 1, 2, 3, 4]
          .map(
            (i) =>
              rrect(454 + i * 33, 102, 28, 26, 3, [P.teal, P.gold, P.coral, P.blue, P.green][i]) +
              rect(454 + i * 33, 114, 28, 3, "#ffffff", 'opacity=".35"'),
          )
          .join("") +
        rect(448, 82, 170, 5, P.woodDark) +
        circle(470, 72, 9, "#2b2f36") +
        circle(470, 72, 3.5, "#8a96a3") +
        rrect(492, 66, 40, 16, 3, "#c8d0d7") +
        circle(500, 74, 2.4, P.coral) +
        circle(510, 74, 2.4, P.tealLight) +
        rrect(548, 60, 56, 22, 3, "#3e4a5c") +
        stroke("M556 70h40M556 76h30", "#8fd0e6", 2),
    ) +
    workbench(410, FLOOR + 6, 210) +
    mat() +
    // the thinking teammate, standing back on the left
    person(96, 300, 176, {
      pose: "stand",
      age: "adult",
      facing: 1,
      skin: SKIN[2],
      hair: HAIR[1],
      hairStyle: "short",
      top: P.teal,
      bottom: "#2f4858",
      mouth: "flat",
    }) +
    // Bolt, stopped on the lane
    bolt(324, 346, 1.15) +
    // Jun kneeling beside Bolt, peering at a wheel
    floorSitter(
      232,
      372,
      160,
      {
        age: "adult",
        facing: 1,
        skin: SKIN[0],
        hair: HAIR[0],
        hairStyle: "bun",
        top: P.coral,
        bottom: "#3e4a5c",
        mouth: "o",
        glasses: true,
      },
      "hold",
    ) +
    // Marcus with a screwdriver
    person(458, 372, 186, {
      pose: "hold",
      age: "adult",
      facing: -1,
      skin: SKIN[5],
      hair: HAIR[0],
      hairStyle: "cap",
      top: P.blue,
      bottom: "#2f4858",
      mouth: "smile",
      item: g(rrect(-3, -4, 6, 14, 2, P.gold) + rect(-1, -18, 2, 15, "#8a96a3")),
    }),
};
