// Future Language Lab — reactive SVG worlds for the world-simulation missions.
// A backdrop keyed by mission.sceneId, plus one layer per interaction type drawn from the world-sim.js result.
// Motion only happens on the render right after the student submits (`animate`), and never under reduced motion:
// every animated element is drawn at its FINAL position first, so a still frame carries the full meaning.
// Before the student writes, nothing here shows a route, an order, a cause, or which evidence supports what.

import { raw } from "../util.js";
import { C, H, W, clip, esc, pill } from "./world-scenes-kit.js";
import { routeLayer, sequenceLayer, stepsLayer } from "./world-scenes-flow.js";
import { choiceLayer, evidenceLayer } from "./world-scenes-machines.js";

const FONT = 'font-family="Atkinson Hyperlegible, system-ui, sans-serif"';

// ── Backdrops (one per scene) ────────────────────────────────────────────────────────────────────────────
const BACKDROPS = {
  "transit-hub": () => `<rect width="${W}" height="${H}" rx="18" fill="#e3eef2"/>
    <rect y="40" width="${W}" height="18" fill="#c9dbe3"/><rect y="330" width="${W}" height="30" fill="#d5dfe3"/>`,
  "robot-lab": () => `<rect width="${W}" height="${H}" rx="18" fill="#e9eef3"/>
    <rect y="270" width="${W}" height="90" fill="#cdd6de"/>
    <g stroke="#b7c3cd" stroke-width="2"><line x1="0" y1="270" x2="${W}" y2="270"/><line x1="60" y1="270" x2="40" y2="360"/><line x1="620" y1="270" x2="640" y2="360"/></g>
    <rect x="40" y="200" width="250" height="18" rx="9" fill="#8a99a6"/>`,
  "eco-station": () => `<rect width="${W}" height="${H}" rx="18" fill="#dcefe8"/>
    <path d="M0 150 Q170 130 340 150 T680 145 L680 360 L0 360 Z" fill="#b9dcb7"/>
    <g transform="translate(40 92)"><rect x="0" y="30" width="96" height="62" rx="6" fill="${C.cream}" stroke="${C.navy}" stroke-width="2.5"/>
      <polygon points="-8,32 48,0 104,32" fill="${C.teal}" stroke="${C.navy}" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="14" y="46" width="26" height="20" rx="3" fill="#b7e4dc" stroke="${C.navy}" stroke-width="2"/>
      <line x1="80" y1="0" x2="80" y2="-26" stroke="${C.navy}" stroke-width="2.5"/><circle cx="80" cy="-28" r="5" fill="${C.sun}" stroke="${C.navy}" stroke-width="2"/></g>
    <g stroke="${C.green}" stroke-width="3" stroke-linecap="round"><path d="M130 250 v-34 M140 252 v-26 M150 250 v-38"/><path d="M590 300 v-30 M600 302 v-22"/></g>`,
  market: () => `<rect width="${W}" height="${H}" rx="18" fill="#f6ecdc"/>
    <g>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${i * 100} 18 h100 v26 q-25 14 -50 0 q-25 14 -50 0 Z" fill="${i % 2 ? C.coral : C.sun}" opacity="0.8"/>`).join("")}</g>
    <rect y="318" width="${W}" height="42" fill="#e5d3b6"/>`,
  "comms-center": () => `<rect width="${W}" height="${H}" rx="18" fill="#dfe9f1"/>
    <path d="M60 330 Q340 250 620 330" fill="none" stroke="#b8cad8" stroke-width="2" stroke-dasharray="6 6"/>
    <circle cx="600" cy="60" r="16" fill="#ffffff" stroke="${C.navy}" stroke-width="2"/><rect x="576" y="54" width="48" height="12" rx="3" fill="${C.teal}" opacity="0.7"/>`,
  "space-station": () => `<rect width="${W}" height="${H}" rx="18" fill="#0e2236"/>
    <g fill="#ffffff" opacity="0.7">${[60, 150, 240, 330, 420, 510, 600].map((x, i) => `<circle cx="${x}" cy="${30 + ((i * 47) % 90)}" r="${1.2 + (i % 2)}"/>`).join("")}</g>
    <circle cx="90" cy="330" r="120" fill="#1f6f8b" opacity="0.55"/>`,
  "green-city": () => `<rect width="${W}" height="${H}" rx="18" fill="#e6f0ea"/>
    <g fill="#c7d3cc">${[20, 120, 470, 560].map((x, i) => `<rect x="${x}" y="${70 + (i % 2) * 30}" width="90" height="${200 - (i % 2) * 30}" rx="6"/>`).join("")}</g>
    <rect y="290" width="${W}" height="70" fill="#b9c4be"/>`,
  "digital-museum": () => `<rect width="${W}" height="${H}" rx="18" fill="#f1ede6"/>
    <rect x="40" y="40" width="600" height="20" rx="6" fill="#e0d6c6"/><rect y="300" width="${W}" height="60" fill="#e4dacb"/>
    <g fill="none" stroke="#d4c6ae" stroke-width="2"><rect x="60" y="80" width="80" height="100" rx="4"/><rect x="540" y="80" width="80" height="100" rx="4"/></g>`,
  "emergency-center": () => `<rect width="${W}" height="${H}" rx="18" fill="#eef0f3"/>
    <rect y="300" width="${W}" height="60" fill="#d8dde3"/>
    <rect x="460" y="312" width="190" height="34" rx="8" fill="${C.navy}"/>
    <text x="555" y="335" text-anchor="middle" ${FONT} font-size="14" font-weight="800" fill="#ffffff" letter-spacing="2">ALERT CENTER</text>`,
};

const STATUS_FILL = { success: C.teal, blocked: C.coral, partial: C.sun, idle: C.navy };

/** Discrete state the drawing depends on: two sims with the same signature draw the same world. */
function simSignature(mission, sim) {
  if (!sim) return `${mission.id}|none`;
  const keys = ["outcome", "path", "stop", "placed", "jamAt", "choice", "done", "streak", "claim", "support", "competing", "answered", "tilt"];
  return `${mission.id}|${JSON.stringify(keys.map((k) => sim[k] ?? null))}`;
}

function statusPill(statusText, outcome) {
  if (!statusText) return `<g data-fl-ws-status></g>`;
  const fill = STATUS_FILL[outcome] || C.navy;
  return `<g data-fl-ws-status class="fl-ws-status-pill">${pill(18, 32, clip(statusText, 50), { anchor: "start", fill, ink: outcome === "partial" ? C.navy : C.white, stroke: fill, size: 14, cls: "fl-ws-lbl" })}</g>`;
}

function svgMarkup(mission, sim, { pick, animate = false, statusText = "" }) {
  const ia = mission.interaction;
  const revealed = Boolean(sim);
  const backdrop = (BACKDROPS[mission.sceneId] || BACKDROPS["comms-center"])();
  const opts = { pick, animate, revealed };
  const layer =
    ia.type === "route"
      ? routeLayer(mission, sim, opts)
      : ia.type === "sequence"
        ? sequenceLayer(mission, sim, opts)
        : ia.type === "choice"
          ? choiceLayer(mission, sim, opts)
          : ia.type === "steps"
            ? stepsLayer(mission, sim, opts)
            : ia.type === "evidence"
              ? evidenceLayer(mission, sim, opts)
              : "";
  const outcome = sim?.outcome || "idle";
  const title = pick(mission.title.en, mission.title.es);
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="fl-stage-svg fl-ws-svg fl-wsx fl-wsx--${ia.type}${animate ? " is-fresh" : ""}" role="img" aria-label="${esc(`${title}. ${statusText}`)}" data-outcome="${outcome}" data-fl-sig="${esc(simSignature(mission, sim))}">
    ${backdrop}${layer}${statusPill(statusText, outcome)}
  </svg>`;
}

/**
 * The full world for a mission with an `interaction`.
 * @param {object} mission
 * @param {object|null} sim     simulateWorld() result from the last submitted draft (null before the first try)
 * @param {{pick:(en:string,es:string)=>string, animate?:boolean, statusText?:string}} opts
 */
export function renderSimWorldSVG(mission, sim, { pick, animate = false, statusText = "" }) {
  return raw(svgMarkup(mission, sim, { pick, animate, statusText }));
}

/** Parses one SVG string into a node owned by `doc` (HTML parser, so no XML namespace pitfalls). */
function parseSvg(markup, doc) {
  if (typeof DOMParser !== "function") return null;
  const parsed = new DOMParser().parseFromString(`<!doctype html><body>${markup}</body>`, "text/html");
  const svg = parsed.body.querySelector("svg");
  return svg ? doc.importNode(svg, true) : null;
}

/**
 * Live preview: update an already-rendered world in place (never animates). When the drawn state is unchanged
 * only the status pill and the accessible name are patched; otherwise ONLY the inner <svg> node is swapped for a
 * freshly parsed one, so the wrapper `visEl` and its listeners stay. Returns true when the world was updated.
 * @param {Element} visEl  the element that contains the world's <svg> (e.g. .fl-stage-visual)
 */
export function patchSimWorld(visEl, mission, sim, { pick, statusText = "" }) {
  if (!visEl || !mission?.interaction) return false;
  const current = visEl.querySelector("svg.fl-ws-svg");
  const doc = visEl.ownerDocument;
  if (!current || !doc) return false;
  const outcome = sim?.outcome || "idle";
  const sig = simSignature(mission, sim);
  if (current.getAttribute("data-fl-sig") === sig) {
    const title = pick(mission.title.en, mission.title.es);
    current.setAttribute("aria-label", `${title}. ${statusText}`);
    current.setAttribute("data-outcome", outcome);
    current.classList.remove("is-fresh");
    const oldPill = current.querySelector("[data-fl-ws-status]");
    const tmp = parseSvg(`<svg>${statusPill(statusText, outcome)}</svg>`, doc);
    const nextPill = tmp?.querySelector("[data-fl-ws-status]");
    if (oldPill && nextPill) oldPill.replaceWith(nextPill);
    return true;
  }
  const next = parseSvg(svgMarkup(mission, sim, { pick, animate: false, statusText }), doc);
  if (!next) return false;
  current.replaceWith(next);
  return true;
}
