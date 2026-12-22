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
  kid,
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
  stroke,
  sun,
  tr,
  tree,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";

// Recess. Out on the blacktop a few children play with the only balls and a jump rope, while many others stand
// around with nothing to do. In front, a fourth grader sits on a bench with a clipboard, pencil in hand, starting
// a letter: the paper shows only a greeting line and blank lines, so nothing is written for the student.

/** Blacktop yard with a painted four-square and a curving court line. */
const yard = () => {
  let s = rect(
    0,
    248,
    640,
    152,
    vgrad([
      [0, "#9aa1a7"],
      [1, "#7f878e"],
    ]),
  );
  s += stroke("M60 300 h80 v40 h-80Z M100 300 v40 M60 320 h80", "#f2e6b8", 2.4, 'opacity=".6"');
  s += stroke("M300 248 Q340 300 460 312", "#f2e6b8", 2.4, 'opacity=".45"');
  return s;
};

/** A child skipping rope: feet off the ground, the rope swinging around. */
const jumper = (x, y, h, o) => {
  const s = h / 100;
  const lift = 12 * s;
  const L = [x - 21.9 * s, y - lift - 95 * s];
  const R = [x + 21.9 * s, y - lift - 95 * s];
  return (
    contact(x, y, h * 0.16, h * 0.035, 0.22) +
    stroke(
      `M${L[0]} ${L[1]} C${x - 46 * s} ${y + 14 * s} ${x + 46 * s} ${y + 14 * s} ${R[0]} ${R[1]}`,
      P.coral,
      2.4,
    ) +
    person(x, y - lift, h, { ...o, pose: "cheer", mouth: "open" }).replace(/^<ellipse[^>]*>/, "")
  );
};

/** The clipboard on the writer's lap: a sheet with a short greeting line and empty ruled lines. */
const clipboard = (x, y) => {
  let b = rrect(-30, -24, 60, 46, 4, P.woodDark) + rrect(-27, -21, 54, 41, 2, "#fdfbf6");
  b += rrect(-10, -27, 20, 7, 2, "#8c98a3");
  b += line(-21, -12, -2, -12, P.navy, 2.4); // the greeting has been started
  let d = "";
  for (let i = 0; i < 5; i++) d += `M-21 ${-4 + i * 5}h42`;
  b += stroke(d, "#b8c9d6", 1.1);
  return `<g transform="translate(${x} ${y}) rotate(12)">${b}</g>`;
};

/** A pencil held in the writing hand. */
const pencil = (x, y) =>
  `<g transform="translate(${x} ${y}) rotate(-50)">${rrect(-2.6, -20, 5.2, 22, 1, P.gold)}${rect(-2.6, -23, 5.2, 4, P.coral)}${path("M-2.6 2 L2.6 2 L0 7Z", "#f0d6b0")}${circle(0, 6.4, 0.9, P.ink)}</g>`;

/** The wooden bench the writer sits on. */
const seat = (x, y, w) =>
  g(
    contact(x + w / 2, y + 2, w * 0.52, 5, 0.25) +
      rect(x + 12, y - 26, 7, 28, "#2f3b4a") +
      rect(x + w - 19, y - 26, 7, 28, "#2f3b4a") +
      rrect(x, y - 32, w, 10, 3, P.wood) +
      rect(x, y - 24, w, 3, shade(P.wood, 0.3)) +
      rrect(x, y - 68, w, 9, 3, P.wood) +
      rrect(x, y - 52, w, 9, 3, shade(P.wood, 0.06)) +
      rect(x + 14, y - 68, 5, 38, "#2f3b4a") +
      rect(x + w - 19, y - 68, 5, 38, "#2f3b4a"),
  );

const WRITER = {
  skin: SKIN[3],
  hair: HAIR[0],
  hairStyle: "short",
  top: P.teal,
  bottom: P.navy,
  pose: "sit",
  facing: 1,
  mouth: "flat",
};

/** Children standing around with nothing to play with. */
const IDLE = [
  [214, 286, 74, 0, -1, "flat"],
  [246, 290, 76, 3, -1, "flat"],
  [372, 282, 70, 5, -1, "flat"],
  [404, 286, 72, 2, 1, "smile"],
  [520, 280, 70, 6, -1, "flat"],
];

export default {
  file: "cov-letter-about-recess.svg",
  w: 640,
  h: 400,
  title:
    "Recess on a school blacktop. A few children play with a ball and a jump rope, while many others stand around with nothing to play with. In front, a student sits on a bench with a clipboard and a pencil, starting to write a letter.",
  draw: () =>
    sky(640, 260, "day") +
    sun(80, 58, 22) +
    cloud(250, 52, 0.7, { tone: "#f8fafb" }) +
    cloud(520, 72, 0.9, { tone: "#f4f7f9" }) +
    ground(640, 222, 40, "grass", { seed: 6 }) +
    building(330, 236, 300, 140, { color: "#e3b48f", windows: [5, 2], roof: "flat", door: true }) +
    tree(300, 236, 0.62, { seed: 3 }) +
    tree(44, 238, 0.7, { seed: 8 }) +
    fence(0, 640, 252, 22) +
    yard() +
    // the few children who have something to play with
    person(100, 302, 84, kid(1, { pose: "kick", facing: 1, mouth: "open" })) +
    ball(146, 294, 8, P.white) +
    person(318, 296, 76, kid(4, { pose: "run", facing: -1, mouth: "open" })) +
    ball(286, 268, 7, P.red) +
    jumper(468, 296, 78, kid(2, {})) +
    // everyone else waiting
    IDLE.map(([x, y, h, i, facing, mouth]) => person(x, y, h, kid(i, { facing, mouth }))).join("") +
    person(574, 290, 74, kid(0, { facing: -1, mouth: "flat", pose: "think" })) +
    // the writer close to us
    seat(380, 392, 210) +
    person(450, 360, 128, WRITER) +
    clipboard(496, 352) +
    pencil(506, 350),
};
