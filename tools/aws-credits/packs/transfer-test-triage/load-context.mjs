/**
 * Everything the transfer test needs for one activity: the queue row, the activity's full payload,
 * and the linked lesson companions. Reads the same loaders the queue generator uses
 * (tools/generate-bcpss-activity-specificity-audit.mjs), so row N here is row N of the queue.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BCPSS_UNITS } from "../../../../data/bcpss-curriculum-seed.mjs";
import { loadLessonLinks } from "../../../../functions/_lib/bcpss/lesson-links.js";
import { loadLessons } from "../../../../functions/_lib/bcpss/lessons.js";
import { loadStudio } from "../../../../functions/_lib/bcpss/studio.js";
import { parseCsv } from "../lib/csv.mjs";

export const QUEUE_CSV =
  "docs/language-page/bcpss-activity-specificity-review-queue-2026-11-30.csv";
export const MAX_LESSONS_SHOWN = 10;
const MAX_ACTIVITY_CHARS = 6000;

export function readQueue(root) {
  const text = readFileSync(join(root, QUEUE_CSV), "utf8");
  const header = /^[^\n]*/
    .exec(text)[0]
    .split(",")
    .map((h) => h.replace(/^"|"$/g, ""));
  return { header, rows: parseCsv(text) };
}

/** A lesson companion reduced to what lets a reviewer see what is specific to it. */
export function lessonDigest(lesson, link) {
  const arc = (lesson.arc || []).map((a) =>
    `${a.step}: ${a.activity?.kind || ""} "${a.activity?.title || ""}" ${a.activity?.mission || ""}`.trim(),
  );
  return {
    id: lesson.id,
    relationship: `${link.how || "unspecified"}${link.terms?.length ? ` (shared terms: ${link.terms.join(", ")})` : ""}`,
    title: lesson.title,
    content_objective: lesson.content_objective,
    language_objective: {
      function: lesson.language_objective?.function,
      sentence_level_3_4: lesson.language_objective?.by_level?.l3_4,
    },
    standards: lesson.standards,
    vocabulary: (lesson.vocab || []).map((v) => v.term),
    mentor_sentence: lesson.mentor_sentence?.text,
    lesson_activities: arc,
  };
}

/** Map "unitId#activityNumber" -> { unit, activity, lessons: [digest...], omittedLessons } */
export async function loadContexts(units = BCPSS_UNITS) {
  const out = new Map();
  for (const unit of units) {
    const [studio, set, links] = await Promise.all([
      loadStudio(unit.id),
      loadLessons(unit.id),
      loadLessonLinks(unit.id),
    ]);
    if (!studio || !set || !links) continue;
    const byId = new Map(set.lessons.map((l) => [l.id, l]));
    studio.activities.forEach((activity, i) => {
      const mapped = links.activities[i]?.lessons || [];
      const ordered = [...mapped].sort(
        (a, b) => (a.how === "uses" ? 0 : 1) - (b.how === "uses" ? 0 : 1),
      );
      const shown = ordered.filter((m) => byId.has(m.id)).slice(0, MAX_LESSONS_SHOWN);
      out.set(`${unit.id}#${i + 1}`, {
        unit,
        activity,
        lessons: shown.map((m) => lessonDigest(byId.get(m.id), m)),
        omittedLessons: Math.max(0, mapped.length - shown.length),
        essentialQuestion: studio.essential_question,
      });
    });
  }
  return out;
}

export const activityJson = (a) => {
  const s = JSON.stringify(a, null, 1);
  return s.length > MAX_ACTIVITY_CHARS ? `${s.slice(0, MAX_ACTIVITY_CHARS)}\n...[truncated]` : s;
};
