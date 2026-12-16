// Future Language Lab — Field Test Bench: a hands-on simulation under a Living Language World's diorama.
//
// The student changes real variables (where to build, how deep to shield, how many trees to plant), watches the
// scene and the meters respond, records trials side by side, and then explains the choice in the mission's own
// response box. The bench never writes the explanation for them: it hands over evidence, not sentences.
//
// Contract
//   benchHTML(mission, I)   markup string (or "" when the mission's scene has no bench)
//   bindBench(root?)        one delegated listener on document; safe to call on every render
// Progress lives on-device under BENCH_KEY ({ [missionId]: { vars, trials[] } }); it is additive and never touches the
// Future Language passport state. Every control is a native radio, range or button, so keyboard, touch and screen
// readers work without drag. Motion is CSS only and stops under the site's calm-motion setting.

import { esc, storage, safeJson } from "../util.js";
import {
  LUNAR_SITES,
  MONTH_DAYS,
  SHIELD_MAX,
  SHIELD_TARGET,
  hasBench,
  heatOutcome,
  lunarLit,
  lunarOutcome,
  trialFor,
} from "./site-lab-model.js";
import { reducedMotion } from "./stage-motion.js";

export const BENCH_KEY = "accessPracticeLab:v1:flFieldBench";
const MAX_TRIALS = 4;

// ── persistence ──────────────────────────────────────────────────────────────────────────────────────────────────
export function loadBench(missionId, read = (k) => storage.get(k)) {
  const all = safeJson(read(BENCH_KEY), {}) || {};
  const entry = all && typeof all === "object" ? all[missionId] : null;
  return {
    vars: entry && typeof entry.vars === "object" && entry.vars ? entry.vars : {},
    trials: Array.isArray(entry?.trials) ? entry.trials.slice(-MAX_TRIALS) : [],
  };
}
function saveBench(missionId, entry) {
  const all = safeJson(storage.get(BENCH_KEY), {}) || {};
  all[missionId] = {
    vars: entry.vars,
    trials: entry.trials.slice(-MAX_TRIALS),
    at: new Date().toISOString(),
  };
  storage.set(BENCH_KEY, JSON.stringify(all));
}

const defaults = (sceneId) =>
  sceneId === "lunar" ? { site: "plain", shield: 0, day: 0 } : { canopy: 5, coolPave: 0 };

// ── bilingual helper (I.S gives a plain string in the page language) ────────────────────────────────────────────
const S = (I, en, es) => esc(I.S(en, es));
const STATUS = {
  met: ["Met", "Cumplido"],
  weak: ["Partly", "En parte"],
  fail: ["Not met", "No cumplido"],
};
const statusChip = (I, v) => `<span class="fl-bench-chip is-${v}">${S(I, ...STATUS[v])}</span>`;

// ── lunar scene ──────────────────────────────────────────────────────────────────────────────────────────────────
const SITE_X = { rim: 560, basin: 150, plain: 360 };

function lunarSceneSVG(vars) {
  const day = Number(vars.day) || 0;
  // The south-pole sun skims the horizon and circles once per model month: x sweeps, y bobs a few pixels.
  const angle = (day / MONTH_DAYS) * Math.PI * 2;
  const sunX = 340 + Math.cos(angle) * 300;
  const sunY = 70 + Math.sin(angle) * 10;
  const domeX = SITE_X[vars.site] ?? SITE_X.plain;
  const depth = Number(vars.shield) || 0;
  const layers = Array.from({ length: depth }, (_, i) => {
    const r = 46 + (i + 1) * 9;
    return `<path d="M${domeX - r} 0 A${r} ${r * 0.9} 0 0 1 ${domeX + r} 0 Z" transform="translate(0 ${baseY(vars.site)})" fill="${["#a69a88", "#8f8371", "#7a6f5f"][i]}" opacity="0.92"/>`;
  })
    .reverse()
    .join("");
  const lit = (id) => lunarLit(id, day);
  const hits = Math.max(0, 6 - depth * 2); // radiation streaks that reach the dome
  const rays = Array.from({ length: 6 }, (_, i) => {
    const x = domeX - 60 + i * 24;
    const reach = i < hits;
    return `<line class="fl-bench-ray${reach ? " is-hit" : ""}" x1="${x + 30}" y1="${baseY(vars.site) - 150}" x2="${x}" y2="${baseY(vars.site) - (reach ? 30 : 46 + depth * 9)}" style="--i:${i}"/>`;
  }).join("");
  return `<svg class="fl-bench-svg" viewBox="0 0 680 320" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="flb-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#081726"/><stop offset="1" stop-color="#1b3a55"/></linearGradient>
      <radialGradient id="flb-sun"><stop offset="0" stop-color="#fff7d6"/><stop offset="1" stop-color="#f2c15b" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="680" height="320" rx="16" fill="url(#flb-sky)"/>
    <g class="fl-bench-sun" style="transform:translate(${sunX.toFixed(1)}px,${sunY.toFixed(1)}px)">
      <circle r="46" fill="url(#flb-sun)"/><circle r="16" fill="#ffe9a8"/>
    </g>
    <path d="M0 210 Q90 196 150 238 Q210 270 280 232 Q360 196 430 214 Q500 150 560 150 Q620 152 680 176 L680 320 L0 320 Z" fill="#9aa5ae"/>
    <path d="M60 236 Q150 286 250 238 Z" fill="#43586b"/>
    <g fill="#e3f2ee">${[
      [110, 246],
      [146, 256],
      [184, 247],
    ]
      .map(([x, y]) => `<path d="M${x} ${y - 6} l5 6 l-5 6 l-5 -6 z"/>`)
      .join("")}</g>
    <g class="fl-bench-lightband">
      <path d="M500 168 Q560 140 640 160 L640 176 Q560 160 500 182 Z" fill="#ffe9a8" opacity="${lit("rim") ? 0.75 : 0}"/>
      <path d="M300 214 Q360 196 420 210 L420 222 Q360 210 300 226 Z" fill="#ffe9a8" opacity="${lit("plain") ? 0.6 : 0}"/>
    </g>
    ${rays}
    ${layers}
    <path d="M${domeX - 46} ${baseY(vars.site)} A46 40 0 0 1 ${domeX + 46} ${baseY(vars.site)} Z" fill="#e9eef2" stroke="#15324a" stroke-width="3"/>
    <rect x="${domeX - 10}" y="${baseY(vars.site) - 18}" width="20" height="18" rx="4" fill="#1fa6a2"/>
    <g class="fl-bench-panel" opacity="${lit(vars.site) ? 1 : 0.35}">
      <rect x="${domeX + 52}" y="${baseY(vars.site) - 34}" width="34" height="18" rx="3" fill="#17324d" stroke="#f2c15b" stroke-width="2" transform="rotate(-18 ${domeX + 69} ${baseY(vars.site) - 25})"/>
    </g>
  </svg>`;
}
const baseY = (site) => (site === "rim" ? 156 : site === "basin" ? 250 : 216);

function batteryChartSVG(I, out, day) {
  const W = 300;
  const H = 70;
  const pts = out.battery
    .map((c, i) => `${((i + 1) / MONTH_DAYS) * W},${H - c * (H - 8) - 4}`)
    .join(" ");
  const x = ((Number(day) + 0.5) / MONTH_DAYS) * W;
  return `<svg class="fl-bench-chart" viewBox="0 0 ${W} ${H + 22}" role="img" aria-label="${S(I, "Battery charge across one lunar month", "Carga de la batería durante un mes lunar")}">
    <rect width="${W}" height="${H}" rx="8" fill="#f2f6f8"/>
    <polyline points="0,${4} ${pts}" fill="none" stroke="#0d7a74" stroke-width="3" stroke-linejoin="round"/>
    <line x1="${x}" x2="${x}" y1="0" y2="${H}" stroke="#17324d" stroke-width="2" stroke-dasharray="4 3"/>
    <text x="0" y="${H + 19}" class="fl-bench-axis">${S(I, "Day 0", "Día 0")}</text>
    <text x="${W}" y="${H + 19}" text-anchor="end" class="fl-bench-axis">${S(I, `Day ${MONTH_DAYS}`, `Día ${MONTH_DAYS}`)}</text>
  </svg>`;
}

function lunarControls(I, vars) {
  const sites = LUNAR_SITES.map(
    (s) =>
      `<label class="fl-bench-site"><input type="radio" name="flb-site" value="${s.id}" data-bench-var="site"${vars.site === s.id ? " checked" : ""}><span>${S(I, s.en, s.es)}</span></label>`,
  ).join("");
  return `<fieldset class="fl-bench-field"><legend>${S(I, "1. Choose a site", "1. Elige un lugar")}</legend><div class="fl-bench-sites">${sites}</div></fieldset>
    <label class="fl-bench-range">${S(I, "2. Regolith shield on the dome", "2. Escudo de regolito sobre el domo")}
      <input type="range" min="0" max="${SHIELD_MAX}" step="1" value="${vars.shield}" data-bench-var="shield" aria-valuetext="${vars.shield} m">
      <output data-bench-out="shield">${vars.shield} m</output></label>
    <label class="fl-bench-range">${S(I, "3. Move through one lunar month", "3. Avanza durante un mes lunar")}
      <input type="range" min="0" max="${MONTH_DAYS - 1}" step="1" value="${vars.day}" data-bench-var="day" aria-valuetext="${S(I, `Day ${vars.day}`, `Día ${vars.day}`)}">
      <output data-bench-out="day">${S(I, `Day ${vars.day}`, `Día ${vars.day}`)}</output></label>`;
}

function lunarReadout(I, vars) {
  const o = lunarOutcome(vars.site, vars.shield);
  const litNow = lunarLit(vars.site, vars.day);
  const powerWhy =
    o.power === "met"
      ? S(
          I,
          `Sunlit ${o.sun}% of the month. The battery never runs flat.`,
          `Con sol ${o.sun}% del mes. La batería nunca se agota.`,
        )
      : S(
          I,
          `Sunlit ${o.sun}% of the month. The battery runs flat on day ${o.flatDay + 1}.`,
          `Con sol ${o.sun}% del mes. La batería se agota el día ${o.flatDay + 1}.`,
        );
  const waterWhy = {
    met:
      o.site === "basin"
        ? S(I, "Ice is right here.", "El hielo está aquí.")
        : S(I, "A short rover trip reaches the ice.", "Un viaje corto en rover llega al hielo."),
    weak: S(I, "Ice is a long drive away.", "El hielo está lejos."),
    fail: S(
      I,
      "Ice is too far to haul every week.",
      "El hielo está demasiado lejos para traerlo cada semana.",
    ),
  }[o.water];
  const safetyWhy = {
    met: S(
      I,
      `${o.shield} m meets the ${SHIELD_TARGET} m safety target. Digging: about ${o.digDays} crew days.`,
      `${o.shield} m cumple la meta de ${SHIELD_TARGET} m. Excavación: unos ${o.digDays} días.`,
    ),
    weak: S(
      I,
      "1 m blocks some radiation, but not enough.",
      "1 m bloquea algo de radiación, pero no basta.",
    ),
    fail: S(I, "No shield: the crew is exposed.", "Sin escudo: la tripulación queda expuesta."),
  }[o.safety];
  const verdict = o.ready
    ? S(
        I,
        "Habitat ready: power, water and safety are all met.",
        "Hábitat listo: energía, agua y seguridad cumplidas.",
      )
    : S(
        I,
        `${o.met} of 3 constraints met. Change one choice and test again.`,
        `${o.met} de 3 restricciones cumplidas. Cambia una opción y prueba otra vez.`,
      );
  return {
    o,
    html: `<ul class="fl-bench-meters">
      <li><span class="fl-bench-mlabel">${S(I, "Power", "Energía")}</span>${statusChip(I, o.power)}<span>${powerWhy} ${litNow ? S(I, "Today: in sunlight.", "Hoy: con sol.") : S(I, "Today: dark.", "Hoy: oscuro.")}</span></li>
      <li><span class="fl-bench-mlabel">${S(I, "Water ice", "Hielo de agua")}</span>${statusChip(I, o.water)}<span>${waterWhy}</span></li>
      <li><span class="fl-bench-mlabel">${S(I, "Radiation safety", "Seguridad")}</span>${statusChip(I, o.safety)}<span>${safetyWhy}</span></li>
    </ul>
    <p class="fl-bench-verdict${o.ready ? " is-ready" : ""}">${verdict}</p>
    <div class="fl-bench-chartwrap"><p class="fl-bench-mini">${S(I, "Battery this month (line drops on dark days)", "Batería este mes (la línea baja en días oscuros)")}</p>${batteryChartSVG(I, o, vars.day)}</div>`,
  };
}

// ── city scene ───────────────────────────────────────────────────────────────────────────────────────────────────
function citySceneSVG(vars) {
  const h = heatOutcome(vars.canopy, vars.coolPave);
  const trees = Math.round(h.canopy / 5); // 0..8 trees
  const heat = Math.max(0, Math.min(1, (h.streetF - 88) / 10));
  const pave = h.coolPave / 60;
  return `<svg class="fl-bench-svg" viewBox="0 0 680 320" aria-hidden="true" focusable="false">
    <rect width="680" height="320" rx="16" fill="#cfe7f2"/>
    <circle cx="600" cy="60" r="30" fill="#f2c15b"/>
    <g fill="#5d7387">${[
      [30, 90, 90, 150],
      [140, 60, 80, 180],
      [460, 80, 90, 160],
      [570, 110, 80, 130],
    ]
      .map(([x, y, w, hh]) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="4"/>`)
      .join("")}</g>
    <rect x="0" y="240" width="680" height="80" fill="#3b4650"/>
    <rect x="0" y="240" width="${680 * pave}" height="80" fill="#c9ced2"/>
    <g class="fl-bench-heat" style="opacity:${heat.toFixed(2)}">${[80, 220, 360, 500, 620].map((x, i) => `<path class="fl-bench-wave" style="--i:${i}" d="M${x} 236 q8 -12 0 -24 q-8 -12 0 -24" fill="none" stroke="#f2765a" stroke-width="4" stroke-linecap="round"/>`).join("")}</g>
    <g>${Array.from({ length: trees }, (_, i) => {
      const x = 50 + i * 80;
      return `<g class="fl-bench-tree" style="--i:${i}"><rect x="${x - 4}" y="210" width="8" height="32" fill="#6b4f2a"/><circle cx="${x}" cy="200" r="24" fill="#2f8f5b"/><ellipse cx="${x + 10}" cy="252" rx="34" ry="7" fill="#17324d" opacity="0.25"/></g>`;
    }).join("")}</g>
  </svg>`;
}

function cityControls(I, vars) {
  return `<label class="fl-bench-range">${S(I, "1. Tree canopy on the block", "1. Copa de árboles en la cuadra")}
      <input type="range" min="0" max="40" step="5" value="${vars.canopy}" data-bench-var="canopy" aria-valuetext="${vars.canopy}%">
      <output data-bench-out="canopy">${vars.canopy}%</output></label>
    <label class="fl-bench-range">${S(I, "2. Light-colored (cool) pavement", "2. Pavimento claro (fresco)")}
      <input type="range" min="0" max="60" step="10" value="${vars.coolPave}" data-bench-var="coolPave" aria-valuetext="${vars.coolPave}%">
      <output data-bench-out="coolPave">${vars.coolPave}%</output></label>`;
}

function cityReadout(I, vars) {
  const h = heatOutcome(vars.canopy, vars.coolPave);
  return {
    o: h,
    html: `<ul class="fl-bench-meters">
      <li><span class="fl-bench-mlabel">${S(I, "Street temperature", "Temperatura de la calle")}</span>${statusChip(I, h.safe ? "met" : "fail")}<span>${S(I, `About ${h.streetF}°F at 3 p.m. (${h.cooling}°F cooler than all asphalt). Goal: 92°F or less.`, `Unos ${h.streetF}°F a las 3 p.m. (${h.cooling}°F menos que todo asfalto). Meta: 92°F o menos.`)}</span></li>
      <li><span class="fl-bench-mlabel">${S(I, "Budget", "Presupuesto")}</span>${statusChip(I, h.budgetOk ? "met" : "fail")}<span>${S(I, `${h.cost} of 100 budget points.`, `${h.cost} de 100 puntos de presupuesto.`)}</span></li>
    </ul>
    <p class="fl-bench-verdict${h.safe && h.budgetOk ? " is-ready" : ""}">${
      h.safe && h.budgetOk
        ? S(
            I,
            "Cooler and within budget. Which choice did the most work?",
            "Más fresco y dentro del presupuesto. ¿Qué opción ayudó más?",
          )
        : S(I, "Not there yet. Try a different mix.", "Todavía no. Prueba otra combinación.")
    }</p>`,
  };
}

// ── shared bench frame ───────────────────────────────────────────────────────────────────────────────────────────
function trialRows(I, sceneId, trials) {
  if (!trials.length)
    return `<p class="fl-bench-empty">${S(I, "No trials yet. Record a test to compare it with the next one.", "Aún no hay pruebas. Registra una para compararla con la siguiente.")}</p>`;
  const yes = (v) => `<span class="fl-bench-chip is-${v}">${S(I, ...STATUS[v])}</span>`;
  if (sceneId === "lunar") {
    const name = (id) => {
      const s = LUNAR_SITES.find((x) => x.id === id);
      return s ? S(I, s.en, s.es) : esc(id);
    };
    return `<table class="fl-bench-table"><caption>${S(I, "Your trials", "Tus pruebas")}</caption>
      <thead><tr><th scope="col">#</th><th scope="col">${S(I, "Site", "Lugar")}</th><th scope="col">${S(I, "Shield", "Escudo")}</th><th scope="col">${S(I, "Power", "Energía")}</th><th scope="col">${S(I, "Water", "Agua")}</th><th scope="col">${S(I, "Safety", "Seguridad")}</th></tr></thead>
      <tbody>${trials.map((t, i) => `<tr><th scope="row">${i + 1}</th><td>${name(t.site)}</td><td>${Number(t.shield)} m</td><td>${yes(t.power)}</td><td>${yes(t.water)}</td><td>${yes(t.safety)}</td></tr>`).join("")}</tbody></table>`;
  }
  return `<table class="fl-bench-table"><caption>${S(I, "Your trials", "Tus pruebas")}</caption>
    <thead><tr><th scope="col">#</th><th scope="col">${S(I, "Trees", "Árboles")}</th><th scope="col">${S(I, "Cool pavement", "Pavimento fresco")}</th><th scope="col">°F</th><th scope="col">${S(I, "Budget", "Presupuesto")}</th></tr></thead>
    <tbody>${trials.map((t, i) => `<tr><th scope="row">${i + 1}</th><td>${Number(t.canopy)}%</td><td>${Number(t.coolPave)}%</td><td>${Number(t.streetF)}</td><td>${Number(t.cost)}</td></tr>`).join("")}</tbody></table>`;
}

function benchParts(mission, I, vars) {
  if (mission.sceneId === "lunar")
    return {
      scene: lunarSceneSVG(vars),
      controls: lunarControls(I, vars),
      readout: lunarReadout(I, vars),
    };
  return {
    scene: citySceneSVG(vars),
    controls: cityControls(I, vars),
    readout: cityReadout(I, vars),
  };
}

function summaryText(mission, I, vars) {
  if (mission.sceneId === "lunar") {
    const o = lunarOutcome(vars.site, vars.shield);
    const s = LUNAR_SITES.find((x) => x.id === o.site);
    return I.S(
      `Test site: ${s.en}, ${o.shield} meters of regolith, day ${vars.day}. Power ${STATUS[o.power][0]}, water ${STATUS[o.water][0]}, safety ${STATUS[o.safety][0]}.`,
      `Lugar: ${s.es}, ${o.shield} metros de regolito, día ${vars.day}. Energía ${STATUS[o.power][1]}, agua ${STATUS[o.water][1]}, seguridad ${STATUS[o.safety][1]}.`,
    );
  }
  const h = heatOutcome(vars.canopy, vars.coolPave);
  return I.S(
    `Block test: ${h.canopy}% trees, ${h.coolPave}% cool pavement. Street about ${h.streetF}°F, cost ${h.cost} points.`,
    `Prueba: ${h.canopy}% árboles, ${h.coolPave}% pavimento fresco. Calle unos ${h.streetF}°F, costo ${h.cost} puntos.`,
  );
}

/** The bench section for a worlds mission, or "" when its scene has no model. */
export function benchHTML(mission, I) {
  if (!hasBench(mission)) return "";
  const saved = loadBench(mission.id);
  const vars = { ...defaults(mission.sceneId), ...saved.vars };
  const p = benchParts(mission, I, vars);
  const lunar = mission.sceneId === "lunar";
  const title = lunar
    ? S(I, "Site Test Bench", "Banco de pruebas del lugar")
    : S(I, "Cool Block Test Bench", "Banco de pruebas de la cuadra fresca");
  const lead = lunar
    ? S(
        I,
        "You found the clues. Now test them: put the base somewhere, add a shield, and watch a lunar month go by.",
        "Ya encontraste las pistas. Ahora pruébalas: ubica la base, agrega un escudo y mira pasar un mes lunar.",
      )
    : S(
        I,
        "Plant trees and lighten the pavement. Watch the street cool down, and keep an eye on the budget.",
        "Planta árboles y aclara el pavimento. Mira cómo se enfría la calle y cuida el presupuesto.",
      );
  return `<section class="fl-bench" data-bench="${esc(mission.id)}" data-bench-scene="${esc(mission.sceneId)}" aria-labelledby="flBenchTitle">
    <header class="fl-bench-head"><h3 id="flBenchTitle">${title}</h3><p>${lead}</p></header>
    <div class="fl-bench-grid">
      <div class="fl-bench-stage">
        <div class="fl-bench-picture" data-bench-picture role="img" aria-label="${esc(summaryText(mission, I, vars))}">${p.scene}</div>
        ${lunar ? `<div class="fl-bench-3d" data-bench-3d hidden></div><button type="button" class="fl-bench-btn ghost" data-bench-act="3d" aria-expanded="false">${S(I, "View the crater in 3D", "Ver el cráter en 3D")}</button>` : ""}
      </div>
      <div class="fl-bench-side">
        <div class="fl-bench-controls">${p.controls}</div>
        <div class="fl-bench-readout" data-bench-readout aria-live="polite">${p.readout.html}</div>
        <div class="fl-bench-actions">
          <button type="button" class="fl-bench-btn" data-bench-act="record">${S(I, "Record this test", "Registrar esta prueba")}</button>
          ${saved.trials.length ? `<button type="button" class="fl-bench-btn ghost" data-bench-act="clear">${S(I, "Clear trials", "Borrar pruebas")}</button>` : ""}
        </div>
      </div>
    </div>
    <div class="fl-bench-trials" data-bench-trials>${trialRows(I, mission.sceneId, saved.trials)}</div>
    <p class="fl-bench-explain">${
      lunar
        ? S(
            I,
            "Now explain it: in Your turn, tell Commander Vance which site you chose and use your test results as evidence. Compare it with a site that failed.",
            "Ahora explícalo: en Tu turno, dile al Comandante Vance qué lugar elegiste y usa tus resultados como evidencia. Compáralo con un lugar que falló.",
          )
        : S(
            I,
            "Now explain it: in Your turn, recommend a plan and compare two of your trials as evidence.",
            "Ahora explícalo: en Tu turno, recomienda un plan y compara dos de tus pruebas como evidencia.",
          )
    } <a href="#flRespTitle" class="fl-bench-jump" data-fl-focus-draft>${S(I, "Go to Your turn", "Ir a Tu turno")}</a></p>
    <p class="fl-bench-note">${
      lunar
        ? S(
            I,
            "Classroom model: rounded numbers for comparing sites, not real mission data. The 86% rim sunlight and the 2 m shield come from the mission clues.",
            "Modelo de clase: números redondeados para comparar lugares, no datos reales de una misión. El 86% de luz en el borde y el escudo de 2 m vienen de las pistas.",
          )
        : S(
            I,
            "Classroom model: rounded numbers that show the direction of each change, not a weather forecast.",
            "Modelo de clase: números redondeados que muestran la dirección de cada cambio, no un pronóstico del tiempo.",
          )
    }</p>
  </section>`;
}

// ── live behavior ────────────────────────────────────────────────────────────────────────────────────────────────
let i18n = null; // the page's I helpers, refreshed by bindBench on every render
let missionLookup = () => null;
let three = null; // { dispose, update } while the 3D view is open

function refresh(section, { record = false, clear = false } = {}) {
  const mission = missionLookup(section.dataset.bench);
  if (!mission || !i18n) return;
  const saved = loadBench(mission.id);
  const vars = { ...defaults(mission.sceneId), ...saved.vars };
  for (const input of section.querySelectorAll("[data-bench-var]")) {
    if (input.type === "radio" && !input.checked) continue;
    vars[input.dataset.benchVar] = input.type === "radio" ? input.value : Number(input.value);
  }
  let trials = saved.trials;
  if (record) trials = [...trials, trialFor(mission.sceneId, vars)].slice(-MAX_TRIALS);
  if (clear) trials = [];
  saveBench(mission.id, { vars, trials });

  const p = benchParts(mission, i18n, vars);
  const pic = section.querySelector("[data-bench-picture]");
  if (pic) {
    pic.innerHTML = p.scene;
    pic.setAttribute("aria-label", summaryText(mission, i18n, vars));
  }
  const readout = section.querySelector("[data-bench-readout]");
  if (readout) readout.innerHTML = p.readout.html;
  for (const out of section.querySelectorAll("[data-bench-out]")) {
    const k = out.dataset.benchOut;
    const v = vars[k];
    const text = k === "shield" ? `${v} m` : k === "day" ? i18n.S(`Day ${v}`, `Día ${v}`) : `${v}%`;
    out.textContent = text;
    out.previousElementSibling?.setAttribute("aria-valuetext", text);
  }
  if (record || clear) {
    section.querySelector("[data-bench-trials]").innerHTML = trialRows(
      i18n,
      mission.sceneId,
      trials,
    );
    const actions = section.querySelector(".fl-bench-actions");
    const clearBtn = actions.querySelector('[data-bench-act="clear"]');
    if (trials.length && !clearBtn)
      actions.insertAdjacentHTML(
        "beforeend",
        `<button type="button" class="fl-bench-btn ghost" data-bench-act="clear">${S(i18n, "Clear trials", "Borrar pruebas")}</button>`,
      );
    if (!trials.length && clearBtn) clearBtn.remove();
    if (record && !reducedMotion())
      section.querySelector(".fl-bench-table tbody tr:last-child")?.classList.add("is-new");
  }
  three?.update(vars);
}

async function toggle3D(section, btn) {
  const host = section.querySelector("[data-bench-3d]");
  if (!host) return;
  if (three) {
    three.dispose();
    three = null;
    host.hidden = true;
    host.textContent = "";
    btn.setAttribute("aria-expanded", "false");
    btn.textContent = i18n.S("View the crater in 3D", "Ver el cráter en 3D");
    return;
  }
  const mission = missionLookup(section.dataset.bench);
  const vars = { ...defaults("lunar"), ...loadBench(mission.id).vars };
  host.hidden = false;
  btn.setAttribute("aria-expanded", "true");
  btn.textContent = i18n.S("Close the 3D view", "Cerrar la vista 3D");
  try {
    const { mountCrater3D } = await import("./site-lab3d.js");
    three = await mountCrater3D(host, vars, { I: i18n, reduced: reducedMotion() });
    if (!three) throw new Error("no webgl");
  } catch {
    three = null;
    host.innerHTML = `<p class="fl-bench-note">${S(i18n, "3D is not available on this device. The picture above shows the same sites, light and shield.", "El 3D no está disponible en este equipo. La imagen de arriba muestra los mismos lugares, la luz y el escudo.")}</p>`;
    btn.setAttribute("aria-expanded", "false");
    btn.textContent = i18n.S("View the crater in 3D", "Ver el cráter en 3D");
  }
}

let bound = false;
/** Call after every render: refreshes the page-language helpers, and binds one delegated listener the first time. */
export function bindBench(I, lookup) {
  i18n = I;
  missionLookup = lookup;
  // A re-render replaced the section, so any open 3D canvas is gone: free its GPU memory.
  if (three && !document.querySelector("[data-bench-3d] canvas")) {
    three.dispose();
    three = null;
  }
  if (bound || typeof document === "undefined") return;
  bound = true;
  const onVar = (e) => {
    const input = e.target.closest?.("[data-bench-var]");
    const section = input?.closest("[data-bench]");
    if (section) refresh(section);
  };
  document.addEventListener("input", onVar);
  document.addEventListener("change", onVar);
  document.addEventListener("click", (e) => {
    const btn = e.target.closest?.("[data-bench-act]");
    const section = btn?.closest("[data-bench]");
    if (!section) return;
    const act = btn.dataset.benchAct;
    if (act === "record") refresh(section, { record: true });
    else if (act === "clear") refresh(section, { clear: true });
    else if (act === "3d") toggle3D(section, btn);
  });
}
