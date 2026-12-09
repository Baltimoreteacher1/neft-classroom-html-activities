// Story Path stage for Story Creator (rive/story-path/, contract rive/story-path/contract.json). The view renders
// [data-sp-stage] around an HTML fallback that already carries the meaning; the shared kept stage (views/rive-keep.js)
// survives the Lab's full re-render on every action. The game decides everything: values come from pathValues(s),
// stationDone / reset fire only when the game's own count of finished panels changes.
import { createKeptStage } from "../views/rive-keep.js";
import { pathTriggers, pathValues } from "./story-creator-rive.js";

const stage = createKeptStage("story-path", { slot: "[data-sp-stage]", fallback: "[data-sp-fallback]" });
let prev = null; // { seed, values } from the last render

/** After each render of the build phase: mount or re-attach the stage, write the values, fire a real completion. */
export function mountStoryPath(root, s) {
  if (!root.querySelector("[data-sp-stage]")) return disposeStoryPath();
  const values = pathValues(s);
  stage.mount(root, s.seed, values);
  const before = prev && prev.seed === s.seed ? prev.values : null;
  stage.fire(...pathTriggers(before, values));
  prev = { seed: s.seed, values };
}

export function disposeStoryPath() {
  stage.dispose();
  prev = null;
}
