import {
  bird,
  circle,
  cloud,
  contact,
  ellipse,
  HAIR,
  haze,
  light,
  line,
  P,
  path,
  person,
  poly,
  rect,
  rng,
  rrect,
  SKIN,
  shade,
  sky,
  stroke,
  sun,
  tr,
} from "../../../access-practice-lab/src/art/kit.js";
import { handAt } from "../lib/f.mjs";

// Harbor City, 1852, at the very start of Samuel Grant's plan: on the busy dock, the dock worker Samuel holds out his
// hands as a ship captain at the foot of the gangplank hands him one old book from the ship. Two town children
// watch hopefully. Barrels and crates of cargo, gulls, the old port town on the hill. No bakery, no library
// building, no pile of books to count, and the captain is not laughing, so no question is answered.

const W = 640;
const H = 400;
const SEA = 236;
const DOCK = 300;
const f = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** The port town on the hill: narrow old buildings with tiled roofs and chimneys. */
function town() {
  const R = rng(8);
  let b = path(`M0 ${SEA} V150 C60 132 140 128 250 150 L290 ${SEA}Z`, haze(P.grassDark, 0.45));
  const walls = ["#e9d8bd", "#d9b48a", "#c9d7d6", "#e6c9a8", "#d8c2a4", "#cfd8c8"];
  const roofs = [P.brick, "#8a5a3c", P.coral, "#6e7f86"];
  let x = 2;
  let i = 0;
  while (x < 260) {
    const w = 30 + R() * 16;
    const h = 40 + R() * 34 - (x > 180 ? 14 : 0);
    const base = SEA + 2;
    const wall = haze(walls[i % walls.length], 0.18);
    b +=
      rect(x, base - h, w, h, wall) +
      rect(x + w * 0.7, base - h, w * 0.3, h, shade(wall, 0.12), 'opacity=".6"');
    b += poly(
      [
        [x - 3, base - h + 1],
        [x + w / 2, base - h - 16],
        [x + w + 3, base - h + 1],
      ],
      haze(roofs[i % roofs.length], 0.2),
    );
    if (i % 2) b += rect(x + w * 0.66, base - h - 16, 6, 12, haze(P.brick, 0.25));
    for (let r = 0; r < Math.floor((h - 12) / 18); r++)
      b +=
        rect(x + 6, base - h + 8 + r * 18, 7, 9, haze(P.navy, 0.45)) +
        rect(x + w - 15, base - h + 8 + r * 18, 7, 9, haze(P.navy, 0.45));
    x += w + 2;
    i++;
  }
  return b;
}

/** A sailing ship moored at the dock, sails furled, flag at the top. */
function ship(x, y) {
  let b = "";
  // masts and rigging behind the hull
  b += rect(x + 96, y - 230, 7, 232, P.woodDark) + rect(x + 212, y - 200, 6, 200, P.woodDark);
  b += stroke(
    `M${x + 99} ${y - 226} L${x + 10} ${y - 40}M${x + 99} ${y - 226} L${x + 214} ${y - 196}M${x + 215} ${y - 196} L${x + 300} ${y - 40}M${x + 99} ${y - 160} L${x + 215} ${y - 140}`,
    "#5a4a3a",
    1.3,
    'opacity=".8"',
  );
  // yards with furled sails
  for (const [mx, yy, w] of [
    [x + 99, y - 190, 120],
    [x + 99, y - 136, 140],
    [x + 215, y - 164, 100],
    [x + 215, y - 112, 120],
  ]) {
    b += rect(mx - w / 2, yy, w, 5, P.woodDark);
    b +=
      rrect(mx - w / 2 + 4, yy + 4, w - 8, 12, 6, "#f1e8d6") +
      rrect(mx - w / 2 + 4, yy + 11, w - 8, 5, 3, "#d8ccb4");
  }
  b += poly(
    [
      [x + 103, y - 230],
      [x + 132, y - 224],
      [x + 103, y - 218],
    ],
    P.red,
  );
  // bowsprit
  b += line(x + 290, y - 44, x + 350, y - 74, P.woodDark, 5);
  // hull
  b += path(
    `M${x} ${y - 50} H${x + 300} Q${x + 296} ${y + 6} ${x + 262} ${y + 30} H${x + 30} Q${x + 6} ${y + 6} ${x} ${y - 50}Z`,
    "#4a3626",
  );
  b += path(`M${x} ${y - 50} H${x + 300} L${x + 299} ${y - 36} H${x + 1}Z`, P.wood);
  b += rect(x + 4, y - 22, 292, 10, P.navy) + rect(x + 4, y - 20, 292, 3, light(P.navy, 0.2));
  for (let i = 0; i < 8; i++) b += rect(x + 30 + i * 32, y - 20, 10, 6, "#2f2418");
  b += path(
    `M${x + 150} ${y - 50} H${x + 300} Q${x + 296} ${y + 6} ${x + 262} ${y + 30} H${x + 160}Z`,
    "#1c2f4a",
    'opacity=".18"',
  );
  // railing on deck
  b += rect(x + 4, y - 62, 292, 4, P.woodDark);
  for (let i = 0; i <= 14; i++) b += rect(x + 6 + i * 20.5, y - 62, 3, 12, P.woodDark);
  return b;
}

/** A wooden barrel standing on the dock. */
const barrel = (x, y, s = 1) =>
  tr(
    x,
    y,
    contact(0, 0, 18, 4, 0.24) +
      path("M-14 0 Q-19 -20 -14 -40 H14 Q19 -20 14 0Z", P.wood) +
      path("M4 0 Q8 -20 4 -40 H14 Q19 -20 14 0Z", P.woodDark, 'opacity=".55"') +
      rect(-17, -32, 34, 3, "#56606b") +
      rect(-17, -10, 34, 3, "#56606b") +
      ellipse(0, -40, 14, 3.5, P.woodLight),
    s,
  );
/** A cargo crate. */
const crate = (x, y, w, h) =>
  contact(x + w / 2, y, w * 0.6, 4, 0.22) +
  rect(x, y - h, w, h, "#c99a62") +
  rect(x + w * 0.7, y - h, w * 0.3, h, "#b5824f") +
  line(x + 3, y - h + 3, x + w - 3, y - 3, "#a87644", 3) +
  rect(x, y - h, w, 4, "#d9ad77");

export default {
  file: "cov-harbor-city-library.svg",
  w: W,
  h: H,
  title:
    "Long ago, on a busy harbor dock, a ship captain at the bottom of a gangplank hands an old book to a dock worker. Two children watch. A tall sailing ship, barrels and crates, and an old town on the hill are behind them.",
  draw() {
    let s = "";
    s += sky(W, SEA, "morning");
    s += sun(560, 70, 24);
    s += cloud(140, 50, 0.7, { tone: "#fbf3e4" }) + cloud(420, 34, 0.5, { tone: "#f6efe2" });
    // far sea and a distant ship
    s += rect(0, SEA - 30, W, 50, haze(P.water, 0.45));
    s +=
      path(`M520 ${SEA - 26} H590 L584 ${SEA - 18} H526Z`, haze("#4a3626", 0.5)) +
      rect(552, SEA - 70, 3, 44, haze(P.woodDark, 0.5)) +
      poly(
        [
          [555, SEA - 68],
          [580, SEA - 32],
          [555, SEA - 32],
        ],
        haze("#f1e8d6", 0.3),
      );
    s += town();
    // water in front of the dock
    s += rect(0, SEA, W, DOCK - SEA, P.water);
    let rip = "";
    const R = rng(3);
    for (let i = 0; i < 18; i++) rip += `M${f(R() * W)} ${f(SEA + 6 + R() * 50)} q7 -3 14 0`;
    s += stroke(rip, "#ffffff", 1.6, 'opacity=".45"');
    // gulls
    s +=
      bird(250, 80, 0.7, { color: "#f4f1ea", flying: true }) +
      bird(300, 104, 0.55, { color: "#f4f1ea", flying: true }) +
      bird(470, 128, 0.6, { color: "#f4f1ea", flying: true });
    // the ship
    s += ship(300, 278);
    // dock: planks with perspective lines, posts at the edge
    s += rect(0, DOCK - 10, W, H - DOCK + 10, P.wood);
    s +=
      rect(0, DOCK - 10, W, 6, P.woodLight) + rect(0, DOCK - 4, W, 3, P.woodDark, 'opacity=".5"');
    let planks = "";
    for (let i = 1; i < 6; i++) planks += `M0 ${f(DOCK + (H - DOCK) * (i / 6) ** 1.3)}H${W}`;
    for (let i = 0; i < 16; i++)
      planks += `M${f(20 + i * 44)} ${f(DOCK + (H - DOCK) * ((i % 5) / 6) ** 1.3)}v${f(10 + (i % 3) * 4)}`;
    s += stroke(planks, P.woodDark, 1.2, 'opacity=".5"');
    for (const px of [16, 200, 610])
      s +=
        rect(px, DOCK - 30, 12, 26, P.woodDark) + ellipse(px + 6, DOCK - 30, 6, 2.5, P.woodLight);
    s += stroke(`M206 ${DOCK - 24} Q240 ${DOCK - 4} 300 ${DOCK - 26}`, "#c9a66b", 2.2);
    // gangplank from the ship down to the dock
    s +=
      poly(
        [
          [426, 218],
          [460, 218],
          [484, DOCK - 6],
          [446, DOCK - 6],
        ],
        P.woodLight,
      ) +
      stroke("M432 228h30M436 244h32M440 260h34M444 276h36", P.woodDark, 1.4, 'opacity=".5"') +
      line(426, 210, 446, DOCK - 18, P.woodDark, 2.5) +
      line(460, 210, 484, DOCK - 18, P.woodDark, 2.5);
    // cargo
    s +=
      crate(520, 340, 62, 46) +
      crate(536, 296, 46, 36) +
      barrel(600, 356, 1.1) +
      barrel(470, 316, 0.9);

    // the captain at the foot of the gangplank, handing over a book
    const book = `<g transform="rotate(-12)">${rrect(-2, -14, 22, 16, 2, P.red)}${rect(-2, -14, 4, 16, shade(P.red, 0.3))}${rect(4, -2, 16, 2.5, "#f3ede0")}${rect(8, -10, 8, 4, P.goldLight)}</g>`;
    const capHand = handAt(410, 372, 198, { pose: "point", facing: -1, age: "adult" });
    s += person(410, 372, 198, {
      skin: SKIN[1],
      hair: "#2a3442",
      hairStyle: "cap",
      top: P.navy,
      coat: P.navy,
      bottom: "#2f3a48",
      age: "adult",
      pose: "point",
      facing: -1,
      beard: "#e8e2d8",
      mouth: "smile",
    });
    s += tr(capHand[0] - 22, capHand[1] + 4, book, 1.45);
    // Samuel Grant, dock worker, reaching out for the book
    s += person(272, 378, 196, {
      skin: SKIN[4],
      hair: HAIR[0],
      hairStyle: "short",
      top: "#e9e0cf",
      bottom: "#5b4632",
      age: "adult",
      pose: "hold",
      facing: 1,
      scarf: P.teal,
      beard: HAIR[0],
      mouth: "smile",
    });
    // two children watching from behind Samuel
    s += person(160, 386, 128, {
      skin: SKIN[2],
      hair: HAIR[1],
      hairStyle: "braid",
      top: P.gold,
      bottom: P.coral,
      skirt: true,
      pose: "stand",
      facing: 1,
      mouth: "o",
    });
    s += person(96, 392, 118, {
      skin: SKIN[0],
      hair: HAIR[3],
      hairStyle: "cap",
      top: P.green,
      bottom: "#3e4a5c",
      pose: "point",
      facing: 1,
      mouth: "open",
    });
    return s;
  },
};
