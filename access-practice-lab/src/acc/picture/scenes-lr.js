// Listening and reading pictures. A SCENE (400 x 250) sets the situation of a stimulus and names its objects; a CARD
// (160 x 120) pictures one answer choice, one step or one token. Rule for every card set: each choice gets an equally
// detailed picture with the same background, so no picture stands out as the answer.
import {
  C,
  HAIR,
  SKIN,
  arrow,
  bench,
  bigFace,
  bus,
  busStop,
  car,
  clock,
  cloud,
  door,
  flag,
  foil,
  fog,
  ground,
  kite,
  kiteString,
  label,
  lamp,
  lighthouse,
  magnet,
  obj,
  paperClip,
  person,
  puppetBird,
  sheetScreen,
  sky,
  spoon,
  sun,
  table,
  tree,
  wall,
} from "./art-kit.js";

// Recurring cast (one look per name across every picture).
export const CAST = {
  mei: { skin: SKIN[1], hair: HAIR.black, style: "long", shirt: C.coral, pants: C.ink },
  tomas: { skin: SKIN[2], hair: HAIR.brown, style: "short", shirt: C.teal, pants: "#3B5873" },
  amara: { skin: SKIN[4], hair: HAIR.black, style: "curly", shirt: C.amber, pants: C.ink },
  ben: { skin: SKIN[0], hair: HAIR.blond, style: "short", shirt: C.blue, pants: "#3B5873" },
  teacher: { skin: SKIN[3], hair: HAIR.black, style: "bun", shirt: C.tealDark, pants: C.ink },
  kiran: { skin: SKIN[2], hair: HAIR.black, style: "bun", shirt: C.coral, pants: C.ink },
  okafor: {
    skin: SKIN[4],
    hair: HAIR.black,
    style: "hijab",
    shirt: C.teal,
    pants: C.ink,
    skirt: true,
  },
  manKind: { skin: SKIN[3], hair: HAIR.gray, style: "bald", shirt: C.green, pants: C.ink },
  diego: { skin: SKIN[2], hair: HAIR.black, style: "cap", shirt: C.green, pants: C.ink },
  ines: { skin: SKIN[1], hair: HAIR.brown, style: "long", shirt: C.blue, pants: C.ink },
};
const P = (who, opts) => person({ ...CAST[who], ...opts });

const park = () => `${sky(160, 120)}${ground(92, { w: 160, h: 120 })}${tree(140, 96, 0.55)}`;
const parkWide = () =>
  `${sky()}${sun(340, 44)}${cloud(90, 50, 1.1)}${cloud(250, 36, 0.8)}${ground(178)}${tree(44, 190, 1.1)}${tree(360, 186, 0.9)}`;

export const SCENES = {
  // ── b35-listen-01 ──────────────────────────────────────────────────────────
  "park-kite": {
    title: "Mei and Tomás at the park",
    alt: "A park on a sunny day. Mei holds a red kite. Her brother Tomás stands next to her. There are trees and a wide grassy field.",
    objects: [
      ["mei", "Mei"],
      ["tomas", "Tomás"],
      ["kite", "the red kite"],
      ["field", "the field"],
      ["trees", "the trees"],
    ],
    draw: () =>
      `${parkWide()}${obj("field", `<rect x="110" y="196" width="180" height="20" fill="none"/>`)}${obj("trees", tree(300, 190, 0.7))}${obj("mei", P("mei", { x: 170, y: 214, s: 0.85, arms: "hold" }))}${obj("kite", kite(170, 150, 0.9, { tail: true }))}${obj("tomas", P("tomas", { x: 222, y: 214, s: 0.88, arms: "down" }))}`,
  },
  "magnet-table": {
    title: "A magnet test",
    alt: "A teacher stands at a table. On the table are a red magnet, a paper clip, a plastic spoon and a piece of aluminum foil.",
    objects: [
      ["teacher", "the teacher"],
      ["magnet", "the magnet"],
      ["clip", "the paper clip"],
      ["spoon", "the plastic spoon"],
      ["foil", "the aluminum foil"],
    ],
    draw: () =>
      `${wall(170)}<rect x="40" y="36" width="120" height="74" rx="4" fill="${C.tealDark}" stroke="${C.ink}" stroke-width="2"/>${obj("teacher", P("teacher", { x: 120, y: 232, s: 1.05, arms: "hold" }))}${table(170, 232, 190)}${obj("magnet", magnet(205, 188, 1.3))}${obj("clip", paperClip(245, 186, 1.4))}${obj("spoon", spoon(285, 186, 1.2))}${obj("foil", foil(330, 186, 1.3))}`,
  },
  "survey-front": {
    title: "Amara and Ben share a survey",
    alt: "Amara and her partner Ben stand at the front of a classroom next to a big poster with the title Our Pet Survey.",
    objects: [
      ["amara", "Amara"],
      ["ben", "Ben"],
      ["poster", "the survey poster"],
    ],
    draw: () =>
      `${wall(178)}${obj("poster", `<rect x="150" y="34" width="120" height="96" rx="4" fill="${C.white}" stroke="${C.ink}" stroke-width="2"/>${label(210, 58, "Our Pet Survey", { size: 12 })}<path d="M166 72 h88 M166 90 h88 M166 108 h88" stroke="${C.stone}" stroke-width="2"/>`)}${obj("amara", P("amara", { x: 110, y: 236, s: 1.05, arms: "point" }))}${obj("ben", P("ben", { x: 312, y: 236, s: 1.05, arms: "down" }))}`,
  },
  // ── b68-listen-02 ──────────────────────────────────────────────────────────
  "hallway-talk": {
    title: "Diego and Mei talk at school",
    alt: "Two students, Diego and Mei, talk in a school hallway next to lockers. Mei holds a late pass.",
    objects: [
      ["diego", "Diego"],
      ["mei", "Mei"],
      ["pass", "the late pass"],
    ],
    draw: () =>
      `${wall(180, { color: "#EAF2F2" })}${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${20 + i * 42}" y="70" width="38" height="110" rx="2" fill="${C.skyDeep}" stroke="${C.inkSoft}" stroke-width="1.3"/><rect x="${48 + i * 42}" y="118" width="4" height="12" fill="${C.inkSoft}"/>`).join("")}${obj("diego", P("diego", { x: 170, y: 232, s: 1.05, arms: "out", expr: "open" }))}${obj("mei", P("mei", { x: 300, y: 232, s: 1.05, flip: true, arms: "hold", expr: "smile" }))}${obj("pass", `<rect x="284" y="166" width="20" height="13" rx="2" fill="${C.amber}" stroke="${C.ink}" stroke-width="1.2"/>`)}`,
  },
  beach: {
    title: "A beach on a sunny afternoon",
    alt: "A sunny beach. Sand is on the left and the ocean is on the right, under a clear sky.",
    objects: [
      ["sun", "the sun"],
      ["sand", "the sand (land)"],
      ["sea", "the ocean (water)"],
    ],
    draw: () =>
      `${sky()}${obj("sun", sun(200, 46, 20))}${obj("sand", `<path d="M0 160 H210 Q230 190 200 250 H0Z" fill="${C.sand}"/>`)}${obj("sea", `<path d="M210 160 H400 V250 H200 Q230 190 210 160Z" fill="${C.water}"/><path d="M240 190 q14 -5 28 0 t28 0 M300 220 q14 -5 28 0 t28 0" stroke="${C.white}" stroke-width="2" fill="none"/>`)}${tree(60, 170, 0.8)}`,
  },
  // ── b35-read-01 ────────────────────────────────────────────────────────────
  "puppet-setup": {
    title: "Getting ready for the shadow show",
    alt: "In a school hallway, Kiran holds a black bird puppet on a long stick. Tomás stands beside her. A lamp shines toward a white sheet.",
    objects: [
      ["kiran", "Kiran"],
      ["tomas", "Tomás"],
      ["bird", "the bird puppet on a stick"],
      ["lamp", "the lamp"],
      ["sheet", "the white sheet"],
    ],
    draw: () =>
      `${wall(184, { color: "#EFE6D6" })}${obj("lamp", lamp(40, 236))}${obj("sheet", sheetScreen(270, 210, 110, 120))}${obj("kiran", P("kiran", { x: 150, y: 236, s: 1, arms: "reach" }))}${obj("bird", puppetBird(186, 158, 1))}${obj("tomas", P("tomas", { x: 222, y: 236, s: 1 }))}`,
  },
  lighthouse: {
    title: "Gull Rock in the fog",
    alt: "A small lighthouse stands on a rocky island at sunset. Thick fog covers the water. A girl, Ines, stands on the stone steps.",
    objects: [
      ["lighthouse", "the lighthouse"],
      ["rocks", "the rocks"],
      ["fog", "the fog"],
      ["ines", "Ines"],
    ],
    draw: () =>
      `${sky(400, 250, { night: true })}<circle cx="330" cy="150" r="22" fill="${C.coral}" opacity=".7"/><rect y="170" width="400" height="80" fill="${C.waterDark}"/>${obj("rocks", `<path d="M90 250 Q110 176 200 170 Q290 176 310 250Z" fill="${C.stoneDark}" stroke="${C.ink}" stroke-width="1.5"/>`)}${obj("lighthouse", lighthouse(200, 182))}${obj("ines", P("ines", { x: 252, y: 214, s: 0.6, expr: "neutral" }))}${obj("fog", fog(170, 90))}`,
  },
};

// ── cards ────────────────────────────────────────────────────────────────────
export const CARDS = {
  // b35l01-1: Why did the kite stay on the grass at first? Each card pictures only its own cause, and NO card shows the
  // kite resting on the grass (that is the stem's end state, so showing it on one card would point at that card).
  "kite-string-broken": {
    alt: "Mei holds the red kite. Its string hangs down, snapped in two.",
    draw: () =>
      `${park()}${person({ ...CAST.mei, x: 58, y: 108, s: 0.5, arms: "up" })}${kite(58, 40, 0.5, { tail: false })}<path d="M58 53 q4 10 -2 18" stroke="${C.ink}" stroke-width="1.3" fill="none"/><path d="M50 74 l5 3 m-1 -7 l5 2" stroke="${C.red}" stroke-width="1.6"/><path d="M96 92 q6 -6 12 -2" stroke="${C.ink}" stroke-width="1.3" fill="none"/>`,
  },
  "kite-weak-wind": {
    alt: "Mei holds a kite up high. A flag beside her hangs down because there is almost no wind.",
    draw: () =>
      `${park()}${flag(118, 96, { limp: true })}${person({ ...CAST.mei, x: 58, y: 108, s: 0.5, arms: "up" })}${kite(58, 40, 0.5, { tail: false })}`,
  },
  "kite-in-tree": {
    alt: "A kite stuck in the branches of a tree.",
    draw: () =>
      `${sky(160, 120)}${ground(92, { w: 160, h: 120 })}${tree(84, 100, 0.95)}${kite(90, 40, 0.55, { angle: 20 })}`,
  },
  "kite-too-big": {
    alt: "Mei holds up a kite that is much bigger than she is.",
    draw: () =>
      `${park()}${kite(86, 52, 1.45, { tail: false })}${person({ ...CAST.mei, x: 58, y: 108, s: 0.5, arms: "up" })}`,
  },
  // b35l01-2: order of events
  "kite-on-grass": {
    alt: "A kite lying on the grass while Mei and Tomás watch.",
    draw: () =>
      `${park()}${kite(80, 94, 0.55, { angle: 80, tail: false })}${person({ ...CAST.mei, x: 36, y: 110, s: 0.5 })}${person({ ...CAST.tomas, x: 120, y: 110, s: 0.52, flip: true })}`,
  },
  "tomas-runs": {
    alt: "Tomás runs across the field and the kite rises behind him.",
    draw: () =>
      `${park()}${person({ ...CAST.tomas, x: 104, y: 110, s: 0.55, legs: "run", arms: "reach", flip: false })}${kite(38, 34, 0.6, { angle: -20 })}${kiteString(40, 52, 122, 74, -10)}`,
  },
  "string-breaks": {
    alt: "The kite string snaps and the kite flies over the trees.",
    draw: () =>
      `${park()}${kite(118, 24, 0.55, { angle: 25 })}<path d="M60 70 l8 -6 M64 76 l8 -4" stroke="${C.red}" stroke-width="2"/>${person({ ...CAST.tomas, x: 50, y: 110, s: 0.52, arms: "up", expr: "open" })}`,
  },
  "man-returns-kite": {
    alt: "A kind man gives the red kite back to Mei and Tomás.",
    draw: () =>
      `${park()}${person({ ...CAST.manKind, x: 118, y: 110, s: 0.56, arms: "reach", flip: true })}${kite(86, 64, 0.5, { tail: false, angle: -40 })}${person({ ...CAST.mei, x: 40, y: 110, s: 0.5 })}${person({ ...CAST.tomas, x: 66, y: 110, s: 0.5 })}`,
  },
  // b35l01-3: feelings (faces only)
  "face-proud": {
    alt: "A proud face: a big closed-eye smile.",
    draw: () => `<rect width="160" height="120" fill="${C.sky}"/>${bigFace("proud")}`,
  },
  "face-happy": {
    alt: "A happy face: an open smile.",
    draw: () => `<rect width="160" height="120" fill="${C.sky}"/>${bigFace("happy")}`,
  },
  "face-worried": {
    alt: "A worried face: raised eyebrows and a tight mouth.",
    draw: () => `<rect width="160" height="120" fill="${C.sky}"/>${bigFace("worried")}`,
  },
  "face-sad": {
    alt: "A sad face with a tear.",
    draw: () => `<rect width="160" height="120" fill="${C.sky}"/>${bigFace("sad")}`,
  },
  // b35l01-5: objects in the magnet test
  "obj-clip": {
    alt: "A paper clip.",
    draw: () => `<rect width="160" height="120" fill="${C.paper}"/>${paperClip(80, 62, 3)}`,
  },
  "obj-spoon": {
    alt: "A plastic spoon.",
    draw: () => `<rect width="160" height="120" fill="${C.paper}"/>${spoon(80, 66, 2.6)}`,
  },
  "obj-foil": {
    alt: "A crumpled piece of aluminum foil.",
    draw: () => `<rect width="160" height="120" fill="${C.paper}"/>${foil(80, 62, 3)}`,
  },
  // b68l02-1: Why did Mei miss her first bus?
  "alarm-dark": {
    alt: "A dark bedroom at night with an alarm clock and a lamp that is off.",
    draw: () =>
      `<rect width="160" height="120" fill="${C.night}"/><rect x="0" y="86" width="160" height="34" fill="#3D5C76"/>${clock(80, 62, 1.5, { dark: true })}<path d="M112 46 h16 l-4 14 h-8z" fill="${C.stone}"/><rect x="118" y="60" width="4" height="26" fill="${C.stone}"/>`,
  },
  "bus-never-came": {
    alt: "An empty bus stop on a quiet street.",
    draw: () =>
      `${sky(160, 120)}<rect y="88" width="160" height="32" fill="#8C99A4"/>${busStop(60, 92)}${bench(110, 92, 0.7)}`,
  },
  "office-stop": {
    alt: "A school office with a front desk.",
    draw: () =>
      `${wall(88, { w: 160 })}<rect x="20" y="20" width="56" height="18" rx="2" fill="${C.teal}"/>${label(48, 33, "OFFICE", { size: 10, color: C.white })}<rect x="40" y="58" width="96" height="32" fill="${C.wood}" stroke="${C.ink}" stroke-width="1.5"/>${person({ ...CAST.teacher, x: 110, y: 62, s: 0.42 })}`,
  },
  "neighbor-drives-past": {
    alt: "A car driving past a bus stop.",
    draw: () =>
      `${sky(160, 120)}<rect y="88" width="160" height="32" fill="#8C99A4"/>${busStop(30, 92)}${car(100, 112, 0.8)}<path d="M140 96 h12 M136 102 h14" stroke="${C.inkSoft}" stroke-width="2"/>`,
  },
  // b68l02-3: steps of a sea breeze (one change per card)
  "breeze-1": {
    alt: "The sun shines on the land and the water. A thermometer on the land reads higher than one in the water.",
    draw: () => breeze({ thermo: true }),
  },
  "breeze-2": {
    alt: "Wavy lines show warm air just above the land.",
    draw: () => breeze({ warm: true }),
  },
  "breeze-3": {
    alt: "Arrows show warm air rising up from the land.",
    draw: () => breeze({ warm: true, rise: true }),
  },
  "breeze-4": {
    alt: "A letter L marks low pressure near the ground over the land.",
    draw: () => breeze({ low: true }),
  },
  "breeze-5": {
    alt: "An arrow shows cooler air moving from the sea toward the land.",
    draw: () => breeze({ inflow: true }),
  },
  // b35r01-1: events in the shadow show
  "puppet-blob": {
    alt: "Kiran and Tomás look at a blurry gray blob on the white sheet.",
    draw: () =>
      `${wall(96, { w: 160 })}${sheetScreen(86, 92, 66, 64, `<ellipse cx="119" cy="58" rx="16" ry="12" fill="${C.gray}" opacity=".7"/>`)}${person({ ...CAST.kiran, x: 34, y: 112, s: 0.46, expr: "neutral" })}${person({ ...CAST.tomas, x: 60, y: 112, s: 0.46, expr: "neutral" })}`,
  },
  "puppet-ask": {
    alt: "Kiran raises her hand to ask Ms. Okafor for help.",
    draw: () =>
      `${wall(96, { w: 160 })}${person({ ...CAST.kiran, x: 48, y: 112, s: 0.5, arms: "raise" })}${person({ ...CAST.okafor, x: 112, y: 112, s: 0.56, flip: true })}`,
  },
  "puppet-closer": {
    alt: "Tomás carries the bird puppet closer to the sheet.",
    draw: () =>
      `${wall(96, { w: 160 })}${sheetScreen(100, 92, 54, 64)}${person({ ...CAST.tomas, x: 66, y: 112, s: 0.5, legs: "walk", arms: "reach" })}${puppetBird(86, 64, 0.6)}${arrow(30, 40, 60, 40, C.teal)}`,
  },
  "puppet-gasp": {
    alt: "The class sits in the dark and gasps as the bird shadow flies across the sheet.",
    draw: () =>
      `<rect width="160" height="120" fill="${C.night}"/>${sheetScreen(40, 70, 80, 56, `<path d="M64 40 q8 -12 16 -4 q10 -14 20 -6 q-8 4 -10 10 q-14 4 -26 0z" fill="${C.ink}"/>`)}${[24, 52, 80, 108, 136].map((x) => `<circle cx="${x}" cy="104" r="9" fill="${C.inkSoft}"/><circle cx="${x}" cy="124" r="14" fill="${C.inkSoft}"/>`).join("")}`,
  },
  // b35r01-4: the two changes (zone pictures match the zone labels only)
  "shadow-sharp": {
    alt: "A bird shadow with sharp, clear edges on the sheet.",
    draw: () =>
      `${wall(110, { w: 160 })}${sheetScreen(30, 104, 100, 84, `<path d="M58 60 q10 -16 22 -6 q12 -18 24 -8 q-10 4 -12 12 q8 0 12 6 q-18 6 -34 2z" fill="${C.ink}"/>`)}`,
  },
  "shadow-big": {
    alt: "A very big bird shadow that fills the sheet.",
    draw: () =>
      `${wall(110, { w: 160 })}${sheetScreen(30, 104, 100, 84, `<path d="M36 72 q16 -30 40 -12 q20 -32 46 -14 q-16 8 -20 20 q14 0 20 12 q-36 10 -86 -6z" fill="${C.ink}" opacity=".85"/>`)}`,
  },
  // b35r01-7: what students bring
  "bring-name-tag": {
    alt: "A name tag.",
    draw: () =>
      `<rect width="160" height="120" fill="${C.paper}"/><rect x="42" y="34" width="76" height="52" rx="6" fill="${C.white}" stroke="${C.ink}" stroke-width="2"/><rect x="42" y="34" width="76" height="16" rx="6" fill="${C.teal}"/>${label(80, 46, "HELLO", { size: 10, color: C.white })}<path d="M52 70 h56" stroke="${C.inkSoft}" stroke-width="2"/>`,
  },
  "bring-folder": {
    alt: "A reading folder with a book inside.",
    draw: () =>
      `<rect width="160" height="120" fill="${C.paper}"/><path d="M38 36 h30 l6 6 h48 v50 h-84z" fill="${C.amber}" stroke="${C.ink}" stroke-width="2"/><rect x="58" y="50" width="40" height="30" fill="${C.white}" stroke="${C.ink}" stroke-width="1.2"/><path d="M78 50 v30" stroke="${C.ink}"/>`,
  },
  "bring-drawing": {
    alt: "A drawing of a sun and a house on paper.",
    draw: () =>
      `<rect width="160" height="120" fill="${C.paper}"/><rect x="40" y="24" width="80" height="70" fill="${C.white}" stroke="${C.ink}" stroke-width="2"/><circle cx="100" cy="42" r="8" fill="${C.amber}"/><path d="M54 82 v-18 l14 -12 l14 12 v18z" fill="${C.coral}" stroke="${C.ink}" stroke-width="1.2"/>`,
  },
  "bring-lunch": {
    alt: "A lunch box.",
    draw: () =>
      `<rect width="160" height="120" fill="${C.paper}"/><rect x="44" y="44" width="72" height="46" rx="6" fill="${C.teal}" stroke="${C.ink}" stroke-width="2"/><path d="M66 44 v-8 h28 v8" stroke="${C.ink}" stroke-width="3" fill="none"/><path d="M44 60 h72" stroke="${C.ink}" stroke-width="1.5"/>`,
  },
};

function breeze({ thermo = false, warm = false, rise = false, low = false, inflow = false } = {}) {
  let s = `${sky(160, 120)}${sun(80, 20, 10)}<path d="M0 82 H84 Q92 96 84 120 H0Z" fill="${C.sand}"/><path d="M84 82 H160 V120 H84 Q92 96 84 82Z" fill="${C.water}"/>`;
  if (thermo)
    s += `<rect x="36" y="44" width="8" height="34" rx="4" fill="${C.white}" stroke="${C.ink}" stroke-width="1.2"/><rect x="38" y="50" width="4" height="26" fill="${C.red}"/><rect x="118" y="44" width="8" height="34" rx="4" fill="${C.white}" stroke="${C.ink}" stroke-width="1.2"/><rect x="120" y="66" width="4" height="10" fill="${C.blue}"/>`;
  if (warm)
    s += `<path d="M14 72 q6 -5 12 0 t12 0 t12 0 t12 0 t12 0" stroke="${C.coral}" stroke-width="2.5" fill="none"/><path d="M14 62 q6 -5 12 0 t12 0 t12 0 t12 0 t12 0" stroke="${C.coral}" stroke-width="2.5" fill="none" opacity=".6"/>`;
  if (rise) s += `${arrow(30, 58, 30, 30, C.coral)}${arrow(56, 58, 56, 30, C.coral)}`;
  if (low)
    s += `<circle cx="42" cy="68" r="12" fill="${C.white}" stroke="${C.ink}" stroke-width="1.5"/>${label(42, 73, "L", { size: 14, weight: 700 })}`;
  if (inflow) s += arrow(140, 70, 70, 70, C.blue);
  return s;
}
