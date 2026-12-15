// Building a map lesson by lesson: each lesson is saved as it is done, so stopping or closing the page loses nothing
// and starting again continues where it stopped. Also coverage counts and the order of lessons.
import { mapLesson } from "./language.js";

export const lessonsOf = (c) => c.units.flatMap((u) => u.lessons.map((lesson) => ({ unit: u, lesson })));
export function findLesson(c, lessonId) {
  const all = lessonsOf(c);
  const i = all.findIndex((x) => x.lesson.id === lessonId);
  return i < 0 ? null : { ...all[i], next: all[i + 1]?.lesson || null, index: i };
}

/**
 * Map the chosen units. save(lessonId, map) stores one row and returns false when it could not be kept on the device.
 * Returns {done, skipped, waiting, failed: [{id, error}], stopped}; `waiting` lessons are not approved yet. A lesson that fails does not stop the others.
 */
export async function buildMap(c, unitIds, { rank, save, signal, onProgress, again = false, make = mapLesson, ready = () => true }) {
  const todo = lessonsOf(c).filter((x) => unitIds.includes(x.unit.id) && !x.lesson.gone);
  const out = { done: 0, skipped: 0, waiting: 0, failed: [], stopped: false };
  for (const [i, { lesson }] of todo.entries()) {
    if (signal?.aborted) {
      out.stopped = true;
      break;
    }
    onProgress?.({ done: i, total: todo.length, lesson });
    if (!ready(lesson)) {
      out.waiting++;
      continue;
    }
    if (lesson.map && !lesson.map.stale && !again) {
      out.skipped++;
      continue;
    }
    try {
      if (save(lesson.id, make(lesson, rank)) === false) throw new Error("not-saved");
      out.done++;
    } catch (err) {
      out.failed.push({ id: lesson.id, error: String(err?.message || "error") });
    }
    await new Promise((r) => setTimeout(r)); // let the page paint and the Stop button work
  }
  if (!out.stopped) onProgress?.({ done: todo.length, total: todo.length, lesson: null });
  return out;
}

/** Per unit: lessons, lessons with a map row, with an activity, with a draft, and gaps. */
export function coverage(c, drafts = []) {
  const drafted = new Set(drafts.filter((d) => d.curriculumId === c.id).map((d) => d.lessonId));
  return c.units.map((u) => {
    const live = u.lessons.filter((l) => !l.gone);
    const mapped = live.filter((l) => l.map);
    return {
      id: u.id,
      title: u.title,
      lessons: live.length,
      mapped: mapped.length,
      matched: mapped.filter((l) => l.map.match?.id).length,
      drafted: mapped.filter((l) => !l.map.match?.id && drafted.has(l.id)).length,
      gaps: mapped.filter((l) => !l.map.match?.id).length,
    };
  });
}

/** Move a lesson (or a unit) one place. False at the end of the list. */
export function move(list, id, step) {
  const i = list.findIndex((x) => x.id === id);
  const j = i + step;
  if (i < 0 || j < 0 || j >= list.length) return false;
  [list[i], list[j]] = [list[j], list[i]];
  return true;
}
