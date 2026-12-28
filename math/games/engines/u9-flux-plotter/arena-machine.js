// The rule machine: crank (x), rule gear, belt, shaft and the piston (y) with its collar.
// Every position comes from the game's own run slots and springs.
import * as THREE from "three";
import { damp, gearGeometry, neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";
import { add, group, metal } from "./arena-hall.js";
import { F_END, F_RUNX, F_YSCALE, I_DONE, I_RUN, M_PREDICT, S_COLLAR, S_GEAR, S_PISTON } from "./render.js";

export const HEIGHT = 7.8; // world height of the y-axis top
export const PISTON_X = -0.9;
const CRANK_R = 1;
const COLLAR = [0xffd166, 0xff6b6b, 0x7bdc8f]; // set, missed, met

/** World height of output y, clamped like the flat drawing. */
export const rise = (game, y) => Math.min(y * game.f[F_YSCALE], 398) / 50;

/** A rod between two points of the machine plane. */
export function span(mesh, ax, ay, bx, by) {
  const length = Math.hypot(bx - ax, by - ay);
  mesh.scale.x = Math.max(0.001, length);
  mesh.position.x = (ax + bx) / 2;
  mesh.position.y = (ay + by) / 2;
  mesh.rotation.z = Math.atan2(by - ay, bx - ax);
  mesh.visible = length > 0.001;
}

export function createMachine(host, root) {
  const g = group(root);
  const rod = new THREE.BoxGeometry(1, 0.12, 0.12);
  const steel = metal(0xa9b6d3);
  const dark = metal(0x24365c);

  const crank = group(g);
  add(crank, new THREE.CircleGeometry(1.3, 40), dark, 0, 0, -0.45);
  add(crank, new THREE.TorusGeometry(CRANK_R, 0.11, 12, 48), steel);
  const arm = group(crank);
  add(arm, new THREE.BoxGeometry(CRANK_R, 0.17, 0.14), steel, CRANK_R / 2, 0, 0.1);
  add(arm, new THREE.CylinderGeometry(0.2, 0.2, 0.55, 18), neon(0xf2b45a, 1.1), CRANK_R, 0, 0.4).rotation.x = Math.PI / 2;
  add(crank, new THREE.SphereGeometry(0.18, 16, 12), neon(0xf2b45a, 1.1), 0, 0, 0.15);

  const wheel = group(g);
  add(wheel, new THREE.CircleGeometry(1.55, 48), dark, 0, 0, -0.45);
  const teeth = add(wheel, gearGeometry(1.45, { teeth: 12, tooth: 0.22, hole: 0.2, thickness: 0.3 }).rotateX(-Math.PI / 2), metal(0x46c2b8, { emissive: 0x0a3330 }));
  add(wheel, roundedBox(1.9, 0.95, 0.2, 0.16), metal(0x0b1220), 0, 0, 0.35);

  const belts = [add(g, rod, metal(0x5b6f96)), add(g, rod, metal(0x5b6f96))];
  const shaft = add(g, rod, metal(0x3b5785));
  shaft.scale.y = shaft.scale.z = 1.6;

  const piston = group(g);
  piston.position.x = PISTON_X;
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fb6e8, transparent: true, opacity: 0.16, depthWrite: false, metalness: 0.4, roughness: 0.1 });
  add(piston, new THREE.CylinderGeometry(0.26, 0.26, HEIGHT + 0.4, 24, 1, true), glass, 0, HEIGHT / 2, 0);
  for (const y of [-0.3, HEIGHT + 0.3]) add(piston, roundedBox(0.66, 0.2, 0.66, 0.05), steel, 0, y, 0);
  const column = add(piston, new THREE.CylinderGeometry(0.12, 0.12, 1, 18), metal(0x8d99ad));
  const head = add(piston, roundedBox(0.66, 0.22, 0.55, 0.06), metal(0xe8eefc, { emissive: 0x26304a }));
  const collar = add(piston, new THREE.TorusGeometry(0.42, 0.09, 12, 36), neon(COLLAR[0], 1.4));
  collar.rotation.x = Math.PI / 2;

  const tags = { gear: host.tag("fx-gear"), inTag: host.tag("fx-name"), outTag: host.tag("fx-name"), collar: host.tag("fx-collar") };
  const at = { crank: new THREE.Vector2(), wheel: new THREE.Vector2() };
  let kick = 0;
  let spin = 0;
  let below = false;

  return {
    tags: Object.values(tags),
    gearAt: () => ({ x: wheel.position.x, y: wheel.position.y, z: 0.6 }),
    headAt: () => ({ x: PISTON_X, y: head.position.y, z: 0.5 }),
    crankAt: () => ({ x: crank.position.x, y: crank.position.y, z: 0.6 }),
    kick: () => (kick = 1),
    place(wide) {
      at.crank.set(wide ? -5.2 : 5.6, wide ? 1 : -4);
      at.wheel.set(wide ? -3.8 : 0.3, wide ? 4.4 : -4);
      below = !wide;
      crank.position.set(at.crank.x, at.crank.y, 0);
      wheel.position.set(at.wheel.x, at.wheel.y, 0);
      // Two belt runs between the rims.
      const dx = at.wheel.x - at.crank.x;
      const dy = at.wheel.y - at.crank.y;
      const n = new THREE.Vector2(-dy, dx).normalize();
      belts.forEach((belt, i) => {
        const s = i ? -1 : 1;
        span(belt, at.crank.x + n.x * s, at.crank.y + n.y * s, at.wheel.x + n.x * s * 1.3, at.wheel.y + n.y * s * 1.3);
        belt.position.z = -0.25;
      });
      const y = wide ? at.wheel.y : -0.3;
      span(shaft, at.wheel.x, at.wheel.y, PISTON_X, y);
      shaft.position.z = -0.35;
    },
    pose(game, dt, calm, runX) {
      // The dial and piston springs settle in full motion; calm shows where they are headed.
      const value = calm ? game.springs.target : game.springs.pos;
      arm.rotation.z = -runX * Math.PI * 2;
      kick = calm ? 0 : damp(kick, 0, 3.5, dt);
      spin = calm ? 0 : game.springs.pos[S_GEAR] * 0.08;
      teeth.rotation.z = -(runX * Math.PI + spin + kick * 0.8);
      wheel.scale.setScalar(1 + kick * 0.08);
      // Calm jumps the crank to the end of its turn, so the piston takes the reading there too
      // (the spring target is still on its way).
      const jumped = calm && game.s[I_RUN] === 1;
      const h = rise(game, jumped ? game.plotY[game.f[F_END]] : value[S_PISTON]);
      column.scale.y = Math.max(0.001, h);
      column.position.y = h / 2;
      head.position.y = h;
      const predict = game.m === M_PREDICT;
      collar.visible = predict;
      const state = game.s[I_DONE] === 1 && game.s[I_RUN] === 0 ? (game.solved ? 2 : 1) : 0;
      collar.material.color.set(COLLAR[state]).multiplyScalar(1.4);
      collar.position.y = rise(game, value[S_COLLAR]);
      tags.collar.at.set(PISTON_X - 0.95, collar.position.y, 0.4);
      tags.collar.set(game.labels.collar).show(predict);
      tags.gear.at.set(at.wheel.x, at.wheel.y, 0.6);
      tags.gear.set(game.labels.gear).show(true);
      tags.inTag.at.set(at.crank.x, at.crank.y - (below ? 2.2 : 1.75), 0.6);
      tags.inTag.set(game.labels.inTag).show(true);
      tags.outTag.at.set(at.wheel.x, at.wheel.y + (below ? -2.2 : 2.05), 0.6);
      tags.outTag.set(game.labels.outTag).show(true);
      return h;
    },
    runX: (game, calm) => (calm && game.s[I_RUN] === 1 ? game.f[F_END] : game.f[F_RUNX]),
  };
}
