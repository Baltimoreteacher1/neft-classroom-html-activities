// Renderer, frame loop, tweens, picking and the quality monitor. One WebGL context for the whole museum.
import * as THREE from "three";
import { C } from "./look.mjs";

const STEPS = [1.75, 1.25, 1, 0.75];
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function createEngine(host, { calm, onLost }) {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { antialias: devicePixelRatio < 2, powerPreference: "low-power", alpha: false });
  if (!gl) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl });
  renderer.toneMapping = THREE.NeutralToneMapping;
  host.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 160);
  const env = environment(renderer);
  scene.environment = env;
  scene.environmentIntensity = 0.8;
  scene.add(new THREE.HemisphereLight(0xfff3d8, 0x5a6a5e, 1.15));
  const sun = new THREE.DirectionalLight(0xfff0d0, 2);
  sun.position.set(-6, 12, 10);
  scene.add(sun);

  let dead = false;
  let frame = 0;
  let dirty = true;
  let last = performance.now();
  let level = 0;
  let fit = null;
  const tickers = new Set();
  const tweens = new Set();
  const times = [];

  function size() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, STEPS[level]));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    fit?.();
    dirty = true;
  }
  const watch = new ResizeObserver(size);
  watch.observe(host);

  function monitor(gap) {
    if (gap > 250) return; // a pause, not a slow frame
    times.push(gap);
    if (times.length < 45) return;
    const mean = times.reduce((a, b) => a + b, 0) / times.length;
    times.length = 0;
    if (mean > 30 && level < STEPS.length - 1) {
      level++;
      size();
    }
  }
  function loop(now) {
    if (dead) return;
    frame = requestAnimationFrame(loop);
    const still = calm();
    const busy = tweens.size > 0;
    // Ambient motion runs at about 30 frames a second; rides and reveals use every frame.
    if (!busy && !dirty && (still || now - last < 31)) return;
    const gap = now - last;
    last = now;
    if (busy) monitor(gap);
    const dt = Math.min(gap / 1000, 0.1);
    for (const t of tweens) t.step(now);
    if (!still) for (const f of tickers) f(now / 1000, dt);
    dirty = false;
    renderer.render(scene, camera);
  }
  const sleep = () => {
    cancelAnimationFrame(frame);
    if (!document.hidden && !dead) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  };
  document.addEventListener("visibilitychange", sleep);
  const lost = (e) => {
    e.preventDefault();
    if (!dead) onLost();
  };
  canvas.addEventListener("webglcontextlost", lost);

  /** Run f(0..1) over `ms`. With reduced motion it jumps straight to the end state. */
  function tween(ms, f, curve = ease) {
    if (calm() || ms <= 0) {
      f(1);
      dirty = true;
      return { done: Promise.resolve(), stop() {} };
    }
    const start = performance.now();
    let finish;
    const done = new Promise((r) => {
      finish = r;
    });
    const t = {
      step(now) {
        const k = Math.max(0, Math.min(1, (now - start) / ms));
        f(curve(k));
        if (k === 1) t.stop();
      },
      stop() {
        tweens.delete(t);
        finish();
      },
      done,
    };
    tweens.add(t);
    f(0);
    return t;
  }

  const ray = new THREE.Raycaster();
  const at = new THREE.Vector2();
  const hit = new THREE.Vector3();
  /** Where a pointer event meets a plane in the scene. */
  function meet(e, plane) {
    const r = canvas.getBoundingClientRect();
    at.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(at, camera);
    return ray.ray.intersectPlane(plane, hit);
  }

  size();
  frame = requestAnimationFrame(loop);
  return {
    canvas, scene, camera, renderer, tween, meet, quality: () => level,
    wake: () => { dirty = true; },
    onTick(f) {
      tickers.add(f);
      return () => tickers.delete(f);
    },
    /** Keep `f` as the framing rule; it runs again whenever the view changes shape. */
    frame(f) {
      fit = f;
      f?.();
      dirty = true;
    },
    stats: () => ({ geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, level }),
    dispose() {
      dead = true;
      cancelAnimationFrame(frame);
      for (const t of [...tweens]) t.stop();
      watch.disconnect();
      document.removeEventListener("visibilitychange", sleep);
      canvas.removeEventListener("webglcontextlost", lost);
      env.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

/** A tiny studio: warm above, teal below, two bright panels. Enough for brass to look like brass. */
function environment(renderer) {
  const room = new THREE.Scene();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 8), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: "varying float y; void main(){ y = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "varying float y; void main(){ gl_FragColor = vec4(mix(vec3(.05,.22,.26), vec3(1.,.88,.66), smoothstep(-.35,.5,y)), 1.); }",
  }));
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(5, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.white).multiplyScalar(6), side: THREE.DoubleSide }));
  panel.position.set(-4, 5, 5);
  panel.lookAt(0, 0, 0);
  room.add(shell, panel);
  const gen = new THREE.PMREMGenerator(renderer);
  const { texture } = gen.fromScene(room, 0.04);
  gen.dispose();
  for (const m of [shell, panel]) {
    m.geometry.dispose();
    m.material.dispose();
  }
  return texture;
}
