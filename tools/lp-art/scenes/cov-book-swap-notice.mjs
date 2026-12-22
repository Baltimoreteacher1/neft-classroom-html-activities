import {
  circle,
  contact,
  ellipse,
  g,
  HAIR,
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
  stroke,
  tr,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { pottedPlant } from "../lib/b.mjs";
import { clipboard } from "../lib/d.mjs";
import { lightShaft, room, wallClock } from "../lib/e.mjs";

// Lakeview Elementary's Student Council at work on its proposal: around a classroom table, members draw a big
// wordless poster of a book-swap shelf (books and two arrows going round), one holds up a book from a box of
// well-read books, one holds the survey clipboard. The picture is the planning meeting, not the finished swap,
// so it shows no place for the shelf, no steps and no numbers from the survey.

const W = 640;
const H = 400;
const FLOOR = 300;
const f = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const SPINES = [P.coral, P.teal, P.gold, P.blue, P.green, P.orange, P.navy, P.red, "#6b7f3a"];

/** A closed book lying flat, seen from the front-top, with page edges. */
function flatBook(x, y, w, h, color) {
  return (
    rrect(x, y, w, h, 2, color) +
    rect(x + 3, y + h - 3.5, w - 4, 2.6, "#f6f0e2") +
    rect(x, y, 4, h, shade(color, 0.25)) +
    rect(x + 6, y + 2, w - 12, 1.4, light(color, 0.3), 'opacity=".6"')
  );
}

/** The council's poster, lying on the table: a drawn shelf full of books and two arrows going round. */
function poster(x, y) {
  let b = poly(
    [
      [x + 8, y],
      [x + 222, y],
      [x + 232, y + 62],
      [x - 2, y + 62],
    ],
    "#1c2f4a",
    'opacity=".12"',
  );
  b += poly(
    [
      [x + 6, y - 4],
      [x + 220, y - 4],
      [x + 230, y + 58],
      [x - 4, y + 58],
    ],
    "#fffdf6",
  );
  // drawn shelf (in perspective, squashed on the table)
  const sx = x + 66;
  b += poly(
    [
      [sx, y + 4],
      [sx + 96, y + 4],
      [sx + 100, y + 50],
      [sx - 4, y + 50],
    ],
    "#c98f5a",
  );
  b += poly(
    [
      [sx + 4, y + 8],
      [sx + 92, y + 8],
      [sx + 94, y + 26],
      [sx + 2, y + 26],
    ],
    "#f3e3c7",
  );
  b += poly(
    [
      [sx + 2, y + 30],
      [sx + 94, y + 30],
      [sx + 96, y + 46],
      [sx, y + 46],
    ],
    "#f3e3c7",
  );
  for (let i = 0; i < 10; i++) {
    b += rect(sx + 7 + i * 8.6, y + 12 + (i % 3), 6.4, 14 - (i % 3), SPINES[i % SPINES.length]);
    if (i < 9)
      b += rect(
        sx + 6 + i * 9.6,
        y + 33 + (i % 2),
        7,
        13 - (i % 2),
        SPINES[(i + 4) % SPINES.length],
      );
  }
  // two arrows going round: one book in, one book out
  b += stroke(
    `M${x + 24} ${y + 40} C${x + 18} ${y + 14} ${x + 36} ${y + 6} ${x + 56} ${y + 12}`,
    P.teal,
    4,
  );
  b += poly(
    [
      [x + 58, y + 4],
      [x + 64, y + 14],
      [x + 52, y + 18],
    ],
    P.teal,
  );
  b += stroke(
    `M${x + 206} ${y + 16} C${x + 214} ${y + 42} ${x + 196} ${y + 52} ${x + 176} ${y + 46}`,
    P.coral,
    4,
  );
  b += poly(
    [
      [x + 172, y + 54],
      [x + 166, y + 44],
      [x + 178, y + 40],
    ],
    P.coral,
  );
  // small drawn books beside the arrows
  b += rect(x + 14, y + 44, 14, 10, P.gold) + rect(x + 188, y + 6, 14, 10, P.blue);
  return b;
}

/** A cardboard box of donated, well-read books. */
function bookBox(x, y) {
  let b = contact(x + 50, y, 62, 7, 0.24);
  // books sticking up out of the box
  const R = rng(12);
  for (let i = 0; i < 7; i++) {
    const bx = x + 10 + i * 12;
    const bh = 26 + R() * 14;
    b += `<g transform="rotate(${f((R() - 0.5) * 16)} ${f(bx + 5)} ${f(y - 50)})">${rect(bx, y - 40 - bh, 11, bh, SPINES[(i * 2) % SPINES.length])}${rect(bx + 2, y - 36 - bh, 7, 2, "#fbf6ec", 'opacity=".7"')}</g>`;
  }
  b += rect(x, y - 54, 100, 54, "#c9965f") + rect(x + 64, y - 54, 36, 54, "#b5824f");
  b += poly(
    [
      [x, y - 54],
      [x - 14, y - 70],
      [x + 30, y - 66],
      [x + 40, y - 54],
    ],
    "#d9a873",
  );
  b += poly(
    [
      [x + 100, y - 54],
      [x + 116, y - 68],
      [x + 76, y - 66],
      [x + 64, y - 54],
    ],
    "#b78450",
  );
  b += rect(x, y - 30, 100, 5, "#e6d2a8", 'opacity=".6"');
  return b;
}

/** Bulletin board with pinned blank papers and drawings (no words). */
function corkBoard(x, y, w, h) {
  let b = rect(x - 5, y - 5, w + 10, h + 10, P.woodDark) + rect(x, y, w, h, "#c99a62");
  const notes = [
    [12, 12, 40, 30, "#fffdf6"],
    [62, 8, 34, 42, P.goldLight],
    [106, 16, 44, 32, "#cfe9f2"],
    [18, 52, 36, 34, "#f6c7a8"],
    [70, 58, 46, 30, "#fffdf6"],
    [124, 56, 30, 32, "#d8ecc9"],
  ];
  for (const [nx, ny, nw, nh, c] of notes) {
    b +=
      rect(x + nx + 2, y + ny + 2, nw, nh, "#1c2f4a", 'opacity=".12"') +
      rect(x + nx, y + ny, nw, nh, c);
    b += stroke(
      `M${x + nx + 5} ${y + ny + 9}h${nw - 12}M${x + nx + 5} ${y + ny + 16}h${nw - 16}`,
      "#a8b3bf",
      1.4,
      'opacity=".7"',
    );
    b += circle(x + nx + nw / 2, y + ny + 2, 2.4, P.red);
  }
  // a little drawn sun and a heart-shaped book on two of the papers
  b += circle(x + 79, y + 30, 6, P.orange);
  return b;
}

export default {
  file: "cov-book-swap-notice.svg",
  w: W,
  h: H,
  title:
    "Students on the school's student council meet around a classroom table. They draw a big poster of a shelf full of books with two arrows going around it, one student holds up a book from a box of used books, and another holds a clipboard.",
  draw() {
    let s = "";
    s += room(W, H, FLOOR, { wall: "#e9dcc4", floor: "tile" });
    s += wallWindow(36, 60, 130, 120, { view: "day", curtain: P.teal });
    s += lightShaft(
      [
        [40, 186],
        [170, 186],
        [330, 400],
        [120, 400],
      ],
      0.14,
    );
    s += corkBoard(250, 62, 160, 96);
    s += wallClock(470, 74, 20, { hr: 9, min: 0 });
    s += pottedPlant(590, FLOOR, 1.1);
    // a low cabinet along the back wall with art supplies
    s +=
      contact(510, FLOOR, 70, 5, 0.2) +
      rect(450, 226, 120, 74, P.woodLight) +
      rect(450, 226, 120, 8, light(P.woodLight, 0.25)) +
      rect(456, 240, 52, 54, shade(P.woodLight, 0.12)) +
      rect(512, 240, 52, 54, shade(P.woodLight, 0.12)) +
      circle(504, 266, 2, P.woodDark) +
      circle(516, 266, 2, P.woodDark);
    s +=
      rect(470, 206, 12, 20, P.coral) +
      rect(486, 210, 12, 16, P.teal) +
      rect(502, 202, 10, 24, P.gold) +
      circle(540, 216, 10, "#7a9fb5") +
      rect(530, 214, 20, 12, "#7a9fb5");

    // students standing behind the table (drawn first, the table hides their legs)
    // boy holding up a book from the box
    const bookUp = `<g transform="rotate(-10)">${rect(-12, -30, 24, 32, P.blue)}${rect(-12, -30, 4, 32, shade(P.blue, 0.3))}${rect(-4, -22, 12, 8, P.goldLight)}</g>`;
    s += person(262, 324, 166, {
      skin: SKIN[3],
      hair: HAIR[0],
      hairStyle: "curly",
      top: P.green,
      bottom: P.navy,
      pose: "reach",
      facing: 1,
      item: bookUp,
      mouth: "open",
    });
    // girl in hijab with the survey clipboard
    s += person(410, 324, 162, {
      skin: SKIN[1],
      hair: P.teal,
      hairStyle: "hijab",
      top: P.gold,
      bottom: "#3e4a5c",
      pose: "hold",
      facing: -1,
      item: tr(4, -6, clipboard(1.3)),
    });

    // the table (seen a little from above)
    const tY = 292;
    s += contact(320, 382, 170, 10, 0.2);
    s +=
      rect(178, tY + 20, 10, 66, shade(P.wood, 0.3)) +
      rect(452, tY + 20, 10, 66, shade(P.wood, 0.3)) +
      rect(204, tY + 14, 8, 60, shade(P.wood, 0.4)) +
      rect(428, tY + 14, 8, 60, shade(P.wood, 0.4));
    s += poly(
      [
        [196, tY - 46],
        [444, tY - 46],
        [474, tY + 12],
        [166, tY + 12],
      ],
      P.woodLight,
    );
    s +=
      rect(166, tY + 12, 308, 12, P.wood) + rect(166, tY + 22, 308, 3, P.woodDark, 'opacity=".5"');
    s += poly(
      [
        [196, tY - 46],
        [444, tY - 46],
        [446, tY - 42],
        [198, tY - 42],
      ],
      light(P.woodLight, 0.35),
    );
    s += poster(206, tY - 46);
    // markers and a small stack of books on the table
    s +=
      line(256, tY + 4, 282, tY - 4, P.red, 5) +
      line(286, tY + 6, 310, tY, P.blue, 5) +
      line(360, tY + 6, 384, tY + 2, P.green, 5);
    s +=
      flatBook(400, tY - 14, 46, 9, P.coral) +
      flatBook(404, tY - 22, 40, 8, P.teal) +
      flatBook(398, tY - 30, 44, 8, P.gold);

    // girl in front at left, leaning in to draw on the poster
    s += person(136, 392, 176, {
      skin: SKIN[0],
      hair: HAIR[3],
      hairStyle: "long",
      top: P.coral,
      bottom: "#3f4a52",
      pose: "point",
      facing: 1,
      item: `<g transform="rotate(30)">${rrect(-2, -4, 4, 18, 2, P.teal)}</g>`,
    });
    // box of donated books on the floor at right
    s += bookBox(490, 392);
    return s;
  },
};
