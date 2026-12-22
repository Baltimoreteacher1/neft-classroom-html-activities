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
import { wallClock, whiteboard } from "../lib/e.mjs";
import { cam, handAt, labBench, lightPatch, room } from "../lib/f.mjs";

// Cover for "Which cup keeps heat in?": the moment the heat test begins. Rafael pours steaming water from a kettle
// into three open cups (foam, paper, metal) while Lina starts a timer and Mr. Osei watches. No lids and no
// thermometer readings are shown, so nothing tells which cup stays warmest or why the test was unfair.

const benchY = 300;
const fx = (n) => n.toFixed(1);

/** Rising wisps of steam above (x, y). */
const steam = (x, y, s = 1, seed = 1) => {
  const R = rng(seed);
  let d = "";
  for (let k = 0; k < 3; k++) {
    const x0 = x + (k - 1) * 8 * s + (R() - 0.5) * 3;
    d += `M${fx(x0)} ${fx(y)} q${fx(-7 * s)} ${fx(-10 * s)} 0 ${fx(-20 * s)} t0 ${fx(-20 * s)} t${fx(2 * s)} ${fx(-16 * s)}`;
  }
  return (
    stroke(d, "#ffffff", 3.4 * s, 'opacity=".75"') + stroke(d, "#dfe9ee", 1.2 * s, 'opacity=".6"')
  );
};

/** An open drinking cup on the bench, in one of three materials. Water line shown near the top. */
const testCup = (x, y, kind) => {
  const w = 46;
  const h = 62;
  const top = y - h;
  const body = `M${x - w / 2} ${top} L${x + w / 2} ${top} L${x + w * 0.38} ${y} L${x - w * 0.38} ${y}Z`;
  const shadeSide = `M${x + 4} ${top} L${x + w / 2} ${top} L${x + w * 0.38} ${y} L${x + 2} ${y}Z`;
  let s = ellipse(x, y, w * 0.55, 4, "#1c2f4a", 'opacity=".18"');
  if (kind === "foam") {
    s += path(
      body,
      vgrad([
        [0, "#ffffff"],
        [1, "#eef0ec"],
      ]),
    );
    s += path(shadeSide, "#dfe3df", 'opacity=".7"');
    const R = rng(7);
    let d = "";
    for (let i = 0; i < 26; i++) {
      const px = x - w * 0.36 + R() * w * 0.72;
      const py = top + 6 + R() * (h - 10);
      d += `M${fx(px)} ${fx(py)}h1.2`;
    }
    s += stroke(d, "#d3d8d2", 2.2);
  } else if (kind === "paper") {
    s += path(body, "#f6efe0") + path(shadeSide, "#e7dcc6", 'opacity=".8"');
    s += path(
      `M${x - w * 0.47} ${top + 16} L${x + w * 0.47} ${top + 16} L${x + w * 0.44} ${top + 32} L${x - w * 0.44} ${top + 32}Z`,
      P.coral,
    );
    s += path(
      `M${x + 4} ${top + 16} L${x + w * 0.47} ${top + 16} L${x + w * 0.44} ${top + 32} L${x + 3} ${top + 32}Z`,
      shade(P.coral, 0.15),
      'opacity=".7"',
    );
  } else {
    s += path(
      body,
      vgrad(
        [
          [0, "#e3e8ec"],
          [0.5, "#b8c2ca"],
          [1, "#97a3ad"],
        ],
        { x2: 1, y2: 0 },
      ),
    );
    s += rect(x - w * 0.26, top + 4, 5, h - 10, "#ffffff", 'opacity=".55"');
    s += path(shadeSide, "#7d8a95", 'opacity=".35"');
  }
  // rim and the hot water inside
  const rim = kind === "metal" ? "#cdd5db" : kind === "paper" ? "#efe4cc" : "#f6f7f3";
  s += ellipse(x, top, w / 2, 5.2, rim) + ellipse(x, top + 1, w / 2 - 3, 3.6, "#9ccbe0");
  s += ellipse(x - 5, top, 7, 1.4, "#ffffff", 'opacity=".6"');
  return g(s);
};

/** Electric kettle held at the hand, tipped to pour to the right. */
const kettle = (() => {
  let b = "";
  b += path("M-26 -30 Q-28 -2 -22 4 H18 Q24 -2 22 -30 Q0 -38 -26 -30Z", "#5a6b7c");
  b += path("M0 -36 Q16 -34 22 -30 Q24 -2 18 4 H4Z", "#465666", 'opacity=".8"');
  b += rect(-20, -26, 6, 24, "#ffffff", 'opacity=".25"');
  b += rrect(-24, -40, 44, 8, 4, "#3c4a58");
  b += path("M22 -24 L42 -36 L44 -32 L24 -14Z", "#5a6b7c");
  b += stroke("M-26 -26 Q-42 -16 -26 0", "#2f3a46", 7);
  return b;
})();
/** The kettle in world space with its handle grip at (x, y), tipped to pour to the right. */
const kettleAt = (x, y) =>
  `<g transform="translate(${fx(x)} ${fx(y)}) rotate(28) translate(34 13)">${kettle}</g>`;

/** Small round stopwatch held in the hand. */
const stopwatch = (() => {
  let b = circle(0, -10, 13, P.teal) + circle(0, -10, 9.5, "#fffdf7");
  b += rrect(-3, -27, 6, 5, 2, shade(P.teal, 0.25));
  b += line(0, -10, 4, -16, P.ink, 1.8) + circle(0, -10, 1.4, P.coral);
  return `<g transform="scale(.62)">${b}</g>`;
})();

/** A clipboard with lined paper held flat at the side. */
const clipboard = (x, y) =>
  g(
    rrect(x - 22, y - 30, 44, 58, 4, P.wood) +
      rect(x - 18, y - 24, 36, 48, "#fffdf7") +
      rrect(x - 9, y - 34, 18, 8, 3, "#8b96a1") +
      stroke(
        `M${x - 13} ${y - 14}h26M${x - 13} ${y - 6}h22M${x - 13} ${y + 2}h26M${x - 13} ${y + 10}h18`,
        "#9fb3c4",
        1.6,
      ),
  );

const rafael = { pose: "hold", facing: 1, age: "adult" };
const rH = handAt(139, 324, 172, rafael);
const lina = { pose: "hold", facing: -1, age: "adult" };
const cupY = benchY + 2;

export default {
  file: "cov-insulated-cup-claim.svg",
  w: 640,
  h: 400,
  title:
    "In a science lab, a student pours steaming hot water from a kettle into three open cups: a foam cup, a paper cup and a metal cup. Another student holds a timer and a clipboard, and their teacher watches.",
  draw: () =>
    cam(
      320,
      250,
      1.08,
      room(640, 400, 352, { floor: "tile" }) +
        whiteboard(30, 52, 170, 104) +
        wallClock(336, 84, 24, { hr: 2, min: 40 }) +
        wallWindow(468, 44, 128, 112, { view: "day" }) +
        lightPatch(
          [
            [468, 168],
            [596, 168],
            [560, 352],
            [400, 352],
          ],
          0.12,
        ) +
        // Mr. Osei behind, watching
        person(574, 332, 194, {
          pose: "think",
          facing: -1,
          age: "adult",
          skin: SKIN[4],
          hair: HAIR[0],
          hairStyle: "short",
          glasses: true,
          top: "#e9dcc2",
          bottom: "#4a4f57",
          coat: P.navy,
        }) +
        // Rafael pours
        person(139, 324, 172, {
          ...rafael,
          skin: SKIN[2],
          hair: HAIR[1],
          hairStyle: "short",
          top: P.coral,
          bottom: P.navy,
          sleeve: "short",
        }) +
        // Lina times the test
        person(516, 332, 170, {
          ...lina,
          skin: SKIN[0],
          hair: HAIR[2],
          hairStyle: "long",
          top: P.teal,
          bottom: "#3e4a5c",
          item: stopwatch,
        }) +
        labBench(10, benchY, 620, 400, { drawers: 3, top: "#46586a" }) +
        // the pour: a stream of hot water from the spout into the first cup
        kettleAt(rH[0], rH[1]) +
        stroke(
          `M${fx(rH[0] + 78)} ${fx(rH[1] + 19)} Q${fx(rH[0] + 82)} ${fx(rH[1] + 26)} ${fx(rH[0] + 80)} ${cupY - 60}`,
          "#a8d6ea",
          4.4,
          'opacity=".9"',
        ) +
        testCup(282, cupY, "foam") +
        testCup(350, cupY, "paper") +
        testCup(418, cupY, "metal") +
        steam(282, cupY - 72, 1, 2) +
        steam(350, cupY - 74, 0.9, 5) +
        steam(418, cupY - 72, 0.95, 9) +
        clipboard(56, cupY - 30) +
        // the kettle's base on the bench
        rrect(104, cupY - 8, 52, 8, 3, "#3c4a58") +
        rect(114, cupY - 5, 6, 2, P.coralLight),
    ),
};
