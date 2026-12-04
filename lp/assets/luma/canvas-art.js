// Luma Canvas picture set: 40 original flat illustrations on a 96x96 grid.
// CSP-safe: presentation attributes only (no style, script, ids or external refs).

const S = 'stroke="#17324d" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
const L =
  'fill="none" stroke="#17324d" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"';

const C = {
  navy: "#17324d",
  teal: "#1fa6a2",
  tealTint: "#e3f4f3",
  amber: "#f2c15b",
  amberTint: "#fdf3dc",
  coral: "#f2765a",
  ivory: "#fffaf0",
  brown: "#b07a4f",
  leaf: "#4c9a5b",
  sky: "#8fc7e8",
  gray: "#c9c1ad",
  white: "#ffffff",
  skinDeep: "#8d5a3b",
  skinMid: "#c68b5e",
  skinLight: "#e8b58a",
};

// Simple head-and-shoulders figure. cx = centre x, top = top of head, s = scale.
function person(cx, top, s, skin, shirt, hair) {
  const r = 12 * s;
  const cy = top + r;
  const bodyTop = cy + r + 2 * s;
  const w = 19 * s;
  const h = 28 * s;
  return [
    `<path d="M${cx - w} ${bodyTop + h} v-${12 * s} a${w} ${15 * s} 0 0 1 ${2 * w} 0 v${12 * s} z" fill="${shirt}" ${S}/>`,
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${skin}" ${S}/>`,
    `<path d="M${cx - r} ${cy - 1 * s} a${r} ${r} 0 0 1 ${2 * r} 0 q-${r} -${5 * s} -${2 * r} 0 z" fill="${hair}" ${S}/>`,
  ].join("");
}

export const PICS = {
  apple: `<path d="M48 30c-8-6-26-5-26 16 0 18 12 32 20 32 3 0 4-2 6-2s3 2 6 2c8 0 20-14 20-32 0-21-18-22-26-16z" fill="${C.coral}" ${S}/><path d="M48 30c0-6 2-11 5-14" ${L}/><path d="M51 24c4-8 14-9 18-6-3 7-12 9-18 6z" fill="${C.leaf}" ${S}/>`,

  book: `<path d="M48 26c-8-5-20-6-32-4v50c12-2 24-1 32 4z" fill="${C.tealTint}" ${S}/><path d="M48 26c8-5 20-6 32-4v50c-12-2-24-1-32 4z" fill="${C.teal}" ${S}/><path d="M24 34c6-1 13 0 18 2M24 44c6-1 13 0 18 2M24 54c6-1 13 0 18 2" ${L}/>`,

  cup: `<path d="M64 42h6a10 10 0 0 1 0 20h-6" ${L}/><path d="M22 34h44l-5 36a6 6 0 0 1-6 5H33a6 6 0 0 1-6-5z" fill="${C.teal}" ${S}/><path d="M24 44h40" ${L}/><path d="M38 26c-3-4 3-6 0-10M50 26c-3-4 3-6 0-10" fill="none" stroke="${C.gray}" stroke-width="2.5" stroke-linecap="round"/>`,

  plate: `<ellipse cx="48" cy="52" rx="38" ry="26" fill="${C.white}" ${S}/><ellipse cx="48" cy="52" rx="24" ry="15" fill="${C.amberTint}" ${S}/><path d="M38 50c4-4 14-4 20 0" ${L}/>`,

  spoon: `<g transform="rotate(-35 48 48)"><ellipse cx="48" cy="28" rx="11" ry="15" fill="${C.gray}" ${S}/><path d="M45 42h6v38a3 3 0 0 1-6 0z" fill="${C.gray}" ${S}/></g>`,

  fork: `<g transform="rotate(-35 48 48)"><path d="M37 14v16a11 11 0 0 0 22 0V14" fill="${C.gray}" ${S}/><path d="M44 14v14M52 14v14" ${L}/><path d="M45 40h6v40a3 3 0 0 1-6 0z" fill="${C.gray}" ${S}/></g>`,

  chair: `<path d="M30 14h30a4 4 0 0 1 4 4v34H30z" fill="${C.brown}" ${S}/><path d="M24 50h46a3 3 0 0 1 3 3v6H21v-6a3 3 0 0 1 3-3z" fill="${C.amber}" ${S}/><path d="M27 59v25M67 59v25M33 59v18M61 59v18" ${L}/>`,

  table: `<rect x="10" y="34" width="76" height="10" rx="3" fill="${C.brown}" ${S}/><path d="M18 44v34M78 44v34M28 44v26M68 44v26" ${L}/><path d="M44 34v-8h8v8" fill="${C.teal}" ${S}/>`,

  bed: `<path d="M12 24v54M84 50v28" ${L}/><path d="M12 54h72v14H12z" fill="${C.brown}" ${S}/><path d="M12 54h72a0 0 0 0 0 0 0V46a6 6 0 0 0-6-6H40v14" fill="${C.sky}" ${S}/><rect x="16" y="40" width="22" height="12" rx="5" fill="${C.white}" ${S}/>`,

  door: `<rect x="24" y="10" width="48" height="76" rx="4" fill="${C.brown}" ${S}/><rect x="31" y="18" width="34" height="24" rx="2" fill="${C.amberTint}" ${S}/><rect x="31" y="50" width="34" height="28" rx="2" fill="none" ${S}/><circle cx="62" cy="47" r="3" fill="${C.amber}" ${S}/><path d="M14 86h68" ${L}/>`,

  window: `<rect x="16" y="14" width="64" height="62" rx="4" fill="${C.sky}" ${S}/><path d="M48 14v62M16 45h64" ${L}/><path d="M24 36c2-6 12-6 14 0z" fill="${C.white}" ${S}/><rect x="10" y="76" width="76" height="8" rx="3" fill="${C.ivory}" ${S}/>`,

  pencil: `<g transform="rotate(-45 48 48)"><rect x="40" y="16" width="16" height="50" fill="${C.amber}" ${S}/><path d="M40 16v-4a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v4z" fill="${C.coral}" ${S}/><path d="M40 66l8 18 8-18z" fill="${C.amberTint}" ${S}/><path d="M45 77l3 7 3-7z" fill="${C.navy}" ${S}/><path d="M48 20v42" ${L}/></g>`,

  backpack: `<path d="M38 20v-4a10 10 0 0 1 20 0v4" ${L}/><rect x="22" y="20" width="52" height="64" rx="16" fill="${C.teal}" ${S}/><rect x="30" y="52" width="36" height="24" rx="6" fill="${C.tealTint}" ${S}/><path d="M30 60h36M48 34v10" ${L}/>`,

  bus: `<rect x="10" y="20" width="76" height="52" rx="8" fill="${C.amber}" ${S}/><rect x="16" y="28" width="18" height="16" rx="2" fill="${C.sky}" ${S}/><rect x="39" y="28" width="18" height="16" rx="2" fill="${C.sky}" ${S}/><rect x="62" y="28" width="18" height="16" rx="2" fill="${C.sky}" ${S}/><path d="M10 54h76" ${L}/><circle cx="28" cy="74" r="8" fill="${C.navy}" ${S}/><circle cx="68" cy="74" r="8" fill="${C.navy}" ${S}/>`,

  school: `<path d="M12 40L48 18l36 22z" fill="${C.coral}" ${S}/><rect x="16" y="40" width="64" height="44" fill="${C.amberTint}" ${S}/><rect x="40" y="58" width="16" height="26" rx="2" fill="${C.teal}" ${S}/><rect x="22" y="50" width="12" height="12" rx="2" fill="${C.sky}" ${S}/><rect x="62" y="50" width="12" height="12" rx="2" fill="${C.sky}" ${S}/><path d="M48 18V6l10 4-10 4" fill="${C.amber}" ${S}/>`,

  clock: `<circle cx="48" cy="48" r="34" fill="${C.ivory}" ${S}/><path d="M48 48V28M48 48l14 8" ${L}/><circle cx="48" cy="48" r="3" fill="${C.navy}"/><path d="M48 18v5M48 73v5M18 48h5M73 48h5" ${L}/>`,

  sun: `<circle cx="48" cy="48" r="18" fill="${C.amber}" ${S}/><path d="M48 10v12M48 74v12M10 48h12M74 48h12M21 21l8 8M67 67l8 8M75 21l-8 8M29 67l-8 8" ${L}/>`,

  cloud: `<path d="M26 70a14 14 0 0 1-2-28 20 20 0 0 1 38-6 16 16 0 0 1 8 34z" fill="${C.white}" ${S}/><path d="M24 42a20 20 0 0 1 4 0" fill="none" stroke="${C.sky}" stroke-width="2.5" stroke-linecap="round"/>`,

  rain: `<path d="M26 54a13 13 0 0 1-2-26 19 19 0 0 1 36-6 15 15 0 0 1 8 32z" fill="${C.sky}" ${S}/><path d="M30 64l-4 10M48 64l-4 10M66 64l-4 10M39 76l-3 8M57 76l-3 8" fill="none" stroke="${C.teal}" stroke-width="3" stroke-linecap="round"/>`,

  tree: `<path d="M42 56h12v30H42z" fill="${C.brown}" ${S}/><circle cx="48" cy="38" r="26" fill="${C.leaf}" ${S}/><path d="M38 30a10 10 0 0 1 8-6" fill="none" stroke="${C.tealTint}" stroke-width="2.5" stroke-linecap="round"/>`,

  plant: `<path d="M48 58V34" ${L}/><path d="M48 44c-14 0-20-10-20-20 12 0 20 8 20 20z" fill="${C.leaf}" ${S}/><path d="M48 38c12 0 18-8 18-18-10 0-18 6-18 18z" fill="${C.leaf}" ${S}/><path d="M28 58h40l-6 28H34z" fill="${C.coral}" ${S}/><path d="M26 58h44" ${L}/>`,

  dog: `<path d="M20 78c0-16 10-26 28-26s28 10 28 26z" fill="${C.amber}" ${S}/><circle cx="48" cy="40" r="20" fill="${C.amber}" ${S}/><path d="M30 28c-8 2-10 18-4 22 4-2 6-12 4-22zM66 28c8 2 10 18 4 22-4-2-6-12-4-22z" fill="${C.brown}" ${S}/><ellipse cx="48" cy="48" rx="6" ry="4" fill="${C.navy}"/><circle cx="40" cy="38" r="2.5" fill="${C.navy}"/><circle cx="56" cy="38" r="2.5" fill="${C.navy}"/>`,

  cat: `<path d="M22 78c0-16 10-24 26-24s26 8 26 24z" fill="${C.gray}" ${S}/><path d="M28 44V18l12 10h16l12-10v26a20 18 0 0 1-40 0z" fill="${C.gray}" ${S}/><circle cx="40" cy="42" r="2.5" fill="${C.navy}"/><circle cx="56" cy="42" r="2.5" fill="${C.navy}"/><path d="M45 49l3 3 3-3M30 50h-10M66 50h10M31 55l-9 3M65 55l9 3" ${L}/>`,

  ball: `<circle cx="48" cy="48" r="34" fill="${C.coral}" ${S}/><path d="M14 48h68M48 14c-14 14-14 54 0 68M48 14c14 14 14 54 0 68" ${L}/>`,

  shoe: `<path d="M12 70V48c0-6 4-10 10-10h10c2 8 10 12 18 12 16 0 34 6 34 18v2z" fill="${C.teal}" ${S}/><path d="M12 70h72v6a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z" fill="${C.white}" ${S}/><path d="M38 50l6-6M46 53l6-6" ${L}/>`,

  shirt: `<path d="M34 16l-22 12 8 18 8-4v42h40V42l8 4 8-18-22-12c-2 6-8 10-14 10s-12-4-14-10z" fill="${C.sky}" ${S}/><path d="M28 42v-4M68 42v-4" ${L}/>`,

  bread: `<path d="M22 46c-10-4-10-28 26-28s36 24 26 28v32a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4z" fill="${C.brown}" ${S}/><path d="M28 48c-6-4-4-20 20-20s26 16 20 20v28H28z" fill="${C.amberTint}" ${S}/>`,

  milk: `<path d="M30 30l6-14h24l6 14v54H30z" fill="${C.white}" ${S}/><path d="M36 16v-6h24v6" fill="${C.sky}" ${S}/><path d="M30 30h36" ${L}/><path d="M30 48h36v22H30z" fill="${C.sky}" ${S}/><path d="M40 62c2-6 6-8 8-8s6 2 8 8" ${L}/>`,

  banana: `<path d="M18 26C16 62 44 84 82 70c2-1 2-4 0-5C54 70 34 54 30 24z" fill="${C.amber}" ${S}/><path d="M19 27l-1-10h10l2 8z" fill="${C.brown}" ${S}/><path d="M26 40c4 16 18 26 40 28" ${L}/>`,

  carrot: `<path d="M30 40l34-10c4 4 6 8 4 12L22 84c-4 2-6 0-4-4z" fill="${C.coral}" ${S}/><path d="M64 30c0-12 6-18 14-20-2 8-6 14-14 20zM64 30c8-6 16-6 22 0-8 4-16 4-22 0zM64 30c-2-10-8-16-16-16 2 8 8 14 16 16z" fill="${C.leaf}" ${S}/><path d="M36 54l8 4M30 66l7 3" ${L}/>`,

  house: `<path d="M10 46L48 14l38 32z" fill="${C.coral}" ${S}/><rect x="18" y="44" width="60" height="40" fill="${C.ivory}" ${S}/><rect x="42" y="58" width="14" height="26" rx="2" fill="${C.brown}" ${S}/><rect x="24" y="54" width="12" height="12" rx="2" fill="${C.sky}" ${S}/><rect x="62" y="54" width="10" height="12" rx="2" fill="${C.sky}" ${S}/>`,

  phone: `<rect x="28" y="10" width="40" height="76" rx="8" fill="${C.navy}" ${S}/><rect x="33" y="18" width="30" height="54" rx="3" fill="${C.tealTint}" ${S}/><circle cx="48" cy="79" r="3" fill="${C.gray}"/><rect x="38" y="26" width="20" height="6" rx="3" fill="${C.teal}"/><rect x="38" y="38" width="14" height="6" rx="3" fill="${C.amber}"/>`,

  car: `<path d="M8 64V52c0-4 3-7 7-8l11-2 10-14h28l12 14 6 2c3 1 6 4 6 8v12z" fill="${C.coral}" ${S}/><path d="M32 42l6-9h10v9zM54 42v-9h8l7 9z" fill="${C.sky}" ${S}/><circle cx="26" cy="66" r="9" fill="${C.navy}" ${S}/><circle cx="70" cy="66" r="9" fill="${C.navy}" ${S}/><circle cx="26" cy="66" r="3" fill="${C.gray}"/><circle cx="70" cy="66" r="3" fill="${C.gray}"/>`,

  park: `<path d="M6 76c20-8 64-8 84 0v12H6z" fill="${C.leaf}" ${S}/><path d="M28 56h6v22h-6z" fill="${C.brown}" ${S}/><circle cx="31" cy="40" r="18" fill="${C.leaf}" ${S}/><path d="M52 64h36M56 64v12M84 64v12M52 58h36" ${L}/><circle cx="74" cy="22" r="8" fill="${C.amber}" ${S}/>`,

  ice: `<path d="M12 52l8-8h30v30l-8 8V52z" fill="${C.tealTint}" opacity="0.9" ${S}/><rect x="12" y="52" width="30" height="30" rx="3" fill="${C.sky}" opacity="0.85" ${S}/><path d="M17 58v9M17 72v2" fill="none" stroke="${C.white}" stroke-width="3" stroke-linecap="round"/><path d="M48 52l8-8h30v30l-8 8V52z" fill="${C.tealTint}" opacity="0.9" ${S}/><rect x="48" y="52" width="30" height="30" rx="3" fill="${C.sky}" opacity="0.85" ${S}/><path d="M53 58v9M53 72v2" fill="none" stroke="${C.white}" stroke-width="3" stroke-linecap="round"/><path d="M30 20l8-8h30v30l-8 8V20z" fill="${C.tealTint}" opacity="0.9" ${S}/><rect x="30" y="20" width="30" height="30" rx="3" fill="${C.sky}" opacity="0.85" ${S}/><path d="M35 26v9M35 40v2" fill="none" stroke="${C.white}" stroke-width="3" stroke-linecap="round"/>`,

  store: `<rect x="14" y="40" width="68" height="44" fill="${C.ivory}" ${S}/><path d="M10 26h76l-4 16H14z" fill="${C.teal}" ${S}/><path d="M29 26l-3 16M48 26v16M67 26l3 16" ${L}/><rect x="22" y="52" width="24" height="18" rx="2" fill="${C.sky}" ${S}/><rect x="54" y="52" width="18" height="32" rx="2" fill="${C.brown}" ${S}/><path d="M10 26l6-12h64l6 12" fill="${C.tealTint}" ${S}/>`,

  family:
    person(24, 28, 1.05, C.skinDeep, C.teal, C.navy) +
    person(72, 28, 1.05, C.skinLight, C.coral, C.brown) +
    person(48, 45, 0.75, C.skinMid, C.amber, C.navy),

  teacher: `<rect x="44" y="12" width="44" height="32" rx="3" fill="${C.leaf}" ${S}/><path d="M52 24h20M52 32h12" fill="none" stroke="${C.white}" stroke-width="2.5" stroke-linecap="round"/>${person(30, 30, 1.05, C.skinMid, C.teal, C.navy)}<path d="M46 62l14-22" ${L}/>`,

  child: `<circle cx="29" cy="28" r="7" fill="${C.brown}" ${S}/><circle cx="67" cy="28" r="7" fill="${C.brown}" ${S}/>${person(48, 14, 1.3, C.skinLight, C.amber, C.brown)}`,

  parent: `${person(36, 14, 1.3, C.skinDeep, C.teal, C.navy)}${person(70, 45, 0.75, C.skinMid, C.coral, C.navy)}`,
};

function escapeLabel(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function picSvg(id, label) {
  const safe = escapeLabel(label);
  const inner = Object.prototype.hasOwnProperty.call(PICS, id)
    ? PICS[id]
    : `<rect x="6" y="6" width="84" height="84" rx="16" fill="${C.amberTint}" ${S}/><text x="48" y="54" text-anchor="middle" font-size="14" font-family="system-ui, sans-serif" fill="${C.navy}">${safe}</text>`;
  return `<svg viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${safe}" class="luma-pic" focusable="false">${inner}</svg>`;
}
