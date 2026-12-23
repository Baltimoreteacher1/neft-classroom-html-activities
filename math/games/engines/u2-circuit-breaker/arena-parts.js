// Circuit Breaker hardware: digit chips, odometer drums, jumping arcs and decimal pins.
import * as THREE from "three";
import { neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";
import { add, group, label, metal, paint, rod, stretch } from "../core/kit3d.js";

export const GOLD = 0xffd166;
export const RED = 0xff6b6b;

export const many = (count, make) => Array.from({ length: count }, (_, i) => make(i));

const skins = new Map();
const skin = (color) => {
  if (!skins.has(color))
    skins.set(color, metal(color, { emissive: color, emissiveIntensity: 0.45, metalness: 0.4 }));
  return skins.get(color);
};

/** A raised tile with a glyph. show("") hides it. */
export function chip(parent, width = 1.1, height = 0.95, depth = 0.35) {
  const holder = group(parent);
  const body = add(holder, roundedBox(width, height, depth, 0.12), skin(0x24365c));
  const face = label(holder, { height: height * 0.86, aspect: (width * 0.92) / (height * 0.86) });
  face.position.z = depth / 2 + 0.02;
  holder.show = (glyph, color = 0x24365c, ink = "#eef4ff") => {
    holder.visible = glyph !== "";
    body.material = skin(color);
    face.set(glyph, ink);
    return holder;
  };
  holder.visible = false;
  return holder;
}

const STEP = Math.PI / 5;
const AXLE = 0.82;

/** A number wheel: ten digits round a drum, read through a window so only one shows. */
export function drum(parent, width = 1.05) {
  const holder = group(parent);
  const spin = group(holder, 0, 0, -AXLE);
  add(
    spin,
    new THREE.CylinderGeometry(AXLE - 0.04, AXLE - 0.04, width * 0.9, 24).rotateZ(Math.PI / 2),
    metal(0x141d36),
  );
  const faces = many(10, (digit) => {
    const spoke = group(spin);
    spoke.rotation.x = digit * STEP;
    const face = label(spoke, { height: 0.56, aspect: 1.3 });
    face.position.z = AXLE;
    face.set(String(digit), "#ffffff");
    face.material.color.set("#46c2b8");
    return face;
  });
  const hood = metal(0x2c3a62);
  for (const side of [-1, 1]) {
    add(holder, roundedBox(width, 0.34, 0.3, 0.06), hood, 0, side * 0.55, 0.02);
    add(holder, roundedBox(0.09, 1.42, 0.34, 0.03), hood, (side * width) / 2, 0, 0.02);
  }
  const glowBar = add(
    holder,
    new THREE.BoxGeometry(width * 0.86, 0.035, 0.02),
    neon(0x46c2b8, 1),
    0,
    -0.37,
    0.19,
  );
  let angle = 0;
  let ink = "";
  holder.tint = (color) => {
    if (color === ink) return;
    ink = color;
    for (const face of faces) face.material.color.set(color);
    glowBar.material.color.set(color);
  };
  /** Turn toward a digit; dt of 0 jumps straight there. */
  holder.turn = (digit, dt) => {
    const goal = -digit * STEP;
    angle = dt ? angle + (goal - angle) * (1 - Math.exp(-14 * dt)) : goal;
    spin.rotation.x = angle;
    // Only the digit in the window and its neighbors: the rest would peek over the hood.
    faces.forEach((face, i) => (face.visible = Math.cos(i * STEP + angle) > 0.75));
  };
  return holder;
}

/** A glowing decimal point. */
export function pin(parent, color = GOLD, radius = 0.15) {
  const ball = add(parent, new THREE.SphereGeometry(radius, 16, 12), neon(color, 1.4));
  ball.tint = (next) => ball.material.color.set(next).multiplyScalar(1.4);
  return ball;
}

/** Lightning from one point to another. It only jumps about while motion is on. */
export function arc(parent, links = 9) {
  const material = neon(RED, 2);
  const bars = many(links, () => add(parent, rod(0.04), material));
  let clock = 0;
  return {
    hide() {
      for (const bar of bars) bar.visible = false;
    },
    strike(ax, ay, az, bx, by, time) {
      clock = Math.floor(time * 16);
      let px = ax;
      let py = ay;
      for (let k = 1; k <= links; k++) {
        const t = k / links;
        const jolt =
          k === links
            ? 0
            : (k % 2 ? 1 : -1) * (0.14 + 0.1 * Math.abs(Math.sin(clock * 2.1 + k * 3.7)));
        const x = ax + (bx - ax) * t;
        const y = ay + (by - ay) * t + jolt;
        stretch(bars[k - 1], px, py, az, x, y, az);
        px = x;
        py = y;
      }
    },
  };
}

/** The grounding bar, which is the decimal point, with its earth symbol underneath. */
export function groundBar(parent, x, top, bottom) {
  const holder = group(parent, x, 0, -0.55);
  const core = add(
    holder,
    roundedBox(0.2, top - bottom, 0.2, 0.08),
    neon(GOLD, 0.75),
    0,
    (top + bottom) / 2,
    0,
  );
  [1, 0.66, 0.34].forEach((w, i) =>
    add(holder, roundedBox(w, 0.09, 0.14, 0.03), neon(GOLD, 0.9), 0, bottom - 0.16 - i * 0.2, 0),
  );
  holder.lit = (on) => core.material.color.set(GOLD).multiplyScalar(on ? 1.7 : 0.7);
  return holder;
}

export const trace = (parent, x, top, bottom, color) =>
  add(
    parent,
    new THREE.BoxGeometry(0.05, top - bottom, 0.05),
    paint(color, { transparent: true, opacity: 0.55 }),
    x,
    (top + bottom) / 2,
    -0.62,
  );
