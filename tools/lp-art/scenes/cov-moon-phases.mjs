import {
  circle,
  contact,
  ellipse,
  g,
  HAIR,
  light,
  line,
  mix,
  P,
  path,
  rect,
  rgrad,
  rng,
  rrect,
  SKIN,
  shade,
  sky,
  stars,
  stroke,
  tr,
  tree,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { poseMix } from "../lib/e.mjs";
import { handAt } from "../lib/f.mjs";

// A clear evening in a backyard. Two middle-school students sit on the back-porch steps. One points up at a thin
// crescent moon; the other holds an open notebook with a sketch of the crescent, starting a month of moon notes.
// The porch light glows warm; a bicycle leans on the fence, its red reflector catching the light. Distant houses and
// trees are dark shapes under the stars. No sun, no diagram of orbits, nothing that answers the questions.

const YARD = 300;
const night = (c, t = 0.3) => mix(c, "#16305a", t);

/** A waxing crescent: a lit disc with the dark part covered by a sky-coloured disc. */
const crescent = (x, y, r) =>
  g(
    circle(
      x,
      y,
      r * 3,
      rgrad([
        [0, "#fdf3c8", 0.28],
        [1, "#fdf3c8", 0],
      ]),
    ) +
      circle(x, y, r, "#2b4a74", 'opacity=".35"') +
      `<clipPath id="mc1"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath>` +
      `<g clip-path="url(#mc1)">${circle(x, y, r, "#fbf0c6")}${circle(x - r * 0.42, y - r * 0.06, r * 1.02, "#1b3a64")}${circle(x - r * 0.42, y - r * 0.06, r * 1.02, "#33557f", 'opacity=".35"')}</g>`,
  );

/** Bicycle leaning on its stand; ground at y, front to the left. */
const bicycle = (x, y) => {
  const frame = night(P.teal, 0.25);
  const tyre = "#1b2430";
  let b = contact(x, y, 64, 5, 0.3);
  const wheel = (cx) =>
    circle(cx, y - 30, 30, "none", `stroke="${tyre}" stroke-width="6"`) +
    circle(cx, y - 30, 26, "none", `stroke="#8a96a3" stroke-width="1" opacity=".6"`) +
    circle(cx, y - 30, 4, "#8a96a3");
  b += wheel(x - 46) + wheel(x + 46);
  b += stroke(
    `M${x - 46} ${y - 30} L${x - 14} ${y - 76} L${x + 22} ${y - 76} L${x + 46} ${y - 30} L${x + 6} ${y - 30} L${x - 14} ${y - 76} M${x + 6} ${y - 30} L${x + 22} ${y - 76}`,
    frame,
    5,
    'fill="none" stroke-linejoin="round"',
  );
  b += stroke(
    `M${x - 14} ${y - 76} L${x - 18} ${y - 94} M${x - 28} ${y - 96} H${x - 8}`,
    "#3e4a5c",
    4,
  );
  b += rrect(x + 14, y - 86, 26, 7, 3, "#2c3a4a");
  // rear reflector, shining in the porch light
  b += circle(
    x + 60,
    y - 58,
    16,
    rgrad([
      [0, "#ffb08a", 0.7],
      [1, "#ffb08a", 0],
    ]),
  );
  b +=
    rrect(x + 54, y - 63, 12, 10, 2, "#e0402e") +
    rect(x + 55, y - 62, 5, 4, "#ffd6c4", 'opacity=".8"');
  b += stroke(`M${x + 46} ${y - 30} L${x + 60} ${y - 54}`, "#3e4a5c", 3);
  return g(b);
};

/** Open notebook with a crescent sketch, held in the hands. */
const notebook = () =>
  tr(
    -4,
    2,
    path("M0 -2 L-20 -8 L-20 10 L0 14 L20 10 L20 -8Z", "#2f6b7a") +
      path("M0 -1 Q-10 -6 -18 -6 L-18 9 Q-10 9 0 12Z", "#fbf6ec") +
      path("M0 -1 Q10 -6 18 -6 L18 9 Q10 9 0 12Z", "#f1ead9") +
      path("M8 -3 a6 6 0 1 0 0 11 a4.5 6 0 1 1 0 -11Z", "#5d6772") +
      stroke("M-15 -1h11M-15 3h10M-15 7h8", "#a9b3bd", 1),
    0.6,
  );

/** Far rooftops and trees as dark shapes, a few lit windows. */
const neighbourhood = () => {
  const dark = "#1d3557";
  let b = "";
  for (const [x, w, h, roof] of [
    [-10, 120, 70, 40],
    [150, 110, 60, 36],
    [380, 130, 74, 44],
    [530, 120, 64, 38],
  ]) {
    b +=
      rect(x, YARD - h, w, h, dark) +
      path(
        `M${x - 8} ${YARD - h} L${x + w / 2} ${YARD - h - roof} L${x + w + 8} ${YARD - h}Z`,
        "#18304e",
      );
    b +=
      rect(x + w * 0.22, YARD - h * 0.7, 14, 14, "#f6d38a", 'opacity=".85"') +
      rect(x + w * 0.62, YARD - h * 0.62, 14, 14, "#f6d38a", 'opacity=".5"');
  }
  b +=
    tree(116, YARD - 4, 0.75, { seed: 3, tone: "#1f3d4f" }) +
    tree(330, YARD - 2, 0.9, { seed: 6, tone: "#1c3a4c" }) +
    tree(500, YARD - 6, 0.6, { seed: 9, tone: "#21404f" });
  return b;
};

const fence = () => {
  let b = rect(320, YARD - 6, 320, 6, "#5a4a3a");
  for (let x = 324; x < 640; x += 20)
    b +=
      path(`M${x} ${YARD + 30} V${YARD - 52} l8 -8 l8 8 V${YARD + 30}Z`, "#6b5844") +
      rect(x + 10, YARD - 50, 6, 80, "#5a4a3a", 'opacity=".6"');
  b += rect(320, YARD - 34, 320, 6, "#5a4a3a") + rect(320, YARD + 4, 320, 6, "#5a4a3a");
  return b;
};

const kidA = {
  skin: SKIN[3],
  hair: HAIR[0],
  hairStyle: "curly",
  top: night(P.coral, 0.2),
  bottom: "#24364f",
  age: "adult",
  facing: 1,
  mouth: "open",
};
const kidB = {
  skin: SKIN[1],
  hair: HAIR[2],
  hairStyle: "long",
  top: night(P.gold, 0.2),
  bottom: "#24364f",
  age: "adult",
  facing: 1,
  mouth: "smile",
  scarf: night(P.teal, 0.2),
};

export default {
  file: "cov-moon-phases.svg",
  w: 640,
  h: 400,
  title:
    "Two students sit on the back steps of a house on a clear night. One points up at a thin crescent moon, and the other holds a notebook with a drawing of the moon. A bicycle leans on the fence, and the porch light glows.",
  draw: () => {
    const R = rng(4);
    let grass = "";
    for (let i = 0; i < 40; i++) {
      const x = 230 + R() * 400;
      const y = YARD + 40 + R() * 56;
      grass += `M${x.toFixed(1)} ${y.toFixed(1)}l-2 -6M${x.toFixed(1)} ${y.toFixed(1)}l2 -7`;
    }
    return (
      sky(640, YARD, "night") +
      stars(640, 220, 60, 11) +
      crescent(486, 86, 30) +
      neighbourhood() +
      fence() +
      // lawn
      rect(
        0,
        YARD,
        640,
        100,
        vgrad([
          [0, "#2c4a3c"],
          [1, "#3d6047"],
        ]),
      ) +
      stroke(grass, "#4f7a58", 1.6, 'opacity=".7"') +
      // the porch light pool
      ellipse(
        170,
        330,
        190,
        60,
        rgrad([
          [0, "#ffd98a", 0.35],
          [1, "#ffd98a", 0],
        ]),
      ) +
      // house wall and back door on the left
      rect(0, 70, 196, 260, "#6c5a4c") +
      rect(150, 70, 46, 260, "#5a4a3f", 'opacity=".7"') +
      rect(26, 130, 76, 150, "#3a2f28") +
      rect(32, 136, 64, 144, "#4e6f8a") +
      rect(40, 146, 48, 50, "#f6d38a", 'opacity=".9"') +
      line(64, 146, 64, 196, "#4e6f8a", 3) +
      circle(
        118,
        120,
        40,
        rgrad([
          [0, "#fff1c4", 0.9],
          [1, "#fff1c4", 0],
        ]),
      ) +
      rrect(112, 112, 12, 16, 3, "#fff6d8") +
      rect(108, 108, 20, 5, "#3a2f28") +
      // porch steps
      g(
        rect(0, 280, 230, 16, "#9a7b5c") +
          rect(0, 280, 230, 4, "#b6957a") +
          rect(0, 296, 250, 18, "#8a6c50") +
          rect(0, 296, 250, 4, "#a5876b") +
          rect(0, 314, 270, 20, "#7a5e45") +
          rect(0, 314, 270, 4, "#957659") +
          contact(140, 336, 140, 8, 0.3),
      ) +
      // the students on the steps
      poseMix(86, 282, 158, kidB, "read", "sit") +
      tr(
        ...handAt(86, 282 + 0.48 * 158, 158, { pose: "read", age: "adult", facing: 1 }),
        notebook(),
        1.58,
      ) +
      poseMix(190, 298, 162, kidA, "reach", "sit") +
      bicycle(530, 360) +
      // a rim of warm light on the near side of the kids
      ellipse(
        140,
        230,
        110,
        70,
        rgrad([
          [0, "#ffe2a6", 0.12],
          [1, "#ffe2a6", 0],
        ]),
      )
    );
  },
};
