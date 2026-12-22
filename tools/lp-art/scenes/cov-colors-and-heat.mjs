import {
  circle,
  cloud,
  contact,
  ellipse,
  fence,
  g,
  HAIR,
  light,
  line,
  P,
  path,
  person,
  poly,
  rect,
  rgrad,
  rng,
  rrect,
  SKIN,
  shade,
  sky,
  slide,
  stroke,
  sun,
  swings,
  tr,
  tree,
  tuft,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { clipboard } from "../lib/d.mjs";
import { floorSitter } from "../lib/e.mjs";

// The Color Test, at the start: three jars of the same cold water, one wrapped in black paper, one in white paper,
// one in silver foil, a thermometer in each, side by side in one sunny spot on the playground. Every thermometer
// shows the same low starting level, so the picture never says which jar got warmest. Kofi kneels with the record
// sheet, his friend (white backpack) looks on, Ms. Lindqvist checks her watch, and Kofi's black backpack waits on
// the bench.

const W = 640;
const H = 400;
const GROUND = 300;
const f = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** A glass jar wrapped in paper/foil, water showing at the open top, a thermometer standing in it. */
function jar(X, Y, kind, sc = 0.82) {
  const x = 0;
  const y = 0;
  const w = 62;
  const h = 92;
  const x0 = x - w / 2;
  let b = contact(x, y, w * 0.62, 5, 0.26);
  // shadow cast away from the sun (sun is upper right)
  b += path(
    `M${x0 + 4} ${y} L${x0 - 30} ${y + 14} L${x0 + w - 24} ${y + 16} L${x0 + w} ${y}Z`,
    "#1c2f4a",
    'opacity=".12"',
  );
  // glass body behind the wrap (visible as rim)
  b += rrect(x0, y - h, w, h, 8, "#d9eef4", 'opacity=".9"');
  // thermometer standing in the water, leaning a little; every one at the same starting level
  const tx = x + 8;
  const top = y - h - 54;
  const t =
    rrect(tx - 4.5, top, 9, 84, 4.5, "#ffffff") +
    rrect(tx - 4.5, top, 9, 84, 4.5, "none", 'stroke="#b9c8cf" stroke-width="1.2"') +
    rect(tx - 1.4, top + 44, 2.8, 40, P.red) +
    circle(tx, top + 84, 6, P.red) +
    circle(tx - 1.6, top + 82.4, 1.8, "#ffffff", 'opacity=".6"') +
    stroke(
      Array.from({ length: 7 }, (_, i) => `M${f(tx + 1.5)} ${f(top + 10 + i * 8)}h3`).join(""),
      "#8a9aa3",
      1,
    );
  const therm = `<g transform="rotate(6 ${f(tx)} ${f(y - h)})">${t}</g>`;
  b += therm;
  const wrapTop = y - h + 18;
  let wrap;
  if (kind === "black") {
    wrap = vgrad(
      [
        [0, "#3a4350"],
        [1, "#1f262f"],
      ],
      { x1: 0, y1: 0, x2: 1, y2: 0 },
    );
    b += rrect(x0 - 1, wrapTop, w + 2, h - 18, 6, wrap);
    b += rect(x0 + 8, wrapTop + 4, 6, h - 30, "#6a7684", 'opacity=".55"');
    b += line(x0 + 4, wrapTop + 30, x0 + w - 4, wrapTop + 34, "#11161c", 1.4, 'opacity=".6"');
  } else if (kind === "white") {
    wrap = vgrad(
      [
        [0, "#ffffff"],
        [0.7, "#f1ede4"],
        [1, "#d8d2c6"],
      ],
      { x1: 0, y1: 0, x2: 1, y2: 0 },
    );
    b += rrect(x0 - 1, wrapTop, w + 2, h - 18, 6, wrap);
    b += line(x0 + 4, wrapTop + 30, x0 + w - 4, wrapTop + 34, "#d3cbbd", 1.4);
  } else {
    wrap = vgrad(
      [
        [0, "#f2f5f7"],
        [0.25, "#aab3bb"],
        [0.5, "#e8edf0"],
        [0.75, "#8e98a2"],
        [1, "#c9d0d6"],
      ],
      { x1: 0, y1: 0, x2: 1, y2: 0 },
    );
    b += rrect(x0 - 1, wrapTop, w + 2, h - 18, 6, wrap);
    // crinkles
    const R = rng(5);
    let d = "";
    for (let i = 0; i < 6; i++) {
      const cx = x0 + 6 + R() * (w - 12);
      const cy = wrapTop + 6 + R() * (h - 32);
      d += `M${f(cx)} ${f(cy)} l${f(3 + R() * 4)} ${f(2 + R() * 3)}`;
    }
    b +=
      stroke(d, "#ffffff", 1.2, 'opacity=".6"') +
      stroke(
        d.replace(/M(\S+) (\S+)/g, (_m, a, c) => `M${f(+a + 1.5)} ${f(+c + 1.5)}`),
        "#7d8892",
        1,
        'opacity=".5"',
      );
    b += ellipse(x0 + w * 0.68, wrapTop + 20, 6, 16, "#ffffff", 'opacity=".7"');
  }
  // water seen above the wrap, rim, glint
  b += rect(x0 + 3, y - h + 8, w - 6, 10, P.waterLight, 'opacity=".8"');
  b += ellipse(x, y - h + 8, w / 2 - 3, 3, light(P.waterLight, 0.4));
  b +=
    rrect(x0 - 3, y - h - 4, w + 6, 8, 3, "#e3f0f4") + rect(x0 - 3, y - h - 1, w + 6, 2, "#b6ccd4");
  b += rect(x0 + 5, y - h + 2, 3, 14, "#ffffff", 'opacity=".8"');
  return tr(X, Y, b, sc);
}

export default {
  file: "cov-colors-and-heat.svg",
  w: W,
  h: H,
  title:
    "On a sunny school playground, three glass jars of water stand side by side. One is wrapped in black paper, one in white paper and one in shiny silver foil, and each has a thermometer in it. A boy kneels to write on a clipboard while a friend and their teacher watch.",
  draw() {
    let s = "";
    s += sky(W, GROUND, "day");
    s += sun(560, 62, 30);
    s += cloud(150, 54, 0.7, { tone: "#f6f8fa" }) + cloud(360, 34, 0.5, { tone: "#eef3f6" });
    // school building at left, behind the fence
    s +=
      rect(0, 128, 230, 160, P.brick) +
      rect(0, 128, 230, 10, shade(P.brick, 0.3)) +
      rect(170, 138, 60, 150, shade(P.brick, 0.12), 'opacity=".6"');
    for (const [wx, wy] of [
      [22, 156],
      [86, 156],
      [150, 156],
      [22, 214],
      [86, 214],
    ]) {
      s +=
        rect(wx - 3, wy - 3, 44, 40, P.ivory) +
        rect(
          wx,
          wy,
          38,
          34,
          vgrad([
            [0, "#cfe9f2"],
            [1, "#8fc0d6"],
          ]),
        ) +
        line(wx + 19, wy, wx + 19, wy + 34, P.ivory, 2) +
        path(
          `M${wx} ${wy + 34} L${wx + 22} ${wy} L${wx + 30} ${wy} L${wx + 8} ${wy + 34}Z`,
          "#ffffff",
          'opacity=".3"',
        );
    }
    s +=
      rect(154, 226, 54, 62, P.ivory) +
      rect(158, 230, 46, 58, P.teal) +
      line(181, 230, 181, 288, shade(P.teal, 0.3), 2);
    // far grass, trees, play equipment
    s += rect(
      230,
      236,
      W - 230,
      64,
      vgrad([
        [0, P.grassLight],
        [1, P.grass],
      ]),
    );
    s += rect(0, 288, 230, 12, P.grass);
    s += tree(276, 262, 0.62, { seed: 4, tone: "#5a9a62" });
    s += swings(450, 270, 110, 84, { seats: 2 });
    s += slide(330, 268, 70, { color: P.gold });
    s += fence(0, W, 290, 30);
    // playground blacktop in the foreground, warm with sunlight
    s += rect(
      0,
      GROUND - 6,
      W,
      H - GROUND + 6,
      vgrad([
        [0, "#a9a69e"],
        [1, "#8e8b84"],
      ]),
    );
    s += path(
      `M240 ${GROUND - 6} L640 ${GROUND - 6} L640 ${H} L170 ${H}Z`,
      rgrad(
        [
          [0, "#fff1c8", 0.35],
          [1, "#fff1c8", 0],
        ],
        { cx: 0.6, cy: 0.4, r: 0.6 },
      ),
    );
    // painted hopscotch line pieces and a crack, for texture
    s += stroke("M30 380 l60 -6M18 340 q40 6 70 -2", "#f4efe6", 3, 'opacity=".55"');
    s += stroke("M560 330 l18 10 l-6 14 l16 12", "#6f6c66", 1.4, 'opacity=".5"');
    // sun rays reaching the jars
    s += poly(
      [
        [560, 62],
        [300, 300],
        [470, 300],
      ],
      "#fff3c4",
      'opacity=".16"',
    );

    // bench with Kofi's black backpack
    s += tr(
      8,
      0,
      `${contact(560, 356, 66, 6, 0.24)}${rect(510, 318, 6, 38, "#56606b")}${rect(608, 318, 6, 38, "#56606b")}${rrect(498, 308, 128, 12, 3, P.wood)}${rect(498, 316, 128, 3, P.woodDark, 'opacity=".5"')}${rrect(532, 262, 50, 50, 12, "#2a313a")}${rrect(540, 274, 34, 22, 6, "#39424d")}${stroke("M542 264 Q557 244 572 264", "#2a313a", 5)}${rect(536, 270, 4, 30, "#4a5562", 'opacity=".7"')}`,
    );

    // the three jars in one sunny spot, on a flat board
    // Ms. Lindqvist, teacher, standing just behind the board, holding a stopwatch
    s += person(500, 326, 160, {
      skin: SKIN[0],
      hair: HAIR[4],
      hairStyle: "long",
      top: P.teal,
      bottom: "#3e4a5c",
      age: "adult",
      pose: "hold",
      facing: -1,
      glasses: true,
      item: `${circle(0, -4, 6, "#e3e8ec")}${circle(0, -4, 4.2, "#ffffff")}${line(0, -4, 0, -7, P.ink, 1.2)}${rect(-1.5, -12, 3, 3, "#9aa3ad")}`,
    });
    s += contact(342, 350, 112, 9, 0.22);
    s +=
      rrect(232, 340, 222, 12, 3, P.woodLight) +
      rect(232, 348, 222, 4, P.woodDark, 'opacity=".55"');
    s += jar(282, 342, "black");
    s += jar(343, 342, "white");
    s += jar(404, 342, "silver");

    // Kofi kneeling at the left with the record sheet
    s += floorSitter(
      196,
      376,
      132,
      { skin: SKIN[5], hair: HAIR[0], hairStyle: "short", top: P.gold, bottom: P.navy },
      "hold",
    );
    s += tr(226, 318, clipboard(1.7));
    // friend in the white backpack, leaning in to look
    s += person(104, 384, 132, {
      skin: SKIN[1],
      hair: HAIR[2],
      hairStyle: "puffs",
      top: P.coral,
      bottom: "#3e4a5c",
      pose: "point",
      facing: 1,
      backpack: "#f4f1ea",
      mouth: "o",
    });
    s += tuft(610, 396, 1.1, "#7d8a5a");
    return s;
  },
};
