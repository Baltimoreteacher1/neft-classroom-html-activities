import {
  bench,
  building,
  circle,
  cloud,
  contact,
  g,
  ground,
  HAIR,
  haze,
  hills,
  kid,
  light,
  line,
  P,
  path,
  poly,
  rect,
  rrect,
  SKIN,
  shade,
  sky,
  stroke,
  tr,
  tree,
  tuft,
} from "../../../access-practice-lab/src/art/kit.js";
import { bus } from "../lib/b.mjs";
import { poseMix } from "../lib/e.mjs";

// "Our town long ago": the park in the middle of Pine Valley today. The old stone clock tower stands in the
// park; behind it are the town's big school with a school bus out front, a grocery store and houses on Main
// Street, and pine hills. In front, a grandmother and her grandson sit on a park bench and look together at an
// old photograph of the town. No picnic, letter, phone or room count is shown.

const W = 640;
const H = 400;
const STREET = 236;

/** The old stone clock tower; ground at y. */
function clockTower(x, y) {
  const stone = "#cbb89a";
  let b = contact(x, y, 52, 8, 0.24);
  b +=
    rect(x - 40, y - 20, 80, 20, shade(stone, 0.15)) +
    rect(x - 40, y - 20, 80, 4, light(stone, 0.2));
  b += rect(x - 30, y - 196, 60, 178, stone) + rect(x + 10, y - 196, 20, 178, shade(stone, 0.14));
  let d = "";
  for (let yy = y - 186; yy < y - 20; yy += 14) d += `M${x - 30} ${yy}h60`;
  for (let yy = y - 186, k = 0; yy < y - 20; yy += 14, k++)
    for (let xx = x - 30 + (k % 2 ? 10 : 20); xx < x + 30; xx += 20) d += `M${xx} ${yy}v14`;
  b += stroke(d, shade(stone, 0.22), 1, 'opacity=".5"');
  // arched door and window
  b += path(`M${x - 12} ${y - 20} V${y - 52} a12 12 0 0 1 24 0 V${y - 20}Z`, "#5a4a3a");
  b += path(`M${x - 7} ${y - 100} V${y - 120} a7 7 0 0 1 14 0 V${y - 100}Z`, "#3e4a5c");
  // clock face
  b += circle(x, y - 160, 22, shade(stone, 0.25)) + circle(x, y - 160, 19, "#fbf6ec");
  let t = "";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    t += `M${(x + Math.sin(a) * 15).toFixed(1)} ${(y - 160 - Math.cos(a) * 15).toFixed(1)}L${(x + Math.sin(a) * 17).toFixed(1)} ${(y - 160 - Math.cos(a) * 17).toFixed(1)}`;
  }
  b +=
    stroke(t, P.ink, 1.6) +
    line(x, y - 160, x, y - 172, P.ink, 2.4) +
    line(x, y - 160, x + 9, y - 156, P.ink, 2.4) +
    circle(x, y - 160, 2, P.coral);
  // roof
  b += rect(x - 36, y - 204, 72, 10, shade(stone, 0.3));
  b +=
    poly(
      [
        [x - 38, y - 204],
        [x, y - 254],
        [x + 38, y - 204],
      ],
      P.teal,
    ) +
    poly(
      [
        [x, y - 254],
        [x + 38, y - 204],
        [x, y - 204],
      ],
      shade(P.teal, 0.2),
    );
  b += line(x, y - 254, x, y - 270, P.ink, 2) + circle(x, y - 270, 3, P.gold);
  return b;
}

/** An old faded photograph held in the hands: a farmhouse and a one-storey shop, in brown tones. */
function photo(x, y) {
  const sep = "#e8d6b0";
  let b = rect(x - 30, y - 22, 60, 44, "#fffaf0", 'transform="rotate(-6 ' + x + " " + y + ')"');
  let inner = rect(x - 25, y - 17, 50, 34, sep);
  inner += path(
    `M${x - 25} ${y + 6} Q${x} ${y - 2} ${x + 25} ${y + 4} V${y + 17} H${x - 25}Z`,
    "#c9ad7e",
  );
  inner +=
    rect(x - 18, y - 6, 16, 12, "#a5835a") +
    poly(
      [
        [x - 20, y - 6],
        [x - 10, y - 14],
        [x, y - 6],
      ],
      "#7f6244",
    );
  inner += rect(x + 4, y - 3, 14, 9, "#a5835a") + rect(x + 9, y + 1, 4, 5, "#6f5639");
  inner += circle(x + 16, y - 12, 4, "#f2e3c2");
  b += `<g transform="rotate(-6 ${x} ${y})">${inner}</g>`;
  return b;
}

export default {
  file: "cov-pine-valley-then-and-now.svg",
  w: W,
  h: H,
  title:
    "The park in the middle of a small town today. An old stone clock tower stands in the park. Behind it are a big school with a yellow school bus, a grocery store and houses, with pine trees on the hills. A grandmother and her grandson sit on a bench and look at an old photograph of the town.",
  draw() {
    let s = sky(W, STREET, "day");
    s += cloud(120, 48, 0.8, { tone: "#f6f9fb" }) + cloud(500, 36, 0.6, { tone: "#eef3f6" });
    s += hills(W, STREET - 60, { color: "#5f8f62", far: 0.5, seed: 8, amp: 30 });
    for (const [x, sc] of [
      [30, 0.34],
      [70, 0.28],
      [560, 0.3],
      [600, 0.36],
      [628, 0.28],
    ])
      s += tree(x, STREET - 48, sc, { kind: "pine", tone: haze("#2f6b4f", 0.35) });
    // the big school, left
    s += building(16, STREET, 236, 122, {
      color: P.brick,
      windows: [6, 2],
      roof: "flat",
      trim: P.ivory,
    });
    s +=
      rect(120, STREET - 132, 28, 16, P.ivory) +
      rect(132, STREET - 154, 3, 24, P.ink) +
      path(`M135 ${STREET - 154} h16 l-4 5 l4 5 h-16Z`, P.coral);
    s += bus(250, STREET + 6, 0.52, { facing: 1 });
    // Main Street: grocery store and houses, right
    s += building(392, STREET, 150, 92, {
      color: "#a9c0c4",
      windows: [4, 1],
      awning: P.green,
      sign: "Grocery",
    });
    s += building(548, STREET, 92, 112, {
      color: "#e8d3b0",
      windows: [2, 2],
      roof: "gable",
      roofColor: P.coral,
    });
    s += rect(0, STREET, W, 14, "#9aa0a7") + rect(0, STREET, W, 3, "#c9c5bc");
    // the park lawn
    s += ground(W, STREET + 14, H - STREET - 14, "grass", { seed: 9 });
    s += path(`M0 ${H - 34} Q320 ${H - 70} ${W} ${H - 40} V${H} H0Z`, "#e3d3ad");
    s += path(`M286 ${STREET + 14} L354 ${STREET + 14} L380 ${H - 54} L262 ${H - 50}Z`, "#e3d3ad");
    // tower in the park centre
    s += clockTower(320, STREET + 70);
    // park trees and flower beds
    s += tree(118, STREET + 96, 0.78, { kind: "oak", seed: 5 });
    s += tree(536, STREET + 90, 0.72, { kind: "round", seed: 2 });
    // a small vegetable garden at the edge of the park
    s += rrect(208, STREET + 54, 66, 18, 3, P.woodDark) + rect(212, STREET + 54, 58, 6, P.soilDark);
    for (let i = 0; i < 5; i++)
      s += path(`M${218 + i * 12} ${STREET + 56} q-5 -12 0 -16 q5 4 0 16Z`, P.leaf);
    // the bench with Grandma and her grandson looking at the old photo
    s += bench(400, H - 32, 170, { color: P.wood });
    s += poseMix(
      446,
      H - 58,
      150,
      {
        age: "elder",
        skin: SKIN[4],
        hair: HAIR[5],
        hairStyle: "curly",
        top: P.teal,
        bottom: "#5a6b78",
        glasses: true,
        facing: 1,
        mouth: "smile",
      },
      "read",
      "sit",
    );
    s += poseMix(
      530,
      H - 58,
      112,
      {
        ...kid(0),
        skin: SKIN[1],
        hair: HAIR[2],
        top: P.coral,
        bottom: P.navy,
        facing: -1,
        mouth: "o",
      },
      "read",
      "sit",
    );
    s += `<g transform="translate(492 ${H - 78}) scale(.72) translate(-492 ${-(H - 78)})">${photo(492, H - 78)}</g>`;
    s += tuft(30, H - 8, 1.3) + tuft(600, H - 6, 1.2) + tuft(250, H - 10, 1);
    s += contact(0, 0, 0, 0, 0);
    return g(s);
  },
};
