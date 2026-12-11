// Future Language Lab — the Passport Atlas: an illustrated harbor archipelago where each of the six labs is an
// island. An island brightens and sprouts one landmark per finished mission (empty plots show what is left), and a
// gold wax seal lands on an island once every mission in that lab is finished. The map is decoration
// (aria-hidden); the list of six island buttons beside it carries the same facts as text and is what the student
// uses. Progress comes from labProgress() (engine-progress.js), the only place it is decided.

import { html, raw } from "../util.js";
import { ALL_MISSIONS, systemMeta } from "./catalog.js";
import { labProgress } from "./engine-progress.js";

const NAVY = "#15324a";
const SEA = "#e3f2ee";
const SUN = "#f0b443";
const BRASS = "#b98a2e";

// Island layout in a 680 x 380 harbor: centre, rough radius, and the landmark each lab grows.
const ISLANDS = Object.freeze({
  worlds: { x: 130, y: 110, r: 78, mark: "tree" },
  simulations: { x: 340, y: 80, r: 70, mark: "turbine" },
  encounters: { x: 550, y: 115, r: 76, mark: "house" },
  voice: { x: 560, y: 280, r: 70, mark: "tower" },
  director: { x: 340, y: 285, r: 74, mark: "flag" },
  council: { x: 125, y: 280, r: 70, mark: "dome" },
});

const LANDMARKS = {
  tree: (on) =>
    `<path d="M0 0 v-10" stroke="${NAVY}" stroke-width="2"/><circle cy="-15" r="8" fill="${on ? "#2a7f56" : "none"}" stroke="${NAVY}" stroke-width="1.5"/>`,
  turbine: (on) =>
    `<path d="M0 0 v-22" stroke="${NAVY}" stroke-width="2"/><path d="M0 -22 l2 -10 h-4 z M0 -22 l-9 5 l2 2 z M0 -22 l9 5 l-2 2 z" fill="${on ? "#0d7a74" : "none"}" stroke="${NAVY}" stroke-width="1"/>`,
  house: (on) =>
    `<rect x="-8" y="-12" width="16" height="12" fill="${on ? "#fafcff" : "none"}" stroke="${NAVY}" stroke-width="1.5"/><path d="M-10 -12 l10 -9 l10 9 z" fill="${on ? "#c85a38" : "none"}" stroke="${NAVY}" stroke-width="1.5"/>`,
  tower: (on) =>
    `<path d="M-5 0 l2 -24 h6 l2 24 z" fill="${on ? "#fafcff" : "none"}" stroke="${NAVY}" stroke-width="1.5"/><circle cy="-27" r="4" fill="${on ? SUN : "none"}" stroke="${NAVY}" stroke-width="1.5"/>`,
  flag: (on) =>
    `<path d="M0 0 v-22" stroke="${NAVY}" stroke-width="2"/><path d="M0 -22 l12 4 l-12 5 z" fill="${on ? "#1fa6a2" : "none"}" stroke="${NAVY}" stroke-width="1.2"/>`,
  dome: (on) =>
    `<path d="M-10 0 a10 10 0 0 1 20 0 z" fill="${on ? "#fde18c" : "none"}" stroke="${NAVY}" stroke-width="1.5"/><path d="M0 -10 v-6" stroke="${NAVY}" stroke-width="1.5"/>`,
};

/** A gold wax seal centred on (0,0) with radius r. Decorative. */
function sealShape(r = 22) {
  const pts = [];
  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * i) / 12;
    const rr = i % 2 ? r * 0.9 : r;
    pts.push(`${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(" ")}" fill="${SUN}" stroke="${BRASS}" stroke-width="2"/>
    <circle r="${(r * 0.68).toFixed(1)}" fill="none" stroke="${BRASS}" stroke-width="1.5"/>
    <path d="M0 ${(-r * 0.42).toFixed(1)} l${(r * 0.12).toFixed(1)} ${(r * 0.27).toFixed(1)} h${(r * 0.3).toFixed(1)} l-${(r * 0.24).toFixed(1)} ${(r * 0.18).toFixed(1)} l${(r * 0.1).toFixed(1)} ${(r * 0.3).toFixed(1)} l-${(r * 0.28).toFixed(1)} -${(r * 0.18).toFixed(1)} l-${(r * 0.28).toFixed(1)} ${(r * 0.18).toFixed(1)} l${(r * 0.1).toFixed(1)} -${(r * 0.3).toFixed(1)} l-${(r * 0.24).toFixed(1)} -${(r * 0.18).toFixed(1)} h${(r * 0.3).toFixed(1)} z" fill="${BRASS}"/>`;
}

function islandSVG(p) {
  const isl = ISLANDS[p.id];
  if (!isl) return "";
  const frac = p.total ? p.done / p.total : 0;
  const land = frac >= 1 ? "#9fd6b3" : frac > 0 ? "#c4e3c9" : "#d9dfd6";
  const sand = frac > 0 ? "#f3e2b8" : "#e6e1d6";
  const { x, y, r } = isl;
  const shape = `M${x - r} ${y} q${r * 0.2} ${-r * 0.75} ${r} ${-r * 0.62} q${r * 0.85} ${r * 0.1} ${r * 0.95} ${r * 0.55} q${-r * 0.1} ${r * 0.62} ${-r * 0.9} ${r * 0.6} q${-r * 0.95} ${r * 0.02} ${-r * 1.05} ${-r * 0.53} z`;
  const slots = Math.max(1, p.total);
  const cols = slots > 5 ? Math.ceil(slots / 2) : slots;
  const marks = Array.from({ length: slots }, (_, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const mx = x - (cols - 1) * 13 + col * 26;
    const my = y + 6 + row * 26 - (slots > cols ? 10 : 0);
    const on = i < p.done;
    return `<g transform="translate(${mx.toFixed(1)} ${my.toFixed(1)})" opacity="${on ? 1 : 0.35}">${LANDMARKS[isl.mark](on)}</g>`;
  }).join("");
  const glow =
    frac > 0
      ? `<ellipse cx="${x}" cy="${y}" rx="${r + 14}" ry="${r * 0.8}" fill="${SUN}" opacity="${(0.1 + frac * 0.18).toFixed(2)}"/>`
      : "";
  const seal =
    frac >= 1
      ? `<g transform="translate(${x + r * 0.78} ${y - r * 0.55})">${sealShape(20)}</g>`
      : "";
  return `<g>${glow}<path d="${shape}" fill="${sand}" stroke="${NAVY}" stroke-width="2" transform="translate(0 5)" opacity="0.8"/>
    <path d="${shape}" fill="${land}" stroke="${NAVY}" stroke-width="2"/>${marks}${seal}</g>`;
}

function harborSVG(progress) {
  const waves = [40, 200, 360, 520]
    .map(
      (x, i) =>
        `<path d="M${x} ${190 + (i % 2) * 14} q10 -6 20 0 t20 0" fill="none" stroke="#1fa6a2" stroke-width="2" opacity="0.45"/>`,
    )
    .join("");
  const routes = `<path d="M205 130 Q270 190 340 200 Q410 190 480 130 M200 270 Q270 230 340 220 Q410 230 490 270 M340 150 V200" fill="none" stroke="${NAVY}" stroke-width="1.5" stroke-dasharray="3 7" opacity="0.4"/>`;
  return `<svg viewBox="0 0 680 380" aria-hidden="true" focusable="false">
    <rect width="680" height="380" rx="18" fill="${SEA}"/>${waves}${routes}
    <g transform="translate(340 205)"><circle r="16" fill="#fafcff" stroke="${NAVY}" stroke-width="2"/><path d="M0 -10 v20 M-10 0 h20" stroke="${NAVY}" stroke-width="2"/><path d="M0 -10 l-3 6 h6 z" fill="#c85a38"/></g>
    ${progress.systems.map(islandSVG).join("")}
  </svg>`;
}

/**
 * The Passport Atlas for a grade band. Island buttons carry `data-fl-atlas-lab="<systemId>"` (the view routes them,
 * e.g. to the hub filtered to that lab).
 */
export function passportAtlasHTML(I, band, state) {
  const progress = labProgress(state || { evidence: [] }, band, ALL_MISSIONS);
  const sealed = progress.systems.filter((p) => p.total && p.done >= p.total).length;
  return html`<section class="fl-atlas" aria-labelledby="flAtlasTitle">
    <div class="fl-atlas-map">${raw(harborSVG(progress))}</div>
    <div class="fl-atlas-copy">
      <h2 id="flAtlasTitle">${I.T("Language Atlas", "Atlas del Lenguaje")}</h2>
      <p>
        ${I.T(
          `${progress.doneTotal} of ${progress.missionTotal} missions finished · ${sealed} of 6 islands sealed.`,
          `${progress.doneTotal} de ${progress.missionTotal} misiones terminadas · ${sealed} de 6 islas selladas.`,
        )}
      </p>
      <ul class="fl-atlas-list" role="list">
        ${progress.systems.map((p) => {
          const sys = systemMeta(p.id);
          const done = p.total && p.done >= p.total;
          return html`<li>
            <button
              type="button"
              class="fl-atlas-btn${p.done ? " is-lit" : ""}${done ? " is-sealed" : ""}"
              data-fl-atlas-lab="${p.id}"
            >
              <span class="fl-atlas-pin" aria-hidden="true"></span>
              <span
                >${I.T(sys.en, sys.es)}
                <small
                  >${I.T(`${p.done} of ${p.total} missions`, `${p.done} de ${p.total} misiones`)}${done ? I.T(" · sealed", " · sellada") : ""}</small
                ></span
              >
            </button>
          </li>`;
        })}
      </ul>
    </div>
  </section>`;
}

/** A gold wax-seal stamp for the mission-complete card: decorative SVG plus its text twin. Presses in once. */
export function waxSealHTML(I, mission) {
  const title = mission ? I.S(mission.title.en, mission.title.es) : "";
  return html`<div class="fl-wax-seal">
    <svg class="fl-seal-press" viewBox="-44 -44 88 88" aria-hidden="true" focusable="false">
      ${raw(sealShape(40))}
    </svg>
    <p class="fl-wax-seal-text">
      <strong>${I.T("Sealed in your passport", "Sellado en tu pasaporte")}</strong>
      ${title ? html`<span class="visually-hidden">: ${title}</span>` : ""}
    </p>
  </div>`;
}
