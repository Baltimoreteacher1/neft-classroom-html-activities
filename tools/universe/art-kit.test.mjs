// The shared art kit's pure parts: joints, springs, timing, label layout and palette.
// Also the promise the whole kit rests on: drawing never touches the simulation.

import assert from "node:assert/strict";
import { test } from "node:test";
import { createWorld } from "../../math/games/universe/games/fraction-food-truck/levels.js";
import * as truck from "../../math/games/universe/games/fraction-food-truck/render.js";
import { rules } from "../../math/games/universe/games/fraction-food-truck/rules.js";
import { Sequencer, ShowClock, Spring, strike } from "../../math/games/universe/runtime/feel.js";
import { place } from "../../math/games/universe/runtime/labels.js";
import { isViolet, PAL, parse, safe } from "../../math/games/universe/runtime/palette.js";
import { gait, ik2 } from "../../math/games/universe/runtime/rig.js";
import { sheet } from "../../math/games/universe/runtime/surface.js";

const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a} vs ${b}`);

test("two-bone IK keeps both bone lengths and reaches what it can", () => {
  const o = {};
  for (const bend of [-1, 1])
    for (let i = 0; i < 200; i++) {
      const tx = Math.cos(i) * (i % 34);
      const ty = Math.sin(i * 1.7) * (i % 41);
      const r = ik2(o, 0, 0, tx, ty, 14, 12, bend) || o;
      for (const k of Object.keys(r)) assert.ok(Number.isFinite(r[k]), `finite ${k}`);
      const { jx, jy, ex, ey } = r;
      near(Math.hypot(jx, jy), 14, 0.02, "upper bone");
      near(Math.hypot(ex - jx, ey - jy), 12, 0.02, "lower bone");
      const d = Math.hypot(tx, ty);
      if (d < 25.9 && d > 2.1) near(Math.hypot(ex - tx, ey - ty), 0, 0.05, "end on target");
    }
});

test("a planted foot stays where it was put while the body travels over it", () => {
  const a = {};
  let held = null;
  let worst = 0;
  let planted = 0;
  for (let i = 0; i < 400; i++) {
    const travel = i * 0.7;
    gait(a, travel, 0, 60, 12, 0.55);
    const world = travel + a.x;
    if (a.down) {
      planted++;
      if (held !== null) worst = Math.max(worst, Math.abs(world - held));
      held = world;
    } else held = null;
  }
  assert.ok(planted > 100, "the foot is on the ground for part of each stride");
  assert.ok(worst < 0.01, `the planted foot slid ${worst}`);
});

test("springs settle, at any frame rate", () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 20]) {
    const s = new Spring(120, 12);
    s.set(1);
    for (let t = 0; t < 4; t += dt) s.step(0, dt);
    near(s.x, 0, 0.01, `settled at dt ${dt}`);
  }
});

test("a strike winds back, hits, and comes to rest", () => {
  const o = { wind: 0.2, windT: 0.14, strikeT: 0.08, ring: 0.2, settleT: 0.5 };
  assert.equal(strike(0, o), 0);
  assert.ok(strike(0.12, o) < 0, "anticipation goes the other way");
  let top = 0;
  for (let t = 0; t < 1; t += 0.01) top = Math.max(top, strike(t, o));
  assert.ok(top > 0.99);
  near(strike(3, o), 1, 0.001, "rest");
});

test("hit-stop holds the picture, then catches up with real time", () => {
  const c = new ShowClock();
  for (let i = 0; i < 60; i++) c.step(1 / 60);
  const before = c.t;
  c.hit(0.1);
  c.step(1 / 60);
  assert.equal(c.t, before, "held");
  let last = c.t;
  for (let i = 0; i < 120; i++) {
    c.step(1 / 60);
    assert.ok(c.t >= last, "time never runs backwards");
    last = c.t;
  }
  near(c.t, 181 / 60, 0.02, "no time is lost");
});

test("a sequence fires every cue once, in order", () => {
  const seen = [];
  const q = new Sequencer();
  q.play(1, [
    [0, () => seen.push("a")],
    [0.2, () => seen.push("b")],
    [0.5, () => seen.push("c")],
  ]);
  for (let t = 1; t < 3; t += 1 / 30) q.step(t);
  assert.deepEqual(seen, ["a", "b", "c"]);
});

test("labels never overlap and stay in view", () => {
  const view = { x0: 0, y0: 0, x1: 700, y1: 500 };
  const b = { x: [], y: [], w: [], h: [] };
  for (let i = 0; i < 6; i++) {
    b.x[i] = 330 + i * 9;
    b.y[i] = 240 + i * 3;
    b.w[i] = 90;
    b.h[i] = 26;
    place(b, i, view, 4);
  }
  let shown = 0;
  for (let i = 0; i < 6; i++) {
    if (!b.w[i]) continue; // no room: a label is dropped, never stacked
    shown++;
    assert.ok(b.x[i] - 45 >= 0 && b.x[i] + 45 <= 700, "in view");
    for (let j = 0; j < i; j++)
      if (b.w[j])
        assert.ok(
          Math.abs(b.x[i] - b.x[j]) >= 90 || Math.abs(b.y[i] - b.y[j]) >= 26,
          `labels ${j} and ${i} overlap`,
        );
  }
  assert.ok(shown >= 5, `only ${shown} of 6 found room`);
});

test("the kit palette cannot make violet, even in its shadows", () => {
  for (const [name, c] of Object.entries(PAL)) {
    if (typeof c !== "string" || c[0] !== "#") continue;
    const [r, g, b] = parse(c);
    for (let k = 0.1; k <= 1; k += 0.1)
      assert.ok(!isViolet(r * k, g * k, b * k), `${name} at ${k}`);
  }
  for (let r = 0; r < 256; r += 51)
    for (let g = 0; g < 256; g += 51)
      for (let b = 0; b < 256; b += 51) {
        const s = parse(safe(`rgb(${r},${g},${b})`));
        assert.ok(!isViolet(s[0], s[1], s[2]), `safe(${r},${g},${b}) -> ${s}`);
      }
});

test("drawing the food truck leaves its world, and its replay, exactly as they were", () => {
  const run = (draws) => {
    const w = createWorld(0, 7, 1);
    const stage = new truck.Stage();
    const ctx = sheet(1, 1).getContext("2d");
    const view = {
      stage,
      cam: { x: 200, y: 40, viewW: 960 },
      words: { ticket: "", groups: "", left: "", noteTitle: "", drawing: "" },
      lines: () => ["a"],
      lead: () => 1,
      note: () => null,
      amount: () => "3/4 cup",
      rest: () => "1/3 cup left",
      wide: () => 40,
      board: () => ["b"],
      groups: true,
    };
    const hashes = [];
    let t = 0;
    const tick = (n, a) => {
      for (let i = 0; i < n; i++) {
        t += 1 / 60;
        const ev = [];
        if (i === 0) rules.apply(w, a, ev);
        rules.step(w, 0, 0, ev);
        if (draws) {
          const before = JSON.stringify(w);
          for (const e of ev) {
            if (e.type === "serve") stage.serve(t);
            if (e.type === "outcome") stage.outcome(e, t);
          }
          truck.draw(ctx, w, t, view);
          assert.equal(JSON.stringify(w), before, "a frame changed the world");
        }
      }
      hashes.push(JSON.stringify(w));
    };
    for (const n of [5, 4, 3]) {
      tick(400, { type: "serve", answer: { count: { n, d: 1 } } });
      tick(20, { type: "next" });
    }
    return hashes;
  };
  const drawn = run(true);
  assert.deepEqual(drawn, run(false));
  assert.ok(
    JSON.parse(drawn.at(-1)).slip >= 1 && JSON.parse(drawn.at(-1)).misses >= 1,
    "the orders were really served",
  );
});
