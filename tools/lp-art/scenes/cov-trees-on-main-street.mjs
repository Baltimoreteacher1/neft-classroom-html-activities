import {
  circle,
  contact,
  ellipse,
  g,
  HAIR,
  haze,
  light,
  line,
  mix,
  P,
  path,
  person,
  poly,
  rect,
  rrect,
  SKIN,
  shade,
  sky,
  stroke,
  sun,
  tag,
  tr,
  tree,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { loaf } from "../lib/d.mjs";

// Cover for "Trees on Main Street". A hot July afternoon on Main Street: a row of small shops faces a wide,
// bare sidewalk with no shade, and heat shimmers up from the pavement. A store owner stands in her doorway with
// a broom, an older man shields his eyes from the sun, and a middle-school student takes notes for the town
// newspaper. At the corner, a street sign points down Oak Street, where big trees shade the sidewalk. The picture
// sets up the debate; it takes no side.

const WALK = 300; // shop fronts stand on this line
const CURB = 372;

/** One small shop: wall, striped awning, display window, door, and a picture sign (no words). */
function shop(x, w, h, { wall, awning, art }) {
  const y = WALK;
  let b =
    rect(x, y - h, w, h, wall) +
    rect(x + w * 0.8, y - h, w * 0.2, h, shade(wall, 0.1), 'opacity=".6"');
  b += rect(x - 3, y - h - 8, w + 6, 10, shade(wall, 0.28));
  // upper window
  for (let k = 0; k < 2; k++) {
    const wx = x + w * (0.14 + k * 0.42);
    b +=
      rect(wx, y - h + 44, w * 0.3, 32, P.ivory) +
      rect(
        wx + 3,
        y - h + 47,
        w * 0.3 - 6,
        26,
        vgrad([
          [0, "#d6ebf2"],
          [1, "#a8cfe0"],
        ]),
      );
  }
  // sign board under the roofline
  b +=
    rrect(x + w / 2 - 30, y - h + 8, 60, 26, 6, P.ivory) +
    rrect(x + w / 2 - 30, y - h + 31, 60, 3, 2, shade(wall, 0.2)) +
    tr(x + w / 2, y - h + 21, art, 1.1);
  // display window and door
  b +=
    rect(x + 8, y - 74, w * 0.55, 60, "#f7f1e6") +
    rect(
      x + 12,
      y - 70,
      w * 0.55 - 8,
      52,
      vgrad([
        [0, "#d6ebf2"],
        [1, "#a8cfe0"],
      ]),
    );
  b += path(
    `M${x + 12} ${y - 18} L${x + 12 + w * 0.2} ${y - 70} H${x + 12 + w * 0.3} L${x + 12 + w * 0.1} ${y - 18}Z`,
    "#ffffff",
    'opacity=".3"',
  );
  b +=
    rect(x + w * 0.7, y - 62, 28, 62, "#f7f1e6") +
    rect(x + w * 0.7 + 3, y - 59, 22, 59, P.navy) +
    circle(x + w * 0.7 + 20, y - 30, 1.8, P.goldLight);
  // small awning, too short to shade the walk
  const n = 6;
  for (let i = 0; i < n; i++) {
    const sx = x - 4 + ((w + 8) / n) * i;
    b += path(
      `M${sx} ${y - 92} h${(w + 8) / n} v12 a${(w + 8) / n / 2} 5 0 0 1 ${-(w + 8) / n} 0Z`,
      i % 2 ? "#fbf6ec" : awning,
    );
  }
  return b;
}

/** Wavy heat-shimmer lines rising from the pavement. */
function shimmer(x, y, n, seed) {
  let d = "";
  for (let i = 0; i < n; i++) {
    const px = x + i * 92 + ((i * seed) % 23);
    const py = y - ((i * 7 + seed) % 12);
    d += `M${px} ${py} q5 -6 0 -12 q-5 -6 0 -12 q5 -6 0 -12`;
  }
  return stroke(d, "#fff8e6", 1.6, 'opacity=".55"');
}

/** Picture signs (person units of the sign board). */
const ART = {
  cup:
    path("M-7 -6 h14 l-2 13 h-10Z", P.coral) +
    stroke("M7 -3 q6 0 5 5 q-1 4 -6 3", P.coral, 2) +
    stroke("M-3 -9 q2 -3 0 -6M2 -9 q2 -3 0 -6", "#9aa7b4", 1.4),
  bread: tr(0, 2, loaf(0.75), 1),
  flower:
    [0, 72, 144, 216, 288]
      .map((a) =>
        circle(
          Math.cos((a * Math.PI) / 180) * 5,
          Math.sin((a * Math.PI) / 180) * 5 - 1,
          4,
          P.coral,
        ),
      )
      .join("") + circle(0, -1, 3, P.gold),
  shoe:
    path("M-12 4 h22 q4 0 4 -4 q-2 -3 -8 -3 l-6 -6 h-10Z", P.teal) +
    rect(-12, 3, 26, 3, shade(P.teal, 0.3)),
};

/** Paper notebook held at a hand (person units). */
const notebook =
  rrect(-10, -14, 20, 26, 2, "#ffffff") +
  rect(-10, -14, 20, 4, P.coral) +
  stroke("M-6 -4h12M-6 1h12M-6 6h9", "#9aa7b4", 1.2);

export default {
  file: "cov-trees-on-main-street.svg",
  w: 640,
  h: 400,
  title:
    "A hot summer afternoon on Main Street. A row of small shops faces a wide sidewalk with no trees and no shade, and heat rises from the pavement. A store owner stands in her doorway, an older man shields his eyes from the sun, and a student takes notes. At the corner, a sign points down Oak Street, where big trees shade the sidewalk.",
  draw() {
    let s = sky(640, WALK, "day");
    s += sun(320, 44, 30);
    // far buildings behind the shops
    s +=
      rect(0, 140, 450, 60, haze("#d9c4a6", 0.45)) +
      rect(60, 118, 90, 30, haze("#d9c4a6", 0.45)) +
      rect(250, 126, 120, 20, haze("#c9b29a", 0.45));
    // Main Street shops
    s += shop(-6, 112, 170, { wall: "#e8b9a0", awning: P.coral, art: ART.cup });
    s += shop(106, 104, 186, { wall: "#f1e4cf", awning: P.teal, art: ART.bread });
    s += shop(210, 112, 166, { wall: "#cfe0d8", awning: P.gold, art: ART.flower });
    s += shop(322, 108, 178, { wall: "#e9cf9c", awning: P.blue, art: ART.shoe });

    // Oak Street, turning off to the right: a leafy side street in shade
    s += path("M430 300 L640 214 V300Z", mix(P.grassLight, P.sky, 0.25));
    s += path(`M436 ${WALK} L640 226 V262 L520 ${WALK}Z`, "#c9c3b8");
    s += path(`M520 ${WALK} L640 262 V${WALK}Z`, P.road);
    s += path(`M436 ${WALK} L640 226 V262 L520 ${WALK}Z`, "#2f4858", 'opacity=".28"');
    s += tree(636, 232, 0.5, { seed: 4, tone: haze(P.leaf, 0.2) });
    s += tree(572, 252, 0.68, { seed: 2, tone: haze(P.leaf, 0.1) });
    s += tree(508, 280, 0.86, { seed: 7 });
    s += ellipse(504, 290, 70, 12, "#1c2f4a", 'opacity=".14"');
    s += rect(430, 150, 8, 150, shade("#e9cf9c", 0.2));

    // Main Street sidewalk (bright, bare) and the road edge
    s += rect(
      0,
      WALK,
      640,
      CURB - WALK,
      vgrad([
        [0, "#f0e9dc"],
        [1, "#ddd5c5"],
      ]),
    );
    let joints = "";
    for (let x = 40; x < 700; x += 80) joints += `M${x} ${WALK} L${x - 40} ${CURB}`;
    s += stroke(joints + `M0 ${WALK + 34}H640`, "#bfb6a5", 1.2, 'opacity=".6"');
    s +=
      rect(0, CURB, 640, 8, "#cfc8ba") +
      rect(
        0,
        CURB + 8,
        640,
        20,
        vgrad([
          [0, "#6a7078"],
          [1, P.road],
        ]),
      );
    s += shimmer(30, 362, 7, 5) + shimmer(76, 334, 6, 11);

    // street sign at the corner: Main St and Oak St
    s += g(
      contact(450, 330, 10, 2.5, 0.22) +
        rect(447, 200, 6, 130, "#5d6772") +
        circle(450, 198, 4, "#5d6772"),
    );
    s += tag(450, 214, "Main St", { size: 11, fill: P.green, ink: P.white, r: 3, pad: 6 });
    s += tag(472, 234, "Oak St", {
      size: 11,
      fill: P.green,
      ink: P.white,
      r: 3,
      pad: 6,
      anchor: "start",
    });

    // store owner in her doorway with a broom
    s += person(402, 304, 148, {
      age: "adult",
      skin: SKIN[4],
      hair: HAIR[0],
      hairStyle: "bun",
      top: P.coral,
      bottom: "#3e4a5c",
      apron: "#fbf6ec",
      pose: "hold",
      facing: -1,
      mouth: "flat",
      item: line(0, -30, 4, 46, P.woodDark, 2.6) + path("M-4 44 h16 l4 12 h-24Z", "#d4a64f"),
    });
    // older man shading his eyes, walking in the sun
    s += person(150, 352, 152, {
      age: "elder",
      skin: SKIN[1],
      hair: HAIR[5],
      hairStyle: "bald",
      top: P.blue,
      bottom: "#6b7480",
      pose: "think",
      facing: 1,
      mouth: "flat",
      glasses: true,
    });
    s += ellipse(150, 352, 34, 6, "#1c2f4a", 'opacity=".2"');
    // middle-school student taking notes for the town newspaper
    s += person(300, 368, 136, {
      age: "adult",
      skin: SKIN[2],
      hair: HAIR[1],
      hairStyle: "curly",
      top: P.teal,
      bottom: P.navy,
      pose: "read",
      facing: -1,
      sleeve: "short",
      item: notebook,
      backpack: P.gold,
    });
    return s;
  },
};
