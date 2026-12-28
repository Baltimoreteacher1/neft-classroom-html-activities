// Rate Works, the 3D works floor. Visual only: it shows what logic.js decided and never
// decides anything itself. Loaded lazily; without WebGL the game runs on the flat diagram.
import * as THREE from "three";
import { createGridFloor, createSky, makeEnvironment } from "../../../../shared/arena3d/kit.mjs";
import { createTweens, ease } from "../../../../shared/arena3d/motion.mjs";
import { createDust, createParticles } from "../../../../shared/arena3d/particles.mjs";
import { createRig, fitDistance } from "../../../../shared/arena3d/rig.mjs";
import { createStage } from "../../../../shared/arena3d/stage.mjs";
import { MACHINES } from "./content.js";
import {
  buildBoat,
  buildMachine,
  buildWorks,
  createMaterials,
  releaseGeometry,
  TONE,
} from "./machines3d.js";
import { CAPACITY, createTray } from "./tray3d.js";

export function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

const DOCK = new THREE.Vector3(5.4, 3.7, -3.2);

export function createWorld(host, { reducedMotion = false, onPick = () => {} } = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "rw-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "display:block;width:100%;height:100%";
  host.appendChild(canvas);

  const stage = createStage(canvas, {
    fov: 38,
    calm: reducedMotion,
    exposure: 1.08,
    bloom: { strength: 0.5, threshold: 1 },
  });
  const { scene, camera, renderer } = stage;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.environment = makeEnvironment(renderer);
  scene.fog = new THREE.Fog(0x0b1c36, 34, 80);

  scene.add(new THREE.HemisphereLight(0xd6ecff, 0x1a2740, 1.1));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.2);
  sun.position.set(-7, 14, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10 });
  sun.shadow.bias = -0.0006;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(TONE.teal, 1.2);
  rim.position.set(9, 6, -10);
  scene.add(rim);

  createSky(stage, { top: 0x071027, horizon: 0x1b4470, bottom: 0x040813, glow: 0x1fa6a2 });
  createGridFloor(stage, { y: -5, color: 0x2fd6ff, strength: 0.8 });
  const dust = createDust(stage, { count: 160, size: [26, 7, 16], center: [0, 0.5, 1] });
  const particles = createParticles(stage, { max: 500 });
  const materials = createMaterials();

  const machines = {};
  const spots = MACHINES.map(
    (spec, i) => new THREE.Vector3((i - 2) * 4.3, 0, (i - 2) ** 2 * 0.32 - 0.8),
  );
  MACHINES.forEach((spec, i) => {
    const machine = buildMachine(spec, materials);
    machine.group.position.copy(spots[i]);
    machine.group.rotation.y = -(i - 2) * 0.09;
    machine.home = { position: spots[i], rotation: machine.group.rotation };
    machine.item = spec.item;
    scene.add(machine.group);
    machines[spec.id] = machine;
  });
  const works = buildWorks(scene, materials, spots);
  const boat = buildBoat(materials);
  boat.group.position.copy(DOCK);
  boat.group.scale.setScalar(0.85);
  scene.add(boat.group);
  const tray = createTray(scene);

  const tweens = createTweens();
  const rig = createRig(camera);
  const pending = new Set();
  let disposed = false;

  /** Runs one animation. Always settles: by the clock, by a timer if frames stop, or on dispose. */
  function act(duration, update, curve = ease.inOutCubic) {
    return new Promise((resolve) => {
      let open = true;
      let timer = 0;
      const settle = () => {
        if (!open) return;
        open = false;
        clearTimeout(timer);
        pending.delete(settle);
        if (!disposed) update(1);
        stage.invalidate();
        resolve();
      };
      if (disposed || stage.calm) return settle();
      pending.add(settle);
      timer = setTimeout(settle, duration * 1000 + 600);
      tweens.add({ duration, curve, update: (k) => open && update(k), done: settle });
      stage.invalidate();
    });
  }

  /* ---------- camera ---------- */
  let focused = null;
  const box = new THREE.Box3();
  function frame(snap = false) {
    const narrow = camera.aspect < 1.25;
    const machine = focused && machines[focused];
    let azimuth = 0;
    let elevation = 0.36;
    if (machine) {
      const at = machine.home.position;
      const extent = tray.extent;
      const half = Math.max(narrow ? 1.75 : 2.1, extent ? extent.width / 2 + 0.2 : 0);
      box.min.set(at.x - half, 0, at.z - 0.6);
      box.max.set(at.x + half, extent ? 2.2 : 2.9, at.z + (extent ? 1.8 + extent.depth : 1.1));
      azimuth = machine.group.rotation.y * 0.6;
      elevation = extent ? 0.72 : 0.3;
    } else {
      const half = narrow ? 6.2 : 10.4;
      box.min.set(-half, 0, -1.6);
      box.max.set(half, 4.2, 2.4);
    }
    // Inés's bubble covers the bottom of the stage, so the shot is framed above it.
    const { width, height } = stage.size;
    const overlay = (selector) => host.parentElement?.querySelector(selector)?.offsetHeight || 0;
    const below = overlay(".rw-ines");
    const above = overlay(".motion-offer");
    const pad = height ? Math.min(height * 0.45, below + above + 12) : 0;
    if (pad) camera.setViewOffset(width, height, 0, (pad * (below - above)) / (2 * (below + above || 1)), width, height);
    const target = box.getCenter(new THREE.Vector3());
    const distance = fitDistance(camera, box, target, azimuth, elevation, machine ? 1.08 : 1.0);
    rig.shot({ target, distance: distance * (pad ? height / (height - pad) : 1), azimuth, elevation }, snap || stage.calm);
    stage.invalidate();
  }
  stage.onResize(() => frame(true));

  async function focus(id) {
    const next = machines[id] ? id : null;
    if (next !== focused) tray.clear();
    focused = next;
    rig.resetLook();
    frame();
  }

  /* ---------- part highlight ---------- */
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.34, 4), materials.amber);
  marker.rotation.x = Math.PI;
  marker.visible = false;
  scene.add(marker);
  let lit = [];
  const markerAt = new THREE.Vector3();

  function highlightPart(machineId, partId) {
    for (const [mesh, material] of lit) mesh.material = material;
    lit = [];
    marker.visible = false;
    const part = machines[machineId]?.parts[partId];
    if (part) {
      part.traverse((mesh) => {
        if (!mesh.isMesh || mesh.material.isMeshBasicMaterial || mesh.material.isShaderMaterial)
          return;
        lit.push([mesh, mesh.material]);
        mesh.material = materials.teal;
      });
      scene.updateMatrixWorld();
      new THREE.Box3().setFromObject(part).getCenter(markerAt);
      const top = new THREE.Box3().setFromObject(part).max.y;
      marker.position.set(markerAt.x, top + 0.38, markerAt.z);
      markerAt.copy(marker.position);
      marker.visible = true;
    }
    stage.invalidate();
  }

  /* ---------- machine actions ---------- */
  function work(machine, turns, duration) {
    return act(
      duration,
      (k) => {
        const phase = (k * turns) % 1;
        machine.arm.rotation.z = 0.24 + Math.sin(phase * Math.PI) * 0.9;
        machine.gear.rotation.y = 0;
        machine.gear.rotation.z = -k * turns * (Math.PI / 6);
        machine.signature(phase);
      },
      ease.linear,
    );
  }

  /** One lever pull per turn. */
  async function crank(id, turns) {
    const machine = machines[id];
    const n = Math.max(0, Math.round(turns));
    tray.clear();
    if (focused !== id) await focus(id);
    else frame();
    if (n) await work(machine, n, Math.min(2.6, 0.28 * n + 0.3));
  }

  /** Motion with no count attached, used when parts are being connected. */
  async function run(id) {
    await work(machines[id], 2, 0.9);
  }

  const origin = new THREE.Vector3();
  async function present(id, bays, duration) {
    const machine = machines[id];
    const animate = tray.load(machine.home, machine.item, bays);
    focused = id;
    frame();
    await act(duration, animate, ease.linear);
  }

  /** `count` items on the floor. `per` marks each turn's share, `target` draws the order's slots. */
  async function emit(id, count, { per = 1, target = 0 } = {}) {
    if (!Number.isFinite(count) || count < 0 || count > CAPACITY) return jam(id);
    await present(
      id,
      [{ made: Math.round(count), need: target, per }],
      Math.min(3, 1.1 + count / 120),
    );
  }

  /** The crane's shift: one bay per run, each showing what was needed against what the rule made. */
  async function shift(id, runs) {
    const drawable = runs.every((r) => Number.isInteger(r.made) && r.made >= 0);
    const total = runs.reduce((sum, r) => sum + Math.max(r.made, r.need), 0);
    // A rule that makes fractions or a flood cannot be drawn item for item, so nothing is.
    if (!drawable || total > CAPACITY) return jam(id);
    await work(machines[id], 4, 1.2);
    await present(
      id,
      // Colors group by the student's own rule, never by the hidden rate.
      runs.map((r) => ({ made: r.made, need: r.need, per: r.made / r.x })),
      2.6,
    );
  }

  function sparks(position, colors, count, extra = {}) {
    particles.burst(position, {
      count,
      colors,
      speed: 2.8,
      up: 2.6,
      size: 0.14,
      life: 1.1,
      ...extra,
    });
    stage.invalidate();
  }

  async function jam(id) {
    const machine = machines[id];
    if (!machine) {
      // No single machine is involved: an alarm over the whole floor.
      sparks(origin.set(0, 2.6, 1), [TONE.coral, 0xffa040], 60, { ring: true });
      if (!stage.calm) rig.shake(0.6);
      return;
    }
    const at = machine.home.position;
    sparks(origin.set(at.x, 1.8, at.z + 0.7), [TONE.coral, 0xffa040], 46);
    if (!stage.calm) rig.shake(0.55);
    machine.parts.gear.traverse((mesh) => {
      if (mesh.isMesh && !mesh.userData.was) {
        mesh.userData.was = mesh.material;
        mesh.material = materials.redLine;
      }
    });
    stage.invalidate();
    await act(0.7, (k) => {
      const s = (1 - k) * 0.09;
      machine.group.position.set(at.x + Math.sin(k * 55) * s, at.y, at.z + Math.cos(k * 43) * s);
    });
    // The red gear stays long enough to read, including with motion off.
    setTimeout(() => {
      if (disposed) return;
      machine.parts.gear.traverse((mesh) => {
        if (mesh.userData.was) {
          mesh.material = mesh.userData.was;
          delete mesh.userData.was;
        }
      });
      stage.invalidate();
    }, 1400);
  }

  function light(machine, on) {
    machine.restored = on;
    machine.lampMaterial.emissiveIntensity = on ? 2.4 : 0;
    machine.lampMaterial.color.setHex(on ? TONE.amber : 0x33415a);
    machine.beam.visible = on;
  }

  async function restore(id) {
    const machine = machines[id];
    light(machine, true);
    sparks(machine.lamp.getWorldPosition(origin), [TONE.amber, TONE.teal, 0xffffff], 70);
    if (!stage.calm) rig.punch(0.8);
    await act(0.7, (k) => {
      machine.lamp.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.9);
      machine.beam.scale.set(k, k, k);
    });
  }

  function setRestored(ids) {
    for (const [id, machine] of Object.entries(machines)) light(machine, ids.includes(id));
    stage.invalidate();
  }

  async function sail() {
    const was = focused;
    focused = null;
    frame();
    sparks(origin.copy(DOCK), [TONE.sky, TONE.amber], 60, { ring: true });
    await act(2.2, (k) => {
      boat.group.position.set(
        DOCK.x + k * 14,
        DOCK.y + Math.sin(k * Math.PI * 0.5) * 4,
        DOCK.z - k * 9,
      );
      boat.group.rotation.z = Math.sin(k * Math.PI) * 0.12;
    });
    boat.group.position.copy(DOCK);
    focused = was;
    frame();
  }

  function clearCrates() {
    tray.clear();
    frame();
  }

  /* ---------- entrance and idle ---------- */
  if (!stage.calm) {
    Object.values(machines).forEach((machine, i) => {
      machine.group.position.y = 7;
      tweens.add({
        duration: 0.7,
        delay: 0.12 * i,
        curve: ease.outBack,
        update: (k) => (machine.group.position.y = 7 * (1 - k)),
      });
    });
    rig.shot(
      { target: new THREE.Vector3(0, 1, 0), distance: 34, azimuth: -0.5, elevation: 0.7 },
      true,
    );
    queueMicrotask(() => frame());
  } else frame(true);

  stage.onTick((dt, time, still) => {
    tweens.tick(dt);
    particles.tick(time);
    dust?.tick?.(time);
    rig.tick(dt, time, still);
    if (still) return;
    works.tick(time);
    boat.cargo.rotation.y = Math.sin(time * 0.8) * 0.03;
    if (!pending.size) boat.group.position.y = DOCK.y + Math.sin(time * 1.3) * 0.12;
    for (const jet of boat.jets) jet.scale.y = 0.85 + Math.sin(time * 9 + jet.position.x) * 0.15;
    for (const machine of Object.values(machines))
      if (machine.restored && !pending.size) machine.gear.rotation.z -= dt * 0.8;
    if (marker.visible) marker.position.y = markerAt.y + Math.sin(time * 4) * 0.09;
  });

  /* ---------- picking and looking around ---------- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function onClick(event) {
    if (rig.dragged) return;
    const rect = canvas.getBoundingClientRect();
    ndc.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    ray.setFromCamera(ndc, camera);
    const hit = ray
      .intersectObjects(
        Object.values(machines).map((m) => m.group),
        true,
      )
      .find((h) => h.object.userData.part);
    if (hit) onPick(hit.object.userData.machine, hit.object.userData.part);
  }
  rig.attach(canvas, { yaw: 0.6, pitch: 0.25, onChange: () => stage.invalidate() });
  canvas.addEventListener("click", onClick);

  function setReduced(value) {
    stage.setCalm(value);
    if (value) {
      tweens.finish();
      for (const settle of [...pending]) settle();
      particles.clear();
      frame(true);
    }
    stage.invalidate();
  }

  function dispose() {
    disposed = true;
    for (const settle of [...pending]) settle();
    canvas.removeEventListener("click", onClick);
    rig.dispose();
    tray.dispose();
    releaseGeometry();
    for (const material of Object.values(materials)) material.dispose();
    stage.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    window.__rwDisposed = true;
  }

  return {
    reframe: () => frame(true),
    focus,
    highlightPart,
    crank,
    run,
    emit,
    shift,
    jam,
    restore,
    setRestored,
    sail,
    clearCrates,
    setReduced,
    dispose,
    get focused() {
      return focused;
    },
  };
}
