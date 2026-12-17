// Classroom scenes. A set is { w, h, base(), spots: { id: { box, at } }, piece(id, spot), live(state) }.
// `box` is the place a learner can press, `at` the point a piece stands on (bottom middle), in the picture's units.
import {
  bookshelf, chair, circle, clock, contact, desk, ellipse, ground, light, line, P, path, poly, rect, rrect, shade, stroke, tr, wallWindow,
} from "../../art/kit.js";

const book = (s = 1) =>
  tr(0, 0, contact(0, 0, 20, 3, 0.18) + rrect(-19, -44, 38, 44, 3, P.red) + rect(-19, -44, 7, 44, shade(P.red, 0.3)) +
    rrect(-7, -36, 20, 12, 2, "#fff3e2") + stroke("M-4 -32h14M-4 -28h9", shade(P.red, 0.3), 1.6) + circle(3, -13, 5, P.goldLight), s);

const classroom35 = {
  w: 640,
  h: 400,
  picture: "pictures/35-listening-classroom.svg",
  spots: {
    shelf: { box: [42, 142, 152, 124], at: [84, 177] },
    desk: { box: [232, 206, 212, 92], at: [326, 236] },
    cubby: { box: [446, 140, 106, 130], at: [499, 230] },
    rug: { box: [30, 300, 240, 90], at: [150, 354] },
    chairs: { box: [376, 318, 222, 76], at: [424, 344] },
  },
  piece: (_id, spot) => book(spot ? (spot === "cubby" ? 0.62 : 0.9) : 1.15),
  live: ({ placed, react }) =>
    react && placed.book === "shelf"
      ? stroke("M58 138l-8 -12M84 128v-15M110 138l8 -12", P.gold, 4, 'stroke-linecap="round" data-react')
      : "",
};

/* ---- an empty classroom to furnish (6-8) ---- */

function whiteboard() {
  return (
    contact(0, 0, 62, 5) +
    stroke("M-48 -2L-40 -40M48 -2L40 -40M-58 0h24M34 0h24", "#5d6873", 5) +
    rrect(-72, -118, 144, 84, 4, "#8a96a3") + rrect(-66, -112, 132, 72, 2, "#fbfdff") +
    stroke("M-52 -94q10 -12 20 0t20 0M-52 -76h56", P.blue, 3.4) + stroke("M-52 -60h38", P.coral, 3.4) +
    circle(36, -78, 15, "none", `stroke="${P.teal}" stroke-width="3.4"`) + rrect(-20, -36, 40, 5, 2, "#5d6873") + rect(-12, -39, 14, 4, P.red)
  );
}
const shelf = () => bookshelf(-46, 0, 92, 142, { seed: 21, color: "#9a6a44" });
const oneDesk = (x, y, c) => tr(x, y, chair(28, 6, { color: c, facing: -1 }) + desk(-40, 0, 76), 0.82);
const desks = () => oneDesk(-38, -14, P.teal) + oneDesk(46, -14, P.coral) + oneDesk(-30, 14, P.gold) + oneDesk(56, 14, P.blue);
const plant = () =>
  contact(0, 0, 24, 4) + path("M-19 -34H19L14 0H-14Z", P.coral) + rect(-21, -40, 42, 9, light(P.coral, 0.2)) +
  [[-24, -66, -28], [24, -68, 28], [-12, -86, -10], [14, -88, 12], [0, -70, 0]]
    .map(([x, y, r], i) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="28" fill="${i % 2 ? P.leaf : P.leafLight}" transform="rotate(${r} ${x} ${y})"/>`).join("");
function rugPiece() {
  return (
    ellipse(0, -12, 78, 22, shade(P.teal, 0.2)) + ellipse(0, -14, 78, 21, P.teal) + ellipse(0, -14, 58, 15, P.goldLight) + ellipse(0, -14, 36, 9, P.coral) +
    tr(-44, -18, rrect(-17, -16, 34, 17, 8, P.blue) + rrect(-17, -16, 34, 6, 3, light(P.blue, 0.25))) +
    tr(46, -16, rrect(-17, -16, 34, 17, 8, P.gold) + rrect(-17, -16, 34, 6, 3, light(P.gold, 0.3)))
  );
}
const FURNITURE = { whiteboard, bookshelf: shelf, desks, plant, rug: rugPiece };

const classroom68 = {
  w: 640,
  h: 400,
  base: () =>
    rect(0, 0, 640, 256, "#e9eef2") + rect(0, 196, 640, 60, "#d5dfe6") + rect(0, 193, 640, 4, "#b9c7d1") +
    ground(640, 256, 144, "floor") + rect(0, 250, 640, 8, "#b48e63") +
    poly([[60, 258], [170, 258], [250, 400], [70, 400]], "#fff6dc", 'opacity=".3"') +
    wallWindow(36, 34, 124, 92, { view: "day", curtain: "#3fa79a" }) +
    clock(410, 44, 18) +
    rrect(566, 74, 66, 182, 3, "#f7f3ea") + rect(573, 82, 52, 174, "#3b7dc4") + rect(573, 82, 12, 174, shade("#3b7dc4", 0.16)) +
    rrect(588, 98, 26, 40, 2, "#cfe7f2") + circle(617, 172, 4, P.gold) +
    rrect(216, 30, 150, 30, 4, "#fff") + [0, 1, 2, 3, 4].map((i) => rrect(224 + i * 28, 36, 22, 18, 2, [P.coral, P.teal, P.gold, P.blue, P.green][i])).join(""),
  spots: {
    middle: { box: [222, 284, 190, 108], at: [317, 376] },
    window: { box: [18, 130, 156, 134], at: [98, 268] },
    left: { box: [14, 284, 190, 108], at: [108, 384] },
    door: { box: [428, 118, 124, 146], at: [490, 266] },
    front: { box: [216, 118, 178, 146], at: [305, 266] },
    right: { box: [436, 284, 190, 108], at: [532, 384] },
  },
  // Things by the far wall are drawn a little smaller than things close to us.
  piece: (id, spot) => tr(0, 0, FURNITURE[id](), !spot ? 0.8 : ["window", "front", "door"].includes(spot) ? 0.86 : 1.02),
  live: () => "",
  depth: (spot) => (["window", "front", "door"].includes(spot) ? 0 : 1),
};

export default { classroom35, classroom68 };
