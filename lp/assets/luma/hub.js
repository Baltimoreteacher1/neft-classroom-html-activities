// "Explore Luma": everything Luma can do on one screen, a library of every lesson, role play and family activity
// (searchable, with saved items), and the family's progress and badges. Opened from the header's Explore button.
// It only reads ids the family already chose (prefs.done, prefs.saved) and today's date; it stores nothing new.
// ctx: { lang, mode, stage, prefs, say(bi, state), speakEn(text), canSpeakEn, onExit(), open(action, from),
//        toggleSave(id) }
import { pick } from "./contract.js";
import { iconSvg } from "./icons.js";
import { BADGES, earned, KINDS, library, progress, today } from "./journey.js";
import { LEVELS } from "./studio.js";
import { el, put, t } from "./ui.js";

const T = {
  title: { en: "Explore Luma", es: "Explorar Luma" },
  explore: { en: "Explore", es: "Explorar" },
  library: { en: "Library", es: "Biblioteca" },
  progress: { en: "Progress", es: "Progreso" },
  today: { en: "Today's idea", es: "La idea de hoy" },
  phrase: { en: "English for today", es: "Inglés para hoy" },
  start: { en: "Start", es: "Empezar" },
  listen: { en: "Listen", es: "Escuchar" },
  lessons: { en: "Visual lessons", es: "Lecciones visuales" },
  scenarios: { en: "English role plays", es: "Prácticas de conversación" },
  activities: { en: "Family activities", es: "Actividades en familia" },
  saved: { en: "Saved", es: "Guardado" },
  agent: { en: "Personal English Studio", es: "Estudio Personal de Inglés" },
  agentSub: {
    en: "Guided daily path, visual sentence lab, speak & shadow coach, cognates, and real-life help.",
    es: "Plan diario guiado, laboratorio de oraciones, práctica de voz, cognados y ayuda diaria.",
  },
  coach: { en: "Coach me now", es: "Ayúdeme ahora" },
  coachSub: {
    en: "Pick time and grade; Luma picks one activity.",
    es: "Elija tiempo y grado; Luma escoge una actividad.",
  },
  school: { en: "Write to the school", es: "Escribir a la escuela" },
  schoolSub: {
    en: "A ready message to copy or share.",
    es: "Un mensaje listo para copiar o compartir.",
  },
  phrases: { en: "School phrasebook", es: "Frases para la escuela" },
  phrasesSub: {
    en: "Say it in English, or show it at the office.",
    es: "Dígalo en inglés o muéstrelo en la oficina.",
  },
  letter: { en: "Read a school letter", es: "Leer una carta de la escuela" },
  letterSub: {
    en: "Paste or upload it; Luma marks what to do and when.",
    es: "Péguela o súbala; Luma marca qué hacer y cuándo.",
  },
  meeting: { en: "My meeting card", es: "Mi tarjeta para la reunión" },
  meetingSub: {
    en: "Questions for the teacher, ready to show.",
    es: "Preguntas para el maestro, listas para mostrar.",
  },
  read: { en: "Read Together", es: "Leer juntos" },
  readSub: {
    en: "Stories that light up word by word as Luma reads.",
    es: "Cuentos que se iluminan palabra por palabra mientras Luma lee.",
  },
  report: { en: "Understand a score report", es: "Entender un reporte de puntajes" },
  reportSub: {
    en: "Plain words for each number, and what to do at home.",
    es: "Palabras sencillas para cada número, y qué hacer en casa.",
  },
  homework: { en: "Homework helper", es: "Ayuda con la tarea" },
  homeworkSub: {
    en: "What 'compare', 'justify' or 'estimate' asks your child to do.",
    es: "Qué le piden 'comparar', 'justificar' o 'estimar' a su hijo o hija.",
  },
  talk: { en: "Talk Time", es: "Hora de hablar" },
  talkSub: {
    en: "Question cards for dinner or the car, any language.",
    es: "Tarjetas con preguntas para la cena o el carro, en cualquier idioma.",
  },
  week: { en: "Plan our week", es: "Planear nuestra semana" },
  weekSub: {
    en: "Five short activities, printed or in your calendar.",
    es: "Cinco actividades cortas, impresas o en su calendario.",
  },
  tour: { en: "Tour the site", es: "Recorrer el sitio" },
  tourSub: { en: "Luma shows you where things are.", es: "Luma le muestra dónde están las cosas." },
  progSub: { en: "Badges for what you do together.", es: "Insignias por lo que hacen juntos." },
  savedSub: { en: "Things you starred.", es: "Lo que marcó con estrella." },
  of: { en: "{d} of {n} done", es: "{d} de {n} hechas" },
  search: { en: "Search the library", es: "Buscar en la biblioteca" },
  searchPh: { en: "Search: kitchen, reading, doctor…", es: "Buscar: cocina, leer, doctor…" },
  showing: { en: "{n} shown", es: "{n} en la lista" },
  none: {
    en: "Nothing here yet. Try other words, or another list.",
    es: "Todavía no hay nada aquí. Pruebe otras palabras u otra lista.",
  },
  noneSaved: {
    en: "Tap the star next to anything to keep it here.",
    es: "Toque la estrella junto a cualquier cosa para guardarla aquí.",
  },
  done: { en: "Done", es: "Hecho" },
  save: { en: "Save", es: "Guardar" },
  min: { en: "{n} min", es: "{n} min" },
  total: {
    en: "You have finished {n} things with Luma.",
    es: "Ha terminado {n} cosas con Luma.",
  },
  total1: {
    en: "You have finished your first thing with Luma.",
    es: "Ha terminado su primera cosa con Luma.",
  },
  zero: {
    en: "Nothing finished yet. Every lesson, role play or activity you finish shows up here.",
    es: "Todavía nada terminado. Cada lección, práctica o actividad que termine aparece aquí.",
  },
  badges: { en: "Badges", es: "Insignias" },
  privacy: {
    en: "Kept only on this device: which things you finished, never what anyone typed or said. Forget everything in Settings clears it.",
    es: "Se guarda solo en este dispositivo: qué cosas terminó, nunca lo que alguien escribió o dijo. Borrar todo en Ajustes lo elimina.",
  },
  hello: {
    en: "Here is everything we can do together.",
    es: "Aquí está todo lo que podemos hacer juntos.",
  },
};
const txt = (k, l, vars = {}) =>
  pick(T[k], l).replace(/\{(\w+)\}/g, (_, v) => String(vars[v] ?? ""));
const ico = (name) => el("span.luma-ico", { svg: iconSvg(name), "aria-hidden": "true" });
const GOALS = {
  talk: { en: "Talking", es: "Conversar" },
  read: { en: "Reading", es: "Leer" },
  write: { en: "Writing", es: "Escribir" },
  math: { en: "Math", es: "Matemáticas" },
  words: { en: "New words", es: "Palabras nuevas" },
  listen: { en: "Listening", es: "Escuchar" },
};
const TABS = ["explore", "library", "progress"];

/** A progress ring (fixed SVG template; only numbers go in). */
function ring(doneN, total, label) {
  const C = 2 * Math.PI * 26;
  const len = total ? (C * doneN) / total : 0;
  return el(
    "figure.luma-ring-stat",
    {},
    el("span.luma-ring-svg", {
      "aria-hidden": "true",
      svg: `<svg viewBox="0 0 64 64" width="72" height="72" focusable="false"><circle cx="32" cy="32" r="26" class="luma-ring-track"/><circle cx="32" cy="32" r="26" class="luma-ring-fill" stroke-dasharray="${len.toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 32 32)"/></svg>`,
    }),
    el("strong.luma-ring-num", { text: `${doneN}/${total}` }),
    el("figcaption", { text: label }),
  );
}

export function openHub(ctx, view = {}) {
  const st = { tab: "explore", lib: "lessons", q: "", ...view };
  const l = ctx.mode === "english" ? "en" : ctx.lang;
  const panelBox = el("div.luma-hub-panel", {
    role: "tabpanel",
    id: "luma-hub-panel",
    tabindex: "-1",
  });
  const tabs = el(
    "div.luma-tabs",
    { role: "tablist", "aria-label": txt("title", l) },
    ...TABS.map((id) =>
      el(
        "button.luma-tab",
        {
          type: "button",
          role: "tab",
          id: `luma-tab-${id}`,
          "aria-controls": "luma-hub-panel",
          "aria-selected": id === st.tab ? "true" : "false",
          tabindex: id === st.tab ? "0" : "-1",
          on: { click: () => switchTo(id, false) },
        },
        ico({ explore: "explore", library: "book", progress: "trophy" }[id]),
        el("span", { text: txt(id, l) }),
      ),
    ),
  );
  tabs.addEventListener("keydown", (e) => {
    const i = TABS.indexOf(st.tab);
    const next = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (next === undefined && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const j =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? TABS.length - 1
          : (i + next + TABS.length) % TABS.length;
    switchTo(TABS[j], true);
  });
  function switchTo(id, focusTab) {
    st.tab = id;
    for (const b of tabs.children) {
      const on = b.id === `luma-tab-${id}`;
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
      if (on && focusTab) b.focus();
    }
    panelBox.setAttribute("aria-labelledby", `luma-tab-${id}`);
    draw();
  }
  const from = () => ({ ...st });

  /* ---------- Explore ---------- */
  function exploreView() {
    const p = progress(ctx.prefs.done);
    const day = today();
    const a = day.activity;
    const card = (icon, title, sub, on, extra = "") =>
      el(
        `button.luma-card-btn${extra}`,
        { type: "button", on: { click: on } },
        el("span.luma-card-ico", {}, ico(icon)),
        el("span.luma-card-text", {}, el("strong", { text: title }), el("span", { text: sub })),
      );
    const bar = (k) =>
      el(
        "span.luma-bar",
        { "aria-hidden": "true" },
        el(`i.w${Math.round((10 * p[k].done) / p[k].total)}`),
      );
    const bankCard = (k, icon, on) => {
      const b = card(icon, txt(k, l), txt("of", l, { d: p[k].done, n: p[k].total }), on);
      b.querySelector(".luma-card-text").append(bar(k));
      return b;
    };
    return [
      el(
        "section.luma-today",
        { "aria-labelledby": "luma-today-h" },
        el("h4", { id: "luma-today-h" }, ico("sun"), txt("today", l)),
        el(
          "div.luma-today-act",
          {},
          el("strong", { text: pick(a.title, l) }),
          el("span.luma-chip", { text: txt("min", l, { n: a.minutes }) }),
          el("p", { lang: l, text: pick(a.why, l) }),
          el(
            "button.luma-btn.luma-primary",
            {
              type: "button",
              on: { click: () => ctx.open({ type: "together", activity: a.id }, from()) },
            },
            txt("start", l),
          ),
        ),
        el(
          "div.luma-today-phrase",
          {},
          el("span.luma-eyebrow", { text: txt("phrase", l) }),
          el("strong", { lang: "en", text: day.phrase.en }),
          l !== "en" ? el("span", { lang: l, text: day.phrase[l] || "" }) : null,
          ctx.canSpeakEn
            ? el(
                "button.luma-tool",
                { type: "button", on: { click: () => ctx.speakEn(day.phrase.en) } },
                ico("listen"),
                el("span", { text: txt("listen", l) }),
              )
            : null,
        ),
      ),
      el(
        "div.luma-cards",
        {},
        bankCard(
          "lessons",
          "book",
          () => (Object.assign(st, { lib: "lessons", q: "" }), switchTo("library")),
        ),
        bankCard("scenarios", "chat", () => ctx.open({ type: "studio" }, from())),
        bankCard(
          "activities",
          "heart",
          () => (Object.assign(st, { lib: "activities", q: "" }), switchTo("library")),
        ),
        card("star", txt("agent", l), txt("agentSub", l), () =>
          ctx.open({ type: "agent" }, from()),
          ".is-new",
        ),
        card("sun", txt("coach", l), txt("coachSub", l), () =>
          ctx.open({ type: "together" }, from()),
        ),
        card("book", txt("homework", l), txt("homeworkSub", l), () => ctx.open({ type: "homework" }, from()), ".is-new"),
        card("chat", txt("talk", l), txt("talkSub", l), () => ctx.open({ type: "talk" }, from()), ".is-new"),
        card("book", txt("read", l), txt("readSub", l), () => ctx.open({ type: "read" }, from()), ".is-new"),
        card("calendar", txt("week", l), txt("weekSub", l), () => ctx.open({ type: "week" }, from()), ".is-new"),
        card("star", txt("report", l), txt("reportSub", l), () => ctx.open({ type: "report" }, from()), ".is-new"),
        card("chat", txt("phrases", l), txt("phrasesSub", l), () => ctx.open({ type: "phrasebook" }, from())),
        card("letter", txt("letter", l), txt("letterSub", l), () =>
          ctx.open({ type: "letter" }, from()),
        ),
        card("clipboard", txt("meeting", l), txt("meetingSub", l), () =>
          ctx.open({ type: "meeting" }, from()),
        ),
        card("school", txt("school", l), txt("schoolSub", l), () =>
          ctx.open({ type: "school" }, from()),
        ),
        card("map", txt("tour", l), txt("tourSub", l), () =>
          ctx.open({ type: "ask", intent: "explore" }),
        ),
        card(
          "star",
          `${txt("saved", l)} (${ctx.prefs.saved.length})`,
          txt("savedSub", l),
          () => (Object.assign(st, { lib: "saved", q: "" }), switchTo("library")),
        ),
        card("trophy", txt("progress", l), txt("progSub", l), () => switchTo("progress")),
      ),
    ];
  }

  /* ---------- Library ---------- */
  const list = el("ul.luma-lib", { role: "list" });
  const count = el("p.luma-lib-count", { role: "status" });
  function drawList() {
    const rows = library(st.lib, st.q, ctx.prefs.saved);
    const done = new Set(ctx.prefs.done);
    count.textContent = txt("showing", l, { n: rows.length });
    if (!rows.length)
      return put(
        list,
        el("li.luma-lib-empty", {
          text: txt(st.lib === "saved" && !st.q ? "noneSaved" : "none", l),
        }),
      );
    put(
      list,
      ...rows.map((r) => {
        const isSaved = ctx.prefs.saved.includes(r.id);
        const meta = [
          done.has(r.id) ? el("span.luma-pill.is-done", {}, ico("check"), txt("done", l)) : null,
          r.minutes ? el("span.luma-pill", { text: txt("min", l, { n: r.minutes }) }) : null,
          r.goal ? el("span.luma-pill", { text: pick(GOALS[r.goal], l) }) : null,
          r.level
            ? el("span.luma-pill", { text: pick(LEVELS.find((x) => x.id === r.level)?.label, l) })
            : null,
        ];
        const action =
          r.kind === "lessons"
            ? { type: "canvas", lesson: r.id }
            : r.kind === "scenarios"
              ? { type: "studio", scenario: r.id }
              : { type: "together", activity: r.id };
        const star = el(
          "button.luma-star",
          {
            type: "button",
            "aria-pressed": isSaved ? "true" : "false",
            "aria-label": `${txt("save", l)}: ${pick(r.title, l)}`,
            title: txt("save", l),
            on: {
              click: () => {
                ctx.toggleSave(r.id);
                drawList();
                list.querySelector(`[data-star="${r.id}"]`)?.focus();
              },
            },
            "data-star": r.id,
          },
          ico("star"),
        );
        return el(
          "li.luma-lib-item",
          { "data-kind": r.kind },
          el(
            "button.luma-lib-open",
            { type: "button", on: { click: () => ctx.open(action, from()) } },
            el(
              "span.luma-card-ico",
              {},
              ico({ lessons: "book", scenarios: "chat", activities: "heart" }[r.kind]),
            ),
            el(
              "span.luma-card-text",
              {},
              el("strong", { text: pick(r.title, l) }),
              el("span", { text: pick(r.sub, l) }),
              el("span.luma-pills", {}, ...meta),
            ),
          ),
          star,
        );
      }),
    );
  }
  function libraryView() {
    const p = progress(ctx.prefs.done);
    const seg = el(
      "div.luma-seg",
      { role: "group", "aria-label": txt("library", l) },
      ...[...KINDS, "saved"].map((k) =>
        el(
          "button.luma-seg-btn",
          {
            type: "button",
            "aria-pressed": k === st.lib ? "true" : "false",
            on: {
              click: () => {
                st.lib = k;
                draw();
                panelBox.querySelector(`.luma-seg-btn[data-k="${k}"]`)?.focus();
              },
            },
            "data-k": k,
          },
          `${txt(k, l)} (${k === "saved" ? ctx.prefs.saved.length : p[k].total})`,
        ),
      ),
    );
    const search = el("input.luma-input.luma-lib-search", {
      type: "search",
      id: "luma-lib-q",
      value: st.q,
      placeholder: txt("searchPh", l),
      autocomplete: "off",
      maxlength: "60",
      on: {
        input: (e) => {
          st.q = e.target.value;
          drawList();
        },
      },
    });
    drawList();
    return [
      seg,
      el(
        "div.luma-lib-find",
        {},
        ico("search"),
        el("label.luma-sr", { for: "luma-lib-q", text: txt("search", l) }),
        search,
      ),
      count,
      list,
    ];
  }

  /* ---------- Progress ---------- */
  function progressView() {
    const p = progress(ctx.prefs.done);
    const have = new Set(earned(ctx.prefs.done));
    return [
      el("p.luma-prog-total", { text: p.total === 1 ? txt("total1", l) : p.total ? txt("total", l, { n: p.total }) : txt("zero", l) }),
      el("div.luma-rings", {}, ...KINDS.map((k) => ring(p[k].done, p[k].total, txt(k, l)))),
      el("h4", { text: txt("badges", l) }),
      el(
        "ul.luma-badges",
        { role: "list" },
        ...BADGES.map((b) =>
          el(
            `li.luma-badge-item${have.has(b.id) ? ".is-earned" : ""}`,
            {},
            el("span.luma-badge-ico", {}, ico(b.icon)),
            el(
              "span.luma-card-text",
              {},
              el("strong", { text: pick(b.title, l) }),
              el("span", { text: have.has(b.id) ? `✓ ${pick(b.how, l)}` : pick(b.how, l) }),
            ),
          ),
        ),
      ),
      el("p.luma-muted", { text: txt("privacy", l) }),
    ];
  }

  function draw() {
    put(
      panelBox,
      ...(st.tab === "library"
        ? libraryView()
        : st.tab === "progress"
          ? progressView()
          : exploreView()),
    );
  }
  const heading = el("h3", { tabindex: "-1" }, ico("explore"), txt("title", l));
  put(
    ctx.stage,
    el("div.luma-hub", {}, heading, tabs, panelBox),
    el(
      "div.luma-row",
      {},
      el("button.luma-btn", { type: "button", on: { click: ctx.onExit } }, t("back", ctx.lang)),
    ),
  );
  panelBox.setAttribute("aria-labelledby", `luma-tab-${st.tab}`);
  draw();
  if (!view.quiet) ctx.say(T.hello, "explaining");
  (view.focus === "search" ? panelBox.querySelector("#luma-lib-q") : heading)?.focus();
}
