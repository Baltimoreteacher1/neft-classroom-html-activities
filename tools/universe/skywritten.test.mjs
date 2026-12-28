// Skywritten: every stretch recomputed from its published numbers alone, wrong ideas
// checked against the sky, and a bot that plays all twelve levels through the real rules.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const at = (p) => fileURLToPath(new URL(`../../math/games/universe/${p}`, import.meta.url));
const { IN, Simulation } = await import(at("runtime/sim.js"));
const { Timeline } = await import(at("runtime/timeline.js"));
const L = await import(at("games/skywritten/levels.js"));
const M = await import(at("games/skywritten/math.js"));
const R = await import(at("games/skywritten/rules.js"));
const H = await import(at("games/skywritten/hints.js"));
const { STRINGS } = await import(at("games/skywritten/strings.js"));
const { CATALOG } = await import(at("games/skywritten/catalog.js"));
const taxonomy = JSON.parse(
  readFileSync(
    fileURLToPath(new URL("../../data/misconception-labels.json", import.meta.url)),
    "utf8",
  ),
);
const SEEDS = 500;
const FILES = [
  "catalog",
  "game",
  "hints",
  "icons",
  "levels",
  "math",
  "nela",
  "props",
  "render",
  "rules",
  "scenery",
  "strings",
  "view",
];
const source = Object.fromEntries(
  FILES.map((f) => [f, readFileSync(at(`games/skywritten/${f}.js`), "utf8")]),
);

const sim = (level, seed = 1) => new Simulation(R.rules, L.createWorld(level, seed));
const near = (a, b) => Math.abs(a - b) < 1e-9;
const each = (fn) => L.LEVELS.forEach((lv, l) => lv.scenes.forEach((sc, s) => fn(lv, l, sc, s)));
/** The world of one stretch, authored (seed 0) or drawn. */
function stretch(l, s, seed) {
  const w = L.createWorld(l, seed * 7919 + 13);
  L.setScene(w, s, seed > 0);
  return w;
}
const say =
  (lang) =>
  (key, vars = {}) => {
    assert.ok(key in STRINGS[lang], `${lang}.${key}`);
    return STRINGS[lang][key].replace(/\{(\w+)\}/g, (_, k) => {
      assert.ok(k in vars, `${key} needs {${k}}`);
      return vars[k];
    });
  };

// ---------- an independent solver: the scene's published numbers, no game math ----------
/** What a student who worked it out would set. */
function solve(sc) {
  const d = sc.d;
  const acts = [];
  const tie = (lead, foll) => acts.push({ type: "tie", lead, foll });
  const put = (mast, w, h = 0) => acts.push({ type: "place", mast, w, h });
  const text = (l, a) => `${l} = ${a}w`;
  let rules;
  switch (sc.k) {
    case "post":
      if (sc.tie) tie("nela", "heron");
      put(0, d.h / d.a, d.h);
      break;
    case "call":
      acts.push({ type: "untie" });
      tie("nela", Object.keys(sc.kites)[0]);
      put(0, d.h / d.a, d.h);
      break;
    case "knot":
      if (sc.tie) tie("nela", "heron");
      put(0, d.w, d.a * d.w);
      break;
    case "chain":
    case "top":
      {
        // The lower bell belongs to the kite that answers Nela.
        const low = sc.k === "chain" ? sc.masts[0].bells[0].who : "heron";
        const high = low === "heron" ? "swift" : "heron";
        tie("nela", low);
        tie(low, high);
        put(0, d.h2 / d.a1 / d.a2);
      }
      break;
    case "cloud":
      put(0, 4, 4 * d.h1);
      put(1, 6, 6 * d.h1);
      break;
    case "bar":
      put(0, d.gap / (d.a1 - d.a2), (d.gap / (d.a1 - d.a2)) * d.a2);
      break;
    case "list":
      put(1, d.h2 / d.a, d.h2);
      put(0, d.w1, d.w1 * d.a);
      put(1, d.h2 / d.a, d.h2);
      break;
    case "log":
      rules = [{ kite: "heron", text: text("h", sc.log[0][1] / sc.log[0][0]) }];
      break;
    case "meet": {
      // A kite's own bell and the two-color one: which idea goes through both?
      const both = sc.masts.find((m) => m.bells[0].who === "both");
      rules = ["heron", "swift"].map((kite) => {
        const own = sc.masts.find((m) => m.bells[0].who === kite);
        const l = kite[0];
        return {
          kite,
          text: near(own.h / own.w, both.h / both.w)
            ? text(l, own.h / own.w)
            : `${l} = w + ${own.h - own.w}`,
        };
      });
      break;
    }
    case "four":
      rules = [
        { kite: "heron", text: text("h", d.pts[0][1] / d.pts[0][0]) },
        { kite: "swift", text: text("s", d.pts[2][1] / d.pts[2][0]) },
      ];
      break;
    case "pair":
      rules = [{ kite: "heron", text: text("h", d.h1 / d.w1) }];
      break;
    case "solve":
      put(0, d.h / d.a, d.h);
      rules = [{ kite: "heron", text: text("h", d.a) }];
      break;
    case "under": {
      const heron = d.a1 * d.w + d.b;
      const ok = heron <= d.h ? "heron" : "swift";
      acts.push({ type: "pick", kite: ok });
      put(0, d.w, ok === "heron" ? heron : d.a2 * d.w);
      break;
    }
    case "shelf": {
      const p = Math.floor((d.h - d.b) / d.a1 + 1e-9);
      const q = Math.floor(d.h / d.a2 + 1e-9);
      acts.push({ type: "pick", kite: p > q ? "heron" : "swift" });
      put(0, Math.max(p, q));
      break;
    }
    case "lantern":
      put(0, Math.ceil(d.n1 / d.a1));
      put(1, Math.ceil(d.n2 / d.a2));
      break;
    case "great":
      put(0, Math.ceil(d.n / (d.a * d.b)));
      rules = [{ kite: "long", text: text("s", d.a * d.b) }];
      break;
  }
  acts.push({ type: "fly", ...(rules ? { rules } : {}) });
  return acts;
}
const setUp = (w, acts) => {
  for (const a of acts)
    if (a.type !== "fly" || a.rules) R.rules.apply(w, a.type === "fly" ? { type: "noop" } : a, []);
  for (const a of acts) for (const r of a.rules || []) R.rules.apply(w, { type: "rule", ...r }, []);
  return R.judge(w.sc, w.set);
};
/** Walk right until the stretch is settled; every event it raised. */
function walk(s, most = 700) {
  const ev = [];
  for (let i = 0; i < most; i++) {
    s.step(IN.RIGHT);
    s.drain(ev);
    if (ev.some((e) => e.type === "outcome")) break;
  }
  return ev;
}

test("equations: the same rule in any form is one rule, and junk is refused with a reason", () => {
  const rule = (t, letters = ["w"]) => M.parseRule(t, "h", letters);
  for (const t of [
    "h = 2.5w",
    "h=2,5w",
    "2.5w = h",
    "h = w × 2.5",
    "h=2.5*w",
    "h = 5/2 w",
    "h = 2.50w",
    "h=2.5·w",
    "h/w = 2.5",
    "2.5 = h/w",
    "2h/w = 5",
    "w/h = 0.4",
    "h = 2 1/2w",
    "h = 2 1/2 w",
    "h=2½w",
    "2 1/2 = h/w",
  ]) {
    const r = rule(t);
    assert.ok(!r.error, `${t}: ${r.error}`);
    assert.ok(near(M.val(r.rule.a), 2.5) && r.rule.b[0] === 0 && r.lead === "w", t);
  }
  const plus = rule("h = w + 2");
  assert.ok(M.val(plus.rule.a) === 1 && M.val(plus.rule.b) === 2);
  for (const [t, e] of [
    ["", "empty"],
    ["2.5w", "equals"],
    ["h = 2.5t", "letter"],
    ["h = 2 5w", "read"],
    ["h = 2 1/0w", "read"],
    ["h = 2 5/2w", "mixed"],
    ["h = 2 2/2w", "mixed"],
    ["h = 2,500w", "comma"],
    ["h = 2,500 w", "comma"],
    ["h = 20", "const"],
    ["h = 0w + 20", "const"],
    ["h/w = w", "read"],
    ["h = 5/w", "read"],
    ["h/w + 1 = 2.5", "read"],
  ])
    assert.equal(rule(t).error, e, t);
  assert.equal(M.parseRule("s = 3h", "s", ["w", "h"]).lead, "h");
});

test("every stretch: 500 number sets are fair, solvable by hand, and never start solved", () => {
  each((lv, l, _sc, s) => {
    const kinds = new Set();
    for (let seed = 0; seed <= SEEDS; seed++) {
      const w = stretch(l, s, seed);
      const { sc } = w;
      kinds.add(JSON.stringify(sc.d));
      const where = `${lv.id}.${s} seed ${seed} ${JSON.stringify(sc.d)}`;
      if (sc.k === "free") continue;
      assert.ok(!L.startsSolved(sc), `${where} starts solved`);
      const start = stretch(l, s, seed);
      if (!R.missing(start.sc, start.set))
        assert.ok(!R.judge(start.sc, start.set).ok, `${where}: doing nothing wins`);
      const res = setUp(w, solve(sc));
      assert.ok(res.ok, `${where}: ${res.key} ${JSON.stringify(w.set)}`);
      for (const m of [...w.set.masts, ...sc.masts])
        assert.ok(m.w >= 0 && m.w <= sc.W && (m.h ?? 0) <= sc.top, where);
    }
    if (L.LEVELS[l].scenes[s].first().k !== "free")
      assert.ok(kinds.size >= 5, `${lv.id}.${s}: only ${kinds.size} sets`);
  });
});

test("no guess pays: of all the places a mast can stand, only the worked-out ones ring", () => {
  each((lv, l, _sc, s) => {
    for (let seed = 0; seed <= 60; seed++) {
      const w = stretch(l, s, seed);
      const { sc } = w;
      if (
        !["post", "call", "knot", "chain", "top", "solve", "shelf", "bar", "under"].includes(sc.k)
      )
        continue;
      setUp(w, solve(sc));
      const right = { ...w.set.masts[0] };
      const m = sc.masts[0];
      let good = 0;
      let all = 0;
      const gw = sc.snapW || 0.5;
      const gh = sc.snapH || 0.5;
      for (let x = m.mw ? gw : right.w; x <= (m.mw ? sc.W : right.w); x += gw)
        for (
          let y = m.mh ? gh : right.h;
          y <= (m.mh ? sc.top - Math.max(0, ...m.bells.map((b) => b.up)) : right.h);
          y += gh
        ) {
          w.set.masts[0] = { w: x, h: y };
          all++;
          if (R.judge(sc, w.set).ok) {
            good++;
            assert.ok(
              near(x, right.w) && near(y, right.h),
              `${lv.id}.${s} seed ${seed}: (${x}, ${y}) also rings`,
            );
          }
        }
      assert.equal(good, 1, `${lv.id}.${s} seed ${seed}`);
      assert.ok(all >= 8, `${lv.id}.${s}: only ${all} places`);
    }
  });
});

test("wrong ideas fail for every set, and the slip is named only when the set-up shows it", () => {
  const allowed = new Set([
    "coord-xy-swapped",
    "op-added-instead-of-multiplied",
    "ratio-inverted",
    "op-multiplied-instead-of-divided",
  ]);
  for (const t of allowed) assert.ok(taxonomy.tags[t], t);
  const seen = new Set();
  const miss = (w, acts, where) => {
    const r = setUp(w, acts);
    assert.ok(!r.ok, `${where} won`);
    if (r.tag) {
      assert.ok(allowed.has(r.tag), r.tag);
      seen.add(r.tag);
    }
    return r;
  };
  each((lv, l, _sc, s) => {
    for (let seed = 0; seed <= SEEDS; seed++) {
      const fresh = () => stretch(l, s, seed);
      const { sc } = fresh();
      const d = sc.d;
      const where = `${lv.id}.${s} seed ${seed}`;
      if (sc.k === "log") {
        const [w1, h1] = [sc.masts[0].w, sc.masts[0].h];
        const add = miss(
          fresh(),
          [{ type: "fly", rules: [{ kite: "heron", text: `h = w + ${h1 - w1}` }] }],
          `${where} additive`,
        );
        assert.equal(add.tag, "op-added-instead-of-multiplied");
        assert.equal(add.key, "whyAddFirst");
        const flip = miss(
          fresh(),
          [
            {
              type: "fly",
              rules: [
                {
                  kite: "heron",
                  text: `h = ${w1}/${h1}w`.replace(
                    /(\d+)\/(\d+\.5)w/,
                    (_, p, q) => `${p * 2}/${q * 2}w`,
                  ),
                },
              ],
            },
          ],
          `${where} turned over`,
        );
        assert.equal(flip.tag, "ratio-inverted", where);
      }
      if (sc.k === "chain" || sc.k === "top") {
        const place = { type: "place", mast: 0, w: d.w, h: 0 };
        miss(
          fresh(),
          [
            place,
            { type: "tie", lead: "nela", foll: "heron" },
            { type: "tie", lead: "nela", foll: "swift" },
          ],
          `${where} both on Nela`,
        );
        miss(fresh(), [place, { type: "tie", lead: "nela", foll: "swift" }], `${where} one kite`);
        if (sc.k === "chain")
          miss(
            fresh(),
            [
              place,
              { type: "tie", lead: "nela", foll: d.first === "heron" ? "swift" : "heron" },
              { type: "tie", lead: d.first === "heron" ? "swift" : "heron", foll: d.first },
            ],
            `${where} chain in the wrong order`,
          );
      }
      if (sc.k === "call") {
        const id = Object.keys(sc.kites)[0];
        const r = miss(
          fresh(),
          [
            { type: "untie" },
            { type: "tie", lead: id, foll: "nela" },
            { type: "place", mast: 0, w: d.w, h: d.h },
          ],
          `${where} backward`,
        );
        assert.equal(r.key, "whyDragged");
        assert.equal(r.tag, undefined);
      }
      if (sc.k === "list") {
        const r = miss(
          fresh(),
          [
            { type: "place", mast: 0, w: Math.min(sc.W, d.h1), h: d.w1 },
            { type: "place", mast: 1, w: Math.min(sc.W, d.h2), h: d.w2 },
          ],
          `${where} swapped`,
        );
        if (Math.max(d.h1, d.h2) <= sc.W) assert.equal(r.tag, "coord-xy-swapped", where);
      }
      if (sc.k === "meet") {
        // Both rules ring the shared bell, so each idea on the other kite still fails.
        const rules = solve(sc).at(-1).rules;
        const flip = (t, l) => t.replace(/^\w/, l);
        miss(
          fresh(),
          [
            {
              type: "fly",
              rules: [
                { kite: "heron", text: flip(rules[1].text, "h") },
                { kite: "swift", text: flip(rules[0].text, "s") },
              ],
            },
          ],
          `${where} traded`,
        );
        for (const { text } of rules)
          miss(
            fresh(),
            [
              {
                type: "fly",
                rules: [
                  { kite: "heron", text: flip(text, "h") },
                  { kite: "swift", text: flip(text, "s") },
                ],
              },
            ],
            `${where} one rule twice`,
          );
      }
      if (sc.k === "four") {
        // The two bells that look closest do not share a kite.
        assert.ok(L.nearestPairMisleads(sc), where);
        miss(
          fresh(),
          [
            {
              type: "fly",
              rules: [
                { kite: "heron", text: `h = ${d.a}w` },
                { kite: "swift", text: `s = ${d.a}w` },
              ],
            },
          ],
          `${where} one rate twice`,
        );
      }
      if (sc.k === "lantern") {
        miss(
          fresh(),
          [
            { type: "place", mast: 0, w: Math.floor(d.n1 / d.a1) },
            { type: "place", mast: 1, w: Math.floor(d.n2 / d.a2) },
          ],
          `${where} rounded down`,
        );
      }
      if (sc.k === "great") {
        const r = miss(
          fresh(),
          [
            { type: "place", mast: 0, w: sc.W },
            { type: "fly", rules: [{ kite: "long", text: `s = ${d.a + d.b}w` }] },
          ],
          `${where} rates added`,
        );
        assert.equal(r.tag, "op-added-instead-of-multiplied");
      }
      if (sc.k === "under") {
        // The other kite is lost before the bell, wherever the bell hangs.
        const kite = d.a1 * d.w + d.b <= d.h ? "swift" : "heron";
        for (const h of [d.h, d.up, d.a1 * d.w])
          miss(
            fresh(),
            [
              { type: "pick", kite },
              { type: "place", mast: 0, w: d.w, h },
            ],
            `${where} the lost kite`,
          );
      }
      if (sc.k === "shelf") {
        for (const kite of ["heron", "swift"])
          miss(
            fresh(),
            [
              { type: "pick", kite },
              { type: "place", mast: 0, w: sc.W },
            ],
            `${where} as far as it goes`,
          );
      }
    }
  });
  assert.ok(seen.size >= 3, [...seen].join());
});

test("guided walking settles every stretch without a held key", () => {
  for (let l = 0; l < 12; l++) {
    const s = sim(l, 3);
    const ev = [];
    for (let k = 0; k < 90 && s.world.end < 2; k++) {
      if (s.world.phase === "set") for (const a of solve(s.world.sc)) s.apply(a);
      s.apply({ type: "walk" });
      for (let i = 0; i < 60; i++) {
        s.step(0);
        s.drain(ev);
      }
    }
    assert.equal(s.world.end, 2, `level ${l + 1}`);
    assert.ok(ev.filter((e) => e.type === "outcome").every((e) => e.ok));
  }
});

test("two kites in a chain are accepted where one would do", () => {
  const w = stretch(7, 1, 0);
  const r = setUp(w, [
    {
      type: "fly",
      rules: [
        { kite: "heron", text: "h = 4w" },
        { kite: "swift", text: "s = 3.5h" },
      ],
    },
  ]);
  assert.ok(r.ok && r.vars.chain, JSON.stringify(r));
});

test("a bot plays every level with real ticks, authored and new numbers", () => {
  for (let l = 0; l < 12; l++)
    for (const fresh of [0, 1, 2]) {
      const s = sim(l, 40 + fresh);
      if (fresh) s.apply({ type: "renumber", salt: fresh });
      const ev = [];
      for (let k = 0; k < L.LEVELS[l].scenes.length; k++) {
        const w = s.world;
        const si = w.si;
        if (w.sc.k !== "free") for (const a of solve(w.sc)) s.apply(a);
        for (let i = 0; i < 1000 && s.world.si === si && s.world.end < 2; i++) {
          s.step(IN.RIGHT);
          s.drain(ev);
        }
      }
      assert.ok(
        ev.some((e) => e.type === "complete"),
        `level ${l + 1} did not finish`,
      );
      assert.ok(
        ev.filter((e) => e.type === "outcome").every((e) => e.ok),
        `level ${l + 1}`,
      );
      for (const e of ev)
        if (e.type === "outcome") assert.ok(e.key in STRINGS.en && e.key in STRINGS.es, e.key);
    }
});

/** A wrong set-up that still launches: everything moved, nothing right. */
function wrong(sc) {
  const acts = [];
  const low = sc.tie?.find((k) => sc.kites[k]);
  if (sc.tie) acts.push({ type: "untie" }, { type: "tie", lead: "nela", foll: low });
  if (sc.choose) acts.push({ type: "pick", kite: "heron" });
  sc.masts.forEach((m, i) => {
    if (m.mw || m.mh) acts.push({ type: "place", mast: i, w: i ? 2.5 : 1.5, h: m.mh ? 2 : m.h });
    if (m.peg) acts.push({ type: "place", mast: i, w: i ? 1 : 2 });
    if (m.peg && sc.k !== "lantern") acts.push({ type: "place", mast: i, w: 4 });
  });
  acts.push({
    type: "fly",
    ...(sc.write
      ? {
          rules: sc.write.map((kite) => ({
            kite,
            text: `${kite === "heron" ? "h" : "s"} = 0.5w`,
          })),
        }
      : {}),
  });
  return acts;
}

test("any miss plays out, then other numbers: a seen answer never wins again", () => {
  each((lv, l, _sc, s) => {
    for (let seed = 0; seed < 12; seed++) {
      const g = sim(l, seed + 5);
      L.setScene(g.world, s, seed > 0);
      if (g.world.sc.k === "free") return;
      for (let go = 1; go <= 4; go++) {
        const { sc } = g.world;
        const where = `${lv.id}.${s} seed ${seed} go ${go}`;
        const seen = L.answer(sc);
        const right = solve(sc);
        for (const a of wrong(sc)) g.apply(a);
        assert.equal(g.world.phase, "fly", `${where} did not launch`);
        const out = walk(g).find((e) => e.type === "outcome");
        assert.ok(out && !out.ok, where);
        assert.ok(out.key in STRINGS.en, out.key);
        assert.equal(g.world.misses, go);
        g.apply({ type: "down" });
        assert.equal(g.world.phase, "set");
        assert.notEqual(L.answer(g.world.sc), seen, `${where}: the answer came straight back`);
        // Only the torn list keeps its silk: reading a graph is the lesson there.
        assert.equal(g.world.silks.length, sc.k === "list" ? 1 : 0, where);
        const copy = JSON.parse(JSON.stringify(g.world));
        for (const a of right) R.rules.apply(copy, a, []);
        assert.ok(!R.judge(copy.sc, copy.set).ok, `${where}: the last answer still wins`);
      }
      // And it can still be won from here.
      for (const a of solve(g.world.sc)) g.apply(a);
      assert.ok(
        walk(g).find((e) => e.type === "outcome")?.ok,
        `${lv.id}.${s} seed ${seed} is stuck`,
      );
    }
  });
});

test("coming back by checkpoint, reload, restart or Time Machine deals other numbers", () => {
  each((lv, l, _sc, s) => {
    const before = stretch(l, s, 0);
    if (before.sc.k === "free") return;
    for (let salt = 1; salt <= 60; salt++) {
      const s0 = new Simulation(R.rules, stretch(l, s, 0));
      const kept = s0.snapshot();
      const answers = [];
      for (const a of wrong(s0.world.sc)) s0.apply(a);
      // The answer counts as watched from the launch, not from the landing.
      answers.push(L.answer(s0.world.sc));
      const { old } = s0.world;
      assert.deepEqual(old[s], answers, `${lv.id}.${s}`);
      s0.restore(kept);
      s0.apply({ type: salt % 2 ? "again" : "renumber", salt, old: structuredClone(old) });
      assert.ok(!answers.includes(L.answer(s0.world.sc)), `${lv.id}.${s} salt ${salt}`);
      assert.equal(s0.world.phase, "set");
      // Going on from an earlier stretch does not bring the watched numbers back either.
      s0.restore(kept);
      s0.apply({ type: "known", old: structuredClone(old) });
      L.setScene(s0.world, s, s0.world.fresh);
      assert.ok(!answers.includes(L.answer(s0.world.sc)), `${lv.id}.${s} by the way back`);
    }
  });
  // The game must take that road from all four doors, and remember it in the save.
  const { game } = source;
  assert.match(game, /onLevelStart\(index, resumed\) \{[\s\S]*?if \(resumed\) this\.comeBack\(\)/);
  assert.match(game, /this\.tries\[index\] \|\| past\) this\.deal\("renumber"\)/);
  assert.match(game, /onRewind\(\) \{[\s\S]*?this\.comeBack\(\)/);
  assert.match(
    game,
    /case "gust":[\s\S]{0,200}this\.watched\(\)\[w\.si\] = [\s\S]{0,60}this\.persist\(\)/,
  );
});

// ---------- ways to win without the mathematics ----------
/** A small seeded source of guesses, apart from the game's own. */
function dice(seed) {
  let x = seed >>> 0 || 1;
  const next = () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
  return {
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    one: (l) => l[Math.floor(next() * l.length)],
  };
}
const COMMON = [1.5, 2, 2.5, 3, 4, 5, 6];
const KITES = ["heron", "swift"];
/** The printed numbers of a stretch: its signs and its bells. */
const printed = (sc) =>
  [
    ...sc.masts.flatMap((m) => [
      m.mw ? 0 : m.w,
      ...m.bells.map((b) => (m.mh ? 0 : m.h + b.up)),
      m.reach || 0,
    ]),
    sc.shelf || 0,
    ...Object.values(sc.kites).flatMap((k) => [M.val(k.a), M.val(k.b)]),
  ].filter((x) => x > 0);
const ties = (d, sc) => {
  if (!sc.tie) return [];
  const ids = Object.keys(sc.kites);
  const [p, o] = d.one([ids, [...ids].reverse()]);
  return [
    { type: "untie" },
    { type: "tie", lead: "nela", foll: p },
    ...(o ? [{ type: "tie", lead: p, foll: o }] : []),
  ];
};
/** Set every free thing by `place(mast)` and every ribbon by `rate()`; the ties and the kite by luck. */
const setAll = (d, sc, place, rate) => [
  ...ties(d, sc),
  ...(sc.choose ? [{ type: "pick", kite: d.one(KITES) }] : []),
  ...sc.masts.flatMap((m, mast) => (m.mw || m.mh ? [{ type: "place", mast, ...place(m) }] : [])),
  {
    type: "fly",
    ...(sc.write
      ? {
          rules: sc.write.map((kite) => ({
            kite,
            // 9-4's first level prints the rate; copying it is the easy half.
            text: `${kite === "heron" ? "h" : "s"} = ${sc.k === "solve" ? sc.d.a : rate()}w`,
          })),
        }
      : {}),
  },
];
const anywhere = (d, sc) => (m) => ({
  w: m.mw ? d.int(1, sc.W * 2) / (sc.snapW === 1 ? 1 : 2) : m.w,
  h: m.mh ? d.int(1, Math.floor(sc.top)) : m.h,
});
const CHEATS = {
  "set everything by luck": (d, w) => setAll(d, w.sc, anywhere(d, w.sc), () => d.one(COMMON)),
  "copy numbers that are printed": (d, w) => {
    const nums = printed(w.sc);
    return setAll(
      d,
      w.sc,
      () => ({ w: d.one(nums), h: d.one(nums) }),
      () => d.one(nums),
    );
  },
  "as far and as high as it goes": (d, w) =>
    setAll(
      d,
      w.sc,
      (m) => ({ w: m.mw ? w.sc.W : m.w, h: w.sc.shelf || w.sc.top }),
      () => d.one(COMMON),
    ),
  "slide the bell to the old silk": (d, w) => {
    const { sc } = w;
    const l = w.silks[0];
    if (!l) return CHEATS["set everything by luck"](d, w);
    const a = M.val(l.a);
    return setAll(
      d,
      sc,
      (m) => {
        const x = m.mw ? d.int(1, sc.W * 2) / 2 : m.w;
        return m.mh ? { w: x, h: a * x } : { w: m.h / a, h: m.h };
      },
      () => a,
    );
  },
  "use the last flight's right answer": (d, w, last) =>
    last ? solve(last) : CHEATS["set everything by luck"](d, w),
};
/** Share of students who have won within 1 and within 3 flights by `cheat`. */
function luck(l, s, cheat, n = 400) {
  const won = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const w = stretch(l, s, i % 2 ? i : 0);
    w.rng = (i * 104729 + 7) >>> 0;
    const d = dice(i * 7907 + 11);
    let last = null;
    for (let go = 0; go < 3; go++) {
      const { sc } = w;
      w.set = L.freshSet(sc);
      for (let k = 0; k < 40 && w.phase === "set"; k++)
        for (const a of cheat(d, w, last)) R.rules.apply(w, a, []);
      if (w.phase === "set") break; // the stand refused it every time
      last = sc;
      if (R.judge(sc, w.set).ok) {
        for (let k = go; k < 3; k++) won[k]++;
        break;
      }
      // The same landing as after a real walk, without the walk.
      w.phase = "over";
      R.rules.apply(w, { type: "down" }, []);
    }
  }
  return won.map((x) => x / n);
}

test("no strategy that skips the mathematics pays: about 15% at most at first, a third by the third flight", () => {
  const table = [];
  each((lv, l, spec, s) => {
    const { k } = spec.first();
    if (k === "free") return;
    for (const name in CHEATS) {
      // Reading new pairs off the old silk is what the torn list teaches.
      if (k === "list" && name.startsWith("slide")) continue;
      const [one, , three] = luck(l, s, CHEATS[name]);
      table.push(
        `${lv.id}.${s + 1} ${name}: ${Math.round(one * 100)}% / ${Math.round(three * 100)}%`,
      );
      // Easy openings leave fewer places to choose from; the free choice of 9-3 Stretch must not add to that.
      const [p, q] = k === "pair" ? [0.09, 0.21] : [0.12, 0.3];
      assert.ok(one < p && three < q, table.at(-1));
    }
    // One favorite answer, the best there is, given every time.
    const count = {};
    for (let seed = 1; seed <= 3000; seed++) {
      const key = L.answer(stretch(l, s, seed).sc);
      count[key] = (count[key] || 0) + 1;
    }
    const top = Math.max(...Object.values(count)) / 3000;
    table.push(`${lv.id}.${s + 1} always the likeliest answer: ${Math.round(top * 100)}%`);
    assert.ok(top < (k === "pair" ? 0.1 : 0.15), table.at(-1));
  });
  if (process.env.SKY_TABLE) console.log(table.join("\n"));
});

test("new numbers after a miss are as hard as the first ones, no harder", () => {
  const load = (sc) => {
    const d = sc.d;
    const rates = [d.a, d.a1, d.a2, ["four", "great"].includes(sc.k) ? d.b : 0].filter(Boolean);
    const heights = [
      ...sc.masts.flatMap((m) => [m.reach || 0, ...m.bells.map((b) => (m.mh ? 0 : m.h + b.up))]),
      ...[d.h, d.h1, d.h2].filter(Boolean),
    ];
    const posts = [
      sc.k === "shelf" ? Number(L.answer(sc).split(" ")[1]) : 0,
      d.w,
      d.w1,
      d.w2,
      d.p,
      d.q,
      d.last,
      ...(d.ws || []),
    ].filter(Boolean);
    const all = [...rates, ...heights, ...posts];
    return {
      rate: Math.max(...rates),
      start: ["shelf", "under"].includes(sc.k) ? d.b : 0,
      gap: d.gap || 0,
      high: Math.max(sc.shelf || 0, ...heights),
      far: Math.max(0, ...posts),
      halves: all.filter((x) => x % 1).length,
      half: posts.some((x) => x % 1),
    };
  };
  each((lv, l, spec, s) => {
    if (spec.first().k === "free") return;
    const first = load(spec.first());
    const seen = [];
    for (let seed = 1; seed <= SEEDS * 2; seed++) {
      const { sc } = stretch(l, s, seed);
      const x = load(sc);
      const where = `${lv.id}.${s + 1} first ${JSON.stringify(first)}, then ${JSON.stringify(sc.d)}`;
      seen.push(x.high);
      for (const k of ["rate", "far"])
        assert.ok(x[k] <= first[k] + 2, `${where}: another times table, ${k}`);
      for (const k of ["high", "start", "gap"])
        assert.ok(x[k] <= first[k] * 1.5, `${where}: much bigger ${k}`);
      if (sc.k === "bar") assert.ok(sc.d.w < sc.W, `${where}: the bar fits at the last post`);
      if (!first.halves) assert.equal(x.halves, 0, `${where}: a decimal the first did not have`);
      if (!first.half) assert.ok(!x.half, `${where}: a half post`);
    }
    // And no giveaway either: the usual result is not tiny beside the first one.
    seen.sort((a, b) => a - b);
    assert.ok(seen[SEEDS] >= first.high * 0.45, `${lv.id}.${s + 1}: usually ${seen[SEEDS]}`);
  });
});

test("copied heights and lucky rings are not rules", () => {
  const say1 = (l, s, acts) => {
    const w = stretch(l, s, 0);
    for (const a of acts) R.rules.apply(w, a, []);
    return w;
  };
  // 9-4: "h = 20" with the bell untouched, and with it moved.
  for (let seed = 0; seed <= SEEDS; seed++) {
    for (const [l, s] of [
      [9, 0],
      [9, 1],
      [7, 1],
    ]) {
      const w = stretch(l, s, seed);
      const { d } = w.sc;
      const rules =
        w.sc.k === "pair"
          ? [
              { kite: "heron", text: `h = ${d.h1}` },
              { kite: "swift", text: `s = ${d.h2}` },
            ]
          : [{ kite: "heron", text: `h = ${d.h}` }];
      if (w.sc.k === "solve") R.rules.apply(w, { type: "place", mast: 0, w: d.w, h: d.h }, []);
      R.rules.apply(w, { type: "fly", rules }, []);
      assert.equal(w.phase, "set", `${l}.${s} seed ${seed}: a bare number flew`);
      if (w.sc.k !== "solve") continue;
      // A rule that rings by luck but has another rate is still a miss.
      for (const text of [`h = w + ${d.h - d.w}`, `h = ${d.h / 2}w`]) {
        const v = stretch(l, s, seed);
        R.rules.apply(v, { type: "place", mast: 0, w: text.includes("+") ? d.w : 2, h: d.h }, []);
        R.rules.apply(v, { type: "rule", kite: "heron", text }, []);
        if (M.val(v.set.rules.heron.a) === d.a) continue;
        const res = R.judge(v.sc, v.set);
        assert.ok(!res.ok && res.key === "whyRate", `${text}: ${JSON.stringify(res)}`);
      }
    }
  }
  // Two kites that ring one bell each by adding are not one rate.
  const w = say1(7, 1, [
    { type: "rule", kite: "heron", text: "h = w + 26" },
    { type: "rule", kite: "swift", text: "s = w + 52" },
  ]);
  assert.equal(R.judge(w.sc, w.set).key, "whyTwoSilks");
});

test("the torn list takes its two pairs in either order", () => {
  for (const s of [0, 1])
    for (let seed = 0; seed <= SEEDS; seed++) {
      const w = stretch(5, s, seed);
      const { d } = w.sc;
      const p = { w: d.w1, h: d.a * d.w1 };
      const o = { w: d.h2 / d.a, h: d.h2 };
      for (const masts of [
        [p, o],
        [o, p],
      ]) {
        w.set.masts = masts;
        assert.ok(R.judge(w.sc, w.set).ok, `seed ${seed} ${JSON.stringify(masts)}`);
      }
      w.set.masts = [p, { w: d.w1 + 9, h: d.a * (d.w1 + 9) }];
      assert.ok(!R.judge(w.sc, w.set).ok, "a pair that is not on the list");
    }
});

// ---------- every word after a miss is true ----------
/**
 * The walk worked out again from the published numbers: heights by hand, no game math.
 * `rules` are plain [rate, extra, leader] triples, as the test wrote them.
 */
function seenOnWalk(sc, set, rules) {
  const speed = {};
  for (const id in sc.kites) {
    if (sc.write?.includes(id)) speed[id] = rules[id];
    else if (sc.choose && set.pick !== id) speed[id] = null;
    else {
      const k = sc.kites[id];
      speed[id] = set.lead[id] &&
        set.lead[id] !== "vane" && [k.a[0] / k.a[1], k.b[0] / k.b[1], set.lead[id]];
    }
  }
  const height = (id, w) => {
    if (id === "nela") return w;
    const s = speed[id];
    if (!s) return Number.NaN;
    return s[0] * height(s[2], w) + s[1];
  };
  const up = Object.keys(speed).filter((id) => Number.isFinite(height(id, 1)));
  const bells = sc.masts.flatMap((m, i) =>
    m.bells
      .filter((b) => b.need)
      .map((b) => {
        const { w } = set.masts[i];
        const h = set.masts[i].h + b.up;
        const on = up.filter((id) => near(height(id, w), h));
        const may = b.who === "any" ? on : b.who === "both" ? on : on.filter((id) => id === b.who);
        const rang = b.who === "both" ? on.length === 2 : may.length > 0;
        return { w, h, who: b.who, on, rang };
      }),
  );
  const [m] = set.masts;
  const peg = (i, w = set.masts[i].w) => height(sc.masts[i].peg, w) - sc.masts[i].reach;
  return {
    sc,
    d: sc.d,
    set,
    rules,
    height,
    up,
    bells,
    m,
    peg,
    rang: bells.filter((b) => b.rang).length,
  };
}
const only = (x) => x.up.length === 1;
const gapsOf = (x) => x.bells.map((b) => x.height(x.up[0], b.w) - b.h);
const kiteOver = (x, id) =>
  x.height(id, x.bells.find((b) => b.who === id).w) - x.bells.find((b) => b.who === id).h;
const top = (x) => Math.max(...x.up.map((id) => x.height(id, x.m.w))) - x.bells[0].h;
const spread = (x) => x.height("heron", x.m.w) - x.height("swift", x.m.w);
const lifted = (x) => x.up.length === 2 && x.up.some((id) => x.set.lead[id] !== "nela");
const stands = (x) => x.height(x.set.pick, x.m.w);
const reaches = (x, id) => {
  let w = 0;
  const k = x.sc.kites[id];
  while ((k.a[0] / k.a[1]) * (w + 1) + k.b[0] / k.b[1] <= x.sc.shelf + 1e-9) w++;
  return w;
};
const slope = (x, id) => x.height(id, 1) - x.height(id, 0);
const pegsOf = (x) => x.sc.masts.map((_, i) => i);
/** What each line says happened, in the words of the world. */
const CLAIMS = {
  whyDragged: (x) => Object.keys(x.sc.kites).includes(x.set.lead.nela),
  whyStill: (x) => !x.up.length,
  whyOver: (x) => only(x) && x.bells.length === 1 && gapsOf(x)[0] > 0,
  whyUnder: (x) => only(x) && x.bells.length === 1 && gapsOf(x)[0] < 0,
  whyOverAll: (x) => only(x) && !x.rang && gapsOf(x).every((g) => g > 0),
  whyUnderAll: (x) => only(x) && !x.rang && gapsOf(x).every((g) => g < 0),
  whyMixed: (x) =>
    only(x) && !x.rang && gapsOf(x).some((g) => g > 0) && gapsOf(x).some((g) => g < 0),
  whySome: (x, v) => v.n === x.rang && v.total === x.bells.length && x.rang > 0 && x.rang < v.total,
  whySomeRule: (x, v) => x.sc.write?.length > 0 && CLAIMS.whySome(x, v),
  whyNone: (x) => x.up.length > 1 && !x.rang,
  whyAddOnce: (x, v) =>
    near(v.w + slope(x, x.up[0]), v.h) &&
    x.bells.some((b) => b.w === v.w && b.h === v.h && !b.rang),
  whySwap: (x) => x.bells.some((b) => !b.rang && near(x.height(x.up[0], b.h), b.w)),
  whyOutside: (x) => x.bells.some((b) => b.w < x.d.seen + 1 || b.w > 8),
  whyList: (x) => x.rang === 2,
  whyOneKite: only,
  whyHalf: (x) => x.rang === 1 && x.bells.length === 2 && x.up.length === 2,
  whyChainHigh: (x) =>
    lifted(x) && x.set.lead[x.d.first] === "nela" && x.up.every((id) => kiteOver(x, id) > 0),
  whyChainLow: (x) =>
    lifted(x) && x.set.lead[x.d.first] === "nela" && x.up.every((id) => kiteOver(x, id) < 0),
  whyTopHigh: (x) => lifted(x) && top(x) > 0,
  whyTopLow: (x) => lifted(x) && top(x) < 0,
  whyBothNela: (x) => x.up.length === 2 && x.up.every((id) => x.set.lead[id] === "nela"),
  whyOrder: (x, v) => x.set.lead[v.foll] === v.lead && v.lead !== "nela" && x.d.first === v.foll,
  whyBarLong: (x) => x.rang === 1 && x.d.gap > spread(x) + 1e-9,
  whyBarShort: (x) => x.rang === 1 && x.d.gap < spread(x) - 1e-9,
  whyBarHigh: (x) => near(spread(x), x.d.gap) && x.up.every((id) => kiteOver(x, id) < 0),
  whyBarLow: (x) => near(spread(x), x.d.gap) && x.up.every((id) => kiteOver(x, id) > 0),
  whyBarWide: (x) => spread(x) > x.d.gap + 1e-9,
  whyBarNarrow: (x) => spread(x) < x.d.gap - 1e-9,
  // The kite with the +: one bell, the nearest one, and every later bell hangs above it.
  whyAddFirst: (x) =>
    x.rang === 1 &&
    x.height(x.up[0], 0) > 0 &&
    x.bells[0].rang &&
    near(slope(x, x.up[0]), 1) &&
    gapsOf(x)
      .slice(1)
      .every((g) => g < 0),
  whyAddSome: (x) => x.rang === 1 && near(slope(x, x.up[0]), 1) && x.height(x.up[0], 0) > 0,
  whyAdd: (x) => only(x) && near(slope(x, x.up[0]), 1) && x.height(x.up[0], 0) > 0,
  whyAddKite: (x, v) => near(slope(x, v.who), 1) && x.height(v.who, 0) > 0 && v.who !== x.d.plus,
  whyFlip: (x, v) => slope(x, v.who) > 0 && slope(x, v.who) < 1,
  whyShared: (x, v) => x.bells.some((b) => b.who === "both" && b.on.join() === v.who),
  whyTwoSilks: (x) =>
    x.rang === 2 && x.up.every((id) => x.bells.filter((b) => b.on.includes(id)).length === 1),
  whyRate: (x) => x.rang === 1 && !near(slope(x, "heron"), x.d.a),
  whyHead: (x) => near(slope(x, "heron"), x.d.a) && !near(x.height("heron", 0), 0),
  whyPostMinus: (x) => near(x.m.w, x.d.h - x.d.a) && near(slope(x, "heron"), x.d.a),
  whyFast: (x) => slope(x, "heron") > x.d.a && !x.rang,
  whySlow: (x) => slope(x, "heron") < x.d.a && !x.rang,
  whyWhite: (x) => stands(x) > x.sc.shelf + 1e-9,
  whyWhiteBell: (x) => stands(x) > x.sc.shelf + 1e-9,
  whyRoof: (x) => x.set.pick === "heron" && near(x.m.h + x.d.b, stands(x)) && x.d.b > 0,
  whyRoom: (x) => stands(x) < x.sc.shelf && reaches(x, x.set.pick) > x.m.w,
  whyOther: (x) =>
    near(stands(x), x.sc.shelf) && Object.keys(x.sc.kites).some((id) => reaches(x, id) > x.m.w),
  whyRail: (x, v) =>
    pegsOf(x).some(
      (i) => x.sc.masts[i].peg === v.who && x.peg(i) < 0 && x.peg(i, x.set.masts[i].w + 1) >= 0,
    ),
  whyLow: (x, v) =>
    pegsOf(x).some((i) => x.sc.masts[i].peg === v.who && x.peg(i, x.set.masts[i].w + 1) < 0),
  whyFar: (x) =>
    pegsOf(x).every((i) => x.peg(i) >= 0) &&
    pegsOf(x).some((i) => x.peg(i, x.set.masts[i].w - 1) >= 0),
  whyRailOne: (x) => x.peg(0) < 0 && x.peg(0, x.m.w + 1) >= 0,
  whyLowOne: (x) => x.peg(0, x.m.w + 1) < 0,
  whyFarOne: (x) => x.peg(0) >= 0 && x.peg(0, x.m.w - 1) >= 0,
  whyRibbonAdd: (x) =>
    near(x.rules.long[0], x.d.a + x.d.b) && !near(x.height("long", 5), x.d.a * x.d.b * 5),
  whyRibbon: (x) =>
    !near(x.height("long", 5), x.d.a * x.d.b * 5) || !near(x.height("long", 1), x.d.a * x.d.b),
};
/**
 * CLAIMS is keyed by line, so it checks what its author thought a line says. This reads the
 * words themselves: any line that uses one of these phrases has to answer for it.
 */
const over = (x, sign) =>
  x.bells.some(
    (b) =>
      !b.rang &&
      x.up.some(
        (id) => (b.who === id || !x.up.includes(b.who)) && (x.height(id, b.w) - b.h) * sign > 0,
      ),
  );
const PHRASES = [
  [/\brules?\b|\bregla/i, (x) => !!x.sc.write],
  [/\bcords?\b|\bcuerda/i, (x) => !!x.sc.tie],
  [/\bbar\b|\bbarra\b/i, (x) => x.sc.k === "bar"],
  [/\bcloud\b|\bnube\b/i, (x) => !!(x.sc.cloud || x.sc.shelf)],
  [/\bpeg\b|\bestaca\b/i, (x) => x.sc.masts.some((m) => m.peg)],
  [/\brail\b|\bbaranda\b/i, (x) => x.sc.masts.some((m) => m.reach)],
  [/\brate\b|\btasa\b/i, (x) => x.up.length > 0],
  [/^(One|Only one) bell rang|^(¡|Solo )?[Ss]onó una campana/, (x) => x.rang === 1],
  [/^They rang|^¡Sonaron/, (x) => x.rang === x.bells.length],
  [/^The first bell rang|^¡Sonó la primera/, (x) => x.bells[0].rang],
  [/No bell rang|no sonó ninguna/, (x) => !x.rang],
  [
    /both kites|[Ll]as dos cometas|other kite|otra cometa/,
    (x) => x.sc.shelf || Object.keys(x.sc.kites).length === 2,
  ],
  [/longer than|más larga que/, (x) => x.d.gap > spread(x)],
  [/shorter than|más corta que/, (x) => x.d.gap < spread(x)],
  [/farther apart|más separadas/, (x) => spread(x) > x.d.gap],
  [/closer together|más juntas/, (x) => spread(x) < x.d.gap],
  [/hung too high|muy arriba/, (x) => over(x, -1) && !over(x, 1)],
  [/hung too low|muy abajo/, (x) => over(x, 1) && !over(x, -1)],
  [/passed over|por encima de/, (x) => over(x, 1)],
  [/passed under|still under|debajo de (la|su|toda|otra)/, (x) => x.sc.masts[0].peg || over(x, -1)],
  [/look at the gap|mira (el|los) huecos?/i, (x) => x.rang < x.bells.length],
  [/two-color|dos colores/, (x) => x.bells.some((b) => b.who === "both")],
  [/only 1 for each|solo 1 por cada/, (x) => x.up.some((id) => near(slope(x, id), 1))],
  [/\broof\b|\btejado\b/, (x) => x.set.pick === "heron" && x.d.b > 0],
];
const wordsHold = (line, x, where) => {
  for (const [words, holds] of PHRASES)
    if (words.test(line)) assert.ok(holds(x), `${where}: "${line}" says ${words}`);
};
/** A set-up a student might really try: near the answer, half right, turned over, added, guessed. */
function attempt(d, sc) {
  const acts = [];
  const rules = {};
  const right = solve(sc);
  const put = right.filter((a) => a.type === "place");
  if (sc.tie) {
    acts.push({ type: "untie" });
    if (d.int(0, 2)) acts.push(...right.filter((a) => a.type === "tie"));
    else
      for (const foll of sc.tie.filter((k) => k !== "vane"))
        if (d.int(0, 3)) acts.push({ type: "tie", lead: d.one(sc.tie), foll });
  }
  if (sc.choose) acts.push({ type: "pick", kite: d.one(KITES) });
  sc.masts.forEach((m, mast) => {
    if (!m.mw && !m.mh) return;
    const best = put.filter((a) => a.mast === mast).at(-1);
    const g = sc.snapW === 1 ? 1 : 0.5;
    const { w, h } = d.one([
      { w: best.w, h: best.h },
      { w: best.w, h: best.h },
      { w: best.w + g * d.int(-3, 3), h: best.h + d.int(-6, 6) },
      { w: best.w, h: best.h + 5 * d.int(-4, 4) },
      { w: best.w + g * d.int(-3, 3), h: best.h },
      { w: best.h, h: best.w },
      { w: best.h - (sc.d.a || 1), h: best.w + (sc.d.a || 1) },
      { w: d.int(1, sc.W), h: (sc.d.a1 || 1) * (sc.d.w || 4) },
      { w: d.int(1, sc.W), h: d.int(1, Math.floor(sc.top)) },
    ]);
    acts.push({ type: "place", mast, w, h });
  });
  if (sc.write) {
    const typed = [];
    for (const kite of sc.write) {
      const m = d.one(sc.masts);
      const q = d.one(sc.masts);
      const [mw, mh] = m.reach ? [4, m.reach] : [m.mw ? sc.d.w : m.w, m.h];
      const known = sc.d.r || sc.d.a || mh / mw;
      const [a, b] = d.one([
        [known, 0],
        [known, 0],
        [mh / mw, 0],
        [q.w ? q.h / q.w : 2, 0],
        [1, Math.max(1, mh - mw)],
        [1, Math.max(1, mh - mw)],
        [1 / known, 0],
        [sc.d.b ? 1 / sc.d.b : mw / mh, 0],
        [known, d.int(1, 6)],
        [(sc.d.a || 2) + (sc.d.b || 1), 0],
        [d.one(COMMON), d.one([0, 0, 0, d.int(1, 9)])],
      ]);
      if (sc.some && !d.int(0, 2)) {
        typed.push({ kite, text: "" });
        rules[kite] = null;
        continue;
      }
      const other = kite === "heron" ? "swift" : "heron";
      const lead = sc.letters.length > 1 && !d.int(0, 3) ? other : "nela";
      const l = { heron: "h", swift: "s", long: "s" };
      // Whole parts, so nothing is rounded on the way in.
      const den = [
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 24, 27, 28, 33, 35,
      ].find((n) => near(a * n, Math.round(a * n)));
      const rate = den ? Math.round(a * den) / den : 2;
      const text = `${l[kite]} = ${den ? `${Math.round(a * den)}/${den}` : 2}${lead === "nela" ? "w" : l[other]}${b ? ` + ${b}` : ""}`;
      typed.push({ kite, text });
      rules[kite] = [rate, b, lead];
    }
    acts.push({ type: "fly", rules: typed });
  } else acts.push({ type: "fly" });
  return { acts, rules };
}

test("every line after a miss is true of the walk it follows, in both languages", () => {
  const met = {};
  each((lv, l, spec, s) => {
    if (spec.first().k === "free") return;
    const here = new Set();
    for (let seed = 0; seed < 2400; seed++) {
      const w = stretch(l, s, seed % 4 ? seed : 0);
      const d = dice(seed * 7907 + l * 131 + s * 17 + 3);
      const { sc } = w;
      const { acts, rules } = attempt(d, sc);
      for (const a of acts) if (a.type !== "fly") R.rules.apply(w, a, []);
      const g = new Simulation(R.rules, w);
      g.apply(acts.at(-1));
      if (g.world.phase === "set") continue; // the stand asked for more first
      const set = structuredClone(g.world.set);
      // A few are walked for real: the bells heard must be the bells counted.
      const real = seed < 150;
      const ev = real ? walk(g, 1500) : [];
      const res = real ? ev.find((e) => e.type === "outcome") : R.judge(sc, set);
      assert.ok(res, `${lv.id}.${s} seed ${seed} never settled`);
      if (res.ok) continue;
      const x = seenOnWalk(sc, set, rules);
      const where = `${lv.id}.${s + 1} seed ${seed} ${res.key} ${JSON.stringify([sc.d, set.masts, set.lead, set.text, res.vars, x.bells])}`;
      assert.ok(CLAIMS[res.key], `${where}: nothing checks this line`);
      const vars = Object.fromEntries(Object.entries(res.vars || {}));
      assert.ok(CLAIMS[res.key](x, vars), `${where}: not true`);
      if (real && !["whyDragged", "whyStill"].includes(res.key) && !sc.shelf) {
        const heard = ev.filter(
          (e) => e.type === "ring" && e.first && sc.masts[e.mast].bells[e.bell].need,
        );
        assert.equal(heard.length, x.rang, `${where}: bells heard`);
      }
      for (const lang of ["en", "es"]) {
        const line = say(lang)(res.key, { ...sc.d, ...vars });
        assert.ok(!/[{}]|undefined|NaN/.test(line), line);
        wordsHold(line, x, where);
      }
      met[res.key] = (met[res.key] || 0) + 1;
      here.add(res.key);
    }
    assert.ok(here.size >= 3, `${lv.id}.${s + 1}: only ${[...here]}`);
  });
  if (process.env.SKY_TABLE) console.log(met);
  const lines = Object.keys(STRINGS.en).filter((k) => k.startsWith("why") && k !== "whyNot");
  assert.deepEqual(
    lines.filter((k) => !met[k]),
    [],
    "lines no miss ever reached",
  );
  assert.deepEqual(Object.keys(CLAIMS).sort(), lines.sort());
});

test("the phrase check catches a line that says more than its count", () => {
  // L5.1 before the right post: one bell rang, and the bar goes past the other silk.
  const w = stretch(4, 0, 0);
  const { d } = w.sc;
  w.set.masts[0] = { w: d.w - 2, h: d.a2 * (d.w - 2) };
  const res = R.judge(w.sc, w.set);
  assert.equal(res.key, "whyBarLong");
  const x = seenOnWalk(w.sc, w.set, {});
  assert.throws(() => wordsHold(STRINGS.en.whyBarShort, x, "short"));
  wordsHold(STRINGS.en.whyBarLong, x, "long");
  w.set.masts[0] = { w: d.w + 1, h: d.a2 * (d.w + 1) };
  assert.equal(R.judge(w.sc, w.set).key, "whyBarShort");
});

test("the lessons at the end of a level agree with play", () => {
  // From the Roof: under the low cloud the kite with the bigger rate got farther, under the high one the other.
  const best = (s) => L.answer(L.LEVELS[10].scenes[s].first()).split(" ")[0];
  assert.deepEqual([best(0), best(1)], ["swift", "heron"]);
  assert.ok(L.LEVELS[10].scenes[0].first().shelf < L.LEVELS[10].scenes[1].first().shelf);
  const { en, es } = CATALOG[10].discovery;
  assert.match(en, /low cloud.*head start uses up.*high cloud.*smaller rate/);
  assert.match(es, /nube baja.*gasta.*nube alta.*tasa menor/);
  assert.match(CATALOG[4].discovery.en, /gap grows/);
  assert.ok(!/higher today|más alta\./.test(STRINGS.en.helloShelf2 + STRINGS.es.helloShelf2));
});

test("numbers look the same in both languages, as the lessons write them", () => {
  assert.equal(M.show(2.5, "es"), "2.5");
  for (const s of Object.values(STRINGS.es)) assert.ok(!/\d,\d/.test(s), s);
  assert.ok(!/"es" \? ","/.test(source.game));
  for (const t of ["h = 2,5w", "h = 2.5w"])
    assert.deepEqual(M.parseRule(t, "h", ["w"]).rule.a, [5, 2]);
});

test("Nela says 'the first bell rang' only when it did", () => {
  for (const l of [6])
    for (const s of [0, 1])
      for (let seed = 0; seed <= 200; seed++) {
        const w = stretch(l, s, seed);
        w.sc.masts.forEach((m, i) => {
          if (m.h <= m.w) return;
          R.rules.apply(w, { type: "rule", kite: "heron", text: `h = w + ${m.h - m.w}` }, []);
          assert.equal(R.judge(w.sc, w.set).key, i ? "whyAddSome" : "whyAddFirst");
        });
      }
});

test("a peg ends the flight: after a win the kite is reeled in and never enters the cloud", () => {
  for (const s of [0, 1, 2])
    for (let seed = 0; seed < 20; seed++) {
      const g = sim(10, seed);
      L.setScene(g.world, s, seed > 0);
      const { shelf } = g.world.sc;
      for (const a of solve(g.world.sc)) g.apply(a);
      for (let i = 0; i < 1500 && g.world.si === s && g.world.end < 2; i++) {
        g.step(IN.RIGHT);
        const { fly, p } = g.world;
        if (fly?.ls && !fly.landed)
          for (const id in fly.ls) assert.ok(M.at(fly.ls[id], p.w) <= shelf + 1e-6, `${s} ${seed}`);
        if (fly?.landed) assert.ok(fly.max <= R.finish(g.world.sc, g.world.set) + 1e-9);
      }
      assert.ok(g.world.si !== s || g.world.end === 2);
    }
});

test("nothing flies before the bell is placed, and typed words wait on the ribbon", () => {
  each((lv, l, _sc, s) => {
    const w = stretch(l, s, 0);
    if (!w.sc.masts.some((m) => m.mw || m.mh) || w.sc.k === "free") return;
    const acts = solve(w.sc).filter((a) => a.type !== "place");
    for (const a of acts) R.rules.apply(w, a, []);
    assert.equal(w.phase, "set", `${lv.id}.${s} flew with the bell untouched`);
    assert.match(R.missing(w.sc, w.set), /^need(Place|Peg)$/);
  });
  const w = stretch(9, 0, 0);
  R.rules.apply(w, { type: "draft", text: { heron: "h = 2." } }, []);
  R.rules.apply(w, { type: "place", mast: 0, w: 4, h: 0 }, []);
  assert.equal(w.set.draft.heron, "h = 2.");
  assert.match(source.game, /w\.set\.draft\[id\] \?\? w\.set\.text\[id\]/);
});

test("lesson 9-1's two words are in the play, and trade places when the kite leads", () => {
  const { en, es } = STRINGS;
  for (const k of ["varIn", "varInH", "tieVars"])
    assert.match(en[k] + es[k], /ndependent variable.*ndependiente/);
  for (const k of ["varOut", "varOutW", "tieVars"])
    assert.match(en[k] + es[k], /ependent variable.*ependiente/);
  assert.match(source.render, /led \? "varInH" : "varOut"/);
  assert.match(source.render, /led \? "varOutW" : "varIn"/);
  for (const s of [...Object.values(en)])
    assert.ok(!/hoist|\bmast\b|notch|easy to please/i.test(s), s);
});

test("cords never close a ring, whatever is tied after what", () => {
  const w = stretch(1, 0, 0);
  const ids = w.sc.tie;
  const pairs = ids.flatMap((lead) => ids.filter((f) => f !== lead).map((foll) => [lead, foll]));
  for (const a of pairs)
    for (const b of pairs)
      for (const c of pairs) {
        w.set = L.freshSet(w.sc);
        for (const [lead, foll] of [a, b, c]) R.tie(w.sc, w.set, lead, foll);
        assert.equal(w.set.lead[c[1]], c[0]);
        for (const id of ids) {
          let up = id;
          for (let n = 0; w.set.lead[up]; n++) {
            assert.ok(n < 3, JSON.stringify([a, b, c]));
            up = w.set.lead[up];
          }
        }
        R.dragged(w.sc, w.set);
      }
});

test("a kite that leads walks Nela: she cannot choose her place", () => {
  const g = sim(2);
  g.apply({ type: "tie", lead: "swift", foll: "nela" });
  g.apply({ type: "place", mast: 0, w: 5, h: 0 });
  g.apply({ type: "fly" });
  assert.equal(g.world.phase, "drag");
  let last = -1;
  for (let i = 0; i < 125; i++) {
    g.step(IN.LEFT);
    assert.ok(g.world.p.w >= last);
    last = g.world.p.w;
  }
  assert.ok(last > 0);
});

test("the silk is the graph: at every tick the kite is straight above her at rule(w)", () => {
  const g = sim(7);
  for (const a of solve(g.world.sc)) g.apply(a);
  for (let i = 0; i < 200; i++) {
    g.step(IN.RIGHT);
    const { fly, p } = g.world;
    assert.ok(near(M.at(fly.ls.heron, p.w), 2.5 * p.w) && near(M.at(fly.ls.swift, p.w), 4 * p.w));
  }
});

test("hints: a method, then one step, never a value the student must set, in both languages", () => {
  const num = (s) => (s.match(/\d+(?:[.,]\d+)?/g) || []).map((x) => Number(x.replace(",", ".")));
  each((lv, l, _sc, s) => {
    let slow = 0;
    for (let seed = 0; seed <= SEEDS; seed++) {
      const w = stretch(l, s, seed);
      if (w.sc.k === "free") return;
      const solved = stretch(l, s, seed);
      const acts = solve(solved.sc);
      setUp(solved, acts);
      const right = [];
      solved.sc.masts.forEach((m, i) => {
        if (m.mw && m.mh && w.sc.k === "list")
          right.push(i ? solved.set.masts[i].w : solved.set.masts[i].h);
        else if (m.mw && !m.mh) right.push(solved.set.masts[i].w);
        else if (m.mh && !m.mw) right.push(solved.set.masts[i].h);
      });
      if (w.sc.k !== "solve")
        for (const id in solved.set.rules) right.push(M.val(solved.set.rules[id].a));
      for (const lang of ["en", "es"]) {
        const lines = H.hintLines({ sc: w.sc, lang, say: say(lang) });
        assert.equal(lines.length, 2, w.sc.k);
        if (lines[1] === STRINGS[lang].h2Slow) slow++;
        for (const line of lines)
          for (const n of num(line))
            assert.ok(
              !right.some((a) => near(a, n)),
              `${lv.id}.${s} seed ${seed} ${lang}: "${line}" gives ${n}`,
            );
      }
    }
    assert.ok(
      slow < SEEDS,
      `${lv.id}.${s}: the worked step is hidden ${slow} times of ${SEEDS * 2}`,
    );
  });
});

test("words: both languages say the same things, briefly, and every key exists", () => {
  const { en, es } = STRINGS;
  assert.deepEqual(Object.keys(en).sort(), Object.keys(es).sort());
  for (const k in en) {
    const vars = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
    assert.equal(vars(en[k]), vars(es[k]), k);
    for (const s of [en[k], es[k]]) {
      const n = (s.replace(/\d[.,]\d/g, "0").match(/[.!?…]+(?=\s|$)/g) || []).length;
      const long = /^moveHint|^write|^guideHelp/.test(k) ? 3 : 2;
      assert.ok(n <= long, `${k}: ${n} sentences`);
      assert.ok(s.split(" ").length <= 26, `${k} is long: ${s}`);
    }
  }
  const shared = readFileSync(at("runtime/chrome.js"), "utf8");
  for (const f of ["game", "render", "hints"])
    for (const [, k] of source[f].matchAll(/\b(?:t|say)\("(\w+)"/g))
      if (k !== "wren") assert.ok(k in en || new RegExp(`\\b${k}:`).test(shared), `${f}: ${k}`);
  for (const [, k] of source.game.matchAll(/: "(hello\w+|less|more|to[BP]\w+|goOn|goTower)"/g))
    assert.ok(k in en, k);
  for (const k of [
    "less",
    "more",
    "eEmpty",
    "eEquals",
    "eLetter",
    "eTwo",
    "eSelf",
    "eRead",
    "eMixed",
    "eComma",
    "eConst",
  ])
    assert.ok(k in en, k);
  each((_lv, _l, spec) => {
    const { k } = spec.first();
    if (k === "free") return;
    const cap = k[0].toUpperCase() + k.slice(1);
    assert.ok(`obj${cap}` in en && `${k}Ok` in en, k);
  });
  for (const [, k] of source.rules.matchAll(/key: "(\w+)"/g)) assert.ok(k in en, k);
  for (const [, k] of source.rules.matchAll(/"(need\w+|why\w+)"/g)) assert.ok(k in en, k);
});

test("the catalog and the levels agree", () => {
  assert.deepEqual(
    CATALOG.map((c) => c.id),
    L.LEVELS.map((v) => v.id),
  );
  for (const c of CATALOG) {
    assert.ok(c.id.startsWith(c.lesson) && c.standard === "6.AT.11");
    assert.ok(c.title.es && c.discovery.es && c.title.en !== c.title.es);
  }
});

test("no tag covers a number on either scale, on three phone screens", async () => {
  // A canvas that draws nothing; words are measured a little wide.
  const ctx = new Proxy(
    { measureText: (t) => ({ width: t.length * 11 }) },
    { get: (o, k) => (k in o ? o[k] : () => ctx), set: () => true },
  );
  globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
  const { Stage } = await import(at("games/skywritten/render.js"));
  const { Shot } = await import(at("games/skywritten/view.js"));
  const { stageLayout } = await import(at("runtime/layout.js"));
  const stage = new Stage();
  let tags = 0;
  for (const [vw, vh] of [
    [390, 844],
    [360, 640],
    [844, 390],
  ])
    for (const lang of ["en", "es"]) {
      const view = stageLayout({ vw, vh, touch: true });
      const cover = { r: 0, b: 0 };
      const g = { mode: "play", lang, view, camera: { cover }, t: say(lang) };
      each((lv, l, _sc, s) => {
        for (let seed = 0; seed < 30; seed++) {
          const w = stretch(l, s, seed);
          const { sc, set } = w;
          const shot = new Shot();
          shot.aim(sc, view, cover, 0);
          const check = () => {
            stage.tags(ctx, w, shot, g);
            for (const [x, y, wide, text] of stage.labels) {
              const where = `${vw}x${vh} ${lang} ${lv.id}.${s + 1} seed ${seed} ${w.phase}: ${text}`;
              assert.ok(x >= shot.X(0) - 8 || y - 16 > shot.deck + 2 || x + wide < 0, where);
              assert.ok(y + 16 < shot.deck + 56, `${where} is over the posts`);
              tags++;
            }
          };
          check();
          for (const far of [0.02, 0.1, 0.5, 1])
            for (const high of [0.05, 0.5, 1]) {
              sc.masts.forEach((m, i) => {
                const room = sc.top - Math.max(0, ...m.bells.map((b) => b.up));
                if (m.mw) set.masts[i].w = Math.max(0.5, far * sc.W - i);
                if (m.mh) set.masts[i].h = Math.max(1, high * room);
              });
              check();
            }
          if (sc.k === "free") continue;
          for (const a of solve(sc)) R.rules.apply(w, a, []);
          for (const u of [0, 0.1, 0.5, 1]) {
            w.p.w = u * sc.W;
            check();
          }
          w.phase = "over";
          check();
        }
      });
    }
  assert.ok(tags > 5000, `only ${tags} tags`);
});

test("rewind and replay land on the same world", () => {
  const s = sim(1, 9);
  const t = new Timeline(s);
  const play = () => {
    for (const a of solve(s.world.sc)) {
      t.mark("walk", { en: "x", es: "x" }, a);
      t.resolve({ ok: true, key: "" });
    }
    for (let i = 0; i < 300; i++) t.step(IN.RIGHT);
    return s.hash();
  };
  const start = JSON.stringify(s.world);
  const snap = s.snapshot();
  const first = play();
  s.restore(snap);
  assert.equal(JSON.stringify(s.world), start);
  assert.equal(play(), first);
  JSON.parse(JSON.stringify(s.world), (k, v) => {
    assert.ok(!(typeof v === "number" && !Number.isFinite(v)), k);
    return v;
  });
});

test("house rules: no violet, no clock, no way out to a hub", () => {
  const hue = (r, g, b) => {
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    if (mx - mn < 18) return -1;
    const d = mx - mn;
    return (
      ((mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 +
        360) %
      360
    );
  };
  for (const f of FILES) {
    for (const [, h] of source[f].matchAll(/#([0-9a-f]{6})\b/gi)) {
      const x = hue(...[0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16)));
      assert.ok(x < 230 || x > 320, `${f}: #${h}`);
    }
    assert.ok(
      !/setTimeout|setInterval|countdown|timeLeft|lives\b|location\.href/.test(source[f]),
      f,
    );
  }
});
