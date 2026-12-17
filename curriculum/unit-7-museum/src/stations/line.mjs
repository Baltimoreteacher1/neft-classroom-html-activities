// The exact number line. Students tap, drag or use arrow keys; the value is always a whole number of snap steps.
import { announce, h, isCalm, s } from "../dom.mjs";
import { text } from "../i18n/i18n.mjs";
import { cmp, formatQ, isInt, mul, neg, q, snap, toNum, add } from "../math/rational.mjs";
import { nudger } from "./nudger.mjs";

const narrow = () => globalThis.matchMedia?.("(max-width: 560px)").matches;

/**
 * @param spec   line spec from the problem item
 * @param opts   { vertical, editable, value, label, onChange, onEnter, as }
 */
export function createLine(spec, { vertical = false, editable = false, value = null, label = "line.label", onChange, onEnter, as } = {}) {
  const long = vertical ? 400 : narrow() ? 360 : 560;
  const cross = vertical ? 210 : 118;
  const pad = vertical ? 18 : 24;
  const axis = vertical ? 92 : 62;
  const span = spec.max - spec.min;
  const at = (v) => {
    const f = (toNum(v) - spec.min) / span;
    return vertical ? long - pad - f * (long - 2 * pad) : pad + f * (long - 2 * pad);
  };
  const xy = (v, off = 0) => (vertical ? [axis + off, at(v)] : [at(v), axis + off]);
  let cur = value;
  const svg = s("svg", { viewBox: vertical ? `0 0 ${cross} ${long}` : `0 0 ${long} ${cross}`, class: `line-svg ${vertical ? "is-vertical" : ""}` });
  const layer = s("g");
  const cursor = s("g", { class: "cursor" });

  const ticks = s("g");
  const step = spec.tick;
  const count = Math.round(span / toNum(step));
  for (let i = 0; i <= count; i++) {
    const v = add(q(spec.min), mul(q(i), step));
    const whole = isInt(v);
    const len = whole ? 12 : 6;
    const [x1, y1] = xy(v, -len);
    const [x2, y2] = xy(v, len);
    ticks.append(s("line", { x1, y1, x2, y2, class: whole ? (v[0] === 0 ? "tick zero" : "tick") : "tick minor" }));
    if (whole && v[0] % spec.label === 0) {
      const [tx, ty] = vertical ? [axis - 20, at(v) + 5] : [at(v), axis + 32];
      ticks.append(s("text", { x: tx, y: ty, class: `num ${v[0] === 0 ? "zero" : ""}`, "text-anchor": vertical ? "end" : "middle" }, formatQ(v)));
    }
  }
  const [ax, ay] = xy(q(spec.min));
  const [bx, by] = xy(q(spec.max));
  svg.append(s("line", { x1: ax, y1: ay, x2: bx, y2: by, class: "axis" }), ticks, layer, cursor);

  function drawMarks(marks, beams = []) {
    layer.replaceChildren();
    for (const b of beams) {
      const [x1, y1] = xy(q(0), vertical ? 8 : -8);
      const [x2, y2] = xy(b, vertical ? 8 : -8);
      layer.append(s("line", { x1, y1, x2, y2, class: "beam" }));
    }
    for (const m of marks) {
      const [x, y] = xy(m.v);
      const tag = m.label ? text(m.label) : m.kind === "target" ? "?" : formatQ(m.v, as);
      const [tx, ty] = vertical ? [axis + 22, y + 5] : [x, axis - 24];
      layer.append(s("g", { class: `mark ${m.kind}` }, s("circle", { cx: x, cy: y, r: 9 }), s("text", { x: tx, y: ty, "text-anchor": vertical ? "start" : "middle" }, tag)));
    }
  }
  function drawCursor() {
    cursor.replaceChildren();
    if (!cur) return;
    const [x, y] = xy(cur);
    cursor.append(s("circle", { cx: x, cy: y, r: 13, class: "ring" }), s("circle", { cx: x, cy: y, r: 6, class: "core" }));
  }
  drawMarks(spec.marks ?? [], spec.beams ?? []);
  drawCursor();

  const host = h("div", { class: `widget line-widget ${vertical ? "vertical" : ""}` }, svg);
  const describe = () => (cur ? text({ k: "line.at", p: { a: { q: cur, as } } }) : text("line.empty"));
  const clamp = (v) => (cmp(v, q(spec.min)) < 0 ? q(spec.min) : cmp(v, q(spec.max)) > 0 ? q(spec.max) : v);
  function set(v, { quiet = false } = {}) {
    cur = v ? clamp(v) : null;
    drawCursor();
    if (!quiet) {
      announce(describe());
      onChange?.(cur);
    }
  }
  const snapTo = spec.snap ?? spec.tick;
  let nudge = null;
  function move(dir, fine) {
    const by1 = fine ? snapTo : q(1);
    const from = cur ?? q(Math.max(spec.min, Math.min(spec.max, 0)));
    set(cur ? add(from, dir < 0 ? neg(by1) : by1) : from);
  }
  if (editable) {
    svg.setAttribute("tabindex", "0");
    svg.setAttribute("role", "application");
    svg.setAttribute("aria-label", `${text(label)} ${text(vertical ? "line.keys.v" : "line.keys.h")}`);
    const pointTo = (e) => {
      const r = svg.getBoundingClientRect();
      const f = vertical ? ((r.bottom - e.clientY) / r.height) * long : ((e.clientX - r.left) / r.width) * long;
      return clamp(snap(spec.min + ((f - pad) / (long - 2 * pad)) * span, snapTo));
    };
    svg.addEventListener("pointerdown", (e) => {
      svg.setPointerCapture(e.pointerId);
      set(pointTo(e));
      svg.focus({ preventScroll: true });
      e.preventDefault();
    });
    svg.addEventListener("pointermove", (e) => {
      if (!svg.hasPointerCapture(e.pointerId)) return;
      const v = pointTo(e);
      if (!cur || cmp(v, cur)) set(v);
    });
    svg.addEventListener("keydown", (e) => {
      const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (dir) move(dir, e.shiftKey);
      else if (e.key === "Home") set(q(spec.min));
      else if (e.key === "End") set(q(spec.max));
      else if (e.key === "Enter") onEnter?.();
      else return;
      e.preventDefault();
    });
    nudge = nudger({ plane: false, vertical, fine: !isInt(snapTo), onMove: (dx, dy, fine) => move(vertical ? dy : dx, fine) });
    host.append(nudge.el);
  } else {
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", describeMarks(spec, label));
  }
  return {
    el: host, focus: () => svg.focus(), value: () => cur, set, marks: drawMarks,
    near: (x) => set(snap(x, snapTo)),
    /** Glide from another stretch of the same line into this one, so zooming reads as one continuous move. */
    zoomFrom(was) {
      const k = span / (was.max - was.min);
      if (isCalm() || k === 1 || vertical || !svg.animate) return;
      const shift = ((spec.min - was.min) / (was.max - was.min)) * (long - 2 * pad) + pad - pad * k;
      svg.animate([{ transform: `translateX(${(shift / long) * 100}%) scaleX(${k})` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.3,0,.2,1)" });
    },
    lock() {
      nudge?.el.remove();
      svg.removeAttribute("tabindex");
      svg.setAttribute("role", "img");
      svg.style.pointerEvents = "none";
    },
  };
}

function describeMarks(spec, label) {
  const list = (spec.marks ?? []).map((m) => (m.kind === "target" ? describeTarget(spec, m.v) : text({ k: "line.mark", p: { a: { q: m.v } } })));
  return [text(label), ...list].join(" ");
}
/** A question mark's spot, told in ticks, so a listener must still work out the number. */
function describeTarget(spec, v) {
  const n = Math.abs(v[0] * (spec.tick[1] / v[1]));
  return text({ k: v[0] < 0 ? "line.target.neg" : "line.target.pos", p: { n, d: spec.tick[1] } });
}
