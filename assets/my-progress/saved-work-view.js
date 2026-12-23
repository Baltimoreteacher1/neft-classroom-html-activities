// My Progress: the work the lesson surfaces saved (assets/my-progress/saved-work.js), shown as at most three
// next steps that each say why, and a table that keeps first try, needed help, hints and completion apart.
// Read-only. Nothing here says a skill is mastered, and nothing is said about a set of fewer than
// MIN_ATTEMPTS questions. Spanish strings are unreviewed drafts.
(function (root) {
  "use strict";
  const V = root.NTProgressSections;
  const W = root.NTSavedWork;
  if (!V || !W) return;
  const MIN = root.NTProgressStores.MIN_ATTEMPTS;
  const PRACTICE = ["practice", "challenge"];
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  /** Questions worked on in one place, when that place saves how many went right on the first try. */
  const asked = (s) =>
    s.first === null ? 0 : PRACTICE.includes(s.kind) ? s.first + s.helped : s.tried;

  /**
   * Some surfaces save a date and some (practice studios) do not. Take the newest dated one and the
   * furthest-along undated one; the undated one wins if it is later in the course. Two picks, because one
   * sort mixing dates and course order is not consistent.
   */
  function pick(candidates, course) {
    const work = candidates.map((c) => c.resume);
    const dated = work.filter((s) => s.at).sort((a, b) => b.at - a.at)[0];
    const undated = work.filter((s) => !s.at).sort((a, b) => course(b) - course(a))[0];
    if (!dated || !undated) return dated || undated;
    return course(undated) > course(dated) ? undated : dated;
  }

  function recommend(map, surfaces, marksFor) {
    const course = (s) => map.order.indexOf(s.lesson);
    const steps = [];
    const add = (step) => {
      if (steps.length < 3 && !steps.some((x) => x.href === step.href)) steps.push(step);
    };
    // One candidate per lesson, by the lesson path's own rule; then core work before a lab or game.
    const byLesson = new Map();
    for (const s of surfaces) byLesson.set(s.lesson, [...(byLesson.get(s.lesson) || []), s]);
    const candidates = [...byLesson]
      .map(([id, list]) => W.openWork(list, marksFor(id)))
      .filter((c) => c.resume);
    const resume =
      pick(
        candidates.filter((c) => c.core),
        course,
      ) ||
      pick(
        candidates.filter((c) => !c.core),
        course,
      );
    if (resume) {
      const [name, nombre] = W.NAMES[resume.kind];
      const [en, es] = W.progress(resume);
      const also = resume.shared.length
        ? [
            ` This one covers Lessons ${resume.shared.join(", ")}.`,
            ` Cubre ${resume.shared.join(", ")}.`,
          ]
        : ["", ""];
      add({
        type: "continue",
        lesson: resume.lesson,
        href: resume.href,
        label: [
          `Continue the ${name} (Lesson ${resume.lesson})`,
          `Continuar: ${nombre} (Lección ${resume.lesson})`,
        ],
        why: [
          `You started it and have not finished it. ${en}${also[0]}`,
          `La empezaste y no la has terminado. ${es}${also[1]}`,
        ],
      });
    }

    const rated = surfaces
      .filter((s) => ["studio", "lab", ...PRACTICE].includes(s.kind) && asked(s) >= MIN)
      .map((s) => ({ s, n: asked(s), extra: asked(s) - s.first }));
    const hard = rated
      .filter((r) => r.extra * 2 >= r.n)
      .sort((a, b) => b.extra / b.n - a.extra / a.n || course(b.s) - course(a.s))[0];
    if (hard) {
      const id = hard.s.lesson;
      const lesson = map.lessons[id];
      const [name, nombre] = W.NAMES[hard.s.kind];
      add({
        type: "model",
        lesson: id,
        href: lesson.ms ? `/math/studio/${id}/#understand` : `/lessons/${id}/?student=1`,
        label: [`Revisit the model for Lesson ${id}`, `Volver al modelo de la Lección ${id}`],
        why: [
          `In the ${name}, ${hard.extra} of ${hard.n} questions needed another try or help.`,
          `En ${nombre}, ${hard.extra} de ${hard.n} preguntas necesitaron otro intento o ayuda.`,
        ],
      });
      const before = lesson.pre && map.lessons[lesson.pre];
      const unitBefore = map.order
        .map((x) => map.lessons[x])
        .find((l) => l.unit === lesson.unit - 1 && l.rv);
      if (before)
        add({
          type: "prerequisite",
          lesson: lesson.pre,
          href: `/math/lesson-path/${lesson.pre}/`,
          label: [`Review Lesson ${lesson.pre}`, `Repasar la Lección ${lesson.pre}`],
          why: [
            `Lesson ${id} builds on Lesson ${lesson.pre}: ${before.title}.`,
            `La Lección ${id} se apoya en la Lección ${lesson.pre}.`,
          ],
        });
      else if (unitBefore)
        add({
          type: "previous-unit",
          lesson: id,
          href: unitBefore.rv,
          label: [`Review Unit ${unitBefore.unit}`, `Repasar la Unidad ${unitBefore.unit}`],
          why: [
            `It practices the unit before Lesson ${id}.`,
            `Practica la unidad anterior a la Lección ${id}.`,
          ],
        });
    }

    const helped = rated
      .filter((r) => r.s.lesson !== hard?.s.lesson && (r.extra > 0 || r.s.hints > 0))
      .sort((a, b) => course(b.s) - course(a.s))[0];
    if (helped) {
      const id = helped.s.lesson;
      const studio = map.lessons[id].st;
      const [name, nombre] = W.NAMES[helped.s.kind];
      const harder = helped.s.kind === "practice" && helped.s.finished && studio?.[1];
      add({
        type: "independent",
        lesson: id,
        href: harder || studio?.[0] || `/lessons/${id}/?student=1`,
        label: [
          `Try a question on your own (Lesson ${id})`,
          `Intenta una pregunta sin ayuda (Lección ${id})`,
        ],
        why: helped.s.hints
          ? [
              `You used ${helped.s.hints} ${helped.s.hints === 1 ? "hint" : "hints"} in the ${name}. Try the next one without a hint.`,
              `Usaste ${helped.s.hints} ${helped.s.hints === 1 ? "pista" : "pistas"} en ${nombre}. Intenta la siguiente sin pista.`,
            ]
          : [
              `${helped.extra} of ${helped.n} questions in the ${name} needed another try.`,
              `${helped.extra} de ${helped.n} preguntas en ${nombre} necesitaron otro intento.`,
            ],
      });
    }
    return steps;
  }

  const stepsHtml = (steps) =>
    steps.length
      ? V.section(
          "saved-next",
          V.t("Where to go next", "A dónde ir ahora"),
          `<ol class="up-steps">${steps
            .map(
              (s) =>
                `<li><a class="up-btn" href="${V.esc(s.href)}">${V.t(...s.label)}</a>` +
                `<p class="up-next-why">${V.t(...s.why)}</p></li>`,
            )
            .join("")}</ol>`,
        )
      : "";

  /** One card per activity. A list, not a table, so it stays readable on a phone. */
  function workHtml(map, surfaces) {
    const count = (n) => (n === null ? "—" : String(n));
    const fact = ([en, es], value) => `<div><dt>${V.t(en, es)}</dt><dd>${value}</dd></div>`;
    const cards = [...surfaces]
      .sort((a, b) => map.order.indexOf(a.lesson) - map.order.indexOf(b.lesson))
      .map((s) => {
        const [name, nombre] = W.NAMES[s.kind];
        const title = s.title ? `: ${s.title}` : "";
        const shared = s.shared.length ? ` (${s.shared.join(", ")})` : "";
        const progress = s.finished
          ? V.t(...W.finishedLabel(s))
          : s.done !== null && s.total !== null
            ? V.t(`${s.done} of ${s.total}`, `${s.done} de ${s.total}`)
            : V.t("Started", "Empezado");
        return (
          `<li><h3><a href="${V.esc(s.href)}">${V.t(cap(name) + title + shared, cap(nombre) + title + shared)}</a></h3>` +
          `<a class="up-work-lesson" href="/math/lesson-path/${s.lesson}/">${V.t(`Lesson ${s.lesson}`, `Lección ${s.lesson}`)}</a>` +
          `<dl>${fact(["Completion", "Avance"], progress)}` +
          `${fact(["First try", "Primer intento"], count(s.first))}` +
          `${fact(["Another try or help", "Otro intento o ayuda"], count(s.helped))}` +
          `${fact(["Hints", "Pistas"], count(s.hints))}</dl></li>`
        );
      })
      .join("");
    return V.section(
      "saved-work",
      V.t("Your work by lesson", "Tu trabajo por lección"),
      `<ul class="up-work">${cards}</ul>` +
        `<p class="up-note">${V.t(
          "First try means right on your first answer with no help. Another try or help means right after trying again, using a hint or a model. — means the activity does not save that count. Finished means you reached the end. It is not a grade.",
          "Primer intento: correcto en tu primera respuesta sin ayuda. Otro intento o ayuda: correcto después de intentar otra vez o de usar una pista o un modelo. — quiere decir que la actividad no guarda ese número. Terminado quiere decir que llegaste al final. No es una nota.",
        )}</p>`,
    );
  }

  function read(storage) {
    const map = root.NTLessonMap;
    if (!map) return null;
    const surfaces = W.all(storage, map);
    const steps = recommend(map, surfaces, (id) => W.marks(storage, id));
    return {
      empty: !surfaces.length,
      steps,
      stepsHtml: stepsHtml(steps),
      workHtml: surfaces.length ? workHtml(map, surfaces) : "",
    };
  }

  root.NTSavedWorkView = { read, recommend };
})(typeof window !== "undefined" ? window : globalThis);
