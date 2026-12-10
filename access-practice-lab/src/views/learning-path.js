import { CONTENT_BANDS } from "../bands.js";
import { loadIndex } from "../content.js";
import { i18nFor } from "../i18n.js";
import { speak, stop as stopSpeech } from "../speech.js";
import { BASE, announce, copyText, ensureStylesheet, html, raw, rawText, storage } from "../util.js";
import { UNITS, unitContent } from "../sequence/curriculum.js";
import { extensionsFor } from "../sequence/catalog.js";
import { DOMAINS, SUPPORTS, completedCount, isFinished, lessonRecord, nextLesson, optionsFrom, pathHref, readyToFinish, unitById } from "../sequence/model.js";
import { loadSequence, savePlan, updateLesson } from "../sequence/store.js";

const BAND_NAMES = { K: ["Kindergarten", "Kínder"], 1: ["Grade 1", "1.º grado"], "2-3": ["Grades 2–3", "Grados 2–3"], "3-5": ["Grades 4–5", "Grados 4–5"], "6-8": ["Grades 6–8", "Grados 6–8"] };
const DOMAIN_NAMES = { Listening: ["Listening", "Escuchar"], Reading: ["Reading", "Leer"], Speaking: ["Speaking", "Hablar"], Writing: ["Writing", "Escribir"] };
const SUPPORT_NAMES = { scaffold: ["Model, frame and word bank", "Modelo, marco y banco de palabras"], guided: ["Sentence frame; help when needed", "Marco de oración; ayuda cuando se necesite"], independent: ["Try first; help is always available", "Intenta primero; la ayuda siempre está disponible"] };
const roleName = { student: ["Student", "Estudiante"], family: ["Family", "Familia"], teacher: ["Teacher", "Docente"] };
let active = null;

function routeOptions(ctx) { return optionsFrom(new URLSearchParams(location.search)); }
const link = (o, changes) => pathHref({ ...o, for: o.role, grades: o.band, ...changes });
const selected = (yes) => yes ? raw("selected") : "";
const checked = (yes) => yes ? raw("checked") : "";

function settingsHTML(I, o) {
  return html`<details class="sq-settings no-print"><summary>${I.T("Change grade or support", "Cambiar de grado o apoyo")}</summary>
    <form data-sequence-settings class="sq-settings-form">
      <label for="sqBand">${I.T("Grade", "Grado")}</label><select id="sqBand" name="grades">${CONTENT_BANDS.map((b) => html`<option value="${b}" ${selected(b === o.band)}>${I.S(...BAND_NAMES[b])}</option>`)}</select>
      <label for="sqFocus">${I.T("Extra practice in", "Práctica adicional en")}</label><select id="sqFocus" name="focus"><option value="">${I.S("All four skills", "Las cuatro destrezas")}</option>${DOMAINS.map((d) => html`<option value="${d}" ${selected(d === o.focus)}>${I.S(...DOMAIN_NAMES[d])}</option>`)}</select>
      <label for="sqSupport">${I.T("Help to start with", "Apoyo para empezar")}</label><select id="sqSupport" name="support">${SUPPORTS.map((s) => html`<option value="${s}" ${selected(s === o.support)}>${I.S(...SUPPORT_NAMES[s])}</option>`)}</select>
      <button class="btn" type="submit">${I.T("Apply choices", "Aplicar opciones")}</button>
    </form>
  </details>`;
}

function headerHTML(I, o) {
  return html`<header class="sq-header"><p class="eyebrow">${o.band ? I.T(...BAND_NAMES[o.band]) : I.T("Kindergarten to Grade 8", "De kínder a 8.º grado")} · ${I.T("Connected language learning", "Aprendizaje del lenguaje conectado")}</p>
    <h1 tabindex="-1">${I.T("Your learning path", "Tu ruta de aprendizaje")}</h1>
    <p class="sq-lead">${I.T("Know what to practice, why it matters, and what comes next.", "Sabe qué practicar, por qué importa y qué sigue.")}</p>
    <nav class="sq-role no-print" aria-label="${I.S("View the path as", "Ver la ruta como")}">${["student", "family", "teacher"].map((role) => html`<a href="${link(o, { for: role })}" ${role === o.role ? raw('aria-current="page"') : ""}>${I.T(...roleName[role])}</a>`)}</nav>
    ${o.band ? settingsHTML(I, o) : ""}
  </header>`;
}

function overviewHTML(I, o, state) {
  const count = completedCount(state, o.band);
  const next = nextLesson(state, o.band);
  const current = next && unitById(next.unit);
  return html`<section class="sq-next" aria-labelledby="sqNextTitle">
    <p class="eyebrow">${I.T("Your next lesson", "Tu próxima lección")}</p><h2 id="sqNextTitle">${current ? I.T(...current.title) : I.T("Look back at your growth", "Mira cuánto has aprendido")}</h2>
    <p>${current ? I.T(...current.weeks[next.week - 1].focus) : I.T("You practiced every lesson. Choose a unit to revisit and try its transfer task with less help.", "Practicaste todas las lecciones. Elige una unidad para volver a intentar su tarea con menos ayuda.")}</p>
    ${current ? html`<a class="btn btn-primary sq-primary" href="${link(o, { unit: next.unit, week: next.week })}">${I.T("Continue my path", "Continuar mi ruta")} · ${I.T(`Lesson ${next.week} of 4`, `Lección ${next.week} de 4`)}</a>` : ""}
    <p class="sq-small">${I.T(`${count} of 32 lessons practiced and self-checked on this device.`, `${count} de 32 lecciones practicadas y revisadas en este dispositivo.`)}</p>
    <progress value="${count}" max="32" aria-label="${I.S("Lessons practiced and self-checked", "Lecciones practicadas y revisadas")}"></progress>
  </section>
  <section class="sq-map" aria-labelledby="sqMapTitle"><h2 id="sqMapTitle">${I.T("The scope and sequence", "El plan de aprendizaje")}</h2>
    <p>${I.T("Eight units, four lessons each. Suggested pace: one lesson across a week, in short sessions. Repeat, begin later, or move ahead with your teacher. Every unit uses all four skills.", "Ocho unidades de cuatro lecciones. Ritmo sugerido: una lección por semana, en sesiones cortas. Repite, empieza más adelante o avanza con tu docente. Cada unidad usa las cuatro destrezas.")}</p>
    <ol class="sq-units" role="list">${UNITS.map((u, i) => {
      const done = [1, 2, 3, 4].filter((w) => isFinished(lessonRecord(state, o.band, u.id, w))).length;
      return html`<li class="sq-unit"><div class="sq-unit-heading"><span class="sq-number" aria-hidden="true">${i + 1}</span><div><p class="sq-small">${I.T(`Suggested weeks ${i * 4 + 1}–${i * 4 + 4}`, `Semanas sugeridas ${i * 4 + 1}–${i * 4 + 4}`)} · ${I.T(`${done}/4 practiced`, `${done}/4 practicadas`)}</p><h3>${I.T(...u.title)}</h3></div></div><p>${I.T(...u.goal)}</p><p class="sq-small">${I.T(...unitContent(u.id, o.band).criteria[0])}</p>
        <a class="btn" href="${link(o, { unit: u.id, week: [1, 2, 3, 4].find((w) => !isFinished(lessonRecord(state, o.band, u.id, w))) || 1 })}">${I.T("Open unit", "Abrir unidad")} ${i + 1}</a>
        <details data-sequence-outline><summary>${I.T("See the four lessons", "Ver las cuatro lecciones")}</summary><p>${I.T(...u.prerequisite)}</p><ol>${u.weeks.map((w, n) => html`<li><a href="${link(o, { unit: u.id, week: n + 1 })}">${I.T(...w.title)}</a><p class="sq-small">${I.T(...w.focus)}</p></li>`)}</ol></details></li>`;
    })}</ol>
  </section>`;
}

function supportHTML(I, o, c, r) {
  return html`<aside class="sq-help"><details><summary>${I.T("Help: words, a sentence frame and an example", "Ayuda: palabras, un marco de oración y un ejemplo")}</summary>
    <p>${I.T("Use any language to plan your idea. Then try the English words you are learning.", "Usa cualquier idioma para planear tu idea. Después intenta usar las palabras en inglés que estás aprendiendo.")}</p>
    <details data-sequence-help ${o.support === "scaffold" ? raw("open") : ""}><summary>${I.T("Word bank and example", "Banco de palabras y ejemplo")}</summary><div lang="en"><p><strong>${c.vocabulary.join(" · ")}</strong></p><p>${c.model}</p></div>${o.week === 4 ? html`<p>${I.T("This model comes from the earlier source. Try the same language move with today’s new passage.", "Este modelo viene del texto anterior. Intenta usar el mismo recurso de lenguaje con el texto nuevo de hoy.")}</p>` : ""}<p>${I.T("This is an example. Use your own ideas in your response.", "Este es un ejemplo. Usa tus propias ideas en tu respuesta.")}</p></details>
    <details data-sequence-help ${o.support !== "independent" ? raw("open") : ""}><summary>${I.T("A sentence to get started", "Una oración para empezar")}</summary><p lang="en">${c.frame}</p></details>
    ${r.helpUsed || o.support !== "independent" ? html`<p class="sq-small">${I.T("Support is part of learning. Your review will say you used help.", "El apoyo es parte del aprendizaje. Tu revisión indicará que usaste ayuda.")}</p>` : ""}
  </details></aside>`;
}

function checkHTML(I, domain, q, r) {
  const saved = r.checks[domain];
  return html`<fieldset class="sq-question"><legend lang="en">${q.prompt}</legend>${q.choices.map((choice, n) => html`<label class="sq-choice" for="sq-${domain}-${n}"><input id="sq-${domain}-${n}" name="sq-${domain}" type="radio" value="${n}" data-sequence-choice="${domain}" ${checked(saved?.choice === n)} /><span lang="en">${choice}</span></label>`)}
    <button class="btn" type="button" data-sequence-check="${domain}">${I.T("Check my answer", "Revisar mi respuesta")}</button>
    <p class="sq-feedback" id="sq-${domain}-feedback" role="status">${saved?.attempted ? saved.correct ? html`${I.T("That fits the text. Explain why before you move on.", "Eso coincide con el texto. Explica por qué antes de seguir.")} <span lang="en">${q.feedback}</span>` : I.T("Try again. Replay or reread and look for the detail that answers this question.", "Intenta otra vez. Vuelve a escuchar o leer y busca el detalle que responde a esta pregunta.") : ""}</p>
  </fieldset>`;
}

function extensionsHTML(I, extensions) {
  return extensions.length ? html`<details class="sq-extensions"><summary>${I.T("Keep practicing with a site activity", "Sigue practicando con una actividad del sitio")}</summary><p>${I.T("These activities use this unit's language move. Your lesson draft stays saved here.", "Estas actividades usan el recurso de lenguaje de esta unidad. Tu borrador queda guardado aquí.")}</p><ul>${extensions.map((e) => html`<li><a href="${e.href}"><span lang="en">${e.title}</span> · ${I.T(...DOMAIN_NAMES[e.domain])}</a></li>`)}</ul></details>` : "";
}

function lessonHTML(I, o, unit, c, r) {
  const w = o.week - 1;
  const passage = o.week === 4 && c.transferPassage ? c.transferPassage : c.passage;
  return html`<section class="sq-lesson-head"><a class="sq-back" href="${link(o, { unit: "" })}">${I.T("All units", "Todas las unidades")}</a>
    <p class="eyebrow">${I.T(`Unit ${UNITS.indexOf(unit) + 1} · Lesson ${o.week} of 4`, `Unidad ${UNITS.indexOf(unit) + 1} · Lección ${o.week} de 4`)}</p>
    <h2>${I.T(...unit.title)}: ${I.T(...unit.weeks[w].title)}</h2><p class="sq-lead">${I.T(...unit.weeks[w].focus)}</p>
    ${o.focus ? html`<p class="sq-focus">${I.T("Extra attention today:", "Más atención hoy:")} ${I.T(...DOMAIN_NAMES[o.focus])}. ${I.T("Keep practicing all four skills.", "Sigue practicando las cuatro destrezas.")}</p>` : ""}
    <p>${I.T("Use 10–15 minutes at a time. Come back to finish; there is no timer.", "Practica de 10 a 15 minutos a la vez. Vuelve para terminar; no hay cronómetro.")}</p>
    <nav class="sq-week-nav no-print" aria-label="${I.S("Lessons in this unit", "Lecciones de esta unidad")}">${unit.weeks.map((week, n) => html`<a href="${link(o, { week: n + 1 })}" ${o.week === n + 1 ? raw('aria-current="step"') : ""}>${I.T(`Lesson ${n + 1}`, `Lección ${n + 1}`)}</a>`)}</nav>
    <details><summary>${I.T("Connect to earlier learning", "Conectar con lo que ya aprendiste")}</summary><p>${I.T(...unit.prerequisite)}</p><p>${I.T("Say what you remember before opening the example. If it feels new, practice with help first.", "Di lo que recuerdas antes de abrir el ejemplo. Si es nuevo para ti, practica primero con ayuda.")}</p></details>
  </section>
  <nav class="sq-stages no-print" aria-label="${I.S("Steps in this lesson", "Pasos de esta lección")}">${DOMAINS.map((d, n) => html`<button class="btn" type="button" data-sequence-stage="${n + 1}" ${r.step === n + 1 ? raw('aria-current="step"') : ""}>${n + 1}. ${I.T(...DOMAIN_NAMES[d])}</button>`)}</nav>
  <p class="sq-small">${I.T("One step at a time. Each step saves here; you can return or change steps whenever you need.", "Un paso a la vez. Cada paso se guarda aquí; puedes volver o cambiar de paso cuando lo necesites.")}</p>
  <section data-sequence-panel="1" class="sq-step ${o.focus === "Listening" ? "sq-emphasis" : ""}" aria-labelledby="sqListen"><p class="eyebrow">${I.T("Step 1 · Listen", "Paso 1 · Escucha")}</p><h2 id="sqListen">${I.T("Listen for meaning", "Escucha para comprender")}</h2>
    <p>${I.T("Listen to the passage, then answer. An adult can read it aloud. The transcript is always available.", "Escucha el texto y responde. Un adulto puede leerlo en voz alta. La transcripción siempre está disponible.")}</p>
    <div class="sq-actions no-print"><button class="btn" type="button" data-sequence-listen>${I.T("Listen to the passage", "Escuchar el texto")}</button><button class="btn" type="button" data-sequence-stop>${I.T("Stop reading", "Detener lectura")}</button></div>
    <p class="sq-small">${I.T("Device voice, when available. Read aloud together if audio is unavailable.", "Voz del dispositivo, cuando esté disponible. Lean juntos en voz alta si no hay audio.")}</p>
    <details><summary>${I.T("Read the transcript", "Leer la transcripción")}</summary><p lang="en" class="sq-passage">${passage}</p></details>
    ${checkHTML(I, "listening", c.listeningQuestion[w], r)}<button class="btn" type="button" data-sequence-stage="2">${I.T("Next: Read", "Siguiente: Leer")}</button>
  </section>
  <section data-sequence-panel="2" class="sq-step ${o.focus === "Reading" ? "sq-emphasis" : ""}" aria-labelledby="sqRead"><p class="eyebrow">${I.T("Step 2 · Read", "Paso 2 · Lee")}</p><h2 id="sqRead">${I.T("Read and find a clue", "Lee y busca una pista")}</h2><p>${I.T("Read, or listen to an adult read. Point to the words that helped you decide.", "Lee o escucha a un adulto leer. Señala las palabras que te ayudaron a decidir.")}</p>
    <p class="sq-passage" lang="en">${passage}</p>${checkHTML(I, "reading", c.readingQuestion[w], r)}<button class="btn" type="button" data-sequence-stage="3">${I.T("Next: Speak", "Siguiente: Hablar")}</button>
  </section>
  <section data-sequence-panel="3" class="sq-step ${o.focus === "Speaking" ? "sq-emphasis" : ""}" aria-labelledby="sqSpeak"><p class="eyebrow">${I.T("Step 3 · Speak", "Paso 3 · Habla")}</p><h2 id="sqSpeak">${I.T("Say your idea", "Expresa tu idea")}</h2><p lang="en">${c.speaking[w]}</p>
    <p>${I.T("Rehearse with a partner, an adult, or on your own. Use your communication device or a written response if speaking aloud is not accessible. No microphone is needed.", "Practica con un compañero, un adulto o por tu cuenta. Usa tu dispositivo de comunicación o responde por escrito si hablar en voz alta no es accesible. No necesitas micrófono.")}</p>
    <label class="sq-choice" for="sqSpoken"><input id="sqSpoken" type="checkbox" data-sequence-spoken ${checked(r.spoken)} /><span>${I.T("I practiced communicating my idea.", "Practiqué cómo comunicar mi idea.")}</span></label><button class="btn" type="button" data-sequence-stage="4">${I.T("Next: Write and revise", "Siguiente: Escribir y revisar")}</button>
  </section>
  <section data-sequence-panel="4" class="sq-step ${o.focus === "Writing" ? "sq-emphasis" : ""}" aria-labelledby="sqWrite"><p class="eyebrow">${I.T("Step 4 · Write and revise", "Paso 4 · Escribe y revisa")}</p><h2 id="sqWrite">${I.T("Make your meaning clear", "Expresa tu idea con claridad")}</h2><p id="sqPrompt" lang="en">${c.writing[w]}</p>
    <p id="sqDraftHelp">${I.T(o.band === "K" ? "Draw or tell your idea. An adult can type the words you say here. A label or dictated idea counts as a response." : "Write your own idea, then reread it. You can use speech-to-text or ask an adult to type your exact words.", o.band === "K" ? "Dibuja o cuenta tu idea. Un adulto puede escribir aquí las palabras que digas. Una etiqueta o una idea dictada cuenta como respuesta." : "Escribe tu idea y vuelve a leerla. Puedes usar dictado por voz o pedir a un adulto que escriba tus palabras exactas.")}</p>
    <label for="sqDraft">${I.T("My response", "Mi respuesta")}</label><textarea id="sqDraft" rows="6" maxlength="12000" aria-describedby="sqPrompt sqDraftHelp" data-sequence-draft data-nsr-ignore>${r.draft}</textarea>
    <p class="sq-save" id="sqSave" role="status">${storage.isVolatile ? I.T("Storage is unavailable. Keep this page open and export your work before leaving.", "No hay almacenamiento. Mantén esta página abierta y exporta tu trabajo antes de salir.") : I.T("Your draft saves on this device as you type.", "Tu borrador se guarda en este dispositivo mientras escribes.")}</p>
    <fieldset class="sq-review"><legend>${I.T("Reread and improve one thing", "Vuelve a leer y mejora algo")}</legend>${c.criteria.map((criterion, n) => html`<label class="sq-choice" for="sqReview${n}"><input id="sqReview${n}" type="checkbox" data-sequence-review="${n}" ${checked(r.reviewed.includes(n))} /><span>${I.T(...criterion)}</span></label>`)}</fieldset>
    <p>${I.T("These checks are your reflection. Your teacher can review the work with you; this page does not grade your speaking or writing.", "Estas marcas son tu reflexión. Tu docente puede revisar el trabajo contigo; esta página no califica tu expresión oral ni escrita.")}</p>
    <button class="btn btn-primary" type="button" data-sequence-finish>${I.T("Save my lesson review", "Guardar la revisión de mi lección")}</button><p id="sqFinish" class="sq-feedback" role="status">${isFinished(r) ? I.T("Lesson practiced and self-checked. You can revise or continue.", "Lección practicada y revisada. Puedes mejorarla o continuar.") : ""}</p>
    <div class="sq-actions no-print"><button class="btn" data-sequence-export type="button">${I.T("Download my work", "Descargar mi trabajo")}</button>${isFinished(r) ? nextLinkHTML(I, o, unit) : ""}</div>
  </section>
  ${supportHTML(I, o, c, r)}
  <details class="sq-transfer"><summary>${I.T("Try it somewhere new", "Inténtalo en otra situación")}</summary><p lang="en">${c.transfer}</p><p>${I.T("Try this later with a new topic. Your teacher can use it to check what you can do with less help.", "Inténtalo después con otro tema. Tu docente puede observar qué puedes hacer con menos ayuda.")}</p></details>
  <div data-sequence-extensions></div>`;
}

function nextLinkHTML(I, o, unit) {
  const nextUnit = o.week < 4 ? unit : UNITS[UNITS.indexOf(unit) + 1];
  return html`<a class="btn btn-primary" data-sequence-next href="${link(o, { unit: nextUnit?.id || "", week: o.week < 4 ? o.week + 1 : 1 })}">${I.T(nextUnit ? "Continue to the next lesson" : "See my whole path", nextUnit ? "Continuar a la próxima lección" : "Ver toda mi ruta")}</a>`;
}

function familyHTML(I, o, unit, c, r) {
  return html`<section class="sq-next"><p class="eyebrow">${I.T("At home · About 5 minutes", "En casa · Unos 5 minutos")}</p><h2>${I.T(...unit.title)}</h2><p>${I.T(...unit.goal)}</p>
    <p class="sq-lead">${I.T(...c.family[o.week - 1])}</p><p>${I.T("Talk in any language your family uses. You do not need to teach English or correct every word. Listen, ask a question, and let your child explain.", "Hablen en cualquier idioma de la familia. No necesita enseñar inglés ni corregir cada palabra. Escuche, haga una pregunta y deje que su hijo o hija explique.")}</p>
    <label class="sq-choice" for="sqFamilyTalk"><input id="sqFamilyTalk" type="checkbox" data-sequence-family ${checked(r.familyTalk)} /><span>${I.T("We tried this conversation together.", "Intentamos esta conversación juntos.")}</span></label>
    <p class="sq-small">${I.T("This family check stays on this device. It does not mark the student's lesson complete.", "Esta marca familiar queda en este dispositivo. No completa la lección del estudiante.")}</p>
    <a class="btn btn-primary" href="${link(o, { for: "student" })}">${I.T("Open the connected student lesson", "Abrir la lección del estudiante")}</a></section>
    <section class="sq-step"><h2>${I.T("What to notice", "Qué observar")}</h2><ul>${c.criteria.map((v) => html`<li>${I.T(...v)}</li>`)}</ul><p>${I.T("Ask: What helped you? What would you like to try again? Share what you notice with the teacher in your usual school app.", "Pregunte: ¿Qué te ayudó? ¿Qué te gustaría volver a intentar? Comparta lo que observa con el docente por el medio que usa la escuela.")}</p></section>
    <p><a class="btn" href="${link(o, { unit: "" })}">${I.T("See our whole path", "Ver toda nuestra ruta")}</a></p>`;
}

function teacherHTML(I, o, unit, c) {
  return html`<section class="sq-teacher sq-step"><h2>${I.T("Teach this lesson", "Enseñar esta lección")}</h2>
    <p>${I.T(...c.teacher[o.week - 1])}</p><p>${I.T("Model briefly, rehearse together, then let students try. Keep the grade-level idea and adjust language support. Return to the transfer prompt later with a new text or topic.", "Modele brevemente, practiquen juntos y deje que los estudiantes intenten. Mantenga la idea del grado y ajuste el apoyo lingüístico. Retome la tarea de transferencia después con otro texto o tema.")}</p>
    <h3>${I.T("Look for", "Observe")}</h3><ul>${c.criteria.map((v) => html`<li>${I.T(...v)}</li>`)}</ul>
    <p>${I.T("Give feedback on meaning, organization, and one useful language change. Rehearse orally before writing; use the frame to connect ideas, then invite revision. Do not use response length or checklist ticks as mastery.", "Dé comentarios sobre el significado, la organización y un cambio útil de lenguaje. Practiquen oralmente antes de escribir; usen el marco para conectar ideas y luego revisen. La extensión ni las marcas de cotejo indican dominio.")}</p>
    <div class="sq-actions no-print"><button class="btn btn-primary" type="button" data-sequence-copy="student">${I.T("Copy student lesson link", "Copiar enlace del estudiante")}</button><button class="btn" type="button" data-sequence-copy="family">${I.T("Copy family connection link", "Copiar enlace familiar")}</button><a class="btn" href="${link(o, { for: "student" })}">${I.T("Preview as a student", "Ver como estudiante")}</a></div>
    <p>${I.T("Links contain the grade, lesson and support choices only. Student work stays on each device; copying a link does not send responses or create a class assignment.", "Los enlaces solo contienen el grado, la lección y los apoyos elegidos. El trabajo queda en cada dispositivo; copiar un enlace no envía respuestas ni crea una tarea de clase.")}</p>
    <p><a href="/access-teacher/predictive/">${I.T("Tailor a path in WIDA Data Studio", "Adaptar una ruta en WIDA Data Studio")}</a></p>
  </section>`;
}

export async function render(ctx) {
  await ensureStylesheet("learning-sequence.css");
  const I = i18nFor(ctx), o = routeOptions(ctx), state = loadSequence();
  const params = new URLSearchParams(location.search);
  const savedPlan = state.bands[o.band]?.plan;
  if (savedPlan && o.role !== "teacher") {
    if (!params.has("focus")) o.focus = savedPlan.focus;
    if (!params.has("support")) o.support = savedPlan.support;
  }
  const unit = unitById(o.unit), c = unit && o.band ? unitContent(unit.id, o.band) : null;
  const r = c ? lessonRecord(state, o.band, unit.id, o.week) : null;
  active = { o, unit, c, r };
  const content = !o.band ? html`<section class="sq-next"><h2>${I.T("Choose your grade to begin", "Elige tu grado para empezar")}</h2><p>${I.T("You can change it at any time. No account or test is needed.", "Puedes cambiarlo cuando quieras. No necesitas cuenta ni prueba.")}</p><div class="sq-grade-picks">${CONTENT_BANDS.map((b) => html`<a class="btn" href="${link(o, { grades: b })}">${I.T(...BAND_NAMES[b])}</a>`)}</div></section>`
    : !unit ? html`${o.role === "teacher" ? html`<section class="sq-step"><h2>${I.T("Plan a connected course", "Planear un curso conectado")}</h2><p>${I.T("Suggested 32-week sequence; use flex weeks for entry conversations, review and a portfolio celebration. Start with the class topic, choose a unit, and share its student and family links. Pacing is flexible and is not an ACCESS level or placement.", "Secuencia sugerida de 32 semanas; use semanas flexibles para conversaciones iniciales, repaso y una celebración del portafolio. Parta del tema de clase, elija una unidad y comparta sus enlaces para estudiantes y familias. El ritmo es flexible y no es un nivel ni una colocación de ACCESS.")}</p><a class="btn" href="/access-teacher/predictive/">${I.T("Tailor from ACCESS data", "Adaptar según los datos de ACCESS")}</a><button class="btn" data-sequence-print type="button">${I.T("Print the scope and sequence", "Imprimir el plan de aprendizaje")}</button><p>${I.T("The order builds language functions and revisits earlier ones. It is an authored instructional proposal; confirm the starting point with student work. The all-unit view below includes each week's goal.", "El orden desarrolla funciones lingüísticas y retoma las anteriores. Es una propuesta didáctica; confirme el punto de partida con el trabajo del estudiante. La vista de unidades incluye la meta de cada semana.")}</p></section>` : ""}${overviewHTML(I, o, state)}`
    : o.role === "family" ? familyHTML(I, o, unit, c, r)
    : o.role === "teacher" ? html`<a class="btn" href="${link(o, { unit: "" })}">${I.T("All units", "Todas las unidades")}</a><h2>${I.T(...unit.title)} · ${I.T(...unit.weeks[o.week - 1].title)}</h2>${teacherHTML(I, o, unit, c)}<section class="sq-step"><h2>${I.T("Family connection", "Conexión familiar")}</h2><p>${I.T(...c.family[o.week - 1])}</p></section>`
    : lessonHTML(I, o, unit, c, r);
  return { title: I.S("Learning path and scope and sequence", "Ruta y plan de aprendizaje"), html: html`<article class="sq-page" data-sequence-role="${o.role}">${headerHTML(I, o)}${content}<footer class="sq-foot"><p>${I.T("Your practice belongs to you. Work saves in this browser. On a shared device, download your work or use Passport to move your progress before another learner starts.", "Tu práctica te pertenece. El trabajo se guarda en este navegador. En un dispositivo compartido, descarga tu trabajo o usa Pasaporte para llevar tu progreso antes de que empiece otra persona.")}</p><a class="btn no-print" href="${BASE}/passport?grades=${o.band || "6-8"}">${I.T("Save or move my progress", "Guardar o llevar mi progreso")}</a><p>${I.T("Practice and self-reflection, not an official WIDA score or proficiency level.", "Práctica y reflexión personal; no es un puntaje oficial ni un nivel de dominio de WIDA.")}</p></footer></article>` };
}

function save(patch) {
  if (!active?.unit || !active.o.band) return null;
  active.r = updateLesson(active.o.band, active.unit.id, active.o.week, patch);
  return active.r;
}
function showStep(step, { focus = false } = {}) {
  document.querySelectorAll("[data-sequence-panel]").forEach((el) => { el.hidden = Number(el.dataset.sequencePanel) !== step; });
  document.querySelectorAll(".sq-stages [data-sequence-stage]").forEach((el) => {
    if (Number(el.dataset.sequenceStage) === step) el.setAttribute("aria-current", "step");
    else el.removeAttribute("aria-current");
  });
  if (focus) {
    const heading = document.querySelector(`[data-sequence-panel="${step}"] h2`);
    if (heading) { heading.tabIndex = -1; heading.focus(); heading.scrollIntoView({ block: "start", behavior: "instant" }); }
  }
}
function invalidateCompletion() { document.querySelectorAll("[data-sequence-next]").forEach((el) => el.remove()); }
function status(id, message) { const node = document.getElementById(id); if (node && node.textContent !== message) node.textContent = message; }

export function mount(root, ctx) {
  if (active?.o.band && active.o.role === "student" && active.unit) {
    const { o } = active;
    savePlan(o.band, { unit: o.unit, week: o.week, focus: o.focus, support: o.support });
  }
  if (active?.o.band) {
    try { sessionStorage.setItem("accessPracticeLab:sequence-return", new URL(pathHref({ ...active.o, for: active.o.role, grades: active.o.band }), location.origin).search.slice(1)); } catch {}
  }
  if (active?.o.role === "student" && active.unit) {
    showStep(active.r.step);
    const { o, unit } = active, slot = root.querySelector("[data-sequence-extensions]"), I = i18nFor(ctx);
    // The 239 KB catalog index only feeds optional extension links; load it after the lesson is usable.
    if (slot) loadIndex().then((index) => {
      const list = extensionsFor(index, o.band, unit.id, o.focus);
      if (slot.isConnected && list.length) slot.innerHTML = rawText(extensionsHTML(I, list));
    }).catch(() => {});
  }
  const form = root.querySelector("[data-sequence-settings]");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(form));
    ctx.navigate(link(active.o, fields));
  });
  root.querySelectorAll("[data-sequence-help]").forEach((el) => el.addEventListener("toggle", () => {
    if (el.open && active?.unit) save({ helpUsed: true });
  }));
}
export function unmount() { stopSpeech(); active = null; }
export function onInput(e, ctx) {
  if (!e.target.matches?.("[data-sequence-draft]")) return;
  save({ draft: e.target.value, reviewed: [], completedAt: "" });
  invalidateCompletion();
  document.querySelectorAll("[data-sequence-review]").forEach((el) => { el.checked = false; });
  const I = i18nFor(ctx);
  status("sqSave", I.S(storage.isVolatile ? "Storage unavailable: keep this page open and download your work." : "Draft saved on this device.", storage.isVolatile ? "Sin almacenamiento: mantén esta página abierta y descarga tu trabajo." : "Borrador guardado en este dispositivo."));
  status("sqFinish", I.S("Review your revised response when you are ready.", "Revisa tu respuesta mejorada cuando estés listo."));
}
export function onChange(e, ctx) {
  if (!active?.r) return;
  const t = e.target;
  if (t.matches("[data-sequence-choice]")) save({ checks: { ...active.r.checks, [t.dataset.sequenceChoice]: { choice: Number(t.value), correct: false, attempted: false } }, completedAt: "" });
  if (t.matches("[data-sequence-spoken]")) save({ spoken: t.checked });
  if (t.matches("[data-sequence-family]")) save({ familyTalk: t.checked });
  if (t.matches("[data-sequence-review]")) save({ reviewed: [...document.querySelectorAll("[data-sequence-review]:checked")].map((el) => Number(el.dataset.sequenceReview)) });
  if (t.matches("[data-sequence-choice]")) status(`sq-${t.dataset.sequenceChoice}-feedback`, "");
  if (!isFinished(active.r)) {
    invalidateCompletion();
    if (!t.matches("[data-sequence-family]")) status("sqFinish", i18nFor(ctx).S("Review your work when you are ready.", "Revisa tu trabajo cuando estés listo."));
  }
}
export async function onClick(e, ctx) {
  const t = e.target.closest?.("button");
  if (!t || !active) return false;
  const I = i18nFor(ctx), { o, c, unit } = active;
  if (t.dataset.sequenceStage) {
    const step = Number(t.dataset.sequenceStage);
    if ([1, 2, 3, 4].includes(step)) { save({ step }); showStep(step, { focus: true }); }
    return true;
  }
  if (t.hasAttribute("data-sequence-print")) {
    const folds = [...document.querySelectorAll("[data-sequence-outline]")];
    const wasOpen = folds.map((el) => el.open);
    folds.forEach((el) => { el.open = true; });
    window.addEventListener("afterprint", () => folds.forEach((el, n) => { el.open = wasOpen[n]; }), { once: true });
    window.print(); return true;
  }
  if (t.hasAttribute("data-sequence-stop")) { stopSpeech(); return true; }
  if (t.hasAttribute("data-sequence-listen")) {
    if (!("speechSynthesis" in window)) announce(I.S("Audio is unavailable. Open the transcript and ask someone to read it aloud.", "No hay audio. Abra la transcripción y pida a alguien que la lea en voz alta."));
    else speak(o.week === 4 && c.transferPassage ? c.transferPassage : c.passage, { lang: "en-US" });
    return true;
  }
  if (t.dataset.sequenceCopy) {
    const href = new URL(link(o, { for: t.dataset.sequenceCopy }), location.origin).href;
    const copied = await copyText(href);
    announce(copied ? I.S("Lesson link copied. It contains no student data.", "Enlace copiado. No contiene datos del estudiante.") : I.S(`Copy this lesson address: ${href}`, `Copia esta dirección de la lección: ${href}`));
    return true;
  }
  if (t.dataset.sequenceCheck) {
    const domain = t.dataset.sequenceCheck, item = c[`${domain}Question`][o.week - 1], record = active.r.checks[domain];
    if (!record) { status(`sq-${domain}-feedback`, I.S("Choose an answer first.", "Elige una respuesta primero.")); return true; }
    save({ checks: { ...active.r.checks, [domain]: { ...record, correct: record.choice === item.answer, attempted: true } } });
    announce(I.S(record.choice === item.answer ? "That fits the text. Explain why before moving on." : "Try again. Replay or reread the passage to find the detail.", record.choice === item.answer ? "Eso coincide con el texto. Explica por qué antes de seguir." : "Intenta otra vez. Vuelve a escuchar o leer el texto para encontrar el detalle."), { toast: false });
    ctx.rerender(); return true;
  }
  if (t.hasAttribute("data-sequence-finish")) {
    if (!readyToFinish(active.r)) {
      status("sqFinish", I.S("Before finishing: check both questions, practice communicating your idea, add your response, and review all three criteria. You can leave and return; your draft is saved.", "Antes de terminar: revisa ambas preguntas, practica comunicar tu idea, agrega tu respuesta y revisa los tres criterios. Puedes salir y volver; tu borrador queda guardado."));
      return true;
    }
    save({ completedAt: new Date().toISOString(), helpUsed: active.r.helpUsed || o.support !== "independent" });
    announce(I.S("Lesson review saved. You can revise or continue.", "Revisión de la lección guardada. Puedes mejorarla o continuar."), { toast: false });
    ctx.rerender(); return true;
  }
  if (t.hasAttribute("data-sequence-export")) {
    const r = active.r;
    const body = `${I.S(...unit.title)} — ${I.S(...unit.weeks[o.week - 1].title)}\n${I.S(...BAND_NAMES[o.band])}\n\n${c.writing[o.week - 1]}\n\n${r.draft}\n\n${I.S("Help used", "Ayuda utilizada")}: ${r.helpUsed || o.support !== "independent" ? I.S("Yes", "Sí") : I.S("No help opened on this lesson page", "No se abrió ayuda en esta página de la lección")}\n${I.S("Self-review", "Revisión personal")}: ${r.reviewed.map((n) => I.S(...c.criteria[n])).join("; ")}\n${I.S("Practice only; teacher review needed.", "Solo práctica; se necesita revisión docente.")}`;
    const url = URL.createObjectURL(new Blob([body], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = `language-path-${unit.id}-lesson-${o.week}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }
  return false;
}
