import {
  bench,
  bird,
  circle,
  clock,
  cloud,
  contact,
  ellipse,
  g,
  HAIR,
  haze,
  hills,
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
  sky,
  stroke,
  sun,
  tr,
  tree,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";

// Arrival: a girl has just stepped off the train onto the station platform. She holds a big paper map open in
// both hands and looks up toward a town she has never seen: a street of shops runs away from the station, a
// river with a bridge crosses the middle, and a columned museum stands on the far hill. Her route is not drawn.

/** A town building far away, faded by distance. */
const farHouse = (x, y, w, h, color, roof, seed) => {
  const c = haze(color, 0.35);
  let b =
    rect(x, y - h, w, h, c) + rect(x + w * 0.7, y - h, w * 0.3, h, shade(c, 0.1), 'opacity=".6"');
  b += poly(
    [
      [x - 3, y - h],
      [x + w / 2, y - h - w * 0.36],
      [x + w + 3, y - h],
    ],
    haze(roof, 0.3),
  );
  const cols = w > 34 ? 2 : 1;
  for (let i = 0; i < cols; i++)
    b += rect(x + (w / (cols + 1)) * (i + 1) - 3.5, y - h + 8 + (seed % 3), 7, 8, "#cfe3ea");
  return b;
};

/** The museum: steps, columns, a triangular roof. */
const museum = (x, y) => {
  const stone = "#ece3d0";
  const sh = shade(stone, 0.16);
  let b = contact(x + 60, y, 70, 5, 0.12);
  b += rect(x - 6, y - 8, 132, 8, sh) + rect(x, y - 14, 120, 6, stone);
  b += rect(x + 6, y - 58, 108, 44, shade(stone, 0.08));
  for (let i = 0; i < 6; i++) {
    const cx = x + 12 + i * 19;
    b += rect(cx, y - 58, 8, 44, stone) + rect(cx + 5, y - 58, 3, 44, sh, 'opacity=".7"');
  }
  b += rect(x + 2, y - 64, 116, 7, stone);
  b += poly(
    [
      [x - 2, y - 64],
      [x + 60, y - 92],
      [x + 122, y - 64],
    ],
    light(stone, 0.2),
  );
  b += poly(
    [
      [x + 60, y - 92],
      [x + 122, y - 64],
      [x + 60, y - 64],
    ],
    sh,
    'opacity=".5"',
  );
  b += circle(x + 60, y - 74, 5, "#cbbfa6");
  b += rect(x + 54, y - 40, 12, 26, "#5d6f80");
  b +=
    line(x + 60, y - 92, x + 60, y - 110, "#6b7480", 1.6) +
    path(`M${x + 60} ${y - 110} l14 4 l-14 4Z`, P.coral);
  return g(b);
};

/** The far town: river, bridge, street of buildings, museum on the hill. */
const town = () => {
  let s = hills(640, 196, { color: "#86b07a", far: 0.55, seed: 6, amp: 22 });
  // far hill with the museum
  s += path(
    "M330 210 C380 150 470 132 560 150 C600 158 630 170 640 176 V240 H330Z",
    haze(P.grassLight, 0.3),
  );
  s +=
    tree(418, 168, 0.22, { seed: 3, tone: haze(P.leaf, 0.35) }) +
    tree(600, 170, 0.24, { seed: 5, tone: haze(P.leaf, 0.35) });
  s += tr(462, 158, museum(0, 0), 0.82);
  // houses down the slope
  s += farHouse(250, 226, 34, 30, "#f0dcc0", P.coral, 1);
  s += farHouse(290, 222, 40, 40, "#cfe0e4", P.navy, 2);
  s += farHouse(336, 226, 30, 28, "#f3d9a4", P.brick, 3);
  s += farHouse(372, 222, 44, 36, "#e9c9b4", P.teal, 4);
  s += farHouse(560, 214, 36, 30, "#f0e4cf", P.coral, 5);
  s += farHouse(602, 216, 40, 34, "#d8e6da", P.navy, 6);
  // the river winding across the middle
  s += path(
    "M200 250 C300 238 400 246 470 236 C540 226 600 232 640 226 V246 C600 250 540 244 470 254 C400 264 300 256 200 266Z",
    vgrad([
      [0, P.waterLight],
      [1, P.water],
    ]),
  );
  s += stroke("M300 250h26M430 248h22M560 238h20", "#ffffff", 1.6, 'opacity=".7"');
  // stone bridge
  s += path("M432 230 H492 V250 Q462 236 432 250Z", "#c9b99c") + rect(428, 226, 68, 5, "#b3a284");
  return s;
};

/** Canopy over the platform, with posts and a clock. */
const canopy = () => {
  let s = "";
  // canopy posts and roof
  s += rect(0, 58, 252, 16, P.navy) + rect(0, 72, 252, 6, shade(P.navy, 0.3));
  for (let i = 0; i < 6; i++)
    s += path(
      `M${i * 42 + 4} 78 q20 14 40 0`,
      "none",
      `stroke="${shade(P.navy, 0.2)}" stroke-width="3"`,
    );
  s += rect(30, 78, 8, 244, "#2f4a63") + rect(214, 78, 8, 244, "#2f4a63");
  s += clock(146, 96, 15) + line(146, 78, 146, 81, P.ink, 2);
  return s;
};

/** The train car standing at the platform; its wheels are below the platform edge. */
const train = () => {
  let s = "";
  const tx = -30;
  const ty = 170;
  s += rrect(
    tx,
    ty,
    230,
    128,
    16,
    vgrad([
      [0, P.tealLight],
      [1, P.teal],
    ]),
  );
  s += rect(tx, ty + 96, 230, 12, P.goldLight) + rect(tx, ty + 108, 230, 20, shade(P.teal, 0.25));
  for (let i = 0; i < 3; i++) {
    const wx = tx + 40 + i * 52;
    s +=
      rrect(wx, ty + 18, 38, 44, 7, "#cfe9f2") +
      path(
        `M${wx} ${ty + 62} L${wx + 20} ${ty + 18} L${wx + 28} ${ty + 18} L${wx + 8} ${ty + 62}Z`,
        "#ffffff",
        'opacity=".4"',
      );
  }
  // open door the girl just stepped out of
  s +=
    rrect(tx + 196, ty + 14, 30, 92, 4, shade(P.teal, 0.4)) +
    rrect(tx + 199, ty + 18, 24, 84, 3, "#2a4152");
  s += rect(tx + 196, ty + 106, 34, 6, "#8b98a3");
  return s;
};

/** A paper map, held open, seen face on. Roads, a river, park and blocks; no route. */
const openMap = (x, y) => {
  const w = 96;
  const h = 64;
  const paper = "#fbf3e0";
  let b = rrect(x - w / 2 + 2, y - h / 2 + 4, w, h, 3, "#1c2f4a", 'opacity=".18"');
  // three folded panels, slightly different light
  b += rect(x - w / 2, y - h / 2, w / 3, h, light(paper, 0.2));
  b += rect(x - w / 6, y - h / 2, w / 3, h, paper);
  b += rect(x + w / 6, y - h / 2, w / 3, h, shade(paper, 0.07));
  b +=
    rect(x - w / 2 + 6, y - h / 2 + 5, 20, 14, "#bcd89f") + rect(x + 14, y + 8, 22, 16, "#bcd89f");
  b +=
    rect(x - 14, y - h / 2 + 6, 14, 10, "#f0c7a8") +
    rect(x + 26, y - h / 2 + 6, 12, 12, "#f0c7a8") +
    rect(x - 40, y + 10, 16, 12, "#f0c7a8");
  b += stroke(
    `M${x - w / 2} ${y + 2} C${x - 20} ${y - 2} ${x + 10} ${y + 6} ${x + w / 2} ${y - 4}`,
    "#7fb7d4",
    5,
  );
  b += stroke(
    `M${x - w / 2 + 4} ${y - 8}H${x + w / 2 - 4}M${x - 8} ${y - h / 2 + 3}V${y + h / 2 - 3}M${x + 22} ${y - h / 2 + 3}V${y + h / 2 - 3}`,
    "#ffffff",
    3,
  );
  b += stroke(
    `M${x - w / 2 + 4} ${y - 8}H${x + w / 2 - 4}M${x - 8} ${y - h / 2 + 3}V${y + h / 2 - 3}M${x + 22} ${y - h / 2 + 3}V${y + h / 2 - 3}`,
    "#d9c7a4",
    1,
  );
  // compass rose
  b +=
    circle(x - 34, y - 18, 7, "#ffffff", 'opacity=".85"') +
    poly(
      [
        [x - 34, y - 27],
        [x - 31.5, y - 18],
        [x - 36.5, y - 18],
      ],
      P.coral,
    ) +
    poly(
      [
        [x - 34, y - 9],
        [x - 31.5, y - 18],
        [x - 36.5, y - 18],
      ],
      P.navy,
    );
  // folds
  b +=
    line(x - w / 6, y - h / 2, x - w / 6, y + h / 2, "#d6c6a6", 1.2) +
    line(x + w / 6, y - h / 2, x + w / 6, y + h / 2, "#d6c6a6", 1.2);
  return g(b);
};

/** A rolling suitcase standing on its wheels. */
const suitcase = (x, y) =>
  g(
    contact(x + 20, y, 26, 4, 0.22) +
      line(x + 12, y - 52, x + 12, y - 78, "#5d6772", 3) +
      line(x + 28, y - 52, x + 28, y - 78, "#5d6772", 3) +
      rrect(x + 9, y - 82, 22, 6, 3, "#3b4652") +
      rrect(x, y - 54, 40, 50, 7, P.coral) +
      rect(x + 28, y - 54, 12, 50, shade(P.coral, 0.15), 'opacity=".7"') +
      line(x + 13, y - 50, x + 13, y - 8, shade(P.coral, 0.3), 2) +
      line(x + 27, y - 50, x + 27, y - 8, shade(P.coral, 0.3), 2) +
      rrect(x + 4, y - 30, 14, 9, 2, P.goldLight) +
      circle(x + 7, y - 2, 4, "#2b2f36") +
      circle(x + 33, y - 2, 4, "#2b2f36"),
  );

const GIRL = {
  skin: SKIN[4],
  hair: HAIR[0],
  hairStyle: "braid",
  top: P.gold,
  bottom: "#2f4858",
  pose: "hold",
  facing: 1,
  mouth: "o",
  backpack: P.teal,
};

export default {
  file: "cov-journey-on-the-map.svg",
  w: 640,
  h: 400,
  title:
    "A girl with a backpack has just stepped off a train onto a station platform. She holds a paper map open in both hands and looks toward a town she has never visited, with shops, a river with a bridge, and a museum with columns on a hill.",
  draw: () =>
    sky(640, 300, "morning") +
    sun(560, 62, 22) +
    cloud(330, 52, 0.7, { tone: "#f8fafb" }) +
    cloud(470, 96, 0.5, { tone: "#f2f6f8" }) +
    town() +
    // the near street running from the station toward the river
    path("M232 322 L330 252 L372 252 L360 322Z", "#d9cdb5") +
    path("M300 322 L346 262 L356 262 L346 322Z", "#cdbf9f", 'opacity=".6"') +
    // shops along the near street
    rect(392, 212, 60, 78, "#c9dfe2") +
    rect(388, 206, 68, 8, shade("#c9dfe2", 0.25)) +
    rrect(400, 224, 16, 18, 2, "#f6fbfd") +
    rrect(426, 224, 16, 18, 2, "#f6fbfd") +
    (() => {
      let a = "";
      for (let i = 0; i < 5; i++)
        a += path(`M${392 + i * 12} 252 h12 v7 a6 4 0 0 1 -12 0Z`, i % 2 ? "#fbf6ec" : P.teal);
      return a;
    })() +
    rect(414, 266, 16, 24, P.navy) +
    rect(458, 230, 46, 60, "#f3d9a4") +
    poly(
      [
        [452, 230],
        [481, 208],
        [510, 230],
      ],
      P.brick,
    ) +
    rrect(468, 242, 26, 20, 2, "#f6fbfd") +
    tree(530, 296, 0.3, { seed: 4 }) +
    tree(372, 296, 0.26, { seed: 9 }) +
    train() +
    // platform
    rect(
      0,
      296,
      640,
      104,
      vgrad([
        [0, "#d6d1c6"],
        [1, "#b3ada2"],
      ]),
    ) +
    rect(0, 296, 640, 8, P.goldLight) +
    rect(0, 304, 640, 3, shade(P.goldLight, 0.3), 'opacity=".5"') +
    stroke(
      "M0 352 H640M120 304 L96 400M280 304 L276 400M440 304 L460 400M600 304 L636 400",
      "#a39d92",
      1.2,
      'opacity=".5"',
    ) +
    canopy() +
    // a bench and a planter on the platform
    bench(486, 368, 116) +
    bird(560, 382, 0.8, { color: "#8c98a3", facing: -1 }) +
    // canopy shadow on the platform
    path("M0 304 H252 L236 328 H0Z", "#1c2f4a", 'opacity=".08"') +
    // the girl, her suitcase and the map
    suitcase(366, 374) +
    person(300, 384, 158, GIRL) +
    openMap(334, 308) +
    // hands holding the map's two edges
    circle(288, 306, 6.5, SKIN[4]) +
    circle(380, 304, 6.5, SKIN[4]),
};
