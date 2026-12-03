// Deterministic camera and bookmark state for the simulation engine's authored 2.5D scenes.
// Coordinates are normalized to the scene's 0..1 canvas; rendering and hotspot lists stay in the caller.
// This module is deliberately DOM- and renderer-free so saved views work with SVG and accessible HTML alike.

export const VIEW_SCHEMA = "lp-view/1";
export const DEFAULT_SCENE_SIZE = Object.freeze({ width: 640, height: 400 });
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const finite = (n, fallback) => (Number.isFinite(n) ? n : fallback);
const round = (n) => Math.round(n * 1000) / 1000;
const sceneName = (scene) => (typeof scene === "string" ? scene.trim() : "");

function boundedCenter(center, zoom) {
  const half = 0.5 / zoom;
  return {
    x: round(clamp(finite(center?.x, 0.5), half, 1 - half)),
    y: round(clamp(finite(center?.y, 0.5), half, 1 - half)),
  };
}

/** Make a serializable camera state for one scene. Center coordinates are normalized scene coordinates. */
export function createViewState(scene, { center, zoom } = {}) {
  const id = sceneName(scene);
  if (!id) throw new TypeError("A view state requires a scene id.");
  const scale = round(clamp(finite(zoom, MIN_ZOOM), MIN_ZOOM, MAX_ZOOM));
  return {
    schema: VIEW_SCHEMA,
    scene: id,
    center: boundedCenter(center, scale),
    zoom: scale,
  };
}

/** Restore only a matching schema and scene; otherwise start at the overview without throwing. */
export function restoreViewState(scene, saved) {
  const id = sceneName(scene);
  if (!id) throw new TypeError("A view state requires a scene id.");
  if (!saved || saved.schema !== VIEW_SCHEMA || saved.scene !== id) return createViewState(id);
  return createViewState(id, saved);
}

/** Move the camera by normalized scene-space deltas (positive x/y move the camera right/down). */
export function panView(view, delta = {}) {
  const current = restoreViewState(view?.scene, view);
  return createViewState(current.scene, {
    zoom: current.zoom,
    center: {
      x: current.center.x + finite(delta.x, 0),
      y: current.center.y + finite(delta.y, 0),
    },
  });
}

/** Change zoom while keeping the normalized scene point under `anchor` in the same viewport position. */
export function zoomAt(view, zoom, anchor = { x: 0.5, y: 0.5 }) {
  const current = restoreViewState(view?.scene, view);
  const scale = round(clamp(finite(zoom, current.zoom), MIN_ZOOM, MAX_ZOOM));
  const focus = {
    x: clamp(finite(anchor?.x, 0.5), 0, 1),
    y: clamp(finite(anchor?.y, 0.5), 0, 1),
  };
  const world = {
    x: current.center.x + (focus.x - 0.5) / current.zoom,
    y: current.center.y + (focus.y - 0.5) / current.zoom,
  };
  return createViewState(current.scene, {
    zoom: scale,
    center: {
      x: world.x - (focus.x - 0.5) / scale,
      y: world.y - (focus.y - 0.5) / scale,
    },
  });
}

/** Interpolate two views of the same scene; zoom follows a multiplicative (dolly-like) curve. */
export function interpolateView(fromView, toView, progress) {
  const from = restoreViewState(fromView?.scene, fromView);
  const to = restoreViewState(toView?.scene, toView);
  if (from.scene !== to.scene) throw new TypeError("Camera views must belong to the same scene.");
  const t = clamp(finite(progress, 0), 0, 1);
  const mix = (a, b) => a + (b - a) * t;
  const zoom = Math.exp(mix(Math.log(from.zoom), Math.log(to.zoom)));
  return createViewState(from.scene, {
    center: { x: mix(from.center.x, to.center.x), y: mix(from.center.y, to.center.y) },
    zoom,
  });
}

/** Project a normalized scene point into normalized viewport coordinates. Offscreen points stay offscreen. */
export function projectPoint(view, point) {
  const current = restoreViewState(view?.scene, view);
  return {
    x: round(0.5 + (finite(point?.x, 0.5) - current.center.x) * current.zoom),
    y: round(0.5 + (finite(point?.y, 0.5) - current.center.y) * current.zoom),
  };
}

/** Return an SVG viewBox for this camera and scene dimensions. */
export function svgViewBox(view, size = DEFAULT_SCENE_SIZE) {
  const current = restoreViewState(view?.scene, view);
  const width = finite(size?.width, DEFAULT_SCENE_SIZE.width);
  const height = finite(size?.height, DEFAULT_SCENE_SIZE.height);
  if (width <= 0 || height <= 0) throw new RangeError("Scene dimensions must be positive.");
  const w = width / current.zoom;
  const h = height / current.zoom;
  const x = current.center.x * width - w / 2;
  const y = current.center.y * height - h / 2;
  return [x, y, w, h].map(round).join(" ");
}

/** Capture a named camera bookmark without any renderer-specific data. */
export function createCameraBookmark({ id, label, view } = {}) {
  const key = typeof id === "string" ? id.trim() : "";
  const name = typeof label === "string" ? label.trim() : "";
  const current = restoreViewState(view?.scene, view);
  if (!key || !name) throw new TypeError("A camera bookmark requires an id and label.");
  return {
    schema: "lp-bookmark/1",
    id: key,
    label: name.slice(0, 120),
    scene: current.scene,
    view: current,
  };
}

/** Restore a bookmark only for its source scene; return null when it belongs elsewhere or is malformed. */
export function restoreCameraBookmark(scene, bookmark) {
  const id = sceneName(scene);
  if (
    !id ||
    bookmark?.schema !== "lp-bookmark/1" ||
    bookmark.scene !== id ||
    typeof bookmark.id !== "string" ||
    typeof bookmark.label !== "string" ||
    bookmark.view?.scene !== id
  ) {
    return null;
  }
  return restoreViewState(id, bookmark.view);
}
