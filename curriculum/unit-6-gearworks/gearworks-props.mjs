// Models for the Gearworks arena. Pure geometry and materials: no game rules live here.
import * as THREE from "three";
import { beamMaterial, gearGeometry, holoMaterial, neon, roundedBox } from "../../shared/arena3d/kit.mjs";

export function createMaterials(accent) {
  const metal = (color, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, metalness: 0.78, roughness: 0.36, envMapIntensity: 1.1, ...extra });
  const glow = (color, strength = 1.5) =>
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: strength, metalness: 0.2, roughness: 0.4 });
  return {
    tileA: metal(0x3a5478, { roughness: 0.42, metalness: 0.62 }),
    tileB: metal(0x4d6c94, { roughness: 0.38, metalness: 0.62 }),
    steel: metal(0x6d89a8),
    hull: metal(0x16233c, { roughness: 0.5 }),
    dark: metal(0x0b1224, { roughness: 0.3 }),
    accent: glow(accent, 1.3),
    gold: glow(0xffb52e, 1.25),
    goldMetal: metal(0xffc552, { roughness: 0.24, emissive: 0x7a4200, emissiveIntensity: 0.55 }),
    hot: glow(0xff4a32, 1.9),
    teal: glow(0x24e0c8, 1.4),
    off: metal(0x2a3550, { roughness: 0.6 }),
    accentLine: neon(accent, 1.7),
    trackLine: neon(accent, 0.75),
    whiteLine: neon(0xdff6ff, 1.6),
  };
}

const geometries = new Map();
/** Geometry is shared by shape, so a 42-tile floor costs one buffer. */
function shared(key, build) {
  if (!geometries.has(key)) geometries.set(key, build());
  return geometries.get(key);
}
export function releaseGeometry() {
  for (const geometry of geometries.values()) geometry.dispose();
  geometries.clear();
}

export function mesh(parent, geometry, material, [x, y, z] = [0, 0, 0], { cast = true, receive = true } = {}) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  object.castShadow = cast;
  object.receiveShadow = receive;
  parent.add(object);
  return object;
}
export const block = (parent, material, at, [w, h, d], radius = 0.05, options) =>
  mesh(parent, shared(`box:${w},${h},${d},${radius}`, () => roundedBox(w, h, d, radius, 2)), material, at, options);
const cylinder = (top, bottom, height, sides = 24, open = false) =>
  shared(`cyl:${top},${bottom},${height},${sides},${open}`, () => new THREE.CylinderGeometry(top, bottom, height, sides, 1, open));
const torus = (radius, tube, arc = Math.PI * 2) =>
  shared(`torus:${radius},${tube},${arc}`, () => new THREE.TorusGeometry(radius, tube, 8, 48, arc));
const sphere = (radius, detail = 24) => shared(`sphere:${radius}`, () => new THREE.SphereGeometry(radius, detail, detail));
const gear = (radius, options) => shared(`gear:${radius},${JSON.stringify(options)}`, () => gearGeometry(radius, options));
const flat = { cast: false, receive: false };

export function buildTile(parent, m, even) {
  block(parent, even ? m.tileA : m.tileB, [0, -0.11, 0], [0.945, 0.22, 0.945], 0.07, { cast: false, receive: true });
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    mesh(parent, cylinder(0.022, 0.022, 0.012, 8), m.steel, [dx * 0.37, 0.004, dz * 0.37], flat);
  }
}

export function buildWall(parent, m, index) {
  block(parent, m.hull, [0, 0.29, 0], [0.9, 0.58, 0.9], 0.11);
  block(parent, m.steel, [0, 0.61, 0], [0.74, 0.08, 0.74], 0.035);
  for (const x of [-0.2, 0, 0.2]) mesh(parent, shared("vent", () => new THREE.BoxGeometry(0.09, 0.26, 0.012)), m.accentLine, [x, 0.3, 0.452], flat);
  if (index % 2) return null;
  const fan = mesh(parent, gear(0.25, { teeth: 8, tooth: 0.3, thickness: 0.05 }), m.steel, [0, 0.69, 0]);
  return fan;
}

export function buildWire(parent, m) {
  block(parent, m.dark, [0, 0.005, 0], [0.82, 0.02, 0.9], 0.008, { cast: false, receive: true });
  for (const z of [-0.41, 0.41]) {
    for (const x of [-0.29, 0, 0.29]) {
      mesh(parent, cylinder(0.035, 0.055, 0.17, 10), m.steel, [x, 0.085, z]);
      mesh(parent, sphere(0.04, 10), m.whiteLine, [x, 0.19, z], flat);
    }
  }
  // Arcs are flat ribbons whose points jitter every frame.
  const material = neon(0xff6a3d, 3);
  material.side = THREE.DoubleSide;
  return [-0.29, 0, 0.29].map((x) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(9 * 2 * 3), 3));
    const index = [];
    for (let i = 0; i < 8; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    geometry.setIndex(index);
    const arc = mesh(parent, geometry, material, [x, 0.19, 0], flat);
    arc.frustumCulled = false;
    return arc;
  });
}

export function shapeArc(arc, time, live) {
  const points = arc.geometry.attributes.position;
  for (let i = 0; i < 9; i++) {
    const ends = i === 0 || i === 8 ? 0 : 1;
    const jx = live ? Math.sin(time * 47 + i * 12.9 + arc.id) * 0.07 * ends : 0;
    const jy = live ? Math.sin(time * 61 + i * 7.3 + arc.id * 3) * 0.06 * ends : -0.15 * ends;
    const z = -0.41 + (i / 8) * 0.82;
    const half = live ? 0.018 : 0.007;
    points.setXYZ(i * 2, jx - half, jy, z);
    points.setXYZ(i * 2 + 1, jx + half, jy, z);
  }
  points.needsUpdate = true;
}

export function buildMachine(parent, m) {
  mesh(parent, cylinder(0.36, 0.43, 0.18, 6), m.hull, [0, 0.09, 0]);
  mesh(parent, cylinder(0.27, 0.3, 0.12, 6), m.steel, [0, 0.23, 0]);
  const collar = mesh(parent, torus(0.3, 0.018), m.accentLine, [0, 0.29, 0], flat);
  collar.rotation.x = Math.PI / 2;
  const rotor = mesh(parent, gear(0.4, { teeth: 14, tooth: 0.12, hole: 0.78, thickness: 0.05 }), m.goldMetal, [0, 0.34, 0]);
  const core = mesh(parent, shared("core", () => new THREE.IcosahedronGeometry(0.17, 0)), m.gold, [0, 0.66, 0]);
  const orbit = mesh(parent, torus(0.27, 0.012), m.whiteLine, [0, 0.66, 0], flat);
  const beam = mesh(parent, cylinder(0.2, 0.3, 1.5, 24, true), beamMaterial(0xffc14d, { opacity: 0.45 }), [0, 1.05, 0], flat);
  const lamps = [-0.19, 0, 0.19].map((x) => block(parent, m.off, [x, 0.13, 0.41], [0.12, 0.09, 0.06], 0.02, flat));
  return { group: parent, rotor, core, orbit, beam, lamps, state: "waiting" };
}

export function buildTerminal(parent, m, boss) {
  block(parent, m.hull, [0, 0.07, 0], [0.92, 0.14, 0.7], 0.05);
  for (const x of [-0.36, 0.36]) {
    block(parent, m.steel, [x, 0.55, 0], [0.14, 0.86, 0.22], 0.05);
    mesh(parent, shared("post-light", () => new THREE.BoxGeometry(0.025, 0.6, 0.012)), m.accentLine, [x, 0.55, 0.116], flat);
  }
  block(parent, m.steel, [0, 1.03, 0], [0.88, 0.16, 0.26], 0.06);
  const material = holoMaterial(0xff4a32, { opacity: 0.85, lines: 9 });
  const field = mesh(parent, shared("field", () => new THREE.PlaneGeometry(0.58, 0.8)), material, [0, 0.55, 0], flat);
  const lock = mesh(parent, torus(0.15, 0.03), m.hot, [0, 0.55, 0.05], flat);
  let reactor = null;
  if (boss) {
    reactor = new THREE.Group();
    reactor.position.set(0, 1.55, 0);
    parent.add(reactor);
    mesh(reactor, shared("boss", () => new THREE.IcosahedronGeometry(0.26, 1)), m.hot, [0, 0, 0], flat);
    for (const tilt of [0.4, 1.7]) {
      const ring = mesh(reactor, torus(0.42, 0.022), m.goldMetal, [0, 0, 0], flat);
      ring.rotation.x = tilt;
    }
  }
  return { field, material, lock, reactor };
}

export function buildScrap(parent, m) {
  const holder = new THREE.Group();
  holder.position.y = 0.36;
  parent.add(holder);
  const wheel = mesh(holder, gear(0.21, { teeth: 9, tooth: 0.22, thickness: 0.07 }), m.goldMetal);
  wheel.rotation.x = Math.PI / 2 - 0.3;
  const halo = mesh(parent, torus(0.25, 0.01), m.gold, [0, 0.02, 0], flat);
  halo.rotation.x = Math.PI / 2;
  return { holder, halo };
}

export function buildBoost(parent) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec2 vUv;
      void main() {
        float v = fract(vUv.y * 2.5 + abs(vUv.x - 0.5) * 2.2 - uTime * 1.6);
        float chevron = smoothstep(0.0, 0.1, v) * (1.0 - smoothstep(0.34, 0.46, v));
        float edge = smoothstep(0.5, 0.3, abs(vUv.x - 0.5));
        gl_FragColor = vec4(vec3(0.1, 0.95, 0.85) * (1.6 * chevron + 0.12), (chevron * 0.9 + 0.12) * edge);
      }
    `,
  });
  const pad = mesh(parent, shared("pad", () => new THREE.PlaneGeometry(0.66, 0.74)), material, [0, 0.012, 0], flat);
  pad.rotation.x = -Math.PI / 2;
  return material;
}

export function buildDrone(m) {
  const group = new THREE.Group();
  const hover = new THREE.Group();
  hover.position.y = 0.62;
  group.add(hover);
  mesh(hover, sphere(0.19), m.dark);
  const eye = mesh(hover, sphere(0.085, 16), m.hot, [0, 0.01, 0.145], flat);
  const ring = mesh(hover, torus(0.3, 0.028), m.steel);
  ring.rotation.x = Math.PI / 2;
  const blades = new THREE.Group();
  hover.add(blades);
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const spike = mesh(blades, shared("spike", () => new THREE.ConeGeometry(0.055, 0.2, 8)), m.hot, [Math.cos(angle) * 0.38, 0, Math.sin(angle) * 0.38], flat);
    spike.rotation.set(0, -angle, -Math.PI / 2);
  }
  const cone = beamMaterial(0xff4a32, { opacity: 0.38 });
  const light = mesh(group, cylinder(0.04, 0.42, 0.55, 24, true), cone, [0, 0.29, 0], flat);
  light.rotation.x = Math.PI;
  light.position.y = 0.3;
  const spot = mesh(group, shared("spot", () => new THREE.RingGeometry(0.3, 0.42, 32)), neon(0xff4a32, 1.4), [0, 0.016, 0], flat);
  spot.rotation.x = -Math.PI / 2;
  const shell = mesh(hover, shared("ice", () => new THREE.IcosahedronGeometry(0.46, 0)), holoMaterial(0x49e6ff, { opacity: 0.55, lines: 6 }), [0, 0, 0], flat);
  shell.visible = false;
  return { group, hover, eye, ring, blades, light, cone, spot, shell };
}

export function buildGoal(m) {
  const group = new THREE.Group();
  const beam = mesh(group, cylinder(0.34, 0.46, 2.6, 32, true), beamMaterial(0xffc94a, { opacity: 0.62 }), [0, 1.3, 0], flat);
  const pointer = mesh(group, shared("pointer", () => new THREE.OctahedronGeometry(0.22, 0)), m.gold, [0, 1.75, 0], flat);
  pointer.scale.y = 1.5;
  const rings = [0, 1].map(() => {
    const ring = mesh(group, torus(0.5, 0.022), neon(0xffc94a, 2), [0, 0.03, 0], flat);
    ring.rotation.x = Math.PI / 2;
    ring.material.transparent = true;
    return ring;
  });
  group.visible = false;
  return { group, beam, pointer, rings };
}

export function buildCursor() {
  const outline = (half, radius) => {
    const path = new THREE.Shape();
    const k = half - radius;
    path.absarc(k, k, radius, 0, Math.PI / 2);
    path.absarc(-k, k, radius, Math.PI / 2, Math.PI);
    path.absarc(-k, -k, radius, Math.PI, Math.PI * 1.5);
    path.absarc(k, -k, radius, Math.PI * 1.5, Math.PI * 2);
    return path;
  };
  const shape = outline(0.47, 0.13);
  shape.holes.push(outline(0.4, 0.09));
  const cursor = new THREE.Mesh(new THREE.ShapeGeometry(shape, 8), neon(0xffd56b, 2.4));
  cursor.rotation.x = -Math.PI / 2;
  cursor.position.y = 0.02;
  cursor.visible = false;
  return cursor;
}

/** The floating deck the floor sits on: hull, light strips, thrusters. */
export function buildDeck(parent, m, columns, rows) {
  const deck = new THREE.Group();
  deck.position.set((columns - 1) / 2, 0, (rows - 1) / 2);
  parent.add(deck);
  const w = columns + 0.5;
  const d = rows + 0.5;
  block(deck, m.hull, [0, -0.5, 0], [w, 0.54, d], 0.2);
  block(deck, m.dark, [0, -0.92, 0], [w - 1.4, 0.36, d - 1.4], 0.16);
  const strip = (at, size) => mesh(deck, new THREE.BoxGeometry(...size), m.accentLine, at, flat);
  strip([0, -0.46, d / 2 + 0.005], [w - 0.7, 0.045, 0.02]);
  strip([0, -0.46, -d / 2 - 0.005], [w - 0.7, 0.045, 0.02]);
  strip([w / 2 + 0.005, -0.46, 0], [0.02, 0.045, d - 0.7]);
  strip([-w / 2 - 0.005, -0.46, 0], [0.02, 0.045, d - 0.7]);
  const jets = [];
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const at = [x * (w / 2 - 0.9), -1.2, z * (d / 2 - 0.9)];
    mesh(deck, cylinder(0.3, 0.22, 0.28, 16), m.steel, at);
    const flame = mesh(deck, cylinder(0.2, 0.02, 1.4, 16, true), beamMaterial(0x49d8ff, { opacity: 0.8 }), [at[0], at[1] - 0.82, at[2]], flat);
    flame.rotation.x = Math.PI;
    jets.push(flame);
  }
  return { deck, jets };
}

/** Distant towers and two great rings, so the camera always has something to move against. */
export function buildHorizon(parent, m, center) {
  const rings = [
    [7.4, 0.035, [1.45, 0.12, 0]],
    [9.2, 0.02, [1.72, -0.2, 0]],
  ].map(([radius, tube, rotation]) => {
    const ring = mesh(parent, torus(radius, tube), m.trackLine, [center.x, -1.9, center.z], flat);
    ring.rotation.set(...rotation);
    return ring;
  });
  const towers = [[-8, -6, 6.5], [-4.5, -9.5, 4], [1, -11, 8], [7, -9, 5], [13, -5, 7], [-10, 0, 4.5], [15, 1, 4]];
  const lights = [];
  for (const [x, z, h] of towers) {
    block(parent, m.hull, [x, h / 2 - 5, z], [1.1, h, 1.1], 0.16, flat);
    block(parent, m.steel, [x, h - 4.9, z], [0.7, 0.2, 0.7], 0.08, flat);
    for (let y = -3.6; y < h - 5.4; y += 1.1) {
      mesh(parent, shared("window", () => new THREE.BoxGeometry(0.62, 0.05, 0.02)), m.accentLine, [x, y, z + 0.57], flat);
    }
    lights.push(mesh(parent, sphere(0.09, 10), m.hot, [x, h - 4.65, z], flat));
  }
  return { rings, lights };
}
