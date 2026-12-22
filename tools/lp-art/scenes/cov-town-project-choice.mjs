import {
  circle,
  cloud,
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
  tree,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { joints } from "../lib/d.mjs";
import { chairBack, plantPot, room, schoolDesk, seatedBack, wallClock } from "../lib/e.mjs";

// A class discussion about one town project. Ms. Haddad stands by the board, where two drawings are pinned:
// a crosswalk on a street and a bicycle on a path (the two options, shown side by side, neither chosen).
// Kenji and Priya stand at their desks and speak to each other; classmates listen from the front row.
// No numbers, no river, nothing that says who wants which project.

const FLOOR = 292;

/** A paper drawing pinned to the board. */
const poster = (x, y, w, h, art, tilt = 0) =>
  `<g transform="rotate(${tilt} ${x + w / 2} ${y})">${
    rect(x + 3, y + 4, w, h, "#1c2f4a", 'opacity=".12"') +
    rect(x, y, w, h, "#fffdf6") +
    art +
    circle(x + w / 2, y + 5, 4.5, P.coral) +
    circle(x + w / 2 - 1.2, y + 3.8, 1.5, light(P.coral, 0.5))
  }</g>`;

/** Option card A: a street seen from above, with crosswalk stripes and a walker. */
const crosswalkArt = (x, y, w, h) => {
  let s = rect(x + 8, y + 14, w - 16, h - 22, "#dfe9d3");
  s += rect(x + 8, y + h * 0.36, w - 16, h * 0.36, "#6c737b");
  for (let i = 0; i < 6; i++) s += rect(x + w * 0.38 + i * 9, y + h * 0.38, 5, h * 0.32, "#f6f3ea");
  s += line(
    x + 12,
    y + h * 0.54,
    x + w * 0.32,
    y + h * 0.54,
    P.yellow,
    2.4,
    'stroke-dasharray="6 5"',
  );
  s += line(
    x + w * 0.76,
    y + h * 0.54,
    x + w - 12,
    y + h * 0.54,
    P.yellow,
    2.4,
    'stroke-dasharray="6 5"',
  );
  // a little car and a walker
  s += rrect(x + 14, y + h * 0.42, 22, 12, 4, P.red) + rect(x + 20, y + h * 0.44, 9, 5, "#cfe6f2");
  s +=
    circle(x + w * 0.6, y + h * 0.27, 4, "#a86b45") +
    stroke(`M${x + w * 0.6} ${y + h * 0.3}v10m0 -6l-5 3m5 -3l5 3m-5 6l-4 6m4 -6l4 6`, P.blue, 2.4);
  // sidewalk trees
  s += circle(x + 20, y + 24, 7, P.leaf) + circle(x + w - 22, y + h - 18, 7, P.leaf);
  return s;
};

/** Option card B: a bicycle on a curving path between trees. */
const bikeArt = (x, y, w, h) => {
  let s = rect(x + 8, y + 14, w - 16, h - 22, "#dfe9d3");
  s += path(
    `M${x + 8} ${y + h * 0.78} C${x + w * 0.35} ${y + h * 0.6} ${x + w * 0.55} ${y + h * 0.82} ${x + w - 8} ${y + h * 0.56} L${x + w - 8} ${y + h * 0.72} C${x + w * 0.55} ${y + h * 0.96} ${x + w * 0.35} ${y + h * 0.76} ${x + 8} ${y + h * 0.92}Z`,
    "#d9c49c",
  );
  for (const [tx, ty] of [
    [0.2, 0.36],
    [0.78, 0.3],
    [0.5, 0.26],
  ])
    s +=
      rect(x + w * tx - 1.5, y + h * ty, 3, 10, P.bark) +
      circle(x + w * tx, y + h * ty - 2, 8, P.leaf);
  const bx = x + w * 0.46;
  const by = y + h * 0.66;
  s += circle(bx - 13, by, 8, "none", `stroke="${P.ink}" stroke-width="2.2"`);
  s += circle(bx + 13, by, 8, "none", `stroke="${P.ink}" stroke-width="2.2"`);
  s += stroke(
    `M${bx - 13} ${by} L${bx - 3} ${by - 12} L${bx + 9} ${by - 12} L${bx + 13} ${by} M${bx - 3} ${by - 12} L${bx} ${by} L${bx + 9} ${by - 12} M${bx - 5} ${by - 15} h6 M${bx + 9} ${by - 12} l-2 -5 h5`,
    P.teal,
    2.6,
  );
  return s;
};

/** The town seen through the window: rooftops, trees and a street. */
const windowView = (x, y, w, h) => {
  let s = rect(
    x,
    y,
    w,
    h,
    vgrad([
      [0, P.skyTop],
      [0.7, P.sky],
      [1, P.skyLow],
    ]),
  );
  s += cloud(x + w * 0.3, y + 26, 0.42) + cloud(x + w * 0.8, y + 18, 0.3);
  s += path(
    `M${x} ${y + h * 0.62} Q${x + w * 0.3} ${y + h * 0.48} ${x + w * 0.6} ${y + h * 0.58} T${x + w} ${y + h * 0.52} V${y + h} H${x}Z`,
    "#a9c99a",
  );
  const roofs = [
    [0.06, 0.6, 34, 26, "#e9d7bd", P.coral],
    [0.3, 0.55, 40, 36, "#f2e4cc", P.brick],
    [0.56, 0.62, 30, 22, "#dbe4e7", P.navy],
    [0.74, 0.5, 44, 44, "#e7c9a6", "#a0523d"],
  ];
  for (const [rx, ry, rw, rh, wall, roof] of roofs) {
    const bx = x + w * rx;
    const by = y + h * ry;
    s +=
      rect(bx, by, rw, rh + 20, wall) +
      path(`M${bx - 3} ${by} L${bx + rw / 2} ${by - rw * 0.4} L${bx + rw + 3} ${by}Z`, roof);
    s +=
      rect(bx + rw * 0.2, by + 8, 7, 7, "#9fc6d8") + rect(bx + rw * 0.6, by + 8, 7, 7, "#9fc6d8");
  }
  s +=
    circle(x + w * 0.24, y + h * 0.74, 12, P.leaf) +
    circle(x + w * 0.9, y + h * 0.76, 14, P.leafDark);
  s += rect(x, y + h * 0.84, w, h * 0.16, "#8d939a") + rect(x, y + h * 0.84, w, 2, "#c9c6bd");
  s +=
    rrect(x + w * 0.18, y + h * 0.87, 20, 9, 3, P.gold) +
    rrect(x + w * 0.62, y + h * 0.88, 22, 9, 3, P.blue);
  return s;
};

const teacher = {
  pose: "point",
  age: "adult",
  skin: SKIN[2],
  hair: P.teal,
  hairStyle: "hijab",
  top: P.gold,
  bottom: P.navy,
  skirt: true,
  mouth: "smile",
};
const kenji = {
  pose: "hold",
  skin: SKIN[0],
  hair: HAIR[6],
  hairStyle: "short",
  top: P.blue,
  bottom: "#3e4a5c",
  mouth: "open",
  facing: 1,
};
const priya = {
  pose: "reach",
  skin: SKIN[3],
  hair: HAIR[0],
  hairStyle: "braid",
  top: P.coral,
  bottom: P.navy,
  facing: -1,
  mouth: "smile",
};

const notes = (x, y) =>
  `<g transform="translate(${x} ${y}) rotate(-12)">${rect(-11, -14, 22, 28, "#ffffff", 'rx="2"')}${stroke("M-7 -8h14M-7 -3h14M-7 2h10M-7 7h12", "#9aa7b4", 1.3)}</g>`;

const draw = () => {
  let s = room(640, 400, FLOOR, { wall: "#efe2cb", floor: "floor" });
  // window with the town
  s += rect(452, 40, 160, 150, "#fbf6ec") + windowView(460, 48, 144, 134);
  s += line(532, 48, 532, 182, "#fbf6ec", 5) + rect(446, 188, 172, 9, shade("#fbf6ec", 0.1));
  s +=
    path("M452 36 h18 q-8 80 4 160 h-22Z", P.teal) + path("M612 36 h-18 q8 80 -4 160 h22Z", P.teal);
  s += plantPot(486, 192, 0.42) + plantPot(584, 192, 0.36, { pot: P.teal });
  s += path("M452 196 L612 196 L660 292 L420 292Z", "#fff3d6", 'opacity=".18"');
  // board with the two option drawings
  s += rect(112, 46, 300, 164, "#1c2f4a", 'opacity=".1"');
  s +=
    rect(104, 40, 300, 164, "#a9b2bb") +
    rect(
      110,
      46,
      288,
      152,
      vgrad([
        [0, "#ffffff"],
        [1, "#eef2f4"],
      ]),
    );
  s += path("M290 46 L330 46 L270 198 L230 198Z", "#ffffff", 'opacity=".55"');
  s +=
    rrect(124, 204, 260, 6, 2, "#7f8994") +
    rrect(180, 200, 16, 4, 2, P.blue) +
    rrect(200, 200, 16, 4, 2, P.coral);
  s += poster(132, 66, 112, 104, crosswalkArt(132, 66, 112, 104), -2);
  s += poster(266, 64, 112, 106, bikeArt(266, 64, 112, 106), 2);
  // marker swoosh between the cards
  s += stroke("M250 178 q6 -8 12 0", P.teal, 2.6);
  s += wallClock(46, 72, 20, { hr: 9, min: 5 });
  // teacher at the board
  const tJ = joints(78, 330, 168, teacher);
  s += person(78, 330, 168, teacher);
  void tJ;
  // Kenji's desk and chair (left), Priya's desk and chair (right)
  s += chairBack(176, 324, { color: P.teal });
  s +=
    schoolDesk(150, 330, 86) +
    rect(166, 278, 26, 18, P.gold, 'rx="2"') +
    rect(198, 280, 22, 4, P.coral);
  s += chairBack(560, 324, { color: P.green });
  s +=
    schoolDesk(508, 330, 86) +
    rect(522, 280, 30, 4, P.blue) +
    rect(560, 276, 20, 22, "#ffffff", 'rx="2"');
  // Kenji speaks, holding his notes; Priya raises her hand to answer
  const kJ = joints(266, 336, 124, kenji);
  s += person(266, 336, 124, kenji) + notes(kJ.hand[0] + 4, kJ.hand[1] - 6);
  s += person(462, 336, 122, priya);
  // Kenji is speaking (sound marks, no words)
  s += stroke("M296 236 q5 -7 0 -14M304 240 q8 -11 0 -22", P.navy, 2.6, 'opacity=".5"');
  // front row of classmates listening, seen from behind
  s += schoolDesk(34, 402, 150, 34, { depth: 8 });
  s += seatedBack(110, 430, 150, {
    skin: SKIN[4],
    hair: HAIR[0],
    hairStyle: "curly",
    top: P.green,
  });
  s += seatedBack(338, 438, 148, { skin: SKIN[1], hair: HAIR[3], hairStyle: "long", top: P.gold });
  s += seatedBack(560, 432, 152, {
    skin: SKIN[5],
    hair: HAIR[0],
    hairStyle: "puffs",
    top: P.teal,
    lean: 2,
  });
  // light on the floor
  s += ellipse(360, 352, 210, 22, "#fff3d6", 'opacity=".16"');
  return g(s);
};

export default {
  file: "cov-town-project-choice.svg",
  w: 640,
  h: 400,
  title:
    "A class discussion. A teacher stands by the board, where two drawings are pinned: a street with a crosswalk and a bike on a path. Two students stand at their desks and talk to each other while classmates listen.",
  draw,
};
