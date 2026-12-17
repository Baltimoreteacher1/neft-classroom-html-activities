// Language Studio Player — lessons: the timeline on a unit's page and the lesson page itself
// (`?unit=<id>&lesson=<lessonId>`, add `&view=student` for the student view, `&track=newcomer` for the newcomer path).
import { bigQuestion, collectLesson, collectionPanel, packList } from "./studio-word-collection.js";
import { lessonProvenance } from "../../shared/bcpss-provenance.js";
import { revealText } from "../../shared/bcpss-reveal.js";
import { openExportDialog } from "../export-bar.js";
import { chipEl, primeLive, refreshChips } from "../provenance-live.js";
import { LEVEL_INFO, announce, copyText, h, reducedMotion } from "./studio-core.js";
import { icon } from "./studio-icons.js";
import { renderTeacherCard } from "./studio-lesson-card.js";
import { practiceSection, revealSection } from "./studio-lesson-links.js";
import { modulePanel, weekChip, weekNote } from "./studio-module.js";
import {
  DRAFT_SOURCE,
  DRAFT_TEXT,
  demandLevel,
  goLesson,
  lessonHref,
  lessonRoute,
  loadLessonById,
  loadUnitLessons,
  replaceLessonUrl,
  studentUrl,
  unitHref,
} from "./studio-lesson-data.js";
import { createStepper } from "./studio-lesson-steps.js";

export { lessonKeep, lessonRoute } from "./studio-lesson-data.js";

const DEMAND = { low: ["Low", 1], medium: ["Medium", 2], high: ["High", 3] };
const LEVEL_TOGGLE = [
  ["l1_2", "L1–2"],
  ["l3_4", "L3–4"],
  ["l5_6", "L5–6"],
];
const NS = "http://www.w3.org/2000/svg";

// ---------- shared bits ----------
/** Language-demand badge: a text label plus a 1/2/3-bar shape, never color alone. */
export function demandBadge(score) {
  const level = demandLevel(score);
  const [label, bars] = DEMAND[level];
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 18 14");
  svg.setAttribute("class", "sl-bars");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  [0, 1, 2].forEach((i) => {
    const bar = document.createElementNS(NS, "rect");
    bar.setAttribute("x", String(i * 6.5));
    bar.setAttribute("y", String(10 - i * 4));
    bar.setAttribute("width", "5");
    bar.setAttribute("height", String(4 + i * 4));
    bar.setAttribute("rx", "1");
    bar.setAttribute("class", i < bars ? "is-on" : "is-off");
    svg.append(bar);
  });
  return h(
    "span",
    { class: `sl-chip sl-demand`, "data-level": level },
    svg,
    `Language demand: ${label}`,
  );
}
const draftChip = () => h("span", { class: "sl-chip sl-draft" }, DRAFT_TEXT);
const minutesChip = (min) => h("span", { class: "sl-chip" }, icon("clock", 14), `${min} min`);
const kluChip = (klu) => h("span", { class: "sl-chip sl-klu" }, klu);

function failCard(title, text, retry, back) {
  return h(
    "div",
    { class: "st-fail st-card sl-fail", role: "alert" },
    h("h2", null, title),
    h("p", { class: "st-run__mission" }, text),
    h(
      "p",
      { class: "sl-fail__actions" },
      retry
        ? h(
            "button",
            { type: "button", class: "st-btn st-btn--primary", onclick: retry },
            "Try again",
          )
        : null,
      back,
    ),
  );
}
const offlineText = () =>
  window.navigator.onLine === false
    ? "You seem to be offline. Reconnect and try again."
    : "Check your connection and try again.";

// ---------- timeline on the unit page ----------
function navClick(fn) {
  return (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    fn();
  };
}

/** One lesson card on the unit timeline. Exported so the badge and Reveal gates render the real card. */
export function timelineItem(app, l) {
  const reveal = revealText(l.reveal);
  return h(
    "li",
    { class: "sl-tl__item" },
    h("span", { class: "sl-tl__num", "aria-hidden": "true" }, String(l.sequence)),
    h(
      "div",
      { class: "sl-tl__body" },
      h(
        "h3",
        null,
        h(
          "a",
          {
            class: "sl-tl__link",
            href: lessonHref(app, { lesson: l.id }),
            onclick: navClick(() => goLesson(app, { lesson: l.id })),
          },
          `Lesson ${l.sequence}: ${l.title}`,
        ),
      ),
      h(
        "p",
        { class: "sl-chips" },
        minutesChip(l.minutes),
        kluChip(l.klu),
        demandBadge(l.language_demand_score),
        weekChip(l.module_week),
        chipEl(lessonProvenance(l), { unitId: app.unitId, blockId: l.id }),
        l.source === DRAFT_SOURCE ? draftChip() : null,
      ),
      l.core_lesson ? h("p", { class: "sl-core" }, h("b", null, "Goes with: "), l.core_lesson) : null,
      h("p", { class: "sl-tl__goal" }, `Language goal: ${l.function}.`),
      reveal ? h("p", { class: "prov-reveal", "data-reveal": "1" }, reveal) : null,
      l.vocab?.length
        ? h("p", { class: "sl-tl__vocab" }, h("b", null, "Words: "), l.vocab.join(", "))
        : null,
    ),
  );
}

/** "Lessons" section for the unit home. Removes itself when the unit has no lessons. */
export function lessonsSection(app) {
  const body = h(
    "div",
    { class: "sl-tl-host" },
    h("p", { class: "sh-sub", role: "status" }, "Loading lessons…"),
  );
  const section = h(
    "section",
    { class: "sh-section sl-section", id: "lessons", "aria-labelledby": "slLessonsH" },
    h(
      "div",
      { class: "sh-sechead" },
      h("p", { class: "sh-eyebrow" }, "Lessons"),
      h("h2", { id: "slLessonsH" }, "Lessons in this unit"),
      h(
        "p",
        { class: "sh-sub" },
        "Teach in order, or open any lesson. Each one has a teacher card and six short steps.",
      ),
    ),
    body,
  );
  const load = async () => {
    body.replaceChildren(h("p", { class: "sh-sub", role: "status" }, "Loading lessons…"));
    try {
      const data = await loadUnitLessons(app.unitId);
      if (!data?.lessons?.length) return section.remove();
      // replaceChildren(null) writes the text "null", so absent parts are filtered out.
      body.replaceChildren(
        ...[
          modulePanel(data.module),
          data.lessons.some((l) => l.source === DRAFT_SOURCE)
            ? h("p", { class: "sl-chips" }, draftChip())
            : null,
          h(
            "ol",
            { class: "sl-tl" },
            data.lessons.map((l) => timelineItem(app, l)),
          ),
        ].filter(Boolean),
      );
      primeLive(app.unitId).then(() => refreshChips(section, app.unitId));
    } catch (err) {
      console.warn("[studio] lessons failed", err);
      body.replaceChildren(failCard("Lessons did not load", offlineText(), load, null));
    }
  };
  load();
  return section;
}

// ---------- lesson page ----------
function levelToggle(app, route, lesson) {
  const pick = (level) => {
    if (level !== app.level) {
      if (route.track) replaceLessonUrl(app, { lesson: lesson.id, view: route.view });
      app.setLevel(level);
    } else if (route.track) goLesson(app, { lesson: lesson.id, view: route.view }, { replace: true });
  };
  return h(
    "div",
    { class: "sl-toggle", role: "group", "aria-label": "Differentiation: choose a level" },
    LEVEL_TOGGLE.map(([level, label]) =>
      h(
        "button",
        {
          type: "button",
          class: "st-chip",
          "aria-pressed": String(!route.track && app.level === level),
          title: `${LEVEL_INFO[level].name}: ${LEVEL_INFO[level].wida}`,
          onclick: () => pick(level),
        },
        label,
      ),
    ),
    h(
      "button",
      {
        type: "button",
        class: "st-chip",
        "aria-pressed": String(route.track === "newcomer"),
        title: "Newcomer path: no English reading needed",
        onclick: () =>
          goLesson(
            app,
            { lesson: lesson.id, track: "newcomer", view: route.view },
            { replace: true },
          ),
      },
      "Newcomer",
    ),
  );
}

/** The three things a teacher came for: start teaching, send it to students, print it. */
function leadActions(app, route, lesson, onMorePrint) {
  const status = h("span", { class: "sl-lead__msg", role: "status" });
  const teach = h(
    "button",
    {
      type: "button",
      class: "st-btn st-btn--primary st-btn--lg",
      onclick: () => {
        const heading = document.getElementById("slStepsH");
        heading?.scrollIntoView({
          behavior: reducedMotion() ? "auto" : "smooth",
          block: "start",
        });
        heading?.focus({ preventScroll: true });
      },
    },
    icon("arrow", 18),
    "Teach now",
  );
  const link = h(
    "button",
    {
      type: "button",
      class: "st-btn st-btn--lg",
      onclick: async () => {
        const ok = await copyText(studentUrl(app, { lesson: lesson.id, track: route.track }));
        status.textContent = ok
          ? "Student link copied."
          : "Copy did not work. Open “Student link and QR code” in a step below.";
        announce(status.textContent);
      },
    },
    "Copy student link",
  );
  return h(
    "div",
    { class: "sl-lead" },
    teach,
    link,
    h(
      "a",
      {
        class: "st-btn st-btn--lg",
        href: `/api/bcpss/lessons/${encodeURIComponent(lesson.id)}/export?format=html`,
        target: "_blank",
        rel: "noopener",
      },
      icon("print", 18),
      "Print lesson",
    ),
    h(
      "button",
      { type: "button", class: "st-btn st-btn--ghost", onclick: onMorePrint },
      "PDF, Word and answer key",
    ),
    status,
  );
}

function pageHead(app, route, lesson, siblings, onMorePrint) {
  const student = route.view === "student";
  const tc = lesson.teacher_card;
  const { prev = null, next = null } = siblings;
  return h(
    "header",
    { class: "sl-head" },
    student
      ? null
      : h(
          "div",
          { class: "sl-head__nav" },
          h(
            "a",
            {
              class: "st-btn st-btn--ghost st-btn--sm sl-back",
              href: unitHref(app),
              onclick: navClick(() => app.go(null)),
            },
            "← Unit lessons",
          ),
          prev || next
            ? h(
                "div",
                { class: "sl-head__step", role: "group", "aria-label": "Navigate between lessons" },
                prev
                  ? h(
                      "a",
                      {
                        class: "st-btn st-btn--ghost st-btn--sm",
                        href: lessonHref(app, { lesson: prev.id, track: route.track }),
                        onclick: navClick(() =>
                          goLesson(app, { lesson: prev.id, track: route.track }),
                        ),
                      },
                      `← Lesson ${prev.sequence}`,
                    )
                  : null,
                next
                  ? h(
                      "a",
                      {
                        class: "st-btn st-btn--ghost st-btn--sm",
                        href: lessonHref(app, { lesson: next.id, track: route.track }),
                        onclick: navClick(() =>
                          goLesson(app, { lesson: next.id, track: route.track }),
                        ),
                      },
                      `Lesson ${next.sequence} →`,
                    )
                  : null,
              )
            : null,
        ),
    h(
      "p",
      { class: "sl-chips" },
      h("span", { class: "sl-chip" }, `Lesson ${lesson.sequence}`),
      student ? null : minutesChip(tc.minutes),
      student ? null : kluChip(lesson.language_objective.klu),
      student ? null : demandBadge(lesson.language_demand_score),
      student ? null : chipEl(lessonProvenance(lesson), { unitId: app.unitId, blockId: lesson.id }),
      !student && lesson.source === DRAFT_SOURCE ? draftChip() : null,
    ),
    h("h1", null, lesson.title),
    student ? null : weekNote(lesson.module_week),
    student ? null : h("p", { class: "sl-core" }, h("b", null, "Goes with: "), lesson.core_lesson_ref.label),
    student
      ? h(
          "p",
          { class: "sl-ican" },
          h("b", null, "Today I can: "),
          lesson.language_objective.by_level?.[app.level] || lesson.language_objective.function,
        )
      : h(
          "div",
          { class: "sl-controls" },
          leadActions(app, route, lesson, onMorePrint),
          levelToggle(app, route, lesson),
        ),
  );
}

/** Render the lesson named by the URL into `root`. Returns the cleanup the router calls on the next route. */
export function renderLessonPage(root, app) {
  const route = lessonRoute();
  const student = route.view === "student";
  let disposed = false;
  let stepper = null;
  let panel = null;
  if (student) document.documentElement.dataset.slView = "student";
  else delete document.documentElement.dataset.slView;

  const back = student
    ? null
    : h(
        "a",
        { class: "st-btn", href: unitHref(app), onclick: navClick(() => app.go(null)) },
        "Back to the unit",
      );
  const fail = (title, text, retry) => root.replaceChildren(failCard(title, text, retry, back));

  const run = async () => {
    root.replaceChildren(h("p", { class: "st-loading", role: "status" }, "Loading lesson…"));
    if (!route.lesson || !route.lesson.startsWith(`${app.unitId.toLowerCase()}-l`))
      return fail(
        "We could not find that lesson",
        "Check the link, or pick a lesson from the unit page.",
        null,
      );
    let lesson;
    try {
      lesson = await loadLessonById(route.lesson);
    } catch (err) {
      console.warn("[studio] lesson failed", err);
      if (!disposed) fail("The lesson did not load", offlineText(), run);
      return;
    }
    if (disposed) return;
    if (!lesson)
      return fail(
        "We could not find that lesson",
        "Check the link, or pick a lesson from the unit page.",
        null,
      );
    const lessonExportHref = (format, part) =>
      `/api/bcpss/lessons/${encodeURIComponent(lesson.id)}/export?format=${format}&level=${encodeURIComponent(app.level)}&part=${encodeURIComponent(part)}${format === "html" ? "" : "&download=1"}`;
    const lessonParts = [
      ["Full lesson companion", "Teacher card, student pages, exit check and key", "lesson"],
      ["Teacher card", "Pacing, model, look-fors and moves", "teacher"],
      ["Student pages", "Directions, frames and practice at this level", "student"],
      ["Newcomer page", "Visual and bilingual entry path", "newcomer"],
      ["Exit check", "Short check at the end of the lesson", "exit"],
      ["Answer key", "Expected responses and rubric notes", "key"],
    ];
    const openPrint = () =>
      openExportDialog({
        title: `Lesson ${lesson.sequence}: ${lesson.title}`,
        items: lessonParts.map(([title, desc, part]) => ({
          title,
          desc,
          printUrl: lessonExportHref("html", part),
          pdfUrl: lessonExportHref("pdf", part),
          docxUrl: lessonExportHref("docx", part),
        })),
      });
    let siblings = {};
    if (!student) {
      try {
        const list = (await loadUnitLessons(app.unitId))?.lessons || [];
        const idx = list.findIndex((item) => item.id === lesson.id);
        if (idx >= 0) {
          siblings = { prev: list[idx - 1] || null, next: list[idx + 1] || null };
        }
      } catch {
        // Optional sibling navigation; never block lesson render.
      }
    }
    const page = h("div", { class: "sl st-view", "data-view": route.view });
    const question = bigQuestion(lesson, { student });
    const collection = h("div", { class: "lg-collection-host" });
    const paintCollection = () => {
      panel?.dispose();
      panel = collectionPanel(app);
      collection.replaceChildren(...(panel ? [panel] : []));
    };
    stepper = createStepper(app, lesson, route, page, () => {
      const fresh = collectLesson(app.unitId, lesson, app.studio);
      question?.finish();
      if (!fresh.length) return null;
      paintCollection();
      return packList(fresh, true);
    });
    if (stepper.isFinished()) question?.finish(); // finished on an earlier visit: show the answer they wrote
    paintCollection();
    page.append(
      ...[
        pageHead(app, route, lesson, siblings, openPrint),
        student ? null : renderTeacherCard(lesson, app.level),
        question?.el,
        stepper.el,
        collection,
        practiceSection(app, lesson),
        student ? null : revealSection(lesson),
      ].filter(Boolean),
    );
    root.replaceChildren(page);
    // Teacher view only: the student view shows no badge and makes no request beyond /api/bcpss.
    if (!student) primeLive(app.unitId).then(() => refreshChips(page, app.unitId));
    document.title = `${lesson.title} — ${app.unit.unit_title} · Language Studio`;
  };
  run();

  return () => {
    disposed = true;
    stepper?.dispose();
    panel?.dispose();
    delete document.documentElement.dataset.slView;
  };
}
