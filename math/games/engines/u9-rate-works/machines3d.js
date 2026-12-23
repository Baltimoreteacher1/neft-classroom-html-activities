// Rate Works models: the five machines, the supply boat and the works floor.
// Geometry and materials only; no game rules live here.
import * as THREE from "three";
import { beamMaterial, gearGeometry, neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";

export const TONE = {
  teal: 0x22d9cc,
  amber: 0xffc857,
  coral: 0xff5c4d,
  cream: 0xf7f4ec,
  sky: 0x4db8ff,
  good: 0x3df5a0,
};

/** What each machine makes. Two colors so consecutive turns read as separate groups. */
export const ITEMS = {
  lantern: {
    colors: [0xffc857, 0x35e6d4],
    lift: 0.075,
    make: () => new THREE.CylinderGeometry(0.052, 0.07, 0.15, 6),
  },
  rope: {
    colors: [0xe8a860, 0x35e6d4],
    lift: 0.035,
    make: () => new THREE.TorusGeometry(0.052, 0.028, 8, 14).rotateX(Math.PI / 2),
  },
  water: {
    colors: [0x3aa8ff, 0xf2f7ff],
    lift: 0.075,
    make: () => new THREE.CylinderGeometry(0.06, 0.06, 0.15, 12),
  },
  bread: {
    colors: [0xf0953c, 0xffe6b0],
    lift: 0.05,
    make: () => new THREE.CapsuleGeometry(0.048, 0.07, 4, 10).rotateZ(Math.PI / 2),
  },
  coin: {
    colors: [0xffd24a, 0x9fd8ff],
    lift: 0.03,
    make: () => new THREE.CylinderGeometry(0.075, 0.075, 0.04, 16),
  },
};

export function createMaterials() {
  const metal = (color, extra = {}) =>
    new THREE.MeshStandardMaterial({
      color,
      metalness: 0.72,
      roughness: 0.36,
      envMapIntensity: 1.1,
      ...extra,
    });
  const glow = (color, strength = 1.5) =>
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: strength,
      metalness: 0.2,
      roughness: 0.4,
    });
  return {
    deck: metal(0x24405f, { roughness: 0.48, metalness: 0.6 }),
    panel: metal(0x31547a, { roughness: 0.42, metalness: 0.6 }),
    hull: metal(0x172a46, { roughness: 0.46 }),
    dark: metal(0x0a1323, { roughness: 0.28 }),
    shell: metal(0xdfe8f2, { metalness: 0.28, roughness: 0.34 }),
    steel: metal(0x8ea6c2),
    gold: metal(0xffc552, { roughness: 0.24, emissive: 0x6a3a00, emissiveIntensity: 0.6 }),
    clay: metal(0xc4683f, { metalness: 0.25, roughness: 0.55 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0xbfe6ff,
      metalness: 0.1,
      roughness: 0.08,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    }),
    teal: glow(TONE.teal, 1.3),
    amber: glow(TONE.amber, 1.2),
    water: glow(0x2f8fff, 0.9),
    ember: glow(0xff7a2a, 1.4),
    tealLine: neon(TONE.teal, 1.6),
    amberLine: neon(TONE.amber, 1.5),
    dimLine: neon(TONE.teal, 0.55),
    redLine: neon(TONE.coral, 2),
  };
}

const geometries = new Map();
/** Geometry is shared by shape, so five machines cost one set of buffers. */
function shared(key, build) {
  if (!geometries.has(key)) geometries.set(key, build());
  return geometries.get(key);
}
export function releaseGeometry() {
  for (const geometry of geometries.values()) geometry.dispose();
  geometries.clear();
}

function mesh(
  parent,
  geometry,
  material,
  [x, y, z] = [0, 0, 0],
  { cast = true, receive = true } = {},
) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  object.castShadow = cast;
  object.receiveShadow = receive;
  parent.add(object);
  return object;
}
const flat = { cast: false, receive: false };
const block = (parent, material, at, [w, h, d], radius = 0.06, options) =>
  mesh(
    parent,
    shared(`box:${w},${h},${d},${radius}`, () => roundedBox(w, h, d, radius, 2)),
    material,
    at,
    options,
  );
const tube = (parent, material, at, top, bottom, height, sides = 24, open = false) =>
  mesh(
    parent,
    shared(
      `cyl:${top},${bottom},${height},${sides},${open}`,
      () => new THREE.CylinderGeometry(top, bottom, height, sides, 1, open),
    ),
    material,
    at,
  );
const ball = (parent, material, at, radius, options) =>
  mesh(
    parent,
    shared(`ball:${radius}`, () => new THREE.SphereGeometry(radius, 20, 14)),
    material,
    at,
    options,
  );
const ring = (parent, material, at, radius, thickness, options = flat) =>
  mesh(
    parent,
    shared(`ring:${radius},${thickness}`, () => new THREE.TorusGeometry(radius, thickness, 8, 48)),
    material,
    at,
    options,
  );

/** A canvas drawn once into a glowing screen face. */
function screenFace(parent, at, [w, h], draw) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = Math.round((256 * h) / w);
  draw(canvas.getContext("2d"), canvas.width, canvas.height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return mesh(
    parent,
    shared(`face:${w},${h}`, () => new THREE.PlaneGeometry(w, h)),
    new THREE.MeshBasicMaterial({ map }),
    at,
    flat,
  );
}

/** A proportional relationship, drawn without numbers so it never gives a rate away. */
function drawPlot(g, w, h) {
  g.fillStyle = "#07182b";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#2b5d7a";
  g.lineWidth = 2;
  for (let x = 24; x < w; x += 36) g.strokeRect(x, 12, 0.5, h - 36);
  g.strokeStyle = "#9fd8ff";
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(24, 10);
  g.lineTo(24, h - 24);
  g.lineTo(w - 12, h - 24);
  g.stroke();
  g.fillStyle = "#35e6d4";
  for (let i = 1; i <= 4; i++) {
    g.beginPath();
    g.arc(24 + i * 46, h - 24 - i * ((h - 52) / 4), 9, 0, Math.PI * 2);
    g.fill();
  }
}

function drawEquals(g, w, h) {
  g.fillStyle = "#07182b";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#ffc857";
  g.font = `900 ${Math.round(h * 0.9)}px system-ui, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("=", w / 2, h / 2);
}

/** The part that makes each machine recognisable. Returns how it moves during one turn. */
const SIGNATURE = {
  lantern(g, m) {
    for (const x of [-0.34, 0.34]) tube(g, m.steel, [x, 0.42, 0], 0.035, 0.035, 0.84, 10);
    block(g, m.hull, [0, 0.86, 0], [0.84, 0.14, 0.34], 0.05);
    tube(g, m.amber, [0, 0.19, 0], 0.17, 0.2, 0.32, 6);
    tube(g, m.dark, [0, 0.38, 0], 0.12, 0.17, 0.06, 6);
    const press = block(g, m.gold, [0, 0.66, 0], [0.5, 0.16, 0.3], 0.05);
    return (phase) => {
      press.position.y = 0.66 - Math.sin(phase * Math.PI) * 0.2;
    };
  },
  rope(g, m) {
    for (const x of [-0.42, 0.42]) block(g, m.hull, [x, 0.3, 0], [0.12, 0.6, 0.4], 0.04);
    const drum = new THREE.Group();
    drum.position.y = 0.42;
    g.add(drum);
    tube(drum, m.clay, [0, 0, 0], 0.27, 0.27, 0.7, 20).rotation.z = Math.PI / 2;
    for (let x = -0.24; x <= 0.25; x += 0.12)
      ring(drum, m.amberLine, [x, 0, 0], 0.28, 0.022).rotation.y = Math.PI / 2;
    block(drum, m.steel, [0.38, 0.16, 0], [0.06, 0.3, 0.08], 0.02);
    return (phase) => {
      drum.rotation.x = -phase * Math.PI * 2;
    };
  },
  pump(g, m) {
    tube(g, m.glass, [0, 0.48, 0], 0.32, 0.32, 0.9, 24);
    const water = tube(g, m.water, [0, 0.3, 0], 0.27, 0.27, 0.5, 24);
    for (const y of [0.05, 0.93]) ring(g, m.steel, [0, y, 0], 0.33, 0.035).rotation.x = Math.PI / 2;
    const rod = tube(g, m.gold, [0, 1.1, 0], 0.05, 0.05, 0.42, 10);
    const cap = block(g, m.gold, [0, 1.32, 0], [0.46, 0.09, 0.14], 0.03);
    return (phase) => {
      const push = Math.sin(phase * Math.PI) * 0.22;
      rod.position.y = 1.1 - push;
      cap.position.y = 1.32 - push;
      water.scale.y = 1 + push;
    };
  },
  oven(g, m) {
    mesh(
      g,
      shared("dome", () => new THREE.SphereGeometry(0.5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2)),
      m.clay,
      [0, 0, 0],
    );
    block(g, m.dark, [0, 0.16, 0.42], [0.42, 0.28, 0.14], 0.08);
    const fire = block(g, m.ember, [0, 0.14, 0.5], [0.3, 0.15, 0.02], 0.009, flat);
    tube(g, m.hull, [0.24, 0.62, -0.1], 0.09, 0.11, 0.42, 12);
    return (phase) => {
      fire.scale.setScalar(1 + Math.sin(phase * Math.PI) * 0.45);
    };
  },
  ticket(g, m) {
    block(g, m.shell, [0, 0.24, 0], [0.82, 0.46, 0.6], 0.08);
    block(g, m.dark, [0, 0.26, 0.31], [0.5, 0.22, 0.02], 0.008, flat);
    mesh(
      g,
      shared("roof", () => new THREE.ConeGeometry(0.68, 0.34, 4)),
      m.gold,
      [0, 0.66, 0],
    ).rotation.y = Math.PI / 4;
    tube(g, m.steel, [0, 0.98, 0], 0.02, 0.02, 0.36, 8);
    const halo = ring(g, m.tealLine, [0, 1.2, 0], 0.17, 0.02);
    const stub = block(g, m.amberLine, [0, 0.2, 0.34], [0.26, 0.11, 0.015], 0.006, flat);
    return (phase) => {
      halo.rotation.y = phase * Math.PI * 2;
      stub.position.z = 0.34 + Math.sin(phase * Math.PI) * 0.22;
    };
  },
};

/**
 * One machine with the six parts the Word Bench asks about. Returns its group, the parts by id,
 * the moving pieces and the lamp that shows it is restored.
 */
export function buildMachine(spec, m) {
  const group = new THREE.Group();
  const parts = {};
  const part = (id, at) => {
    const g = new THREE.Group();
    g.position.set(...at);
    group.add(g);
    parts[id] = g;
    return g;
  };

  block(group, m.hull, [0, 0.16, 0], [2.7, 0.32, 1.75], 0.14);
  block(group, m.tealLine, [0, 0.17, 0.885], [2.2, 0.04, 0.02], 0.008, flat);
  block(group, m.shell, [0, 1.04, -0.12], [1.72, 1.44, 1.16], 0.24);
  block(group, m.dark, [0, 1.04, 0.47], [1.28, 1.2, 0.06], 0.02);
  for (const x of [-0.72, 0.72])
    block(group, m.tealLine, [x, 1.04, 0.51], [0.035, 0.9, 0.02], 0.008, flat);

  // Lever: the quantity the student chooses.
  const lever = part("lever", [-1.18, 0.62, 0.22]);
  tube(lever, m.hull, [0, 0, 0], 0.2, 0.2, 0.3, 20).rotation.z = Math.PI / 2;
  const arm = new THREE.Group();
  arm.rotation.z = 0.24;
  lever.add(arm);
  tube(arm, m.steel, [0, 0.62, 0], 0.055, 0.07, 1.2, 12);
  ball(arm, m.teal, [0, 1.3, 0], 0.19);

  // Gear: the rate. Every machine has the same twelve teeth so the count tells nothing.
  const gear = part("gear", [0, 1.04, 0.62]);
  const wheel = mesh(
    gear,
    shared("gear", () =>
      gearGeometry(0.52, { teeth: 12, tooth: 0.16, hole: 0.3, thickness: 0.12 }),
    ),
    m.gold,
  );
  wheel.rotation.x = Math.PI / 2;
  ball(gear, m.amber, [0, 0, 0.05], 0.11);

  // Hopper: what comes out.
  const hopper = part("hopper", [1.24, 1.22, 0.16]);
  tube(hopper, m.gold, [0, 0, 0], 0.46, 0.18, 0.56, 8, true).material.side = THREE.DoubleSide;
  ring(hopper, m.amberLine, [0, 0.28, 0], 0.46, 0.028).rotation.x = Math.PI / 2;
  tube(hopper, m.steel, [0, -0.5, 0], 0.16, 0.16, 0.46, 12);

  // Logbook: matched pairs in rows and two columns.
  const table = part("table", [-0.86, 0, 1.02]);
  tube(table, m.steel, [0, 0.3, 0], 0.04, 0.06, 0.6, 10);
  const tablet = new THREE.Group();
  tablet.position.y = 0.78;
  tablet.rotation.x = -0.32;
  table.add(tablet);
  block(tablet, m.shell, [0, 0, 0], [0.64, 0.5, 0.06], 0.028);
  for (let row = 0; row < 4; row++) {
    for (const x of [-0.14, 0.14])
      block(tablet, m.dark, [x, 0.15 - row * 0.1, 0.036], [0.2, 0.045, 0.008], 0.003, flat);
  }

  // Plotter screen: a graph.
  const plotter = part("plotter", [-0.42, 2.34, -0.2]);
  tube(plotter, m.steel, [0, -0.48, 0], 0.04, 0.04, 0.36, 10);
  block(plotter, m.hull, [0, 0, 0], [1.06, 0.74, 0.1], 0.045);
  screenFace(plotter, [0, 0, 0.058], [0.94, 0.62], drawPlot);

  // Console: where a rule with an equals sign is typed.
  const desk = part("console", [0.92, 0, 1.02]);
  block(desk, m.hull, [0, 0.34, 0], [0.56, 0.68, 0.42], 0.08);
  const top = new THREE.Group();
  top.position.set(0, 0.76, 0.02);
  top.rotation.x = -0.6;
  desk.add(top);
  block(top, m.steel, [0, 0, 0], [0.62, 0.42, 0.06], 0.028);
  screenFace(top, [0, 0, 0.036], [0.52, 0.32], drawEquals);

  const crest = new THREE.Group();
  crest.position.set(0.46, 1.77, -0.18);
  group.add(crest);
  const signature = SIGNATURE[spec.id](crest, m);

  // Restore lamp: a beacon at the back corner with a column of light.
  const lampMaterial = new THREE.MeshStandardMaterial({
    color: 0x33415a,
    emissive: TONE.amber,
    emissiveIntensity: 0,
    roughness: 0.3,
  });
  tube(group, m.steel, [-1.18, 1.1, -0.66], 0.035, 0.05, 1.6, 8);
  const lamp = ball(group, lampMaterial, [-1.18, 1.98, -0.66], 0.17, flat);
  const beam = tube(
    group,
    beamMaterial(TONE.amber, { opacity: 0.55 }),
    [-1.18, 3.5, -0.66],
    0.08,
    0.3,
    3,
    20,
    true,
  );
  beam.visible = false;

  const solid = { lever: arm, gear, hopper, table, plotter, console: desk };
  for (const [id, root] of Object.entries(solid)) {
    root.traverse((o) => {
      if (o.isMesh) o.userData = { machine: spec.id, part: id };
    });
  }
  return {
    id: spec.id,
    group,
    parts,
    arm,
    gear,
    signature,
    lamp,
    lampMaterial,
    beam,
    restored: false,
  };
}

/** The hovering supply boat that carries sealed crates to the mainland. */
export function buildBoat(m) {
  const group = new THREE.Group();
  block(group, m.shell, [0, 0, 0], [2.6, 0.34, 1.3], 0.16);
  block(group, m.hull, [0, -0.3, 0], [1.9, 0.3, 0.9], 0.13);
  mesh(
    group,
    shared("prow", () => new THREE.ConeGeometry(0.66, 0.9, 4)),
    m.shell,
    [1.7, 0, 0],
  ).rotation.set(0, 0, -Math.PI / 2);
  block(group, m.hull, [-0.86, 0.46, 0], [0.62, 0.56, 0.8], 0.14);
  block(group, m.tealLine, [-0.54, 0.52, 0], [0.02, 0.16, 0.6], 0.008, flat);
  block(group, m.amberLine, [0, 0.02, 0.66], [2.2, 0.035, 0.02], 0.008, flat);
  const jets = [-0.8, 0.8].map((x) => {
    const jet = tube(
      group,
      beamMaterial(TONE.sky, { opacity: 0.85 }),
      [x, -0.95, 0],
      0.24,
      0.03,
      1,
      16,
      true,
    );
    jet.rotation.x = Math.PI;
    return jet;
  });
  const cargo = new THREE.Group();
  group.add(cargo);
  for (const [x, z] of [
    [0, -0.28],
    [0, 0.28],
    [0.56, 0],
  ]) {
    block(cargo, m.gold, [x, 0.4, z], [0.48, 0.44, 0.48], 0.07);
    block(cargo, m.tealLine, [x, 0.4, z + 0.245], [0.3, 0.04, 0.01], 0.004, flat);
  }
  return { group, jets, cargo };
}

/** The floating deck, conveyor conduits and a distant skyline for parallax. */
export function buildWorks(scene, m, spots) {
  const deck = new THREE.Group();
  scene.add(deck);
  block(deck, m.deck, [0, -0.36, 1.2], [25, 0.72, 11.4], 0.34, { cast: false, receive: true });
  block(deck, m.hull, [0, -1.12, 1.2], [21, 0.8, 8.4], 0.36, flat);
  for (const z of [6.91, -4.51])
    block(deck, m.tealLine, [0, -0.3, z], [23.6, 0.06, 0.02], 0.008, flat);
  for (const x of [-12.51, 12.51])
    block(deck, m.tealLine, [x, -0.3, 1.2], [0.02, 0.06, 10.2], 0.008, flat);
  for (let x = -10; x <= 10; x += 5)
    block(deck, m.dimLine, [x, 0.004, 1.2], [0.025, 0.006, 10.4], 0.002, flat);

  const pulses = [];
  for (let i = 0; i + 1 < spots.length; i++) {
    const a = spots[i];
    const b = spots[i + 1];
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const conduit = new THREE.Group();
    conduit.position.set((a.x + b.x) / 2, 0.02, (a.z + b.z) / 2 - 1.15);
    conduit.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x);
    deck.add(conduit);
    block(conduit, m.dark, [0, 0.03, 0], [length, 0.08, 0.26], 0.035);
    block(conduit, m.dimLine, [0, 0.085, 0], [length, 0.012, 0.05], 0.004, flat);
    pulses.push({
      node: block(conduit, m.tealLine, [0, 0.1, 0], [0.3, 0.05, 0.12], 0.02, flat),
      length,
      offset: i * 0.27,
    });
  }

  const lights = [];
  const towers = [
    [-19, -13, 9],
    [-12, -18, 13],
    [-4, -21, 7],
    [5, -19, 15],
    [13, -16, 8],
    [20, -10, 11],
    [-23, -3, 7],
    [23, 0, 8],
  ];
  for (const [x, z, h] of towers) {
    block(scene, m.hull, [x, h / 2 - 7, z], [1.9, h, 1.9], 0.3, flat);
    for (let y = -5; y < h - 8; y += 1.5)
      block(scene, m.dimLine, [x, y, z + 0.96], [1.2, 0.07, 0.02], 0.008, flat);
    lights.push(ball(scene, m.redLine, [x, h - 6.7, z], 0.14, flat));
  }
  const halos = [
    [15, 0.05, [1.5, 0.1, 0]],
    [18.5, 0.03, [1.68, -0.16, 0]],
  ].map(([radius, thickness, turn]) => {
    const halo = ring(scene, m.dimLine, [0, -2.6, -3], radius, thickness);
    halo.rotation.set(...turn);
    return halo;
  });

  const rotors = [-9.4, 9.4].map((x) => {
    const rotor = mesh(
      deck,
      shared("floor-gear", () =>
        gearGeometry(1.1, { teeth: 18, tooth: 0.12, hole: 0.6, thickness: 0.1 }),
      ),
      m.panel,
      [x, 0.06, 4.6],
    );
    ring(deck, m.dimLine, [x, 0.03, 4.6], 1.35, 0.025).rotation.x = Math.PI / 2;
    return rotor;
  });

  return {
    tick(time) {
      for (const p of pulses) p.node.position.x = (((time * 0.35 + p.offset) % 1) - 0.5) * p.length;
      rotors.forEach((r, i) => {
        r.rotation.y = time * (i ? -0.3 : 0.3);
      });
      halos[0].rotation.z = time * 0.035;
      halos[1].rotation.z = -time * 0.025;
      lights.forEach((light, i) => {
        light.visible = Math.sin(time * 2 + i * 1.9) > -0.35;
      });
    },
  };
}
