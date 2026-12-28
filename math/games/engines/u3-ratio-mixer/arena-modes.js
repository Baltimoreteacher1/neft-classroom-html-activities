// The four stations of the Bio-Resonance Mixer. Each returns { holder, frame(game, env), tick }.
// frame() runs on a move and lays out shapes and words; it answers the box the camera must show.
// tick() poses whatever follows a spring.
import * as THREE from "three";
import { neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";
import { add, group, label, metal, paint, rod, stretch } from "../core/kit3d.js";
import { AMBER, GOLD, gearPair, lamp, mixOf, pipe, tank, TEAL } from "./arena-parts.js";
import * as S from "./render.js";

const many = (count, make) => Array.from({ length: count }, (_, i) => make(i));
const state = (game) => (game.lamp === 1 ? "ok" : game.lamp === 2 ? "no" : "");

export function equivStation(scene, host) {
  const holder = group(scene);
  const gears = gearPair(holder);
  const main = tank(holder, 1.55, 7);
  const vial = tank(holder, 0.62, 2.1, 1);
  const lines = [pipe(holder, TEAL), pipe(holder, AMBER, 4)];
  const valve = group(holder);
  add(valve, new THREE.TorusGeometry(0.42, 0.08, 10, 32), metal(GOLD, { emissive: 0x4a3200 }));
  add(valve, roundedBox(0.85, 0.1, 0.1, 0.04), neon(GOLD, 1.1));

  const gauge = group(holder);
  add(gauge, new THREE.CircleGeometry(1.45, 48, 0, Math.PI), metal(0x111a2e), 0, 0, -0.1);
  add(gauge, new THREE.TorusGeometry(1.2, 0.09, 8, 48, Math.PI * 0.7), metal(0x3c4c74)).rotation.z =
    Math.PI * 0.15;
  add(
    gauge,
    new THREE.TorusGeometry(1.2, 0.1, 8, 12, Math.PI * 0.06),
    neon(0x7bdc8f, 1.3),
  ).rotation.z = Math.PI * 0.47;
  const needle = group(gauge, 0, 0, 0.1);
  add(needle, roundedBox(0.09, 1.12, 0.05, 0.02), neon(GOLD, 1.35), 0, 0.56, 0);
  add(gauge, new THREE.SphereGeometry(0.15, 16, 12), neon(0xe8eefc, 1));

  const tags = [host.tag("per a"), host.tag("per b"), host.tag("target"), host.tag("gauge")];
  let pipesFor = "";

  return {
    holder,
    tags,
    frame(game, { hud, narrow }) {
      const L = game.labels;
      const t2 = game.tier >= 2;
      gears.holder.position.set(narrow ? 0 : -4.7, narrow ? 9.3 : 5, 0);
      gears.cut(game.teethA, game.teethB, narrow ? 6 : 4.8);
      vial.holder.position.set(narrow ? -3.4 : 3.9, narrow ? 1.2 : 4.4, 0);
      vial.set(1, game.target1);
      gauge.position.set(narrow ? 3.4 : 4.1, narrow ? 1.7 : 1.1, 0);
      const { x, y } = gears.holder.position;
      const [ra, rb] = gears.radius;
      const [ca, cb] = gears.centers;
      const key = `${x},${y},${ra},${rb}`;
      if (key !== pipesFor) {
        pipesFor = key;
        // On a tall screen both pipes step outward so neither runs through the big tank.
        const inA = narrow ? 5.6 : 2.5;
        const inB = narrow ? 4.6 : 1.3;
        const ax = narrow ? -2.4 : x + ca;
        const bx = narrow ? 2.4 : x + cb;
        const bend = narrow ? 7.5 : inA;
        lines[0].lay([[x + ca, y - ra, -0.4], [ax, bend, -0.4], [ax, inA, -0.3], [-1.5, inA, 0]]);
        lines[1].lay([[x + cb, y - rb, -0.6], [x + cb, bend, -0.6], [bx, bend, -0.6], [bx, inB, -0.3], [(narrow ? 1 : Math.sign(bx)) * 1.5, inB, 0]]);
        valve.position.set(bx, narrow ? 5.9 : (y - rb + inB) / 2, -0.1);
      }
      tags[0].set(L.perA).show(true);
      tags[0].at.set(x + ca - 0.4, y + ra + 0.75, 0);
      tags[1].set(L.perB).show(true);
      tags[1].at.set(x + cb + 0.4, y - rb - 0.75, 0);
      tags[2].set(L.target).show(true);
      tags[2].at.set(vial.holder.position.x, vial.holder.position.y + 2.55, 0);
      tags[3].set(L.gauge).show(true);
      tags[3].at.set(gauge.position.x, gauge.position.y - 0.6, 0.2);
      hud.card(
        "a",
        "bottom",
        [
          ["a", L.plateA],
          ["b", L.plateB],
        ],
        state(game),
      );
      hud.card("b", "bottom", t2 ? [["hot", L.batch]] : []);
      const rows = game.tier >= 1 ? [...L.rows, ["hot", L.rowTarget]] : [];
      hud.card("c", narrow ? "top" : "right", rows);
      return narrow ? [-4.9, 4.9, -0.6, 11.6] : [-7.3, 5.9, -0.6, 8.2];
    },
    tick(game, value, time, calm) {
      const a = value(S.S_A);
      const b = value(S.S_B);
      main.set((Math.max(0, a) + Math.max(0, b)) / game.cap, mixOf(a, b));
      gears.turn(game.f[S.F_GEAR]);
      needle.rotation.z = -value(S.S_NEEDLE);
      valve.rotation.z = -value(S.S_VALVE) * Math.PI;
      const on = !calm && game.f[S.F_PUMP] > 0;
      for (const line of lines) line.flow(time, on);
    },
  };
}

export function rateStation(scene, host) {
  const holder = group(scene);
  const gears = gearPair(holder, TEAL, 0x5b6f96);
  const main = tank(holder, 1.55, 7);
  const feed = pipe(holder, TEAL);
  const line = group(holder);
  add(line, new THREE.TorusGeometry(1.66, 0.06, 10, 80), neon(GOLD, 1.3)).rotation.x = Math.PI / 2;

  const chart = group(holder);
  const rails = many(2, () => add(chart, rod(0.035), paint(0xa9b6d3)));
  const marks = many(34, () => add(chart, roundedBox(0.06, 0.3, 0.06, 0.02), paint(0xe8eefc)));
  const tops = many(17, () => label(chart, { height: 0.42, aspect: 1.2 }));
  const ends = many(3, () => label(chart, { height: 0.5, aspect: 1.6, color: "#ffd166" }));
  const words = many(2, () => label(chart, { height: 0.42, aspect: 3, color: "#a9b6d3" }));

  const rack = group(holder);
  const slab = new THREE.BoxGeometry(1, 0.085, 0.5);
  const units = new THREE.InstancedMesh(
    slab,
    metal(TEAL, { emissive: TEAL, emissiveIntensity: 0.4 }),
    16 * 24,
  );
  units.frustumCulled = false;
  rack.add(units);
  const shells = many(16, () =>
    add(
      rack,
      new THREE.BoxGeometry(1, 2.4, 0.55),
      new THREE.MeshBasicMaterial({
        color: 0x8fb4dc,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      }),
    ),
  );
  const spot = new THREE.Object3D();

  const tags = [host.tag("rate"), host.tag("log")];
  let span = 6;

  function drawChart(game, narrow) {
    const c = game.q.c;
    const L = game.labels;
    span = narrow ? 8.2 : 6.2;
    chart.position.set(narrow ? -4.3 : -7.3, narrow ? -2.1 : 3.1, 0);
    chart.visible = game.tier >= 1;
    stretch(rails[0], 0, 0, 0, span, 0, 0);
    stretch(rails[1], 0, -0.9, 0, span, -0.9, 0);
    for (let i = 0; i <= 16; i++) {
      const shown = i <= c;
      const x = (span * i) / c;
      for (let row = 0; row < 2; row++) {
        marks[i * 2 + row].visible = shown;
        marks[i * 2 + row].position.set(x, -0.9 * row, 0);
      }
      tops[i].set(shown ? L.cyc[i] : "");
      tops[i].position.set(x, 0.42, 0);
      tops[i].scale.setScalar(Math.min(1, span / c / 0.5));
    }
    const at = [0, span / c, span];
    [L.zero, L.unknown, L.unitsQ].forEach((text, i) => {
      ends[i].set(text);
      ends[i].position.set(at[i], -1.42, 0);
    });
    words[0].set(L.cycWord);
    words[0].position.set(span - 0.6, 1.05, 0);
    words[1].set(L.unitWord);
    words[1].position.set(span - 0.6, -2.05, 0);
  }

  function drawCups(game, narrow) {
    rack.visible = game.tier >= 2;
    const c = game.q.c;
    const width = (narrow ? 8.4 : 6.4) / c;
    rack.position.set(narrow ? -4.2 : -7.4, narrow ? -7.2 : -0.2, narrow ? 0 : 0.4);
    let n = 0;
    for (let i = 0; i < 16; i++) {
      shells[i].visible = i < c;
      if (i >= c) continue;
      const x = (i + 0.5) * width;
      shells[i].position.set(x, 1.2, 0);
      shells[i].scale.x = width * 0.86;
      // game.cups counts quarter units; four slabs make one unit, with a gap between units.
      for (let k = 0; k < game.cups[i]; k++) {
        spot.position.set(x, 0.05 + k * 0.09 + ((k / 4) | 0) * 0.04, 0);
        spot.scale.set(width * 0.72, 1, 1);
        spot.updateMatrix();
        units.setMatrixAt(n++, spot.matrix);
      }
    }
    units.count = n;
    units.instanceMatrix.needsUpdate = true;
  }

  return {
    holder,
    tags,
    frame(game, { hud, narrow }) {
      const L = game.labels;
      main.holder.position.set(narrow ? 1.6 : 2.6, 0, 0);
      const tx = main.holder.position.x;
      gears.holder.position.set(narrow ? -2.8 : -4.6, 5.8, 0);
      gears.cut(12, 12, 4.4);
      feed.lay([
        [gears.holder.position.x, 5.8, -0.6],
        [gears.holder.position.x, 7.7, -0.6],
        [tx, 7.7, -0.3],
        [tx, 7.1, 0],
      ]);
      line.position.set(tx, main.height * (game.q.q / game.cap), 0);
      tags[0].set(L.rate).show(true);
      tags[0].at.set(gears.holder.position.x, 4.1, 0.3);
      tags[1].set(L.log).show(true);
      tags[1].at.set(tx + (narrow ? 2.5 : -2.4), line.position.y, 0);
      drawChart(game, narrow);
      drawCups(game, narrow);
      hud.card("a", "top", [
        ["head", L.log],
        ["hot", L.logLine],
      ]);
      hud.card("b", "bottom", [L.made], state(game));
      hud.card("c", "bottom", []);
      const low = narrow ? (game.tier >= 2 ? -7.4 : game.tier >= 1 ? -3.8 : -0.6) : -0.6;
      return narrow ? [-4.7, 4.7, low, 8.4] : [-7.8, 4.6, low, 8.4];
    },
    tick(game, value, time, calm) {
      main.set(value(S.S_OUT) / game.cap, 72);
      gears.turn(game.f[S.F_GEAR]);
      feed.flow(time, !calm && game.f[S.F_PUMP] > 0);
    },
  };
}

export function compareStation(scene, host) {
  const holder = group(scene);
  const mixers = many(2, (i) => {
    const node = group(holder);
    const gears = gearPair(node);
    gears.holder.position.y = 7.9;
    const glassTank = tank(node, 1.25, 5.8);
    const frame = group(node);
    for (const y of [-0.32, 6.05])
      add(
        frame,
        new THREE.TorusGeometry(1.62, 0.085, 10, 64),
        neon(GOLD, 1.3),
        0,
        y,
        0,
      ).rotation.x = Math.PI / 2;
    add(node, rod(0.1), metal(0x3c4c74), 0, 6.45, -0.6).scale.y = 1.6;
    return {
      node,
      gears,
      tank: glassTank,
      frame,
      name: host.tag(`mixer m${i}`),
      proof: host.tag("proof"),
    };
  });
  const bulb = lamp(holder, 0.36);

  return {
    holder,
    tags: mixers.flatMap((m) => [m.name, m.proof]),
    frame(game, { hud, narrow }) {
      const { q, labels: L } = game;
      const off = narrow ? 2.25 : 3.1;
      mixers.forEach((m, i) => {
        const x = i ? off : -off;
        m.node.position.x = x;
        m.gears.cut((i ? q.a2 : q.a1) * 4, (i ? q.b2 : q.b1) * 4, narrow ? 3.9 : 4.8);
        m.frame.visible = game.pick === i + 1;
        m.name.set(i ? L.m2 : L.m1).show(true);
        m.name.at.set(x, 6.55, 1.2);
        const proof = i ? L.proof2 : L.proof1;
        m.proof.set(proof).show(Boolean(proof));
        // Side by side the two proofs collide on a phone, so they are stacked there.
        m.proof.at.set(x, narrow && !i ? -0.2 : -1, 1.5);
        const lines = [];
        if (game.tier >= 1) lines.push(...(i ? L.rows2 : L.rows1));
        if (game.tier >= 2) lines.push(["hot", i ? L.b2 : L.b1]);
        hud.card(i ? "b" : "a", narrow ? "bottom" : i ? "right" : "left", lines);
      });
      bulb.set(game.lamp);
      bulb.position.set(0, 3, 0);
      hud.card(
        "c",
        "top",
        [
          ["head", L.commonTitle],
          ["a", L.common],
        ],
        state(game),
      );
      const x = off + (narrow ? 2.1 : 2.6);
      return [-x, x, narrow ? -1.7 : -1.2, 9.8];
    },
    tick(game, value) {
      mixers.forEach((m, i) => {
        const a = value(i ? S.S_A2 : S.S_A);
        const b = value(i ? S.S_B2 : S.S_B);
        m.tank.set((Math.max(0, a) + Math.max(0, b)) / game.cap, mixOf(a, b));
        m.gears.turn(game.f[S.F_GEAR]);
      });
    },
  };
}

export function convertStation(scene, host) {
  const holder = group(scene);
  const gears = gearPair(holder);
  const screen = group(holder);
  add(screen, roundedBox(5.4, 3, 0.4, 0.18), metal(0x1b2644));
  add(screen, roundedBox(5, 2.6, 0.1, 0.12), paint(0x07101f), 0, 0, 0.2);
  const title = label(screen, { height: 0.55, aspect: 8, color: "#a9b6d3" });
  title.position.set(0, 0.85, 0.27);
  const readout = label(screen, { height: 1.15, aspect: 4 });
  readout.position.set(0, -0.2, 0.27);
  const bulb = lamp(screen, 0.24);
  bulb.position.set(2.45, 1.45, 0.3);
  const arrow = add(screen, new THREE.ConeGeometry(0.42, 0.75, 3), neon(0xf2b45a, 1.4), 3.25, 0, 0);
  const counter = group(screen, -1.7, -2.3, 0);
  add(counter, new THREE.TorusGeometry(0.62, 0.09, 10, 40), metal(0x5b6f96));
  for (let i = 0; i < 4; i++)
    add(counter, roundedBox(1.2, 0.09, 0.09, 0.03), metal(0x8697bd)).rotation.z = (i * Math.PI) / 4;
  const tags = [host.tag("in")];

  return {
    holder,
    tags,
    frame(game, { hud, narrow }) {
      const L = game.labels;
      gears.holder.position.set(narrow ? 0 : -4, narrow ? 7.6 : 4, 0);
      gears.cut(24, 11, narrow ? 6.6 : 6);
      screen.position.set(narrow ? 0 : 3.4, narrow ? 2.4 : 4.3, 0);
      title.set(L.outTitle);
      readout.set(L.outPlate);
      bulb.set(game.lamp);
      arrow.visible = game.arrow !== 0;
      arrow.rotation.z = game.arrow > 0 ? 0 : Math.PI;
      tags[0].set(`${L.inTitle}: ${L.inPlate}`).show(true);
      tags[0].at.set(gears.holder.position.x, narrow ? 5.3 : 0.9, 0.3);
      hud.card("a", "top", [["hot", L.fact]]);
      const rows = game.tier >= 1 ? [...L.rows, ["hot", L.rowTarget]] : [];
      hud.card("b", narrow ? "bottom" : "right", rows, state(game));
      hud.card(
        "c",
        "bottom",
        game.tier >= 2
          ? [
              ["a", L.feedIn],
              ["b", L.feedOut],
            ]
          : [],
      );
      return narrow ? [-3.6, 3.9, -0.8, 10.4] : [-7.2, 7, 0.2, 7.6];
    },
    tick(game, value) {
      gears.turn(game.f[S.F_GEAR]);
      counter.rotation.z = -value(S.S_OUT);
    },
  };
}
