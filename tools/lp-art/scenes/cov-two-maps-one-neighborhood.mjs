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
  tr,
  vgrad,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { lightShaft, room, shelf } from "../lib/e.mjs";
import { handAt } from "../lib/f.mjs";
import { magnifier } from "../lib/g.mjs";

// Three middle-school students lean over a long table to compare two maps of their neighborhood. The old map on the
// left is yellowed paper with faded ink: a curving river, crowded little blocks and grey factory roofs. The new map on
// the right is bright: the same curving river, larger blocks, green parks and a wide road. One student holds a
// magnifying glass over the old map, one leans over the new map, one takes notes. An old framed photo of a factory
// hangs on the wall behind them. No words and no symbols that answer a question (no rail line, trail or schools).

const f1 = (n) => n.toFixed(1);

/** The river: the same curve on both maps (local map units 220 x 150). */
const RIVER = "M-4 30 C60 26 92 52 104 84 C116 116 160 132 224 126";

/** Draw a map in local units; `old` gives the faded 1925 look. */
const mapArt = (old) => {
  const W = 220;
  const H = 150;
  const paper = old ? "#e9d3a2" : "#f8f5ec";
  const ink = old ? "#8a6a44" : "#5d6772";
  let b = rect(4, 6, W, H, "#1c2f4a", 'opacity=".18"');
  b += rect(0, 0, W, H, paper);
  if (old) {
    b += rect(0, 0, W, H, "none", `stroke="#c9a66a" stroke-width="5" opacity=".6"`);
    b +=
      ellipse(170, 40, 34, 20, "#d9bd84", 'opacity=".5"') +
      ellipse(40, 120, 26, 14, "#dcc28c", 'opacity=".5"');
  } else b += rect(0, 0, W, H, "none", `stroke="#d8dde2" stroke-width="3"`);
  // river band
  b += stroke(RIVER, old ? "#9fb7a8" : P.waterLight, 16, 'fill="none" stroke-linecap="round"');
  b += stroke(RIVER, old ? "#86a293" : P.water, 6, 'fill="none" opacity=".6"');
  const R = rng(old ? 5 : 9);
  if (old) {
    // factories along the river: grey sawtooth roofs
    for (const [x, y] of [
      [18, 46],
      [46, 50],
      [124, 106],
      [154, 112],
      [186, 104],
    ]) {
      b +=
        rect(x, y, 22, 12, "#9a9488") +
        path(`M${x} ${y} l5.5 -6 v6 l5.5 -6 v6 l5.5 -6 v6 l5.5 -6 v6Z`, "#857f73");
    }
    // crowded small houses on narrow streets
    for (let gy = 70; gy < 140; gy += 17)
      for (let gx = 6; gx < 88; gx += 20)
        if (R() > 0.12)
          b +=
            rect(gx, gy, 16, 13, "#c29a68", 'opacity=".8"') +
            rect(gx, gy + 10, 16, 3, "#a8814f", 'opacity=".8"');
    for (let gx = 40; gx < 206; gx += 20)
      if (R() > 0.15) b += rect(gx, 4, 16, 12, "#c29a68", 'opacity=".75"');
    b += rect(150, 40, 26, 20, "#a8b98a", 'opacity=".8"');
    // a faded ink compass and a key box
    b +=
      rect(176, 120, 38, 24, "#f0dfb6") +
      stroke("M180 128h10M180 134h14M180 140h8", ink, 1.2, 'opacity=".7"');
    // a crease across the old paper
    b +=
      line(110, 0, 108, H, "#c9a66a", 1.4, 'opacity=".7"') +
      line(0, 74, W, 76, "#c9a66a", 1.2, 'opacity=".5"');
  } else {
    // a wide road crossing the map
    b += stroke("M-4 112 C40 100 70 60 120 40 C150 28 190 18 224 14", "#c3c7cc", 9, 'fill="none"');
    b += stroke(
      "M-4 112 C40 100 70 60 120 40 C150 28 190 18 224 14",
      "#ffffff",
      1.4,
      'fill="none" stroke-dasharray="5 4"',
    );
    // larger blocks in soft colours
    const blocks = [
      [10, 66, 26, 18, "#f3cd6f"],
      [44, 70, 22, 22, "#e98a6c"],
      [12, 120, 34, 18, "#cfe6f2"],
      [58, 112, 22, 26, "#f3cd6f"],
      [140, 54, 30, 18, "#e98a6c"],
      [178, 46, 32, 22, "#cfe6f2"],
      [150, 82, 24, 20, "#f3cd6f"],
      [30, 4, 30, 16, "#cfe6f2"],
      [78, 6, 24, 18, "#e98a6c"],
    ];
    for (const [x, y, w, h, c] of blocks)
      b += rrect(x, y, w, h, 2, c) + rect(x, y + h - 3, w, 3, shade(c, 0.18));
    // green parks with little trees
    for (const [x, y, w, h] of [
      [112, 4, 34, 22],
      [186, 76, 30, 24],
      [88, 92, 20, 16],
      [8, 40, 24, 16],
    ]) {
      b +=
        rrect(x, y, w, h, 4, P.grassLight) +
        circle(x + w * 0.35, y + h * 0.5, 3.2, P.leaf) +
        circle(x + w * 0.65, y + h * 0.45, 3.6, P.leafDark);
    }
    // key box and compass
    b += rect(170, 116, 44, 28, "#ffffff", `stroke="#d8dde2" stroke-width="1"`);
    for (const [i, c] of [
      [0, P.grassLight],
      [1, "#f3cd6f"],
      [2, "#c3c7cc"],
    ])
      b +=
        rect(174, 120 + i * 8, 6, 5, c) +
        line(184, 122.5 + i * 8, 208, 122.5 + i * 8, "#9aa7b4", 1.2);
    b +=
      path("M196 30 l4 12 l-4 -3 l-4 3Z", P.coral) +
      path("M196 54 l4 -12 l-4 3 l-4 -3Z", "#9aa7b4");
  }
  return b;
};

/** Place a map on the table top with an affine squash so it lies flat. */
const onTable = (x, y, sx, sy, shear, body) =>
  `<g transform="matrix(${sx} 0 ${f1(shear)} ${sy} ${x} ${y})">${body}</g>`;

/** An old framed photograph: factory with smokestacks, in sepia. */
const oldPhoto = (x, y, w, h) => {
  let b =
    rect(x - 8, y - 8, w + 16, h + 16, P.woodDark) + rect(x - 4, y - 4, w + 8, h + 8, "#f1e8d4");
  b += rect(
    x,
    y,
    w,
    h,
    vgrad([
      [0, "#d9c7a4"],
      [1, "#b9a27b"],
    ]),
  );
  b +=
    rect(x + 10, y + h * 0.45, w * 0.7, h * 0.55, "#7d6a52") +
    path(`M${x + 10} ${y + h * 0.45} l10 -10 v10 l10 -10 v10 l10 -10 v10 l10 -10 v10Z`, "#6e5c46");
  b +=
    rect(x + w * 0.62, y + h * 0.12, 7, h * 0.4, "#6e5c46") +
    rect(x + w * 0.78, y + h * 0.2, 6, h * 0.32, "#6e5c46");
  b +=
    ellipse(x + w * 0.68, y + h * 0.08, 10, 5, "#a89272", 'opacity=".7"') +
    ellipse(x + w * 0.83, y + h * 0.12, 8, 4, "#a89272", 'opacity=".7"');
  b += rect(x, y + h * 0.92, w, h * 0.08, "#6e5c46");
  return g(rect(x - 4, y + 6, w + 16, h + 14, "#1c2f4a", 'opacity=".12"') + b);
};

/** A pinned paper map drawing on the wall (just shapes). */
const notebook = () =>
  g(
    rrect(-14, -10, 28, 20, 2, "#fbf6ec") +
      rect(-14, -10, 4, 20, P.coral) +
      stroke("M-7 -4h17M-7 1h15M-7 6h12", "#a9b3bd", 1.2),
  );

const FLOOR = 250;
const TOP_BACK = 262; // back edge of the table top
const TOP_FRONT = 336; // front edge

const kidA = { pose: "point", age: "adult", facing: 1 }; // magnifier, at left
const kidB = { pose: "hold", age: "adult", facing: -1 }; // leans over the new map, at right
const kidC = { pose: "read", age: "adult", facing: 1 }; // takes notes, centre

export default {
  file: "cov-two-maps-one-neighborhood.svg",
  w: 640,
  h: 400,
  title:
    "Three students lean over a table to compare two maps of the same neighborhood. The old map is yellowed and faded, and the new map is bright and colorful. Both show the same curving river. One student holds a magnifying glass, one leans in, and one takes notes.",
  draw: () => {
    const [ax, ay] = handAt(150, 338, 186, kidA);
    const [bx, by] = handAt(496, 338, 188, kidB);
    return (
      room(640, 400, FLOOR, { wall: "#ece2cf" }) +
      wallWindow(36, 46, 92, 110, { view: "day" }) +
      lightShaft(
        [
          [36, 164],
          [128, 164],
          [260, FLOOR],
          [80, FLOOR],
        ],
        0.15,
      ) +
      oldPhoto(220, 50, 120, 84) +
      g(
        rrect(372, 52, 96, 72, 3, "#fbf6ec") +
          rect(372, 52, 96, 72, "none", `stroke="#d8cbb3" stroke-width="2"`) +
          stroke("M386 108 C410 96 420 70 456 66", P.water, 5, 'fill="none" opacity=".7"') +
          circle(420, 52, 3, P.coral),
      ) +
      shelf(512, FLOOR + 2, 110, 150, { seed: 21, color: "#9a6a44", shelves: 3 }) +
      // students behind the table
      person(150, 338, 186, {
        ...kidA,
        skin: SKIN[1],
        hair: HAIR[2],
        hairStyle: "short",
        top: P.gold,
        bottom: "#3e4a5c",
        glasses: true,
        mouth: "o",
      }) +
      person(322, 340, 180, {
        ...kidC,
        skin: SKIN[4],
        hair: HAIR[0],
        hairStyle: "braid",
        top: P.teal,
        bottom: "#2f4858",
        mouth: "smile",
        item: notebook(),
      }) +
      person(496, 338, 188, {
        ...kidB,
        skin: SKIN[3],
        hair: "#2f4858",
        hairStyle: "hijab",
        top: P.coral,
        bottom: "#3e4a5c",
        mouth: "open",
      }) +
      // the table
      g(
        contact(320, 384, 300, 10, 0.18) +
          rect(70, TOP_FRONT + 10, 12, 46, P.woodDark) +
          rect(558, TOP_FRONT + 10, 12, 46, P.woodDark) +
          path(
            `M96 ${TOP_BACK} H544 L608 ${TOP_FRONT} H32Z`,
            vgrad([
              [0, light(P.wood, 0.12)],
              [1, P.wood],
            ]),
          ) +
          rect(32, TOP_FRONT, 576, 14, shade(P.wood, 0.25)) +
          rect(32, TOP_FRONT, 576, 3, light(P.wood, 0.2)),
      ) +
      // the two maps lying on the table
      onTable(112, TOP_BACK + 6, 0.92, 0.44, -0.34, mapArt(true)) +
      onTable(334, TOP_BACK + 6, 0.92, 0.44, 0.34, mapArt(false)) +
      // pencils on the table
      g(
        rrect(286, 318, 46, 5, 2, P.gold, 'transform="rotate(-12 309 320)"') +
          rrect(300, 326, 40, 5, 2, P.teal, 'transform="rotate(8 320 328)"'),
      ) +
      // hands and props drawn over the maps
      magnifier(ax + 4, ay + 62, 28, {
        deg: 274,
        rim: P.navy,
        handle: P.coral,
        inner:
          rect(ax - 30, ay + 28, 70, 70, "#e9d3a2") +
          stroke(`M${ax - 30} ${ay + 84} q30 -4 70 6`, "#9fb7a8", 14, 'fill="none"') +
          rect(ax - 14, ay + 58, 34, 16, "#9a9488") +
          path(`M${ax - 14} ${ay + 58} l8.5 -9 v9 l8.5 -9 v9 l8.5 -9 v9 l8.5 -9 v9Z`, "#857f73"),
      }) +
      circle(ax, ay, 5.2, SKIN[1]) +
      circle(bx, by, 5, SKIN[3])
    );
  },
};
