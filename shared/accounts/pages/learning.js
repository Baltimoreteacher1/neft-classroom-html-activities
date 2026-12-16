// /connect/learning/: a student's own page. One next step first; everything else is a tab away.
// A guardian who picked a child sees the same page for that child, without the parts only a student may do.
import { createSync } from "../sync.js";
import {
  $,
  api,
  BANDS,
  choose,
  DOMAIN,
  day,
  esc,
  field,
  focusOn,
  onLanguage,
  patchMark,
  problem,
  readMark,
  say,
  sending,
  t,
  titleOf,
  when,
} from "./kit.js";

const app = $("#acct");
const mark = readMark();
const guardian = mark?.role === "family";
const viewing = guardian && Boolean(mark.viewing);
const learnerId = guardian ? (mark.viewing ?? mark.learner) : undefined;
const who = learnerId ? `learnerId=${learnerId}` : "";
let home = null;
let account = null;
let names = new Map();
let tab = "today";
let task = null;

const band = () => home.learner.preferences.band ?? home.classes[0]?.gradeBand ?? "6-8";
const young = () => band() === "K-2";
const nameOf = (row) =>
  row.activityId.startsWith("lab:") ? (names.get(row.activityId) ?? row.title) : titleOf(row);
const isDone = (a) =>
  a.status === "reviewed" || a.status === "submitted" || (!a.needsSubmission && a.completedAt);

/* ---------- the one next step ---------- */
function nextStep() {
  const waiting = home.assignments.filter((a) => !isDone(a));
  const revise = waiting.find((a) => a.status === "revise");
  if (revise)
    return {
      kind: "revise",
      title: titleOf(revise),
      text: t(
        "Your teacher wrote back. Read the note and make it better.",
        "Tu maestro te respondió. Lee la nota y mejora tu trabajo.",
      ),
      button: t("Read the note", "Leer la nota"),
      task: revise.id,
    };
  if (waiting.length) {
    const a = waiting[0];
    const started = a.practicedAt;
    return {
      kind: "assigned",
      title: titleOf(a),
      text: a.completedAt
        ? t("You finished it. Now turn it in.", "Ya terminaste. Ahora entrégalo.")
        : a.dueAt
          ? `${t("Due", "Entrega")} ${day(a.dueAt)}`
          : t("From your teacher", "De tu maestro"),
      button: a.completedAt
        ? t("Turn it in", "Entregar")
        : started
          ? t("Keep going", "Seguir")
          : t("Start", "Empezar"),
      task: a.id,
    };
  }
  const open = home.evidence.find((e) => !e.completedAt && e.href);
  if (open)
    return {
      kind: "open",
      title: nameOf(open),
      text: t("You started this. Your work is saved.", "Empezaste esto. Tu trabajo está guardado."),
      button: t("Keep going", "Seguir"),
      href: open.href,
    };
  const start = {
    "K-2": [
      "/practice/early-primary/",
      t("Pictures, sounds and stories", "Dibujos, sonidos y cuentos"),
    ],
    "3-5": [
      "/practice/grades-4-5/",
      t("Practice for grades 4 and 5", "Práctica para 4.º y 5.º grado"),
    ],
    "6-8": [
      "/practice/grades-6-8/",
      t("Practice for grades 6 to 8", "Práctica para 6.º a 8.º grado"),
    ],
  }[band()] ?? ["/practice/", t("Practice", "Práctica")];
  return {
    kind: "explore",
    title: start[1],
    text: t("Pick something new to try.", "Elige algo nuevo para probar."),
    button: t("Choose an activity", "Elegir una actividad"),
    href: start[0],
  };
}
const nextHtml = (
  n,
) => `<section class="ac-next" aria-labelledby="next-title"><p class="ac-next-kicker">${n.kind === "explore" ? t("Try next", "Prueba esto") : t("Do this next", "Haz esto ahora")}</p>
  <h2 id="next-title">${esc(n.title)}</h2><p>${esc(n.text)}</p>
  <div class="ac-actions">${n.task ? `<button type="button" class="btn ac-go" data-task="${esc(n.task)}">${n.button}</button>` : `<a class="btn ac-go" href="${esc(n.href)}">${n.button}</a>`}
  ${young() && "speechSynthesis" in window ? `<button type="button" class="btn secondary ac-hear" data-hear="${esc(`${n.title}. ${n.text}`)}">${t("Hear it", "Escuchar")}</button>` : ""}</div></section>`;

const stateOf = (a) =>
  a.status === "revise"
    ? t("Make it better", "Mejóralo")
    : a.status === "reviewed"
      ? t("Your teacher read it", "Tu maestro lo leyó")
      : a.status === "submitted"
        ? t("Turned in", "Entregado")
        : a.completedAt
          ? a.needsSubmission
            ? t("Finished, not turned in", "Terminado, sin entregar")
            : t("Finished", "Terminado")
          : a.practicedAt
            ? t("Started", "Empezado")
            : t("Not started", "Sin empezar");
const assignmentRow = (
  a,
) => `<li class="ac-row"><div><strong>${esc(titleOf(a))}</strong><span class="ac-meta">${esc([stateOf(a), a.dueAt && !isDone(a) ? `${t("due", "entrega")} ${day(a.dueAt)}` : "", a.newFeedback ? t("new note", "nota nueva") : ""].filter(Boolean).join(" · "))}</span></div>
  <button type="button" class="btn small ${isDone(a) ? "secondary" : ""}" data-task="${esc(a.id)}" aria-label="${esc(`${t("Open", "Abrir")}: ${titleOf(a)}`)}">${t("Open", "Abrir")}</button></li>`;

function todayView() {
  const open = home.assignments.filter((a) => !isDone(a));
  const done = home.assignments.filter(isDone);
  const explore = [
    [
      "/access-practice-lab/students",
      t("Practice Lab", "Laboratorio de práctica"),
      t("Listen, speak, read and write", "Escuchar, hablar, leer y escribir"),
    ],
    [
      "/access-practice-lab/games",
      t("Games", "Juegos"),
      t("Play with words", "Juega con palabras"),
    ],
    [
      "/access-practice-lab/book-studio",
      t("Make a book", "Crear un libro"),
      t("Write and draw your own", "Escribe y dibuja el tuyo"),
    ],
    [
      "/math/fluency-lab/",
      t("Math", "Matemáticas"),
      t("Numbers and words together", "Números y palabras juntos"),
    ],
  ];
  return `${nextHtml(nextStep())}
  ${
    home.classes.some((c) => c.kind === "class") || home.assignments.length
      ? `<section aria-labelledby="as-title"><h2 id="as-title">${t("My assignments", "Mis actividades")}</h2>
    ${open.length ? `<ul class="ac-rows">${open.map(assignmentRow).join("")}</ul>` : `<p>${t("Nothing to do from your teacher right now.", "No hay tareas de tu maestro por ahora.")}</p>`}
    ${done.length ? `<details><summary>${t("Done", "Terminadas")} (${done.length})</summary><ul class="ac-rows">${done.map(assignmentRow).join("")}</ul></details>` : ""}</section>`
      : ""
  }
  <section aria-labelledby="ex-title"><h2 id="ex-title">${t("Explore and practice", "Explorar y practicar")}</h2><ul class="ac-tiles">${explore.map(([href, name, text]) => `<li><a href="${href}"><strong>${name}</strong><span>${text}</span></a></li>`).join("")}</ul></section>
  <section aria-labelledby="fam-title"><h2 id="fam-title">${t("Learn with your family", "Aprende con tu familia")}</h2><p><a href="/access-practice-lab/family-start">${t("Find something to do together at home", "Busquen algo para hacer juntos en casa")}</a> · <a href="/access-guide/families/resources/">${t("Pages to print", "Páginas para imprimir")}</a></p></section>`;
}

function progressView() {
  const finished = home.evidence.filter((e) => e.completedAt);
  const days = new Set(home.evidence.map((e) => new Date(e.updatedAt).toDateString())).size;
  const versions = home.assignments.filter((a) => a.attempt > 1).length;
  const skills = ["listening", "speaking", "reading", "writing"].map((d) => [
    d,
    finished.filter((e) => e.domain === d).length,
  ]);
  const most = Math.max(1, ...skills.map(([, n]) => n));
  const marks = [
    finished.length
      ? t(
          `${finished.length} ${finished.length === 1 ? "activity" : "activities"} finished`,
          `${finished.length} ${finished.length === 1 ? "actividad terminada" : "actividades terminadas"}`,
        )
      : "",
    days
      ? t(
          `Practiced on ${days} ${days === 1 ? "day" : "days"}`,
          `Practicaste ${days} ${days === 1 ? "día" : "días"}`,
        )
      : "",
    versions
      ? t(
          `Made ${versions} ${versions === 1 ? "piece" : "pieces"} of work better`,
          `Mejoraste ${versions} ${versions === 1 ? "trabajo" : "trabajos"}`,
        )
      : "",
    skills.every(([, n]) => n) ? t("Used all four skills", "Usaste las cuatro destrezas") : "",
  ].filter(Boolean);
  if (!home.evidence.length && !home.work.length)
    return `<section class="ac-panel"><h2>${t("My progress", "Mi progreso")}</h2><p>${t("Finish one activity and it will show here.", "Termina una actividad y aparecerá aquí.")}</p><a class="btn" href="/practice/">${t("Choose an activity", "Elegir una actividad")}</a></section>`;
  return `<section aria-labelledby="pr-title"><h2 id="pr-title">${t("What I finished", "Lo que terminé")}</h2>
    <dl class="ac-skills">${skills.map(([d, n]) => `<div><dt>${DOMAIN[d]()}</dt><dd><span class="ac-bar" data-size="${Math.round((n / most) * 10)}" aria-hidden="true"></span>${n}</dd></div>`).join("")}</dl>
    <p class="muted">${t("These are activities you finished. They are not a test score.", "Son actividades que terminaste. No son la nota de una prueba.")}</p></section>
  ${marks.length ? `<section aria-labelledby="ach-title"><h2 id="ach-title">${t("Achievements", "Logros")}</h2><ul class="ac-marks">${marks.map((m) => `<li>${m}</li>`).join("")}</ul></section>` : ""}
  <section aria-labelledby="wk-title"><h2 id="wk-title">${t("My work", "Mi trabajo")}</h2><ul class="ac-rows">${home.evidence
    .slice(0, 30)
    .map(
      (e) =>
        `<li class="ac-row"><div><strong>${esc(nameOf(e))}</strong><span class="ac-meta">${esc([DOMAIN[e.domain]?.(), e.completedAt ? t("finished", "terminada") : t("started", "empezada"), e.total ? t(`${e.correct} of ${e.total} right`, `${e.correct} de ${e.total} correctas`) : "", day(e.updatedAt)].filter(Boolean).join(" · "))}</span></div>${e.href ? `<a class="btn small secondary" href="${esc(e.href)}" aria-label="${esc(`${t("Open", "Abrir")}: ${nameOf(e)}`)}">${t("Open", "Abrir")}</a>` : ""}</li>`,
    )
    .join("")}</ul>
    ${home.work.length ? `<p class="muted">${t("Games, books and other work you saved open where you left them.", "Los juegos, libros y otros trabajos guardados se abren donde los dejaste.")}</p>` : ""}</section>`;
}

function settingsView() {
  const p = home.learner.preferences;
  return `<section class="ac-panel"><h2>${t("Settings", "Ajustes")}</h2><form data-form="settings" class="ac-form">
    ${choose(
      t("Language", "Idioma"),
      "lang",
      [
        ["en", "English"],
        ["es", "Español"],
      ],
      document.documentElement.lang === "es" ? "es" : "en",
    )}
    ${choose(t("Page style", "Estilo de página"), "band", BANDS(), band())}
    ${choose(
      t("Text size", "Tamaño del texto"),
      "text",
      [
        ["normal", t("Regular", "Normal")],
        ["large", t("Large", "Grande")],
      ],
      p.text ?? "normal",
    )}
    <button class="btn" type="submit">${t("Save settings", "Guardar ajustes")}</button></form>
    <p class="muted">${t("More reading and color choices are under Display at the top of the page.", "Hay más opciones de lectura y color en Pantalla, arriba.")}</p></section>
  ${
    guardian
      ? ""
      : `<section class="ac-panel"><h2>${t("Change my PIN", "Cambiar mi PIN")}</h2><form data-form="pin" class="ac-form">
    ${field(t("PIN now", "PIN actual"), "pin", { type: "password", attrs: 'required inputmode="numeric" maxlength="4" autocomplete="off"' })}
    ${field(t("New PIN (4 numbers)", "PIN nuevo (4 números)"), "newPin", { type: "password", attrs: 'required inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off"' })}
    <button class="btn" type="submit">${t("Change PIN", "Cambiar PIN")}</button></form></section>
  <section class="ac-panel"><h2>${t("Join another class", "Unirme a otra clase")}</h2><form data-form="join" class="ac-form">
    ${field(t("Class code", "Código de clase"), "code", { attrs: 'required maxlength="12" autocomplete="off" autocapitalize="characters"' })}
    <button class="btn secondary" type="submit">${t("Ask to join", "Pedir unirme")}</button></form></section>`
  }`;
}

/* ---------- one assignment ---------- */
const KIND = {
  writing: () => t("Writing", "Escritura"),
  plan: () => t("Plan", "Plan"),
  "spoken-notes": () => t("What you said", "Lo que dijiste"),
  retell: () => t("Retell", "Volver a contar"),
  notes: () => t("Notes", "Notas"),
  answer: () => t("Answer", "Respuesta"),
  reflection: () => t("Reflection", "Reflexión"),
  transfer: () => t("New task", "Tarea nueva"),
};
export const RUBRIC = {
  meaning: () => t("The message is clear", "El mensaje es claro"),
  details: () => t("Details and reasons", "Detalles y razones"),
  language: () => t("Words and sentences", "Palabras y oraciones"),
  conventions: () => t("Spelling and punctuation", "Ortografía y puntuación"),
};
const LEVELS = () => [
  "",
  t("Starting", "Comenzando"),
  t("Growing", "Avanzando"),
  t("Strong", "Fuerte"),
  t("Very strong", "Muy fuerte"),
];
const SUPPORT = {
  more: () =>
    t(
      "Use as much help as you want: word banks, sentence starters and read aloud.",
      "Usa toda la ayuda que quieras: bancos de palabras, inicios de oración y lectura en voz alta.",
    ),
  some: () =>
    t(
      "Try first. Then use help if you need it.",
      "Intenta primero. Luego usa ayuda si la necesitas.",
    ),
  independent: () => t("Try this one on your own.", "Intenta hacerlo sin ayuda."),
};

function taskView() {
  const { assignment: a, work, versions } = task;
  const last = versions.at(-1);
  const may =
    !guardian && a.needsSubmission && (!last || (a.allowResubmit && last.status !== "submitted"));
  const notes = versions
    .flatMap((v) => v.feedback.map((f) => ({ ...f, attempt: v.attempt })))
    .reverse();
  return `<p><button type="button" class="ac-link" data-tab="today">${t("Back to My Learning", "Volver a Mi aprendizaje")}</button></p>
  <section class="ac-next"><p class="ac-next-kicker">${esc([DOMAIN[a.domain]?.(), a.dueAt ? `${t("due", "entrega")} ${day(a.dueAt)}` : ""].filter(Boolean).join(" · "))}</p><h2 tabindex="-1">${esc(titleOf(a))}</h2>
    ${a.instructions ? `<p class="ac-keep">${esc(a.instructions)}</p>` : ""}${SUPPORT[a.support] ? `<p>${SUPPORT[a.support]()}</p>` : ""}
    <div class="ac-actions"><button type="button" class="btn ac-go" data-open>${a.practicedAt ? t("Keep going", "Seguir") : t("Start", "Empezar")}</button></div></section>
  ${
    notes.length
      ? `<section aria-labelledby="fb-title"><h2 id="fb-title">${t("Notes from your teacher", "Notas de tu maestro")}</h2>${notes
          .map(
            (f) =>
              `<article class="ac-panel ac-feedback"><p class="ac-meta">${esc(when(f.createdAt))} · ${t("about version", "sobre la versión")} ${f.attempt}</p>${f.body ? `<p class="ac-keep">${esc(f.body)}</p>` : ""}${
                Object.keys(f.rubric).length
                  ? `<dl class="ac-rubric">${Object.entries(f.rubric)
                      .map(
                        ([k, v]) =>
                          `<div><dt>${RUBRIC[k]?.() ?? ""}</dt><dd>${LEVELS()[v]}</dd></div>`,
                      )
                      .join("")}</dl>`
                  : ""
              }</article>`,
          )
          .join("")}</section>`
      : ""
  }
  <section aria-labelledby="send-title"><h2 id="send-title">${may ? t("Turn it in", "Entregar") : t("My work", "Mi trabajo")}</h2>
    ${work.length ? `<p>${may ? t("Your teacher will see this:", "Tu maestro verá esto:") : t("Saved so far:", "Guardado hasta ahora:")}</p>${workHtml(work)}` : `<p>${a.level === "full" ? t("Your answers will show here after you start.", "Tus respuestas aparecerán aquí cuando empieces.") : a.level === "save" ? t("This activity saves your place. Your teacher cannot see inside it, so tell them what you did.", "Esta actividad guarda tu avance. Tu maestro no puede ver lo que hiciste, así que cuéntaselo.") : t("This activity does not save your answers. Tell your teacher what you did.", "Esta actividad no guarda tus respuestas. Cuéntale a tu maestro lo que hiciste.")}</p>`}
    ${may ? `<form data-form="submit" class="ac-form"><label class="ac-field"><span>${last ? t("What did you change?", "¿Qué cambiaste?") : t("Note to your teacher (you can skip this)", "Nota para tu maestro (puedes dejarla vacía)")}</span><textarea name="response" rows="4" maxlength="8000"></textarea></label><button class="btn" type="submit">${last ? t("Turn in the new version", "Entregar la versión nueva") : t("Turn it in", "Entregar")}</button></form>` : ""}
    ${guardian && a.needsSubmission ? `<p class="muted">${t("Only the student can turn work in, with their own card.", "Solo el estudiante puede entregar el trabajo, con su propia tarjeta.")}</p>` : ""}
    ${last?.status === "submitted" ? `<p class="ac-note">${t("Submitted", "Entregado")} ${esc(when(last.submittedAt))}. ${t("Your teacher has not read it yet.", "Tu maestro todavía no lo ha leído.")}</p>` : ""}</section>
  ${versions.length ? `<details><summary>${t("What I turned in", "Lo que entregué")} (${versions.length})</summary>${versions.map((v) => `<article class="ac-panel"><h3>${t("Version", "Versión")} ${v.attempt}</h3>${v.response ? `<p class="ac-keep">${esc(v.response)}</p>` : ""}${workHtml(v.work.items)}</article>`).join("")}</details>` : ""}`;
}
const workHtml = (items) =>
  items
    .map(
      (i) =>
        `<figure class="ac-work"><figcaption>${KIND[i.kind]?.() ?? ""}</figcaption><blockquote class="ac-keep">${esc(i.text)}</blockquote></figure>`,
    )
    .join("");

/* ---------- drawing ---------- */
const TABS = () => [
  ["today", t("Today", "Hoy")],
  ["progress", t("My progress", "Mi progreso")],
  ...(viewing ? [] : [["settings", t("Settings", "Ajustes")]]),
];
const VIEW = { today: todayView, progress: progressView, settings: settingsView, task: taskView };
function draw({ focus = "" } = {}) {
  document.body.classList.toggle("ac-young", young());
  document.body.classList.toggle("ac-large", home.learner.preferences.text === "large");
  $("[data-acct-name]").textContent = home.learner.alias;
  const classes = home.classes
    .filter((c) => c.kind === "class")
    .map((c) => [c.name, c.section].filter(Boolean).join(" · "));
  app.innerHTML = `${guardian ? `<p class="ac-note">${t("You are looking at", "Está viendo el trabajo de")} ${esc(home.learner.alias)}. <a href="/connect/family/">${t("Choose another child", "Elegir otro niño")}</a></p>` : ""}
  ${!guardian && account?.mustChange && tab === "today" ? `<p class="ac-note">${t("Your teacher picked your PIN.", "Tu maestro eligió tu PIN.")} <button type="button" class="ac-link" data-tab="settings">${t("Pick your own", "Elige el tuyo")}</button></p>` : ""}
  <nav class="ac-tabs" aria-label="${t("My Learning", "Mi aprendizaje")}">${TABS()
    .map(
      ([id, name]) =>
        `<button type="button" data-tab="${id}"${tab === id ? ' aria-current="page"' : ""}>${name}</button>`,
    )
    .join(
      "",
    )}${classes.length ? `<span class="ac-meta">${esc(classes.join(", "))}</span>` : ""}</nav>
  <div class="ac-view">${VIEW[tab]()}</div>`;
  for (const bar of app.querySelectorAll("[data-size]"))
    bar.style.setProperty("--size", bar.dataset.size);
  if (focus) focusOn($(focus, app));
}
async function openTask(id) {
  const result = await api(
    `learn/assignment?${new URLSearchParams({ assignmentId: id })}${who && `&${who}`}`,
  );
  if (!result.ok) return problem(result.error);
  task = result;
  tab = "task";
  history.replaceState(null, "", `#task=${id}`);
  draw({ focus: "h2" });
  if (!guardian && result.versions.some((v) => v.feedback.some((f) => !f.seenAt)))
    void api("learn/feedback-seen", { assignmentId: id });
}
async function load() {
  const result = await api(`learn/home${who && `?${who}`}`);
  if (!result.ok) {
    if (result.status === 401) location.replace("/connect/#expired");
    else {
      app.innerHTML = `<section class="ac-panel"><p>${t("We could not load your page.", "No pudimos cargar tu página.")}</p><button type="button" class="btn" data-again>${t("Try again", "Intentar otra vez")}</button></section>`;
      problem(result.error);
    }
    return false;
  }
  home = result;
  return true;
}

app.addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.hasAttribute("data-again")) return location.reload();
  if (button.dataset.hear) {
    speechSynthesis.cancel();
    const words = new SpeechSynthesisUtterance(button.dataset.hear);
    words.lang = document.documentElement.lang === "es" ? "es-US" : "en-US";
    words.rate = 0.9;
    speechSynthesis.speak(words);
  }
  if (button.dataset.task) await openTask(button.dataset.task);
  if (button.dataset.tab) {
    tab = button.dataset.tab;
    say("");
    history.replaceState(null, "", tab === "today" ? location.pathname : `#${tab}`);
    if (tab !== "settings") await load();
    draw({ focus: `[data-tab="${tab}"]` });
  }
  if (button.hasAttribute("data-open")) {
    const a = task.assignment;
    sessionStorage.setItem("tlp-account-tab", JSON.stringify({ id: a.id, title: titleOf(a) }));
    const level = { more: "l1_2", some: "l3_4", independent: "l5_6" }[a.support];
    if (level) localStorage.setItem("lp:my-level", level);
    location.assign(a.href);
  }
});
app.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const body = Object.fromEntries(new FormData(form));
  void sending(form, async () => {
    if (form.dataset.form === "submit") {
      form.dataset.mutation ||= crypto.randomUUID();
      const result = await api("learn/submit", {
        assignmentId: task.assignment.id,
        response: body.response,
        mutationId: form.dataset.mutation,
      });
      if (!result.ok) return problem(result.error);
      sessionStorage.removeItem("tlp-account-tab");
      await load();
      await openTask(task.assignment.id);
      say(t("Submitted. Your teacher can see it now.", "Entregado. Tu maestro ya puede verlo."));
    }
    if (form.dataset.form === "pin") {
      const result = await api("pin/change", body);
      if (!result.ok) return problem(result.error);
      account.mustChange = false;
      form.reset();
      say(
        t(
          "Your PIN is changed. Use the new one next time.",
          "Tu PIN cambió. Usa el nuevo la próxima vez.",
        ),
      );
    }
    if (form.dataset.form === "join") {
      const result = await api("join", { code: body.code });
      if (!result.ok) return problem(result.error);
      form.reset();
      say(
        t(
          "Asked. The class will show here when the teacher says yes.",
          "Pedido enviado. La clase aparecerá cuando el maestro acepte.",
        ),
      );
    }
    if (form.dataset.form === "settings") {
      const result = await api("learn/preferences", {
        preferences: body,
        ...(learnerId ? { learnerId } : {}),
      });
      if (!result.ok) return problem(result.error);
      home.learner.preferences = result.preferences;
      if (body.lang !== document.documentElement.lang) {
        useLanguage(body.lang);
        return location.reload();
      }
      draw({ focus: "h2" });
      say(t("Settings saved.", "Ajustes guardados."));
    }
  });
});
function useLanguage(lang) {
  localStorage.setItem("lp:lang", JSON.stringify(lang));
  const key = "accessPracticeLab:v1:prefs";
  const prefs = JSON.parse(localStorage.getItem(key) || "{}") || {};
  localStorage.setItem(key, JSON.stringify({ ...prefs, lang, langChosen: true }));
}

async function start() {
  if (!mark || mark.role === "teacher") return location.replace("/connect/");
  if (guardian && !learnerId) return location.replace("/connect/family/");
  if (!viewing) {
    // Send what the last activity saved before asking what the account has.
    const sync = createSync({ learnerId, onEnded: () => location.replace("/connect/#expired") });
    await sync.pull();
    await sync.flush();
    sync.stop();
  }
  const [ok, me] = await Promise.all([load(), api("account")]);
  account = me;
  if (!ok) return;
  const wanted = home.learner.preferences.lang;
  if (
    !guardian &&
    (wanted === "es" || wanted === "en") &&
    !localStorage.getItem("lp:lang") &&
    wanted !== document.documentElement.lang
  ) {
    useLanguage(wanted);
    return location.reload();
  }
  patchMark({ at: Date.now() });
  if (home.evidence.some((e) => e.activityId.startsWith("lab:")))
    names = new Map(
      (
        await fetch("/shared/accounts/activities.json")
          .then((r) => r.json())
          .catch(() => ({ items: [] }))
      ).items,
    );
  const [key, value] = location.hash.slice(1).split("=");
  if (VIEW[key] && key !== "task") tab = key;
  draw();
  if (key === "task") await openTask(decodeURIComponent(value ?? ""));
  onLanguage(() => draw());
}
addEventListener("pageshow", (event) => event.persisted && location.reload());
void start();
