// The two lessons anyone can play without setting anything up. Original content. Both run through the same schema and
// player as a teacher's own lesson. Spanish is a draft awaiting native-speaker review (human-required.md H-40).
import { buildLesson } from "../../../lp/assets/strategies/lesson/build.js";
import { cleanLesson } from "../../../lp/assets/strategies/lesson/schema.js";

const b = (en, es) => ({ en, es });
const label = (n) => ({ en: `Slide ${n}`, es: `Diapositiva ${n}` });
const AT = "2026-12-15T00:00:00.000Z";

export function sameTaste() {
  const parts = [
    {
      n: 1,
      label: label(1),
      title: "Same taste, bigger batch",
      lines: [
        "Grade 6 Mathematics",
        "Objective: Find equivalent ratios and explain why they are equivalent",
      ],
      notes: [],
      skipped: [],
    },
    {
      n: 2,
      label: label(2),
      title: "Punch for the class picnic",
      lines: ["The recipe uses 2 cups of concentrate for every 3 cups of water."],
      notes: [],
      skipped: [],
    },
    {
      n: 3,
      label: label(3),
      title: "A common mistake",
      lines: ["A student says: just add the same amount to both."],
      notes: [],
      skipped: [],
    },
  ];
  const l = buildLesson({ parts, id: "same-taste", grade: 6, subject: "math", now: AT });
  return cleanLesson({
    ...l,
    title: b("Same taste, bigger batch", "El mismo sabor, más cantidad"),
    goal: b(
      "Make a bigger batch that keeps the same taste.",
      "Hacer más cantidad con el mismo sabor.",
    ),
    language: b(
      "Explain how I know two ratios are equivalent, using for every, multiply and because.",
      "Explicar cómo sé que dos razones son equivalentes con las palabras por cada, multiplico y porque.",
    ),
    world: { ...l.world, whole: b("fruit punch", "ponche de frutas") },
    scenes: l.scenes.map((s) => ({ ...s, teacher: { ...s.teacher, ok: true } })),
  });
}

export function puddle() {
  const t = (purpose, evidence, notes = "") => ({
    purpose,
    evidence,
    notes,
    origin: "teacher",
    ok: true,
    flags: [],
  });
  return cleanLesson({
    v: 1,
    id: "puddle",
    rev: 1,
    grade: 2,
    subject: "science",
    mode: "adaptive",
    title: b("Where did the puddle go?", "¿Adónde se fue el charco?"),
    goal: b(
      "Use what you hear and see to tell what happened to a puddle.",
      "Usar lo que oyes y ves para contar qué le pasó a un charco.",
    ),
    language: b(
      "Tell what happened in order with first, next and last, and say why with because.",
      "Contar lo que pasó en orden con primero, luego y al final, y decir por qué con porque.",
    ),
    world: { kind: "story", art: "puddle" },
    words: [
      { term: "puddle", definition: "a small pool of water on the ground", es: "charco" },
      { term: "smaller", definition: "not as big as before", es: "más pequeño" },
      { term: "warm", definition: "a little hot", es: "tibio" },
      {
        term: "evaporate",
        definition: "to change from water into a gas in the air that you cannot see",
        es: "evaporarse",
      },
    ],
    scenes: [
      {
        id: "listen",
        kind: "read",
        listen: true,
        minutes: 3,
        title: b("Listen to what Nia saw", "Escucha lo que vio Nia"),
        prompt: b(
          "Listen. Think about the puddle. How does it change?",
          "Escucha. Piensa en el charco. ¿Cómo cambia?",
        ),
        passage: [
          b(
            "In the morning, the rain stops. Nia sees a big puddle by the school.",
            "Por la mañana, para de llover. Nia ve un charco grande junto a la escuela.",
          ),
          b(
            "Then the sun comes out. The ground gets warm. The puddle gets smaller.",
            "Después sale el sol. El suelo se pone tibio. El charco se hace más pequeño.",
          ),
          b(
            "At lunch, only a little water is left.",
            "A la hora del almuerzo, queda solo un poco de agua.",
          ),
          b(
            "After school, the ground is dry. Nobody swept the water away.",
            "Después de la escuela, el suelo está seco. Nadie barrió el agua.",
          ),
        ],
        teacher: t(
          "Students hear the observation before they see any pictures.",
          "None: this step is not checked.",
          "Play it twice. The words are one press away for any student who wants them.",
        ),
      },
      {
        id: "guess",
        kind: "predict",
        minutes: 2,
        title: b("Where did the water go?", "¿Adónde se fue el agua?"),
        prompt: b(
          "Choose the idea you think is true. You can change your mind later.",
          "Elige la idea que crees que es verdad. Puedes cambiar de idea después.",
        ),
        choices: [
          { id: "gone", text: b("The water is gone forever", "El agua desapareció para siempre") },
          { id: "unsure", text: b("I am not sure yet", "Todavía no sé") },
          { id: "air", text: b("The water went into the air", "El agua se fue al aire") },
        ],
        teacher: t(
          "Students share a first idea.",
          "What students believe about where the water goes.",
          "Accept every idea. Come back to them at the end.",
        ),
      },
      {
        id: "order",
        kind: "sequence",
        minutes: 6,
        title: b("Put Nia’s pictures in order", "Ordena los dibujos de Nia"),
        prompt: b(
          "Move the pictures. Then play your story. Does it show what Nia saw?",
          "Mueve los dibujos. Después mira tu historia. ¿Muestra lo que vio Nia?",
        ),
        hint: b(
          "How big was the puddle when the rain stopped?",
          "¿Qué tan grande era el charco cuando paró de llover?",
        ),
        cards: [
          {
            id: "big",
            state: 0,
            text: b("The rain stops. The puddle is big.", "Para de llover. El charco es grande."),
          },
          {
            id: "sun",
            state: 1,
            text: b(
              "The sun comes out. The puddle is smaller.",
              "Sale el sol. El charco es más pequeño.",
            ),
          },
          {
            id: "little",
            state: 2,
            text: b("Only a little water is left.", "Queda solo un poco de agua."),
          },
          { id: "dry", state: 3, text: b("The ground is dry.", "El suelo está seco.") },
        ],
        route: { notyet: "again", helped: "again", next: "tell" },
        teacher: t(
          "Students rebuild the observation as evidence.",
          "Whether the order fits the story on the first play.",
        ),
      },
      {
        id: "again",
        side: true,
        kind: "read",
        listen: true,
        minutes: 2,
        title: b("Listen for two parts", "Escucha dos partes"),
        prompt: b(
          "Listen again. Say with a partner: first the puddle is ___, last the ground is ___.",
          "Escucha otra vez. Dilo con alguien: primero el charco es ___, al final el suelo está ___.",
        ),
        passage: [
          b(
            "First, the puddle is big. Last, the ground is dry.",
            "Primero, el charco es grande. Al final, el suelo está seco.",
          ),
        ],
        route: { next: "tell" },
        teacher: t(
          "Students who need it hear the first and last part again.",
          "None: this step is not checked.",
        ),
      },
      {
        id: "tell",
        kind: "explain",
        minutes: 7,
        title: b("Tell the story of the puddle", "Cuenta la historia del charco"),
        prompt: b(
          "Tell or write what happened to the puddle. Say why you think it happened.",
          "Cuenta o escribe qué le pasó al charco. Di por qué crees que pasó.",
        ),
        hint: b(
          "Start with the rain. What came next?",
          "Empieza con la lluvia. ¿Qué pasó después?",
        ),
        frames: [
          b("First, the puddle was ___.", "Primero, el charco era ___."),
          b("Next, the sun ___.", "Luego, el sol ___."),
          b("Last, the ground was ___ because ___.", "Al final, el suelo estaba ___ porque ___."),
        ],
        checks: [
          b("I tell it in order.", "Lo cuento en orden."),
          b("I say what the sun did.", "Digo qué hizo el sol."),
          b("I say why, with because.", "Digo por qué, con «porque»."),
        ],
        example: b(
          "First, the puddle was big. Next, the sun made the ground warm. Last, the ground was dry because the water went into the air.",
          "Primero, el charco era grande. Luego, el sol calentó el suelo. Al final, el suelo estaba seco porque el agua se fue al aire.",
        ),
        teacher: t(
          "Students explain with evidence, then improve their words.",
          "Order words, a cause, and what they add the second time.",
          "Speaking counts as much as writing. Students can draw first.",
        ),
      },
      {
        id: "shirt",
        kind: "apply",
        open: true,
        minutes: 4,
        title: b("A wet shirt", "Una camisa mojada"),
        prompt: b(
          "Nia hangs a wet shirt outside on a sunny day. What will happen to the water in the shirt? Why?",
          "Nia cuelga una camisa mojada afuera en un día de sol. ¿Qué le pasará al agua de la camisa? ¿Por qué?",
        ),
        frames: [
          b("The shirt will ___ because the water ___.", "La camisa ___ porque el agua ___."),
        ],
        teacher: t(
          "Students use the idea in a new place.",
          "Whether they say the water goes into the air.",
          "The water evaporates: it becomes a gas in the air.",
        ),
      },
    ],
    family: b(
      "After rain, or with a wet cloth, look at some water in the morning and again at night. Ask: “What changed? Why?” Talk in the language you use at home.",
      "Después de la lluvia, o con un paño mojado, miren el agua por la mañana y otra vez por la noche. Pregunten: «¿Qué cambió? ¿Por qué?». Hablen en el idioma que usan en casa.",
    ),
    teacher: {
      misconception: "The water disappears or only soaks into the ground.",
      approvals: {},
      parts: [],
    },
    updated: AT,
  });
}
export const SAMPLES = () => [sameTaste(), puddle()];
