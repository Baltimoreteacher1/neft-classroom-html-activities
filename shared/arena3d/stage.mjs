// Renderer, clock, resize, visibility, adaptive quality and disposal for one 3D canvas.
import * as THREE from "three";
import { prefersCalm } from "./motion.mjs";
import { createPost } from "./post.mjs";

// Ordered from richest to lightest. The stage only ever steps down, so it never flickers between tiers.
const TIERS = [
  { dpr: 1.75, samples: 4, bloom: true },
  { dpr: 1.35, samples: 2, bloom: true },
  { dpr: 1, samples: 0, bloom: true },
  { dpr: 0.8, samples: 0, bloom: false },
];
const SAMPLE_FRAMES = 90;
const SLOW_FRAME = 1 / 42;

export function createStage(canvas, options = {}) {
  const { fov = 38, near = 0.1, far = 220, exposure = 1.05, bloom = {}, calm = prefersCalm() } = options;
  // Throws without WebGL; every caller keeps a non-3D path for that case.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, near, far);
  let tier = (globalThis.navigator?.hardwareConcurrency || 8) <= 4 ? 1 : 0;
  const post = createPost(renderer, { ...bloom, samples: TIERS[tier].samples });

  const tickers = [];
  const resizers = [];
  let still = calm;
  let frame = 0;
  let last = 0;
  let time = 0;
  let visible = true;
  let disposed = false;
  let slow = 0;
  let count = 0;
  const size = { width: 0, height: 0 };

  function paint() {
    if (!size.width) return;
    if (TIERS[tier].bloom) post.render(scene, camera);
    else {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    }
  }

  function step(now) {
    frame = 0;
    if (disposed) return;
    const raw = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    // A calm frame is a finished picture, so animation code is handed a step long enough to settle.
    const dt = still ? 10 : Math.min(raw, 1 / 20);
    time += still ? 0 : dt;
    for (const tick of tickers) tick(dt, time, still);
    paint();
    if (!still && visible && !document.hidden) {
      measure(raw);
      request();
    }
  }

  function measure(raw) {
    if (raw > 0.25) return; // A tab switch or a dialog, not a slow device.
    if (raw > SLOW_FRAME) slow++;
    if (++count < SAMPLE_FRAMES) return;
    if (slow > SAMPLE_FRAMES * 0.6 && tier < TIERS.length - 1) {
      tier++;
      post.setSamples(TIERS[tier].samples);
      resize();
    }
    slow = 0;
    count = 0;
  }

  function request() {
    if (!frame && !disposed) frame = requestAnimationFrame(step);
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    size.width = width;
    size.height = height;
    const dpr = Math.min(globalThis.devicePixelRatio || 1, TIERS[tier].dpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    post.setSize(Math.round(width * dpr), Math.round(height * dpr));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    for (const fn of resizers) fn(width, height);
    last = 0;
    request();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const seenObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    if (visible) request();
  });
  seenObserver.observe(canvas);
  const onVisibility = () => {
    last = 0;
    if (!document.hidden) request();
  };
  document.addEventListener("visibilitychange", onVisibility);

  return {
    renderer,
    scene,
    camera,
    post,
    size,
    get calm() {
      return still;
    },
    get time() {
      return time;
    },
    setCalm(next) {
      if (still === Boolean(next)) return;
      still = Boolean(next);
      last = 0;
      request();
    },
    onTick(fn) {
      tickers.push(fn);
      request();
    },
    onResize(fn) {
      resizers.push(fn);
      if (size.width) fn(size.width, size.height);
    },
    /** Asks for a fresh frame. Needed in calm mode, harmless otherwise. */
    invalidate: request,
    resize,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      seenObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      disposeTree(scene);
      scene.environment?.dispose();
      post.dispose();
      renderer.dispose();
    },
  };
}

export function disposeTree(root) {
  root.traverse((object) => {
    object.geometry?.dispose();
    for (const material of [object.material].flat()) {
      if (!material) continue;
      for (const value of Object.values(material)) value?.isTexture && value.dispose();
      for (const uniform of Object.values(material.uniforms || {})) uniform.value?.isTexture && uniform.value.dispose();
      material.dispose();
    }
  });
}
