/* The shared "Build it in 3D" stage: lit scene, game camera, labels, feedback, print
   snapshot and AR. It draws what a builder hands it and never decides or computes math. */
import * as THREE from "three";
import {
  createGridFloor,
  createParticles,
  createRig,
  createSky,
  createStage,
  createTweens,
  disposeTree,
  ease,
  fitDistance,
  makeEnvironment,
  offerMotion,
} from "../arena3d/kit.mjs";

const STYLE = `
.motion-offer.p3d-chip{position:static!important;transform:none!important;margin:8px auto 0;border-radius:14px!important}
.p3d-card .p3d-wrap .p3d-stage{flex:1 1 420px;max-width:760px}
.p3d-card .p3d-canvas-holder{aspect-ratio:4/3;min-height:300px;border:1px solid #2b4a7a;
  background:radial-gradient(circle at 50% 35%,#132a52,#050a18 75%);
  box-shadow:0 18px 40px -18px rgba(5,10,24,.75),inset 0 0 0 1px rgba(47,214,255,.18);cursor:grab}
.p3d-card .p3d-canvas-holder:active{cursor:grabbing}
.p3d-card .p3d-canvas-holder:focus-visible{outline:3px solid #ffd56b;outline-offset:2px}
.p3d-card .p3d-canvas-holder .p3d-fallback{margin:16px}
@media (max-width:560px){.p3d-card .p3d-canvas-holder{aspect-ratio:1/1;min-height:0}
  .p3d-card{padding:12px}.p3d-card .p3d-wrap .p3d-stage{flex-basis:100%;min-width:0}}
`;

function injectStyle() {
  if (document.getElementById("p3d-stage-style")) return;
  const style = document.createElement("style");
  style.id = "p3d-stage-style";
  style.textContent = STYLE;
  document.head.appendChild(style);
}

/* ---- text labels ------------------------------------------------------- */
function labelTexture(lines, { color = "#eaf6ff", bg = "rgba(6,14,30,0.86)", edge = color } = {}) {
  const canvas = document.createElement("canvas");
  const g = canvas.getContext("2d");
  const size = 44;
  const font = `800 ${size}px system-ui, -apple-system, Segoe UI, sans-serif`;
  g.font = font;
  const width = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + 34;
  const height = lines.length * (size + 8) + 18;
  canvas.width = width;
  canvas.height = height;
  if (bg) {
    g.fillStyle = bg;
    g.strokeStyle = edge;
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(3, 3, width - 6, height - 6, 16);
    g.fill();
    g.stroke();
  }
  g.font = font;
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  lines.forEach((line, i) => g.fillText(line, width / 2, 12 + (size + 8) * (i + 0.5)));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, aspect: width / height, lines: lines.length };
}

/** A flat text plane, for printing a name and an area onto a face. */
export function decal(lines, options) {
  const { texture, aspect } = labelTexture([].concat(lines), { bg: null, ...options });
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  mesh.userData.aspect = aspect;
  return mesh;
}

/** Removes and disposes every child of a group. */
export function empty(group) {
  for (const child of [...group.children]) {
    group.remove(child);
    disposeTree(child);
  }
}

export const glass = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.16,
    metalness: 0.25,
    roughness: 0.32,
    ...extra,
  });

export const glowLine = (color, power = 1.8) =>
  new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) });

export function outline(mesh, color, power) {
  mesh.add(
    new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 25), glowLine(color, power)),
  );
  return mesh;
}

/* ---- the world --------------------------------------------------------- */
/**
 * Builds the 3D view inside `holder`. Returns null (and says so in the holder) when WebGL is
 * unavailable, so every builder keeps its controls and readouts.
 */
export function createWorld(holder, P3D, { label, azimuth = 0.55, elevation = 0.5 } = {}) {
  injectStyle();
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  holder.appendChild(canvas);
  let stage;
  try {
    stage = createStage(canvas, {
      fov: 34,
      bloom: { strength: 0.55, threshold: 1, vignette: 0.35 },
    });
  } catch (_e) {
    canvas.remove();
    holder.appendChild(P3D.el("div", "p3d-fallback", P3D.t(P3D.copy.noWebGL)));
    return null;
  }
  holder.tabIndex = 0;
  holder.setAttribute("role", "group");
  if (label) holder.setAttribute("aria-label", `${label}. ${P3D.t(P3D.copy.hint)}`);
  holder.style.touchAction = "pan-y";

  const { scene, camera, renderer } = stage;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // Dimmer than the kit's studio so flat faces seen from above keep their printing readable.
  scene.environment = makeEnvironment(renderer, {
    panels: [
      { color: 0xffffff, power: 1.2, at: [0, 9, 2], scale: [9, 5] },
      { color: 0x2fd6ff, power: 1.8, at: [-9, 2, -3], scale: [3, 8] },
      { color: 0xffb14a, power: 1.4, at: [9, 1, 4], scale: [3, 6] },
    ],
  });
  createSky(stage, { stars: 0.8 });
  const grid = createGridFloor(stage, { size: 90, cell: 2, strength: 0.55 });

  scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x1a2440, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.35);
  key.position.set(9, 18, 11);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0005;
  key.shadow.radius = 4;
  Object.assign(key.shadow.camera, {
    left: -24,
    right: 24,
    top: 24,
    bottom: -24,
    near: 1,
    far: 80,
  });
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x5fd8ff, 1.1);
  rim.position.set(-10, 6, -12);
  scene.add(rim);

  // The platform catches shadows and gives the model a place to stand.
  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1.04, 0.3, 72),
    new THREE.MeshStandardMaterial({ color: 0x14233f, metalness: 0.55, roughness: 0.45 }),
  );
  platform.receiveShadow = true;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.015, 0.006, 8, 120),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0x2fd6ff).multiplyScalar(2) }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.15;
  platform.add(ring);
  scene.add(platform);

  const group = new THREE.Group();
  scene.add(group);
  const rig = createRig(camera, { lambda: 4.5 });
  const tweens = createTweens();
  const parts = createParticles(stage);

  const view = {
    azimuth,
    elevation,
    zoom: 1,
    box: null,
    margin: 1.12,
    touched: false,
    entered: false,
  };

  function aim(snap) {
    if (!view.box) return;
    const target = view.box.getCenter(new THREE.Vector3());
    const distance = fitDistance(
      camera,
      view.box,
      target,
      view.azimuth,
      view.elevation,
      view.margin,
    );
    rig.shot(
      { target, distance: distance * view.zoom, azimuth: view.azimuth, elevation: view.elevation },
      snap,
    );
    stage.invalidate();
  }

  function sizeLabel(sprite) {
    const height = stage.size.height || 360;
    const small = height < 320 ? 0.82 : 1;
    const px = sprite.userData.px * small;
    const h = (px / height) * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    sprite.scale.set(h * sprite.userData.aspect, h, 1);
  }

  stage.onResize(() => {
    scene.traverse((o) => o.userData.px && sizeLabel(o));
    aim(false);
  });
  stage.onTick((dt, time, calm) => {
    tweens.tick(dt);
    // Until the student takes the camera, it sways slowly so the model reads as solid.
    if (!calm && !view.touched && view.box)
      rig.goal.azimuth = view.azimuth + Math.sin(time * 0.35) * 0.14;
    rig.tick(dt, time, calm);
    parts.tick(time);
  });

  /* ---- camera input: drag, pinch, wheel, arrow keys -------------------- */
  const pointers = new Map();
  let pinch = 0;
  const turn = (dAz, dEl) => {
    view.touched = true;
    view.azimuth += dAz;
    view.elevation = THREE.MathUtils.clamp(view.elevation + dEl, 0.08, 1.45);
    aim(false);
  };
  const zoomBy = (factor) => {
    view.zoom = THREE.MathUtils.clamp(view.zoom * factor, 0.45, 2.2);
    aim(false);
  };
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const listeners = {
    pointerdown(e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      holder.setPointerCapture?.(e.pointerId);
      if (pointers.size === 2) pinch = spread();
    },
    pointermove(e) {
      const last = pointers.get(e.pointerId);
      if (!last) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const next = spread();
        if (pinch && next) zoomBy(pinch / next);
        pinch = next;
      } else turn(-(e.clientX - last.x) * 0.01, (e.clientY - last.y) * 0.008);
    },
    pointerup: (e) => pointers.delete(e.pointerId),
    pointercancel: (e) => pointers.delete(e.pointerId),
    keydown(e) {
      if (e.key === "ArrowLeft") turn(-0.18, 0);
      else if (e.key === "ArrowRight") turn(0.18, 0);
      else if (e.key === "ArrowUp") turn(0, 0.12);
      else if (e.key === "ArrowDown") turn(0, -0.12);
      else if (e.key === "+" || e.key === "=") zoomBy(0.9);
      else if (e.key === "-") zoomBy(1.1);
      else return;
      e.preventDefault();
      e.stopPropagation(); // the wizard also turns steps on arrow keys
    },
  };
  for (const [type, fn] of Object.entries(listeners)) holder.addEventListener(type, fn);
  holder.addEventListener(
    "wheel",
    (e) => {
      // The wheel scrolls the page until the student has clicked into the view
      // (pinch and Ctrl/Cmd + wheel always zoom), so the model never traps scrolling.
      if (!e.ctrlKey && !e.metaKey && !holder.contains(document.activeElement)) return;
      zoomBy(e.deltaY > 0 ? 1.08 : 0.92);
      e.preventDefault();
    },
    { passive: false },
  );

  // Below the picture, so the offer never hides the model on a phone.
  offerMotion(holder.parentElement, {
    lang: P3D.lang(),
    onEnable: () => stage.setCalm(false),
  })?.classList.add("p3d-chip");
  addEventListener("pagehide", (e) => {
    if (e.persisted) return;
    rig.dispose();
    stage.dispose();
  });

  return {
    stage,
    scene,
    group,
    tweens,
    rig,
    ease,
    get calm() {
      return stage.calm;
    },
    /** A readable screen-sized tag that always faces the camera. */
    label(lines, { px = 24, ...options } = {}) {
      const made = labelTexture([].concat(lines), options);
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: made.texture, depthTest: false, sizeAttenuation: false }),
      );
      sprite.userData = { px: px * (made.lines > 1 ? 1.7 : 1), aspect: made.aspect };
      sprite.renderOrder = 10;
      sizeLabel(sprite);
      return sprite;
    },
    /** Points the camera at a box and stands the platform under it. */
    frame(box, { margin, azimuth: az, elevation: el } = {}) {
      view.box = box.clone();
      if (margin) view.margin = margin;
      if (az !== undefined && !view.touched) view.azimuth = az;
      if (el !== undefined && !view.touched) view.elevation = el;
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const radius = Math.hypot(size.x, size.z) / 2 + 0.6;
      platform.scale.set(radius, 1, radius);
      platform.position.set(center.x, box.min.y - 0.17, center.z);
      grid.position.set(center.x, box.min.y - 0.34, center.z);
      aim(false);
      if (!view.entered) {
        view.entered = true;
        aim(true);
        if (!stage.calm) {
          rig.from({
            distance: rig.goal.distance * 2.1,
            azimuth: view.azimuth - 1.5,
            elevation: 1.15,
          });
        }
      }
    },
    /** Sparks and a camera nudge when the student changes something. Silent in calm mode. */
    cheer(at, colors = [0x2fd6ff, 0xffd56b, 0xffffff]) {
      parts.burst(at, { count: 40, colors, speed: 3.4, up: 4, size: 0.22 });
      if (!stage.calm) rig.punch(0.55);
    },
    invalidate: () => stage.invalidate(),
    snapshot() {
      if (!stage.size.width) return null;
      stage.post.render(scene, camera);
      return canvas.toDataURL("image/png");
    },
  };
}

/** Prints the view as a still picture. */
export function wirePrint(world, hero) {
  if (!world) return;
  const capture = () => {
    const url = world.snapshot();
    if (url) hero.src = url;
  };
  addEventListener("beforeprint", capture);
  setTimeout(capture, 2400);
}

/* ---- WebXR AR ---------------------------------------------------------- */
/* Adds an AR button where the device supports it. buildModel() returns a fresh Object3D in
   metres. A ring snaps to detected surfaces; tap to place or move, tap elsewhere to rotate.
   Without hit-test the model drops 0.6 m ahead. */
export function arButton(actions, text, P3D, buildModel) {
  if (!navigator.xr?.isSessionSupported) return;
  navigator.xr
    .isSessionSupported("immersive-ar")
    .then((ok) => {
      if (!ok) return;
      const button = P3D.el("button", "p3d-action", text);
      button.type = "button";
      button.addEventListener("click", () => startAR(buildModel));
      actions.appendChild(button);
    })
    .catch(() => {});
}

async function startAR(buildModel) {
  let session;
  try {
    session = await navigator.xr.requestSession("immersive-ar", {
      requiredFeatures: ["local"],
      optionalFeatures: ["hit-test", "dom-overlay", "local-floor"],
    });
  } catch (_e) {
    return; // Declined or unavailable.
  }
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.xr.enabled = true;
  renderer.setSize(innerWidth, innerHeight);
  renderer.xr.setReferenceSpaceType("local");
  renderer.xr.setSession(session);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x666688, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.2);
  sun.position.set(1, 2, 1);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera();
  const model = buildModel();
  model.visible = false;
  scene.add(model);
  const reticle = new THREE.Mesh(
    new THREE.RingGeometry(0.055, 0.075, 28).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x2ecc71 }),
  );
  reticle.matrixAutoUpdate = false;
  reticle.visible = false;
  scene.add(reticle);

  let hitSource = null;
  let placed = false;
  let fellBack = false;
  session
    .requestReferenceSpace("viewer")
    .then((space) => session.requestHitTestSource?.({ space }))
    .then((source) => {
      hitSource = source || null;
    })
    .catch(() => {});
  session.addEventListener("select", () => {
    if (reticle.visible) {
      model.position.setFromMatrixPosition(reticle.matrix);
      model.visible = true;
      placed = true;
    } else if (placed) model.rotation.y += Math.PI / 8;
  });
  renderer.setAnimationLoop((_, frame) => {
    if (!frame) return;
    if (hitSource) {
      const hits = frame.getHitTestResults(hitSource);
      const pose = hits.length ? hits[0].getPose(renderer.xr.getReferenceSpace()) : null;
      reticle.visible = Boolean(pose);
      if (pose) reticle.matrix.fromArray(pose.transform.matrix);
    } else if (!fellBack && !placed) {
      fellBack = true;
      model.position.set(0, 0, -0.6);
      model.visible = true;
      placed = true;
    }
    renderer.render(scene, camera);
  });
  session.addEventListener("end", () => {
    renderer.setAnimationLoop(null);
    hitSource?.cancel?.();
    disposeTree(scene);
    renderer.dispose();
  });
}
