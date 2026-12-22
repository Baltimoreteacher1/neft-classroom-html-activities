import {
  bookshelf,
  circle,
  contact,
  ellipse,
  g,
  HAIR,
  light,
  P,
  path,
  person,
  rect,
  rrect,
  SKIN,
  shade,
  stroke,
  vgrad,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { pottedPlant } from "../lib/b.mjs";
import { handAt } from "../lib/c.mjs";
import { room, wallClock, whiteboard } from "../lib/e.mjs";

// Cover for "Sharing in equal groups": Maya at her desk, ready to share her crayons. A sheet of paper with three
// empty circles drawn on it lies in front of her; her crayons are in one loose pile beside an open box, and she holds
// one crayon over the first circle. The circles are still empty, so the picture does not show how many go in each.

const W = 640;
const H = 400;
const BACK = 292;

/** A crayon centred at 0,0 along +x (tip at +x), length ≈ 64 at s=1. */
const crayon = (c) =>
  rect(-30, -5, 50, 10, c, 'rx="2.5"') +
  rect(-30, -5, 50, 3.2, light(c, 0.35), 'rx="1.5"') +
  rect(-30, 2, 50, 3, shade(c, 0.2)) +
  rect(-20, -5, 30, 10, light(c, 0.12)) +
  stroke("M-20 -5 v10M10 -5 v10", shade(c, 0.3), 1.4) +
  path("M20 -5 L32 -1.5 Q34 0 32 1.5 L20 5Z", c) +
  path("M20 1 L32 1.5 Q34 0 32 -0 L20 5Z", shade(c, 0.18), 'opacity=".7"');

const crayonAt = (x, y, rot, c, s = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">` +
  `<ellipse cx="2" cy="7" rx="30" ry="3.4" fill="#1c2f4a" opacity=".13"/>` +
  crayon(c) +
  "</g>";

const COLORS = [
  P.red,
  P.blue,
  P.gold,
  P.green,
  P.orange,
  P.teal,
  "#ec9a8a",
  P.navy,
  "#8a5a30",
  P.coral,
  P.yellow,
  P.leafDark,
];

/** Open crayon box lying on the desk. */
const box = (x, y) =>
  `<g transform="translate(${x} ${y}) rotate(-6)">` +
  ellipse(0, 26, 46, 6, "#1c2f4a", 'opacity=".16"') +
  path("M-40 -6 L40 -6 L36 24 H-36Z", P.gold) +
  path("M10 -6 L40 -6 L36 24 H8Z", shade(P.gold, 0.18), 'opacity=".7"') +
  path("M-40 -6 L-30 -30 H30 L40 -6Z", light(P.gold, 0.2)) +
  path("M-30 -30 H30 L28 -24 H-28Z", shade(P.gold, 0.3), 'opacity=".5"') +
  path("M-26 4 Q0 -4 26 4 L24 16 Q0 10 -24 16Z", P.green) +
  rect(-30, -6, 60, 4, shade(P.gold, 0.35), 'opacity=".45"') +
  "</g>";

export default {
  file: "cov-sharing-in-equal-groups.svg",
  w: W,
  h: H,
  title:
    "Maya sits at her classroom desk with a pile of crayons next to an open crayon box. In front of her is a paper with three empty circles drawn on it, and she holds one crayon over the first circle.",
  draw() {
    let s = room(W, H, 250, { wall: "#e6eef0", floor: "tile" });
    s += whiteboard(206, 34, 228, 122, { marks: true });
    s += wallWindow(500, 40, 104, 124, { view: "day", curtain: P.teal });
    s += wallClock(118, 66, 22);
    // cork board with children's drawings
    s += rect(24, 112, 150, 104, "#c99d6b") + rect(30, 118, 138, 92, "#d9b17f");
    for (const [px, py, c, r] of [
      [40, 126, P.ivory, -4],
      [102, 124, "#fdf1d6", 3],
      [56, 168, "#e7f3f7", 2],
      [114, 170, P.ivory, -3],
    ])
      s += `<g transform="rotate(${r} ${px + 22} ${py + 16})">${rect(px, py, 44, 34, c)}${circle(px + 14, py + 14, 6, P.coral)}${path(`M${px + 6} ${py + 30} Q${px + 22} ${py + 14} ${px + 40} ${py + 30}Z`, P.grass)}${circle(px + 22, py + 2, 2.4, P.red)}</g>`;
    // reading corner in the back
    s += bookshelf(520, 252, 100, 84, { seed: 4 });
    s += pottedPlant(498, 252, 0.9, { pot: P.gold });
    // Maya
    const maya = {
      skin: SKIN[2],
      hair: HAIR[0],
      hairStyle: "long",
      top: P.coral,
      bottom: P.navy,
      mouth: "smile",
    };
    const mx = 238;
    const mh = 236;
    const my = 438;
    s += person(mx, my, mh, { ...maya, pose: "point", facing: 1 });

    // desk top seen from above
    s += path(
      `M20 ${BACK} H620 L640 ${H} H0Z`,
      vgrad([
        [0, P.woodLight],
        [1, light(P.woodLight, 0.1)],
      ]),
    );
    s += rect(0, BACK, W, 4, shade(P.woodLight, 0.2), 'opacity=".5"');
    // big paper with three empty circles drawn in pencil
    s += path(`M248 304 L602 300 L626 396 L232 400Z`, "#1c2f4a", 'opacity=".1"');
    s += path(`M244 300 L598 296 L620 392 L228 396Z`, "#ffffff");
    s += path(`M244 300 L598 296 L600 304 L245 308Z`, "#eef2f4");
    for (const cx of [312, 420, 530]) {
      const cy = 348;
      s += ellipse(cx, cy, 46, 30, "#fbf6ec");
      s += stroke(
        `M${cx - 46} ${cy} A46 30 0 1 1 ${cx + 46} ${cy + 1} A46 30 0 1 1 ${cx - 45} ${cy - 3}`,
        "#56606b",
        2.4,
      );
    }
    // crayon box and the pile of crayons, left of the paper
    s += box(104, 324);
    const pile = [
      [70, 366, 18],
      [96, 360, -12],
      [128, 372, 30],
      [150, 360, -40],
      [84, 384, -6],
      [118, 388, 12],
      [160, 386, -22],
      [60, 348, 50],
      [176, 368, 70],
      [140, 344, 8],
      [104, 346, -30],
    ];
    pile.forEach(([x, y, r], i) => (s += crayonAt(x, y, r, COLORS[i])));
    // Maya's hand holding one crayon over the first circle
    const [hx, hy] = handAt(mx, my, mh, { pose: "point", facing: 1 });
    s += crayonAt(hx + 6, hy + 10, 62, COLORS[11], 1.05);
    s += circle(hx, hy, 9.5, SKIN[2]) + circle(hx + 4, hy + 4, 5, shade(SKIN[2], 0.12));
    s += contact(hx + 16, 336, 14, 3, 0.14);
    return s;
  },
};
