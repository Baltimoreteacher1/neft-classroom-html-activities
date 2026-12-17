// The city map behind the Path screen: river, road, four districts and the bridge of the season. Decorative; every place on
// it is also a link with words (screens.js). K–1 gets five big landmarks, the older bands a wider, busier city.
import { C, INK, NO, at, circle, frame, house, iso, line, oval, path, rect, tone, tree } from "./art-core.js";
import { foxArt } from "./art-cast.js";
import { propSVG } from "./art-props.js";
import { bridgeArt } from "./art-places.js";

const home = (px, py, o, u) => {
  const { w = 3, d = 3 } = o;
  return house(iso(px - (w - d) * 0.866 * u, py - (w + d) * 0.5 * u, u), { x: 0, y: 0, ...o });
};
const LIGHT = { day: ["#D3E5B9", "#BFE0EA", "#EADFC8"], morning: ["#DFE3B4", "#F6DDC4", "#F0E0C6"], evening: ["#CDC08F", "#F0BE8C", "#E2C79C"], night: ["#3E5F5B", "#1C3550", "#71808A"], rain: ["#AFC2A6", "#B4C4CB", "#C6C7BD"], snow: ["#EFF3F0", "#DCE8EE", "#F6F6F3"] };

/** Where each district stands, in percent of the picture: the links sit on these points on wide screens. */
export const SPOTS = { Listening: [17, 30], Reading: [80, 27], Speaking: [20, 79], Writing: [81, 78] };

/** District decoration spots (percent-free picture units), one beside each district, in SPOTS order. */
const DISTRICT_SPOTS = { Listening: [112, 126], Reading: [706, 112], Speaking: [112, 408], Writing: [704, 404] };
/** Weather drawn over the city. Still pictures: the drift is CSS and stops under reduced or calm motion. */
const weatherLayer = (kind) =>
  kind === "rain"
    ? `<g class="bc-weather" opacity=".5">${Array.from({ length: 40 }, (_, i) => line(`M${(i * 131) % 960} ${(i * 67) % 540}l-5 15`, C.white, 2.5)).join("")}</g>`
    : kind === "snow"
      ? `<g class="bc-weather">${Array.from({ length: 46 }, (_, i) => circle((i * 137) % 960, (i * 83) % 550, 2 + (i % 3), C.white, NO)).join("")}</g>`
      : kind === "mist"
        ? `<g class="bc-weather" opacity=".42">${rect(0, 150, 960, 70, C.white, 0, NO)}${rect(0, 300, 960, 90, C.white, 0, NO)}${rect(0, 440, 960, 70, C.white, 0, NO)}</g>`
        : "";

export function cityMap(band, { time = "day", weather = "clear", districts = {}, stage = 0, extra = 0, items = [], decor = "" } = {}) {
  const [grass, air, road] = LIGHT[time] || LIGHT.day;
  const lit = time === "night" || time === "evening";
  const u = band === "k-1" ? 24 : band === "2-3" ? 21 : band === "4-5" ? 19 : 17;
  const water = time === "night" ? "#2F6E84" : time === "snow" ? "#9CC9D4" : C.river;
  let s = rect(0, 0, 960, 560, grass, 0, NO) + rect(0, 0, 960, 54, air, 0, NO) + path("M0 54q120-20 240 0t240 0 240 0 240 0V80H0z", tone(grass, -0.08), NO);
  s += path("M392 62C430 170 372 260 400 350S360 490 392 560H572C540 480 600 440 566 350S596 170 560 62z", water);
  s += [[440, 110], [500, 170], [446, 400], [500, 450], [430, 520]].map(([x, y]) => line(`M${x} ${y}q10-6 20 0t20 0`, C.white, 2.5, 'opacity=".7" class="bc-water"')).join("");
  // Two banks, each with its own road. Only the bridge joins them, so a broken bridge is a broken road.
  const way = "M190 180C300 190 250 262 384 264M200 474C320 462 250 290 384 264M790 180C680 190 720 262 584 264M786 474C660 462 720 290 584 264";
  s += line(way, tone(road, -0.3), 34) + line(way, road, 28) + line(way, C.white, 2.5, 'stroke-dasharray="2 14"');
  // The districts
  s += home(170, 170, { w: 3.4, d: 2.8, h: 2.6, wall: "#CFE6E2", roof: C.teal, lit }, u) + line(`M${214} 108V52M202 66h24M206 78h16`, INK, 4) + circle(214, 48, 6, C.brick) + line("M228 40q12 8 0 18M238 32q20 16 0 34", C.teal, 3);
  s += home(770, 168, { w: 4.2, d: 2.8, h: 3.4, wall: C.cream, roof: "#3F6C8C", lit }, u) + at(818, 108, propSVG("magnifier"), 1.05);
  s += home(190, 462, { w: 3, d: 3, h: 2.4, wall: "#F0D3D0", roof: C.brick, lit, awning: C.brick }, u) + path("M226 366h56q8 0 8 8v22q0 8-8 8h-30l-12 12v-12h-14q-8 0-8-8v-22q0-8 8-8z", C.white) + circle(242, 386, 3.4, INK, NO) + circle(254, 386, 3.4, INK, NO) + circle(266, 386, 3.4, INK, NO);
  s += home(776, 462, { w: 3.8, d: 3, h: 2.8, wall: "#F6E2BE", roof: "#B9772F", lit }, u) + at(826, 386, propSVG("notebook"), 1);
  if (band !== "k-1") s += home(330, 128, { w: 2, d: 2, h: 2, wall: "#D9E4D2", roof: C.brick, lit }, u) + home(640, 126, { w: 2.2, d: 2, h: 2.4, wall: C.cream, roof: C.teal, lit }, u);
  if (band === "4-5" || band === "6-8") s += home(330, 540, { w: 2, d: 2, h: 2.2, wall: "#E9C9A6", roof: "#3F6C8C", lit }, u) + home(640, 544, { w: 2.2, d: 2, h: 2, wall: "#D9E4D2", roof: C.brick, lit }, u);
  if (band === "6-8") s += line("M904 250V120M890 250l14-60 14 60M894 226h20M898 200h12", INK, 3.5) + circle(904, 114, 6, C.brick);
  if (band === "2-3" || band === "4-5") s += at(452, 404, propSVG("boat"), 1.3);
  s += [[60, 210], [930, 200], [40, 520], [920, 530], [340, 190], [628, 194], [360, 430], [612, 436]].map(([x, y], i) => tree(x, y, 0.62 + (i % 3) * 0.1)).join("");
  s += bridgeArt(stage, { x: 384, y: 318, w: 200 });
  s += Array.from({ length: Math.min(extra, 10) }, (_, i) => at(300 + (i % 5) * 24, 306 + Math.floor(i / 5) * 18, propSVG("stone"), 0.46)).join("");
  s += items.slice(0, 8).map((p, i) => at([86, 250, 700, 862, 92, 268, 690, 872][i], [186, 182, 178, 190, 478, 484, 486, 480][i], propSVG(p), 0.72)).join("");
  if (decor) s += [[306, 196], [650, 200], [306, 470], [660, 474]].map(([x, y]) => at(x, y, propSVG(decor), 0.7)).join("");
  if (time === "rain" || time === "snow") s += weatherLayer(time);
  s += Object.entries(districts).map(([d, p]) => (DISTRICT_SPOTS[d] ? at(DISTRICT_SPOTS[d][0], DISTRICT_SPOTS[d][1], propSVG(p), 0.8) : "")).join("");
  if (weather !== time) s += weatherLayer(weather);
  s += at(346, 262, foxArt("cheer", 74));
  return frame(960, 560, s, "bc-map-art");
}

/** The learner's own place: a stall with shelves that fill with what their work earned. */
export function placeScene(items, { time = "day" } = {}) {
  const lit = time === "night" || time === "evening";
  let s = rect(0, 0, 800, 420, lit ? "#2E5069" : "#CDE9F0", 0, NO) + rect(0, 300, 800, 120, "#E9DDC5", 0, NO) + line("M0 300h800");
  s += rect(90, 70, 620, 262, "#F3E3C3") + rect(90, 70, 620, 14, C.wood) + Array.from({ length: 14 }, (_, i) => path(`M${76 + i * 46.3} 44h46.3v36q-23 18-46.3 0z`, i % 2 ? C.white : C.teal)).join("");
  for (const y of [172, 252, 328]) s += rect(106, y, 588, 10, C.wood, 2);
  items.slice(0, 27).forEach((p, i) => (s += at(122 + (i % 9) * 63.5, 124 + Math.floor(i / 9) * (i >= 18 ? 78 : 80), propSVG(p), 1)));
  s += oval(400, 404, 300, 10, "#17324D", `opacity=".1" ${NO}`) + at(738, 396, foxArt("idle", 92));
  return frame(800, 420, s, "bc-place-art");
}
