// Listen loop: evidence -> message -> listener -> revision, as one pure engine (no DOM, no storage, no clock).
//
// A mission is plain JSON ("spec", schema below), so the council, the quick mission, the transfer task and a
// teacher-made mission all run through the same rules. What a listener says is decided ONLY by structured choices:
// the plan (budget units), the claim, the evidence, the reason, the decision. `words` (free writing) is carried with
// the brief and never read by a rule, so wording, length, accent, dialect or keywords cannot unlock anything.
//
// Spec, schema 1 (every text is { en, es }):
//   id, revision            the mission and its content revision (printed on the teacher, family and projector pages)
//   budget                  { units, unitValue, levers: [{ id, label, detail }], presets: [{ id, label, plan }] }
//   targets                 [{ id, label }]        who goes first; offered in round 2 (optional)
//   numbers                 [{ id, lever, times }] | [{ id, lever, of }] | [{ id, sum: [levers] }]   figures a text
//                           can print as {id}
//   derived                 [{ id, when }]         named true/false facts about the plan
//   features                [{ id, label, states: [{ id, when?, text }] }]  the world; first matching state wins
//   claims                  [{ id, text, echo, funded?: when, round?: 2 }]   echo = how a listener repeats the point
//   facts, reasons          [{ id, text, supports: [claim ids, or lever ids when there are no claims] }]; a fact has `source`
//   newFacts                facts that arrive in round 2 (optional)
//   whys                    [{ id, decision: "revise" | "defend", text, when }]
//   listeners               [{ id, name, role }]
//   holds                   { claim, fact, reason, budget, why, same, open }: what a listener says when a check stops
//   branches                [{ id, round: 1 | 2, listener?, when, heard, ask, because, feature, replies? }]
//   secondListener         optional. The id of the listener who hears the second message (a new person with a different need)
//   sequence                optional. { min, max, start, options: [{ id, label, detail?, vague?, effects }] }: the message also carries
//                           an ordered list of approved steps (`steps`), and a deterministic run (runSteps) says what a robot or
//                           character DOES with them. The run's end state is readable as end_<key>, a step's place as at_<id>
//                           (0 = not used) and its presence as has_<id>. effects: [{ when?, set?, say }], first match wins.
// A condition is ["lever", ">=", 2], { all: [...] }, { any: [...] } or { not: condition }. "@name" on the right reads
// another value: ["rides", ">", "@first.rides"].

export const LOOP_SCHEMA = 1;

const OPS = {
  "==": (a, b) => a === b,
  "!=": (a, b) => a !== b,
  ">=": (a, b) => a >= b,
  "<=": (a, b) => a <= b,
  ">": (a, b) => a > b,
  "<": (a, b) => a < b,
};

/** Does `cond` hold for these values? A missing condition always holds. */
export function holds(cond, env) {
  if (!cond) return true;
  if (Array.isArray(cond)) {
    const [left, op, right] = cond;
    return Boolean(OPS[op]?.(env[left], String(right).startsWith("@") ? env[right.slice(1)] : right));
  }
  if (cond.all) return cond.all.every((c) => holds(c, env));
  if (cond.any) return cond.any.some((c) => holds(c, env));
  if (cond.not) return !holds(cond.not, env);
  return false;
}

const byId = (list, id) => (list || []).find((x) => x.id === id) || null;
const round1 = (n) => Math.round(n * 10) / 10;
export const planTotal = (plan) => Object.values(plan || {}).reduce((sum, n) => sum + n, 0);
export const unitsLeft = (spec, plan) => spec.budget.units - planTotal(plan);
export const emptyPlan = (spec) => Object.fromEntries(spec.budget.levers.map((l) => [l.id, 0]));
const samePlan = (spec, a, b) => spec.budget.levers.every((l) => (a?.[l.id] || 0) === (b?.[l.id] || 0));
const sameSteps = (spec, a, b) => !spec.sequence || (a?.steps || []).join() === (b?.steps || []).join();
export const sameDecision = (spec, a, b) =>
  samePlan(spec, a.plan, b.plan) && (a.target || "") === (b.target || "") && sameSteps(spec, a, b);

// ── Sequences: the same steps always give the same run ──────────────────────────────────────────────────────
/** What happens when these steps run in order: { rows: [{ n, id, label, say, state }], end }. Pure and deterministic. */
const runs = new WeakMap();
export function runSteps(spec, steps = []) {
  const seen = runs.get(spec) || runs.set(spec, new Map()).get(spec);
  const key = steps.join();
  if (!seen.has(key)) seen.set(key, playSteps(spec, steps));
  return seen.get(key);
}
function playSteps(spec, steps) {
  const seq = spec.sequence;
  let state = { ...seq.start };
  const rows = [];
  for (const id of steps) {
    const option = byId(seq.options, id);
    if (!option) continue;
    const fx = option.effects.find((e) => holds(e.when, state)) || option.effects.at(-1);
    state = { ...state, ...(fx.set || {}) };
    rows.push({ n: rows.length + 1, id, label: option.label, say: fx.say, state });
  }
  return { rows, end: state };
}
const seqEnv = (spec, steps = []) => {
  const env = { n_steps: steps.length };
  for (const o of spec.sequence.options) env[`has_${o.id}`] = steps.includes(o.id);
  for (const o of spec.sequence.options) env[`at_${o.id}`] = steps.indexOf(o.id) + 1;
  for (const [k, v] of Object.entries(runSteps(spec, steps).end)) env[`end_${k}`] = v;
  return env;
};

/** Every value a rule or a text can read, for one message. `first` adds the first attempt as first.<name>. */
export function readValues(spec, msg, first = null) {
  const env = { ...emptyPlan(spec), ...msg.plan, ...(spec.sequence ? seqEnv(spec, msg.steps) : {}) };
  for (const key of ["claim", "fact", "reason", "target", "decision", "why", "listener"]) env[key] = msg[key] || "";
  for (const n of spec.numbers || []) {
    if (n.sum) {
      env[n.id] = n.sum.reduce((t, id) => t + (env[id] || 0), 0);
      continue;
    }
    const units = env[n.lever] || 0;
    env[n.id] = n.of ? (units ? Math.round(n.of / units) : 0) : round1(units * n.times);
  }
  if (first) for (const [k, v] of Object.entries(readValues(spec, first))) env[`first.${k}`] = v;
  for (const d of spec.derived || []) env[d.id] = holds(d.when, env);
  return env;
}

/** Put this plan's figures into a text: "{seats} seats" -> "200 seats". */
export function fillText(text, env) {
  const show = (n) => (n >= 1000 ? Number(n).toLocaleString("en-US") : String(n));
  const fill = (s) => String(s || "").replace(/\{([\w.]+)\}/g, (m, k) => (k in env ? show(env[k]) : m));
  return { en: fill(text?.en), es: fill(text?.es) };
}

/** The world this message leads to: one state per feature, with its sentence. */
export function worldFor(spec, msg, first = null) {
  const env = readValues(spec, msg, first);
  return (spec.features || []).map((f) => {
    const state = f.states.find((s) => holds(s.when, env)) || f.states.at(-1);
    return { id: f.id, label: f.label, state: state.id, text: fillText(state.text, env) };
  });
}

/** What moved between two messages: plan units and the world features whose sentence changed. */
export function compare(spec, before, after) {
  const was = worldFor(spec, before);
  return {
    units: spec.budget.levers
      .map((l) => ({ id: l.id, label: l.label, from: before.plan[l.id] || 0, to: after.plan[l.id] || 0 }))
      .map((u) => ({ ...u, by: u.to - u.from })),
    targetChanged: (before.target || "") !== (after.target || ""),
    features: worldFor(spec, after).map((f, i) => ({
      ...f,
      was: was[i].text,
      changed: was[i].text.en !== f.text.en,
    })),
  };
}

// ── The structured check ────────────────────────────────────────────────────────────────────────────────────
export const factsFor = (spec, round) => (round === 2 && spec.newFacts ? spec.newFacts : spec.facts);
export const claimsFor = (spec, round) => (spec.claims || []).filter((c) => (c.round || 1) <= round);

/** Parts the learner has not chosen yet, in page order. */
export function missingParts(spec, msg, round = 1) {
  const out = [];
  if (unitsLeft(spec, msg.plan) !== 0) out.push("plan");
  if (spec.sequence && (msg.steps || []).length < spec.sequence.min) out.push("steps");
  if (!byId(factsFor(spec, round), msg.fact)) out.push("fact");
  if (spec.claims && !byId(claimsFor(spec, round), msg.claim)) out.push("claim");
  if (spec.reasons && !byId(spec.reasons, msg.reason)) out.push("reason");
  if (round === 2) {
    if (!["revise", "defend"].includes(msg.decision)) out.push("decision");
    else if (whysFor(spec, msg.decision).length && !byId(spec.whys, msg.why)) out.push("why");
  }
  return out;
}

export const whysFor = (spec, decision) => (spec.whys || []).filter((w) => w.decision === decision);

/** Does this evidence or reason support the claim (or, with no claims in the mission, something the plan pays for)? */
function supportsMessage(spec, msg, piece) {
  const for_ = piece?.supports || [];
  return spec.claims ? for_.includes(msg.claim) : for_.some((id) => (msg.plan[id] || 0) > 0);
}

/** The first thing that stops the listener from using the message, or "". Order: evidence, reason, budget, revision. */
export function findHold(spec, msg, { round = 1, first = null } = {}) {
  const env = readValues(spec, msg, first);
  if (!supportsMessage(spec, msg, byId(factsFor(spec, round), msg.fact))) return "fact";
  if (spec.reasons && !supportsMessage(spec, msg, byId(spec.reasons, msg.reason))) return "reason";
  const claim = byId(spec.claims, msg.claim);
  if (claim && !holds(claim.funded, env)) return "budget";
  if (round === 2) {
    const same = sameDecision(spec, first, msg);
    if (msg.decision === "revise" && same) return "same";
    if (msg.decision === "defend" && !same) return "open";
    const why = byId(spec.whys, msg.why);
    if (why && (why.decision !== msg.decision || !holds(why.when, env))) return "why";
  }
  return "";
}

/**
 * What the listener does with a message.
 *   { status: "incomplete", missing }        something is not chosen yet; nothing is sent
 *   { status: "held", hold, text }           the parts do not support each other; the mission waits here
 *   { status: "heard", branch, point, heard, ask, because, feature, replies }
 */
export function listen(spec, msg, { round = 1, first = null } = {}) {
  const missing = missingParts(spec, msg, round);
  if (missing.length) return { status: "incomplete", missing };
  const env = readValues(spec, msg, first);
  const hold = findHold(spec, msg, { round, first });
  if (hold) return { status: "held", hold, text: fillText(spec.holds[hold], env) };
  const b = spec.branches.find(
    (x) => x.round === round && (!x.listener || x.listener === msg.listener) && holds(x.when, env),
  );
  return {
    status: "heard",
    branch: b.id,
    point: byId(spec.claims, msg.claim)?.echo || null,
    heard: fillText(b.heard, env),
    ask: fillText(b.ask, env),
    because: fillText(b.because, env),
    feature: b.feature || "",
    replies: b.replies || [],
  };
}

// ── Play: one learner's run, as plain JSON ──────────────────────────────────────────────────────────────────
// { v, revision, stage, now, first, second, earlier, held, reply, replyBranch, supports, reflection }
//   now     the message being built          first   the first message the listener could use (never overwritten)
//   second  the message after new evidence   earlier second messages the learner undid, newest last (3 kept)
export const STAGES = ["hear", "plan", "message", "heard", "update", "brief"];
const KEYS = ["claim", "fact", "reason", "target", "decision", "why", "listener"];

const newMessage = (spec) => ({
  plan: emptyPlan(spec),
  ...Object.fromEntries(KEYS.map((k) => [k, ""])),
  listener: spec.listeners[0].id,
  words: "",
  ...(spec.sequence ? { steps: [] } : {}),
});

export const newPlay = (spec) => ({
  v: LOOP_SCHEMA,
  revision: spec.revision,
  stage: "hear",
  now: newMessage(spec),
  first: null,
  second: null,
  earlier: [],
  held: "",
  reply: "",
  supports: [],
  reflection: "",
});

/** A saved message with anything this revision does not know removed. */
function readMessage(spec, raw) {
  if (!raw || typeof raw !== "object") return null;
  const known = {
    claim: spec.claims,
    fact: [...spec.facts, ...(spec.newFacts || [])],
    reason: spec.reasons,
    target: spec.targets,
    why: spec.whys,
    listener: spec.listeners,
    decision: [{ id: "revise" }, { id: "defend" }],
  };
  const msg = newMessage(spec);
  for (const l of spec.budget.levers) {
    const n = Math.floor(Number(raw.plan?.[l.id]));
    msg.plan[l.id] = n > 0 ? n : 0;
  }
  if (unitsLeft(spec, msg.plan) < 0) msg.plan = emptyPlan(spec);
  for (const k of KEYS) if (byId(known[k], raw[k])) msg[k] = raw[k];
  msg.words = String(raw.words || "").slice(0, 2000);
  if (spec.sequence) {
    const ids = spec.sequence.options.map((o) => o.id);
    const seen = (Array.isArray(raw.steps) ? raw.steps : []).filter((id, i, all) => ids.includes(id) && all.indexOf(id) === i);
    msg.steps = seen.slice(0, spec.sequence.max);
  }
  return msg;
}

/** Read a saved play back. Unknown ids are dropped and the stage steps back to the last one the saved work supports. */
export function readPlay(spec, raw) {
  const play = newPlay(spec);
  if (!raw || typeof raw !== "object" || raw.v !== LOOP_SCHEMA) return play;
  play.now = readMessage(spec, raw.now) || play.now;
  const usable = (msg, round, first) => msg && listen(spec, msg, { round, first }).status === "heard";
  const first = readMessage(spec, raw.first);
  if (usable(first, 1)) play.first = first;
  const second = readMessage(spec, raw.second);
  if (play.first && usable(second, 2, play.first)) play.second = second;
  play.earlier = (Array.isArray(raw.earlier) ? raw.earlier : [])
    .map((m) => readMessage(spec, m))
    .filter((m) => play.first && usable(m, 2, play.first))
    .slice(-3);
  play.held = typeof raw.held === "string" && spec.holds[raw.held] ? raw.held : "";
  play.reply = String(raw.reply || "");
  play.supports = (Array.isArray(raw.supports) ? raw.supports : []).map(String).slice(0, 12);
  play.reflection = String(raw.reflection || "").slice(0, 2000);
  const asked = STAGES.includes(raw.stage) ? raw.stage : "hear";
  const top = play.second ? "brief" : play.first ? "update" : "message";
  play.stage = STAGES.indexOf(asked) > STAGES.indexOf(top) ? top : asked;
  return play;
}

export const roundOf = (play) => (play.first ? 2 : 1);

/** What the listener says right now about the message that was sent last. */
export const reactionTo = (spec, play) =>
  play.second
    ? listen(spec, play.second, { round: 2, first: play.first })
    : play.first
      ? listen(spec, play.first)
      : null;

/** One learner move. Returns a new play; an impossible move returns the same one. */
export function act(spec, play, move) {
  const edit = (patch) => ({ ...play, held: "", now: { ...play.now, ...patch } });
  switch (move.type) {
    case "units": {
      const have = play.now.plan[move.lever];
      const next = have + move.by;
      if (have === undefined || next < 0 || unitsLeft(spec, play.now.plan) - move.by < 0) return play;
      return edit({ plan: { ...play.now.plan, [move.lever]: next } });
    }
    case "plan": // a whole plan at once (a starting proposal, or the one thing a quick mission pays for)
      return planTotal(move.plan) <= spec.budget.units
        ? edit({ plan: { ...emptyPlan(spec), ...move.plan } })
        : play;
    case "pick": {
      if (!KEYS.includes(move.part)) return play;
      // Defending means the plan stays as it was sent, so the first plan comes back.
      if (move.part === "decision" && move.id === "defend" && play.first)
        return edit({
          decision: "defend",
          why: "",
          plan: play.first.plan,
          target: play.first.target,
          ...(spec.sequence ? { steps: play.first.steps } : {}),
        });
      return edit({ [move.part]: move.id, ...(move.part === "decision" ? { why: "" } : {}) });
    }
    case "step": {
      // Tap-to-build: add an approved step at the end, take one out, move one up or down, or swap one for another.
      const seq = spec.sequence;
      const steps = play.now.steps;
      if (!seq) return play;
      const at = Number.isInteger(move.at) ? move.at : -1;
      let next = null;
      if (move.op === "add" && byId(seq.options, move.id) && !steps.includes(move.id) && steps.length < seq.max) next = [...steps, move.id];
      if (move.op === "remove" && steps[at]) next = steps.filter((_, i) => i !== at);
      if (move.op === "move" && steps[at] && steps[at + move.by]) {
        next = [...steps];
        [next[at], next[at + move.by]] = [next[at + move.by], next[at]];
      }
      if (move.op === "swap" && steps[at] && byId(seq.options, move.id) && (move.id === steps[at] || !steps.includes(move.id)))
        next = steps.map((id, i) => (i === at ? move.id : id));
      return next ? edit({ steps: next }) : play;
    }
    case "words":
      return { ...play, now: { ...play.now, words: String(move.text || "").slice(0, 2000) } };
    case "support":
      return play.supports.includes(move.id) ? play : { ...play, supports: [...play.supports, move.id] };
    case "go":
      return STAGES.includes(move.stage) ? { ...play, stage: move.stage, held: "" } : play;
    case "send": {
      const round = roundOf(play);
      const res = listen(spec, play.now, { round, first: play.first });
      if (res.status === "incomplete") return play;
      if (res.status === "held") return { ...play, held: res.hold };
      return round === 1
        ? { ...play, held: "", first: play.now, reply: "", stage: "heard" }
        : { ...play, held: "", second: play.now, stage: "brief" };
    }
    case "reply":
      return { ...play, reply: move.id };
    case "update": // open round 2 with the first plan on the table and the new evidence still to choose
      return {
        ...play,
        stage: "update",
        now: play.now.decision
          ? play.now
          : {
              ...play.first,
              fact: spec.newFacts ? "" : play.first.fact,
              why: "",
              ...(spec.secondListener ? { listener: spec.secondListener } : {}),
            },
      };
    case "undo": // take back the second message; the first attempt and the undone one both stay
      return play.second
        ? { ...play, stage: "update", earlier: [...play.earlier, play.second].slice(-3), second: null }
        : play;
    case "reflect":
      return { ...play, reflection: String(move.text || "").slice(0, 2000) };
    case "restart":
      return newPlay(spec);
    default:
      return play;
  }
}

// ── The message as text ─────────────────────────────────────────────────────────────────────────────────────
export function messageParts(spec, msg, round = 1) {
  const fact = byId([...(spec.newFacts || []), ...spec.facts], msg.fact);
  const why = round === 2 ? byId(spec.whys, msg.why) : null;
  return {
    plan: spec.budget.levers
      .filter((l) => msg.plan[l.id] > 0)
      .map((l) => ({ id: l.id, label: l.label, amount: msg.plan[l.id] * spec.budget.unitValue })),
    target: round === 2 ? byId(spec.targets, msg.target) : null,
    claim: byId(spec.claims, msg.claim),
    fact,
    source: byId(spec.sources, fact?.source),
    reason: byId(spec.reasons, msg.reason),
    why,
    steps: (msg.steps || []).map((id) => byId(spec.sequence?.options, id)).filter(Boolean),
  };
}

export const dollars = (n) => `$${Number(n).toLocaleString("en-US")}`;

/** The structured message as one plain paragraph (Passport, export, projector). */
export function messageText(spec, msg, lang = "en", round = 1) {
  const p = messageParts(spec, msg, round);
  const money = p.plan
    .map((x) => `${x.label[lang]}${x.amount ? ` ${dollars(x.amount)}` : ""}`)
    .join(", ");
  return [
    money && `${lang === "es" ? "Recomiendo" : "I recommend"}: ${money}.`,
    p.steps.length && `${lang === "es" ? "Pasos" : "Steps"}: ${p.steps.map((o, i) => `${i + 1}. ${o.label[lang]}`).join(" ")}`,
    p.target?.label[lang] && `${p.target.label[lang]}.`,
    p.claim?.text[lang],
    p.fact && `${p.source ? `${p.source.name[lang]}: ` : ""}${p.fact.text[lang]}`,
    p.reason?.text[lang],
    p.why?.text[lang],
  ]
    .filter(Boolean)
    .join(" ");
}
