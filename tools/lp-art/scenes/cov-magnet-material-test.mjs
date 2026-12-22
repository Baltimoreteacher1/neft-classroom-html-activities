import {
  circle,
  ellipse,
  g,
  HAIR,
  light,
  line,
  P,
  path,
  person,
  poly,
  rect,
  rrect,
  SKIN,
  shade,
  stroke,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { joints } from "../lib/d.mjs";
import { plantPot, room, wallClock } from "../lib/e.mjs";
import { lightPatch, shelfJars } from "../lib/f.mjs";

// The moment before the test. Six objects wait in a row on a tray (wood block, aluminum can, plastic button,
// steel spoon, copper coin, paper clip, in no particular order). Lucia holds up the bar magnet, Dev holds a
// clipboard with an empty results table, and Mr. Novak leans in. Nothing is touching the magnet yet, so the
// picture does not show which objects stick or which one was tested first.

const TOP = 322; // front edge of the table top

/* ---------------------------------------------------------------- the six objects (front edge at y) */

const woodBlock = (x, y) =>
  ellipse(x, y + 1, 30, 4, "#1c2f4a", 'opacity=".18"') +
  poly(
    [
      [x - 26, y - 30],
      [x + 18, y - 30],
      [x + 28, y - 38],
      [x - 16, y - 38],
    ],
    light(P.woodLight, 0.15),
  ) +
  rect(x - 26, y - 30, 44, 30, P.woodLight) +
  poly(
    [
      [x + 18, y - 30],
      [x + 28, y - 38],
      [x + 28, y - 8],
      [x + 18, y],
    ],
    shade(P.woodLight, 0.18),
  ) +
  stroke(
    `M${x - 22} ${y - 22} q14 4 34 -2M${x - 22} ${y - 12} q16 3 34 -1`,
    shade(P.woodLight, 0.25),
    1.4,
    'opacity=".7"',
  );

const alumCan = (x, y) => {
  const c = "#c9ced4";
  return (
    ellipse(x, y + 1, 20, 4, "#1c2f4a", 'opacity=".18"') +
    rect(
      x - 16,
      y - 58,
      32,
      56,
      vgrad(
        [
          [0, "#e9ecef"],
          [1, c],
        ],
        { x2: 1, y2: 0 },
      ),
    ) +
    rect(x + 4, y - 58, 12, 56, shade(c, 0.14), 'opacity=".7"') +
    ellipse(x, y - 2, 16, 4, shade(c, 0.12)) +
    ellipse(x, y - 58, 16, 4.5, "#dfe3e7") +
    ellipse(x, y - 58, 11, 3, shade(c, 0.2)) +
    rect(x - 16, y - 40, 32, 16, P.teal) +
    rect(x + 4, y - 40, 12, 16, shade(P.teal, 0.2), 'opacity=".7"') +
    rect(x - 11, y - 54, 4, 44, "#ffffff", 'opacity=".55"')
  );
};

const button = (x, y) =>
  ellipse(x, y + 1, 19, 4, "#1c2f4a", 'opacity=".18"') +
  ellipse(x, y - 4, 18, 6.5, shade(P.coral, 0.2)) +
  ellipse(x, y - 7, 18, 6.5, P.coral) +
  ellipse(x, y - 7, 12.5, 4.2, shade(P.coral, 0.1)) +
  circle(x - 3.5, y - 8.4, 1.6, shade(P.coral, 0.45)) +
  circle(x + 3.5, y - 8.4, 1.6, shade(P.coral, 0.45)) +
  circle(x - 3.5, y - 5.6, 1.6, shade(P.coral, 0.45)) +
  circle(x + 3.5, y - 5.6, 1.6, shade(P.coral, 0.45)) +
  ellipse(x - 8, y - 10, 5, 1.6, "#ffffff", 'opacity=".45"');

const spoon = (x, y) => {
  const c = "#bfc6cd";
  return (
    ellipse(x, y + 1, 34, 4, "#1c2f4a", 'opacity=".16"') +
    path(
      `M${x - 34} ${y - 5} Q${x - 34} ${y - 14} ${x - 20} ${y - 13} Q${x - 8} ${y - 12} ${x - 8} ${y - 6} Q${x - 10} ${y - 1} ${x - 22} ${y - 1} Q${x - 34} ${y} ${x - 34} ${y - 5}Z`,
      c,
    ) +
    ellipse(x - 21, y - 7.5, 8, 3.2, light(c, 0.35)) +
    path(
      `M${x - 9} ${y - 8} L${x + 30} ${y - 6} Q${x + 36} ${y - 5} ${x + 30} ${y - 3} L${x - 9} ${y - 5}Z`,
      shade(c, 0.05),
    ) +
    line(x - 6, y - 7.5, x + 28, y - 5.6, "#ffffff", 1.2, 'opacity=".6"')
  );
};

const coin = (x, y) => {
  const c = "#c27a45";
  return (
    ellipse(x, y + 1, 15, 3.5, "#1c2f4a", 'opacity=".18"') +
    ellipse(x, y - 2, 14, 5, shade(c, 0.25)) +
    ellipse(x, y - 4, 14, 5, c) +
    ellipse(x, y - 4, 10, 3.4, "none", `stroke="${light(c, 0.3)}" stroke-width="1.2"`) +
    ellipse(x - 4, y - 5.4, 4, 1.2, "#ffd9b0", 'opacity=".6"')
  );
};

const paperClip = (x, y) =>
  ellipse(x, y + 1, 18, 3, "#1c2f4a", 'opacity=".14"') +
  stroke(
    `M${x - 16} ${y - 4} L${x + 12} ${y - 4} Q${x + 18} ${y - 4} ${x + 18} ${y - 8} Q${x + 18} ${y - 12} ${x + 12} ${y - 12} L${x - 12} ${y - 12} Q${x - 16} ${y - 12} ${x - 16} ${y - 9} Q${x - 16} ${y - 6.5} ${x - 12} ${y - 6.5} L${x + 10} ${y - 6.5}`,
    "#8f99a3",
    2.4,
  );

/** Bar magnet held at the hand point (x, y), tilted. */
const barMagnet = (x, y) =>
  `<g transform="translate(${x} ${y}) rotate(-24)">${
    rrect(-6, -9, 74, 18, 3, "#1c2f4a", 'opacity=".18"') +
    rrect(-8, -12, 38, 20, 3, P.red) +
    rrect(28, -12, 38, 20, 3, "#d7dde2") +
    rect(-8, -12, 74, 5, "#ffffff", 'opacity=".35"') +
    rect(28, -2, 38, 10, shade("#d7dde2", 0.15), 'opacity=".7"') +
    rect(-8, -2, 38, 10, shade(P.red, 0.15), 'opacity=".7"')
  }</g>`;

/** Clipboard with an empty two-column table, held at (x, y). */
const clipboard = (x, y) =>
  `<g transform="translate(${x} ${y}) rotate(8)">${
    rrect(-24, -32, 48, 64, 4, P.woodDark) +
    rect(-20, -26, 40, 54, "#ffffff") +
    rrect(-10, -36, 20, 9, 3, "#8f99a3") +
    stroke("M-16 -16h32M-16 -6h32M-16 4h32M-16 14h32M-16 24h32M2 -22v48", "#a9b6c2", 1.3) +
    rect(-16, -22, 32, 5, P.teal, 'opacity=".5"')
  }</g>`;

const lucia = {
  pose: "reach",
  skin: SKIN[2],
  hair: HAIR[1],
  hairStyle: "long",
  top: P.gold,
  bottom: P.navy,
  facing: 1,
  mouth: "open",
};
const dev = {
  pose: "hold",
  skin: SKIN[4],
  hair: HAIR[0],
  hairStyle: "short",
  top: P.teal,
  bottom: "#3e4a5c",
  facing: -1,
  mouth: "o",
  glasses: true,
};
const novak = {
  pose: "think",
  age: "adult",
  skin: SKIN[0],
  hair: HAIR[3],
  hairStyle: "short",
  beard: true,
  top: "#f4f5f6",
  coat: "#f4f5f6",
  bottom: "#4e5d6c",
  facing: -1,
};

const draw = () => {
  let s = room(640, 400, 300, { wall: "#e9dfcb" });
  // window with light
  s +=
    rect(26, 34, 150, 150, "#fbf6ec") +
    rect(
      34,
      42,
      134,
      134,
      vgrad([
        [0, P.skyTop],
        [1, P.skyLow],
      ]),
    );
  s +=
    circle(70, 150, 26, P.leaf) + circle(110, 160, 22, P.leafDark) + circle(150, 154, 18, P.leaf);
  s += line(101, 42, 101, 176, "#fbf6ec", 5) + line(34, 109, 168, 109, "#fbf6ec", 5);
  s += rect(20, 182, 162, 8, shade("#fbf6ec", 0.1)) + plantPot(150, 182, 0.4);
  s += lightPatch(
    [
      [182, 46],
      [182, 190],
      [330, 290],
      [270, 290],
    ],
    0.14,
  );
  // poster of a magnet's pull (no words)
  s += rect(222, 40, 120, 86, "#1c2f4a", 'opacity=".1"') + rect(218, 36, 120, 86, "#fffdf6");
  s += rect(244, 72, 34, 14, P.red) + rect(278, 72, 34, 14, "#cfd6dc");
  for (const k of [1, 2, 3])
    s += stroke(
      `M244 75 q34 ${-10 - k * 8} 68 0M244 83 q34 ${10 + k * 8} 68 0`,
      P.blue,
      1.4,
      'opacity=".55"',
    );
  s += shelfJars(384, 92, 210, { seed: 5, colors: [P.teal, P.gold, P.coral, "#9fc9d6", P.green] });
  s += wallClock(594, 52, 17, { hr: 10, min: 25 });
  // Mr. Novak behind the table, watching
  s += person(330, 376, 212, novak);
  // students behind the table
  const lJ = joints(116, 382, 204, lucia);
  s += person(116, 382, 204, lucia);
  const dJ = joints(532, 382, 198, dev);
  s += person(532, 382, 198, dev);
  // table: top surface and a cabinet front
  s += path(
    `M40 ${TOP - 30} H600 L630 ${TOP} H10Z`,
    vgrad([
      [0, "#ead7b6"],
      [1, "#dcc29a"],
    ]),
  );
  s +=
    rect(10, TOP, 620, 12, shade("#dcc29a", 0.2)) +
    rect(10, TOP + 12, 620, 3, shade("#dcc29a", 0.45), 'opacity=".6"');
  s +=
    rect(24, TOP + 15, 592, 400 - TOP, "#c7d0d6") +
    rect(24, TOP + 15, 592, 8, shade("#c7d0d6", 0.22));
  for (const dx of [52, 238, 424])
    s +=
      rrect(dx, TOP + 36, 164, 70, 5, light("#c7d0d6", 0.18)) +
      rrect(dx + 62, TOP + 48, 40, 6, 3, shade("#c7d0d6", 0.35));
  // tray with the six objects
  s +=
    path(`M148 ${TOP - 26} H500 L512 ${TOP - 5} H136Z`, "#f8f4ec") +
    rect(136, TOP - 5, 376, 4, shade("#f6f2ea", 0.15));
  const y = TOP - 9;
  s +=
    woodBlock(184, y - 2) +
    alumCan(240, y) +
    button(296, y) +
    spoon(364, y) +
    coin(428, y) +
    paperClip(480, y);
  // the magnet, raised in Lucia's hand above the row
  s += barMagnet(lJ.hand[0] - 4, lJ.hand[1] + 4);
  // Dev's clipboard
  s += clipboard(dJ.hand[0] - 4, dJ.hand[1] - 20);
  // pencil on the table
  s += `<g transform="translate(590 ${TOP - 12}) rotate(-8)">${rect(-22, -3, 44, 6, P.yellow)}${poly(
    [
      [22, -3],
      [30, 0],
      [22, 3],
    ],
    "#f0d6b0",
  )}${rect(-26, -3, 4, 6, P.coral)}</g>`;
  return g(s);
};

export default {
  file: "cov-magnet-material-test.svg",
  w: 640,
  h: 400,
  title:
    "A science class gets ready to test objects with a magnet. A wood block, a can, a button, a spoon, a coin and a paper clip sit in a row on a tray. One student holds up a bar magnet, another holds a clipboard with an empty table, and the teacher leans in to watch.",
  draw,
};
