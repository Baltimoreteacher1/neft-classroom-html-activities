// Lesson model for the planner: input validation, the teaching context from a class, swapping a step's strategy,
// and checking a shared lesson before it is imported. No DOM here.
import { domainLevel, isExited, isNewcomer, TIERS } from "../engine.js";
import { buildLesson, recommend, tierMix } from "../recommend.js";

export const SUBJECTS = ["math", "science", "ela", "social-studies"];
const DOMAIN_IDS = ["Listening", "Speaking", "Reading", "Writing"];
const KLU_IDS = ["Narrate", "Inform", "Explain", "Argue"];
const LIMITS = {
  title: 120,
  topic: 160,
  standard: 200,
  contentObj: 400,
  langObj: 400,
  rubric: 2000,
  notes: 2000,
};

export const blankInputs = () => ({
  title: "",
  grade: "",
  subject: "",
  topic: "",
  standard: "",
  contentObj: "",
  langObj: "",
  klu: "",
  domain: "",
  domain2: "",
  minutes: 45,
  section: "",
  date: "",
  level: "",
  rubric: "",
});

const str = (v, max) =>
  String(v ?? "")
    .trim()
    .slice(0, max);

/** Normalise raw inputs (form values or a shared link) to the stored shape. */
export function cleanInputs(raw = {}) {
  const g = String(raw.grade ?? "").trim();
  const m = String(raw.minutes ?? "").trim();
  return {
    title: str(raw.title, LIMITS.title),
    grade: /^\d{1,2}$/.test(g) ? Number(g) : g === "" ? "" : NaN,
    subject: str(raw.subject, 40),
    topic: str(raw.topic, LIMITS.topic),
    standard: str(raw.standard, LIMITS.standard),
    contentObj: str(raw.contentObj, LIMITS.contentObj),
    langObj: str(raw.langObj, LIMITS.langObj),
    klu: str(raw.klu, 20),
    domain: str(raw.domain, 20),
    domain2: str(raw.domain2, 20),
    minutes: /^\d{1,3}$/.test(m) ? Number(m) : NaN,
    section: str(raw.section, 80),
    date: /^\d{4}-\d{2}-\d{2}$/.test(raw.date || "") ? raw.date : "",
    level: /^[1-6]$/.test(String(raw.level ?? "")) ? String(raw.level) : "",
    rubric: str(raw.rubric, LIMITS.rubric),
  };
}

/** Errors as [{field, key}], field = the input's id suffix. Checked before a lesson is built. */
export function validateInputs(inp, sections = []) {
  const e = [];
  if (!inp.title) e.push({ field: "title", key: "ss.pln.err.title.req" });
  if (inp.grade === "" || !Number.isInteger(inp.grade) || inp.grade < 0 || inp.grade > 12)
    e.push({ field: "grade", key: "ss.pln.err.grade" });
  if (!SUBJECTS.includes(inp.subject)) e.push({ field: "subject", key: "ss.pln.err.subject" });
  if (!inp.topic) e.push({ field: "topic", key: "ss.pln.err.topic" });
  if (!inp.contentObj) e.push({ field: "contentObj", key: "ss.pln.err.cobj" });
  if (!inp.langObj) e.push({ field: "langObj", key: "ss.pln.err.lobj" });
  if (!KLU_IDS.includes(inp.klu)) e.push({ field: "klu", key: "ss.pln.err.klu" });
  if (!DOMAIN_IDS.includes(inp.domain)) e.push({ field: "domain", key: "ss.pln.err.domain" });
  if (inp.domain2 && (!DOMAIN_IDS.includes(inp.domain2) || inp.domain2 === inp.domain))
    e.push({ field: "domain2", key: "ss.pln.err.domain2" });
  if (!Number.isInteger(inp.minutes) || inp.minutes < 15 || inp.minutes > 240)
    e.push({ field: "minutes", key: "ss.pln.err.minutes" });
  if (inp.section && !sections.includes(inp.section))
    e.push({ field: "section", key: "ss.pln.err.section" });
  return e;
}

/** The class picture for one domain: tier counts, newcomers, and the most common level with where levels came from. */
export function classContext(students, domain, today) {
  const active = students.filter((s) => !isExited(s.profile, today));
  const mix = tierMix(active, domain, today);
  const counts = {};
  const sources = {};
  for (const s of active) {
    const lv = domainLevel(s, domain);
    if (!lv) continue;
    const f = String(Math.min(6, Math.max(1, Math.floor(lv.value))));
    counts[f] = (counts[f] || 0) + 1;
    sources[lv.source] = (sources[lv.source] || 0) + 1;
  }
  const top = Math.max(0, ...Object.values(counts));
  const level = top ? ["1", "2", "3", "4", "5", "6"].find((l) => counts[l] === top) : null;
  return {
    size: active.length,
    mix,
    newcomers: active.filter((s) => isNewcomer(s, today)).length,
    level,
    sources,
  };
}

/** Context passed to buildLesson / recommend. */
export function lessonCtx(inp, cls) {
  return {
    grade: inp.grade,
    subject: inp.subject,
    domain: inp.domain,
    domain2: inp.domain2 || undefined,
    klu: inp.klu,
    minutes: inp.minutes,
    mix: cls ? cls.mix : undefined,
    newcomers: cls ? cls.newcomers : 0,
  };
}

export function makeSteps(index, sequence, inp, cls) {
  return buildLesson(index, sequence, lessonCtx(inp, cls)).steps;
}

/** The recommendations a step can cycle through (other steps' strategies are left out, so none repeats). */
export function stepOptions(index, steps, i, inp, cls) {
  const step = steps[i];
  const others = new Set(
    steps
      .filter((_, j) => j !== i)
      .map((s) => s.strategy)
      .filter(Boolean),
  );
  return recommend(
    index,
    {
      ...lessonCtx(inp, cls),
      phase: step.phase,
      minutes: step.minutes + 5,
      exclude: others,
      routineOnly: step.minutes < 15,
    },
    6,
  );
}
/** Move a step to the next recommendation for its phase. Returns false when there is no other choice. */
export function swapStep(index, steps, i, inp, cls) {
  const recs = stepOptions(index, steps, i, inp, cls);
  if (!recs.length) return false;
  const k = recs.findIndex((r) => r.a.slug === steps[i].strategy);
  const next = recs[(k + 1) % recs.length];
  if (next.a.slug === steps[i].strategy) return false;
  steps[i] = { ...steps[i], strategy: next.a.slug, reasons: next.reasons };
  return true;
}

export const totalMinutes = (steps) => steps.reduce((n, s) => n + (Number(s.minutes) || 0), 0);

/* ---------- share links: lesson inputs and steps only, never class or student data ---------- */

const REASON_KEY = /^ss\.why\.[a-zA-Z.]{2,40}$/;
const cleanReasons = (list) =>
  (Array.isArray(list) ? list : [])
    .filter((r) => r && REASON_KEY.test(r.key))
    .slice(0, 12)
    .map((r) => ({
      key: r.key,
      params: Object.fromEntries(
        Object.entries(r.params && typeof r.params === "object" ? r.params : {})
          .filter(
            ([k, v]) =>
              /^[a-z0-9]{1,12}$/i.test(k) && (typeof v === "number" || typeof v === "string"),
          )
          .map(([k, v]) => [k, typeof v === "string" ? v.slice(0, 40) : v]),
      ),
    }));

// Left out of a share link: the class and date, the class's typical level, reasons that describe the class (newcomer
// count, support mix) and free-text notes, which could hold a student's name.
const CLASS_REASON = /^ss\.why\.(newcomer|tier\.)/;
export function sharePayload(lesson) {
  const { section, date, level, ...inputs } = lesson.inputs;
  return {
    v: 1,
    inputs,
    steps: lesson.steps.map((s) => ({
      id: s.id,
      minutes: s.minutes,
      strategy: s.strategy,
      reasons: (s.reasons || []).filter((r) => !CLASS_REASON.test(r?.key || "")),
    })),
  };
}

/** Check a decoded share link. Returns {inputs, steps} or null when anything is off. */
export function readShared(obj, index, sequence) {
  if (!obj || obj.v !== 1 || typeof obj.inputs !== "object" || !Array.isArray(obj.steps))
    return null;
  const inputs = { ...cleanInputs({ ...obj.inputs, section: "", date: "" }) };
  if (validateInputs(inputs).length) return null;
  const slugs = new Set(index.map((a) => a.slug));
  const steps = sequence.map((seq) => {
    const s = obj.steps.find((x) => x && x.id === seq.id) || {};
    const m = Number(s.minutes);
    return {
      id: seq.id,
      phase: seq.phase,
      minutes: Number.isInteger(m) && m >= 1 && m <= 240 ? m : 5,
      strategy: slugs.has(s.strategy) ? s.strategy : null,
      reasons: cleanReasons(s.reasons),
      notes: str(s.notes, LIMITS.notes),
    };
  });
  return { inputs, steps };
}

export const TIER_IDS = TIERS;
export const NOTE_MAX = LIMITS.notes;
