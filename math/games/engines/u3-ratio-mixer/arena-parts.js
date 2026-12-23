// Machinery for the Bio-Resonance Mixer: glass tanks, toothed drums that really mesh, pipes with
// flowing enzyme, dials and lamps.
import * as THREE from "three";
import { neon } from "../../../../shared/arena3d/kit.mjs";
import { add, glass, group, metal, paint, rod, stretch } from "../core/kit3d.js";
import { LAMP, MIX } from "./render.js";

export const TEAL = 0x2fd3c4;
export const AMBER = 0xf2a93b;
export const GOLD = 0xffd166;

/**
 * A glass tank. Every tank, the target vial included, is built the same way, so equal mixtures
 * look equal: the liquid is unlit and shows exactly the MIX table color.
 */
export function tank(parent, radius, height, ticks = 10) {
  const holder = group(parent);
  add(
    holder,
    new THREE.CylinderGeometry(radius, radius, height, 48, 1, true),
    glass(),
    0,
    height / 2,
    0,
  );
  const steel = metal(0x3c4c74);
  add(
    holder,
    new THREE.CylinderGeometry(radius * 1.12, radius * 1.2, 0.34, 48),
    steel,
    0,
    -0.18,
    0,
  );
  const lip = add(
    holder,
    new THREE.TorusGeometry(radius * 1.01, 0.07, 10, 64),
    steel,
    0,
    height,
    0,
  );
  lip.rotation.x = Math.PI / 2;
  const mark = new THREE.TorusGeometry(radius * 1.005, 0.014, 4, 20, 0.5)
    .rotateZ(Math.PI * 1.72)
    .rotateX(-Math.PI / 2);
  for (let i = 1; i < ticks; i++) add(holder, mark, paint(0x9fb4da), 0, (height * i) / ticks, 0);
  const body = new THREE.CylinderGeometry(radius * 0.97, radius * 0.97, 1, 48);
  body.translate(0, 0.5, 0);
  const ink = paint(0x1a2740);
  const liquid = add(holder, body, ink);
  const top = add(
    holder,
    new THREE.TorusGeometry(radius * 0.95, 0.035, 8, 64),
    paint(0xffffff, { transparent: true, opacity: 0.75 }),
  );
  top.rotation.x = Math.PI / 2;
  liquid.visible = top.visible = false;
  return {
    holder,
    height,
    /** fill 0..1 of the glass; index into MIX, or -1 for an empty mixture. */
    set(fill, index) {
      const h = height * Math.min(1, Math.max(0, fill));
      liquid.visible = top.visible = h > 0.001;
      liquid.scale.y = Math.max(0.001, h);
      top.position.y = h;
      if (index >= 0) ink.color.setStyle(MIX[index]);
      else ink.color.set(0x1a2740);
    },
  };
}

/** Share of A in the two amount springs as a MIX index, like the flat field. */
export function mixOf(a, b) {
  const x = Math.max(0, a);
  const y = Math.max(0, b);
  return x + y < 0.05 ? -1 : Math.min(100, ((x / (x + y)) * 100 + 0.5) | 0);
}

/** Exactly `teeth` teeth on a pitch circle of radius module·teeth/2; a tooth sits at angle 0. */
function gearShape(teeth, module) {
  const pitch = (module * teeth) / 2;
  const step = (Math.PI * 2) / teeth;
  const shape = new THREE.Shape();
  const corners = [
    [pitch - module, -0.34],
    [pitch + module * 0.85, -0.15],
    [pitch + module * 0.85, 0.15],
    [pitch - module, 0.34],
  ];
  for (let i = 0; i < teeth; i++) {
    for (const [r, part] of corners) {
      const a = (i + part) * step;
      if (i === 0 && part === -0.34) shape.moveTo(r * Math.cos(a), r * Math.sin(a));
      else shape.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
  }
  const bore = new THREE.Path();
  bore.absarc(0, 0, pitch * 0.2, 0, Math.PI * 2, true);
  shape.holes.push(bore);
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: Math.min(0.04, module * 0.2),
    bevelSegments: 2,
  });
}

function wheel(parent, color) {
  const holder = group(parent);
  const body = add(
    holder,
    new THREE.BufferGeometry(),
    metal(color, { emissive: color, emissiveIntensity: 0.22 }),
    0,
    0,
    -0.17,
  );
  const hub = add(
    holder,
    new THREE.CylinderGeometry(1, 1, 0.5, 24).rotateX(Math.PI / 2),
    metal(0x141c33),
  );
  const pointer = add(holder, new THREE.BoxGeometry(1, 0.09, 0.05), neon(0xffffff, 1), 0, 0, 0.28);
  return {
    holder,
    cut(teeth, module) {
      body.geometry.dispose();
      body.geometry = gearShape(teeth, module);
      const pitch = (module * teeth) / 2;
      hub.scale.set(pitch * 0.2, pitch * 0.2, 1);
      pointer.scale.x = pitch * 0.55;
      pointer.position.x = pitch * 0.42;
    },
  };
}

/** Two meshing drums. span caps the width of the pair, whatever the tooth counts. */
export function gearPair(parent, colorA = TEAL, colorB = AMBER) {
  const holder = group(parent);
  const a = wheel(holder, colorA);
  const b = wheel(holder, colorB);
  let teeth = [1, 1];
  let shape = "";
  return {
    holder,
    radius: [0, 0],
    centers: [0, 0],
    cut(teethA, teethB, span) {
      const module = Math.min(0.26, span / (teethA + teethB + 2));
      const key = `${teethA},${teethB},${module}`;
      if (key === shape) return this;
      shape = key;
      teeth = [teethA, teethB];
      a.cut(teethA, module);
      b.cut(teethB, module);
      const ra = (module * teethA) / 2;
      const rb = (module * teethB) / 2;
      a.holder.position.x = -rb;
      b.holder.position.x = ra;
      this.radius = [ra, rb];
      this.centers = [-rb, ra];
      return this;
    },
    /** Turn drum A by `angle`; drum B follows by the tooth ratio. */
    turn(angle) {
      a.holder.rotation.z = -angle;
      b.holder.rotation.z = Math.PI - Math.PI / teeth[1] + (angle * teeth[0]) / teeth[1];
    },
  };
}

/** A pipe through the given points, with beads of enzyme that travel while the pump runs. */
export function pipe(parent, color, sections = 3) {
  const holder = group(parent);
  const shell = metal(color, { emissive: color, emissiveIntensity: 0.3 });
  const bars = Array.from({ length: sections }, () => add(holder, rod(0.13), shell));
  const joints = Array.from({ length: sections - 1 }, () =>
    add(holder, new THREE.SphereGeometry(0.17, 12, 8), shell),
  );
  const beads = Array.from({ length: 7 }, () =>
    add(holder, new THREE.SphereGeometry(0.19, 10, 8), neon(color, 1.9)),
  );
  let path = [];
  return {
    holder,
    lay(points) {
      path = points;
      bars.forEach((bar, i) => stretch(bar, ...points[i], ...points[i + 1]));
      joints.forEach((joint, i) => joint.position.set(...points[i + 1]));
    },
    flow(time, on) {
      beads.forEach((bead, i) => {
        bead.visible = on && path.length > 1;
        if (!bead.visible) return;
        const along = ((time * 1.6 + i / beads.length) % 1) * (path.length - 1);
        const k = Math.min(path.length - 2, along | 0);
        const t = along - k;
        const [p, q] = [path[k], path[k + 1]];
        bead.position.set(
          p[0] + (q[0] - p[0]) * t,
          p[1] + (q[1] - p[1]) * t,
          p[2] + (q[2] - p[2]) * t,
        );
      });
    },
  };
}

export function lamp(parent, radius = 0.3) {
  const materials = LAMP.map((color, i) => neon(color, i ? 1.35 : 1));
  const bulb = add(parent, new THREE.SphereGeometry(radius, 20, 16), materials[0]);
  add(bulb, new THREE.TorusGeometry(radius * 1.35, radius * 0.18, 8, 32), metal(0x3c4c74));
  bulb.set = (state) => (bulb.material = materials[state]);
  return bulb;
}
