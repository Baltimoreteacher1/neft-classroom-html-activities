// Future Language Lab — small picture for each mission card on the hub.
// One original, decorative SVG per scene (aria-hidden: the card's title says what it is). Drawn from simple shapes so
// 21 cards stay light. Colours come from the lab palette: navy, teal, amber, coral, warm paper. No purple.

import { html, raw } from "../util.js";

const NAVY = "#15324a";
const TEAL = "#1FA6A2";
const TEAL_D = "#0d7a74";
const AMBER = "#f0b443";
const CORAL = "#c85a38";
const PAPER = "#F7F4EC";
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
    `<rect width="320" height="160" fill="#FFF5DF"/>
     <circle cx="96" cy="90" r="30" fill="${TEAL}"/><circle cx="96" cy="78" r="15" fill="${PAPER}"/><circle cx="224" cy="90" r="30" fill="${NAVY}"/><circle cx="224" cy="78" r="15" fill="${PAPER}"/>
     <rect x="112" y="18" width="80" height="34" rx="12" fill="${WHITE}" stroke="${TEAL}" stroke-width="3"/><path d="M124 30 h56 M124 40 h36" stroke="${TEAL}" stroke-width="3"/>
     <rect x="150" y="112" width="70" height="30" rx="12" fill="${AMBER}"/><path d="M162 124 h46" stroke="${NAVY}" stroke-width="3"/>`,
  voice: () =>
    `<rect width="320" height="160" fill="#FCE9E2"/>
     <rect x="146" y="36" width="28" height="56" rx="14" fill="${CORAL}"/><path d="M132 74 a28 28 0 0 0 56 0 M160 102 v20 M144 122 h32" stroke="${NAVY}" stroke-width="4" fill="none"/>
     ${[30, 50, 70, 90, 230, 250, 270, 290].map((x, i) => {
       const h = [18, 34, 50, 26, 30, 52, 36, 20][i];
       return `<rect x="${x - 4}" y="${80 - h / 2}" width="8" height="${h}" rx="4" fill="${TEAL}"/>`;
     }).join("")}`,
  director: () =>
    `<rect width="320" height="160" fill="#E3F2EE"/>
     ${[30, 124, 218]
       .map(
         (x, i) =>
           `<rect x="${x}" y="46" width="72" height="56" rx="6" fill="${WHITE}" stroke="${NAVY}" stroke-width="3"/><circle cx="${x + 22}" cy="66" r="7" fill="${[AMBER, TEAL, CORAL][i]}"/><path d="M${x + 8} 94 l20 -16 l14 10 l14 -12 l10 18 z" fill="${[TEAL, CORAL, AMBER][i]}"/><text x="${x + 36}" y="122" font-size="14" text-anchor="middle" fill="${NAVY}" font-family="sans-serif" font-weight="700">${i + 1}</text>`,
       )
       .join("")}
     <path d="M102 74 h20 M196 74 h20" stroke="${NAVY}" stroke-width="3"/>`,
  council: () =>
    `<rect width="320" height="160" fill="#E8EEF2"/>
     <path d="M160 30 v80" stroke="${NAVY}" stroke-width="5"/><path d="M100 52 h120" stroke="${NAVY}" stroke-width="5"/>
     <path d="M100 52 l-20 36 h40 z" fill="none" stroke="${NAVY}" stroke-width="2"/><path d="M220 52 l-20 30 h40 z" fill="none" stroke="${NAVY}" stroke-width="2"/>
     <ellipse cx="100" cy="88" rx="24" ry="6" fill="${TEAL}"/><ellipse cx="220" cy="82" rx="24" ry="6" fill="${AMBER}"/>
     <rect x="126" y="110" width="68" height="30" rx="4" fill="${NAVY}"/><circle cx="160" cy="26" r="7" fill="${AMBER}"/>`,
  simulations: () => SCENES["plant-growth"](),
  worlds: () => SCENES.garden(),
};

// Far hills drawn right behind the sky of outdoor scenes, for depth.
const OUTDOOR = new Set(["garden", "plant-growth", "playground-shade", "city", "urban-energy", "ecosystem-balance", "eco-station", "transit-hub", "market", "comms-center", "green-city", "emergency-center", "worlds", "simulations"]);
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

/** The scene key a mission's card uses: its world-simulation scene, its world, its model, then its lab. */
export function cardSceneKey(mission) {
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
