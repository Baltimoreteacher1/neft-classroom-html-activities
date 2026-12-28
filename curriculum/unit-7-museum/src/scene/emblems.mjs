// A small holographic sculpture on each side of each floor, so the tower can be read at a glance.
import * as THREE from "three";
import { ball, box, C, cyl, group, lit, metal, neon, put, ring, hoop } from "./look.mjs";

/** @returns { node, sides, tone(k) } where k runs from dark (0) to powered (1). */
export function createEmblem(n) {
  const accent = n < 0 ? C.cyan : n === 0 ? C.teal : C.gold;
  const a = lit(accent, 0.1);
  const b = metal(C.gold);
  const c = lit(C.coral, 0.1);
  const d = lit(C.ice, 0.1);
  const left = new THREE.Group();
  const right = new THREE.Group();
  const l = (...o) => left.add(...o);
  const r = (...o) => right.add(...o);
  const gem = (size, mat, x = 0, y = 0, z = 0) => put(new THREE.Mesh(new THREE.OctahedronGeometry(size), mat), x, y, z);
  const cone = (rad, h, seg, mat, x = 0, y = 0, z = 0) => put(new THREE.Mesh(new THREE.ConeGeometry(rad, h, seg), mat), x, y, z);
  const build = {
    0: () => {
      const down = cone(0.45, 0.9, 6, a);
      down.rotation.x = Math.PI;
      l(down, hoop(0.62, 0.03, b, 0, 0.5, 0));
      r(cone(0.45, 0.9, 6, b), hoop(0.62, 0.03, a, 0, -0.5, 0));
    },
    "-1": () => {
      for (const [i, s] of [0.66, 0.45, 0.25].entries()) l(ring(s, 0.05, i % 2 ? b : a, 0, 0, i * 0.24, 36));
      for (let i = 0; i < 7; i++) r(box(0.06, i % 3 ? 0.35 : 0.75, 0.06, i % 3 ? d : a, -0.66 + i * 0.22, 0, 0));
    },
    "-2": () => {
      l(gem(0.5, a, -0.5), box(1.1, 0.06, 0.06, c, 0.3, 0, 0), ball(0.12, c, 0.85, 0, 0));
      r(gem(0.55, b), hoop(0.75, 0.025, a));
    },
    "-3": () => {
      for (let i = 0; i < 5; i++) l(cyl(0.11, 0.11, 0.35 + i * 0.22, i % 2 ? a : c, 10, -0.56 + i * 0.28, -0.4 + i * 0.11, 0));
      r(cyl(0.13, 0.13, 1.25, d, 12, 0, 0.16, 0), ball(0.28, c, 0, -0.52, 0), hoop(0.22, 0.02, b, 0, 0.3, 0));
    },
    "-4": () => {
      const disc = cyl(0.7, 0.7, 0.22, b, 28);
      disc.rotation.x = Math.PI / 2;
      l(disc, ring(0.42, 0.06, a, 0, 0, 0.14, 24));
      r(ring(0.6, 0.11, a, 0, 0, 0, 28), ball(0.18, b));
    },
    1: () => {
      const plate = group(box(1.45, 0.07, 1, a, 0, 0, 0), box(1.45, 0.09, 0.04, d, 0, 0.01, 0), box(0.04, 0.09, 1, d, 0, 0.01, 0));
      plate.rotation.x = 0.55;
      l(plate);
      r(put(new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), a), 0, 0, 0), hoop(0.82, 0.025, b));
    },
    2: () => {
      for (let i = 0; i < 4; i++) l(box(0.3, 0.45 + (i % 3) * 0.32, 0.3, i % 2 ? a : d, -0.55 + i * 0.37, -0.3 + (i % 3) * 0.16, 0));
      r(box(1.2, 0.05, 0.05, b, 0, -0.25, 0), box(0.05, 0.75, 0.05, b, 0.6, 0.1, 0), ball(0.17, c, 0.6, 0.55, 0), ball(0.12, a, -0.6, -0.25, 0));
    },
    3: () => {
      const roof = cone(0.75, 0.5, 4, c, 0, 0.42, 0);
      roof.rotation.y = Math.PI / 4;
      l(box(0.9, 0.62, 0.7, d, 0, -0.14, 0), roof);
      r(box(0.07, 1.2, 0.07, b, -0.45, 0, 0), box(1, 0.07, 0.07, b, 0.02, -0.57, 0), box(0.06, 1.45, 0.06, a, 0.02, 0, 0));
      right.children.at(-1).rotation.z = 0.68;
    },
    4: () => {
      l(cone(0.75, 0.6, 6, b, 0, -0.3, 0), cyl(0.035, 0.035, 0.8, d, 8, 0.1, 0.35, 0), box(0.4, 0.24, 0.03, c, 0.32, 0.62, 0));
      for (const [i, x] of [-0.55, 0.05, 0.6].entries()) r(ball(0.3 - i * 0.03, a, x, 0.05 + (i % 2) * 0.22, 0), cyl(0.04, 0.05, 0.4, b, 6, x, -0.3, 0));
    },
    5: () => {
      for (const x of [-0.42, 0.42]) l(box(0.55, 1.1, 0.06, metal(C.ice, { roughness: 0.03 }), x, 0, 0), box(0.62, 0.06, 0.1, a, x, 0.58, 0));
      const lens = cyl(0.55, 0.55, 0.06, d, 28);
      lens.rotation.x = Math.PI / 2;
      r(lens, ring(0.62, 0.06, b, 0, 0, 0, 32), ring(0.8, 0.02, a, 0, 0, 0, 40));
    },
  };
  build[n]();
  left.position.set(-3.3, 0.95, 0.9);
  right.position.set(3.3, 0.95, 0.9);
  const under = [left, right].map((s) => hoop(0.55, 0.025, neon(accent, 1.5), s.position.x, 0.04, s.position.z, 32));
  const node = group(left, right, ...under);
  return {
    node,
    sides: [left, right],
    tone(k) {
      for (const m of [a, c, d]) m.emissiveIntensity = 0.08 + 0.85 * k;
      b.emissive.set(C.gold);
      b.emissiveIntensity = 0.28 * k;
      for (const u of under) u.visible = k > 0.4;
    },
  };
}
