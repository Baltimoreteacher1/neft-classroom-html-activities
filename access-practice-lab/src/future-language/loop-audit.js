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

/** Problems in the optional `sequence` block: options, effects and the size limits. */
function validateSequence(spec) {
  const seq = spec.sequence;
  if (!seq) return [];
  const errors = [];
  const need = (ok, msg) => ok || errors.push(msg);
  need(Number.isInteger(seq.min) && Number.isInteger(seq.max) && seq.min >= 1 && seq.min <= seq.max, "sequence: min and max must be whole numbers, 1 <= min <= max");
  need(seq.start && typeof seq.start === "object", "sequence: missing start state");
  need(Array.isArray(seq.options) && seq.options.length >= seq.max, "sequence: needs at least max options");
  const ids = new Set();
  for (const o of seq.options || []) {
    need(o.id && !ids.has(o.id), `sequence.${o.id}: id missing or repeated`);
    ids.add(o.id);
    need(o.label?.en && o.label?.es, `sequence.${o.id}: label needs English and Spanish`);
    need(Array.isArray(o.effects) && o.effects.length > 0, `sequence.${o.id}: needs effects`);
    need(!o.effects?.at(-1)?.when, `sequence.${o.id}: the last effect must always apply`);
    for (const fx of o.effects || []) {
      need(fx.say?.en && fx.say?.es, `sequence.${o.id}: each effect needs a sentence in both languages`);
      for (const k of Object.keys(fx.set || {})) need(k in (seq.start || {}), `sequence.${o.id}: sets unknown state "${k}"`);
    }
  }
  return errors;
}

/** Structure problems: missing fields, ids that point nowhere, text without both languages. */
export function validateLoop(spec) {
  const errors = [];
  const need = (ok, msg) => ok || errors.push(msg);
  need(spec?.schema === LOOP_SCHEMA, `schema must be ${LOOP_SCHEMA}`);
  for (const key of ["id", "revision", "budget", "features", "facts", "listeners", "holds", "branches"])
    need(spec?.[key], `missing ${key}`);
  if (spec?.secondListener) need(spec.listeners?.some((l) => l.id === spec.secondListener), "secondListener is not a listener");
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
  errors.push(...validateSequence(spec));
  for (const p of spec.budget.presets || [])
    need(unitsLeft(spec, { ...emptyPlan(spec), ...p.plan }) === 0, `preset ${p.id} does not spend the whole budget`);
  for (const t of targets)
    need([...spec.facts, ...(spec.newFacts || [])].some((f) => f.supports?.includes(t)), `no evidence supports "${t}"`);
  return errors;
}

/** Who hears the first message: with a second listener, only the first one does. */
const askedFirst = (spec) => (spec.secondListener ? spec.listeners.slice(0, 1) : spec.listeners);

/**
 * Missions where a second listener hears the second message are small enough to walk completely: every first message,
 * and for each one every way to defend or revise it. A first message with no way forward is reported.
 */
function auditPair(spec) {
  const usedBranches = new Set();
  const usedStates = new Set();
  const unanswered = [];
  const noWayForward = [];
  const hear = (msg, opts) => {
    try {
      const res = listen(spec, msg, opts);
      if (res.status === "heard") usedBranches.add(res.branch);
      return res.status === "heard";
    } catch {
      unanswered.push({ round: opts.round, listener: msg.listener, plan: msg.plan, decision: msg.decision || "" });
      return false;
    }
  };
  const world = (msg, first) => {
    for (const f of worldFor(spec, msg, first)) usedStates.add(`${f.id}.${f.state}`);
  };
  const plans = allPlans(spec).map((plan) => ({ ...emptyPlan(spec), ...plan }));
  world({ plan: emptyPlan(spec), listener: spec.listeners[0].id }, null); // the world before anything is chosen
  for (const plan of plans)
    for (const claim of claimsFor(spec, 1))
      for (const fact of factsFor(spec, 1)) {
        const first = { plan, claim: claim.id, fact: fact.id, listener: spec.listeners[0].id };
        world(first, null);
        if (!hear(first, { round: 1 })) continue;
        let forward = false;
        for (const decision of ["defend", "revise"])
          for (const p of decision === "defend" ? [plan] : plans)
            for (const c of claimsFor(spec, 2))
              for (const f of factsFor(spec, 2))
                for (const why of whysFor(spec, decision)) {
                  const msg = { ...first, plan: p, claim: c.id, fact: f.id, why: why.id, decision, listener: spec.secondListener };
                  const ok = hear(msg, { round: 2, first });
                  forward ||= ok;
                  if (ok) world(msg, first);
                }
        if (!forward) noWayForward.push({ round: 2, plan, claim: claim.id, fact: fact.id });
      }
  return {
    plans: plans.length,
    unanswered,
    noWayForward,
    unusedBranches: spec.branches.map((b) => b.id).filter((id) => !usedBranches.has(id)),
    unusedStates: spec.features.flatMap((f) => f.states.map((s) => `${f.id}.${s.id}`)).filter((id) => !usedStates.has(id)),
  };
}

/** Every ordered list of distinct steps from min to max long. */
export function allSequences(spec) {
  const { min, max, options } = spec.sequence;
  const out = [];
  const walk = (list) => {
    if (list.length >= min) out.push(list);
    if (list.length < max) for (const o of options) if (!list.includes(o.id)) walk([...list, o.id]);
  };
  walk([]);
  return out;
}

/** Walk every message and report gaps: { unanswered, unusedBranches, unusedStates, noWayForward }. */
export function auditLoop(spec, { full = false } = {}) {
  if (spec.sequence) return auditSequences(spec, full);
  if (spec.secondListener) return auditPair(spec);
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
    for (const { id: listener } of askedFirst(spec)) {
      const first = usable({ plan, listener }, { round: 1 });
      see({ plan }, null);
      if (!first) {
        stuck(1, { plan, listener });
        continue;
      }
      const opts = { round: 2, first };
      const second = spec.secondListener || listener;
      const kept = { plan, listener: second, target: "", decision: "defend" };
      if (!usable(kept, opts)) stuck(2, kept);
      // One-unit moves are enough to reach every branch, and keep the walk short.
      let moved = false;
      for (const a of spec.budget.levers)
        for (const b of spec.budget.levers) {
          if (a === b || !plan[a.id]) continue;
          for (const { id: target } of [{ id: "" }, ...(spec.targets || [])]) {
            const to = { ...plan, [a.id]: plan[a.id] - 1, [b.id]: plan[b.id] + 1 };
            if (usable({ plan: to, listener: second, target, decision: "revise" }, opts)) moved = true;
            see({ plan: to, target }, first);
          }
        }
      if (!moved) stuck(2, { plan, listener: second, decision: "revise" });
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

/**
 * The same walk for a mission built on steps. Round 1: every sequence, every listener. Round 2: defending the same steps,
 * and every one-step swap or one-step removal (the revisions a learner can make in one move).
 */
function auditSequences(spec, full = false) {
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
      unanswered.push({ round: opts.round, listener: msg.listener, steps: msg.steps, decision: msg.decision || "" });
      return "unanswered";
    }
  };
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
  const stuck = (round, msg) => noWayForward.push({ round, listener: msg.listener, steps: msg.steps, decision: msg.decision || "" });
  const ids = spec.sequence.options.map((o) => o.id);
  const all = allSequences(spec);
  for (const steps of all)
    for (const { id: listener } of askedFirst(spec)) {
      const base = { plan: emptyPlan(spec), steps, listener, target: "" };
      for (const f of worldFor(spec, base, null)) usedStates.add(`${f.id}.${f.state}`);
      const first = usable(base, { round: 1 });
      if (!first) {
        stuck(1, base);
        continue;
      }
      const opts = { round: 2, first };
      const second = spec.secondListener || listener;
      // A step marked `vague` cannot be defended: the learner has to name a part and an action first.
      const canDefend = !steps.some((id) => spec.sequence.options.find((o) => o.id === id)?.vague);
      if (canDefend && !usable({ ...first, steps, listener: second, decision: "defend" }, opts)) stuck(2, { ...base, listener: second, decision: "defend" });
      const edits = [
        ...steps.flatMap((_, at) => (steps.length > spec.sequence.min ? [steps.filter((__, i) => i !== at)] : [])),
        ...steps.flatMap((id, at) => ids.filter((o) => !steps.includes(o)).map((o) => steps.map((x, i) => (i === at ? o : x)))),
      ];
      let moved = false;
      for (const next of edits) {
        const msg = { ...first, steps: next, listener: second, decision: "revise" };
        if (usable(msg, opts)) moved = true;
        for (const f of worldFor(spec, msg, first)) usedStates.add(`${f.id}.${f.state}`);
        if (moved && !full) break; // one working revision proves there is a way forward
      }
      if (!moved) stuck(2, { ...base, listener: second, decision: "revise" });
    }
  return {
    plans: all.length,
    unanswered,
    noWayForward,
    unusedBranches: spec.branches.map((b) => b.id).filter((id) => !usedBranches.has(id)),
    unusedStates: spec.features
      .flatMap((f) => f.states.map((s) => `${f.id}.${s.id}`))
      .filter((id) => !usedStates.has(id)),
  };
}
