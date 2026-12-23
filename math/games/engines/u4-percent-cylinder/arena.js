// Calibration Cylinder's 3D field: a view of the game in game.js. It reads state and never writes it.
import { createFramer, createHud, createStamp } from "../core/kit3d.js";
import { buildWorld, CELL, H, R, setHeight } from "./arena-world.js";
import { S_CAP, S_LEVEL, S_VALVE } from "./render.js";

const GOLD = [0xffd166, 0xfff1b8, 0xffa02e];
const AQUA = [0x46c2b8, 0x8be8de, 0xd5fffb];
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function createArena(host) {
  const { stage, rig, tweens, particles, flash } = host;
  const world = buildWorld(stage);
  const framer = createFramer(host);
  const stamp = createStamp();
  const markTag = host.tag("mark");
  const flaskTag = host.tag("flask");
  const blockTag = host.tag("blocks");
  let hud = null;
  let game = null;
  let seen = -1;

  const value = (spring) => (stage.calm ? game.springs.target[spring] : game.springs.pos[spring]);

  function boardValue(level) {
    const { board } = world;
    const t = (level * 1000 + 0.5) | 0;
    const lit = (t / 10) | 0;
    for (let i = 0; i < 100; i++) board.tiles.setColorAt(i, i < lit ? board.on : board.off);
    board.tiles.instanceColor.needsUpdate = true;
    const sliver = t % 10;
    board.sliver.visible = sliver > 0 && lit < 100;
    const width = (CELL * 0.88 * sliver) / 10;
    board.sliver.scale.x = width || 1;
    board.sliver.position.set(
      ((lit % 10) - 4.5) * CELL - CELL * 0.44 + width / 2,
      (((lit / 10) | 0) - 4.5) * CELL,
      0.01,
    );
  }

  let ruled = Number.NaN;
  function rule(capacity, tier) {
    const c = Math.max(1, capacity);
    const key = c * 4 + tier;
    if (key === ruled) return;
    ruled = key;
    const { ticks, labels } = world.ruler;
    for (let i = 0; i < 16; i++) {
      const u = i * 10;
      const shown = u <= c;
      const y = (H * u) / c;
      setHeight(ticks, i, shown ? y : -50);
      const named = shown && tier >= 1 && (u % 20 === 0 || c < 60);
      labels[i].set(named ? String(u) : "");
      labels[i].position.set(R + 0.72, y, 0.35);
    }
    ticks.instanceMatrix.needsUpdate = true;
  }

  function stack(mesh, count, step, base) {
    mesh.count = count;
    for (let i = 0; i < count; i++) setHeight(mesh, i, base + (i + 0.5) * step);
    mesh.instanceMatrix.needsUpdate = true;
  }

  /** Everything that only changes on a move: shapes, visibility, HUD words and framing. */
  function refresh(snap) {
    const { q, mode, tier, labels: L } = game;
    const { board, tube, ruler, flask, mark, band, rings } = world;
    const cal = mode === "calibrate";
    const whole = mode === "whole";
    rings.visible = tier >= 1;
    ruler.holder.visible = whole;
    flask.holder.visible = whole;
    flask.inside.visible = !game.poured;
    board.holder.visible = cal && tier >= 1;
    mark.visible = !cal;
    band.visible = q.variant === "estimate";
    if (!cal) mark.position.y = (H * q.p) / 100;
    if (band.visible) {
      // Within one unit of the exact part counts, so the band is one unit above and below.
      band.scale.y = (2 * H) / q.N;
      band.position.y = mark.position.y;
    }
    markTag.set(L.pMark).show(!cal);
    markTag.at.set(R * 0.72, mark.position.y + 0.32, R * 0.72);
    flaskTag.set(L.flask).show(whole);
    flaskTag.at.set(-4.7, -0.55, 0.9);

    const blocks = tier >= 2;
    tube.holder.visible = blocks;
    tube.holder.position.x = whole ? 4.4 : 3.3;
    stack(tube.tens, game.b10, H * 0.1, 0);
    stack(tube.ones, game.b1, H * 0.01, game.b10 * H * 0.1);
    blockTag.set(L.blocks).show(blocks);
    blockTag.at.set(tube.holder.position.x, H + 0.6, 0);
    board.holder.position.set(blocks ? 5.6 : 4.2, H / 2, 0);

    const narrow = stage.size.width < 560;
    const side = narrow ? "top" : "left";
    const state = game.lamp === 1 ? "ok" : game.lamp === 2 ? "no" : "";
    hud.card("lens", side, [["head", L.lensTitle], L.lens0, L.lens1, L.lens2]);
    hud.card("plates", narrow ? "top" : "right", [L.plate0, L.plate1, ["head", L.plate2]], state);
    hud.card(
      "legend",
      narrow ? "bottom" : "right",
      blocks
        ? [
            ["hot", L.block10],
            ["hot", L.block1],
          ]
        : [],
    );

    const x0 = whole ? -5.9 : -3.5;
    let x1 = R + 0.6;
    if (whole) x1 = 3.5;
    if (blocks) x1 = tube.holder.position.x + 0.9;
    if (board.holder.visible) x1 = board.holder.position.x + 1.6;
    // A centered cylinder reads best, so both sides get the same room when the screen allows it.
    const half = Math.max(-x0, x1);
    framer.fit(
      narrow ? [x0, x1, -1.75, H + 1.6] : [-half, half, -1.75, H + 1.6],
      { elevation: 0.15, inset: hud.insets(stage.size), margin: 1.02 },
      snap,
    );
  }

  function pour(fraction) {
    if (stage.calm) return;
    particles.burst(
      { x: 0, y: H * clamp01(fraction) + 0.1, z: R * 0.6 },
      { colors: AQUA, count: 36, speed: 3, up: 3 },
    );
    if (fraction <= 1) return;
    for (const side of [-1, 1])
      particles.burst(
        { x: side * R, y: H, z: 0.4 },
        { colors: AQUA, count: 80, speed: 3, up: 1, gravity: 9, life: 1.4 },
      );
    rig.shake(0.4);
  }

  const react = {
    round() {
      hud ||= createHud(game);
      particles.clear();
      world.pulse.visible = false;
      ruled = Number.NaN;
      seen = -1;
      refresh(false);
      framer.enter();
    },
    lang() {
      seen = -1;
    },
    pour,
    block(total) {
      particles.burst(
        { x: world.tube.holder.position.x, y: (H * total) / 100, z: 0.7 },
        { colors: GOLD, count: 18, speed: 2 },
      );
      rig.punch(0.2);
    },
    solved() {
      const top = H * clamp01(game.springs.target[S_LEVEL]);
      particles.burst(
        { x: 0, y: top + 0.3, z: R * 0.8 },
        { colors: GOLD, count: 150, speed: 6, up: 4, life: 1.5, size: 0.2 },
      );
      particles.burst(
        { x: 0, y: top, z: 0 },
        { colors: [0x7bdc8f, 0xd8ffe4], count: 80, speed: 5, ring: true, gravity: 0 },
      );
      flash(0x9dffc0, 0.45);
      rig.punch(1.1);
      if (stage.calm) return;
      tweens.add({
        key: "pulse",
        duration: 1.1,
        update: (v) => {
          world.pulse.visible = v < 1;
          world.pulse.scale.y = Math.max(0.01, v * H);
          world.pulse.position.y = (v * H) / 2;
        },
      });
    },
    miss() {
      rig.shake(0.55);
      flash(0xff8a3a, 0.4, 0.6);
      particles.burst(
        { x: 0, y: H * clamp01(game.springs.target[S_LEVEL]), z: R },
        { colors: [0xff6b6b, 0xffb45c], count: 40, speed: 3 },
      );
    },
  };

  return {
    on(name, engine, data) {
      game = engine;
      react[name]?.(data);
    },
    shot(_width, _height, snap) {
      if (!game || !hud) return;
      seen = -1;
      refresh(snap);
    },
    watch(engine) {
      return stamp(engine, [
        engine.lamp,
        engine.poured ? 1 : 0,
        engine.b10,
        engine.b1,
        engine.stKey.length,
      ]);
    },
    tick(engine, _dt, time, calm) {
      game = engine;
      const mark = this.watch(engine);
      const changed = mark !== seen;
      if (changed) {
        seen = mark;
        refresh(false);
      }
      const lv = clamp01(value(S_LEVEL));
      world.fluid.visible = world.surface.visible = lv > 0.0005;
      world.fluid.scale.y = Math.max(0.001, H * lv);
      world.surface.position.y = H * lv;
      const rising = calm ? 0 : clamp01(game.springs.target[S_LEVEL]) - lv;
      world.stream.visible = rising > 0.012;
      if (world.stream.visible) {
        const length = H + 0.7 - H * lv;
        world.stream.scale.set(1 + Math.sin(time * 40) * 0.18, length, 1);
        world.stream.position.y = H * lv + length / 2;
      }
      world.wheel.rotation.z = -value(S_VALVE);
      if (engine.mode === "whole") rule(value(S_CAP), engine.tier);
      if (engine.mode === "calibrate" && engine.tier >= 1) boardValue(lv);
    },
    dispose() {
      hud?.dispose();
    },
  };
}
