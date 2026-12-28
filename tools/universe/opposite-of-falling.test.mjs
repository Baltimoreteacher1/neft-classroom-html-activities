// The Opposite of Falling: every act recomputed from the words on its card alone,
// wrong ideas checked against the ring, and a bot that plays all twelve levels.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const at = (p) => fileURLToPath(new URL(`../../math/games/universe/${p}`, import.meta.url));
const game = (p) => import(at(`games/opposite-of-falling/${p}.js`));
const { IN, Simulation } = await import(at("runtime/sim.js"));
const { Timeline } = await import(at("runtime/timeline.js"));
const M = await game("math");
const L = await game("levels");
const R = await game("rules");
const H = await game("hints");
const S = await game("seen");
const { STRINGS, HELLO } = await game("strings");
const labels = (
  await import(fileURLToPath(new URL("../../data/misconception-labels.json", import.meta.url)), {
    with: { type: "json" },
  })
).default;

const SEEDS = 500;

// ---------- an independent reader and solver ----------
// Everything is counted in 27720ths of a whole (divisible by 1..12), as BigInt, from
// the text a student reads. None of the game's arithmetic is used.
const ONE = 27720n * 100n;
function read(text) {
  const s = text.replace("−", "-");
  const minus = s.startsWith("-") ? -1n : 1n;
  const body = s.replace("-", "");
  const m = /^(?:(\d+)(?:[.,](\d+))?)?(?: ?(\d+)\/(\d+))?$/.exec(body);
  assert.ok(m, `readable: ${text}`);
  let v = BigInt(m[1] || 0) * ONE;
  if (m[2]) v += (BigInt(m[2]) * ONE) / 10n ** BigInt(m[2].length);
  if (m[4]) {
    assert.equal(ONE % BigInt(m[4]), 0n);
    v += (BigInt(m[3]) * ONE) / BigInt(m[4]);
  }
  return minus * v;
}
const val = (f) => read(M.show(f));
const size = (v) => (v < 0n ? -v : v);
const whole = (n) => BigInt(n) * ONE;
/** Every mark on a line cut into n parts, as [game fraction, own value]. */
function marks(range, n) {
  const out = [];
  for (let k = -range * n; k <= range * n; k++)
    out.push([M.fr(k, n), (BigInt(k) * ONE) / BigInt(n)]);
  return out;
}

/** Is this setting right? Worked out from the published numbers only. */
function right(act, set) {
  const a = (id) => (set.at[id] ? val(set.at[id]) : undefined);
  const inside = (v) => size(v) <= whole(act.range);
  if (act.type === "fly") {
    const traps = (act.traps || []).map(val);
    for (const f of act.flyers) {
      const start = f.start ? val(f.start) : a(`bar-${f.who}`);
      const bar = a(`bar-${f.who}`) ?? start;
      if (f.call === "bar" || f.call === "to") {
        if (bar !== start) return false;
        continue;
      }
      if (f.call === "given") continue;
      const cat = a(`cat-${f.who}`);
      if (f.call === "back") {
        if (a("hoop") + start !== 0n || cat !== start) return false;
      } else {
        // The sign's minus signs outside the brackets, counted in its own text.
        const outsideMinus = f.turns
          ? (M.showTurns(f.start, f.turns).match(/−\(/g) || []).length
          : 1;
        if (outsideMinus % 2 ? cat + start !== 0n : cat !== start) return false;
      }
      if (traps.includes(cat) || traps.includes(start)) return false;
      if (act.reach && size(start) < val(act.reach)) return false;
      if (!inside(start) || !inside(cat)) return false;
    }
    const s = (who) => a(`bar-${who}`) ?? val(act.flyers.find((f) => f.who === who).start);
    if (act.key === "plan") {
      const lim = val(act.limit);
      return (
        -s("brasa") < -s("rana") && -s("luz") > -s("rana") && s("brasa") <= lim && s("luz") <= lim
      );
    }
    if (act.key === "middle")
      return (
        -s("brasa") < -s("rana") !== -s("brasa") < -s("luz") &&
        s("brasa") !== s("rana") &&
        s("brasa") !== s("luz")
      );
    return true;
  }
  if (act.type === "spot") {
    const v = a("tejo");
    const [r, l] = act.cast.map((c) => val(c.at));
    if (v === r || v === l || !inside(v)) return false;
    if (act.key === "between" || act.key === "tight") return v > r && v < l;
    if (act.key === "before") return v < l && size(v) < val(act.inside);
    if (act.key === "after") return v > r && v < l && size(v) < val(act.inside);
    return v > r && v < l && size(v) > val(act.outside);
  }
  throw new Error(act.type);
}
/** Ropes: which lengths ring exactly what must ring. */
function ropeRight(act, length) {
  if (length < 0n) return false;
  if (act.target) return length === size(val(act.target));
  return act.ring.every((b) => size(val(b)) <= length) && size(val(act.spare)) > length;
}

const worlds = function* (level) {
  yield L.createWorld(level, 1, 0);
  for (let seed = 1; seed <= SEEDS; seed++) yield L.createWorld(level, seed * 131, 1 + (seed % 5));
};
const accept = (act, set) => {
  const c = R.clean(act, set);
  return !!c && R.judge(act, c).ok;
};

test("numbers are read exactly, in every form a student may type", () => {
  for (const [a, b] of [
    ["-2.5", "−2 1/2"],
    ["-2,5", "-5/2"],
    ["-2.50", "- 10/4"],
    [".75", "3/4"],
    ["0", "-0"],
    ["−7", "-7.0"],
  ])
    assert.deepEqual(M.parse(a), M.parse(b), `${a} and ${b}`);
  for (const bad of ["", "-", "abc", "1/0", "1/2/3", "2.5.1", "1e3", "--4", "2 1", "1234"])
    assert.equal(M.parse(bad), null, bad);
  assert.equal(
    M.show(M.say(-5, 2, "d"), "es"),
    "−2.5",
    "a decimal point in Spanish too, as in the lessons",
  );
  assert.equal(M.show(M.say(-9, 4), "en"), "−2 1/4");
  assert.equal(M.show(M.say(5, 2, "p"), "en"), "5/2");
});

test("the authored acts are the designed ones", () => {
  const card = (a) =>
    [
      a.flyers?.map((f) => f.start && M.show(f.start)),
      a.cast?.map((c) => M.show(c.at)),
      a.target && M.show(a.target),
    ]
      .flat()
      .filter(Boolean)
      .join(" ");
  assert.deepEqual(
    Array.from({ length: 12 }, (_, l) => L.createWorld(l, 1).acts.map(card)),
    [
      ["−4", "−6", "0"],
      ["−9 5", "−7", ""],
      ["−7", "−12", "8"],
      ["−1/2", "−2.5", "3/4"],
      ["−1.25 3/4 −2 1/2", "−2/3 1/2", "0.2 −1/2 1.7"],
      ["−3/4", "−2 1/3", "5/2"],
      ["−8", "−2.5", ""],
      ["", "", ""],
      ["−8 −4", "−5 11", "−9 −2"],
      ["−7 −3", "−15 −9", "−3 2 −7 0"],
      ["−9", "−2 1/2 −2.25", "1/2 −2 1/4 −2 −2.5"],
      ["−8 6 −15 −3", "−15 −8", "−3/4 −1/2"],
    ],
  );
});

for (let level = 0; level < 12; level++)
  test(`${L.CATALOG[level].id}: ${SEEDS} seeds recomputed from the cards alone`, () => {
    const seen = [new Set(), new Set(), new Set()];
    for (const w of worlds(level)) {
      w.acts.forEach((act, i) => {
        const name = `${L.CATALOG[level].id} act ${i + 1} ${JSON.stringify(act)}`;
        seen[i].add(JSON.stringify(act));
        assert.ok(L.fair(act), name);
        // Everything called is on the line.
        for (const f of act.flyers || [])
          if (f.start) assert.ok(size(val(f.start)) <= whole(act.range), name);
        for (const c of act.cast || []) assert.ok(size(val(c.at)) <= whole(act.range), name);
        const first = L.startSet(act);
        const good = L.solution(act);
        if (act.type === "fly" || act.type === "spot") {
          assert.ok(right(act, good), `solved: ${name}`);
          assert.ok(accept(act, good), `accepted: ${name}`);
          assert.ok(!right(act, first), `the starting places are not an answer: ${name}`);
          // One piece at a time to every mark of the line: game and reader agree.
          for (const s of L.slots(act))
            for (const [f, v] of marks(act.range, good.chalk)) {
              const set = { ...good, at: { ...good.at, [s.id]: f } };
              assert.equal(accept(act, set), right(act, set), `${s.id} at ${v}: ${name}`);
            }
          if (act.type === "spot") {
            const ok = marks(act.range, act.chalk ? 12 : 1).filter(([f]) =>
              accept(act, { ...good, chalk: 12, at: { tejo: f } }),
            );
            assert.ok(ok.length >= 1, name);
          }
          if (act.chalk) {
            // At least one split works, not every split does, and none is offered as a start.
            const fits = [];
            for (let n = 1; n <= 12; n++) if (L.chalkFits(act, n)) fits.push(n);
            assert.ok(fits.length && !fits.includes(1), name);
            for (const n of fits)
              assert.ok(
                accept(act, L.solution(act, n)) && right(act, L.solution(act, n)),
                `${n} parts: ${name}`,
              );
          }
        } else if (act.type === "rope" && !act.lamps) {
          let n = 0;
          for (let q = -4; q <= act.range * 4; q++) {
            const v = (BigInt(q) * ONE) / 4n;
            const ok = accept(act, { ...first, rope: M.fr(q, 4) });
            assert.equal(ok, ropeRight(act, v), `${q}/4: ${name}`);
            if (ok) n++;
          }
          assert.ok(n >= 1, name);
        } else if (act.lamps) {
          // Two swings that work exist, and no single swing does it.
          const dist = act.lamps.map((v) => size(val(v)));
          const on = (len) => dist.map((d) => d <= len);
          let ways = 0;
          let tries = 0;
          const list = Array.from({ length: act.range * 2 + 1 }, (_, i) => (BigInt(i) * ONE) / 2n);
          for (const p of list) {
            assert.ok(
              !on(p).every((x, i) => x === act.goal.includes(i)),
              `one swing is not enough: ${name}`,
            );
            for (const q of list) {
              tries++;
              if (dist.every((_, i) => (on(p)[i] !== on(q)[i]) === act.goal.includes(i))) ways++;
            }
          }
          assert.ok(ways >= 2 && ways / tries < 0.13, `${ways} of ${tries}: ${name}`);
          assert.equal(act.goal.length, 2);
        } else {
          const vs = act.cast.map((c) => val(c.at));
          assert.equal(new Set(vs.map(String)).size, 4, name);
          assert.ok(vs.filter((v) => v < 0n).length >= 2, name);
          const up = act.cast.map((c) => c.at).sort((a, b) => (val(a) < val(b) ? -1 : 1));
          const perms = (xs) =>
            xs.length < 2
              ? [xs]
              : xs.flatMap((x, i) =>
                  perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]),
                );
          for (const p of perms(act.cast.map((c) => c.at)))
            assert.equal(
              accept(act, { at: {}, cue: p }),
              p.every((v, i) => v === up[i]),
              name,
            );
        }
        // Common wrong ideas never land by luck.
        for (const f of act.flyers || [])
          if (f.call === "cat" && act.key !== "zero") {
            const id = `cat-${f.who}`;
            const own = f.turns % 2 === 0 ? M.neg(f.start) : M.fr(f.start.n, f.start.d);
            assert.ok(
              !accept(act, { ...good, at: { ...good.at, [id]: own } }),
              `own side: ${name}`,
            );
            assert.ok(
              !accept(act, { ...good, at: { ...good.at, [id]: M.fr(-2 * f.start.n, f.start.d) } }),
              `doubled: ${name}`,
            );
          }
      });
    }
    // New numbers really are new.
    seen.forEach((s, i) =>
      assert.ok(L.ACTS[level][i].only || s.size >= 5, `act ${i + 1}: ${s.size} different`),
    );
  });

const idle = (s, n, mask = 0) => {
  const ev = [];
  for (let i = 0; i < n; i++) {
    s.step(mask);
    s.drain(ev);
  }
  return ev;
};
/** Two ropes for the lamps, worked out from the lamps' own distances. */
const ropeFor = (w, act) =>
  act.lamps
    ? w.swings
      ? L.solution(act).next || M.fr(0)
      : L.solution(act).rope
    : L.solution(act).rope;
const goodSet = (w) => {
  const act = w.acts[w.i];
  return act.type === "rope" ? { ...L.startSet(act), rope: ropeFor(w, act) } : L.solution(act);
};
/** Act by act until the level is over; returns every event. */
function play(tl, sim, wrong) {
  const all = [];
  for (let guard = 0; guard < 40 && !sim.world.over; guard++) {
    const w = sim.world;
    if (w.phase === "set") {
      const act = w.acts[w.i];
      const bad = wrong?.(w, act);
      tl.mark("go", { en: "", es: "" }, { type: "go", set: bad || goodSet(w) });
    }
    for (let k = 0; k < 2000 && sim.world.phase === "run"; k++) tl.step(0);
    sim.drain(all);
  }
  return all;
}

test("a bot plays all twelve levels, as written and with new numbers, and replays match", () => {
  for (let level = 0; level < 12; level++)
    for (const salt of [0, 1, 2]) {
      const sim = new Simulation(R.rules, L.createWorld(level, 77, salt));
      const tl = new Timeline(sim);
      const ev = play(tl, sim);
      const name = `${L.CATALOG[level].id}/${salt}`;
      assert.equal(sim.world.over, 1, name);
      assert.equal(ev.filter((e) => e.type === "outcome").length, 3, name);
      assert.ok(
        ev.filter((e) => e.type === "outcome").every((e) => e.ok),
        name,
      );
      assert.equal(ev.filter((e) => e.type === "complete").length, 1, name);
      assert.equal(ev.filter((e) => e.type === "checkpoint").length, 2, name);
      const rp = tl.replay();
      while (rp.pump());
      assert.ok(rp.verify(), `${name} replays exactly`);
    }
});

test("a miss brings new numbers for the same idea, and the act can still be won", () => {
  for (let level = 0; level < 12; level++) {
    const sim = new Simulation(R.rules, L.createWorld(level, 5));
    const tl = new Timeline(sim);
    const before = [];
    const missed = {};
    const ev = play(tl, sim, (w, act) => {
      const n = missed[w.i] || 0;
      if (act.lamps && w.swings) return null;
      if (n >= 2) return null;
      missed[w.i] = n + 1;
      before.push([w.i, JSON.stringify(act)]);
      const set = L.startSet(act);
      if (act.type === "rope") set.rope = M.fr(n ? -1 : 0);
      if (act.type === "cue") set.cue = act.cast.map((c) => c.at);
      return set;
    });
    const bad = ev.filter((e) => e.type === "outcome" && !e.ok);
    assert.ok(bad.length >= 3, `${level}: ${bad.length} misses`);
    for (const e of bad) {
      assert.ok(STRINGS.en[e.key] && STRINGS.es[e.key], `line for ${e.key}`);
      if (e.misconception)
        assert.ok(
          e.misconception in labels || JSON.stringify(labels).includes(`"${e.misconception}"`),
          e.misconception,
        );
    }
    assert.equal(sim.world.over, 1, `level ${level} can still be finished`);
    for (let i = 1; i < before.length; i++)
      if (before[i][0] === before[i - 1][0] && !L.ACTS[level][before[i][0]].only)
        assert.notEqual(before[i][1], before[i - 1][1]);
  }
});

test("any setting at all ends; nothing can get stuck", () => {
  for (let level = 0; level < 12; level++)
    for (const w0 of [L.createWorld(level, 3), L.createWorld(level, 9, 2)])
      for (let i = 0; i < 3; i++) {
        const act = w0.acts[i];
        const sets = [];
        const first = L.startSet(act);
        for (const n of act.chalk ? [1, 7, 12] : [1])
          for (const k of [-act.range - 1, -act.range, -1, 0, 1, act.range, act.range + 1])
            sets.push({
              ...first,
              chalk: n,
              at: Object.fromEntries(L.slots(act).map((s) => [s.id, M.fr(k)])),
              rope: M.fr(k),
              cue: [k, k, 0, 1].map((x) => M.fr(x)),
            });
        for (const set of sets) {
          const sim = new Simulation(R.rules, { ...structuredClone(w0), i });
          sim.apply({ type: "go", set });
          assert.equal(sim.world.phase, "run");
          const ev = idle(sim, 1200);
          assert.notEqual(sim.world.phase, "run", `${act.key} ends`);
          const o = ev.find((e) => e.type === "outcome");
          if (!act.lamps)
            assert.ok(o && STRINGS.en[o.key] && STRINGS.es[o.key], `${act.key}: ${o?.key}`);
        }
        const sim = new Simulation(R.rules, structuredClone(w0));
        for (const junk of [undefined, {}, { at: { tejo: { n: 0.5, d: 1 } } }, { cue: [null] }])
          sim.apply({ type: "go", set: junk });
        assert.equal(sim.world.phase, "set", "an unfinished setting is not taken");
      }
});

test("holding a key to tuck changes the pose and never the result", () => {
  for (const mask of [0, IN.JUMP, IN.ACT]) {
    const sim = new Simulation(R.rules, L.createWorld(0, 1));
    sim.apply({ type: "go", set: goodSet(sim.world) });
    const ev = idle(sim, 240, mask);
    assert.equal(ev.find((e) => e.type === "outcome").ok, true);
  }
});

test("tags name the idea behind the setting, and only site tags are used", () => {
  const why = (level, i, set, w = L.createWorld(level, 1)) => {
    const act = w.acts[i];
    const sim = new Simulation(R.rules, { ...w, i });
    sim.apply({
      type: "go",
      set: { ...L.solution(act), ...set, at: { ...L.solution(act).at, ...set.at } },
    });
    const o = idle(sim, 900).find((e) => e.type === "outcome");
    return [o.ok, o.key, o.misconception];
  };
  const f = (n, d = 1) => M.fr(n, d);
  // -7 said to be its own opposite: no site tag fits, so none is sent.
  assert.deepEqual(why(1, 0, { at: { "cat-brasa": f(-9) } }), [false, "whySame", undefined]);
  assert.deepEqual(why(2, 0, { at: { "cat-brasa": f(-7) } }), [false, "whySame", undefined]);
  assert.deepEqual(why(2, 1, { at: { "cat-brasa": f(24) } }), [false, "whyOut", undefined]);
  // −(−(−12)): the second swing was not counted.
  assert.deepEqual(why(2, 1, { at: { "cat-brasa": f(12) } }), [false, "whyTurns", undefined]);
  assert.deepEqual(why(2, 2, { at: { "cat-brasa": f(8) } }), [false, "whyTurns", undefined]);
  // Flyer at 5, catcher at 5: a minus sign was needed and is missing.
  assert.deepEqual(why(1, 0, { at: { "cat-rana": f(5) } }), [false, "whySame", "sign-dropped"]);
  // Neither bell reached is two quiet bells, not one.
  assert.deepEqual(why(6, 2, { rope: f(2) }), [false, "whyBells", undefined]);
  assert.deepEqual(why(6, 2, { rope: f(5) }), [false, "whyBell", undefined]);
  // Two who start on one mark land on one mark: nobody is on a wrong side.
  assert.deepEqual(why(10, 0, { at: { "bar-brasa": f(-9), "cat-brasa": f(9) } }), [
    false,
    "whyShare",
    undefined,
  ]);
  assert.deepEqual(why(5, 0, { chalk: 4, at: { "bar-brasa": f(-7) } }), [
    false,
    "whyParts",
    undefined,
  ]);
  assert.deepEqual(why(5, 0, { chalk: 4, at: { "bar-brasa": f(3, 4) } }), [
    false,
    "whySideBar",
    "sign-dropped",
  ]);
  // -8 taken for more than -3.
  assert.deepEqual(why(8, 0, { at: { tejo: f(-2) } }), [
    false,
    "whyLate",
    "compare-negative-magnitude",
  ]);
  assert.deepEqual(why(8, 2, { at: { tejo: f(-10) } }), [
    false,
    "whyEarly",
    "compare-negative-magnitude",
  ]);
  assert.deepEqual(why(11, 0, { cue: [f(-3), f(-8), f(-15), f(6)] }), [
    false,
    "whyMagnitude",
    "compare-negative-magnitude",
  ]);
  assert.deepEqual(why(11, 0, { cue: [f(6), f(-3), f(-8), f(-15)] }), [
    false,
    "whyBackward",
    undefined,
  ]);
  assert.deepEqual(why(11, 0, { cue: [f(15), f(-8), f(-3), f(6)] }), [
    false,
    "whySign",
    "sign-dropped",
  ]);
  // -2.25 against -2.5, read by the digits after the point.
  const w = L.createWorld(10, 1);
  w.acts[2].cast[1].at = M.say(-9, 4, "d");
  assert.deepEqual(why(10, 2, { cue: [f(-9, 4), f(-5, 2), f(-2), f(1, 2)] }, w), [
    false,
    "whyDigits",
    "compare-whole-number-bias",
  ]);
  assert.deepEqual(why(6, 0, { rope: f(-8) }), [false, "whyRope", undefined]);
});

/** Every number that would be accepted for an act, as text a student might read or type. */
function answers(act) {
  const out = new Set();
  const add = (f) => {
    for (const as of ["d", "m", "p", "i"])
      for (const lang of ["en", "es"])
        for (const s of [M.show({ ...f, as }, lang)]) out.add(s.replace("−", "-"));
  };
  const s = L.solution(act);
  Object.values(s.at).forEach(add);
  if (s.rope) add(s.rope);
  s.cue.forEach(add);
  if (act.chalk) for (let n = 1; n <= 12; n++) if (L.chalkFits(act, n)) out.add(String(n));
  return out;
}
test("hints and lines never carry an answer, in either language, for any numbers", () => {
  const words = {
    en: /\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve)\b (parts|marks|units)/i,
    es: /\b(una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|doce)\b (partes|marcas)/i,
  };
  for (let level = 0; level < 12; level++)
    for (const w of worlds(level))
      for (const act of w.acts) {
        const ok = answers(act);
        for (const lang of ["en", "es"]) {
          const lines = [
            ...H.hintLines(act, (k) => STRINGS[lang][k]),
            STRINGS[lang][HELLO[act.key]],
          ];
          lines.forEach((line) => {
            assert.ok(line, `${act.key} ${lang}`);
            for (const n of line.replace(/−/g, "-").match(/-?\d+(?:[.,]\d+)?(?:\/\d+)?/g) || [])
              assert.ok(n === "0" && !ok.has(n), `${lang} "${line}" carries ${n}`);
            assert.ok(!words[lang].test(line), `${lang} "${line}"`);
          });
        }
      }
});

test("both languages say everything, in at most two short sentences", () => {
  assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.es).sort());
  for (const lang of ["en", "es"])
    for (const [k, v] of Object.entries(STRINGS[lang])) {
      const vars = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
      assert.equal(vars(v), vars(STRINGS.en[k]), `${k} placeholders`);
      if (/^(goal|hello|h[12]|why|ok-)/.test(k)) {
        assert.ok(
          (v.match(/[.!?](\s|$)/g) || []).length <= (k === "goal-trap" ? 3 : 2),
          `${lang} ${k}: ${v}`,
        );
        assert.ok(v.length <= 125, `${lang} ${k} is ${v.length} long`);
      }
      assert.ok(!/—/.test(v), `${lang} ${k}`);
    }
  for (const c of L.CATALOG)
    for (const pair of [c.title, c.discovery]) assert.ok(pair.en && pair.es);
});

/** Plays an act once: the winning rate of a habit that never does the mathematics. */
const rate = (level, i, habit) => {
  let won = 0;
  let n = 0;
  for (const w of worlds(level)) {
    const act = w.acts[i];
    if (accept(act, habit(act))) won++;
    n++;
  }
  return won / n;
};
/** What stands in plain sight before "Let go": a flyer on a ladder, or Tejo waiting. */
const inSight = (act) => act.flyers.filter((f) => f.start && !act.dark && !act.wait);
const mirror = (act) => {
  const set = { ...L.startSet(act), chalk: act.chalk ? 12 : 1 };
  for (const f of inSight(act)) {
    if (`cat-${f.who}` in set.at) set.at[`cat-${f.who}`] = M.neg(f.start);
    if (`bar-${f.who}` in set.at) set.at[`bar-${f.who}`] = M.fr(f.start.n, f.start.d);
  }
  return set;
};
test("mirroring by eye wins nothing after level 1: the place must come from the number", () => {
  for (let level = 1; level < 12; level++)
    for (let i = 0; i < 3; i++) {
      const act = L.createWorld(level, 1).acts[i];
      if (act.type !== "fly") continue;
      assert.equal(inSight(act).length, 0, `level ${level + 1} act ${i + 1} shows its answer`);
      assert.equal(rate(level, i, mirror), 0, `level ${level + 1} act ${i + 1}`);
    }
});
test("dropping or always flipping the sign does not win the bracket acts", () => {
  const cat = (v) => (act) => ({ ...L.startSet(act), at: { "cat-brasa": v(act.flyers[0].start) } });
  const size = (f) => M.abs(f);
  for (const i of [1, 2]) {
    assert.ok(rate(2, i, cat(M.neg)) < 0.65, `always the other side, act ${i + 1}`);
    assert.ok(rate(2, i, cat(size)) < 0.65, `digits only, act ${i + 1}`);
  }
  assert.equal(rate(2, 1, cat(M.neg)), 0);
  assert.equal(
    rate(
      2,
      0,
      cat((f) => M.fr(f.n, f.d)),
    ),
    0,
  );
});
test("habits without the mathematics seldom win where the light walks or a rope is let out", () => {
  const limits = { before: 0.35, outside: 0.35, after: 0.45, between: 0.45 };
  for (const [level, i] of [
    [8, 0],
    [8, 1],
    [8, 2],
    [9, 0],
    [9, 1],
    [11, 1],
  ]) {
    const { key, range } = L.createWorld(level, 1).acts[i];
    let sum = 0;
    for (let k = -range; k <= range; k++)
      sum += rate(level, i, () => ({ at: { tejo: M.fr(k) }, chalk: 1 }));
    assert.ok(sum / (2 * range + 1) < limits[key], `${key}: ${sum / (2 * range + 1)}`);
  }
});

/** The game's side of coming back, as game.js does it: the same calls in the same order. */
function visit(level) {
  const save = { objects: {} };
  const id = L.CATALOG[level].id;
  const g = { save, id };
  const arrive = (back) => {
    const go = S.renewal(save, id, g.sim.world, back, g.tl.nodes.length);
    if (go) g.tl.mark("travel", {}, go);
  };
  g.start = (cp) => {
    const all = [0, 1, 2].flatMap((i) => S.shown(save, id, i));
    g.sim = new Simulation(R.rules, L.createWorld(level, 7, S.goes(save, id), all));
    if (cp) g.sim.restore(structuredClone(cp));
    g.tl = new Timeline(g.sim);
    arrive(true);
  };
  g.act = () => L.keyOf(g.sim.world.acts[g.sim.world.i]);
  g.go = (good, ticks = 3000) => {
    const w = g.sim.world;
    S.remember(save, id, w.i, w.acts[w.i]);
    const act = w.acts[w.i];
    const bad = { ...L.startSet(act), rope: M.fr(0), cue: (act.cast || []).map((c) => c.at) };
    const node = g.tl.mark("go", {}, { type: "go", set: good ? goodSet(w) : bad });
    for (let k = 0; k < ticks && g.sim.world.phase === "run"; k++) g.tl.step(0);
    if (g.sim.world.phase === "set") arrive(false);
    return node;
  };
  g.rewind = (node) => {
    g.tl.rewindTo(node);
    arrive(true);
  };
  return g;
}
test("a landing that was seen is never asked again: checkpoint, Time Machine, restart, reload", () => {
  for (let level = 0; level < 12; level++)
    for (let i = 0; i < 3; i++) {
      if (L.fixedAct(level, i)) continue;
      const name = `level ${level + 1} act ${i + 1}`;
      for (const ticks of [90, 3000]) {
        // 90 ticks: paused and left with the flyer still in the air.
        const g = visit(level);
        g.start();
        while (g.sim.world.i < i) g.go(true);
        const cp = structuredClone(g.sim.snapshot());
        const seen = [g.act()];
        const node = g.go(false, ticks);
        g.start(cp);
        assert.equal(g.sim.world.i, i);
        assert.ok(!seen.includes(g.act()), `${name}: back to the checkpoint`);
        // Saved and loaded again, twice over.
        g.save.objects = JSON.parse(JSON.stringify(g.save.objects));
        seen.push(g.act());
        g.go(false, ticks);
        g.start(cp);
        assert.ok(!seen.includes(g.act()), `${name}: a second return`);
        assert.ok(node > 0);
        seen.push(g.act());
        const again = g.go(false, ticks);
        g.rewind(again);
        assert.ok(!seen.includes(g.act()), `${name}: Time Machine`);
        assert.equal(g.sim.world.swings, 0);
        g.start();
        while (g.sim.world.i < i) g.go(true);
        assert.ok(!seen.includes(g.act()), `${name}: started over`);
      }
    }
});
test("coming back by the Time Machine to an earlier act renews the later ones too", () => {
  for (let level = 0; level < 12; level++) {
    const g = visit(level);
    g.start();
    const first = g.go(true);
    while (g.sim.world.i < 1) g.go(true);
    const second = g.act();
    g.go(false);
    g.rewind(first);
    while (g.sim.world.i < 1) g.go(true);
    assert.notEqual(g.act(), second, `level ${level + 1}`);
  }
});
test("the sign's lamps are the ring's lamps, to the very end of the second swing", () => {
  for (const i of [1, 2])
    for (const w of worlds(7)) {
      const sim = new Simulation(R.rules, { ...structuredClone(w), i });
      for (const k of [0, 1]) {
        const act = sim.world.acts[i];
        const before = act.lamps.map((_, n) => !!sim.world.lit[n]);
        sim.apply({ type: "go", set: goodSet(sim.world) });
        assert.deepEqual(
          act.lamps.map((_, n) => R.lampOn(sim.world, n)),
          before,
        );
        const { res, end } = sim.world.run;
        for (let t = 0; t < end - 1; t++) sim.step(0);
        assert.deepEqual(
          act.lamps.map((_, n) => R.lampOn(sim.world, n)),
          res.lit.map(Boolean),
        );
        if (k)
          assert.deepEqual(
            act.lamps.map((_, n) => R.lampOn(sim.world, n)),
            act.lamps.map((_, n) => act.goal.includes(n)),
          );
        sim.step(0);
      }
    }
});
test("the winning lines are true for every place that wins", () => {
  for (const w of worlds(8))
    for (const act of w.acts)
      for (const [f, v] of marks(act.range, 1)) {
        if (!accept(act, { at: { tejo: f } })) continue;
        const [rana, pico] = act.cast.map((c) => val(c.at));
        if (act.key === "before") assert.ok(v < pico && rana < v, "after Rana, before Pico");
        if (act.key === "after") assert.ok(v > rana && v < pico);
        if (act.key === "outside") assert.ok(v > rana && v < pico);
      }
  // In "before" Rana is lit first of all, so no line may say Tejo was.
  assert.ok(!/first/i.test(STRINGS.en["ok-before"]) && !/primer/i.test(STRINGS.es["ok-before"]));
  assert.ok(!/first/i.test(STRINGS.en.whyLate) && !/primer/i.test(STRINGS.es.whyLate));
});
test("after a miss the troupe says two short sentences, and the words are a student's", () => {
  for (const lang of ["en", "es"]) {
    assert.ok(
      STRINGS[lang].again.match(/[.!?](\s|$)/g).length <= 2 && STRINGS[lang].again.length < 60,
    );
    for (const [k, v] of Object.entries(STRINGS[lang])) {
      assert.ok(
        !/\bpays? out\b|chalk split|size of digits|\bLuz\b/i.test(v.replace(/\bluz\b/g, "")),
        `${lang} ${k}: ${v}`,
      );
      assert.ok(!/\d,\d/.test(v), `${lang} ${k} has a decimal comma`);
    }
  }
  assert.ok(/standing there/.test(STRINGS.en.byeFinale) && STRINGS.es.byeFinale);
});

/** Every setting worth writing on a crib sheet for one act: what wins it in some world. */
function cribs(act) {
  const out = [];
  if (act.type === "spot") {
    for (const n of act.chalk ? [2, 3, 4, 5, 7, 8, 9, 10, 11, 12] : [1])
      for (let k = -act.range * n; k <= act.range * n; k++)
        out.push({ at: { tejo: M.fr(k, n) }, chalk: n });
  } else if (act.key === "trap")
    for (let k = -12; k <= 12; k++)
      out.push({ at: { "bar-brasa": M.fr(k), "cat-brasa": M.fr(-k) }, chalk: 1 });
  else if (act.key === "plan")
    for (let b = -12; b <= 12; b++)
      for (let l = -12; l <= 12; l++)
        out.push({
          at: {
            "bar-brasa": M.fr(b),
            "cat-brasa": M.fr(-b),
            "bar-luz": M.fr(l),
            "cat-luz": M.fr(-l),
          },
          chalk: 1,
        });
  else if (act.key === "middle")
    for (let n = 2; n <= 12; n++)
      for (let k = -3 * n; k <= 0; k++)
        out.push({ at: { "bar-brasa": M.fr(k, n), "cat-brasa": M.fr(-k, n) }, chalk: n });
  else if (act.type === "rope")
    for (let k = 0; k <= act.range * 4; k++) {
      if (!act.lamps) out.push({ at: {}, rope: M.fr(k, 4) });
      else if (k % 2 === 0)
        for (let q = 0; q < k; q += 2) out.push({ at: {}, rope: M.fr(k, 4), next: M.fr(q, 4) });
    }
  else for (const n of act.chalk ? [10, 12] : [1]) out.push({ ...L.solution(act), chalk: n });
  return out;
}
const winsAll = (act, set) => {
  if (!act.lamps) return accept(act, set);
  const lit = R.judge(act, R.clean(act, set), [], 0).lit;
  return R.judge(act, R.clean(act, { ...set, rope: set.next }), lit, 1).ok;
};
/** The one setting that wins an act most often over `n` seeds, and how often. */
function bestFixed(level, i, n) {
  const list = Array.from(
    { length: n },
    (_, s) => L.createWorld(level, s * 131 + 7, 1 + (s % 5)).acts[i],
  );
  const wide =
    ["spot", "rope"].includes(list[0].type) || ["trap", "plan", "middle"].includes(list[0].key);
  const count = new Map();
  if (wide) {
    let best = 0;
    let say = "";
    for (const set of cribs(list[0])) {
      let won = 0;
      for (const act of list) if (winsAll(act, set)) won++;
      if (won > best) [best, say] = [won, JSON.stringify(set)];
    }
    return { rate: best / n, say };
  }
  // One exact answer each: the commonest answer is the best crib.
  for (const act of list) {
    const { at, cue } = L.solution(act);
    const key = JSON.stringify({ at, cue: cue.map((v) => M.fr(v.n, v.d)) });
    count.set(key, (count.get(key) || 0) + 1);
  }
  const [say, best] = [...count].sort((a, b) => b[1] - a[1])[0];
  return { rate: best / n, say };
}
test("no fixed answer passes the acts of order and distance, and no fixed trio the level", () => {
  let trio = 1;
  for (const i of [0, 1, 2]) {
    const b = bestFixed(8, i, 1000);
    assert.ok(b.rate <= 0.25, `act ${i + 1}: ${b.say} wins ${b.rate}`);
    trio *= b.rate;
  }
  assert.ok(trio <= 0.03);
  // The three together, counted and not multiplied: every trio that could matter.
  const n = 1000;
  const list = Array.from({ length: n }, (_, s) => L.createWorld(8, s * 131 + 7, 1 + (s % 5)));
  const wins = [0, 1, 2].map((i) =>
    marks(12, 1).map(([f]) => list.map((w) => accept(w.acts[i], { at: { tejo: f } }))),
  );
  let worst = 0;
  for (const a of wins[0])
    for (const b of wins[1])
      for (const c of wins[2]) {
        let won = 0;
        for (let s = 0; s < n; s++) if (a[s] && b[s] && c[s]) won++;
        worst = Math.max(worst, won / n);
      }
  assert.ok(worst <= 0.03, `a fixed trio wins ${worst}`);
});

test("a crib sheet of three fixed answers hardly ever passes any level", () => {
  for (let level = 0; level < 12; level++) {
    const all = [0, 1, 2].map((i) => bestFixed(level, i, 200).rate);
    assert.ok(all[0] * all[1] * all[2] <= 0.05, `level ${level + 1}: ${all}`);
  }
});
