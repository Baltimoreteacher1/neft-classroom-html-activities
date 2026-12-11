// Future Language Lab — Living Language Worlds: the Sustainable City heat-island lab and the Lunar South Pole base.
// Same layering and motion rules as worlds-scenes-a.js: the static picture carries the meaning, CSS adds calm life.

import { FONT, frame, thermoGlyph, zone } from "./worlds-kit.js";

const windows = (x0, y0, cols, rows, lit) =>
  Array.from({ length: cols * rows }, (_, k) => {
    const x = x0 + (k % cols) * 30;
    const y = y0 + Math.floor(k / cols) * 34;
    return `<rect x="${x}" y="${y}" width="18" height="20" rx="3" fill="${lit ? "#e3f2ee" : "#cdd6da"}" stroke="#15324a" stroke-width="1.4"/>`;
  }).join("");

/** Sustainable city (6-8): cooling -> green and reflective roofs, street trees, breeze; runoff -> bioswale. */
export function citySVG(s) {
  const cool = s.on("cooling");
  const rain = s.on("runoff");
  const sky = `<defs><linearGradient id="flw-city-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${cool ? "#d3ede7" : "#f4d9bd"}"/><stop offset="100%" stop-color="#fafcff"/></linearGradient></defs>
    <rect width="680" height="360" rx="18" fill="url(#flw-city-sky)"/>
    <circle cx="612" cy="54" r="${cool ? 40 : 58}" fill="${cool ? "#fde18c" : "#f0b443"}" opacity="0.4"/>
    <circle cx="612" cy="54" r="26" fill="#f0b443" stroke="#15324a" stroke-width="2.4"/>
    <g fill="#d4dbda">
      <rect x="10" y="132" width="40" height="70"/><rect x="180" y="104" width="34" height="98"/><rect x="392" y="120" width="40" height="82"/>
      <rect x="580" y="112" width="44" height="90"/><rect x="630" y="140" width="40" height="62"/>
    </g>`;
  const roofs = (green) =>
    [
      [40, 120, 130],
      [440, 136, 130],
    ]
      .map(([x, y, w]) =>
        green
          ? `<rect x="${x - 4}" y="${y - 12}" width="${w + 8}" height="14" rx="5" fill="#2fa36c" stroke="#15324a" stroke-width="2"/><g fill="#2a7f56">${[18, 44, 70, 96, 118].map((dx) => `<circle cx="${x + dx}" cy="${y - 14}" r="7"/>`).join("")}</g>`
          : `<rect x="${x - 4}" y="${y - 12}" width="${w + 8}" height="14" rx="5" fill="#4b555e" stroke="#15324a" stroke-width="2"/>`,
      )
      .join("") +
    `<rect x="216" y="80" width="168" height="14" rx="5" fill="${green ? "#fafcff" : "#4b555e"}" stroke="${green ? "#0d7a74" : "#15324a"}" stroke-width="2"/>`;
  const buildings = `<rect x="40" y="120" width="130" height="144" rx="6" fill="#fafcff" stroke="#15324a" stroke-width="2.4"/>${windows(56, 136, 4, 3, cool)}
    <rect x="220" y="92" width="160" height="172" rx="6" fill="#f8f3ea" stroke="#15324a" stroke-width="2.4"/>${windows(240, 110, 5, 4, cool)}
    <rect x="440" y="136" width="130" height="128" rx="6" fill="#fafcff" stroke="#15324a" stroke-width="2.4"/>${windows(456, 152, 4, 3, cool)}
    <rect x="566" y="150" width="8" height="114" fill="#6c7d8a"/>`;
  const street = `<rect y="262" width="680" height="18" fill="#d9d3c7"/>
    <rect y="280" width="680" height="58" fill="${cool ? "#76838c" : "#3c454d"}"/>
    <line x1="0" y1="309" x2="680" y2="309" stroke="#faf6ee" stroke-width="3" stroke-dasharray="18 14"/>`;
  const shimmer = cool
    ? ""
    : `<g class="fl-amb fl-amb-shimmer" fill="none" stroke="#c85a38" stroke-width="2.4" stroke-linecap="round" opacity="0.55">${[
        96, 300, 520,
      ]
        .map(
          (x) =>
            `<path d="M${x} 276 q8 -8 0 -16 q-8 -8 0 -16 q8 -8 0 -16"/><path d="M${x + 22} 276 q8 -8 0 -16 q-8 -8 0 -16"/>`,
        )
        .join("")}</g>`;
  const trees = [196, 412, 610]
    .map((x, i) =>
      cool
        ? `<ellipse cx="${x + 10}" cy="296" rx="44" ry="10" fill="#15324a" opacity="0.18"/><rect x="${x - 4}" y="230" width="8" height="40" fill="#6b4730"/><circle cx="${x}" cy="222" r="${26 - i}" fill="${i % 2 ? "#2fa36c" : "#2a7f56"}" stroke="#15324a" stroke-width="2"/><circle cx="${x - 14}" cy="234" r="14" fill="#2fa36c"/>`
        : `<rect x="${x - 12}" y="262" width="24" height="8" rx="2" fill="#a59c8c" stroke="#15324a" stroke-width="1.6"/>`,
    )
    .join("");
  const breeze = cool
    ? `<g class="fl-amb fl-amb-drift" fill="none" stroke="#1fa6a2" stroke-width="3" stroke-linecap="round" opacity="0.7"><path d="M180 64 q40 -16 80 0 t80 0"/><path d="M400 40 q36 -14 72 0 t72 0"/></g>`
    : "";
  // Heat badge: the mission's own clue numbers (blocks without trees run 7-9°F hotter) — no invented readings.
  const badge = cool
    ? `<g><rect x="18" y="18" width="104" height="44" rx="22" fill="#e3f2ee" stroke="#0d7a74" stroke-width="2"/><g transform="translate(46 40)">${thermoGlyph(0.3, "#0d7a74")}</g><path d="M82 30 v18 m-8 -8 l8 8 l8 -8" stroke="#0d7a74" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`
    : `<g><rect x="18" y="18" width="130" height="44" rx="22" fill="#fafcff" stroke="#c85a38" stroke-width="2"/><g transform="translate(44 40)">${thermoGlyph(0.9, "#c85a38")}</g><text x="98" y="49" text-anchor="middle" font-family="${FONT}" font-size="30" font-weight="800" fill="#9c391c">+9°F</text></g>`;
  const coolZone = zone("cooling", `${roofs(cool)}${trees}${breeze}${badge}`, {
    grow: s.fresh("cooling"),
    i: 0,
    halo: [330, 180, 320, 120],
  });
  // Storm drain: idle the avenue floods; with runoff addressed a channel carries rain into a planted bioswale.
  const drain = rain
    ? `<path d="M636 298 V336" fill="none" stroke="#1fa6a2" stroke-width="6" stroke-linecap="round"/><path d="M628 326 l8 10 l8 -10" fill="none" stroke="#1fa6a2" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
       <path d="M0 338 H680 V342 A18 18 0 0 1 662 360 H18 A18 18 0 0 1 0 342 Z" fill="#7a5a3c"/>
       <rect x="0" y="338" width="680" height="7" fill="#1fa6a2" opacity="0.6"/>
       <g fill="#2fa36c">${[40, 110, 180, 250, 320, 390, 460, 530, 600].map((x) => `<path d="M${x} 340 l6 -18 l6 18 l6 -14 l4 14 z"/>`).join("")}</g>`
    : `<ellipse cx="560" cy="300" rx="92" ry="12" fill="#6f9fb0" opacity="0.75"/><path d="M0 338 H680 V342 A18 18 0 0 1 662 360 H18 A18 18 0 0 1 0 342 Z" fill="#cfc8bb"/>`;
  const grate = `<rect x="616" y="282" width="40" height="16" rx="3" fill="#2b343b" stroke="#15324a" stroke-width="2"/><g stroke="#8a989e" stroke-width="2">${[624, 632, 640, 648].map((x) => `<line x1="${x}" y1="284" x2="${x}" y2="296"/>`).join("")}</g>`;
  const rainZone = zone("runoff", `${drain}${grate}`, {
    grow: s.fresh("runoff"),
    i: 1,
    halo: [590, 314, 86, 40],
  });
  return frame("city", `${sky}${buildings}${street}${shimmer}${coolZone}${rainZone}`);
}

const STARS = [
  [40, 30],
  [96, 52],
  [168, 24],
  [214, 70],
  [262, 38],
  [318, 18],
  [352, 62],
  [410, 30],
  [462, 56],
  [512, 22],
  [560, 48],
  [606, 26],
  [648, 64],
  [30, 120],
  [196, 132],
  [300, 110],
  [444, 116],
  [520, 100],
  [636, 124],
  [380, 140],
];

/** Lunar habitat (6-8): power-water -> solar array, conduit and ice line into the dome; shielding -> regolith shell. */
export function lunarSVG(s) {
  const power = s.on("power-water");
  const shield = s.on("shielding");
  const sky = `<defs><linearGradient id="flw-lunar-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0b1d2e"/><stop offset="100%" stop-color="#1d3f5c"/></linearGradient></defs>
    <rect width="680" height="360" rx="18" fill="url(#flw-lunar-sky)"/>
    <g fill="#ffffff">${STARS.map(([x, y], i) => `<circle class="${i % 4 === 0 ? "fl-amb fl-amb-twinkle" : ""}" style="--i:${i % 5}" cx="${x}" cy="${y}" r="${i % 3 === 0 ? 2 : 1.3}" opacity="0.75"/>`).join("")}</g>
    <circle class="fl-amb fl-amb-glow" cx="112" cy="96" r="52" fill="#1fa6a2" opacity="0.18"/>
    <circle cx="112" cy="96" r="30" fill="#1f7fa0" stroke="#9fd3ca" stroke-width="2"/>
    <path d="M98 80 Q114 72 124 86 Q114 100 98 94 Z M116 104 q10 -4 14 4 q-6 8 -14 4 z" fill="#2fa36c"/>
    <path d="M0 206 Q120 172 240 198 T470 190 T680 196 L680 240 L0 240 Z" fill="#33506a"/>`;
  const ground = `<path d="M0 232 Q180 214 340 236 T680 226 L680 342 A18 18 0 0 1 662 360 H18 A18 18 0 0 1 0 342 Z" fill="#b7bfc6"/>
    <path d="M470 234 Q540 160 610 168 Q650 172 680 186 L680 236 Z" fill="#d7dde2" stroke="#8fa0ad" stroke-width="2"/>
    <g fill="#a3adb5">${[
      [520, 318, 26, 7],
      [610, 300, 18, 5],
      [250, 330, 20, 6],
    ]
      .map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`)
      .join("")}</g>
    <ellipse cx="140" cy="292" rx="104" ry="32" fill="#56697a" stroke="#3c556b" stroke-width="2"/>
    <ellipse cx="140" cy="296" rx="70" ry="18" fill="#41576a"/>
    <g fill="#e3f2ee">${[
      [104, 292],
      [136, 300],
      [170, 290],
      [150, 284],
    ]
      .map(([x, y]) => `<path d="M${x} ${y - 6} l5 6 l-5 6 l-5 -6 z"/>`)
      .join("")}</g>`;
  const dome = `<path d="M282 272 A78 72 0 0 1 438 272 Z" fill="#e9eef2" stroke="#15324a" stroke-width="3"/>
    <g fill="none" stroke="#9fb1bc" stroke-width="1.5"><path d="M300 272 A60 56 0 0 1 420 272"/><path d="M330 272 A30 40 0 0 1 390 272"/><line x1="360" y1="200" x2="360" y2="272"/></g>
    <g fill="${power ? "#fde18c" : "#33506a"}" stroke="#15324a" stroke-width="1.6"><rect x="314" y="246" width="18" height="14" rx="3"/><rect x="388" y="246" width="18" height="14" rx="3"/></g>
    <rect x="348" y="248" width="24" height="24" rx="4" fill="#15324a"/>`;
  const radiation = shield
    ? ""
    : `<g stroke="#f0b443" stroke-width="3" stroke-dasharray="8 7" stroke-linecap="round" opacity="0.85"><line x1="560" y1="20" x2="412" y2="214"/><line x1="600" y1="36" x2="432" y2="236"/><line x1="520" y1="14" x2="392" y2="204"/></g>`;
  const shell = shield
    ? `<path d="M262 272 A98 90 0 0 1 458 272 L438 272 A78 72 0 0 0 282 272 Z" fill="#9c9486" stroke="#15324a" stroke-width="2.4"/>
       <g fill="none" stroke="#7b7366" stroke-width="1.4">${[0.12, 0.3, 0.5, 0.7, 0.88]
         .map((t) => {
           const a = Math.PI * (1 - t);
           const x1 = 360 + 80 * Math.cos(a);
           const y1 = 272 - 74 * Math.sin(a);
           const x2 = 360 + 96 * Math.cos(a);
           const y2 = 272 - 88 * Math.sin(a);
           return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
         })
         .join("")}</g>
       <g><rect x="196" y="154" width="84" height="42" rx="21" fill="#fafcff" stroke="#15324a" stroke-width="2"/><text x="238" y="184" text-anchor="middle" font-family="${FONT}" font-size="30" font-weight="800" fill="#15324a">2 m</text></g>`
    : "";
  const shieldZone = zone("shielding", `${radiation}${shell}`, {
    grow: s.fresh("shielding"),
    i: 1,
    halo: [360, 236, 118, 72],
  });
  // Solar array on the sunlit rim, a power conduit and an ice-water line into the dome.
  const array = power
    ? `<line x1="596" y1="176" x2="596" y2="118" stroke="#8fa0ad" stroke-width="5"/>
       <g transform="translate(596 116)"><rect x="-74" y="-22" width="62" height="40" rx="4" fill="#1fa6a2" stroke="#fafcff" stroke-width="2"/><rect x="12" y="-22" width="62" height="40" rx="4" fill="#1fa6a2" stroke="#fafcff" stroke-width="2"/>
         <g stroke="#fafcff" stroke-width="1.4"><line x1="-43" y1="-22" x2="-43" y2="18"/><line x1="43" y1="-22" x2="43" y2="18"/><line x1="-74" y1="-2" x2="-12" y2="-2"/><line x1="12" y1="-2" x2="74" y2="-2"/></g>
         <circle r="6" fill="#f0b443" stroke="#15324a" stroke-width="1.6"/></g>
       <path d="M596 180 Q560 250 440 266" fill="none" stroke="#15324a" stroke-width="7" stroke-linecap="round"/>
       <path class="fl-amb fl-amb-flow" d="M596 180 Q560 250 440 266" fill="none" stroke="#fde18c" stroke-width="3" stroke-dasharray="6 12" stroke-linecap="round"/>
       <path d="M226 286 Q256 278 282 270" fill="none" stroke="#15324a" stroke-width="7" stroke-linecap="round"/>
       <path class="fl-amb fl-amb-flow" d="M226 286 Q256 278 282 270" fill="none" stroke="#9fd3ca" stroke-width="3" stroke-dasharray="5 9" stroke-linecap="round"/>
       <path d="M250 254 q6 -10 12 0 a6 6 0 1 1 -12 0 z" fill="#1fa6a2" stroke="#15324a" stroke-width="1.4"/>`
    : `<line x1="596" y1="176" x2="596" y2="146" stroke="#8fa0ad" stroke-width="5"/><rect x="580" y="128" width="32" height="22" rx="4" fill="#6c7d8a" stroke="#15324a" stroke-width="2"/>`;
  const powerZone = zone("power-water", array, {
    grow: s.fresh("power-water"),
    i: 0,
    halo: [560, 170, 104, 84],
  });
  return frame("lunar", `${sky}${ground}${shieldZone}${dome}${powerZone}`);
}
