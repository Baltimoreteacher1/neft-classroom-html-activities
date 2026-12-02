// Learn English in every class (/subjects): the authored half of the subject pages. Pure data and pure helpers,
// no DOM and no storage, so tools/lp-subjects.test.mjs can check every string and every link.
//
// The practice lists come from content/subjects-index.json (tools/generate-lp-subjects.mjs), which only reads content
// the site already has. What is authored here is what a subject page adds on top: the WIDA ELD content standard the
// subject sits under, the key language uses students practise in that class, sentence frames at the site's three
// support choices (A more support, B some support, C more on my own: the same labels as the Student Hub; they are
// classroom choices, never WIDA proficiency levels), and conversation starters a family can use in any language.
//
// Spanish strings are teacher-drafted and not yet reviewed by a native speaker (docs/language-page/subjects.md).
// Student lines use tú; lines addressed to family members use ustedes, the register of the family homework guide.

export const SUBJECT_IDS = ["math", "science", "social-studies", "ela"];

/** Lab bands that count as early grades (K, 1, 2–3): simpler frames, picture-first practice. */
export const EARLY_BANDS = ["K", "1", "2-3"];
export const isEarly = (band) => EARLY_BANDS.includes(band);

const F = (en, es) => [en, es];

export const SUBJECTS = [
  {
    id: "math",
    name: F("Math", "Matemáticas"),
    eld: F(
      "WIDA ELD Standard 3: Language for Mathematics",
      "Estándar 3 de WIDA: lenguaje para matemáticas",
    ),
    line: F(
      "Explain how you solved it and why it works.",
      "Explica cómo lo resolviste y por qué funciona.",
    ),
    uses: [
      F("Explain how you solved a problem", "Explicar cómo resolviste un problema"),
      F(
        "Argue that a strategy or answer makes sense",
        "Argumentar que una estrategia o respuesta tiene sentido",
      ),
    ],
    frames: {
      early: {
        A: [
          F("I see ___.", "Veo ___."),
          F("I have ___. I need ___ more.", "Tengo ___. Necesito ___ más."),
        ],
        B: [
          F("First I ___. Then I ___.", "Primero ___. Después ___."),
          F("I counted ___, so the answer is ___.", "Conté ___, así que la respuesta es ___."),
        ],
        C: [
          F("I know it is ___ because ___.", "Sé que es ___ porque ___."),
          F("Another way to show it is ___.", "Otra forma de mostrarlo es ___."),
        ],
      },
      upper: {
        A: [
          F("The answer is ___ because ___.", "La respuesta es ___ porque ___."),
          F("First I ___. Next I ___.", "Primero ___. Luego ___."),
        ],
        B: [
          F("I solved it by ___, so ___.", "Lo resolví ___, así que ___."),
          F("I know ___ because the model shows ___.", "Sé que ___ porque el modelo muestra ___."),
        ],
        C: [
          F(
            "My strategy works because ___. Another way is ___.",
            "Mi estrategia funciona porque ___. Otra forma es ___.",
          ),
          F(
            "I agree with ___, but I would change ___ because ___.",
            "Estoy de acuerdo con ___, pero cambiaría ___ porque ___.",
          ),
        ],
      },
    },
    home: [
      F(
        "What problem did you solve today? Show me how.",
        "¿Qué problema resolviste hoy? Muéstrame cómo.",
      ),
      F(
        "Where do we use numbers at home: cooking, shopping, time?",
        "¿Dónde usamos números en casa: al cocinar, al comprar, con la hora?",
      ),
      F(
        "Teach me one math word in English. What is it in our language?",
        "Enséñame una palabra de matemáticas en inglés. ¿Cómo se dice en nuestro idioma?",
      ),
    ],
    deeper: ["teach-back", "learn-cycle"],
  },
  {
    id: "science",
    name: F("Science", "Ciencias"),
    eld: F(
      "WIDA ELD Standard 4: Language for Science",
      "Estándar 4 de WIDA: lenguaje para ciencias",
    ),
    line: F(
      "Say what you notice, then use evidence to explain it.",
      "Di lo que observas y usa evidencia para explicarlo.",
    ),
    uses: [
      F("Explain what happens and why", "Explicar qué pasa y por qué"),
      F(
        "Argue a claim with evidence from data",
        "Argumentar una afirmación con evidencia de los datos",
      ),
    ],
    frames: {
      early: {
        A: [F("I see ___.", "Veo ___."), F("It is ___.", "Es ___.")],
        B: [
          F("I notice ___. I wonder ___.", "Observo ___. Me pregunto ___."),
          F("First it was ___. Now it is ___.", "Primero era ___. Ahora es ___."),
        ],
        C: [
          F("I think ___ will happen because ___.", "Creo que pasará ___ porque ___."),
          F("It changed because ___.", "Cambió porque ___."),
        ],
      },
      upper: {
        A: [
          F("I observe ___.", "Observo ___."),
          F("I think ___ because ___.", "Creo que ___ porque ___."),
        ],
        B: [
          F("The evidence shows ___, so ___.", "La evidencia muestra ___, así que ___."),
          F("When ___ increases, ___.", "Cuando aumenta ___, ___."),
        ],
        C: [
          F(
            "My claim is ___. The data show ___. This means ___.",
            "Mi afirmación es ___. Los datos muestran ___. Esto significa ___.",
          ),
          F(
            "One reason my claim might be wrong is ___.",
            "Una razón por la que mi afirmación podría estar equivocada es ___.",
          ),
        ],
      },
    },
    home: [
      F(
        "What did you notice or test in science today?",
        "¿Qué observaste o probaste hoy en ciencias?",
      ),
      F(
        "What do you think will happen if we leave ice on the counter? Why?",
        "¿Qué crees que pasará si dejamos hielo en la mesa? ¿Por qué?",
      ),
      F(
        "Is there something in our kitchen, garden or street that works like what you learned?",
        "¿Hay algo en nuestra cocina, jardín o calle que funcione como lo que aprendiste?",
      ),
    ],
    deeper: ["exhibition", "conversation", "simulations", "teach-back", "learn-cycle"],
  },
  {
    id: "social-studies",
    name: F("Social Studies", "Estudios sociales"),
    eld: F(
      "WIDA ELD Standard 5: Language for Social Studies",
      "Estándar 5 de WIDA: lenguaje para estudios sociales",
    ),
    line: F(
      "Explain causes and effects, and use sources to back up your ideas.",
      "Explica causas y efectos, y usa fuentes para apoyar tus ideas.",
    ),
    uses: [
      F("Explain why something happened", "Explicar por qué pasó algo"),
      F("Argue a position using a source", "Argumentar una postura usando una fuente"),
    ],
    frames: {
      early: {
        A: [F("This is a ___.", "Este es un ___."), F("A ___ helps us.", "Un ___ nos ayuda.")],
        B: [
          F("A ___ helps people by ___.", "Un ___ ayuda a la gente cuando ___."),
          F("Long ago ___. Now ___.", "Hace mucho tiempo ___. Ahora ___."),
        ],
        C: [
          F("The rule is ___ because ___.", "La regla es ___ porque ___."),
          F("In my community, ___.", "En mi comunidad, ___."),
        ],
      },
      upper: {
        A: [
          F("This happened because ___.", "Esto pasó porque ___."),
          F("One cause was ___. One effect was ___.", "Una causa fue ___. Un efecto fue ___."),
        ],
        B: [
          F("The source says ___, which suggests ___.", "La fuente dice ___, lo que sugiere ___."),
          F(
            "People in ___ needed ___, so they ___.",
            "La gente de ___ necesitaba ___, así que ___.",
          ),
        ],
        C: [
          F(
            "From ___'s point of view, ___. However, ___.",
            "Desde el punto de vista de ___, ___. Sin embargo, ___.",
          ),
          F(
            "I think it was fair/unfair because ___. One source supports this: ___.",
            "Creo que fue justo/injusto porque ___. Una fuente lo apoya: ___.",
          ),
        ],
      },
    },
    home: [
      F(
        "What place, time or group of people did you learn about?",
        "¿Sobre qué lugar, época o grupo de personas aprendiste?",
      ),
      F("Was it fair? Why or why not?", "¿Fue justo? ¿Por qué sí o por qué no?"),
      F(
        "Is there a story from our family or our first country that is like this?",
        "¿Hay una historia de nuestra familia o de nuestro primer país que se parezca a esto?",
      ),
    ],
    deeper: ["teach-back", "claim-check", "learn-cycle", "time-machine"],
  },
  {
    id: "ela",
    name: F("English Language Arts", "Artes del lenguaje en inglés"),
    eld: F(
      "WIDA ELD Standard 2: Language for Language Arts",
      "Estándar 2 de WIDA: lenguaje para artes del lenguaje",
    ),
    line: F(
      "Talk and write about stories and texts, using words from the text.",
      "Habla y escribe sobre cuentos y textos con palabras del texto.",
    ),
    uses: [
      F("Narrate and retell what happened", "Narrar y volver a contar lo que pasó"),
      F(
        "Explain and argue using evidence from the text",
        "Explicar y argumentar con evidencia del texto",
      ),
    ],
    frames: {
      early: {
        A: [
          F("The story is about ___.", "El cuento trata de ___."),
          F("I like ___.", "Me gusta ___."),
        ],
        B: [
          F("First ___. Then ___. At the end ___.", "Primero ___. Después ___. Al final ___."),
          F("The character feels ___.", "El personaje se siente ___."),
        ],
        C: [
          F("The character feels ___ because ___.", "El personaje se siente ___ porque ___."),
          F("My favorite part is ___ because ___.", "Mi parte favorita es ___ porque ___."),
        ],
      },
      upper: {
        A: [
          F("The text is about ___.", "El texto trata de ___."),
          F("At first ___. Later ___.", "Al principio ___. Más tarde ___."),
        ],
        B: [
          F("In the text, it says ___. This shows ___.", "En el texto dice ___. Esto muestra ___."),
          F("The character changes from ___ to ___.", "El personaje cambia de ___ a ___."),
        ],
        C: [
          F("The author ___ in order to ___.", "El autor ___ para ___."),
          F(
            "One detail that supports the theme is ___ because ___.",
            "Un detalle que apoya el tema es ___ porque ___.",
          ),
        ],
      },
    },
    home: [
      F(
        "What is your book or story about? Who is in it?",
        "¿De qué trata tu libro o cuento? ¿Quién aparece?",
      ),
      F(
        "How did a character feel? How do you know?",
        "¿Cómo se sintió un personaje? ¿Cómo lo sabes?",
      ),
      F(
        "Tell me a family story in our language. Then tell it to me in English.",
        "Cuéntame una historia de la familia en nuestro idioma. Después cuéntamela en inglés.",
      ),
    ],
    deeper: ["reading-room", "mentor", "twr", "book-studio", "learn-cycle"],
  },
];

export const SUBJECT_BY_ID = Object.fromEntries(SUBJECTS.map((s) => [s.id, s]));

/** Destinations that are grades 3–8 rooms; K, 1 and 2–3 have their own early hub, so they get the Book Studio only. */
export function deeperFor(subject, band, destById) {
  const ids = isEarly(band) ? ["book-studio"] : subject.deeper;
  return ids
    .map((id) => destById[id])
    .filter((d) => d && (!d.bands?.length || d.bands.includes(band)));
}

/** The link for one practice item from content/subjects-index.json (each kind is an existing lab route). */
export function practiceHref(base, item, band) {
  const g = `grades=${encodeURIComponent(band)}`;
  switch (item.kind) {
    case "speak":
      return `${base}/speak/${item.id}?${g}`;
    case "write":
      return `${base}/write/${item.id}?${g}`;
    case "mission":
      return `${base}/missions/${item.id}?${g}`;
    case "reading":
      return `${base}/subject-reading/${item.id}?${g}`;
    case "cycle":
      return `${base}/learn-cycle/${item.id}?${g}`;
    case "activity":
      return `${base}/${item.domain}/${item.level}/${item.id}?${g}`;
    default:
      throw new Error(`subjects: unknown practice kind "${item.kind}"`);
  }
}

export const PRACTICE_KIND = {
  speak: { icon: "speaking", label: F("Speaking task", "Tarea de hablar") },
  write: { icon: "writing", label: F("Writing task", "Tarea de escribir") },
  mission: { icon: "mission", label: F("Mission", "Misión") },
  reading: { icon: "library", label: F("Reading investigation", "Investigación de lectura") },
  cycle: { icon: "growth", label: F("Full lesson", "Lección completa") },
  activity: { icon: "checkin", label: F("Practice", "Práctica") },
};

/** Practice for one band and subject, deepest first (lessons and missions, then studio tasks, then short practice). */
const KIND_ORDER = ["cycle", "mission", "reading", "write", "speak", "activity"];
export function orderedPractice(list = []) {
  return [...list].sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind));
}

/** Math Literacy Studio links for one skill (existing student and family routes, src/views/math-literacy.js). */
export const mathSkillLinks = (base, id) => ({
  learn: `${base}/math-literacy/learn/${id}/reading-lab`,
  play: `${base}/math-literacy/play/${id}/auto`,
  family: `${base}/math-literacy/family/${id}`,
});

/** Grades a Math Literacy skill grade number reads as. */
export const mathGradeLabel = (g) =>
  g === 0 ? F("Kindergarten", "Kínder") : F(`Grade ${g}`, `Grado ${g}`);
