// Interactive lessons: the student pages (/practice/lesson/ and one page per ready-made lesson) and the editor shell
// (/strategies/lesson/). A page carries a student copy only; the teacher's side of a ready-made lesson is loaded by the
// editor from its own file, which holds purposes and notes but is public like the rest of the free beta.

import { studentPaper } from "../../../lp/assets/strategies/lesson/paper.js";
import { compile } from "../../../lp/assets/strategies/lesson/schema.js";
import { remixSample, SAMPLES } from "../lesson/samples.mjs";
import { html, raw } from "./util.mjs";

export const LESSONS = SAMPLES();
export const lessonPath = (id) => `/practice/lesson/${id}/`;
const studentCopies = LESSONS.map(compile);

const others = (T, not) =>
  html`<section class="section no-print" data-lesson-others aria-labelledby="more-lessons"><h2 id="more-lessons">${T("ss.lsn.more")}</h2><ul class="lsn-plain">${LESSONS.filter((l) => l.id !== not).map((l) => html`<li><a href="${lessonPath(l.id)}" lang="en">${l.title.en}</a> <span class="muted">${T("ss.lsn.grade")} ${l.grade}</span></li>`)}<li><a href="/practice/">${T("ss.lsn.allPractice")}</a></li></ul></section>`;

function playBody(T, lesson) {
  const copy = lesson && studentCopies.find((c) => c.id === lesson.id);
  return html`<div class="wrap lsn-play">
<h1 class="visually-hidden" lang="en" data-lesson-name>${lesson ? lesson.title.en : "Interactive lesson"}</h1>
${lesson ? T("ss.lsn.sampleNote", "p", 'class="muted no-print"') : ""}
<div data-lesson data-content-en>${copy ? raw(`<noscript>${studentPaper(copy)}</noscript>`) : html`<noscript><p class="note">${T("ss.lsn.noscript")}</p></noscript>`}</div>
<section class="section note no-print" data-lesson-family ${lesson?.family.en ? "" : raw("hidden")} aria-labelledby="at-home"><h2 id="at-home" class="h3">${T("ss.lsn.home")}</h2><p lang="en" data-family-text>${lesson?.family.en || ""}</p><p lang="es" data-family-text>${lesson?.family.es || ""}</p><p class="muted">${T("ss.lsn.homeNote")}</p></section>
${others(T, lesson?.id)}
</div>`;
}

/** Student lesson pages. `assets` = {script, styles} URLs from strategies.mjs, so hashing stays in one place. */
export function lessonPages({ add, push, T, en, scripts, styles }) {
  const practice = { label: "Practice", href: "/practice/", i18n: "nav.practice" };
  add({
    path: "/practice/lesson/",
    title: en("ss.lsn.playTitle"),
    description: en("ss.lsn.playDesc"),
    navKey: "practice",
    crumbs: [
      practice,
      { label: en("ss.lsn.playTitle"), href: "/practice/lesson/", i18n: "ss.lsn.playTitle" },
    ],
    body: playBody(T, null),
    scripts,
    styles,
    noSignals: true,
    noindex: true,
  });
  for (const [i, l] of LESSONS.entries()) {
    const path = lessonPath(l.id);
    add({
      path,
      title: l.title.en,
      description: l.goal.en,
      navKey: "practice",
      crumbs: [practice, { label: l.title.en, href: path }],
      body: playBody(T, l),
      scripts,
      styles,
      data: { "lesson-data": studentCopies[i] },
      noSignals: true,
    });
    push({
      k: "practice",
      t: `${l.title.en}: interactive lesson`,
      u: path,
      d: l.goal.en,
      g: l.grade >= 6 ? "grades-6-8" : "grades-2-3",
      a: l.subject === "math" ? "Math" : "Science",
      x: `${l.title.es}. ${l.goal.es}`,
    });
  }
}

/** Everything the editor needs about a ready-made lesson, as page data. */
export const sampleData = () => [
  ...LESSONS.map((l) => ({
    id: l.id,
    title: l.title.en,
    grade: l.grade,
    href: lessonPath(l.id),
    lesson: l,
  })),
  // A draft, so it has no student page: the editor offers a copy and nothing else.
  {
    id: "remix-library-draft",
    title: remixSample().title.en,
    grade: 4,
    href: "",
    lesson: remixSample(),
  },
];
