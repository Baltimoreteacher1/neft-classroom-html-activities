// The balance craft: pylon, beam, hanging pans, canisters and iron weights. Every count comes from
// the game (lc canisters, lw and rw iron units, half units drawn half as wide).
import * as THREE from "three";
import { beamMaterial, damp, neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";
import { add, group, metal } from "./arena-sky.js";
import { S_ANGLE } from "./layout.js";

const ARM = 6;
const PIVOT = 0.4;
const DROP = 2.68;
const CANS_MAX = 9;
const BLOCKS_MAX = 96;
const px = (v) => v / 50;

function pan(host, root) {
  const g = group(root);
  const wire = metal(0x93a6d0);
  for (const side of [-1, 1]) {
    const rod = add(g, new THREE.CylinderGeometry(0.035, 0.035, Math.hypot(1.4, DROP), 8), wire, side * 0.7, -DROP / 2, -0.35);
    rod.rotation.z = side * Math.atan2(1.4, DROP);
  }
  add(g, new THREE.SphereGeometry(0.15, 14, 10), neon(0xffd166, 1.3));
  const floor = group(g);
  floor.position.y = -DROP;
  add(floor, roundedBox(px(164), 0.24, 1.3, 0.08), metal(0x34456f), 0, -0.12, 0);
  add(floor, new THREE.BoxGeometry(px(150), 0.04, 0.03), neon(0x46c2b8, 1.2), 0, -0.12, 0.66);
  const can = new THREE.CylinderGeometry(px(13), px(13), px(44), 20);
  const cap = new THREE.TorusGeometry(px(13), 0.03, 6, 24);
  const shell = metal(0x46c2b8, { emissive: 0x0b3c37 });
  const cans = Array.from({ length: CANS_MAX }, (_, i) => {
    const body = group(floor);
    add(body, can, shell, 0, px(22), 0);
    add(body, cap, neon(0xbffff5, 1.1), 0, px(44), 0).rotation.x = Math.PI / 2;
    body.position.x = px(-74 + 13 + i * 30);
    return { body, tag: host.tag("at-can") };
  });
  const blocks = new THREE.InstancedMesh(
    roundedBox(1, px(10), 0.34, 0.035, 1),
    metal(0xdbe6ff, { metalness: 0.45, roughness: 0.3, emissive: 0x39435e }),
    BLOCKS_MAX,
  );
  blocks.frustumCulled = false;
  floor.add(blocks);
  const plate = host.tag("at-plate");
  const place = new THREE.Matrix4();
  const at = new THREE.Vector3();
  const size = new THREE.Vector3(1, 1, 1);
  const none = new THREE.Quaternion();

  /** Same rows and columns as the flat drawing. */
  function load(count, weight) {
    cans.forEach(({ body }, i) => (body.visible = i < count));
    const start = count > 0 ? -74 + count * 30 + 4 : -74;
    const perRow = count > 0 ? Math.max(3, ((80 - start) / 14) | 0) : 10;
    const halves = (weight * 2 + 0.5) | 0;
    const full = halves >> 1;
    const total = Math.min(BLOCKS_MAX, full + (halves & 1));
    for (let i = 0; i < total; i++) {
      const wide = i < full ? 12 : 6;
      const col = i % perRow;
      const row = (i / perRow) | 0;
      at.set(px(start + col * 14 + (col >= 5 && perRow === 10 ? 4 : 0) + wide / 2), px(7 + row * 13), 0);
      size.x = px(wide) * 0.88;
      blocks.setMatrixAt(i, place.compose(at, none, size));
    }
    blocks.count = total;
    blocks.instanceMatrix.needsUpdate = true;
  }

  return {
    group: g,
    plate,
    tags: [plate, ...cans.map((c) => c.tag)],
    load,
    /** Labels follow the pan wherever the beam carries it. */
    label(count, text, offset) {
      const { x, y } = g.position;
      cans.forEach(({ body, tag }, i) => {
        tag.at.set(offset + x + body.position.x, y - DROP + px(22), 0.4);
        tag.set("x").show(i < count);
      });
      plate.at.set(offset + x, y - DROP - 0.65, 0.6);
      plate.set(text).show(true);
    },
  };
}

export function createCraft(host, root) {
  const g = group(root);
  const hull = metal(0x3b5785);
  add(g, new THREE.CylinderGeometry(0.2, 0.92, PIVOT + 4.4, 4), metal(0x24365c), 0, (PIVOT - 4.4) / 2, -0.8).rotation.y = Math.PI / 4;
  add(g, roundedBox(3.4, 0.36, 1.8, 0.14), hull, 0, -4.55, -0.6);
  add(g, new THREE.SphereGeometry(0.32, 20, 14), metal(0xffd166, { emissive: 0x5a3c08 }), 0, PIVOT, 0);
  const beam = group(g);
  beam.position.y = PIVOT;
  add(beam, roundedBox(ARM * 2 + px(40), px(20), 0.55, 0.12), hull, 0, 0, -0.35);
  add(beam, new THREE.BoxGeometry(ARM * 2, 0.05, 0.04), neon(0x46c2b8, 1.2), 0, 0, -0.05);
  add(beam, roundedBox(px(6), px(34), 0.2, 0.03), neon(0xffd166, 1.3), 0, 0, -0.1);
  const flames = [-1, 1].map((side) => {
    const x = side * (ARM - px(30));
    add(beam, new THREE.CylinderGeometry(0.34, 0.46, 0.6, 18), metal(0x1c2a45), x, -0.5, -0.6);
    const flame = add(beam, new THREE.ConeGeometry(0.34, 1.3, 18, 1, true), beamMaterial(0x66d9ff, { opacity: 0.85 }), x, -1.45, -0.6);
    flame.rotation.x = Math.PI;
    return flame;
  });
  // Level bubble on an arc gauge.
  const gauge = group(g);
  gauge.position.set(0, PIVOT - 2.4, 0.2);
  add(gauge, new THREE.TorusGeometry(1.2, 0.07, 8, 40, Math.PI * 0.7), metal(0x2c3e63)).rotation.z = Math.PI * 0.15;
  const bubble = add(gauge, new THREE.SphereGeometry(0.2, 16, 12), neon(0x7bdc8f, 1.5));

  const pans = [pan(host, g), pan(host, g)];
  const arrows = [-1, 1].map((side) => {
    const arrow = group(g);
    const stem = add(arrow, new THREE.BoxGeometry(0.09, 1, 0.09), neon(0xffd166, 1.3));
    const head = add(arrow, new THREE.ConeGeometry(0.2, 0.34, 12), neon(0xffd166, 1.3));
    head.rotation.x = Math.PI;
    arrow.position.set(side * (ARM - 2.4), 3.4, 0);
    return { arrow, stem, head };
  });
  const walls = Array.from({ length: CANS_MAX - 1 }, () =>
    add(g, new THREE.BoxGeometry(0.035, 2.2, 0.05), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.6, depthWrite: false })),
  );
  const sums = [host.tag("at-gold"), host.tag("at-gold"), host.tag("at-gold")];
  let angle = 0;
  let flare = 0;

  return {
    group: g,
    tags: [...pans.flatMap((p) => p.tags), ...sums],
    flare: () => (flare = 1),
    /** World position of the thruster on the low side. */
    low(game) {
      const side = game.springs.pos[S_ANGLE] > 0 ? 1 : -1;
      const a = -angle;
      const x = side * (ARM - px(30));
      return { x: g.position.x + x * Math.cos(a), y: PIVOT + x * Math.sin(a) - 0.9, z: -0.3 };
    },
    panAt: (i) => ({ x: pans[i].group.position.x, y: pans[i].group.position.y - DROP + 0.5, z: 0.8 }),
    pose(game, dt, t, calm) {
      angle = calm ? game.springs.target[S_ANGLE] : damp(angle, game.springs.pos[S_ANGLE], 18, dt);
      // The game's pitch is measured with y down, so it is mirrored here.
      beam.rotation.z = -angle;
      const hover = calm ? 0 : Math.sin(t * 1.7) * 0.05;
      g.position.y = hover;
      flare = calm ? 0 : damp(flare, 0, 2, dt);
      flames.forEach((flame, i) => {
        flame.scale.set(1 + flare, 1 + flare * 1.8 + (calm ? 0 : Math.sin(t * 30 + i * 2) * 0.12), 1 + flare);
      });
      bubble.position.set(Math.cos(Math.PI / 2 - angle * 1.6) * 1.2, Math.sin(Math.PI / 2 - angle * 1.6) * 1.2, 0);
      bubble.material.color.set(Math.abs(angle) < 0.01 ? 0x7bdc8f : 0xf2b45a).multiplyScalar(1.5);
      const counts = [game.lc, 0];
      const weights = [game.lw, game.rw];
      const texts = [game.labels.lGauge, game.labels.rGauge];
      pans.forEach((p, i) => {
        const x = (i ? ARM : -ARM) * Math.cos(angle);
        const y = PIVOT + (i ? -1 : 1) * ARM * Math.sin(angle);
        p.group.position.set(x, y, 0.1);
        p.load(counts[i], weights[i]);
        p.label(counts[i], texts[i], g.position.x);
      });
      const scaffold = game.tier >= 1;
      const totals = [game.lc * game.eq.x + game.lw, game.rw];
      const scale = 90 / Math.max(totals[0], totals[1], 1) / 50;
      arrows.forEach(({ arrow, stem, head }, i) => {
        const length = totals[i] * scale;
        arrow.visible = scaffold && length > 0;
        stem.scale.y = Math.max(0.001, length);
        stem.position.y = -length / 2;
        head.position.y = -length;
      });
      const text = [game.labels.left, game.labels.right, game.labels.torque];
      sums.forEach((tag, i) => {
        tag.at.set(g.position.x + [-ARM, ARM, 0][i], 4, 0);
        tag.set(text[i]).show(scaffold);
      });
      // Tier 2, multiply rounds: the right pan marked off into as many groups as canisters.
      const right = pans[1].group.position;
      walls.forEach((wall, i) => {
        wall.visible = game.tier >= 2 && i < game.lc - 1;
        wall.position.set(right.x - px(82) + (px(164) * (i + 1)) / game.lc, right.y - DROP + 1.1, 0);
      });
    },
  };
}
