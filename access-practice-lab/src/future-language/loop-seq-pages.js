// Teacher, projector and family pages for the Robot Repair Lab and the garden mission. They read the same spec as the
// learner's page, so the wording and the runs cannot drift from it. Two written example messages stand in for student work.
// Spanish is a draft and needs review by a native speaker.
// biome-ignore-all format: one line per text pair keeps the English and the Spanish side by side.

import { BAND_INFO } from "../bands.js";
import { BASE, html, icon } from "../util.js";
import { listen, newPlay, runSteps } from "./loop-engine.js";
import { GARDEN } from "./loop-garden.js";
import { ROBOT_LAB } from "./loop-robot.js";
import { runTableHTML, seqLetterHTML } from "./loop-seq-parts.js";
import { gardenSVG, robotSVG } from "./loop-seq-scenes.js";

export const SEQ_PAGES = ["debrief", "projector", "family"];
const pair = (I, t) => I.T(t.en, t.es);
const msg = (spec, patch) => ({ ...newPlay(spec).now, ...patch });

// Two first messages a class can compare. Both pass the structured check; they lead to different runs.
const ROBOT_EXAMPLES = [
  {
    title: ["Example A: clean it, then try a can", "Ejemplo A: limpiar y luego probar"],
    msg: msg(ROBOT_LAB, {
      steps: ["wipe", "test"],
      claim: "mud",
      fact: "f-mud",
      reason: "r-only",
      listener: "okafor",
    }),
  },
  {
    title: [
      "Example B: check it, then a new battery",
      "Ejemplo B: revisarlo y luego una batería nueva",
    ],
    msg: msg(ROBOT_LAB, {
      steps: ["check", "battery"],
      claim: "grip",
      fact: "f-grip",
      reason: "r-feel",
      listener: "okafor",
    }),
  },
];
const GARDEN_EXAMPLES = [
  {
    title: ["Example A: sun and a ramp", "Ejemplo A: sol y una rampa"],
    msg: msg(GARDEN, {
      claim: "c-sun",
      fact: "f-sun",
      plan: { grass: 0, steps: 0, ramp: 1 },
      listener: "pepita",
    }),
  },
  {
    title: ["Example B: sun and steps", "Ejemplo B: sol y escalones"],
    msg: msg(GARDEN, {
      claim: "c-sun",
      fact: "f-sun",
      plan: { grass: 0, steps: 1, ramp: 0 },
      listener: "pepita",
    }),
  },
];

const KIND = {
  robot: {
    spec: ROBOT_LAB,
    grades: "3–5",
    examples: ROBOT_EXAMPLES,
    scene: (m, I, id) =>
      robotSVG(runSteps(ROBOT_LAB, m.steps).end, {
        id,
        alt: I.S("Bolt after these steps.", "Bolt después de estos pasos."),
      }),
    run: (I, m, id) => runTableHTML(I, ROBOT_LAB, m.steps, { id }),
    lead: [
      "Use this after students send their second brief. There is no answer key. Two different step lists make Bolt do two different things.",
      "Úselo después de que los estudiantes envíen su segundo informe. No hay clave de respuestas. Dos listas de pasos distintas hacen que Bolt haga cosas distintas.",
    ],
    ask: [
      [
        "Which step made Bolt hold the can, or drop it? Point to the row in the table.",
        "¿Qué paso hizo que Bolt sostuviera la lata o la dejara caer? Señale la fila de la tabla.",
      ],
      [
        "Why did 'check it' send Bolt to the battery? What would a particular action say?",
        "¿Por qué 'revisarlo' mandó a Bolt a la batería? ¿Qué diría una acción concreta?",
      ],
      [
        "Does the order matter? Swap two steps and say what changes.",
        "¿Importa el orden? Cambien dos pasos y digan qué cambia.",
      ],
      [
        "Which reading was the same in both readouts? Why can it not show what went wrong?",
        "¿Qué lectura fue igual en los dos informes? ¿Por qué no puede mostrar qué falló?",
      ],
    ],
    listen: [
      "The student names a part and an action, not only 'fix it'.",
      "The student connects one reading to one step.",
      "The student says what the order of steps changes.",
    ],
    listenEs: [
      "El estudiante nombra una parte y una acción, no solo 'arréglalo'.",
      "El estudiante conecta una lectura con un paso.",
      "El estudiante dice qué cambia el orden de los pasos.",
    ],
    how: [
      "Bolt's reactions come from the steps, their order, the point, the evidence and the reason a student selects. Students' own words are saved with the brief for you to read. The page never checks them.",
      "Las reacciones de Bolt dependen de los pasos, su orden, la idea, el dato y la razón que elige el estudiante. Sus propias palabras se guardan con el informe para que usted las lea. La página nunca las revisa.",
    ],
    fiction: [
      "Bolt and every reading are made-up teaching data.",
      "Bolt y todas las lecturas son datos inventados para aprender.",
    ],
    talk: [
      ["3 min", "Read", "Lean"],
      ["5 min", "Order the steps", "Ordenen los pasos"],
      ["5 min", "Watch the run", "Miren la ejecución"],
      ["7 min", "Replace 'check it'", "Cambien 'revisarlo'"],
      ["3 min", "Name it", "Díganlo"],
    ],
    story: [
      "A robot at school keeps dropping cans. Your child gave it a list of steps and watched what the robot really did.",
      "Un robot de la escuela deja caer latas. Su hijo o hija le dio una lista de pasos y vio lo que el robot hizo de verdad.",
    ],
    q: [
      "Which step did you pick first? What did Bolt do? Did you change a step, and what changed?",
      "¿Qué paso elegiste primero? ¿Qué hizo Bolt? ¿Cambiaste un paso y qué cambió?",
    ],
    share: [
      "Tell your child about a time an instruction was too vague, like 'check it'. What would have made it clear?",
      "Cuéntele a su hijo o hija de una vez que una instrucción fue muy vaga, como 'revísalo'. ¿Qué la habría aclarado?",
    ],
    band: "3-5",
    system: "simulations",
    id: "fs35-robot-lab",
    title: ["Robot Repair Lab", "Laboratorio de Reparación de Robots"],
  },
  garden: {
    spec: GARDEN,
    grades: "K–1",
    examples: GARDEN_EXAMPLES,
    scene: (m, I, id) =>
      gardenSVG(
        {
          sunny: true,
          way: m.plan.ramp ? "ramp" : m.plan.steps ? "steps" : "grass",
          visitor: "mateo",
          rolls: Boolean(m.plan.ramp),
        },
        { id, alt: I.S("The garden when Mateo comes.", "El jardín cuando llega Mateo.") },
      ),
    run: () => "",
    lead: [
      "Use this after children finish both messages. There is no answer key. Two different messages make the garden do two different things.",
      "Úselo después de que los niños terminen los dos mensajes. No hay clave de respuestas. Dos mensajes distintos hacen que el jardín haga cosas distintas.",
    ],
    ask: [
      [
        "Which picture told Pepita where to plant the seed?",
        "¿Qué dibujo le dijo a Pepita dónde plantar la semilla?",
      ],
      [
        "What happened to Mateo when the way in was steps? What happened with a ramp?",
        "¿Qué le pasó a Mateo cuando el camino eran escalones? ¿Y con una rampa?",
      ],
      [
        "What did you add to your second message that the first one did not have?",
        "¿Qué agregaste al segundo mensaje que no tenía el primero?",
      ],
    ],
    listen: [
      "The child names the sun or the ramp, in any language, or points to it.",
      "The child links the picture to what the character did.",
    ],
    listenEs: [
      "El niño nombra el sol o la rampa, en cualquier idioma, o la señala.",
      "El niño relaciona el dibujo con lo que hizo el personaje.",
    ],
    how: [
      "The characters answer from the pictures a child picks. No typing and no microphone are needed. A recording is optional and stays on the device. Nothing is scored.",
      "Los personajes responden según los dibujos que elige el niño. No hace falta escribir ni usar micrófono. Grabarse es opcional y se queda en el dispositivo. Nada se califica.",
    ],
    fiction: [
      "The garden and its friends are made up for learning.",
      "El jardín y sus amigos son inventados para aprender.",
    ],
    talk: [
      ["2 min", "Listen", "Escuchen"],
      ["3 min", "Pick pictures", "Elijan dibujos"],
      ["3 min", "Watch the garden", "Miren el jardín"],
      ["3 min", "Help Mateo", "Ayuden a Mateo"],
      ["2 min", "Tell a partner", "Cuéntenle a su pareja"],
    ],
    story: [
      "A seed needs sun. A friend in a wheelchair needs a ramp. Your child picked pictures and the garden did what the pictures said.",
      "Una semilla necesita sol. Un amigo en silla de ruedas necesita una rampa. Su hijo o hija eligió dibujos y el jardín hizo lo que decían.",
    ],
    q: [
      "Where did the seed go? Who could get to the garden? What did you add for Mateo?",
      "¿Adónde fue la semilla? ¿Quién pudo llegar al jardín? ¿Qué agregaste para Mateo?",
    ],
    share: [
      "Where have you seen a ramp? Who uses it? Say it in any language you like.",
      "¿Dónde han visto una rampa? ¿Quién la usa? Díganlo en el idioma que prefieran.",
    ],
    band: "K",
    system: "worlds",
    id: "wk-sunny-garden",
    title: ["Garden mission", "Misión del jardín"],
  },
};
export const kindOf = (mission) => (mission.id === "fs35-robot-lab" ? "robot" : "garden");

const head = (I, k, mission, title, lead) =>
  html`<header class="lp-head">
    <p class="lp-kicker">
      ${pair(I, mission.title)} · ${I.T(`Version ${k.spec.revision}`, `Versión ${k.spec.revision}`)}
    </p>
    <h1 tabindex="-1">${title}</h1>
    <p>${lead}</p>
  </header>`;

const draftNote = (I) =>
  I.mode === "en"
    ? ""
    : html`<p class="lp-note">
        ${I.T("The Spanish is a draft. A native speaker has not reviewed it yet.", "El español es un borrador. Todavía no lo ha revisado una persona hablante nativa.")}
      </p>`;

/** Links between the mission and its pages. The mission keeps its own address. */
export function seqLinks(I, mission, current = "") {
  const base = (tab) => `${BASE}/future-language/${mission.system}/${mission.id}?grades=${BAND_INFO[mission.gradeBand].picker}${tab ? `&tab=${tab}` : ""}`;
  const names = {
    "": ["Open the mission", "Abrir la misión"],
    debrief: ["Teacher page", "Página docente"],
    projector: ["Projector plan", "Plan para proyectar"],
    family: ["Family page", "Página para familias"],
  };
  return html`${["", ...SEQ_PAGES].filter((p) => p !== current).map((p) => html`<a href="${base(p)}">${I.T(...names[p])}</a> `)}`;
}

function debrief(I, k, mission) {
  return html`${head(I, k, mission, I.T("Compare two messages that both work", "Comparen dos mensajes que sirven"), pair(I, { en: k.lead[0], es: k.lead[1] }))}
    <section class="lp-doc">
      <h2>${I.T("Two first messages", "Dos primeros mensajes")}</h2>
      <p class="lp-note">
        ${I.T("These are written examples, not student work.", "Son ejemplos escritos, no trabajos de estudiantes.")}
      </p>
      <div class="lp-two is-plans">
        ${k.examples.map(({ title, msg: m }, i) => {
          const res = listen(k.spec, m);
          return html`<div>
            <h3>${I.T(...title)}</h3>
            ${k.scene(m, I, `ex${i}`)}${k.run(I, m, `exrun${i}`)}${seqLetterHTML(I, k.spec, m)}
            <p class="lp-say">${pair(I, res.heard)} ${pair(I, res.ask)}</p>
          </div>`;
        })}
      </div>
    </section>
    <section class="lp-doc">
      <h2>${I.T("Ask the class", "Preguntas para la clase")}</h2>
      <ol>
        ${k.ask.map(([en, es]) => html`<li>${I.T(en, es)}</li>`)}
      </ol>
      <h2>${I.T("Listen for", "Escuche si")}</h2>
      <ul>
        ${k.listen.map((en, i) => html`<li>${I.T(en, k.listenEs[i])}</li>`)}
      </ul>
      <p>
        ${I.T("Accept any language, gesture, drawing or partner talk that shows the reasoning. The page gives no score, and these notes are not a measure of English proficiency.", "Acepte cualquier idioma, gesto, dibujo o conversación en pareja que muestre el razonamiento. La página no da puntaje y estas notas no miden el nivel de inglés.")}
      </p>
    </section>
    <section class="lp-doc">
      <h2>${I.T("How the page decides", "Cómo decide la página")}</h2>
      <p>${I.T(...k.how)}</p>
      <p>${I.T(...k.fiction)}</p>
    </section>`;
}

function projector(I, k, mission) {
  const prompts = k.talk.map(([time, en, es], i) => [[time, en, es], k.ask[i % k.ask.length]]);
  return html`${head(I, k, mission, I.T("Project this: a class discussion", "Para proyectar: una conversación de clase"), I.T("One screen per step. Scroll down to move on.", "Una pantalla por paso. Baje para continuar."))}
  ${prompts.map(
    ([[time, en, es], ask], i) =>
      html`<section class="lp-slide" aria-labelledby="lpSlide${i}">
        <p class="lp-slide-n">${i + 1} / ${prompts.length} · ${time}</p>
        <h2 id="lpSlide${i}">${I.T(en, es)}</h2>
        ${i === 0 ? html`<p class="lp-slide-body">${pair(I, k.spec.scene)}</p>` : ""}${i === 2 ? k.scene(k.examples[0].msg, I, "slideScene") : ""}
        <p class="lp-slide-ask">${I.T(...ask)}</p>
      </section>`,
  )}`;
}

function family(I, k, mission) {
  return html`${head(I, k, mission, I.T("Talk about it at home: 5 minutes", "Conversen en casa: 5 minutos"), I.T("Use any language you like. You do not need a device after you read this.", "Usen el idioma que prefieran. Después de leer esto no necesitan ningún aparato."))}
    ${draftNote(I)}
    <section class="lp-doc lp-family">
      <ol>
        <li>
          <strong>${I.T("1 minute. Tell the story.", "1 minuto. Cuenten la historia.")}</strong>
          ${I.T(...k.story)}
        </li>
        <li><strong>${I.T("2 minutes. Ask.", "2 minutos. Pregunten.")}</strong> ${I.T(...k.q)}</li>
        <li>
          <strong>${I.T("2 minutes. Share your own.", "2 minutos. Compartan lo suyo.")}</strong>
          ${I.T(...k.share)}
        </li>
      </ol>
      <p>
        ${I.T("There is no right answer to find. Ask for the reason, and listen to all of it.", "No hay que encontrar una respuesta correcta. Pidan la razón y escúchenla completa.")}
      </p>
      <p class="lp-note">${I.T(...k.fiction)}</p>
    </section>`;
}

export const seqPageHTML = (I, mission, page) => {
  const k = KIND[kindOf(mission)];
  return html`<article class="lp-mission is-page is-${page}">
    ${{ debrief, projector, family }[page](I, k, mission)}${page === "family" ? "" : draftNote(I)}
    <nav
      class="lp-foot no-print"
      aria-label="${I.S("Pages for this mission", "Páginas de esta misión")}"
    >
      ${seqLinks(I, mission, page)}<button type="button" class="lp-secondary" data-lp-print>
        ${icon("print")} ${I.T("Print", "Imprimir")}
      </button>
    </nav>
  </article>`;
};
