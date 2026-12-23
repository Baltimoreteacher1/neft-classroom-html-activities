// Materials, set pieces and the factory hall behind the Assembly Matrix. Geometry only.
import * as THREE from "three";
import {
  createDust,
  createGridFloor,
  createSky,
  gearGeometry,
  makeEnvironment,
  neon,
  roundedBox,
} from "../../../../shared/arena3d/kit.mjs";

export const AMBER = 0xf2b45a;
export const TEAL = 0x46c2b8;
export const SLATE = 0x9aa6b8;
export const GREEN = 0x7bdc8f;
export const GOLD = 0xffd166;
export const BLUE = 0x3b5785;

export const metal = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.38, ...extra });

export function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};

/** Frees a group's geometry and removes its children; shared materials stay. */
export function empty(parent) {
  parent.traverse((node) => node.geometry?.dispose());
  parent.clear();
}

/** A rounded block with a lit rim on its front face. */
export function block(parent, w, h, d, color, x, y, z) {
  const g = group(parent, x, y, z);
  const material = metal(color, { emissive: color, emissiveIntensity: 0.12 });
  add(g, roundedBox(w, h, d, 0.12), material);
  const rim = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(w * 0.86, h * 0.8, 0.001)),
    new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.8) }),
  );
  rim.position.z = d / 2 + 0.01;
  g.add(rim);
  g.userData = { material, rim, base: color };
  return g;
}

export function paint(g, color, glow = 0.12) {
  g.userData.material.color.set(color);
  g.userData.material.emissive.set(color);
  g.userData.material.emissiveIntensity = glow;
  g.userData.rim.material.color.set(color).multiplyScalar(1.8);
}

/** A conveyor with rails and moving treads; roll(t) slides the treads. */
export function belt(parent, x0, x1, y, color) {
  const g = group(parent, 0, y, 0);
  const length = x1 - x0;
  const mid = (x0 + x1) / 2;
  add(g, new THREE.BoxGeometry(length, 0.16, 1.5), metal(0x1b2745), mid, -0.08, 0);
  const rail = neon(color, 1.3);
  add(g, new THREE.BoxGeometry(length, 0.05, 0.05), rail, mid, 0, 0.77);
  add(g, new THREE.BoxGeometry(length, 0.05, 0.05), rail, mid, 0, -0.77);
  const count = Math.floor(length / 0.6);
  const treads = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.24, 0.03, 1.3),
    metal(0x34466f),
    count,
  );
  g.add(treads);
  const place = new THREE.Matrix4();
  const roll = (t) => {
    for (let i = 0; i < count; i++) {
      const at = x0 + 0.3 + ((i * 0.6 + t * 0.8) % (count * 0.6));
      treads.setMatrixAt(i, place.makeTranslation(at, 0.01, 0));
    }
    treads.instanceMatrix.needsUpdate = true;
  };
  roll(0);
  for (let x = x0 + 0.5; x < x1; x += 2.4)
    add(g, new THREE.CylinderGeometry(0.12, 0.2, 0.7, 8), metal(0x26314f), x, -0.5, 0);
  return { group: g, roll };
}

/** An upright lock gate: two posts and a bar; level(v) lights it green. */
export function gate(parent, x, y, color) {
  const g = group(parent, x, y, 0);
  const material = metal(color, { emissive: color, emissiveIntensity: 0.3 });
  for (const side of [-1, 1]) {
    add(g, roundedBox(0.2, 1.7, 0.3, 0.06), material, side * 1.35, 0.85, -0.55);
    add(g, roundedBox(0.2, 1.7, 0.3, 0.06), material, side * 1.35, 0.85, 0.55);
  }
  add(g, roundedBox(2.9, 0.18, 0.3, 0.06), material, 0, 1.75, -0.55);
  const pad = add(
    g,
    new THREE.BoxGeometry(2.5, 0.06, 1.4),
    new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0 }),
    0,
    0.05,
    0,
  );
  return {
    level(v) {
      const on = Math.min(1, Math.max(0, v));
      pad.material.opacity = on * 0.9;
      material.color.set(color).lerp(new THREE.Color(GREEN), on);
      material.emissive.copy(material.color);
      material.emissiveIntensity = 0.3 + on * 0.9;
    },
  };
}

export function buildHall(stage) {
  const { scene } = stage;
  scene.environment = makeEnvironment(stage.renderer);
  scene.add(new THREE.HemisphereLight(0xd6e6ff, 0x1a1030, 1.4));
  const key = new THREE.DirectionalLight(0xfff2dc, 1.8);
  key.position.set(-5, 9, 10);
  const rim = new THREE.DirectionalLight(0x46c2ff, 1.2);
  rim.position.set(8, 3, -4);
  scene.add(key, rim);
  createSky(stage, {
    top: 0x040816,
    horizon: 0x10224a,
    bottom: 0x040610,
    glow: 0x14507a,
    stars: 0.35,
  });
  createGridFloor(stage, { size: 90, cell: 2, y: -10, color: 0x2a7bd8, strength: 0.6 });
  const steel = metal(0x1a2444, { roughness: 0.7 });
  for (let x = -18; x <= 18; x += 6) {
    add(scene, new THREE.BoxGeometry(0.5, 26, 0.5), steel, x, 0, -9);
    add(scene, new THREE.BoxGeometry(0.08, 26, 0.05), neon(0x1d6fa8, 1), x, 0, -8.72);
  }
  add(scene, new THREE.BoxGeometry(44, 0.6, 0.6), steel, 0, 7, -8.6);
  const wheel = metal(0x25345e, { emissive: 0x081432 });
  const gears = [
    [-10, 4.5, 2.6, 1],
    [11, -1.5, 3.2, -0.7],
    [6.5, 6, 1.5, -1.6],
  ].map(([x, y, radius, rate]) => {
    const gear = add(
      scene,
      gearGeometry(radius, { teeth: 16, tooth: 0.13, thickness: 0.35 }),
      wheel,
      x,
      y,
      -8,
    );
    gear.rotation.x = Math.PI / 2;
    return { gear, rate };
  });
  createDust(stage, {
    count: 160,
    size: [30, 14, 8],
    center: [0, 0, -3],
    color: 0x66d9ff,
    point: 0.09,
  });
  return {
    spin(t) {
      for (const { gear, rate } of gears) gear.rotation.y = t * 0.15 * rate;
    },
  };
}
