/**
 * Interactive explanations: short questions that build the answer one step at a time.
 * A scene is { title, why, ask, answer, hint(given), fact, work }: the reason, one question, what it shows, and the line of math it adds.
 * Fractions also have { from, point, doIt, read(state) }: how the picture starts, where to look, what to do on it, and an answer read off it.
 * The last scene has `end` in place of a question.
 */
import { conclude, lcm, mixed, RATIOS, rawResult, simplify } from "./lab-math.js";
import { bar, chipGroups, chips, makeFrac } from "./pictures.js";
import { batches } from "./ratio-art.js";
import { cutsMatch, fresh, matched } from "./stage-model.js";

export function walkFraction(a, op, b, t) {
  const p = { a, op, b };
  const { frac, rich } = makeFrac(t);
  const [endTitle, end] = conclude(a, op, b, t);
  const raw = rawResult(a, op, b);
  // The finished line: the counted answer, then how else it can be written.
  const low = raw && simplify(raw);
  const forms = raw && [rich(mixed({ n: raw.n, d: raw.d })), low.n > low.d && low.d > 1 && frac(low.n, low.d), low.d !== raw.d && frac(raw.n, raw.d)].filter(Boolean).reverse();
  const line = (x) => `<span class="ink-${x === a ? "a" : "b"}">${frac(x.n, x.d)}</span>`;
  const whole = raw ? `${line(a)} ${op} ${line(b)} = ${[...new Set(op === "÷" ? forms.slice(-1) : forms)].join(" = ")}` : "";
  const last = { title: endTitle, end, work: whole };
  if (op === "×") {
    const total = a.d * b.d;
    const over = a.n * b.n;
    const none = { cols: 0, rows: 0 };
    return [
      { title: t.cutTitle, why: t.whyMul(a, b), from: none, ask: t.askGrid(a.d, b.d), answer: total, hint: () => t.hintTimes(a.d, b.d), fact: t.factGrid(total), work: `${a.d} × ${b.d} = ${total} ${rich(`→ {?/${total}}`)}` },
      { title: t.overlapTitle, from: none, point: "area", doIt: t.doShade, ask: t.askOverlap(a.n, b.n), answer: over, hint: () => t.hintTimes(a.n, b.n), fact: t.factOverlap(over), work: `${frac(`${a.n} × ${b.n}`, `${a.d} × ${b.d}`)} = ${frac(over, total)}` },
      { ...last, from: { cols: a.n, rows: b.n } },
    ];
  }
  const d = lcm(a.d, b.d);
  const cut = matched(p);
  const whole1 = fresh(p);
  const ready = { ...whole1, ...cut };
  const [an, bn] = [a.n * cut.ka, b.n * cut.kb];
  // A fraction that already has the right pieces needs no question.
  const rename = (x, who, n) => {
    const k = d / x.d;
    if (k === 1) return [];
    return [{
      title: t.renameTitle, from: ready, point: who, ask: t.askRename(x, d), answer: n, hint: () => t.hintRename(x, k), fact: t.factRename(x, n, d),
      work: `<span class="ink-${who}">${frac(x.n, x.d)} = ${frac(`${x.n} × ${k}`, `${x.d} × ${k}`)} = ${frac(n, d)}</span>`,
    }];
  };
  const scenes =
    a.d === b.d
      ? [{ title: t.sizeTitle, why: t.whySizeOk, from: whole1, ask: t.askWhole, answer: d, hint: () => t.hintWhole, fact: t.factWhole(d) }]
      : [
          {
            title: t.sameTitle, why: t.whySize(a.d, b.d), from: whole1, point: "cut", doIt: t.doCut, ask: t.askLcm(a.d, b.d), answer: d, fact: t.factLcm(d),
            hint: (v) => (v > d && v % d === 0 ? t.hintLcmBig(v) : t.hintLcm(a.d, b.d)),
            // Matching the two bars on the picture answers the question too.
            read: (s) => (cutsMatch(p, s) ? a.d * s.ka : null),
          },
          ...rename(a, "a", an),
          ...rename(b, "b", bn),
        ];
  const count = { title: { "+": t.addTitle, "−": t.subTitle, "÷": t.divTitle }[op], why: a.d === b.d ? "" : t.whyCount, from: ready, point: op === "÷" ? "groups" : "out" };
  const sum = (n) => `${an} ${op} ${bn} = ${n}`;
  const done = { ...ready, inA: true, inB: true };
  if (op === "+") return [...scenes, { ...count, doIt: a.n && b.n ? t.doMove : "", ask: t.askAdd(an, bn), answer: raw.n, hint: () => t.hintAdd, fact: sum(raw.n), work: `${frac(an, d)} + ${frac(bn, d)} = ${frac(raw.n, d)}` }, { ...last, from: done }];
  if (op === "−") {
    const short = raw.n < 0;
    return [
      ...scenes,
      short
        ? { ...count, ask: t.askShort(an, bn), answer: -raw.n, hint: () => t.hintShort(an, bn), fact: t.factShort(-raw.n) }
        : { ...count, doIt: a.n && b.n ? t.doTake : "", ask: t.askSub(an, bn), answer: raw.n, hint: () => t.hintSub(bn), fact: sum(raw.n), work: `${frac(an, d)} − ${frac(bn, d)} = ${frac(raw.n, d)}` },
      { ...last, from: done },
    ];
  }
  if (!raw) return [...scenes, { ...last, from: ready }];
  const full = Math.floor(an / bn);
  const extra = an % bn;
  scenes.push({ ...count, why: t.whyDiv(a, b), doIt: an ? t.doGroup : "", ask: t.askGroups(bn, an), answer: full, hint: () => t.hintGroups(bn, an), fact: t.factGroups(full) });
  const out = { ...ready, groups: full, over: extra > 0 };
  if (extra) scenes.push({ title: t.leftTitle, why: t.whyLeft, from: out, point: "groups", ask: t.askLeft(extra), answer: bn, hint: () => t.hintLeft(b, d), fact: t.factLeft(extra, bn) });
  return [...scenes, { ...last, from: out }];
}

/** How to find the blank in column c of a ratio table. */
export function walkRatio({ story, times, blank }, c, t) {
  const [known, missing] = [1 - blank[c], blank[c]];
  const [x, y] = [RATIOS[story][known], RATIOS[story][missing]];
  const name = (r) => t.stories[story][r + 1].replace(/ \(.*/, "");
  const k = times[c];
  const picture = batches(story, RATIOS[story], k);
  return [
    { title: t.ratioWalkTitle, why: t.whyGroups(...RATIOS[story]), picture, ask: t.askTimes(name(known), x, x * k), answer: k, hint: () => t.hintFactor(x, x * k), fact: t.factTimes(k) },
    { title: t.ratioApplyTitle, why: t.whyRatio, picture, ask: t.askApply(name(missing), y, k), answer: y * k, hint: () => t.hintApply(y, k), fact: `${y} × ${k} = ${y * k}` },
    { title: t.ratioEndTitle, picture, end: t.ratioEnd(y * k) },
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
