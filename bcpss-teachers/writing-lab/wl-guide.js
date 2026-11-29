// BCPSS Writing Lab — the teaching layer: a "Learn it" mini-lesson on every step (goal, how-to, a worked example
// from THIS unit, a common slip, a way out when stuck, sentence frames for the level) and the overview guides.
// Instruction text lives in wl-guide-content.js; examples are read from the unit's own writing data.
import { storeGet, storeSet, LEVELS, LEVEL_INFO } from "../language-studio/studio-core.js";
import { exampleRows, modelSentences } from "./wl-guide-examples.js";
import { byLevel, h, speakBtn, wl, wordBank } from "./wl-core.js";
import { bi } from "./wl-lang.js";
import { CONFER, CRITERIA, LESSONS, LEVEL_GUIDE, PACING, TRANSITION_ES } from "./wl-guide-content.js";

const SEEN_KEY = "bcpss-writing-seen";
const seen = storeGet(SEEN_KEY) || {};
const fresh = new Set(); // steps first reached on this visit: they stay open while the page re-renders
const markSeen = (key) => {
  seen[key] = true;
  fresh.add(key);
  storeSet(SEEN_KEY, seen);
};
/** Called on every step change so a mini-lesson opened by first arrival closes once the student moves on. */
export const clearFresh = () => fresh.clear();

/** Transition words with a Spanish gloss where one is known (a word bank takes strings or { text, es }). */
export const glossTransitions = (list) =>
  (list || []).map((t) => {
    const es = TRANSITION_ES[String(t).toLowerCase().replace(/[,.]$/, "").trim()];
    return es ? { text: t, es } : t;
  });

/** Draft: the model paragraph with each sentence named, so students see the shape they are building. */
function anatomy() {
  const sentences = modelSentences(wl.w, wl.level);
  if (sentences.length < 3) return null;
  const role = (i) =>
    i === 0
      ? ["Topic sentence", "Oración principal", "ts"]
      : i === sentences.length - 1
        ? ["Concluding sentence", "Oración de conclusión", "cs"]
        : ["Detail", "Detalle", "d"];
  return h(
    "ol",
    { class: "wl-anatomy" },
    ...sentences.map((s, i) => {
      const [en, es, k] = role(i);
      return h(
        "li",
        { class: `wl-anatomy__${k}` },
        h("span", { class: "wl-tag" }, ...bi(en, es)),
        " ",
        s,
      );
    }),
  );
}

function exampleBlock(key) {
  const rows = (key === "draft" ? null : exampleRows(key, wl.w, wl.level))?.filter((r) => r[2]);
  const body =
    key === "draft"
      ? anatomy()
      : rows?.length
        ? h(
            "dl",
            { class: "wl-eg__rows" },
            ...rows.flatMap(([en, es, text]) => [
              h("dt", null, ...bi(en, es)),
              h("dd", null, text),
            ]),
          )
        : null;
  if (!body) return null;
  const spoken = key === "draft" ? byLevel(wl.w.model) : rows.map((r) => r[2]).join(" ");
  return h(
    "div",
    { class: "wl-eg" },
    h(
      "div",
      { class: "wl-eg__head" },
      h("h4", null, ...bi("Watch a writer do it", "Mira cómo lo hace un escritor")),
      speakBtn(spoken, "Hear it"),
    ),
    body,
  );
}

/** Frames as tap-to-insert chips when the step has a writing box, otherwise as a plain list (no dead buttons). */
function framesBlock(key, body) {
  const frames = LESSONS[key].frames?.[wl.level];
  if (!frames?.length || key === "draft") return null; // the draft page already carries its own starter banks
  const items = frames.map(([text, es]) => ({ text, es }));
  const label = "Sentence frames";
  if (body.querySelector(".wl-input")) return wordBank(items, label);
  return h(
    "div",
    { class: "wl-frames" },
    h("h4", null, ...bi(label, "Marcos de oraciones")),
    h(
      "ul",
      null,
      ...items.map((f) =>
        h("li", null, f.text, f.es ? h("span", { class: "wl-es", lang: "es" }, f.es) : null),
      ),
    ),
  );
}

/** The step's mini-lesson. Open the first time a student reaches the step (on any unit), closed after. */
export function learnCard(key, body) {
  const L = LESSONS[key];
  if (!L) return null;
  if (!seen[key]) markSeen(key);
  const first = fresh.has(key);
  const [goalEn, goalEs] = L.goal;
  return h(
    "details",
    { class: "wl-learn", open: first ? true : null },
    h(
      "summary",
      null,
      h("span", { class: "wl-learn__k" }, ...bi("Learn it", "Aprende")),
      h("span", { class: "wl-learn__t" }, " · 1 minute"),
    ),
    h(
      "div",
      { class: "wl-learn__body" },
      h("p", { class: "wl-learn__goal" }, ...bi(goalEn, goalEs)),
      h("ol", { class: "wl-learn__how" }, ...L.how.map(([en, es]) => h("li", null, ...bi(en, es)))),
      exampleBlock(key),
      h(
        "div",
        { class: "wl-learn__tips" },
        h(
          "p",
          { class: "wl-learn__watch" },
          h("b", null, ...bi("Watch out: ", "Cuidado: ")),
          ...bi(...L.watch),
        ),
        h(
          "p",
          { class: "wl-learn__stuck" },
          h("b", null, ...bi("Stuck? ", "¿Atascado? ")),
          ...bi(...L.stuck),
        ),
      ),
      framesBlock(key, body),
    ),
  );
}

/** Overview: how the lab works, in three moves. */
export function howItWorks() {
  const move = (n, en, es, txtEn, txtEs) =>
    h(
      "li",
      null,
      h("span", { class: "wl-how__n", "aria-hidden": "true" }, n),
      h("div", null, h("b", null, ...bi(en, es)), h("span", null, ...bi(txtEn, txtEs))),
    );
  return h(
    "section",
    { class: "wl-card wl-how", "aria-labelledby": "wlHow" },
    h(
      "h2",
      { id: "wlHow" },
      ...bi("How the Writing Lab works", "Cómo funciona el Laboratorio de escritura"),
    ),
    h(
      "ol",
      { class: "wl-how__list" },
      move(
        "1",
        "Learn it",
        "Aprende",
        "A one-minute mini-lesson with a model from your unit.",
        "Una mini-lección de un minuto con un modelo de tu unidad.",
      ),
      move(
        "2",
        "Try it",
        "Inténtalo",
        "Practice with hints. You get clues, not just answers.",
        "Practica con pistas. Recibes pistas, no solo respuestas.",
      ),
      move(
        "3",
        "Write it",
        "Escríbelo",
        "Plan, draft, revise and publish your own paragraph.",
        "Planea, escribe, revisa y publica tu propio párrafo.",
      ),
    ),
    h(
      "p",
      { class: "wl-how__note" },
      ...bi(
        "Most writers finish in two or three sittings. Stop any time: your work saves on this device. Help is always here: Listen, Español, Word help and sentence frames.",
        "La mayoría termina en dos o tres sesiones. Puedes parar cuando quieras: tu trabajo se guarda en este dispositivo. La ayuda siempre está aquí: Escuchar, Español, Ayuda con palabras y marcos de oraciones.",
      ),
    ),
  );
}

/** Overview: what each level means, with a button to switch. */
export function levelGuide(onPick) {
  return h(
    "section",
    { class: "wl-card wl-levels", "aria-labelledby": "wlLevels" },
    h(
      "h2",
      { id: "wlLevels" },
      ...bi("Which level is right for me?", "¿Qué nivel es el mejor para mí?"),
    ),
    h(
      "ul",
      { class: "wl-levels__list" },
      ...LEVELS.map((l) => {
        const on = l === wl.level;
        return h(
          "li",
          { class: on ? "is-on" : "" },
          h(
            "div",
            null,
            h("b", null, `${LEVEL_INFO[l].name} · ${LEVEL_INFO[l].wida}`),
            h("span", null, ...bi(...LEVEL_GUIDE[l])),
          ),
          on
            ? h("span", { class: "wl-tag" }, ...bi("You are here", "Estás aquí"))
            : h(
                "button",
                { type: "button", class: "st-btn st-btn--sm", onclick: () => onPick(l) },
                `Use ${LEVEL_INFO[l].name}`,
              ),
        );
      }),
    ),
  );
}

/** Overview: the success criteria, shown before writing starts. */
export function criteria() {
  return h(
    "section",
    { class: "wl-card wl-criteria", "aria-labelledby": "wlCrit" },
    h("h2", { id: "wlCrit" }, ...bi("A strong paragraph has…", "Un párrafo fuerte tiene…")),
    h(
      "ul",
      null,
      ...CRITERIA.map(([en, es]) =>
        h(
          "li",
          null,
          h("span", { class: "wl-tick", "aria-hidden": "true" }, "✓"),
          h("span", null, ...bi(en, es)),
        ),
      ),
    ),
  );
}

/** Overview, teacher section: a pacing plan, conferring questions and the level-matching rule. */
export function teacherPlan() {
  return h(
    "div",
    { class: "wl-tplan" },
    h("h3", { class: "wl-sub" }, "Suggested pacing"),
    h(
      "ul",
      null,
      ...PACING.map(([d, s, n]) => h("li", null, h("b", null, `${d}: `), `${s}. ${n}`)),
    ),
    h("h3", { class: "wl-sub" }, "Conferring questions"),
    h("ul", null, ...CONFER.map((q) => h("li", null, q))),
    h("h3", { class: "wl-sub" }, "Matching students to levels"),
    h(
      "p",
      null,
      "Choose the level from a student's WIDA writing proficiency, not their grade. Students at different levels can work on the same unit and still discuss the same source text. Turn on Español for newcomers, and allow partner talk and oral rehearsal before writing.",
    ),
  );
}
