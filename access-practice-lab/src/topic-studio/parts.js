// Topic Studio markup: the lesson preview (read and edit), the family card, projector slides and the print sheet.
// Pure builders over a lesson from model.js, so tools/topic-studio.test.mjs can render them in Node.
//
// Lesson lines are English (the language being taught); their Spanish shows as a gloss in the ES and EN+ES modes.
// The family card is always English and Spanish side by side. The teacher's topic and words are never translated.
// "(add Spanish)" appears only in the teacher's edit view, never on the projector, the print sheet or the family card.
import { esc, html, icon, raw } from "../util.js";
import { SUPPORT_IDS, bandInfo, wordKey } from "./model.js";

export const ADD_SPANISH = "(add Spanish)";
export const MINUTES = { warmup: 5, talk: 8, mini: 10, write: 10, practice: 10 };

/** Text with the teacher's topic marked (kept in English, styled as the teacher's own words). */
export function marked(text, topic) {
  const safe = esc(text);
  const t = esc(topic);
  // A topic under 3 characters could match inside an escaped entity (&amp;, &lt;), so it is not marked.
  if (String(topic || "").trim().length < 3) return raw(safe);
  return raw(safe.split(t).join(`<span class="tps-topic" lang="en">${t}</span>`));
}

/** A lesson line: English, plus the Spanish gloss when the page is in ES or EN+ES and the line has one. */
function line(I, pair, topic) {
  const es =
    I.mode !== "en" && pair.es
      ? html`<span class="tps-es" lang="es">${marked(pair.es, topic)}</span>`
      : "";
  return html`<span class="tps-line"
    ><span class="tps-en">${marked(pair.en, topic)}</span>${es}</span
  >`;
}

/** Read view: the line. Edit view: a labelled textarea bound to the path (data-ts-edit). */
function field(I, ctx, path, pair, label) {
  if (!ctx.edit) return line(I, pair, ctx.topic);
  return html`<label class="tps-edit"
    ><span class="visually-hidden">${label}</span
    ><textarea rows="2" data-ts-edit="${path}" maxlength="400">${pair.en}</textarea>
  </label>`;
}

const SOURCE = {
  library: ["From the library", "De la biblioteca"],
  template: ["Template", "Plantilla"],
  yours: ["Your words", "Sus palabras"],
};
export const sourceTag = (I, kind) =>
  html`<span class="tps-src is-${kind}">${I.T(...SOURCE[kind])}</span>`;

function sectionHTML(I, { n, id, title, minutes, sources, body }) {
  return html`<section class="tps-sec" aria-labelledby="tps-sec-${id}" data-ts-section="${id}">
    <header class="tps-sec-head">
      <span class="tps-sec-num" aria-hidden="true">${n}</span>
      <h3 id="tps-sec-${id}">${title}</h3>
      ${minutes ? html`<span class="tps-min">${minutes} min</span>` : ""}
      <span class="tps-srcs">${sources.map((s) => sourceTag(I, s))}</span>
    </header>
    ${body}
  </section>`;
}

/** Word cards. Spanish missing → "(add Spanish)" and an input in edit view; nothing at all elsewhere. */
export function wordsHTML(I, lesson, { edit = false } = {}) {
  if (!lesson.words.length)
    return html`<p class="tps-hint">
      ${I.T("Add 3 to 10 key words in step 2 and they will appear here.", "Agregue de 3 a 10 palabras clave en el paso 2 y aparecerán aquí.")}
    </p>`;
  return html`<ul class="tps-words" role="list">
    ${lesson.words.map(
      (w, i) =>
        html`<li class="tps-word">
          <strong class="tps-term" lang="en">${w.term}</strong>
          ${w.es ? html`<span class="tps-word-es" lang="es">${w.es}</span>` : edit ? html`<span class="tps-missing">${ADD_SPANISH}</span>` : ""}
          ${w.def && !edit ? html`<span class="tps-def">${w.def}</span>` : ""}
          ${
            edit
              ? html`<label class="tps-word-edit"
                    >${I.T("Meaning", "Significado")}<textarea
                      rows="2"
                      maxlength="160"
                      data-ts-word-def="${wordKey(w.term)}"
                      aria-label="${I.S(`Kid-friendly meaning of ${w.term}`, `Significado sencillo de ${w.term}`)}"
                    >${w.def}</textarea></label
                  >${
                    w.def && w.defFrom === "library"
                      ? html`<span class="tps-check-meaning" data-ts-check-meaning
                          >${I.T("Check this meaning. Our glossary may have a different sense of this word.", "Revise este significado. Nuestro glosario puede tener otro sentido de esta palabra.")}</span
                        >`
                      : ""
                  }<label class="tps-word-edit"
                    >${I.T("Spanish", "Español")}<input
                      type="text"
                      maxlength="40"
                      lang="es"
                      value="${w.es}"
                      data-ts-word-es="${i}"
                      aria-label="${I.S(`Spanish for ${w.term}`, `Español para ${w.term}`)}"
                  /></label>`
              : ""
          }
        </li>`,
    )}
  </ul>`;
}

function framesHTML(I, ctx, lesson, supports) {
  return html`<div class="tps-frames">
    ${SUPPORT_IDS.map(
      (id) =>
        html`<div class="tps-frame-col is-${id}">
          <h4>${I.T(supports[id].en, supports[id].es)}</h4>
          <ul role="list">
            ${lesson.talk.frames[id].map(
              (pair, i) =>
                html`<li>
                  ${field(I, ctx, `talk.frames.${id}.${i}`, pair, I.S(`${supports[id].en} frame ${i + 1}`, `Marco ${supports[id].es} ${i + 1}`))}
                </li>`,
            )}
          </ul>
        </div>`,
    )}
  </div>`;
}

const listOf = (I, ctx, base, items, label) =>
  html`<ol class="tps-steps">
    ${items.map((pair, i) => html`<li>${field(I, ctx, `${base}.${i}`, pair, `${label} ${i + 1}`)}</li>`)}
  </ol>`;

function practiceHTML(I, lesson, hrefFor, kindLabel) {
  if (!lesson.practice.length)
    return html`<p class="tps-hint">
      ${lesson.subject
        ? I.T("The lab has no practice for this subject at this grade band yet. Try another grade band or subject in step 2.", "El laboratorio todavía no tiene práctica de esta materia para este nivel de grados. Pruebe otro nivel u otra materia en el paso 2.")
        : I.T("Nothing in the lab matches this topic yet. Pick a subject in step 2 to add practice from the lab.", "Todavía no hay nada en el laboratorio sobre este tema. Elija una materia en el paso 2 para agregar práctica del laboratorio.")}
    </p>`;
  return html`<ul class="tps-practice" role="list">
    ${lesson.practice.map(
      (item) =>
        html`<li>
          <a href="${hrefFor(item)}" data-ts-practice="${item.kind}">
            <span class="tps-practice-kind">${kindLabel(item)}</span>
            <span class="tps-practice-title" lang="en">${item.title}</span>
            ${item.time ? html`<span class="tps-practice-time">${item.time}</span>` : ""}
          </a>
        </li>`,
    )}
  </ul>`;
}

/** The family card: English and Spanish side by side, always both. */
export function familyCardHTML(lesson, { edit = false } = {}) {
  const f = lesson.family;
  const topic = lesson.input.topic || "our topic";
  const side = (lang) => {
    const words = lesson.words.map((w, i) =>
      html`${i ? ", " : ""}<span lang="en">${w.term}</span>${lang === "es" && w.es ? html` (<span lang="es">${w.es}</span>)` : ""}`,
    );
    const lead = lang === "en" ? "Our words this week:" : "Nuestras palabras de esta semana:";
    const text = (path, pair) =>
      edit
        ? html`<label class="tps-edit"
            ><span class="visually-hidden">${lang === "en" ? "English" : "Español"}: ${path}</span
            ><textarea
              rows="2"
              data-ts-edit="${path}${lang === "es" ? "~es" : ""}"
              maxlength="400"
              lang="${lang}"
            >
${pair[lang]}</textarea>
          </label>`
        : marked(pair[lang], topic);
    return html`<div class="tps-family-side" lang="${lang}">
      <h4>${lang === "en" ? "Bring it home" : "Para la casa"}</h4>
      <p>${text("family.intro", f.intro)}</p>
      ${words.length ? html`<p><strong>${lead}</strong> ${words}</p>` : ""}
      <ul role="list">
        ${f.questions.map((q, i) => html`<li>${text(`family.questions.${i}`, q)}</li>`)}
      </ul>
      <p>${text("family.activity", f.activity)}</p>
      <p class="tps-family-note">${f.anyLanguage[lang]}</p>
    </div>`;
  };
  return html`<div class="tps-family">${side("en")}${side("es")}</div>`;
}

/** Where each part came from, said plainly. */
export function sourcesHTML(I, lesson, subjectName) {
  const lib = lesson.sources.library;
  const band = bandInfo(lesson.input.band);
  const libraryBits = [];
  if (lib.practice)
    libraryBits.push(
      I.S(
        `${lib.practice} lab activities (${subjectName.en}, ${band.en})`,
        `${lib.practice} actividades del laboratorio (${subjectName.es}, ${band.es})`,
      ),
    );
  if (lib.words)
    libraryBits.push(
      I.S(
        `meanings and Spanish for ${lib.words} of your ${lesson.words.length} words`,
        `significados y español de ${lib.words} de sus ${lesson.words.length} palabras`,
      ),
    );
  if (lib.unit && lesson.unit)
    libraryBits.push(
      I.S(`the unit "${lesson.unit.title.en}"`, `la unidad "${lesson.unit.title.es}"`),
    );
  const none = lesson.match.via === "none" && !lesson.subject;
  return html`<div class="tps-sources" data-ts-sources="${none ? "none" : "matched"}">
    ${
      none
        ? html`<p class="tps-nomatch">
            <strong
              >${I.T("Nothing in the site's library matched this topic.", "Nada de la biblioteca del sitio coincide con este tema.")}</strong
            >
            ${I.T("The lesson below is built from our templates and your words. Pick a subject in step 2 to add lab practice.", "La lección de abajo se crea con nuestras plantillas y sus palabras. Elija una materia en el paso 2 para agregar práctica del laboratorio.")}
          </p>`
        : ""
    }
    <ul role="list">
      <li>
        ${sourceTag(I, "library")}
        ${libraryBits.length ? libraryBits.join("; ") : I.T("Nothing this time.", "Nada esta vez.")}
      </li>
      <li>
        ${sourceTag(I, "template")}
        ${I.T("Warm-up steps, partner talk, sentence frames, the listening or reading task, the writing task and the family card.", "Pasos del calentamiento, conversación en parejas, marcos de oración, la tarea de escuchar o leer, la tarea de escribir y la tarjeta para la familia.")}
      </li>
      <li>
        ${sourceTag(I, "yours")}
        ${I.T("Your topic and your word list, used exactly as you typed them.", "Su tema y su lista de palabras, tal como los escribió.")}
      </li>
    </ul>
  </div>`;
}

/** The full lesson preview. ctx: { edit, hrefFor, kindLabel, templates, unitHref }. */
export function lessonHTML(I, lesson, ctx) {
  const c = { ...ctx, topic: lesson.input.topic };
  const T = ctx.templates;
  const sec = (k) => I.T(T.sections[k].en, T.sections[k].es);
  const miniKey = lesson.mini.kind === "read" ? "read" : "listen";
  const wordSources = lesson.sources.library.words
    ? ["yours", "library", "template"]
    : ["yours", "template"];
  const sections = [
    {
      id: "warmup",
      title: sec("warmup"),
      minutes: MINUTES.warmup,
      sources: wordSources,
      body: html`${wordsHTML(I, lesson, ctx)}${listOf(I, c, "warmup.steps", lesson.warmup.steps, I.S("Warm-up step", "Paso del calentamiento"))}`,
    },
    {
      id: "talk",
      title: sec("talk"),
      minutes: MINUTES.talk,
      sources: ["template"],
      body: html`<p class="tps-prompt">
          ${field(I, c, "talk.prompt", lesson.talk.prompt, I.S("Talk prompt", "Pregunta para conversar"))}
        </p>
        <p class="tps-routine">
          ${field(I, c, "talk.routine", lesson.talk.routine, I.S("Partner routine", "Rutina en parejas"))}
        </p>
        ${framesHTML(I, c, lesson, T.supports)}
        <p class="tps-note">${I.T(T.supportNote.en, T.supportNote.es)}</p>`,
    },
    {
      id: "mini",
      title: html`${sec(miniKey)}:
      ${c.edit ? lesson.mini.title.en : line(I, lesson.mini.title, c.topic)}`,
      minutes: MINUTES.mini,
      sources: lesson.unit ? ["template", "library"] : ["template"],
      body: html`${listOf(I, c, "mini.steps", lesson.mini.steps, I.S("Task step", "Paso de la tarea"))}
        <p class="tps-note">${I.T(lesson.mini.note.en, lesson.mini.note.es)}</p>
        ${
          lesson.unit
            ? html`<p class="tps-unit">
                ${icon("library")}
                <a href="${ctx.unitHref(lesson.unit)}" data-ts-unit="${lesson.unit.id}"
                  >${I.T("From our library:", "De nuestra biblioteca:")}
                  <span lang="en">${lesson.unit.anchor?.en || lesson.unit.title.en}</span>
                  (${I.T("unit", "unidad")} <span lang="en">${lesson.unit.title.en}</span>)</a
                >
              </p>`
            : ""
        }`,
    },
    {
      id: "write",
      title: sec("write"),
      minutes: MINUTES.write,
      sources: ["template"],
      body: html`<p class="tps-prompt">
          ${field(I, c, "write.prompt", lesson.write.prompt, I.S("Writing task", "Tarea de escritura"))}
        </p>
        <ul class="tps-check" role="list">
          ${lesson.write.checklist.map((pair, i) => html`<li>${field(I, c, `write.checklist.${i}`, pair, I.S(`Checklist ${i + 1}`, `Lista ${i + 1}`))}</li>`)}
        </ul>`,
    },
    {
      id: "practice",
      title: sec("practice"),
      minutes: lesson.practice.length ? MINUTES.practice : 0,
      sources: lesson.practice.length ? ["library"] : [],
      body: practiceHTML(I, lesson, ctx.hrefFor, ctx.kindLabel),
    },
    {
      id: "family",
      title: sec("family"),
      minutes: 0,
      sources: ["template", "yours"],
      body: familyCardHTML(lesson, ctx),
    },
  ];
  return html`<div class="tps-goal">
      <p class="tps-goal-label">${I.T("Language goal", "Meta de lenguaje")}</p>
      <p>${field(I, c, "goal", lesson.goal, I.S("Language goal", "Meta de lenguaje"))}</p>
    </div>
    ${sections.map((s, i) => sectionHTML(I, { n: i + 1, ...s }))}`;
}

/** Projector slides (no edit controls, no "(add Spanish)"). Each is { title, body } markup. */
export function projectorSlides(I, lesson, templates) {
  const topic = lesson.input.topic || "our topic";
  const T = templates;
  const p = (pair) => line(I, pair, topic);
  const band = bandInfo(lesson.input.band);
  return [
    {
      title: raw(`<span class="tps-topic" lang="en">${esc(topic)}</span>`),
      body: html`<p class="tps-slide-meta">
          ${I.T(band.en, band.es)} · ${I.T(T.klus[lesson.klu].name.en, T.klus[lesson.klu].name.es)}
        </p>
        <p class="tps-goal-label">${I.T("Our goal today", "Nuestra meta de hoy")}</p>
        <p class="tps-slide-lead">${p(lesson.goal)}</p>`,
    },
    {
      title: I.T(T.sections.warmup.en, T.sections.warmup.es),
      body: html`${wordsHTML(I, lesson)}
        <ol class="tps-steps">
          ${lesson.warmup.steps.map((s) => html`<li>${p(s)}</li>`)}
        </ol>`,
    },
    {
      title: I.T(T.sections.talk.en, T.sections.talk.es),
      body: html`<p class="tps-slide-lead">${p(lesson.talk.prompt)}</p>
        <div class="tps-frames">
          ${SUPPORT_IDS.map(
            (id) =>
              html`<div class="tps-frame-col is-${id}">
                <h4>${I.T(T.supports[id].en, T.supports[id].es)}</h4>
                <ul role="list">
                  ${lesson.talk.frames[id].map((f) => html`<li>${p(f)}</li>`)}
                </ul>
              </div>`,
          )}
        </div>
        <p class="tps-routine">${p(lesson.talk.routine)}</p>`,
    },
    {
      title: p(lesson.mini.title),
      body: html`<ol class="tps-steps">
        ${lesson.mini.steps.map((s) => html`<li>${p(s)}</li>`)}
      </ol>`,
    },
    {
      title: I.T(T.sections.write.en, T.sections.write.es),
      body: html`<p class="tps-slide-lead">${p(lesson.write.prompt)}</p>
        <ul class="tps-check" role="list">
          ${lesson.write.checklist.map((s) => html`<li>${p(s)}</li>`)}
        </ul>`,
    },
    {
      title: I.T(T.sections.family.en, T.sections.family.es),
      body: familyCardHTML(lesson),
    },
  ];
}

/** Print sheet: an English teacher plan, then the bilingual family card on its own page. */
export function printHTML(lesson, { templates, hrefFor, origin = "", unitHref }) {
  const T = templates;
  const topic = lesson.input.topic || "our topic";
  const band = bandInfo(lesson.input.band);
  const en = (pair) => pair.en;
  const words = lesson.words.map(
    (w) => `${w.term}${w.es ? ` (${w.es})` : ""}${w.def ? `: ${w.def}` : ""}`,
  );
  return html`<article class="tps-print" lang="en">
    <h1>${topic}</h1>
    <p>${band.en} · WIDA Key Language Use: ${lesson.klu}</p>
    <p><strong>Language goal:</strong> ${en(lesson.goal)}</p>
    <h2>1. ${T.sections.warmup.en} (${MINUTES.warmup} min)</h2>
    ${
      words.length
        ? html`<ul>
            ${words.map((w) => html`<li>${w}</li>`)}
          </ul>`
        : ""
    }
    <ol>
      ${lesson.warmup.steps.map((s) => html`<li>${en(s)}</li>`)}
    </ol>
    <h2>2. ${T.sections.talk.en} (${MINUTES.talk} min)</h2>
    <p>${en(lesson.talk.prompt)}</p>
    <p>${en(lesson.talk.routine)}</p>
    ${SUPPORT_IDS.map((id) => html`<p><strong>${T.supports[id].en}:</strong> ${lesson.talk.frames[id].map(en).join(" / ")}</p>`)}
    <p class="tps-print-note">${T.supportNote.en}</p>
    <h2>
      3. ${lesson.mini.kind === "read" ? T.sections.read.en : T.sections.listen.en}:
      ${en(lesson.mini.title)} (${MINUTES.mini} min)
    </h2>
    <ol>
      ${lesson.mini.steps.map((s) => html`<li>${en(s)}</li>`)}
    </ol>
    ${lesson.unit ? html`<p>From our library: ${lesson.unit.anchor?.en || lesson.unit.title.en} — ${origin}${unitHref(lesson.unit)}</p>` : ""}
    <h2>4. ${T.sections.write.en} (${MINUTES.write} min)</h2>
    <p>${en(lesson.write.prompt)}</p>
    <ul class="tps-print-check">
      ${lesson.write.checklist.map((s) => html`<li>☐ ${en(s)}</li>`)}
    </ul>
    ${
      lesson.practice.length
        ? html`<h2>5. ${T.sections.practice.en}</h2>
            <ul>
              ${lesson.practice.map((item) => html`<li>${item.title}: ${origin}${hrefFor(item)}</li>`)}
            </ul>`
        : ""
    }
    <section class="tps-print-family">${familyCardHTML(lesson)}</section>
  </article>`;
}
