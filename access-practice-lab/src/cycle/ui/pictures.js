// Original instructional diagrams, drawn as SVG. Every picture has a text equivalent that states the same facts,
// and pattern or label (never colour alone) carries meaning.
import { raw } from "../../util.js";

const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const svg = (w, h, label, body, cls) =>
  raw(
    `<svg class="cy-svg ${cls}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">${body}</svg>`,
  );

/** Area model for a(x + b). view "groups": a rows of one x-bar and b units. view "totals": like parts gathered. */
export function areaModel({ a, b, x, view = "groups", label }) {
  const unit = 34;
  const xw = Math.max(1, x) * unit;
  const rowH = 38;
  const gap = 10;
  let body = "";
  const xBar = (px, py) =>
    `<g><rect x="${px}" y="${py}" width="${xw}" height="${rowH}" rx="4" class="am-x"/><text x="${px + xw / 2}" y="${py + 25}" text-anchor="middle" class="am-t">x</text></g>`;
  const one = (px, py) =>
    `<g><rect x="${px}" y="${py}" width="${unit}" height="${rowH}" rx="4" class="am-1"/><text x="${px + unit / 2}" y="${py + 25}" text-anchor="middle" class="am-t">1</text></g>`;
  let width;
  let height;
  if (view === "groups") {
    for (let r = 0; r < a; r++) {
      const y = 28 + r * (rowH + gap);
      body += xBar(12, y);
      for (let i = 0; i < b; i++) body += one(12 + xw + 4 + i * (unit + 2), y);
      body += `<text x="${12 + xw + 4 + b * (unit + 2) + 10}" y="${y + 25}" class="am-note">x + ${b}</text>`;
    }
    width = 12 + xw + 4 + b * (unit + 2) + 90;
    height = 28 + a * (rowH + gap) + 6;
    body += `<text x="12" y="18" class="am-note">${a} groups of (x + ${b})</text>`;
  } else {
    for (let r = 0; r < a; r++) body += xBar(12, 28 + r * (rowH + 2));
    const ux = 12 + xw + 40;
    for (let r = 0; r < a; r++)
      for (let i = 0; i < b; i++) body += one(ux + i * (unit + 2), 28 + r * (rowH + 2));
    width = ux + Math.max(1, b) * (unit + 2) + 20;
    height = 28 + a * (rowH + 2) + 32;
    body += `<text x="12" y="18" class="am-note">${a}x</text><text x="${ux}" y="18" class="am-note">${a * b} ones</text>`;
    body += `<text x="${12 + xw + 14}" y="${28 + (a * (rowH + 2)) / 2 + 6}" class="am-plus">+</text>`;
  }
  return svg(Math.ceil(width), Math.ceil(height), label, body, "am");
}

/** Seeded positions so the same trial always draws the same picture. */
const scatter = (n, seed) =>
  Array.from({ length: n }, (_, i) => {
    const v = Math.sin((i + 1) * 12.9898 + seed * 4.1414) * 43758.5453;
    const w = Math.sin((i + 1) * 78.233 + seed * 9.731) * 12543.123;
    return [v - Math.floor(v), w - Math.floor(w)];
  });

/** A room with air particles (rings) and smell particles (filled) travelling from the pot to the nose. */
export function particleRoom({ temperature, distance, run = 0, label }) {
  const arrow = { cold: 10, room: 18, warm: 28 }[temperature] || 18;
  const end = distance === "far" ? 560 : 330;
  const pot =
    '<g class="pr-pot"><path d="M26 150h56l-6 38H32z"/><rect x="20" y="142" width="68" height="9" rx="4"/></g>';
  const nose = `<g class="pr-nose" transform="translate(${end} 96)"><circle cx="20" cy="20" r="26"/><path d="M23 5C22 16 12 24 10 29c-1 5 4 7 9 5 3 3 8 3 11-1" fill="none"/><text x="20" y="66" text-anchor="middle">nose</text></g>`;
  const air = scatter(26, run + 3)
    .map(([x, y], i) => {
      const cx = 105 + x * (end - 130);
      const cy = 30 + y * 150;
      const angle = (i * 47) % 360;
      return `<g class="pr-air"><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5"/><line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${(cx + Math.cos((angle * Math.PI) / 180) * arrow).toFixed(1)}" y2="${(cy + Math.sin((angle * Math.PI) / 180) * arrow).toFixed(1)}"/></g>`;
    })
    .join("");
  const smell = scatter(9, run + 17)
    .map(([x, y], i) => {
      const from = 70 + x * 40;
      const cy = 70 + y * 80;
      return `<circle class="pr-smell ${run ? "is-moving" : ""}" style="--dx:${(end - from + 20).toFixed(0)}px;--delay:${(i * 0.12).toFixed(2)}s;--dur:${{ cold: 4.2, room: 2.8, warm: 1.7 }[temperature] * (distance === "far" ? 1.7 : 1)}s" cx="${from.toFixed(1)}" cy="${cy.toFixed(1)}" r="6"/>`;
    })
    .join("");
  const mercury = { cold: 30, room: 62, warm: 96 }[temperature] || 62;
  const therm = `<g class="pr-therm"><rect x="${end + 62}" y="40" width="12" height="120" rx="6"/><rect class="pr-merc" x="${end + 65}" y="${157 - mercury}" width="6" height="${mercury}"/><text x="${end + 68}" y="180" text-anchor="middle">${temperature}</text></g>`;
  return svg(
    end + 100,
    210,
    label,
    `<rect class="pr-wall" x="6" y="12" width="${end + 40}" height="184" rx="10"/>${air}${smell}${pot}${nose}${therm}`,
    "pr",
  );
}

/** A schematic (not to scale) map of the two rivers and Babylon, for the history lesson. */
export function riverMap(label) {
  return svg(
    420,
    250,
    label,
    `<rect class="rm-land" x="4" y="4" width="412" height="242" rx="12"/>
     <path class="rm-farm" d="M92 28C150 70 170 120 232 160S330 216 366 236L318 240C270 214 214 190 170 150S96 70 62 40Z"/>
     <path class="rm-river" d="M62 24C112 62 126 108 174 140S272 188 350 236"/>
     <path class="rm-river" d="M176 18C196 62 212 96 244 132S316 192 362 232"/>
     <text class="rm-name" x="40" y="112" transform="rotate(38 70 110)">Euphrates River</text>
     <text class="rm-name" x="232" y="66" transform="rotate(48 250 76)">Tigris River</text>
     <circle class="rm-city" cx="196" cy="152" r="6"/><text class="rm-label" x="112" y="176">Babylon</text>
     <text class="rm-label" x="318" y="214">to the Gulf</text>
     <text class="rm-note" x="16" y="232">Schematic map, not to scale. Shaded: irrigated farmland.</text>`,
    "rm",
  );
}
