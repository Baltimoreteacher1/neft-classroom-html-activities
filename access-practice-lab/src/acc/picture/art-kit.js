// Art kit: the drawing vocabulary every scene and picture card is built from, so the whole library shares one palette,
// one line weight and one cast. Functions return SVG markup strings (authored content only, never learner text).
// Style rules: flat fills, a 2px ink outline on people and key props, soft ground shadows, no gradients except the
// sky, no purple. Coordinates: people stand with their feet at (x, y); an adult is about 110 units tall at s = 1.

export const C = Object.freeze({
  ink: "#17324D",
  inkSoft: "#4A6278",
  teal: "#1FA6A2",
  tealDark: "#147A77",
  paper: "#F7F4EC",
  amber: "#F2C15B",
  amberDark: "#C9952C",
  coral: "#E07A5F",
  red: "#D64545",
  sky: "#D7EEF3",
  skyDeep: "#A9D6E2",
  grass: "#A8D08D",
  grassDark: "#6FA866",
  leaf: "#4E9A5B",
  earth: "#C9A27E",
  wood: "#A8743F",
  woodDark: "#7A5230",
  stone: "#B8C2CC",
  stoneDark: "#8494A3",
  white: "#FFFFFF",
  water: "#7CC4D8",
  waterDark: "#4FA3BC",
  night: "#2C4A63",
  sand: "#EBD3A0",
  blue: "#3B82C4",
  green: "#3E9B5F",
  gray: "#9AA7B3",
});

export const SKIN = Object.freeze(["#F3D2B3", "#E2B48C", "#C68B5E", "#9A6440", "#6E4429"]);
export const HAIR = Object.freeze({
  black: "#22201E",
  brown: "#5B3A22",
  auburn: "#8E4A26",
  blond: "#D8A94E",
  gray: "#A9A9A9",
});

const f = (n) => Math.round(n * 10) / 10;
export const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

/** Wraps markup as an addressable scene object: data-object lets feedback and hotspots find it. */
export const obj = (id, svg) => `<g data-object="${esc(id)}">${svg}</g>`;

// ── backgrounds ─────────────────────────────────────────────────────────────
export function sky(w = 400, h = 250, { night = false, rain = false } = {}) {
  const top = night ? "#3A5A78" : rain ? "#B9C7D2" : "#CDEBF3";
  const bottom = night ? "#5D7C96" : rain ? "#DCE3E8" : "#EEF8FA";
  const id = `sky${night ? "n" : rain ? "r" : "d"}`;
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#${id})"/>`;
}
export const ground = (y, { w = 400, h = 250, color = C.grass, edge = C.grassDark } = {}) =>
  `<path d="M0 ${y} Q${w * 0.25} ${y - 6} ${w * 0.5} ${y} T${w} ${y} V${h} H0Z" fill="${color}"/><path d="M0 ${y} Q${w * 0.25} ${y - 6} ${w * 0.5} ${y} T${w} ${y}" fill="none" stroke="${edge}" stroke-width="2"/>`;
export const wall = (y, { w = 400, color = "#F3EBDD", floor = "#D9C7A8" } = {}) =>
  `<rect width="${w}" height="${y}" fill="${color}"/><rect y="${y}" width="${w}" height="${250 - y}" fill="${floor}"/><line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="${C.woodDark}" stroke-width="2" opacity=".5"/>`;
export const shadow = (x, y, rx = 18) =>
  `<ellipse cx="${x}" cy="${y + 1}" rx="${rx}" ry="${f(rx / 5)}" fill="${C.ink}" opacity=".12"/>`;
export const sun = (x, y, r = 16) =>
  `<g><circle cx="${x}" cy="${y}" r="${r + 7}" fill="${C.amber}" opacity=".25"/><circle cx="${x}" cy="${y}" r="${r}" fill="${C.amber}"/></g>`;
export const cloud = (x, y, s = 1, fill = C.white) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}"><ellipse cx="0" cy="0" rx="22" ry="11"/><ellipse cx="-14" cy="3" rx="13" ry="8"/><ellipse cx="15" cy="3" rx="14" ry="8"/><ellipse cx="4" cy="-7" rx="12" ry="9"/></g>`;
export function rain(x0 = 0, y0 = 0, w = 400, h = 250, n = 38) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i * 97) % w);
    const y = y0 + ((i * 53) % h);
    out += `<line x1="${x}" y1="${y}" x2="${x - 3}" y2="${y + 10}"/>`;
  }
  return `<g stroke="${C.waterDark}" stroke-width="1.6" stroke-linecap="round" opacity=".55">${out}</g>`;
}
export const fog = (y = 120, h = 80, w = 400) =>
  `<g fill="${C.white}" opacity=".55"><ellipse cx="${w * 0.2}" cy="${y}" rx="${w * 0.35}" ry="${h * 0.3}"/><ellipse cx="${w * 0.7}" cy="${y + h * 0.2}" rx="${w * 0.4}" ry="${h * 0.3}"/><ellipse cx="${w * 0.45}" cy="${y - h * 0.25}" rx="${w * 0.3}" ry="${h * 0.22}"/></g>`;

// ── nature and street ───────────────────────────────────────────────────────
export const tree = (x, y, s = 1, { leaf = C.leaf } = {}) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${shadow(0, 0, 20)}<rect x="-4" y="-34" width="8" height="34" rx="2" fill="${C.wood}"/><circle cx="0" cy="-52" r="24" fill="${leaf}"/><circle cx="-14" cy="-40" r="14" fill="${leaf}"/><circle cx="15" cy="-41" r="15" fill="${leaf}"/><circle cx="-6" cy="-60" r="9" fill="#fff" opacity=".12"/></g>`;
export const willow = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${shadow(0, 0, 22)}<rect x="-4" y="-40" width="8" height="40" rx="2" fill="${C.woodDark}"/><path d="M-30 -10 Q-34 -50 0 -62 Q34 -50 30 -10 Q24 -22 18 -8 Q12 -24 6 -6 Q0 -26 -6 -6 Q-12 -24 -18 -8 Q-24 -22 -30 -10Z" fill="${C.grassDark}"/><path d="M-22 -40 Q0 -58 22 -40" stroke="${C.leaf}" stroke-width="3" fill="none" opacity=".6"/></g>`;
export const bush = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${C.grassDark}"><circle cx="-8" cy="-6" r="9"/><circle cx="6" cy="-8" r="10"/><circle cx="16" cy="-4" r="7"/></g>`;
export const bench = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})" stroke="${C.ink}" stroke-width="1.5">${shadow(0, 0, 30)}<rect x="-30" y="-20" width="60" height="6" rx="2" fill="${C.wood}"/><rect x="-30" y="-34" width="60" height="6" rx="2" fill="${C.wood}"/><line x1="-24" y1="-14" x2="-24" y2="0"/><line x1="24" y1="-14" x2="24" y2="0"/></g>`;
export const fence = (x, y, n = 5, gap = 18) => {
  let posts = "";
  for (let i = 0; i < n; i++)
    posts += `<rect x="${x + i * gap}" y="${y - 34}" width="9" height="34" rx="2" fill="${C.paper}" stroke="${C.woodDark}" stroke-width="1.2"/>`;
  return `<g><rect x="${x - 2}" y="${y - 26}" width="${n * gap}" height="5" fill="${C.paper}" stroke="${C.woodDark}" stroke-width="1.2"/>${posts}</g>`;
};
export const building = (x, y, w = 120, h = 150, { color = "#E9D9C3", windows = true } = {}) => {
  let win = "";
  if (windows)
    for (let r = 0; r < Math.floor((h - 40) / 34); r++)
      for (let c = 0; c < Math.floor(w / 34); c++)
        win += `<rect x="${x + 12 + c * 34}" y="${y - h + 14 + r * 34}" width="18" height="20" rx="2" fill="${C.skyDeep}" stroke="${C.inkSoft}" stroke-width="1"/>`;
  return `<g><rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${color}" stroke="${C.inkSoft}" stroke-width="1.5"/>${win}</g>`;
};
export const door = (x, y, { sign = false } = {}) =>
  `<g><rect x="${x}" y="${y - 56}" width="34" height="56" rx="2" fill="${C.teal}" stroke="${C.ink}" stroke-width="1.5"/><circle cx="${x + 27}" cy="${y - 28}" r="2" fill="${C.amber}"/>${sign ? `<rect x="${x + 6}" y="${y - 50}" width="22" height="16" fill="${C.white}" stroke="${C.ink}" stroke-width="1"/><line x1="${x + 9}" y1="${y - 45}" x2="${x + 25}" y2="${y - 45}" stroke="${C.ink}" stroke-width="1.2"/><line x1="${x + 9}" y1="${y - 40}" x2="${x + 22}" y2="${y - 40}" stroke="${C.ink}" stroke-width="1.2"/>` : ""}</g>`;
export const busStop = (x, y) =>
  `<g>${shadow(x, y, 10)}<rect x="${x - 2}" y="${y - 80}" width="4" height="80" fill="${C.stoneDark}"/><rect x="${x - 14}" y="${y - 96}" width="28" height="20" rx="3" fill="${C.teal}" stroke="${C.ink}" stroke-width="1.5"/><rect x="${x - 8}" y="${y - 91}" width="16" height="10" rx="2" fill="${C.white}"/><path d="M${x - 5} ${y - 87} h10 v4 h-10z" fill="${C.teal}"/></g>`;
export const bus = (x, y, s = 1, color = C.amber) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${shadow(0, 0, 60)}<rect x="-62" y="-52" width="124" height="44" rx="8" fill="${color}" stroke="${C.ink}" stroke-width="2"/><g fill="${C.skyDeep}" stroke="${C.ink}" stroke-width="1.2"><rect x="-54" y="-46" width="20" height="16" rx="2"/><rect x="-30" y="-46" width="20" height="16" rx="2"/><rect x="-6" y="-46" width="20" height="16" rx="2"/><rect x="18" y="-46" width="20" height="16" rx="2"/><rect x="42" y="-46" width="14" height="28" rx="2"/></g><circle cx="-36" cy="-8" r="9" fill="${C.ink}"/><circle cx="36" cy="-8" r="9" fill="${C.ink}"/><circle cx="-36" cy="-8" r="3.5" fill="${C.stone}"/><circle cx="36" cy="-8" r="3.5" fill="${C.stone}"/></g>`;
export const car = (x, y, s = 1, color = C.blue) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${shadow(0, 0, 36)}<path d="M-38 -10 v-14 q0 -6 6 -6 h10 l10 -12 h26 l12 12 h8 q6 0 6 6 v14z" fill="${color}" stroke="${C.ink}" stroke-width="2"/><path d="M-18 -30 l8 -10 h10 v10z M4 -30 v-10 h10 l8 10z" fill="${C.skyDeep}"/><circle cx="-22" cy="-8" r="7" fill="${C.ink}"/><circle cx="22" cy="-8" r="7" fill="${C.ink}"/><circle cx="-22" cy="-8" r="2.5" fill="${C.stone}"/><circle cx="22" cy="-8" r="2.5" fill="${C.stone}"/></g>`;
export const crosswalk = (x, y, w = 120, h = 34) => {
  let s = "";
  for (let i = 0; i < 7; i++)
    s += `<rect x="${x + i * (w / 7) + 3}" y="${y}" width="${w / 7 - 7}" height="${h}" fill="${C.white}" opacity=".95"/>`;
  return `<g>${s}</g>`;
};
export const road = (y, h = 60, w = 400) =>
  `<rect y="${y}" width="${w}" height="${h}" fill="#8C99A4"/><line x1="0" y1="${y + h / 2}" x2="${w}" y2="${y + h / 2}" stroke="${C.amber}" stroke-width="3" stroke-dasharray="18 14"/>`;

// ── objects ─────────────────────────────────────────────────────────────────
export const kite = (x, y, s = 1, { color = C.red, tail = true, angle = 0 } = {}) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})"><path d="M0 -22 L16 0 L0 26 L-16 0Z" fill="${color}" stroke="${C.ink}" stroke-width="1.8"/><path d="M0 -22 V26 M-16 0 H16" stroke="${C.ink}" stroke-width="1" opacity=".5"/>${tail ? `<path d="M0 26 q-6 8 0 14 q6 6 0 14" stroke="${C.ink}" stroke-width="1.4" fill="none"/><path d="M-4 34 l4 4 l4 -4 z M-4 46 l4 4 l4 -4z" fill="${C.amber}"/>` : ""}</g>`;
export const kiteString = (x1, y1, x2, y2, bend = 20) =>
  `<path d="M${x1} ${y1} Q${(x1 + x2) / 2 + bend} ${(y1 + y2) / 2 + bend} ${x2} ${y2}" stroke="${C.ink}" stroke-width="1.2" fill="none"/>`;
export const flag = (x, y, { limp = false } = {}) =>
  `<g><rect x="${x - 1.5}" y="${y - 60}" width="3" height="60" fill="${C.stoneDark}"/>${limp ? `<path d="M${x + 1} ${y - 58} q4 10 0 24 q6 -10 2 -24z" fill="${C.coral}" stroke="${C.ink}" stroke-width="1.2"/>` : `<path d="M${x + 1} ${y - 58} q14 -4 28 2 q-14 4 -28 14z" fill="${C.coral}" stroke="${C.ink}" stroke-width="1.2"/>`}</g>`;
export const mitten = (x, y, s = 1, color = C.red) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-6 0 v-14 q0 -8 7 -8 q7 0 7 8 v4 q4 -6 7 -2 q2 3 -3 8 l-4 4 v0z" fill="${color}" stroke="${C.ink}" stroke-width="1.4"/><rect x="-7" y="-2" width="14" height="5" rx="1.5" fill="${C.paper}" stroke="${C.ink}" stroke-width="1.2"/></g>`;
export const kitten = (x, y, s = 1, { shiver = false } = {}) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="-7" rx="12" ry="8" fill="${C.gray}" stroke="${C.ink}" stroke-width="1.3"/><circle cx="11" cy="-14" r="7" fill="${C.gray}" stroke="${C.ink}" stroke-width="1.3"/><path d="M6 -19 l1 -6 l4 4z M13 -20 l3 -5 l2 6z" fill="${C.gray}" stroke="${C.ink}" stroke-width="1"/><circle cx="10" cy="-14" r="1.1" fill="${C.ink}"/><circle cx="14" cy="-14" r="1.1" fill="${C.ink}"/><path d="M-12 -8 q-8 -2 -6 -10" stroke="${C.ink}" stroke-width="1.3" fill="none"/>${shiver ? `<path d="M-18 -20 q-3 3 0 6 M24 -22 q3 3 0 6 M-20 -6 q-3 3 0 6" stroke="${C.inkSoft}" stroke-width="1.2" fill="none"/>` : ""}</g>`;
export const box = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-14" y="-16" width="28" height="16" fill="${C.earth}" stroke="${C.ink}" stroke-width="1.4"/><path d="M-14 -16 l-6 -6 h26 l14 6" fill="#D8B994" stroke="${C.ink}" stroke-width="1.2"/></g>`;
export const towelBundle = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="13" ry="10" fill="${C.amber}" stroke="${C.ink}" stroke-width="1.4"/><path d="M-12 -2 q12 6 24 0" stroke="${C.amberDark}" stroke-width="1.5" fill="none"/><circle cx="4" cy="-8" r="6" fill="${C.gray}" stroke="${C.ink}" stroke-width="1.2"/><path d="M0 -12 l1 -5 l3 3z M6 -13 l2 -4 l2 5z" fill="${C.gray}"/></g>`;
export const table = (x, y, w = 90, { color = C.wood } = {}) =>
  `<g>${shadow(x + w / 2, y, w / 2)}<rect x="${x}" y="${y - 40}" width="${w}" height="7" rx="2" fill="${color}" stroke="${C.ink}" stroke-width="1.5"/><rect x="${x + 6}" y="${y - 33}" width="5" height="33" fill="${C.woodDark}"/><rect x="${x + w - 11}" y="${y - 33}" width="5" height="33" fill="${C.woodDark}"/></g>`;
export const orange = (x, y, r = 5) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#F0913A" stroke="${C.ink}" stroke-width="1"/>`;
export const banana = (x, y, s = 1) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M-10 -2 q10 10 20 -4 q-2 8 -10 9 q-8 0 -10 -5z" fill="${C.amber}" stroke="${C.ink}" stroke-width="1"/>`;
export const balloon = (x, y, color = C.red) =>
  `<g><ellipse cx="${x}" cy="${y}" rx="11" ry="13" fill="${color}" stroke="${C.ink}" stroke-width="1.4"/><path d="M${x} ${y + 13} l-2 4 h4z" fill="${color}"/><path d="M${x} ${y + 17} q-6 12 2 26" stroke="${C.ink}" stroke-width="1" fill="none"/></g>`;
export const umbrella = (x, y, color = C.blue, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-34 -60 Q0 -92 34 -60 Q26 -66 17 -60 Q8 -67 0 -60 Q-8 -67 -17 -60 Q-26 -66 -34 -60Z" fill="${color}" stroke="${C.ink}" stroke-width="1.5"/><line x1="0" y1="-76" x2="0" y2="0" stroke="${C.ink}" stroke-width="2"/></g>`;
export const dog = (x, y, s = 1, { asleep = true } = {}) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="-7" rx="18" ry="8" fill="${C.wood}" stroke="${C.ink}" stroke-width="1.3"/><circle cx="17" cy="-9" r="7" fill="${C.wood}" stroke="${C.ink}" stroke-width="1.3"/><path d="M14 -14 q-4 6 -1 10" fill="${C.woodDark}"/>${asleep ? `<path d="M18 -10 q2 1.5 4 0" stroke="${C.ink}" stroke-width="1" fill="none"/><text x="24" y="-20" font-size="8" fill="${C.inkSoft}" font-family="sans-serif">z</text>` : `<circle cx="19" cy="-10" r="1.2" fill="${C.ink}"/>`}</g>`;
export const pool = (x, y, w = 240, h = 60) =>
  `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.water}"/><path d="M${x} ${y + 14} q20 -6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="${C.white}" stroke-width="2" fill="none" opacity=".7"/><rect x="${x}" y="${y - 6}" width="${w}" height="6" fill="${C.stone}"/></g>`;
export const lamp = (x, y, { on = true } = {}) =>
  `<g>${on ? `<path d="M${x + 6} ${y - 52} L${x + 120} ${y - 110} L${x + 120} ${y - 10} Z" fill="${C.amber}" opacity=".18"/>` : ""}<rect x="${x - 2}" y="${y - 48}" width="4" height="48" fill="${C.ink}"/><path d="M${x - 10} ${y - 46} l6 -14 h10 l6 14z" fill="${C.amber}" stroke="${C.ink}" stroke-width="1.4"/><ellipse cx="${x}" cy="${y}" rx="10" ry="2.5" fill="${C.ink}"/></g>`;
export const sheetScreen = (x, y, w = 90, h = 80, shadowMark = "") =>
  `<g><line x1="${x - 4}" y1="${y - h - 4}" x2="${x + w + 4}" y2="${y - h - 4}" stroke="${C.woodDark}" stroke-width="3"/><path d="M${x} ${y - h - 4} h${w} v${h} q-${w / 4} 4 -${w / 2} 0 t-${w / 2} 0z" fill="${C.white}" stroke="${C.inkSoft}" stroke-width="1.2"/>${shadowMark}</g>`;
export const puppetBird = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><line x1="0" y1="0" x2="0" y2="34" stroke="${C.woodDark}" stroke-width="2.5"/><path d="M-14 0 q6 -10 14 -4 q8 -12 16 -6 q-6 2 -8 8 q6 0 8 4 q-12 4 -22 2z" fill="${C.ink}"/></g>`;
export const magnet = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 0 v-14 a14 14 0 0 1 28 0 v14 h-8 v-14 a6 6 0 0 0 -12 0 v14z" fill="${C.red}" stroke="${C.ink}" stroke-width="1.5"/><rect x="-14" y="-6" width="8" height="6" fill="${C.stone}"/><rect x="6" y="-6" width="8" height="6" fill="${C.stone}"/></g>`;
export const paperClip = (x, y, s = 1) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M-4 6 v-16 a4 4 0 0 1 8 0 v14 a2.5 2.5 0 0 1 -5 0 v-11" fill="none" stroke="${C.stoneDark}" stroke-width="1.8" stroke-linecap="round"/>`;
export const spoon = (x, y, s = 1, color = C.teal) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="-12" rx="5" ry="7" fill="${color}" stroke="${C.ink}" stroke-width="1.2"/><rect x="-1.5" y="-5" width="3" height="18" rx="1.5" fill="${color}" stroke="${C.ink}" stroke-width="1"/></g>`;
export const foil = (x, y, s = 1) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M-12 -8 l8 -3 l9 2 l8 -2 l2 8 l-3 9 l-10 2 l-11 -2 l-3 -7z" fill="#D7DEE4" stroke="${C.stoneDark}" stroke-width="1.4"/>`;
export const clock = (x, y, s = 1, { dark = false } = {}) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="0" r="16" fill="${dark ? C.stone : C.white}" stroke="${C.ink}" stroke-width="2"/><path d="M0 -9 V0 L7 4" stroke="${C.ink}" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="-11" cy="-15" r="5" fill="${C.ink}"/><circle cx="11" cy="-15" r="5" fill="${C.ink}"/><path d="M-10 15 l-4 5 M10 15 l4 5" stroke="${C.ink}" stroke-width="2"/></g>`;
export const lighthouse = (x, y, { beam = false } = {}) =>
  `<g>${beam ? `<path d="M${x} ${y - 112} L${x - 160} ${y - 150} L${x - 160} ${y - 90} Z" fill="${C.amber}" opacity=".35"/>` : ""}<path d="M${x - 16} ${y} L${x - 10} ${y - 100} H${x + 10} L${x + 16} ${y}Z" fill="${C.white}" stroke="${C.ink}" stroke-width="1.6"/><path d="M${x - 14} ${y - 30} H${x + 14} L${x + 13} ${y - 48} H${x - 13}Z M${x - 12} ${y - 68} H${x + 12} L${x + 11} ${y - 84} H${x - 11}Z" fill="${C.red}"/><rect x="${x - 9}" y="${y - 118}" width="18" height="18" fill="${beam ? C.amber : C.skyDeep}" stroke="${C.ink}" stroke-width="1.5"/><path d="M${x - 12} ${y - 118} L${x} ${y - 130} L${x + 12} ${y - 118}Z" fill="${C.ink}"/></g>`;
export const boat = (x, y, s = 1, color = C.coral) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-26 -8 h52 l-8 12 h-36z" fill="${color}" stroke="${C.ink}" stroke-width="1.5"/><rect x="-2" y="-34" width="3" height="26" fill="${C.ink}"/><path d="M1 -32 l16 20 h-16z" fill="${C.white}" stroke="${C.ink}" stroke-width="1.2"/></g>`;
export const paperBoat = (x, y, s = 1) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M-16 -4 h32 l-6 8 h-20z M-8 -4 l8 -14 l8 14z" fill="${C.white}" stroke="${C.ink}" stroke-width="1.3" stroke-linejoin="round"/>`;
export const house = (x, y, s = 1, color = "#E9D2B4") =>
  `<g transform="translate(${x} ${y}) scale(${s})">${shadow(0, 0, 26)}<rect x="-22" y="-30" width="44" height="30" fill="${color}" stroke="${C.ink}" stroke-width="1.4"/><path d="M-28 -30 L0 -52 L28 -30Z" fill="${C.coral}" stroke="${C.ink}" stroke-width="1.4"/><rect x="-6" y="-18" width="12" height="18" fill="${C.wood}"/></g>`;
export const grainSack = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 0 q-3 -14 3 -20 h12 q6 6 3 20z" fill="#E3CFA3" stroke="${C.ink}" stroke-width="1.2"/><path d="M-6 -20 l6 -4 l6 4" stroke="${C.ink}" stroke-width="1.2" fill="none"/></g>`;
export const arrow = (x1, y1, x2, y2, color = C.ink) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const l = 7;
  const p1 = `${f(x2 - l * Math.cos(a - 0.5))} ${f(y2 - l * Math.sin(a - 0.5))}`;
  const p2 = `${f(x2 - l * Math.cos(a + 0.5))} ${f(y2 - l * Math.sin(a + 0.5))}`;
  return `<g stroke="${color}" stroke-width="2.5" stroke-linecap="round" fill="${color}"><line x1="${x1}" y1="${y1}" x2="${f(x2 - 3 * Math.cos(a))}" y2="${f(y2 - 3 * Math.sin(a))}"/><path d="M${x2} ${y2} L${p1} L${p2}Z" stroke-linejoin="round"/></g>`;
};
export const label = (
  x,
  y,
  text,
  { size = 11, weight = 600, color = C.ink, anchor = "middle" } = {},
) =>
  `<text x="${x}" y="${y}" font-family="Inter, system-ui, sans-serif" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${esc(text)}</text>`;

// ── people ──────────────────────────────────────────────────────────────────
const MOUTH = {
  smile: "M-5 -81 Q0 -76.5 5 -81",
  happy: "M-5.5 -82 Q0 -74 5.5 -82Z",
  sad: "M-5 -77.5 Q0 -82 5 -77.5",
  neutral: "M-4 -79.5 H4",
  worried: "M-3.5 -78.5 Q0 -81 3.5 -78.5",
  open: "M-3 -80 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0",
  proud: "M-5 -81 Q0 -76 5 -81",
};
function face(expr, skin) {
  const eyes =
    expr === "proud"
      ? `<path d="M-6.5 -88 q2 -2 4 0 M2.5 -88 q2 -2 4 0" stroke="${C.ink}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`
      : `<circle cx="-4.5" cy="-88" r="1.6" fill="${C.ink}"/><circle cx="4.5" cy="-88" r="1.6" fill="${C.ink}"/>`;
  const brows =
    expr === "worried" || expr === "sad"
      ? `<path d="M-7 -93 l4 -1.6 M7 -93 l-4 -1.6" stroke="${C.ink}" stroke-width="1.3" stroke-linecap="round"/>`
      : expr === "proud"
        ? `<path d="M-7 -93.5 q2.5 -1.5 5 0 M2 -93.5 q2.5 -1.5 5 0" stroke="${C.ink}" stroke-width="1.2" fill="none"/>`
        : "";
  const m = MOUTH[expr] || MOUTH.smile;
  const fill = expr === "happy" || expr === "open" ? `fill="${C.ink}"` : `fill="none"`;
  const tear =
    expr === "sad" ? `<path d="M6 -86 q-2 4 0 5.5 q2 -1.5 0 -5.5z" fill="${C.water}"/>` : "";
  const cheeks = ["happy", "smile", "proud"].includes(expr)
    ? `<circle cx="-7.5" cy="-83" r="2" fill="${C.coral}" opacity=".35"/><circle cx="7.5" cy="-83" r="2" fill="${C.coral}" opacity=".35"/>`
    : "";
  return `${brows}${eyes}${cheeks}<path d="${m}" stroke="${C.ink}" stroke-width="1.5" stroke-linecap="round" ${fill}/>${tear}`;
}
function hairBack(style, color) {
  if (style === "long")
    return `<path d="M-14 -90 q0 -16 14 -16 q14 0 14 16 v22 q-4 4 -8 0 v-16 h-12 v16 q-4 4 -8 0z" fill="${color}"/>`;
  if (style === "hijab")
    return `<path d="M-16 -86 q0 -20 16 -20 q16 0 16 20 v18 q-16 8 -32 0z" fill="${color}"/>`;
  return "";
}
function hairFront(style, color) {
  switch (style) {
    case "short":
      return `<path d="M-13 -90 q0 -15 13 -15 q13 0 13 13 q-6 -6 -14 -5 q-6 0 -12 7z" fill="${color}"/>`;
    case "long":
      return `<path d="M-13 -90 q1 -15 13 -15 q12 0 13 15 q-8 -8 -13 -9 q-5 2 -13 9z" fill="${color}"/>`;
    case "bun":
      return `<circle cx="0" cy="-106" r="6" fill="${color}"/><path d="M-13 -90 q1 -14 13 -14 q12 0 13 14 q-12 -9 -26 0z" fill="${color}"/>`;
    case "curly":
      return `<g fill="${color}"><circle cx="-10" cy="-96" r="6"/><circle cx="-3" cy="-102" r="6.5"/><circle cx="6" cy="-101" r="6"/><circle cx="11" cy="-94" r="5"/><circle cx="-12" cy="-89" r="4"/></g>`;
    case "cap":
      return `<path d="M-13 -92 q0 -14 13 -14 q13 0 13 14z" fill="${C.teal}"/><path d="M8 -93 h12 q2 2 0 3 h-12z" fill="${C.tealDark}"/>`;
    case "bald":
      return `<path d="M-13 -88 q-1 -6 2 -8 M13 -88 q1 -6 -2 -8" stroke="${color}" stroke-width="3" fill="none"/>`;
    case "hijab":
      return `<path d="M-14 -88 q0 -18 14 -18 q14 0 14 18 q-2 -10 -14 -12 q-12 2 -14 12z" fill="${color}"/>`;
    default:
      return "";
  }
}
const ARMS = {
  down: [
    [-17, -44],
    [17, -44],
  ],
  up: [
    [-20, -104],
    [20, -104],
  ],
  wave: [
    [-17, -44],
    [22, -102],
  ],
  out: [
    [-34, -62],
    [34, -62],
  ],
  hold: [
    [-7, -52],
    [7, -52],
  ],
  reach: [
    [-17, -44],
    [34, -68],
  ],
  point: [
    [-17, -44],
    [38, -78],
  ],
  carry: [
    [-6, -58],
    [6, -58],
  ],
  raise: [
    [-17, -44],
    [16, -108],
  ],
};
function armPath(side, pose) {
  const sx = side * 12;
  const sy = -70;
  if (pose === "hips") return `M${sx} ${sy} L${side * 23} -57 L${side * 13} -47`;
  if (pose === "cross") return `M${sx} ${sy} L${side * 4} -60 L${-side * 10} -62`;
  const [l, r] = ARMS[pose] || ARMS.down;
  const [ex, ey] = side < 0 ? l : r;
  const mx = (sx + ex) / 2 + side * 3;
  const my = (sy + ey) / 2;
  return `M${sx} ${sy} Q${f(mx)} ${f(my)} ${ex} ${ey}`;
}
function handAt(side, pose) {
  if (pose === "hips") return [side * 13, -47];
  if (pose === "cross") return [-side * 10, -62];
  const [l, r] = ARMS[pose] || ARMS.down;
  return side < 0 ? l : r;
}
const LEGS = {
  stand: [
    ["-6 -40", "-7 0"],
    ["6 -40", "7 0"],
  ],
  walk: [
    ["-5 -40", "-15 0"],
    ["5 -40", "13 -2"],
  ],
  run: [
    ["-5 -40", "-22 -8"],
    ["5 -40", "20 -4"],
  ],
  sit: [
    ["-6 -40", "-20 -38"],
    ["6 -40", "-8 -38"],
  ],
};

/**
 * One cast member. pose: arms (down|up|wave|out|hold|reach|point|carry|raise|hips|cross), legs (stand|walk|run|sit),
 * expr (smile|happy|sad|neutral|worried|open|proud). `extra` is markup drawn in the person's own coordinates, after
 * the body (for things they hold); `vest`/`apron` add clothing layers.
 */
export function person({
  x,
  y,
  s = 1,
  skin = SKIN[1],
  hair = HAIR.black,
  style = "short",
  shirt = C.teal,
  pants = C.ink,
  arms = "down",
  legs = "stand",
  expr = "smile",
  flip = false,
  extra = "",
  vest = null,
  apron = null,
  skirt = false,
  goggles = false,
} = {}) {
  const sx = flip ? -s : s;
  const legMarks = (LEGS[legs] || LEGS.stand)
    .map(
      ([a, b]) =>
        `<path d="M${a} L${b}" stroke="${pants}" stroke-width="8.5" stroke-linecap="round"/>`,
    )
    .join("");
  const shoes = (LEGS[legs] || LEGS.stand).map(([, b]) => {
    const [bx, by] = b.split(" ").map(Number);
    return `<ellipse cx="${bx + (bx < 0 ? -1 : 1)}" cy="${by + 1}" rx="5.5" ry="3" fill="${C.ink}"/>`;
  });
  const lower = skirt ? `<path d="M-13 -42 L-17 -22 H17 L13 -42Z" fill="${pants}"/>` : "";
  const torso = `<path d="M-13 -74 q0 -5 5 -5 h16 q5 0 5 5 v32 h-26z" fill="${shirt}" stroke="${C.ink}" stroke-width="1.5"/>`;
  const layer = vest
    ? `<path d="M-13 -72 h8 v30 h-8z M5 -72 h8 v30 h-8z" fill="${vest}" stroke="${C.ink}" stroke-width="1"/><path d="M-13 -58 h8 M5 -58 h8" stroke="${C.white}" stroke-width="2"/>`
    : apron
      ? `<path d="M-9 -68 h18 v28 h-18z" fill="${apron}" stroke="${C.ink}" stroke-width="1"/>`
      : "";
  const arm = (side) =>
    `<path d="${armPath(side, arms)}" stroke="${shirt}" stroke-width="7.5" stroke-linecap="round" fill="none"/>`;
  const hand = (side) => {
    const [hx, hy] = handAt(side, arms);
    return `<circle cx="${hx}" cy="${hy}" r="3.6" fill="${skin}" stroke="${C.ink}" stroke-width="1"/>`;
  };
  const g = goggles
    ? `<g><rect x="-9" y="-91" width="7" height="5" rx="2" fill="${C.skyDeep}" stroke="${C.ink}" stroke-width="1.2"/><rect x="2" y="-91" width="7" height="5" rx="2" fill="${C.skyDeep}" stroke="${C.ink}" stroke-width="1.2"/><path d="M-2 -89 h4" stroke="${C.ink}"/></g>`
    : "";
  return `<g transform="translate(${x} ${y}) scale(${sx} ${s})">${shadow(0, 0, 16)}${legMarks}${shoes.join("")}${lower}${hairBack(style, hair)}${arm(-1)}${arm(1)}${torso}${layer}<rect x="-3.5" y="-80" width="7" height="6" fill="${skin}"/><circle cx="0" cy="-89" r="13" fill="${skin}" stroke="${C.ink}" stroke-width="1.5"/>${hairFront(style, hair)}${face(expr, skin)}${g}${hand(-1)}${hand(1)}${extra}</g>`;
}

/** A face-only card for feelings (the whole picture is the face, so the expression reads at small sizes). */
export function bigFace(expr, { skin = SKIN[2], hair = HAIR.black, style = "short" } = {}) {
  return `<g transform="translate(80 196) scale(1.55)">${hairBack(style, hair)}<rect x="-13" y="-76" width="26" height="12" rx="4" fill="${C.teal}" stroke="${C.ink}" stroke-width="1.5"/><circle cx="0" cy="-89" r="13" fill="${skin}" stroke="${C.ink}" stroke-width="1.5"/>${hairFront(style, hair)}${face(expr, skin)}</g>`;
}
