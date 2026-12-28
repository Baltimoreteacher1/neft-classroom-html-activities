// One rigid 3D panel per face. z = 0 of a panel is the exact math surface (the outside of the closed
// solid); thickness goes inward and is mitred, so closed seams meet edge to edge with no overlap.
import * as THREE from "three";
import { insetPolygon, polygonArea, unitGrid } from "./netfold-geometry.mjs";

export const THICKNESS = 0.14;
const GOLD = 0xffc94d;

// Congruent faces share a color, matching the legend chips under the net.
const COLORS = {
  lw: 0x2563eb,
  wh: 0x0d9488,
  lh: 0xd97706,
  bottom: 0x2563eb,
  vertical: 0x0d9488,
  slant: 0x0891b2,
  triangles: 0xd97706,
  base: 0x2563eb,
  laterals: 0x0d9488,
};

const LOOKS = {
  idle: { glow: 0.16, edge: [0x8fe8ff, 1.25], radius: 0.028 },
  dim: { glow: 0.05, edge: [0x8fe8ff, 0.8], radius: 0.024 },
  partner: { glow: 0.28, edge: [GOLD, 1.25], radius: 0.038 },
  active: { glow: 0.42, edge: [GOLD, 2.6], radius: 0.065 },
};

/** Geometry shared by every panel. */
export function createPanelKit() {
  const tube = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
  const bead = new THREE.SphereGeometry(1, 10, 8);
  return {
    build: (face, angles) => buildPanel(face, angles, tube, bead),
    dispose() {
      tube.dispose();
      bead.dispose();
    },
  };
}

function buildPanel(face, angles, tube, bead) {
  const { polygon } = face;
  const count = polygon.length;
  const color = new THREE.Color(COLORS[face.group]);
  const skin = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: LOOKS.idle.glow, metalness: 0.04, roughness: 0.86 });
  const trim = new THREE.MeshBasicMaterial();
  const ink = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, depthWrite: false });

  // group holds the entrance offset; hinge holds the fold transform from the geometry module.
  const group = new THREE.Group();
  const hinge = new THREE.Group();
  hinge.matrixAutoUpdate = false;
  group.add(hinge);

  const vertexCount = ((count - 2) * 2 + count * 2) * 3;
  const positions = new THREE.BufferAttribute(new Float32Array(vertexCount * 3), 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", positions);
  const slab = new THREE.Mesh(geometry, skin);
  slab.castShadow = true;
  slab.receiveShadow = true;
  slab.userData.faceId = face.id;
  hinge.add(slab);

  // Unit squares on both sides of the slab. The inside set runs to the face's full outline, past the
  // mitre, so it is hidden once the solid is nearly closed and nobody can see inside.
  const grid = unitGrid(face);
  const [outerGrid, innerGrid] = [-0.006, THICKNESS + 0.006].map((z) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(grid.flatMap(([a, b]) => [a[0], a[1], z, b[0], b[1], z]), 3));
    const lines = new THREE.LineSegments(geometry, ink);
    hinge.add(lines);
    return lines;
  });

  const edges = [0, 1].map(() =>
    Array.from({ length: count }, () => {
      const rod = new THREE.Mesh(tube, trim);
      const joint = new THREE.Mesh(bead, trim);
      hinge.add(rod, joint);
      return { rod, joint };
    }),
  );

  const up = new THREE.Vector3(0, 1, 0);
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  const along = new THREE.Vector3();
  let inner = polygon;
  let radius = LOOKS.idle.radius;
  const reach = (2 * polygonArea(polygon)) / polygon.reduce((sum, [x, y], i) => sum + Math.hypot(polygon[(i + 1) % count][0] - x, polygon[(i + 1) % count][1] - y), 0);

  function strut({ rod, joint }, a, b, z, thick) {
    from.set(a[0], a[1], z);
    to.set(b[0], b[1], z);
    along.subVectors(to, from);
    const size = along.length();
    rod.position.addVectors(from, to).multiplyScalar(0.5);
    rod.quaternion.setFromUnitVectors(up, along.normalize());
    rod.scale.set(thick, size, thick);
    joint.position.copy(from);
    joint.scale.setScalar(thick);
  }

  function outline() {
    for (let i = 0; i < count; i++) {
      strut(edges[0][i], polygon[i], polygon[(i + 1) % count], 0, radius);
      strut(edges[1][i], inner[i], inner[(i + 1) % count], THICKNESS, radius * 0.6);
    }
  }

  /** Rebuilds the mitre for a fold amount and moves the panel to its place. */
  function fold(t, transform) {
    const limit = reach * 0.4;
    inner = insetPolygon(polygon, angles.map((angle) => Math.min(limit, THICKNESS * Math.tan((angle * t) / 2))));
    let cursor = 0;
    const put = (p, z) => positions.setXYZ(cursor++, p[0], p[1], z);
    for (let i = 1; i + 1 < count; i++) {
      put(polygon[0], 0);
      put(polygon[i + 1], 0);
      put(polygon[i], 0);
      put(inner[0], THICKNESS);
      put(inner[i], THICKNESS);
      put(inner[i + 1], THICKNESS);
    }
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      put(polygon[i], 0);
      put(polygon[j], 0);
      put(inner[j], THICKNESS);
      put(polygon[i], 0);
      put(inner[j], THICKNESS);
      put(inner[i], THICKNESS);
    }
    positions.needsUpdate = true;
    innerGrid.visible = t < 0.9;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    outline();
    const { r, p } = transform;
    hinge.matrix.set(r[0], r[1], r[2], p[0], r[3], r[4], r[5], p[1], r[6], r[7], r[8], p[2], 0, 0, 0, 1);
    hinge.matrixWorldNeedsUpdate = true;
  }

  function look(name, boost = 0) {
    const style = LOOKS[name];
    skin.emissiveIntensity = style.glow + boost * 0.35;
    trim.color.set(style.edge[0]).multiplyScalar(style.edge[1] + boost * 1.6);
    if (style.radius !== radius) {
      radius = style.radius;
      outline();
    }
  }

  return {
    id: face.id,
    group,
    hinge,
    slab,
    fold,
    look,
    dispose() {
      geometry.dispose();
      outerGrid.geometry.dispose();
      innerGrid.geometry.dispose();
      for (const material of [skin, trim, ink]) material.dispose();
      group.removeFromParent();
    },
  };
}
