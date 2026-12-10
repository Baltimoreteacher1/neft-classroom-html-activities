// Holo Tour: one artwork, the four WIDA language domains in one short path, and a collectible holographic exhibit card.
//   Listen → hear the audio guide describe the artwork, then pick the art word it said.
//   Read   → read the museum card, then answer one question the card answers.
//   Speak  → be the audio guide: describe the artwork out loud (a recording or spoken words count).
//   Write  → write the exhibit label: enough words for the band and at least one art word from this artwork.
// Pure functions only (no DOM, no storage), so tools/art-museum.test.mjs can prove every item is answerable from what
// the learner hears or reads, and that no wrong choice is also true. Spanish is a draft for native-speaker review.
import { BANDS_CONTENT } from "./content.js";

export const STATIONS = Object.freeze([
  {
    id: "listen",
    icon: "👂",
    en: "Listen",
    es: "Escuchar",
    taskEn: "Audio guide",
    taskEs: "Audioguía",
  },
  {
    id: "read",
    icon: "📖",
    en: "Read",
    es: "Leer",
    taskEn: "Museum card",
    taskEs: "Ficha del museo",
  },
  {
    id: "speak",
    icon: "🗣️",
    en: "Speak",
    es: "Hablar",
    taskEn: "Be the guide",
    taskEs: "Sé la guía",
  },
  {
    id: "write",
    icon: "✏️",
    en: "Write",
    es: "Escribir",
    taskEn: "Exhibit label",
    taskEs: "Etiqueta",
  },
]);
export const STATION_IDS = Object.freeze(STATIONS.map((s) => s.id));
export const HOLO_XP = 30;
const MAX_LABEL = 400;

const p = (en, es) => ({ en, es });
const q = (question, right, ...wrong) => ({ question, right, wrong });

/**
 * One reading question per artwork, answered by its museum card (content.js). The right answer restates the card;
 * each wrong answer is false for this card (several come from other cards, so the learner has to read, not guess).
 */
export const READ_ITEMS = Object.freeze({
  "k-collage": q(
    p("How did these artists make their art?", "¿Cómo hacían su arte estos artistas?"),
    p("They cut paper and glued it down.", "Recortaban papel y lo pegaban."),
    p("They painted on a cave wall.", "Pintaban en la pared de una cueva."),
    p("They sewed cloth together.", "Cosían tela."),
  ),
  "k-farm": q(
    p("What do folk artists paint?", "¿Qué pintan los artistas populares?"),
    p("Everyday life", "La vida diaria"),
    p("Dreams", "Sueños"),
    p("Machines", "Máquinas"),
  ),
  "k-cave": q(
    p("What colors did the cave painters use?", "¿Qué colores usaban los pintores de cuevas?"),
    p("Earth colors", "Colores de la tierra"),
    p("Gold", "Dorado"),
    p("Bright paper colors", "Colores de papel brillante"),
  ),
  "k-mosaic": q(
    p("What is a mosaic made of?", "¿De qué está hecho un mosaico?"),
    p("Many small pieces", "Muchas piezas pequeñas"),
    p("One big piece of paper", "Un papel grande"),
    p("Thread and cloth", "Hilo y tela"),
  ),
  "g1-garden": q(
    p("Where did Impressionist painters work?", "¿Dónde trabajaban los pintores impresionistas?"),
    p("Outside", "Afuera"),
    p("In a cave", "En una cueva"),
    p("Under the water", "Debajo del agua"),
  ),
  "g1-winter": q(
    p("What do folk artists paint?", "¿Qué pintan los artistas populares?"),
    p("The life of their town", "La vida de su pueblo"),
    p("Faraway planets", "Planetas lejanos"),
    p("Only animals", "Solo animales"),
  ),
  "g1-quilt": q(
    p("Who often made quilts together?", "¿Quiénes hacían colchas juntos muchas veces?"),
    p("Families", "Las familias"),
    p("Robots", "Los robots"),
    p("Cave painters", "Los pintores de cuevas"),
  ),
  "g1-dots": q(
    p("What happens when you look from far away?", "¿Qué pasa cuando miras desde lejos?"),
    p("Your eyes mix the colors.", "Tus ojos mezclan los colores."),
    p("The dots get bigger.", "Los puntos se hacen más grandes."),
    p("The boat starts to move.", "El barco empieza a moverse."),
  ),
  "g23-wave": q(
    p("Why was a carved wood block useful?", "¿Por qué era útil un bloque de madera tallado?"),
    p("One carving could print many copies.", "Un tallado podía imprimir muchas copias."),
    p("It made the paper wet.", "Mojaba el papel."),
    p("It made the wave move.", "Hacía que la ola se moviera."),
  ),
  "g23-cubist": q(
    p(
      "Why does Cubist art look broken into pieces?",
      "¿Por qué el arte cubista parece roto en pedazos?",
    ),
    p("It shows a thing from many sides at once.", "Muestra algo desde muchos lados a la vez."),
    p("The painting fell and broke.", "El cuadro se cayó y se rompió."),
    p("The artist ran out of paint.", "Al artista se le acabó la pintura."),
  ),
  "g23-harvest": q(
    p("Why do mural painters paint on walls?", "¿Por qué los muralistas pintan en paredes?"),
    p("So a whole community can see the art.", "Para que toda la comunidad pueda ver el arte."),
    p("So the art stays a secret.", "Para que el arte sea un secreto."),
    p("Because walls are smaller than paper.", "Porque las paredes son más pequeñas que el papel."),
  ),
  "g23-castle": q(
    p(
      "How were books made before printing machines?",
      "¿Cómo se hacían los libros antes de las máquinas de imprimir?",
    ),
    p("By hand", "A mano"),
    p("With computers", "Con computadoras"),
    p("With cameras", "Con cámaras"),
  ),
  "g35-harbor": q(
    p(
      "What were Impressionist painters trying to catch?",
      "¿Qué intentaban captar los pintores impresionistas?",
    ),
    p("One moment of light before it changed", "Un momento de luz antes de que cambiara"),
    p("The speed of a machine", "La velocidad de una máquina"),
    p("A perfect copy of a photograph", "Una copia perfecta de una foto"),
  ),
  "g35-train": q(
    p(
      "How did Futurists make a picture feel like it is moving?",
      "¿Cómo hacían los futuristas que un cuadro pareciera moverse?",
    ),
    p(
      "They repeated shapes and used slanted lines.",
      "Repetían formas y usaban líneas inclinadas.",
    ),
    p("They used only calm, straight lines.", "Usaban solo líneas rectas y tranquilas."),
    p(
      "They painted scenes in rows called registers.",
      "Pintaban escenas en filas llamadas registros.",
    ),
  ),
  "g35-egypt": q(
    p("On this card, what are registers?", "En esta ficha, ¿qué son los registros?"),
    p("Rows that a scene is arranged in", "Filas en las que se ordena una escena"),
    p("Machines that count money", "Máquinas que cuentan dinero"),
    p("Boats on the river", "Barcos en el río"),
  ),
  "g35-deco": q(
    p(
      "How did Art Deco posters make cities look?",
      "¿Cómo hacían ver las ciudades los carteles Art Deco?",
    ),
    p("Modern and full of hope", "Modernas y llenas de esperanza"),
    p("Old and broken", "Viejas y rotas"),
    p("Quiet and empty", "Tranquilas y vacías"),
  ),
  "g68-grid": q(
    p(
      "According to the card, what did De Stijl artists believe?",
      "Según la ficha, ¿qué creían los artistas de De Stijl?",
    ),
    p(
      "Simple order could express universal harmony.",
      "Un orden simple podía expresar una armonía universal.",
    ),
    p(
      "Art should show how the world feels, not how it looks.",
      "El arte debe mostrar cómo se siente el mundo, no cómo se ve.",
    ),
    p(
      "Ordinary objects belong in impossible places.",
      "Los objetos comunes van en lugares imposibles.",
    ),
  ),
  "g68-swirl": q(
    p(
      "What did Expressionists exaggerate, and why?",
      "¿Qué exageraban los expresionistas y por qué?",
    ),
    p("Color and shape, to show emotion", "El color y la forma, para mostrar emoción"),
    p("Straight lines, to show order", "Las líneas rectas, para mostrar orden"),
    p("Building size, to show wealth", "El tamaño de los edificios, para mostrar riqueza"),
  ),
  "g68-mural": q(
    p(
      "Why did the muralists paint huge public walls?",
      "¿Por qué los muralistas pintaban enormes paredes públicas?",
    ),
    p(
      "So everyone, not only museum visitors, could see art",
      "Para que todos, no solo los visitantes de museos, pudieran ver arte",
    ),
    p("To keep their history a secret", "Para mantener su historia en secreto"),
    p("To copy paintings already in museums", "Para copiar cuadros que ya estaban en museos"),
  ),
  "g68-surreal": q(
    p(
      "What did Surrealists want viewers to do?",
      "¿Qué querían los surrealistas que hicieran los espectadores?",
    ),
    p("Question logic and reality", "Cuestionar la lógica y la realidad"),
    p("Copy the painting exactly", "Copiar el cuadro exactamente"),
    p("Feel calm and balanced", "Sentirse en calma y en equilibrio"),
  ),
});

const hash = (s) => {
  let h = 2166136261;
  for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
};
/** A stable order: the same artwork shows its choices in the same order on every device. */
const ordered = (list, seed) =>
  list
    .map((x, i) => ({ x, k: hash(`${seed}:${i}`) }))
    .sort((a, b) => a.k - b.k)
    .map((o) => o.x);

const band = (b) => BANDS_CONTENT[b] || BANDS_CONTENT["6-8"];
export const holoArtworks = (b) =>
  band(b).rooms.flatMap((r) => r.artworks.map((a) => ({ ...a, roomId: r.id })));
export const holoArtwork = (b, artId) => holoArtworks(b).find((a) => a.id === artId) || null;

const stem = (token) => {
  const t = token.toLowerCase();
  return t.length > 4 ? t.replace(/(es|s|ing|ed)$/, "").slice(0, Math.max(4, t.length - 2)) : t;
};
/** True when `text` says `word` (any everyday ending; a phrase needs every word). */
export function mentions(text, word) {
  const lower = ` ${String(text || "")
    .toLowerCase()
    .replace(/[^a-z' -]+/g, " ")}`;
  return String(word)
    .split(/\s+/)
    .filter(Boolean)
    .every((tok) => new RegExp(`[\\s-]${stem(tok).replace(/[^a-z']/g, "")}`).test(lower));
}

/**
 * The listening item: the audio guide reads the artwork's description aloud; the learner picks the art word it said.
 * The right word is one of the artwork's own words that the description says; the two others are art words from this
 * band's other artworks that the description does NOT say.
 */
export function listenItem(b, artId) {
  const art = holoArtwork(b, artId);
  if (!art) return null;
  const said = art.vocab.filter((w) => mentions(art.alt.en, w.en));
  if (!said.length) return null;
  const right = said[hash(artId) % said.length];
  const pool = holoArtworks(b)
    .filter((a) => a.id !== artId)
    .flatMap((a) => a.vocab)
    .filter((w, i, all) => all.findIndex((v) => v.en === w.en) === i)
    .filter((w) => !mentions(art.alt.en, w.en) && !art.vocab.some((v) => v.en === w.en));
  const wrong = ordered(pool, `${artId}:wrong`).slice(0, 2);
  return {
    script: art.alt,
    right: right.en,
    choices: ordered([right, ...wrong], `${artId}:listen`).map((w) => ({
      en: w.en,
      es: w.es,
      pic: w.pic,
    })),
  };
}

/** The reading item, with its three answers in a stable order. Each choice: { id, en, es, right }. */
export function readItem(artId) {
  const item = READ_ITEMS[artId];
  if (!item) return null;
  const all = [
    { id: "a", ...item.right, right: true },
    ...item.wrong.map((w, i) => ({ id: `w${i}`, ...w, right: false })),
  ];
  return { question: item.question, choices: ordered(all, `${artId}:read`) };
}

/** Check an exhibit label: enough words for the band, and at least one of this artwork's own art words. */
export function reviewLabel(art, text, minWords) {
  const words = (String(text || "").match(/[A-Za-zÀ-ÿ']+/g) || []).length;
  const artWords = art.vocab.filter((w) => mentions(text, w.en)).map((w) => w.en);
  const missing = [];
  if (words < minWords) missing.push("words");
  if (!artWords.length) missing.push("artword");
  return { ok: missing.length === 0, words, minWords, artWords, missing };
}

/** The Holo Tour as stored: { [artId]: { listen, read, speak, write, label } }, this band's artworks only. */
export function cleanHolo(raw, artIds) {
  const src = raw && typeof raw === "object" ? raw : {};
  const out = {};
  for (const [id, v] of Object.entries(src)) {
    if (!artIds.has(id) || !v || typeof v !== "object") continue;
    const entry = Object.fromEntries(STATION_IDS.map((s) => [s, v[s] === true]));
    entry.label = typeof v.label === "string" ? v.label.slice(0, MAX_LABEL) : "";
    if (STATION_IDS.some((s) => entry[s]) || entry.label) out[id] = entry;
  }
  return out;
}

export const holoDone = (entry) => Boolean(entry && STATION_IDS.every((s) => entry[s]));
/** The station to work on next, or null when the card is minted. */
export const nextStation = (entry) => STATION_IDS.find((s) => !entry?.[s]) || null;
/** Mark one station done (and keep the label when one is given). */
export function markStation(holo, artId, station, label) {
  if (!STATION_IDS.includes(station)) return holo;
  const prev = holo?.[artId] || {};
  const entry = {
    ...Object.fromEntries(STATION_IDS.map((s) => [s, prev[s] === true])),
    label: prev.label || "",
  };
  entry[station] = true;
  if (typeof label === "string") entry.label = label.slice(0, MAX_LABEL);
  return { ...holo, [artId]: entry };
}
export const holoCards = (holo) => Object.values(holo || {}).filter(holoDone).length;
