// Pages that sit one step outside the council mission: the teacher debrief, a projector plan and a family prompt.
// All three read the same mission content as the learner's page, so their figures and wording cannot drift from it.

import { BASE, html, icon } from "../util.js";
import { HEAT_COUNCIL } from "./loop-heat-council.js";
import { letterHTML, mapHTML, replyHTML } from "./loop-parts.js";
import { listen, newPlay } from "./loop-engine.js";

export const PAGES = ["debrief", "projector", "family"];
const SPEC = HEAT_COUNCIL;
const pair = (I, t) => I.T(t.en, t.es);

// Two first messages a class can compare. Both pass the structured check and both can be defended.
const message = (patch) => ({ ...newPlay(SPEC).now, ...patch });
export const DEBRIEF_PLANS = [
  { title: ["Plan A: open doors first", "Plan A: primero abrir puertas"], msg: message({ plan: { centers: 4, rides: 1, roofs: 3, trees: 2 }, claim: "now", fact: "a-calls", reason: "r-wait", listener: "patel" }) },
  { title: ["Plan B: a way there first", "Plan B: primero cómo llegar"], msg: message({ plan: { centers: 2, rides: 3, roofs: 0, trees: 5 }, claim: "reach", fact: "a-reach", reason: "r-walk", listener: "patel" }) },
];

const head = (I, mission, title, lead) => html`<header class="lp-head">
  <p class="lp-kicker">${pair(I, mission.title)} · ${I.T(`Version ${SPEC.revision}`, `Versión ${SPEC.revision}`)}</p>
  <h1 tabindex="-1">${title}</h1>
  <p>${lead}</p>
</header>`;

const foot = (I, mission, page) => {
  const to = (tab) => `${BASE}/future-language/council/${mission.id}?grades=6-8${tab ? `&tab=${tab}` : ""}`;
  const names = { debrief: ["Teacher page", "Página docente"], projector: ["Projector plan", "Plan para proyectar"], family: ["Family page", "Página para familias"] };
  return html`<nav class="lp-foot no-print" aria-label="${I.S("Pages for this mission", "Páginas de esta misión")}">
    <a class="lp-primary" href="${to("")}">${I.T("Open the mission", "Abrir la misión")}</a>
    ${PAGES.filter((p) => p !== page).map((p) => html`<a class="lp-secondary" href="${to(p)}">${I.T(...names[p])}</a>`)}
    <button type="button" class="lp-secondary" data-lp-print>${icon("print")} ${I.T("Print", "Imprimir")}</button>
  </nav>`;
};

const draftNote = (I) =>
  I.mode === "en" ? "" : html`<p class="lp-note">${I.T("The Spanish is a draft. A native speaker has not reviewed it yet.", "El español es un borrador. Todavía no lo ha revisado una persona hablante nativa.")}</p>`;

function debriefHTML(I, mission) {
  return html`${head(I, mission, I.T("Compare two plans you can defend", "Comparen dos planes que se pueden defender"), I.T("Use this after students send their second brief. There is no answer key, because the mission has none.", "Úselo después de que los estudiantes envíen su segundo informe. No hay clave de respuestas porque la misión no tiene una."))}
    <section class="lp-doc">
      <h2>${I.T("Two first messages", "Dos primeros mensajes")}</h2>
      <p class="lp-note">${I.T("These are written examples, not student work.", "Son ejemplos escritos, no trabajos de estudiantes.")}</p>
      <div class="lp-two is-plans">
        ${DEBRIEF_PLANS.map(({ title, msg }, i) => {
          const res = listen(SPEC, msg);
          return html`<div>${letterHTML(I, SPEC, msg, { title: I.T(...title) })}${mapHTML(I, SPEC, msg, { id: `plan${i}` })}${replyHTML(I, SPEC, msg, res, { heading: `lpPlan${i}` })}</div>`;
        })}
      </div>
    </section>
    <section class="lp-doc">
      <h2>${I.T("Ask the class", "Preguntas para la clase")}</h2>
      <ol>
        <li>${I.T("Which choice changed what Dr. Patel asked? Point to it on the map.", "¿Qué decisión cambió la pregunta de la Dra. Patel? Señálela en el mapa.")}</li>
        <li>${I.T("What does each plan protect, and who waits?", "¿Qué protege cada plan y quién espera?")}</li>
        <li>${I.T("The new map arrives. How could the writer of each plan revise it? How could they defend it?", "Llega el mapa nuevo. ¿Cómo podría revisar cada plan quien lo escribió? ¿Cómo podría defenderlo?")}</li>
        <li>${I.T("Where else have you had to explain a choice to someone who cared about something different?", "¿En qué otra situación han tenido que explicar una decisión a alguien a quien le importaba otra cosa?")}</li>
      </ol>
      <h2>${I.T("Listen for", "Escuche si")}</h2>
      <ul>
        <li>${I.T("The student names the choice that changed the outcome.", "El estudiante nombra la decisión que cambió el resultado.")}</li>
        <li>${I.T("The student connects one piece of evidence to the change, or to the reason for keeping the plan.", "El estudiante conecta un dato con el cambio o con la razón para mantener el plan.")}</li>
        <li>${I.T("The student says what the plan gives up.", "El estudiante dice a qué renuncia el plan.")}</li>
      </ul>
      <p>${I.T("Accept any language, gesture, drawing or partner talk that shows the reasoning. The page gives no score, and these notes are not a measure of English proficiency.", "Acepte cualquier idioma, gesto, dibujo o conversación en pareja que muestre el razonamiento. La página no da puntaje y estas notas no miden el nivel de inglés.")}</p>
    </section>
    <section class="lp-doc">
      <h2>${I.T("How the page decides", "Cómo decide la página")}</h2>
      <p>${I.T("Replies come from the budget units, the point, the evidence and the reason a student selects. Students' own words are saved with the brief for you to read. The page never checks them.", "Las respuestas dependen de las unidades, la idea, el dato y la razón que elige el estudiante. Sus propias palabras se guardan con el informe para que usted las lea. La página nunca las revisa.")}</p>
      <p><strong>WIDA:</strong> ${mission.widaStandard}. ${pair(I, mission.languageObjective)}</p>
      <p>${I.T("Port Linden and every figure in the mission are fictional teaching data.", "Port Linden y todas las cifras de la misión son datos ficticios para aprender.")}</p>
    </section>`;
}

function projectorHTML(I, mission) {
  const slides = [
    [["3 min", "Look", "Miren"], pair(I, SPEC.resident.says), I.T("What does she already have? What is missing?", "¿Qué tiene ya? ¿Qué falta?")],
    [["5 min", "Take a side", "Elijan"], I.T("You have 10 units of $200,000. Cooling sites, shuttles, cool roofs or shade trees.", "Tienen 10 unidades de $200,000. Centros frescos, autobuses, techos frescos o árboles."), I.T("Show with your fingers how many units go to each. Tell a partner why.", "Muestren con los dedos cuántas unidades van a cada cosa. Díganle a su pareja por qué.")],
    [["5 min", "Send it", "Envíenlo"], I.T("Enter one pair's plan in the mission. Read the reply together.", "Escriban el plan de una pareja en la misión. Lean juntos la respuesta."), I.T("Which of our choices made Dr. Patel ask that?", "¿Cuál de nuestras decisiones hizo que la Dra. Patel preguntara eso?")],
    [["7 min", "New map", "Mapa nuevo"], pair(I, SPEC.update), I.T("Revise or defend? Stand on one side of the room, then find someone across from you.", "¿Revisar o defender? Vayan a un lado del salón y hablen con alguien del otro lado.")],
    [["3 min", "Name it", "Díganlo"], pair(I, SPEC.reflect), I.T("The evidence that changed my mind was... / I kept my plan because...", "El dato que me hizo cambiar fue... / Mantuve mi plan porque...")],
  ];
  return html`${head(I, mission, I.T("Project this: a 23-minute class discussion", "Para proyectar: una conversación de 23 minutos"), I.T("One screen per step. Scroll down to move on.", "Una pantalla por paso. Baje para continuar."))}
    ${slides.map(
      ([[time, en, es], body, ask], i) => html`<section class="lp-slide" aria-labelledby="lpSlide${i}">
        <p class="lp-slide-n">${i + 1} / ${slides.length} · ${time}</p>
        <h2 id="lpSlide${i}">${I.T(en, es)}</h2>
        <p class="lp-slide-body">${body}</p>
        ${i === 0 ? mapHTML(I, SPEC, newPlay(SPEC).now, { id: "slide", list: false }) : ""}
        ${i === 3 ? mapHTML(I, SPEC, newPlay(SPEC).now, { id: "slide2", list: false, equity: true }) : ""}
        <p class="lp-slide-ask">${ask}</p>
      </section>`,
    )}`;
}

function familyHTML(I, mission) {
  return html`${head(I, mission, I.T("Talk about it at home: 5 minutes", "Conversen en casa: 5 minutos"), I.T("Use any language you like. You do not need a device after you read this.", "Usen el idioma que prefieran. Después de leer esto no necesitan ningún aparato."))}
    ${draftNote(I)}
    <section class="lp-doc lp-family">
      <ol>
        <li><strong>${I.T("1 minute. Tell the story.", "1 minuto. Cuenten la historia.")}</strong> ${I.T("A city has money to help people stay safe in the heat. An older neighbor cannot walk to the cool library. Your child helped decide what to pay for.", "Una ciudad tiene dinero para proteger a la gente del calor. Una vecina mayor no puede caminar hasta la biblioteca fresca. Su hijo o hija ayudó a decidir qué pagar.")}</li>
        <li><strong>${I.T("2 minutes. Ask.", "2 minutos. Pregunten.")}</strong> ${I.T("What did you pay for first? What did the new map show you? Did you change your plan or keep it?", "¿Qué pagaste primero? ¿Qué te mostró el mapa nuevo? ¿Cambiaste tu plan o lo mantuviste?")}</li>
        <li><strong>${I.T("2 minutes. Share your own.", "2 minutos. Compartan lo suyo.")}</strong> ${I.T("How did people stay cool where you grew up? Who checked on the neighbors?", "¿Cómo se refrescaba la gente donde usted creció? ¿Quién cuidaba a los vecinos?")}</li>
      </ol>
      <p>${I.T("There is no right answer to find. Ask for the reason, and listen to all of it.", "No hay que encontrar una respuesta correcta. Pidan la razón y escúchenla completa.")}</p>
      <p class="lp-note">${I.T("The city and its numbers are made up for learning. In a real heat wave, check on neighbors and follow your city's alerts.", "La ciudad y sus números son inventados para aprender. En una ola de calor real, visiten a sus vecinos y sigan los avisos de su ciudad.")}</p>
    </section>`;
}

export const councilPageHTML = (I, mission, page) => html`<article class="lp-mission is-page is-${page}">
  ${{ debrief: debriefHTML, projector: projectorHTML, family: familyHTML }[page](I, mission)}
  ${page === "family" ? "" : draftNote(I)}
  ${foot(I, mission, page)}
</article>`;
