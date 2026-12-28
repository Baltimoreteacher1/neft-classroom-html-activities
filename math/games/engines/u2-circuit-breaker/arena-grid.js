// The place-value grid: the add/subtract conduits and the partial-quotient station share its buses.
import * as THREE from "three";
import { neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";
import { arc, chip, drum, GOLD, groundBar, many, pin, RED, trace } from "./arena-parts.js";
import { add, glass, group, label, metal, paint } from "../core/kit3d.js";
import { PLACE_COUNT } from "./math.js";
import * as R from "./render.js";

const STEP = 1.45;
export const colX = (c) => (c - 2.5) * STEP;
const BAR = colX(R.DEC);
const ROW_A = 5.9;
const ROW_B = 4.3;
const SUM = 3.25;
const WHEEL = 2.15;
const COLORS = [0x9fd8ff, 0x7fb2ff, 0x7bdc8f, 0xffd166, 0xf2a65a, 0xff8fa3];
const HEADS = ["1000", "100", "10", "1", "0.1", "0.01"];
const CELL = 0.24;
const SHOWN = 35;

/** Buses, headers and grounding bar. */
function buildBoard(parent) {
  const holder = group(parent);
  add(
    holder,
    roundedBox(STEP * 6 + 0.3, 6.9, 0.3, 0.14),
    metal(0x0f1830, { roughness: 0.6, metalness: 0.4 }),
    0,
    4.2,
    -0.85,
  );
  COLORS.forEach((color, p) => {
    trace(holder, colX(p), 7, 1.2, color);
    const head = label(holder, { height: 0.46, aspect: 2.3, color: "#c6d3f0" });
    head.set(HEADS[p]);
    head.position.set(colX(p), 7.2, -0.55);
  });
  const bar = groundBar(holder, BAR, 6.95, 1.1);
  return { holder, bar };
}

export function alignStation(scene, host) {
  const holder = group(scene);
  const { bar } = buildBoard(holder);
  const upper = many(PLACE_COUNT, () => chip(holder));
  const lower = group(holder);
  const lowerChips = many(PLACE_COUNT, () => chip(lower));
  const carriage = add(
    lower,
    roundedBox(1, 0.14, 0.2, 0.05),
    neon(0x46c2b8, 0.8),
    0,
    ROW_B - 0.62,
    -0.05,
  );
  const op = chip(lower, 0.8, 0.8);
  const dotA = pin(holder);
  const dotB = pin(lower);
  dotA.position.set(BAR, ROW_A - 0.5, 0.3);
  dotB.position.set(BAR, ROW_B - 0.5, 0.3);
  add(holder, roundedBox(STEP * 6, 0.07, 0.2, 0.03), paint(0xa9b6d3), 0, SUM, 0);
  const wheels = many(PLACE_COUNT, (p) => {
    const wheel = drum(holder, 1.15);
    wheel.position.set(colX(p), WHEEL, 0);
    return wheel;
  });
  pin(holder).position.set(BAR, WHEEL - 0.62, 0.25);
  const spark = arc(holder);
  const sums = many(PLACE_COUNT, (p) => {
    const text = label(holder, {
      height: 0.42,
      aspect: 3,
      color: `#${COLORS[p].toString(16).padStart(6, "0")}`,
      back: "rgba(5,10,24,.9)",
    });
    text.position.set(colX(p), 0.34, 0.1);
    return text;
  });
  const trays = buildTrays(holder);

  return {
    holder,
    tags: [],
    frame(game, { narrow }) {
      const { span, labels: L, tier } = game;
      const aligned = game.shiftVal === 0;
      for (let p = 0; p < PLACE_COUNT; p++) {
        const inA = p >= span[0] && p <= span[1];
        const inB = p >= span[2] && p <= span[3];
        upper[p].show(inA ? String(game.aDig[p]) : "");
        upper[p].position.set(colX(p), ROW_A, 0);
        lowerChips[p].show(inB ? String(game.bDig[p]) : "", aligned ? 0x1f4d4a : 0x5a2438);
        lowerChips[p].position.set(colX(p), ROW_B, 0);
        sums[p].set(tier >= 1 ? L.col[p] : "");
        wheels[p].tint(game.solved ? "#7bdc8f" : "#46c2b8");
      }
      op.show(L.op, 0x2b3745, "#ffd166");
      op.position.set(colX(span[2]) - 1.15, ROW_B, 0);
      carriage.scale.x = (span[3] - span[2] + 1) * STEP;
      carriage.position.x = colX((span[2] + span[3]) / 2);
      dotB.tint(aligned ? GOLD : RED);
      bar.lit(aligned);
      trays.draw(game);
      const left = Math.min(-4.7, op.position.x + game.shiftVal * STEP - 0.6);
      const right = Math.max(4.6, colX(span[3] + Math.max(0, game.shiftVal)) + 0.7);
      const low = tier >= 2 ? -2.4 : tier >= 1 ? 0.05 : 0.6;
      // Keep the board centered on wide screens; a phone uses every bit of width.
      const half = Math.max(-left, right);
      return narrow ? [left, right, low, 7.6] : [-half, half, low, 7.6];
    },
    tick(game, value, time, calm, dt) {
      const shift = value(R.S_SHIFT) * STEP;
      lower.position.x = shift;
      for (let p = 0; p < PLACE_COUNT; p++) wheels[p].turn(game.wheelVal[p], calm ? 0 : dt);
      if (game.shiftVal === 0) spark.hide();
      else spark.strike(BAR + shift, ROW_B - 0.5, 0.45, BAR, ROW_B - 0.5, calm ? 0 : time);
    },
  };
}

/** Tier 2: the loose pieces on each bus, with red outlines for the ones to be taken. */
function buildTrays(parent) {
  const holder = group(parent, 0, 0.02, 0);
  const cube = new THREE.BoxGeometry(CELL * 0.72, CELL * 0.72, CELL * 0.5);
  const outline = new THREE.EdgesGeometry(cube);
  const columns = many(PLACE_COUNT, (p) => {
    const x = colX(p);
    const color = COLORS[p];
    const solid = new THREE.InstancedMesh(
      cube,
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.4 }),
      SHOWN,
    );
    solid.frustumCulled = false;
    holder.add(solid);
    const hollow = many(SHOWN, () => {
      const edges = new THREE.LineSegments(outline, new THREE.LineBasicMaterial({ color: RED }));
      holder.add(edges);
      return edges;
    });
    const frame = add(
      holder,
      roundedBox(STEP * 0.94, CELL * 7 + 0.2, 0.08, 0.04),
      paint(0x16213d),
      x,
      -CELL * 3.5,
      -0.4,
    );
    const total = label(holder, { height: 0.34, aspect: 2.4 });
    total.position.set(x, -CELL * 7 - 0.32, 0);
    return { x, solid, hollow, frame, total };
  });
  const spot = new THREE.Matrix4();
  return {
    draw(game) {
      holder.visible = game.tier >= 2;
      if (!holder.visible) return;
      columns.forEach(({ x, solid, hollow, frame, total }, p) => {
        const count = game.tray[p];
        const need = game.need[p];
        const shown = Math.min(SHOWN, count);
        let filled = 0;
        for (let k = 0; k < SHOWN; k++) {
          const cx = x + ((k % 5) - 2) * CELL;
          const cy = -CELL * (((k / 5) | 0) + 0.5);
          hollow[k].visible = k < shown && k < need;
          hollow[k].position.set(cx, cy, 0);
          if (k >= need && k < shown) solid.setMatrixAt(filled++, spot.makeTranslation(cx, cy, 0));
        }
        solid.count = filled;
        solid.instanceMatrix.needsUpdate = true;
        frame.material.color.set(count < need ? 0x4a1c2c : 0x16213d);
        total.set(count > SHOWN ? `×${count}` : "");
      });
    },
  };
}

export function divideStation(scene, host) {
  const holder = group(scene);
  buildBoard(holder);
  const charge = many(PLACE_COUNT, () => chip(holder));
  const chunk = many(PLACE_COUNT, () => chip(holder));
  const dotCharge = pin(holder);
  const dotChunk = pin(holder);
  dotCharge.position.set(BAR, ROW_A - 0.55, 0.3);
  dotChunk.position.set(BAR, ROW_B - 0.55, 0.3);
  const trays = buildTrays(holder);

  // Capacitor: what is left of the charge, as a column of light.
  const cap = group(holder);
  add(cap, new THREE.CylinderGeometry(0.46, 0.46, 5.6, 28, 1, true), glass(), 0, 2.8, 0);
  for (const y of [-0.15, 5.75])
    add(cap, new THREE.CylinderGeometry(0.58, 0.58, 0.3, 28), metal(0x3c4c74), 0, y, 0);
  const body = new THREE.CylinderGeometry(0.38, 0.38, 1, 28);
  body.translate(0, 0.5, 0);
  const level = add(cap, body, neon(0x46c2b8, 0.95));

  const bank = group(holder);
  add(bank, new THREE.CylinderGeometry(1.05, 1.2, 0.3, 36), metal(0x3c4c74), 0, -0.15, 0);
  add(
    bank,
    new THREE.CylinderGeometry(0.98, 0.98, 5.4, 36, 1, true),
    glass(0x7bdc8f, 0.1),
    0,
    2.7,
    0,
  );
  const chips = many(12, () => {
    const piece = chip(bank, 1.5, 0.38, 0.6);
    return piece;
  });
  const tags = [host.tag("divisor"), host.tag("chunk")];

  return {
    holder,
    tags,
    frame(game, { narrow, hud }) {
      const { chargeSpan, cPlace, labels: L, tier } = game;
      const side = narrow ? 5.05 : 6.1;
      cap.position.set(-side, 0.6, 0);
      bank.position.set(side + (narrow ? 0.1 : 0), 0.6, 0);
      for (let p = 0; p < PLACE_COUNT; p++) {
        const has = p >= chargeSpan[0] && p <= chargeSpan[1];
        charge[p].show(has ? String(game.charge[p]) : "");
        charge[p].position.set(colX(p), ROW_A, 0);
        const inChunk = p >= Math.min(cPlace, 3) && p <= Math.max(cPlace, 3);
        chunk[p].show(inChunk ? String(p === cPlace ? game.cDigit : 0) : "", 0x2b3745, "#ffd166");
        chunk[p].position.set(colX(p), ROW_B, 0);
      }
      dotCharge.visible = Boolean(game.round.decimal);
      dotChunk.visible = cPlace > 3;
      chips.forEach((piece, i) => {
        piece.show(i < game.chips ? L.chips[i] : "", 0x1f4d4a, "#b9ffd0");
      });
      trays.draw(game);
      tags[0].set(L.divisor).show(true);
      tags[0].at.set(-side + (narrow ? 0 : 0.3), narrow ? 8.05 : 7.05, 0.3);
      tags[1].set(L.chunk).show(Boolean(L.chunk));
      tags[1].at.set(side - (narrow ? 0.6 : 0.4), narrow ? 8.05 : 7.05, 0.3);
      // One card per column of the 2D table, so no separator can be read as a digit.
      for (let c = 0; c < 3; c++) {
        const column = tier >= 1 ? [0, 1, 2].map((k) => L.mult[c * 3 + k]) : [];
        hud.card(`facts${c}`, "bottom", column);
      }
      const low = tier >= 2 ? -2.4 : 0.1;
      return narrow ? [-5.7, 6, low, 8.5] : [-7.3, 7.3, low, 7.6];
    },
    tick(game, value) {
      level.scale.y = Math.max(0.001, 5.5 * Math.min(1, Math.max(0, value(R.S_CHARGE))));
      level.visible = level.scale.y > 0.002;
      // The newest chip bounces in as the bank takes it.
      const bounce = value(R.S_BANK) / 40;
      chips.forEach((piece, i) =>
        piece.position.set(0, 0.28 + i * 0.43 - (i === game.chips - 1 ? bounce : 0), 0),
      );
    },
  };
}
