// TWR lesson focus: a BCPSS unit set opened for one lesson (/twr/<strategy>/<unitSetId>?lesson=<n>, n from 1 in the
// unit's lesson order) plays only the questions built from that lesson, under that lesson's name. It is the same set
// content (content/twr/units/<unitId>.json), filtered, never new content; progress saves under `<setId>~l<n>` so the
// whole-unit set keeps its own record. Also: the content strip every unit set shows (grade, subject, unit, lesson),
// and ?go=practice|write, which opens a set straight on that step. Pure functions plus HTML; no storage.
import { html, icon } from "../util.js";
import { STRATEGIES } from "./registry.js";

/** Fewer than this many questions from the lesson and the set plays whole, with each question's lesson tag. */
export const MIN_FOCUS_ITEMS = 2;

export const gradeName = (g) => (g === "K" ? "Kindergarten" : `Grade ${g}`);
export const gradeNameEs = (g) => (g === "K" ? "Kínder" : `Grado ${g}`);
export const SUBJECT_ES = {
  ELA: "Lectura y escritura",
  Math: "Matemáticas",
  Science: "Ciencias",
  "Social Studies": "Estudios sociales",
};

const params = (search) =>
  new URLSearchParams(search ?? (typeof location === "undefined" ? "" : location.search));

/** ?lesson=<n> as a 0-based index, or -1. */
export function lessonIndexFromUrl(search) {
  const n = Number(params(search).get("lesson"));
  return Number.isInteger(n) && n >= 1 && n <= 50 ? n - 1 : -1;
}

/** ?go=practice|write as a player step (1 or 2), or null. */
export function goStepFromUrl(search) {
  const go = params(search).get("go");
  return go === "practice" ? 1 : go === "write" ? 2 : null;
}

/** Add query values to a lab href (values that are null or "" are left out). */
export function withQuery(href, extra) {
  const [path, q = ""] = href.split("?");
  const p = new URLSearchParams(q);
  for (const [k, v] of Object.entries(extra))
    if (v !== null && v !== undefined && v !== "") p.set(k, String(v));
  return `${path}?${p}`;
}

/**
 * The set to play for a lesson. Returns { set, lesson, focused }: `focused` when at least MIN_FOCUS_ITEMS questions
 * come from the lesson (the set is then a copy with only those questions and its own id), otherwise the whole set.
 */
export function focusSet(pack, set, index) {
  const lesson = index >= 0 ? pack?.lessons?.[index]?.title || "" : "";
  if (!lesson) return { set, lesson: "", focused: false };
  const items = set.items.filter((it) => it.lesson === lesson);
  if (items.length < MIN_FOCUS_ITEMS) return { set, lesson, focused: false };
  const name = STRATEGIES[set.slug]?.title || [set.title, set.titleEs];
  return {
    set: {
      ...set,
      id: `${set.id}~l${index + 1}`,
      title: `${lesson} · ${name[0]}`,
      titleEs: `${lesson} · ${name[1]}`,
      minutes: Math.max(3, Math.round((set.minutes * items.length) / set.items.length) + 1),
      items,
    },
    lesson,
    focused: true,
  };
}

/** How many questions a lesson has in a set (the unit page shows it on each lesson chip). */
export const lessonItemCount = (set, lesson) =>
  set.items.filter((it) => it.lesson === lesson).length;

/** The strategy after `slug` that practises the same lesson, in the unit's learning order, or null. */
export function nextForLesson(pack, slug, index) {
  const order = pack.lessons?.[index]?.sets || [];
  const at = order.indexOf(slug);
  const nextSlug = at >= 0 ? order[at + 1] : null;
  return nextSlug ? pack.sets.find((s) => s.slug === nextSlug) || null : null;
}

/** The content strip on a unit set: grade and subject, unit, and the lesson (focused) or "whole unit". */
export function contextHTML(I, unit, { lesson, focused, wholeHref }) {
  return html`<div
    class="twr-context"
    aria-label="${I.S("Where this practice comes from", "De dónde viene esta práctica")}"
  >
    <p class="twr-context-path">
      <span class="twr-context-chip is-subject"
        >${I.T(`${gradeName(unit.grade)} ${unit.subject}`, `${gradeNameEs(unit.grade)} · ${SUBJECT_ES[unit.subject] || unit.subject}`)}</span
      >
      <span class="twr-context-chip"
        >${I.T(`Unit ${unit.number}`, `Unidad ${unit.number}`)}:
        <span lang="en">${unit.title}</span></span
      >
      ${
        lesson
          ? html`<span class="twr-context-chip is-lesson"
              >${icon("bookmark")} ${I.T("Lesson", "Lección")}:
              <span lang="en">${lesson}</span></span
            >`
          : html`<span class="twr-context-chip is-lesson"
              >${icon("library")} ${I.T("Whole unit", "Toda la unidad")}</span
            >`
      }
    </p>
    ${
      lesson && !focused
        ? html`<p class="twr-context-note">
            ${I.T("This skill mixes sentences from several lessons. Each question shows the lesson it comes from.", "Esta destreza mezcla oraciones de varias lecciones. Cada pregunta muestra la lección de donde viene.")}
          </p>`
        : ""
    }
    ${
      focused && wholeHref
        ? html`<p class="twr-context-note">
            ${I.T("Only the questions from this lesson.", "Solo las preguntas de esta lección.")}
            <a href="${wholeHref}"
              >${I.T("Practice the whole unit set", "Practicar el conjunto de toda la unidad")}</a
            >
          </p>`
        : ""
    }
  </div>`;
}
