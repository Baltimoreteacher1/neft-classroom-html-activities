// Document Studio model: the section library and the builder that turns a template, a context and the teacher's
// choices into the neutral Document AST (doc-ast.js). Pure. Sections the teacher switched off are never built, so
// nothing from them can reach an export. Family text exists in English and Spanish (doc-strings.js).
import { CALL, H, isoDate, longDate, PB, P } from "./doc-ast.js";
import { AGG_SECTIONS, GROUP_SECTIONS } from "./doc-sections-group.js";
import { KIT_SECTIONS } from "./doc-sections-kit.js";
import { FAMILY_SECTIONS } from "./doc-sections-family.js";
import { REPORT_SECTIONS } from "./doc-sections-report.js";
import { STUDENT_SECTIONS } from "./doc-sections-student.js";
import { ES_REVIEW } from "./doc-strings-report.js";
import { COMMON, FAMILY } from "./doc-strings.js";
import { TEMPLATE_BY_ID } from "./doc-templates.js";

export { contextFrom, MIN_GROUP } from "./doc-ast.js";

/** The section library. A section's title is a string, { en, es } or a function of the family strings. */
export const SECTIONS = Object.freeze({
  ...STUDENT_SECTIONS,
  ...GROUP_SECTIONS,
  ...KIT_SECTIONS,
  ...AGG_SECTIONS,
  ...FAMILY_SECTIONS,
  ...REPORT_SECTIONS,
});

/** Written for a family: the Family family, or a Reports template marked `facing: "family"`. */
const familyFacing = (tpl) => tpl.family === "family" || tpl.facing === "family";

const titleFor = (title, lang) =>
  typeof title === "function"
    ? title(FAMILY[lang])
    : typeof title === "object"
      ? title[lang] || title.en
      : title;

/** A template's sections as the privacy preview lists them: [{ key, id, title, sensitive, opt }]. */
export function sectionsOf(tpl, lang = "en") {
  return tpl.sections.map((ref) => {
    const { id, key, title, ...opt } = typeof ref === "string" ? { id: ref } : ref;
    return {
      id,
      key: key || id,
      title: titleFor(title || SECTIONS[id].title, lang),
      sensitive: tpl.off.includes(key || id),
      opt,
    };
  });
}
/** Every section on except the sensitive ones: { key: boolean }. */
export const defaultSelection = (tpl) =>
  Object.fromEntries(sectionsOf(tpl).map((s) => [s.key, !s.sensitive]));

function header(tpl, ctx, lg) {
  const C = COMMON[lg];
  const title = tpl.title[lg] || tpl.title.en;
  const n = ctx.students.length;
  const subject = ctx.student
    ? `${C.student}: ${ctx.student.name}`
    : `${C.group}: ${ctx.groupName}${tpl.aggregate ? (n >= 10 ? ` (${n} students)` : "") : ` (${n} student${n === 1 ? "" : "s"})`}`;
  const conf = tpl.aggregate
    ? COMMON.en.confAggregate
    : familyFacing(tpl)
      ? C.confFamily
      : C.confStaff;
  return [
    H(
      ctx.student
        ? `${title}: ${ctx.student.name}`
        : tpl.aggregate
          ? title
          : `${title}: ${ctx.groupName}`,
      1,
    ),
    P(`${subject}. ${C.prepared} ${longDate(ctx.today, lg)}.`),
    P(conf, { note: true }),
    P(C.planning, { note: true }),
    ctx.mode === "demo" ? CALL(C.demo) : null,
    ...tpl.process.map((k) =>
      CALL(
        k === "process"
          ? COMMON.en.process
          : "A language score cannot show a disability. This document does not suggest or record any disability or IEP status. Enter accommodations only when they are documented.",
        "warn",
      ),
    ),
  ].filter(Boolean);
}

/**
 * Template + context + choices -> Document AST.
 * `selection` maps section key -> boolean (default: defaultSelection); `edits` maps field id -> teacher text.
 */
export function buildDocument(tpl, ctx, { selection = {}, edits = {}, lang } = {}) {
  const want = lang || ctx.lang || tpl.langs[0];
  if (tpl.subject === "student" && !ctx.student)
    throw new Error(`${tpl.title.en} needs one student.`);
  if (tpl.subject !== "student" && !ctx.students.length)
    throw new Error(`${tpl.title.en} needs at least one student.`);
  const langs = want === "both" ? ["en", "es"] : [want];
  const sel = { ...defaultSelection(tpl), ...selection };
  const blocks = [];
  const included = [];
  langs.forEach((lg, i) => {
    const sub = { ...ctx, lang: lg, fam: familyFacing(tpl) };
    const part = header(tpl, sub, lg);
    for (const s of sectionsOf(tpl, lg)) {
      if (sel[s.key] === false) continue;
      included.push(s.key);
      part.push({ ...H(s.title, 2), section: s.key });
      for (const b of SECTIONS[s.id].build(sub, s.opt)) {
        const block = { ...b, section: s.key };
        if (b.type === "field") {
          block.id = `${lg}:${s.key}.${b.id}`;
          block.text = edits[block.id] ?? b.text;
        }
        part.push(block);
      }
    }
    if (want === "both") part.forEach((b) => (b.lang = lg));
    if (i) blocks.push(PB());
    blocks.push(...part);
  });
  const C = COMMON[langs[0]];
  return {
    meta: {
      title: blocks[0].text,
      templateId: tpl.id,
      family: tpl.family,
      lang: langs[0],
      bilingual: want === "both",
      generated: isoDate(ctx.today),
      confidential: [
        ...new Set(
          langs.map((lg) =>
            tpl.aggregate
              ? COMMON.en.confAggregate
              : familyFacing(tpl)
                ? COMMON[lg].confFamily
                : COMMON[lg].confStaff,
          ),
        ),
      ].join(" "),
      planning: langs.map((lg) => COMMON[lg].planning).join(" "),
      page: want === "both" ? "Page / Página" : C.page,
      of: want === "both" ? "of / de" : C.of,
      sections: [...new Set(included)],
      subject: ctx.student ? "student" : "group",
      demo: ctx.mode === "demo",
      ...(langs.includes("es") ? { esReview: ES_REVIEW } : {}),
    },
    blocks,
  };
}

export const templateOf = (id) => TEMPLATE_BY_ID[id];
