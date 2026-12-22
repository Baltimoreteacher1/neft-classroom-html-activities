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
  rect,
  rrect,
  SKIN,
  shade,
  sky,
  stroke,
  tag,
  tree,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { handAt } from "../lib/f.mjs";

// Cover for "Which notebook deal is better?": two students on a sidewalk between two shops, Store A and Store B.
// Each shop window shows its packs of notebooks (bundles of 3 at Store A, bundles of 5 at Store B). The price
// tags are blank: the prices, the unit prices and the better buy are for the student to work out.

const fx = (n) => n.toFixed(1);
const WALK = 318; // where the shop fronts meet the sidewalk
const COVERS = [P.coral, P.teal, P.gold, P.blue, P.green, P.orange];

/** One pack of n notebooks, fanned slightly and tied with a paper band; bottom centre at (x, y). */
const pack = (x, y, n, seed = 0) => {
  const w = 26;
  const h = 38;
  const step = 6;
  const x0 = x - ((n - 1) * step) / 2;
  let s = ellipse(x, y, (w + n * step) * 0.55, 2.6, "#1c2f4a", 'opacity=".16"');
  for (let i = 0; i < n; i++) {
    const c = COVERS[(i + seed) % COVERS.length];
    const cx = x0 + i * step;
    s += rect(cx - w / 2, y - h, w, h, c) + rect(cx - w / 2, y - h, 3, h, shade(c, 0.25));
    s += rect(cx - w / 2 + 5, y - h + 5, w - 9, 2.2, light(c, 0.4), 'opacity=".8"');
  }
  // band around the pack, and a small blank price tag
  s += rect(x0 - w / 2 - 1, y - h * 0.52, (n - 1) * step + w + 2, 6, "#f7f1e2");
  return g(s);
};

/** A small blank price tag on a string, hanging at (x, y). */
const blankTag = (x, y) =>
  g(
    stroke(`M${x} ${y - 10}v6`, "#8b96a1", 1) +
      rrect(x - 8, y - 4, 16, 10, 2, "#ffffff") +
      circle(x - 4.5, y + 1, 1.2, "#c9ced4"),
  );

/** A shop front: wall, sign board with its short name, striped awning, display window with packs, door. */
const shop = (x, w, { wall, trim, awning, label, n, seed, doorLeft }) => {
  const h = 236;
  const top = WALK - h;
  let s = contact(x + w / 2, WALK, w * 0.56, 5, 0.18);
  s +=
    rect(x, top, w, h, wall) +
    rect(x + w * 0.78, top, w * 0.22, h, shade(wall, 0.1), 'opacity=".55"');
  s +=
    rect(x - 6, top - 10, w + 12, 12, shade(wall, 0.32)) +
    rect(x - 6, top - 10, w + 12, 3, light(wall, 0.2));
  // upstairs windows
  for (const k of [0.18, 0.5, 0.82]) {
    const wx = x + w * k - 15;
    s +=
      rect(wx - 3, top + 10, 36, 28, trim) +
      rect(
        wx,
        top + 13,
        30,
        22,
        vgrad([
          [0, "#d6ecf3"],
          [1, "#9cc7da"],
        ]),
      ) +
      path(
        `M${wx} ${top + 35} L${wx + 18} ${top + 13} L${wx + 26} ${top + 13} L${wx + 8} ${top + 35}Z`,
        "#ffffff",
        'opacity=".35"',
      );
  }
  // sign board
  s +=
    rrect(x + w / 2 - 54, top + 46, 108, 32, 6, shade(trim, 0.05)) +
    rrect(x + w / 2 - 50, top + 50, 100, 24, 4, P.navy);
  s += tag(x + w / 2, top + 62, label, {
    size: 15,
    fill: P.navy,
    ink: "#fbf6ec",
    edge: P.navy,
    pad: 4,
  });
  // awning
  const ay = top + 86;
  const k = 7;
  for (let i = 0; i < k; i++) {
    const sx = x - 8 + ((w + 16) / k) * i;
    const sw = (w + 16) / k;
    s += path(
      `M${fx(sx)} ${ay} h${fx(sw)} l-3 20 a${fx(sw / 2 - 3)} 6 0 0 1 ${fx(-(sw - 6))} 0Z`,
      i % 2 ? "#fbf6ec" : awning,
    );
  }
  s += rect(x - 8, ay - 3, w + 16, 4, shade(awning, 0.3));
  // display window and door
  const dw = 42;
  const doorX = doorLeft ? x + 12 : x + w - 12 - dw;
  const winX = doorLeft ? x + 12 + dw + 12 : x + 12;
  const winW = w - 24 - dw - 12;
  const winTop = ay + 28;
  const winBot = WALK - 14;
  s += rect(winX - 5, winTop - 5, winW + 10, winBot - winTop + 10, trim);
  s += rect(
    winX,
    winTop,
    winW,
    winBot - winTop,
    vgrad([
      [0, "#f4ecd9"],
      [1, "#e6d8bb"],
    ]),
  );
  // two display shelves with packs
  const rows = [winTop + 52, winBot - 10];
  for (const [r, ry] of rows.entries()) {
    s +=
      rect(winX + 4, ry, winW - 8, 5, P.woodDark) +
      rect(winX + 4, ry, winW - 8, 1.6, light(P.wood, 0.2));
    const count = n === 3 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const px = winX + ((i + 0.5) * winW) / count;
      s += pack(px, ry, n, seed + i + r * 2);
      s += blankTag(px + 6, ry + 12);
    }
  }
  // glass shine over the window
  s += path(
    `M${winX + winW * 0.55} ${winTop} h${winW * 0.16} L${winX + winW * 0.36} ${winBot} h${-winW * 0.16}Z`,
    "#ffffff",
    'opacity=".22"',
  );
  s += rect(winX - 7, winBot + 5, winW + 14, 6, shade(trim, 0.2));
  s +=
    rect(doorX - 4, winTop - 6, dw + 8, WALK - winTop + 6, trim) +
    rect(doorX, winTop - 2, dw, WALK - winTop + 2, P.teal);
  s += rect(
    doorX + 6,
    winTop + 6,
    dw - 12,
    52,
    vgrad([
      [0, "#d6ecf3"],
      [1, "#9cc7da"],
    ]),
  );
  s += rrect(doorX + dw - 10, winTop + 76, 4, 14, 2, P.goldLight);
  return g(s);
};

/** A folded shopping list held in the hand. */
const list = g(
  `<g transform="rotate(-8)">` +
    rect(-11, -30, 22, 30, "#fffdf7") +
    stroke("M-7 -24h14M-7 -18h11M-7 -12h14M-7 -6h9", "#9fb3c4", 1.4) +
    `</g>`,
);

const girl = { pose: "point", facing: -1, age: "adult" };
const boy = { pose: "point", facing: 1, age: "adult" };

export default {
  file: "cov-notebook-better-buy.svg",
  w: 640,
  h: 400,
  title:
    "Two students stand on a sidewalk between two shops, Store A and Store B. Both shop windows show packs of notebooks with small blank price tags. One student holds a shopping list.",
  draw: () =>
    sky(640, 330, "day") +
    cloud(110, 50, 0.8) +
    cloud(540, 36, 0.65, { tone: "#f4f7f9" }) +
    // far buildings between the shops
    rect(286, 120, 70, 200, haze(P.brick, 0.55)) +
    rect(296, 134, 14, 18, haze("#9cc7da", 0.3)) +
    rect(326, 134, 14, 18, haze("#9cc7da", 0.3)) +
    rect(296, 166, 14, 18, haze("#9cc7da", 0.3)) +
    rect(326, 166, 14, 18, haze("#9cc7da", 0.3)) +
    tree(321, 302, 0.62, { seed: 4, tone: "#5a9a62" }) +
    shop(6, 282, {
      wall: "#e8c7a8",
      trim: "#f7f1e6",
      awning: P.coral,
      label: "Store A",
      n: 3,
      seed: 0,
      doorLeft: false,
    }) +
    shop(352, 282, {
      wall: "#b9d3d8",
      trim: "#f7f1e6",
      awning: P.teal,
      label: "Store B",
      n: 5,
      seed: 2,
      doorLeft: true,
    }) +
    // sidewalk and curb
    rect(
      0,
      WALK,
      640,
      82,
      vgrad([
        [0, "#dcd8cf"],
        [1, "#c4bfb4"],
      ]),
    ) +
    stroke(
      "M0 352H640M90 318L60 400M250 318L236 400M410 318L420 400M570 318L600 400",
      "#b3ad9f",
      1.4,
      'opacity=".7"',
    ) +
    rect(0, 388, 640, 12, "#a8a397") +
    // the two students, each pointing to a different shop
    person(268, 384, 168, {
      ...girl,
      skin: SKIN[3],
      hair: HAIR[0],
      hairStyle: "braid",
      top: P.gold,
      bottom: P.navy,
      backpack: P.teal,
    }) +
    person(374, 386, 176, {
      ...boy,
      skin: SKIN[0],
      hair: HAIR[3],
      hairStyle: "short",
      top: P.blue,
      bottom: "#3e4a5c",
      backpack: P.coral,
    }) +
    // shopping list in the girl's other hand
    (() => {
      const [hx, hy] = handAt(268, 384, 168, { ...girl, side: -1 });
      return `<g transform="translate(${fx(hx)} ${fx(hy)})">${list}</g>`;
    })(),
};
