// Future Language Lab: the front page (one mission to start, four doors) and the missions list behind the first door.

import { BAND_INFO } from "../bands.js";
import { doorById, doorHeadHTML, doorsHTML, guideRowsHTML, placesHTML, playSectionHTML, practiceSectionHTML } from "./hub-top.js";
import { html, icon, BASE, raw } from "../util.js";
import { cardArtSVG } from "./card-art.js";
import { DOMAINS, domainCounts, missionDomainIds, missionDomains } from "./domains.js";
import { immersionLayers } from "./immersion.js";
import { ALL_MISSIONS, missionById, missionsForBand, systemMeta } from "./catalog.js";
import { comebackCardHTML, dueWords, loadComeback } from "./comeback.js";
import { labProgress } from "./engine-progress.js";
import { missionMinutes } from "./mission-time.js";
import { renderWorldSVG } from "./worlds-render.js";
import { BAND_PROFILE, GRADE_BANDS } from "./schema.js";
import { isFinished } from "./state.js";

const EXHIBITS = [
  {
    id: "many-ways",
    icon: "language",
    en: [
      "One idea, many ways in",
      "Students meet a shared idea through worlds, simulations, audio, models, and text—then choose how to communicate understanding.",
    ],
    es: [
      "Una idea, muchas formas de entrar",
      "Los estudiantes conocen una idea con mundos, simulaciones, audio y texto.",
    ],
  },
  {
    id: "right-support",
    icon: "growth",
    en: [
      "Support that fades with growth",
      "Sentence frames, bilingual bridges, and cues adjust automatically as students demonstrate independence.",
    ],
    es: [
      "Apoyos que evolucionan",
      "Los marcos, puentes bilingües y pistas se ajustan a medida que crece la independencia.",
    ],
  },
  {
    id: "real-audience",
    icon: "families",
    en: [
      "Language that changes the world",
      "When students explain, clarify, or argue, the environment, simulation, or character responds to their meaning.",
    ],
    es: [
      "Lenguaje que transforma el mundo",
      "Al explicar, aclarar o argumentar, el entorno y los personajes responden al significado.",
    ],
  },
  {
    id: "learner-authorship",
    icon: "writing",
    en: [
      "Revision and independent transfer",
      "Every mission pairs dual-axis feedback (content + language) with revision and an unfamiliar transfer scenario.",
    ],
    es: [
      "Revisión y transferencia independiente",
      "Cada misión combina retroalimentación de contenido y lenguaje con revisión y transferencia.",
    ],
  },
];

export function bandPickerHTML(I, band) {
  return html`<nav
    class="fl-band-bar"
    aria-label="${I.S("Choose grade band", "Elige el grupo de grados")}"
  >
    <span class="fl-band-label">${I.T("Grade band:", "Grados:")}</span>
    <div class="fl-band-pills">
      ${GRADE_BANDS.map((b) => {
        const info = BAND_PROFILE[b];
        const picker = BAND_INFO[b]?.picker || b;
        const active = b === band;
        return html`<a
          class="fl-band-pill${active ? " is-active" : ""}"
          href="${BASE}/future-language?grades=${picker}"
          data-fl-band="${b}"
          aria-current="${active ? "page" : "false"}"
          >${I.T(info.labelEn, info.labelEs)}</a
        >`;
      })}
    </div>
  </nav>`;
}

// Plain words for the four Key Language Uses: what a student DOES in the mission.
export const VERBS = Object.freeze({
  Explain: { icon: "bulb", en: "Explain how or why", es: "Explicar cómo o por qué" },
  Inform: { icon: "words", en: "Teach or give directions", es: "Enseñar o dar instrucciones" },
  Argue: { icon: "conversation", en: "Convince someone", es: "Convencer a alguien" },
  Narrate: { icon: "writing", en: "Tell a story", es: "Contar una historia" },
});
const VERB_ORDER = ["Explain", "Inform", "Argue", "Narrate"];
// How many cards show before "Show all": a short first screen instead of the whole catalogue.
const FIRST_CARDS = 6;

export function missionStatus(state, mission) {
  if (state.evidence.some((e) => e.missionId === mission.id && isFinished(e))) return "done";
  if (state.activeDrafts[mission.id]?.draft) return "started";
  return "new";
}

// These openings introduce a real decision from the mission without giving away its answer.
const COVERS = {
  K: [
    "wk-sunny-garden",
    "Where should Pepita plant her seed?",
    "¿Dónde debería plantar Pepita su semilla?",
    "Find a spot where the seed can grow. Tell a friend how to get there.",
    "Busca un lugar donde pueda crecer la semilla. Dile a un amigo cómo llegar.",
  ],
  1: [
    "s1-sun-water-lab",
    "Can you help a sunflower grow?",
    "¿Puedes ayudar a crecer a un girasol?",
    "Try giving the plant more water or more sunlight. Tell your partner what changed.",
    "Prueba con más agua o más luz del sol. Cuéntale a tu pareja qué cambió.",
  ],
  "2-3": [
    "s23-shade-playground",
    "The playground is too hot for recess.",
    "El patio está demasiado caliente para el recreo.",
    "Try shade trees and light-colored paint. Which change cools the ground? Explain how you know.",
    "Prueba con árboles que den sombra y pintura clara. ¿Qué cambio enfría el suelo? Explica cómo lo sabes.",
  ],
  "3-5": [
    "fs35-robot-lab",
    "Why does Bolt keep dropping the cans?",
    "¿Por qué se le caen las latas a Bolt?",
    "Bolt can see each can. He can roll right up to it. Read his sensors and tell the engineer what to fix.",
    "Bolt ve cada lata y puede acercarse a ella. Lee los datos de sus sensores y dile a la ingeniera qué debe reparar.",
  ],
  "6-8": [
    "c68-heat-action-council",
    "Who gets cool air first?",
    "¿Quién recibe primero un lugar fresco?",
    "The city has $2 million for summer heat. Recommend a plan, hear what it misses, then change it or defend it.",
    "La ciudad tiene $2 millones para el calor del verano. Recomienda un plan, escucha qué le falta y luego cámbialo o defiéndelo.",
  ],
};

const QUICK_HREF = `${BASE}/future-language/quick`;

/** The front page's one action: the mission to start, or the one already under way. */
export function missionCoverHTML(I, band, state) {
  const bandMissions = missionsForBand(band);
  const [id, questionEn, questionEs, briefEn, briefEs] = COVERS[band] || COVERS["3-5"];
  const active = bandMissions.find(
    (m) => m.id === state.activeMissionId && missionStatus(state, m) === "started",
  );
  const suggested = bandMissions.find((m) => m.id === id);
  const mission =
    active ||
    (suggested && missionStatus(state, suggested) === "new"
      ? suggested
      : bandMissions.find((m) => missionStatus(state, m) !== "done")) ||
    suggested;
  if (!mission) return "";
  const useBrief = mission === suggested && !active;
  const verb = VERBS[mission.keyLanguageUse];
  const art = ["garden", "ocean", "city", "lunar"].includes(mission.sceneId)
    ? renderWorldSVG(mission.sceneId)
    : cardArtSVG(mission);
  return html`<header class="fl-mission-cover" aria-labelledby="flCoverQuestion">
    ${raw(immersionLayers(mission, "cover"))}
    <span class="fl-cover-glow fl-amb" aria-hidden="true"
      ><span></span><span></span><span></span><span></span
    ></span>
    <div class="fl-cover-top">
      <p>${icon("worlds")} ${I.T("Future Language Lab", "Laboratorio de Lenguaje del Futuro")}</p>
    </div>
    <div class="fl-cover-body">
      <div class="fl-cover-copy">
        <p class="fl-cover-verb">${icon(verb.icon)} ${I.T(verb.en, verb.es)}</p>
        <h1 id="flCoverQuestion" tabindex="-1">
          ${useBrief ? I.T(questionEn, questionEs) : I.T(mission.title.en, mission.title.es)}
        </h1>
        <p class="fl-cover-brief">
          ${useBrief ? I.T(briefEn, briefEs) : I.T(mission.intro.en, mission.intro.es)}
        </p>
        <button class="fl-cover-launch" type="button" data-fl-open="${mission.id}">
          ${active ? I.T("Continue my mission", "Continuar mi misión") : I.T("Start your mission", "Empieza tu misión")}
          ${icon("arrow-right")}
        </button>
        <p class="fl-cover-quick"><a href="${QUICK_HREF}" data-fl-quick>${band === "3-5" || band === "6-8" ? I.T("Short on time? Try a 90-second mission", "¿Poco tiempo? Prueba una misión de 90 segundos") : I.T("Grade 3 and up: try a 90-second mission", "Desde 3.º grado: prueba una misión de 90 segundos")}</a></p>
      </div>
      <figure class="fl-cover-scene">
        <div class="fl-cover-picture" aria-hidden="true">${art}</div>
        <figcaption>
          ${icon(systemMeta(mission.system).icon)} ${I.T(mission.title.en, mission.title.es)}
        </figcaption>
      </figure>
    </div>
  </header>`;
}

// A student-facing invitation for each mission. The fuller objective stays in the mission and teacher table.
const CARD_INVITES = {
  "wk-sunny-garden": [
    "Where can a little seed get sun? Show a friend the way.",
    "¿Dónde le dará el sol a una semilla? Muéstrale el camino a un amigo.",
  ],
  "sk-water-sun-plant": [
    "What helps a sprout grow tall? Try it and tell a friend.",
    "¿Qué ayuda a un brote a crecer? Haz la prueba y cuéntaselo a un amigo.",
  ],
  "ek-lost-teddy": [
    "Bear lost his hat. What does it look like, and where should he look?",
    "Oso perdió su gorro. ¿Cómo es y dónde debe buscarlo?",
  ],
  "vk-hello-school": [
    "Where do you like to play or learn? Tell a new friend.",
    "¿Dónde te gusta jugar o aprender? Cuéntaselo a un nuevo amigo.",
  ],
  "dk-sunny-picnic": [
    "It starts to rain at the picnic. What happens next?",
    "Empieza a llover en el pícnic. ¿Qué pasa después?",
  ],
  "ck-class-pet": [
    "Which corner would help your class? Tell us why.",
    "¿Qué rincón le serviría a tu clase? Cuéntanos por qué.",
  ],
  "w1-school-garden": [
    "Pick a spot for the vegetable box. Can everyone reach it?",
    "Elige un lugar para el huerto. ¿Podrán llegar todos?",
  ],
  "s1-sun-water-lab": [
    "Give the sunflower water and light. What changes when you try again?",
    "Dale agua y luz al girasol. ¿Qué cambia al volver a probar?",
  ],
  "e1-build-tower": [
    "Sam’s tower wobbles. What could he change so it stays up?",
    "La torre de Sam se tambalea. ¿Qué podría cambiar para que se mantenga en pie?",
  ],
  "v1-animal-fact": [
    "Introduce an animal. Where does it live, and what does it do there?",
    "Presenta un animal. ¿Dónde vive y qué hace allí?",
  ],
  "d1-lost-kite": [
    "The wind takes the kite. Tell how the friends get it back.",
    "El viento se lleva la cometa. Cuenta cómo la recuperan los amigos.",
  ],
  "c1-playground-pick": [
    "What would help kids on the playground? Give the class a reason to vote for it.",
    "¿Qué ayudaría a los niños en el patio? Dale a la clase una razón para votar por tu idea.",
  ],
  "w23-reef-rescue": [
    "The reef needs help. Which tool should Dr. Lin take, and how can the crew protect the coral?",
    "El arrecife necesita ayuda. ¿Qué herramienta debe llevar la doctora Lin y cómo puede la tripulación proteger el coral?",
  ],
  "s23-shade-playground": [
    "The blacktop is too hot. Test two ways to cool it before recess.",
    "El suelo del patio quema. Prueba dos formas de enfriarlo antes del recreo.",
  ],
  "e23-bridge-helper": [
    "Sam’s paper bridge sags. What should he try, and why might it work?",
    "El puente de papel de Sam se dobla. ¿Qué debería probar y por qué podría funcionar?",
  ],
  "v23-school-guide": [
    "A visitor is new to school. Pick a stop and tell them what to look for.",
    "Alguien visita la escuela por primera vez. Elige una parada y dile en qué fijarse.",
  ],
  "d23-garden-mystery": [
    "The strawberries are gone. Give your audience a clue before you reveal the ending.",
    "Las fresas desaparecieron. Dale una pista al público antes de revelar el final.",
  ],
  "c23-library-corner": [
    "Which park plan would you pick? See if it still works when it rains.",
    "¿Qué plan elegirías para el parque? Averigua si funciona cuando llueve.",
  ],
  "w35-neighborhood-garden": [
    "Pick a place for a garden that gets sun and welcomes every neighbor.",
    "Elige un lugar soleado para un huerto al que todos los vecinos puedan llegar.",
  ],
  "w35-ocean-station": [
    "The reef is warming. Tell the crew what to measure and how to work near the coral.",
    "El arrecife se calienta. Dile a la tripulación qué medir y cómo trabajar cerca del coral.",
  ],
  "s35-plant-lab": [
    "Run a greenhouse trial. Which change made the biggest difference to your plant?",
    "Haz una prueba en el invernadero. ¿Qué cambio tuvo mayor efecto en tu planta?",
  ],
  "s35-cool-playground": [
    "Try two playground designs. Use the temperatures you measure to recommend one.",
    "Prueba dos diseños para el patio. Usa las temperaturas que midas para recomendar uno.",
  ],
  "e35-science-fair-repair": [
    "Your partner read the bridge plan differently. Talk through a fold that will hold the load.",
    "Tu pareja interpretó el plano del puente de otra manera. Explícale cómo hacer un pliegue que soporte el peso.",
  ],
  "e35-library-helper": [
    "The monarch exhibit is missing a label. Help visitors follow the butterflies’ journey.",
    "Falta el letrero de la exposición de mariposas monarca. Ayuda a los visitantes a seguir su viaje.",
  ],
  "v35-neighborhood-audio-guide": [
    "What should a first-time visitor know about your neighborhood? Make an audio stop for them.",
    "¿Qué debería saber alguien que visita tu barrio por primera vez? Prepara una parada de la audioguía.",
  ],
  "v35-weather-reporter": [
    "Families are listening. What weather is coming, and how should they prepare?",
    "Las familias te escuchan. ¿Qué tiempo hará y cómo deberían prepararse?",
  ],
  "d35-lost-compass": [
    "The compass breaks. Give your characters a turning point and a way home.",
    "Se rompe la brújula. Dale un giro a la historia para que tus personajes encuentren el camino a casa.",
  ],
  "d35-time-capsule-story": [
    "What did someone leave in the schoolyard? Direct the moment your characters find it.",
    "¿Qué dejó alguien en el patio de la escuela? Dirige la escena en que tus personajes lo descubren.",
  ],
  "c35-vacant-lot-council": [
    "The empty lot could serve many neighbors. Make the case for one design.",
    "El terreno vacío podría servir a muchos vecinos. Defiende un diseño.",
  ],
  "c35-school-cafeteria": [
    "Make a case for one change that would keep lunch from going to waste.",
    "Defiende un cambio que ayudaría a desperdiciar menos comida en el comedor.",
  ],
  "w68-sustainable-city": [
    "The block overheats, then floods. Explain a design that could help with both.",
    "La manzana se recalienta y luego se inunda. Explica un diseño que resuelva ambos problemas.",
  ],
  "w68-lunar-habitat": [
    "Mission Control needs a site for a lunar base. Where could the crew find power, water and shelter?",
    "El centro de control necesita un lugar para una base lunar. ¿Dónde encontraría la tripulación energía, agua y refugio?",
  ],
  "s68-wetland-ecosystem": [
    "The fish population is in trouble. Track oxygen and fish counts as you test a change.",
    "La población de peces está en peligro. Registra los niveles de oxígeno y la cantidad de peces mientras pruebas un cambio.",
  ],
  "s68-energy-tradeoffs": [
    "Buy solar capacity or battery storage? Test a mix the city can afford and explain the compromise.",
    "¿Más paneles solares o más baterías? Prueba una combinación que la ciudad pueda pagar y explica qué se gana y qué se pierde.",
  ],
  "e68-journalist-factcheck": [
    "Jordan has a headline. Does the evidence hold up when you check who was counted and what else changed?",
    "Jordan tiene un titular. ¿Lo respaldan los datos si revisas a quiénes se contó y qué más cambió?",
  ],
  "e68-historical-perspective": [
    "Two accounts tell different stories. Tell the curator what a visitor could learn from reading both.",
    "Dos relatos cuentan historias distintas. Explícale a la curadora qué descubriría un visitante al leer ambos.",
  ],
  "v68-policy-pitch": [
    "You have the council’s attention. Pitch an idea and answer the objection you expect to hear.",
    "El consejo te escucha. Presenta una idea y responde a la objeción que esperas oír.",
  ],
  "v68-science-explainer": [
    "How can a material store heat and release it later? Make the idea clear to a podcast listener.",
    "¿Cómo puede un material almacenar calor y liberarlo después? Explícaselo a quien escucha tu pódcast.",
  ],
  "d68-two-perspectives": [
    "Two people see the same mural. Direct the moment each sees something the other missed.",
    "Dos personas ven el mismo mural. Dirige el momento en que cada una descubre algo que la otra pasó por alto.",
  ],
  "d68-documentary-script": [
    "Which scene belongs in the final cut? Write a script that gives viewers a reason to keep watching.",
    "¿Qué escena merece quedar en la versión final? Escribe un guion que mantenga la atención del público.",
  ],
  "c68-heat-action-council": [
    "There’s a heat warning and a limited budget. Defend who gets help first.",
    "Hay una alerta de calor y el presupuesto es limitado. Defiende a quién se debe ayudar primero.",
  ],
  "c68-research-supply-council": [
    "Make a plan for the expedition supplies. What stays on board when cargo space shrinks?",
    "Planifica los suministros de la expedición. ¿Qué se queda a bordo si se reduce el espacio de carga?",
  ],
  "fw35-transit-hub": [
    "A rider needs to catch the Sky Train. Give directions they can follow from the entrance.",
    "Un pasajero necesita tomar el Sky Train. Dale indicaciones que pueda seguir desde la entrada.",
  ],
  "fs35-robot-lab": [
    "Bolt sees the cans but keeps dropping them. Read his sensors and tell the engineer what to fix.",
    "Bolt ve las latas, pero se le caen. Lee los datos de sus sensores y dile a la ingeniera qué debe reparar.",
  ],
  "fs35-eco-station": [
    "The pond readings are changing. What pattern do you notice, and what would help?",
    "Las mediciones del estanque están cambiando. ¿Qué patrón observas y qué ayudaría?",
  ],
  "fc35-market": [
    "You get one market stall. Which item will you sell, and what evidence backs your choice?",
    "Tienes un puesto en el mercado. ¿Qué producto venderás y qué datos respaldan tu elección?",
  ],
  "fs35-comms-center": [
    "A voice message has a long way to travel. Tell what happens from recording to arrival.",
    "Un mensaje de voz tiene un largo viaje por delante. Cuenta qué pasa desde que se graba hasta que llega.",
  ],
  "fw35-space-station": [
    "The capsule is closing in. Give the commander the docking steps in order.",
    "La cápsula se acerca. Dale al comandante los pasos para acoplarse en el orden correcto.",
  ],
  "fc35-green-city": [
    "A city lot is up for grabs. Use the neighborhood evidence to argue for its next use.",
    "Hay un terreno disponible en la ciudad. Usa los datos del barrio para defender el uso que propones.",
  ],
  "fc35-museum": [
    "A clay object has no label. What clues tell you how someone used it?",
    "Un objeto de arcilla no tiene etiqueta. ¿Qué pistas indican para qué se usaba?",
  ],
  "fc35-emergency": [
    "Floodwater is rising. Which plan gives students the safest way to get help?",
    "El agua de la inundación está subiendo. ¿Con qué plan pueden los estudiantes conseguir ayuda de forma más segura?",
  ],
  "fw68-transit-hub": [
    "A closure blocks the usual route. Guide a rider to Platform 3 without using stairs.",
    "Un cierre bloquea la ruta habitual. Guía a un pasajero al andén 3 sin usar escaleras.",
  ],
  "fs68-robot-lab": [
    "ARC-7 keeps shutting down. Build a diagnosis from the readouts and explain why the fault stops the robot.",
    "ARC-7 se apaga repetidamente. Usa los datos para diagnosticar la avería y explicar por qué se detiene el robot.",
  ],
  "fs68-eco-station": [
    "Something is changing in the bay. Use a pattern in the readings to justify your recommendation.",
    "Algo está cambiando en la bahía. Usa un patrón de las mediciones para justificar tu recomendación.",
  ],
  "fc68-market": [
    "Two businesses want the last stall. Defend your pick and answer the strongest case for the other.",
    "Dos negocios quieren el último puesto. Defiende tu elección y responde al mejor argumento a favor del otro.",
  ],
  "fs68-comms-center": [
    "An alert must arrive in another language. Trace its path so a new operator can follow it.",
    "Una alerta debe llegar en otro idioma. Describe su recorrido para que un nuevo operador pueda seguirlo.",
  ],
  "fw68-space-station": [
    "Flight Control is waiting. Give the docking crew four precise instructions in sequence.",
    "El centro de control está esperando. Dale a la tripulación cuatro instrucciones precisas y en orden para acoplarse.",
  ],
  "fc68-green-city": [
    "Neighbors disagree about Lot 14. Which design makes the better case, and what evidence challenges it?",
    "Los vecinos no se ponen de acuerdo sobre el lote 14. ¿Qué diseño defenderías y qué datos lo ponen en duda?",
  ],
  "fc68-museum": [
    "Who should decide what happens to an artifact? Weigh both perspectives before you advise the museum.",
    "¿Quién debería decidir qué se hace con un objeto histórico? Sopesa las dos perspectivas antes de aconsejar al museo.",
  ],
  "fc68-emergency": [
    "The city needs a heat-wave plan. Defend your response and explain why the alternative falls short.",
    "La ciudad necesita un plan para la ola de calor. Defiende tu propuesta y explica por qué la otra se queda corta.",
  ],
  "ek-rainy-boots": [
    "Frog wants sandals, but the sky is gray. What should Frog wear?",
    "La rana quiere sandalias, pero el cielo está gris. ¿Qué debe ponerse?",
  ],
  "dk-bubble-day": [
    "A big bubble floats away. Tell what happens first, next, and last.",
    "Una burbuja grande se va flotando. Cuenta qué pasa primero, después y al final.",
  ],
  "ck-walk-pick": [
    "Ducks or a big slide? Pick where our class walks and tell why.",
    "¿Patos o un resbaladero grande? Elige adónde camina la clase y di por qué.",
  ],
  "e1-melting-ice": [
    "Mia's ice cube vanished from the sunny step. Tell her where it went.",
    "El cubito de hielo de Mia desapareció del escalón soleado. Dile adónde se fue.",
  ],
  "d1-sleepy-bear": [
    "Bear slept all winter, then the sun got warm. Direct what he does next.",
    "El oso durmió todo el invierno y luego llegó el calor. Dirige lo que hace después.",
  ],
  "c1-read-aloud": [
    "Silly animals or a rocket to space? Pick the read-aloud and help everyone see.",
    "¿Animales graciosos o un cohete al espacio? Elige el libro y ayuda a que todos vean.",
  ],
  "e23-recycling-sort": [
    "Nia is about to put a plastic bottle in the paper bin. Set her straight, politely.",
    "Nia va a poner una botella de plástico en el bote del papel. Aclárale con amabilidad.",
  ],
  "d23-new-friend": [
    "Omar is new and nobody knows him yet. Direct how recess helps him find a friend.",
    "Omar es nuevo y nadie lo conoce todavía. Dirige cómo el recreo lo ayuda a encontrar un amigo.",
  ],
  "c23-safe-way-school": [
    "Walk in a group or bike with helmets? Recommend a safe way to school for every family.",
    "¿Caminar en grupo o ir en bici con casco? Recomienda un camino seguro a la escuela para todas las familias.",
  ],
  "d68b-blackout-night": [
    "The power is out and you are the narrator. Direct the moment that changes how you see the night.",
    "Se fue la luz y tú eres el narrador. Dirige el momento que cambia cómo ves la noche.",
  ],
  "d68b-wrong-stop": [
    "Dani wakes up on the wrong bus. Stay inside her thoughts as fear turns into a plan.",
    "Dani despierta en el autobús equivocado. Quédate en sus pensamientos mientras el miedo se vuelve un plan.",
  ],
};

function missionCardHTML(I, m, state) {
  const sys = systemMeta(m.system);
  const verb = VERBS[m.keyLanguageUse];
  const status = missionStatus(state, m);
  const [inviteEn, inviteEs] = CARD_INVITES[m.id] || [m.purpose.en, m.purpose.es];
  const statusText =
    status === "done"
      ? I.T("Finished", "Terminada")
      : status === "started"
        ? I.T("Keep going", "Sigue")
        : "";
  return html`<li
    class="fl-mcard fl-tone--${sys.tone}${status === "done" ? " is-done" : ""}"
    data-fl-card-system="${m.system}"
    data-fl-card-verb="${m.keyLanguageUse}"
  >
    <div class="fl-mcard-art">
      ${cardArtSVG(m)}${statusText ? html`<span class="fl-mcard-status is-${status}">${status === "done" ? "✓ " : ""}${statusText}</span>` : ""}
    </div>
    <div class="fl-mcard-body">
      <p class="fl-mcard-verb">${icon(verb.icon)} ${I.T(verb.en, verb.es)}</p>
      <h3>
        <button type="button" class="fl-mcard-open" data-fl-open="${m.id}">
          ${I.T(m.title.en, m.title.es)}
        </button>
      </h3>
      <p class="fl-mcard-do">${I.T(inviteEn, inviteEs)}</p>
      <p class="fl-mcard-domains" aria-label="${I.S("Language skills", "Destrezas")}">
        ${missionDomains(m).map(
          (d) => html`<span class="fl-domain-chip">${icon(d.icon)} ${I.T(d.en, d.es)}</span>`,
        )}
      </p>
      <p class="fl-mcard-lab">${I.T(sys.en, sys.es)}</p>
      <p class="fl-mcard-lab">${I.T(`About ${missionMinutes(m)} min`, `Unos ${missionMinutes(m)} min`)}</p>
    </div>
  </li>`;
}

/** The missions list, with its filters behind one control. */
function missionListHTML(I, band, state, ui) {
  const bandMissions = missionsForBand(band);
  const profile = BAND_PROFILE[band] || BAND_PROFILE["3-5"];
  const scoped =
    ui.systemFilter === "all"
      ? bandMissions
      : bandMissions.filter((m) => m.system === ui.systemFilter);
  const verbs = VERB_ORDER.filter((v) => scoped.some((m) => m.keyLanguageUse === v));
  if (ui.verbFilter !== "all" && !verbs.includes(ui.verbFilter)) ui.verbFilter = "all";
  const domainId = ui.domainFilter || "all";
  const inDomain =
    domainId === "all" ? scoped : scoped.filter((m) => missionDomainIds(m).includes(domainId));
  const statusRank = { started: 0, new: 1, done: 2 };
  const shown = inDomain
    .filter((m) => ui.verbFilter === "all" || m.keyLanguageUse === ui.verbFilter)
    .map((m, i) => ({ m, i, r: statusRank[missionStatus(state, m)] }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.m);
  const limited = !ui.showAllCards && shown.length > FIRST_CARDS + 2;
  const cards = limited ? shown.slice(0, FIRST_CARDS) : shown;
  const lab = ui.systemFilter !== "all" ? systemMeta(ui.systemFilter) : null;

  const filtersOn = [ui.systemFilter, ui.verbFilter, domainId].filter((f) => f !== "all").length;
  const progress = labProgress(state, band, ALL_MISSIONS);
  return html`
    ${
      profile.audioFirst
        ? html`<p class="fl-early-note">
            ${icon("volume")}
            ${I.T("Every mission can read to you. Tap the speaker buttons to listen.", "Cada misión te lee en voz alta. Toca los botones de bocina para escuchar.")}
          </p>`
        : ""
    }

    <section class="fl-sec fl-picker" aria-labelledby="flDoorTitle">
      ${doorHeadHTML(I, doorById("missions"))}
      <details class="fl-filter" data-fl-filter-fold ${ui.filterOpen ? "open" : ""}>
        <summary>
          ${I.T("Filter", "Filtrar")}${filtersOn ? html` <span class="fl-filter-on">${I.T(`${filtersOn} on`, `${filtersOn} en uso`)}</span>` : ""}
        </summary>
      <div
        class="fl-verb-row"
        role="group"
        aria-label="${I.S("What do you want to do?", "¿Qué quieres hacer?")}"
      >
        <button
          type="button"
          class="fl-verb${ui.verbFilter === "all" ? " is-on" : ""}"
          data-fl-verb="all"
          aria-pressed="${ui.verbFilter === "all" ? "true" : "false"}"
        >
          ${I.T("Show me everything", "Mostrar todo")}
          <span class="fl-verb-n">${scoped.length}</span>
        </button>
        ${verbs.map((v) => {
          const on = ui.verbFilter === v;
          const n = scoped.filter((m) => m.keyLanguageUse === v).length;
          return html`<button
            type="button"
            class="fl-verb${on ? " is-on" : ""}"
            data-fl-verb="${v}"
            aria-pressed="${on ? "true" : "false"}"
          >
            ${icon(VERBS[v].icon)} ${I.T(VERBS[v].en, VERBS[v].es)}
            <span class="fl-verb-n">${n}</span>
          </button>`;
        })}
      </div>
      <div class="fl-domain-row" role="group" aria-label="${I.S("Practice a language skill", "Practica una destreza del lenguaje")}">
        <span class="fl-domain-row-label">${icon("language")} ${I.T("Practice a skill:", "Practica una destreza:")}</span>
        ${(() => {
          const counts = domainCounts(scoped);
          return [
            html`<button
              type="button"
              class="fl-domain-btn${domainId === "all" ? " is-on" : ""}"
              data-fl-domain="all"
              aria-pressed="${domainId === "all" ? "true" : "false"}"
            >
              ${I.T("All skills", "Todas")} <span class="fl-verb-n">${scoped.length}</span>
            </button>`,
            ...DOMAINS.map((d) => {
              const on = domainId === d.id;
              return html`<button
                type="button"
                class="fl-domain-btn${on ? " is-on" : ""}"
                data-fl-domain="${d.id}"
                aria-pressed="${on ? "true" : "false"}"
              >
                ${icon(d.icon)} ${I.T(d.en, d.es)} <span class="fl-verb-n">${counts[d.id]}</span>
              </button>`;
            }),
          ];
        })()}
      </div>
      <div class="fl-browse-tools">
        <label for="flLabSelect">${I.T("Show missions from:", "Mostrar misiones de:")}</label>
        <select id="flLabSelect" class="fl-lab-select" data-fl-filter-select>
          <option value="all" ${ui.systemFilter === "all" ? " selected" : ""}>
            ${I.T("All six labs", "Los seis laboratorios")}
          </option>
          ${progress.systems.map((p) => {
            const sys = systemMeta(p.id);
            return html`<option value="${p.id}" ${ui.systemFilter === p.id ? " selected" : ""}>
              ${I.T(`${sys.en} (${p.done} of ${p.total} finished)`, `${sys.es} (${p.done} de ${p.total} terminadas)`)}
            </option>`;
          })}
        </select>
      </div>
      </details>
      ${
        lab
          ? html`<p class="fl-lab-filter-note">
              ${I.T(`Showing the ${lab.en} lab only.`, `Solo el laboratorio ${lab.es}.`)}
              <button type="button" class="fl-link-btn" data-fl-filter="all">
                ${I.T("Show all missions", "Ver todas las misiones")}
              </button>
            </p>`
          : ""
      }
      <p class="visually-hidden" aria-live="polite">
        ${I.S(`${shown.length} missions`, `${shown.length} misiones`)}
      </p>
      ${
        shown.length
          ? html`<ul class="fl-card-grid" role="list">
              ${cards.map((m) => missionCardHTML(I, m, state))}
            </ul>`
          : html`<p class="fl-empty-pick">
              ${I.T("No missions match both choices.", "Ninguna misión coincide.")}
              <button type="button" class="fl-link-btn" data-fl-reset-pick>
                ${I.T("Show every mission", "Ver todas")}
              </button>
            </p>`
      }
      ${
        limited
          ? html`<div class="fl-more-row">
              <button type="button" class="fl-secondary-btn" data-fl-show-all>
                ${I.T(`Show all ${shown.length} missions`, `Ver las ${shown.length} misiones`)}
              </button>
            </div>`
          : ""
      }
    </section>
  `;
}

/** What sits behind the footer link: the studios' guides, then the lab's goals, WIDA table and privacy note. */
function guidesHTML(I, band) {
  const bandMissions = missionsForBand(band);
  const profile = BAND_PROFILE[band] || BAND_PROFILE["3-5"];
  return html`<section class="fl-sec" aria-labelledby="flDoorTitle">
    ${doorHeadHTML(I, doorById("guides"))}
    ${guideRowsHTML(I)}
    <details class="fl-educator-fold">
      <summary>
        ${I.T("For teachers: goals, WIDA alignment and privacy", "Para docentes: metas, alineación WIDA y privacidad")}
      </summary>
      <div class="fl-exhibits">
        ${EXHIBITS.map(
          (ex, i) =>
            html`<article class="fl-exhibit">
              <div class="fl-exhibit-number" aria-hidden="true">0${i + 1}</div>
              <div class="fl-exhibit-icon" aria-hidden="true">${icon(ex.icon)}</div>
              <h3>${I.T(ex.en[0], ex.es[0])}</h3>
              <p>${I.T(ex.en[1], ex.es[1])}</p>
            </article>`,
        )}
      </div>
      <div class="fl-teacher-table-wrap">
        <table class="fl-teacher-table">
          <caption>
            ${I.T(`Missions for ${profile.labelEn}`, `Misiones para ${profile.labelEs}`)}
          </caption>
          <thead>
            <tr>
              <th scope="col">${I.T("Mission", "Misión")}</th>
              <th scope="col">${I.T("Lab", "Laboratorio")}</th>
              <th scope="col">${I.T("Key language use", "Uso clave")}</th>
              <th scope="col">WIDA</th>
              <th scope="col">${I.T("Language goal", "Meta de lenguaje")}</th>
            </tr>
          </thead>
          <tbody>
            ${bandMissions.map(
              (m) =>
                html`<tr>
                  <th scope="row">${I.T(m.title.en, m.title.es)}</th>
                  <td>${I.T(systemMeta(m.system).en, systemMeta(m.system).es)}</td>
                  <td>${m.keyLanguageUse}</td>
                  <td><code>${m.widaStandard}</code></td>
                  <td>${I.T(m.languageObjective.en, m.languageObjective.es)}</td>
                </tr>`,
            )}
          </tbody>
        </table>
      </div>
      <p class="fl-privacy-note">
        ${I.T(
          "Local-first privacy: All drafts, voice recordings, and Language Passport entries stay strictly in this browser. The lab uploads nothing and needs no accounts. If a student presses Say it, the browser itself turns speech into words, on the device when it can and otherwise with the browser maker's speech service. Typing and word tiles never use it. Future Language Lab never claims to generate an official WIDA ACCESS score.",
          "Privacidad local: Todos los borradores, grabaciones y el Pasaporte se quedan en este navegador. El laboratorio no sube nada ni requiere cuentas. Si un estudiante presiona Dilo, el propio navegador convierte la voz en palabras, en el dispositivo si puede y, si no, con el servicio de voz de su fabricante. Escribir y las fichas nunca lo usan.",
        )}
      </p>
    </details>
  </section>`;
}

/** The front page (no door chosen), or the one list behind the chosen door. */
export function exploreViewHTML(I, band, state, ui) {
  const picker = BAND_INFO[band]?.picker || band;
  const pages = {
    missions: () => missionListHTML(I, band, state, ui),
    museums: () => placesHTML(I, picker),
    practice: () => practiceSectionHTML(I),
    play: () => playSectionHTML(I),
    guides: () => guidesHTML(I, band),
  };
  return html`<div class="fl-explore" data-no-level-strip>
    ${
      pages[ui.door]?.() ??
      html`${doorsHTML(I, band)}
      ${comebackCardHTML(I, dueWords(loadComeback(), { missionFor: missionById }), { done: ui.comebackDone || null })}`
    }
  </div>`;
}
