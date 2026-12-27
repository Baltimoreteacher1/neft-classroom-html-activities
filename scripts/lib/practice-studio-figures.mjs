/**
 * Pictures for Practice Studio questions, taken from the lesson page (data/math-studio/visuals/<id>.json).
 *
 * The lesson page and the studio ask some of the same questions. Where the lesson page already draws the givens of a
 * question, the studio shows that same picture under the same question instead of words alone. A question is matched by
 * its wording, its choices and its answer (sameQuestion), never by position, and a question that has its own picture
 * keeps it. The pictures show a question's givens and never its answer (rule in math-studio-visuals.mjs).
 */
import { sameQuestion } from "./math-studio-overlap.mjs";
import { buildRegistry } from "./math-studio-registry.mjs";
import { figureHtml, loadVisuals } from "./math-studio-visuals.mjs";

/** @type {Map<string, any> | undefined} */
let lessons;

/** The lesson's questions that have a drawn picture, with the picture's markup. */
function pictured(/** @type {string} */ id) {
  lessons ||= new Map(buildRegistry().lessons.map((/** @type {any} */ l) => [l.id, l]));
  const lesson = lessons.get(id);
  const items = loadVisuals(id).items || {};
  if (!lesson || !Object.keys(items).length) return [];
  return [
    ...lesson.practice.regular,
    ...lesson.practice.challenge,
    ...(lesson.reflect.checks || []),
  ]
    .filter((q) => items[q.id]?.figure)
    .map((q) => ({ q, fig: figureHtml(items[q.id].figure) }));
}

/** `sections` with `fig` added to each written question the lesson page draws. */
export function withLessonFigures(/** @type {string} */ id, /** @type {any[]} */ sections) {
  const drawn = pictured(id);
  if (!drawn.length) return sections;
  return sections.map((sec) => ({
    ...sec,
    items: sec.items.map((/** @type {any} */ it) => {
      if (it.viz || it.fig || !["mc", "num", "err"].includes(it.k)) return it;
      const hit = drawn.find((d) => sameQuestion(d.q, it));
      return hit ? { ...it, fig: hit.fig } : it;
    }),
  }));
}
