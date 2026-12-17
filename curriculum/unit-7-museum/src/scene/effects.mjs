// Moments: a small sparkle for a right answer, a shower when a floor powers up, beams for the endings.
import * as THREE from "three";
import { C, glass, softDot, wipe } from "./look.mjs";

export function createEffects(engine) {
  const dot = softDot();
  const live = new Set();
  function burst(at, { n = 26, spread = 1.8, rise = 1.5, size = 0.4, ms = 900, colors = [C.brass, C.glow, C.white] } = {}) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const dir = [];
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = spread * (0.4 + 0.6 * Math.random());
      dir.push([Math.cos(a) * r, Math.sin(a) * r * 0.8 + rise * Math.random(), (Math.random() - 0.3) * r * 0.5]);
      c.set(colors[i % colors.length]).toArray(col, i * 3);
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: dot, vertexColors: true, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
    pts.position.copy(at);
    pts.frustumCulled = false;
    engine.scene.add(pts);
    live.add(pts);
    engine.tween(ms, (k) => {
      for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) pos[i * 3 + a] = dir[i][a] * k - (a === 1 ? k * k * 0.9 : 0);
      geo.attributes.position.needsUpdate = true;
      pts.material.opacity = 1 - k * k;
    }, (t) => 1 - (1 - t) ** 3).done.then(() => drop(pts));
  }
  function column(at, height = 30) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, height, 20, 1, true), glass(0xffe9a8, 0.75));
    beam.position.copy(at);
    beam.scale.set(0.05, 1, 0.05);
    engine.scene.add(beam);
    live.add(beam);
    engine.tween(1800, (k) => {
      const w = k < 0.4 ? k / 0.4 : 1;
      beam.scale.set(w, 1, w);
      beam.material.opacity = 0.75 * (k < 0.7 ? 1 : (1 - k) / 0.3);
    }, (t) => t).done.then(() => drop(beam));
  }
  function drop(o) {
    if (!live.delete(o)) return;
    o.geometry.dispose();
    o.material.dispose();
    o.removeFromParent();
    engine.wake();
  }
  return {
    burst, column,
    dispose() {
      for (const o of [...live]) wipe(o);
      live.clear();
      dot.dispose();
    },
  };
}
