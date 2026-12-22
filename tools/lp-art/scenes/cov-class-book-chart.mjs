import {
  circle,
  contact,
  ellipse,
  g,
  HAIR,
  kid,
  light,
  P,
  path,
  person,
  rect,
  rrect,
  SKIN,
  shade,
  stroke,
  tag,
  tr,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { beanbag } from "../lib/b.mjs";
import { clipboard } from "../lib/d.mjs";
import {
  door,
  floorSitter,
  lightShaft,
  openBook,
  plantPot,
  poseMix,
  room,
  shelf,
  wallClock,
} from "../lib/e.mjs";

// "Counting our class books": Room 8's reading corner on a Friday. Ms. Rahman stands at a big chart on an easel
// with an empty table drawn on it (four rows, no numbers). The student helper, Jamal, holds the class reading
// list on a clipboard beside her. Classmates read on the rug and a beanbag in front, and a full class library
// fills the wall. No week's number, no total and no picnic is shown.

const W = 640;
const H = 400;
const FLOOR = 262;

/** A chart-paper easel with an empty four-row table; (x, y) = ground centre. */
function chartEasel(x, y) {
  const top = y - 214;
  let b = contact(x, y, 70, 7, 0.2);
  b += stroke(
    `M${x - 50} ${y} L${x - 30} ${top + 30}M${x + 50} ${y} L${x + 30} ${top + 30}`,
    P.woodDark,
    6,
  );
  b += stroke(`M${x} ${y - 4} L${x} ${top + 40}`, shade(P.woodDark, 0.2), 5);
  b += rect(x - 64, top + 156, 128, 8, P.wood);
  // paper
  const px = x - 60;
  const pw = 120;
  b += rect(px + 3, top + 4, pw, 150, "#1c2f4a", 'opacity=".12"');
  b += rect(px, top, pw, 150, "#fffdf6");
  b += rect(px - 4, top - 6, pw + 8, 10, P.woodDark);
  // a stack-of-books doodle as the chart's heading picture
  b +=
    rect(px + 40, top + 14, 40, 7, P.coral) +
    rect(px + 44, top + 21, 34, 7, P.teal) +
    rect(px + 38, top + 28, 42, 7, P.gold);
  // the empty table: two columns, a header row and four rows
  const tx = px + 12;
  const ty = top + 46;
  const tw = pw - 24;
  const rh = 18;
  b += rect(tx, ty, tw, rh, "#e4f1f2");
  let d = `M${tx} ${ty}h${tw}v${rh * 5}h${-tw}Z`;
  for (let i = 1; i < 5; i++) d += `M${tx} ${ty + rh * i}h${tw}`;
  d += `M${tx + tw * 0.48} ${ty}v${rh * 5}`;
  b += stroke(d, P.navy, 1.8);
  // little week marks on the left (dots only, no numbers)
  for (let i = 1; i < 5; i++) b += circle(tx + 12, ty + rh * i + rh / 2, 2.6, P.teal);
  return b;
}

export default {
  file: "cov-class-book-chart.svg",
  w: W,
  h: H,
  title:
    "The reading corner in Room 8. Ms. Rahman stands at a big chart with an empty table on it, and a student helper holds the class reading list on a clipboard. Other students read books on the rug and on a beanbag, and shelves full of books line the wall.",
  draw() {
    let s = room(W, H, FLOOR, { wall: "#f1e4cf", floor: "floor" });
    s += wallWindow(42, 58, 100, 104, { curtain: P.teal });
    s += lightShaft(
      [
        [46, 172],
        [142, 172],
        [320, 340],
        [168, 340],
      ],
      0.15,
    );
    s += wallClock(200, 74, 18, { hr: 2, min: 50 });
    // door with its room sign
    s += door(552, FLOOR, 66, 168, { color: "#6fa08f" });
    s += tag(585, 72, "Room 8", { size: 12, fill: P.ivory });
    // class library along the wall
    s += shelf(226, FLOOR, 140, 168, { seed: 11, color: "#9a6a44", shelves: 4 });
    s += shelf(370, FLOOR, 96, 132, { seed: 5, color: "#9a6a44", shelves: 3, top: false });
    s += rrect(380, FLOOR - 146, 30, 12, 3, P.gold) + rrect(414, FLOOR - 150, 40, 16, 3, P.coral);
    s += plantPot(500, FLOOR, 0.7, { pot: "#c8704f" });
    // the rug for reading
    s +=
      ellipse(352, 352, 240, 44, "#1c2f4a", 'opacity=".1"') +
      ellipse(350, 348, 240, 42, "#7fb3b0") +
      ellipse(350, 348, 200, 32, "none", `stroke="${light("#7fb3b0", 0.35)}" stroke-width="4"`);
    // the chart and Ms. Rahman, left of centre
    s += chartEasel(148, 300);
    s += person(232, 300, 170, {
      age: "adult",
      skin: SKIN[2],
      hair: P.navy,
      hairStyle: "hijab",
      top: P.coral,
      bottom: "#3e4a5c",
      skirt: false,
      pose: "point",
      facing: -1,
      mouth: "smile",
    });
    // Jamal, the helper, with the class list on a clipboard
    const jamal = {
      ...kid(3),
      skin: SKIN[4],
      hair: HAIR[0],
      hairStyle: "short",
      top: P.gold,
      bottom: P.navy,
      pose: "hold",
      facing: -1,
      mouth: "smile",
    };
    s += person(300, 318, 116, jamal);
    s += tr(274, 262, clipboard(1.9));
    // readers on the rug and the beanbag
    s += beanbag(560, 366, 1.1, P.coral);
    s += poseMix(
      552,
      322,
      128,
      {
        ...kid(2),
        skin: SKIN[0],
        hair: HAIR[3],
        hairStyle: "long",
        top: P.teal,
        bottom: "#5a6b8c",
        skirt: false,
        facing: -1,
      },
      "read",
      "sit",
    );
    s += openBook(530, 300, 36, { cover: P.blue, tilt: 6 });
    s += floorSitter(
      384,
      366,
      124,
      { ...kid(1), skin: SKIN[3], top: P.green, bottom: P.navy, facing: 1, mouth: "smile" },
      "read",
    );
    s += openBook(410, 324, 34, { cover: P.gold, tilt: -6 });
    s += floorSitter(
      486,
      382,
      118,
      { ...kid(5), skin: SKIN[5], top: P.orange, bottom: "#3e4a5c", facing: -1 },
      "read",
    );
    s += openBook(460, 342, 32, { cover: P.coral, tilt: 4 });
    // a basket of books on the rug edge
    s += tr(
      318,
      372,
      contact(0, 4, 34, 5, 0.2) +
        rect(-26, -34, 7, 30, P.teal) +
        rect(-18, -38, 8, 34, P.coral) +
        rect(-9, -32, 7, 28, P.gold) +
        rect(0, -36, 8, 32, P.blue) +
        rect(10, -30, 7, 26, P.green) +
        path("M-32 -14 H32 L26 6 H-26Z", "#c8934f") +
        stroke("M-30 -6 H30M-28 0 H28", shade("#c8934f", 0.25), 1.4),
    );
    return g(s);
  },
};
