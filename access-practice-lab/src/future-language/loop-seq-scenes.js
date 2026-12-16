// The pictures for the two step-based listen-loop missions: Bolt's workshop (robot) and the school garden. Both are
// plain SVG drawn from the SAME values the rules read (the run's end state, the chosen way in, the chosen spot), so a
// picture can never say something the text beside it does not. Nothing here needs WebGL, sound or a script.
// Palette: navy #17324d, teal #1fa6a2, off-white #f7f4ec, amber #f2c15b, text #24323f; coral is the warning colour.

import { raw } from "../util.js";

const C = {
  navy: "#17324d",
  teal: "#1fa6a2",
  paper: "#f7f4ec",
  amber: "#f2c15b",
  ink: "#24323f",
  coral: "#d9694e",
  mud: "#7a5a3c",
  steel: "#8a99a6",
  dark: "#51606e",
  leaf: "#3c8f74",
  leaf2: "#2b6f5c",
  soil: "#8a5a3c",
};
const svg = (id, alt, inner, cls = "") =>
  raw(
    `<svg class="lp-scene ${cls}" id="${id}" viewBox="0 0 480 300" role="img" aria-label="${alt.replace(/"/g, "&quot;")}" focusable="false">${inner}</svg>`,
  );

// ── Bolt ─────────────────────────────────────────────────────────────────────────────────────────────────
/** Bolt's workshop at the end of a run. `end` is runSteps(...).end; `animate` only moves things that are already in place. */
export function robotSVG(end, { id = "robot", alt = "", animate = false } = {}) {
  const clean = end.grip === "clean";
  const holds = end.test === "holds";
  const drops = end.test === "drops";
  const closed = holds || end.claw === "stopped";
  const finger = (x1, y1, x2, y2) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.dark}" stroke-width="10" stroke-linecap="round"/>`;
  const fingers = holds
    ? finger(262, 168, 262, 204) + finger(298, 168, 298, 204)
    : closed
      ? finger(272, 168, 279, 208) + finger(288, 168, 281, 208)
      : finger(262, 168, 252, 210) + finger(298, 168, 308, 210);
  const can = (x, y, rot = 0) =>
    `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-17" y="-20" width="34" height="40" rx="5" fill="${C.teal}" stroke="${C.navy}" stroke-width="3"/><rect x="-17" y="-6" width="34" height="12" fill="${C.paper}"/><text x="0" y="4" text-anchor="middle" font-size="10" font-weight="700" fill="${C.navy}">CAN</text></g>`;
  const scene = holds
    ? `<g class="lp-lift">${can(280, 188)}</g>`
    : drops
      ? `<path d="M280 190 V222" stroke="${C.coral}" stroke-width="3" stroke-dasharray="4 5"/><g class="lp-fall">${can(318, 228, -38)}</g><path d="M300 206q6 4 12 2M296 220q8 3 14 0" stroke="${C.coral}" stroke-width="3" fill="none" stroke-linecap="round"/>`
      : can(372, 220);
  const ring = (x, y, r) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${C.amber}" stroke-width="5"/>`;
  return svg(
    id,
    alt,
    `
    <rect width="480" height="300" rx="16" fill="#e9eef3"/><rect y="240" width="480" height="60" fill="#cdd6de"/>
    <path d="M0 240H480" stroke="#b7c3cd" stroke-width="3"/>
    <rect x="60" y="116" width="132" height="94" rx="14" fill="${C.navy}"/>
    <circle cx="140" cy="146" r="17" fill="${C.paper}"/><circle cx="145" cy="146" r="8" fill="${C.navy}"/>
    <rect x="72" y="130" width="46" height="26" rx="5" fill="${C.paper}" stroke="${C.amber}" stroke-width="3"/><text x="95" y="148" text-anchor="middle" font-size="16" font-weight="700" fill="${C.navy}">92%</text>
    ${end.looked === "battery" ? ring(95, 143, 36) : ""}
    <circle cx="90" cy="222" r="22" fill="${C.dark}"/><circle cx="90" cy="222" r="8" fill="${C.teal}"/><circle cx="164" cy="222" r="22" fill="${C.dark}"/><circle cx="164" cy="222" r="8" fill="${C.teal}"/>
    <rect x="190" y="146" width="84" height="16" rx="6" fill="${C.steel}"/>
    <rect x="264" y="148" width="32" height="20" rx="5" fill="${C.dark}"/>
    ${fingers}
    <rect x="268" y="152" width="24" height="12" rx="3" fill="${clean ? C.teal : C.mud}" stroke="${C.paper}" stroke-width="2"/>
    ${clean ? `<path d="M272 156l5 3 8-5" stroke="${C.paper}" stroke-width="2" fill="none"/>` : `<g fill="#5a3f28"><circle cx="274" cy="158" r="2"/><circle cx="282" cy="160" r="2.500"/><circle cx="287" cy="155" r="2"/></g>`}
    ${end.looked === "grip" ? ring(280, 158, 26) : ""}
    <text x="280" y="130" text-anchor="middle" font-size="20" font-weight="800" fill="${C.navy}">Sensor ${clean ? 38 : 0}</text>
    ${scene}
    ${holds ? `<circle cx="420" cy="60" r="22" fill="${C.teal}"/><path d="M409 60l8 8 15-17" stroke="${C.paper}" stroke-width="5" fill="none" stroke-linecap="round"/>` : ""}
    ${drops ? `<circle cx="420" cy="60" r="22" fill="${C.coral}"/><path d="M410 50l20 20M430 50l-20 20" stroke="${C.paper}" stroke-width="5" stroke-linecap="round"/>` : ""}`,
    `${animate ? "is-animated" : ""} lp-robot`,
  );
}

/** The same run as a table: one row per step, what Bolt did, and what that left behind. */
export const SENSOR_WORD = {
  dirty: ["Mud, reads 0", "Lodo, marca 0"],
  clean: ["Clean, reads 38", "Limpio, marca 38"],
};
export const CAN_WORD = {
  none: ["Not tried", "Sin probar"],
  holds: ["Held", "Sostenida"],
  drops: ["Dropped", "Caída"],
};

// ── Garden ───────────────────────────────────────────────────────────────────────────────────────────────
function person(x, y, shirt, { wheels = false } = {}) {
  return `<g transform="translate(${x} ${y})"><circle cx="0" cy="-34" r="10" fill="#b97a50"/><rect x="-10" y="-23" width="20" height="${wheels ? 16 : 26}" rx="6" fill="${shirt}"/>
    ${wheels ? `<rect x="-14" y="-6" width="28" height="6" rx="3" fill="${C.dark}"/><circle cx="0" cy="6" r="13" fill="none" stroke="${C.navy}" stroke-width="4"/><circle cx="0" cy="6" r="3" fill="${C.navy}"/>` : `<rect x="-9" y="3" width="7" height="14" fill="${C.navy}"/><rect x="2" y="3" width="7" height="14" fill="${C.navy}"/>`}</g>`;
}
const flower = (x, y, tall) => {
  const top = tall ? y - 86 : y - 20;
  const petals = Array.from(
    { length: 8 },
    (_, i) =>
      `<ellipse cx="${x}" cy="${top - 14}" rx="5" ry="${tall ? 11 : 6}" fill="${C.amber}" transform="rotate(${i * 45} ${x} ${top})"/>`,
  ).join("");
  return `<g class="lp-grow"><path d="M${x} ${y} V${top}" stroke="${C.leaf2}" stroke-width="${tall ? 5 : 3}" stroke-linecap="round"/><ellipse cx="${x + 12}" cy="${y - (tall ? 30 : 8)}" rx="12" ry="5" fill="${C.leaf}"/>${tall ? petals : ""}<circle cx="${x}" cy="${top}" r="${tall ? 10 : 5}" fill="${tall ? C.soil : C.leaf}"/></g>`;
};

/**
 * The school garden for one message. `v`: { sunny: bool|null (null = nothing planted), way: "ramp"|"steps"|"grass",
 * visitor: "" | "pepita" | "mateo", rolls: bool }.
 */
export function gardenSVG(v, { id = "garden", alt = "", animate = false } = {}) {
  const bx = v.sunny === false ? 372 : 170;
  const placed = v.sunny !== null;
  const way =
    v.way === "ramp"
      ? `<path d="M${bx - 130} 244L${bx - 46} 214V244Z" fill="${C.teal}" stroke="${C.navy}" stroke-width="3" stroke-linejoin="round"/><path d="M${bx - 112} 238l50-18M${bx - 90} 238l36-13" stroke="${C.paper}" stroke-width="2"/>`
      : v.way === "steps"
        ? [0, 1, 2]
            .map(
              (i) =>
                `<rect x="${bx - 108 + i * 22}" y="${238 - (i + 1) * 9}" width="22" height="${(i + 1) * 9 + 6}" fill="#c9b99a" stroke="${C.navy}" stroke-width="3"/>`,
            )
            .join("")
        : `<g stroke="${C.leaf2}" stroke-width="3" stroke-linecap="round"><path d="M${bx - 90} 246l4-10M${bx - 82} 246l-2-9M${bx - 70} 246l3-11"/></g>`;
  const mateoX = v.rolls ? bx - 20 : bx - 150;
  const mateoY = v.rolls ? 188 : 246;
  return svg(
    id,
    alt,
    `
    <rect width="480" height="300" rx="16" fill="#dff0f2"/>
    <circle cx="86" cy="52" r="26" fill="${C.amber}"/><g stroke="${C.amber}" stroke-width="5" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line x1="86" y1="52" x2="${86 + Math.cos((a * Math.PI) / 180) * 44}" y2="${52 + Math.sin((a * Math.PI) / 180) * 44}" transform="translate(0 0)" stroke-dasharray="0 32 12"/>`).join("")}</g>
    <rect y="214" width="480" height="86" fill="#b9dcb7"/>
    <g><rect x="396" y="130" width="14" height="92" fill="${C.soil}"/><circle cx="403" cy="104" r="52" fill="${C.leaf2}"/><circle cx="372" cy="124" r="34" fill="${C.leaf}"/><circle cx="436" cy="124" r="34" fill="${C.leaf}"/></g>
    <ellipse cx="392" cy="246" rx="96" ry="22" fill="${C.navy}" opacity=".22"/>
    <path d="M24 214V170M60 214V170M96 214V170M132 214V170" stroke="#c9b99a" stroke-width="7"/><path d="M14 184H146M14 204H146" stroke="#c9b99a" stroke-width="6"/>
    <rect x="${bx - 46}" y="214" width="132" height="30" rx="4" fill="${C.soil}"/><rect x="${bx - 46}" y="210" width="132" height="10" rx="4" fill="#a97a58"/>
    ${way}
    ${placed ? flower(bx + 20, 212, v.sunny) : `<rect x="${bx - 10}" y="190" width="40" height="26" rx="3" fill="${C.paper}" stroke="${C.navy}" stroke-width="3"/><circle cx="${bx + 10}" cy="203" r="5" fill="${C.amber}"/>`}
    ${v.visitor === "pepita" ? person(bx + 70, 244, C.teal) : ""}
    ${v.visitor === "mateo" ? person(mateoX, mateoY, C.amber, { wheels: true }) : ""}
    ${v.visitor === "mateo" && !v.rolls ? `<g transform="translate(${bx - 150} 186)"><polygon points="-8,-22 8,-22 20,-10 20,6 8,18 -8,18 -20,6 -20,-10" fill="${C.coral}" stroke="${C.navy}" stroke-width="3"/><rect x="-11" y="-4" width="22" height="6" fill="${C.paper}"/></g>` : ""}`,
    `${animate ? "is-animated" : ""} lp-garden`,
  );
}

/** Small clue and choice pictures for the garden's picture cards (no text inside; the word is printed beside them). */
const PIC = {
  sun: `<circle cx="32" cy="32" r="12" fill="${C.amber}"/><g stroke="${C.amber}" stroke-width="5" stroke-linecap="round"><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13 13l6 6M45 45l6 6M13 51l6-6M45 19l6-6"/></g>`,
  shade: `<rect x="29" y="34" width="7" height="22" fill="${C.soil}"/><circle cx="32" cy="24" r="17" fill="${C.leaf2}"/><ellipse cx="32" cy="58" rx="22" ry="4" fill="${C.navy}" opacity=".3"/>`,
  bee: `<ellipse cx="22" cy="28" rx="14" ry="10" fill="${C.teal}"/><ellipse cx="42" cy="28" rx="14" ry="10" fill="${C.amber}"/><rect x="30" y="22" width="4" height="30" rx="2" fill="${C.navy}"/><path d="M32 22l-6-8M32 22l6-8" stroke="${C.navy}" stroke-width="2" fill="none"/>`,
  steps: `<path d="M6 54h14V42h14V30h14V18h10v36z" fill="#c9b99a" stroke="${C.navy}" stroke-width="3" stroke-linejoin="round"/>`,
  ramp: `<path d="M6 54L58 24V54Z" fill="${C.teal}" stroke="${C.navy}" stroke-width="3" stroke-linejoin="round"/><path d="M16 49l30-17" stroke="${C.paper}" stroke-width="3"/>`,
  grass: `<g stroke="${C.leaf2}" stroke-width="4" stroke-linecap="round"><path d="M14 54l3-18M24 54l-2-24M34 54l1-20M44 54l5-18M54 54l-1-14"/></g>`,
  wheels: `<circle cx="32" cy="38" r="18" fill="none" stroke="${C.navy}" stroke-width="5"/><circle cx="32" cy="38" r="4" fill="${C.navy}"/><path d="M32 20v36M14 38h36" stroke="${C.navy}" stroke-width="2"/><rect x="14" y="10" width="26" height="8" rx="3" fill="${C.dark}"/>`,
};
export const picHTML = (name) =>
  raw(
    `<svg class="lp-pic" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${PIC[name] || ""}</svg>`,
  );

/** Two small faces for the garden listeners. */
export const GARDEN_FACE = {
  pepita: `<circle cx="36" cy="30" r="14" fill="#b97a50"/><path d="M20 26Q36 6 52 26Q44 18 36 19Q28 18 20 26Z" fill="${C.navy}"/><path d="M12 66C12 50 22 44 36 44S60 50 60 66Z" fill="${C.teal}"/><path d="M30 35Q36 40 42 35" fill="none" stroke="${C.navy}" stroke-width="2" stroke-linecap="round"/>`,
  mateo: `<circle cx="36" cy="30" r="14" fill="#e0ad84"/><path d="M22 28Q22 12 36 12T50 28Q44 20 36 21T22 28Z" fill="#6b4630"/><path d="M12 66C12 50 22 44 36 44S60 50 60 66Z" fill="${C.amber}"/><path d="M30 35Q36 40 42 35" fill="none" stroke="${C.navy}" stroke-width="2" stroke-linecap="round"/>`,
};
