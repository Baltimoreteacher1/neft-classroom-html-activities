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
  rect,
  rgrad,
  rrect,
  SKIN,
  shade,
  stroke,
  tr,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { room } from "../lib/e.mjs";

// Evening at home. A boy sits at his desk under a warm lamp with his notebook open and a pencil in his hand,
// thinking back. Pinned on the board above the desk are snapshots of days he could write about: a birthday cake,
// a day at the beach, the door of a new school. A shell and a ticket lie on the desk. The page is still blank.

/** A pinned snapshot: white border, tilted, with a push pin. */
const snap = (x, y, w, h, deg, art, pin = P.coral) =>
  `<g transform="translate(${x} ${y}) rotate(${deg})">${rect(-w / 2 + 2, -h / 2 + 3, w, h, "#1c2f4a", 'opacity=".18"')}${rect(-w / 2, -h / 2, w, h, "#fffdf8")}${art}${circle(0, -h / 2 + 4, 4, pin)}${circle(-1, -h / 2 + 3, 1.4, "#ffffff", 'opacity=".7"')}</g>`;

/** Birthday photo: a cake with candles on a table. */
const cakeArt = () =>
  rect(-30, -26, 60, 44, "#f6d9c4") +
  rect(-30, 6, 60, 12, P.woodLight) +
  rrect(-18, -8, 36, 16, 3, P.coral) +
  rect(-18, -8, 36, 5, "#fbf6ec") +
  [-10, 0, 10]
    .map((dx) => rect(dx - 1.2, -16, 2.4, 8, P.teal) + ellipse(dx, -18.5, 2, 3, P.gold))
    .join("") +
  circle(-22, -16, 5, P.gold) +
  line(-22, -11, -20, 0, "#8c98a3", 1);

/** Beach photo: sky, sea and a sandcastle. */
const beachArt = () =>
  rect(-30, -26, 60, 22, "#a9d6ea") +
  circle(18, -18, 5, P.goldLight) +
  rect(-30, -4, 60, 8, P.water) +
  stroke("M-26 0 q4 -3 8 0 t8 0 t8 0", "#ffffff", 1.2) +
  rect(-30, 4, 60, 14, "#ecd29c") +
  rect(-12, -2, 20, 12, "#d9b273") +
  rect(-14, -8, 7, 8, "#d9b273") +
  rect(3, -8, 7, 8, "#d9b273") +
  line(-3, -2, -3, -12, P.ink, 0.8) +
  path("M-3 -12 l7 2 l-7 2Z", P.coral);

/** New-school photo: a school door with steps and a backpack waiting. */
const schoolArt = () =>
  rect(-30, -26, 60, 44, "#e3b48f") +
  rect(-30, -26, 60, 6, shade("#e3b48f", 0.25)) +
  rect(-9, -14, 18, 26, P.navy) +
  rect(-12, 12, 24, 6, "#cfccc4") +
  rect(-26, -14, 11, 10, "#cfe9f2") +
  rect(15, -14, 11, 10, "#cfe9f2") +
  rrect(14, 2, 10, 12, 3, P.teal);

/** The desk lamp with its warm light. */
const lamp = (x, y) =>
  g(
    ellipse(x, y, 16, 4, "#3b4652") +
      stroke(`M${x} ${y} L${x - 8} ${y - 46} L${x + 22} ${y - 76}`, "#3b4652", 4) +
      `<g transform="translate(${x + 22} ${y - 76}) rotate(28)">${path("M-14 0 L14 0 L8 -16 L-8 -16Z", P.gold)}${ellipse(0, 0, 14, 3.4, "#fff3c4")}</g>`,
  );

/** Open notebook seen from above-front, blank lines. */
const notebook = (x, y) => {
  let b = path(`M${x - 50} ${y} L${x - 44} ${y - 22} L${x} ${y - 20} L${x} ${y + 2}Z`, "#fdfbf6");
  b += path(`M${x} ${y + 2} L${x} ${y - 20} L${x + 44} ${y - 22} L${x + 50} ${y}Z`, "#f7f2e6");
  b += stroke(
    `M${x - 44} ${y - 15}h40M${x - 46} ${y - 9}h42M${x - 47} ${y - 3}h43M${x + 4} ${y - 15}h40M${x + 4} ${y - 9}h42M${x + 4} ${y - 3}h43`,
    "#b8c9d6",
    0.9,
  );
  b += line(x, y - 20, x, y + 2, "#d8ccb4", 1.4);
  return g(b);
};

const BOY = {
  skin: SKIN[1],
  hair: HAIR[1],
  hairStyle: "short",
  top: P.coral,
  bottom: P.navy,
  pose: "think",
  facing: 1,
  mouth: "smile",
};

export default {
  file: "cov-a-day-to-remember.svg",
  w: 640,
  h: 400,
  title:
    "In the evening a boy sits at his desk with a notebook open and a pencil, thinking. Above the desk, photos are pinned to a board: a birthday cake, a day at the beach and the door of a new school. A shell and a ticket lie on the desk.",
  draw: () =>
    room(640, 400, 318, { wall: "#e9dcc4", floor: "floor" }) +
    wallWindow(470, 60, 120, 130, { view: "dusk", curtain: P.teal }) +
    // warm lamp glow over the wall
    ellipse(
      330,
      200,
      230,
      150,
      rgrad([
        [0, "#fff1c8", 0.55],
        [1, "#fff1c8", 0],
      ]),
    ) +
    // cork board with snapshots
    rect(156, 30, 244, 150, P.woodDark) +
    rect(162, 36, 232, 138, "#c99d6b") +
    snap(212, 96, 72, 58, -6, cakeArt()) +
    snap(292, 82, 72, 58, 4, beachArt(), P.teal) +
    snap(358, 126, 64, 52, 8, schoolArt(), P.gold) +
    snap(
      236,
      148,
      40,
      30,
      3,
      rect(-16, -12, 32, 24, "#f2c335") + stroke("M-10 -4h20M-10 2h14", "#8f6140", 1.4),
    ) +
    // the chair and the boy, behind the desk
    rrect(202, 214, 13, 110, 4, P.teal) +
    person(250, 384, 180, BOY) +
    // the desk, with a front panel that hides his legs
    contact(330, 388, 230, 8, 0.22) +
    rrect(112, 296, 436, 16, 3, light(P.wood, 0.12)) +
    rect(112, 310, 436, 4, shade(P.wood, 0.35)) +
    rect(124, 314, 412, 72, P.wood) +
    rect(124, 314, 412, 6, shade(P.wood, 0.25), 'opacity=".6"') +
    rect(420, 314, 116, 72, shade(P.wood, 0.1), 'opacity=".6"') +
    rrect(450, 340, 40, 6, 3, P.goldLight) +
    rrect(214, 340, 40, 6, 3, P.goldLight) +
    // things on the desk
    lamp(480, 298) +
    notebook(338, 300) +
    // his writing arm resting on the desk
    stroke("M264 300 L314 292", P.coral, 11) +
    stroke(
      "M264 300 L314 292",
      shade(P.coral, 0.15),
      3,
      'opacity=".5" transform="translate(0 4)"',
    ) +
    // pencil in the boy's hand resting on the page
    `<g transform="translate(318 290) rotate(-38)">${rrect(-2.4, -24, 4.8, 26, 1, P.gold)}${rect(-2.4, -27, 4.8, 4, P.coral)}${path("M-2.4 2 L2.4 2 L0 7Z", "#f0d6b0")}</g>` +
    circle(316, 290, 6.5, SKIN[1]) +
    // a cup of pencils and a stack of books
    rrect(500, 272, 26, 26, 4, P.teal) +
    line(506, 272, 502, 254, P.gold, 4) +
    line(514, 272, 516, 250, P.coral, 4) +
    line(520, 272, 526, 258, P.green, 4) +
    rrect(120, 284, 64, 12, 2, P.navy) +
    rrect(126, 274, 56, 11, 2, P.gold) +
    rrect(122, 265, 60, 10, 2, P.coral) +
    // a shell and a ticket
    tr(
      416,
      296,
      path("M-12 4 C-14 -8 -4 -14 0 -14 C4 -14 14 -8 12 4Z", "#f4d6c0") +
        stroke("M0 -12 V4M-6 -9 L-4 4M6 -9 L4 4", "#d9a98a", 1.2) +
        rect(-4, 3, 8, 3, "#e8bfa4"),
    ) +
    `<g transform="translate(214 294) rotate(-8)">${rect(-20, -8, 40, 14, P.teal)}${line(8, -8, 8, 6, "#ffffff", 1, 'stroke-dasharray="2 2"')}${rect(-16, -4, 18, 2, "#ffffff", 'opacity=".7"')}</g>`,
};
