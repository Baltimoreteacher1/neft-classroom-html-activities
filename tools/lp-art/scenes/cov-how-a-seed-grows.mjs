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
  rect,
  rng,
  rrect,
  SKIN,
  shade,
  stroke,
  sun,
  tr,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { pottedPlant } from "../lib/b.mjs";
import { handAt } from "../lib/c.mjs";
import { wateringCan } from "../lib/d.mjs";
import { room } from "../lib/e.mjs";

// Cover for "How a seed grows": planting day at the sunny classroom window. A girl presses a bean seed into a
// planter box of soil; a boy waits beside her with the watering can. On the table: a bowl of dry beans, a seed
// packet, a trowel and a clear cup of soil. Only seeds and soil — no sprouts — so the growing stages stay for the
// student to write.

const W = 640;
const H = 400;
const BACK = 318; // back edge of the table top
const FRONT = 366; // front edge

/** One bean seed: a kidney shape, long axis along x, centred on 0,0 (s=1 ≈ 14 long). */
const bean = (c = "#c98e62") =>
  path("M-7 -1 Q-7 -5.5 -2 -5 Q1 -4.6 3 -4.2 Q7 -4 7 0 Q7 4.6 1 4.6 Q-7 4.6 -7 -1Z", c) +
  path("M-1 -4.7 Q-3 -2 -1 0", "none", `stroke="${shade(c, 0.35)}" stroke-width="1.1"`) +
  ellipse(2.5, -2.2, 2.6, 1.1, light(c, 0.5), 'opacity=".7"');

const beanAt = (x, y, s, rot, c) =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${bean(c)}</g>`;

/** Big classroom window with a sunny schoolyard view. */
const bigWindow = (x, y, w, h) => {
  let b = rect(x - 10, y - 10, w + 20, h + 20, P.ivory);
  b += rect(
    x,
    y,
    w,
    h,
    vgrad([
      [0, P.skyTop],
      [0.7, P.skyLow],
      [0.7, P.grassLight],
      [1, P.grass],
    ]),
  );
  b += sun(x + w * 0.78, y + h * 0.24, 22);
  b +=
    ellipse(x + w * 0.24, y + h * 0.2, 30, 10, "#ffffff", 'opacity=".9"') +
    ellipse(x + w * 0.3, y + h * 0.16, 18, 10, "#ffffff");
  b +=
    circle(x + w * 0.12, y + h * 0.62, 24, P.leaf) +
    rect(x + w * 0.12 - 3, y + h * 0.62, 6, h * 0.1, P.bark);
  b +=
    circle(x + w * 0.9, y + h * 0.6, 30, P.leafDark) +
    rect(x + w * 0.9 - 3, y + h * 0.62, 6, h * 0.1, P.bark);
  b += path(
    `M${x} ${y + h * 0.72} Q${x + w * 0.5} ${y + h * 0.64} ${x + w} ${y + h * 0.74} V${y + h} H${x}Z`,
    P.grassDark,
    'opacity=".4"',
  );
  for (const fx of [0.36, 0.68]) b += rect(x + w * fx - 4, y, 8, h, P.ivory);
  b += rect(x, y + h * 0.48 - 4, w, 8, P.ivory);
  b += path(
    `M${x + w * 0.04} ${y + h} L${x + w * 0.2} ${y} H${x + w * 0.28} L${x + w * 0.12} ${y + h}Z`,
    "#ffffff",
    'opacity=".22"',
  );
  b +=
    rect(x - 18, y + h + 8, w + 36, 12, "#e8dcc6") +
    rect(x - 18, y + h + 18, w + 36, 4, shade("#e8dcc6", 0.2));
  return b;
};

/** Planter box seen from slightly above: soil top from y to y+12, box front below. */
const planterBox = (x, y, w) => {
  const R = rng(5);
  let b = contact(x + w / 2, y + 50, w * 0.55, 6, 0.24);
  b += path(`M${x} ${y + 8} L${x + 8} ${y} H${x + w - 8} L${x + w} ${y + 8}Z`, "#e8c08e");
  b += path(
    `M${x + 6} ${y + 9} L${x + 12} ${y + 3} H${x + w - 12} L${x + w - 6} ${y + 9}Z`,
    P.soilDark,
  );
  for (let i = 0; i < 18; i++)
    b += circle(
      x + 16 + R() * (w - 32),
      y + 4 + R() * 4.5,
      1.2 + R() * 1.4,
      light(P.soil, 0.2),
      'opacity=".8"',
    );
  // three small finger holes, empty and waiting
  for (const t of [0.22, 0.5, 0.78]) b += ellipse(x + w * t, y + 6, 6, 2.2, "#4a2f1d");
  b +=
    rect(x, y + 8, w, 42, P.wood) +
    rect(x, y + 8, w, 6, light(P.wood, 0.25)) +
    rect(x, y + 44, w, 6, shade(P.wood, 0.2));
  b +=
    line(x + w * 0.33, y + 14, x + w * 0.33, y + 44, shade(P.wood, 0.18), 1.4) +
    line(x + w * 0.66, y + 14, x + w * 0.66, y + 44, shade(P.wood, 0.18), 1.4);
  return b;
};

/** Clear plastic cup with soil and one bean pressed against the side; base at y. */
const clearCup = (x, y) => {
  let b = contact(x, y, 24, 4, 0.22);
  b += path(
    `M${x - 20} ${y - 58} L${x - 15} ${y} H${x + 15} L${x + 20} ${y - 58}Z`,
    "#e7f3f7",
    'opacity=".75"',
  );
  b += path(`M${x - 18} ${y - 36} L${x - 15} ${y} H${x + 15} L${x + 18} ${y - 36}Z`, P.soil);
  b += path(
    `M${x - 18} ${y - 36} Q${x} ${y - 40} ${x + 18} ${y - 36} Q${x} ${y - 32} ${x - 18} ${y - 36}Z`,
    P.soilDark,
  );
  b += beanAt(x - 5, y - 20, 1.1, -15, "#d6a06e");
  b += path(
    `M${x - 18} ${y - 58} L${x - 14} ${y - 2} H${x - 9} L${x - 13} ${y - 58}Z`,
    "#ffffff",
    'opacity=".45"',
  );
  b += ellipse(x, y - 58, 20, 3.5, "none", `stroke="#cfe2ea" stroke-width="2"`);
  return b;
};

/** Seed packet lying tilted on the table, with a bean picture on it (no words). */
const seedPacket = (x, y) =>
  `<g transform="translate(${x} ${y}) rotate(-8)">` +
  rrect(-22, -30, 44, 56, 3, P.gold) +
  rect(-22, -30, 44, 8, shade(P.gold, 0.18)) +
  rrect(-16, -18, 32, 30, 4, P.ivory) +
  beanAt(-4, -4, 1.3, -20, "#c98e62") +
  beanAt(6, 4, 1.1, 30, "#b5794c") +
  rect(-16, 16, 32, 4, P.green, 'rx="2"') +
  "</g>";

/** Shallow bowl heaped with dry beans; base at y. */
const beanBowl = (x, y) => {
  const R = rng(11);
  let heap = "";
  for (let i = 0; i < 22; i++) {
    const bx = x - 24 + R() * 48;
    const by = y - 20 - R() * 10 + Math.abs(bx - x) * 0.25;
    heap += beanAt(
      bx.toFixed(1),
      by.toFixed(1),
      1,
      Math.round(R() * 180),
      ["#c98e62", "#d6a06e", "#b5794c"][i % 3],
    );
  }
  return (
    contact(x, y, 34, 5, 0.22) +
    path(
      `M${x - 34} ${y - 18} Q${x - 30} ${y} ${x} ${y} Q${x + 30} ${y} ${x + 34} ${y - 18}Z`,
      P.teal,
    ) +
    heap +
    path(
      `M${x - 34} ${y - 18} Q${x - 30} ${y} ${x} ${y} Q${x + 30} ${y} ${x + 34} ${y - 18} Q${x} ${y - 10} ${x - 34} ${y - 18}Z`,
      P.teal,
    ) +
    path(
      `M${x - 30} ${y - 12} Q${x - 22} ${y - 3} ${x - 8} ${y - 2}`,
      "none",
      `stroke="${light(P.teal, 0.4)}" stroke-width="2.4"`,
    ) +
    path(
      `M${x + 8} ${y - 2} Q${x + 26} ${y - 4} ${x + 32} ${y - 14} L${x + 34} ${y - 18} Q${x + 20} ${y - 12} ${x + 8} ${y - 10}Z`,
      shade(P.teal, 0.2),
      'opacity=".6"',
    )
  );
};

/** Garden trowel lying on the table. */
const trowel = (x, y) =>
  `<g transform="translate(${x} ${y}) rotate(14)">` +
  ellipse(0, 4, 34, 4, "#1c2f4a", 'opacity=".14"') +
  rrect(-34, -4, 26, 8, 4, P.coral) +
  rect(-10, -2, 10, 4, "#a7abb3") +
  path("M0 -8 Q22 -10 30 0 Q22 10 0 8Z", "#c9ccd2") +
  path("M0 0 Q22 0 30 0 Q22 10 0 8Z", "#a7abb3") +
  "</g>";

export default {
  file: "cov-how-a-seed-grows.svg",
  w: W,
  h: H,
  title:
    "Two students plant bean seeds at a sunny classroom window. A girl presses a bean into a planter box of soil while a boy holds a watering can, next to a bowl of dry beans, a seed packet and a cup of soil.",
  draw() {
    let s = room(W, H, 360, { wall: "#f1e2c8" });
    s += bigWindow(160, 30, 320, 186);
    // sunlight falling through the window onto the table and wall
    s += pottedPlant(70, 238, 1.15, { pot: P.teal });
    // jars of seeds on a wall shelf
    s += rect(510, 120, 110, 8, P.woodDark) + rect(510, 128, 110, 3, shade(P.woodDark, 0.3));
    for (const [jx, c] of [
      [530, "#c98e62"],
      [562, P.gold],
      [594, "#6b4a2e"],
    ])
      s +=
        rrect(jx - 12, 88, 24, 32, 6, "#e7f3f7", 'opacity=".85"') +
        rrect(jx - 10, 100, 20, 18, 5, c) +
        rrect(jx - 12, 84, 24, 7, 2, P.coral);

    // the girl (planting) and the boy (with the watering can), standing behind the table
    const girl = { skin: SKIN[1], hair: HAIR[1], hairStyle: "braid", top: P.coral, bottom: P.navy };
    const boy = {
      skin: SKIN[4],
      hair: HAIR[0],
      hairStyle: "curly",
      top: P.teal,
      bottom: "#3e4a5c",
    };
    const gx = 214;
    const gh = 236;
    const gy = 446;
    s += person(gx, gy, gh, { ...girl, pose: "point", facing: 1, mouth: "smile" });
    const bx = 524;
    const bh = 228;
    const by = 418;
    s += person(bx, by, bh, {
      ...boy,
      pose: "hold",
      facing: -1,
      mouth: "open",
      item: wateringCan(1.3, { color: P.gold }),
    });

    // table top in perspective, front face and legs
    s += path(
      `M30 ${BACK} H610 L632 ${FRONT} H8Z`,
      vgrad([
        [0, P.woodLight],
        [1, light(P.woodLight, 0.12)],
      ]),
    );
    s += rect(8, FRONT, 624, 16, P.wood) + rect(8, FRONT + 16, 624, 3, shade(P.wood, 0.3));
    s +=
      rect(34, FRONT + 19, 14, 60, P.woodDark) +
      rect(592, FRONT + 19, 14, 60, shade(P.woodDark, 0.15));
    s += path(`M160 ${BACK} H480 L560 ${FRONT} H90Z`, "#fff6e0", 'opacity=".25"');

    // things on the table
    s += planterBox(262, 282, 156);
    // the girl's hand with a bean, over the first hole
    const [hx, hy] = handAt(gx, gy, gh, { pose: "point", facing: 1 });
    s += circle(hx, hy, 8.6, SKIN[1]) + circle(hx + 3, hy + 4, 4, shade(SKIN[1], 0.12));
    s += beanAt(hx + 7, hy + 9, 1.6, 20, "#c98e62");
    s += beanBowl(92, 356);
    s += seedPacket(176, 352);
    s += clearCup(604, 364);
    s += trowel(470, 356);
    // a few spilled beans
    s += beanAt(226, 360, 1.1, 40, "#d6a06e") + beanAt(246, 354, 1.1, -30, "#b5794c");
    return g(s);
  },
};
