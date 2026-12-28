// The output floor: every item a run makes is one instance, so the count on screen is exact.
// Slots show how many an order needs; anything past them is marked in red.
import * as THREE from "three";
import { ITEMS, TONE } from "./machines3d.js";

export const CAPACITY = 1024;

/**
 * Where items and slots sit, in the machine's local space.
 * A bay is { made, need, per }: `per` items share a color (one turn), `need` is optional.
 */
function layout(bays) {
  const several = bays.length > 1;
  const cell = several ? 0.14 : 0.19;
  const plans = bays.map(({ made, need, per }) => {
    const total = Math.max(made, need || 0);
    // Orders and crane runs stack in tens; an open prediction stacks one turn per column.
    const rows = need ? 10 : Math.max(1, per);
    return { made, need, per, total, rows, columns: Math.max(1, Math.ceil(total / rows)) };
  });
  const gap = several ? 0.34 : 0;
  const width = plans.reduce((sum, p) => sum + p.columns * cell, 0) + gap * (plans.length - 1);
  const depth = Math.max(...plans.map((p) => p.rows)) * cell;
  // Fill from the back row forward, one column (a ten, or one turn) at a time.
  let left = -width / 2;
  const items = [];
  const slots = [];
  plans.forEach((plan, bay) => {
    const at = (i) => [
      left + (Math.floor(i / plan.rows) + 0.5) * cell,
      1.55 + ((i % plan.rows) + 0.5) * cell,
    ];
    for (let i = 0; i < plan.total; i++) {
      const [x, z] = at(i);
      if (plan.need) slots.push({ x, z, over: i >= plan.need });
      if (i < plan.made) items.push({ x, z, group: Math.floor(i / Math.max(1, plan.per)), bay });
    }
    left += plan.columns * cell + gap;
  });
  return { items, slots, cell, width, depth };
}

export function createTray(scene) {
  const group = new THREE.Group();
  scene.add(group);
  const itemMaterial = new THREE.MeshStandardMaterial({
    roughness: 0.34,
    metalness: 0.25,
    envMapIntensity: 1.3,
  });
  const slotGeometry = new THREE.RingGeometry(0.3, 0.42, 4)
    .rotateZ(Math.PI / 4)
    .rotateX(-Math.PI / 2);
  const slotMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const slots = new THREE.InstancedMesh(slotGeometry, slotMaterial, CAPACITY);
  slots.count = 0;
  slots.frustumCulled = false;
  group.add(slots);

  const meshes = new Map();
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  let current = null;

  function meshFor(item) {
    if (!meshes.has(item)) {
      const mesh = new THREE.InstancedMesh(ITEMS[item].make(), itemMaterial, CAPACITY);
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.count = 0;
      group.add(mesh);
      meshes.set(item, mesh);
    }
    return meshes.get(item);
  }

  function clear() {
    for (const mesh of meshes.values()) mesh.count = 0;
    slots.count = 0;
    current = null;
  }

  /** Places the slots at once and returns an animator: progress 0..1 flies every item home. */
  function load(home, item, bays) {
    clear();
    const spec = ITEMS[item];
    const plan = layout(bays);
    const scale = plan.cell / 0.19;
    group.position.copy(home.position);
    group.rotation.y = home.rotation.y;
    group.updateMatrixWorld(true);

    plan.slots.forEach((slot, i) => {
      dummy.position.set(slot.x, 0.015, slot.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(plan.cell * 1.6);
      dummy.updateMatrix();
      slots.setMatrixAt(i, dummy.matrix);
      slots.setColorAt(i, tint.set(slot.over ? TONE.coral : TONE.teal));
    });
    slots.count = plan.slots.length;
    slots.instanceMatrix.needsUpdate = true;
    if (slots.instanceColor) slots.instanceColor.needsUpdate = true;

    const mesh = meshFor(item);
    mesh.count = plan.items.length;
    plan.items.forEach((it, i) => mesh.setColorAt(i, tint.set(spec.colors[it.group % 2])));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    const count = plan.items.length;
    function animate(progress) {
      plan.items.forEach((it, i) => {
        // Items leave the hopper in order over the first 70% of the run.
        const k = Math.min(1, Math.max(0, (progress - (i / Math.max(1, count)) * 0.7) / 0.3));
        const e = 1 - (1 - k) ** 2;
        dummy.position.set(
          1.24 + (it.x - 1.24) * e,
          1.55 + (spec.lift * scale - 1.55) * e + Math.sin(k * Math.PI) * 0.7,
          0.16 + (it.z - 0.16) * e,
        );
        dummy.rotation.set(0, (1 - e) * 5, 0);
        dummy.scale.setScalar(k > 0 ? scale : 0.0001);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    animate(0);
    current = { width: plan.width, depth: plan.depth };
    return animate;
  }

  return {
    load,
    clear,
    /** Size of what is on the floor, so the camera can keep all of it in view. */
    get extent() {
      return current;
    },
    dispose() {
      for (const mesh of meshes.values()) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      slots.dispose();
      slotGeometry.dispose();
      slotMaterial.dispose();
      itemMaterial.dispose();
      scene.remove(group);
    },
  };
}
