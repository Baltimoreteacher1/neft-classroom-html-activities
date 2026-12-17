// Maps to walk on. The walker moves along `road` points between spots, so a direction looks like a direction.
import { building, circle, contact, g, HAIR, light, line, P, path, person, poly, rect, rrect, SKIN, stroke, tag, text, tr, tree } from "../../art/kit.js";
import { trailMarks } from "./outside.js";

const ROAD = "#7d8794";
const walker = (opts = {}) => person(0, 0, 58, { pose: "walk", skin: SKIN[2], hair: HAIR[0], hairStyle: "curly", top: P.gold, bottom: P.navy, backpack: P.coral, ...opts });
/** The path so far: a dashed line the eye can follow, drawn under the walker. */
const footpath = (points, color = P.teal) =>
  points.length < 2 ? "" : stroke(`M${points.map((p) => p.join(" ")).join("L")}`, "#ffffff", 11, 'stroke-linecap="round" stroke-linejoin="round" opacity=".85"') + stroke(`M${points.map((p) => p.join(" ")).join("L")}`, color, 6, 'stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 12"');
const pathOf = (set, trail) => {
  let from = set.start;
  const all = [set.spots[from].at];
  for (const to of trail) {
    all.push(...(set.road?.(from, to) || []), set.spots[to].at);
    from = to;
  }
  return all;
};

/* ---- Oak Street (3-5 Listening) ---- */
const town = {
  w: 640,
  h: 400,
  picture: "pictures/35-listening-town-map.svg",
  start: "school",
  spots: {
    heart: { box: [446, 246, 120, 128], at: [506, 244] },
    sun: { box: [446, 36, 120, 128], at: [506, 182] },
    park: { box: [152, 246, 148, 128], at: [226, 244] },
    moon: { box: [150, 36, 118, 128], at: [208, 182] },
    star: { box: [314, 246, 120, 128], at: [374, 244] },
    school: { box: [14, 246, 128, 128], at: [78, 244] },
    fire: { box: [312, 36, 122, 128], at: [374, 182] },
  },
  road: (a, b) => {
    const [ax, ay] = town.spots[a].at;
    const [bx, by] = town.spots[b].at;
    return ay === by ? [] : [[ax, 212], [bx, 212]];
  },
  walker: () => walker(),
  piece: () => "",
  under: ({ trail }) => footpath(pathOf(town, trail)),
  live: ({ trail, react }) => (react && trail.at(-1) === "star" ? g(rrect(322, 252, 104, 26, 5, P.navy) + text(374, 271, "Library", { size: 17, fill: "#fff" }), 'data-react') : ""),
};

/* ---- Maple Street (3-5 Listening) ---- */
const shop = (x, y, w, h, color, awning, name) => building(x, y, w, h, { color, roof: "flat", windows: [0, 0], door: P.navy }) + rect(x - 4, y - h * 0.56, w + 8, 13, awning) + [0, 1, 2, 3, 4].map((i) => (i % 2 ? rect(x - 4 + (i * (w + 8)) / 5, y - h * 0.56, (w + 8) / 5, 13, "#fff") : "")).join("") + tag(x + w / 2, y - h + 20, name, { size: 15 });
const signArrow = (x, y, rot, label) =>
  tr(x, y, `<g transform="rotate(${rot})">${path("M-26 -9H6V-20L30 0L6 20V9H-26Z", "#ffffff", 'opacity=".95"')}</g>` + (label || ""));
const maple = {
  w: 640,
  h: 420,
  start: "school",
  base: () =>
    rect(0, 0, 640, 420, "#dfeccf") + [[40, 30], [250, 24], [610, 60], [360, 60], [30, 400], [600, 150]].map(([x, y]) => stroke(`M${x} ${y}l-3 -7M${x} ${y}l3 -8`, "#9bb07a", 2)).join("") +
    rect(0, 226, 640, 64, "#d8d2c4") + rect(122, 0, 72, 420, "#d8d2c4") + rect(0, 234, 640, 48, ROAD) + rect(130, 0, 56, 420, ROAD) +
    stroke("M0 258H118M200 258H640M158 0V222M158 296V420", "#f3dd8a", 3, 'stroke-dasharray="14 12"') +
    // park
    rrect(8, 92, 106, 126, 12, "#8cc275") + path("M20 214q10 -60 84 -70", "none", 'stroke="#efe2c2" stroke-width="12"') + tree(36, 168, 0.4, { seed: 2 }) + tree(84, 138, 0.36, { seed: 6 }) + tree(82, 206, 0.32, { kind: "blossom", seed: 3 }) + tag(52, 198, "Park", { size: 16 }) +
    // corner building (the library wears its sign only when the walker gets there), bank, bakery, school
    building(212, 218, 106, 178, { color: P.brick, roof: "flat", windows: [3, 3], door: P.navy }) +
    shop(410, 218, 118, 104, "#e6ecef", P.blue, "Bank") + tree(350, 218, 0.5, { seed: 8 }) + tree(586, 218, 0.56, { seed: 4 }) +
    shop(232, 406, 118, 104, "#f6dfb4", P.coral, "Bakery") + tree(388, 404, 0.46, { seed: 9 }) +
    building(428, 406, 156, 100, { color: "#d9765a", roof: "flat", windows: [0, 0], door: "#7a4a2a" }) + tag(506, 338, "School", { size: 16 }) +
    tr(332, 258, rrect(-52, -12, 104, 24, 12, P.navy) + text(0, 6, "Maple Street", { size: 15, fill: "#fff" })) +
    signArrow(428, 258, 180) + signArrow(586, 258, 0) + signArrow(158, 190, -90) + signArrow(158, 350, 90),
  spots: {
    bank: { box: [404, 108, 130, 112], at: [468, 242] },
    east: { box: [540, 222, 92, 72], at: [592, 272] },
    north: { box: [118, 128, 86, 92], at: [158, 178], pin: [158, 176] },
    bakery: { box: [224, 300, 134, 110], at: [290, 280] },
    west: { box: [384, 222, 92, 72], at: [428, 272] },
    corner: { box: [208, 34, 116, 184], at: [204, 206], pin: [266, 130] },
    south: { box: [118, 304, 86, 92], at: [158, 370] },
    school: { box: [424, 300, 166, 110], at: [506, 296] },
  },
  fixed: ["school"],
  road: (a, b) => {
    const y = 272;
    if (b === "corner") return [[180, 178]];
    if (b === "north" || b === "south") return [[158, y]];
    if (a === "school" || a === "north" || a === "south") return [[maple.spots[a].at[0], y]];
    return [];
  },
  walker: (dir) => walker({ facing: dir }),
  piece: () => "",
  under: ({ trail }) => footpath(pathOf(maple, trail)),
  live: ({ trail, react }) => (react && trail.at(-1) === "corner" ? g(rrect(216, 92, 98, 28, 5, P.navy) + text(265, 112, "Library", { size: 18, fill: "#fff" }), 'data-react') : ""),
};

/* ---- Main Street, Oak Street, Pine Avenue (3-5 Speaking) ---- */
const town2 = {
  w: 640,
  h: 400,
  picture: "pictures/35-speaking-neighborhood-map.svg",
  start: "library",
  spots: {
    park: { box: [10, 234, 132, 154], at: [76, 222] },
    pineN: { box: [438, 14, 72, 84], at: [480, 70], pin: [480, 56] },
    oak: { box: [238, 158, 84, 84], at: [280, 214], pin: [280, 200] },
    fire: { box: [528, 234, 106, 94], at: [546, 222], pin: [573, 300] },
    houses: { box: [338, 158, 84, 84], at: [380, 214], pin: [380, 200] },
    school: { box: [128, 58, 106, 98], at: [190, 190], pin: [190, 100] },
    pineS: { box: [436, 308, 84, 84], at: [480, 366], pin: [480, 346] },
    store: { box: [514, 94, 118, 78], at: [560, 190], pin: [573, 130] },
    oakN: { box: [238, 14, 84, 84], at: [280, 70], pin: [280, 56] },
    library: { box: [148, 234, 88, 94], at: [196, 226], pin: [200, 310] },
    oakS: { box: [238, 304, 84, 84], at: [280, 366], pin: [280, 346] },
    pine: { box: [438, 158, 76, 84], at: [480, 214], pin: [480, 200] },
  },
  road: () => [],
  walker: (dir) => walker({ facing: dir, hairStyle: "braid", top: P.coral, backpack: P.gold }),
  piece: () => "",
  under: ({ trail }) => footpath(pathOf(town2, trail), P.navy),
  live: ({ trail }) => (trail.at(-1) === "fire" ? rrect(512, 232, 122, 98, 8, "none", `stroke="${P.gold}" stroke-width="7" data-react`) : ""),
};

const playset = () =>
  contact(0, 0, 40, 5) + rect(-30, -44, 5, 44, P.woodDark) + rect(2, -44, 5, 44, P.woodDark) + poly([[-36, -44], [-12, -66], [12, -44]], P.coral) + rect(-32, -28, 40, 5, P.wood) + stroke("M6 -26Q26 -20 38 0", P.gold, 8, 'stroke-linecap="round"') + stroke("M-36 0L-30 -28", P.blue, 4) + tr(-12, -28, circle(0, -12, 6, SKIN[3]) + path("M-6 0v-6h12v6Z", P.teal));
const lots = {
  w: 640,
  h: 400,
  picture: "pictures/35-speaking-neighborhood-map.svg",
  spots: {
    lot2: { box: [512, 12, 122, 80], at: [573, 84] },
    lot1: { box: [16, 84, 104, 92], at: [68, 166] },
    park: { box: [10, 234, 132, 154], at: [76, 360] },
  },
  piece: (_id, spot) => tr(0, 0, playset(), spot === "lot2" ? 0.8 : spot ? 0.96 : 0.9),
  // The picture prints "Lot 1" where the playground goes: the name moves up and stays readable.
  under: ({ placed }) => (placed.playground === "lot1" ? rrect(30, 112, 78, 42, 4, "#e3d9b8") : placed.playground === "lot2" ? rrect(530, 34, 84, 36, 4, "#e3d9b8") : ""),
  live: ({ placed }) => {
    const s = placed.playground;
    // Neighbours light up, so the reasons are on the map and not in a sentence.
    const near = { lot1: [[130, 60, 120, 110]], lot2: [[516, 96, 114, 76], [460, 0, 40, 400]] }[s] || [];
    const name = s === "lot1" ? tag(68, 100, "Lot 1", { size: 14 }) : s === "lot2" ? tag(573, 30, "Lot 2", { size: 13 }) : "";
    return name + near.map(([x, y, w, h]) => rrect(x - 4, y - 4, w + 8, h + 8, 8, "none", `stroke="${P.gold}" stroke-width="6" data-react`)).join("");
  },
};

/* ---- a map with a grid, an index and a key (6-8 Listening) ---- */
const CX = (i) => 228 + i * 100;
const CY = (i) => 66 + i * 84;
const grid = {
  w: 640,
  h: 420,
  base: () =>
    rect(0, 0, 640, 420, "#dbe6ea") +
    // index and key cards
    rrect(10, 14, 170, 196, 10, "#fff") + rrect(10, 14, 170, 34, 10, P.navy) + rect(10, 36, 170, 12, P.navy) + text(95, 39, "Index", { size: 18, fill: "#fff" }) +
    [["Alder", "A2"], ["Brook", "D1"], ["Carver", "C4"], ["Dover", "B3"]].map(([n, c], i) => text(26, 80 + i * 34, n, { size: 18, anchor: "start" }) + text(164, 80 + i * 34, c, { size: 18, anchor: "end" }) + line(26, 90 + i * 34, 164, 90 + i * 34, "#d3dde2", 1.6)).join("") +
    rrect(10, 226, 170, 180, 10, "#fff") + rrect(10, 226, 170, 34, 10, P.teal) + rect(10, 248, 170, 12, P.teal) + text(95, 251, "Map key", { size: 18, fill: "#fff" }) +
    star(40, 290, 13) + text(62, 296, "capital city", { size: 16, anchor: "start" }) + circle(40, 330, 8, P.coral) + text(62, 336, "city", { size: 16, anchor: "start" }) + stroke("M26 372q7 -9 14 0t14 0", P.water, 6) + text(62, 377, "river", { size: 16, anchor: "start" }) +
    // map
    rect(228, 66, 400, 336, "#bfe0ee") + path("M252 96 Q300 70 372 92 Q430 66 520 84 Q604 92 612 160 Q600 214 618 270 Q610 350 548 384 Q470 402 420 378 Q350 396 284 372 Q236 340 252 280 Q236 220 258 180 Q236 130 252 96Z", "#cfe3b0") + path("M380 100l26 -40l24 34l18 -22l26 36Z", "#9db38a", 'transform="translate(0 46)"') +
    stroke("M428 140q-30 50 10 90t-20 120q-8 20 6 34", P.water, 8, 'stroke-linecap="round"') +
    [[284, 190], [566, 112], [366, 270]].map(([x, y]) => circle(x, y, 8, P.coral) + circle(x, y, 8, "none", 'stroke="#fff" stroke-width="2.5"')).join("") + star(494, 356, 14) +
    stroke([0, 1, 2, 3, 4].map((i) => `M${CX(i)} 66V402`).join("") + [0, 1, 2, 3, 4].map((i) => `M228 ${CY(i)}H628`).join(""), P.navy, 2, 'opacity=".75"') +
    ["A", "B", "C", "D"].map((c, i) => rrect(CX(i) + 4, 18, 92, 44, 8, "#fff") + text(CX(i) + 50, 50, c, { size: 28, fill: P.navy })).join("") +
    [1, 2, 3, 4].map((n, i) => rrect(194, CY(i) + 18, 30, 48, 8, "#fff") + text(209, CY(i) + 50, String(n), { size: 24, fill: P.navy })).join(""),
  spots: {
    colB: { box: [330, 4, 96, 72], at: [378, 60], pin: [412, 24] },
    key: { box: [8, 222, 176, 188], at: [95, 320], pin: [166, 242] },
    c1: { box: [430, 90, 96, 60], at: [478, 130] },
    c4: { box: [430, 320, 96, 80], at: [478, 384], pin: [448, 338] },
    colC: { box: [430, 4, 96, 72], at: [478, 60], pin: [512, 24] },
    index: { box: [8, 10, 176, 204], at: [95, 130], pin: [166, 30] },
    b4: { box: [330, 320, 96, 80], at: [378, 384] },
    colD: { box: [530, 4, 96, 72], at: [578, 60], pin: [612, 24] },
  },
  piece: () => "",
  under: ({ trail, react }) =>
    (trail.includes("colC") ? rect(428, 66, 100, 336, P.gold, 'opacity=".34"') : "") + (react && trail.includes("c4") ? rect(228, 318, 400, 84, P.gold, 'opacity=".34"') : "") + (trail.includes("colB") ? rect(328, 66, 100, 336, P.gold, 'opacity=".34"') : "") + (trail.includes("colD") ? rect(528, 66, 100, 336, P.gold, 'opacity=".34"') : ""),
  live: ({ trail, react }) =>
    (react && trail.includes("index") ? rrect(18, 124, 154, 34, 6, "none", `stroke="${P.coral}" stroke-width="4" data-react="index"`) : "") +
    (react && trail.includes("c4") ? rrect(431, 321, 94, 78, 6, "none", `stroke="${P.coral}" stroke-width="5" data-react="c4"`) + tag(500, 390, "Carver", { size: 15 }) : "") +
    (react && trail.includes("key") ? rrect(18, 270, 154, 40, 6, "none", `stroke="${P.coral}" stroke-width="4" data-react="key"`) : "") +
    trailMarks(trail, grid.spots),
};
function star(x, y, r) {
  const pts = Array.from({ length: 10 }, (_, i) => { const a = (Math.PI / 5) * i - Math.PI / 2; const q = i % 2 ? r * 0.45 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
  return poly(pts, P.coral, 'stroke="#fff" stroke-width="2"');
}

/* ---- the journey of paper (6-8 Reading): coastlines simplified by hand from longitude and latitude ---- */
const GEO = (lon, lat) => [(lon + 12.5) * 4.64, (60 - lat) * 6.1 + 6];
const shape = (pts, fill, extra = "") => path(`M${pts.map((p) => GEO(...p).map((v) => v.toFixed(1)).join(" ")).join("L")}Z`, fill, `stroke="${fill}" stroke-width="3" stroke-linejoin="round" ${extra}`);
const MAIN = [[-9, 43], [-9, 38.5], [-6, 36.4], [-2, 36.9], [0, 39], [3, 42], [4, 43.4], [8.5, 44.3], [10.5, 43], [12.3, 41.7], [15.6, 40], [16, 38], [17, 39], [18.3, 40.2], [16, 41.8], [13.5, 43.8], [12.4, 45.4], [14, 45], [17, 43], [19.5, 41.5], [21, 38.8], [22, 36.6], [23.5, 37.8], [23, 39.5], [24, 40.7], [26.5, 40.5], [27, 39], [27.5, 37], [30.5, 36.4], [33, 36.2], [36, 36.6], [35.8, 34], [34.8, 32], [34, 31.3], [32, 31.4], [29, 31], [25, 31.7], [22, 32.8], [20, 31], [19, 30.3], [15.5, 32.2], [11, 33.5], [11, 37], [6, 36.9], [0, 35.9], [-5.5, 35.6], [-7, 33.5], [-10, 31], [-13, 27], [-13, -2], [42, -2], [46, 2.5], [51, 11.5], [44, 11], [43.3, 12.6], [45, 13], [52, 16], [55, 17.5], [59.5, 22.5], [56.5, 26], [54, 24.2], [51.5, 25], [50, 27], [48, 30], [50, 30], [51.5, 27.8], [56.5, 27], [61.5, 25.2], [66.5, 25], [70, 22.5], [72.8, 20], [74, 15], [77, 8.2], [80, 13], [80.2, 15.5], [85, 19.5], [88.5, 21.7], [91.8, 22.5], [94.3, 17], [97.5, 16.5], [98.5, 10], [100.5, 5], [103.8, 1.5], [103, 5], [100.2, 8.5], [100, 13.3], [102.5, 12], [105, 8.7], [109, 11.5], [108, 16], [106, 20], [110, 21.3], [114, 22.3], [118, 24.5], [121.5, 28.5], [121.5, 31.5], [119.5, 35], [122, 37], [118.5, 38.5], [121.5, 40.5], [125, 39.5], [128, 37], [128, 62], [30, 62], [23, 59], [21, 57], [21, 55], [18, 54.5], [14, 54], [11, 54], [10.5, 57.5], [8.3, 57], [8.5, 54], [5, 53], [2, 51], [-1.5, 49.5], [-4.7, 48.4], [-1.2, 46], [-1.6, 43.4]];
const WATERS = [[[32.6, 29.8], [34.5, 27], [37.5, 21], [41, 15.5], [43.3, 12.4], [42.5, 16.5], [39, 21.5], [36, 26], [34.6, 28.4]], [[28.5, 41.5], [31.5, 41.3], [36, 41.5], [41.5, 41.7], [38, 44.5], [36.5, 45.2], [33, 44.5], [33, 46], [30.5, 46], [28.5, 44]], [[50, 37], [54, 37], [53, 41], [54.5, 45], [51, 47], [47.5, 45], [49.5, 41], [49, 38.5]]];
const ISLANDS = [[[-5.5, 50], [1.3, 51], [0.3, 53], [-2, 56], [-3, 58.5], [-5.8, 57], [-3, 54.5], [-5, 51.8]], [[-10, 52], [-6.3, 52.3], [-6, 54.5], [-8, 55.2]], [[5, 58.5], [11, 59], [13, 56], [16, 56.5], [18.5, 60], [19, 62], [5, 62]], [[80, 9.5], [81.7, 7], [80.2, 6]], [[12.5, 38], [15.4, 38.1], [15, 36.8]]];
const LAND = "#d9dfb9";
/** Where each picture sits beside its dot, clear of the name. */
const BESIDE = { china: [-42, -6], samarkand: [2, 42], baghdad: [38, -22], spain: [42, 2], germany: [58, 4], india: [40, 0] };
const town3 = (id, name, dx = 0, dy = -28, w) => {
  const [x, y] = paper.spots[id].at;
  return circle(x, y, 8, P.navy) + circle(x, y, 8, "none", 'stroke="#fff" stroke-width="3"') + tag(x + dx, y + dy, name, { size: 15, ...w });
};
const ICON = {
  china: () => [0, 1, 2].map((i) => rrect(-15 + i * 3, -14 + i * 4, 30, 20, 2, i === 2 ? "#fff" : "#e8edf0", 'stroke="#8794a1" stroke-width="1.5"')).join(""),
  samarkand: () => rrect(-16, -10, 32, 20, 2, "#fff", 'stroke="#8794a1" stroke-width="1.5"') + stroke("M-8 -10V10M8 -10V10", P.coral, 3),
  baghdad: () => path("M0 8 Q-10 -2 -20 4 V-12 Q-10 -18 0 -8 Q10 -18 20 -12 V4 Q10 -2 0 8Z", "#fff", `stroke="${P.navy}" stroke-width="2"`) + stroke("M0 -8V8M-15 -7q6 -3 11 2M15 -7q-6 -3 -11 2", P.navy, 1.8),
  spain: () => circle(0, 0, 14, "none", `stroke="${P.woodDark}" stroke-width="4"`) + stroke("M0 -14V14M-14 0H14M-10 -10L10 10M-10 10L10 -10", P.woodDark, 3),
  germany: () => rect(-16, 4, 32, 7, P.woodDark) + rect(-14, -16, 5, 22, P.wood) + rect(9, -16, 5, 22, P.wood) + rect(-16, -18, 32, 5, P.wood) + stroke("M0 -14V-4", P.ink, 4) + rect(-9, -4, 18, 6, "#fff"),
};
const paper = {
  w: 640,
  h: 330,
  start: null,
  base: () =>
    rect(0, 0, 640, 330, "#b9dcea") + stroke("M300 300q10 -8 20 0t20 0M360 282q10 -8 20 0t20 0M596 236q10 -8 20 0t20 0M480 300q10 -8 20 0t20 0", "#8fc3d8", 3) +
    shape(MAIN, LAND) + ISLANDS.map((s) => shape(s, LAND)).join("") + WATERS.map((s) => shape(s, "#b9dcea")).join("") +
    // mountains of Central Asia
    [[72, 37], [77, 35], [82, 31], [88, 29], [94, 30], [78, 41]].map((p) => { const [x, y] = GEO(...p); return poly([[x - 13, y + 8], [x, y - 12], [x + 13, y + 8]], "#b3ba91") + poly([[x - 4, y - 5], [x, y - 12], [x + 4, y - 5]], "#fff"); }).join("") +
    town3("spain", "Spain", 6, 26) + town3("germany", "Germany", 0, -28) + town3("baghdad", "Baghdad", 0, 26) + town3("samarkand", "Samarkand") + town3("china", "China", 0, 26) + town3("india", "India", 0, 26),
  spots: {
    samarkand: { box: [322, 76, 100, 88], at: GEO(67, 39.7) },
    spain: { box: [2, 100, 88, 84], at: GEO(-3, 39.8) },
    india: { box: [374, 188, 92, 88], at: GEO(78, 24) },
    china: { box: [520, 108, 108, 92], at: GEO(112.5, 34.6) },
    germany: { box: [58, 14, 92, 84], at: GEO(9.5, 49.6) },
    baghdad: { box: [214, 124, 100, 92], at: GEO(44.4, 33.3) },
  },
  piece: () => "",
  under: ({ trail }) =>
    trail.slice(1).map((id, i) => {
      const [x1, y1] = paper.spots[trail[i]].at;
      const [x2, y2] = paper.spots[id].at;
      const d = `M${x1.toFixed(0)} ${y1.toFixed(0)}Q${((x1 + x2) / 2).toFixed(0)} ${(Math.min(y1, y2) - 44).toFixed(0)} ${x2.toFixed(0)} ${y2.toFixed(0)}`;
      return stroke(d, "#fff", 9, 'stroke-linecap="round" opacity=".9"') + stroke(d, P.coral, 4.5, 'stroke-linecap="round" stroke-dasharray="11 8"');
    }).join(""),
  live: ({ trail, react }) =>
    trail.map((id, i) => {
      const [x, y] = paper.spots[id].at;
      const face = react ? ICON[id]?.() : "";
      const [dx, dy] = BESIDE[id];
      return tr(x + dx, y + dy, face ? circle(1, 3, 27, "#1c2f4a", 'opacity=".2"') + circle(0, 0, 26, light(P.gold, 0.55)) + circle(0, 0, 26, "none", `stroke="${P.navy}" stroke-width="2.5"`) + face : "") + tr(x, y, circle(0, 0, 14, P.navy) + circle(0, 0, 14, "none", 'stroke="#fff" stroke-width="3"') + text(0, 6, String(i + 1), { size: 16, fill: "#fff" }));
    }).join(""),
};

export default { town, maple, town2, lots, grid, paper };
