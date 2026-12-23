// FUSE and POWER: the magnetic term-pod field and the exponent press.
import * as THREE from "three";
import { damp, neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";
import {
  add,
  BLUE,
  block,
  empty,
  GOLD,
  GREEN,
  group,
  metal,
  paint,
  SLATE,
  TEAL,
  AMBER,
} from "./arena-props.js";
import { PODS_MAX } from "./math.js";
import { GX0, GX1, GY0, GY1, S_GHOST, S_GLOW, S_POD, S_PRESS } from "./render.js";

const KIND = [TEAL, AMBER, SLATE];
const DOTS_MAX = 128;

export function createFuse(host, root) {
  const g = group(root);
  let wide = true;
  // Field pixels of the game's pods, mapped onto the arena's back plane.
  const wx = (x) => (x - 530) * (wide ? 0.0182 : 0.0125);
  const wy = (y) => (295 - y) * (wide ? 0.0182 : 0.027);

  add(g, new THREE.TorusGeometry(1, 0.012, 6, 96), neon(0x2a7bd8, 1.2), 0, 0, -1.6).name = "ring";
  const ring = g.getObjectByName("ring");
  const capsule = new THREE.CapsuleGeometry(0.46, 0.92, 6, 18);
  capsule.rotateZ(Math.PI / 2);
  const hoop = new THREE.TorusGeometry(0.62, 0.05, 8, 40);
  const bar = roundedBox(0.075, 0.26, 0.07, 0.02, 1);
  const cube = roundedBox(0.075, 0.075, 0.07, 0.02, 1);
  const dark = metal(0x06201d);

  const makePod = () => {
    const pod = group(g);
    const material = metal(BLUE, { emissive: BLUE, emissiveIntensity: 0.25 });
    const body = add(pod, capsule, material);
    body.scale.z = 0.7;
    const halo = add(pod, hoop, neon(GOLD, 2));
    halo.scale.set(1.6, 1, 1);
    halo.position.z = 0.1;
    const counters = group(pod, 0, -0.24, 0.34);
    return { pod, material, halo, counters, tag: host.tag("am-pod"), key: "" };
  };
  const pods = Array.from({ length: PODS_MAX }, makePod);
  const ghost = makePod();

  /** Tier 2: exactly `coef` bars (x, y) or unit cubes (constants) on the pod's face. */
  function count(entry, kind, coef) {
    const key = coef <= 12 ? `${kind}:${coef}` : "";
    if (entry.key === key) return;
    entry.key = key;
    entry.counters.clear();
    if (!key) return;
    for (let k = 0; k < coef; k++)
      add(
        entry.counters,
        kind === 2 ? cube : bar,
        dark,
        (k - (coef - 1) / 2) * 0.115,
        kind === 2 ? 0.02 : 0.06,
        0,
      );
  }

  function pose(entry, x, y, kind, coef, tier, label, dt, t, calm, i) {
    const bob = calm ? 0 : Math.sin(t * 2 + i) * 0.07;
    const px = wx(x);
    const py = wy(y) + bob;
    entry.pod.position.set(px, py, 0);
    entry.pod.scale.set(wide ? 1 : 0.76, wide ? 1.3 : 1.6, 1);
    const color = tier >= 1 ? KIND[kind] : BLUE;
    entry.material.color.set(color);
    entry.material.emissive.set(color);
    const tiles = tier >= 2 && coef <= 12;
    entry.counters.visible = tiles;
    if (tiles) count(entry, kind, coef);
    entry.tag.at.set(px, py + (tiles ? 0.13 : 0), 0.5);
    entry.tag.set(label).show(true);
  }

  return {
    group: g,
    tags: [...pods.map((p) => p.tag), ghost.tag],
    round() {
      for (const entry of pods) entry.key = "";
    },
    frame(isWide) {
      wide = isWide;
      ring.scale.set(wide ? 7.6 : 5.4, 3.4, 1);
      const half = wide ? 8.4 : 6.2;
      return new THREE.Box3(
        new THREE.Vector3(-half, -3.6, -0.4),
        new THREE.Vector3(half, 4.3, 0.6),
      );
    },
    pose(game, dt, t, calm) {
      const at = calm ? game.springs.target : game.springs.pos;
      pods.forEach((entry, i) => {
        const live = i < game.podCount && game.alive[i] === 1;
        entry.pod.visible = live;
        if (!live) return void entry.tag.show(false);
        const x = at[S_POD + 2 * i];
        const y = at[S_POD + 2 * i + 1];
        const kind = game.podKind[i];
        pose(entry, x, y, kind, game.podCoef[i], game.tier, game.podLabels[i], dt, t, calm, i);
        const selected = game.sel[i] === 1;
        entry.halo.visible = selected;
        entry.halo.rotation.x = calm ? 0 : Math.sin(t * 4) * 0.25;
        entry.material.emissiveIntensity = selected ? 0.75 : game.solved ? 0.6 : 0.25;
      });
      const p = game.springs.pos[S_GHOST];
      const flying = game.ghostOn && !calm && p < 0.96;
      ghost.pod.visible = flying;
      ghost.halo.visible = false;
      if (flying) {
        const s = game.st;
        pose(
          ghost,
          s[GX0] + (s[GX1] - s[GX0]) * p,
          s[GY0] + (s[GY1] - s[GY0]) * p,
          0,
          0,
          0,
          game.labels.ghost,
          dt,
          0,
          true,
          0,
        );
        ghost.pod.scale.setScalar(Math.max(0.1, 1 - p * 0.7));
      } else ghost.tag.show(false);
    },
    podAt: (i) => pods[i].pod.position,
    solvedAt: () => pods.filter((p) => p.pod.visible).map((p) => p.pod.position),
    missAt: () => [],
  };
}

export function createPower(host, root) {
  const g = group(root);
  const stack = group(g);
  const press = group(g);
  for (const x of [-1.9, 1.9])
    add(press, roundedBox(0.34, 6.2, 0.5, 0.1), metal(0x24365c), x, 0.2, -0.2);
  add(press, roundedBox(4.6, 0.6, 1, 0.15), metal(0x24365c), 0, 3.4, -0.2);
  add(press, roundedBox(4.6, 0.45, 1.6, 0.12), metal(0x1c2a45), 0, -3, 0);
  const rod = add(press, new THREE.CylinderGeometry(0.2, 0.2, 1, 14), metal(0x5b6f96), 0, 0, -0.1);
  const ram = block(press, 3.1, 0.8, 1.1, 0x8d99ad, 0, 1, 0);
  const output = block(press, 3, 1.4, 1.2, AMBER, 0, -2.05, 0);

  const side = group(g);
  const square = group(side);
  const dots = new THREE.InstancedMesh(
    roundedBox(1, 1, 1, 0.3, 2),
    metal(TEAL, { emissive: TEAL, emissiveIntensity: 0.4 }),
    DOTS_MAX,
  );
  dots.frustumCulled = false;
  side.add(dots);
  const partial = host.tag("am-list");
  const outTag = host.tag("am-crate am-big");
  let factors = [];
  const factorTags = [];
  const times = [];
  for (let i = 0; i < 7; i++) {
    factorTags.push(host.tag("am-plain"));
    if (i) times.push(host.tag("am-times"));
  }
  let wide = true;
  let exponent = 0;
  let shown = 0;
  let pop = 1;
  const place = new THREE.Matrix4();
  const still = new THREE.Quaternion();
  const size = new THREE.Vector3();
  const where = new THREE.Vector3();

  function plates(e) {
    exponent = e;
    empty(stack);
    factors = Array.from({ length: e }, (_, k) =>
      block(stack, 1.7, 0.62, 0.8, BLUE, 0, 2.9 - k * 0.92, 0),
    );
  }

  function grid(b) {
    empty(square);
    const cell = 2.4 / b;
    const points = [];
    for (let k = 0; k <= b; k++) {
      const at = k * cell - 1.2;
      points.push(new THREE.Vector3(at, -1.2, 0), new THREE.Vector3(at, 1.2, 0));
      points.push(new THREE.Vector3(-1.2, at, 0), new THREE.Vector3(1.2, at, 0));
    }
    const lines = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: GOLD }),
    );
    square.add(lines);
  }

  /** The game's dot array, with a wider gap every `base` dots. */
  function array(game, dt) {
    const { dotCols: cols, dotRows: rows } = game;
    const b = game.round.b;
    if (shown !== game.stacked) {
      shown = game.stacked;
      pop = 0;
    }
    pop = damp(pop, 1, 8, dt);
    let n = 0;
    if (cols && rows) {
      const wideOf = cols + Math.floor((cols - 1) / b) * 0.35;
      const tallOf = rows + Math.floor((rows - 1) / b) * 0.35;
      const step = Math.min(3.9 / wideOf, 3 / tallOf, 0.5);
      size.setScalar(step * 0.72 * Math.max(0.05, pop));
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols && n < DOTS_MAX; c++) {
          where.set(
            (c + Math.floor(c / b) * 0.35 - (wideOf - 1) / 2) * step,
            -1.3 + ((tallOf - 1) / 2 - r - Math.floor(r / b) * 0.35) * step,
            0,
          );
          dots.setMatrixAt(n++, place.compose(where, still, size));
        }
    }
    dots.count = n;
    dots.instanceMatrix.needsUpdate = true;
  }

  return {
    group: g,
    tags: [partial, outTag, ...factorTags, ...times],
    round(game) {
      plates(game.round.e);
      grid(game.round.b);
      shown = 0;
    },
    frame(isWide) {
      wide = isWide;
      stack.position.set(wide ? -5.2 : -3.6, 0, 0);
      press.position.set(wide ? -0.6 : 0.9, 0, 0);
      side.position.set(wide ? 5.2 : 0, wide ? 0 : -5.4, 0);
      square.position.set(wide ? 0 : -2.4, wide ? 1.9 : -1.3, 0);
      dots.position.x = wide ? 0 : 1.9;
      return wide
        ? new THREE.Box3(new THREE.Vector3(-6.4, -3.4, -0.4), new THREE.Vector3(7.4, 4.2, 0.8))
        : new THREE.Box3(new THREE.Vector3(-4.8, -8.4, -0.4), new THREE.Vector3(3.8, 4.6, 0.8));
    },
    pose(game, dt, t, calm) {
      const r = game.round;
      const L = game.labels;
      if (exponent !== r.e) plates(r.e);
      const done = (calm ? game.springs.target : game.springs.pos)[S_GLOW] > 0.5;
      const travel = (calm ? game.springs.target : game.springs.pos)[S_PRESS];
      const head = 1.9 - Math.min(1.15, Math.max(-0.2, travel)) * 2.85;
      ram.position.y = head;
      rod.position.y = (head + 3.4) / 2;
      rod.scale.y = Math.max(0.1, 3.4 - head);
      paint(ram, done ? GREEN : 0x8d99ad, done ? 0.5 : 0.12);
      paint(output, done ? GREEN : AMBER, done ? 0.55 : 0.12);
      factors.forEach((plate, k) => {
        plate.rotation.y = calm ? 0 : Math.sin(t * 1.4 + k * 0.6) * 0.14;
        // Plates lit by the student's own stacking steps (tier 2).
        paint(plate, game.tier >= 2 && k < game.stacked ? TEAL : BLUE, 0.3);
      });
      factorTags.forEach((tag, k) => {
        tag.show(k < r.e);
        tag.at.set(stack.position.x, 2.9 - k * 0.92, 0.5);
        tag.set(L.base);
      });
      times.forEach((tag, k) => {
        tag.show(k < r.e - 1);
        tag.at.set(stack.position.x + 1.2, 2.9 - k * 0.92 - 0.46, 0.4);
        tag.set("×");
      });
      outTag.at.set(press.position.x, -2.05, 0.7);
      outTag.set(L.out).show(true);
      square.visible = game.tier >= 1 && r.e === 2;
      const list = game.tier >= 1 ? game.partials.slice(0, game.partialN).join("\n") : "";
      partial.at.set(side.position.x + (wide ? 0 : 1.6), side.position.y + 2.3, 0);
      partial.set(list).show(Boolean(list));
      dots.visible = game.tier >= 2;
      array(game, dt);
    },
    solvedAt: () => [new THREE.Vector3(press.position.x, -1.6, 0.8)],
    missAt: () => [new THREE.Vector3(press.position.x, ram.position.y - 0.4, 0.8)],
  };
}
