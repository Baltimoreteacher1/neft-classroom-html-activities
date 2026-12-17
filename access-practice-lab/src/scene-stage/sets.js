// Which module draws which set. Each group loads only when a scene uses it.
export const SETS = {
  classroom35: () => import("./art/rooms.js"),
  classroom68: () => import("./art/rooms.js"),
  park: () => import("./art/outside.js"),
  parkStory: () => import("./art/outside.js"),
  plant: () => import("./art/outside.js"),
  sandwich: () => import("./art/works.js"),
  notebook: () => import("./art/works.js"),
  filter: () => import("./art/works.js"),
  treatment: () => import("./art/works.js"),
  town: () => import("./art/maps.js"),
  maple: () => import("./art/maps.js"),
  town2: () => import("./art/maps.js"),
  lots: () => import("./art/maps.js"),
  grid: () => import("./art/maps.js"),
  paper: () => import("./art/maps.js"),
};
export const loadSet = async (id) => (await SETS[id]()).default[id];
