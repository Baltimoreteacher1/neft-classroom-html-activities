import {
  circle,
  contact,
  ellipse,
  g,
  HAIR,
  light,
  line,
  P,
  path,
  person,
  poly,
  rect,
  rrect,
  SKIN,
  shade,
  stroke,
  text,
  tr,
  vgrad,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { clipboard } from "../lib/d.mjs";
import { room, seatedBack, wallClock, whiteboard } from "../lib/e.mjs";
import { handAt } from "../lib/f.mjs";

// Science class, planting day of the bean test. Mr. Diaz and Amara stand at a table with two clear cups of soil,
// marked A and B, an open bag of soil, a watering can and a ruler. The sunny window is on the left wall and a closet door on the right.
// Neither cup has a plant yet and neither is at the window or in the closet: the picture shows the set-up only,
// never which plant grew.
const FLOOR = 236;

const DIAZ = {
  age: "adult",
  skin: SKIN[2],
  hair: HAIR[0],
  hairStyle: "short",
  beard: true,
  glasses: true,
  top: P.teal,
  bottom: P.navy,
  shoes: "#3a2b22",
};
const AMARA = {
  skin: SKIN[4],
  hair: HAIR[0],
  hairStyle: "puffs",
  top: P.gold,
  bottom: P.navy,
  sleeve: "short",
};

/** A clear plastic cup of soil standing at (x, y = base centre), with a tape label. */
function soilCup(x, y, label) {
  const h = 72;
  const tw = 29;
  const bw = 21;
  let b = contact(0, 2, 28, 5, 0.24);
  // back wall of the cup (seen through the plastic)
  b += path(`M${-tw} ${-h} L${tw} ${-h} L${bw} 0 L${-bw} 0Z`, "#e8f3f6", 'opacity=".55"');
  // soil inside, with the top surface seen from above
  const sh = h * 0.62;
  const sw = bw + (tw - bw) * (sh / h);
  b += path(
    `M${-sw} ${-sh} L${sw} ${-sh} L${bw} 0 L${-bw} 0Z`,
    vgrad([
      [0, "#7a5233"],
      [1, "#5c3c24"],
    ]),
  );
  b += ellipse(0, -sh, sw, 4.5, "#8f6340");
  b += ellipse(-6, -sh - 0.6, 7, 1.6, "#a57650", 'opacity=".7"');
  // little crumbs of soil seen through the side
  b +=
    circle(-9, -sh * 0.55, 1.6, "#3f2817", 'opacity=".6"') +
    circle(7, -sh * 0.32, 1.4, "#3f2817", 'opacity=".6"') +
    circle(-3, -sh * 0.18, 1.2, "#9a7048", 'opacity=".7"') +
    circle(11, -sh * 0.72, 1.3, "#9a7048", 'opacity=".7"');
  // the plastic: rim, highlight, shaded right side
  b += path(
    `M${-tw} ${-h} L${tw} ${-h} L${bw} 0 L${-bw} 0Z`,
    "none",
    `stroke="#9fc3d0" stroke-width="1.6" opacity=".9"`,
  );
  b += ellipse(0, -h, tw, 4, "none", 'stroke="#b9d8e2" stroke-width="2"');
  b += path(
    `M${-tw + 5} ${-h + 4} L${-bw + 4} -4 L${-bw + 8} -4 L${-tw + 10} ${-h + 4}Z`,
    "#ffffff",
    'opacity=".55"',
  );
  b += path(
    `M${tw - 6} ${-h + 3} L${bw - 3} -3 L${bw} 0 L${tw} ${-h}Z`,
    "#6d9fb2",
    'opacity=".25"',
  );
  // masking-tape label
  b += rrect(-13, -h + 8, 26, 21, 2, "#f6ecd2") + rect(-13, -h + 8, 26, 3, "#e9dcba");
  b += text(0, -h + 25, label, { size: 16, fill: P.navy, weight: 700 });
  return tr(x, y, b);
}

/** A green watering can resting on the table, spout to the left. */
function wateringCan(x, y) {
  const c = P.green;
  let b = contact(0, 2, 30, 5, 0.22);
  b += path("M-20 -34 L-48 -52 L-46 -56 L-16 -40Z", shade(c, 0.12));
  b += ellipse(-48, -54, 5, 3, shade(c, 0.25));
  b += path("M-24 0 L-22 -40 Q0 -46 22 -40 L24 0Z", c);
  b += path("M6 -43 Q16 -42 22 -40 L24 0 L8 0Z", shade(c, 0.18), 'opacity=".8"');
  b += path("M-18 -36 L-17 -6", "none", `stroke="${light(c, 0.35)}" stroke-width="3" opacity=".6"`);
  b += stroke("M10 -42 Q34 -64 30 -24", shade(c, 0.2), 5);
  b += ellipse(0, -42, 22, 4, light(c, 0.15));
  return tr(x, y, b);
}

/** An open bag of potting soil slumped on the table, with a scoop stuck in it. */
function soilBag(x, y) {
  const c = "#c98f4f";
  let b = contact(0, 2, 34, 5, 0.22);
  b += path("M-30 0 Q-34 -30 -24 -50 L22 -54 Q32 -30 30 0Z", c);
  b += path("M8 -53 L22 -54 Q32 -30 30 0 L12 0 Q18 -26 8 -53Z", shade(c, 0.2), 'opacity=".8"');
  b += path("M-24 -50 Q-4 -60 22 -54 Q14 -44 -2 -44 Q-16 -44 -24 -50Z", "#6b452b");
  b += path("M-20 -49 Q-4 -56 16 -52 Q4 -47 -20 -49Z", "#8b5e3c");
  b += rrect(-16, -34, 30, 18, 3, light(c, 0.35), 'opacity=".8"');
  b += path("M-6 -30 q4 -8 8 0 q-4 -2 -8 0Z", P.leaf);
  b += stroke("M-2 -24 V-31", P.leafDark, 1.4);
  // scoop
  b +=
    path("M4 -50 L18 -78 L24 -75 L10 -48Z", "#9aa3ad") +
    rrect(15, -96, 9, 22, 3, P.coral, 'transform="rotate(26 19 -85)"');
  return tr(x, y, b);
}

/** Closet door standing a little open, dark inside. */
function closet(x, y, w = 74, h = 180) {
  let b =
    rect(x - 8, y - h - 8, w + 16, h + 8, "#e8dcc6") + rect(x + w, y - h - 8, 8, h + 8, "#d9cbb1");
  b += rect(
    x,
    y - h,
    w,
    h,
    vgrad([
      [0, "#2c2f36"],
      [1, "#3d3a38"],
    ]),
  );
  // a coat hanging in the dark
  b += line(x + 6, y - h + 22, x + w - 4, y - h + 22, "#5a5550", 3);
  b += path(
    `M${x + 22} ${y - h + 24} L${x + 12} ${y - h + 92} L${x + 40} ${y - h + 92} L${x + 32} ${y - h + 24}Z`,
    "#4a4f57",
  );
  // door panel swung open toward the room
  b += poly(
    [
      [x + w * 0.42, y - h - 4],
      [x + w + 8, y - h - 14],
      [x + w + 8, y + 10],
      [x + w * 0.42, y],
    ],
    "#c98f62",
  );
  b += poly(
    [
      [x + w * 0.42, y - h - 4],
      [x + w * 0.52, y - h - 5],
      [x + w * 0.52, y],
      [x + w * 0.42, y],
    ],
    shade("#c98f62", 0.25),
  );
  b +=
    rrect(x + w * 0.58, y - h * 0.5, 5, 14, 2.5, P.goldLight) +
    rect(x + w * 0.62, y - h + 14, w * 0.36, h * 0.36, light("#c98f62", 0.1), 'opacity=".6"') +
    rect(x + w * 0.62, y - h * 0.45, w * 0.36, h * 0.36, light("#c98f62", 0.1), 'opacity=".6"');
  return g(b);
}

/** Work table seen from the front, top at y. */
function workTable(x, y, w) {
  let b = contact(x + w / 2, y + 76, w * 0.56, 9, 0.2);
  b +=
    rect(x + 14, y + 10, 10, 66, shade(P.wood, 0.3)) +
    rect(x + w - 24, y + 10, 10, 66, shade(P.wood, 0.3));
  b +=
    rect(x + 30, y + 10, 8, 58, shade(P.wood, 0.42)) +
    rect(x + w - 38, y + 10, 8, 58, shade(P.wood, 0.42));
  b += path(
    `M${x + 10} ${y - 16} L${x + w - 10} ${y - 16} L${x + w} ${y} L${x} ${y}Z`,
    light(P.woodLight, 0.1),
  );
  b += rect(x, y, w, 14, P.wood) + rect(x, y + 11, w, 3, shade(P.wood, 0.3));
  return b;
}

export default {
  file: "cov-bean-plant-test.svg",
  w: 640,
  h: 400,
  title:
    "Science class. Mr. Diaz and Amara stand at a table with two clear cups of soil marked A and B. A sunny window is on the left wall and a closet door is on the right.",
  draw() {
    const tableY = 300;
    const amaraHand = handAt(132, 374, 140, { pose: "hold", age: "child", facing: 1 });
    return (
      room(640, 400, FLOOR) +
      // sunlight pouring in from the window
      poly(
        [
          [30, 166],
          [190, 166],
          [380, 400],
          [60, 400],
        ],
        "#fff3d0",
        'opacity=".3"',
      ) +
      wallWindow(36, 38, 150, 120, { view: "day", curtain: "#e9b65a" }) +
      circle(146, 72, 30, "#fff4c9", 'opacity=".55"') +
      circle(146, 72, 16, "#ffe58a") +
      whiteboard(246, 30, 180, 96) +
      wallClock(462, 46, 16) +
      // a science poster of a leaf
      rect(452, 82, 48, 62, "#fbf6ec") +
      rect(452, 82, 48, 10, P.coralLight) +
      path("M476 136 Q456 118 468 102 Q488 102 488 120 Q486 132 476 136Z", P.leafLight) +
      stroke("M476 136 Q473 118 477 106", P.leafDark, 1.6) +
      closet(548, FLOOR, 72, 196) +
      // low shelf of books under the window
      rect(30, FLOOR - 66, 166, 66, P.woodDark) +
      rect(36, FLOOR - 60, 154, 26, shade(P.woodDark, 0.3)) +
      rect(36, FLOOR - 28, 154, 24, shade(P.woodDark, 0.3)) +
      [
        P.coral,
        P.teal,
        P.gold,
        P.navy,
        P.blue,
        P.green,
        "#e9e2d0",
        P.orange,
        P.coral,
        P.teal,
        P.gold,
        P.navy,
        P.green,
        P.blue,
        P.orange,
        "#e9e2d0",
      ]
        .map(
          (c, i) =>
            rect(40 + i * 9.4, FLOOR - (i % 3 ? 56 : 52) + 0, 8, i % 3 ? 22 : 18, c) +
            rect(
              40 + ((i * 7) % 16) * 9.4,
              FLOOR - 26,
              8,
              20,
              [P.blue, P.gold, P.coral, P.teal][i % 4],
            ),
        )
        .join("") +
      // people stand behind and beside the table
      person(528, 366, 200, { ...DIAZ, pose: "point", facing: -1, mouth: "open" }) +
      person(132, 374, 140, { ...AMARA, pose: "hold", facing: 1, mouth: "smile" }) +
      tr(amaraHand[0] + 5, amaraHand[1] - 6, clipboard(1.8)) +
      workTable(168, tableY, 316) +
      // things on the table
      soilBag(240, tableY - 3) +
      soilCup(314, tableY - 4, "A") +
      soilCup(388, tableY - 4, "B") +
      wateringCan(460, tableY - 3) +
      rect(262, tableY + 3, 70, 7, P.goldLight) +
      stroke(
        `M267 ${tableY + 3}v3M274 ${tableY + 3}v4M281 ${tableY + 3}v3M288 ${tableY + 3}v4M295 ${tableY + 3}v3M302 ${tableY + 3}v4M309 ${tableY + 3}v3M316 ${tableY + 3}v4M323 ${tableY + 3}v3`,
        "#9a7a3c",
        1,
      )
    );
  },
};
