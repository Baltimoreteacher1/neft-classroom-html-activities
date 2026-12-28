// The Pulse Matrix observatory: particle chutes, the beam and its fulcrum, the data orbs, the
// elastic bands, clamps, box plot, gauge, sum bar and sorted strip. One data unit is one world
// unit, x = value - 6, and everything that reads against the scale sits close to the beam's plane.
import * as THREE from "three";
import { beamMaterial, neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";
import { add, dress, glow, group, label, metal, paint, rod } from "../core/kit3d.js";
import { MAX_N } from "./math.js";

export const X = (value) => value - 6;
export const FLOOR = -6.2;
export const SUM_Y = -5;
export const SUM_UNIT = 1 / 6;
export const BOX_Y = -1.55;
export const STRIP_Y = -3.15;
export const JAW_TOP = 4.2;

const many = (count, make) => Array.from({ length: count }, (_, i) => make(i));
const solid = (parent, color) => add(parent, rod(0.07), neon(color, 1.1));

function buildChutes(scene) {
  const holder = group(scene, 0, 7.5, -0.2);
  const funnel = new THREE.CylinderGeometry(0.4, 0.16, 0.6, 20, 1, true);
  const shell = metal(0x25355c, { side: THREE.DoubleSide });
  const lip = new THREE.TorusGeometry(0.4, 0.028, 6, 28);
  const rim = neon(0x73e7dc, 1);
  for (let v = 0; v <= 12; v++) {
    add(holder, funnel, shell, X(v), 0, 0);
    add(holder, lip, rim, X(v), 0.3, 0).rotation.x = Math.PI / 2;
  }
  add(holder, roundedBox(13.6, 0.14, 0.2, 0.05), metal(0x1b2645), 0, 0.42, -0.45);
  return holder;
}

/** The scale the orbs sit on. `beam` turns about the fulcrum; `scale` slides under it. */
function buildBeam(scene) {
  const pivot = group(scene);
  const scale = group(pivot);
  add(scale, roundedBox(12.9, 0.24, 0.5, 0.08), metal(0x3b5785), 0, -0.12, 0);
  add(scale, new THREE.BoxGeometry(12.7, 0.03, 0.02), neon(0x8fd8ff, 1.1), 0, 0.005, 0.26);
  const tick = new THREE.BoxGeometry(0.05, 0.2, 0.03);
  const ink = paint(0xdcebff);
  for (let v = 0; v <= 12; v++) {
    add(scale, tick, ink, X(v), -0.16, 0.27);
    const number = label(scale, { height: 0.56, aspect: 1.5 });
    number.set(String(v));
    number.position.set(X(v), -0.55, 0.27);
  }
  return { pivot, scale };
}

function buildSupports(scene) {
  const wedge = group(scene);
  const tip = add(
    wedge,
    new THREE.ConeGeometry(0.75, 0.95, 4),
    glow(0xffd166, 0.45),
    0,
    -1.32,
    -0.1,
  );
  tip.rotation.y = Math.PI / 4;
  add(
    wedge,
    new THREE.CylinderGeometry(0.2, 0.34, -FLOOR - 1.75, 16),
    metal(0x2a3553),
    0,
    (FLOOR - 1.75) / 2,
    -0.9,
  );
  add(wedge, new THREE.CylinderGeometry(1, 1.2, 0.25, 32), metal(0x1f2b4a), 0, FLOOR + 0.12, -0.9);
  const posts = group(scene);
  for (const side of [-1, 1]) {
    add(
      posts,
      roundedBox(0.4, -FLOOR - 0.25, 0.5, 0.1),
      metal(0x24365c),
      side * 7.05,
      (FLOOR - 0.25) / 2,
      -0.4,
    );
    add(posts, roundedBox(0.8, 0.22, 0.6, 0.06), neon(0x49e0d0, 0.8), side * 6.75, -0.36, -0.2);
  }
  return { wedge, tip, posts };
}

function buildOrbs(scene) {
  const shape = new THREE.SphereGeometry(0.33, 24, 18);
  const halo = new THREE.TorusGeometry(0.42, 0.016, 6, 32);
  const idle = glow(0x5ba7ff, 0.55, { metalness: 0.3 });
  const done = glow(0x62e08a, 0.6, { metalness: 0.3 });
  const orbs = many(MAX_N, () => {
    const orb = add(scene, shape, idle);
    add(orb, halo, neon(0xb8c7ff, 0.8));
    add(orb, new THREE.SphereGeometry(0.07, 8, 6), neon(0xffffff, 1.3), -0.11, 0.13, 0.29);
    return orb;
  });
  return { orbs, idle, done };
}

/** Balance mode's pull bars, one per orb, hanging from the orb's place on the beam. */
function buildPulls(scene) {
  const left = paint(0x7fb2ff);
  const right = paint(0xf2a65a);
  return { pulls: many(MAX_N, () => add(scene, rod(0.055), left)), left, right };
}

function buildTension(scene) {
  const holder = group(scene);
  const colors = [0x7bdc8f, 0xc6e07a, 0xf2d45a, 0xf2a65a, 0xff6b6b].map((c) => neon(c, 1.05));
  const faded = paint(0x46587c);
  const bands = many(MAX_N, () => ({
    drop: add(holder, rod(0.014), paint(0x3b5785)),
    band: add(holder, rod(0.085), colors[0]),
    knob: add(holder, new THREE.SphereGeometry(0.13, 12, 8), colors[0]),
    number: label(holder, {
      height: 0.34,
      aspect: 1.4,
      color: "#ffd166",
      back: "rgba(5,10,24,.85)",
    }),
  }));
  const mean = add(holder, rod(0.035), neon(0x46c2b8, 1.3));
  const zone = add(
    holder,
    new THREE.BoxGeometry(1, 4.6, 0.06),
    paint(0x46c2b8, { transparent: true, opacity: 0.2, depthWrite: false }),
    0,
    2.3,
    -0.5,
  );
  const edges = many(2, () =>
    add(holder, new THREE.BoxGeometry(0.05, 4.6, 0.08), neon(0x46c2b8, 1.1)),
  );

  const gauge = group(holder);
  add(gauge, new THREE.CircleGeometry(1.25, 40, 0, Math.PI), metal(0x111a2e), 0, 0, -0.08);
  add(gauge, new THREE.TorusGeometry(1, 0.07, 8, 40, Math.PI), neon(0x3f6dc0, 1.1));
  for (let i = 0; i <= 6; i++) {
    const a = (Math.PI * i) / 6;
    const mark = add(
      gauge,
      new THREE.BoxGeometry(0.2, 0.04, 0.02),
      paint(0xa9b6d3),
      Math.cos(a) * 0.86,
      Math.sin(a) * 0.86,
      0.02,
    );
    mark.rotation.z = a;
  }
  const needle = group(gauge, 0, 0, 0.08);
  add(needle, roundedBox(0.92, 0.07, 0.04, 0.02), neon(0xffd166, 1.4), 0.46, 0, 0);
  add(needle, new THREE.SphereGeometry(0.11, 12, 10), neon(0xffd166, 1.2));

  const sum = group(holder);
  const bar = add(sum, new THREE.BoxGeometry(1, 0.3, 0.3), glow(0xf2a65a, 0.55));
  const gaps = many(MAX_N - 1, () =>
    add(sum, new THREE.BoxGeometry(0.06, 0.42, 0.36), paint(0x05080f)),
  );
  const tick = new THREE.BoxGeometry(0.02, 0.14, 0.02);
  for (let u = 0; u <= 70; u++) {
    const major = u % 5 === 0;
    const mark = add(
      sum,
      tick,
      paint(0xa9b6d3),
      X(0) + u * SUM_UNIT,
      SUM_Y - (major ? 0.3 : 0.24),
      0.16,
    );
    mark.scale.y = major ? 1.7 : 1;
    if (u % 10 !== 0) continue;
    const number = label(sum, { height: 0.42, aspect: 1.5 });
    number.set(String(u));
    number.position.set(X(0) + u * SUM_UNIT, SUM_Y - 0.66, 0.16);
  }
  return { holder, bands, colors, faded, mean, zone, edges, gauge, needle, sum, bar, gaps };
}

function buildClamps(scene) {
  const holder = group(scene);
  const jaws = [
    ["Q1", 0x7fb2ff],
    ["M", 0xffd166],
    ["Q3", 0x7fb2ff],
  ].map(([name, color]) => {
    const jaw = group(holder);
    add(jaw, roundedBox(0.11, JAW_TOP, 0.11, 0.04), neon(color, 1.1), 0, JAW_TOP / 2 + 0.02, -0.42);
    add(
      jaw,
      roundedBox(0.2, 0.34, 0.9, 0.05),
      metal(color, { emissive: color, emissiveIntensity: 0.3 }),
      0,
      0.17,
      -0.42,
    );
    add(jaw, roundedBox(0.8, 0.22, 0.3, 0.07), metal(0x8697bd), 0, JAW_TOP, -0.42);
    const tag = label(jaw, {
      height: 0.56,
      aspect: 1.6,
      color: "#06101f",
      back: `#${color.toString(16)}`,
    });
    tag.set(name);
    tag.position.set(0, JAW_TOP + (name === "M" ? 0.95 : 0.48), 0);
    return jaw;
  });

  const box = group(holder, 0, BOX_Y, 0.2);
  const green = neon(0x7bdc8f, 1.1);
  const body = add(
    box,
    new THREE.BoxGeometry(1, 0.8, 0.4),
    paint(0x7bdc8f, { transparent: true, opacity: 0.28, depthWrite: false }),
  );
  const whisker = many(2, () => add(box, rod(0.04), green));
  const edge = many(2, () => add(box, rod(0.04), green));
  const caps = many(2, () => add(box, new THREE.BoxGeometry(0.09, 0.55, 0.09), green));
  const middle = add(box, new THREE.BoxGeometry(0.1, 0.92, 0.46), neon(0xffd166, 1.2));
  const sides = many(2, () => add(box, new THREE.BoxGeometry(0.08, 0.86, 0.44), green));

  const strip = group(holder, 0, STRIP_Y, 0);
  const beadShape = new THREE.CylinderGeometry(0.4, 0.4, 0.22, 32).rotateX(Math.PI / 2);
  const live = glow(0xb8c7ff, 0.3);
  const crossed = metal(0x1c2540);
  const ring = new THREE.TorusGeometry(0.5, 0.05, 8, 40);
  const gold = neon(0xffd166, 1.2);
  const blue = neon(0x7fb2ff, 1.3);
  const beads = many(MAX_N, () => {
    const bead = group(strip);
    const disc = add(bead, beadShape, live);
    const number = label(bead, { height: 0.5, aspect: 1.3, color: "#071022" });
    number.position.z = 0.13;
    const halo = add(bead, ring, gold, 0, 0, 0.05);
    return { bead, disc, number, halo };
  });
  const splits = many(3, (i) => add(strip, rod(0.03), i ? blue : gold));
  return {
    holder,
    jaws,
    box,
    body,
    whisker,
    edge,
    caps,
    middle,
    sides,
    strip,
    beads,
    live,
    crossed,
    gold,
    blue,
    splits,
    solid,
  };
}

export function buildWorld(stage) {
  const { scene } = stage;
  dress(stage, { top: 0x04071a, horizon: 0x122336, glow: 0x3a55c8, grid: 0x1d87ff, floor: FLOOR });
  const flare = add(
    scene,
    new THREE.CylinderGeometry(0.5, 0.9, 7, 32, 1, true),
    beamMaterial(0x73e7dc),
    0,
    3.5,
    -0.6,
  );
  flare.visible = false;
  return {
    flare,
    chutes: buildChutes(scene),
    ...buildBeam(scene),
    ...buildSupports(scene),
    ...buildOrbs(scene),
    ...buildPulls(scene),
    tension: buildTension(scene),
    clamps: buildClamps(scene),
  };
}
