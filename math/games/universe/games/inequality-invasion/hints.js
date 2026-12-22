// Inequality Invasion — what is said after a miss. Pure, no DOM.
//
// Every hint is about THIS garden and THIS rule. It names all that counts in the
// situation (what is there already, the pollen, each thing on the path), and what it
// asks the student to try is a glimmer the rule really sent the wrong way, so doing
// exactly what it says can never seem to confirm the rule. Vars are plain data (they
// are kept on the timeline); `spoken` turns them into words in either language.

import { exprAt, linearText, signAt, wantAt } from "./math.js";

const limitOf = (r, i) => ({ say: r.tests[i].say, c: r.tests[i].c, whole: r.whole ? 1 : 0 });
const unitOf = (r) => ({ word: r.whole ? "lan" : "kg" });
/** A glimmer's own number and all that joins it at machine i, written out and never added up. */
const sumAt = (r, i, v) => {
  const s = exprAt(r.ops, r.ops.length, v);
  return r.tests[i].load ? `${s} + ${r.tests[i].load}` : s;
};

/** `v`: a glimmer that went the wrong way. First miss: a way to check. After that: one sum to work out. */
export function hintOf(r, v, rules) {
  const later = r.runs > 1;
  if (r.kind === "sort")
    return later
      ? { key: "stepSort", vars: { v } }
      : { key: "missSort", vars: { keep: r.keep, leave: r.leave } };
  if (r.p) {
    if (later)
      return {
        key: r.face === "graph" ? "stepGraph" : "stepSolve",
        vars: { v, at: signAt(r.p, v) },
      };
    if (r.face === "graph") return { key: "missGraph", vars: { v, p: linearText(r.p) } };
    // Only what still happens after the gate has to be undone.
    const { post } = r.rules[0];
    const path = r.ops.slice(post).reverse();
    return { key: "missSolve", vars: { rules, p: linearText(r.p), path } };
  }
  const limit = limitOf(r, 0);
  if (r.gates > 1) {
    const vars = { v, limit, limit2: limitOf(r, 1) };
    if (later)
      return { key: "stepTwin", vars: { ...vars, sum: sumAt(r, 0, v), sum2: sumAt(r, 1, v) } };
    const [b, d] = r.tests.map((x) => x.load);
    return { key: "missTwin", vars: { ...vars, rules, b, d, u: unitOf(r) } };
  }
  if (later) return { key: "stepStory", vars: { v, sum: sumAt(r, 0, v), limit } };
  const op = r.ops[0];
  const vars = { rules, v, b: r.tests[0].load, n: op?.n, u: unitOf(r), limit };
  // "One number, or many?" helps only a student who chose the wrong kind of rule.
  const kind = (r.rules[0].sym === "=") !== (wantAt(r, 0).sym === "=") ? "Model" : "";
  if (kind) return { key: op ? "missModelShare" : "missModel", vars };
  return { key: !op ? "missStory" : op.op === "×" ? "missShare" : "missPollen", vars };
}

/** After two misses the console says how to begin on the numbers now on the sign. It never finishes. */
export function firstStep(r, gate, post) {
  const last = r.ops[r.ops.length - 1];
  if (r.kind === "sort") return { key: "startSort", vars: {} };
  if (r.kind === "solve") return { key: "startSolve", vars: { path: [last] } };
  if (r.kind === "sign") return { key: r.p.flip ? "startFlip" : "startSign", vars: { k: r.p.c } };
  const { load, c } = r.tests[gate];
  const vars = { b: load, c, u: unitOf(r), n: last?.n, limit: limitOf(r, gate) };
  if (r.gates > 1) return { key: "startTwin", vars };
  if (!last) return { key: "startStory", vars };
  if (last.op === "×") return { key: "startShare", vars };
  return post
    ? { key: "startPollenLate", vars: { ...vars, e: exprAt(r.ops, post) } }
    : { key: "startPollen", vars };
}

/** Vars as the student reads them. `s`: the strings of one language. */
export function spoken(s, vars) {
  const out = {};
  for (const [k, x] of Object.entries(vars)) {
    if (k === "path") out[k] = x.map((o) => `${o.op} ${o.n}`).join(s.then);
    else if (Array.isArray(x)) out[k] = x.join(s.and);
    else if (x?.word) out[k] = s[x.word];
    else if (x?.say)
      out[k] = s[x.whole && x.say === "lessThan" ? "lessThanWhole" : x.say]
        .replace("{c}", x.c)
        .replace("{u}", s[x.whole ? "lan" : "kg"]);
    else out[k] = x;
  }
  return out;
}
