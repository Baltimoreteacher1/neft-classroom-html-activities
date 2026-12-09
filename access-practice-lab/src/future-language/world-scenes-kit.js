// Future Language Lab — shared drawing kit for the world-simulation scenes (world-scenes*.js).
// Palette, escaping, the label pill, and a few reusable sprites. Pure string builders: safe to import in Node.

export const W = 680;
export const H = 360;
export const FONT = 'font-family="Atkinson Hyperlegible, system-ui, sans-serif"';

// Lab palette only (Warm Paper, Deep Harbor, Sea/Bright Teal, Warm Sun, Terracotta, Botanical Green, Soft Sky).
export const C = Object.freeze({
  navy: "#15324a",
  teal: "#0d7a74",
  bright: "#1fa6a2",
  sun: "#f0b443",
  sunSoft: "#fde18c",
  coral: "#c85a38",
  coralSoft: "#fbe3da",
  green: "#2a7f56",
  leaf: "#2fa36c",
  cream: "#faf6ee",
  paper: "#fffcf5",
  sky: "#e3f2ee",
  mist: "#9fb1bc",
  steel: "#5b7285",
  brass: "#b98a2e",
  white: "#ffffff",
});

export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch],
  );
export const clip = (s, n) => (String(s).length > n ? `${String(s).slice(0, n - 1)}…` : String(s));
export const f1 = (n) => (Number.isFinite(n) ? Number(n).toFixed(1) : "0");

/** A rounded label. `cls` tags it so narrow screens can hide in-drawing labels that have an HTML twin. */
export function pill(
  x,
  y,
  text,
  {
    fill = C.white,
    ink = C.navy,
    stroke = C.navy,
    size = 13,
    anchor = "middle",
    cls = "fl-ws-lbl",
  } = {},
) {
  const w = Math.max(40, String(text).length * size * 0.56 + 22);
  const x0 = anchor === "middle" ? x - w / 2 : x;
  return `<g class="${cls}"><rect x="${f1(x0)}" y="${y - 15}" width="${f1(w)}" height="28" rx="14" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
    <text x="${f1(x0 + w / 2)}" y="${y + 4}" text-anchor="middle" ${FONT} font-size="${size}" font-weight="700" fill="${ink}">${esc(text)}</text></g>`;
}

/** Animation hooks: a class plus an optional delay, only when the render is the fresh result of a submitted draft. */
export const anim = (on, cls, delay = 0) =>
  on ? ` class="${cls}" style="animation-delay:${Number(delay).toFixed(2)}s"` : "";

/** A small cog drawn around (0,0). `teeth` count, outer radius r. */
export function gear(r = 22, teeth = 8, fill = C.steel) {
  const pts = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a = (Math.PI * i) / teeth;
    const rr = i % 2 ? r * 0.78 : r;
    pts.push(`${f1(Math.cos(a) * rr)},${f1(Math.sin(a) * rr)}`);
  }
  return `<polygon points="${pts.join(" ")}" fill="${fill}" stroke="${C.navy}" stroke-width="2" stroke-linejoin="round"/><circle r="${f1(r * 0.32)}" fill="${C.cream}" stroke="${C.navy}" stroke-width="2"/>`;
}

/** Traveller sprites centred on (0,0): an explorer on foot, a shuttle, or a rover. */
export const SPRITES = {
  explorer: () => `<ellipse cx="0" cy="14" rx="11" ry="3.5" fill="${C.navy}" opacity="0.18"/>
    <rect x="-9" y="-6" width="9" height="13" rx="3" fill="${C.teal}" stroke="${C.navy}" stroke-width="1.8"/>
    <path d="M-2 -8 q2 -2 6 0 l2 16 h-10 z" fill="${C.sun}" stroke="${C.navy}" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="2" cy="-13" r="6" fill="#e9b48a" stroke="${C.navy}" stroke-width="1.8"/>
    <path d="M-4 -16 q6 -6 12 0" fill="none" stroke="${C.navy}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M-1 8 l-2 6 M5 8 l2 6" stroke="${C.navy}" stroke-width="2.4" stroke-linecap="round"/>`,
  shuttle:
    () => `<path d="M-20 0 q10 -12 30 -8 l10 8 l-10 8 q-20 4 -30 -8 z" fill="#e9eef2" stroke="${C.navy}" stroke-width="2"/>
    <circle cx="6" cy="-1" r="4" fill="${C.bright}" stroke="${C.navy}" stroke-width="1.5"/>
    <path d="M-12 -6 l-8 -8 h8 l8 6 M-12 6 l-8 8 h8 l8 -6" fill="${C.teal}" stroke="${C.navy}" stroke-width="1.5"/>
    <path d="M-22 -3 h-8 M-22 3 h-6" stroke="${C.sun}" stroke-width="3" stroke-linecap="round"/>`,
  rover:
    () => `<rect x="-16" y="-10" width="32" height="14" rx="4" fill="${C.sun}" stroke="${C.navy}" stroke-width="2"/>
    <rect x="-6" y="-18" width="12" height="8" rx="2" fill="${C.bright}" stroke="${C.navy}" stroke-width="1.8"/>
    <circle cx="-10" cy="7" r="5" fill="${C.navy}"/><circle cx="10" cy="7" r="5" fill="${C.navy}"/>`,
};
export const spriteFor = (sceneId) =>
  sceneId === "transit-hub" ? "explorer" : sceneId === "space-station" ? "shuttle" : "rover";

/** A star-shaped flag burst at (x,y): drawn whole; the CSS class only scales it in. */
export function flagBurst(x, y, on) {
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = (Math.PI * i) / 4;
    return `<path d="M${f1(Math.cos(a) * 18)} ${f1(Math.sin(a) * 18)} L${f1(Math.cos(a) * 28)} ${f1(Math.sin(a) * 28)}" stroke="${C.sun}" stroke-width="3.5" stroke-linecap="round"/>`;
  }).join("");
  return `<g transform="translate(${x} ${y})"><g${anim(on, "fl-wsx-burst", 0.2)}>${rays}</g>
    <path d="M-2 -2 v-30" stroke="${C.navy}" stroke-width="3" stroke-linecap="round"/>
    <path d="M-2 -32 l20 6 l-20 7 z" fill="${C.leaf}" stroke="${C.navy}" stroke-width="2" stroke-linejoin="round"/></g>`;
}
