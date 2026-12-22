// The Singing Mural: the picture. Every thing is drawn from simple shapes around (0,0), about 80 units wide, in the
// color the family chose, with a dark outline so it reads on any part of the sky or grass.
import { s } from "./kit.mjs";

const INK = "#14263e";
const o = { stroke: INK, "stroke-width": 2.5, "stroke-linejoin": "round", "stroke-linecap": "round" };
const c = (cx, cy, r, fill) => s("circle", { cx, cy, r, fill, ...o });
const p = (d, fill) => s("path", { d, fill, ...o });
const eye = (x, y) => s("circle", { cx: x, cy: y, r: 2.6, fill: INK });

const DRAW = {
  sun: (k) => [p("M0-44V-33M0 33v11M-44 0h11M33 0h11M-31-31l8 8M23 23l8 8M31-31l-8 8M-23 23l-8 8", "none"), c(0, 0, 25, k), eye(-8, -4), eye(8, -4), p("M-10 7q10 9 20 0", "none")],
  moon: (k) => [p("M12-34A36 36 0 1 0 34 20 28 28 0 0 1 12-34z", k), eye(-10, -2), p("M-14 12q6 5 12 1", "none")],
  tree: (k) => [p("M-7 40V4h14v36z", "#8a5a36"), c(-18, 2, 18, k), c(18, 2, 18, k), c(0, -18, 23, k)],
  dog: (k) => [p("M-26 8h36v18H-26z", k), p("M-22 26v14m12-14v14m14-14v14m8-14v14M-26 10q-14-4-12-20", "none"), c(18, -6, 18, k), p("M5-18q-12 2-7 22 12 0 12-12zM31-18q12 2 7 22-12 0-12-12z", k), eye(12, -9), eye(24, -9), c(18, 0, 3.5, INK)],
  cat: (k) => [p("M-18 38q-6-40 18-40t18 40z", k), p("M18 34q22-2 16-28", "none"), p("M-19-22l1-22 14 12h8l14-12 1 22z", k), c(0, -16, 19, k), eye(-7, -18), eye(7, -18), p("M-3-9l3 3 3-3M-12-8h-16M12-8h16", "none")],
  bird: (k) => [c(-4, 4, 22, k), c(16, -14, 14, k), p("M28-17l16 5-16 6z", "#f4a62a"), p("M-16 2q14-20 24 2-10 14-24-2z", "#ffffff99"), p("M-24 8l-18-8v22zM-8 26v10M4 26v10", k), eye(20, -17)],
  flower: (k) => [p("M0 8v34", "none"), p("M0 30q18-18 24-4-12 12-24 4z", "#2e9457"), ...[0, 60, 120, 180, 240, 300].map((a) => s("ellipse", { cx: 0, cy: -20, rx: 10, ry: 17, fill: k, transform: `rotate(${a} 0 -2)`, ...o })), c(0, -2, 10, "#f4c430")],
  fish: (k) => [p("M20 0L42-18v36z", k), s("ellipse", { cx: -4, cy: 0, rx: 30, ry: 19, fill: k, ...o }), p("M-6-18q14-14 22 0M-12-14q10 14 0 28", "none"), eye(-20, -4)],
  house: (k) => [p("M-28 40V-8h56v48z", k), p("M-36-6L0-40l36 34z", "#8f4338"), p("M-8 40V14H8v26z", "#1b2c40"), p("M-21 2h10v11h-10zM11 2h10v11H11z", "#ffd977")],
  kite: (k) => [p("M0-40l24 28L0 24l-24-36z", k), p("M0-40v64M-24-12h48", "none"), p("M0 24q14 8 0 18t4 20", "none"), p("M-4 38l12 8v-12zM12 34l-8 8z", "#f4c430")],
};

export const drawThing = (id, color) => DRAW[id](color);

/** Sky, hill and a brick walk: a plain stage that leaves room for four things. */
export const SPOTS = Object.freeze([
  { x: 92, y: 96 },
  { x: 268, y: 92 },
  { x: 100, y: 224 },
  { x: 262, y: 222 },
]);
export function backdrop() {
  return [
    s("rect", { width: 360, height: 300, fill: "#cfe8f6" }),
    s("path", { d: "M0 190q90-44 180-12t180-8v130H0z", fill: "#a9d18e" }),
    s("path", { d: "M0 268h360v32H0z", fill: "#c98d6b" }),
    s("path", { d: "M0 284h360M30 268v16M90 284v16M150 268v16M210 284v16M270 268v16M330 284v16", stroke: "#a96f50", "stroke-width": 2, fill: "none" }),
  ];
}
