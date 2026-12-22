import {
  circle,
  ellipse,
  g,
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
import { wallClock } from "../lib/e.mjs";
import { cam, handAt, lightPatch, room } from "../lib/f.mjs";

// Cover for "Making trail mix for the class": three students mix trail mix at a classroom table. One pours a
// measuring cup of cereal into a big bowl, one reads the recipe card, one scoops seeds. Jars of cereal, dried
// apple rings and seeds stand on the table. No amounts, cup counts or serving numbers are shown.

const tableY = 296;
const fx = (n) => n.toFixed(1);
const CEREAL = "#e2b25c";
const APPLE = "#e6c27a";
const SEED = "#7d6a4f";

/** Scatter of small pieces inside an area: kind = cereal | apple | seed. */
const bits = (cx, cy, rx, ry, n, kind, seed) => {
  const R = rng(seed);
  let s = "";
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2;
    const r = Math.sqrt(R());
    const x = cx + Math.cos(a) * rx * r;
    const y = cy + Math.sin(a) * ry * r;
    if (kind === "cereal")
      s +=
        circle(x, y, 3.4, i % 3 ? CEREAL : light(CEREAL, 0.2)) +
        circle(x, y, 1.2, shade(CEREAL, 0.35));
    else if (kind === "apple")
      s +=
        ellipse(x, y, 4.4, 3, i % 2 ? APPLE : "#f0d49a") +
        ellipse(x, y, 1.5, 1, "#c98f4a") +
        path(
          `M${fx(x - 4.4)} ${fx(y)} a4.4 3 0 0 1 3 -2.6`,
          "none",
          `stroke="${P.red}" stroke-width="1.2" opacity=".7"`,
        );
    else
      s +=
        ellipse(
          x,
          y,
          2.6,
          1.5,
          i % 2 ? SEED : "#5f4f3a",
          `transform="rotate(${Math.round(R() * 180)} ${fx(x)} ${fx(y)})"`,
        ) + ellipse(x - 0.6, y - 0.4, 1, 0.5, "#d9cdb4", 'opacity=".7"');
  }
  return s;
};

/** Clear storage jar with a coloured lid, filled with pieces; bottom centre at (x, y). */
const jar = (x, y, w, h, kind, lid, seed) => {
  let s = ellipse(x, y, w * 0.6, 4, "#1c2f4a", 'opacity=".16"');
  s += rrect(x - w / 2, y - h, w, h, 8, "#e9f4f7", 'opacity=".9"');
  s += `<g>${rrect(x - w / 2 + 3, y - h * 0.82, w - 6, h * 0.82 - 3, 6, kind === "seed" ? "#a08b6a" : kind === "apple" ? "#efd8a4" : "#efcf8c")}${bits(x, y - h * 0.42, w * 0.38, h * 0.36, kind === "seed" ? 30 : 16, kind, seed)}</g>`;
  s +=
    rrect(x - w / 2 - 2, y - h - 10, w + 4, 12, 4, lid) +
    rect(x - w / 2 - 2, y - h - 10, w + 4, 3, light(lid, 0.3));
  s += rect(x - w / 2 + 5, y - h + 6, 4, h - 16, "#ffffff", 'opacity=".6"');
  return g(s);
};

/** Big mixing bowl with mixed trail mix; bottom centre at (x, y). */
const bowl = (x, y, k = 0.9) =>
  `<g transform="translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})">${bowlBody(x, y)}</g>`;
const bowlBody = (x, y) => {
  let s = ellipse(x, y, 76, 7, "#1c2f4a", 'opacity=".18"');
  s += path(
    `M${x - 84} ${y - 54} Q${x - 80} ${y} ${x - 30} ${y} H${x + 30} Q${x + 80} ${y} ${x + 84} ${y - 54}Z`,
    vgrad([
      [0, P.teal],
      [1, shade(P.teal, 0.25)],
    ]),
  );
  s += path(
    `M${x + 20} ${y - 54} H${x + 84} Q${x + 80} ${y} ${x + 30} ${y} H${x + 14}Z`,
    shade(P.teal, 0.2),
    'opacity=".5"',
  );
  s += ellipse(x, y - 54, 84, 14, light(P.teal, 0.25)) + ellipse(x, y - 53, 78, 11, "#e2c48e");
  s +=
    bits(x - 26, y - 54, 34, 7, 12, "cereal", 3) +
    bits(x + 28, y - 54, 34, 7, 9, "apple", 5) +
    bits(x, y - 52, 60, 8, 22, "seed", 7);
  s += path(
    `M${x - 74} ${y - 46} Q${x - 70} ${y - 16} ${x - 44} ${y - 8}`,
    "none",
    `stroke="#ffffff" stroke-width="4" opacity=".3"`,
  );
  return g(s);
};

/** A metal measuring cup held at the hand, tipped to pour to the right. */
const pourCup = `<g transform="scale(.72) rotate(118)">${path("M-12 -26 H12 L10 0 H-10Z", "#c9d2d9")}${rect(-12, -28, 24, 4, "#e4e9ed")}${rect(-8, -22, 3, 18, "#ffffff", 'opacity=".6"')}${rect(-24, -14, 14, 5, "#aeb9c2")}</g>`;

/** A small metal scoop full of seeds, held level. */
const scoop = `<g transform="scale(.7)">${rect(-20, -6, 14, 4, "#aeb9c2")}${path("M-6 -10 H16 Q18 2 6 4 H-4 Q-8 2 -6 -10Z", "#c9d2d9")}${ellipse(5, -10, 11, 3, SEED)}${circle(1, -12, 1.4, "#5f4f3a")}${circle(8, -12, 1.4, "#5f4f3a")}</g>`;

/** Recipe card held up with both hands: a picture strip and lines, no readable amounts. */
const recipeCard = `<g transform="translate(-4 -8) scale(.62)">${rrect(-26, -22, 52, 40, 4, "#fffdf7")}${rect(-26, -22, 52, 9, P.coral)}${circle(-16, -2, 3.4, CEREAL)}${circle(-16, 6, 3.4, APPLE)}${circle(-16, 14, 3, SEED)}${stroke("M-9 -2h26M-9 6h22M-9 14h24", "#9fb3c4", 2)}</g>`;

const pourer = { pose: "hold", facing: 1, age: "adult" };
const pH = handAt(198, 326, 170, pourer);
const reader = { pose: "read", facing: 1, age: "adult" };
const scooper = { pose: "hold", facing: -1, age: "adult" };

export default {
  file: "cov-trail-mix-ratios.svg",
  w: 640,
  h: 400,
  title:
    "Three students make trail mix at a classroom table. One pours a cup of cereal into a big bowl, one reads a recipe card, and one scoops seeds. Jars of cereal, dried apples and seeds stand on the table.",
  draw: () =>
    cam(
      320,
      250,
      1.06,
      room(640, 400, 340, { wall: "#f1e4cf" }) +
        wallWindow(40, 52, 124, 108, { view: "day" }) +
        lightPatch(
          [
            [40, 172],
            [164, 172],
            [240, 340],
            [80, 340],
          ],
          0.12,
        ) +
        wallClock(548, 70, 22, { hr: 1, min: 15 }) +
        // a cork board with pinned papers
        rrect(250, 50, 180, 100, 6, "#c99c69") +
        rrect(256, 56, 168, 88, 4, "#d9b384") +
        rect(268, 66, 40, 50, "#fffdf7", 'transform="rotate(-4 288 90)"') +
        rect(320, 70, 44, 40, "#e3f0f2") +
        rect(374, 64, 36, 56, "#f6e3b8", 'transform="rotate(5 392 92)"') +
        circle(288, 68, 3, P.coral) +
        circle(342, 72, 3, P.teal) +
        circle(392, 66, 3, P.gold) +
        // students behind the table
        person(198, 326, 170, {
          ...pourer,
          skin: SKIN[3],
          hair: HAIR[0],
          hairStyle: "short",
          top: P.blue,
          bottom: P.navy,
          apron: "#f4efe6",
          item: pourCup,
        }) +
        person(336, 322, 166, {
          ...reader,
          skin: SKIN[0],
          hair: HAIR[4],
          hairStyle: "long",
          top: P.green,
          bottom: "#3e4a5c",
          apron: "#f4efe6",
          item: recipeCard,
        }) +
        person(484, 326, 172, {
          ...scooper,
          skin: SKIN[4],
          hair: HAIR[0],
          hairStyle: "puffs",
          top: P.coral,
          bottom: P.navy,
          apron: "#f4efe6",
          item: scoop,
        }) +
        // table
        rect(
          20,
          tableY + 10,
          600,
          120,
          vgrad([
            [0, P.wood],
            [1, P.woodDark],
          ]),
        ) +
        rect(20, tableY + 10, 600, 8, shade(P.wood, 0.3), 'opacity=".5"') +
        rrect(14, tableY, 612, 14, 4, P.wood) +
        rect(14, tableY, 612, 3, light(P.wood, 0.3)) +
        // the falling cereal from the cup into the bowl
        bits(pH[0] + 30, pH[1] + 26, 6, 12, 6, "cereal", 11) +
        bowl(300, tableY + 2) +
        jar(84, tableY + 2, 56, 70, "cereal", P.gold, 2) +
        jar(470, tableY + 2, 50, 62, "apple", P.coral, 4) +
        jar(560, tableY + 2, 46, 56, "seed", P.green, 6) +
        // measuring cups resting by the bowl
        path(`M150 ${tableY + 2} L146 ${tableY - 18} H170 L166 ${tableY + 2}Z`, "#c9d2d9") +
        rect(170, tableY - 14, 14, 4, "#aeb9c2") +
        ellipse(158, tableY - 18, 12, 3, "#e4e9ed"),
    ),
};
