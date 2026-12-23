// Pulse Matrix's 3D field: a view of the game in game.js. It reads state and never writes it.
import { ease } from "../../../../shared/arena3d/kit.mjs";
import { createFramer, createHud, createStamp, stretch } from "../core/kit3d.js";
import { buildWorld, SUM_UNIT, SUM_Y, X } from "./arena-world.js";
import { MAX_N } from "./math.js";
import * as S from "./render.js";

const GOLD = [0xffd166, 0xfff1b8, 0x7bdc8f];
const SPARK = [0xb8c7ff, 0xffffff, 0x73e7dc];
const RED = [0xff6b6b, 0xffb45c];
const ORB_Y = 0.36;
const ORB_STEP = 0.68;
const PX = 1 / 55; // the 2D field's pixel offsets (drop-in and band wobble), in world units

export function createArena(host) {
  const { stage, rig, tweens, particles, flash } = host;
  const world = buildWorld(stage);
  const framer = createFramer(host);
  const stamp = createStamp();
  const meanTag = host.tag("mean");
  const shareTag = host.tag("share");
  const landed = new Uint8Array(MAX_N);
  let hud = null;
  let game = null;
  let seen = -1;
  let wave = 1;

  const value = (spring) => (stage.calm ? game.springs.target[spring] : game.springs.pos[spring]);

  function layStrip() {
    const { clamps } = world;
    const { n, tier, misses, work } = game;
    const step = 11 / (n - 1);
    clamps.beads.forEach(({ bead, disc, number, halo }, i) => {
      bead.visible = i < n;
      if (i >= n) return;
      bead.position.x = -5.5 + i * step;
      bead.scale.setScalar(Math.min(1.15, step / 0.95));
      const state = tier >= 2 ? game.bead[i] : 0;
      disc.material = state === 1 ? clamps.crossed : clamps.live;
      number.set(String(work[i]), state === 1 ? "#7f8cab" : "#071022");
      halo.visible = state >= 2;
      halo.material = state === 2 ? clamps.gold : clamps.blue;
    });
    // The split lines sit on the median and quartiles, so they wait for a miss.
    const half = n >> 1;
    const parts = [
      [0, n, 0.85],
      [0, half, 0.65],
      [n - half, half, 0.65],
    ];
    parts.forEach(([start, count, reach], i) => {
      const x = -5.5 + ((2 * start + count - 1) * step) / 2;
      stretch(clamps.splits[i], x, -reach, 0.2, x, reach, 0.2);
      clamps.splits[i].visible = tier >= 2 || misses > 0;
    });
  }

  function refresh(snap) {
    const { mode, tier, n, round, labels: L } = game;
    const { tension, clamps, wedge, posts, tip } = world;
    const clamp = mode === "clamp";
    const tense = mode === "tension";
    wedge.visible = !clamp && !tense;
    posts.visible = clamp;
    tension.holder.visible = tense;
    clamps.holder.visible = clamp;
    tip.material.color.set(tense ? 0x46c2b8 : 0xffd166);
    tip.material.emissive.copy(tip.material.color);
    world.orbs.forEach((orb, i) => {
      orb.visible = i < n;
      orb.material = game.solved ? world.done : world.idle;
    });
    clamps.strip.visible = clamp && tier >= 1;
    if (clamps.strip.visible) layStrip();
    tension.sum.visible = tense && tier >= 2;
    meanTag.set(L.mean).show(tense);
    meanTag.at.set(X(game.mean), 4.95, 0);
    shareTag.set(L.share).show(tense && tier >= 2 && game.stacked >= n);
    shareTag.at.set(X(0) + 1.4, SUM_Y + 0.55, 0.2);
    const pulls = mode === "balance" && tier >= 1;
    hud.card("left", stage.size.width < 560 ? "top" : "left", pulls ? [["a", L.pullL]] : []);
    hud.card("right", stage.size.width < 560 ? "top" : "right", pulls ? [["b", L.pullR]] : []);

    const narrow = stage.size.width < 560;
    let y0 = -2.4;
    let x1 = 6.9;
    // The chutes sit just above the tallest stack this round can show.
    let tallest = 0;
    for (const v of round.values) tallest = Math.max(tallest, round.values.filter((w) => w === v).length);
    world.chutes.position.y = Math.max(5.9, ORB_Y + tallest * ORB_STEP + 1);
    const y1 = world.chutes.position.y + 0.65;
    if (tense) {
      y0 = tier >= 2 ? -5.9 : -4.6;
      tension.gauge.position.set(narrow ? 4.9 : 8.3, narrow ? world.chutes.position.y - 2 : 3.4, -0.2);
      if (!narrow) x1 = 9.6;
    } else if (clamp) {
      y0 = tier >= 1 ? -4.1 : -2.3;
    } else if (round) {
      y0 = tier >= 1 ? -2.9 : -2.3;
    }
    framer.fit(
      [-6.9, x1, y0, y1],
      { elevation: 0.12, inset: hud.insets(stage.size), margin: 1.01 },
      snap,
    );
  }

  /** Where orb i sits, from the same springs the flat field draws with. */
  function place(i, f, cos, sin) {
    const lx = value(S.S_DX + i) - f;
    const ly = ORB_Y + value(S.S_DK + i) * ORB_STEP;
    const orb = world.orbs[i];
    const drop = value(S.S_DROP + i) * PX;
    orb.position.set(X(f) + lx * cos - ly * sin, lx * sin + ly * cos - drop, 0);
    if (!landed[i] && -drop < 0.12) {
      landed[i] = 1;
      particles.burst(orb.position, { colors: SPARK, count: 8, speed: 1.6, up: 1, life: 0.4 });
    }
  }

  function poseTension(f) {
    const { tension } = world;
    const xm = X(game.mean);
    const d = value(S.S_DIAL);
    stretch(tension.mean, xm, -4.2, 0.1, xm, 4.6, -0.3);
    tension.zone.visible = d > 0.01;
    tension.zone.scale.x = Math.max(0.01, 2 * d);
    tension.zone.position.x = xm;
    tension.edges.forEach((edge, i) => {
      edge.visible = tension.zone.visible;
      edge.position.set(xm + (i ? d : -d), 2.3, -0.5);
    });
    tension.bands.forEach(({ drop, band, knob, number }, i) => {
      const shown = i < game.n;
      drop.visible = band.visible = knob.visible = shown;
      number.visible = shown && game.tier >= 1;
      if (!shown) return;
      const v = value(S.S_DX + i);
      const xv = X(v);
      const y = -1.1 - i * 0.34 - value(S.S_BAND + i) * PX;
      const deviation = Math.abs(game.work[i] - game.mean);
      const used = game.tier >= 2 && i < game.stacked;
      const color = used ? tension.faded : tension.colors[Math.min(4, (deviation | 0) >> 1)];
      band.material = knob.material = color;
      stretch(drop, xv, -0.3, 0.3, xv, y, 0.3);
      stretch(band, xv, y, 0.35, xm, y, 0.35);
      band.visible = Math.abs(xv - xm) > 0.02;
      knob.position.set(xv, y, 0.35);
      if (game.tier >= 1) {
        number.set(game.labels.dev[i]);
        number.position.set(Math.max(xv, xm) + 0.5, y, 0.4);
      }
    });
    tension.needle.rotation.z = Math.PI * (1 - Math.min(1, Math.max(0, value(S.S_GAUGE))));
    if (!tension.sum.visible) return;
    const length = value(S.S_SUM) * SUM_UNIT;
    tension.bar.visible = length > 0.01;
    tension.bar.scale.x = Math.max(0.01, length);
    tension.bar.position.set(X(0) + length / 2, SUM_Y, 0);
    tension.gaps.forEach((gap, j) => {
      gap.visible = game.stacked >= game.n && j < game.n - 1;
      gap.position.set(X(0) + (length * (j + 1)) / game.n, SUM_Y, 0);
    });
  }

  function poseClamps() {
    const { clamps } = world;
    [S.S_Q1, S.S_MED, S.S_Q3].forEach(
      (spring, i) => (clamps.jaws[i].position.x = X(value(spring))),
    );
    const grow = Math.min(1, value(S.S_BOX));
    clamps.box.visible = grow > 0.02;
    if (!clamps.box.visible) return;
    const r = game.round;
    const [min, q1, med, q3, max] = [r.min, r.q1, r.med, r.q3, r.max].map(X);
    clamps.box.scale.y = grow;
    clamps.body.scale.x = Math.max(0.01, q3 - q1);
    clamps.body.position.x = (q1 + q3) / 2;
    stretch(clamps.whisker[0], min, 0, 0, q1, 0, 0);
    stretch(clamps.whisker[1], q3, 0, 0, max, 0, 0);
    stretch(clamps.edge[0], q1, 0.4, 0, q3, 0.4, 0);
    stretch(clamps.edge[1], q1, -0.4, 0, q3, -0.4, 0);
    clamps.caps[0].position.x = min;
    clamps.caps[1].position.x = max;
    clamps.sides[0].position.x = q1;
    clamps.sides[1].position.x = q3;
    clamps.middle.position.x = med;
  }

  const react = {
    round() {
      hud ||= createHud(game);
      particles.clear();
      landed.fill(0);
      world.flare.visible = false;
      wave = 1;
      seen = -1;
      refresh(false);
      framer.enter();
    },
    lang() {
      seen = -1;
    },
    fulcrum(torque) {
      const x = torque > 0 ? 6 : -6;
      if (Math.abs(torque) >= 1e-9)
        return particles.burst(
          { x, y: -0.5, z: 0.4 },
          { colors: RED, count: 10, speed: 2.4, up: 1 },
        );
      particles.burst(
        { x: X(game.springs.target[S.S_FULC]), y: -0.9, z: 0.6 },
        { colors: GOLD, count: 40, speed: 3, ring: true, gravity: 0 },
      );
      rig.punch(0.4);
    },
    pair(moved) {
      for (const i of moved)
        particles.burst(world.orbs[i].position, { colors: GOLD, count: 24, speed: 3 });
      rig.punch(0.2);
    },
    band(i) {
      particles.burst(world.tension.bands[i].knob.position, {
        colors: GOLD,
        count: 20,
        speed: 2.5,
      });
    },
    count() {
      rig.punch(0.2);
    },
    solved() {
      flash(0x9dffc0, 0.45);
      rig.punch(1.1);
      for (let i = 0; i < game.n; i++)
        particles.burst(world.orbs[i].position, {
          colors: GOLD,
          count: 26,
          speed: 4,
          up: 3,
          life: 1.3,
        });
      if (stage.calm) return;
      wave = 0;
      tweens.add({ key: "wave", duration: 1.1, curve: ease.linear, update: (v) => (wave = v) });
      world.flare.position.x = game.mode === "clamp" ? 0 : X(game.springs.target[S.S_FULC]);
    },
    miss(result) {
      const x = result.key === "balanceLow" || result.key === "medianTrap" ? 6 : -6;
      particles.burst({ x, y: 0.4, z: 0.4 }, { colors: RED, count: 40, speed: 4, up: 3 });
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
      if (!game || !hud) return;
      seen = -1;
      refresh(snap);
    },
    watch(engine) {
      return stamp(engine, [
        engine.stacked,
        engine.countStep,
        engine.locked ? 1 : 0,
        ...engine.bead,
      ]);
    },
    tick(engine, _dt, time, calm) {
      game = engine;
      const mark = this.watch(engine);
      if (mark !== seen) {
        seen = mark;
        refresh(false);
      }
      const f = value(S.S_FULC);
      const turn = -value(S.S_TILT);
      world.pivot.position.x = X(f);
      world.pivot.rotation.z = turn;
      world.scale.position.x = 6 - f;
      world.wedge.position.x = X(f);
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      for (let i = 0; i < engine.n; i++) {
        place(i, f, cos, sin);
        const pulse =
          calm || wave >= 1 ? 0 : Math.max(0, 1 - Math.abs(wave * (engine.n + 3) - i - 1) / 2);
        world.orbs[i].scale.setScalar(1 + pulse * 0.45);
        world.orbs[i].children[0].rotation.set(1.2, calm ? 0 : time * 1.3 + i, 0);
      }
      world.flare.visible = !calm && wave < 1;
      world.pulls.forEach((pull, i) => {
        const shown = engine.mode === "balance" && engine.tier >= 1 && i < engine.n;
        pull.visible = shown;
        if (!shown) return;
        const d = value(S.S_DX + i) - f;
        const length = Math.abs(d) * 0.13;
        pull.material = d < 0 ? world.left : world.right;
        const x = X(f) + d * cos;
        const y = d * sin - 0.9;
        stretch(pull, x, y, 0.2, x, y - length, 0.2);
      });
      if (engine.mode === "tension") poseTension(f);
      else if (engine.mode === "clamp") poseClamps();
    },
    dispose() {
      hud?.dispose();
    },
  };
}
