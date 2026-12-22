// Fathom: every dive solved by a second calculator from its printed numbers, over many
// deals; wrong ideas refused through the real rules; every miss line checked against
// what was actually set; and the shortcuts measured.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const at = (p) => fileURLToPath(new URL(`../../math/games/universe/${p}`, import.meta.url));
const { IN, Simulation } = await import(at("runtime/sim.js"));
const { Timeline } = await import(at("runtime/timeline.js"));
const L = await import(at("games/fathom/levels.js"));
const M = await import(at("games/fathom/math.js"));
const R = await import(at("games/fathom/rules.js"));
const H = await import(at("games/fathom/hints.js"));
const { STRINGS } = await import(at("games/fathom/strings.js"));
const { CATALOG } = await import(at("games/fathom/catalog.js"));
const taxonomy = JSON.parse(
  readFileSync(
    fileURLToPath(new URL("../../data/misconception-labels.json", import.meta.url)),
    "utf8",
  ),
);

const SALTS = 120;
const each = (fn) => L.LEVELS.forEach((lv, l) => lv.dives.forEach((_, i) => fn(l, i, lv)));

// ---------- a second calculator ----------
const SIZE = {
  in: 1,
  ft: 12,
  yd: 36,
  fathom: 72,
  cm: 1 / 2.54,
  m: 100 / 2.54,
  oz: 1,
  lb: 16,
  qt: 1,
  gal: 4,
  mL: 1,
  L: 1000,
};
const PLATE = { "ft-m": 1 / 3.3, "kg-lb": 2.2, "lb-kg": 1 / 2.2, "L-qt": 1.06, "qt-L": 1 / 1.06 };
const val = (f) => f[0] / f[1];
const num = (f) => val(f.tag.v);
function answer(x, from, to) {
  const k = PLATE[`${from}-${to}`];
  return Math.round(x * (k ?? SIZE[from] / SIZE[to]) * 1e6) / 1e6;
}
const text = (x) => String(Math.round(x * 1e6) / 1e6);

function world(l, i, salt, seed = 7) {
  const salts = [];
  salts[i] = salt;
  const w = R.createWorld(l, seed, salts);
  w.dive = i;
  R.lay(w);
  return w;
}
const apply = (w, a) => {
  const ev = [];
  R.rules.apply(w, a, ev);
  return ev;
};
/** The acts a student who worked it out would make. `way` picks among several packings. */
function solve(w, way = 0) {
  const acts = [];
  for (const f of w.d.fits) {
    if (f.kind === "reel") {
      const long = f.reels.map((r) => (r.v[0] / r.v[1]) * SIZE[r.u]);
      const need = num(f) * SIZE[f.tag.u];
      const pick = long.indexOf(Math.min(...long.filter((x) => x >= need - 1e-9)));
      acts.push({ type: "reel", i: pick });
    } else if (f.kind === "rack") {
      const ways = L.rackWays(f.need, f.slots);
      const [g, q] = ways[way % ways.length];
      assert.equal(g * 4 + q, f.need);
      assert.ok(g + q <= f.slots);
      for (let n = 0; n < g; n++) acts.push({ type: "rack", k: "g", by: 1 });
      for (let n = 0; n < q; n++) acts.push({ type: "rack", k: "q", by: 1 });
    } else if (f.kind === "raft") {
      const floats = L.PAIRS.filter(
        (p) =>
          p.reduce((s, k) => s + val(f.chests[k].v) * (f.chests[k].u === "kg" ? 2.2 : 1), 0) <=
          f.cap,
      );
      const heavy = (p) => p.reduce((s, k) => s + L.pounds(f.chests[k]), 0);
      for (const k of floats.sort((a, b) => heavy(b) - heavy(a))[0])
        acts.push({ type: "chest", i: k });
    } else if (f.kind === "trim") {
      const bs = L.trimWays(num(f));
      const b = bs[way % bs.length];
      for (let n = 0; n < b; n++) acts.push({ type: "blocks", by: 1 });
      acts.push(
        { type: "text", id: f.id, text: text(answer(num(f) - 5 * b, "kg", "lb")) },
        { type: "joint", id: f.id, joint: "spring" },
      );
    } else if (f.kind === "chain") {
      const to = w.d.fits.find((x) => x.id === f.to);
      const path = (c, used) => {
        if (c === to.unit) return [];
        for (let p = 0; p < f.plates.length; p++) {
          const [a, b] = f.plates[p];
          const next = a === c ? b : b === c ? a : null;
          if (used.includes(p) || !next) continue;
          const rest = path(next, [...used, p]);
          if (rest) return [{ p, flip: b !== c, top: next, bottom: c }, ...rest];
        }
        return null;
      };
      const links = path(to.tag.u, []);
      assert.ok(links, `no route from ${to.tag.u} to ${to.unit}`);
      links.forEach((x, n) => {
        const k = SIZE[x.top] / SIZE[x.bottom];
        const [top, bot] = k >= 1 ? [1, k] : [Math.round((1 / k) * 1e6) / 1e6, 1];
        acts.push(
          { type: "link", plate: x.p, flip: x.flip },
          { type: "number", i: n, half: "top", text: text(top) },
          { type: "number", i: n, half: "bot", text: text(bot) },
        );
      });
    } else {
      const cross = M.UNITS[f.tag.u].system !== M.UNITS[f.unit].system;
      acts.push({ type: "text", id: f.id, text: text(answer(num(f), f.tag.u, f.unit)) });
      if (f.joint)
        acts.push({
          type: "joint",
          id: f.id,
          joint: cross && PLATE[`${f.tag.u}-${f.unit}`] ? "spring" : "pin",
        });
    }
  }
  return acts;
}
/** Pull the lever and hold Down to the end. */
function dive(w) {
  const sim = new Simulation(R.rules, w);
  const ev = [];
  sim.apply({ type: "lever" });
  sim.drain(ev);
  assert.ok(!ev.some((e) => e.type === "unready"), JSON.stringify(ev));
  for (let i = 0; i < 2000 && sim.world.phase === "down"; i++) sim.step(IN.DOWN);
  sim.drain(ev);
  return { w: sim.world, out: ev.find((e) => e.type === "outcome") };
}

test("every dive in every deal is solved by its own numbers", () => {
  each((l, i) => {
    for (let salt = 0; salt < SALTS; salt++) {
      for (let way = 0; way < (salt < 20 ? 3 : 1); way++) {
        const w = world(l, i, salt);
        for (const a of solve(w, way)) apply(w, a);
        const { w: end, out } = dive(w);
        assert.ok(
          out.ok,
          `${L.LEVELS[l].id} dive ${i} salt ${salt}: ${out.key} ${JSON.stringify(end.set)} ${JSON.stringify(end.d)}`,
        );
        assert.equal(end.phase, "ledge");
      }
    }
  });
});

test("the design's table of accepted roundings comes out of the rule", () => {
  const band = (v, a, b) => [M.target(v, a, b).lo, M.target(v, a, b).hi].map(M.val);
  const near = (got, want) =>
    got.forEach((x, i) => assert.ok(Math.abs(x - want[i]) < 0.006, `${got} vs ${want}`));
  near(band(100, "ft", "m"), [30, 30.5]);
  near(band(10, "kg", "lb"), [22, 22.22]);
  near(band(40, "lb", "kg"), [18, 18.2]);
  near(band(12, "qt", "L"), [11, 11.4]);
  near(band(12, "L", "qt"), [12.68, 13]);
  near(band(25, "kg", "lb"), [55, 56]);
  near(band(30, "kg", "lb"), [66, 67]);
  for (const [v, a, b, wrong] of [
    [100, "ft", "m", [100, 330]],
    [12, "qt", "L", [12, 12.72]],
    [10, "kg", "lb", [10, 4.5, 12.2]],
    [40, "lb", "kg", [40, 88]],
    [12, "L", "qt", [12, 11.32]],
    [25, "kg", "lb", [25, 11.25]],
    [30, "kg", "lb", [30, 13.5]],
  ]) {
    const [lo, hi] = band(v, a, b);
    for (const x of wrong) assert.ok(x < lo || x > hi, `${x} ${b} accepted for ${v} ${a}`);
  }
});

test("exact joints take a pin, a fair rounding only a spring, rounded plates never a pin", () => {
  const f = (v, from, unit) => ({ tag: { v: M.of(v), u: from }, unit, joint: true });
  const ok = (fit, t, joint) => R.judgeValue(fit, { text: t, joint }).ok;
  assert.ok(ok(f(8, "in", "cm"), "20.32", "pin"));
  assert.ok(R.judgeValue(f(8, "in", "cm"), { text: "20.32", joint: "spring" }).weeps);
  assert.ok(ok(f(8, "in", "cm"), "20.3", "spring"));
  assert.ok(!ok(f(8, "in", "cm"), "20.3", "pin"));
  assert.ok(!ok(f(8, "in", "cm"), "20", "spring"));
  assert.ok(ok(f(10, "ft", "cm"), "305", "spring"));
  assert.ok(ok(f(20, "yd", "m"), "18.29", "spring"));
  assert.ok(ok(f(20, "yd", "m"), "18.3", "spring"));
  assert.ok(!ok(f(20, "yd", "m"), "18", "spring"));
  assert.equal(R.pinSeats(f(10, "kg", "lb")), false);
  assert.equal(R.pinSeats(f(8, "in", "cm")), true);
  // Within a system nothing near is accepted.
  for (const t of ["299", "301", "299.9"])
    assert.ok(!ok({ tag: { v: [25, 1], u: "ft" }, unit: "in" }, t, ""), t);
});

test("typed amounts: point, comma, fractions; rubbish is refused", () => {
  for (const [t, n] of [
    ["6.5", 6.5],
    ["6,5", 6.5],
    ["13/2", 6.5],
    ["6 1/2", 6.5],
    [".5", 0.5],
    ["1,000", 1000],
    ["300", 300],
  ])
    assert.equal(M.val(M.parse(t)), n, t);
  for (const t of ["", "a", "1/0", "-3", "3+4", "12*2", "1e3"]) assert.equal(M.parse(t), null, t);
  assert.equal(M.amount(1, "ft"), "1 foot");
  assert.equal(M.amount(3, "ft"), "3 feet");
  assert.equal(M.amount(1, "gal", "es"), "1 galón");
  assert.equal(M.amount(2.5, "L", "es"), "2.5 litros");
});

/** Each claim a miss line makes, checked against the deck it was said about. */
function truth(w) {
  const r = w.result;
  const fit = (kinds) => w.d.fits.filter((f) => kinds.includes(f.kind));
  const set = (f) => M.val(M.parse(w.set[f.id].text));
  const right = (f) => answer(num(f), f.tag.u, f.unit);
  // Which side of the accepted band the typed amount is on.
  const off = (f) => {
    const t = M.target(f.tag.v, f.tag.u, f.unit);
    return set(f) < M.val(t.lo) ? -1 : set(f) > M.val(t.hi) ? 1 : 0;
  };
  const drum = fit(["drum"])[0];
  const sided = (side) => w.d.fits.find((f) => f.kind === "hook" && (f.side || "one") === side);
  if (r.key === "missShort") return off(drum) < 0;
  if (r.key === "missLong") return off(drum) > 0;
  if (r.key === "missGlassSmall" || r.key === "missGlassBig")
    return off(fit(["glass"])[0]) === (r.key === "missGlassSmall" ? -1 : 1);
  if (r.key === "missAirLess" || r.key === "missAirMore") {
    const f = fit(["rack", "flask"])[0];
    const d = f.kind === "rack" ? Math.sign(w.set.rack.g * 4 + w.set.rack.q - f.need) : off(f);
    const share =
      f.kind === "rack" ? (w.set.rack.g * 4 + w.set.rack.q) / f.need : set(f) / right(f);
    // "Far more" is kept for amounts that are far more.
    return d === (r.key === "missAirLess" ? -1 : 1) && (r.key !== "missAirMore" || share > 1.2);
  }
  if (r.key === "missAirBit") {
    const f = fit(["rack", "flask"])[0];
    const share =
      f.kind === "rack" ? (w.set.rack.g * 4 + w.set.rack.q) / f.need : set(f) / right(f);
    return share > 1 && share < 1.3;
  }
  if (r.key === "missReelShort" || r.key === "missReelLong") {
    const f = fit(["reel"])[0];
    const long = f.reels.map((x) => (x.v[0] / x.v[1]) * SIZE[x.u]);
    const need = num(f) * SIZE[f.tag.u];
    const mine = long[w.set.reel.pick];
    return r.key === "missReelShort"
      ? mine < need
      : mine >= need && long.some((x) => x >= need && x < mine);
  }
  if (r.key === "missOpen") return !R.chainState(w).closed && r.lamp === null;
  const m = r.key.match(/^miss_(\w+?)_(less|more)$/);
  if (m) {
    const [, side, way] = m;
    const good = off(sided(side)) === (way === "less" ? -1 : 1);
    // The bell rolls to the heavier side.
    if (side === "star" || side === "port")
      return good && r.tilt === (side === "star" ? 1 : -1) * (way === "less" ? -1 : 1);
    return good;
  }
  if (r.key.startsWith("missStar") || r.key === "missTall") {
    const f = fit(["trim"])[0];
    const discs = set(f);
    if (r.key === "missTall") return discs > L.DISC_MAX;
    const load = w.set.trim.blocks * 5 * 2.2046 + discs;
    return r.key === "missStarMore" ? load > num(f) * 2.2 - 0.3 : load < num(f) * 2.2046 + 0.3;
  }
  if (r.key === "missRaftLight") {
    const f = fit(["raft"])[0];
    const heavy = (p) => p.reduce((s, k) => s + L.pounds(f.chests[k]), 0);
    const mine = heavy(w.set.raft.pick);
    return mine <= f.cap && L.PAIRS.some((p) => heavy(p) > mine && heavy(p) <= f.cap);
  }
  if (r.key === "missRaft")
    return (
      w.set.raft.pick.reduce((s, k) => s + L.pounds(fit(["raft"])[0].chests[k]), 0) >
      fit(["raft"])[0].cap
    );
  const c = R.chainState(w);
  const need = right(c.to);
  const lamp = M.val(c.lamp);
  const typed = set(c.to);
  const links = c.links.every((x) => x.true);
  const same = (a, b) => Math.abs(a - b) < 1e-6;
  if (r.key === "missArith" || r.key === "missHookArith")
    return links && same(lamp, need) && off(c.to) !== 0;
  if (r.key === "missLinks") return !links && same(lamp, need);
  if (r.key === "missChainOnly") return !links && !same(lamp, need) && off(c.to) === 0;
  if (r.key === "missRatio") return !links && same(lamp, typed) && !same(lamp, need);
  if (r.key === "missBoth") return !links && !same(lamp, typed) && !same(lamp, need);
  return false;
}

/** Spoil one fitting of a solved deck. Returns null when this idea does not apply. */
const IDEAS = {
  nudgeUp: (_f, s) => s.text !== undefined && { text: text(M.val(M.parse(s.text)) * 1.07 + 1) },
  nudgeDown: (_f, s) => s.text !== undefined && { text: text(M.val(M.parse(s.text)) * 0.8) },
  bare: (f, s) => s.text !== undefined && f.kind !== "trim" && { text: text(num(f)) },
  wrongWay: (f, s) => {
    if (s.text === undefined || f.kind === "trim") return false;
    const k = answer(1, f.tag.u, f.unit);
    return { text: text(num(f) / k) };
  },
  added: (f, s) =>
    s.text !== undefined &&
    f.kind !== "trim" && {
      text: text(num(f) + Math.max(answer(1, f.tag.u, f.unit), answer(1, f.unit, f.tag.u) || 0)),
    },
  slipTen: (_f, s) => s.text !== undefined && { text: text(M.val(M.parse(s.text)) * 10) },
  galAsQt: (f, _s) => f.kind === "rack" && { g: 0, q: Math.min(f.need, f.slots) },
  extraFlask: (f, s) =>
    f.kind === "rack" && (s.g + s.q < f.slots ? { g: s.g, q: s.q + 1 } : { g: s.g, q: s.q - 1 }),
  shortReel: (f) =>
    f.kind === "reel" && {
      pick: f.reels.map((_, i) => i).find((i) => M.val(R.reelLength(f, i)) < num(f)),
    },
  longReel: (f) => {
    if (f.kind !== "reel") return false;
    const long = f.reels.map((_, i) => M.val(R.reelLength(f, i)));
    return { pick: long.indexOf(Math.max(...long)) };
  },
  aDrop: (f, s) => f.kind === "flask" && { text: text(M.val(M.parse(s.text)) * 1.08) },
  sinkers: (f) => {
    if (f.kind !== "raft") return false;
    const p = L.PAIRS.find((pair) => pair.reduce((t, k) => t + L.pounds(f.chests[k]), 0) > f.cap);
    return { pick: [...p] };
  },
  lightLoad: (f) => {
    if (f.kind !== "raft") return false;
    const heavy = (p) => p.reduce((t, k) => t + L.pounds(f.chests[k]), 0);
    return {
      pick: [...L.PAIRS.filter((p) => heavy(p) <= f.cap).sort((a, b) => heavy(a) - heavy(b))[0]],
    };
  },
  noBlocks: (f, _s) => f.kind === "trim" && { blocks: 0 },
};

test("wrong ideas are refused and every miss line is true", () => {
  const said = new Set();
  each((l, i) => {
    for (let salt = 0; salt < 40; salt++) {
      const base = world(l, i, salt);
      for (const a of solve(base)) apply(base, a);
      for (const f of base.d.fits) {
        if (f.kind === "chain") continue;
        for (const [name, idea] of Object.entries(IDEAS)) {
          const change = idea(f, base.set[f.id]);
          if (!change) continue;
          const w = JSON.parse(JSON.stringify(base));
          Object.assign(w.set[f.id], change);
          if (change.text !== undefined && !M.parse(change.text)?.[0]) continue;
          // A rounding the lesson allows is not a wrong idea.
          if (change.text !== undefined && f.kind !== "trim" && R.judgeValue(f, w.set[f.id]).ok) {
            const t = M.target(f.tag.v, f.tag.u, f.unit);
            assert.ok(
              Math.abs(M.val(M.parse(change.text)) - M.val(t.need)) / M.val(t.need) < 0.05,
              `${name} accepted: ${change.text} for ${num(f)} ${f.tag.u} in ${f.unit}`,
            );
            continue;
          }
          if (f.kind === "trim" && JSON.stringify(w.set.trim) === JSON.stringify(base.set.trim))
            continue;
          const { w: end, out } = dive(w);
          assert.ok(
            !out.ok,
            `${L.LEVELS[l].id}/${i}/${salt} ${f.id} ${name} accepted ${JSON.stringify(change)}`,
          );
          assert.ok(
            truth(end),
            `${L.LEVELS[l].id}/${i}/${salt} ${name}: "${out.key}" is not true of ${JSON.stringify(end.set)}`,
          );
          assert.ok(STRINGS.en[out.key] && STRINGS.es[out.key], out.key);
          if (out.misconception) assert.ok(out.misconception in taxonomy.tags, out.misconception);
          said.add(out.key);
        }
      }
    }
  });
  assert.ok(said.size > 14, [...said].join(" "));
});

test("chains: inverted, slipped and lucky-cancelling links are all refused, with true lines", () => {
  each((l, i) => {
    const probe = world(l, i, 0);
    if (!probe.d.fits.some((f) => f.kind === "chain")) return;
    for (let salt = 0; salt < 30; salt++) {
      const base = world(l, i, salt);
      for (const a of solve(base)) apply(base, a);
      const spoil = (fn, key) => {
        const w = JSON.parse(JSON.stringify(base));
        if (fn(w) === false) return;
        const { w: end, out } = dive(w);
        assert.ok(!out.ok, key);
        assert.ok(truth(end), `${key}: ${out.key} ${JSON.stringify(end.set)}`);
        if (key === "inverted") assert.equal(out.misconception, "ratio-inverted");
      };
      const flipNumbers = (w) => {
        const x = w.set.chain.links[0];
        [x.top, x.bot] = [x.bot, x.top];
      };
      spoil(flipNumbers, "inverted");
      spoil((w) => {
        flipNumbers(w);
        const c = R.chainState(w);
        w.set[c.to.id].text = M.show(c.lamp).replace(/,/g, "");
      }, "inverted");
      spoil((w) => {
        const t = w.set[w.d.fits.find((f) => f.kind === "chain").to];
        t.text = text(M.val(M.parse(t.text)) + 3);
      }, "arithmetic");
      spoil((w) => {
        if (w.set.chain.links.length < 2) return false;
        const [a, b] = w.set.chain.links;
        a.top = text(M.val(M.parse(a.top)) * 2);
        b.bot = text(M.val(M.parse(b.bot)) * 2);
      }, "cancelling");
    }
  });
});

test("nothing moves until every fitting is set, and the chain will not close on the wrong units", () => {
  each((l, i) => {
    const w = world(l, i, 3);
    assert.equal(apply(w, { type: "lever" })[0].type, "unready");
    assert.equal(w.phase, "deck");
    for (const f of w.d.fits) assert.ok(R.missing(w, f), "a fitting starts set");
  });
  const w = world(6, 0, 0);
  apply(w, { type: "link", plate: 1 });
  assert.equal(R.chainState(w).closed, false);
});

test("a miss deals new numbers, and reload, restart and rewind cannot bring the old ones back", () => {
  each((l, i) => {
    for (let salt = 0; salt < SALTS; salt++) {
      const a = L.answers(L.deal(l, i, salt, 7));
      const b = L.answers(L.deal(l, i, salt + 1, 7));
      const authored = L.answers(L.deal(l, i, 0, 7));
      b.forEach(
        (x, k) =>
          x &&
          assert.notEqual(
            x,
            authored[k],
            `${L.LEVELS[l].id}/${i}/${salt + 1} re-deals the first numbers`,
          ),
      );
      a.forEach((x, k) => x && assert.notEqual(x, b[k], `${L.LEVELS[l].id}/${i}/${salt}`));
    }
    const w = world(l, i, 0);
    const before = JSON.stringify(w.d);
    for (const act of solve(w)) apply(w, act);
    const t = w.d.fits[0];
    if (t.kind === "reel") w.set.reel.pick = (R.reelFor(t) + 1) % 3;
    else if (t.kind === "rack" || t.kind === "chain")
      apply(
        w,
        t.kind === "rack"
          ? { type: "rack", k: "q", by: 1 }
          : { type: "number", i: 0, half: "top", text: "7" },
      );
    else if (w.set[t.id].text !== undefined) w.set[t.id].text = "1";
    const sim = new Simulation(R.rules, w);
    const line = new Timeline(sim);
    const id = line.mark("dive", { en: "d", es: "d" }, { type: "lever" });
    for (let k = 0; k < 2000 && sim.world.phase === "down"; k++) line.step(IN.DOWN);
    assert.equal(sim.world.phase, "miss");
    const saved = [...sim.world.salts];
    assert.equal(saved[i], 1);
    line.mark("travel", { en: "w", es: "w" }, { type: "windup" });
    assert.notEqual(JSON.stringify(sim.world.d), before);
    // Rewind: the old deck comes back, then the saved salts deal it again.
    line.rewindTo(id);
    assert.equal(JSON.stringify(sim.world.d), before);
    line.mark("travel", { en: "s", es: "s" }, { type: "salt", salts: saved });
    assert.notEqual(JSON.stringify(sim.world.d), before);
    for (const f of sim.world.d.fits) assert.ok(R.missing(sim.world, f));
    // Restart or reload: a world built from the save starts on the new numbers.
    const again = R.createWorld(l, 7, saved);
    again.dive = i;
    R.lay(again);
    assert.notEqual(JSON.stringify(again.d), before);
  });
});

test("replay: the same inputs land on the same hash", () => {
  const w = world(0, 0, 0);
  const sim = new Simulation(R.rules, w);
  const line = new Timeline(sim);
  for (const a of solve(sim.world)) line.mark("travel", { en: "a", es: "a" }, a);
  line.mark("dive", { en: "d", es: "d" }, { type: "lever" });
  for (let k = 0; k < 400; k++) line.step(k % 3 ? IN.DOWN : IN.DOWN | IN.LEFT);
  const other = new Simulation(R.rules, world(0, 0, 0));
  for (const id of line.path()) {
    const n = line.nodes[id];
    for (let j = 0; j < n.lead.length; j += 2)
      for (let k = 0; k < n.lead[j + 1]; k++) other.step(n.lead[j]);
    if (n.action) other.apply(n.action);
  }
  for (let j = 0; j < line.pending.length; j += 2)
    for (let k = 0; k < line.pending[j + 1]; k++) other.step(line.pending[j]);
  assert.equal(other.hash(), sim.hash());
});

test("no shortcut and no constant guess wins often", (t) => {
  // Over many deals of each dive: how often would one habit set the whole dive right?
  const rate = {};
  each((l, i, lv) => {
    const N = 300;
    const decks = [];
    for (let salt = 1; salt <= N; salt++) decks.push(world(l, i, salt));
    const share = (fn) => decks.filter(fn).length / N;
    const values = (w) =>
      w.d.fits.filter((f) => ["drum", "glass", "hook", "flask"].includes(f.kind));
    const habit = (make) =>
      share((w) => {
        if (w.d.fits.some((f) => f.kind === "raft" || f.kind === "trim" || f.kind === "rack"))
          return false;
        return values(w).every(
          (f) => R.judgeValue(f, { text: text(make(f)), joint: f.joint ? "spring" : "" }).ok,
        );
      });
    const big = (f) => Math.max(M.val(M.factor(f.tag.u, f.unit)), M.val(M.factor(f.unit, f.tag.u)));
    // The most common amount, typed blind, for all the value fittings together.
    const tally = {};
    for (const w of decks) {
      const key = values(w)
        .map((f) => text(answer(num(f), f.tag.u, f.unit)))
        .join("|");
      tally[key] = (tally[key] || 0) + 1;
    }
    rate[`${lv.id}/${i}`] = {
      constant: values(decks[0]).length ? Math.max(...Object.values(tally)) / N : 0,
      multiply: habit((f) => num(f) * big(f)),
      divide: habit((f) => num(f) / big(f)),
      copy: habit((f) => num(f)),
    };
  });
  t.diagnostic(JSON.stringify(rate));
  for (const [id, r] of Object.entries(rate)) {
    assert.ok(r.constant <= 0.2, `${id}: one constant guess wins ${r.constant}`);
    assert.equal(r.copy, 0, id);
    // Two one-fitting dives of the first level teach one direction each.
    if (
      !["3-6-meet/0", "3-6-meet/1", "3-10-meet/0", "3-10-meet/1"].includes(id) &&
      !id.startsWith("3-10")
    )
      assert.ok((r.multiply < 0.95 && r.divide < 0.95) || id.startsWith("3-7"), id);
  }
  // Within 3-6 no habit passes both halves of the meet level, or any catch dive.
  assert.equal(Math.min(rate["3-6-meet/0"].multiply, rate["3-6-meet/1"].multiply), 0);
  assert.equal(Math.min(rate["3-6-meet/0"].divide, rate["3-6-meet/1"].divide), 0);
  assert.equal(rate["3-6-catch/0"].multiply + rate["3-6-catch/0"].divide, 0);
});

// The number engraved on the plate a student is looking at.
const engraved = (f) =>
  M.PLATES[`${f.tag.u}-${f.unit}`]?.mark[1] ??
  Math.max(SIZE[f.tag.u] / SIZE[f.unit], SIZE[f.unit] / SIZE[f.tag.u]);

test("neither always-multiply nor always-divide by the plate gets through any level", () => {
  const habits = { multiply: (f) => num(f) * engraved(f), divide: (f) => num(f) / engraved(f) };
  L.LEVELS.forEach((lv, l) => {
    for (const [name, make] of Object.entries(habits))
      for (let salt = 0; salt < 60; salt++) {
        // Grant the habit every choice that is not an amount; it still has to set each amount.
        const passes = lv.dives.every((_, i) =>
          world(l, i, salt)
            .d.fits.filter((f) => !["chain", "reel", "raft", "rack"].includes(f.kind))
            .every((f) =>
              f.kind === "trim"
                ? L.trimWays(num(f)).some(
                    (b) =>
                      Math.abs(
                        text((num(f) - 5 * b) * 2.2) -
                          (name === "multiply" ? (num(f) - 5 * b) * 2.2 : -1),
                      ) < 1e-6,
                  )
                : R.judgeValue(f, {
                    text: text(Math.round(make(f) * 100) / 100),
                    joint: f.joint ? "spring" : "",
                  }).ok,
            ),
        );
        assert.ok(!passes, `${name} gets through ${lv.id} on deal ${salt}`);
      }
  });
});

test("one plate serves both directions, so it does not say which way to work", () => {
  for (const [a, b] of [
    ["kg", "lb"],
    ["ft", "m"],
    ["qt", "L"],
  ])
    assert.equal(M.PLATES[`${a}-${b}`].mark, M.PLATES[`${b}-${a}`].mark);
});

test("reels: one falls short, one is the shortest that reaches, and it moves about", () => {
  const where = new Set();
  const marks = new Set();
  each((l, i) => {
    for (let salt = 0; salt < 60; salt++) {
      const f = world(l, i, salt).d.fits.find((x) => x.kind === "reel");
      if (!f) return;
      const long = f.reels.map((_, k) => M.val(R.reelLength(f, k)));
      assert.equal(long.filter((x) => x < num(f) * 0.99).length, 1, JSON.stringify(f));
      assert.equal(long.filter((x) => x > num(f) * 1.01).length, 2, JSON.stringify(f));
      assert.equal(new Set(long).size, 3);
      where.add(R.reelFor(f));
      marks.add(f.reels[R.reelFor(f)].u);
    }
  });
  assert.equal(where.size, 3);
  assert.ok(marks.size >= 3);
});

test("the words about air match how much too much there is", () => {
  const w = world(1, 1, 0);
  for (const a of solve(w)) apply(w, a);
  const need = w.d.fits.find((f) => f.kind === "rack").need;
  w.set.rack = { g: Math.floor(need / 4), q: (need % 4) + 1 };
  assert.equal(R.judge(w).key, "missAirBit");
});

test("the chain may be pulled open, and only then says so", () => {
  const w = world(6, 0, 0);
  for (const a of solve(w)) apply(w, a);
  apply(w, { type: "flip", i: 0 });
  assert.equal(R.unready(w), null);
  const { w: end, out } = dive(w);
  assert.equal(out.key, "missOpen");
  assert.equal(end.result.lamp, null);
  const game = readFileSync(at("games/fathom/game.js"), "utf8");
  assert.doesNotMatch(game, /shackled|\.holds/, "nothing on deck may say whether units cancel");
});

test("a message raised by an act on deck is not wiped by that act, and the ledge card leaves at the end", () => {
  const game = readFileSync(at("games/fathom/game.js"), "utf8");
  const set = game.slice(game.indexOf("  set(a) {"), game.indexOf("  // ---------- words"));
  assert.ok(
    set.indexOf('this.line = ""') < set.indexOf("this.act(a)"),
    "the grind message is cleared after it is set",
  );
  const card = game.slice(game.indexOf("  ledgeCard(b) {"), game.indexOf("  // ---------- reach"));
  assert.match(card, /this\.act\([^\n]*\);[\s\S]*?\n      this\.build\(\);\n      if/);
});

test("the raft: one pair is the best load, and going by bare numbers sinks", () => {
  for (let salt = 0; salt < 200; salt++) {
    const f = L.deal(5, 1, salt, 3).fits.find((x) => x.kind === "raft");
    assert.ok(L.raftFair(f), JSON.stringify(f));
  }
});

test("hints give a method and one step, never the amount", () => {
  each((l, i) => {
    for (let salt = 0; salt < 30; salt++) {
      for (const lang of ["en", "es"]) {
        const w = world(l, i, salt);
        const say = (k, v = {}) => {
          assert.ok(k in STRINGS[lang], `${lang}.${k}`);
          return STRINGS[lang][k].replace(/\{(\w+)\}/g, (_, x) => {
            assert.ok(x in v, `${k} needs {${x}}`);
            return v[x];
          });
        };
        for (const f of w.d.fits) {
          const lines = H.hintLines({ world: w, id: f.id, lang, say });
          assert.ok(lines.length >= 2);
          if (!f.unit || f.kind === "trim") continue;
          const need = M.val(M.target(f.tag.v, f.tag.u, f.unit).need);
          // Numbers engraved on a plate, and the "2" of the worked step, are not the answer.
          const shown =
            lines
              .join(" ")
              .replace(/1 \S+ [=≈] [\d.,]+ \S+/g, "")
              .replace(/\b2 \S+/g, "")
              .match(/\d+(\.\d+)?/g) || [];
          assert.ok(!shown.includes(String(need)), `${lines} gives ${need}`);
        }
      }
    }
  });
});

test("words: both languages whole, short instructions, no countdowns or links out", () => {
  assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.es).sort());
  for (const lang of ["en", "es"])
    for (const [k, s] of Object.entries(STRINGS[lang])) {
      if (/^(obj|job_|need|miss|hello|h[A-Z])/.test(k))
        assert.ok(
          s.split(/[.?!](?:\s|$)/).filter((x) => x.trim()).length <= 2,
          `${lang}.${k}: ${s}`,
        );
    }
  assert.equal(CATALOG.length, L.LEVELS.length);
  CATALOG.forEach((c, i) => assert.equal(c.id, L.LEVELS[i].id));
  const dir = at("games/fathom");
  for (const file of readdirSync(dir)) {
    const source = readFileSync(`${dir}/${file}`, "utf8");
    assert.doesNotMatch(source, /href="\/(?!assets)/, file);
    assert.doesNotMatch(source, /countdown|time'?s up|Math\.random/i, file);
  }
});

test("the raft: no habit beats a blind guess at the best load", (t) => {
  const bare = (f, i) => M.val(f.chests[i].v);
  const least = (f, a, b) => (bare(f, a) < bare(f, b) ? a : b);
  const most = (f, a, b) => (bare(f, a) < bare(f, b) ? b : a);
  const sorted = (f) => [0, 1, 2, 3].sort((a, b) => bare(f, a) - bare(f, b));
  const habits = {
    ...Object.fromEntries(L.PAIRS.map((p) => [`places ${p}`, () => p])),
    smallestOfEach: (f) => [least(f, 0, 2), least(f, 1, 3)],
    largestOfEach: (f) => [most(f, 0, 2), most(f, 1, 3)],
    largestKgSmallestLb: (f) => [most(f, 0, 2), least(f, 1, 3)],
    smallestKgLargestLb: (f) => [least(f, 0, 2), most(f, 1, 3)],
    smallestNumbers: (f) => sorted(f).slice(0, 2),
    largestNumbers: (f) => sorted(f).slice(2),
  };
  const N = 600;
  const decks = Array.from({ length: N }, (_, salt) =>
    world(5, 1, salt, salt * 13 + 1).d.fits.find((f) => f.kind === "raft"),
  );
  const key = (p) => [...p].sort().join();
  const rate = Object.fromEntries(
    Object.entries(habits).map(([k, pick]) => [
      k,
      decks.filter((f) => key(pick(f)) === key(L.raftBest(f))).length / N,
    ]),
  );
  t.diagnostic(JSON.stringify(rate));
  // Blind guessing is one pair in six.
  for (const [name, share] of Object.entries(rate))
    assert.ok(share < 0.21, `${name} is right ${share}`);
});
