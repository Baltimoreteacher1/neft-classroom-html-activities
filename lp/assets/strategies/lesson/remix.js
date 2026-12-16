// The remix scene: evidence -> message -> listener -> revision, as plain data and pure rules.
// A teacher fills a small table (levers to spend a budget on), the evidence for and against, two listeners with different
// needs, one piece of evidence that arrives later, and the replies each listener gives. Nothing here runs lesson text:
// a reply is chosen only by structured choices (which lever leads the plan, who is asked, whether the plan was kept), so
// wording, length and accent in a student's own note never change what a listener says. The editor, the player and the
// sample learners all call these functions, so the branch a teacher previews is the branch a student meets.
import { clean, okId, text } from "./schema.js";

export const TONES = ["met", "open"];
export const AFTERS = ["any", "kept", "revised"];
export const LIMITS = {
  levers: 4,
  evidence: 6,
  listeners: 2,
  reactions: 40,
  outcomes: 6,
  units: 6,
};

const isObj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const take = (v, max, fn) => (Array.isArray(v) ? v.slice(0, max).map(fn).filter(Boolean) : []);
/** Keep the first entry of each id. */
const unique = (items) => {
  const seen = new Set();
  return items.filter((x) => !seen.has(x.id) && seen.add(x.id));
};
const only = (v, allowed) => [...new Set(Array.isArray(v) ? v.filter((x) => allowed.has(x)) : [])];

const evidenceItem = (e, levers, listeners) =>
  isObj(e) && okId(e.id)
    ? {
        id: e.id,
        text: text(e.text, 300),
        source: text(e.source, 60),
        supports: only(e.supports, levers),
        addresses: only(e.addresses, listeners),
      }
    : null;

/** A remix with every field typed and bounded. Anything unknown is dropped; references to missing ids are dropped. */
export function cleanRemix(raw) {
  const r = isObj(raw) ? raw : {};
  const levers = unique(
    take(r.levers, LIMITS.levers, (l) =>
      isObj(l) && okId(l.id)
        ? { id: l.id, label: text(l.label, 60), detail: text(l.detail, 160) }
        : null,
    ),
  );
  const listeners = unique(
    take(r.listeners, LIMITS.listeners, (l) =>
      isObj(l) && okId(l.id)
        ? {
            id: l.id,
            name: clean(l.name, 40),
            role: text(l.role, 60),
            concern: text(l.concern, 200),
          }
        : null,
    ),
  );
  const outcomes = unique(
    take(r.outcomes, LIMITS.outcomes, (o) =>
      isObj(o) && okId(o.id) ? { id: o.id, label: text(o.label, 120) } : null,
    ),
  );
  const [leverIds, listenerIds, outcomeIds] = [levers, listeners, outcomes].map(
    (a) => new Set(a.map((x) => x.id)),
  );
  const evidence = unique(
    take(r.evidence, LIMITS.evidence, (e) => evidenceItem(e, leverIds, listenerIds)),
  );
  const fresh = evidenceItem(r.fresh, leverIds, listenerIds);
  const reactions = unique(
    take(r.reactions, LIMITS.reactions, (x) => {
      if (!isObj(x) || !okId(x.id) || !listenerIds.has(x.listener) || !leverIds.has(x.lever))
        return null;
      const round = Number(x.round) === 2 ? 2 : 1;
      return {
        id: x.id,
        listener: x.listener,
        round,
        lever: x.lever,
        after: round === 2 && AFTERS.includes(x.after) ? x.after : "any",
        tone: TONES.includes(x.tone) ? x.tone : "open",
        heard: text(x.heard, 240),
        ask: text(x.ask, 240),
        because: text(x.because, 200),
        outcome: outcomeIds.has(x.outcome) ? x.outcome : "",
      };
    }),
  );
  return {
    units: Math.min(LIMITS.units, Math.max(1, Math.round(Number(r.units) || 3))),
    levers,
    listeners,
    evidence,
    fresh: fresh && !evidence.some((e) => e.id === fresh.id) ? fresh : null,
    outcomes,
    reactions,
    reflection: text(r.reflection || "", 200),
  };
}

/** A new remix to fill in: two levers and two listeners with nothing written yet. */
export const blankRemix = () => ({
  units: 3,
  levers: [1, 2].map((n) => ({ id: `l${n}`, label: { en: "" }, detail: { en: "" } })),
  listeners: ["a", "b"].map((n) => ({
    id: `p${n}`,
    name: "",
    role: { en: "" },
    concern: { en: "" },
  })),
  evidence: [],
  fresh: null,
  outcomes: [],
  reactions: [],
  reflection: { en: "" },
});

/** The student copy of a remix: what the player needs. The expected outcomes and which reply reaches them stay with the teacher. */
export function studentRemix(rx) {
  const { outcomes, reactions, ...open } = cleanRemix(rx);
  return { ...open, reactions: reactions.map(({ outcome, ...x }) => x) };
}

/* ---------- plans ---------- */

const total = (plan) => Object.values(plan || {}).reduce((n, x) => n + x, 0);
/** A plan with one whole number of units for every lever, never negative. */
export const cleanPlan = (rx, plan) =>
  Object.fromEntries(
    rx.levers.map((l) => [
      l.id,
      Math.max(0, Math.min(rx.units, Math.round(Number(plan?.[l.id]) || 0))),
    ]),
  );
export const spent = (rx, plan) => total(cleanPlan(rx, plan));
export const samePlan = (rx, a, b) =>
  rx.levers.every((l) => (cleanPlan(rx, a)[l.id] || 0) === (cleanPlan(rx, b)[l.id] || 0));
/** The lever with the most units, or "" when two levers tie or nothing is spent. */
export function leadOf(rx, plan) {
  const p = cleanPlan(rx, plan);
  const top = Math.max(0, ...Object.values(p));
  const lead = rx.levers.filter((l) => p[l.id] === top && top > 0);
  return lead.length === 1 ? lead[0].id : "";
}

/* ---------- reading one message ---------- */

export const evidenceFor = (rx, round) =>
  round === 2 && rx.fresh ? [...rx.evidence, rx.fresh] : rx.evidence;
export const supporting = (rx, round, lever) =>
  evidenceFor(rx, round).filter((e) => e.supports.includes(lever));
/** Every authored reply that fits this state, in the order they were written. The first one is the one that fires. */
export const reactionsFor = (rx, { listener, round, after, lever }) =>
  rx.reactions.filter(
    (x) =>
      x.listener === listener &&
      x.round === round &&
      x.lever === lever &&
      (round === 1 || x.after === "any" || x.after === after),
  );

/**
 * What a listener does with one message. {hold} says what stops the listener from using it; {reaction} is the reply that
 * fired, with the evidence it quotes. msg: {round, listener, plan, evidence, decision: "keep"|"revise", first: plan}.
 */
export function react(rx, msg) {
  const round = msg.round === 2 ? 2 : 1;
  const hold = (why) => ({ hold: why });
  if (spent(rx, msg.plan) !== rx.units) return hold("units");
  const lead = leadOf(rx, msg.plan);
  if (!lead) return hold("tie");
  if (!rx.listeners.some((l) => l.id === msg.listener)) return hold("listener");
  if (round === 2 && !["keep", "revise"].includes(msg.decision)) return hold("decision");
  if (round === 2 && msg.decision === "keep" && !samePlan(rx, msg.plan, msg.first))
    return hold("kept");
  if (round === 2 && msg.decision === "revise" && samePlan(rx, msg.plan, msg.first))
    return hold("same");
  const cite = evidenceFor(rx, round).find((e) => e.id === msg.evidence);
  if (!cite) return hold("pick");
  if (!cite.supports.includes(lead)) return hold("evidence");
  const after = round === 2 ? (msg.decision === "keep" ? "kept" : "revised") : "any";
  const hits = reactionsFor(rx, { listener: msg.listener, round, after, lever: lead });
  if (!hits.length) return hold("none");
  return {
    reaction: hits[0],
    cite,
    lead,
    after,
    addressed: cite.addresses.includes(msg.listener),
    fresh: cite === rx.fresh,
  };
}

/** A whole run, for the student record: both replies, or what stopped them. */
export function runOf(rx, response) {
  const r = response || {};
  const one = r.first ? react(rx, { ...r.first, round: 1 }) : { hold: "none" };
  const two =
    r.second && r.first
      ? react(rx, { ...r.second, round: 2, first: r.first.plan })
      : { hold: "none" };
  return { one, two, done: Boolean(one.reaction && two.reaction) };
}

/* ---------- what is missing or contradictory ---------- */

/** Every state a student can reach, one per listener, round and lever that some evidence supports. */
export function states(rx) {
  const out = [];
  for (const listener of rx.listeners)
    for (const [round, after] of [
      [1, "any"],
      [2, "kept"],
      [2, "revised"],
    ])
      for (const lever of rx.levers)
        out.push({ listener: listener.id, round, after, lever: lever.id });
  return out;
}

/**
 * Flags for one remix: [{code, sev: "stop"|"ask", ...ids}]. "stop" means a student could not finish; "ask" means a
 * teacher should decide before sharing. Codes: levers, listeners, evidence, fresh, blank, noReaction, conflict, overlap,
 * concern, outcome, fact, noEvidence.
 */
export function flagsOf(rx) {
  const out = [];
  const seen = new Set();
  const add = (code, sev, d = {}) => {
    const key = `${code}|${Object.values(d).join("|")}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push({ code, sev, ...d });
    }
  };
  if (rx.levers.length < 2) add("levers", "stop");
  if (rx.listeners.length < 2) add("listeners", "stop");
  if (!rx.evidence.length) add("evidence", "stop");
  if (!rx.fresh) add("fresh", "stop");
  const blank = (t) => !t?.en?.trim();
  for (const l of rx.levers) if (blank(l.label)) add("blank", "stop", { where: "lever", id: l.id });
  for (const l of rx.listeners)
    if (!l.name.trim() || blank(l.concern)) add("blank", "stop", { where: "listener", id: l.id });
  for (const e of [...rx.evidence, ...(rx.fresh ? [rx.fresh] : [])])
    if (blank(e.text)) add("blank", "stop", { where: "evidence", id: e.id });
  for (const x of rx.reactions)
    if (blank(x.heard) || blank(x.ask)) add("blank", "stop", { where: "reply", id: x.id });
  for (const o of rx.outcomes)
    if (blank(o.label)) add("blank", "ask", { where: "outcome", id: o.id });

  for (const e of [...rx.evidence, ...(rx.fresh ? [rx.fresh] : [])])
    if (!e.supports.length) add("fact", "ask", { evidence: e.id });
  for (const l of rx.levers)
    if (!supporting(rx, 2, l.id).length) add("noEvidence", "ask", { lever: l.id });
  for (const p of rx.listeners)
    if (!evidenceFor(rx, 2).some((e) => e.addresses.includes(p.id)))
      add("concern", "ask", { listener: p.id });

  const live = (s) => supporting(rx, s.round, s.lever).length > 0;
  for (const s of states(rx).filter(live)) {
    const hits = reactionsFor(rx, s);
    if (!hits.length) add("noReaction", "stop", s);
    for (let i = 1; i < hits.length; i++) {
      const [a, b] = [hits[0], hits[i]].map((x) => x.id).sort();
      add(
        hits[0].tone === hits[i].tone ? "overlap" : "conflict",
        hits[0].tone === hits[i].tone ? "ask" : "stop",
        { a, b, ...s },
      );
    }
  }
  for (const o of rx.outcomes) {
    const reached = rx.reactions.some(
      (x) => x.outcome === o.id && supporting(rx, x.round, x.lever).length > 0,
    );
    if (!reached) add("outcome", "ask", { outcome: o.id });
  }
  return out;
}

/** What each listener says for each plan, before and after the new evidence. One row per state; rows with no cite say why. */
export function previewRows(rx) {
  return states(rx).map((s) => {
    const cites = supporting(rx, s.round, s.lever);
    const cite = (s.round === 2 && cites.find((e) => e === rx.fresh)) || cites[0] || null;
    const hits = cite ? reactionsFor(rx, s) : [];
    return {
      ...s,
      cite,
      reaction: hits[0] || null,
      conflict: hits.some((h) => h.tone !== hits[0].tone),
    };
  });
}

/** Expected outcomes with the replies that reach them, for the teacher's key. */
export const outcomeKey = (rx) =>
  rx.outcomes.map((o) => ({
    outcome: o,
    replies: rx.reactions.filter(
      (x) => x.outcome === o.id && supporting(rx, x.round, x.lever).length > 0,
    ),
  }));

/** A sample learner's whole response: the plan, the evidence and the listener for each round. */
export function sampleResponse(rx, who) {
  const pick = (round, skip = "") =>
    rx.levers.find((l) => l.id !== skip && supporting(rx, round, l.id).length);
  const first = pick(1);
  if (!first || !rx.listeners.length) return { stage: "write" };
  const all = (lever) =>
    Object.fromEntries(rx.levers.map((l) => [l.id, l.id === lever ? rx.units : 0]));
  const msg = (lever, round, listener) => ({
    plan: all(lever),
    evidence:
      (round === 2 && supporting(rx, 2, lever).find((e) => e === rx.fresh)?.id) ||
      supporting(rx, round, lever)[0].id,
    listener,
    note: "",
  });
  const other = pick(2, first.id);
  const keep = who !== "revises" || !other;
  return {
    stage: "proof",
    first: msg(first.id, 1, rx.listeners[0].id),
    second: {
      ...msg(keep ? first.id : other.id, 2, rx.listeners.at(-1).id),
      decision: keep ? "keep" : "revise",
    },
    reflect: "",
  };
}

/** One line for a plan, in English: "Longer hours: 2, More books: 1". */
export const planText = (rx, plan) =>
  rx.levers
    .filter((l) => cleanPlan(rx, plan)[l.id] > 0)
    .map((l) => `${l.label.en}: ${cleanPlan(rx, plan)[l.id]}`)
    .join(", ");

const b = (en, es) => ({ en, es });
/** A new remix scene to fill in. The teacher's own words replace the starter title and prompt. */
export const remixScene = () => ({
  id: "x1-remix",
  role: "remix",
  kind: "remix",
  title: b("Evidence, message, listener, revision", "Prueba, mensaje, oyente y revisión"),
  prompt: b(
    "Choose a plan and back it with evidence. Send it to a listener and read the reply. Then new evidence arrives: keep your plan or change it.",
    "Elige un plan y respáldalo con una prueba. Envíalo a un oyente y lee su respuesta. Luego llega una prueba nueva: mantén tu plan o cámbialo.",
  ),
  hint: { en: "" },
  minutes: 12,
  remix: blankRemix(),
  teacher: { purpose: "Students use evidence to send a message, hear a listener, and revise.", evidence: "Which evidence they picked, and whether they kept or changed the plan after the new evidence.", origin: "teacher", notes: "", flags: [] },
});
