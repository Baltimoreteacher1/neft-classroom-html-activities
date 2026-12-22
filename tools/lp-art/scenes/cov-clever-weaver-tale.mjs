import {
  circle,
  ellipse,
  g,
  HAIR,
  light,
  P,
  path,
  poly,
  rect,
  rrect,
  SKIN,
  shade,
  stroke,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { rug } from "../lib/a.mjs";
import { floorSitter, lightShaft, plantPot, poseMix, room, shelf } from "../lib/e.mjs";

// Story time. Ms. Nwosu sits in the reading corner holding up a folktale book whose cover shows a village in the
// hills by a river at sunrise. Students sit on the rug and listen; Ana raises her hand to ask a question.
// The picture does not show the weaver, her blankets, the merchant or how the story ends.

const FLOOR = 280;

/** The storybook cover art: hills, little houses, a winding river and a rising sun. */
const cover = (x, y, w, h) => {
  let s = rect(
    x,
    y,
    w,
    h,
    vgrad([
      [0, "#f6c890"],
      [1, "#fbe9cf"],
    ]),
  );
  s += circle(x + w * 0.7, y + h * 0.42, w * 0.13, P.goldLight);
  s += path(
    `M${x} ${y + h * 0.55} Q${x + w * 0.3} ${y + h * 0.34} ${x + w * 0.55} ${y + h * 0.5} T${x + w} ${y + h * 0.46} V${y + h} H${x}Z`,
    "#8fb67a",
  );
  s += path(
    `M${x} ${y + h * 0.7} Q${x + w * 0.4} ${y + h * 0.56} ${x + w} ${y + h * 0.66} V${y + h} H${x}Z`,
    P.grassDark,
  );
  s += path(
    `M${x + w * 0.62} ${y + h * 0.6} C${x + w * 0.5} ${y + h * 0.72} ${x + w * 0.78} ${y + h * 0.82} ${x + w * 0.5} ${y + h} H${x + w * 0.72} C${x + w * 0.9} ${y + h * 0.84} ${x + w * 0.66} ${y + h * 0.72} ${x + w * 0.7} ${y + h * 0.6}Z`,
    P.waterLight,
  );
  for (const [hx, hy, c] of [
    [0.16, 0.62, P.coral],
    [0.3, 0.56, P.gold],
    [0.86, 0.6, P.coral],
  ]) {
    const bx = x + w * hx;
    const by = y + h * hy;
    s +=
      rect(bx - 6, by - 7, 12, 9, P.ivory) +
      poly(
        [
          [bx - 8, by - 7],
          [bx, by - 14],
          [bx + 8, by - 7],
        ],
        c,
      );
  }
  return s;
};

const book = (x, y) => {
  const w = 74;
  const h = 92;
  let s = rect(x - w / 2 + 4, y - h + 4, w, h, "#1c2f4a", 'opacity=".16"');
  s += rect(x - w / 2, y - h, w, h, P.teal) + rect(x - w / 2, y - h, 6, h, shade(P.teal, 0.3));
  s += cover(x - w / 2 + 10, y - h + 18, w - 18, h - 26);
  s += rrect(x - w / 2 + 14, y - h + 6, w - 26, 7, 2, P.goldLight);
  return s;
};

const kids = [
  {
    x: 136,
    h: 112,
    o: { skin: SKIN[0], hair: HAIR[3], hairStyle: "short", top: P.blue, bottom: P.navy, facing: 1 },
    up: "stand",
  },
  {
    x: 236,
    h: 116,
    o: {
      skin: SKIN[4],
      hair: HAIR[0],
      hairStyle: "puffs",
      top: P.coral,
      bottom: "#3e4a5c",
      facing: 1,
      mouth: "open",
    },
    up: "wave",
  },
  {
    x: 438,
    h: 112,
    o: { skin: SKIN[2], hair: HAIR[1], hairStyle: "cap", top: P.green, bottom: P.navy, facing: -1 },
    up: "stand",
  },
  {
    x: 540,
    h: 114,
    o: {
      skin: SKIN[1],
      hair: "#2f6b7a",
      hairStyle: "hijab",
      top: P.gold,
      bottom: "#3e4a5c",
      facing: -1,
    },
    up: "stand",
  },
];

const teacher = {
  age: "adult",
  skin: SKIN[5],
  hair: P.coral,
  hairStyle: "hijab",
  top: P.orange,
  bottom: P.navy,
  facing: 1,
  mouth: "open",
};

const armchair = (x, y) =>
  ellipse(x, y + 2, 70, 7, "#1c2f4a", 'opacity=".18"') +
  rrect(x - 56, y - 150, 112, 120, 22, P.teal) +
  rrect(x - 50, y - 142, 100, 100, 18, light(P.teal, 0.12)) +
  rrect(x - 64, y - 76, 30, 64, 12, shade(P.teal, 0.12)) +
  rrect(x + 34, y - 76, 30, 64, 12, shade(P.teal, 0.2)) +
  rrect(x - 50, y - 50, 100, 30, 8, shade(P.teal, 0.08)) +
  rect(x - 46, y - 14, 8, 14, P.woodDark) +
  rect(x + 38, y - 14, 8, 14, P.woodDark);

const draw = () => {
  let s = room(640, 400, FLOOR, { wall: "#f0e2c8" });
  // window and light
  s +=
    rect(426, 40, 150, 130, "#fbf6ec") +
    rect(
      434,
      48,
      134,
      114,
      vgrad([
        [0, P.skyTop],
        [1, P.skyLow],
      ]),
    );
  s += path("M434 140 Q480 110 520 130 T568 120 V162 H434Z", "#a9c99a");
  s += path("M500 48 v114M434 105 h134", "none", `stroke="#fbf6ec" stroke-width="5"`);
  s += lightShaft(
    [
      [434, 170],
      [568, 170],
      [640, 300],
      [470, 300],
    ],
    0.14,
  );
  s += shelf(30, FLOOR, 128, 176, { seed: 11 });
  // bunting of paper flags across the wall
  let flags = path("M170 36 Q330 76 420 40", "none", `stroke="${P.woodDark}" stroke-width="1.6"`);
  [P.coral, P.gold, P.teal, P.green, P.orange, P.blue, P.coral].forEach((c, i) => {
    const t = (i + 0.5) / 7;
    const fx = 170 + 250 * t;
    const fy = 36 + 40 * 2 * t * (1 - t) * 1.3 - (t > 0.8 ? 6 : 0);
    flags += poly(
      [
        [fx - 9, fy],
        [fx + 9, fy],
        [fx, fy + 16],
      ],
      c,
    );
  });
  s += flags;
  s += plantPot(604, FLOOR, 0.9, { pot: P.coral });
  s += rug(322, 344, 286, 50);
  // the teacher in her armchair, holding up the book
  s += armchair(322, 300);
  s += poseMix(322, 266, 176, teacher, "hold", "sit");
  s += book(404, 268);
  // students on the rug, Ana's hand up
  for (const k of kids) s += floorSitter(k.x, 362, k.h, k.o, k.up);
  // a back-row student in the foreground (seen from the side)
  s += floorSitter(
    322,
    404,
    120,
    { skin: SKIN[3], hair: HAIR[0], hairStyle: "curly", top: P.teal, bottom: P.navy, facing: 1 },
    "stand",
  );
  void stroke;
  return g(s);
};

export default {
  file: "cov-clever-weaver-tale.svg",
  w: 640,
  h: 400,
  title:
    "Story time in a reading corner. A teacher sits in an armchair and holds up a storybook with a picture of a village in the hills by a river at sunrise. Students sit on a rug and listen, and one girl raises her hand to ask a question.",
  draw,
};
