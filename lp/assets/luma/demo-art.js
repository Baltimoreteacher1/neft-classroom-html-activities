// Pictures for Luma's guided demonstrations (demos.js): one fixed SVG template per visual metaphor, drawn from the
// step's own parameters (which skill is selected, which level, which values). Every picture is decoration of text
// the step already shows in HTML, so each SVG is aria-hidden. Labels are escaped; nothing here takes markup.
import { DOMAIN_KEYS, DOMAIN_NAMES, MOMENT_KEYS, MOMENT_NAMES } from "./demos.js";

const NAVY = "#17324d";
const TEAL = "#0b6e6a";
const GOLD = "#f2c15b";
const CORAL = "#c2410c";
const PAPER = "#fffaf0";
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const label = (o, lang) => esc((o && (o[lang] || o.en)) || "");
const svg = (body, h = 200) =>
  `<svg class="luma-demo-svg" viewBox="0 0 320 ${h}" width="320" height="${h}" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

/** Small glyphs for the four skills, centred on (0,0), about 28px. */
const GLYPH = {
  listening: `<path d="M-6 -12 C6 -16 14 -6 10 4 C8 9 2 9 2 15 C2 19 -4 19 -6 15" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M-2 -4 C2 -6 5 -2 3 2" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`,
  speaking: `<path d="M-13 -10 H13 V6 H-2 L-9 13 V6 H-13 Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><circle cx="-5" cy="-2" r="2" fill="currentColor"/><circle cx="1" cy="-2" r="2" fill="currentColor"/><circle cx="7" cy="-2" r="2" fill="currentColor"/>`,
  reading: `<path d="M0 -8 C-6 -12 -12 -12 -15 -10 V10 C-12 8 -6 8 0 12 C6 8 12 8 15 10 V-10 C12 -12 6 -12 0 -8 Z M0 -8 V12" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>`,
  writing: `<path d="M-11 11 L-8 3 L8 -13 L13 -8 L-3 8 Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M-13 15 H13" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`,
};
const DOMAIN_POS = {
  listening: [80, 60],
  reading: [240, 60],
  speaking: [80, 150],
  writing: [240, 150],
};

function domains({ active = null, all = false, flow = false } = {}, lang = "en") {
  const arrows = [];
  const link = (a, c, on) => {
    const [x1, y1] = DOMAIN_POS[a];
    const [x2, y2] = DOMAIN_POS[c];
    const k = 0.36;
    const sx = x1 + (x2 - x1) * k;
    const sy = y1 + (y2 - y1) * k;
    const ex = x2 - (x2 - x1) * k;
    const ey = y2 - (y2 - y1) * k;
    arrows.push(
      `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${on ? TEAL : "#9fb3c8"}" stroke-width="${on ? 4 : 2}" ${on ? "" : 'stroke-dasharray="4 5"'} marker-end="url(#luma-demo-arrow${on ? "-on" : ""})"/>`,
    );
  };
  const feeds = {
    listening: ["speaking", "reading"],
    speaking: ["writing", "listening"],
    reading: ["writing", "speaking"],
    writing: ["reading", "speaking"],
  };
  for (const d of DOMAIN_KEYS) for (const f of feeds[d]) link(d, f, all || d === active);
  const nodes = DOMAIN_KEYS.map((d) => {
    const [x, y] = DOMAIN_POS[d];
    const on = all || d === active;
    return `<g transform="translate(${x} ${y})" data-node="${d}" color="${on ? "#fff" : NAVY}"><rect x="-58" y="-26" width="116" height="52" rx="14" fill="${on ? TEAL : PAPER}" stroke="${NAVY}" stroke-width="2.5"/><g transform="translate(-38 0) scale(.85)">${GLYPH[d]}</g><text x="-20" y="5" font-size="14" font-weight="700" text-anchor="start" fill="currentColor">${label(DOMAIN_NAMES[d], lang)}</text></g>`;
  }).join("");
  const band = flow
    ? `<text x="160" y="20" font-size="13" text-anchor="middle" fill="${TEAL}" font-weight="700">${lang === "es" ? "ENTRA ↓" : "IN ↓"}</text><text x="160" y="196" font-size="13" text-anchor="middle" fill="${CORAL}" font-weight="700">${lang === "es" ? "SALE ↑" : "OUT ↑"}</text><rect x="14" y="30" width="292" height="62" rx="16" fill="none" stroke="${TEAL}" stroke-dasharray="3 4"/><rect x="14" y="120" width="292" height="62" rx="16" fill="none" stroke="${CORAL}" stroke-dasharray="3 4"/>`
    : "";
  return svg(
    `<defs><marker id="luma-demo-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#9fb3c8"/></marker><marker id="luma-demo-arrow-on" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="${TEAL}"/></marker></defs>${band}${arrows.join("")}${nodes}`,
  );
}

function growth() {
  const marks = [0, 1, 2, 3, 4, 5]
    .map(
      (i) =>
        `<line x1="196" y1="${170 - i * 26}" x2="${i % 2 ? 210 : 220}" y2="${170 - i * 26}" stroke="${NAVY}" stroke-width="2"/>`,
    )
    .join("");
  const bars = [44, 70, 96]
    .map(
      (h, i) =>
        `<rect x="${236 + i * 22}" y="${170 - h}" width="14" height="${h}" rx="4" fill="${i === 2 ? TEAL : GOLD}"/>`,
    )
    .join("");
  return svg(
    `<rect x="186" y="26" width="40" height="150" rx="6" fill="${PAPER}" stroke="${NAVY}" stroke-width="2.5"/>${marks}${bars}<circle cx="110" cy="70" r="20" fill="${GOLD}" stroke="${NAVY}" stroke-width="2.5"/><path d="M80 170 C80 120 140 120 140 170 Z" fill="${TEAL}" stroke="${NAVY}" stroke-width="2.5"/><path d="M136 66 L176 66" stroke="${CORAL}" stroke-width="3" stroke-dasharray="4 4"/><line x1="20" y1="172" x2="300" y2="172" stroke="${NAVY}" stroke-width="2.5"/>`,
  );
}

function students() {
  const kid = (x, s, c) =>
    `<g transform="translate(${x} 0) scale(${s})"><circle cx="0" cy="${100 / s}" r="16" fill="${GOLD}" stroke="${NAVY}" stroke-width="2.5"/><path d="M-22 ${170 / s} C-22 ${128 / s} 22 ${128 / s} 22 ${170 / s} Z" fill="${c}" stroke="${NAVY}" stroke-width="2.5"/></g>`;
  return svg(
    `${kid(70, 0.9, TEAL)}${kid(130, 1, CORAL)}${kid(190, 1.05, "#3a6ea5")}${kid(250, 1.1, TEAL)}<text x="160" y="40" font-size="15" font-weight="700" text-anchor="middle" fill="${NAVY}">K – 12</text><line x1="20" y1="172" x2="300" y2="172" stroke="${NAVY}" stroke-width="2.5"/>`,
  );
}

function balance() {
  return svg(
    `<path d="M160 40 V170 M120 172 H200" stroke="${NAVY}" stroke-width="4" stroke-linecap="round"/><path d="M60 70 H260" stroke="${NAVY}" stroke-width="4" stroke-linecap="round"/><circle cx="160" cy="40" r="8" fill="${GOLD}" stroke="${NAVY}" stroke-width="2.5"/><path d="M60 70 L36 120 H84 Z" fill="none" stroke="${NAVY}" stroke-width="2"/><path d="M260 70 L236 120 H284 Z" fill="none" stroke="${NAVY}" stroke-width="2"/><path d="M30 120 Q60 138 90 120 Z" fill="${TEAL}" stroke="${NAVY}" stroke-width="2.5"/><path d="M230 120 Q260 138 290 120 Z" fill="${PAPER}" stroke="${NAVY}" stroke-width="2.5"/><path d="M52 112 l6 6 l12 -12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M252 106 l14 14 M266 106 l-14 14" stroke="${CORAL}" stroke-width="4" stroke-linecap="round"/>`,
  );
}

function heart() {
  return svg(
    `<path d="M160 168 C80 118 64 84 84 60 C104 36 140 44 160 72 C180 44 216 36 236 60 C256 84 240 118 160 168 Z" fill="${CORAL}" fill-opacity=".85" stroke="${NAVY}" stroke-width="3"/><path d="M118 100 h84 M160 80 v40" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="60" cy="40" r="5" fill="${GOLD}"/><circle cx="270" cy="54" r="6" fill="${GOLD}"/><circle cx="250" cy="150" r="4" fill="${TEAL}"/>`,
  );
}

function journey({ active = null } = {}) {
  const pts = [
    [36, 168],
    [92, 132],
    [140, 154],
    [190, 104],
    [236, 124],
    [284, 52],
  ];
  const path = `M${pts.map((p) => p.join(" ")).join(" L")}`;
  const stops = pts
    .map(([x, y], i) => {
      const on = active === i + 1;
      return `<g data-stop="${i + 1}"><circle cx="${x}" cy="${y}" r="${on ? 19 : 15}" fill="${on ? TEAL : PAPER}" stroke="${NAVY}" stroke-width="2.5"/><text x="${x}" y="${y + 6}" font-size="16" font-weight="700" text-anchor="middle" fill="${on ? "#fff" : NAVY}">${i + 1}</text></g>`;
    })
    .join("");
  return svg(
    `<path d="${path}" fill="none" stroke="${GOLD}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="${NAVY}" stroke-width="2" stroke-dasharray="2 8" stroke-linecap="round"/>${stops}<path d="M284 30 V14 L300 20 L284 26" fill="${CORAL}" stroke="${NAVY}" stroke-width="2"/>`,
  );
}

/** Bars for four skills from values 1..6 (the values are always a labelled made-up example). */
function bars({ values = {}, mark = false } = {}, lang = "en") {
  const vals = DOMAIN_KEYS.map((d) => Math.max(1, Math.min(6, Number(values[d]) || 1)));
  const hi = Math.max(...vals);
  const lo = Math.min(...vals);
  const grid = [1, 2, 3, 4, 5, 6]
    .map(
      (n) =>
        `<line x1="40" y1="${172 - n * 24}" x2="306" y2="${172 - n * 24}" stroke="#d6dee8"/><text x="30" y="${177 - n * 24}" font-size="11" text-anchor="end" fill="${NAVY}">${n}</text>`,
    )
    .join("");
  const cols = DOMAIN_KEYS.map((d, i) => {
    const v = vals[i];
    const x = 52 + i * 64;
    const h = v * 24;
    const tag = mark && v === hi ? "▲" : mark && v === lo ? "▼" : "";
    return `<rect x="${x}" y="${172 - h}" width="40" height="${h}" rx="5" fill="${v === lo && mark ? CORAL : TEAL}" stroke="${NAVY}" stroke-width="1.5"/><text x="${x + 20}" y="${166 - h}" font-size="12" font-weight="700" text-anchor="middle" fill="${NAVY}">${tag} ${v}</text><text x="${x + 20}" y="190" font-size="11" text-anchor="middle" fill="${NAVY}">${label(DOMAIN_NAMES[d], lang)}</text>`;
  }).join("");
  return svg(
    `${grid}<line x1="40" y1="172" x2="306" y2="172" stroke="${NAVY}" stroke-width="2"/>${cols}`,
  );
}

const MOMENT_GLYPH = {
  meals: `<circle r="16" fill="#fff" stroke="${NAVY}" stroke-width="2.5"/><circle r="9" fill="none" stroke="${NAVY}" stroke-width="1.5"/><path d="M-26 -14 V14 M26 -14 V14" stroke="${NAVY}" stroke-width="2.5" stroke-linecap="round"/>`,
  shopping: `<path d="M-22 -12 H-14 L-8 10 H16 L22 -6 H-11" fill="none" stroke="${NAVY}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="-5" cy="16" r="3.5" fill="${NAVY}"/><circle cx="13" cy="16" r="3.5" fill="${NAVY}"/>`,
  bus: `<rect x="-24" y="-16" width="48" height="28" rx="6" fill="${GOLD}" stroke="${NAVY}" stroke-width="2.5"/><rect x="-18" y="-10" width="14" height="10" fill="#fff" stroke="${NAVY}"/><rect x="2" y="-10" width="14" height="10" fill="#fff" stroke="${NAVY}"/><circle cx="-12" cy="14" r="5" fill="${NAVY}"/><circle cx="12" cy="14" r="5" fill="${NAVY}"/>`,
  bedtime: `<path d="M6 -18 A18 18 0 1 0 18 10 A14 14 0 1 1 6 -18 Z" fill="${GOLD}" stroke="${NAVY}" stroke-width="2.5"/><circle cx="-16" cy="-12" r="2" fill="${NAVY}"/><circle cx="20" cy="-16" r="2" fill="${NAVY}"/>`,
};
function moments({ active = null, domain = null } = {}, lang = "en") {
  const cells = MOMENT_KEYS.map((m, i) => {
    const x = 44 + i * 77;
    const on = m === active;
    return `<g transform="translate(${x} 92)" data-moment="${m}"><rect x="-34" y="-40" width="68" height="80" rx="14" fill="${on ? "#e3f4f3" : PAPER}" stroke="${on ? TEAL : NAVY}" stroke-width="${on ? 4 : 2}"/><g transform="translate(0 -8)">${MOMENT_GLYPH[m]}</g><text y="32" font-size="10.5" text-anchor="middle" fill="${NAVY}">${label(MOMENT_NAMES[m], lang).split(" ")[0]}</text></g>`;
  }).join("");
  const top = domain
    ? `<g transform="translate(160 26)" color="${TEAL}"><circle r="20" fill="#e3f4f3" stroke="${TEAL}" stroke-width="2.5"/><g transform="scale(.8)">${GLYPH[domain]}</g></g>`
    : `<text x="160" y="32" font-size="15" font-weight="700" text-anchor="middle" fill="${NAVY}">${lang === "es" ? "Casa" : "Home"}</text>`;
  return svg(`${top}${cells}<path d="M20 160 H300" stroke="${NAVY}" stroke-width="2.5"/>`, 170);
}

function sitemap(_p, lang) {
  const tiles = [
    [{ en: "Practice", es: "Práctica" }, TEAL],
    [{ en: "ACCESS guide", es: "Guía ACCESS" }, "#3a6ea5"],
    [{ en: "Family Resources", es: "Recursos" }, CORAL],
    [{ en: "Luma", es: "Luma" }, "#a16207"],
  ];
  return svg(
    tiles
      .map(([t, c], i) => {
        const x = 20 + (i % 2) * 148;
        const y = 22 + Math.floor(i / 2) * 84;
        return `<rect x="${x}" y="${y}" width="132" height="70" rx="14" fill="${PAPER}" stroke="${c}" stroke-width="4"/><circle cx="${x + 24}" cy="${y + 35}" r="10" fill="${c}"/><text x="${x + 42}" y="${y + 40}" font-size="13.5" font-weight="700" fill="${NAVY}">${label(t, lang)}</text>`;
      })
      .join(""),
  );
}

function compass() {
  return svg(
    `<circle cx="160" cy="100" r="70" fill="${PAPER}" stroke="${NAVY}" stroke-width="3"/><circle cx="160" cy="100" r="54" fill="none" stroke="#d6dee8" stroke-width="2"/><path d="M160 40 L174 100 L160 160 L146 100 Z" fill="${GOLD}" stroke="${NAVY}" stroke-width="2"/><path d="M160 40 L174 100 H146 Z" fill="${CORAL}"/><circle cx="160" cy="100" r="6" fill="${NAVY}"/>`,
  );
}

/** The made-up sample score report. `active` highlights one REPORT_PARTS id. */
function report({ active = null, levels = {}, composites = {} } = {}, lang = "en") {
  const hl = (id) =>
    active === id ? `stroke="${CORAL}" stroke-width="4"` : `stroke="#9fb3c8" stroke-width="1.5"`;
  const rows = DOMAIN_KEYS.map((d, i) => {
    const y = 66 + i * 22;
    const v = Number(levels[d]) || 0;
    return `<text x="34" y="${y}" font-size="12" fill="${NAVY}">${label(DOMAIN_NAMES[d], lang)}</text><rect x="120" y="${y - 11}" width="${(v / 6) * 90}" height="12" rx="3" fill="${TEAL}"/><text x="${active === "level" ? 222 : 220}" y="${y}" font-size="12" font-weight="700" fill="${active === "level" ? CORAL : NAVY}">${v.toFixed(1)}</text>`;
  }).join("");
  const compNames = {
    oral: "Oral",
    literacy: lang === "es" ? "Lectoescr." : "Literacy",
    comprehension: lang === "es" ? "Comprensión" : "Comprehension",
  };
  const compX = [32, 108, 188];
  const comp = ["oral", "literacy", "comprehension"]
    .map(
      (k, i) =>
        `<text x="${compX[i]}" y="172" font-size="10" fill="${NAVY}">${esc(compNames[k])} ${Number(composites[k] || 0).toFixed(1)}</text>`,
    )
    .join("");
  return svg(
    `<rect x="16" y="8" width="288" height="184" rx="10" fill="#fff" stroke="${NAVY}" stroke-width="2.5"/><text x="28" y="31" font-size="10" font-weight="700" fill="${CORAL}">${lang === "es" ? "EJEMPLO INVENTADO" : "MADE-UP EXAMPLE"}</text><rect x="246" y="16" width="50" height="22" rx="4" fill="none" ${hl("scale")}/><text x="271" y="31" font-size="10" text-anchor="middle" fill="${NAVY}">${lang === "es" ? "escala" : "scale"}</text><rect x="26" y="48" width="226" height="92" rx="6" fill="none" ${hl("domains")}/>${rows}<rect x="256" y="58" width="40" height="80" rx="6" fill="none" ${hl("level")}/><text x="276" y="102" font-size="10" text-anchor="middle" fill="${NAVY}">1–6</text><rect x="26" y="156" width="270" height="24" rx="6" fill="none" ${hl("composites")}/>${comp}<rect x="160" y="16" width="80" height="22" rx="4" fill="#fdf3dc" ${hl("overall")}/><text x="200" y="31" font-size="11" font-weight="700" text-anchor="middle" fill="${NAVY}">${lang === "es" ? "General" : "Overall"} ${Number(composites.overall || 0).toFixed(1)}</text>`,
  );
}

const ART = {
  domains,
  growth,
  students,
  balance,
  heart,
  journey,
  bars,
  moments,
  sitemap,
  compass,
  report,
};
export const ART_NAMES = Object.freeze(Object.keys(ART));

/** SVG for a step's art spec ({ name, ...params }), in the given language. Unknown names draw nothing. */
export function demoArt(spec, lang = "en") {
  const fn = ART[spec?.name];
  return fn ? fn(spec, lang) : "";
}
