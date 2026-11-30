// Math -> Writing handoff, writing side. /write/wrt-math-<move>-<35|68>-<hash>?math=<token> opens a Writing Studio task built
// from an authored template (content/studio/writing.json "mathMoves") and the facts of the problem the learner just worked on
// (src/bridge/math-write-facts.js): the problem as the source, read-only evidence cards that drop a sentence starter into the
// draft, math language routines for the learner's support band, vocabulary chips, and "Back to the math". The draft, feedback
// (src/lang/analyze.js with the move's Key Language Use) and portfolio are the Writing Studio's own. K-2 learners get the
// quick-write room instead (/write?tab=quick&math=...): say it first, then write a sentence; nothing is checked.
// Writing is in English (the feedback reads English); Spanish appears as glosses and is marked as an unreviewed draft.
import { loadWritingTasks } from "../content.js";
import { dictationControlsHTML } from "../dictation-ui.js";
import { FRAMES, SPANISH_NOTE } from "../mls/lang.js";
import { BASE, html, icon, raw } from "../util.js";
import {
  MOVE_KLU,
  handoffHash,
  parseHandoff,
  parseTaskId,
  recallHandoff,
  rememberHandoff,
  returnHref,
  templateIdFor,
} from "../bridge/math-write.js";
import { loadFacts } from "../bridge/math-write-facts.js";

const BAND_OF_SUPPORT = { more: "1-2", standard: "3-4", extension: "5-6" };
// The quick-write dictation id used by write.js (QUICK_DICT): its existing handler fills [data-quick-draft].
const QUICK_DICT = "wrt-quick";
const PICKER = { 0: "K", 1: "1", 2: "2-3" };
const uniq = (list, key = (x) => x) =>
  list.filter((x, i, a) => x && a.findIndex((y) => y && key(y) === key(x)) === i);

/** The task for a /write route id, or null when the id is not a math task. */
export async function mathTask(id, search = "") {
  const t = parseTaskId(id);
  if (!t) return null;
  const tpl = (await loadWritingTasks()).mathMoves?.templates?.find((x) => x.id === t.template);
  if (!tpl) return null;
  const fromLink = new URLSearchParams(search).get("math") || "";
  const token = parseHandoff(fromLink) ? fromLink : recallHandoff(t.hash);
  let h = parseHandoff(token);
  // A token must belong to this route: same template and the same problem hash.
  if (h && (templateIdFor(h) !== t.template || handoffHash(h) !== t.hash)) h = null;
  if (h) rememberHandoff(token);
  const facts = h ? await loadFacts(h) : null;
  return { task: composeTask(tpl, t, h, facts), mission: null };
}

/** A Writing Studio task (same shape as content/studio/writing.json tasks) from a template and the problem's facts. Pure. */
export function composeTask(tpl, t, h, facts) {
  const band = BAND_OF_SUPPORT[h?.support] || "3-4";
  const vocab = uniq([...(facts?.vocab || []), ...tpl.vocab], (v) => v.term.toLowerCase()).slice(
    0,
    Math.max(3, Math.min(6, facts?.vocab?.length || 3)),
  );
  const sources = [];
  if (facts) {
    sources.push({
      id: "s1",
      kind: "passage",
      title: "The problem",
      text: [facts.stem.en, facts.ask.en].filter(Boolean),
    });
    if (facts.errorCase && h.move === "error")
      sources.push({
        id: "s2",
        kind: "passage",
        title: "A student's work",
        text: [
          facts.errorCase.story,
          ...facts.errorCase.steps.map((s, i) => `Step ${i + 1}: ${s}`),
        ],
      });
    if (facts.investigation)
      sources.push({
        id: "s3",
        kind: "passage",
        title: facts.investigation.title[0] || "The investigation",
        text: [facts.investigation.hook[0], facts.investigation.predict[0]].filter(Boolean),
      });
  }
  const terms = vocab.map((v) => v.term);
  return {
    ...tpl,
    id: t.hash ? `${t.template}-${t.hash}` : t.template,
    title: facts ? `${tpl.title}: ${facts.title}` : tpl.title,
    sources,
    sourceTerms: uniq([
      facts?.answer?.text,
      ...(facts?.numbers || []),
      facts?.representation?.label[0],
      ...terms,
    ]).slice(0, 8),
    vocab,
    stages: {
      guided: {
        frames: (FRAMES[MOVE_KLU[tpl.move]]?.[band] || FRAMES.Explain[band]).slice(0, 4),
        bank: uniq([...terms, ...tpl.stages.supported.bank]).slice(0, 10),
        model: tpl.stages.guided.model,
      },
      supported: { bank: uniq([...terms, ...tpl.stages.supported.bank]).slice(0, 12) },
      independent: {},
    },
    teacher: { ...tpl.teacher, exemplarIds: [] },
    math: { h, facts, routines: tpl.frames[h?.support || "standard"] },
  };
}

const chip = (I, text, gloss = "") =>
  html`<button
    type="button"
    class="insert-chip"
    data-insert="${text}"
    title="${I.S("Add to my writing", "Agregar a mi escritura")}"
  >
    ${text}${gloss ? html` <span class="gloss" lang="es">${gloss}</span>` : ""}
  </button>`;

function evidenceCards(I, h, facts) {
  const cards = [];
  if (facts.stem.en || facts.ask.en)
    cards.push([
      I.T("The problem", "El problema"),
      html`${facts.stem.en ? html`<p>${facts.stem.en}</p>` : ""}
        <p><strong>${facts.ask.en}</strong></p>
        ${facts.ask.es && h.lang !== "en" ? html`<p class="fine" lang="es">${facts.ask.es}</p>` : ""}`,
      `The problem asks: ${facts.ask.en || facts.stem.en}`,
    ]);
  if (facts.answer)
    cards.push([
      I.T("My answer", "Mi respuesta"),
      html`<p><strong>${facts.answer.text}</strong></p>
        <p class="fine">
          ${facts.answer.checked === "correct" ? I.T("The check said: correct.", "La comprobación dijo: correcto.") : I.T("The check said: not yet. You can explain what you tried.", "La comprobación dijo: todavía no. Puedes explicar lo que intentaste.")}
        </p>`,
      facts.answer.checked === "correct"
        ? `My answer is ${facts.answer.text} because ___.`
        : `I got ${facts.answer.text}, but the check said not yet. I think ___.`,
    ]);
  if (facts.representation)
    cards.push([
      I.T("The model", "El modelo"),
      html`<p>${I.T(facts.representation.label[0], facts.representation.label[1])}</p>`,
      `I used ${facts.representation.label[0]} to show ___.`,
    ]);
  if (facts.errorCase && h.move === "error")
    cards.push([
      I.T("A student's work", "El trabajo de un estudiante"),
      html`<p>${facts.errorCase.story}</p>
        <ol>
          ${facts.errorCase.steps.map((s) => html`<li>${s}</li>`)}
        </ol>`,
      "The first wrong step is step ___ because ___.",
    ]);
  if (facts.investigation)
    cards.push([
      I.T("The investigation", "La investigación"),
      html`<p>${facts.investigation.hook[0]}</p>
        <p>${facts.investigation.predict[0]}</p>`,
      "I predicted ___ because ___.",
    ]);
  return cards;
}

/** The "From your math" panel for a math task; "" for any other task. `stage` is the Writing Studio stage. */
export async function mathEvidenceHTML(I, task, stage) {
  if (!task?.math) return "";
  const { h, facts, routines } = task.math;
  if (!h || !facts)
    return html`<section class="panel math-evidence" id="wrt-math" aria-labelledby="wrtMathH">
      <h3 id="wrtMathH">
        ${icon("info")}
        ${I.T("Start from a math problem", "Empieza con un problema de matemáticas")}
      </h3>
      <p>
        ${I.T("This writing task starts from a problem you solved. Open it from “Write about the math” in the Math Literacy Studio or the Fluency Lab, and the problem will appear here. Your writing on this page is still saved.", "Esta tarea de escritura empieza con un problema que resolviste. Ábrela desde “Escribir sobre las matemáticas” en el Math Literacy Studio o el Fluency Lab, y el problema aparecerá aquí. Tu escritura en esta página sigue guardada.")}
      </p>
      <p>
        <a class="btn" href="${BASE}/math-literacy"
          >${icon("arrow-left")}
          ${I.T("Go to the Math Literacy Studio", "Ir al Math Literacy Studio")}</a
        >
      </p>
    </section>`;
  let pic = "";
  if (facts.visual)
    try {
      pic = (await import("../mls/visuals.js")).renderVisual(facts.visual).svg;
    } catch {
      pic = "";
    }
  const own = stage === "independent";
  const es = h.lang !== "en";
  return html`<section class="panel math-evidence" id="wrt-math" aria-labelledby="wrtMathH">
    <div class="panel-head">
      <h3 id="wrtMathH">
        ${icon("evidence")} ${I.T("From your math", "De tus matemáticas")}: ${facts.title}
      </h3>
      <a class="btn small" href="${returnHref(h)}" data-math-return
        >${icon("arrow-left")} ${I.T("Back to the math", "Volver a las matemáticas")}</a
      >
    </div>
    <p class="step-how">
      ${I.T("These cards come from the problem you worked on, so you do not need to copy it. Tap a card's button to add a sentence starter to your writing, then finish it in your own words.", "Estas tarjetas vienen del problema que trabajaste, así que no necesitas copiarlo. Toca el botón de una tarjeta para agregar un inicio de oración a tu escritura y termínala con tus propias palabras.")}
    </p>
    ${pic ? html`<figure class="math-evidence-pic">${raw(pic)}</figure>` : ""}
    <ul class="math-cards">
      ${evidenceCards(I, h, facts).map(
        ([label, body, starter]) =>
          html`<li class="math-card">
            <p class="math-card-label">${label}</p>
            ${body}
            <p>${chip(I, starter)}</p>
          </li>`,
      )}
    </ul>
    ${
      own
        ? html`<p class="own-note fine">
            ${icon("user")}
            ${I.T("You chose to write on your own, so the language routines are closed. The cards above are your evidence.", "Elegiste escribir por tu cuenta, así que las rutinas de lenguaje están cerradas. Las tarjetas de arriba son tu evidencia.")}
          </p>`
        : html`<h4>
              ${icon("bulb")} ${I.T("Math language routines", "Rutinas de lenguaje matemático")}
            </h4>
            <p class="frames inline">
              ${routines.en.map((f, i) => chip(I, f, es ? routines.es[i] : ""))}
            </p>
            <h4>${icon("words")} ${I.T("Math words", "Palabras de matemáticas")}</h4>
            <p class="wordbank">${task.vocab.map((v) => chip(I, v.term, es ? v.es : ""))}</p>`
    }
    ${es ? html`<p class="fine">${I.T("The problem is shown in English, the language of your writing. Spanish words and frames are a draft written to the lab's style rules; a native speaker has not reviewed them yet.", "El problema aparece en inglés, el idioma de tu escritura. Las palabras y los marcos en español son un borrador escrito con las reglas de estilo del laboratorio; una persona nativa todavía no los ha revisado.")}</p>` : ""}
  </section>`;
}

/** The K-2 page: say it first, then write. Uses the quick-write room's own controls (data-quick-*), so saving and dictation are write.js's. */
export async function earlyMathPage(I, ctx, studio, token) {
  const h = parseHandoff(token);
  if (!h || h.grade > 2) return null;
  const tpl = (await loadWritingTasks()).mathMoves?.early?.find((x) => x.id === templateIdFor(h));
  if (!tpl) return null;
  rememberHandoff(token);
  const facts = await loadFacts(h);
  const id = `math-${handoffHash(h)}`;
  const w = studio.writing?.[`quick-${id}`];
  const text = w?.draft ?? w?.versions?.at(-1)?.text ?? "";
  const frames = tpl.frames[h.support];
  const es = h.lang !== "en";
  const question = facts ? [facts.stem.en, facts.ask.en].filter(Boolean).join(" ") : "";
  const starters = [
    ...frames.en.map((f, i) => [f, es ? frames.es[i] : ""]),
    ...(facts?.answer ? [[`My answer is ${facts.answer.text}.`, ""]] : []),
  ];
  const picker = PICKER[h.grade];
  return {
    title: I.S(tpl.title, tpl.titleEs),
    html: html`<article
      class="d-writing quick-write quick-one math-early"
      data-quick="${id}"
      data-no-studio-video
    >
      <header class="quick-head">
        <p class="eyebrow">
          ${icon("sparkle")} ${I.T("Write about the math", "Escribe sobre las matemáticas")}
        </p>
        <h1 tabindex="-1">${I.T(tpl.title, tpl.titleEs)}</h1>
        ${
          facts
            ? html`<div class="panel math-evidence">
                <p class="math-card-label">${I.T("The problem", "El problema")}: ${facts.title}</p>
                <p><strong>${question}</strong></p>
                ${facts.answer ? html`<p>${I.T("My answer", "Mi respuesta")}: <strong>${facts.answer.text}</strong> · ${facts.answer.checked === "correct" ? I.T("correct", "correcto") : I.T("not yet", "todavía no")}</p>` : ""}
                <p>
                  <button type="button" class="btn" data-say="${question}">
                    ${icon("volume")} ${I.T("Hear the problem", "Escuchar el problema")}
                  </button>
                </p>
              </div>`
            : html`<p>
                ${I.T("Open this from a math problem to see it here.", "Abre esto desde un problema de matemáticas para verlo aquí.")}
              </p>`
        }
      </header>
      <section class="panel">
        <h2>${I.T("1. Say it first", "1. Primero dilo")}</h2>
        <p>
          ${I.T(tpl.say.en, tpl.say.es)}
          <button type="button" class="ghost small" data-say="${tpl.say.en}">
            ${icon("volume")} ${I.T("Hear it", "Escuchar")}
          </button>
        </p>
        <ul class="frames inline">
          ${frames.en.map((f, i) => html`<li>${f}${es ? html` <span class="gloss" lang="es">${frames.es[i]}</span>` : ""}</li>`)}
        </ul>
      </section>
      <section class="panel editor-panel">
        <h2>${I.T("2. Write it", "2. Escríbelo")}</h2>
        <p>
          ${I.T(tpl.write.en, tpl.write.es)}
          ${I.T("A few words is fine. Nothing here is checked or scored.", "Unas pocas palabras está bien. Aquí nada se revisa ni se califica.")}
        </p>
        <label class="field paper"
          ><span class="paper-head"
            >${I.T("Your writing", "Tu escritura")}
            <span class="fine"
              >${I.T("Saved on this device as you type", "Se guarda en este dispositivo mientras escribes")}</span
            ></span
          >
          <textarea rows="6" spellcheck="false" data-quick-draft data-nsr-ignore>${text}</textarea>
        </label>
        <p class="meter-line">
          <span data-quick-count
            >${I.S(`${text.trim() ? text.trim().split(/\s+/).length : 0} words`, `${text.trim() ? text.trim().split(/\s+/).length : 0} palabras`)}</span
          >
        </p>
        <p class="reflect-starters">
          <span class="fine">${I.T("Tap a start:", "Toca un inicio:")}</span>
          ${starters.map(([en, gloss]) => html`<button type="button" class="insert-chip" data-quick-start="${en}">${en}${gloss ? html` <span class="gloss" lang="es">${gloss}</span>` : ""}</button> `)}
        </p>
        <div class="quick-say">
          <p class="help-title">${icon("speaking")} ${I.T("Say it, see it", "Dilo y míralo")}</p>
          <div data-say-controls="${QUICK_DICT}">
            ${dictationControlsHTML(QUICK_DICT, I, { label: I.T("Start talking", "Empezar a hablar") })}
          </div>
          <p class="listen-sentence" data-say-preview="${QUICK_DICT}" aria-live="polite"></p>
        </div>
        <div class="row-actions">
          <button
            type="button"
            class="btn btn-primary"
            data-quick-save
            ${text.trim() ? "" : raw("disabled")}
          >
            ${icon("bookmark")} ${I.T("Save my writing", "Guardar mi escritura")}
          </button>
        </div>
        ${es ? html`<p class="fine">${SPANISH_NOTE}</p>` : ""}
      </section>
      <p class="row-actions">
        <a class="btn" href="${returnHref(h)}" data-math-return
          >${icon("arrow-left")} ${I.T("Back to the math", "Volver a las matemáticas")}</a
        >
        <a class="btn" href="${BASE}/twr/because-but-so?grades=${picker}"
          >${I.T("Practice because, but, so", "Practicar because, but, so")}</a
        >
      </p>
    </article>`,
  };
}
