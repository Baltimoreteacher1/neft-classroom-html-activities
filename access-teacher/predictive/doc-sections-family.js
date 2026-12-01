// Family-facing sections of the Document Studio section library. English and Spanish; see doc-strings.js.
import {
  absUrl,
  addDays,
  CALL,
  clip,
  FIELD,
  H,
  isNum,
  isoDate,
  latestOf,
  longDate,
  officialRecs,
  OL,
  P,
  PB,
  recLabel,
  TBL,
  UL,
  verifiedView,
} from "./doc-ast.js";
import { AGG_SECTIONS, bandOfGroup, focusOfGroup, GROUP_SECTIONS } from "./doc-sections-group.js";
import {
  COMMON,
  DOMAIN_NAME,
  domainLabel,
  FAMILY,
  LEVEL_TEXT,
  levelText,
  TERMS,
} from "./doc-strings.js";
import { comparableSteps, domainProfile, guidanceFor, levelName } from "./interpret.js";
import { findingsFor, hrefOf, RESOURCES, titleOf } from "./planner.js";
import { activitiesFor, bandForGrade, practicePlan } from "./practice.js";
import {
  ASSESSMENTS,
  COMPOSITE_INFO,
  COMPOSITES,
  DOMAINS,
  levelComparable,
  LEVEL_WORDS,
  SCALE_WORDS,
  SOURCES,
  whyNotComparable,
} from "./rules.js";
import { TEMPLATE_BY_ID } from "./doc-templates.js";

const profileOf = (ctx) => {
  const rec = latestOf(ctx.student);
  return { rec, prof: rec ? domainProfile(rec) : null };
};
export const FAMILY_SECTIONS = {
  familyExplain: {
    title: (F) => F.aboutTitle,
    build: (ctx) => [
      P(FAMILY[ctx.lang].intro),
      P(FAMILY[ctx.lang].context),
      P(FAMILY[ctx.lang].note, { note: true }),
    ],
  },
  familyLevels: {
    title: (F) => F.levelsTitle,
    build(ctx) {
      const F = FAMILY[ctx.lang];
      const { rec } = profileOf(ctx);
      const rows = rec
        ? [
            ...DOMAINS.map((d) => [domainLabel(d, ctx.lang), rec.domains[d].level]),
            [TERMS.Overall[ctx.lang], rec.composites.Overall.level],
          ].filter(([, lv]) => isNum(lv))
        : [];
      if (!rows.length) return [P(F.levelsNone)];
      return [
        TBL(
          F.levelsCaption,
          [F.colSkill, F.colLevel, F.colMeaning],
          rows.map(([label, lv]) => [
            label,
            `${lv.toFixed(1)} (${levelText(lv, ctx.lang)[0]})`,
            levelText(lv, ctx.lang)[1],
          ]),
        ),
      ];
    },
  },
  familyStrengths: {
    title: (F) => F.strengthsTitle,
    build(ctx) {
      const F = FAMILY[ctx.lang];
      const { prof } = profileOf(ctx);
      return [
        P(
          prof?.strength && prof.gap > 0
            ? F.strong(DOMAIN_NAME[ctx.lang][prof.strength])
            : F.strongFallback,
        ),
        FIELD("add", F.strengthField, ""),
      ];
    },
  },
  familyNext: {
    title: (F) => F.nextTitle,
    build(ctx) {
      const F = FAMILY[ctx.lang];
      const { prof } = profileOf(ctx);
      const goal = (ctx.state.goals[ctx.student?.id] || []).at(-1);
      return [
        P(prof?.need && prof.gap > 0 ? F.next(DOMAIN_NAME[ctx.lang][prof.need]) : F.nextFallback),
        FIELD("goal", F.goal, ctx.lang === "en" ? clip(goal?.student, 200) : ""),
        FIELD("add", F.nextField, ""),
      ];
    },
  },
  homeActivities: {
    title: (F) => F.homeTitle,
    build(ctx) {
      const F = FAMILY[ctx.lang];
      const { prof } = profileOf(ctx);
      const dom = prof?.need && prof.gap > 0 ? F.domainIdea[prof.need] : null;
      return [UL([...F.ideas, ...(dom ? [dom] : []), ...F.moreIdeas.slice(0, 2)])];
    },
  },
  practiceLinks: {
    title: (F) => F.practiceTitle,
    build(ctx) {
      const F = FAMILY[ctx.lang];
      const { rec } = profileOf(ctx);
      const plan = rec ? practicePlan(rec, { max: 1 }) : [];
      const items = plan.map((p) => ({
        text:
          p.domain === "Vocabulary"
            ? F.practiceVocab
            : F.practiceLine(DOMAIN_NAME[ctx.lang][p.domain]),
        href: absUrl(ctx, p.activities[0].href),
      }));
      if (!items.length)
        items.push({
          text: F.practiceVocab,
          href: absUrl(ctx, hrefOf("vocabulary") || "/access-practice-lab/"),
        });
      return [P(F.optionalPracticeIntro), UL(items)];
    },
  },
  familyMessage: {
    title: { en: "Message from your child's teacher", es: "Mensaje del maestro o la maestra" },
    build: (ctx) => [FIELD("message", FAMILY[ctx.lang].messageLabel, FAMILY[ctx.lang].messageText)],
  },
  familyGlossary: {
    title: (F) => F.glossaryTitle,
    build: (ctx) => [
      TBL(
        FAMILY[ctx.lang].glossaryTitle,
        [FAMILY[ctx.lang].colTerm, FAMILY[ctx.lang].colDefinition],
        FAMILY[ctx.lang].glossary,
      ),
    ],
  },
  conferenceSummary: {
    title: (F) => F.confTitle,
    build: (ctx) =>
      FAMILY[ctx.lang].confFields.map(([label, text], i) => FIELD(`c${i}`, label, text)),
  },
};

