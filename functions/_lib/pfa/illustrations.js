// EduWonderLab practice illustration library — one house style: flat, rounded, warm.
// Palette only: navy #17324D, teal #1FA6A2, amber #F2C15B, warm off-white #F7F4EC, plus warm skin
// and wood browns. No purple range (validate:no-purple and tools/pfa/validate-pfa.mjs gate 9).
// Original artwork drawn as code: no stock photos, no fetched images, no copied characters.
// Every exported SVG has role="img" + <title>, or aria-hidden="true" when it is decorative next to
// text that already says the same thing.

const C = {
  navy: "#17324D",
  navySoft: "#284B6E",
  teal: "#1FA6A2",
  tealDeep: "#137673",
  tealSoft: "#BFE6E4",
  amber: "#F2C15B",
  amberDeep: "#D89B2B",
  amberSoft: "#FBE7B5",
  paper: "#F7F4EC",
  cream: "#FDFBF5",
  ink: "#24323F",
  wood: "#B9824F",
  woodDark: "#8F5D33",
  sky: "#D9ECEE",
  skyWarm: "#F7E5C4",
  grass: "#7BBF96",
  grassDeep: "#4E946B",
  brick: "#C9785B",
  skins: ["#8D5524", "#C68642", "#E0AC69", "#5C3A21", "#F1C27D"],
};

const svg = (w, h, title, body, cls = "ill") =>
  `<svg class="${cls}" viewBox="0 0 ${w} ${h}" ${title ? `role="img" aria-label="${title.replace(/"/g, "&quot;")}"` : 'aria-hidden="true" focusable="false"'} xmlns="http://www.w3.org/2000/svg">${title ? `<title>${title}</title>` : ""}${body}</svg>`;

// An expressive editorial storybook person with collar, sleeves, warm cheeks, and varied hair.
function person(x, y, skin, shirt, s = 1, hair = C.navy, style = 0) {
  const hairPath =
    style === 1
      ? `<circle cx="0" cy="-16" r="16" fill="${hair}"/><circle cx="-12" cy="-10" r="6" fill="${hair}"/><circle cx="12" cy="-10" r="6" fill="${hair}"/>`
      : style === 2
        ? `<path d="M-15,-14 a15,15 0 0 1 30,0 v10 q-6,-4 -15,-4 q-9,0 -15,4 z" fill="${hair}"/><circle cx="0" cy="-28" r="6" fill="${hair}"/>`
        : `<path d="M-15,-15 a15,15 0 0 1 30,0 q-15,-9 -30,0 z" fill="${hair}"/>`;
  return `<g class="ps"><g transform="translate(${x} ${y}) scale(${s})">${hairPath}<path d="M-18,12 q0,-14 18,-14 q18,0 18,14 v30 h-36 z" fill="${shirt}"/><path d="M-7,-1 q7,6 14,0" fill="none" stroke="${C.cream}" stroke-width="2.2" stroke-linecap="round"/><rect x="-4" y="-6" width="8" height="7" rx="3" fill="${skin}"/><circle cx="0" cy="-15" r="13.5" fill="${skin}"/><path d="M-13.5,-17 a13.5,13.5 0 0 1 27,0 q-13,-8 -27,0 z" fill="${hair}"/><circle cx="-7.5" cy="-11" r="2.2" fill="${C.brick}" opacity=".35"/><circle cx="7.5" cy="-11" r="2.2" fill="${C.brick}" opacity=".35"/><circle cx="-4.8" cy="-14.5" r="1.7" fill="${C.ink}"/><circle cx="4.8" cy="-14.5" r="1.7" fill="${C.ink}"/><path d="M-4.5,-9 q4.5,4.2 9,0" stroke="${C.ink}" stroke-width="1.7" fill="none" stroke-linecap="round"/></g></g>`;
}

const SCENES = {
  kitchen: {
    en: "A family cooking together in a kitchen",
    es: "Una familia cocinando junta en la cocina",
    body: () =>
      `<rect width="320" height="160" fill="${C.cream}"/><rect width="320" height="106" fill="${C.paper}"/><path d="M0 36h320M0 70h320" stroke="${C.amberSoft}" stroke-width="1.2"/><rect x="18" y="16" width="76" height="58" rx="8" fill="${C.sky}" stroke="${C.wood}" stroke-width="3"/><path d="M56 16v58M18 45h76" stroke="${C.cream}" stroke-width="2.5"/><circle cx="74" cy="30" r="8" fill="${C.amber}" opacity=".9"/><rect x="196" y="64" width="102" height="42" rx="8" fill="${C.teal}"/><rect x="206" y="74" width="82" height="22" rx="4" fill="${C.tealDeep}" opacity=".35"/><circle cx="226" cy="64" r="11" fill="${C.navy}"/><circle cx="268" cy="64" r="11" fill="${C.navy}"/><rect x="256" y="42" width="24" height="22" rx="4" fill="${C.amber}"/><path d="M262 36q3-5 0-9M272 36q3-5 0-9" stroke="${C.tealSoft}" stroke-width="2" fill="none" stroke-linecap="round"/>${person(118, 66, C.skins[0], C.navy, 0.96, C.ink, 2)}${person(172, 74, C.skins[2], C.teal, 0.78, C.navy, 1)}<rect y="106" width="320" height="10" fill="${C.woodDark}"/><rect y="116" width="320" height="44" fill="${C.wood}"/><rect x="122" y="88" width="52" height="18" rx="6" fill="${C.amber}" stroke="${C.navy}" stroke-width="1.6"/><path d="M132 97h32" stroke="${C.cream}" stroke-width="2" stroke-linecap="round"/>`,
  },
  store: {
    en: "A corner store counter with prices",
    es: "El mostrador de una tienda de la esquina con precios",
    body: () =>
      `<rect width="320" height="160" fill="${C.cream}"/><rect width="320" height="24" fill="${C.tealDeep}"/><path d="M0 24h320l-8 14H8z" fill="${C.amber}"/><g opacity=".28">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${12 + i * 44}" y="24" width="22" height="14" fill="${C.brick}"/>`).join("")}</g><rect x="20" y="48" width="128" height="72" rx="8" fill="${C.tealSoft}" stroke="${C.tealDeep}" stroke-width="1.5"/>${[0, 1, 2].map((i) => `<rect x="${30 + i * 38}" y="58" width="28" height="24" rx="5" fill="${[C.amber, C.brick, C.navy][i]}"/><rect x="${30 + i * 38}" y="88" width="28" height="24" rx="5" fill="${[C.navy, C.amber, C.teal][i]}"/>`).join("")}${person(202, 68, C.skins[3], C.amber, 0.94, C.ink, 1)}<rect x="164" y="102" width="156" height="10" fill="${C.woodDark}"/><rect x="164" y="112" width="156" height="48" fill="${C.wood}"/><rect x="234" y="72" width="52" height="30" rx="6" fill="${C.navy}"/><rect x="242" y="78" width="36" height="13" rx="3" fill="${C.tealSoft}"/><text x="260" y="88" fill="${C.navy}" font-size="9" font-weight="700" font-family="sans-serif" text-anchor="middle">$4.50</text>`,
  },
  bus: {
    en: "A city bus at a stop",
    es: "Un autobús de la ciudad en una parada",
    body: () =>
      `<rect width="320" height="160" fill="${C.sky}"/><circle cx="52" cy="30" r="14" fill="${C.amberSoft}"/><rect x="18" y="44" width="44" height="80" rx="4" fill="${C.tealSoft}"/><rect x="74" y="34" width="56" height="90" rx="4" fill="${C.paper}"/><rect x="210" y="40" width="52" height="84" rx="4" fill="${C.tealSoft}"/><rect y="124" width="320" height="36" fill="#8C99A3"/><path d="M16 142h38M86 142h38M156 142h38M226 142h38" stroke="${C.amber}" stroke-width="3" stroke-linecap="round"/><rect x="36" y="54" width="214" height="70" rx="14" fill="${C.teal}" stroke="${C.navy}" stroke-width="2"/><rect x="36" y="98" width="214" height="11" fill="${C.amber}"/>${[0, 1, 2, 3].map((i) => `<rect x="${52 + i * 47}" y="64" width="38" height="27" rx="5" fill="${C.cream}"/>`).join("")}<circle cx="80" cy="126" r="14" fill="${C.navy}"/><circle cx="80" cy="126" r="6" fill="${C.paper}"/><circle cx="212" cy="126" r="14" fill="${C.navy}"/><circle cx="212" cy="126" r="6" fill="${C.paper}"/><rect x="276" y="40" width="6" height="84" fill="${C.navy}"/><rect x="262" y="34" width="34" height="22" rx="5" fill="${C.amber}" stroke="${C.navy}" stroke-width="1.5"/>${person(296, 86, C.skins[1], C.navy, 0.78, C.ink, 0)}`,
  },
  ballfield: {
    en: "A baseball field with a scoreboard",
    es: "Un campo de béisbol con un marcador",
    body: () =>
      `<rect width="320" height="160" fill="${C.sky}"/><circle cx="62" cy="34" r="16" fill="${C.amberSoft}"/><path d="M0 160L160 66L320 160z" fill="${C.grass}"/><path d="M0 160L160 88L320 160z" fill="${C.grassDeep}" opacity=".22"/><path d="M108 160L160 114L212 160z" fill="${C.wood}"/><path d="M120 160L160 124L200 160" fill="none" stroke="${C.cream}" stroke-width="2.2"/><rect x="196" y="14" width="108" height="54" rx="8" fill="${C.navy}" stroke="${C.amber}" stroke-width="2"/><text x="250" y="31" fill="${C.tealSoft}" font-size="8.5" font-weight="700" font-family="sans-serif" text-anchor="middle">HOME · GUEST</text><text x="250" y="54" fill="${C.amber}" font-size="22" font-weight="700" font-family="sans-serif" text-anchor="middle">7 – 4</text>${person(74, 112, C.skins[4], C.teal, 0.8, C.navy, 0)}<circle cx="160" cy="116" r="5" fill="${C.cream}" stroke="${C.brick}" stroke-width="1.2"/>`,
  },
  park: {
    en: "A city park with trees and a path",
    es: "Un parque de la ciudad con árboles y un camino",
    body: () =>
      `<rect width="320" height="160" fill="${C.sky}"/><circle cx="176" cy="36" r="20" fill="${C.amber}" opacity=".85"/><path d="M0 112q80-18 160-6t160-4v58H0z" fill="${C.grass}"/><path d="M114 160q44-40 154-50" stroke="${C.amberSoft}" stroke-width="20" fill="none" stroke-linecap="round"/>${[42, 232, 288].map((x, idx) => `<rect x="${x - 4}" y="78" width="8" height="36" rx="2" fill="${C.woodDark}"/><circle cx="${x}" cy="68" r="${idx === 1 ? 26 : 22}" fill="${idx === 1 ? C.teal : C.grassDeep}"/><circle cx="${x - 8}" cy="62" r="10" fill="${C.tealSoft}" opacity=".28"/>`).join("")}${person(110, 100, C.skins[0], C.amber, 0.82, C.ink, 2)}${person(152, 104, C.skins[2], C.navy, 0.66, C.ink, 1)}`,
  },
  harbor: {
    en: "A harbor with a water taxi",
    es: "Un puerto con un taxi acuático",
    body: () =>
      `<rect width="320" height="160" fill="${C.skyWarm}"/><rect width="320" height="100" fill="${C.sky}" opacity=".78"/><rect x="0" y="40" width="44" height="60" fill="${C.brick}"/><rect x="44" y="54" width="32" height="46" fill="${C.amber}"/><rect x="246" y="28" width="54" height="72" fill="${C.navy}"/><rect x="256" y="40" width="10" height="12" rx="2" fill="${C.amberSoft}"/><rect x="274" y="40" width="10" height="12" rx="2" fill="${C.amberSoft}"/><rect y="100" width="320" height="60" fill="${C.tealDeep}"/><rect y="100" width="320" height="18" fill="${C.teal}"/>${[0, 1, 2].map((i) => `<path d="M${i * 120} 124q30-7 60 0t60 0M${i * 120 + 20} 142q30-6 60 0t60 0" stroke="${C.tealSoft}" stroke-width="3" fill="none" opacity=".65"/>`).join("")}<path d="M88 96h128l-16 22H104z" fill="${C.cream}" stroke="${C.navy}" stroke-width="1.8"/><rect x="116" y="76" width="68" height="20" rx="5" fill="${C.navy}"/><rect x="124" y="81" width="18" height="10" rx="2" fill="${C.amber}"/><rect x="150" y="81" width="24" height="10" rx="2" fill="${C.tealSoft}"/>`,
  },
  classroom: {
    en: "A classroom table with notebooks",
    es: "Una mesa del salón con cuadernos",
    body: () =>
      `<rect width="320" height="160" fill="${C.paper}"/><rect x="24" y="14" width="172" height="76" rx="8" fill="${C.navy}" stroke="${C.wood}" stroke-width="4"/><text x="110" y="48" fill="${C.amber}" font-size="13" font-weight="700" font-family="sans-serif" text-anchor="middle">Grade 6 Math</text><text x="110" y="72" fill="${C.cream}" font-size="22" font-weight="700" font-family="sans-serif" text-anchor="middle">3x + 2x = 5x</text>${person(236, 72, C.skins[3], C.teal, 0.84, C.ink, 1)}<rect y="114" width="320" height="10" fill="${C.woodDark}"/><rect y="124" width="320" height="36" fill="${C.wood}"/><rect x="194" y="98" width="56" height="16" rx="3" fill="${C.tealDeep}"/><rect x="200" y="102" width="44" height="8" rx="2" fill="${C.cream}"/><rect x="256" y="102" width="46" height="12" rx="3" fill="${C.amber}"/>`,
  },
  home: {
    en: "A family at a kitchen table doing homework together",
    es: "Una familia en la mesa haciendo la tarea junta",
    body: () =>
      `<rect width="320" height="160" fill="${C.amberSoft}"/><rect width="320" height="114" fill="${C.skyWarm}"/><path d="M160 0l74 114H86z" fill="${C.cream}" opacity=".32"/><rect x="22" y="16" width="58" height="54" rx="7" fill="${C.paper}" stroke="${C.wood}" stroke-width="2.5"/><rect x="30" y="26" width="12" height="32" rx="2" fill="${C.teal}"/><rect x="44" y="30" width="10" height="28" rx="2" fill="${C.brick}"/><rect x="56" y="24" width="12" height="34" rx="2" fill="${C.navy}"/><rect x="224" y="16" width="76" height="58" rx="8" fill="${C.sky}" stroke="${C.wood}" stroke-width="3"/><path d="M262 16v58M224 45h76" stroke="${C.cream}" stroke-width="2.5"/><circle cx="280" cy="30" r="8" fill="${C.amber}"/><path d="M160 0v14" stroke="${C.navy}" stroke-width="2.5"/><path d="M138 28h44l-8-14h-28z" fill="${C.tealDeep}"/><ellipse cx="160" cy="29" rx="16" ry="3.5" fill="${C.amber}"/>${person(92, 74, C.skins[1], C.navy, 0.96, C.ink, 2)}${person(160, 82, C.skins[0], C.teal, 0.78, C.ink, 1)}${person(230, 76, C.skins[2], C.brick, 0.9, "#5C3A21", 0)}<rect y="114" width="320" height="10" fill="${C.woodDark}"/><rect y="124" width="320" height="36" fill="${C.wood}"/><rect x="116" y="100" width="88" height="14" rx="4" fill="${C.cream}" stroke="${C.navy}" stroke-width="1.6"/><path d="M160 100v14M126 107h24M170 107h24" stroke="${C.tealDeep}" stroke-width="1.8" stroke-linecap="round"/><rect x="52" y="96" width="18" height="18" rx="4" fill="${C.amber}" stroke="${C.navy}" stroke-width="1.5"/><path d="M70 101q6 0 6 5t-6 5" fill="none" stroke="${C.navy}" stroke-width="1.6"/>`,
  },
};

export function scene(name, lang = null) {
  const s = SCENES[name] || SCENES.home;
  const title = lang ? s[lang] : null;
  return svg(320, 160, title, s.body(), "ill ill-scene");
}
export const SCENE_NAMES = Object.keys(SCENES);

// Pick a scene from the words in a problem (context art, never decoration on its own).
export function sceneFor(text) {
  const t = String(text || "").toLowerCase();
  if (/recipe|cup|rice|cook|kitchen|pizza|snack|trail mix|lemonade|bake|flour/.test(t))
    return "kitchen";
  if (/store|price|cost|\$|sale|discount|buy|ticket|market|bottle/.test(t)) return "store";
  if (/bus|train|light rail|taxi|car|mile|travel|transit/.test(t))
    return /taxi|harbor|boat/.test(t) ? "harbor" : "bus";
  if (/game|score|team|points|basketball|baseball|soccer|field|player|fans|camden/.test(t))
    return "ballfield";
  if (/park|garden|tree|run|walk|trail|path|plant/.test(t)) return "park";
  if (/harbor|water|boat|crab/.test(t)) return "harbor";
  if (/class|student|school|notebook|book|library/.test(t)) return "classroom";
  return null;
}

// Unit header art: a scene plus the unit's own motif.
const UNIT_MOTIF = {
  1: (x) =>
    `<circle cx="${x}" cy="40" r="22" fill="${C.amber}"/><path d="M${x - 10},40 l7,8 l14,-16" stroke="${C.navy}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  2: (x) =>
    [0, 1, 2, 3]
      .map(
        (i) =>
          `<rect x="${x - 30 + i * 16}" y="${60 - [20, 36, 28, 44][i]}" width="12" height="${[20, 36, 28, 44][i]}" rx="2" fill="${i % 2 ? C.teal : C.amber}"/>`,
      )
      .join(""),
  3: (x) =>
    `<circle cx="${x - 14}" cy="40" r="14" fill="${C.teal}"/><circle cx="${x + 18}" cy="40" r="14" fill="${C.teal}"/><circle cx="${x + 18}" cy="40" r="7" fill="${C.amber}"/>`,
  4: (x) =>
    `<circle cx="${x}" cy="40" r="22" fill="${C.tealSoft}"/><path d="M${x},40 L${x},18 A22,22 0 0 1 ${x + 22},40 Z" fill="${C.amber}"/><text x="${x}" y="48" font-size="16" fill="${C.navy}" font-family="sans-serif" text-anchor="middle">%</text>`,
  5: (x) =>
    `<path d="M${x - 24},58 h48 l-12,-36 h-24z" fill="${C.amber}"/><path d="M${x - 12},22 l12,-10 l12,10z" fill="${C.teal}"/>`,
  6: (x) =>
    `<text x="${x}" y="50" font-size="28" fill="${C.navy}" font-family="sans-serif" text-anchor="middle">x²</text>`,
  7: (x) =>
    `<line x1="${x - 30}" y1="40" x2="${x + 30}" y2="40" stroke="${C.navy}" stroke-width="3"/><line x1="${x}" y1="12" x2="${x}" y2="68" stroke="${C.navy}" stroke-width="3"/><circle cx="${x + 16}" cy="26" r="6" fill="${C.amber}"/>`,
  8: (x) =>
    `<path d="M${x - 30},44 h60" stroke="${C.navy}" stroke-width="4"/><path d="M${x},44 v18" stroke="${C.navy}" stroke-width="4"/><rect x="${x - 34}" y="28" width="20" height="14" rx="3" fill="${C.teal}"/><rect x="${x + 14}" y="28" width="20" height="14" rx="3" fill="${C.amber}"/>`,
  9: (x) =>
    `<path d="M${x - 28},62 L${x + 28},18" stroke="${C.teal}" stroke-width="5" stroke-linecap="round"/><circle cx="${x - 10}" cy="48" r="5" fill="${C.amber}"/><circle cx="${x + 10}" cy="32" r="5" fill="${C.amber}"/>`,
  10: (x) =>
    `<path d="M${x},14 l7,16 l17,2 l-13,11 l4,17 l-15,-9 l-15,9 l4,-17 l-13,-11 l17,-2z" fill="${C.amber}"/>`,
};
const UNIT_SCENE = {
  1: "classroom",
  2: "ballfield",
  3: "kitchen",
  4: "store",
  5: "park",
  6: "classroom",
  7: "harbor",
  8: "store",
  9: "bus",
  10: "home",
};
export function unitArt(n, title = null) {
  const sc = SCENES[UNIT_SCENE[n] || "home"];
  return svg(
    320,
    160,
    title,
    `${sc.body()}<g transform="translate(0 0)"><rect x="234" y="8" width="78" height="74" rx="18" fill="${C.cream}" stroke="${C.navy}" stroke-width="2" opacity=".96"/><g class="motif">${(UNIT_MOTIF[n] || UNIT_MOTIF[10])(273)}</g></g>`,
    "ill ill-unit",
  );
}

// The guide: "Tally", an original round teal character with an amber scarf and a pencil.
export function guide(mood = "happy", title = null) {
  const mouth =
    mood === "think"
      ? `<path d="M-7,10 h14" stroke="${C.ink}" stroke-width="2.4" stroke-linecap="round"/>`
      : `<path d="M-9,8 q9,9 18,0" stroke="${C.ink}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  const arm =
    mood === "cheer"
      ? `<path class="g-arm" d="M22,6 q16,-16 20,-34" stroke="${C.teal}" stroke-width="8" fill="none" stroke-linecap="round"/>`
      : `<path class="g-arm" d="M22,10 q14,6 18,20" stroke="${C.teal}" stroke-width="8" fill="none" stroke-linecap="round"/><rect x="34" y="22" width="6" height="22" rx="2" fill="${C.amber}" transform="rotate(-20 37 33)"/>`;
  return svg(
    100,
    110,
    title,
    `<g transform="translate(46 58)" class="g-body"><ellipse cx="0" cy="44" rx="26" ry="5" fill="${C.navy}" opacity=".15"/><path d="M-28,-6 a28,32 0 0 1 56,0 v18 a28,26 0 0 1 -56,0z" fill="${C.teal}"/><path d="M-14,-36 l-6,-12 l14,6z M14,-36 l6,-12 l-14,6z" fill="${C.teal}"/><ellipse cx="0" cy="2" rx="20" ry="16" fill="${C.paper}"/><circle cx="-8" cy="-2" r="3.2" fill="${C.ink}"/><circle cx="8" cy="-2" r="3.2" fill="${C.ink}"/><circle cx="-7" cy="-3" r="1" fill="#fff"/><circle cx="9" cy="-3" r="1" fill="#fff"/>${mouth}<path d="M-24,20 q24,12 48,0 v8 q-24,12 -48,0z" fill="${C.amber}"/>${arm}<path d="M-22,10 q-12,6 -14,18" stroke="${C.teal}" stroke-width="8" fill="none" stroke-linecap="round"/></g>`,
    `ill ill-guide guide-${mood}`,
  );
}

// Icons: 24x24, stroke style, currentColor so they follow text color and forced-colors mode.
const ICON = {
  home: "M4 11l8-7 8 7v9h-5v-6h-6v6H4z",
  back: "M15 5l-7 7 7 7",
  print: "M7 9V4h10v5M6 18H4v-7h16v7h-2M7 14h10v6H7z",
  audio: "M4 10h4l5-4v12l-5-4H4zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11",
  lang: "M4 5h9M8.5 5v2c0 4-2 7-5 8M6 9c1 3 3 5 6 6M14 20l4-10 4 10M15.5 16.5h5",
  motion: "M5 12h3l2-5 4 10 2-5h3",
  text: "M4 19l5-14 5 14M6 14h6M15 19l3-8 3 8M16 16.5h4",
  copy: "M8 8h11v11H8zM5 16V5h11",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2",
  check: "M5 12l5 5 9-10",
  hint: "M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0012 3z",
  retry: "M4 12a8 8 0 0114-5l2 2M20 4v5h-5M20 12a8 8 0 01-14 5l-2-2M4 20v-5h5",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
  play: "M8 5l11 7-11 7z",
  pause: "M8 5v14M16 5v14",
  next: "M9 5l7 7-7 7",
  prev: "M15 5l-7 7 7 7",
  replay: "M4 12a8 8 0 108-8H8M8 1L5 4l3 3",
  family:
    "M7 9a3 3 0 100-6 3 3 0 000 6zM17 9a3 3 0 100-6 3 3 0 000 6zM2 21v-4a5 5 0 0110 0v4M12 21v-4a5 5 0 0110 0v4",
  book: "M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19V5",
  key: "M14 10a4 4 0 11-4-4M10 10l9 9M16 16l2-2M18 18l2-2",
  pencil: "M4 20l4-1 11-11-3-3L5 16zM14 6l3 3",
  link: "M10 14a4 4 0 006 0l3-3a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-3 3a4 4 0 006 6l1-1",
  // item types
  mc: "M5 6h2M5 12h2M5 18h2M10 6h9M10 12h9M10 18h9",
  numeric: "M7 4L5 20M15 4l-2 16M4 9h16M3 15h16",
  select: "M4 5h6v6H4zM14 7h6M4 15h6v6H4zM14 17h6M5 18l2 2 3-4",
  match: "M5 6h4M5 18h4M15 6h4M15 18h4M9 6l6 12M9 18l6-12",
  table: "M4 5h16v14H4zM4 10h16M4 15h16M11 5v14",
  error: "M12 4l9 16H3zM12 10v4M12 17v.5",
  explain: "M4 5h16v11H9l-5 4z M8 9h8M8 12h5",
  visual: "M4 18h16M6 18V12M10 18V8M14 18v-5M18 18V6",
  // tiers
  warm: "M12 20a6 6 0 01-6-6c0-4 6-10 6-10s6 6 6 10a6 6 0 01-6 6z",
  build: "M4 20h16M6 20v-6h4v6M10 20V9h4v11M14 20v-8h4v8",
  stretch: "M4 18l6-8 4 4 6-10M14 4h6v6",
  cards:
    "M4 7a2 2 0 012-2h9a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2zM17 9h1a2 2 0 012 2v8a2 2 0 01-2 2h-8a2 2 0 01-2-2v-1",
  compass: "M12 21a9 9 0 100-18 9 9 0 000 18zM16 8l-2 6-6 2 2-6z",
};
export function icon(name, cls = "") {
  const d = ICON[name] || ICON.star;
  return `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
export const ICON_NAMES = Object.keys(ICON);
export const PALETTE = C;
