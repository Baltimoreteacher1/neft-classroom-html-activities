// Original illustrations and at-a-glance graphics for lesson packs: one cover scene per pack, the four-day timeline,
// miniature previews of the printable student pages, and the week track of a series. Presentation only: no pack text
// is changed here, colors come from pack-premium.css classes, and every graphic is decorative (aria-hidden) or has
// a text equivalent next to it.
import { html, raw } from "../site/util.mjs";

const r1 = (n) => Math.round(n * 10) / 10;
const svg = (cls, w, h, body) =>
  raw(
    `<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">${body}</svg>`,
  );

const sprout = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path class="a-stem" d="M0 0V-26"/><path class="a-leaf" d="M0-18C-16-20-20-34-18-40 -6-40 0-30 0-18Z"/><path class="a-leaf2" d="M0-24C14-24 20-36 18-44 6-44 0-34 0-24Z"/></g>`;
const drop = (x, y, s = 1) =>
  `<path class="a-water" transform="translate(${x} ${y}) scale(${s})" d="M0-12C6-4 9 0 9 5A9 9 0 0 1-9 5C-9 0-6-4 0-12Z"/>`;
const cloud = (x, y, s = 1) =>
  `<g class="a-cloud" transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="0" r="16"/><circle cx="20" cy="-8" r="20"/><circle cx="44" cy="2" r="15"/><rect x="-16" y="0" width="76" height="16" rx="8"/></g>`;
const ground = `<rect class="a-soil" x="0" y="140" width="320" height="40"/><path class="a-grass" d="M0 140H320V148H0Z"/>`;
const sky = `<rect class="a-sky" width="320" height="180"/><circle class="a-sun" cx="272" cy="38" r="20"/>`;

const SCENES = {
  "garden-plant-pick": () =>
    sky +
    ground +
    [60, 130, 200]
      .map(
        (x, i) =>
          `<path class="a-pot" d="M${x - 22} 118H${x + 22}L${x + 16} 148H${x - 16}Z"/>${sprout(x, 118, 1 + i * 0.25)}`,
      )
      .join("") +
    `<rect class="a-card" x="214" y="66" width="70" height="44" rx="6"/><path class="a-line" d="M224 80H274M224 92H262"/>`,
  "garden-beds-fractions": () =>
    sky +
    ground +
    `<g>${[0, 1, 2, 3, 4, 5].map((i) => `<rect class="${i < 4 ? "a-bed-on" : "a-bed"}" x="${40 + (i % 3) * 78}" y="${64 + Math.floor(i / 3) * 40}" width="72" height="34" rx="4"/>`).join("")}</g>` +
    `${sprout(76, 96, 0.7)}${sprout(154, 96, 0.7)}${sprout(232, 96, 0.7)}${sprout(76, 136, 0.7)}`,
  "compost-system": () =>
    sky +
    ground +
    `<path class="a-bin" d="M110 60H210L202 140H118Z"/><path class="a-line" d="M126 80H194M128 100H192M130 120H190"/>` +
    `<path class="a-arrow" d="M60 110C40 70 70 40 104 50M260 50C292 70 280 110 246 126"/>` +
    sprout(60, 140, 1) +
    `<circle class="a-worm" cx="150" cy="132" r="5"/><circle class="a-worm" cx="162" cy="134" r="5"/>`,
  "neighborhood-garden-map": () =>
    `<rect class="a-paper" width="320" height="180"/>` +
    [0, 1, 2, 3, 4, 5].map((i) => `<path class="a-grid" d="M${i * 64} 0V180"/>`).join("") +
    [0, 1, 2, 3].map((i) => `<path class="a-grid" d="M0 ${i * 60}H320"/>`).join("") +
    `<rect class="a-zone1" x="64" y="60" width="128" height="60"/><rect class="a-zone2" x="192" y="0" width="64" height="60"/>` +
    `<path class="a-stream" d="M0 150C60 120 110 170 180 140S280 130 320 150"/>` +
    `<path class="a-pin" d="M236 118C214 92 222 70 236 70S258 92 236 118Z"/><circle class="a-pinhole" cx="236" cy="86" r="6"/>`,
  "empty-lot-proposal": () =>
    sky +
    ground +
    `<path class="a-fence" d="M30 140V92M54 140V92M78 140V92M102 140V92M126 140V92M150 140V92M174 140V92M198 140V92M222 140V92M246 140V92M270 140V92M30 104H270M30 124H270"/>` +
    sprout(150, 140, 1.3) +
    `<rect class="a-sign" x="196" y="40" width="62" height="38" rx="4"/><path class="a-stem" d="M227 78V112"/><path class="a-line" d="M206 54H248M206 64H238"/>`,
  "rain-barrel-rates": () =>
    sky +
    ground +
    `<rect class="a-barrel" x="118" y="60" width="84" height="84" rx="10"/><rect class="a-fill" x="124" y="96" width="72" height="42" rx="6"/>` +
    `<path class="a-line" d="M118 84H202M118 118H202"/><path class="a-pipe" d="M72 30H118V56"/>` +
    drop(112, 66) +
    drop(100, 94, 0.8) +
    drop(240, 60) +
    drop(262, 90, 0.8) +
    `<path class="a-tick" d="M224 70H244M224 90H244M224 110H244M224 130H244"/>`,
  "where-rain-goes": () =>
    sky +
    cloud(40, 36, 1.2) +
    [60, 84, 108, 132].map((x, i) => drop(x, 84 + (i % 2) * 14, 0.8)).join("") +
    `<path class="a-street" d="M0 140H320V180H0Z"/><path class="a-drain" d="M180 140h40v10h-40z"/>` +
    `<path class="a-stream" d="M220 150C250 150 270 160 320 168"/>` +
    sprout(272, 140, 0.9) +
    drop(196, 120, 0.7),
  "flood-map-decision": () =>
    `<rect class="a-paper" width="320" height="180"/>` +
    [0, 1, 2, 3, 4, 5].map((i) => `<path class="a-grid" d="M${i * 64} 0V180"/>`).join("") +
    [0, 1, 2, 3].map((i) => `<path class="a-grid" d="M0 ${i * 60}H320"/>`).join("") +
    `<path class="a-flood" d="M0 110C50 90 90 130 150 110S250 90 320 120V180H0Z"/>` +
    `<rect class="a-zone1" x="150" y="30" width="80" height="50" rx="4"/>` +
    `<circle class="a-place" cx="60" cy="150" r="12"/><circle class="a-place" cx="190" cy="56" r="12"/><circle class="a-place" cx="270" cy="70" r="12"/>` +
    sprout(190, 76, 0.8),
};
export const hasCover = (id) => id in SCENES;

/** The cover scene for a pack, 320 x 180. */
export const coverArt = (id, cls = "pk-art") =>
  svg(cls, 320, 180, SCENES[id]?.() ?? sky + ground + sprout(160, 140, 1.4));

const KIND_CLASS = {
  start: "k-start",
  talk: "k-talk",
  write: "k-write",
  transfer: "k-write",
  check: "k-check",
};

/** Four days as a proportional bar (decorative) over a list of links that carries the same facts. */
export function timeline(p, T) {
  const total = p.sessions.reduce((a, s) => a + s.minutes, 0);
  const gap = 4;
  const W = 600;
  const usable = W - gap * (p.sessions.length - 1);
  let x = 0;
  const segs = p.sessions.map((s) => {
    const w = r1((s.minutes / total) * usable);
    const g = `<rect class="${KIND_CLASS[s.kind] || ""}" x="${r1(x)}" y="0" width="${w}" height="14" rx="7"/>`;
    x += w + gap;
    return g;
  });
  return html`<div class="pk-tl">
${svg("pk-tl-bar", W, 14, segs.join(""))}
<ol class="pk-tl-list">${p.sessions.map((s) => html`<li class="${KIND_CLASS[s.kind] || ""}"><a href="#${s.id}"><span class="pk-tl-day">${T("ss.pack.day")} ${s.day}</span><span class="pk-tl-min">${s.minutes} min</span><span class="pk-tl-kind">${T(`ss.pack.kind.${s.kind}`)}</span></a></li>`)}</ol>
</div>`;
}

/** A miniature of one student page: heading bar, then a small picture for each kind of block it holds. */
export function pageThumb(s) {
  const W = 120;
  const H = 156;
  let y = 34;
  const parts = [
    `<rect class="th-page" x="1" y="1" width="${W - 2}" height="${H - 2}" rx="5"/><rect class="th-head" x="10" y="10" width="68" height="8" rx="3"/><rect class="th-sub" x="10" y="22" width="40" height="4" rx="2"/>`,
  ];
  const lines = (n, w = 100) => {
    let o = "";
    for (let i = 0; i < n; i++)
      o += `<rect class="th-line" x="10" y="${y + i * 7}" width="${i === n - 1 ? w * 0.6 : w}" height="3.5" rx="1.7"/>`;
    y += n * 7 + 5;
    return o;
  };
  for (const b of s.student.blocks) {
    if (y > H - 24) break;
    if (b.kind === "table" || b.kind === "organizer")
      parts.push(
        `<g class="th-tbl">${[0, 1, 2].map((r) => [0, 1, 2].map((c) => `<rect x="${10 + c * 34}" y="${y + r * 11}" width="32" height="9.5" rx="1.5"/>`).join("")).join("")}</g>`,
      ),
        (y += 40);
    else if (b.kind === "diagram")
      parts.push(
        `<rect class="th-fig" x="10" y="${y}" width="100" height="34" rx="4"/><circle class="th-dot" cx="32" cy="${y + 17}" r="7"/><circle class="th-dot" cx="60" cy="${y + 10}" r="7"/><circle class="th-dot" cx="88" cy="${y + 22}" r="7"/>`,
      ),
        (y += 40);
    else if (b.kind === "lines")
      parts.push(
        `<g class="th-write">${[0, 1, 2].map((i) => `<path d="M10 ${y + 8 + i * 9}H110"/>`).join("")}</g>`,
      ),
        (y += 32);
    else if (b.kind === "frames")
      parts.push(
        `<rect class="th-frame" x="10" y="${y}" width="100" height="10" rx="3"/><rect class="th-frame" x="10" y="${y + 14}" width="76" height="10" rx="3"/>`,
      ),
        (y += 30);
    else if (b.kind === "checklist")
      parts.push(
        [0, 1, 2]
          .map(
            (i) =>
              `<rect class="th-box" x="10" y="${y + i * 9}" width="5" height="5" rx="1"/><rect class="th-line" x="20" y="${y + i * 9 + 0.5}" width="${70 - i * 12}" height="3.5" rx="1.7"/>`,
          )
          .join(""),
      ),
        (y += 30);
    else parts.push(lines(b.kind === "passage" ? 4 : 2));
  }
  return svg("pk-thumb", W, H, parts.join(""));
}

/** Four small dots for the weeks of a series; `at` is the week to mark. */
export function weekTrack(total, at) {
  const dots =
    Array.from(
      { length: total },
      (_, i) =>
        `<circle class="${i + 1 === at ? "wk-on" : "wk-off"}" cx="${12 + i * 26}" cy="10" r="8"/>`,
    ).join("") + `<path class="wk-link" d="M20 10H${12 + (total - 1) * 26 - 8}"/>`;
  return svg("pk-track", 12 + (total - 1) * 26 + 12, 20, dots);
}

const GLYPHS = {
  pictures: `<rect class="g-a" x="4" y="6" width="32" height="26" rx="4"/><circle class="g-b" cx="14" cy="16" r="4"/><path class="g-b" d="M6 30L18 20L26 27L31 22L34 30Z"/>`,
  frames: `<path class="g-s" d="M14 6H8V34H14M26 6H32V34H26"/><path class="g-s" d="M15 15H25M15 21H25M15 27H21"/>`,
  independent: `<path class="g-a" d="M8 32L10 24L28 6L34 12L16 30Z"/><path class="g-s" d="M24 10L30 16M8 32L16 30"/>`,
};
/** A 40px glyph for one of the three kinds of help. */
export const supportGlyph = (k) => svg("pk-glyph", 40, 40, GLYPHS[k] || "");
