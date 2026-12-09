// Future Language Lab — Living Language Worlds: the Community Garden and the Ocean Discovery Station dioramas.
// Layers: sky/atmosphere -> distant horizon -> midground -> foreground -> ambient life. Each concept the student's
// words triggered is drawn in its final state; `fl-amb` (ambient) and `fl-grow` (entrance) are CSS-only.

import {
  butterfly,
  fish,
  frame,
  neighbor,
  pill,
  SUN_GLYPH,
  thermoGlyph,
  zone,
} from "./worlds-kit.js";

/** Community garden (K-5): sunlight -> raised beds in the south clearing; accessibility -> a wide ramp. */
export function gardenSVG(s) {
  const sun = s.on("sunlight");
  const ramp = s.on("accessibility");
  const sky = `<defs>
      <linearGradient id="flw-garden-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${sun ? "#cdeee8" : "#d9e6ea"}"/><stop offset="100%" stop-color="#fffcf5"/>
      </linearGradient>
      <linearGradient id="flw-garden-lawn" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#bfe0bd"/><stop offset="100%" stop-color="#97c99b"/>
      </linearGradient>
    </defs>
    <rect width="680" height="360" rx="18" fill="url(#flw-garden-sky)"/>
    <circle cx="604" cy="58" r="${sun ? 52 : 40}" fill="#fde18c" opacity="0.45"/>
    <circle cx="604" cy="58" r="26" fill="#f0b443" stroke="#15324a" stroke-width="2.5"/>
    <g class="fl-amb fl-amb-drift" style="--i:0"><path d="M214 58 h58 a13 13 0 0 0 0-26 a17 17 0 0 0-32-6 a13 13 0 0 0-26 8 a12 12 0 0 0 0 24 z" fill="#ffffff" opacity="0.85"/></g>
    <g class="fl-amb fl-amb-drift" style="--i:3"><path d="M404 40 h44 a10 10 0 0 0 0-20 a13 13 0 0 0-24-4 a10 10 0 0 0-20 6 a9 9 0 0 0 0 18 z" fill="#ffffff" opacity="0.7"/></g>`;
  // Distant rowhouses and trees on the horizon.
  const horizon = `<g fill="#cfe0da">
      <rect x="226" y="112" width="44" height="54" rx="3"/><polygon points="226,112 248,96 270,112"/>
      <rect x="276" y="122" width="38" height="44" rx="3"/><rect x="318" y="106" width="50" height="60" rx="3"/>
      <circle cx="392" cy="140" r="20"/><circle cx="420" cy="132" r="24"/><circle cx="452" cy="144" r="18"/>
      <rect x="560" y="124" width="46" height="42" rx="3"/><circle cx="632" cy="140" r="22"/>
    </g>`;
  const ground = `<path d="M0 164 Q220 152 440 162 T680 158 L680 360 L0 360 Z" fill="url(#flw-garden-lawn)"/>`;
  // North wall: tall brick building and its cool shadow (only 2 hours of sun).
  const wall = `<polygon points="30,232 200,232 262,290 30,290" fill="#15324a" opacity="0.14"/>
    <rect x="30" y="74" width="170" height="160" rx="6" fill="#b9694a" stroke="#15324a" stroke-width="2.6"/>
    <g stroke="#9a5338" stroke-width="1.4" opacity="0.6">${[96, 118, 140, 162, 184, 206].map((y) => `<line x1="32" y1="${y}" x2="198" y2="${y}"/>`).join("")}</g>
    <rect x="24" y="66" width="182" height="14" rx="4" fill="#7f4430" stroke="#15324a" stroke-width="2.4"/>
    <g fill="#e3f2ee" stroke="#15324a" stroke-width="2">${[50, 98, 146].map((x) => `<rect x="${x}" y="100" width="32" height="38" rx="4"/>`).join("")}</g>
    <rect x="96" y="176" width="38" height="58" rx="4" fill="#15324a"/>
    ${pill(115, 262, "2 h", { icon: SUN_GLYPH, fill: "#fffcf5" })}`;
  const plot = `<ellipse cx="500" cy="238" rx="150" ry="56" fill="${sun ? "#b5dfb6" : "#d2e7cf"}" stroke="${sun ? "#2a7f56" : "#6c9186"}" stroke-width="2.6" stroke-dasharray="${sun ? "0" : "9 7"}"/>`;
  const beds = sun
    ? `<g class="fl-amb fl-amb-glow" style="--i:1"><polygon points="580,80 612,82 560,226 470,226" fill="#fde18c" opacity="0.32"/><polygon points="560,74 590,72 452,214 400,214" fill="#fde18c" opacity="0.22"/></g>
       ${[400, 510]
         .map(
           (
             x,
             i,
           ) => `<g><rect x="${x}" y="212" width="94" height="44" rx="7" fill="#8b5a3c" stroke="#15324a" stroke-width="2.4"/><rect x="${x + 6}" y="218" width="82" height="30" rx="4" fill="#5e3d28"/>
         <circle cx="${x + 20}" cy="212" r="13" fill="#2a7f56"/><circle cx="${x + 46}" cy="204" r="16" fill="#2fa36c"/><circle cx="${x + 72}" cy="211" r="12" fill="#2a7f56"/>
         <circle cx="${x + 22}" cy="205" r="5" fill="${i ? "#ffffff" : "#fde18c"}" stroke="#15324a" stroke-width="1.2"/><circle cx="${x + 46}" cy="196" r="5.5" fill="#f0b443" stroke="#15324a" stroke-width="1.2"/><circle cx="${x + 70}" cy="205" r="5" fill="#c85a38" stroke="#15324a" stroke-width="1.2"/></g>`,
         )
         .join("")}
       ${butterfly(462, 176, "#f0b443", 0)}${butterfly(640, 250, "#c85a38", 2)}`
    : `<g stroke="#6c9186" stroke-width="3" stroke-linecap="round"><line x1="420" y1="228" x2="420" y2="248"/><line x1="580" y1="228" x2="580" y2="248"/><line x1="500" y1="270" x2="500" y2="286"/></g>`;
  const sunZone = zone(
    "sunlight",
    `${plot}${beds}${pill(606, 186, "7 h", { icon: SUN_GLYPH, fill: sun ? "#e3f2ee" : "#fffcf5", stroke: sun ? "#0d7a74" : "#15324a" })}`,
    {
      grow: s.fresh("sunlight"),
      i: 0,
      halo: [500, 238, 164, 70],
    },
  );
  // Sidewalk, the curb step in front of the clearing, and (when triggered) a wide ramp with neighbors using it.
  const walk = `<rect y="308" width="680" height="52" fill="#e6dfd1"/><line x1="0" y1="308" x2="680" y2="308" stroke="#bfb5a3" stroke-width="3"/>
    <g stroke="#cfc6b4" stroke-width="2">${[90, 200, 310, 420, 530, 640].map((x) => `<line x1="${x}" y1="312" x2="${x - 10}" y2="360"/>`).join("")}</g>`;
  const curb = ramp
    ? `<path d="M226 336 L364 290 L402 290 L402 304 L268 348 Z" fill="#faf6ee" stroke="#15324a" stroke-width="2.6" stroke-linejoin="round"/>
       <line x1="250" y1="334" x2="388" y2="292" stroke="#0d7a74" stroke-width="3.5" stroke-dasharray="9 7" stroke-linecap="round"/>
       ${neighbor(196, 344, { wheel: true })}${neighbor(152, 346, { wagon: true, color: "#0d7a74" })}`
    : `<rect x="300" y="286" width="110" height="24" rx="3" fill="#a59c8c" stroke="#15324a" stroke-width="2.4"/>
       <g stroke="#c85a38" stroke-width="4">${[312, 334, 356, 378, 398].map((x) => `<line x1="${x}" y1="290" x2="${x + 6}" y2="306"/>`).join("")}</g>`;
  const rampZone = zone("accessibility", curb, {
    grow: s.fresh("accessibility"),
    i: 1,
    halo: [320, 314, 120, 40],
  });
  const tufts = `<g fill="#2a7f56" opacity="0.6">${[24, 250, 668].map((x) => `<path d="M${x} 306 l4 -14 l4 14 l4 -10 l2 10 z"/>`).join("")}</g>`;
  return frame("garden", `${sky}${horizon}${ground}${wall}${sunZone}${walk}${rampZone}${tufts}`);
}

/** Ocean discovery station (K-5): sensor -> buoy + seafloor pod with sonar rings; protect -> coral blooms + no-anchor zone. */
export function oceanSVG(s) {
  const sensor = s.on("sensor");
  const safe = s.on("protect");
  const atmos = `<defs>
      <linearGradient id="flw-ocean-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e3f2ee"/><stop offset="100%" stop-color="#fffcf5"/></linearGradient>
      <linearGradient id="flw-ocean-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1f8f96"/><stop offset="55%" stop-color="#11566b"/><stop offset="100%" stop-color="#0b3145"/></linearGradient>
    </defs>
    <rect width="680" height="360" rx="18" fill="url(#flw-ocean-water)"/>
    <path d="M18 0 H662 A18 18 0 0 1 680 18 V84 H0 V18 A18 18 0 0 1 18 0 Z" fill="url(#flw-ocean-sky)"/>
    <circle cx="420" cy="36" r="18" fill="#fde18c" stroke="#e0a83a" stroke-width="2"/>
    <path d="M552 84 Q590 50 628 60 Q656 66 680 84 Z" fill="#6f9a86"/><path d="M600 84 Q630 64 680 72 V84 Z" fill="#2a7f56" opacity="0.7"/>`;
  const surface = `<g class="fl-amb fl-amb-wave"><path d="M-20 82 Q40 72 100 82 T220 82 T340 82 T460 82 T580 82 T700 82 L700 98 L-20 98 Z" fill="#2aa3a8" opacity="0.85"/></g>
    <g class="fl-amb fl-amb-glow" style="--i:2"><polygon points="460,96 540,96 450,300 350,300" fill="#ffffff" opacity="0.07"/><polygon points="200,96 250,96 190,300 120,300" fill="#ffffff" opacity="0.06"/></g>`;
  // Research boat: idle it is anchored right over the reef; protected it moors outside a float line.
  const boatX = safe ? 40 : 250;
  const boat = `<g transform="translate(${boatX} 44)">
      <rect x="28" y="6" width="54" height="26" rx="5" fill="#faf6ee" stroke="#15324a" stroke-width="2.4"/>
      <rect x="38" y="12" width="14" height="11" rx="2" fill="#9fd3ca"/><rect x="58" y="12" width="14" height="11" rx="2" fill="#9fd3ca"/>
      <path d="M0 32 L118 32 L102 52 L16 52 Z" fill="#f0b443" stroke="#15324a" stroke-width="2.4" stroke-linejoin="round"/>
    </g>
    ${safe ? "" : `<line x1="${boatX + 96}" y1="94" x2="${boatX + 96}" y2="268" stroke="#d9e3e6" stroke-width="2" stroke-dasharray="5 5"/><path d="M${boatX + 86} 268 q10 14 20 0 M${boatX + 96} 256 v16" stroke="#d9e3e6" stroke-width="3" fill="none"/>`}`;
  const floats = safe
    ? `<line x1="214" y1="86" x2="500" y2="86" stroke="#fffcf5" stroke-width="2" stroke-dasharray="6 5"/>${[214, 286, 358, 430, 500].map((x) => `<circle cx="${x}" cy="86" r="7" fill="#fffcf5" stroke="#c85a38" stroke-width="3"/>`).join("")}`
    : "";
  const sand = `<path d="M0 298 Q170 276 340 298 T680 288 L680 342 A18 18 0 0 1 662 360 H18 A18 18 0 0 1 0 342 Z" fill="#e7d1a5"/>
    <g fill="#d3b986">${[60, 160, 520, 610].map((x, i) => `<ellipse cx="${x}" cy="${322 + (i % 2) * 14}" rx="10" ry="4"/>`).join("")}</g>`;
  const coralFill = safe
    ? ["#c85a38", "#f0b443", "#2fa36c", "#f0b443"]
    : ["#ece7dc", "#f4f0e8", "#e4e0d6", "#efebe3"];
  const reef = `<g stroke="#15324a" stroke-width="2">
      <path d="M200 298 C190 250 218 228 230 256 C242 216 276 232 262 298 Z" fill="${coralFill[0]}"/>
      <path d="M288 300 C282 252 312 232 322 264 C336 226 366 244 350 300 Z" fill="${coralFill[1]}"/>
      <path d="M380 298 C376 258 404 244 414 268 C426 238 454 254 442 298 Z" fill="${coralFill[2]}"/>
      <path d="M454 300 q-8 -34 6 -40 q10 -6 12 10 q4 -22 16 -14 q10 8 -4 44 Z" fill="${coralFill[3]}"/>
    </g>
    ${safe ? `<g fill="#fde18c">${[224, 312, 404, 470].map((x, i) => `<circle cx="${x}" cy="${262 + (i % 2) * 8}" r="4" stroke="#15324a" stroke-width="1"/>`).join("")}</g>` : ""}`;
  const school = safe
    ? `${fish(520, 200, "#fde18c", 1, "fl-amb fl-amb-swim", 0)}${fish(566, 228, "#c85a38", 0.85, "fl-amb fl-amb-swim", 1)}${fish(150, 210, "#f0b443", 0.9, "fl-amb fl-amb-swim", 2)}${fish(330, 190, "#9fd3ca", 0.8, "fl-amb fl-amb-swim", 3)}${fish(250, 150, "#fde18c", 0.7, "fl-amb fl-amb-swim", 4)}`
    : fish(560, 236, "#8aa9ad", 0.8, "fl-amb fl-amb-swim", 0);
  const protectZone = zone("protect", `${reef}${school}${floats}`, {
    grow: s.fresh("protect"),
    i: 1,
    halo: [330, 268, 160, 56],
  });
  // Sensor buoy at the surface; when triggered it is tethered to a seafloor pod that pings teal sonar rings.
  const buoy = sensor
    ? `<line x1="600" y1="96" x2="600" y2="292" stroke="#fde18c" stroke-width="2.5" stroke-dasharray="6 4"/>
       <g class="fl-amb fl-amb-ping"><circle cx="600" cy="292" r="22" fill="none" stroke="#1fa6a2" stroke-width="3" opacity="0.85"/><circle cx="600" cy="292" r="38" fill="none" stroke="#1fa6a2" stroke-width="2.5" opacity="0.55"/><circle cx="600" cy="292" r="54" fill="none" stroke="#1fa6a2" stroke-width="2" opacity="0.3"/></g>
       <rect x="588" y="282" width="24" height="18" rx="5" fill="#0d7a74" stroke="#ffffff" stroke-width="2"/>
       <g transform="translate(600 74)"><path d="M-16 8 L16 8 L10 24 L-10 24 Z" fill="#c85a38" stroke="#15324a" stroke-width="2"/><rect x="-12" y="-14" width="24" height="22" rx="6" fill="#f0b443" stroke="#15324a" stroke-width="2"/><g transform="translate(0 -2) scale(0.55)">${thermoGlyph(0.7, "#c85a38")}</g><line x1="0" y1="-14" x2="0" y2="-26" stroke="#15324a" stroke-width="2"/><circle cy="-28" r="4" fill="#1fa6a2"/></g>`
    : `<g transform="translate(600 80)" opacity="0.75"><path d="M-14 8 L14 8 L9 20 L-9 20 Z" fill="#8a989e" stroke="#15324a" stroke-width="2"/><rect x="-10" y="-8" width="20" height="16" rx="5" fill="#b9c3c7" stroke="#15324a" stroke-width="2"/></g>`;
  const sensorZone = zone("sensor", buoy, {
    grow: s.fresh("sensor"),
    i: 0,
    halo: sensor ? [600, 190, 62, 126] : [600, 84, 34, 30],
  });
  const life = `<g class="fl-amb fl-amb-rise">${[
    [96, 250],
    [104, 226],
    [470, 236],
    [478, 212],
  ]
    .map(
      ([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="4" fill="none" stroke="#e3f2ee" stroke-width="1.6" opacity="0.7"/>`,
    )
    .join("")}</g>
    <g class="fl-amb fl-amb-sway" fill="#2a7f56">${[40, 70, 118, 640].map((x) => `<path d="M${x} 318 q-8 -30 4 -58 q-2 30 6 58 z"/>`).join("")}</g>`;
  return frame("ocean", `${atmos}${surface}${sand}${protectZone}${boat}${sensorZone}${life}`);
}
