// Luma Together: one good family activity for the time, grade, goal and things the family has (activities.js).
// The family picks from a few big buttons; Luma recommends ONE activity and coaches it: what to say, what the child
// might say, what to listen for, how to help, how to invite a second try, how to go further.
import { pick } from "./contract.js";
import { ACTIVITIES } from "./activities.js";
import { biNode, el, t, put } from "./ui.js";

/**
 * Best activity for the choices (all optional). Hard filters: it must fit the time and need nothing the family
 * lacks ("none" always fits; "phone" fits when they have a phone). Then grade and goal matches score, and anything
 * already done this device sorts later. Deterministic: ties break by id.
 */
export function recommend({
  minutes = 0,
  grade = "",
  goal = "",
  have = ["none", "phone"],
  done = [],
} = {}) {
  const has = new Set(["none", ...have]);
  const fits = ACTIVITIES.filter(
    (a) => (!minutes || a.minutes <= minutes) && a.needs.every((n) => has.has(n)),
  );
  const score = (a) =>
    (grade && a.grades.includes(grade) ? 4 : grade ? -6 : 0) +
    (goal && a.goal === goal ? 5 : 0) +
    (minutes ? -Math.abs(minutes - a.minutes) / 5 : 0) +
    (done.includes(a.id) ? -20 : 0);
  return [...fits].sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id))[0] || null;
}

const CHOICES = {
  minutes: [3, 5, 10, 15],
  grade: [
    { id: "K-1", en: "K–1", es: "K–1.º" },
    { id: "2-3", en: "Grades 2–3", es: "2.º–3.º" },
    { id: "4-5", en: "Grades 4–5", es: "4.º–5.º" },
    { id: "6-8", en: "Grades 6–8", es: "6.º–8.º" },
  ],
  goal: [
    { id: "talk", en: "Talking", es: "Conversar" },
    { id: "read", en: "Reading", es: "Leer" },
    { id: "write", en: "Writing", es: "Escribir" },
    { id: "math", en: "Math", es: "Matemáticas" },
    { id: "words", en: "New words", es: "Palabras nuevas" },
    { id: "listen", en: "Listening", es: "Escuchar" },
  ],
  have: [
    { id: "paper", en: "Paper and pencil", es: "Papel y lápiz" },
    { id: "book", en: "A book", es: "Un libro" },
    { id: "kitchen", en: "Kitchen things", es: "Cosas de cocina" },
    { id: "outside", en: "We can go outside", es: "Podemos salir" },
  ],
};

/** ctx: { lang, mode, stage, say(bi, state), prefs, onDone(id), onExit(), go(route) } */
export function openTogether(
  ctx,
  state = { minutes: 5, grade: ctx.prefs.grade || "", goal: "", have: [] },
) {
  const { lang, mode, stage } = ctx;
  const ll = mode === "english" ? "en" : lang;
  const group = (label, items, key, multi = false) =>
    el(
      "fieldset.luma-fieldset",
      {},
      el("legend", { text: label }),
      el(
        "div.luma-options",
        {},
        ...items.map((it) => {
          const id = typeof it === "number" ? it : it.id;
          const on = multi ? state[key].includes(id) : state[key] === id;
          return el(
            "button.luma-btn",
            {
              type: "button",
              "aria-pressed": on ? "true" : "false",
              on: {
                click: () => {
                  if (multi)
                    state[key] = on ? state[key].filter((x) => x !== id) : [...state[key], id];
                  else state[key] = on && key !== "minutes" ? "" : id;
                  openTogether(ctx, state);
                  stage.querySelector(`[data-k="${key}"]`)?.focus();
                },
              },
              "data-k": key,
            },
            typeof it === "number" ? `${it} min` : it[ll] || it.en,
          );
        }),
      ),
    );
  ctx.say(
    {
      en: "Choose what fits today. I'll pick one good activity.",
      es: "Elija lo que le sirve hoy. Yo escojo una buena actividad.",
    },
    "asking",
  );
  put(stage, 
    el("h3", { text: ll === "es" ? "Aprender juntos" : "Learn together" }),
    group(ll === "es" ? "¿Cuánto tiempo?" : "How much time?", CHOICES.minutes, "minutes"),
    group(ll === "es" ? "Grado (opcional)" : "Grade (optional)", CHOICES.grade, "grade"),
    group(
      ll === "es" ? "¿Qué quiere practicar? (opcional)" : "What to practice? (optional)",
      CHOICES.goal,
      "goal",
    ),
    group(
      ll === "es" ? "¿Qué tiene? (no necesita impresora)" : "What do you have? (no printer needed)",
      CHOICES.have,
      "have",
      true,
    ),
    el(
      "div.luma-row",
      {},
      el(
        "button.luma-btn.luma-primary",
        { type: "button", on: { click: () => showActivity(ctx, state) } },
        ll === "es" ? "Darme una actividad" : "Give me an activity",
      ),
      el("button.luma-btn", { type: "button", on: { click: ctx.onExit } }, t("back", lang)),
    ),
  );
}

/** Open one activity by id (the library or Today's idea); Back returns to the picker. */
export const openActivity = (ctx, id) =>
  showActivity(ctx, { minutes: 5, grade: ctx.prefs.grade || "", goal: "", have: [] }, id);

function showActivity(ctx, state, pickId = "") {
  const { lang, mode, stage } = ctx;
  const ll = mode === "english" ? "en" : lang;
  const a = (pickId && ACTIVITIES.find((x) => x.id === pickId)) || recommend({ ...state, have: ["phone", ...state.have], done: [...(ctx.prefs.done || []), ...(state.seen || [])] });
  if (!a) {
    ctx.say(
      {
        en: "Nothing fits all of that. Try more time or fewer choices.",
        es: "Nada encaja con todo eso. Pruebe más tiempo o menos opciones.",
      },
      "uncertain",
    );
    return;
  }
  ctx.say(a.why, "explaining");
  const part = (title, node) => el("section.luma-part", {}, el("h4", { text: title }), node);
  const lines = (arr) =>
    el(
      "ul.luma-lines",
      { role: "list" },
      ...arr.map((x) => el("li", {}, biNode(x, lang, mode, "span"))),
    );
  put(stage, 
    el("h3", {}, pick(a.title, ll), el("span.luma-chip", { text: ` · ${a.minutes} min` })),
    biNode(a.why, lang, mode),
    part(ll === "es" ? "Usted dice" : "You say", lines(a.you)),
    part(ll === "es" ? "Su hijo o hija podría decir" : "Your child might say", lines(a.child)),
    part(ll === "es" ? "Escuche si…" : "Listen for", biNode(a.listen, lang, mode)),
    part(ll === "es" ? "Si se traba" : "If they get stuck", biNode(a.help, lang, mode)),
    part(ll === "es" ? "Para intentar otra vez" : "To try again", biNode(a.again, lang, mode)),
    part(ll === "es" ? "Un paso más" : "Go further", biNode(a.extend, lang, mode)),
    el(
      "div.luma-row",
      {},
      el(
        "button.luma-btn.luma-primary",
        {
          type: "button",
          on: {
            click: () => {
              ctx.onDone(a.id);
              ctx.say(
                {
                  en: "Wonderful. Small moments like this add up.",
                  es: "Excelente. Estos momentos pequeños suman mucho.",
                },
                "celebrating",
              );
            },
          },
        },
        ll === "es" ? "Lo hicimos" : "We did it",
      ),
      el(
        "button.luma-btn",
        {
          type: "button",
          on: { click: () => showActivity(ctx, { ...state, seen: [...(state.seen || []), a.id] }) },
        },
        ll === "es" ? "Otra actividad" : "Another one",
      ),
      a.route
        ? el(
            "button.luma-btn",
            { type: "button", on: { click: () => ctx.go(a.route) } },
            ll === "es" ? "Practicar en el sitio" : "Practice on the site",
          )
        : null,
      el(
        "button.luma-btn",
        { type: "button", on: { click: () => openTogether(ctx, state) } },
        t("back", lang),
      ),
    ),
  );
  stage.querySelector("h3")?.setAttribute("tabindex", "-1");
  stage.querySelector("h3")?.focus();
}
