// What makes each gallery its own place. Everything here stands on the hall floor (y = 0) and stays clear of the exhibit.
import * as THREE from "three";
import { holoMaterial } from "../../../../shared/arena3d/kit.mjs";
import { ball, box, C, cyl, glass, group, hoop, lit, metal, neon, put, rbox, ring, std } from "./look.mjs";

const crystal = (color, power = 0.45) => lit(color, power, { flatShading: true, metalness: 0.5, roughness: 0.12 });
const cone = (r, h, seg, mat, x, y, z) => put(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat), x, y, z);

/** Each builder adds to `g` and returns its own animation, `(t) => {}`. */
const halls = {
  // Hall of Opposites: matching columns, warm above a sheet of light and cool below its reflection.
  0(g) {
    const orbs = [];
    for (const x of [-9, -7.2, 7.2, 9]) {
      const z = Math.abs(x) > 8 ? -3 : -6.5;
      g.add(cyl(0.34, 0.5, 3.6, metal(C.gold), 12, x, 6, z), cyl(0.5, 0.34, 3.6, metal(C.cyan), 12, x, 1.8, z), hoop(0.8, 0.05, neon(C.white, 1.8), x, 3.9, z));
      const up = cone(0.42, 0.8, 6, crystal(C.gold), x, 9, z);
      const down = cone(0.42, 0.8, 6, crystal(C.cyan), x, 0.9, z + 1.1);
      down.rotation.x = Math.PI;
      g.add(up, down);
      orbs.push(up, down);
    }
    return (t) => orbs.forEach((o, i) => {
      o.rotation.y = i % 2 ? -t : t;
    });
  },
  // Infinite Zoom Gallery: a tunnel of rings falling away.
  "-1"(g) {
    const rings = Array.from({ length: 8 }, (_, i) => ring(7.4 - i * 0.72, 0.09 - i * 0.006, neon(i % 2 ? C.cyan : C.teal, 1.5 - i * 0.08), 0, 4.6, -5 - i * 1.5, 72));
    const beads = rings.map((r, i) => ball(0.22, neon(C.gold, 2.2), 7.4 - i * 0.72, 4.6, r.position.z));
    g.add(...rings, ...beads);
    return (t) => beads.forEach((b, i) => {
      const a = t * (0.4 + i * 0.12) + i;
      b.position.set(Math.cos(a) * (7.4 - i * 0.72), 4.6 + Math.sin(a) * (7.4 - i * 0.72), b.position.z);
    });
  },
  // Distance Vault: crystal banks and two laser posts.
  "-2"(g) {
    for (let i = 0; i < 22; i++) {
      const side = i % 2 ? 1 : -1;
      const h = 1.2 + ((i * 7) % 5) * 0.65;
      const c = cone(0.3 + (i % 3) * 0.17, h, 5, crystal([C.teal, C.cyan, 0x2a86d6][i % 3], 0.35), side * (5.8 + ((i * 3) % 7) * 0.6), h / 2, -3.5 - ((i * 5) % 6));
      c.rotation.z = -side * (i % 4) * 0.09;
      g.add(c);
    }
    const beams = [1.3, 2].map((y) => box(15, 0.03, 0.03, neon(C.coral, 2.2), 0, y, -7));
    for (const x of [-7.6, 7.6]) g.add(cyl(0.22, 0.3, 2.8, metal(), 10, x, 1.4, -7), ball(0.3, neon(C.coral, 2), x, 2.9, -7));
    g.add(...beams);
    return (t) => beams.forEach((b, i) => {
      b.position.y = 1.4 + i * 0.7 + Math.sin(t * 1.3 + i * 2) * 0.35;
    });
  },
  // Thermometer Tower: glass tubes whose columns breathe.
  "-3"(g) {
    const columns = [[-9, 8, C.cyan], [-7.3, 5, C.teal], [7.3, 6.5, C.coral], [9, 3.5, C.gold]].map(([x, h, color]) => {
      const z = -5.5;
      const fluid = cyl(0.3, 0.3, 1, lit(color, 1.1), 16, x, 0, z);
      g.add(cyl(0.46, 0.46, 9.5, glass(C.ice, 0.17), 20, x, 5.1, z), ball(0.72, lit(color, 1), x, 0.6, z, 2), hoop(0.55, 0.07, metal(C.gold), x, 9.9, z), fluid);
      for (let i = 0; i < 8; i++) g.add(box(0.3, 0.04, 0.04, neon(C.white, 1.2), x + 0.62, 1.8 + i, z));
      return { fluid, h };
    });
    const set = (t) => columns.forEach(({ fluid, h }, i) => {
      const now = h + Math.sin(t * 0.8 + i * 1.7) * 0.7;
      fluid.scale.y = now;
      fluid.position.y = 1 + now / 2;
    });
    set(0);
    return set;
  },
  // Grand Map Room: two globes with orbiting markers.
  1(g) {
    const globes = [[-9.4, 3, -5], [9.4, 3, -5]].map(([x, y, z], i) => {
      const color = i ? C.gold : C.cyan;
      const core = ball(1.15, crystal(color, 0.18), 0, 0, 0, 2);
      const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 2), new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.35 }));
      const orbit = group(ring(1.9, 0.025, neon(color, 1.5)), ball(0.16, neon(C.white, 2), 1.9, 0, 0));
      orbit.rotation.x = 1.25;
      const all = put(group(core, wire, orbit), x, y, z);
      g.add(all, cyl(0.2, 0.6, y - 1.4, metal(), 10, x, (y - 1.4) / 2, z));
      return { wire, orbit };
    });
    return (t) => globes.forEach(({ wire, orbit }, i) => {
      wire.rotation.y = t * (i ? -0.3 : 0.3);
      orbit.rotation.z = t * 0.6;
    });
  },
  // Courier Labyrinth: a night town with courier drones.
  2(g) {
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      const z = -11 + Math.floor(i / 2) * 1.5;
      const h = 1 + ((i * 7) % 5) * 0.75;
      const x = side * (9 + (i % 3) * 0.9);
      const color = [C.cyan, C.gold, C.teal][i % 3];
      g.add(rbox(1.05, h, 1.05, metal(C.hull2), x, h / 2, z), box(1.1, 0.07, 1.1, neon(color, 1.6), x, h + 0.02, z));
      for (let y = 0.5; y < h - 0.3; y += 0.55) g.add(box(0.06, 0.14, 0.7, neon(color, 1.3), x - side * 0.54, y, z));
    }
    const drones = [C.coral, C.gold, C.cyan].map((color) => group(ball(0.2, neon(color, 2.2)), ring(0.38, 0.03, metal())));
    g.add(...drones);
    const fly = (t) => drones.forEach((d, i) => {
      const a = t * 0.35 + i * 2.1;
      d.position.set(Math.cos(a) * 11, 3.4 + i * 0.7 + Math.sin(t * 2 + i) * 0.2, Math.sin(a) * 4 - 6);
      d.children[1].rotation.x = t * 3;
    });
    fly(0);
    return fly;
  },
  // Architects' Atelier: a lit arch and slowly turning solids.
  3(g) {
    g.add(put(new THREE.Mesh(new THREE.TorusGeometry(3, 0.24, 10, 48, Math.PI), metal(C.steel)), 0, 2.4, -11), put(new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.05, 8, 48, Math.PI), neon(C.gold, 1.8)), 0, 2.4, -11));
    for (const x of [-3, 3]) g.add(rbox(0.6, 2.4, 0.6, metal(C.steel), x, 1.2, -11));
    const solids = [new THREE.BoxGeometry(1.7, 1.7, 1.7), new THREE.TetrahedronGeometry(1.5), new THREE.OctahedronGeometry(1.3), new THREE.DodecahedronGeometry(1.2)].map((geo, i) => {
      const x = [-9.3, 9.3, -9.3, 9.3][i];
      const z = i < 2 ? -5 : 1;
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: new THREE.Color(i % 2 ? C.gold : C.cyan).multiplyScalar(2) }));
      const solid = put(group(new THREE.Mesh(geo, glass(C.ice, 0.14)), edges), x, 2.6, z);
      g.add(solid, cyl(0.5, 0.7, 0.5, metal(), 12, x, 0.25, z));
      return solid;
    });
    return (t) => solids.forEach((s, i) => s.rotation.set(t * 0.25 + i, t * 0.35, 0));
  },
  // Excavation Pit: rock rim, glowing trees and lanterns.
  4(g) {
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      if (Math.sin(a) > 0.75) continue;
      g.add(put(new THREE.Mesh(new THREE.DodecahedronGeometry(0.7 + (i % 3) * 0.35), std([0x4a3b52, 0x2c4566, 0x6b4a34][i % 3], { flatShading: true, roughness: 0.9 })), Math.cos(a) * 9.8, 0.4, Math.sin(a) * 9));
    }
    const lamps = [[-9.2, -6], [-6, -10], [6, -10], [9.2, -6], [-10.4, 1], [10.4, 1]].map(([x, z], i) => {
      const lamp = ball(0.55, crystal(i % 2 ? C.teal : C.gold, 0.9), x, 3 + (i % 3) * 0.4, z);
      g.add(cyl(0.08, 0.16, 2.6, metal(0x8a6a48), 8, x, 1.3, z), lamp, hoop(0.85, 0.025, neon(i % 2 ? C.teal : C.gold, 1.6), x, 2.6, z));
      return lamp;
    });
    return (t) => lamps.forEach((l, i) => l.scale.setScalar(1 + Math.sin(t * 1.8 + i * 1.4) * 0.1));
  },
  // Hall of Mirrors: tall mirrors and a great lens.
  5(g) {
    for (const x of [-10, -7.6, 7.6, 10]) g.add(rbox(1.7, 6.4, 0.18, metal(C.ice, { roughness: 0.03 }), x, 3.4, -7 - (Math.abs(x) < 9 ? 1.5 : 0)), box(1.8, 0.08, 0.3, neon(C.cyan, 1.8), x, 6.7, -7 - (Math.abs(x) < 9 ? 1.5 : 0)));
    const lens = cyl(2, 2, 0.14, glass(C.gold, 0.3), 48, 0, 4, -11.5);
    lens.rotation.x = Math.PI / 2;
    const rings = [2.15, 2.6, 3.05].map((r, i) => ring(r, 0.07, i % 2 ? neon(C.cyan, 1.6) : metal(C.gold), 0, 4, -11.5));
    g.add(lens, ...rings);
    return (t) => rings.forEach((r, i) => r.rotation.set(Math.sin(t * 0.4 + i) * 0.35, t * (0.15 + i * 0.1) * (i % 2 ? -1 : 1), 0));
  },
  // Vault of Zero: a great round door with nine locks. The finale swings it open.
  "-4"(g, room) {
    const door = new THREE.Group();
    door.position.set(0, 5.4, -8);
    const leaf = (side) => {
      const half = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.6, 48, 1, false, side < 0 ? Math.PI : 0, Math.PI), metal(C.hull2, { roughness: 0.34 }));
      half.rotation.x = Math.PI / 2;
      return group(half);
    };
    const leaves = [leaf(-1), leaf(1)];
    const heart = ball(1, crystal(C.gold, 1.3), 0, 0, -0.9, 0);
    const spin = group(ring(3.9, 0.08, neon(C.cyan, 1.6)), ring(1.5, 0.2, metal(C.gold)));
    spin.position.z = 0.45;
    door.add(heart, ...leaves, spin);
    g.add(door, put(new THREE.Mesh(new THREE.TorusGeometry(4.85, 0.32, 12, 72), metal(C.gold)), 0, 5.4, -7.8));
    room.locks = Array.from({ length: 9 }, (_, i) => {
      const a = Math.PI / 2 - (i / 9) * Math.PI * 2;
      const l = ball(0.34, neon(0x28455c, 1), Math.cos(a) * 3.1, 5.4 + Math.sin(a) * 3.1, -7.3, 2);
      g.add(l);
      return l;
    });
    room.open = (k) => {
      leaves.forEach((l, i) => {
        l.position.x = (i ? 1 : -1) * k * 3.6;
      });
      spin.visible = k < 0.5;
    };
    return (t) => {
      spin.rotation.z = t * 0.3;
      heart.rotation.y = t;
    };
  },
  collection(g, room) {
    const holo = holoMaterial(C.cyan, { opacity: 0.18, lines: 5 });
    room.pedestals = [];
    for (let i = 0; i < 27; i++) {
      const col = Math.floor(i / 3);
      const x = (col - 4) * 1.6;
      const z = 2.2 - (i % 3) * 2.2;
      const y = (i % 3) * 0.9;
      const color = [C.teal, C.gold, C.coral][col % 3];
      g.add(cyl(0.44, 0.56, 1.1 + y, metal(C.hull2), 12, x, (1.1 + y) / 2, z), hoop(0.47, 0.035, neon(color, 1.6), x, 1.13 + y, z), cyl(0.4, 0.4, 1.2, holo, 16, x, 1.75 + y, z));
      const shape = [new THREE.OctahedronGeometry(0.36), new THREE.IcosahedronGeometry(0.34), new THREE.TorusGeometry(0.25, 0.1, 8, 20)][i % 3];
      const art = put(new THREE.Mesh(shape, crystal(color, 0.7)), x, 1.75 + y, z);
      g.add(art);
      room.pedestals.push(art);
    }
    return (t) => {
      holo.uniforms.uTime.value = t;
      room.pedestals.forEach((p, i) => {
        p.rotation.y = t * 0.6 + i;
        p.position.y = 1.75 + (i % 3) * 0.9 + Math.sin(t * 1.4 + i) * 0.1;
      });
    };
  },
};

/** Build the dressing for one place into `g`; `room` receives locks, pedestals and the vault door. */
export const dress = (place, g, room) => halls[place]?.(g, room) ?? (() => {});
