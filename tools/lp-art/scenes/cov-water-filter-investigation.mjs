import {
  circle,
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
  vgrad,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { beaker, cam, goggles, labBench, lightPatch, room, shelfJars } from "../lib/f.mjs";

// Cover for "Testing two water filters": two middle-school students in goggles at a lab bench, about to build
// two bottle filters. On the bench: a beaker of muddy water, a cup of small rocks, a cup of sand, a dish of
// cotton balls and a timer. The filters are still empty, so the picture shows the setup, not the result.

const benchY = 298;
const muddy = "#9a7448";

/** A cut plastic bottle turned upside down in a ring stand, over an empty collecting jar. */
const filterRig = (x, y, k = 0.82) => {
  let s = "";
  // stand: base, rod, clamp arm
  s +=
    rrect(x - 44, y - 7, 88, 7, 3, "#4b5a69") + rect(x - 44, y - 7, 88, 2, light("#4b5a69", 0.3));
  s += rect(x + 30, y - 168, 5, 162, "#6f7d8a") + rect(x + 30, y - 168, 1.6, 162, "#a9b5bf");
  s += rect(x + 10, y - 128, 24, 5, "#6f7d8a") + circle(x + 32, y - 125, 4.5, "#4b5a69");
  // collecting jar (empty)
  s += ellipse(x, y - 7, 24, 3.2, "#1c2f4a", 'opacity=".14"');
  s += path(`M${x - 20} ${y - 56}h40v46q0 4 -4 4h-32q-4 0 -4 -4Z`, "#e6f2f5", 'opacity=".9"');
  s +=
    rect(x - 22, y - 59, 44, 4, "#d3e3e8") +
    rect(x - 16, y - 52, 3.5, 40, "#ffffff", 'opacity=".7"');
  // ring clamp
  s += ellipse(x, y - 124, 26, 5, "none", 'stroke="#56636f" stroke-width="3.4"');
  // inverted bottle: wide cut top, tapering to the neck at the bottom
  s += path(
    `M${x - 25} ${y - 160} L${x + 25} ${y - 160} L${x + 25} ${y - 112} Q${x + 25} ${y - 98} ${x + 8} ${y - 88} L${x + 6} ${y - 74} L${x - 6} ${y - 74} L${x - 8} ${y - 88} Q${x - 25} ${y - 98} ${x - 25} ${y - 112}Z`,
    "#e3f1f5",
    'opacity=".88"',
  );
  s += ellipse(x, y - 160, 25, 4.5, "#cfe3ea") + ellipse(x, y - 160, 21, 3, "#f4fafc");
  s += rect(x - 7.5, y - 78, 15, 6, "#3f8fb0");
  s += rect(x - 19, y - 154, 4, 46, "#ffffff", 'opacity=".75"');
  s += path(`M${x + 14} ${y - 154}h4v40q0 8 -5 13h-3q5 -6 4 -14Z`, "#b9d3dc", 'opacity=".6"');
  return `<g transform="translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})">${s}</g>`;
};

/** Short clear cup on the bench holding small things drawn by `fill`. */
const cup = (x, y, w, h, fillBody) => {
  let s = ellipse(x, y, w * 0.62, 3.4, "#1c2f4a", 'opacity=".16"');
  s += path(
    `M${x - w / 2} ${y - h} L${x + w / 2} ${y - h} L${x + w * 0.42} ${y} L${x - w * 0.42} ${y}Z`,
    "#e9f4f7",
    'opacity=".9"',
  );
  s += fillBody;
  s +=
    ellipse(x, y - h, w / 2, 3.2, "#d6e7ec") +
    rect(x - w * 0.36, y - h + 4, 3, h - 8, "#ffffff", 'opacity=".7"');
  return g(s);
};

/** A pile of rounded pebbles inside a cup. */
const pebbles = (x, y, w, h, seed) => {
  const R = rng(seed);
  const cols = ["#9c9488", "#b7ae9f", "#7f786e", "#c9bfae", "#8e8577"];
  let s = path(
    `M${x - w * 0.44} ${y - h * 0.62} L${x + w * 0.44} ${y - h * 0.62} L${x + w * 0.4} ${y} L${x - w * 0.4} ${y}Z`,
    "#8a8276",
  );
  for (let i = 0; i < 16; i++) {
    const px = x + (R() - 0.5) * w * 0.74;
    const py = y - h * 0.62 + R() * h * 0.56 - 2;
    const r = 3.2 + R() * 2.4;
    s +=
      ellipse(px, py, r, r * 0.78, cols[i % cols.length]) +
      ellipse(px - r * 0.3, py - r * 0.35, r * 0.35, r * 0.2, "#ffffff", 'opacity=".35"');
  }
  // a few pebbles heaped above the rim
  for (let i = 0; i < 6; i++) {
    const px = x + (R() - 0.5) * w * 0.6;
    const r = 3.4 + R() * 2;
    s += ellipse(px, y - h * 0.66 - R() * 4, r, r * 0.78, cols[(i + 2) % cols.length]);
  }
  return s;
};

/** Fine sand inside a cup, with a soft mound. */
const sandFill = (x, y, w, h) => {
  const R = rng(9);
  let s = path(
    `M${x - w * 0.45} ${y - h * 0.6} Q${x} ${y - h * 0.84} ${x + w * 0.45} ${y - h * 0.6} L${x + w * 0.41} ${y} L${x - w * 0.41} ${y}Z`,
    vgrad([
      [0, "#efd59a"],
      [1, "#d6b06b"],
    ]),
  );
  let d = "";
  for (let i = 0; i < 40; i++) {
    const px = x + (R() - 0.5) * w * 0.74;
    const py = y - h * 0.55 + R() * h * 0.5;
    d += `M${px.toFixed(1)} ${py.toFixed(1)}h.6`;
  }
  return s + stroke(d, "#b88f4e", 1.6, 'opacity=".7"');
};

/** Shallow dish of cotton balls. */
const cottonDish = (x, y) => {
  let s = ellipse(x, y - 1, 36, 5, "#1c2f4a", 'opacity=".15"');
  s += path(`M${x - 34} ${y - 12} Q${x} ${y + 6} ${x + 34} ${y - 12}Z`, "#d9e6ea");
  const balls = [
    [-20, -16, 8],
    [-6, -18, 9],
    [9, -17, 8.5],
    [22, -14, 7.5],
    [-13, -24, 7.5],
    [3, -26, 8],
    [16, -23, 7],
  ];
  for (const [dx, dy, r] of balls)
    s +=
      circle(x + dx, y + dy, r, "#fbfbf8") +
      circle(x + dx + r * 0.25, y + dy + r * 0.25, r * 0.7, "#e4e6e3", 'opacity=".7"') +
      circle(x + dx - r * 0.3, y + dy - r * 0.35, r * 0.3, "#ffffff");
  return s;
};

/** Kitchen-style lab timer: a round dial with no numbers. */
const timer = (x, y) => {
  let s = ellipse(x, y, 20, 3.4, "#1c2f4a", 'opacity=".16"');
  s += rrect(x - 18, y - 8, 36, 8, 3, shade(P.coral, 0.15));
  s +=
    circle(x, y - 22, 18, P.coral) +
    circle(x + 4, y - 20, 14, shade(P.coral, 0.12), 'opacity=".5"');
  s += circle(x, y - 22, 12.5, "#fffdf7");
  let d = "";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    d += `M${(x + Math.sin(a) * 9.5).toFixed(1)} ${(y - 22 - Math.cos(a) * 9.5).toFixed(1)}L${(x + Math.sin(a) * 11.5).toFixed(1)} ${(y - 22 - Math.cos(a) * 11.5).toFixed(1)}`;
  }
  s +=
    stroke(d, P.ink, 1.1) +
    line(x, y - 22, x + 5, y - 29, P.ink, 2) +
    circle(x, y - 22, 1.8, P.coral);
  s += rrect(x - 4, y - 44, 8, 5, 2, shade(P.coral, 0.25));
  return g(s);
};

/** Cotton ball held between the fingers (an item at the hand). */
const heldCotton = circle(0, -4, 7.5, "#fbfbf8") + circle(1.5, -2.5, 5, "#e6e8e5", 'opacity=".6"');

/** A cup of rocks tipped in the hand, ready to pour. */
const heldRocks = (() => {
  let s = `<g transform="rotate(112) translate(0 4)">`;
  s += path("M-13 -30 L13 -30 L10 0 L-10 0Z", "#e9f4f7", 'opacity=".92"');
  const R = rng(4);
  for (let i = 0; i < 9; i++) {
    const px = (R() - 0.5) * 18;
    const py = -6 - R() * 18;
    s += ellipse(px, py, 3.6, 2.8, ["#9c9488", "#b7ae9f", "#7f786e"][i % 3]);
  }
  s += ellipse(0, -30, 13, 2.6, "#d6e7ec") + `</g>`;
  return s;
})();

/** Periodic-table style poster: coloured tiles only. */
const tiles = (x, y) => {
  let b = rrect(x - 8, y - 8, 136, 86, 4, P.ivory) + rect(x - 8, y + 72, 136, 6, "#e4dccd");
  const cols = ["#9fc9d6", "#f3cd6f", "#e98a6c", "#a3c97f", "#b9d3d8"];
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 9; c++) {
      if (r === 0 && c > 0 && c < 8) continue;
      if (r === 1 && c > 1 && c < 6) continue;
      b += rect(
        x + c * 13.4,
        y + r * 13.6,
        11.4,
        11.6,
        cols[(c + r * 2) % cols.length],
        'opacity=".9"',
      );
    }
  return b;
};

// people: Ivan holds a cup of rocks, Amira adds cotton to the second filter (names not shown)
const boy = { pose: "reach", facing: 1, age: "adult" };
const girl = { pose: "reach", facing: -1, age: "adult" };

export default {
  file: "cov-water-filter-investigation.svg",
  w: 640,
  h: 400,
  title:
    "Two students in safety goggles stand at a lab bench to build water filters. On the bench are a beaker of muddy water, a cup of small rocks, a cup of sand, a dish of cotton balls and a timer.",
  draw: () =>
    cam(
      320,
      250,
      1.1,
      room(640, 400, 352, { floor: "tile" }) +
        wallWindow(36, 44, 116, 110, { view: "day" }) +
        lightPatch(
          [
            [36, 166],
            [152, 166],
            [236, 352],
            [70, 352],
          ],
          0.12,
        ) +
        tiles(262, 46) +
        shelfJars(452, 118, 160, { seed: 5, colors: [P.teal, P.gold, "#9fc9d6", P.coral] }) +
        // students behind the bench
        person(158, 330, 175, {
          ...boy,
          skin: SKIN[2],
          hair: HAIR[0],
          hairStyle: "curly",
          top: P.teal,
          bottom: P.navy,
          coat: "#f4f7f8",
          item: heldRocks,
        }) +
        goggles(158, 330, 175, boy) +
        person(482, 334, 168, {
          ...girl,
          skin: SKIN[1],
          hair: "#2f6b7a",
          hairStyle: "hijab",
          top: P.gold,
          bottom: "#3e4a5c",
          coat: "#f4f7f8",
          item: heldCotton,
        }) +
        goggles(482, 334, 168, girl) +
        labBench(10, benchY, 620, 400, { drawers: 3 }) +
        // filters, empty, waiting to be filled
        filterRig(232, benchY) +
        // a few pebbles dropping from the cup into the first filter
        ellipse(238, 168, 3.2, 2.5, "#9c9488") +
        ellipse(232, 158, 2.8, 2.2, "#7f786e") +
        filterRig(428, benchY) +
        // materials
        beaker(76, benchY + 1, 62, 76, { liquid: muddy, fill: 0.72 }) +
        ellipse(62, benchY - 34, 6, 2, "#6f5232", 'opacity=".5"') +
        cup(306, benchY + 1, 44, 42, pebbles(306, benchY, 44, 42, 3)) +
        cup(358, benchY + 1, 44, 42, sandFill(358, benchY, 44, 42)) +
        cottonDish(520, benchY + 1) +
        timer(580, benchY + 1),
    ),
};
