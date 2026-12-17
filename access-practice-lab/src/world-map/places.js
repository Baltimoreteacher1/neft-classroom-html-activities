// The places on the map. Each one is a destination the site already has (src/sitemap.js): its address and its name come
// from there, so the map can never point at a page that does not exist. `group` orders the list view.
import { DEST_BY_ID } from "../sitemap.js";
import { BASE, DOMAIN_META } from "../util.js";
import { clusterForBand } from "../wida/store.js";

export const GROUPS = Object.freeze([
  ["skills", ["Practice a skill", "Practica una destreza"]],
  ["play", ["Games and puzzles", "Juegos y rompecabezas"]],
  ["access", ["Get ready for ACCESS", "Prepárate para ACCESS"]],
  ["explore", ["Explore and make", "Explora y crea"]],
]);

const skill = (domain, dest, line) => ({ id: domain.toLowerCase(), dest, group: "skills", name: [domain, DOMAIN_META[domain].es], line });
export const PLACES = Object.freeze([
  skill("Listening", "listening", ["Hear it. Then answer.", "Escucha. Luego responde."]),
  skill("Reading", "reading-practice", ["Read a short text. Find clues.", "Lee un texto corto. Busca pistas."]),
  skill("Speaking", "speaking", ["Say your ideas out loud.", "Di tus ideas en voz alta."]),
  skill("Writing", "writing", ["Build sentences and paragraphs.", "Forma oraciones y párrafos."]),
  { id: "city", dest: "city", group: "explore", line: ["Meet people. Finish a mission.", "Conoce gente. Termina una misión."] },
  { id: "museum", dest: "language-museum", group: "explore", line: ["Four rooms full of clues.", "Cuatro salas llenas de pistas."] },
  { id: "art-museum", dest: "art-museum", group: "explore", line: ["Look at art. Say what you see.", "Mira arte. Di lo que ves."] },
  { id: "newsroom", dest: "newsroom", group: "explore", line: ["Write a news story.", "Escribe una noticia."] },
  { id: "exhibition", dest: "exhibition", group: "explore", line: ["One science story, four tasks.", "Una historia de ciencias, cuatro tareas."] },
  { id: "worlds", dest: "worlds", group: "explore", line: ["Missions where you choose.", "Misiones donde tú decides."] },
  { id: "quest", dest: "quest", group: "explore", line: ["Your words change the story.", "Tus palabras cambian la historia."] },
  { id: "adventure-worlds", dest: "adventure-worlds", group: "explore", line: ["Solve a case, one step at a time.", "Resuelve un caso, paso a paso."] },
  { id: "games", dest: "games", group: "play", line: ["Word, sentence and story games.", "Juegos de palabras, oraciones y cuentos."] },
  { id: "puzzles", dest: "puzzles", group: "play", line: ["Solve word puzzles.", "Resuelve acertijos de palabras."] },
  { id: "road", dest: "road", group: "access", line: ["A 12-week plan.", "Un plan de 12 semanas."] },
  {
    id: "tests", dest: "tests", group: "access", name: ["WIDA Practice Tests", "Pruebas de práctica WIDA"], line: ["Full tests like ACCESS.", "Pruebas completas como ACCESS."],
    href: (band) => `${BASE}/wida-tests?cluster=${clusterForBand(band)}`,
  },
]);
export const PLACE_BY_ID = Object.freeze(Object.fromEntries(PLACES.map((p) => [p.id, p])));

export const placeHref = (p, band) => (p.href ? p.href(band) : `${BASE}/${DEST_BY_ID[p.dest].href}?grades=${band}`);
export const placeName = (p) => p.name || DEST_BY_ID[p.dest].title;

/** Which place a lab address belongs to ("" when it is none of them). */
export function placeOfHref(href = "") {
  const path = String(href).replace(/[?#].*$/, "");
  return PLACES.find((p) => {
    const own = placeHref(p, "3-5").replace(/[?#].*$/, "");
    return path === own || path.startsWith(`${own}/`);
  })?.id || "";
}

/**
 * The next best step: the place that holds the open work (home-start.js continueTarget), or, with nothing open, the
 * skill this week has not touched yet, or the Road when all four are even. Open work that lives off the map marks none.
 */
export function startPlace({ openHref = "", nextSkill = "" } = {}) {
  if (openHref) return placeOfHref(openHref);
  return nextSkill ? nextSkill.toLowerCase() : "road";
}
