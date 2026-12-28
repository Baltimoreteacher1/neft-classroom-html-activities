// UNPACK and PACK: two conveyor lines, their crates, and the bench under them that carries the
// area model and the algebra tiles. Everything shown is read from the game; nothing is decided here.
import * as THREE from "three";
import { damp, roundedBox } from "../../../../shared/arena3d/kit.mjs";
import {
  add,
  AMBER,
  belt,
  BLUE,
  block,
  empty,
  gate,
  GOLD,
  GREEN,
  group,
  metal,
  paint,
  TEAL,
} from "./arena-props.js";
import { TILE_MAX } from "./math.js";
import { S_GLOW, S_L1, S_L2, S_P1, S_P2 } from "./render.js";

const Y = [1.5, -1.1];
/** Length of an x-bar in unit squares: deliberately not a whole number. */
const X_UNITS = 3.6;
const BENCH_Y = -3.4;

const spring = (game, i, calm) => (calm ? game.springs.target[i] : game.springs.pos[i]);

function bench(parent) {
  const g = group(parent, 0, BENCH_Y, 0);
  const slab = add(g, roundedBox(1, 0.24, 3.8, 0.1), metal(0x121c38), 0, -0.16, 0);
  return { g, slab };
}

/** Side by side on a wide field; stacked and enlarged on a narrow one. */
function benches(left, right, wide, x0) {
  const size = wide ? 1 : 1.7;
  left.g.scale.setScalar(size);
  right.g.scale.setScalar(size);
  left.g.position.set(wide ? -4.3 : 0, BENCH_Y, 0);
  right.g.position.set(wide ? 4.3 : 0, wide ? BENCH_Y : BENCH_Y - 5, 0);
  left.slab.scale.x = right.slab.scale.x = 7.8;
  const low = wide ? -4.2 : -10.2;
  return new THREE.Box3(new THREE.Vector3(x0, low, -0.8), new THREE.Vector3(7.9, 4.1, 1.8));
}

/** Flat tiles on a bench: one rounded tile per entry of [x, z, width, depth, color]. */
function tiles(parent, list, height = 0.2) {
  for (const [x, z, w, d, color] of list)
    add(
      parent,
      roundedBox(Math.max(0.03, w - 0.04), height, Math.max(0.03, d - 0.04), 0.03, 1),
      metal(color, { emissive: color, emissiveIntensity: 0.18 }),
      x,
      height / 2,
      z,
    );
}

/** a rows of (p x-bars, or p units) followed by c units, drawn to one common scale. */
function arrayCells(r, width, depth) {
  const long = r.numeric ? 1 : X_UNITS;
  const unit = Math.min(width / (r.p * long + r.c + 0.6), depth / r.a, 0.62);
  const total = (r.p * long + r.c + 0.6) * unit;
  const cells = [];
  for (let i = 0; i < r.a; i++) {
    let x = -total / 2;
    const z = (i - (r.a - 1) / 2) * unit;
    for (let k = 0; k < r.p + r.c; k++) {
      const first = k < r.p;
      const w = unit * (first ? long : 1);
      cells.push({ x: x + w / 2, z, w, d: unit, first });
      x += w;
      if (k === r.p - 1) x += 0.6 * unit;
    }
  }
  const split = -total / 2 + r.p * long * unit;
  return {
    cells,
    unit,
    b: (split - total / 2) / 2,
    c: (split + 0.6 * unit + total / 2) / 2,
    left: -total / 2,
  };
}

export function createUnpack(host, root) {
  const g = group(root);
  const lines = [belt(g, -2.6, 7.6, Y[0], AMBER), belt(g, -2.6, 7.6, Y[1], TEAL)];
  const locks = [gate(g, 5.5, Y[0], AMBER), gate(g, 5.5, Y[1], TEAL)];
  // The composite crate: the outer factor outside, the two inner terms between brackets.
  const composite = group(g, -5.6, 0.2, 0);
  const shell = block(composite, 4.4, 1.7, 1.1, 0x24365c, 0, 0, 0);
  block(composite, 1.1, 1.2, 0.3, AMBER, -1.5, 0, 0.6);
  for (const [x, turn] of [
    [-0.75, 1],
    [1.95, -1],
  ]) {
    const bar = metal(TEAL, { emissive: TEAL, emissiveIntensity: 0.8 });
    add(composite, new THREE.BoxGeometry(0.1, 1.3, 0.1), bar, x, 0, 0.62);
    for (const y of [-0.65, 0.65])
      add(composite, new THREE.BoxGeometry(0.3, 0.1, 0.1), bar, x + 0.12 * turn, y, 0.62);
  }
  const splitter = add(
    g,
    new THREE.OctahedronGeometry(0.75),
    metal(BLUE, { emissive: 0x2fd6ff, emissiveIntensity: 0.35 }),
    -2.7,
    0.2,
    0,
  );
  const crates = [block(g, 2.2, 1, 1, AMBER, -2, 0, 0), block(g, 2.2, 1, 1, TEAL, -2, 0, 0)];

  const tileBench = bench(g);
  const areaBench = bench(g);
  const tileBox = group(tileBench.g);
  const areaBox = group(areaBench.g);
  let grouped = [];
  let layout = null;

  const tag = {
    outer: host.tag("am-dark"),
    inner: host.tag("am-plain"),
    k1: host.tag("am-crate"),
    k2: host.tag("am-crate"),
    count: host.tag(),
    a: host.tag("am-amber"),
    b: host.tag("am-amber"),
    c: host.tag("am-teal"),
  };
  const at = [-2, -2];
  let drop = 0;

  return {
    group: g,
    tags: Object.values(tag),
    round(game) {
      const r = game.round;
      empty(tileBox);
      empty(areaBox);
      layout = arrayCells(r, 7.4, 3.2);
      tiles(
        areaBox,
        layout.cells.map((c) => [c.x, c.z, c.w, c.d, c.first ? AMBER : TEAL]),
        0.1,
      );
      grouped = [];
      tiles(
        tileBox,
        layout.cells.map((c) => [c.x, c.z, c.w * (c.first ? 1 : 0.8), c.d * 0.8, BLUE]),
        0.34,
      );
      grouped = tileBox.children;
      at[0] = at[1] = -2;
      drop = game.play?.stage.calm ? 0 : 1;
    },
    /** Narrow fields stack the two benches and pull the line in. */
    frame(wide) {
      composite.position.x = wide ? -5.6 : -5.1;
      return benches(tileBench, areaBench, wide, -8.1);
    },
    pose(game, dt, t, calm) {
      const r = game.round;
      const L = game.labels;
      const done = spring(game, S_GLOW, calm) > 0.5;
      drop = calm ? 0 : damp(drop, 0, 5, dt);
      lines.forEach((line, i) => line.roll(t * (i ? 0.9 : 1)));
      locks.forEach((lock, i) => lock.level(spring(game, i ? S_L2 : S_L1, calm)));
      composite.position.y = 0.2 + drop * 4;
      splitter.rotation.set(t * 0.7, t, 0);
      paint(shell, done ? GREEN : 0x24365c);
      crates.forEach((crate, i) => {
        at[i] = damp(at[i], -2 + spring(game, i ? S_P2 : S_P1, calm) * 7.5, 16, dt);
        crate.position.set(at[i], Y[i] + 0.55, 0);
        paint(crate, done ? GREEN : i ? TEAL : AMBER, done ? 0.55 : 0.12);
      });
      tileBench.g.visible = game.tier >= 2;
      areaBench.g.visible = game.tier >= 1;
      grouped.forEach((mesh, i) => {
        const on = i < game.grouped;
        const color = on ? (layout.cells[i].first ? AMBER : TEAL) : BLUE;
        mesh.material.color.set(color);
        mesh.material.emissive.set(color);
        mesh.position.y = damp(mesh.position.y, on ? 0.4 : 0.17, 12, dt);
      });
      const cx = composite.position.x;
      tag.outer.at.set(cx - 1.5, 0.2 + drop * 4, 0.8);
      tag.outer.set(L.outer).show(true);
      tag.inner.at.set(cx + 0.6, 0.2 + drop * 4, 0.7);
      tag.inner.set(L.inner).show(true);
      tag.k1.at.set(at[0], Y[0] + 0.55, 0.6);
      tag.k1.set(L.k1).show(true);
      tag.k2.at.set(at[1], Y[1] + 0.55, 0.6);
      tag.k2.set(L.k2).show(true);
      const front = (r.a / 2) * layout.unit + 0.15;
      const tx = tileBench.g.position;
      const k = areaBench.g.scale.x;
      tag.count.at.set(tx.x, tx.y + 0.4, Math.max(1.7, front + 0.5) * k);
      tag.count.set(L.tiles).show(game.tier >= 2);
      const ax = areaBench.g.position;
      tag.a.at.set(ax.x + (layout.left - 0.4) * k, ax.y + 0.3, 0);
      tag.a.set(L.outer).show(game.tier >= 1);
      tag.b.at.set(ax.x + layout.b * k, ax.y + 0.3, -(front + 0.25) * k);
      tag.b.set(L.areaB).show(game.tier >= 1);
      tag.c.at.set(ax.x + layout.c * k, ax.y + 0.3, (front + 0.35) * k);
      tag.c.set(L.areaC).show(game.tier >= 1);
    },
    solvedAt: () => [new THREE.Vector3(5.5, Y[0] + 0.8, 0), new THREE.Vector3(5.5, Y[1] + 0.8, 0)],
    missAt: () => [
      new THREE.Vector3(at[0], Y[0] + 0.6, 0.4),
      new THREE.Vector3(at[1], Y[1] + 0.6, 0.4),
    ],
  };
}

export function createPack(host, root) {
  const g = group(root);
  const lines = [belt(g, -8.6, 1, Y[0], AMBER), belt(g, -8.6, 1, Y[1], TEAL)];
  const locks = [gate(g, -1.35, Y[0], AMBER), gate(g, -1.35, Y[1], TEAL)];
  const crates = [block(g, 2.2, 1, 1, AMBER, -7.5, 0, 0), block(g, 2.2, 1, 1, TEAL, -7.5, 0, 0)];
  const packer = group(g, 4, 0.55, -0.3);
  add(packer, roundedBox(6.2, 4.4, 1.2, 0.3), metal(0x1c2a45), 0, 0, -0.4);
  for (const y of [-2.2, 2.2])
    add(packer, roundedBox(6.4, 0.22, 1.6, 0.08), metal(AMBER), 0, y, -0.3);
  for (const x of [-3.1, 3.1])
    add(packer, roundedBox(0.22, 4.6, 1.6, 0.08), metal(AMBER), x, 0, -0.3);
  const panel = block(packer, 5, 1.6, 0.4, 0x24365c, 0, 0, 0.45);
  const ram = add(packer, roundedBox(1.6, 0.5, 0.8, 0.1), metal(BLUE), 0, 1.5, 0.3);

  const tileBench = bench(g);
  const areaBench = bench(g);
  const trays = group(tileBench.g);
  const xTile = new THREE.InstancedMesh(
    roundedBox(0.14, 0.55, 0.14, 0.03, 1),
    metal(AMBER, { emissive: AMBER, emissiveIntensity: 0.3 }),
    TILE_MAX,
  );
  const unit = new THREE.InstancedMesh(
    roundedBox(0.15, 0.15, 0.15, 0.03, 1),
    metal(TEAL, { emissive: TEAL, emissiveIntensity: 0.3 }),
    TILE_MAX,
  );
  xTile.frustumCulled = unit.frustumCulled = false;
  tileBench.g.add(xTile, unit);
  // Schematic area model: two regions labelled with the given terms, sized like the flat one.
  const model = group(areaBench.g);
  tiles(model, [
    [-0.9, 0, 3.6, 2.4, 0x6e5526],
    [2.25, 0, 2.7, 2.4, 0x1f5a57],
  ]);

  const tag = {
    t1: host.tag("am-crate"),
    t2: host.tag("am-crate"),
    packed: host.tag("am-plain am-big"),
    count: host.tag(),
    g: host.tag("am-gold"),
    in1: host.tag("am-gold"),
    in2: host.tag("am-gold"),
    a1: host.tag("am-amber"),
    a2: host.tag("am-teal"),
  };
  const at = [-7.5, -7.5];
  let groups = 0;
  let shown = 0;
  let grow = 1;
  const place = new THREE.Matrix4();

  function buildTrays(count) {
    groups = count;
    empty(trays);
    const width = 7.4 / count;
    for (let i = 0; i < count; i++)
      tiles(trays, [[-3.7 + width * (i + 0.5), 0, width, 3.4, i % 2 ? 0x1a2747 : 0x24345c]], 0.04);
  }

  /** Tile k goes to group k % groups, as the flat field deals them. */
  function deal(game, dt) {
    const count = game.grouped;
    const A = game.round.A;
    const width = 7.4 / groups;
    const columns = Math.max(1, Math.floor((width - 0.08) / 0.19));
    grow = damp(grow, 1, 9, dt);
    let x = 0;
    let u = 0;
    for (let k = 0; k < count; k++) {
      const slot = (k / groups) | 0;
      const column = slot % columns;
      const px = -3.7 + width * (k % groups) + width / 2 + (column - (columns - 1) / 2) * 0.19;
      const pz = 1.3 - ((slot / columns) | 0) * 0.3;
      const lift = k === count - 1 ? (1 - grow) * 2.5 : 0;
      if (k < A) xTile.setMatrixAt(x++, place.makeTranslation(px, 0.34 + lift, pz));
      else unit.setMatrixAt(u++, place.makeTranslation(px, 0.14 + lift, pz));
    }
    xTile.count = x;
    unit.count = u;
    xTile.instanceMatrix.needsUpdate = unit.instanceMatrix.needsUpdate = true;
  }

  return {
    group: g,
    tags: Object.values(tag),
    round() {
      groups = shown = 0;
      at[0] = at[1] = -7.5;
    },
    frame(wide) {
      return benches(tileBench, areaBench, wide, -8.5);
    },
    pose(game, dt, t, calm) {
      const L = game.labels;
      const done = spring(game, S_GLOW, calm) > 0.5;
      lines.forEach((line) => line.roll(t));
      locks.forEach((lock, i) => lock.level(spring(game, i ? S_L2 : S_L1, calm)));
      crates.forEach((crate, i) => {
        at[i] = damp(at[i], -7.5 + spring(game, i ? S_P2 : S_P1, calm) * 7.5, 16, dt);
        crate.position.set(at[i], Y[i] + 0.55, 0);
        paint(crate, done ? GREEN : i ? TEAL : AMBER, done ? 0.55 : 0.12);
      });
      paint(panel, done ? GREEN : 0x24365c, done ? 0.5 : 0.12);
      ram.position.y = 1.5 - (done ? 0.45 : 0) + Math.sin(t * 2) * 0.06;
      tileBench.g.visible = game.tier >= 2;
      areaBench.g.visible = game.tier >= 1;
      if (groups !== game.gVal) buildTrays(game.gVal);
      if (shown !== game.grouped) {
        if (game.grouped > shown) grow = 0;
        shown = game.grouped;
      }
      deal(game, dt);
      tag.t1.at.set(at[0], Y[0] + 0.55, 0.6);
      tag.t1.set(L.t1).show(true);
      tag.t2.at.set(at[1], Y[1] + 0.55, 0.6);
      tag.t2.set(L.t2).show(true);
      tag.packed.at.set(4, 0.55, 0.6);
      tag.packed.set(L.packed).show(true);
      const tx = tileBench.g.position;
      const k = areaBench.g.scale.x;
      tag.count.at.set(tx.x, tx.y + 0.1, 2.3 * k);
      tag.count.set(L.tiles).show(game.tier >= 2);
      const ax = areaBench.g.position;
      const area = game.tier >= 1;
      const label = (entry, text, x, z) => {
        entry.at.set(ax.x + x * k, ax.y + 0.3, z * k);
        entry.set(text).show(area);
      };
      label(tag.g, L.g, -3.2, 0);
      label(tag.in1, L.in1, -0.9, -1.6);
      label(tag.in2, L.in2, 2.25, -1.6);
      label(tag.a1, L.t1, -0.9, 0);
      label(tag.a2, L.t2, 2.25, 0);
    },
    solvedAt: () => [new THREE.Vector3(4, 0.6, 0.8)],
    missAt: () => [
      new THREE.Vector3(at[0], Y[0] + 0.6, 0.4),
      new THREE.Vector3(at[1], Y[1] + 0.6, 0.4),
    ],
  };
}
