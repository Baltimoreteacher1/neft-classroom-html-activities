// Illustrated Family Moment stages. SVG first (space is not the math content).
// Each place is a room families recognize; spots map to talk turns.
import { html, raw } from "../util.js";

export const SCENE_SPOTS = {
  dinner: { plate: [34, 70], pitcher: [70, 52], window: [84, 22] },
  walk: { tree: [18, 48], sign: [72, 58], sky: [62, 18] },
  car: { road: [50, 82], glass: [50, 38], bag: [78, 62] },
  chores: { sink: [28, 58], basket: [72, 62], soap: [48, 72] },
  bedtime: { lamp: [16, 48], book: [48, 62], moon: [82, 18] },
  waiting: { chair: [28, 62], clock: [72, 22], door: [86, 52] },
};

const pair = (I, o) => (o && typeof o === "object" ? I.T(o.en, o.es) : "");

function svg(inner) {
  return `<svg class="fam-scene-svg" viewBox="0 0 720 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" focusable="false">${inner}</svg>`;
}

const SCENES = {
  dinner: () => `
  <rect width="720" height="360" fill="#F7F4EC"/>
  <rect y="0" width="720" height="150" fill="#17324D"/>
  <rect y="90" width="720" height="70" fill="#2a5478"/>
  <rect y="140" width="720" height="20" fill="#F2C15B"/>
  <rect x="430" y="48" width="220" height="140" rx="8" fill="#d7e8ea" stroke="#17324D" stroke-width="6"/>
  <rect x="448" y="64" width="88" height="108" fill="#7eb8b4"/>
  <rect x="548" y="64" width="84" height="108" fill="#f4d48a"/>
  <path d="M0 220 Q180 180 360 210 T720 200 L720 360 L0 360Z" fill="#1FA6A2"/>
  <ellipse cx="360" cy="268" rx="250" ry="70" fill="#8a5a2b"/>
  <ellipse cx="360" cy="258" rx="230" ry="52" fill="#e8c48a"/>
  <ellipse cx="250" cy="250" rx="58" ry="22" fill="#f4efe4" stroke="#17324D" stroke-width="3"/>
  <ellipse cx="250" cy="248" rx="36" ry="12" fill="#F2765A"/>
  <ellipse cx="470" cy="246" rx="58" ry="22" fill="#f4efe4" stroke="#17324D" stroke-width="3"/>
  <rect x="500" y="198" width="38" height="52" rx="10" fill="#1FA6A2" stroke="#17324D" stroke-width="3"/>
  <ellipse cx="519" cy="198" rx="22" ry="10" fill="#17324D"/>
  <circle cx="160" cy="168" r="18" fill="#F2C15B"/>`,
  walk: () => `
  <rect width="720" height="360" fill="#8ec8c6"/>
  <rect y="180" width="720" height="180" fill="#F7F4EC"/>
  <circle cx="560" cy="70" r="42" fill="#F2C15B"/>
  <path d="M0 250 L140 150 L240 250 Z" fill="#17324D"/>
  <path d="M80 250 L200 110 L320 250 Z" fill="#1FA6A2"/>
  <rect x="168" y="210" width="22" height="90" fill="#5a3820"/>
  <ellipse cx="178" cy="180" rx="70" ry="86" fill="#247b4a"/>
  <path d="M-20 300 Q220 250 420 290 T760 280 L760 360 L-20 360Z" fill="#c9b48a"/>
  <path d="M40 310 Q200 280 380 308 T700 300" fill="none" stroke="#17324D" stroke-width="10" stroke-linecap="round"/>
  <rect x="500" y="200" width="70" height="50" rx="6" fill="#F7F4EC" stroke="#17324D" stroke-width="5"/>
  <path d="M535 250 L535 300" stroke="#17324D" stroke-width="8"/>`,
  car: () => `
  <rect width="720" height="220" fill="#17324D"/>
  <rect y="140" width="720" height="80" fill="#2a5478"/>
  <rect y="220" width="720" height="140" fill="#3a4654"/>
  <path d="M0 228 H720" stroke="#F2C15B" stroke-width="6" stroke-dasharray="28 22"/>
  <path d="M70 250 Q180 110 360 108 T650 250 L620 318 Q360 350 100 318Z" fill="#17324D"/>
  <path d="M140 248 Q240 138 360 136 T580 248 L560 268 Q360 286 160 268Z" fill="#8ec8c6" opacity=".85"/>
  <rect x="250" y="250" width="220" height="18" rx="4" fill="#1FA6A2"/>
  <ellipse cx="560" cy="250" rx="34" ry="42" fill="#F2765A" stroke="#17324D" stroke-width="4"/>
  <circle cx="180" cy="318" r="28" fill="#24323F"/>
  <circle cx="540" cy="318" r="28" fill="#24323F"/>
  <circle cx="180" cy="318" r="12" fill="#F7F4EC"/>
  <circle cx="540" cy="318" r="12" fill="#F7F4EC"/>`,
  chores: () => `
  <rect width="720" height="360" fill="#e8f1ee"/>
  <rect y="0" width="720" height="90" fill="#17324D"/>
  <rect x="40" y="110" width="280" height="170" rx="12" fill="#d7e8ea" stroke="#17324D" stroke-width="6"/>
  <ellipse cx="180" cy="200" rx="90" ry="28" fill="#7eb8b4"/>
  <rect x="70" y="168" width="220" height="16" rx="8" fill="#1FA6A2"/>
  <rect x="430" y="150" width="220" height="140" rx="16" fill="#F2C15B" stroke="#17324D" stroke-width="5"/>
  <ellipse cx="540" cy="200" rx="70" ry="18" fill="#F7F4EC"/>
  <rect x="140" y="250" width="70" height="40" rx="12" fill="#F2765A" stroke="#17324D" stroke-width="3"/>
  <rect x="0" y="300" width="720" height="60" fill="#c9b48a"/>`,
  bedtime: () => `
  <rect width="720" height="360" fill="#17324D"/>
  <circle cx="590" cy="70" r="36" fill="#F7F4EC"/>
  <circle cx="578" cy="62" r="28" fill="#17324D"/>
  <rect x="80" y="200" width="560" height="140" rx="20" fill="#2a5478"/>
  <ellipse cx="360" cy="250" rx="200" ry="50" fill="#F7F4EC"/>
  <rect x="60" y="120" width="70" height="90" rx="8" fill="#F2C15B"/>
  <rect x="82" y="90" width="26" height="36" fill="#1FA6A2"/>
  <rect x="300" y="210" width="90" height="58" rx="6" fill="#F2765A" stroke="#F7F4EC" stroke-width="3"/>
  <path d="M300 220 Q345 200 390 220" fill="none" stroke="#F7F4EC" stroke-width="3"/>
  <circle cx="160" cy="70" r="3" fill="#F2C15B"/>
  <circle cx="240" cy="40" r="2" fill="#F7F4EC"/>
  <circle cx="420" cy="56" r="2.5" fill="#F2C15B"/>`,
  waiting: () => `
  <rect width="720" height="360" fill="#F7F4EC"/>
  <rect y="0" width="720" height="160" fill="#d7e8ea"/>
  <rect x="520" y="70" width="140" height="230" rx="8" fill="#17324D"/>
  <rect x="548" y="110" width="84" height="150" rx="4" fill="#1FA6A2"/>
  <circle cx="520" cy="70" r="36" fill="#F7F4EC" stroke="#17324D" stroke-width="6"/>
  <path d="M520 70 L520 50" stroke="#17324D" stroke-width="4" stroke-linecap="round"/>
  <path d="M520 70 L536 70" stroke="#F2765A" stroke-width="4" stroke-linecap="round"/>
  <rect x="80" y="200" width="140" height="90" rx="10" fill="#F2C15B" stroke="#17324D" stroke-width="5"/>
  <rect x="250" y="210" width="140" height="80" rx="10" fill="#8ec8c6" stroke="#17324D" stroke-width="5"/>
  <rect y="300" width="720" height="60" fill="#c9b48a"/>`,
};

export function sceneSVG(place) {
  const draw = SCENES[place] || SCENES.dinner;
  return raw(svg(draw()));
}

export function sceneStageHTML(I, { place, spots = [], activeSpot = "", minutes = 5, label }) {
  const layout = SCENE_SPOTS[place] || {};
  const caption = html`${pair(I, label)} · ${I.T(`${minutes} minutes`, `${minutes} minutos`)}`;
  return html`<figure
    class="fam-moment-stage fam-moment-stage--${place}"
    data-fam-moment-stage="${place}"
  >
    ${sceneSVG(place)}
    <div class="fam-moment-hotspots">
      ${spots.map((s, i) => {
        const [x, y] = layout[s.id] || [20 + i * 28, 55];
        const on = s.id === activeSpot;
        return html`<button
          type="button"
          class="fam-spot${on ? " is-on" : ""}"
          style="left:${x}%;top:${y}%"
          data-fam-moment-spot="${s.id}"
          data-fam-moment-turn="${i}"
          aria-pressed="${on ? "true" : "false"}"
        >
          <span class="fam-spot-pulse" aria-hidden="true"></span>
          <span class="fam-spot-label">${pair(I, s.label)}</span>
        </button>`;
      })}
    </div>
    <figcaption>${caption}</figcaption>
  </figure>`;
}

export function placeThumbHTML(place) {
  return html`<span class="fam-place-thumb fam-place-thumb--${place}" aria-hidden="true"
    >${sceneSVG(place)}</span
  >`;
}

/** Map spot order to turn index; 2-minute mode always uses turn 0. */
export function turnIndexForSpot(spots, spotId, turnCount, minutes = 5) {
  if (minutes === 2 || !turnCount) return 0;
  const i = (spots || []).findIndex((s) => s.id === spotId);
  if (i < 0) return -1;
  return Math.min(i, turnCount - 1);
}

export function sceneHTML(I, placeId, spots = [], { activeSpot = "", minutes = 5, label } = {}) {
  return sceneStageHTML(I, { place: placeId, spots, activeSpot, minutes, label });
}

export function sceneIdsMatchPlaces(placeIds) {
  const sceneIds = Object.keys(SCENE_SPOTS);
  return (
    placeIds.length === sceneIds.length &&
    placeIds.every((id) => sceneIds.includes(id) && SCENES[id])
  );
}
