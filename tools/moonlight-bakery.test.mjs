// Exhaustive rule test for Moonlight Bakery (access-practice-lab/src/games/moonlight-bakery-logic.js).
// Proves: every generated order has at least one right plan and is jumbled on the counter; a plan is judged right
// exactly when its time words give a topological order of the recipe graph; every "broken" verdict names a step that
// really ran before something it needs; confusing time words never cost a lamp; every recipe with a parallel step
// accepts it before, after and at the same time as each step it does not depend on; and every retell can be done.
import * as L from "../access-practice-lab/src/games/moonlight-bakery-logic.js";

let n = 0;
const fail = (msg) => {
  throw new Error(msg);
};
const BANDS = ["K", "1", "2-3", "3-5", "6-8"];
const perms = (list) =>
  list.length <= 1
    ? [list]
    : list.flatMap((x, i) =>
        perms([...list.slice(0, i), ...list.slice(i + 1)]).map((p) => [x, ...p]),
      );

// A verdict must agree with an independent check of the slots, and a broken one must name a real broken need.
function check(recipe, plan, label) {
  const v = L.judgePlan(recipe, plan);
  n++;
  if (v.type === "confused") return v;
  const topo = L.isTopological(recipe, v.slots);
  if ((v.type === "bake") !== topo) fail(`${label}: verdict ${v.type} but topological=${topo}`);
  if (v.type === "broken") {
    const at = {};
    v.slots.forEach((s, i) =>
      s.forEach((id) => {
        at[id] = i;
      }),
    );
    const step = L.stepOf(recipe, v.at);
    if (!step.needs.some((need) => !(at[need] < at[v.at])))
      fail(`${label}: ${v.at} named but nothing it needs is missing`);
  }
  if (v.type === "bake" && v.smooth !== (v.slots.length === L.minSlots(recipe)))
    fail(`${label}: smooth flag`);
  return v;
}

for (const band of BANDS) {
  for (const recipe of L.RECIPES[band]) {
    const ids = recipe.steps.map((s) => s.id);
    // ── every order of telling, with plain sequence words ─────────────────────────────────────────────
    const words = L.sequenceWords(band, ids.length);
    for (const w of words)
      if (!L.BANDS[band].words.includes(w)) fail(`${band}: sequence word ${w} not offered`);
    let right = 0;
    for (const order of perms(ids)) {
      const plan = order.map((step, i) => ({ step, word: words[i] }));
      const v = check(recipe, plan, `${band}/${recipe.id}/${order}`);
      if (v.type === "confused") fail(`${band}/${recipe.id}: sequence plan confused (${v.reason})`);
      if (v.type === "bake") right++;
      // the time words decide, not the told order: move the "First" and "Last" sentences anywhere
      const firstS = plan[0];
      const lastS = plan[plan.length - 1];
      const mids = plan.slice(1, -1);
      for (let a = 0; a <= mids.length; a++)
        for (let b = 0; b <= mids.length + 1; b++) {
          const moved = [...mids];
          moved.splice(a, 0, firstS);
          moved.splice(b, 0, lastS);
          const v2 = check(recipe, moved, `${band}/${recipe.id}/moved`);
          if (v2.type !== v.type)
            fail(`${band}/${recipe.id}: moving First/Last changed ${v.type} to ${v2.type}`);
        }
      // confusing words never cost a lamp
      const noWord = plan.map((p, i) => (i === 1 ? { ...p, word: "" } : p));
      const twoFirst = plan.map((p, i) => (i === 1 ? { ...p, word: "first" } : p));
      const noLast = plan.map((p, i) => (i === plan.length - 1 ? { ...p, word: "next" } : p));
      const twoLast = plan.map((p, i) => (i === 1 && plan.length > 2 ? { ...p, word: "last" } : p));
      const missing = plan.slice(0, -1);
      for (const [bad, why] of [
        [noWord, "noword"],
        [twoFirst, "first"],
        [noLast, "nolast"],
        [twoLast, "twolast"],
        [missing, "counter"],
      ]) {
        const v3 = L.judgePlan(recipe, bad);
        n++;
        if (v3.type !== "confused" || v3.reason !== why)
          fail(`${band}/${recipe.id}: expected confused ${why}, got ${v3.type} ${v3.reason || ""}`);
      }
    }
    if (!right) fail(`${band}/${recipe.id}: no right plan`);
    if (
      L.judgePlan(
        recipe,
        L.rightOrder(recipe).map((step, i) => ({ step, word: words[i] })),
      ).type !== "bake"
    )
      fail(`${band}/${recipe.id}: rightOrder is not right`);
    // ── parallel steps: before, after, and at the same time ─────────────────────────────────────────────
    if (recipe.par) {
      if (!["3-5", "6-8"].includes(band)) fail(`${band}/${recipe.id}: parallel step below grade 3`);
      if (L.stepOf(recipe, recipe.par).needs.length)
        fail(`${recipe.id}: parallel step must need nothing`);
      const rest = ids.filter((x) => x !== recipe.par);
      const free = rest.filter((x) => L.independent(recipe, x, recipe.par));
      if (!free.length) fail(`${band}/${recipe.id}: parallel step has nothing to run beside`);
      const base = L.rightOrder({
        ...recipe,
        steps: recipe.steps
          .filter((s) => s.id !== recipe.par)
          .map((s) => ({ ...s, needs: s.needs.filter((x) => x !== recipe.par) })),
      });
      for (const x of free) {
        const xi = base.indexOf(x);
        // par told just before x, or just after x, as plain sequence steps: both right
        for (const order of [
          [...base.slice(0, xi), recipe.par, ...base.slice(xi)],
          [...base.slice(0, xi + 1), recipe.par, ...base.slice(xi + 1)],
        ]) {
          const plan = order.map((step, i) => ({
            step,
            word: L.sequenceWords(band, order.length)[i],
          }));
          if (check(recipe, plan, `${band}/${recipe.id}/par`).type !== "bake")
            fail(`${band}/${recipe.id}: ${recipe.par} next to ${x} should be right`);
        }
        // "While the oven heats up, x." and "x. Meanwhile, heat the oven." on a sequence without par
        const seqW = L.sequenceWords(band, base.length);
        const seqPlan = base.map((step, i) => ({ step, word: seqW[i] }));
        const withWhile = seqPlan.map((p) => (p.step === x ? { ...p, word: "while" } : p));
        const whilePlan = [
          ...withWhile.slice(0, xi),
          { step: recipe.par, word: seqW[xi] },
          ...withWhile.slice(xi),
        ];
        const meanwhile = [
          ...seqPlan.slice(0, xi + 1),
          { step: recipe.par, word: "meanwhile" },
          ...seqPlan.slice(xi + 1),
        ];
        for (const [plan, name] of [
          [meanwhile, "meanwhile"],
          [whilePlan, "while"],
        ]) {
          const v = check(recipe, plan, `${band}/${recipe.id}/${name}/${x}`);
          if (v.type !== "bake")
            fail(
              `${band}/${recipe.id}: ${name} beside ${x} should be right, got ${v.type} ${v.reason || v.at}`,
            );
          if (!v.slots.some((s) => s.includes(recipe.par) && s.includes(x)))
            fail(`${band}/${recipe.id}: ${name} did not share a slot`);
        }
      }
      // every way to put par at the same time as any step, after every order of the other steps
      for (const order of perms(rest)) {
        const seqW = L.sequenceWords(band, order.length);
        const plan = order.map((step, i) => ({ step, word: seqW[i] }));
        for (let k = 0; k < order.length; k++) {
          check(
            recipe,
            [
              ...plan.slice(0, k + 1),
              { step: recipe.par, word: "meanwhile" },
              ...plan.slice(k + 1),
            ],
            `${band}/${recipe.id}/mw${k}`,
          );
          const w = plan.map((p, i) => (i === k ? { ...p, word: "while" } : p));
          if (
            w.filter((p) => L.TIME[p.word].kind === "start").length !== 1 ||
            !w.some((p) => L.TIME[p.word].kind === "end")
          ) {
            const v = L.judgePlan(recipe, [...w, { step: recipe.par, word: "next" }]);
            n++;
            if (v.type !== "confused")
              fail(`${band}/${recipe.id}: a missing First/Last should confuse`);
            continue;
          }
          check(
            recipe,
            [...w.slice(0, k), { step: recipe.par, word: "next" }, ...w.slice(k)],
            `${band}/${recipe.id}/wh${k}`,
          );
        }
      }
      // "Meanwhile" with nothing before it, and "while" on the parallel step itself, confuse
      const firstMw = [
        { step: rest[0], word: "meanwhile" },
        ...rest
          .slice(1)
          .map((step, i) => ({ step, word: L.sequenceWords(band, rest.length - 1)[i] })),
        { step: recipe.par, word: "next" },
      ];
      if (L.judgePlan(recipe, firstMw).reason !== "meanwhile")
        fail(`${recipe.id}: leading Meanwhile`);
      n++;
    }
  }
  // ── generated nights: every order can be baked, starts jumbled, and uses four different recipes ─────────────
  for (let night = 0; night < L.NIGHTS; night++)
    for (let seed = 1; seed < 80; seed++) {
      const orders = L.makeNight(band, night, seed);
      if (orders.length !== L.ORDERS_PER_NIGHT) fail(`${band}: ${orders.length} orders`);
      if (new Set(orders.map((o) => o.recipe)).size !== orders.length)
        fail(`${band}: repeated recipe in a night`);
      for (const o of orders) {
        const recipe = L.recipeOf(band, o.recipe);
        const size = L.BANDS[band].steps;
        const [lo, hi] = Array.isArray(size) ? size : [size, size];
        if (recipe.steps.length < lo || recipe.steps.length > hi)
          fail(`${band}/${o.recipe}: ${recipe.steps.length} steps`);
        if (
          [...o.counter].sort().join() !==
          recipe.steps
            .map((s) => s.id)
            .sort()
            .join()
        )
          fail(`${band}/${o.recipe}: counter`);
        if (
          L.isTopological(
            recipe,
            o.counter.map((id) => [id]),
          )
        )
          fail(`${band}/${o.recipe}: counter already in order`);
        const order = L.rightOrder(recipe);
        const v = L.judgePlan(
          recipe,
          order.map((step, i) => ({ step, word: L.sequenceWords(band, order.length)[i] })),
        );
        n++;
        if (v.type !== "bake") fail(`${band}/${o.recipe}: no right plan`);
        // the retell for this order can be done
        if (L.BANDS[band].retell === "pick") {
          const pick = L.makePick(recipe, v.slots, seed);
          if (!pick.choices[pick.answer].ok || pick.choices.filter((c) => c.ok).length !== 1)
            fail(`${band}/${o.recipe}: pick`);
          if (new Set(pick.choices.map((c) => c.text)).size !== 3)
            fail(`${band}/${o.recipe}: pick choices repeat`);
        }
        if (L.BANDS[band].retell === "build") {
          const lines = L.sampleRetell(recipe, v.slots);
          for (const line of lines)
            if (!L.judgeRetell(recipe, v.slots, line).ok)
              fail(`${band}/${o.recipe}: sample retell false`);
          if (!L.retellDone(lines)) fail(`${band}/${o.recipe}: sample retell not done`);
          const flipped = { conn: "after", ing: lines[0].main, main: lines[0].ing };
          if (L.judgeRetell(recipe, v.slots, flipped).ok)
            fail(`${band}/${o.recipe}: a false retell passed`);
          n += 3;
        }
      }
    }
}
// glow words are always offered by the band
for (const band of BANDS)
  for (let total = 3; total <= 6; total++)
    for (let count = 1; count <= total; count++)
      for (let i = 0; i < count; i++) {
        const w = L.glowWord(band, i, count, total);
        if (!L.BANDS[band].words.includes(w)) fail(`${band}: glow ${w}`);
      }
console.log("ok", n);
