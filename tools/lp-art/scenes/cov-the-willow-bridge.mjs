import {
  circle,
  cloud,
  contact,
  ellipse,
  g,
  HAIR,
  haze,
  light,
  line,
  P,
  path,
  person,
  poly,
  rect,
  rng,
  rrect,
  SKIN,
  shade,
  sky,
  stroke,
  tr,
  tree,
  tuft,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { handAt } from "../lib/f.mjs";

// The Willow Bridge, 1898-1900: the moment of building. Two farm towns sit on the hills on either side of the
// Gray River. Stone piers stand in the water; the wooden deck reaches part of the way across. Rosa Delgado holds
// the plan on the left bank under a willow, a girl brings a water bucket, carpenters hammer the deck, and two
// workers carry a log down the far bank. The old ferry waits, empty, at the left bank. No festival, no sign, no
// count of ferry riders, no compass: nothing that answers a question.

const W = 640;
const H = 400;
const WATER_Y = 306;

const f = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** A weeping willow: trunk, arching boughs, hanging curtains of leaves. */
function willow(x, y, s = 1) {
  const R = rng(17);
  let b = contact(0, 0, 60, 10, 0.2);
  b += path("M-10 0 C-8 -40 -14 -70 -4 -104 L8 -104 C10 -70 8 -40 12 0Z", P.bark);
  b += path("M3 -104 C6 -70 8 -40 12 0 L5 0 C3 -40 2 -70 0 -104Z", P.barkDark, 'opacity=".6"');
  b += stroke(
    "M0 -96 Q-30 -130 -64 -112M2 -100 Q30 -134 66 -116M0 -100 Q0 -134 -6 -150",
    P.bark,
    6,
  );
  // crown mass
  b += ellipse(0, -126, 78, 40, shade(P.leaf, 0.18));
  b += ellipse(-6, -134, 66, 32, P.leaf);
  b += ellipse(-20, -146, 34, 14, light(P.leafLight, 0.15), 'opacity=".6"');
  // hanging strands
  let back = "";
  let front = "";
  for (let i = 0; i < 26; i++) {
    const sx = -78 + i * 6.2 + (R() - 0.5) * 3;
    const sy = -112 + Math.abs(sx) * 0.12 + R() * 6;
    const len = 58 + R() * 40 - Math.abs(sx) * 0.15;
    const sway = (R() - 0.5) * 10;
    const d = `M${f(sx)} ${f(sy)} Q${f(sx + sway)} ${f(sy + len * 0.5)} ${f(sx + sway * 0.6)} ${f(sy + len)}`;
    if (i % 2) back += d;
    else front += d;
  }
  b += stroke(back, shade(P.leaf, 0.2), 5);
  b += stroke(front, P.leafLight, 4);
  return tr(x, y, b, s);
}

/** A small far-off farm town: houses, a barn roof and trees, hazed by distance. */
function farTown(x, y, seed, s = 1) {
  const R = rng(seed);
  let b = "";
  const roofs = [P.coral, P.brick, "#8a5a3c", P.teal];
  for (let i = 0; i < 4; i++) {
    const hx = i * 34 + R() * 8;
    const hy = R() * 6;
    const wall = haze(P.wall, 0.2);
    const roof = haze(roofs[(i + seed) % 4], 0.3);
    b += rect(hx, hy - 16, 26, 16, wall) + rect(hx + 17, hy - 16, 9, 16, shade(wall, 0.12));
    b += poly(
      [
        [hx - 4, hy - 15],
        [hx + 13, hy - 28],
        [hx + 30, hy - 15],
      ],
      roof,
    );
    b +=
      rect(hx + 5, hy - 11, 5, 5, haze(P.waterDark, 0.3)) +
      rect(hx + 14, hy - 9, 5, 9, haze(P.woodDark, 0.3));
  }
  b += tree(-14, 4, 0.28, { seed: seed + 1, tone: haze(P.leaf, 0.3) });
  b += tree(150, 6, 0.3, { seed: seed + 2, tone: haze(P.leaf, 0.35) });
  return tr(x, y, b, s);
}

/** A field with crop rows on a far hill. */
const field = (pts, color) => path(pts, color, 'opacity=".55"');

/** A log lying on the ground (side view), ends shown as rings. */
function log(x, y, len, r = 7, deg = 0) {
  const b =
    rrect(0, -r, len, r * 2, r, P.bark) +
    rect(4, -r * 0.5, len - 8, 2, P.barkDark, 'opacity=".5"') +
    rect(4, r * 0.25, len - 8, 1.6, P.barkDark, 'opacity=".4"') +
    ellipse(len, 0, r * 0.55, r, P.woodLight) +
    ellipse(len, 0, r * 0.25, r * 0.5, P.wood);
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${deg})">${b}</g>`;
}

/** A pile of grey river stones. */
function stones(x, y, n, seed) {
  const R = rng(seed);
  let b = contact(x, y, n * 7, 4, 0.2);
  for (let i = 0; i < n; i++) {
    const sx = x + (R() - 0.5) * n * 9;
    const sy = y - 4 - R() * (i > n / 2 ? 12 : 4);
    const rx = 7 + R() * 5;
    const ry = 5 + R() * 3;
    b +=
      ellipse(sx, sy, rx, ry, P.stoneDark) +
      ellipse(sx - 1.5, sy - 1.5, rx * 0.8, ry * 0.7, P.stone) +
      ellipse(sx - 3, sy - 3, rx * 0.3, ry * 0.25, "#ffffff", 'opacity=".4"');
  }
  return b;
}

/** A stone pier rising out of the water, with a timber cap. */
function pier(x, top, w = 34) {
  let b = "";
  const bot = WATER_Y + 26;
  b += path(
    `M${x - w / 2 - 4} ${bot} L${x - w / 2} ${top} H${x + w / 2} L${x + w / 2 + 4} ${bot}Z`,
    P.stoneDark,
  );
  b += path(`M${x - w / 2 - 4} ${bot} L${x - w / 2} ${top} H${x - 2} L${x - 4} ${bot}Z`, P.stone);
  for (let yy = top + 10; yy < bot - 4; yy += 12) {
    const off = ((yy - top) / 12) % 2 ? 8 : 0;
    b += line(x - w / 2, yy, x + w / 2, yy, shade(P.stoneDark, 0.15), 1.4, 'opacity=".55"');
    b += line(
      x - w / 2 + 10 + off,
      yy - 12,
      x - w / 2 + 10 + off,
      yy,
      shade(P.stoneDark, 0.15),
      1.2,
      'opacity=".4"',
    );
  }
  b += rect(x - w / 2 - 6, top - 7, w + 12, 8, P.woodDark);
  // water line foam
  b += ellipse(x, WATER_Y + 2, w * 0.75, 3, "#ffffff", 'opacity=".55"');
  return b;
}

/** A hammer for a hand. */
const hammer = (deg) =>
  `<g transform="rotate(${deg})">${rect(-1.6, -18, 3.2, 20, P.woodDark)}${rrect(-6, -22, 12, 6, 1.5, "#56606b")}</g>`;
/** Plain paper plan held at the hand. */
const plan = `<g transform="rotate(-8)">${rect(-2, -18, 24, 17, "#fbf6ec")}${line(2, -13, 18, -13, "#9aa6b2", 1.2)}${line(2, -9, 16, -9, "#9aa6b2", 1.2)}${line(2, -5, 12, -5, "#9aa6b2", 1.2)}${rect(-2, -18, 24, 17, "none", 'stroke="#c9bda6" stroke-width="1"')}</g>`;
/** Wooden bucket of water hanging from the hand. */
const bucket = `${line(0, 0, 0, 5, "#56606b", 1.4)}${path("M-8 5 L8 5 L6 20 L-6 20Z", P.wood)}${path("M2 5 L8 5 L6 20 L2 20Z", P.woodDark, 'opacity=".5"')}${rect(-8, 9, 16, 1.6, "#56606b")}${rect(-7, 16, 14, 1.6, "#56606b")}${ellipse(0, 5.5, 7.5, 1.8, P.waterLight)}`;

/** The empty ferry: a flat wooden boat tied to a post. */
function ferry(x, y) {
  let b = "";
  b += path(`M${x - 46} ${y - 10} H${x + 46} L${x + 38} ${y + 4} H${x - 38}Z`, P.woodDark);
  b += path(`M${x - 46} ${y - 10} H${x + 46} L${x + 44} ${y - 6} H${x - 44}Z`, P.woodLight);
  for (let i = -36; i <= 36; i += 12)
    b += line(x + i, y - 9, x + i, y + 2, shade(P.woodDark, 0.2), 1, 'opacity=".5"');
  b +=
    rect(x - 40, y - 20, 3, 10, P.woodDark) +
    rect(x + 37, y - 20, 3, 10, P.woodDark) +
    line(x - 39, y - 19, x + 38, y - 19, P.woodDark, 2);
  b += ellipse(x, y + 5, 52, 3, "#1c2f4a", 'opacity=".18"');
  return b;
}

export default {
  file: "cov-the-willow-bridge.svg",
  w: W,
  h: H,
  title:
    "Long ago, people from two farm towns build a wooden bridge over a wide river. Stone posts stand in the water, workers hammer boards and carry a log, a girl brings a bucket of water, and a teacher holds the plan under a willow tree.",
  draw() {
    let s = "";
    // sky and distance
    s += sky(W, 240, "morning");
    s +=
      cloud(120, 52, 0.8, { tone: "#f6f8fa" }) +
      cloud(400, 36, 0.6, { tone: "#eef3f6" }) +
      cloud(560, 70, 0.9, { tone: "#f2f5f7" });
    s += path(
      "M0 196 C90 160 200 168 300 190 C400 210 500 166 640 176 V306 H0Z",
      haze(P.grassDark, 0.55),
    );
    // the river winding away into the distance
    s += path(
      "M236 306 C270 290 300 280 312 266 C318 258 330 252 340 250 C344 254 340 262 350 270 C366 284 400 296 420 306Z",
      haze(P.water, 0.35),
    );
    s += farTown(48, 192, 3, 0.95);
    s += farTown(470, 184, 7, 0.95);
    // left hill (Willow-side) and right hill, with fields
    s += path(
      "M0 226 C60 206 140 210 210 236 C240 248 250 270 262 306 H0Z",
      vgrad([
        [0, P.grassLight],
        [1, P.grass],
      ]),
    );
    s += field("M20 230 C70 216 120 218 170 232 L176 246 C120 232 70 232 26 244Z", P.grassDark);
    s += path(
      "M640 222 C580 204 500 206 440 232 C412 246 398 272 390 306 H640Z",
      vgrad([
        [0, P.grassLight],
        [1, P.grass],
      ]),
    );
    s += field("M470 230 C520 214 580 214 628 226 L624 240 C576 228 520 230 476 244Z", "#c9a95a");
    // river
    s += rect(
      0,
      WATER_Y - 6,
      W,
      H - WATER_Y + 6,
      vgrad([
        [0, P.waterLight],
        [0.4, P.water],
        [1, P.waterDark],
      ]),
    );
    s += path(
      `M248 ${WATER_Y - 6} C300 ${WATER_Y - 12} 350 ${WATER_Y - 12} 400 ${WATER_Y - 6}Z`,
      P.waterLight,
      'opacity=".5"',
    );
    // near banks: grassy foreground sloping down to a muddy edge at the water
    const bankL = `M0 282 C80 276 150 280 206 292 C230 298 244 314 252 ${H} H0Z`;
    const bankR = `M640 280 C560 274 490 280 438 294 C416 302 404 318 398 ${H} H640Z`;
    s += path(
      bankL,
      vgrad([
        [0, P.grassLight],
        [0.5, P.grass],
        [1, P.grassDark],
      ]),
    );
    s += path(
      bankR,
      vgrad([
        [0, P.grassLight],
        [0.5, P.grass],
        [1, P.grassDark],
      ]),
    );
    s += stroke(`M150 284 C190 288 214 296 228 306 C240 318 246 350 252 ${H}`, "#a7784c", 9);
    s += stroke(`M496 282 C460 288 436 296 422 306 C410 318 404 350 398 ${H}`, "#a7784c", 9);
    s += stroke(
      `M156 290 C190 294 210 300 222 310 C232 322 238 350 244 ${H}`,
      P.grassDark,
      3,
      'opacity=".5"',
    );
    // ripples
    const R = rng(9);
    let rip = "";
    for (let i = 0; i < 14; i++) {
      const x = 250 + R() * 150;
      const y = WATER_Y + 18 + R() * 70;
      rip += `M${f(x)} ${f(y)} q8 -3 16 0`;
    }
    s += stroke(rip, "#ffffff", 1.8, 'opacity=".5"');

    // bridge: stone piers, timber beams, deck laid part way across
    const deckY = 262;
    s += pier(292, deckY + 6, 34);
    s += pier(372, deckY + 6, 34);
    // under-beams from bank to bank (the frame)
    s += rect(196, deckY + 2, 252, 6, P.woodDark);
    s +=
      line(208, deckY + 8, 260, WATER_Y - 4, P.woodDark, 4) +
      line(438, deckY + 8, 404, WATER_Y - 4, P.woodDark, 4);
    // finished deck (left part) with railing
    s += rect(190, deckY - 8, 176, 10, P.wood) + rect(190, deckY - 8, 176, 3, P.woodLight);
    for (let x = 194; x < 364; x += 9)
      s += line(x, deckY - 7, x, deckY + 1, P.woodDark, 0.8, 'opacity=".45"');
    for (let x = 198; x <= 342; x += 24) s += rect(x, deckY - 30, 4, 22, P.woodDark);
    s += rect(196, deckY - 30, 152, 4, P.wood);
    // unfinished part: bare beams only, a few loose planks
    s +=
      rect(366, deckY - 4, 80, 5, P.woodDark) +
      rect(366, deckY + 3, 80, 4, shade(P.woodDark, 0.15));
    s += rect(372, deckY - 9, 22, 5, P.woodLight);
    // reflections of piers
    s +=
      rect(278, WATER_Y + 26, 28, 30, shade(P.waterDark, 0.1), 'opacity=".35"') +
      rect(358, WATER_Y + 26, 28, 30, shade(P.waterDark, 0.1), 'opacity=".35"');

    // the empty ferry tied at the left bank
    s += line(236, 336, 236, 312, P.woodDark, 4);
    s += tr(318, 372, ferry(0, 0), 0.82);
    s += stroke("M236 320 Q258 344 284 362", "#c9a66b", 1.6);

    // supplies: log pile on the right bank, stone pile on the left bank
    s += contact(560, 298, 50, 6, 0.2);
    s += log(512, 292, 88, 7) + log(520, 279, 80, 7) + log(530, 266, 66, 7);
    s += stones(116, 302, 7, 4);

    // willow on the left bank, behind Rosa
    s += willow(56, 300, 1.05);

    // people
    // Rosa Delgado, the teacher, holding the plan, long skirt, hair in a bun
    const rosa = {
      skin: SKIN[2],
      hair: HAIR[0],
      hairStyle: "bun",
      top: "#f4ede0",
      bottom: P.navy,
      skirt: true,
      age: "adult",
      pose: "hold",
      facing: 1,
      item: plan,
      shoes: "#3a2c22",
    };
    s += person(66, 330, 150, rosa);
    // girl with a water bucket walking toward the bridge
    s += person(130, 352, 96, {
      skin: SKIN[4],
      hair: HAIR[0],
      hairStyle: "braid",
      top: P.coral,
      bottom: P.gold,
      skirt: true,
      pose: "walk",
      facing: 1,
      item: bucket,
      mouth: "open",
    });
    // carpenter kneeling-ish on the deck, hammering
    s += person(330, deckY - 8, 104, {
      skin: SKIN[1],
      hair: HAIR[2],
      hairStyle: "cap",
      top: P.blue,
      bottom: "#5b4632",
      age: "adult",
      pose: "reach",
      facing: 1,
      item: hammer(-30),
      sleeve: "short",
      apron: "#c9a66b",
    });
    // second worker on the deck carrying a plank
    const pk = handAt(232, deckY - 8, 100, { pose: "hold", facing: 1, age: "adult" });
    s += person(232, deckY - 8, 100, {
      skin: SKIN[5],
      hair: HAIR[6],
      hairStyle: "short",
      top: P.teal,
      bottom: "#3e4a5c",
      age: "adult",
      pose: "hold",
      facing: 1,
      beard: true,
    });
    s += `<g transform="rotate(-8 ${f(pk[0])} ${f(pk[1])})">${rect(pk[0] - 30, pk[1] - 4, 64, 6, P.woodLight)}${rect(pk[0] - 30, pk[1] + 1, 64, 1.6, P.woodDark, 'opacity=".5"')}</g>`;
    // two workers carrying a log on their shoulders down the right bank, toward the bridge
    const w1 = {
      skin: SKIN[3],
      hair: HAIR[1],
      hairStyle: "curly",
      top: P.gold,
      bottom: "#4e5d6c",
      age: "adult",
      pose: "carry",
      facing: -1,
      sleeve: "short",
    };
    const w2 = {
      skin: SKIN[0],
      hair: HAIR[3],
      hairStyle: "short",
      top: P.red,
      bottom: "#3f4a52",
      age: "adult",
      pose: "carry",
      facing: -1,
      sleeve: "short",
      beard: HAIR[3],
    };
    s += person(612, 356, 142, w2);
    s += person(500, 352, 140, w1);
    // the log rests in their hands, at chest height
    const h1 = handAt(500, 352, 140, { pose: "carry", facing: -1, age: "adult" });
    const h2 = handAt(612, 356, 142, { pose: "carry", facing: -1, age: "adult" });
    const ly = (h1[1] + h2[1]) / 2 - 6;
    s += `<g transform="rotate(-1 556 ${f(ly)})">${rrect(h1[0] - 34, ly - 8, h2[0] - h1[0] + 66, 16, 8, P.bark)}${rect(h1[0] - 28, ly - 3.5, h2[0] - h1[0] + 56, 2.2, P.barkDark, 'opacity=".5"')}${ellipse(h1[0] - 34, ly, 5, 8, P.woodLight)}${ellipse(h1[0] - 34, ly, 2.2, 3.8, P.wood)}</g>`;
    s += circle(h1[0], h1[1], 4.4, w1.skin) + circle(h2[0], h2[1], 4.4, w2.skin);
    // foreground grass tufts and flowers
    s += tuft(20, 378, 1.3) + tuft(232, 372, 1.1) + tuft(420, 368, 1.1) + tuft(632, 388, 1.2);
    s += g(
      [
        [40, 392],
        [196, 366],
        [460, 384],
      ]
        .map(([x, y]) => circle(x, y, 3, P.goldLight) + circle(x + 6, y + 2, 2.6, "#ffffff"))
        .join(""),
    );
    return s;
  },
};
