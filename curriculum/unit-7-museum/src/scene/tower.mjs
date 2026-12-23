// The museum from outside: ten floors stacked on an elevator shaft that is a number line, standing in the sea.
// One floor is H units tall, so floor n and tick n share the same height, and floor 0 is sea level.
import * as THREE from "three";
import { beamMaterial, ease, holoMaterial } from "../../../../shared/arena3d/kit.mjs";
import { createEmblem } from "./emblems.mjs";
import { ball, box, C, cyl, glass, group, hoop, lit, metal, neon, put, ring, std, wipe } from "./look.mjs";
import { createNil } from "./nil.mjs";
import { createSea } from "./sea.mjs";

export const H = 2.4;
const FLOORS = [5, 4, 3, 2, 1, 0, -1, -2, -3, -4];
const TOP = 6 * H;
const BOTTOM = -4 * H;
const GAP = 1.35; // the open front of each floor, in radians
const minus = (n) => (n < 0 ? `−${-n}` : n > 0 ? `+${n}` : "0");
const accentOf = (n) => (n < 0 ? C.cyan : n === 0 ? C.teal : C.gold);

/** A flat ring with the front cut away, lying in the floor plane. */
function arc(inner, outer, thick) {
  const from = -Math.PI / 2 + GAP / 2;
  const to = from + Math.PI * 2 - GAP;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, from, to, false);
  shape.absarc(0, 0, inner, to, from, true);
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 36 });
  return g.rotateX(-Math.PI / 2);
}
const arcLine = (r, tube) => new THREE.TorusGeometry(r, tube, 6, 90, Math.PI * 2 - GAP).rotateZ(-Math.PI / 2 + GAP / 2).rotateX(-Math.PI / 2);

export function createTower(engine, label) {
  const root = new THREE.Group();
  const decor = new THREE.Group(); // ambient scenery
  const { scene, tween, aim } = engine;
  scene.add(root);

  const hull = metal(C.hull2, { roughness: 0.42, metalness: 0.7 });
  const deckGeo = arc(2.05, 4.7, 0.2);
  const rimGeo = arcLine(4.76, 0.045);
  const lipGeo = arcLine(2.02, 0.028);
  const hitGeo = new THREE.CylinderGeometry(4.8, 4.8, H, 12);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hits = [];
  const holos = [];
  const numbers = [];
  const rooms = new Map();

  for (const n of FLOORS) {
    const y = n * H;
    const accent = accentOf(n);
    const rim = new THREE.MeshBasicMaterial();
    const wall = holoMaterial(accent, { opacity: 0.1, lines: 7 });
    holos.push(wall);
    const back = put(new THREE.Mesh(new THREE.CylinderGeometry(4.45, 4.45, H - 0.55, 48, 1, true, Math.PI * 0.58, Math.PI * 0.84), wall), 0, y + H / 2 - 0.12, 0);
    const emblem = createEmblem(n);
    emblem.node.position.y = y;
    const floor = group(
      put(new THREE.Mesh(deckGeo, hull), 0, y - 0.22, 0),
      put(new THREE.Mesh(rimGeo, rim), 0, y - 0.08, 0),
      put(new THREE.Mesh(lipGeo, rim), 0, y + 0.04, 0),
      back, emblem.node,
    );
    for (const a of [2.2, 2.75, Math.PI, 3.5, 4.1]) floor.add(cyl(0.07, 0.09, H - 0.22, hull, 8, Math.sin(a) * 4.45, y + H / 2 - 0.1, Math.cos(a) * 4.45));
    const hit = put(new THREE.Mesh(hitGeo, hitMat), 0, y + H / 2, 0);
    hit.userData.floor = n;
    hits.push(hit);
    root.add(floor, hit);
    rooms.set(n, { rim, wall, emblem, accent, k: 0 });
  }

  // The shaft: rails, one tick and number for every integer, and finer ticks that return with floor −1.
  const rail = metal(C.steel);
  for (const x of [-1.2, 1.2]) root.add(cyl(0.07, 0.07, TOP - BOTTOM, rail, 10, x, (TOP + BOTTOM) / 2, 1.1));
  const spineMat = neon(0x355574, 1);
  root.add(cyl(0.09, 0.09, TOP - BOTTOM, spineMat, 10, 0, (TOP + BOTTOM) / 2, -1.1));
  const ticks = new Map();
  for (const n of FLOORS) {
    const mat = neon(C.white, 1);
    const tick = box(n === 0 ? 2.6 : 2.3, n === 0 ? 0.11 : 0.06, 0.08, mat, 0, n * H, 1.1);
    const tag = label(minus(n), { size: 0.82, ring: n === 0 ? "#ffc24d" : "#3fd8ff" });
    tag.position.set(0, n * H, 1.5);
    tag.userData.base = tag.scale.clone();
    numbers.push(tag);
    root.add(tick, tag);
    ticks.set(n, mat);
  }
  const fine = new THREE.Group();
  const fineMat = neon(C.teal, 1.5);
  for (let i = -15; i < 20; i++) if (i % 4) fine.add(box(i % 2 ? 0.34 : 0.56, 0.035, 0.05, fineMat, i % 2 ? -0.86 : -0.75, (i * H) / 4, 1.12));
  root.add(fine);

  // Observatory dome above, the vault's foundation below.
  const dome = put(new THREE.Mesh(new THREE.SphereGeometry(2.7, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass(C.cyan, 0.3)), 0, TOP, 0);
  const orb = ball(0.24, neon(C.coral, 2.4), 0, TOP + 3.9, 0);
  root.add(dome, hoop(2.75, 0.14, hull, 0, TOP, 0), hoop(4.7, 0.05, neon(C.gold, 1.6), 0, TOP + 0.02, 0), cyl(0.05, 0.09, 1.2, rail, 8, 0, TOP + 3.2, 0), orb);
  root.add(cyl(4.9, 3.6, 0.8, hull, 40, 0, BOTTOM - 0.65, 0), hoop(4.9, 0.09, neon(C.cyan, 1.7), 0, BOTTOM - 0.28, 0), hoop(3.6, 0.07, neon(C.gold, 1.6), 0, BOTTOM - 1.05, 0), cyl(1.2, 0.2, 3.4, lit(C.cyan, 0.4), 6, 0, BOTTOM - 2.75, 0));

  // Scenery: the sea, orbit rings and drifting crystals.
  const sea = createSea();
  const orbits = [[8.6, 1.18, 0.3, C.cyan], [10.4, 1.36, -0.42, C.gold], [12.4, 1.52, 0.16, C.teal]].map(([r, tiltX, tiltZ, color]) => {
    const o = group(ring(r, 0.025, neon(color, 0.75), 0, 0, 0, 160), ball(0.2, neon(color, 2.6), r, 0, 0));
    o.rotation.set(tiltX, 0, tiltZ);
    o.position.y = H * 2;
    return o;
  });
  const shardGeo = new THREE.OctahedronGeometry(1);
  const shards = new THREE.InstancedMesh(shardGeo, std(0x2b5585, { emissive: 0x0e3656, metalness: 0.7, roughness: 0.2, flatShading: true }), 44);
  const seeds = Array.from({ length: 44 }, (_, i) => {
    const a = i * 2.399963;
    const r = 8 + ((i * 37) % 17);
    return { x: Math.cos(a) * r, y: -9 + ((i * 53) % 29), z: Math.sin(a) * r - 3, s: 0.12 + ((i * 7) % 5) * 0.09 };
  });
  const dummy = new THREE.Object3D();
  const drift = (t) => {
    for (const [i, p] of seeds.entries()) {
      dummy.position.set(p.x, p.y + Math.sin(t * 0.5 + i) * 0.35, p.z);
      dummy.rotation.set(t * 0.2 + i, t * 0.3 + i * 2, 0);
      dummy.scale.set(p.s, p.s * 1.8, p.s);
      dummy.updateMatrix();
      shards.setMatrixAt(i, dummy.matrix);
    }
    shards.instanceMatrix.needsUpdate = true;
  };
  drift(0);
  decor.add(sea, shards, ...orbits);
  root.add(decor);

  // The elevator car with Nil inside, the Zero Stone and the finished beam.
  const nil = createNil();
  nil.node.scale.setScalar(0.66);
  nil.node.position.y = 1.15;
  const capGlow = neon(C.cyan, 2);
  const cab = group(put(new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 1.95, 32, 1, true), glass(C.ice, 0.16)), 0, 1.12, 0), hoop(0.94, 0.06, capGlow, 0, 0.15, 0), hoop(0.94, 0.06, capGlow, 0, 2.1, 0), cyl(0.94, 0.7, 0.16, hull, 32, 0, 0.07, 0), nil.node);
  const stone = group(ball(0.44, lit(C.gold, 0.9, { flatShading: true, metalness: 0.7 }), 0, 0, 0, 0), ring(0.68, 0.02, neon(C.gold, 2), 0, 0, 0, 40));
  stone.position.set(-1.9, 0.62, 2.2);
  const beamMat = beamMaterial(C.gold, { opacity: 0.85 });
  const beam = put(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, TOP - BOTTOM + 14, 20, 1, true), beamMat), 0, (TOP + BOTTOM) / 2 + 7, 0);
  root.add(cab, stone, beam);

  let known = null;
  let hovered = null;
  let floor = 0;
  const dim = new THREE.Color(0x4a6f9c);
  function tone(n, k) {
    const r = rooms.get(n);
    r.k = k;
    r.rim.color.set(r.accent).multiplyScalar(2).lerp(dim, 1 - k);
    if (n === hovered) r.rim.color.set(C.white).multiplyScalar(2.2);
    r.wall.uniforms.uOpacity.value = 0.05 + 0.3 * k + (n === hovered ? 0.25 : 0);
    r.emblem.tone(k);
    ticks.get(n).color.set(n === hovered || k > 0.5 ? r.accent : 0xb9d4f2).multiplyScalar(1 + k);
  }
  function lights(state, instant) {
    for (const n of FLOORS) {
      const to = state.lit[n] ? 1 : 0;
      const from = rooms.get(n).k;
      if (!known || instant || from === to) tone(n, to);
      else tween(900, (k) => tone(n, from + (to - from) * k), { key: `deck${n}` });
    }
    fine.visible = !!state.lit[-1];
    beam.visible = !!state.beam;
    stone.visible = !!(state.vault || state.turn);
    spineMat.color.set(state.lit[-3] ? C.teal : 0x355574).multiplyScalar(state.lit[-3] ? 2 : 1);
    nil.upgrade([0, -1, -2, -3, 1, 2, 3, 4, 5].map((n) => state.lit[n]));
    known = state;
    engine.wake();
  }

  const stopTick = engine.onTick((t) => {
    if (!root.visible) return;
    nil.tick(t);
    sea.material.uniforms.uTime.value = t;
    for (const h of holos) h.uniforms.uTime.value = t;
    for (const [i, o] of orbits.entries()) o.rotation.y = t * (0.14 - i * 0.05);
    drift(t);
    stone.position.y = 0.62 + Math.sin(t * 1.2) * 0.14;
    stone.rotation.y = t * 0.8;
    orb.scale.setScalar(1 + Math.sin(t * 3) * 0.2);
    for (const [n, r] of rooms) {
      const [l, rt] = r.emblem.sides;
      l.rotation.y = Math.sin(t * 0.55 + n) * 0.6;
      rt.rotation.y = Math.sin(t * 0.55 + n + 2) * 0.6;
      l.position.y = 0.95 + Math.sin(t * 1.1 + n * 1.7) * 0.08;
      rt.position.y = 0.95 + Math.sin(t * 1.1 + n * 1.7 + 2.4) * 0.08;
    }
  });

  const bounds = new THREE.Box3(new THREE.Vector3(-5.2, BOTTOM - 1.6, -4.6), new THREE.Vector3(5.2, TOP + 3, 4.6));
  function shot(target, azimuth, elevation, within, margin) {
    const s = { target, azimuth, elevation };
    s.distance = engine.fit(within, s, margin);
    return s;
  }
  const whole = () => shot(new THREE.Vector3(0, H * 0.95, 0), 0.34, 0.17, bounds, 0.98);
  const near = (n) => shot(new THREE.Vector3(0, n * H + 0.9, 0), 0.3, 0.25, new THREE.Box3(new THREE.Vector3(-5, n * H - 0.8, -3), new THREE.Vector3(5, n * H + 2.6, 3)), 1.02);
  const place = (n) => {
    floor = n;
    cab.position.set(0, n * H, 0);
  };
  /** Numbers grow when the view is short, so they stay readable on a phone. */
  function sizeNumbers() {
    const k = THREE.MathUtils.clamp(560 / Math.max(1, engine.canvas.clientHeight), 1, 2);
    for (const s of numbers) s.scale.copy(s.userData.base).multiplyScalar(k);
  }
  place(0);

  return {
    lights,
    place,
    whole,
    show(v) {
      root.visible = v;
      if (!v) return;
      engine.mood("lobby", BOTTOM - 7);
      engine.lamp(C.cyan, 26, 0, floor * H + 2, 5);
      engine.fill(1.15);
    },
    labels(v) {
      for (const s of numbers) s.visible = v;
    },
    /** Frame the whole tower; `intro` swoops in from high above. */
    settle(intro = false) {
      engine.frame(() => {
        sizeNumbers();
        aim(whole(), { yaw: 0.9, pitch: 0.22, sway: 0.13, keep: true });
      });
      if (intro) {
        const s = whole();
        aim(s, { yaw: 0.9, pitch: 0.22, sway: 0.13, from: { target: new THREE.Vector3(0, H * 3.4, 0), distance: s.distance * 0.45, azimuth: 1.9, elevation: 0.5 } });
      }
    },
    /** Ride from the current floor, the camera swinging around the car. */
    async ride(to) {
      engine.frame(null);
      const from = floor;
      place(to);
      cab.position.y = from * H;
      const ms = Math.min(1700, 650 + 170 * Math.abs(to - from));
      await tween(ms, (k) => {
        const y = from + (to - from) * k;
        cab.position.y = y * H;
        const s = near(y);
        s.azimuth += Math.sin(Math.PI * k) * 0.6;
        aim(s);
        engine.lamp(C.cyan, 26, 0, y * H + 2, 5);
      }, { key: "ride" }).done;
    },
    async zoomTo(n) {
      engine.frame(null);
      sizeNumbers();
      aim(near(n));
      await tween(650, () => {}).done;
    },
    /** Fly into a floor, the last thing seen before its room. */
    async dive(n) {
      const s = near(n);
      s.distance *= 0.34;
      s.azimuth = 0.04;
      s.elevation = 0.14;
      aim(s);
      engine.flash(accentOf(n), 0.25, 0.9);
      await tween(380, () => {}, { curve: ease.linear }).done;
    },
    /** Arrive beside a floor, pulling back from close up (leaving a room). */
    emerge(n) {
      const s = near(n);
      sizeNumbers();
      aim(s, { from: { target: s.target, distance: s.distance * 0.4, azimuth: 0, elevation: 0.14 } });
    },
    fly(s) {
      engine.frame(null);
      aim(s);
    },
    shot,
    floorAt: (e) => engine.cast(e).intersectObjects(hits)[0]?.object.userData.floor ?? null,
    hover(n) {
      if (n === hovered) return;
      const was = hovered;
      hovered = n;
      for (const f of [was, n]) if (rooms.has(f)) tone(f, rooms.get(f).k);
      engine.wake();
    },
    dispose() {
      stopTick();
      shards.dispose();
      wipe(root);
      // Shared geometry that may never have been reached through a mesh.
      for (const g of [deckGeo, rimGeo, lipGeo, hitGeo]) g.dispose();
      hitMat.dispose();
    },
  };
}
