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
  rrect,
  SKIN,
  shade,
  stroke,
  tr,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { lightPool, pottedPlant, room } from "../lib/b.mjs";
import { handAt } from "../lib/c.mjs";
import { floorSitter } from "../lib/e.mjs";

// Cover for "A time I helped": a sunny front hall at home. A little sister sits on the bench by the door with one
// sock foot out; her big brother sits on the floor in front of her, holding her sneaker ready to put it on and tie
// it. Mom waits at the open door with a dance bag. The moment before: nothing is finished yet.

const W = 640;
const H = 400;
const FLOOR = 262;

/** A sneaker seen from the side, toe pointing +x, sole on y=0 (s=1 ≈ 40 long). */
const sneaker = (c, { laces = true } = {}) =>
  path("M-20 0 H20 Q24 0 23 -5 L22 -7 H-20Z", "#f4efe6") +
  path("M-20 -6 Q-21 -20 -12 -21 Q-4 -20 2 -14 Q12 -10 20 -9 Q24 -8 22 -6 H-20Z", c) +
  path("M-20 -6 Q-21 -20 -12 -21 Q-14 -14 -12 -6Z", shade(c, 0.18), 'opacity=".7"') +
  rect(-20, -8, 43, 2.4, light(c, 0.35), 'opacity=".55"') +
  (laces ? stroke("M-4 -18 l6 4M0 -16 l6 4M4 -14 l6 3", "#ffffff", 1.8) : "") +
  circle(-13, -16, 1.4, "#ffffff");

/** Coat hooks with a jacket and a small backpack hanging. */
const hooks = (x, y) =>
  rrect(x, y, 150, 12, 4, P.woodDark) +
  rect(x, y, 150, 4, light(P.woodDark, 0.25)) +
  [22, 75, 128].map((hx) => circle(x + hx, y + 16, 3.5, "#c9ccd2")).join("") +
  // jacket
  path(
    `M${x + 6} ${y + 20} Q${x + 22} ${y + 12} ${x + 38} ${y + 20} L${x + 44} ${y + 96} H${x}Z`,
    P.teal,
  ) +
  path(
    `M${x + 22} ${y + 18} L${x + 26} ${y + 96} H${x + 44} L${x + 38} ${y + 20}Z`,
    shade(P.teal, 0.18),
    'opacity=".7"',
  ) +
  line(x + 22, y + 22, x + 22, y + 94, shade(P.teal, 0.35), 1.6) +
  // backpack
  rrect(x + 60, y + 22, 32, 44, 9, P.gold) +
  rrect(x + 64, y + 44, 24, 16, 5, shade(P.gold, 0.15)) +
  stroke(`M${x + 66} ${y + 24} Q${x + 75} ${y + 12} ${x + 84} ${y + 24}`, shade(P.gold, 0.3), 3) +
  // scarf
  path(
    `M${x + 120} ${y + 18} Q${x + 128} ${y + 14} ${x + 136} ${y + 18} L${x + 134} ${y + 78} H${x + 124}Z`,
    P.coral,
  ) +
  stroke(`M${x + 124} ${y + 70}h10M${x + 124} ${y + 74}h10`, P.coralLight, 1.4);

/** Front door, open inward, with the sunny street showing through. */
const openDoor = (x, y, w, h) => {
  let b = rect(x - 10, y - h - 10, w + 20, h + 10, "#efe3cc");
  // outside view
  b += rect(
    x,
    y - h,
    w,
    h,
    vgrad([
      [0, P.skyTop],
      [0.62, P.skyLow],
      [0.62, P.grassLight],
      [1, P.grass],
    ]),
  );
  b +=
    circle(x + w * 0.32, y - h * 0.46, 26, P.leaf) +
    circle(x + w * 0.5, y - h * 0.52, 22, P.leafLight) +
    rect(x + w * 0.36, y - h * 0.4, 5, 30, P.bark);
  b +=
    rect(x + w * 0.55, y - h * 0.58, w * 0.45, h * 0.2, "#e9d2b0") +
    path(
      `M${x + w * 0.52} ${y - h * 0.58} L${x + w * 0.78} ${y - h * 0.72} L${x + w} ${y - h * 0.58}Z`,
      P.coral,
    );
  b += path(
    `M${x + w * 0.2} ${y} L${x + w * 0.4} ${y - h * 0.38} H${x + w * 0.6} L${x + w * 0.9} ${y}Z`,
    "#e8d6b4",
  );
  // the door itself swung open to the left (in perspective)
  b += path(`M${x} ${y - h} L${x - 34} ${y - h + 14} L${x - 34} ${y + 8} L${x} ${y}Z`, P.teal);
  b += path(
    `M${x - 28} ${y - h + 34} L${x - 6} ${y - h + 24} V${y - h * 0.5} L${x - 28} ${y - h * 0.46}Z`,
    shade(P.teal, 0.14),
  );
  b += circle(x - 26, y - h * 0.38, 3, P.goldLight);
  b += rect(x - 10, y - h - 10, 10, h + 10, shade("#efe3cc", 0.08));
  return b;
};

/** Low wooden bench, seat top at y - 40. */
const bench = (x, y, w) =>
  contact(x + w / 2, y, w * 0.52, 6, 0.2) +
  rect(x + 8, y - 36, 8, 36, P.woodDark) +
  rect(x + w - 16, y - 36, 8, 36, shade(P.woodDark, 0.15)) +
  rrect(x, y - 44, w, 10, 3, P.wood) +
  rect(x, y - 44, w, 3, light(P.wood, 0.3)) +
  rect(x, y - 36, w, 3, shade(P.wood, 0.3), 'opacity=".6"');

/** Shoe rack with pairs of shoes. */
const shoeRack = (x, y) =>
  contact(x + 50, y, 56, 5, 0.2) +
  rect(x, y - 52, 6, 52, P.woodDark) +
  rect(x + 94, y - 52, 6, 52, P.woodDark) +
  rect(x, y - 52, 100, 5, P.wood) +
  rect(x, y - 24, 100, 5, P.wood) +
  tr(x + 26, y - 52, sneaker(P.blue), 0.7) +
  tr(x + 70, y - 52, sneaker(P.blue), 0.7) +
  tr(x + 24, y - 24, path("M-18 0 H18 Q20 -10 10 -12 H-4 Q-8 -20 -18 -18Z", P.navy), 1) +
  tr(x + 66, y - 24, path("M-18 0 H18 Q20 -10 10 -12 H-4 Q-8 -20 -18 -18Z", P.navy), 1) +
  tr(x + 50, y + 0, path("M-16 0 H16 Q18 -8 8 -9 H-6 Q-12 -14 -16 -10Z", "#b5583f"), 1);

export default {
  file: "cov-a-time-i-helped.svg",
  w: W,
  h: H,
  title:
    "A big brother sits on the floor of a sunny front hall, holding his little sister's sneaker. She sits on a bench with one sock foot out, and their mom waits by the open door with a bag.",
  draw() {
    const sis = {
      skin: SKIN[3],
      hair: HAIR[0],
      hairStyle: "puffs",
      top: P.coral,
      bottom: "#ec9a8a",
      shoes: "#fbf6ec",
    };
    const bro = {
      skin: SKIN[3],
      hair: HAIR[0],
      hairStyle: "short",
      top: P.gold,
      bottom: P.navy,
      shoes: "#2b2f36",
    };
    let s = room(W, H, FLOOR, { wall: "#f3e6cf" });
    // wainscot
    s += rect(0, FLOOR - 92, W, 84, "#e9d7b8") + rect(0, FLOOR - 94, W, 5, "#f7ecd9");
    for (let x = 20; x < W; x += 48) s += rect(x, FLOOR - 82, 36, 66, "#e2cdab", 'rx="3"');
    s += openDoor(478, FLOOR, 118, 196);
    s += path(`M478 ${FLOOR} L596 ${FLOOR} L640 ${H} L360 ${H}Z`, "#fff3d6", 'opacity=".25"');
    s += lightPool(500, FLOOR + 70, 150, 36, 0.35);
    s += hooks(36, 28);
    // framed family drawing
    s +=
      rect(230, 34, 92, 70, P.ivory) +
      rect(236, 40, 80, 58, "#dff0f5") +
      circle(300, 56, 9, P.gold);
    s += path("M242 92 Q262 68 280 92Z", P.grass) + path("M272 92 Q292 74 310 92Z", P.grassDark);
    s += stroke("M256 76 v10M266 72 v14M280 78 v8", P.coral, 3);
    s += pottedPlant(622, FLOOR + 4, 1.25, { pot: P.coral });
    s += shoeRack(24, FLOOR + 6);
    // mom waiting in the doorway, holding a small dance bag
    s += person(540, FLOOR + 4, 150, {
      age: "adult",
      skin: SKIN[4],
      hair: HAIR[1],
      hairStyle: "bun",
      top: P.teal,
      bottom: "#3e4a5c",
      facing: -1,
      pose: "hold",
      item:
        rrect(-14, -6, 30, 20, 6, P.gold) + stroke("M-8 -6 q9 -14 18 0", shade(P.gold, 0.3), 2.4),
    });
    // welcome mat
    s += ellipse(520, FLOOR + 30, 70, 11, "#c99d6b") + ellipse(520, FLOOR + 28, 62, 8, "#d9b17f");

    // bench and the little sister on it: sock feet, her other sneaker waits on the floor
    const bx = 120;
    const seatY = FLOOR + 34;
    s += bench(bx, seatY + 44, 190);
    const sx = 196;
    const sh = 132;
    const k = sh / 100;
    s += person(sx, seatY, sh, { ...sis, pose: "sit", facing: 1 });
    // both feet in socks; one pink sneaker lies on the floor under the bench
    const backFoot = [sx + (-6 + 20.9 + 1.5 + 3.2) * k, seatY + 21 * k];
    s += tr(backFoot[0] - 58, seatY + 52, sneaker("#ec9a8a"), 0.9);

    // big brother on the floor facing her, holding her other sneaker up to her foot
    const fx = 338;
    const fh = 150;
    const fFloor = H - 18;
    const hip = fFloor - fh * 0.06;
    s += floorSitter(fx, fFloor, fh, { ...bro, facing: -1 }, "hold");
    const hand = handAt(fx, hip + 0.44 * fh, fh, { pose: "hold", facing: -1 });
    s += g(
      tr(
        hand[0] - 14,
        hand[1] + 6,
        `<g transform="scale(-1 1) rotate(-10)">${sneaker("#ec9a8a", { laces: true })}</g>`,
        1,
      ),
    );
    s += stroke(
      `M${hand[0] - 6} ${hand[1] - 6} q-6 12 2 20M${hand[0] + 2} ${hand[1] - 5} q8 14 -2 22`,
      "#ffffff",
      1.8,
    );
    return s;
  },
};
