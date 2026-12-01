// BCPSS Writing Lab — the overview's "Lessons and skills" card. Data: detail.writing.lessons, generated per unit by
// tools/build-bcpss-activity-lessons.mjs (rules in tools/lib/bcpss-writing-lessons.mjs): the unit's real lesson
// companions the writing draws on, each with its skill (language objective) and the Writing Lab steps that practise it.
import { h, lessonHref, wl } from "./wl-core.js";

/** `list`: the steps this unit shows ({ key, title }), in path order. */
export function lessonsCard(list) {
  const lessons = wl.w.lessons || [];
  if (!lessons.length) return null;
  const titleOf = new Map(list.map((s) => [s.key, s.title]));
  const real = lessons.every((l) => l.sequence);
  return h(
    "section",
    { class: "wl-card", id: "wl-lessons", "aria-labelledby": "wlLessons" },
    h("h2", { id: "wlLessons" }, real ? "Lessons and skills this writing practices" : "Lessons this writing uses"),
    real
      ? h(
          "p",
          { class: "wl-lessons__intro" },
          `Every step practices a skill from one of this unit's ${wl.unit?.unit_title ? `“${wl.unit.unit_title}” ` : ""}lessons. Open a lesson to review it first.`,
        )
      : null,
    h(
      "ol",
      { class: "wl-lessons" },
      ...lessons.map((l) => {
        if (!real) return h("li", null, h("span", { class: "wl-lessons__id" }, l.id), l.title);
        const steps = (l.steps || []).filter((k) => titleOf.has(k)).map((k) => titleOf.get(k));
        return h(
          "li",
          null,
          h("span", { class: "wl-lessons__id", "aria-hidden": "true" }, String(l.sequence)),
          h(
            "div",
            { class: "wl-lessons__body" },
            h(
              "a",
              { class: "wl-lessons__title", href: lessonHref(l.id), target: "_blank", rel: "noopener" },
              `Lesson ${l.sequence} · ${l.title}`,
            ),
            l.skill ? h("span", { class: "wl-lessons__skill" }, `Skill: I can ${l.skill}.`) : null,
            steps.length ? h("span", { class: "wl-lessons__steps" }, `Writing steps: ${steps.join(" · ")}`) : null,
          ),
        );
      }),
    ),
  );
}

/** "Lesson 4" for the step's skill lesson (the overview's path list), or "" when the unit has no lesson map. */
export function stepLessonShort(stepKey) {
  const id = wl.w.step_lessons?.[stepKey];
  const l = id ? (wl.w.lessons || []).find((x) => x.id === id) : null;
  return l?.sequence ? `Lesson ${l.sequence}` : "";
}

/** Top of the overview: the unit lessons this writing builds on, each linked, plus a jump to the skills card. */
export function heroLessons() {
  const lessons = (wl.w.lessons || []).filter((l) => l.sequence);
  if (!lessons.length) return null;
  return h(
    "div",
    { class: "wl-herolessons" },
    h("span", { class: "wl-herolessons__k" }, "Builds on these lessons"),
    h(
      "ul",
      { class: "wl-herolessons__list" },
      ...lessons.map((l) =>
        h(
          "li",
          null,
          h(
            "a",
            { href: lessonHref(l.id), target: "_blank", rel: "noopener" },
            h("b", null, `Lesson ${l.sequence}`),
            ` · ${l.title}`,
          ),
        ),
      ),
    ),
    h("a", { class: "wl-herolessons__more", href: "#wl-lessons" }, "See the skill each step practices ↓"),
  );
}
