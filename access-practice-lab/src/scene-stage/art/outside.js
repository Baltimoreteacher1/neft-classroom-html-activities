// The park (to fill or to read about) and the plant whose parts react.
import {
  ball, bench, circle, cloud, contact, dog, duck, flower, g, ground, HAIR, hills, line, P, path, pathway, person, pond, rect, rrect, shade, SKIN, sky, stroke, sun, swings, text, tr, tree, tuft,
} from "../../art/kit.js";

const G = 250;
const parkBase = () =>
  sky(640, 270) + sun(560, 58, 24) + cloud(230, 62, 0.8) + cloud(420, 44, 0.6) + hills(640, G - 2, { seed: 5 }) +
  tree(388, G, 0.5, { kind: "pine", tone: "#4f8a6a" }) + tree(424, G, 0.4, { kind: "pine", tone: "#5b9674" }) +
  ground(640, G - 8, 160, "grass", { seed: 6 }) + pathway(330, 400, 396, G - 6, 96, 18) +
  tree(104, 306, 1.32, { seed: 3 }) + swings(206, 306, 136, 138, { seats: 2 }) + pond(536, 300, 92, 28) +
  tuft(438, 330) + tuft(20, 392, 1.2) + tuft(612, 360, 1.1) +
  flower(580, 384, 1.1, { color: P.coral }) + flower(602, 392, 0.9, { color: P.gold, center: P.coral }) + flower(556, 394, 0.9, { color: P.white });

const girl = (pose, h, extra = {}) => person(0, 0, h, { pose, skin: SKIN[3], hair: HAIR[0], hairStyle: "puffs", top: P.coral, bottom: P.navy, sleeve: "short", mouth: "open", ...extra });
const boy = (pose, h, extra = {}) => person(0, 0, h, { pose, skin: SKIN[1], hair: HAIR[2], top: P.blue, bottom: "#3e4a5c", mouth: "open", ...extra });
const elder = (pose, h, extra = {}) => person(0, 0, h, { pose, age: "elder", skin: SKIN[2], hair: HAIR[5], hairStyle: "bald", beard: true, glasses: true, top: P.teal, bottom: "#4e5d6c", ...extra });
const paper = rrect(-11, -13, 24, 18, 2, "#fff") + stroke("M-7 -8h15M-7 -4h15M-7 0h9", "#8794a1", 1.4);

/** What each friend does depends on where the learner puts them, so the scene gives them something to describe. */
const WHO = {
  girl: (spot) =>
    ({ swing: tr(-20, -40, girl("sit", 96)), tree: girl("read", 98, { item: tr(0, -4, rrect(-10, -9, 20, 15, 2, P.gold)) }), pond: girl("point", 98, { facing: 1 }), path: girl("run", 98), grass: girl("cheer", 98), flowers: girl("wave", 98) })[spot] || girl("stand", 98),
  boy: (spot) =>
    spot === "swing" ? tr(-20, -40, boy("sit", 100)) + ball(44, -10, 11, P.red) : spot === "tree" ? boy("hold", 102, { item: ball(0, -6, 11, P.red) }) : boy("kick", 104) + ball(54, -12, 12, P.red),
  dog: (spot) => (spot === "pond" ? dog(0, 0, 1.15, { pose: "stand" }) + stroke("M44 -6q6 -10 12 0M54 -14q5 -8 10 0", P.waterDark, 3) : spot === "swing" ? dog(0, 0, 1.05, { pose: "stand" }) : dog(0, 0, 1.15, { pose: spot === "tree" ? "sit" : "run", facing: -1 })),
  grandma: (spot) =>
    spot === "swing" ? tr(-20, -44, person(0, 0, 104, { pose: "sit", age: "adult", skin: SKIN[4], hair: HAIR[5], hairStyle: "bun", top: P.gold, bottom: P.teal })) : person(0, 0, 122, { pose: spot === "path" ? "walk" : "hold", age: "adult", skin: SKIN[4], hair: HAIR[5], hairStyle: "bun", top: P.gold, bottom: P.teal, skirt: true, item: spot === "path" ? "" : tr(0, -2, rrect(-15, -12, 30, 18, 3, P.woodLight) + stroke("M-10 -12q10 -16 20 0", P.woodDark, 3)) }),
  duck: (spot) => (spot === "pond" ? duck(-20, -22, 1.25) + duck(22, -14, 0.9) : spot ? duck(-12, 0, 1.4) + duck(20, 0, 0.9) : `<ellipse cx="4" cy="-8" rx="62" ry="26" fill="#8ccbe8"/>` + duck(-12, 0, 2) + duck(30, 2, 1.3)),
  friends: () => tr(-40, 0, person(0, 0, 100, { pose: "kick", skin: SKIN[2], hair: HAIR[0], top: P.gold, bottom: P.navy, mouth: "open" })) + ball(12, -10, 11, P.white) + tr(58, 0, person(0, 0, 100, { pose: "run", facing: -1, skin: SKIN[4], hair: "#2f6b7a", hairStyle: "hijab", top: P.coral, bottom: "#3e4a5c", mouth: "open" })),
  runner: (spot) => dog(0, 0, 1.2, { pose: spot === "bench" ? "sit" : "run", facing: spot === "ball" ? -1 : 1 }),
  grandpa: (spot) => (spot === "bench" ? tr(0, -22, elder("sit", 116, { item: paper })) : elder("stand", 120)),
  bus: () =>
    contact(0, 0, 52, 5) + rrect(-52, -56, 104, 48, 8, P.gold) + rect(-52, -22, 104, 5, shade(P.gold, 0.35)) + [-42, -18, 6].map((x) => rrect(x, -48, 20, 18, 3, "#d8eef5")).join("") + rrect(30, -48, 16, 34, 3, "#d8eef5") + [-28, 28].map((x) => circle(x, -8, 10, P.ink) + circle(x, -8, 4, "#cfd6dc")).join(""),
  cake: () =>
    contact(0, 0, 34, 4) + rrect(-36, -6, 72, 6, 3, "#dfe6ea") + rrect(-28, -38, 56, 32, 4, "#f6dfc0") + path("M-28 -30 q7 12 14 0 q7 12 14 0 q7 12 14 0 q7 12 14 0 V-38 H-28Z", P.coral) + [-14, 0, 14].map((x) => line(x, -38, x, -52, P.blue, 4) + circle(x, -56, 3.6, P.gold)).join(""),
};

const park = {
  w: 640,
  h: 400,
  base: () => parkBase(),
  spots: {
    path: { box: [314, 300, 112, 96], at: [366, 384] },
    tree: { box: [20, 190, 150, 120], at: [66, 330] },
    pond: { box: [452, 236, 178, 82], at: [534, 322] },
    swing: { box: [198, 162, 152, 130], at: [262, 300] },
    flowers: { box: [452, 326, 180, 72], at: [500, 394] },
    grass: { box: [20, 316, 280, 80], at: [170, 388] },
  },
  piece: (id, spot) => tr(0, 0, WHO[id](spot), spot ? 1 : 0.82),
  live: () => "",
  depth: (spot) => ({ pond: 0, swing: 0, tree: 1, path: 2, grass: 3, flowers: 3 })[spot],
};

/** The same park for a text to fill: the bench stands under the tree, and a "later" bubble holds what is not here yet. */
const parkStory = {
  w: 640,
  h: 400,
  base: () =>
    parkBase() + bench(40, 344, 124) +
    g(rrect(438, 24, 186, 128, 22, "#1c2f4a", 'opacity=".14" transform="translate(3 5)"') + rrect(438, 24, 186, 128, 22, "#fff") + circle(452, 168, 9, "#fff") + circle(438, 186, 5, "#fff") + rrect(438, 24, 186, 128, 22, "none", `stroke="${P.navy}" stroke-width="2.5" stroke-dasharray="3 8" stroke-linecap="round"`) + circle(468, 50, 12, "none", `stroke="${P.navy}" stroke-width="3"`) + stroke("M468 43v8h6", P.navy, 3)),
  spots: {
    later: { box: [438, 24, 186, 128], at: [528, 134] },
    swing: { box: [198, 152, 152, 128], at: [262, 300] },
    grass: { box: [186, 300, 204, 94], at: [282, 382] },
    bench: { box: [24, 250, 152, 130], at: [98, 338] },
    ball: { box: [398, 326, 136, 72], at: [436, 390] },
    pond: { box: [452, 232, 178, 82], at: [534, 322] },
  },
  piece: (id, spot) => tr(0, 0, WHO[id](spot), !spot ? 0.78 : spot === "later" ? 0.84 : 1),
  offset: (id, spot) => (spot === "later" ? (id === "bus" ? [-34, 0] : [50, 0]) : [0, 0]),
  live: () => "",
  depth: (spot) => ({ later: 0, pond: 0, swing: 0, bench: 1, grass: 2, ball: 2 })[spot],
};

const drop = (x, y, s = 1) => tr(x, y, path("M0 -13 C6 -4 9 0 9 5 A9 9 0 0 1 -9 5 C-9 0 -6 -4 0 -13Z", "#7cc8ea") + path("M-4 4a5 5 0 0 0 4 5", "none", 'stroke="#fff" stroke-width="2"'), s);
const plant = {
  w: 640,
  h: 400,
  picture: "pictures/35-reading-plant-parts.svg",
  spots: {
    stem: { box: [290, 150, 84, 100], at: [330, 200] },
    flower: { box: [270, 6, 124, 100], at: [330, 78] },
    roots: { box: [244, 258, 180, 130], at: [330, 320] },
    leaf: { box: [382, 110, 104, 88], at: [400, 142] },
    soil: { box: [40, 262, 170, 120], at: [126, 326] },
  },
  piece: () => "",
  live: ({ trail, react }) => {
    const on = new Set(trail);
    let s = "";
    if (on.has("leaf") && react) {
      s += g(circle(494, 34, 25, "#ffd75e") + [0, 1, 2, 3, 4].map((i) => line(470 + i * 7, 56 + i * 4, 388 + i * 17, 112 + i * 2, "#ffd75e", 5, 'stroke-linecap="round" opacity=".85"')).join(""), 'data-react="leaf"') +
        path("M332 150 C360 122 418 118 446 132 C420 160 362 166 332 150Z", "#c9ec8c", 'opacity=".75" data-react="leaf"');
    }
    if (on.has("roots") && react) s += g([[268, 300], [292, 338], [372, 296], [388, 340], [322, 366]].map(([x, y]) => drop(x, y, 1)).join(""), 'data-react="roots"');
    if (on.has("stem") && react) s += g(stroke("M330 250 C328 205 337 150 331 104", "#8fd6f4", 6, 'stroke-linecap="round" stroke-dasharray="3 13"') + drop(330, 226, 0.8) + drop(333, 172, 0.8), 'data-react="stem"');
    if (on.has("flower") && react) s += g([[286, 132, -20], [308, 150, 10], [372, 120, 30], [388, 92, 60]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="9" fill="#6b452b" stroke="#fff" stroke-width="1.6" transform="rotate(${r} ${x} ${y})"/>`).join(""), 'data-react="flower"');
    return s + (react ? "" : trailMarks(trail, plant.spots));
  },
};

/** Numbered pins for a path the learner tapped: which came first is written, never only coloured. */
export function trailMarks(trail, spots) {
  return trail.map((id, i) => {
    const [x, y] = spots[id].pin || spots[id].at;
    return tr(x, y, circle(1, 2, 17, "#1c2f4a", 'opacity=".25"') + circle(0, 0, 17, P.navy) + circle(0, 0, 17, "none", 'stroke="#fff" stroke-width="3"') + text(0, 6, String(i + 1), { size: 17, fill: "#fff" }));
  }).join("");
}

export default { park, parkStory, plant };
