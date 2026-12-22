import {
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
  tuft,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { mountain } from "../lib/a.mjs";
import { sunHat } from "../lib/d.mjs";
import { headAt, mirrorX } from "../lib/f.mjs";

// Cover for "When the wolves came back": park scientist Dr. Reyes stands with Ana and Ali on a rocky lookout in
// Silver Pine Park. Below them a river winds through a mountain valley between pine woods and willow thickets; on
// a far ridge a single wolf stands. No deer, no beaver dams and no before/after change are shown.

const fx = (n) => n.toFixed(1);

/** A grey wolf standing in profile, facing left; feet at (x, y), scale s. */
const wolf = (x, y, s = 1) => {
  const c = "#7d8792";
  const d = shade(c, 0.25);
  const l = light(c, 0.35);
  let b = contact(0, 0, 26, 4, 0.2);
  b +=
    stroke("M14 -22 L18 -2M22 -22 L24 0", d, 4.4) + stroke("M-12 -22 L-14 -2M-6 -22 L-6 0", d, 4.4);
  b += path("M-18 -34 Q-16 -42 0 -40 Q20 -42 26 -32 Q28 -20 18 -18 H-12 Q-20 -22 -18 -34Z", c);
  b += path("M-14 -22 Q0 -16 20 -20 Q22 -18 18 -18 H-12Z", l, 'opacity=".7"');
  b += path("M26 -32 Q40 -30 44 -14 Q36 -22 26 -24Z", c); // tail
  b += path("M-16 -36 Q-24 -46 -30 -42 L-40 -40 Q-42 -36 -36 -34 L-24 -30Z", c); // head + muzzle
  b +=
    path("M-24 -44 L-22 -52 L-18 -42Z", d) +
    circle(-30, -40, 1.4, P.ink) +
    circle(-41, -37, 1.4, P.ink);
  b += path("M-24 -30 Q-20 -26 -14 -28 L-16 -34Z", l, 'opacity=".8"');
  b += stroke("M-10 -22 L-10 -2M18 -22 L20 0", c, 4.6);
  return `<g transform="translate(${fx(x)} ${fx(y)}) scale(${fx(s)})">${b}</g>`;
};

/** A willow: a short trunk with long hanging strands; base at (x, y), scale s. */
const willow = (x, y, s = 1, seed = 1) => {
  const R = rng(seed);
  const c = "#8fb36f";
  let b = contact(0, 0, 28, 4, 0.18) + path("M-3 0 Q-2 -20 -6 -34 H4 Q2 -20 4 0Z", P.bark);
  b += ellipse(0, -46, 34, 22, shade(c, 0.12)) + ellipse(-8, -52, 22, 14, c);
  let d = "";
  for (let i = 0; i < 20; i++) {
    const sx = -32 + i * 3.4 + R() * 2;
    d += `M${fx(sx)} ${fx(-50 + R() * 8)} q${fx(-2 + R() * 4)} 18 ${fx(-1 + R() * 2)} ${fx(30 + R() * 12)}`;
  }
  b += stroke(d, c, 3.2) + ellipse(-4, -50, 18, 9, light(c, 0.2), 'opacity=".8"');
  return `<g transform="translate(${fx(x)} ${fx(y)}) scale(${fx(s)})">${b}</g>`;
};

/** Binoculars held up to the eyes; drawn at the hand. */
const binoculars = `<g transform="scale(.6)">${rrect(-10, -16, 9, 16, 3, "#2f3a46")}${rrect(2, -16, 9, 16, 3, "#2f3a46")}${rect(-2, -10, 5, 4, "#4b5866")}${circle(-5.5, -16, 3, "#8fb7c9")}${circle(6.5, -16, 3, "#8fb7c9")}</g>`;

const reyes = { pose: "point", facing: -1, age: "adult" };
const ali = { pose: "reach", facing: 1, age: "adult" };

export default {
  file: "cov-wolves-food-web.svg",
  w: 640,
  h: 400,
  title:
    "A park scientist and two students stand on a rocky lookout above a mountain valley. A river winds between pine trees and willows below them, and far away a wolf stands on a ridge.",
  draw: () =>
    sky(640, 260, "morning") +
    cloud(140, 54, 0.8, { tone: "#f4f7f9" }) +
    cloud(470, 40, 0.6) +
    mountain(120, 200, 320, 150, { color: haze("#7a9f8a", 0.35) }) +
    mountain(330, 200, 300, 170, { color: haze("#6f8f7f", 0.3) }) +
    mountain(560, 204, 330, 140, { color: haze("#7a9f8a", 0.35) }) +
    // far ridge with the wolf
    rect(0, 194, 640, 80, haze("#6f9a72", 0.35)) +
    path(
      "M0 206 C120 192 240 188 330 204 C420 220 520 210 640 196 V280 H0Z",
      vgrad([
        [0, haze("#5f8a62", 0.25)],
        [1, "#5f8a62"],
      ]),
    ) +
    wolf(262, 194, 0.5) +
    // distant pines along the ridge
    [40, 70, 100, 400, 430, 470, 500, 600, 624]
      .map((x, i) =>
        tree(x, 214 - (i % 2) * 6, 0.24 + (i % 3) * 0.03, {
          kind: "pine",
          seed: i + 2,
          tone: haze("#2f6b4f", 0.25),
        }),
      )
      .join("") +
    // valley floor and the river
    path(
      "M0 250 C160 240 360 246 640 236 V400 H0Z",
      vgrad([
        [0, P.grassLight],
        [1, P.grass],
      ]),
    ) +
    path(
      "M640 238 C560 246 470 246 420 258 C360 272 400 292 330 306 C250 322 160 316 90 340 C50 354 20 370 0 380 V400 H40 C70 380 110 362 170 348 C250 330 330 330 400 312 C470 294 440 274 500 262 C560 250 600 250 640 248Z",
      vgrad([
        [0, P.waterLight],
        [1, P.water],
      ]),
    ) +
    stroke("M500 254 h24M380 290 h22M250 326 h30M120 350 h26", "#ffffff", 2, 'opacity=".55"') +
    willow(520, 256, 0.8, 2) +
    willow(452, 266, 0.9, 4) +
    willow(352, 296, 1, 6) +
    willow(290, 316, 1.05, 3) +
    willow(110, 346, 1.1, 8) +
    willow(214, 344, 1.15, 5) +
    tree(380, 252, 0.4, { kind: "pine", seed: 3 }) +
    tree(600, 244, 0.36, { kind: "pine", seed: 5 }) +
    tree(160, 280, 0.46, { kind: "pine", seed: 7 }) +
    // the rocky lookout in the foreground
    path(
      "M318 400 C340 350 380 326 440 316 C520 304 600 308 640 312 V400Z",
      vgrad([
        [0, "#b9b2a6"],
        [1, "#8f897f"],
      ]),
    ) +
    path(
      "M360 400 C380 366 420 346 480 340 C540 334 600 338 640 344 V400Z",
      "#a39d92",
      'opacity=".7"',
    ) +
    stroke("M420 330 l26 6M520 320 l30 4M590 330 l22 8", "#7e786e", 2, 'opacity=".6"') +
    tuft(352, 372, 0.8) +
    tuft(626, 318, 0.8) +
    tree(626, 330, 0.62, { kind: "pine", seed: 9 }) +
    // Dr. Reyes points out over the valley; Ana listens; Ali looks through binoculars
    person(446, 340, 178, {
      ...reyes,
      skin: SKIN[2],
      hair: HAIR[1],
      hairStyle: "long",
      top: "#c9b27c",
      bottom: "#5a6b52",
      coat: "#5a7a52",
      mouth: "open",
    }) +
    sunHat([headAt(446, 340, 178).x, headAt(446, 340, 178).y], headAt(446, 340, 178).r, "#d8c08a") +
    person(510, 344, 150, {
      pose: "stand",
      facing: -1,
      age: "adult",
      skin: SKIN[4],
      hair: HAIR[0],
      hairStyle: "puffs",
      top: P.coral,
      bottom: P.navy,
      backpack: P.gold,
    }) +
    mirrorX(
      572,
      person(572, 350, 156, {
        ...ali,
        pose: "think",
        item: binoculars,
        skin: SKIN[1],
        hair: HAIR[0],
        hairStyle: "short",
        top: P.teal,
        bottom: "#3e4a5c",
        backpack: P.coral,
      }),
    ),
};
