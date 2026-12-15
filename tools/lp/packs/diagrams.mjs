// The three drawings a pack can ask for, as inline SVG made from the numbers in the pack file: fraction bars, a system
// model (boxes and numbered arrows) and a grid map. Colors come from pack.css classes; every drawing has a text version.
import { esc, html, raw } from "../site/util.mjs";
import { bi } from "./blocks.mjs";

const W = 360;
const COL = (c) => String.fromCharCode(64 + c);
const square = (sq) => [sq.charCodeAt(0) - 65, Number(sq.slice(1)) - 1];
const r1 = (n) => Math.round(n * 10) / 10;

function svg(height, label, body) {
  return raw(
    `<svg class="pk-svg" viewBox="0 0 ${W} ${height}" role="img" aria-label="${esc(label)}">${body}</svg>`,
  );
}

function bars(d) {
  const x0 = 10;
  const len = W - 20;
  const body = d.bars.map((b, i) => {
    const y = i * 78;
    const w = len / b.parts;
    const cells = Array.from({ length: b.parts }, (_, k) => {
      const on = k < b.filled;
      return `<rect class="${on ? "pk-on" : "pk-off"}" x="${r1(x0 + k * w)}" y="${y + 26}" width="${r1(w)}" height="38"/><text class="pk-cell" x="${r1(x0 + (k + 0.5) * w)}" y="${y + 49}" text-anchor="middle">${on ? "✓" : ""}</text>`;
    }).join("");
    return `<text class="pk-name" x="${x0}" y="${y + 18}">${esc(b.label)}</text>${cells}`;
  });
  const list = d.bars.map(
    (b) =>
      `<li>${esc(b.label)}: ${b.parts} equal parts, ${b.filled} ${esc(d.filledWord)}, ${b.parts - b.filled} ${esc(d.emptyWord)}</li>`,
  );
  return {
    height: d.bars.length * 78,
    body: body.join(""),
    text: raw(`<ul lang="en">${list.join("")}</ul>`),
  };
}

const BOX_W = 48;
const BOX_H = 18;
/** Where the line from a box's center toward (tx, ty) leaves the box. */
function edge(n, tx, ty) {
  const dx = tx - n.x;
  const dy = ty - n.y;
  const k = Math.min(
    dx ? (BOX_W + 2) / Math.abs(dx) : Infinity,
    dy ? (BOX_H + 2) / Math.abs(dy) : Infinity,
  );
  return [r1(n.x + dx * k), r1(n.y + dy * k)];
}
function loop(d, uid) {
  const at = new Map(d.nodes.map((n) => [n.id, n]));
  const lines = d.arrows.map((a, i) => {
    const [f, t] = [at.get(a.from), at.get(a.to)];
    const [x1, y1] = edge(f, t.x, t.y);
    const [x2, y2] = edge(t, f.x, f.y);
    const [mx, my] = [r1((x1 + x2) / 2), r1((y1 + y2) / 2)];
    return `<line class="pk-arrow" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#${uid})"/><circle class="pk-num" cx="${mx}" cy="${my}" r="10"/><text class="pk-numt" x="${mx}" y="${r1(my + 4.5)}" text-anchor="middle">${i + 1}</text>`;
  });
  const boxes = d.nodes.map(
    (n) =>
      `<rect class="pk-box" x="${n.x - BOX_W}" y="${n.y - BOX_H}" width="${BOX_W * 2}" height="${BOX_H * 2}" rx="8"/><text class="pk-boxt" x="${n.x}" y="${n.y + 4.5}" text-anchor="middle">${esc(n.label)}</text>`,
  );
  const defs = `<defs><marker id="${uid}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="pk-head" d="M0 0L10 5L0 10z"/></marker></defs>`;
  const name = (id) => at.get(id).label;
  return {
    height: Math.max(...d.nodes.map((n) => n.y)) + 30,
    body: defs + lines.join("") + boxes.join(""),
    // The numbered list is the key to the arrows, so it is always visible, not only a text version.
    key: html`<ol class="pk-key">${d.arrows.map((a) => html`<li><span class="pk-path" lang="en">${name(a.from)} → ${name(a.to)}</span> ${bi(a.label)}</li>`)}</ol>`,
  };
}

function map(d) {
  const S = 52;
  const X = 28;
  const Y = 24;
  const out = [];
  const heads = [
    ...Array.from(
      { length: d.cols },
      (_, c) =>
        `<text class="pk-grid-t" x="${X + (c + 0.5) * S}" y="16" text-anchor="middle">${COL(c + 1)}</text>`,
    ),
    ...Array.from(
      { length: d.rows },
      (_, r) =>
        `<text class="pk-grid-t" x="14" y="${Y + (r + 0.5) * S + 5}" text-anchor="middle">${r + 1}</text>`,
    ),
  ];
  (d.zones || []).forEach((z, i) => {
    const [x1, y1] = square(z.from);
    const [x2, y2] = square(z.to);
    out.push(
      `<rect class="pk-zone pk-zone-${i % 4}" x="${X + x1 * S}" y="${Y + y1 * S}" width="${(x2 - x1 + 1) * S}" height="${(y2 - y1 + 1) * S}"/>`,
    );
  });
  for (let c = 0; c < d.cols; c++)
    for (let r = 0; r < d.rows; r++)
      out.push(
        `<rect class="pk-sq" x="${X + c * S}" y="${Y + r * S}" width="${S}" height="${S}"/>`,
      );
  if (d.stream)
    out.push(
      `<polyline class="pk-stream" points="${d.stream.map(([x, y]) => `${r1(X + x * S)},${r1(Y + y * S)}`).join(" ")}"/>`,
    );
  for (const z of d.zones || []) {
    const [x, y] = square(z.from);
    out.push(
      `<text class="pk-zone-t" x="${X + x * S + 5}" y="${Y + y * S + 15}">${esc(z.label)}</text>`,
    );
  }
  for (const p of d.places || []) {
    const [c, r] = square(p.at);
    const [cx, cy] = [X + (c + 0.5) * S, Y + (r + 0.5) * S + 4];
    out.push(
      `<circle class="pk-place" cx="${cx}" cy="${cy}" r="14"/><text class="pk-place-t" x="${cx}" y="${cy + 5}" text-anchor="middle">${esc(p.mark)}</text>`,
    );
  }
  const base = Y + d.rows * S;
  // North arrow and a scale bar exactly one square long.
  out.push(
    `<path class="pk-north" d="M14 ${base + 34}V${base + 14}M9 ${base + 20}L14 ${base + 13}L19 ${base + 20}"/><text class="pk-grid-t" x="26" y="${base + 30}">N</text>`,
    `<path class="pk-north" d="M60 ${base + 24}H${60 + S}M60 ${base + 18}v12M${60 + S} ${base + 18}v12"/>`,
  );
  const sq = (p) => html` <span class="muted">(${p})</span>`;
  return {
    height: base + 40,
    body: heads.join("") + out.join(""),
    key: html`<div class="pk-mapkey"><ul class="pk-key-list">${(d.places || []).map((p) => html`<li><span class="pk-mark" aria-hidden="true">${p.mark}</span> ${bi(p.name)}</li>`)}</ul><p>${bi(d.scale)}</p>${
      d.notes
        ? html`<ul>${d.notes.en.map((en, i) => html`<li>${bi({ en, es: d.notes.es[i] })}</li>`)}</ul>`
        : ""
    }</div>`,
    text: html`<ul>${(d.zones || []).map((z) => html`<li>${z.label}${sq(`${z.from} to ${z.to}`)}</li>`)}${(d.places || []).map((p) => html`<li>${bi(p.name)}${sq(p.at)}</li>`)}</ul>`,
  };
}

const DRAW = { bars, loop, map };

/** A diagram block: the drawing, its key, and a text version that carries the same facts. `uid` is unique on the page. */
export function diagramBlock(b, T, uid) {
  const d = DRAW[b.type](b.data, uid);
  return html`<figure class="pk-fig">
<figcaption>${bi(b.title)}</figcaption>
${svg(d.height, b.alt.en, d.body)}
${d.key || ""}
<details class="pk-text"><summary>${T("ss.pack.st.textVersion")}</summary><div>${bi(b.alt)}${d.text || ""}</div></details>
</figure>`;
}
