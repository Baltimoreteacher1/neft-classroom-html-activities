import {
  bookshelf,
  circle,
  clock,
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
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { pottedPlant } from "../lib/b.mjs";
import { lightShaft, room, seatedBack, whiteboard } from "../lib/e.mjs";

// Read-aloud vote. The teacher stands at the front of the class and holds up two books, one in each hand: on the
// left a bright graphic novel with comic panels on its cover, on the right a thick chapter book with a plain cover.
// Students sit on the rug facing her; two raise their hands to give an opinion. The class has not chosen yet.

/** Graphic novel: a colourful cover split into comic panels with small figures and a speech balloon. */
const graphicNovel = (x, y) => {
  const w = 58;
  const h = 78;
  let b = rect(x - w / 2 + 3, y - h / 2 + 4, w, h, "#1c2f4a", 'opacity=".2"');
  b += rrect(x - w / 2, y - h / 2, w, h, 2, P.gold);
  b += rect(x - w / 2, y - h / 2, 5, h, shade(P.gold, 0.3));
  const px = x - w / 2 + 8;
  const py = y - h / 2 + 7;
  // three panels
  b += rect(px, py, 44, 26, "#bfe0ee") + circle(px + 34, py + 8, 5, P.goldLight);
  b += path(
    `M${px} ${py + 26} L${px + 14} ${py + 14} L${px + 24} ${py + 22} L${px + 34} ${py + 12} L${px + 44} ${py + 26}Z`,
    P.grass,
  );
  b +=
    rect(px, py + 30, 20, 34, P.coral) +
    circle(px + 10, py + 40, 5, SKIN[1]) +
    rect(px + 6, py + 46, 8, 14, P.navy);
  b +=
    rect(px + 24, py + 30, 20, 34, P.teal) +
    circle(px + 34, py + 42, 5, SKIN[4]) +
    rect(px + 30, py + 48, 8, 12, P.gold);
  b +=
    rrect(px + 26, py + 31, 16, 8, 4, "#ffffff") +
    path(`M${px + 30} ${py + 39} l-2 4 l5 -4Z`, "#ffffff");
  b += stroke(
    `M${px} ${py}h44v64h-44Z M${px + 22} ${py + 30}v34 M${px} ${py + 28}h44`,
    "#1c2f4a",
    1.6,
    'opacity=".5"',
  );
  return g(b);
};

/** Chapter book: thick, plain cloth cover with gold rules, many pages showing at the edge. */
const chapterBook = (x, y) => {
  const w = 54;
  const h = 76;
  const d = 14; // thickness seen at the side
  let b = rect(x - w / 2 + 3, y - h / 2 + 4, w + d, h, "#1c2f4a", 'opacity=".2"');
  b += path(`M${x + w / 2} ${y - h / 2} l${d} -5 v${h} l-${d} 5Z`, "#f3ede0");
  let pages = "";
  for (let i = 1; i < 6; i++)
    pages += `M${x + w / 2 + (d / 6) * i} ${y - h / 2 - (5 / 6) * i} v${h}`;
  b += stroke(pages, "#d8ccb4", 0.8);
  b += path(`M${x - w / 2} ${y - h / 2} l${d} -5 h${w} l-${d} 5Z`, shade(P.teal, 0.1));
  b += rrect(x - w / 2, y - h / 2, w, h, 2, P.teal);
  b += rect(x - w / 2, y - h / 2, 5, h, shade(P.teal, 0.3));
  b +=
    rect(x - w / 2 + 12, y - h / 2 + 14, w - 22, 2.5, P.goldLight) +
    rect(x - w / 2 + 12, y - h / 2 + 22, w - 22, 2.5, P.goldLight);
  b += rect(x - w / 2 + 18, y + 22, w - 34, 2, P.goldLight, 'opacity=".8"');
  b += circle(x + 2, y + 2, 7, "none", `stroke="${P.goldLight}" stroke-width="1.6"`);
  return g(b);
};

/** Crossed legs on the rug under a student seen from behind, with a soft shadow. */
const lap = (x, y, h, color) => {
  const s = h / 100;
  return (
    ellipse(x, y + 4 * s, 30 * s, 7 * s, "#1c2f4a", 'opacity=".22"') +
    ellipse(x, y, 25 * s, 8 * s, color) +
    ellipse(x - 20 * s, y + 1 * s, 6 * s, 4 * s, "#2b2f36") +
    ellipse(x + 20 * s, y + 1 * s, 6 * s, 4 * s, "#2b2f36")
  );
};

/** A student seen from behind with one arm raised high. */
const handUp = (x, y, h, o, side = 1) => {
  const s = h / 100;
  const sx = x + side * 13 * s;
  const sy = y - 38 * s;
  const ex = sx + side * 6 * s;
  const ey = sy - 38 * s;
  return (
    stroke(
      `M${sx} ${sy} L${sx + side * 3 * s} ${sy - 18 * s} L${ex} ${ey}`,
      shade(o.top, 0.05),
      10 * s,
    ) +
    seatedBack(x, y, h, o) +
    circle(ex, ey - 2 * s, 4.4 * s, o.skin)
  );
};

const TEACHER = {
  age: "adult",
  skin: SKIN[2],
  hair: HAIR[1],
  hairStyle: "bun",
  top: "#2f6f8a",
  bottom: "#3e4a5c",
  pose: "cheer",
  facing: 1,
  mouth: "open",
  glasses: true,
};

const STUDENTS = [
  { x: 92, y: 372, h: 118, skin: SKIN[3], hair: HAIR[0], hairStyle: "puffs", top: P.coral },
  { x: 186, y: 352, h: 104, skin: SKIN[0], hair: HAIR[3], hairStyle: "long", top: P.blue, up: 1 },
  { x: 268, y: 384, h: 124, skin: SKIN[4], hair: HAIR[6], hairStyle: "short", top: P.gold },
  { x: 384, y: 354, h: 104, skin: SKIN[2], hair: "#2f6b7a", hairStyle: "hijab", top: P.green },
  {
    x: 470,
    y: 380,
    h: 122,
    skin: SKIN[1],
    hair: HAIR[1],
    hairStyle: "curly",
    top: P.orange,
    up: -1,
  },
  { x: 566, y: 360, h: 110, skin: SKIN[5], hair: HAIR[0], hairStyle: "bun", top: P.teal },
];

export default {
  file: "cov-choose-our-class-book.svg",
  w: 640,
  h: 400,
  title:
    "A teacher stands at the front of a classroom and holds up two books: a colorful graphic novel with comic pictures on the cover, and a thick chapter book with a plain cover. Students sit on the rug and look at the books, and two students raise their hands.",
  draw: () =>
    room(640, 400, 268, { wall: "#efe2cb", floor: "floor" }) +
    wallWindow(500, 52, 104, 120, { view: "day", curtain: P.gold }) +
    lightShaft([
      [494, 178],
      [612, 178],
      [520, 268],
      [380, 268],
    ]) +
    whiteboard(190, 54, 230, 112, { marks: false }) +
    // a few soft marks on the board, no words
    stroke("M214 84 h60M214 100 h86M214 116 h44", "#9fb3c4", 3, 'opacity=".55"') +
    stroke("M330 84 h56M330 100 h40", "#e3b3a3", 3, 'opacity=".55"') +
    clock(150, 66, 15) +
    bookshelf(20, 270, 120, 170, { seed: 4 }) +
    pottedPlant(612, 268, 0.9) +
    // the reading rug
    ellipse(330, 352, 300, 58, "#3f8a84") +
    ellipse(
      330,
      352,
      276,
      50,
      "none",
      `stroke="${light("#3f8a84", 0.35)}" stroke-width="3" stroke-dasharray="10 8"`,
    ) +
    // the teacher and the two books held up high
    person(306, 300, 172, TEACHER) +
    graphicNovel(262, 116) +
    chapterBook(350, 118) +
    circle(264, 128, 6.5, SKIN[2]) +
    circle(348, 128, 6.5, SKIN[2]) +
    contact(306, 300, 40, 6, 0.18) +
    // students on the rug, seen from behind
    STUDENTS.map(
      (s, i) =>
        lap(s.x, s.y, s.h, ["#3e4a5c", P.navy, "#2f4858"][i % 3]) +
        (s.up ? handUp(s.x, s.y, s.h, s, s.up) : seatedBack(s.x, s.y, s.h, s)),
    ).join(""),
};
