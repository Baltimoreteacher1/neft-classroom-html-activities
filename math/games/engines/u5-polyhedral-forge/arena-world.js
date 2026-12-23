// Set pieces of the Forge Run arena: sky, mountains, floor, ledges, gate, pickups and projectiles.
// Geometry only. Positions that matter to the rules come from layout.js.
import * as THREE from "three";
import {
  beamMaterial,
  createDust,
  createSky,
  gearGeometry,
  makeEnvironment,
  neon,
  roundedBox,
} from "../../../../shared/arena3d/kit.mjs";
import { CRYSTALS, CRYSTAL_Y, GATE, PLATFORMS, PX, worldX, worldY } from "./layout.js";

export const metal = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0.62, roughness: 0.42, ...extra });
export const glow = (color, power = 1.4) =>
  new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: power,
    roughness: 0.4,
  });

export function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function ridge(scene, z, height, color, seed) {
  const shape = new THREE.Shape();
  shape.moveTo(-40, -8);
  for (let i = 0; i <= 16; i++) {
    const peak = i % 2 ? height : height * 0.42;
    shape.lineTo(-40 + i * 5, peak + Math.sin(i * 12.9 + seed) * height * 0.18);
  }
  shape.lineTo(40, -8);
  add(scene, new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color }), 0, 0, z);
}

function buildBackdrop(stage) {
  const { scene } = stage;
  createSky(stage, {
    top: 0x050917,
    horizon: 0x3b1c2c,
    bottom: 0x14070a,
    glow: 0xff7a2f,
    stars: 0.8,
  });
  ridge(scene, -24, 6.4, 0x1d1730, 2);
  ridge(scene, -17, 4.2, 0x140f22, 7);
  const window = neon(0xff9a3c, 1.5);
  const stack = metal(0x171a2c, { roughness: 0.7 });
  for (const [x, h] of [
    [-12.5, 6],
    [-9.4, 3.6],
    [10.6, 7],
    [13.4, 4.4],
  ]) {
    add(scene, roundedBox(1.4, h, 1.2, 0.12), stack, x, h / 2 - 0.5, -9);
    for (let y = 0.6; y < h - 1; y += 1.2)
      add(scene, new THREE.BoxGeometry(0.5, 0.28, 0.05), window, x, y, -8.37);
    add(scene, new THREE.CylinderGeometry(0.55, 0.65, 0.35, 12), window, x, h - 0.45, -9);
  }
  const wheel = metal(0x4a2f2b, { emissive: 0x2a0d05 });
  const gears = [
    [-7.2, 2.4, 2.5, 1],
    [9.2, 5.4, 1.8, -1.4],
  ].map(([x, y, radius, rate]) => {
    const gear = add(
      scene,
      gearGeometry(radius, { teeth: 14, tooth: 0.14, thickness: 0.3 }),
      wheel,
      x,
      y,
      -11,
    );
    gear.rotation.x = Math.PI / 2;
    return { gear, rate };
  });
  createDust(stage, {
    count: 200,
    size: [28, 12, 8],
    center: [0, 4, -2],
    color: 0xff9444,
    point: 0.11,
  });
  return gears;
}

function buildFloor(scene) {
  add(
    scene,
    new THREE.BoxGeometry(44, 3.6, 4.6),
    metal(0x151a2e, { roughness: 0.75 }),
    0,
    -2.05,
    -0.5,
  );
  const tiles = new THREE.InstancedMesh(roundedBox(0.94, 0.26, 0.9, 0.08), metal(0x2c3555), 44 * 4);
  const place = new THREE.Matrix4();
  const tint = new THREE.Color();
  for (let i = 0; i < tiles.count; i++) {
    const column = i % 44;
    const row = Math.floor(i / 44);
    tiles.setMatrixAt(i, place.makeTranslation(column - 21.5, -0.13, 1.3 - row * 0.94));
    tiles.setColorAt(i, tint.setScalar((column + row) % 2 ? 1 : 0.76));
  }
  scene.add(tiles);
  add(scene, new THREE.BoxGeometry(44, 0.07, 0.04), neon(0x49e0c8, 1.25), 0, -0.3, 1.77);
  const lava = neon(0xff5a1f, 1.5);
  add(scene, new THREE.BoxGeometry(44, 0.16, 0.05), lava, 0, -1.35, 1.82);
  for (let x = -20; x <= 20; x += 2.5)
    add(scene, new THREE.BoxGeometry(0.1, 0.7, 0.04), lava, x + Math.sin(x * 7) * 0.5, -0.95, 1.82);
}

function buildLedges(scene) {
  const stone = metal(0x3b476e);
  const edge = neon(0x5ce8d2, 1.3);
  const chain = metal(0x6b5142);
  return PLATFORMS.map(([x, y, width]) => {
    const group = new THREE.Group();
    group.position.set(worldX(x + width / 2), worldY(y), 0);
    add(group, roundedBox(width / PX, 0.46, 1.5, 0.12), stone, 0, -0.23, 0);
    add(group, new THREE.BoxGeometry(width / PX - 0.3, 0.06, 0.03), edge, 0, -0.14, 0.77);
    const under = add(group, new THREE.ConeGeometry(0.45, 0.6, 6), chain, 0, -0.74, 0);
    under.rotation.x = Math.PI;
    scene.add(group);
    return group;
  });
}

function buildGate(scene) {
  const width = GATE.width / PX;
  const height = GATE.height / PX;
  const group = new THREE.Group();
  group.position.set(worldX(GATE.x), 0, -1.5);
  const copper = metal(0xc97b3a, { emissive: 0x3a1602 });
  const steel = metal(0x27304c);
  const rune = neon(0x5ce8d2, 1.6);
  for (const side of [-1, 1]) {
    add(group, roundedBox(0.46, height, 0.8, 0.12), copper, side * (width / 2), height / 2, 0);
    add(group, new THREE.OctahedronGeometry(0.28), rune, side * (width / 2), height + 0.62, 0);
  }
  add(group, roundedBox(width + 0.9, 0.55, 0.95, 0.14), copper, 0, height + 0.08, 0);
  const beam = add(
    group,
    new THREE.PlaneGeometry(width - 0.3, height - 0.2),
    beamMaterial(0xffdf8a, { opacity: 0.9 }),
    0,
    height / 2,
    -0.3,
  );
  const doors = [-1, 1].map((side) => {
    const door = new THREE.Group();
    door.position.set((side * (width - 0.46)) / 4, height / 2 - 0.1, 0);
    add(door, roundedBox((width - 0.46) / 2, height - 0.3, 0.3, 0.06), steel);
    add(door, new THREE.BoxGeometry(0.06, height - 1, 0.04), rune, -side * 0.34, 0, 0.17);
    group.add(door);
    return { door, side, home: door.position.x };
  });
  scene.add(group);
  return {
    top: new THREE.Vector3(group.position.x, height + 0.75, -1.2),
    /** 0 closed, 1 open. */
    open(amount) {
      for (const { door, side, home } of doors) {
        door.position.x = home + side * amount * 0.46;
        door.scale.x = 1 - amount * 0.78;
      }
      beam.visible = amount > 0.05;
    },
  };
}

function buildPickups(scene) {
  const gemShape = new THREE.OctahedronGeometry(0.26);
  const haloShape = new THREE.TorusGeometry(0.4, 0.022, 6, 28);
  return CRYSTALS.map((x, i) => {
    const color = i % 2 ? 0x7cf5e2 : 0xffd75e;
    const group = new THREE.Group();
    group.position.set(worldX(x), worldY(CRYSTAL_Y[i]), 0);
    const gem = add(group, gemShape, neon(color, 1.7));
    gem.scale.y = 1.45;
    const halo = add(group, haloShape, neon(color, 0.8));
    scene.add(group);
    return { group, gem, halo, color };
  });
}

function buildShots(scene) {
  const fireball = new THREE.Group();
  add(fireball, new THREE.SphereGeometry(0.2, 18, 12), neon(0xfff0a0, 2.2));
  const shell = add(
    fireball,
    new THREE.IcosahedronGeometry(0.34, 0),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xff5a1f).multiplyScalar(1.8),
      wireframe: true,
    }),
  );
  fireball.visible = false;
  const bolt = new THREE.Group();
  add(bolt, new THREE.CylinderGeometry(0.07, 0.07, 1, 8), neon(0xfff0a3, 2.4));
  add(
    bolt,
    new THREE.CylinderGeometry(0.19, 0.19, 1, 8),
    new THREE.MeshBasicMaterial({ color: 0x6cf5dd, transparent: true, opacity: 0.45 }),
  );
  bolt.visible = false;
  scene.add(fireball, bolt);
  return { fireball, shell, bolt };
}

export function buildWorld(stage) {
  const { scene } = stage;
  scene.environment = makeEnvironment(stage.renderer);
  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x3a1a12, 1.3));
  const key = new THREE.DirectionalLight(0xfff0d8, 2);
  key.position.set(-6, 10, 9);
  const ember = new THREE.DirectionalLight(0xff7a2f, 1.3);
  ember.position.set(8, 1, -2);
  scene.add(key, ember);
  const gears = buildBackdrop(stage);
  buildFloor(scene);
  return {
    gears,
    ledges: buildLedges(scene),
    gate: buildGate(scene),
    gems: buildPickups(scene),
    ...buildShots(scene),
  };
}
