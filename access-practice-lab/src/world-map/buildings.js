// The sixteen places on the map, each drawn once in a 200 x 180 box with the ground at y = 150. draw.js owns the light.
import { disc, line, mix, oval, path, pen, poly, rect } from "./draw.js";

const W = "#fff4df"; // plaster
const STONE = "#e6dcc8";
const spin = (x, y) => ` class="wm-spin" style="transform-origin:${x}px ${y}px"`;

const ART = {
  // A lighthouse that listens: sound rings travel out from the lamp room.
  listening(p) {
    const band = (y0, y1, col) => {
      const x = (y) => 14 + ((y - 62) / 88) * 8;
      return (
        poly([[96 - x(y1), y1], [96 - x(y0), y0], [96 + x(y0), y0], [96 + x(y1), y1]], p.c(col)) +
        poly([[100, y1], [100, y0], [96 + x(y0), y0], [96 + x(y1), y1]], p.dk(col, 0.22))
      );
    };
    const ring = (r, o) =>
      line(`M${96 - r * 0.8} ${44 - r * 0.6}a${r} ${r} 0 0 0 0 ${r * 1.2}M${96 + r * 0.8} ${44 - r * 0.6}a${r} ${r} 0 0 1 0 ${r * 1.2}`, p.night ? "#ffd27a" : "#0e8f9c", 4.5, ` class="wm-ring" style="animation-delay:${o}s"`);
    return (
      p.shadow(112, 152, 78, 12) +
      path("M34 150q2-16 20-17 8-9 24-6 20-6 40 0 22-4 30 6 18 0 22 17-60 10-136 0z", p.c("#a9a294")) +
      path("M112 127q22-4 30 6 18 0 22 17-28 5-62 5z", p.dk("#a9a294", 0.28)) +
      p.box(126, 146, 34, 22, 18, W) + p.roof(126, 124, 34, 13, 18, "#0e8f9c", W, 4) + p.win(133, 130, 9, 9) + p.door(147, 146, 8, 13, "#0c6f7a") +
      band(62, 84, "#ffffff") + band(84, 106, "#0fa3b1") + band(106, 128, "#ffffff") + band(128, 148, "#0fa3b1") +
      p.door(88, 148, 14, 20, "#7a4a22") + p.win(92, 70, 8, 10, 4) + p.win(92, 111, 8, 10, 4) +
      rect(77, 56, 38, 6, p.c("#2c4a63"), 2) + line("M79 56V49M87 56V49M105 56V49M113 56V49M78 49H114", p.c("#2c4a63"), 1.8) +
      rect(85, 34, 22, 22, p.night ? "#fff0b8" : "#ffe58f", 2) + rect(97, 34, 10, 22, p.night ? "#ffd166" : "#f8cc56") + line("M92 34V56M101 34V56", p.c("#2c4a63"), 1.6) +
      path("M81 35q15-21 30 0z", p.c("#0fa3b1")) + path("M97 24q9 2 14 11H97z", p.dk("#0fa3b1", 0.3)) + disc(96, 22, 3, p.c("#f2b632")) +
      (p.night ? `<g class="wm-beam">${poly([[84, 44], [-30, 14], [-30, 70]], "#ffe9a8", ' opacity=".3"')}</g>` : "") + ring(34, 0) + ring(50, 0.6)
    );
  },
  // A library under an open book.
  reading(p) {
    const ind = "#3d56b2";
    return (
      p.shadow() + p.box(48, 150, 96, 48, 26, W) +
      rect(44, 144, 104, 7, p.c(STONE), 1) +
      [58, 78, 108, 128].map((x) => rect(x, 108, 7, 37, p.lt(STONE, 0.5)) + rect(x + 5, 108, 2, 37, p.dk(STONE, 0.2))).join("") +
      p.win(67, 116, 9, 18, 4) + p.win(117, 116, 9, 18, 4) + p.door(88, 145, 17, 29, "#27408b") +
      path("M96 106Q60 76 14 92v-8Q60 66 96 94z", p.dk(ind, 0.1)) + path("M96 106Q134 76 188 88v-8Q134 66 96 94z", p.dk(ind, 0.35)) +
      path("M96 98Q60 70 18 84L26 48Q66 38 96 64z", p.c("#ffffff")) + path("M96 98Q134 70 184 80L172 44Q126 38 96 64z", p.dk("#ffffff", 0.16)) +
      line("M36 58Q66 52 86 68M34 67Q64 60 86 77M32 76Q62 69 86 86", p.c("#9fb2dd"), 3) +
      line("M106 68Q134 52 162 55M106 77Q134 61 165 64M106 86Q134 70 168 73", p.dk("#9fb2dd", 0.15), 3) +
      path("M139 43l10-1v24l-5-4-5 5z", p.c("#f2b632")) +
      p.box(22, 152, 24, 6, 8, "#d9661f") + p.box(24, 146, 22, 6, 8, "#1fa6a2") + p.box(21, 140, 23, 6, 8, "#f2b632") + p.bush(168, 152, 9)
    );
  },
  // An open-air stage with a shell roof.
  speaking(p) {
    const g = "#b8402f";
    const arc = (r, col, dark) => path(`M${98 - r} 134a${r} ${r} 0 0 1 ${2 * r} 0z`, p.c(col)) + path(`M${98 + r * 0.25} ${134 - r * 0.97}A${r} ${r} 0 0 1 ${98 + r} 134H${98 + r * 0.25}z`, p.dk(col, dark), ' opacity=".55"');
    return (
      p.shadow(112, 153, 92, 13) +
      path("M44 126A66 66 0 0 1 122 66l20 4a66 66 0 0 1 36 62l-14 4z", p.dk(g, 0.42)) +
      arc(66, g, 0.22) + arc(55, "#f6d9a8", 0.18) + arc(45, "#e06a3c", 0.22) + arc(35, "#f6d9a8", 0.2) + arc(25, p.night ? "#ffcf7a" : "#7c2a1f", 0.2) +
      p.box(26, 150, 132, 16, 20, "#8d5a34", "#c98d56") + line("M34 142H150", p.lt("#8d5a34", 0.25), 2) +
      [40, 62, 120, 142].map((x) => disc(x, 148, 3.4, p.night ? "#ffe08a" : "#ffd45e")).join("") +
      line("M92 132V92", p.c("#2b3a4f"), 3.4) + oval(92, 134, 10, 3, p.c("#2b3a4f")) + rect(86, 74, 12, 20, p.c("#dfe7ee"), 6) + path("M93 74a6 6 0 0 1 5 6v8a6 6 0 0 1-5 6z", p.dk("#dfe7ee", 0.25)) + line("M86 81h12M86 86h12", p.c("#8b9bab"), 1.4) +
      path("M120 22h52q9 0 9 9v19q0 9-9 9h-28l-14 13 2-13h-12q-9 0-9-9V31q0-9 9-9z", p.night ? "#f7fbff" : "#ffffff") + line("M122 35h46M122 46h30", p.c(g), 4.6)
    );
  },
  // A pencil tower beside a writer's cottage.
  writing(p) {
    const y = "#f7c531";
    return (
      p.shadow(110, 152, 84, 12) +
      p.box(104, 150, 54, 36, 24, W) + p.roof(104, 114, 54, 26, 24, "#b5581c", W) + p.win(112, 122, 13, 13) + p.door(136, 150, 14, 22, "#7a3d12") +
      rect(142, 76, 9, 16, p.dk("#c96f35", 0.1)) +
      poly([[54, 150], [54, 64], [64, 60], [64, 152]], p.lt(y, 0.35)) + poly([[64, 152], [64, 60], [82, 60], [82, 152]], p.c(y)) + poly([[82, 152], [82, 60], [92, 64], [92, 150]], p.dk(y, 0.3)) +
      path("M54 64q5-7 10-4 9-8 18 0 6-4 10 4L76 24q-3-4-6 0z", p.c("#f5d9ab")) + path("M82 60q6-4 10 4L76 24q-1-2-3-2z", p.dk("#f5d9ab", 0.22)) + path("M66 34l4-10q3-4 6 0l4 10q-7 4-14 0z", p.c("#31445e")) +
      rect(54, 134, 38, 5, p.dk("#c9d3db", 0.05)) + rect(54, 141, 38, 4, p.dk("#c9d3db", 0.15)) +
      p.win(67, 74, 12, 14, 6) + p.win(67, 100, 12, 14, 6) +
      `<g transform="rotate(-7 34 132)">${rect(18, 108, 30, 38, p.lt("#ffffff", 0), 2)}${line("M23 117h20M23 124h20M23 131h13", p.c("#7f9cc9"), 2.6)}</g>` + line("M28 146v7M40 145v7", p.dk("#8a6a45", 0.2), 2.6) + p.bush(176, 152, 8)
    );
  },
  games(p) {
    const cols = ["#e0533b", "#f2b632", "#1fa6a2", "#3f7fd1", "#7fb34a", "#e0533b", "#f2b632", "#3f7fd1"];
    const at = (i, r) => [118 + Math.cos((i / 8) * Math.PI * 2) * r, 78 + Math.sin((i / 8) * Math.PI * 2) * r];
    const spokes = cols.map((_, i) => `M118 78L${at(i, 56).map((v) => v.toFixed(1)).join(" ")}`).join("");
    const tent = [0, 1, 2, 3, 4].map((i) => poly([[20 + i * 12, 122], [32 + i * 12, 122], [50, 92]], i % 2 ? p.c("#ffffff") : p.c("#e0533b"))).join("");
    return (
      p.shadow(114, 153, 86, 12) + line("M96 150L122 74M152 148L122 74", p.dk("#2f5d8f", 0.25), 6) +
      `<g${spin(118, 78)}>${line(spokes, p.c("#c9d9e8"), 2.6)}<circle cx="118" cy="78" r="56" fill="none" stroke="${p.c("#2f5d8f")}" stroke-width="5"/><circle cx="118" cy="78" r="46" fill="none" stroke="${p.c("#7fa6cc")}" stroke-width="2.4"/>${cols.map((c, i) => { const [x, y] = at(i, 56); return disc(x, y, 10, p.c(c)) + disc(x - 2, y - 3, 4.6, p.night ? "#ffe08a" : mix(c, "#ffffff", 0.6)); }).join("")}</g>` +
      line("M88 150L114 78M144 150L118 78", p.c("#3a6ea5"), 6) + disc(116, 78, 8, p.c("#f2b632")) + disc(114, 76, 3.4, p.lt("#f2b632", 0.6)) +
      rect(24, 122, 52, 28, p.c(W)) + rect(60, 122, 16, 28, p.dk(W, 0.22)) + p.win(30, 128, 20, 12) + rect(28, 140, 25, 4, p.c("#8d5a34")) + tent + poly([[68, 122], [80, 122], [50, 92]], p.dk("#e0533b", 0.3)) +
      path("M20 122q3 7 6 7t6-7q3 7 6 7t6-7q3 7 6 7t6-7q3 7 6 7t6-7q3 7 6 7t6-7z", p.c("#ffffff")) + p.flag(50, 93, "#f2b632", 18)
    );
  },
  // A round-door den under a hill of puzzle pieces.
  puzzles(p) {
    const piece = (x, y, s, a, col) =>
      `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${path("M4 5h15c-5-10 12-10 8 0h15v13c10-5 10 12 0 8v15H27c5 9-13 9-8 0H4V27c-9 4-9-13 0-9z", p.dk(col, 0.42))}${path("M0 0h15c-5-10 12-10 8 0h15v13c10-5 10 12 0 8v15H23c5 9-13 9-8 0H0V22c-9 4-9-13 0-9z", p.c(col))}${line("M3 4h9", p.lt(col, 0.6), 2.4)}</g>`;
    return (
      p.shadow(108, 152, 92, 12) +
      piece(112, 34, 1.15, 14, "#1fa6a2") + piece(58, 36, 1.2, -12, "#f2b632") + piece(90, 14, 1, 4, "#d9661f") +
      path("M14 151q6-62 58-76 34-10 66 8 40 20 48 68-86 8-172 0z", p.c("#63b35a")) + path("M126 78q52 14 60 73-40 5-84 5 44-30 24-78z", p.dk("#63b35a", 0.26)) +
      path("M34 112q14-22 40-29", "none", ` stroke="${p.lt("#63b35a", 0.5)}" stroke-width="5" stroke-linecap="round"`) +
      disc(96, 124, 30, p.dk("#b7a88d", 0.1)) + disc(95, 123, 27, p.c("#d8cbb0")) + disc(95, 124, 21, p.c("#1d6f86")) + path("M95 103a21 21 0 0 1 0 42z", p.dk("#1d6f86", 0.3)) + line("M95 103V145M76 124H114", p.lt("#1d6f86", 0.3), 1.6) + disc(101, 126, 2.6, "#ffd45e") +
      path("M70 145h52l6 8H64z", p.c("#c9bb9c")) + disc(48, 126, 9, p.c("#d8cbb0")) + disc(48, 126, 6.4, p.glass) + disc(146, 124, 9, p.dk("#d8cbb0", 0.15)) + disc(146, 124, 6.4, p.glass) +
      line("M48 119v14M41 126h14M146 117v14M139 124h14", p.c("#8d7a58"), 1.6) + p.bush(28, 152, 8) + p.bush(170, 152, 8)
    );
  },
  city(p) {
    return (
      p.shadow(108, 152, 94, 12) +
      p.box(26, 146, 30, 86, 14, "#4f8fb8") + p.wins(31, 66, 3, 7, 5, 6, 8, 10, [2, 7, 12]) +
      p.box(112, 146, 34, 100, 18, "#e08a3c") + p.wins(117, 52, 3, 8, 6, 6, 9, 11, [4, 9, 14, 20]) +
      p.box(66, 148, 36, 124, 18, "#2f6f9f") + p.wins(71, 32, 3, 10, 6, 7, 10, 11, [1, 8, 15, 21, 26]) + p.box(74, 16, 16, 8, 10, "#2f6f9f") + line("M84 6V-4", p.c("#d5e2ec"), 2.4) + disc(84, -5, 2.6, "#ff8a5c", ' class="wm-blink"') +
      p.box(152, 148, 26, 58, 14, "#3aa08f") + p.wins(157, 96, 2, 4, 6, 7, 10, 11, [3]) +
      p.box(38, 152, 46, 26, 12, W) + p.win(43, 136, 15, 11) + p.door(66, 152, 11, 18, "#1d4f91", false) + path("M34 126h54l3 9q-4 5-8 0-4 5-8 0-4 5-8 0-4 5-8 0-4 5-8 0-4 5-8 0-4 5-8 0z", p.c("#e0533b")) +
      p.box(100, 152, 42, 24, 12, "#f4e2bd") + p.win(105, 136, 13, 11) + p.door(125, 152, 11, 17, "#0f6b4f", false) + path("M97 128h48l3 8q-4 5-8 0-4 5-8 0-4 5-9 0-4 5-8 0-4 5-9 0-4 5-8 0-4 5-8 0z", p.c("#1fa6a2"))
    );
  },
  museum(p) {
    const s = "#f1e7d3";
    return (
      p.shadow(114, 153, 92, 13) + p.box(30, 152, 130, 6, 26, STONE) + p.box(36, 146, 118, 6, 24, STONE) + p.box(42, 140, 106, 54, 24, p.night ? "#b98a4e" : "#c9b48f") +
      p.door(86, 140, 18, 36, "#6b4423", false) + p.win(64, 106, 11, 22) + p.win(116, 106, 11, 22) +
      [42, 60, 77, 105, 122, 139].map((x) => rect(x, 88, 10, 52, p.c("#fffaf0")) + rect(x + 6, 88, 4, 52, p.dk("#fffaf0", 0.22)) + rect(x - 2, 136, 14, 4, p.c(s)) + rect(x - 2, 86, 14, 4, p.c(s))).join("") +
      p.box(36, 86, 118, 11, 24, s) +
      poly([[154, 75], [178, 64], [119, 33], [95, 42]], p.dk("#c65b3a", 0.2)) + poly([[34, 75], [95, 42], [156, 75]], p.c("#fffaf0")) + poly([[46, 72], [95, 47], [144, 72]], p.dk(s, 0.16)) +
      disc(95, 63, 8, p.c("#f2b632")) + line("M91 66l4-8 4 8M92.500 63.500h5", p.c("#6b4423"), 1.8) +
      rect(20, 122, 8, 22, p.c("#1d4f91")) + line("M18 120h12M24 120v32", p.c("#6b5a45"), 2.2) + p.bush(176, 153, 8)
    );
  },
  "art-museum"(p) {
    return (
      p.shadow(112, 153, 92, 12) + p.box(116, 150, 44, 54, 24, "#8fc5d8", "#dff3f8") + p.win(121, 102, 15, 20) + p.win(141, 102, 14, 20) + p.win(121, 127, 15, 20) + p.win(141, 127, 14, 20) +
      poly([[34, 150], [34, 66], [120, 46], [120, 150]], p.c("#fbfdff")) + poly([[120, 150], [120, 46], [140, 40], [140, 141]], p.dk("#dfe9f0", 0.24)) + poly([[34, 66], [54, 58], [140, 40], [120, 46]], p.lt("#ffffff", 0)) +
      rect(46, 74, 62, 48, p.c("#9c5f2d"), 1) + rect(50, 78, 54, 40, p.c("#f7cf6b")) + path("M50 104q12-18 24-6 14-18 30-4v24H50z", p.c("#1f9a8c")) + path("M50 112q18-10 32-2 12-8 22-2v10H50z", p.c("#17627f")) + disc(90, 88, 6.500, p.c("#e0533b")) +
      p.door(52, 150, 15, 22, "#1d4f91", false) + p.win(76, 130, 30, 14) +
      path("M8 138q0-20 20-20t20 17q0 8-8 7-7 0-5 7 1 8-8 7-19-2-19-18z", p.c("#d9a25e")) + disc(18, 133, 3.6, p.c("#e0533b")) + disc(26, 126, 3.6, p.c("#f2b632")) + disc(36, 128, 3.600, p.c("#1fa6a2")) + disc(18, 143, 3.6, p.c("#3f7fd1")) + p.bush(174, 153, 8)
    );
  },
  newsroom(p) {
    const b = "#c4573a";
    return (
      p.shadow(110, 153, 86, 12) + p.box(44, 150, 94, 76, 28, b, "#e9c9a8") +
      line("M44 92H138M44 110H138M44 128H138", p.dk(b, 0.18), 1.2) + [52, 72, 102, 122].map((x) => p.win(x, 80, 11, 15) + p.win(x, 103, 11, 15)).join("") +
      rect(40, 72, 102, 5, p.lt(b, 0.5)) + rect(48, 124, 86, 6, p.c("#1d3f66")) + p.win(50, 132, 28, 15) + p.door(84, 150, 17, 18, "#1d3f66", false) + p.win(107, 132, 26, 15) +
      line("M58 62V72M116 62V72", p.c("#4a5a6b"), 3) + rect(48, 28, 80, 35, p.dk("#26405e", 0.2), 3) + rect(45, 25, 80, 35, p.c("#ffffff"), 3) +
      `<text x="85" y="41" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="15" letter-spacing="1" fill="${p.c("#1b2c40")}">NEWS</text>` + line("M51 47h26M51 53h26", p.c("#8ea1b5"), 2.6) + rect(83, 45, 36, 11, p.c("#f2b632")) +
      line("M150 60V22M142 60l8-26 8 26M145 48h10", p.c("#5b6e82"), 2.4) + disc(150, 20, 3.4, "#ff7a4d", ' class="wm-blink"') +
      p.box(16, 152, 22, 18, 10, "#1fa6a2") + rect(19, 136, 16, 8, p.lt("#ffffff", 0)) + line("M21 139h12M21 142h8", p.c("#8ea1b5"), 1.2)
    );
  },
  // The science fair: a dome, a telescope and a rocket on its pad.
  exhibition(p) {
    const d = "#4f87b5";
    return (
      p.shadow(112, 153, 92, 12) + path("M72 150V104h88v46q-44 8-88 0z", p.c(W)) + path("M126 104h34v46q-16 3-34 4z", p.dk(W, 0.24)) + p.win(80, 116, 13, 18, 6) + p.win(134, 116, 13, 18, 6) + p.door(104, 153, 19, 32, "#1d4f91") +
      rect(67, 98, 98, 8, p.c("#f2b632"), 2) + rect(128, 98, 37, 8, p.dk("#f2b632", 0.25), 2) + path("M72 98a44 46 0 0 1 88 0z", p.c(d)) + path("M126 53a44 46 0 0 1 34 45h-34z", p.dk(d, 0.28)) + path("M80 88q6-22 24-29", "none", ` stroke="${p.lt(d, 0.5)}" stroke-width="4" stroke-linecap="round"`) +
      poly([[112, 54], [126, 54], [136, 98], [112, 98]], p.night ? "#ffe2a0" : "#17334f") + `<g transform="rotate(-38 124 76)">${rect(116, 34, 16, 46, p.c("#eef3f7"), 2)}${rect(125, 34, 7, 46, p.dk("#eef3f7", 0.28), 2)}${rect(113, 28, 22, 9, p.c("#e0533b"), 2)}</g>` +
      p.box(22, 152, 34, 6, 10, "#8b97a3") + path("M29 138l-9 10v-14l9-12zM49 138l9 10v-14l-9-12z", p.c("#e0533b")) + path("M29 140V92q1-20 10-30 9 10 10 30v48z", p.c("#ffffff")) + path("M39 62q9 10 10 30v48H39z", p.dk("#ffffff", 0.2)) + path("M31 82q2-12 8-20 6 8 8 20z", p.c("#e0533b")) + disc(39, 98, 6, p.c("#2c4a63")) + disc(39, 98, 4, p.glass) + rect(33, 140, 12, 6, p.c("#56657a"))
    );
  },
  worlds(p) {
    return (
      p.shadow(108, 153, 84, 12) + p.box(44, 152, 100, 10, 24, STONE) + p.box(56, 142, 76, 10, 20, "#1d6f86") + path("M84 132q2-14 14-20 12 6 14 20z", p.c("#c98d2e")) +
      line("M62 36A52 52 0 1 0 142 96", p.c("#c98d2e"), 6) + disc(100, 70, 44, p.c("#3aa5d8")) +
      path("M66 52q10-18 28-22 8 4 2 12-10 2-8 10 6 8-2 14-8-2-12 6-8-6-8-20zM104 60q14-12 30-6 10 8 8 24-8 14-18 22-8-4-6-16-14-6-14-24zM76 92q10-4 16 4 2 8-4 14-10-6-12-18z", p.c("#6cbf5a")) +
      path("M118 30a44 44 0 0 1-30 82 44 44 0 1 0 30-82z", p.dk("#17456e", 0.2), ' opacity=".34"') + path("M72 56q6-14 18-20", "none", ' stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity=".6"') +
      `<g class="wm-bob">${path("M22 66q20-18 60-10t96 34", "none", ` stroke="${p.night ? "#ffe2a0" : "#ffffff"}" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"`)}${path("M170 96l22-16-8 24-6-5z", p.c("#ffffff"))}${path("M178 99l14-19-8 24z", p.dk("#ffffff", 0.22))}</g>` +
      disc(64, 34, 4, p.c("#c98d2e")) + disc(141, 98, 4, p.dk("#c98d2e", 0.2))
    );
  },
  quest(p) {
    const s = "#c7ccd2";
    const tower = (x, y, w, h, cone) => {
      const notch = [0, 1, 2].map((i) => rect(x - 3 + i * ((w + 6 - 6) / 2), y - h - 11, 6, 7, p.c(s))).join("");
      return rect(x, y - h, w, h, p.c(s)) + rect(x + w * 0.58, y - h, w * 0.42, h, p.dk(s, 0.28)) + (cone ? poly([[x - 5, y - h], [x + w / 2, y - h - 34], [x + w + 5, y - h]], p.c(cone)) + poly([[x + w * 0.56, y - h], [x + w / 2, y - h - 34], [x + w + 5, y - h]], p.dk(cone, 0.3)) : rect(x - 3, y - h - 5, w + 6, 6, p.c(s)) + notch);
    };
    return (
      p.shadow(108, 153, 92, 12) + tower(74, 130, 46, 70) + p.flag(97, 50, "#f2b632", 26) + p.win(90, 72, 13, 17, 6) +
      p.box(40, 150, 112, 40, 18, s) + [42, 58, 74, 112, 128, 142].map((x) => rect(x, 103, 9, 8, p.c(s))).join("") +
      line("M48 122h14M66 132h12M124 120h12M132 134h14M50 140h10", p.dk(s, 0.22), 2) +
      tower(26, 152, 28, 70, "#1d6fa5") + tower(140, 152, 28, 70, "#1d6fa5") + p.flag(40, 49, "#e0533b", 16) + p.flag(154, 49, "#e0533b", 16) + p.win(34, 94, 9, 14, 4) + p.win(148, 94, 9, 14, 4) +
      path("M80 152V130a16 16 0 0 1 32 0v22z", p.night ? "#f0a848" : "#3b2b20") + line("M86 152V120M92 152V115M98 152V115M105 152V119M81 130h30M80 141h32", p.c("#8d6a44"), 2) + path("M78 152h36l10 12H68z", p.c("#a9774a")) + line("M76 156h40M73 160h46", p.dk("#a9774a", 0.3), 1.3)
    );
  },
  // A sailing ship at anchor.
  "adventure-worlds"(p) {
    const h = "#9a5a2c";
    return (
      oval(104, 150, 92, 12, p.night ? "#0a2340" : "#0f6f96", ' opacity=".5"') +
      `<g class="wm-bob">${line("M98 118V16M62 118V40M138 116V44", p.dk("#7a4a22", 0.1), 4.6)}${path("M100 26q34 10 30 46-14-4-32 0 8-22 2-46z", p.dk("#fffaf0", 0.16))}${path("M96 26q-26 12-34 44 18-6 36 2 6-24-2-46z", p.c("#fffaf0"))}${path("M94 78q-26-4-42 24 22-6 44 2 6-14-2-26z", p.c("#fffaf0"))}${path("M102 78q26-4 48 20-24-2-50 6 6-12 2-26z", p.dk("#fffaf0", 0.18))}${path("M140 50q18 12 20 40-12-4-20 0z", p.dk("#e0533b", 0.12))}${path("M60 46q-20 14-26 40 14-4 26 0z", p.c("#e0533b"))}${disc(82, 52, 7, p.c("#1fa6a2"))}${p.flag(98, 18, "#f2b632", 14)}
      ${path("M26 112q10 4 18 2h100q18 0 34-14-2 34-30 50H58q-26-10-32-38z", p.c(h))}${path("M110 114h34q18 0 34-14-2 34-30 50h-42z", p.dk(h, 0.28))}${line("M30 124q60 8 142-6", p.c("#f2b632"), 4)}${[58, 80, 102, 124].map((x) => disc(x, 136, 4.600, p.dk(h, 0.4)) + disc(x, 136, 3, p.glass)).join("")}${line("M26 112L8 98", p.c(h), 5)}</g>` +
      path("M6 150q10-8 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0v12H6z", p.night ? "#1c4d74" : "#39b3d4", ' class="wm-swell"') + line("M18 158q8-5 16 0M78 160q8-5 16 0M140 158q8-5 16 0", p.night ? "#6fa8c9" : "#d8f5fb", 2.4)
    );
  },
  // The start line of the Road to ACCESS.
  road(p) {
    const b = "#0f6b4f";
    const check = Array.from({ length: 10 }, (_, i) => rect(48 + i * 10.4, i % 2 ? 62 : 56, 10.4, 6, p.c("#22354a"))).join("");
    return (
      p.shadow(112, 153, 88, 12) + path("M84 70q10 12 2 26-14 18-34 56h96q-16-32-30-54-12-16-2-28z", p.c("#5c6c7e")) + path("M116 70q-10 12 2 28 14 22 30 54h-40q4-40 0-82z", p.dk("#5c6c7e", 0.2)) + line("M101 78v8M101 95v10M100 115v13M99 138v13", "#ffe08a", 4) +
      p.box(34, 152, 14, 100, 9, b) + p.box(150, 152, 14, 100, 9, b) + p.box(28, 58, 142, 24, 9, "#f2b632") + rect(46, 55, 106, 14, p.c("#ffffff")) + check +
      path("M99 26l3.600 7.400 8 1-6 5.600 1.500 8-7.100-4-7.100 4 1.500-8-6-5.600 8-1z", p.c("#ffffff")) + [44, 62, 136, 154].map((x) => disc(x, 41, 3.600, p.night ? "#fff3c4" : "#fff3c4")).join("") +
      p.flag(36, 34, "#e0533b", 24) + p.flag(160, 34, "#1d6fa5", 24) +
      line("M184 152V112", p.c("#8a6a45"), 4) + path("M172 112h20l8 6-8 6h-20z", p.c("#ffffff")) + path("M196 128h-18l-8 6 8 6h18z", p.c("#f2b632")) + p.bush(20, 153, 9)
    );
  },
  tests(p) {
    const b = "#2f6f9f";
    return (
      p.shadow(112, 153, 92, 12) + p.box(32, 150, 112, 46, 26, "#f6e7c9") + p.roof(32, 104, 112, 22, 26, b, "#f6e7c9") +
      [40, 56, 106, 122].map((x) => p.win(x, 114, 11, 22)).join("") + rect(32, 144, 112, 6, p.dk("#f6e7c9", 0.18)) +
      p.box(74, 150, 26, 78, 12, "#fff4df") + p.door(79, 150, 16, 26, "#8a3f1d") + disc(87, 98, 10, p.c("#ffffff")) + disc(87, 98, 10, "none", ` stroke="${p.c("#22405e")}" stroke-width="2.4"`) + line("M87 92v6l4 3", p.c("#22405e"), 2.2) +
      path("M80 88V76a7 7 0 0 1 14 0v12z", p.dk("#fff4df", 0.45)) + path("M83 84q0-8 4-8t4 8z", p.c("#f2b632")) + poly([[69, 73], [90, 44], [104, 73]], p.c(b)) + poly([[104, 73], [116, 67], [90, 44]], p.dk(b, 0.34)) + p.flag(90, 46, "#e0533b", 20) +
      `<g transform="rotate(5 170 128)">${rect(152, 102, 36, 48, p.c("#9c6a38"), 3)}${rect(156, 108, 28, 38, p.lt("#ffffff", 0), 1)}${rect(163, 99, 14, 7, p.c("#8b97a3"), 2)}${line("M160 117l3 3 5-6M160 130l3 3 5-6", p.c("#0f8a5f"), 2.600)}${line("M172 118h8M172 131h8", p.c("#8ea1b5"), 2.400)}</g>` + p.bush(20, 152, 9)
    );
  },
};

export const ART_IDS = Object.freeze(Object.keys(ART));
/** One place as an SVG. Decorative: the link beside it carries the name. */
export const buildingSVG = (id, night = false) =>
  `<svg class="wm-art" viewBox="0 -12 204 180" aria-hidden="true" focusable="false">${ART[id](pen(night))}</svg>`;
