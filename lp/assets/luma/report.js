// Luma "Understand a score report": a family copies the numbers from their child's English test report (1 to 6, for
// Listening, Speaking, Reading, Writing and Overall), and Luma explains, in plain words and in their language, what
// each range usually means, which area is strongest, which one to grow, and short things to do at home this week.
// The numbers stay on the screen only: they are never saved, sent or shown to a model. The meanings are general;
// the teacher knows the child, so every result ends with questions to ask the school.
// ctx: { lang, mode, stage, prefs, say, open(action), onExit }
import { GRADES, pick } from "./contract.js";
import { ACTIVITIES } from "./activities.js";
import { iconSvg } from "./icons.js";
import { el, put, t } from "./ui.js";

export const DOMAINS = [
  { id: "listening", goal: "listen", name: { en: "Listening", es: "Escuchar" } },
  { id: "speaking", goal: "talk", name: { en: "Speaking", es: "Hablar" } },
  { id: "reading", goal: "read", name: { en: "Reading", es: "Leer" } },
  { id: "writing", goal: "write", name: { en: "Writing", es: "Escribir" } },
];
export const SCORE_STEPS = Array.from(
  { length: 51 },
  (_, i) => Math.round((1 + i * 0.1) * 10) / 10,
);

/** Which plain-language range a score is in: 0 (about 1), 1 (about 2), 2 (about 3), 3 (about 4), 4 (5 and up). */
export const rangeOf = (n) => (n >= 5 ? 4 : n >= 4 ? 3 : n >= 3 ? 2 : n >= 2 ? 1 : 0);
export const RANGES = [
  {
    en: "Just starting in this area. Single words, short phrases, pictures and gestures carry the meaning, and the home language is a big help.",
    es: "Está empezando en esta área. Usa palabras sueltas, frases cortas, dibujos y gestos, y su idioma de casa ayuda mucho.",
  },
  {
    en: "Using short sentences and familiar words. Pictures, examples and a model to copy still help a lot.",
    es: "Usa oraciones cortas y palabras conocidas. Los dibujos, los ejemplos y un modelo para copiar todavía ayudan mucho.",
  },
  {
    en: "Using English for many school tasks with some support. Longer sentences are coming, and mistakes are a normal part of learning.",
    es: "Usa el inglés para muchas tareas de la escuela con algo de apoyo. Ya vienen oraciones más largas, y los errores son parte normal de aprender.",
  },
  {
    en: "Using English for most school tasks. Now the work is school words and longer texts in every subject.",
    es: "Usa el inglés para casi todas las tareas de la escuela. Ahora el trabajo son las palabras de la escuela y los textos largos en todas las materias.",
  },
  {
    en: "Using English for school in this area much like classmates do.",
    es: "Usa el inglés para la escuela en esta área de forma muy parecida a sus compañeros.",
  },
];
/** One home idea per domain and level of support (early: ranges 0-1, middle: 2-3, later: 4). */
export const HOME_TIPS = {
  listening: [
    {
      en: "Give one direction at a time with a gesture: 'Bring me the cup.' Then switch roles.",
      es: "Dé una instrucción a la vez con un gesto: 'Tráeme el vaso.' Luego cambien de papel.",
    },
    {
      en: "Listen to a short story or video together, then each tell one thing that happened.",
      es: "Escuchen un cuento o video corto juntos y luego cada uno diga algo que pasó.",
    },
    {
      en: "Listen to the news or a podcast for kids and talk about what the speaker thinks.",
      es: "Escuchen noticias o un podcast para niños y hablen de lo que piensa la persona.",
    },
  ],
  speaking: [
    {
      en: "Name things you see on a walk, in your language and then in English.",
      es: "Nombren cosas que ven en una caminata, en su idioma y luego en inglés.",
    },
    {
      en: "At dinner, ask 'What happened first? Then what?' and wait for a full answer.",
      es: "En la cena, pregunte '¿Qué pasó primero? ¿Y después?' y espere una respuesta completa.",
    },
    {
      en: "Ask your child to explain how to do something they know well, step by step.",
      es: "Pídale que explique, paso a paso, cómo hacer algo que sabe hacer bien.",
    },
  ],
  reading: [
    {
      en: "Read picture books together; point to words as you read them.",
      es: "Lean libros con dibujos juntos; señale las palabras mientras las lee.",
    },
    {
      en: "Read 10 minutes a day, in any language, and ask 'What was it mostly about?'",
      es: "Lean 10 minutos al día, en cualquier idioma, y pregunte '¿De qué se trataba más que nada?'",
    },
    {
      en: "Read an article together and find one new school word to use this week.",
      es: "Lean un artículo juntos y busquen una palabra nueva de la escuela para usar esta semana.",
    },
  ],
  writing: [
    {
      en: "Make a shopping list together with pictures and a few English words.",
      es: "Hagan juntos una lista de compras con dibujos y algunas palabras en inglés.",
    },
    {
      en: "Write a short note or message together: one sentence about the day.",
      es: "Escriban juntos una nota o un mensaje corto: una oración sobre el día.",
    },
    {
      en: "Keep a weekly journal; your child writes a few sentences and reads them to you.",
      es: "Lleven un diario semanal; su hijo o hija escribe unas oraciones y se las lee a usted.",
    },
  ],
};
const tipStage = (r) => (r <= 1 ? 0 : r <= 3 ? 1 : 2);

/**
 * Read the numbers a family entered. Unknown or out-of-range values are dropped (a domain can be left blank).
 * Returns { rows:[{ domain, score, range }], strongest, grow, overall } with grow the lowest entered domain.
 */
export function explainReport(scores = {}) {
  const ok = (n) => typeof n === "number" && n >= 1 && n <= 6;
  const rows = DOMAINS.filter((d) => ok(scores[d.id])).map((d) => ({
    domain: d,
    score: scores[d.id],
    range: rangeOf(scores[d.id]),
  }));
  const sorted = [...rows].sort((a, b) => a.score - b.score);
  return {
    rows,
    grow: sorted.length > 1 && sorted[0].score < sorted.at(-1).score ? sorted[0] : null,
    strongest: sorted.length > 1 && sorted[0].score < sorted.at(-1).score ? sorted.at(-1) : null,
    overall: ok(scores.overall) ? scores.overall : null,
  };
}
/** Short home activities for a domain, suited to the grade (or the youngest grades it has), shortest first. */
export function activitiesFor(goal, grade) {
  const byGoal = ACTIVITIES.filter((a) => a.goal === goal);
  const fit = byGoal.filter((a) => !grade || a.grades.includes(grade));
  const list = fit.length ? fit : byGoal.filter((a) => a.grades.includes(byGoal.map((x) => x.grades[0]).sort()[0]));
  return [...list].sort((a, b) => a.minutes - b.minutes).slice(0, 2);
}

const W = {
  title: { en: "Understand a score report", es: "Entender un reporte de puntajes" },
  intro: {
    en: "Copy the numbers from your child's English test report. I explain them in plain words and suggest things to do at home. The numbers stay on this screen: I don't save or send them.",
    es: "Copie los números del reporte del examen de inglés de su hijo o hija. Yo se los explico con palabras sencillas y le sugiero cosas para hacer en casa. Los números se quedan en esta pantalla: no los guardo ni los envío.",
  },
  grade: { en: "Grade", es: "Grado" },
  blank: { en: "Not on my report", es: "No está en mi reporte" },
  overall: { en: "Overall", es: "General" },
  explain: { en: "Explain my report", es: "Explicar mi reporte" },
  need: { en: "Enter at least one number.", es: "Escriba al menos un número." },
  strong: {
    en: "Strongest area: {d}. Tell your child you noticed!",
    es: "Área más fuerte: {d}. ¡Dígale a su hijo o hija que lo notó!",
  },
  grow: { en: "Area to grow this year: {d}.", es: "Área para crecer este año: {d}." },
  even: {
    en: "The areas are close together: keep practicing a little of each.",
    es: "Las áreas están parejas: sigan practicando un poco de cada una.",
  },
  tryHome: { en: "Try at home", es: "Para hacer en casa" },
  start: { en: "Start", es: "Empezar" },
  overallNote: {
    en: "Overall {n}. Scores go from 1 to 6. In Maryland, an Overall score of 4.5 or higher is the main score schools look at to decide when a student is ready to leave English learner services. The school makes that decision with you.",
    es: "General {n}. Los puntajes van del 1 al 6. En Maryland, un puntaje general de 4.5 o más es el puntaje principal que miran las escuelas para decidir cuándo un estudiante está listo para salir de los servicios para estudiantes de inglés. La escuela toma esa decisión con usted.",
  },
  general: {
    en: "These meanings are general. Your child's teacher knows your child and can say more.",
    es: "Estos significados son generales. El maestro de su hijo o hija lo conoce y puede decirle más.",
  },
  askTitle: { en: "Questions to ask the teacher", es: "Preguntas para el maestro" },
  ask: [
    {
      en: "What does this report show about my child's strengths?",
      es: "¿Qué muestra este reporte sobre las fortalezas de mi hijo o hija?",
    },
    {
      en: "What is my child working on in class this year?",
      es: "¿En qué está trabajando mi hijo o hija en clase este año?",
    },
    {
      en: "What is one thing we can do at home to help?",
      es: "¿Qué cosa podemos hacer en casa para ayudar?",
    },
  ],
  card: { en: "Open my meeting card", es: "Abrir mi tarjeta para la reunión" },
  again: { en: "Change the numbers", es: "Cambiar los números" },
  guide: { en: "Read the score guide", es: "Leer la guía de puntajes" },
};
const w = (k, l, v = {}) => pick(W[k], l).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");
const ico = (n) => el("span.luma-ico", { svg: iconSvg(n), "aria-hidden": "true" });

export function openReport(ctx) {
  const { stage, lang, mode, prefs } = ctx;
  const l = mode === "english" ? "en" : lang;
  const values = {}; // on screen only; dropped when the view closes
  let grade = prefs?.grade || "";

  const numSelect = (id, label) => {
    const s = el(
      "select.luma-select",
      {
        id: `luma-rep-${id}`,
        on: { change: () => (values[id] = s.value ? Number(s.value) : undefined) },
      },
      el("option", { value: "" }, w("blank", l)),
      SCORE_STEPS.map((n) =>
        el("option", { value: String(n), selected: values[id] === n ? true : null }, n.toFixed(1)),
      ),
    );
    return el("div.luma-field", {}, el("label", { for: s.id, text: label }), s);
  };

  function form() {
    const gradeSel = el(
      "select.luma-select",
      { id: "luma-rep-grade", on: { change: () => (grade = gradeSel.value) } },
      el("option", { value: "" }, "—"),
      GRADES.map((g) => el("option", { value: g, selected: g === grade ? true : null }, g)),
    );
    const msg = el("p.luma-muted", { role: "status" });
    const heading = el("h3", { tabindex: "-1" }, ico("star"), w("title", l));
    put(
      stage,
      heading,
      el("p.luma-muted", { text: w("intro", l) }),
      el("div.luma-field", {}, el("label", { for: gradeSel.id, text: w("grade", l) }), gradeSel),
      el(
        "div.luma-rep-grid",
        {},
        DOMAINS.map((d) => numSelect(d.id, pick(d.name, l))),
        numSelect("overall", w("overall", l)),
      ),
      msg,
      el(
        "div.luma-row",
        {},
        el(
          "button.luma-btn.luma-primary",
          {
            type: "button",
            on: {
              click: () => {
                const r = explainReport(values);
                if (!r.rows.length && !r.overall) return put(msg, w("need", l));
                result(r);
              },
            },
          },
          ico("spark"),
          w("explain", l),
        ),
        el("button.luma-btn", { type: "button", on: { click: ctx.onExit } }, t("back", lang)),
      ),
    );
    heading.focus();
  }

  function result(r) {
    const heading = el("h3", { tabindex: "-1" }, ico("star"), w("title", l));
    const g = r.grow?.domain;
    const acts = g ? activitiesFor(g.goal, grade) : [];
    put(
      stage,
      heading,
      r.overall
        ? el("p.luma-rep-overall", { text: w("overallNote", l, { n: r.overall.toFixed(1) }) })
        : null,
      el(
        "ul.luma-rep-rows",
        { role: "list" },
        r.rows.map((row) =>
          el(
            "li",
            { class: `luma-rep-row r${row.range}` },
            el("span.luma-rep-score", { "aria-hidden": "true" }, row.score.toFixed(1)),
            el(
              "span.luma-rep-text",
              {},
              el("strong", { text: `${pick(row.domain.name, l)} · ${row.score.toFixed(1)}` }),
              el(
                "span.luma-bar",
                { "aria-hidden": "true" },
                el(`i.w${Math.round(((row.score - 1) / 5) * 10)}`),
              ),
              el("span", { text: pick(RANGES[row.range], l) }),
              el(
                "span.luma-rep-tip",
                {},
                ico("heart"),
                pick(HOME_TIPS[row.domain.id][tipStage(row.range)], l),
              ),
            ),
          ),
        ),
      ),
      r.strongest
        ? el("p", {}, ico("trophy"), w("strong", l, { d: pick(r.strongest.domain.name, l) }))
        : null,
      g
        ? el("p", {}, ico("spark"), w("grow", l, { d: pick(g.name, l) }))
        : r.rows.length > 1
          ? el("p", { text: w("even", l) })
          : null,
      acts.length
        ? el(
            "section.luma-rep-acts",
            {},
            el("h4", { text: w("tryHome", l) }),
            acts.map((a) =>
              el(
                "button.luma-card-btn",
                {
                  type: "button",
                  on: { click: () => ctx.open?.({ type: "together", activity: a.id }) },
                },
                el("span.luma-card-ico", {}, ico("heart")),
                el(
                  "span.luma-card-text",
                  {},
                  el("strong", { text: pick(a.title, l) }),
                  el("span", { text: `${a.minutes} min · ${pick(a.why, l)}` }),
                ),
              ),
            ),
          )
        : null,
      el("p.luma-muted", { text: w("general", l) }),
      el(
        "section.luma-rep-ask",
        {},
        el("h4", {}, ico("clipboard"), w("askTitle", l)),
        el(
          "ul",
          {},
          W.ask.map((q) =>
            el(
              "li",
              {},
              el("span", { lang: "en", text: q.en }),
              l !== "en" ? el("span.luma-read-home", { lang: l, text: pick(q, l) }) : null,
            ),
          ),
        ),
      ),
      el(
        "div.luma-row",
        {},
        el(
          "button.luma-btn.luma-primary",
          { type: "button", on: { click: () => ctx.open?.({ type: "meeting" }) } },
          ico("clipboard"),
          w("card", l),
        ),
        el("button.luma-btn", { type: "button", on: { click: form } }, w("again", l)),
        el(
          "button.luma-btn",
          { type: "button", on: { click: () => ctx.go?.("/access-guide/scores/") } },
          ico("arrow"),
          w("guide", l),
        ),
      ),
    );
    ctx.say?.(
      r.overall
        ? {
            en: W.overallNote.en.replace("{n}", r.overall.toFixed(1)),
            es: W.overallNote.es.replace("{n}", r.overall.toFixed(1)),
          }
        : W.general,
      "explaining",
    );
    heading.focus();
  }

  form();
  ctx.say?.(W.intro, "explaining");
  return { stop: () => Object.keys(values).forEach((k) => delete values[k]) };
}
