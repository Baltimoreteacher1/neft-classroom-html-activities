// Feedback for the Learning Cycle: what the response shows, reported separately for the content and for the language,
// plus ONE next step. Rule-based, local and explainable: no model, no network, no score and no proficiency level.
// It reuses the lab's writing analyser (lang/analyze.js) for sentence shape and English patterns.
//
// Rules that keep it fair:
//  * Content and reasoning are checked in English and in Spanish; English patterns are never judged on Spanish text.
//  * Spoken responses are never checked for grammar. Accent and dialect are never judged.
//  * Independent attempts get questions only: no frame, word bank or model can leak into the result.
//  * "Not found" means the check did not find the words. It does not mean the student does not understand.
import { analyzeResponse } from "../lang/analyze.js";
import { CONNECTORS } from "../lang/lexicon.js";
import { hasTerm, matches, misconceptionIn, quoteFor, responseLanguage } from "./match.js";

export const CHECKER_VERSION = "cycle-rules-1";

const T = (en, es) => ({ en, es });

const LINKS = {
  cause: [
    ...CONNECTORS.cause,
    "so",
    "that's why",
    "which means",
    "porque",
    "por eso",
    "ya que",
    "entonces",
    "así que",
    "por lo tanto",
    "if",
    "si",
    "when",
    "cuando",
  ],
  sequence: [
    ...CONNECTORS.sequence,
    "first",
    "next",
    "then",
    "finally",
    "primero",
    "luego",
    "después",
    "al final",
  ],
  contrast: [...CONNECTORS.contrast, "pero", "sin embargo", "aunque", "mientras"],
  evidence: [
    ...CONNECTORS.evidence,
    "the story says",
    "the law says",
    "the data",
    "the table",
    "the text",
    "law",
    "line",
    "según",
    "la ley",
    "los datos",
    "el texto",
  ],
};
const linkFound = (text, jobs) =>
  jobs.flatMap((j) => LINKS[j] || []).find((w) => hasTerm(text, w)) || "";

const BLANK = /_{2,}/;

const ORDER = [
  "misconception",
  "blank",
  "content",
  "reasoning",
  "organization",
  "function",
  "communication",
  "vocabulary",
  "sentences",
  "grammar",
];

function dim(status, extra = {}) {
  return { status, ...extra };
}

/**
 * @param {{ task: object, lesson: object, text: string, level?: "substantial"|"light"|"independent", modality?: "writing"|"speaking" }} input
 * @returns {{ words:number, language:string, dims:object, ideas:object[], misconceptions:object[], next:object|null,
 *   contentOk:boolean, reasoningOk:boolean, languageOk:boolean, strengths:object[], ledger:object, checker:string }}
 */
export function analyzeProduction({ task, lesson, text, level = "light", modality = "writing" }) {
  const src = String(text || "").trim();
  const language = responseLanguage(src);
  const spanish = language === "es";
  const a = analyzeResponse(src, {
    keyUse: task.klu,
    modality,
    stage: level === "independent" ? "independent" : "supported",
    wordBank: (lesson.vocabulary || []).map((v) => v.term),
    expected: { minWords: task.minWords, maxWords: task.minWords * 4 },
  });

  const ideas = (task.ideas || []).map((idea) => {
    const found = matches(src, idea);
    return {
      id: idea.id,
      kind: idea.kind,
      required: idea.required !== false,
      label: idea.label,
      ask: idea.ask,
      frame: idea.frame,
      found,
      quote: found ? quoteFor(src, idea) : "",
    };
  });
  const misconceptions = (task.misconceptions || [])
    .map((m) => {
      const meta = (lesson.misconceptions || []).find((x) => x.id === m.id) || {};
      return { id: m.id, label: meta.label, ask: meta.ask, quote: misconceptionIn(src, m.signal) };
    })
    .filter((m) => m.quote);

  const need = (kind) => ideas.filter((i) => i.kind === kind && i.required);
  const missing = (kind) => need(kind).filter((i) => !i.found);
  const shown = (kind) => ideas.filter((i) => i.kind === kind && i.found);
  const empty = a.words === 0 && !src;
  const dims = {};

  const contentMissing = missing("content");
  dims.content =
    empty || !need("content").length
      ? dim("not-checked")
      : misconceptions.length
        ? dim("not-yet", {
            found: misconceptions.map((m) => m.quote),
            note: misconceptions[0].label,
            next: misconceptions[0].ask,
          })
        : contentMissing.length
          ? dim("not-yet", {
              found: shown("content").map((i) => i.quote),
              note: contentMissing[0].label,
              next: contentMissing[0].ask,
              frame: contentMissing[0].frame,
            })
          : dim("met", { found: shown("content").map((i) => i.quote) });

  const reasonLink = linkFound(src, task.links || ["cause"]);
  const reasonMissing = missing("reasoning");
  dims.reasoning =
    empty || !need("reasoning").length
      ? dim("not-checked")
      : reasonMissing.length || !reasonLink || misconceptions.length
        ? dim("not-yet", {
            found: shown("reasoning").map((i) => i.quote),
            note:
              reasonMissing[0]?.label ||
              T("Connect your claim to a reason.", "Conecta tu afirmación con una razón."),
            next: reasonMissing[0]?.ask || task.reasoningAsk,
            frame: reasonMissing[0]?.frame || task.reasoningFrame,
          })
        : dim("met", { found: shown("reasoning").map((i) => i.quote) });

  const parts = (task.parts || []).map((p) => ({ ...p, found: matches(src, p) }));
  const partMissing = parts.find((p) => !p.found);
  dims.organization =
    empty || !parts.length
      ? dim("not-checked")
      : partMissing
        ? dim("not-yet", {
            note: T(`Missing part: ${partMissing.label.en.toLowerCase()}.`, `Falta una parte: ${partMissing.label.es.toLowerCase()}.`),
            next: partMissing.ask,
            frame: partMissing.frame,
            found: parts.filter((p) => p.found).map((p) => p.label.en),
          })
        : dim("met", { found: parts.map((p) => p.label.en) });

  const jobLink = linkFound(src, task.functionLinks || task.links || ["cause"]);
  dims.function = empty
    ? dim("not-checked")
    : jobLink
      ? dim("met", { found: [jobLink] })
      : dim("not-yet", {
          note: task.functionNote,
          next: task.functionAsk,
          frame: task.functionFrame,
        });

  const terms = task.terms || [];
  const used = terms.filter((t) => (t.match || [t.term]).some((p) => hasTerm(src, p)));
  const wanted = task.termsMin ?? Math.min(2, terms.length);
  dims.vocabulary =
    empty || !terms.length
      ? dim("not-checked")
      : used.length >= wanted
        ? dim("met", { found: used.map((t) => t.term) })
        : dim("not-yet", {
            found: used.map((t) => t.term),
            note: T(
              `Use ${wanted} of the subject words.`,
              `Usa ${wanted} de las palabras de la materia.`,
            ),
            next: T(
              "Which subject word says your idea more exactly?",
              "¿Qué palabra de la materia dice tu idea con más precisión?",
            ),
            bank: terms.filter((t) => !used.includes(t)).map((t) => t.term),
          });

  const linked =
    a.sentenceStats.complex + a.sentenceStats.compound > 0 ||
    Boolean(linkFound(src, ["cause", "contrast"]));
  dims.sentences =
    empty || spanish
      ? dim(
          "not-checked",
          spanish
            ? {
                note: T(
                  "English sentence patterns are checked only on English.",
                  "Las oraciones en inglés solo se revisan en inglés.",
                ),
              }
            : {},
        )
      : linked
        ? dim("met")
        : dim("not-yet", {
            note: T("Your sentences stand alone.", "Tus oraciones están separadas."),
            next: T(
              "Join two ideas with because, so or but.",
              "Une dos ideas con because, so o but.",
            ),
            frame: T("___ because ___.", "___ because ___."),
          });

  const slips = a.errors.filter((e) => e.confidence === "high");
  dims.grammar =
    empty || spanish || modality === "speaking"
      ? dim("not-checked", {
          note:
            modality === "speaking"
              ? T(
                  "Spoken answers are never checked for grammar, accent or dialect.",
                  "Las respuestas habladas nunca se revisan por gramática, acento o dialecto.",
                )
              : spanish
                ? T(
                    "English patterns are checked only on English.",
                    "Los patrones del inglés solo se revisan en inglés.",
                  )
                : undefined,
        })
      : slips.length
        ? dim("not-yet", {
            found: slips.slice(0, 2).map((e) => e.text),
            note: T(slips[0].name, slips[0].name),
            next: T(
              "Read that part aloud. Which word would you change?",
              "Lee esa parte en voz alta. ¿Qué palabra cambiarías?",
            ),
          })
        : dim("met");

  const short = a.words < task.minWords;
  const blank = BLANK.test(src);
  dims.communication = empty
    ? dim("not-checked")
    : blank
      ? dim("not-yet", {
          note: T("A blank is still empty.", "Un espacio sigue vacío."),
          next: T(
            "Fill each blank with your own words.",
            "Llena cada espacio con tus propias palabras.",
          ),
        })
      : short
        ? dim("not-yet", {
            note: T("A reader needs a little more.", "El lector necesita un poco más."),
            next: T(
              "Add one detail that shows what you mean.",
              "Añade un detalle que muestre lo que quieres decir.",
            ),
          })
        : dim("met");

  const queue = [];
  if (misconceptions.length)
    queue.push([
      "misconception",
      "content",
      { note: misconceptions[0].label, next: misconceptions[0].ask },
    ]);
  if (blank) queue.push(["blank", "communication", dims.communication]);
  for (const key of Object.keys(dims))
    if (dims[key].status === "not-yet") queue.push([key, key, dims[key]]);
  queue.sort((x, y) => ORDER.indexOf(x[0]) - ORDER.indexOf(y[0]));
  const first = queue[0];
  const next = first
    ? {
        dimension: first[1],
        misconception: first[0] === "misconception" ? misconceptions[0].id : null,
        note: first[2].note || null,
        ask: first[2].next || null,
        // Help follows the support level: a frame only while a frame is part of the chosen help.
        frame: level === "substantial" ? first[2].frame || null : null,
        bank: level === "substantial" ? first[2].bank || null : null,
      }
    : null;

  if (spanish && !next && src)
    return finish({
      dimension: "function",
      misconception: null,
      note: T("Your ideas in Spanish count.", "Tus ideas en español cuentan."),
      ask: T("Now say one of your reasons in English.", "Ahora di una de tus razones en inglés."),
      frame: level === "substantial" ? task.functionFrame || null : null,
      bank: null,
    });
  return finish(next);

  function finish(step) {
    const met = (k) => dims[k].status === "met";
    return {
      checker: CHECKER_VERSION,
      words: a.words,
      language,
      modality,
      level,
      dims,
      ideas,
      misconceptions,
      next: step,
      contentOk: met("content"),
      reasoningOk: met("reasoning"),
      languageOk:
        ["function", "communication", "organization", "vocabulary"].every(
          (k) => dims[k].status !== "not-yet",
        ) &&
        met("function") &&
        met("communication"),
      ledger: a.ledger,
    };
  }
}

/** Which dimensions improved between two analyses of the same task: the evidence that feedback was used. */
export function compareAttempts(before, after) {
  const gained = [];
  const lost = [];
  for (const [key, now] of Object.entries(after.dims)) {
    const was = before.dims[key]?.status;
    if (was === "not-yet" && now.status === "met") gained.push(key);
    if (was === "met" && now.status === "not-yet") lost.push(key);
  }
  return { gained, lost, words: after.words - before.words };
}
