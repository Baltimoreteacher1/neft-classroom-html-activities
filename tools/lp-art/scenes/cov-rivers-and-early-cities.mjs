import {
  circle,
  cloud,
  contact,
  ellipse,
  g,
  haze,
  light,
  line,
  mix,
  P,
  path,
  person,
  poly,
  rect,
  rng,
  SKIN,
  shade,
  sky,
  stroke,
  sun,
  tr,
  tree,
  tuft,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";

// Cover for "Rivers and early cities". An early river city on a warm morning, showing the ways a river helps
// people without naming any one civilization: a wide river winds out of the desert hills; on the left bank a
// mud-brick city with a stepped temple stands above green fields watered by a canal, where a farmer lifts water
// with a shaduf; on the river a sailing boat carries jars and baskets to trade and a fisher casts a net from a
// small boat; on the right bank a woman fills a clay jar among the reeds.

const MUD = "#d8b07a";
const SAND = "#e9cf9c";

/** Flat-roofed mud-brick house; ground at y. */
const mudHouse = (x, y, w, h, tone = MUD, seed = 1) => {
  const R = rng(seed);
  let b = rect(x, y - h, w, h, tone) + rect(x + w * 0.68, y - h, w * 0.32, h, shade(tone, 0.14));
  b += rect(x - 2, y - h - 4, w + 4, 5, light(tone, 0.18));
  b += rect(x + w * 0.22, y - h * 0.55, w * 0.18, h * 0.55, shade(tone, 0.45));
  if (w > 34) b += rect(x + w * 0.56, y - h * 0.8, w * 0.14, h * 0.18, shade(tone, 0.5));
  // a few brick marks
  let d = "";
  for (let i = 0; i < 3; i++) {
    const bx = x + 4 + R() * (w - 14);
    const by = y - h + 6 + R() * (h - 14);
    d += `M${bx.toFixed(1)} ${by.toFixed(1)}h7`;
  }
  return b + stroke(d, shade(tone, 0.22), 1.2, 'opacity=".6"');
};

/** Stepped temple (ziggurat) with a stair up the front; ground at y. */
const temple = (x, y, w) => {
  let b = contact(x, y, w * 0.6, 6, 0.2);
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const tw = w * (1 - i * 0.22);
    const ty = y - i * 22;
    const tone = mix(MUD, "#fff2d6", i * 0.06);
    b +=
      rect(x - tw / 2, ty - 22, tw, 22, tone) +
      rect(x + tw * 0.18, ty - 22, tw * 0.32, 22, shade(tone, 0.14));
    b += rect(x - tw / 2, ty - 22, tw, 3, light(tone, 0.25));
    for (let k = -2; k <= 2; k++)
      if (k) b += rect(x + k * tw * 0.18 - 1.5, ty - 18, 3, 14, shade(tone, 0.2), 'opacity=".55"');
  }
  b +=
    rect(x - 12, y - tiers * 22 - 18, 24, 18, P.coral) +
    rect(x - 14, y - tiers * 22 - 20, 28, 4, shade(P.coral, 0.2));
  // front stair
  b += poly(
    [
      [x - 8, y - tiers * 22],
      [x + 8, y - tiers * 22],
      [x + 16, y],
      [x - 16, y],
    ],
    light(MUD, 0.2),
  );
  let d = "";
  for (let i = 1; i < 12; i++) {
    const yy = y - (tiers * 22 * i) / 12;
    const hw = 16 - (8 * i) / 12;
    d += `M${(x - hw).toFixed(1)} ${yy.toFixed(1)}h${(hw * 2).toFixed(1)}`;
  }
  return b + stroke(d, shade(MUD, 0.2), 1.2, 'opacity=".7"');
};

/** Date palm; ground at y. */
const palm = (x, y, s = 1, lean = 1) => {
  let b = contact(0, 0, 18, 4, 0.18);
  b += stroke(`M0 0 Q${6 * lean} -60 ${16 * lean} -118`, P.bark, 7);
  let d = "";
  for (let i = 1; i < 9; i++) {
    const t = i / 9;
    const px = 16 * lean * t * t + 6 * lean * 2 * t * (1 - t);
    d += `M${(px - 3).toFixed(1)} ${(-118 * t).toFixed(1)}h7`;
  }
  b += stroke(d, P.barkDark, 1.6, 'opacity=".6"');
  const cx = 16 * lean;
  for (const [a, len, c] of [
    [200, 54, P.leafDark],
    [235, 50, P.leaf],
    [280, 44, P.leaf],
    [320, 50, P.leafLight],
    [350, 54, P.leaf],
    [155, 46, P.leafDark],
    [20, 46, P.leafDark],
  ]) {
    const r = (a * Math.PI) / 180;
    const ex = cx + Math.cos(r) * len;
    const ey = -118 + Math.sin(r) * len * 0.6 + 18;
    const mx = cx + Math.cos(r) * len * 0.5;
    const my = -118 + Math.sin(r) * len * 0.5 - 8;
    b += path(
      `M${cx} -118 Q${mx.toFixed(1)} ${(my - 8).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)} Q${mx.toFixed(1)} ${(my + 4).toFixed(1)} ${cx} -114Z`,
      c,
    );
  }
  b +=
    circle(cx - 4, -112, 4, "#b5583f") +
    circle(cx + 3, -110, 4, "#9c4a33") +
    circle(cx, -106, 3.6, "#b5583f");
  return tr(x, y, b, s);
};

/** Clay jar, ground at (0,0), in caller units. */
const jarShape = (c = "#c7713f") =>
  path("M-7 0 Q-12 -10 -8 -20 Q-6 -24 -4 -26 H4 Q6 -24 8 -20 Q12 -10 7 0Z", c) +
  path("M2 -26 Q8 -22 9 -14 Q10 -6 7 0 H3 Q6 -10 2 -26Z", shade(c, 0.2), 'opacity=".7"') +
  rect(-5, -29, 10, 4, shade(c, 0.12), 'rx="1.5"') +
  stroke("M-8 -16 h16", light(c, 0.3), 1.3, 'opacity=".7"');

/** Reed sailing boat on the water line y, length w, bow to +x. Cargo is drawn on deck. */
const sailBoat = (x, y, w) => {
  const reed = "#c9a25a";
  let b = ellipse(x + w / 2, y + 4, w * 0.56, 6, P.waterDark, 'opacity=".35"');
  // mast and sail
  b += line(x + w * 0.46, y - 6, x + w * 0.46, y - 112, P.woodDark, 3.4);
  b +=
    line(x + w * 0.2, y - 108, x + w * 0.72, y - 104, P.woodDark, 2.6) +
    line(x + w * 0.22, y - 30, x + w * 0.7, y - 30, P.woodDark, 2.4);
  b += path(
    `M${x + w * 0.21} ${y - 106} L${x + w * 0.71} ${y - 102} Q${x + w * 0.78} ${y - 66} ${x + w * 0.69} ${y - 31} L${x + w * 0.23} ${y - 31} Q${x + w * 0.29} ${y - 68} ${x + w * 0.21} ${y - 106}Z`,
    "#f6ecd6",
  );
  b += path(
    `M${x + w * 0.46} ${y - 104} L${x + w * 0.71} ${y - 102} Q${x + w * 0.78} ${y - 66} ${x + w * 0.69} ${y - 31} L${x + w * 0.46} ${y - 31}Z`,
    "#e6d6b6",
    'opacity=".8"',
  );
  // cargo
  b +=
    tr(x + w * 0.3, y - 10, jarShape(), 0.9) + tr(x + w * 0.38, y - 10, jarShape("#b5583f"), 0.8);
  b +=
    path(`M${x + w * 0.54} ${y - 10} h22 l-3 -16 h-16Z`, "#c8934f") +
    stroke(`M${x + w * 0.55} ${y - 18}h20`, shade("#c8934f", 0.25), 1.4);
  // hull of bundled reeds, both ends curving up
  b += path(
    `M${x} ${y - 30} Q${x + 8} ${y + 6} ${x + w * 0.3} ${y + 6} H${x + w * 0.72} Q${x + w - 6} ${y + 6} ${x + w} ${y - 26} Q${x + w - 14} ${y - 6} ${x + w * 0.72} ${y - 8} H${x + w * 0.3} Q${x + 14} ${y - 8} ${x} ${y - 30}Z`,
    reed,
  );
  b += stroke(
    `M${x + 8} ${y - 14} Q${x + w * 0.3} ${y + 2} ${x + w * 0.7} ${y + 1} Q${x + w - 10} ${y} ${x + w - 8} ${y - 14}`,
    shade(reed, 0.25),
    1.6,
  );
  for (let i = 1; i < 6; i++)
    b += line(x + (w * i) / 6, y - 7, x + (w * i) / 6 + 2, y + 5, shade(reed, 0.3), 2);
  return b;
};

/** Small reed fishing boat, water line y, length w. */
const skiff = (x, y, w) => {
  const reed = "#c9a25a";
  return (
    ellipse(x + w / 2, y + 3, w * 0.55, 4, P.waterDark, 'opacity=".3"') +
    path(
      `M${x} ${y - 16} Q${x + 6} ${y + 4} ${x + w * 0.3} ${y + 4} H${x + w * 0.7} Q${x + w - 4} ${y + 4} ${x + w} ${y - 14} Q${x + w - 10} ${y - 4} ${x + w * 0.7} ${y - 5} H${x + w * 0.3} Q${x + 10} ${y - 5} ${x} ${y - 16}Z`,
      reed,
    ) +
    stroke(
      `M${x + 6} ${y - 8} Q${x + w / 2} ${y + 3} ${x + w - 6} ${y - 8}`,
      shade(reed, 0.25),
      1.4,
    )
  );
};

/** A thrown net: a loose fan of crossing strings. */
const net = (x, y) => {
  let d = "";
  for (let i = 0; i <= 7; i++)
    d += `M${x} ${y} Q${x + 26 + i * 4} ${y - 30 + i * 6} ${x + 24 + i * 8} ${y + 46 + i * 3}`;
  for (let k = 1; k <= 4; k++)
    d += `M${x + 12 * k} ${y - 12 + k * 6} Q${x + 30 + 16 * k} ${y - 4 + k * 8} ${x + 26 + 16 * k} ${y + 30 + k * 6}`;
  let w = "";
  for (let i = 0; i <= 7; i++) w += `M${x + 24 + i * 8} ${y + 46 + i * 3}h0`;
  return stroke(d, "#f3ead6", 1.3, 'opacity=".85"') + stroke(w, P.stoneDark, 4);
};

/** Shaduf: a frame with a long pole, bucket over the canal, stone weight at the back; base at (x, y). */
const shaduf = (x, y) =>
  g(
    contact(x, y, 22, 4, 0.2) +
      stroke(
        `M${x - 12} ${y} L${x - 4} ${y - 64}M${x + 12} ${y} L${x + 4} ${y - 64}`,
        P.woodDark,
        5,
      ) +
      line(x - 8, y - 62, x + 8, y - 62, P.woodDark, 5) +
      line(x - 42, y - 92, x + 70, y - 46, P.wood, 4.4) +
      ellipse(x - 44, y - 90, 10, 8, P.stoneDark) +
      ellipse(x - 46, y - 93, 5, 3, P.stone) +
      line(x + 70, y - 46, x + 70, y - 8, "#6b5236", 1.6) +
      path(`M${x + 62} ${y - 8} h16 l-2 14 h-12Z`, "#9a6a3a") +
      ellipse(x + 70, y - 8, 8, 2.4, P.waterLight),
  );

/** Simple tunic person for the ancient scene. */
const ancient = (x, y, h, o) =>
  person(x, y, h, {
    age: "adult",
    sleeve: "short",
    top: "#f3ead6",
    shoes: o.skin || SKIN[3],
    ...o,
  });

export default {
  file: "cov-rivers-and-early-cities.svg",
  w: 640,
  h: 400,
  title:
    "An early city beside a wide river. Mud-brick houses and a stepped temple stand above green fields watered by a canal. A farmer lifts water with a pole and bucket, a sailboat carries jars and baskets, a fisher throws a net, and a woman fills a clay jar at the river's edge.",
  draw() {
    let s = sky(640, 190, "morning");
    s +=
      sun(560, 62, 22) +
      cloud(150, 46, 0.7, { tone: "#fdf6ea" }) +
      cloud(360, 30, 0.5, { tone: "#fbf1e0" });
    // far desert hills
    s += path(
      "M0 150 Q80 112 170 134 Q260 104 360 130 Q460 100 560 128 Q610 118 640 126 V200 H0Z",
      haze("#d9b98a", 0.45),
    );
    s += path(
      "M0 166 Q110 140 220 158 Q330 136 440 156 Q540 140 640 152 V210 H0Z",
      haze(SAND, 0.25),
    );

    // ---- land: left bank (city + fields) and right bank, river between
    s += rect(0, 168, 640, 232, mix(SAND, P.grassLight, 0.35));
    // green fields on the far right bank
    s += path("M430 176 Q520 170 640 174 V240 Q560 236 470 214Z", mix(P.grassLight, SAND, 0.25));
    for (let i = 0; i < 5; i++)
      s += stroke(
        `M${470 + i * 34} ${182 + i * 2} L${520 + i * 30} ${232 - i}`,
        P.grassDark,
        1.4,
        'opacity=".4"',
      );
    s += palm(600, 236, 0.62, -1) + palm(560, 226, 0.5) + palm(470, 206, 0.42, -1);

    // the city on its rise (left, midground)
    s += path("M0 238 Q60 196 160 192 Q260 190 330 214 L330 250 H0Z", mix(SAND, "#d8b07a", 0.4));
    s += temple(168, 214, 120);
    s += mudHouse(18, 232, 54, 34, MUD, 2) + mudHouse(66, 226, 40, 28, light(MUD, 0.08), 3);
    s += mudHouse(232, 222, 48, 30, light(MUD, 0.06), 4) + mudHouse(274, 230, 44, 30, MUD, 5);
    s += mudHouse(96, 240, 50, 26, shade(MUD, 0.04), 6) + mudHouse(200, 242, 44, 24, MUD, 7);
    s += palm(126, 244, 0.48) + palm(306, 246, 0.5, -1);
    s += rect(0, 240, 330, 8, shade(MUD, 0.12), 'opacity=".5"');

    // fields in front of the city, with a canal fed from the river
    s += path(
      "M0 252 H344 Q336 300 300 400 H0Z",
      vgrad([
        [0, P.grassLight],
        [1, P.grass],
      ]),
    );
    const R = rng(11);
    let rows = "";
    for (let i = 0; i < 9; i++) rows += `M${-10 + i * 30} 260 L${-60 + i * 40} 400`;
    s += stroke(rows, P.grassDark, 2.2, 'opacity=".35"');
    let crops = "";
    for (let i = 0; i < 70; i++) {
      const cx = R() * 300;
      const cy = 262 + R() * 136;
      if (cx > 300 - (cy - 252) * 0.3) continue;
      const k = 3 + (cy - 252) / 30;
      crops += `M${cx.toFixed(1)} ${cy.toFixed(1)}l-1.5 -${k.toFixed(1)}M${cx.toFixed(1)} ${cy.toFixed(1)}l2 -${(k * 1.1).toFixed(1)}`;
    }
    s += stroke(crops, P.leafDark, 1.5, 'opacity=".7"');
    // canal: from the river bank across the field
    s += path(
      "M330 300 Q250 296 180 316 Q110 336 0 342 L0 356 Q114 350 186 328 Q254 310 326 314Z",
      P.water,
    );
    s += stroke(
      "M300 304 Q240 304 186 320M150 334 Q110 340 70 342",
      "#ffffff",
      1.6,
      'opacity=".55"',
    );

    // the river: narrow in the hills, wide in front
    s += path(
      "M360 168 Q392 170 420 176 Q440 196 444 226 Q452 270 520 312 Q590 350 640 360 V400 H286 Q318 352 328 300 Q340 236 360 168Z",
      vgrad([
        [0, P.waterLight],
        [0.45, P.water],
        [1, P.waterDark],
      ]),
    );
    s += path(
      "M360 168 Q340 236 328 300 Q318 352 286 400 H300 Q332 350 342 300 Q352 236 368 170Z",
      mix(SAND, "#b99a64", 0.5),
      'opacity=".55"',
    );
    s += stroke(
      "M376 196h18M368 236h30M404 262h34M352 300h40M470 300h46M372 352h60M520 360h52M560 336h30",
      "#ffffff",
      2,
      'opacity=".5"',
    );

    // right bank in front: sand slope with reeds
    s += path("M520 312 Q590 350 640 360 V400 H540 Q560 360 520 330Z", mix(SAND, "#cdb07a", 0.3));
    s += path(
      "M444 226 Q452 270 520 312 Q560 300 640 300 V240 Q560 236 470 214Z",
      mix(SAND, P.grassLight, 0.45),
    );

    // ---- people and boats
    // farmer at the shaduf, lifting water into the canal
    s += shaduf(270, 304);
    s += ancient(246, 312, 128, {
      skin: SKIN[3],
      hair: "#2a1d17",
      hairStyle: "short",
      bottom: "#d9c8a4",
      pose: "reach",
      facing: 1,
    });
    s += tuft(222, 322, 1.2) + tuft(300, 330, 1);
    // a second farmer hoeing in the field
    s += ancient(92, 300, 112, {
      skin: SKIN[4],
      hair: "#1b1b22",
      hairStyle: "bun",
      bottom: "#c9b48c",
      skirt: true,
      pose: "hold",
      facing: 1,
      item: line(-6, -10, 20, 34, P.woodDark, 3) + path("M16 32 l14 -2 l-1 8 l-12 1Z", P.stoneDark),
    });

    // trading sailboat mid-river with its sailor
    s += ancient(486, 258, 74, {
      skin: SKIN[2],
      hair: HAIR_D,
      hairStyle: "short",
      bottom: "#d9c8a4",
      pose: "hold",
      facing: 1,
    });
    s += sailBoat(382, 262, 132);
    // fisher in a skiff casting a net
    s += ancient(398, 362, 92, {
      skin: SKIN[5],
      hair: "#1b1b22",
      hairStyle: "short",
      bottom: "#c9b48c",
      pose: "reach",
      facing: 1,
    });
    s += skiff(352, 368, 104);
    s += net(421, 272);
    // woman filling a jar at the river's edge, reeds around her
    s += reedClump(548, 384, 1.1) + reedClump(626, 372, 0.9);
    s += ancient(600, 390, 128, {
      skin: SKIN[1],
      hair: "#4a2f20",
      hairStyle: "long",
      top: "#f3ead6",
      bottom: "#e2a72e",
      skirt: true,
      pose: "hold",
      facing: -1,
      item: tr(4, 10, jarShape(), 0.9),
    });
    s += reedClump(602, 400, 1.2);
    return s;
  },
};

const HAIR_D = "#2a1d17";

/** Clump of river reeds with seed heads; base at (x, y). */
function reedClump(x, y, s = 1) {
  let d = "";
  let heads = "";
  for (let i = 0; i < 8; i++) {
    const dx = -16 + i * 4.5;
    const top = -40 - ((i * 7) % 18);
    d += `M${dx} 0 Q${dx + (i % 2 ? 4 : -4)} ${top / 2} ${dx + (i % 3) * 2 - 2} ${top}`;
    if (i % 2) heads += ellipse(dx + (i % 3) * 2 - 2, top - 4, 2.4, 6, "#8a6a3e");
  }
  return tr(x, y, stroke(d, P.leafDark, 2.2) + heads, s);
}
