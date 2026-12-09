// Future Language Lab — Language Director Studio art kit (used by director-stage.js).
//
// A small dictionary of SVG props and setting backdrops. Props are chosen from the student's own words by plain
// keyword matching (no inference beyond the words), so the picture follows exactly what the beat says. Every prop is
// a <symbol> drawn standing on its baseline inside a 40 x 40 box; the theater places up to three per act with <use>
// so typing only patches href attributes. Pure strings: safe to import in Node.

const INK = "#15324a";
const S = `stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"`;

/** [id, keyword pattern, symbol body (viewBox -20 -40 40 40, baseline y = 0)] */
export const PROPS = [
  [
    "robot",
    /\brobots?\b/i,
    `<rect x="-11" y="-30" width="22" height="18" rx="5" fill="#e3f2ee" ${S}/><circle cx="-5" cy="-21" r="2.6" fill="#1fa6a2"/><circle cx="5" cy="-21" r="2.6" fill="#1fa6a2"/><path d="M0 -30 L0 -36" ${S}/><circle cx="0" cy="-37" r="2.4" fill="#f0b443"/><rect x="-9" y="-12" width="18" height="12" rx="3" fill="#0d7a74" ${S}/>`,
  ],
  [
    "tree",
    /\b(trees?|forest|oak|pine|trail|woods)\b/i,
    `<rect x="-3" y="-14" width="6" height="14" fill="#8a5a2b"/><circle cx="0" cy="-24" r="13" fill="#2a7f56" ${S}/>`,
  ],
  [
    "rocket",
    /\b(rockets?|space|stars?|planets?|moon)\b/i,
    `<path d="M0 -38 C8 -30 8 -14 6 -6 L-6 -6 C-8 -14 -8 -30 0 -38 Z" fill="#fffcf5" ${S}/><circle cx="0" cy="-24" r="3.4" fill="#1fa6a2" ${S}/><path d="M-6 -12 L-12 -2 L-5 -5 Z M6 -12 L12 -2 L5 -5 Z" fill="#c85a38" ${S}/><path d="M-3 -6 L0 0 L3 -6 Z" fill="#f0b443"/>`,
  ],
  [
    "boat",
    /\b(boats?|ships?|sail|sailboat|ferry)\b/i,
    `<path d="M-17 -8 L17 -8 L11 0 L-11 0 Z" fill="#c85a38" ${S}/><path d="M0 -9 L0 -36 L14 -11 Z" fill="#fffcf5" ${S}/>`,
  ],
  [
    "dog",
    /\b(dogs?|pupp(y|ies)|pets?)\b/i,
    `<ellipse cx="0" cy="-10" rx="12" ry="7" fill="#a66b45" ${S}/><circle cx="11" cy="-18" r="6" fill="#a66b45" ${S}/><path d="M-8 -4 L-8 0 M6 -4 L6 0" ${S}/><circle cx="13" cy="-19" r="1.2" fill="${INK}"/><path d="M-12 -12 L-17 -18" ${S}/>`,
  ],
  [
    "bunny",
    /\b(bunn(y|ies)|rabbits?)\b/i,
    `<ellipse cx="0" cy="-8" rx="9" ry="7" fill="#fffcf5" ${S}/><circle cx="6" cy="-17" r="5" fill="#fffcf5" ${S}/><ellipse cx="4" cy="-27" rx="2" ry="6" fill="#fffcf5" ${S}/><ellipse cx="9" cy="-27" rx="2" ry="6" fill="#fffcf5" ${S}/>`,
  ],
  [
    "house",
    /\b(houses?|home|porch|kitchen|neighbou?rhood)\b/i,
    `<rect x="-14" y="-20" width="28" height="20" fill="#fde18c" ${S}/><path d="M-17 -19 L0 -34 L17 -19 Z" fill="#c85a38" ${S}/><rect x="-4" y="-11" width="8" height="11" fill="#0d7a74"/>`,
  ],
  [
    "bridge",
    /\bbridges?\b/i,
    `<path d="M-19 -10 Q0 -30 19 -10" fill="none" ${S} stroke-width="2.4"/><rect x="-20" y="-11" width="40" height="4" fill="#8a5a2b" ${S}/><path d="M-14 -7 L-14 0 M14 -7 L14 0" ${S}/>`,
  ],
  [
    "sun",
    /\b(sun|sunny|sunshine)\b/i,
    `<circle cx="0" cy="-24" r="9" fill="#f0b443" ${S}/><path d="M0 -38 L0 -35 M0 -13 L0 -10 M-14 -24 L-11 -24 M11 -24 L14 -24 M-10 -34 L-8 -32 M8 -16 L10 -14 M10 -34 L8 -32 M-8 -16 L-10 -14" ${S}/>`,
  ],
  [
    "raincloud",
    /\b(rain|rainy|storm|stormy|wet|clouds?)\b/i,
    `<path d="M-14 -22 q2 -10 12 -8 q6 -8 14 0 q6 0 4 8 z" fill="#d5e0df" ${S}/><path d="M-8 -16 L-10 -8 M0 -16 L-2 -8 M8 -16 L6 -8" stroke="#1fa6a2" stroke-width="2" stroke-linecap="round"/>`,
  ],
  [
    "book",
    /\b(books?|library|read|reading|stor(y|ies)|script)\b/i,
    `<path d="M-14 -4 L-14 -22 Q-7 -25 0 -21 Q7 -25 14 -22 L14 -4 Q7 -7 0 -3 Q-7 -7 -14 -4 Z" fill="#fffcf5" ${S}/><path d="M0 -21 L0 -3" ${S}/>`,
  ],
  [
    "lamp",
    /\b(lamps?|lights?|lighthouse|lantern)\b/i,
    `<rect x="-2" y="-24" width="4" height="24" fill="${INK}"/><path d="M-9 -24 L9 -24 L5 -34 L-5 -34 Z" fill="#fde18c" ${S}/>`,
  ],
  [
    "people",
    /\b(friends?|class|we|they|neighbou?rs?|elders?|kids|famil(y|ies)|both|people|crew|team)\b/i,
    `<circle cx="-7" cy="-28" r="5" fill="#c98d63" ${S}/><path d="M-14 0 L-14 -12 Q-7 -22 0 -12 L0 0 Z" fill="#0d7a74" ${S}/><circle cx="8" cy="-25" r="4.6" fill="#f5d8b8" ${S}/><path d="M2 0 L2 -10 Q8 -19 14 -10 L14 0 Z" fill="#c85a38" ${S}/>`,
  ],
  [
    "kite",
    /\bkites?\b/i,
    `<path d="M4 -38 L12 -28 L4 -18 L-4 -28 Z" fill="#c85a38" ${S}/><path d="M4 -18 Q0 -10 -6 -6 Q-10 -3 -12 0" fill="none" ${S}/>`,
  ],
  [
    "basket",
    /\b(apples?|picnic|baskets?|food|strawberr(y|ies)|lunch)\b/i,
    `<path d="M-13 -12 L13 -12 L10 0 L-10 0 Z" fill="#8a5a2b" ${S}/><path d="M-9 -12 Q0 -26 9 -12" fill="none" ${S}/><circle cx="-4" cy="-14" r="4" fill="#c85a38"/><circle cx="4" cy="-14" r="4" fill="#2fa36c"/>`,
  ],
  [
    "compass",
    /\b(compass|maps?|lost|needle)\b/i,
    `<circle cx="0" cy="-16" r="13" fill="#fffcf5" ${S}/><path d="M0 -27 L4 -16 L0 -5 L-4 -16 Z" fill="#c85a38" ${S}/>`,
  ],
  [
    "box",
    /\b(box|capsule|shovel|metal|chest|treasure)\b/i,
    `<rect x="-14" y="-16" width="28" height="16" rx="2" fill="#8a5a2b" ${S}/><rect x="-15" y="-21" width="30" height="6" rx="2" fill="#a66b45" ${S}/><rect x="-3" y="-17" width="6" height="6" fill="#f0b443" ${S}/>`,
  ],
  [
    "flower",
    /\b(flowers?|gardens?|bloom|plants?)\b/i,
    `<path d="M0 0 L0 -18" stroke="#2a7f56" stroke-width="2.4"/><circle cx="0" cy="-24" r="4" fill="#f0b443"/><circle cx="-6" cy="-24" r="4" fill="#c85a38"/><circle cx="6" cy="-24" r="4" fill="#c85a38"/><circle cx="0" cy="-30" r="4" fill="#c85a38"/><circle cx="0" cy="-18" r="4" fill="#c85a38"/><circle cx="0" cy="-24" r="3" fill="#f0b443"/>`,
  ],
  [
    "paint",
    /\b(paint|painted|painting|mural|art)\b/i,
    `<rect x="-14" y="-32" width="28" height="22" fill="#fffcf5" ${S}/><path d="M-10 -14 Q-4 -28 2 -20 T12 -26" fill="none" stroke="#0d7a74" stroke-width="2.4"/><circle cx="-6" cy="-26" r="3" fill="#f0b443"/><path d="M-10 -10 L-14 0 M10 -10 L14 0" ${S}/>`,
  ],
  [
    "music",
    /\b(music|songs?|sing|singing|danc(e|ing))\b/i,
    `<path d="M-6 -6 L-6 -30 L10 -34 L10 -10" fill="none" ${S} stroke-width="2.2"/><ellipse cx="-9" cy="-6" rx="5" ry="4" fill="${INK}"/><ellipse cx="7" cy="-10" rx="5" ry="4" fill="${INK}"/>`,
  ],
  [
    "wind",
    /\b(wind|windy|blew|blows?|gust)\b/i,
    `<path d="M-18 -26 H6 q8 0 6 -6 q-2 -5 -7 -2 M-18 -18 H12 q7 0 6 6 q-2 4 -6 2 M-14 -10 H2" fill="none" stroke="#1fa6a2" stroke-width="2.4" stroke-linecap="round"/>`,
  ],
  [
    "footprints",
    /\b(footprints?|tracks?|paw)\b/i,
    `<ellipse cx="-8" cy="-4" rx="3" ry="4.4" fill="#c85a38"/><ellipse cx="0" cy="-14" rx="3" ry="4.4" fill="#c85a38"/><ellipse cx="8" cy="-24" rx="3" ry="4.4" fill="#c85a38"/>`,
  ],
  [
    "tent",
    /\btents?\b/i,
    `<path d="M-18 0 L0 -30 L18 0 Z" fill="#f0b443" ${S}/><path d="M0 -30 L-5 0 L5 0 Z" fill="#c85a38" ${S}/>`,
  ],
  [
    "train",
    /\b(trains?|rail|railway|tracks)\b/i,
    `<rect x="-18" y="-22" width="26" height="16" rx="3" fill="#0d7a74" ${S}/><rect x="8" y="-18" width="10" height="12" rx="2" fill="#c85a38" ${S}/><circle cx="-11" cy="-4" r="4" fill="${INK}"/><circle cx="3" cy="-4" r="4" fill="${INK}"/><rect x="-14" y="-19" width="7" height="6" fill="#fffcf5"/>`,
  ],
  [
    "camera",
    /\b(documentary|film|camera|record(ing)?|interview)\b/i,
    `<rect x="-14" y="-26" width="20" height="14" rx="3" fill="${INK}"/><path d="M6 -23 L14 -27 L14 -11 L6 -15 Z" fill="${INK}"/><circle cx="-4" cy="-19" r="4" fill="#1fa6a2"/><path d="M-4 -12 L-10 0 M-4 -12 L2 0" ${S}/>`,
  ],
  [
    "kid",
    /\b(he|she|mia|leo|ava|maya|elena|marcus|i|my|me)\b/i,
    `<circle cx="0" cy="-29" r="6" fill="#e8b98f" ${S}/><path d="M-8 0 L-8 -14 Q0 -26 8 -14 L8 0 Z" fill="#1fa6a2" ${S}/>`,
  ],
];

const PROP_IDS = new Set(PROPS.map(([id]) => id));

/** Up to `max` prop ids named by `text`, in the order the words first appear. */
export function propsFor(text, max = 3) {
  const t = String(text || "");
  return PROPS.map(([id, re]) => [id, t.search(re)])
    .filter(([, at]) => at >= 0)
    .sort((a, b) => a[1] - b[1])
    .slice(0, max)
    .map(([id]) => id);
}

export const isProp = (id) => PROP_IDS.has(id);

/** <defs> with every prop symbol (ids "flp-<id>"). Put it once in the theater SVG; thumbnails reuse it. */
export function propDefs() {
  return PROPS.map(
    ([id, , body]) =>
      `<symbol id="flp-${id}" viewBox="-20 -40 40 40" overflow="visible">${body}</symbol>`,
  ).join("");
}

// ── Backdrops (viewBox 0 0 320 180, ground line at y = 150) ────────────────────────────────────
const BACKDROP_RULES = [
  ["night", /\b(observatory|rooftop|space|moon|station)\b/i],
  ["shore", /\b(beach|harbou?r|lighthouse|ocean|sea|pier|overpass)\b/i],
  ["forest", /\b(forest|pine|trail|woods|misty)\b/i],
  ["garden", /\b(garden|backyard|greenhouse|fence|farm)\b/i],
  ["city", /\b(city|bridge|alley|alleyway|plaza|street|downtown|brick)\b/i],
  ["home", /\b(porch|living|kitchen|home|house|tent|room)\b/i],
  ["school", /\b(school|gym|gymnasium|auditorium|library|classroom|lab)\b/i],
  ["meadow", /\b(park|hill|meadow|field|windy)\b/i],
];

export function backdropFor(setting) {
  const s = String(setting || "");
  return BACKDROP_RULES.find(([, re]) => re.test(s))?.[0] || "stage";
}

export const BACKDROPS = {
  meadow: `<rect width="320" height="180" fill="#e3f2ee"/><path d="M0 132 Q80 104 170 126 T320 118 L320 180 L0 180 Z" fill="#2fa36c" opacity=".55"/><path d="M0 150 Q120 138 320 150 L320 180 L0 180 Z" fill="#2a7f56" opacity=".6"/>`,
  shore: `<rect width="320" height="180" fill="#e3f2ee"/><rect y="112" width="320" height="38" fill="#1fa6a2" opacity=".45"/><path class="fl-amb fl-amb--wave" d="M0 122 q20 -5 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="none" stroke="#fffcf5" stroke-width="2" opacity=".6"/><path d="M0 150 Q160 140 320 150 L320 180 L0 180 Z" fill="#fde18c"/><rect x="268" y="56" width="16" height="58" fill="#fffcf5" stroke="${INK}" stroke-width="1.6"/><rect x="268" y="72" width="16" height="9" fill="#c85a38"/><path d="M265 56 L276 44 L287 56 Z" fill="#c85a38" stroke="${INK}" stroke-width="1.6"/>`,
  forest: `<rect width="320" height="180" fill="#e3f2ee"/>${[20, 60, 250, 292].map((x, i) => `<path d="M${x} ${150 - (i % 2) * 8} L${x + 18} ${66 + (i % 2) * 10} L${x + 36} ${150 - (i % 2) * 8} Z" fill="#2a7f56" opacity="${0.55 + (i % 2) * 0.2}"/>`).join("")}<path d="M0 150 L320 150 L320 180 L0 180 Z" fill="#2a7f56" opacity=".55"/><path d="M110 180 Q150 150 210 150" fill="none" stroke="#e3d6c2" stroke-width="14"/>`,
  garden: `<rect width="320" height="180" fill="#e3f2ee"/><rect y="150" width="320" height="30" fill="#8a5a2b" opacity=".55"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${8 + i * 40}" y="108" width="8" height="42" fill="#fffcf5" stroke="${INK}" stroke-width="1"/>`).join("")}<rect y="116" width="320" height="6" fill="#fffcf5"/><rect y="136" width="320" height="6" fill="#fffcf5"/>${[30, 110, 190, 270].map((x) => `<circle cx="${x}" cy="150" r="10" fill="#2fa36c"/>`).join("")}`,
  night: `<rect width="320" height="180" fill="#15324a"/>${[
    [30, 30],
    [80, 18],
    [140, 40],
    [200, 22],
    [260, 34],
    [300, 14],
    [110, 70],
    [230, 66],
  ]
    .map(
      ([x, y]) =>
        `<circle class="fl-amb fl-amb--twinkle" cx="${x}" cy="${y}" r="1.8" fill="#fde18c"/>`,
    )
    .join(
      "",
    )}<circle cx="270" cy="58" r="14" fill="#fde18c" opacity=".9"/><rect y="150" width="320" height="30" fill="#264661"/><path d="M40 150 L40 118 Q60 98 80 118 L80 150 Z" fill="#d5e0df"/>`,
  city: `<rect width="320" height="180" fill="#e3f2ee"/>${[
    [0, 70, 52],
    [56, 92, 40],
    [100, 58, 46],
    [196, 80, 50],
    [250, 62, 70],
  ]
    .map(
      ([x, y, w]) =>
        `<rect x="${x}" y="${y}" width="${w}" height="${150 - y}" fill="${["#d5e0df", "#fde18c", "#e3d6c2"][x % 3]}" stroke="${INK}" stroke-width="1.2"/>`,
    )
    .join(
      "",
    )}<rect y="150" width="320" height="30" fill="#495c6b" opacity=".55"/><path d="M0 164 H320" stroke="#fffcf5" stroke-width="2" stroke-dasharray="14 10"/>`,
  home: `<rect width="320" height="180" fill="#faf6ee"/><rect y="138" width="320" height="42" fill="#e3d6c2"/><rect x="30" y="34" width="72" height="56" fill="#e3f2ee" stroke="${INK}" stroke-width="1.6"/><path d="M66 34 V90 M30 62 H102" stroke="${INK}" stroke-width="1.2"/><rect x="210" y="96" width="84" height="42" rx="8" fill="#0d7a74" opacity=".7"/><circle class="fl-amb fl-amb--glow" cx="170" cy="40" r="22" fill="#f0b443" opacity=".12"/>`,
  school: `<rect width="320" height="180" fill="#faf6ee"/><rect y="140" width="320" height="40" fill="#e3d6c2"/><rect x="96" y="26" width="128" height="62" rx="4" fill="#2a7f56" stroke="${INK}" stroke-width="2"/><path d="M110 50 H170 M110 66 H200" stroke="#fffcf5" stroke-width="2" opacity=".8"/><rect x="18" y="40" width="54" height="80" fill="#e3f2ee" stroke="${INK}" stroke-width="1.4"/><rect x="250" y="40" width="54" height="80" fill="#e3f2ee" stroke="${INK}" stroke-width="1.4"/>`,
  stage: `<rect width="320" height="180" fill="#faf6ee"/><path d="M0 0 H60 Q44 70 54 150 H0 Z M320 0 H260 Q276 70 266 150 H320 Z" fill="#c85a38" opacity=".8"/><rect y="150" width="320" height="30" fill="#8a5a2b" opacity=".6"/>`,
};

/** Mood lighting + ambient layer (every moving element carries fl-amb; calm mode freezes them). */
export function moodLayer(mood) {
  if (mood === "stormy")
    return `<rect width="320" height="180" fill="#15324a" opacity=".28"/><g class="fl-amb fl-amb--rain" stroke="#e3f2ee" stroke-width="1.4" opacity=".5">${Array.from({ length: 18 }, (_, i) => `<path d="M${(i * 37) % 320} ${(i * 23) % 120} l-5 14"/>`).join("")}</g><rect class="fl-amb fl-amb--flash" width="320" height="180" fill="#fffcf5" opacity="0"/>`;
  if (mood === "sunset")
    return `<rect width="320" height="180" fill="#f0b443" opacity=".18"/><rect width="320" height="70" fill="#c85a38" opacity=".08"/><g class="fl-amb fl-amb--dust" fill="#fde18c">${Array.from({ length: 10 }, (_, i) => `<circle cx="${20 + ((i * 61) % 290)}" cy="${30 + ((i * 29) % 100)}" r="${1.4 + (i % 3) * 0.6}" opacity=".7"/>`).join("")}</g>`;
  return `<g class="fl-amb fl-amb--clouds" fill="#ffffff" opacity=".85"><path d="M40 34 q8 -12 20 -5 q10 -8 18 5 z"/><path d="M200 24 q8 -12 20 -5 q10 -8 18 5 z"/></g><path class="fl-amb fl-amb--beam" d="M300 0 L230 180 L270 180 Z" fill="#fde18c" opacity=".12"/>`;
}
