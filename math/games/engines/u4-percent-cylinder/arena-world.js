// Percent Rocket's set: launch pad, the rocket and its robot pilot, the station, the cloud bank
// and the two sides of the double number line. Geometry only; arena.js poses it from game state.
import * as THREE from "three";
import {
  createDust,
  createGridFloor,
  createSky,
  makeEnvironment,
  neon,
  roundedBox,
} from "../../../../shared/arena3d/kit.mjs";
import { add, glow, group, metal, paint } from "../core/kit3d.js";

export const H = 10; // the height of 100%
export const SPREAD = 3.5; // how far the two number lines sit from the rocket

// Sky colors by level: dawn, day, sunset, deep space.
const SKIES = [
  { top: 0x0b1f3a, horizon: 0x1d4a63, glow: 0x1fa6a2 },
  { top: 0x103a5e, horizon: 0x2f7fa8, glow: 0x8be8de },
  { top: 0x12213d, horizon: 0x9a5a2e, glow: 0xf2c15b },
  { top: 0x02040a, horizon: 0x0b1430, glow: 0x2a6f8f },
];

export function setSky(sky, level) {
  const theme = SKIES[(level - 1) % SKIES.length];
  const { uniforms } = sky.material;
  uniforms.uTop.value.set(theme.top);
  uniforms.uHorizon.value.set(theme.horizon);
  uniforms.uGlow.value.set(theme.glow);
}

function buildRocket(scene) {
  const rocket = group(scene);
  const shell = metal(0xf7f4ec, { metalness: 0.35, roughness: 0.3 });
  const coral = glow(0xff7a59, 0.18);
  const teal = glow(0x1fa6a2, 0.22);
  add(rocket, new THREE.CylinderGeometry(0.46, 0.5, 1.25, 32), shell);
  add(rocket, new THREE.ConeGeometry(0.46, 0.72, 32), coral, 0, 0.98, 0);
  add(rocket, new THREE.CylinderGeometry(0.505, 0.505, 0.16, 32), teal, 0, -0.42, 0);
  add(rocket, new THREE.CylinderGeometry(0.22, 0.36, 0.26, 24), metal(0x2a3553), 0, -0.75, 0);
  for (let i = 0; i < 3; i++) {
    const fin = new THREE.Shape();
    fin.moveTo(0.4, 0.1);
    fin.lineTo(0.95, -0.55);
    fin.lineTo(0.95, -0.98);
    fin.lineTo(0.4, -0.62);
    const geometry = new THREE.ExtrudeGeometry(fin, { depth: 0.09, bevelEnabled: false });
    geometry.translate(0, 0, -0.045);
    add(rocket, geometry, coral).rotation.y = (i * Math.PI * 2) / 3 - Math.PI / 6 + Math.PI;
  }
  // The pilot looks out of the window: an original little robot.
  add(rocket, new THREE.TorusGeometry(0.27, 0.06, 12, 32), metal(0xf2c15b), 0, 0.14, 0.47);
  add(rocket, new THREE.CircleGeometry(0.26, 32), paint(0x17324d), 0, 0.14, 0.485);
  add(rocket, new THREE.SphereGeometry(0.17, 20, 14), glow(0x8be8de, 0.35), 0, 0.1, 0.42);
  for (const side of [-1, 1])
    add(rocket, new THREE.SphereGeometry(0.034, 10, 8), paint(0x06121f), side * 0.065, 0.14, 0.59);
  const flame = group(rocket, 0, -0.88, 0);
  for (const [radius, length, color] of [
    [0.38, 2.1, 0xff8a3a],
    [0.21, 1.35, 0xfff1b8],
  ]) {
    const cone = new THREE.ConeGeometry(radius, length, 20, 1, true);
    cone.rotateX(Math.PI);
    cone.translate(0, -length / 2, 0);
    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    add(flame, cone, material);
  }
  flame.visible = false;
  return { rocket, flame };
}

function buildStation(scene) {
  const station = group(scene);
  const ring = group(station);
  ring.rotation.x = 0.32;
  const hoop = add(ring, new THREE.TorusGeometry(1.15, 0.13, 14, 64), metal(0xc9d6ee));
  hoop.rotation.x = Math.PI / 2;
  const lamp = neon(0xf2c15b, 1.4);
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    add(ring, new THREE.SphereGeometry(0.085, 12, 8), lamp, Math.cos(angle) * 1.15, 0.13, Math.sin(angle) * 1.15);
  }
  const cell = glow(0x1d6f8c, 0.5, { metalness: 0.5 });
  const frame = metal(0x8fa3c4);
  // One pair of panels per docking at this level: the station grows as you succeed.
  const wings = [1, 2, 3].map((n) => {
    const pair = group(station);
    for (const side of [-1, 1]) {
      const x = side * (1.2 + n * 0.5);
      add(pair, new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8), frame, x - side * 0.27, 0, 0).rotation.z =
        Math.PI / 2;
      add(pair, roundedBox(0.42, 1.05 - n * 0.12, 0.08, 0.04), cell, x, 0, 0);
    }
    return pair;
  });
  return { station, ring, lamp, wings };
}

function buildPad(scene) {
  const deck = metal(0x2a3553);
  add(scene, new THREE.CylinderGeometry(1.5, 1.8, 0.45, 40), deck, 0, -1.28, 0);
  const rim = add(scene, new THREE.TorusGeometry(1.52, 0.05, 8, 64), neon(0x49e0d0, 1.1), 0, -1.05, 0);
  rim.rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    add(scene, roundedBox(0.14, 2.3, 0.14, 0.04), deck, side * 1.15, 0.05, -0.7);
    add(scene, new THREE.SphereGeometry(0.11, 12, 8), neon(0xf2c15b, 1.4), side * 1.15, 1.3, -0.7);
  }
}

// Where the cloud banks sit, as [x, height]. Placed by hand so the sky reads as sky.
const BANKS = [
  [-1.9, 2.7],
  [1.7, 3.3],
  [-0.5, 4.6],
  [2.1, 5.7],
  [-2.1, 6.2],
  [0.4, 7.0],
  [-1.0, 8.4],
  [1.8, 8.7],
  [0.2, 9.9],
];
const PUFFS = [
  [0, 0, 1],
  [-0.62, -0.1, 0.68],
  [0.62, -0.08, 0.74],
  [0.18, 0.24, 0.66],
];

function buildClouds(scene) {
  const clouds = group(scene);
  const material = new THREE.MeshStandardMaterial({
    color: 0xdbe7fa,
    transparent: true,
    opacity: 0.22,
    roughness: 1,
    depthWrite: false,
  });
  const puff = new THREE.IcosahedronGeometry(1, 2);
  BANKS.forEach(([x, y], n) => {
    const scale = 0.62 + (n % 3) * 0.1;
    for (const [dx, dy, size] of PUFFS) {
      const mesh = add(clouds, puff, material, x + dx * scale, y + dy * scale, -1.4 - (n % 3) * 0.3);
      mesh.scale.set(size * scale, size * scale * 0.6, size * scale * 0.5);
    }
  });
  return { clouds, material };
}

function buildLines(scene) {
  const rail = metal(0x8fa3c4, { emissive: 0x1c2a45 });
  const tick = paint(0xdcebff);
  const gold = paint(0xf2c15b);
  const bar = (w, h, material, x, y, z = 0) =>
    add(scene, new THREE.BoxGeometry(w, h, 0.05), material, x, y, z);
  bar(0.08, H, rail, -SPREAD, H / 2);
  const right = bar(0.08, H, rail, SPREAD, H / 2);
  for (let i = 0; i <= 10; i++) bar(0.4, 0.045, i % 5 ? tick : gold, -SPREAD, (H * i) / 10);
  const parts = group(scene);
  for (let i = 0; i <= 10; i++)
    add(parts, new THREE.BoxGeometry(0.4, 0.045, 0.05), tick, SPREAD, (H * i) / 10, 0);
  const rightEnds = group(scene);
  for (const y of [0, H]) add(rightEnds, new THREE.BoxGeometry(0.55, 0.07, 0.05), gold, SPREAD, y, 0);
  // The lines that join a percent to its liters.
  const join = (color) =>
    bar(SPREAD * 2, 0.035, paint(color, { transparent: true, opacity: 0.55 }), 0, 0, -0.08);
  const goal = join(0xf2c15b);
  const test = join(0x5fd4d0);
  const zone = add(
    scene,
    new THREE.BoxGeometry(SPREAD * 2, 1, 0.04),
    paint(0xf2c15b, { transparent: true, opacity: 0.2, depthWrite: false }),
    0,
    0,
    -0.1,
  );
  const ghost = add(
    scene,
    new THREE.TorusGeometry(0.75, 0.035, 6, 28),
    paint(0xdbe7fa, { transparent: true, opacity: 0.7 }),
  );
  ghost.rotation.x = Math.PI / 2 - 0.3;
  return { right, rightEnds, parts, goal, test, zone, ghost };
}

export function buildWorld(stage) {
  const { scene } = stage;
  scene.environment = makeEnvironment(stage.renderer);
  const sky = createSky(stage, { bottom: 0x03050c, stars: 0.8, ...SKIES[0] });
  createGridFloor(stage, { size: 60, cell: 1.4, color: 0x2fd6ff, y: -1.55, strength: 0.6 });
  createDust(stage, { count: 140, size: [26, 14, 10], center: [0, 6, -4], color: 0x8fb4dc, point: 0.05 });
  scene.add(new THREE.HemisphereLight(0xdbe7ff, 0x141a2c, 1.35));
  const sun = new THREE.DirectionalLight(0xfff1dd, 2);
  sun.position.set(-6, 12, 9);
  const rim = new THREE.DirectionalLight(0x49e0d0, 1);
  rim.position.set(8, 3, -5);
  scene.add(sun, rim);
  buildPad(scene);
  return {
    sky,
    ...buildRocket(scene),
    ...buildStation(scene),
    ...buildClouds(scene),
    ...buildLines(scene),
  };
}
