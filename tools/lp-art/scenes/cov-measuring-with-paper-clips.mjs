import {
  circle,
  ellipse,
  HAIR,
  light,
  P,
  path,
  person,
  rect,
  rng,
  rrect,
  SKIN,
  shade,
  stroke,
  vgrad,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import { cubbies } from "../lib/a.mjs";
import { pottedPlant } from "../lib/b.mjs";
import { handAt } from "../lib/c.mjs";
import { room, wallClock } from "../lib/e.mjs";
import { pencil } from "../lib/g.mjs";

// Cover for "Measuring with paper clips": a boy at his desk is about to measure a pencil. The pencil lies flat on
// the desk; a little dish holds a loose heap of paper clips; he holds ONE clip ready at the eraser end. No clips
// are lined up yet, so the picture shows neither the length nor what happens with gaps. A book waits to be
// measured next.

const W = 640;
const H = 400;
const BACK = 296;

/** A paper clip centred on 0,0, long axis along x (s=1 ≈ 30 long). */
const clip = (c = "#9aa7b4") =>
  stroke(
    "M8 -4.5 H-11 A4.5 4.5 0 0 0 -11 4.5 H12 A4.5 4.5 0 0 0 12 -4.5 H-6 A2.6 2.6 0 0 0 -6 0.8 H8",
    c,
    1.9,
  ) + stroke("M-11 -4.5 H6", light(c, 0.45), 0.8, 'opacity=".8"');

const clipAt = (x, y, rot, c, s = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${clip(c)}</g>`;

const CLIP_COLORS = ["#9aa7b4", P.coral, P.blue, P.gold, P.teal, "#8f99a4", P.green];

/** Shallow dish holding a loose heap of paper clips; centre x, base y. */
const clipDish = (x, y) => {
  const R = rng(19);
  let heap = "";
  for (let i = 0; i < 18; i++) {
    const cx = x - 28 + R() * 56;
    const cy = y - 14 - R() * 8 + Math.abs(cx - x) * 0.18;
    heap += clipAt(
      cx.toFixed(1),
      cy.toFixed(1),
      Math.round(R() * 180),
      CLIP_COLORS[i % CLIP_COLORS.length],
      1.05,
    );
  }
  return (
    ellipse(x, y + 2, 46, 7, "#1c2f4a", 'opacity=".15"') +
    ellipse(x, y - 12, 44, 14, shade(P.coral, 0.25)) +
    ellipse(x, y - 13, 38, 10, light(P.coralLight, 0.3)) +
    heap +
    path(
      `M${x - 44} ${y - 12} Q${x - 40} ${y + 2} ${x} ${y + 2} Q${x + 40} ${y + 2} ${x + 44} ${y - 12} Q${x} ${y - 2} ${x - 44} ${y - 12}Z`,
      P.coral,
    )
  );
};

export default {
  file: "cov-measuring-with-paper-clips.svg",
  w: W,
  h: H,
  title:
    "A boy sits at his desk with a long pencil lying flat in front of him and a dish full of paper clips. He holds one paper clip ready at the eraser end of the pencil. A book lies on the desk too.",
  draw() {
    let s = room(W, H, 252, { wall: "#f0e6d4", floor: "tile" });
    s += wallWindow(54, 38, 132, 128, { view: "day", curtain: P.gold });
    s += wallClock(262, 62, 20);
    s += cubbies(430, 246, 180, 150, {
      cols: 3,
      rows: 3,
      fill: ["bag", "coat", "bag", "coat", "bag", "coat", "bag", "bag", "coat"],
    });
    s += pottedPlant(400, 246, 0.95, { pot: P.teal });

    // the boy, behind the desk
    const kx = 290;
    const kh = 300;
    const ky = 500;
    s += person(kx, ky, kh, {
      skin: SKIN[4],
      hair: HAIR[0],
      hairStyle: "short",
      top: P.blue,
      bottom: P.navy,
      pose: "point",
      facing: 1,
      mouth: "smile",
    });

    // desk top seen from above
    s += path(
      `M14 ${BACK} H626 L640 ${H} H0Z`,
      vgrad([
        [0, P.woodLight],
        [1, light(P.woodLight, 0.12)],
      ]),
    );
    s += rect(0, BACK, W, 4, shade(P.woodLight, 0.2), 'opacity=".5"');
    // notebook, open, at the back left
    s += `<g transform="translate(300 52) rotate(-4 140 316)">${rect(70, 298, 136, 40, "#1c2f4a", 'opacity=".1"')}${rect(66, 294, 66, 38, "#ffffff")}${rect(134, 294, 66, 38, "#fbfbf6")}${rect(131, 294, 4, 38, "#d9dde2")}${stroke("M74 304h50M74 312h50M74 320h50M142 304h50M142 312h50M142 320h50", "#b7c6d4", 1.1)}</g>`;
    // book to measure next, at the back right
    s += `<g transform="rotate(5 560 318)">${rect(506, 304, 112, 38, "#1c2f4a", 'opacity=".12"')}${rrect(500, 296, 112, 38, 3, P.teal)}${rect(500, 330, 112, 4, "#f4efe6")}${rect(500, 296, 12, 38, shade(P.teal, 0.25))}${circle(566, 314, 9, P.gold)}</g>`;
    const [hx, hy] = handAt(kx, ky, kh, { pose: "point", facing: 1 });
    // the pencil, lying flat; tip on the left, eraser on the right
    s += pencil(hx - 318, hy + 26, 340, 0, { body: P.gold, w: 24 });
    // dish of paper clips at the front left
    s += clipDish(76, 392);
    // two stray clips
    s += clipAt(176, 384, 24, P.blue, 1.1) + clipAt(560, 384, -18, "#9aa7b4", 1.1);
    // his hand holding one clip ready at the eraser end
    s += ellipse(hx + 14, hy + 44, 16, 3, "#1c2f4a", 'opacity=".12"');
    s += clipAt(hx + 10, hy + 20, 0, P.coral, 1.3);
    s += circle(hx, hy, 9.5, SKIN[4]) + circle(hx + 4, hy + 4, 5, shade(SKIN[4], 0.12));
    return s;
  },
};
