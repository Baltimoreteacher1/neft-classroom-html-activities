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
import { cardboardBox } from "../lib/c.mjs";
import { bin, joints } from "../lib/d.mjs";
import { door, room } from "../lib/e.mjs";

// The school supply room, before the job starts. Ms. Mensah reads the directions from her clipboard; Omar
// raises his hand with a question; two teammates have the three empty bins (blue, green, gray) ready to carry.
// The bins carry no signs and nothing is inside them, and the cafeteria is not shown.

const FLOOR = 296;

/** Metal supply shelving with boxes, paper and cleaning supplies; floor at y. */
const shelving = (x, y, w, h) => {
  const steel = "#9aa5b0";
  let s = ellipse(x + w / 2, y, w * 0.55, 6, "#1c2f4a", 'opacity=".14"');
  s += rect(x, y - h, 7, h, steel) + rect(x + w - 7, y - h, 7, h, shade(steel, 0.2));
  const levels = [y - 12, y - h * 0.36, y - h * 0.68, y - h + 6];
  for (const ly of levels)
    s +=
      rect(x - 4, ly - 6, w + 8, 7, light(steel, 0.1)) +
      rect(x - 4, ly + 1, w + 8, 2, shade(steel, 0.35));
  // top shelf: paper reams and a stack of blank card
  const t = levels[3] - 6;
  for (let i = 0; i < 4; i++)
    s +=
      rect(x + 12 + i * 34, t - 22, 30, 22, [P.ivory, "#e6eef2", P.ivory, "#fbe8c8"][i]) +
      rect(x + 12 + i * 34, t - 13, 30, 5, [P.teal, P.coral, P.blue, P.gold][i]);
  s += cardboardBox(x + w - 84, t, 60, 30);
  // middle shelf: rolls of paper towel and tape
  const m = levels[2] - 6;
  for (let i = 0; i < 5; i++)
    s +=
      rrect(x + 12 + i * 22, m - 34, 18, 34, 4, "#f6f3ec") +
      rect(x + 12 + i * 22, m - 24, 18, 4, "#d7dfe5");
  s += circle(x + 146, m - 11, 11, "#d9d2c3") + circle(x + 146, m - 11, 5, P.wall);
  s += circle(x + 172, m - 11, 11, P.gold) + circle(x + 172, m - 11, 5, P.wall);
  s += cardboardBox(x + w - 58, m, 46, 28);
  // lower shelf: spray bottles, gloves box, buckets
  const l = levels[1] - 6;
  s += cardboardBox(x + 14, l, 54, 32);
  s +=
    path(`M${x + 86} ${l} v-26 q0 -6 6 -8 h8 l2 -6 h10 v6 q4 2 4 8 v26Z`, P.teal) +
    rect(x + 92, l - 18, 18, 8, "#ffffff", 'opacity=".7"');
  s +=
    path(`M${x + 122} ${l} v-26 q0 -6 6 -8 h8 l2 -6 h10 v6 q4 2 4 8 v26Z`, P.orange) +
    rect(x + 128, l - 18, 18, 8, "#ffffff", 'opacity=".7"');
  s +=
    path(`M${x + 162} ${l} l-4 -30 h40 l-4 30Z`, P.yellow) +
    path(`M${x + 166} ${l - 30} q16 -14 32 0`, "none", `stroke="${P.ink}" stroke-width="2"`);
  // bottom shelf: mop bucket and a big box
  s += cardboardBox(x + 16, levels[0] - 6, 76, 40) + cardboardBox(x + 112, levels[0] - 6, 64, 34);
  return s;
};

/** Empty bin with an open top seen a little from above. */
const openBin = (x, y, w, h, color, shadow = true) =>
  bin(x, y, w, h, { color, shadow }) +
  ellipse(x + w / 2, y - h - 3, w / 2 - 4, 4.5, shade(color, 0.45));

const teacher = {
  pose: "hold",
  age: "adult",
  skin: SKIN[5],
  hair: HAIR[0],
  hairStyle: "bun",
  glasses: true,
  top: P.teal,
  bottom: "#3e4a5c",
  facing: 1,
  mouth: "open",
};
const omar = {
  pose: "reach",
  skin: SKIN[3],
  hair: HAIR[0],
  hairStyle: "curly",
  top: P.orange,
  bottom: P.navy,
  facing: -1,
  mouth: "o",
};
const amira = {
  pose: "carry",
  skin: SKIN[1],
  hair: "#2f6b7a",
  hairStyle: "hijab",
  top: P.gold,
  bottom: "#3e4a5c",
  facing: -1,
};
const leo = {
  pose: "stand",
  skin: SKIN[0],
  hair: HAIR[3],
  hairStyle: "short",
  top: P.green,
  bottom: P.navy,
  facing: -1,
  sleeve: "short",
};

const clipboard = (x, y) =>
  `<g transform="translate(${x} ${y}) rotate(-14)">${
    rrect(-20, -26, 40, 52, 4, P.woodDark) +
    rect(-16, -20, 32, 42, "#ffffff") +
    rrect(-8, -30, 16, 8, 3, "#8f99a3") +
    stroke("M-11 -12h22M-11 -4h22M-11 4h18M-11 12h20", "#9aa7b4", 1.6) +
    circle(-13, -12, 1.6, P.teal) +
    circle(-13, -4, 1.6, P.teal) +
    circle(-13, 4, 1.6, P.teal) +
    circle(-13, 12, 1.6, P.teal)
  }</g>`;

const draw = () => {
  let s = room(640, 400, FLOOR, { wall: "#e5e1d3", floor: "tile" });
  // ceiling light glow
  s += rect(250, 0, 160, 8, "#f7f3e6") + ellipse(330, 6, 160, 40, "#fff6dc", 'opacity=".35"');
  s += shelving(150, FLOOR - 6, 300, 226);
  // door to the hallway, ajar with light
  s +=
    rect(504, FLOOR - 186, 98, 186, "#c7b48f") +
    rect(
      510,
      FLOOR - 180,
      86,
      180,
      vgrad([
        [0, "#fff4d8"],
        [1, "#efe1c2"],
      ]),
    );
  s +=
    poly(
      [
        [510, FLOOR - 180],
        [552, FLOOR - 166],
        [552, FLOOR - 10],
        [510, FLOOR],
      ],
      P.teal,
    ) +
    poly(
      [
        [540, FLOOR - 170],
        [552, FLOOR - 166],
        [552, FLOOR - 10],
        [540, FLOOR - 4],
      ],
      shade(P.teal, 0.2),
    );
  s += rrect(543, FLOOR - 94, 5, 12, 2, P.goldLight);
  s += poly(
    [
      [596, FLOOR],
      [552, FLOOR],
      [530, 400],
      [640, 400],
    ],
    "#fff3d6",
    'opacity=".25"',
  );
  void door;
  // a stack of spare bins in the corner (back left)
  s +=
    bin(62, FLOOR + 4, 58, 70, { color: "#b9c0c6" }) +
    bin(64, FLOOR - 66, 54, 18, { color: "#c9cfd4", shadow: false });
  // Ms. Mensah reading the steps
  const tJ = joints(118, 384, 182, teacher);
  s += person(118, 384, 182, teacher) + clipboard(tJ.hand[0] - 2, tJ.hand[1] - 18);
  // Omar with a question
  s += person(268, 372, 134, omar);
  // Amira holds the blue bin; Leo waits by the green and gray bins
  const aJ = joints(392, 382, 132, amira);
  s += person(392, 382, 132, amira);
  s += openBin(aJ.hand[0] - 20, aJ.hand[1] + 58, 50, 54, "#2f6fb5", false);
  s +=
    ellipse(aJ.hand[0] - 12, aJ.hand[1] + 1, 5, 4.5, SKIN[1]) +
    ellipse(aJ.hand[0] + 22, aJ.hand[1] + 1, 5, 4.5, shade(SKIN[1], 0.15));
  s += person(506, 368, 136, leo);
  s += openBin(452, 392, 58, 70, P.green) + openBin(530, 396, 60, 72, "#8a929b");
  // tape roll on the floor by the bins
  s +=
    ellipse(608, 386, 12, 4, "#1c2f4a", 'opacity=".18"') +
    ellipse(608, 380, 12, 7, shade(P.gold, 0.15)) +
    ellipse(608, 377, 12, 7, P.gold) +
    ellipse(608, 377, 5, 3, "#e5e1d3");
  void line;
  return g(s);
};

export default {
  file: "cov-recycling-team-directions.svg",
  w: 640,
  h: 400,
  title:
    "A teacher reads directions from a clipboard in a school supply room. One student raises his hand to ask a question. Two other students stand ready with three empty bins: a blue one, a green one and a gray one.",
  draw,
};
