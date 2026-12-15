// Strategy Studio content contract: one validator for activities, PD modules, letters and forms.
// Pure (no fs): tools/lp/strategies/validate.mjs and the build call it; tools/lp/strategies.test.mjs proves it fails.
// Contract prose: docs/language-page/strategy-studio/SCHEMA.md.

export const ORGANIZER_KINDS = ["lines", "frames", "table", "boxes", "checklist", "steps"];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LANGS = ["en", "es"];

const isStr = (v) => typeof v === "string" && v.trim().length > 0;
const strList = (v, min, max) =>
  Array.isArray(v) && v.length >= min && v.length <= max && v.every(isStr);

/** Index the taxonomy once: id sets the validator and the site both read. */
export function taxonomyIndex(tax) {
  const subStrands = new Map();
  for (const p of tax.practices) for (const s of p.subStrands) subStrands.set(s.id, p.id);
  return {
    domains: new Set(tax.domains.map((d) => d.id)),
    klu: new Set(tax.keyLanguageUses.map((k) => k.id)),
    phases: new Set(tax.lessonPhases.map((p) => p.id)),
    practices: new Set(tax.practices.map((p) => p.id)),
    subjects: tax.subjects.map((s) => s.id),
    focus: new Set(tax.focus.map((f) => f.id)),
    groupings: new Set(tax.groupings.map((g) => g.id)),
    formats: new Set(tax.formats.map((f) => f.id)),
    writingRoutines: new Set(tax.writingRoutines.map((w) => w.id)),
    subStrands,
  };
}

function checkSections(sections, where, errs) {
  if (!Array.isArray(sections) || !sections.length) return errs.push(`${where}: sections missing`);
  sections.forEach((s, i) => {
    const at = `${where}.sections[${i}]`;
    if (!ORGANIZER_KINDS.includes(s?.kind))
      errs.push(`${at}: kind must be one of ${ORGANIZER_KINDS}`);
    if (s.heading !== undefined && typeof s.heading !== "string")
      errs.push(`${at}: heading must be text`);
    if (s.kind === "lines" && !(Number.isInteger(s.lines) && s.lines >= 1 && s.lines <= 20))
      errs.push(`${at}: lines needs 1-20`);
    if (s.kind === "table") {
      if (!strList(s.columns, 2, 6)) errs.push(`${at}: table needs 2-6 columns`);
      if (!(Number.isInteger(s.rows) && s.rows >= 1 && s.rows <= 15))
        errs.push(`${at}: table needs 1-15 rows`);
    }
    if (["frames", "boxes", "checklist", "steps"].includes(s.kind) && !strList(s.items, 1, 12))
      errs.push(`${at}: ${s.kind} needs 1-12 items`);
  });
}

/** Errors for one organizer: both languages present with the same section shape. */
function checkOrganizer(o, where, errs) {
  if (!isStr(o?.id) || !SLUG.test(o.id)) errs.push(`${where}: id must be a slug`);
  if (!["directions", "organizer"].includes(o?.type))
    errs.push(`${where}: type must be directions|organizer`);
  for (const l of LANGS) {
    if (!isStr(o?.name?.[l])) errs.push(`${where}: name.${l} missing`);
    const c = o?.content?.[l];
    if (!c) {
      errs.push(`${where}: content.${l} missing`);
      continue;
    }
    if (!isStr(c.title)) errs.push(`${where}: content.${l}.title missing`);
    if (!strList(c.instructions, 1, 6)) errs.push(`${where}: content.${l}.instructions needs 1-6`);
    checkSections(c.sections, `${where}.content.${l}`, errs);
  }
  const shape = (l) =>
    (o?.content?.[l]?.sections || [])
      .map((s) => `${s.kind}:${s.items?.length ?? s.lines ?? s.rows ?? ""}`)
      .join("|");
  if (o?.content?.en && o?.content?.es && shape("en") !== shape("es"))
    errs.push(`${where}: Spanish sections do not match the English ones`);
}

/** Every rule one activity must meet. Returns a list of messages (empty = valid). */
export function validateActivity(a, idx) {
  const errs = [];
  const where = a?.slug || a?.id || "(activity)";
  const need = (cond, msg) => cond || errs.push(`${where}: ${msg}`);
  need(isStr(a?.slug) && SLUG.test(a.slug), "slug must be lowercase words joined by hyphens");
  need(a?.id === `ss-${a?.slug}`, "id must be ss-<slug>");
  for (const l of LANGS) need(isStr(a?.title?.[l]), `title.${l} missing`);
  for (const l of LANGS) need(isStr(a?.objective?.[l]), `objective.${l} missing`);
  need(/^Students\b/.test(a?.objective?.en || ""), 'objective.en must start with "Students"');
  need(
    /^(Los|Las) estudiantes\b/.test(a?.objective?.es || ""),
    'objective.es must start with "Los estudiantes"',
  );
  need(
    Array.isArray(a?.domains) &&
      a.domains.length >= 1 &&
      a.domains.length <= 2 &&
      new Set(a.domains).size === a.domains.length &&
      a.domains.every((d) => idx.domains.has(d)),
    "domains must be 1-2 of Listening/Speaking/Reading/Writing",
  );
  for (const l of LANGS) need(isStr(a?.languageObjective?.[l]), `languageObjective.${l} missing`);
  need(
    /^Students\b/.test(a?.languageObjective?.en || ""),
    'languageObjective.en must start with "Students"',
  );
  need(isStr(a?.purpose), "purpose missing");
  need(idx.formats.has(a?.format), "format must be routine|sequence");
  const mn = a?.minutes;
  need(
    mn &&
      Number.isInteger(mn.min) &&
      Number.isInteger(mn.max) &&
      mn.min >= 3 &&
      mn.min <= mn.max &&
      mn.max <= 120,
    "minutes {min,max} must be 3-120",
  );
  if (a?.format === "routine") need(mn?.max <= 20, "a routine takes 20 minutes or less");
  if (a?.format === "sequence") need(mn?.min >= 15, "a sequence takes at least 15 minutes");
  need(
    Array.isArray(a?.focus) &&
      a.focus.length >= 1 &&
      a.focus.length <= 5 &&
      a.focus.every((f) => idx.focus.has(f)),
    "focus needs 1-5 known focus ids",
  );
  need(
    Array.isArray(a?.grouping) &&
      a.grouping.length >= 1 &&
      a.grouping.every((g) => idx.groupings.has(g)),
    "grouping needs known grouping ids",
  );
  need(["low", "medium", "high"].includes(a?.prepLevel), "prepLevel must be low|medium|high");
  need(
    a?.writingRoutine === null || idx.writingRoutines.has(a?.writingRoutine),
    "writingRoutine must be null or a known id",
  );
  need(strList(a?.teacherModeling, 2, 5), "teacherModeling needs 2-5");
  need(strList(a?.studentActions, 2, 5), "studentActions needs 2-5");
  need(strList(a?.fading, 2, 4), "fading needs 2-4");
  need(strList(a?.ifStruggling, 2, 4), "ifStruggling needs 2-4");
  need(strList(a?.assessment, 2, 4), "assessment needs 2-4");
  need(strList(a?.extensions, 1, 4), "extensions needs 1-4");
  const g = a?.gradeBand;
  need(
    g &&
      Number.isInteger(g.min) &&
      Number.isInteger(g.max) &&
      g.min >= 0 &&
      g.max <= 12 &&
      g.min <= g.max,
    "gradeBand {min,max} must be 0 (K) to 12",
  );
  need(idx.practices.has(a?.practice), `practice "${a?.practice}" unknown`);
  need(
    idx.subStrands.get(a?.subStrand) === a?.practice,
    `subStrand "${a?.subStrand}" is not in ${a?.practice}`,
  );
  need(
    Array.isArray(a?.keyLanguageUses) &&
      a.keyLanguageUses.length >= 1 &&
      a.keyLanguageUses.every((k) => idx.klu.has(k)),
    "keyLanguageUses must be a subset of Narrate/Inform/Explain/Argue",
  );
  const fit = a?.lessonFit;
  need(idx.phases.has(fit?.bestUsedAs), "lessonFit.bestUsedAs unknown");
  need(
    Array.isArray(fit?.alsoGreatFor) &&
      fit.alsoGreatFor.every((p) => idx.phases.has(p) && p !== fit.bestUsedAs),
    "lessonFit.alsoGreatFor must list other phases",
  );
  const u = a?.understand;
  need(isStr(u?.practiceBlurb), "understand.practiceBlurb missing");
  for (const k of ["before", "during", "after"])
    need(strList(u?.[k], 1, 6), `understand.${k} needs 1-6 steps`);
  need(
    Array.isArray(u?.contentExamples) &&
      idx.subjects.every((s) =>
        u.contentExamples.some((e) => e?.subject === s && isStr(e.example)),
      ),
    "understand.contentExamples needs math, science, ela and social-studies",
  );
  need(strList(u?.mlBenefits, 2, 5), "understand.mlBenefits needs 2-5");
  const levels = { high: "1–2", moderate: "3", light: "4+" };
  for (const [tier, lv] of Object.entries(levels)) {
    need(a?.scaffolds?.[tier]?.levels === lv, `scaffolds.${tier}.levels must be "${lv}"`);
    need(strList(a?.scaffolds?.[tier]?.tips, 2, 6), `scaffolds.${tier}.tips needs 2-6`);
  }
  need(strList(a?.prepare?.materials, 1, 6), "prepare.materials needs 1-6");
  for (const k of ["quickTips", "watchOutFor", "evidenceOfSuccess"])
    need(strList(a?.prepare?.[k], 2, 6), `prepare.${k} needs 2-6`);
  need(
    Array.isArray(a?.organizers) && a.organizers.length >= 1 && a.organizers.length <= 3,
    "organizers needs 1-3",
  );
  (a?.organizers || []).forEach((o, i) => checkOrganizer(o, `${where}.organizers[${i}]`, errs));
  need(Array.isArray(a?.relatedMissionIds), "relatedMissionIds must be a list");
  need(
    Array.isArray(a?.relatedModuleIds) && a.relatedModuleIds.every((m) => idx.practices.has(m)),
    "relatedModuleIds must name module (practice) ids",
  );
  need(
    a?.reviewed && LANGS.every((l) => typeof a.reviewed[l] === "boolean"),
    "reviewed needs en and es booleans",
  );
  return errs;
}

/** Catalog-wide rules: unique slugs, and every practice, sub-strand, domain, grade band and lesson phase is covered. */
export function validateCatalog(list, tax, { missionIds = null, minCount = 150 } = {}) {
  const idx = taxonomyIndex(tax);
  const errs = list.flatMap((a) => validateActivity(a, idx));
  if (list.length < minCount)
    errs.push(`catalog has ${list.length} activities; needs at least ${minCount}`);
  const seen = new Set();
  for (const a of list) {
    if (seen.has(a.slug)) errs.push(`duplicate slug ${a.slug}`);
    seen.add(a.slug);
  }
  const titles = new Set();
  for (const a of list) {
    const t = a.title?.en?.toLowerCase();
    if (titles.has(t)) errs.push(`duplicate title ${a.title.en}`);
    titles.add(t);
  }
  const cover = (label, ids, has) => {
    for (const id of ids)
      if (!list.some((a) => has(a, id))) errs.push(`no activity covers ${label} ${id}`);
  };
  cover("practice", idx.practices, (a, id) => a.practice === id);
  cover("sub-strand", idx.subStrands.keys(), (a, id) => a.subStrand === id);
  cover("primary domain", idx.domains, (a, id) => a.domains?.[0] === id);
  cover("lesson phase", idx.phases, (a, id) => a.lessonFit?.bestUsedAs === id);
  cover("key language use", idx.klu, (a, id) => a.keyLanguageUses?.includes(id));
  cover("focus area", idx.focus, (a, id) => a.focus?.includes(id));
  cover("writing routine", idx.writingRoutines, (a, id) => a.writingRoutine === id);
  cover("format", idx.formats, (a, id) => a.format === id);
  for (const b of tax.gradeBands)
    if (!list.some((a) => a.gradeBand?.min <= b.min && a.gradeBand?.max >= b.max))
      errs.push(`no activity covers grade band ${b.id}`);
  if (missionIds)
    for (const a of list)
      for (const m of a.relatedMissionIds || [])
        if (!missionIds.has(m))
          errs.push(`${a.slug}: relatedMissionIds names unknown mission ${m}`);
  return errs;
}

/** PD academy: one module per practice plus topic modules, each with a scenario, worked example, 3-5 linked
 *  activities that exist, reflection, an implementation task and a 5-question self-check; pathways order modules. */
export const TOPIC_MODULES = [
  "wida-framework",
  "language-objectives",
  "scaffolding-fading",
  "academic-conversations",
  "content-language",
  "explicit-writing",
  "multilingual-literacy",
  "formative-assessment",
  "access-data",
  "newcomer-support",
  "family-engagement",
  "differentiation",
  "responsible-ai",
];
export const PATHWAYS = [
  "new-to-esol",
  "experienced-esol",
  "classroom-teacher",
  "math",
  "science",
  "ela",
  "social-studies",
  "school-leader",
  "newcomer-educator",
];
const bi = (v, min, max) => LANGS.every((l) => strList(v?.[l], min, max));
export function validateModules(modules, tax, slugs, pathways = []) {
  const errs = [];
  const idx = taxonomyIndex(tax);
  const ids = new Set(modules.map((m) => m.id));
  for (const p of idx.practices) if (!ids.has(p)) errs.push(`no module for practice ${p}`);
  for (const t of TOPIC_MODULES) if (!ids.has(t)) errs.push(`no topic module ${t}`);
  for (const m of modules) {
    const at = `module ${m.id}`;
    if (!idx.practices.has(m.id) && !TOPIC_MODULES.includes(m.id))
      errs.push(`${at}: unknown module id`);
    if (m.kind !== (idx.practices.has(m.id) ? "practice" : "topic"))
      errs.push(`${at}: kind must be practice|topic`);
    if (!(Number.isInteger(m.minutes) && m.minutes >= 10 && m.minutes <= 90))
      errs.push(`${at}: minutes 10-90`);
    for (const l of LANGS) {
      if (!isStr(m.title?.[l])) errs.push(`${at}: title.${l} missing`);
      if (!isStr(m.scenario?.[l])) errs.push(`${at}: scenario.${l} missing`);
      if (!isStr(m.task?.[l])) errs.push(`${at}: task.${l} missing`);
    }
    if (!bi(m.overview, 1, 5)) errs.push(`${at}: overview needs 1-5 paragraphs per language`);
    if (!bi(m.why, 2, 5)) errs.push(`${at}: why needs 2-5 points per language`);
    if (!bi(m.workedExample, 2, 6)) errs.push(`${at}: workedExample needs 2-6 steps per language`);
    if (!bi(m.reflection, 1, 4)) errs.push(`${at}: reflection needs 1-4 prompts per language`);
    if (!Array.isArray(m.activities) || m.activities.length < 3 || m.activities.length > 5)
      errs.push(`${at}: activities needs 3-5`);
    for (const s of m.activities || [])
      if (!slugs.has(s)) errs.push(`${at}: activity ${s} does not exist`);
    if (!Array.isArray(m.selfCheck) || m.selfCheck.length !== 5)
      errs.push(`${at}: selfCheck needs exactly 5 questions`);
    (m.selfCheck || []).forEach((q, i) => {
      for (const l of LANGS) {
        if (!isStr(q.prompt?.[l])) errs.push(`${at}.selfCheck[${i}]: prompt.${l} missing`);
        if (!isStr(q.why?.[l])) errs.push(`${at}.selfCheck[${i}]: why.${l} missing`);
        if (
          !Array.isArray(q.choices?.[l]) ||
          q.choices[l].length < 3 ||
          q.choices[l].length > 4 ||
          !q.choices[l].every(isStr)
        )
          errs.push(`${at}.selfCheck[${i}]: choices.${l} needs 3-4`);
      }
      if (q.choices?.en?.length !== q.choices?.es?.length)
        errs.push(`${at}.selfCheck[${i}]: choice counts differ`);
      if (!(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < (q.choices?.en?.length || 0)))
        errs.push(`${at}.selfCheck[${i}]: answer must index a choice`);
    });
    const answers = (m.selfCheck || []).map((q) => q.answer);
    if (answers.length === 5 && new Set(answers).size < 2)
      errs.push(`${at}: every right answer is in the same position`);
  }
  for (const p of PATHWAYS) if (!pathways.some((x) => x.id === p)) errs.push(`no pathway ${p}`);
  for (const p of pathways) {
    const at = `pathway ${p.id}`;
    for (const l of LANGS) {
      if (!isStr(p.title?.[l])) errs.push(`${at}: title.${l} missing`);
      if (!isStr(p.audience?.[l])) errs.push(`${at}: audience.${l} missing`);
    }
    if (!Array.isArray(p.modules) || p.modules.length < 3 || p.modules.length > 8)
      errs.push(`${at}: modules needs 3-8`);
    for (const m of p.modules || [])
      if (!ids.has(m)) errs.push(`${at}: module ${m} does not exist`);
  }
  return errs;
}

/** Support matrix: for each domain and WIDA level 1-6, supports at the discourse, sentence and word/phrase dimensions,
 *  teacher moves, and the next fading step. Written as supports to provide, never as a description of the student. */
export function validateSupports(sup, tax) {
  const errs = [];
  if (!sup) return ["supports.json missing"];
  for (const d of tax.domains) {
    for (const lv of ["1", "2", "3", "4", "5", "6"]) {
      const c = sup.domains?.[d.id]?.[lv];
      const at = `supports ${d.id} ${lv}`;
      if (!c) {
        errs.push(`${at}: missing`);
        continue;
      }
      for (const k of ["discourse", "sentence", "word", "fadeTo"])
        for (const l of LANGS) if (!isStr(c[k]?.[l])) errs.push(`${at}: ${k}.${l} missing`);
      if (!bi(c.teacherMoves, 2, 4)) errs.push(`${at}: teacherMoves needs 2-4 per language`);
    }
  }
  const steps = sup.sequence || [];
  const need = [
    "warm-up",
    "activate",
    "explicit",
    "modeling",
    "guided",
    "collaborative",
    "independent",
    "formative",
    "feedback",
    "exit",
  ];
  for (const id of need)
    if (!steps.some((s) => s.id === id)) errs.push(`sequence: step ${id} missing`);
  const phases = new Set(tax.lessonPhases.map((p) => p.id));
  for (const s of steps) {
    const at = `sequence ${s.id}`;
    if (!phases.has(s.phase)) errs.push(`${at}: phase unknown`);
    if (!(typeof s.share === "number" && s.share > 0 && s.share < 0.4))
      errs.push(`${at}: share must be 0-0.4`);
    for (const k of ["name", "purpose"])
      for (const l of LANGS) if (!isStr(s[k]?.[l])) errs.push(`${at}: ${k}.${l} missing`);
    for (const t of ["high", "moderate", "light"])
      for (const l of LANGS)
        if (!isStr(s.supports?.[t]?.[l])) errs.push(`${at}: supports.${t}.${l} missing`);
  }
  if (steps.length) {
    const total = steps.reduce((n, s) => n + s.share, 0);
    if (Math.abs(total - 1) > 0.02) errs.push(`sequence: shares add to ${total.toFixed(2)}, not 1`);
  }
  return errs;
}

/** Family letters: every template has EN and ES bodies, only known merge fields, and a review flag per language. */
export const LETTER_FIELDS = [
  "teacherName",
  "schoolName",
  "studentName",
  "date",
  "meetingDate",
  "meetingTime",
  "contact",
  "program",
  "scoreYear",
  "exitDate",
];
export function validateLetters(letters) {
  const errs = [];
  if (!Array.isArray(letters.templates) || letters.templates.length < 6)
    errs.push("letters: needs at least 6 templates");
  const langs = letters.languages || [];
  if (!langs.some((l) => l.code === "en") || !langs.some((l) => l.code === "es"))
    errs.push("letters: en and es required");
  for (const t of letters.templates || []) {
    const at = `letter ${t.id}`;
    if (!SLUG.test(t.id || "")) errs.push(`${at}: id must be a slug`);
    if (!["informational", "notice-draft"].includes(t.kind))
      errs.push(`${at}: kind must be informational|notice-draft`);
    for (const f of t.fields || [])
      if (!LETTER_FIELDS.includes(f)) errs.push(`${at}: unknown field ${f}`);
    for (const { code } of langs) {
      const b = t.body?.[code];
      if (!isStr(t.title?.[code])) errs.push(`${at}: title.${code} missing`);
      if (!strList(b, 2, 14)) errs.push(`${at}: body.${code} needs 2-14 paragraphs`);
      for (const m of (b || []).join(" ").matchAll(/\{\{(\w+)\}\}/g))
        if (!(t.fields || []).includes(m[1]))
          errs.push(`${at}: body.${code} uses {{${m[1]}}} not in fields`);
      if (typeof t.reviewed?.[code] !== "boolean") errs.push(`${at}: reviewed.${code} missing`);
    }
  }
  return errs;
}

/** Printable forms: EN/ES labels and a known field kind for every field. */
export const FORM_FIELD_KINDS = ["text", "textarea", "date", "check", "scale"];
export function validateForms(forms) {
  const errs = [];
  if (!Array.isArray(forms) || forms.length < 4) errs.push("forms: needs at least 4");
  for (const f of forms || []) {
    const at = `form ${f.id}`;
    if (!SLUG.test(f.id || "")) errs.push(`${at}: id must be a slug`);
    for (const l of LANGS) if (!isStr(f.title?.[l])) errs.push(`${at}: title.${l} missing`);
    if (!Array.isArray(f.sections) || !f.sections.length) errs.push(`${at}: sections missing`);
    const ids = new Set();
    for (const s of f.sections || []) {
      for (const l of LANGS)
        if (!isStr(s.heading?.[l])) errs.push(`${at}: section heading.${l} missing`);
      for (const fld of s.fields || []) {
        if (!SLUG.test(fld.id || "")) errs.push(`${at}: field id ${fld.id} must be a slug`);
        if (ids.has(fld.id)) errs.push(`${at}: duplicate field ${fld.id}`);
        ids.add(fld.id);
        if (!FORM_FIELD_KINDS.includes(fld.kind))
          errs.push(`${at}.${fld.id}: kind ${fld.kind} unknown`);
        for (const l of LANGS)
          if (!isStr(fld.label?.[l])) errs.push(`${at}.${fld.id}: label.${l} missing`);
      }
    }
  }
  return errs;
}

/** Home practice bank for families: short, no-cost activities in any home language, per domain and grade range. */
export function validateHomeActivities(list, tax) {
  const errs = [];
  if (!Array.isArray(list) || list.length < 24)
    errs.push(`home activities: needs at least 24 (has ${list?.length ?? 0})`);
  for (const d of tax.domains)
    for (const [min, max] of [
      [0, 2],
      [3, 5],
      [6, 12],
    ])
      if (
        !(list || []).some((h) => h.domain === d.id && h.grades?.min <= min && h.grades?.max >= max)
      )
        errs.push(`home activities: none for ${d.id} grades ${min}-${max}`);
  for (const h of list || []) {
    const at = `home activity ${h.id}`;
    if (!SLUG.test(h.id || "")) errs.push(`${at}: id must be a slug`);
    if (!tax.domains.some((d) => d.id === h.domain)) errs.push(`${at}: domain unknown`);
    if (!(Number.isInteger(h.minutes) && h.minutes >= 3 && h.minutes <= 30))
      errs.push(`${at}: minutes 3-30`);
    for (const l of LANGS) if (!isStr(h.title?.[l])) errs.push(`${at}: title.${l} missing`);
    if (!bi(h.steps, 2, 5)) errs.push(`${at}: steps needs 2-5 per language`);
  }
  return errs;
}
