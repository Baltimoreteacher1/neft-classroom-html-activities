// Kinetic Slicer's 3D cutting bay: a view of the game in game.js. It reads state and never writes.
// Every length along x is (ruler units) x one world scale, so the cut drawn is the cut computed.
import * as THREE from "three";
import { damp, ease, fitDistance, neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";
import { stageLayer } from "../core/stage3d.js";
import { add, buildBay, metal } from "./arena-bay.js";
import {
  AP,
  CONSUMED,
  CUT,
  DROP,
  LEN,
  MAXP,
  PPU,
  RUL_W,
  S_GLOW,
  S_HEAD,
  S_VERN,
  TARGET,
} from "./slots.js";

const X0 = -7;
const SPAN = 14; // world length of the ruler
const UNITS_MAX = 256;
const PAVE_TILES = 60;
const TEAL = new THREE.Color(0x46c2b8);
const MINT = new THREE.Color(0x7bdc8f);
const AMBER = new THREE.Color(0xf2b45a);
const GREY = new THREE.Color(0x8d99ad);

const STYLE = `
.ks-plates{display:flex;flex-wrap:wrap;justify-content:center;align-content:flex-start;gap:6px;padding:8px}
.ks-plates p{margin:0;padding:4px 12px;border-radius:10px;background:rgba(8,8,24,.88);color:#eef5ff;
  border:1px solid rgba(255,120,170,.4);font-weight:800;font-size:.9rem;font-variant-numeric:tabular-nums}
.ks-plates p:empty{display:none}
.ks-plates .ks-ap{color:#ffd166}
.ks-plates .ks-program{color:#7fe8dc}
.stage-tag.ks-num{background:none;border:0;padding:0 2px}
.stage-tag.ks-gauge{border-color:#f2b45a;color:#ffd9a0}
`;

export function createArena(host) {
  const { stage, rig, particles, tweens, flash } = host;
  const engine = document.querySelector("ew-kinetic-slicer");
  const bay = buildBay(stage);
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(STYLE);
  engine.shadowRoot.adoptedStyleSheets = [...engine.shadowRoot.adoptedStyleSheets, sheet];
  const layer = stageLayer(engine, "ks-plates");
  const plates = ["ribbon", "ap", "program", "cut"].map((name) => {
    const plate = layer.appendChild(document.createElement("p"));
    plate.className = `ks-${name}`;
    return { name, plate };
  });

  const world = new THREE.Group();
  stage.scene.add(world);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const instanced = (count, geometry, material) => {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    mesh.count = 0;
    world.add(mesh);
    return mesh;
  };
  const copper = metal(0xc9864a, { emissive: 0x3a1a06, roughness: 0.3 });
  const ribbon = add(world, box, copper);
  const shine = add(world, box, metal(0xf0b477, { emissive: 0x4a2608 }));
  const seams = instanced(8, box, metal(0x3d2412));
  const ruler = add(world, box, metal(0xa9b6d3));
  const ticks = instanced(16, box, neon(0xdfe8ff, 1));
  const units = instanced(UNITS_MAX, box, neon(0x9ad9ff, 1));
  const marks = instanced(96, box, neon(0xffd166, 1.3));
  const paving = instanced(PAVE_TILES, box, metal(0xffffff, { emissive: 0x0c3a34 }));
  const pieces = instanced(MAXP, roundedBox(1, 1, 1, 0.08, 2), metal(0xffffff, { roughness: 0.3 }));
  const caliper = [0, 1, 2].map(() => add(world, box, neon(0xffd166, 1.4)));
  const gauge = add(world, roundedBox(5.6, 0.8, 0.5, 0.1), metal(0x131a33));
  const fill = add(world, box, metal(0xf2b45a, { emissive: 0xf2b45a, emissiveIntensity: 0.4 }));
  const gaugeTicks = instanced(25, box, neon(0x8ea4d0, 1));

  const numbers = Array.from({ length: 7 }, () => host.tag("ks-num"));
  const vernierTag = host.tag("ks-gauge");
  const pavedTag = host.tag();

  const place = new THREE.Matrix4();
  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  const none = new THREE.Quaternion();
  const put = (mesh, i, x, y, z, w, h, d) =>
    mesh.setMatrixAt(i, place.compose(at.set(x, y, z), none, size.set(w, h, d)));
  const done = (mesh, count) => {
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  const block = (mesh, x, y, z, w, h, d) => {
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
  };

  // Heights grow on a narrow field; lengths along x never change.
  let k = 1;
  let shake = 0;
  let seenDropped = 0;
  let seenPaved = 0;
  let sweeping = false;
  let lastPiece = -1;
  let pop = 1;
  const enter = { v: 1 };
  const target = new THREE.Vector3();

  function aim(wide, snap) {
    k = wide ? 1 : 1.65;
    const bounds = new THREE.Box3(
      new THREE.Vector3(-7.7, -5.4 * k, -0.6),
      new THREE.Vector3(wide ? 8.8 : 8.6, 3.5 * k, 1),
    );
    bounds.getCenter(target);
    const distance = fitDistance(stage.camera, bounds, target, 0, 0.3, 1.02);
    rig.shot({ target, distance, azimuth: 0, elevation: 0.3 }, snap);
  }

  const RIB_H = () => 0.8 * k;

  /** What to draw of the cut: the running sweep, or its end state when calm. */
  function cutState(game, calm) {
    const st = game.st;
    if (!calm) return { cut: st[CUT], dropped: game.dropped, consumed: st[CONSUMED] };
    const n = game.pieceCount;
    const consumed = n ? game.pieceB[n - 1] : 0;
    return { cut: st[TARGET], dropped: n, consumed: Math.min(consumed, st[TARGET]) };
  }

  function track(game, ppu) {
    const wholes = Math.round(RUL_W / game.st[PPU]);
    const y = -RIB_H() / 2 - 0.3 * k;
    block(ruler, X0 + SPAN / 2, y, 0.3, SPAN, 0.07, 0.07);
    let n = 0;
    for (let i = 0; i <= wholes; i++) {
      put(ticks, n++, X0 + i * ppu, y, 0.32, 0.07, 0.42 * k, 0.07);
      if (i < wholes) put(ticks, n++, X0 + (i + 0.5) * ppu, y, 0.32, 0.035, 0.2 * k, 0.05);
    }
    done(ticks, n);
    numbers.forEach((tag, i) => {
      tag.show(i <= wholes);
      tag.at.set(X0 + i * ppu, y - 0.55 * k, 0.3);
      tag.set(game.mode === "mixed" ? `${i} m` : String(i));
    });
  }

  function material(game, ppu, len, consumed) {
    const left = len - consumed > 1e-9;
    ribbon.visible = shine.visible = left;
    const w = (len - consumed) * ppu;
    const x = X0 + consumed * ppu + w / 2;
    block(ribbon, x, 0, 0, w, RIB_H(), 0.7);
    block(shine, x, RIB_H() / 2 + 0.03, 0, w, 0.06, 0.7);
    let n = 0;
    for (let i = 1; i < len - 1e-9; i++)
      if (i > consumed) put(seams, n++, X0 + i * ppu, 0, 0, 0.05, RIB_H() + 0.08, 0.74);
    done(seams, n);
  }

  function scaffolds(game, ppu, consumed) {
    const paved = game.tier >= 2;
    let n = 0;
    if (paved) {
      const width = ppu / game.paveL;
      for (let i = 0; i < game.paved && n < PAVE_TILES; i++) {
        if ((i + 1) / game.paveL <= consumed + 1e-9) continue;
        put(paving, n, X0 + (i + 0.5) * width, 0, 0.38, width * 0.86, RIB_H() * 0.62, 0.08);
        paving.setColorAt(n++, ((i / game.paveGroup) | 0) % 2 ? MINT : TEAL);
      }
    }
    done(paving, n);
    pavedTag.at.set(-4.6, -5 * k, 0.3);
    pavedTag.set(game.labels.paved).show(paved);
    const ghosts = paved || (game.tier === 1 && game.misses > 0);
    let u = 0;
    let m = 0;
    if (ghosts) {
      for (let i = 0; i < game.unitN && u < UNITS_MAX; i++)
        put(units, u++, X0 + game.unitX[i] * ppu, -RIB_H() * 0.36, 0.46, 0.022, RIB_H() * 0.26, 0.02);
      for (let i = 0; i < game.ghostN; i++)
        put(marks, m++, X0 + game.ghostX[i] * ppu, 0.06, 0.47, 0.055, RIB_H() * 1.4, 0.03);
    }
    done(units, u);
    done(marks, m);
  }

  function cuts(game, ppu, dropped, calm) {
    const glow = game.springs.target[S_GLOW] > 0.5;
    const fall = (2.4 * k) / DROP;
    for (let i = 0; i < dropped; i++) {
      const a = game.pieceA[i];
      const b = game.pieceB[i];
      const kind = game.pieceKind[i];
      const w = (b - a) * ppu;
      const drop = calm ? DROP : game.springs.pos[i];
      const gap = Math.min(0.09, w * 0.25);
      const grow = i === dropped - 1 && !calm ? 1 + (1 - pop) * 0.25 : 1;
      put(pieces, i, X0 + a * ppu + w / 2, -drop * fall, 0, w - gap, RIB_H() * grow, 0.8 * grow);
      pieces.setColorAt(i, kind === 0 ? (glow ? MINT : TEAL) : kind === 2 ? AMBER : GREY);
    }
    pieces.material.emissive.set(glow ? 0x1f6a36 : 0x06201e);
    done(pieces, dropped);
  }

  function cutter(game, ppu, cut, t, calm) {
    const x = X0 + cut * ppu;
    const bob = calm ? 0 : game.springs.pos[S_HEAD] / 54;
    const top = 2.5 * k;
    bay.gantry.position.set(0.6, top + 0.34, -0.1);
    bay.head.position.set(x, top + bob, 0);
    bay.lamp.material.color.set(game.sweeping && !calm ? 0xff5a6a : 0x46c2b8).multiplyScalar(2);
    const firing = game.sweeping && !calm;
    bay.laser.visible = bay.spot.visible = firing;
    if (firing) {
      const from = top + bob - 0.7;
      const to = -RIB_H() / 2;
      bay.laser.position.set(x, (from + to) / 2, 0);
      bay.laser.scale.set(1 + Math.sin(t * 50) * 0.2, from - to, 1);
      bay.spot.position.set(x, RIB_H() / 2, 0.36);
      particles.burst(
        { x, y: RIB_H() / 2, z: 0.4 },
        { count: 2, colors: [0xffd166, 0xff5a6a], speed: 1.4, up: 2, life: 0.4, size: 0.13 },
      );
    }
    // The aperture caliper: the divisor length, riding ahead of the head.
    const w = game.st[AP] * ppu;
    const y = RIB_H() / 2 + 0.42 * k;
    block(caliper[0], x + w / 2, y, 0.2, w, 0.07, 0.07);
    block(caliper[1], x, y, 0.2, 0.07, 0.42 * k, 0.07);
    block(caliper[2], x + w, y, 0.2, 0.07, 0.42 * k, 0.07);
  }

  function vernier(game, calm) {
    const x = 4;
    const y = -4.35 * k;
    gauge.position.set(x, y, 0);
    const f = game.springs[calm ? "target" : "pos"][S_VERN];
    fill.visible = f > 0.002;
    block(fill, x - 2.6 + (f * 5.2) / 2, y, 0.3, f * 5.2, 0.5, 0.1);
    for (let i = 0; i <= 24; i++)
      put(gaugeTicks, i, x - 2.6 + (i * 5.2) / 24, y - 0.55, 0.26, 0.025, i % 6 ? 0.14 : 0.3, 0.02);
    done(gaugeTicks, 25);
    vernierTag.at.set(x, y + 0.8, 0.3);
    vernierTag.set(game.labels.vernier).show(true);
  }

  const react = {
    round() {
      seenDropped = seenPaved = 0;
      sweeping = false;
      shake = 0;
      particles.clear();
      if (stage.calm) return;
      rig.from({
        target,
        distance: rig.goal.distance * 0.75,
        azimuth: 0.4,
        elevation: 0.55,
      });
      enter.v = 0;
      tweens.add({ key: "enter", duration: 0.8, curve: ease.outBack, update: (v) => (enter.v = v) });
    },
    solved() {
      for (let x = X0; x <= -X0; x += 2.8)
        particles.burst(
          { x, y: -2.4 * k, z: 0.6 },
          { count: 24, colors: [0x7bdc8f, 0xffd166, 0xffffff], speed: 3, up: 4, life: 1.2 },
        );
      flash(0x9dffb4, 0.4);
      rig.punch(1);
    },
    miss() {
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
      aim(width / height > 1.15, snap);
    },

    watch(game) {
      let mark = game.tier + game.pieceCount * 3 + game.misses * 5 + (game.solved ? 11 : 0);
      const mix = (v) => (mark = (mark * 31 + Math.round(v * 1000)) % 1000000007);
      for (const i of [TARGET, AP, LEN]) mix(game.st[i]);
      for (const v of [game.paved, game.unitN, game.ghostN, game.outcome]) mix(v);
      for (const text of Object.values(game.labels))
        for (let i = 0; i < text.length; i++) mix(text.charCodeAt(i) / 1000);
      return mark;
    },

    tick(game, dt, time, calm) {
      const t = calm ? 0 : time;
      for (const { name, plate } of plates) {
        const text = game.labels[name];
        if (plate.textContent !== text) plate.textContent = text;
      }
      const ppu = SPAN / Math.round(RUL_W / game.st[PPU]);
      const len = game.st[LEN];
      const { cut, dropped, consumed } = cutState(game, calm);
      if (dropped !== lastPiece) {
        lastPiece = dropped;
        pop = 0;
      }
      pop = damp(pop, 1, 9, dt);
      if (!calm && dropped > seenDropped) {
        const end = X0 + game.pieceB[dropped - 1] * ppu;
        particles.burst(
          { x: end, y: 0, z: 0.4 },
          { count: 22, colors: [0xffd166, 0xff8a4a, 0xffffff], speed: 3, up: 2, life: 0.6 },
        );
        rig.punch(0.18);
      }
      seenDropped = dropped;
      // A program that runs past the ribbon's end throws sparks into empty air.
      if (!calm && sweeping && !game.sweeping && game.overrun) {
        particles.burst(
          { x: X0 + cut * ppu, y: -RIB_H() / 2, z: 0.3 },
          { count: 40, colors: [0xff5a6a, 0xffa0a0], speed: 4, up: 2.5 },
        );
        rig.shake(0.35);
      }
      sweeping = game.sweeping;
      if (game.paved > seenPaved)
        particles.burst(
          { x: X0 + ((game.paved - 0.5) * ppu) / game.paveL, y: RIB_H() / 2, z: 0.5 },
          { count: 8, colors: [0x46c2b8, 0xffffff], speed: 1.6, up: 2, life: 0.5 },
        );
      seenPaved = game.paved;
      shake = calm ? 0 : damp(shake, 0, 4, dt);
      world.position.set(shake * Math.sin(t * 47) * 0.2, 0, 0);
      bay.tray.position.set(0.6, -2.4 * k - RIB_H() / 2 - 0.16, 0);
      for (let i = 0; i < bay.rings.length; i++) bay.rings[i].rotation.z = t * 0.05 * (i % 2 ? 1 : -1);
      track(game, ppu);
      // A new ribbon feeds in from the left.
      const feed = calm ? 1 : enter.v;
      material(game, ppu, len, consumed);
      if (feed < 1) {
        const slide = (1 - feed) * -16;
        ribbon.position.x += slide;
        shine.position.x += slide;
        seams.position.x = slide;
      } else seams.position.x = 0;
      scaffolds(game, ppu, consumed);
      cuts(game, ppu, dropped, calm);
      cutter(game, ppu, cut, t, calm);
      vernier(game, calm);
    },

    dispose() {
      layer.remove();
    },
  };
}
