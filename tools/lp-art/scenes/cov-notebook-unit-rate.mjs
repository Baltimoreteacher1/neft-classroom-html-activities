import {
  board,
  circle,
  clock,
  contact,
  g,
  HAIR,
  light,
  P,
  path,
  person,
  rect,
  rrect,
  SKIN,
  shade,
  stroke,
  text,
  tr,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { headAt, lightPatch, mirrorX, room } from "../lib/f.mjs";

// Cover for "Finding the better deal": a math class plans what to buy for a supply drive. Mr. Alvarez stands at
// the board, which shows only two boxes marked A and B (no prices). Hana raises her hand; Mateo works on a
// calculator. A donation box for the community center waits on the floor. No item, price, budget or answer shows.

const floorY = 292;
const st = { pose: "sit", age: "adult", facing: 1 };
const fx = (n) => n.toFixed(1);

/** Classroom chair seen from the side, seat top at y. */
const chair = (x, y, k = 1.32) =>
  tr(
    x,
    y,
    contact(0, 46, 26, 4, 0.2) +
      rect(-18, 4, 5, 42, "#4b5866") +
      rect(14, 4, 5, 42, "#4b5866") +
      rrect(-22, -2, 44, 8, 3, P.teal) +
      rrect(14, -50, 8, 50, 3, P.teal) +
      rect(14, -50, 3, 50, "#5cb3a8"),
    k,
  );

/** Student desk: top at y, legs to the floor. */
const sdesk = (x, y, w, floor) =>
  contact(x + w / 2, floor, w * 0.55, 5, 0.2) +
  rect(x + 8, y + 8, 6, floor - y - 8, "#5d6772") +
  rect(x + w - 14, y + 8, 6, floor - y - 8, "#5d6772") +
  rect(x + 6, y + 8, w - 12, 26, "#c9cfd4") +
  rrect(x, y, w, 10, 3, P.woodLight) +
  rect(x, y, w, 3, "#e8c9a0") +
  rect(x, y + 8, w, 2, "#a8825c");

/** A raised arm from the far shoulder of a seated, left-facing (mirrored) student. */
const raisedArm = (sX, seatY, sH, sleeve, skin) => {
  const s = sH / 100;
  const H = headAt(sX, seatY, sH, st);
  const shX = sX - 10.2 * s;
  const shY = H.y + H.r * 2.2;
  const elX = shX - 4 * s;
  const elY = shY - 20 * s;
  const hX = shX - 2 * s;
  const hY = shY - 40 * s;
  return (
    stroke(`M${fx(shX)} ${fx(shY)}L${fx(elX)} ${fx(elY)}L${fx(hX)} ${fx(hY)}`, sleeve, 8 * s) +
    stroke(
      `M${fx(elX + 1)} ${fx(elY)}L${fx(hX + 0.6)} ${fx(hY + 4)}`,
      light(sleeve, 0.3),
      2.4,
      'opacity=".7"',
    ) +
    rrect(hX - 5.2 * s, hY - 9 * s, 10.4 * s, 12 * s, 4.5 * s, skin) +
    rrect(
      hX + 3.6 * s,
      hY - 4 * s,
      3.4 * s,
      7 * s,
      1.7 * s,
      skin,
      `transform="rotate(30 ${fx(hX + 5 * s)} ${fx(hY)})"`,
    )
  );
};

/** Calculator lying on a desk top at y. */
const calculator = (x, y) =>
  g(
    path(`M${x - 16} ${y} L${x - 12} ${y - 7} H${x + 16} L${x + 18} ${y}Z`, "#3c4a58") +
      rect(x - 9, y - 6, 16, 2.4, "#cfe6d8") +
      stroke(
        `M${x - 10} ${y - 2.4}h4M${x - 3} ${y - 2.4}h4M${x + 4} ${y - 2.4}h4M${x + 11} ${y - 2.4}h3`,
        "#9aa7b4",
        1.4,
      ),
  );

/** Paper and pencil on a desk top at y. */
const paperPencil = (x, y) =>
  g(
    path(`M${x - 24} ${y} L${x - 16} ${y - 6} H${x + 22} L${x + 18} ${y}Z`, "#fffdf7") +
      stroke(`M${x - 16} ${y - 3}h28`, "#9fb3c4", 1) +
      stroke(`M${x + 6} ${y - 1} l20 -6`, P.gold, 3) +
      stroke(`M${x + 26} ${y - 7} l3 -1`, "#e9c8a0", 3),
  );

/** Open cardboard donation box, front bottom-left corner at (x, y), filled with assorted supplies. */
const donationBox = (x, y) => {
  const w = 96;
  const h = 58;
  let s = contact(x + w / 2 + 8, y, w * 0.62, 6, 0.22);
  // supplies peeking out: pencils, a ruler, crayons, a glue bottle, scissors
  s += stroke(
    `M${x + 16} ${y - h + 4} l-9 -46M${x + 26} ${y - h + 4} l2 -52M${x + 36} ${y - h + 4} l12 -44`,
    P.gold,
    6,
  );
  s += stroke(
    `M${x + 7} ${y - h - 42} l-1.4 -7M${x + 28} ${y - h - 48} l0 -7M${x + 48} ${y - h - 40} l2 -7`,
    "#e9c8a0",
    6,
  );
  s += rect(x + 52, y - h - 50, 11, 56, P.goldLight, `transform="rotate(10 ${x + 54} ${y - h})"`);
  s +=
    rrect(x + 64, y - h - 30, 18, 34, 4, "#f4f4ef") +
    rrect(x + 68, y - h - 40, 10, 11, 3, P.coral) +
    rect(x + 66, y - h - 20, 14, 8, P.teal);
  s +=
    stroke(`M${x + 86} ${y - h + 2} l5 -26M${x + 94} ${y - h + 2} l8 -24`, P.blue, 6) +
    stroke(`M${x + 91} ${y - h - 24} l1 -6M${x + 102} ${y - h - 22} l2 -6`, P.red, 6);
  // box
  s += path(
    `M${x + w} ${y} L${x + w + 18} ${y - 12} V${y - h - 12} L${x + w} ${y - h}Z`,
    "#b88a5a",
  );
  s += path(
    `M${x} ${y - h} L${x + 18} ${y - h - 12} H${x + w + 18} L${x + w} ${y - h}Z`,
    "#8f6440",
  );
  s += rect(x, y - h, w, h, "#c99c69") + rect(x, y - h, w, 6, light("#c99c69", 0.2));
  s += path(
    `M${x} ${y - h} L${x - 14} ${y - h - 16} L${x + 4} ${y - h - 16} L${x + 18} ${y - h}Z`,
    "#d8ae7c",
  );
  // a heart sticker on the front: the box is for giving
  s += path(
    `M${x + w / 2} ${y - 16} C${x + w / 2 - 18} ${y - 28} ${x + w / 2 - 10} ${y - 44} ${x + w / 2} ${y - 34} C${x + w / 2 + 10} ${y - 44} ${x + w / 2 + 18} ${y - 28} ${x + w / 2} ${y - 16}Z`,
    P.coral,
  );
  return g(s);
};

const mateo = { sX: 566, seatY: 300, sH: 160 };
const hana = { sX: 486, seatY: 330, sH: 176 };

export default {
  file: "cov-notebook-unit-rate.svg",
  w: 640,
  h: 400,
  title:
    "A math teacher stands at the board, which shows two boxes marked A and B. One student raises her hand and another works on a calculator. A donation box for a school supply drive sits on the floor.",
  draw: () =>
    room(640, 400, floorY) +
    board(30, 58, 250, 150, {
      marks:
        rect(58, 96, 64, 50, "none", `stroke="${P.blue}" stroke-width="4"`) +
        text(90, 132, "A", { size: 28, fill: P.blue }) +
        rect(170, 88, 84, 66, "none", `stroke="${P.coral}" stroke-width="4"`) +
        text(212, 132, "B", { size: 28, fill: P.coral }) +
        stroke("M58 176 h70 M170 176 h84", "#9aa7b4", 4) +
        "",
    }) +
    wallWindow(468, 54, 126, 104, { view: "day" }) +
    lightPatch(
      [
        [468, 168],
        [594, 168],
        [640, 292],
        [520, 292],
      ],
      0.1,
    ) +
    clock(372, 80, 18) +
    // Mr. Alvarez at the board
    person(308, 354, 184, {
      pose: "point",
      age: "adult",
      skin: SKIN[2],
      hair: HAIR[0],
      hairStyle: "short",
      beard: "#2a1d17",
      top: "#e9dcc2",
      coat: P.teal,
      bottom: "#3e4a5c",
      facing: -1,
      item: rrect(-2, -8, 4, 10, 1.5, P.coral),
    }) +
    donationBox(92, 380) +
    // Mateo, at the back desk, with a calculator
    chair(mateo.sX + 14, mateo.seatY, 1.2) +
    mirrorX(
      mateo.sX,
      person(mateo.sX, mateo.seatY, mateo.sH, {
        ...st,
        pose: "sit",
        skin: SKIN[3],
        hair: HAIR[0],
        hairStyle: "curly",
        top: P.green,
        bottom: P.navy,
      }),
    ) +
    sdesk(452, mateo.seatY - 20, 120, 360) +
    calculator(528, mateo.seatY - 20) +
    // Hana, at the front desk, raising her hand
    chair(hana.sX + 14, hana.seatY) +
    mirrorX(
      hana.sX,
      person(hana.sX, hana.seatY, hana.sH, {
        ...st,
        skin: SKIN[1],
        hair: HAIR[1],
        hairStyle: "bun",
        top: P.coral,
        bottom: "#4a5a7a",
        mouth: "open",
      }),
    ) +
    raisedArm(hana.sX, hana.seatY, hana.sH, P.coral, SKIN[1]) +
    sdesk(354, hana.seatY - 20, 140, 392) +
    paperPencil(410, hana.seatY - 20),
};
