// 3D paint scene: a ball (cause) rolls down a ramp, hits a paint cup (effect), and paint fills a blank canvas (effect).
// Procedural geometry only: no model or texture files. Renders on demand, not in a constant loop.
import * as T from "./vendor/three-core.js";

const COLORS = [0xe0457b, 0x3b82c4, 0xf2b632, 0x3fae6b];
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export async function mount(host, { reduce, onSlow, onLost }) {
  const probe = document.createElement("canvas");
  if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) throw new Error("no webgl");
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = T.SRGBColorSpace;
  host.append(renderer.domElement);
  renderer.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); onLost?.(); });

  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(40, 16 / 10, 0.1, 50);
  scene.add(new T.AmbientLight(0xffffff, 1.1));
  const sun = new T.DirectionalLight(0xffffff, 1.6);
  sun.position.set(3, 6, 4);
  scene.add(sun);
  const mat = (c) => new T.MeshLambertMaterial({ color: c });

  const floor = new T.Mesh(new T.BoxGeometry(9, 0.1, 5), mat(0xd9dde6));
  floor.position.y = -0.05;
  const ramp = new T.Mesh(new T.BoxGeometry(3.4, 0.12, 1.2), mat(0x8a6a4a));
  ramp.rotation.z = -0.38;
  ramp.position.set(-2.6, 0.62, 0);
  const ball = new T.Mesh(new T.SphereGeometry(0.28, 24, 16), mat(0xc0392b));
  const cup = new T.Group();
  const cupBody = new T.Mesh(new T.CylinderGeometry(0.3, 0.22, 0.45, 20), mat(0x2f6fd6));
  cupBody.position.y = 0.225;
  cup.add(cupBody);
  cup.position.set(0.1, 0, 0);
  const canvasTex = document.createElement("canvas");
  canvasTex.width = canvasTex.height = 256;
  const ctx = canvasTex.getContext("2d");
  const tex = new T.CanvasTexture(canvasTex);
  tex.colorSpace = T.SRGBColorSpace;
  const board = new T.Mesh(new T.BoxGeometry(2.2, 1.6, 0.08), [mat(0x777777), mat(0x777777), mat(0x777777), mat(0x777777), new T.MeshBasicMaterial({ map: tex }), mat(0x777777)]);
  board.position.set(2.6, 1.35, 0);
  const legs = [-0.8, 0.8].map((x) => { const l = new T.Mesh(new T.BoxGeometry(0.08, 1.2, 0.08), mat(0x6b5033)); l.position.set(2.6 + x, 0.55, -0.12); l.rotation.z = x * 0.06; return l; });
  const drops = Array.from({ length: 14 }, (_, i) => { const m = new T.Mesh(new T.SphereGeometry(0.07, 8, 6), mat(COLORS[i % 4])); m.visible = false; return m; });
  scene.add(floor, ramp, ball, cup, board, ...legs, ...drops);

  const drawCanvas = (fraction) => {
    ctx.fillStyle = "#fffdf7"; ctx.fillRect(0, 0, 256, 256);
    const n = Math.round(fraction * 12);
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = "#" + COLORS[i % 4].toString(16).padStart(6, "0");
      const x = 30 + ((i * 53) % 190), y = 30 + ((i * 37) % 190), r = 16 + ((i * 7) % 18);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
    }
    tex.needsUpdate = true;
  };

  // pose for a step at progress p (0..1 inside the step)
  const pose = (step, p) => {
    const start = new T.Vector3(-3.6, 1.55, 0), end = new T.Vector3(-0.3, 0.3, 0);
    cup.rotation.z = 0;
    drops.forEach((d) => (d.visible = false));
    if (step === 0) { ball.position.lerpVectors(start, end, ease(p)); ball.position.y = start.y + (end.y - start.y) * ease(p) + 0.28; drawCanvas(0); return; }
    ball.position.set(end.x + 0.1, 0.28, 0);
    if (step === 1) {
      cup.rotation.z = -0.9 * ease(Math.min(p * 1.6, 1));
      drops.forEach((d, i) => { d.visible = p > 0.15; const a = ease(p); d.position.set(0.3 + a * (1.6 + (i % 5) * 0.3), 0.5 + Math.sin(a * 3.14) * (0.8 + (i % 4) * 0.25), (i % 3 - 1) * 0.25 * a); });
      drawCanvas(0); return;
    }
    cup.rotation.z = -0.9; drawCanvas(ease(p));
  };

  // camera: yaw/pitch by pointer or keys, clamped
  let yaw = 0.35, pitch = 0.22;
  const placeCam = () => { const r = 9.5; cam.position.set(Math.sin(yaw) * r, 1.8 + pitch * 6, Math.cos(yaw) * r); cam.lookAt(0, 1, 0); };
  const size = () => { const w = host.clientWidth || 640, h = host.clientHeight || 400; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const render = () => renderer.render(scene, cam);
  new ResizeObserver(() => { size(); render(); }).observe(host);

  // tween + slow-device sampler
  let step = 0, raf = 0, frames = [];
  const run = (target, animate) => {
    cancelAnimationFrame(raf);
    step = target;
    if (!animate) { pose(step, 1); placeCam(); render(); return; }
    const dur = 1700, t0 = performance.now();
    let last = t0;
    const loop = (now) => {
      frames.push(now - last); last = now;
      if (frames.length === 30) { const s = [...frames].sort((a, b) => a - b)[15]; if (s > 50) { onSlow?.(); return; } }
      const p = Math.min((now - t0) / dur, 1);
      pose(step, p); placeCam(); render();
      if (p < 1) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  };
  let dragging = null;
  const el = renderer.domElement;
  el.addEventListener("pointerdown", (e) => { dragging = { x: e.clientX, y: e.clientY, yaw, pitch }; el.setPointerCapture(e.pointerId); });
  el.addEventListener("pointermove", (e) => { if (!dragging) return; yaw = Math.max(-1.1, Math.min(1.1, dragging.yaw - (e.clientX - dragging.x) * 0.006)); pitch = Math.max(0, Math.min(0.5, dragging.pitch + (e.clientY - dragging.y) * 0.004)); placeCam(); render(); });
  el.addEventListener("pointerup", () => (dragging = null));
  host.addEventListener("keydown", (e) => {
    const k = { ArrowLeft: [0.1, 0], ArrowRight: [-0.1, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[e.key];
    if (!k) return;
    e.preventDefault(); yaw = Math.max(-1.1, Math.min(1.1, yaw + k[0])); pitch = Math.max(0, Math.min(0.5, pitch + k[1])); placeCam(); render();
  });
  size(); placeCam(); pose(0, 0); render();
  return {
    setStep: (n, { animate } = {}) => run(n, animate && !reduce),
    freeze: () => cancelAnimationFrame(raf),
    resetView: () => { yaw = 0.35; pitch = 0.22; placeCam(); render(); },
    render,
    dispose: () => { cancelAnimationFrame(raf); renderer.dispose(); renderer.domElement.remove(); },
  };
}
