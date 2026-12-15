// Drawn things for the grammar scenes. Each entry returns { w, h, s }: a drawing that stands on y = 0, centered on x = 0.
// `top` is the height another thing rests at, when that is lower than the full height. People and animals are in art.js.
import * as K from "../art/kit.js";

const { P, circle, ellipse, light, line, path, poly, rect, rrect, shade, stroke, tr } = K;
const it = (w, h, s, more = {}) => ({ w, h, s, ...more });
const word = (x, y, t, size = 12, fill = P.ink) => K.text(x, y, t, { size, fill });
const wheel = (x, r = 9) => circle(x, -r, r, P.ink) + circle(x, -r, r * 0.45, P.stone);
const steam = (y) => stroke(`M-8 ${y} q-5 -7 0 -13 t0 -13M8 ${y} q-5 -7 0 -13 t0 -13`, "#9fb3c0", 3);
const bowl = (c, fill) => it(58, 34, ellipse(0, -26, 28, 8, fill) + path("M-29 -27 Q-25 0 0 0 Q25 0 29 -27 Q0 -16 -29 -27Z", c));
const apple = (c) =>
  it(34, 38, circle(-6, -15, 13, c) + circle(6, -15, 13, shade(c, 0.1)) + stroke("M0 -26 q1 -7 4 -10", P.bark, 3) + ellipse(9, -33, 7, 3.4, P.leaf) + ellipse(-10, -20, 3, 5, "#ffffff", 'opacity=".35"'));
const ballOf = (c) => it(40, 38, K.ball(0, -18, 18, c));
const bed = (c = P.teal) =>
  it(130, 62, rrect(-65, -62, 8, 62, 3, P.woodDark) + rrect(57, -44, 8, 44, 3, P.woodDark) + rect(-60, -30, 120, 18, P.wood) + rrect(-58, -40, 116, 14, 6, P.white) + rrect(-54, -50, 32, 13, 6, "#eef3f5") + rrect(-18, -42, 76, 20, 6, c), { top: 41 });
const cushion = (c) => it(104, 24, ellipse(0, -10, 52, 12, shade(c, 0.2)) + ellipse(0, -14, 44, 8, light(c, 0.25)), { top: 13 });
const carBody = (c, snow) =>
  it(112, 56, path("M-34 -34 L-22 -54 H18 L34 -34Z", shade(c, 0.1)) + path("M-27 -35 L-18 -49 H-3 V-35Z M2 -35 V-49 H15 L26 -35Z", "#d7ecf4") + rrect(-55, -36, 110, 24, 9, c) + circle(50, -27, 4, P.goldLight) + wheel(-30, 11) + wheel(30, 11) + (snow ? path("M-26 -54 Q-4 -68 22 -54 L20 -49 H-22Z M-55 -36 Q-46 -46 -34 -36Z M30 -36 Q44 -46 55 -34Z", P.white) : ""));
const bus = () =>
  it(150, 76, rrect(-75, -74, 150, 62, 9, P.gold) + [-62, -34, -6, 22].map((x) => rrect(x, -64, 22, 20, 3, "#d7ecf4")).join("") + rrect(50, -64, 18, 44, 3, "#d7ecf4") + rect(-75, -38, 122, 4, P.ink) + wheel(-44, 12) + wheel(40, 12));
const train = () =>
  it(160, 74, rrect(-80, -70, 158, 56, 10, P.teal) + [-70, -40, -10, 20].map((x) => rrect(x, -60, 22, 20, 3, "#d7ecf4")).join("") + path("M78 -60 L90 -20 H52 V-60Z", shade(P.teal, 0.2)) + rect(-82, -5, 170, 4, P.stoneDark) + [-60, -30, 20, 50].map((x) => wheel(x, 8)).join(""));
const door = (extra = "") => it(56, 118, rrect(-28, -118, 56, 118, 4, P.woodDark) + rrect(-23, -113, 46, 113, 3, P.wood) + rrect(-16, -104, 32, 38, 3, shade(P.wood, 0.12)) + rrect(-16, -56, 32, 42, 3, shade(P.wood, 0.12)) + circle(16, -56, 3.4, P.gold) + extra);
const windowOf = (broken) =>
  it(84, 110, tr(0, -24, rrect(-42, -82, 84, 82, 4, P.white) + rect(-36, -76, 72, 70, "#bfe0ee") + (broken ? poly([[-6, -70], [4, -50], [26, -62], [14, -40], [30, -22], [6, -28], [-4, -10], [-10, -30], [-30, -26], [-16, -42], [-28, -62], [-8, -52]], P.navy) + stroke("M-16 -42 L-34 -46M4 -50 L8 -76M14 -40 L36 -38M-4 -10 L-8 -6", "#ffffff", 2) : rect(-2, -76, 4, 70, P.white) + rect(-36, -43, 72, 4, P.white) + stroke("M-28 -52 L-16 -68", "#ffffff", 3)) + rrect(-47, -4, 94, 8, 3, P.woodLight)));
const sign = (c, t) => it(44, 96, rect(-3, -62, 6, 62, P.stoneDark) + rrect(-22, -96, 44, 36, 5, c) + word(0, -73, t, 13, P.white));
const card = (draw) => it(70, 88, rrect(-35, -88, 70, 88, 5, P.white, `stroke="${P.stoneDark}" stroke-width="2"`) + draw);
const boat = () => it(90, 92, rect(-2, -84, 4, 66, P.woodDark) + path("M4 -82 L38 -28 H4Z", P.ivory) + path("M-4 -72 L-30 -28 H-4Z", P.coralLight) + path("M-44 -22 H46 L32 0 H-30Z", P.coral) + path("M-44 -22 H46 L43 -16 H-40Z", shade(P.coral, 0.2)));
const egg = () => it(26, 34, ellipse(0, -16, 12, 16, "#f7ead2") + ellipse(-4, -22, 3, 5, "#ffffff", 'opacity=".7"'));
const crackedEgg = () => it(84, 24, ellipse(0, -6, 30, 8, P.white) + circle(2, -11, 8, P.gold) + path("M-40 -2 q-4 -16 8 -18 l3 6 5 -3 1 9 Q-28 0 -40 -2Z", "#f0dfc0") + path("M40 -2 q4 -16 -8 -18 l-3 6 -5 -3 -1 9 Q28 0 40 -2Z", "#f0dfc0"));
const plate = (food = "") => it(76, 14, ellipse(0, -6, 38, 8, P.white, `stroke="${P.stoneDark}" stroke-width="1.5"`) + ellipse(0, -7, 25, 4.6, "#e9eef0") + food, { top: 8 });
const broken = () => it(84, 18, path("M-40 -4 Q-30 -16 -6 -14 L-12 -8 -4 -4 -10 0 Q-34 2 -40 -4Z", P.white, `stroke="${P.stoneDark}" stroke-width="1.5"`) + path("M2 -13 Q34 -16 42 -5 Q34 2 8 0 L14 -5 6 -8Z", P.white, `stroke="${P.stoneDark}" stroke-width="1.5"`));
const cup = (cracked) =>
  cracked
    ? it(70, 26, path("M-30 0 L-34 -22 L-20 -16 -14 -24 -8 0Z", P.teal) + path("M4 0 L8 -20 18 -14 28 -20 24 0Z", P.teal) + ellipse(0, -1, 34, 4, "#8a5a34", 'opacity=".5"') + stroke("M30 -14 q10 2 3 10", P.teal, 4))
    : it(46, 36, path("M-17 -34 H17 L13 0 H-13Z", P.teal) + ellipse(0, -34, 17, 4.5, "#8a5a34") + stroke("M17 -28 q14 2 -2 16", P.teal, 4.5));
const cake = () => it(72, 56, rrect(-32, -34, 64, 32, 5, "#f0c9a0") + path("M-34 -34 q0 -12 12 -12 H22 q12 0 12 12 q-6 10 -11 0 q-6 12 -12 0 q-6 10 -11 0 q-6 12 -12 0 q-6 8 -10 0 q-6 6 -10 0Z", P.coralLight) + rect(-1.5, -58, 3, 14, P.teal) + ellipse(0, -61, 2.6, 4, P.gold) + ellipse(0, -1, 38, 4, P.stone));
const volcano = () => it(130, 112, path("M-65 0 L-20 -78 H20 L65 0Z", "#7a5f52") + path("M0 -78 H20 L65 0 H10Z", "#5f4a40", 'opacity=".5"') + path("M-20 -78 H20 L14 -50 6 -62 0 -36 -8 -60 -14 -48Z", P.orange) + stroke("M-6 -82 Q-14 -102 -26 -108M2 -84 V-112M8 -82 Q18 -100 30 -104", P.coral, 5) + circle(-30, -100, 4, P.gold) + circle(30, -96, 4, P.gold));
const snowman = () => it(64, 104, circle(0, -26, 27, P.white) + circle(0, -66, 19, P.white) + circle(0, -90, 13, P.white) + circle(-4, -92, 1.8, P.ink) + circle(5, -92, 1.8, P.ink) + poly([[0, -89], [12, -86], [0, -85]], P.orange) + rrect(-15, -79, 30, 7, 3, P.coral) + stroke("M-17 -68 L-34 -82M17 -68 L34 -82", P.bark, 3) + circle(0, -66, 2, P.ink) + circle(0, -58, 2, P.ink));
const plant = (tall) => (tall ? it(54, 92, stroke("M0 0 V-74", P.leafDark, 5) + [[-14, -30], [14, -42], [-13, -56], [12, -68]].map(([x, y]) => ellipse(x, y, 14, 6, P.leaf)).join("") + K.flower(0, 0, 0.1) + circle(0, -80, 9, P.gold) + circle(0, -80, 4, P.bark) + ellipse(0, 0, 24, 5, P.soil)) : it(40, 30, stroke("M0 0 V-18", P.leafDark, 4) + ellipse(-7, -21, 8, 4, P.leaf) + ellipse(7, -22, 8, 4, P.leafLight) + ellipse(0, 0, 18, 4, P.soil)));
const hat = (c = P.ink) => it(50, 42, ellipse(0, -4, 25, 5.5, c) + rrect(-15, -42, 30, 38, 3, c) + rect(-15, -15, 30, 6, P.coral));
const bubble = (body, w = 70) => it(w, 56, rrect(-w / 2, -56, w, 44, 12, P.white, `stroke="${P.navy}" stroke-width="2"`) + path("M-12 -13 L-18 0 L0 -13Z", P.white) + body);
const truck = () => it(140, 78, rrect(-70, -72, 92, 58, 4, P.ivory) + rrect(26, -52, 42, 38, 6, P.coral) + rrect(40, -46, 22, 16, 3, "#d7ecf4") + wheel(-44, 12) + wheel(44, 12));
const pillar = (x) => rect(x - 7, -84, 14, 84, P.stone);
const ropes = () => it(170, 100, rect(-85, -90, 170, 12, P.stoneDark) + stroke("M-85 -90 Q-40 -124 0 -90 Q40 -124 85 -90", P.coral, 5) + pillar(-72) + pillar(72), { over: true, top: 90 });

/** One drawing for each picture code. Two codes that look the same share one drawing. */
export const THINGS = {
  "⚽": () => ballOf(P.white),
  "🔴": () => ballOf(P.red),
  "🔵": () => ballOf(P.blue),
  "🟢": () => ballOf(P.green),
  "🏀": () => ballOf(P.orange),
  "🍎": () => apple(P.red),
  "🍏": () => apple("#86b04a"),
  "🍒": () => it(34, 34, stroke("M-7 -12 Q0 -30 6 -32 Q8 -20 9 -12", P.leafDark, 2.4) + circle(-8, -9, 9, P.red) + circle(9, -9, 9, shade(P.red, 0.12))),
  "🍊": () => it(34, 32, circle(0, -16, 16, P.orange) + ellipse(5, -32, 6, 3, P.leaf) + ellipse(-5, -21, 3.4, 5, "#ffffff", 'opacity=".3"')),
  "🍌": () => it(50, 28, path("M-24 -22 Q-8 -2 22 -18 L25 -22 Q26 -16 20 -9 Q-6 10 -24 -14Z", P.yellow) + rect(-26, -25, 5, 6, P.bark)),
  "🍞": () => it(50, 32, rrect(-24, -24, 48, 24, 6, "#c98b4e") + path("M-26 -20 Q-26 -36 0 -34 Q26 -36 26 -20Z", "#dca363")),
  "🥚": egg,
  "🍳": crackedEgg,
  "🥛": () => it(32, 50, path("M-13 -48 H13 L10 0 H-10Z", "#dfeef4") + path("M-12 -38 H12 L10 0 H-10Z", P.white) + ellipse(0, -48, 13, 3, "#eef6f8")),
  "🍚": () => bowl(P.blue, P.white),
  "🍲": () => bowl(P.coral, "#e8a13c"),
  "🥣": () => bowl(P.teal, "#f2e6cf"),
  "🥗": () => bowl(P.gold, P.leafLight),
  "🍦": () => it(34, 62, poly([[-13, -34], [13, -34], [0, 0]], "#d9a35f") + circle(0, -42, 15, "#f4c6cf") + circle(-3, -50, 10, P.white)),
  "🍪": () => it(34, 32, circle(0, -16, 16, "#c98b4e") + [[-6, -20], [5, -24], [7, -12], [-4, -9]].map(([x, y]) => circle(x, y, 2.6, P.barkDark)).join("")),
  "🎂": cake,
  "🍕": () => it(60, 34, poly([[-30, -30], [30, -30], [0, 0]], P.gold) + rrect(-32, -35, 64, 9, 4, "#c98b4e") + circle(-8, -20, 4.5, P.red) + circle(10, -20, 4.5, P.red) + circle(1, -10, 4, P.red)),
  "🍔": () => it(50, 38, path("M-24 -22 Q-22 -40 0 -40 Q22 -40 24 -22Z", "#d08f48") + rect(-25, -23, 50, 5, P.leafLight) + rect(-24, -18, 48, 8, P.barkDark) + rrect(-24, -10, 48, 10, 4, "#d08f48")),
  "🍽️": () => plate(),
  "🥪": () => it(48, 30, poly([[-24, 0], [24, 0], [0, -30]], "#f0d9ae") + poly([[-19, -6], [19, -6], [15, -11], [-15, -11]], P.leafLight)),
  "💔": broken,
  "☕": () => cup(false),
  "🫖": () => cup(true),
  "🎩": () => hat(),
  "👒": () => it(66, 30, ellipse(0, -5, 33, 7, "#e6c27a") + path("M-17 -7 Q-15 -30 0 -30 Q15 -30 17 -7Z", "#e6c27a") + rect(-17, -13, 34, 5, P.coral)),
  "🧢": () => it(56, 28, path("M-20 -6 Q-18 -28 0 -28 Q18 -28 20 -6Z", P.blue) + rrect(8, -9, 28, 6, 3, shade(P.blue, 0.2))),
  "👟": () => it(56, 28, path("M-26 -24 H-8 Q0 -12 22 -11 Q28 -9 27 -4 H-26Z", P.blue) + rect(-27, -5, 55, 5, P.white) + stroke("M-9 -20 L-2 -24M-4 -15 L4 -20", P.white, 2.4)),
  "👢": () => it(44, 48, path("M-16 -48 H4 V-18 Q22 -16 22 -4 H-16Z", P.bark) + rect(-18, -5, 42, 5, P.ink)),
  "🎒": () => it(48, 58, stroke("M-8 -52 q8 -14 16 0", P.navy, 4) + rrect(-22, -52, 44, 52, 13, P.teal) + rrect(-15, -24, 30, 19, 5, shade(P.teal, 0.2))),
  "📕": () => it(46, 34, rrect(-22, -32, 44, 32, 3, P.coral) + rect(-17, -32, 4, 32, shade(P.coral, 0.25)) + rect(-6, -24, 20, 4, P.ivory)),
  "📖": () => it(70, 36, path("M0 -30 Q-18 -40 -34 -30 V-2 Q-18 -10 0 0 Q18 -10 34 -2 V-30 Q18 -40 0 -30Z", P.white, `stroke="${P.navy}" stroke-width="2"`) + line(0, -30, 0, 0, P.navy, 2) + stroke("M-27 -24 q10 -4 20 0M-27 -16 q10 -4 20 0M7 -24 q10 -4 20 0M7 -16 q10 -4 20 0", P.stoneDark, 2)),
  "📚": () => it(66, 100, rect(-33, -100, 66, 100, P.woodDark) + rect(-28, -95, 56, 40, "#4a3524") + rect(-28, -49, 56, 44, "#4a3524") + [[-25, P.coral], [-14, P.gold], [-3, P.teal], [9, P.blue]].map(([x, c]) => rect(x, -88, 9, 33, c) + rect(x + 3, -38, 9, 33, light(c, 0.2))).join("")),
  "📦": () => it(64, 46, rect(-32, -46, 64, 46, P.woodLight) + rect(-32, -46, 64, 9, shade(P.woodLight, 0.12)) + rect(-6, -46, 12, 18, "#efd9b4")),
  "🛏️": () => bed(),
  "🟥": () => cushion(P.red),
  "🛋️": () => it(128, 62, rrect(-60, -62, 120, 44, 12, P.teal) + rrect(-64, -42, 18, 36, 8, shade(P.teal, 0.15)) + rrect(46, -42, 18, 36, 8, shade(P.teal, 0.15)) + rrect(-48, -30, 96, 22, 6, light(P.teal, 0.2)), { top: 30 }),
  "🪑": () => it(48, 78, rect(-20, -78, 6, 78, P.woodDark) + rect(14, -38, 6, 38, P.woodDark) + rrect(-22, -42, 44, 8, 3, P.wood) + rrect(-20, -76, 7, 34, 2, P.wood), { top: 41 }),
  "🚪": () => door(),
  "🪟": () => windowOf(false),
  "💥": () => windowOf(true),
  "🧸": () => it(44, 54, circle(0, -20, 17, "#b98457") + circle(0, -42, 12, "#b98457") + circle(-10, -52, 5, "#b98457") + circle(10, -52, 5, "#b98457") + ellipse(0, -18, 9, 10, "#e0bb8c") + ellipse(0, -38, 5, 4, "#e0bb8c") + circle(-4, -44, 1.6, P.ink) + circle(4, -44, 1.6, P.ink) + circle(0, -39, 1.6, P.ink) + ellipse(-12, -3, 7, 5, "#a3714a") + ellipse(12, -3, 7, 5, "#a3714a")),
  "☂️": () => it(96, 118, stroke("M0 -100 V-8 q0 8 -8 8", P.ink, 4) + path("M-48 -78 Q-44 -118 0 -118 Q44 -118 48 -78 q-8 -8 -16 0 q-8 -8 -16 0 q-8 -8 -16 0 q-8 -8 -16 0 q-8 -8 -16 0 q-8 -8 -16 0Z", P.coral), { over: true }),
  "🪁": () => it(44, 56, poly([[0, -56], [20, -32], [0, -6], [-20, -32]], P.coral) + poly([[0, -56], [20, -32], [0, -32]], P.gold) + poly([[0, -6], [-20, -32], [0, -32]], P.teal) + stroke("M0 -6 q6 8 0 14 t0 12", P.navy, 2), { sky: true }),
  "🖼️": () => card(rect(-29, -82, 58, 60, "#dcebf1") + circle(12, -68, 7, P.gold) + path("M-29 -22 L-10 -50 4 -34 14 -46 29 -22Z", P.leaf)),
  "🏠": () => it(120, 112, K.house(-50, 0, 100, 66)),
  "🏡": () => it(120, 112, K.house(-50, 0, 100, 66, { roof: P.teal })),
  "🏫": () => it(140, 112, K.building(-65, 0, 130, 84, { sign: "SCHOOL" })),
  "🏙️": () => it(170, 126, [[-62, 80, P.navy], [-30, 112, "#4b6f86"], [4, 92, P.teal], [38, 120, P.navy], [68, 72, "#4b6f86"]].map(([x, h, c]) => rect(x - 15, -h, 30, h, c) + [0, 1, 2, 3].map((r) => (h > 26 + r * 20 ? rect(x - 9, -h + 9 + r * 20, 6, 8, P.goldLight) + rect(x + 3, -h + 9 + r * 20, 6, 8, P.goldLight) : "")).join("")).join("")),
  "🌳": () => it(96, 130, K.tree(0, 0, 0.95), { top: 62 }),
  "🌲": () => it(62, 130, rect(-5, -20, 10, 20, P.bark) + poly([[0, -130], [30, -78], [-30, -78]], P.leaf) + poly([[0, -100], [32, -48], [-32, -48]], P.leafDark) + poly([[0, -72], [34, -18], [-34, -18]], P.leaf)),
  "🌻": () => plant(true),
  "🌿": () => plant(true),
  "🌱": () => plant(false),
  "🌰": () => it(60, 26, ellipse(0, 0, 30, 9, P.soilDark) + ellipse(0, -18, 7, 9, P.bark) + stroke("M0 -8 V-2", P.ink, 0)),
  "🍃": () => it(70, 20, [-28, -18, -8, 2, 12, 22, 30].map((x) => stroke(`M${x} 0 q-3 -10 -6 -14M${x} 0 q2 -10 5 -16`, P.leafDark, 3)).join("")),
  "🛝": () => it(90, 92, K.slide(-30, 0, 86)),
  "🌋": volcano,
  "⛄": snowman,
  "🏖️": () => it(140, 92, ellipse(0, 0, 70, 12, "#ecd7a0") + stroke("M-6 0 L10 -84", P.woodDark, 4) + path("M-40 -62 Q-10 -108 62 -72 Q44 -82 30 -70 Q14 -84 -2 -66 Q-20 -78 -40 -62Z", P.coral) + rrect(14, -10, 44, 8, 4, P.teal)),
  "🚌": bus,
  "🚗": () => carBody(P.blue),
  "🚙": () => carBody(P.blue, true),
  "🚚": truck,
  "🚆": train,
  "🛤️": () => it(150, 8, rect(-75, -8, 150, 3, P.stoneDark) + [-64, -40, -16, 8, 32, 56].map((x) => rect(x, -5, 10, 5, P.woodDark)).join("")),
  "🚲": () => it(96, 62, stroke("M-28 -20 L-8 -46 H20 L28 -20M-8 -46 L4 -18 L20 -46M-28 -20 L4 -18M20 -46 L16 -60 H28M-8 -46 L-12 -54", P.coral, 4.5) + circle(-28, -19, 18, "none", `stroke="${P.ink}" stroke-width="4"`) + circle(28, -19, 18, "none", `stroke="${P.ink}" stroke-width="4"`) + rrect(-20, -58, 16, 5, 2, P.ink)),
  "🚏": () => sign(P.blue, "BUS"),
  "🛣️": () => it(150, 12, path("M-75 0 L-60 -12 H60 L75 0Z", P.road) + [-44, -12, 20].map((x) => rect(x, -7, 18, 2.4, P.goldLight)).join("")),
  "⛵": boat,
  "🛶": boat,
  "🌉": ropes,
  "🐟": () => it(58, 32, ellipse(2, -16, 21, 12, P.orange) + poly([[-15, -16], [-29, -28], [-29, -4]], shade(P.orange, 0.15)) + circle(13, -19, 2.4, P.ink) + path("M-2 -26 Q4 -34 10 -27Z", shade(P.orange, 0.15))),
  "🥁": () => it(76, 46, rect(-34, -38, 68, 32, P.coral) + ellipse(0, -6, 34, 7, shade(P.coral, 0.2)) + ellipse(0, -38, 36, 8, P.ivory) + stroke("M-34 -34 L-17 -4 0 -32 17 -4 34 -34", P.goldLight, 3), { top: 38 }),
  "🎤": () => it(20, 80, rect(-2, -62, 4, 62, P.ink) + circle(0, -68, 9, P.stoneDark) + ellipse(0, -1, 14, 3, P.ink)),
  "🏆": () => it(50, 56, path("M-18 -54 H18 Q18 -24 0 -20 Q-18 -24 -18 -54Z", P.gold) + stroke("M-18 -48 q-14 2 -8 14 q4 6 12 6M18 -48 q14 2 8 14 q-4 6 -12 6", P.gold, 4) + rect(-3, -22, 6, 12, P.gold) + rrect(-14, -11, 28, 11, 2, P.woodDark)),
  "🗺️": () => card(path("M-28 -80 Q-4 -60 6 -70 T28 -62 V-30 Q4 -40 -28 -24Z", "#cfe3c4") + stroke("M-20 -32 Q-6 -52 6 -44 T22 -64", P.coral, 3, 'stroke-dasharray="5 5"') + stroke("M17 -69 l10 10M27 -69 l-10 10", P.red, 3)),
  "✉️": () => it(64, 42, rrect(-32, -42, 64, 42, 4, P.white, `stroke="${P.navy}" stroke-width="2"`) + stroke("M-30 -39 L0 -17 L30 -39", P.navy, 2)),
  "🪞": () => card(K.person(0, -14, 60, { skin: K.SKIN[3], hair: "#2a1d17", hairStyle: "puffs", top: P.gold, bottom: P.teal, skirt: true })),
  "🎴": () => card(tr(-3, -22, K.dog(0, 0, 0.62))),
  "🛑": () => it(44, 100, rect(-3, -62, 6, 62, P.stoneDark) + poly([[-10, -100], [10, -100], [23, -87], [23, -67], [10, -54], [-10, -54], [-23, -67], [-23, -87]], P.red) + word(0, -72, "STOP", 14, P.white)),
  "📄": () => card(stroke("M-22 -72 H22M-22 -60 H22M-22 -48 H22M-22 -36 H10", P.stoneDark, 3)),
  "📱": () => it(34, 60, rrect(-16, -60, 32, 60, 6, P.ink) + rrect(-13, -54, 26, 46, 2, "#bfe0ee") + rrect(-9, -47, 16, 7, 3, P.white) + rrect(-5, -36, 14, 7, 3, P.tealLight)),
  "⏰": () => it(54, 60, circle(-15, -52, 7, P.coral) + circle(15, -52, 7, P.coral) + stroke("M-15 -6 L-20 0M15 -6 L20 0", P.ink, 4) + circle(0, -28, 25, P.coral) + circle(0, -28, 20, P.white) + stroke("M0 -42 V-28 H10", P.ink, 3)),
  "🔑": () => it(54, 24, circle(-16, -12, 11, P.gold) + circle(-16, -12, 5, P.ivory) + rect(-6, -14, 32, 5, P.gold) + rect(14, -10, 5, 8, P.gold) + rect(21, -10, 5, 6, P.gold)),
  "🔨": () => it(34, 56, rect(-3, -44, 7, 44, P.wood) + rrect(-17, -56, 34, 14, 3, P.stoneDark)),
  "💧": () => it(26, 34, path("M0 -34 Q14 -16 12 -9 A12 12 0 0 1 -12 -9 Q-14 -16 0 -34Z", P.water)),
  "🫗": () => it(110, 14, ellipse(0, -5, 55, 9, P.water, 'opacity=".75"') + ellipse(-12, -7, 24, 3, P.white, 'opacity=".5"')),
  "🧊": () => it(56, 46, path("M-26 -34 L-8 -46 H26 V-12 L8 0 H-26Z", "#cfe9f3") + path("M-26 -34 H8 V0M8 -34 L26 -46", "none", 'stroke="#ffffff" stroke-width="3"')),
  "🔥": () => it(50, 70, path("M0 -70 Q28 -38 22 -16 Q16 0 0 0 Q-18 0 -22 -16 Q-26 -32 -10 -46 Q-6 -34 0 -34 Q6 -50 0 -70Z", P.orange) + path("M2 -38 Q14 -20 10 -8 Q6 0 0 0 Q-10 0 -10 -10 Q-10 -22 2 -38Z", P.yellow)),
  "🕯️": () => it(20, 52, rect(-6, -36, 12, 36, P.ivory) + ellipse(0, -44, 4.5, 8, P.gold) + ellipse(0, -1, 14, 4, P.stoneDark)),
  "🪨": () => it(110, 88, path("M-55 0 Q-58 -58 -14 -86 Q40 -90 55 0Z", P.stoneDark) + path("M-22 0 Q-24 -44 4 -50 Q28 -46 26 0Z", P.ink)),
  "🦴": () => it(60, 22, rect(-20, -14, 40, 7, P.ivory) + [[-21, -16], [-21, -5], [21, -16], [21, -5]].map(([x, y]) => circle(x, y, 6, P.ivory, `stroke="${P.stone}" stroke-width="1"`)).join("")),
  "🧩": () => it(48, 46, path("M-22 -40 H-6 q-5 -10 6 -10 t6 10 H22 V-24 q10 -5 10 6 t-10 6 V0 H-22Z", P.teal)),
  "🖐️": () => cushion(P.gold),
  "🎥": () => it(124, 84, rrect(-62, -84, 124, 66, 4, P.ink) + rect(-56, -78, 112, 54, "#8ec5e0") + path("M-56 -24 L-24 -56 0 -34 20 -52 56 -24Z", P.leaf) + circle(32, -66, 8, P.goldLight) + rect(-3, -18, 6, 18, P.stoneDark)),
  "⬛": () => it(124, 84, rrect(-62, -84, 124, 66, 4, P.ink) + rect(-56, -78, 112, 54, "#39434d") + rect(-3, -18, 6, 18, P.stoneDark)),
  "🟦": () => it(110, 106, rect(-55, -106, 110, 106, P.blue) + rect(-55, -106, 110, 106, "#ffffff", 'opacity=".12"') + rect(-55, -6, 110, 6, P.white)),
  "⬜": () => it(110, 106, rect(-55, -106, 110, 106, "#fbfbf8") + rect(-55, -6, 110, 6, P.stone) + rect(-55, -106, 110, 106, "none", `stroke="${P.stone}" stroke-width="2"`)),
  "🖌️": () => it(52, 44, path("M-22 -30 H22 L18 0 H-18Z", P.stoneDark) + ellipse(0, -30, 22, 6, P.blue) + stroke("M4 -30 L18 -58", P.wood, 5)),
  "❓": () => bubble(word(0, -24, "?", 32, P.navy), 50),
  "❗": () => bubble(word(0, -24, "!", 32, P.coral), 50),
  "🔇": () => it(54, 62, rrect(-27, -62, 54, 62, 6, P.navy) + circle(0, -24, 16, "#33566f") + circle(0, -24, 6, P.ink) + circle(0, -50, 6, "#33566f") + stroke("M-30 -4 L30 -60", P.coral, 5)),
  "📻": () => it(54, 62, rrect(-27, -62, 54, 62, 6, P.navy) + circle(0, -24, 16, P.tealLight) + circle(0, -24, 6, P.ink) + circle(0, -50, 6, P.tealLight)),
  "🚩": () => it(40, 70, rect(-14, -70, 4, 70, P.ink) + poly([[-10, -70], [22, -58], [-10, -46]], P.coral)),
  "🥕": () => it(50, 20, poly([[-20, -18], [24, -8], [-20, 0]], P.orange) + ellipse(-24, -10, 8, 5, P.leaf)),
  "♨️": () => it(30, 44, steam(-6)),
  "🛹": () => it(70, 18, rrect(-35, -16, 70, 6, 3, P.coral) + circle(-20, -5, 5, P.ink) + circle(20, -5, 5, P.ink), { top: 16 }),
};
export const hatOn = hat;
