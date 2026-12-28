// The sky the craft flies in: light, clouds and far islands. Geometry only.
import * as THREE from "three";
import {
  createDust,
  createSky,
  makeEnvironment,
  neon,
} from "../../../../shared/arena3d/kit.mjs";

export const metal = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.36, ...extra });

export function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export const group = (parent) => {
  const g = new THREE.Group();
  parent.add(g);
  return g;
};

export function buildSky(stage) {
  const { scene } = stage;
  scene.environment = makeEnvironment(stage.renderer);
  scene.add(new THREE.HemisphereLight(0xffe9d6, 0x152638, 1.5));
  const sun = new THREE.DirectionalLight(0xffc98a, 2);
  sun.position.set(-7, 8, 9);
  const back = new THREE.DirectionalLight(0x6f8cff, 1.2);
  back.position.set(8, 2, -5);
  scene.add(sun, back);
  createSky(stage, { top: 0x081421, horizon: 0x7a3a5c, bottom: 0x0d1926, glow: 0xff8a4a, stars: 0.5 });
  const cloudShape = new THREE.IcosahedronGeometry(1, 2);
  const cloud = new THREE.MeshStandardMaterial({ color: 0x89655d, roughness: 1, emissive: 0x111e2d, flatShading: true });
  const drift = [];
  for (let i = 0; i < 9; i++) {
    const bank = group(scene);
    bank.position.set(-22 + i * 5.6, -8 - (i % 3) * 1.1, -8 - (i % 4) * 4);
    for (let j = 0; j < 4; j++)
      add(bank, cloudShape, cloud, j * 1.3 - 2, Math.sin(i + j * 2) * 0.35, 0).scale.set(1.6, 0.7 + (j % 2) * 0.35, 1.1);
    drift.push(bank);
  }
  const rock = metal(0x192a3c, { roughness: 0.9, metalness: 0.1 });
  for (const [x, y, z, s] of [
    [-15, 2, -16, 2.2],
    [16, 4.5, -20, 2.8],
    [20, -4, -16, 1.4],
  ]) {
    add(scene, new THREE.ConeGeometry(s, s * 1.7, 7), rock, x, y - s * 0.85, z).rotation.x = Math.PI;
    add(scene, new THREE.CylinderGeometry(s, s, 0.3, 7), neon(0x46c2b8, 0.7), x, y, z);
  }
  createDust(stage, { count: 150, size: [26, 14, 8], center: [0, 0, -2], color: 0xffc58a, point: 0.1 });
  return {
    drift(t) {
      drift.forEach((bank, i) => (bank.position.x = ((-22 + i * 5.6 + t * 0.35 + 25) % 50) - 25));
    },
  };
}
