import {
  circle,
  contact,
  ellipse,
  g,
  HAIR,
  light,
  line,
  mix,
  P,
  path,
  person,
  poly,
  rain,
  rect,
  rgrad,
  rrect,
  SKIN,
  shade,
  stroke,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";

// Cover for "The night the power went out". A kitchen on a stormy night, a moment after the lights went out.
// Rain streams down the window and lightning flashes outside. A middle-school girl has just found the flashlight
// in the drawer by the sink; its beam crosses the dark room to the kitchen table, where her math homework lies
// open. Her little brother holds on to her sleeve, and their mother comes through the doorway with a lit candle.

const FLOOR = 318;
const NIGHT = "#0c1d36";

/** Darken a colour the way a dark room does: toward night blue. */
const dim = (c, t = 0.5) => mix(c, "#14284a", t);

/** Lit candle in a holder, held at a hand (person units). */
const candle =
  rrect(-4, -24, 8, 22, 2, "#fbf3dc") +
  ellipse(0, -2, 9, 3, P.gold) +
  rect(-1.5, -4, 3, 6, P.gold) +
  path("M0 -36 Q5 -30 0 -25 Q-5 -30 0 -36Z", "#ffd36b") +
  path("M0 -33 Q2 -30 0 -27 Q-2 -30 0 -33Z", "#fff8dc");

/** Flashlight held at a hand, pointing forward (person units). */
const flashlight =
  rrect(-4, -4, 20, 8, 3, "#2f3a46") +
  rrect(14, -6, 7, 12, 2, "#4e5d6c") +
  ellipse(21, 0, 2, 5, "#fff6cf");

export default {
  file: "cov-night-the-power-went-out.svg",
  w: 640,
  h: 400,
  title:
    "A dark kitchen on a stormy night just after the power went out. Rain runs down the window and lightning flashes outside. A girl shines a flashlight across the room toward the table where her homework lies. Her little brother holds her sleeve, and their mother walks in carrying a candle.",
  draw() {
    // the room, drawn in its daytime colours and then dimmed
    let room = rect(
      0,
      0,
      640,
      FLOOR,
      vgrad([
        [0, "#e9dcc4"],
        [1, P.wall],
      ]),
    );
    room += rect(0, FLOOR - 8, 640, 8, shade(P.wall, 0.15));
    room += rect(
      0,
      FLOOR,
      640,
      400 - FLOOR,
      vgrad([
        [0, "#d8c4a4"],
        [1, "#b99a74"],
      ]),
    );
    // window with the storm outside
    room += rect(64, 52, 150, 124, P.ivory);
    room += rect(
      72,
      60,
      134,
      108,
      vgrad([
        [0, "#1a2c47"],
        [1, "#2c4566"],
      ]),
    );
    room += rain(72, 60, 134, 108, { n: 46, seed: 9, color: "#a9c2d8", o: 0.8 });
    room += path("M160 62 L146 98 L158 98 L138 146 L170 92 L157 92 L172 62Z", "#fff6cf");
    room +=
      line(139, 60, 139, 168, P.ivory, 5) +
      line(72, 114, 206, 114, P.ivory, 5) +
      rect(56, 176, 166, 8, shade(P.ivory, 0.1));
    // counter, sink and drawers along the back wall (right)
    room += rect(372, 120, 260, 56, "#cfe0d8") + rect(372, 120, 260, 6, light("#cfe0d8", 0.2));
    room +=
      rect(380, 132, 70, 36, "#e9f1ef") +
      rect(460, 132, 70, 36, "#e9f1ef") +
      rect(540, 132, 84, 36, "#e9f1ef");
    room += rect(364, 228, 276, 12, "#d4cbbd") + rect(368, 240, 272, 78, P.woodLight);
    for (let i = 0; i < 4; i++)
      room +=
        rect(376 + i * 66, 250, 58, 26, light(P.woodLight, 0.12)) +
        rect(396 + i * 66, 260, 18, 4, P.woodDark);
    room += rect(376, 284, 58 * 4 + 18 * 3, 28, shade(P.woodLight, 0.06));
    room +=
      rect(420, 222, 64, 8, "#b9c2ca") + stroke("M452 222 V206 Q452 198 462 198", "#9aa3ad", 4);
    // refrigerator (silent now) at the far right
    room +=
      rect(584, 108, 60, 210, "#e3e7ea") +
      rect(584, 176, 60, 3, "#b9c2ca") +
      rect(592, 124, 4, 40, "#b9c2ca") +
      rect(592, 190, 4, 56, "#b9c2ca");
    // doorway on the left wall, where Mom comes in
    room += rect(250, 96, 90, 222, "#5a4636") + rect(256, 102, 78, 216, "#2a2420");
    // ceiling lamp, switched off
    room += line(320, 0, 320, 34, "#6b7480", 2) + path("M298 50 Q320 26 342 50Z", "#c9d1d9");
    // kitchen table with homework, in front
    room += contact(170, 386, 150, 10, 0.3);
    room += rect(52, 300, 10, 86, P.woodDark) + rect(276, 300, 10, 86, P.woodDark);
    room += rrect(26, 286, 286, 16, 4, P.wood) + rect(26, 298, 286, 4, P.woodDark);
    room +=
      poly(
        [
          [94, 286],
          [150, 278],
          [172, 286],
          [116, 294],
        ],
        "#ffffff",
      ) + stroke("M108 285 L150 279M114 289 L156 283", "#9aa7b4", 1.2);
    room +=
      poly(
        [
          [172, 286],
          [210, 280],
          [234, 286],
          [196, 292],
        ],
        "#3b7dc4",
      ) + line(200, 290, 226, 282, P.yellow, 3);
    room += rrect(250, 270, 18, 16, 3, P.coral) + rect(268, 274, 5, 6, P.coral);

    let s = room;
    // night falls over the whole room
    s += rect(0, 0, 640, 400, NIGHT, 'opacity=".8"');
    // lightning lights the window and throws a pale patch on the floor
    s += rect(72, 60, 134, 108, "#cfe0f2", 'opacity=".12"');

    // Mom in the doorway with a candle, and its warm glow
    s += circle(
      300,
      196,
      90,
      rgrad([
        [0, "#ffd88a", 0.5],
        [1, "#ffd88a", 0],
      ]),
    );
    s += person(296, 318, 156, {
      age: "adult",
      skin: dim(SKIN[3], 0.15),
      hair: HAIR[0],
      hairStyle: "long",
      top: dim(P.gold, 0.3),
      bottom: dim("#3e4a5c", 0.3),
      pose: "hold",
      facing: 1,
      item: candle,
      mouth: "smile",
    });

    // the flashlight beam crossing the room toward the table
    s += path(
      "M398 244 L120 262 Q150 312 250 324 Z",
      vgrad(
        [
          [0, "#fff3c4", 0.55],
          [1, "#fff3c4", 0.12],
        ],
        { x1: 1, y1: 0, x2: 0, y2: 0 },
      ),
    );
    s += ellipse(176, 290, 74, 16, "#fff3c4", 'opacity=".3"');
    s += poly(
      [
        [94, 286],
        [150, 278],
        [172, 286],
        [116, 294],
      ],
      "#fff8e2",
      'opacity=".5"',
    );
    s += poly(
      [
        [172, 286],
        [210, 280],
        [234, 286],
        [196, 292],
      ],
      "#5a8fd0",
      'opacity=".5"',
    );

    // the girl by the open drawer, flashlight in hand
    s += rect(376, 250, 58, 14, "#2a2420", 'opacity=".6"');
    s += person(486, 352, 140, {
      age: "adult",
      skin: dim(SKIN[1], 0.2),
      hair: HAIR[1],
      hairStyle: "puffs",
      top: dim(P.teal, 0.25),
      bottom: dim(P.navy, 0.2),
      pose: "point",
      facing: -1,
      item: flashlight,
      mouth: "o",
    });
    // her little brother holding her sleeve
    s += person(530, 356, 92, {
      age: "child",
      skin: dim(SKIN[1], 0.2),
      hair: HAIR[1],
      hairStyle: "short",
      top: dim(P.red, 0.25),
      bottom: dim("#3e4a5c", 0.2),
      pose: "reach",
      facing: -1,
      mouth: "o",
    });
    return g(s);
  },
};
