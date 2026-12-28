// The lesson path's one next step, from the work saved on this device (assets/my-progress/saved-work.js).
// With no saved work, or no JavaScript, the page keeps its printed default: start the interactive lesson.
// Spanish strings are unreviewed drafts.
(function (root) {
  "use strict";

  const start = (id, why) => ({
    href: `/lessons/${id}/?student=1`,
    label: ["Start the interactive lesson", "Comenzar la lección interactiva"],
    why,
  });

  function nextStep(map, id, surfaces, marks) {
    const lesson = map.lessons[id];
    const names = root.NTSavedWork.NAMES;
    const { resume, done, anyDone, by } = root.NTSavedWork.openWork(surfaces, marks);
    if (resume) {
      const [en, es] = root.NTSavedWork.progress(resume);
      return {
        href: resume.href,
        label: [`Continue the ${names[resume.kind][0]}`, `Continuar: ${names[resume.kind][1]}`],
        why: [
          `You started it on this device and have not finished it. ${en}`.trim(),
          `La empezaste en este dispositivo y no la has terminado. ${es}`.trim(),
        ],
      };
    }
    if (!anyDone)
      return start(
        id,
        surfaces.length
          ? [
              "You explored this lesson. The interactive lesson is the main step.",
              "Ya exploraste esta lección. La lección interactiva es el paso principal.",
            ]
          : ["New to this lesson? Start here.", "¿Es nueva para ti? Empieza aquí."],
      );

    const steps = [
      ["lesson", true, `/lessons/${id}/?student=1`],
      ["studio", lesson.ms, `/math/studio/${id}/`],
      ["practice", Boolean(lesson.st), lesson.st?.[0]],
    ];
    const last = steps.map(([k]) => done[k]).lastIndexOf(true);
    const reached = steps[last][0];
    const [name, nombre] = names[reached];
    // A step the student only marked is not something the surface itself recorded as finished.
    const recorded =
      reached === "practice"
        ? by.practice?.finished || by.challenge?.finished
        : by[reached]?.finished;
    const after = (label, href) => ({
      href,
      label,
      why: !recorded
        ? [
            "You marked that step as finished. This comes next.",
            "Marcaste ese paso como terminado. Sigue esto.",
          ]
        : reached === "studio"
          ? [
              "You answered the Math Studio exit check on this device. This comes next.",
              "Contestaste la revisión de salida de Math Studio. Sigue esto.",
            ]
          : [
              `You finished the ${name} on this device. This comes next.`,
              `Terminaste esta parte en este dispositivo: ${nombre}. Sigue esto.`,
            ],
    });
    const next = steps.slice(last + 1).find(([k, has]) => has && !done[k]);
    if (next)
      return after([`Go to the ${names[next[0]][0]}`, `Ir a: ${names[next[0]][1]}`], next[2]);
    if (!by.lesson?.finished && !marks.check)
      return after(
        ["Check yourself with the exit ticket", "Compruébalo con el boleto de salida"],
        `/lessons/${id}/#reflect`,
      );
    if (lesson.last && lesson.rv)
      return after([`Review Unit ${lesson.unit}`, `Repasar la Unidad ${lesson.unit}`], lesson.rv);
    if (lesson.nx)
      return after(
        [`Go to Lesson ${lesson.nx}`, `Ir a la Lección ${lesson.nx}`],
        `/math/lesson-path/${lesson.nx}/`,
      );
    return after(["Open all units and lessons", "Ver todas las unidades"], "/curriculum/units/");
  }

  const escapeHtml = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const bi = ([en, es]) =>
    `<span class="t-en">${escapeHtml(en)}</span><span class="t-es" lang="es">${escapeHtml(es)}</span>`;

  function savedItem(s) {
    const [name, nombre] = root.NTSavedWork.NAMES[s.kind];
    const [en, es] = root.NTSavedWork.progress(s);
    const [label, etiqueta] = root.NTSavedWork.finishedLabel(s);
    const state = s.finished ? [`${label}.`, `${etiqueta}.`] : ["Started.", "Empezado."];
    const shared = s.shared.length
      ? [` Shared with Lessons ${s.shared.join(", ")}.`, ` Compartido con ${s.shared.join(", ")}.`]
      : ["", ""];
    const title = s.title ? `: ${s.title}` : "";
    return `<li><a class="lp-link" href="${escapeHtml(s.href)}">${bi([
      `${name[0].toUpperCase()}${name.slice(1)}${title}`,
      `${nombre[0].toUpperCase()}${nombre.slice(1)}${title}`,
    ])}</a> ${bi([`${state[0]} ${s.finished ? "" : en}${shared[0]}`, `${state[1]} ${s.finished ? "" : es}${shared[1]}`])}</li>`;
  }

  function render(doc, storage) {
    const card = doc.querySelector(".lp-next");
    const data = doc.getElementById("lp-saved-map");
    if (!card || !data || !root.NTSavedWork) return;
    const map = JSON.parse(data.textContent);
    const id = map.order[0];
    const surfaces = root.NTSavedWork.forLesson(storage, map, id);
    const step = nextStep(map, id, surfaces, root.NTSavedWork.marks(storage, id));
    const go = card.querySelector(".lp-next-go");
    go.setAttribute("href", step.href);
    go.innerHTML = bi(step.label);
    card.querySelector(".lp-next-why").innerHTML = bi(step.why);
    const saved = card.querySelector(".lp-saved");
    saved.hidden = !surfaces.length;
    saved.querySelector("ul").innerHTML = surfaces.map(savedItem).join("");
  }

  root.NTLessonResume = { nextStep, render };

  if (root.document?.querySelector(".lp-next")) {
    const run = () => render(root.document, root.localStorage);
    run();
    root.addEventListener("pageshow", run);
    root.addEventListener("storage", run);
    root.document.addEventListener("click", (e) => {
      if (e.target.closest?.(".lp-mark")) setTimeout(run, 0);
    });
  }
})(typeof window !== "undefined" ? window : globalThis);
