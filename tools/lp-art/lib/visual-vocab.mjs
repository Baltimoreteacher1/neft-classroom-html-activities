// Visual Vocabulary pictures: one 240 x 180 scene per word in access-practice-lab/src/visual-vocab/words.js, drawn with the
// shared Language Page kit (access-practice-lab/src/art/kit.js). The picture shows the thing; it never prints the word,
// so a picture-to-word activity cannot be answered by reading the picture. tools/build-visual-vocab-art.mjs writes the
// SVG and PNG files from SCENES; edit a scene here, never the files in pictures/visual-vocab/.
import {
  bench,
  bird,
  board,
  bookshelf,
  building,
  cat,
  chair,
  circle,
  clipRect,
  clock,
  cloud,
  contact,
  desk,
  dog,
  ellipse,
  fence,
  flower,
  ground,
  hills,
  house,
  light,
  line,
  P,
  PROPS,
  path,
  person,
  poly,
  pond,
  puddle,
  rain,
  rect,
  rng,
  road,
  rrect,
  shade,
  sky,
  stall,
  stroke,
  sun,
  swings,
  tr,
  tree,
  tuft,
  umbrella,
  vgrad,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";

export const SIZE = { w: 240, h: 180 };

const outdoor = (kind = "day", groundY = 120, ground_ = "grass", farHills = true) =>
  sky(240, 180, kind) +
  (farHills ? hills(240, groundY - 8, { far: 0.55, amp: 18 }) : "") +
  ground(240, groundY, 180 - groundY, ground_);
const room = () =>
  rect(
    0,
    0,
    240,
    180,
    vgrad([
      [0, "#f6eddc"],
      [1, "#efe1c8"],
    ]),
  ) +
  ground(240, 128, 52, "floor") +
  rect(0, 124, 240, 6, "#c9b08a");

const flakes = (n, seed, w = 240, h = 150) => {
  const R = rng(seed);
  let s = "";
  for (let i = 0; i < n; i++)
    s += circle(R() * w, R() * h, 1.6 + R() * 2.2, "#ffffff", `opacity="${0.7 + R() * 0.3}"`);
  return s;
};
const bolt = (x, y, s = 1) =>
  tr(
    x,
    y,
    poly(
      [
        [0, 0],
        [-16, 34],
        [-3, 34],
        [-12, 66],
        [16, 24],
        [3, 24],
        [12, 0],
      ],
      "#f6cf3d",
    ) +
      poly(
        [
          [0, 0],
          [12, 0],
          [3, 24],
          [-3, 34],
        ],
        "#fff1a6",
        'opacity=".7"',
      ),
    s,
  );
const leafShape = (rx, ry, fill, veins) =>
  path(
    `M0 ${-ry} C${rx * 1.3} ${-ry * 0.5} ${rx * 1.1} ${ry * 0.6} 0 ${ry} C${-rx * 1.1} ${ry * 0.6} ${-rx * 1.3} ${-ry * 0.5} 0 ${-ry}Z`,
    fill,
  ) +
  stroke(`M0 ${-ry * 0.9} V${ry * 1.05}`, veins, 2.6) +
  stroke(
    `M0 ${-ry * 0.35} L${rx * 0.75} ${-ry * 0.7}M0 ${ry * 0.1} L${rx * 0.85} ${-ry * 0.3}M0 ${ry * 0.55} L${rx * 0.65} ${ry * 0.15}M0 ${-ry * 0.35} L${-rx * 0.75} ${-ry * 0.7}M0 ${ry * 0.1} L${-rx * 0.85} ${-ry * 0.3}M0 ${ry * 0.55} L${-rx * 0.65} ${ry * 0.15}`,
    veins,
    1.8,
  );

const bus = (x, y, s = 1, color = "#f2c335") =>
  tr(
    x,
    y,
    contact(0, 0, 54, 6, 0.22) +
      rrect(-50, -42, 100, 40, 8, color) +
      rect(-50, -22, 100, 4, shade(color, 0.25)) +
      [-40, -22, -4, 14].map((wx) => rrect(wx, -36, 14, 13, 2, "#cfe9f2")).join("") +
      rrect(32, -36, 14, 24, 2, "#cfe9f2") +
      circle(-30, -2, 8, "#2b2f36") +
      circle(-30, -2, 3, "#9aa3ad") +
      circle(30, -2, 8, "#2b2f36") +
      circle(30, -2, 3, "#9aa3ad"),
    s,
  );
const car = (x, y, s = 1, color = P.coral) =>
  tr(
    x,
    y,
    contact(0, 0, 38, 5, 0.22) +
      rrect(-34, -20, 68, 16, 6, color) +
      path("M-20 -20 L-12 -34 H14 L24 -20Z", shade(color, 0.12)) +
      path("M-15 -21 L-9 -31 H-1 V-21Z M3 -21 V-31 H12 L19 -21Z", "#cfe9f2") +
      circle(-20, -4, 7, "#2b2f36") +
      circle(-20, -4, 2.6, "#9aa3ad") +
      circle(20, -4, 7, "#2b2f36") +
      circle(20, -4, 2.6, "#9aa3ad"),
    s,
  );

export const SCENES = {
  // ── Weather ────────────────────────────────────────────────────────────────────────
  sunny: () =>
    outdoor("day", 118) +
    sun(182, 44, 24) +
    flower(64, 156, 1.5, { color: P.coral }) +
    flower(122, 166, 1.2, { color: "#f08aa8" }) +
    flower(172, 152, 1.1, { color: P.goldLight, center: P.coral }) +
    tuft(30, 158, 1.3) +
    tuft(210, 168, 1.2),
  cloudy: () =>
    sky(240, 180, "overcast") +
    cloud(56, 52, 1.2, { tone: "#f4f7f8" }) +
    cloud(160, 40, 1.45, { tone: "#eef2f4" }) +
    cloud(200, 92, 0.9, { tone: "#e6ecef" }) +
    cloud(82, 100, 0.8, { tone: "#e6ecef" }) +
    hills(240, 132, { far: 0.6, amp: 14 }) +
    ground(240, 134, 46, "grass"),
  rainy: () =>
    sky(240, 180, "storm") +
    cloud(58, 36, 1.2, { dark: true }) +
    cloud(158, 30, 1.5, { dark: true }) +
    hills(240, 124, { far: 0.65, amp: 12 }) +
    ground(240, 126, 54, "grass") +
    rain(10, 40, 220, 130, { n: 70, seed: 8 }) +
    puddle(64, 160, 34) +
    puddle(196, 168, 28) +
    person(138, 168, 78, {
      pose: "stand",
      top: "#f2c335",
      bottom: P.navy,
      hairStyle: "puffs",
      skin: "#8a5a3a",
      shoes: "#c8553d",
    }) +
    umbrella(147, 128, 30, P.coral),
  windy: () => {
    const tilt = (x, y, body, a) => `<g transform="rotate(${a} ${x} ${y})">${body}</g>`;
    return (
      outdoor("day", 128) +
      tilt(60, 150, tree(60, 150, 0.8, { kind: "round", seed: 3 }), 14) +
      // kite
      poly(
        [
          [168, 26],
          [196, 54],
          [168, 90],
          [140, 54],
        ],
        "#d0473a",
      ) +
      poly(
        [
          [168, 26],
          [196, 54],
          [168, 54],
        ],
        "#f2c335",
      ) +
      poly(
        [
          [168, 54],
          [168, 90],
          [140, 54],
        ],
        "#f2c335",
      ) +
      stroke("M168 90 Q158 108 172 122 Q184 134 170 148", P.ink, 1.6, 'stroke-dasharray="1 0"') +
      [
        [160, 104],
        [176, 124],
        [164, 140],
      ]
        .map(([bx, by], i) =>
          poly(
            [
              [bx - 7, by - 4],
              [bx + 7, by - 4],
              [bx, by + 5],
            ],
            i % 2 ? "#3b7dc4" : "#d0473a",
          ),
        )
        .join("") +
      stroke("M10 56 q18 -10 36 0 t36 0 t30 -2", "#ffffff", 3, 'opacity=".95"') +
      stroke("M20 88 q16 -9 32 0 t32 0", "#ffffff", 3, 'opacity=".9"') +
      stroke("M128 114 q14 -8 28 0 t28 0", "#ffffff", 2.6, 'opacity=".85"') +
      ellipse(104, 70, 6, 3, P.leaf, 'transform="rotate(-25 104 70)"') +
      ellipse(122, 126, 6, 3, P.leafLight, 'transform="rotate(20 122 126)"') +
      ellipse(206, 112, 6, 3, "#e0893a", 'transform="rotate(-15 206 112)"')
    );
  },
  snowy: () => {
    const sk = rect(
      0,
      0,
      240,
      180,
      vgrad([
        [0, "#b9c7d4"],
        [1, "#e1e9ef"],
      ]),
    );
    return (
      sk +
      ground(240, 116, 64, "snow") +
      tree(54, 138, 0.95, { kind: "pine" }) +
      tree(206, 132, 0.7, { kind: "pine", seed: 4 }) +
      // snowman
      contact(128, 158, 36, 6, 0.2) +
      circle(128, 140, 24, "#ffffff") +
      circle(128, 108, 17, "#ffffff") +
      circle(128, 84, 12, "#ffffff") +
      circle(124, 81, 1.8, P.ink) +
      circle(132, 81, 1.8, P.ink) +
      poly(
        [
          [128, 85],
          [140, 88],
          [128, 90],
        ],
        P.orange,
      ) +
      circle(128, 104, 2, P.ink) +
      circle(128, 114, 2, P.ink) +
      rect(114, 76, 28, 4, P.ink) +
      rect(120, 62, 16, 15, P.ink) +
      rect(112, 96, 32, 6, P.coral) +
      line(106, 106, 88, 96, P.barkDark, 2.6) +
      line(150, 106, 168, 96, P.barkDark, 2.6) +
      flakes(46, 11, 240, 150)
    );
  },
  stormy: () =>
    rect(
      0,
      0,
      240,
      180,
      vgrad([
        [0, "#3d4856"],
        [1, "#6c7a88"],
      ]),
    ) +
    cloud(60, 40, 1.5, { dark: true }) +
    cloud(170, 34, 1.7, { dark: true }) +
    cloud(118, 70, 1.3, { dark: true }) +
    bolt(120, 66, 1.15) +
    rect(
      0,
      132,
      240,
      48,
      vgrad([
        [0, "#2f5a7a"],
        [1, "#1c3a55"],
      ]),
    ) +
    stroke(
      "M0 142 q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0",
      "#8fb7cf",
      2.4,
      'opacity=".7"',
    ) +
    rain(0, 70, 240, 100, { n: 90, seed: 4, o: 0.75 }),

  // ── Around town ────────────────────────────────────────────────────────────────────
  library: () =>
    room() +
    bookshelf(34, 150, 112, 128) +
    // stack of books and a lamp
    rect(160, 146, 56, 11, P.coral, 'rx="2"') +
    rect(164, 135, 48, 11, P.teal, 'rx="2"') +
    rect(158, 124, 54, 11, P.gold, 'rx="2"') +
    rect(166, 113, 44, 11, P.navy, 'rx="2"') +
    contact(188, 158, 34, 4, 0.2) +
    rect(172, 160, 2, 0, "none") +
    // open book
    path("M170 160 Q188 150 206 160 V168 Q188 158 170 168Z", "#ffffff") +
    stroke("M188 152 V164", "#c9b08a", 1.4),
  market: () => {
    const fruit = [
      [60, P.red],
      [76, P.orange],
      [92, P.red],
      [108, P.yellow],
      [124, P.green],
      [140, P.orange],
      [156, P.red],
    ]
      .map(
        ([x, c]) =>
          circle(x + 20, 104, 8, c) + circle(x + 18, 101, 2.4, light(c, 0.5), 'opacity=".7"'),
      )
      .join("");
    return (
      outdoor("day", 112, "pavement", false) +
      stall(40, 150, 160, { awning: P.coral, goods: rect(56, 96, 128, 6, "#a8703f") + fruit }) +
      tree(14, 110, 0.55) +
      tree(228, 110, 0.5, { seed: 2 }) +
      rrect(52, 134, 16, 12, 2, P.leaf) +
      rrect(172, 134, 16, 12, 2, P.gold)
    );
  },
  park: () =>
    outdoor("day", 112) +
    sun(204, 34, 16) +
    tree(46, 150, 0.72, { kind: "oak", seed: 2 }) +
    pond(130, 170, 36, 7) +
    bench(86, 140, 78) +
    swings(152, 148, 80, 74) +
    tuft(24, 166, 1.2) +
    tuft(220, 160, 1.1),
  school: () =>
    outdoor("day", 128, "grass", false) +
    building(22, 150, 124, 104, {
      color: P.brick,
      windows: [4, 1],
      roof: "flat",
      door: true,
      trim: "#fbf6ec",
    }) +
    // flag
    rect(160, 52, 3, 100, "#8a97a8") +
    path("M163 54 h26 v16 h-26Z", P.coral) +
    path("M163 54 h12 v8 h-12Z", P.navy) +
    bus(194, 160, 0.78),
  home: () =>
    outdoor("day", 120) +
    tree(30, 156, 0.7, { kind: "round", seed: 5 }) +
    house(70, 158, 112, 82, { color: "#f1e4cf", roof: P.coral, door: P.teal }) +
    rect(150, 32, 12, 24, P.brick) +
    circle(158, 24, 5, "#ffffff", 'opacity=".8"') +
    circle(166, 14, 7, "#ffffff", 'opacity=".6"') +
    fence(190, 240, 160, 28) +
    flower(24, 172, 0.9, { color: P.coral }),
  street: () => {
    const cross = Array.from({ length: 6 }, (_, i) =>
      rect(40 + i * 18, 128, 11, 40, "#ffffff", 'opacity=".9"'),
    ).join("");
    return (
      sky(240, 180, "day") +
      building(0, 112, 56, 70, { color: "#d8b78a", windows: [2, 2], door: false }) +
      building(60, 112, 62, 96, { color: P.brick, windows: [2, 3], door: false }) +
      building(126, 112, 52, 60, { color: "#9bb7c9", windows: [2, 2], door: false }) +
      building(182, 112, 58, 80, { color: "#e0b25a", windows: [2, 2], door: false }) +
      rect(0, 112, 240, 12, "#cfccc4") +
      road(240, 124, 56, { dashes: true, curb: false }) +
      cross +
      rect(0, 180, 0, 0, "none") +
      bus(48, 152, 0.62) +
      car(180, 168, 0.9, P.blue) +
      rect(222, 66, 4, 50, "#4a525c") +
      rrect(214, 56, 20, 22, 4, "#2b2f36") +
      circle(224, 62, 4, P.red) +
      circle(224, 72, 4, "#f2c335") +
      circle(224, 82, 4, "#3f9b4f", 'opacity=".4"')
    );
  },

  // ── Classroom ──────────────────────────────────────────────────────────────────────
  desk: () =>
    room() +
    tr(
      94,
      170,
      desk(-70, 0, 140) +
        tr(-28, -58, PROPS.book(P.teal), 1.7) +
        tr(26, -60, PROPS.pencil(), 1.6) +
        tr(-52, -54, PROPS.paper(), 1.1) +
        chair(92, 0, { color: P.coral, facing: -1 }),
      1.3,
    ),
  chair: () => room() + tr(120, 164, chair(0, 0, { color: P.teal }), 2.6),
  clock: () => room() + tr(120, 90, clock(0, 0, 16), 4.4),
  bookshelf: () => room() + bookshelf(64, 164, 112, 150),
  board: () => {
    const marks =
      stroke("M20 28 q10 -10 20 0 t20 0", "#ffffff", 2.6) +
      poly(
        [
          [110, 24],
          [130, 24],
          [120, 8],
        ],
        "none",
        'stroke="#ffffff" stroke-width="2.6"',
      ) +
      circle(160, 20, 11, "none", 'stroke="#ffffff" stroke-width="2.6"') +
      rect(18, 58, 24, 24, "none", 'stroke="#ffffff" stroke-width="2.6"') +
      stroke("M70 70 H150 M70 82 H130", "#f2c335", 2.6) +
      stroke("M170 60 l12 20 l12 -20", "#ffffff", 2.6);
    return (
      room() +
      board(30, 22, 180, 100, { kind: "chalk", marks: tr(34, 38, marks) }) +
      rect(66, 134, 36, 5, "#ffffff", 'rx="2"') +
      rect(112, 134, 22, 5, "#f2c335", 'rx="2"')
    );
  },
  window: () => {
    const view = clipRect(
      74,
      24,
      92,
      104,
      2,
      rect(74, 24, 92, 104, "#bfe0ee") +
        cloud(112, 52, 0.55) +
        hills(240, 108, { far: 0.5, amp: 10 }) +
        rect(74, 104, 92, 30, P.grass) +
        tree(130, 112, 0.5, { kind: "round", seed: 6 }),
    );
    return (
      room() +
      wallWindow(74, 24, 92, 104, { view: "day", curtain: P.coral }).replace(
        /<rect x="74" y="24" width="92" height="104" fill="url\(#[^)]+\)"\/>/,
        (m) => m + view,
      )
    );
  },

  // ── Plants and animals ─────────────────────────────────────────────────────────────
  tree: () =>
    outdoor("day", 128) +
    tree(120, 166, 0.98, { kind: "round", seed: 7 }) +
    tuft(40, 164, 1.3) +
    tuft(200, 170, 1.2),
  flower: () => {
    const bee =
      ellipse(176, 56, 8, 5.4, P.yellow) +
      rect(173, 51, 2.6, 10, P.ink, 'opacity=".75"') +
      rect(179, 51, 2.6, 10, P.ink, 'opacity=".75"') +
      ellipse(172, 49, 5, 3, "#ffffff", 'opacity=".8"') +
      ellipse(180, 49, 5, 3, "#ffffff", 'opacity=".8"');
    return (
      outdoor("day", 132) +
      flower(112, 182, 2.7, { color: P.coral }) +
      bee +
      tuft(36, 168, 1.3) +
      tuft(206, 172, 1.2)
    );
  },
  leaf: () =>
    rect(
      0,
      0,
      240,
      180,
      vgrad([
        [0, "#e6f1e0"],
        [1, "#cfe5c8"],
      ]),
    ) +
    tr(
      120,
      92,
      `<g transform="rotate(28)">${contact(0, 78, 38, 7, 0.14)}${leafShape(46, 74, P.leaf, P.leafDark)}</g>`,
    ) +
    path("M164 128 C170 140 170 148 164 150 C158 148 158 140 164 128Z", "#bfe9f6") +
    circle(163, 143, 2, "#ffffff", 'opacity=".9"'),
  bird: () =>
    outdoor("day", 140) +
    stroke("M0 100 Q80 92 150 104 T240 96", P.bark, 7) +
    path("M174 102 q-8 -16 6 -24 q4 12 -6 24Z", P.leaf) +
    path("M196 98 q2 -20 18 -22 q-2 14 -18 22Z", P.leafLight) +
    path("M26 102 q-8 -14 4 -22 q6 10 -4 22Z", P.leaf) +
    bird(112, 60, 4.4, { color: P.coral }),
  dog: () =>
    outdoor("day", 118) +
    dog(112, 164, 2.0, { color: "#a8703f" }) +
    tuft(36, 166, 1.3) +
    tuft(208, 172, 1.2),
  cat: () =>
    outdoor("day", 118) +
    cat(120, 166, 2.3, { color: "#e8954a" }) +
    tuft(36, 168, 1.3) +
    tuft(208, 172, 1.2),
};

export const SCENE_IDS = Object.keys(SCENES);
