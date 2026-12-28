// Original characters on one jointed rig: feet at y=0, about 270 tall, inked with one hard shadow side.
export const INK = "#0b0e1a";
export const line = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
const f = (n) => Number(n).toFixed(1);
const P = (pts, fill, w = 2.5) =>
  `<path d="M${pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(" L")}Z" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
const dot = (x, y, r, fill) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="2"/>`;

/** Tapered limb from a (half width wa) to b (half width wb), back half shaded. */
function limb(a, b, wa, wb, fill, shade) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const q = [[a[0] + nx * wa, a[1] + ny * wa], [b[0] + nx * wb, b[1] + ny * wb], [b[0] - nx * wb, b[1] - ny * wb], [a[0] - nx * wa, a[1] - ny * wa]];
  return P(q, fill) + P([a, b, q[2], q[3]], shade, 0) + `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${wb - 1}" fill="${fill}"/>`;
}

export const POSES = {
  stand: { la: [[-34, -168], [-38, -128]], ra: [[34, -168], [38, -128]], ll: [[-17, -68], [-23, -6]], rl: [[17, -68], [25, -6]] },
  ready: { la: [[-46, -176], [-28, -146]], ra: [[46, -172], [62, -198]], ll: [[-28, -70], [-44, -6]], rl: [[24, -70], [36, -6]] },
  work: { la: [[-38, -164], [-8, -154]], ra: [[38, -168], [14, -148]], ll: [[-17, -68], [-22, -6]], rl: [[20, -68], [28, -6]] },
  point: { la: [[-34, -168], [-38, -130]], ra: [[56, -196], [90, -210]], ll: [[-18, -68], [-26, -6]], rl: [[20, -68], [32, -6]] },
  cross: { la: [[-36, -166], [14, -176]], ra: [[36, -162], [-14, -168]], ll: [[-20, -68], [-28, -6]], rl: [[20, -68], [28, -6]] },
  up: { la: [[-48, -214], [-42, -258]], ra: [[48, -214], [42, -258]], ll: [[-22, -68], [-32, -6]], rl: [[22, -68], [32, -6]] },
  run: { la: [[-52, -188], [-34, -150]], ra: [[40, -160], [66, -174]], ll: [[-40, -82], [-66, -34]], rl: [[34, -82], [30, -6]] },
  fly: { la: [[-30, -164], [-34, -124]], ra: [[36, -240], [30, -286]], ll: [[-14, -68], [-20, -10]], rl: [[16, -70], [4, -16]] },
};

const MOUTHS = { focus: "M-5 -9 L7 -9.5", grin: "M-7 -11 Q1 -4 9 -12", wary: "M-6 -8 L7 -9.5", sad: "M-5 -7 Q1 -12 8 -7", wow: "M-2 -11 q5 -3 6 3 q-1 6 -5 4z" };
const BROWS = { focus: [-28, -25.5, -25.5, -28], grin: [-28, -27, -27, -28], wary: [-29, -23.5, -23.5, -29], sad: [-25, -29, -29, -25], wow: [-31, -30, -30, -31] };

/** Head with the chin at y=0, about 57 tall. */
function head(c, mood) {
  if (c.masked)
    return P([[-24, -10], [-28, -44], [-14, -62], [10, -64], [27, -48], [24, -12], [8, 2], [-8, 2]], c.plate)
      + P([[-18, -38], [-15, -12], [0, -2], [15, -12], [18, -38], [8, -46], [-8, -46]], "#11152a")
      + P([[-15, -28], [-3, -24], [-4, -20], [-13, -21]], c.trim, 1.2) + P([[15, -28], [3, -24], [4, -20], [13, -21]], c.trim, 1.2);
  const [a, b, d, e] = BROWS[mood] || BROWS.focus;
  const eye = (x) => `<path d="M${x - 5} -21 Q${x} -24.5 ${x + 5} -22 Q${x} -18 ${x - 5} -21Z" fill="#fff" stroke="${INK}" stroke-width="1.2"/><circle cx="${x + 1}" cy="-21.2" r="1.9" fill="${INK}"/>`;
  const jaw = c.kid
    ? [[-20, -34], [-19, -18], [-13, -7], [0, -2], [13, -7], [19, -18], [20, -34], [9, -46], [-10, -46]]
    : [[-19, -36], [-17, -16], [-10, -4], [0, 1], [10, -3], [17, -14], [19, -36], [8, -46], [-10, -46]];
  const face = P(jaw, c.skin)
    + P([jaw[0], jaw[1], jaw[2], [-5, jaw[3][1] - 1], [-9, -16], [-10, -36]], c.skinD, 0)
    + eye(-8.5) + eye(8.5)
    + `<path d="M-15 ${a} L-4 ${b} M4 ${d} L15 ${e}" stroke="${c.hair}" stroke-width="2.8" stroke-linecap="round" fill="none"/>`
    + `<path d="M1 -19 L3.5 -14 L0 -13.5" stroke="${c.skinD}" stroke-width="1.5" fill="none"/>`
    + (c.beard ? P([[-18, -20], [-9, -13], [1, -16], [11, -13], [19, -20], [13, 6], [0, 16], [-13, 6]], c.beard) : "")
    + `<path d="${MOUTHS[mood] || MOUTHS.focus}" stroke="${INK}" stroke-width="1.9" fill="none" stroke-linecap="round"/>`
    + (c.glasses ? `<g fill="none" stroke="${INK}" stroke-width="1.6"><rect x="-17" y="-27" width="15" height="11" rx="3"/><rect x="2" y="-27" width="15" height="11" rx="3"/><path d="M-2 -23 h4"/></g>` : "");
  const short = P([[-21, -30], [-22, -46], [-12, -55], [4, -58], [18, -52], [23, -42], [20, -28], [17, -40], [9, -37], [11, -43], [-1, -38], [-13, -40], [-18, -32]], c.hair);
  const long = P([[-22, -30], [-22, -48], [-10, -58], [12, -58], [23, -46], [22, -14], [29, 8], [15, 6], [17, -30], [6, -40], [-14, -36], [-17, -10], [-28, 6], [-23, -14]], c.hair);
  const bun = dot(0, -62, 11, c.hair) + short;
  const hair = c.cut === "long" ? long : c.cut === "bun" ? bun : short;
  const hat = c.crown ? P([[-17, -52], [-17, -74], [-8, -62], [0, -78], [8, -62], [17, -74], [17, -52]], "#ffc531")
    : c.kippah ? `<path d="M-9 -55 Q2 -61 13 -55" stroke="${c.kippah}" stroke-width="4.5" fill="none" stroke-linecap="round"/>` : "";
  return face + hair + hat;
}

function figure(c, pose, mood) {
  const p = POSES[pose] || POSES.stand;
  const arm = (s, [e, h]) => limb(s, e, 9.5, 7, c.suit, c.suitD) + limb(e, h, 8.5, 6, c.plate, c.suitD) + dot(h[0], h[1] + 5, 7, c.glove || c.skin);
  const leg = (s, [k, t]) => limb(s, k, 12, 9, c.pants || c.suit, c.suitD) + limb(k, t, 9.5, 7, c.boots || c.plate, c.suitD)
    + P([[t[0] - 9, t[1] - 6], [t[0] + 9, t[1] - 6], [t[0] + (t[0] < 0 ? -15 : 17), t[1] + 8], [t[0] - 9, t[1] + 8]], c.suitD);
  const coat = c.robe ? P([[-20, -150], [20, -150], [34, -34], [-34, -34]], c.suit) + P([[-20, -150], [-2, -150], [-8, -34], [-34, -34]], c.suitD, 0) : "";
  const cape = c.hood ? P([[-30, -208], [-46, -120], [-24, -132], [0, -200], [24, -132], [46, -120], [30, -208]], c.suitD) : "";
  const torso = P([[-31, -205], [-10, -214], [10, -214], [31, -205], [20, -158], [16, -128], [-16, -128], [-20, -158]], c.suit)
    + P([[-31, -205], [-10, -214], [-4, -128], [-16, -128], [-20, -158]], c.suitD, 0)
    + P([[-21, -200], [0, -191], [21, -200], [16, -172], [0, -164], [-16, -172]], c.plate)
    + (c.core ? P([[-7, -188], [7, -188], [9, -178], [0, -171], [-9, -178]], c.trim, 1.5) : "")
    + P([[-17, -136], [17, -136], [15, -126], [-15, -126]], c.suitD);
  const body = cape + leg([-13, -130], p.ll) + leg([13, -130], p.rl) + coat + limb([0, -216], [0, -203], 8, 8, c.skin, c.skinD)
    + torso + arm([-27, -200], p.la) + arm([27, -200], p.ra) + `<g transform="translate(0 -213) scale(${c.kid ? 1.2 : 1})">${head(c, mood)}</g>`;
  return c.kid ? `<g transform="scale(.84)">${body}</g>` : body;
}

const base = { skin: "#d99f7c", skinD: "#b47a5c", hair: "#2b1a12", trim: "#5ee6ff" };
const cast = (o) => ({ ...base, ...o });
export const CAST = {
  dovy: cast({ kid: true, suit: "#27406e", suitD: "#17264a", plate: "#3f67b0", glove: "#17264a", core: true, kippah: "#4fa8d8" }),
  noa: cast({ kid: true, suit: "#b4532a", suitD: "#7c3418", plate: "#1f8a86", pants: "#2c3352", cut: "long", hair: "#1c120c" }),
  ora: cast({ suit: "#1f6f6b", suitD: "#124542", plate: "#c9a24a", robe: true, cut: "bun", glasses: true, skin: "#b9805c", skinD: "#8f5d40" }),
  gold: cast({ suit: "#6b4a33", suitD: "#46301f", plate: "#8a6a4a", pants: "#353a4c", hair: "#c9ccd4", beard: "#dfe2e8", kippah: "#222a52" }),
  static: cast({ kid: true, suit: "#3a2350", suitD: "#231433", plate: "#55357a", glove: "#11152a", trim: "#ff4fd8", hood: true, masked: true, core: true }),
  ezra: cast({ kid: true, suit: "#3a2350", suitD: "#231433", plate: "#55357a", hood: true, hair: "#6a3a1c", kippah: "#111633", trim: "#ff4fd8" }),
  dovyHome: cast({ kid: true, suit: "#e8e4d8", suitD: "#b9b3a2", plate: "#e8e4d8", pants: "#2c3352", boots: "#2c3352", kippah: "#4fa8d8" }),
  ezraHome: cast({ kid: true, suit: "#8fa8c8", suitD: "#66809f", plate: "#8fa8c8", pants: "#3a3f55", boots: "#3a3f55", hair: "#6a3a1c", kippah: "#111633" }),
  esther: cast({ suit: "#6b2a86", suitD: "#48195c", plate: "#d8a62b", robe: true, cut: "long", crown: true }),
  mordechai: cast({ suit: "#27566b", suitD: "#173846", plate: "#8a6a4a", robe: true, hair: "#3b2a1c", beard: "#4a3524" }),
};

export const NAMES = { dovy: "Dovy", dovyHome: "Dovy", ezraHome: "Ezra", noa: "Noa", ora: "Ora", gold: "Mr. Gold", static: "Static", ezra: "Ezra", esther: "Queen Esther", mordechai: "Mordechai", chip: "Chip", turtle: "Shelly" };

const drone = (pose) => `<g transform="translate(0 ${pose === "up" || pose === "fly" ? -210 : -165})">
  <path d="M-58 -30 H58" ${line} fill="none"/><ellipse cx="-58" cy="-38" rx="26" ry="5" fill="#9fb4d8" ${line}/><ellipse cx="58" cy="-38" rx="26" ry="5" fill="#9fb4d8" ${line}/>
  ${P([[-34, -26], [34, -26], [44, 0], [24, 28], [-24, 28], [-44, 0]], "#5a6b8c")}${P([[-34, -26], [-8, -26], [-12, 28], [-24, 28], [-44, 0]], "#3a4766", 0)}
  <circle cx="4" cy="-2" r="17" fill="#11152a" ${line}/><circle cx="6" cy="-3" r="8" fill="#5ee6ff"/><circle cx="9" cy="-6" r="2.5" fill="#fff"/>
  <path d="M-16 28 l-8 20 M16 28 l8 20" ${line} fill="none"/></g>`;

const turtle = () => `<g><ellipse cx="0" cy="-30" rx="46" ry="28" fill="#2f7d55" ${line}/><path d="M-24 -46 L0 -54 24 -46 30 -26 0 -12 -30 -26Z" fill="#46a06d" ${line}/>
  <circle cx="52" cy="-28" r="15" fill="#7fc08a" ${line}/><circle cx="57" cy="-32" r="3" fill="${INK}"/><path d="M-30 -8 l-16 8 M24 -8 l18 8" stroke="#7fc08a" stroke-width="11" stroke-linecap="round"/></g>`;

export const CHARACTERS = {
  ...Object.fromEntries(Object.entries(CAST).map(([name, c]) => [name, (pose = "stand", mood = "focus") => figure(c, pose, mood)])),
  chip: drone,
  turtle,
};
