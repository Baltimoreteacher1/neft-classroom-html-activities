// BCPSS lesson companions: lazy loader + computed language_demand_score.
// Data: curriculum-map.mjs (the real lesson sequence), lesson-content/<unitId>.mjs (written records) and
// lessons-authored/<unitId>.mjs (hand-written lessons), all in db/seeds/bcpss/v2.

import { BCPSS_UNITS } from "../../../data/bcpss-curriculum-seed.mjs";
import { CURRICULUM_MAP } from "../../../db/seeds/bcpss/v2/curriculum-map.mjs";
import { CONTENT_LOADERS } from "../../../db/seeds/bcpss/v2/lesson-content.mjs";
import { helperCard } from "../../../db/seeds/bcpss/v2/lesson-helper-words.mjs";
import { AUTHORED_LOADERS } from "../../../db/seeds/bcpss/v2/lessons-authored.mjs";
import { coreLessonLabel, generateLessons } from "./lesson-generator.js";
import { loadStudio } from "./studio.js";

const KLU_WEIGHT = { Narrate: 0.3, Inform: 0.5, Explain: 0.7, Argue: 0.9 };
const OUTPUT_WEIGHT = { speak_and_record: 0.5, write_scaffold: 0.8, paragraph_builder: 0.9 };

/** 0-1 score from KLU complexity, new Tier 2/3 terms, text length and output demand. */
export function languageDemandScore(lesson) {
  const klu = KLU_WEIGHT[lesson.language_objective?.klu] ?? 0.5;
  const fresh = (lesson.vocab || []).filter((v) => v.new_or_review === "new");
  const terms = Math.min(1, fresh.reduce((n, v) => n + (v.tier === 3 ? 1 : 0.5), 0) / 4);
  const text = Math.min(1, String(lesson.mentor_sentence?.text || "").split(/\s+/).length / 25);
  const produce = lesson.arc?.find((s) => s.step === "produce")?.activity?.kind;
  const output = OUTPUT_WEIGHT[produce] ?? 0.5;
  return Math.round((0.3 * klu + 0.3 * terms + 0.2 * text + 0.2 * output) * 100) / 100;
}

const withScore = (lesson) => ({ ...lesson, language_demand_score: languageDemandScore(lesson) });

const UNIT_BY_ID = new Map(BCPSS_UNITS.map((u) => [u.id, u]));

/** The unit's written lesson records, one per curriculum row (null where a hand-written lesson fills the row). */
async function lessonRecords(unitId) {
  const load = CONTENT_LOADERS[unitId];
  return load ? (await load()).default : null;
}

/**
 * One language lesson per row of the unit's curriculum map, in curriculum order. Hand-written lessons win; every other
 * lesson is built from its record. A partial authored set keeps the unit's draft label: a few written lessons do not
 * promote the rest. Every lesson, hand-written or built, takes its curriculum reference from the map.
 */
export async function loadLessons(unitId) {
  const unit = UNIT_BY_ID.get(unitId);
  const map = CURRICULUM_MAP[unitId];
  const studio = unit && map ? await loadStudio(unitId) : null;
  if (!studio) return null;
  const authored = AUTHORED_LOADERS[unitId];
  const set = authored ? (await authored()).default : null;
  const written = new Map(
    (set?.lessons || []).map((lesson) => [
      lesson.id,
      {
        ...lesson,
        vocab: lesson.vocab.map((v) => {
          const card = helperCard(unitId, v.term);
          return card ? { ...v, card } : v;
        }),
      },
    ]),
  );
  const records = await lessonRecords(unitId);
  const built = records ? generateLessons({ unit, studio, map, records }) : [];
  // A built lesson starts each word of its own at tier 3. A word the unit's cards or a hand-written lesson already teach
  // keeps the tier its authors chose, so one term never carries two tiers in a unit.
  const taught = new Map(
    [...studio.vocab, ...[...written.values()].flatMap((l) => l.vocab)].map((v) => [
      v.term.toLowerCase(),
      v.tier,
    ]),
  );
  const withTaughtTiers = (lesson) =>
    lesson && {
      ...lesson,
      vocab: lesson.vocab.map((v) =>
        v.card && taught.has(v.term.toLowerCase())
          ? { ...v, tier: taught.get(v.term.toLowerCase()) }
          : v,
      ),
    };
  const lessons = map.lessons.map((row, i) => {
    const id = `${unitId}-l${String(i + 1).padStart(2, "0")}`;
    const lesson = written.get(id) || withTaughtTiers(built[i]);
    if (!lesson) throw new Error(`${id}: no lesson for ${coreLessonLabel(map, row)}`);
    return withScore({
      ...lesson,
      core_lesson_ref: { label: coreLessonLabel(map, row), source: "curriculum_map" },
    });
  });
  return {
    version: 1,
    unit_id: unitId,
    source: set && !set.partial ? set.source : "draft_standards_based",
    lessons,
  };
}

const LESSON_ID = /^(g(?:k|[1-8])-(?:ela|math|sci|ss)-u\d+)-l\d{2}$/;

export const unitIdOfLesson = (lessonId) => LESSON_ID.exec(lessonId)?.[1] || null;

export async function loadLesson(lessonId) {
  const unitId = unitIdOfLesson(lessonId);
  if (!unitId) return null;
  const set = await loadLessons(unitId);
  return set?.lessons.find((l) => l.id === lessonId) || null;
}

/** Lightweight rows for the timeline (no activity payloads). */
export function summarize(lesson) {
  return {
    id: lesson.id,
    sequence: lesson.sequence,
    title: lesson.title,
    core_lesson: lesson.core_lesson_ref?.label || "",
    source: lesson.source,
    klu: lesson.language_objective.klu,
    function: lesson.language_objective.function,
    vocab: lesson.vocab.map((v) => v.term),
    steps: lesson.arc.map(({ activity: a }) => ({
      title: a.title,
      domain: a.domain,
      mission: a.mission,
      minutes: a.minutes,
    })),
    minutes: lesson.teacher_card.minutes,
    language_demand_score: lesson.language_demand_score,
    review: lesson.review,
  };
}
