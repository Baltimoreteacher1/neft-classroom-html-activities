// Author's check for a listen-loop mission (loop-engine.js): run by the tests and reusable by a mission editor.
// It walks every possible plan and message and reports what an author must fix: a message no listener answers, a branch
// or a world state that can never appear, a claim nothing supports. Pure; no DOM.

import { claimsFor, emptyPlan, factsFor, listen, LOOP_SCHEMA, unitsLeft, whysFor, worldFor } from "./loop-engine.js";

/** Every way to spend the whole budget. */
export function allPlans(spec) {
  const ids = spec.budget.levers.map((l) => l.id);
  const walk = (i, left) => {
    if (i === ids.length - 1) return [{ [ids[i]]: left }];
    const out = [];
    for (let n = 0; n <= left; n++) for (const rest of walk(i + 1, left - n)) out.push({ [ids[i]]: n, ...rest });
    return out;
  };
  return walk(0, spec.budget.units);
}

const TEXT_LISTS = ["claims", "facts", "newFacts", "reasons", "whys"];

/** Structure problems: missing fields, ids that point nowhere, text without both languages. */
export function validateLoop(spec) {
  const errors = [];
  const need = (ok, msg) => ok || errors.push(msg);
  need(spec?.schema === LOOP_SCHEMA, `schema must be ${LOOP_SCHEMA}`);
  for (const key of ["id", "revision", "budget", "features", "facts", "listeners", "holds", "branches"])
    need(spec?.[key], `missing ${key}`);
  if (errors.length) return errors;
  const both = (t, where) => need(t?.en && t?.es, `${where}: needs English and Spanish`);
  const levers = spec.budget.levers.map((l) => l.id);
  const targets = spec.claims ? spec.claims.map((c) => c.id) : levers;
  for (const key of TEXT_LISTS)
    for (const x of spec[key] || []) {
      both(x.text, `${key}.${x.id}`);
      for (const id of x.supports || []) need(targets.includes(id), `${key}.${x.id}: supports unknown "${id}"`);
    }
  for (const f of spec.features) {
    need(!f.states.at(-1).when, `features.${f.id}: the last state must always apply`);
    for (const s of f.states) both(s.text, `features.${f.id}.${s.id}`);
  }
  for (const b of spec.branches) {
    for (const k of ["heard", "ask", "because"]) both(b[k], `branches.${b.id}.${k}`);
    need(!b.feature || spec.features.some((f) => f.id === b.feature), `branches.${b.id}: unknown feature`);
    for (const r of b.replies || []) both(r.text, `branches.${b.id}.${r.id}`), both(r.ack, `branches.${b.id}.${r.id} ack`);
  }
  for (const p of spec.budget.presets || [])
    need(unitsLeft(spec, { ...emptyPlan(spec), ...p.plan }) === 0, `preset ${p.id} does not spend the whole budget`);
  for (const t of targets)
    need([...spec.facts, ...(spec.newFacts || [])].some((f) => f.supports?.includes(t)), `no evidence supports "${t}"`);
  return errors;
}

/** Walk every message and report gaps: { unanswered, unusedBranches, unusedStates, noWayForward }. */
export function auditLoop(spec) {
  const usedBranches = new Set();
  const usedStates = new Set();
  const unanswered = [];
  const noWayForward = [];
  const tryIt = (msg, opts) => {
    try {
      const res = listen(spec, msg, opts);
      if (res.status === "heard") usedBranches.add(res.branch);
      return res.status;
    } catch {
      unanswered.push({ round: opts.round, listener: msg.listener, plan: msg.plan, decision: msg.decision || "" });
      return "unanswered";
    }
  };
  const see = (msg, first) => {
    for (const f of worldFor(spec, msg, first)) usedStates.add(`${f.id}.${f.state}`);
  };
  // The first message with this plan that the listener can use, or null.
  const usable = (base, opts) => {
    const whys = opts.round === 2 ? whysFor(spec, base.decision) : [];
    for (const why of whys.length ? whys : [{ id: "" }])
      for (const claim of spec.claims ? claimsFor(spec, opts.round) : [{ id: "" }])
        for (const reason of spec.reasons || [{ id: "" }])
          for (const fact of factsFor(spec, opts.round)) {
            const msg = { ...base, why: why.id, claim: claim.id, reason: reason.id, fact: fact.id };
            if (tryIt(msg, opts) === "heard") return msg;
          }
    return null;
  };
  const stuck = (round, msg) =>
    noWayForward.push({ round, listener: msg.listener, plan: msg.plan, decision: msg.decision || "" });
  const plans = allPlans(spec).map((plan) => ({ ...emptyPlan(spec), ...plan }));
  for (const plan of plans)
    for (const { id: listener } of spec.listeners) {
      const first = usable({ plan, listener }, { round: 1 });
      see({ plan }, null);
      if (!first) {
        stuck(1, { plan, listener });
        continue;
      }
      const opts = { round: 2, first };
      const kept = { plan, listener, target: "", decision: "defend" };
      if (!usable(kept, opts)) stuck(2, kept);
      // One-unit moves are enough to reach every branch, and keep the walk short.
      let moved = false;
      for (const a of spec.budget.levers)
        for (const b of spec.budget.levers) {
          if (a === b || !plan[a.id]) continue;
          for (const { id: target } of [{ id: "" }, ...(spec.targets || [])]) {
            const to = { ...plan, [a.id]: plan[a.id] - 1, [b.id]: plan[b.id] + 1 };
            if (usable({ plan: to, listener, target, decision: "revise" }, opts)) moved = true;
            see({ plan: to, target }, first);
          }
        }
      if (!moved) stuck(2, { plan, listener, decision: "revise" });
    }
  return {
    plans: plans.length,
    unanswered,
    noWayForward,
    unusedBranches: spec.branches.map((b) => b.id).filter((id) => !usedBranches.has(id)),
    unusedStates: spec.features
      .flatMap((f) => f.states.map((s) => `${f.id}.${s.id}`))
      .filter((id) => !usedStates.has(id)),
  };
}
