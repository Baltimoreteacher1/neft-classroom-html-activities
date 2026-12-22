import {
  building,
  circle,
  cloud,
  contact,
  ellipse,
  g,
  HAIR,
  haze,
  hills,
  house,
  light,
  P,
  path,
  person,
  rect,
  rng,
  road,
  rrect,
  SKIN,
  shade,
  sky,
  stroke,
  tag,
  tree,
  tuft,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { busStopSign } from "../lib/d.mjs";

// Cover for "Choosing a site for the center": a town on the day two lots are marked for a new community center.
// LEFT: downtown, with stores, a bus stop and an empty fenced lot marked "Site 1". RIGHT: the edge of town, with
// new houses, a park and a grassy lot marked "Site 2". On the sidewalk a student with a clipboard and a town
// council member look between them. Both sites get equal space, so the picture takes no side.

const WALK = 300; // back edge of the near sidewalk / foot of the far buildings

/** A stake sign marking a site; post foot at (x, y). */
const siteSign = (x, y, label, color) =>
  g(
    contact(x, y, 12, 3, 0.22) +
      rect(x - 3, y - 62, 6, 62, P.woodDark) +
      rect(x - 3, y - 62, 2, 62, light(P.wood, 0.1)) +
      rrect(x - 36, y - 92, 72, 32, 5, color) +
      tag(x, y - 76, label, { size: 15, fill: color, ink: "#fbf6ec", edge: color, pad: 4 }) +
      path(`M${x - 34} ${y - 66} h68`, "none", `stroke="${shade(color, 0.3)}" stroke-width="2"`),
  );

/** Empty city lot: packed dirt with a low wire fence along the front; x0..x1, front edge at y. */
const cityLot = (x0, x1, y, top) => {
  const R = rng(5);
  let s = path(
    `M${x0} ${y} L${x0 + 10} ${top} H${x1 - 10} L${x1} ${y}Z`,
    vgrad([
      [0, "#c9ad84"],
      [1, "#b39469"],
    ]),
  );
  for (let i = 0; i < 16; i++)
    s += ellipse(
      x0 + 16 + R() * (x1 - x0 - 32),
      top + 6 + R() * (y - top - 10),
      2.4 + R() * 2,
      1.4,
      "#9c7f58",
      'opacity=".6"',
    );
  s += tuft(x0 + 22, y - 4, 0.6) + tuft(x1 - 30, top + 10, 0.5);
  let d = "";
  for (let x = x0 + 4; x <= x1 - 4; x += 20) d += `M${x} ${y}v-24`;
  s +=
    stroke(d, "#7f8994", 2.4) +
    stroke(`M${x0 + 4} ${y - 22}H${x1 - 4}M${x0 + 4} ${y - 10}H${x1 - 4}`, "#9aa4ae", 1.4);
  return g(s);
};

/** A bus shelter with a bench; ground at y. */
const shelter = (x, y) =>
  g(
    contact(x + 40, y, 50, 5, 0.2) +
      rect(x, y - 78, 4, 78, "#7f8994") +
      rect(x + 76, y - 78, 4, 78, "#7f8994") +
      rrect(x - 6, y - 84, 92, 8, 3, P.teal) +
      rect(x + 4, y - 74, 72, 48, "#d6ebf2", 'opacity=".55"') +
      rrect(x + 10, y - 26, 60, 6, 2, P.wood) +
      rect(x + 14, y - 20, 4, 20, "#5d6772") +
      rect(x + 62, y - 20, 4, 20, "#5d6772"),
  );

/** Small round park tree with a bench beneath, for the park on the right. */
const parkBench = (x, y) =>
  g(
    contact(x + 26, y, 30, 4, 0.2) +
      rrect(x, y - 16, 52, 5, 2, P.wood) +
      rrect(x, y - 26, 52, 5, 2, P.wood) +
      rect(x + 6, y - 12, 3, 12, P.ink) +
      rect(x + 43, y - 12, 3, 12, P.ink),
  );

const kidO = { pose: "hold", facing: 1, age: "adult" };
const clipboard = `<g transform="scale(.6)">${rrect(-14, -34, 28, 38, 3, P.wood)}${rect(-11, -30, 22, 30, "#fffdf7")}${rrect(-6, -37, 12, 6, 2, "#8b96a1")}${stroke("M-7 -22h14M-7 -16h10M-7 -10h14", "#9fb3c4", 1.6)}</g>`;

export default {
  file: "cov-community-center-site.svg",
  w: 640,
  h: 400,
  title:
    "A town with two empty lots marked for a new community center. On the left, Site 1 is downtown between stores, near a bus stop. On the right, Site 2 is at the edge of town, near new houses and a park. A student with a clipboard and a town council member stand on the sidewalk between them.",
  draw: () =>
    sky(640, 300, "day") +
    cloud(90, 44, 0.75) +
    cloud(420, 30, 0.6, { tone: "#f4f7f9" }) +
    cloud(580, 60, 0.7) +
    hills(640, 200, { color: P.grass, far: 0.55, seed: 3, amp: 22 }) +
    // RIGHT: edge of town rises in green; houses and park
    path(
      "M300 300 C360 236 450 214 640 206 V300Z",
      vgrad([
        [0, P.grassLight],
        [1, P.grass],
      ]),
    ) +
    house(420, 236, 70, 52, { color: "#f4efe6", roof: P.teal, door: P.coral }) +
    house(510, 228, 74, 54, { color: "#f1e4cf", roof: P.coral, door: P.teal }) +
    house(590, 226, 62, 50, { color: "#e3eef0", roof: P.navy, door: P.gold }) +
    tree(372, 290, 0.5, { seed: 7, tone: "#5a9a62" }) +
    tree(612, 296, 0.56, { seed: 3 }) +
    parkBench(536, 296) +
    tree(574, 300, 0.42, { seed: 9, tone: "#4a8a58" }) +
    // the grassy lot at the town edge, with its sign
    path("M408 300 L420 262 H520 L512 300Z", P.grassLight, 'opacity=".9"') +
    stroke("M420 262 L408 300M520 262 L512 300", "#e9e2d0", 2, 'stroke-dasharray="5 5"') +
    siteSign(470, 296, "Site 2", P.teal) +
    // LEFT: downtown block
    building(0, WALK, 92, 196, { color: P.brick, windows: [2, 4], awning: P.gold }) +
    building(92, WALK, 74, 160, { color: "#d9a066", windows: [2, 3], awning: P.teal }) +
    cityLot(166, 262, WALK, 250) +
    building(262, WALK, 52, 138, { color: "#9fb7c0", windows: [1, 3], door: false }) +
    siteSign(214, 292, "Site 1", P.coral) +
    // near sidewalk, road and curb
    rect(
      0,
      WALK,
      640,
      28,
      vgrad([
        [0, "#ddd9d0"],
        [1, "#cfcac0"],
      ]),
    ) +
    road(640, 334, 40, { dashes: true, curb: true }) +
    rect(0, 380, 640, 20, "#d9d5cc") +
    shelter(20, 330) +
    busStopSign(116, 330, 120) +
    // a woman waiting at the bus stop
    person(58, 306, 118, {
      pose: "sit",
      age: "elder",
      skin: SKIN[1],
      hair: HAIR[5],
      hairStyle: "bun",
      top: P.coral,
      bottom: "#4e5d6c",
      skirt: true,
    }) +
    // a family walking near the park
    person(604, 328, 124, {
      pose: "walk",
      facing: -1,
      age: "adult",
      skin: SKIN[4],
      hair: HAIR[0],
      hairStyle: "short",
      top: P.gold,
      bottom: P.navy,
    }) +
    person(574, 328, 84, {
      pose: "walk",
      facing: -1,
      age: "child",
      skin: SKIN[4],
      hair: HAIR[0],
      hairStyle: "puffs",
      top: P.coral,
      bottom: "#3e4a5c",
    }) +
    // the student and the council member, between the two sites
    person(300, 328, 142, {
      pose: "point",
      facing: -1,
      age: "adult",
      skin: SKIN[2],
      hair: HAIR[0],
      hairStyle: "short",
      beard: "#2a1d17",
      glasses: true,
      top: "#e9dcc2",
      coat: P.navy,
      bottom: "#3e4a5c",
    }) +
    person(344, 329, 130, {
      ...kidO,
      skin: SKIN[3],
      hair: "#2f6b7a",
      hairStyle: "hijab",
      top: P.gold,
      bottom: P.navy,
      backpack: P.coral,
      item: clipboard,
    }),
};
