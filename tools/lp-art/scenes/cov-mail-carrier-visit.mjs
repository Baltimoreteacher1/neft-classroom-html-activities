import {
  bookshelf,
  chair,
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
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { lightShaft, poseMix, room, wallClock, whiteboard } from "../lib/e.mjs";
import { handAt } from "../lib/f.mjs";

// A class visitor. Mr. Patel, the mail carrier, stands in front of the class in his uniform with his mail bag and
// holds up a letter with a stamp on it. Ms. Johnson stands beside him. The students sit on chairs and listen;
// Sofia raises her hand to ask a question. No mailbox, truck or post office is shown, so the steps of a letter's
// trip are left to the listening.
const FLOOR = 236;

const PATEL = {
  age: "adult",
  skin: SKIN[3],
  hair: P.navy,
  hairStyle: "cap",
  top: "#7fa9c9",
  bottom: P.navy,
  shoes: "#2b2f36",
};
const JOHNSON = {
  age: "adult",
  skin: SKIN[5],
  hair: HAIR[0],
  hairStyle: "curly",
  glasses: true,
  top: P.gold,
  bottom: P.teal,
  shoes: "#3a2b22",
};
const SOFIA = { skin: SKIN[1], hair: HAIR[1], hairStyle: "long", top: P.coral, bottom: P.navy };
const KID2 = { skin: SKIN[4], hair: HAIR[0], hairStyle: "short", top: P.teal, bottom: "#3e4a5c" };
const KID3 = { skin: SKIN[0], hair: HAIR[3], hairStyle: "bun", top: P.green, bottom: P.navy };

/** A letter in an envelope with a stamp, held up (local units at the hand). */
const envelope = (s = 1) =>
  tr(
    0,
    0,
    rect(-20, -30, 40, 27, "#ffffff") +
      path("M-20 -30 L0 -15 L20 -30", "none", 'stroke="#c9d1da" stroke-width="1.4"') +
      rect(9, -27, 8, 9, P.coral) +
      rect(10.5, -25.5, 5, 6, light(P.coral, 0.4)) +
      stroke("M-14 -11h14M-14 -7h18", "#8a97a6", 1.4),
    s,
  );

export default {
  file: "cov-mail-carrier-visit.svg",
  w: 640,
  h: 400,
  title:
    "A visitor in class. Mr. Patel, a mail carrier in a uniform with a mail bag, holds up a letter with a stamp. Ms. Johnson stands beside him, and Sofia raises her hand to ask a question.",
  draw() {
    const px = 444;
    const py = 370;
    const ph = 196;
    const pHand = handAt(px, py, ph, { pose: "reach", age: "adult", facing: -1 });
    const s = ph / 100;
    const shoulder = [px + 8 * s, py - 74 * s];
    const hip = [px - 10 * s, py - 40 * s];
    return (
      room(640, 400, FLOOR) +
      wallWindow(30, 36, 112, 104, { view: "day", curtain: P.teal }) +
      lightShaft(
        [
          [28, 146],
          [146, 146],
          [290, 400],
          [50, 400],
        ],
        0.24,
      ) +
      whiteboard(196, 30, 200, 104, { marks: false }) +
      // a sketch of an envelope and a little house on the board
      tr(
        250,
        82,
        path("M-30 -20 H30 V20 H-30Z", "none", `stroke="${P.blue}" stroke-width="3"`) +
          path("M-30 -20 L0 2 L30 -20", "none", `stroke="${P.blue}" stroke-width="3"`),
      ) +
      tr(
        338,
        84,
        path("M-24 22 V-4 L0 -24 L24 -4 V22Z", "none", `stroke="${P.coral}" stroke-width="3"`) +
          rect(-6, 6, 12, 16, "none", `stroke="${P.coral}" stroke-width="3"`),
      ) +
      wallClock(430, 50, 15) +
      bookshelf(530, FLOOR + 6, 100, 150, { seed: 5 }) +
      // students on their chairs
      chair(80, 360, { color: P.blue, facing: 1 }) +
      rrect(56, 282, 8, 54, 3, shade(P.blue, 0.1)) +
      poseMix(84, 334, 128, { ...KID2, facing: 1 }, "stand", "sit") +
      chair(186, 378, { color: P.gold, facing: 1 }) +
      rrect(162, 300, 8, 54, 3, shade(P.gold, 0.1)) +
      poseMix(190, 352, 134, { ...SOFIA, facing: 1, mouth: "open" }, "reach", "sit") +
      chair(292, 392, { color: P.green, facing: 1 }) +
      rrect(268, 314, 8, 54, 3, shade(P.green, 0.1)) +
      poseMix(296, 366, 130, { ...KID3, facing: 1 }, "stand", "sit") +
      // Ms. Johnson
      person(574, 368, 186, { ...JOHNSON, pose: "stand", facing: -1 }) +
      // Mr. Patel with his bag and a letter
      person(px, py, ph, { ...PATEL, pose: "reach", facing: -1, mouth: "open" }) +
      stroke(`M${shoulder[0]} ${shoulder[1]} L${hip[0]} ${hip[1]}`, "#5a3b26", 5) +
      g(
        contact(hip[0], py, 1, 1, 0) +
          rrect(hip[0] - 26, hip[1] - 6, 46, 40, 6, P.navy) +
          rect(hip[0] - 4, hip[1] - 6, 24, 40, shade(P.navy, 0.2), 'opacity=".6"') +
          path(`M${hip[0] - 26} ${hip[1] - 2} h46 v16 q-23 8 -46 0Z`, shade(P.navy, 0.25)) +
          rect(hip[0] - 18, hip[1] - 14, 30, 10, "#ffffff") +
          rect(hip[0] - 12, hip[1] - 17, 26, 10, "#f2ead9") +
          circle(hip[0] - 3, hip[1] + 13, 3, P.goldLight),
      ) +
      tr(pHand[0], pHand[1] - 4, envelope(1.25)) +
      line(0, 0, 0, 0, "none")
    );
  },
};
