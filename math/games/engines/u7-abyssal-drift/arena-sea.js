// The ocean the coordinate plane lives in: water, sea floor, axes and the submarine. The plane is
// z = 0 with one world unit per coordinate unit, so every plotted point is exact.
import * as THREE from "three";
import {
  beamMaterial,
  createDust,
  createSky,
  makeEnvironment,
  neon,
  roundedBox,
} from "../../../../shared/arena3d/kit.mjs";
import { num, RANGE } from "./math.js";

export const metal = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.4, ...extra });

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

const flat = (color, opacity) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });

/** A canvas painted once and hung on the plane: `size` world units square. */
function painted(parent, size, draw, z) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1536;
  const g = canvas.getContext("2d");
  const k = canvas.width / size;
  draw(g, (x) => (x + size / 2) * k, (y) => (size / 2 - y) * k, k);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return add(
    parent,
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    0,
    0,
    z,
  );
}

/** Axis numbers; every integer on a wide field, every even one (larger) on a narrow one. */
const numbers = (parent, step, font) =>
  painted(
    parent,
    24,
    (g, X, Y, k) => {
      g.font = `700 ${font * k}px system-ui`;
      g.fillStyle = "#f2f8ff";
      g.strokeStyle = "rgba(2,10,22,.85)";
      g.lineWidth = font * k * 0.28;
      g.textBaseline = "middle";
      const write = (text, x, y, align) => {
        g.textAlign = align;
        g.strokeText(text, x, y);
        g.fillText(text, x, y);
      };
      for (let i = -RANGE; i <= RANGE; i += step) {
        if (!i) continue;
        write(num(i), X(i), Y(-0.3 - font / 2), "center");
        write(num(i), X(-0.35), Y(i), "right");
      }
      write(num(0), X(-0.3), Y(-0.3 - font / 2), "right");
      write("x", X(RANGE + 0.7), Y(0.55), "center");
      write("y", X(0.6), Y(RANGE + 0.6), "center");
    },
    0.06,
  );

/** Tier 1: unit grid and the sign pattern of each quadrant. */
const gridSheet = (parent) =>
  painted(
    parent,
    24,
    (g, X, Y, k) => {
      const quadrants = [
        ["(+, +)", 5.5, 8, "#7bdc8f"],
        ["(−, +)", -5.5, 8, "#ffd166"],
        ["(−, −)", -5.5, -8, "#ff9f6b"],
        ["(+, −)", 5.5, -8, "#8fc7ff"],
      ];
      for (const [label, x, y, color] of quadrants) {
        g.fillStyle = color;
        g.globalAlpha = 0.1;
        g.fillRect(X(x > 0 ? 0 : -RANGE), Y(y > 0 ? RANGE : 0), RANGE * k, RANGE * k);
        g.globalAlpha = 1;
        g.font = `700 ${0.9 * k}px system-ui`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(label, X(x), Y(y));
      }
      g.strokeStyle = "rgba(220,245,255,.28)";
      g.lineWidth = 2;
      g.beginPath();
      for (let i = -RANGE; i <= RANGE; i++) {
        g.moveTo(X(i), Y(RANGE));
        g.lineTo(X(i), Y(-RANGE));
        g.moveTo(X(-RANGE), Y(i));
        g.lineTo(X(RANGE), Y(i));
      }
      g.stroke();
    },
    -0.05,
  );

function buildSub(scene) {
  const sub = group(scene);
  const hull = group(sub);
  const shell = metal(0xf2b45a, { metalness: 0.65, roughness: 0.3, emissive: 0x3a2104 });
  const body = add(hull, new THREE.CapsuleGeometry(0.46, 1.25, 8, 20), shell);
  body.rotation.z = Math.PI / 2;
  add(hull, roundedBox(0.66, 0.46, 0.5, 0.16), shell, 0.16, 0.56, 0);
  add(hull, new THREE.CylinderGeometry(0.05, 0.05, 0.4, 8), shell, 0.3, 0.95, 0);
  for (const x of [0.62, 0.18]) {
    add(hull, new THREE.TorusGeometry(0.15, 0.04, 8, 20), metal(0xc7d6ea), x, 0, 0.45);
    add(hull, new THREE.CircleGeometry(0.13, 18), neon(0x8ff4ff, 1.5), x, 0, 0.47);
  }
  const prop = group(hull);
  prop.position.x = -1.16;
  for (const turn of [0, Math.PI / 2])
    add(prop, roundedBox(0.1, 0.84, 0.12, 0.04), metal(0xc9d4ea)).rotation.x = turn;
  const lamp = add(hull, new THREE.CylinderGeometry(0.14, 1.1, 3.2, 20, 1, true), beamMaterial(0xbdf4ff, { opacity: 0.28 }), 2.6, -0.25, 0);
  lamp.rotation.z = Math.PI / 2;
  // The exact coordinate the sub occupies.
  const pin = add(sub, new THREE.SphereGeometry(0.14, 14, 10), neon(0xffffff, 1.6), 0, 0, 0.7);
  return { sub, hull, prop, lamp, pin };
}

export function buildSea(stage) {
  const { scene } = stage;
  scene.environment = makeEnvironment(stage.renderer);
  scene.add(new THREE.HemisphereLight(0xc9ecff, 0x05202e, 1.4));
  const sun = new THREE.DirectionalLight(0xfff3da, 1.7);
  sun.position.set(-6, 14, 10);
  scene.add(sun);
  createSky(stage, { top: 0x07111b, horizon: 0x1c4a72, bottom: 0x010a14, glow: 0x1c7f8f, stars: 0.6 });

  // Water in front of and behind the plane, darker with depth.
  for (let i = 0; i < 5; i++)
    add(scene, new THREE.PlaneGeometry(22, 2.2), flat([0x12638a, 0x0e5078, 0x0a3d62, 0x072d4c, 0x051f38][i], 0.72), 0, -1.1 - i * 2.2, -0.2);
  add(scene, new THREE.PlaneGeometry(22, 11), flat(0x273f5b, 0.34), 0, 5.5, -0.2);
  const surface = add(scene, new THREE.PlaneGeometry(22, 2.4, 44, 3), flat(0x6fd8ff, 0.2), 0, 0, -1.1);
  surface.rotation.x = -Math.PI / 2;
  const rest = Float32Array.from(surface.geometry.attributes.position.array);
  add(scene, new THREE.BoxGeometry(22, 0.1, 0.06), neon(0xbfe9ff, 1.25), 0, 0, 0.02);
  add(scene, new THREE.BoxGeometry(0.07, 21, 0.04), neon(0xe8eefc, 0.9), 0, 0, 0.02);
  const tick = new THREE.BoxGeometry(0.06, 0.36, 0.05);
  for (let i = -RANGE; i <= RANGE; i++) {
    add(scene, tick, neon(0xe8eefc, 1), i, 0, 0.04);
    add(scene, tick, neon(0xe8eefc, 1), 0, i, 0.04).rotation.z = Math.PI / 2;
  }

  const rock = metal(0x14293a, { roughness: 0.9, metalness: 0.1 });
  const stone = new THREE.DodecahedronGeometry(1);
  for (let i = 0; i < 34; i++) {
    const x = -14 + i * 0.86 + Math.sin(i * 7.7);
    const mound = add(scene, stone, rock, x, -11.8 + Math.sin(i * 3.1) * 0.35, -1.2 - (i % 3) * 1.2);
    mound.scale.set(1.1, 0.7 + (i % 4) * 0.22, 1);
    mound.rotation.set(i, i * 2.3, 0);
  }
  const weed = metal(0x1c7a63, { emissive: 0x06241c });
  const weeds = [];
  for (const [x, h] of [[-9.6, 2.4], [-8.9, 1.5], [8.8, 1.9], [9.7, 2.8], [-3.5, 1.1], [5.2, 1.3]]) {
    const geometry = new THREE.ConeGeometry(0.16, h, 7);
    geometry.translate(0, h / 2, 0);
    weeds.push(add(scene, geometry, weed, x, -11.4, -0.9));
  }
  createDust(stage, { count: 220, size: [22, 11, 3], center: [0, -5.5, -1], color: 0x8fdcff, point: 0.13 });

  const wide = numbers(scene, 1, 0.5);
  const narrow = numbers(scene, 2, 0.82);
  return {
    grid: gridSheet(scene),
    ...buildSub(scene),
    frame(isWide) {
      wide.visible = isWide;
      narrow.visible = !isWide;
    },
    swell(t) {
      const position = surface.geometry.attributes.position;
      for (let i = 0; i < position.count; i++)
        position.setZ(i, Math.sin(t * 1.6 + rest[i * 3] * 0.9 + rest[i * 3 + 1]) * 0.1);
      position.needsUpdate = true;
      weeds.forEach((plant, i) => (plant.rotation.z = Math.sin(t * 0.9 + i) * 0.12));
    },
  };
}
