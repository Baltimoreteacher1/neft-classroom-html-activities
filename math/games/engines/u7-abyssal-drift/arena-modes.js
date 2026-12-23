// The four machines' own pieces on the plane: vent, readings, tether cable and mirror contact.
// Positions come from the round and the game's springs; no answer is shown before it is earned.
import * as THREE from "three";
import { neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";
import { add, group, metal } from "./arena-sea.js";
import { DRONE_X, HULL_X, I_FIRED, I_LINKS, I_SOLVED, S_CABLE, S_X, S_Y } from "./render.js";

const RUNG = [0x46c2b8, 0xffd166];
const CABLE_PARTS = 40;
const LINKS_MAX = 20;
const bar = new THREE.BoxGeometry(1, 1, 1);
const UP = new THREE.Vector3(0, 1, 0);

/** A straight bar between two points on the plane. */
function span(mesh, ax, ay, bx, by, thick, z = 0.2) {
  const dx = bx - ax;
  const dy = by - ay;
  mesh.position.set((ax + bx) / 2, (ay + by) / 2, z);
  mesh.scale.set(Math.hypot(dx, dy), thick, thick);
  mesh.rotation.z = Math.atan2(dy, dx);
}

const line = (parent, color, power = 1.2) => add(parent, bar.clone(), neon(color, power));

/** Alternating one-metre rungs from the surface to n metres up or down. */
function rungs(parent) {
  const list = Array.from({ length: 10 }, (_, i) =>
    add(parent, roundedBox(0.56, 0.18, 0.2, 0.06, 1), metal(RUNG[(i + 1) & 1], { emissive: RUNG[(i + 1) & 1], emissiveIntensity: 0.6 })),
  );
  return (x, value) =>
    list.forEach((rung, i) => {
      rung.visible = i < Math.abs(value);
      rung.position.set(x, Math.sign(value) * (i + 1), 0.25);
    });
}

function createNav(host, root) {
  const g = group(root);
  const vent = group(g);
  add(vent, new THREE.ConeGeometry(0.75, 0.9, 9, 1, true), metal(0xff9f6b, { emissive: 0x8a2a08, side: THREE.DoubleSide }), 0, -0.35, 0);
  add(vent, new THREE.TorusGeometry(0.2, 0.08, 8, 18), neon(0xffd166, 2), 0, 0.1, 0).rotation.x = Math.PI / 2;
  let puff = 0;
  return {
    group: g,
    tags: [],
    pose(game, dt, t, calm) {
      vent.visible = game.s[I_SOLVED] === 1;
      if (!vent.visible) return;
      vent.position.set(game.q.x, game.q.y, -0.05);
      if (!calm && (puff += dt) > 0.09) {
        puff = 0;
        host.particles.burst({ x: game.q.x, y: game.q.y + 0.2, z: 0.1 }, { count: 3, colors: [0xff9f6b, 0xffd166], speed: 0.8, up: 2.4, gravity: -1.5, life: 1.1, size: 0.3 });
      }
    },
  };
}

function createHull(host, root) {
  const g = group(root);
  const drone = group(g);
  add(drone, roundedBox(1.4, 0.55, 0.6, 0.2), metal(0xc9d4ea), 0, 0, 0);
  const rotors = [-0.9, 0.9].map((x) => add(drone, roundedBox(0.8, 0.07, 0.12, 0.03), metal(0xeef4ff), x, 0.45, 0));
  for (const x of [-0.9, 0.9]) add(drone, new THREE.CylinderGeometry(0.05, 0.05, 0.3, 6), metal(0x8da0c0), x, 0.3, 0);
  const buoy = group(g);
  const float = add(buoy, new THREE.SphereGeometry(0.52, 20, 14), metal(0xff6b6b, { emissive: 0x551010 }));
  const chain = line(buoy, 0xa9b6d3, 0.8);
  const weight = add(buoy, roundedBox(0.9, 0.42, 0.6, 0.1), metal(0x8d99ad));
  const flags = [0, 1, 2].map((i) => {
    const flag = group(g);
    add(flag, new THREE.SphereGeometry(0.22, 14, 10), neon(0xffd166, 1.6));
    add(flag, new THREE.BoxGeometry(1, 0.1, 0.1), neon(0xffd166, 1), 0.5, 0, 0);
    flag.position.x = 5 + i * 2;
    return flag;
  });
  const ghost = add(g, new THREE.CapsuleGeometry(0.46, 1.25, 6, 14), new THREE.MeshBasicMaterial({ color: 0xf2b45a, transparent: true, opacity: 0.32, depthWrite: false }));
  ghost.rotation.z = Math.PI / 2;
  const real = line(g, 0x46c2b8);
  const mirror = line(g, 0x46c2b8, 0.8);
  const givenRungs = rungs(g);
  const ownRungs = rungs(g);
  const tags = {
    given: host.tag("ad-gold"),
    abs: host.tag("ad-teal"),
    readings: [0, 1, 2].map(() => host.tag("ad-gold")),
  };
  return {
    group: g,
    tags: [tags.given, tags.abs, ...tags.readings],
    pose(game, _dt, t, calm) {
      const q = game.q;
      const match = q.variant === "match";
      const y = (calm ? game.springs.target : game.springs.pos)[S_Y];
      drone.visible = match && q.drone;
      buoy.visible = match && !q.drone;
      if (match) {
        drone.position.set(DRONE_X, q.given, 0);
        for (const rotor of rotors) rotor.scale.x = calm ? 1 : Math.abs(Math.sin(t * 30)) * 0.8 + 0.2;
        float.position.set(DRONE_X, 0, 0);
        span(chain, DRONE_X, 0, DRONE_X, q.given, 0.06, 0);
        weight.position.set(DRONE_X, q.given, 0);
      }
      tags.given.at.set(DRONE_X + 1.9, q.given ?? 0, 0.3);
      tags.given.set(game.labels.given).show(match);
      givenRungs(DRONE_X + 0.75, match && game.tier >= 2 ? q.given : 0);
      flags.forEach((flag, i) => {
        const on = !match && game.tier >= 1 && i < q.readings.length;
        flag.visible = on;
        if (on) flag.position.y = q.readings[i];
        tags.readings[i].at.set(5 + i * 2 + 0.4, (q.readings[i] ?? 0) + 0.75, 0.3);
        tags.readings[i].set([game.labels.r0, game.labels.r1, game.labels.r2][i]).show(on);
      });
      const scaffold = game.tier >= 1;
      ghost.visible = real.visible = mirror.visible = scaffold;
      ghost.position.set(HULL_X, -y, 0);
      span(real, HULL_X - 1.55, 0, HULL_X - 1.55, y, 0.14);
      span(mirror, HULL_X - 1.9, 0, HULL_X - 1.9, -y, 0.14);
      tags.abs.at.set(HULL_X - 3.7, y / 2, 0.3);
      tags.abs.set(game.labels.abs).show(scaffold);
      const d = game.springs.target[S_Y];
      ownRungs(HULL_X + 1.6, game.tier >= 2 ? d : 0);
    },
  };
}

function createTether(host, root) {
  const g = group(root);
  const beacons = [0, 1].map(() => {
    const beacon = group(g);
    add(beacon, new THREE.OctahedronGeometry(0.36), neon(0xff6b6b, 1.5));
    add(beacon, new THREE.TorusGeometry(0.55, 0.05, 8, 32), neon(0xffd1d1, 1.2));
    return beacon;
  });
  const segments = [line(g, 0x7bdc8f), line(g, 0xff9f6b)];
  const links = Array.from({ length: LINKS_MAX }, (_, i) => line(g, RUNG[i & 1], 1.1));
  const parts = Array.from({ length: CABLE_PARTS }, () =>
    add(g, new THREE.CylinderGeometry(0.09, 0.09, 1, 8), neon(0xf2b45a, 1.3)),
  );
  const coil = add(g, new THREE.TorusGeometry(1, 0.09, 8, 40), neon(0xf2b45a, 1.2));
  const tip = add(g, new THREE.SphereGeometry(0.22, 12, 8), neon(0xff6b6b, 2));
  const tags = { a: host.tag("ad-mark"), b: host.tag("ad-mark"), segA: host.tag("ad-green"), segB: host.tag("ad-orange") };
  const at = new THREE.Vector3();
  const next = new THREE.Vector3();
  const way = new THREE.Vector3();

  function cable(game, ax, ay, dx, dy, calm) {
    const D = game.q.distance;
    const len = game.len;
    const fired = game.s[I_FIRED] === 1;
    const f = calm ? 1 : game.springs.pos[S_CABLE];
    coil.visible = !fired;
    coil.position.set(ax, ay, 0.1);
    coil.scale.setScalar((9 + Math.min(20, len) * 0.7) / 22);
    const short = len < D;
    const reach = (short ? len : D) * f;
    const ex = ax + dx * reach;
    const ey = ay + dy * reach;
    // Extra length sags to one side, as in the flat drawing.
    const sag = short ? 0 : (len - D) * 0.6 * f;
    const cx = (ax + ex) / 2 + (dy !== 0 ? sag : 0);
    const cy = (ay + ey) / 2 - (dx !== 0 ? sag : 0);
    const color = short || len !== D ? 0xf2b45a : 0x7bdc8f;
    tip.visible = fired && short;
    tip.position.set(ex, ey, 0.3);
    at.set(ax, ay, 0.3);
    parts.forEach((part, i) => {
      part.visible = fired && reach > 0.01;
      const u = (i + 1) / CABLE_PARTS;
      const v = 1 - u;
      next.set(v * v * ax + 2 * u * v * cx + u * u * ex, v * v * ay + 2 * u * v * cy + u * u * ey, 0.3);
      way.subVectors(next, at);
      const length = way.length();
      part.position.copy(at).addScaledVector(way, 0.5);
      part.scale.y = length + 0.03;
      if (length > 1e-6) part.quaternion.setFromUnitVectors(UP, way.divideScalar(length));
      part.material.color.set(color).multiplyScalar(1.3);
      at.copy(next);
    });
  }

  return {
    group: g,
    tags: Object.values(tags),
    pose(game, _dt, t, calm) {
      const q = game.q;
      const { A, B } = q;
      const dx = q.horizontal ? Math.sign(q.b - q.a) : 0;
      const dy = q.horizontal ? 0 : Math.sign(q.b - q.a);
      [A, B].forEach((p, i) => {
        beacons[i].position.set(p.x, p.y, 0.05);
        beacons[i].rotation.y = calm ? 0 : Math.sin(t * 2 + i) * 0.6;
      });
      tags.a.at.set(A.x, A.y + 1, 0.3);
      tags.a.set("A").show(true);
      tags.b.at.set(B.x, B.y + 1, 0.3);
      tags.b.set("B").show(true);
      // Distances from the axis to each beacon, offset so overlap stays visible.
      const cx = q.horizontal ? 0 : A.x;
      const cy = q.horizontal ? A.y : 0;
      const ox = dy !== 0 ? 0.45 : 0;
      const oy = dx !== 0 ? 0.45 : 0;
      const scaffold = game.tier >= 1;
      segments[0].visible = segments[1].visible = scaffold;
      span(segments[0], cx - ox, cy + oy, A.x - ox, A.y + oy, 0.16);
      span(segments[1], cx + ox, cy - oy, B.x + ox, B.y - oy, 0.16);
      tags.segA.at.set((cx + A.x) / 2 - ox * 3.4, (cy + A.y) / 2 + oy * 4, 0.3);
      tags.segA.set(game.labels.segA).show(scaffold);
      tags.segB.at.set((cx + B.x) / 2 + ox * 3.4, (cy + B.y) / 2 - oy * 2.6, 0.3);
      tags.segB.set(game.labels.segB).show(scaffold);
      // Unit links laid from A toward B; no count is printed.
      links.forEach((link, k) => {
        link.visible = game.tier >= 2 && k < game.s[I_LINKS];
        if (!link.visible) return;
        const end = Math.min(k + 1, q.distance);
        span(link, A.x + dx * k, A.y + dy * k, A.x + dx * end, A.y + dy * end, 0.28, 0.22);
      });
      cable(game, A.x, A.y, dx, dy, calm);
    },
  };
}

function createMirror(host, root) {
  const g = group(root);
  const water = new THREE.MeshBasicMaterial({ color: 0x46c2b8, transparent: true, opacity: 0.45, depthWrite: false });
  const axis = add(g, bar, water);
  const contact = group(g);
  add(contact, new THREE.OctahedronGeometry(0.5), metal(0xff6b6b, { emissive: 0xaa2020 }));
  const halo = add(contact, new THREE.TorusGeometry(0.75, 0.04, 8, 36), neon(0xff9f9f, 1.2));
  const drop = line(g, 0xff9f6b);
  const tags = { p: host.tag("ad-mark"), dist: host.tag("ad-orange") };
  return {
    group: g,
    tags: Object.values(tags),
    pose(game, _dt, t, calm) {
      const { p, axis: mirrorAxis } = game.q;
      const flip = mirrorAxis === "x";
      axis.scale.set(flip ? 20 : 0.36, flip ? 0.36 : 20, 0.02);
      contact.position.set(p.x, p.y, 0.1);
      contact.rotation.y = calm ? 0 : t * 1.4;
      halo.scale.setScalar(calm ? 1 : 1 + ((t * 0.8) % 1) * 0.5);
      tags.p.at.set(p.x, p.y + 1.1, 0.3);
      tags.p.set("P").show(true);
      const scaffold = game.tier >= 1;
      drop.visible = scaffold;
      const fx = flip ? p.x : 0;
      const fy = flip ? 0 : p.y;
      span(drop, p.x, p.y, fx, fy, 0.13, 0.15);
      tags.dist.at.set((p.x + fx) / 2 + (flip ? 1.9 : 0.9), (p.y + fy) / 2 + 0.5, 0.3);
      tags.dist.set(game.labels.mDist).show(scaffold);
    },
  };
}

/** Tier 1 lines from the sub to both axes (navigate and mirror). */
export function createProjections(root) {
  const g = group(root);
  const toX = line(g, 0xffd166, 1);
  const toY = line(g, 0x8fc7ff, 1);
  return (game, calm) => {
    g.visible = game.tier >= 1 && (game.mode === "nav" || game.mode === "mirror");
    if (!g.visible) return;
    const at = calm ? game.springs.target : game.springs.pos;
    span(toX, at[S_X], at[S_Y], at[S_X], 0, 0.09, 0.12);
    span(toY, at[S_X], at[S_Y], 0, at[S_Y], 0.09, 0.12);
  };
}

export const createModes = (host, root) => ({
  nav: createNav(host, root),
  hull: createHull(host, root),
  tether: createTether(host, root),
  mirror: createMirror(host, root),
});
