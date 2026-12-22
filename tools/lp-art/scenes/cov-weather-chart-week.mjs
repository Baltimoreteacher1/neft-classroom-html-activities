import {
  circle,
  cloud,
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
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { icon, rug } from "../lib/a.mjs";
import { pottedPlant } from "../lib/b.mjs";
import { lightShaft, room, wallClock } from "../lib/e.mjs";
import { handAt } from "../lib/f.mjs";

// Weather time in class. Ms. Rivera points at a big wall weather chart: five day columns, each with an empty pocket
// for a weather picture and an empty thermometer. Zara holds a fan of weather picture cards (sun, cloud, rain, wind)
// that are not yet in any pocket, and Diego, in his red cap, points at the thermometer outside the window. Nothing on
// the chart says which weather or temperature any day had.
const FLOOR = 240;

const RIVERA = {
  age: "adult",
  skin: SKIN[2],
  hair: HAIR[1],
  hairStyle: "long",
  top: P.blue,
  bottom: P.navy,
  shoes: "#3a2b22",
};
const ZARA = {
  skin: SKIN[4],
  hair: HAIR[0],
  hairStyle: "braid",
  top: P.coral,
  bottom: P.navy,
  sleeve: "short",
};
const DIEGO = { skin: SKIN[2], hair: P.red, hairStyle: "cap", top: P.green, bottom: "#3e4a5c" };

/** A small weather picture card (local units, centred at 0,0). */
function weatherCard(kind, s = 1) {
  let b = rrect(-15, -19, 30, 38, 3, "#ffffff") + rect(-15, 13, 30, 6, "#eef2f4");
  if (kind === "sun") b += icon("sun", 0, -3, 11);
  if (kind === "cloud") b += cloud(0, 2, 0.2, { tone: "#cfd8df" });
  if (kind === "rain")
    b +=
      cloud(0, -2, 0.18, { tone: "#aebbc6" }) +
      stroke("M-6 6l-2 6M0 6l-2 6M6 6l-2 6", P.water, 1.8);
  if (kind === "wind")
    b += stroke("M-10 -8h14q6 0 6 -5M-12 -1h20q6 0 6 5M-9 6h10", "#6b8aa0", 2.2, 'fill="none"');
  return tr(0, 0, b, s);
}

/** The class weather chart on the wall: 5 day columns, pockets and thermometers all empty. */
function weatherChart(x, y, w, h) {
  let b = rect(x + 4, y + 6, w, h, "#1c2f4a", 'opacity=".12"');
  b += rect(x, y, w, h, "#fbf6ec") + rect(x, y, w, 20, P.teal);
  b += tr(x + 22, y + 10, icon("sun", 0, 0, 8)) + cloud(x + w - 26, y + 12, 0.16);
  const cw = (w - 20) / 5;
  const dayCols = [P.coral, P.gold, P.green, P.blue, P.orange];
  for (let i = 0; i < 5; i++) {
    const cx = x + 10 + cw * i + cw / 2;
    b += rrect(cx - cw / 2 + 3, y + 28, cw - 6, 10, 3, dayCols[i]);
    // empty clear pocket for the weather card
    b +=
      rrect(cx - 16, y + 46, 32, 40, 3, "#e9f1f4") +
      rect(cx - 16, y + 70, 32, 16, "#d4e3ea", 'opacity=".8"');
    // empty paper thermometer, no reading coloured in
    b +=
      rrect(cx - 4, y + 96, 8, 40, 4, "#ffffff", `stroke="#b8c3cb" stroke-width="1.2"`) +
      circle(cx, y + 140, 6.5, "#ffffff", `stroke="#b8c3cb" stroke-width="1.2"`);
    b += stroke(
      `M${cx + 5} ${y + 102}h3M${cx + 5} ${y + 110}h3M${cx + 5} ${y + 118}h3M${cx + 5} ${y + 126}h3`,
      "#9aa7b4",
      1,
    );
  }
  return g(b);
}

/** A window with a thermometer fixed to the frame outside; view is a bright, partly cloudy sky. */
function window(x, y, w, h) {
  let b = rect(x - 8, y - 8, w + 16, h + 16, P.ivory);
  b += rect(
    x,
    y,
    w,
    h,
    vgrad([
      [0, P.skyTop],
      [1, P.skyLow],
    ]),
  );
  b += cloud(x + 46, y + 40, 0.42) + cloud(x + w - 30, y + 76, 0.32, { tone: "#eef3f6" });
  b += path(
    `M${x} ${y + h} C${x + 40} ${y + h - 34} ${x + 90} ${y + h - 20} ${x + w} ${y + h - 30} V${y + h}Z`,
    P.grass,
  );
  b += circle(x + 40, y + h - 26, 16, P.leaf) + circle(x + 56, y + h - 32, 14, P.leafLight);
  b += path(
    `M${x} ${y + h} L${x + w * 0.3} ${y} L${x + w * 0.42} ${y} L${x + w * 0.12} ${y + h}Z`,
    "#ffffff",
    'opacity=".2"',
  );
  b += line(x + w / 2, y, x + w / 2, y + h, P.ivory, 6);
  // thermometer on the outside of the frame
  const tx = x + w / 2 + 18;
  b += rrect(tx - 7, y + 30, 14, 80, 5, "#f4f2ee") + rrect(tx - 2.5, y + 38, 5, 60, 2.5, "#e1e6ea");
  b += rrect(tx - 2.5, y + 70, 5, 30, 2.5, P.red) + circle(tx, y + 102, 5, P.red);
  b += stroke(
    `M${tx + 4} ${y + 44}h2M${tx + 4} ${y + 54}h2M${tx + 4} ${y + 64}h2M${tx + 4} ${y + 74}h2M${tx + 4} ${y + 84}h2`,
    "#7f8994",
    1,
  );
  b += rect(x - 12, y + h + 6, w + 24, 8, shade(P.ivory, 0.12));
  return g(b);
}

export default {
  file: "cov-weather-chart-week.svg",
  w: 640,
  h: 400,
  title:
    "Weather time in class. Ms. Rivera points at a big weather chart with a column for each day. Zara holds weather picture cards, and Diego points at a thermometer outside the window.",
  draw() {
    const zH = handAt(318, 380, 136, { pose: "hold", age: "child", facing: -1 });
    return (
      room(640, 400, FLOOR) +
      window(450, 58, 160, 150) +
      lightShaft(
        [
          [442, 222],
          [618, 222],
          [560, 400],
          [300, 400],
        ],
        0.26,
      ) +
      weatherChart(150, 44, 262, 164) +
      wallClock(110, 52, 15) +
      // low cubbies along the wall
      rect(0, FLOOR - 52, 96, 52, P.woodLight) +
      rect(6, FLOOR - 46, 40, 40, shade(P.woodLight, 0.3)) +
      rect(50, FLOOR - 46, 40, 40, shade(P.woodLight, 0.3)) +
      rrect(12, FLOOR - 34, 28, 28, 4, P.teal) +
      rrect(56, FLOOR - 30, 28, 24, 4, P.gold) +
      pottedPlant(36, FLOOR - 52, 0.55, { pot: P.coral }) +
      rug(330, 372, 150, 26) +
      // Ms. Rivera at the chart
      person(104, 366, 196, { ...RIVERA, pose: "reach", facing: 1, mouth: "open" }) +
      // Zara with the weather cards
      person(318, 380, 136, { ...ZARA, pose: "hold", facing: -1, mouth: "smile" }) +
      tr(
        zH[0] - 10,
        zH[1] - 8,
        [
          ["wind", -30, -24],
          ["rain", -10, -8],
          ["cloud", 10, 8],
          ["sun", 30, 24],
        ]
          .map(
            ([k, a, dx]) =>
              `<g transform="translate(${dx} 0) rotate(${a} 0 22)">${weatherCard(k, 0.95)}</g>`,
          )
          .join(""),
      ) +
      // Diego points at the thermometer
      person(506, 384, 140, { ...DIEGO, pose: "reach", facing: 1, mouth: "open" }) +
      contact(420, 392, 1, 1, 0)
    );
  },
};
