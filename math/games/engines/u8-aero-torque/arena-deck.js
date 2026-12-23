// The containment deck: a 0..20 number line, probes, the boundary thruster, its node and the laser
// field. Probes show the game's own probe results; the deck decides nothing.
import * as THREE from "three";
import { beamMaterial, neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";
import { add, group, metal } from "./arena-sky.js";
import { LINE_MAX, PROBES, S_BOUND, S_FIELD } from "./layout.js";

const LINE_Y = -1;
export const at = (v) => -8 + (16 * v) / LINE_MAX;
const STATE = { 0: 0x3b5785, 1: 0x7bdc8f, [-1]: 0xff6b6b, 2: 0xf2b45a };
const CURTAINS = 34;

export function createDeck(host, root) {
  const g = group(root);
  add(g, roundedBox(19, 0.35, 3, 0.15), metal(0x1c2a45), 0, LINE_Y - 0.62, -0.4);
  add(g, new THREE.BoxGeometry(17.2, 0.09, 0.09), neon(0xdfe8ff, 1.1), 0, LINE_Y, 0.2);
  for (let i = 0; i <= LINE_MAX; i++)
    add(g, new THREE.BoxGeometry(0.06, i % 2 ? 0.24 : 0.42, 0.06), neon(0xdfe8ff, 1.1), at(i), LINE_Y, 0.2);
  const numbers = Array.from({ length: LINE_MAX / 2 + 1 }, () => host.tag("at-num"));
  const orb = new THREE.SphereGeometry(0.17, 16, 12);
  const probes = Array.from({ length: PROBES }, (_, v) => add(g, orb, neon(STATE[0], 1.2), at(v), LINE_Y + 1, 0.2));

  const thruster = group(g);
  add(thruster, roundedBox(0.95, 1.05, 0.8, 0.2), metal(0x3b5785), 0, LINE_Y + 2.65, 0);
  add(thruster, new THREE.ConeGeometry(0.24, 0.5, 16), metal(0xc7d0e8), 0, LINE_Y + 1.9, 0).rotation.x = Math.PI;
  add(thruster, new THREE.CylinderGeometry(0.04, 0.04, 1.6, 8), neon(0xffd166, 1.2), 0, LINE_Y + 0.9, -0.15);
  const chevron = add(thruster, new THREE.ConeGeometry(0.3, 0.5, 3), neon(0xffd166, 1.5), 1, LINE_Y + 2.65, 0);
  const ring = add(thruster, new THREE.TorusGeometry(0.24, 0.065, 10, 28), neon(0xffd166, 1.6), 0, LINE_Y, 0.4);
  const fill = add(thruster, new THREE.CircleGeometry(0.22, 24), neon(0xffd166, 1.4), 0, LINE_Y, 0.4);

  const curtain = new THREE.PlaneGeometry(0.24, 1.7);
  const laser = beamMaterial(0x46c2b8, { opacity: 0.75 });
  const field = Array.from({ length: CURTAINS }, () => add(g, curtain, laser, 0, LINE_Y + 0.95, -0.2));
  const floor = add(g, new THREE.BoxGeometry(1, 0.08, 1), new THREE.MeshBasicMaterial({ color: 0x46c2b8, transparent: true, opacity: 0.4, depthWrite: false }), 0, LINE_Y - 0.1, -0.1);
  const value = host.tag("at-bound");
  const plate = host.tag("at-ineq");

  return {
    group: g,
    tags: [...numbers, value, plate],
    probeAt: (v) => ({ x: at(v), y: LINE_Y + 1, z: 0.3 }),
    pose(game, _dt, t, calm) {
      const spring = calm ? game.springs.target : game.springs.pos;
      const bx = at(spring[S_BOUND]);
      thruster.position.x = bx;
      const way = game.right ? 1 : -1;
      chevron.position.x = way;
      chevron.rotation.z = (-way * Math.PI) / 2;
      fill.visible = game.closed;
      const power = Math.min(1, Math.max(0, spring[S_FIELD]));
      const reach = (at(game.right ? LINE_MAX : 0) + way * 0.4 - bx) * power;
      floor.visible = power > 0.01;
      floor.scale.x = Math.max(0.001, Math.abs(reach));
      floor.position.x = bx + reach / 2;
      field.forEach((sheet, i) => {
        const offset = (i + 0.5) * 0.5;
        sheet.visible = power > 0.01 && offset < Math.abs(reach);
        sheet.position.x = bx + way * offset;
        sheet.scale.y = calm ? 1 : 1 + Math.sin(t * 9 - i * 0.7) * 0.1;
      });
      probes.forEach((probe, v) => {
        const state = game.probeState[v];
        probe.material.color.set(STATE[state]).multiplyScalar(state ? 1.5 : 1.2);
        probe.scale.setScalar(state === -1 || state === 2 ? 1.35 : 1);
        probe.position.y = LINE_Y + 1 + (calm ? 0 : Math.sin(t * 3 + v * 0.6) * (state ? 0.14 : 0.05));
      });
      numbers.forEach((tag, i) => {
        tag.at.set(at(i * 2), LINE_Y - 0.62, 0.2);
        tag.set(String(i * 2)).show(true);
      });
      // The number on the thruster is where the dial is now.
      value.at.set(bx, LINE_Y + 2.65, 0.6);
      value.set(game.bound.input.value).show(true);
      plate.at.set(0, 4, 0);
      plate.set(game.labels.left).show(true);
    },
  };
}
