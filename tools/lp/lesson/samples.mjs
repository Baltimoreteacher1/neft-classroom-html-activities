// The two lessons anyone can play without setting anything up. Original content. Both run through the same schema and
// player as a teacher's own lesson. Spanish is a draft awaiting native-speaker review (human-required.md H-40).
import { buildLesson } from "../../../lp/assets/strategies/lesson/build.js";
import { remixScene } from "../../../lp/assets/strategies/lesson/remix.js";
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

/**
 * A worked remix, made up for teaching and marked as a draft: a town library with three units to spend, two listeners
 * with different needs, new evidence after the first message, and a written reply for every state. It is not in
 * SAMPLES, so it never becomes a public page; the editor offers it as a copy to open and change.
 */
export function remixSample() {
  const levers = [
    {
      id: "hours",
      label: { en: "Longer evening hours" },
      detail: { en: "Open until 8 p.m. on three weeknights" },
    },
    {
      id: "books",
      label: { en: "New books for the reading corner" },
      detail: { en: "40 new books at several reading levels" },
    },
    {
      id: "stop",
      label: { en: "A bookmobile stop on Pine Street" },
      detail: { en: "A van visits twice a week" },
    },
  ];
  const listeners = [
    {
      id: "pa",
      name: "Ms. Ortega",
      role: { en: "Parent, works until 6 p.m." },
      concern: { en: "She needs a time her family can actually get to the library." },
    },
    {
      id: "pb",
      name: "Mr. Lee",
      role: { en: "Grade 4 teacher" },
      concern: { en: "He needs books his students can read in class." },
    },
  ];
  // What each listener repeats and asks for each lead choice, and whether the need is covered.
  const says = {
    pa: {
      hours: [
        "You want the library open late, so families who get home after 6 p.m. can come.",
        "Evening hours help only if people can get there. How would a family on Pine Street come at 7?",
        "met",
      ],
      books: [
        "You want new books for the reading corner.",
        "My children are in school until 3 and I work until 6. When would we use the library?",
        "open",
      ],
      stop: [
        "You want a van to visit Pine Street.",
        "The van comes twice a week. Which hours would it come, if I work until 6?",
        "open",
      ],
    },
    pb: {
      books: [
        "You want books at several reading levels in the reading corner.",
        "Which students get them first? Twelve of our books are very old.",
        "met",
      ],
      hours: [
        "You want the library open late.",
        "My students are not in the library at 7 p.m. How does this help their reading in class?",
        "open",
      ],
      stop: [
        "You want a bookmobile stop.",
        "A van carries a few books. Will my class have enough to read this week?",
        "open",
      ],
    },
  };
  const name = Object.fromEntries(levers.map((l) => [l.id, l.label.en]));
  const reactions = [];
  for (const who of listeners)
    for (const lever of levers) {
      const [heard, ask, tone] = says[who.id][lever.id];
      const base = { listener: who.id, lever: lever.id, tone };
      const met = tone === "met";
      const add = (round, after, h, a, because, outcome) =>
        reactions.push({
          ...base,
          id: `r${reactions.length + 1}`,
          round,
          after,
          heard: { en: h },
          ask: { en: a },
          because: { en: because },
          outcome,
        });
      add(
        1,
        "any",
        heard,
        ask,
        `Most of your units are on “${name[lever.id]}”, and the evidence you picked backs it.`,
        met ? (who.id === "pa" ? "o1" : "o2") : "",
      );
      add(
        2,
        "kept",
        `You kept “${name[lever.id]}” after the new evidence.`,
        met ? "I can take that plan forward. What would you tell someone who disagrees?" : ask,
        "You kept the plan after the new evidence.",
        met ? (who.id === "pa" ? "o1" : "o2") : "",
      );
      add(
        2,
        "revised",
        `You changed your plan to “${name[lever.id]}”.`,
        met
          ? "What did the new evidence change for you?"
          : `${who.name}'s need is still open. What would you try next?`,
        "You revised the plan after the new evidence.",
        met ? "o3" : "",
      );
    }
  return cleanLesson({
    v: 2,
    id: "remix-library-draft",
    rev: 1,
    grade: 4,
    subject: "ela",
    mode: "linear",
    title: { en: "Draft sample: a town library budget (made-up numbers)" },
    goal: {
      en: "Use evidence to send a message to a listener, hear a reply, and revise when new evidence arrives.",
    },
    language: { en: "Explain a choice with because, and say what changed your mind." },
    scenes: [
      {
        id: "s1-read",
        kind: "read",
        role: "read",
        minutes: 3,
        title: { en: "A town library with three units to spend" },
        prompt: { en: "Read about the town. Every number here is made up for practice." },
        passage: [
          {
            en: "A small town can spend three units on its library. The town has only made-up numbers. None of them are real.",
          },
          { en: "Two neighbors will read your plan. They need different things." },
        ],
        teacher: {
          purpose: "Set the made-up scene.",
          evidence: "Whether students read it before they plan.",
          origin: "teacher",
          ok: true,
        },
      },
      {
        ...remixScene(),
        id: "s2-remix",
        title: { en: "Plan, evidence, listener, revision" },
        prompt: {
          en: "Spend your three units. Pick evidence that backs your plan and send it to one neighbor. Then read the reply. New evidence arrives after that: keep your plan or change it.",
        },
        remix: {
          units: 3,
          levers,
          listeners,
          evidence: [
            {
              id: "e1",
              text: {
                en: "In a made-up survey of 40 families, 22 said they get home after 6 p.m.",
              },
              source: { en: "Made-up family survey" },
              supports: ["hours"],
              addresses: ["pa"],
            },
            {
              id: "e2",
              text: {
                en: "The class reading corner has 31 books for 28 students, and 12 of them are more than ten years old.",
              },
              source: { en: "Made-up classroom count" },
              supports: ["books"],
              addresses: ["pb"],
            },
            {
              id: "e3",
              text: { en: "Pine Street is 1.4 miles from the library and has no bus." },
              source: { en: "Made-up town map" },
              supports: ["stop"],
              addresses: ["pa"],
            },
          ],
          fresh: {
            id: "n1",
            text: {
              en: "The library says new evening staff would cover two nights a week, not three.",
            },
            source: { en: "Made-up library note" },
            supports: ["books", "stop"],
            addresses: ["pb"],
          },
          outcomes: [
            {
              id: "o1",
              label: { en: "Ms. Ortega hears that her need for a usable time is covered." },
            },
            {
              id: "o2",
              label: { en: "Mr. Lee hears that his need for readable books is covered." },
            },
            {
              id: "o3",
              label: { en: "A student who revised after the new evidence hears a covered need." },
            },
          ],
          reactions,
          reflection: { en: "What changed in your plan, and which evidence changed it?" },
        },
      },
    ],
    family: {
      en: "Ask your child which neighbor they wrote to and what new evidence changed. Made-up numbers; there is no right answer to find.",
    },
    teacher: {
      approvals: {},
      approvedRev: 0,
      review: [
        "Draft sample with made-up figures. A person must check facts and wording before students see it.",
      ],
    },
    updated: AT,
  });
}
