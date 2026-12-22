import {
  bookshelf,
  ellipse,
  HAIR,
  kid,
  light,
  P,
  person,
  rect,
  SKIN,
  table,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { cage, fishTank, wheel } from "../lib/c.mjs";
import { floorSitter, room, wallClock, whiteboard } from "../lib/e.mjs";

// Cover for "Should our class get a pet?": a class meeting on the rug. On a table at the front sit an EMPTY fish
// tank and an EMPTY hamster cage (with a wheel) — no animal yet, because the class has not decided. The teacher
// gestures at them; one student raises a hand, one thinks it over, one points at the tank. Nothing shows which
// side wins.

const W = 640;
const H = 400;
const FLOOR = 262;

export default {
  file: "cov-should-we-get-a-pet.svg",
  w: W,
  h: H,
  title:
    "A class sits on the rug in front of a table that holds an empty fish tank and an empty hamster cage. The teacher points to them while one student raises a hand, one thinks, and one points at the tank.",
  draw() {
    let s = room(W, H, FLOOR, { wall: "#eef0e4", floor: "floor" });
    s += whiteboard(196, 30, 250, 118, { marks: true });
    s += wallWindow(36, 46, 104, 116, { view: "day", curtain: P.coral });
    s += wallClock(500, 64, 20);
    s += bookshelf(540, FLOOR + 4, 86, 150, { seed: 6 });
    // big oval rug
    s +=
      ellipse(320, 352, 300, 56, "#2f7d79") +
      ellipse(320, 350, 284, 48, P.teal) +
      ellipse(
        320,
        350,
        250,
        38,
        "none",
        `stroke="${light(P.teal, 0.35)}" stroke-width="3" stroke-dasharray="10 8"`,
      );

    // teacher standing beside the table, pointing to it
    s += person(476, FLOOR + 30, 172, {
      age: "adult",
      skin: SKIN[2],
      hair: HAIR[0],
      hairStyle: "long",
      top: P.gold,
      bottom: "#3e4a5c",
      skirt: true,
      pose: "point",
      facing: -1,
      glasses: true,
    });
    // table with the empty tank and the empty cage
    s += table(196, FLOOR + 40, 236, 56, { color: P.woodLight });
    const top = FLOOR + 40 - 56 - 8;
    s += fishTank(210, top, 108, 72);
    s += cage(338, top, 82, 78);
    s += wheel(398, top - 10, 18);
    // food dish and water bottle — the cage is set up but empty
    s += ellipse(358, top - 12, 9, 3.5, P.coral);
    s +=
      rect(408, top - 66, 8, 30, "#cfe6f2", 'rx="3"') + rect(408, top - 70, 8, 6, P.blue, 'rx="2"');

    // students on the rug
    s += floorSitter(110, 372, 140, kid(3, { mouth: "open" }), "reach");
    s += floorSitter(236, 392, 146, kid(1), "think");
    s += floorSitter(408, 394, 144, kid(7, { facing: -1, top: "#ec9a8a" }), "point");
    s += floorSitter(546, 376, 136, kid(5, { facing: -1, mouth: "smile" }), "stand");
    return s;
  },
};
