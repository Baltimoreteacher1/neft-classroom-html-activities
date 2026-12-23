// Circuit Breaker's 3D grid: a view of the game in game.js. It reads state and never writes it.
import { alignStation, colX, divideStation } from "./arena-grid.js";
import { registerStation } from "./arena-register.js";
import { createFramer, createHud, createStamp, dress } from "../core/kit3d.js";
import * as R from "./render.js";

const BUILD = { align: alignStation, divide: divideStation, multiply: registerStation };
const VOLTS = [0xffd166, 0xfff1b8, 0x46c2b8];
const SHORT = [0xff6b6b, 0xffd0a0];

export function createArena(host) {
  const { stage, rig, particles, flash } = host;
  dress(stage, { top: 0x0a0718, horizon: 0x2a1a3e, glow: 0xb0662a, grid: 0xffb14a, floor: -2.6 });
  const stations = {};
  const framer = createFramer(host);
  const stamp = createStamp();
  let hud = null;
  let game = null;
  let station = null;
  let seen = -1;

  const value = (spring) => (stage.calm ? game.springs.target[spring] : game.springs.pos[spring]);

  function choose() {
    stations[game.mode] ||= BUILD[game.mode](stage.scene, host);
    station = stations[game.mode];
    for (const other of Object.values(stations)) {
      other.holder.visible = other === station;
      if (other !== station) for (const tag of other.tags) tag.show(false);
    }
  }

  function refresh(snap) {
    const narrow = stage.size.width < 560;
    const box = station.frame(game, { hud, narrow });
    framer.fit(box, { elevation: 0.13, inset: hud.insets(stage.size), margin: 1.01 }, snap);
  }

  const sparks = (x, y, colors, count = 28, extra = {}) =>
    particles.burst({ x, y, z: 0.7 }, { colors, count, speed: 3.4, up: 2, ...extra });

  const react = {
    round() {
      hud ||= createHud(game);
      particles.clear();
      choose();
      for (const name of ["facts0", "facts1", "facts2", "factors", "reading", "gauge"]) hud.card(name, "top", []);
      seen = -1;
      refresh(false);
      framer.enter();
    },
    lang() {
      seen = -1;
    },
    shift(position) {
      if (position === 0) {
        sparks(colX(R.DEC), 4.3, VOLTS, 46, { ring: true, gravity: 0 });
        rig.punch(0.45);
      } else {
        sparks(colX(R.DEC + position), 3.8, SHORT, 24);
        rig.shake(0.25);
      }
    },
    point(places) {
      sparks(colX(2.5) + 4.8 - places * 1.2, 3.3, VOLTS, 12);
    },
    scale() {
      sparks(0, 5.9, VOLTS, 50);
      rig.punch(0.5);
    },
    divert() {
      sparks(6.1, 5, VOLTS, 44);
      rig.punch(0.35);
    },
    refuse(key) {
      rig.shake(0.5);
      flash(0xff5a3a, 0.35, 0.6);
      if (key === "overdraw") sparks(-6.1, 6, SHORT, 60, { speed: 5 });
    },
    regroup() {
      sparks(0, 0, VOLTS, 30);
      rig.punch(0.25);
    },
    count() {
      sparks(0, -0.3, VOLTS, 14);
    },
    solved() {
      sparks(0, 2.6, VOLTS, 160, { speed: 8, up: 4, life: 1.5, size: 0.2 });
      sparks(colX(R.DEC), 1.4, [0x7bdc8f, 0xd8ffe4], 80, { ring: true, gravity: 0, speed: 7 });
      flash(0xffe2a0, 0.5);
      rig.punch(1.2);
    },
    miss() {
      sparks(colX(R.DEC), 3, SHORT, 44, { speed: 4 });
      rig.shake(0.6);
      flash(0xff3a2a, 0.45, 0.8);
    },
  };

  return {
    on(name, engine, data) {
      game = engine;
      react[name]?.(data);
    },
    shot(_width, _height, snap) {
      if (!station) return;
      seen = -1;
      refresh(snap);
    },
    watch(engine) {
      let trays = 0;
      for (let i = 0; i < engine.tray.length; i++)
        trays = (trays * 31 + engine.tray[i] + engine.need[i] * 7) % 1000003;
      return stamp(engine, [
        trays,
        engine.chips,
        engine.shiftVal,
        engine.cDigit,
        engine.cPlace,
        engine.pointVal,
        engine.lit,
        engine.arc,
        ...engine.wheelVal,
      ]);
    },
    tick(engine, dt, time, calm) {
      game = engine;
      const mark = this.watch(engine);
      if (mark !== seen) {
        seen = mark;
        refresh(false);
      }
      station.tick(engine, value, time, calm, dt);
    },
    dispose() {
      hud?.dispose();
    },
  };
}
