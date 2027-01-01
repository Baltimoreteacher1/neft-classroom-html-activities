// Markup for Math Studio: the lesson page (/math/studio/<id>/), the finder (/math/studio/), and the stage bar that
// the Practice and Challenge studios and the Learning Labs carry so they read as stages of one product.
import { buildVocabMatcher, isConceptEntry } from "@eduwonderlab/engine/core/vocab-match.js";
import { withCurriculumShell } from "../../tools/lib/curriculum-shell.mjs";
import { backgroundData } from "./homework-background.mjs";
import { mathStudioLabCard } from "./learning-lab-card.mjs";
import { unitArt } from "./math-studio-art.mjs";
import { discoverCallback, discoverPanel, loadDiscover } from "./math-studio-discover.mjs";
import { renderDiagram } from "./math-studio-figures.mjs";
import { kcfFigure } from "./math-studio-kcf.mjs";
import { numberedParts } from "./math-studio-key-idea.mjs";
import { bi, esc, stageHead } from "./math-studio-markup.mjs";
import { propertiesStage } from "./math-studio-properties.mjs";
import {
  advancedExample,
  gamesShelf,
  helpButton,
  helpPanel,
  ideaCards,
  levelSwitch,
  loadPlus,
  plusData,
} from "./math-studio-stages.mjs";
import {
  framesHtml,
  loadVisuals,
  toolSlot,
  visData,
  withItemFigures,
} from "./math-studio-visuals.mjs";

export { esc };

const json = (o) => JSON.stringify(o).replace(/</g, "\\u003c");

export const STAGE_INFO = [
  ["understand", "Understand", "Comprende", "Terms, key idea, and worked examples"],
  ["practice", "Practice", "Practica", "Regular and Advanced practice"],
  ["apply", "Apply", "Aplica", "Use the idea in a new situation"],
  ["reflect", "Reflect", "Reflexiona", "Show what you know on your own"],
  ["mstar", "MSTAR", "MSTAR", "Questions in the style of the state test"],
  ["games", "Games", "Juegos", "Games that practice this skill"],
];

export const PROPERTIES_STAGE = [
  "properties",
  "Properties",
  "Propiedades",
  "Commutative, associative, and distributive properties for algebraic expressions",
];

export function stagesFor(id) {
  return id === "6-6" ? [PROPERTIES_STAGE, ...STAGE_INFO] : STAGE_INFO;
}

/** The compact stage bar. `current` is a stage key; on the studio page the runtime keeps aria-current in step. */
export function stageBar(
  id,
  current,
  { inPage = false, label = "", from = "practice", tools = "" } = {},
) {
  return `${stageNav(id, current, { inPage, label, tools })}${!inPage && current === "practice" ? backgroundStrip(id, from) : ""}`;
}

/** A slim card under the bar on the Practice and Challenge studios: the lesson's background skills, one tap away. It
 * opens the Learning Lab's Background knowledge panel (picture, steps, Listen, quick check) and offers the way back. */
function backgroundStrip(id, from) {
  const skills = backgroundData()[id]?.skills;
  if (!skills) return "";
  return `<aside class="ms-bgcard" aria-label="Background knowledge"><span class="ms-bgcard__icon" aria-hidden="true">🔑</span><p class="ms-bgcard__text"><strong>${bi("Need a refresher first?", "¿Necesitas un repaso primero?")}</strong> <span>${bi(skills.map((x) => x.name.en).join(" · "), skills.map((x) => x.name.es).join(" · "))}</span></p><a class="ms-bgcard__go" href="${base(id)}?background=1&amp;from=${from}#understand">${bi("Background knowledge", "Conocimientos previos")}</a></aside>`;
}
const base = (id) => `/math/studio/${id}/`;

function stageNav(id, current, { inPage, label, tools = "" }) {
  const base = `/math/studio/${id}/`;
  const list = stagesFor(id);
  return `<nav class="ms-stagebar" aria-label="Learning Lab stages for lesson ${esc(id)}" data-ms-lesson="${esc(id)}"><a class="ms-stagebar__home" href="${base}">Learning Lab <span>${esc(label || `Lesson ${id}`)}</span></a><ol>${list
    .map(
      ([key, en, es], i) =>
        `<li><a href="${inPage ? `#${key}` : `${base}#${key}`}" data-stage-link="${key}"${key === current ? ' aria-current="step"' : ""}><span class="ms-step" aria-hidden="true">${i + 1}</span>${bi(en, es)}</a></li>`,
    )
    .join("")}</ol>${tools}</nav>`;
}

/** The bar for a Learning Lab, which serves several lessons: one Math Studio link per lesson. */
export function labBar(lab) {
  return `<nav class="ms-stagebar ms-stagebar--lab" aria-label="Use this lab in Learning Lab (Practice HTML)"><a class="ms-stagebar__home" href="/math/studio/">Learning Lab (Practice HTML)</a><p>This model supports ${lab.lessons
    .map((l) => `<a href="/math/studio/${esc(l)}/#understand">Lesson ${esc(l)}</a>`)
    .join(
      " and ",
    )}. Open a lesson to understand, practice, apply and reflect in one place.</p></nav>`;
}

// The card heading already says these; only a title that adds something ("Your turn: test a solution") is printed.
const PLAIN_TITLES =
  /^(watch me|let['’]s (try|do one) together|now it['’]s your turn|your turn|now you try)$/i;

/** A worked example the runtime reveals one step at a time; "Your turn" ends with the student's own answer. */
const steps = (s, turn = false, fig = null, pictures = "") =>
  s
    ? `<article class="ms-worked" data-walk>${PLAIN_TITLES.test(s.title) ? "" : `<h4>${esc(s.title)}</h4>`}${pictures || (fig?.svg ? `<figure class="ms-worked-fig" aria-label="${esc(fig.alt || s.title || "Worked example visual")}">${fig.svg}</figure>` : "")}<ol>${s.lines.map((l, i) => `<li>${bi(l, s.linesEs?.[i])}</li>`).join("")}</ol><div class="ms-row ms-walk"><button type="button" class="ms-btn" data-walk-next>${bi("Show the next step", "Mostrar el siguiente paso")}</button><button type="button" class="ms-btn ms-btn--link" data-walk-all>${bi("Show all steps", "Mostrar todos los pasos")}</button></div>${turn ? `<label class="ms-label" for="ms-yourturn">${bi("My answer and what it means", "Mi respuesta y lo que significa")}</label><textarea id="ms-yourturn" rows="3"></textarea>` : ""}</article>`
    : "";

/** Collapsible interactive visual workbench mounted lazily by studio.mjs (Understand, Practice, Apply). */
function visualBench(key, en, es, { fig = null } = {}) {
  const refFig = fig?.svg
    ? `<details class="ms-vbench__ref"><summary>${bi("Lesson worked-example visual", "Visual del ejemplo de la lección")}</summary><figure class="ms-worked-fig" aria-label="${esc(fig.alt || "Lesson worked-example visual")}">${fig.svg}</figure></details>`
    : "";
  return `<details class="ms-vbench" id="ms-${key}-bench" data-vbench="${key}">
    <summary class="ms-vbench__sum"><span class="ms-vbench__icon" aria-hidden="true">🎛️</span><strong>${bi(en, es)}</strong><span class="ms-vbench__tag">${bi("Interactive", "Interactivo")}</span></summary>
    <div class="ms-vbench__body">
      <div class="ms-vbench__head">
        <p class="ms-vbench__guide ms-muted" data-vbench-guide="${key}"></p>
        <button type="button" class="ms-btn ms-btn--quiet ms-btn--sm" data-vbench-reset="${key}">${bi("Reset", "Reiniciar")}</button>
      </div>
      <div class="ms-model ms-vbench__host" data-vbench-host="${key}"><p class="ms-muted">${bi("Loading interactive model…", "Cargando el modelo interactivo…")}</p></div>
${refFig ? `      ${refFig}\n` : ""}    </div>
  </details>`;
}

/** Key ideas are written as "Title. Formula: ... 1. ... 2. ..." — show the numbered points as a list when they are there. */
function keyIdea(text, textEs) {
  if (!text) return "";
  const [head, ...parts] = numberedParts(text);
  return `<aside class="ms-keyidea" aria-label="Key idea"><h3>${bi("Key idea", "Idea clave")}</h3><p>${esc(head)}</p>${parts.length ? `<ol>${parts.map((p) => `<li>${esc(p.replace(/^\d+\.\s/, ""))}</li>`).join("")}</ol>` : ""}${textEs ? `<p class="t-es" lang="es">${esc(textEs)}</p>` : ""}</aside>`;
}

/** The first vocabulary entry is usually the lesson topic ("Display Data with Histograms"): Explore states it as the
 * idea, then lists the words. A one-word or lower-case first entry ("Integer", "vertex") is a word like the rest. */
function lessonWords(L) {
  const [first, ...rest] = L.understand.vocabulary || [];
  if (!first) return { topic: null, list: [] };
  const isTopic = /^[A-Z]/.test(first.term) && first.term.trim().split(/\s+/).length >= 2;
  return isTopic ? { topic: first, list: rest } : { topic: null, list: [first, ...rest] };
}

/** The word check in Understand: two "which word means…?" questions from the lesson's own words, three choices each. */
function wordQuiz(L) {
  const { list } = lessonWords(L);
  const words = list.filter((v) => v.definition);
  if (words.length < 3) return [];
  return words.slice(0, 2).map((v, i) => {
    const others = words.filter((w) => w !== v).slice(i, i + 2);
    const choices = [v, ...others];
    // Rotate so the right answer is not always first.
    const shift = (i + 1) % choices.length;
    const order = [...choices.slice(shift), ...choices.slice(0, shift)];
    return {
      id: `words-${i}`,
      kind: "mc",
      prompt: `Which word means: “${v.definition}”`,
      promptEs: v.definitionEs ? `¿Qué palabra significa: «${v.definitionEs}»?` : undefined,
      choices: order.map((w) => w.term),
      choicesEs: order.every((w) => w.termEs) ? order.map((w) => w.termEs) : undefined,
      correct: order.indexOf(v),
      hints: [
        "Look back at the word cards above.",
        `Find the card whose meaning talks about: ${v.definition.split(/[.;]/)[0].toLowerCase()}.`,
      ],
      explanation: `${v.term}: ${v.definition}`,
      explanationEs: v.termEs && v.definitionEs ? `${v.termEs}: ${v.definitionEs}` : undefined,
    };
  });
}

/**
 * The underlined-word pop-ups (the site's vocabulary pattern, as on the homework pages and graphic novels): the
 * lesson's own words, without concept statements, matched with the shared index from engine/core/vocab-match.js.
 * The page carries the words and the prebuilt pattern; assets/math-studio/vocab.mjs underlines and opens them.
 */
function vocabLinks(L) {
  const words = (L.understand.vocabulary || []).filter((v) => !isConceptEntry(v));
  const m = buildVocabMatcher(words);
  return m ? { words, regexSource: m.regexSource, lookup: m.lookup } : null;
}

/** Words to know, shown first: Explore gets the first four, Understand all of them. */
/** `from`: where `list` starts in the lesson's vocabulary, so a card opens its own word. */
function wordCards(list, { flip = false, from = 0 } = {}) {
  const meaning = (v) =>
    `<p>${bi(v.definition, v.definitionEs)}</p>${v.example ? `<p class="ms-muted">${esc(v.example)}</p>` : ""}`;
  // Understand: each card is a button; the student says what the word means, then taps to open the word's card
  // (picture, English and Spanish), the same card the underlined words open.
  if (flip)
    return `<ul class="ms-words ms-words--flip">${list
      .map(
        (v, i) =>
          `<li><button type="button" class="ms-flip" data-word="${i + from}" aria-haspopup="dialog">${v.image ? `<img class="ms-flip__img" src="${esc(v.image)}" alt="" width="72" height="72" loading="lazy">` : ""}<strong>${bi(v.term, v.termEs)}</strong><span class="ms-flip__hint">${bi("Tap to see the picture and meaning", "Toca para ver la imagen y el significado")}</span></button></li>`,
      )
      .join("")}</ul>`;
  return `<ul class="ms-words">${list
    .map(
      (v) =>
        `<li>${v.image ? `<img src="${esc(v.image)}" alt="" width="56" height="56" loading="lazy">` : ""}<div><strong>${bi(v.term, v.termEs)}</strong>${meaning(v)}</div></li>`,
    )
    .join("")}</ul>`;
}
/** The lesson's background skills (data/family-background/<id>.json), shared with the family homework page. */
const backgroundOf = (L) => backgroundData()[L.id]?.skills || null;

/**
 * Background knowledge: a key card at the top of "Start here" and the dialog it opens (assets/math-studio/background.mjs
 * fills it). Names the skills on the card itself, so a student sees what it covers before opening it.
 */
function backgroundCard(L) {
  const skills = backgroundOf(L);
  if (!skills) return "";
  return `<div class="ms-bg-card">
        <span class="ms-bg-card__icon" aria-hidden="true">🔑</span>
        <div class="ms-bg-card__text"><strong>${bi("Background knowledge", "Conocimientos previos")}</strong><span>${bi(`${skills.length} skill${skills.length > 1 ? "s" : ""} you need for today: ${skills.map((s) => s.name.en).join(" · ")}`, `${skills.length === 1 ? "La destreza que" : `Las ${skills.length} destrezas que`} necesitas hoy: ${skills.map((s) => s.name.es).join(" · ")}`)}</span></div>
        <button type="button" class="ms-btn" id="ms-bg-open" aria-haspopup="dialog">${bi("Open", "Abrir")}</button>
      </div>
      <dialog class="ms-bg-dialog" id="ms-bg-dialog" aria-labelledby="ms-bg-title">
        <div class="ms-bg-dialog__head"><h2 id="ms-bg-title">🔑 ${bi("Background knowledge", "Conocimientos previos")}</h2><button type="button" class="ms-btn ms-btn--quiet" data-bg-close aria-label="Close">✕</button></div>
        <p class="ms-muted">${bi("Learn it, see it, then try one quick question.", "Apréndelo, míralo y luego prueba una pregunta rápida.")}</p>
        <div class="ms-bg-tabs" data-bg-tabs></div>
        <div data-bg-body></div>
      </dialog>`;
}

/** The start of Explore: what the student will do, in three steps, and the words they need. The model loads only after
 * "Start exploring", so the first screen is short. */
function _exploreStart(L) {
  const parts = L.explore?.kind === "expression-parts";
  const plan = parts
    ? [
        [
          "Meet the four parts of an expression, one at a time.",
          "Conoce las cuatro partes de una expresión, una a la vez.",
        ],
        ["Tap to name each part.", "Toca para nombrar cada parte."],
        ["Build your own expression and evaluate it.", "Construye tu propia expresión y evalúala."],
      ]
    : [
        ["Read the words below.", "Lee las palabras de abajo."],
        [
          "Open the model and change one number at a time.",
          "Abre el modelo y cambia un número a la vez.",
        ],
        [
          "Answer the questions beside the model, one at a time.",
          "Responde las preguntas junto al modelo, una a la vez.",
        ],
      ];
  const { topic, list } = parts ? { topic: null, list: [] } : lessonWords(L);
  return `<section class="ms-start" id="ms-gate" aria-labelledby="ms-start-h">
      <h3 id="ms-start-h">${bi("Start here", "Empieza aquí")}</h3>
      ${backgroundCard(L)}
      ${topic ? `<p class="ms-start__topic"><strong>${bi(topic.term, topic.termEs)}:</strong> ${bi(topic.definition, topic.definitionEs)}</p>` : ""}
      <ol class="ms-start__plan" data-gate-only>${plan.map(([en, es]) => `<li>${bi(en, es)}</li>`).join("")}</ol>
      ${list.length ? `<h4>${bi("Words to know", "Palabras clave")}</h4>${wordCards(list.slice(0, 4))}` : ""}
      <p data-gate-only><button type="button" class="ms-btn" id="ms-begin">${bi("Start exploring", "Empezar a explorar")}</button></p>
    </section>`;
}

/** A static, labelled picture of the lesson's own expression (a·v ± b) for Understand. */
function partsFigure(x) {
  const tok = (part, text) =>
    `<button type="button" class="ms-tok ms-tok--${part}" data-fig-part="${part}">${esc(text)}</button>`;
  const op = x.op === "-" ? "−" : "+";
  const term = (inner) =>
    `<span class="ms-term">${inner}<span class="ms-term__brace" aria-hidden="true"></span><span class="ms-term__label">${bi("term", "término")}</span></span>`;
  const vt = `${x.a === 1 ? "" : x.a}${x.variable}`;
  const item = (part, en, es) =>
    `<li class="ms-legend--${part}" data-fig-legend="${part}" hidden>${bi(en, es)}</li>`;
  return `<figure class="ms-partsfig" data-partsfig><figcaption><strong>${bi("Parts of an expression: tap each coloured part", "Partes de una expresión: toca cada parte de color")}</strong></figcaption><div class="ms-expr" role="group" aria-label="${esc(`${vt} ${op} ${x.b}`)}">${term(`${x.a === 1 ? "" : tok("coefficient", x.a)}${tok("variable", x.variable)}`)}<span class="ms-op" aria-hidden="true">${op}</span>${term(tok("constant", x.b))}</div><ul class="ms-legend" aria-live="polite">${item("coefficient", `Coefficient: ${x.a} — the number multiplied by the variable`, `Coeficiente: ${x.a} — el número que multiplica a la variable`)}${item("variable", `Variable: ${x.variable} — a letter for a number that can change`, `Variable: ${x.variable} — una letra para un número que puede cambiar`)}${item("constant", `Constant: ${x.b} — a number with no variable; it stays the same`, `Constante: ${x.b} — un número sin variable; no cambia`)}<li class="ms-legend--term" data-fig-legend="term" hidden>${bi(`Terms: 2 — the parts joined by + or −: ${vt} and ${x.b}`, `Términos: 2 — las partes unidas por + o −: ${vt} y ${x.b}`)}</li></ul></figure>`;
}

/**
 * Understand, built one step at a time from simple to harder: (the parts, 6-5) → words → a word check → the idea →
 * Watch me → Let's do one together → Your turn → an easier then a harder check question → the key idea.
 * Each step opens when the one before it is done (studio.mjs); the runtime fills the word check and the questions.
 */
function understand(L, vis, plus) {
  const u = L.understand;
  const { topic, list } = lessonWords(L);
  const cont = (en = "Continue", es = "Continuar") =>
    `<p class="ms-ustep__next"><button type="button" class="ms-btn" data-ucontinue>${bi(en, es)}</button></p>`;
  const step = (key, en, es, body, next = cont(), only = "") => ({ key, en, es, body, next, only });
  const steps_ = [
    L.explore?.kind === "expression-parts" &&
      step(
        "parts",
        "The parts of an expression",
        "Las partes de una expresión",
        partsFigure(L.explore),
      ),
    list.length &&
      step(
        "words",
        "Words to know",
        "Palabras clave",
        `<p class="ms-muted">${bi("Say what each word means, then tap the card to check.", "Di qué significa cada palabra y luego toca la tarjeta para comprobar.")}</p>${topic ? `<p class="ms-topic"><strong>${bi(topic.term, topic.termEs)}:</strong> ${bi(topic.definition, topic.definitionEs)}</p>` : ""}${wordCards(list, { flip: true, from: topic ? 1 : 0 })}<p class="ms-flip__score" aria-live="polite"></p>`,
      ),
    wordQuiz(L).length &&
      step(
        "wordcheck",
        "Check the words",
        "Comprueba las palabras",
        `<div data-ucheck="words"></div>`,
        cont(),
      ),
    step(
      "idea",
      u.heading || "The big idea",
      u.headingEs || "La idea principal",
      `${u.intro ? `<p class="ms-lead">${bi(u.intro, u.introEs)}</p>` : ""}${u.picture ? `<figure class="ms-picture"><img src="${esc(u.picture.src)}" alt="${esc(u.picture.alt || "")}" loading="lazy"><figcaption>${bi(u.picture.context || "", u.picture.contextEs)}</figcaption></figure>` : ""}${ideaCards(plus.idea)}`,
    ),
    u.iDo &&
      step(
        "ido",
        "Watch me",
        "Mírame",
        `${steps(u.iDo, false, u.workedFigure, framesHtml(vis.ido))}${visualBench("understand", "Try this idea in the interactive model", "Prueba esta idea en el modelo interactivo")}`,
      ),
    u.kcf &&
      step(
        "kcf",
        "Keep, Change, Flip",
        "Conserva, Cambia, Voltea",
        `<p class="ms-muted">${bi("Say each move before you show it. Then check the answer with the model.", "Di cada paso antes de mostrarlo. Luego comprueba la respuesta con el modelo.")}</p>${kcfFigure(u.kcf, { esc, bi })}`,
      ),
    u.weDo &&
      step(
        "wedo",
        "Let’s do one together",
        "Hagamos uno juntos",
        `<p class="ms-muted">${bi("Before each step, say what you think comes next. Then show it.", "Antes de cada paso, di qué crees que sigue. Luego muéstralo.")}</p>${steps(u.weDo, false, null, framesHtml(vis.wedo))}`,
      ),
    u.youDo &&
      step("youdo", "Your turn", "Tu turno", `${toolSlot(vis, "youdo")}${steps(u.youDo, true)}`),
    L.practice.regular.length &&
      step(
        "check1",
        "Check yourself: a first question",
        "Compruébalo: una primera pregunta",
        `<div data-ucheck="0"></div>`,
      ),
    L.practice.regular.length > 1 &&
      step(
        "check2",
        "Check yourself: a harder question",
        "Compruébalo: una pregunta más difícil",
        `<div data-ucheck="1"></div>`,
      ),
    plus.advanced?.lines?.length &&
      step(
        "advanced",
        "Advanced example",
        "Ejemplo avanzado",
        advancedExample(plus.advanced),
        cont(),
        "challenge",
      ),
    step(
      "summary",
      "Put it together",
      "Júntalo todo",
      `${keyIdea(u.keyIdea, u.keyIdeaEs)}${u.mistake ? `<details class="ms-support"><summary>${bi("Watch out for a common mistake", "Cuidado con un error común")}</summary><p>${esc(u.mistake)}</p></details>` : ""}${u.frame ? `<details class="ms-support"><summary>${bi("Sentence frame", "Marco de oración")}</summary><p class="ms-frame">${bi(u.frame, u.frameEs)}</p></details>` : ""}`,
      `<p class="ms-row"><button type="button" class="ms-btn" data-goto="practice">${bi("Go to Practice", "Ir a Practica")}</button>${u.iDo ? `<button type="button" class="ms-btn ms-btn--quiet" data-open-bench="ms-understand-bench">${bi("See it in the model", "Míralo en el modelo")}</button>` : ""}</p>`,
    ),
  ].filter(Boolean);
  return `<div class="ms-understand">
    <div class="ms-uprogress"><button type="button" class="ms-btn ms-btn--quiet ms-btn--sm" data-uback>${bi("Back", "Atrás")}</button><ol class="ms-uprogress__dots"></ol><span class="ms-uprogress__text" aria-live="polite"></span></div>
    ${steps_
      .map(
        (st, i) =>
          `<section class="ms-ustep" data-ustep="${i}" data-ukey="${st.key}"${st.only ? ` data-for-level="${st.only}"` : ""}${i ? " hidden" : ""} aria-labelledby="ms-u-${st.key}"><h3 id="ms-u-${st.key}" tabindex="-1"><span class="ms-ustep__n" aria-hidden="true">${i + 1}</span><span class="sr-only">${bi(`Step ${i + 1} of ${steps_.length}:`, `Paso ${i + 1} de ${steps_.length}:`)} </span>${bi(st.en, st.es)}</h3><div class="ms-ustep__body">${st.body}</div>${st.next}</section>`,
      )
      .join("")}
  </div>`;
}

function blanksMarkup(prompt, promptEs, answers) {
  if (!prompt) return "";
  const build = (str, lang) => {
    let i = 0;
    return esc(str).replace(/___/g, () => {
      const idx = i++;
      const ans = answers?.[idx];
      const w = ans && String(ans).length > 8 ? 130 : 72;
      return `<input class="ms-blank" type="text" data-blank-lang="${lang}" data-blank-idx="${idx}" style="width:${w}px" aria-label="${lang === "es" ? `Espacio ${idx + 1}` : `Blank ${idx + 1}`}" autocomplete="off" spellcheck="false">`;
    });
  };
  const hasBlanks = prompt.includes("___");
  const enHtml = build(prompt, "en");
  const esHtml = promptEs ? build(promptEs, "es") : "";
  const inner = `<p class="ms-frame ms-frame--interactive"><span class="t-en">${enHtml}</span>${esHtml && esHtml !== enHtml ? `<span class="t-es" lang="es">${esHtml}</span>` : ""}</p>`;
  if (!hasBlanks || !answers?.some((a) => a !== null && a !== undefined)) return inner;
  return `${inner}<div class="ms-row ms-row--tight"><button type="button" class="ms-btn ms-btn--quiet ms-btn--sm" data-check-blanks>${bi("Check blanks", "Revisar espacios")}</button><span class="ms-inline-fb" data-blanks-fb role="status" aria-live="polite"></span></div>`;
}

function apply(L, vis) {
  const a = L.apply;
  const hintBox = (key, hints) =>
    hints?.length
      ? `<div class="ms-row ms-row--tight"><button type="button" class="ms-btn ms-btn--quiet ms-btn--sm" data-apply-hint="${key}">${bi("Hint", "Pista")}</button></div><div class="ms-hints" data-apply-hints="${key}"></div>`
      : "";
  const task = (
    key,
    title,
    titleEs,
    body,
    extra = "",
    labelEn = "My work and reasoning",
    labelEs = "Mi trabajo y razonamiento",
  ) =>
    `<article class="ms-task" data-apply="${key}"><h3>${bi(title, titleEs)}</h3><div class="ms-task__read">${body}${toolSlot(vis, `apply.${key}`)}</div><div class="ms-task__work">${extra}<label class="ms-label" for="ms-apply-${key}">${bi(labelEn, labelEs)}</label><textarea id="ms-apply-${key}" rows="4" data-apply-input="${key}"></textarea><div class="ms-row"><button type="button" class="ms-btn ms-btn--quiet" data-compare="${key}">${bi("Check & compare", "Revisar y comparar")}</button></div><div class="ms-compare" data-compare-out="${key}" hidden></div></div></article>`;

  const parts = [];
  if (a.wordProblem) {
    const wp = a.wordProblem;
    const guide = wp.guide?.[0]
      ? `<div class="ms-apply-step" data-guide-box="word"><p class="ms-eyebrow">${bi("Step 1 · Guide me", "Paso 1 · Guíame")}</p><p>${bi(wp.guide[0].q, wp.guide[0].qEs)}</p><div class="ms-row ms-row--tight"><input class="ms-input ms-input--sm" type="text" inputmode="decimal" data-guide-input="word" aria-label="Step 1 answer" autocomplete="off"><span class="ms-muted">${wp.guide[0].unit ? bi(wp.guide[0].unit, wp.guide[0].unitEs) : ""}</span><button type="button" class="ms-btn ms-btn--quiet ms-btn--sm" data-guide-check="word">${bi("Check step", "Revisar paso")}</button></div><div class="ms-inline-fb" data-guide-fb="word" role="status" aria-live="polite"></div></div>`
      : "";
    const solveBox =
      wp.answer != null
        ? `<div class="ms-apply-step" data-word-box="word"><p class="ms-eyebrow">${bi(wp.guide?.[0] ? "Step 2 · Final answer" : "Solve", wp.guide?.[0] ? "Paso 2 · Respuesta final" : "Resuelve")}</p><div class="ms-row ms-row--tight"><input class="ms-input ms-input--sm" type="text" inputmode="decimal" data-word-input="word" aria-label="Final numeric answer" autocomplete="off"><span class="ms-muted">${wp.unit ? bi(wp.unit, wp.unitEs) : ""}</span><button type="button" class="ms-btn ms-btn--sm" data-word-check="word">${bi("Check answer", "Revisar respuesta")}</button></div><div class="ms-inline-fb" data-word-fb="word" role="status" aria-live="polite"></div></div>`
        : "";
    const img = wp.image
      ? `<img class="ms-task__img" src="${esc(wp.image)}" alt="${esc(wp.imageAlt || "")}" loading="lazy">`
      : "";
    parts.push(
      task(
        "word",
        wp.title ? `Apply in context: ${wp.title}` : "Apply in context",
        wp.titleEs ? `Aplica en contexto: ${wp.titleEs}` : "Aplica en contexto",
        `${img}<p class="ms-prompt">${bi(wp.prompt || wp.text, wp.promptEs)}</p>`,
        `${guide}${solveBox}${hintBox("word", wp.hints)}`,
        "Explain how you solved it",
        "Explica cómo lo resolviste",
      ),
    );
  }
  if (a.scenario) {
    const sc = a.scenario;
    // A hands-on tool replaces the finished diagram, which could show the answer before the student works.
    const diagram = sc.diagram && !vis.apply?.scenario?.tool ? renderDiagram(sc.diagram) : "";
    const q = sc.question
      ? `<p class="ms-apply-question"><strong>${bi("Question:", "Pregunta:")}</strong> ${bi(sc.question, sc.questionEs)}</p>`
      : "";
    const blanks = blanksMarkup(sc.prompt, sc.promptEs, sc.answers);
    parts.push(
      task(
        "scenario",
        "Real-world connection",
        "Conexión con el mundo real",
        `<p>${bi(sc.text, sc.textEs)}</p>${diagram}${q}`,
        blanks,
      ),
    );
  }
  if (a.reasoning) {
    const r = a.reasoning;
    const frame = r.sentenceFrame
      ? `<p class="ms-frame">${bi(r.sentenceFrame, r.sentenceFrameEs)}</p>`
      : "";
    parts.push(
      task(
        "reasoning",
        r.title ? `Reasoning challenge: ${r.title}` : "Reasoning challenge",
        r.titleEs ? `Reto de razonamiento: ${r.titleEs}` : "Reto de razonamiento",
        `<p class="ms-prompt">${bi(r.prompt, r.promptEs)}</p>`,
        `${frame}${hintBox("reasoning", r.hints)}`,
      ),
    );
  }
  const cr = a.create || { prompt: L.lab.create };
  const rubricHtml = cr.rubric?.length
    ? `<fieldset class="ms-rubric"><legend>${bi("Self-check rubric", "Lista de verificación")}</legend>${cr.rubric
        .map(
          (item, i) =>
            `<label class="ms-rubric__item"><input type="checkbox" data-rubric-idx="${i}"><span>${bi(item.en, item.es)}</span></label>`,
        )
        .join("")}</fieldset>`
    : "";
  const scratchpad = `<details class="ms-support ms-scratchpad"><summary>${bi("Test a number or expression", "Prueba un número o una expresión")}</summary><div class="ms-row ms-row--tight"><input class="ms-input ms-input--expr" type="text" data-calc-expr placeholder="e.g. 5t + 12 or 25 + 8*6" aria-label="Expression to test" autocomplete="off"><input class="ms-input ms-input--vars" type="text" data-calc-vars placeholder="t=4" aria-label="Variable values (optional)" autocomplete="off"><button type="button" class="ms-btn ms-btn--quiet ms-btn--sm" data-calc-run>${bi("Evaluate", "Evaluar")}</button><span class="ms-calc-out" data-calc-out aria-live="polite"></span></div></details>`;
  parts.push(
    task(
      "create",
      `Create & verify: ${L.title}`,
      "Crea y verifica",
      `<p class="ms-prompt">${bi(cr.prompt, cr.promptEs)}</p>`,
      `${scratchpad}${rubricHtml}`,
      "My creation and explanation",
      "Mi creación y explicación",
    ),
  );

  const hud = `<div class="ms-apply-hud" id="ms-apply-hud"><span class="ms-apply-hud__stat" data-apply-hud="progress"></span><span class="ms-apply-hud__stat" data-apply-hud="checks"></span><button type="button" class="ms-btn ms-btn--quiet ms-btn--sm" data-apply-print>${bi("Print / Save Apply Work", "Imprimir / Guardar trabajo")}</button></div>`;
  const optional = a.optional?.length
    ? `<details class="ms-optional"><summary><h3>${bi("More to explore: projects and stories", "Más para explorar: proyectos e historias")}</h3></summary><p class="ms-muted">${bi("For extra exploration. These do not count as evidence of mastery.", "Para explorar más. No cuentan como evidencia de dominio.")}</p><ul>${a.optional.map((o) => `<li><a href="${esc(o.href)}">${esc(o.label)}</a></li>`).join("")}</ul></details>`
    : "";
  return `${visualBench("apply", "Open interactive visual model", "Abrir modelo visual interactivo", { fig: L.understand.workedFigure })}<div class="ms-apply">${parts.join("")}</div>${hud}${optional}`;
}

/** Key words in the hero: the lesson's own words (the same list the underlined words use), each opening its card. */
function heroWords(L) {
  const all = vocabLinks(L)?.words || [];
  // Keep each word once ("The Distributive Property" and "Distributive Property" are one word), with its index in
  // the full list so the button opens the right card.
  const seen = new Set();
  const words = [];
  all.forEach((v, i) => {
    const k = v.term
      .toLowerCase()
      .replace(/^the\s+/, "")
      .trim();
    if (!seen.has(k)) seen.add(k), words.push({ ...v, i });
  });
  if (!words.length) return "";
  return `<div class="ms-hero__words"><ul>${words
    .slice(0, 6)
    .map(
      (v) =>
        `<li><button type="button" class="ms-hero-word" data-hero-word="${v.i}" aria-haspopup="dialog"><span>${esc(v.term)}</span>${v.termEs ? `<span class="ms-hero-word__es" lang="es">${esc(v.termEs)}</span>` : ""}</button></li>`,
    )
    .join("")}</ul></div>`;
}

/** Model-backed questions get a second, more open-ended loop: predict, change one control, test, then explain. */
function predictionPlayground(L) {
  const items = [
    ...(L.practice.regular || [])
      .filter((item) => item.model)
      .map((item, index) => ({ item, level: "regular", index })),
    ...(L.practice.challenge || [])
      .filter((item) => item.model)
      .map((item, index) => ({ item, level: "challenge", index })),
  ];
  if (!items.length) return "";
  return `<details class="ms-more ms-prediction-launch" id="ms-prediction-playground" data-prediction-playground>
    <summary><span class="ms-prediction-launch__icon" aria-hidden="true">↗</span><strong>${bi("Prediction Playground", "Laboratorio de predicciones")}</strong><span class="ms-more__tag">${bi("Build an experiment", "Crea un experimento")}</span></summary>
    <div class="ms-prediction-launch__body">
      <p class="ms-prediction-launch__intro">${bi("Start with numbers from one of this lesson’s questions. Predict first, change one value, then watch the model test your idea.", "Empieza con los números de una pregunta de esta lección. Primero predice, cambia un valor y observa cómo el modelo pone a prueba tu idea.")}</p>
      <label class="ms-label" for="ms-prediction-question">${bi("Choose a question to explore", "Elige una pregunta para explorar")}</label>
      <select class="ms-input ms-prediction-launch__select" id="ms-prediction-question" data-prediction-question>${items
        .map(({ level, index }) => {
          const en = `${level === "challenge" ? "Advanced" : "Regular"} · Question ${index + 1}`;
          const es = `${level === "challenge" ? "Avanzada" : "Regular"} · Pregunta ${index + 1}`;
          return `<option value="${level}|${index}">${esc(en)} / ${esc(es)}</option>`;
        })
        .join("")}</select>
      <p class="ms-prediction-launch__question" data-prediction-source></p>
      <div class="ms-prediction-launch__grid"><div class="ms-prediction-launch__model" data-prediction-model><p class="ms-muted">${bi("The model opens when you choose a question.", "El modelo se abre cuando eliges una pregunta.")}</p></div><div data-prediction-flow></div></div>
    </div>
  </details>`;
}

export function lessonPage(lesson, stamp) {
  const vis = loadVisuals(lesson.id);
  const L = withItemFigures(lesson, vis);
  const plus = loadPlus(lesson.id);
  const discover = loadDiscover(lesson.id);
  const css = `/assets/math-studio/studio.css?v=${stamp}`;
  const list = stagesFor(L.id);
  const firstStage = list[0][0];
  const total = list.length;
  const stageNum = (key) => list.findIndex(([k]) => k === key) + 1;
  const hasKitchenArcade = L.id === "6-8";
  // 6-8 leads with its own hand-picked questions; every other lesson leads with the Practice Studio.
  const questionsLead = L.id === "6-8";
  const levels = [
    ["regular", "Regular", "Regular"],
    ["challenge", "Advanced", "Avanzado"],
    ...(L.practice.urls.part2 ? [["part2", "Part II", "Parte II"]] : []),
  ];
  const studioPanel = `<section class="ms-studio" id="ms-studio" data-state="idle">
      <div class="ms-studio__wait" data-studio-wait><span class="ms-studio__dots" aria-hidden="true"><i></i><i></i><i></i></span><p>${bi("Getting your practice ready…", "Preparando tu práctica…")}</p><p class="ms-studio__slow">${bi("This is taking a while. You can also open the practice on its own page:", "Está tardando un poco. También puedes abrir la práctica en su propia página:")} ${levels.map(([k, en, es]) => `<a href="${esc(L.practice.urls[k])}">${bi(en, es)}</a>`).join(" · ")}</p></div>
      <noscript><p>${levels.map(([k, en, es]) => `<a class="ms-btn ms-btn--quiet" href="${esc(L.practice.urls[k])}">${bi(`Open ${en} practice`, `Abrir práctica: ${es}`)}</a>`).join(" ")}</p></noscript>
    </section>
    <p class="ms-studio__tools"><a data-studio-own href="${esc(L.practice.urls.regular)}">${bi("Open this practice on its own page (save with a code)", "Abrir esta práctica en su propia página (guardar con un código)")}</a> <a href="/curriculum/math-workbench/" target="_blank" rel="noopener">${bi("Math Workbench", "Mesa de matemáticas")}</a></p>`;
  const runnerPanel = `<div class="ms-practice-layout" id="ms-practice-layout">
      <div id="ms-runner" class="ms-runner"><p class="ms-muted">${bi("Loading questions…", "Cargando preguntas…")}</p></div>
      ${visualBench("practice", "Model for this question", "Modelo de esta pregunta")}
    </div>`;
  const practiceBody = questionsLead
    ? `<div id="ms-more">${runnerPanel}</div>
    <details class="ms-more"><summary><strong>${bi("More hands-on practice", "Más práctica interactiva")}</strong><span class="ms-more__tag">${bi("Optional", "Opcional")}</span></summary>
    ${studioPanel}
    </details>`
    : `${studioPanel}
    <details class="ms-more" id="ms-more"><summary><strong>${bi("Extra questions", "Preguntas extra")} (<span data-more-count></span>)</strong><span class="ms-more__tag">${bi("Optional", "Opcional")}</span></summary>
    ${runnerPanel}
    </details>`;
  const prediction = predictionPlayground(L);
  const embedWrap = (href, title) => `<div class="ms-embed-wrap" id="ms-embed-wrap" hidden>
        <div class="ms-embed-bar">
          <a class="ms-btn ms-btn--link" id="ms-embed-external" href="${esc(href)}">${bi("Open full page", "Abrir página completa")}</a>
          <button type="button" class="ms-btn ms-btn--quiet" id="ms-embed-close">${bi("Hide studio", "Ocultar estudio")}</button>
        </div>
        <iframe class="ms-studio-embed" id="ms-embed-frame" title="${esc(title)}" loading="lazy"></iframe>
      </div>`;
  const kitchenArcadeCard = hasKitchenArcade
    ? `    <aside class="ms-games-card kitchen-arcade" aria-labelledby="ms-ka-title">
      <header class="ka-banner">
        <div>
          <p class="ka-kicker">${bi("Games & Fun · Optional · No timer", "Juegos y diversión · Opcional · Sin cronómetro")}</p>
          <h3 id="ms-ka-title">${bi("Corner Kitchen Arcade", "Juegos de la Cocina de la Esquina")}</h3>
          <p>${bi("Pick a station and work three shifts, from Prep Cook to Head Chef. Earn tips for clean orders and keep your streak going.", "Elige una estación y trabaja tres turnos, de ayudante a chef principal. Gana propinas con pedidos perfectos y mantén tu racha.")}</p>
        </div>
        <div class="ka-oven" data-ka-oven aria-hidden="true">
          <img src="/assets/studio/kitchen-oven.svg" width="260" height="170" alt="">
        </div>
      </header>
      <div data-ka-game></div>
    </aside>`
    : "";

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Learning Lab (Practice HTML) · ${esc(L.id)} ${esc(L.title)} | EduWonderLab</title>
<meta name="description" content="${esc(`Learning Lab (Practice HTML) for Grade 6 lesson ${L.id}: understand, practice, apply, reflect, MSTAR practice and games. ${L.objective || ""}`)}">
<link rel="icon" href="/assets/favicon.svg">
<link rel="canonical" href="https://eduwonderlab.com/math/studio/${esc(L.id)}/">
<link rel="stylesheet" href="/curriculum/learning-labs/shared/lab.css?v=${stamp}">
<link rel="stylesheet" href="/assets/math-studio/stage-bar.css?v=${stamp}">
<link rel="stylesheet" href="${css}">
<link rel="stylesheet" href="/assets/math-studio/experience.css?v=${stamp}">
<link rel="stylesheet" href="/math/studio/figures.css?v=${stamp}">
<link rel="stylesheet" href="/assets/math-studio/vis.css?v=${stamp}">
<link rel="stylesheet" href="/assets/math-studio/levels.css?v=${stamp}">
<link rel="stylesheet" href="/assets/math-studio/skill-game/skill-game.css?v=${stamp}">${discover ? `\n<link rel="stylesheet" href="/assets/math-studio/discover.css?v=${stamp}">` : ""}${hasKitchenArcade ? `\n<link rel="stylesheet" href="/assets/studio/kitchen-arcade.css?v=${stamp}">` : ""}
</head>
<body class="ms" data-lesson="${esc(L.id)}" data-level="regular">
<header class="ms-hero ms-hero--u${esc(L.unit)}">
  <div class="ms-wrap">
    <div class="ms-hero__row">
      <div class="ms-hero__text">
        <p class="ms-eyebrow">Learning Lab (Practice HTML) · Lesson ${esc(L.id)}${L.standard ? ` · ${esc(L.standard)}` : ""}</p>
        <h1>${esc(L.title)}</h1>
        ${L.objective ? `<p class="ms-objective"><span class="ms-objective__tag">${bi("Today's goal", "Meta de hoy")}</span> ${esc(L.objective)}</p>` : ""}
        <a class="ms-family-link" href="/families/lessons/${esc(L.id)}/"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="m3 11 9-8 9 8M5.5 9.5V21h13V9.5M9 21v-7h6v7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${bi("Practice together at home", "Practiquen en familia")}</span><span aria-hidden="true">→</span></a>
      </div>
      <div class="ms-hero__side">
        <div class="ms-hero__tools">
          <p class="ms-saved" id="ms-saved" role="status">${bi("Your work saves on this device.", "Tu trabajo se guarda en este dispositivo.")}</p>
          <button type="button" class="ms-btn ms-btn--quiet" id="ms-lang" aria-pressed="false"><span aria-hidden="true">🌐</span> Español</button>
        </div>
        <figure class="ms-picture-fill" id="ms-picture">
          <div class="ms-picture-fill__art" aria-hidden="true"><div class="ms-picture-fill__base">${unitArt(L.unit)}</div><div class="ms-picture-fill__color">${unitArt(L.unit)}</div></div>
          <figcaption data-picture-label>${bi("Your work colors this picture.", "Tu trabajo colorea este dibujo.")}</figcaption>
        </figure>
      </div>
    </div>
  </div>
</header>
${stageBar(L.id, firstStage, { inPage: true, label: `Lesson ${L.id}`, tools: `<div class="ms-stagebar__tools">${levelSwitch(levels.map(([k]) => k))}${helpButton()}</div>` })}
${helpPanel(plus, heroWords(L))}
<main id="ms-main" class="ms-wrap">
  <div class="ms-resume" id="ms-resume" hidden></div>
  ${L.id === "6-6" ? propertiesStage(total) : ""}
  <section class="ms-stage" id="understand" data-stage="understand" aria-labelledby="h-understand">
    ${stageHead(stageNum("understand"), total, "understand", "Understand", "Comprende", "Learn it one card at a time. Use the pictures to help you.", "Aprende una tarjeta a la vez. Usa los dibujos como ayuda.")}${discover ? `\n    ${discoverPanel(discover)}` : ""}
    ${backgroundCard(L)}
    ${understand(L, vis, plus)}
  </section>
  <section class="ms-stage" id="practice" data-stage="practice" aria-labelledby="h-practice">
    ${stageHead(stageNum("practice"), total, "practice", "Practice", "Practica", "Solve one question at a time. Open a hint if you get stuck.", "Resuelve una pregunta a la vez. Si te atascas, abre una pista.")}
    ${practiceBody}${prediction ? `\n    ${prediction}` : ""}
    <details class="ms-more ms-more--lab"><summary><strong>${bi("Hands-on lab", "Laboratorio interactivo")}</strong><span class="ms-more__tag">${bi("Optional", "Opcional")}</span></summary>
    ${mathStudioLabCard(L.lab)}${L.lab?.href ? `\n    ${embedWrap(L.lab.href, `Interactive Learning Lab: ${L.lab.title}`)}` : ""}
    </details>
  </section>
  <section class="ms-stage" id="apply" data-stage="apply" aria-labelledby="h-apply">
    ${stageHead(stageNum("apply"), total, "apply", "Apply", "Aplica", "Use the idea in a real situation. Then explain your thinking.", "Usa la idea en una situación real. Luego explica cómo pensaste.")}
    ${apply(L, vis)}
  </section>
  <section class="ms-stage" id="reflect" data-stage="reflect" aria-labelledby="h-reflect">
    ${stageHead(stageNum("reflect"), total, "reflect", "Reflect", "Reflexiona", "Answer on your own first. You can change your answer after.", "Primero responde por tu cuenta. Después puedes cambiar tu respuesta.")}
    ${discover ? `${discoverCallback(discover)}\n    ` : ""}<div id="ms-reflect"><p class="ms-muted">Loading…</p></div>
    <p class="ms-row ms-onward"><button type="button" class="ms-btn" data-goto="mstar">${bi("Go to MSTAR Practice", "Ir a Práctica MSTAR")}</button></p>
    <details class="ms-more ms-more--progress"><summary><strong>${bi("My progress", "Mi progreso")}</strong></summary>
    <section class="ms-trail" id="ms-trail" aria-labelledby="h-trail"><h3 id="h-trail">${bi("Your lesson trail", "Tu camino en la lección")}</h3><p>${bi("A stop lights up when you visit that stage.", "Cada parada se enciende cuando visitas esa etapa.")}</p><div class="ms-jr" data-journey></div></section>
    <div id="ms-evidence" class="ms-evidence"></div>
    </details>
  </section>
  <section class="ms-stage" id="mstar" data-stage="mstar" aria-labelledby="h-mstar">
    ${stageHead(stageNum("mstar"), total, "mstar", "MSTAR Practice", "Práctica MSTAR", "Four questions like the ones on the state test. Try each one on your own first.", "Cuatro preguntas como las del examen estatal. Primero intenta cada una por tu cuenta.")}
    <div id="ms-mstar"></div>
  </section>
  <section class="ms-stage" id="games" data-stage="games" aria-labelledby="h-games">
    ${stageHead(stageNum("games"), total, "games", "Games", "Juegos", "Pick a game. Each one practices this lesson’s skill.", "Elige un juego. Cada uno practica la destreza de esta lección.")}
    ${gamesShelf(L, plus, kitchenArcadeCard)}
  </section>
</main>
<script type="application/json" id="ms-data">${json({ ...L, understand: { ...L.understand, wordQuiz: wordQuiz(L) }, vocabLinks: vocabLinks(L), background: backgroundOf(L) })}</script>
<script src="/assets/lib/stacked-fractions.js?v=${stamp}" defer></script>
<script type="application/json" id="ms-plus">${json(plusData(plus))}</script>
<script type="application/json" id="ms-vis">${json(visData(vis))}</script>
<script type="module" src="/assets/math-studio/studio.mjs?v=${stamp}"></script>
<script type="module" src="/assets/math-studio/vis-boot.mjs?v=${stamp}"></script>${hasKitchenArcade ? `\n<script type="module" src="/assets/studio/kitchen-arcade.mjs?v=${stamp}"></script>` : ""}
</body>
</html>
`;
  return withCurriculumShell(html, "units", { nav: false });
}
