import {
  ball,
  building,
  circle,
  cloud,
  contact,
  ellipse,
  fence,
  g,
  ground,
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
  sky,
  slide,
  stroke,
  sun,
  swings,
  tree,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";

// Just after a rainstorm: the sun has come out over the school playground. A big puddle lies on the wet blacktop,
// still holding a picture of the sky. Two students stop at its edge to look. On the bench in front sits a glass of
// cold juice with tiny drops on the outside. Nothing shows where the water goes; that is the students' job.

/** Wet blacktop: dark, with long sheen streaks from the sky. */
const blacktop = () => {
  let s = rect(
    0,
    262,
    640,
    138,
    vgrad([
      [0, "#7d8791"],
      [0.4, "#6c7680"],
      [1, "#59636d"],
    ]),
  );
  s += stroke(
    "M40 300 h90M210 286 h60M480 296 h110M90 372 h70M520 376 h60M300 392 h80",
    "#cfe3ec",
    3,
    'opacity=".22"',
  );
  // painted hopscotch and court line, faded by water
  s += stroke(
    "M24 352 h46 v-30 h-46Z M70 352 h46 v-30 h-46Z M116 352 h46 v-30 h-46Z",
    "#f2e6b8",
    2.4,
    'opacity=".55"',
  );
  s += stroke("M560 262 Q600 320 640 330", "#f2e6b8", 2.4, 'opacity=".5"');
  return s;
};

/** The big puddle, with the sky, a cloud and the sun mirrored in it, and a few ripples from a last drip. */
const bigPuddle = (x, y) => {
  const rx = 132;
  const ry = 30;
  let b = ellipse(x, y + 3, rx + 8, ry + 3, "#4b545e", 'opacity=".5"');
  b += path(
    `M${x - rx} ${y} C${x - rx} ${y - ry * 0.9} ${x - 60} ${y - ry * 1.05} ${x} ${y - ry} C${x + 60} ${y - ry * 0.95} ${x + rx + 4} ${y - ry * 0.8} ${x + rx} ${y + 2} C${x + rx - 6} ${y + ry * 0.9} ${x + 50} ${y + ry * 1.1} ${x - 10} ${y + ry} C${x - 80} ${y + ry * 1.05} ${x - rx} ${y + ry * 0.7} ${x - rx} ${y}Z`,
    vgrad([
      [0, "#9ccde4"],
      [0.55, "#bfe0ee"],
      [1, "#7fb2cc"],
    ]),
  );
  // reflected cloud and sun
  b +=
    ellipse(x - 50, y - 4, 34, 7, "#ffffff", 'opacity=".75"') +
    ellipse(x - 28, y - 7, 18, 5, "#ffffff", 'opacity=".8"');
  b += ellipse(x + 70, y - 8, 12, 4, "#ffe58a", 'opacity=".9"');
  // ripples
  b += ellipse(x + 20, y + 10, 16, 4, "none", 'stroke="#ffffff" stroke-width="1.4" opacity=".7"');
  b += ellipse(x + 20, y + 10, 28, 7, "none", 'stroke="#ffffff" stroke-width="1.1" opacity=".4"');
  // wet rim
  b += path(
    `M${x - rx + 6} ${y + 6} C${x - 60} ${y + ry + 6} ${x + 60} ${y + ry + 8} ${x + rx - 6} ${y + 8}`,
    "none",
    'stroke="#3f4851" stroke-width="2" opacity=".35"',
  );
  return g(b);
};

/** A tall glass of cold orange juice with ice, beaded with small drops on the outside. */
const juiceGlass = (x, y) => {
  const w = 30;
  const h = 46;
  let b = contact(x, y, 20, 3.4, 0.25);
  b += ellipse(x, y + 1, 18, 3, "#9fd3e6", 'opacity=".45"'); // a little ring of water under the glass
  b += path(
    `M${x - w / 2} ${y - h} L${x - w / 2 + 3} ${y} L${x + w / 2 - 3} ${y} L${x + w / 2} ${y - h}Z`,
    "#eaf5f9",
    'opacity=".9"',
  );
  b += path(
    `M${x - w / 2 + 2} ${y - h + 10} L${x - w / 2 + 4.5} ${y - 2} L${x + w / 2 - 4.5} ${y - 2} L${x + w / 2 - 2} ${y - h + 10}Z`,
    vgrad([
      [0, "#f6b14b"],
      [1, P.orange],
    ]),
  );
  b +=
    rrect(x - 9, y - h + 8, 9, 8, 2, "#f4fbfd", 'opacity=".85"') +
    rrect(x + 1, y - h + 12, 8, 8, 2, "#f4fbfd", 'opacity=".75"');
  b += ellipse(x, y - h, w / 2, 3.4, "#f4fbfd") + ellipse(x, y - h, w / 2 - 2, 2.4, "#fbd28a");
  b += path(
    `M${x - w / 2 + 3} ${y - h + 3} L${x - w / 2 + 5} ${y - 4}`,
    "none",
    'stroke="#ffffff" stroke-width="2.4" opacity=".7"',
  );
  // drops on the outside
  const drops = [
    [-8, -34],
    [-2, -26],
    [6, -38],
    [9, -22],
    [-10, -16],
    [2, -12],
    [10, -8],
    [-5, -40],
    [4, -30],
  ];
  for (const [dx, dy] of drops)
    b +=
      ellipse(x + dx, y + dy, 1.7, 2.3, "#ffffff", 'opacity=".9"') +
      circle(x + dx - 0.5, y + dy - 0.8, 0.6, "#cfe9f2");
  b += path(
    `M${x + 9} ${y - 21} q-1 6 0.5 11`,
    "none",
    'stroke="#ffffff" stroke-width="1.4" opacity=".8"',
  );
  // straw
  b += line(x + 4, y - h + 6, x + 12, y - h - 18, P.coral, 3);
  return g(b);
};

/** The wooden bench in front, close to us. */
const nearBench = (x, y, w) =>
  g(
    contact(x + w / 2, y + 4, w * 0.5, 6, 0.25) +
      rect(x + 14, y - 30, 8, 34, "#2f3b4a") +
      rect(x + w - 22, y - 30, 8, 34, "#2f3b4a") +
      rrect(x, y - 40, w, 12, 3, P.wood) +
      rect(x, y - 30, w, 4, shade(P.wood, 0.3)) +
      path(
        `M${x + 20} ${y - 37}h40M${x + 90} ${y - 35}h50`,
        "none",
        `stroke="${light(P.wood, 0.3)}" stroke-width="1.6" opacity=".7"`,
      ) +
      ellipse(x + 46, y - 39, 12, 2, "#cfe6f0", 'opacity=".55"'),
  );

const KID1 = {
  skin: SKIN[1],
  hair: HAIR[2],
  hairStyle: "curly",
  top: P.gold,
  coat: P.teal,
  bottom: P.navy,
  pose: "point",
  facing: 1,
  mouth: "o",
};
const KID2 = {
  skin: SKIN[5],
  hair: HAIR[0],
  hairStyle: "puffs",
  top: P.coral,
  coat: P.coral,
  bottom: "#3e4a5c",
  pose: "think",
  facing: -1,
};

/** Rain boots over the feet so the two look dressed for a wet day. */
const boot = (x, y, c) =>
  rrect(x - 6, y - 14, 13, 14, 3, c) + ellipse(x + 2, y - 1, 8, 3.4, shade(c, 0.2));

export default {
  file: "cov-where-puddles-go.svg",
  w: 640,
  h: 400,
  title:
    "The sun comes out over a school playground after a rainstorm. Two students in rain jackets stand at the edge of a big puddle on the wet blacktop. On a bench in front, a glass of cold juice has tiny drops of water on the outside.",
  draw: () =>
    sky(640, 270, "day") +
    // the storm moving away on the right, the sun out on the left
    cloud(560, 70, 1.3, { dark: true }) +
    cloud(470, 40, 0.9, { dark: true }) +
    sun(96, 70, 26) +
    cloud(250, 60, 0.8, { tone: "#f8fafb" }) +
    // school building and the grass behind the playground
    ground(640, 214, 60, "grass", { seed: 3 }) +
    building(372, 236, 250, 120, { color: "#d9a58a", windows: [5, 2], roof: "flat" }) +
    tree(330, 232, 0.6, { seed: 2 }) +
    tree(28, 232, 0.66, { seed: 7 }) +
    fence(0, 640, 246, 24) +
    swings(40, 260, 130, 96) +
    slide(206, 262, 92, { color: P.gold }) +
    blacktop() +
    // drips still falling from the swing bar
    ellipse(80, 250, 1.6, 2.6, "#e3f2f8") +
    bigPuddle(300, 318) +
    // two small puddles
    ellipse(560, 292, 36, 7, "#8ec2da", 'opacity=".8"') +
    ellipse(120, 286, 26, 5, "#8ec2da", 'opacity=".75"') +
    ball(600, 276, 9, P.red) +
    // the two students at the edge of the puddle
    person(166, 336, 132, KID1) +
    boot(160, 336, P.gold) +
    boot(176, 336, P.gold) +
    person(452, 332, 128, KID2) +
    boot(446, 332, P.teal) +
    boot(462, 332, P.teal) +
    // the bench close to us with the cold juice
    nearBench(470, 396, 170) +
    juiceGlass(520, 356),
};
