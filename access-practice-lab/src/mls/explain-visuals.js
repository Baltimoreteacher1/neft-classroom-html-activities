// Math Literacy Studio, Represent & Explain: the drawings. Each one is drawn from model state only (explain-model.js),
// using the studio's own renderer (visuals.js: tape, ratiotable) where it has the right kind, and one double number line
// drawn here for the step-by-step task. Pure functions returning SVG strings; tools/mls-explain.test.mjs renders every state.
import { KINDS, numText } from "./explain-model.js";
import { PALETTE as P, renderVisual } from "./visuals.js";

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const at = (o, L) => o?.[L] || o?.en || "";

function ratioSvg(x, s, L) {
  return renderVisual({
    kind: "tape",
    rows: [
      { label: cap(at(x.a, L)), parts: [{ value: 1, n: s.a }] },
      { label: cap(at(x.b, L)), parts: [{ value: 1, n: s.b }] },
    ],
  }).svg;
}

function compareSvg(x, s, L) {
  const p = x.p.value;
  const q = x.q.value;
  const gapWord = L === "es" ? "diferencia" : "gap";
  return renderVisual({
    kind: "tape",
    rows: [
      { label: at(x.p.name, L), parts: [{ value: p }] },
      { label: `${at(x.q.name, L)} × ${s.copies}`, parts: [{ value: q, n: s.copies }] },
      {
        label: `${at(x.q.name, L)} + ${gapWord}`,
        parts: s.gap > 0 ? [{ value: q }, { value: s.gap, label: gapWord }] : [{ value: q }],
      },
    ],
  }).svg;
}

/** Double number line: items on top, cost below; one tick per point the chosen steps reach. */
export function numberLineGeometry(x, s) {
  const pts = KINDS.process.points(x, s);
  const hi = Math.max(x.m, ...pts.map((p) => p.items), 1);
  const lo = Math.min(0, ...pts.map((p) => p.items));
  const X = (v) => 40 + ((v - lo) / (hi - lo)) * 440;
  return { pts, X };
}
function processSvg(x, s, L) {
  const { pts, X } = numberLineGeometry(x, s);
  const items = at(x.item, L);
  const cost = L === "es" ? "costo" : "cost";
  const t = (xx, y, str, o = "") =>
    `<text x="${xx}" y="${y}" font-size="22" text-anchor="middle" fill="${P.ink}" ${o}>${esc(str)}</text>`;
  let body = `<line x1="30" y1="85" x2="490" y2="85" stroke="${P.navy}" stroke-width="3"/><line x1="30" y1="175" x2="490" y2="175" stroke="${P.navy}" stroke-width="3"/>`;
  body += `<text x="30" y="26" font-size="20" fill="${P.mute}">${esc(items)}</text><text x="30" y="246" font-size="20" fill="${P.mute}">${esc(cost)} ($)</text>`;
  pts.forEach((p, i) => {
    const xx = X(p.items);
    const last = i === pts.length - 1;
    body += `<line x1="${xx}" y1="73" x2="${xx}" y2="97" stroke="${P.ink}" stroke-width="2"/><line x1="${xx}" y1="163" x2="${xx}" y2="187" stroke="${P.ink}" stroke-width="2"/>`;
    body += t(xx, 66, numText(p.items), last ? 'font-weight="700"' : "");
    body += t(xx, 214, `$${numText(p.cost)}`, last ? 'font-weight="700"' : "");
    if (i > 0) {
      const x0 = X(pts[i - 1].items);
      const mid = (x0 + xx) / 2;
      body += `<path d="M${x0} 104 Q ${mid} 128 ${xx} 104" fill="none" stroke="${P.coral}" stroke-width="2" stroke-dasharray="5 4"/>`;
      body += `<text x="${mid}" y="146" font-size="20" font-weight="700" text-anchor="middle" fill="${P.ink}">${esc(KINDS.process.opLabel(x, s.ops[i - 1]))}</text>`;
    }
  });
  const end = X(pts.at(-1).items);
  const from = pts.length > 1 ? X(pts.at(-2).items) : end;
  // The marker is the only moving part: the view slides it from the previous point (no movement under reduced motion).
  body += `<g class="mle-marker" data-from="${from - end}"><circle cx="${end}" cy="85" r="10" fill="${P.teal}" stroke="${P.navy}" stroke-width="2"/><circle cx="${end}" cy="175" r="10" fill="${P.teal}" stroke="${P.navy}" stroke-width="2"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 256" aria-hidden="true" focusable="false" font-family="Atkinson Hyperlegible, Arial, sans-serif"><rect width="520" height="256" fill="#fff"/>${body}</svg>`;
}

function strategiesSvgs(x, s, L) {
  const items = cap(at(x.item, L));
  const left = renderVisual({
    kind: "tape",
    rows: [
      { label: `${x.n} × $${s.unit}`, parts: [{ value: s.unit, n: x.n }] },
      { label: L === "es" ? "Total" : "Total", parts: [{ value: x.cost, label: `$${x.cost}` }] },
    ],
  }).svg;
  const right = renderVisual({
    kind: "ratiotable",
    headers: [items, L === "es" ? "Costo ($)" : "Cost ($)"],
    rows: [
      [x.n, x.cost],
      [x.n * s.k, x.cost * s.k],
    ],
  }).svg;
  return { left, right };
}

/** The drawing(s) for a task state. Misconception tasks have none: the worked steps are the representation. */
export function svgFor(task, x, s, L = "en") {
  if (task.kind === "ratio") return { main: ratioSvg(x, s, L) };
  if (task.kind === "compare") return { main: compareSvg(x, s, L) };
  if (task.kind === "process") return { main: processSvg(x, s, L) };
  if (task.kind === "strategies") return strategiesSvgs(x, s, L);
  return {};
}
