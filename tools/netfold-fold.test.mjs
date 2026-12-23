#!/usr/bin/env node
// NetFold Pro geometry proof: every solid the page offers, at every dimension its sliders allow,
// folds rigidly and closes edge to edge. Reads the slider limits from the page so they cannot drift.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  applyTransform,
  buildSolid,
  edgeAngles,
  foldedFaces,
  foldTransforms,
  insetPolygon,
  polygonArea,
  SHAPES,
  samePoint,
  sharedEdges,
  unitGrid,
} from "../netfold-pro/netfold-geometry.mjs";

const page = readFileSync(new URL("../netfold-pro/index.html", import.meta.url), "utf8");
const block = page.match(/limits:\s*(\{[\s\S]*?\n\s*\}),/);
assert.ok(block, "the page still declares CONFIG.limits");
const LIMITS = Function(`return (${block[1]});`)();
assert.deepEqual(
  Object.keys(LIMITS).sort(),
  [...SHAPES].sort(),
  "the page offers exactly the solids the geometry builds",
);

const close = (a, b, message, eps = 1e-6) =>
  assert.ok(Math.abs(a - b) < eps, `${message}: ${a} vs ${b}`);
const range = ([from, to]) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

function* allSizes(shape) {
  const limits = LIMITS[shape];
  for (const w of range(limits.w)) {
    for (const h of range(limits.h)) {
      for (const l of limits.l ? range(limits.l) : [w]) yield { w, h, l };
    }
  }
}

/** True when two convex polygons share interior area (touching edges do not count). */
function overlaps(a, b) {
  for (const polygon of [a, b]) {
    for (let i = 0; i < polygon.length; i++) {
      const [x0, y0] = polygon[i];
      const [x1, y1] = polygon[(i + 1) % polygon.length];
      const axis = [y1 - y0, x0 - x1];
      const span = (shape) => shape.map(([x, y]) => x * axis[0] + y * axis[1]);
      const first = span(a);
      const second = span(b);
      if (
        Math.max(...first) <= Math.min(...second) + 1e-7 ||
        Math.max(...second) <= Math.min(...first) + 1e-7
      )
        return false;
    }
  }
  return true;
}

/** Problems that stop a set of faces from being a closed solid. */
const openEdges = (solid, t = 1) => sharedEdges(solid, t).filter((edge) => edge.mates.length !== 1);

let checked = 0;
for (const shape of SHAPES) {
  for (const size of allSizes(shape)) {
    const solid = buildSolid(shape, size);
    const where = `${shape} ${JSON.stringify(size)}`;
    const { w, h, l } = size;

    // Closed at 100%: every edge is shared by exactly two faces, and V - E + F = 2.
    assert.equal(
      openEdges(solid).length,
      0,
      `${where}: an edge does not meet exactly one other edge`,
    );
    const closed = foldedFaces(solid, 1);
    const vertices = [];
    for (const point of closed.flatMap((item) => item.points)) {
      if (!vertices.some((other) => samePoint(point, other))) vertices.push(point);
    }
    const edgeCount = closed.reduce((sum, item) => sum + item.points.length, 0) / 2;
    assert.equal(
      vertices.length - edgeCount + closed.length,
      2,
      `${where}: not a closed polyhedron`,
    );
    assert.equal(
      vertices.length,
      { rectangular_prism: 8, triangular_prism: 6, square_pyramid: 5 }[shape],
      where,
    );

    // Convex with every normal pointing out, and the volume inside matches the formula.
    const middle = vertices.reduce(
      (sum, v) => sum.map((n, i) => n + v[i] / vertices.length),
      [0, 0, 0],
    );
    let volume = 0;
    for (const item of closed) {
      assert.ok(
        dot(item.normal, minus(item.points[0], middle)) > 1e-6,
        `${where}: ${item.id} faces inward`,
      );
      for (const point of vertices) {
        assert.ok(
          dot(item.normal, minus(point, item.points[0])) < 1e-6,
          `${where}: ${item.id} is not on the hull`,
        );
      }
      // Outward winding is the reverse of the flat (seen from inside) winding.
      const [first, ...rest] = [...item.points].reverse();
      for (let i = 0; i + 1 < rest.length; i++)
        volume +=
          dot(minus(first, middle), cross(minus(rest[i], middle), minus(rest[i + 1], middle))) / 6;
    }
    close(volume, solid.volume, `${where}: volume`);
    const expected = {
      rectangular_prism: [2 * (l * w + l * h + w * h), w * h * l],
      triangular_prism: [w * h + l * (w + h + Math.sqrt(w * w + h * h)), (w * h * l) / 2],
      square_pyramid: [w * w + 2 * w * Math.sqrt((w / 2) ** 2 + h * h), (w * w * h) / 3],
    }[shape];
    close(solid.surfaceArea, expected[0], `${where}: surface area formula`);
    close(solid.volume, expected[1], `${where}: volume formula`);
    close(
      solid.faces.reduce((sum, item) => sum + item.area, 0),
      expected[0],
      `${where}: face areas add to SA`,
    );
    for (const item of solid.faces)
      close(polygonArea(item.polygon), item.area, `${where}: ${item.id} area`);
    if (shape === "square_pyramid") {
      const apex = closed.find((item) => item.id === "front").points[1];
      close(apex[2], h, `${where}: apex height`);
    }

    // Flat at 0%: in the plane, no two faces overlap, each flap still attached along its hinge.
    for (const item of foldedFaces(solid, 0))
      assert.ok(
        item.points.every((p) => Math.abs(p[2]) < 1e-9),
        `${where}: flat net`,
      );
    solid.faces.forEach((a, i) => {
      for (const b of solid.faces.slice(i + 1))
        assert.ok(!overlaps(a.polygon, b.polygon), `${where}: ${a.id} overlaps ${b.id} flat`);
    });

    // Rigid all the way: side lengths and diagonals never change, and hinges never come apart.
    for (const t of [0, 0.13, 0.37, 0.5, 0.78, 0.95, 1]) {
      const transforms = foldTransforms(solid, t);
      for (const item of solid.faces) {
        const points = item.polygon.map(([x, y]) => applyTransform(transforms[item.id], [x, y, 0]));
        item.polygon.forEach(([x, y], i) => {
          item.polygon.forEach(([x2, y2], j) => {
            if (j > i)
              close(
                distance(points[i], points[j]),
                Math.hypot(x2 - x, y2 - y),
                `${where}: ${item.id} stretched at ${t}`,
              );
          });
        });
        if (!item.parent) continue;
        for (const index of [item.hinge, (item.hinge + 1) % item.polygon.length]) {
          const [x, y] = item.polygon[index];
          assert.ok(
            samePoint(points[index], applyTransform(transforms[item.parent], [x, y, 0])),
            `${where}: ${item.id} left its hinge on ${item.parent} at ${t}`,
          );
        }
      }
    }

    // Panel thickness is mitred inward, so the outside surface stays the exact solid.
    const angles = edgeAngles(solid);
    for (const item of solid.faces) {
      assert.equal(angles[item.id].length, item.polygon.length, where);
      const inner = insetPolygon(
        item.polygon,
        item.polygon.map(() => 0.05),
      );
      assert.ok(
        polygonArea(inner) > 0 && polygonArea(inner) < item.area,
        `${where}: ${item.id} inset`,
      );
      for (const segment of unitGrid(item)) assert.equal(segment.length, 2);
    }
    checked++;
  }
}

// Unit squares on a whole-number rectangle: (columns - 1) + (rows - 1) lines.
const grid = unitGrid(buildSolid("rectangular_prism", { w: 5, h: 4, l: 6 }).faces[0]);
assert.equal(grid.length, 4 + 5);

// Negative control: the old page turned the pyramid flaps by the inside angle, which never closes.
const broken = buildSolid("square_pyramid", { w: 5, h: 5 });
for (const item of broken.faces) if (item.parent) item.angle = Math.atan2(5, 2.5);
assert.ok(openEdges(broken).length > 0, "the check can tell an open solid from a closed one");

console.log(`netfold fold: ${checked} solids close edge to edge and fold rigidly`);
