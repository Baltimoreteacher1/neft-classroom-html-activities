// Decorative art for the Learning Lab (Practice HTML) pages: one emblem per unit in the hero, and one icon per stage.
// Every picture is aria-hidden; the page's text says everything. The pictures still show correct mathematics
// (3(x + 2) is three rows of x + 2; the balance holds x + 3 = 7 with x = 4; 35 of 100 squares are shaded for 35%),
// because students read pictures. Called by lessonPage() and stageHead() in math-studio-page.mjs.

const C = {
  navy: "#17324D",
  teal: "#1FA6A2",
  tealLight: "#5FD3C8",
  amber: "#F2C15B",
  terra: "#F09A72",
  sage: "#B5D3AE",
  cream: "#F7F4EC",
  line: "rgb(255 255 255 / 22%)",
};
const T = (x, y, s, size = 18, fill = C.cream, w = 800) =>
  `<text x="${x}" y="${y}" font-family="Nunito, sans-serif" font-size="${size}" font-weight="${w}" fill="${fill}" text-anchor="middle">${s}</text>`;

// Unit 2: a dot plot with its balance point (the mean) under it. Data 2,3,3,4,4,4,5,5,6 has mean 4.
function data() {
  const counts = { 2: 1, 3: 2, 4: 3, 5: 2, 6: 1 };
  const x = (v) => 60 + (v - 1) * 48;
  let dots = "";
  for (const [v, n] of Object.entries(counts))
    for (let i = 0; i < n; i++)
      dots += `<circle cx="${x(+v)}" cy="${150 - i * 26}" r="10" fill="${[C.tealLight, C.amber, C.terra][i]}"/>`;
  const ticks = [1, 2, 3, 4, 5, 6, 7]
    .map(
      (v) =>
        `<path d="M${x(v)} 170 v8" stroke="${C.cream}" stroke-width="2"/>${T(x(v), 198, v, 14)}`,
    )
    .join("");
  return `<path d="M40 170 H340" stroke="${C.cream}" stroke-width="3" stroke-linecap="round"/>${ticks}${dots}<path d="M${x(4)} 182 l-10 16 h20 z" fill="${C.amber}"/>${T(x(4) + 52, 30, "mean = 4", 16, C.amber)}`;
}

// Unit 3: a tape diagram for the ratio 2 : 3 and its doubled partner 4 : 6.
function ratio() {
  const box = (x, y, fill) =>
    `<rect x="${x}" y="${y}" width="40" height="34" rx="6" fill="${fill}" stroke="${C.navy}" stroke-width="2"/>`;
  let a = "",
    b = "";
  for (let i = 0; i < 2; i++) a += box(110 + i * 44, 50, C.tealLight);
  for (let i = 0; i < 3; i++) b += box(110 + i * 44, 100, C.amber);
  return `${T(70, 73, "red", 16)}${T(70, 123, "blue", 16)}${a}${b}${T(190, 170, "2 : 3  =  4 : 6", 22, C.cream)}<path d="M260 67 h36 M260 117 h36" stroke="${C.line}" stroke-width="2" stroke-dasharray="4 5"/>${T(316, 73, "×2", 16, C.terra)}${T(316, 123, "×2", 16, C.terra)}`;
}

// Unit 4: a hundred grid with 35 squares shaded = 35%.
function percent() {
  let cells = "";
  for (let r = 0; r < 10; r++)
    for (let c = 0; c < 10; c++) {
      const n = c * 10 + r; // fill column by column
      cells += `<rect x="${70 + c * 15}" y="${30 + r * 15}" width="13" height="13" rx="2" fill="${n < 35 ? C.tealLight : "rgb(255 255 255 / 14%)"}"/>`;
    }
  return `${cells}${T(290, 100, "35%", 34, C.amber, 900)}${T(290, 130, "35 of 100", 15)}`;
}

// Unit 5: a parallelogram with base and height, and a rectangular prism.
function geometry() {
  return `<path d="M40 160 L80 60 L210 60 L170 160 Z" fill="${C.tealLight}" fill-opacity="0.85" stroke="${C.cream}" stroke-width="3" stroke-linejoin="round"/><path d="M80 60 V160" stroke="${C.amber}" stroke-width="3" stroke-dasharray="6 5"/><path d="M80 148 h12 v12" fill="none" stroke="${C.amber}" stroke-width="2"/>${T(105, 185, "base", 15)}${T(66, 115, "h", 16, C.amber)}
<g transform="translate(230 70)"><path d="M0 30 L60 30 L60 100 L0 100 Z" fill="${C.terra}" stroke="${C.cream}" stroke-width="2.5"/><path d="M0 30 L30 6 L90 6 L60 30 Z" fill="${C.amber}" stroke="${C.cream}" stroke-width="2.5"/><path d="M60 30 L90 6 L90 76 L60 100 Z" fill="#D9784F" stroke="${C.cream}" stroke-width="2.5"/></g>`;
}

// Unit 6: algebra tiles showing 3(x + 2) = 3x + 6.
function expressions() {
  let rows = "";
  for (let r = 0; r < 3; r++) {
    const y = 40 + r * 40;
    rows += `<rect x="70" y="${y}" width="100" height="34" rx="5" fill="${C.tealLight}" stroke="${C.navy}" stroke-width="2"/>${T(120, y + 23, "x", 18, C.navy)}`;
    rows += `<rect x="174" y="${y}" width="34" height="34" rx="5" fill="${C.amber}" stroke="${C.navy}" stroke-width="2"/><rect x="212" y="${y}" width="34" height="34" rx="5" fill="${C.amber}" stroke="${C.navy}" stroke-width="2"/>`;
  }
  return `${T(48, 105, "3", 26, C.terra, 900)}${rows}${T(190, 190, "3(x + 2) = 3x + 6", 20)}`;
}

// Unit 7: a coordinate plane with (2, 3) and its reflection (−2, 3).
function coordinates() {
  const o = { x: 190, y: 110 },
    u = 20;
  let grid = "";
  for (let i = -6; i <= 6; i++)
    grid += `<path d="M${o.x + i * u} 20 V200 M${o.x - 120} ${o.y + i * u} H${o.x + 120}" stroke="${C.line}" stroke-width="1"/>`;
  const p = (x, y) => [o.x + x * u, o.y - y * u];
  const [ax, ay] = p(2, 3),
    [bx, by] = p(-2, 3);
  return `<clipPath id="ms-art-c"><rect x="70" y="20" width="240" height="180"/></clipPath><g clip-path="url(#ms-art-c)">${grid}</g><path d="M${o.x} 20 V200 M70 ${o.y} H310" stroke="${C.cream}" stroke-width="2.5"/><path d="M${bx + 12} ${by} H${ax - 12}" stroke="${C.amber}" stroke-width="2.5" stroke-dasharray="5 5"/><circle cx="${ax}" cy="${ay}" r="9" fill="${C.tealLight}"/><circle cx="${bx}" cy="${by}" r="9" fill="${C.terra}"/>${T(ax + 30, ay - 12, "(2, 3)", 14)}${T(bx - 32, by - 12, "(−2, 3)", 14)}`;
}

// Unit 8: a level balance holding x + 3 = 7 (x = 4).
function equations() {
  const unit = (x, y) =>
    `<circle cx="${x}" cy="${y}" r="9" fill="${C.amber}" stroke="${C.navy}" stroke-width="2"/>`;
  const left = `<rect x="70" y="72" width="40" height="40" rx="6" fill="${C.tealLight}" stroke="${C.navy}" stroke-width="2"/>${T(90, 99, "x", 18, C.navy)}${unit(124, 103)}${unit(146, 103)}${unit(135, 85)}`;
  let right = "";
  [
    [232, 103],
    [254, 103],
    [276, 103],
    [298, 103],
    [243, 85],
    [265, 85],
    [287, 85],
  ].forEach(([x, y]) => (right += unit(x, y)));
  return `<path d="M190 120 V190 M150 190 H230" stroke="${C.cream}" stroke-width="5" stroke-linecap="round"/><path d="M190 112 l-10 12 h20 z" fill="${C.cream}"/><path d="M60 116 H320" stroke="${C.cream}" stroke-width="5" stroke-linecap="round"/>${left}${right}${T(190, 40, "x + 3 = 7", 22)}`;
}

// Unit 9: the line y = 2x through (1, 2), (2, 4), (3, 6).
function relationships() {
  const o = { x: 90, y: 190 },
    u = 24;
  const p = (x, y) => [o.x + x * u * 1.6, o.y - y * u];
  const pts = [1, 2, 3].map((x) => p(x, 2 * x));
  const [ex, ey] = p(3.4, 6.8);
  return `<path d="M${o.x} 20 V${o.y} H330" stroke="${C.cream}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M${o.x} ${o.y} L${ex} ${ey}" stroke="${C.amber}" stroke-width="4" stroke-linecap="round"/>${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${C.tealLight}" stroke="${C.navy}" stroke-width="2"/>`).join("")}${T(270, 150, "y = 2x", 22)}${T(310, 210, "x", 14)}${T(74, 30, "y", 14)}`;
}

const UNITS = {
  2: data,
  3: ratio,
  4: percent,
  5: geometry,
  6: expressions,
  7: coordinates,
  8: equations,
  9: relationships,
};

/** The hero emblem for a unit (2-9), or "" when there is none. */
export function unitArt(unit) {
  const draw = UNITS[Number(unit)];
  if (!draw) return "";
  return `<svg class="ms-hero__svg" viewBox="0 0 380 220" width="380" height="220" aria-hidden="true" focusable="false"><rect x="4" y="4" width="372" height="212" rx="26" fill="rgb(255 255 255 / 6%)" stroke="rgb(255 255 255 / 14%)"/>${draw()}</svg>`;
}

/** Small stage icons (same pictures as the journey trail stations). */
const ICON = {
  understand: `<circle cx="0" cy="-4" r="9" fill="${C.amber}" stroke="${C.navy}" stroke-width="2.6"/><rect x="-4.5" y="7" width="9" height="5" rx="1.5" fill="${C.navy}"/>`,
  practice: `<circle r="13" fill="none" stroke="${C.navy}" stroke-width="2.6"/><circle r="7" fill="none" stroke="${C.teal}" stroke-width="2.6"/><circle r="2.6" fill="${C.navy}"/>`,
  apply: `<path d="M-4 -12 L11 -7 L-4 -2 Z" fill="#C8673F"/><path d="M-4 -13 V12 M-12 12 H12" fill="none" stroke="${C.navy}" stroke-width="2.6" stroke-linecap="round"/>`,
  reflect: `<path d="M0 -12 L3.9 -4.1 L12.6 -2.8 L6.3 3.3 L7.8 12 L0 7.9 L-7.8 12 L-6.3 3.3 L-12.6 -2.8 L-3.9 -4.1 Z" fill="${C.amber}" stroke="${C.navy}" stroke-width="2.2" stroke-linejoin="round"/>`,
  mstar: `<rect x="-10" y="-13" width="20" height="26" rx="3" fill="#fff" stroke="${C.navy}" stroke-width="2.4"/><path d="M-5.5 -6 l2 2 l3.5 -4 M-5.5 3 l2 2 l3.5 -4" fill="none" stroke="${C.teal}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 -5 H6 M3 4 H6" stroke="${C.navy}" stroke-width="2.2" stroke-linecap="round"/>`,
  games: `<path d="M-9 -7 H9 a6 6 0 0 1 5 8 l-1.5 5 a4 4 0 0 1 -7 1 L3 4 H-3 L-5.5 7 a4 4 0 0 1 -7 -1 L-14 1 a6 6 0 0 1 5 -8 Z" fill="${C.amber}" stroke="${C.navy}" stroke-width="2.4" stroke-linejoin="round"/><path d="M-7 -3.5 V2.5 M-10 -0.5 H-4" stroke="${C.navy}" stroke-width="2.2" stroke-linecap="round"/><circle cx="7" cy="-0.5" r="2" fill="${C.navy}"/>`,
  properties: `<rect x="-11" y="-11" width="9" height="9" rx="2" fill="${C.teal}"/><rect x="2" y="-11" width="9" height="9" rx="2" fill="${C.amber}"/><rect x="-11" y="2" width="9" height="9" rx="2" fill="${C.amber}"/><rect x="2" y="2" width="9" height="9" rx="2" fill="${C.teal}"/>`,
};

export function stageIcon(key) {
  const g = ICON[key];
  return g
    ? `<svg viewBox="-18 -18 36 36" width="36" height="36" aria-hidden="true" focusable="false">${g}</svg>`
    : "";
}
