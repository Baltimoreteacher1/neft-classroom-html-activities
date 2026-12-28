// Moments: sparks and shockwaves for a right answer, columns of light and fireworks when power returns.
import * as THREE from "three";
import { beamMaterial, ease } from "../../../../shared/arena3d/kit.mjs";
import { C, neon, wipe } from "./look.mjs";

const PARTY = [C.gold, C.cyan, C.teal, C.white];

export function createEffects(engine) {
  const live = new Set();
  function run(object, ms, f) {
    engine.scene.add(object);
    live.add(object);
    engine.tween(ms, f, { curve: ease.linear }).done.then(() => {
      if (!live.delete(object)) return;
      wipe(object);
      engine.wake();
    });
  }
  function burst(at, o = {}) {
    engine.particles.burst(at, { count: 60, colors: PARTY, speed: 5, up: 3.5, gravity: 6, life: 1.1, size: 0.3, ...o });
  }
  /** An expanding ring of light; `flat` lies on the floor, otherwise it faces the camera. */
  function wave(at, { color = C.gold, from = 0.2, to = 3, ms = 700, flat = false, delay = 0 } = {}) {
    const material = neon(color, 2.6);
    material.transparent = true;
    material.depthWrite = false;
    material.blending = THREE.AdditiveBlending;
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, flat ? 0.02 : 0.035, 8, 72), material);
    m.position.copy(at);
    if (flat) m.rotation.x = Math.PI / 2;
    else m.quaternion.copy(engine.camera.quaternion);
    const total = ms + delay;
    run(m, total, (k) => {
      const p = Math.max(0, (k * total - delay) / ms);
      m.visible = p > 0;
      m.scale.setScalar(from + (to - from) * ease.outCubic(p));
      material.opacity = 1 - p;
    });
  }
  function column(at, { color = C.gold, height = 34, radius = 0.6, ms = 1800 } = {}) {
    const material = beamMaterial(color, { opacity: 0.9 });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 24, 1, true), material);
    m.position.set(at.x, at.y + height / 2, at.z);
    run(m, ms, (k) => {
      const w = 0.05 + 0.95 * ease.outBack(Math.min(1, k * 3));
      m.scale.set(w, 1, w);
      material.uniforms.uOpacity.value = 0.9 * (k < 0.65 ? 1 : (1 - k) / 0.35);
    });
  }
  return {
    burst, wave, column,
    dispose() {
      for (const o of live) wipe(o);
      live.clear();
    },
  };
}
