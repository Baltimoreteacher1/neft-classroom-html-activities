// Future Language Lab — the Lunar Site Test Bench as a lit 3D crater (opened on request, never required).
//
// A low sun circles the horizon the way it does at the lunar south pole, so students can SEE why the rim stays lit
// and the basin floor stays dark. The dome sits at the site chosen on the bench; regolith shells match the shield
// depth. Drag or use the arrow keys to turn the crater. Renders on demand (no idle loop), caps pixel ratio for
// Chromebooks, and frees every GPU resource on close or when the page re-renders.

import { loadThree } from "../platform/vendor-loader.js";
import { MONTH_DAYS, lunarLit } from "./site-lab-model.js";

// Site positions on the crater model (x, y, z): rim on the crest, basin on the floor, plain outside the crater.
const SPOTS = { rim: [3.1, 1.15, 0], basin: [0, -0.55, 0], plain: [-5.4, 0.05, 1.2] };

function craterGeometry(T) {
  // A lathe profile: outer plain → raised rim → steep inner wall → flat floor.
  const pts = [
    [0, -0.6],
    [1.4, -0.6],
    [2.2, -0.1],
    [2.9, 1.0],
    [3.2, 1.2],
    [3.6, 0.8],
    [4.6, 0.1],
    [7.5, 0],
  ].map(([x, y]) => new T.Vector2(x, y));
  return new T.LatheGeometry(pts, 72);
}

export async function mountCrater3D(host, vars, { I, reduced = false } = {}) {
  let T;
  try {
    T = await loadThree();
  } catch {
    return null;
  }
  if (!T || !host.isConnected) return null;
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.className = "fl-bench-canvas";
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  host.replaceChildren(canvas);
  const status = Object.assign(document.createElement("p"), { className: "fl-bench-3dstatus" });
  status.setAttribute("aria-live", "polite");
  host.append(status);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(40, 1, 0.1, 80);
  camera.position.set(0, 9.5, 15.5);
  camera.lookAt(0, 0, 0);
  scene.add(new T.HemisphereLight("#9fb6c8", "#1b2733", 0.7));
  const sun = new T.DirectionalLight("#fff3d6", 3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  scene.add(sun, sun.target);
  const sunBall = new T.Mesh(
    new T.SphereGeometry(0.45, 20, 12),
    new T.MeshBasicMaterial({ color: "#ffe9a8" }),
  );
  scene.add(sunBall);

  const world = new T.Group();
  scene.add(world);
  const ground = new T.Mesh(
    craterGeometry(T),
    new T.MeshStandardMaterial({ color: "#9aa5ae", roughness: 1, side: T.DoubleSide }),
  );
  ground.receiveShadow = true;
  ground.castShadow = true;
  world.add(ground);
  // Ice glints on the shadowed floor.
  const iceMat = new T.MeshStandardMaterial({
    color: "#e3f2ee",
    emissive: "#3f8f9a",
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });
  for (let k = 0; k < 7; k++) {
    const ice = new T.Mesh(new T.OctahedronGeometry(0.12 + (k % 3) * 0.04), iceMat);
    const a = (k / 7) * Math.PI * 2;
    ice.position.set(Math.cos(a) * 0.9, -0.5, Math.sin(a) * 0.9);
    world.add(ice);
  }
  const base = new T.Group();
  const dome = new T.Mesh(
    new T.SphereGeometry(0.55, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new T.MeshStandardMaterial({ color: "#e9eef2", roughness: 0.6 }),
  );
  dome.castShadow = true;
  base.add(dome);
  const panel = new T.Mesh(
    new T.BoxGeometry(0.7, 0.04, 0.4),
    new T.MeshStandardMaterial({ color: "#17324d", emissive: "#000000", roughness: 0.4 }),
  );
  panel.position.set(0.95, 0.35, 0);
  panel.rotation.z = -0.5;
  base.add(panel);
  const shells = [1, 2, 3].map((i) => {
    const m = new T.Mesh(
      new T.SphereGeometry(0.55 + i * 0.12, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      new T.MeshStandardMaterial({
        color: ["#a69a88", "#8f8371", "#7a6f5f"][i - 1],
        roughness: 1,
        transparent: true,
        opacity: 0.55,
      }),
    );
    base.add(m);
    return m;
  });
  world.add(base);

  let yaw = -0.3;
  let current = { ...vars };
  let disposed = false;
  let dragging = false;
  let lastX = 0;
  let frame = 0;

    function apply(v) {
    current = { ...current, ...v };
    const day = Number(current.day) || 0;
    const ang = (day / MONTH_DAYS) * Math.PI * 2;
    // Low south-pole sun: about 1.5° above the horizon in reality; exaggerated a little here so it is visible.
    const sx = Math.cos(ang) * 16;
    const sz = Math.sin(ang) * 16;
    sun.position.set(sx, 1.6, sz);
    sunBall.position.set(sx * 0.62, 1.4, sz * 0.62);
    const [x, y, z] = SPOTS[current.site] || SPOTS.plain;
    base.position.set(x, y, z);
    const depth = Math.max(0, Math.min(3, Number(current.shield) || 0));
    shells.forEach((m, i) => {
      m.visible = i < depth;
    });
    // The words follow the same model as the 2D bench (rim lit 24 of 28 days, basin never, plain two weeks on and
    // off), so the 3D picture and the readout never disagree. The plain is far from the pole: this crater model only
    // places it for comparison.
    const lit = lunarLit(current.site, day);
    panel.material.emissive.set(lit ? "#6b5a1f" : "#000000");
    status.textContent = I.S(
      `Day ${day}: the base is ${lit ? "in sunlight" : "in shadow"}. Shield ${depth} m.`,
      `Día ${day}: la base está ${lit ? "al sol" : "en sombra"}. Escudo ${depth} m.`,
    );
    canvas.setAttribute(
      "aria-label",
      I.S(
        `3D crater. Sun low on the horizon, day ${day}. Base ${lit ? "lit" : "dark"}. Arrow keys turn the crater.`,
        `Cráter 3D. Sol bajo en el horizonte, día ${day}. Base ${lit ? "iluminada" : "oscura"}. Las flechas giran el cráter.`,
      ),
    );
    kick();
  }

  const size = () => {
    const w = host.clientWidth || 320;
    const h = Math.round(Math.min(360, Math.max(220, w * 0.58)));
    renderer.setSize(w, h, false);
    canvas.style.width = "100%";
    canvas.style.height = `${h}px`;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const draw = () => {
    frame = 0;
    if (disposed) return;
    if (!host.isConnected) return dispose();
    world.rotation.y = yaw;
    renderer.render(scene, camera);
  };
  function kick() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  const ro = new ResizeObserver(() => {
    size();
    kick();
  });
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    ro.disconnect();
    scene.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material].flat().filter(Boolean)) m.dispose();
    });
    renderer.dispose();
    renderer.forceContextLoss?.();
  }
  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    yaw += (e.clientX - lastX) * 0.01;
    lastX = e.clientX;
    kick();
  });
  const stopDrag = () => {
    dragging = false;
  };
  canvas.addEventListener("pointerup", stopDrag);
  canvas.addEventListener("pointercancel", stopDrag);
  canvas.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      yaw += e.key === "ArrowLeft" ? -0.25 : 0.25;
      e.preventDefault();
      kick();
    }
  });
  ro.observe(host);
  size();
  apply(current);
  void reduced; // the 3D view never animates on its own; every change follows a student action
  host.dataset.ready = "1";
  return { dispose, update: apply };
}
