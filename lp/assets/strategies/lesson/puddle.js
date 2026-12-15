// Four drawn moments of one puddle on a sunny day, for the Grades 2–3 observation story. Plain SVG, original.
import { el } from "./dom.js";
export const STATES = 4;
export function puddle(state, alt) {
  const s = Math.max(0, Math.min(3, state));
  const sun = [[58, 74, 0], [100, 52, 1], [142, 40, 1], [176, 46, 1]][s];
  const size = [104, 78, 44, 0][s];
  return el("svg", { viewBox: "0 0 300 190", class: "lx-pic", role: alt ? "img" : null, "aria-label": alt || null, "aria-hidden": alt ? null : "true", focusable: "false" },
    el("rect", { width: 300, height: 190, fill: s ? "#d9eef0" : "#c6d5da" }),
    el("rect", { y: 124, width: 300, height: 66, fill: s === 3 ? "#d8cbb0" : "#c3b596" }),
    el("path", { d: "M212 124v-52h60v52z M206 74l36-24 36 24z", fill: "#17324d" }),
    el("rect", { x: 234, y: 92, width: 16, height: 32, fill: "#f7f4ec" }),
    el("circle", { cx: sun[0], cy: sun[1], r: 19, fill: s ? "#f2c15b" : "#e9ddba" }),
    s ? Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return el("line", { x1: sun[0] + Math.cos(a) * 25, y1: sun[1] + Math.sin(a) * 25, x2: sun[0] + Math.cos(a) * 33, y2: sun[1] + Math.sin(a) * 33, stroke: "#f2c15b", "stroke-width": 4, "stroke-linecap": "round" }); }) : el("path", { d: "M30 66q10-24 34-16 12-18 32-4 24 0 22 20z", fill: "#8fa3ad" }),
    size ? el("ellipse", { cx: 112, cy: 156, rx: size, ry: size / 5.2, fill: "#1fa6a2" }) : el("path", { d: "M60 156q52-20 104 0", stroke: "#a89a78", "stroke-width": 2, fill: "none", "stroke-dasharray": "5 6" }),
    size ? el("ellipse", { cx: 100, cy: 152, rx: size * 0.5, ry: size / 14, fill: "#8fd6d2" }) : null,
    s === 1 || s === 2 ? [80, 112, 146].map((x) => el("path", { d: `M${x} 136q-7-9 0-17t0-17`, stroke: "#5f8f95", "stroke-width": 2.5, fill: "none", "stroke-linecap": "round", opacity: 0.7 })) : null,
    el("path", { d: "M18 178h26M256 170h22", stroke: "#a89a78", "stroke-width": 3, "stroke-linecap": "round" }));
}
