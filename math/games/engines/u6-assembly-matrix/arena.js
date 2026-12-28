// The Assembly Matrix's 3D factory: a view of the game in game.js. It reads state and never writes.
import * as THREE from "three";
import { damp, ease, fitDistance } from "../../../../shared/arena3d/kit.mjs";
import { stageLayer } from "../core/stage3d.js";
import { createPack, createUnpack } from "./arena-belts.js";
import { buildHall, GOLD, GREEN } from "./arena-props.js";
import { createFuse, createPower } from "./arena-stations.js";

const STYLE = `
.am-plate-layer{display:flex;justify-content:center;align-items:flex-start;padding:8px}
.am-plate{margin:0;max-width:100%;padding:5px 14px;border-radius:12px;background:rgba(6,11,26,.86);
  border:1px solid rgba(100,200,255,.45);color:#eef5ff;font-weight:800;font-size:.95rem;text-align:center;
  font-variant-numeric:tabular-nums}
.stage-tag.am-crate{font-size:clamp(.85rem,2.2cqw,1.25rem)}
.stage-tag.am-big{font-size:clamp(.95rem,2.6cqw,1.5rem)}
.stage-tag.am-pod{font-size:clamp(.8rem,2cqw,1.15rem)}
.stage-tag.am-amber{border-color:#f2b45a;color:#ffd9a0}
.stage-tag.am-teal{border-color:#46c2b8;color:#a9f0e8}
.stage-tag.am-gold{border-color:#ffd166;color:#ffe29a}
.stage-tag.am-times{background:none;border:0;color:#ffd166}
.stage-tag.am-list{white-space:pre;text-align:left;border-radius:10px;color:#ffd166}
`;

export function createArena(host) {
  const { stage, rig, tweens, particles, flash } = host;
  const engine = document.querySelector("ew-assembly-matrix");
  const hall = buildHall(stage);
  const modes = {
    unpack: createUnpack(host, stage.scene),
    pack: createPack(host, stage.scene),
    fuse: createFuse(host, stage.scene),
    power: createPower(host, stage.scene),
  };
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(STYLE);
  engine.shadowRoot.adoptedStyleSheets = [...engine.shadowRoot.adoptedStyleSheets, sheet];
  const layer = stageLayer(engine, "am-plate-layer");
  const plate = layer.appendChild(document.createElement("p"));
  plate.className = "am-plate";

  let station = modes.unpack;
  let wide = true;
  let shake = 0;
  const target = new THREE.Vector3();

  function aim(snap) {
    const box = station.frame(wide);
    box.getCenter(target);
    const azimuth = 0;
    const elevation = station === modes.fuse || station === modes.power ? 0.14 : 0.42;
    // Head room for the plate over the field.
    box.max.y += (box.max.y - box.min.y) * 0.07;
    box.getCenter(target);
    const distance = fitDistance(stage.camera, box, target, azimuth, elevation, wide ? 1.04 : 1.02);
    rig.shot({ target, distance, azimuth, elevation }, snap);
  }

  function burst(points, colors, options) {
    for (const at of points) particles.burst(at, { colors, ...options });
  }

  const react = {
    round(game) {
      station = modes[game.mode];
      for (const entry of Object.values(modes)) {
        entry.group.visible = entry === station;
        if (entry !== station) for (const tag of entry.tags) tag.show(false);
      }
      station.round(game);
      shake = 0;
      particles.clear();
      aim(stage.calm);
      if (stage.calm) return;
      rig.from({
        target,
        distance: rig.goal.distance * 0.72,
        azimuth: -0.35,
        elevation: rig.goal.elevation + 0.18,
      });
      station.group.position.y = -3;
      tweens.add({
        key: "enter",
        duration: 0.8,
        curve: ease.outBack,
        update: (v) => (station.group.position.y = -3 * (1 - v)),
      });
    },
    step() {
      rig.punch(0.2);
    },
    fused(_game, i) {
      burst([modes.fuse.podAt(i)], [0x46c2b8, 0xffffff, GOLD], { count: 60, speed: 3.6, up: 1.5 });
      rig.punch(0.6);
    },
    unlike(_game, pair) {
      burst(
        pair.map((i) => modes.fuse.podAt(i)),
        [0xff6b6b, 0xffa0a0],
        { count: 26, speed: 3 },
      );
      rig.shake(0.5);
      flash(0xff3a3a, 0.35, 0.6);
    },
    solved() {
      burst(station.solvedAt(), [GREEN, GOLD, 0xffffff], {
        count: 90,
        speed: 5,
        up: 3.5,
        life: 1.3,
        size: 0.22,
      });
      flash(0x9dffb4, 0.4);
      rig.punch(1.1);
    },
    miss() {
      burst(station.missAt(), [0xff6b6b, 0xff9a3c], { count: 30, speed: 3.4, up: 2 });
      rig.shake(0.55);
      flash(0xff3a3a, 0.5, 0.8);
      shake = stage.calm ? 0 : 1;
    },
  };

  return {
    on(name, game, data) {
      react[name]?.(game, data);
    },

    shot(width, height, snap) {
      wide = width / height > 1.15;
      aim(snap);
    },

    watch(game) {
      const s = game.springs.target;
      let mark = game.tier + (game.solved ? 7 : 0) + game.lang.length;
      const mix = (v) => (mark = (mark * 31 + Math.round(v * 8)) % 1000000007);
      for (let i = 0; i < s.length; i++) mix(s[i]);
      for (let i = 0; i < game.podCount; i++)
        mix(game.alive[i] + game.sel[i] * 2 + game.podCoef[i] * 4);
      for (const v of [game.grouped, game.stacked, game.gVal, game.runState]) mix(v);
      for (const text of Object.values(game.labels))
        for (let i = 0; i < text.length; i++) mix(text.charCodeAt(i));
      return mark;
    },

    tick(game, dt, time, calm) {
      const t = calm ? 0 : time;
      if (plate.textContent !== game.labels.plate) plate.textContent = game.labels.plate;
      hall.spin(t);
      shake = calm ? 0 : damp(shake, 0, 4, dt);
      station.group.position.x = shake * Math.sin(t * 47) * 0.22;
      if (calm) station.group.position.y = 0;
      station.pose(game, dt, t, calm);
    },

    dispose() {
      layer.remove();
    },
  };
}
