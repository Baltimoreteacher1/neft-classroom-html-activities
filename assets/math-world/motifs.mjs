// One small original scene per region, drawn in the site palette. Decorative: every one is aria-hidden.
const svg = (body) => `<svg class="mw-motif" viewBox="0 0 96 64" aria-hidden="true" focusable="false">${body}</svg>`;
const NAVY = '#17324d';
const TEAL = '#1fa6a2';
const AMBER = '#f2c15b';
const CORAL = '#d9694a';
const r = (x, y, w, h, fill, rx = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const c = (x, y, rad, fill) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}"/>`;
const p = (d, fill = 'none', stroke = NAVY, w = 3) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const ground = r(4, 56, 88, 4, NAVY);

export const MOTIFS = {
  'statistics-observatory': svg(`${ground}${p('M24 56V36a24 22 0 0 1 48 0v20', TEAL)}${p('M48 34 72 10', 'none', NAVY, 6)}${c(14, 14, 3, AMBER)}${c(30, 8, 2, AMBER)}${c(84, 30, 3, AMBER)}`),
  'decimal-design-shop': svg(`${ground}${r(12, 20, 72, 14, AMBER)}${p('M30 20v14M48 20v14M66 20v14')}${p('M22 46h52', 'none', TEAL, 5)}${c(48, 46, 4, CORAL)}`),
  'data-investigation-center': svg(`${ground}${r(14, 40, 10, 16, TEAL)}${r(30, 28, 10, 28, AMBER)}${r(46, 34, 10, 22, TEAL)}${c(66, 24, 14, '#fff')}${p('M66 10a14 14 0 1 1 0 28a14 14 0 1 1 0-28M76 36l12 14')}`),
  'ratio-railway': svg(`${ground}${r(8, 30, 28, 18, TEAL, 4)}${r(40, 30, 22, 18, AMBER)}${r(66, 30, 22, 18, AMBER)}${r(12, 18, 12, 14, NAVY)}${[14, 30, 46, 56, 72, 82].map((x) => c(x, 50, 5, NAVY)).join('')}`),
  'rate-harbor': svg(`${p('M4 52q11-8 22 0t22 0t22 0t22 0', 'none', TEAL, 4)}${p('M22 40h50l-8 10H30Z', AMBER)}${p('M46 40V10l22 26H46', '#fff')}${c(82, 14, 7, CORAL)}`),
  'percent-marketplace': svg(`${ground}${r(16, 28, 64, 28, '#fff')}${p('M12 28 20 12h56l8 16Z', CORAL)}${p('M34 46 62 34')}${c(36, 36, 4, TEAL)}${c(60, 46, 4, TEAL)}`),
  'geometry-pavilion': svg(`${ground}${p('M10 56 48 12l38 44Z', TEAL)}${p('M48 12v44', 'none', '#fff', 3)}${r(48, 46, 10, 10, AMBER)}`),
  'surface-area-factory': svg(`${ground}${p('M20 30h36v24H20Z', AMBER)}${p('M20 30l14-14h36L56 30Z', TEAL)}${p('M56 30l14-14v24L56 54Z', CORAL)}`),
  'fraction-food-truck': svg(`${r(8, 16, 56, 32, TEAL, 6)}${p('M64 26h16l8 12v10H64Z', AMBER)}${r(18, 24, 36, 14, '#fff')}${c(24, 50, 7, NAVY)}${c(74, 50, 7, NAVY)}${p('M36 24v14M18 31h36', 'none', NAVY, 2)}`),
  'expression-workshop': svg(`${ground}${c(34, 32, 16, AMBER)}${c(34, 32, 6, '#fff')}${p('M34 10v8M34 46v8M12 32h8M48 32h8M19 17l6 6M43 41l6 6M19 47l6-6M43 23l6-6', 'none', AMBER, 6)}${p('M62 20l22 22M84 20 62 42', 'none', TEAL, 6)}`),
  'integer-expedition': svg(`${p('M4 34h88', 'none', TEAL, 4)}${p('M10 34 34 8l16 18 10-10 26 18Z', NAVY)}${p('M20 40l14 14 16-10 16 12 16-16', 'none', AMBER, 4)}`),
  'coordinate-city': svg(`${ground}${r(14, 28, 14, 28, TEAL)}${r(32, 14, 16, 42, NAVY)}${r(52, 34, 14, 22, AMBER)}${r(70, 22, 14, 34, TEAL)}${p('M6 8v14M6 8h14', 'none', CORAL, 3)}`),
  'equation-bureau': svg(`${ground}${p('M48 56V14M20 20h56', 'none', NAVY, 4)}${p('M8 40 20 20l12 20Z', AMBER)}${p('M64 40l12-20 12 20Z', AMBER)}${c(48, 12, 5, TEAL)}`),
  'relationship-lighthouse': svg(`${ground}${p('M38 56 42 20h12l4 36Z', '#fff')}${p('M41 32h14M39 44h18', 'none', CORAL, 5)}${r(40, 10, 16, 10, AMBER)}${p('M34 14 10 8M34 18 12 26M62 14l24-6M62 18l22 8', 'none', AMBER, 3)}`),
};
