// Optional, short instructional check-in. This recommends a practice starting point;
// it does not estimate a WIDA level or determine proficiency.
import { crumbsHTML } from "../components.js";
import { i18nFor } from "../i18n.js";
import { ART, BASE, DOMAIN_META, ensureStylesheet, html, icon, safeJson, storage } from "../util.js";

const KEY = "accessPracticeLab:v1:diagnostic";
const items = {
  Listening: [
    { skill: "sequence", prompt: "Listen for the schedule change.", audio: "The science lab begins at 9:20. First, students collect a notebook. Then they put on goggles. Today, the class will visit the library after the experiment instead of before it.", question: "What changed in today's plan?", choices: ["The class visits the library after the experiment.", "Students no longer collect a notebook.", "The science lab starts at 9:20 tomorrow."], answer: 0, hint: "Listen for the word that signals a change, then compare what happened before and after." },
    { skill: "main-idea", prompt: "Listen for the central message.", audio: "Our school garden helps students study how living things depend on one another. Bees move pollen between flowers, and the plants provide food and shelter for small insects.", question: "What is the main idea?", choices: ["A garden can help students observe relationships among living things.", "Bees are the only animals found in a garden.", "Students should plant flowers in every classroom."], answer: 0, hint: "Separate the broad message from one detail about bees." },
    { skill: "cause-effect", prompt: "Listen for a cause and its result.", audio: "The creek became cloudy after heavy rain. Water flowing over bare soil carried small soil particles into the creek, so the water looked brown.", question: "Why did the creek look brown?", choices: ["Rainwater carried soil into the creek.", "The creek became deeper during the summer.", "Plants added flowers to the water."], answer: 0, hint: "Connect the action after 'because/so' to the result." },
  ],
  Reading: [
    { skill: "evidence", passage: "The class moved its seedlings from the shaded shelf to a sunny window. After one week, the seedlings near the window had taller stems. The class kept the amount of water the same.", question: "Which detail best supports the idea that light affected growth?", choices: ["The seedlings near the sunny window had taller stems.", "The class met in a room with a window.", "The class watered the plants."], answer: 0, hint: "Choose the observation that compares plant growth where light changed." },
    { skill: "main-idea", passage: "A neighborhood library added a tool shelf where people can borrow items such as wrenches and garden shears. The shelf helps residents complete small projects without buying tools they may use only once.", question: "What is the main idea?", choices: ["A library tool shelf lets neighbors borrow useful equipment.", "Garden shears are difficult to use.", "Every resident owns a wrench."], answer: 0, hint: "Look for the idea that both details explain." },
    { skill: "vocabulary-context", passage: "The path is permeable: rain passes through its small spaces and reaches the soil below instead of running across the surface.", question: "What does 'permeable' mean here?", choices: ["Allows water to pass through", "Keeps all water on top", "Changes water into soil"], answer: 0, hint: "Use the explanation after the colon as a context clue." },
  ],
};

const focusLinks = {
  Listening: ["sequence", "main-idea", "cause-effect"],
  Reading: ["evidence", "main-idea", "vocabulary-context"],
};
const activityId = { Listening: "listen", Reading: "read", Speaking: "speak", Writing: "write" };

function load() { return safeJson(storage.get(KEY), {}) || {}; }

const DOMAINS = ["Listening", "Reading", "Speaking", "Writing"];
const bandEs = (band) => `Grados ${band.replace("-", "–")}`;
const esOf = (domain) => DOMAIN_META[domain]?.es || domain;
const esLower = (domain) => esOf(domain).toLowerCase();
const SKILL_ES = {
  sequence: "secuencia",
  "main-idea": "idea principal",
  "cause-effect": "causa y efecto",
  evidence: "evidencia",
  "vocabulary-context": "vocabulario en contexto",
};
const crumbs = (I, band, domain) =>
  crumbsHTML(
    domain
      ? [[I.S("Lab", "Laboratorio"), `${BASE}/?grades=${band}`], [I.S("Check-in", "Chequeo"), `${BASE}/diagnostic?grades=${band}`], [I.S(domain, esOf(domain)), null]]
      : [[I.S("Lab", "Laboratorio"), `${BASE}/?grades=${band}`], [I.S("Optional check-in", "Chequeo opcional"), null]],
  );
const shell = (I, domain, band, body) =>
  html`${crumbs(I, band, domain)}<div class="dg d-${(domain || "listening").toLowerCase()}">${body}</div>`;
const head = (I, domain, band) => html`<header class="dg-head"><p class="lx-pill">${icon(DOMAIN_META[domain].icon)} ${I.T(`${domain} · Grades ${band.replace("-", "–")} · you can skip this`, `${esOf(domain)} · ${bandEs(band)} · puedes saltar esto`)}</p><h1 tabindex="-1">${I.T(`${domain} check-in`, `Chequeo de ${esLower(domain)}`)}</h1><p class="lead">${I.T("Try a few short tasks. They help you find a good place to start. This is not an official test or a language score.", "Prueba unas tareas cortas. Te ayudan a encontrar un buen lugar para empezar. Esto no es una prueba oficial ni un puntaje de lenguaje.")}</p></header>`;
const dots = (done, total) => html`<ol class="dg-dots" aria-hidden="true">${Array.from({ length: total }, (_, n) => html`<li class="${n < done ? "is-done" : ""} ${n === done ? "is-here" : ""}"></li>`)}</ol>`;

function startHTML(I, band) {
  return html`<section class="dg-intro">
    <p class="eyebrow">${I.T("Optional · about 4 minutes · private to this browser", "Opcional · unos 4 minutos · privado en este navegador")}</p>
    <h1 tabindex="-1">${I.T("Find a useful place to begin", "Encuentra un buen lugar para empezar")}</h1>
    <p class="lead">${I.T("Try a few short tasks. Then we show you what to practice. This is not a WIDA test. It does not give you a language level. You can skip this and open any activity.", "Prueba unas tareas cortas. Luego te mostramos qué practicar. Esto no es una prueba de WIDA. No te da un nivel de lenguaje. Puedes saltar esto y abrir cualquier actividad.")}</p>
    <ul class="dg-domains">${DOMAINS.map((x) => html`<li><a class="dg-domain d-${x.toLowerCase()}" href="${BASE}/diagnostic/${x}?grades=${band}"><span class="dg-domain-icon">${icon(DOMAIN_META[x].icon)}</span><strong>${I.T(x, esOf(x))}</strong><span>${items[x] ? I.T("3 short tasks", "3 tareas cortas") : I.T("1 question to think about", "1 pregunta para pensar")}</span><span class="dg-go">${I.T("Start", "Empezar")} ${icon("arrow-right")}</span></a></li>`)}</ul>
    <p class="dg-skip">${I.T("Not now?", "¿Ahora no?")} <a href="${BASE}/?grades=${band}">${I.T("Go straight to practice", "Ir directo a practicar")}</a>.</p>
  </section>`;
}

function reflectionHTML(I, d, band, session) {
  const done = session.completed;
  const prompt = d === "Speaking" ? "Explain one way a school garden could help students learn about science. Include a reason or example." : "Write a short explanation of one way a school garden could help students learn about science. Include a reason or example.";
  const body = done
    ? html`<p role="status" class="dg-saved">${icon("check")} ${I.T("We save that you did this. We do not save what you said or wrote here. To save your work, open a studio. Then ask your teacher to read or hear it.", "Guardamos que hiciste esto. No guardamos lo que dijiste o escribiste aquí. Para guardar tu trabajo, abre un estudio. Luego pide a tu docente que lo lea o lo escuche.")}</p>`
    : d === "Speaking"
      ? html`<p>${I.T("Plan your idea, then record if you choose. Recordings are temporary.", "Planea tu idea y, si quieres, grábate. Las grabaciones son temporales.")}</p><div class="dg-rec"><button class="btn" type="button" data-rec-start="diagnostic-speaking">${icon("record")} ${I.T("Record my answer", "Grabar mi respuesta")}</button><div class="rec-meter" aria-hidden="true"></div><span class="rec-time" aria-live="polite"></span><button class="btn" type="button" data-rec-stop>${icon("stop")} ${I.T("Stop recording", "Detener grabación")}</button></div><p class="fine" data-rec-error="diagnostic-speaking" hidden></p><p class="dg-reflect"><strong>${I.T("Then reflect:", "Luego reflexiona:")}</strong> ${I.T("Did you answer the question? Did you tell why? What can you add next time?", "¿Respondiste la pregunta? ¿Dijiste por qué? ¿Qué puedes añadir la próxima vez?")}</p><button class="btn btn-primary btn-domain" data-diagnostic-complete="${d}">${I.T("Save my reflection", "Guardar mi reflexión")}</button>`
      : html`<label for="diagnosticDraft">${I.T("Write your answer", "Escribe tu respuesta")}</label><textarea id="diagnosticDraft" rows="7" data-diagnostic-draft placeholder="${I.S("Write here. We do not save this writing. To save it, use the Writing Studio.", "Escribe aquí. No guardamos este texto. Para guardarlo, usa el Estudio de escritura.")}"></textarea><p class="dg-reflect"><strong>${I.T("Check:", "Revisa:")}</strong> ${I.T("Did you answer the question? Did you give a reason or an example?", "¿Respondiste la pregunta? ¿Diste una razón o un ejemplo?")}</p><button class="btn btn-primary btn-domain" data-diagnostic-complete="${d}">${I.T("Save my reflection", "Guardar mi reflexión")}</button>`;
  return shell(I, d, band, html`${head(I, d, band)}
    <section class="panel dg-card"><h2>${done ? I.T("Your check-in is saved", "Tu chequeo está guardado") : I.T("Try this question", "Prueba esta pregunta")}</h2><p class="dg-prompt">${prompt}</p>${body}</section>
    <section class="panel dg-card"><h2>${I.T("Choose your next practice", "Elige tu próxima práctica")}</h2><p>${I.T("In the studio you can plan, practice, make it better, and try again on your own.", "En el estudio puedes planear, practicar, mejorar e intentarlo otra vez por tu cuenta.")}</p><a class="btn" href="${BASE}/${activityId[d]}?grades=${band}">${I.T(`Open ${d} Studio`, `Abrir estudio: ${esOf(d)}`)} ${icon("arrow-right")}</a></section>`);
}

export async function render(ctx) {
  await ensureStylesheet("diagnostic.css");
  const I = i18nFor(ctx);
  const domain = DOMAINS.includes(ctx.route.domain) ? ctx.route.domain : "";
  const band = ctx.band;
  if (!domain) return { title: I.S("Optional check-in", "Chequeo opcional"), html: shell(I, "", band, startHTML(I, band)) };
  const saved = load();
  const session = saved[`${band}:${domain}`] || { step: 0, answers: [], started: false };
  if (domain === "Speaking" || domain === "Writing") return { title: I.S(`${domain} check-in`, `Chequeo de ${esLower(domain)}`), html: reflectionHTML(I, domain, band, session) };

  const d = domain;
  const q = items[d][session.step];
  const progress = session.answers.length;
  const awaitingContinue = Boolean(session.feedback);
  const result = progress >= 3 && !awaitingContinue;
  const firstMiss = session.answers.findIndex((a) => !a.correct);
  const targetItem = items[d][firstMiss >= 0 ? firstMiss : 0];
  const targetSkill = result ? targetItem.skill : "";
  const suggestion = result ? (focusLinks[d].includes(targetSkill) ? targetSkill : focusLinks[d][0]) : "";
  const lastItem = items[d][progress - 1];
  const evidenceText = awaitingContinue && lastItem
    ? I.T(`The source says: “${lastItem.audio || lastItem.passage}” The best choice is “${lastItem.choices[lastItem.answer]}.”`, `La fuente dice: “${lastItem.audio || lastItem.passage}” La mejor opción es “${lastItem.choices[lastItem.answer]}.”`)
    : session.feedback?.evidence;
  const answerHtml = awaitingContinue
    ? html`<section class="panel dg-card dg-feedback" aria-live="polite"><p class="eyebrow">${I.T(`Task ${progress} of 3`, `Tarea ${progress} de 3`)}</p><div class="feedback ${session.feedback.correct ? "is-right" : "is-hint"}"><h2 class="fb-title">${icon(session.feedback.correct ? "check" : "bulb")} ${session.feedback.correct ? I.T("That matches the information.", "Eso coincide con la información.") : I.T("Here is something to try.", "Aquí hay algo para probar.")}</h2><p>${session.feedback.correct ? evidenceText : session.feedback.hint}</p></div><button class="btn btn-primary btn-domain" data-diagnostic-next="${d}">${I.T("Continue", "Continuar")} ${icon("arrow-right")}</button></section>`
    : q && !result
      ? html`<section class="panel dg-card diagnostic-question"><div class="dg-step"><p class="eyebrow">${I.T(`Task ${progress + 1} of 3`, `Tarea ${progress + 1} de 3`)}</p>${dots(progress, 3)}</div><h2>${q.prompt}</h2>${d === "Listening" ? html`<button class="btn btn-domain btn-primary" type="button" data-say="${q.audio}">${icon("play")} ${I.T("Play audio", "Reproducir audio")}</button><p class="fine">${I.T("A computer voice reads this. Press Play when you are ready. You can play it again.", "Una voz de computadora lee esto. Presiona Reproducir cuando quieras. Puedes ponerlo otra vez.")}</p>` : html`<p class="reading-stimulus">${q.passage}</p>`}<fieldset class="dg-choices"><legend>${q.question}</legend>${q.choices.map((choice, i) => html`<label class="diagnostic-choice"><input type="radio" name="diagnosticAnswer" value="${i}"><span>${choice}</span></label>`)}</fieldset>${session.error ? html`<p class="feedback is-hint" role="alert">${icon("bulb")} ${I.T("Pick one answer first. Then check it.", "Primero elige una respuesta. Luego revísala.")}</p>` : ""}<button class="btn btn-primary btn-domain" data-diagnostic-answer="${d}" data-diagnostic-step="${session.step}">${I.T("Check answer", "Comprobar respuesta")}</button></section>`
      : "";
  const doneHtml = result
    ? html`<section class="panel dg-card dg-result"><img src="${ART}/complete.svg" alt="" width="480" height="360" /><div><p class="eyebrow">${I.T("Suggested starting point · not a level or score", "Punto de partida sugerido · no es un nivel ni una puntuación")}</p><h2>${I.T(`Try practice for ${suggestion.replaceAll("-", " ")}`, `Prueba practicar ${SKILL_ES[suggestion] || suggestion.replaceAll("-", " ")}`)}</h2><p>${I.T("This may be a good skill to practice. This check is short, so it is only an idea of where to start.", "Esta puede ser una buena destreza para practicar. Este chequeo es corto, así que es solo una idea de dónde empezar.")}</p><p>${targetItem.hint}</p><div class="row-actions"><a class="btn btn-primary btn-domain" href="${BASE}/${d}?grades=${band}">${I.T(`Open ${d} practice`, `Abrir práctica de ${esLower(d)}`)} ${icon("arrow-right")}</a><a class="btn" href="${BASE}/diagnostic?grades=${band}">${I.T("Check another skill", "Revisar otra destreza")}</a><button class="btn" data-diagnostic-restart="${d}">${I.T("Try these tasks again", "Repetir estas tareas")}</button></div></div></section>`
    : "";
  return { title: I.S(`${d} check-in`, `Chequeo de ${esLower(d)}`), html: shell(I, d, band, html`${head(I, d, band)}${answerHtml}${doneHtml}`) };
}

export function onClick(e, ctx) {
  const button = e.target.closest("[data-diagnostic-answer], [data-diagnostic-complete], [data-diagnostic-restart], [data-diagnostic-next]");
  if (!button) return false;
  const domain = button.dataset.diagnosticAnswer || button.dataset.diagnosticComplete || button.dataset.diagnosticRestart || button.dataset.diagnosticNext;
  const saved = load();
  const key = `${ctx.band}:${domain}`;
  if (button.hasAttribute("data-diagnostic-restart")) saved[key] = { step: 0, answers: [], started: true };
  else if (button.hasAttribute("data-diagnostic-complete")) saved[key] = { step: 0, answers: [], completed: true, mode: domain === "Speaking" ? "reflection-recording-optional" : "reflection-writing" };
  else if (button.hasAttribute("data-diagnostic-next")) { const record = saved[key]; if (record) delete record.feedback; }
  else {
    const checked = document.querySelector('input[name="diagnosticAnswer"]:checked');
    if (!checked) { const record = saved[key] || { step: 0, answers: [], started: true }; record.error = "Choose one response before checking."; saved[key] = record; storage.set(KEY, JSON.stringify(saved)); ctx.rerender(); return true; }
    const step = Number(button.dataset.diagnosticStep);
    const item = items[domain][step];
    const record = saved[key] || { step: 0, answers: [], started: true };
    delete record.error;
    const correct = Number(checked.value) === item.answer;
    record.answers.push({ skill: item.skill, correct, condition: "independent", at: new Date().toISOString() });
    record.step = step + 1;
    record.feedback = { correct, evidence: `The source says: “${item.audio || item.passage}” The best choice is “${item.choices[item.answer]}.”`, hint: item.hint };
    saved[key] = record;
  }
  storage.set(KEY, JSON.stringify(saved));
  ctx.rerender();
  return true;
}

