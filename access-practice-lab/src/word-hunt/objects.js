// Home Word Hunt · flat object drawings. Each object draws inside a 100 x 100 box with its ground line near y = 92,
// so a scene can place it with translate/scale and the collection can show it as an icon. Lab style: no outlines,
// a lit side and a shaded side, a soft contact shadow, Deep Harbor colours (src/art/kit.js palette).
const K = {
  navy: "#123a5c",
  ink: "#1d2b3a",
  teal: "#0f766e",
  tealL: "#3fa79a",
  gold: "#e2a72e",
  goldL: "#f3cd6f",
  coral: "#c8553d",
  coralL: "#e98a6c",
  ivory: "#fbf6ec",
  paper: "#f5efe3",
  sky: "#bfe0ee",
  leaf: "#4f8f5b",
  leafD: "#356f45",
  leafL: "#7db66f",
  wood: "#b98457",
  woodD: "#8f6140",
  grey: "#94a3b8",
  greyD: "#64748b",
  greyL: "#dbe3ec",
  white: "#ffffff",
  red: "#d64545",
  plum: "#8a5a3c",
};
const r = (x, y, w, h, f, rx = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"/>`;
const c = (cx, cy, rr, f) => `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="${f}"/>`;
const e = (cx, cy, rx, ry, f) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
const p = (d, f) => `<path d="${d}" fill="${f}"/>`;
const ln = (d, s, w = 3) =>
  `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shadow = (w = 34) => e(50, 93, w, 4, "rgba(20,30,45,.16)");

export const OBJECTS = {
  cup: () =>
    shadow(24) +
    r(30, 46, 36, 46, K.teal, 6) +
    r(52, 46, 14, 46, "#0b5f58", 6) +
    ln("M66 56q16 2 14 14q-2 10-14 10", K.teal, 6) +
    r(30, 46, 36, 7, K.tealL, 4),
  bowl: () =>
    shadow(34) +
    p("M14 58h72q-4 30-36 32q-32-2-36-32z", K.coral) +
    p("M54 58h32q-4 30-32 32z", "#a94531") +
    e(50, 58, 36, 6, K.coralL) +
    e(50, 58, 30, 4, K.ivory),
  spoon: () =>
    shadow(30) +
    `<g transform="rotate(-35 50 60)">${r(47, 40, 6, 52, K.grey, 3)}${e(50, 30, 11, 16, K.greyL)}${e(53, 30, 6, 12, K.grey)}</g>`,
  bottle: () =>
    shadow(18) +
    r(38, 34, 24, 58, "#5aa9d6", 8) +
    r(51, 34, 11, 58, "#3b8bbb", 6) +
    r(43, 20, 14, 16, "#5aa9d6", 3) +
    r(42, 12, 16, 9, K.navy, 2) +
    r(38, 56, 24, 14, K.ivory, 2),
  banana: () =>
    shadow(32) +
    p("M10 52q34 44 76-12l6 4q-18 52-60 46q-18-4-24-26z", K.gold) +
    p("M14 66q32 30 72-22l6 4q-18 50-60 44q-14-4-18-14z", "#c98d1e") +
    r(84, 30, 7, 12, "#6b4a1f", 2) +
    p("M10 52l-4 2 2 6z", "#6b4a1f"),
  apple: () =>
    shadow(26) +
    c(40, 64, 24, K.red) +
    c(60, 64, 24, "#b33636") +
    e(36, 56, 6, 9, "#ee7a7a") +
    r(48, 30, 4, 14, K.woodD, 2) +
    p("M52 34q14-12 22-2q-12 8-22 2z", K.leaf),
  orange: () =>
    shadow(28) +
    c(50, 62, 30, "#f08a24") +
    p("M50 32a30 30 0 0 1 0 60z", "#d9711a") +
    c(40, 52, 6, "#f7b267") +
    p("M50 32q8-10 16-6q-6 8-16 6z", K.leaf),
  refrigerator: () =>
    shadow(32) +
    r(24, 6, 52, 86, K.greyL, 6) +
    r(52, 6, 24, 86, "#c3ceda", 6) +
    r(24, 36, 52, 3, K.grey) +
    r(30, 16, 4, 14, K.greyD, 2) +
    r(30, 46, 4, 20, K.greyD, 2) +
    c(62, 20, 4, K.coral) +
    r(58, 50, 10, 8, K.goldL, 1),
  bed: () =>
    shadow(44) +
    r(8, 44, 10, 48, K.woodD, 3) +
    r(82, 58, 10, 34, K.woodD, 3) +
    r(12, 62, 78, 20, K.wood, 4) +
    r(14, 52, 74, 14, K.sky, 6) +
    r(46, 52, 42, 14, "#8ec5e0", 6) +
    e(28, 52, 12, 7, K.white),
  clock: () =>
    shadow(24) +
    c(50, 52, 34, K.navy) +
    c(50, 52, 28, K.ivory) +
    ln("M50 52V32M50 52l14 8", K.ink, 4) +
    c(50, 52, 3, K.coral) +
    r(48, 26, 4, 5, K.grey),
  "teddy-bear": () =>
    shadow(30) +
    c(32, 26, 9, K.woodD) +
    c(68, 26, 9, K.woodD) +
    c(50, 36, 20, K.wood) +
    e(50, 72, 26, 22, K.wood) +
    e(58, 72, 16, 20, K.woodD) +
    e(50, 74, 13, 12, K.goldL) +
    e(50, 42, 8, 6, K.goldL) +
    c(43, 33, 2.6, K.ink) +
    c(57, 33, 2.6, K.ink) +
    c(50, 40, 2.6, K.ink),
  book: () =>
    shadow(34) +
    p("M16 30l34 6v54l-34-6z", K.teal) +
    p("M84 30l-34 6v54l34-6z", "#0b5f58") +
    p("M20 34l30 5v46l-30-5z", K.ivory) +
    p("M80 34l-30 5v46l30-5z", K.paper) +
    ln("M26 46l18 3M26 56l18 3M56 49l18-3M56 59l18-3", K.grey, 2),
  "cell-phone": () =>
    shadow(18) +
    r(34, 14, 32, 76, K.ink, 7) +
    r(37, 20, 26, 60, "#5aa9d6", 3) +
    r(37, 20, 13, 60, "#8ec5e0", 3) +
    c(50, 85, 2.5, K.grey),
  suitcase: () =>
    shadow(36) +
    
    ln("M40 30v-8h20v8", K.ink, 5) +
    r(16, 30, 68, 58, K.coral, 8) +
    r(52, 30, 32, 58, "#a94531", 8) +
    r(30, 30, 5, 58, K.goldL) +
    r(65, 30, 5, 58, K.gold),
  laptop: () =>
    shadow(40) +
    p("M24 22h52v42h-52z", K.greyD) +
    r(28, 26, 44, 34, "#5aa9d6") +
    r(28, 26, 22, 34, "#8ec5e0") +
    p("M14 66h72l6 14h-84z", K.grey) +
    r(40, 70, 20, 4, K.greyD, 2),
  "potted-plant": () =>
    shadow(24) +
    p("M34 64h32l-5 28h-22z", K.coral) +
    p("M50 64h16l-5 28h-11z", "#a94531") +
    p("M50 64q-30-10-26-38q18 8 26 38z", K.leaf) +
    p("M50 64q30-12 24-40q-18 10-24 40z", K.leafD) +
    p("M50 64q-2-34 4-52q8 20-4 52z", K.leafL),
  scissors: () =>
    shadow(30) +
    ln("M30 74L72 22M70 74L28 22", K.grey, 6) +
    c(30, 78, 11, K.coral) +
    c(70, 78, 11, K.coral) +
    c(30, 78, 5, K.ivory) +
    c(70, 78, 5, K.ivory) +
    c(50, 48, 3, K.ink),
  keyboard: () =>
    shadow(44) +
    r(6, 50, 88, 36, K.greyD, 5) +
    [0, 1, 2]
      .map((row) =>
        Array.from({ length: 8 }, (_, i) => r(12 + i * 10, 55 + row * 9, 7, 6, K.greyL, 1.5)).join(
          "",
        ),
      )
      .join(""),
  mouse: () =>
    shadow(20) +
    ln("M50 36q0-16-20-22", K.greyD, 3) +
    e(50, 64, 20, 28, K.greyL) +
    p("M50 36a20 28 0 0 1 20 28h-20z", K.grey) +
    ln("M50 38v20", K.greyD, 2),
  chair: () =>
    shadow(30) +
    r(26, 10, 48, 40, K.teal, 6) +
    r(52, 10, 22, 40, "#0b5f58", 6) +
    r(22, 50, 56, 10, K.tealL, 3) +
    r(26, 60, 6, 32, K.greyD, 2) +
    r(68, 60, 6, 32, K.greyD, 2),
  backpack: () =>
    shadow(30) +
    ln("M38 24q12-18 24 0", K.navy, 5) +
    r(24, 22, 52, 70, K.teal, 14) +
    r(52, 22, 24, 70, "#0b5f58", 12) +
    r(32, 56, 36, 26, K.tealL, 6) +
    r(46, 54, 8, 4, K.gold, 2),
  sandwich: () =>
    shadow(36) +
    p("M14 70L50 30l36 40z", "#e8c48a") +
    p("M14 66l36-30 36 30v6h-72z", K.leafL) +
    p("M14 70l36-30 36 30v4h-72z", K.red) +
    p("M12 76h76v10h-76z", "#e8c48a") +
    p("M50 76h38v10h-38z", "#d2a865"),
  umbrella: () =>
    shadow(26) +
    p("M12 50q38-48 76 0z", K.plum) +
    p("M50 10q38 2 38 40h-38z", "#3c5a6b") +
    ln("M50 50v34q0 8 8 8q8 0 8-8", K.ink, 5) +
    r(48, 4, 4, 8, K.ink, 2),
  couch: () =>
    shadow(46) +
    r(14, 30, 72, 34, K.coral, 10) +
    r(50, 30, 36, 34, "#a94531", 10) +
    r(4, 46, 18, 34, K.coral, 8) +
    r(78, 46, 18, 34, "#a94531", 8) +
    r(18, 58, 64, 20, K.coralL, 6) +
    r(14, 78, 6, 12, K.woodD) +
    r(80, 78, 6, 12, K.woodD),
  tv: () =>
    shadow(34) +
    r(8, 14, 84, 56, K.ink, 6) +
    r(13, 19, 74, 46, "#3fa79a") +
    p("M13 19h74v46z", K.teal) +
    r(44, 70, 12, 12, K.greyD) +
    r(30, 82, 40, 6, K.greyD, 3),
  remote: () =>
    shadow(16) +
    r(40, 14, 20, 78, K.ink, 8) +
    c(50, 28, 5, K.red) +
    [0, 1, 2]
      .map((row) => r(44, 44 + row * 12, 4, 6, K.grey, 1) + r(52, 44 + row * 12, 4, 6, K.grey, 1))
      .join(""),
  vase: () =>
    shadow(20) +
    p("M38 52q-10 18 0 40h24q10-22 0-40z", K.teal) +
    p("M50 52h12q10 18 0 40h-12z", "#0b5f58") +
    ln("M44 52q-8-24-18-30M50 52V16M56 52q8-24 18-30", K.leafD, 3) +
    c(26, 20, 8, K.coralL) +
    c(50, 14, 8, K.goldL) +
    c(74, 20, 8, K.coralL),
  "sports-ball": () =>
    shadow(28) +
    c(50, 60, 30, K.ivory) +
    p("M50 30a30 30 0 0 1 0 60z", K.paper) +
    p("M50 46l12 9-5 14h-14l-5-14z", K.ink) +
    ln("M50 46V30M62 55l16-6M57 69l9 12M43 69l-9 12M38 55l-16-6", K.ink, 2.5),
  bicycle: () =>
    shadow(44) +
    c(26, 68, 18, K.ink) +
    c(26, 68, 13, K.white) +
    c(74, 68, 18, K.ink) +
    c(74, 68, 13, K.white) +
    ln("M26 68l16-28h24l8 28M42 40l14 28h18M56 68l10-28M36 30h12M64 34h10", K.coral, 5),
  car: () =>
    shadow(46) +
    p("M8 70v-16q2-8 12-10l14-14h30l16 14q12 2 14 10v16z", K.coral) +
    p("M60 30l16 14q12 2 14 10v16h-40z", "#a94531") +
    p("M38 34h12v12h-22z", K.sky) +
    p("M54 34h8l12 12h-20z", K.sky) +
    c(26, 72, 10, K.ink) +
    c(74, 72, 10, K.ink) +
    c(26, 72, 4, K.grey) +
    c(74, 72, 4, K.grey),
  bus: () =>
    shadow(46) +
    r(6, 22, 88, 54, K.gold, 8) +
    r(52, 22, 42, 54, "#c98d1e", 8) +
    [0, 1, 2, 3].map((i) => r(12 + i * 20, 30, 14, 16, K.sky, 2)).join("") +
    r(6, 54, 88, 5, K.ink) +
    c(26, 78, 9, K.ink) +
    c(74, 78, 9, K.ink),
  dog: () =>
    shadow(36) +
    e(54, 62, 28, 16, K.wood) +
    r(30, 66, 8, 24, K.wood, 3) +
    r(66, 66, 8, 24, K.woodD, 3) +
    ln("M82 56q10-10 8-20", K.woodD, 5) +
    c(30, 44, 16, K.wood) +
    e(20, 40, 6, 12, K.woodD) +
    e(22, 50, 8, 6, K.goldL) +
    c(28, 40, 2.6, K.ink) +
    c(16, 50, 3, K.ink),
  cat: () =>
    shadow(30) +
    ln("M74 84q20-4 14-26", K.greyD, 6) +
    e(52, 70, 24, 20, K.grey) +
    c(48, 40, 17, K.grey) +
    p("M34 32l2-18 12 10z", K.grey) +
    p("M62 32l-2-18-12 10z", K.greyD) +
    c(42, 38, 2.6, K.ink) +
    c(54, 38, 2.6, K.ink) +
    p("M46 46h4l-2 3z", K.coral),
  bird: () =>
    shadow(22) +
    ln("M44 80v10M54 80v10", K.gold, 3) +
    e(50, 62, 22, 18, "#5aa9d6") +
    c(64, 44, 13, "#5aa9d6") +
    p("M76 42l12 4-12 4z", K.gold) +
    p("M34 56q14-6 22 10q-16 4-22-10z", "#3b8bbb") +
    e(48, 68, 12, 8, K.ivory) +
    c(67, 42, 2.4, K.ink),
  bench: () =>
    shadow(46) +
    r(6, 36, 88, 9, K.wood, 2) +
    r(6, 48, 88, 9, K.woodD, 2) +
    r(4, 60, 92, 9, K.wood, 2) +
    r(14, 69, 6, 22, K.greyD) +
    r(80, 69, 6, 22, K.greyD),
  "traffic-light": () =>
    shadow(16) +
    r(46, 70, 8, 22, K.greyD) +
    r(32, 6, 36, 66, K.ink, 8) +
    c(50, 20, 8, K.red) +
    c(50, 39, 8, K.gold) +
    c(50, 58, 8, "#3fbf6a"),
};

/** One object as a standalone icon (decorative; the word next to it names it). */
export function objectIcon(id, cls = "wh-icon") {
  const draw = OBJECTS[id];
  if (!draw) return "";
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${draw()}</svg>`;
}
