// Gallery rooms: one shell, nine sets of dressing. The exhibit in the middle does the mathematics.
import * as THREE from "three";
import { ball, box, brass, C, caustics, cyl, glass, glow, group, paint, put, std, wallTexture, wipe } from "./look.mjs";
import { createLine3d } from "./line3d.mjs";
import { createPlane3d } from "./plane3d.mjs";
import { createNil } from "./nil.mjs";

const mirrorMat = () => std(0xdff6f4, { roughness: 0.04, metalness: 1 });
const rock = (color) => std(color, { flatShading: true, roughness: 1 });

/** The pieces students move: each gallery has its own object. */
function gemFor(floor) {
  return (color) => {
    const mat = std(color, { roughness: 0.3, metalness: 0.15, emissive: color, emissiveIntensity: 0.35, flatShading: true });
    const shape = { 0: () => new THREE.OctahedronGeometry(0.34), "-1": () => new THREE.TorusGeometry(0.26, 0.1, 10, 22), "-2": () => new THREE.OctahedronGeometry(0.36, 0), "-3": () => new THREE.DodecahedronGeometry(0.32), 1: () => new THREE.ConeGeometry(0.22, 0.6, 5), 2: () => new THREE.SphereGeometry(0.26, 14, 10), 3: () => new THREE.BoxGeometry(0.34, 0.6, 0.34), 4: () => new THREE.ConeGeometry(0.26, 0.55, 6), 5: () => new THREE.IcosahedronGeometry(0.28, 0) }[floor] ?? (() => new THREE.OctahedronGeometry(0.34));
    return group(new THREE.Mesh(shape(), mat));
  };
}

const dress = {
  // Hall of Opposites: a glass sea-level floor with matching columns above and below it.
  0(g) {
    for (const x of [-5.6, 5.6]) for (const s of [-1, 1]) {
      g.add(cyl(0.42, 0.55, 5.6, std(s > 0 ? C.stone : 0x2b7c83), 10, x, s * 3.2, -2), cyl(0.75, 0.75, 0.25, brass(), 10, x, s * 6, -2));
    }
    g.add(box(16, 0.06, 6, glass(C.glow, 0.3), 0, 0, -1), put(new THREE.Mesh(new THREE.PlaneGeometry(17, 7.4), glass(0x0b4b58, 0.55)), 0, -3.7, -2.9));
  },
  // Infinite Zoom Gallery: lens rings along a bridge.
  "-1"(g) {
    for (const [i, x] of [-6.4, -3.2, 0, 3.2, 6.4].entries()) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(2.5 + (i % 2) * 0.3, 0.09, 8, 48), i % 2 ? std(C.teal, { roughness: 0.4 }) : brass());
      r.rotation.y = Math.PI / 2.35;
      g.add(put(r, x, 0.3, -1.6));
    }
    g.add(box(15, 0.18, 2.4, std(0x235f69), 0, -2.35, -0.6), box(15, 0.07, 0.07, brass(), 0, -1.9, 0.6));
  },
  // Distance Vault: crystals and a laser bench.
  "-2"(g) {
    for (let i = 0; i < 16; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.3 + (i % 3) * 0.14, 1.5 + (i % 4) * 0.7, 5), std([C.teal, 0x3fbdb4, 0x8adfd4][i % 3], { flatShading: true, roughness: 0.2, emissive: C.teal, emissiveIntensity: 0.25 }));
      c.rotation.z = (i % 5) * 0.12 - 0.24;
      g.add(put(c, -7.5 + i, -2.1 + (i % 2) * 0.1, -2.1 - (i % 3) * 0.5));
    }
    g.add(box(13.5, 0.3, 1.2, std(0x1c4f5b), 0, -2.3, 0), cyl(0.3, 0.42, 0.8, brass(), 14, 0, -1.9, 0));
  },
  // Thermometer Tower: tall glass tubes.
  "-3"(g) {
    for (const [x, h, col] of [[-5.4, 4, C.teal], [-3.9, 7, C.glow], [4.2, 9, C.coral], [5.7, 5.5, C.brass]]) {
      g.add(cyl(0.42, 0.42, 12.4, glass(0xd9fbf6, 0.22), 16, x, 0, -1.8), cyl(0.26, 0.26, h, glow(col), 12, x, -6.2 + h / 2, -1.8), ball(0.62, glow(col), x, -6.3, -1.8, 2));
    }
  },
  // Grand Map Room: banners over the four regions and a globe.
  1(g) {
    for (const [x, col] of [[-7.6, C.teal], [7.6, C.brass]]) g.add(box(1.5, 4.4, 0.08, std(col), x, 3.4, -7.4), cyl(0.06, 0.06, 2, brass(), 8, x, 5.7, -7.4));
    const globe = group(ball(1.25, std(0x2c8f8c, { flatShading: true }), 0, 0, 0, 2), new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.06, 8, 40), brass()));
    g.add(put(globe, 0, 3.4, -8));
  },
  // Courier Labyrinth: a small town around the streets.
  2(g) {
    for (let i = 0; i < 18; i++) {
      const side = i % 2 ? 1 : -1;
      const z = -8.4 + Math.floor(i / 2) * 1.75;
      const h = 1.1 + ((i * 7) % 5) * 0.45;
      const x = side * (8.4 + (i % 3) * 0.5);
      g.add(box(1.2, h, 1.2, std([C.stone, 0xd0a25a, 0x6fb3ae][i % 3]), x, h / 2 - 0.3, z), put(new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.6, 4).rotateY(Math.PI / 4), std(i % 2 ? C.coral : C.navy)), x, h, z));
    }
  },
  // Architects' Atelier: drafting tools and a model arch.
  3(g) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.28, 8, 20, Math.PI), std(C.stone));
    g.add(put(arch, 0, 1.2, -8.2), box(0.56, 1.4, 0.56, std(C.stone), -1.5, 0.5, -8.2), box(0.56, 1.4, 0.56, std(C.stone), 1.5, 0.5, -8.2));
    const square = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [3, 0], [0, 4]].map((p) => new THREE.Vector2(...p))), { depth: 0.1, bevelEnabled: false }), glass(C.brass, 0.55));
    g.add(put(square, -9, 0, -7), cyl(0.12, 0.12, 4.5, brass(), 6, 8.3, 2, -6.5));
  },
  // Excavation Pit: soil, plants and lanterns under the sky.
  4(g) {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      g.add(put(new THREE.Mesh(new THREE.DodecahedronGeometry(0.75 + (i % 3) * 0.3), rock([0xa97c4a, 0x8d6a40, 0xc29a62][i % 3])), Math.cos(a) * 8.6, -0.1, Math.sin(a) * 8));
    }
    for (const [x, z] of [[-7.6, -7.6], [-6.2, -8.4], [6.6, -8], [8.2, -7]]) g.add(cyl(0.12, 0.16, 1.4, std(0x7a5a33), 6, x, 0.5, z), ball(0.85, rock(0x4d8f57), x, 1.7, z));
  },
  // Hall of Mirrors: an observatory lens between tall mirrors.
  5(g) {
    for (const x of [-8.2, -6, 6, 8.2]) g.add(box(1.5, 5, 0.12, mirrorMat(), x, 2.4, -7.6), box(1.75, 0.16, 0.2, brass(), x, 5, -7.6));
    const lens = cyl(1.5, 1.5, 0.22, glass(0xffe9b0, 0.6), 36, 0, 3.2, -8);
    lens.rotation.x = Math.PI / 2;
    g.add(lens, put(new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.13, 10, 44), brass()), 0, 3.2, -8));
  },
  // Vault of Zero: a round door with nine locks.
  "-4"(g, room) {
    const door = cyl(4.4, 4.4, 0.5, std(0x2a6570, { roughness: 0.4, metalness: 0.5 }), 48, 0, 0.4, -2.6);
    door.rotation.x = Math.PI / 2;
    g.add(door, put(new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.25, 10, 60), brass()), 0, 0.4, -2.4), put(new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.26, 12, 36), brass()), 0, 0.4, -2.1));
    room.locks = Array.from({ length: 9 }, (_, i) => {
      const a = Math.PI / 2 - (i / 9) * Math.PI * 2;
      const l = ball(0.3, glow(0x35505a), Math.cos(a) * 3.2, 0.4 + Math.sin(a) * 3.2, -2.2, 1);
      g.add(l);
      return l;
    });
  },
  collection(g, room) {
    room.pedestals = [];
    for (let i = 0; i < 27; i++) {
      const row = Math.floor(i / 3);
      const x = (row - 4) * 1.55;
      const z = 2.2 - (i % 3) * 1.7;
      const y = -2.1 + (i % 3) * 0.55;
      g.add(cyl(0.42, 0.52, 1.1, std(C.stone), 10, x, y, z), cyl(0.5, 0.5, 0.1, brass(), 10, x, y + 0.58, z));
      const art = new THREE.Mesh([new THREE.OctahedronGeometry(0.36), new THREE.IcosahedronGeometry(0.34), new THREE.TorusGeometry(0.25, 0.1, 8, 20)][i % 3], std([C.teal, C.brass, C.coral][row % 3], { roughness: 0.25, emissive: C.brassDeep, emissiveIntensity: 0.3, flatShading: true }));
      g.add(put(art, x, y + 1.1, z));
      room.pedestals.push(art);
    }
  },
};

/** @param o { kind, floor, vertical, label, text, format } */
export function createRoom(engine, o) {
  const { scene, camera, tween } = engine;
  const deep = o.floor < 0;
  const flat = o.floor > 0; // upper floors look down on a map
  const root = new THREE.Group();
  scene.add(root);
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshBasicMaterial({ toneMapped: false, map: paint(8, 256, (g, w, h) => {
    const a = g.createLinearGradient(0, 0, 0, h);
    for (const [at, col] of deep ? [[0, "#1a7480"], [0.5, "#0d4453"], [1, "#051f2b"]] : [[0, "#a9c9cd"], [0.45, "#f3e2b8"], [1, "#bfa778"]]) a.addColorStop(at, col);
    g.fillStyle = a;
    g.fillRect(0, 0, w, h);
  }) }));
  backdrop.position.set(0, 0, -16);
  const wallMat = new THREE.MeshBasicMaterial({ map: wallTexture(deep, (o.floor ?? 0) + 11, 14) });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(26, flat ? 11 : 15.5), wallMat);
  wall.position.set(0, flat ? 4.4 : 0, flat ? -10 : -3.2);
  root.add(backdrop, wall);
  if (o.floor === 4) wall.visible = false; // the roof garden is outdoors
  const ground = box(40, 0.3, 30, std(deep ? 0x10424f : 0xcbb68a, { roughness: 1 }), 0, flat ? -0.62 : -7.9, 0);
  root.add(ground);
  let ripple = null;
  if (deep) {
    ripple = caustics();
    ripple.repeat.set(4, 2.4);
    root.add(put(new THREE.Mesh(new THREE.PlaneGeometry(26, 15.5), new THREE.MeshBasicMaterial({ map: ripple, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false })), 0, 0, -3.1));
  }
  const room = { locks: null, pedestals: null };
  const set = new THREE.Group();
  dress[o.kind === "collection" ? "collection" : (o.floor ?? 0)]?.(set, room);
  root.add(set);

  const gem = gemFor(o.floor);
  const made = {};
  let current = null;
  function exhibit(kind, vertical) {
    const id = kind === "plane" ? "plane" : vertical ? "v" : "h";
    if (!made[id]) {
      made[id] = id === "plane" ? createPlane3d(engine, { label: o.label, gem, walls: o.floor === 3, text: o.text, floor: o.floor === 4 ? 0x6b4a2a : o.floor === 5 ? 0x21384f : 0x1d4558 }) : createLine3d(engine, { vertical, label: o.label, gem, format: o.format });
      made[id].root.position.z = id === "plane" ? 0 : 0.4;
      root.add(made[id].root);
    }
    if (current !== made[id]) {
      if (current) current.root.visible = false;
      current = made[id];
      current.root.visible = true;
      frame();
    }
    return current;
  }
  const nil = createNil();
  root.add(nil.node);

  const eye = new THREE.Vector3();
  const look = new THREE.Vector3();
  let push = 0; // 0..1, the last part of the walk in from the elevator
  function frame() {
    engine.frame(() => {
      const map = current === made.plane && !!current;
      camera.fov = 34;
      const [w, h] = current?.size ?? (o.kind === "collection" ? [15.5, 8] : [13, 11]);
      const d = Math.max(h, w / camera.aspect) / (2 * Math.tan((17 * Math.PI) / 180));
      if (map) {
        // Step back until the whole map, near corners included, is inside the view.
        look.set(0, 0, flat ? -0.3 : 0);
        const corner = new THREE.Vector3();
        for (let far = 16; far < 60; far += 0.5) {
          eye.set(0, far * 0.88, far * 0.47);
          camera.position.copy(eye);
          camera.lookAt(look);
          camera.updateProjectionMatrix();
          camera.updateMatrixWorld();
          const inside = [[-6.9, 6.9], [6.9, 6.9], [0, -7.6]].every(([x, z]) => {
            corner.set(x, 0, z).project(camera);
            return Math.abs(corner.x) < 0.94 && Math.abs(corner.y) < 0.95;
          });
          if (inside) break;
        }
        nil.node.position.set(-7.1, 1.5, -6.6);
      } else {
        eye.set(0, o.kind === "collection" ? 2.4 : 0.6, d + 1.5);
        look.set(0, 0, 0);
        const vertical = current === made.v;
        nil.node.position.set(vertical ? -3.4 : -5.6, vertical ? 4.8 : 2.1, 0.8);
      }
      camera.position.copy(eye).lerp(look, -0.22 * (1 - push));
      camera.lookAt(look);
      camera.updateProjectionMatrix();
    });
  }
  let k = 0;
  function tone(v) {
    k = v;
    const t = 0.42 + 0.58 * v;
    wallMat.color.setRGB(t, t, t);
  }
  tone(0);
  const stop = engine.onTick((t) => {
    nil.tick(t);
    nil.node.position.y += Math.sin(t * 1.6) * 0.002;
    ripple?.offset.set(t * 0.015, t * 0.022);
    if (room.pedestals) for (const [i, p] of room.pedestals.entries()) p.rotation.y = t * 0.4 + i;
  });
  frame();
  return {
    root, exhibit, room,
    current: () => current,
    hide() {
      if (current) current.root.visible = false;
      current = null;
      frame();
    },
    enter: () => tween(900, (v) => {
      push = v;
      camera.position.copy(eye).lerp(look, -0.22 * (1 - v));
      camera.lookAt(look);
    }).done,
    lights(state, instant) {
      const on = o.kind !== "gallery" ? 1 : state.lit[o.floor] ? 1 : 0;
      const from = k;
      if (instant || from === on) tone(on);
      else tween(1200, (v) => tone(from + (on - from) * v));
      nil.upgrade([0, -1, -2, -3, 1, 2, 3, 4, 5].map((n) => state.lit[n]));
      room.pedestals?.forEach((p, i) => {
        p.visible = !!state.finds[i];
      });
      engine.wake();
    },
    unlock(n) {
      room.locks?.forEach((l, i) => l.material.color.set(i < n ? C.brass : 0x35505a));
      engine.wake();
    },
    dispose() {
      stop();
      engine.frame(null);
      wipe(root);
    },
  };
}
