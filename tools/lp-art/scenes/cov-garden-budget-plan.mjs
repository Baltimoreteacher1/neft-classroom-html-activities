import {
  building,
  circle,
  cloud,
  ellipse,
  fence,
  g,
  ground,
  HAIR,
  hills,
  light,
  P,
  path,
  person,
  poly,
  rect,
  rrect,
  SKIN,
  shade,
  sky,
  stroke,
  sun,
  tree,
} from "../../../access-practice-lab/src/art/kit.js";
import { bedBox } from "../lib/b.mjs";
import { joints } from "../lib/d.mjs";

// Planning before shopping. In the school garden, beside empty raised beds, Ms. Garcia holds the class plan on a
// clipboard, Maya writes on a notepad and Diego shows a store flyer with pictures of a soil bag, a seed packet and a
// watering can. No prices, no totals and no count of seed packs appear.

const GROUND = 262;

/** Store flyer held at (x, y): three item pictures, no prices. */
const flyer = (x, y) => {
  let b =
    rect(-34, -46, 70, 92, "#1c2f4a", 'opacity=".14"') +
    rect(-36, -48, 70, 92, "#fffdf6") +
    rect(-36, -48, 70, 14, P.green);
  b += circle(-28, -41, 3, P.goldLight) + rrect(-20, -43, 40, 4, 2, "#ffffff", 'opacity=".75"');
  // soil bag
  b +=
    path("M-28 -26 h22 l2 26 h-26Z", "#8b5e3c") +
    rect(-26, -18, 18, 8, P.goldLight) +
    path("M-28 -26 q11 -5 22 0", "none", `stroke="${shade("#8b5e3c", 0.3)}" stroke-width="2"`);
  // seed packet
  b +=
    rect(4, -26, 22, 28, "#f3e6c8") +
    circle(15, -16, 6, P.coral) +
    circle(15, -16, 2.4, P.gold) +
    rect(4, -4, 22, 6, P.leaf);
  // watering can
  b +=
    rrect(-22, 12, 26, 20, 4, P.blue) +
    stroke("M-20 14 Q-9 0 2 14", shade(P.blue, 0.25), 3) +
    path("M4 22 L20 10 L22 13 L6 26Z", P.blue);
  return `<g transform="translate(${x} ${y}) rotate(-8)">${b}</g>`;
};

const notepad = (x, y) =>
  `<g transform="translate(${x} ${y}) rotate(10)">${rect(-16, -20, 32, 40, "#fffbe8", 'rx="2"')}${rect(-16, -22, 32, 5, P.coral)}${stroke("M-11 -9h22M-11 -2h22M-11 5h16M-11 12h20", "#9fb2c2", 1.3)}</g>`;

const clipboard = (x, y) =>
  `<g transform="translate(${x} ${y}) rotate(-6)">${
    rrect(-20, -26, 40, 52, 4, P.woodDark) +
    rect(-16, -20, 32, 42, "#ffffff") +
    rrect(-8, -30, 16, 8, 3, "#8f99a3") +
    stroke("M-11 -12h22M-11 -4h22M-11 4h22M-11 12h14", "#9aa7b4", 1.6)
  }</g>`;

const pencilAt = (x, y) =>
  `<g transform="translate(${x} ${y}) rotate(-40)">${rect(-3, -22, 6, 26, P.yellow)}${poly(
    [
      [-3, 4],
      [3, 4],
      [0, 10],
    ],
    "#f0d6b0",
  )}${rect(-3, -26, 6, 4, P.coral)}</g>`;

const garcia = {
  pose: "hold",
  age: "adult",
  skin: SKIN[2],
  hair: HAIR[0],
  hairStyle: "long",
  top: P.coral,
  bottom: P.navy,
  facing: 1,
  mouth: "smile",
};
const maya = {
  pose: "read",
  skin: SKIN[1],
  hair: HAIR[2],
  hairStyle: "puffs",
  top: P.teal,
  bottom: "#3e4a5c",
  facing: 1,
  mouth: "flat",
};
const diego = {
  pose: "hold",
  skin: SKIN[3],
  hair: HAIR[0],
  hairStyle: "cap",
  top: P.gold,
  bottom: P.navy,
  facing: -1,
  mouth: "open",
  sleeve: "short",
};

/** Little garden shed. */
const shed = (x, y) =>
  ellipse(x + 50, y, 60, 6, "#1c2f4a", 'opacity=".16"') +
  rect(x, y - 82, 100, 82, "#c9a77a") +
  rect(x + 66, y - 82, 34, 82, shade("#c9a77a", 0.12), 'opacity=".7"') +
  poly(
    [
      [x - 8, y - 80],
      [x + 50, y - 118],
      [x + 108, y - 80],
    ],
    P.teal,
  ) +
  poly(
    [
      [x + 50, y - 118],
      [x + 108, y - 80],
      [x + 50, y - 80],
    ],
    shade(P.teal, 0.2),
    'opacity=".6"',
  ) +
  rect(x + 34, y - 60, 32, 60, P.woodDark) +
  stroke(
    `M${x + 10} ${y - 70}v58M${x + 22} ${y - 70}v58M${x + 78} ${y - 70}v58M${x + 90} ${y - 70}v58`,
    shade("#c9a77a", 0.2),
    1.4,
    'opacity=".6"',
  ) +
  // rake and shovel leaning on the shed
  stroke(`M${x + 104} ${y} L${x + 118} ${y - 74}`, P.woodDark, 3) +
  stroke(`M${x + 110} ${y - 76} h18`, "#6b7480", 3);

const draw = () => {
  let s = sky(640, GROUND, "day") + sun(560, 56, 24) + cloud(150, 52, 0.7) + cloud(400, 34, 0.5);
  s += hills(640, 190, { color: "#a9c99a", far: 0.6, seed: 3, amp: 18 });
  // the school behind the garden
  s += building(20, 214, 300, 120, {
    color: "#d9a184",
    windows: [6, 2],
    door: false,
    trim: P.ivory,
  });
  s += building(330, 214, 120, 96, { color: "#e2b597", windows: [2, 2], door: false });
  s += tree(486, 216, 0.6, { seed: 4 }) + tree(606, 220, 0.7, { seed: 7, tone: "#4a8a58" });
  s += ground(640, 208, 192, "grass", { seed: 6 });
  s += fence(0, 640, 234, 30);
  s += shed(496, 262);
  // empty raised beds waiting for soil and seeds
  s += bedBox(60, 262, 170, 26) + bedBox(268, 252, 160, 24);
  s += ellipse(145, 262, 80, 3, P.soilDark, 'opacity=".4"');
  // path of stepping stones
  for (const [x, y, r] of [
    [300, 334, 18],
    [352, 352, 20],
    [410, 372, 22],
    [474, 390, 24],
  ])
    s +=
      ellipse(x, y, r, r * 0.38, P.stone) +
      ellipse(x - 3, y - 2, r * 0.7, r * 0.22, light(P.stone, 0.3));
  // people
  const gJ = joints(150, 376, 182, garcia);
  s += person(150, 376, 182, garcia) + clipboard(gJ.hand[0] - 4, gJ.hand[1] - 16);
  const mJ = joints(260, 384, 134, maya);
  s +=
    person(260, 384, 134, maya) +
    notepad(mJ.hand[0], mJ.hand[1] - 10) +
    pencilAt(mJ.hand[0] + 10, mJ.hand[1] - 12);
  const dJ = joints(446, 372, 136, diego);
  s += person(446, 372, 136, diego) + flyer(dJ.hand[0] - 40, dJ.hand[1] - 6);
  // a bucket and a trowel by the beds
  s +=
    ellipse(560, 384, 24, 5, "#1c2f4a", 'opacity=".18"') +
    path("M540 384 l-4 -36 h48 l-4 36Z", P.coral) +
    ellipse(560, 348, 24, 5, shade(P.coral, 0.35));
  s += path("M574 344 q-14 -22 -28 0", "none", `stroke="${P.ink}" stroke-width="2"`);
  s += stroke("M38 372 l26 -10", P.woodDark, 4) + path("M64 362 l14 -8 l2 8 l-12 6Z", "#8f99a3");
  return g(s);
};

export default {
  file: "cov-garden-budget-plan.svg",
  w: 640,
  h: 400,
  title:
    "A teacher and two students plan in the school garden next to empty raised beds. The teacher holds a clipboard, a girl writes on a notepad, and a boy holds up a store flyer with pictures of a bag of soil, a seed packet and a watering can.",
  draw,
};
