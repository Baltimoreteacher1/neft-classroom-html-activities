// The turn: the elevator's number line and the sea's horizon cross at the Zero Stone and become the axes.
import * as THREE from "three";
import { ball, box, brass, C, glass, glow, put, wipe } from "./look.mjs";

const UNIT = 1.35;
const REACH = 5;
const mn = (n) => (n < 0 ? `−${-n}` : String(n));

export function playTurn(engine, building, label, onCaption) {
  const root = new THREE.Group();
  root.position.z = 5;
  engine.scene.add(root);
  engine.frame(null);
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), glass(0x0b2636, 0));
  veil.position.z = -1.2;
  const line = (mat) => {
    const g = new THREE.Group();
    g.add(box(2 * REACH * UNIT + 1, 0.13, 0.13, mat));
    for (let n = -REACH; n <= REACH; n++) if (n) g.add(box(0.08, 0.5, 0.14, mat, n * UNIT, 0, 0));
    return g;
  };
  const yAxis = line(brass());
  const xAxis = line(glow(C.glow));
  yAxis.rotation.z = Math.PI / 2;
  const stone = ball(0.45, glow(C.brass), 0, 0, 0.2);
  const numbers = new THREE.Group();
  const grid = new THREE.Group();
  for (let n = -REACH; n <= REACH; n++) {
    grid.add(box(2 * REACH * UNIT, 0.025, 0.02, glass(0xcfeeea, 0.4), 0, n * UNIT, -0.1), box(0.025, 2 * REACH * UNIT, 0.02, glass(0xcfeeea, 0.4), n * UNIT, 0, -0.1));
    if (n) numbers.add(put(label(mn(n), { size: 0.62 }), n * UNIT, -0.7, 0.2), put(label(mn(n), { size: 0.62 }), -0.75, n * UNIT, 0.2));
  }
  const names = new THREE.Group();
  names.add(put(label("x", { size: 0.9, ring: "#1fa6a2" }), REACH * UNIT + 1, 0.1, 0.3), put(label("y", { size: 0.9, ring: "#f2c15b" }), 0, REACH * UNIT + 1, 0.3), put(label("(0, 0)", { size: 0.8, ring: "#f2c15b" }), 1.25, 0.75, 0.3));
  root.add(veil, yAxis, xAxis, grid, numbers, names, stone);
  for (const o of [xAxis, grid, numbers, names, stone]) o.visible = false;
  yAxis.scale.x = 0.001;

  let over = false;
  const stage = { run: null };
  const step = async (ms, f) => {
    if (over) return;
    stage.run = engine.tween(ms, f);
    await stage.run.done;
  };
  const done = (async () => {
    onCaption(1);
    const z = Math.max(building.back(17, 17), 20) + 5;
    const fly = building.fly({ x: 0, y: 0, z }, 2200);
    await step(2400, (k) => {
      yAxis.scale.x = Math.max(0.001, k);
      veil.material.opacity = 0.62 * k;
    });
    await fly;
    if (!over) onCaption(2);
    xAxis.visible = true;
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
    stone.visible = true;
    await step(700, (k) => stone.scale.setScalar(0.2 + 0.8 * k));
    if (!over) onCaption(4);
    for (const o of [grid, numbers, names]) o.visible = true;
    await step(2600, (k) => grid.scale.setScalar(0.02 + 0.98 * Math.min(1, k * 2)));
  })();
  return {
    done,
    skip() {
      over = true;
      stage.run?.stop();
      grid.scale.setScalar(1);
    },
    dispose() {
      over = true;
      wipe(root);
    },
  };
}
