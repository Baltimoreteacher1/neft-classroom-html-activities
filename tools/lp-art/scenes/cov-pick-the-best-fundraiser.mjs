import {
  building,
  circle,
  cloud,
  contact,
  ellipse,
  g,
  ground,
  HAIR,
  haze,
  light,
  line,
  P,
  path,
  person,
  rect,
  rrect,
  SKIN,
  shade,
  sky,
  stroke,
  tag,
  tr,
  tree,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";

// Cover for "Pick the best fundraiser". The school parking lot on a Saturday, with the two plans side by side so
// a student can weigh them: LEFT, a granola-bar table with boxes and a money jar, run by two middle-school
// students; RIGHT, a car wash in progress, one student soaping a car and one rinsing it with a hose. A gray cloud
// sits low on the far horizon (task 2 brings rain into the argument). Nothing shows which plan earns more.

const LOT = 262; // where the school wall meets the pavement

/** Middle-school student: adult proportions at a shorter height, so they read as 12-14, not as little kids. */
const teen = (x, y, o) => person(x, y, o.h || 134, { age: "adult", mouth: "smile", ...o });

/** One wrapped granola bar, lying flat, centred on (0,0) in the caller's units. */
const bar = (c) =>
  rrect(-11, -4, 22, 8, 2, c) +
  rect(-11, -4, 22, 2.5, light(c, 0.3), 'opacity=".8"') +
  path("M-11 -4 l-3 1.3 l3 1.3 l-3 1.3 l3 1.3 l-3 1.3 l3 1.3Z", shade(c, 0.15)) +
  path("M11 -4 l3 1.3 l-3 1.3 l3 1.3 l-3 1.3 l3 1.3 l-3 1.3Z", shade(c, 0.15)) +
  rrect(-5, -2.4, 10, 4.6, 1.5, "#f4e2b8");

/** Open cardboard box of bars, front at (x, y=bottom). */
const barBox = (x, y, w, h, c) => {
  let b =
    rect(x, y - h, w, h, "#c99a62") + rect(x + w * 0.7, y - h, w * 0.3, h, shade("#c99a62", 0.14));
  b += path(`M${x} ${y - h} l-8 -10 h${w * 0.5} l8 10Z`, light("#c99a62", 0.15));
  b += path(`M${x + w} ${y - h} l8 -10 h-${w * 0.45} l-8 10Z`, shade("#c99a62", 0.08));
  for (let i = 0; i < 4; i++)
    b += tr(x + 13 + i * ((w - 26) / 3), y - h - 2 - (i % 2) * 2, bar(c), 0.62);
  b += rrect(x + 8, y - h + 10, w - 16, h - 20, 3, c) + tr(x + w / 2, y - h / 2, bar(c), 0.9);
  return b;
};

/** Glass money jar (no coins counted, no numbers). */
const jar = (x, y) =>
  g(
    contact(x, y, 14, 3, 0.2) +
      path(
        `M${x - 12} ${y} Q${x - 14} ${y - 12} ${x - 12} ${y - 30} H${x + 12} Q${x + 14} ${y - 12} ${x + 12} ${y}Z`,
        "#d6eaf0",
        'opacity=".9"',
      ) +
      ellipse(x - 4, y - 6, 5, 2.4, P.gold) +
      ellipse(x + 5, y - 5, 5, 2.4, P.goldLight) +
      rect(x - 10, y - 14, 12, 6, "#8fbf7a", 'rx="1"') +
      rrect(x - 13, y - 35, 26, 6, 2, P.coral) +
      rect(x + 4, y - 28, 4, 22, "#ffffff", 'opacity=".5"'),
  );

/** Side-view car, ground at y, nose toward +x; w is its length. */
const car = (x, y, w, color) => {
  const h = w * 0.36;
  const c = color;
  let b = contact(x + w / 2, y, w * 0.56, 8, 0.24);
  // cabin
  b += path(
    `M${x + w * 0.2} ${y - h * 0.55} L${x + w * 0.3} ${y - h} H${x + w * 0.66} L${x + w * 0.8} ${y - h * 0.55}Z`,
    shade(c, 0.05),
  );
  b += path(
    `M${x + w * 0.25} ${y - h * 0.58} L${x + w * 0.32} ${y - h * 0.9} H${x + w * 0.46} V${y - h * 0.58}Z`,
    vgrad([
      [0, "#d9eef6"],
      [1, "#8fbfd4"],
    ]),
  );
  b += path(
    `M${x + w * 0.49} ${y - h * 0.58} V${y - h * 0.9} H${x + w * 0.64} L${x + w * 0.74} ${y - h * 0.58}Z`,
    vgrad([
      [0, "#d9eef6"],
      [1, "#8fbfd4"],
    ]),
  );
  b += path(
    `M${x + w * 0.35} ${y - h * 0.9} L${x + w * 0.29} ${y - h * 0.6} h${w * 0.04} l${w * 0.06} -${h * 0.3}Z`,
    "#ffffff",
    'opacity=".45"',
  );
  // body
  b += path(
    `M${x + 6} ${y - h * 0.18} Q${x} ${y - h * 0.5} ${x + w * 0.08} ${y - h * 0.58} H${x + w * 0.88} Q${x + w} ${y - h * 0.52} ${x + w - 2} ${y - h * 0.2} Q${x + w - 4} ${y - 4} ${x + w - 14} ${y - 4} H${x + 14} Q${x + 6} ${y - 4} ${x + 6} ${y - h * 0.18}Z`,
    c,
  );
  b += rect(x + w * 0.04, y - h * 0.57, w * 0.9, 4, light(c, 0.3), 'opacity=".7"');
  b += path(
    `M${x + 8} ${y - h * 0.22} H${x + w - 6} Q${x + w - 6} ${y - 6} ${x + w - 16} ${y - 6} H${x + 16} Q${x + 8} ${y - 6} ${x + 8} ${y - h * 0.22}Z`,
    shade(c, 0.18),
    'opacity=".7"',
  );
  b += line(x + w * 0.47, y - h * 0.55, x + w * 0.47, y - h * 0.12, shade(c, 0.3), 1.6);
  b +=
    rect(x + w * 0.36, y - h * 0.42, 12, 3, shade(c, 0.35), 'rx="1.5"') +
    rect(x + w * 0.56, y - h * 0.42, 12, 3, shade(c, 0.35), 'rx="1.5"');
  b +=
    ellipse(x + w - 6, y - h * 0.4, 5, 4, "#fff4c9") +
    rect(x + 1, y - h * 0.44, 6, 7, P.red, 'rx="2"');
  // wheels
  for (const wx of [x + w * 0.2, x + w * 0.78]) {
    b += circle(wx, y - h * 0.16, h * 0.27, shade(c, 0.45));
    b +=
      circle(wx, y - h * 0.1, h * 0.24, "#2b2f36") +
      circle(wx, y - h * 0.1, h * 0.12, "#c9ced4") +
      circle(wx - 2, y - h * 0.12, h * 0.05, "#ffffff", 'opacity=".7"');
  }
  return b;
};

/** A soapy patch of foam bubbles. */
const suds = (x, y, s = 1, seed = 0) => {
  const pts = [
    [0, 0, 9],
    [10, -3, 7],
    [-9, 2, 7],
    [4, -9, 6],
    [-4, -7, 5],
    [16, 3, 5],
    [-15, 5, 4],
  ];
  let b = "";
  for (const [i, [dx, dy, r]] of pts.entries())
    b +=
      circle(dx, dy + 2, r, "#cfe3ee") +
      circle(dx - 1, dy, r, i % 3 === seed % 3 ? "#ffffff" : "#f4fafc");
  return tr(x, y, b, s);
};

/** Bucket with suds, ground at y. */
const bucket = (x, y, c = P.blue) =>
  g(
    contact(x, y, 22, 4, 0.22) +
      path(`M${x - 18} ${y - 34} L${x - 14} ${y} H${x + 14} L${x + 18} ${y - 34}Z`, c) +
      path(
        `M${x + 4} ${y - 34} L${x + 6} ${y} H${x + 14} L${x + 18} ${y - 34}Z`,
        shade(c, 0.18),
        'opacity=".7"',
      ) +
      ellipse(x, y - 34, 18, 5, shade(c, 0.35)) +
      suds(x, y - 37, 0.8, 1) +
      stroke(`M${x - 17} ${y - 32} Q${x} ${y - 62} ${x + 17} ${y - 32}`, "#6b7480", 2),
  );

/** Sponge held at a hand (person units). */
const sponge =
  rrect(-6, -5, 12, 9, 2.5, P.yellow) +
  circle(-2, -2, 1.2, "#d9a823") +
  circle(2.5, 1, 1, "#d9a823") +
  circle(3, -7, 3, "#ffffff") +
  circle(-2, -8, 2.4, "#f4fafc");

/** Hose nozzle held at a hand, pointing forward (person units). */
const nozzle = rrect(-3, -4, 14, 7, 3, P.green) + rect(10, -3, 4, 5, "#6b7480");

/** A folding table with a cloth that hangs to the ground; top surface at y-h. */
const saleTable = (x, y, w, h, cloth) =>
  contact(x + w / 2, y + 2, w * 0.56, 6, 0.24) +
  rrect(x - 4, y - h - 6, w + 8, 8, 2, light(cloth, 0.12)) +
  path(`M${x - 4} ${y - h + 2} H${x + w + 4} L${x + w + 8} ${y} H${x - 8}Z`, cloth) +
  path(
    `M${x + w * 0.66} ${y - h + 2} H${x + w + 4} L${x + w + 8} ${y} H${x + w * 0.62}Z`,
    shade(cloth, 0.14),
    'opacity=".7"',
  ) +
  stroke(
    `M${x + w * 0.2} ${y - h + 6} q-2 ${h * 0.5} -4 ${h - 8}M${x + w * 0.45} ${y - h + 6} q0 ${h * 0.5} -1 ${h - 8}M${x + w * 0.78} ${y - h + 6} q2 ${h * 0.5} 4 ${h - 8}`,
    shade(cloth, 0.2),
    2,
    'opacity=".45"',
  );

export default {
  file: "cov-pick-the-best-fundraiser.svg",
  w: 640,
  h: 400,
  title:
    "A school parking lot on fundraiser day. On the left, two students sell granola bars at a table with boxes of bars and a money jar. On the right, two students wash a car with sponges, soap and a hose.",
  draw() {
    let s = sky(640, LOT, "day");
    s += cloud(150, 52, 0.85) + cloud(400, 34, 0.6, { tone: "#f3f7fa" });
    // a low gray cloud far off on the right: weather may matter
    s += cloud(580, 118, 1.05, { dark: true }) + cloud(520, 128, 0.7, { dark: true });
    // school building across the back
    s += tree(26, LOT - 4, 0.62, { seed: 3, tone: haze(P.leaf, 0.25) });
    s += building(40, LOT, 560, 138, {
      color: haze(P.brick, 0.18),
      windows: [8, 2],
      door: false,
      trim: "#f4ece0",
    });
    s +=
      rect(278, LOT - 70, 84, 70, "#f4ece0") +
      rect(284, LOT - 64, 34, 64, P.navy) +
      rect(322, LOT - 64, 34, 64, P.navy);
    s +=
      rect(286, LOT - 62, 30, 26, "#7fb3cc", 'opacity=".7"') +
      rect(324, LOT - 62, 30, 26, "#7fb3cc", 'opacity=".7"');
    s +=
      rrect(262, LOT - 104, 116, 26, 5, P.navy) +
      rect(270, LOT - 94, 100, 6, P.goldLight, 'opacity=".9"');
    s += tree(614, LOT - 2, 0.66, { seed: 7, tone: haze(P.leaf, 0.2) });
    // grass strip and lot
    s += rect(0, LOT, 640, 10, P.grassDark) + rect(0, LOT - 2, 640, 4, P.grassLight);
    s += ground(640, LOT + 10, 400 - LOT - 10, "pavement", { seed: 6 });
    s += stroke(
      "M120 400 L170 272M330 400 L330 272M530 400 L480 272",
      "#f4f1e8",
      4,
      'opacity=".75"',
    );

    // ---------- LEFT: granola bar table
    s += teen(98, 316, {
      h: 132,
      skin: SKIN[4],
      hair: HAIR[0],
      hairStyle: "puffs",
      top: P.teal,
      bottom: "#3e4a5c",
      pose: "hold",
      item: tr(4, -2, bar(P.coral), 1.1),
      facing: 1,
    });
    s += teen(196, 314, {
      h: 138,
      skin: SKIN[1],
      hair: HAIR[2],
      hairStyle: "short",
      top: P.gold,
      bottom: P.navy,
      pose: "wave",
      facing: -1,
    });
    s += saleTable(44, 336, 214, 42, P.teal);
    s += barBox(62, 290, 58, 30, P.coral);
    s += barBox(132, 290, 52, 24, P.orange);
    s +=
      tr(214, 284, bar(P.gold), 1) + tr(226, 290, bar(P.coral), 1) + tr(206, 292, bar(P.orange), 1);
    s += jar(244, 292);
    s += tag(150, 316, "Granola Bars", { size: 13, fill: P.ivory });

    // ---------- RIGHT: car wash
    s += g(
      stroke("M292 330 V262M338 330 V262", P.woodDark, 4) +
        rrect(276, 232, 78, 42, 5, P.ivory) +
        rrect(276, 232, 78, 8, 4, P.coral),
    );
    s += tag(315, 257, "CAR WASH", { size: 11, fill: P.ivory });
    // student with the hose, behind the car's back end
    s += stroke("M296 400 Q336 368 392 376", P.green, 4);
    s += teen(392, 352, {
      h: 136,
      skin: SKIN[0],
      hair: HAIR[3],
      hairStyle: "curly",
      top: P.green,
      bottom: P.navy,
      pose: "point",
      sleeve: "short",
      item: nozzle,
      facing: 1,
    });
    s += stroke("M446 254 Q418 268 412 330", shade(P.green, 0.1), 4);
    s += car(386, 344, 248, P.blue);
    s += stroke(
      "M434 286 Q446 278 458 284M434 290 Q448 288 456 298M434 282 Q446 270 456 270",
      "#bfe6f3",
      2.4,
      'opacity=".9"',
    );
    s +=
      circle(458, 284, 2, "#e3f4fa") +
      circle(456, 298, 1.8, "#e3f4fa") +
      circle(456, 270, 1.8, "#e3f4fa");
    s += suds(520, 292, 1) + suds(566, 306, 0.9, 2) + suds(470, 318, 0.8, 1) + suds(600, 292, 0.65);
    s += stroke("M506 302 v10M530 306 v8M552 312 v10M588 304 v8", "#ffffff", 2, 'opacity=".8"');
    s +=
      ellipse(500, 360, 110, 10, P.waterDark, 'opacity=".2"') +
      ellipse(486, 358, 64, 5, P.waterLight, 'opacity=".4"');
    s += bucket(470, 388, P.blue);
    // student soaping the hood, in front of the car
    s += teen(604, 384, {
      h: 138,
      skin: SKIN[2],
      hair: HAIR[1],
      hairStyle: "hijab",
      top: P.coral,
      bottom: "#2f4858",
      pose: "point",
      item: sponge,
      facing: -1,
    });
    return s;
  },
};
