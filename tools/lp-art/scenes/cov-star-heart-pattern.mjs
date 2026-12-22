import {
  circle,
  contact,
  g,
  HAIR,
  light,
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
import { icon } from "../lib/a.mjs";
import { pottedPlant } from "../lib/b.mjs";
import { lightShaft, room, wallClock } from "../lib/e.mjs";
import { handAt } from "../lib/f.mjs";

// Math time. Jae and a classmate stand at a low table and lay big shape cards in a row: star, star, heart, star,
// star, heart, then an empty spot with a dashed outline. The classmate holds the next card face down, so the picture
// shows the pattern the task shows and never what comes next or what the ninth shape is.
const FLOOR = 214;

const JAE = { skin: SKIN[1], hair: HAIR[0], hairStyle: "short", top: P.teal, bottom: P.navy };
const FRIEND = { skin: SKIN[3], hair: HAIR[0], hairStyle: "curly", top: P.gold, bottom: "#3e4a5c" };

/** A shape card lying on the table (centre x, y); kind star | heart | empty. */
function card(x, y, kind) {
  const w = 56;
  const h = 62;
  let b = rrect(x - w / 2 + 2, y - h / 2 + 4, w, h, 6, "#1c2f4a", 'opacity=".16"');
  if (kind === "empty") {
    b += rrect(x - w / 2, y - h / 2, w, h, 6, "#ffffff", 'opacity=".35"');
    b += rrect(
      x - w / 2,
      y - h / 2,
      w,
      h,
      6,
      "none",
      `stroke="${P.navy}" stroke-width="2.4" stroke-dasharray="7 6" opacity=".55"`,
    );
    return b;
  }
  b += rrect(x - w / 2, y - h / 2, w, h, 6, "#fffdf7");
  b += rect(x + 8, y - h / 2 + 2, w / 2 - 10, h - 4, "#efe9dc", 'opacity=".6"');
  if (kind === "star")
    b +=
      icon("star", x + 1, y + 2, 22, shade(P.gold, 0.2)) +
      icon("star", x, y, 22, P.gold) +
      icon("star", x - 2, y - 3, 9, P.goldLight);
  else
    b +=
      icon("heart", x + 1, y + 3, 21, shade(P.red, 0.2)) +
      icon("heart", x, y + 1, 21, P.red) +
      circle(x - 8, y - 6, 4, light(P.red, 0.4), 'opacity=".7"');
  return b;
}

/** The back of a shape card, held in a hand (local units). */
const cardBack = () =>
  rrect(-20, -26, 40, 46, 5, P.navy) +
  rrect(-15, -21, 30, 36, 4, "none", `stroke="${P.goldLight}" stroke-width="2"`) +
  circle(0, -3, 6, P.goldLight, 'opacity=".8"');

export default {
  file: "cov-star-heart-pattern.svg",
  w: 640,
  h: 400,
  title:
    "Math time. Jae and a classmate make a shape pattern with big cards on a table: star, star, heart, star, star, heart, then an empty spot. The classmate holds the next card face down.",
  draw() {
    const fH = handAt(536, 384, 192, { pose: "hold", age: "child", facing: -1 });
    const tableTop = 300;
    const order = ["star", "star", "heart", "star", "star", "heart", "empty"];
    return (
      room(640, 400, FLOOR) +
      wallWindow(470, 30, 130, 106, { view: "day", curtain: P.gold }) +
      lightShaft(
        [
          [466, 144],
          [604, 144],
          [520, 400],
          [300, 400],
        ],
        0.22,
      ) +
      // math corner: a shape poster and a shelf of shape blocks
      rect(70, 30, 170, 110, "#fbf6ec") +
      rect(70, 30, 170, 14, P.teal) +
      circle(110, 84, 20, P.blue) +
      poly(
        [
          [158, 64],
          [180, 104],
          [136, 104],
        ],
        P.green,
      ) +
      rect(190, 66, 36, 36, P.orange) +
      wallClock(300, 52, 16) +
      rect(30, FLOOR - 70, 180, 70, P.woodLight) +
      rect(36, FLOOR - 64, 168, 28, shade(P.woodLight, 0.3)) +
      rect(36, FLOOR - 32, 168, 26, shade(P.woodLight, 0.3)) +
      [P.coral, P.teal, P.gold, P.blue]
        .map((c, i) => rrect(42 + i * 41, FLOOR - 60, 36, 22, 4, c))
        .join("") +
      [P.green, P.orange, P.navy, P.red]
        .map((c, i) => rrect(42 + i * 41, FLOOR - 28, 36, 20, 4, c))
        .join("") +
      pottedPlant(612, FLOOR, 0.9, { pot: P.coral }) +
      // the two students stand behind the table
      person(130, 384, 196, { ...JAE, pose: "point", facing: 1, mouth: "open" }) +
      person(536, 384, 192, { ...FRIEND, pose: "hold", facing: -1, mouth: "smile", item: "" }) +
      tr(fH[0] - 2, fH[1] - 2, cardBack()) +
      // the low table, seen from slightly above
      contact(320, 396, 290, 10, 0.2) +
      path(
        `M40 ${tableTop} L600 ${tableTop} L626 ${tableTop + 66} L14 ${tableTop + 66}Z`,
        light(P.woodLight, 0.12),
      ) +
      rect(14, tableTop + 66, 612, 14, P.wood) +
      rect(14, tableTop + 77, 612, 3, shade(P.wood, 0.3)) +
      rect(30, tableTop + 80, 12, 20, shade(P.wood, 0.3)) +
      rect(598, tableTop + 80, 12, 20, shade(P.wood, 0.3)) +
      order.map((k, i) => card(98 + i * 74, tableTop + 34, k)).join("") +
      stroke("M0 0", "none", 1)
    );
  },
};
