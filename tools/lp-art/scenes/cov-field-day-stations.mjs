import {
  building,
  circle,
  cloud,
  contact,
  ellipse,
  fence,
  g,
  ground,
  HAIR,
  hills,
  light,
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
  tuft,
} from "../../../access-practice-lab/src/art/kit.js";
import { clipboard } from "../lib/d.mjs";
import { handAt } from "../lib/f.mjs";

// Field day, before it starts. Coach Mr. Brooks stands on the grass with a whistle and a clipboard and gives
// directions; the class stands in front of him and Ana raises her hand to ask a question, with Malik beside her.
// The equipment is still stacked by the coach (cones, a pile of sacks, a bucket, a crate of beanbags), not set out
// at the stations, so the picture does not show where each station is or the order to go in.
const HORIZON = 214;

const BROOKS = {
  age: "adult",
  skin: SKIN[4],
  hair: P.navy,
  hairStyle: "cap",
  beard: HAIR[0],
  top: P.red,
  bottom: P.navy,
  shoes: "#f4f2ee",
};
const KIDS = [
  { name: "Ana", skin: SKIN[1], hair: HAIR[0], hairStyle: "long", top: P.gold, bottom: P.navy },
  {
    name: "Malik",
    skin: SKIN[5],
    hair: HAIR[0],
    hairStyle: "short",
    top: P.blue,
    bottom: "#3e4a5c",
  },
  { skin: SKIN[0], hair: HAIR[4], hairStyle: "bun", top: P.teal, bottom: P.navy },
  { skin: SKIN[3], hair: HAIR[1], hairStyle: "curly", top: P.orange, bottom: "#3e4a5c" },
  { skin: SKIN[2], hair: P.teal, hairStyle: "hijab", top: P.green, bottom: P.navy },
];

const cone = (x, y, s = 1) =>
  tr(
    x,
    y,
    contact(0, 0, 14, 3, 0.22) +
      rrect(-14, -4, 28, 5, 2, shade(P.orange, 0.15)) +
      path("M-9 -3 L-3 -30 L3 -30 L9 -3Z", P.orange) +
      path("M0 -30 L3 -30 L9 -3 L2 -3Z", shade(P.orange, 0.18)) +
      rect(-6.5, -17, 13, 5, "#ffffff", 'opacity=".9"'),
    s,
  );

/** A pile of burlap sacks folded on the grass. */
function sackPile(x, y) {
  const c = "#c9a36a";
  let b = contact(0, 0, 40, 6, 0.24);
  for (const [dy, dx, w] of [
    [0, 0, 74],
    [-11, 4, 68],
    [-21, -2, 70],
    [-30, 3, 62],
  ]) {
    b += rrect(-w / 2 + dx, dy - 11, w, 12, 5, dy % 2 ? c : shade(c, 0.08));
    b += stroke(
      `M${-w / 2 + dx + 6} ${dy - 5}h${w - 12}`,
      shade(c, 0.25),
      1,
      'stroke-dasharray="3 3"',
    );
  }
  return tr(x, y, b);
}

/** A crate of many beanbags, too many to count, with a bucket beside it. */
function beanbagCrate(x, y) {
  let b = contact(0, 0, 46, 6, 0.24);
  const cols = [P.red, P.blue, P.gold, P.green, P.orange, P.teal, P.coral];
  for (let i = 0; i < 9; i++)
    b += rrect(-30 + (i % 5) * 13 + (i > 4 ? 6 : 0), -44 + (i > 4 ? 6 : 0), 13, 11, 4, cols[i % 7]);
  b +=
    rect(-34, -34, 68, 34, P.wood) +
    rect(10, -34, 24, 34, shade(P.wood, 0.15)) +
    stroke("M-34 -22H34M-34 -10H34", shade(P.wood, 0.3), 1.6);
  // bucket
  b +=
    path("M44 0 L40 -38 L82 -38 L78 0Z", P.blue) +
    path("M64 -38 L82 -38 L78 0 L64 0Z", shade(P.blue, 0.18)) +
    rect(38, -42, 46, 6, light(P.blue, 0.2));
  b += stroke("M42 -40 Q61 -64 80 -40", "#7f8994", 2, 'fill="none"');
  return tr(x, y, b);
}

export default {
  file: "cov-field-day-stations.svg",
  w: 640,
  h: 400,
  title:
    "Field day on the school field. Coach Mr. Brooks, with a whistle and a clipboard, gives directions to the class. Ana raises her hand to ask a question. Cones, sacks and beanbags are stacked on the grass beside him.",
  draw() {
    const bH = handAt(470, 372, 196, { pose: "hold", age: "adult", facing: -1 });
    const head = { x: 470, y: 372 - 196 * 0.9 };
    let kids = "";
    const spots = [
      [214, 372, 140, "reach", "open"],
      [128, 384, 136, "stand", "smile"],
      [300, 350, 124, "stand", "smile"],
      [44, 360, 128, "stand", "smile"],
      [352, 326, 114, "stand", "smile"],
    ];
    // draw back row first
    const order = [4, 3, 2, 0, 1];
    for (const i of order) {
      const [x, y, h, pose, mouth] = spots[i];
      kids += person(x, y, h, { ...KIDS[i], pose, facing: 1, mouth });
    }
    return (
      sky(640, HORIZON + 10, "day") +
      sun(560, 58, 24) +
      cloud(120, 54, 0.8) +
      cloud(360, 36, 0.55, { tone: "#f2f6f8" }) +
      hills(640, HORIZON - 14, { seed: 6, color: "#93bd7a" }) +
      // the school far away
      building(240, HORIZON + 2, 220, 92, { color: "#d9b79a", windows: [5, 1] }) +
      fence(0, 640, HORIZON + 14, 22) +
      ground(640, HORIZON + 8, 400 - HORIZON, "grass", { seed: 9 }) +
      // a painted field line and the big tree across the field
      path(
        `M0 ${HORIZON + 54} Q320 ${HORIZON + 44} 640 ${HORIZON + 58}`,
        "none",
        'stroke="#ffffff" stroke-width="3" opacity=".6"',
      ) +
      tree(92, HORIZON + 40, 0.92, { seed: 4 }) +
      tree(612, HORIZON + 30, 0.62, { seed: 8, tone: "#5a9a62" }) +
      // equipment stacked by the coach
      cone(560, 318, 0.9) +
      cone(580, 312, 0.9) +
      cone(600, 306, 0.9) +
      sackPile(560, 384) +
      beanbagCrate(380, 392) +
      kids +
      person(470, 372, 196, { ...BROOKS, pose: "hold", facing: -1, mouth: "open" }) +
      // whistle on a cord, clipboard in hand
      stroke(
        `M${head.x - 8} ${head.y + 22} L${head.x - 2} ${head.y + 50} L${head.x + 8} ${head.y + 22}`,
        P.gold,
        1.6,
        'fill="none"',
      ) +
      rrect(head.x - 8, head.y + 48, 12, 7, 3, "#c9ced4") +
      tr(bH[0] + 2, bH[1] - 6, clipboard(2)) +
      tuft(24, 396, 1.2) +
      tuft(628, 392, 1.1)
    );
  },
};
