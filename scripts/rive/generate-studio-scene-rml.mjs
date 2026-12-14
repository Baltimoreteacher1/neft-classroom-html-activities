#!/usr/bin/env node
// Generates rive/studio-scene/ (rive.yaml, studio-scene.rml, contract.json): the living scene at the top of every
// Language Studio activity on thelanguagepage.com (bcpss-teachers/language-studio/studio-play.js).
// A river town at dusk that builds itself as the student works: window lights, a bridge, a tree, a lighthouse,
// birds, then festival lights, while the sun rises. Layered hills, feathered light and inner shading give it depth.
// It draws state the activity already computed (studio-signals.js) and never judges an answer. No words, no
// numbers, no score: the build-up is the only reward, and it never goes backwards during an activity.
//   node scripts/rive/generate-studio-scene-rml.mjs   then   npm run validate:rive / npm run build:rive
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const DIR = join(ROOT, "rive/studio-scene");
mkdirSync(DIR, { recursive: true });

const W = 1200;
const H = 320;
const EASE = `<CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/>`;
const BACK = `<CubicEaseInterpolator x1="0.34" y1="1.4" x2="0.64" y2="1"/>`;

// The Language Page palette (no purple). Skies are one per skill domain.
const C = {
  navy: "FF17324D",
  navyDeep: "FF0D1F33",
  gold: "FFF2C15B",
  goldHot: "FFFFE08A",
  coral: "FFF2765A",
  teal: "FF1FA6A2",
  paper: "FFF8FAFC",
  cream: "FFFFF4DC",
  roofA: "FFB8492F",
  roofB: "FF2E5E8C",
  roofC: "FF0B6E6A",
  wall: "FFE9DFC9",
  wood: "FF8A5A34",
  woodDark: "FF5C3A21",
  leafA: "FF2F8F5B",
  leafB: "FF3FAE6E",
  leafC: "FF6CC489",
  water: "FF2F6FA8",
  waterHi: "FF8CC7EC",
};
const SKIES = {
  listening: ["FF0E3946", "FF2C8C8E", "FFA9E3D7"],
  reading: ["FF14234F", "FF3F67B5", "FFB6CCF5"],
  speaking: ["FF3F1B2A", "FFB4543F", "FFF8B48F"],
  writing: ["FF33240F", "FFA8692A", "FFF4D08A"],
};
const DOMAINS = Object.keys(SKIES);

// ---------- ids ----------
let next = 100;
const nid = () => `1:${next++}`;

// ---------- paint ----------
const solid = (c) => `<SolidColor colorValue="${c}" name="C"/>`;
const stops = (list) =>
  list.map(([c, p]) => `<GradientStop colorValue="${c}" position="${p}"/>`).join("");
const lin = (sx, sy, ex, ey, list) =>
  `<LinearGradient startX="${sx}" startY="${sy}" endX="${ex}" endY="${ey}" name="G">${stops(list)}</LinearGradient>`;
const rad = (r, list) =>
  `<RadialGradient startX="0" startY="0" endX="${r}" endY="0" name="G">${stops(list)}</RadialGradient>`;
// No Feather: the web runtime this repo ships (@rive-app/canvas-lite) paints feathered fills as hard-edged
// shapes, so soft light and shading are gradients, which every renderer draws the same way. A later fill in a
// shape paints over an earlier one.
const fill = (paint) => `<Fill name="F">${paint}</Fill>`;
const shade = (sx, sy, ex, ey, dark = "40000000") =>
  fill(
    lin(sx, sy, ex, ey, [
      ["00000000", 0.35],
      [dark, 1],
    ]),
  );
const glow = (r, c) =>
  fill(
    rad(r, [
      [c, 0],
      [c, 0.45],
      [`00${c.slice(2)}`, 1],
    ]),
  );
const stroke = (paint, t, cap = "round") =>
  `<Stroke thickness="${t}" cap="${cap}" join="round" name="S">${paint}</Stroke>`;

// ---------- geometry ----------
const rect = (w, h, r = 0, ox = 0.5, oy = 0.5) =>
  `<Rectangle originX="${ox}" originY="${oy}" width="${w}" height="${h}"${r ? ` cornerRadiusTL="${r}"` : ""} name="P"/>`;
const ellipse = (w, h) =>
  `<Ellipse originX="0.5" originY="0.5" width="${w}" height="${h}" name="P"/>`;
const poly = (pts, closed = true) =>
  `<PointsPath isClosed="${closed}" name="P">${pts.map(([x, y]) => `<StraightVertex x="${x.toFixed(1)}" y="${y.toFixed(1)}"/>`).join("")}</PointsPath>`;
const star = (s) =>
  `<Star points="5" innerRadius="0.45" originX="0.5" originY="0.5" width="${s}" height="${s}" name="P"/>`;

const attrs = ({ x = 0, y = 0, op, sx, sy, rot }) =>
  `x="${x}" y="${y}"${op != null ? ` opacity="${op}"` : ""}${sx != null ? ` scaleX="${sx}"` : ""}${sy != null ? ` scaleY="${sy}"` : ""}${rot != null ? ` rotation="${rot}"` : ""}`;
const shape = (o, path, ...paints) =>
  `<Shape ${attrs(o)} name="${o.name || "s"}"${o.id ? ` id="${o.id}"` : ""}>${path}${paints.join("")}</Shape>`;
// Rive paints the FIRST sibling on top (the reverse of SVG). Everything here is written back to front, so
// node() and the artboard reverse their children once, in one place.
const node = (o, ...kids) =>
  `<Node ${attrs(o)} name="${o.name || "n"}"${o.id ? ` id="${o.id}"` : ""}>${kids.reverse().join("")}</Node>`;

/** A ridge across the full width: y = base + sum of sines; closed down to the bottom (clockwise on screen). */
function ridge(base, waves, step = 24) {
  const top = [];
  for (let x = -40; x <= W + 40; x += step) {
    const y = waves.reduce(
      (acc, [amp, len, ph]) => acc + amp * Math.sin((x / len) * Math.PI * 2 + ph),
      base,
    );
    top.push([x, y]);
  }
  return [...top, [W + 40, H + 20], [-40, H + 20]];
}

// ---------- keyframes ----------
const kf = (frames, ease = EASE) =>
  frames
    .map(([f, v], i) =>
      i === frames.length - 1
        ? `<KeyFrameDouble value="${v}" frame="${f}" interpolationType="hold"/>`
        : `<KeyFrameDouble value="${v}" frame="${f}" interpolationType="cubic">${ease}</KeyFrameDouble>`,
    )
    .join("");
const key = (id, props) =>
  `<KeyedObject objectId="${id}">${Object.entries(props)
    .map(
      ([p, frames]) =>
        `<KeyedProperty property="${p}">${Array.isArray(frames) ? kf(frames) : kf(frames.f, frames.ease)}</KeyedProperty>`,
    )
    .join("")}</KeyedObject>`;
const hold = (id, props) =>
  key(id, Object.fromEntries(Object.entries(props).map(([p, v]) => [p, [[0, v]]])));
let animNext = 10;
const anims = [];
function anim(name, duration, body) {
  const id = `4:${animNext++}`;
  anims.push(
    `<LinearAnimation loopValue="oneShot" fps="60" duration="${duration}" name="${name}" id="${id}">${body}</LinearAnimation>`,
  );
  return id;
}

// ================= artwork =================
// Sky: one gradient per domain; only the active domain's is opaque.
const skyIds = Object.fromEntries(DOMAINS.map((d) => [d, nid()]));
const sky = DOMAINS.map((d, i) => {
  const [a, b, c] = SKIES[d];
  return shape(
    { x: W / 2, y: H / 2, op: i === 0 ? 1 : 0, id: skyIds[d], name: `sky-${d}` },
    rect(W, H),
    fill(
      lin(0, -H / 2, 0, H / 2, [
        [a, 0],
        [b, 0.55],
        [c, 1],
      ]),
    ),
  );
}).join("");

// Night: a dark veil and stars that fade as the sun rises.
const nightId = nid();
const starsId = nid();
const starField = Array.from({ length: 22 }, (_, i) => {
  const x = (i * 211 + 37) % W;
  const y = 18 + ((i * 97) % 120);
  const s = 4 + (i % 3) * 2;
  return shape({ x, y, op: 0.55 + (i % 4) * 0.12, name: "star" }, star(s), fill(solid(C.cream)));
}).join("");

// Sun: soft halo + disc with inner shading for a lit, rounded look.
const sunId = nid();
const sun = node(
  { x: 860, y: 250, id: sunId, name: "sun" },
  shape(
    { name: "halo" },
    ellipse(260, 260),
    fill(
      rad(130, [
        ["99FFE08A", 0],
        ["33F2C15B", 0.45],
        ["00F2C15B", 1],
      ]),
    ),
  ),
  shape(
    { name: "disc" },
    ellipse(78, 78),
    fill(solid(C.goldHot)),
    shade(-39, -39, 39, 39, "66E39A2E"),
  ),
);

// Depth layers (keyed only by the celebrate dolly, so they parallax at three speeds).
const farId = nid();
const midId = nid();
const nearId = nid();
const far = node(
  { id: farId, name: "far" },
  shape(
    { name: "range" },
    poly(
      ridge(150, [
        [22, 420, 0.4],
        [12, 170, 1.3],
        [5, 61, 0.2],
      ]),
    ),
    fill(
      lin(0, 120, 0, 260, [
        ["8C2B4A6B", 0],
        ["CC1B3550", 1],
      ]),
    ),
  ),
  shape(
    { x: W / 2, y: 196, name: "mist" },
    rect(W + 80, 56),
    fill(
      lin(0, -28, 0, 28, [
        ["00FFFFFF", 0],
        ["30FFFFFF", 0.5],
        ["00FFFFFF", 1],
      ]),
    ),
  ),
);

// Town on the middle hill: houses with roofs, side shading and windows (lit in piece 1).
const windowIds = [];
function house(x, y, w, h, roof) {
  const wins = [];
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 2; c++) {
      const id = nid();
      windowIds.push(id);
      wins.push(
        shape(
          { x: -w / 4 + (c * w) / 2, y: -h * 0.72 + r * h * 0.34, op: 0.25, id, name: "win" },
          rect(w * 0.18, h * 0.18, 2),
          fill(solid(C.goldHot)),
        ),
      );
    }
  return node(
    { x, y, name: "house" },
    shape(
      { x: 0, y: 2, sy: 0.18, name: "shadow" },
      ellipse(w + 26, w + 26),
      glow((w + 26) / 2, "50000000"),
    ),
    shape(
      { name: "wall" },
      rect(w, h, 3, 0.5, 1),
      fill(solid(C.wall)),
      shade(-w / 2, 0, w / 2, 0, "38000000"),
    ),
    shape(
      { y: -h, name: "roof" },
      poly([
        [-w / 2 - 8, 0],
        [0, -h * 0.6],
        [w / 2 + 8, 0],
      ]),
      fill(solid(roof)),
      shade(-w / 2, -h * 0.6, w / 2, 0, "45000000"),
    ),
    ...wins,
  );
}
const mid = node(
  { id: midId, name: "mid" },
  shape(
    { name: "hill" },
    poly(
      ridge(215, [
        [16, 520, 2.1],
        [8, 190, 0.7],
      ]),
    ),
    fill(
      lin(0, 190, 0, 300, [
        ["FF2E6B5A", 0],
        ["FF173F37", 1],
      ]),
    ),
    fill(
      lin(0, 180, 0, 215, [
        ["22FFFFFF", 0],
        ["00FFFFFF", 1],
      ]),
    ),
  ),
  house(170, 236, 70, 54, C.roofA),
  house(255, 232, 56, 66, C.roofB),
  house(330, 240, 64, 46, C.roofC),
  house(410, 236, 52, 58, C.roofA),
);

// River in front of the town.
const river = shape(
  { name: "river" },
  poly([
    [-40, 262],
    [300, 254],
    [600, 266],
    [900, 256],
    [W + 40, 262],
    [W + 40, 292],
    [900, 286],
    [600, 296],
    [300, 284],
    [-40, 292],
  ]),
  fill(
    lin(0, 250, 0, 296, [
      [C.waterHi, 0],
      [C.water, 0.6],
      ["FF1E4F80", 1],
    ]),
  ),
);
const ripples = [180, 420, 700, 980]
  .map((x, i) =>
    shape(
      { x, y: 272 + (i % 2) * 8, op: 0.55, name: "ripple" },
      rect(70 - i * 6, 3, 1.5),
      fill(solid("CCFFFFFF")),
    ),
  )
  .join("");

// Piece 2: the bridge over the river, plank by plank.
const plankIds = [];
const bridgeId = nid();
const PLANK_Y = [];
const planks = Array.from({ length: 7 }, (_, i) => {
  const id = nid();
  plankIds.push(id);
  const t = i / 6;
  const x = 520 + t * 160;
  const y = 262 - Math.sin(t * Math.PI) * 26;
  PLANK_Y.push(y);
  return shape(
    { x, y, op: 0, id, name: "plank" },
    rect(24, 10, 2),
    fill(solid(C.wood)),
    shade(0, -5, 0, 5, "50000000"),
  );
}).join("");
const archPts = Array.from({ length: 13 }, (_, i) => {
  const t = i / 12;
  return [520 + t * 160, 268 - Math.sin(t * Math.PI) * 26];
});
const bridge = node(
  { id: bridgeId, op: 0, name: "bridge" },
  shape({ name: "arch" }, poly(archPts, false), stroke(solid(C.woodDark), 6)),
  shape(
    { y: -18, name: "rail" },
    poly(
      archPts.map(([x, y]) => [x, y - 2]),
      false,
    ),
    stroke(solid(C.woodDark), 3),
  ),
  ...[540, 600, 660].map((x, i) =>
    shape(
      { x, y: 252 - (i === 1 ? 24 : 12), name: "post" },
      rect(4, 22, 1),
      fill(solid(C.woodDark)),
    ),
  ),
);

// Piece 3: the tree grows from its base (its crown sways on a retry).
const treeId = nid();
const swayId = nid();
const tree = node(
  { x: 1010, y: 300, id: treeId, sx: 0, sy: 0, name: "tree" },
  shape(
    { x: 0, y: -40, name: "trunk" },
    rect(16, 80, 4),
    fill(solid(C.woodDark)),
    shade(-8, 0, 8, 0),
  ),
  node(
    { x: 0, y: -80, id: swayId, name: "crown" },
    shape(
      { x: -34, y: 6, name: "leafA" },
      ellipse(88, 74),
      fill(solid(C.leafA)),
      shade(-44, -37, 44, 37, "55000000"),
    ),
    shape(
      { x: 30, y: 2, name: "leafB" },
      ellipse(96, 82),
      fill(solid(C.leafB)),
      shade(-48, -41, 48, 41, "55000000"),
    ),
    shape(
      { x: 0, y: -40, name: "leafC" },
      ellipse(84, 76),
      fill(solid(C.leafC)),
      shade(-42, -38, 42, 38, "44000000"),
    ),
  ),
);

// Piece 4: the lighthouse on the far bank; its lamp and beam switch on.
const beamId = nid();
const lampId = nid();
const lighthouse = node(
  { x: 760, y: 240, name: "lighthouse" },
  shape(
    { id: beamId, op: 0, x: 0, y: -96, name: "beam" },
    poly([
      [0, -8],
      [-300, -60],
      [-300, 40],
      [0, 8],
    ]),
    fill(
      lin(0, 0, -300, 0, [
        ["AAFFE08A", 0],
        ["00FFE08A", 1],
      ]),
    ),
  ),
  shape(
    { x: 0, y: -48, name: "tower" },
    poly([
      [-16, 48],
      [-10, -40],
      [10, -40],
      [16, 48],
    ]),
    fill(
      lin(-16, 0, 16, 0, [
        [C.paper, 0],
        ["FFD5DCE6", 1],
      ]),
    ),
  ),
  ...[0, 1].map((i) =>
    shape({ x: 0, y: -18 - i * 34, name: "band" }, rect(28 - i * 5, 9, 1), fill(solid(C.coral))),
  ),
  shape(
    { x: 0, y: -98, name: "cap" },
    poly([
      [-14, 0],
      [0, -16],
      [14, 0],
    ]),
    fill(solid(C.navy)),
  ),
  shape({ id: lampId, x: 0, y: -94, op: 0.3, name: "lamp" }, ellipse(40, 40), glow(20, C.goldHot)),
);

// Piece 5: birds glide in.
const BIRD_TO = [
  [640, 70],
  [690, 96],
  [600, 104],
];
const BIRD_FROM = [
  [220, 100],
  [270, 126],
  [180, 134],
];
const birdIds = [];
const birds = BIRD_TO.map((_, i) => {
  const id = nid();
  birdIds.push(id);
  return shape(
    { x: BIRD_FROM[i][0], y: BIRD_FROM[i][1], op: 0, id, name: "bird" },
    poly(
      [
        [-12 + i, -2],
        [-5, 3],
        [0, -1],
        [5, 3],
        [12 - i, -2],
      ],
      false,
    ),
    stroke(solid("E60D1F33"), 3),
  );
}).join("");

// Piece 6: festival lights strung from the town to the lighthouse.
const bulbIds = [];
const lightsId = nid();
const swag = Array.from({ length: 17 }, (_, i) => {
  const t = i / 16;
  return [200 + t * 560, 150 + Math.sin(t * Math.PI) * 34];
});
const BULB = [C.gold, C.coral, C.teal, C.paper];
const festival = node(
  { id: lightsId, op: 0, name: "festival" },
  shape({ name: "string" }, poly(swag, false), stroke(solid("B30D1F33"), 2)),
  ...swag
    .filter((_, i) => i % 2 === 1)
    .map(([x, y], i) => {
      const id = nid();
      bulbIds.push(id);
      return shape(
        { x, y: y + 6, sx: 0, sy: 0, id, name: "bulb" },
        ellipse(22, 22),
        glow(11, BULB[i % 4]),
      );
    }),
);

// Foreground: dark grass with tufts (fastest parallax layer).
const near = node(
  { id: nearId, name: "near" },
  shape(
    { name: "bank" },
    poly(
      ridge(
        300,
        [
          [6, 300, 1],
          [3, 70, 2],
        ],
        20,
      ),
    ),
    fill(
      lin(0, 290, 0, 320, [
        ["FF1D4A35", 0],
        ["FF0F2A1F", 1],
      ]),
    ),
  ),
  ...[60, 140, 470, 860, 1120].map((x, i) =>
    shape(
      { x, y: 300, name: "tuft" },
      poly([
        [-10, 6],
        [-6, -16 - i],
        [-2, 4],
        [2, -20 - i],
        [6, 4],
        [10, -12],
        [12, 6],
      ]),
      fill(solid("FF143826")),
    ),
  ),
);

// FX: sparkle over the bridge on a right answer; three firework bursts on finishing.
const sparkId = nid();
const sparkRays = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2;
  return shape(
    { x: Math.cos(a) * 46, y: Math.sin(a) * 30, name: "spark" },
    star(i % 2 ? 12 : 18),
    fill(solid(i % 2 ? C.paper : C.goldHot)),
  );
}).join("");
const spark = node(
  { x: 600, y: 210, id: sparkId, op: 0, sx: 0.3, sy: 0.3, name: "sparkle" },
  sparkRays,
);
const burstIds = [];
const bursts = [
  [300, 80, C.gold],
  [560, 56, C.coral],
  [1040, 76, C.teal],
]
  .map(([x, y, c]) => {
    const id = nid();
    burstIds.push(id);
    const dots = Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      return shape(
        { x: Math.cos(a) * 58, y: Math.sin(a) * 58, name: "dot" },
        ellipse(20, 20),
        glow(10, i % 3 ? c : C.paper),
      );
    });
    return node({ x, y, id, op: 0, sx: 0.1, sy: 0.1, name: "burst" }, ...dots);
  })
  .join("");

// Night veil sits above the scenery so the town starts at dusk.
const veil = shape(
  { x: W / 2, y: H / 2, op: 0.42, id: nightId, name: "night" },
  rect(W, H),
  fill(solid(C.navyDeep)),
);
const stars = node({ id: starsId, op: 1, name: "stars" }, starField);

// ================= animation =================
const skyAnims = DOMAINS.map((d) =>
  anim(`sky-${d}`, 1, DOMAINS.map((e) => hold(skyIds[e], { opacity: e === d ? 1 : 0 })).join("")),
);
// Light: the sun climbs and the dusk lifts in four steps (built 0-1, 2-3, 4-5, 6).
const LIGHT = [
  { sunY: 250, veil: 0.42, stars: 1 },
  { sunY: 190, veil: 0.26, stars: 0.6 },
  { sunY: 130, veil: 0.12, stars: 0.25 },
  { sunY: 86, veil: 0, stars: 0 },
];
const lightAnims = LIGHT.map((l, i) =>
  anim(
    `light-${i}`,
    1,
    hold(sunId, { y: l.sunY }) +
      hold(nightId, { opacity: l.veil }) +
      hold(starsId, { opacity: l.stars }),
  ),
);
// Pieces: an "off" pose and a one-shot "on" build.
const stagger = (ids, prop, from, to, gap = 5, len = 14) =>
  ids
    .map((id, i) =>
      key(id, {
        [prop]: [
          [0, from],
          [i * gap, from],
          [i * gap + len, to],
        ],
      }),
    )
    .join("");
const PIECES = [
  {
    name: "windows",
    off: windowIds.map((id) => hold(id, { opacity: 0.25 })).join(""),
    on: stagger(windowIds, "opacity", 0.25, 1, 3, 10),
    len: windowIds.length * 3 + 12,
  },
  {
    name: "bridge",
    off: hold(bridgeId, { opacity: 0 }) + plankIds.map((id) => hold(id, { opacity: 0 })).join(""),
    on:
      key(bridgeId, {
        opacity: [
          [0, 0],
          [12, 1],
        ],
      }) +
      plankIds
        .map((id, i) =>
          key(id, {
            opacity: [
              [0, 0],
              [i * 4, 0],
              [i * 4 + 8, 1],
            ],
            y: {
              f: [
                [0, PLANK_Y[i] - 20],
                [i * 4, PLANK_Y[i] - 20],
                [i * 4 + 12, PLANK_Y[i]],
              ],
              ease: BACK,
            },
          }),
        )
        .join(""),
    len: plankIds.length * 4 + 16,
  },
  {
    name: "tree",
    off: hold(treeId, { scaleX: 0, scaleY: 0 }),
    on: key(treeId, {
      scaleX: {
        f: [
          [0, 0],
          [26, 1],
        ],
        ease: BACK,
      },
      scaleY: {
        f: [
          [0, 0],
          [30, 1],
        ],
        ease: BACK,
      },
    }),
    len: 30,
  },
  {
    name: "lighthouse",
    off: hold(beamId, { opacity: 0 }) + hold(lampId, { opacity: 0.3 }),
    on:
      key(lampId, {
        opacity: [
          [0, 0.3],
          [8, 1],
        ],
      }) +
      key(beamId, {
        opacity: [
          [0, 0],
          [8, 0],
          [24, 1],
        ],
      }),
    len: 24,
  },
  {
    name: "birds",
    off: birdIds
      .map((id, i) => hold(id, { opacity: 0, x: BIRD_FROM[i][0], y: BIRD_FROM[i][1] }))
      .join(""),
    on: birdIds
      .map((id, i) =>
        key(id, {
          opacity: [
            [0, 0],
            [i * 6 + 10, 1],
          ],
          x: [
            [0, BIRD_FROM[i][0]],
            [i * 6 + 40, BIRD_TO[i][0]],
          ],
          y: [
            [0, BIRD_FROM[i][1]],
            [i * 6 + 40, BIRD_TO[i][1]],
          ],
        }),
      )
      .join(""),
    len: 52,
  },
  {
    name: "festival",
    off:
      hold(lightsId, { opacity: 0 }) +
      bulbIds.map((id) => hold(id, { scaleX: 0, scaleY: 0 })).join(""),
    on:
      key(lightsId, {
        opacity: [
          [0, 0],
          [10, 1],
        ],
      }) +
      bulbIds
        .map((id, i) => {
          const f = {
            f: [
              [0, 0],
              [i * 3 + 6, 0],
              [i * 3 + 18, 1],
            ],
            ease: BACK,
          };
          return key(id, { scaleX: f, scaleY: f });
        })
        .join(""),
    len: bulbIds.length * 3 + 20,
  },
];
const pieceAnims = PIECES.map((p) => [
  anim(`${p.name}-off`, 1, p.off),
  anim(`${p.name}-on`, p.len, p.on),
]);

// FX: one-shots. Each starts and ends at rest, so any still frame is calm.
const restFx = anim(
  "fx-rest",
  1,
  hold(sparkId, { opacity: 0, scaleX: 0.3, scaleY: 0.3 }) +
    hold(swayId, { rotation: 0 }) +
    burstIds.map((id) => hold(id, { opacity: 0, scaleX: 0.1, scaleY: 0.1 })).join("") +
    [farId, midId, nearId].map((id) => hold(id, { x: 0 })).join(""),
);
const rightFx = anim(
  "fx-right",
  40,
  key(sparkId, {
    opacity: [
      [0, 0],
      [6, 1],
      [26, 1],
      [40, 0],
    ],
    scaleX: {
      f: [
        [0, 0.3],
        [16, 1.15],
        [40, 1.3],
      ],
      ease: BACK,
    },
    scaleY: {
      f: [
        [0, 0.3],
        [16, 1.15],
        [40, 1.3],
      ],
      ease: BACK,
    },
    rotation: [
      [0, 0],
      [40, 0.5],
    ],
  }),
);
const retryFx = anim(
  "fx-retry",
  48,
  key(swayId, {
    rotation: [
      [0, 0],
      [12, 0.07],
      [26, -0.05],
      [38, 0.02],
      [48, 0],
    ],
  }),
);
const celebrateFx = anim(
  "fx-celebrate",
  150,
  burstIds
    .map((id, i) => {
      const t = i * 22;
      const s = [
        [0, 0.1],
        [t + 4, 0.1],
        [t + 34, 1.15],
        [t + 70, 1.4],
      ];
      return key(id, {
        opacity: [
          [0, 0],
          [t + 4, 0],
          [t + 8, 1],
          [t + 44, 1],
          [t + 74, 0],
        ],
        scaleX: s,
        scaleY: s,
      });
    })
    .join("") +
    // Camera dolly: three depths drift at three speeds, then settle home.
    key(farId, {
      x: [
        [0, 0],
        [70, -8],
        [150, 0],
      ],
    }) +
    key(midId, {
      x: [
        [0, 0],
        [70, -18],
        [150, 0],
      ],
    }) +
    key(nearId, {
      x: [
        [0, 0],
        [70, -36],
        [150, 0],
      ],
    }),
);

// ================= state machine =================
const trig = (state, prop) =>
  `<StateTransition stateToId="${state}" enableEarlyExit="true"><TransitionViewModelCondition><TransitionPropertyViewModelComparator><BindablePropertyTrigger><DataBindContext sourcePathIds="2:1-${prop}" propertyKey="686"/></BindablePropertyTrigger></TransitionPropertyViewModelComparator><TransitionValueTriggerComparator/></TransitionViewModelCondition></StateTransition>`;
const cond = (op, value) =>
  `<TransitionViewModelCondition opValue="${op}"><TransitionPropertyViewModelComparator><BindablePropertyNumber><DataBindContext sourcePathIds="2:1-2:2" propertyKey="636"/></BindablePropertyNumber></TransitionPropertyViewModelComparator><TransitionValueNumberComparator value="${value}"/></TransitionViewModelCondition>`;
// From AnyState, like expedition-world: a condition that stays true does not re-enter the state it already holds.
// Several conditions in one transition are ANDed.
const num = (state, duration, ...conds) =>
  `<StateTransition stateToId="${state}" duration="${duration}" enableEarlyExit="true">${conds.map(([op, v]) => cond(op, v)).join("")}</StateTransition>`;
const en = (state, value) =>
  `<StateTransition stateToId="${state}" duration="400" enableEarlyExit="true"><TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyEnum><DataBindContext sourcePathIds="2:1-2:3" propertyKey="637"/></BindablePropertyEnum></TransitionPropertyViewModelComparator><TransitionValueEnumComparator value="${value}"/></TransitionViewModelCondition></StateTransition>`;

let sid = 30;
const st = () => `5:${sid++}`;
const layers = [];
{
  const ids = skyAnims.map(() => st());
  layers.push(
    `<StateMachineLayer name="Sky" id="5:2"><AnyState x="0" y="-120">${ids.map((s, i) => en(s, `0:7${i}`)).join("")}</AnyState><ExitState x="160" y="-120"/><EntryState x="0" y="0"><StateTransition stateToId="${ids[0]}"/></EntryState>${ids.map((s, i) => `<AnimationState x="${120 * i}" y="120" animationId="${skyAnims[i]}" id="${s}"/>`).join("")}</StateMachineLayer>`,
  );
}
{
  const ids = lightAnims.map(() => st());
  const BANDS = [
    [["lessThan", 2]],
    [
      ["greaterThanOrEqual", 2],
      ["lessThan", 4],
    ],
    [
      ["greaterThanOrEqual", 4],
      ["lessThan", 6],
    ],
    [["greaterThanOrEqual", 6]],
  ];
  layers.push(
    `<StateMachineLayer name="Light" id="5:3"><AnyState x="0" y="-120">${ids.map((s, i) => num(s, 900, ...BANDS[i])).join("")}</AnyState><ExitState x="160" y="-120"/><EntryState x="0" y="0"><StateTransition stateToId="${ids[0]}"/></EntryState>${ids.map((s, i) => `<AnimationState x="${140 * i}" y="120" animationId="${lightAnims[i]}" id="${s}"/>`).join("")}</StateMachineLayer>`,
  );
}
PIECES.forEach((p, i) => {
  const [offA, onA] = pieceAnims[i];
  const off = st();
  const on = st();
  layers.push(
    `<StateMachineLayer name="Piece-${p.name}" id="5:${4 + i}"><AnyState x="0" y="-120">${num(on, 0, ["greaterThanOrEqual", i + 1])}${num(off, 300, ["lessThan", i + 1])}</AnyState><ExitState x="160" y="-120"/><EntryState x="0" y="0"><StateTransition stateToId="${off}"/></EntryState><AnimationState x="0" y="120" animationId="${offA}" id="${off}"/><AnimationState x="160" y="120" animationId="${onA}" id="${on}"/></StateMachineLayer>`,
  );
});
{
  const [rest, r, n, c] = [st(), st(), st(), st()];
  layers.push(
    `<StateMachineLayer name="Fx" id="5:20"><AnyState x="0" y="-120">${trig(r, "2:4")}${trig(n, "2:5")}${trig(c, "2:6")}</AnyState><ExitState x="160" y="-120"/><EntryState x="0" y="0"><StateTransition stateToId="${rest}"/></EntryState><AnimationState x="0" y="120" animationId="${restFx}" id="${rest}"/><AnimationState x="140" y="120" animationId="${rightFx}" id="${r}"/><AnimationState x="280" y="120" animationId="${retryFx}" id="${n}"/><AnimationState x="420" y="120" animationId="${celebrateFx}" id="${c}"/></StateMachineLayer>`,
  );
}

// ================= document =================
const rml = `<Rive version="1" kind="fragment">
<!-- GENERATED by scripts/rive/generate-studio-scene-rml.mjs: edit the generator, not this file.
     Language Studio scene (bcpss-teachers/language-studio/studio-play.js). View model "StudioScene":
       built      number  0-6  pieces built so far (windows, bridge, tree, lighthouse, birds, festival lights);
                              the sun rises at 2, 4 and 6. The host only ever raises it during an activity.
       domain     enum    listening | reading | speaking | writing   sky colours
       right      trigger sparkle over the bridge (the activity itself marked an answer right)
       retry      trigger the tree sways (a nudge, never a verdict)
       celebrate  trigger fireworks and a slow camera drift (the activity called done())
     No words or numbers are drawn. The HTML scene art and the activity's own feedback carry the meaning. -->
<DataEnumCustom name="StudioDomain" id="0:60">${DOMAINS.map((d, i) => `<DataEnumValue id="0:7${i}" key="${d}" value="${d}"/>`).join("")}</DataEnumCustom>
<Artboard defaultStateMachineId="5:1" viewModelId="2:1" viewModelInstanceId="2:9" styleId="0:5" width="${W}" height="${H}" clip="true" name="StudioScene" id="0:1">
<LayoutComponentStyle name="StudioScene Style" id="0:5"/>
${[sky, stars, sun, far, festival, mid, lighthouse, river, ripples, bridge, planks, birds, tree, veil, spark, bursts, near].reverse().join("")}
<StateMachine name="StudioScene" id="5:1">${layers.join("\n")}</StateMachine>
${anims.join("\n")}
</Artboard>
<ViewModel defaultInstanceId="2:9" name="StudioScene" id="2:1">
  <ViewModelPropertyNumber name="built" id="2:2"/>
  <ViewModelPropertyEnumCustom enumId="0:60" name="domain" id="2:3"/>
  <ViewModelPropertyTrigger name="right" id="2:4"/>
  <ViewModelPropertyTrigger name="retry" id="2:5"/>
  <ViewModelPropertyTrigger name="celebrate" id="2:6"/>
  <ViewModelInstance exports="true" name="Default" id="2:9">
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="2:2"/>
    <ViewModelInstanceEnum propertyValue="0:70" viewModelPropertyId="2:3"/>
    <ViewModelInstanceTrigger viewModelPropertyId="2:4"/>
    <ViewModelInstanceTrigger viewModelPropertyId="2:5"/>
    <ViewModelInstanceTrigger viewModelPropertyId="2:6"/>
  </ViewModelInstance>
</ViewModel>
</Rive>
`;

const contract = {
  id: "studio-scene",
  artboard: "StudioScene",
  stateMachine: "StudioScene",
  purpose:
    "The living scene at the top of every Language Studio activity on thelanguagepage.com. A river town at dusk builds itself as the student works (window lights, bridge, tree, lighthouse, birds, festival lights) while the sun rises; a sparkle marks a right answer, the tree sways on a retry, fireworks and a slow parallax camera drift mark finishing. It mirrors state the activity already showed through studio-signals.js; it never decides whether an answer is right, and shows no score, count, ranking or timer.",
  fallback:
    "The domain scene SVG from shared/activity-art.js (domainArt) that the hero always renders, plus the activity's own feedback line and aria-live announcements.",
  usedBy: ["bcpss-teachers/language-studio/studio-play.js"],
  viewModel: {
    name: "StudioScene",
    properties: {
      built: {
        type: "number",
        range: [0, 6],
        source:
          "studio-play.js: pieces built so far in this activity. From the activity's own progress meter when it has one (share of items done, scaled to 0-5), otherwise one per right answer up to 5; 6 when the activity calls done(). Never lowered during an activity.",
      },
      domain: {
        type: "enum",
        values: DOMAINS,
        source:
          "The activity's own domain label (Listening/Reading/Speaking/Writing); Vocabulary and Game use reading.",
      },
      right: {
        type: "trigger",
        source: "studio-signals.js emits right when the activity itself marked an answer correct",
      },
      retry: {
        type: "trigger",
        source:
          "studio-signals.js emits retry when the activity itself marked an answer not yet right; a nudge, not a verdict",
      },
      celebrate: { type: "trigger", source: "studio-app.js when the activity calls ctx.done()" },
    },
  },
};

writeFileSync(join(DIR, "rive.yaml"), "name: studio-scene\nmain: StudioScene\n");
writeFileSync(join(DIR, "studio-scene.rml"), rml);
writeFileSync(join(DIR, "contract.json"), `${JSON.stringify(contract, null, 2)}\n`);
console.log(
  `wrote rive/studio-scene (${rml.length} bytes RML, ${anims.length} animations, ${layers.length} layers)`,
);
