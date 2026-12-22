import {
  building,
  circle,
  cloud,
  fence,
  ground,
  HAIR,
  haze,
  hills,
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
  sun,
  tr,
  tree,
} from "../../../access-practice-lab/src/art/kit.js";
import { busStopSign, cityBus } from "../lib/d.mjs";

// Cover for "Two ways to get to school". A sunny morning street. Jada and Leo have just left the same apartment
// building on the left: Jada walks along the sidewalk with her backpack, and Leo rides his bike in the bike lane.
// Their school stands on a hill in the distance. At the right there is a bus stop, and a city bus waits far down
// the street (the bus comes into task 2). Both students are mid-trip; nothing shows who arrives first.

const FAR = 236; // far sidewalk
const ROAD = 248;
const ROAD_H = 76;
const NEAR = ROAD + ROAD_H + 6; // near sidewalk top

/** Bicycle, ground at y, back wheel centre at x; returns svg and seat/bar points. */
function bike(x, y, s = 1, color = P.coral) {
  const r = 21 * s;
  const fx = x + 66 * s;
  const cy = y - r;
  const seat = [x + 18 * s, y - 56 * s];
  const bar = [x + 54 * s, y - 62 * s];
  const crank = [x + 30 * s, cy];
  const wheel = (wx) =>
    circle(wx, cy, r, "none", `stroke="#2b2f36" stroke-width="${4 * s}"`) +
    circle(wx, cy, r - 3 * s, "none", `stroke="#9aa3ad" stroke-width="${1 * s}"`) +
    stroke(
      `M${wx - r + 4} ${cy}H${wx + r - 4}M${wx} ${cy - r + 4}V${cy + r - 4}`,
      "#c9ced4",
      0.8 * s,
    ) +
    circle(wx, cy, 2.6 * s, "#6b7480");
  let b =
    path(`M${x} ${y + 1} h${66 * s}`, "none") +
    `<ellipse cx="${x + 33 * s}" cy="${y}" rx="${50 * s}" ry="${5 * s}" fill="#1c2f4a" opacity=".22"/>`;
  b += wheel(x) + wheel(fx);
  b += stroke(
    `M${x} ${cy} L${crank[0]} ${crank[1]} L${seat[0] + 2} ${seat[1] + 6} Z M${crank[0]} ${crank[1]} L${bar[0] - 4} ${bar[1] + 8} L${seat[0] + 2} ${seat[1] + 6} M${bar[0] - 4} ${bar[1] + 8} L${fx} ${cy}`,
    color,
    4 * s,
  );
  b +=
    line(bar[0] - 4, bar[1] + 8, bar[0], bar[1], "#4e5d6c", 3 * s) +
    line(bar[0] - 6, bar[1], bar[0] + 6, bar[1] - 2, "#2b2f36", 3 * s);
  b += rrect(seat[0] - 9 * s, seat[1] - 2 * s, 18 * s, 5 * s, 2, "#2b2f36");
  b +=
    circle(crank[0], crank[1], 5 * s, "#6b7480") +
    line(crank[0], crank[1], crank[0] + 8 * s, crank[1] + 7 * s, "#2b2f36", 2.4 * s);
  return { svg: b, seat, bar };
}

/** Helmet over a kit person's head (adult proportions). */
function helmet(x, y, h, color) {
  const s = h / 100;
  const hy = y + (-100 + 10.2) * s;
  const r = 10.2 * s;
  return (
    path(
      `M${x - r * 1.15} ${hy + r * 0.05} A${r * 1.15} ${r * 1.2} 0 0 1 ${x + r * 1.2} ${hy - r * 0.05} Q${x + r * 1.35} ${hy + r * 0.2} ${x + r * 1.1} ${hy + r * 0.2} H${x - r * 1.15}Z`,
      color,
    ) +
    path(
      `M${x - r * 0.4} ${hy - r * 1.05} Q${x + r * 0.3} ${hy - r * 1.25} ${x + r * 0.9} ${hy - r * 0.6}`,
      "none",
      `stroke="${light(color, 0.4)}" stroke-width="${r * 0.18}"`,
    )
  );
}

/** The school far away on the hill, with a flagpole. */
function school(x, y) {
  let b = building(x, y, 150, 62, {
    color: haze(P.brick, 0.42),
    windows: [5, 1],
    door: true,
    trim: haze(P.ivory, 0.2),
  });
  b +=
    path(`M${x + 50} ${y - 62} h50 v-16 h-50Z`, haze(P.brick, 0.48)) +
    circle(x + 75, y - 70, 6, haze(P.ivory, 0.1)) +
    line(x + 75, y - 70, x + 75, y - 74, P.ink, 1.2);
  b +=
    line(x + 170, y, x + 170, y - 84, "#7d8893", 2) +
    path(`M${x + 171} ${y - 84} l20 5 l-20 5Z`, P.coral);
  return b;
}

export default {
  file: "cov-two-ways-to-school.svg",
  w: 640,
  h: 400,
  title:
    "A sunny morning street. Jada walks on the sidewalk with her backpack, and Leo rides his bike in the bike lane. Both left the same apartment building, and their school is on a hill in the distance. A bus stop is nearby, and a city bus waits down the street.",
  draw() {
    let s = sky(640, ROAD, "morning");
    s +=
      sun(84, 58, 20) +
      cloud(300, 46, 0.7, { tone: "#fdf8ee" }) +
      cloud(520, 30, 0.55, { tone: "#f8f4ea" });
    s += hills(640, 196, { color: P.grass, far: 0.45, seed: 5, amp: 30 });
    // school on the hill, path leading to it
    s += path("M380 206 Q470 170 600 186 L640 200 V236 H380Z", haze(P.grass, 0.18));
    s += school(452, 192);
    s +=
      tree(420, 214, 0.36, { seed: 2, tone: haze(P.leaf, 0.3) }) +
      tree(626, 210, 0.4, { seed: 4, tone: haze(P.leaf, 0.3) });
    // far side of the street: low houses and trees
    s += rect(0, 214, 640, 24, haze(P.grassLight, 0.15));
    s += fence(170, 370, 232, 22, haze("#f4efe6", 0.2));
    s +=
      tree(240, 230, 0.44, { seed: 6, tone: haze(P.leaf, 0.15) }) +
      tree(340, 228, 0.4, { seed: 9, tone: haze(P.leaf, 0.15) });
    s += rect(0, FAR - 2, 640, 12, "#d9d5cc");
    // the bus, far down the street on the right, waiting
    // apartment building, where both students live
    // street with a green bike lane on the near side
    s += road(640, ROAD, ROAD_H, { dashes: true, curb: true });
    s += rect(130, ROAD + ROAD_H - 26, 510, 24, "#5f9f74", 'opacity=".55"');
    s += stroke(`M130 ${ROAD + ROAD_H - 27}H640`, "#ffffff", 2.4, 'opacity=".85"');
    s += tr(
      440,
      ROAD + ROAD_H - 14,
      stroke(
        "M-12 0 a6 6 0 1 0 0.1 0M12 0 a6 6 0 1 0 0.1 0M-12 0 L-2 -8 L6 -8 L12 0M-2 -8 L0 0",
        "#ffffff",
        1.6,
        'opacity=".8"',
      ),
      1,
    );
    s += tr(520, ROAD + 30, cityBus(0, 0, 200, { color: P.teal, facing: -1 }), 0.5);
    // near sidewalk
    s += ground(640, NEAR, 400 - NEAR, "pavement", { seed: 3 });
    let joints = "";
    for (let x = 60; x < 640; x += 90) joints += `M${x} ${NEAR + 2} L${x - 30} 400`;
    s += stroke(joints, "#9d9a92", 1.2, 'opacity=".5"');
    s += building(-8, NEAR + 2, 150, 300, {
      color: P.brick,
      windows: [3, 5],
      door: true,
      trim: P.ivory,
      awning: P.teal,
    });
    s += rect(0, NEAR - 2, 142, 4, shade(P.brick, 0.3));
    s += tree(614, NEAR + 40, 0.5, { seed: 3 });

    // Leo on his bike in the bike lane
    const B = bike(300, ROAD + ROAD_H - 6, 1.25, P.coral);
    s += B.svg;
    s += person(B.seat[0] + 2, B.seat[1] + 2, 118, {
      age: "adult",
      skin: SKIN[4],
      hair: HAIR[0],
      hairStyle: "short",
      top: P.gold,
      bottom: "#3e4a5c",
      pose: "sit",
      sleeve: "short",
      facing: 1,
      backpack: P.navy,
    });
    s += helmet(B.seat[0] + 2, B.seat[1] + 2 + 48 * 1.18 - 0, 118, P.teal);

    // Jada walking on the sidewalk
    s += person(186, 378, 136, {
      age: "adult",
      skin: SKIN[2],
      hair: HAIR[1],
      hairStyle: "long",
      top: P.teal,
      bottom: P.navy,
      pose: "walk",
      facing: 1,
      backpack: P.coral,
    });

    // bus stop with a bench at the right
    s += busStopSign(470, NEAR + 34, 120);
    s +=
      rrect(488, NEAR + 8, 70, 7, 3, P.wood) +
      rect(492, NEAR + 15, 5, 16, P.ink) +
      rect(549, NEAR + 15, 5, 16, P.ink) +
      rrect(488, NEAR - 10, 70, 6, 3, P.wood) +
      rect(493, NEAR - 6, 4, 14, P.ink) +
      rect(549, NEAR - 6, 4, 14, P.ink);
    return s;
  },
};
