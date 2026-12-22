import {
  contact,
  ellipse,
  g,
  HAIR,
  light,
  P,
  path,
  person,
  rect,
  rrect,
  SKIN,
  shade,
  stroke,
  tr,
  vgrad,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { clipboard, servingCounter, tray } from "../lib/d.mjs";
import { lightShaft, room, wallClock } from "../lib/e.mjs";
import { handAt } from "../lib/f.mjs";

// The Student News Team runs a lunch survey in a busy middle-school cafeteria. In the back, a long line of students
// with trays waits at the serving counter. In the middle, students eat at a long table with mixed lunches. In front,
// two reporters with clipboards ask a seated student a question. No chart, no numbers and no "winning" food.

const FLOOR = 236;

/** Lunch tray seen from the front on a table top at y: plate, a slice, a cup and fruit, varied by kind. */
const lunch = (x, y, kind) => {
  let b =
    ellipse(x, y + 1, 30, 4, "#1c2f4a", 'opacity=".14"') +
    rrect(x - 28, y - 7, 56, 8, 3, "#9bc4b8") +
    rect(x - 28, y - 1, 56, 2, shade("#9bc4b8", 0.25));
  const foods = {
    pizza:
      path(`M${x - 18} ${y - 7} L${x - 2} ${y - 18} L${x + 2} ${y - 7}Z`, "#f2c66a") +
      path(
        `M${x - 18} ${y - 7} L${x - 2} ${y - 18} L${x} ${y - 15} L${x - 15} ${y - 7}Z`,
        "#c8873f",
      ) +
      ellipse(x - 7, y - 11, 2, 1.4, P.red),
    taco:
      path(`M${x - 18} ${y - 7} A11 10 0 0 1 ${x + 4} ${y - 7}Z`, "#e8b45a") +
      path(`M${x - 15} ${y - 10} q5 -6 14 -1`, "none", `stroke="${P.green}" stroke-width="3"`),
    pasta:
      ellipse(x - 7, y - 9, 12, 4, "#f0d28e") +
      ellipse(x - 7, y - 11, 7, 2.6, P.red, 'opacity=".75"'),
    salad:
      ellipse(x - 7, y - 9, 12, 4, "#e9eef2") +
      ellipse(x - 10, y - 11, 4.5, 3, P.leafLight) +
      ellipse(x - 4, y - 12, 4, 2.8, P.leaf) +
      ellipse(x - 7, y - 13, 2, 1.6, P.red),
    soup:
      path(
        `M${x - 18} ${y - 13} H${x + 2} Q${x} ${y - 6} ${x - 8} ${y - 6} Q${x - 16} ${y - 6} ${x - 18} ${y - 13}Z`,
        "#e9eef2",
      ) + ellipse(x - 8, y - 13, 10, 2.2, P.orange),
  }[kind];
  b += foods;
  b +=
    rrect(x + 8, y - 18, 9, 12, 2, "#fbf6ec") +
    rect(x + 8, y - 15, 9, 4, P.blue) +
    ellipse(x + 22, y - 10, 4.5, 4, P.red);
  return g(b);
};

/** Small person with a tray in the lunch line (far away). */
const liner = (x, y, h, o, seed) => {
  const [hx, hy] = handAt(x, y, h, { pose: "carry", age: "adult", facing: -1 });
  return (
    person(x, y, h, { pose: "carry", age: "adult", facing: -1, mouth: "flat", ...o }) +
    tr(hx + 4, hy + 3, tray(0, 0, 38, { seed }), h / 100)
  );
};

const seated = (x, hip, o) => person(x, hip, 160, { pose: "sit", age: "adult", ...o });

export default {
  file: "cov-lunch-survey-results.svg",
  w: 640,
  h: 400,
  title:
    "A busy school cafeteria. Students wait in a long line at the serving counter, and others eat lunch at a long table. Two student reporters with clipboards ask a seated student a question.",
  draw: () =>
    room(640, 400, FLOOR, { wall: "#e9e2cf", floor: "tile" }) +
    wallWindow(300, 34, 92, 96, { view: "day" }) +
    wallWindow(430, 34, 92, 96, { view: "day" }) +
    lightShaft(
      [
        [300, 138],
        [522, 138],
        [600, FLOOR],
        [280, FLOOR],
      ],
      0.14,
    ) +
    wallClock(580, 70, 20, { hr: 12, min: 20 }) +
    // menu board above the counter: pictures only
    g(
      rrect(46, 34, 196, 70, 6, "#2f5245") +
        rrect(52, 40, 184, 58, 4, "#356b5a") +
        ellipse(84, 70, 18, 10, "#f2c66a", 'opacity=".9"') +
        ellipse(140, 70, 18, 10, P.leafLight, 'opacity=".9"') +
        ellipse(196, 70, 18, 10, P.orange, 'opacity=".9"'),
    ) +
    // kitchen worker behind the counter
    person(132, FLOOR - 4, 150, {
      pose: "hold",
      age: "adult",
      facing: 1,
      skin: SKIN[3],
      hair: "#e9eef2",
      hairStyle: "bun",
      top: "#fbf6ec",
      apron: P.teal,
      mouth: "smile",
    }) +
    servingCounter(36, FLOOR + 4, 210, 64) +
    // the long, slow line of students
    liner(
      266,
      FLOOR + 12,
      118,
      { skin: SKIN[0], hair: HAIR[3], hairStyle: "long", top: P.coral, bottom: "#3e4a5c" },
      2,
    ) +
    liner(
      302,
      FLOOR + 14,
      122,
      { skin: SKIN[4], hair: HAIR[0], hairStyle: "short", top: P.gold, bottom: "#2f4858" },
      3,
    ) +
    liner(
      338,
      FLOOR + 12,
      116,
      { skin: SKIN[2], hair: "#2f4858", hairStyle: "hijab", top: P.blue, bottom: "#3e4a5c" },
      4,
    ) +
    liner(
      374,
      FLOOR + 14,
      124,
      { skin: SKIN[1], hair: HAIR[1], hairStyle: "curly", top: P.green, bottom: "#2f4858" },
      5,
    ) +
    liner(
      410,
      FLOOR + 12,
      120,
      { skin: SKIN[5], hair: HAIR[0], hairStyle: "puffs", top: P.orange, bottom: "#3e4a5c" },
      6,
    ) +
    liner(
      446,
      FLOOR + 14,
      118,
      { skin: SKIN[3], hair: HAIR[2], hairStyle: "cap", top: P.teal, bottom: "#2f4858" },
      7,
    ) +
    // students eating at the long table (behind it)
    seated(64, 306, {
      facing: 1,
      skin: SKIN[2],
      hair: HAIR[0],
      hairStyle: "braid",
      top: P.gold,
      bottom: "#2f4858",
    }) +
    seated(152, 306, {
      facing: -1,
      skin: SKIN[0],
      hair: HAIR[4],
      hairStyle: "short",
      top: P.blue,
      bottom: "#3e4a5c",
      mouth: "open",
    }) +
    seated(240, 306, {
      facing: 1,
      skin: SKIN[4],
      hair: HAIR[0],
      hairStyle: "bun",
      top: P.coral,
      bottom: "#2f4858",
    }) +
    seated(332, 306, {
      facing: 1,
      skin: SKIN[3],
      hair: HAIR[1],
      hairStyle: "curly",
      top: P.tealLight,
      bottom: "#3e4a5c",
      mouth: "open",
    }) +
    g(
      rrect(10, 334, 400, 9, 3, P.wood) +
        rect(30, 343, 8, 30, P.woodDark) +
        rect(380, 343, 8, 30, P.woodDark),
    ) +
    g(
      contact(220, 372, 230, 8, 0.2) +
        rect(28, 314, 8, 58, "#5d6772") +
        rect(388, 314, 8, 58, "#5d6772") +
        path(
          "M14 290 H410 L420 314 H4Z",
          vgrad([
            [0, "#f1ede4"],
            [1, "#dcd6ca"],
          ]),
        ) +
        rect(4, 314, 416, 8, "#b9c2ca"),
    ) +
    lunch(70, 300, "pizza") +
    lunch(150, 302, "taco") +
    lunch(238, 300, "soup") +
    lunch(330, 302, "salad") +
    // the Student News Team at the end of the table
    person(476, 392, 168, {
      pose: "hold",
      age: "adult",
      facing: -1,
      skin: SKIN[3],
      hair: HAIR[0],
      hairStyle: "puffs",
      top: P.navy,
      bottom: "#3e4a5c",
      mouth: "open",
      item: tr(-4, 6, clipboard(1.05)),
    }) +
    person(566, 396, 176, {
      pose: "read",
      age: "adult",
      facing: -1,
      skin: SKIN[1],
      hair: HAIR[2],
      hairStyle: "short",
      glasses: true,
      top: P.gold,
      bottom: "#2f4858",
      backpack: P.coral,
      mouth: "smile",
      item: tr(0, 0, clipboard(1.05)),
    }) +
    rect(0, 398, 640, 2, light(P.floor, 0.1)),
};
