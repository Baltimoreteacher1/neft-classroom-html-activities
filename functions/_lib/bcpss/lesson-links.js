// Activity-to-lesson links: which lesson companion(s) each Language Studio activity belongs to, which activities each
// lesson practises, and (Grade 6 math) the Reveal Math lessons that teach the same words.
// Data is generated per unit by tools/build-bcpss-activity-lessons.mjs into db/seeds/bcpss/v2/lesson-links/.

import { LESSON_LINK_LOADERS } from "../../../db/seeds/bcpss/v2/index.mjs";

export async function loadLessonLinks(unitId) {
  const load = LESSON_LINK_LOADERS[unitId];
  return load ? (await load()).default : null;
}

/** A copy of the studio whose activities each carry `lessons: [{ id, sequence, title, how, terms? }]`. */
export function withLessonLinks(studio, links) {
  if (!studio || !links) return studio;
  return {
    ...studio,
    activities: studio.activities.map((a, i) => ({
      ...a,
      lessons: links.activities[i]?.lessons ?? [],
    })),
  };
}

/** The reverse links for one lesson: `studio_activities` it practises and the `reveal` lessons that match it. */
export function lessonLinkFields(links, lessonId) {
  const row = links?.lessons.find((l) => l.id === lessonId);
  return { studio_activities: row?.activities ?? [], reveal: row?.reveal ?? [] };
}

const WRITING_LISTS = ["bbs", "expand", "appositives", "subordinate"];

/**
 * Writing Lab: a copy of the unit's writing whose `lessons` are the real lesson companions it draws on
 * ([{ id, sequence, title, skill, steps }], from tools/lib/bcpss-writing-lessons.mjs) and whose items name a lesson id
 * instead of the authored focus letter. `step_lessons` maps each step to the lesson that teaches its skill; the authored
 * focus list stays as `focus`. Writing without generated links is returned unchanged.
 */
export function withWritingLessons(writing, links) {
  const map = links?.writing;
  if (!writing || !map?.lessons?.length) return writing;
  const at = (list, i, fallback) => map.items[list]?.[i] ?? fallback;
  const out = {
    ...writing,
    focus: writing.lessons,
    lessons: map.lessons,
    step_lessons: map.steps,
  };
  if (writing.source)
    out.source = { ...writing.source, lesson: map.items.source ?? writing.source.lesson };
  for (const list of WRITING_LISTS)
    if (Array.isArray(writing[list]))
      out[list] = writing[list].map((x, i) => ({ ...x, lesson: at(list, i, x.lesson) }));
  if (Array.isArray(writing.spo?.details))
    out.spo = {
      ...writing.spo,
      details: writing.spo.details.map((d, i) => ({ ...d, lesson: at("details", i, d.lesson) })),
    };
  if (writing.counter && map.items.counter)
    out.counter = { ...writing.counter, lesson: map.items.counter };
  return out;
}
