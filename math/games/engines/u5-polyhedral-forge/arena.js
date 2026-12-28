// Forge Run's 3D arena: a view of the game in game.js. It reads state and never writes it.
import * as THREE from "three";
import { damp, ease } from "../../../../shared/arena3d/kit.mjs";
import { createCreature, createHero } from "./arena-actors.js";
import { createFigure } from "./arena-solid.js";
import { buildWorld } from "./arena-world.js";
import {
  CRYSTALS,
  CRYSTAL_Y,
  HERO_H,
  HERO_W,
  HOME_X,
  PLATFORMS,
  PX,
  worldX,
  worldY,
} from "./layout.js";
import { figureFor } from "./solids.js";

const GOLD = [0xffd56b, 0xffa02e, 0xfff1b8];
const EMBER = [0xff6a2a, 0xffc04a];
const UP = new THREE.Vector3(0, 1, 0);

export function createArena(host) {
  const { stage, rig, tweens, particles, flash } = host;
  const world = buildWorld(stage);
  const hero = createHero();
  const creature = createCreature();
  stage.scene.add(hero.group, hero.shadow, creature.group);
  const figure = createFigure(host);
  const gateName = host.tag("gate");
  const aim = new THREE.Vector3();
  const from = new THREE.Vector3();
  const centre = new THREE.Vector3(0, 4, 0);
  const at = { x: worldX(HOME_X + HERO_W / 2), y: 0 };
  let gone = 0;
  let gate = 0;
  let trail = 0;
  const intro = { figure: 1, drop: 0 };
  let shake = 0;
  let wide = true;

  const burst = (x, y, colors, options) =>
    particles.burst({ x, y, z: 0.3 }, { colors, ...options });

  function newRound(game) {
    creature.become(game.mode);
    figure.build(figureFor(game.mode, game.question.promptVars), game.tier);
    gateName.set(game.gateText).show(true);
    gateName.at.copy(world.gate.top);
    at.x = worldX(game.heroX + HERO_W / 2);
    at.y = worldY(game.heroY + HERO_H);
    gone = gate = shake = 0;
    particles.clear();
    if (stage.calm) return;
    rig.from({
      target: aim.set(3, 3.4, 0),
      distance: rig.goal.distance * 0.66,
      azimuth: -0.42,
      elevation: 0.34,
    });
    tweens.add({
      key: "figure",
      duration: 0.9,
      delay: 0.25,
      curve: ease.outBack,
      update: (v) => (intro.figure = Math.max(0.001, v)),
    });
    tweens.add({
      key: "drop",
      duration: 0.7,
      delay: 0.35,
      curve: ease.outCubic,
      update: (v) => (intro.drop = 6 * (1 - v)),
    });
    intro.figure = 0.001;
    intro.drop = 6;
    world.ledges.forEach((ledge, i) => {
      const home = worldY(PLATFORMS[i][1]);
      ledge.position.y = home - 4;
      tweens.add({
        key: `ledge${i}`,
        duration: 0.6,
        delay: 0.1 + i * 0.12,
        curve: ease.outBack,
        update: (v) => (ledge.position.y = home - 4 * (1 - v)),
      });
    });
  }

  const react = {
    round: newRound,
    tier: (game) => figure.tier(game.tier),
    lang: (game) => gateName.set(game.gateText),
    jump(game, count) {
      if (count > 1) hero.flip();
      burst(at.x, at.y, [0x9fe8ff, 0xffffff], {
        count: 14,
        speed: 2,
        ring: true,
        gravity: 0,
        life: 0.35,
        size: 0.12,
      });
    },
    gem(_game, i) {
      burst(worldX(CRYSTALS[i]), worldY(CRYSTAL_Y[i]), [world.gems[i].color, 0xffffff], {
        count: 46,
        speed: 3.6,
        up: 2.5,
        life: 0.9,
      });
      rig.punch(0.35);
    },
    hit() {
      hero.hurt();
      rig.shake(0.7);
      flash(0xff3a1f, 0.8, 1);
      burst(at.x, at.y + 0.6, EMBER, { count: 50, speed: 4, up: 2.5 });
    },
    miss(game, result) {
      creature.lunge();
      const wrong = result.key === "wrongAnswer";
      rig.shake(wrong ? 0.6 : 0.25);
      if (!wrong) return;
      flash(0xff3a3a, 0.55, 0.7);
      shake = stage.calm ? 0 : 1;
    },
    solved(game) {
      const x = worldX(game.enemyX);
      figure.prove();
      burst(x, 1, [creature.color, ...GOLD], {
        count: 150,
        speed: 5.5,
        up: 5,
        life: 1.4,
        size: 0.22,
      });
      burst(x, 0.1, GOLD, { count: 70, speed: 6, ring: true, gravity: 0, life: 0.7 });
      particles.burst(figure.centre, { colors: GOLD, count: 90, speed: 4.5, up: 2, life: 1.2 });
      flash(0xffe2a0, 0.6);
      rig.punch(1.2);
    },
  };

  return {
    on(name, game, data) {
      react[name]?.(game, data);
    },

    shot(width, height, snap) {
      wide = width / height > 1.2;
      // A narrow screen shows the whole field small, so the characters are drawn a little larger.
      hero.group.scale.setScalar(wide ? 1 : 1.3);
      creature.group.scale.setScalar(wide ? 1 : 1.25);
      const tan = Math.tan(THREE.MathUtils.degToRad(stage.camera.fov) / 2);
      const halfWidth = wide ? 10.4 : 10.15;
      const distance = Math.max(halfWidth / (tan * (width / height)), 5.6 / tan);
      centre.set(0, wide ? 3.85 : -3.4 + distance * tan, 0);
      figure.layout(
        wide
          ? { x: -1.4, y: 5.1, z: -2, width: 8.6, height: 4.5 }
          : { x: 0, y: centre.y + 2.7, z: -1, width: 17, height: 9.5 },
      );
      rig.shot({ target: centre, distance, azimuth: 0, elevation: 0.11 }, snap);
    },

    watch(game) {
      let mark =
        game.heroX * 7 +
        game.heroY * 1013 +
        game.health * 3 +
        game.gems * 11 +
        game.selectedAnswer * 5;
      mark += game.fireballActive ? game.fireballX * 131 : 0;
      return mark + (game.boltTimer > 0 ? 1e7 : 0);
    },

    tick(game, dt, time, calm) {
      const t = calm ? 0 : time;
      const tx = worldX(game.heroX + HERO_W / 2);
      const ty = worldY(game.heroY + HERO_H);
      const jumpedFar = Math.abs(tx - at.x) > 2.5;
      const before = at.x;
      at.x = jumpedFar ? tx : damp(at.x, tx, 28, dt);
      at.y = jumpedFar ? ty : damp(at.y, ty, 34, dt);
      hero.group.position.set(at.x, at.y, 0);
      const speed = jumpedFar || calm ? 0 : (at.x - before) / Math.max(dt, 1 / 240);
      const casting = game.boltTimer > 0 || game.solved;
      hero.pose(dt, t, calm, {
        speed,
        air: !game.grounded,
        charged: game.selectedAnswer >= 0 && !game.solved,
        casting,
      });
      // A soft shadow on whatever is underfoot, so height and landing spots read clearly.
      const under = PLATFORMS.reduce(
        (best, [x, y, w]) =>
          game.heroX + HERO_W > x && game.heroX < x + w && worldY(y) <= ty + 0.05
            ? Math.max(best, worldY(y))
            : best,
        0,
      );
      hero.shadow.position.set(at.x, under + 0.015, 0);
      hero.shadow.scale.setScalar(Math.max(0.35, 1 - (at.y - under) * 0.16));

      gone = damp(gone, game.solved ? 1 : 0, 3.2, dt);
      gate = damp(gate, game.solved ? 1 : 0, 2.4, dt);
      shake = calm ? 0 : damp(shake, 0, 4, dt);
      creature.group.position.set(worldX(game.enemyX), 0, 1.15);
      creature.pose(dt, t, calm, gone, calm ? 0 : intro.drop);
      world.gate.open(gate);
      figure.pose(dt, t, calm, { enter: calm ? 1 : intro.figure, shake });

      world.gems.forEach(({ group, gem, halo }, i) => {
        group.visible = !game.gemTaken[i];
        group.position.y = worldY(CRYSTAL_Y[i]) + Math.sin(t * 2.4 + i) * 0.09;
        gem.rotation.y = t * 2;
        halo.rotation.set(1.2, t * 1.4 + i, 0);
      });
      world.gears.forEach(({ gear, rate }) => (gear.rotation.y = t * 0.12 * rate));

      const fire = world.fireball;
      fire.visible = game.fireballActive;
      if (fire.visible) {
        fire.position.set(worldX(game.fireballX), worldY(game.fireballY), 0);
        world.shell.rotation.set(t * 7, t * 9, 0);
        if (!calm && (trail += dt) > 0.03) {
          trail = 0;
          burst(fire.position.x + 0.2, fire.position.y, EMBER, {
            count: 3,
            speed: 0.5,
            up: 0.6,
            gravity: -0.5,
            life: 0.45,
            size: 0.2,
          });
        }
      }
      const { bolt } = world;
      bolt.visible = game.boltTimer > 0;
      if (bolt.visible) {
        from.set(at.x + 0.55, at.y + 0.85, 0.3);
        aim.set(worldX(game.enemyX) - 25 / PX, 1.1, 0).sub(from);
        bolt.scale.set(1 + Math.sin(t * 60) * 0.3, aim.length(), 1);
        bolt.position.copy(from).addScaledVector(aim, 0.5);
        bolt.quaternion.setFromUnitVectors(UP, aim.normalize());
      }
      rig.goal.target.x = calm || !wide ? centre.x : centre.x + at.x * 0.045;
    },
  };
}
