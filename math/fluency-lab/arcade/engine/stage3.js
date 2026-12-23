// One small 3D stage for every arcade game: a renderer that draws only when something moves, tweens, tap picking,
// a camera that fits its subject on any screen shape, and full clean-up. Returns null when WebGL is not available,
// and the game then runs on its flat board.
import * as THREE from "three";
import { SUN, detailTexture, dressMaterial, environmentFor } from "./look.js";
import { LABEL_LAYER, TIERS, createPipeline, pickTier } from "./post.js";

export { THREE };
export const calm = () =>
  Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) ||
  document.documentElement.dataset.motion === "reduce";

export const ease = {
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  out: (t) => 1 - (1 - t) ** 3,
  bounce: (t) => {
    const n = 7.5625;
    if (t < 1 / 2.75) return n * t * t;
    if (t < 2 / 2.75) return n * (t - 1.5 / 2.75) ** 2 + 0.75;
    if (t < 2.5 / 2.75) return n * (t - 2.25 / 2.75) ** 2 + 0.9375;
    return n * (t - 2.625 / 2.75) ** 2 + 0.984375;
  },
  back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
};

export function createStage(host, { label, sky = ["#8fd0ee", "#f6efe0"], fog = null, fov = 40, shadows = true, ambient = true } = {}) {
  const canvas = document.createElement("canvas");
  const attributes = { antialias: true, alpha: false, powerPreference: "low-power" };
  let context = null;
  try {
    context = canvas.getContext("webgl2", attributes);
  } catch {
    context = null;
  }
  if (!context) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context, ...attributes });
  let ratio = Math.min(globalThis.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(ratio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Neutral tone mapping rolls off highlights without shifting hues, so coloured gates still match their buttons.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.04;
  canvas.className = "ar-canvas";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", label);
  host.replaceChildren(canvas);

  const scene = new THREE.Scene();
  scene.background = skyTexture(sky);
  if (fog) scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]);
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 400);
  camera.layers.enableAll();
  // Most of the fill light now comes from the generated sky, so the flat fill is low.
  const hemi = new THREE.HemisphereLight("#ffffff", "#c9bfa5", 0.5);
  const sun = new THREE.DirectionalLight("#fff1d6", 2.1);
  sun.position.copy(SUN).multiplyScalar(18);
  sun.castShadow = shadows;
  sun.shadow.radius = 2.5;
  sun.shadow.bias = -0.001;
  sun.shadow.normalBias = 0.07;
  scene.add(hemi, sun, sun.target);

  let tier = pickTier(renderer);
  sun.shadow.mapSize.setScalar(tier === "full" ? 2048 : 1024);
  let environment = environmentFor(renderer, sky);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.55;
  const horizon = new THREE.Color(sky.at(-1));
  const shared = {
    detail: { value: detailTexture() },
    time: { value: 0 },
    still: { value: 0 },
    mirror: { uReflect: { value: null }, uReflectMatrix: { value: new THREE.Matrix4() }, uReflectOn: { value: 0 } },
  };
  let pipeline = null;
  // Temporal anti-aliasing settles over a few extra frames after the last change, then drawing stops again.
  let settle = 0;
  function paint(now = 0) {
    scene.traverse((o) => { if (o.material) for (const m of [o.material].flat()) dressMaterial(m, shared); });
    if (ambient && !calm()) shared.time.value = (now / 1000) * 0.012;
    if (tier === "basic") return renderer.render(scene, camera);
    pipeline ??= createPipeline(renderer, scene, camera, { mirror: shared.mirror, horizon });
    pipeline.render(tier, { calm: calm() });
  }
  // A modest device gives up effects first, then shadows, then sharpness.
  function stepDown() {
    if (tier !== "basic") {
      tier = TIERS[TIERS.indexOf(tier) - 1];
      try { sessionStorage.setItem("ar-quality", tier); } catch { /* storage may be blocked */ }
      shared.mirror.uReflectOn.value = 0;
      if (tier === "basic") { pipeline?.dispose(); pipeline = null; renderer.setRenderTarget(null); }
      else pipeline?.reset();
      dirty = true;
    } else if (renderer.shadowMap.enabled) {
      sun.castShadow = false;
      renderer.shadowMap.enabled = false;
      scene.traverse((o) => { if (o.material) for (const m of [o.material].flat()) m.needsUpdate = true; });
    } else if (ratio > 1) {
      renderer.setPixelRatio((ratio = 1));
      resize();
    }
  }

  const tweens = new Set();
  const frameFns = new Set();
  let running = true;
  let dirty = true;
  let visible = true;
  let last = 0;
  let slow = 0;
  let onResize = null;

  function resize() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    onResize?.(camera.aspect);
    dirty = true;
  }
  const watcher = new ResizeObserver(resize);
  watcher.observe(host);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    dirty = true;
  });
  seen.observe(host);

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    if (document.hidden) {
      last = now;
      return;
    }
    // Motion keeps running when the picture is scrolled away or the flat board is showing, because games wait
    // for it to finish. Only the drawing is skipped.
    const moving = tweens.size > 0 || stage.live;
    const idle = visible && ambient && !calm() && frameFns.size > 0;
    // Idle scenery moves at about 30 frames a second; only real action uses every frame.
    if (moving || dirty) settle = tier === "full" && !calm() ? 10 : 0;
    else if (settle > 0) settle -= 1;
    if (!moving && !dirty && !settle && (!idle || now - last < 32)) return;
    const gap = Math.min(80, now - last);
    last = now;
    // Missed frames add up, fast ones pay them back. One-off redraws after a rest say nothing about speed.
    // Idle scenery is paced at about 33ms, so it needs a longer gap than motion does to count as missed.
    if (visible && (moving || idle || settle)) slow = gap > (moving ? 45 : 55) ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 24) {
      slow = 0;
      stepDown();
    }
    dirty = false;
    for (const tween of [...tweens]) tween(now);
    for (const fn of frameFns) fn(now / 1000, gap / 1000);
    if (visible) paint(now);
  }
  requestAnimationFrame(frame);

  const raycaster = new THREE.Raycaster();
  raycaster.layers.enableAll();
  const pointer = new THREE.Vector2();
  const listeners = [];
  const on = (type, fn) => {
    canvas.addEventListener(type, fn);
    listeners.push([type, fn]);
  };
  const hit = (event, objects) => {
    const box = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - box.left) / box.width) * 2 - 1, -((event.clientY - box.top) / box.height) * 2 + 1);
    camera.updateMatrixWorld();
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(objects, true).find((h) => h.object.isMesh) || null;
  };

  const stage = {
    // A game sets `live` while something moves under the learner's control.
    live: false,
    THREE, scene, camera, renderer, canvas, sun, hemi,
    tier: () => tier,
    draw: () => { dirty = true; },
    resize,
    fit(fn) { onResize = fn; fn(camera.aspect); dirty = true; },
    setSky(stops) {
      scene.background?.dispose?.();
      scene.background = skyTexture(stops);
      if (scene.fog) scene.fog.color.set(stops.at(-1));
      horizon.set(stops.at(-1));
      environment.dispose();
      environment = environmentFor(renderer, stops);
      scene.environment = environment.texture;
      pipeline?.reset();
      dirty = true;
    },
    onFrame(fn) { frameFns.add(fn); return () => frameFns.delete(fn); },
    // Resolves when the motion ends. With reduced motion the end state shows at once.
    tween(ms, step, curve = ease.inOut) {
      if (calm() || !running) {
        step(1);
        dirty = true;
        return Promise.resolve();
      }
      return new Promise((done) => {
        let from = null;
        const tick = (now) => {
          from ??= now;
          const t = Math.min(1, (now - from) / ms);
          step(curve(t), t);
          if (t >= 1) {
            tweens.delete(tick);
            dirty = true;
            done();
          }
        };
        tick.finish = () => { step(1); done(); };
        tweens.add(tick);
      });
    },
    // A tap is a press that did not turn into a drag. `objects` is a list or a function that returns one.
    onTap(objects, fn) {
      let down = null;
      on("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
      on("pointerup", (e) => {
        if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10) return;
        const h = hit(e, typeof objects === "function" ? objects() : objects);
        if (h) fn(h, e);
      });
    },
    onHover(objects, fn) {
      on("pointermove", (e) => { if (e.pointerType === "mouse") fn(hit(e, typeof objects === "function" ? objects() : objects)); });
      on("pointerleave", () => fn(null));
    },
    on,
    picture() {
      pipeline?.reset();
      paint();
      return canvas.toDataURL("image/png");
    },
    dispose() {
      running = false;
      watcher.disconnect();
      seen.disconnect();
      for (const [type, fn] of listeners) canvas.removeEventListener(type, fn);
      for (const tween of tweens) tween.finish();
      tweens.clear();
      frameFns.clear();
      clear(scene);
      scene.background?.dispose?.();
      sun.shadow.map?.dispose();
      pipeline?.dispose();
      environment.dispose();
      shared.detail.value.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
  // For tests and support: what is on screen right now.
  canvas.__stage = stage;
  resize();
  return stage;
}

// Frees everything under an object; shared materials and geometry are safe to free twice.
export function clear(root) {
  root.traverse((o) => {
    o.geometry?.dispose();
    for (const m of o.material ? [o.material].flat() : []) {
      m.map?.dispose();
      m.dispose();
    }
    if (o.isInstancedMesh) o.dispose();
  });
  root.clear();
}
export const drop = (object) => {
  object.removeFromParent();
  clear(object);
};

function skyTexture(stops) {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const g = c.getContext("2d");
  const fill = g.createLinearGradient(0, 0, 0, 256);
  stops.forEach((color, i) => fill.addColorStop(i / (stops.length - 1), color));
  g.fillStyle = fill;
  g.fillRect(0, 0, 4, 256);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
