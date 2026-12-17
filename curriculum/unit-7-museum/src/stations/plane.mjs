// The exact coordinate plane. Points land only on grid steps; the drawing mirrors the same exact values the grader reads.
import { announce, h, s } from "../dom.mjs";
import { text } from "../i18n/i18n.mjs";
import { add, cmp, eqPt, formatPt, isInt, neg, q, sign, snap, toNum } from "../math/rational.mjs";
import { nudger } from "./nudger.mjs";

const SIZE = 420;
const PAD = 22;

/** @param opts { editable, value, many, label, onChange, onEnter, quads } */
export function createPlane(spec, { editable = false, value = null, many = 0, label = "plane.label", onChange, onEnter, quads = false } = {}) {
  const M = spec.max;
  const unit = (SIZE - 2 * PAD) / (2 * M);
  const X = (v) => SIZE / 2 + toNum(v) * unit;
  const Y = (v) => SIZE / 2 - toNum(v) * unit;
  let cur = value;
  let placed = [];
  const svg = s("svg", { viewBox: `0 0 ${SIZE} ${SIZE}`, class: "plane-svg" });
  const grid = s("g");
  const fineStep = spec.snap;
  if (!isInt(fineStep)) {
    for (let v = -M; v <= M; v += toNum(fineStep)) {
      if (Number.isInteger(v)) continue;
      const x = SIZE / 2 + v * unit;
      grid.append(s("path", { d: `M${x} ${PAD}V${SIZE - PAD}M${PAD} ${x}H${SIZE - PAD}`, class: "grid fine" }));
    }
  }
  for (let v = -M; v <= M; v++) {
    const x = SIZE / 2 + v * unit;
    grid.append(s("path", { d: `M${x} ${PAD}V${SIZE - PAD}M${PAD} ${x}H${SIZE - PAD}`, class: "grid" }));
  }
  const O = SIZE / 2;
  grid.append(s("path", { d: `M${PAD - 10} ${O}H${SIZE - PAD + 10}`, class: "axis" }), s("path", { d: `M${O} ${PAD - 10}V${SIZE - PAD + 10}`, class: "axis" }));
  grid.append(s("text", { x: SIZE - 8, y: O - 8, class: "axis-name", "text-anchor": "end" }, "x"), s("text", { x: O + 9, y: 14, class: "axis-name" }, "y"));
  for (let v = -M; v <= M; v++) {
    if (!v) continue;
    const name = v < 0 ? `−${-v}` : String(v);
    grid.append(s("text", { x: O + v * unit, y: O + 17, class: "num", "text-anchor": "middle" }, name), s("text", { x: O - 8, y: O - v * unit + 5, class: "num", "text-anchor": "end" }, name));
  }
  grid.append(s("text", { x: O - 8, y: O + 17, class: "num zero", "text-anchor": "end" }, "0"));
  if (quads) for (const [k, dx, dy] of [["I", 1, 1], ["II", -1, 1], ["III", -1, -1], ["IV", 1, -1]]) {
    const [x, y] = [O + dx * (M - 1) * unit, O - dy * (M - 0.8) * unit];
    grid.append(s("text", { x, y: y + 2, class: "quad", "text-anchor": "middle" }, k), s("text", { x, y: y + 20, class: "quad signs", "text-anchor": "middle" }, `(${dx > 0 ? "+" : "−"}, ${dy > 0 ? "+" : "−"})`));
  }
  const layer = s("g");
  const cursor = s("g", { class: "cursor" });
  svg.append(grid, layer, cursor);

  const line = (a, b, cls) => s("line", { x1: X(a[0]), y1: Y(a[1]), x2: X(b[0]), y2: Y(b[1]), class: cls });
  function draw(view) {
    layer.replaceChildren();
    if (view.lit) layer.append(s("rect", { x: view.lit === 1 || view.lit === 4 ? O : PAD, y: view.lit < 3 ? PAD : O, width: O - PAD, height: O - PAD, class: "quad-lit" }));
    if (view.mirror) for (const ax of view.mirror) layer.append(ax === "x" ? s("path", { d: `M${PAD} ${O}H${SIZE - PAD}`, class: "mirror" }) : s("path", { d: `M${O} ${PAD}V${SIZE - PAD}`, class: "mirror" }));
    for (const g of view.polys ?? []) layer.append(s("polygon", { points: g.pts.map((p) => `${X(p[0])},${Y(p[1])}`).join(" "), class: `poly ${g.kind}` }));
    for (const g of view.segs ?? []) layer.append(line(g.a, g.b, `seg ${g.kind}`));
    if (view.path) {
      const corner = [view.path[0], q(0)];
      layer.append(line([q(0), q(0)], corner, "seg walk"), line(corner, view.path, "seg walk"));
    }
    for (const p of view.points ?? []) {
      const tag = p.label ? text(p.label) : "";
      const right = toNum(p.p[0]) < M - 1.4;
      layer.append(s("g", { class: `mark ${p.kind}` }, p.kind === "star" ? s("path", { d: star(X(p.p[0]), Y(p.p[1]), 10) }) : s("circle", { cx: X(p.p[0]), cy: Y(p.p[1]), r: 7 }), tag ? s("text", { x: X(p.p[0]) + (right ? 11 : -11), y: Y(p.p[1]) - 9, "text-anchor": right ? "start" : "end" }, tag) : null));
    }
  }
  const star = (cx, cy, r) => `M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const k = i % 2 ? r * 0.45 : r; return `${(cx + k * Math.cos(a)).toFixed(1)} ${(cy + k * Math.sin(a)).toFixed(1)}`; }).join("L")}Z`;
  function drawCursor() {
    cursor.replaceChildren();
    if (placed.length > 1) cursor.append(s("polygon", { points: ring(placed).map((p) => `${X(p[0])},${Y(p[1])}`).join(" "), class: "poly draft" }));
    for (const p of placed) cursor.append(s("rect", { x: X(p[0]) - 6, y: Y(p[1]) - 6, width: 12, height: 12, class: "post" }));
    if (cur) cursor.append(s("circle", { cx: X(cur[0]), cy: Y(cur[1]), r: 12, class: "ring" }), s("circle", { cx: X(cur[0]), cy: Y(cur[1]), r: 5, class: "core" }));
  }
  draw(spec);
  drawCursor();

  const lim = q(M);
  const clamp = (v) => (cmp(v, neg(lim)) < 0 ? neg(lim) : cmp(v, lim) > 0 ? lim : v);
  function set(p, { quiet = false } = {}) {
    cur = p ? [clamp(p[0]), clamp(p[1])] : null;
    drawCursor();
    if (quiet) return;
    announce(cur ? text({ k: "plane.at", p: { p: { pt: cur } } }) : text("plane.empty"));
    if (!many) onChange?.(cur);
  }
  function drop() {
    if (!cur) return;
    const i = placed.findIndex((p) => eqPt(p, cur));
    if (i >= 0) placed.splice(i, 1);
    else if (placed.length < many) placed.push(cur);
    drawCursor();
    announce(text({ k: i >= 0 ? "plane.lifted" : "plane.dropped", p: { p: { pt: cur }, n: placed.length } }));
    onChange?.([...placed]);
  }
  const host = h("div", { class: "widget plane-widget" }, svg);
  let pad = null;
  if (editable) {
    svg.setAttribute("tabindex", "0");
    svg.setAttribute("role", "application");
    svg.setAttribute("aria-label", `${text(label)} ${describe(spec)} ${text(many ? "plane.keys.many" : "plane.keys")}`);
    const pointTo = (e) => {
      const r = svg.getBoundingClientRect();
      const f = (n, size) => (n / size) * SIZE;
      return [clamp(snap((f(e.clientX - r.left, r.width) - O) / unit, fineStep)), clamp(snap((O - f(e.clientY - r.top, r.height)) / unit, fineStep))];
    };
    svg.addEventListener("pointerdown", (e) => {
      svg.setPointerCapture(e.pointerId);
      set(pointTo(e));
      if (many) drop();
      svg.focus({ preventScroll: true });
      e.preventDefault();
    });
    svg.addEventListener("pointermove", (e) => {
      if (many || !svg.hasPointerCapture(e.pointerId)) return;
      const p = pointTo(e);
      if (!cur || !eqPt(p, cur)) set(p);
    });
    const move = (dx, dy, fine) => {
      const d = fine ? fineStep : q(1);
      const by = (k) => (k > 0 ? d : k < 0 ? neg(d) : q(0));
      set(cur ? [add(cur[0], by(dx)), add(cur[1], by(dy))] : [q(0), q(0)]);
    };
    svg.addEventListener("keydown", (e) => {
      const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (d) move(...d, e.shiftKey);
      else if (many && (e.key === " " || e.key === "Enter")) drop();
      else if (e.key === "Enter") onEnter?.();
      else return;
      e.preventDefault();
    });
    pad = nudger({ plane: true, fine: !isInt(fineStep), onMove: move, onDrop: many ? drop : null });
    host.append(pad.el);
  } else {
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `${text(label)} ${describe(spec)}`);
  }
  return {
    el: host, focus: () => svg.focus(), value: () => (many ? [...placed] : cur), set, draw, drop,
    near(x, y) {
      set([snap(x, fineStep), snap(y, fineStep)]);
      if (many) drop();
    },
    clear() {
      placed = [];
      cur = null;
      drawCursor();
      onChange?.(many ? [] : null);
    },
    setPlaced(list) {
      placed = list;
      cur = null;
      drawCursor();
    },
    lock() {
      pad?.el.remove();
      svg.removeAttribute("tabindex");
      svg.setAttribute("role", "img");
      svg.style.pointerEvents = "none";
    },
  };
}

/** Corners in walking order, so a draft outline never crosses itself. */
function ring(pts) {
  const cx = pts.reduce((t, p) => t + toNum(p[0]), 0) / pts.length;
  const cy = pts.reduce((t, p) => t + toNum(p[1]), 0) / pts.length;
  return [...pts].sort((a, b) => Math.atan2(toNum(a[1]) - cy, toNum(a[0]) - cx) - Math.atan2(toNum(b[1]) - cy, toNum(b[0]) - cx));
}

/** What the plane shows, in words. A target point is told as moves from the origin, so a listener still writes the pair. */
function describe(view) {
  const parts = (view.points ?? []).map((p) => {
    const name = p.label ? text(p.label) : "";
    if (p.kind !== "target") return text({ k: "plane.point", p: { name, p: { pt: p.p } } });
    const [x, y] = p.p;
    return text({ k: "plane.target", p: { name, a: { q: [Math.abs(x[0]), x[1]] }, h: { k: sign(x) < 0 ? "dir.left" : "dir.right" }, b: { q: [Math.abs(y[0]), y[1]] }, v: { k: sign(y) < 0 ? "dir.down" : "dir.up" } } });
  });
  if (view.mirror) parts.push(text(`plane.mirror.${view.mirror}`));
  const shape = (view.polys ?? [])[0];
  if (shape) parts.push(text({ k: "plane.shape", p: { list: shape.pts.map((p) => formatPt(p)).join(", ") } }));
  return parts.join(" ");
}
