import {
  circle,
  ellipse,
  g,
  HAIR,
  kid,
  light,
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
import { plantPot, room, schoolDesk, seatedBack, wallClock } from "../lib/e.mjs";

// Voting day. Three same-size pictures are pinned on the board: a science museum, an aquarium and a farm.
// The teacher stands by a ballot box; Tomás holds up his folded vote while Ravi and a classmate wait in line, and a
// student at a desk writes a vote. No tally, no graph and no numbers, so nothing shows which trip won.

const FLOOR = 292;

const poster = (x, y, w, h, art, tilt = 0) =>
  `<g transform="rotate(${tilt} ${x + w / 2} ${y})">${
    rect(x + 3, y + 4, w, h, "#1c2f4a", 'opacity=".12"') +
    rect(x, y, w, h, "#fffdf6") +
    art +
    circle(x + w / 2, y + 5, 4.5, P.coral) +
    circle(x + w / 2 - 1.2, y + 3.8, 1.5, light(P.coral, 0.5))
  }</g>`;

const museumArt = (x, y, w, h) => {
  let s = rect(x + 8, y + 14, w - 16, h - 22, "#e4f1f2");
  const bx = x + w / 2;
  s +=
    poly(
      [
        [bx - 36, y + 40],
        [bx, y + 22],
        [bx + 36, y + 40],
      ],
      "#e9dcc4",
    ) + rect(bx - 36, y + 40, 72, 4, "#d8c8aa");
  for (let i = 0; i < 4; i++)
    s +=
      rect(bx - 30 + i * 18, y + 46, 7, 30, "#f1e8d6") +
      rect(bx - 26 + i * 18, y + 46, 3, 30, "#dccfb5");
  s += rect(bx - 38, y + 76, 76, 6, "#d8c8aa");
  // beaker in front
  s += rect(bx - 6, y + 62, 12, 14, P.navy) + rect(x + 8, y + 82, w - 16, h - 90, "#d9d5cc");
  s += circle(bx, y + 31, 4, P.gold);
  return s;
};

const aquariumArt = (x, y, w, h) => {
  let s = rect(
    x + 8,
    y + 14,
    w - 16,
    h - 22,
    vgrad([
      [0, P.waterLight],
      [1, P.waterDark],
    ]),
  );
  const fish = (fx, fy, c, sc = 1, d = 1) =>
    `<g transform="translate(${fx} ${fy}) scale(${sc * d} ${sc})">${ellipse(0, 0, 14, 8, c)}${poly(
      [
        [-12, 0],
        [-22, -8],
        [-22, 8],
      ],
      shade(c, 0.15),
    )}${circle(7, -2, 1.8, P.ink)}</g>`;
  s +=
    fish(x + w * 0.42, y + h * 0.42, P.orange, 1.3) +
    fish(x + w * 0.7, y + h * 0.66, P.gold, 0.9, -1) +
    fish(x + w * 0.28, y + h * 0.7, P.coral, 0.8);
  s +=
    circle(x + w * 0.62, y + h * 0.3, 3, "#ffffff", 'opacity=".7"') +
    circle(x + w * 0.66, y + h * 0.22, 2, "#ffffff", 'opacity=".7"');
  s += stroke(
    `M${x + 18} ${y + h - 8} q4 -16 0 -26M${x + w - 20} ${y + h - 8} q-4 -14 0 -22`,
    P.leaf,
    3,
  );
  return s;
};

const farmArt = (x, y, w, h) => {
  let s = rect(x + 8, y + 14, w - 16, h - 22, "#e4f1f2");
  s += rect(x + 8, y + h * 0.68, w - 16, h * 0.32 - 8, P.grassLight);
  const bx = x + w * 0.44;
  const by = y + h * 0.74;
  s +=
    rect(bx - 26, by - 30, 52, 30, P.red) +
    poly(
      [
        [bx - 30, by - 30],
        [bx, by - 50],
        [bx + 30, by - 30],
      ],
      shade(P.red, 0.25),
    );
  s +=
    rect(bx - 9, by - 20, 18, 20, "#fbf6ec") +
    stroke(`M${bx - 9} ${by - 20}l18 20M${bx + 9} ${by - 20}l-18 20`, P.red, 2);
  s +=
    circle(x + w * 0.8, y + h * 0.66, 8, "#fbf6ec") +
    circle(x + w * 0.86, y + h * 0.62, 5, "#fbf6ec") +
    circle(x + w * 0.88, y + h * 0.61, 1.2, P.ink);
  s += circle(x + w * 0.22, y + h * 0.36, 9, P.gold);
  return s;
};

const ballotBox = (x, y) =>
  ellipse(x, y + 2, 34, 5, "#1c2f4a", 'opacity=".16"') +
  poly(
    [
      [x - 32, y - 40],
      [x + 22, y - 40],
      [x + 32, y - 48],
      [x - 22, y - 48],
    ],
    light(P.wood, 0.2),
  ) +
  rect(x - 32, y - 40, 54, 40, P.wood) +
  poly(
    [
      [x + 22, y - 40],
      [x + 32, y - 48],
      [x + 32, y - 8],
      [x + 22, y],
    ],
    shade(P.wood, 0.2),
  ) +
  rrect(x - 16, y - 46, 30, 4, 2, P.woodDark) +
  rect(x - 22, y - 30, 34, 14, P.goldLight, 'opacity=".9"') +
  path(
    `M${x - 12} ${y - 24} l4 4 l8 -8`,
    "none",
    `stroke="${P.teal}" stroke-width="2.4" stroke-linecap="round"`,
  );

const folded = (x, y, r = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${r})">${rect(-8, -5, 16, 10, "#ffffff")}${path("M-8 -5 L0 1 L8 -5", "none", 'stroke="#c9d1da" stroke-width="1.2"')}</g>`;

const teacher = {
  pose: "hold",
  age: "adult",
  skin: SKIN[3],
  hair: HAIR[1],
  hairStyle: "short",
  beard: HAIR[1],
  top: P.teal,
  bottom: "#3e4a5c",
  facing: 1,
};
const tomas = {
  pose: "reach",
  skin: SKIN[2],
  hair: HAIR[0],
  hairStyle: "curly",
  top: P.coral,
  bottom: P.navy,
  facing: -1,
  mouth: "smile",
};
const ravi = {
  pose: "hold",
  skin: SKIN[4],
  hair: HAIR[0],
  hairStyle: "short",
  top: P.gold,
  bottom: "#3e4a5c",
  facing: -1,
};
const third = kid(7, { pose: "hold", facing: -1, top: P.green });

const draw = () => {
  let s = room(640, 400, FLOOR, { wall: "#efe3cc" });
  // board with the three choices
  s +=
    rect(110, 30, 420, 160, "#a9b2bb") +
    rect(
      116,
      36,
      408,
      148,
      vgrad([
        [0, "#ffffff"],
        [1, "#eef2f4"],
      ]),
    );
  s += path("M330 36 L372 36 L312 184 L270 184Z", "#ffffff", 'opacity=".5"');
  s += rrect(128, 190, 384, 6, 2, "#7f8994");
  s += poster(134, 50, 112, 116, museumArt(134, 50, 112, 116), -2);
  s += poster(264, 50, 112, 116, aquariumArt(264, 50, 112, 116), 1);
  s += poster(394, 50, 112, 116, farmArt(394, 50, 112, 116), -1);
  s += wallClock(586, 70, 18, { hr: 11, min: 50 }) + plantPot(40, FLOOR, 0.8);
  // teacher with the ballot box on a small table
  s +=
    rect(196, FLOOR + 24, 6, 50, "#6c7681") +
    rect(276, FLOOR + 24, 6, 50, "#5d6772") +
    rrect(186, FLOOR + 18, 106, 10, 3, P.woodLight);
  s += ellipse(239, FLOOR + 76, 56, 6, "#1c2f4a", 'opacity=".14"');
  s += person(150, 378, 180, teacher);
  s += ballotBox(240, FLOOR + 18);
  // Tomás drops his vote in; Ravi and a classmate wait with folded papers
  const tJ = joints(322, 384, 132, tomas);
  s += person(322, 384, 132, tomas) + folded(tJ.hand[0] - 2, tJ.hand[1] + 6, 30);
  const rJ = joints(416, 380, 128, ravi);
  s += person(416, 380, 128, ravi) + folded(rJ.hand[0], rJ.hand[1] - 4, -10);
  const cJ = joints(496, 376, 122, third);
  s += person(496, 376, 122, third) + folded(cJ.hand[0], cJ.hand[1] - 4, 8);
  // a student at a desk writing a vote, seen from behind
  s += schoolDesk(540, 360, 100, 44) + rect(566, 310, 22, 14, "#ffffff");
  s += seatedBack(590, 420, 140, {
    skin: SKIN[0],
    hair: HAIR[3],
    hairStyle: "bun",
    top: P.blue,
    lean: 3,
  });
  return g(s);
};

export default {
  file: "cov-field-trip-vote-graph.svg",
  w: 640,
  h: 400,
  title:
    "A class votes on a field trip. Three pictures on the board show a science museum, an aquarium and a farm. The teacher stands by a ballot box on a table, one student holds up a folded vote, two more students wait in line with their votes, and another student writes a vote at a desk.",
  draw,
};
