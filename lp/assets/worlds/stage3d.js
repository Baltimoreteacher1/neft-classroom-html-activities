// Language Worlds stage: the one three.js scene every 3D world on the site draws into.
//
// The 3D view is always an addition. Each world keeps a text version (the blueprint, the cast list, the map key)
// that carries the whole meaning, so a student with no WebGL, low-data mode, a screen reader or calm motion loses
// nothing. three.js is self-hosted (/assets/vendor) and loads only when a world opens.
//
// Chromebook rules (creative-tech-toolkit performance budgets): render only when something changed, never in a
// hidden tab or off screen, cap the pixel ratio, drop it (and then shadows) if frames run slow, dispose every
// geometry, material and texture when the world closes.

const THREE_URL = "/assets/vendor/three-0.160.0/build/three.module.js";
let threeP = null;
export const loadThree = () => {
  threeP ||= import(THREE_URL).catch((e) => {
    threeP = null;
    throw e;
  });
  return threeP;
};

/** Can this device draw WebGL at all? Checked on a throwaway canvas. */
export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
/** Calm motion: the site's own Display setting or the device setting. */
export const calmMotion = () =>
  document.documentElement.getAttribute("data-a11y-motion") === "reduce" ||
  !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
/** Low-data mode (Display setting or the browser's data saver): worlds wait to be asked for. */
export const lowData = () => document.documentElement.hasAttribute("data-a11y-lowdata");

/** The worlds stylesheet, once per page (a linked sheet, so the strict style-src 'self' policy allows it). */
export function ensureWorldsCss() {
  if (document.querySelector("link[data-lw-css]")) return;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = "/lp/assets/worlds/worlds.css";
  l.dataset.lwCss = "";
  document.head.append(l);
}

export const PALETTE = {
  navy: "#17324d",
  navy2: "#24496c",
  ink: "#24323f",
  teal: "#1fa6a2",
  tealDeep: "#0b6e6a",
  tealLight: "#8fd4cf",
  tealMist: "#d4efec",
  amber: "#f2c15b",
  amberDeep: "#b8862f",
  wood: "#8a5a2b",
  paper: "#f7f4ec",
  stone: "#e2dccd",
  stoneDeep: "#c9c1ad",
  coral: "#f2765a",
  white: "#ffffff",
};

const ease = (t) => 1 - (1 - t) ** 3;

/**
 * Mount a stage into `host` (an element sized by CSS). Resolves to the stage, or null when WebGL or the module is
 * unavailable, in which case the caller keeps its text version and says so.
 *
 * stage = { T, scene, camera, root, invalidate(), tween(ms, fn, done?), onFrame(fn) -> off, focus({x,y,z}, dist?),
 *           resetView(), label(text, opts), pickable(obj, data), frame(box), dispose(), calm }
 */
export async function createStage(
  host,
  { label = "3D view", onPick = null, onLost = null, view = {} } = {},
) {
  if (!host || !webglAvailable()) return null;
  let T;
  try {
    T = await loadThree();
  } catch {
    return null;
  }
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  } catch {
    return null;
  }
  const calm = calmMotion();
  let ratio = Math.min(globalThis.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(ratio);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const canvas = renderer.domElement;
  canvas.className = "lw-canvas";
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "application");
  canvas.setAttribute("aria-roledescription", "3D view");
  canvas.setAttribute("aria-label", label);
  host.replaceChildren(canvas);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(view.fov || 40, 1, 0.1, 200);
  const hemi = new T.HemisphereLight("#fffaf0", "#4f6f7a", 1.35);
  scene.add(hemi);
  const sun = new T.DirectionalLight("#fff1d6", 2.3);
  sun.position.set(6, 11, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0006;
  Object.assign(sun.shadow.camera, {
    left: -14,
    right: 14,
    top: 14,
    bottom: -14,
    near: 1,
    far: 50,
  });
  scene.add(sun);
  const root = new T.Group();
  scene.add(root);

  /* ---------- camera: a simple orbit around a target ---------- */
  const home = {
    yaw: view.yaw ?? -0.55,
    pitch: view.pitch ?? 0.52,
    dist: view.dist ?? 16,
    target: new T.Vector3(...(view.target || [0, 1.5, 0])),
  };
  const orbit = { ...home, target: home.target.clone() };
  const MIN_PITCH = 0.12;
  const MAX_PITCH = 1.25;
  function place() {
    orbit.pitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, orbit.pitch));
    orbit.dist = Math.max(4, Math.min(60, orbit.dist));
    const { yaw, pitch, dist, target } = orbit;
    camera.position.set(
      target.x + dist * Math.cos(pitch) * Math.sin(yaw),
      target.y + dist * Math.sin(pitch),
      target.z + dist * Math.cos(pitch) * Math.cos(yaw),
    );
    camera.lookAt(target);
  }
  place();

  /* ---------- render on demand ---------- */
  const tweens = new Set();
  const frames = new Set();
  let raf = 0;
  let visible = true;
  let dead = false;
  let last = 0;
  let slow = 0;
  let quality = 2; // 2 full, 1 lower pixel ratio, 0 no shadows
  function loop(now) {
    raf = 0;
    if (dead) return;
    const dt = last ? Math.min(100, now - last) : 16;
    last = now;
    for (const tw of [...tweens]) {
      const t = Math.min(1, (now - tw.start) / tw.ms);
      tw.fn(ease(t));
      if (t >= 1) {
        tweens.delete(tw);
        tw.done?.();
      }
    }
    if (!calm) for (const f of frames) f(now, dt);
    renderer.render(scene, camera);
    // A Chromebook that cannot keep up gets a lighter picture, not a frozen one.
    if (dt > 45 && (tweens.size || frames.size)) slow++;
    else slow = Math.max(0, slow - 1);
    if (slow > 40 && quality > 0) {
      slow = 0;
      quality--;
      if (quality === 1) renderer.setPixelRatio((ratio = 1));
      if (quality === 0) {
        renderer.shadowMap.enabled = false;
        scene.traverse((o) => {
          if (o.material) o.material.needsUpdate = true;
        });
      }
    }
    if ((tweens.size || (frames.size && !calm)) && visible) raf = requestAnimationFrame(loop);
    else last = 0;
  }
  function invalidate() {
    if (!raf && !dead && visible) raf = requestAnimationFrame(loop);
  }
  /** Animate fn(t) from 0 to 1 over ms; calm motion jumps straight to the end. */
  function tween(ms, fn, done) {
    if (calm || !visible) {
      fn(1);
      done?.();
      invalidate();
      return;
    }
    tweens.add({ start: performance.now(), ms, fn, done });
    invalidate();
  }
  /** A gentle idle motion (gears turning, a speaker breathing). Never runs under calm motion. */
  function onFrame(fn) {
    frames.add(fn);
    invalidate();
    return () => frames.delete(fn);
  }

  /* ---------- size, visibility ---------- */
  function resize() {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    invalidate();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting) && !document.hidden;
    if (visible) invalidate();
  });
  io.observe(host);
  const onVis = () => {
    visible = !document.hidden;
    if (visible) invalidate();
  };
  document.addEventListener("visibilitychange", onVis);
  resize();

  /* ---------- input: drag or arrow keys turn the view; a tap picks ---------- */
  const pickables = [];
  const ray = new T.Raycaster();
  let drag = null;
  canvas.addEventListener("pointerdown", (e) => {
    drag = {
      x: e.clientX,
      y: e.clientY,
      yaw: orbit.yaw,
      pitch: orbit.pitch,
      moved: 0,
      touch: e.pointerType === "touch",
    };
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
    orbit.yaw = drag.yaw - dx * 0.008;
    // Touch keeps vertical swipes for scrolling the page (touch-action: pan-y); mouse and pen tilt the view.
    if (!drag.touch) orbit.pitch = drag.pitch + dy * 0.006;
    place();
    invalidate();
  });
  const end = (e) => {
    if (!drag) return;
    const tap = drag.moved < 6;
    drag = null;
    if (!tap || !onPick || !pickables.length) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1,
      ),
      camera,
    );
    const hit = ray.intersectObjects(pickables, true)[0];
    let o = hit?.object;
    while (o && !o.userData.pick) o = o.parent;
    if (o) onPick(o.userData.pick);
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", () => {
    drag = null;
  });
  canvas.addEventListener("keydown", (e) => {
    const k = e.key;
    const step = {
      ArrowLeft: [-0.26, 0],
      ArrowRight: [0.26, 0],
      ArrowUp: [0, 0.12],
      ArrowDown: [0, -0.12],
    }[k];
    if (step) {
      orbit.yaw += step[0];
      orbit.pitch += step[1];
    } else if (k === "+" || k === "=") orbit.dist *= 0.88;
    else if (k === "-" || k === "_") orbit.dist *= 1.14;
    else if (k === "Home") resetView();
    else return;
    e.preventDefault();
    place();
    invalidate();
  });

  /** Ease the camera toward a point (and distance). Calm motion moves at once. */
  function focus(p, dist = orbit.dist) {
    const from = { t: orbit.target.clone(), d: orbit.dist };
    const to = new T.Vector3(p.x, p.y, p.z);
    tween(700, (t) => {
      orbit.target.lerpVectors(from.t, to, t);
      orbit.dist = from.d + (dist - from.d) * t;
      place();
    });
  }
  function resetView() {
    Object.assign(orbit, { yaw: home.yaw, pitch: home.pitch, dist: home.dist });
    orbit.target.copy(home.target);
    place();
    invalidate();
  }
  /** Fit the whole of a Box3 in view and make that the home view. */
  function frame(box, { pad = 1.16 } = {}) {
    if (box.isEmpty()) return;
    const size = box.getSize(new T.Vector3());
    const c = box.getCenter(new T.Vector3());
    // Fit the width through the horizontal field of view and the height through the vertical one, from the front
    // face of the box; the tilted camera sees a little more, which the small pad covers.
    const tanV = Math.tan((camera.fov * Math.PI) / 360);
    const tanH = tanV * camera.aspect;
    const across = Math.max(size.x, size.z * 0.8);
    const fitW = (across * 0.5 * pad) / tanH;
    const fitH = (size.y * 0.5 * pad) / tanV;
    // Aim a little below the middle: labels and clouds sit above a structure and would pull the ground off screen.
    c.y -= size.y * 0.1;
    home.target.copy(c);
    home.dist = Math.max(6, Math.max(fitW, fitH) + size.z * 0.35);
    focus(c, home.dist);
  }

  /** A word or short phrase on a rounded card, as a sprite that always faces the camera. */
  function label(
    text,
    { bg = PALETTE.white, fg = PALETTE.navy, size = 0.42, bold = true, border = null } = {},
  ) {
    const px = 56;
    const c = document.createElement("canvas");
    const g = c.getContext("2d");
    const font = `${bold ? 700 : 500} ${px}px Inter, system-ui, sans-serif`;
    g.font = font;
    const w = Math.ceil(g.measureText(text).width) + px;
    c.width = Math.min(2048, w);
    c.height = px * 1.6;
    g.font = font;
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(3, 3, c.width - 6, c.height - 6, c.height / 2.6);
    g.fill();
    if (border) {
      g.lineWidth = 5;
      g.strokeStyle = border;
      g.stroke();
    }
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, c.width / 2, c.height / 2 + 2, c.width - px / 2);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 2;
    const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }));
    s.scale.set((size * c.width) / c.height, size, 1);
    s.renderOrder = 10;
    return s;
  }
  function pickable(obj, data) {
    obj.userData.pick = data;
    pickables.push(obj);
    return obj;
  }
  function clearPickables() {
    pickables.length = 0;
  }

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    dispose();
    onLost?.();
  });

  function disposeObject(o) {
    o.traverse((x) => {
      x.geometry?.dispose();
      const mats = Array.isArray(x.material) ? x.material : x.material ? [x.material] : [];
      for (const m of mats) {
        m.map?.dispose();
        m.dispose();
      }
    });
  }
  function dispose() {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(raf);
    tweens.clear();
    frames.clear();
    ro.disconnect();
    io.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    disposeObject(scene);
    renderer.dispose();
    renderer.forceContextLoss?.();
    canvas.remove();
  }
  addEventListener("pagehide", dispose, { once: true });

  return {
    T,
    scene,
    camera,
    root,
    sun,
    calm,
    canvas,
    invalidate,
    tween,
    onFrame,
    focus,
    resetView,
    frame,
    label,
    pickable,
    clearPickables,
    disposeObject,
    dispose,
    get alive() {
      return !dead;
    },
  };
}
