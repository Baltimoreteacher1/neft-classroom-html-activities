// Speaking and writing pictures. Most of these items already DESCRIBE a picture in words ("Look at the four scenes
// below", "Picture 1: ..."); these drawings show exactly what the words say and nothing more, so the task (retell,
// describe, narrate, explain) is unchanged while the reading load drops. Panels are cards shown as a numbered strip.
import {
  C,
  HAIR,
  SKIN,
  arrow,
  balloon,
  banana,
  bench,
  box,
  building,
  bus,
  busStop,
  car,
  cloud,
  crosswalk,
  dog,
  door,
  fence,
  grainSack,
  ground,
  house,
  kite,
  kiteString,
  kitten,
  label,
  mitten,
  obj,
  orange,
  paperBoat,
  person,
  pool,
  rain,
  road,
  sky,
  sun,
  table,
  towelBundle,
  tree,
  umbrella,
  wall,
  willow,
} from "./art-kit.js";

const CAST = {
  amara35: { skin: SKIN[4], hair: HAIR.black, style: "curly", shirt: C.amber, pants: C.ink },
  boy: { skin: SKIN[1], hair: HAIR.brown, style: "short", shirt: C.blue, pants: C.ink },
  vendor: {
    skin: SKIN[2],
    hair: HAIR.black,
    style: "bun",
    shirt: C.paper,
    pants: C.ink,
    apron: C.green,
    skirt: true,
  },
  kofi: { skin: SKIN[4], hair: HAIR.black, style: "short", shirt: C.blue, pants: C.blue },
  lin: { skin: SKIN[0], hair: HAIR.black, style: "bun", shirt: C.teal, pants: C.teal },
  guard: {
    skin: SKIN[3],
    hair: HAIR.black,
    style: "bun",
    shirt: C.paper,
    pants: C.ink,
    vest: "#E8D23B",
  },
  amara68: { skin: SKIN[3], hair: HAIR.black, style: "hijab", shirt: C.coral, pants: C.ink },
  omar: { skin: SKIN[3], hair: HAIR.black, style: "short", shirt: C.blue, pants: C.ink },
  mom: {
    skin: SKIN[3],
    hair: HAIR.black,
    style: "hijab",
    shirt: C.teal,
    pants: C.ink,
    skirt: true,
  },
  girl: { skin: SKIN[1], hair: HAIR.auburn, style: "long", shirt: C.amber, pants: C.ink },
  samir: { skin: SKIN[2], hair: HAIR.black, style: "short", shirt: C.teal, pants: C.ink },
  dalia: { skin: SKIN[2], hair: HAIR.black, style: "long", shirt: C.coral, pants: C.ink },
  ming: { skin: SKIN[0], hair: HAIR.black, style: "short", shirt: C.coral, pants: C.ink },
  rosa: { skin: SKIN[2], hair: HAIR.brown, style: "bun", shirt: C.teal, pants: C.ink },
  tomas68: { skin: SKIN[2], hair: HAIR.black, style: "short", shirt: C.amber, pants: C.woodDark },
  partner: { skin: SKIN[2], hair: HAIR.black, style: "curly", shirt: C.teal, pants: C.ink },
};
const P = (who, opts) => person({ ...CAST[who], ...opts });
const cold = () =>
  `${sky(160, 120)}<rect y="92" width="160" height="28" fill="${C.stone}"/><path d="M0 92 H160" stroke="${C.stoneDark}" stroke-width="2"/>`;
const rainy = () =>
  `${sky(160, 120, { rain: true })}${building(0, 96, 70, 96, { color: "#D9C8B0" })}<rect y="94" width="160" height="26" fill="${C.stone}"/>${rain(0, 0, 160, 96, 18)}`;

export const SCENES = {
  "market-day": {
    title: "An outdoor market on a sunny day",
    alt: "An outdoor market. In front, a woman in a green apron sells oranges and bananas from a wooden table. A brown dog sleeps under the table. Behind her, a man holds a red balloon. Two children stand near a blue umbrella and look at a toy kite. Three tall trees are in the background.",
    objects: [
      ["vendor", "the woman in a green apron"],
      ["fruit", "oranges and bananas"],
      ["dog", "the sleeping brown dog"],
      ["balloon", "the man with a red balloon"],
      ["children", "two children"],
      ["umbrella", "the blue umbrella"],
      ["kite", "the toy kite"],
      ["trees", "three tall trees"],
    ],
    draw: () =>
      `${sky()}${sun(360, 40)}${ground(150)}${obj("trees", `${tree(60, 160, 1.3)}${tree(200, 156, 1.4)}${tree(340, 160, 1.3)}`)}${obj("balloon", `${P("boy", { x: 120, y: 190, s: 0.75, arms: "raise", shirt: C.green })}${balloon(132, 92, C.red)}`)}${obj("umbrella", umbrella(300, 200, C.blue, 1.1))}${obj("children", `${P("boy", { x: 278, y: 212, s: 0.62, shirt: C.coral })}${P("amara35", { x: 324, y: 212, s: 0.6 })}`)}${obj("kite", kite(302, 170, 0.45, { tail: false, color: C.amber }))}${obj("vendor", P("vendor", { x: 120, y: 242, s: 1.05, arms: "hold" }))}${table(150, 244, 120)}${obj("fruit", `${orange(170, 196, 6)}${orange(182, 196, 6)}${orange(176, 188, 6)}${banana(222, 197, 1.3)}${banana(238, 197, 1.3)}`)}${obj("dog", dog(210, 242, 1))}`,
  },
  "pool-edge": {
    title: "Kofi at the swimming pool",
    alt: "Kofi stands at the edge of a swimming pool with goggles on. His arms are crossed and he looks down at the water. His swim teacher, Ms. Lin, stands in the water and holds out her hand. Behind Kofi, two classmates cheer.",
    objects: [
      ["kofi", "Kofi"],
      ["lin", "Ms. Lin, the swim teacher"],
      ["classmates", "two cheering classmates"],
      ["pool", "the pool"],
    ],
    draw: () =>
      `${wall(150, { color: "#E3F1F4", floor: "#CFDDE3" })}${obj("classmates", `${P("girl", { x: 60, y: 186, s: 0.8, arms: "up", expr: "happy" })}${P("boy", { x: 112, y: 186, s: 0.8, arms: "up", expr: "happy" })}`)}${obj("kofi", P("kofi", { x: 186, y: 190, s: 0.95, arms: "cross", expr: "worried", goggles: true }))}${obj("pool", pool(200, 194, 200, 56))}${obj("lin", `${P("lin", { x: 318, y: 262, s: 1, arms: "reach", flip: true })}<rect x="200" y="222" width="200" height="28" fill="${C.water}" opacity=".85"/>`)}`,
  },
  "crossing-guard": {
    title: "A crossing guard near a school",
    alt: "A crossing guard in a bright yellow vest stands in the street holding up a red stop sign. Cars are stopped on both sides of the street. A group of children walks across the street in the crosswalk.",
    objects: [
      ["guard", "the crossing guard"],
      ["sign", "the red stop sign"],
      ["cars", "the stopped cars"],
      ["children", "the children"],
      ["crosswalk", "the crosswalk"],
    ],
    draw: () =>
      `${sky()}${building(250, 140, 140, 110, { color: "#E6D3BC" })}<rect y="140" width="400" height="12" fill="${C.stone}"/>${road(152, 74)}<rect y="226" width="400" height="24" fill="${C.stone}"/>${obj("crosswalk", crosswalk(140, 152, 120, 74))}${obj("cars", `${car(70, 196, 1.15, C.blue)}${car(334, 196, 1.15, C.coral)}`)}${obj("children", `${P("amara35", { x: 176, y: 222, s: 0.6, legs: "walk" })}${P("boy", { x: 204, y: 216, s: 0.62, legs: "walk" })}${P("girl", { x: 232, y: 222, s: 0.6, legs: "walk" })}`)}${obj("guard", P("guard", { x: 262, y: 200, s: 0.95, arms: "raise" }))}${obj("sign", `<rect x="276" y="86" width="3" height="22" fill="${C.ink}"/><polygon points="268,70 276,62 286,62 294,70 294,80 286,88 276,88 268,80" fill="${C.red}" stroke="${C.ink}" stroke-width="1.5"/>${label(281, 79, "STOP", { size: 7, color: C.white, weight: 700 })}`)}`,
  },
  "bus-stop-rain": {
    title: "Amara at the bus stop in the rain",
    alt: "Amara stands at a bus stop in the rain. She holds a small cardboard box. Inside the box is a tiny gray kitten that is shivering. A bus is turning the corner.",
    objects: [
      ["amara", "Amara"],
      ["box", "the cardboard box"],
      ["kitten", "the shivering kitten"],
      ["bus", "the bus"],
      ["stop", "the bus stop"],
    ],
    draw: () =>
      `${sky(400, 250, { rain: true })}${building(0, 170, 120, 150, { color: "#CFC2AE" })}${building(300, 170, 100, 120, { color: "#D9CBB6" })}${road(170, 50)}<rect y="220" width="400" height="30" fill="${C.stone}"/>${obj("bus", bus(330, 206, 0.85))}${obj("stop", busStop(110, 226))}${obj("amara", P("amara68", { x: 180, y: 238, s: 1, arms: "carry", expr: "worried" }))}${obj("box", box(180, 186, 0.9))}${obj("kitten", kitten(176, 172, 0.7, { shiver: true }))}${rain(0, 0, 400, 230, 60)}`,
  },
  "willow-village": {
    title: "A village by the river",
    alt: "A small village beside a river. Fields are next to the river, and a row of willow trees grows along the riverbank. Hills rise behind the village.",
    objects: [
      ["village", "the village houses"],
      ["river", "the river"],
      ["fields", "the fields"],
      ["willows", "the willow trees"],
      ["hills", "the hills"],
    ],
    draw: () =>
      `${sky()}${obj("hills", `<path d="M0 130 Q80 60 170 120 Q250 70 400 120 V160 H0Z" fill="${C.grassDark}"/>`)}${ground(150, { color: "#C7DB8F", edge: C.grassDark })}${obj("village", `${house(70, 152, 0.9)}${house(120, 148, 0.8, "#EBD9BC")}${house(330, 150, 0.9)}`)}${obj("fields", `<path d="M20 180 h150 l-10 30 h-150z" fill="#E2CB7D" stroke="${C.amberDark}" stroke-width="1"/><path d="M36 188 h130 M30 198 h130" stroke="${C.amberDark}" opacity=".6"/>${grainSack(150, 176, 0.8)}`)}${obj("river", `<path d="M230 150 Q200 200 260 250 H360 Q300 200 330 150Z" fill="${C.water}"/>`)}${obj("willows", `${willow(214, 200, 0.7)}${willow(232, 236, 0.8)}${willow(360, 204, 0.7)}`)}`,
  },
  "samir-kite": {
    title: "Samir and Dalia at the field",
    alt: "Samir holds the string of a blue kite on a windy day in a field. His sister Dalia stands next to him. There is a fence and a tree at the edge of the field.",
    objects: [
      ["samir", "Samir"],
      ["dalia", "Dalia"],
      ["kite", "the blue kite"],
      ["fence", "the fence"],
      ["tree", "the tree"],
    ],
    draw: () =>
      `${sky()}${cloud(100, 50)}${cloud(300, 40, 0.8)}${ground(176)}${obj("fence", fence(280, 190, 6, 20))}${obj("tree", tree(360, 180, 1.1))}${obj("kite", `${kite(250, 70, 0.9, { color: C.blue })}${kiteString(250, 96, 156, 170, 20)}`)}${obj("samir", P("samir", { x: 150, y: 222, s: 0.95, arms: "reach" }))}${obj("dalia", P("dalia", { x: 98, y: 222, s: 0.9 }))}`,
  },
  "boat-contest": {
    title: "The paper boat contest",
    alt: "Students stand at a table with a long tray of water. Ming holds a folded paper boat. His friend Rosa stands next to him.",
    objects: [
      ["ming", "Ming"],
      ["rosa", "Rosa"],
      ["tray", "the water tray"],
      ["boat", "the paper boat"],
    ],
    draw: () =>
      `${wall(170)}${table(70, 236, 260)}${obj("tray", `<rect x="96" y="182" width="210" height="16" rx="3" fill="${C.water}" stroke="${C.ink}" stroke-width="1.5"/>`)}${obj("ming", P("ming", { x: 150, y: 236, s: 0.95, arms: "hold" }))}${obj("boat", paperBoat(150, 176, 0.8))}${obj("rosa", P("rosa", { x: 250, y: 236, s: 0.95 }))}`,
  },
  // Diagrams: they show the numbers the text gives and nothing computed.
  "rectangle-4x2": {
    title: "The rectangle",
    alt: "A rectangle. The two long sides are each 4 centimeters. The two short sides are each 2 centimeters.",
    objects: [["shape", "the rectangle"]],
    draw: () =>
      `<rect width="400" height="250" fill="${C.paper}"/>${grid(400, 250)}${obj("shape", `<rect x="80" y="75" width="240" height="120" fill="${C.sky}" stroke="${C.ink}" stroke-width="3"/>`)}${label(200, 64, "4 cm", { size: 16 })}${label(200, 218, "4 cm", { size: 16 })}${label(52, 140, "2 cm", { size: 16 })}${label(348, 140, "2 cm", { size: 16 })}`,
  },
  "garden-pond": {
    title: "The garden and the pond",
    alt: "A large rectangle for the garden, 8 meters long and 5 meters wide, with a small square pond in the middle that is 2 meters on each side.",
    objects: [
      ["garden", "the garden"],
      ["pond", "the pond"],
    ],
    draw: () =>
      `<rect width="400" height="250" fill="${C.paper}"/>${grid(400, 250)}${obj("garden", `<rect x="60" y="40" width="280" height="175" fill="${C.grass}" stroke="${C.ink}" stroke-width="3"/>`)}${obj("pond", `<rect x="165" y="92" width="70" height="70" fill="${C.water}" stroke="${C.ink}" stroke-width="2.5"/>`)}${label(200, 32, "8 m", { size: 16 })}${label(36, 132, "5 m", { size: 16 })}${label(200, 182, "2 m", { size: 13 })}${label(252, 131, "2 m", { size: 13 })}`,
  },
};

function grid(w, h) {
  let s = "";
  for (let x = 20; x < w; x += 20) s += `<line x1="${x}" y1="0" x2="${x}" y2="${h}"/>`;
  for (let y = 20; y < h; y += 20) s += `<line x1="0" y1="${y}" x2="${w}" y2="${y}"/>`;
  return `<g stroke="${C.stone}" stroke-width=".6" opacity=".6">${s}</g>`;
}

export const CARDS = {
  // b35-speak-01: four scenes of the red mitten
  "mitten-1": {
    alt: "Scene 1: Amara walks to the bus stop on a cold morning and sees a small red mitten on the sidewalk.",
    draw: () =>
      `${cold()}${busStop(138, 96)}${P("amara35", { x: 58, y: 106, s: 0.55, legs: "walk", shirt: C.coral })}${mitten(96, 102, 0.8)}<path d="M66 50 q4 -3 8 0" stroke="${C.white}" stroke-width="2" fill="none"/>`,
  },
  "mitten-2": {
    alt: "Scene 2: Amara picks up the mitten and looks around. Nobody is there.",
    draw: () =>
      `${cold()}${P("amara35", { x: 80, y: 106, s: 0.58, arms: "reach", shirt: C.coral })}${mitten(98, 82, 0.7)}<text x="36" y="34" font-size="16" fill="${C.inkSoft}" font-family="sans-serif">?</text>`,
  },
  "mitten-3": {
    alt: "Scene 3: Amara hangs the mitten on a fence post where people can see it.",
    draw: () =>
      `${cold()}${fence(70, 96, 4, 20)}${mitten(115, 56, 0.9)}${P("amara35", { x: 44, y: 106, s: 0.55, arms: "reach", shirt: C.coral })}`,
  },
  "mitten-4": {
    alt: "Scene 4: A little boy runs back along the street, sees the mitten, smiles and puts it on his cold hand.",
    draw: () =>
      `${cold()}${fence(20, 96, 3, 20)}${P("boy", { x: 100, y: 106, s: 0.5, legs: "run", arms: "out", expr: "happy" })}${mitten(117, 76, 0.75)}`,
  },
  // b35-write-02: four pictures of Omar and the kitten
  "omar-1": {
    alt: "Picture 1: Omar stands behind his apartment building in the rain. A small gray kitten shakes under a bench.",
    draw: () =>
      `${rainy()}${bench(112, 104, 0.8)}${kitten(108, 104, 0.6, { shiver: true })}${P("omar", { x: 62, y: 108, s: 0.52, expr: "worried" })}`,
  },
  "omar-2": {
    alt: "Picture 2: Omar wraps the kitten in a towel and carries it into the building.",
    draw: () =>
      `${rainy()}${door(20, 96)}${P("omar", { x: 84, y: 108, s: 0.54, arms: "carry", legs: "walk", flip: true })}${towelBundle(86, 80, 0.75)}`,
  },
  "omar-3": {
    alt: "Picture 3: Omar and his mother tape a sign that says Found kitten to the front door.",
    draw: () =>
      `${wall(96, { w: 160, color: "#E6D9C6" })}${door(62, 96, { sign: true })}${label(79, 66, "FOUND", { size: 4.5 })}${P("omar", { x: 40, y: 112, s: 0.5, arms: "reach" })}${P("mom", { x: 124, y: 112, s: 0.58, arms: "reach", flip: true })}`,
  },
  "omar-4": {
    alt: "Picture 4: A girl stands at the door and hugs the kitten. Omar is smiling.",
    draw: () =>
      `${wall(96, { w: 160, color: "#E6D9C6" })}${door(14, 96, { sign: true })}${P("girl", { x: 72, y: 112, s: 0.55, arms: "carry", expr: "happy" })}${kitten(70, 86, 0.55)}${P("omar", { x: 124, y: 112, s: 0.52, expr: "happy" })}`,
  },
  // Conversation partner (speaking): a friendly listener, no name, so it fits "your cousin", "your friend", "the class".
  partner: {
    alt: "",
    draw: () =>
      `<rect width="160" height="120" fill="${C.sky}"/><circle cx="80" cy="128" r="70" fill="${C.paper}"/>${P("partner", { x: 80, y: 200, s: 1.45, expr: "smile" })}`,
  },
};
