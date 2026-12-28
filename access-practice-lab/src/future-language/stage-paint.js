// Future Language Lab: painted sets for the story films and painted people and plans for the councils.
//
// All files sit beside the mission paintings: set-<place>.webp (1280×720) and set-<place>-card.webp (560×315),
// person-<name>-face.webp (192×192), plan-<mission>-<option>.webp (480×270). The first place in a film mission is the
// mission's own painting. Every picture is decoration: the words beside it always say the same thing, and the drawn
// stage under it still shows if a painting cannot load.
// Pure functions: safe to import in Node.

import { html, raw } from "../util.js";
import { faceHTML, missionHasArt } from "./mission-art.js";

const DIR = "/access-practice-lab/pictures/future-language/missions";
const V = "?v=1";

export const slug = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Places painted as an empty set. */
export const SETS = [
  "cozy-porch",
  "living-room-tent",
  "sunny-park",
  "sandy-beach",
  "backyard-fence",
  "sunny-greenhouse",
  "playground",
  "spring-forest",
  "berry-hill",
  "lunchroom",
  "classroom-door",
  "harbor-lighthouse",
  "rooftop-observatory",
  "old-gymnasium",
  "community-library",
  "harbor-overpass",
  "brick-alleyway",
  "community-plaza",
  "school-auditorium",
  "rooftop-at-night",
  "corner-store",
  "unfamiliar-bus-stop",
  "night-market",
];

/** The painting for a film's place: { src, thumb, own }, or null when only the drawn stage exists. */
export function setArt(mission, setting) {
  if (setting === mission.settings?.[0] && missionHasArt(mission.id))
    return {
      src: `${DIR}/${mission.id}.webp${V}`,
      thumb: `${DIR}/${mission.id}-card.webp${V}`,
      own: true,
    };
  const s = slug(setting);
  return SETS.includes(s)
    ? { src: `${DIR}/set-${s}.webp${V}`, thumb: `${DIR}/set-${s}-card.webp${V}`, own: false }
    : null;
}

/** Where the camera goes in scenes 2 and 3 of a mission's own painting, as [x%, y%]. Scene 1 is the wide shot. */
const SHOTS = {
  "dk-sunny-picnic": [
    [30, 62],
    [72, 30],
  ],
  "dk-bubble-day": [
    [38, 22],
    [74, 45],
  ],
  "d1-lost-kite": [
    [32, 38],
    [74, 62],
  ],
  "d1-sleepy-bear": [
    [18, 40],
    [80, 55],
  ],
  "d23-garden-mystery": [
    [28, 88],
    [70, 30],
  ],
  "d23-new-friend": [
    [24, 42],
    [80, 48],
  ],
  "d35-lost-compass": [
    [36, 90],
    [84, 40],
  ],
  "d35-time-capsule-story": [
    [68, 74],
    [44, 50],
  ],
  "d68-two-perspectives": [
    [16, 66],
    [88, 50],
  ],
  "d68-documentary-script": [
    [48, 46],
    [90, 80],
  ],
  "d68b-blackout-night": [
    [18, 60],
    [66, 62],
  ],
  "d68b-wrong-stop": [
    [74, 48],
    [92, 30],
  ],
};
const SET_SHOTS = [
  [24, 66],
  [78, 52],
];

/** Inline style for the camera in scene `act` (0-2). The point stays in frame, so no edge ever shows. */
export function shotStyle(mission, art, act) {
  if (!act) return "transform-origin:50% 50%;transform:none";
  const [x, y] = ((art?.own && SHOTS[mission.id]) || SET_SHOTS)[act - 1];
  return `transform-origin:${x}% ${y}%;transform:scale(1.45)`;
}

/** Light over a painting for the chosen mood (320×180 user space). */
export function paintedMood(mood) {
  if (mood === "stormy")
    return `<rect width="320" height="180" fill="#0f2740" opacity=".42"/><g class="fl-amb fl-amb--rain" stroke="#dfeeee" stroke-width=".7" stroke-linecap="round" opacity=".5">${Array.from(
      { length: 46 },
      (_, i) => {
        const x = (i * 61) % 332;
        const y = (i * 37) % 176;
        return `<path d="M${x} ${y} l-3 11"/>`;
      },
    ).join("")}</g>`;
  if (mood === "sunset")
    return `<rect width="320" height="180" fill="url(#fl-th-sunset)" style="mix-blend-mode:soft-light"/><rect width="320" height="180" fill="url(#fl-th-sunset)" opacity=".3"/>`;
  return `<rect class="fl-amb fl-amb--glow" width="320" height="180" fill="url(#fl-th-sun)"/>`;
}

export const MOOD_DEFS = `<linearGradient id="fl-th-sunset" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c85a38"/><stop offset=".7" stop-color="#f0b443"/><stop offset="1" stop-color="#17324d"/></linearGradient>
  <radialGradient id="fl-th-sun" cx=".85" cy="0" r=".9"><stop offset="0" stop-color="#fff3cf" stop-opacity=".5"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>`;

// ── Councils ───────────────────────────────────────────────────────────────────────────────────
/** Council members who are not the main person in their mission's painting. */
const PERSON = {
  "Science Club": "science-club",
  "Nina's Family": "ninas-family",
  "Coach Devon": "coach-devon",
  "Green Club": "green-club",
  "Dr. Patel (Public Health)": "dr-patel",
  "Youth Climate Coalition": "youth-climate",
  "Water Chemistry Team": "water-team",
  "Ship Safety Officer": "ship-safety",
};
/** The painted portrait of a council member. */
export function personHTML(mission, name, mood = "thinking") {
  const p = PERSON[name];
  if (!p) return faceHTML(mission.id, { mood });
  return html`<span class="fl-char fl-char--painted" data-painted data-mood="${mood}" aria-hidden="true"
    ><span class="fl-face"><img src="${raw(`${DIR}/person-${p}-face.webp${V}`)}" style="inline-size:100%;inset:0" alt="" decoding="async" /></span
  ></span>`;
}

// The supply plans are about shares of one ship deck, so they are drawn to scale: every block is as long as its share.
const DECK = {
  equal: [["water", 400, "33%"], ["coral", 400, "33%"], ["drone", 400, "33%"]],
  weighted: [["water", 600, "50%"], ["coral", 360, "30%"], ["drone", 240, "20%"]],
  shared: [["water", 340, ""], ["coral", 340, ""], ["drone", 340, ""], ["free", 180, ""]],
};
const GEAR = {
  water: ["#1fa6a2", '<path d="M0-24C13-6 17 2 17 10A17 17 0 0 1-17 10C-17 2-13-6 0-24Z" fill="#e6f7f5"/>'],
  coral: ["#d9705a", '<path d="M0 26V-4M0 12Q-18 8-18-10M0 6Q18 2 18-16M0-4Q-8-10-7-22M0-4Q8-10 7-22" fill="none" stroke="#fdeee9" stroke-width="7" stroke-linecap="round"/>'],
  drone: ["#f2c15b", '<path d="M-20-12L20 12M20-12L-20 12" stroke="#17324d" stroke-width="5"/><g fill="#fff8e6" stroke="#17324d" stroke-width="3"><circle cx="-20" cy="-13" r="9"/><circle cx="20" cy="-13" r="9"/><circle cx="-20" cy="13" r="9"/><circle cx="20" cy="13" r="9"/><rect x="-9" y="-7" width="18" height="14" rx="4"/></g>'],
  free: ["#f7f4ec", '<circle r="19" fill="none" stroke="#c85a38" stroke-width="10"/><circle r="19" fill="none" stroke="#fff" stroke-width="10" stroke-dasharray="12 17.8"/>'],
};
function deckHTML(id) {
  let x = 62;
  const blocks = DECK[id]
    .map(([kind, kg, label]) => {
      const w = (kg / 1200) * 330;
      const [fill, gear] = GEAR[kind];
      const at = x + w / 2;
      x += w;
      return `<rect x="${(at - w / 2 + 3).toFixed(1)}" y="84" width="${(w - 6).toFixed(1)}" height="102" rx="9" fill="${fill}"${kind === "free" ? ' stroke="#17324d" stroke-width="3" stroke-dasharray="7 6"' : ""}/><g transform="translate(${at.toFixed(1)} ${label ? 118 : 135}) scale(${w < 60 ? 0.8 : 1})">${gear}</g>${label ? `<text x="${at.toFixed(1)}" y="174" text-anchor="middle" font-size="25" font-weight="800" fill="#17324d">${label}</text>` : ""}`;
    })
    .join("");
  const pack =
    id === "shared"
      ? '<path d="M108 208H296M108 208V188M202 226V188M296 208V188" fill="none" stroke="#f2c15b" stroke-width="6"/><rect x="176" y="198" width="52" height="28" rx="6" fill="#17324d" stroke="#f2c15b" stroke-width="4"/><path d="M204 201L195 213H203L200 223L210 210H202Z" fill="#f2c15b"/>'
      : "";
  return html`<svg class="fl-option-paint" viewBox="-13 0 480 270" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${raw(
    `<rect x="-13" width="493" height="270" fill="#1d5a74"/><path d="M0 32q30-14 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0M0 252q30-14 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0" fill="none" stroke="#4f93a6" stroke-width="5"/><path d="M34 50H392Q446 92 462 135Q446 178 392 238H34Q22 226 22 210V78Q22 60 34 50Z" fill="#d8b483" stroke="#17324d" stroke-width="7"/><path d="M30 76H418M30 104H442M30 135H456M30 166H442M30 210H416" stroke="#c39a64" stroke-width="3"/>${blocks}${pack}`,
  )}</svg>`;
}

/** The picture of one plan: a painting, or the ship deck drawn to scale. Decoration: the card's words say the plan. */
export function planHTML(missionId, optionId) {
  if (missionId === "c68-research-supply-council" && DECK[optionId]) return deckHTML(optionId);
  return html`<img class="fl-option-paint" src="${raw(`${DIR}/plan-${missionId}-${optionId}.webp${V}`)}" width="480" height="270" alt="" decoding="async" />`;
}
