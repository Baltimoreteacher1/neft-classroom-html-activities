import {
  bookshelf,
  circle,
  cloud,
  contact,
  ellipse,
  g,
  HAIR,
  light,
  line,
  P,
  path,
  rect,
  rrect,
  SKIN,
  shade,
  stroke,
  tr,
  vgrad,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { rug } from "../lib/a.mjs";
import { beanbag, pottedPlant } from "../lib/b.mjs";
import { kite } from "../lib/d.mjs";
import { floorSitter, lightShaft, poseMix, room } from "../lib/e.mjs";

// Story time on the reading rug. Mrs. Okafor sits in a chair and holds up the picture book The Lost Kite open to
// its first page: a red kite flying high on a windy day. Sami and two classmates sit on the rug and listen; Sami
// raises a hand to talk about the story. The book shows only the start of the story (no tree, no park, no brother),
// so it never shows where the kite got stuck or how the problem was solved.
const FLOOR = 228;

const OKAFOR = {
  age: "adult",
  skin: SKIN[5],
  hair: HAIR[0],
  hairStyle: "bun",
  top: P.teal,
  bottom: P.coral,
  skirt: true,
  shoes: "#3a2b22",
  glasses: true,
};
const SAMI = { skin: SKIN[2], hair: HAIR[0], hairStyle: "curly", top: P.orange, bottom: P.navy };
const KID2 = { skin: SKIN[0], hair: HAIR[3], hairStyle: "braid", top: P.blue, bottom: "#3e4a5c" };
const KID3 = { skin: SKIN[4], hair: HAIR[1], hairStyle: "short", top: P.green, bottom: P.navy };

/** An armchair for the reader, seat top at y - 54, sitting on the floor at y. */
function readingChair(x, y) {
  const c = P.navy;
  let b = contact(x, y, 70, 8, 0.24);
  b += rrect(x - 60, y - 150, 120, 110, 22, shade(c, 0.1));
  b += rrect(x - 52, y - 142, 104, 50, 18, light(c, 0.12), 'opacity=".5"');
  b += rrect(x - 66, y - 70, 132, 58, 14, c);
  b +=
    rrect(x - 74, y - 88, 26, 74, 12, shade(c, 0.18)) +
    rrect(x + 48, y - 88, 26, 74, 12, shade(c, 0.05));
  b += rect(x - 58, y - 14, 8, 14, "#3a2b22") + rect(x + 50, y - 14, 8, 14, "#3a2b22");
  return g(b);
}

/** The picture book, held open toward the class: a red kite high in a windy sky. Centre of the spine at (x, y). */
function storyBook(x, y, w = 150) {
  const h = w * 0.62;
  const hw = w / 2;
  let b = contact(0, h + 6, hw, 5, 0.16);
  b += path(
    `M0 ${h * 0.06} L${-hw - 4} -4 L${-hw - 4} ${h + 4} L0 ${h + 8} L${hw + 4} ${h + 4} L${hw + 4} -4Z`,
    P.gold,
  );
  const page = (side) =>
    `M0 ${h * 0.06} Q${side * hw * 0.5} ${-h * 0.06} ${side * hw} 0 L${side * hw} ${h} Q${side * hw * 0.5} ${h * 0.94} 0 ${h + 3}Z`;
  const skyFill = vgrad([
    [0, "#9fd0e6"],
    [1, "#e4f3f6"],
  ]);
  b += path(page(-1), skyFill) + path(page(1), skyFill);
  // wind lines and clouds across both pages
  b += cloud(-hw * 0.55, h * 0.3, 0.32) + cloud(hw * 0.25, h * 0.78, 0.26);
  b += stroke(
    `M${-hw + 8} ${h * 0.58} q${hw * 0.25} -10 ${hw * 0.5} 0 t${hw * 0.4} -4M${-hw + 20} ${h * 0.75} q${hw * 0.2} -8 ${hw * 0.4} 0M${hw * 0.08} ${h * 0.4} q${hw * 0.22} -10 ${hw * 0.44} 0 t${hw * 0.36} -2`,
    "#ffffff",
    2.2,
    'opacity=".9" fill="none"',
  );
  // the kite, string trailing down off the page
  b += stroke(
    `M${hw * 0.5} ${h * 0.52} Q${hw * 0.2} ${h * 0.8} ${hw * 0.34} ${h + 2}`,
    "#5b6168",
    1.2,
    'fill="none"',
  );
  b += kite(hw * 0.5, h * 0.3, 0.62, { color: P.red, rot: -16 });
  // a crease shadow at the spine
  b += rect(-3, 0, 6, h + 2, "#1c2f4a", 'opacity=".12"');
  return tr(x, y, b);
}

export default {
  file: "cov-lost-kite-story.svg",
  w: 640,
  h: 400,
  title:
    "Story time on the reading rug. Mrs. Okafor sits in a chair and holds up a picture book that shows a red kite flying on a windy day. Sami and two classmates sit on the rug and listen, and Sami raises a hand.",
  draw() {
    const chairX = 494;
    return (
      room(640, 400, FLOOR) +
      wallWindow(36, 30, 128, 108, { view: "day", curtain: P.gold }) +
      lightShaft(
        [
          [34, 146],
          [168, 146],
          [330, 400],
          [60, 400],
        ],
        0.24,
      ) +
      // story-map poster: three empty boxes waiting for the beginning, middle and end
      rect(212, 34, 168, 92, "#fbf6ec") +
      rect(212, 34, 168, 12, P.teal) +
      [0, 1, 2]
        .map((i) =>
          rrect(
            222 + i * 52,
            56,
            44,
            58,
            4,
            "none",
            `stroke="${[P.coral, P.gold, P.green][i]}" stroke-width="2.4"`,
          ),
        )
        .join("") +
      bookshelf(552, FLOOR + 6, 84, 150, { seed: 12 }) +
      pottedPlant(594, FLOOR - 140, 0.6, { pot: P.gold }) +
      beanbag(54, 296, 0.9, P.teal) +
      rug(300, 346, 290, 50) +
      readingChair(chairX, 300) +
      // Mrs. Okafor reads, the book held up in both hands
      poseMix(chairX, 246, 176, { ...OKAFOR, facing: -1, mouth: "open" }, "read", "sit") +
      storyBook(chairX - 84, 194, 126) +
      // the class on the rug, facing her
      floorSitter(92, 350, 134, { ...KID2, facing: 1 }, "stand") +
      floorSitter(210, 374, 142, { ...SAMI, facing: 1, mouth: "open" }, "reach") +
      floorSitter(326, 392, 138, { ...KID3, facing: 1 }, "stand")
    );
  },
};
