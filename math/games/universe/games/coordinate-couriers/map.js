// Coordinate Couriers — the city map in the directions console (DOM, not canvas).
// It shows what the streets show: numbered axes, water, stations, pads, walls,
// deliveries made and the scooter. The next address is never marked on it.

import { el } from "../../runtime/chrome.js";
import { N } from "./levels.js";

const U = 24;
const S = (2 * N + 1) * U;
const X = (x) => (x + N + 0.5) * U;
const Y = (y) => (N + 0.5 - y) * U;

/** @param {any} w world  @param {{x: number, y: number}} at the scooter  @param {number|null} step first-step support: x to walk to */
export function cityMap(w, at, label, step) {
  const s = [`<rect width="${S}" height="${S}" fill="#1c2a40"/>`];
  const line = (x1, y1, x2, y2, stroke, width) =>
    s.push(`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${stroke}" stroke-width="${width}"/>`);
  for (let k = -N; k <= N; k++) {
    line(X(k), 0, X(k), S, "#3d4f6c", 3);
    line(0, Y(k), S, Y(k), "#3d4f6c", 3);
  }
  for (const r of w.water)
    s.push(
      `<rect x="${X(r.x0)}" y="${Y(r.y1)}" width="${(r.x1 - r.x0) * U}" height="${(r.y1 - r.y0) * U}" fill="#14506e"/>`,
    );
  line(X(0), 0, X(0), S, "#6fe3d8", 2.5);
  line(0, Y(0), S, Y(0), "#6fe3d8", 2.5);
  if (step !== null) line(X(0), Y(0), X(step), Y(0), "#f2b84b", 5);
  const text = (t, x, y) =>
    s.push(
      `<text x="${x}" y="${y}" font-size="11" font-weight="700" fill="#f4ecd8" text-anchor="middle">${t}</text>`,
    );
  for (let k = -N; k <= N; k++) {
    if (!k) continue;
    const n = k < 0 ? `−${-k}` : String(k);
    text(n, X(k), Y(0) + 13);
    text(n, X(0) - 9, Y(k) + 4);
  }
  for (const c of w.cables) {
    line(X(c.a.x), Y(c.a.y), X(c.b.x), Y(c.b.y), "#f4ecd8", 1.5);
    for (const p of [c.a, c.b])
      s.push(
        `<rect x="${X(p.x) - 6}" y="${Y(p.y) - 6}" width="12" height="12" rx="2" fill="#24406b" stroke="#f2b84b" stroke-width="2"/>`,
      );
  }
  for (const p of w.pads)
    s.push(`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="6" fill="none" stroke="#6fe3d8" stroke-width="2.5"/>`);
  for (const f of w.fences)
    s.push(
      `<rect x="${X(f.x) - 10}" y="${Y(f.y) - 10}" width="20" height="20" fill="none" stroke="#f2b84b" stroke-width="2" stroke-dasharray="4 3"/>`,
    );
  for (const d of w.deliveries)
    if (d.done) s.push(`<circle cx="${X(d.x)}" cy="${Y(d.y)}" r="4" fill="#7fc98f"/>`);
  s.push(
    `<circle cx="${X(at.x)}" cy="${Y(at.y)}" r="6" fill="#f2b84b" stroke="#0b1626" stroke-width="2"/>`,
  );
  const box = el("div", { role: "img", "aria-label": label, style: "max-width:360px;width:100%;margin:0 auto" });
  box.innerHTML = `<svg viewBox="0 0 ${S} ${S}" width="100%" aria-hidden="true" focusable="false">${s.join("")}</svg>`;
  return box;
}
