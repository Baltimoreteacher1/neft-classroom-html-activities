// Forge Run's course, in the game's 960 x 540 rule coordinates. The rules (game.js), the 3D arena
// and the flat fallback all read it from here.
export const FLOOR = 462;
export const HERO_W = 34;
export const HERO_H = 46;
export const HOME_X = 72;
export const PLATFORMS = [
  [205, 388, 145],
  [432, 330, 160],
  [680, 395, 145],
];
export const CRYSTALS = [268, 505, 726];
export const CRYSTAL_Y = [350, 292, 358];
export const GATE = { x: 798, width: 122, height: 264 };

/** Rule pixels per 3D world unit, the same on both axes so nothing is stretched. */
export const PX = 48;
export const worldX = (x) => (x - 480) / PX;
export const worldY = (y) => (FLOOR - y) / PX;
