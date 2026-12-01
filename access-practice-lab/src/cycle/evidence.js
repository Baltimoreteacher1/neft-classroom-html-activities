// Dual-dimension learning evidence: what the learner knows is reported apart from how they communicate it.
// Pure: events in, eight dimensions and plain interpretations out. Every statement cites the event ids it rests
// on. Where there is not enough evidence it says so. Nothing is averaged into a single number.
//
// Event: { id, t, kind, stage, task, context, level, modality, contentOk, reasoningOk, languageOk, ok, domain,
//          misconception, dims, helped, supports[] }
//   kind: "check" | "attempt" | "revision" | "help" | "rehearsal" | "prediction" | "explore" | "reflection"
import { dayNumber } from "../lang/ledger.js";
import { EVIDENCE_DIMENSIONS } from "./model.js";
import { classifyOutcome, observations } from "./support.js";

export const MIN_EVENTS = 1;
const T = (en, es) => ({ en, es });

export const STATUS = Object.freeze({
  insufficient: T("Not enough evidence yet", "Todavía no hay suficiente evidencia"),
  "not-yet": T("Not shown yet", "Todavía no se muestra"),
  mixed: T("Shown on some tasks", "Se muestra en algunas tareas"),
  supported: T("Shown with help", "Se muestra con ayuda"),
  independent: T("Shown on their own", "Se muestra por su cuenta"),
  shown: T("Shown", "Se muestra"),
  "needs-practice": T("Needs practice without help", "Necesita practicar sin ayuda"),
  "low-reliance": T("Works without language supports", "Trabaja sin apoyos de lenguaje"),
  improved: T("Used feedback to improve", "Usó los comentarios para mejorar"),
  unchanged: T("Revised, same result so far", "Revisó, por ahora con el mismo resultado"),
});

const out = (id, status, events, detail) => {
  const meta = EVIDENCE_DIMENSIONS.find((d) => d.id === id);
  return {
    id,
    label: { en: meta.en, es: meta.es },
    status,
    n: events.length,
    evidence: events.map((e) => e.id),
    detail,
  };
};

const independentEvent = (e) => e.level === "independent" && !e.helped && e.kind !== "revision";

/** Latest attempt or revision per task. */
function latestByTask(events) {
  const map = new Map();
  for (const e of events) if (["attempt", "revision"].includes(e.kind)) map.set(e.task, e);
  return [...map.values()];
}

function quality(id, events, ok) {
  if (events.length < MIN_EVENTS) return out(id, "insufficient", events);
  const good = events.filter(ok);
  const detail = T(
    `${good.length} of ${events.length} tasks`,
    `${good.length} de ${events.length} tareas`,
  );
  if (!good.length) return out(id, "not-yet", events, detail);
  // The most recent task decides between "shown" and "mixed": earlier misses do not follow a learner forever.
  if (!ok(events.at(-1))) return out(id, "mixed", events, detail);
  if (good.some(independentEvent)) return out(id, "independent", good, detail);
  return out(id, "supported", good, detail);
}

export function summarize(events = []) {
  const produced = latestByTask(events);
  const checks = events.filter((e) => e.kind === "check");
  const firstChecks = [
    ...new Map([...checks].reverse().map((e) => [e.task, e])).values(),
  ].reverse();

  const contentSet = [
    ...firstChecks
      .filter((e) => e.domain !== "comprehension")
      .map((e) => ({ ...e, contentOk: e.ok })),
    ...produced.filter((e) => e.contentOk !== null),
  ];
  contentSet.sort((a, b) => String(a.t).localeCompare(String(b.t)));
  const content = quality("content", contentSet, (e) => e.contentOk);
  const reasoning = quality("reasoning", produced, (e) => e.reasoningOk);
  // English production is judged only on English: a Spanish answer shows ideas, and says nothing about English yet.
  const production = quality(
    "production",
    produced.filter((e) => e.language !== "es"),
    (e) => e.languageOk,
  );
  const comprehension = quality(
    "comprehension",
    firstChecks.filter((e) => e.domain === "comprehension"),
    (e) => e.ok,
  );

  const supported = produced.filter((e) => e.level !== "independent" || e.helped);
  const alone = produced.filter(independentEvent);
  const success = (e) => e.contentOk && e.reasoningOk;
  const scaffolds = !produced.length
    ? out("scaffolds", "insufficient", [])
    : alone.some(success)
      ? out("scaffolds", "low-reliance", alone.filter(success))
      : supported.some(success)
        ? out("scaffolds", "needs-practice", supported.filter(success))
        : out("scaffolds", "insufficient", produced);

  const pairs = [];
  const first = new Map();
  for (const e of events) {
    if (e.kind === "attempt" && !first.has(e.task)) first.set(e.task, e);
    if (e.kind === "revision" && first.has(e.task))
      pairs.push({ before: first.get(e.task), after: e });
  }
  const better = pairs.filter(({ before, after }) => metCount(after) > metCount(before));
  const response = !pairs.length
    ? out("response", "insufficient", [])
    : better.length
      ? out(
          "response",
          "improved",
          better.flatMap((p) => [p.before, p.after]),
        )
      : out(
          "response",
          "unchanged",
          pairs.flatMap((p) => [p.before, p.after]),
        );

  const independentTasks = events.filter(
    (e) => e.kind === "attempt" && e.context === "independent",
  );
  const independent = !independentTasks.length
    ? out("independent", "insufficient", [])
    : independentTasks.some((e) => independentEvent(e) && success(e))
      ? out(
          "independent",
          "shown",
          independentTasks.filter((e) => independentEvent(e) && success(e)),
        )
      : out("independent", "not-yet", independentTasks);

  const transferTasks = produced.filter((e) => e.context === "transfer");
  const transfer = !transferTasks.length
    ? out("transfer", "insufficient", [])
    : transferTasks.some(success)
      ? out("transfer", "shown", transferTasks.filter(success))
      : out("transfer", "not-yet", transferTasks);

  const days = new Set(
    events
      .filter((e) => e.kind === "attempt" && independentEvent(e) && success(e))
      .map((e) => dayNumber(e.t)),
  );
  return {
    dimensions: [
      content,
      reasoning,
      production,
      comprehension,
      scaffolds,
      response,
      independent,
      transfer,
    ],
    outcome: classifyOutcome(observations(events)),
    delayed: { independentDays: days.size, retained: days.size >= 2 },
    helpRequests: events.filter((e) => e.kind === "help").length,
    events: events.length,
    lastLanguage: produced.at(-1)?.language || "en",
  };
}

export const metCount = (e) => Object.values(e.dims || {}).filter((s) => s === "met").length;
export const dimensionOf = (summary, id) => summary.dimensions.find((d) => d.id === id);

const GOOD = ["independent", "supported", "shown"];

/**
 * Instructional readings of the evidence: a statement, why (event ids), and a next step. They describe this
 * evidence on this skill today. They are not labels, predictions or levels.
 */
export function interpretations(summary, lesson) {
  const d = Object.fromEntries(summary.dimensions.map((x) => [x.id, x]));
  const list = [];
  const add = (id, text, next, from) =>
    list.push({ id, text, next, evidence: [...new Set(from.flatMap((x) => x.evidence))] });
  const misconception = lesson?.misconceptions?.find((m) => m.id === summary.outcome.misconception);
  const contentGood = GOOD.includes(d.content.status);
  const productionWeak =
    ["not-yet", "mixed"].includes(d.production.status) ||
    ["not-yet", "mixed"].includes(d.reasoning.status);

  if (misconception)
    add(
      "concept",
      d.production.status !== "not-yet"
        ? T(
            `Communicates an idea, and a conceptual misunderstanding is showing: ${misconception.label.en}`,
            `Comunica una idea y aparece un error de concepto: ${misconception.label.es}`,
          )
        : T(
            `A conceptual misunderstanding is showing: ${misconception.label.en}`,
            `Aparece un error de concepto: ${misconception.label.es}`,
          ),
      T(
        `Return to the model together. Ask: ${misconception.ask.en}`,
        `Vuelvan al modelo. Pregunte: ${misconception.ask.es}`,
      ),
      [d.content, d.reasoning],
    );
  // An idea explained in Spanish is understanding shown; the next step is English, not the idea again.
  const spanish = summary.lastLanguage === "es" && contentGood && GOOD.includes(d.reasoning.status);
  if (!misconception && spanish)
    add(
      "home",
      T("Explains the idea in Spanish. It has not been shown in English yet.", "Explica la idea en español. Todavía no se muestra en inglés."),
      T("Offer one English frame and have the learner say the same reason aloud, then write it.", "Ofrezca un marco en inglés; que diga la misma razón en voz alta y luego la escriba."),
      [d.content, d.reasoning],
    );
  if (!misconception && !spanish && contentGood && productionWeak)
    add(
      "language",
      T(
        "Shows the content, and needs support explaining the relationship in words.",
        "Muestra el contenido y necesita apoyo para explicar la relación con palabras.",
      ),
      T(
        "Rehearse the explanation aloud with a partner using one reasoning frame, then write it again.",
        "Ensayen la explicación en voz alta con un marco de razonamiento y escríbanla de nuevo.",
      ),
      [d.content, d.reasoning, d.production],
    );
  if (d.scaffolds.status === "needs-practice")
    add(
      "fade",
      T(
        "Succeeds with language supports. Success without them has not been shown yet.",
        "Tiene éxito con apoyos de lenguaje. Todavía no se muestra sin ellos.",
      ),
      T(
        "Give one more task with a little less help before an independent try.",
        "Dé una tarea más con un poco menos de ayuda antes del intento independiente.",
      ),
      [d.scaffolds],
    );
  const familiar = GOOD.includes(d.reasoning.status);
  if (familiar && d.transfer.status !== "shown")
    add(
      "transfer",
      d.transfer.status === "not-yet"
        ? T(
            "Applies the idea in the familiar situation. It is not shown on the new one yet.",
            "Aplica la idea en la situación conocida. En la nueva todavía no se muestra.",
          )
        : T(
            "Applies the idea in the familiar situation. Transfer has not been tried yet.",
            "Aplica la idea en la situación conocida. Todavía no se ha intentado la aplicación.",
          ),
      T(
        "Compare the two situations: what is the same underneath?",
        "Comparen las dos situaciones: ¿qué es igual en el fondo?",
      ),
      [d.reasoning, d.transfer],
    );
  if (d.independent.status === "shown" && d.transfer.status === "shown")
    add(
      "ready",
      summary.delayed.retained
        ? T(
            "Shown on their own on two different days, and on a new task.",
            "Se muestra por su cuenta en dos días distintos y en una tarea nueva.",
          )
        : T(
            "Shown on their own and on a new task today. Check again after a few days.",
            "Se muestra por su cuenta y en una tarea nueva hoy. Revise otra vez en unos días.",
          ),
      summary.delayed.retained
        ? T(
            "Move to the next skill and revisit this one in a mixed review.",
            "Pasen a la siguiente habilidad y repasen esta en una revisión mixta.",
          )
        : T(
            "Plan a short independent check next week.",
            "Planee una revisión independiente corta la próxima semana.",
          ),
      [d.independent, d.transfer],
    );
  if (!list.length)
    add(
      "gather",
      T(
        "There is not enough evidence to say what this learner needs yet.",
        "Todavía no hay suficiente evidencia para saber qué necesita.",
      ),
      T(
        "Have the learner finish one explanation in their own words.",
        "Pida una explicación con sus propias palabras.",
      ),
      [],
    );
  return list;
}

/** The learner-and-family wording: effort and next step, no scores, no levels, no jargon. */
export function plainProgress(summary) {
  const d = Object.fromEntries(summary.dimensions.map((x) => [x.id, x]));
  const lines = [];
  if (GOOD.includes(d.content.status))
    lines.push(T("Showed the main idea.", "Mostró la idea principal."));
  if (GOOD.includes(d.reasoning.status)) lines.push(T("Explained why.", "Explicó por qué."));
  if (d.response.status === "improved")
    lines.push(
      T("Made the answer better after feedback.", "Mejoró la respuesta después del comentario."),
    );
  if (d.independent.status === "shown")
    lines.push(T("Did it without sentence frames.", "Lo hizo sin marcos de oración."));
  if (d.transfer.status === "shown")
    lines.push(T("Used the idea on a new problem.", "Usó la idea en un problema nuevo."));
  const next =
    d.reasoning.status === "insufficient"
      ? T("Next: explain the idea in your own words.", "Sigue: explica la idea con tus palabras.")
      : !GOOD.includes(d.reasoning.status)
        ? T("Next: practice telling why.", "Sigue: practicar cómo decir por qué.")
        : d.independent.status !== "shown"
          ? T("Next: try it with less help.", "Sigue: intentarlo con menos ayuda.")
          : d.transfer.status !== "shown"
            ? T(
                "Next: try the idea on a new problem.",
                "Sigue: probar la idea en un problema nuevo.",
              )
            : T(
                "Next: come back in a few days and show it again.",
                "Sigue: volver en unos días y mostrarlo otra vez.",
              );
  if (!lines.length) lines.push(T("Started this lesson.", "Comenzó esta lección."));
  return { lines, next };
}
