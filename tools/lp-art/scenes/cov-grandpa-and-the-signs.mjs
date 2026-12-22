import {
  bird,
  building,
  circle,
  cloud,
  contact,
  ellipse,
  g,
  HAIR,
  haze,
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
  tree,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { loaf } from "../lib/b.mjs";
import { hydrant, shopFront } from "../lib/d.mjs";
import { handAt, headAt } from "../lib/f.mjs";

// The first week in a new city. On a busy sidewalk, Grandpa Ilir, in a flat cap and a long coat, reaches up toward a
// green street sign whose lettering is a jumble of shapes. Beside him the narrator, a teenager with a backpack, looks
// down at a phone. Behind them: a bakery with bread in the window, a brick apartment building and other shops.
// A dry, cloudy morning (not the rainy Saturday of the story); no bus stop and no market, which questions ask about.

const SIDEWALK = 300;
const CURB = 372;

/** A green street-name blade with unreadable letter shapes (the narrator's "locked door"). */
const blade = (x, y, w, seed) => {
  const R = rng(seed);
  let b =
    rrect(x, y, w, 24, 4, "#1f6b4a") +
    rrect(x + 2, y + 2, w - 4, 20, 3, "none", `stroke="#ffffff" stroke-width="1.4" opacity=".85"`);
  // blurred, swirling marks: the letters "twisted into shapes" the narrator could not read
  let d = "";
  let cx = x + 10;
  const t = y + 12;
  while (cx < x + w - 16) {
    const len = 16 + Math.floor(R() * 14);
    d += `M${cx} ${t}`;
    for (let k = 0; k < len; k += 6) d += `q3 ${R() < 0.5 ? -7 : 6} 6 0`;
    cx += len + 7;
  }
  b += stroke(d, "#ffffff", 2, 'fill="none" stroke-linecap="round" stroke-linejoin="round"');
  return b;
};

/** Street-sign pole with two blades at the top; ground at y. */
const signPost = (x, y) => {
  let b = contact(x, y, 12, 3, 0.24);
  b += rect(x - 3.5, y - 236, 7, 236, "#5d6772") + rect(x, y - 236, 3.5, 236, "#4b5560");
  b += rect(x - 3, y - 246, 6, 12, "#4b5560");
  // the second blade turns away from us (seen nearly edge-on)
  b += path(
    `M${x - 2} ${y - 236} L${x + 26} ${y - 244} L${x + 26} ${y - 222} L${x - 2} ${y - 214}Z`,
    "#18573c",
  );
  b += blade(x - 64, y - 212, 128, 7);
  return g(b);
};

/** Flat cap on a kit person's head (facing right). */
const flatCap = ({ x, y, r }, color) =>
  g(
    path(
      `M${x - r * 1.06} ${y - r * 0.15} Q${x - r * 0.9} ${y - r * 1.25} ${x + r * 0.25} ${y - r * 1.12} Q${x + r * 1.05} ${y - r * 0.95} ${x + r * 1.1} ${y - r * 0.32}Z`,
      color,
    ) +
      path(
        `M${x + r * 0.5} ${y - r * 0.42} Q${x + r * 1.4} ${y - r * 0.5} ${x + r * 1.55} ${y - r * 0.18} Q${x + r * 1.0} ${y - r * 0.12} ${x + r * 0.5} ${y - r * 0.24}Z`,
        shade(color, 0.25),
      ) +
      path(
        `M${x - r * 0.6} ${y - r * 0.95} Q${x - r * 0.1} ${y - r * 1.2} ${x + r * 0.4} ${y - r * 1.05}`,
        "none",
        `stroke="${light(color, 0.3)}" stroke-width="${r * 0.14}"`,
      ),
  );

/** A phone held in the hand. */
const phone = () => g(rrect(-5, -9, 10, 17, 2, "#2c3a4a") + rect(-3.6, -7.2, 7.2, 12.4, "#9fd0e6"));

/** Far skyline in haze. */
const skyline = () => {
  let b = "";
  const tops = [
    [0, 120, 70],
    [64, 96, 58],
    [118, 140, 80],
    [190, 84, 64],
    [248, 118, 70],
    [312, 70, 52],
    [358, 110, 84],
    [436, 90, 60],
    [492, 128, 74],
    [560, 100, 80],
  ];
  for (const [x, top, w] of tops)
    b +=
      rect(x, top, w, SIDEWALK - top, haze("#9fb0bd", 0.35)) +
      rect(x + w * 0.7, top, w * 0.3, SIDEWALK - top, haze("#8c9eac", 0.35));
  return b;
};

const Gpa = { pose: "reach", age: "elder", facing: 1 };

export default {
  file: "cov-grandpa-and-the-signs.svg",
  w: 640,
  h: 400,
  title:
    "On a city sidewalk, a grandfather in a flat cap and a long coat reaches up toward a green street sign covered in letters. Next to him, a teenager with a backpack looks down at a phone. A bakery and an apartment building stand behind them.",
  draw: () => {
    const head = headAt(408, 358, 172, Gpa);
    const [hx, hy] = handAt(408, 358, 172, Gpa);
    return (
      sky(640, SIDEWALK, "morning") +
      cloud(90, 50, 0.9, { tone: "#f4f7f9" }) +
      cloud(330, 34, 0.7, { tone: "#eef2f5" }) +
      cloud(560, 60, 1, { tone: "#e9eef1" }) +
      skyline() +
      // near buildings
      shopFront(16, SIDEWALK, 178, 196, {
        color: "#f0c9a8",
        awning: P.coral,
        signArt: loaf(105, SIDEWALK - 172, 1.25),
        windowArt:
          rect(26, SIDEWALK - 70, 86, 4, P.woodDark) +
          loaf(44, SIDEWALK - 76, 0.9) +
          loaf(76, SIDEWALK - 76, 0.9) +
          loaf(60, SIDEWALK - 92, 0.8) +
          circle(98, SIDEWALK - 80, 8, "#dda25a") +
          circle(98, SIDEWALK - 80, 3, "#c8873f"),
      }) +
      building(206, SIDEWALK, 152, 250, { color: P.brick, windows: [3, 5], trim: P.ivory }) +
      shopFront(370, SIDEWALK, 140, 168, {
        color: "#cfe0d8",
        awning: P.teal,
        signArt: circle(440, SIDEWALK - 147, 9, P.gold) + circle(440, SIDEWALK - 147, 4, "#fbf6ec"),
        windowArt:
          rect(386, SIDEWALK - 70, 60, 4, P.woodDark) +
          rrect(392, SIDEWALK - 92, 14, 22, 3, P.coralLight) +
          rrect(412, SIDEWALK - 88, 14, 18, 3, P.goldLight) +
          rrect(432, SIDEWALK - 94, 10, 24, 3, P.tealLight),
      }) +
      building(520, SIDEWALK, 130, 214, {
        color: "#e4cfa6",
        windows: [2, 4],
        trim: P.ivory,
        door: true,
      }) +
      // sidewalk, curb and a sliver of street
      rect(
        0,
        SIDEWALK,
        640,
        CURB - SIDEWALK,
        vgrad([
          [0, "#d8d3c8"],
          [1, "#c7c1b5"],
        ]),
      ) +
      stroke(
        Array.from(
          { length: 9 },
          (_, i) => `M${i * 80 - 20} ${SIDEWALK}L${i * 92 - 60} ${CURB}`,
        ).join("") + `M0 ${SIDEWALK + 30}H640`,
        "#b3ad9f",
        1.2,
        'opacity=".55"',
      ) +
      rect(0, CURB, 640, 8, "#e6e1d6") +
      rect(
        0,
        CURB + 8,
        640,
        20,
        vgrad([
          [0, "#6b7178"],
          [1, P.road],
        ]),
      ) +
      stroke("M0 392 H640", "#f2c335", 2.4, 'stroke-dasharray="40 26" opacity=".85"') +
      tree(604, SIDEWALK + 30, 0.78, { seed: 4 }) +
      g(rrect(578, SIDEWALK + 24, 52, 12, 3, "#9a6a44")) +
      hydrant(566, CURB - 4, 1) +
      bird(150, CURB - 6, 0.55, { color: "#8a929b", facing: -1 }) +
      bird(176, CURB - 2, 0.5, { color: "#9aa3ad", facing: 1 }) +
      signPost(486, CURB - 2) +
      // the narrator, looking at a phone
      person(312, 364, 150, {
        pose: "read",
        age: "adult",
        facing: 1,
        skin: SKIN[1],
        hair: HAIR[1],
        hairStyle: "short",
        top: P.blue,
        bottom: "#2f4858",
        mouth: "flat",
        backpack: P.gold,
        item: phone(),
      }) +
      // Grandpa Ilir reaching toward the sign
      person(408, 358, 172, {
        ...Gpa,
        skin: SKIN[1],
        hair: HAIR[5],
        hairStyle: "short",
        beard: "#e8e2d8",
        glasses: true,
        top: "#e9eef2",
        coat: "#7a5236",
        bottom: "#3e4a5c",
        scarf: P.coral,
        mouth: "o",
      }) +
      flatCap(head, "#5d6772") +
      ellipse(hx, hy, 0.1, 0.1, "none")
    );
  },
};
