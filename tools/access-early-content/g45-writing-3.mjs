// Grades 4-5 Writing, part 3 (Social Studies expansion). Original EduWonderLab writing tasks on local community,
// geography, economics and civics, with a Maryland and Baltimore flavor. Every task states its situation in words; two add
// an illustration; every business, town and rule named is made up for practice. Built into
// content/g3-5/Writing.json by tools/build-access-g45-content.mjs (loaded after g45-writing-2.mjs). Spec fields are
// documented in g45-writing.mjs. Models grow from a short answer (A) to a developed paragraph (C); a short, clear answer
// can meet the goal.

export default [
  // ── Level A ──────────────────────────────────────────────────────────────
  {
    id: "w4-a-harbor-day",
    level: "A",
    strand: "Social Studies writing",
    title: "A Day at the Harbor",
    skill: "Write a short story about a trip in order",
    dir: "Imagine a trip to the harbor in Baltimore. Write three or four sentences about what you saw and did. Use first, next, and last.",
    q: "Write about a trip to the harbor. Tell what happened first, next, and last.",
    focus: [
      "the words first, next, and last",
      "one thing you saw or did",
      "one word for how you felt",
    ],
    label: "Your story",
    bank: ["harbor", "boat", "ship", "first", "next", "last", "excited", "water"],
    models: {
      A: "First, I went to the harbor. Next, I saw a big boat. Last, I ate lunch.",
      B: "First, my family went to the harbor in Baltimore. Next, we watched a big ship come in. Last, we ate lunch by the water. I was excited.",
      C: "First, my family took the bus to the harbor in Baltimore. Next, we watched a huge ship slowly pull up to the dock while the gulls flew over the water. Last, we ate lunch on a bench and talked about the trip. I felt excited because I had never seen a ship so close.",
    },
    picture: {
      src: "pictures/35-writing-harbor-day.svg",
      alt: "A sunny harbor with two sailboats, a large ship at a dock, seagulls in the sky, and a wooden walkway beside the water.",
    },
    vocab: [
      [
        "harbor",
        "a place by the water where boats stop",
        "puerto: lugar junto al agua donde paran los barcos",
      ],
      [
        "sequence words",
        "words that tell the order of events",
        "palabras de secuencia: palabras que dicen el orden de los sucesos",
      ],
    ],
    frames: ["First, I ___.", "Next, ___.", "Last, ___.", "I felt ___."],
    hint: "Plan three parts: first, next, and last. Add one feeling word at the end.",
    correct: "Clear story! Your sequence words helped the reader follow the trip.",
    wida: ["Narrate: tell what happened on a trip in order", "Language for Social Studies"],
  },

  // ── Level B ──────────────────────────────────────────────────────────────
  {
    id: "w4-b-maryland-place",
    level: "B",
    strand: "Social Studies writing",
    title: "A Place in Maryland",
    skill: "Write an informative paragraph about a place",
    dir: "Choose one place in Maryland, such as the Chesapeake Bay, a city, or a park. Write a paragraph with a topic sentence and three facts about it.",
    q: "Write a paragraph that tells readers about one place in Maryland.",
    focus: [
      "a topic sentence that names the place",
      "three true facts about the place",
      "a closing sentence",
    ],
    label: "Your paragraph",
    bank: [
      "located",
      "capital",
      "Chesapeake Bay",
      "city",
      "for example",
      "also",
      "near",
      "visitors",
    ],
    models: {
      A: "Annapolis is the capital of Maryland. It is a city by the water. People visit there.",
      B: "Annapolis is the capital of Maryland. It is located near the Chesapeake Bay. Visitors can walk by the water and see many boats. It is a busy and beautiful city.",
      C: "The Chesapeake Bay is an important place in Maryland. It is a large body of water where rivers mix with salty water from the ocean. For example, blue crabs and oysters live there, and many families fish and sail on the bay. Ships also use the bay to reach the port of Baltimore, so the bay helps people and animals in many ways.",
    },
    vocab: [
      [
        "capital",
        "the city where a state's government meets",
        "capital: la ciudad donde se reúne el gobierno de un estado",
      ],
      [
        "located",
        "found in a certain place",
        "ubicado: que se encuentra en cierto lugar",
      ],
      [
        "topic sentence",
        "a sentence that tells what a paragraph is about",
        "oración temática: oración que dice de qué trata un párrafo",
      ],
    ],
    frames: [
      "___ is an important place in Maryland.",
      "It is located ___.",
      "For example, ___.",
    ],
    hint: "Name the place in your first sentence. Then add three facts you know are true and end with a closing sentence.",
    correct: "Informative! Your topic sentence names the place, and your facts tell readers about it.",
    wida: ["Inform: describe a place with facts", "Language for Social Studies"],
  },
  {
    id: "w4-b-library-hours",
    level: "B",
    strand: "Social Studies writing",
    title: "Should the Library Stay Open Later?",
    skill: "Write an opinion about a community decision with reasons",
    dir: "Your town library closes at five o'clock on school days. Write an opinion paragraph that says whether it should stay open until seven. Give two reasons.",
    q: "Should the town library stay open until seven on school days? Write your opinion and give two reasons.",
    focus: [
      "your opinion in the first sentence",
      "two reasons with because or for example",
      "a closing sentence that repeats your opinion",
    ],
    label: "Your paragraph",
    bank: [
      "library",
      "I think",
      "because",
      "for example",
      "also",
      "families",
      "homework",
      "fair",
    ],
    models: {
      A: "I think the library should stay open later. Students need a quiet place. I want more time to read.",
      B: "I think the library should stay open until seven. Many families work until five, so they cannot visit before it closes. Students can also finish homework in a quiet place. A later closing time is good for the town.",
      C: "I believe the town library should stay open until seven on school days. First, many parents work until five, so their families cannot visit before it closes. Second, some students do not have a quiet place to study at home, and the library could give them one. Some people say it costs more to stay open, but a library helps everyone in the community learn, so a later closing time is worth it.",
    },
    vocab: [
      [
        "community",
        "a group of people who live or work in the same place",
        "comunidad: grupo de personas que viven o trabajan en el mismo lugar",
      ],
      [
        "opinion",
        "what you think or feel about something",
        "opinión: lo que piensas o sientes sobre algo",
      ],
      [
        "reason",
        "a fact or idea that supports an opinion",
        "razón: un hecho o idea que apoya una opinión",
      ],
    ],
    frames: [
      "I think the library should ___ because ___.",
      "Another reason is that ___.",
      "For these reasons, ___.",
    ],
    hint: "Say your opinion first. Give two reasons with because or for example. Then repeat your opinion in the last sentence.",
    correct: "Convincing! You stated an opinion, gave two reasons, and closed by repeating it.",
    wida: ["Argue: give reasons for a community decision", "Language for Social Studies"],
  },

  // ── Level C ──────────────────────────────────────────────────────────────
  {
    id: "w4-c-business-helps",
    level: "C",
    strand: "Social Studies writing",
    title: "How a Business Helps a Community",
    skill: "Write a paragraph that explains how a business helps people",
    dir: "A neighborhood bakery sells bread and gives jobs to people who live nearby. Write a paragraph that explains how a business like this helps a community.",
    q: "Explain how a neighborhood bakery helps a community.",
    focus: [
      "a topic sentence",
      "two ways the business helps, such as goods or jobs",
      "a sentence with because or as a result",
    ],
    label: "Your paragraph",
    bank: [
      "goods",
      "services",
      "jobs",
      "community",
      "customers",
      "earn",
      "because",
      "as a result",
    ],
    models: {
      A: "A bakery helps a community. It sells bread. It gives people jobs.",
      B: "A neighborhood bakery helps a community in two ways. It sells bread that families need. It also gives jobs to people who live nearby, so they can earn money.",
      C: "A neighborhood bakery helps a community in several ways. First, it sells fresh bread, which is a good that many families need every day. Second, it gives jobs to people who live nearby, so those workers can earn money. As a result, the workers spend their pay at other local stores, and the whole neighborhood benefits because money stays in the community.",
    },
    picture: {
      src: "pictures/35-writing-bakery.svg",
      alt: "A neighborhood bakery with a striped awning, bread in the window, a baker in a tall white hat at the door, and a customer holding a bag.",
    },
    vocab: [
      [
        "goods",
        "things that people grow, make, or catch",
        "bienes: cosas que las personas cultivan, hacen o pescan",
      ],
      [
        "jobs",
        "work that people do to earn money",
        "empleos: trabajo que las personas hacen para ganar dinero",
      ],
      [
        "as a result",
        "words that show an effect of something",
        "como resultado: palabras que muestran el efecto de algo",
      ],
    ],
    frames: [
      "A bakery helps a community by ___.",
      "It also ___, so ___.",
      "As a result, ___.",
    ],
    hint: "Name two ways the bakery helps. Use because or as a result to show what happens next.",
    correct: "Strong explanation! You named two ways the business helps and showed an effect.",
    wida: ["Explain: tell how a business helps a community", "Language for Social Studies"],
  },
];
