// Stable ids and links for the curator challenge, "The Artwork You Can't See". Small on purpose: the lobby, the
// journal, the Teacher Hub and the lesson builder can import it without loading the challenge itself.
// An activity id never changes once shipped; a link is always built here, never by hand.
import { CREDITS } from "./masters-credits.js";

const p = (en, es) => ({ en, es });
const ROOT = "/access-practice-lab/art-museum";
const q = (band) => (band ? `?grades=${encodeURIComponent(band)}` : "");

/** Artworks with authored evidence (curator-data.js). `role`: "lead" opens first for its bands, "transfer" is the optional unfamiliar artwork. */
export const CURATOR_ARTWORKS = Object.freeze([
  { id: "hokusai-wave", role: "lead", bands: ["2-3", "3-5", "6-8"] },
  { id: "k-farm", role: "lead", bands: ["K", "1"] },
  { id: "homer-whip", role: "transfer", bands: ["2-3", "3-5", "6-8"] },
  { id: "g1-winter", role: "transfer", bands: ["K", "1"] },
]);

/** Title, maker and date of every artwork the challenge names. Kept equal to the gallery's own records by a test. */
export const CURATOR_TITLES = Object.freeze({
  "hokusai-wave": { title: p("Under the Wave off Kanagawa (The Great Wave)", "Bajo la ola de Kanagawa (La gran ola)"), artist: "Katsushika Hokusai", year: p("about 1831", "hacia 1831"), medium: p("Woodblock print", "Grabado en madera"), w: 1100, h: 739 },
  "homer-whip": { title: p("Snap the Whip", "Latigazo"), artist: "Winslow Homer", year: p("1872", "1872"), medium: p("Oil paint on canvas", "Óleo sobre lienzo"), w: 1100, h: 658 },
  "bruegel-hunters": { title: p("Hunters in the Snow", "Cazadores en la nieve"), artist: "Pieter Bruegel the Elder", year: p("1565", "1565"), medium: p("Oil paint on wood", "Óleo sobre madera") },
  "monet-bridge": { title: p("Bridge over a Pond of Water Lilies", "Puente sobre un estanque de nenúfares"), artist: "Claude Monet", year: p("1899", "1899"), medium: p("Oil paint on canvas", "Óleo sobre lienzo") },
  "velasco-valley": { title: p("The Valley of Mexico", "El valle de México"), artist: "José María Velasco", year: p("1877", "1877"), medium: p("Oil paint on canvas", "Óleo sobre lienzo") },
  "vangogh-starry": { title: p("The Starry Night", "La noche estrellada"), artist: "Vincent van Gogh", year: p("1889", "1889"), medium: p("Oil paint on canvas", "Óleo sobre lienzo") },
  "k-farm": { title: p("Sunny Farm", "Granja soleada") },
  "g1-winter": { title: p("Snowy Village", "Pueblo nevado") },
  "k-collage": { title: p("Paper Garden", "Jardín de papel") },
  "k-mosaic": { title: p("Tile Turtle", "Tortuga de azulejos") },
  "g1-garden": { title: p("Summer Pond", "Estanque de verano") },
});

/** One credit line in plain text, from the image credits registry. Original art says so. */
export function creditLine(id, lang = "en") {
  const t = CURATOR_TITLES[id];
  if (!t) return "";
  const L = (o) => o[lang] || o.en;
  const c = CREDITS[id];
  if (!c) return `${L(t.title)}. ${lang === "es" ? "Arte original hecho para el Recorrido por el museo de arte." : "Original art made for the Art Museum Tour."}`;
  const license = c.license === "CC0" ? "CC0" : lang === "es" ? "Dominio público" : "Public domain";
  return `${t.artist}, ${L(t.title)}, ${L(t.year)}. ${L(t.medium)}. ${license}, Wikimedia Commons: ${c.source}`;
}
export const creditOf = (id) => CREDITS[id] || null;

export const challengeHref = (band, id, step = "") =>
  `${ROOT}/curator/${id}${q(band)}${step ? `${band ? "&" : "?"}step=${step}` : ""}`;
/** The label step lives on the existing Curate an Exhibit route. */
export const exhibitHref = (band, id) => `${ROOT}/exhibit/${id}${q(band)}`;
export const teachHref = (id, band = "") => `${ROOT}/teach/${id}${q(band)}`;
export const homeHref = (id, band = "") => `${ROOT}/at-home/${id}${q(band)}`;

export const leadFor = (band) => CURATOR_ARTWORKS.find((a) => a.role === "lead" && a.bands.includes(band)).id;
export const transferFor = (band) => CURATOR_ARTWORKS.find((a) => a.role === "transfer" && a.bands.includes(band)).id;
export const artworkEntry = (id) => CURATOR_ARTWORKS.find((a) => a.id === id) || null;

/** For the Teacher Hub and the lesson builder: one record per artwork, with a stable id and ready links. */
export const CURATOR_ACTIVITIES = Object.freeze(
  CURATOR_ARTWORKS.map((a) => ({
    id: `art-museum-curator:${a.id}`,
    artworkId: a.id,
    role: a.role,
    bands: a.bands,
    minutes: 20,
    title: p(`The Artwork You Can't See: ${CURATOR_TITLES[a.id].title.en}`, `La obra que no puedes ver: ${CURATOR_TITLES[a.id].title.es}`),
    domains: ["Speaking", "Writing", "Reading", "Listening"],
    image: CREDITS[a.id] ? `/access-practice-lab/masterworks/thumbs/${a.id}.webp` : "",
    credit: p(creditLine(a.id, "en"), creditLine(a.id, "es")),
    learnerHref: (band = a.bands[a.bands.length - 1]) => challengeHref(band, a.id),
    teachHref: (band = "") => teachHref(a.id, band),
    familyHref: (band = "") => homeHref(a.id, band),
  })),
);
export const curatorActivity = (id) => CURATOR_ACTIVITIES.find((a) => a.id === id) || null;
