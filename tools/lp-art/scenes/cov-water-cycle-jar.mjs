import {
  circle,
  cloud,
  contact,
  ellipse,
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
  sun,
  tr,
  tree,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { plate, pottedPlant } from "../lib/b.mjs";
import { lightShaft, room } from "../lib/e.mjs";
import { handAt } from "../lib/f.mjs";

// The first step of the fourth-grade jar model: Ms. Patel pours warm, steaming water into a big glass jar on a
// table beside the sunny classroom window while three students watch closely. A small plate waits on the table.
// Nothing after the pour is shown (no plate on top, nothing on the plate, no drops, no rain in the jar), so the
// picture answers none of the sequence or cause questions.

const W = 640;
const H = 400;
const FLOOR = 318;
const f = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** A big window with a sunny schoolyard view and a deep sill. */
function bigWindow(x, y, w, h) {
  let b = rect(x - 10, y - 10, w + 20, h + 20, P.ivory);
  b += rect(
    x,
    y,
    w,
    h,
    vgrad([
      [0, P.skyTop],
      [0.7, P.sky],
      [1, P.skyLow],
    ]),
  );
  b += sun(x + w * 0.78, y + 40, 20);
  b += cloud(x + 70, y + 46, 0.45, { tone: "#f6f8fa" });
  b += path(
    `M${x} ${y + h - 40} C${x + 80} ${y + h - 70} ${x + 170} ${y + h - 56} ${x + w} ${y + h - 74} V${y + h} H${x}Z`,
    P.grassLight,
  );
  b +=
    tree(x + 60, y + h - 34, 0.42, { seed: 6, tone: "#5a9a62" }) +
    tree(x + w - 50, y + h - 50, 0.36, { seed: 3 });
  b += path(`M${x} ${y + h - 20} H${x + w} V${y + h} H${x}Z`, P.grass);
  b +=
    line(x + w / 2, y, x + w / 2, y + h, P.ivory, 7) +
    line(x, y + h / 2, x + w, y + h / 2, P.ivory, 6);
  b += path(
    `M${x} ${y + h} L${x + w * 0.3} ${y} L${x + w * 0.42} ${y} L${x + w * 0.12} ${y + h}Z`,
    "#ffffff",
    'opacity=".18"',
  );
  // sill
  b +=
    rect(x - 18, y + h + 8, w + 36, 12, light(P.ivory, 0.1)) +
    rect(x - 18, y + h + 18, w + 36, 4, shade(P.ivory, 0.18));
  return b;
}

/** A large clear glass jar, about one-third full of warm water. */
function glassJar(x, y, level) {
  const w = 104;
  const h = 132;
  const x0 = x - w / 2;
  let b = contact(x, y, w * 0.62, 6, 0.24);
  b += rrect(x0, y - h, w, h, 14, "#dff1f6", 'opacity=".55"');
  // warm water
  b += path(
    `M${x0 + 3} ${y - level} H${x0 + w - 3} V${y - 12} Q${x0 + w - 3} ${y - 3} ${x0 + w - 14} ${y - 3} H${x0 + 14} Q${x0 + 3} ${y - 3} ${x0 + 3} ${y - 12}Z`,
    vgrad([
      [0, "#9fd6ea"],
      [1, "#5aaed0"],
    ]),
    'opacity=".9"',
  );
  b += ellipse(x, y - level, w / 2 - 3, 5, light(P.waterLight, 0.35));
  // splash where the stream lands
  b +=
    ellipse(x - 6, y - level, 14, 3.5, "#ffffff", 'opacity=".8"') +
    circle(x - 18, y - level - 8, 2.4, "#ffffff", 'opacity=".8"') +
    circle(x + 6, y - level - 10, 2, "#ffffff", 'opacity=".8"');
  // glass edges and shine
  b += rrect(x0, y - h, w, h, 14, "none", 'stroke="#b8d3dc" stroke-width="2.4"');
  b +=
    rrect(x0 - 4, y - h - 6, w + 8, 12, 5, "#e6f3f7") +
    rect(x0 - 4, y - h - 1, w + 8, 2, "#b8d3dc");
  b +=
    rect(x0 + 10, y - h + 12, 7, h - 30, "#ffffff", 'opacity=".75"') +
    rect(x0 + 22, y - h + 14, 3, h - 50, "#ffffff", 'opacity=".5"');
  return b;
}

/** A metal kettle held by its handle at (0,0), tipped to pour toward +x. */
const kettle = () => {
  const body =
    ellipse(14, 8, 24, 18, "#c94f3a") +
    ellipse(8, 2, 12, 8, light("#c94f3a", 0.3), 'opacity=".55"') +
    rect(-6, 20, 40, 6, shade("#c94f3a", 0.25)) +
    path("M34 6 Q50 0 58 -10 L62 -6 Q54 8 36 16Z", "#b5432f") +
    stroke("M0 -4 Q14 -22 30 -6", "#3e4a5c", 4) +
    ellipse(14, -9, 8, 3, shade("#c94f3a", 0.2)) +
    circle(14, -12, 3, "#3e4a5c");
  return `<g transform="rotate(32) translate(-14 4)">${body}</g>`;
};

export default {
  file: "cov-water-cycle-jar.svg",
  w: W,
  h: H,
  title:
    "In a sunny classroom, a teacher pours warm, steamy water from a kettle into a big glass jar on a table by the window. Three students lean in to watch, and a small plate waits on the table.",
  draw() {
    let s = "";
    s += room(W, H, FLOOR, { wall: "#e8ddc8", floor: "floor" });
    s += bigWindow(250, 40, 300, 170);
    s += lightShaft(
      [
        [250, 230],
        [560, 230],
        [520, 400],
        [150, 400],
      ],
      0.18,
    );
    // a small water-cycle drawing taped to the wall: sun, cloud, raindrops, water
    const px = 70;
    const py = 54;
    s +=
      rect(px + 3, py + 3, 120, 96, "#1c2f4a", 'opacity=".12"') + rect(px, py, 120, 96, "#fffdf6");
    s += circle(px + 26, py + 24, 11, P.gold) + cloud(px + 82, py + 30, 0.3, { tone: "#cfd9e0" });
    s += stroke(
      `M${px + 76} ${py + 44}l-3 8M${px + 86} ${py + 46}l-3 8M${px + 96} ${py + 42}l-3 8`,
      P.blue,
      2.2,
    );
    s += path(
      `M${px + 8} ${py + 76} Q${px + 40} ${py + 66} ${px + 60} ${py + 76} T${px + 112} ${py + 76} V${py + 90} H${px + 8}Z`,
      P.water,
    );
    s += stroke(`M${px + 38} ${py + 64} q-4 -10 0 -20`, P.blue, 2, 'opacity=".7"');
    s += rect(px + 50, py - 4, 20, 8, "#f3e6b8", 'opacity=".85"');
    s += pottedPlant(600, FLOOR, 1);

    // the table under the window
    const tY = 282;
    // Ms. Patel behind the table, lifting the kettle to pour
    const mp = {
      skin: SKIN[3],
      hair: HAIR[0],
      hairStyle: "bun",
      top: P.teal,
      bottom: "#3e4a5c",
      age: "adult",
      pose: "reach",
      facing: -1,
      glasses: true,
    };
    const hand = handAt(500, 344, 206, { pose: "reach", facing: -1, age: "adult" });
    s += person(500, 344, 206, mp);
    s += contact(395, FLOOR + 40, 190, 10, 0.2);
    s +=
      rect(232, tY + 10, 10, FLOOR + 36 - tY - 10, shade(P.wood, 0.3)) +
      rect(548, tY + 10, 10, FLOOR + 36 - tY - 10, shade(P.wood, 0.3));
    s += rect(242, tY + 12, 306, 30, shade(P.wood, 0.12));
    s +=
      rrect(214, tY - 4, 362, 16, 3, P.woodLight) +
      rect(214, tY + 8, 362, 5, P.woodDark, 'opacity=".55"');
    // jar (scaled) and the pouring stream
    const jx = 372;
    const sc = 0.82;
    const jTop = tY - 4 - 132 * sc;
    s += tr(jx, tY - 4, glassJar(0, 0, 40), sc);
    s += `<g transform="translate(${f(hand[0])} ${f(hand[1])}) scale(-1 1)">${kettle()}</g>`;
    const sp = [hand[0] - 46, hand[1] + 34];
    const stream = `M${f(sp[0])} ${f(sp[1])} Q${f(jx + 4)} ${f(sp[1] + 4)} ${f(jx - 4)} ${f(tY - 4 - 40 * sc)}`;
    s +=
      stroke(stream, "#bfe4f1", 6, 'opacity=".95"') + stroke(stream, "#ffffff", 2, 'opacity=".8"');
    // warm steam rising from the jar
    s += stroke(
      `M${jx + 20} ${f(jTop - 6)} q-8 -14 0 -26 q8 -12 0 -24M${jx - 24} ${f(jTop - 4)} q-8 -12 0 -22 q8 -12 0 -22`,
      "#ffffff",
      3,
      'opacity=".8"',
    );
    // the small plate waiting on the table, and a towel
    s += plate(470, tY - 6, 28, 7);
    s +=
      rrect(236, tY - 12, 50, 10, 3, P.coralLight) +
      rect(236, tY - 8, 50, 2, "#ffffff", 'opacity=".6"');

    // three students in front, leaning in to watch (seen from slightly behind / side)
    s += person(196, 384, 124, {
      skin: SKIN[4],
      hair: HAIR[0],
      hairStyle: "puffs",
      top: P.gold,
      bottom: P.navy,
      pose: "stand",
      facing: 1,
      mouth: "o",
    });
    s += person(286, 394, 130, {
      skin: SKIN[0],
      hair: HAIR[2],
      hairStyle: "short",
      top: P.blue,
      bottom: "#3f4a52",
      pose: "point",
      facing: 1,
      mouth: "open",
    });
    s += person(100, 390, 126, {
      skin: SKIN[2],
      hair: HAIR[1],
      hairStyle: "braid",
      top: P.coral,
      bottom: "#3e4a5c",
      pose: "hold",
      facing: 1,
      item: tr(
        4,
        -8,
        `${rrect(-10, -14, 20, 26, 2, P.green)}${rect(-7, -11, 14, 20, "#fffdf6")}${line(-4, -6, 4, -6, "#a8b3bf", 1.2)}${line(-4, -2, 4, -2, "#a8b3bf", 1.2)}`,
      ),
    });
    return s;
  },
};
