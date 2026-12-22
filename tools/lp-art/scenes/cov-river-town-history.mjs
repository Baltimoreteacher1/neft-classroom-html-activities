import {
  circle,
  cloud,
  contact,
  duck,
  ellipse,
  g,
  HAIR,
  haze,
  hills,
  light,
  P,
  path,
  person,
  rect,
  rng,
  rrect,
  SKIN,
  shade,
  sky,
  stroke,
  tree,
  tuft,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";

// Cover for "How a river town grew": Ms. Petrova walks a riverside path with Aiyana and Kwame and points across
// the Silver River to the town. An old stone railroad bridge crosses the river upstream, a train on it; the town
// climbs the far bank and a road runs over the hills. No maps, dates or population numbers appear.

const fx = (n) => n.toFixed(1);

/** Old stone arch bridge spanning x0..x1 with its deck at y; piers stand in the water to wy. */
const bridge = (x0, x1, y, wy) => {
  const stone = "#b9a68c";
  const n = 4;
  const sw = (x1 - x0) / n;
  let s = rect(x0, y, x1 - x0, wy - y, stone);
  let arches = "";
  for (let i = 0; i < n; i++) {
    const ax = x0 + i * sw + 5;
    const aw = sw - 10;
    arches += `M${fx(ax)} ${wy} V${fx(y + 14)} A${fx(aw / 2)} ${fx(aw / 2.2)} 0 0 1 ${fx(ax + aw)} ${fx(y + 14)} V${wy}Z`;
  }
  s += path(arches, "#8fb7c9");
  s +=
    rect(x0 - 4, y - 5, x1 - x0 + 8, 7, shade(stone, 0.2)) +
    rect(x0, y + 2, x1 - x0, 2, light(stone, 0.25));
  s += stroke(`M${x0} ${y + 6}H${x1}`, shade(stone, 0.15), 1, 'opacity=".6"');
  return g(s);
};

/** A small train on the bridge deck at y, heading left from x. */
const train = (x, y) => {
  let s = "";
  // locomotive
  s +=
    rrect(x, y - 16, 30, 14, 3, P.coral) +
    rect(x + 18, y - 24, 12, 10, shade(P.coral, 0.15)) +
    rect(x + 4, y - 22, 4, 7, "#3c4a58");
  s += rect(x + 20, y - 21, 7, 5, "#cfe9f2");
  // cars
  for (let i = 0; i < 3; i++) {
    const cx = x + 34 + i * 30;
    s +=
      rrect(cx, y - 15, 27, 13, 3, i % 2 ? P.navy : P.teal) +
      rect(cx + 4, y - 12, 7, 4, "#cfe9f2") +
      rect(cx + 15, y - 12, 7, 4, "#cfe9f2");
  }
  for (let i = 0; i < 8; i++) s += circle(x + 6 + i * 15, y - 1, 2.6, "#2c3a4a");
  // a puff of steam
  s +=
    circle(x + 6, y - 30, 5, "#ffffff", 'opacity=".8"') +
    circle(x + 14, y - 36, 4, "#ffffff", 'opacity=".6"');
  return g(s);
};

/** Town buildings on the far bank: a hazy cluster of roofs and walls. Foot line at y. */
const farTown = (y) => {
  const R = rng(13);
  const cols = ["#c98e6c", "#e6d3b3", "#b5583f", "#d9c4a0", "#9fb7c0", "#e8c7a8"];
  const roofs = [P.navy, P.coral, "#5a6b7c", P.teal];
  let s = "";
  let x = 0;
  let i = 0;
  while (x < 330) {
    const w = 24 + R() * 22;
    const h = 22 + R() * 30 - x * 0.04;
    const yy = y - (330 - x) * 0.05;
    const c = haze(cols[i % cols.length], 0.35);
    s += rect(x, yy - h, w, h + 30, c);
    if (i % 3 === 1)
      s += path(
        `M${fx(x - 3)} ${fx(yy - h)} L${fx(x + w / 2)} ${fx(yy - h - 12)} L${fx(x + w + 3)} ${fx(yy - h)}Z`,
        haze(roofs[i % roofs.length], 0.35),
      );
    else s += rect(x - 2, yy - h - 4, w + 4, 5, haze(shade(cols[i % cols.length], 0.3), 0.35));
    for (let k = 0; k < 2; k++)
      s += rect(x + 5 + k * (w / 2 - 2), yy - h + 7, 6, 7, haze("#9cc7da", 0.3));
    x += w + 2;
    i++;
  }
  return g(s);
};

export default {
  file: "cov-river-town-history.svg",
  w: 640,
  h: 400,
  title:
    "A teacher and two students walk on a path beside a wide river. The teacher points across the water to a town on the far bank. Upstream, a train crosses an old stone bridge, and a road winds over the green hills.",
  draw: () =>
    sky(640, 250, "day") +
    cloud(120, 46, 0.8) +
    cloud(470, 34, 0.65, { tone: "#f4f7f9" }) +
    hills(640, 150, { color: "#7fa38a", far: 0.55, seed: 5, amp: 30 }) +
    // a road over the far hills, with two tiny cars
    stroke("M330 172 C400 150 470 168 540 148 S640 136 660 134", haze("#8a8f95", 0.4), 6) +
    rrect(420, 156, 10, 5, 2, haze(P.red, 0.4)) +
    rrect(566, 141, 10, 5, 2, haze(P.blue, 0.4)) +
    // far bank land
    path(
      "M0 196 C120 186 300 186 640 178 V260 H0Z",
      vgrad([
        [0, haze(P.grass, 0.35)],
        [1, P.grass],
      ]),
    ) +
    farTown(218) +
    tree(352, 214, 0.34, { seed: 2, tone: haze(P.leaf, 0.3) }) +
    tree(612, 204, 0.32, { seed: 8, tone: haze(P.leaf, 0.3) }) +
    // the river, wide in front, narrower upstream to the right
    path(
      "M0 236 C180 226 420 214 640 206 V232 C470 240 330 258 260 290 C180 326 90 330 0 334Z",
      vgrad([
        [0, P.waterLight],
        [1, P.water],
      ]),
    ) +
    stroke(
      "M40 262 h60M150 248 h44M330 238 h40M470 224 h36M120 300 h70M240 276 h40",
      "#ffffff",
      2.2,
      'opacity=".5"',
    ) +
    bridge(392, 548, 202, 228) +
    train(420, 198) +
    // near bank: the riverside park
    path(
      "M0 334 C90 330 180 326 260 290 C330 258 470 240 640 232 V400 H0Z",
      vgrad([
        [0, P.grassLight],
        [0.5, P.grass],
        [1, P.grassDark],
      ]),
    ) +
    path(
      "M0 352 C120 346 230 330 300 306 C380 278 520 262 640 258 V286 C520 290 400 304 330 330 C250 360 130 380 0 384Z",
      "#e8d6b4",
    ) +
    stroke("M0 352 C120 346 230 330 300 306 C380 278 520 262 640 258", "#d4bf98", 2) +
    tuft(70, 326, 1) +
    tuft(214, 300, 0.9) +
    tuft(580, 300, 1) +
    tree(626, 306, 0.74, { seed: 6 }) +
    tree(560, 262, 0.42, { seed: 3, tone: "#5a9a62" }) +
    duck(150, 284, 0.7, { facing: 1 }) +
    duck(176, 290, 0.6, { facing: 1 }) +
    // a park bench by the path
    contact(520, 300, 34, 5, 0.2) +
    rrect(492, 278, 60, 6, 2, P.wood) +
    rrect(492, 266, 60, 6, 2, P.wood) +
    rect(498, 284, 4, 16, P.ink) +
    rect(542, 284, 4, 16, P.ink) +
    // Ms. Petrova points across the river; Aiyana and Kwame look
    person(330, 372, 176, {
      pose: "point",
      facing: -1,
      age: "adult",
      skin: SKIN[0],
      hair: HAIR[3],
      hairStyle: "bun",
      top: P.teal,
      bottom: "#3e4a5c",
      coat: P.coral,
      scarf: P.gold,
    }) +
    person(404, 370, 150, {
      pose: "stand",
      facing: -1,
      age: "adult",
      skin: SKIN[3],
      hair: HAIR[0],
      hairStyle: "braid",
      top: P.gold,
      bottom: P.navy,
      backpack: P.teal,
    }) +
    person(460, 366, 156, {
      pose: "walk",
      facing: -1,
      age: "adult",
      skin: SKIN[5],
      hair: HAIR[0],
      hairStyle: "short",
      top: P.blue,
      bottom: "#2f4858",
      backpack: P.gold,
    }),
};
