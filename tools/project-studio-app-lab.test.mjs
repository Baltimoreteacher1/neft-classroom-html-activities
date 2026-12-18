/** Pure-logic tests for the App Lab (App Pricing Engine, unit-6-b). Values are recomputed independently. */
import assert from "node:assert/strict";
import * as A from "../curriculum/projects/studio/app-lab.mjs";
import { cleanRules, rulesReport } from "../curriculum/projects/studio/rule-engine.mjs";

let n = 0;
const test = (name, fn) => {
  try {
    fn();
    n++;
  } catch (e) {
    console.error(`FAIL ${name}`);
    throw e;
  }
};
const feat = (id, kind, price, name = "f") => ({ id, e: 0, name, kind, price });
const app = A.cleanApp({
  name: "Zap",
  pitch: "p",
  features: [feat(1, "member", 3), feat(2, "member", 4), feat(3, "flat", 6), feat(4, "flat", 2)],
  bundle: { a: 1, b: 3, n: 5 },
});

test("like terms combine by kind", () => {
  assert.deepEqual(A.rulesOf(app), { a: 7, b: 8 });
  assert.equal(A.ruleText({ a: 7, b: 8 }), "7x + 8");
  assert.equal(A.ruleText({ a: 1, b: 0 }), "x");
  assert.equal(A.ruleText({ a: 0, b: 0 }), "0");
  assert.equal(A.billAt({ a: 7, b: 8 }, 10), 78);
});
test("distributive bundle agrees with its expansion at every member count", () => {
  const b = A.bundleModel(app);
  assert.equal(b.grouped, "5(3x + 6)");
  assert.equal(b.expanded, "15x + 30");
  for (let m = 1; m <= 40; m++) {
    const g = A.bundleModel({ ...app, members: m });
    assert.equal(g.groupedAt, 5 * (3 * m + 6));
    assert.equal(g.groupedAt, g.expandedAt);
  }
  assert.equal(A.bundleModel({ ...app, bundle: { a: 1, b: 1, n: 3 } }), null);
});
test("greatest common factor", () => {
  assert.equal(A.packModel(24, 36).g, 12);
  assert.equal(A.packModel(24, 36).factored, "24 + 36 = 12(2 + 3)");
  assert.equal(A.packModel(7, 13).g, 1);
  for (let p = 1; p <= 60; p++)
    for (let q = 1; q <= 60; q++) {
      const g = A.packModel(p, q).g;
      assert.ok(p % g === 0 && q % g === 0);
      for (let k = g + 1; k <= Math.min(p, q); k++) assert.ok(!(p % k === 0 && q % k === 0));
    }
  assert.equal(A.factorCard({ a: 6, b: 18 }).text, "6x + 18 = 6(x + 3)");
  assert.equal(A.factorCard({ a: 7, b: 8 }).text, null);
  assert.equal(A.factorCard({ a: 7, b: 0 }), null);
  assert.equal(A.leftovers(24, 36, 5).ok, false);
  assert.equal(A.leftovers(24, 36, 6).ok, true);
});
test("bug hunt has exactly one correct claim and every wrong one differs from the rule", () => {
  for (const f of [app, A.cleanApp({ features: [feat(1, "member", 5), feat(2, "flat", 3)] })]) {
    const list = A.claims(f);
    assert.equal(list.length, 3);
    assert.equal(list.filter((c) => c.ok).length, 1);
    assert.equal(new Set(list.map((c) => c.claim)).size, 3);
  }
  assert.deepEqual(A.claims(A.cleanApp({ features: [feat(1, "member", 5)] })), []);
});
test("orders are whole-number and match the rule", () => {
  for (let s = 0; s < 60; s++) {
    const o = A.orderFor(app, s);
    assert.ok(Number.isInteger(o.answer) && o.answer > 0);
    if (o.kind === "join") assert.equal(o.answer, A.billAt(A.rulesOf(app), o.m));
    else assert.equal(o.answer, o.b.n * (3 * o.m + 6));
  }
});
test("clean never throws and strips markup", () => {
  assert.equal(A.cleanApp({ name: "<b>x</b>" }).name, "bx/b");
  assert.equal(A.cleanApp("junk").features.length, 0);
  assert.equal(A.cleanApp({ icon: "zz" }).icon, "0".repeat(64));
  const c = A.cleanApp({
    features: [
      { id: 1, price: 1e9, kind: "x" },
      { id: 1 },
      ...Array.from({ length: 20 }, (_, i) => feat(i + 2, "flat", 1)),
    ],
    bundle: { a: 99, b: 1, n: 500 },
  });
  assert.equal(c.features.length, A.MAX_FEATURES);
  assert.equal(c.features[0].price, 99);
  assert.equal(c.bundle.a, null);
  assert.equal(c.bundle.n, 12);
});
test("icon painting mirrors and surprise icons are symmetric", () => {
  const i = A.paint("0".repeat(64), 1, 3, true);
  assert.equal(i[1], "3");
  assert.equal(i[6], "3");
  assert.equal(A.paint("0".repeat(64), 1, 3, false)[6], "0");
  const s = A.surpriseIcon(42);
  assert.equal(s, A.flipIcon(s));
  assert.equal(s, A.surpriseIcon(42));
});
test("quests, poster and report", () => {
  const done = A.quests({
    ...app,
    icon: A.surpriseIcon(9),
    pack: { ...app.pack, tries: 12 },
    name: "Zap",
  });
  assert.ok(done.every((q) => q.id));
  const svg = A.posterSVG({ ...app, name: "<script>" });
  assert.ok(!svg.includes("<script>"));
  assert.ok(svg.includes("7x + 8"));
  const lines = rulesReport(cleanRules({ app }), null).join("\n");
  assert.match(lines, /APP LAB/);
  assert.match(lines, /Combined price rule: 7x \+ 8/);
  assert.deepEqual(rulesReport(cleanRules(null), null), []);
  assert.deepEqual(cleanRules({ app }).app, app);
});
test("every app idea kit is complete and uses valid looks and features", () => {
  assert.ok(A.CONCEPTS.length >= 9);
  for (const [name, k] of Object.entries(A.KITS)) {
    assert.ok(k.es && k.blurb && k.blurbEs, name);
    assert.ok(k.theme < A.THEMES.length && k.mascot < A.MASCOTS.length, name);
    assert.equal(k.features.length, 6, name);
    assert.ok(
      k.features.some((f) => f[2] === "member") && k.features.some((f) => f[2] === "flat"),
      name,
    );
    for (const [e, , kind, price] of k.features)
      assert.ok(
        e < A.FEATURE_EMOJI.length && ["member", "flat"].includes(kind) && price >= 1,
        name,
      );
  }
  assert.equal(A.kitFor("my own club").features, A.IDEAS);
  assert.equal(A.quests(A.cleanApp({ name: "Zap", icon: A.surpriseIcon(3) }))[0].done, false);
  assert.equal(
    A.quests(A.cleanApp({ name: "Zap", concept: "Art studio", icon: A.surpriseIcon(3) }))[0].done,
    true,
  );
});
test("plot twists change users or prices and show up in the signature", () => {
  const a = A.cleanApp({
    members: 5,
    features: [
      { id: 1, e: 0, name: "x", kind: "member", price: 4 },
      { id: 2, e: 1, name: "y", kind: "flat", price: 5 },
    ],
  });
  assert.equal(A.applyTwist(a, 0).members, 15);
  assert.equal(A.applyTwist({ ...a, members: 30 }, 0).members, 40);
  assert.equal(A.applyTwist(a, 1).features[0].price, 3);
  assert.equal(A.applyTwist(a, 2).features[1].price, 2);
  assert.equal(a.members, 5);
  for (const i of [0, 1, 2]) assert.notEqual(A.appSig(a), A.appSig(A.applyTwist(a, i)));
});
console.log(`project-studio-app-lab: ${n} tests passed`);
