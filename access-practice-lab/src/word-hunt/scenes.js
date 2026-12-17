// Home Word Hunt · picture-hunt rooms. One flat SVG room per mission (viewBox 0 0 800 500). Each placement puts an
// object from objects.js at (x, y) with scale s (its box is 100*s units square) and says where it is, so the button
// over it has a name a screen-reader user can use ("Something on the counter") before the word is found.
import { OBJECTS } from "./objects.js";

export const SCENE_W = 800;
export const SCENE_H = 500;

const r = (x, y, w, h, f, rx = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"/>`;
const room = (wall, floor, floorY) =>
  r(0, 0, 800, floorY, wall) +
  r(0, floorY, 800, 500 - floorY, floor) +
  r(0, floorY - 6, 800, 6, "rgba(20,30,45,.08)");
const shelf = (x, y, w) =>
  r(x, y, w, 10, "#8f6140", 3) +
  r(x + 8, y + 10, 8, 18, "#7a5236") +
  r(x + w - 16, y + 10, 8, 18, "#7a5236");
const table = (x, y, w, floorY, top = "#b98457") =>
  r(x, y, w, 16, top, 4) +
  r(x + 14, y + 16, 12, floorY - y - 16, "#8f6140") +
  r(x + w - 26, y + 16, 12, floorY - y - 16, "#8f6140");
const windowPane = (x, y, w, h) =>
  r(x, y, w, h, "#ffffff", 6) +
  r(x + 8, y + 8, w - 16, h - 16, "#bfe0ee", 3) +
  r(x + w / 2 - 3, y + 8, 6, h - 16, "#ffffff") +
  r(x + 8, y + h / 2 - 3, w - 16, 6, "#ffffff");

const at = (id, x, y, s, whereEn, whereEs) => ({ id, x, y, s, whereEn, whereEs });

export const SCENES = {
  kitchen: {
    bg:
      room("#f5efe3", "#e4d5bd", 410) +
      windowPane(50, 20, 150, 110) +
      shelf(330, 150, 440) +
      r(290, 300, 500, 110, "#0f766e", 6) +
      r(290, 300, 500, 16, "#3fa79a", 4) +
      r(560, 330, 4, 60, "#0b5f58"),
    items: [
      at("refrigerator", 30, 160, 2.6, "by the wall", "junto a la pared"),
      at("banana", 345, 58, 1, "on the shelf, first", "en el estante, primero"),
      at("apple", 495, 58, 1, "on the shelf, in the middle", "en el estante, en el medio"),
      at("orange", 645, 58, 1, "on the shelf, last", "en el estante, al final"),
      at("cup", 300, 208, 1, "on the counter, first", "en el mostrador, primero"),
      at("bowl", 420, 208, 1, "on the counter, second", "en el mostrador, segundo"),
      at("bottle", 540, 208, 1, "on the counter, third", "en el mostrador, tercero"),
      at("spoon", 660, 208, 1, "on the counter, last", "en el mostrador, al final"),
    ],
  },
  bedroom: {
    bg:
      room("#e8eef6", "#c9b291", 412) +
      windowPane(60, 40, 140, 110) +
      shelf(470, 150, 310) +
      table(470, 300, 310, 412),
    items: [
      at("bed", 20, 210, 2.2, "against the wall", "contra la pared"),
      at("teddy-bear", 255, 311, 1.1, "on the floor", "en el piso"),
      at("clock", 480, 50, 1, "on the shelf, first", "en el estante, primero"),
      at("book", 580, 58, 1, "on the shelf, in the middle", "en el estante, en el medio"),
      at("potted-plant", 680, 58, 1, "on the shelf, last", "en el estante, al final"),
      at("laptop", 490, 208, 1, "on the desk, first", "en el escritorio, primero"),
      at("cell-phone", 650, 208, 1, "on the desk, last", "en el escritorio, al final"),
      at("suitcase", 575, 318, 1, "under the desk", "debajo del escritorio"),
    ],
  },
  classroom: {
    bg:
      room("#f3efe6", "#cfd8e3", 420) +
      r(110, 50, 220, 150, "#ffffff", 6) +
      r(118, 58, 204, 134, "#e6f2ef", 3) +
      `<text x="140" y="110" font-family="Inter, sans-serif" font-size="26" fill="#0f766e">A b c</text>` +
      shelf(470, 150, 320) +
      table(420, 300, 370, 420),
    items: [
      at("clock", 355, 30, 1, "on the wall", "en la pared"),
      at("book", 490, 58, 1, "on the shelf, first", "en el estante, primero"),
      at("scissors", 640, 58, 1, "on the shelf, last", "en el estante, al final"),
      at("laptop", 425, 208, 1, "on the table, first", "en la mesa, primero"),
      at("keyboard", 545, 208, 1, "on the table, in the middle", "en la mesa, en el medio"),
      at("mouse", 665, 208, 1, "on the table, last", "en la mesa, al final"),
      at("chair", 110, 273, 1.6, "on the floor, by the board", "en el piso, junto al pizarrón"),
      at("potted-plant", 285, 300, 1.3, "on the floor, in the corner", "en el piso, en la esquina"),
    ],
  },
  backpack: {
    bg: room("#fdf2e4", "#d8c3a5", 430) + shelf(230, 170, 560) + table(230, 330, 560, 430),
    items: [
      at("backpack", 20, 255, 1.9, "on the floor", "en el piso"),
      at("umbrella", 240, 78, 1, "on the shelf, first", "en el estante, primero"),
      at("bottle", 375, 78, 1, "on the shelf, second", "en el estante, segundo"),
      at("apple", 510, 78, 1, "on the shelf, third", "en el estante, tercero"),
      at("cell-phone", 645, 78, 1, "on the shelf, last", "en el estante, al final"),
      at("book", 260, 238, 1, "on the table, first", "en la mesa, primero"),
      at("scissors", 430, 238, 1, "on the table, in the middle", "en la mesa, en el medio"),
      at("sandwich", 600, 238, 1, "on the table, last", "en la mesa, al final"),
    ],
  },
  outside: {
    bg:
      r(0, 0, 800, 300, "#bfe0ee") +
      `<circle cx="720" cy="60" r="34" fill="#f3cd6f"/>` +
      r(0, 300, 800, 200, "#7fb069") +
      r(0, 380, 800, 80, "#64748b") +
      r(0, 416, 800, 6, "#f3cd6f") +
      r(290, 90, 30, 220, "#7a5236") +
      `<circle cx="305" cy="90" r="70" fill="#4f8f5b"/><circle cx="335" cy="110" r="46" fill="#356f45"/>`,
    items: [
      at("bird", 330, 36, 0.9, "in the tree", "en el árbol"),
      at("bench", 30, 180, 1.4, "on the grass, far left", "en el pasto, a la izquierda"),
      at("bicycle", 190, 212, 1.1, "next to the bench", "junto a la banca"),
      at("dog", 455, 215, 1, "on the grass, in the middle", "en el pasto, en el medio"),
      at("traffic-light", 600, 112, 2, "by the street", "junto a la calle"),
      at("car", 70, 331, 1.4, "on the street, left", "en la calle, a la izquierda"),
      at("bus", 320, 294, 1.8, "on the street, in the middle", "en la calle, en el medio"),
      at("cat", 650, 395, 1, "on the sidewalk", "en la acera"),
    ],
  },
  free: {
    bg:
      room("#efe9f3", "#c9b291", 450) +
      windowPane(560, 30, 170, 100) +
      table(320, 360, 190, 450, "#8f6140") +
      r(520, 335, 200, 20, "#7a5236", 4),
    items: [
      at("couch", 15, 240, 2.2, "against the wall", "contra la pared"),
      at("clock", 330, 40, 1, "on the wall", "en la pared"),
      at("tv", 525, 160, 1.9, "on the TV stand", "sobre el mueble"),
      at("remote", 325, 277, 0.9, "on the low table, left", "en la mesita, a la izquierda"),
      at("vase", 420, 277, 0.9, "on the low table, right", "en la mesita, a la derecha"),
      at("sports-ball", 245, 380, 0.8, "on the floor, by the couch", "en el piso, junto al sofá"),
      at("cat", 560, 352, 1.05, "on the floor, by the TV", "en el piso, junto a la tele"),
      at("potted-plant", 670, 300, 1.3, "in the corner", "en la esquina"),
    ],
  },
};

/** The room's picture (decorative: the buttons laid over it carry the names). */
export function sceneSVG(missionId) {
  const scene = SCENES[missionId];
  if (!scene) return "";
  const objects = scene.items
    .map(
      (it) =>
        `<g transform="translate(${it.x} ${it.y}) scale(${it.s})">${OBJECTS[it.id]?.() || ""}</g>`,
    )
    .join("");
  return `<svg class="wh-scene-art" viewBox="0 0 ${SCENE_W} ${SCENE_H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${scene.bg}${objects}</svg>`;
}

/** Where to lay a button over each object, in percent of the picture. */
export function hotspot(item) {
  const size = 100 * item.s;
  return {
    left: (item.x / SCENE_W) * 100,
    top: (item.y / SCENE_H) * 100,
    width: (size / SCENE_W) * 100,
    height: (size / SCENE_H) * 100,
  };
}
