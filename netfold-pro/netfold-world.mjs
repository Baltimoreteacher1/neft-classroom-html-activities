// The 3D folding lab: it shows the solid, the fold amount and the selection it is given.
// Areas, quests and scoring stay with the page; nothing here decides whether an answer is right.
import * as THREE from "three";
import {
  createDust,
  createGridFloor,
  createParticles,
  createRig,
  createSky,
  createStage,
  createTweens,
  damp,
  ease,
  fitDistance,
  makeEnvironment,
} from "../shared/arena3d/kit.mjs";
import { centroid, edgeAngles, foldedFaces, foldTransforms, samePoint } from "./netfold-geometry.mjs";
import { createLabels } from "./netfold-labels.mjs";
import { createPanelKit, THICKNESS } from "./netfold-panels.mjs";
import { createPlatform } from "./netfold-platform.mjs";

const GOLD = [0xffd56b, 0xffb52e, 0xfff1b8];
const CYAN = [0x7ff6ff, 0x36deed, 0xffffff];

/** Page coordinates (z up) to Three coordinates (y up). */
const toScene = ([x, y, z]) => new THREE.Vector3(x, z, -y);

export function createFoldWorld(canvas, layer, { calm, onSettle }) {
  const stage = createStage(canvas, { fov: 32, far: 500, calm, bloom: { strength: 0.6, threshold: 1, vignette: 0.34 } });
  const { scene, camera, renderer } = stage;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  scene.environment = makeEnvironment(renderer);

  scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x141c36, 0.8));
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.25);
  sun.position.set(-7, 16, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 2, far: 44 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  const rim = new THREE.DirectionalLight(0x36deed, 1.5);
  rim.position.set(10, 5, -12);
  scene.add(sun, rim);

  createSky(stage, { glow: 0x1f8fb8, horizon: 0x112a50, top: 0x040916, bottom: 0x01040b, radius: 220 });
  createGridFloor(stage, { color: 0x2fd6ff, y: -1.3, size: 110, cell: 1, strength: 0.55 });
  createDust(stage, { count: 160, size: [34, 14, 34], center: [0, 4, 0], color: 0x8fdcff });
  const platform = createPlatform(scene);
  const particles = createParticles(stage, { max: 900 });
  const rig = createRig(camera, { lambda: 7 });
  const tweens = createTweens();
  const labels = createLabels(layer);
  const kit = createPanelKit();

  const model = new THREE.Group();
  const netRoot = new THREE.Group();
  netRoot.rotation.x = -Math.PI / 2;
  model.add(netRoot);
  scene.add(model);

  // The pyramid's height is not an edge, so it is drawn as an x-ray line once the solid closes.
  const spineGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, 1)]);
  const spineMaterial = new THREE.LineDashedMaterial({ color: new THREE.Color(0xffd56b).multiplyScalar(2), dashSize: 0.28, gapSize: 0.18, depthTest: false, transparent: true });
  const spine = new THREE.Line(spineGeometry, spineMaterial);
  spine.computeLineDistances();
  spine.renderOrder = 5;
  spine.visible = false;
  netRoot.add(spine);

  let solid = null;
  let panels = [];
  let angles = {};
  let transforms = {};
  let shown = 0;
  let target = 0;
  let run = null;
  let pending = false;
  let sealed = false;
  let dirty = true;
  let yaw = 35;
  let tilt = 0;
  let preset = null;
  let selection = { active: null, partners: [] };
  let boost = 0;
  let entering = 0;

  const refresh = () => stage.invalidate();

  function boundsAt(t, box = new THREE.Box3()) {
    for (const face of foldedFaces(solid, t)) {
      for (const point of face.points) box.expandByPoint(toScene(point));
    }
    return box;
  }

  /** Aims the camera. Calm holds one framing while the net is open and snaps closer once it is closed. */
  function frame(snap = false) {
    if (!solid) return;
    const still = stage.calm;
    const box = !still || shown === 1 ? boundsAt(shown) : boundsAt(1, boundsAt(0));
    const center = box.getCenter(new THREE.Vector3());
    const azimuth = preset ? 0 : (-yaw * Math.PI) / 180;
    const auto = still ? 0.82 : 1.02 - 0.5 * shown;
    const elevation = preset === "top" ? 1.54 : preset === "front" ? 0.14 : Math.min(1.5, Math.max(0.14, auto + tilt));
    const margin = camera.aspect < 1 ? 1.06 : 1.12;
    const distance = Math.max(7, fitDistance(camera, box, center, azimuth, elevation, margin));
    rig.shot({ target: center, distance, azimuth, elevation }, snap || still);
  }

  function apply() {
    transforms = foldTransforms(solid, shown);
    for (const panel of panels) panel.fold(shown, transforms[panel.id]);
  }

  function paintSelection(time = 0) {
    const { active, partners } = selection;
    const pulse = stage.calm ? 0 : 0.5 + 0.5 * Math.sin(time * 5);
    for (const panel of panels) {
      const name = !active ? "idle" : panel.id === active ? "active" : partners.includes(panel.id) ? "partner" : "dim";
      panel.look(name, Math.max(boost, name === "active" ? pulse : 0));
    }
  }

  /** World points along every seam of the closed solid, for the closing sparks. */
  function seamPoints() {
    const points = [];
    netRoot.updateWorldMatrix(true, false);
    for (const face of foldedFaces(solid, 1)) {
      face.points.forEach((a, i) => {
        const b = face.points[(i + 1) % face.points.length];
        const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
        if (!points.some((other) => samePoint(other, middle))) points.push(middle);
      });
    }
    return points.map((point) => netRoot.localToWorld(new THREE.Vector3(...point)));
  }

  function flash(color, amount) {
    if (stage.calm) return;
    stage.post.uniforms.uFlashColor.value.set(color);
    stage.post.uniforms.uFlash.value = amount;
  }

  function closed() {
    if (stage.calm) return;
    for (const at of seamPoints()) particles.burst(at, { colors: CYAN, count: 14, speed: 1.8, up: 2, life: 0.9, size: 0.2 });
    platform.shock();
    rig.punch(1);
    flash(0x8ff6ff, 0.45);
    boost = 1;
  }

  function celebrate() {
    if (stage.calm || !solid) return;
    const box = boundsAt(shown);
    const top = box.getCenter(new THREE.Vector3()).setY(box.max.y + 0.6);
    for (let i = 0; i < 4; i++) {
      tweens.add({
        duration: 0.01,
        delay: i * 0.22,
        update: () => {},
        done: () => particles.burst(top, { colors: i % 2 ? CYAN : GOLD, count: 90, speed: 5, up: 5, life: 1.4, size: 0.26, gravity: 6 }),
      });
    }
    tweens.add({
      key: "spin",
      duration: 1.5,
      curve: ease.inOutCubic,
      update: (value) => (model.rotation.y = value * Math.PI * 2),
      done: () => (model.rotation.y = 0),
    });
    platform.shock();
    rig.shake(0.35);
    flash(0xffe2a0, 0.6);
    boost = 1;
    refresh();
  }

  /** Flaps drop in from above, one after another, while the camera swings into place. */
  function enter() {
    frame();
    rig.from({ distance: rig.goal.distance * 1.7, azimuth: rig.goal.azimuth - 1.2, elevation: 1.35 });
    entering = panels.length;
    panels.forEach((panel, i) => {
      const face = solid.faces.find((item) => item.id === panel.id);
      const [x, y] = centroid(face.polygon);
      panel.group.visible = false;
      tweens.add({
        key: `enter-${panel.id}`,
        duration: 0.7,
        delay: 0.1 + i * 0.1,
        curve: ease.outBack,
        update: (value) => {
          panel.group.visible = true;
          panel.group.position.set(x * 0.9 * (1 - value), y * 0.9 * (1 - value), 6 * (1 - value));
        },
        done: () => {
          entering--;
          panel.group.position.set(0, 0, 0);
          particles.burst(netRoot.localToWorld(new THREE.Vector3(x, y, 0.2)), { colors: CYAN, count: 12, speed: 2.2, ring: true, gravity: 0, life: 0.45, size: 0.14 });
        },
      });
    });
  }

  function setSolid(next, { animate = false } = {}) {
    tweens.finish();
    for (const panel of panels) panel.dispose();
    const changedShape = solid?.shape !== next.shape;
    solid = next;
    angles = edgeAngles(solid);
    panels = solid.faces.map((face) => kit.build(face, angles[face.id]));
    for (const panel of panels) netRoot.add(panel.group);
    entering = 0;
    spine.visible = false;
    spine.scale.z = solid.height || 1;
    const flat = boundsAt(0);
    platform.fit(Math.hypot(Math.max(-flat.min.x, flat.max.x), Math.max(-flat.min.z, flat.max.z)) + 0.7);
    labels.setMarks(solid);
    sealed = shown === 1;
    apply();
    paintSelection();
    if (animate && !stage.calm) {
      if (changedShape) enter();
      else rig.punch(0.6);
    }
    frame(!animate);
    dirty = true;
    refresh();
  }

  function setFold(value, { tween = false, snap = false } = {}) {
    target = value;
    pending = true;
    run = tween && !stage.calm ? { from: shown, age: 0, duration: 0.6 + 1.8 * Math.abs(value - shown) } : null;
    if (snap) {
      shown = value;
      sealed = value === 1;
      if (solid) apply();
    }
    refresh();
  }

  function nextFold(dt, calmNow) {
    if (calmNow) return target;
    if (run) {
      run.age += dt;
      const p = Math.min(1, run.age / run.duration);
      const value = run.from + (target - run.from) * ease.inOutCubic(p);
      if (p === 1) run = null;
      return value;
    }
    const value = damp(shown, target, 11, dt);
    return Math.abs(target - value) < 0.002 ? target : value;
  }

  stage.onTick((dt, time, calmNow) => {
    tweens.tick(dt);
    particles.tick(time);
    if (!solid) return;
    const value = nextFold(dt, calmNow);
    if (value !== shown || dirty) {
      shown = value;
      dirty = false;
      apply();
    }
    if (shown === 1 && !sealed) closed();
    sealed = shown === 1;
    if (pending && shown === target) {
      pending = false;
      onSettle?.();
    }

    boost = calmNow ? 0 : damp(boost, 0, 1.8, dt);
    if (boost < 0.01) boost = 0;
    paintSelection(time);
    // A closed solid hovers; an open net rests on the platform.
    const hover = sealed && !calmNow ? 0.3 + Math.sin(time * 1.7) * 0.12 : 0;
    model.position.y = calmNow ? 0 : damp(model.position.y, hover, 4, dt);
    platform.tick(dt, calmNow ? 0 : time, shown);
    spine.visible = Boolean(solid.height) && shown > 0.985;

    frame();
    rig.tick(dt, time, calmNow);
    const fx = stage.post.uniforms.uFlash;
    fx.value = calmNow ? 0 : damp(fx.value, 0, 5, dt);
    model.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    labels.place({ solid, transforms, netRoot, camera, size: stage.size, hidden: entering > 0, height: spine.visible, active: selection.active });
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  stage.onResize(() => frame(stage.calm));
  stage.resize();

  return {
    setSolid,
    setFold,
    celebrate,
    setSelection(next) {
      selection = next;
      paintSelection(stage.time);
      refresh();
    },
    setChip(text) {
      labels.setChip(text);
      refresh();
    },
    setYaw(next) {
      yaw = next;
      preset = null;
      frame(stage.calm);
      refresh();
    },
    tilt(delta) {
      tilt = Math.min(0.9, Math.max(-0.7, tilt + delta));
      preset = null;
      refresh();
    },
    /** Look-only camera presets. "angle" returns to the rotation slider's view. */
    setView(name) {
      preset = name === "front" || name === "top" ? name : null;
      if (name === "reset") tilt = 0;
      frame(stage.calm);
      refresh();
    },
    setCalm(next) {
      stage.setCalm(next);
      if (next) {
        tweens.finish();
        particles.clear();
        model.rotation.y = 0;
        run = null;
      }
      frame(next);
      refresh();
    },
    pick(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObjects(panels.map((panel) => panel.slab), false)[0]?.object.userData.faceId || null;
    },
    /** For browser checks: the fold actually on screen and where each face corner is. */
    snapshot() {
      return { shown, target, thickness: THICKNESS, faces: solid ? foldedFaces(solid, shown).map(({ id, points }) => ({ id, points })) : [] };
    },
    dispose() {
      for (const panel of panels) panel.dispose();
      kit.dispose();
      labels.dispose();
      rig.dispose();
      stage.dispose();
    },
  };
}
