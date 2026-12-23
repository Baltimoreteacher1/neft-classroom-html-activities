// One kit stage for the whole museum (one WebGL context): atmosphere, camera, tweens, picking and disposal.
import * as THREE from "three";
import { createDust, createGridFloor, createParticles, createRig, createSky, createStage, ease, fitDistance, makeEnvironment } from "../../../../shared/arena3d/kit.mjs";

// Sky, fog and light colors for each part of the building.
const MOODS = {
  lobby: { top: 0x030818, horizon: 0x17496f, bottom: 0x021019, glow: 0x1fd1c4, stars: 1, fog: [0x0a2238, 60, 190], key: 0xffe2b0, rim: 0x3fd8ff, dust: 0x8fdcff },
  deep: { top: 0x010d17, horizon: 0x0b4a58, bottom: 0x01070c, glow: 0x1fd1c4, stars: 0, fog: [0x062633, 28, 90], key: 0xbdf4ff, rim: 0x1fd1c4, dust: 0x6ff0e0 },
  sea: { top: 0x051027, horizon: 0x1f5874, bottom: 0x021019, glow: 0x3fd8ff, stars: 0.6, fog: [0x0c2c42, 30, 95], key: 0xffe6bf, rim: 0x3fd8ff, dust: 0xaee8ff },
  high: { top: 0x04081a, horizon: 0x263a66, bottom: 0x040714, glow: 0xff9d3c, stars: 1, fog: [0x121c38, 34, 105], key: 0xffdfa8, rim: 0x5fb8ff, dust: 0xffd58a },
};

export function createEngine(host, { calm, onLost }) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  // Probe first: without WebGL the renderer logs an error before it throws, and the guide should take over quietly.
  if (!canvas.getContext("webgl2", { antialias: false, stencil: false, powerPreference: "high-performance" })) return null;
  host.prepend(canvas);
  const stage = createStage(canvas, { fov: 36, far: 500, calm: calm(), exposure: 1.1, bloom: { strength: 0.5, threshold: 1, vignette: 0.34 } });
  const { scene, camera, renderer, post } = stage;
  renderer.info.autoReset = false; // count the whole frame, not only the last bloom pass
  scene.environment = makeEnvironment(renderer, { base: 0x0c1830 });
  scene.environmentIntensity = 0.75;
  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x0a1428, 1.1);
  const key = new THREE.DirectionalLight(0xffe2b0, 2.1);
  key.position.set(-7, 12, 9);
  const rimLight = new THREE.DirectionalLight(0x3fd8ff, 1.7);
  rimLight.position.set(8, 4, -7);
  const core = new THREE.PointLight(0x3fd8ff, 0, 22, 1.4);
  scene.add(hemi, key, rimLight, core);
  scene.fog = new THREE.Fog(0x0a2238, 60, 190);
  const sky = createSky(stage, { radius: 220 });
  const grid = createGridFloor(stage, { size: 120, cell: 1.8, y: -14, strength: 0.55 });
  const dust = createDust(stage, { count: 300, size: [34, 20, 28], center: [0, 2, 0], point: 0.09 });
  const particles = createParticles(stage, { max: 1100 });
  const rig = createRig(camera, { lambda: 3.4 });

  const running = new Set();
  const keyed = new Map();
  const tickers = new Set();
  const view = { shot: null, yaw: 0, pitch: 0, limit: [0.6, 0.25], sway: 0, held: false };
  let refit = null;
  let dead = false;

  /** Run f(0..1) over `ms` of wall time. With calm motion it jumps to the end state. */
  function tween(ms, f, { curve = ease.inOutCubic, key: name } = {}) {
    if (name) keyed.get(name)?.end();
    if (stage.calm || ms <= 0 || dead) {
      f(1);
      stage.invalidate();
      return { done: Promise.resolve(), stop() {} };
    }
    let resolve;
    const done = new Promise((r) => {
      resolve = r;
    });
    const start = performance.now();
    const t = {
      step(now) {
        const k = Math.min(1, Math.max(0, (now - start) / ms));
        f(curve(k));
        if (k === 1) t.end();
      },
      end() {
        clearTimeout(t.timer);
        running.delete(t);
        if (name && keyed.get(name) === t) keyed.delete(name);
        resolve();
      },
      finish() {
        f(1);
        t.end();
      },
    };
    running.add(t);
    if (name) keyed.set(name, t);
    // The stage clock stops when the view scrolls offscreen; nothing that awaits a tween may hang on that.
    t.timer = setTimeout(t.finish, ms + 450);
    f(0);
    stage.invalidate();
    return { done, stop: t.end };
  }

  stage.onTick((dt, time, still) => {
    renderer.info.reset();
    const now = performance.now();
    for (const t of [...running]) t.step(now);
    for (const f of tickers) f(still ? 0 : time, dt, still);
    if (view.shot) {
      const drift = still || view.held ? 0 : Math.sin(time * 0.16) * view.sway;
      rig.goal.azimuth = view.shot.azimuth + view.yaw + drift;
      rig.goal.elevation = view.shot.elevation + view.pitch;
    }
    rig.tick(dt, time, still);
    particles.tick(time);
    const fade = still ? 0 : Math.exp(-dt * 4.5);
    post.uniforms.uFlash.value *= fade;
    post.uniforms.uFringe.value *= fade;
  });
  stage.onResize(() => refit?.());

  /** Head for a camera shot. `from` places the camera first, so it flies in. */
  function aim(shot, { yaw = 0.6, pitch = 0.25, sway = 0, snap = false, from, keep = false } = {}) {
    view.shot = shot;
    view.limit = [yaw, pitch];
    view.sway = sway;
    if (!keep) view.yaw = view.pitch = 0;
    rig.shot({ target: shot.target, distance: shot.distance, azimuth: shot.azimuth + view.yaw, elevation: shot.elevation + view.pitch });
    if (snap || stage.calm) rig.snap();
    else if (from) rig.from(from);
    stage.invalidate();
  }
  /** Turn the view by a drag, inside the limits of the current shot. */
  function turnView(dx, dy) {
    const clamp = THREE.MathUtils.clamp;
    view.yaw = clamp(view.yaw - dx, -view.limit[0], view.limit[0]);
    view.pitch = clamp(view.pitch + dy, -view.limit[1], view.limit[1]);
    stage.invalidate();
  }

  const ray = new THREE.Raycaster();
  const at = new THREE.Vector2();
  const hit = new THREE.Vector3();
  function cast(e) {
    const r = canvas.getBoundingClientRect();
    at.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    camera.updateMatrixWorld();
    ray.setFromCamera(at, camera);
    return ray;
  }

  const lost = (e) => {
    e.preventDefault();
    if (!dead) onLost();
  };
  canvas.addEventListener("webglcontextlost", lost);

  return {
    canvas, scene, camera, renderer, rig, particles, tween, aim, turnView, view,
    calm: () => stage.calm,
    wake: () => stage.invalidate(),
    setCalm(next) {
      if (next) for (const t of [...running]) t.finish();
      stage.setCalm(next);
    },
    onTick(f) {
      tickers.add(f);
      stage.invalidate();
      return () => tickers.delete(f);
    },
    /** Draw everything once, off camera or not, so GPU uploads happen up front and resource counts stay flat. */
    warm() {
      let culled = null;
      let before = 0;
      const step = () => {
        if (!culled) {
          before = renderer.info.render.frame;
          culled = [];
          scene.traverse((o) => {
            if (o.frustumCulled) culled.push(o);
            o.frustumCulled = false;
          });
          stage.invalidate();
        } else if (renderer.info.render.frame === before) {
          stage.invalidate(); // the stage has not sized its canvas yet, so nothing was drawn
        } else {
          for (const o of culled) o.frustumCulled = true;
          tickers.delete(step);
        }
      };
      tickers.add(step);
      stage.invalidate();
    },
    /** Keep `f` as the framing rule; it runs again whenever the view changes shape. */
    frame(f) {
      refit = f;
      f?.();
    },
    /** Camera distance that keeps a box on screen from this angle. */
    fit: (bounds, shot, margin = 1.04) => fitDistance(camera, bounds, shot.target, shot.azimuth, shot.elevation, margin),
    mood(name, floorY = -14) {
      const m = MOODS[name];
      const u = sky.material.uniforms;
      u.uTop.value.set(m.top);
      u.uHorizon.value.set(m.horizon);
      u.uBottom.value.set(m.bottom);
      u.uGlow.value.set(m.glow);
      u.uStars.value = m.stars;
      scene.fog.color.set(m.fog[0]);
      scene.fog.near = m.fog[1];
      scene.fog.far = m.fog[2];
      key.color.set(m.key);
      rimLight.color.set(m.rim);
      grid.material.uniforms.uColor.value.set(m.rim);
      grid.position.y = floorY;
      dust.material.uniforms.uColor.value.set(m.dust);
      stage.invalidate();
    },
    /** The one movable lamp, and the room's fill light. */
    lamp(color, intensity, x = 0, y = 2, z = 3) {
      core.color.set(color);
      core.intensity = intensity;
      core.position.set(x, y, z);
    },
    fill(v) {
      hemi.intensity = v;
    },
    flash(color, amount = 0.3, fringe = 0) {
      if (stage.calm) return;
      post.uniforms.uFlashColor.value.set(color);
      post.uniforms.uFlash.value = amount;
      post.uniforms.uFringe.value = fringe;
    },
    /** Dim to black and back, to cover a cut between the tower and a room. */
    fade(to, ms) {
      const from = renderer.toneMappingExposure;
      return tween(ms, (k) => {
        renderer.toneMappingExposure = from + (to * 1.1 - from) * k;
      }, { key: "fade" }).done;
    },
    cast,
    /** Where a pointer event meets a plane in the scene. */
    meet: (e, plane) => cast(e).ray.intersectPlane(plane, hit)?.clone() ?? null,
    stats: () => ({ geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, dpr: renderer.getPixelRatio() }),
    dispose() {
      dead = true;
      for (const t of [...running]) t.end();
      tickers.clear();
      canvas.removeEventListener("webglcontextlost", lost);
      rig.dispose();
      stage.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
