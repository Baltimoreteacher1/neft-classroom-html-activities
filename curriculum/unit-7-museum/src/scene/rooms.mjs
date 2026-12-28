// Gallery halls: one architecture, nine sets of dressing. The exhibit in the middle does the mathematics.
import * as THREE from "three";
import { beamMaterial, ease, holoMaterial } from "../../../../shared/arena3d/kit.mjs";
import { dress } from "./halls.mjs";
import { createLine3d } from "./line3d.mjs";
import { C, cyl, group, hoop, lit, metal, neon, put, rbox, ring, wipe } from "./look.mjs";
import { createNil } from "./nil.mjs";
import { createPlane3d } from "./plane3d.mjs";

const UPGRADES = [0, -1, -2, -3, 1, 2, 3, 4, 5];
// Where the hall floor sits under each kind of exhibit, and how the camera looks at it.
const VIEWS = {
  none: { ground: -4.2, azimuth: 0.16, elevation: 0.15, yaw: 0.9, pitch: 0.3, sway: 0.09, nil: [0, -1.2, 3], box: [[-9.5, -4.2, -3], [9.5, 6, 1]] },
  h: { ground: -4.2, azimuth: 0, elevation: 0.15, yaw: 0.3, pitch: 0.16, sway: 0.025, nil: [-5.8, 2.7, 0.6] },
  v: { ground: -7.6, azimuth: 0, elevation: 0.12, yaw: 0.34, pitch: 0.12, sway: 0.03, nil: [-4.4, 4.2, 0.6] },
  plane: { ground: -1.1, azimuth: 0, elevation: 1.02, yaw: 0.45, pitch: 0.22, sway: 0.025, nil: [-8, 1.6, -5.6] },
  collection: { ground: -2.8, azimuth: 0, elevation: 0.3, yaw: 0.6, pitch: 0.22, sway: 0.07, nil: [-7.6, 3.4, 1], box: [[-7.2, -2.8, -3], [7.2, 1.6, 2.6]] },
};

/** The pieces students move: each gallery has its own object. */
function gemFor(floor) {
  const shape = { 0: () => new THREE.OctahedronGeometry(0.34), "-1": () => new THREE.TorusGeometry(0.26, 0.1, 10, 22), "-2": () => new THREE.OctahedronGeometry(0.38), "-3": () => new THREE.DodecahedronGeometry(0.31), 1: () => new THREE.IcosahedronGeometry(0.28, 0), 2: () => new THREE.SphereGeometry(0.26, 16, 12), 3: () => new THREE.BoxGeometry(0.38, 0.38, 0.38), 4: () => new THREE.DodecahedronGeometry(0.29), 5: () => new THREE.IcosahedronGeometry(0.29, 0) }[floor] ?? (() => new THREE.OctahedronGeometry(0.34));
  return (color) => {
    const white = color === C.white; // the student's own cursor: a teal core, so it never blows out to a blot
    const tint = white ? C.teal : color;
    return group(new THREE.Mesh(shape(), lit(tint, 0.42, { flatShading: true })), ring(0.46, 0.022, neon(white ? C.white : color, white ? 1 : 1.5), 0, 0, 0, 32));
  };
}

/** @param o { kind, floor, label, text, format, fx } */
export function createRoom(engine, o) {
  const { scene, tween, rig } = engine;
  const floorNo = o.floor ?? 0;
  const mood = floorNo < 0 ? "deep" : floorNo > 0 ? "high" : "sea";
  const accent = floorNo < 0 ? C.cyan : floorNo === 0 ? C.teal : C.gold;
  const root = new THREE.Group();
  const shell = new THREE.Group(); // everything standing on the hall floor
  const set = new THREE.Group();
  root.add(shell);
  shell.add(set);
  scene.add(root);

  // The hall: a round dais, an arc of pylons, a portal ring and soft shafts of light.
  const trim = neon(accent, 1.6);
  const trim2 = neon(C.gold, 1.4);
  const base = trim.color.clone();
  const base2 = trim2.color.clone();
  shell.add(cyl(12, 11.2, 0.7, metal(C.hull, { roughness: 0.3, metalness: 0.75 }), 72, 0, -0.35, 0), hoop(12, 0.08, trim, 0, 0.02, 0, 120), hoop(8.4, 0.035, trim2, 0, 0.02, 0, 100), hoop(4, 0.03, trim, 0, 0.02, 0, 72), cyl(9, 2, 3.4, metal(C.hull), 48, 0, -2.4, 0), hoop(9, 0.06, trim2, 0, -0.75, 0, 100));
  const hull = metal(C.hull2, { roughness: 0.4 });
  const pylons = [];
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i - 4) * 0.29;
    const p = group(rbox(0.85, 13, 0.85, hull, 0, 6.5, 0, 0.16), rbox(0.14, 11.6, 0.06, i % 2 ? trim2 : trim, 0, 6.5, 0.45, 0.02), cyl(0.75, 0.95, 0.5, hull, 12, 0, 0.25, 0));
    p.position.set(Math.sin(a) * 14.2, 0, Math.cos(a) * 14.2);
    p.rotation.y = a + Math.PI;
    pylons.push(p);
    shell.add(p);
  }
  const panel = holoMaterial(accent, { opacity: 0.09, lines: 22 });
  const curtain = put(new THREE.Mesh(new THREE.CylinderGeometry(14.6, 14.6, 10, 64, 1, true, Math.PI * 0.62, Math.PI * 0.76), panel), 0, 5.6, 0);
  shell.add(curtain);
  const portal = [group(ring(7.6, 0.12, trim, 0, 0, 0, 120)), group(ring(8.3, 0.04, trim2, 0, 0, 0, 120))];
  for (const [i, p] of portal.entries()) {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      p.add(put(new THREE.Mesh(new THREE.OctahedronGeometry(0.26), i ? trim : trim2), Math.cos(a) * (7.6 + i * 0.7), Math.sin(a) * (7.6 + i * 0.7), 0));
    }
    p.position.set(0, 6, -13);
    shell.add(p);
  }
  portal.forEach((p) => {
    p.visible = o.floor !== -4;
  });
  const shaftMat = beamMaterial(accent, { opacity: 0.16 });
  for (const x of [-10.5, 0, 10.5]) shell.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.9, 13, 24, 1, true), shaftMat), x, 6.5, x ? -7 : -12));

  const room = { locks: null, pedestals: null, open: null };
  const place = o.kind === "collection" ? "collection" : floorNo;
  const animate = dress(place, set, room);

  const gem = gemFor(o.floor);
  const made = {};
  let current = null;
  let currentId = "none";
  const nil = createNil();
  root.add(nil.node);
  const nilGoal = new THREE.Vector3();
  let ground = 0;
  let power = 0;
  let pulse = 0;
  let pick = false;

  const view = () => VIEWS[current ? currentId : o.kind === "collection" ? "collection" : "none"];
  function shot() {
    const v = view();
    const bounds = current?.bounds ?? new THREE.Box3(new THREE.Vector3(...v.box[0]), new THREE.Vector3(...v.box[1]));
    const s = { target: bounds.getCenter(new THREE.Vector3()), azimuth: v.azimuth, elevation: v.elevation };
    s.distance = engine.fit(bounds, s, current ? 1.05 : 1);
    return s;
  }
  function frame(keep) {
    const v = view();
    nilGoal.set(...v.nil);
    ground = v.ground;
    set.position.z = currentId === "plane" && current ? -2.5 : 0;
    set.visible = !(currentId === "plane" && current && (o.floor === -4 || o.kind === "collection"));
    engine.frame(() => engine.aim(shot(), { yaw: v.yaw, pitch: v.pitch, sway: v.sway, keep }));
  }

  function exhibit(kind, vertical) {
    const id = kind === "plane" ? "plane" : vertical ? "v" : "h";
    let entering = false;
    if (!made[id]) {
      made[id] = id === "plane" ? createPlane3d(engine, { label: o.label, gem, walls: o.floor === 3, text: o.text, floor: o.floor === 4 ? 0x1f1a2e : 0x0b1e3a }) : createLine3d(engine, { vertical, label: o.label, gem, format: o.format });
      made[id].root.position.z = id === "plane" ? 0 : 0.4;
      root.add(made[id].root);
    }
    if (current !== made[id]) {
      if (current) current.root.visible = false;
      current = made[id];
      currentId = id;
      current.root.visible = true;
      entering = true;
      frame(false);
    }
    if (entering) {
      const node = current.root;
      tween(650, (k) => {
        node.scale.setScalar(0.6 + 0.4 * k);
        node.position.y = (1 - k) * -1.6;
      }, { curve: ease.outBack, key: "exhibit" });
    }
    return current;
  }

  /** Unlit halls are dim; a restored floor glows. The exhibit is bright either way. */
  function glow() {
    const k = 0.3 + 0.7 * power + pulse;
    trim.color.copy(base).multiplyScalar(k);
    trim2.color.copy(base2).multiplyScalar(k);
    shaftMat.uniforms.uOpacity.value = 0.04 + 0.14 * power + pulse * 0.2;
    panel.uniforms.uOpacity.value = 0.03 + 0.08 * power;
    engine.fill(0.7 + 0.5 * power + pulse);
    engine.lamp(accent, 20 + 26 * power + 60 * pulse, 0, 3.5, 5);
  }

  const stop = engine.onTick((t, dt, still) => {
    const k = still ? 1 : 1 - Math.exp(-dt * 4);
    shell.position.y += (ground - shell.position.y) * k;
    nil.node.position.lerp(nilGoal, k);
    nil.tick(t);
    animate(t);
    current?.tick(t);
    panel.uniforms.uTime.value = t;
    portal[0].rotation.z = t * 0.06;
    portal[1].rotation.z = -t * 0.04;
    if (pulse > 0) {
      pulse = still || pulse < 0.01 ? 0 : pulse * Math.exp(-dt * 2.5);
      glow();
    }
  });

  engine.mood(mood, -14);
  frame(false);
  shell.position.y = ground;
  nil.node.position.copy(nilGoal);
  glow();

  const fireworks = (at, n) => {
    for (let i = 0; i < n; i++) {
      tween(1 + i * 260, () => {}, { curve: ease.linear }).done.then(() => {
        if (!root.parent) return;
        const p = new THREE.Vector3(at.x + Math.sin(i * 2.4) * 7, at.y + 2 + (i % 3) * 1.4, at.z - 2 + Math.cos(i * 1.7) * 2);
        o.fx.burst(p, { count: 70, speed: 6, up: 1.5, size: 0.4 });
        o.fx.wave(p, { color: i % 2 ? C.cyan : C.gold, to: 2.6 });
      });
    }
  };

  return {
    root, exhibit, room,
    current: () => current,
    hide() {
      if (current) current.root.visible = false;
      current = null;
      currentId = "none";
      frame(false);
    },
    /** A drag on the exhibit moves a piece, so the idle drift stops while one can be moved. */
    picking(on) {
      pick = on;
      engine.view.held = pick;
    },
    /** Fly in from the side and above while the pylons rise. */
    enter() {
      if (engine.calm()) return Promise.resolve();
      const s = shot();
      rig.from({ target: s.target, distance: s.distance * 1.9, azimuth: s.azimuth + 0.95, elevation: s.elevation + 0.3 });
      return tween(950, (k) => {
        for (const [i, p] of pylons.entries()) p.scale.y = Math.max(0.02, ease.outBack(Math.min(1, Math.max(0, k * 1.8 - Math.abs(i - 4) * 0.16))));
      }, { curve: ease.linear, key: "enter" }).done;
    },
    /** Pull back before leaving. */
    exit() {
      engine.frame(null);
      const s = shot();
      s.distance *= 1.6;
      s.azimuth -= 0.6;
      s.elevation += 0.22;
      engine.aim(s);
      return tween(300, () => {}).done;
    },
    react(kind, locks) {
      const at = current?.focus() ?? new THREE.Vector3(0, 0, 1);
      if (kind === "spark") {
        o.fx.burst(at);
        o.fx.wave(at, { color: C.gold, to: 2.4 });
        o.fx.wave(at, { color: C.cyan, to: 3.6, ms: 900, delay: 160 });
        rig.punch(1);
        engine.flash(C.teal, 0.28);
        nil.cheer();
        pulse = 0.55;
      } else if (kind === "miss") {
        rig.shake(0.5);
        engine.flash(C.coral, 0.26, 0.5);
        current?.wobble();
        nil.deny();
      } else if (kind === "power" || kind === "beam") {
        const deck = new THREE.Vector3(0, shell.position.y + 0.1, 0);
        for (let i = 0; i < 3; i++) o.fx.wave(deck, { color: i % 2 ? C.cyan : C.gold, from: 1, to: 14, ms: 1300, delay: i * 260, flat: true });
        for (const x of kind === "beam" ? [-9, 0, 9] : [-9, 9]) o.fx.column(new THREE.Vector3(x, shell.position.y, x ? -5 : -10), { color: kind === "beam" ? C.gold : accent });
        fireworks(new THREE.Vector3(0, 0, 0), 4);
        engine.flash(C.gold, 0.45);
        rig.punch(1.3);
        nil.cheer();
        pulse = 1;
      } else if (kind === "lock" && room.locks) {
        const lock = room.locks[Math.min(locks, 9) - 1];
        if (lock) {
          const p = lock.getWorldPosition(new THREE.Vector3());
          o.fx.burst(p);
          o.fx.wave(p, { to: 2 });
        }
        nil.cheer();
        pulse = 0.5;
      } else if (kind === "finale") {
        tween(1600, (k) => room.open?.(k), { key: "door" });
        o.fx.column(new THREE.Vector3(0, shell.position.y, -9.5), { height: 40, radius: 1.6, ms: 2600 });
        fireworks(new THREE.Vector3(0, 0, -2), 9);
        engine.flash(C.gold, 0.6, 0.6);
        rig.shake(0.6);
        nil.cheer();
        pulse = 1.2;
      }
      glow();
      engine.wake();
    },
    lights(state, instant) {
      const on = o.kind !== "gallery" || state.lit[o.floor] ? 1 : 0;
      const from = power;
      const tone = (v) => {
        power = v;
        glow();
      };
      if (instant || from === on) tone(on);
      else tween(1200, (v) => tone(from + (on - from) * v), { key: "power" });
      nil.upgrade(UPGRADES.map((n) => state.lit[n]));
      room.pedestals?.forEach((p, i) => {
        p.visible = !!state.finds[i];
      });
      engine.wake();
    },
    unlock(n) {
      room.locks?.forEach((l, i) => l.material.color.set(i < n ? C.gold : 0x28455c).multiplyScalar(i < n ? 2.2 : 1));
      if (n >= 9 && engine.calm()) room.open?.(1);
      engine.wake();
    },
    dispose() {
      stop();
      engine.frame(null);
      engine.view.held = false;
      wipe(root);
    },
  };
}
