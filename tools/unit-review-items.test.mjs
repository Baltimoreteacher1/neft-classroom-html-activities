#!/usr/bin/env node
// Original Skill Review items: every answer is recomputed here from the numbers a
// student reads (not from the generator's own key), over many seeds, normal and hard.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { loadUnit, make, ROOT, readRoot } from "./lib/review-page-loader.mjs";

const SEEDS = 300;
const ITEM_UNITS = [2, 3, 6, 7, 8];

const text = (html) =>
  String(html)
    .replace(
      /<span class="frac"><span class="num-top">([^<]*)<\/span><span class="num-bot">([^<]*)<\/span><\/span>/g,
      " $1/$2 ",
    )
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/−/g, "-")
    .replace(/\s+/g, " ")
    .trim();

const nums = (s) => (text(s).match(/\d+(?:\.\d+)?/g) || []).map(Number);
const fracs = (s) => [...text(s).matchAll(/(\d+)\/(\d+)/g)].map((m) => [+m[1], +m[2]]);
const round = (n) => Math.round(n * 1e6) / 1e6;
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const isPrime = (n) =>
  n > 1 && Array.from({ length: n - 2 }, (_, i) => i + 2).every((d) => n % d !== 0);
const exactlyOne = (q, isRight) => {
  const hits = q.options
    .map((o, i) => (isRight(text(o.html)) ? i : null))
    .filter((i) => i !== null);
  assert.equal(hits.length, 1, `one correct option in: ${q.options.map((o) => text(o.html))}`);
  return hits[0];
};
const evaluate = (expr) => {
  const [l, op, r] = expr.split(/ ([×÷−-]) /);
  const value = (t) => (t.includes("/") ? Number(t.split("/")[0]) / Number(t.split("/")[1]) : +t);
  const a = value(l.trim()),
    b = value(r.trim());
  return op === "×" ? a * b : op === "÷" ? a / b : a - b;
};

// Each solver returns { good, bad }: a response that must pass and one that must fail.
const numeric = (value, wrong = value + 1) => ({ good: String(value), bad: String(wrong) });
const blanks = (values) => ({
  good: values.map(String),
  bad: values.map((v, i) => String(i ? v : v + 1)),
});
const choice = (q, index) => ({ good: index, bad: (index + 1) % q.options.length });
const inequality = (point, sym) => {
  const good = {
    point,
    open: sym === "<" || sym === ">",
    dir: sym === ">" || sym === "≥" ? "right" : "left",
  };
  return { good, bad: { ...good, open: !good.open } };
};

const SOLVE = {
  sr2_divideExact: (q) => {
    const [n, d] = nums(q.prompt);
    assert.equal(n % d, 0);
    return numeric(n / d);
  },
  sr2_quotientRemainder: (q) => {
    const [n, d] = nums(q.prompt);
    assert.ok(n % d > 0);
    return blanks([Math.floor(n / d), n % d]);
  },
  sr2_remainderContext: (q) => {
    const [n, d] = nums(q.prompt);
    return numeric(Math.ceil(n / d), Math.floor(n / d));
  },
  sr2_decimalAdd: (q) => {
    const [a, b] = nums(q.prompt);
    return numeric(round(a + b), round(a + b + 0.1));
  },
  sr2_decimalSubtract: (q) => {
    const [a, b] = nums(q.prompt);
    assert.ok(a > b);
    return numeric(round(a - b), round(a - b + 0.1));
  },
  sr2_decimalError: (q) => {
    const [a, b, shown] = nums(q.work);
    const sum = round(a + b);
    assert.notEqual(shown, sum, "the student work must be wrong");
    const mistake = exactlyOne(q, (t) => /last digits were lined up/.test(t));
    return { good: { mistake, fix: String(sum) }, bad: { mistake, fix: String(shown) } };
  },
  sr2_decimalProduct: (q) => {
    const [a, b] = nums(q.prompt);
    return numeric(round(a * b), round(a * b * 10));
  },
  sr2_decimalCost: (q) => {
    const [price, pounds] = nums(q.prompt);
    return numeric(round(price * pounds));
  },
  sr2_placePoint: (q) => {
    const [, , , a, b] = nums(q.prompt);
    return choice(
      q,
      exactlyOne(q, (t) => Math.abs(+t - a * b) < 1e-9),
    );
  },
  sr3_betterBuy: (q) => {
    const [n1, t1, n2, t2] = nums(q.prompt);
    assert.notEqual(round(t1 / n1), round(t2 / n2));
    return blanks([round(t1 / n1), round(t2 / n2)]);
  },
  sr3_checkEquivalent: (q) => {
    const [a, b] = nums(q.prompt);
    const right = q.options
      .map((o, i) => [i, nums(o.html)])
      .filter(([, [x, y]]) => x * b === y * a)
      .map(([i]) => i);
    assert.equal(right.length, 2);
    return { good: right, bad: [right[0]] };
  },
  sr3_convertDown: (q) => {
    const [, k, n] = nums(q.prompt);
    return numeric(n * k);
  },
  sr3_convertUp: (q) => {
    const [, k, measured] = nums(q.prompt);
    return numeric(measured / k);
  },
  sr3_factorChoice: (q) => {
    const [, small] = text(q.prompt).match(/change \d+ (\w+) to/);
    const [n] = nums(q.prompt);
    const index = exactlyOne(q, (t) => {
      const [top, bottom] = t.split("/").map((part) => part.trim().split(" "));
      return bottom[1] === small && top[0] === "1";
    });
    const k = nums(q.options[index].html)[1];
    assert.equal(n % k, 0);
    return choice(q, index);
  },
  sr6_wholeByFraction: (q) => {
    const [w] = nums(q.prompt);
    const [[a, b]] = fracs(q.prompt);
    assert.equal((w * b) % a, 0);
    return numeric((w * b) / a);
  },
  sr6_wholeByFractionStory: (q) => SOLVE.sr6_wholeByFraction(q),
  sr6_sameValue: (q) => {
    const [w] = nums(q.prompt);
    const [[a, b]] = fracs(q.prompt);
    return choice(
      q,
      exactlyOne(q, (t) => Math.abs(evaluate(t) - (w * b) / a) < 1e-9),
    );
  },
  sr6_howManyPieces: (q) => {
    const [[a, b], [c, d]] = fracs(q.prompt);
    assert.equal((a * d) % (b * c), 0);
    return numeric((a * d) / (b * c));
  },
  sr6_partOfServing: (q) => {
    const [[c, d], [a, b]] = fracs(q.prompt);
    const top = a * d,
      bottom = b * c;
    assert.ok(top < bottom, "less than one serving");
    return { good: `${top}/${bottom}`, bad: `${bottom}/${top}` };
  },
  sr6_pickExpression: (q) => {
    const [[a, b], [c, d]] = fracs(q.prompt);
    const want = `${a}/${b} ÷ ${c}/${d}`;
    const index = exactlyOne(q, (t) => Math.abs(evaluate(t) - (a * d) / (b * c)) < 1e-9);
    assert.equal(text(q.options[index].html).replace(/\s+/g, " "), want);
    return choice(q, index);
  },
  sr6_lcmSchedule: (q) => {
    const [a, b] = nums(q.prompt);
    let l = a;
    while (l % b) l += a;
    return numeric(l, a * b === l ? l * 2 : a * b);
  },
  sr6_primeForm: (q) => {
    const [n] = nums(q.prompt);
    return choice(
      q,
      exactlyOne(q, (t) => {
        const f = nums(t);
        return f.every(isPrime) && f.reduce((p, x) => p * x, 1) === n;
      }),
    );
  },
  sr6_factorTree: (q) => {
    const answers = q.template.map((line) => {
      const [whole, factor] = nums(line.replace(/\{\d\}/, ""));
      assert.equal(whole % factor, 0);
      assert.ok(isPrime(factor) && isPrime(whole / factor), "tree ends are prime");
      return whole / factor;
    });
    return blanks(answers);
  },
  sr6_exponentForm: (q) => {
    const [n, s, k] = nums(q.template[0].replace(/\{\d\}/g, ""));
    assert.ok(isPrime(s) && isPrime(k) && s !== k);
    let rest = n;
    const count = (p) => {
      let c = 0;
      while (rest % p === 0) {
        rest /= p;
        c++;
      }
      return c;
    };
    const out = [count(s), count(k)];
    assert.equal(rest, 1);
    return blanks(out);
  },
  sr7_moveOnPlane: (q) => {
    const m = text(q.prompt).match(
      /at \((-?\d+), (-?\d+)\), moves (\d+) units (left|right), then (\d+) units (up|down)/,
    );
    const x = +m[1] + (m[4] === "right" ? +m[3] : -m[3]);
    const y = +m[2] + (m[6] === "up" ? +m[5] : -m[5]);
    return blanks([x, y]);
  },
  sr8_solveAddIneq: (q) => {
    const [, a, sym, b] = text(q.prompt).match(/Solve x \+ (\d+) ([<>≤≥]) (\d+)/);
    return inequality(b - a, sym);
  },
  sr8_solveMulIneq: (q) => {
    const [, k, sym, m] = text(q.prompt).match(/Solve (\d+)x ([<>≤≥]) (\d+)/);
    assert.equal(m % k, 0);
    return inequality(m / k, sym);
  },
  sr8_leastWhole: (q) => {
    const [k, goal] = nums(q.prompt);
    return numeric(Math.ceil(goal / k), Math.floor(goal / k));
  },
  sr8_chooseModel: (q) => {
    const [a, t] = nums(q.prompt);
    const s = text(q.prompt);
    const sym = /at most/.test(s) ? "≤" : /at least/.test(s) ? "≥" : /exactly/.test(s) ? "=" : "<";
    return choice(
      q,
      exactlyOne(q, (o) => o === `${a}t ${sym} ${t}`),
    );
  },
  sr8_solveStory: (q) => {
    const [total, groups] = nums(q.prompt);
    assert.equal(total % groups, 0);
    return blanks([groups, total / groups]);
  },
  sr8_greatestWhole: (q) => {
    const [limit, each] = nums(q.prompt);
    return numeric(Math.floor(limit / each), Math.ceil(limit / each));
  },
};

const seen = new Set();
for (const u of ITEM_UNITS) {
  const file = `curriculum/review-expeditions/skill-review/items-u${u}.js`;
  const ctx = loadUnit(u);
  const before = new Set(ctx.RX.G.keys());
  vm.runInContext(readRoot(file), ctx);
  const added = ctx.RX.G.keys().filter((k) => !before.has(k));
  assert.ok(added.length, `${file} adds generators`);
  for (const key of added) {
    assert.ok(SOLVE[key], `no independent solver for ${key}`);
    seen.add(key);
    for (const hard of [false, true])
      for (let seed = 1; seed <= SEEDS; seed++) {
        const where = `${key} seed ${seed}${hard ? " hard" : ""}`;
        const q = make(ctx, key, seed, { hard });
        const all = [q.prompt, q.solution, ...q.hints, q.hintEs, q.feedback.correct].join(" ");
        assert.ok(!/undefined|NaN|Infinity|\.\d{5,}/.test(all), `${where}: ${text(all)}`);
        assert.equal(q.hints.length, 3, where);
        if (q.options) {
          const labels = q.options.map((o) => text(o.html));
          assert.equal(new Set(labels).size, labels.length, `${where}: repeated option ${labels}`);
        }
        const { good, bad } = SOLVE[key](q);
        assert.equal(
          ctx.RX.check(q, good).correct,
          true,
          `${where}: rejects ${JSON.stringify(good)}`,
        );
        assert.equal(
          ctx.RX.check(q, bad).correct,
          false,
          `${where}: accepts ${JSON.stringify(bad)}`,
        );
      }
  }
}
assert.deepEqual(
  Object.keys(SOLVE).filter((k) => !seen.has(k)),
  [],
  "every solver has a generator",
);

// Coverage: each Units 2-9 lesson has auto-checked practice.
const manifest = JSON.parse(readRoot("data/curriculum-manifest.json"));
const thin = [];
for (let u = 2; u <= 9; u++) {
  const ctx = loadUnit(u);
  const file = `curriculum/review-expeditions/skill-review/items-u${u}.js`;
  if (existsSync(join(ROOT, file))) vm.runInContext(readRoot(file), ctx);
  const count = {};
  for (const key of ctx.RX.G.keys()) {
    const q = make(ctx, key, 7);
    if (key.startsWith("u3b_") || q.type === "cr") continue;
    count[q.lesson] = (count[q.lesson] || 0) + 1;
  }
  for (const lesson of manifest.lessons.filter((l) => l.unit === u))
    if ((count[lesson.id] || 0) < 2) thin.push(`${lesson.id} (${count[lesson.id] || 0})`);
}
assert.deepEqual(thin, [], "lessons with fewer than two review items");

console.log(
  `unit-review-items: ${seen.size} new generators verified; all Unit 2-9 lessons covered`,
);
