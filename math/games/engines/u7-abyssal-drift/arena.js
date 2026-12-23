// Abyssal Drift's 3D ocean: a view of the game in game.js. It reads state and never writes it.
import * as THREE from "three";
import { damp, ease, fitDistance, neon } from "../../../../shared/arena3d/kit.mjs";
import { createModes, createProjections } from "./arena-modes.js";
import { createPanel } from "./arena-panel.js";
import { add, buildSea } from "./arena-sea.js";
import { F_PING, I_PINGOK, I_PINGON, M_HULL, S_X, S_Y } from "./render.js";

const STYLE = `
.stage-tag.ad-title{color:#46c2b8;border-color:#46c2b8}
.stage-tag.ad-num{background:none;border:0;padding:0}
.stage-tag.ad-gold{color:#ffd166;border-color:#ffd166}
.stage-tag.ad-teal{color:#8ff0e6;border-color:#46c2b8}
.stage-tag.ad-green{color:#a8efb6;border-color:#7bdc8f}
.stage-tag.ad-orange{color:#ffc39c;border-color:#ff9f6b}
.stage-tag.ad-mark{padding:0 6px}
`;

export function createArena(host) {
  const { stage, rig, particles, tweens, flash } = host;
  const engine = document.querySelector("ew-abyssal-drift");
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(STYLE);
  engine.shadowRoot.adoptedStyleSheets = [...engine.shadowRoot.adoptedStyleSheets, sheet];
  const sea = buildSea(stage);
  const modes = createModes(host, stage.scene);
  const project = createProjections(stage.scene);
  const panel = createPanel(host, stage.scene);
  const rings = [0, 1].map(() => add(stage.scene, new THREE.TorusGeometry(1, 0.035, 8, 64), neon(0x7bdc8f, 1.6), 0, 0, 0.3));
  const target = new THREE.Vector3();
  let station = modes.nav;
  let face = 1;
  let bubble = 0;
  let strain = 0;

  function aim(wide, snap) {
    const box = wide
      ? new THREE.Box3(new THREE.Vector3(-11.2, -11.4, 0), new THREE.Vector3(20.2, 11.2, 0.5))
      : new THREE.Box3(new THREE.Vector3(-11, -22.6, 0), new THREE.Vector3(11, 11.4, 0.5));
    box.getCenter(target);
    const distance = fitDistance(stage.camera, box, target, 0, 0.12, 1);
    rig.shot({ target, distance, azimuth: 0, elevation: 0.12 }, snap);
    panel.group.position.set(wide ? 15.3 : 0, wide ? 0 : -17, 0);
    panel.group.scale.setScalar(wide ? 1 : 0.96);
    sea.frame(wide);
  }

  const here = () => ({ x: sea.sub.position.x, y: sea.sub.position.y, z: 0.6 });

  const react = {
    round(game) {
      station = modes[game.mode];
      for (const entry of Object.values(modes)) {
        entry.group.visible = entry === station;
        if (entry !== station) for (const tag of entry.tags) tag.show(false);
      }
      particles.clear();
      face = 1;
      sea.sub.position.set(game.springs.target[S_X], game.springs.target[S_Y], 0);
      if (stage.calm) return;
      rig.from({ target, distance: rig.goal.distance * 0.7, azimuth: -0.3, elevation: 0.5 });
      sea.hull.scale.setScalar(0.01);
      tweens.add({ key: "surface", duration: 0.8, delay: 0.2, curve: ease.outBack, update: (v) => sea.hull.scale.setScalar(Math.max(0.01, v)) });
    },
    solved() {
      particles.burst(here(), { count: 130, colors: [0x7bdc8f, 0xffd166, 0xbfe9ff], speed: 6, up: 2, gravity: -1, life: 1.5, size: 0.4 });
      flash(0x7dfff0, 0.35);
      rig.punch(0.9);
    },
    miss() {
      particles.burst(here(), { count: 40, colors: [0xff6b6b, 0xf2b45a, 0xbfe9ff], speed: 3, up: 1.5, gravity: -2, life: 1, size: 0.32 });
      rig.shake(0.55);
      flash(0xff3a3a, 0.4, 0.8);
    },
  };

  function sonar(game, calm) {
    const on = game.s[I_PINGON] === 1;
    const age = calm ? 0.2 : game.f[F_PING];
    rings.forEach((ring, i) => {
      ring.visible = on && (!calm || !i);
      if (!ring.visible) return;
      ring.position.set(sea.sub.position.x, sea.sub.position.y, 0.3);
      ring.scale.setScalar((8 + age * (i ? 60 : 120)) / 22);
      ring.material.color.set(game.s[I_PINGOK] ? 0x7bdc8f : 0xf2b45a).multiplyScalar(1.5 * Math.max(0.15, 1 - age / 1.4));
    });
  }

  function steer(game, dt, t, calm) {
    const { springs } = game;
    const at = calm ? springs.target : springs.pos;
    sea.sub.position.set(at[S_X], at[S_Y], 0);
    const vx = calm ? 0 : springs.vel[S_X];
    const vy = calm ? 0 : springs.vel[S_Y];
    if (Math.abs(vx) > 0.4) face = Math.sign(vx);
    sea.hull.rotation.y = damp(sea.hull.rotation.y, face > 0 ? 0 : Math.PI, 6, dt);
    sea.hull.rotation.z = calm ? 0 : THREE.MathUtils.clamp(vy * 0.03, -0.35, 0.35) * face;
    sea.hull.position.y = calm ? 0 : Math.sin(t * 2) * 0.07;
    sea.prop.rotation.x = t * (6 + Math.hypot(vx, vy) * 3);
    // The lamp only shines under water.
    sea.lamp.visible = at[S_Y] <= 0;
    if (calm) return;
    if (Math.hypot(vx, vy) > 1 && (bubble += dt) > 0.05) {
      bubble = 0;
      particles.burst({ x: at[S_X] - face * 1.3, y: at[S_Y], z: 0 }, { count: 3, colors: [0xbfe9ff, 0x6fd8ff], speed: 0.6, up: 0.8, gravity: -1.6, life: 0.9, size: 0.22 });
    }
    // Strain bubbles off the hull once |d| is large.
    const load = springs.pos[2];
    if (game.m === M_HULL && !game.solved && load > 6.5 && (strain += dt) > 0.3 - load * 0.02) {
      strain = 0;
      particles.burst(here(), { count: 4, colors: [0xff9f6b, 0xffffff], speed: 1.6, up: 1, gravity: -2, life: 0.8, size: 0.2 });
    }
  }

  return {
    on(name, game, data) {
      react[name]?.(game, data);
    },

    shot(width, height, snap) {
      aim(width / height > 1.15, snap);
    },

    watch(game) {
      let mark = game.tier + game.m * 7 + (game.solved ? 31 : 0);
      const mix = (v) => (mark = (mark * 31 + Math.round(v * 8)) % 1000000007);
      for (const v of game.springs.target) mix(v);
      for (const v of game.s) mix(v);
      mix(game.len);
      for (const text of Object.values(game.labels))
        for (let i = 0; i < text.length; i++) mix(text.charCodeAt(i));
      return mark;
    },

    tick(game, dt, time, calm) {
      const t = calm ? 0 : time;
      sea.swell(t);
      sea.grid.visible = game.tier >= 1;
      steer(game, dt, t, calm);
      project(game, calm);
      station.pose(game, dt, t, calm);
      panel.pose(game, calm);
      sonar(game, calm);
    },
  };
}
