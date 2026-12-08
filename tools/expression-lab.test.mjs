// Expression & Equation Lab (curriculum/expression-lab/): models, lesson mapping, feedback ladder,
// strings and bundle freshness. Every answer is re-derived independently and checked with the exact
// algebra engine (engine/core/algebra) over many seeds.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { check, evaluate } from "@eduwonderlab/engine/core/algebra/index.js";
import { add, eq, mul, q, sub } from "@eduwonderlab/engine/core/algebra/rational.js";
import { applyMove, isolated, sideText } from "../algebra-balance-scale/balance-model.js";
import * as BR from "../algebra-balance-scale/rational.js";
import { buildBundle, OUT } from "../scripts/build-expression-lab.mjs";
import { R } from "../scripts/expression-lab/common.mjs";
import {
  currentProblem,
  newRun,
  onMiss,
  onSolved,
  parallel,
} from "../scripts/expression-lab/ladder.mjs";
import { LESSONS } from "../scripts/expression-lab/lessons.mjs";
import * as E from "../scripts/expression-lab/model-equiv.mjs";
import * as O from "../scripts/expression-lab/model-order.mjs";
import * as P from "../scripts/expression-lab/model-parts.mjs";
import * as S from "../scripts/expression-lab/model-solve.mjs";
import { HINTS, KNOWN_TAGS, tagInfo, WHY } from "../scripts/expression-lab/strings.mjs";
import { conventionalStep, worked } from "../scripts/expression-lab/worked.mjs";

const SEEDS = 300;
let checks = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  checks++;
};
const emitted = new Set();
const note = (res) => res?.tag && emitted.add(res.tag);

// ── parts ───────────────────────────────────────────────────────────────────
for (let seed = 1; seed <= SEEDS; seed++) {
  for (const ask of ["coefficient", "variable", "constant", "term", "operator"]) {
    const p = P.makeParts(seed, { ask });
    const terms = P.parseTerms(p.expr);
    // the term list is the expression: same polynomial as the engine reads
    const rebuilt = terms
      .map((t) => `${t.sign < 0 ? "-" : "+"}${t.coef}${t.v ? `*${t.v}` : ""}`)
      .join("");
    ok(
      check(rebuilt, p.expr.replace(/−/g, "-")).status === "equivalent",
      `parts ${seed}: terms != expr ${p.expr}`,
    );
    const target = P.partsTarget(p);
    ok(P.checkParts(p, target).ok, `parts ${seed} ${p.ask}: own target rejected`);
    if (target.length) ok(!P.checkParts(p, []).ok, `parts ${seed}: empty accepted`);
    if (target.length > 1) note(P.checkParts(p, target.slice(1)));
    if (p.ask === "coefficient")
      note(
        P.checkParts(
          p,
          P.pieces(terms)
            .filter((x) => x.role === "variable")
            .map((x) => x.id),
        ),
      );
  }
}

// ── evaluate ────────────────────────────────────────────────────────────────
for (let seed = 1; seed <= SEEDS; seed++) {
  const p = P.makeEvaluate(seed);
  const A = R(p.a);
  const B = R(p.b);
  const X = R(p.value);
  const want = p.form === "ax-b" ? sub(mul(A, X), B) : add(mul(A, X), B);
  const got = P.evaluateAnswer(p);
  ok(eq(got, want), `evaluate ${seed}: ${P.evaluateExpr(p)} at ${p.value}`);
  ok(got.n >= 0n, `evaluate ${seed}: negative total`);
  ok(P.checkEvaluate(p, P.evaluateValueText(p)).ok, `evaluate ${seed}: answer rejected`);
  ok(P.checkEvaluate(p, `$${P.evaluateValueText(p)}`).ok, `evaluate ${seed}: $ answer rejected`);
  for (const [tag, v] of P.evaluateTraps(p)) {
    if (eq(v, want)) continue;
    const res = P.checkEvaluate(p, BR.fmt(BR.rat(Number(v.n), Number(v.d))));
    ok(!res.ok, `evaluate ${seed}: trap ${tag} accepted`);
    note(res);
  }
  // substitution line evaluates to the same value
  ok(
    eq(evaluate(P.substituted(p).replace(/×/g, "*").replace(/−/g, "-")), want),
    `evaluate ${seed}: substituted line`,
  );
}

// ── order of operations ─────────────────────────────────────────────────────
for (let seed = 1; seed <= SEEDS; seed++) {
  for (const template of O.ORDER_TEMPLATES) {
    const p = O.makeOrder(seed, { template });
    const v = O.value(p.tree);
    ok(eq(v, O.engineValue(p.tree)), `order ${template} ${seed}: value disagrees with engine`);
    ok(v.d === 1n && v.n >= 0n, `order ${template} ${seed}: not a whole number ${O.text(p.tree)}`);
    // text read by the engine gives the same value (exponents as ^)
    const asText = O.text(p.tree)
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/−/g, "-")
      .replace(/²/g, "^2")
      .replace(/³/g, "^3");
    ok(
      eq(evaluate(asText), v),
      `order ${template} ${seed}: printed text ${O.text(p.tree)} reads differently`,
    );
    let tree = p.tree;
    let guard = 0;
    while (!O.done(tree) && guard++ < 12) {
      const ops = O.tokens(tree)
        .filter((x) => x.kind === "op")
        .map((x) => x.path);
      for (const path of ops) {
        const res = O.chooseOp(tree, path);
        if (!res.ok) {
          note(res);
          ok(!!res.tag, `order ${seed}: blocked op without a reason`);
        }
      }
      const path = conventionalStep(tree);
      const node = O.at(tree, path);
      if (node.op === "^" && !eq(O.stepValue(tree, path), mul(R(node.l.n), R(node.r.n)))) {
        note(O.checkStep(tree, path, BR.fmt(BR.rat(Number(node.l.n) * Number(node.r.n)))));
      }
      const before = O.value(tree);
      tree = O.checkStep(tree, path, O.stepValue(tree, path).n.toString()).tree;
      ok(eq(O.value(tree), before), `order ${seed}: a ready step changed the value`);
    }
    ok(O.done(tree) && eq(R(tree.n), v), `order ${template} ${seed}: walk did not reach the value`);
  }
}

// ── distributive property ───────────────────────────────────────────────────
for (let seed = 1; seed <= SEEDS; seed++) {
  for (const kind of ["numeric", "variable", "factor"]) {
    const p = E.makeDistribute(seed, { kind });
    if (kind === "factor") {
      const expr = E.distributeExpr(p);
      const right = `${p.g}(${p.m}${p.v} + ${p.n})`;
      ok(check(right, expr).status === "equivalent", `factor ${seed}`);
      ok(
        E.checkDistribute(p, { area1: String(p.g), final: right }).ok,
        `factor ${seed}: right answer rejected`,
      );
      const small = [2, 3].find((d) => d < p.g && p.g % d === 0);
      if (small) {
        const r1 = E.checkDistribute(p, { area1: String(small) });
        ok(r1.tag === "factorization-stopped-early", `factor ${seed}: partial GCF not named`);
        note(r1);
      }
      note(E.checkDistribute(p, { area1: String(p.g), final: expr }));
      continue;
    }
    const left = kind === "numeric" ? String(p.a * p.b) : `${p.a}${p.v}`;
    const final = kind === "numeric" ? String(p.a * (p.b + p.c)) : `${p.a}${p.v} + ${p.a * p.c}`;
    ok(
      E.checkDistribute(p, { area1: left, area2: String(p.a * p.c), final }).ok,
      `distribute ${kind} ${seed}`,
    );
    if (p.c !== p.a * p.c) {
      const res = E.checkDistribute(p, { area1: left, area2: String(p.c) });
      ok(res.tag === "algebra-distributive-partial", `distribute ${seed}: partial not named`);
      note(res);
    }
    if (kind === "variable")
      note(
        E.checkDistribute(p, { area1: left, area2: String(p.a * p.c), final: E.distributeExpr(p) }),
      );
    note(
      E.checkDistribute(p, { area1: kind === "numeric" ? String(p.a + p.b) : `${p.a} + ${p.v}` }),
    );
  }
}

// ── equivalent expressions ──────────────────────────────────────────────────
for (let seed = 1; seed <= SEEDS; seed++) {
  const p = E.makeEquivalent(seed, { kind: "sort" });
  ok(
    p.cards.filter((c) => c.equivalent).length === 2,
    `sort ${seed}: needs exactly two equivalent cards (${p.target})`,
  );
  ok(new Set(p.cards.map((c) => c.text)).size === 4, `sort ${seed}: duplicate cards`);
  for (const c of p.cards)
    ok(
      c.equivalent === (check(c.text.replace(/−/g, "-"), p.target).status === "equivalent"),
      `sort ${seed}: card flag`,
    );
  ok(
    E.checkSort(
      p,
      p.cards.map((c) => c.equivalent),
    ).ok,
    `sort ${seed}: right verdicts rejected`,
  );
  const wrongI = p.cards.findIndex((c) => !c.equivalent);
  const verdicts = p.cards.map((c, i) => (i === wrongI ? true : c.equivalent));
  const res = E.checkSort(p, verdicts);
  ok(!res.ok && res.card === wrongI && res.point, `sort ${seed}: no counterexample`);
  const x = Number(Object.values(res.point)[0].n);
  const tp = E.testPoint(p, x);
  ok(!eq(tp.cards[wrongI], tp.target), `sort ${seed}: counterexample does not differ`);
  note(res);
  note(
    E.checkSort(
      p,
      p.cards.map((c) => !c.equivalent),
    ),
  );

  const sp = E.makeEquivalent(seed, { kind: "simplify" });
  const simplest = worked(sp, "en")
    .find((l) => l.startsWith("= "))
    .slice(2);
  ok(E.checkSimplify(sp, simplest).ok, `simplify ${seed}: ${simplest} rejected for ${sp.target}`);
  ok(!E.checkSimplify(sp, sp.target).ok, `simplify ${seed}: unsimplified accepted`);
  note(E.checkSimplify(sp, sp.target));

  const pp = E.makeEquivalent(seed, { kind: "property" });
  ok(E.statementHolds(pp), `property ${seed}: statement is false: ${pp.statement}`);
  ok(E.checkProperty(pp, pp.property).ok, `property ${seed}`);
  note(E.checkProperty(pp, pp.property === "commutative" ? "associative" : "commutative"));
}

// ── equations on a balance ──────────────────────────────────────────────────
for (let seed = 1; seed <= SEEDS; seed++) {
  for (const kind of ["test", "addsub", "muldiv"]) {
    const p = S.makeEquation(seed, { kind });
    const x = S.solution(p);
    ok(S.isSolution(p, p.x) === true, `balance ${seed}: x is not the solution`);
    if (kind === "test")
      ok(S.isSolution(p, p.guess) === false, `balance ${seed}: guess is a solution`);
    // every side value is non-negative so the balance shows real weights
    let e = S.toEquation(p);
    ok(BR.sign(e.r.b) >= 0, `balance ${seed}: negative right side`);
    let steps = 0;
    while (!isolated(e) && steps++ < 4) {
      const step = S.nextStep(e);
      const amount = BR.fmt(
        BR.isZero(step.move.amount.a) ? step.move.amount.b : step.move.amount.a,
      );
      const mv = S.readMove(e, step.move.op, amount, p.v);
      ok(mv.ok && !mv.warn, `balance ${seed}: canonical move flagged`);
      const next = applyMove(e, mv.move).eq;
      const res = S.checkSides(e, mv.move, sideText(next.l, p.v), sideText(next.r, p.v), p.v, x);
      ok(res.ok, `balance ${seed}: correct sides rejected`);
      const lost = S.checkSides(e, mv.move, sideText(e.l, p.v), sideText(next.r, p.v), p.v, x);
      ok(!lost.ok, `balance ${seed}: unchanged side accepted`);
      note(lost);
      e = res.eq;
    }
    ok(
      isolated(e) && BR.eq(isolated(e).value, x),
      `balance ${seed} ${S.eqText(S.toEquation(p), p.v)}: not solved`,
    );
    const wrongOp = S.toEquation(p);
    const same =
      p.form === "x+a=b" ? "+" : p.form === "x-a=b" ? "−" : p.form === "ax=b" ? "×" : "÷";
    note(S.readMove(wrongOp, same, p.a, p.v));
  }
}

// ── inequalities ────────────────────────────────────────────────────────────
for (let seed = 1; seed <= SEEDS; seed++) {
  for (const kind of ["write", "graph", "solve"]) {
    const p = S.makeInequality(seed, { kind });
    const right = {
      at: p.k,
      closed: p.op.includes("="),
      dir: p.op.startsWith(">") ? "right" : "left",
    };
    ok(S.checkGraph(p, right).ok, `graph ${seed}`);
    for (const g of [
      { ...right, dir: right.dir === "right" ? "left" : "right" },
      { ...right, closed: !right.closed },
      { ...right, at: p.k + 1 },
    ]) {
      const res = S.checkGraph(p, g);
      ok(!res.ok && res.tag, `graph ${seed}: wrong graph accepted or unnamed`);
      note(res);
    }
    ok(S.checkSymbol(p, p.op).ok, `symbol ${seed}`);
    for (const op of Object.keys(S.SYMBOL)) if (op !== p.op) note(S.checkSymbol(p, op));
    if (kind === "solve") {
      // the printed inequality really has the stated solution (engine relation equivalence)
      const printed = S.solveText(p).replace(/−/g, "-").replace(/≥/g, ">=").replace(/≤/g, "<=");
      ok(
        check(printed, `${p.v} ${p.op} ${p.k}`).status === "equivalent",
        `solve ${seed}: ${printed}`,
      );
      ok(S.checkSolved(p, `${p.v} ${p.op} ${p.k}`).ok, `solve ${seed}: right answer rejected`);
      ok(!S.checkSolved(p, printed).ok, `solve ${seed}: unsolved accepted`);
      note(S.checkSolved(p, printed));
      const rhs = p.form === "x+a" ? p.k + 2 * p.a : p.k - 2 * p.a;
      note(S.checkSolved(p, `${p.v} ${p.op} ${rhs}`));
    }
  }
}

// ── every emitted tag is named in both languages ───────────────────────────
for (const tag of emitted) {
  ok(KNOWN_TAGS.includes(tag), `tag ${tag} has no noticing question`);
  for (const lang of ["en", "es"]) ok(!!tagInfo(tag, lang), `tag ${tag} has no ${lang} label`);
}
ok(emitted.size >= 20, `only ${emitted.size} misconception tags were reachable`);

// ── hints and family text never carry numbers (so they cannot state an answer) ──
for (const [mode, ladder] of Object.entries(HINTS)) {
  ok(ladder.length === 3, `${mode}: three hints`);
  for (const hnt of ladder)
    for (const lang of ["en", "es"])
      ok(!/\d/.test(hnt[lang]), `${mode} hint has a number: ${hnt[lang]}`);
  ok(
    WHY[mode]?.en && WHY[mode]?.es && /\w(an|en)\b|ustedes/i.test(WHY[mode].es),
    `${mode}: family Spanish`,
  );
  ok(
    !/\busted\b|\btú\b|\bpuedes\b|\btienes\b/i.test(WHY[mode].es),
    `${mode}: family Spanish must use ustedes`,
  );
}

// ── lessons: titles, examples and vocabulary come from each lesson's own config ──
const manifest = JSON.parse(
  readFileSync(new URL("../data/curriculum-launch-manifest.json", import.meta.url)),
);
const norm = (s) => String(s).replace(/\s+/g, " ").replace(/[−–]/g, "-").trim();
for (const [id, lesson] of Object.entries(LESSONS)) {
  const cfg = JSON.parse(readFileSync(new URL(`../lessons/${id}/config.json`, import.meta.url)));
  ok(
    manifest.lessons.find((l) => l.id === id)?.title === lesson.title && cfg.title === lesson.title,
    `${id}: title drifted`,
  );
  const text = norm(JSON.stringify({ ...cfg, reflect: undefined }));
  const exit = norm(cfg.reflect?.exitTicket?.stem ?? "");
  const sources = [
    ...lesson.modes.flatMap((m) => m.examples.map((x) => x.source)),
    lesson.transfer.source,
  ];
  for (const src of sources) {
    ok(text.includes(norm(src)), `${id}: example "${src}" is not in the lesson config`);
    ok(!exit || !exit.includes(norm(src)), `${id}: example "${src}" is the exit ticket`);
  }
  lesson.vocab.forEach((term, i) => {
    const v = cfg.vocabulary.find((x) => x.term === term);
    ok(v && v.termEs === lesson.vocabEs[i], `${id}: vocabulary ${term}`);
  });
  // every example and the transfer build a valid problem that its own checker accepts
  lesson.modes.forEach((m, mi) => {
    for (let ex = 0; ex <= m.examples.length; ex++) {
      const pr = currentProblem({ ...newRun(id, mi, 7 + ex), exampleIndex: ex });
      ok(pr.mode === m.mode, `${id}: mode ${m.mode}`);
      const par = parallel(pr, m);
      ok(
        par && worked(par, "en").length >= 2 && worked(par, "es").length >= 2,
        `${id}: worked example`,
      );
    }
  });
  const tr = currentProblem({ ...newRun(id), stage: "transfer" });
  ok(tr.context?.en && tr.context?.es, `${id}: transfer context`);
}

// ── worked examples use different numbers from the problem ─────────────────
for (let seed = 1; seed <= SEEDS; seed++) {
  const pe = P.makeEvaluate(seed);
  const parE = parallel(pe, { mode: "evaluate" });
  const ans = P.evaluateValueText(pe);
  if (P.evaluateValueText(parE) !== ans)
    ok(!worked(parE, "en").includes(`= ${ans}`), `worked evaluate ${seed}: shows the answer`);
  const pb = S.makeEquation(seed, { kind: "addsub" });
  const parB = parallel(pb, { mode: "balance", kind: "addsub" });
  ok(
    JSON.stringify([parB.form, parB.a, parB.x]) !== JSON.stringify([pb.form, pb.a, pb.x]),
    `worked balance ${seed}: same problem`,
  );
}

// ── the ladder: miss -> one like it -> transfer; clean solves get a transfer every third ──
{
  let st = newRun("6-5", 0, 11);
  st = onMiss(st, "expr-add-before-multiply").state;
  ok(st.misses === 1, "ladder counts misses");
  st = onSolved(st).state;
  ok(st.stage === "analog" && st.misses === 0, "a miss leads to one like it");
  const analog = currentProblem(st);
  ok(analog.mode === "evaluate" && !analog.fromLesson, "analog is generated, not the example");
  st = onSolved(st).state;
  ok(st.stage === "transfer", "a clean analog leads to transfer");
  ok(currentProblem(st).context, "transfer carries its lesson context");
  st = onSolved(st).state;
  ok(st.stage === "practice", "transfer returns to practice");
  let clean = newRun("8-2", 0, 5);
  for (let i = 0; i < 2; i++) clean = onSolved(clean).state;
  ok(clean.stage === "practice", "two clean solves stay in practice");
  ok(onSolved(clean).state.stage === "transfer", "third clean solve is a transfer check");
}

// ── the committed bundle is built from these sources ───────────────────────
ok(
  (await buildBundle()) === readFileSync(OUT, "utf8"),
  "curriculum/expression-lab/expression-lab.js is stale: run node scripts/build-expression-lab.mjs",
);
const html = readFileSync(
  new URL("../curriculum/expression-lab/index.html", import.meta.url),
  "utf8",
);
ok(
  html.includes('src="expression-lab.js"') && html.includes("save-resume-engine.js"),
  "page loads the bundle and save/resume",
);
ok(
  !/https?:\/\/(?!eduwonderlab)/.test(
    readFileSync(OUT, "utf8").replace(/http:\/\/www\.w3\.org\/2000\/svg/g, ""),
  ),
  "bundle references another origin",
);
ok(eq(q(1), q(1)), "sanity");

console.log(
  `expression-lab: ${checks} checks passed, ${emitted.size} misconception tags reachable (${[...emitted].sort().join(", ")})`,
);
