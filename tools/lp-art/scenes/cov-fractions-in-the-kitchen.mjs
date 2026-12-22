import {
  circle,
  cloud,
  contact,
  ellipse,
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
  tree,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { pottedPlant } from "../lib/b.mjs";
import { lightShaft } from "../lib/e.mjs";
import { handAt } from "../lib/f.mjs";

// Breakfast morning in the kitchen. Tomás stands on a step stool at the counter and tips a small measuring cup of
// flour into a big mixing bowl; Aunt Leila heats the pan at the stove. On the counter: the flour bag, a recipe card
// on a little stand (lines only, no numbers), a CLOSED egg carton, a milk jug and a sugar jar. Nothing can be
// counted to answer a question: no amounts, no eggs to count, no guests, no pancake stack.

const W = 640;
const H = 400;
const TOP = 252; // counter top
const FLOOR = 340;
const f = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** Upper cabinets with doors and knobs. */
function cabinets(x, y, w, h, n) {
  let b = rect(x, y, w, h, "#f4ead8") + rect(x, y + h - 6, w, 6, shade("#f4ead8", 0.15));
  const dw = w / n;
  for (let i = 0; i < n; i++) {
    b +=
      rect(x + i * dw + 5, y + 5, dw - 10, h - 16, "#efe1c9") +
      rect(x + i * dw + 9, y + 9, dw - 18, h - 24, "#f6eddc");
    b += circle(x + i * dw + (i % 2 ? 12 : dw - 12), y + h - 20, 2.6, P.woodDark);
  }
  return b;
}

/** The recipe card, propped on a small wooden stand: a title bar and lines, no numbers. */
function recipeCard(x, y) {
  let b = poly(
    [
      [x - 4, y],
      [x + 50, y],
      [x + 46, y - 6],
      [x, y - 6],
    ],
    P.woodDark,
  );
  b += `<g transform="rotate(-6 ${x + 24} ${y - 6})">`;
  b += rect(x + 2, y - 52, 46, 46, "#1c2f4a", 'opacity=".12"') + rect(x, y - 54, 46, 46, "#fffdf6");
  b += rect(x, y - 54, 46, 8, P.coralLight);
  b += stroke(
    `M${x + 6} ${y - 38}h30M${x + 6} ${y - 31}h24M${x + 6} ${y - 24}h32M${x + 6} ${y - 17}h20`,
    "#8f9eab",
    1.6,
  );
  b += circle(x + 40, y - 17, 3, P.gold, 'opacity=".7"');
  b += "</g>";
  return b;
}

/** A closed cardboard egg carton (eggs cannot be seen or counted). */
function eggCarton(x, y) {
  let b = contact(x + 32, y, 36, 4, 0.2);
  b += path(`M${x} ${y} L${x + 2} ${y - 14} H${x + 62} L${x + 64} ${y}Z`, "#d9c9a8");
  b += path(`M${x + 2} ${y - 14} Q${x + 32} ${y - 26} ${x + 62} ${y - 14}Z`, "#e8dbbe");
  b += stroke(
    `M${x + 12} ${y - 2}v-9M${x + 22} ${y - 2}v-9M${x + 32} ${y - 2}v-9M${x + 42} ${y - 2}v-9M${x + 52} ${y - 2}v-9`,
    "#c4b28e",
    1.4,
  );
  b += rect(x + 20, y - 22, 24, 6, P.gold, 'opacity=".75"');
  return b;
}

/** A paper flour bag, folded at the top, with a wheat picture. */
function flourBag(x, y) {
  let b = contact(x + 24, y, 30, 4, 0.22);
  b += path(`M${x} ${y} L${x + 4} ${y - 62} H${x + 44} L${x + 48} ${y}Z`, "#f4efe3");
  b += path(`M${x + 30} ${y - 62} H${x + 44} L${x + 48} ${y} H${x + 34}Z`, "#e3dccb");
  b += path(`M${x + 4} ${y - 62} L${x + 8} ${y - 72} H${x + 40} L${x + 44} ${y - 62}Z`, "#e9e2d1");
  b +=
    stroke(`M${x + 24} ${y - 14} V${y - 44}`, P.gold, 2) +
    `<g fill="${P.gold}">${[0, 1, 2, 3].map((i) => ellipse(x + 20, y - 40 + i * 7, 3.2, 2, P.gold) + ellipse(x + 28, y - 40 + i * 7, 3.2, 2, P.gold)).join("")}</g>`;
  b += rect(x + 6, y - 10, 36, 4, P.blue, 'opacity=".7"');
  return b;
}

/** Milk jug and a sugar jar. */
const milkJug = (x, y) =>
  contact(x, y, 16, 3, 0.2) +
  path(
    `M${x - 13} ${y} L${x - 13} ${y - 30} Q${x - 13} ${y - 40} ${x - 6} ${y - 42} V${y - 48} H${x + 6} V${y - 42} Q${x + 13} ${y - 40} ${x + 13} ${y - 30} V${y}Z`,
    "#f9fbfc",
  ) +
  rect(x - 7, y - 52, 14, 6, P.blue) +
  rect(x - 13, y - 26, 26, 10, P.blue, 'opacity=".8"') +
  rect(x + 5, y - 38, 6, 36, "#dfe7ec", 'opacity=".8"');
const sugarJar = (x, y) =>
  contact(x, y, 14, 3, 0.2) +
  rrect(x - 13, y - 34, 26, 34, 6, "#dff1f6", 'opacity=".9"') +
  rect(x - 11, y - 22, 22, 20, "#ffffff") +
  rrect(x - 14, y - 40, 28, 8, 3, P.coral) +
  rect(x - 8, y - 30, 3, 24, "#ffffff", 'opacity=".8"');

/** Big mixing bowl with some flour in it. */
function bowl(x, y) {
  let b = contact(x, y, 46, 5, 0.22);
  b += ellipse(x, y - 34, 46, 10, "#e6eef2");
  b += ellipse(x, y - 34, 40, 7, "#f4efe3");
  b += path(
    `M${x - 46} ${y - 34} Q${x - 42} ${y} ${x} ${y} Q${x + 42} ${y} ${x + 46} ${y - 34} Q${x} ${y - 22} ${x - 46} ${y - 34}Z`,
    P.teal,
  );
  b += path(
    `M${x + 10} ${y - 28} Q${x + 40} ${y - 30} ${x + 46} ${y - 34} Q${x + 42} ${y} ${x} ${y} Q${x + 24} ${y - 8} ${x + 10} ${y - 28}Z`,
    shade(P.teal, 0.2),
    'opacity=".6"',
  );
  b += path(
    `M${x - 34} ${y - 24} Q${x - 30} ${y - 10} ${x - 16} ${y - 6}`,
    "none",
    `stroke="${light(P.teal, 0.4)}" stroke-width="3" opacity=".7"`,
  );
  return b;
}

/** The stove: burners on the counter line, an oven door below. */
function stove(x, y, w) {
  let b = rect(x, y - 4, w, FLOOR - y + 4, "#dfe4e8") + rect(x, y - 6, w, 8, "#c3cad0");
  b +=
    rrect(x + 12, y + 26, w - 24, 52, 6, "#3e4a5c") +
    rrect(x + 20, y + 32, w - 40, 30, 4, "#56606b") +
    rect(x + 18, y + 18, w - 36, 4, "#9aa3ad");
  b +=
    circle(x + 20, y + 10, 3.5, "#56606b") +
    circle(x + 36, y + 10, 3.5, "#56606b") +
    circle(x + w - 20, y + 10, 3.5, "#56606b");
  return b;
}

export default {
  file: "cov-fractions-in-the-kitchen.svg",
  w: W,
  h: H,
  title:
    "In a sunny kitchen, a boy stands on a step stool and pours flour from a small measuring cup into a big mixing bowl. His aunt heats a pan on the stove. A recipe card, a bag of flour, a closed egg carton, milk and sugar sit on the counter.",
  draw() {
    let s = "";
    // wall
    s += rect(
      0,
      0,
      W,
      TOP,
      vgrad([
        [0, "#f6e7cc"],
        [1, "#efdcbc"],
      ]),
    );
    // window with morning light
    const wx = 238;
    s += rect(wx - 10, 30, 184, 146, P.ivory);
    s += rect(
      wx,
      40,
      164,
      126,
      vgrad([
        [0, "#9ccbe3"],
        [0.7, "#cfe6ee"],
        [1, "#fbe9cf"],
      ]),
    );
    s += cloud(wx + 50, 70, 0.4, { tone: "#ffffff" });
    s += path(
      `M${wx} 146 C${wx + 50} 128 ${wx + 110} 134 ${wx + 164} 124 V166 H${wx}Z`,
      P.grassLight,
    );
    s += tree(wx + 128, 150, 0.36, { seed: 2, kind: "fruit" });
    s += line(wx + 82, 40, wx + 82, 166, P.ivory, 6) + line(wx, 103, wx + 164, 103, P.ivory, 5);
    s +=
      path(`M${wx - 14} 30 h30 q-8 70 6 146 h-36Z`, P.coral) +
      path(`M${wx + 178} 30 h-30 q8 70 -6 146 h36Z`, P.coral);
    s += pottedPlant(wx + 30, 182, 0.55);
    s += rect(wx - 16, 176, 196, 8, light(P.ivory, 0.1));
    // cabinets and an open shelf
    s += cabinets(10, 20, 200, 110, 3);
    s += cabinets(450, 20, 180, 110, 2);
    // backsplash tiles
    let tiles = "";
    for (let yy = 190; yy < TOP; yy += 20) tiles += `M0 ${yy}H${W}`;
    for (let xx = 10; xx < W; xx += 20) tiles += `M${xx} 184V${TOP}`;
    s += rect(0, 184, W, TOP - 184, "#f3ece0") + stroke(tiles, "#e0d3bd", 1);
    // hanging utensils
    s += line(40, 150, 190, 150, P.woodDark, 3);
    s += stroke("M60 150 v18M96 150 v22M132 150 v16M168 150 v20", "#7d8892", 2);
    s +=
      ellipse(60, 172, 6, 8, "#9aa3ad") +
      rrect(91, 170, 10, 14, 3, "#9aa3ad") +
      circle(132, 170, 5, "#9aa3ad") +
      rect(163, 168, 10, 10, "#9aa3ad");
    s += lightShaft(
      [
        [238, 184],
        [402, 184],
        [470, 400],
        [170, 400],
      ],
      0.14,
    );

    // lower cabinets and counter
    s += rect(0, TOP, W, FLOOR - TOP, "#c99a6b");
    for (let i = 0; i < 5; i++) {
      const cx = 8 + i * 84;
      s +=
        rect(cx, TOP + 16, 76, FLOOR - TOP - 22, "#d4a676") +
        rect(cx + 4, TOP + 20, 68, FLOOR - TOP - 30, "#c99a6b") +
        rrect(cx + 30, TOP + 26, 16, 4, 2, "#8f6140");
    }
    s += stove(436, TOP, 118);
    s += rect(554, TOP + 16, 82, FLOOR - TOP - 22, "#d4a676");
    s += rect(0, TOP - 8, W, 12, "#e9e2d6") + rect(0, TOP + 2, W, 3, "#bdb3a2");
    // floor
    s += rect(
      0,
      FLOOR,
      W,
      H - FLOOR,
      vgrad([
        [0, "#d9b98f"],
        [1, "#c49f70"],
      ]),
    );
    s += stroke(`M0 ${FLOOR + 16}H${W}M0 ${FLOOR + 38}H${W}`, "#a9804f", 1, 'opacity=".3"');
    s += rect(0, FLOOR - 4, W, 5, "#8f6140", 'opacity=".5"');

    // things on the counter
    s += flourBag(160, TOP - 6);
    s += bowl(332, TOP - 6);
    s += recipeCard(386, TOP - 6);
    s += eggCarton(88, TOP - 6);
    s += milkJug(64, TOP - 6);
    s += sugarJar(30, TOP - 6);
    // pan on the burner
    s +=
      ellipse(494, TOP - 10, 36, 8, "#2f3a48") +
      ellipse(494, TOP - 12, 30, 6, "#4a5562") +
      line(530, TOP - 12, 572, TOP - 20, "#2f3a48", 5);
    s += stroke(
      `M484 ${TOP - 22} q-5 -8 0 -16M500 ${TOP - 24} q-5 -8 0 -16`,
      "#ffffff",
      2.2,
      'opacity=".7"',
    );

    // step stool and Tomás, pouring a scoop of flour into the bowl
    s += contact(256, 392, 44, 6, 0.24);
    s +=
      path("M222 392 L230 340 H282 L290 392 H280 L274 350 H238 L232 392Z", P.blue) +
      rect(226, 336, 60, 8, light(P.blue, 0.15));
    const tom = {
      skin: SKIN[3],
      hair: HAIR[0],
      hairStyle: "curly",
      top: P.gold,
      bottom: P.navy,
      pose: "reach",
      facing: 1,
      mouth: "open",
    };
    const hand = handAt(256, 336, 158, { pose: "reach", facing: 1, age: "child" });
    s += person(256, 336, 158, tom);
    // the small measuring cup tipped over the bowl, flour falling into it
    s += `<g transform="translate(${f(hand[0])} ${f(hand[1])}) rotate(20) scale(1.5)">${rrect(-4, -3, 18, 6, 3, "#9aa3ad")}${path("M12 -10 H30 L28 8 H14Z", "#c9d1d8")}${path("M23 -10 H30 L28 8 H23Z", "#aeb7bf")}</g>`;
    const lip = [hand[0] + 33, hand[1] + 24];
    s += path(
      `M${f(lip[0] - 3)} ${f(lip[1])} Q${f(lip[0] + 2)} ${f(lip[1] + 14)} ${f(lip[0])} ${f(TOP - 40)} H${f(lip[0] + 8)} Q${f(lip[0] + 8)} ${f(lip[1] + 10)} ${f(lip[0] + 4)} ${f(lip[1])}Z`,
      "#f8f4ea",
    );
    s += cloud(lip[0] + 6, TOP - 38, 0.2, { tone: "#fbf8f1" });

    // Aunt Leila at the stove with a spatula, turned toward Tomás
    s += person(584, 396, 214, {
      skin: SKIN[1],
      hair: HAIR[1],
      hairStyle: "long",
      top: P.coral,
      bottom: "#3e4a5c",
      age: "adult",
      pose: "hold",
      facing: -1,
      apron: P.ivory,
      mouth: "open",
    });
    return s;
  },
};
