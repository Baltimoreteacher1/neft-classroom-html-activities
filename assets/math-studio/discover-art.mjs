// Drawing helpers for the opening investigations: original flat artwork with one ink outline. Pure strings, no DOM.
export const INK = '#17324d';
export const r1 = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Numbers as the page writes them: a true minus sign, and no long decimals. */
export const num = (n) => String(Number(Number(n).toFixed(2))).replace('-', '−');

export const text = (x, y, s, { size = 24, fill = INK, anchor = 'middle', weight = 800, halo = '' } = {}) =>
  `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${fill}"${halo ? ` stroke="${halo}" stroke-width="6" stroke-linejoin="round" paint-order="stroke"` : ''}>${esc(s)}</text>`;
export const rect = (x, y, w, h, fill, rx = 0, extra = `stroke="${INK}" stroke-width="3"`) =>
  `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(Math.max(0, w))}" height="${r1(Math.max(0, h))}" rx="${rx}" fill="${fill}" ${extra}/>`;
export const path = (d, fill = 'none', extra = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`) =>
  `<path d="${d}" fill="${fill}" ${extra}/>`;
export const poly = (pts, fill, extra = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`) =>
  `<polygon points="${pts.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ')}" fill="${fill}" ${extra}/>`;

/** Blend two #rrggbb colours. */
export function blend(a, b, t) {
  const part = (c, i) => Number.parseInt(c.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
}

const EARS = {
  bear: (c) => `<circle cx="-27" cy="-27" r="13" fill="${c}"/><circle cx="27" cy="-27" r="13" fill="${c}"/><circle cx="-27" cy="-27" r="6" fill="#f3cfa4" stroke="none"/><circle cx="27" cy="-27" r="6" fill="#f3cfa4" stroke="none"/>`,
  cat: (c) => `<path d="M-35-14-33-50-8-32Z" fill="${c}"/><path d="M35-14 33-50 8-32Z" fill="${c}"/><path d="M-29-24-28-39-17-31ZM29-24 28-39 17-31Z" fill="#f6b8a0" stroke="none"/>`,
  rabbit: (c) => `<path d="M-20-28C-32-58-27-84-16-84S-3-58-7-32Z" fill="${c}"/><path d="M20-28C32-58 27-84 16-84S3-58 7-32Z" fill="${c}"/><path d="M-17-40C-22-60-20-73-16-73S-10-58-12-40ZM17-40C22-60 20-73 16-73S10-58 12-40Z" fill="#f6b8a0" stroke="none"/>`,
  owl: (c) => `<path d="M-34-12-34-46-10-34ZM34-12 34-46 10-34Z" fill="${c}"/>`,
};
const COAT = { bear: ['#b9794a', '#f3dcc0'], cat: ['#f0a04b', '#fff1dc'], rabbit: ['#d9cdbd', '#fffaf1'], owl: ['#7d8f6a', '#f4ead2'] };

/** A head and shoulders that react to the test: "wait", "happy" or "puzzled". Decoration: the words carry the result. */
export function critter(kind, x, y, mood = 'wait', scale = 1, shirt = '#2f7f7a') {
  const [coat, face] = COAT[kind];
  const eye = mood === 'happy'
    ? `<path d="M-20-5q6-8 12 0M8-5q6-8 12 0" fill="none"/>`
    : `<circle cx="-14" cy="-5" r="4.5" fill="${INK}" stroke="none"/><circle cx="14" cy="-5" r="4.5" fill="${INK}" stroke="none"/><circle cx="-12.5" cy="-6.5" r="1.5" fill="#fff" stroke="none"/><circle cx="15.500" cy="-6.5" r="1.5" fill="#fff" stroke="none"/>${mood === 'puzzled' ? '<path d="M-21-15-9-19M9-16l12 0" fill="none"/>' : ''}`;
  const beak = kind === 'owl';
  const mouth = beak ? '<path d="M-7 3 0 15 7 3Z" fill="#e9a93a"/>'
    : `<path d="M-5 5h10l-5 6Z" fill="${INK}"/>${mood === 'happy' ? '<path d="M-10 13q10 13 20 0Z" fill="#c8553f"/>' : mood === 'puzzled' ? '<path d="M-8 19q8-7 15 0" fill="none"/>' : '<path d="M-8 14q8 6 16 0" fill="none"/>'}`;
  return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${scale})" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M-44 82C-44 44-26 32 0 32S44 44 44 82Z" fill="${shirt}"/>${EARS[kind](coat)}<ellipse rx="39" ry="36" fill="${coat}"/><ellipse cy="${beak ? -2 : 9}" rx="${beak ? 31 : 24}" ry="${beak ? 23 : 19}" fill="${face}" stroke="none"/>${eye}${mouth}</g>`;
}

export const cloud = (x, y, s = 1) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M-40 12a16 16 0 0 1 6-30 24 24 0 0 1 44-6 18 18 0 0 1 24 36Z" fill="#fff" opacity=".9"/>`;
export const leaf = (x, y, a, c = '#7fa27b') =>
  `<path transform="translate(${x} ${y}) rotate(${a})" d="M0 0C10-16 32-18 46 0 32 14 10 14 0 0Z" fill="${c}"/>`;
