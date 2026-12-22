// Scene art: small full-color drawings for the data scenes (map places, bar labels, card rows, compare sides), in
// the flat, warm style of the ACCESS Practice Lab illustration library (access-practice-lab/pictures/). They replace
// the line icons those scenes used to show, which made a town map look like a wireframe.
//
// Every drawing lives in a 100 x 100 box (ground line near y 90) and is placed with art(name, x, y, size). Fills are
// SVG presentation attributes (the page CSP forbids style attributes, not these). Colors are fixed illustration
// colors, like the library pictures; the words beside each drawing carry the meaning, never the color.
// SCHEMA.md ("Scenes") lists the names; gates/static.mjs rejects an unknown one.

const C = {
  navy: "#17324D",
  teal: "#1FA6A2",
  tealDark: "#167f7c",
  amber: "#F2C15B",
  coral: "#E07A5F",
  brick: "#C0533A",
  brickDark: "#9a3f2c",
  roof: "#B4473A",
  cream: "#FBF1DE",
  wall: "#F3E3C3",
  green: "#4f9a55",
  green2: "#76b863",
  trunk: "#8A5A3B",
  glass: "#BFE3F0",
  gray: "#9AA5B1",
  grayDark: "#6b7785",
  sand: "#E9C98B",
  sandDark: "#c9a465",
  mud: "#8B6A4A",
  water: "#9FD3E6",
  white: "#ffffff",
  ink: "#24323F",
};

const R = (x, y, w, h, fill, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra}/>`;
const Ci = (cx, cy, r, fill, extra = "") =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${extra}/>`;
const P = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${extra}/>`;
const L = (x1, y1, x2, y2, stroke, w = 2) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`;
const E = (cx, cy, rx, ry, fill, extra = "") =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"${extra}/>`;
const shadow = (cx = 50, w = 40) => E(cx, 91, w, 4, "#1c2f4a", ' opacity=".12"');
const line = (c = C.ink, w = 1.5) => ` stroke="${c}" stroke-width="${w}" stroke-linejoin="round"`;

const tree = (cx, base, r, dark = false) =>
  `${R(cx - 3, base - r * 1.6, 6, r * 1.6, C.trunk)}${Ci(cx, base - r * 1.9, r, dark ? C.green : C.green2)}${Ci(cx - r * 0.45, base - r * 2.2, r * 0.45, dark ? C.green2 : "#93c97d", ' opacity=".55"')}`;

const house = () =>
  `${shadow()}${R(18, 46, 64, 44, C.wall, line(C.ink, 1))}${R(64, 20, 8, 18, C.brick)}${P("M10 50 L50 16 L90 50 Z", C.roof, line(C.brickDark, 1.5))}${R(43, 64, 14, 26, C.navy)}${Ci(54, 78, 1.4, C.amber)}${R(24, 56, 13, 12, C.glass, line(C.white, 2))}${R(63, 56, 13, 12, C.glass, line(C.white, 2))}`;
const pot = (cx, base, w = 18) =>
  P(`M${cx - w / 2} ${base - 16} h${w} l-3 16 h-${w - 6} z`, C.coral, line(C.brickDark, 1));

const ART = {
  house,
  houses: () =>
    `${shadow(50, 46)}<g transform="translate(-2 18) scale(.62)">${house()}</g><g transform="translate(40 24) scale(.6)">${house()}</g>`,
  store: () =>
    `${shadow()}${R(12, 40, 76, 50, C.cream, line(C.ink, 1))}${R(12, 26, 76, 15, C.teal)}${R(22, 31, 56, 5, C.white, ' rx="2" opacity=".85"')}${[
      0, 1, 2, 3, 4, 5,
    ]
      .map((i) =>
        P(`M${12 + i * 12.67} 41 h12.67 v9 a6.33 5 0 0 1 -12.67 0 z`, i % 2 ? C.white : C.coral),
      )
      .join(
        "",
      )}${R(18, 60, 34, 22, C.glass, line(C.white, 2))}${E(28, 76, 6, 3, C.sand)}${E(40, 76, 6, 3, C.sand)}${R(60, 58, 20, 32, C.navy)}`,
  school: () =>
    `${shadow(48, 44)}${R(8, 42, 76, 48, C.brick, line(C.brickDark, 1))}${P("M30 42 L46 22 L62 42 Z", C.brickDark)}${Ci(46, 34, 5.5, C.white, line(C.navy, 1.5))}${L(46, 34, 46, 31, C.navy, 1.2)}${L(46, 34, 48.5, 34, C.navy, 1.2)}${[
      14, 26, 60, 72,
    ]
      .map((x) => R(x, 50, 9, 9, C.glass, line(C.white, 1.5)))
      .join(
        "",
      )}${[14, 26, 60, 72].map((x) => R(x, 66, 9, 9, C.glass, line(C.white, 1.5))).join("")}${R(40, 66, 12, 24, C.navy)}${L(90, 90, 90, 12, C.grayDark, 2)}${P("M90 12 h10 l-3 4 3 4 h-10 z", C.teal)}`,
  park: () =>
    `${E(50, 86, 46, 9, C.green2)}${tree(28, 84, 15, true)}${tree(70, 82, 11)}${R(40, 76, 22, 3, C.trunk)}${L(42, 79, 42, 84, C.trunk, 2)}${L(60, 79, 60, 84, C.trunk, 2)}${Ci(84, 84, 2.5, C.coral)}${Ci(14, 86, 2, C.amber)}`,
  "bus-stop": () =>
    `${shadow(44, 40)}${R(8, 32, 54, 6, C.navy, ' rx="2"')}${L(12, 38, 12, 90, C.grayDark, 3)}${L(58, 38, 58, 90, C.grayDark, 3)}${R(14, 40, 42, 30, C.glass, ' opacity=".6"')}${R(18, 74, 34, 4, C.trunk)}${L(22, 78, 22, 86, C.trunk, 2)}${L(48, 78, 48, 86, C.trunk, 2)}${L(80, 90, 80, 22, C.grayDark, 3)}${Ci(80, 22, 11, C.teal, line(C.white, 2))}${R(74, 17, 12, 8, C.white, ' rx="2"')}${Ci(76.5, 26, 1.6, C.white)}${Ci(83.5, 26, 1.6, C.white)}`,
  lot: () =>
    `${R(10, 50, 80, 40, C.sand, ` rx="4" stroke="${C.sandDark}" stroke-width="2" stroke-dasharray="6 4"`)}${Ci(26, 70, 3, C.sandDark)}${Ci(70, 80, 2.5, C.sandDark)}${P("M18 88 l3 -7 3 7 M74 62 l3 -7 3 7", "none", ` stroke="${C.green}" stroke-width="2"`)}${L(50, 74, 50, 22, C.trunk, 3)}${P("M50 22 h22 l-6 7 6 7 h-22 z", C.amber, line(C.brickDark, 1))}`,
  museum: () =>
    `${shadow(50, 44)}${R(10, 86, 80, 5, "#d8cdb6")}${R(14, 46, 72, 40, "#EDE6D6", line(C.ink, 1))}${P("M8 46 L50 18 L92 46 Z", "#d8cdb6", line(C.ink, 1))}${Ci(50, 36, 5, C.teal)}${[
      22, 38, 56, 72,
    ]
      .map((x) => R(x, 50, 7, 36, C.white, line("#c8bda5", 1)))
      .join("")}`,
  aquarium: () =>
    `${shadow(50, 44)}${R(10, 26, 80, 62, C.water, ` rx="6"${line(C.navy, 2.5)}`)}${R(12, 76, 76, 10, C.sand)}${P("M24 78 q-6 -14 2 -26 q-4 12 4 26 z", C.green)}${P("M76 78 q6 -10 -2 -22 q6 10 0 22 z", C.green2)}${E(46, 48, 10, 6, C.coral)}${P("M36 48 l-7 -5 v10 z", C.coral)}${Ci(50, 46, 1.5, C.ink)}${E(64, 62, 7, 4.5, C.amber)}${P("M71 62 l6 -4 v8 z", C.amber)}${Ci(61, 61, 1.2, C.ink)}${Ci(54, 36, 2, C.white, ' opacity=".8"')}${Ci(58, 31, 1.4, C.white, ' opacity=".8"')}`,
  barn: () =>
    `${shadow(50, 44)}${R(16, 46, 68, 44, "#C0453A", line("#8E2E28", 1))}${P("M10 48 L28 24 H72 L90 48 Z", "#8E2E28")}${R(44, 30, 12, 10, C.white)}${R(36, 62, 28, 28, C.white)}${L(38, 64, 62, 88, "#C0453A", 3)}${L(62, 64, 38, 88, "#C0453A", 3)}${tree(92, 90, 6, true)}`,
  "beaker-muddy": () =>
    `${shadow(50, 26)}${P("M28 24 h44 M32 24 v62 a4 4 0 0 0 4 4 h28 a4 4 0 0 0 4 -4 v-62", "none", line(C.gray, 3))}${P("M34 50 h32 v36 a2 2 0 0 1 -2 2 h-28 a2 2 0 0 1 -2 -2 z", C.mud)}${E(50, 50, 16, 2.5, "#a2825f")}${L(36, 36, 42, 36, C.gray, 1.5)}${L(36, 44, 40, 44, C.gray, 1.5)}${Ci(44, 66, 2, "#6d5238")}${Ci(56, 76, 2.5, "#6d5238")}`,
  "cup-rocks": () =>
    `${shadow(50, 28)}${[30, 38, 46, 54, 62, 70].map((x, i) => Ci(x, 42 - (i % 2) * 4, 6, i % 3 ? C.gray : C.grayDark)).join("")}${P("M24 44 h52 l-6 46 h-40 z", C.white, line(C.gray, 2))}${R(28, 56, 44, 8, C.teal, ' opacity=".35"')}`,
  "cup-sand": () =>
    `${shadow(50, 28)}${E(50, 44, 25, 9, C.sand)}${Ci(42, 41, 1.2, C.sandDark)}${Ci(56, 43, 1.2, C.sandDark)}${Ci(50, 38, 1.2, C.sandDark)}${P("M24 44 h52 l-6 46 h-40 z", C.white, line(C.gray, 2))}${R(28, 56, 44, 8, C.amber, ' opacity=".45"')}`,
  cotton: () =>
    `${shadow(50, 34)}${[
      [32, 70],
      [50, 64],
      [68, 70],
      [41, 80],
      [59, 80],
    ]
      .map(
        ([x, y]) =>
          `${Ci(x, y, 12, C.white, line("#c9d2db", 1.5))}${Ci(x - 3, y - 3, 4, "#eef2f5")}`,
      )
      .join("")}`,
  timer: () =>
    `${shadow(50, 26)}${R(44, 14, 12, 8, C.navy, ' rx="2"')}${L(70, 30, 76, 24, C.navy, 4)}${Ci(50, 56, 32, C.white, line(C.navy, 4))}${[
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]
      .map((k) => {
        const a = (k * Math.PI) / 6;
        return L(
          50 + Math.sin(a) * 25,
          56 - Math.cos(a) * 25,
          50 + Math.sin(a) * 28,
          56 - Math.cos(a) * 28,
          C.grayDark,
          2,
        );
      })
      .join(
        "",
      )}${P("M50 56 L50 30 A26 26 0 0 1 72.5 43 Z", C.teal, ' opacity=".35"')}${L(50, 56, 50, 34, C.coral, 3)}${Ci(50, 56, 3, C.navy)}`,
  cereal: () =>
    `${shadow(50, 34)}${[30, 40, 50, 60, 70, 36, 46, 56, 64].map((x, i) => Ci(x, i < 5 ? 52 : 46, 5, C.amber, line("#c99a35", 1.2)) + Ci(x, i < 5 ? 52 : 46, 1.8, "#fff6dd")).join("")}${P("M16 54 h68 a34 30 0 0 1 -68 0 z", C.teal, line(C.tealDark, 1.5))}${R(24, 60, 52, 4, C.white, ' opacity=".35" rx="2"')}`,
  "dried-apples": () =>
    `${shadow(50, 34)}${[
      [34, 62],
      [62, 58],
      [48, 76],
    ]
      .map(
        ([x, y]) =>
          `${Ci(x, y, 16, "#d9534a")}${Ci(x, y, 13, "#f3d9a4")}${Ci(x, y, 4, "#e8c88a")}${Ci(x - 2, y - 1, 1.2, C.trunk)}${Ci(x + 2, y + 1, 1.2, C.trunk)}`,
      )
      .join("")}`,
  seeds: () =>
    `${E(50, 78, 36, 10, C.white, line(C.gray, 1.5))}${[
      [34, 74, 20],
      [44, 70, -30],
      [54, 76, 10],
      [62, 70, 40],
      [40, 80, -10],
      [58, 82, 25],
      [50, 66, 0],
      [68, 77, -20],
    ]
      .map(([x, y, r], i) =>
        E(x, y, 5, 3, i % 2 ? "#c9a26b" : "#7d6b4f", ` transform="rotate(${r} ${x} ${y})"`),
      )
      .join("")}`,
  "plant-window": () =>
    `${R(12, 12, 76, 60, C.glass, line(C.white, 4))}${L(50, 12, 50, 72, C.white, 4)}${L(12, 42, 88, 42, C.white, 4)}${Ci(26, 26, 8, C.amber)}${R(8, 72, 84, 6, "#e7d8bd")}${P("M50 70 V36 M50 50 q-14 -2 -16 -12 q12 0 16 12 M50 44 q12 -4 16 -14 q-12 2 -16 14 M50 58 q10 0 14 -8 q-10 0 -14 8", C.green, ` stroke="${C.green}" stroke-width="2.5"`)}${pot(50, 88, 22)}`,
  "plant-closet": () =>
    `${R(14, 10, 72, 80, C.navy)}${R(14, 10, 72, 80, "none", line("#0e2236", 3))}${P("M86 10 l10 6 v78 l-10 -4 z", "#a4764f")}${R(22, 74, 56, 4, "#2b4560")}${P("M50 70 V52 M50 58 q-9 2 -12 -4 q8 -2 12 4 M50 54 q8 -2 10 -8 q-8 0 -10 8", "#d9c35a", ` stroke="#d9c35a" stroke-width="2"`)}${pot(50, 74, 16)}`,
  "plant-shelf": () =>
    `${R(10, 20, 80, 60, "#f2e8d6")}${R(8, 70, 84, 6, C.trunk)}${L(18, 76, 18, 88, C.trunk, 3)}${L(82, 76, 82, 88, C.trunk, 3)}${P("M50 56 V40 M50 46 q-9 -2 -11 -9 q8 0 11 9 M50 44 q8 -3 10 -10 q-8 2 -10 10", C.green2, ` stroke="${C.green2}" stroke-width="2"`)}${pot(50, 70, 16)}${R(70, 24, 16, 12, C.glass, line(C.white, 2))}`,
  reading: () =>
    `${shadow(50, 40)}${E(50, 86, 42, 6, C.teal, ' opacity=".35"')}${P("M50 34 C38 28 22 28 12 32 V80 C22 76 38 76 50 82 Z", C.white, line(C.navy, 2))}${P("M50 34 C62 28 78 28 88 32 V80 C78 76 62 76 50 82 Z", C.white, line(C.navy, 2))}${[42, 50, 58, 66].map((y) => L(18, y, 44, y + 2, C.gray, 1.5) + L(56, y + 2, 82, y, C.gray, 1.5)).join("")}${P("M60 26 v18 l4 -4 4 4 v-18 z", C.coral)}`,
  "math-game": () =>
    `${shadow(50, 40)}<g transform="rotate(-10 34 60)">${R(18, 44, 32, 32, C.white, ` rx="6"${line(C.navy, 2)}`)}${Ci(26, 52, 3, C.navy)}${Ci(34, 60, 3, C.navy)}${Ci(42, 68, 3, C.navy)}</g><g transform="rotate(8 66 62)">${R(52, 46, 30, 40, C.amber, ` rx="4"${line("#c99a35", 2)}`)}<text x="67" y="74" text-anchor="middle" font-size="20" font-weight="800" fill="${C.navy}" font-family="sans-serif">7</text></g>${P("M70 20 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 z", C.coral)}`,
  "filter-a": () =>
    `${shadow(50, 30)}${P("M30 14 h40 v40 l-12 14 h-16 l-12 -14 z", C.white, line(C.gray, 2))}${[36, 46, 56, 64, 41, 51, 61].map((x, i) => Ci(x, i < 4 ? 46 : 38, 5, i % 2 ? C.gray : C.grayDark)).join("")}${P("M48 68 v8", "none", ` stroke="#9b8466" stroke-width="3"`)}${P("M32 76 h36 l-4 14 h-28 z", "#bfa98a", line(C.gray, 2))}`,
  "filter-b": () =>
    `${shadow(50, 30)}${P("M30 14 h40 v40 l-12 14 h-16 l-12 -14 z", C.white, line(C.gray, 2))}${R(32, 20, 36, 12, C.gray)}${Ci(38, 24, 3, C.grayDark)}${Ci(52, 26, 3, C.grayDark)}${Ci(62, 23, 3, C.grayDark)}${R(32, 32, 36, 12, C.sand)}${R(32, 44, 36, 10, "#f4f6f8")}${Ci(40, 49, 4, C.white, line("#c9d2db", 1))}${Ci(52, 49, 4, C.white, line("#c9d2db", 1))}${Ci(62, 49, 4, C.white, line("#c9d2db", 1))}${P("M48 68 v8", "none", ` stroke="${C.water}" stroke-width="3"`)}${P("M32 76 h36 l-4 14 h-28 z", C.water, line(C.gray, 2))}`,
  "trail-mix": () =>
    `${shadow(50, 36)}${[30, 40, 50, 60, 70, 35, 45, 55, 65, 50].map((x, i) => (i % 3 === 0 ? Ci(x, i < 5 ? 54 : 47, 4, C.amber) : i % 3 === 1 ? Ci(x, i < 5 ? 54 : 47, 4.5, "#f3d9a4", line("#d9534a", 1.5)) : E(x, i < 5 ? 54 : 47, 3.5, 2.2, "#7d6b4f"))).join("")}${P("M14 56 h72 a36 30 0 0 1 -72 0 z", C.coral, line(C.brickDark, 1.5))}`,
  "trail-mix-big": () =>
    `${shadow(50, 40)}${[
      24, 32, 40, 48, 56, 64, 72, 78, 28, 36, 44, 52, 60, 68, 74, 34, 42, 50, 58, 66, 46, 54,
    ]
      .map((x, i) => {
        const y = i < 8 ? 56 : i < 15 ? 49 : i < 20 ? 42 : 36;
        return i % 3 === 0
          ? Ci(x, y, 4, C.amber)
          : i % 3 === 1
            ? Ci(x, y, 4.5, "#f3d9a4", line("#d9534a", 1.5))
            : E(x, y, 3.5, 2.2, "#7d6b4f");
      })
      .join("")}${P("M10 58 h80 a40 30 0 0 1 -80 0 z", C.coral, line(C.brickDark, 1.5))}`,
  // A plate in full sun: the light wins, only a puddle is left.
  "ice-sun": () =>
    `${Ci(74, 22, 12, C.amber)}${[0, 1, 2, 3, 4, 5, 6, 7]
      .map((i) => {
        const a = (i * Math.PI) / 4;
        return L(
          74 + Math.cos(a) * 16,
          22 + Math.sin(a) * 16,
          74 + Math.cos(a) * 21,
          22 + Math.sin(a) * 21,
          C.amber,
          2.5,
        );
      })
      .join(
        "",
      )}${shadow(46, 36)}${E(46, 78, 36, 10, C.white, line(C.gray, 1.5))}${P("M24 78 q8 -6 18 -3 q10 -5 18 1 q8 0 8 4 q-10 5 -22 3 q-14 2 -22 -5 z", C.water, ' opacity=".85"')}${E(40, 76, 6, 1.6, C.white, ' opacity=".7"')}`,
  // The same plate under a tree: cool shade, the cubes are still there.
  "ice-shade": () =>
    `${tree(76, 70, 16, true)}${E(56, 80, 46, 13, "#1c2f4a", ' opacity=".12"')}${shadow(42, 34)}${E(42, 80, 34, 9, C.white, line(C.gray, 1.5))}${[
      [26, 64],
      [40, 60],
      [52, 66],
      [34, 70],
    ]
      .map(
        ([x, y]) =>
          `${R(x, y, 13, 12, "#e4f4fb", ` rx="2.5"${line("#9fc8da", 1.2)}`)}${R(x + 2, y + 2, 4, 3, C.white, ' rx="1" opacity=".9"')}`,
      )
      .join("")}`,
  "plant-helper": () =>
    `${shadow(50, 40)}${P("M34 60 V38 M34 46 q-10 -2 -12 -10 q9 0 12 10 M34 44 q9 -3 11 -11 q-9 2 -11 11", C.green, ` stroke="${C.green}" stroke-width="2.5"`)}${pot(34, 86, 22)}${P("M56 60 h26 l-3 26 h-20 z", C.teal, line(C.tealDark, 1.5))}${P("M82 66 q10 -2 12 -10", "none", ` stroke="${C.tealDark}" stroke-width="4" stroke-linecap="round"`)}${P("M56 64 l-14 -10 l3 -4 l14 8 z", C.teal, line(C.tealDark, 1.2))}${[
      [40, 54],
      [38, 60],
      [43, 63],
    ]
      .map(([x, y]) => E(x, y, 1.6, 2.6, C.water))
      .join("")}`,
  "paper-helper": () =>
    `${shadow(50, 40)}${[0, 1, 2, 3].map((i) => `<g transform="rotate(${-8 + i * 5} 50 60)">${R(26, 30 + i * 3, 46, 54, C.white, ` rx="2"${line(C.gray, 1.2)}`)}</g>`).join("")}${[44, 52, 60, 68].map((y) => L(34, y + 6, 66, y + 6, "#c9d2db", 2)).join("")}${R(34, 42, 20, 4, C.coral, ' rx="2"')}${P("M72 20 l6 14 l-4 2 l-6 -14 z", C.amber, line("#c99a35", 1))}${P("M68 18 l4 -2 l2 4 l-4 2 z", C.coral)}`,
  "fish-helper": () =>
    `${shadow(50, 34)}${P("M22 40 q-6 22 6 40 h44 q12 -18 6 -40 z", C.glass, line(C.gray, 2))}${P("M24 52 q26 -4 52 0 q2 14 -6 28 h-40 q-8 -14 -6 -28 z", C.water, ' opacity=".75"')}${E(38, 82, 18, 3, C.sand)}${P("M44 64 q8 -8 16 0 q-8 8 -16 0 z M60 64 l7 -5 v10 z", C.amber, line("#c99a35", 1))}${Ci(48, 63, 1.3, C.navy)}${Ci(68, 54, 2, C.white, ' opacity=".8"')}${Ci(72, 48, 1.4, C.white, ' opacity=".8"')}${[34, 50, 64].map((x) => Ci(x, 26, 2.2, "#b9814a")).join("")}`,
  "calendar-year": () =>
    `${shadow(50, 36)}${R(18, 22, 64, 66, C.white, ` rx="6"${line(C.navy, 1.5)}`)}${R(18, 22, 64, 16, C.coral, ' rx="6"')}${R(18, 32, 64, 6, C.coral)}${L(32, 16, 32, 28, C.navy, 3)}${L(68, 16, 68, 28, C.navy, 3)}${Array.from({ length: 12 }, (_, i) => R(24 + (i % 4) * 14, 44 + Math.floor(i / 4) * 14, 10, 10, i === 4 ? C.amber : "#eef1f4", ' rx="2"')).join("")}`,
  "calendar-month": () =>
    `${shadow(50, 36)}${R(18, 22, 64, 66, C.white, ` rx="6"${line(C.navy, 1.5)}`)}${R(18, 22, 64, 16, C.teal, ' rx="6"')}${R(18, 32, 64, 6, C.teal)}${L(32, 16, 32, 28, C.navy, 3)}${L(68, 16, 68, 28, C.navy, 3)}${Array.from({ length: 20 }, (_, i) => R(23 + (i % 5) * 11.4, 44 + Math.floor(i / 5) * 10.5, 8, 7, i % 5 === 1 ? C.amber : "#eef1f4", ' rx="1.5"')).join("")}`,
  // A slope held by roots and grass.
  "plan-plants": () =>
    `${P("M0 90 L0 56 Q40 44 100 30 L100 90 Z", C.mud)}${P("M0 58 Q40 46 100 32 L100 38 Q40 52 0 64 Z", C.green2)}${tree(30, 56, 9, true)}${tree(68, 44, 8)}${[14, 46, 84].map((x) => P(`M${x} ${x < 50 ? 58 : 40} q-3 -8 -1 -12 M${x + 3} ${x < 50 ? 58 : 40} q2 -8 4 -10`, "none", ` stroke="${C.green}" stroke-width="2"`)).join("")}${P("M30 62 q-6 10 -12 14 M30 62 q4 12 10 16 M68 50 q-6 12 -10 18 M68 50 q6 10 12 14", "none", ' stroke="#f0dcb4" stroke-width="1.6"')}`,
  // The same slope held by a stone wall.
  "plan-wall": () =>
    `${P("M0 90 L0 56 Q40 44 100 30 L100 90 Z", C.mud)}${P("M0 58 Q40 46 100 32 L100 38 Q40 52 0 64 Z", "#a7b56a")}${Array.from({ length: 4 }, (_, r) => Array.from({ length: 5 }, (_, c) => R(8 + c * 18 + (r % 2) * 9, 58 + r * 8, 16, 7, r % 2 ? C.gray : "#b6bfc8", ` rx="2"${line(C.grayDark, 0.8)}`)).join("")).join("")}`,
  walk: () =>
    `${shadow(50, 30)}${Ci(50, 22, 9, "#c98e62")}${P("M41 18 q9 -10 18 0 q-4 -4 -18 0 z", "#2a1d17")}${P("M42 32 h16 l4 26 h-24 z", C.teal)}${R(56, 34, 10, 16, C.coral, ' rx="3"')}${P("M44 58 l-8 28 h6 l8 -22 z M56 58 l8 28 h-6 l-8 -22 z", C.navy)}${P("M42 34 l-8 18 M58 34 l6 16", "none", ` stroke="#c98e62" stroke-width="5" stroke-linecap="round"`)}`,
  bike: () =>
    `${shadow(50, 40)}${Ci(26, 72, 16, "none", line(C.navy, 4))}${Ci(74, 72, 16, "none", line(C.navy, 4))}${P("M26 72 L42 48 H66 L74 72 M42 48 L52 72 L66 48 M52 72 H26", "none", ` stroke="${C.coral}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`)}${P("M38 44 h10", "none", ` stroke="${C.navy}" stroke-width="5" stroke-linecap="round"`)}${P("M66 48 l-2 -10 h8", "none", ` stroke="${C.navy}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"`)}${Ci(52, 72, 3, C.navy)}`,
};

export const ART_NAMES = Object.keys(ART);

/** A drawing at (x, y), `size` units square. Unknown names draw nothing (the gate rejects them first). */
export function art(name, x, y, size) {
  const f = ART[name];
  if (!f) return "";
  return `<g class="sc-art" transform="translate(${x} ${y}) scale(${size / 100})" aria-hidden="true">${f()}</g>`;
}

/** A tree for empty map cells: the same drawing language as the places. */
export const mapTree = (x, y, size) =>
  `<g class="sc-art" transform="translate(${x} ${y}) scale(${size / 100})" aria-hidden="true">${tree(34, 90, 14, true)}${tree(66, 90, 11)}</g>`;
