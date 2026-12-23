// Flux Foundry's 3D shop floor: a view of the game in game.js. It reads state and never writes it.
import * as THREE from "three";
import { damp, ease, fitDistance } from "../../../../shared/arena3d/kit.mjs";
import { createGraph, UNIT } from "./arena-graph.js";
import { buildHall, group } from "./arena-hall.js";
import { createMachine, HEIGHT } from "./arena-machine.js";
import { X_MAX } from "./math.js";
import { F_END, F_RUNX, F_YSCALE } from "./render.js";

const STYLE = `
.stage-tag.fx-gear{font-size:clamp(1rem,3cqw,1.9rem);color:#ffd166;background:none;border:0;padding:0}
.stage-tag.fx-name{color:#e8eefc;max-width:min(12em,27cqw);text-align:center;line-height:1.15;white-space:normal;width:max-content}
.stage-tag.fx-collar{color:#ffd166;border-color:#ffd166}
.stage-tag.fx-num{background:none;border:0;padding:0;font-size:clamp(.62rem,1.4cqw,.85rem);text-shadow:0 1px 3px #000}
.stage-tag.fx-axis{background:none;border:0;padding:0;color:#c9d4ee;white-space:nowrap}
.stage-tag.fx-delta{color:#ffd166;border-color:#ffd166}
.stage-tag.fx-tape{white-space:pre;text-align:center;font-family:ui-monospace,Menlo,monospace;font-size:clamp(.68rem,1.6cqw,1rem);line-height:1.3;background:#f3ecd8;color:#3b2f12;border-color:#b9a875;border-radius:8px;padding:6px 10px;min-width:11ch}
`;

export function createArena(host) {
  const { stage, rig, particles, tweens, flash } = host;
  const engine = document.querySelector("ew-flux-plotter");
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(STYLE);
  engine.shadowRoot.adoptedStyleSheets = [...engine.shadowRoot.adoptedStyleSheets, sheet];
  const hall = buildHall(stage);
  const root = group(stage.scene);
  const machine = createMachine(host, root);
  const graph = createGraph(host, root);
  const target = new THREE.Vector3();
  let wide = true;
  let shake = 0;
  let enter = 1;
  machine.place(true);

  function aim(snap) {
    const box = wide
      ? new THREE.Box3(new THREE.Vector3(-6.8, -1.3, -0.4), new THREE.Vector3(10.4, 9, 0.5))
      : new THREE.Box3(new THREE.Vector3(-2.2, -6.8, -0.4), new THREE.Vector3(10.2, 9, 0.5));
    box.getCenter(target);
    const distance = fitDistance(stage.camera, box, target, 0, 0.12, 1.02);
    rig.shot({ target, distance, azimuth: 0, elevation: 0.12 }, snap);
  }

  const burst = (point, colors, count, speed, life = 1) =>
    particles.burst(point, { count, colors, speed, up: speed * 0.8, life, size: 0.18 });

  const react = {
    round() {
      particles.clear();
      shake = 0;
      aim(stage.calm);
      enter = 1;
      if (stage.calm) return;
      rig.from({ target, distance: rig.goal.distance * 0.78, azimuth: -0.4, elevation: 0.4 });
      enter = 0;
      tweens.add({ key: "enter", duration: 0.8, curve: ease.outBack, update: (v) => (enter = v) });
    },
    gear() {
      machine.kick();
      burst(machine.gearAt(), [0x46c2b8, 0xffd166], 22, 2.6, 0.7);
      rig.punch(0.3);
    },
    start() {
      burst(machine.crankAt(), [0xf2b45a, 0xffd166], 18, 2.2, 0.6);
      rig.punch(0.45);
    },
    plot(game, x) {
      const missed = game.obsMask[x] === 1 && game.obsState[x] === 2;
      if (!missed) return burst(graph.pointAt(game, x), [0x46c2b8, 0xffffff], 7, 1.2, 0.5);
      burst(graph.sensorAt(game, x), [0xff6b6b, 0xffd166], 26, 3, 0.8);
      rig.shake(0.2);
    },
    solved(game) {
      machine.kick();
      for (let x = 0; x <= X_MAX; x += 2)
        burst({ x: x * UNIT, y: HEIGHT * 0.5, z: 0.6 }, [0x7bdc8f, 0xffd166, 0xffffff], 22, 4, 1.3);
      burst(machine.headAt(), [0x7bdc8f, 0xffffff], 40, 4.5, 1.2);
      flash(0x9dffb4, 0.36);
      rig.punch(1);
    },
    miss() {
      burst(machine.gearAt(), [0xff6b6b, 0x9aa6b8], 30, 3, 0.9);
      rig.shake(0.55);
      flash(0xff3a3a, 0.45, 0.8);
      shake = stage.calm ? 0 : 1;
    },
  };

  return {
    on(name, game, data) {
      react[name]?.(game, data);
    },

    shot(width, height, snap) {
      wide = width / height > 1.1;
      machine.place(wide);
      graph.place(wide);
      aim(snap);
    },

    watch(game) {
      let mark = game.tier + (game.solved ? 7 : 0) + game.m * 11;
      const mix = (v) => (mark = (mark * 31 + Math.round(v * 16)) % 1000000007);
      for (const v of game.springs.target) mix(v);
      for (const v of [game.f[F_RUNX], game.f[F_END], game.f[F_YSCALE], ...game.s.slice(0, 7)]) mix(v);
      for (let i = 0; i <= X_MAX; i++) mix(game.plotted[i] + 2 * game.obsState[i] + 8 * game.obsMask[i] + game.obsY[i] * 32);
      for (const text of [game.labels.gear, game.labels.inTag, game.labels.collar, game.labels.delta, game.labels.table, game.labels.xAxis, ...game.labels.tblY])
        for (let i = 0; i < text.length; i++) mix(text.charCodeAt(i));
      return mark;
    },

    tick(game, dt, time, calm) {
      const t = calm ? 0 : time;
      hall.turn(t);
      shake = calm ? 0 : damp(shake, 0, 4, dt);
      root.position.set(shake * Math.sin(t * 45) * 0.16, calm ? 0 : (1 - enter) * -6, 0);
      const runX = machine.runX(game, calm);
      const pistonY = machine.pose(game, dt, calm, runX);
      graph.pose(game, dt, t, calm, runX, pistonY);
    },
  };
}
