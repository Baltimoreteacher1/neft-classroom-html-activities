// The foundry around the plotter: light, floor, furnace and idle wall gears. Geometry only.
import * as THREE from "three";
import {
  createDust,
  createSky,
  gearGeometry,
  makeEnvironment,
  neon,
} from "../../../../shared/arena3d/kit.mjs";

export const metal = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0.65, roughness: 0.34, ...extra });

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

export function buildHall(stage) {
  const { scene } = stage;
  scene.environment = makeEnvironment(stage.renderer);
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x3a1c10, 1.4));
  const key = new THREE.DirectionalLight(0xfff0dc, 1.8);
  key.position.set(-6, 9, 10);
  const furnace = new THREE.DirectionalLight(0xff7a30, 1.3);
  furnace.position.set(6, -4, 3);
  scene.add(key, furnace);
  createSky(stage, { top: 0x080a14, horizon: 0x3a1e22, bottom: 0x170b08, glow: 0xff6a20, stars: 0 });
  const iron = metal(0x2a2734, { roughness: 0.6 });
  const wall = gearGeometry(3, { teeth: 16, tooth: 0.14, hole: 0.3, thickness: 0.4 }).rotateX(-Math.PI / 2);
  const gears = [
    [-10, 9, -9, 1],
    [-5.2, 12.2, -10, -1.4],
    [13, -2, -8, 0.8],
  ].map(([x, y, z, rate]) => {
    const gear = add(scene, wall, iron, x, y, z);
    gear.userData.rate = rate * 0.12;
    return gear;
  });
  const pipe = new THREE.CylinderGeometry(0.28, 0.28, 44, 14);
  for (const [y, z] of [
    [11, -7],
    [-4.2, -6],
  ])
    add(scene, pipe, iron, 0, y, z).rotation.z = Math.PI / 2;
  add(scene, new THREE.BoxGeometry(44, 0.1, 0.1), neon(0xff7a30, 1.1), 0, -13, -5);
  createDust(stage, { count: 140, size: [24, 18, 7], center: [1, -8, -1], color: 0xffa455, point: 0.11 });
  return {
    turn(t) {
      for (const gear of gears) gear.rotation.z = t * gear.userData.rate;
    },
  };
}
