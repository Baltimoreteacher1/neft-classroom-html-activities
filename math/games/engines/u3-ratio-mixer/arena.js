// The Bio-Resonance Mixer's 3D lab: a view of the game in game.js. It reads state, never writes it.
import { createFramer, createHud, createStamp, dress } from "../core/kit3d.js";
import { compareStation, convertStation, equivStation, rateStation } from "./arena-modes.js";
import { AMBER, GOLD, TEAL } from "./arena-parts.js";

const BUILD = {
  equiv: equivStation,
  rate: rateStation,
  compare: compareStation,
  convert: convertStation,
};
const PARTY = [0xffd166, 0xfff1b8, 0x7bdc8f];

export function createArena(host) {
  const { stage, rig, particles, flash } = host;
  dress(stage, { top: 0x04101a, horizon: 0x173a3a, glow: 0x2fbf8f, grid: 0x2fd3c4, floor: -6.6 });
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
    const [x0, x1, y0, y1] = station.frame(game, { hud, narrow });
    framer.fit([x0, x1, y0, y1], { elevation: 0.13, inset: hud.insets(stage.size) }, snap);
  }

  /** Roughly where the station's action is, for sparks. */
  const spot = (y = 4) => ({
    x: game.mode === "rate" ? 2.6 : game.mode === "convert" ? 3 : 0,
    y,
    z: 1.6,
  });
  const puff = (colors, count = 30) => particles.burst(spot(), { colors, count, speed: 3, up: 2 });

  const react = {
    round() {
      hud ||= createHud(game);
      particles.clear();
      choose();
      // Cards are per station, so the last round's words must not linger.
      for (const name of ["a", "b", "c"]) hud.card(name, "top", []);
      seen = -1;
      refresh(false);
      framer.enter();
    },
    lang() {
      seen = -1;
    },
    pick() {
      rig.punch(0.35);
    },
    batch() {
      puff([TEAL, AMBER], 36);
      rig.punch(0.25);
    },
    deal() {
      rig.punch(0.2);
    },
    feed() {
      puff([TEAL, GOLD], 24);
    },
    run() {
      rig.punch(0.6);
    },
    solved() {
      particles.burst(spot(5), {
        colors: PARTY,
        count: 160,
        speed: 7,
        up: 4,
        life: 1.5,
        size: 0.2,
      });
      particles.burst(spot(1), { colors: PARTY, count: 70, speed: 6, ring: true, gravity: 0 });
      flash(0x9dffc0, 0.45);
      rig.punch(1.1);
    },
    miss() {
      particles.burst(spot(6), { colors: [0xff6b6b, 0xffb45c], count: 46, speed: 4, up: 2 });
      rig.shake(0.55);
      flash(0xff6a3a, 0.4, 0.6);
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
      const cups = engine.cups.reduce((sum, n, i) => sum + n * (i + 1), 0);
      return stamp(engine, [
        engine.lamp,
        engine.pick,
        engine.arrow,
        engine.batches,
        engine.batches1,
        engine.batches2,
        engine.fed,
        engine.left4,
        cups,
      ]);
    },
    tick(engine, _dt, time, calm) {
      game = engine;
      const mark = this.watch(engine);
      if (mark !== seen) {
        seen = mark;
        refresh(false);
      }
      station.tick(engine, value, time, calm);
    },
    dispose() {
      hud?.dispose();
    },
  };
}
