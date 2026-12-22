import {
  bookshelf,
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
  rrect,
  SKIN,
  shade,
  stroke,
  tr,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { rug } from "../lib/a.mjs";
import { beanbag, pottedPlant } from "../lib/b.mjs";
import { lightShaft, openBook, room, wallClock } from "../lib/e.mjs";
import { handAt } from "../lib/f.mjs";

// The reading corner. Ms. Kim stands at a big chart on an easel and points at it with a marker; Leo and Fatima
// stand on the rug with their books and look at it. The chart has a column for the Red, Blue and Green groups but
// no bars or numbers are drawn, so the picture never says how many books any group read.
const FLOOR = 238;

const KIM = {
  age: "adult",
  skin: SKIN[0],
  hair: HAIR[0],
  hairStyle: "long",
  glasses: true,
  top: P.coral,
  bottom: P.navy,
  shoes: "#3a2b22",
};
const LEO = { skin: SKIN[1], hair: HAIR[2], hairStyle: "short", top: P.blue, bottom: "#3e4a5c" };
const FATIMA = {
  skin: SKIN[3],
  hair: P.teal,
  hairStyle: "hijab",
  top: P.gold,
  bottom: P.navy,
  skirt: true,
};

/** A tall wooden easel holding a big pad of chart paper; legs stand at y, paper top-left at (x, y - h). */
function chartEasel(x, y, w = 196, h = 268) {
  const wood = P.wood;
  const paperTop = y - h + 16;
  const paperH = 172;
  let b = contact(x + w / 2, y, w * 0.6, 7, 0.22);
  // back leg and two front legs
  b += stroke(`M${x + w / 2} ${paperTop + 20} L${x + w / 2 + 6} ${y - 4}`, shade(wood, 0.35), 8);
  b += stroke(`M${x + 24} ${y} L${x + 60} ${paperTop + 20}`, wood, 10);
  b += stroke(`M${x + w - 24} ${y} L${x + w - 60} ${paperTop + 20}`, shade(wood, 0.15), 10);
  // paper pad: a few sheets flipped behind, the clipped top bar
  b += rect(x + 8, paperTop + 6, w - 16, paperH, "#e9e2d2");
  b += rect(x + 4, paperTop + 2, w - 8, paperH, "#f3eee2");
  b += rect(x, paperTop, w, paperH, "#fffdf7");
  b += rect(x + w - 30, paperTop, 30, paperH, "#efe9dc", 'opacity=".6"');
  b +=
    rrect(x - 8, paperTop - 10, w + 16, 14, 3, shade(wood, 0.1)) +
    rect(x - 8, paperTop - 10, w + 16, 4, light(wood, 0.2));
  // tray holding markers
  b +=
    rrect(x - 10, paperTop + paperH + 2, w + 20, 10, 3, wood) +
    rect(x - 10, paperTop + paperH + 9, w + 20, 3, shade(wood, 0.3));
  b +=
    rrect(x + 24, paperTop + paperH - 4, 26, 6, 3, P.red) +
    rrect(x + 58, paperTop + paperH - 4, 26, 6, 3, P.blue) +
    rrect(x + 92, paperTop + paperH - 4, 26, 6, 3, P.green);

  // the chart: a book drawn at the top in place of a title, three group columns, an empty grid
  const cx = x + w / 2;
  b += tr(
    cx,
    paperTop + 22,
    path("M-22 -10 Q-11 -14 0 -9 Q11 -14 22 -10 L22 9 Q11 5 0 10 Q-11 5 -22 9Z", P.teal) +
      line(0, -9, 0, 10, shade(P.teal, 0.35), 1.6) +
      stroke("M-16 -4h10M-16 1h10M6 -4h10M6 1h10", "#ffffff", 1.4, 'opacity=".8"'),
  );
  const gx = x + 26;
  const gw = w - 52;
  const gy = paperTop + 44;
  const gh = 100;
  let grid = "";
  for (let i = 0; i <= 5; i++) grid += `M${gx} ${gy + (gh / 5) * i}H${gx + gw}`;
  b += stroke(grid, "#c9d4dc", 1.2);
  b +=
    line(gx, gy - 4, gx, gy + gh, P.navy, 2.4) + line(gx, gy + gh, gx + gw, gy + gh, P.navy, 2.4);
  const colW = gw / 3;
  [P.red, P.blue, P.green].forEach((c, i) => {
    const mx = gx + colW * i + colW / 2;
    // a dashed outline where this group's bar will go, still empty
    b += rect(
      mx - 15,
      gy + 6,
      30,
      gh - 6,
      "none",
      `stroke="${c}" stroke-width="1.6" stroke-dasharray="4 4" opacity=".55"`,
    );
    b +=
      circle(mx, gy + gh + 13, 7, c) + circle(mx - 2, gy + gh + 11, 2.4, "#ffffff", 'opacity=".5"');
  });
  return g(b);
}

/** A low basket of books on the floor; s scales it. */
function bookBasket(x, y, color, s = 1) {
  let b = contact(0, 0, 34, 5, 0.22);
  const spines = [P.gold, P.teal, "#e9e2d0", P.coral, P.navy];
  spines.forEach((c, i) => {
    b += rect(
      -26 + i * 10.5,
      -40 + (i % 2) * 5,
      9,
      26,
      c,
      `transform="rotate(${(i - 2) * 5} ${-22 + i * 10.5} -14)"`,
    );
  });
  b += path("M-32 -24 L32 -24 L28 0 L-28 0Z", color);
  b += path("M8 -24 L32 -24 L28 0 L6 0Z", shade(color, 0.2), 'opacity=".7"');
  b += rect(-32, -26, 64, 5, light(color, 0.2));
  b += stroke("M-28 -14H28M-27 -7H27", shade(color, 0.25), 1.4, 'opacity=".6"');
  return tr(x, y, b, s);
}

export default {
  file: "cov-class-reading-chart.svg",
  w: 640,
  h: 400,
  title:
    "A reading corner in a classroom. Ms. Kim points at a big chart on an easel with a column for the Red, Blue and Green groups. Leo and Fatima hold their books and look at the chart.",
  draw() {
    const kimHand = handAt(110, 360, 196, { pose: "point", age: "adult", facing: 1 });
    const leoHand = handAt(452, 372, 136, { pose: "hold", age: "child", facing: -1 });
    const fatHand = handAt(552, 380, 132, { pose: "hold", age: "child", facing: -1 });
    return (
      room(640, 400, FLOOR) +
      wallWindow(30, 34, 118, 104, { view: "day", curtain: P.teal }) +
      lightShaft(
        [
          [28, 146],
          [152, 146],
          [300, 400],
          [40, 400],
        ],
        0.24,
      ) +
      wallClock(372, 50, 16) +
      // a string of paper book shapes hung across the wall
      stroke("M330 92 Q412 118 494 92", "#9a8a72", 1.4) +
      [
        [350, 100, P.coral],
        [376, 106, P.gold],
        [402, 109, P.teal],
        [428, 108, P.blue],
        [454, 104, P.green],
        [478, 98, P.orange],
      ]
        .map(([bx, by, c]) => rect(bx - 8, by, 16, 20, c) + rect(bx - 1, by, 2, 20, shade(c, 0.3)))
        .join("") +
      bookshelf(520, FLOOR + 4, 110, 170, { seed: 7 }) +
      pottedPlant(588, FLOOR - 166, 0.7, { pot: P.coral }) +
      rug(392, 356, 210, 34) +
      beanbag(596, 372, 0.95, P.gold) +
      chartEasel(170, 352) +
      bookBasket(268, 394, P.red, 0.85) +
      // Ms. Kim points at the chart with a marker
      person(110, 360, 196, { ...KIM, pose: "point", facing: 1, mouth: "open" }) +
      tr(
        kimHand[0] + 6,
        kimHand[1] - 1,
        rrect(-2, -3, 18, 6, 3, P.green) + rect(14, -2, 4, 4, shade(P.green, 0.4)),
      ) +
      // Leo and Fatima listen, books in hand
      person(452, 372, 136, { ...LEO, pose: "hold", facing: -1 }) +
      openBook(leoHand[0] - 4, leoHand[1] - 14, 34, { cover: P.red }) +
      person(552, 380, 132, { ...FATIMA, pose: "hold", facing: -1, mouth: "open" }) +
      tr(
        fatHand[0] - 6,
        fatHand[1] - 4,
        rect(-13, -16, 24, 30, P.blue, 'rx="2"') +
          rect(-13, -16, 5, 30, shade(P.blue, 0.3)) +
          rect(-6, -10, 12, 4, "#ffffff", 'opacity=".7"'),
      )
    );
  },
};
