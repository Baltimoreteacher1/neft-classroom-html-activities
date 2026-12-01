// Evidence-to-instruction recommendations. Deterministic rules over (grade cluster, domain, Key Language Use,
// reported domain level, classroom evidence). No generative AI, no randomness.
//
// The central rule: a reported ACCESS domain level is a starting point, never a diagnosis. A level sets how much
// support to start with (a support tier). It never names a skill the student "lacks". A specific teaching focus
// is only named from classroom rubric evidence (3+ scored items), and every score-only recommendation says so
// and asks for confirmation with classroom work.
import { DEST_BY_ID } from "../../access-practice-lab/src/sitemap.js";
import { findResources } from "./resource-meta.js";
import { PREP_SKILL_LIST } from "../../access-practice-lab/src/prep/registry.js";
import {
  CLUSTER_NOTES,
  CONTENT_APPLICATIONS,
  CONTENT_AREAS,
  DEFAULT_FOCUS,
  DEFAULT_KLU,
  DEMAND_STATEMENT,
  DOMAIN_INSTRUCTION,
  DOMAIN_LIST,
  FOCUS,
  FOCUS_ORDER,
  gradeClusterOf,
  KLU_FEATURES,
  KLU_FOCUS_OVERRIDE,
  KLU_FUNCTIONS,
  KLUS,
  ROUTINES,
  signalsFor,
  SUPPORT_TIERS,
  tierFor,
  WIDA_LINKS,
} from "./instruction-data.js";
import { activitiesFor, bandForGrade, specificActivities } from "./practice.js";

/** Rubric-scored items needed before classroom evidence may name a teaching focus. */
export const MIN_RUBRIC_ITEMS = 3;
/** A criterion mean (1-4 rubric) at or under this is the one to teach into first. */
export const FOCUS_MEAN = 2.5;
const REVIEW_DAYS = 14;

const day = (d) => new Date(d).toISOString().slice(0, 10);
export const isoDay = (d = new Date()) => day(d);
export const addDays = (d, n) => day(new Date(d).getTime() + n * 864e5);
const round1 = (x) => Math.round(x * 10) / 10;

/** Accepts ws.state.evidence[studentId] (an array) or { items: [...] }. */
export function evidenceItems(evidence) {
  if (Array.isArray(evidence)) return evidence.filter(Boolean);
  if (evidence && Array.isArray(evidence.items)) return evidence.items.filter(Boolean);
  return [];
}

/** Focus key a criterion name or teacher tag points to, or null. First match in FOCUS_ORDER wins. */
export const focusOfText = (text) =>
  FOCUS_ORDER.find((k) => FOCUS[k].match.test(String(text || ""))) || null;

/** Classroom-evidence summary for one domain: item counts and criterion means from rubric scores. */
export function summarizeEvidence(evidence, domain) {
  const items = evidenceItems(evidence).filter((e) => e.domain === domain);
  const acc = new Map();
  let rubricN = 0;
  for (const e of items) {
    const scores = e.rubric?.scores;
    if (!scores || typeof scores !== "object") continue;
    let used = false;
    for (const [name, v] of Object.entries(scores)) {
      if (!Number.isFinite(v) || v < 1 || v > 4) continue;
      const a = acc.get(name) || { name, sum: 0, n: 0 };
      a.sum += v;
      a.n += 1;
      acc.set(name, a);
      used = true;
    }
    if (used) rubricN += 1;
  }
  const criteria = [...acc.values()]
    .map((a) => ({ name: a.name, n: a.n, mean: round1(a.sum / a.n) }))
    .sort((a, b) => a.mean - b.mean || a.name.localeCompare(b.name));
  const lowest = criteria.find((c) => c.n >= MIN_RUBRIC_ITEMS && c.mean <= FOCUS_MEAN) || null;
  const dates = items
    .map((e) => e.date)
    .filter(Boolean)
    .sort();
  return { n: items.length, rubricN, criteria, lowest, lastDate: dates.at(-1) || null };
}

/** Which teaching focus to offer, and why. Score-only requests get the domain/KLU default and need confirming. */
function chooseFocus({ domain, klu, summary, focusKey }) {
  if (focusKey && FOCUS[focusKey]) return { key: focusKey, basis: "teacher", criterion: null };
  const lowest = summary.lowest;
  if (lowest && summary.rubricN >= MIN_RUBRIC_ITEMS) {
    const key = focusOfText(lowest.name);
    if (key) return { key, basis: "evidence", criterion: lowest };
    return {
      key: KLU_FOCUS_OVERRIDE[domain]?.[klu] || DEFAULT_FOCUS[domain],
      basis: "unmapped",
      criterion: lowest,
    };
  }
  return {
    key: KLU_FOCUS_OVERRIDE[domain]?.[klu] || DEFAULT_FOCUS[domain],
    basis: "score",
    criterion: null,
  };
}

const levelText = (level) => (level == null ? null : `${Number(level).toFixed(1)}`);

function explanationFor({ domain, klu, cluster, level, summary, focus, today, tierLabel }) {
  const lv = levelText(level);
  const grade = cluster ? `grade cluster ${cluster}` : "an unknown grade cluster";
  const observed = [
    lv ? `Reported ${domain} level ${lv} (${grade}).` : `No reported ${domain} level was supplied.`,
    summary.n
      ? `${summary.n} classroom item${summary.n === 1 ? "" : "s"} in ${domain} (${summary.rubricN} with rubric scores).`
      : `No classroom evidence in ${domain} yet.`,
    focus.criterion
      ? `The rubric criterion "${focus.criterion.name}" averages ${focus.criterion.mean} of 4 across ${focus.criterion.n} items.`
      : null,
  ]
    .filter(Boolean)
    .join(" ");
  const evidence = focus.criterion
    ? `Classroom rubric scores (${summary.rubricN} items), read separately from any reported score.`
    : lv
      ? "One reported domain level. It is not combined with classroom evidence."
      : "None yet.";
  const meaning =
    focus.basis === "teacher"
      ? `You confirmed "${FOCUS[focus.key].label.toLowerCase()}" as the focus from your own classroom work. Reported levels only set the starting supports.`
      : focus.basis === "evidence"
      ? `Classroom work points to "${FOCUS[focus.key].label.toLowerCase()}" as the next language move to teach. It is an observation from ${summary.rubricN} items; one more sample next cycle will confirm it.`
      : lv
        ? `A domain level describes performance in ${domain.toLowerCase()} as a whole on one test. It does not show which specific skill to teach, so this is a starting point to confirm with classroom work. The level only sets how much support to start with (${tierLabel.toLowerCase()}).`
        : `With no level or classroom evidence, this is a starting point to confirm with classroom work: ${klu} in ${domain.toLowerCase()}.`;
  const missing = [];
  if (summary.rubricN < MIN_RUBRIC_ITEMS && focus.basis !== "teacher")
    missing.push(
      `${MIN_RUBRIC_ITEMS - summary.rubricN} more rubric-scored ${domain.toLowerCase()} item${MIN_RUBRIC_ITEMS - summary.rubricN === 1 ? "" : "s"} before a specific focus can be named from classroom work`,
    );
  if (focus.basis === "unmapped")
    missing.push(
      `"${focus.criterion.name}" does not match a teaching focus in this studio; choose the focus yourself`,
    );
  if (!cluster) missing.push("a tested grade, so the WIDA grade cluster cannot be named");
  return {
    observed,
    evidence,
    meaning,
    nextStep: `${focus.basis === "evidence" || focus.basis === "teacher" ? "Teach" : "Try, as a trial focus,"} "${FOCUS[focus.key].label}" in ${klu} ${domain.toLowerCase()} with model, guided and independent steps, then collect ${DOMAIN_INSTRUCTION[domain].followUp.charAt(0).toLowerCase()}${DOMAIN_INSTRUCTION[domain].followUp.slice(1)}`,
    missing: missing.length
      ? `${missing.join("; ")}.`
      : "Nothing required; one new independent sample next cycle keeps this current.",
    reviewBy: addDays(today, REVIEW_DAYS),
  };
}

function buildOne({ grade, domain, level, klu, summary, today, focusKey }) {
  const cluster = gradeClusterOf(grade);
  const focus = chooseFocus({ domain, klu, summary, focusKey });
  const f = FOCUS[focus.key];
  const tierKey = tierFor(level);
  const tier = SUPPORT_TIERS[tierKey];
  const dom = DOMAIN_INSTRUCTION[domain];
  const fromEvidence = focus.basis === "evidence" || focus.basis === "teacher";
  const routines = f.routines.map((id) => ({ id, ...ROUTINES[id] }));
  const rec = {
    id: `${klu}:${domain}:${cluster || "unknown"}:${focus.key}:${tierKey}`,
    domain,
    klu,
    grade: grade ?? null,
    gradeCluster: cluster,
    level: level ?? null,
    basis: focus.basis === "teacher" ? "teacher" : fromEvidence ? "evidence" : level == null ? "klu-only" : "score",
    focus: { key: focus.key, label: f.label },
    wida: {
      gradeCluster: cluster,
      domain,
      klu,
      standardsUrl: WIDA_LINKS.standards,
      chartsUrl: WIDA_LINKS.charts,
      release: WIDA_LINKS.release,
      note: WIDA_LINKS.note,
    },
    languageFunction: KLU_FUNCTIONS[klu],
    vocabularyApproach: {
      method: `Pick 4 to 6 words the ${klu.toLowerCase()} task needs from the unit text. Teach each in context with a student-friendly meaning and an image or gesture, use it in talk first, then in writing.`,
      signalWords: signalsFor(klu, cluster),
      note: "Words come from the current unit. This studio supplies no word lists beyond common signal words.",
    },
    languageFeatures: {
      ...KLU_FEATURES[klu],
      clusterScale: cluster ? CLUSTER_NOTES[cluster] : null,
    },
    contentApplication: CONTENT_AREAS.map((a) => ({
      id: a.id,
      label: a.label,
      task: CONTENT_APPLICATIONS[klu][a.id],
    })),
    strategy: {
      sequence: [
        { phase: "Model", what: dom.model },
        { phase: "Guided", what: dom.guided },
        { phase: "Independent", what: dom.independent },
      ],
      routines,
      mode: dom.mode,
    },
    formativeAssessment: dom.formative,
    successCriteria: successCriteria({ domain, klu, focus: f }),
    followUpEvidence: dom.followUp,
    supportTier: { id: tierKey, label: tier.label, start: [...tier.start] },
    fadePlan: { steps: [...tier.fade], keepsGradeLevelDemand: DEMAND_STATEMENT },
    needsConfirmation: !fromEvidence,
    confirmWith: fromEvidence
      ? `Confirm with one more independent ${domain.toLowerCase()} sample next cycle, scored with the same rubric criteria.`
      : `This is a starting point to confirm with classroom work: collect ${MIN_RUBRIC_ITEMS} rubric-scored ${domain.toLowerCase()} items, then choose the teaching focus.`,
  };
  rec.explanation = explanationFor({
    domain,
    klu,
    cluster,
    level,
    summary,
    focus,
    today,
    tierLabel: tier.label,
  });
  return rec;
}

function successCriteria({ domain, klu, focus }) {
  const dom = DOMAIN_INSTRUCTION[domain];
  const move = {
    Narrate: "I tell what happened in order.",
    Inform: "I give facts about my topic and group them.",
    Explain: "I tell how or why, and I link each cause to its effect.",
    Argue: "I give my position and a reason with evidence.",
  }[klu];
  return [
    dom.stem,
    move,
    `I work on this in my piece: ${focus.label.toLowerCase()}.`,
    "I can tell a partner which words or sentences helped me.",
  ];
}

/**
 * Recommendations for a grade, domain and optional level, Key Language Use and classroom evidence.
 * With a KLU: one recommendation. Without: one per KLU in WIDA order, so the teacher chooses the one the unit needs.
 */
export function recommendFor({
  grade = null,
  domain,
  level = null,
  klu = null,
  evidence = null,
  today = new Date(),
  focusKey = null,
} = {}) {
  if (!DOMAIN_LIST.includes(domain))
    throw new TypeError(`recommendFor: domain must be one of ${DOMAIN_LIST.join(", ")}`);
  if (klu != null && !KLUS.includes(klu))
    throw new TypeError(`recommendFor: klu must be one of ${KLUS.join(", ")}`);
  const lv = Number.isFinite(level) ? level : null;
  const summary = summarizeEvidence(evidence, domain);
  return (klu ? [klu] : KLUS).map((k) =>
    buildOne({ grade, domain, level: lv, klu: k, summary, today, focusKey }),
  );
}

const OBJ = {
  Listening: ["listen to a grade-level text and identify", { Narrate: "the events in the order they happened", Inform: "the topic and the key facts", Explain: "the causes and the effects", Argue: "the claim and the reasons given" }],
  Reading: ["read a grade-level text and find", { Narrate: "the events in the order they happened", Inform: "the topic and the key facts", Explain: "the causes and the effects", Argue: "the claim and the evidence for it" }],
  Speaking: ["say", { Narrate: "what happened, in order", Inform: "facts about a topic, grouped clearly", Explain: "how or why something happens, linking each cause to its effect", Argue: "their position with a reason and evidence" }],
  Writing: ["write", { Narrate: "an account of what happened, in order", Inform: "information about a topic, grouped and described", Explain: "an explanation that links each cause to its effect", Argue: "a claim supported by reasons and evidence" }],
};
/** Language objective for a recommendation, in student-teacher plain words. `topic` is optional unit content. */
export function languageObjectiveFor(rec, topic = "") {
  const [verb, objs] = OBJ[rec.domain];
  const about = topic ? ` (topic: ${topic})` : "";
  return `Students will ${verb} ${objs[rec.klu]}${about}, practicing ${rec.focus.label.toLowerCase()}.`;
}

/** The one recommendation a view or plan uses: the chosen KLU, else the default KLU (and it says so). */
export function recommendOne(args) {
  const klu = args.klu || DEFAULT_KLU;
  const rec = recommendFor({ ...args, klu })[0];
  if (!args.klu)
    rec.explanation.missing = `No Key Language Use was chosen, so ${DEFAULT_KLU} is used. Change it to match your unit. ${rec.explanation.missing}`;
  return rec;
}

/** True when an activity id points at a page that exists in the Language Page site map or Access Prep. */
export function isRealResource(id) {
  const s = String(id || "");
  if (s.startsWith("prep:")) return PREP_SKILL_LIST.some((p) => p.slug === s.slice(5));
  if (s.startsWith("act:")) return s.length > 4;
  return Boolean(DEST_BY_ID[s]);
}

/** Existing Language Page activities for a recommendation, verified against the site map. Never invented. */
/** Teaching focus (instruction-data FOCUS keys) to the skill tags used in resource-meta.js. */
const FOCUS_SKILLS = {
  connectors: ["because-but-so", "sentence-combining"],
  "sentence-expansion": ["sentence-expansion"],
  evidence: ["evidence-based-writing", "text-evidence", "evidence-based-explanation"],
  vocabulary: ["academic-vocabulary", "vocabulary-in-context"],
  organization: ["text-structure", "plan-draft-revise"],
  "oral-rehearsal": ["oral-rehearsal"],
  comprehension: ["text-evidence", "main-idea"],
};

export function resourcesFor(rec, { max = 5 } = {}) {
  if (!rec) return [];
  const band = bandForGrade(rec.grade ?? null);
  const seed = `${rec.id}`;
  // Resources tagged for this teaching focus come first; the older level-and-band picks fill any remaining space.
  const focusKey = String(rec.id || "").split(":")[3];
  const tagged = (FOCUS_SKILLS[focusKey] || []).flatMap((skill) =>
    findResources({ domain: rec.domain, band, skill, max: 2 }).map((r) => ({ id: r.id, title: r.title, why: `Practices ${skill.replaceAll("-", " ")}.`, href: r.href })),
  );
  const all = [
    ...tagged,
    ...specificActivities(rec.domain, rec.level, band, 2, seed),
    ...activitiesFor(rec.domain, rec.level, band, 4),
    ...activitiesFor("Vocabulary", rec.level, band, 1),
  ];
  const seen = new Set();
  return all
    .filter((a) => a?.id && a.href && isRealResource(a.id) && !seen.has(a.id) && seen.add(a.id))
    .slice(0, max);
}
