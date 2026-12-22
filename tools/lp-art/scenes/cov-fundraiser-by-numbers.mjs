import {
  circle,
  contact,
  ellipse,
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
  table,
  tr,
  wallWindow,
} from "../../../access-practice-lab/src/art/kit.js";
import {
  chairBack,
  lightShaft,
  plantPot,
  room,
  schoolDesk,
  seatedBack,
  wallClock,
} from "../lib/e.mjs";

// A seventh-grade class meeting about a fundraiser. Priya, the class representative, stands at the board and points
// to two marker sketches: a potted seedling on one side and a soapy car on the other. On a small table in front sit
// the props for both ideas: a tray of young seedlings and a bucket with sponges. Mr. Haddad listens at his desk.
// Students sit at their desks, seen from the back; one raises a hand. No numbers anywhere.

/** Whiteboard with two marker sketches split by a line: a seedling in a pot and a car with bubbles. */
const board = (x, y, w, h) => {
  let b = rect(x - 4, y + 6, w + 14, h + 14, "#1c2f4a", 'opacity=".12"');
  b += rrect(x - 7, y - 7, w + 14, h + 14, 4, "#a9b2bb") + rect(x - 7, y + h, w + 14, 7, "#8d97a1");
  b += rect(x, y, w, h, "#fbfcfd");
  b += path(
    `M${x + w * 0.6} ${y} H${x + w * 0.72} L${x + w * 0.5} ${y + h} H${x + w * 0.38}Z`,
    "#eef3f6",
    'opacity=".8"',
  );
  b += rrect(x + 16, y + h + 7, w - 32, 5, 2, "#7f8994");
  b +=
    rrect(x + 30, y + h + 3, 16, 4, 2, P.teal) +
    rrect(x + 52, y + h + 3, 16, 4, 2, P.coral) +
    rrect(x + 74, y + h + 3, 16, 4, 2, P.blue);
  // divider
  b += stroke(`M${x + w / 2} ${y + 16} V${y + h - 14}`, "#8a96a3", 2.4, 'stroke-dasharray="7 6"');
  // LEFT: seedling in a pot (green marker + brown marker)
  const px = x + w * 0.25;
  const py = y + h * 0.78;
  b += stroke(
    `M${px - 26} ${py - 34} L${px - 20} ${py} H${px + 20} L${px + 26} ${py - 34}Z M${px - 30} ${py - 34} H${px + 30}`,
    "#b5583f",
    3.4,
    'stroke-linejoin="round"',
  );
  b += stroke(`M${px} ${py - 36} Q${px - 3} ${py - 62} ${px + 2} ${py - 84}`, "#3f8a52", 3.4);
  b += stroke(
    `M${px} ${py - 54} Q${px - 24} ${py - 70} ${px - 30} ${py - 58} Q${px - 18} ${py - 50} ${px} ${py - 54}Z`,
    "#3f8a52",
    3,
  );
  b += stroke(
    `M${px + 1} ${py - 66} Q${px + 26} ${py - 84} ${px + 32} ${py - 70} Q${px + 18} ${py - 60} ${px + 1} ${py - 66}Z`,
    "#3f8a52",
    3,
  );
  b += stroke(
    `M${px + 2} ${py - 84} Q${px - 10} ${py - 98} ${px - 4} ${py - 104} Q${px + 8} ${py - 96} ${px + 2} ${py - 84}Z`,
    "#3f8a52",
    3,
  );
  // RIGHT: car with bubbles (blue marker)
  const cx = x + w * 0.75;
  const cy = y + h * 0.74;
  b += stroke(
    `M${cx - 48} ${cy} V${cy - 16} Q${cx - 46} ${cy - 22} ${cx - 34} ${cy - 22} L${cx - 22} ${cy - 40} H${cx + 16} L${cx + 30} ${cy - 22} Q${cx + 46} ${cy - 22} ${cx + 48} ${cy - 14} V${cy} Z M${cx - 2} ${cy - 40} V${cy - 22}`,
    "#2f6fb4",
    3.2,
    'stroke-linejoin="round"',
  );
  b +=
    circle(cx - 26, cy + 2, 9, "#fbfcfd", `stroke="#2f6fb4" stroke-width="3.2"`) +
    circle(cx + 26, cy + 2, 9, "#fbfcfd", `stroke="#2f6fb4" stroke-width="3.2"`);
  for (const [bx, by, r] of [
    [-30, -56, 8],
    [-14, -66, 6],
    [4, -58, 9],
    [22, -70, 6],
    [36, -54, 7],
    [-44, -42, 5],
  ])
    b += circle(cx + bx, cy + by, r, "none", `stroke="#4c9fc4" stroke-width="2.4"`);
  return g(b);
};

/** A cork notice board with pinned papers (no words). */
const corkBoard = (x, y, w, h) => {
  let b = rrect(x - 5, y - 5, w + 10, h + 10, 3, P.woodDark) + rect(x, y, w, h, "#d6ae7b");
  const papers = [
    [x + 10, y + 10, 34, 42, "#fbf6ec", -4],
    [x + 52, y + 14, 38, 30, "#f3cd6f", 3],
    [x + 18, y + 58, 40, 30, "#cfe6f2", 2],
    [x + 64, y + 52, 30, 40, "#f7d7c8", -3],
  ];
  for (const [px, py, pw, ph, c, r] of papers)
    b += `<g transform="rotate(${r} ${px + pw / 2} ${py + ph / 2})">${rect(px, py, pw, ph, c)}${stroke(`M${px + 5} ${py + 9}h${pw - 12}M${px + 5} ${py + 15}h${pw - 16}M${px + 5} ${py + 21}h${pw - 10}`, "#a9b3bd", 1.4)}${circle(px + pw / 2, py + 3, 2.4, P.coral)}</g>`;
  return g(b);
};

/** A tray of young seedlings in small square pots (top of tray at y). */
const seedlingTray = (x, y, w) => {
  let b = rect(x, y, w, 12, "#3e4a5c") + rect(x, y, w, 3, "#56657a");
  const n = 5;
  for (let i = 0; i < n; i++) {
    const sx = x + 8 + i * ((w - 16) / (n - 1));
    b +=
      rrect(sx - 7, y - 10, 14, 12, 2, "#c8704f") +
      rect(sx - 7, y - 10, 14, 3, light("#c8704f", 0.2));
    const lean = (i % 2 ? 1 : -1) * 2;
    b += stroke(`M${sx} ${y - 10} Q${sx + lean} ${y - 20} ${sx} ${y - 27}`, P.leafDark, 2);
    b += path(
      `M${sx} ${y - 22} Q${sx - 12} ${y - 30} ${sx - 14} ${y - 22} Q${sx - 7} ${y - 18} ${sx} ${y - 22}Z`,
      P.leaf,
    );
    b += path(
      `M${sx} ${y - 25} Q${sx + 12} ${y - 34} ${sx + 15} ${y - 26} Q${sx + 7} ${y - 21} ${sx} ${y - 25}Z`,
      P.leafLight,
    );
  }
  return g(b);
};

/** A bucket full of soapy water with sponges on the rim; ground at y. */
const bucket = (x, y, s = 1) => {
  let b = contact(0, 0, 26, 4, 0.2);
  b +=
    path("M-22 -44 L22 -44 L17 0 L-17 0Z", P.blue) +
    path("M4 -44 L22 -44 L17 0 L6 0Z", shade(P.blue, 0.2), 'opacity=".7"');
  b += rect(-22, -30, 44, 4, light(P.blue, 0.25), 'opacity=".7"');
  b += ellipse(0, -44, 22, 5, shade(P.blue, 0.3)) + ellipse(0, -45, 19, 3.6, "#cfe9f2");
  for (const [bx, by, r] of [
    [-12, -50, 5],
    [-4, -54, 6],
    [6, -51, 5],
    [13, -55, 4],
    [0, -60, 3.5],
  ])
    b +=
      circle(bx, by, r, "#ffffff", 'opacity=".9"') +
      circle(bx - r * 0.3, by - r * 0.3, r * 0.3, "#dff2f8");
  b += stroke("M-22 -44 Q0 -78 22 -44", "#5d6772", 2.2, 'fill="none"');
  return tr(x, y, b, s);
};
const sponge = (x, y, c = P.goldLight, r = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${r})">${rrect(-12, -8, 24, 10, 3, c)}${rrect(-12, -8, 24, 3, 2, shade(c, 0.1))}${circle(-5, -2, 1.2, shade(c, 0.25))}${circle(4, -4, 1, shade(c, 0.25))}${circle(7, -1, 1.2, shade(c, 0.25))}</g>`;
const soapBottle = (x, y) =>
  g(
    rrect(x - 7, y - 26, 14, 26, 4, P.tealLight) +
      rect(x - 3, y - 32, 6, 7, "#e9eef2") +
      rect(x + 1, y - 34, 7, 3, "#e9eef2") +
      rect(x - 4, y - 18, 8, 8, "#fbf6ec") +
      rect(x + 2, y - 26, 4, 26, shade(P.tealLight, 0.2), 'opacity=".6"'),
  );

/** Mug on a desk. */
const mug = (x, y) =>
  g(
    rrect(x - 7, y - 14, 14, 14, 2, P.coral) +
      stroke(`M${x + 7} ${y - 11} q7 0 7 5 q0 5 -7 5`, P.coral, 2.4, 'fill="none"') +
      ellipse(x, y - 14, 7, 1.6, "#6b452b"),
  );

const FLOOR = 262;
const seat = (x, y, s, st, chair, hand = false) => {
  let arm = "";
  if (hand) {
    // a raised hand drawn in the seated student's own colours (back view)
    arm = stroke("M20 -80 Q30 -118 26 -158", st.top, 10) + circle(26, -162, 6.2, st.skin);
  }
  return tr(
    x,
    y,
    schoolDesk(-60, -18, 120) +
      seatedBack(0, -26, 168, st) +
      arm +
      chairBack(0, 12, { color: chair }),
    s,
  );
};

export default {
  file: "cov-fundraiser-by-numbers.svg",
  w: 640,
  h: 400,
  title:
    "A class meeting about a fundraiser. A student points to a whiteboard with a drawing of a potted plant and a drawing of a car with soap bubbles. A tray of seedlings and a bucket with sponges sit on a table in front. The teacher listens at his desk, and the class watches from their seats.",
  draw: () =>
    room(640, 400, FLOOR, { wall: "#efe3cc" }) +
    wallWindow(30, 52, 84, 108, { view: "day", curtain: "#e9c27a" }) +
    lightShaft(
      [
        [30, 168],
        [114, 168],
        [240, FLOOR],
        [70, FLOOR],
      ],
      0.16,
    ) +
    board(196, 44, 250, 146) +
    corkBoard(492, 58, 104, 98) +
    wallClock(150, 38, 15, { hr: 10, min: 15 }) +
    // Mr. Haddad behind his desk at the right
    person(560, FLOOR - 2, 172, {
      pose: "stand",
      age: "adult",
      facing: -1,
      skin: SKIN[2],
      hair: HAIR[0],
      hairStyle: "short",
      beard: true,
      glasses: true,
      top: "#e9eef2",
      coat: "#2f6b7a",
      bottom: "#3e4a5c",
      mouth: "smile",
    }) +
    g(
      rect(506, FLOOR - 66, 120, 64, P.woodDark) +
        rect(500, FLOOR - 72, 132, 9, P.wood) +
        rect(500, FLOOR - 63, 132, 3, shade(P.wood, 0.3)) +
        rect(520, FLOOR - 52, 92, 2, shade(P.woodDark, 0.25)) +
        contact(566, FLOOR, 70, 5, 0.2),
    ) +
    mug(526, FLOOR - 72) +
    g(rect(578, FLOOR - 80, 34, 8, "#fbf6ec") + rect(580, FLOOR - 86, 30, 6, "#cfe6f2")) +
    // Priya at the board, pointing at it
    person(170, FLOOR + 4, 150, {
      pose: "point",
      age: "adult",
      facing: 1,
      skin: SKIN[2],
      hair: HAIR[0],
      hairStyle: "long",
      top: P.teal,
      bottom: "#2f4858",
      mouth: "open",
      scarf: P.goldLight,
    }) +
    // the display table with both fundraiser props
    table(326, FLOOR + 12, 172, 46, { color: P.wood, cloth: "#f4efe3" }) +
    seedlingTray(336, FLOOR - 54, 86) +
    bucket(456, FLOOR - 42, 0.8) +
    sponge(424, FLOOR - 44, P.goldLight, -6) +
    soapBottle(490, FLOOR - 43) +
    plantPot(616, FLOOR + 4, 0.6, { sprout: true }) +
    // students, back row then front row
    seat(214, 318, 0.8, { skin: SKIN[0], hair: HAIR[3], hairStyle: "bun", top: P.gold }, P.teal) +
    seat(
      540,
      318,
      0.8,
      { skin: SKIN[5], hair: HAIR[0], hairStyle: "short", top: P.coral },
      P.gold,
      true,
    ) +
    seat(
      96,
      384,
      1.06,
      { skin: SKIN[4], hair: HAIR[0], hairStyle: "puffs", top: P.blue },
      P.coral,
    ) +
    seat(
      292,
      384,
      1.06,
      { skin: SKIN[3], hair: "#2f4858", hairStyle: "hijab", top: P.green },
      P.gold,
    ) +
    seat(
      470,
      384,
      1.06,
      { skin: SKIN[1], hair: HAIR[2], hairStyle: "curly", top: P.orange },
      P.teal,
    ),
};
