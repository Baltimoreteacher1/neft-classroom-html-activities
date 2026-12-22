import {
  circle,
  contact,
  g,
  HAIR,
  light,
  line,
  P,
  path,
  person,
  rect,
  rrect,
  SKIN,
  shade,
  stroke,
  tr,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { chairBack, lightShaft, room, seatedBack, wallClock } from "../lib/e.mjs";

// Cover for "Phones in lockers? A class debate": a class debate seen from the audience. Zara speaks at one
// podium, Malik listens at the other, and Mr. Grant stands between them holding a timer. Through the open door
// a row of hallway lockers shows where the debate topic lives. Nothing shows which side each speaker takes.

const floorY = 262;

/** A wooden lectern seen from the front; floor at y. */
const podium = (x, y, color = P.wood) => {
  let s = contact(x, y, 46, 6, 0.22);
  s += path(`M${x - 30} ${y} L${x - 24} ${y - 92} H${x + 24} L${x + 30} ${y}Z`, color);
  s += path(
    `M${x + 6} ${y - 92} H${x + 24} L${x + 30} ${y} H${x + 8}Z`,
    shade(color, 0.14),
    'opacity=".8"',
  );
  s += rect(x - 26, y - 70, 52, 4, shade(color, 0.25), 'opacity=".5"');
  // slanted top with a few note cards
  s += path(
    `M${x - 40} ${y - 92} L${x - 34} ${y - 106} H${x + 34} L${x + 40} ${y - 92}Z`,
    light(color, 0.15),
  );
  s += rect(x - 42, y - 94, 84, 5, shade(color, 0.2));
  s += path(
    `M${x - 18} ${y - 96} L${x - 14} ${y - 104} H${x + 10} L${x + 6} ${y - 96}Z`,
    "#fffdf7",
  );
  return g(s);
};

/** Hallway seen through an open door: a row of lockers. Door frame x..x+w, floor at y. */
const doorway = (x, y, w, h) => {
  let s =
    rect(x - 8, y - h - 8, w + 16, h + 8, "#e1d3bb") +
    rect(x + w, y - h - 8, 8, h + 8, shade("#e1d3bb", 0.12));
  s += rect(x, y - h, w, h, "#e9edf0");
  s += rect(x, y - 24, w, 24, "#cfd3cf");
  const lw = 22;
  for (let i = 0; i * lw < w; i++) {
    const lx = x + i * lw;
    const c = i % 2 ? "#3f8fb0" : "#4a98b8";
    s += rect(lx + 1, y - h + 18, lw - 2, h - 42, c);
    s += stroke(
      `M${lx + 6} ${y - h + 28}h10M${lx + 6} ${y - h + 33}h10M${lx + 6} ${y - h + 38}h10`,
      shade(c, 0.3),
      1.4,
    );
    s += rrect(lx + lw - 7, y - h / 2 + 4, 3, 10, 1.5, "#d7dde2");
  }
  s += rect(x, y - h + 14, w, 4, "#9fb0bc");
  // the open door swung inward against the wall
  s += path(
    `M${x + w + 8} ${y} L${x + w + 8} ${y - h} L${x + w + 30} ${y - h + 10} L${x + w + 30} ${y - 6}Z`,
    P.teal,
  );
  s += rrect(x + w + 22, y - h / 2, 4, 12, 2, P.goldLight);
  return g(s);
};

/** A small round timer held in the hand. */
const handTimer = g(
  `<g transform="scale(.6)">` +
    circle(0, -10, 13, P.coral) +
    circle(0, -10, 9.5, "#fffdf7") +
    rrect(-3, -27, 6, 5, 2, shade(P.coral, 0.25)) +
    line(0, -10, 4, -16, P.ink, 1.8) +
    `</g>`,
);

/** One audience member seen from behind, on a chair. */
const viewer = (x, y, s, st, chair) =>
  tr(x, y, seatedBack(0, -26, 168, st) + chairBack(0, 12, { color: chair }), s);

export default {
  file: "cov-phones-in-lockers-debate.svg",
  w: 640,
  h: 400,
  title:
    "A class debate seen from the audience. A girl speaks at one podium while a boy listens at another, and their teacher stands between them holding a timer. Through the open door, lockers line the hallway.",
  draw: () =>
    room(640, 400, floorY, { wall: "#efe3cc" }) +
    lightShaft(
      [
        [640, 20],
        [600, 20],
        [500, 262],
        [640, 262],
      ],
      0.12,
    ) +
    doorway(34, floorY, 110, 170) +
    wallClock(530, 66, 22, { hr: 9, min: 5 }) +
    // a strip of student work on the back wall
    rect(220, 54, 220, 4, "#b8a888") +
    rrect(232, 62, 44, 56, 3, "#fffdf7") +
    rrect(288, 62, 44, 56, 3, "#f6e3b8") +
    rrect(344, 62, 44, 56, 3, "#d9ecef") +
    rrect(400, 62, 30, 56, 3, "#f8dccf") +
    stroke("M238 74h32M238 82h26M294 74h32M294 82h22M350 74h32M350 82h28M404 74h20", "#9fb3c4", 2) +
    circle(254, 102, 9, P.gold, 'opacity=".8"') +
    rect(298, 94, 22, 16, P.teal, 'opacity=".6"') +
    path("M356 112 l12 -18 l12 18Z", P.coral, 'opacity=".7"') +
    // Mr. Grant between the podiums, a step back
    person(326, 272, 170, {
      pose: "hold",
      age: "adult",
      skin: SKIN[0],
      hair: HAIR[5],
      hairStyle: "short",
      glasses: true,
      top: "#dfe8ee",
      coat: "#4e5d6c",
      bottom: "#3e4a5c",
      item: handTimer,
    }) +
    // Zara speaks
    person(206, 296, 172, {
      pose: "point",
      facing: 1,
      age: "adult",
      skin: SKIN[4],
      hair: HAIR[0],
      hairStyle: "puffs",
      top: P.gold,
      bottom: P.navy,
      mouth: "open",
    }) +
    podium(206, 300, "#b98457") +
    // Malik listens
    person(452, 296, 176, {
      pose: "stand",
      facing: -1,
      age: "adult",
      skin: SKIN[2],
      hair: HAIR[1],
      hairStyle: "short",
      top: P.teal,
      bottom: "#2f4858",
    }) +
    podium(452, 300, "#b98457") +
    // the audience, from behind
    viewer(
      78,
      400,
      1.05,
      { skin: SKIN[2], hair: HAIR[1], hairStyle: "short", top: P.blue },
      P.coral,
    ) +
    viewer(
      252,
      404,
      1.1,
      { skin: SKIN[0], hair: HAIR[3], hairStyle: "long", top: P.coral },
      P.teal,
    ) +
    viewer(
      420,
      402,
      1.08,
      { skin: SKIN[3], hair: "#2f6b7a", hairStyle: "hijab", top: P.green },
      P.gold,
    ) +
    viewer(
      584,
      400,
      1.04,
      { skin: SKIN[5], hair: HAIR[0], hairStyle: "curly", top: P.orange },
      P.blue,
    ),
};
