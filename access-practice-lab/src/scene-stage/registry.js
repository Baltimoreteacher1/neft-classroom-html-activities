// Activities with a scene layer (content/scene-stages.json). This list is the only part of the Scene Stage that the
// activity page loads up front; tools/validate-access-lab.mjs fails when it and the JSON disagree.
export const SCENE_IDS = new Set([
  "g35-l-a-classroom-place",
  "g35-l-b-town-map",
  "g35-l2-b-map-directions",
  "g35-r-a-plant-parts",
  "g35-r-a-park",
  "g35-s-b-map-directions",
  "g35-s-c-new-playground",
  "g35-w-a-park-scene",
  "g35-w-a-sandwich-steps",
  "v7-list-a-labsteps",
  "classroom-directions-b",
  "68c-l-water-treatment-order",
  "68c-r-paper-journey-order",
  "68c-s-water-filter-explain",
  "sv5-describe-classroom-emoji",
  "v3-w-a-1",
]);
export const hasScene = (id) => SCENE_IDS.has(id);
