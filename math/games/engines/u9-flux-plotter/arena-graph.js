// The graph board: axes, sensor dots, the pen's points and line, tier-2 rise steps, the pen arm and
// the printed tape. It draws what the game plotted and never computes a point of its own.
import * as THREE from "three";
import { neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";
import { add, group, metal } from "./arena-hall.js";
import { HEIGHT, PISTON_X, rise, span } from "./arena-machine.js";
import { X_MAX } from "./math.js";
import { F_YSCALE, I_NPLOT, I_STEPX, I_TBL } from "./render.js";

export const UNIT = 0.6; // world width of one x unit
const OBS = [0xffffff, 0x7bdc8f, 0xff6b6b]; // idle, matched, missed
const TAPE_ROWS = 6;
const column = (a, b) => `${String(a).padStart(4)}  ${String(b).padStart(5)}`;

export function createGraph(host, root) {
  const g = group(root);
  const width = X_MAX * UNIT;
  add(g, roundedBox(width + 0.7, HEIGHT + 0.7, 0.3, 0.14), metal(0x0b1426, { metalness: 0.2, roughness: 0.7 }), width / 2, HEIGHT / 2, -0.17);
  const faint = new THREE.MeshBasicMaterial({ color: 0x2c3e63 });
  const axis = new THREE.MeshBasicMaterial({ color: 0xe8eefc });
  for (let i = 0; i <= X_MAX; i++) {
    add(g, new THREE.BoxGeometry(i ? 0.02 : 0.05, HEIGHT + (i ? 0 : 0.2), 0.02), i ? faint : axis, i * UNIT, HEIGHT / 2, 0.03);
    add(g, new THREE.BoxGeometry(width + (i ? 0 : 0.2), i ? 0.02 : 0.05, 0.02), i ? faint : axis, width / 2, (HEIGHT * i) / X_MAX, 0.03);
  }
  const xs = Array.from({ length: X_MAX + 1 }, () => host.tag("fx-num"));
  const ys = Array.from({ length: 10 }, () => host.tag("fx-num"));
  const titleX = host.tag("fx-axis");
  const titleY = host.tag("fx-axis");
  const delta = host.tag("fx-delta");
  const tape = host.tag("fx-tape");

  const dotShape = new THREE.SphereGeometry(0.13, 16, 12).scale(1, 1, 0.5);
  const ringShape = new THREE.TorusGeometry(0.22, 0.045, 10, 28);
  const rod = new THREE.BoxGeometry(1, 0.07, 0.07);
  const teal = neon(0x46c2b8, 1.2);
  const gold = neon(0xffd166, 1.1);
  const each = (n, make) => Array.from({ length: n }, (_, i) => make(i));
  const dots = each(X_MAX + 1, () => add(g, dotShape, teal));
  const rings = each(X_MAX + 1, () => add(g, ringShape, neon(OBS[0], 1.1)));
  const lines = each(X_MAX, () => add(g, rod, teal));
  const steps = each(X_MAX * 2, () => add(g, rod, gold));
  const armX = add(g, rod, metal(0xa9b6d3));
  const armY = add(g, rod, metal(0xa9b6d3));
  const pen = add(g, new THREE.ConeGeometry(0.17, 0.42, 14), neon(0xffd166, 1.5));
  pen.rotation.x = -Math.PI / 2;
  const born = new Float64Array(X_MAX + 1);
  let wide = true;

  function paper(game) {
    const L = game.labels;
    const out = [];
    if (game.tier >= 1) {
      out.push(L.table, column(L.hx, L.hy));
      for (let r = 0; r < game.s[I_TBL]; r++) out.push(column(L.tblX[r], L.tblY[r]));
      out.push("");
    }
    out.push(L.tape);
    let skip = game.s[I_NPLOT] - TAPE_ROWS;
    for (let i = 0; i <= X_MAX; i++)
      if (game.plotted[i] && skip-- <= 0) out.push(column(L.tapeX[i], L.tapeY[i]));
    return out.join("\n");
  }

  return {
    group: g,
    tags: [...xs, ...ys, titleX, titleY, delta, tape],
    pointAt: (game, x) => ({ x: x * UNIT, y: rise(game, game.plotY[x]), z: 0.3 }),
    sensorAt: (game, x) => ({ x: x * UNIT, y: rise(game, game.obsY[x]), z: 0.3 }),
    place: (w) => (wide = w),
    pose(game, dt, t, calm, runX, pistonY) {
      const L = game.labels;
      const top = Math.round(390 / game.f[F_YSCALE]);
      xs.forEach((tag, i) => {
        tag.at.set(i * UNIT, -0.55, 0);
        tag.set(String(i)).show(true);
      });
      ys.forEach((tag, j) => {
        tag.at.set(-0.36, (HEIGHT * (j + 1)) / 10, 0.1);
        tag.set(String((top * (j + 1)) / 10)).show(true);
      });
      titleX.at.set(width / 2, -1.25, 0);
      titleX.set(L.xAxis).show(true);
      titleY.at.set(1.3, HEIGHT + 0.75, 0);
      titleY.set(L.yAxis).show(true);
      let n = 0;
      let last = -1;
      steps.forEach((step) => (step.visible = false));
      lines.forEach((line) => (line.visible = false));
      for (let i = 0; i <= X_MAX; i++) {
        const sensor = rings[i];
        sensor.visible = game.obsMask[i] === 1;
        if (sensor.visible) {
          const state = game.obsState[i];
          sensor.position.set(i * UNIT, rise(game, game.obsY[i]), 0.07);
          sensor.material.color.set(OBS[state]).multiplyScalar(state ? 1.6 : 1.1);
          sensor.scale.setScalar(1 + (calm ? 0 : state === 2 ? Math.sin(t * 12) * 0.2 : Math.sin(t * 2.5 + i) * 0.07));
        }
        const dot = dots[i];
        const on = game.plotted[i] === 1;
        dot.visible = on;
        born[i] = !on ? 0 : calm ? 1 : Math.min(1, born[i] + dt * 3.5);
        if (!on) continue;
        const y = rise(game, game.plotY[i]);
        dot.position.set(i * UNIT, y, 0.07);
        dot.scale.setScalar(1 + Math.sin(born[i] * Math.PI) * 0.9);
        if (last >= 0) {
          const before = rise(game, game.plotY[last]);
          span(lines[n], last * UNIT, before, i * UNIT, y);
          lines[n].position.z = 0.06;
          if (game.tier >= 2) {
            span(steps[n * 2], last * UNIT, before, i * UNIT, before);
            span(steps[n * 2 + 1], i * UNIT, before, i * UNIT, y);
            steps[n * 2].position.z = steps[n * 2 + 1].position.z = 0.05;
          }
          n++;
        }
        last = i;
      }
      const penX = runX * UNIT;
      span(armX, PISTON_X + 0.3, pistonY, penX, pistonY);
      span(armY, penX, 0, penX, pistonY);
      armX.position.z = armY.position.z = 0.09;
      pen.position.set(penX, pistonY, 0.3); // tip on the grid
      delta.at.set(penX + (penX > width * 0.6 ? -1.6 : 1.6), pistonY + 0.55, 0.5);
      delta.set(L.delta).show(game.tier >= 2 && game.s[I_STEPX] > 0);
      tape.at.set(wide ? 8.7 : 8.5, HEIGHT / 2, 0);
      tape.set(paper(game)).show(true);
    },
  };
}
