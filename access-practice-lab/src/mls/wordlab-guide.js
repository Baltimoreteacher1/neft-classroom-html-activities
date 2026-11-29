// Word Problem Lab: reading strategies (data) and written-response guidance by support level. Pure (no DOM).
// The five levels are SUPPORT levels a teacher or a learner picks. They are never a diagnosis, a score, or a label for a student, and
// they do not predict any WIDA or ACCESS result. Level wording comes from the Studio's own bands (lang.js).
import { allTerms } from "../../../math/fluency-lab/language-terms.js";
import { BANDS } from "./lang.js";
import { TERM_ES } from "./wordlab-terms-es.js";

const pair = (en, es) => ({ en, es });

// ---------------------------------------------------------------------------------------------------------------- strategies
/** The reading strategies, as data. `group: "read"` are the three reads of the routine; the rest are tools used between them. */
export const STRATEGIES = [
  {
    id: "read1",
    group: "read",
    n: 1,
    title: pair("Read 1: the story", "Lectura 1: la historia"),
    ask: pair("What is happening?", "¿Qué está pasando?"),
    text: pair(
      "Read the whole problem once without picking up numbers. Who is in it? What are they doing?",
      "Lee todo el problema una vez sin buscar números. ¿Quién sale? ¿Qué hace?",
    ),
    frames: [
      pair("This problem is about ___.", "Este problema trata de ___."),
      pair("First ___, then ___.", "Primero ___, luego ___."),
    ],
  },
  {
    id: "read2",
    group: "read",
    n: 2,
    title: pair("Read 2: the math", "Lectura 2: las matemáticas"),
    ask: pair("Which numbers and units?", "¿Qué números y qué unidades?"),
    text: pair(
      "Read again. Mark each number the problem needs and the unit that goes with it. Say what each number stands for.",
      "Lee otra vez. Marca cada número que el problema necesita y la unidad que lo acompaña. Di qué representa cada número.",
    ),
    frames: [
      pair("The number ___ is ___ (unit).", "El número ___ es ___ (unidad)."),
      pair("___ stands for ___.", "___ representa ___."),
    ],
  },
  {
    id: "read3",
    group: "read",
    n: 3,
    title: pair("Read 3: the question", "Lectura 3: la pregunta"),
    ask: pair("What am I asked to find?", "¿Qué me piden hallar?"),
    text: pair(
      "Read the last sentence. Mark the question. Mark the clue words that tell how the amounts are related.",
      "Lee la última oración. Marca la pregunta. Marca las palabras clave que dicen cómo se relacionan las cantidades.",
    ),
    frames: [
      pair("I am asked to find ___.", "Me piden hallar ___."),
      pair("The word ___ tells me ___.", "La palabra ___ me dice ___."),
    ],
  },
  {
    id: "cross",
    group: "tool",
    title: pair("Cross out what you do not need", "Tacha lo que no necesitas"),
    ask: pair("Does the problem use this?", "¿El problema usa esto?"),
    text: pair(
      "Some sentences add details that do not help. Cross them out so they do not distract you. If you are not sure, keep it.",
      "Algunas oraciones agregan detalles que no ayudan. Táchalas para que no te distraigan. Si no estás seguro o segura, déjala.",
    ),
    frames: [pair("I do not need ___ because ___.", "No necesito ___ porque ___.")],
  },
  {
    id: "own",
    group: "tool",
    title: pair("Say it in your own words", "Dilo con tus propias palabras"),
    ask: pair("Can I tell it to a partner?", "¿Puedo contárselo a un compañero?"),
    text: pair(
      "Retell the problem to a partner or to yourself, in English or in your home language, without looking.",
      "Cuenta el problema a un compañero o a ti mismo, en inglés o en tu idioma, sin mirar.",
    ),
    frames: [
      pair("In my own words, ___.", "Con mis propias palabras, ___."),
      pair("We know ___. We need to find ___.", "Sabemos ___. Necesitamos hallar ___."),
    ],
  },
  {
    id: "draw",
    group: "tool",
    title: pair("Draw or build it", "Dibújalo o constrúyelo"),
    ask: pair("What does it look like?", "¿Cómo se ve?"),
    text: pair(
      "Make a quick picture, tape, table, or number line. Label it with the numbers and units.",
      "Haz un dibujo rápido, una cinta, una tabla o una recta numérica. Rotúlalo con los números y las unidades.",
    ),
    frames: [pair("My picture shows ___.", "Mi dibujo muestra ___.")],
  },
  {
    id: "estimate",
    group: "tool",
    title: pair("Estimate first", "Estima primero"),
    ask: pair(
      "About how big should the answer be?",
      "¿Más o menos qué tan grande debe ser la respuesta?",
    ),
    text: pair(
      "Round the numbers and decide if the answer should be bigger or smaller than the numbers in the story.",
      "Redondea los números y decide si la respuesta debe ser mayor o menor que los números de la historia.",
    ),
    frames: [
      pair(
        "I think the answer is about ___ because ___.",
        "Creo que la respuesta es más o menos ___ porque ___.",
      ),
    ],
  },
  {
    id: "check",
    group: "tool",
    title: pair("Check with the units", "Comprueba con las unidades"),
    ask: pair("Does my answer make sense?", "¿Tiene sentido mi respuesta?"),
    text: pair(
      "Read the question again. Is your answer the right kind of thing (the right unit)? Is it close to your estimate? Put it back in the story.",
      "Lee la pregunta otra vez. ¿Tu respuesta es del tipo correcto (la unidad correcta)? ¿Se acerca a tu estimación? Ponla de nuevo en la historia.",
    ),
    frames: [
      pair("My answer makes sense because ___.", "Mi respuesta tiene sentido porque ___."),
      pair(
        "The unit is ___ and the question asks about ___.",
        "La unidad es ___ y la pregunta es sobre ___.",
      ),
    ],
  },
];
export const STRATEGY = Object.fromEntries(STRATEGIES.map((s) => [s.id, s]));

/** The stepper: the three reads, then plan, solve, check, and the optional written response. */
export const STEPS = [
  {
    id: "read1",
    strategies: ["read1", "own"],
    title: pair("Read 1", "Lectura 1"),
    sub: pair("Story", "Historia"),
  },
  {
    id: "read2",
    strategies: ["read2", "cross"],
    title: pair("Read 2", "Lectura 2"),
    sub: pair("Math", "Matemáticas"),
  },
  {
    id: "read3",
    strategies: ["read3"],
    title: pair("Read 3", "Lectura 3"),
    sub: pair("Question", "Pregunta"),
  },
  {
    id: "plan",
    strategies: ["draw", "estimate"],
    title: pair("Plan", "Plan"),
    sub: pair("Draw and estimate", "Dibuja y estima"),
  },
  {
    id: "solve",
    strategies: [],
    title: pair("Solve", "Resolver"),
    sub: pair("Answer", "Respuesta"),
  },
  {
    id: "check",
    strategies: ["check"],
    title: pair("Check", "Comprobar"),
    sub: pair("Units and sense", "Unidades y sentido"),
  },
  {
    id: "write",
    strategies: [],
    title: pair("Write", "Escribir"),
    sub: pair("Optional", "Opcional"),
    optional: true,
  },
];

// ---------------------------------------------------------------------------------------------------------------- vocabulary
const FLUENCY_ES = new Map(
  allTerms().flatMap((t) => [
    [t.en.toLowerCase(), t.es],
    [t.id.replace(/-/g, " "), t.es],
  ]),
);
/** Spanish for a skill vocabulary term: the Studio's cognate, then the Fluency Lab term bank, then the hand-written supplement. */
export const termEs = (v) =>
  v.cognateEs || FLUENCY_ES.get(String(v.term).toLowerCase()) || TERM_ES.get(v.term) || "";
/** Up to `n` of a skill's terms, content words first, as { en, es } with Spanish always present. */
export function skillTerms(skill, n = 8) {
  const rank = { content: 0, comparison: 1, "multiple-meaning": 2 };
  return [...(skill.vocab || [])]
    .map((v, i) => ({ v, i }))
    .sort((a, b) => (rank[a.v.kind] ?? 3) - (rank[b.v.kind] ?? 3) || a.i - b.i)
    .map(({ v }) => ({ en: v.term, es: termEs(v) }))
    .filter((t) => t.es)
    .slice(0, n);
}

const FUNCTION_WORDS = [
  pair("is", "es"),
  pair("are", "son"),
  pair("more", "más"),
  pair("fewer", "menos"),
  pair("same", "igual"),
  pair("each", "cada"),
  pair("in all", "en total"),
  pair("left", "quedan"),
];
export const CONNECTORS = [
  pair("because", "porque"),
  pair("so", "entonces"),
  pair("if ... then", "si ... entonces"),
  pair("first", "primero"),
  pair("then", "luego"),
  pair("but", "pero"),
  pair("since", "ya que"),
  pair("therefore", "por lo tanto"),
];

// ---------------------------------------------------------------------------------------------------------------- levels
/** Support level 1-5 to the Studio band it uses: 1-2 beginning, 3-4 developing, 5 expanding to advanced. */
export const BAND_FOR_LEVEL = { 1: "1-2", 2: "1-2", 3: "3-4", 4: "3-4", 5: "5-6" };
export const LEVEL_NOTE = pair(
  "These are support levels that a teacher or a learner picks. They are not a score, they do not measure language proficiency, and they never label a student. Change the level any time.",
  "Estos son niveles de apoyo que elige un docente o el propio estudiante. No son una puntuación, no miden el dominio del idioma y nunca clasifican a un estudiante. Se puede cambiar el nivel en cualquier momento.",
);

const LEVELS = {
  1: {
    name: pair(
      "Level 1: words, a picture and one sentence",
      "Nivel 1: palabras, un dibujo y una oración",
    ),
    what: pair(
      "Use the word bank, draw and label a picture, then finish one sentence.",
      "Usa el banco de palabras, dibuja y rotula una imagen, y completa una oración.",
    ),
  },
  2: {
    name: pair(
      "Level 2: sentence frames with a word bank",
      "Nivel 2: marcos de oraciones con banco de palabras",
    ),
    what: pair(
      "Finish the sentence frames. Use words from the word bank.",
      "Completa los marcos de oraciones. Usa palabras del banco de palabras.",
    ),
  },
  3: {
    name: pair("Level 3: frames with joining words", "Nivel 3: marcos con palabras de enlace"),
    what: pair(
      "Join your ideas with because, so, and if ... then.",
      "Une tus ideas con porque, entonces y si ... entonces.",
    ),
  },
  4: {
    name: pair("Level 4: a paragraph in three parts", "Nivel 4: un párrafo en tres partes"),
    what: pair(
      "Write a claim, then evidence from the problem, then your reasoning.",
      "Escribe una afirmación, luego la evidencia del problema y después tu razonamiento.",
    ),
  },
  5: {
    name: pair(
      "Level 5: open response with success criteria",
      "Nivel 5: respuesta abierta con criterios de éxito",
    ),
    what: pair(
      "Explain in your own words. Use the success criteria and the precision checklist.",
      "Explica con tus propias palabras. Usa los criterios de éxito y la lista de precisión.",
    ),
  },
};
export const LEVEL_IDS = [1, 2, 3, 4, 5];
export const bandForLevel = (level) => BAND_FOR_LEVEL[Number(level)] ?? "3-4";

const fill = (text, t) => text.replace(/\{t1\}/g, t[0]).replace(/\{t2\}/g, t[1]);
const both = (en, es, t1, t2) => ({ en: fill(en, [t1.en, t2.en]), es: fill(es, [t1.es, t2.es]) });

/**
 * Written-response guidance for one skill at one support level. Always returns English and Spanish:
 *   { level, band, bandLabel, name, what, prompt, picture, wordBank: [{en, es}], connectors, frames: [{en, es}], paragraph: [{part, frame}],
 *     criteria, precision, checklist, note }
 * Frames use the skill's own vocabulary and contain no numbers, so a frame can never state an answer.
 */
export function responseGuidance(skill, level = 3) {
  const L = LEVEL_IDS.includes(Number(level)) ? Number(level) : 3;
  const terms = skillTerms(skill, 8);
  const t1 = terms[0] ?? pair("answer", "respuesta");
  const t2 = terms[1] ?? terms[0] ?? pair("unit", "unidad");
  const f = (en, es) => both(en, es, t1, t2);
  const band = BANDS[bandForLevel(L)];
  const out = {
    level: L,
    band: band.id,
    bandLabel: band.label,
    name: LEVELS[L].name,
    what: LEVELS[L].what,
    note: LEVEL_NOTE,
    prompt: pair(
      "Explain how you solved the problem and why your answer makes sense.",
      "Explica cómo resolviste el problema y por qué tu respuesta tiene sentido.",
    ),
    picture: null,
    wordBank: [],
    connectors: [],
    frames: [],
    paragraph: [],
    criteria: [],
    precision: [],
    checklist: [],
  };
  if (L === 1) {
    out.picture = pair(
      "Draw a picture or a quick sketch. Label it with words from the word bank.",
      "Dibuja una imagen o un bosquejo rápido. Rotúlalo con palabras del banco de palabras.",
    );
    out.wordBank = [...terms.slice(0, 6), ...FUNCTION_WORDS];
    out.frames = [pair("The answer is ___ ___.", "La respuesta es ___ ___.")];
    out.checklist = [
      pair("I drew a picture and labeled it.", "Dibujé una imagen y la rotulé."),
      pair("I used a word from the word bank.", "Usé una palabra del banco de palabras."),
      pair(
        "My sentence says the answer and the unit.",
        "Mi oración dice la respuesta y la unidad.",
      ),
    ];
  } else if (L === 2) {
    out.wordBank = [...terms.slice(0, 8), ...FUNCTION_WORDS.slice(0, 4)];
    out.frames = [
      pair("I need to find ___.", "Necesito hallar ___."),
      f("I used {t1} to ___.", "Usé {t1} para ___."),
      pair("First I ___. Then I ___.", "Primero ___. Luego ___."),
      pair("The answer is ___ ___.", "La respuesta es ___ ___."),
    ];
    out.checklist = [
      pair("I said what I need to find.", "Dije qué necesito hallar."),
      pair("I said what I did.", "Dije lo que hice."),
      pair(
        "I used at least one word from the word bank.",
        "Usé al menos una palabra del banco de palabras.",
      ),
      pair("My answer has the unit.", "Mi respuesta tiene la unidad."),
    ];
  } else if (L === 3) {
    out.wordBank = terms.slice(0, 6);
    out.connectors = CONNECTORS.slice(0, 6);
    out.frames = [
      f(
        "I knew to use {t1} because the problem says ___, so I ___.",
        "Supe que debía usar {t1} porque el problema dice ___, entonces ___.",
      ),
      pair("If ___, then ___.", "Si ___, entonces ___."),
      f(
        "First I ___, so I could ___. Then I used {t2} to ___.",
        "Primero ___, así que pude ___. Luego usé {t2} para ___.",
      ),
      pair("My answer makes sense because ___.", "Mi respuesta tiene sentido porque ___."),
    ];
    out.checklist = [
      pair(
        "I used because, so, or if ... then at least twice.",
        "Usé porque, entonces o si ... entonces al menos dos veces.",
      ),
      pair(
        "I said which words in the problem told me what to do.",
        "Dije qué palabras del problema me indicaron qué hacer.",
      ),
      pair("I named the unit in my answer.", "Nombré la unidad en mi respuesta."),
      pair("I said why my answer makes sense.", "Dije por qué mi respuesta tiene sentido."),
    ];
  } else if (L === 4) {
    out.wordBank = terms.slice(0, 4);
    out.connectors = CONNECTORS;
    out.paragraph = [
      {
        part: pair("Claim", "Afirmación"),
        frame: pair("My answer is ___ ___.", "Mi respuesta es ___ ___."),
      },
      {
        part: pair("Evidence", "Evidencia"),
        frame: f(
          "The problem says ___. I used {t1} to ___, which gave ___.",
          "El problema dice ___. Usé {t1} para ___, lo que dio ___.",
        ),
      },
      {
        part: pair("Reasoning", "Razonamiento"),
        frame: f(
          "This makes sense because ___. The unit ___ matches the question, and {t2} ___.",
          "Esto tiene sentido porque ___. La unidad ___ coincide con la pregunta, y {t2} ___.",
        ),
      },
    ];
    out.checklist = [
      pair(
        "My claim is a full sentence with the unit.",
        "Mi afirmación es una oración completa con la unidad.",
      ),
      pair(
        "My evidence quotes or points to the problem.",
        "Mi evidencia cita o señala el problema.",
      ),
      pair(
        "My reasoning says why, with because or so.",
        "Mi razonamiento explica por qué, con porque o entonces.",
      ),
      pair(
        "I used at least two math words from this skill.",
        "Usé al menos dos palabras de matemáticas de esta habilidad.",
      ),
    ];
  } else {
    out.criteria = [
      pair("Say the answer with its unit.", "Di la respuesta con su unidad."),
      pair(
        "Point to the evidence in the problem: what each number stands for.",
        "Señala la evidencia en el problema: qué representa cada número.",
      ),
      f(
        "Explain your reasoning with precise language, including {t1} and {t2}.",
        "Explica tu razonamiento con lenguaje preciso, incluyendo {t1} y {t2}.",
      ),
      pair(
        "Show how you checked that the answer makes sense.",
        "Muestra cómo comprobaste que la respuesta tiene sentido.",
      ),
    ];
    out.precision = [
      pair(
        "Every number has a unit or a meaning.",
        "Cada número tiene una unidad o un significado.",
      ),
      pair(
        "I used the exact math words for this skill.",
        "Usé las palabras de matemáticas exactas de esta habilidad.",
      ),
      pair(
        "I said why each step works, not only what I did.",
        "Dije por qué funciona cada paso, no solo qué hice.",
      ),
      pair(
        "I checked my answer a second way or against my estimate.",
        "Comprobé mi respuesta de otra manera o con mi estimación.",
      ),
    ];
    out.checklist = [...out.criteria, ...out.precision];
    out.frames = [f("I can show that ___ because ___.", "Puedo mostrar que ___ porque ___.")];
  }
  return out;
}

/** What a strong written response includes, for teachers. No rubric, no score. */
export function strongResponse(skill) {
  const t = skillTerms(skill, 2);
  const names = t.length
    ? { en: t.map((x) => x.en).join(", "), es: t.map((x) => x.es).join(", ") }
    : pair("the skill's words", "las palabras de la habilidad");
  return {
    items: [
      pair("States the answer with its unit.", "Dice la respuesta con su unidad."),
      pair(
        "Names what the numbers stand for, using the problem.",
        "Nombra lo que representan los números, usando el problema.",
      ),
      pair(
        "Says which idea or operation was used and which words in the problem pointed to it.",
        "Dice qué idea u operación se usó y qué palabras del problema la señalaron.",
      ),
      {
        en: `Uses the skill's own words (for example ${names.en}).`,
        es: `Usa las palabras propias de la habilidad (por ejemplo ${names.es}).`,
      },
      pair(
        "Joins reasoning with because, so, or if ... then.",
        "Une el razonamiento con porque, entonces o si ... entonces.",
      ),
      pair("Checks that the answer makes sense.", "Comprueba que la respuesta tiene sentido."),
    ],
    byLevel: pair(
      "At support levels 1 and 2, a labeled picture and one complete sentence with the unit is a strong response. At levels 3 to 5, look for more of the items above. Read for the mathematical thinking first and the language second.",
      "En los niveles de apoyo 1 y 2, un dibujo rotulado y una oración completa con la unidad es una respuesta sólida. En los niveles 3 a 5, busca más de los puntos anteriores. Lee primero el pensamiento matemático y después el lenguaje.",
    ),
    note: LEVEL_NOTE,
  };
}
