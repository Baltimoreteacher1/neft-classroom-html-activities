import {
  building,
  cloud,
  contact,
  ellipse,
  g,
  ground,
  HAIR,
  kid,
  light,
  P,
  path,
  person,
  rect,
  SKIN,
  sky,
  stroke,
  tr,
  tree,
} from "../../../access-practice-lab/src/art/kit.js";
import { basket } from "../lib/a.mjs";
import { produce, tallStand } from "../lib/c.mjs";

// "Mia's trip to the market": Saturday morning at an outdoor market. Mia walks in with her
// grandmother, who carries a basket. Three stands wait ahead: a fruit stand where a man sells bananas and apples,
// a bread stand with rolls, and a honey stand with a jar of honey sticks. Nothing has been bought yet, no prices
// or coins are shown, so no question about money or what Mia chose is answered.

const W = 640;
const H = 400;
const GROUND = 286;

/** A bread roll. */
const roll = (x, y, s = 1) =>
  tr(
    x,
    y,
    ellipse(0, 0, 11, 7, "#c8873f") +
      ellipse(-1, -2, 8, 4, "#dda25a") +
      stroke("M-3 -5 q3 3 6 0", "#a96b2c", 1.3),
    s,
  );

/** A tall glass jar full of honey sticks. */
function honeyJar(x, y) {
  let b = contact(x, y, 18, 3, 0.2);
  let sticks = "";
  for (let i = 0; i < 9; i++) {
    const sx = x - 12 + i * 3;
    const lean = (i - 4) * 1.6;
    sticks += stroke(
      `M${sx} ${y - 4} L${sx + lean} ${y - 50 - (i % 3) * 5}`,
      i % 2 ? P.gold : P.goldLight,
      3.2,
    );
  }
  b += sticks;
  b += path(
    `M${x - 16} ${y - 34} H${x + 16} V${y - 2} Q${x} ${y + 2} ${x - 16} ${y - 2}Z`,
    "#dcefF4",
    'opacity=".55"',
  );
  b += rect(x - 16, y - 36, 32, 4, "#ffffff", 'opacity=".7"');
  return b;
}

/** A row of little honey pots. */
const honeyPot = (x, y) =>
  contact(x, y, 12, 3, 0.2) +
  path(
    `M${x - 10} ${y - 20} Q${x - 13} ${y} ${x} ${y} Q${x + 13} ${y} ${x + 10} ${y - 20}Z`,
    P.gold,
  ) +
  rect(x - 11, y - 25, 22, 6, P.coral, 'rx="2"') +
  ellipse(x - 4, y - 12, 2.5, 5, "#fff1c4", 'opacity=".6"');

/** A string of market flags. */
function flags(x0, x1, y, sag) {
  const cols = [P.coral, P.gold, P.teal, P.blue, P.orange];
  let b = stroke(`M${x0} ${y} Q${(x0 + x1) / 2} ${y + sag * 2} ${x1} ${y}`, "#7d6a52", 1.2);
  const n = 14;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t;
    const yy = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag * 2) + t * t * y;
    b += path(`M${x - 6} ${yy} L${x + 6} ${yy} L${x} ${yy + 12}Z`, cols[i % cols.length]);
  }
  return b;
}

export default {
  file: "cov-mia-at-the-market.svg",
  w: W,
  h: H,
  title:
    "A sunny Saturday at an outdoor market. Mia walks in next to her grandmother, who carries a basket. Ahead are a fruit stand where a man sells bananas and red apples, a bread stand with rolls, and a honey stand with honey sticks in a jar.",
  draw() {
    let s = sky(W, GROUND, "morning");
    s += cloud(108, 50, 0.7, { tone: "#f6f9fb" }) + cloud(470, 38, 0.6, { tone: "#eef3f6" });
    // town behind the market
    s += building(-10, GROUND - 40, 130, 150, { color: "#d9c2a4", windows: [3, 3], door: false });
    s += building(250, GROUND - 40, 150, 176, { color: "#c98e7a", windows: [4, 3], door: false });
    s += building(520, GROUND - 40, 140, 140, { color: "#a9c0c4", windows: [3, 2], door: false });
    s += tree(196, GROUND - 40, 0.5, { seed: 3 });
    s += flags(0, 640, 96, 14);
    s += ground(W, GROUND - 40, H - GROUND + 40, "pavement");
    let d = "";
    for (let yy = GROUND - 20; yy < H; yy += 26) d += `M0 ${yy}H${W}`;
    s += stroke(d, "#a6a29a", 1, 'opacity=".45"');

    // fruit stand, left, with the seller behind it
    const fruit = tallStand(20, GROUND, 172, P.coral);
    s += fruit.back;
    s += person(108, GROUND - 10, 150, {
      age: "adult",
      skin: SKIN[2],
      hair: HAIR[0],
      hairStyle: "cap",
      top: P.green,
      bottom: P.navy,
      apron: "#f4efe6",
      beard: true,
      pose: "stand",
      facing: 1,
      mouth: "smile",
    });
    s += fruit.roof + fruit.front;
    s += produce(30, GROUND - 52, 70, "banana") + produce(108, GROUND - 52, 76, "apple");
    s += rect(28, GROUND - 52, 76, 3, P.woodDark, 'opacity=".4"');

    // bread stand, middle
    const bread = tallStand(232, GROUND, 150, P.gold);
    s += bread.back;
    s += person(306, GROUND - 10, 146, {
      age: "adult",
      skin: SKIN[0],
      hair: HAIR[3],
      hairStyle: "bun",
      top: P.blue,
      bottom: "#3e4a5c",
      apron: "#ffffff",
      pose: "stand",
      facing: -1,
      mouth: "smile",
    });
    s += bread.roof + bread.front;
    s += path(`M248 ${GROUND - 52} Q306 ${GROUND - 70} 366 ${GROUND - 52}Z`, "#c8934f");
    for (const [x, y] of [
      [262, -58],
      [284, -62],
      [306, -64],
      [328, -62],
      [350, -58],
      [274, -70],
      [296, -73],
      [318, -73],
      [340, -69],
    ])
      s += roll(x, GROUND + y, 1);

    // honey stand, right
    const honey = tallStand(424, GROUND, 150, P.teal);
    s += honey.back;
    s += person(500, GROUND - 10, 150, {
      age: "adult",
      skin: SKIN[4],
      hair: HAIR[1],
      hairStyle: "hijab",
      top: P.orange,
      bottom: P.navy,
      pose: "stand",
      facing: -1,
      mouth: "smile",
    });
    s += honey.roof + honey.front;
    s +=
      honeyJar(460, GROUND - 52) +
      honeyPot(500, GROUND - 52) +
      honeyPot(526, GROUND - 52) +
      honeyPot(552, GROUND - 52);

    // Mia and Grandma walking in, foreground
    s += person(214, 392, 200, {
      age: "elder",
      skin: SKIN[3],
      hair: HAIR[5],
      hairStyle: "short",
      top: P.coral,
      bottom: "#5a6b78",
      coat: null,
      scarf: P.teal,
      pose: "walk",
      facing: 1,
      mouth: "smile",
      glasses: true,
      itemHand: "front",
      item: tr(0, 0, basket(), 0.85),
    });
    s += person(300, 396, 136, {
      ...kid(4),
      skin: SKIN[1],
      hair: HAIR[1],
      hairStyle: "braid",
      top: P.gold,
      bottom: P.navy,
      skirt: false,
      backpack: P.coral,
      pose: "walk",
      facing: 1,
      mouth: "smile",
    });
    return g(s);
  },
};
