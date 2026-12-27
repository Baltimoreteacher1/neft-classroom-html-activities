/**
 * Interactive explanations: short questions that build the answer one step at a time.
 * A scene is { title, why, picture, ask, answer, hint(given), fact }: the reason, one question, and what it shows.
 * The last scene has `end` in place of a question.
 */
import { conclude, lcm, RATIOS, rawResult, simplify } from "./lab-math.js";
import { area, bar, chipGroups, chips, groupsBar, makeFrac, model } from "./pictures.js";

export function walkFraction(a, op, b, t) {
  const [endTitle, end] = conclude(a, op, b, t);
  const last = { title: endTitle, picture: model(a, op, b, t), end };
  if (op === "×") {
    const total = a.d * b.d;
    const over = a.n * b.n;
    return [
      { title: t.cutTitle, why: t.whyMul(a, b), picture: area({ n: 0, d: a.d }, { n: 0, d: b.d }), ask: t.askGrid(a.d, b.d), answer: total, hint: () => t.hintTimes(a.d, b.d), fact: t.factGrid(total) },
      { title: t.overlapTitle, picture: area(a, b), ask: t.askOverlap(a.n, b.n), answer: over, hint: () => t.hintTimes(a.n, b.n), fact: t.factOverlap(over) },
      last,
    ];
  }
  const { rich } = makeFrac(t);
  const d = lcm(a.d, b.d);
  const [an, bn] = [(a.n * d) / a.d, (b.n * d) / b.d];
  const wholes = Math.max(1, Math.ceil(Math.max(an, bn) / d));
  const row = (x, cls, units, den) => `<div><p class="bar-label">${rich(`{${x.n}/${x.d}}`)}</p>${bar([[cls, units]], den, wholes)}</div>`;
  const own = [row(a, "a", a.n, a.d), row(b, "b", b.n, b.d)];
  const cut = [row(a, "a", an, d), row(b, "b", bn, d)].join("");
  // A fraction that already has the right pieces needs no question.
  const rename = (x, n, picture) =>
    x.d === d
      ? []
      : [{ title: t.renameTitle, picture, ask: t.askRename(x, d), answer: n, hint: () => t.hintRename(x, d / x.d), fact: t.factRename(x, n, d) }];
  const scenes =
    a.d === b.d
      ? [{ title: t.sizeTitle, why: t.whySizeOk, picture: own.join(""), ask: t.askWhole, answer: d, hint: () => t.hintWhole, fact: t.factWhole(d) }]
      : [
          {
            title: t.sameTitle, why: t.whySize(a.d, b.d), picture: own.join(""), ask: t.askLcm(a.d, b.d), answer: d, fact: t.factLcm(d),
            hint: (v) => (v > d && v % d === 0 ? t.hintLcmBig(v) : t.hintLcm(a.d, b.d)),
          },
          ...rename(a, an, row(a, "a", an, d) + own[1]),
          ...rename(b, bn, cut),
        ];
  const count = { title: { "+": t.addTitle, "−": t.subTitle, "÷": t.divTitle }[op], why: a.d === b.d ? "" : t.whyCount, picture: cut };
  const raw = rawResult(a, op, b);
  if (op === "+") scenes.push({ ...count, ask: t.askAdd(an, bn), answer: raw.n, hint: () => t.hintAdd, fact: `${an} + ${bn} = ${raw.n}` });
  else if (op === "−" && raw.n < 0)
    scenes.push({ ...count, ask: t.askShort(an, bn), answer: -raw.n, hint: () => t.hintShort(an, bn), fact: t.factShort(-raw.n) });
  else if (op === "−") scenes.push({ ...count, ask: t.askSub(an, bn), answer: raw.n, hint: () => t.hintSub(bn), fact: `${an} − ${bn} = ${raw.n}` });
  else if (raw) {
    const full = Math.floor(an / bn);
    const extra = an % bn;
    scenes.push({ ...count, why: t.whyDiv(a, b), ask: t.askGroups(bn, an), answer: full, hint: () => t.hintGroups(bn, an), fact: t.factGroups(full) });
    if (extra)
      scenes.push({
        title: t.leftTitle, why: t.whyLeft, picture: cut + groupsBar(an, bn, d, wholes),
        ask: t.askLeft(extra), answer: bn, hint: () => t.hintLeft(b, d), fact: t.factLeft(extra, bn),
      });
  }
  return [...scenes, last];
}

/** How to find the blank in column c of a ratio table. */
export function walkRatio({ story, times, blank }, c, t) {
  const [known, missing] = [1 - blank[c], blank[c]];
  const [x, y] = [RATIOS[story][known], RATIOS[story][missing]];
  const name = (r) => t.stories[story][r + 1].replace(/ \(.*/, "");
  const k = times[c];
  const picture = chipGroups(...RATIOS[story], k);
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
