// One small 3D stage for every arcade game: a renderer that draws only when something moves, tweens, tap picking,
// a camera that fits its subject on any screen shape, and full clean-up. Returns null when WebGL is not available,
// and the game then runs on its flat board.
import * as THREE from "three";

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
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  canvas.className = "ar-canvas";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", label);
  host.replaceChildren(canvas);

  const scene = new THREE.Scene();
  scene.background = skyTexture(sky);
  if (fog) scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]);
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 400);
  const hemi = new THREE.HemisphereLight("#ffffff", "#c9bfa5", 1.9);
  const sun = new THREE.DirectionalLight("#fff1d6", 2.6);
  sun.position.set(-7, 14, 9);
  sun.castShadow = shadows;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun, sun.target);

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
    if (!moving && !dirty && (!idle || now - last < 32)) return;
    const gap = Math.min(80, now - last);
    last = now;
    // Three slow stretches in a row mean a modest device: drop shadows first, then sharpness.
    slow = moving && visible && gap > 45 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 24) {
      slow = 0;
      if (renderer.shadowMap.enabled) {
        sun.castShadow = false;
        renderer.shadowMap.enabled = false;
        scene.traverse((o) => { if (o.material) for (const m of [o.material].flat()) m.needsUpdate = true; });
      } else if (ratio > 1) renderer.setPixelRatio((ratio = 1));
    }
    dirty = false;
    for (const tween of [...tweens]) tween(now);
    for (const fn of frameFns) fn(now / 1000, gap / 1000);
    if (visible) renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);

  const raycaster = new THREE.Raycaster();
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
    draw: () => { dirty = true; },
    resize,
    fit(fn) { onResize = fn; fn(camera.aspect); dirty = true; },
    setSky(stops) {
      scene.background?.dispose?.();
      scene.background = skyTexture(stops);
      if (scene.fog) scene.fog.color.set(stops.at(-1));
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
      renderer.render(scene, camera);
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
