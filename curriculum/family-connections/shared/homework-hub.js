import {
  DAYS,
  HOMEWORK_PATH_PATTERN,
  homeworkLabel,
  normalizeLessons,
  resolveSection,
  pickLang,
  weekNote,
  safeExternalUrl,
} from "./model.js";
import { el, link } from "./hub-dom.js";
import { welcomeForWeek } from "./family-welcome.js";
import {
  routeChooser,
  routeIntro,
  sessionLabel,
  tonightAnywayPanel,
  welcomeCard,
} from "./hub-panels.js";
import { DEFAULT_ROUTE, homeworkHref, sessionsForWeek, sessionTwoPath } from "./hub-routes.js";
import { lessonProgress } from "./tonight-plan.js";

export function schoolDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
export function addDays(iso, count) {
  const d = new Date(`${iso}T12:00:00Z`);
  if (!Number.isFinite(d.getTime())) return "";
  d.setUTCDate(d.getUTCDate() + count);
  return d.toISOString().slice(0, 10);
}
/* Which week a family is in, judged from the Monday of the CURRENT school
 * week — and on a Saturday or Sunday that is the week about to start, the same
 * rule as weekStartFor in pacing-week.js. Judging the weekend as part of the
 * week that just ended made the two disagree every weekend: the app opened the
 * coming week (weekStartFor) but labelled the finished one "This week" and the
 * one it opened "Upcoming". */
export function weekPhase(start, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start || "") || addDays(start, 0) !== start) return "empty";
  const today = schoolDate(now);
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  const current =
    weekday === 0 ? addDays(today, 1) : weekday === 6 ? addDays(today, 2) : addDays(today, 1 - weekday);
  return current < start ? "upcoming" : current > addDays(start, 6) ? "past" : "current";
}
export function familyLink(sectionId, lang = "en", origin = "https://eduwonderlab.com") {
  const url = new URL("/curriculum/family-connections/", origin);
  url.searchParams.set("section", sectionId);
  if (lang === "es") url.searchParams.set("lang", "es");
  return url.href;
}
export function isHomeworkEditorPath(pathname) {
  return /^\/curriculum\/family-connections\/teacher\/homework(?:\.html)?\/?$/i.test(pathname);
}
export function messageDestination(snapshot) {
  const candidate = snapshot?.integrations?.classDojoUrl;
  if (safeExternalUrl(candidate)) {
    const u = new URL(candidate);
    if (
      (u.hostname === "classdojo.com" || u.hostname.endsWith(".classdojo.com")) &&
      u.pathname !== "/"
    )
      return u.href;
  }
  return "https://home.classdojo.com/";
}
export function assignedHomework(snapshot, lessons, sectionId) {
  const section = resolveSection(snapshot, sectionId);
  const byId = new Map(normalizeLessons(lessons).map((item) => [item.id, item]));
  const assignments = [];
  for (const day of DAYS) {
    const entry = section.week?.days?.find((item) => item.day === day);
    if (!entry) continue;
    const lesson = byId.get(entry.lessonId);
    if (
      entry.status !== "lesson" ||
      !lesson ||
      snapshot.homeworkOverrides?.[lesson.id]?.visible === false
    )
      continue;
    assignments.push({ ...lesson, entry });
  }
  return assignments;
}
const dateLabel = (iso, lang) =>
  new Intl.DateTimeFormat(lang === "es" ? "es" : "en-US", {
    timeZone: "UTC",
    month: lang === "es" ? "long" : "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${iso}T12:00:00Z`));
const mondayOf = (iso) => addDays(iso, -(new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7);

/**
 * Checks whether a lesson night has been completed on this local device
 * (goal met, reflection saved, Tonight's Game finished, or at least 2 problems solved).
 */
export function isCompanionLessonDone(lessonId) {
  if (!lessonId) return false;
  try {
    const store = globalThis.document?.defaultView?.localStorage || globalThis.localStorage;
    if (!store) return false;
    if (store.getItem(`hw_exp_${lessonId}_goal_met`) === "1") return true;
    if (store.getItem(`hw_parent_signoff_${lessonId}`)) return true;
    if (lessonProgress(lessonId, store).done) return true;
    const solved = JSON.parse(store.getItem(`hw_exp_${lessonId}_solved`) || "{}");
    return Object.keys(solved).length >= 2;
  } catch {
    return false;
  }
}

function companionConfidence(lessonId) {
  if (!lessonId) return null;
  try {
    const store = globalThis.document?.defaultView?.localStorage || globalThis.localStorage;
    const before = Number(store?.getItem(`hw_exp_${lessonId}_conf_before`));
    const after = Number(store?.getItem(`hw_exp_${lessonId}_conf_after`));
    return before >= 1 && before <= 3 && after >= 1 && after <= 3 ? { before, after } : null;
  } catch {
    return null;
  }
}

function familyLearningCard(assignments, sessions, sectionId, weekStart, lang, linkLang) {
  const es = lang === "es";
  const t = (en, spanish) => (es ? spanish : en);
  const practiceAssignments = assignments.filter((item) => item.kind !== "unit-review");
  const lessonIdFor = (item) =>
    sessions.get(item.entry.day) === 2 ? `${item.id}-part2` : item.id;
  const completed = practiceAssignments.filter((item) =>
    isCompanionLessonDone(lessonIdFor(item)) || isCompanionLessonDone(item.id),
  ).length;
  const next = practiceAssignments.find(
    (item) => !isCompanionLessonDone(lessonIdFor(item)) && !isCompanionLessonDone(item.id),
  ) || null;
  const confidenceGrowth = assignments.find((item) => {
    const signal = companionConfidence(lessonIdFor(item));
    return signal && signal.after > signal.before;
  });
  const card = el("section", undefined, "family-learning-card");
  card.setAttribute("aria-labelledby", "family-learning-title");
  const heading = el("h3", t("Your learning this week", "Lo que aprendieron esta semana"));
  heading.id = "family-learning-title";
  card.append(heading);
  card.append(
    el(
      "p",
      t(`Week of ${dateLabel(weekStart, lang)}`, `Semana del ${dateLabel(weekStart, lang)}`),
      "family-learning-week",
    ),
  );

  const progress = el("p", undefined, "family-learning-progress");
  const total = practiceAssignments.length;
  const progressLabel = t(
    `${completed} of ${total} practice ${total === 1 ? "activity" : "activities"} completed on this device`,
    `${completed} de ${total} actividades de práctica completadas en este dispositivo`,
  );
  progress.textContent = progressLabel;
  progress.setAttribute("role", "status");
  card.append(progress);
  const meter = el("progress", undefined, "family-learning-meter");
  meter.max = Math.max(total, 1);
  meter.value = completed;
  meter.setAttribute("aria-hidden", "true");
  card.append(meter);

  const detail = confidenceGrowth
    ? t(
        `You felt more sure after practicing ${confidenceGrowth.title}. That is a useful sign of learning.`,
        `Te sentiste con más seguridad después de practicar ${confidenceGrowth.titleEs || confidenceGrowth.title}. Es una señal útil de aprendizaje.`,
      )
    : completed > 0
      ? t(
          "Practice is adding up. Ask: “Which example helped the math make sense?”",
          "La práctica se va sumando. Pregunta: «¿Qué ejemplo te ayudó a entender las matemáticas?»",
        )
      : t(
          "Practice is optional. When you begin, your progress will appear here on this device.",
          "La práctica es opcional. Al empezar, tu progreso aparecerá aquí en este dispositivo.",
        );
  card.append(el("p", detail, "family-learning-detail"));
  if (next) {
    const session = sessions.get(next.entry.day);
    const path = session === 2
      ? sessionTwoPath(next.id)
      : HOMEWORK_PATH_PATTERN.test(next.homeworkPath)
      ? next.homeworkPath
      : `/lessons/${next.id}/homework.html`;
    const action = link(
      t(`Continue with ${next.title}`, `Continuar con ${next.titleEs || next.title}`),
      homeworkHref(path, {
        route: next.kind === "unit-review" ? "" : DEFAULT_ROUTE,
        lang: linkLang,
        sectionId,
      }),
      "button family-learning-next",
    );
    card.append(action);
  } else if (total) {
    card.append(
      el(
        "p",
        t("You visited every practice activity in this week’s plan.", "Visitaste todas las actividades de práctica del plan de esta semana."),
        "family-learning-finish",
      ),
    );
  }
  card.append(
    el(
      "p",
      t(
        "This snapshot reads only practice saved in this browser. It is not sent to school.",
        "Este resumen solo lee la práctica guardada en este navegador. No se envía a la escuela.",
      ),
      "family-learning-privacy",
    ),
  );
  const print = el("button", t("Print this snapshot", "Imprimir este resumen"), "button button-secondary family-learning-print-button");
  print.type = "button";
  print.addEventListener("click", () => {
    document.body.classList.add("family-learning-print");
    window.addEventListener(
      "afterprint",
      () => document.body.classList.remove("family-learning-print"),
      { once: true },
    );
    window.print();
  });
  card.append(print);
  return card;
}

/** The public page and authenticated preview use exactly the same view. */
export function renderHomeworkHub(
  root,
  snapshot,
  lessons,
  sectionId,
  lang = "en",
  { preview = false, archive = false, now = new Date(), linkLang = lang, welcome = null } = {},
) {
  const es = lang === "es";
  const t = (en, spanish) => (es ? spanish : en);
  const section = resolveSection(snapshot, sectionId);
  const phase = weekPhase(section.week?.startDate, now);
  const today = schoolDate(now);
  const displayStart =
    phase === "empty" || (phase === "past" && !preview && !archive)
      ? mondayOf(today)
      : section.week.startDate;
  root.replaceChildren();
  const week = el("section", undefined, "hub-panel");
  week.id = "family-week";
  // A quiet week says nothing about one class, so it does not name one a family never chose.
  if (displayStart === section.week.startDate && phase !== "empty") week.append(el("p", section.label, "eyebrow"));
  if (
    section.id === "all-families" &&
    snapshot.sections?.some((item) => item.visible !== false && item.id !== "all-families")
  )
    week.append(
      el(
        "p",
        t(
          "Shared class updates appear here. Choose your class above for homework assigned to your class.",
          "Aquí aparecen los avisos para todas las clases. Elige tu clase arriba para ver la tarea asignada a tu clase.",
        ),
        "class-guidance",
      ),
    );
  week.append(
    el(
      "h2",
      phase === "past" && !preview && !archive
        ? t("Nothing extra from Mr. Neft this week", "Nada adicional del Sr. Neft esta semana")
        : archive && phase === "past"
          ? t("Previous homework", "Tareas anteriores")
          : phase === "upcoming"
            ? t("Upcoming homework", "Próximas tareas")
            : t("This week’s homework", "Tareas de esta semana"),
    ),
  );
  week.append(
    el(
      "p",
      `${dateLabel(displayStart, lang)} – ${dateLabel(addDays(displayStart, 4), lang)}`,
      "week-dates",
    ),
  );
  if (
    (phase !== "past" || archive || preview) &&
    phase !== "empty" &&
    snapshot.publishedAt &&
    Number.isFinite(Date.parse(snapshot.publishedAt))
  ) {
    const updated = new Intl.DateTimeFormat(es ? "es-US" : "en-US", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "America/New_York",
    }).format(new Date(snapshot.publishedAt));
    week.append(
      el(
        "p",
        `${t("Published for this week", "Publicado para esta semana")}: ${updated} · ${t("Eastern time", "hora del Este")}`,
        "quiet last-updated",
      ),
    );
  }
  if (archive && phase === "past")
    week.append(
      el(
        "p",
        t(
          "Previous homework — these dates have passed. Use this plan to review or catch up.",
          "Tareas anteriores: estas fechas ya pasaron. Usa este plan para repasar o ponerte al día.",
        ),
        "archive-notice",
      ),
    );
  const assignments = assignedHomework(snapshot, lessons, section.id);
  if (phase === "past" && !preview && !archive) {
    /* Between weeks this card used to be a dead end. It now offers three
       optional places to go; the last plan stays one tap away. */
    const catchUp = new URLSearchParams({ section: section.id, week: section.week.startDate });
    if (es) catchUp.set("lang", "es");
    const wasLastWeek = weekPhase(addDays(section.week.startDate, 7), now) === "current";
    week.append(tonightAnywayPanel(lang, `?${catchUp}`, wasLastWeek));
    week.append(
      el(
        "p",
        `${t("Last posted", "Última publicación")}: ${dateLabel(section.week.startDate, lang)} – ${dateLabel(addDays(section.week.startDate, 4), lang)}`,
        "quiet last-posted",
      ),
    );
    week.append(
      el(
        "p",
        t(
          "Mr. Neft has not posted a new plan yet. ClassDojo has the latest news.",
          "El Sr. Neft aún no ha publicado un plan nuevo. ClassDojo tiene las novedades.",
        ),
        "quiet",
      ),
    );
  } else if (phase === "empty") {
    week.append(tonightAnywayPanel(lang, null));
    week.append(
      el(
        "p",
        t(
          "Check back here or message Mr. Neft on ClassDojo.",
          "Vuelve a consultar aquí o envía un mensaje al Sr. Neft por ClassDojo.",
        ),
        "quiet",
      ),
    );
  } else {
    const welcomeNote = welcomeForWeek(welcome, section.week.startDate);
    if (welcomeNote) week.append(welcomeCard(welcomeNote, lang));
    if (preview && phase === "past")
      week.append(
        el(
          "p",
          t(
            "Preview: these dates have passed. Families will see a waiting-for-update message.",
            "Vista previa: estas fechas ya pasaron. Las familias verán un aviso de actualización pendiente.",
          ),
          "empty-state",
        ),
      );
    if (!assignments.length) {
      const allNoHomework = DAYS.every(
        (day) => section.week.days?.find((entry) => entry.day === day)?.status === "no-class",
      );
      week.append(
        el(
          "p",
          allNoHomework
            ? t("No homework assigned this week.", "No hay tareas asignadas esta semana.")
            : t(
                "Some homework has not been posted yet. Check the daily statuses below.",
                "Algunas tareas aún no se han publicado. Consulta el estado de cada día abajo.",
              ),
          "empty-state",
        ),
      );
    }
    const note = weekNote(section.week, lang);
    if (note) week.append(el("p", note));
    const sessions = new Map(
      sessionsForWeek(assignments).map((value, index) => [assignments[index].entry.day, value]),
    );
    if (!preview && !archive && phase === "current" && assignments.some((item) => item.kind !== "unit-review"))
      week.append(familyLearningCard(assignments, sessions, section.id, section.week.startDate, lang, linkLang));
    if (assignments.some((item) => item.kind === "lesson")) week.append(routeIntro(lang));
    const list = el("div", undefined, "homework-list");
    const byDay = new Map(assignments.map((item) => [item.entry.day, item]));
    for (const [index, day] of DAYS.entries()) {
      const item = byDay.get(day);
      const card = el("article", undefined, "homework-card");
      const dayDate = addDays(section.week.startDate, index);
      const dayHeading = el("div", undefined, "day-heading");
      dayHeading.append(
        el(
          "h3",
          t(
            day,
            {
              Monday: "Lunes",
              Tuesday: "Martes",
              Wednesday: "Miércoles",
              Thursday: "Jueves",
              Friday: "Viernes",
            }[day],
          ),
        ),
      );
      dayHeading.append(el("span", dateLabel(dayDate, lang), "day-date"));
      if (phase === "current" && dayDate === today) {
        card.classList.add("is-today");
        dayHeading.append(el("span", t("Today", "Hoy"), "today-badge"));
      }
      card.append(dayHeading);
      const content = el("div", undefined, "day-work");
      if (!item) {
        const entry = section.week.days?.find((value) => value.day === day);
        const labels = {
          "no-class": t("No homework assigned.", "No hay tarea asignada."),
          review: t(
            "Review day — see the teacher’s note.",
            "Día de repaso: consulta la nota docente.",
          ),
          assessment: t(
            "Assessment day — see the teacher’s note.",
            "Día de evaluación: consulta la nota docente.",
          ),
        };
        const unavailable = entry?.status === "lesson";
        content.append(
          el(
            "p",
            unavailable
              ? t(
                  "Homework link unavailable. Contact Mr. Neft on ClassDojo.",
                  "El enlace de la tarea no está disponible. Contacta al Sr. Neft por ClassDojo.",
                )
              : labels[entry?.status] || t("Not posted yet.", "Aún no se ha publicado."),
            "quiet",
          ),
        );
        const note = pickLang(entry?.note, entry?.noteEs, lang);
        if (note) content.append(el("p", note));
        card.append(content);
        list.append(card);
        continue;
      }
      const session = sessions.get(day);
      const sessionText = session ? sessionLabel(session, lang) : "";
      content.append(
        el(
          "p",
          item.kind === "unit-review"
            ? `${homeworkLabel(item, lang)} · ${t("Work through it together, a part at a time", "Háganlo juntos, una parte a la vez")}`
            : [homeworkLabel(item, lang), sessionText].filter(Boolean).join(" · "),
          "eyebrow",
        ),
      );
      const override = snapshot.homeworkOverrides?.[item.id];
      content.append(
        el("h4", pickLang(override?.title || item.title, override?.titleEs || item.titleEs, lang)),
      );
      const noteText = pickLang(item.entry.note, item.entry.noteEs, lang);
      if (noteText) content.append(el("p", noteText));
      if (
        item.entry.dueDate &&
        /^\d{4}-\d{2}-\d{2}$/.test(item.entry.dueDate) &&
        addDays(item.entry.dueDate, 0) === item.entry.dueDate
      )
        content.append(
          el("p", `${t("Due", "Entrega")}: ${dateLabel(item.entry.dueDate, lang)}`, "due-date"),
        );
      // No authored due date: say nothing rather than "ask Mr. Neft" on every
      // card. The week's own guidance already explains catch-up days.
      const ownPath = HOMEWORK_PATH_PATTERN.test(item.homeworkPath)
        ? item.homeworkPath
        : `/lessons/${item.id}/homework.html`;
      const path = session === 2 ? sessionTwoPath(item.id) : ownPath;
      const targetLessonId = session === 2 ? `${item.id}-part2` : item.id;
      if (item.kind !== "unit-review") {
        content.append(
          el(
            "p",
            t(
              "🍽️ 60-Sec Dinner Talk · 🧭 Adaptive Pathways · 🎙️ My Math Voice",
              "🍽️ Charla de 60 s · 🧭 Rutas adaptativas · 🎙️ Mi Voz Matemática",
            ),
            "companion-features",
          ),
        );
        if (isCompanionLessonDone(targetLessonId) || isCompanionLessonDone(item.id)) {
          card.classList.add("is-completed");
          content.append(
            el(
              "p",
              t("✓ Completed on this device", "✓ Completado en este dispositivo"),
              "companion-status is-done",
            ),
          );
        }
      }
      if (item.kind === "unit-review")
        content.append(
          link(t("Open homework", "Abrir tarea"), homeworkHref(path, { lang: linkLang, sectionId: section.id })),
        );
      else
        content.append(routeChooser({ lang, path, sectionId: section.id, linkLang, session }));
      card.append(content);
      list.append(card);
    }
    week.append(list);
    week.append(
      el(
        "p",
        t(
          "Paper and pencil are enough. Students can practice on their own or with a trusted adult.",
          "Basta con papel y lápiz. El estudiante puede practicar solo o con un adulto de confianza.",
        ),
        "quiet",
      ),
    );
  }
  if (!assignments.length && !preview) {
    const optional = el(
      "p",
      t("Optional review, not assigned homework: ", "Repaso opcional, no tarea asignada: "),
      "optional-review",
    );
    const guide = el("a", t("Family math guides", "Guías de matemáticas para familias"));
    guide.href = "/families/";
    optional.append(guide);
    week.append(optional);
  }
  const message = el("section", undefined, "message-panel");
  const messageCopy = el("div", undefined, "message-copy");
  messageCopy.append(el("h2", t("Need to reach Mr. Neft?", "¿Necesitas contactar al Sr. Neft?")));
  messageCopy.append(
    el(
      "p",
      t(
        "Sign in to ClassDojo, open Messages, and choose your conversation with Mr. Neft.",
        "Inicia sesión en ClassDojo, abre Mensajes y elige tu conversación con el Sr. Neft.",
      ),
    ),
  );
  const dojoLink = el(
    "a",
    t("Open ClassDojo · sign in", "Abrir ClassDojo · iniciar sesión"),
    "button button-secondary",
  );
  dojoLink.href = messageDestination(snapshot);
  dojoLink.target = "_blank";
  dojoLink.rel = "noopener noreferrer";
  message.append(messageCopy, dojoLink);
  root.append(week, message);
}
