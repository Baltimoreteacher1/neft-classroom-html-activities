/**
 * Guided explanations. A scene is one step: something to do on the picture, why it worked, then a question about it.
 * { title, from, point, intro, task, after, ask, answer, hint(given), fact, work }
 * `task` is { say(state), done(state), apply(state), target(state), tip }: the instruction fits what is on the screen now,
 * `apply` does it for the student, and `target` is the control to use. The last scene has `end` (a list of sentences).
 */
import { conclude, explain, lcm, mixed, RATIOS, rawResult, simplify } from "./lab-math.js";
import { bar, chipGroups, chips, makeFrac } from "./pictures.js";
import { cutsMatch, fresh, fullGroups, hasLeft, matched } from "./stage-model.js";

/** Cut both bars until the pieces match, with as few cuts as possible. */
function cutTask(p, c) {
  const need = matched(p);
  const rows = ["a", "b"];
  const x = (who) => p[who];
  const other = (who) => p[who === "a" ? "b" : "a"];
  const off = (s) => rows.filter((who) => s[`k${who}`] !== need[`k${who}`]);
  const over = (s) => rows.find((who) => s[`k${who}`] > need[`k${who}`]);
  const larger = (s) => cutsMatch(p, s) && off(s).length > 0;
  return {
    tip: c.listTip(p.a.d, p.b.d),
    done: (s) => cutsMatch(p, s) && !off(s).length,
    apply: () => need,
    say(s) {
      if (larger(s)) return c.cutSmaller;
      if (over(s)) return c.cutBack(x(over(s)));
      const [first, second] = off(s);
      return second ? c.cutBoth(p.a, p.b) : c.cutOne(x(first), other(first));
    },
    target(s) {
      const tooFar = rows.filter((who) => s[`k${who}`] > need[`k${who}`]);
      const by = tooFar.length ? -1 : 1;
      return (tooFar.length ? tooFar : off(s)).map((who) => `[data-cut="${who}"][data-by="${by}"]`).join(", ");
    },
  };
}

/** Send both amounts to the answer bar (for −, the second one takes away). */
function moveTask(p, c, ready) {
  const cut = cutTask(p, c);
  const nextOne = (s) => (!s.inA ? "a" : "b");
  return {
    done: (s) => cut.done(s) && s.inA && s.inB,
    apply: () => ({ ...ready, inA: true, inB: true }),
    say(s) {
      if (!cut.done(s)) return cut.say(s);
      if (p.op === "−") return s.inA ? c.takeNext(p.b) : c.takeFirst(p.a);
      // A zero amount is already in place: it was not something the student did.
      if ((s.inA && p.a.n) || (s.inB && p.b.n)) return c.moveNext(s.inA ? p.b : p.a);
      return c.moveFirst(s.inA ? p.b : p.a);
    },
    target: (s) => (cut.done(s) ? `.track > [data-do="${nextOne(s)}"]` : cut.target(s)),
  };
}

/** Mark every full group, then one more tap to compare what is left. */
function groupTask(p, c, ready) {
  const cut = cutTask(p, c);
  const full = fullGroups(p);
  const left = hasLeft(p);
  return {
    done: (s) => cut.done(s) && s.groups === full && s.over === left,
    apply: () => ({ ...ready, groups: full, over: left }),
    say(s) {
      if (!cut.done(s)) return cut.say(s);
      if (s.groups === full && left) return full ? c.markPart : c.markNone(p.b, p.a);
      return s.groups ? c.markMore(s.groups) : c.mark(p.b);
    },
    target: (s) => (cut.done(s) ? '[data-do="group"]' : cut.target(s)),
  };
}

export function walkFraction(a, op, b, t) {
  const p = { a, op, b };
  const c = t.coach;
  const { frac, rich } = makeFrac(t);
  const [endTitle] = conclude(a, op, b, t);
  const raw = rawResult(a, op, b);
  // The finished line: the counted answer, then how else it can be written.
  const low = raw && simplify(raw);
  const forms = raw && [rich(mixed({ n: raw.n, d: raw.d })), low.n > low.d && low.d > 1 && frac(low.n, low.d), low.d !== raw.d && frac(raw.n, raw.d)].filter(Boolean).reverse();
  const line = (x) => `<span class="ink-${x === a ? "a" : "b"}">${frac(x.n, x.d)}</span>`;
  const whole = raw ? `${line(a)} ${op} ${line(b)} = ${[...new Set(op === "÷" ? forms.slice(-1) : forms)].join(" = ")}` : "";
  const last = { title: endTitle, end: explain(a, op, b, t), work: whole };

  if (op === "×") {
    const total = a.d * b.d;
    const over = a.n * b.n;
    const rows = {
      title: c.rowsTitle(b), intro: c.ofIntro(a, b), from: { cols: 0, rows: 0 }, point: "area", after: c.rowsDone(b),
      task: {
        done: (s) => s.rows === b.n,
        apply: () => ({ cols: 0, rows: b.n }),
        say: (s) => (s.rows ? c.rowsNow(s.rows, b.n) : c.rowsDo(b.n)),
        target: () => '[data-slide="rows"]',
      },
    };
    const cols = {
      title: c.colsTitle(a), from: { cols: 0, rows: b.n }, point: "area", after: c.colsDone(a, b),
      ask: c.askDark, answer: over, hint: () => c.hintDark(a.n, b.n), fact: c.factDark(over), work: `${a.n} × ${b.n} = ${over}`,
      task: {
        done: (s) => s.cols === a.n && s.rows === b.n,
        apply: () => ({ cols: a.n, rows: b.n }),
        say: (s) => (s.rows !== b.n ? c.rowsNow(s.rows, b.n) : s.cols ? c.colsNow(s.cols, a.n) : c.colsDo(a.n)),
        target: (s) => `[data-slide="${s.rows !== b.n ? "rows" : "cols"}"]`,
      },
    };
    const one = { title: c.wholeTitle, intro: c.wholeIntro, from: { cols: a.n, rows: b.n }, ask: c.askTotal, answer: total, hint: () => c.hintTotal(a.d, b.d), fact: c.factTotal(over, total), work: `${a.d} × ${b.d} = ${total} → ${frac(over, total)}` };
    return [rows, cols, one, { ...last, from: { cols: a.n, rows: b.n } }];
  }

  if (!raw) return [{ ...last, from: fresh(p) }];
  const d = lcm(a.d, b.d);
  const ready = { ...fresh(p), ...matched(p) };
  const [an, bn] = [a.n * ready.ka, b.n * ready.kb];
  const scenes = [];
  // Only a fraction whose pieces change gets renamed.
  const renames = [[a, "a", an], [b, "b", bn]].filter(([x]) => x.d !== d);
  renames.forEach(([x, who, n], i) => {
    const k = d / x.d;
    scenes.push({
      title: i ? c.nextName : c.cutTitle, point: who,
      ...(i ? { from: ready } : { from: fresh(p), intro: c.cutIntro(a, b), task: cutTask(p, c), after: c.cutDone(d) }),
      ask: c.askRename(x, d), answer: n, hint: () => c.hintRename(x, k), fact: c.factRename(x, n, d),
      work: `<span class="ink-${who}">${frac(x.n, x.d)} = ${frac(`${x.n} × ${k}`, `${x.d} × ${k}`)} = ${frac(n, d)}</span>`,
    });
  });
  const done = { ...ready, inA: true, inB: true };
  if (op === "+") {
    scenes.push({ title: c.joinTitle, intro: renames.length ? "" : c.same(d), from: ready, point: "out", task: moveTask(p, c, ready), after: c.joined(d), ask: c.askAdd(d), answer: raw.n, hint: () => c.hintAdd(an, bn), fact: `${an} + ${bn} = ${raw.n}`, work: `${frac(an, d)} + ${frac(bn, d)} = ${frac(raw.n, d)}` });
    return [...scenes, { ...last, from: done }];
  }
  if (op === "−") {
    const short = raw.n < 0;
    const take = { title: c.takeTitle, intro: renames.length ? "" : c.same(d), from: ready, point: "out", task: moveTask(p, c, ready) };
    scenes.push(
      short
        ? { ...take, after: c.short, ask: c.askShort(d), answer: -raw.n, hint: () => c.hintShort(an, bn), fact: c.factShort(-raw.n) }
        : { ...take, after: c.taken(bn, d), ask: c.askSub(d), answer: raw.n, hint: () => c.hintSub(an, bn), fact: `${an} − ${bn} = ${raw.n}`, work: `${frac(an, d)} − ${frac(bn, d)} = ${frac(raw.n, d)}` },
    );
    return [...scenes, { ...last, from: done }];
  }
  const full = fullGroups(p);
  const extra = an % bn;
  const marked = { ...ready, groups: full, over: extra > 0 };
  scenes.push({ title: c.groupTitle(b), intro: c.groupIntro(a, b), from: ready, point: "groups", task: groupTask(p, c, ready), after: full ? c.marked : c.noneFull, ask: c.askGroups(b), answer: full, hint: () => c.hintGroups, fact: c.factGroups(full) });
  if (extra) scenes.push({ title: c.leftTitle, intro: c.leftIntro(extra), from: marked, point: "groups", ask: c.askLeft, answer: bn, hint: () => c.hintLeft(b, d), fact: c.factLeft(extra, bn) });
  return [...scenes, { ...last, from: marked }];
}

export function walkRatio({ story, times, blank }, col, t) {
  const c = t.coach;
  const [known, missing] = [1 - blank[col], blank[col]];
  const [x, y] = [RATIOS[story][known], RATIOS[story][missing]];
  const name = (r) => t.stories[story][r + 1].replace(/ \(.*/, "");
  const k = times[col];
  const build = {
    done: (s) => s.batches === k,
    apply: () => ({ batches: k }),
    say: (s) => (s.batches > k ? c.batchBack(name(known), x * k) : c.batchDo(name(known), x * s.batches, x * k)),
    target: (s) => (s.batches > k ? "#batch-less" : "#batch-more"),
  };
  return [
    { title: c.batchTitle, intro: t.whyGroups(...RATIOS[story]), from: { batches: 1 }, task: build, after: c.batchDone(name(known), x * k), ask: c.askBatches, answer: k, hint: () => t.hintFactor(x, x * k), fact: t.factTimes(k) },
    { title: t.ratioApplyTitle, intro: t.whyRatio, from: { batches: k }, ask: t.askApply(name(missing), y, k), answer: y * k, hint: () => t.hintApply(y, k), fact: `${y} × ${k} = ${y * k}` },
    { title: t.ratioEndTitle, from: { batches: k }, end: [t.ratioEnd(y * k)] },
  ];
}

/** Why the wall fraction x equals m. */
export function whyEqual(x, m, t) {
  if (m.d % x.d === 0) return t.whyCut(x, m.d / x.d, m);
  if (x.d % m.d === 0) return t.whyJoin(x, x.d / m.d, m);
  return t.whyBoth(x, m, simplify(x));
}

/** A slider for each word: [lowest, highest, start, picture and sentence for a value]. */
export const TRY = {
  numerator: [0, 6, 3, (v, t) => [bar([["a", v]], 6), t.tryNumerator(v)]],
  denominator: [2, 12, 4, (v, t) => [bar([["a", 1]], v), t.tryDenominator(v)]],
  equivalent: [1, 6, 2, (k, t) => [bar([["a", 1]], 2) + bar([["a", k]], 2 * k), t.tryEquivalent(k)]],
  common: [2, 12, 4, (v, t) => [bar([["a", v / 2]], v) + bar([["b", v / 3]], v), t.tryCommon(v, v % 2 === 0, v % 3 === 0)]],
  ratio: [1, 8, 2, (v, t) => [chips(v, "a") + chips(3, "b"), t.tryRatio(v)]],
  proportional: [1, 5, 2, (k, t) => [chipGroups(1, 2, k), t.tryProportional(k)]],
};
