// Language help for every art activity: word groups, sentence frames and a short example, in one place.
// The level (the site's "My level": Starter, Core, Stretch) decides how much is shown. The question never changes.
//   Starter (tier 3): words with a picture, Spanish and sound; frames in two languages; an example to hear
//   Core    (tier 2): words and frames to tap
//   Stretch (tier 1): the same words, closed until the student opens them
// Pure data and functions, no DOM. Spanish is a draft for native-speaker review.
import { factsFor, VISITOR, WORKS } from "./masters-model.js";

const w = (en, es, pic) => ({ en, es, pic });
const p = (en, es) => ({ en, es });

export const WORD_GROUPS = Object.freeze({
  describe: {
    title: p("Words to describe", "Palabras para describir"),
    words: [w("bright", "brillante", "🌟"), w("dark", "oscuro", "🌑"), w("big", "grande", "🐘"), w("small", "pequeño", "🐜"), w("soft", "suave", "🧸"), w("quiet", "tranquilo", "🤫"), w("busy", "lleno de actividad", "🐝")],
  },
  place: {
    title: p("Words for where", "Palabras para decir dónde"),
    words: [w("at the top", "arriba", "⬆️"), w("at the bottom", "abajo", "⬇️"), w("in the middle", "en el centro", "🎯"), w("on the left", "a la izquierda", "⬅️"), w("on the right", "a la derecha", "➡️"), w("next to", "al lado de", "↔️")],
  },
  feel: {
    title: p("Feeling words", "Palabras de sentimientos"),
    words: [w("happy", "feliz", "😊"), w("calm", "en calma", "😌"), w("sad", "triste", "😢"), w("excited", "emocionado", "🤩"), w("scared", "asustado", "😨"), w("curious", "curioso", "🤔")],
  },
  reason: {
    title: p("Words to give a reason", "Palabras para dar una razón"),
    words: [w("because", "porque", "💡"), w("so", "así que", "➡️"), w("I think", "creo que", "💭"), w("for example", "por ejemplo", "👉")],
  },
  compare: {
    title: p("Words to compare", "Palabras para comparar"),
    words: [w("both", "los dos", "👯"), w("the same", "igual", "🟰"), w("different", "diferente", "🔀"), w("but", "pero", "↩️"), w("more than", "más que", "➕")],
  },
  change: {
    title: p("Words for change", "Palabras de cambio"),
    words: [w("warmer", "más cálido", "🔥"), w("cooler", "más frío", "❄️"), w("brighter", "más brillante", "☀️"), w("darker", "más oscuro", "🌑"), w("softer", "más suave", "☁️"), w("sharper", "más nítido", "✂️")],
  },
  colors: {
    title: p("Colors", "Colores"),
    words: [w("red", "rojo", "🔴"), w("blue", "azul", "🔵"), w("yellow", "amarillo", "🟡"), w("green", "verde", "🟢"), w("orange", "anaranjado", "🟠"), w("black", "negro", "⚫")],
  },
  shapes: {
    title: p("Shapes", "Formas"),
    words: [w("circle", "círculo", "⚪"), w("square", "cuadrado", "⬜"), w("triangle", "triángulo", "🔺"), w("star", "estrella", "⭐")],
  },
  verbs: {
    title: p("Action words for a question", "Verbos para una pregunta"),
    words: [w("paint", "pintar", "🎨"), w("make", "hacer", "🛠️"), w("use", "usar", "✋"), w("choose", "elegir", "👉"), w("feel", "sentir", "💛")],
  },
});

/** One kit per activity: which word groups, which frames, and an example about a different picture. */
export const KITS = Object.freeze({
  room: {
    groups: ["describe", "place", "feel", "reason"],
    frames: [],
    example: p("I see a small red boat in the middle. I think it is calm because the water is flat.", "Veo un bote rojo pequeño en el centro. Creo que hay calma porque el agua está quieta."),
  },
  mystery: {
    groups: ["reason", "describe", "colors"],
    frames: [p("I think it is ___ because I see ___.", "Creo que es ___ porque veo ___."), p("The clue says ___, so it is ___.", "La pista dice ___, así que es ___.")],
    example: p("The clue says snow, so it is the winter picture.", "La pista dice nieve, así que es la imagen de invierno."),
  },
  hunt: {
    groups: ["place", "describe"],
    frames: [p("I found the ___.", "Encontré ___."), p("The ___ is next to the ___.", "___ está al lado de ___.")],
    example: p("I found the bird. It is at the top.", "Encontré el pájaro. Está arriba."),
  },
  match: {
    groups: ["reason"],
    frames: [p("This is a ___.", "Esto es ___."), p("These go together because ___.", "Estas van juntas porque ___.")],
    example: p("These go together because the picture shows a boat.", "Estas van juntas porque la imagen muestra un bote."),
  },
  barrier: {
    groups: ["colors", "shapes", "place"],
    frames: [p("There is a ___ ___.", "Hay un ___ ___."), p("The ___ is on the left.", "El ___ está a la izquierda."), p("The ___ is on the right.", "El ___ está a la derecha.")],
    example: p("There is a big red circle on the left.", "Hay un círculo rojo grande a la izquierda."),
  },
  remix: {
    groups: ["change", "feel", "reason"],
    frames: [p("Now it looks ___ because ___.", "Ahora se ve ___ porque ___."), p("Before, it was ___. Now, it is ___.", "Antes era ___. Ahora es ___.")],
    example: p("Now the garden looks warmer because I added more orange.", "Ahora el jardín se ve más cálido porque agregué más anaranjado."),
  },
  exhibit: {
    groups: ["compare", "feel", "reason"],
    frames: [p("I chose ___, ___ and ___ because ___.", "Elegí ___, ___ y ___ porque ___."), p("They both show ___.", "Las dos muestran ___.")],
    example: p("I chose these because they all show water.", "Elegí estas porque todas muestran agua."),
  },
  chat: {
    groups: ["describe", "feel", "reason"],
    frames: [p("I see ___.", "Veo ___."), p("It makes me feel ___ because ___.", "Me hace sentir ___ porque ___."), p("I like ___ because ___.", "Me gusta ___ porque ___.")],
    example: p("It makes me feel calm because the colors are soft.", "Me hace sentir en calma porque los colores son suaves."),
  },
  curator: {
    groups: ["place", "describe", "reason"],
    frames: [p("There is a ___ in the ___.", "Hay ___ en ___."), p("It looks ___ because ___.", "Se ve ___ porque ___.")],
    example: p("There is a tall tree on the left. Its leaves look dark.", "Hay un árbol alto a la izquierda. Sus hojas se ven oscuras."),
  },
  holo: {
    groups: ["describe", "place", "feel"],
    frames: [p("This artwork shows ___.", "Esta obra muestra ___."), p("It feels ___ because ___.", "Se siente ___ porque ___.")],
    example: p("This artwork shows a busy street. It feels happy because people are smiling.", "Esta obra muestra una calle llena de gente. Se siente feliz porque las personas sonríen."),
  },
  journal: {
    groups: ["feel", "reason", "describe"],
    frames: [p("My favorite artwork is ___ because ___.", "Mi obra favorita es ___ porque ___."), p("Today I learned the word ___.", "Hoy aprendí la palabra ___.")],
    example: p("Today I learned the word bright.", "Hoy aprendí la palabra bright."),
  },
  "artist:brush": {
    groups: ["place", "describe"],
    frames: [p("I see ___.", "Veo ___."), p("There is a ___ at the top.", "Hay ___ arriba."), p("In the middle, I notice ___.", "En el centro, noto ___.")],
    example: p("I see a red boat. There is a bird at the top.", "Veo un bote rojo. Hay un pájaro arriba."),
  },
  "artist:wake": {
    groups: ["feel", "reason"],
    frames: [p("I think ___ because ___.", "Creo que ___ porque ___."), p("I would ___.", "Yo ___."), p("I feel ___ when ___.", "Me siento ___ cuando ___.")],
    example: p("I think you are kind because you help the birds.", "Creo que eres amable porque ayudas a los pájaros."),
  },
  "artist:ask": {
    groups: ["verbs"],
    frames: [p("Why did you ___?", "¿Por qué ___?"), p("How did you make the ___?", "¿Cómo hiciste ___?"), p("What colors did you use for the ___?", "¿Qué colores usaste para ___?"), p("When did you ___?", "¿Cuándo ___?")],
    example: p("How did you make the water?", "¿Cómo hiciste el agua?"),
  },
  "artist:become:0": {
    groups: [],
    frames: [p("My name is ___. I am from ___.", "Me llamo ___. Soy de ___."), p("I lived in ___.", "Viví en ___.")],
  },
  "artist:become:1": {
    groups: [],
    frames: [p("I made it with ___.", "Lo hice con ___."), p("First, I ___. Then, I ___.", "Primero, ___. Luego, ___."), p("I used my ___ to ___.", "Usé mi ___ para ___.")],
  },
  "artist:become:2": {
    groups: ["feel"],
    frames: [p("I made it because ___.", "Lo hice porque ___."), p("I want people to feel ___.", "Quiero que la gente sienta ___.")],
  },
  "artist:card": {
    groups: ["feel", "reason"],
    frames: [p("I would hang it in ___ because ___.", "La colgaría en ___ porque ___."), p("People there would feel ___ because ___.", "La gente allí se sentiría ___ porque ___.")],
    example: p("I would hang it in a library because it is a quiet picture.", "La colgaría en una biblioteca porque es una imagen tranquila."),
  },
});

const YOUNG = ["K", "1"];

/**
 * The help for one activity at one tier: { tier, groups: [{title, words}], frames, example, open }.
 * `extra` adds a first word group made from the artwork itself ({ title, words: [{en, es, pic?}] }).
 */
export function languageHelp(kitId, band, tier, { extra = null, example = null } = {}) {
  const kit = KITS[kitId];
  const most = YOUNG.includes(band) ? 4 : 7;
  const groups = [...(extra?.words.length ? [extra] : []), ...kit.groups.map((g) => WORD_GROUPS[g])];
  return {
    tier,
    open: tier > 1,
    groups: groups.map((g) => ({ title: g.title, words: g.words.slice(0, most) })),
    // Stretch students write their own sentences: no frames and no example, only words on request.
    frames: tier > 1 ? kit.frames.slice(0, YOUNG.includes(band) ? 2 : 4) : [],
    example: tier === 3 ? example || kit.example || null : null,
  };
}

/** The words of one real artwork for a station, or null. Naming what is there is the task at "Bring it back", so only Starter sees those words. */
export function artistWords(work, step, tier, q = 0) {
  const seen = { title: p("Words for this artwork", "Palabras de esta obra"), words: work.regions.map((r) => r.label) };
  if (step === "brush") return tier === 3 ? seen : null;
  if (step === "wake" || step === "ask" || step === "card") return seen;
  // Facts are matching words ("remy", "dutch"); the student needs them as the artist said them.
  const line = VISITOR[q].intents.map((i) => work.answers[i].en).join(" ");
  const words = factsFor(work, q)
    .filter((f) => f.length > 2)
    .map((f) => line.match(new RegExp(`(?<![\\p{L}])${f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "iu"))?.[0])
    .filter(Boolean);
  return { title: p("True words from the interview", "Palabras verdaderas de la entrevista"), words: [...new Set(words)].map((en) => ({ en, es: "" })) };
}

/** What another artist says to the same visitor: an example of the form, never this artwork's answer. */
export function artistExample(work, q) {
  const other = WORKS[(WORKS.findIndex((x) => x.id === work.id) + 7) % WORKS.length];
  const line = other.answers[VISITOR[q].intents[0]];
  return { en: `${other.artist}: “${line.en}”`, es: `${other.artist}: «${line.es}»` };
}
