// Six entrances into the existing connected journey. Each route uses the same
// mission runner, saved state, evidence ledger, feedback, revision and transfer.
// The setting descriptions name the actual authored tasks in each mission pack.
import { BASE, html, icon } from "../util.js";
import { MISSIONS, STEPS } from "./curriculum.js";
import { environmentArt } from "./ui/environments.js";
import { stepHref, tx } from "./ui/pages-shared.js";
import { getStep, loadJourney, missionStatus } from "./state.js";

export const CONNECTED_WORLDS = Object.freeze([
  { slug: "school", name: ["The School", "La escuela"], mission: "m01", setting: ["Look around a classroom in the morning. Talk with classmates. Then tell what happened.", "Mira un salón en la mañana. Conversa con compañeros. Luego cuenta lo que pasó."] },
  { slug: "neighborhood", name: ["The Neighborhood", "El vecindario"], mission: "m03", setting: ["Two people saw the same parade. Compare their stories. Then tell it like one of them.", "Dos personas vieron el mismo desfile. Compara sus historias. Luego cuéntalo como una de ellas."] },
  { slug: "museum-mystery", name: ["The Museum Mystery", "El misterio del museo"], mission: "m09", setting: ["Look at an old flag. Talk with the museum worker. Use new clues to change your idea.", "Mira una bandera vieja. Habla con la persona del museo. Usa pistas nuevas para cambiar tu idea."] },
  { slug: "science-lab", name: ["The Science Lab", "El laboratorio de ciencias"], mission: "m07", setting: ["Make rain in a jar. Follow the steps. Then explain the water cycle.", "Haz lluvia en un frasco. Sigue los pasos. Luego explica el ciclo del agua."] },
  { slug: "marketplace", name: ["The Marketplace", "El mercado"], mission: "m05", setting: ["Compare places on a map. Sort the facts. Then pick one and tell why.", "Compara lugares en un mapa. Clasifica los datos. Luego elige uno y di por qué."] },
  { slug: "newsroom", name: ["The Newsroom", "La sala de noticias"], mission: "m06", setting: ["Learn about monarch butterflies with a student reporter. Use facts from two texts.", "Aprende sobre las mariposas monarca con un reportero estudiantil. Usa datos de dos textos."] },
]);

export const connectedWorld = (slug) => CONNECTED_WORLDS.find((w) => w.slug === slug);
const worldHref = (slug, band) => `${BASE}/worlds/connected/${slug}?grades=${band}`;

function nextStep(state, band, mission) {
  return STEPS.find((step) => getStep(state, band, mission, step.id).status !== "done")?.id || "show";
}

export function connectedWorldsHTML(I, band, state = loadJourney()) {
  if (!["3-5", "6-8"].includes(band)) return "";
  return html`<section class="cw-section" aria-labelledby="cw-title">
    <div class="cw-heading"><p class="eyebrow">${I.T("Story worlds", "Mundos de historias")}</p>
      <h2 id="cw-title">${I.T("Enter a language world", "Entra en un mundo de lenguaje")}</h2>
      <p>${I.T("Look at a scene. Listen and read. Build sentences. Talk or write. Make it better. Then try something new. Your work stays on this device.", "Mira una escena. Escucha y lee. Arma oraciones. Conversa o escribe. Mejóralo. Luego prueba algo nuevo. Tu trabajo se queda en este dispositivo.")}</p></div>
    <div class="cw-grid">${CONNECTED_WORLDS.map((w) => {
      const mission = MISSIONS[w.mission];
      const done = STEPS.filter((s) => getStep(state, band, w.mission, s.id).status === "done").length;
      return html`<a class="cw-card" href="${worldHref(w.slug, band)}">
        <span class="cw-art">${environmentArt(mission.environment, "neutral", band)}</span>
        <span class="cw-copy"><strong>${tx(I, w.name)}</strong><span>${tx(I, w.setting)}</span>
          <small>${I.T(`You finished ${done} of 6 steps`, `Terminaste ${done} de 6 pasos`)}</small></span>
        <span class="cw-enter">${done ? I.T("Continue world", "Continuar mundo") : I.T("Explore world", "Explorar mundo")} ${icon("arrow-right")}</span>
      </a>`;
    })}</div>
  </section>`;
}

export function connectedWorldHTML(I, band, slug, state = loadJourney()) {
  const world = connectedWorld(slug);
  if (!world || !["3-5", "6-8"].includes(band)) return null;
  const mission = MISSIONS[world.mission];
  const next = nextStep(state, band, world.mission);
  const status = missionStatus(state, band, world.mission);
  return { title: `${world.name[0]} · The Language Page`, html: html`<article class="cw-detail">
    <a class="cw-back" href="${BASE}/worlds?grades=${band}">${icon("arrow-left")} ${I.T("All language worlds", "Todos los mundos de lenguaje")}</a>
    <div class="cw-detail-grid"><div class="cw-detail-copy"><p class="eyebrow">${I.T("A mission with six steps", "Una misión con seis pasos")}</p>
      <h1 tabindex="-1">${tx(I, world.name)}</h1><p class="lead">${tx(I, world.setting)}</p>
      <p>${tx(I, mission.goal[band])}</p>
      <p class="fine">${I.T("Progress:", "Progreso:")} ${STEPS.filter((s) => getStep(state, band, world.mission, s.id).status === "done").length} / 6 · ${status === "independently-demonstrated" ? I.T("Done on your own", "Hecha por tu cuenta") : status === "completed-with-support" ? I.T("Done with help", "Hecha con ayuda") : I.T("Ready to continue", "Lista para continuar")}</p>
      <a class="btn btn-primary btn-big" href="${stepHref(band, world.mission, next)}">${I.T(next === "discover" ? "Start exploring" : "Continue the mission", next === "discover" ? "Comenzar a explorar" : "Continuar la misión")} ${icon("arrow-right")}</a>
    </div><div class="cw-detail-art">${environmentArt(mission.environment, "neutral", band)}</div></div>
    <h2>${I.T("Your journey through this world", "Tu viaje por este mundo")}</h2>
    <ol class="cw-steps">${STEPS.map((step) => {
      const record = getStep(state, band, world.mission, step.id);
      return html`<li><a href="${stepHref(band, world.mission, step.id)}"><span class="cw-step-num">${step.n}</span><span><strong>${tx(I, step.label)}</strong><small>${tx(I, step.purpose)}</small></span><span class="cw-step-status">${record.status === "done" ? I.T("Done", "Hecho") : step.id === next ? I.T("Next", "Sigue") : ""}</span></a></li>`;
    })}</ol>
    <p class="disclaimer">${I.T("Your work stays on this device unless you share it. It is not an official WIDA score.", "Tu trabajo se queda en este dispositivo a menos que lo compartas. No es un puntaje oficial de WIDA.")}</p>
  </article>` };
}
