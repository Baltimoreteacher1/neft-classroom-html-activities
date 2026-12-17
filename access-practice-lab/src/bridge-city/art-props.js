// Bridge City props, each drawn in a 48×48 box standing on y = 48. Names: names.js (PROPS).
import { C, INK, NO, circle, line, oval, path, rect, tone } from "./art-core.js";

const paperLines = (x, y, w, n, gap = 5) => Array.from({ length: n }, (_, i) => line(`M${x} ${y + i * gap}h${i === n - 1 ? w * 0.6 : w}`, "#8C98A4", 1.8)).join("");
const wheel = (x, y, r) => circle(x, y, r, "#5A6672") + circle(x, y, r * 0.35, C.paper);
const book = (c) => path("M6 14q9-5 18 0v28q-9-5-18 0z", c) + path("M42 14q-9-5-18 0v28q9-5 18 0z", tone(c, 0.25)) + line("M24 14v28");

const DRAW = {
  apple: () => path("M24 16c-10-7-18 2-15 14 2 9 8 16 15 13 7 3 13-4 15-13 3-12-5-21-15-14z", "#CF4B3C") + line("M24 16q0-7 4-10") + path("M28 9q7-5 11 0-5 6-11 0z", C.leaf),
  bag: () => path("M10 18h28l4 28H6z", C.teal) + line("M17 18q0-12 7-12t7 12") + rect(17, 27, 14, 9, C.amber, 2),
  ball: () => circle(24, 28, 18, C.amber) + path("M8 22q16 10 32 0M8 35q16-10 32 0", "none"),
  bandage: () => `<g transform="rotate(-35 24 26)">${rect(3, 17, 42, 18, "#EBC39B", 9)}${rect(16, 17, 16, 18, C.paper)}${circle(21, 23, 1.2, INK, NO)}${circle(27, 23, 1.2, INK, NO)}${circle(21, 29, 1.2, INK, NO)}${circle(27, 29, 1.2, INK, NO)}</g>`,
  basket: () => line("M10 26Q24-2 38 26") + path("M5 25h38l-5 21H10z", C.wood) + line("M8 32h32M9 39h29M17 25l2 21M31 25l-2 21", tone(C.wood, -0.35), 2),
  bee: () => oval(18, 14, 8, 10, C.glass) + oval(30, 14, 8, 10, C.glass) + oval(24, 28, 15, 11, C.amber) + line("M19 18v20M28 18v20", INK, 4) + circle(36, 25, 1.8, INK, NO),
  bell: () => path("M24 6c10 0 12 9 12 18l5 12H7l5-12C12 15 14 6 24 6z", C.amber) + circle(24, 41, 5, tone(C.amber, -0.3)) + line("M24 6V2"),
  bird: () => path("M6 28c0-13 12-17 20-14 6-7 16-3 15 5l6 3-7 3c-1 12-10 17-19 16C12 41 6 36 6 28z", "#5C93B8") + path("M14 28q9-6 15 1-7 8-15-1z", "#3F7397") + circle(34, 19, 1.8, INK, NO) + line("M20 41v6M26 41v6"),
  boat: () => path("M4 32h40l-7 13H11z", C.brick) + line("M22 32V4") + path("M22 6 38 27H22z", C.paper) + path("M22 12 10 27h12z", C.amber),
  book: () => book("#2F6F8F"),
  box: () => path("M6 18 24 10l18 8v20L24 47 6 38z", C.wood) + path("M6 18l18 8 18-8M24 26v21", "none"),
  bread: () => path("M4 30c0-12 9-18 20-18s20 6 20 18-4 14-20 14S4 42 4 30z", "#D99A4E") + line("M15 19l4 9M24 17l4 9M33 19l3 8", "#A8682B"),
  brick: () => rect(4, 20, 40, 24, C.brick, 2) + line("M4 32h40M18 20v12M31 32v12", tone(C.brick, -0.35), 2),
  bucket: () => line("M8 18Q24-4 40 18") + path("M7 18h34l-5 28H12z", "#7FA9BC") + oval(24, 18, 17, 5, C.river),
  bulb: () => path("M24 4c10 0 15 7 15 15 0 7-6 10-7 16H16c-1-6-7-9-7-16C9 11 14 4 24 4z", C.lit) + rect(17, 35, 14, 9, "#8C98A4", 2) + line("M20 22l4 4 4-4"),
  camera: () => rect(4, 14, 40, 28, "#51606E", 4) + rect(16, 8, 14, 7, "#51606E", 2) + circle(24, 28, 10, C.paper) + circle(24, 28, 5, C.river) + circle(38, 20, 2, C.amber, NO),
  cart: () => rect(5, 16, 34, 18, C.wood, 2) + line("M39 20l8-8") + wheel(13, 40, 7) + wheel(32, 40, 7) + line("M5 24h34", tone(C.wood, -0.35), 2),
  cat: () => path("M12 46c-3-12 2-20 11-20s15 8 13 20z", "#8B7B6B") + path("M13 10l6 5h9l6-5 1 15c-2 8-21 8-23 0z", "#8B7B6B") + circle(20, 20, 1.7, INK, NO) + circle(28, 20, 1.7, INK, NO) + line("M22 25h4M36 44q10-2 8-13"),
  chart: () => rect(4, 6, 40, 38, C.paper, 3) + rect(10, 27, 7, 12, C.teal) + rect(21, 19, 7, 20, C.amber) + rect(32, 12, 7, 27, C.brick),
  clock: () => circle(24, 26, 19, C.paper) + line("M24 14v12l8 5", INK, 3) + [0, 90, 180, 270].map((a) => `<g transform="rotate(${a} 24 26)">${line("M24 10v3")}</g>`).join(""),
  coat: () => path("M16 6h16l12 12-6 8-3-3v23H13V23l-3 3-6-8z", "#C8643C") + line("M24 10v36") + circle(28, 24, 1.6, C.paper, NO) + circle(28, 33, 1.6, C.paper, NO),
  cup: () => path("M8 14h26v20c0 8-5 12-13 12S8 42 8 34z", "#4E8FB5") + line("M34 20q11 0 9 9-2 7-9 6") + oval(21, 14, 13, 4, "#8A5A34"),
  dog: () => path("M8 46V31q0-8 9-8h13l3-11q3-6 10-4l4 8-3 4h-5l-2 26h-7V36H17v10z", "#D9A860") + path("M31 12q-5 1-5 10 5 2 7-4z", "#A8763B") + circle(40, 14, 1.8, INK, NO) + line("M8 32Q2 28 3 19"),
  drum: () => path("M6 18v20q18 10 36 0V18z", C.brick) + oval(24, 17, 18, 7, C.paper) + line("M6 22l9 18M15 25l9 18M33 25l-9 18M42 22l-9 18", C.amber, 2) + line("M12 4l12 12M38 3L27 15", C.wood, 3),
  fish: () => path("M4 28C12 12 28 14 35 26l9-9v22l-9-9C28 42 12 44 4 28z", "#6DB0C0") + circle(13, 25, 2, INK, NO) + line("M20 20q5 8 0 16"),
  flag: () => line("M10 4v43", INK, 3.5) + path("M10 6q12-5 16 1t16 0v19q-10 5-16 0t-16 0z", C.teal) + circle(27, 16, 5, C.amber),
  flower: () => line("M24 24v23", "#4D7F3D", 3.5) + path("M24 38q-11-1-12-9 11-1 12 9z", C.leaf) + [0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a} 24 16)">${oval(24, 8, 6, 7, "#E28A7C")}</g>`).join("") + circle(24, 16, 5, C.amber),
  hammer: () => `<g transform="rotate(-30 24 26)">${rect(21, 14, 6, 33, C.wood, 2)}${rect(9, 4, 30, 12, "#6A7682", 2)}</g>`,
  hat: () => path("M11 32q0-22 13-22t13 22z", C.amber) + oval(24, 33, 22, 6, C.amber) + path("M11 28q13 6 26 0v5q-13 6-26 0z", C.brick),
  key: () => circle(14, 18, 10, C.amber) + circle(14, 18, 4, C.paper) + path("M21 22l22 20-4 4-5-4-3 3-5-5-9-9z", C.amber),
  kite: () => path("M28 2 44 18 22 36 14 12z", C.brick) + path("M28 2 14 12l15 5z", C.amber) + line("M22 36q-8 2-6 7t-10 3"),
  ladder: () => `<g transform="rotate(8 24 24)">${line("M14 3v44M34 3v44", C.wood, 5)}${line("M14 12h20M14 22h20M14 32h20M14 41h20", C.wood, 4)}</g>`,
  lantern: () => line("M16 12Q24 0 32 12") + rect(12, 12, 24, 6, C.navy, 2) + rect(14, 18, 20, 22, C.lit) + path("M24 22q7 8 0 14-7-6 0-14z", "#E2803A") + rect(11, 40, 26, 6, C.navy, 2),
  leaf: () => path("M8 42C2 18 20 4 42 6c2 24-14 40-34 36z", C.leaf) + line("M8 42Q20 24 34 14M20 28v-9M20 28h9"),
  letter: () => rect(4, 12, 40, 28, C.paper, 2) + path("M4 13l20 16 20-16", "none") + circle(24, 29, 4, C.brick),
  magnifier: () => line("M30 30l13 14", C.wood, 7) + circle(20, 20, 15, C.glass) + line("M12 18q2-7 8-7", C.white, 3),
  map: () => path("M4 12l13-5 14 5 13-5v30l-13 5-14-5-13 5z", "#EFE0B8") + path("M17 7v30M31 12v30", "none") + path("M8 30q8-12 16-4t16-8", "none", `stroke="${C.river}" stroke-width="3.5"`) + line("M35 27l5 5M40 27l-5 5", "#C0392B", 3),
  microphone: () => rect(16, 3, 16, 26, "#6A7682", 8) + line("M10 20q0 15 14 15t14-15M24 35v9M15 45h18", INK, 3) + line("M17 12h14M17 19h14", C.paper, 2),
  notebook: () => rect(9, 5, 32, 40, C.teal, 3) + rect(15, 11, 21, 12, C.paper, 1) + line("M6 12h7M6 20h7M6 28h7M6 36h7"),
  paint: () => path("M24 8c14 0 21 8 20 17-1 7-8 6-12 6-6 0-3 6-6 10-3 5-22 3-22-14C4 15 12 8 24 8z", C.cream) + circle(15, 20, 4, C.brick) + circle(26, 15, 4, C.teal) + circle(36, 21, 4, C.amber) + circle(13, 31, 4, C.leaf),
  phone: () => rect(13, 3, 22, 43, C.navy, 4) + rect(16, 9, 16, 28, C.glass) + circle(24, 41, 1.8, C.paper, NO),
  plant: () => path("M12 30h24l-4 17H16z", C.brick) + line("M24 30V14") + path("M24 20Q10 20 9 6q15 0 15 14z", C.leaf) + path("M24 16Q37 16 39 4 25 3 24 16z", tone(C.leaf, 0.2)),
  radio: () => rect(4, 16, 40, 28, C.brick, 4) + circle(16, 30, 8, C.paper) + rect(28, 22, 12, 6, C.lit) + circle(31, 36, 2.6, C.paper) + circle(38, 36, 2.6, C.paper) + line("M34 16 42 2"),
  rock: () => path("M4 44Q2 28 14 22q8-8 18-2 14 4 12 24z", "#9AA0A0") + line("M16 30l8-4M28 36l8-2"),
  rope: () => oval(24, 34, 19, 10, C.cream) + oval(24, 28, 19, 10, C.cream) + oval(24, 22, 19, 10, C.cream) + oval(24, 22, 8, 4, tone(C.cream, -0.4)) + line("M42 34q6 4 2 10"),
  scarf: () => path("M8 8q16 10 32 0v9q-16 10-32 0z", C.amber) + path("M28 18h10v26H26z", C.amber) + line("M27 34h11M27 39h11", C.brick, 3),
  seed: () => path("M24 8c11 10 13 22 0 34C11 30 13 18 24 8z", "#A8763B") + line("M24 16v16", C.cream, 2.5),
  shell: () => path("M24 42 5 24Q6 8 24 8t19 16z", "#EDBFA6") + line("M24 42V10M24 42 13 13M24 42l11-29M24 42 7 20M24 42l17-22", tone("#EDBFA6", -0.35), 2) + path("M18 40h12v6H18z", "#EDBFA6"),
  shoe: () => path("M8 8h16v18l16 8q6 3 4 10H8z", C.amber) + rect(6, 41, 40, 5, INK, 2) + line("M12 15h12", tone(C.amber, -0.3)),
  sign: () => line("M24 24v23", C.wood, 6) + path("M4 6h33l8 10-8 10H4z", C.paper) + paperLines(10, 13, 20, 2, 6),
  soup: () => path("M4 24h40q-2 20-20 20T4 24z", "#4E8FB5") + oval(24, 24, 20, 5, "#E39A4A") + line("M16 14q-4-5 0-9M25 14q-4-5 0-9M34 14q-4-5 0-9", "#8C98A4"),
  star: () => path("M24 4l6 13 14 2-10 10 3 14-13-7-13 7 3-14L4 19l14-2z", C.amber),
  stone: () => path("M5 18 14 8h22l8 8-2 24-8 6H10L4 38z", C.stone) + path("M5 18h31l8-2M36 18l-2 28", "none") + line("M11 27h18M11 34h12", "#7C786C", 2),
  sun: () => [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<g transform="rotate(${a} 24 25)">${line("M24 4v7", C.amber, 4)}</g>`).join("") + circle(24, 25, 11, C.amber),
  ticket: () => path("M4 14h40v7q-5 4 0 8v7H4v-7q5-4 0-8z", C.amber) + line("M31 14v22", INK, 2, 'stroke-dasharray="3 5"') + paperLines(11, 21, 14, 2, 7),
  tree: () => rect(20, 32, 8, 15, C.wood) + circle(24, 18, 15, C.leaf) + circle(13, 25, 8, tone(C.leaf, -0.1)) + circle(35, 25, 8, tone(C.leaf, 0.15)),
  umbrella: () => path("M3 25Q6 5 24 5t21 20q-5-5-10 0-6-5-11 0-6-5-11 0-5-5-10 0z", C.teal) + line("M24 5V2M24 22v18q0 6-6 6t-5-5", INK, 3),
  wheel: () => circle(24, 26, 20, C.wood) + circle(24, 26, 14, C.paper) + [0, 45, 90, 135].map((a) => `<g transform="rotate(${a} 24 26)">${line("M24 12v28", C.wood, 4)}</g>`).join("") + circle(24, 26, 4, C.navy),
};

export const propSVG = (name) => (DRAW[name] ? DRAW[name]() : "");
export const hasProp = (name) => Object.hasOwn(DRAW, name);
/** A prop as its own small picture. */
export const propPicture = (name, cls = "bc-prop") =>
  `<svg class="${cls}" viewBox="-2 -2 52 52" aria-hidden="true" focusable="false"><g stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${propSVG(name)}</g></svg>`;
