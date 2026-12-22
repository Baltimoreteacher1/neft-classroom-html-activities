import {
  circle,
  clock,
  contact,
  ellipse,
  g,
  HAIR,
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
  stroke,
  tr,
  vgrad,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { goggles, labBench, room, shelfJars } from "../lib/f.mjs";

// Cover for "Why some ice melts faster". A middle-school science lab at the start of the investigation: two
// identical ice cubes have just been set on two blocks, one metal and one plastic, side by side on the bench.
// Two students in goggles lean in to watch, one with a clipboard and one with a stopwatch. A lunch box and a
// thermos wait at the end of the bench for the design task. Both cubes are still the same size: the picture shows
// the set-up, never the result.

const BENCH = 304; // bench top
const FEET = 452; // students stand behind the bench; their feet are below the frame

/** A block seen from slightly above: front face (x..x+w, top..y) and a top face d deep. */
function block(x, y, w, h, d, { front, top, side, sheen = false }) {
  let b = contact(x + w / 2 + 6, y + 1, w * 0.62, 5, 0.25);
  b += poly(
    [
      [x, y - h],
      [x + d, y - h - d * 0.55],
      [x + w + d, y - h - d * 0.55],
      [x + w, y - h],
    ],
    top,
  );
  b += poly(
    [
      [x + w, y - h],
      [x + w + d, y - h - d * 0.55],
      [x + w + d, y - d * 0.55],
      [x + w, y],
    ],
    side,
  );
  b += rect(x, y - h, w, h, front);
  if (sheen) {
    b += path(
      `M${x + w * 0.12} ${y - h} L${x + w * 0.3} ${y - h} L${x + w * 0.18} ${y} L${x} ${y} L${x} ${y - h * 0.4}Z`,
      "#ffffff",
      'opacity=".35"',
    );
    b += path(
      `M${x + w * 0.42} ${y - h} L${x + w * 0.48} ${y - h} L${x + w * 0.36} ${y} L${x + w * 0.3} ${y}Z`,
      "#ffffff",
      'opacity=".3"',
    );
    b += stroke(
      `M${x + 4} ${y - h * 0.3}H${x + w - 4}M${x + 4} ${y - h * 0.62}H${x + w - 4}`,
      "#ffffff",
      0.8,
      'opacity=".35"',
    );
  } else {
    b += rect(x, y - h, w, 3, light(front, 0.25), 'opacity=".8"');
  }
  return b;
}

/** An ice cube resting with its base centre at (x, y); size a. */
function iceCube(x, y, a) {
  const d = a * 0.42;
  const x0 = x - a / 2 - d / 2;
  const yb = y + (d * 0.55) / 2;
  let b = poly(
    [
      [x0, yb - a],
      [x0 + d, yb - a - d * 0.55],
      [x0 + a + d, yb - a - d * 0.55],
      [x0 + a, yb - a],
    ],
    "#f2fbff",
    'opacity=".95"',
  );
  b += poly(
    [
      [x0 + a, yb - a],
      [x0 + a + d, yb - a - d * 0.55],
      [x0 + a + d, yb - d * 0.55],
      [x0 + a, yb],
    ],
    "#a9d7ea",
    'opacity=".92"',
  );
  b += rect(
    x0,
    yb - a,
    a,
    a,
    vgrad([
      [0, "#dff3fb"],
      [1, "#bfe4f2"],
    ]),
    'opacity=".95"',
  );
  b += path(
    `M${x0 + 4} ${yb - a + 4} h${a * 0.32} l${-a * 0.22} ${a * 0.5} h${-a * 0.1}Z`,
    "#ffffff",
    'opacity=".8"',
  );
  b += rect(x0 + 2, yb - 4, a - 4, 3, "#ffffff", 'opacity=".5"');
  return b;
}

/** Lunch box (cooler style) standing on y, with a handle. */
function lunchBox(x, y) {
  const c = P.teal;
  return g(
    contact(x + 34, y, 40, 5, 0.24) +
      stroke(`M${x + 14} ${y - 54} Q${x + 34} ${y - 76} ${x + 54} ${y - 54}`, shade(c, 0.35), 5) +
      rrect(x, y - 56, 68, 56, 8, c) +
      rrect(x + 46, y - 56, 22, 56, 8, shade(c, 0.16)) +
      rrect(x - 2, y - 60, 72, 14, 6, light(c, 0.18)) +
      rect(x + 8, y - 36, 34, 20, P.ivory, 'rx="3"') +
      rect(x + 8, y - 36, 34, 5, P.gold, 'rx="2"'),
  );
}

/** Thermos bottle standing on y. */
function thermos(x, y) {
  const c = P.coral;
  return g(
    contact(x, y, 16, 3.5, 0.24) +
      rrect(x - 12, y - 70, 24, 70, 8, c) +
      rect(x + 3, y - 66, 8, 62, shade(c, 0.18), 'opacity=".7"') +
      rect(x - 9, y - 64, 4, 56, "#ffffff", 'opacity=".35"') +
      rrect(x - 10, y - 82, 20, 14, 4, "#c9ced4") +
      rect(x - 12, y - 30, 24, 6, shade(c, 0.25)),
  );
}

/** Metal tongs lying on the bench. */
const tongs = (x, y) =>
  stroke(`M${x} ${y} L${x + 66} ${y - 6} M${x} ${y} L${x + 64} ${y + 4}`, "#8d99a5", 3) +
  circle(x, y, 3.4, "#6b7480");

/** Clipboard held at a hand (person units). */
const clip =
  rrect(-14, -20, 28, 34, 3, P.woodLight) +
  rect(-11, -15, 22, 27, "#ffffff") +
  rrect(-6, -22, 12, 5, 2, "#6b7480") +
  stroke("M-8 -9h16M-8 -4h16M-8 1h12M-8 6h14", "#9aa7b4", 1.2);

/** Stopwatch held at a hand (person units); the face shows no time. */
const stopwatch =
  circle(0, 0, 9, "#2f3a46") +
  circle(0, 0, 7, "#f4f7f9") +
  rect(-2, -14, 4, 5, "#2f3a46") +
  line(0, 0, 0, -5, P.coral, 1.4) +
  circle(0, 0, 1.2, P.ink);

export default {
  file: "cov-why-ice-melts-faster.svg",
  w: 640,
  h: 400,
  title:
    "A science lab. Two identical ice cubes sit on two blocks side by side, one made of metal and one made of plastic. Two students in safety goggles watch closely, one holding a clipboard and one holding a stopwatch. A lunch box and a thermos sit at the end of the bench.",
  draw() {
    let s = room(640, 400, 330, { wall: "#e6ecea" });
    // window with daylight
    s += wallWindow(246, 46, 150, 112, { view: "day", frame: P.ivory });
    s += poly(
      [
        [246, 170],
        [396, 170],
        [470, 300],
        [200, 300],
      ],
      "#fff3d6",
      'opacity=".16"',
    );
    // science poster: a grid of coloured squares (no words)
    s += rect(40, 54, 116, 84, P.ivory) + rect(40, 54, 116, 12, P.teal);
    const cols = [P.gold, P.coralLight, "#9fc9d6", P.tealLight, P.goldLight, "#cfe3d0"];
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 7; c++)
        if (!(r === 0 && c > 0 && c < 6))
          s += rect(46 + c * 15.5, 72 + r * 15.5, 12.5, 12.5, cols[(r * 3 + c) % cols.length]);
    s += clock(196, 72, 15);
    s += shelfJars(450, 128, 170, { seed: 4, colors: [P.teal, P.gold, P.coral, "#9fc9d6"] });

    // students behind the bench
    const A = { x: 96, h: 292, facing: 1 };
    s += person(A.x, FEET, A.h, {
      age: "adult",
      skin: SKIN[3],
      hair: HAIR[0],
      hairStyle: "braid",
      top: P.gold,
      bottom: P.navy,
      pose: "hold",
      item: tr(-4, 0, clip, 0.66),
      facing: 1,
      mouth: "o",
    });
    s += goggles(A.x, FEET, A.h, { facing: 1 });
    const B = { x: 548, h: 298 };
    s += person(B.x, FEET, B.h, {
      age: "adult",
      skin: SKIN[0],
      hair: HAIR[2],
      hairStyle: "short",
      top: P.blue,
      bottom: "#3e4a5c",
      pose: "hold",
      item: tr(0, -4, stopwatch, 0.6),
      facing: -1,
      mouth: "smile",
      sleeve: "short",
    });
    s += goggles(B.x, FEET, B.h, { facing: -1 });

    // bench
    s += labBench(10, BENCH, 620, 400, { drawers: 3 });
    // the two blocks with identical ice cubes, just placed
    const by = BENCH + 2;
    s += block(196, by, 96, 36, 26, {
      front: vgrad([
        [0, "#c9d1d9"],
        [1, "#8d99a5"],
      ]),
      top: "#e3e8ec",
      side: "#7c8894",
      sheen: true,
    });
    s += block(322, by, 96, 36, 26, {
      front: P.coral,
      top: light(P.coral, 0.3),
      side: shade(P.coral, 0.22),
    });
    s += iceCube(250, by - 46, 36) + iceCube(376, by - 46, 36);
    // bench clutter: tongs, notebook, beaker, lunch box and thermos for the design task
    s += tongs(178, by + 10);
    s += g(
      poly(
        [
          [30, by + 2],
          [92, by - 2],
          [98, by + 8],
          [34, by + 12],
        ],
        "#ffffff",
      ) +
        stroke(`M40 ${by + 4} L88 ${by + 1}M42 ${by + 8} L86 ${by + 5}`, "#9aa7b4", 1.2) +
        line(70, by - 6, 96, by + 3, P.yellow, 3),
    );
    s += thermos(474, by + 8) + lunchBox(500, by + 12);
    return s;
  },
};
