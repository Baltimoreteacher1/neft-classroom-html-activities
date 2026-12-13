// Future Language Lab — small picture for each mission card on the hub.
// One original, decorative SVG per scene (aria-hidden: the card's title says what it is). Drawn from simple shapes so
// 21 cards stay light. Colours come from the lab palette: navy, teal, amber, coral, warm paper. No purple.

import { html, raw } from "../util.js";

const NAVY = "#15324a";
const TEAL = "#1FA6A2";
const TEAL_D = "#0d7a74";
const AMBER = "#f0b443";
const CORAL = "#c85a38";
const PAPER = "#f3f7fb";
const SKY = "#DCEFF0";
const GRASS = "#A8D5B5";
const WHITE = "#FFFFFF";

const sun = (x, y, r = 16) =>
  `<circle cx="${x}" cy="${y}" r="${r + 7}" fill="${AMBER}" opacity="0.3"/><circle cx="${x}" cy="${y}" r="${r}" fill="${AMBER}"/>`;
const stars = (pts) => pts.map(([x, y, r = 1.6]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${WHITE}"/>`).join("");
const ground = (color = GRASS, y = 118) => `<rect x="0" y="${y}" width="320" height="${160 - y}" fill="${color}"/>`;

const SCENES = {
  garden: () =>
    `<rect width="320" height="160" fill="${SKY}"/>${sun(262, 38)}${ground()}
     ${[70, 120, 170, 220]
       .map(
         (x) =>
           `<rect x="${x - 20}" y="112" width="40" height="18" rx="4" fill="#8a5a3c"/><path d="M${x} 112 v-16" stroke="${TEAL_D}" stroke-width="3"/><ellipse cx="${x - 7}" cy="98" rx="8" ry="4.5" fill="${TEAL}"/><ellipse cx="${x + 7}" cy="94" rx="8" ry="4.5" fill="${TEAL}"/>`,
       )
       .join("")}`,
  "plant-growth": () =>
    `<rect width="320" height="160" fill="${SKY}"/>${sun(70, 40)}${ground("#E8DCC6", 130)}
     <path d="M160 128 v-56" stroke="${TEAL_D}" stroke-width="4"/>
     <ellipse cx="144" cy="92" rx="16" ry="8" fill="${TEAL}"/><ellipse cx="178" cy="80" rx="16" ry="8" fill="${TEAL}"/><ellipse cx="148" cy="66" rx="12" ry="6" fill="${TEAL}"/>
     <path d="M136 112 h48 l-7 30 h-34 z" fill="${CORAL}"/>
     <path d="M246 54 q8 14 0 20 q-8 -6 0 -20 z" fill="#1fa6a2"/><path d="M262 76 q7 12 0 17 q-7 -5 0 -17 z" fill="#1fa6a2"/>`,
  "playground-shade": () =>
    `<rect width="320" height="160" fill="${SKY}"/>${sun(270, 36)}${ground()}
     <circle cx="88" cy="62" r="34" fill="${TEAL}"/><rect x="83" y="86" width="10" height="34" fill="#8a5a3c"/>
     <ellipse cx="100" cy="124" rx="52" ry="7" fill="#2fa36c"/>
     <path d="M190 120 v-52 h16 v52 M206 72 l52 46" stroke="${NAVY}" stroke-width="5" fill="none"/>
     <path d="M206 70 l54 48" stroke="${AMBER}" stroke-width="7"/>`,
  ocean: () =>
    `<rect width="320" height="160" fill="#0d7a74"/><rect width="320" height="38" fill="#9fd8e0"/>
     <path d="M0 38 q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="#9fd8e0"/>
     ${ground("#E8DCC6", 136)}
     <path d="M70 136 v-30 m0 12 l-12 -10 m12 4 l12 -14" stroke="${CORAL}" stroke-width="6" stroke-linecap="round" fill="none"/>
     <path d="M250 136 v-24 m0 8 l10 -12 m-10 6 l-10 -10" stroke="${AMBER}" stroke-width="6" stroke-linecap="round" fill="none"/>
     <ellipse cx="160" cy="80" rx="18" ry="9" fill="${AMBER}"/><path d="M178 80 l12 -8 v16 z" fill="${AMBER}"/><circle cx="150" cy="78" r="2" fill="${NAVY}"/>
     <rect x="198" y="58" width="22" height="34" rx="4" fill="${WHITE}"/><circle cx="209" cy="70" r="5" fill="${TEAL}"/>`,
  city: () =>
    `<rect width="320" height="160" fill="${SKY}"/>${sun(56, 36, 14)}
     ${[
       [70, 60],
       [110, 40],
       [150, 74],
       [190, 50],
       [232, 66],
     ]
       .map(
         ([x, y]) =>
           `<rect x="${x}" y="${y}" width="34" height="${130 - y}" fill="${NAVY}"/>${[0, 1, 2, 3]
             .filter((i) => y + 10 + i * 18 < 120)
             .map((i) => `<rect x="${x + 7}" y="${y + 10 + i * 18}" width="7" height="7" fill="${AMBER}"/><rect x="${x + 20}" y="${y + 10 + i * 18}" width="7" height="7" fill="${AMBER}"/>`)
             .join("")}`,
       )
       .join("")}
     <rect x="104" y="36" width="46" height="5" fill="${TEAL}"/>${ground(GRASS, 128)}
     <circle cx="40" cy="118" r="14" fill="${TEAL}"/><circle cx="286" cy="116" r="16" fill="${TEAL}"/>`,
  lunar: () =>
    `<rect width="320" height="160" fill="${NAVY}"/>${stars([
      [30, 24],
      [80, 50],
      [140, 18],
      [210, 40],
      [290, 22],
      [250, 70],
    ])}
     <circle cx="262" cy="46" r="18" fill="#1fa6a2"/><path d="M252 40 q8 -6 16 2 q-4 10 -14 6 z" fill="${GRASS}"/>
     <path d="M0 122 q80 -22 160 -6 t160 -4 v48 h-320 z" fill="#c9cfd4"/>
     <path d="M100 118 a40 30 0 0 1 80 0 z" fill="${WHITE}" stroke="${TEAL}" stroke-width="3"/>
     <rect x="186" y="104" width="30" height="12" fill="${AMBER}"/><path d="M201 104 v-10" stroke="${WHITE}" stroke-width="2"/>`,
  "space-station": () =>
    `<rect width="320" height="160" fill="${NAVY}"/>${stars([
      [20, 30],
      [60, 120],
      [110, 20],
      [200, 140],
      [260, 30],
      [300, 110],
    ])}
     <rect x="72" y="66" width="64" height="28" fill="${TEAL}"/><rect x="184" y="66" width="64" height="28" fill="${TEAL}"/>
     ${[80, 96, 112, 192, 208, 224].map((x) => `<path d="M${x} 66 v28" stroke="${NAVY}" stroke-width="2"/>`).join("")}
     <rect x="136" y="74" width="48" height="12" fill="#c9cfd4"/><circle cx="160" cy="80" r="22" fill="${WHITE}" stroke="${AMBER}" stroke-width="4"/><circle cx="160" cy="80" r="8" fill="${AMBER}"/>`,
  "urban-energy": () =>
    `<rect width="320" height="160" fill="${SKY}"/>${sun(62, 38)}${ground()}
     <path d="M80 118 l14 -30 h60 l-14 30 z" fill="${NAVY}"/><path d="M98 88 l-8 30 M118 88 l-8 30 M138 88 l-8 30 M90 103 h58" stroke="#1fa6a2" stroke-width="2"/>
     <path d="M232 120 l4 -70 l4 70 z" fill="${WHITE}" stroke="${NAVY}" stroke-width="2"/>
`,
  "ecosystem-balance": () =>
    `<rect width="320" height="160" fill="${SKY}"/>${sun(270, 34, 14)}
     <rect x="0" y="96" width="320" height="64" fill="#1fa6a2"/>
     ${[30, 54, 80, 232, 258, 286]
       .map((x, i) => `<path d="M${x} 112 q${i % 2 ? 6 : -6} -30 ${i % 2 ? 2 : -2} -52" stroke="${TEAL_D}" stroke-width="4" fill="none"/><ellipse cx="${x + (i % 2 ? 2 : -2)}" cy="58" rx="4" ry="10" fill="#8a5a3c"/>`)
       .join("")}
     <ellipse cx="160" cy="124" rx="16" ry="7" fill="${AMBER}"/><path d="M176 124 l10 -7 v14 z" fill="${AMBER}"/>
     <path d="M130 52 q10 -10 20 0 q10 -10 20 0" stroke="${NAVY}" stroke-width="3" fill="none"/>`,
  "transit-hub": () =>
    `<rect width="320" height="160" fill="${SKY}"/>${ground("#E8DCC6", 116)}
     <path d="M0 132 H320" stroke="${NAVY}" stroke-width="4"/>${[20, 60, 100, 140, 180, 220, 260, 300].map((x) => `<path d="M${x} 126 v12" stroke="${NAVY}" stroke-width="3"/>`).join("")}
     <rect x="90" y="84" width="140" height="40" rx="12" fill="${TEAL}"/><rect x="104" y="92" width="22" height="14" rx="3" fill="${WHITE}"/><rect x="134" y="92" width="22" height="14" rx="3" fill="${WHITE}"/><rect x="164" y="92" width="22" height="14" rx="3" fill="${WHITE}"/><rect x="200" y="92" width="22" height="14" rx="3" fill="${AMBER}"/>
     <circle cx="30" cy="50" r="10" fill="${CORAL}"/><circle cx="160" cy="40" r="10" fill="${AMBER}"/><circle cx="290" cy="50" r="10" fill="${NAVY}"/><path d="M40 50 Q100 30 150 40 M170 40 Q230 30 280 50" stroke="${NAVY}" stroke-width="2" stroke-dasharray="5 5" fill="none"/>`,
  "robot-lab": () =>
    `<rect width="320" height="160" fill="#E8EEF2"/>${ground("#c9d3da", 130)}
     <rect x="128" y="58" width="64" height="56" rx="10" fill="${TEAL}"/><rect x="138" y="30" width="44" height="30" rx="8" fill="${NAVY}"/>
     <circle cx="152" cy="45" r="5" fill="${AMBER}"/><circle cx="168" cy="45" r="5" fill="${AMBER}"/><path d="M160 30 v-10" stroke="${NAVY}" stroke-width="3"/><circle cx="160" cy="18" r="4" fill="${CORAL}"/>
     <rect x="110" y="66" width="18" height="8" rx="4" fill="${NAVY}"/><rect x="192" y="66" width="18" height="8" rx="4" fill="${NAVY}"/>
     <rect x="138" y="114" width="12" height="16" fill="${NAVY}"/><rect x="170" y="114" width="12" height="16" fill="${NAVY}"/>
     <circle cx="160" cy="86" r="10" fill="${WHITE}"/><path d="M155 86 l4 4 l7 -8" stroke="${TEAL_D}" stroke-width="3" fill="none"/>
     <g transform="translate(250 60)"><circle r="16" fill="none" stroke="${AMBER}" stroke-width="6" stroke-dasharray="7 5"/><circle r="6" fill="${AMBER}"/></g>`,
  "eco-station": () => SCENES["ecosystem-balance"](),
  market: () =>
    `<rect width="320" height="160" fill="${SKY}"/>${ground("#E8DCC6", 120)}
     ${[
       [40, CORAL],
       [130, TEAL],
       [220, AMBER],
     ]
       .map(
         ([x, c]) =>
           `<rect x="${x}" y="72" width="70" height="48" fill="${WHITE}" stroke="${NAVY}" stroke-width="2"/><path d="M${x - 6} 72 h82 l-8 -22 h-66 z" fill="${c}"/>${[0, 1, 2].map((i) => `<circle cx="${x + 16 + i * 19}" cy="108" r="7" fill="${[CORAL, AMBER, TEAL][i]}"/>`).join("")}`,
       )
       .join("")}`,
  "comms-center": () =>
    `<rect width="320" height="160" fill="${SKY}"/>${ground()}
     <path d="M160 118 l-22 -86 h44 z" fill="none" stroke="${NAVY}" stroke-width="4"/><path d="M146 80 h28 M142 100 h36" stroke="${NAVY}" stroke-width="3"/>
     <circle cx="160" cy="30" r="7" fill="${CORAL}"/>
     ${[22, 40, 58].map((r) => `<path d="M${160 - r} ${30 - r * 0.4} a${r} ${r} 0 0 1 ${2 * r} 0" stroke="${TEAL}" stroke-width="4" fill="none"/>`).join("")}
     <rect x="40" y="88" width="56" height="30" rx="4" fill="${WHITE}" stroke="${NAVY}" stroke-width="2"/><path d="M50 98 h36 M50 107 h24" stroke="${TEAL}" stroke-width="3"/>
     <rect x="224" y="88" width="56" height="30" rx="4" fill="${WHITE}" stroke="${NAVY}" stroke-width="2"/><path d="M234 98 h36 M234 107 h24" stroke="${AMBER}" stroke-width="3"/>`,
  "green-city": () => SCENES.city(),
  "digital-museum": () =>
    `<rect width="320" height="160" fill="${PAPER}"/><path d="M60 50 L160 18 L260 50 Z" fill="${NAVY}"/><rect x="60" y="50" width="200" height="8" fill="${NAVY}"/>
     ${[78, 118, 186, 226].map((x) => `<rect x="${x}" y="62" width="16" height="64" fill="#d9d2c3"/>`).join("")}
     <rect x="130" y="66" width="60" height="44" fill="${WHITE}" stroke="${AMBER}" stroke-width="5"/><circle cx="148" cy="82" r="6" fill="${AMBER}"/><path d="M134 106 l18 -16 l12 10 l10 -8 l12 14 z" fill="${TEAL}"/>
     <rect x="50" y="126" width="220" height="10" fill="${NAVY}"/>`,
  "emergency-center": () =>
    `<rect width="320" height="160" fill="#FDF0E2"/>${sun(70, 44, 20)}${ground("#E8DCC6", 124)}
     <rect x="200" y="30" width="18" height="78" rx="9" fill="${WHITE}" stroke="${NAVY}" stroke-width="3"/><rect x="205" y="54" width="8" height="50" rx="4" fill="${CORAL}"/><circle cx="209" cy="112" r="13" fill="${CORAL}" stroke="${NAVY}" stroke-width="3"/>
     <rect x="100" y="86" width="70" height="38" fill="${NAVY}"/><path d="M128 96 h14 M135 89 v14" stroke="${WHITE}" stroke-width="4"/>
     <path d="M246 70 q10 -16 20 0 q-10 4 -20 0 z" fill="${TEAL}"/><path d="M256 70 v50" stroke="${TEAL_D}" stroke-width="3"/>`,
  // Whole-lab fallbacks: a conversation, a voice, a storyboard, a council.
  encounters: () =>
    `<rect width="320" height="160" fill="#FFF6E2"/>
     <rect x="0" y="112" width="320" height="48" fill="#f3e3c2"/>
     <circle cx="92" cy="96" r="30" fill="${TEAL}"/><circle cx="92" cy="84" r="15" fill="${PAPER}"/>
     <path d="M78 84 q4 -4 8 0 M100 84 q4 -4 8 0" stroke="${NAVY}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
     <path d="M84 94 q8 8 16 0" stroke="${NAVY}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
     <circle cx="232" cy="96" r="30" fill="${NAVY}"/><circle cx="232" cy="84" r="15" fill="${PAPER}"/>
     <circle cx="226" cy="82" r="2.4" fill="${NAVY}"/><circle cx="238" cy="82" r="2.4" fill="${NAVY}"/>
     <path d="M228 92 q4 4 8 0" stroke="${NAVY}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
     <g class="fl-amb fl-ca-bob"><rect x="112" y="14" width="96" height="38" rx="14" fill="${WHITE}" stroke="${TEAL}" stroke-width="3"/>
       <path d="M124 30 h58 M124 40 h38" stroke="${TEAL}" stroke-width="3" stroke-linecap="round"/>
       <path d="M132 52 l-6 10 l16 -10" fill="${WHITE}" stroke="${TEAL}" stroke-width="3"/></g>
     <g class="fl-amb fl-ca-bob" style="animation-delay:-2.4s"><rect x="176" y="70" width="76" height="30" rx="12" fill="${AMBER}"/>
       <path d="M188 82 h48 M188 90 h28" stroke="${NAVY}" stroke-width="2.8" stroke-linecap="round"/>
       <path d="M240 100 l6 9 l-15 -9" fill="${AMBER}"/></g>
     <rect x="44" y="126" width="14" height="26" rx="6" fill="${NAVY}"/><rect x="268" y="126" width="14" height="26" rx="6" fill="${TEAL_D}"/>`,
  voice: () =>
    `<rect width="320" height="160" fill="#FCE9E2"/>
     <rect x="146" y="36" width="28" height="56" rx="14" fill="${CORAL}"/><path d="M132 74 a28 28 0 0 0 56 0 M160 102 v20 M144 122 h32" stroke="${NAVY}" stroke-width="4" fill="none"/>
     ${[30, 50, 70, 90, 230, 250, 270, 290].map((x, i) => {
       const h = [18, 34, 50, 26, 30, 52, 36, 20][i];
       return `<rect x="${x - 4}" y="${80 - h / 2}" width="8" height="${h}" rx="4" fill="${TEAL}"/>`;
     }).join("")}`,
  director: () =>
    `<rect width="320" height="160" fill="#e8eef2"/>
     <rect x="0" y="0" width="320" height="88" fill="#dbe7ee"/>
     ${[26, 118, 210].map((x, i) => {
       const sky = ["#0f2a3d", "#1c3f56", "#233d52"][i];
       const accent = [AMBER, CORAL, TEAL][i];
       return `<g><rect x="${x}" y="30" width="84" height="62" rx="5" fill="${sky}" stroke="${NAVY}" stroke-width="3"/>
         <circle cx="${x + 20}" cy="${30 + ((62 * (i + 1)) / 4)}" r="7" fill="${accent}"/>
         <path d="M${x + 6} 84 l20 -22 l14 12 l16 -20 l22 30 z" fill="${accent}" opacity="0.85"/>
         <rect x="${x + 4}" y="96" width="76" height="7" rx="3" fill="${[TEAL, AMBER, CORAL][i]}" opacity="0.5"/>
         <text x="${x + 42}" y="118" font-size="14" text-anchor="middle" fill="${NAVY}" font-family="sans-serif" font-weight="700">${i + 1}</text></g>`;
     }).join("")}
     <path d="M110 46 h8 M202 46 h8" stroke="${NAVY}" stroke-width="3" stroke-linecap="round"/>
     <g class="fl-amb fl-ca-bob" transform="translate(138 126)"><rect x="0" y="0" width="44" height="26" rx="4" fill="${NAVY}"/>
       <path d="M0 8 h44" stroke="${WHITE}" stroke-width="2"/><path d="M6 8 l8 -8 M20 8 l8 -8 M34 8 l8 -8" stroke="${WHITE}" stroke-width="3"/>
       <path d="M8 18 h28" stroke="${AMBER}" stroke-width="3"/></g>
     <circle cx="212" cy="102" r="9" fill="#c98a5e"/><rect x="203" y="111" width="18" height="19" rx="6" fill="${TEAL_D}"/>
     <path d="M221 112 l10 -10" stroke="${NAVY}" stroke-width="3" stroke-linecap="round"/>
     <circle cx="236" cy="98" r="4" fill="${CORAL}"/>`,
  council: () =>
    `<rect width="320" height="160" fill="#E7EEF3"/>
     <path d="M0 0 h320 v70 h-320 z" fill="#d8e5ee"/>
     <path d="M160 12 l26 14 v26 l-26 14 l-26 -14 v-26 z" fill="${AMBER}" opacity="0.2"/>
     <path d="M160 20 l20 11 v20 l-20 11 l-20 -11 v-20 z" fill="${AMBER}"/>
     <path d="M160 30 l-9 10 h8 v9 h6 v-9 h-9 z" fill="${NAVY}"/>
     <rect x="42" y="18" width="34" height="46" rx="3" fill="${TEAL}" opacity="0.75"/><rect x="48" y="26" width="22" height="4" fill="${WHITE}" opacity="0.8"/>
     <rect x="244" y="18" width="34" height="46" rx="3" fill="${CORAL}" opacity="0.75"/><rect x="250" y="26" width="22" height="4" fill="${WHITE}" opacity="0.8"/>
     <rect x="132" y="84" width="56" height="12" rx="3" fill="${NAVY}"/>
     <path d="M160 96 v16 M146 118 h28" stroke="${NAVY}" stroke-width="4" stroke-linecap="round"/>
     <circle cx="104" cy="104" r="10" fill="#9c6b46"/><rect x="94" y="114" width="20" height="18" rx="6" fill="${NAVY}"/>
     <circle cx="216" cy="104" r="10" fill="#c98a5e"/><rect x="206" y="114" width="20" height="18" rx="6" fill="${TEAL_D}"/>
     ${[62, 96, 200, 234].map((x, i) => `<circle cx="${x}" cy="132" r="9" fill="${[NAVY, "#9c6b46", "#c98a5e", NAVY][i]}"/><rect x="${x - 10}" y="141" width="20" height="15" rx="6" fill="${[TEAL_D, NAVY, NAVY, TEAL_D][i]}"/>`).join("")}
     <g class="fl-amb fl-ca-bob"><rect x="128" y="60" width="10" height="18" rx="5" fill="${TEAL}"/><path d="M124 74 a9 9 0 0 0 18 0 M133 83 v6" stroke="${NAVY}" stroke-width="2.5" fill="none"/></g>
     <rect x="0" y="150" width="320" height="10" fill="#cfdde7"/>`,
  // ---- Mission-specific art --------------------------------------------------------------------------------
  // Missions that used to share one whole-lab picture now get their own place, so a student can tell the cards
  // apart before reading a word. Same 320x160 frame, same palette, decorative only.
  "mural-night": () =>
    `<rect width="320" height="160" fill="#0f2a3d"/>${stars([[24, 26], [70, 44], [120, 20], [186, 32], [248, 16], [302, 42]])}
     <circle cx="286" cy="34" r="14" fill="#f6e8c9"/><circle cx="279" cy="30" r="12" fill="#0f2a3d"/>
     <path d="M0 118 H320 V160 H0 Z" fill="#15324a"/>
     <rect x="34" y="58" width="212" height="60" rx="3" fill="#1c3f56" stroke="#2f5b74" stroke-width="2"/>
     <circle cx="86" cy="82" r="13" fill="${AMBER}"/>
     <path d="M40 108 q26 -22 52 0 t52 0 t52 0 t52 0 v10 h-212 z" fill="${TEAL}" opacity="0.9"/>
     <path d="M60 96 l18 -16 l18 16 z" fill="${CORAL}"/><path d="M112 96 l16 -14 l16 14 z" fill="#7fb7c9"/>
     <g class="fl-amb fl-ca-bob"><rect x="150" y="70" width="10" height="10" rx="2" fill="${WHITE}" opacity="0.9"/><rect x="176" y="84" width="8" height="8" rx="2" fill="${AMBER}"/></g>
     <circle cx="252" cy="126" r="7" fill="#0b2130"/><rect x="244" y="133" width="16" height="14" rx="5" fill="#0b2130"/>
     <circle cx="196" cy="126" r="7" fill="#0b2130"/><rect x="188" y="133" width="16" height="14" rx="5" fill="#0b2130"/>
     <path d="M196 130 q10 -4 20 0" stroke="${TEAL}" stroke-width="3" fill="none" stroke-linecap="round"/>
     <g class="fl-amb fl-ca-twinkle" opacity="0.85"><circle cx="52" cy="40" r="2.4" fill="${AMBER}"/><circle cx="152" cy="50" r="2" fill="${AMBER}"/><circle cx="222" cy="38" r="2.2" fill="${AMBER}"/></g>`,
  "film-set": () =>
    `<rect width="320" height="160" fill="#20364a"/>
     <path d="M120 0 L196 0 L318 160 L196 160 Z" fill="${WHITE}" opacity="0.08"/>
     <path d="M0 132 H320 V160 H0 Z" fill="#172b3c"/>
     <g transform="translate(54 42)"><rect x="0" y="0" width="46" height="30" rx="5" fill="#2a4761" stroke="${TEAL}" stroke-width="2.5"/><rect x="44" y="8" width="12" height="14" rx="3" fill="${TEAL}"/><circle cx="20" cy="15" r="8" fill="#0f2333" stroke="${TEAL}" stroke-width="2"/><path d="M20 32 v22 M8 76 h24 M14 54 l-8 22 m22 -22 l8 22" stroke="${NAVY}" stroke-width="4" fill="none"/></g>
     <path d="M8 130 H152" stroke="#2a4761" stroke-width="4" stroke-linecap="round"/>
     <g class="fl-amb fl-ca-bob" transform="translate(178 54)"><rect width="62" height="40" rx="4" fill="#0f2333" stroke="${WHITE}" stroke-width="2"/><path d="M0 12 h62" stroke="${WHITE}" stroke-width="2"/><path d="M6 12 l10 -10 M22 12 l10 -10 M38 12 l10 -10" stroke="${WHITE}" stroke-width="3"/><path d="M10 24 h30" stroke="${AMBER}" stroke-width="3"/></g>
     <rect x="252" y="60" width="34" height="52" rx="4" fill="#c85a38"/><path d="M252 74 h34 M252 98 h34" stroke="#15324a" stroke-width="3"/>
     <circle cx="269" cy="42" r="12" fill="${AMBER}"/>`,
  "kite-wind": () =>
    `<rect width="320" height="160" fill="#DCEFF0"/>${sun(268, 32, 15)}${ground(GRASS, 122)}
     <path d="M0 122 q60 -18 120 -2 t120 -4 t80 6 v38 h-320 z" fill="#8fc9a2"/>
     <g class="fl-amb fl-ca-bob">
       <path d="M150 44 l26 22 l-26 20 l-26 -20 z" fill="${CORAL}" stroke="${NAVY}" stroke-width="2"/>
       <path d="M150 44 v42 M124 66 h52" stroke="${NAVY}" stroke-width="1.6" opacity="0.6"/>
       <path d="M124 86 q-10 12 -22 16 q6 4 4 10 M102 102 q-8 8 -18 8" stroke="${NAVY}" stroke-width="2" fill="none" stroke-linecap="round"/>
     </g>
     <path d="M40 60 q14 -8 28 0 M24 84 q14 -8 28 0" stroke="${WHITE}" stroke-width="3" fill="none" stroke-linecap="round"/>
     <circle cx="70" cy="106" r="8" fill="#c98a5e"/><rect x="63" y="113" width="14" height="16" rx="5" fill="${NAVY}"/>
     <circle cx="222" cy="110" r="7" fill="#9c6b46"/><rect x="215" y="117" width="14" height="14" rx="5" fill="${TEAL}"/>
     <path d="M222 118 l-8 -14" stroke="${NAVY}" stroke-width="2.5" stroke-linecap="round"/>`,
  "tower-build": () =>
    `<rect width="320" height="160" fill="#F4EFE4"/>
     <rect x="0" y="0" width="320" height="160" fill="none"/>
     ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M0 ${i * 24 + 8} h320" stroke="#e3d9c6" stroke-width="1"/>`).join("")}
     <rect x="0" y="136" width="320" height="24" fill="#d9cdb6"/>
     <g transform="translate(120 136)">
       <rect x="-4" y="-22" width="60" height="20" rx="2" fill="${TEAL}"/>
       <rect x="2" y="-42" width="48" height="20" rx="2" fill="${AMBER}"/>
       <rect x="8" y="-62" width="36" height="20" rx="2" fill="${CORAL}"/>
       <rect x="14" y="-80" width="24" height="18" rx="2" fill="${TEAL_D}"/>
       <g class="fl-amb fl-ca-turn" style="transform-origin:26px -80px"><path d="M26 -92 q10 6 0 12" stroke="${NAVY}" stroke-width="2" fill="none" stroke-linecap="round"/></g>
     </g>
     <rect x="238" y="26" width="10" height="110" rx="5" fill="${WHITE}" stroke="${NAVY}" stroke-width="2"/>
     ${[0, 1, 2, 3, 4].map((i) => `<rect x="${240 + i * 2}" y="${36 + i * 20}" width="6" height="2" fill="${NAVY}"/>`).join("")}
     <g class="fl-amb fl-ca-bob" opacity="0.6"><path d="M54 96 q-10 -6 0 -12 M74 76 q-10 -6 0 -12" stroke="${NAVY}" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`,
  newsroom: () =>
    `<rect width="320" height="160" fill="#EAF1F6"/>
     <rect x="0" y="0" width="320" height="112" fill="#dbe8f1"/>
     <g><rect x="26" y="22" width="132" height="82" rx="6" fill="${NAVY}"/><rect x="34" y="30" width="116" height="66" rx="3" fill="#f7fbfe"/>
       ${[[48, 26], [66, 40], [84, 18], [102, 34], [120, 22]].map(([x, h], i) => `<rect x="${x}" y="${88 - h}" width="12" height="${h}" rx="2" fill="${[TEAL, AMBER, CORAL, TEAL_D, TEAL][i]}"/>`).join("")}
       <path d="M40 92 h104" stroke="${NAVY}" stroke-width="2"/>
       <path d="M44 62 l16 -14 l14 10 l16 -16 l16 12" stroke="${CORAL}" stroke-width="2.5" fill="none"/>
     </g>
     <g class="fl-amb fl-ca-bob"><circle cx="214" cy="60" r="30" fill="${WHITE}" stroke="${TEAL}" stroke-width="6"/><circle cx="214" cy="60" r="18" fill="#e3f2ee"/><path d="M236 82 l26 26" stroke="${NAVY}" stroke-width="9" stroke-linecap="round"/></g>
     <rect x="20" y="112" width="280" height="12" rx="3" fill="#b9cbd8"/>
     <rect x="40" y="124" width="60" height="30" rx="3" fill="${WHITE}" stroke="#c3d2dd" stroke-width="2"/>
     <rect x="112" y="124" width="60" height="30" rx="3" fill="${WHITE}" stroke="#c3d2dd" stroke-width="2"/>
     <rect x="184" y="124" width="60" height="30" rx="3" fill="${WHITE}" stroke="#c3d2dd" stroke-width="2"/>
     ${[0, 1, 2].map((i) => `<path d="M${48 + i * 72} 134 h44 M${48 + i * 72} 142 h30" stroke="#9fb3c2" stroke-width="2"/>`).join("")}`,
  "butterfly-hall": () =>
    `<rect width="320" height="160" fill="#F6F1E7"/>
     <rect x="0" y="128" width="320" height="32" fill="#e2d8c6"/>
     <rect x="88" y="10" width="144" height="104" rx="5" fill="${WHITE}" stroke="${NAVY}" stroke-width="5"/>
     <rect x="98" y="20" width="124" height="84" fill="#eef7f2"/>
     <g class="fl-amb fl-ca-bob" transform="translate(160 62)">
       <path d="M-6 -24 q-34 -14 -40 10 q-2 24 30 20 q-24 6 -24 20 q2 18 34 -6 z" fill="${AMBER}" stroke="${NAVY}" stroke-width="2"/>
       <path d="M6 -24 q34 -14 40 10 q2 24 -30 20 q24 6 24 20 q-2 18 -34 -6 z" fill="${AMBER}" stroke="${NAVY}" stroke-width="2"/>
       <circle cx="-22" cy="-8" r="4.5" fill="${CORAL}"/><circle cx="22" cy="-8" r="4.5" fill="${CORAL}"/>
       <rect x="-3.5" y="-30" width="7" height="52" rx="3.5" fill="${NAVY}"/>
       <circle cx="0" cy="-32" r="6" fill="${NAVY}"/>
       <path d="M0 -38 q-12 -16 -20 -14 M0 -38 q12 -16 20 -14" stroke="${NAVY}" stroke-width="2" fill="none" stroke-linecap="round"/>
     </g>
     <rect x="118" y="106" width="84" height="12" rx="2" fill="${WHITE}" stroke="#c9bdaa" stroke-width="2"/>
     <path d="M126 112 h56" stroke="#b3a795" stroke-width="2"/>
     <path d="M40 96 q18 -22 36 0 M36 74 q-6 -12 4 -18" stroke="${TEAL_D}" stroke-width="2.5" fill="none" stroke-dasharray="5 6" stroke-linecap="round"/>
     <circle cx="60" cy="120" r="9" fill="#c98a5e"/><rect x="52" y="128" width="16" height="16" rx="6" fill="${TEAL}"/>
     <circle cx="256" cy="120" r="9" fill="#9c6b46"/><rect x="248" y="128" width="16" height="16" rx="6" fill="${CORAL}"/>`,
  "reading-nook": () =>
    `<rect width="320" height="160" fill="#EDE6D8"/>
     <rect x="18" y="14" width="84" height="70" rx="4" fill="#cfe4ef" stroke="${NAVY}" stroke-width="3"/>
     ${[[30, 26], [48, 40], [66, 30], [84, 46]].map(([x, y]) => `<path d="M${x} ${y} v14" stroke="#8fb6cc" stroke-width="2.5" stroke-linecap="round"/>`).join("")}
     <path d="M18 14 v70 h84" fill="none" stroke="${NAVY}" stroke-width="3"/>
     <rect x="118" y="20" width="180" height="10" rx="2" fill="#8a5a3c"/>
     ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<rect x="${124 + i * 19}" y="${i % 2 ? 4 : 2}" width="12" height="${i % 2 ? 16 : 18}" rx="2" fill="${[TEAL, AMBER, CORAL, TEAL_D][i % 4]}"/>`).join("")}
     <rect x="118" y="66" width="180" height="10" rx="2" fill="#8a5a3c"/>
     ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${126 + i * 21}" y="${i % 2 ? 50 : 48}" width="13" height="${i % 2 ? 16 : 18}" rx="2" fill="${[AMBER, TEAL_D, TEAL, CORAL][i % 4]}"/>`).join("")}
     <ellipse cx="150" cy="128" rx="52" ry="22" fill="${TEAL}"/>
     <ellipse cx="150" cy="118" rx="40" ry="16" fill="#2fa36c"/>
     <path d="M128 112 l22 18 l22 -18 z" fill="${WHITE}" stroke="${NAVY}" stroke-width="2"/>
     <circle cx="228" cy="112" r="9" fill="#c98a5e"/><rect x="220" y="120" width="16" height="24" rx="6" fill="${NAVY}"/>
     <g class="fl-amb fl-ca-drift">${cloud(252, 96, 0.6)}</g>`,
  "weather-desk": () =>
    `<rect width="320" height="160" fill="#E9F2F7"/>
     <rect x="18" y="16" width="164" height="104" rx="6" fill="${WHITE}" stroke="${NAVY}" stroke-width="3"/>
     <path d="M30 60 q22 -22 44 0 t44 0 t44 0" stroke="${TEAL}" stroke-width="2.5" fill="none"/>
     <path d="M30 82 q22 -22 44 0 t44 0 t44 0" stroke="${AMBER}" stroke-width="2.5" fill="none"/>
     <circle cx="58" cy="42" r="10" fill="${AMBER}"/>
     <g class="fl-amb fl-ca-drift">${cloud(126, 46, 0.75)}</g>
     ${[[36, 100], [56, 108], [76, 96], [96, 112], [116, 104]].map(([x, y]) => `<path d="M${x} ${y} v8" stroke="${TEAL_D}" stroke-width="2.5" stroke-linecap="round"/>`).join("")}
     <rect x="200" y="26" width="104" height="26" rx="4" fill="${AMBER}" opacity="0.25"/>
     <circle cx="214" cy="39" r="9" fill="${AMBER}"/><path d="M228 39 h60" stroke="${AMBER}" stroke-width="4"/>
     <rect x="200" y="60" width="104" height="26" rx="4" fill="${TEAL}" opacity="0.2"/>
     <circle cx="214" cy="73" r="9" fill="${TEAL}"/><path d="M228 73 h60" stroke="${TEAL}" stroke-width="4"/>
     <rect x="200" y="94" width="104" height="26" rx="4" fill="${CORAL}" opacity="0.2"/>
     <circle cx="214" cy="107" r="9" fill="${CORAL}"/><path d="M228 107 h60" stroke="${CORAL}" stroke-width="4"/>
     <rect x="20" y="132" width="280" height="10" rx="3" fill="#c2d5e1"/>
     <rect x="140" y="116" width="8" height="20" rx="4" fill="${NAVY}"/><circle cx="144" cy="112" r="8" fill="${NAVY}"/>`,
  "podium-mic": () =>
    `<rect width="320" height="160" fill="#E8EEF5"/>
     <path d="M0 0 h320 v72 h-320 z" fill="#d9e4ee"/>
     <rect x="214" y="18" width="86" height="48" rx="4" fill="${WHITE}" stroke="${NAVY}" stroke-width="2.5"/>
     ${[[226, 30], [244, 40], [262, 24], [282, 36]].map(([x, h], i) => `<rect x="${x}" y="${56 - h}" width="12" height="${h}" rx="2" fill="${[TEAL, AMBER, CORAL, TEAL_D][i]}"/>`).join("")}
     <path d="M222 58 h70" stroke="${NAVY}" stroke-width="2"/>
     <path d="M120 46 l26 -16 l26 16 v40 h-52 z" fill="${TEAL}"/>
     <rect x="100" y="88" width="92" height="14" rx="4" fill="${NAVY}"/>
     <path d="M146 102 v22 M118 132 h56" stroke="${NAVY}" stroke-width="6" stroke-linecap="round"/>
     <g class="fl-amb fl-ca-bob"><rect x="140" y="58" width="12" height="22" rx="6" fill="${CORAL}"/><path d="M134 76 a12 12 0 0 0 24 0" stroke="${NAVY}" stroke-width="3" fill="none"/></g>
     <circle cx="58" cy="108" r="11" fill="#9c6b46"/><rect x="46" y="120" width="24" height="26" rx="8" fill="${NAVY}"/>
     <circle cx="238" cy="112" r="11" fill="#c98a5e"/><rect x="226" y="124" width="24" height="26" rx="8" fill="${TEAL_D}"/>`,
  "diagram-mic": () =>
    `<rect width="320" height="160" fill="#EAF4F1"/>
     <rect x="18" y="18" width="164" height="112" rx="6" fill="${WHITE}" stroke="${NAVY}" stroke-width="3"/>
     <circle cx="76" cy="62" r="26" fill="#e3f2ee" stroke="${TEAL}" stroke-width="3"/>
     <circle cx="76" cy="62" r="10" fill="${TEAL}"/>
     <path d="M102 62 h44 M146 62 l-8 -6 v12 z" fill="${AMBER}" stroke="${AMBER}" stroke-width="2"/>
     <circle cx="76" cy="104" r="12" fill="${AMBER}"/><path d="M88 104 h30" stroke="${NAVY}" stroke-width="3"/>
     <path d="M126 40 v60" stroke="#cfe0dc" stroke-width="2" stroke-dasharray="4 5"/>
     <path d="M136 44 h30 M136 56 h22 M136 68 h26" stroke="${TEAL_D}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
     <g class="fl-amb fl-ca-bob"><rect x="228" y="42" width="14" height="26" rx="7" fill="${CORAL}"/><path d="M220 64 a15 15 0 0 0 30 0 M235 82 v14 M224 96 h22" stroke="${NAVY}" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>
     <circle cx="235" cy="118" r="10" fill="#c98a5e"/><rect x="224" y="129" width="22" height="18" rx="7" fill="${TEAL_D}"/>`,
  "pet-corner": () =>
    `<rect width="320" height="160" fill="#FBF2E0"/>
     <rect x="0" y="118" width="320" height="42" fill="#e8d8ba"/>
     <rect x="26" y="30" width="96" height="66" rx="6" fill="${WHITE}" stroke="${NAVY}" stroke-width="3"/>
     <rect x="36" y="40" width="76" height="46" fill="#dbeef0"/>
     <path d="M36 86 q18 -16 36 -4 t40 -6 v10 h-76 z" fill="#8fc9a2"/>
     <circle cx="70" cy="58" r="7" fill="${AMBER}"/>
     <rect x="148" y="52" width="96" height="66" rx="10" fill="${TEAL}" opacity="0.85"/>
     <ellipse cx="196" cy="104" rx="30" ry="12" fill="${TEAL_D}"/>
     <g class="fl-amb fl-ca-bob"><ellipse cx="196" cy="82" rx="24" ry="20" fill="${AMBER}"/>
       <circle cx="188" cy="76" r="3.2" fill="${NAVY}"/><circle cx="204" cy="76" r="3.2" fill="${NAVY}"/>
       <path d="M190 88 q6 6 12 0" stroke="${NAVY}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
       <path d="M174 66 l-8 -12 l12 4 z M218 66 l8 -12 l-12 4 z" fill="${AMBER}"/></g>
     <circle cx="272" cy="108" r="10" fill="#9c6b46"/><rect x="260" y="119" width="24" height="20" rx="8" fill="${NAVY}"/>
     <path d="M44 108 v14 M28 122 h32" stroke="${NAVY}" stroke-width="4" stroke-linecap="round"/>`,
  cafeteria: () =>
    `<rect width="320" height="160" fill="#F5F1E6"/>
     <path d="M0 0 h320 v96 h-320 z" fill="#e9f1f4"/>
     <rect x="26" y="16" width="120" height="40" rx="4" fill="${WHITE}" stroke="${NAVY}" stroke-width="3"/>
     <path d="M36 40 q10 -12 20 0 t20 0 t20 0 t20 0 t20 0" stroke="${TEAL}" stroke-width="2.5" fill="none"/>
     <circle cx="62" cy="28" r="6" fill="${AMBER}"/>
     <rect x="176" y="16" width="50" height="50" rx="6" fill="${CORAL}" opacity="0.85"/>
     <rect x="184" y="24" width="34" height="6" rx="3" fill="${WHITE}" opacity="0.8"/>
     <path d="M201 30 v34 M188 64 h26" stroke="${WHITE}" stroke-width="3" opacity="0.8"/>
     <rect x="240" y="22" width="52" height="44" rx="6" fill="${TEAL_D}"/>
     <path d="M252 34 h28 M252 44 h20 M252 54 h24" stroke="${WHITE}" stroke-width="3" opacity="0.75"/>
     <rect x="0" y="112" width="320" height="12" rx="3" fill="#b9c9d2"/>
     <g class="fl-amb fl-ca-bob"><ellipse cx="112" cy="104" rx="34" ry="9" fill="${WHITE}" stroke="${NAVY}" stroke-width="2"/>
       <rect x="94" y="88" width="14" height="14" rx="3" fill="${AMBER}"/><rect x="112" y="86" width="14" height="16" rx="3" fill="${CORAL}"/>
       <circle cx="132" cy="96" r="6" fill="${TEAL}"/></g>
     <circle cx="60" cy="132" r="9" fill="#c98a5e"/><rect x="50" y="141" width="20" height="16" rx="6" fill="${NAVY}"/>
     <circle cx="256" cy="132" r="9" fill="#9c6b46"/><rect x="246" y="141" width="20" height="16" rx="6" fill="${TEAL_D}"/>`,
  "heat-map": () =>
    `<rect width="320" height="160" fill="#FBEADF"/>
     ${[[34, 96], [70, 66], [106, 104], [142, 52], [178, 88], [214, 120], [250, 70], [286, 100]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${26 - (i % 3) * 4}" fill="${i % 2 ? AMBER : CORAL}" opacity="0.28"/>`).join("")}
     ${[0, 1, 2, 3, 4].map((i) => `<rect x="${28 + i * 46}" y="${124 - i * 4}" width="30" height="${30 + i * 4}" fill="${NAVY}" opacity="0.75"/>`).join("")}
     <path d="M0 154 h320" stroke="#d9b9a4" stroke-width="2"/>
     <rect x="228" y="20" width="16" height="52" rx="8" fill="${WHITE}" stroke="${NAVY}" stroke-width="3"/>
     <rect x="232" y="34" width="8" height="34" rx="4" fill="${CORAL}"/>
     <circle cx="236" cy="80" r="12" fill="${CORAL}" stroke="${NAVY}" stroke-width="3"/>
     <g class="fl-amb fl-ca-turn" style="transform-origin:236px 110px"><path d="M236 96 l16 20 h-32 z" fill="${TEAL}"/></g>
     <circle cx="90" cy="140" r="9" fill="#9c6b46"/><rect x="80" y="149" width="20" height="11" rx="5" fill="${NAVY}"/>
     <circle cx="176" cy="140" r="9" fill="#c98a5e"/><rect x="166" y="149" width="20" height="11" rx="5" fill="${TEAL_D}"/>`,
  "school-map": () =>
    `<rect width="320" height="160" fill="#EFF4EA"/>
     <rect x="20" y="18" width="280" height="124" rx="8" fill="${WHITE}" stroke="${NAVY}" stroke-width="3"/>
     <path d="M20 82 h280" stroke="#d9e2d2" stroke-width="2"/>
     <path d="M160 18 v124" stroke="#d9e2d2" stroke-width="2"/>
     <rect x="36" y="34" width="88" height="34" rx="4" fill="${TEAL}" opacity="0.75"/><rect x="46" y="44" width="60" height="5" rx="2" fill="${WHITE}" opacity="0.85"/>
     <rect x="196" y="34" width="88" height="34" rx="4" fill="${AMBER}" opacity="0.85"/><rect x="206" y="44" width="60" height="5" rx="2" fill="${WHITE}" opacity="0.85"/>
     <rect x="36" y="98" width="88" height="30" rx="4" fill="${CORAL}" opacity="0.7"/>
     <circle cx="250" cy="112" r="14" fill="${TEAL_D}"/><path d="M250 100 v-10" stroke="${NAVY}" stroke-width="3"/>
     <path d="M56 132 q52 -46 104 -22 t100 -30" stroke="${NAVY}" stroke-width="3" fill="none" stroke-dasharray="8 7" stroke-linecap="round"/>
     <g class="fl-amb fl-ca-bob"><circle cx="160" cy="86" r="9" fill="${CORAL}"/><path d="M160 95 v10" stroke="${NAVY}" stroke-width="4" stroke-linecap="round"/></g>
     <circle cx="266" cy="60" r="9" fill="#c98a5e"/><rect x="256" y="69" width="20" height="14" rx="6" fill="${NAVY}"/>`,
  "animal-habitat": () =>
    `<rect width="320" height="160" fill="#DCEFF0"/>${sun(274, 30, 14)}
     <path d="M0 104 q60 -20 120 -4 t120 -6 t80 8 v58 h-320 z" fill="#8fc9a2"/>
     <path d="M0 132 h320 v28 h-320 z" fill="#6fb98a"/>
     <circle cx="64" cy="60" r="34" fill="${TEAL_D}"/><rect x="58" y="94" width="12" height="34" fill="#8a5a3c"/>
     <g class="fl-amb fl-ca-bob">
       <ellipse cx="196" cy="100" rx="32" ry="24" fill="${AMBER}" stroke="${NAVY}" stroke-width="2.5"/>
       <circle cx="226" cy="80" r="17" fill="${AMBER}" stroke="${NAVY}" stroke-width="2.5"/>
       <path d="M241 78 l20 -9 l-6 16 z" fill="${CORAL}" stroke="${NAVY}" stroke-width="2"/>
       <circle cx="231" cy="76" r="3.6" fill="${NAVY}"/><circle cx="240" cy="76" r="3.6" fill="${NAVY}"/>
       <path d="M168 92 q-18 -6 -24 10 q14 10 26 0 z" fill="${TEAL}" stroke="${NAVY}" stroke-width="2"/>
       <path d="M186 122 v14 M206 122 v14" stroke="${CORAL}" stroke-width="5" stroke-linecap="round"/>
       <path d="M178 136 h16 M198 136 h16" stroke="${CORAL}" stroke-width="4" stroke-linecap="round"/>
     </g>
     <g class="fl-amb fl-ca-drift">${cloud(120, 34, 0.8)}</g>
     <path d="M150 60 q-8 -14 4 -22 M164 62 q-6 -16 6 -24" stroke="${TEAL_D}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
  simulations: () => SCENES["plant-growth"](),
  worlds: () => SCENES.garden(),
};

// Far hills drawn right behind the sky of outdoor scenes, for depth.
const OUTDOOR = new Set(["garden", "plant-growth", "playground-shade", "city", "urban-energy", "ecosystem-balance", "eco-station", "transit-hub", "market", "comms-center", "green-city", "emergency-center", "kite-wind", "worlds", "simulations"]);
const FAR_HILLS = `<path d="M0 104 Q50 82 110 98 T220 92 T320 100 V160 H0 Z" fill="${TEAL_D}" opacity="0.13"/>`;
const cloud = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="16" ry="8" fill="${WHITE}" opacity="0.9"/><ellipse cx="12" cy="-5" rx="11" ry="8" fill="${WHITE}" opacity="0.9"/><ellipse cx="24" cy="1" rx="12" ry="6" fill="${WHITE}" opacity="0.9"/></g>`;
const boat = (x, y) =>
  `<g class="fl-amb fl-ca-bob"><path d="M${x - 16} ${y} h32 l-6 8 h-20 z" fill="${CORAL}" stroke="${NAVY}" stroke-width="1.5"/><path d="M${x} ${y} v-18 l12 14 z" fill="${WHITE}" stroke="${NAVY}" stroke-width="1.5"/></g>`;

// Ambient layer per scene (drawn on top; each moving element carries .fl-amb).
const AMBIENT = {
  garden: () => `<g class="fl-amb fl-ca-drift">${cloud(40, 30)}${cloud(150, 22, 0.8)}</g>`,
  "playground-shade": () => `<g class="fl-amb fl-ca-drift">${cloud(150, 26)}</g>`,
  city: () => `<g class="fl-amb fl-ca-drift">${cloud(200, 24, 0.9)}</g>`,
  "green-city": () => `<g class="fl-amb fl-ca-drift">${cloud(200, 24, 0.9)}</g>`,
  "transit-hub": () => `<g class="fl-amb fl-ca-drift">${cloud(210, 70, 0.8)}</g>`,
  market: () => `<g class="fl-amb fl-ca-drift">${cloud(60, 26, 0.8)}${cloud(230, 20, 0.7)}</g>`,
  "comms-center": () => `<g class="fl-amb fl-ca-drift">${cloud(250, 30, 0.8)}</g>`,
  ocean: () => boat(250, 30),
  "ecosystem-balance": () => boat(110, 100),
  "eco-station": () => boat(110, 100),
  lunar: () => `<g class="fl-amb fl-ca-twinkle" opacity="0.6">${stars([[60, 30, 2.2], [180, 60, 2], [300, 46, 2.2]])}</g>`,
  "space-station": () => `<g class="fl-amb fl-ca-twinkle" opacity="0.6">${stars([[40, 70, 2.2], [240, 120, 2], [280, 60, 2.2]])}</g>`,
  "urban-energy": () => `<g transform="translate(236 50)"><g class="fl-amb fl-ca-turn"><path d="M0 0 l4 -34 l-8 0 z M0 0 l-30 16 l4 7 z M0 0 l26 18 l-4 7 z" fill="${TEAL}"/><circle r="5" fill="${AMBER}"/></g></g>`,
};

// Missions that used to share one whole-lab picture. A student can now tell these cards apart before reading a word.
const MISSION_SCENES = Object.freeze({
  "d68-two-perspectives": "mural-night",
  "d68-documentary-script": "film-set",
  "d35-time-capsule-story": "film-set",
  "d1-lost-kite": "kite-wind",
  "e1-build-tower": "tower-build",
  "e23-bridge-helper": "tower-build",
  "e35-science-fair-repair": "tower-build",
  "e68-journalist-factcheck": "newsroom",
  "e35-library-helper": "butterfly-hall",
  "c23-library-corner": "reading-nook",
  "v35-weather-reporter": "weather-desk",
  "v68-policy-pitch": "podium-mic",
  "v68-science-explainer": "diagram-mic",
  "v23-school-guide": "school-map",
  "v1-animal-fact": "animal-habitat",
  "ck-class-pet": "pet-corner",
  "c35-school-cafeteria": "cafeteria",
  "c68-heat-action-council": "heat-map",
});

/** The scene key a mission's card uses: its own art, its world-simulation scene, its world, its model, then its lab. */
export function cardSceneKey(mission) {
  const own = MISSION_SCENES[mission?.id];
  if (own && SCENES[own]) return own;
  const keys = [mission?.interaction?.scene, mission?.sceneId, mission?.modelId, mission?.system];
  return keys.find((k) => k && SCENES[k]) || "worlds";
}

const WORLD_STATUS = {
  new: ["Not started", "Sin empezar"],
  started: ["In progress", "En curso"],
  done: ["✓ Complete", "✓ Completo"],
};

/**
 * The card picture. `status` ("new" | "started" | "done") with `I` adds a "Your world" badge beside the art (text,
 * not part of the decorative SVG). Without them the output is the plain SVG, as before.
 */
export function cardArtSVG(mission, { status = "", I = null } = {}) {
  const key = cardSceneKey(mission);
  const base = SCENES[key]();
  const layered = OUTDOOR.has(key) ? base.replace("/>", `/>${FAR_HILLS}`) : base;
  const svg = html`<svg class="fl-card-art" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${raw(layered)}${raw(AMBIENT[key]?.() || "")}</svg>`;
  if (!status || !I || !WORLD_STATUS[status]) return svg;
  const [en, es] = WORLD_STATUS[status];
  return html`${svg}<span class="fl-world-badge is-${status}"><span class="visually-hidden">${I.S("Your world:", "Tu mundo:")} </span>${I.T(en, es)}</span>`;
}

export const CARD_SCENES = Object.freeze(Object.keys(SCENES));
