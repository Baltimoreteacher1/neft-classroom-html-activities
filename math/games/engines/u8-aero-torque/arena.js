// Aero-Torque's 3D sky: a view of the game in game.js. It reads state and never writes it.
import * as THREE from "three";
import { damp, ease, fitDistance } from "../../../../shared/arena3d/kit.mjs";
import { createCraft } from "./arena-craft.js";
import { createDeck } from "./arena-deck.js";
import { buildSky } from "./arena-sky.js";
import { S_ANGLE } from "./layout.js";

const STYLE = `
.stage-tag.at-can{background:none;border:0;padding:0;color:#04201d;font-weight:900}
.stage-tag.at-plate{font-size:clamp(.85rem,2.2cqw,1.25rem)}
.stage-tag.at-gold{color:#ffd166;border-color:#ffd166}
.stage-tag.at-num{background:none;border:0;padding:0;text-shadow:0 1px 3px #000}
.stage-tag.at-bound{font-size:clamp(.85rem,2.2cqw,1.2rem);background:none;border:0}
.stage-tag.at-ineq{font-size:clamp(1rem,3cqw,1.8rem);color:#ffd166;border-color:#ffd166;padding:2px 16px}
`;

export function createArena(host) {
  const { stage, rig, particles, tweens, flash } = host;
  const engine = document.querySelector("ew-aero-torque");
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(STYLE);
  engine.shadowRoot.adoptedStyleSheets = [...engine.shadowRoot.adoptedStyleSheets, sheet];
  const sky = buildSky(stage);
  const craft = createCraft(host, stage.scene);
  const deck = createDeck(host, stage.scene);
  const target = new THREE.Vector3();
  let station = craft;
  let wide = true;
  let smoke = 0;
  let shake = 0;
  let enter = 1;

  function aim(snap) {
    const box =
      station === craft
        ? new THREE.Box3(new THREE.Vector3(wide ? -8 : -7.9, -4.8, -0.4), new THREE.Vector3(wide ? 8 : 7.9, 4.5, 0.6))
        : new THREE.Box3(new THREE.Vector3(wide ? -9.4 : -8.8, -2.4, -0.4), new THREE.Vector3(wide ? 9.4 : 8.8, 4.6, 0.6));
    box.getCenter(target);
    const elevation = station === craft ? 0.14 : 0.24;
    const distance = fitDistance(stage.camera, box, target, 0, elevation, 1.02);
    rig.shot({ target, distance, azimuth: 0, elevation }, snap);
  }

  const react = {
    round(game) {
      station = game.mode === "eq" ? craft : deck;
      for (const entry of [craft, deck]) {
        entry.group.visible = entry === station;
        if (entry !== station) for (const tag of entry.tags) tag.show(false);
      }
      particles.clear();
      shake = 0;
      aim(stage.calm);
      enter = 1;
      if (stage.calm) return;
      rig.from({ target, distance: rig.goal.distance * 0.75, azimuth: -0.45, elevation: 0.45 });
      enter = 0;
      tweens.add({ key: "enter", duration: 0.9, curve: ease.outBack, update: (v) => (enter = v) });
    },
    move(_game, torque) {
      const tipped = Math.abs(torque) > 1e-9;
      for (const i of [0, 1])
        particles.burst(craft.panAt(i), { count: 20, colors: tipped ? [0xff9f6b, 0x9aa6b8] : [0x46c2b8, 0xffffff], speed: 2.4, up: 1.6, life: 0.7 });
      if (!tipped) return void rig.punch(0.3);
      rig.shake(0.4);
      flash(0xff5a3a, 0.28, 0.6);
    },
    refuse() {
      rig.shake(0.35);
      shake = stage.calm ? 0 : 1;
    },
    solved() {
      craft.flare();
      const points = station === craft ? [craft.panAt(0), craft.panAt(1)] : Array.from({ length: 7 }, (_, i) => deck.probeAt(i * 3));
      for (const point of points)
        particles.burst(point, { count: 36, colors: [0x7bdc8f, 0xffd166, 0xffffff], speed: 4, up: 3.5, life: 1.3, size: 0.2 });
      flash(0x9dffb4, 0.38);
      rig.punch(1);
    },
    miss(game) {
      rig.shake(0.55);
      flash(0xff3a3a, 0.45, 0.8);
      shake = stage.calm ? 0 : 1;
      if (station !== deck) return;
      game.probeState.forEach((state, v) => {
        if (state === -1)
          particles.burst(deck.probeAt(v), { count: 12, colors: [0xff6b6b, 0xffa0a0], speed: 2, up: 2, life: 0.8 });
      });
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
      let mark = game.tier + (game.solved ? 7 : 0) + (game.right ? 13 : 0) + (game.closed ? 17 : 0);
      const mix = (v) => (mark = (mark * 31 + Math.round(v * 16)) % 1000000007);
      for (const v of game.springs.target) mix(v);
      for (const v of game.probeState) mix(v);
      for (const v of [game.lc, game.lw, game.rw]) mix(v);
      for (const text of Object.values(game.labels))
        for (let i = 0; i < text.length; i++) mix(text.charCodeAt(i));
      return mark;
    },

    tick(game, dt, time, calm) {
      const t = calm ? 0 : time;
      sky.drift(t);
      shake = calm ? 0 : damp(shake, 0, 4, dt);
      station.group.position.x = shake * Math.sin(t * 45) * 0.18;
      station.pose(game, dt, t, calm);
      const rise = calm ? 0 : (1 - enter) * -7;
      if (station === craft) station.group.position.y += rise;
      else station.group.position.y = rise;
      // Smoke from the low side's thruster while the craft is pitched.
      if (!calm && station === craft && !game.solved && Math.abs(game.springs.pos[S_ANGLE]) > 0.02 && (smoke += dt) > 0.08) {
        smoke = 0;
        particles.burst(craft.low(game), { count: 3, colors: [0x9aa6b8, 0x6b7280], speed: 0.6, up: 1, gravity: -1.4, life: 1, size: 0.45 });
      }
    },
  };
}
