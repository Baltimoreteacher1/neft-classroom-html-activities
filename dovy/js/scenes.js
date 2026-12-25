// Backgrounds (400x260 panels, ground near y=230) and props.
import { CHARACTERS, INK, line } from "./art.js";

// Backdrops run from x -120 to 520 and y -90 to 260 so wide and splash panels have somewhere to go.
const FULL = `x="-120" y="-90" width="640" height="350"`;
const sky = (top, bottom) => {
  const id = `sky${top.slice(1)}${bottom.slice(1)}`;
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="${top}"/><stop offset=".85" stop-color="${bottom}"/></linearGradient><rect ${FULL} fill="url(#${id})"/>`;
};
const wall = (c) => `<rect ${FULL} fill="${c}"/>`;
const ground = (c, y = 200) => `<path d="M-124 ${y} Q200 ${y - 12} 524 ${y} V264 H-124 Z" fill="${c}" ${line}/>`;
const sun = (x, y, c = "#ffd23f") => `<circle cx="${x}" cy="${y}" r="26" fill="${c}" ${line}/>`;
const moon = (x, y) =>
  `<path d="M${x} ${y - 24} a24 24 0 1 0 22 34 a19 19 0 1 1 -22 -34 Z" fill="#fff2b8" ${line}/>`;
const stars = () =>
  [[30, 30], [90, 60], [150, 24], [228, 48], [290, 20], [370, 70], [330, 40], [56, 90]]
    .map(([x, y]) => `<path d="M${x} ${y - 7} l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#fff6c9"/>`)
    .join("");
const palm = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-6 0 Q-12 -55 2 -108 L14 -106 Q4 -52 8 0 Z" fill="#9b6a3d" ${line}/>
  <g fill="#1f9d63" ${line}><path d="M8 -108 q-38 -26 -62 8 q34 -16 62 -2"/><path d="M8 -108 q40 -28 62 10 q-34 -18 -62 -4"/>
  <path d="M8 -108 q-10 -46 -44 -44 q28 16 40 48"/><path d="M8 -108 q14 -46 48 -40 q-30 14 -42 44"/></g></g>`;
const house = (x, c, roof) => `<g ${line}><rect x="${x}" y="126" width="92" height="76" fill="${c}"/>
  <path d="M${x - 10} 128 L${x + 46} 88 L${x + 102} 128 Z" fill="${roof}"/>
  <rect x="${x + 12}" y="142" width="24" height="24" fill="#ffd36a"/><rect x="${x + 56}" y="154" width="22" height="48" fill="#8a5a3c"/></g>`;
const shelf = (x, y) => {
  const books = ["#d8323c", "#2f66e8", "#2fb56b", "#ffc531", "#7b3fa0", "#f07a2b"]
    .map((c, i) => `<rect x="${x + 6 + i * 15}" y="${y + (i % 3) * 3}" width="13" height="${36 - (i % 3) * 3}" fill="${c}" ${line}/>`)
    .join("");
  return `${books}<rect x="${x}" y="${y + 36}" width="102" height="8" fill="#8a5a3c" ${line}/>`;
};
const windowPane = (x, y, night) => `<g ${line}><rect x="${x}" y="${y}" width="80" height="66" fill="${night ? "#26315f" : "#bfe7ff"}"/>
  <path d="M${x + 40} ${y} v66 M${x} ${y + 33} h80" /></g>`;

export const SCENES = {
  street: () => sky("#2b2a6e", "#ff9a5c") + sun(352, 44) + house(22, "#4a3f6b", "#2a2148") +
    house(150, "#31506b", "#1b3046") + house(282, "#5b3f66", "#352244") + palm(398, 214, 0.9) + palm(-70, 214, 1) + ground("#232a45", 204),
  beach: () => sky("#173a6b", "#f2a65a") + sun(56, 48) +
    `<path d="M-124 138 H524 V208 H-124 Z" fill="#14507a" ${line}/><path d="M20 158 q20 -10 40 0 t40 0 M250 176 q20 -10 40 0 t40 0" fill="none" stroke="#fff" stroke-width="4"/>` +
    ground("#b98a58", 196) + palm(358, 214, 1.1),
  library: () => wall("#2c2440") + shelf(18, 40) + shelf(150, 40) + shelf(282, 40) +
    shelf(18, 104) + shelf(282, 104) + ground("#4a2f2a", 208),
  kitchen: () => wall("#1f3b4a") + windowPane(160, 30) +
    `<g ${line} fill="#fff"><rect x="14" y="40" width="96" height="60"/><rect x="290" y="40" width="96" height="60"/></g>
    <g fill="${INK}"><circle cx="100" cy="70" r="3"/><circle cx="300" cy="70" r="3"/></g>` + ground("#5a3a30", 206),
  dining: () => wall("#33406e") + windowPane(30, 34, true) + windowPane(290, 34, true) +
    `<path d="M200 0 V30" ${line}/><path d="M168 56 Q200 20 232 56 Z" fill="#ffc531" ${line}/>` + ground("#6d4630", 210),
  yard: () => sky("#22405f", "#c8875a") + sun(348, 46) +
    `<path d="M-124 150 H524 V210 H-124 Z" fill="#6b4f3a" ${line}/><path d="M40 150 v60 M100 150 v60 M160 150 v60 M220 150 v60 M280 150 v60 M340 150 v60" ${line}/>` +
    ground("#24452f", 204) + palm(36, 212),
  shul: () => sky("#3b2a63", "#ff8a4c") + sun(58, 110, "#ff8a3d") +
    `<g ${line}><rect x="126" y="92" width="190" height="112" fill="#c9b79a"/><path d="M118 94 Q221 20 324 94 Z" fill="#2f66e8"/>
    <path d="M196 204 v-52 q25 -30 50 0 v52 Z" fill="#8a5a3c"/><circle cx="160" cy="130" r="16" fill="#bfe7ff"/><circle cx="282" cy="130" r="16" fill="#bfe7ff"/></g>` +
    ground("#2f3b2c", 204) + palm(372, 210),
  night: () => sky("#171f4d", "#33407c") + stars() + moon(344, 52) + house(30, "#8b6f8f", "#4c2f55") +
    house(270, "#5c7d8a", "#233f52") + ground("#2f4a48", 204),
  palace: () => wall("#2e1540") +
    [40, 130, 270, 360].map((x) => `<g ${line} fill="#b9a27c"><rect x="${x - 13}" y="34" width="26" height="174"/><rect x="${x - 22}" y="20" width="44" height="16"/></g>`).join("") +
    `<path d="M162 30 Q200 80 238 30 Z" fill="#d8323c" ${line}/>` + ground("#4a1e48", 206),
  desert: () => sky("#5a2a52", "#ffb25c") + sun(330, 60, "#ff9b3d") +
    `<path d="M-124 205 Q-50 130 0 190 Q80 110 180 190 Q270 130 400 188 Q460 125 524 195 V264 H-124 Z" fill="#8a5434" ${line}/>` + ground("#b4783f", 214),
  sea: () => sky("#0f1e47", "#5fb0c9") + sun(200, 44) +
    `<path d="M-124 62 H0 Q70 74 122 236 L-124 264 Z" fill="#1f8fcf" ${line}/><path d="M524 62 H400 Q330 74 278 236 L524 264 Z" fill="#1f8fcf" ${line}/>` +
    ground("#8a6a45", 218),
  air: () => sky("#141a45", "#c15a7a") +
    [[60, 40], [300, 90], [150, 130], [420, 30], [-60, 100]].map(([x, y]) => `<path d="M${x} ${y} q8 -20 26 -12 q14 -16 28 0 q22 -4 20 14 q-36 12 -74 -2 Z" fill="#d59ac0" opacity=".55"/>`).join("") +
    [-90, -30, 30, 90, 150, 210, 270, 330, 390, 450].map((x, i) => `<g ${line}><rect x="${x}" y="${226 - (i % 3) * 6}" width="40" height="40" fill="${["#3b345c", "#27415a", "#4a3355"][i % 3]}"/><path d="M${x - 5} ${228 - (i % 3) * 6} l25 -20 25 20 Z" fill="${["#221c3d", "#152a3c", "#2c1c38"][i % 3]}"/></g>`).join(""),
  hill: () => sky("#1f2a66", "#59489a") + stars() + moon(60, 50) +
    `<path d="M-124 232 Q200 72 524 232 V264 H-124 Z" fill="#1f4a3a" ${line}/>`,
  vault: () => wall("#141a30") + `<g stroke="#2d3a63" stroke-width="3" fill="none">${[-60, 30, 120, 210, 300, 390, 480].map((x) => `<path d="M${x} -90 V208"/>`).join("")}<path d="M-124 60 H524 M-124 140 H524"/></g>` +
    `<circle cx="200" cy="108" r="78" fill="#26324f" ${line}/><circle cx="200" cy="108" r="54" fill="none" stroke="#5ee6ff" stroke-width="5" stroke-dasharray="14 9"/>` + ground("#0f1424", 208),
  hq: () => wall("#10162b") + `<g ${line}>${[-80, 40, 260, 380].map((x, i) => `<rect x="${x}" y="${40 + (i % 2) * 16}" width="96" height="62" fill="#1c2b52"/><path d="M${x + 10} ${80 + (i % 2) * 16} l18 -20 16 10 20 -24 22 18" fill="none" stroke="#5ee6ff" stroke-width="3"/>`).join("")}</g>` + ground("#1b2138", 208),
};

const flame = (x, y) => `<path d="M${x} ${y - 16} q9 11 0 18 q-9 -7 0 -18 Z" fill="#ffb02e" ${line}/>`;
const candle = (x, y, h, c = "#fff") => `<rect x="${x - 4}" y="${y - h}" width="8" height="${h}" fill="${c}" ${line}/>` + flame(x, y - h - 3);

export const PROPS = {
  table: () => `<g ${line}><rect x="-110" y="-56" width="220" height="14" fill="#fff"/><rect x="-92" y="-42" width="12" height="42" fill="#8a5a3c"/><rect x="80" y="-42" width="12" height="42" fill="#8a5a3c"/></g>`,
  challah: () => `<g ${line} fill="#e0a04a"><ellipse cx="0" cy="-12" rx="34" ry="14"/><path d="M-22 -22 q10 10 0 22 M-6 -26 q10 14 0 28 M10 -26 q10 14 0 27" fill="none"/></g>`,
  candles: () => `<g ${line} fill="#d9dde8"><rect x="-22" y="-10" width="16" height="10"/><rect x="6" y="-10" width="16" height="10"/></g>` + candle(-14, -10, 26) + candle(14, -10, 26),
  cup: () => `<g ${line} fill="#cfd6e6"><path d="M-12 -38 h24 l-4 18 q-8 8 -16 0 Z"/><path d="M0 -17 v12 M-10 -3 h20"/></g>`,
  shofar: () => `<path d="M-42 -8 C-18 12 26 6 40 -36 L52 -28 C40 24 -16 34 -46 0 Z" fill="#c8a067" ${line}/>`,
  apple: () => `<path d="M0 -26 C-28 -42 -30 6 -6 0 L0 -3 6 0 C30 6 28 -42 0 -26 Z" fill="#d8323c" ${line}/><path d="M0 -26 q2 -10 9 -12" fill="none" ${line}/>`,
  honey: () => `<path d="M-16 -30 h32 v4 q8 26 -16 26 t-16 -26 Z" fill="#ffc531" ${line}/><rect x="-14" y="-38" width="28" height="8" fill="#b57a1d" ${line}/>`,
  sukkah: () => `<g ${line}><path d="M-80 0 V-116 H80 V0 H60 V-96 H-60 V0 Z" fill="#c58c55"/><path d="M-94 -116 q24 -26 46 -4 q22 -28 46 -2 q22 -28 46 -2 q24 -22 50 8 Z" fill="#2fb56b"/></g>`,
  lulav: () => `<g ${line}><path d="M0 0 Q-6 -50 2 -104 Q12 -52 4 0 Z" fill="#3fae5a"/><path d="M-4 -6 q-22 -18 -18 -48 M6 -6 q22 -16 18 -46" fill="none" stroke="#1d7d45" stroke-width="7"/><rect x="-10" y="-14" width="20" height="14" fill="#c8a067"/></g>`,
  etrog: () => `<path d="M0 -34 C-22 -28 -20 2 0 2 C20 2 22 -28 0 -34 Z" fill="#ffd83f" ${line}/><path d="M0 -34 v-7" ${line}/>`,
  hanukkiah: (night = 8) => `<g ${line} fill="#d8a62b"><rect x="-76" y="-18" width="152" height="8"/><rect x="-8" y="-12" width="16" height="12"/><rect x="-30" y="-4" width="60" height="6"/><rect x="-6" y="-44" width="12" height="28"/></g>` +
    [68, 52, 36, 20, -20, -36, -52, -68].slice(0, Number(night)).map((x) => candle(x, -18, 18, "#7fb6ff")).join("") + candle(0, -44, 18),
  dreidel: () => `<g ${line}><rect x="-4" y="-50" width="8" height="14" fill="#8a5a3c"/><path d="M-18 -36 h36 v22 L0 2 -18 -14 Z" fill="#2f66e8"/></g><text x="0" y="-17" text-anchor="middle" font-size="18" fill="#fff" font-weight="700">נ</text>`,
  basket: () => `<g ${line}><path d="M-24 -30 q24 -34 48 0" fill="none"/><path d="M-32 -30 h64 l-8 30 h-48 Z" fill="#c58c55"/><circle cx="-12" cy="-34" r="9" fill="#d8323c"/><rect x="2" y="-44" width="14" height="16" fill="#ffc531"/></g>`,
  matzah: () => `<rect x="-26" y="-40" width="52" height="40" rx="3" fill="#f0d39a" ${line}/><g fill="#a9793a">${[-16, -4, 8, 18].map((x) => [-30, -18, -8].map((y) => `<circle cx="${x}" cy="${y}" r="2"/>`).join("")).join("")}</g>`,
  scroll: () => `<g ${line} fill="#fdf0cf"><rect x="-28" y="-46" width="56" height="42"/><rect x="-36" y="-52" width="10" height="54" fill="#8a5a3c"/><rect x="26" y="-52" width="10" height="54" fill="#8a5a3c"/></g><path d="M-18 -34 h36 M-18 -25 h36 M-18 -16 h24" ${line}/>`,
  map: () => `<g ${line}><path d="M-36 -46 l24 8 24 -8 24 8 v46 l-24 -8 -24 8 -24 -8 Z" fill="#fdf0cf"/><path d="M-24 -18 q14 -20 26 0 t22 -6" fill="none" stroke="#d8323c" stroke-dasharray="6 6"/></g>`,
  brick: (c = "#ffc531") => `<g ${line} fill="${c}"><rect x="-24" y="-24" width="48" height="24" rx="3"/><rect x="-18" y="-31" width="14" height="7"/><rect x="4" y="-31" width="14" height="7"/></g>`,
  core: (c = "#ffc531") => `<g ${line}><path d="M0 -44 L30 -26 V8 L0 26 -30 8 V-26Z" fill="${c}"/><path d="M0 -28 L16 -18 V0 L0 10 -16 0 V-18Z" fill="#fff" opacity=".8"/></g>`,
  heart: () => `<path d="M0 0 C-46 -26 -20 -56 0 -34 C20 -56 46 -26 0 0 Z" fill="#ff6b81" ${line}/>`,
  litter: () => `<g ${line}><rect x="-30" y="-22" width="14" height="22" rx="4" fill="#bfe7ff"/><path d="M-4 0 l6 -20 16 6 -4 14 Z" fill="#eee"/><circle cx="30" cy="-8" r="8" fill="#d9dde8"/></g>`,
  lighthouse: () => `<g ${line}><path d="M-28 0 L-18 -106 H18 L28 0 Z" fill="#fff"/><path d="M-25 -28 H25 M-22 -62 H22" stroke="#d8323c" stroke-width="12"/><rect x="-20" y="-132" width="40" height="26" fill="#ffb02e"/><path d="M-26 -132 L0 -154 26 -132 Z" fill="#d8323c"/></g>`,
};

const at = (inner, x, y, s, flip) =>
  `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${inner}</g>`;

const VIEWS = { box: "0 0 400 260", wide: "-120 30 640 230", splash: "0 -80 400 340" };
// Bubble strip colour per backdrop, so speech sits on the scene's own sky or wall.
export const AIR = {
  street: "#8fd4ff", beach: "#7fd0ff", library: "#f3dfc1", kitchen: "#d9f1ec", dining: "#33406e", yard: "#9bdcff",
  shul: "#ffb37a", night: "#171f4d", palace: "#f1d7f0", desert: "#ffcf8a", sea: "#a8e0ff", hill: "#1f2a66", air: "#141a45", vault: "#141a30", hq: "#10162b",
};

const speed = () => `<g stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85">${[[20, 120], [6, 160], [44, 196], [30, 76]]
  .map(([x, y]) => `<path d="M${x} ${y} h70"/>`).join("")}</g>`;

export const icon = (name) => name === "chip"
  ? `<svg viewBox="-90 -215 180 110" aria-hidden="true">${CHARACTERS.chip("stand")}</svg>`
  : `<svg viewBox="-42 -56 84 58" aria-hidden="true">${PROPS[name]()}</svg>`;

const rays = () => `<g fill="#fff" opacity=".07">${Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  return `<path d="M200 130 L${200 + Math.cos(a) * 520} ${130 + Math.sin(a) * 520} L${200 + Math.cos(a + 0.16) * 520} ${130 + Math.sin(a + 0.16) * 520}Z"/>`;
}).join("")}</g>`;
const HALFTONE = `<defs><pattern id="dots" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.5" fill="#000"/></pattern></defs><rect x="-120" y="-90" width="640" height="200" fill="url(#dots)" opacity=".28"/>`;

function actor([name, x, pose = "stand", mood = "focus", s = 0.74, y = 242, shade], shot) {
  let body = CHARACTERS[name](pose, mood);
  if (pose === "fly") body = `<g transform="rotate(58 0 -140)">${body}</g>`;
  if (shade === "shadow") body = `<g style="filter:brightness(.12)">${body}</g>`;
  // close: head and shoulders fill the frame. low: looming, cut off below the knees.
  if (shot === "close") return at(body, x, 222 + 213 * 3.4, 3.4);
  if (shot === "low") return at(body, x, 340, 1.18);
  return at(body, x, y, s, x > 230 && pose === "point");
}

/**
 * panel: { bg, shape, shot, actors: [[name, x, pose, mood, scale?, y?, "shadow"?]], props: [[name, x, y, scale?, arg?]], sfx, speed }
 */
export function drawPanel(panel, label) {
  const shot = panel.shot;
  const actors = (panel.actors || []).map((a) => actor(a, shot)).join("");
  const props = (panel.props || []).map(([name, x, y = 236, s = 1, arg]) => at(PROPS[name](arg), x, y, s)).join("");
  const sfx = panel.sfx
    ? `<text x="200" y="${panel.shape === "splash" ? -30 : 66}" text-anchor="middle" class="sfx" transform="rotate(-7 200 48)">${panel.sfx}</text>`
    : "";
  const front = (panel.front || []).map(([name, x, y, s = 1, arg]) => at(PROPS[name](arg), x, y, s)).join("");
  return `<svg viewBox="${VIEWS[panel.shape] || VIEWS.box}" role="img" aria-label="${label.replace(/"/g, "&quot;")}" preserveAspectRatio="xMidYMid meet">
    ${SCENES[panel.bg]()}${HALFTONE}${shot ? rays() : ""}${panel.speed ? speed() : ""}${props}${actors}${front}${sfx}</svg>`;
}
