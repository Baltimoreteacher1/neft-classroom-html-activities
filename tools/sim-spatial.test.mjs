import assert from "node:assert/strict";
import test from "node:test";
import {
  createCameraBookmark,
  createViewState,
  interpolateView,
  panView,
  projectPoint,
  restoreCameraBookmark,
  restoreViewState,
  svgViewBox,
  zoomAt,
} from "../access-practice-lab/src/sim/spatial.js";

test("view state is versioned, clamped, and JSON-safe", () => {
  const view = createViewState("gallery", { center: { x: 9, y: -2 }, zoom: 99 });
  assert.deepEqual(view, {
    schema: "lp-view/1",
    scene: "gallery",
    center: { x: 0.875, y: 0.125 },
    zoom: 4,
  });
  assert.deepEqual(JSON.parse(JSON.stringify(view)), view);
});

test("pan clamps at the visible scene bounds", () => {
  const view = panView(createViewState("gallery", { zoom: 2 }), { x: 8, y: -8 });
  assert.deepEqual(view.center, { x: 0.75, y: 0.25 });
});

test("zoom preserves the scene point under the requested viewport anchor", () => {
  const overview = createViewState("gallery");
  const detail = zoomAt(overview, 2, { x: 0.75, y: 0.25 });
  assert.deepEqual(projectPoint(detail, { x: 0.75, y: 0.25 }), { x: 0.75, y: 0.25 });
});

test("camera interpolation is deterministic, bounded, and scene-local", () => {
  const from = createViewState("gallery");
  const to = createViewState("gallery", { center: { x: 0.7, y: 0.35 }, zoom: 4 });
  assert.deepEqual(interpolateView(from, to, 0), from);
  assert.deepEqual(interpolateView(from, to, 1), to);
  assert.deepEqual(interpolateView(from, to, 0.5), interpolateView(from, to, 0.5));
  assert.throws(() => interpolateView(from, createViewState("lab"), 0.5), TypeError);
});

test("projection and SVG viewBox use normalized camera coordinates", () => {
  const view = createViewState("gallery", { center: { x: 0.5, y: 0.5 }, zoom: 2 });
  assert.deepEqual(projectPoint(view, { x: 0.75, y: 0.25 }), { x: 1, y: 0 });
  assert.equal(svgViewBox(view), "160 100 320 200");
  assert.equal(svgViewBox(createViewState("gallery")), "0 0 640 400");
});

test("restore rejects another schema or scene and safely resets malformed values", () => {
  const fallback = createViewState("gallery");
  assert.deepEqual(
    restoreViewState("gallery", { schema: "lp-view/2", scene: "gallery" }),
    fallback,
  );
  assert.deepEqual(restoreViewState("gallery", { schema: "lp-view/1", scene: "other" }), fallback);
  assert.deepEqual(
    restoreViewState("gallery", {
      schema: "lp-view/1",
      scene: "gallery",
      center: { x: NaN },
      zoom: Infinity,
    }),
    fallback,
  );
  assert.throws(() => createViewState("  "), TypeError);
});

test("bookmarks round-trip deterministically and reject another scene", () => {
  const view = createViewState("gallery", { center: { x: 0.6, y: 0.4 }, zoom: 2.5 });
  const bookmark = createCameraBookmark({
    id: "seal-detail",
    label: "Look at the carved edge",
    view,
  });
  assert.deepEqual(restoreCameraBookmark("gallery", bookmark), view);
  assert.equal(restoreCameraBookmark("lab", bookmark), null);
  assert.equal(
    restoreCameraBookmark("gallery", { ...bookmark, view: createViewState("lab") }),
    null,
  );
  assert.deepEqual(JSON.parse(JSON.stringify(bookmark)), bookmark);
});

test("identical input always yields identical projected state", () => {
  const input = createViewState("gallery", { center: { x: 0.64, y: 0.38 }, zoom: 2.4 });
  assert.deepEqual(
    projectPoint(input, { x: 0.82, y: 0.23 }),
    projectPoint(input, { x: 0.82, y: 0.23 }),
  );
});
