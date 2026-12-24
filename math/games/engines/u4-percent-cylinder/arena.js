// Percent Rocket's 3D view of the game in game.js. It reads state and never writes it.
import * as THREE from "three";
import { createFramer, createStamp } from "../core/kit3d.js";
import { CEILING } from "./game.js";
import { buildWorld, H, setSky, SPREAD } from "./arena-world.js";

const FIRE = [0xff8a3a, 0xfff1b8, 0xf2c15b];
const SMOKE = [0x8fa3c4, 0xdbe7fa];
const PARTY = [0xf2c15b, 0x5fd4d0, 0x7bdc8f, 0xf7f4ec, 0xff7a59];
const LAMP_WAITING = new THREE.Color(0xf2c15b).multiplyScalar(1.4);
const LAMP_DOCKED = new THREE.Color(0x7bdc8f).multiplyScalar(1.8);
const TAG_X = SPREAD + 0.9;

export function createArena(host) {
  const { stage, rig, tweens, particles, flash } = host;
  const world = buildWorld(stage);
  const framer = createFramer(host);
  const stamp = createStamp();
  const tags = {
    pct: Array.from({ length: 11 }, () => host.tag("pct")),
    station: host.tag("gold"),
    mark: host.tag("teal"),
    top: host.tag("teal"),
    zero: host.tag("pct"),
    cloud: host.tag("cloud"),
    you: host.tag("you"),
    last: host.tag("last"),
  };
  let game = null;
  let seen = -1;

  const place = (tag, text, x, y) => {
    tag.at.set(x, y, 0);
    tag.set(text).show(Boolean(text));
  };

  /** Words and fixed shapes: everything that changes on a move, not on a frame. */
  function refresh() {
    const { q, mode, labels: L, tier } = game;
    const cal = mode === "calibrate";
    const whole = mode === "whole";
    const at = game.stationAt();
    const shown = game.revealed;
    for (let i = 0; i <= 10; i++) {
      const wanted = tier >= 1 || i % 5 === 0;
      const crowded = shown && Math.abs(i / 10 - at) < 0.055;
      place(tags.pct[i], wanted && !crowded ? L.pct[i] : "", -TAG_X, (H * i) / 10);
    }
    place(tags.station, L.station, -TAG_X, H * at);
    place(tags.zero, L.zero, TAG_X, 0);
    place(tags.mark, L.mark, TAG_X, H * L.markAt);
    place(tags.top, L.top, TAG_X, H);
    // Gold is the question on screen: the liters at the station, or a full tank.
    tags.mark.element.className = `stage-tag ${whole ? "teal" : "gold"}`;
    tags.top.element.className = `stage-tag ${whole ? "gold" : "teal"}`;
    place(tags.cloud, L.cloud, 0, H + 1.45);
    place(tags.you, L.you, 0, H * game.flight[0] + 1.75);
    place(tags.last, L.last, 1.85, H * Math.min(CEILING, Math.max(0, game.lastTry)));

    world.right.visible = world.rightEnds.visible = !cal;
    world.parts.visible = !cal && tier >= 2;
    world.station.visible = shown;
    world.station.position.y = H * at;
    for (let i = 0; i < world.wings.length; i++) world.wings[i].visible = i <= game.solvedAtLevel % 3;
    world.goal.visible = !cal;
    world.goal.position.y = H * at;
    world.test.visible = whole;
    world.test.position.y = H * L.markAt;
    world.zone.visible = q.variant === "estimate";
    if (world.zone.visible) {
      // Within 1 L of the exact part docks, so the zone reaches one liter above and below.
      world.zone.scale.y = (2 * H) / q.N;
      world.zone.position.y = H * at;
    }
    world.ghost.visible = game.phase === 0 && game.lastTry >= 0;
    world.ghost.position.y = H * Math.min(CEILING, Math.max(0, game.lastTry));
    world.clouds.visible = cal;
    world.material.opacity = shown ? 0.07 : 0.34;
    world.lamp.color.copy(game.docked && game.phase === 2 ? LAMP_DOCKED : LAMP_WAITING);
  }

  function frame(snap) {
    framer.fit([-TAG_X - 0.45, TAG_X + 0.45, -1.7, H + 2.1], { elevation: 0.07, margin: 1 }, snap);
  }

  function celebrate() {
    const y = H * game.stationAt();
    particles.burst({ x: 0, y, z: 0.8 }, { colors: PARTY, count: 160, speed: 8, up: 3, life: 1.6, size: 0.22 });
    particles.burst({ x: 0, y, z: 0 }, { colors: [0x7bdc8f, 0xd8ffe4], count: 70, speed: 6, ring: true, gravity: 0 });
    flash(0x9dffc0, 0.4);
    rig.punch(0.9);
    if (stage.calm) return;
    for (const [delay, x] of [
      [0.25, -2.4],
      [0.5, 2.4],
      [0.75, 0],
    ])
      tweens.add({
        key: `firework${x}`,
        duration: delay,
        update: (v) => {
          if (v < 1) return;
          particles.burst({ x, y: y + 1.4, z: 0 }, { colors: PARTY, count: 70, speed: 5, life: 1.2 });
        },
      });
  }

  const react = {
    round() {
      particles.clear();
      seen = -1;
      setSky(world.sky, game.level);
      refresh();
      frame(false);
      framer.enter();
    },
    lang() {
      seen = -1;
    },
    tier() {
      seen = -1;
    },
    pad() {
      seen = -1;
    },
    launch() {
      particles.burst({ x: 0, y: -1, z: 0.6 }, { colors: SMOKE, count: 70, speed: 4, ring: true, gravity: 0, life: 1.1 });
      if (stage.calm) return;
      rig.shake(0.55);
      rig.punch(0.45);
      flash(0xffc27a, 0.18);
    },
    arrive(docked) {
      seen = -1;
      if (docked) return celebrate();
      const y = H * game.flight[0];
      particles.burst({ x: 0, y, z: 0.6 }, { colors: [0xff7a59, 0xf2c15b], count: 45, speed: 3 });
      if (stage.calm) return;
      rig.shake(0.5);
      flash(0xff8a3a, 0.25, 0.4);
    },
  };

  return {
    on(name, engine, data) {
      game = engine;
      react[name]?.(data);
    },
    shot(_width, _height, snap) {
      if (!game?.q) return;
      seen = -1;
      refresh();
      frame(snap);
    },
    watch(engine) {
      return stamp(engine, [
        engine.flight[0],
        engine.phase,
        engine.revealed ? 1 : 0,
        engine.docked ? 1 : 0,
        engine.lastTry,
      ]);
    },
    tick(engine, dt, time, calm) {
      game = engine;
      // A plain number, so an idle frame allocates nothing; events force the rest.
      const mark =
        engine.phase + (engine.revealed ? 4 : 0) + engine.tier * 8 + engine.roundIndex * 64;
      if (mark !== seen) {
        seen = mark;
        refresh();
      }
      const h = engine.flight[0];
      const flying = engine.phase === 1 && !calm;
      const bounce = calm ? 0 : engine.springs.pos[0];
      world.rocket.position.y = H * h;
      world.rocket.scale.set(1 - bounce * 0.5, 1 + bounce, 1 - bounce * 0.5);
      world.rocket.rotation.z = flying ? Math.sin(time * 34) * 0.025 : 0;
      world.flame.visible = flying;
      if (flying) {
        world.flame.scale.set(1 + Math.sin(time * 47) * 0.15, 1 + Math.sin(time * 31) * 0.28, 1);
        particles.burst(
          { x: 0, y: H * h - 1.3, z: 0 },
          { colors: FIRE, count: 8, speed: 1.8, up: -3, gravity: 0, life: 0.75, size: 0.3 },
        );
      }
      if (engine.docked && engine.phase === 2 && !calm) world.ring.rotation.y += dt * 0.7;
    },
  };
}
