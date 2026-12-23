// The Calibration Cylinder rig: pressure glass, the 100-mark scale, the unit ruler, the hundred
// board, the block tube and the part flask. Geometry only; arena.js poses it from game state.
import * as THREE from "three";
import { beamMaterial, neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";
import { add, dress, glass, group, label, metal, paint } from "../core/kit3d.js";

export const R = 2;
export const H = 8;
export const CELL = 0.27;
const GOLD = 0xffd166;
const FLUID = 0x1fb5aa;

const level = (fraction) => H * fraction;

/** Short arcs hugging the front of the glass, so a mark and a fluid edge at one height line up. */
function arcs(parent, count, start, sweep, color, tube = 0.014) {
  const geometry = new THREE.TorusGeometry(R + 0.025, tube, 4, 16, sweep);
  geometry.rotateZ(start);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new THREE.InstancedMesh(geometry, paint(color), count);
  mesh.frustumCulled = false;
  parent.add(mesh);
  return mesh;
}
const at = new THREE.Matrix4();
export const setHeight = (mesh, i, y) => mesh.setMatrixAt(i, at.makeTranslation(0, y, 0));

function buildScale(scene) {
  const kinds = [
    { match: (i) => i % 10 === 0, sweep: 0.62, tube: 0.022 },
    { match: (i) => i % 5 === 0 && i % 10 !== 0, sweep: 0.4, tube: 0.016 },
    { match: (i) => i % 5 !== 0, sweep: 0.2, tube: 0.01 },
  ];
  for (const { match, sweep, tube } of kinds) {
    const list = Array.from({ length: 101 }, (_, i) => i).filter(match);
    const mesh = arcs(scene, list.length, Math.PI + 0.12, sweep, 0xdcebff, tube);
    list.forEach((p, i) => setHeight(mesh, i, level(p / 100)));
  }
  for (let p = 0; p <= 100; p += 10) {
    const text = label(scene, { height: 0.5, aspect: 2.2 });
    text.set(`${p}%`);
    text.position.set(-R - 0.68, level(p / 100), 0.3);
  }
  const bench = arcs(scene, 3, Math.PI * 1.56, 0.3, GOLD, 0.03);
  [10, 25, 50].forEach((p, i) => setHeight(bench, i, level(p / 100)));
  // Faint rings every 10%, shown with guided support.
  const rings = new THREE.InstancedMesh(
    new THREE.TorusGeometry(R + 0.01, 0.006, 4, 72).rotateX(Math.PI / 2),
    paint(0x8fb4dc, { transparent: true, opacity: 0.42 }),
    9,
  );
  for (let i = 0; i < 9; i++) setHeight(rings, i, level((i + 1) / 10));
  rings.frustumCulled = false;
  scene.add(rings);
  return rings;
}

function buildMachine(scene) {
  const steel = metal(0x2a3553);
  const brass = metal(0xc9a04f, { emissive: 0x2a1800 });
  add(scene, new THREE.CylinderGeometry(R + 0.35, R + 0.6, 0.5, 48), steel, 0, -0.3, 0);
  add(scene, new THREE.CylinderGeometry(R + 0.7, R + 0.9, 0.55, 48), steel, 0, -0.85, 0);
  const trim = neon(0x49e0d0, 1.2);
  const lip = (y, radius, material) => {
    const ring = add(scene, new THREE.TorusGeometry(radius, 0.06, 10, 80), material, 0, y, 0);
    ring.rotation.x = Math.PI / 2;
    return ring;
  };
  lip(-0.04, R + 0.06, brass);
  lip(H + 0.04, R + 0.06, brass);
  lip(-0.56, R + 0.66, trim);
  add(scene, new THREE.CylinderGeometry(R + 0.05, R + 0.05, H, 64, 1, true), glass(), 0, H / 2, 0);
  for (const [angle, opacity] of [
    [-0.55, 0.16],
    [0.95, 0.09],
  ]) {
    const shine = add(
      scene,
      new THREE.CylinderGeometry(R + 0.07, R + 0.07, H - 0.3, 6, 1, true, angle, 0.09),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
      0,
      H / 2,
      0,
    );
    shine.renderOrder = 3;
  }
  // Supply nozzle and the two posts that carry it.
  add(scene, new THREE.CylinderGeometry(0.16, 0.3, 0.7, 20), brass, 0, H + 1, 0);
  add(scene, roundedBox(R * 2 + 1.1, 0.28, 0.4, 0.1), steel, 0, H + 1.45, -0.2);
  for (const side of [-1, 1])
    add(
      scene,
      new THREE.CylinderGeometry(0.11, 0.11, H + 1.9, 16),
      steel,
      side * (R + 0.45),
      H / 2 - 0.2,
      -0.9,
    );
  const wheel = group(scene, 0, -0.62, R + 1.02);
  add(wheel, new THREE.TorusGeometry(0.46, 0.075, 10, 36), brass);
  for (const turn of [0, Math.PI / 2]) {
    const spoke = add(wheel, roundedBox(0.92, 0.09, 0.09, 0.03), brass);
    spoke.rotation.z = turn;
  }
  add(wheel, new THREE.SphereGeometry(0.13, 16, 12), neon(GOLD, 1.3));
  return { wheel };
}

function buildFluid(scene) {
  const body = new THREE.CylinderGeometry(R * 0.985, R * 0.985, 1, 64);
  body.translate(0, 0.5, 0);
  const fluid = add(
    scene,
    body,
    new THREE.MeshStandardMaterial({
      color: FLUID,
      emissive: FLUID,
      emissiveIntensity: 0.34,
      roughness: 0.25,
      transparent: true,
      opacity: 0.86,
    }),
  );
  const surface = group(scene);
  const cap = add(surface, new THREE.CircleGeometry(R * 0.98, 64), paint(0x8be8de));
  cap.rotation.x = -Math.PI / 2;
  cap.position.y = 0.004;
  const edge = add(surface, new THREE.TorusGeometry(R * 0.99, 0.03, 8, 80), neon(0xc9fff8, 1.15));
  edge.rotation.x = Math.PI / 2;
  const stream = add(
    scene,
    new THREE.CylinderGeometry(0.11, 0.16, 1, 12),
    paint(0x7ff0e4, { transparent: true, opacity: 0.8 }),
  );
  stream.visible = false;
  return { fluid, surface, stream };
}

function buildMark(scene) {
  const mark = group(scene);
  const ring = add(mark, new THREE.TorusGeometry(R + 0.07, 0.045, 10, 90), neon(GOLD, 1.25));
  ring.rotation.x = Math.PI / 2;
  const band = add(
    scene,
    new THREE.CylinderGeometry(R + 0.05, R + 0.05, 1, 64, 1, true),
    paint(GOLD, { transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false }),
  );
  return { mark, band };
}

/** The unit ruler on the right of the glass; arena.js re-spaces it as the capacity changes. */
function buildRuler(scene) {
  const holder = group(scene);
  const ticks = arcs(holder, 16, Math.PI * 1.66, 0.36, 0xffd9a0, 0.022);
  const labels = Array.from({ length: 16 }, () =>
    label(holder, { height: 0.46, aspect: 2, color: "#ffd9a0" }),
  );
  return { holder, ticks, labels };
}

/** A 10 by 10 board: each row is 10%, each square 1%, a part square tenths of 1%. */
function buildBoard(scene) {
  const holder = group(scene);
  add(
    holder,
    roundedBox(CELL * 10 + 0.24, CELL * 10 + 0.24, 0.18, 0.06),
    metal(0x1b2440),
    0,
    0,
    -0.12,
  );
  const tiles = new THREE.InstancedMesh(
    new THREE.BoxGeometry(CELL * 0.88, CELL * 0.88, 0.06),
    paint(0xffffff),
    100,
  );
  const spot = new THREE.Matrix4();
  const off = new THREE.Color(0x26324f);
  for (let i = 0; i < 100; i++) {
    tiles.setMatrixAt(
      i,
      spot.makeTranslation(((i % 10) - 4.5) * CELL, (((i / 10) | 0) - 4.5) * CELL, 0),
    );
    tiles.setColorAt(i, off);
  }
  tiles.frustumCulled = false;
  holder.add(tiles);
  const sliver = add(holder, new THREE.BoxGeometry(1, CELL * 0.88, 0.075), paint(0x6ff5e6));
  return { holder, tiles, sliver, off, on: new THREE.Color(0x3fd8c9) };
}

/** Tier 2: the stacked 10% discs and 1% wafers. */
function buildTube(scene) {
  const holder = group(scene);
  add(
    holder,
    new THREE.CylinderGeometry(0.62, 0.62, H, 32, 1, true),
    glass(0xffd9a0, 0.12),
    0,
    H / 2,
    0,
  );
  add(holder, new THREE.CylinderGeometry(0.72, 0.8, 0.3, 32), metal(0x2a3553), 0, -0.16, 0);
  const disc = (count, height, color) => {
    const mesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.56, 0.56, height, 32),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.3,
        roughness: 0.4,
      }),
      count,
    );
    mesh.count = 0;
    mesh.frustumCulled = false;
    holder.add(mesh);
    return mesh;
  };
  return { holder, tens: disc(9, H * 0.094, GOLD), ones: disc(9, H * 0.0072, 0xff9f45) };
}

function buildFlask(scene) {
  const holder = group(scene, -4.7, 0, 0);
  add(holder, new THREE.CylinderGeometry(0.85, 0.85, 2.6, 32, 1, true), glass(), 0, 1.35, 0);
  add(holder, new THREE.CylinderGeometry(0.35, 0.85, 0.6, 32, 1, true), glass(), 0, 2.95, 0);
  add(holder, new THREE.CylinderGeometry(0.95, 1.05, 0.3, 32), metal(0x2a3553), 0, -0.12, 0);
  const inside = add(
    holder,
    new THREE.CylinderGeometry(0.8, 0.8, 2, 32),
    new THREE.MeshStandardMaterial({ color: FLUID, emissive: FLUID, emissiveIntensity: 0.34 }),
    0,
    1.06,
    0,
  );
  return { holder, inside };
}

export function buildWorld(stage) {
  const { scene } = stage;
  dress(stage, { top: 0x040b18, horizon: 0x0e2b40, glow: 0x1c9c9a, grid: 0x35d8e8, floor: -1.14 });
  const rings = buildScale(scene);
  const pulse = add(
    scene,
    new THREE.CylinderGeometry(R + 0.4, R + 0.4, 1, 48, 1, true),
    beamMaterial(0x7bdc8f),
  );
  pulse.visible = false;
  return {
    rings,
    pulse,
    ...buildMachine(scene),
    ...buildFluid(scene),
    ...buildMark(scene),
    ruler: buildRuler(scene),
    board: buildBoard(scene),
    tube: buildTube(scene),
    flask: buildFlask(scene),
  };
}
