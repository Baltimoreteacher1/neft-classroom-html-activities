import {
  circle,
  contact,
  ellipse,
  g,
  HAIR,
  haze,
  light,
  P,
  path,
  person,
  rect,
  rrect,
  SKIN,
  shade,
  stroke,
  sun,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";

// Cover for "Market day on the trade route": a camel caravan walks over the dunes toward Zarin, a walled oasis
// town ringed by palm trees. Traders lead the camels, which carry wrapped bundles. The goods inside the bundles,
// the market square, the coins and what the town sells are not shown.

const fx = (n) => n.toFixed(1);
const SAND = "#e6c98f";
const BRICK = "#d4a874";

/** A camel walking right; feet at (x, y), scale s. Bundles = colours of the wrapped loads on its back. */
const camel = (x, y, s = 1, bundles = [P.coral, P.teal], step = 0) => {
  const c = "#c8955c";
  const d = shade(c, 0.2);
  let b = contact(0, 0, 50, 7, 0.22);
  // far legs
  b += stroke(
    `M-26 -50 L${-32 + step} -24 L${-30 + step} 0M24 -50 L${30 - step} -24 L${28 - step} 0`,
    d,
    7,
  );
  // body and hump
  b += path(
    "M-42 -56 Q-46 -82 -16 -88 Q2 -112 22 -88 Q40 -84 42 -60 Q38 -44 0 -44 Q-36 -44 -42 -56Z",
    c,
  );
  b += path("M-38 -54 Q0 -40 40 -58 Q38 -44 0 -44 Q-36 -44 -38 -54Z", d, 'opacity=".5"');
  // tail
  b += stroke("M-42 -62 Q-50 -54 -48 -40", d, 3.4);
  // neck and head
  b += path("M30 -76 Q52 -80 56 -108 L66 -112 Q70 -96 60 -78 Q50 -60 34 -58Z", c);
  b += path("M54 -112 Q62 -124 78 -116 Q84 -110 80 -104 Q70 -104 62 -100Z", c);
  b += circle(66, -113, 1.8, P.ink) + path("M58 -118 l-2 -6 l5 3Z", d);
  // near legs
  b += stroke(
    `M-18 -48 L${-12 - step} -24 L${-14 - step} 0M30 -50 L${24 + step} -24 L${26 + step} 0`,
    c,
    7.5,
  );
  b += ellipse(-14 - step, 0, 6, 2.6, d) + ellipse(26 + step, 0, 6, 2.6, d);
  // saddle blanket and wrapped bundles tied over the hump
  b += path("M-20 -84 Q2 -100 26 -84 L22 -62 Q2 -56 -16 -62Z", P.gold);
  b += stroke("M-18 -70 Q2 -64 24 -70", P.red, 2.4);
  const [b1, b2] = bundles;
  b += rrect(-40, -86, 26, 30, 8, b1) + rrect(-36, -82, 8, 22, 4, light(b1, 0.25), 'opacity=".6"');
  b += rrect(16, -88, 28, 30, 8, b2) + rrect(20, -84, 8, 22, 4, light(b2, 0.25), 'opacity=".6"');
  b += stroke("M-40 -72 H-14M16 -74 H44", "#f4e7c8", 2.6);
  // lead rope
  b += stroke("M70 -104 Q86 -86 96 -78", "#7a5236", 1.6);
  return `<g transform="translate(${fx(x)} ${fx(y)}) scale(${fx(s)})">${b}</g>`;
};

/** A date palm; base at (x, y), scale s. */
const palm = (x, y, s = 1, lean = 6) => {
  let b = contact(0, 0, 18, 4, 0.2);
  b += path(
    `M-5 0 Q${lean * 0.6} -60 ${lean} -120 L${lean + 8} -120 Q${lean * 0.6 + 8} -60 5 0Z`,
    "#9a6e44",
  );
  let rings = "";
  for (let k = 1; k < 10; k++) rings += `M${fx(-5 + lean * (k / 10) * 0.9)} ${fx(-k * 12)} h10`;
  b += stroke(rings, "#7a5236", 1.6, 'opacity=".6"');
  const tx = lean + 4;
  const ty = -122;
  const fronds = [
    [-62, 10],
    [-48, -14],
    [-22, -30],
    [10, -32],
    [38, -18],
    [58, 8],
    [-30, 28],
    [34, 26],
  ];
  for (const [dx, dy] of fronds) {
    const c = dy < 0 ? P.leaf : P.leafDark;
    b += path(
      `M${tx} ${ty} Q${fx(tx + dx * 0.5)} ${fx(ty + dy - 18)} ${fx(tx + dx)} ${fx(ty + dy)} Q${fx(tx + dx * 0.5)} ${fx(ty + dy * 0.4 - 4)} ${tx} ${ty + 2}Z`,
      c,
    );
  }
  b +=
    circle(tx - 4, ty + 6, 4, "#a0522d") +
    circle(tx + 4, ty + 7, 4, "#8a4526") +
    circle(tx, ty + 10, 3.6, "#a0522d");
  return `<g transform="translate(${fx(x)} ${fx(y)}) scale(${fx(s)})">${b}</g>`;
};

/** The walled town on the oasis: mud-brick walls, two towers, a gate, rooftops and a dome behind. */
const town = (x0, x1, y) => {
  const wall = haze(BRICK, 0.18, "#f6e7cc");
  const wallS = shade(wall, 0.12);
  let s = "";
  // rooftops and a dome behind the wall
  s +=
    rect(x0 + 40, y - 84, 50, 40, haze("#e2c08f", 0.2, "#f6e7cc")) +
    rect(x0 + 100, y - 96, 40, 52, haze("#d8b07c", 0.2, "#f6e7cc"));
  s += rect(x0 + 170, y - 90, 56, 46, haze("#e6c896", 0.2, "#f6e7cc"));
  s +=
    path(
      `M${x0 + 140} ${y - 92} A26 26 0 0 1 ${x0 + 192} ${y - 92}Z`,
      haze(P.teal, 0.3, "#f6e7cc"),
    ) + rect(x0 + 140, y - 92, 52, 6, haze("#d8b07c", 0.2, "#f6e7cc"));
  for (const wx of [52, 66, 110, 182, 200])
    s += rect(x0 + wx, y - 74, 6, 8, haze("#6b4a2e", 0.3, "#f6e7cc"));
  // the wall with crenellations
  s += rect(x0, y - 50, x1 - x0, 50, wall);
  let cren = "";
  for (let x = x0; x < x1; x += 16) cren += `M${x} ${y - 50}h9v-7h-9Z`;
  s += path(cren, wall);
  s += rect(x0, y - 50, x1 - x0, 5, light(wall, 0.2), 'opacity=".7"');
  // towers
  for (const tx of [x0 - 6, x1 - 30]) {
    s += rect(tx, y - 82, 36, 82, wall) + rect(tx + 24, y - 82, 12, 82, wallS, 'opacity=".7"');
    s +=
      path(`M${tx - 3} ${y - 82}h42v-8h-42Z`, shade(wall, 0.05)) +
      rect(tx + 13, y - 66, 8, 12, "#6b4a2e", 'rx="4"');
  }
  // gate
  const gx = (x0 + x1) / 2;
  s += path(`M${gx - 20} ${y} V${y - 30} A20 20 0 0 1 ${gx + 20} ${y - 30} V${y}Z`, "#6b4a2e");
  s += path(
    `M${gx - 26} ${y} V${y - 30} A26 26 0 0 1 ${gx + 26} ${y - 30} V${y}`,
    "none",
    `stroke="${shade(wall, 0.2)}" stroke-width="5"`,
  );
  return g(s);
};

const traderA = {
  pose: "walk",
  facing: 1,
  age: "adult",
  skin: SKIN[3],
  hair: "#f4efe6",
  hairStyle: "hijab",
  top: "#2f6b7a",
  bottom: "#e9dcc2",
  skirt: true,
};
const traderB = {
  pose: "walk",
  facing: 1,
  age: "adult",
  skin: SKIN[4],
  hair: P.goldLight,
  hairStyle: "hijab",
  top: P.coral,
  bottom: "#e9dcc2",
  beard: "#2a1d17",
};

export default {
  file: "cov-desert-trade-route.svg",
  w: 640,
  h: 400,
  title:
    "A caravan of camels carrying wrapped bundles walks across the desert sand toward a walled town at an oasis, surrounded by palm trees. Two traders lead the camels.",
  draw: () =>
    path(
      "M0 0H640V260H0Z",
      vgrad([
        [0, "#9fcde3"],
        [0.65, "#e4f1f2"],
        [1, "#f6e7cc"],
      ]),
    ) +
    sun(560, 64, 30) +
    // far dunes
    path(
      "M0 214 C110 190 210 200 300 210 C400 220 500 186 640 196 V260 H0Z",
      haze(SAND, 0.4, "#f6e7cc"),
    ) +
    path(
      "M0 236 C150 214 260 230 380 226 C480 222 560 208 640 218 V330 H0Z",
      haze(SAND, 0.2, "#f6e7cc"),
    ) +
    // the oasis: palms and pool around the town
    palm(352, 236, 0.6, -6) +
    palm(612, 238, 0.64, 8) +
    town(384, 594, 240) +
    ellipse(490, 252, 118, 14, P.waterLight) +
    ellipse(490, 250, 94, 8, "#bfe6f2") +
    palm(372, 260, 0.76, 6) +
    palm(440, 262, 0.6, -4) +
    palm(560, 262, 0.7, 4) +
    palm(626, 264, 0.82, -6) +
    path("M330 262 C400 252 520 252 640 258 V270 H330Z", "#8fb36f", 'opacity=".9"') +
    // near dunes the caravan walks over
    path(
      "M0 270 C140 250 300 262 420 284 C520 300 590 290 640 286 V400 H0Z",
      vgrad([
        [0, "#efd6a2"],
        [1, "#d9b578"],
      ]),
    ) +
    path(
      "M0 316 C120 300 230 318 340 340 C430 356 540 348 640 338 V400 H0Z",
      "#e3c287",
      'opacity=".8"',
    ) +
    stroke(
      "M40 300 q30 -8 60 0M180 312 q24 -6 48 0M470 330 q30 -8 60 0",
      "#c9a468",
      2,
      'opacity=".6"',
    ) +
    // footprints behind the caravan
    stroke("M18 356 h6M40 350 h6M62 346 h6M10 368 h6", "#c39a5c", 3, 'opacity=".55"') +
    // the caravan, walking right toward the town
    camel(74, 350, 1.12, [P.teal, P.gold], 4) +
    person(190, 352, 120, traderA) +
    camel(262, 382, 1.3, [P.coral, P.navy], -4) +
    person(392, 388, 130, traderB),
};
