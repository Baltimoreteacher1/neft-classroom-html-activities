// Bridge City places. Each one fills the back of a 640×400 panel; people stand in front of it on y = 372.
// Outside places share one sky, river and skyline; rooms share one corner. `late` = evening or night: windows are lit.
import { C, INK, NO, at, circle, frame, house, iso, line, oval, path, rect, tone, tree } from "./art-core.js";
import { figure, heightOf } from "./art-cast.js";
import { propSVG } from "./art-props.js";

const SKY = { day: ["#CDE9F0", "#E6F3EE"], morning: ["#F8D9BE", "#FBEBD6"], evening: ["#F0B27E", "#F8D9AE"], night: ["#1C3550", "#2E5069"], rain: ["#A9BCC6", "#C4D1D4"], snow: ["#DCE8EE", "#F1F5F5"] };
const GROUND = { day: "#CFE0B6", morning: "#DADDB2", evening: "#CDBE8E", night: "#4C6B62", rain: "#A9BDA2", snow: "#EEF2EF" };
const STREET = { day: "#E9DDC5", morning: "#EFDCC0", evening: "#DDBE92", night: "#5F6F78", rain: "#BFC1B8", snow: "#F0F1EE" };
/** A house whose nearest corner stands at (px, py) on the ground. */
const homeAt = (px, py, o, u = 27) => {
  const { w = 3, d = 3 } = o;
  return house(iso(px - (w - d) * 0.866 * u, py - (w + d) * 0.5 * u, u), { x: 0, y: 0, ...o });
};
const prop = (name, x, y, s = 1) => at(x - 24 * s, y - 48 * s, propSVG(name), s);

function sky(time) {
  const [a, b] = SKY[time];
  let s = rect(0, 0, 640, 400, a, 0, NO) + rect(0, 110, 640, 290, b, 0, NO);
  if (time === "night") s += circle(548, 58, 24, "#F6EBCB", NO) + [[60, 40], [140, 74], [230, 34], [330, 62], [430, 30], [600, 110], [40, 120]].map(([x, y]) => circle(x, y, 2, "#F6EBCB", NO)).join("");
  else if (time === "evening" || time === "morning") s += circle(time === "evening" ? 540 : 100, 118, 32, "#FBD98A", NO);
  else if (time === "day") s += circle(560, 60, 26, C.amber, NO) + cloud(130, 64) + cloud(400, 44, 0.7);
  else s += cloud(120, 58, 1.2) + cloud(360, 44, 1) + cloud(540, 74, 1.1);
  return s;
}
const cloud = (x, y, k = 1) => `<g opacity=".85">${at(x, y, path("M-40 12q-14 0-14-12t16-12q4-18 24-16 14-12 28 2 20-2 20 16 14 2 12 12t-14 10z", C.white, NO), k)}</g>`;
const weather = (time) => {
  if (time === "rain") return `<g opacity=".55">${Array.from({ length: 34 }, (_, i) => line(`M${(i * 83) % 660} ${(i * 47) % 380}l-6 18`, C.white, 2.5)).join("")}</g>`;
  if (time === "snow") return Array.from({ length: 40 }, (_, i) => circle((i * 97) % 640, (i * 61) % 380, 2 + (i % 3), C.white, NO)).join("");
  return time === "night" ? rect(0, 0, 640, 400, "#17324D", 0, `opacity=".12" ${NO}`) : "";
};
const skyline = (late) => {
  const c = late ? "#4B6479" : "#A9C6CC";
  return [[0, 60, 70], [64, 44, 100], [112, 70, 60], [190, 40, 84], [420, 56, 78], [480, 40, 110], [524, 66, 66], [594, 50, 90]].map(([x, w, h]) => rect(x, 210 - h, w, h + 20, c, 0, NO)).join("");
};
const river = (y, h, time) => rect(0, y, 640, h, time === "night" ? "#2F6E84" : time === "snow" ? "#9CC9D4" : C.river, 0, NO) + [[40, 12], [190, 30], [330, 14], [470, 34], [580, 16]].map(([x, d]) => line(`M${x} ${y + d}q12-6 24 0t24 0`, C.white, 2.5, 'opacity=".6"')).join("");
const land = (time, y = 226, street = true) => rect(0, y, 640, 400 - y, GROUND[time], 0, NO) + (street ? path(`M0 318Q320 284 640 318V400H0z`, STREET[time], NO) : "");

/** The bridge seen from the bank. stage: 0 broken, 1 piers, 2 arch joined, 3 open. `extra` adds stones to the next part. */
export function bridgeArt(stage = 0, { x = 60, y = 250, w = 520, extra = 0 } = {}) {
  const st = C.stone;
  const pier = (px, h, full = true) => rect(px - 20, y - h, 40, h + 34, st) + (full ? line(`M${px - 20} ${y - h + 18}h40M${px - 20} ${y - h + 38}h40M${px} ${y - h}v18M${px - 8} ${y - h + 18}v20`, "#7C786C", 2) : "") + (full ? "" : path(`M${px - 20} ${y - h}l10-10 8 8 10-12 12 14z`, st));
  const a = x + w * 0.3;
  const b = x + w * 0.7;
  const deck = (x0, x1) => rect(x0, y - 70, x1 - x0, 16, tone(st, 0.2)) + Array.from({ length: Math.floor((x1 - x0) / 26) }, (_, i) => rect(x0 + 4 + i * 26, y - 84, 8, 14, st, 0, 'stroke-width="2"')).join("");
  let s = pier(x, 60) + pier(x + w, 60);
  if (stage === 0) s += deck(x - 20, x + w * 0.16) + path(`M${x + w * 0.16} ${y - 70}l14 6-8 6 10 4h-16z`, st) + deck(x + w * 0.86, x + w + 20) + pier(a, 14, false) + pier(b, 22, false);
  else s += pier(a, 56) + pier(b, 56);
  if (stage === 1) s += deck(x - 20, a + 20) + deck(b - 20, x + w + 20);
  if (stage >= 2) {
    const span = (p, q) => path(`M${p} ${y + 4}V${y - 54}H${q}V${y + 4}Q${(p + q) / 2} ${y - 78} ${p} ${y + 4}z`, st);
    s += span(x + 20, a - 20) + span(a + 20, b - 20) + span(b + 20, x + w - 20) + deck(x - 20, stage === 2 ? x + w * 0.55 : x + w + 20) + (stage === 2 ? deck(x + w * 0.62, x + w + 20) : "");
  }
  for (let i = 0; i < Math.min(extra, 12); i++) s += rect(x + w * 0.36 + (i % 6) * 24, y - 6 - Math.floor(i / 6) * 15, 23, 14, tone(C.amber, 0.35), 2, 'stroke-width="2"');
  return s;
}

const room = (wall, floor, body, late) => rect(0, 0, 640, 400, wall, 0, NO) + path("M0 262h640v138H0z", floor, NO) + line("M0 262h640") + rect(0, 250, 640, 12, tone(wall, -0.18)) + body + (late ? rect(0, 0, 640, 400, "#17324D", 0, `opacity=".14" ${NO}`) : "");
const win = (x, y, w, h, time) => rect(x, y, w, h, SKY[time][0]) + (time === "rain" ? line(`M${x + 14} ${y + 10}l-4 14M${x + w - 16} ${y + 20}l-4 14`, C.white) : "") + line(`M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`) + rect(x - 6, y + h, w + 12, 8, C.paper);
const shelf = (x, y, w, rows, colors = [C.brick, C.teal, C.amber, "#3F6C8C", C.leaf]) => {
  let s = rect(x, y, w, rows * 44 + 8, C.wood);
  for (let r = 0; r < rows; r++) {
    s += rect(x + 7, y + 7 + r * 44, w - 14, 36, tone(C.wood, -0.35));
    for (let i = 0, px = x + 10; px < x + w - 20; i++) {
      const bw = 8 + ((i * 7 + r * 5) % 7);
      const h = 24 + ((i * 5 + r) % 9);
      s += rect(px, y + 43 + r * 44 - h, bw, h, colors[(i + r) % colors.length], 1, 'stroke-width="1.8"');
      px += bw + 1;
    }
  }
  return s;
};
const table = (x, y, w, c = C.wood) => rect(x, y, w, 12, c, 3) + rect(x + 10, y + 12, 9, 46, tone(c, -0.2)) + rect(x + w - 19, y + 12, 9, 46, tone(c, -0.2));
const lamp = (x, y, on) => line(`M${x} 0V${y}`) + path(`M${x - 22} ${y + 20}q4-22 22-22t22 22z`, C.teal) + circle(x, y + 22, 7, on ? C.lit : C.paper);
const town = (time, draw) => {
  const late = time === "night" || time === "evening";
  return sky(time) + skyline(late) + land(time) + draw(late) + weather(time);
};
const bank = (time, draw) => {
  const late = time === "night" || time === "evening";
  return sky(time) + skyline(late) + river(206, 92, time) + draw(late) + path("M0 300Q320 276 640 300V400H0z", GROUND[time], NO) + line("M0 300Q320 276 640 300") + weather(time);
};

const PLACE = {
  bridge: (t, { stage = 0, extra = 0 } = {}) => bank(t, () => bridgeArt(stage, { extra })),
  river: (t) => bank(t, () => prop("boat", 480, 262, 1.3) + [40, 96, 560, 610].map((x, i) => line(`M${x} 300q-4-30 ${i % 2 ? 6 : -6}-46`, "#4D7F3D", 4) + oval(x + (i % 2 ? 6 : -6), 250, 4, 10, "#8A5A34")).join("") + path("M228 270q10-24 34-20 20-10 36 8l6 12z", "#9AA0A0")),
  harbor: (t) => bank(t, (late) => { // the ferry Golondrina at her dock
    const hull = path("M236 250h262l-26 46H262z", C.navy) + rect(276, 206, 176, 44, C.paper, 4) + [0, 1, 2, 3, 4].map((i) => rect(288 + i * 32, 216, 20, 18, late ? C.lit : C.glass, 3)).join("") + rect(320, 170, 78, 36, C.amber, 4) + rect(332, 178, 54, 16, late ? C.lit : C.glass, 2) + rect(410, 168, 22, 38, C.brick, 2) + line("M236 262h254", C.amber, 4);
    return hull + rect(0, 262, 206, 14, C.wood) + [20, 90, 160].map((x) => rect(x, 276, 12, 34, tone(C.wood, -0.25))).join("") + line("M186 262V226M60 262V226M60 232q62 22 126 0", C.wood, 4);
  }),
  lighthouse: (t) => bank(t, (late) => (late ? path("M470 92 120 40v110z", C.lit, `opacity=".45" ${NO}`) : "") + path("M400 300q20-64 96-64t120 64z", "#9AA0A0") + path("M448 248 460 112h52l12 136z", C.paper) + path("M456 160h60l3 34h-66z", C.brick) + rect(452, 98, 68, 14, C.navy, 3) + rect(464, 66, 44, 32, late ? C.lit : C.glass) + path("M456 66 486 40l30 26z", C.brick) + rect(476, 220, 22, 28, C.navy, 8)),
  market: (t) => town(t, (late) => {
    const stall = (x, c, goods) => rect(x, 196, 8, 84, C.wood) + rect(x + 132, 196, 8, 84, C.wood) + rect(x - 4, 244, 148, 42, tone(C.wood, 0.15), 3) + Array.from({ length: 7 }, (_, i) => path(`M${x - 8 + i * 22.3} 168h22.3v26q-11 12-22.3 0z`, i % 2 ? C.white : c)).join("") + goods.map((p, i) => prop(p, x + 26 + i * 44, 248, 0.72)).join("");
    return homeAt(250, 262, { w: 4, d: 3, h: 3.2, lit: late }) + homeAt(400, 256, { w: 3.4, d: 3, h: 3.4, wall: "#D9E4D2", roof: "#3F6C8C", lit: late }) + stall(40, C.brick, ["bread", "apple", "basket"]) + stall(440, C.teal, ["fish", "flower", "apple"]) + line("M0 132Q160 168 320 138T640 132", INK, 2) + [60, 140, 220, 320, 410, 500, 580].map((x, i) => path(`M${x - 8} ${147 + (i % 3) * 3}h16l-8 16z`, [C.amber, C.teal, C.brick][i % 3], 'stroke-width="2"')).join("");
  }),
  bakery: (t) => town(t, (late) => homeAt(330, 290, { w: 5.4, d: 3.4, h: 2.7, wall: "#F2D6B3", roof: C.brick, lit: late, awning: C.brick }, 33) + `<g opacity=".7">${circle(250, 40, 9, C.white, NO)}${circle(264, 22, 13, C.white, NO)}</g>` + tree(90, 290, 1.1) + table(440, 258, 120) + prop("bread", 474, 260, 0.8) + prop("bread", 524, 260, 0.8)),
  plaza: (t) => town(t, (late) => homeAt(140, 272, { w: 4, d: 3, h: 3.6, wall: "#E9C9A6", roof: C.teal, lit: late }) + homeAt(520, 268, { w: 4, d: 3, h: 3.6, lit: late }) + oval(320, 276, 104, 24, C.stone) + oval(320, 268, 92, 18, C.river) + rect(310, 206, 20, 58, C.stone) + oval(320, 206, 36, 9, C.stone) + oval(320, 203, 28, 6, C.river) + line("M320 200v-22M320 180q-26-2-32 22M320 180q26-2 32 22", "#8CCBD8", 4)),
  park: (t) => sky(t) + land(t, 200, false) + tree(90, 270, 1.5) + tree(560, 262, 1.6) + tree(450, 226, 0.9) + tree(200, 226, 0.9) + path("M260 400Q350 300 330 226h-30Q300 300 120 400z", STREET[t], NO) + rect(372, 262, 110, 9, C.wood, 2) + rect(372, 240, 110, 9, C.wood, 2) + rect(384, 270, 8, 22, INK) + rect(462, 270, 8, 22, INK) + weather(t),
  garden: (t) => sky(t) + skyline(false) + land(t, 214, false) + [0, 1, 2].map((r) => { const y = 250 + r * 26; return path(`M${110 - r * 30} ${y}H${530 + r * 30}l8 18H${102 - r * 30}z`, "#8A5F3C") + Array.from({ length: 6 }, (_, i) => prop(["plant", "flower", "leaf"][(i + r) % 3], 150 - r * 22 + i * (68 + r * 9), y + 8, 0.62)).join(""); }).join("") + rect(528, 158, 84, 64, C.wood) + path("M518 160 570 126l52 34z", C.teal) + rect(556, 186, 26, 36, C.navy) + Array.from({ length: 9 }, (_, i) => rect(i * 26 + 8, 196, 12, 34, C.paper, 2, 'stroke-width="2"')).join("") + weather(t),
  school: (t) => town(t, (late) => homeAt(390, 292, { w: 8, d: 3.6, h: 3.4, wall: C.brick, flat: true, lit: late, door: C.amber }) + prop("flag", 268, 108, 1.2) + tree(60, 296, 1.2) + tree(590, 290, 1.1)),
  council: (t) => town(t, (late) => rect(170, 150, 300, 120, C.cream) + path("M152 150 320 78l168 72z", tone(C.stone, 0.25)) + circle(320, 124, 14, C.paper) + line("M320 124v-9M320 124h7") + [190, 246, 372, 428].map((x) => rect(x, 156, 22, 108, C.paper)).join("") + rect(296, 186, 48, 80, C.navy, 4) + rect(150, 264, 340, 12, C.stone) + rect(134, 276, 372, 12, C.stone) + (late ? rect(222, 180, 18, 30, C.lit) + rect(402, 180, 18, 30, C.lit) : "") + tree(76, 292, 1.2) + tree(570, 292, 1.2)),
  theater: (t) => rect(0, 0, 640, 400, "#5B2F33", 0, NO) + rect(70, 40, 500, 240, "#F0D7A6") + path("M70 40h90q-6 130-70 240H70zM570 40h-90q6 130 70 240h20z", C.brick) + Array.from({ length: 8 }, (_, i) => path(`M${70 + i * 62.5} 40h62.5v22q-31 24-62.5 0z`, C.brick)).join("") + rect(0, 280, 640, 120, "#B98450", 0, NO) + line("M0 280h640M0 320h640M0 360h640", "#8A5F3C") + [150, 320, 490].map((x) => circle(x, 278, 8, C.lit)).join("") + (t === "night" ? rect(0, 0, 640, 400, "#17324D", 0, `opacity=".15" ${NO}`) : ""),
  busstop: (t) => town(t, (late) => homeAt(190, 276, { w: 4.4, d: 3, h: 3.6, wall: "#D9E4D2", lit: late }) + rect(360, 176, 8, 108, INK) + rect(540, 176, 8, 108, INK) + rect(350, 164, 208, 14, C.teal, 4) + rect(370, 182, 168, 60, C.glass, 0, 'opacity=".75"') + rect(384, 256, 140, 9, C.wood, 2) + rect(596, 168, 6, 118, INK) + circle(599, 158, 20, C.amber) + rect(590, 151, 18, 12, C.paper, 2, 'stroke-width="2"')),
  rooftop: (t) => { const late = t === "night" || t === "evening"; return sky(t) + [[0, 90, 130], [80, 70, 80], [160, 110, 112], [300, 80, 70], [390, 100, 140], [500, 70, 96], [570, 80, 126]].map(([x, w, h], i) => { let s = rect(x, 270 - h, w, h, [C.cream, "#D9E4D2", "#E9C9A6", C.rose][i % 4]); for (let k = 0; k < 6; k++) s += rect(x + 12 + (k % 2) * 30, 282 - h + Math.floor(k / 2) * 28, 14, 15, late && k % 3 ? C.lit : C.glass, 1, 'stroke-width="1.8"'); return s; }).join("") + rect(0, 258, 640, 16, C.stone) + rect(0, 274, 640, 126, STREET[t], 0, NO) + line("M0 274h640") + prop("plant", 70, 300, 1.1) + prop("plant", 584, 300, 1.1) + weather(t); },
  radio: (t) => room("#CFE0E2", "#B98F62", win(44, 60, 120, 96, t) + rect(212, 52, 216, 108, C.navy, 8) + rect(224, 64, 192, 84, "#24566B", 4) + line("M236 106q10-30 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0", C.amber, 3.5) + table(180, 214, 290, C.wood) + rect(206, 182, 92, 32, "#51606E", 4) + [0, 1, 2, 3].map((i) => circle(220 + i * 20, 198, 5, [C.amber, C.teal, C.brick, C.leaf][i])).join("") + prop("microphone", 344, 216, 1.1) + prop("radio", 420, 216, 0.9) + lamp(540, 60, true) + shelf(506, 150, 100, 2), t === "night"),
  library: (t) => room("#E8D9BE", "#A9774A", shelf(24, 50, 150, 4) + shelf(466, 50, 150, 4) + win(236, 50, 168, 110, t) + table(222, 216, 196) + prop("book", 276, 218, 0.9) + prop("lantern", 366, 218, 0.8), t === "night"),
  museum: (t) => room("#DCE3DC", "#C9C2B2", [[60, "map"], [270, "boat"], [480, "shell"]].map(([x, p]) => rect(x, 56, 104, 92, C.amber) + rect(x + 10, 66, 84, 72, C.paper) + prop(p, x + 52, 134, 1.2)).join("") + [[110, "stone"], [530, "key"]].map(([x, p]) => rect(x - 34, 196, 68, 84, C.stone) + rect(x - 30, 140, 60, 56, C.glass, 2, 'opacity=".8"') + prop(p, x, 194, 0.85)).join(""), t === "night"),
  workshop: (t) => room("#D8C6A8", "#A9885F", rect(40, 44, 230, 120, "#B79A72") + prop("hammer", 84, 130, 1.1) + prop("key", 146, 126, 0.9) + prop("rope", 212, 132, 1) + win(330, 48, 110, 92, t) + prop("ladder", 560, 252, 4) + table(70, 206, 250) + prop("stone", 126, 208, 1) + prop("wheel", 206, 208, 1) + prop("bulb", 276, 208, 0.8) + lamp(296, 34, true), t === "night"),
  clinic: (t) => room("#DDEDEA", "#C6D6CF", win(52, 54, 124, 96, t) + rect(250, 56, 112, 92, C.paper, 4) + path("M298 74h16v20h20v16h-20v20h-16v-20h-20V94h20z", C.brick) + rect(420, 60, 170, 70, C.teal, 4) + prop("bandage", 462, 122, 0.9) + prop("cup", 540, 122, 0.8) + rect(404, 210, 196, 18, C.paper, 6) + rect(404, 228, 196, 14, C.teal) + rect(414, 242, 10, 34, INK) + rect(580, 242, 10, 34, INK) + table(80, 218, 130) + prop("notebook", 144, 220, 0.8), t === "night"),
  kitchen: (t) => room("#F4DEBE", "#C79E6E", win(70, 52, 130, 100, t) + rect(250, 46, 320, 58, C.teal, 4) + line("M356 46v58M464 46v58") + [302, 410, 518].map((x) => circle(x, 92, 3, C.amber)).join("") + rect(250, 186, 340, 18, C.paper, 3) + rect(258, 204, 324, 60, C.wood) + line("M366 204v60M474 204v60") + prop("soup", 310, 188, 1) + prop("bread", 400, 188, 0.9) + prop("plant", 540, 188, 0.9) + table(40, 224, 170, C.brick) + prop("cup", 96, 226, 0.7) + prop("apple", 150, 226, 0.7), t === "night"),
};

/** Things nobody carries: they stay on the ground even when someone's hands are free. */
const GROUND_ONLY = new Set(["dog", "cat", "cart", "ladder", "tree", "boat", "sign", "bird", "bee", "sun", "wheel", "rock"]);

/** The people in a panel: evenly spaced, adults a little behind, props on the ground between them. */
function stage({ cast, props = [] }, age) {
  const n = cast.length;
  const young = age === "k-1";
  const k = (young ? 1.3 : age === "2-3" ? 1.16 : age === "4-5" ? 1.06 : 1) * (n === 3 ? 0.94 : 1);
  const xs = n === 1 ? [320] : n === 2 ? [212, 428] : [140, 320, 500];
  const left = [...props];
  let people = "";
  cast.forEach(([who, pose], i) => {
    const i0 = pose === "hold" && who !== "tilo" ? left.findIndex((x) => !GROUND_ONLY.has(x)) : -1;
    const holds = i0 < 0 ? "" : left.splice(i0, 1)[0];
    const s = Math.min(k, 262 / heightOf(who, age));
    people += at(xs[i], 380, figure(who, pose, { age, holding: holds }), s);
  });
  const free = n === 1 ? [470, 170, 560] : n === 2 ? [320, 560, 84] : [230, 410, 585];
  const ground = left.map((p, i) => prop(p, free[i], 388, young ? 1.7 : 1.4)).join("");
  return people + ground;
}

/** One story panel as an SVG string. `city` carries the bridge stage so a panel at the bridge shows the season's bridge. */
export function panelArt(panel, age, city = {}, cls = "bc-art") {
  const time = panel.time || "day";
  return frame(640, 400, (PLACE[panel.at] || PLACE.plaza)(time, city) + stage(panel, age), cls);
}
export const placeArt = (place, time = "day", city = {}) => frame(640, 400, (PLACE[place] || PLACE.plaza)(time, city));
