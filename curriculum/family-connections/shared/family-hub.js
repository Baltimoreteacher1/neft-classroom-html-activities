import { readWeek, setNight, weekStartFor } from "./family-state.js";
import { readLanguageMode, resolveHubLanguage } from "./hub-language.js";
import { mountFinder, UNIT_NAMES } from "./lesson-finder.js";
import { mountRecipeLab } from "./recipe-lab.js";
import { fetchNotes, mountRefresher } from "./refresher.js";
import {
  baseLesson,
  familyLessonLink,
  hasSessionTwo,
  lessonCatalog,
  lessonPage,
  lessonProgress,
  planTonight,
  sharedLesson,
  unfinishedLesson,
} from "./tonight-plan.js";
import { opensOnProblem, playsGame, withGameStart, withProblemStart } from "./try-first.js";

const root = document.getElementById("tonight-hub");
const replay = document.getElementById("hub-replay-days");
let storage = null;
try {
  storage = localStorage;
} catch {}
const savedPreferences = () => {
  try {
    return JSON.parse(storage?.getItem("eduwonder.familyConnections.preferences.v1") || "{}") || {};
  } catch {
    return {};
  }
};
// The same rule the rest of the hub uses, so a phone set to Spanish gets one Spanish page, not half of one.
let es =
  resolveHubLanguage({
    queryLang: new URLSearchParams(location.search).get("lang") || "",
    storedMode: readLanguageMode(storage),
    saved: savedPreferences(),
    browserLanguages: globalThis.navigator?.languages || [globalThis.navigator?.language || ""],
  }).language === "es";
document.documentElement.lang = es ? "es" : "en";
const t = (en, spanish) => (es ? spanish : en);
const recipeLab = document.getElementById("recipe-lab");
if (recipeLab) {
  const setRecipeLanguage = mountRecipeLab(recipeLab, es ? "es" : "en");
  recipeLab.hidden = false;
  document.getElementById("language-switch")?.addEventListener("click", (event) => {
    const code = event.target.closest?.("[data-lang]")?.dataset.lang;
    if (code === "en" || code === "es") setRecipeLanguage(code);
  });
}

const iso = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const addDays = (start, count) => {
  const date = new Date(`${start}T12:00:00`);
  date.setDate(date.getDate() + count);
  return iso(date);
};
const monday = weekStartFor();
const DAY_LABELS = { en: ["Mon", "Tue", "Wed", "Thu", "Fri"], es: ["Lun", "Mar", "Mié", "Jue", "Vie"] };
const displayDay = (date) =>
  new Intl.DateTimeFormat(es ? "es-US" : "en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(new Date(`${date}T12:00:00`));
const safeText = (tag, text, cls = "") => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.textContent = text;
  return node;
};

const TABLE_SPARKS = [
  {
    en: "If we doubled a favorite family recipe tonight, which ingredient would be easiest to measure — and which would be trickiest?",
    es: "Si duplicáramos una receta favorita de la familia hoy, ¿qué ingrediente sería más fácil de medir y cuál más difícil?",
  },
  {
    en: "What is one math idea from class this week that you could teach me in two minutes?",
    es: "¿Cuál es una idea de matemáticas de la clase de esta semana que podrías enseñarme en dos minutos?",
  },
  {
    en: "Where did we see a fraction, percent, or ratio today outside of school?",
    es: "¿Dónde vimos hoy una fracción, un porcentaje o una razón fuera de la escuela?",
  },
  {
    en: "What was one mistake in math recently that actually helped your brain see a pattern?",
    es: "¿Cuál fue un error en matemáticas hace poco que en realidad ayudó a tu mente a ver un patrón?",
  },
  {
    en: "If a store has 25% off, how can we estimate the new price in our heads without a calculator?",
    es: "Si una tienda tiene 25% de descuento, ¿cómo podemos estimar el precio nuevo de mente sin calculadora?",
  },
];

let week;
const today = iso(new Date());

function paintProgress() {
  const state = readWeek(week.start);
  const progress = root.querySelector(".tonight-progress");
  if (!progress) return;
  // Only nights with school: a holiday is not a night a family can miss. A break week is not in
  // the schedule file at all, so the week on hand then belongs to other dates.
  const nights = (week.start === monday ? week.days : [])
    .map((day, index) => ({ date: day.date, status: day.status, index }))
    .filter((day) => day.status !== "no-class");
  if (!nights.length) {
    root.querySelector(".tonight-rhythm-head")?.remove();
    progress.remove();
    return;
  }
  progress.replaceChildren();
  let checkedCount = 0;
  for (const { date, index } of nights) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    const isChecked = Boolean(state.done?.[date]);
    if (isChecked) checkedCount++;
    input.type = "checkbox";
    input.checked = isChecked;
    input.setAttribute("aria-label", `${displayDay(date)} ${t("practice checked", "práctica marcada")}`);
    if (date === today) label.classList.add("is-today");
    if (isChecked) label.classList.add("is-checked");
    input.addEventListener("change", () => {
      setNight(date, input.checked, storage);
      paintProgress();
      paintReplay();
    });
    label.append(input, document.createTextNode(DAY_LABELS[es ? "es" : "en"][index]));
    progress.append(label);
  }
  const badge = root.querySelector(".tonight-rhythm-badge");
  if (badge) {
    const strong = checkedCount >= Math.min(3, nights.length);
    const [noun, nombre] = nights.length === 1 ? ["night", "noche"] : ["nights", "noches"];
    const count = t(`${checkedCount} of ${nights.length} ${noun}`, `${checkedCount} de ${nights.length} ${nombre}`);
    badge.textContent = strong ? `${count} · ${t("Strong week!", "¡Gran semana!")}` : count;
    badge.classList.toggle("is-strong", strong);
  }
}

function paintReplay() {
  replay.replaceChildren();
  if (week.start !== monday) {
    replay.append(safeText("li", t("No class this week.", "Esta semana no hay clases.")));
    return;
  }
  const state = readWeek(week.start);
  const done = week.days.filter((day) => state.done?.[day.date]);
  (done.length ? done : week.days.filter((day) => day.date <= iso(new Date()))).forEach((day) =>
    replay.append(
      safeText(
        "li",
        `${displayDay(day.date)} · ${day.title?.[es ? "es" : "en"] || (day.status === "no-class" ? t("No school", "No hay clases") : t("A family math moment", "Un momento de matemáticas en familia"))}`,
      ),
    ),
  );
  if (!replay.children.length)
    replay.append(
      safeText(
        "li",
        t(
          "No nights checked yet. Start whenever it works for your family.",
          "Aún no hay noches marcadas. Empiecen cuando les funcione.",
        ),
      ),
    );
}

async function mountVocabPeek(card, lessonId) {
  if (!lessonId) return;
  try {
    const res = await fetch(`/lessons/${encodeURIComponent(lessonId)}/config.json`);
    if (!res.ok) return;
    const cfg = await res.json();
    const vocab = Array.isArray(cfg?.vocabulary) ? cfg.vocabulary.slice(0, 6) : [];
    if (!vocab.length) return;
    const box = document.createElement("details");
    box.className = "tonight-more tonight-vocab";
    box.append(safeText("summary", t("Words to know", "Palabras clave")));
    const chips = document.createElement("div");
    chips.className = "tonight-vocab-chips";
    const defBox = safeText("p", "", "tonight-vocab-def");
    defBox.hidden = true;
    defBox.setAttribute("role", "status");
    defBox.setAttribute("aria-live", "polite");

    vocab.forEach((item) => {
      const term = es ? item.termEs || item.term : item.term;
      const def = es ? item.definitionEs || item.definition : item.definition;
      if (!term) return;
      const btn = safeText("button", term, "tonight-vocab-chip");
      btn.type = "button";
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", () => {
        const wasOn = btn.getAttribute("aria-pressed") === "true";
        chips.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", "false"));
        if (wasOn) {
          defBox.hidden = true;
          return;
        }
        btn.setAttribute("aria-pressed", "true");
        defBox.textContent = def ? `${term}: ${def}` : term;
        defBox.hidden = false;
      });
      chips.append(btn);
    });

    if (chips.children.length) {
      box.append(chips, defBox);
      card.querySelector(".tonight-more").after(box);
    }
  } catch {
    /* optional enrichment: stay silent when offline or in minimal test harness */
  }
}

/** The lesson's own question first, when its notes have one; the general ones follow behind "Next question". */
function buildSparkCard(lessonId) {
  let sparks = TABLE_SPARKS;
  let idx = new Date().getDay() % sparks.length;
  let touched = false;
  const wrap = document.createElement("div");
  wrap.className = "tonight-spark";
  const copy = document.createElement("div");
  copy.className = "tonight-spark-copy";
  const lbl = safeText(
    "p",
    t("1-minute table talk", "Conversación de 1 minuto en la mesa"),
    "tonight-spark-label",
  );
  const q = safeText("p", es ? sparks[idx].es : sparks[idx].en, "tonight-spark-q");
  q.setAttribute("aria-live", "polite");
  copy.append(lbl, q);
  const btn = safeText("button", t("Next question", "Otra pregunta"), "tonight-spark-btn");
  btn.type = "button";
  btn.addEventListener("click", () => {
    touched = true;
    idx = (idx + 1) % sparks.length;
    q.textContent = es ? sparks[idx].es : sparks[idx].en;
  });
  if (lessonId)
    fetchNotes(lessonId).then(
      (notes) => {
        const own = notes?.corner?.question;
        if (touched || !own?.en || !own?.es) return;
        sparks = [own, ...TABLE_SPARKS];
        idx = 0;
        q.textContent = es ? own.es : own.en;
      },
      () => {},
    );
  wrap.append(copy, btn);
  return wrap;
}

function lessonShare(id, session, lang) {
  const link = new URL(familyLessonLink(id, { session, lang }), location.origin).href;
  const box = document.createElement("details");
  box.className = "tonight-more tonight-share";
  box.append(safeText("summary", t("Share this lesson", "Compartir esta lección")));

  const label = safeText("label", t("Lesson link", "Enlace de la lección"));
  const input = document.createElement("input");
  input.type = "url";
  input.readOnly = true;
  input.value = link;
  label.append(input);
  input.addEventListener("focus", () => input.select());

  const copy = safeText("button", t("Copy link", "Copiar enlace"), "tonight-share__copy");
  copy.type = "button";
  const status = safeText("p", "", "tonight-share__status");
  status.setAttribute("role", "status");
  const copied = t("Link copied.", "Enlace copiado.");
  const manual = t("Link selected. Use your device’s Copy command.", "Enlace seleccionado. Usa la opción Copiar de tu dispositivo.");
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(link);
      status.textContent = copied;
    } catch {
      input.focus();
      input.select();
      status.textContent = manual;
    }
  });
  const body = document.createElement("div");
  body.className = "tonight-share__body";
  body.append(label, copy, status);
  box.append(body);
  return box;
}

/** Use the authored activity for this session, if it has one in both languages. */
function addHandsOn(parent, page) {
  fetchNotes(page).then((notes) => {
    const activity = notes?.v3?.kitchenTable;
    if (!parent.isConnected || !activity?.en?.trim() || !activity?.es?.trim()) return;
    const box = document.createElement("details");
    box.className = "tonight-more tonight-hands-on";
    box.append(
      safeText("summary", t("Try it away from the screen", "Pruébenlo sin pantalla")),
      safeText("p", t(activity.en, activity.es)),
    );
    parent.before(box);
  }, () => {});
}

let weeks = [];
try {
  const response = await fetch("./weekly-sheet/weeks.json");
  if (!response.ok) throw new Error("schedule unavailable");
  weeks = (await response.json()).weeks || [];
} catch {
  root.replaceChildren(
    safeText(
      "p",
      t(
        "This week’s practice is temporarily unavailable. Please try again.",
        "La práctica de esta semana no está disponible por ahora. Vuelvan a intentarlo.",
      ),
    ),
  );
}
week = weeks.find((item) => item.start === monday) || weeks.find((item) => item.start > monday) || weeks.at(-1);
if (!week) {
  root.replaceChildren(
    safeText(
      "p",
      t(
        "This week’s practice is not available yet.",
        "La práctica de esta semana todavía no está disponible.",
      ),
    ),
  );
} else {
  try {
    const [response, manifestResponse] = await Promise.all([
      fetch("/api/family-connections/published", { cache: "no-store" }),
      fetch("/data/curriculum-manifest.json"),
    ]);
    if (response.ok) {
      const publication = await response.json();
      const manifest = manifestResponse.ok ? await manifestResponse.json() : {};
      const lessons = new Map(
        [...(manifest.lessons || []), ...(manifest.familyHomework || [])].map((lesson) => [
          lesson.id,
          lesson,
        ]),
      );
      const section =
        new URLSearchParams(location.search).get("section") ||
        publication.published?.sections?.find((item) => item.visible !== false)?.id;
      const current = (publication.weeks || []).find(
        (record) =>
          record.sectionId === section && record.week?.startDate === monday && record.publishedAt,
      );
      if (current && week.start === monday) {
        const map = { Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3, Friday: 4 };
        for (const entry of current.week.days || []) {
          const index = map[entry.day];
          if (index == null) continue;
          const day = week.days[index];
          if (day.status === "no-class" || entry.status !== "lesson") continue;
          day.status = "lesson";
          day.lessonId = entry.lessonId;
          const lesson = lessons.get(entry.lessonId);
          const override = current.homeworkOverrides?.[entry.lessonId];
          if (lesson?.title)
            day.title = {
              en: override?.title || lesson.title.en || lesson.title,
              es: override?.titleEs || lesson.title.es || lesson.title.en || lesson.title,
            };
        }
      }
    }
  } catch {
    /* the pacing week remains available offline */
  }
  const plan = planTonight(weeks, today);
  const catalog = lessonCatalog(weeks);
  const finder = document.getElementById("find-lesson");
  let picked = sharedLesson(catalog, new URLSearchParams(location.search));

  const WHY = {
    weekend: ["It is the weekend. If you have a few minutes, look back at a recent lesson.", "Es fin de semana. Si tienen unos minutos, repasen una lección reciente."],
    "no-class": ["No school today. If you have a few minutes, look back at a recent lesson.", "Hoy no hay clases. Si tienen unos minutos, repasen una lección reciente."],
    review: ["Review day. Looking back at a recent lesson is a good fit tonight.", "Día de repaso. Hoy conviene repasar una lección reciente."],
    assessment: ["Test day. Rest is fine. If you want to, look back at a recent lesson.", "Día de examen. Está bien descansar. Si quieren, repasen una lección reciente."],
    ahead: ["Class has not started yet. Here is the first lesson, for a look ahead.", "Las clases aún no empiezan. Esta es la primera lección, para dar un vistazo."],
  };
  const words = (pair) => t(pair[0], pair[1]);
  const titleOf = (choice) => t(choice.title?.en, choice.title?.es || choice.title?.en) || t("Family Math Practice", "Práctica familiar de matemáticas");

  const textLink = (href, text) => {
    const node = safeText("a", text, "secondary");
    node.href = href;
    return node;
  };

  /** The one card at the top: tonight's lesson, or the lesson the family picked below. */
  function paintCard({ focus = false } = {}) {
    globalThis.speechSynthesis?.cancel?.();
    const choice = picked || plan;
    const card = document.createElement("article");
    card.className = "tonight-practice";
    if (!choice) {
      card.append(safeText("h2", t("Family Math Practice", "Práctica familiar de matemáticas")), safeText("p", t("Find any lesson below.", "Busquen cualquier lección abajo."), "tonight-sub"));
    } else {
      const lang = es ? "es" : "en";
      const session = choice.session || 1;
      const number = `${t("Lesson", "Lección")} ${choice.lessonId}${hasSessionTwo(choice.lessonId) ? ` · ${t("Session", "Sesión")} ${session}` : ""}`;
      const kicker = picked
        ? number
        : `${choice.kind === "lesson" ? t("Tonight’s Practice", "Práctica de hoy") : choice.kind === "ahead" ? t("Coming up", "Próximamente") : t("Look back", "Para repasar")} · ${displayDay(choice.date)}`;
      const heading = safeText("h2", titleOf(choice));
      heading.tabIndex = -1;
      const page = session === 2 ? `${baseLesson(choice.lessonId)}-part2` : choice.lessonId;
      const { solved, playing, done } = lessonProgress(page, storage);
      // Most lesson pages can open straight on the first unsolved problem (try-first.js).
      const tryFirst = opensOnProblem(page) && !done;
      // Tonight's Game is the way in, unless the family has already started on the problems.
      const playFirst = playsGame(page) && !done && (playing || !solved);
      card.append(
        safeText("p", kicker, "tonight-kicker"),
        heading,
        safeText(
          "p",
          !picked && choice.kind !== "lesson"
            ? words(WHY[choice.kind === "ahead" ? "ahead" : choice.reason] || WHY["no-class"])
            : playFirst
              ? t(
                  "Pick a way to practice. Both are optional and ungraded.",
                  "Elijan cómo practicar. Las dos opciones son voluntarias y sin calificación.",
                )
              : tryFirst
              ? t("Optional. No grade. Mistakes are OK.", "Opcional. Sin calificación. Está bien equivocarse.")
              : t("Optional and ungraded. A few minutes together is enough.", "Opcional y sin calificación. Unos minutos juntos son suficientes."),
          "tonight-sub",
        ),
      );

      const actions = document.createElement("div");
      actions.className = "tonight-actions";
      const pageHref = lessonPage(choice.lessonId, { session, lang });
      const practiceHref = tryFirst ? withProblemStart(pageHref) : pageHref;
      const practiceLabel = done
        ? t("Open practice again", "Volver a la práctica")
        : solved
          ? t("Continue practice", "Continuar la práctica")
          : t("Try the problems", "Probar los problemas");
      const practiceDetail = solved
        ? t(`${solved} solved on this device`, `${solved} ${solved === 1 ? "resuelto" : "resueltos"} en este dispositivo`)
        : t("Work one problem at a time. Use a hint if you get stuck.", "Resuelvan un problema a la vez. Usen una pista si la necesitan.");
      const gameLabel = playing
        ? t("Keep playing", "Seguir jugando")
        : t("Play tonight’s game", "Jugar el juego de hoy");
      const gameHref = withGameStart(pageHref);
      const pathCard = (href, label, detail, kind, primary) => {
        const link = document.createElement("a");
        link.className = `tonight-path tonight-path--${kind}${primary ? "" : " secondary"}`;
        link.href = href;
        const icon = safeText("span", kind === "game" ? "✦" : "▤", "tonight-path__icon");
        icon.setAttribute("aria-hidden", "true");
        const copy = document.createElement("span");
        copy.append(safeText("strong", label), safeText("span", detail));
        link.append(icon, copy);
        return link;
      };
      const practice = pathCard(practiceHref, practiceLabel, practiceDetail, "practice", !playFirst);
      if (playsGame(page) && !done) {
        const gamePath = pathCard(
          gameHref,
          gameLabel,
          playing
            ? t("Return to your saved round.", "Vuelvan a la ronda guardada.")
            : t("Solve a mystery together or solo. About 3 or 7 minutes.", "Resuelvan un misterio en equipo o a solas. Unos 3 o 7 minutos."),
          "game",
          playFirst,
        );
        actions.append(...(playFirst ? [gamePath, practice] : [practice, gamePath]));
      } else actions.append(practice);
      card.append(actions);

      const help = document.createElement("div");
      help.className = "tonight-help tonight-caregiver";
      help.append(
        safeText("p", t("For grown-ups", "Para personas adultas"), "tonight-caregiver__label"),
        safeText(
          "p",
          t("Ask “How do you know?” and give them time to explain. You don’t need to know the math.", "Pregunten «¿Cómo lo sabes?» y denle tiempo para explicar. No necesitan saber la matemática."),
          "tonight-caregiver__prompt",
        ),
      );
      mountRefresher(help, {
        lessonId: choice.lessonId,
        lang,
        startHref: practiceHref,
        startLabel: practiceLabel,
      });
      const share = lessonShare(choice.lessonId, session, lang);
      card.append(help, share);
      addHandsOn(share, page);

      // Secondary resources stay together below the practice choices.
      const more = document.createElement("details");
      more.className = "tonight-more";
      const links = document.createElement("div");
      links.className = "tonight-more-links";
      if (hasSessionTwo(choice.lessonId))
        links.append(
          textLink(
            familyLessonLink(choice.lessonId, { session: session === 2 ? 1 : 2, lang }),
            session === 2 ? t("Session 1 of this lesson", "Sesión 1 de esta lección") : t("Session 2 of this lesson", "Sesión 2 de esta lección"),
          ),
        );
      links.append(
        textLink(
          `/curriculum/family-connections/math-studio/?lesson=${encodeURIComponent(choice.lessonId)}${es ? "&lang=es" : ""}`,
          t("Explore in Math Studio", "Explorar en el estudio matemático"),
        ),
      );
      if (!picked) {
        const label =
          week.start === monday
            ? t("Print this week’s sheet", "Imprimir la hoja de la semana")
            : week.start > monday
              ? t("Print the next weekly sheet", "Imprimir la próxima hoja semanal")
              : t("Print the last weekly sheet", "Imprimir la última hoja semanal");
        const print = textLink(`./weekly-sheet/downloads/week-${week.start}${es ? "-es" : ""}.pdf`, label);
        print.download = "";
        links.append(print, textLink(`./weekly-sheet/${es ? "?lang=es" : ""}`, t("Full weekly sheet", "Hoja semanal completa")));
      }
      more.append(safeText("summary", t("More ways to use this lesson", "Más formas de usar esta lección")), links);
      card.append(more);

      const others = picked ? (plan ? [plan] : []) : choice.others;
      if (others.length) {
        const row = document.createElement("div");
        row.className = "tonight-others";
        row.append(safeText("p", picked ? t("Or go back to", "O vuelvan a") : t("Or look back at", "O repasen"), "tonight-others-label"));
        for (const other of others) {
          const button = safeText("button", `${other.lessonId} · ${titleOf(other)}`);
          button.type = "button";
          button.addEventListener("click", () => pickLesson(picked ? null : { lessonId: other.lessonId, title: other.title }));
          row.append(button);
        }
        card.append(row);
      }
    }

    const shortcuts = document.createElement("nav");
    shortcuts.className = "tonight-shortcuts";
    shortcuts.setAttribute("aria-label", t("More practice choices", "Más opciones de práctica"));
    if (catalog.size && finder) {
      const find = textLink("#find-lesson", t("Find another lesson", "Buscar otra lección"));
      find.addEventListener("click", (event) => {
        const input = finder.querySelector("input[type=search]");
        if (!input || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        finder.scrollIntoView({ block: "start" });
        input.focus({ preventScroll: true });
      });
      shortcuts.append(find);
    }
    if (recipeLab) {
      const lab = textLink("#recipe-lab", t("Open Recipe Lab", "Abrir el laboratorio de recetas"));
      lab.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        recipeLab.open = true;
        recipeLab.scrollIntoView({ block: "start" });
        recipeLab.querySelector("summary")?.focus({ preventScroll: true });
      });
      shortcuts.append(lab);
    }
    if (shortcuts.childElementCount) card.append(shortcuts);

    if (!picked) {
      const rhythmHead = document.createElement("div");
      rhythmHead.className = "tonight-rhythm-head";
      rhythmHead.append(safeText("h3", t("This week", "Esta semana")), safeText("span", "", "tonight-rhythm-badge"));
      const strip = document.createElement("div");
      strip.className = "tonight-progress";
      card.append(rhythmHead, strip, buildSparkCard(choice?.lessonId));
    }
    const resume = picked ? null : resumeBar(choice);
    root.replaceChildren(...(resume ? [resume] : []), card);
    paintProgress();
    paintReplay();
    if (choice) mountVocabPeek(card, choice.lessonId);
    if (focus) {
      root.scrollIntoView({ block: "start" });
      card.querySelector("h2").focus({ preventScroll: true });
    }
  }

  /** A lesson this device started and did not finish, unless it is the one already on the card. */
  function resumeBar(choice) {
    const open = unfinishedLesson(storage);
    if (!open || (choice && open.id === (choice.session === 2 ? `${choice.lessonId}-part2` : choice.lessonId))) return null;
    const lesson = [...catalog.values()].flat().find((item) => item.id === baseLesson(open.id));
    const link = document.createElement("a");
    link.className = "tonight-resume";
    const openHref = lessonPage(open.id, { session: open.id.endsWith("-part2") ? 2 : 1, lang: es ? "es" : "en" });
    link.href = open.playing ? withGameStart(openHref) : opensOnProblem(open.id) ? withProblemStart(openHref) : openHref;
    link.append(
      safeText("strong", t("Pick up where you left off", "Sigan donde se quedaron")),
      safeText(
        "span",
        `${baseLesson(open.id)}${lesson ? ` · ${t(lesson.title.en, lesson.title.es || lesson.title.en)}` : ""} · ${open.playing ? t("game started", "juego empezado") : t(`${open.solved} solved`, `${open.solved} ${open.solved === 1 ? "resuelto" : "resueltos"}`)}`,
      ),
    );
    return link;
  }

  function pickLesson(choice) {
    picked = choice;
    paintCard({ focus: true });
  }
  function paintFinder() {
    if (!finder) return;
    mountFinder(finder, {
      units: catalog,
      unitNames: UNIT_NAMES,
      lang: es ? "es" : "en",
      storage,
      onPick: (lesson) => pickLesson({ lessonId: lesson.id, title: lesson.title }),
    });
  }
  paintCard();
  paintFinder();

  // The language switch repaints the posted week in place; the card and the finder change with it.
  document.getElementById("language-switch")?.addEventListener("click", (event) => {
    const code = event.target.closest?.("[data-lang]")?.dataset.lang;
    if (!code || (code === "es") === es) return;
    es = code === "es";
    paintCard();
    paintFinder();
  });
}
