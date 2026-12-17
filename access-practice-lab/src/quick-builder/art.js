// The four game pictures of a Quick Set. Each one is drawn from the set's own words where letters show, so a set looks
// like itself. Decoration only: the link beside it carries the name.
import { esc, raw } from "../util.js";
import { fold, wordIn } from "./set.js";

const caps = (w) => fold(w).toUpperCase().replace(/[^\p{L}]/gu, "");
const svg = (inner) => raw(`<svg class="qs-art" viewBox="0 0 260 150" aria-hidden="true" focusable="false">${inner}</svg>`);
/** A lit tile: face, darker foot, soft ground shadow. */
const block = (x, y, w, h, face, foot, label = "", ink = "#fff", size = 18, extra = "") =>
  `<g ${extra}><rect x="${x}" y="${y + 4}" width="${w}" height="${h}" rx="6" fill="${foot}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${face}"/><path d="M${x + 5} ${y + 3}h${w - 10}" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>${label ? `<text x="${x + w / 2}" y="${y + h / 2 + size * 0.36}" text-anchor="middle" font-size="${size}" font-weight="800" fill="${ink}">${esc(label)}</text>` : ""}</g>`;

const jeopardy = () => {
  let out = '<path d="M130 6 34 150h192z" fill="#f2b632" opacity=".22"/><rect x="38" y="20" width="184" height="116" rx="10" fill="#0b2339"/><rect x="44" y="26" width="172" height="104" rx="6" fill="#143f6b"/>';
  for (let r = 0; r < 3; r += 1)
    for (let c = 0; c < 4; c += 1) {
      const won = (c === 1 && r === 0) || (c === 2 && r === 1);
      out += won
        ? `<rect x="${50 + c * 41}" y="${33 + r * 32}" width="36" height="26" rx="4" fill="#f2b632"/><path d="m${60 + c * 41} ${46 + r * 32} 5 5 11-11" stroke="#0b2339" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
        : block(50 + c * 41, 33 + r * 32, 36, 26, "#2b6cb0", "#0b2339", `${(r + 1) * 100}`, "#ffe6a3", 13);
    }
  return svg(out);
};
const mystery = (set) => {
  const w = caps([...set.words].sort((a, b) => Math.abs(a.w.length - 5) - Math.abs(b.w.length - 5))[0].w).slice(0, 6);
  const step = 210 / Math.max(5, w.length);
  const tones = [["#14866a", "#0a5442"], ["#e0a01b", "#9c6a08"], ["#5b6b80", "#39465a"]];
  const row = (y, pick) => [...w].map((_, i) => { const [f, d] = tones[pick(i)]; return block(25 + i * step, y, step - 6, 32, f, d, "?", "#fff", 18); }).join("");
  return svg(`${row(26, (i) => (i * 2 + 1) % 3)}${row(70, (i) => (i % 3 === 1 ? 1 : 0))}
    <path d="m196 112 34 30" stroke="#5a2d0c" stroke-width="14" stroke-linecap="round"/><path d="m196 112 32 28" stroke="#b4632a" stroke-width="8" stroke-linecap="round"/>
    <circle cx="170" cy="84" r="36" fill="#cfeaf5" fill-opacity=".55" stroke="#17324d" stroke-width="8"/><path d="M146 72a28 28 0 0 1 20-16" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/><text x="170" y="97" text-anchor="middle" font-size="38" font-weight="800" fill="#0b2339">?</text>`);
};
const search = (set) => {
  const w = caps([...set.words].filter((r) => caps(r.w).length <= 8).sort((a, b) => b.w.length - a.w.length)[0]?.w || "WORD").slice(0, 8);
  const fill = "RTOANIELSMUDCPBHKG";
  let out = '<rect x="22" y="14" width="216" height="126" rx="12" fill="#f6fbff"/><rect x="22" y="14" width="216" height="126" rx="12" fill="none" stroke="#1fa6a2" stroke-width="4"/>';
  const left = Math.floor((8 - w.length) / 2);
  out += `<rect x="${33 + left * 25}" y="67" width="${w.length * 25 - 4}" height="23" rx="11.5" fill="#f2b632"/>`;
  for (let r = 0; r < 5; r += 1)
    for (let c = 0; c < 8; c += 1) {
      const hit = r === 2 && c >= left && c < left + w.length;
      out += `<text x="${43 + c * 25}" y="${36 + r * 24.5}" text-anchor="middle" font-size="17" font-weight="${hit ? 800 : 600}" fill="${hit ? "#0b2339" : "#4a6179"}">${esc(hit ? w[c - left] : fill[(r * 7 + c * 5) % fill.length])}</text>`;
    }
  return svg(out);
};
const tiles = (set) => {
  const r = set.words.find((x) => x.x && wordIn(x.x, x.w));
  const list = (r ? r.x.split(/\s+/) : ["The", "words", "fit"]).filter((t) => t.length < 9).slice(0, 3);
  const widths = list.map((t) => 22 + t.length * 10);
  const total = widths.reduce((a, b) => a + b + 8, -8);
  let x = (260 - total) / 2;
  const turns = [-3, 0, 5];
  const up = [58, 60, 26];
  const face = [["#1fa6a2", "#0a6764"], ["#2b6cb0", "#143f6b"], ["#d9661f", "#8f3d0d"]];
  const out = list.map((t, i) => {
    const at = x;
    x += widths[i] + 8;
    return block(at, up[i], widths[i], 38, face[i][0], face[i][1], t, "#fff", 17, i === 2 ? `transform="rotate(${turns[i]} ${at + widths[i] / 2} 45)"` : "");
  });
  return svg(`<rect x="18" y="100" width="224" height="12" rx="6" fill="#8a5a33"/><rect x="18" y="108" width="224" height="8" rx="4" fill="#5f3a1c"/><path d="M${x - (widths[2] || 60) / 2 - 8} 78v12m-6-6 6 7 6-7" stroke="#f2b632" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${out.join("")}`);
};
export const gameArt = (game, set) => ({ "word-jeopardy": jeopardy, "mystery-word": mystery, "word-search-adventure": search, "word-tiles": tiles })[game](set);
