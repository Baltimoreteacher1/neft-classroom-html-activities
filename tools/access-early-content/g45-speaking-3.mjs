// Grades 4-5 Speaking, part 3 (Social Studies expansion). Original EduWonderLab speaking tasks on history, geography,
// economics and civics, with a local Maryland and Baltimore flavor. Every task gives its situation in words; one adds a
// street illustration; every family, store and place named is made up for practice. Built into content/g3-5/Speaking.json by
// tools/build-access-g45-content.mjs (loaded after g45-speaking-2.mjs). Spec fields are documented in g45-speaking.mjs.
// Models grow from a short answer (A) to a connected explanation (C); a short, clear answer can meet the goal.

export default [
  // ── Level A ──────────────────────────────────────────────────────────────
  {
    id: "s4-a-long-ago-story",
    level: "A",
    strand: "Social Studies talk",
    title: "A Story From Long Ago",
    skill: "Tell a story from the past in order",
    dir: "Think of something an older person in your family remembers from when they were young. Plan what happened first, next, and last. Then record.",
    q: "Tell a story an older person told you about long ago. Say what happened first, next, and last.",
    focus: [
      "who the story is about",
      "what happened first, next, and last",
      "one thing that was different from today",
    ],
    label: "Planning notes",
    models: {
      A: "My grandma lived on a farm long ago. First, she fed the chickens. Next, she walked to school. Last, she did her homework.",
      B: "My grandmother told me about school long ago. First, she walked two miles because there were no buses. Next, she helped the teacher start the stove. Last, she walked home. It is different today because we ride buses.",
      C: "My grandmother told me a story about her school days. First, she walked two miles every morning, because there were no buses in her town. Next, she helped her teacher start the stove so the room would be warm. Last, she walked home in the afternoon and did her chores. Life is different today, because most students ride a bus and the classroom has heat.",
    },
    vocab: [
      ["past", "the time before now", "pasado: el tiempo antes de ahora"],
      [
        "memory",
        "something you remember from before",
        "recuerdo: algo que recuerdas de antes",
      ],
    ],
    frames: [
      "Long ago, ___.",
      "First, ___. Next, ___. Last, ___.",
      "It is different today because ___.",
    ],
    hint: "Name the person first. Then tell three things in order with first, next, and last.",
    correct: "Clear! You told a story from the past in order and showed what is different today.",
    wida: ["Narrate: tell a story from the past in order", "Language for Social Studies"],
  },

  // ── Level B ──────────────────────────────────────────────────────────────
  {
    id: "s4-b-places-near-school",
    level: "B",
    strand: "Social Studies talk",
    title: "Places Near My School",
    skill: "Describe where places are in a community",
    dir: "Think of three places near your school, like a park, a library, or a store. Plan where each one is. Then record.",
    q: "Describe three places near your school and tell where each one is.",
    focus: [
      "the name of each place",
      "location words like next to, across from, or near",
      "what people do at each place",
    ],
    label: "Planning notes",
    models: {
      A: "Near my school there is a park. The library is next to the park. People read at the library.",
      B: "Near my school there is a small park. The library is next to the park, and a bakery is across from the library. People read books at the library and buy bread at the bakery.",
      C: "There are three places near my school that many families use. The park is right behind the school, so students play there after class. The library is next to the park, and people borrow books and use computers there. Across from the library is a bakery, where neighbors buy bread on their way home.",
    },
    picture: {
      src: "pictures/35-speaking-places-near-school.svg",
      alt: "A street with a school, a park with a swing, and a library on one side, and a bakery with a striped awning across the road.",
    },
    vocab: [
      [
        "location",
        "the place where something is",
        "ubicación: el lugar donde está algo",
      ],
      [
        "landmark",
        "a place that is easy to see and recognize",
        "punto de referencia: lugar fácil de ver y reconocer",
      ],
      ["across from", "on the other side of", "enfrente de: del otro lado de"],
    ],
    frames: [
      "Near my school there is ___.",
      "The ___ is next to ___.",
      "People go there to ___.",
    ],
    hint: "Say the place, then where it is, then what people do there. Use next to or across from.",
    correct: "Clear! You named each place, told where it is, and said what people do there.",
    wida: ["Inform: describe where places are", "Language for Social Studies"],
  },

  // ── Level C ──────────────────────────────────────────────────────────────
  {
    id: "s4-c-follow-the-money",
    level: "C",
    strand: "Social Studies talk",
    title: "Follow the Money",
    skill: "Explain how people in a community depend on each other",
    dir: "A baker buys flour from a mill. A family buys bread from the baker. Plan how money moves in the town. Then record.",
    q: "Explain how money moves from the family to the baker to the mill, and why each person needs the others.",
    focus: [
      "who pays whom",
      "what each person gets for the money",
      "a sentence with because or so that shows how people depend on each other",
    ],
    label: "Planning notes",
    models: {
      A: "The family pays the baker. The baker pays the mill. The family gets bread.",
      B: "A family pays the baker for bread. The baker uses some of that money to buy flour from the mill. The baker needs the mill, and the family needs the baker.",
      C: "First, a family pays the baker for a loaf of bread, so the family gets food and the baker earns money. Next, the baker uses some of that money to buy flour from the mill, so the mill earns money too. The mill's workers then spend their pay at stores in town. Everyone depends on each other, because money keeps moving from customers to workers and back again.",
    },
    vocab: [
      [
        "customer",
        "a person who buys goods or services",
        "cliente: persona que compra bienes o servicios",
      ],
      ["earn", "to get money for work", "ganar: recibir dinero por trabajar"],
      [
        "depend on",
        "to need someone or something",
        "depender de: necesitar a alguien o algo",
      ],
    ],
    frames: [
      "A family pays the baker ___.",
      "The baker uses the money to ___.",
      "Everyone depends on each other because ___.",
    ],
    hint: "Follow the money in order: family, then baker, then mill. Finish with because or so.",
    correct: "Strong explanation! You followed the money and showed how people depend on each other.",
    wida: ["Explain: tell how people depend on each other", "Language for Social Studies"],
  },
  {
    id: "s4-c-class-vote",
    level: "C",
    strand: "Social Studies talk",
    title: "Should the Class Vote?",
    skill: "Argue for a fair way to make a group decision",
    dir: "Your class must choose a place for a field trip. Some students say the teacher should pick. Others say the class should vote. Plan your opinion. Then record.",
    q: "Argue whether the class should vote on the field trip. Give reasons and answer one worry.",
    focus: [
      "a clear opinion",
      "two reasons with because or for example",
      "an answer to a worry, using a word such as although or however",
    ],
    label: "Planning notes",
    models: {
      A: "The class should vote. Voting is fair. Everyone gets a turn.",
      B: "I think the class should vote. Voting is fair because every student gets one choice. It also helps students feel that their ideas matter.",
      C: "I believe the class should vote on the field trip. First, voting is fair because every student gets exactly one vote, so no one is left out. Second, when students help decide, they are more excited to go. Although voting can take a few minutes, it is worth the time, because every voice counts.",
    },
    vocab: [
      [
        "vote",
        "to show your choice so a group can decide",
        "votar: mostrar tu elección para que un grupo decida",
      ],
      [
        "fair",
        "treating everyone in an equal way",
        "justo: que trata a todos de manera igual",
      ],
      [
        "opinion",
        "what you think or feel about something",
        "opinión: lo que piensas o sientes sobre algo",
      ],
    ],
    frames: [
      "I think the class should ___ because ___.",
      "Voting is fair because ___.",
      "Although some students worry ___, ___.",
    ],
    hint: "State your opinion first. Give two reasons. Then answer a worry with although or however.",
    correct: "Convincing! You gave an opinion, two reasons, and an answer to a worry.",
    wida: ["Argue: give reasons for a fair choice", "Language for Social Studies"],
  },
];
