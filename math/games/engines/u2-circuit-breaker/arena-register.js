// The multiply station: whole-number factors, the product register and its movable decimal point.
import * as THREE from "three";
import { neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";
import { arc, chip, drum, GOLD, many, pin } from "./arena-parts.js";
import { add, group, label, metal, paint } from "../core/kit3d.js";
import { REG } from "./math.js";
import * as M from "./render-multiply.js";

const SLOT = 1.2;
const slotX = (k) => (k - (REG - 1) / 2) * SLOT;
const RIGHT = slotX(REG - 1) + SLOT / 2;
const ROW_FA = 6.4;
const ROW_FB = 5.2;
const ROW_REG = 3.3;
const GAUGE = 1.35;
const DECADE = 1;
const gaugeX = (px) => ((px - M.GX0) / M.GSTEP - 4.5) * DECADE;
const TICKS = ["0.001", "0.01", "0.1", "1", "10", "100", "1000", "10000", "100000", "1000000"];
const TRAY = 0.68;

export function registerStation(scene) {
  const holder = group(scene);
  add(
    holder,
    roundedBox(SLOT * REG + 0.5, 7.3, 0.3, 0.14),
    metal(0x0f1830, { roughness: 0.6, metalness: 0.4 }),
    0,
    4,
    -1.4,
  );
  const factors = [ROW_FA, ROW_FB].map((y) =>
    many(REG, (k) => {
      const piece = chip(holder, 1, 0.92);
      piece.position.set(slotX(k), y, 0);
      return piece;
    }),
  );
  const times = chip(holder, 0.7, 0.8);
  const ghosts = [ROW_FA, ROW_FB].map((y) => {
    const ring = add(
      holder,
      new THREE.TorusGeometry(0.13, 0.035, 8, 24),
      neon(0xff6b6b, 1.3),
      0,
      y - 0.5,
      0.3,
    );
    return ring;
  });
  add(holder, roundedBox(SLOT * REG, 0.08, 0.2, 0.03), paint(0xa9b6d3), 0, 4.45, 0);
  const wheels = many(REG, (k) => {
    const wheel = drum(holder, 1.1);
    wheel.position.set(slotX(k), ROW_REG, 0);
    return wheel;
  });
  const point = group(holder, RIGHT, ROW_REG, 0.45);
  const blade = add(point, roundedBox(0.11, 1.55, 0.12, 0.04), neon(GOLD, 1));
  const knob = pin(point, GOLD, 0.2);
  knob.position.y = -0.95;
  const spark = arc(holder, 16);

  const gauge = group(holder);
  add(gauge, roundedBox(DECADE * 9 + 0.2, 0.1, 0.14, 0.04), paint(0x2c3e63), 0, GAUGE, 0);
  TICKS.forEach((text, i) => {
    add(
      gauge,
      new THREE.BoxGeometry(0.05, 0.36, 0.05),
      paint(0xa9b6d3),
      (i - 4.5) * DECADE,
      GAUGE,
      0,
    );
    const name = label(gauge, { height: 0.36, aspect: i > 5 ? 3.8 : 2.6, color: "#c6d3f0" });
    name.set(text);
    // The long numerals alternate between two rows so each stays readable.
    name.position.set((i - 4.5) * DECADE, GAUGE - (i > 5 && i % 2 ? 0.8 : 0.44), 0);
  });
  const range = add(
    gauge,
    new THREE.BoxGeometry(1, 0.3, 0.1),
    paint(0x46c2b8, { transparent: true, opacity: 0.55 }),
    0,
    GAUGE,
    0.05,
  );
  const marker = add(gauge, roundedBox(0.14, 0.72, 0.16, 0.05), neon(GOLD, 1.2), 0, GAUGE, 0.12);

  const trays = [0, 1].map((row) =>
    many(10, () => chip(holder, 0.6, 0.66, 0.2)).map((piece) => {
      piece.position.y = -0.2 - row * 0.82;
      return piece;
    }),
  );

  return {
    holder,
    tags: [],
    frame(game, { hud, narrow }) {
      const { labels: L, round, tier, solved } = game;
      for (let k = 0; k < REG; k++) {
        factors[0][k].show(game.fa[k] >= 0 ? String(game.fa[k]) : "");
        factors[1][k].show(game.fb[k] >= 0 ? String(game.fb[k]) : "");
        const color =
          k >= game.regLead ? "#46c2b8" : k >= REG - game.pointVal - 1 ? "#ffd166" : "#3d4b6e";
        wheels[k].tint(solved && k >= game.regLead ? "#7bdc8f" : color);
      }
      const longest = String(Math.max(round.a.w, round.b.w)).length;
      times.show("×", 0x2b3745, "#ffd166");
      times.position.set(slotX(REG - longest) - 1.05, ROW_FB, 0);
      ghosts.forEach((ghost, i) => {
        const places = i ? round.b.dp : round.a.dp;
        ghost.visible = places > 0;
        ghost.position.x = RIGHT - places * SLOT;
      });
      blade.material.color.set(solved ? 0x7bdc8f : GOLD).multiplyScalar(1);
      knob.tint(solved ? 0x7bdc8f : GOLD);
      gauge.visible = tier >= 1;
      const [lo, hi, at] = [0, 1, 2].map((i) => gaugeX(game.gaugeX[i]));
      range.scale.x = Math.max(0.05, hi - lo);
      range.position.x = (lo + hi) / 2;
      marker.position.x = at;
      marker.material.color.set(game.arc > 0 ? 0xff6b6b : GOLD).multiplyScalar(1.2);
      [game.trayA, game.trayB].forEach((glyphs, row) => {
        const at0 = game.trayPoint[row];
        const lit = row ? game.lit - game.dpA : game.lit;
        trays[row].forEach((piece, i) => {
          const glyph = tier >= 2 ? (glyphs[i] ?? "") : "";
          const order = at0 >= 0 && i > at0 ? i - at0 - 1 : -1;
          const on = order >= 0 && order < lit;
          piece.show(
            glyph,
            on ? GOLD : order >= 0 ? 0x2b3745 : 0x1b2742,
            on ? "#111a2e" : "#eef4ff",
          );
          piece.position.x = (i - (glyphs.length - 1) / 2) * TRAY;
        });
      });
      hud.card("factors", "top", [
        ["a", `${L.fa}   ${L.fb}`],
        ["hot", `${L.ca} · ${L.cb}`],
      ]);
      hud.card(
        "reading",
        "top",
        [["head", L.regCaption], L.reading, ["hot", L.tally]],
        solved ? "ok" : game.arc ? "no" : "",
      );
      hud.card("gauge", "bottom", [tier >= 1 ? L.gauge : "", tier >= 2 ? ["a", L.trayCount] : ""]);
      const half = (SLOT * REG) / 2 + (narrow ? 0.45 : 0.5);
      const low = tier >= 2 ? -1.45 : tier >= 1 ? 0.3 : 2;
      return [-half, half, low, 7.1];
    },
    tick(game, value, time, calm, dt) {
      const shake = value(M.S_ARC) * 0.12;
      for (let k = 0; k < REG; k++) {
        // The product drops into the register last digit first, then each wheel rolls to its digit.
        const offset = Math.min(0, value(M.S_REG + k));
        wheels[k].position.set(slotX(k) + shake, ROW_REG - offset / 90, 0);
        wheels[k].turn(game.reg[k], calm ? 0 : dt);
      }
      point.position.x = RIGHT - value(M.S_BAR) * SLOT;
      if (game.arc > 0 && !game.solved)
        spark.strike(slotX(0), ROW_REG + 0.86, 0.5, RIGHT, ROW_REG + 0.86, calm ? 0 : time);
      else spark.hide();
    },
  };
}
