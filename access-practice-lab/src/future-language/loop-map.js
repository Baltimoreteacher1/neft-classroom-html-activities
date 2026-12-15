// The map of Port Linden: one original SVG that shows what a heat plan pays for. Every mark is a state a learner chose
// (a lit site, a running shuttle, a white roof, a tree), and the same facts are always in the text beside it.
// Pure string builder. `scene` is plain data, so the quick mission and the council share one drawing.

import { esc, raw } from "../util.js";

const C = {
  navy: "#17324d",
  navy2: "#2c4a66",
  teal: "#1fa6a2",
  tealDeep: "#0c6f6c",
  paper: "#f7f4ec",
  stone: "#e6dfcf",
  stone2: "#d3cab6",
  amber: "#f2c15b",
  heat: "#e9a13b",
  brick: "#c9825a",
  dark: "#51606e",
  leaf: "#3c8f74",
  leaf2: "#2b6f5c",
};
const at = (x, y, inner, cls = "") => `<g transform="translate(${x} ${y})"${cls ? ` class="${cls}"` : ""}>${inner}</g>`;

/** A flat-roofed building in oblique view. (x, y) is the front top-left corner. */
function building(x, y, w, h, { d = 12, wall = C.stone, roof = C.dark, cool = false, windows = 0, i = 0 } = {}) {
  const top = `M0 0H${w}L${w + d} ${-d}H${d}Z`;
  const side = `M${w} 0L${w + d} ${-d}V${h - d}L${w} ${h}Z`;
  const panes = Array.from({ length: windows }, (_, n) => {
    const gap = w / windows;
    return `<rect x="${(gap * n + gap / 2 - 2.5).toFixed(1)}" y="${h > 24 ? 7 : 6}" width="5" height="7" fill="${C.navy2}"/>`;
  }).join("");
  return at(
    x,
    y,
    `<path d="M0 0H${w}V${h}H0Z" fill="${wall}"/><path d="${side}" fill="${C.navy}" opacity=".34"/><path d="${side}" fill="${wall}" opacity=".35"/>${panes}<path d="${top}" fill="${cool ? "#ffffff" : roof}"/>${
      cool
        ? `<path class="flm-cool" style="--i:${i}" d="${top}M${d + 3} ${-d / 2}H${w - 4}" fill="none" stroke="${C.teal}" stroke-width="2"/>`
        : ""
    }`,
  );
}

// Homes by neighborhood: [x, y, width, height, windows]. Eastside comes first, one block of three after another.
const HOMES = {
  kiln: [[508, 150, 26, 24, 2], [550, 146, 24, 28, 2], [590, 152, 30, 22, 2]],
  depot: [[560, 236, 28, 24, 2], [604, 230, 24, 30, 2], [644, 238, 26, 22, 2]],
  mercer: [[508, 322, 30, 22, 2], [554, 316, 24, 28, 2], [594, 324, 28, 20, 2]],
  rest: [[74, 116, 30, 20, 2], [128, 96, 28, 20, 2], [180, 122, 26, 18, 2], [318, 116, 24, 34, 2], [356, 122, 28, 28, 2], [352, 338, 28, 22, 2], [396, 344, 26, 20, 2]],
};
const EAST = [...HOMES.kiln, ...HOMES.depot, ...HOMES.mercer];
const ALL_HOMES = [...EAST, ...HOMES.rest];
// Cool roofs across the city: take turns between neighborhoods. Hottest first: one unit covers one Eastside block.
const SPREAD = [9, 0, 12, 3, 14, 10, 6, 13, 1, 15, 11, 4, 7, 2, 5, 8];

// Planting spots: the first ten line the three Eastside blocks.
const SPOTS = [
  [494, 196], [536, 200], [578, 198], [624, 196], [550, 282], [594, 284], [640, 282], [500, 366], [546, 368], [590, 366],
  [330, 180], [392, 176], [336, 384], [438, 372], [420, 130], [304, 330], [452, 350], [282, 150], [404, 320], [232, 160],
];
const TREE_SPREAD = [10, 0, 12, 4, 14, 7, 11, 2, 13, 5, 15, 8, 16, 1, 17, 6, 18, 3, 19, 9];

function tree(x, y, grown, i) {
  return at(
    x,
    y,
    grown
      ? `<ellipse cx="3" cy="3" rx="17" ry="5" fill="${C.navy}" opacity=".16"/><path d="M0 2V-12" stroke="${C.navy}" stroke-width="3"/><circle cx="0" cy="-20" r="14" fill="${C.leaf}"/><path d="M-13 -17A14 14 0 0 0 12 -13A16 16 0 0 1 -13 -17Z" fill="${C.leaf2}"/>`
      : `<path d="M0 2V-10" stroke="${C.navy}" stroke-width="2"/><circle cx="0" cy="-12" r="5.5" fill="${C.leaf}"/>`,
    `flm-tree" style="--i:${i}`,
  );
}

const bus = (x, y, i = 0) =>
  at(
    x,
    y,
    `<rect x="-17" y="-18" width="34" height="17" rx="4" fill="${C.teal}" stroke="${C.navy}" stroke-width="2"/><path d="M-12 -14h6v6h-6zM-3 -14h6v6h-6zM6 -14h6v6H6z" fill="${C.paper}"/><circle cx="-9" cy="0" r="3.6" fill="${C.navy}"/><circle cx="9" cy="0" r="3.6" fill="${C.navy}"/>`,
    `flm-bus" style="--i:${i}`,
  );

/** Ms. Whitfield: wide hat, amber dress, cane. `happy` raises her free arm. */
const ada = (x, y, cls) =>
  at(
    x,
    y,
    `<ellipse cx="1" cy="1" rx="12" ry="3.5" fill="${C.navy}" opacity=".2"/><path d="M-4 0V-8M4 0V-8" stroke="${C.navy}" stroke-width="3"/><path d="M-9 -7L-4 -25H4L9 -7Z" fill="${C.amber}" stroke="${C.navy}" stroke-width="2" stroke-linejoin="round"/><path d="M5 -21L12 -13V0" fill="none" stroke="${C.navy}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>${
      cls.includes("is-cool")
        ? `<path d="M-5 -21L-13 -31" stroke="#8a5638" stroke-width="3" stroke-linecap="round"/>`
        : `<path d="M-5 -21L-10 -12" stroke="#8a5638" stroke-width="3" stroke-linecap="round"/>`
    }<circle cx="0" cy="-30" r="5.6" fill="#8a5638"/><path d="M-11 -33Q0 -38 11 -33Q6 -42 0 -42Q-6 -42 -11 -33Z" fill="${C.paper}" stroke="${C.navy}" stroke-width="2" stroke-linejoin="round"/>`,
    `flm-ada ${cls}`,
  );

/** A public building. Lit teal when it is open day and night. */
function site(x, y, kind, open) {
  const glow = open ? `<circle class="flm-glow" cx="38" cy="14" r="58" fill="${C.teal}" opacity=".2"/>` : "";
  const wall = open ? "#dff1ee" : C.stone;
  const pane = open ? C.amber : C.navy2;
  const body =
    kind === "library"
      ? `<path d="M0 8L38 -14L76 8Z" fill="${open ? C.teal : C.navy2}"/><rect x="4" y="8" width="68" height="34" fill="${wall}"/>${[10, 25, 40, 55].map((cx) => `<rect x="${cx}" y="12" width="6" height="28" fill="${C.paper}" stroke="${C.navy}" stroke-width="1.4"/>`).join("")}<rect x="33.500" y="22" width="5" height="20" fill="${pane}"/><path d="M0 42H76V47H0Z" fill="${C.navy}"/>`
      : `<path d="M0 8Q38 -16 76 8Z" fill="${open ? C.teal : C.navy2}"/><rect x="0" y="8" width="76" height="32" fill="${wall}"/><path d="M8 15h12v9H8zM26 15h12v9H26zM56 15h12v9H56z" fill="${pane}"/><rect x="42" y="20" width="11" height="20" fill="${C.navy}"/><path d="M0 40H76V44H0Z" fill="${C.navy}"/>`;
  return at(x, y, glow + body, open ? "flm-site is-open" : "flm-site");
}

const label = (x, y, text, cls = "", anchor = "middle") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" class="flm-label ${cls}">${esc(text)}</text>`;

function chip(x, y, text, tone) {
  const w = Math.max(44, text.length * 7.6 + 18);
  return at(
    x,
    y,
    // The inner group carries the size change for small maps (CSS scale), so the chip grows around its own middle.
    `<g class="flm-chip is-${tone}"><rect x="${-w / 2}" y="-14" width="${w}" height="24" rx="12"/><text y="3" text-anchor="middle">${esc(text)}</text></g>`,
  );
}

const ROAD = "M292 262C352 284 400 222 452 218S556 218 640 214";

/**
 * The map. `scene`:
 *   open: ["library" | "ferry" | "gym"], rides: 0..n, roofs: units, trees: units, hot: bool (hottest blocks first),
 *   equity: bool (the three blocks are named and marked 105°F), ada: "home" | "library" | "gym", grown: bool (five years on)
 * `I` gives the language; `alt` is the plain-text state of the map.
 */
export function cityMapHTML(I, scene, { alt = "", id = "m", animate = false } = {}) {
  const s = { open: [], rides: 0, roofs: 0, trees: 0, hot: false, equity: false, ada: "home", grown: false, ...scene };
  const cool = new Set(
    s.hot
      ? ALL_HOMES.map((_, i) => i).slice(0, Math.min(s.roofs, 3) * 3 + Math.max(0, s.roofs - 3))
      : SPREAD.slice(0, Math.ceil(s.roofs * 1.6)),
  );
  const order = s.hot ? SPOTS.map((_, i) => i) : TREE_SPREAD;
  const planted = order.slice(0, s.trees * 2);
  const homes = ALL_HOMES.map(([x, y, w, h, windows], i) =>
    building(x, y, w, h, { windows, cool: cool.has(i), i, wall: i < EAST.length ? "#e2b596" : C.stone }),
  );
  const buses = [[516, 216], [392, 246], [452, 218], [338, 268]].slice(0, Math.min(s.rides, 4));
  const spot = { home: [486, 186], library: [306, 262], gym: [484, 290] }[s.ada] || [486, 186];
  const eastHeat = s.hot && s.roofs + s.trees > 0 ? 0.26 : 0.42;
  const svg = `<svg class="flm${animate ? " is-moving" : ""}" viewBox="0 0 720 450" role="img" aria-label="${esc(alt)}" focusable="false">
    <defs>
      <pattern id="${id}-sea" width="26" height="12" patternUnits="userSpaceOnUse"><path d="M0 6Q6.500 1 13 6T26 6" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="1.5"/></pattern>
      <pattern id="${id}-heat" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V9" stroke="${C.heat}" stroke-width="3"/></pattern>
      <clipPath id="${id}-clip"><rect width="720" height="450" rx="18"/></clipPath>
    </defs>
    <g clip-path="url(#${id}-clip)">
      <rect width="720" height="450" fill="${C.paper}"/>
      <path d="M0 0H300Q290 60 226 88T96 168T0 186Z" fill="#dbe7d6"/>
      <path d="M0 300C70 286 120 322 190 352S330 420 372 450H0Z" fill="${C.navy}"/><path d="M0 300C70 286 120 322 190 352S330 420 372 450H0Z" fill="url(#${id}-sea)"/>
      <path d="M0 292C70 278 124 314 196 344S338 412 384 450" fill="none" stroke="${C.stone2}" stroke-width="8"/>
      <path d="M150 340L122 378M170 346L142 384" stroke="${C.stone}" stroke-width="5"/>${at(236, 424, `<path d="M-16 0H16L10 9H-10Z" fill="${C.amber}"/><path d="M0 -3V-28L14 -5ZM-3 -5V-22L-13 -5Z" fill="${C.paper}"/>`)}
      <g fill="${C.stone}" opacity=".55"><path d="M306 168H398L410 156H318ZM64 154H162L174 142H76ZM340 378H436L448 366H352Z"/></g>
      <g class="flm-sun"><circle cx="672" cy="48" r="27" fill="${C.amber}"/><path d="M672 12V-4M634 48H612M645 21L632 8M645 75L630 90M672 84V102M700 75L716 91" stroke="${C.amber}" stroke-width="7" stroke-linecap="round"/></g>
      <path class="flm-heat" d="M470 130Q560 92 660 130Q712 190 692 300Q650 392 560 388Q470 384 468 300Q456 200 470 130Z" fill="url(#${id}-heat)" opacity="${eastHeat}"/>
      <path d="M484 140Q566 108 648 140Q694 196 676 292Q640 372 560 372Q486 368 484 294Q472 204 484 140Z" fill="${C.amber}" opacity="${eastHeat - 0.08}"/>
      <g fill="none" stroke="${C.stone2}" stroke-width="15" stroke-linecap="round"><path d="${ROAD}"/><path d="M462 222C456 270 452 330 474 384H650M462 222C440 150 420 110 408 64M292 262C240 250 160 190 96 160M528 300H676"/></g>
      ${
        s.rides
          ? `<path class="flm-route" d="${ROAD}" fill="none" stroke="${C.tealDeep}" stroke-width="5" stroke-linecap="round"/>`
          : s.ada === "gym"
            ? `<path class="flm-walk" d="M500 206C478 220 470 244 474 274" fill="none" stroke="${C.tealDeep}" stroke-width="3.500" stroke-dasharray="2 9" stroke-linecap="round"/>`
            : `<path class="flm-walk" d="M484 200C462 210 436 186 424 140" fill="none" stroke="${C.navy}" stroke-width="3.500" stroke-dasharray="2 9" stroke-linecap="round"/>`
      }
      ${[[40, 72], [64, 92], [32, 124], [108, 62], [156, 58], [208, 66], [222, 104]].map(([x, y], i) => tree(x, y, true, i)).join("").replaceAll("flm-tree", "flm-old")}
      ${homes.slice(9, 14).join("")}${homes.slice(0, 3).join("")}
      ${site(216, 206, "library", s.open.includes("library"))}
      ${homes.slice(3, 6).join("")}
      ${site(392, 250, "gym", s.open.includes("gym"))}
      ${homes.slice(6, 9).join("")}${homes.slice(14).join("")}
      ${site(222, 316, "ferry", s.open.includes("ferry"))}
      ${planted.map((n, i) => tree(...SPOTS[n], s.grown, i)).join("")}
      ${s.rides || s.ada === "gym" ? "" : at(418, 134, `<path d="M0 4V-18" stroke="${C.navy}" stroke-width="3"/><rect x="-9" y="-32" width="18" height="15" rx="3" fill="${C.navy}"/><path d="M-5 -28h10v5H-5z" fill="${C.paper}"/>`)}
      ${buses.map(([x, y], i) => bus(x, y, i)).join("")}
      ${ada(...spot, s.ada === "home" ? "" : `is-cool is-${s.ada}`)}
      ${label(112, 30, "Hillcrest", "is-place")}${label(300, 96, "Midtown", "is-place")}${label(100, 424, "Harbor Point", "is-place is-sea")}
      ${label(572, 112, s.equity ? "Kiln Row" : "Eastside", "is-place is-east")}
      ${s.equity ? `${label(626, 304, "Depot St.", "is-street")}${label(560, 398, "Mercer Ct.", "is-street")}${[[666, 132], [686, 218], [668, 352]].map(([x, y]) => chip(x - 10, y, "105°F", "hot")).join("")}` : `${label(548, 194, "Kiln Row", "is-street")}${chip(664, 116, "101°F", "hot")}`}
      ${chip(254, 182, s.open.includes("library") ? I.S("Open all night", "Abierta de noche") : I.S("Closes at 6", "Cierra a las 6"), s.open.includes("library") ? "open" : "shut")}
      ${s.open.includes("ferry") ? chip(262, 380, I.S("Ferry Hall open", "Ferry Hall abierto"), "open") : ""}${s.open.includes("gym") ? chip(430, 316, I.S("Gym open", "Gimnasio abierto"), "open") : ""}
      ${s.rides || s.ada === "gym" ? "" : chip(432, 66, I.S("Bus: 22 min walk", "Parada: 22 min a pie"), "shut")}
    </g>
  </svg>`;
  return raw(svg);
}

/** Council plan -> scene. `later` draws the same plan five years on: one-summer services have ended, trees have grown. */
export function councilScene(env, { equity = false, later = false } = {}) {
  const open = [env.centers >= 1 && "library", env.centers >= 3 && "ferry", env.centers >= 5 && "gym"].filter(Boolean);
  return {
    open: later ? [] : open,
    rides: later ? 0 : env.rides,
    roofs: env.roofs,
    trees: env.trees,
    hot: env.target === "hot",
    equity,
    grown: later,
    ada: later || !env.reached ? "home" : env.centers >= 5 ? "gym" : "library",
  };
}

/** Quick mission plan -> scene. */
export const quickScene = (env) => ({
  open: env.seats ? ["library"] : [],
  rides: env.shuttle ? 2 : 0,
  trees: env.shade ? 5 : 0,
  hot: Boolean(env.shade),
  ada: env.shuttle ? "library" : "home",
});
