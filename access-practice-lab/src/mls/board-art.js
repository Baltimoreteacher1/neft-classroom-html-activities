// Math Literacy Studio: the Thinking Board's pictures. Pure drawing helpers for the stage, the pieces, the strokes, the
// 3D cube stack and the saved PNG. Everything uses SVG attributes (no CSS classes the picture depends on), so a
// saved picture matches the screen. The behaviour lives in board-ui.js; the state in board-model.js.
import * as M from "./board-model.js";
import { h } from "./ui-kit.js";

export const NS = "http://www.w3.org/2000/svg";
export const { w: SW, h: SH, unit: U } = M.STAGE;
const INK = "#1f2937";
const GUIDE = "#77716a";
const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
export const svgEl = (tag, attrs = {}) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
};

const PATHS = {
  pen: '<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M14 6l4 4"/>',
  hl: '<path d="M9 14l5-9 6 3-5 9z"/><path d="M9 14l-3 5 6-1"/><path d="M4 21h16"/>',
  eraser: '<path d="M7 19L3 15l9-10 8 8-6 6z"/><path d="M9 19h11"/>',
  undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a6 6 0 010 12" transform="translate(0 -4)"/>',
  redo: '<path d="M15 7l5 5-5 5"/><path d="M20 12H10a6 6 0 000 12" transform="translate(0 -4)"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  turnL: '<path d="M4 12a8 8 0 108-8"/><path d="M4 4v5h5"/>',
  turnR: '<path d="M20 12a8 8 0 11-8-8"/><path d="M20 4v5h-5"/>',
  save: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
};
export function icon(k) {
  const s = h("span", { class: "mlb-ico", "aria-hidden": "true" });
  s.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PATHS[k]}</svg>`;
  return s;
}

/* ---------------------------------------------------------------- what the stage looks like (attributes only, so a saved picture matches) */
export function bgMarkup(bg) {
  const ln = (x1, y1, x2, y2, sw = 1) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${GUIDE}" stroke-width="${sw}"/>`;
  let g = "";
  if (bg === "grid") {
    for (let x = U; x < SW; x += U) g += ln(x, 0, x, SH, 0.6);
    for (let y = U; y < SH; y += U) g += ln(0, y, SW, y, 0.6);
  }
  const line = (y) => {
    let s = ln(30, y, 570, y, 2);
    for (let i = 0; i <= 10; i++) s += ln(50 + i * 50, y - 10, 50 + i * 50, y + 10, 2);
    return s;
  };
  if (bg === "line") g += line(SH / 2);
  if (bg === "dline") g += line(120) + line(260);
  if (bg === "table") {
    for (let i = 0; i <= 6; i++) g += ln(30 + i * 90, 110, 30 + i * 90, 250, 2);
    for (let j = 0; j <= 2; j++) g += ln(30, 110 + j * 70, 570, 110 + j * 70, 2);
  }
  return `<rect width="${SW}" height="${SH}" fill="#fff"/>${g}`;
}

export function pieceMarkup(p, sel) {
  const { w, h: ph } = M.pieceBox(p);
  const counter = p.t === "counterA" || p.t === "counterB";
  const [x0, y0] = counter ? [-w / 2, -ph / 2] : [0, 0];
  let body = "";
  if (p.t === "counterA")
    body = `<circle r="14" fill="#f59e0b" stroke="#7c2d12" stroke-width="2"/>`;
  else if (p.t === "counterB")
    body = `<circle r="14" fill="#3b82f6" stroke="#1e3a8a" stroke-width="2"/><circle r="6" fill="none" stroke="#fff" stroke-width="2.5"/>`;
  else if (p.t === "bar") {
    body = `<rect width="${w}" height="${ph}" rx="3" fill="#bfdbfe" stroke="#1e3a8a" stroke-width="2"/>`;
    for (let i = 1; i < p.n; i++)
      body += `<line x1="${i * U}" y1="0" x2="${i * U}" y2="${ph}" stroke="#1e3a8a" stroke-width="1.5"/>`;
  } else if (p.t === "tenframe") {
    body = `<rect width="${w}" height="${ph}" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
    for (let i = 1; i < 5; i++)
      body += `<line x1="${i * U}" y1="0" x2="${i * U}" y2="${ph}" stroke="${INK}" stroke-width="1.5"/>`;
    body += `<line x1="0" y1="${U}" x2="${w}" y2="${U}" stroke="${INK}" stroke-width="1.5"/>`;
  } else
    body = `<rect width="${w}" height="${ph}" rx="6" fill="#fef3c7" stroke="#92400e" stroke-width="2"/><text x="9" y="19" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="${INK}">${esc(p.s)}</text>`;
  const ring = sel
    ? `<rect x="${x0 - 4}" y="${y0 - 4}" width="${w + 8}" height="${ph + 8}" rx="6" fill="none" stroke="#0b6e6a" stroke-width="2.5" stroke-dasharray="6 4" pointer-events="none"/>`
    : "";
  return `${body}${ring}<rect x="${x0}" y="${y0}" width="${w}" height="${ph}" fill="transparent"/>`;
}

function strokePath(ctx, s) {
  const p = s.p;
  ctx.beginPath();
  ctx.moveTo(p[0], p[1]);
  if (p.length <= 4) ctx.lineTo(p[2], p[3]);
  for (let i = 2; i + 3 < p.length; i += 2)
    ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
  if (p.length > 4) ctx.lineTo(p[p.length - 2], p[p.length - 1]);
}
export function paintStroke(ctx, s) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = s.w;
  ctx.strokeStyle = M.COLORS.find((c) => c.id === s.c)?.hex || INK;
  ctx.globalAlpha = s.k === "hl" ? 0.35 : 1;
  strokePath(ctx, s);
  ctx.stroke();
  ctx.restore();
}

const poly = (pts, fill, stroke = "#7c2d12") =>
  `<polygon points="${pts.map((p) => p.join(",")).join(" ")}" fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/>`;

/** One column of the 3D stack, drawn at screen cell (rr, cc) with n cubes: floor tile, then faces bottom to top. */
export function columnMarkup(rr, cc, n) {
  const P = (a, z, k) => M.isoPoint(rr + a, cc + z, k);
  let m = poly([P(0, 0, 0), P(0, 1, 0), P(1, 1, 0), P(1, 0, 0)], "#eef3f2", "#94a3a0");
  for (let k = 0; k < n; k++) {
    m += poly([P(1, 0, k), P(1, 1, k), P(1, 1, k + 1), P(1, 0, k + 1)], "#f59e0b"); // front-left face
    m += poly([P(0, 1, k), P(1, 1, k), P(1, 1, k + 1), P(0, 1, k + 1)], "#d97706"); // front-right face
    m += poly([P(0, 0, k + 1), P(0, 1, k + 1), P(1, 1, k + 1), P(1, 0, k + 1)], "#fde68a"); // top
  }
  const ring = [P(0, 0, n), P(0, 1, n), P(1, 1, n), P(1, 0, n)].map((p) => p.join(",")).join(" ");
  return `${m}<polygon class="mlb-cf" points="${ring}" fill="none" stroke="#0b6e6a" stroke-width="4"/>`;
}

/** A 2x PNG data URL of the picture the learner sees: the stage (background, pieces, drawing) or the cube stack. */
export async function renderPng({ b, tab, cubeSvg, cache }) {
  const out = document.createElement("canvas");
  out.width = SW * 2;
  out.height = SH * 2;
  const o = out.getContext("2d");
  const flat = (inner) =>
    new Blob([`<svg xmlns="${NS}" viewBox="0 0 ${SW} ${SH}" width="${SW * 2}" height="${SH * 2}">${inner}</svg>`], { type: "image/svg+xml" });
  const draw = (blob) =>
    new Promise((ok, no) => {
      const url = URL.createObjectURL(blob);
      const im = new Image();
      im.onload = () => (o.drawImage(im, 0, 0, out.width, out.height), URL.revokeObjectURL(url), ok());
      im.onerror = () => (URL.revokeObjectURL(url), no(new Error("image")));
      im.src = url;
    });
  if (tab === "build") await draw(flat(new XMLSerializer().serializeToString(cubeSvg).replace(/^<svg[^>]*>|<\/svg>$/g, "")));
  else {
    await draw(flat(bgMarkup(b.bg) + b.pieces.map((p) => `<g transform="translate(${p.x} ${p.y})">${pieceMarkup(p, false)}</g>`).join("")));
    if (cache.width) o.drawImage(cache, 0, 0, out.width, out.height);
  }
  return out.toDataURL("image/png");
}
