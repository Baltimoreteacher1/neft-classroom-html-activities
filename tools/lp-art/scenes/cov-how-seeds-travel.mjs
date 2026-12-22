import {
  circle,
  cloud,
  contact,
  dog,
  ellipse,
  flower,
  g,
  haze,
  hills,
  kid,
  light,
  line,
  P,
  path,
  person,
  rect,
  rng,
  SKIN,
  shade,
  sky,
  stroke,
  sun,
  tr,
  tree,
  tuft,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { floorSitter } from "../lib/e.mjs";

const HX = 225;
const HY = 296;

// "How Seeds Travel": a sunny meadow that runs down to the sea. A girl kneels beside a patch of round white
// dandelion seed heads and holds one up to look at it closely (the moment before anything moves). A boy walks
// his dog along a path through tall grass and burrs. A bird sits in a berry bush. Far away, palm trees stand on
// a beach by the ocean. No seed is shown flying, sticking or floating, so no question is answered.

/** A dandelion seed head (clock) on a stem; (x, y) = stem base. */
function clock(x, y, h = 46, r = 11, { lean = 0 } = {}) {
  const tx = x + lean;
  const ty = y - h;
  let b = stroke(`M${x} ${y} Q${x + lean * 0.2} ${y - h * 0.5} ${tx} ${ty}`, "#6f9a4e", 2);
  let d = "";
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    d += `M${tx} ${ty}l${(Math.cos(a) * r * 0.92).toFixed(1)} ${(Math.sin(a) * r * 0.92).toFixed(1)}`;
  }
  b += circle(tx, ty, r + 1.5, "#ffffff", 'opacity=".55"');
  b += stroke(d, "#e7eef0", 0.9);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    b += circle(tx + Math.cos(a) * r, ty + Math.sin(a) * r, 1.6, "#ffffff");
  }
  b += circle(tx, ty, 2.6, "#b49a62");
  return b;
}

/** Jagged dandelion leaves at ground level. */
const rosette = (x, y, s = 1) =>
  tr(
    x,
    y,
    path("M0 0 L-30 -6 L-24 -10 L-34 -16 L-20 -14 L-26 -22 L-8 -10Z", P.leafDark) +
      path("M0 0 L28 -8 L22 -12 L32 -18 L18 -15 L22 -24 L6 -10Z", P.leaf) +
      path("M0 0 L-6 -26 L-2 -22 L2 -30 L4 -12Z", P.leafLight),
    s,
  );

/** A yellow dandelion flower (not yet gone to seed). */
const yellowHead = (x, y, h = 30) =>
  stroke(`M${x} ${y} Q${x + 2} ${y - h / 2} ${x} ${y - h}`, "#6f9a4e", 2) +
  circle(x, y - h, 6.5, P.yellow) +
  circle(x - 1.5, y - h - 1.5, 3.6, P.goldLight);

/** Berry bush with red berries; ground at y. */
function berryBush(x, y, s = 1) {
  const R = rng(17);
  let b = contact(0, 0, 62, 10, 0.22);
  b +=
    ellipse(-36, -30, 36, 30, shade(P.leaf, 0.2)) + ellipse(34, -28, 38, 30, shade(P.leaf, 0.14));
  b +=
    ellipse(0, -52, 46, 38, P.leaf) +
    ellipse(-30, -42, 26, 20, P.leaf) +
    ellipse(30, -46, 28, 22, P.leaf);
  b += ellipse(-14, -74, 22, 12, light(P.leaf, 0.28), 'opacity=".7"');
  for (let i = 0; i < 26; i++) {
    const bx = -64 + R() * 128;
    const by = -14 - R() * 70;
    if (Math.abs(bx) / 70 + Math.abs(by + 44) / 48 > 1.1) continue;
    b +=
      circle(bx, by, 4, P.red) +
      circle(bx + 4, by + 2, 3.6, shade(P.red, 0.15)) +
      circle(bx - 1.2, by - 1.4, 1.2, "#ffffff", 'opacity=".7"');
  }
  return tr(x, y, b, s);
}

/** Short grass blades in front of a sitter. */
function shortGrass(x0, x1, y, seed) {
  const R = rng(seed);
  let d = "";
  for (let x = x0; x < x1; x += 4) {
    const h = 10 + R() * 16;
    const lean = (R() - 0.5) * 10;
    d += `M${x.toFixed(1)} ${y}q${(lean * 0.4).toFixed(1)} ${(-h * 0.6).toFixed(1)} ${lean.toFixed(1)} ${(-h).toFixed(1)}`;
  }
  return (
    stroke(d, P.grassDark, 2.2) +
    stroke(
      d.replace(/M(\d+)/g, (_m, n) => `M${+n + 2}`),
      P.grass,
      1.6,
    )
  );
}

/** Tall meadow grass with a few burr heads. */
function tallGrass(x0, x1, y, seed) {
  const R = rng(seed);
  let d = "";
  let burrs = "";
  for (let x = x0; x < x1; x += 5) {
    const h = 26 + R() * 30;
    const lean = (R() - 0.5) * 12;
    d += `M${x.toFixed(1)} ${y}q${(lean * 0.4).toFixed(1)} ${(-h * 0.6).toFixed(1)} ${lean.toFixed(1)} ${(-h).toFixed(1)}`;
    if (R() < 0.14)
      burrs +=
        circle(x + lean, y - h - 2, 3.6, "#8a6a3a") +
        circle(x + lean - 1, y - h - 3, 1.4, "#b39062");
  }
  return stroke(d, P.grassDark, 2) + burrs;
}

const W = 640;
const H = 400;
const HORIZON = 212;

export default {
  file: "cov-how-seeds-travel.svg",
  w: W,
  h: H,
  title:
    "A sunny meadow by the sea. A girl kneels in the grass and holds up a round, white dandelion seed head to look at it. A boy walks his dog along a path through tall grass, a bird sits in a bush full of red berries, and palm trees stand on a beach far away.",
  draw() {
    let s = sky(W, HORIZON + 40, "morning");
    s += sun(548, 64, 26);
    s += cloud(120, 58, 0.8, { tone: "#f6f9fb" }) + cloud(352, 40, 0.55, { tone: "#eef3f6" });
    // the sea and a far beach with palms
    s += rect(
      0,
      HORIZON - 34,
      W,
      40,
      vgrad([
        [0, haze(P.water, 0.35)],
        [1, haze(P.waterLight, 0.2)],
      ]),
    );
    s += stroke("M40 186h40M150 192h56M420 184h40M560 190h50", "#ffffff", 2, 'opacity=".55"');
    s += path("M300 206 Q400 192 640 196 V214 H300Z", "#ead7a8");
    s +=
      tree(452, 206, 0.32, { kind: "palm" }) +
      tree(500, 204, 0.38, { kind: "palm" }) +
      tree(588, 206, 0.3, { kind: "palm" });
    s += circle(505, 151, 3.4, "#6b4a2c") + circle(510, 152, 3.2, "#5a3b26");
    // rolling meadow
    s += hills(W, HORIZON + 4, { color: P.grass, far: 0.45, seed: 6, amp: 18 });
    s += path(
      `M0 ${HORIZON + 30} Q200 ${HORIZON + 6} 380 ${HORIZON + 22} T${W} ${HORIZON + 18} V${H} H0Z`,
      vgrad([
        [0, P.grassLight],
        [0.4, P.grass],
        [1, P.grassDark],
      ]),
    );
    // a few far trees for depth
    s +=
      tree(70, HORIZON + 34, 0.36, { seed: 4, tone: haze(P.leaf, 0.25) }) +
      tree(118, HORIZON + 30, 0.28, { seed: 9, tone: haze(P.leaf, 0.3) });
    // the path the boy and dog walk on
    s += path(
      `M250 ${H} C 300 330 330 280 372 ${HORIZON + 30} L392 ${HORIZON + 30} C 380 290 400 340 470 ${H}Z`,
      "#e3cf9e",
    );
    s += path(
      `M392 ${HORIZON + 30} C 380 290 400 340 470 ${H} L452 ${H} C 392 340 376 292 388 ${HORIZON + 30}Z`,
      shade("#e3cf9e", 0.08),
      'opacity=".7"',
    );
    // tall grass with burrs along the path edge
    s += tallGrass(440, 600, 300, 8);
    // berry bush with a bird, right
    s += berryBush(566, 310, 1.05);
    s += tr(
      0,
      0,
      `<g transform="translate(596 236) scale(-1.15 1.15)">${ellipse(0, 0, 9, 7, P.coral)}${circle(7, -5, 5, P.coral)}${path("M11 -6 L16 -4 L11 -3Z", P.gold)}${circle(8.5, -6, 1.2, P.ink)}${path("M-4 -2 Q-12 -10 -14 0Z", shade(P.coral, 0.2))}</g>`,
    );
    // boy walking the dog toward the bush
    const boy = kid(3, { pose: "walk", facing: 1, top: P.teal, bottom: "#3e4a5c", skin: SKIN[4] });
    s += person(412, 316, 104, boy);
    s += stroke("M428 270 Q452 290 462 300", P.coral, 2);
    s += dog(476, 330, 0.7, { color: "#c48a4f", facing: 1 });
    // foreground meadow: dandelions in seed and in flower
    s += rosette(96, 372, 1.2) + rosette(214, 380, 1) + rosette(30, 352, 0.9);
    s +=
      clock(84, 372, 70, 13, { lean: -4 }) +
      clock(110, 370, 54, 11, { lean: 6 }) +
      clock(206, 378, 62, 12, { lean: 3 });
    s += clock(40, 354, 44, 10, { lean: -2 }) + clock(250, 362, 40, 9, { lean: 4 });
    s += yellowHead(150, 384, 30) + yellowHead(176, 378, 24) + yellowHead(20, 380, 28);
    s += flower(296, 382, 0.9, { color: P.coralLight }) + flower(318, 390, 0.7, { color: P.white });
    // the girl sitting in the grass, holding one seed head up to look at it
    const girl = kid(7, { facing: 1, top: P.gold, bottom: P.navy, hair: "#2f6b7a", skirt: false });
    s += floorSitter(180, 390, 172, girl, "reach");
    s += shortGrass(104, 270, 396, 3);
    s += clock(HX, HY, 30, 17, { lean: 5 });
    s += tuft(330, 396, 1.3) + tuft(610, 392, 1.2) + tuft(8, 396, 1);
    return g(s);
  },
};
