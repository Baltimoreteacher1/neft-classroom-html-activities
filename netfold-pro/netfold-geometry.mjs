// Exact geometry of the three NetFold solids. Pure math: no DOM, no Three.js. The 2D net, the 3D lab,
// the face sentence and tools/netfold-fold.test.mjs all read from here.
//
// Coordinates: x right, y away (up on the flat net), z up. The flat net lies in z = 0 and every flap
// folds toward +z. Face polygons run counter-clockwise seen from +z, so the +z side of each face is the
// inside of the closed solid and each polygon is the outside surface of that face.

export const SHAPES = ["rectangular_prism", "triangular_prism", "square_pyramid"];

const RIGHT = Math.PI / 2;
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/**
 * `hinge` is the index of the polygon edge shared with the parent. Because the child walks that edge
 * opposite to the parent, a positive turn about it always lifts the flap.
 */
const face = (id, group, polygon, size, parent = null, hinge = null, angle = 0) => ({
  id, group, polygon, parent, hinge, angle,
  kind: size.kind || "rect",
  d1: size.d1,
  d2: size.d2,
  area: size.kind === "tri" ? (size.d1 * size.d2) / 2 : size.d1 * size.d2,
});

const mark = (key, faceId, a, b, value, dashed = false) => ({ key, face: faceId, a, b, value, dashed });

function rectangularPrism({ w, h, l }) {
  const x = w / 2;
  const y = l / 2;
  return {
    faces: [
      face("base", "lw", box(-x, -y, x, y), { d1: w, d2: l }),
      face("front", "wh", box(-x, -y - h, x, -y), { d1: w, d2: h }, "base", 2, RIGHT),
      face("back", "wh", box(-x, y, x, y + h), { d1: w, d2: h }, "base", 0, RIGHT),
      face("left", "lh", box(-x - h, -y, -x, y), { d1: l, d2: h }, "base", 1, RIGHT),
      face("right", "lh", box(x, -y, x + h, y), { d1: l, d2: h }, "base", 3, RIGHT),
      face("top", "lw", box(-x, y + h, x, y + h + l), { d1: w, d2: l }, "back", 0, RIGHT),
    ],
    marks: [
      mark("w", "front", [-x, -y - h], [x, -y - h], w),
      mark("h", "front", [-x, -y - h], [-x, -y], h),
      mark("l", "right", [x + h, -y], [x + h, y], l),
    ],
    surfaceArea: 2 * (l * w + l * h + w * h),
    volume: w * h * l,
  };
}

// The cross section is a right triangle: legs w (on the floor) and h (upright, on the left), and the
// hypotenuse s that the slanted face spans. That is the solid the page's area formula describes.
function triangularPrism({ w, h, l }) {
  const x = w / 2;
  const y = l / 2;
  const s = Math.hypot(w, h);
  return {
    faces: [
      face("base", "bottom", box(-x, -y, x, y), { d1: w, d2: l }),
      face("left", "vertical", box(-x - h, -y, -x, y), { d1: h, d2: l }, "base", 1, RIGHT),
      face("right", "slant", box(x, -y, x + s, y), { d1: s, d2: l }, "base", 3, Math.PI - Math.atan2(h, w)),
      face("front", "triangles", [[-x, -y], [-x, -y - h], [x, -y]], { kind: "tri", d1: w, d2: h }, "base", 2, RIGHT),
      face("back", "triangles", [[-x, y], [x, y], [-x, y + h]], { kind: "tri", d1: w, d2: h }, "base", 0, RIGHT),
    ],
    marks: [
      mark("w", "front", [-x, -y], [x, -y], w),
      mark("h", "front", [-x, -y - h], [-x, -y], h),
      mark("s", "right", [x, -y], [x + s, -y], s),
      mark("l", "left", [-x - h, -y], [-x - h, y], l),
    ],
    surfaceArea: w * h + l * (w + h + s),
    volume: (w * h * l) / 2,
  };
}

function squarePyramid({ w, h }) {
  const x = w / 2;
  const s = Math.hypot(x, h);
  // Turn from flat = 180 degrees minus the inside angle between the base and a triangle.
  const turn = Math.PI - Math.atan2(h, x);
  const side = { kind: "tri", d1: w, d2: s };
  return {
    faces: [
      face("base", "base", box(-x, -x, x, x), { d1: w, d2: w }),
      face("front", "laterals", [[-x, -x], [0, -x - s], [x, -x]], side, "base", 2, turn),
      face("back", "laterals", [[-x, x], [x, x], [0, x + s]], side, "base", 0, turn),
      face("left", "laterals", [[-x, x], [-x - s, 0], [-x, -x]], side, "base", 2, turn),
      face("right", "laterals", [[x, -x], [x + s, 0], [x, x]], side, "base", 2, turn),
    ],
    marks: [mark("w", "base", [-x, -x], [x, -x], w), mark("s", "right", [x, 0], [x + s, 0], s, true)],
    // The pyramid's height is not an edge: it stands from the base center to the apex once closed.
    height: h,
    surfaceArea: w * w + 2 * w * s,
    volume: (w * w * h) / 3,
  };
}

const BUILDERS = {
  rectangular_prism: rectangularPrism,
  triangular_prism: triangularPrism,
  square_pyramid: squarePyramid,
};

export function buildSolid(shape, dimensions) {
  const build = BUILDERS[shape];
  if (!build) throw new Error(`NetFold: unknown solid "${shape}".`);
  return { shape, dimensions: { ...dimensions }, ...build(dimensions) };
}

// --- rigid motions -----------------------------------------------------------------------------

const IDENTITY = { r: [1, 0, 0, 0, 1, 0, 0, 0, 1], p: [0, 0, 0] };

const rotate = (r, [x, y, z]) => [
  r[0] * x + r[1] * y + r[2] * z,
  r[3] * x + r[4] * y + r[5] * z,
  r[6] * x + r[7] * y + r[8] * z,
];

export function applyTransform(transform, point) {
  const [x, y, z] = rotate(transform.r, point);
  return [x + transform.p[0], y + transform.p[1], z + transform.p[2]];
}

function compose(outer, inner) {
  const r = [];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      r.push(outer.r[i * 3] * inner.r[j] + outer.r[i * 3 + 1] * inner.r[3 + j] + outer.r[i * 3 + 2] * inner.r[6 + j]);
    }
  }
  return { r, p: applyTransform(outer, inner.p) };
}

/** Rotation by `angle` about the flat edge from a to b. */
function hingeTurn(a, b, angle) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ux = (b[0] - a[0]) / length;
  const uy = (b[1] - a[1]) / length;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = 1 - c;
  const r = [c + ux * ux * k, ux * uy * k, uy * s, ux * uy * k, c + uy * uy * k, -ux * s, -uy * s, ux * s, c];
  const q = [a[0], a[1], 0];
  const turned = rotate(r, q);
  return { r, p: [q[0] - turned[0], q[1] - turned[1], q[2] - turned[2]] };
}

/** Where every face is when the net is folded `t` of the way (0 flat, 1 closed). */
export function foldTransforms(solid, t) {
  const byId = new Map(solid.faces.map((item) => [item.id, item]));
  const out = {};
  const place = (item) => {
    if (out[item.id]) return out[item.id];
    if (!item.parent) return (out[item.id] = IDENTITY);
    const a = item.polygon[item.hinge];
    const b = item.polygon[(item.hinge + 1) % item.polygon.length];
    return (out[item.id] = compose(place(byId.get(item.parent)), hingeTurn(a, b, item.angle * t)));
  };
  for (const item of solid.faces) place(item);
  return out;
}

export function foldedFaces(solid, t) {
  const transforms = foldTransforms(solid, t);
  return solid.faces.map((item) => ({
    id: item.id,
    transform: transforms[item.id],
    points: item.polygon.map(([x, y]) => applyTransform(transforms[item.id], [x, y, 0])),
    normal: rotate(transforms[item.id].r, [0, 0, -1]),
  }));
}

// --- edges ---------------------------------------------------------------------------------------

export const samePoint = (a, b, eps = 1e-7) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < eps;

/** For each face edge of the closed solid, every other face edge lying exactly on it. */
export function sharedEdges(solid, t = 1) {
  const edges = [];
  for (const item of foldedFaces(solid, t)) {
    item.points.forEach((a, index) => {
      edges.push({ face: item.id, index, a, b: item.points[(index + 1) % item.points.length], normal: item.normal });
    });
  }
  return edges.map((edge) => ({
    ...edge,
    mates: edges.filter(
      (other) =>
        other.face !== edge.face &&
        ((samePoint(edge.a, other.b) && samePoint(edge.b, other.a)) || (samePoint(edge.a, other.a) && samePoint(edge.b, other.b))),
    ),
  }));
}

/** The angle each face edge turns through between flat and closed, used to mitre panel thickness. */
export function edgeAngles(solid) {
  const angles = Object.fromEntries(solid.faces.map((item) => [item.id, []]));
  for (const edge of sharedEdges(solid)) {
    const other = edge.mates[0]?.normal;
    const dot = other ? edge.normal[0] * other[0] + edge.normal[1] * other[1] + edge.normal[2] * other[2] : 1;
    angles[edge.face][edge.index] = Math.acos(Math.min(1, Math.max(-1, dot)));
  }
  return angles;
}

// --- flat polygon helpers --------------------------------------------------------------------------

export function polygonArea(polygon) {
  let twice = 0;
  polygon.forEach(([x, y], i) => {
    const [nx, ny] = polygon[(i + 1) % polygon.length];
    twice += x * ny - nx * y;
  });
  return twice / 2;
}

export const centroid = (polygon) =>
  polygon.reduce(([sx, sy], [x, y]) => [sx + x / polygon.length, sy + y / polygon.length], [0, 0]);

/** Moves every edge of a counter-clockwise polygon inward by its own distance. */
export function insetPolygon(polygon, offsets) {
  const lines = polygon.map((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    return { o: [a[0] - d[1] * offsets[i], a[1] + d[0] * offsets[i]], d };
  });
  return lines.map((line, i) => {
    const before = lines[(i + lines.length - 1) % lines.length];
    const cross = before.d[0] * line.d[1] - before.d[1] * line.d[0];
    const k = ((line.o[0] - before.o[0]) * line.d[1] - (line.o[1] - before.o[1]) * line.d[0]) / cross;
    return [before.o[0] + before.d[0] * k, before.o[1] + before.d[1] * k];
  });
}

/** Unit-square grid lines clipped to a face, measured from its hinge edge, so area can be counted. */
export function unitGrid(item) {
  const { polygon } = item;
  const start = item.hinge ?? 0;
  const o = polygon[start];
  const b = polygon[(start + 1) % polygon.length];
  const length = Math.hypot(b[0] - o[0], b[1] - o[1]);
  const u = [(b[0] - o[0]) / length, (b[1] - o[1]) / length];
  const v = [-u[1], u[0]];
  const local = polygon.map(([x, y]) => [
    (x - o[0]) * u[0] + (y - o[1]) * u[1],
    (x - o[0]) * v[0] + (y - o[1]) * v[1],
  ]);
  const world = (s, t) => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t];
  const segments = [];
  for (const axis of [0, 1]) {
    const values = local.map((point) => point[axis]);
    const low = Math.min(...values);
    for (let at = low + 1; at < Math.max(...values) - 1e-6; at += 1) {
      const hits = [];
      local.forEach((p, i) => {
        const q = local[(i + 1) % local.length];
        if ((p[axis] - at) * (q[axis] - at) > 0 || p[axis] === q[axis]) return;
        const k = (at - p[axis]) / (q[axis] - p[axis]);
        hits.push(p[1 - axis] + (q[1 - axis] - p[1 - axis]) * k);
      });
      if (hits.length < 2) continue;
      const from = Math.min(...hits);
      const to = Math.max(...hits);
      if (to - from < 1e-6) continue;
      segments.push(axis === 0 ? [world(at, from), world(at, to)] : [world(from, at), world(to, at)]);
    }
  }
  return segments;
}
