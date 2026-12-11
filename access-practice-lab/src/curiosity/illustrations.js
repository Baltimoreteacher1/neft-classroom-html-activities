// Curiosity Practice Loop — cohesive inline-SVG illustration system for K–8 scenes and investigation diagrams.
// Strict Language Page palette: navy, teal, warm paper, amber, coral, sage/leaf, sky, earth, ink. ZERO purple/violet/indigo.
// Every SVG is deterministic, lightweight, valid HTML5, and comprehensible without color (distinct shapes, patterns, labels).
import { esc, raw } from "../util.js";

export const PALETTE = Object.freeze({
  navy: "#17324D",
  navyLight: "#264B6E",
  teal: "#1FA6A2",
  tealDark: "#147572",
  tealSoft: "#DDF3F2",
  paper: "#f3f7fb",
  paperWarm: "#EFE9DA",
  white: "#FFFFFF",
  amber: "#F2C15B",
  amberDark: "#B87E14",
  amberSoft: "#FDF2D6",
  coral: "#F2765A",
  coralDark: "#BF4A30",
  coralSoft: "#FCE4DD",
  sage: "#2E7D5B",
  sageDark: "#1E5940",
  sageSoft: "#DCEEE4",
  sky: "#4A8DB7",
  skySoft: "#DCECF6",
  skyPale: "#EDF6FB",
  earth: "#8C6239",
  earthDark: "#5E4124",
  earthSoft: "#E8D8BE",
  ink: "#24323F",
  inkMuted: "#526474",
  line: "#CBD5DF",
});

const C = PALETTE;

export const SCENE_ART_IDS = Object.freeze([
  // Kindergarten / Primary scenes
  "classroom",
  "colors",
  "animal-homes",
  "weather",
  "playground",
  "clothes",
  "food",
  "garden",
  "spatial",
  "story",
  "rainy-day",
  "neighborhood",
  "bridge",
  "picnic",
  "senses",
  "habitat",
  "map",
  "market",
  "water",
  "recycling",
  "lunchbox",
  // Grades 3–8 investigation diagrams
  "pollinator",
  "ecosystem",
  "artifact",
  "weather-data",
  "energy",
  "space",
  "forces",
  "newsroom",
  "math-model",
  "council",
  "river-garden",
  "headline",
]);

// Reusable small SVG primitives
const labelPill = (x, y, text, w = 112, fill = C.white, stroke = C.navy, fg = C.navy) =>
  `<g>
    <rect x="${x}" y="${y}" width="${w}" height="24" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
    <text x="${x + w / 2}" y="${y + 16}" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="700" fill="${fg}">${esc(text)}</text>
  </g>`;

const sun = (cx, cy, r = 24) => {
  const rays = [0, 45, 90, 135, 180, 225, 270, 315]
    .map((deg) => {
      const rad = (deg * Math.PI) / 180;
      const x1 = (cx + Math.cos(rad) * (r + 5)).toFixed(1);
      const y1 = (cy + Math.sin(rad) * (r + 5)).toFixed(1);
      const x2 = (cx + Math.cos(rad) * (r + 13)).toFixed(1);
      const y2 = (cy + Math.sin(rad) * (r + 13)).toFixed(1);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.amberDark}" stroke-width="2.5" stroke-linecap="round"/>`;
    })
    .join("");
  return `<g>${rays}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.amber}" stroke="${C.amberDark}" stroke-width="2"/></g>`;
};

const cloud = (x, y, s = 1, fill = C.white) =>
  `<g transform="translate(${x},${y}) scale(${s})">
    <path d="M14 34 H76 A14 14 0 0 0 74 6 A20 20 0 0 0 36 4 A16 16 0 0 0 14 34 Z" fill="${fill}" stroke="${C.navy}" stroke-width="1.8" stroke-linejoin="round"/>
  </g>`;

const tree = (x, y, s = 1) =>
  `<g transform="translate(${x},${y}) scale(${s})">
    <rect x="-8" y="20" width="16" height="44" rx="4" fill="${C.earth}" stroke="${C.earthDark}" stroke-width="2"/>
    <circle cx="0" cy="4" r="28" fill="${C.sage}" stroke="${C.sageDark}" stroke-width="2"/>
    <circle cx="-18" cy="14" r="18" fill="${C.sage}" stroke="${C.sageDark}" stroke-width="2"/>
    <circle cx="18" cy="14" r="18" fill="${C.sage}" stroke="${C.sageDark}" stroke-width="2"/>
  </g>`;

const arrowHeadDef = (id = "curArrow", color = C.navy) =>
  `<defs><marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9 Z" fill="${color}"/></marker></defs>`;

const SCENES = {
  // ── 1. Classroom ───────────────────────────────────────────────────────────
  classroom: {
    alt: "Classroom scene with a chalkboard, window, bookshelf, reading rug, and student desk",
    body: () => `
      <rect width="640" height="225" fill="${C.paper}"/>
      <rect y="225" width="640" height="95" fill="${C.earthSoft}"/>
      <line x1="0" y1="225" x2="640" y2="225" stroke="${C.earth}" stroke-width="2"/>
      <!-- Window -->
      <rect x="34" y="34" width="108" height="118" rx="6" fill="${C.skySoft}" stroke="${C.navy}" stroke-width="2.5"/>
      ${sun(70, 70, 14)}
      <line x1="88" y1="34" x2="88" y2="152" stroke="${C.navy}" stroke-width="2"/>
      <line x1="34" y1="93" x2="142" y2="93" stroke="${C.navy}" stroke-width="2"/>
      <!-- Chalkboard -->
      <rect x="176" y="32" width="248" height="128" rx="6" fill="${C.sageDark}" stroke="${C.earth}" stroke-width="6"/>
      <text x="300" y="76" text-anchor="middle" font-family="system-ui,sans-serif" font-size="18" font-weight="700" fill="${C.white}">A B C  ·  1 2 3</text>
      <line x1="210" y1="100" x2="390" y2="100" stroke="${C.amber}" stroke-width="2" stroke-dasharray="6 5"/>
      <text x="300" y="130" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" fill="${C.amberSoft}">Welcome to Class!</text>
      <!-- Bookshelf -->
      <rect x="462" y="48" width="140" height="176" rx="6" fill="${C.earth}" stroke="${C.earthDark}" stroke-width="2.5"/>
      <rect x="472" y="60" width="120" height="46" fill="${C.paperWarm}"/>
      <rect x="472" y="114" width="120" height="46" fill="${C.paperWarm}"/>
      <rect x="472" y="168" width="120" height="46" fill="${C.paperWarm}"/>
      <rect x="480" y="70" width="16" height="36" fill="${C.coral}" stroke="${C.ink}" stroke-width="1.2"/>
      <rect x="498" y="66" width="18" height="40" fill="${C.teal}" stroke="${C.ink}" stroke-width="1.2"/>
      <rect x="518" y="74" width="15" height="32" fill="${C.amber}" stroke="${C.ink}" stroke-width="1.2"/>
      <rect x="536" y="68" width="16" height="38" fill="${C.sky}" stroke="${C.ink}" stroke-width="1.2"/>
      <circle cx="568" cy="138" r="16" fill="${C.sky}" stroke="${C.navy}" stroke-width="1.8"/>
      <path d="M558 134 Q568 128 576 138 Q566 146 558 134 Z" fill="${C.sage}"/>
      <!-- Reading rug -->
      <ellipse cx="290" cy="272" rx="132" ry="30" fill="${C.tealSoft}" stroke="${C.tealDark}" stroke-width="2.5" stroke-dasharray="8 4"/>
      <!-- Student desk -->
      <rect x="46" y="208" width="108" height="16" rx="4" fill="${C.amber}" stroke="${C.earthDark}" stroke-width="2"/>
      <rect x="56" y="224" width="10" height="62" fill="${C.navy}"/>
      <rect x="134" y="224" width="10" height="62" fill="${C.navy}"/>
      <rect x="74" y="186" width="24" height="22" rx="3" fill="${C.coral}" stroke="${C.navy}" stroke-width="1.5"/>
      <line x1="82" y1="186" x2="78" y2="170" stroke="${C.amberDark}" stroke-width="3" stroke-linecap="round"/>
      <line x1="90" y1="186" x2="94" y2="172" stroke="${C.tealDark}" stroke-width="3" stroke-linecap="round"/>
      ${labelPill(236, 260, "Reading Rug", 108)}
    `,
  },

  // ── 2. Colors & Shapes ─────────────────────────────────────────────────────
  colors: {
    alt: "Art table with labeled shapes, color paint jars, brush, and rainbow stripes",
    body: () => `
      <rect width="640" height="320" fill="${C.paper}"/>
      <!-- Rainbow arch (strict brand palette) -->
      <path d="M120 190 A200 150 0 0 1 520 190" fill="none" stroke="${C.coral}" stroke-width="16"/>
      <path d="M140 190 A180 132 0 0 1 500 190" fill="none" stroke="${C.amber}" stroke-width="16"/>
      <path d="M160 190 A160 114 0 0 1 480 190" fill="none" stroke="${C.sage}" stroke-width="16"/>
      <path d="M180 190 A140 96 0 0 1 460 190" fill="none" stroke="${C.teal}" stroke-width="16"/>
      <path d="M200 190 A120 78 0 0 1 440 190" fill="none" stroke="${C.sky}" stroke-width="16"/>
      <!-- Art table -->
      <rect x="28" y="190" width="584" height="108" rx="12" fill="${C.paperWarm}" stroke="${C.earth}" stroke-width="2.5"/>
      <!-- Labeled shapes -->
      <circle cx="110" cy="236" r="24" fill="${C.coral}" stroke="${C.navy}" stroke-width="2.2"/>
      <text x="110" y="280" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="${C.navy}">Circle</text>
      <rect x="206" y="212" width="48" height="48" rx="4" fill="${C.teal}" stroke="${C.navy}" stroke-width="2.2"/>
      <text x="230" y="280" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="${C.navy}">Square</text>
      <polygon points="356,210 384,260 328,260" fill="${C.amber}" stroke="${C.navy}" stroke-width="2.2" stroke-linejoin="round"/>
      <text x="356" y="280" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="${C.navy}">Triangle</text>
      <polygon points="480,210 488,228 508,228 492,240 498,259 480,247 462,259 468,240 452,228 472,228" fill="${C.sage}" stroke="${C.navy}" stroke-width="2.2" stroke-linejoin="round"/>
      <text x="480" y="280" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="${C.navy}">Star</text>
      <!-- Paint cup -->
      <rect x="548" y="216" width="34" height="42" rx="5" fill="${C.sky}" stroke="${C.navy}" stroke-width="2"/>
      <rect x="544" y="210" width="42" height="8" rx="3" fill="${C.white}" stroke="${C.navy}" stroke-width="1.8"/>
      <line x1="565" y1="210" x2="582" y2="174" stroke="${C.earthDark}" stroke-width="5" stroke-linecap="round"/>
      <polygon points="579,174 589,162 586,178" fill="${C.coral}"/>
    `,
  },

  // ── 3. Animal Homes ────────────────────────────────────────────────────────
  "animal-homes": {
    alt: "Three animal homes side by side: a bird nest in a tree, an underground burrow, and a pond lodge",
    body: () => `
      <rect width="640" height="196" fill="${C.skyPale}"/>
      <rect y="196" width="640" height="124" fill="${C.sageSoft}"/>
      ${sun(580, 48, 20)}
      <!-- 1. Tree with bird nest -->
      <rect x="86" y="100" width="26" height="118" rx="4" fill="${C.earth}" stroke="${C.earthDark}" stroke-width="2"/>
      <circle cx="99" cy="82" r="52" fill="${C.sage}" stroke="${C.sageDark}" stroke-width="2"/>
      <path d="M74 96 Q99 116 124 96 Z" fill="${C.earthSoft}" stroke="${C.earthDark}" stroke-width="2"/>
      <ellipse cx="90" cy="92" rx="7" ry="5" fill="${C.skySoft}" stroke="${C.navy}" stroke-width="1.5"/>
      <ellipse cx="107" cy="92" rx="7" ry="5" fill="${C.skySoft}" stroke="${C.navy}" stroke-width="1.5"/>
      ${labelPill(46, 232, "Tree Nest", 108)}
      <!-- 2. Burrow mound -->
      <path d="M228 218 Q310 132 392 218 Z" fill="${C.earth}" stroke="${C.earthDark}" stroke-width="2.5"/>
      <path d="M286 218 A24 26 0 0 1 334 218 Z" fill="${C.navy}"/>
      <ellipse cx="310" cy="212" rx="10" ry="7" fill="${C.amberSoft}" stroke="${C.ink}" stroke-width="1.5"/>
      <circle cx="306" cy="210" r="1.8" fill="${C.ink}"/>
      <circle cx="314" cy="210" r="1.8" fill="${C.ink}"/>
      ${labelPill(256, 232, "Earth Burrow", 112)}
      <!-- 3. Pond & beaver lodge -->
      <ellipse cx="520" cy="222" rx="94" ry="34" fill="${C.sky}" stroke="${C.navy}" stroke-width="2"/>
      <path d="M474 206 Q514 148 556 206 Z" fill="${C.earthDark}" stroke="${C.ink}" stroke-width="2"/>
      <line x1="486" y1="194" x2="542" y2="180" stroke="${C.earthSoft}" stroke-width="2.5"/>
      <line x1="494" y1="178" x2="546" y2="196" stroke="${C.earthSoft}" stroke-width="2.5"/>
      <ellipse cx="576" cy="226" rx="18" ry="8" fill="${C.sage}" stroke="${C.sageDark}" stroke-width="1.5"/>
      ${labelPill(466, 268, "Pond Lodge", 110)}
    `,
  },

  // ── 4. Weather ─────────────────────────────────────────────────────────────
  weather: {
    alt: "Weather scene showing sun, rain clouds, wind swirls, thermometer, and puddle",
    body: () => `
      <rect width="320" height="226" fill="${C.skyPale}"/>
      <rect x="320" width="320" height="226" fill="${C.skySoft}"/>
      <rect y="226" width="640" height="94" fill="${C.sageSoft}"/>
      <line x1="320" y1="0" x2="320" y2="226" stroke="${C.line}" stroke-width="2" stroke-dasharray="6 6"/>
      ${sun(112, 78, 30)}
      ${cloud(174, 88, 0.95, C.white)}
      <!-- Wind lines -->
      <path d="M62 162 H164 Q180 162 180 148 Q180 138 168 138" fill="none" stroke="${C.tealDark}" stroke-width="3" stroke-linecap="round"/>
      <path d="M84 182 H198 Q212 182 212 194 Q212 204 200 204" fill="none" stroke="${C.teal}" stroke-width="3" stroke-linecap="round"/>
      <!-- Rain clouds & drops -->
      ${cloud(372, 42, 1.3, C.line)}
      ${[392, 422, 452, 482, 408, 438, 468]
        .map((x, i) => `<line x1="${x}" y1="${i < 4 ? 102 : 138}" x2="${x - 8}" y2="${i < 4 ? 124 : 160}" stroke="${C.sky}" stroke-width="3.2" stroke-linecap="round"/>`)
        .join("")}
      <ellipse cx="436" cy="256" rx="64" ry="16" fill="${C.sky}" stroke="${C.navy}" stroke-width="2"/>
      <!-- Thermometer -->
      <rect x="556" y="46" width="22" height="122" rx="11" fill="${C.white}" stroke="${C.navy}" stroke-width="2.2"/>
      <rect x="562" y="96" width="10" height="72" rx="5" fill="${C.coral}"/>
      <circle cx="567" cy="176" r="18" fill="${C.coral}" stroke="${C.navy}" stroke-width="2.2"/>
      ${labelPill(62, 250, "Sunny & Windy", 128)}
      ${labelPill(374, 282, "Rain & Puddle", 124)}
    `,
  },

  // ── 5. Playground ──────────────────────────────────────────────────────────
  playground: {
    alt: "School playground with a slide, swing set, and sandbox on grass",
    body: () => `
      <rect width="640" height="206" fill="${C.skyPale}"/>
      <rect y="206" width="640" height="114" fill="${C.sageSoft}"/>
      ${sun(572, 52, 22)}
      ${cloud(80, 38, 0.9)}
      <!-- Slide -->
      <rect x="74" y="108" width="10" height="124" fill="${C.navy}"/>
      <rect x="130" y="108" width="10" height="124" fill="${C.navy}"/>
      <rect x="68" y="102" width="78" height="14" rx="4" fill="${C.teal}" stroke="${C.navy}" stroke-width="2"/>
      ${[132, 156, 180, 204].map((y) => `<line x1="78" y1="${y}" x2="134" y2="${y}" stroke="${C.navy}" stroke-width="3"/>`).join("")}
      <path d="M140 112 Q188 186 242 222 L232 232 Q178 196 132 120 Z" fill="${C.coral}" stroke="${C.navy}" stroke-width="2"/>
      <!-- Swing set -->
      <line x1="292" y1="232" x2="322" y2="96" stroke="${C.navy}" stroke-width="5" stroke-linecap="round"/>
      <line x1="468" y1="232" x2="438" y2="96" stroke="${C.navy}" stroke-width="5" stroke-linecap="round"/>
      <line x1="318" y1="98" x2="442" y2="98" stroke="${C.navy}" stroke-width="6" stroke-linecap="round"/>
      <line x1="352" y1="98" x2="352" y2="184" stroke="${C.inkMuted}" stroke-width="2"/>
      <line x1="372" y1="98" x2="372" y2="184" stroke="${C.inkMuted}" stroke-width="2"/>
      <rect x="344" y="182" width="36" height="9" rx="4" fill="${C.amber}" stroke="${C.navy}" stroke-width="1.8"/>
      <line x1="402" y1="98" x2="412" y2="172" stroke="${C.inkMuted}" stroke-width="2"/>
      <line x1="422" y1="98" x2="432" y2="172" stroke="${C.inkMuted}" stroke-width="2"/>
      <rect x="404" y="170" width="36" height="9" rx="4" fill="${C.amber}" stroke="${C.navy}" stroke-width="1.8"/>
      <!-- Sandbox -->
      <rect x="494" y="218" width="116" height="44" rx="6" fill="${C.amberSoft}" stroke="${C.earth}" stroke-width="5"/>
      <polygon points="528,244 544,218 560,244" fill="${C.amber}" stroke="${C.earthDark}" stroke-width="1.5"/>
      <rect x="572" y="222" width="22" height="22" rx="3" fill="${C.teal}" stroke="${C.navy}" stroke-width="1.8"/>
      ${labelPill(98, 268, "Slide", 84)}
      ${labelPill(330, 268, "Swings", 96)}
      ${labelPill(506, 274, "Sandbox", 96)}
    `,
  },

  // ── 6. Clothes ─────────────────────────────────────────────────────────────
  clothes: {
    alt: "Clothesline with a yellow raincoat, sun hat, cozy sweater, and rain boots",
    body: () => `
      <rect width="640" height="320" fill="${C.paper}"/>
      <path d="M24 72 Q320 104 616 72" fill="none" stroke="${C.navy}" stroke-width="3"/>
      <!-- Raincoat -->
      <path d="M98 92 L148 92 L168 142 L150 150 L142 126 L142 204 L104 204 L104 126 L96 150 L78 142 Z" fill="${C.amber}" stroke="${C.navy}" stroke-width="2.2" stroke-linejoin="round"/>
      <line x1="123" y1="92" x2="123" y2="204" stroke="${C.navy}" stroke-width="2"/>
      ${labelPill(70, 232, "Raincoat", 106)}
      <!-- Sun hat -->
      <ellipse cx="268" cy="156" rx="50" ry="14" fill="${C.earthSoft}" stroke="${C.earthDark}" stroke-width="2"/>
      <path d="M238 152 A30 28 0 0 1 298 152 Z" fill="${C.amberSoft}" stroke="${C.earthDark}" stroke-width="2"/>
      <rect x="238" y="144" width="60" height="8" fill="${C.teal}"/>
      ${labelPill(220, 232, "Sun Hat", 96)}
      <!-- Sweater -->
      <path d="M380 96 L434 96 L456 146 L438 154 L428 128 L428 198 L386 198 L386 128 L376 154 L358 146 Z" fill="${C.coral}" stroke="${C.navy}" stroke-width="2.2" stroke-linejoin="round"/>
      <line x1="386" y1="148" x2="428" y2="148" stroke="${C.white}" stroke-width="4"/>
      <line x1="386" y1="168" x2="428" y2="168" stroke="${C.amber}" stroke-width="4"/>
      ${labelPill(358, 232, "Warm Sweater", 118)}
      <!-- Boots -->
      <path d="M518 128 H544 V184 H566 Q574 184 574 196 V202 H518 Z" fill="${C.teal}" stroke="${C.navy}" stroke-width="2.2" stroke-linejoin="round"/>
      <rect x="518" y="196" width="56" height="6" fill="${C.navy}"/>
      ${labelPill(498, 232, "Rain Boots", 108)}
    `,
  },

  // ── 7. Food ────────────────────────────────────────────────────────────────
  food: {
    alt: "Wooden kitchen table with an apple, bread loaf, carrot, soup bowl, and glass of milk",
    body: () => `
      <rect width="640" height="190" fill="${C.paper}"/>
      <rect y="190" width="640" height="130" fill="${C.earthSoft}"/>
      <line x1="0" y1="190" x2="640" y2="190" stroke="${C.earth}" stroke-width="3"/>
      <!-- Plate & bread -->
      <ellipse cx="118" cy="236" rx="68" ry="24" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/>
      <path d="M80 232 Q80 184 118 184 Q156 184 156 232 Z" fill="${C.amber}" stroke="${C.earthDark}" stroke-width="2.2"/>
      <line x1="98" y1="198" x2="108" y2="212" stroke="${C.earthDark}" stroke-width="2"/>
      <line x1="120" y1="196" x2="130" y2="210" stroke="${C.earthDark}" stroke-width="2"/>
      <!-- Apple -->
      <circle cx="242" cy="220" r="28" fill="${C.coral}" stroke="${C.navy}" stroke-width="2"/>
      <path d="M242 192 Q246 176 254 176" fill="none" stroke="${C.earthDark}" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="256" cy="186" rx="11" ry="6" fill="${C.sage}" stroke="${C.sageDark}" stroke-width="1.5"/>
      <!-- Soup bowl -->
      <path d="M312 212 H436 A56 44 0 0 1 312 212 Z" fill="${C.teal}" stroke="${C.navy}" stroke-width="2.2"/>
      <ellipse cx="374" cy="212" rx="62" ry="14" fill="${C.amberSoft}" stroke="${C.navy}" stroke-width="2"/>
      <path d="M352 184 Q346 170 354 158" fill="none" stroke="${C.inkMuted}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M376 180 Q370 166 378 154" fill="none" stroke="${C.inkMuted}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M398 184 Q392 170 400 158" fill="none" stroke="${C.inkMuted}" stroke-width="2.2" stroke-linecap="round"/>
      <!-- Carrot -->
      <polygon points="468,236 534,218 534,244" fill="${C.coral}" stroke="${C.navy}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M534 226 L554 214 M534 232 L556 232 M534 238 L552 248" stroke="${C.sage}" stroke-width="3" stroke-linecap="round"/>
      <!-- Milk glass -->
      <polygon points="568,144 612,144 606,236 574,236" fill="${C.white}" stroke="${C.navy}" stroke-width="2.2"/>
      <rect x="574" y="164" width="32" height="68" fill="${C.skyPale}"/>
      ${labelPill(68, 274, "Bread", 86)}
      ${labelPill(200, 274, "Fruit", 84)}
      ${labelPill(326, 274, "Warm Soup", 98)}
      ${labelPill(466, 274, "Veggies", 92)}
    `,
  },

  // ── 8. Garden ──────────────────────────────────────────────────────────────
  garden: {
    alt: "Sunny raised garden bed with sprouting seedlings, sunflower, watering can, and soil",
    body: () => `
      <rect width="640" height="202" fill="${C.skyPale}"/>
      <rect y="202" width="640" height="118" fill="${C.sageSoft}"/>
      ${sun(80, 56, 24)}
      ${cloud(210, 34, 0.85)}
      <!-- Raised bed -->
      <rect x="64" y="208" width="380" height="66" rx="6" fill="${C.earth}" stroke="${C.earthDark}" stroke-width="3"/>
      <rect x="76" y="196" width="356" height="18" rx="4" fill="${C.earthDark}"/>
      <!-- Seedlings -->
      ${[124, 200, 276]
        .map(
          (x, i) => `<g>
            <line x1="${x}" y1="198" x2="${x}" y2="${156 - i * 10}" stroke="${C.sageDark}" stroke-width="4" stroke-linecap="round"/>
            <ellipse cx="${x - 14}" cy="${168 - i * 8}" rx="14" ry="7" transform="rotate(-20 ${x - 14} ${168 - i * 8})" fill="${C.sage}" stroke="${C.sageDark}" stroke-width="1.5"/>
            <ellipse cx="${x + 14}" cy="${162 - i * 8}" rx="14" ry="7" transform="rotate(20 ${x + 14} ${162 - i * 8})" fill="${C.sage}" stroke="${C.sageDark}" stroke-width="1.5"/>
          </g>`,
        )
        .join("")}
      <!-- Sunflower -->
      <line x1="368" y1="198" x2="368" y2="114" stroke="${C.sageDark}" stroke-width="5"/>
      <circle cx="368" cy="100" r="28" fill="${C.amber}" stroke="${C.amberDark}" stroke-width="2" stroke-dasharray="10 4"/>
      <circle cx="368" cy="100" r="14" fill="${C.earthDark}"/>
      <!-- Watering can -->
      <rect x="488" y="156" width="68" height="54" rx="8" fill="${C.teal}" stroke="${C.navy}" stroke-width="2.2"/>
      <path d="M556 168 A22 22 0 0 1 556 202" fill="none" stroke="${C.navy}" stroke-width="4"/>
      <line x1="488" y1="184" x2="446" y2="150" stroke="${C.teal}" stroke-width="8" stroke-linecap="round"/>
      <circle cx="442" cy="146" r="8" fill="${C.navy}"/>
      <line x1="432" y1="158" x2="420" y2="176" stroke="${C.sky}" stroke-width="2.5" stroke-dasharray="4 4"/>
      <line x1="440" y1="164" x2="430" y2="184" stroke="${C.sky}" stroke-width="2.5" stroke-dasharray="4 4"/>
      ${labelPill(140, 282, "Sprouts & Soil", 124)}
      ${labelPill(474, 232, "Watering Can", 118)}
    `,
  },

  // ── 9. Spatial ─────────────────────────────────────────────────────────────
  spatial: {
    alt: "Spatial position scene showing a ball on top of a box, a book next to it, a cat under a table, and a lamp above",
    body: () => `
      <rect width="640" height="232" fill="${C.paper}"/>
      <rect y="232" width="640" height="88" fill="${C.paperWarm}"/>
      <line x1="0" y1="232" x2="640" y2="232" stroke="${C.navy}" stroke-width="2"/>
      <!-- Lamp ABOVE -->
      <line x1="320" y1="0" x2="320" y2="42" stroke="${C.navy}" stroke-width="3"/>
      <polygon points="282,66 358,66 342,40 298,40" fill="${C.amber}" stroke="${C.navy}" stroke-width="2"/>
      ${labelPill(368, 42, "ABOVE", 84, C.amberSoft)}
      <!-- Table -->
      <rect x="180" y="148" width="280" height="16" rx="4" fill="${C.earth}" stroke="${C.earthDark}" stroke-width="2"/>
      <rect x="196" y="164" width="14" height="86" fill="${C.earthDark}"/>
      <rect x="430" y="164" width="14" height="86" fill="${C.earthDark}"/>
      <!-- Box & ball ON TOP -->
      <rect x="220" y="100" width="64" height="48" rx="4" fill="${C.tealSoft}" stroke="${C.tealDark}" stroke-width="2.2"/>
      <circle cx="252" cy="82" r="18" fill="${C.coral}" stroke="${C.navy}" stroke-width="2"/>
      ${labelPill(106, 70, "ON TOP", 86, C.coralSoft)}
      <!-- Book NEXT TO -->
      <rect x="314" y="128" width="66" height="20" rx="3" fill="${C.sky}" stroke="${C.navy}" stroke-width="2"/>
      <line x1="320" y1="138" x2="374" y2="138" stroke="${C.white}" stroke-width="2"/>
      ${labelPill(468, 122, "NEXT TO", 92, C.skySoft)}
      <!-- Cat UNDER table -->
      <ellipse cx="320" cy="222" rx="34" ry="18" fill="${C.amber}" stroke="${C.navy}" stroke-width="2"/>
      <circle cx="294" cy="208" r="14" fill="${C.amber}" stroke="${C.navy}" stroke-width="2"/>
      <polygon points="284,198 288,186 296,196" fill="${C.amber}" stroke="${C.navy}" stroke-width="1.8"/>
      <polygon points="296,196 304,186 306,198" fill="${C.amber}" stroke="${C.navy}" stroke-width="1.8"/>
      <circle cx="290" cy="207" r="2" fill="${C.ink}"/>
      <circle cx="298" cy="207" r="2" fill="${C.ink}"/>
      ${labelPill(274, 260, "UNDER", 92, C.tealSoft)}
    `,
  },

  // ── 10. Story ──────────────────────────────────────────────────────────────
  story: {
    alt: "Open storybook with a winding path and three numbered sequence stones: First, Next, and Last",
    body: () => `
      <rect width="640" height="320" fill="${C.paper}"/>
      <!-- Open book base -->
      <path d="M52 248 Q186 226 320 250 Q454 226 588 248 L572 72 Q450 56 320 82 Q190 56 68 72 Z" fill="${C.white}" stroke="${C.navy}" stroke-width="2.5" stroke-linejoin="round"/>
      <line x1="320" y1="82" x2="320" y2="250" stroke="${C.line}" stroke-width="2"/>
      <!-- Winding path across pages -->
      <path d="M108 208 Q184 128 280 166 T512 132" fill="none" stroke="${C.amber}" stroke-width="14" stroke-linecap="round"/>
      <path d="M108 208 Q184 128 280 166 T512 132" fill="none" stroke="${C.earthDark}" stroke-width="2" stroke-dasharray="6 6"/>
      <!-- 3 Sequence stones -->
      <circle cx="132" cy="192" r="22" fill="${C.teal}" stroke="${C.navy}" stroke-width="2.2"/>
      <text x="132" y="198" text-anchor="middle" font-family="system-ui,sans-serif" font-size="16" font-weight="800" fill="${C.white}">1</text>
      <circle cx="318" cy="166" r="22" fill="${C.coral}" stroke="${C.navy}" stroke-width="2.2"/>
      <text x="318" y="172" text-anchor="middle" font-family="system-ui,sans-serif" font-size="16" font-weight="800" fill="${C.white}">2</text>
      <circle cx="496" cy="136" r="22" fill="${C.sage}" stroke="${C.navy}" stroke-width="2.2"/>
      <text x="496" y="142" text-anchor="middle" font-family="system-ui,sans-serif" font-size="16" font-weight="800" fill="${C.white}">3</text>
      ${labelPill(86, 266, "1. First", 92, C.tealSoft)}
      ${labelPill(272, 266, "2. Next", 92, C.coralSoft)}
      ${labelPill(450, 266, "3. Last", 92, C.sageSoft)}
    `,
  },

  // ── 11. Rainy Day ──────────────────────────────────────────────────────────
  "rainy-day": {
    alt: "Rainy day scene with an open umbrella, rain clouds, falling raindrops, and boots by a puddle",
    body: () => `
      <rect width="640" height="224" fill="${C.skySoft}"/>
      <rect y="224" width="640" height="96" fill="${C.paperWarm}"/>
      ${cloud(66, 24, 1.15, C.white)}
      ${cloud(394, 28, 1.25, C.white)}
      ${[96, 134, 174, 424, 464, 504, 544]
        .map((x, i) => `<line x1="${x}" y1="${88 + (i % 2) * 28}" x2="${x - 8}" y2="${116 + (i % 2) * 28}" stroke="${C.sky}" stroke-width="3" stroke-linecap="round"/>`)
        .join("")}
      <!-- Open umbrella -->
      <path d="M188 164 A104 82 0 0 1 396 164 Z" fill="${C.coral}" stroke="${C.navy}" stroke-width="2.5"/>
      <path d="M238 164 A54 82 0 0 1 346 164 Z" fill="${C.amber}" stroke="${C.navy}" stroke-width="2"/>
      <line x1="292" y1="164" x2="292" y2="254" stroke="${C.navy}" stroke-width="4"/>
      <path d="M292 254 A12 12 0 0 0 316 254" fill="none" stroke="${C.navy}" stroke-width="4" stroke-linecap="round"/>
      <!-- Puddle & ripples -->
      <ellipse cx="478" cy="264" rx="88" ry="20" fill="${C.sky}" stroke="${C.navy}" stroke-width="2"/>
      <ellipse cx="478" cy="264" rx="44" ry="8" fill="none" stroke="${C.white}" stroke-width="2" stroke-dasharray="6 4"/>
      <!-- Yellow boots -->
      <path d="M104 202 H126 V246 H144 V258 H104 Z" fill="${C.amber}" stroke="${C.navy}" stroke-width="2"/>
      <path d="M154 202 H176 V246 H194 V258 H154 Z" fill="${C.amber}" stroke="${C.navy}" stroke-width="2"/>
      ${labelPill(92, 276, "Dry Boots", 96)}
      ${labelPill(238, 276, "Umbrella", 104)}
      ${labelPill(432, 290, "Puddle", 92)}
    `,
  },

  // ── 12. Neighborhood ───────────────────────────────────────────────────────
  neighborhood: {
    alt: "Neighborhood street with a library, bakery, park tree, crosswalk, and mailbox",
    body: () => `
      <rect width="640" height="218" fill="${C.skyPale}"/>
      <rect y="218" width="640" height="102" fill="${C.inkMuted}"/>
      <rect y="214" width="640" height="14" fill="${C.paperWarm}" stroke="${C.navy}" stroke-width="1.5"/>
      <!-- Library -->
      <rect x="44" y="96" width="150" height="118" rx="4" fill="${C.paper}" stroke="${C.navy}" stroke-width="2.2"/>
      <polygon points="34,96 119,52 204,96" fill="${C.teal}" stroke="${C.navy}" stroke-width="2.2"/>
      <rect x="98" y="156" width="42" height="58" fill="${C.earth}" stroke="${C.navy}" stroke-width="1.8"/>
      <rect x="60" y="114" width="28" height="28" fill="${C.skySoft}" stroke="${C.navy}" stroke-width="1.8"/>
      <rect x="150" y="114" width="28" height="28" fill="${C.skySoft}" stroke="${C.navy}" stroke-width="1.8"/>
      ${labelPill(68, 72, "Library", 102, C.white)}
      <!-- Bakery -->
      <rect x="234" y="108" width="146" height="106" rx="4" fill="${C.amberSoft}" stroke="${C.navy}" stroke-width="2.2"/>
      <rect x="228" y="104" width="158" height="24" rx="4" fill="${C.coral}" stroke="${C.navy}" stroke-width="2"/>
      <rect x="256" y="144" width="44" height="36" fill="${C.white}" stroke="${C.navy}" stroke-width="1.8"/>
      <rect x="318" y="152" width="40" height="62" fill="${C.tealDark}" stroke="${C.navy}" stroke-width="1.8"/>
      ${labelPill(258, 76, "Bakery", 96, C.white)}
      <!-- Park tree & mailbox -->
      ${tree(468, 150, 1.05)}
      <rect x="546" y="160" width="38" height="32" rx="8" fill="${C.sky}" stroke="${C.navy}" stroke-width="2"/>
      <rect x="561" y="192" width="8" height="24" fill="${C.navy}"/>
      <!-- Crosswalk -->
      ${[250, 286, 322, 358].map((x) => `<rect x="${x}" y="244" width="22" height="52" rx="3" fill="${C.white}"/>`).join("")}
    `,
  },

  // ── 13. Bridge ─────────────────────────────────────────────────────────────
  bridge: {
    alt: "Truss and arch bridge crossing a river between two grassy banks with labeled piers and deck",
    body: () => `
      <rect width="640" height="206" fill="${C.skyPale}"/>
      <!-- River -->
      <rect y="206" width="640" height="114" fill="${C.sky}"/>
      <path d="M180 246 Q220 238 260 246 T340 246 T420 246" fill="none" stroke="${C.white}" stroke-width="2.5"/>
      <path d="M230 278 Q270 270 310 278 T390 278" fill="none" stroke="${C.skySoft}" stroke-width="2"/>
      <!-- Banks -->
      <path d="M0 176 H148 L112 320 H0 Z" fill="${C.sage}" stroke="${C.sageDark}" stroke-width="2"/>
      <path d="M492 176 H640 V320 H528 Z" fill="${C.sage}" stroke="${C.sageDark}" stroke-width="2"/>
      <!-- Piers -->
      <rect x="192" y="178" width="28" height="110" fill="${C.paperWarm}" stroke="${C.navy}" stroke-width="2.2"/>
      <rect x="420" y="178" width="28" height="110" fill="${C.paperWarm}" stroke="${C.navy}" stroke-width="2.2"/>
      <!-- Bridge deck & truss -->
      <rect x="92" y="164" width="456" height="18" rx="4" fill="${C.navy}"/>
      <path d="M132 164 L182 104 L232 164 L282 104 L332 164 L382 104 L432 164 L482 104 L512 164" fill="none" stroke="${C.coral}" stroke-width="5" stroke-linejoin="round"/>
      <line x1="182" y1="104" x2="482" y2="104" stroke="${C.coral}" stroke-width="5"/>
      <!-- Little car on deck -->
      <rect x="292" y="142" width="54" height="20" rx="5" fill="${C.amber}" stroke="${C.navy}" stroke-width="2"/>
      <circle cx="304" cy="164" r="6" fill="${C.ink}"/>
      <circle cx="334" cy="164" r="6" fill="${C.ink}"/>
      ${labelPill(264, 52, "Bridge Span", 112)}
      ${labelPill(154, 266, "Support Pier", 112)}
    `,
  },

  // ── 14. Picnic ─────────────────────────────────────────────────────────────
  picnic: {
    alt: "Sunny park picnic with a checkered blanket, basket, sandwiches, fruit, and shade tree",
    body: () => `
      <rect width="640" height="168" fill="${C.skyPale}"/>
      <rect y="168" width="640" height="152" fill="${C.sageSoft}"/>
      ${sun(568, 50, 22)}
      ${tree(96, 118, 1.35)}
      <!-- Picnic blanket -->
      <polygon points="186,282 478,282 444,196 220,196" fill="${C.white}" stroke="${C.coral}" stroke-width="3"/>
      <line x1="256" y1="196" x2="236" y2="282" stroke="${C.coralSoft}" stroke-width="14"/>
      <line x1="332" y1="196" x2="332" y2="282" stroke="${C.coralSoft}" stroke-width="14"/>
      <line x1="408" y1="196" x2="428" y2="282" stroke="${C.coralSoft}" stroke-width="14"/>
      <line x1="206" y1="238" x2="458" y2="238" stroke="${C.coralSoft}" stroke-width="12"/>
      <!-- Basket -->
      <rect x="234" y="174" width="76" height="46" rx="6" fill="${C.earth}" stroke="${C.earthDark}" stroke-width="2.2"/>
      <path d="M248 174 A24 22 0 0 1 296 174" fill="none" stroke="${C.earthDark}" stroke-width="4"/>
      <!-- Plates & food -->
      <ellipse cx="364" cy="238" rx="34" ry="13" fill="${C.white}" stroke="${C.navy}" stroke-width="1.8"/>
      <polygon points="348,238 364,220 380,238" fill="${C.amber}" stroke="${C.earthDark}" stroke-width="1.8"/>
      <circle cx="412" cy="252" r="12" fill="${C.coral}" stroke="${C.navy}" stroke-width="1.6"/>
      <rect x="498" y="196" width="38" height="58" rx="8" fill="${C.teal}" stroke="${C.navy}" stroke-width="2"/>
      ${labelPill(224, 290, "Picnic Blanket", 122)}
    `,
  },

  // ── 15. Five Senses ────────────────────────────────────────────────────────
  senses: {
    alt: "Five senses chart showing See, Hear, Touch, Smell, and Taste stations around a center badge",
    body: () => `
      <rect width="640" height="320" fill="${C.paper}"/>
      <circle cx="320" cy="160" r="46" fill="${C.navy}"/>
      <text x="320" y="156" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" font-weight="800" fill="${C.amber}">FIVE</text>
      <text x="320" y="174" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" font-weight="800" fill="${C.white}">SENSES</text>
      <!-- 1. See (top left) -->
      <rect x="48" y="30" width="166" height="92" rx="12" fill="${C.skySoft}" stroke="${C.navy}" stroke-width="2"/>
      <path d="M90 72 Q131 44 172 72 Q131 100 90 72 Z" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/>
      <circle cx="131" cy="72" r="11" fill="${C.teal}" stroke="${C.navy}" stroke-width="2"/>
      <circle cx="131" cy="72" r="4" fill="${C.ink}"/>
      <text x="131" y="112" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="${C.navy}">SEE</text>
      <!-- 2. Hear (top right) -->
      <rect x="426" y="30" width="166" height="92" rx="12" fill="${C.tealSoft}" stroke="${C.navy}" stroke-width="2"/>
      <path d="M500 50 A18 22 0 1 1 500 92" fill="none" stroke="${C.navy}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M526 58 Q536 72 526 86 M538 52 Q552 72 538 92" fill="none" stroke="${C.tealDark}" stroke-width="2.5" stroke-linecap="round"/>
      <text x="509" y="112" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="${C.navy}">HEAR</text>
      <!-- 3. Touch (bottom left) -->
      <rect x="34" y="194" width="166" height="92" rx="12" fill="${C.amberSoft}" stroke="${C.navy}" stroke-width="2"/>
      <rect x="98" y="218" width="38" height="36" rx="10" fill="${C.amber}" stroke="${C.navy}" stroke-width="2"/>
      <line x1="106" y1="218" x2="106" y2="204" stroke="${C.navy}" stroke-width="4" stroke-linecap="round"/>
      <line x1="117" y1="218" x2="117" y2="201" stroke="${C.navy}" stroke-width="4" stroke-linecap="round"/>
      <line x1="128" y1="218" x2="128" y2="205" stroke="${C.navy}" stroke-width="4" stroke-linecap="round"/>
      <text x="117" y="276" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="${C.navy}">TOUCH</text>
      <!-- 4. Smell (bottom center) -->
      <rect x="237" y="224" width="166" height="74" rx="12" fill="${C.sageSoft}" stroke="${C.navy}" stroke-width="2"/>
      <circle cx="320" cy="248" r="10" fill="${C.coral}" stroke="${C.navy}" stroke-width="1.8"/>
      <circle cx="308" cy="248" r="6" fill="${C.amber}"/>
      <circle cx="332" cy="248" r="6" fill="${C.amber}"/>
      <text x="320" y="286" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="${C.navy}">SMELL</text>
      <!-- 5. Taste (bottom right) -->
      <rect x="440" y="194" width="166" height="92" rx="12" fill="${C.coralSoft}" stroke="${C.navy}" stroke-width="2"/>
      <circle cx="523" cy="232" r="18" fill="${C.coral}" stroke="${C.navy}" stroke-width="2"/>
      <ellipse cx="531" cy="212" rx="8" ry="4" fill="${C.sage}"/>
      <text x="523" y="276" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="${C.navy}">TASTE</text>
    `,
  },

  // ── 16. Habitat ────────────────────────────────────────────────────────────
  habitat: {
    alt: "Cross-section habitat showing forest trees, meadow grass, marsh reeds, and a pond with fish",
    body: () => `
      <rect width="640" height="176" fill="${C.skyPale}"/>
      ${sun(562, 48, 22)}
      <!-- Forest hill -->
      <path d="M0 176 Q140 120 280 186 L280 320 L0 320 Z" fill="${C.sageSoft}" stroke="${C.sageDark}" stroke-width="2"/>
      ${tree(76, 128, 1.15)}
      ${tree(170, 140, 0.95)}
      <!-- Pond & cross section -->
      <path d="M268 186 H640 V320 H268 Z" fill="${C.earthSoft}"/>
      <path d="M288 186 Q450 288 618 186 Z" fill="${C.sky}" stroke="${C.navy}" stroke-width="2"/>
      <!-- Fish -->
      <ellipse cx="446" cy="222" rx="22" ry="11" fill="${C.amber}" stroke="${C.navy}" stroke-width="1.8"/>
      <polygon points="468,222 484,212 484,232" fill="${C.coral}" stroke="${C.navy}" stroke-width="1.6"/>
      <circle cx="436" cy="219" r="2.2" fill="${C.ink}"/>
      <!-- Marsh reeds -->
      ${[298, 310, 322].map((x) => `<line x1="${x}" y1="204" x2="${x - 4}" y2="144" stroke="${C.sageDark}" stroke-width="3"/><ellipse cx="${x - 4}" cy="150" rx="4" ry="10" fill="${C.earth}"/>`).join("")}
      ${labelPill(52, 272, "Forest", 96)}
      ${labelPill(242, 272, "Marsh", 96)}
      ${labelPill(430, 272, "Pond", 96)}
    `,
  },

  // ── 17. Map ────────────────────────────────────────────────────────────────
  map: {
    alt: "Illustrated neighborhood park map with a river, road, bridge, compass rose, and map key",
    body: () => `
      <rect width="640" height="320" fill="${C.paper}"/>
      <!-- Subtle map grid -->
      ${[128, 256, 384, 512].map((x) => `<line x1="${x}" y1="0" x2="${x}" y2="320" stroke="${C.line}" stroke-width="1"/>`).join("")}
      ${[80, 160, 240].map((y) => `<line x1="0" y1="${y}" x2="640" y2="${y}" stroke="${C.line}" stroke-width="1"/>`).join("")}
      <!-- River -->
      <path d="M0 112 Q180 78 320 154 T640 132" fill="none" stroke="${C.sky}" stroke-width="34"/>
      <!-- Road & bridge -->
      <path d="M180 320 L264 128 L338 0" fill="none" stroke="${C.earthSoft}" stroke-width="24"/>
      <path d="M180 320 L264 128 L338 0" fill="none" stroke="${C.navy}" stroke-width="2" stroke-dasharray="8 6"/>
      <rect x="242" y="102" width="44" height="44" rx="4" fill="none" stroke="${C.coral}" stroke-width="4"/>
      <!-- Landmarks -->
      <rect x="70" y="190" width="70" height="54" rx="8" fill="${C.sageSoft}" stroke="${C.sageDark}" stroke-width="2"/>
      <text x="105" y="222" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="${C.sageDark}">PARK</text>
      <rect x="372" y="204" width="84" height="52" rx="8" fill="${C.amberSoft}" stroke="${C.navy}" stroke-width="2"/>
      <text x="414" y="234" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="${C.navy}">SCHOOL</text>
      <!-- Compass rose -->
      <circle cx="564" cy="70" r="34" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/>
      <polygon points="564,42 570,70 558,70" fill="${C.coral}"/>
      <polygon points="564,98 570,70 558,70" fill="${C.navy}"/>
      <text x="564" y="30" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="800" fill="${C.navy}">N</text>
      <!-- Map key -->
      <rect x="492" y="218" width="126" height="82" rx="8" fill="${C.white}" stroke="${C.navy}" stroke-width="1.8"/>
      <text x="555" y="238" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="${C.navy}">MAP KEY</text>
      <line x1="506" y1="256" x2="534" y2="256" stroke="${C.sky}" stroke-width="6"/>
      <text x="544" y="260" font-family="system-ui,sans-serif" font-size="11" fill="${C.ink}">River</text>
      <line x1="506" y1="278" x2="534" y2="278" stroke="${C.navy}" stroke-width="2" stroke-dasharray="5 3"/>
      <text x="544" y="282" font-family="system-ui,sans-serif" font-size="11" fill="${C.ink}">Road</text>
    `,
  },

  // ── 18. Market ─────────────────────────────────────────────────────────────
  market: {
    alt: "Farmers market stall with striped awning, crates of produce, scale, and price tags",
    body: () => `
      <rect width="640" height="320" fill="${C.paper}"/>
      <!-- Stall frame -->
      <rect x="76" y="88" width="12" height="196" fill="${C.earthDark}"/>
      <rect x="552" y="88" width="12" height="196" fill="${C.earthDark}"/>
      <!-- Striped awning -->
      ${[0, 1, 2, 3, 4, 5, 6, 7]
        .map((i) => `<rect x="${64 + i * 64}" y="42" width="64" height="52" fill="${i % 2 === 0 ? C.teal : C.white}" stroke="${C.navy}" stroke-width="1.8"/>`)
        .join("")}
      <!-- Counter -->
      <rect x="64" y="206" width="512" height="78" rx="6" fill="${C.earthSoft}" stroke="${C.earthDark}" stroke-width="2.5"/>
      <!-- Crates -->
      <rect x="104" y="160" width="114" height="54" rx="5" fill="${C.earth}" stroke="${C.earthDark}" stroke-width="2"/>
      ${[124, 148, 172, 196].map((x) => `<circle cx="${x}" cy="158" r="13" fill="${C.coral}" stroke="${C.navy}" stroke-width="1.5"/>`).join("")}
      <rect x="256" y="160" width="114" height="54" rx="5" fill="${C.earth}" stroke="${C.earthDark}" stroke-width="2"/>
      ${[276, 300, 324, 348].map((x) => `<circle cx="${x}" cy="158" r="13" fill="${C.sage}" stroke="${C.sageDark}" stroke-width="1.5"/>`).join("")}
      <rect x="408" y="160" width="114" height="54" rx="5" fill="${C.earth}" stroke="${C.earthDark}" stroke-width="2"/>
      ${[428, 456, 484].map((x) => `<ellipse cx="${x}" cy="156" rx="16" ry="11" fill="${C.amber}" stroke="${C.earthDark}" stroke-width="1.5"/>`).join("")}
      ${labelPill(114, 232, "Apples $2", 96, C.white)}
      ${labelPill(266, 232, "Greens $3", 96, C.white)}
      ${labelPill(418, 232, "Bread $4", 96, C.white)}
    `,
  },

  // ── 19. Water Cycle ────────────────────────────────────────────────────────
  water: {
    alt: "Water cycle diagram showing evaporation from a lake, clouds, rain over hills, and runoff",
    body: () => `
      ${arrowHeadDef("wArr", C.navy)}
      <rect width="640" height="320" fill="${C.skyPale}"/>
      ${sun(86, 56, 24)}
      <!-- Mountain & land -->
      <polygon points="360,236 490,100 640,236" fill="${C.earthSoft}" stroke="${C.earthDark}" stroke-width="2"/>
      <rect y="236" width="640" height="84" fill="${C.sageSoft}"/>
      <!-- Lake -->
      <ellipse cx="176" cy="264" rx="146" ry="34" fill="${C.sky}" stroke="${C.navy}" stroke-width="2"/>
      <!-- Clouds -->
      ${cloud(246, 36, 1.1, C.white)}
      ${cloud(422, 42, 1.15, C.line)}
      <!-- Evaporation arrows -->
      <path d="M138 224 Q130 184 148 144" fill="none" stroke="${C.coral}" stroke-width="3" marker-end="url(#wArr)"/>
      <path d="M188 224 Q180 184 198 144" fill="none" stroke="${C.coral}" stroke-width="3" marker-end="url(#wArr)"/>
      <!-- Condensation arrow -->
      <line x1="354" y1="62" x2="412" y2="62" stroke="${C.navy}" stroke-width="3" marker-end="url(#wArr)"/>
      <!-- Rain -->
      ${[448, 474, 500].map((x) => `<line x1="${x}" y1="96" x2="${x - 6}" y2="128" stroke="${C.sky}" stroke-width="3" stroke-linecap="round"/>`).join("")}
      <!-- Runoff -->
      <path d="M462 152 Q408 206 322 252" fill="none" stroke="${C.tealDark}" stroke-width="4" stroke-dasharray="7 4" marker-end="url(#wArr)"/>
      ${labelPill(92, 114, "1. Evaporation", 122, C.coralSoft)}
      ${labelPill(250, 94, "2. Clouds", 96, C.white)}
      ${labelPill(466, 168, "3. Rain & Runoff", 132, C.tealSoft)}
    `,
  },

  // ── 20. Recycling ──────────────────────────────────────────────────────────
  recycling: {
    alt: "Three labeled sorting bins for Paper, Plastic and Metal, and Compost",
    body: () => `
      <rect width="640" height="320" fill="${C.paper}"/>
      <!-- Bin 1: Paper -->
      <rect x="64" y="128" width="144" height="148" rx="10" fill="${C.sky}" stroke="${C.navy}" stroke-width="2.5"/>
      <rect x="56" y="114" width="160" height="20" rx="6" fill="${C.navy}"/>
      <rect x="114" y="64" width="44" height="44" rx="3" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/>
      <line x1="122" y1="78" x2="150" y2="78" stroke="${C.line}" stroke-width="3"/>
      <line x1="122" y1="90" x2="146" y2="90" stroke="${C.line}" stroke-width="3"/>
      ${labelPill(82, 186, "PAPER", 108, C.white)}
      <!-- Bin 2: Plastic / Metal -->
      <rect x="248" y="128" width="144" height="148" rx="10" fill="${C.teal}" stroke="${C.navy}" stroke-width="2.5"/>
      <rect x="240" y="114" width="160" height="20" rx="6" fill="${C.navy}"/>
      <rect x="306" y="66" width="28" height="42" rx="6" fill="${C.amberSoft}" stroke="${C.navy}" stroke-width="2"/>
      <rect x="313" y="56" width="14" height="10" fill="${C.coral}" stroke="${C.navy}" stroke-width="1.8"/>
      ${labelPill(258, 186, "RECYCLE", 124, C.white)}
      <!-- Bin 3: Compost -->
      <rect x="432" y="128" width="144" height="148" rx="10" fill="${C.sage}" stroke="${C.navy}" stroke-width="2.5"/>
      <rect x="424" y="114" width="160" height="20" rx="6" fill="${C.navy}"/>
      <circle cx="504" cy="84" r="18" fill="${C.coral}" stroke="${C.navy}" stroke-width="2"/>
      <ellipse cx="512" cy="64" rx="9" ry="5" fill="${C.sage}"/>
      ${labelPill(446, 186, "COMPOST", 116, C.white)}
    `,
  },

  // ── 21. Lunchbox ───────────────────────────────────────────────────────────
  lunchbox: {
    alt: "Open bento lunchbox with compartments for a sandwich, apple slices, carrots, crackers, and a water bottle",
    body: () => `
      <rect width="640" height="320" fill="${C.paper}"/>
      <!-- Bento box -->
      <rect x="54" y="48" width="386" height="228" rx="18" fill="${C.teal}" stroke="${C.navy}" stroke-width="3"/>
      <!-- Compartments -->
      <rect x="74" y="68" width="176" height="188" rx="10" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/>
      <rect x="264" y="68" width="156" height="88" rx="10" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/>
      <rect x="264" y="168" width="156" height="88" rx="10" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/>
      <!-- Sandwich -->
      <polygon points="104,218 162,108 220,218" fill="${C.amberSoft}" stroke="${C.earth}" stroke-width="4" stroke-linejoin="round"/>
      <line x1="118" y1="192" x2="206" y2="192" stroke="${C.sage}" stroke-width="5"/>
      <!-- Apple slices -->
      <path d="M294 128 A26 26 0 0 1 346 128 Z" fill="${C.coral}" stroke="${C.navy}" stroke-width="2"/>
      <path d="M342 132 A24 24 0 0 1 390 132 Z" fill="${C.coral}" stroke="${C.navy}" stroke-width="2"/>
      <!-- Carrots & crackers -->
      <rect x="284" y="196" width="52" height="14" rx="5" fill="${C.coral}" stroke="${C.navy}" stroke-width="1.6"/>
      <rect x="292" y="218" width="52" height="14" rx="5" fill="${C.coral}" stroke="${C.navy}" stroke-width="1.6"/>
      <rect x="358" y="192" width="42" height="42" rx="4" fill="${C.amber}" stroke="${C.earthDark}" stroke-width="1.8"/>
      <!-- Water bottle -->
      <rect x="488" y="92" width="84" height="178" rx="18" fill="${C.sky}" stroke="${C.navy}" stroke-width="2.5"/>
      <rect x="510" y="64" width="40" height="28" rx="6" fill="${C.navy}"/>
      ${labelPill(472, 174, "Water", 116, C.white)}
    `,
  },

  // ── 22. Pollinator (3–8 Investigation) ─────────────────────────────────────
  pollinator: {
    alt: "Pollinator garden investigation diagram comparing sunny native flowers and shaded zone with bee flight paths",
    body: () => `
      <rect width="640" height="214" fill="${C.skyPale}"/>
      <rect y="214" width="640" height="106" fill="${C.sageSoft}"/>
      <rect x="372" y="0" width="268" height="214" fill="${C.line}" opacity="0.32"/>
      <line x1="372" y1="0" x2="372" y2="320" stroke="${C.navy}" stroke-width="2" stroke-dasharray="6 5"/>
      ${sun(72, 54, 24)}
      <!-- Native flowers in sunny zone -->
      ${[128, 224, 312]
        .map(
          (x, i) => `<g>
            <line x1="${x}" y1="234" x2="${x}" y2="${142 + (i % 2) * 18}" stroke="${C.sageDark}" stroke-width="4"/>
            <circle cx="${x}" cy="${136 + (i % 2) * 18}" r="22" fill="${i === 1 ? C.coral : C.amber}" stroke="${C.navy}" stroke-width="2" stroke-dasharray="9 3"/>
            <circle cx="${x}" cy="${136 + (i % 2) * 18}" r="9" fill="${C.earthDark}"/>
          </g>`,
        )
        .join("")}
      <!-- Bee & dashed flight path -->
      <path d="M138 112 Q180 68 222 126 Q266 78 308 112" fill="none" stroke="${C.navy}" stroke-width="2.2" stroke-dasharray="5 5"/>
      <ellipse cx="182" cy="86" rx="14" ry="9" fill="${C.amber}" stroke="${C.navy}" stroke-width="2"/>
      <line x1="178" y1="78" x2="178" y2="94" stroke="${C.ink}" stroke-width="3"/>
      <line x1="186" y1="78" x2="186" y2="94" stroke="${C.ink}" stroke-width="3"/>
      <ellipse cx="182" cy="74" rx="7" ry="5" fill="${C.white}" stroke="${C.navy}" stroke-width="1.2"/>
      <!-- Shaded zone small plants -->
      ${[454, 542].map((x) => `<line x1="${x}" y1="234" x2="${x}" y2="192" stroke="${C.sageDark}" stroke-width="3"/><circle cx="${x}" cy="188" r="10" fill="${C.amberSoft}" stroke="${C.navy}" stroke-width="1.8"/>`).join("")}
      ${labelPill(98, 266, "Sunny Native Plot (12 visits)", 206, C.amberSoft)}
      ${labelPill(414, 266, "Shaded Plot (3 visits)", 172, C.white)}
    `,
  },

  // ── 23. Ecosystem (3–8 Investigation) ──────────────────────────────────────
  ecosystem: {
    alt: "Ecosystem energy flow diagram connecting Sun, Producers, Consumers, and Decomposers with arrows",
    body: () => `
      ${arrowHeadDef("ecoArr", C.navy)}
      <rect width="640" height="320" fill="${C.paper}"/>
      <!-- Nodes -->
      <rect x="28" y="114" width="114" height="86" rx="12" fill="${C.amberSoft}" stroke="${C.amberDark}" stroke-width="2.2"/>
      <circle cx="85" cy="146" r="16" fill="${C.amber}" stroke="${C.amberDark}" stroke-width="2"/>
      <text x="85" y="186" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12.5" font-weight="700" fill="${C.navy}">1. Sunlight</text>

      <rect x="184" y="114" width="122" height="86" rx="12" fill="${C.sageSoft}" stroke="${C.sageDark}" stroke-width="2.2"/>
      <path d="M245 162 V134 M245 148 Q228 138 228 150 Q238 156 245 148 M245 144 Q262 134 262 146 Q252 152 245 144" fill="${C.sage}" stroke="${C.sageDark}" stroke-width="2"/>
      <text x="245" y="186" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12.5" font-weight="700" fill="${C.navy}">2. Producers</text>

      <rect x="348" y="42" width="132" height="82" rx="12" fill="${C.tealSoft}" stroke="${C.tealDark}" stroke-width="2.2"/>
      <text x="414" y="76" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12.5" font-weight="700" fill="${C.navy}">3. Consumers</text>
      <text x="414" y="98" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" fill="${C.inkMuted}">Insects &amp; Birds</text>

      <rect x="348" y="196" width="132" height="82" rx="12" fill="${C.earthSoft}" stroke="${C.earthDark}" stroke-width="2.2"/>
      <text x="414" y="230" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12.5" font-weight="700" fill="${C.navy}">4. Decomposers</text>
      <text x="414" y="252" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" fill="${C.inkMuted}">Soil &amp; Fungi</text>

      <rect x="514" y="114" width="104" height="86" rx="12" fill="${C.coralSoft}" stroke="${C.coralDark}" stroke-width="2.2"/>
      <text x="566" y="152" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="${C.navy}">Nutrients</text>
      <text x="566" y="172" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" fill="${C.inkMuted}">Return</text>

      <!-- Arrows -->
      <line x1="142" y1="157" x2="178" y2="157" stroke="${C.navy}" stroke-width="2.8" marker-end="url(#ecoArr)"/>
      <path d="M306 138 L342 94" fill="none" stroke="${C.navy}" stroke-width="2.8" marker-end="url(#ecoArr)"/>
      <path d="M480 86 L538 112" fill="none" stroke="${C.navy}" stroke-width="2.5" marker-end="url(#ecoArr)"/>
      <path d="M538 200 L486 230" fill="none" stroke="${C.navy}" stroke-width="2.5" marker-end="url(#ecoArr)"/>
      <path d="M348 238 Q266 250 245 206" fill="none" stroke="${C.sageDark}" stroke-width="2.5" stroke-dasharray="5 4" marker-end="url(#ecoArr)"/>
    `,
  },

  // ── 24. Artifact (3–8 Investigation) ───────────────────────────────────────
  artifact: {
    alt: "Archaeology field grid showing a pottery shard, carved tool, ruler scale, and magnifying glass",
    body: () => `
      <rect width="640" height="320" fill="${C.paper}"/>
      <!-- Excavation grid mat -->
      <rect x="38" y="34" width="416" height="248" rx="8" fill="${C.earthSoft}" stroke="${C.earthDark}" stroke-width="2.5"/>
      <line x1="176" y1="34" x2="176" y2="282" stroke="${C.earth}" stroke-width="1.5" stroke-dasharray="5 4"/>
      <line x1="314" y1="34" x2="314" y2="282" stroke="${C.earth}" stroke-width="1.5" stroke-dasharray="5 4"/>
      <line x1="38" y1="158" x2="454" y2="158" stroke="${C.earth}" stroke-width="1.5" stroke-dasharray="5 4"/>
      <text x="54" y="56" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="${C.earthDark}">A1</text>
      <text x="192" y="56" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="${C.earthDark}">B1</text>
      <text x="330" y="56" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="${C.earthDark}">C1</text>
      <!-- Pottery shard -->
      <polygon points="82,118 148,74 162,138 96,144" fill="${C.coral}" stroke="${C.navy}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M98 118 L148 96 M102 130 L152 112" stroke="${C.amberSoft}" stroke-width="3"/>
      <!-- Carved stone tool -->
      <path d="M214 198 Q250 174 294 206 Q254 240 214 198 Z" fill="${C.inkMuted}" stroke="${C.navy}" stroke-width="2.2"/>
      <!-- Woven fragment -->
      <rect x="342" y="182" width="84" height="62" rx="6" fill="${C.amber}" stroke="${C.earthDark}" stroke-width="2"/>
      <path d="M356 182 V244 M384 182 V244 M412 182 V244 M342 204 H426 M342 224 H426" stroke="${C.earthDark}" stroke-width="2"/>
      <!-- Field card & magnifier -->
      <rect x="480" y="34" width="130" height="176" rx="10" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/>
      <text x="545" y="62" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="800" fill="${C.navy}">FIELD LOG</text>
      <circle cx="545" cy="116" r="28" fill="${C.skySoft}" stroke="${C.navy}" stroke-width="4"/>
      <line x1="566" y1="138" x2="588" y2="164" stroke="${C.navy}" stroke-width="6" stroke-linecap="round"/>
      <!-- Scale ruler -->
      <rect x="480" y="232" width="130" height="32" rx="4" fill="${C.amberSoft}" stroke="${C.navy}" stroke-width="2"/>
      ${[496, 514, 532, 550, 568, 586].map((x) => `<line x1="${x}" y1="232" x2="${x}" y2="246" stroke="${C.navy}" stroke-width="2"/>`).join("")}
      <text x="545" y="259" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="700" fill="${C.navy}">SCALE (cm)</text>
    `,
  },

  // ── 25. Weather Data (3–8 Investigation) ───────────────────────────────────
  "weather-data": {
    alt: "Weather data chart showing 5-day rainfall bars alongside a rain gauge and wind sensor",
    body: () => `
      <rect width="640" height="320" fill="${C.paper}"/>
      <!-- Chart card -->
      <rect x="34" y="28" width="388" height="264" rx="12" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/>
      <text x="56" y="56" font-family="system-ui,sans-serif" font-size="14" font-weight="800" fill="${C.navy}">5-Day Rainfall (mm)</text>
      <!-- Axes -->
      <line x1="74" y1="80" x2="74" y2="248" stroke="${C.navy}" stroke-width="2"/>
      <line x1="74" y1="248" x2="394" y2="248" stroke="${C.navy}" stroke-width="2"/>
      ${[120, 162, 204].map((y) => `<line x1="74" y1="${y}" x2="394" y2="${y}" stroke="${C.line}" stroke-width="1" stroke-dasharray="4 4"/>`).join("")}
      <!-- Bars -->
      ${[
        { day: "Mon", h: 42, val: "8", fill: C.sky },
        { day: "Tue", h: 118, val: "22", fill: C.teal },
        { day: "Wed", h: 146, val: "28", fill: C.coral },
        { day: "Thu", h: 64, val: "12", fill: C.sky },
        { day: "Fri", h: 28, val: "5", fill: C.amber },
      ]
        .map((b, i) => {
          const x = 94 + i * 58;
          const y = 248 - b.h;
          return `<rect x="${x}" y="${y}" width="36" height="${b.h}" rx="4" fill="${b.fill}" stroke="${C.navy}" stroke-width="1.8"/>
            <text x="${x + 18}" y="${y - 6}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="${C.navy}">${b.val}</text>
            <text x="${x + 18}" y="268" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="600" fill="${C.inkMuted}">${b.day}</text>`;
        })
        .join("")}
      <!-- Weather station instruments -->
      <rect x="448" y="28" width="160" height="264" rx="12" fill="${C.skyPale}" stroke="${C.navy}" stroke-width="2"/>
      <text x="528" y="56" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="800" fill="${C.navy}">Rain Gauge</text>
      <rect x="502" y="76" width="52" height="162" rx="8" fill="${C.white}" stroke="${C.navy}" stroke-width="2.2"/>
      <rect x="504" y="138" width="48" height="98" rx="4" fill="${C.sky}"/>
      ${[100, 130, 160, 190, 220].map((y) => `<line x1="502" y1="${y}" x2="522" y2="${y}" stroke="${C.navy}" stroke-width="2"/>`).join("")}
      ${labelPill(468, 254, "Peak: Wed", 120, C.coralSoft)}
    `,
  },

  // ── 26. Energy (3–8 Investigation) ─────────────────────────────────────────
  energy: {
    alt: "Clean energy diagram comparing solar panels and a wind turbine feeding into a battery storage unit",
    body: () => `
      ${arrowHeadDef("enArr", C.navy)}
      <rect width="640" height="218" fill="${C.skyPale}"/>
      <rect y="218" width="640" height="102" fill="${C.sageSoft}"/>
      ${sun(92, 54, 22)}
      <!-- Solar panel -->
      <polygon points="62,202 182,158 214,202 94,242" fill="${C.navy}" stroke="${C.teal}" stroke-width="2.5"/>
      <line x1="102" y1="188" x2="134" y2="228" stroke="${C.sky}" stroke-width="1.8"/>
      <line x1="142" y1="173" x2="174" y2="214" stroke="${C.sky}" stroke-width="1.8"/>
      <line x1="78" y1="222" x2="198" y2="180" stroke="${C.sky}" stroke-width="1.8"/>
      <!-- Wind turbine -->
      <line x1="336" y1="234" x2="336" y2="108" stroke="${C.navy}" stroke-width="7"/>
      <circle cx="336" cy="108" r="9" fill="${C.coral}" stroke="${C.navy}" stroke-width="2"/>
      <path d="M336 100 L330 34 L344 96 Z" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/>
      <path d="M342 112 L398 148 L334 118 Z" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/>
      <path d="M330 112 L274 146 L338 118 Z" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/>
      <!-- Battery storage -->
      <rect x="476" y="128" width="114" height="114" rx="12" fill="${C.white}" stroke="${C.navy}" stroke-width="2.5"/>
      <rect x="512" y="114" width="42" height="14" rx="4" fill="${C.navy}"/>
      <rect x="492" y="198" width="82" height="28" rx="4" fill="${C.sage}"/>
      <rect x="492" y="164" width="82" height="28" rx="4" fill="${C.teal}"/>
      <rect x="492" y="138" width="82" height="20" rx="4" fill="${C.amber}"/>
      <!-- Energy flow arrows -->
      <path d="M220 202 Q348 256 468 202" fill="none" stroke="${C.amberDark}" stroke-width="3" marker-end="url(#enArr)"/>
      <path d="M372 178 H468" fill="none" stroke="${C.tealDark}" stroke-width="3" marker-end="url(#enArr)"/>
      ${labelPill(82, 266, "Solar Panel", 112)}
      ${labelPill(282, 266, "Wind Turbine", 116)}
      ${labelPill(474, 266, "Battery Storage", 122)}
    `,
  },

  // ── 27. Space (3–8 Investigation) ──────────────────────────────────────────
  space: {
    alt: "Space orbit diagram showing the Sun, orbital rings, Earth with its Moon, and an observation telescope",
    body: () => `
      <rect width="640" height="320" fill="${C.navy}"/>
      <!-- Stars -->
      ${[
        [68, 44], [148, 86], [260, 38], [412, 54], [546, 46], [592, 134], [96, 254], [520, 272],
      ]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${C.amberSoft}"/>`)
        .join("")}
      <!-- Sun -->
      <circle cx="118" cy="160" r="46" fill="${C.amber}" stroke="${C.coral}" stroke-width="4"/>
      <!-- Orbital paths -->
      <ellipse cx="118" cy="160" rx="146" ry="76" fill="none" stroke="${C.sky}" stroke-width="1.8" stroke-dasharray="6 5"/>
      <ellipse cx="118" cy="160" rx="264" ry="122" fill="none" stroke="${C.teal}" stroke-width="2" stroke-dasharray="8 5"/>
      <!-- Inner planet -->
      <circle cx="246" cy="118" r="14" fill="${C.coral}" stroke="${C.white}" stroke-width="1.5"/>
      <!-- Earth & Moon -->
      <circle cx="378" cy="160" r="24" fill="${C.sky}" stroke="${C.white}" stroke-width="2"/>
      <path d="M366 154 Q378 144 388 158 Q376 174 366 154 Z" fill="${C.sage}"/>
      <circle cx="378" cy="160" r="44" fill="none" stroke="${C.amberSoft}" stroke-width="1.5" stroke-dasharray="4 4"/>
      <circle cx="416" cy="136" r="8" fill="${C.paperWarm}" stroke="${C.ink}" stroke-width="1.2"/>
      <!-- Telescope -->
      <rect x="498" y="196" width="84" height="22" rx="6" transform="rotate(-24 540 207)" fill="${C.paper}" stroke="${C.teal}" stroke-width="2.5"/>
      <line x1="540" y1="216" x2="516" y2="282" stroke="${C.amber}" stroke-width="4"/>
      <line x1="540" y1="216" x2="566" y2="282" stroke="${C.amber}" stroke-width="4"/>
      ${labelPill(62, 266, "Sun", 82, C.amberSoft)}
      ${labelPill(322, 266, "Earth & Moon", 118, C.tealSoft)}
    `,
  },

  // ── 28. Forces (3–8 Investigation) ─────────────────────────────────────────
  forces: {
    alt: "Forces and motion ramp experiment showing a cart on an inclined plane with labeled Pull, Friction, and Gravity arrows",
    body: () => `
      ${arrowHeadDef("fNavy", C.navy)}
      ${arrowHeadDef("fCoral", C.coralDark)}
      ${arrowHeadDef("fTeal", C.tealDark)}
      <rect width="640" height="248" fill="${C.paper}"/>
      <rect y="248" width="640" height="72" fill="${C.paperWarm}"/>
      <line x1="0" y1="248" x2="640" y2="248" stroke="${C.navy}" stroke-width="2.5"/>
      <!-- Ramp -->
      <polygon points="104,248 530,248 530,104" fill="${C.earthSoft}" stroke="${C.earthDark}" stroke-width="2.5" stroke-linejoin="round"/>
      <!-- Height ruler -->
      <line x1="556" y1="104" x2="556" y2="248" stroke="${C.navy}" stroke-width="2.5"/>
      <line x1="546" y1="104" x2="566" y2="104" stroke="${C.navy}" stroke-width="2.5"/>
      <line x1="546" y1="248" x2="566" y2="248" stroke="${C.navy}" stroke-width="2.5"/>
      <text x="588" y="182" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="${C.navy}">Height</text>
      <!-- Cart on ramp -->
      <g transform="translate(316,162) rotate(-18.6)">
        <rect x="-42" y="-32" width="84" height="32" rx="6" fill="${C.teal}" stroke="${C.navy}" stroke-width="2.2"/>
        <circle cx="-24" cy="4" r="10" fill="${C.amber}" stroke="${C.navy}" stroke-width="2"/>
        <circle cx="24" cy="4" r="10" fill="${C.amber}" stroke="${C.navy}" stroke-width="2"/>
      </g>
      <!-- Force arrows -->
      <line x1="362" y1="138" x2="446" y2="110" stroke="${C.tealDark}" stroke-width="4" marker-end="url(#fTeal)"/>
      <line x1="264" y1="170" x2="188" y2="196" stroke="${C.coralDark}" stroke-width="4" marker-end="url(#fCoral)"/>
      <line x1="316" y1="180" x2="316" y2="236" stroke="${C.navy}" stroke-width="4" marker-end="url(#fNavy)"/>
      ${labelPill(388, 66, "Pull Force", 104, C.tealSoft)}
      ${labelPill(100, 152, "Friction", 92, C.coralSoft)}
      ${labelPill(264, 266, "Gravity", 104, C.amberSoft)}
    `,
  },

  // ── 29. Newsroom (3–8 Investigation) ───────────────────────────────────────
  newsroom: {
    alt: "Newsroom desk comparing two draft articles side by side with a fact-check lens and source checklist",
    body: () => `
      <rect width="640" height="320" fill="${C.paper}"/>
      <!-- Draft A -->
      <rect x="44" y="38" width="224" height="226" rx="10" fill="${C.white}" stroke="${C.navy}" stroke-width="2.2"/>
      <rect x="44" y="38" width="224" height="38" rx="10" fill="${C.amberSoft}" stroke="${C.navy}" stroke-width="2"/>
      <text x="156" y="62" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="800" fill="${C.navy}">SOURCE A · DRAFT</text>
      ${[96, 118, 140, 162, 184].map((y) => `<line x1="66" y1="${y}" x2="${y === 184 ? 196 : 244}" y2="${y}" stroke="${C.line}" stroke-width="6" stroke-linecap="round"/>`).join("")}
      ${labelPill(92, 214, "Check Claim", 124, C.coralSoft)}
      <!-- Draft B -->
      <rect x="372" y="38" width="224" height="226" rx="10" fill="${C.white}" stroke="${C.tealDark}" stroke-width="2.2"/>
      <rect x="372" y="38" width="224" height="38" rx="10" fill="${C.tealSoft}" stroke="${C.tealDark}" stroke-width="2"/>
      <text x="484" y="62" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="800" fill="${C.navy}">SOURCE B · DATA</text>
      ${[96, 118, 140, 162, 184].map((y) => `<line x1="394" y1="${y}" x2="${y === 184 ? 524 : 572}" y2="${y}" stroke="${C.line}" stroke-width="6" stroke-linecap="round"/>`).join("")}
      ${labelPill(420, 214, "Verified Fact", 128, C.sageSoft)}
      <!-- Center magnifying glass -->
      <circle cx="320" cy="144" r="34" fill="${C.skySoft}" stroke="${C.navy}" stroke-width="4"/>
      <text x="320" y="150" text-anchor="middle" font-family="system-ui,sans-serif" font-size="15" font-weight="800" fill="${C.navy}">VS</text>
      <line x1="344" y1="168" x2="368" y2="196" stroke="${C.navy}" stroke-width="7" stroke-linecap="round"/>
    `,
  },

  // ── 30. Math Model (3–8 Investigation) ─────────────────────────────────────
  "math-model": {
    alt: "Coordinate graph and trend model with plotted data points and a rising comparison line",
    body: () => `
      <rect width="640" height="320" fill="${C.paper}"/>
      <rect x="44" y="28" width="552" height="264" rx="12" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/>
      <!-- Grid -->
      ${[140, 220, 300, 380, 460, 540].map((x) => `<line x1="${x}" y1="54" x2="${x}" y2="246" stroke="${C.line}" stroke-width="1"/>`).join("")}
      ${[86, 126, 166, 206].map((y) => `<line x1="94" y1="${y}" x2="564" y2="${y}" stroke="${C.line}" stroke-width="1"/>`).join("")}
      <!-- Axes -->
      <line x1="94" y1="54" x2="94" y2="246" stroke="${C.navy}" stroke-width="2.5"/>
      <line x1="94" y1="246" x2="564" y2="246" stroke="${C.navy}" stroke-width="2.5"/>
      <!-- Model A line (teal) -->
      <polyline points="140,214 220,186 300,158 380,126 460,96 540,74" fill="none" stroke="${C.teal}" stroke-width="4"/>
      <!-- Model B dashed line (coral) -->
      <polyline points="140,224 220,210 300,194 380,180 460,164 540,148" fill="none" stroke="${C.coral}" stroke-width="3.5" stroke-dasharray="8 5"/>
      <!-- Plotted points -->
      ${[[140, 214], [220, 186], [300, 158], [380, 126], [460, 96], [540, 74]]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${C.white}" stroke="${C.tealDark}" stroke-width="2.8"/>`)
        .join("")}
      ${[[140, 224], [220, 210], [300, 194], [380, 180], [460, 164], [540, 148]]
        .map(([x, y]) => `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="${C.coral}" stroke="${C.navy}" stroke-width="1.5"/>`)
        .join("")}
      ${labelPill(120, 258, "Plan A (Solid)", 118, C.tealSoft)}
      ${labelPill(260, 258, "Plan B (Dashed)", 128, C.coralSoft)}
    `,
  },

  // ── 31. Council (3–8 Investigation) ────────────────────────────────────────
  council: {
    alt: "Community council meeting room with a speaker podium, curved council table, and community plan board",
    body: () => `
      <rect width="640" height="320" fill="${C.paper}"/>
      <!-- Easel plan board -->
      <rect x="444" y="42" width="154" height="114" rx="8" fill="${C.white}" stroke="${C.navy}" stroke-width="2.2"/>
      <text x="521" y="66" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="800" fill="${C.navy}">TOWN PLAN</text>
      <rect x="462" y="80" width="54" height="58" rx="4" fill="${C.sageSoft}" stroke="${C.sageDark}" stroke-width="1.5"/>
      <rect x="526" y="80" width="54" height="26" rx="4" fill="${C.amberSoft}" stroke="${C.amberDark}" stroke-width="1.5"/>
      <rect x="526" y="112" width="54" height="26" rx="4" fill="${C.tealSoft}" stroke="${C.tealDark}" stroke-width="1.5"/>
      <!-- Curved council table -->
      <path d="M78 168 A162 84 0 0 1 398 168 L364 168 A128 54 0 0 0 112 168 Z" fill="${C.earth}" stroke="${C.earthDark}" stroke-width="2.5"/>
      <!-- Council seats -->
      ${[112, 174, 238, 302, 364].map((x, i) => `<circle cx="${x}" cy="${i === 2 ? 70 : i === 1 || i === 3 ? 82 : 112}" r="14" fill="${i % 2 === 0 ? C.teal : C.sky}" stroke="${C.navy}" stroke-width="2"/>`).join("")}
      <!-- Speaker podium -->
      <rect x="206" y="210" width="64" height="62" rx="6" fill="${C.navy}"/>
      <rect x="196" y="198" width="84" height="16" rx="4" fill="${C.amber}" stroke="${C.navy}" stroke-width="2"/>
      ${labelPill(180, 282, "Speaker Podium", 122, C.amberSoft)}
      ${labelPill(458, 282, "Proposal Board", 124, C.tealSoft)}
    `,
  },

  // ── 32. River Garden (6–8 Pilot Investigation) ─────────────────────────────
  "river-garden": {
    alt: "Cross-section of upper and lower river terraces showing healthy willow shoots above, drainage runoff pipe, and yellowed shoots below",
    body: () => `
      <rect width="640" height="160" fill="${C.skyPale}"/>
      <!-- Upper terrace -->
      <rect x="0" y="150" width="248" height="170" fill="${C.earthSoft}" stroke="${C.earthDark}" stroke-width="2"/>
      <rect x="0" y="144" width="248" height="14" fill="${C.sage}"/>
      <!-- Healthy tall willow shoots -->
      ${[54, 118, 182]
        .map(
          (x) => `<g>
            <line x1="${x}" y1="146" x2="${x}" y2="76" stroke="${C.sageDark}" stroke-width="4.5" stroke-linecap="round"/>
            <ellipse cx="${x - 14}" cy="108" rx="14" ry="7" fill="${C.sage}"/>
            <ellipse cx="${x + 14}" cy="96" rx="14" ry="7" fill="${C.sage}"/>
          </g>`,
        )
        .join("")}
      <!-- Lower terrace -->
      <rect x="248" y="204" width="270" height="116" fill="${C.earth}" stroke="${C.earthDark}" stroke-width="2"/>
      <!-- Drainage pipe & runoff -->
      <rect x="228" y="172" width="54" height="22" rx="4" fill="${C.inkMuted}" stroke="${C.navy}" stroke-width="2"/>
      <path d="M282 184 Q314 190 326 210 H478" fill="none" stroke="${C.sky}" stroke-width="8" stroke-linecap="round"/>
      <!-- Yellowed short shoots -->
      ${[342, 404, 462]
        .map(
          (x) => `<g>
            <line x1="${x}" y1="204" x2="${x}" y2="174" stroke="${C.amberDark}" stroke-width="4" stroke-linecap="round"/>
            <ellipse cx="${x - 10}" cy="184" rx="10" ry="5" fill="${C.amber}"/>
            <ellipse cx="${x + 10}" cy="180" rx="10" ry="5" fill="${C.amber}"/>
          </g>`,
        )
        .join("")}
      <!-- River channel -->
      <rect x="518" y="218" width="122" height="102" fill="${C.sky}" stroke="${C.navy}" stroke-width="2"/>
      ${labelPill(24, 274, "Upper: Clean (+4 in)", 162, C.sageSoft)}
      ${labelPill(278, 274, "Lower: Runoff + Salt", 174, C.amberSoft)}
      ${labelPill(536, 274, "River", 82, C.white)}
    `,
  },

  // ── 33. Headline (6–8 Pilot Investigation) ─────────────────────────────────
  headline: {
    alt: "News headline comparison diagram showing a bold front-page headline checked against three source evidence cards",
    body: () => `
      <rect width="640" height="320" fill="${C.paper}"/>
      <!-- Newspaper front page -->
      <rect x="44" y="34" width="320" height="252" rx="10" fill="${C.white}" stroke="${C.navy}" stroke-width="2.5"/>
      <rect x="64" y="54" width="280" height="44" rx="6" fill="${C.amberSoft}" stroke="${C.amberDark}" stroke-width="2"/>
      <text x="204" y="81" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" font-weight="800" fill="${C.navy}">BOLD HEADLINE CLAIM</text>
      <rect x="64" y="114" width="124" height="74" rx="6" fill="${C.skySoft}" stroke="${C.navy}" stroke-width="1.5"/>
      ${[122, 144, 166, 188, 214, 236, 258]
        .map((y, i) => `<line x1="${i < 4 ? 204 : 64}" y1="${y}" x2="344" y2="${y}" stroke="${C.line}" stroke-width="6" stroke-linecap="round"/>`)
        .join("")}
      <!-- Evidence check cards -->
      ${[
        { y: 46, text: "1. What is proven?", fill: C.tealSoft },
        { y: 126, text: "2. What is missing?", fill: C.coralSoft },
        { y: 206, text: "3. Fair headline", fill: C.sageSoft },
      ]
        .map(
          (c) => `<rect x="404" y="${c.y}" width="194" height="62" rx="10" fill="${c.fill}" stroke="${C.navy}" stroke-width="2"/>
            <text x="501" y="${c.y + 36}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="${C.navy}">${c.text}</text>`,
        )
        .join("")}
    `,
  },
};

function fallbackSceneBody(title) {
  return `
    <rect width="640" height="320" fill="${C.paper}"/>
    <rect x="48" y="42" width="544" height="236" rx="16" fill="${C.white}" stroke="${C.navy}" stroke-width="2.2"/>
    <circle cx="196" cy="154" r="56" fill="${C.tealSoft}" stroke="${C.tealDark}" stroke-width="3"/>
    <circle cx="196" cy="154" r="32" fill="${C.white}" stroke="${C.navy}" stroke-width="3"/>
    <line x1="220" y1="178" x2="254" y2="212" stroke="${C.navy}" stroke-width="7" stroke-linecap="round"/>
    <rect x="304" y="96" width="240" height="118" rx="10" fill="${C.amberSoft}" stroke="${C.amberDark}" stroke-width="2"/>
    <line x1="328" y1="132" x2="520" y2="132" stroke="${C.navy}" stroke-width="4" stroke-linecap="round"/>
    <line x1="328" y1="158" x2="492" y2="158" stroke="${C.inkMuted}" stroke-width="4" stroke-linecap="round"/>
    <line x1="328" y1="184" x2="460" y2="184" stroke="${C.inkMuted}" stroke-width="4" stroke-linecap="round"/>
    ${labelPill(200, 240, title ? title.slice(0, 28) : "Curiosity Discovery", 240, C.tealSoft)}
  `;
}

function inspectedBadgeSVG(inspectedIds) {
  const count = inspectedIds instanceof Set ? inspectedIds.size : Array.isArray(inspectedIds) ? inspectedIds.length : 0;
  if (!count) return "";
  return `<g aria-hidden="true">
    <rect x="12" y="10" width="118" height="26" rx="13" fill="${C.navy}" opacity="0.92"/>
    <circle cx="28" cy="23" r="6" fill="${C.teal}"/>
    <text x="42" y="27" font-family="system-ui,sans-serif" font-size="11.5" font-weight="700" fill="${C.white}">${count} ${count === 1 ? "clue found" : "clues found"}</text>
  </g>`;
}

/**
 * Render an original, accessible inline SVG illustration for a K–8 Curiosity mission.
 * Returns a `raw(...)` HTML token safe for interpolation inside `html\`...\``.
 */
export function sceneIllustrationSVG(sceneArt, { title = "", mode = "", inspectedIds = [] } = {}) {
  const key = String(sceneArt || "").trim().toLowerCase();
  const spec = SCENES[key] || null;
  const desc = spec ? spec.alt : `Illustrated discovery scene${title ? `: ${title}` : ""}`;
  const label = title && spec ? `${title} — ${desc}` : desc;
  const body = spec ? spec.body({ title, mode }) : fallbackSceneBody(title);
  const badge = inspectedBadgeSVG(inspectedIds);

  return raw(
    `<svg class="cur-scene-svg" viewBox="0 0 640 320" width="640" height="320" style="background:white" role="img" aria-label="${esc(label)}" data-scene-art="${esc(key || "fallback")}">${body}${badge}</svg>`,
  );
}
