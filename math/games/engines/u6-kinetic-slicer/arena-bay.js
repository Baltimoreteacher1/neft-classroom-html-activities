// The cutting bay: hall, lights, gantry, laser head, catch tray. Geometry only.
import * as THREE from "three";
import {
  beamMaterial,
  createDust,
  createGridFloor,
  createSky,
  makeEnvironment,
  neon,
  roundedBox,
} from "../../../../shared/arena3d/kit.mjs";

export const metal = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.36, ...extra });

export function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function buildBay(stage) {
  const { scene } = stage;
  scene.environment = makeEnvironment(stage.renderer);
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x25101c, 1.3));
  const key = new THREE.DirectionalLight(0xfff0e0, 1.9);
  key.position.set(-4, 8, 10);
  const rim = new THREE.DirectionalLight(0xff4d6d, 1.1);
  rim.position.set(9, 2, -3);
  scene.add(key, rim);
  createSky(stage, {
    top: 0x06040f,
    horizon: 0x0e1c2b,
    bottom: 0x07040c,
    glow: 0x7a1f4a,
    stars: 0.5,
  });
  createGridFloor(stage, { size: 90, cell: 2, y: -11, color: 0xff4d8a, strength: 0.45 });
  const frame = metal(0x131c27, { roughness: 0.65 });
  const rings = [];
  for (let i = 0; i < 4; i++) {
    const ring = add(
      scene,
      new THREE.TorusGeometry(13, 0.16, 6, 6),
      neon(i % 2 ? 0x8a2350 : 0x1f6a78, 0.4),
      0,
      -1,
      -8 - i * 6,
    );
    rings.push(ring);
  }
  for (const x of [-11.5, 11.5]) {
    add(scene, new THREE.BoxGeometry(1, 30, 1), frame, x, 0, -5);
    add(scene, new THREE.BoxGeometry(0.07, 30, 0.05), neon(0xff4d6d, 1.2), x, 0, -4.45);
  }
  createDust(stage, {
    count: 140,
    size: [24, 12, 6],
    center: [0, 0, -1],
    color: 0xff8ab0,
    point: 0.07,
  });

  const gantry = new THREE.Group();
  add(gantry, roundedBox(18.4, 0.22, 0.3, 0.08), metal(0x56628c), 0, 0, 0);
  add(gantry, new THREE.BoxGeometry(18, 0.04, 0.04), neon(0x46c2b8, 1.1), 0, -0.14, 0.16);
  scene.add(gantry);

  const head = new THREE.Group();
  add(head, roundedBox(0.9, 0.62, 0.8, 0.16), metal(0x3b5785), 0, -0.1, 0);
  const lens = add(head, new THREE.ConeGeometry(0.22, 0.34, 16), metal(0xc7d0e8), 0, -0.55, 0);
  lens.rotation.x = Math.PI;
  const lamp = add(head, new THREE.SphereGeometry(0.11, 14, 10), neon(0x46c2b8, 2), 0, 0, 0.45);
  scene.add(head);

  const laser = new THREE.Group();
  add(laser, new THREE.CylinderGeometry(0.035, 0.035, 1, 8), neon(0xff5a6a, 2.6));
  add(laser, new THREE.CylinderGeometry(0.16, 0.07, 1, 12, 1, true), beamMaterial(0xff3355, { opacity: 0.5 }));
  const spot = add(scene, new THREE.SphereGeometry(0.13, 14, 10), neon(0xffd166, 2.4));
  scene.add(laser);

  const tray = new THREE.Group();
  add(tray, roundedBox(18, 0.24, 2, 0.1), metal(0x1d2846), 0, 0, 0);
  add(tray, new THREE.BoxGeometry(17.8, 0.05, 0.05), neon(0x2a7bd8, 1.2), 0, 0.1, 1.02);
  scene.add(tray);

  return { gantry, head, lamp, laser, spot, tray, rings };
}
