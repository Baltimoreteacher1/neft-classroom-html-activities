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
  tr,
  vgrad,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { lightShaft, plantPot, poseMix, room, seatedBack } from "../lib/e.mjs";

// "Lina and the quiet drum": the class music show, the moment before Lina plays. Lina sits on a chair at the
// front of the classroom with her small drum from her grandmother on her lap, a little nervous. Mr. Osei stands
// beside her and smiles. Her grandmother watches from the back by the door. Classmates sit on the rug, seen from
// behind, waiting. Nobody is clapping yet (that comes later in the story). No porch is shown.

const W = 640;
const H = 400;
const FLOOR = 268;

/** A small hand drum seen from the front, tilted toward us; (x, y) = bottom centre. */
function drum(x, y, s = 1) {
  const body = "#b5583f";
  let b = path("M-26 -40 L-20 0 Q0 6 20 0 L26 -40Z", body);
  b += path("M6 -40 L26 -40 L20 0 Q14 3 8 4Z", shade(body, 0.2), 'opacity=".7"');
  // painted band and lacing
  b += path("M-24.5 -28 L24.5 -28 L23.5 -20 L-23.5 -20Z", P.gold);
  b += stroke(
    "M-22 -14 l6 10M-12 -14 l6 12M-2 -14 l6 12M8 -14 l6 11",
    light(body, 0.3),
    1.2,
    'opacity=".8"',
  );
  let d = "";
  for (let i = 0; i < 9; i++) {
    const xx = -24 + i * 6;
    d += `M${xx} -38 L${xx + 3} -29`;
  }
  b += stroke(d, "#f1e4cf", 1.3);
  // drum head
  b +=
    ellipse(0, -40, 26, 8, "#f3e3c4") +
    ellipse(0, -40, 26, 8, "none", `stroke="${shade(body, 0.25)}" stroke-width="2.4"`);
  b += ellipse(-6, -42, 10, 3, "#ffffff", 'opacity=".5"');
  return tr(x, y, b, s);
}

/** A paper bunting garland across the wall. */
function bunting(x0, x1, y, sag = 18) {
  const cols = [P.coral, P.gold, P.teal, P.blue, P.orange, P.green];
  let b = stroke(`M${x0} ${y} Q${(x0 + x1) / 2} ${y + sag * 2} ${x1} ${y}`, "#8a7a62", 1.4);
  const n = 12;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t;
    const yy = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag * 2) + t * t * y;
    b += path(`M${x - 8} ${yy} L${x + 8} ${yy} L${x} ${yy + 16}Z`, cols[i % cols.length]);
  }
  return b;
}

/** A front-facing classroom chair; seat top at (x, y - 40), ground at y. */
function frontChair(x, y, color = P.teal) {
  return (
    contact(x, y, 34, 6, 0.2) +
    rect(x - 26, y - 40, 5, 40, "#5d6772") +
    rect(x + 21, y - 40, 5, 40, "#4e5761") +
    rrect(x - 24, y - 96, 48, 30, 6, shade(color, 0.1)) +
    rect(x - 4, y - 68, 8, 26, "#5d6772") +
    rrect(x - 30, y - 46, 60, 9, 4, color) +
    rrect(x - 30, y - 46, 60, 3, 2, light(color, 0.3))
  );
}

/** A music stand. */
const musicStand = (x, y) =>
  contact(x, y, 22, 4, 0.18) +
  stroke(
    `M${x} ${y - 4} L${x} ${y - 92}M${x - 16} ${y} L${x} ${y - 14} L${x + 16} ${y}`,
    "#3f4a56",
    3,
  ) +
  path(
    `M${x - 28} ${y - 120} L${x + 28} ${y - 120} L${x + 30} ${y - 88} L${x - 30} ${y - 88}Z`,
    "#3f4a56",
  ) +
  rect(x - 22, y - 116, 44, 25, "#fbf6ec") +
  stroke(`M${x - 18} ${y - 110}h36M${x - 18} ${y - 104}h36M${x - 18} ${y - 98}h36`, "#9aa3ad", 1) +
  stroke(`M${x - 12} ${y - 108}v-4M${x + 2} ${y - 102}v-5M${x + 12} ${y - 108}v-4`, P.ink, 1.6);

export default {
  file: "cov-the-quiet-drum.svg",
  w: W,
  h: H,
  title:
    "A class music show. Lina sits on a chair at the front of the classroom holding a small drum on her lap. Her teacher, Mr. Osei, stands beside her, her grandmother watches from the back by the door, and her classmates sit on the rug and wait for her to start.",
  draw() {
    let s = room(W, H, FLOOR, { wall: "#f1e4cf", floor: "floor" });
    // windows with afternoon light
    s += wallWindow(36, 64, 96, 110, { curtain: "#e2a72e" });
    s += lightShaft(
      [
        [40, 180],
        [132, 180],
        [300, 330],
        [150, 330],
      ],
      0.16,
    );
    // a long rug where the class sits
    s +=
      ellipse(330, 364, 300, 46, "#d98a6c", 'opacity=".9"') +
      ellipse(330, 364, 280, 38, "none", `stroke="${P.gold}" stroke-width="3" opacity=".7"`);
    // stage area: a low wooden platform in front of the board
    s +=
      rrect(206, 250, 252, 26, 6, P.woodDark) +
      rect(206, 250, 252, 7, P.wood) +
      rect(206, 270, 252, 6, shade(P.woodDark, 0.25));
    // board behind the stage with the show bunting
    s +=
      rect(214, 70, 236, 132, "#a9b2bb") +
      rect(
        220,
        76,
        224,
        120,
        vgrad([
          [0, "#ffffff"],
          [1, "#eef2f4"],
        ]),
      );
    s += rrect(232, 198, 200, 5, 2, "#7f8994");
    // a painted drum, notes and a sun on the board, like a poster for the show
    s +=
      circle(286, 108, 5, P.coral) +
      stroke("M291 108 V86 l12 4", P.coral, 2.6) +
      circle(392, 116, 5, P.gold) +
      stroke("M397 116 V94 l12 4", P.gold, 2.6);
    s += bunting(200, 464, 52, 10);
    // door at the back right with Grandmother watching
    s +=
      rect(522, 86, 80, 184, "#e8dcc6") +
      rect(530, 94, 64, 176, "#6fa08f") +
      rect(542, 108, 40, 46, "#cfe4ec") +
      rrect(582, 186, 6, 14, 3, P.goldLight);
    s += person(500, 270, 150, {
      age: "elder",
      skin: SKIN[2],
      hair: HAIR[5],
      hairStyle: "bun",
      top: P.coral,
      bottom: "#5a6b78",
      skirt: false,
      scarf: P.gold,
      pose: "stand",
      facing: -1,
      mouth: "smile",
      glasses: true,
    });
    s += plantPot(160, FLOOR, 0.9);
    // music stand and Mr. Osei on the stage, left
    s += musicStand(250, 256);
    s += person(296, 256, 160, {
      age: "adult",
      skin: SKIN[5],
      hair: HAIR[0],
      hairStyle: "short",
      beard: true,
      top: "#f4efe6",
      bottom: P.navy,
      coat: P.teal,
      pose: "stand",
      facing: 1,
      mouth: "smile",
    });
    // Lina on her chair, centre stage, the drum on her lap
    s += frontChair(384, 256, P.coral);
    const lina = {
      ...kid(4),
      skin: SKIN[3],
      hair: HAIR[0],
      hairStyle: "puffs",
      top: P.gold,
      bottom: P.navy,
      skirt: false,
      facing: 1,
      mouth: "flat",
    };
    s += poseMix(380, 214, 128, lina, "read", "sit");
    s += drum(424, 254, 1.06);
    // classmates on the rug, seen from behind, watching the stage
    s += seatedBack(96, 408, 150, { skin: SKIN[1], hair: HAIR[3], hairStyle: "long", top: P.blue });
    s += seatedBack(206, 404, 140, {
      skin: SKIN[4],
      hair: HAIR[0],
      hairStyle: "curly",
      top: P.gold,
    });
    s += seatedBack(318, 412, 150, {
      skin: SKIN[0],
      hair: HAIR[2],
      hairStyle: "short",
      top: P.green,
    });
    s += seatedBack(436, 404, 140, {
      skin: SKIN[2],
      hair: "#2f6b7a",
      hairStyle: "hijab",
      top: P.coral,
    });
    s += seatedBack(552, 410, 150, {
      skin: SKIN[5],
      hair: HAIR[1],
      hairStyle: "puffs",
      top: P.orange,
    });
    return g(s);
  },
};
