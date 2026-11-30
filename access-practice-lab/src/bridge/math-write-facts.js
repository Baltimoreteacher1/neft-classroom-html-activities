// Math -> Writing handoff: the FACTS a writer works from, regenerated from the lab's own content. A handoff (math-write.js) names a
// skill and a seeded problem; this module rebuilds the problem, the representation, 3-6 vocabulary terms, the authored error case
// and the investigation, and re-checks the learner's answer with the Studio's own answer rules. Nothing here comes from the link
// except ids and the short answer, which is only ever shown as text. Pure functions take loaded content; load*() fetch it.
import { generate } from "../mls/families.js";
import { textLevelOf } from "../mls/lang.js";
import { REPRESENTATION } from "./math-write-links.js";

export { GRAPH_KINDS, REPRESENTATION, movesFor } from "./math-write-links.js";

const BAND_OF_SUPPORT = { more: "1-2", standard: "3-4", extension: "5-6" };
const plain = (s) =>
  String(s ?? "")
    .replace(/<[^>]*>/g, "")
    .trim();

/** A typed answer, re-checked here. `checked` is "correct" or "not-yet"; the right answer itself is never added. */
const answerFact = (h, ok) =>
  h.answer ? { text: h.answer, checked: ok ? "correct" : "not-yet" } : null;

/**
 * Facts for a Math Literacy Studio problem. `skill` is a merged skill (src/mls/content.js), `checkTyped` the Studio's answer check
 * (src/mls/engines-b.js). The problem text uses the reading level of the learner's support band.
 */
export function factsFromMls(skill, h, checkTyped) {
  const p = generate(skill.familyId, skill.params, {
    seed: h.seed,
    level: h.level,
    ctx: h.ctx || skill.contexts?.[0] || "store",
  });
  const tl = textLevelOf(BAND_OF_SUPPORT[h.support]);
  const kind = p.visual?.kind;
  const ec = (skill.misconceptions || []).find((m) => m.errorCase?.steps?.length)?.errorCase;
  const vocab = (skill.vocab || [])
    .slice(0, 6)
    .map((v) => ({ term: v.term, def: v.def, es: v.cognateEs || "" }));
  return {
    src: "mls",
    title: skill.title,
    grade: skill.grade,
    stem: { en: plain(p.stem?.[tl] || p.stem?.standard), es: "" },
    ask: { en: plain(p.ask?.[tl] || p.ask?.standard), es: "" },
    answer: answerFact(h, h.answer && checkTyped(p, h.answer)),
    representation: kind && REPRESENTATION[kind] ? { kind, label: REPRESENTATION[kind] } : null,
    visual: p.visual || null,
    vocab,
    errorCase: ec ? { story: plain(ec.story), steps: ec.steps.map(plain) } : null,
    investigation:
      h.from === "learn:modeling-workshop" && skill.modeling
        ? {
            title: [plain(skill.modeling.title || skill.title), ""],
            hook: [plain(skill.modeling.scenario), ""],
            predict: ["", ""],
          }
        : null,
    numbers: [
      ...new Set(
        `${p.stem?.standard || ""} ${p.ask?.standard || ""}`.match(/\d+(?:[.,/]\d+)?/g) || [],
      ),
    ].slice(0, 4),
  };
}

/**
 * Facts for a Fluency Lab item. `deps` = { sourceSkill, practiceProblem, validateAnswer, questionEs, languageProfile,
 * investigationFor } so this stays pure and testable. The item seed is the set seed plus the item index (fluency-player.js).
 */
export function factsFromFluency(h, deps) {
  const skill = deps.sourceSkill(h.grade, h.skill);
  if (!skill) return null;
  const item = deps.practiceProblem(skill, (h.seed + h.item) >>> 0, h.level);
  const kind = item.model?.type;
  const terms = (deps.languageProfile(skill).terms || []).filter(Boolean).slice(0, 6);
  const inv = h.from === "investigate" ? deps.investigationFor(h.grade, h.skill) : null;
  const pick = (t) => [plain(t?.en), plain(t?.es)];
  return {
    src: "fluency",
    title: plain(skill.title || h.skill),
    grade: h.grade,
    stem: { en: "", es: "" },
    ask: inv
      ? { en: plain(inv.predict?.prompt?.en), es: plain(inv.predict?.prompt?.es) }
      : { en: plain(item.question), es: plain(deps.questionEs(item) || "") },
    answer: inv ? null : answerFact(h, h.answer && deps.validateAnswer(h.answer, item)),
    representation: kind && REPRESENTATION[kind] ? { kind, label: REPRESENTATION[kind] } : null,
    visual: null,
    vocab: terms.map((t) => ({ term: plain(t.en), def: plain(t.defEn), es: plain(t.es) })),
    errorCase: null,
    investigation: inv
      ? {
          title: pick(inv.title),
          hook: pick(inv.settings?.[0]?.hook),
          predict: pick(inv.predict?.prompt),
        }
      : null,
    numbers: [...new Set(plain(item.question).match(/\d+(?:[.,/]\d+)?/g) || [])].slice(0, 4),
  };
}

/** Load and build facts in the browser. Returns null when the skill or problem no longer exists. */
export async function loadFacts(h) {
  try {
    if (h.src === "mls") {
      const [{ loadSkill }, { checkTyped }] = await Promise.all([
        import("../mls/content.js"),
        import("../mls/engines-b.js"),
      ]);
      const skill = await loadSkill(h.skill);
      return skill ? factsFromMls(skill, h, checkTyped) : null;
    }
    const [fp, qes, lt, reg] = await Promise.all([
      import("../mls/fluency-problems.js"),
      import("../../../math/fluency-lab/question-es.js"),
      import("../../../math/fluency-lab/language-terms.js"),
      import("../../../math/fluency-lab/investigations/registry.js"),
    ]);
    return factsFromFluency(h, {
      sourceSkill: fp.sourceSkill,
      practiceProblem: fp.practiceProblem,
      validateAnswer: (answer, item) => fp.validateAnswer(answer, item),
      questionEs: qes.questionEs,
      languageProfile: lt.languageProfile,
      investigationFor: reg.investigationFor,
    });
  } catch (e) {
    console.error("[math-write] facts could not load", e);
    return null;
  }
}
