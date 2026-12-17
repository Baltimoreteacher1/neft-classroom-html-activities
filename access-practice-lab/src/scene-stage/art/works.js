// Things you make or take apart: a sandwich, a notebook page, a water filter, a water treatment plant.
import { circle, contact, ellipse, g, light, line, P, path, rect, rng, rrect, shade, stroke, tag, text, tr } from "../../art/kit.js";

/* ---- sandwich: one plate, food goes on in the order you choose ---- */
const bread = (top) =>
  (top ? path("M-112 0 V-16 Q-112 -46 -78 -46 H78 Q112 -46 112 -16 V0Z", "#c98a45") + path("M-104 -3 V-15 Q-102 -38 -74 -38 H74 Q102 -38 104 -15 V-3Z", "#e9b877") + [[-60, -26], [-20, -31], [24, -24], [62, -29]].map(([x, y]) => ellipse(x, y, 5, 2, "#fff2d4")).join("") : rrect(-112, -24, 224, 24, 10, "#c98a45") + rrect(-106, -20, 212, 15, 7, "#f6dfb4"));
const cheese = () => path("M-118 -11 H118 L104 -1 L88 16 L74 -1 H-34 L-52 20 L-68 -1 H-106Z", "#f6c437") + rect(-118, -13, 236, 5, "#ffdc72") + [[-80, -5], [-8, -6], [46, -5]].map(([x, y]) => ellipse(x, y, 6, 2.6, "#dda51f")).join("");
const lettuce = () => path("M-124 -4 q10 -14 22 -4 q10 -12 22 -2 q12 -12 24 0 q10 -12 24 0 q12 -12 24 0 q12 -12 24 0 q12 -12 24 0 q10 -12 24 -2 q12 -10 22 4 q-8 12 -22 5 q-12 11 -24 2 q-12 12 -24 1 q-12 11 -24 1 q-12 11 -24 1 q-12 11 -24 1 q-12 11 -24 1 q-12 11 -24 1 q-14 8 -24 -4Z", "#6db356") + stroke("M-110 -3 q14 6 28 0 q14 6 28 0 q14 6 28 0 q14 6 28 0 q14 6 28 0 q14 6 28 0", "#a6db7f", 3);
const knife = () => tr(0, 0, rrect(-64, -9, 56, 15, 7, P.navy) + circle(-50, -2, 2.4, "#fff") + circle(-24, -2, 2.4, "#fff") + path("M-8 -9 H56 Q74 -6 62 6 H-8Z", "#dfe7ec") + path("M-8 1 H64 L62 6 H-8Z", "#aebbc4"));
const FOOD = { bread: () => bread(false), cheese, lettuce, top: () => bread(true), knife };
const THICK = { bread: 24, cheese: 12, lettuce: 12, top: 40 };
function stackSVG(list) {
  let y = 286;
  let s = "";
  const layers = list.filter((x) => x !== "knife");
  for (const [i, id] of layers.entries()) {
    s += tr(320, y, g(FOOD[id](), i === list.length - 1 ? "data-new" : ""));
    y -= THICK[id];
  }
  return s;
}
const sandwich = {
  w: 640,
  h: 360,
  base: () =>
    rect(0, 0, 640, 210, "#d7e9ee") + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => rect(i * 84 - 6, 0, 2, 210, "#c2dae1")).join("") + [52, 104, 156].map((y) => rect(0, y, 640, 2, "#c2dae1")).join("") +
    rect(0, 210, 640, 150, P.wood) + rect(0, 210, 640, 8, light(P.wood, 0.25)) + stroke("M0 262h640M0 318h640", shade(P.wood, 0.14), 2) +
    ellipse(320, 306, 186, 28, "#1c2f4a", 'opacity=".2"') + ellipse(320, 298, 184, 28, "#f3f6f8") + ellipse(320, 295, 184, 26, "#ffffff") + ellipse(320, 295, 138, 17, "#e7eef2") +
    tr(76, 214, contact(0, 0, 30, 5) + rrect(-24, -66, 48, 66, 8, "#cfe9f4", 'opacity=".9"') + rect(-24, -36, 48, 36, "#8ecbe6", 'opacity=".8"')) +
    tr(566, 216, contact(0, 0, 34, 5) + circle(0, -26, 27, P.red) + ellipse(-9, -36, 7, 10, "#fff", 'opacity=".35"') + stroke("M0 -50 q2 -10 9 -13", P.barkDark, 4) + ellipse(13, -56, 9, 4.5, P.leaf)),
  spots: { plate: { box: [130, 110, 380, 214], at: [320, 286] } },
  piece: (id) => tr(0, 0, FOOD[id](), 0.5),
  live: ({ list }) => {
    const s = stackSVG(list);
    if (list.at(-1) !== "knife" && !list.includes("knife")) return s;
    // Cut in half: the same stack drawn twice, each side clipped and moved apart.
    const half = (side) => `<clipPath id="scCut${side}"><path d="M${side ? 320 : 100} 100H${side ? 540 : 320}V330H${side ? 320 : 100}Z"/></clipPath><g transform="translate(${side ? 16 : -16} 0)" data-new><g clip-path="url(#scCut${side})">${s.replaceAll(" data-new", "")}</g></g>`;
    return half(0) + half(1) + tr(320, 344, FOOD.knife(), 0.9);
  },
};

/* ---- notebook: what the page looks like after each direction ---- */
const lines = (x, y, n, w) => Array.from({ length: n }, (_, i) => rect(x, y + i * 22, w - (i % 3) * 26, 5, "#a9b8c6", 'rx="2.5"')).join("");
const closedBook = (s = 1) => tr(0, 0, contact(0, 0, 44, 5) + rrect(-40, -62, 80, 60, 5, P.teal) + rect(-40, -62, 12, 60, shade(P.teal, 0.3)) + rrect(-18, -50, 46, 18, 3, "#fff") + stroke("M-12 -44h32M-12 -39h20", "#8794a1", 2), s);
const notebook = {
  w: 640,
  h: 440,
  base: () =>
    rect(0, 0, 640, 440, "#cfdfe6") + rect(0, 0, 640, 12, "#b7ccd6") +
    // a desk mat and a pencil cup, seen when the notebook is closed
    rrect(60, 70, 300, 300, 18, "#b7ccd6") + rrect(74, 84, 272, 272, 12, "none", 'stroke="#dbe8ed" stroke-width="3" stroke-dasharray="10 9"') + tr(122, 150, stroke("M-10 -30L-16 -62M2 -30L4 -70M12 -30L22 -60", P.gold, 7, 'stroke-linecap="round"') + rrect(-22, -38, 44, 52, 7, P.teal) + rect(-22, -38, 44, 10, light(P.teal, 0.25))) +
    // desk cubby and backpack
    rrect(404, 232, 220, 92, 8, "#1c2f4a", 'opacity=".16" transform="translate(4 6)"') + rrect(404, 232, 220, 92, 8, P.wood) + rrect(416, 246, 196, 66, 6, P.woodDark) + rect(404, 232, 220, 9, light(P.wood, 0.3)) + rrect(424, 296, 60, 10, 2, P.gold) + rrect(424, 286, 52, 10, 2, P.blue) +
    tr(514, 432, contact(0, 0, 56, 6) + rrect(-52, -86, 104, 84, 22, P.coral) + rrect(-40, -46, 80, 38, 10, shade(P.coral, 0.18)) + stroke("M-30 -46h60", P.goldLight, 4) + stroke("M-14 -86q14 -16 28 0", shade(P.coral, 0.3), 6)) +
    // pens
    tr(462, 58, rrect(-46, -16, 70, 32, 8, "#f2c335") + rrect(20, -11, 22, 22, 4, "#33414f") + path("M42 -7l13 3v8l-13 3Z", "#ffe680") + rect(-34, -16, 10, 32, "#d7a41c")) +
    tr(466, 158, rrect(-50, -10, 74, 20, 7, P.green) + path("M24 -10 L46 0 L24 10Z", "#f2d9b0") + path("M39 -3.4 L46 0 L39 3.4Z", P.ink) + stroke("M66 -2l10 12l20 -26", P.green, 7, 'stroke-linecap="round" stroke-linejoin="round"')) +
    stroke("M520 68h72", "#f7dd6a", 16, 'stroke-linecap="round"'),
  spots: {
    highlighter: { box: [404, 14, 220, 92], at: [514, 60] },
    backpack: { box: [440, 336, 150, 98], at: [514, 384] },
    date: { box: [60, 40, 314, 84], at: [130, 86] },
    check: { box: [404, 114, 220, 92], at: [514, 160] },
    desk: { box: [404, 226, 220, 100], at: [546, 304] },
  },
  piece: () => "",
  live: ({ trail, react }) => {
    const on = (x) => trail.includes(x);
    const away = trail.at(-1) === "desk" || trail.at(-1) === "backpack";
    const page =
      rrect(34, 26, 352, 392, 10, "#1c2f4a", 'opacity=".18" transform="translate(5 7)"') + rrect(34, 26, 352, 392, 10, P.teal) + rrect(46, 34, 332, 376, 5, "#fffdf7") + line(84, 34, 84, 410, "#efa99b", 2.4) +
      [0, 1, 2, 3, 4, 5, 6].map((i) => circle(64, 66 + i * 54, 7, "#cfdfe6")).join("") +
      text(100, 86, "October 14", { size: 26, anchor: "start", fill: P.navy }) +
      (on("date") ? stroke("M100 97q66 7 142 0", P.coral, 5, 'stroke-linecap="round" data-react="date"') : "") +
      lines(100, 124, 3, 240) +
      (on("highlighter") ? rrect(96, 204, 262, 30, 4, "#ffe680", 'data-react="highlighter"') : "") +
      text(100, 227, "Homework  1–6", { size: 22, anchor: "start", fill: P.navy }) + lines(100, 254, 6, 240) +
      (on("check") ? stroke("M286 214l12 15l28 -34", P.green, 8, 'stroke-linecap="round" stroke-linejoin="round" data-react="check"') : "");
    return (away ? "" : page) + (trail.at(-1) === "desk" ? tr(546, 306, g(closedBook(0.86), 'data-react="desk"')) : "") + (trail.at(-1) === "backpack" ? tr(514, 372, g(closedBook(0.8), 'data-react="backpack"')) : "") + (react ? "" : "");
  },
};

/* ---- water: shared colours from muddy to clear ---- */
const WATER = ["#8a6238", "#a8875a", "#b9b184", "#a9cbd0", "#9ed6ec", "#c4ecf8"];
const bits = (x, y, w, h, n, seed, r = 2, c = "#5a3b26") => {
  const R = rng(seed);
  return Array.from({ length: n }, () => circle(x + R() * w, y + R() * h, r * (0.6 + R() * 0.7), c)).join("");
};
const leafBit = (x, y, r, c = P.leafDark) => `<g transform="translate(${x} ${y}) rotate(${r})">${path("M-15 0 Q0 -11 15 0 Q0 11 -15 0Z", c) + line(-13, 0, 13, 0, light(c, 0.35), 1.4)}</g>`;
const pebble = (x, y, r, c = "#8f969c") => ellipse(x, y, r, r * 0.72, c) + ellipse(x - r * 0.25, y - r * 0.25, r * 0.4, r * 0.2, "#fff", 'opacity=".5"');

/* ---- homemade filter: what does each layer stop? ---- */
const LAYER = { gravel: 66, sand: 148, charcoal: 230, cotton: 312 };
const LH = 82;
const FX = 176;
const FW = 288;
const CAUGHT = {
  leaves: () => leafBit(-52, -10, -14) + leafBit(34, -15, 18, "#8a7a2e") + pebble(-12, -10, 12) + pebble(66, -9, 10, "#a1897a") + leafBit(-88, -13, 30, P.leaf),
  dirt: () => bits(-92, -22, 184, 20, 34, 12, 3.4, "#6b452b"),
  odor: () => [-60, -4, 52].map((x, i) => stroke(`M${x} -2 q-9 -8 0 -15 t0 -14`, ["#b7d66b", "#f2c335", "#b7d66b"][i], 5, 'stroke-linecap="round"')).join("") + [[-32, -14], [24, -18], [82, -12]].map(([x, y]) => circle(x, y, 6, "#b7d66b") + circle(x + 9, y + 5, 4, "#f2c335")).join(""),
  fine: () => bits(-92, -20, 184, 18, 46, 33, 1.8, "#7d522b"),
};
const filter = {
  w: 640,
  h: 440,
  base: () => {
    const R = rng(31);
    let s = rect(0, 0, 640, 440, "#e3eef2") + rect(0, 408, 640, 32, P.wood) + rect(0, 408, 640, 6, light(P.wood, 0.25));
    // ring stand
    s += rect(540, 40, 9, 366, "#7d8794") + rrect(492, 398, 110, 12, 4, "#5d6873") + rect(FX + FW, 120, 80, 9, "#7d8794");
    s += rect(FX, 42, FW, 24, WATER[0]);
    // gravel
    s += rect(FX, LAYER.gravel, FW, LH, "#8f969c");
    for (let r = 0; r < 5; r++) for (let i = 0; i < 13; i++) s += pebble(FX + 12 + i * 22 + (r % 2) * 10 - (i === 12 ? 8 : 0), LAYER.gravel + 12 + r * 16 + R() * 3, 10 + R() * 2, ["#b7bdc2", "#a1a8ae", "#c8ccd0", "#99a0a7"][Math.floor(R() * 4)]);
    // sand
    s += rect(FX, LAYER.sand, FW, LH, "#e6c98c") + bits(FX + 3, LAYER.sand + 4, FW - 6, LH - 8, 150, 8, 1.6, "#b98f47") + bits(FX + 3, LAYER.sand + 4, FW - 6, LH - 8, 70, 18, 1.5, "#fff0c8");
    // charcoal
    s += rect(FX, LAYER.charcoal, FW, LH, "#24282d");
    for (let i = 0; i < 70; i++) { const x = FX + 4 + R() * (FW - 22); const y = LAYER.charcoal + 5 + R() * (LH - 18); s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="14" height="9" rx="1.5" fill="${["#3f454d", "#15181b", "#4b525b"][i % 3]}" transform="rotate(${Math.round(R() * 60 - 30)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }
    // cotton
    s += rect(FX, LAYER.cotton, FW, LH - 22, "#eef2f5");
    for (let i = 0; i < 26; i++) { const x = FX + 14 + (i % 13) * 21.6; const y = LAYER.cotton + 16 + Math.floor(i / 13) * 26; s += circle(x, y, 15, "#ffffff") + circle(x + 4, y + 5, 8, "#dfe6eb"); }
    // bottle walls on top
    s += stroke(`M${FX} 30V368Q${FX} 384 ${FX + 60} 386H${FX + FW - 60}Q${FX + FW} 384 ${FX + FW} 368V30`, "#9fbccb", 8) + stroke(`M${FX + 12} 50V350`, "#fff", 5, 'opacity=".5" stroke-linecap="round"');
    s += rrect(FX + FW / 2 - 24, 382, 48, 14, 3, "#9fbccb");
    // jug
    return s + `<g transform="translate(112 46) rotate(28)">${rrect(-40, -30, 78, 62, 10, "#dcecf2") + rect(-34, -12, 66, 38, WATER[0]) + stroke("M-40 -14q-20 4 -12 30", "#b5ccd7", 7)}</g>` + stroke("M152 46 q26 -4 34 14", WATER[0], 9, 'stroke-linecap="round"');
  },
  spots: {
    sand: { box: [FX, LAYER.sand + 1, FW, LH - 2], at: [FX + FW / 2, LAYER.sand + 46] },
    cotton: { box: [FX, LAYER.cotton + 1, FW, LH - 2], at: [FX + FW / 2, LAYER.cotton + 44] },
    gravel: { box: [FX, LAYER.gravel + 1, FW, LH - 2], at: [FX + FW / 2, LAYER.gravel + 46] },
    charcoal: { box: [FX, LAYER.charcoal + 1, FW, LH - 2], at: [FX + FW / 2, LAYER.charcoal + 48] },
  },
  piece: (id, spot) => (spot ? rrect(-114, -42, 228, 50, 12, "#fffdf4", 'opacity=".94"') + rrect(-114, -42, 228, 50, 12, "none", `stroke="${P.navy}" stroke-width="2.5"`) + tr(0, -4, CAUGHT[id]()) : tr(0, -6, CAUGHT[id](), 0.62)),
  live: ({ placed, react }) => {
    const n = react ? Object.keys(placed).length : 0;
    const c = WATER[n + (n === 4 ? 1 : 0)];
    return tr(FX + FW / 2, 436, rrect(-46, -40, 92, 38, 6, "#f4fafc", 'opacity=".85"') + rrect(-41, -30, 82, 26, 4, c) + stroke("M-36 -26v16", "#fff", 4, 'opacity=".6" stroke-linecap="round"')) + (n === 4 ? tr(FX + FW / 2 + 82, 408, stroke("M-12 -8l8 9l18 -22", P.green, 7, 'stroke-linecap="round" stroke-linejoin="round" data-react')) : "");
  },
};

/* ---- treatment plant: five tanks in a row ---- */
const TX = (i) => 28 + i * 118;
const TW = 106;
const TY = 150;
const TH = 176;
const tankId = ["t1", "t2", "t3", "t4", "t5"];
const MACHINE = {
  screens: () => rrect(-38, -118, 76, 118, 4, "#5d6873") + rrect(-31, -111, 62, 104, 2, "#dfeaf0") + [-22, -8, 6, 20].map((x) => rect(x, -111, 5, 104, "#5d6873")).join("") + [-86, -58, -30].map((y) => rect(-31, y, 62, 5, "#5d6873")).join("") + leafBit(-14, -72, 24) + leafBit(14, -44, -20, "#8a7a2e") + stroke("M-24 -22l34 -14", P.bark, 5, 'stroke-linecap="round"'),
  clump: () => path("M-14 -118 h28 v18 l10 12 v34 h-48 v-34 l10 -12Z", "#eef4f7") + path("M-24 -76 h48 v22 h-48Z", P.gold) + rect(-16, -124, 32, 8, P.navy) + [[-22, -34], [2, -24], [24, -38], [-6, -42]].map(([x, y], i) => circle(x, y, 9, "#7d522b") + circle(x + 7, y + 4, 7, "#6b452b") + circle(x - 4, y + 7, 6, "#8f6140") + (i ? "" : "")).join("") + stroke("M0 -54v8", P.gold, 4),
  settle: () => rrect(-42, -118, 84, 118, 6, "#b5ccd7") + rect(-36, -112, 72, 72, "#b9dbe2") + rect(-36, -40, 72, 34, "#b9a27a") + [[-24, -14], [-6, -12], [14, -15], [28, -12], [-14, -26], [6, -27], [22, -28]].map(([x, y]) => circle(x, y, 8, "#6b452b")).join("") + stroke("M-14 -96v30m-7 -9l7 9l7 -9M14 -84v30m-7 -9l7 9l7 -9", P.navy, 3.4, 'stroke-linecap="round" stroke-linejoin="round"'),
  sandgravel: () => rrect(-42, -118, 84, 118, 6, "#b5ccd7") + rect(-36, -112, 72, 26, "#b9dbe2") + rect(-36, -86, 72, 40, "#e6c98c") + bits(-34, -84, 68, 36, 44, 5, 1.6, "#b98f47") + rect(-36, -46, 72, 40, "#8f969c") + [[-26, -36], [-10, -38], [6, -35], [22, -38], [-20, -22], [-4, -22], [12, -20], [28, -22], [-28, -12], [2, -11]].map(([x, y]) => pebble(x, y, 9, "#b7bdc2")).join(""),
  chlorine: () => rrect(-26, -112, 52, 72, 10, "#ffffff") + rect(-14, -124, 28, 14, P.blue) + rrect(-26, -92, 52, 30, 0, P.blue) + text(0, -71, "Cl", { size: 22, fill: "#fff" }) + [[-14, -26], [2, -18], [17, -28]].map(([x, y]) => circle(x, y, 5, "#e6fbff") + circle(x, y, 5, "none", `stroke="${P.blue}" stroke-width="2"`)).join(""),
};
const treatment = {
  w: 640,
  h: 400,
  base: () =>
    rect(0, 0, 640, 120, "#cfe7f2") + rect(0, 108, 640, 292, "#dfe6ea") + rect(0, 104, 640, 10, "#b7c5ce") +
    // river with leaves at the left, a tap and glass at the right
    path("M0 60 Q40 48 84 62 T168 62 V100 H0Z", WATER[0]) + leafBit(34, 66, 12) + leafBit(96, 74, -18, "#8a7a2e") + stroke("M54 84l36 -8", P.bark, 5, 'stroke-linecap="round"') +
    stroke("M20 84 V128 H40", "#7d8794", 16) + stroke("M620 348 V66 H566 V80", "#7d8794", 14) +
    [0, 1, 2, 3].map((i) => rect(TX(i) + TW - 4, TY + 120, 20, 16, "#7d8794")).join("") +
    [0, 1, 2, 3, 4].map((i) => circle(TX(i) + TW / 2, 356, 17, P.navy) + text(TX(i) + TW / 2, 362, String(i + 1), { size: 18, fill: "#fff" })).join("") +
    stroke("M60 386H560m-12 -7l12 7l-12 7", P.navy, 4, 'stroke-linecap="round" stroke-linejoin="round"'),
  spots: Object.fromEntries(tankId.map((id, i) => [id, { box: [TX(i) - 4, TY - 8, TW + 8, TH + 12], at: [TX(i) + TW / 2, TY + TH - 14] }])),
  piece: (id, spot) => tr(0, 0, MACHINE[id](), spot ? 1.04 : 0.6),
  under: ({ placed, react }) => {
    const at = Object.fromEntries(Object.entries(placed).map(([p, s]) => [s, p]));
    let clean = 0;
    let s = "";
    for (const [i, id] of tankId.entries()) {
      const open = react && i === clean && at[id];
      if (open) clean++;
      const c = WATER[Math.min(clean, 5)];
      s += rrect(TX(i), TY, TW, TH, 8, "#8fa3b0") + rrect(TX(i) + 6, TY + 4, TW - 12, TH - 10, 5, "#eef4f7") + rect(TX(i) + 6, TY + 22, TW - 12, TH - 28, c) + stroke(`M${TX(i) + 8} ${TY + 23}q12 -6 24 0t24 0t24 0t20 0`, light(c, 0.4), 3);
    }
    const tap = react && clean === 5;
    return s + tr(566, 98, rrect(-18, -16, 36, 40, 4, "#f6fbfd") + rrect(-14, -6, 28, 26, 3, tap ? WATER[5] : "#e3ebef"));
  },
  live: () => "",
};

export default { sandwich, notebook, filter, treatment };
