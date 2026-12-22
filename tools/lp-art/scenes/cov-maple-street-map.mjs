import {
  bench,
  building,
  circle,
  cloud,
  ellipse,
  fence,
  g,
  HAIR,
  haze,
  house,
  kid,
  light,
  line,
  P,
  path,
  person,
  rect,
  road,
  rrect,
  SKIN,
  shade,
  sky,
  stroke,
  swings,
  tag,
  tree,
} from "../../../access-practice-lab/src/art/kit.js";
import { joints } from "../lib/d.mjs";

// Maple Street from the houses' side. Across the street: the school, the park, Elm Street going away, and the
// store on the corner. On the near sidewalk a new student and a friend look at a paper map. Children wait at the curb
// by the school and a shopper waits by the store. No crosswalk is painted yet: the speaking task asks where one
// should go, so the picture does not choose.

const FAR = 214; // far sidewalk / building base
const ROAD = 232;
const ROAD_H = 70;
const NEAR = ROAD + ROAD_H + 6;

const car = (x, y, color, facing = 1) =>
  `<g transform="translate(${x} ${y}) scale(${facing} 1)">${
    ellipse(0, 2, 46, 6, "#1c2f4a", 'opacity=".22"') +
    rrect(-44, -24, 88, 20, 8, color) +
    path("M-26 -24 Q-20 -42 -4 -42 H16 Q28 -42 34 -24Z", color) +
    path("M-20 -25 Q-16 -37 -4 -37 H4 V-25Z", "#cfe6f2") +
    path("M8 -25 V-37 H15 Q24 -37 28 -25Z", "#cfe6f2") +
    rect(-44, -16, 88, 4, shade(color, 0.2)) +
    circle(-26, -4, 9, "#2b2f36") +
    circle(-26, -4, 4, "#9aa3ad") +
    circle(26, -4, 9, "#2b2f36") +
    circle(26, -4, 4, "#9aa3ad") +
    rrect(38, -20, 6, 5, 2, P.goldLight)
  }</g>`;

/** A paper map held open between two hands. */
const paperMap = (x, y) =>
  `<g transform="translate(${x} ${y}) rotate(-6)">${
    rect(-30, -20, 60, 40, "#fbf6ec") +
    rect(-30, -20, 20, 40, "#f1e8d6") +
    rect(10, -20, 20, 40, "#f1e8d6") +
    rect(-30, -4, 60, 7, "#c9c6bd") +
    rect(4, -20, 6, 40, "#c9c6bd") +
    rect(-24, -16, 12, 9, P.coral) +
    rect(-8, 8, 12, 9, P.green) +
    rect(16, 8, 10, 9, P.gold) +
    rect(-24, 8, 10, 9, P.blue)
  }</g>`;

const draw = () => {
  let s = sky(640, FAR, "morning") + cloud(120, 46, 0.6) + cloud(520, 34, 0.75);
  // distant trees and rooftops
  for (const [x, y, sc] of [
    [40, 176, 0.5],
    [330, 170, 0.45],
    [600, 172, 0.5],
  ])
    s += tree(x, y, sc, { tone: haze(P.leaf, 0.35) });
  // the school (left)
  s += building(18, FAR, 190, 132, {
    color: "#c96f52",
    windows: [4, 2],
    door: true,
    sign: "School",
    roof: "flat",
  });
  s +=
    line(196, FAR - 132, 196, FAR - 170, "#6b7480", 2.4) +
    path(`M196 ${FAR - 170} h22 l-4 7 l4 7 h-22Z`, P.blue);
  // the park (middle): trees, swings, a bench and a low fence
  s += rect(214, FAR - 20, 156, 20, P.grass);
  s +=
    tree(244, FAR - 6, 0.62, { seed: 3 }) + tree(346, FAR - 4, 0.7, { seed: 8, tone: "#4a8a58" });
  s += swings(280, FAR - 4, 80, 70) + bench(218, FAR + 2, 44);
  s += fence(214, 370, FAR + 2, 20);
  // Elm Street running away between the park and the store
  s += path(`M376 ${ROAD} L404 ${FAR - 52} H432 L470 ${ROAD}Z`, "#757b83");
  s +=
    path(`M370 ${ROAD} L400 ${FAR - 52} H404 L376 ${ROAD}Z`, "#d9d5cc") +
    path(`M470 ${ROAD} L432 ${FAR - 52} H436 L478 ${ROAD}Z`, "#d9d5cc");
  s += stroke(`M418 ${FAR - 48} L421 ${FAR - 30}M423 ${FAR - 16} L426 ${FAR + 6}`, "#f3dd8a", 2.4);
  // the store on the corner (right)
  s += building(478, FAR, 162, 120, {
    color: "#e7c9a6",
    windows: [3, 1],
    door: true,
    sign: "Store",
    awning: P.teal,
  });
  s += rect(484, FAR - 48, 40, 40, "#cfe6f2") + rect(596, FAR - 48, 36, 40, "#cfe6f2");
  // far sidewalk
  s += rect(0, FAR, 640, ROAD - FAR, "#ddd8cf") + rect(0, FAR, 640, 3, "#c4bfb5");
  // Maple Street
  s +=
    road(640, ROAD, ROAD_H, { dashes: true, curb: false }) + rect(0, ROAD - 2, 640, 3, "#a8a49b");
  s += car(270, ROAD + 30, P.red, 1) + car(560, ROAD + 62, P.blue, -1);
  // street sign on the corner of Maple and Elm
  s += line(474, ROAD - 2, 474, ROAD - 94, "#5d6772", 3.4) + rect(472, ROAD - 6, 6, 4, "#5d6772");
  s += tag(474, ROAD - 86, "Maple St", {
    size: 11,
    fill: P.green,
    ink: "#ffffff",
    edge: shade(P.green, 0.4),
  });
  s += tag(474, ROAD - 66, "Elm St", {
    size: 11,
    fill: P.green,
    ink: "#ffffff",
    edge: shade(P.green, 0.4),
  });
  // people waiting at the far curb
  s += person(150, ROAD - 2, 46, kid(0, { pose: "stand", backpack: P.gold }));
  s += person(166, ROAD - 2, 43, kid(3, { pose: "stand", backpack: P.teal }));
  s += person(132, ROAD - 2, 66, {
    age: "adult",
    skin: SKIN[3],
    hair: HAIR[0],
    hairStyle: "short",
    top: P.navy,
    bottom: "#3e4a5c",
    facing: 1,
  });
  s += person(556, ROAD - 2, 66, {
    age: "adult",
    skin: SKIN[1],
    hair: HAIR[2],
    hairStyle: "bun",
    top: P.coral,
    bottom: P.navy,
    facing: -1,
    pose: "hold",
    item: rrect(-8, -2, 16, 15, 3, P.teal),
  });
  // near sidewalk and the front yards of the houses
  s += rect(0, NEAR - 6, 640, 6, "#c4bfb5") + rect(0, NEAR, 640, 400 - NEAR, "#e3ded5");
  for (let x = 0; x < 640; x += 58) s += line(x, NEAR, x - 30, 400, "#cdc7bc", 1.4);
  s +=
    house(-40, 420, 150, 80, { roof: P.coral, door: P.teal }) +
    house(520, 420, 150, 80, { color: "#dfe7ea", roof: P.navy, door: P.gold });
  s += ellipse(170, 398, 70, 16, P.grass) + tree(170, 398, 0.42, { kind: "bush", seed: 2 });
  // the new student and a friend with the map
  const friend = kid(4, { pose: "hold", facing: 1, skirt: false });
  const fJ = joints(300, 392, 118, friend);
  s += person(300, 392, 118, friend);
  s += person(
    372,
    394,
    120,
    kid(2, {
      pose: "point",
      facing: -1,
      backpack: P.coral,
      skirt: false,
      hairStyle: "braid",
      top: P.teal,
    }),
  );
  s += paperMap(fJ.hand[0] + 6, fJ.hand[1] - 10);
  void light;
  return g(s);
};

export default {
  file: "cov-maple-street-map.svg",
  w: 640,
  h: 400,
  title:
    "Maple Street. Across the street are a school, a park with swings and trees, and a store on the corner of Elm Street. Children and grown-ups wait on the sidewalk. In front, two students look at a paper map of the neighborhood.",
  draw,
};
