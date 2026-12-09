// Future Language Lab — simulation drawings for urban-energy and ecosystem-balance (6-8).
// Same contract as sim-models-a.js: pure geometry from vars/out, a fixed template, no invented numbers.

import { ALL_MISSIONS } from "./catalog.js";
import { a, clamp, dialArc, FONT, mix, num, r1, show, simFrame, t } from "./sim-kit.js";
import { FISH_MAX, missionTargets } from "./wetland-model.js";

// ── Urban energy ────────────────────────────────────────────────────────────────────
// Targets as the mission states them ("cut emissions by at least 45% ... reliability at 85% or higher ... strict
// $95M budget"); runSimulationModel("urban-energy").balanced applies the same three lines.
const ENERGY = { emissions: 45, reliability: 85, cost: 95, costMax: 130 };
const DIALS = [
  { id: "em", cx: 120, lo: ENERGY.emissions / 100, hi: 1 },
  { id: "rel", cx: 340, lo: ENERGY.reliability / 100, hi: 1 },
  { id: "cost", cx: 560, lo: 0, hi: ENERGY.cost / ENERGY.costMax },
];
const DIAL_CY = 294;
const DIAL_R = 58;

export function energyGeometry(vars, out) {
  const solar = clamp(num(vars?.solar, 35), 0, 100);
  const storage = clamp(num(vars?.storage, 25), 0, 100);
  const em = num(out?.emissionsDrop, 0);
  const rel = num(out?.reliability, 0);
  const cost = num(out?.costM, 0);
  const vals = { em: em / 100, rel: rel / 100, cost: cost / ENERGY.costMax };
  const ok = {
    em: em >= ENERGY.emissions,
    rel: rel >= ENERGY.reliability,
    cost: cost <= ENERGY.cost,
  };
  const g = {
    battery: {
      style: `transform-origin:0px 190px;transform:scaleY(${(storage / 100).toFixed(3)})`,
    },
    cloud: {
      style: `transform-origin:640px 112px;transform:scale(${Math.max(0.14, 1 - em / 100).toFixed(3)});opacity:${r1(0.35 + 0.6 * (1 - em / 100))}`,
    },
    "em-text": { text: `-${em}%` },
    "rel-text": { text: `${rel}%` },
    "cost-text": { text: `$${cost}M` },
  };
  for (const d of DIALS) {
    const v = clamp(vals[d.id], 0, 1);
    g[`${d.id}-needle`] = {
      style: `transform-origin:${d.cx}px ${DIAL_CY}px;transform:rotate(${r1(-90 + 180 * v)}deg)`,
    };
    g[`${d.id}-hub`] = { style: `fill:${ok[d.id] ? "#2fa36c" : "#c85a38"}` };
  }
  for (let i = 0; i < 10; i++)
    g[`panel-${i}`] = { style: `opacity:${i < Math.round(solar / 10) ? 1 : 0.22}` };
  return g;
}

export function energyTemplate(g) {
  const panels = Array.from({ length: 10 }, (_, i) => {
    const x = 196 + (i % 5) * 30;
    const y = 146 + Math.floor(i / 5) * 24;
    return `<rect x="${x}" y="${y}" width="26" height="18" rx="2" fill="#1f7fa0" stroke="#15324a" stroke-width="1.4" transform="skewX(-12)" class="fl-sim-tween"${a(g, `panel-${i}`)}/>`;
  }).join("");
  const turbine = (x, y, i) =>
    `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 66}" stroke="#d9e3e6" stroke-width="4"/><g transform="translate(${x} ${y})"><g class="fl-amb fl-amb-spin" style="--i:${i}">${[0, 120, 240].map((r) => `<path d="M0 0 L-4 -34 L0 -40 L4 -34 Z" fill="#fffcf5" stroke="#15324a" stroke-width="1.4" transform="rotate(${r})"/>`).join("")}<circle r="4" fill="#15324a"/></g></g>`;
  const dials = DIALS.map(
    (d) => `<g>
      <path d="${dialArc(d.cx, DIAL_CY, DIAL_R, 0, 1)}" fill="none" stroke="#33506a" stroke-width="14" stroke-linecap="round"/>
      <path d="${dialArc(d.cx, DIAL_CY, DIAL_R, d.lo, d.hi)}" fill="none" stroke="#2fa36c" stroke-width="14" stroke-linecap="round"/>
      <line x1="${d.cx}" y1="${DIAL_CY}" x2="${d.cx}" y2="${DIAL_CY - 50}" stroke="#fffcf5" stroke-width="4" stroke-linecap="round" class="fl-sim-tween"${a(g, `${d.id}-needle`)}/>
      <circle cx="${d.cx}" cy="${DIAL_CY}" r="9" stroke="#fffcf5" stroke-width="2" class="fl-sim-tween"${a(g, `${d.id}-hub`)}/>
      <text x="${d.cx}" y="${DIAL_CY + 40}" text-anchor="middle" font-family="${FONT}" font-size="30" font-weight="800" fill="#ffffff"${a(g, `${d.id}-text`)}>${t(g, `${d.id}-text`)}</text>
    </g>`,
  ).join("");
  const icons = `<g transform="translate(${DIALS[0].cx - 86} 236)"><path d="M-18 8 a10 10 0 0 1 2 -19 a13 13 0 0 1 25 -2 a9 9 0 0 1 9 21 z" fill="#b9c3c7" stroke="#e3f2ee" stroke-width="2"/></g>
    <g transform="translate(${DIALS[1].cx - 86} 236)"><path d="M4 -16 L-10 4 H0 L-4 18 L12 -4 H2 Z" fill="#f0b443" stroke="#15324a" stroke-width="1.6" stroke-linejoin="round"/></g>
    <g transform="translate(${DIALS[2].cx - 86} 236)"><circle r="20" fill="#fde18c" stroke="#15324a" stroke-width="1.6"/><text y="10" text-anchor="middle" font-family="${FONT}" font-size="30" font-weight="900" fill="#15324a">$</text></g>`;
  return simFrame(
    "urban-energy",
    `<defs><linearGradient id="fls-energy-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#cfe9e6"/><stop offset="100%" stop-color="#fffcf5"/></linearGradient></defs>
    <rect width="680" height="360" rx="18" fill="url(#fls-energy-sky)"/>
    <circle cx="300" cy="44" r="22" fill="#f0b443" stroke="#15324a" stroke-width="2"/>
    <path d="M0 150 Q90 110 180 140 T360 146 T680 140 V204 H0 Z" fill="#9fcfa4"/>
    ${turbine(56, 96, 0)}${turbine(130, 112, 2)}
    <g>${panels}</g><g class="fl-amb fl-amb-glint"><path d="M210 150 l40 0" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.6"/></g>
    <rect x="370" y="122" width="44" height="68" rx="6" fill="#e3f2ee" stroke="#15324a" stroke-width="2.4"/><rect x="384" y="114" width="16" height="9" rx="2" fill="#15324a"/>
    <g transform="translate(374 0)"><rect x="0" y="126" width="36" height="64" rx="4" fill="#2fa36c" class="fl-sim-tween"${a(g, "battery")}/></g>
    <g fill="#fffcf5" stroke="#15324a" stroke-width="2"><rect x="446" y="104" width="40" height="96" rx="3"/><rect x="492" y="82" width="44" height="118" rx="3"/><rect x="542" y="122" width="38" height="78" rx="3"/></g>
    <g fill="#fde18c">${[454, 466, 500, 514, 500, 514, 550, 562].map((x, i) => `<rect x="${x}" y="${[116, 116, 96, 96, 124, 124, 136, 136][i]}" width="8" height="10"/>`).join("")}</g>
    <rect x="622" y="128" width="36" height="72" fill="#8a989e" stroke="#15324a" stroke-width="2"/><rect x="632" y="110" width="16" height="20" fill="#6c7d8a" stroke="#15324a" stroke-width="2"/>
    <g data-sim-ghost><g fill="#8a989e" stroke="#6c7d8a" stroke-width="1.5" class="fl-sim-tween"${a(g, "cloud")}><circle cx="626" cy="92" r="18"/><circle cx="648" cy="80" r="22"/><circle cx="664" cy="98" r="14"/></g></g>
    <path d="M330 168 H370 M414 160 H446" stroke="#15324a" stroke-width="3"/>
    <path class="fl-amb fl-amb-flow" d="M330 168 H370 M414 160 H446" stroke="#fde18c" stroke-width="3" stroke-dasharray="4 10" stroke-linecap="round"/>
    <rect x="12" y="206" width="656" height="146" rx="16" fill="#15324a"/>
    ${icons}${dials}`,
  );
}

// ── Ecosystem balance (Chesapeake wetland) ──────────────────────────────────────────
let ecoTargets;
const targetsFor = () => {
  if (ecoTargets !== undefined) return ecoTargets;
  ecoTargets = missionTargets(ALL_MISSIONS.find((m) => m.modelId === "ecosystem-balance")) || null;
  return ecoTargets;
};
const FISH_SPOTS = [
  [150, 250],
  [230, 230],
  [300, 268],
  [360, 222],
  [420, 258],
  [480, 236],
  [250, 290],
  [540, 276],
  [190, 300],
  [400, 300],
];
const BUBBLES = [
  [210, 300],
  [270, 250],
  [330, 290],
  [390, 240],
  [450, 280],
  [510, 250],
];

export function ecoGeometry(vars, out, triggered = []) {
  const wetland = clamp(num(vars?.wetland, 40), 0, 100);
  const runoff = clamp(num(vars?.runoff, 60), 0, 100);
  const oxygen = clamp(num(out?.oxygen, 0), 0, 100);
  const fish = Math.round(num(out?.fishPop, 0));
  const tg = targetsFor();
  const fishShown = Math.round((clamp(fish, 0, FISH_MAX) / FISH_MAX) * FISH_SPOTS.length);
  const chip = (met) => ({
    style: `fill:${met ? "#2fa36c" : "#fffcf5"};stroke:${met ? "#2a7f56" : "#c85a38"}`,
  });
  const g = {
    grass: {
      style: `transform-origin:0px 214px;transform:scaleY(${(0.15 + (0.85 * wetland) / 100).toFixed(3)})`,
    },
    plume: {
      style: `opacity:${(0.1 + (0.85 * runoff) / 100).toFixed(2)};transform-origin:600px 150px;transform:scale(${(0.4 + (0.6 * runoff) / 100).toFixed(3)})`,
    },
    murk: {
      style: `opacity:${((1 - oxygen / 100) * 0.6).toFixed(3)};fill:${mix("#7f8a5a", "#8a7a52", runoff / 100)}`,
    },
    "o2-text": { text: `${Math.round(oxygen)}%` },
    "fish-text": { text: String(fish) },
    "o2-chip": tg ? chip(oxygen >= tg.oxygen) : show(false),
    "fish-chip": tg ? chip(fish >= tg.fish) : show(false),
    "o2-target": tg
      ? { text: `≥${tg.oxygen}%`, style: `fill:${oxygen >= tg.oxygen ? "#ffffff" : "#9c391c"}` }
      : { text: "", style: "opacity:0" },
    "fish-target": tg
      ? { text: `≥${tg.fish}`, style: `fill:${fish >= tg.fish ? "#ffffff" : "#9c391c"}` }
      : { text: "", style: "opacity:0" },
    "ok-mark": show(out?.stable === true),
    "risk-mark": show(out?.stable !== true),
    linked: { style: `opacity:${triggered.length ? 1 : 0.28}` },
    "linked-glow": show(triggered.length > 0),
  };
  FISH_SPOTS.forEach((_, i) => (g[`fish-${i}`] = { style: `opacity:${i < fishShown ? 1 : 0}` }));
  BUBBLES.forEach(
    (_, i) =>
      (g[`bub-${i}`] = {
        style: `opacity:${i < Math.round((oxygen / 100) * BUBBLES.length) ? 0.85 : 0};--i:${i}`,
      }),
  );
  return g;
}

export function ecoTemplate(g) {
  const blades = Array.from({ length: 16 }, (_, i) => {
    const x = 12 + i * 13;
    const h = 56 + ((i * 37) % 30);
    return `<path d="M${x - 3} 214 Q${x + (i % 2 ? 6 : -6)} ${214 - h / 2} ${x + (i % 2 ? 5 : -5)} ${214 - h} Q${x + (i % 2 ? 2 : -2)} ${214 - h / 2} ${x + 3} 214 Z" fill="${i % 3 ? "#2a7f56" : "#2fa36c"}"/>`;
  }).join("");
  const fishes = FISH_SPOTS.map(
    ([x, y], i) =>
      `<g transform="translate(${x} ${y})"><g class="fl-sim-tween"${a(g, `fish-${i}`)}><ellipse rx="13" ry="6.5" fill="${i % 3 ? "#f0b443" : "#9fd3ca"}" stroke="#15324a" stroke-width="1.4"/><path d="M-11 0 L-21 -7 L-21 7 Z" fill="${i % 3 ? "#f0b443" : "#9fd3ca"}" stroke="#15324a" stroke-width="1.4"/><circle cx="7" cy="-2" r="1.6" fill="#15324a"/></g></g>`,
  ).join("");
  const bubbles = BUBBLES.map(
    ([x, y], i) =>
      `<circle class="fl-amb fl-amb-rise fl-sim-tween" cx="${x}" cy="${y}" r="5" fill="none" stroke="#e3f2ee" stroke-width="2"${a(g, `bub-${i}`)}/>`,
  ).join("");
  const chipBox = (x, w, part, textPart) =>
    `<rect x="${x}" y="22" width="${w}" height="36" rx="18" stroke-width="2" class="fl-sim-tween"${a(g, part)}/><text x="${x + w / 2}" y="51" text-anchor="middle" font-family="${FONT}" font-size="30" font-weight="800"${a(g, textPart)}>${t(g, textPart)}</text>`;
  return simFrame(
    "ecosystem-balance",
    `<defs>
      <linearGradient id="fls-eco-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e3f2ee"/><stop offset="100%" stop-color="#fffcf5"/></linearGradient>
      <linearGradient id="fls-eco-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2a9a9a"/><stop offset="100%" stop-color="#11566b"/></linearGradient>
    </defs>
    <rect width="680" height="360" rx="18" fill="url(#fls-eco-sky)"/>
    <path d="M500 150 L500 110 Q560 92 680 104 V150 Z" fill="#c9b27a"/><g stroke="#8b6a3c" stroke-width="2">${[520, 556, 592, 628, 664].map((x) => `<path d="M${x} 112 v34"/>`).join("")}</g>
    <path d="M0 176 H680 V342 A18 18 0 0 1 662 360 H18 A18 18 0 0 1 0 342 Z" fill="url(#fls-eco-water)"/>
    <rect x="0" y="176" width="680" height="166" class="fl-sim-tween"${a(g, "murk")}/>
    <path d="M0 330 Q200 316 400 330 T680 326 V342 A18 18 0 0 1 662 360 H18 A18 18 0 0 1 0 342 Z" fill="#b89a70"/>
    <rect x="580" y="140" width="40" height="14" rx="4" fill="#6c7d8a" stroke="#15324a" stroke-width="2"/>
    <g class="fl-sim-tween"${a(g, "plume")}><path d="M584 154 Q560 196 500 214 Q560 236 640 210 Q620 180 616 154 Z" fill="#8a6a3c" opacity="0.7"/></g>
    <path d="M0 150 Q120 140 230 176 L230 214 L0 214 Z" fill="#7a6a4c"/>
    <g class="fl-sim-tween"${a(g, "grass")}>${blades}</g>
    <g transform="translate(170 118)" stroke="#15324a" stroke-width="2"><ellipse cx="0" cy="0" rx="16" ry="10" fill="#d9e3e6"/><path d="M10 -4 q10 -24 4 -32" fill="none" stroke="#d9e3e6" stroke-width="5"/><path d="M14 -36 l16 3" stroke="#f0b443" stroke-width="3"/><path d="M-4 8 v30 M4 8 v30" stroke-width="2.4"/></g>
    <g data-sim-ghost>${fishes}</g>${bubbles}
    <rect x="12" y="12" width="656" height="56" rx="28" fill="#fffcf5" stroke="#15324a" stroke-width="2" opacity="0.96"/>
    <g fill="none" stroke="#0d7a74" stroke-width="2.4"><circle cx="40" cy="44" r="8"/><circle cx="54" cy="32" r="5"/><circle cx="56" cy="50" r="4"/></g>
    <text x="70" y="51" font-family="${FONT}" font-size="30" font-weight="800" fill="#15324a"${a(g, "o2-text")}>${t(g, "o2-text")}</text>
    ${chipBox(146, 100, "o2-chip", "o2-target")}
    <g transform="translate(296 40)"><ellipse rx="14" ry="7" fill="#f0b443" stroke="#15324a" stroke-width="1.6"/><path d="M-12 0 L-22 -7 L-22 7 Z" fill="#f0b443" stroke="#15324a" stroke-width="1.6"/></g>
    <text x="320" y="51" font-family="${FONT}" font-size="30" font-weight="800" fill="#15324a"${a(g, "fish-text")}>${t(g, "fish-text")}</text>
    ${chipBox(384, 96, "fish-chip", "fish-target")}
    <g class="fl-sim-tween"${a(g, "ok-mark")}><circle cx="534" cy="40" r="18" fill="#2fa36c"/><path d="M525 40 l6 7 l11 -13" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>
    <g class="fl-sim-tween"${a(g, "risk-mark")}><circle cx="534" cy="40" r="18" fill="#c85a38"/><path d="M534 30 v12 M534 49 v1" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/></g>
    <circle cx="590" cy="40" r="22" fill="#1fa6a2" opacity="0.25" class="fl-sim-tween fl-sim-linked-glow"${a(g, "linked-glow")}/>
    <g class="fl-sim-tween"${a(g, "linked")}><g fill="none" stroke="#0d7a74" stroke-width="3.5" stroke-linecap="round"><rect x="572" y="34" width="20" height="12" rx="6" transform="rotate(-30 582 40)"/><rect x="588" y="34" width="20" height="12" rx="6" transform="rotate(-30 598 40)"/></g></g>`,
  );
}
