// The turn: the elevator's number line and the sea's horizon cross at the Zero Stone and become the axes.
import * as THREE from "three";
import { ease } from "../../../../shared/arena3d/kit.mjs";
import { ball, box, C, group, neon, put, ring, wipe } from "./look.mjs";

const UNIT = 1.35;
const REACH = 5;
const mn = (n) => (n < 0 ? `−${-n}` : String(n));

export function playTurn(engine, tower, label, fx, onCaption) {
  const root = new THREE.Group();
  root.position.set(0, 2, 9);
  engine.scene.add(root);
  tower.labels(false);
  const dim = new THREE.MeshBasicMaterial({ color: 0x02060f, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(200, 140), dim);
  veil.position.z = -1.4;
  veil.renderOrder = 2;
  const line = (color) => {
    const mat = neon(color, 2);
    mat.transparent = true; // drawn after the veil
    const g = group(box(2 * REACH * UNIT + 1, 0.12, 0.12, mat));
    for (let n = -REACH; n <= REACH; n++) if (n) g.add(box(0.07, 0.46, 0.12, mat, n * UNIT, 0, 0));
    for (const m of g.children) m.renderOrder = 3;
    return g;
  };
  const yAxis = line(C.gold);
  const xAxis = line(C.cyan);
  yAxis.rotation.z = Math.PI / 2;
  const core = neon(C.gold, 2.4);
  core.transparent = true;
  const stone = group(ball(0.44, core, 0, 0, 0, 0), ring(0.72, 0.025, core, 0, 0, 0, 40));
  stone.position.z = 0.2;
  stone.children.forEach((m) => {
    m.renderOrder = 4;
  });
  const numbers = new THREE.Group();
  const grid = new THREE.Group();
  const faint = new THREE.MeshBasicMaterial({ color: 0x4aa8d8, transparent: true, opacity: 0.35, depthWrite: false });
  for (let n = -REACH; n <= REACH; n++) {
    for (const bar of [box(2 * REACH * UNIT, 0.022, 0.01, faint, 0, n * UNIT, -0.1), box(0.022, 2 * REACH * UNIT, 0.01, faint, n * UNIT, 0, -0.1)]) {
      bar.renderOrder = 3;
      grid.add(bar);
    }
    if (n) numbers.add(put(label(mn(n), { size: 0.66 }), n * UNIT, -0.72, 0.2), put(label(mn(n), { size: 0.66 }), -0.78, n * UNIT, 0.2));
  }
  const names = group(put(label("x", { size: 0.95 }), REACH * UNIT + 1, 0.1, 0.3), put(label("y", { size: 0.95, ring: "#ffc24d" }), 0, REACH * UNIT + 1, 0.3), put(label("(0, 0)", { size: 0.85, ring: "#ffc24d" }), 1.3, 0.8, 0.3));
  root.add(veil, yAxis, xAxis, grid, numbers, names, stone);
  for (const o of [xAxis, grid, numbers, names, stone]) o.visible = false;
  yAxis.scale.x = 0.001;

  const bounds = new THREE.Box3(new THREE.Vector3(-8.4, -6.4, 8.5), new THREE.Vector3(8.4, 10.4, 9.5));
  engine.frame(() => engine.aim(tower.shot(new THREE.Vector3(0, 2, 9), 0, 0.12, bounds, 1), { yaw: 0.25, pitch: 0.1, keep: true }));

  let over = false;
  let running = null;
  const step = async (ms, f) => {
    if (over) return;
    running = engine.tween(ms, f);
    await running.done;
  };
  const stopTick = engine.onTick((t) => {
    stone.rotation.y = t;
  });
  const done = (async () => {
    onCaption(1);
    await step(2400, (k) => {
      yAxis.scale.x = Math.max(0.001, k);
      dim.opacity = 0.86 * k;
    });
    if (!over) onCaption(2);
    xAxis.visible = !over;
    await step(2400, (k) => {
      xAxis.scale.x = Math.max(0.001, k);
      xAxis.position.set(0, -4.5, 0);
      xAxis.rotation.z = -0.5;
    });
    if (!over) onCaption(3);
    await step(3000, (k) => {
      xAxis.position.y = -4.5 * (1 - k);
      xAxis.rotation.z = -0.5 * (1 - k);
      yAxis.rotation.z = Math.PI / 2 + 0.22 * Math.sin(Math.PI * k);
    });
    if (over) return;
    stone.visible = true;
    fx.wave(new THREE.Vector3(0, 2, 9.3), { to: 7, ms: 1100 });
    fx.burst(new THREE.Vector3(0, 2, 9.3), { count: 90, speed: 7 });
    engine.flash(C.gold, 0.4);
    engine.rig.punch(1.2);
    await step(700, (k) => stone.scale.setScalar(0.2 + 0.8 * ease.outBack(k)));
    if (!over) onCaption(4);
    for (const o of [grid, numbers, names]) o.visible = true;
    await step(2600, (k) => grid.scale.setScalar(0.02 + 0.98 * Math.min(1, k * 2)));
  })();
  return {
    done,
    skip() {
      over = true;
      running?.stop();
      yAxis.scale.x = xAxis.scale.x = 1;
      yAxis.rotation.z = Math.PI / 2;
      xAxis.position.set(0, 0, 0);
      xAxis.rotation.z = 0;
      for (const o of [xAxis, grid, numbers, names, stone]) o.visible = true;
      grid.scale.setScalar(1);
      engine.wake();
    },
    dispose() {
      over = true;
      running?.stop();
      stopTick();
      tower.labels(true);
      wipe(root);
    },
  };
}
