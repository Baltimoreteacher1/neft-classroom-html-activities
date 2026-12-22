import {
  circle,
  cloud,
  contact,
  ellipse,
  fence,
  flower,
  g,
  ground,
  haze,
  hills,
  house,
  kid,
  light,
  P,
  path,
  person,
  rect,
  rng,
  rrect,
  SKIN,
  shade,
  sky,
  stroke,
  sun,
  tr,
  tree,
  tuft,
} from "../../../access-practice-lab/src/art/kit.js";

// "Busy bees and flowers": a sunny backyard garden in spring. Bees fly between big flowers in the foreground
// and a flower bed; a white beehive box stands by the fence; apple and cherry trees bloom behind. A girl and her
// grandfather stand on the path and watch quietly, letting the bees work. The bees are plain (no pollen coat
// drawn) and no seeds, fruit or honey are shown, so the picture answers nothing.

const W = 640;
const H = 400;
const GROUND = 250;

/** A honeybee in flight; (x, y) centre, facing 1 = right. */
function bee(x, y, s = 1, facing = 1, tilt = 0) {
  let b = "";
  // wings behind
  b += ellipse(-4, -12, 9, 13, "#ffffff", 'opacity=".7" transform="rotate(-25 -4 -12)"');
  b += ellipse(5, -12, 8, 12, "#eaf6fb", 'opacity=".8" transform="rotate(20 5 -12)"');
  // body
  b += ellipse(0, 0, 15, 10, P.gold);
  b += path("M-6 -9.4 Q-3 0 -6 9.4 L-1 9.9 Q2 0 -1 -9.9Z", "#2b2620");
  b += path("M4 -9.4 Q7 0 4 9.4 L8 8.4 Q11 0 8 -8.4Z", "#2b2620");
  b += path("M-15 0 L-21 0 L-15 2Z", "#2b2620");
  b += ellipse(-4, -4, 8, 3, P.goldLight, 'opacity=".7"');
  // head and antennae
  b += circle(16, -1, 7, "#2b2620") + circle(18.5, -2.5, 1.6, "#ffffff", 'opacity=".75"');
  b += stroke("M18 -7 q3 -8 9 -9M15 -7 q0 -9 4 -12", "#2b2620", 1.4);
  // wings in front
  b += ellipse(2, -14, 7, 12, "#ffffff", 'opacity=".55" transform="rotate(12 2 -14)"');
  return `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${s * facing} ${s})">${b}</g>`;
}

/** A dashed flight trail. */
const trail = (d) => stroke(d, "#8a6a2e", 1.4, 'stroke-dasharray="2 6" opacity=".55"');

/** A big open garden flower head facing us; (x, y) stem base, top at y - h. */
function bigFlower(x, y, h, r, petal, centre = P.gold, seed = 1) {
  const R = rng(seed);
  const cx = x + (R() - 0.5) * 8;
  const cy = y - h;
  let b = stroke(`M${x} ${y} Q${x - 4} ${y - h * 0.5} ${cx} ${cy}`, P.leafDark, 4);
  b += path(
    `M${x - 1} ${y - h * 0.35} Q${x - 30} ${y - h * 0.45} ${x - 34} ${y - h * 0.3} Q${x - 18} ${y - h * 0.24} ${x - 1} ${y - h * 0.35}Z`,
    P.leaf,
  );
  b += path(
    `M${x} ${y - h * 0.55} Q${x + 30} ${y - h * 0.66} ${x + 34} ${y - h * 0.5} Q${x + 18} ${y - h * 0.44} ${x} ${y - h * 0.55}Z`,
    P.leafLight,
  );
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const px = cx + Math.cos(a) * r * 0.62;
    const py = cy + Math.sin(a) * r * 0.62;
    b += ellipse(
      px,
      py,
      r * 0.5,
      r * 0.2,
      i % 2 ? petal : light(petal, 0.15),
      `transform="rotate(${((a * 180) / Math.PI).toFixed(1)} ${px.toFixed(1)} ${py.toFixed(1)})"`,
    );
  }
  b +=
    circle(cx, cy, r * 0.32, shade(centre, 0.15)) +
    circle(cx - r * 0.06, cy - r * 0.06, r * 0.24, centre);
  for (let i = 0; i < 3; i++)
    b += circle(
      cx + (R() - 0.5) * r * 0.36,
      cy + (R() - 0.5) * r * 0.36,
      1.2,
      shade(centre, 0.35),
      'opacity=".6"',
    );
  return b;
}

/** A white wooden beehive box on legs; ground at y. */
function hive(x, y) {
  let b = contact(x, y, 40, 6, 0.22);
  b += rect(x - 30, y - 18, 6, 18, P.woodDark) + rect(x + 24, y - 18, 6, 18, P.woodDark);
  const boxes = [
    [-34, -46, 68, 28],
    [-34, -76, 68, 28],
    [-34, -104, 68, 26],
  ];
  for (const [bx, by, bw, bh] of boxes) {
    b +=
      rect(x + bx, y + by, bw, bh, "#f4efe6") +
      rect(x + bx + bw * 0.68, y + by, bw * 0.32, bh, shade("#f4efe6", 0.12)) +
      rect(x + bx, y + by + bh - 3, bw, 3, shade("#f4efe6", 0.2));
    b += rrect(x + bx + 22, y + by + 9, 22, 5, 2, shade("#f4efe6", 0.25));
  }
  b += path(
    `M${x - 40} ${y - 104} L${x + 40} ${y - 104} L${x + 36} ${y - 118} L${x - 36} ${y - 118}Z`,
    "#c9a46a",
  );
  b += rect(x - 14, y - 22, 28, 4, "#3a2f22");
  b += rect(x - 40, y - 20, 80, 4, P.wood);
  return b;
}

export default {
  file: "cov-bees-and-flowers.svg",
  w: W,
  h: H,
  title:
    "A sunny garden in spring. Honeybees fly from flower to flower among big pink, orange and white flowers, and a white beehive box stands by the fence. Fruit trees bloom in the back, and a girl and her grandfather stand on the path to watch the bees work.",
  draw() {
    let s = sky(W, GROUND + 20, "day");
    s += sun(84, 62, 24);
    s += cloud(300, 50, 0.7, { tone: "#f4f8fa" }) + cloud(520, 72, 0.85, { tone: "#f0f5f8" });
    s += hills(W, GROUND - 40, { color: P.grass, far: 0.55, seed: 3, amp: 22 });
    s += tree(420, GROUND - 6, 0.62, { kind: "blossom", seed: 4, tone: "#f2b6a8" });
    s += tree(136, GROUND - 4, 0.72, { kind: "blossom", seed: 7, tone: "#f4c2b0" });
    s += fence(0, W, GROUND + 4, 34);
    s += ground(W, GROUND, H - GROUND, "grass", { seed: 6 });
    // path through the garden
    s += path(
      `M250 ${H} C 270 330 300 290 330 ${GROUND + 4} L366 ${GROUND + 4} C 360 300 390 340 420 ${H}Z`,
      "#e6d3a6",
    );
    // hive by the fence, right
    s += hive(588, GROUND + 58);
    s += bee(548, 168, 0.6, -1, -6) + bee(616, 150, 0.55, 1, 8);
    // flower bed behind the path, left
    s += path(
      `M0 ${GROUND + 6} H250 Q240 ${GROUND + 40} 200 ${GROUND + 52} H0Z`,
      P.soilDark,
      'opacity=".55"',
    );
    const bed = [
      [20, P.coral],
      [44, P.gold],
      [70, P.white],
      [96, P.orange],
      [122, P.coralLight],
      [148, P.gold],
      [176, P.white],
      [204, P.coral],
    ];
    for (const [x, c] of bed) s += flower(x, GROUND + 46, 1.1, { color: c });
    s +=
      flower(452, GROUND + 50, 1.6, { kind: "sunflower" }) +
      flower(484, GROUND + 58, 1.3, { kind: "sunflower" });
    // the girl and grandfather crouched on the path, watching
    s += person(352, 330, 150, {
      age: "elder",
      skin: SKIN[1],
      hair: HAIR5,
      hairStyle: "bald",
      top: P.blue,
      bottom: "#5a6b78",
      pose: "point",
      facing: -1,
      mouth: "smile",
      glasses: true,
      beard: "#e8e2d8",
    });
    s += person(296, 338, 108, {
      ...kid(1),
      skin: SKIN[3],
      top: P.gold,
      bottom: P.navy,
      pose: "think",
      facing: -1,
      mouth: "o",
    });
    // foreground flowers, very close
    s += bigFlower(70, H + 8, 150, 46, "#e98a8a", P.gold, 1);
    s += bigFlower(170, H + 8, 104, 36, P.orange, "#c8553d", 2);
    s += bigFlower(548, H + 8, 92, 42, "#f7f1e4", P.gold, 3);
    s += bigFlower(632, H + 8, 84, 30, P.coralLight, P.gold, 4);
    s += tuft(240, 396, 1.4) + tuft(462, 394, 1.3);
    // the bees and their flight paths
    s += trail("M118 248 C 160 214 210 232 236 210");
    s += bee(118, 248, 1.2, 1, -8);
    s += bee(236, 206, 0.8, 1, 6);
    s += trail("M512 232 C 480 250 470 214 452 196");
    s += bee(512, 232, 1.3, -1, 4);
    s += bee(286, 160, 0.7, -1, 0);
    return g(s);
  },
};

const HAIR5 = "#e8e2d8";
