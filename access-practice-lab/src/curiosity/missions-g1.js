// Curiosity Practice Loop — Grade 1 Discovery Adventures (curiosity-mission/1).
// 10 illustrated story-scene missions with audio-supported passages, sorting/sequencing boards,
// visual word banks, sentence frames, revision, and transfer across Listening, Speaking, Reading, and Writing.
import { CURIOSITY_SCHEMA } from "./schema.js";

export const MISSIONS_G1 = Object.freeze([
  // ── 1. Rainy-Day Rescue (Listening + Speaking · ELD-SI · Narrate) ──────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g1-rainy-day-rescue",
    band: "1",
    grades: ["1"],
    experienceMode: "discovery-adventure",
    topicTags: ["story", "feelings", "cause-effect", "rain"],
    title: ["Rainy-Day Rescue", "Rescate en un día lluvioso"],
    topicTitle: ["Rainy-Day Rescue", "Rescate en un día lluvioso"],
    tagline: [
      "Listen to Leo's rainy-day story, match feelings to what caused them, and retell how friends helped.",
      "Escucha el cuento de lluvia de Leo, une los sentimientos con su causa y vuelve a contar cómo ayudaron sus amigos.",
    ],
    curiosityChip: ["How did Leo save his paper boat from the puddle?", "¿Cómo salvó Leo su barco de papel del charco?"],
    audience: ["Our first-grade story circle", "Nuestro círculo de cuentos de primer grado"],
    languageMove: [
      "Explain how a character feels and why using 'The character feels ___ because ___'",
      "Explicar cómo se siente un personaje y por qué usando «The character feels ___ because ___»",
    ],
    keyUse: "Narrate",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.cause-effect",
    priorSkillId: "listening.supporting-details",
    nextSkillId: "speaking.reasoning",
    skillRationale: [
      "Connecting what happened to how a character feels helps you explain story events clearly.",
      "Conectar lo que pasó con cómo se siente un personaje te ayuda a explicar cuentos con claridad.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Story Clues", "Escuchar: Pistas del cuento"], href: "Listening" },
      next: { label: ["Speaking: Explain Feelings", "Hablar: Explica sentimientos"], href: "speak" },
    },
    wida: {
      cluster: "1",
      standard: "ELD-SI",
      keyLanguageUse: "Narrate",
      interpretiveId: "ELD-SI.K-3.Narrate",
      expressiveId: "ELD-SI.K-3.Narrate",
    },
    components: [
      "picture-scene",
      "source-listener",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "sentence-builder",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g1-rainy-rescue-v1",
    stateIds: [
      "g1-rr-start",
      "g1-rr-clues",
      "g1-rr-sorted",
      "g1-rr-retold",
    ],
    scaffoldIds: [
      "g1-rr-audio",
      "g1-rr-frames",
      "g1-rr-word-bank",
      "g1-rr-es-bridge",
    ],
    textAlternative: [
      "Audio story with read-along text, tap-to-match board, and sentence frames with word bank.",
      "Cuento en audio con texto para seguir, tablero para unir y marcos de oración con banco de palabras.",
    ],
    transferTaskId: "cur-g1-rainy-rescue-transfer-v1",
    audienceStates: {
      start: [
        "Story Circle: Let's hear what happened to Leo in the rain!",
        "Círculo de cuentos: ¡Escuchemos qué le pasó a Leo en la lluvia!",
      ],
      clues: [
        "Story Circle: We spotted the puddle, the soggy boat, and Maya's umbrella!",
        "Círculo de cuentos: ¡Vimos el charco, el barco mojado y el paraguas de Maya!",
      ],
      decide: [
        "Story Circle: Yes! Maya's umbrella kept the new boat dry!",
        "Círculo de cuentos: ¡Sí! ¡El paraguas de Maya mantuvo seco el barco nuevo!",
      ],
      build: [
        "Story Circle: Now we see what happened and how Leo felt!",
        "Círculo de cuentos: ¡Ahora vemos qué pasó y cómo se sintió Leo!",
      ],
      explain: [
        "Story Circle: Your retell used 'because' so clearly!",
        "Círculo de cuentos: ¡Tu relato usó «because» con mucha claridad!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "rainy-rescue",
      heading: ["Leo's Paper Boat", "El barco de papel de Leo"],
      intro: [
        "Listen and follow along as Leo plays after a rain shower. Tap all three clues in the scene.",
        "Escucha y sigue la lectura mientras Leo juega después de la lluvia. Toca las tres pistas.",
      ],
      audioScript:
        "After the rain, Leo sailed his paper boat in a big puddle. Suddenly, heavy raindrops started again and soaked the paper boat. Leo felt sad because his boat began to sink. Then his friend Maya held her yellow umbrella over the puddle and helped Leo fold a shiny foil boat. Leo felt proud because the foil boat floated right across the water.",
      clues: [
        {
          id: "g1-rr-c1",
          label: "Soggy paper boat",
          detail: "Heavy raindrops soaked the paper boat, and it began to sink.",
          kind: "problem",
        },
        {
          id: "g1-rr-c2",
          label: "Yellow umbrella",
          detail: "Maya held her yellow umbrella over Leo so they stayed dry while working.",
          kind: "helper",
        },
        {
          id: "g1-rr-c3",
          label: "Shiny foil boat",
          detail: "The new foil boat floated smoothly across the puddle.",
          kind: "solution",
        },
      ],
    },
    decide: {
      prompt: [
        "Why did Leo feel proud at the end of the story?",
        "¿Por qué se sintió orgulloso Leo al final del cuento?",
      ],
      options: [
        { id: "opt-foil", text: "Because the new foil boat floated across the puddle." },
        { id: "opt-sank", text: "Because his paper boat sank in the rain." },
        { id: "opt-sun", text: "Because all the puddles dried up immediately." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-foil"],
        misconceptions: {
          "opt-sank": {
            thinking: [
              "The sinking paper boat made Leo feel sad, not proud.",
              "El barco de papel que se hundió puso triste a Leo, no orgulloso.",
            ],
          },
          "opt-sun": {
            thinking: [
              "The puddle did not dry up; Leo sailed a new foil boat in it.",
              "El charco no se secó; Leo navegó un barco nuevo de papel aluminio en él.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Check the last clue. What happened when Leo tested the foil boat?",
          "Revisa la última pista. ¿Qué pasó cuando Leo probó el barco de papel aluminio?",
        ],
        hint: [
          "Listen to the last sentence: 'Leo felt proud because...'",
          "Escucha la última oración: «Leo se sintió orgulloso porque...»",
        ],
        scaffold: [
          "Paper boat sank -> sad. Foil boat floated -> proud.",
          "Barco de papel se hundió -> triste. Barco de aluminio flotó -> orgulloso.",
        ],
        workedContrast: [
          "Sinking caused sadness; floating across the puddle caused pride.",
          "Hundirse causó tristeza; flotar por el charco causó orgullo.",
        ],
      },
    },
    build: {
      prompt: [
        "Sort each story event into What Made Leo Sad vs. What Helped Solve the Problem!",
        "¡Clasifica cada evento en Lo que puso triste a Leo vs. Lo que ayudó a resolver el problema!",
      ],
      slots: [
        { id: "problem", label: ["Story Problem", "Problema del cuento"] },
        { id: "solution", label: ["How Friends Solved It", "Cómo lo resolvieron"] },
      ],
      items: [
        { id: "g1-rr-b1", text: "Raindrops soaked the paper boat." },
        { id: "g1-rr-b2", text: "Maya shared her yellow umbrella." },
        { id: "g1-rr-b3", text: "Leo and Maya folded a foil boat." },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g1-rr-b1": ["problem"],
          "g1-rr-b2": ["solution"],
          "g1-rr-b3": ["solution"],
        },
      },
      coach: {
        noticePrompt: [
          "Which card tells what went wrong first?",
          "¿Qué tarjeta cuenta lo que salió mal primero?",
        ],
        hint: [
          "Soaking the paper boat is the problem; the umbrella and foil boat solved it.",
          "Mojarse el barco es el problema; el paraguas y el barco de aluminio lo resolvieron.",
        ],
        scaffold: [
          "Soaked paper boat -> Story Problem. Umbrella and foil boat -> Solved It.",
          "Barco mojado -> Problema. Paraguas y barco de aluminio -> Cómo lo resolvieron.",
        ],
        workedContrast: [
          "Rain soaking the boat caused the problem; folding a foil boat fixed it.",
          "La lluvia mojando el barco causó el problema; doblar un barco de aluminio lo arregló.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Tell Story Circle how Leo felt and why. Use the word 'because' in your sentence!",
        "Cuéntale al círculo cómo se sintió Leo y por qué. ¡Usa la palabra «because» en tu oración!",
      ],
      connectors: ["because", "then", "first"],
      evidenceTerms: ["Leo", "sad", "proud", "paper boat", "foil boat", "Maya", "umbrella"],
      checklist: [
        ["I named how Leo felt (sad or proud).", "Nombré cómo se sintió Leo (triste u orgulloso)."],
        ["I used 'because' to explain why.", "Usé «because» para explicar por qué."],
        ["I included a real story detail (boat, rain, or umbrella).", "Incluí un detalle real del cuento (barco, lluvia o paraguas)."],
      ],
      scaffolds: {
        frames: [
          "Leo felt ___ because ___.",
          "First, ___. Then, Leo felt ___ because ___.",
        ],
        framesEs: [
          "Leo se sintió ___ porque ___.",
          "Primero, ___. Luego, Leo se sintió ___ porque ___.",
        ],
        wordBank: ["Leo", "sad", "proud", "because", "paper boat", "foil boat", "Maya", "umbrella"],
      },
    },
    revise: {
      prompt: [
        "Review your retell! Add one more detail about how Maya helped Leo fix the problem.",
        "¡Revisa tu relato! Agrega un detalle más sobre cómo Maya ayudó a Leo a resolver el problema.",
      ],
    },
    transfer: {
      id: "cur-g1-rainy-rescue-transfer-v1",
      title: ["Windy Art Rescue", "Rescate de arte con viento"],
      passage:
        "During outdoor art, a gust of wind blew Ava's painting across the grass. Ava felt worried until Ben placed smooth pebbles on the corners to hold the paper flat.",
      prompt: [
        "Why did Ava feel relieved at the end?",
        "¿Por qué se sintió aliviada Ava al final?",
      ],
      options: [
        { id: "tr-g1-rr-a", text: "Because Ben used smooth pebbles to hold her paper flat." },
        { id: "tr-g1-rr-b", text: "Because the wind blew her paper across the grass." },
        { id: "tr-g1-rr-c", text: "Because she hid her paintbrushes in her desk." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g1-rr-a"],
        misconceptions: {
          "tr-g1-rr-b": {
            thinking: [
              "The wind blowing the paper is what made Ava worried, not relieved.",
              "El viento soplando el papel fue lo que preocupó a Ava, no lo que la alivió.",
            ],
          },
          "tr-g1-rr-c": {
            thinking: [
              "The story never mentions hiding paintbrushes. Look at how Ben helped.",
              "El cuento no menciona esconder pinceles. Mira cómo ayudó Ben.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What did Ben put on the corners of Ava's paper?",
          "¿Qué puso Ben en las esquinas del papel de Ava?",
        ],
        hint: [
          "Smooth pebbles kept the paper from blowing away.",
          "Las piedritas lisas evitaron que el papel volara.",
        ],
        scaffold: [
          "Wind -> worried. Pebbles holding the paper -> relieved.",
          "Viento -> preocupada. Piedritas sujetando el papel -> aliviada.",
        ],
        workedContrast: [
          "The gust of wind caused the problem; Ben's pebbles solved it.",
          "La ráfaga causó el problema; las piedritas de Ben lo resolvieron.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced connecting character feelings to story events using 'because' in Rainy-Day Rescue.",
        "Practicó conectar sentimientos de personajes con eventos del cuento usando «because» en Rescate en un día lluvioso.",
      ],
      revised: [
        "Added a helpful detail about how a friend solved the problem.",
        "Agregó un detalle sobre cómo un amigo ayudó a resolver el problema.",
      ],
      languageMove: [
        "Using 'The character feels ___ because ___' to explain cause and effect in stories.",
        "Usar «The character feels ___ because ___» para explicar causa y efecto en cuentos.",
      ],
      question: [
        "How did Leo's feelings change from the beginning to the end of the story?",
        "¿Cómo cambiaron los sentimientos de Leo del principio al final del cuento?",
      ],
      offScreen: [
        "During story time tonight, pause once and ask: 'How does the character feel right now, and why?'",
        "Durante la lectura de hoy, hagan una pausa y pregunten: «¿Cómo se siente el personaje ahora y por qué?».",
      ],
    },
  },

  // ── 2. Animal Families (Reading + Speaking · ELD-SI · Inform) ──────────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g1-animal-families",
    band: "1",
    grades: ["1"],
    experienceMode: "discovery-adventure",
    topicTags: ["animals", "families", "science", "comparing"],
    title: ["Animal Families", "Familias de animales"],
    topicTitle: ["Animal Families", "Familias de animales"],
    tagline: [
      "Read short animal family cards, match baby animals to parents, and tell how they are alike and different.",
      "Lee tarjetas cortas de familias de animales, une crías con sus padres y di en qué se parecen y diferencian.",
    ],
    curiosityChip: ["How do baby animals look like their parents?", "¿En qué se parecen las crías a sus padres?"],
    audience: ["Visitors at the baby animal zoo", "Visitantes del zoológico de crías"],
    languageMove: [
      "Compare baby and parent animals using 'Both have ___' and 'The baby is ___'",
      "Comparar crías y padres usando «Both have ___» y «The baby is ___»",
    ],
    keyUse: "Inform",
    domains: ["Reading", "Speaking"],
    primaryMode: "speak",
    skillId: "reading.main-detail",
    priorSkillId: "reading.literal-retrieval",
    nextSkillId: "speaking.details",
    skillRationale: [
      "Finding clear facts in short animal cards helps you inform listeners with accurate details.",
      "Encontrar datos claros en tarjetas de animales te ayuda a informar con detalles precisos.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Animal Facts", "Lectura: Datos de animales"], href: "Reading" },
      next: { label: ["Speaking: Compare Animals", "Hablar: Compara animales"], href: "speak" },
    },
    wida: {
      cluster: "1",
      standard: "ELD-SI",
      keyLanguageUse: "Inform",
      interpretiveId: "ELD-SI.K-3.Inform",
      expressiveId: "ELD-SI.K-3.Inform",
    },
    components: [
      "picture-scene",
      "source-reader",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "sentence-builder",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g1-animal-families-v1",
    stateIds: [
      "g1-af-start",
      "g1-af-clues",
      "g1-af-matched",
      "g1-af-shared",
    ],
    scaffoldIds: [
      "g1-af-audio",
      "g1-af-frames",
      "g1-af-word-bank",
      "g1-af-es-bridge",
    ],
    textAlternative: [
      "Short readable animal cards with read-aloud audio, matching slots, and comparison frames.",
      "Tarjetas legibles de animales con audio, espacios para unir y marcos de comparación.",
    ],
    transferTaskId: "cur-g1-animal-families-transfer-v1",
    audienceStates: {
      start: [
        "Zoo Visitors: Tell us about the baby animals in this exhibit!",
        "Visitantes: ¡Cuéntennos sobre las crías de esta exhibición!",
      ],
      clues: [
        "Zoo Visitors: A fawn, a duckling, and a cub — how cute!",
        "Visitantes: ¡Un cervatillo, un patito y un cachorro — qué lindos!",
      ],
      decide: [
        "Zoo Visitors: Oh! Those white spots help the fawn hide!",
        "Visitantes: ¡Oh! ¡Esas manchas blancas ayudan al cervatillo a esconderse!",
      ],
      build: [
        "Zoo Visitors: Every baby is right next to its parent!",
        "Visitantes: ¡Cada cría está junto a su padre o madre!",
      ],
      explain: [
        "Zoo Visitors: Thanks, junior zookeeper! We learned so much!",
        "Visitantes: ¡Gracias, pequeño cuidador! ¡Aprendimos muchísimo!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "animal-families",
      heading: ["Baby Animals at the Zoo", "Crías de animales en el zoológico"],
      intro: [
        "Read or listen to the three zoo signs, then tap each animal family clue.",
        "Lee o escucha los tres letreros del zoológico y toca cada pista de familia.",
      ],
      audioScript:
        "Look at these animal families! A baby deer is called a fawn. Both deer and fawns have long legs, but the fawn has white spots on its back. A baby duck is a duckling. Both have webbed feet for swimming, and the duckling has soft yellow fluff. A baby bear is a cub. Both have thick fur and sharp claws.",
      clues: [
        {
          id: "g1-af-c1",
          label: "Deer & Fawn",
          detail: "Both have long legs; the baby fawn has white spots on its brown coat.",
          kind: "family",
        },
        {
          id: "g1-af-c2",
          label: "Duck & Duckling",
          detail: "Both have webbed feet for swimming; the duckling has soft yellow fluff.",
          kind: "family",
        },
        {
          id: "g1-af-c3",
          label: "Bear & Cub",
          detail: "Both have thick fur and claws; the cub is much smaller.",
          kind: "family",
        },
      ],
    },
    decide: {
      prompt: [
        "Which detail tells how a fawn is DIFFERENT from an adult deer?",
        "¿Qué detalle dice en qué es DIFERENTE un cervatillo de un venado adulto?",
      ],
      options: [
        { id: "opt-spots", text: "The baby fawn has white spots on its back." },
        { id: "opt-webbed", text: "The baby fawn has webbed feet for swimming." },
        { id: "opt-claws", text: "The baby fawn has thick black bear fur." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-spots"],
        misconceptions: {
          "opt-webbed": {
            thinking: [
              "Webbed feet belong to ducks and ducklings, not fawns.",
              "Las patas palmeadas son de patos y patitos, no de cervatillos.",
            ],
          },
          "opt-claws": {
            thinking: [
              "Thick fur and claws belong to bears and cubs. Check the Deer & Fawn clue.",
              "El pelaje grueso y las garras son de osos y cachorros. Revisa la pista del venado.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap the Deer & Fawn clue. What is on the fawn's back?",
          "Toca la pista de Venado y Cervatillo. ¿Qué tiene el cervatillo en la espalda?",
        ],
        hint: [
          "Look for the words 'but the fawn has...'",
          "Busca las palabras «pero el cervatillo tiene...»",
        ],
        scaffold: [
          "Both deer and fawn have long legs, but the fawn has white spots.",
          "Ambos tienen patas largas, pero el cervatillo tiene manchas blancas.",
        ],
        workedContrast: [
          "Long legs are the same in both; white spots are special to the baby fawn.",
          "Las patas largas son iguales en ambos; las manchas blancas son especiales del cervatillo.",
        ],
      },
    },
    build: {
      prompt: [
        "Match each baby animal to its parent!",
        "¡Une cada cría con su padre o madre!",
      ],
      slots: [
        { id: "deer", label: ["Adult Deer", "Venado adulto"] },
        { id: "duck", label: ["Adult Duck", "Pato adulto"] },
        { id: "bear", label: ["Adult Bear", "Oso adulto"] },
      ],
      items: [
        { id: "g1-af-b1", text: "Fawn (white spots)" },
        { id: "g1-af-b2", text: "Duckling (yellow fluff)" },
        { id: "g1-af-b3", text: "Cub (thick fur)" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g1-af-b1": ["deer"],
          "g1-af-b2": ["duck"],
          "g1-af-b3": ["bear"],
        },
      },
      coach: {
        noticePrompt: [
          "Look at the body clue on each card: spots, yellow fluff, or thick fur.",
          "Mira la pista en cada tarjeta: manchas, plumón amarillo o pelaje grueso.",
        ],
        hint: [
          "Fawn goes with deer, duckling with duck, cub with bear.",
          "Cervatillo va con venado, patito con pato y cachorro con oso.",
        ],
        scaffold: [
          "Fawn -> Adult Deer. Duckling -> Adult Duck. Cub -> Adult Bear.",
          "Cervatillo -> Venado. Patito -> Pato. Cachorro -> Oso.",
        ],
        workedContrast: [
          "A duckling has webbed feet like a duck, not thick bear fur.",
          "Un patito tiene patas palmeadas como un pato, no pelaje grueso de oso.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Tell the zoo visitors about ONE animal family. Name one way the baby and parent are alike!",
        "Cuéntales a los visitantes sobre UNA familia de animales. ¡Nombra una forma en que la cría y su padre se parecen!",
      ],
      connectors: ["both", "but", "and"],
      evidenceTerms: ["fawn", "deer", "duckling", "duck", "cub", "bear", "legs", "feet", "fur", "spots"],
      checklist: [
        ["I named both the parent and the baby animal.", "Nombré al padre y a la cría."],
        ["I told one way they are alike using 'Both'.", "Dije una forma en que se parecen usando «Both»."],
        ["I added one detail about the baby animal.", "Agregué un detalle sobre la cría."],
      ],
      scaffolds: {
        frames: [
          "A baby ___ is called a ___. Both have ___.",
          "Both ___ and ___ have ___, but the baby has ___.",
        ],
        framesEs: [
          "Una cría de ___ se llama ___. Ambos tienen ___.",
          "Tanto ___ como ___ tienen ___, pero la cría tiene ___.",
        ],
        wordBank: ["deer", "fawn", "duck", "duckling", "bear", "cub", "both", "spots", "webbed feet", "fur"],
      },
    },
    revise: {
      prompt: [
        "Check your zoo guide talk! Add one difference using the word 'but' (for example, size or spots).",
        "¡Revisa tu guía del zoológico! Agrega una diferencia usando la palabra «but» (por ejemplo, tamaño o manchas).",
      ],
    },
    transfer: {
      id: "cur-g1-animal-families-transfer-v1",
      title: ["Meet the Penguin Chick!", "¡Conoce al polluelo de pingüino!"],
      passage:
        "A baby penguin is called a chick. Both the parent and the chick have flippers and a beak, but the chick is covered in fuzzy gray down instead of smooth black-and-white feathers.",
      prompt: [
        "How are the parent penguin and the chick ALIKE?",
        "¿En qué se PARECEN el pingüino adulto y el polluelo?",
      ],
      options: [
        { id: "tr-g1-af-a", text: "Both have flippers and a beak." },
        { id: "tr-g1-af-b", text: "Both have smooth black-and-white feathers." },
        { id: "tr-g1-af-c", text: "Both have long deer legs." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g1-af-a"],
        misconceptions: {
          "tr-g1-af-b": {
            thinking: [
              "Only the parent has smooth black-and-white feathers; the chick has fuzzy gray down.",
              "Solo el adulto tiene plumas lisas; el polluelo tiene plumón gris esponjoso.",
            ],
          },
          "tr-g1-af-c": {
            thinking: [
              "Penguins do not have deer legs! Read the sentence with 'Both'.",
              "¡Los pingüinos no tienen patas de venado! Lee la oración con «Both».",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Find the word 'Both' in the penguin passage.",
          "Encuentra la palabra «Both» (Ambos) en el texto del pingüino.",
        ],
        hint: [
          "The passage says: 'Both the parent and the chick have flippers and a beak.'",
          "El texto dice: «Tanto el adulto como el polluelo tienen aletas y pico».",
        ],
        scaffold: [
          "Alike = flippers and a beak. Different = fuzzy gray down vs. smooth feathers.",
          "Igual = aletas y pico. Diferente = plumón gris vs. plumas lisas.",
        ],
        workedContrast: [
          "Feathers are different between parent and chick, while flippers and beaks are alike.",
          "Las plumas son diferentes, mientras que las aletas y el pico son iguales.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced comparing baby and parent animals using 'Both' and 'but' in Animal Families.",
        "Practicó comparar crías y animales adultos usando «Both» y «but» en Familias de animales.",
      ],
      revised: [
        "Added a clear contrast detail to show how a baby animal differs from its parent.",
        "Agregó un detalle de contraste para mostrar en qué se diferencia una cría de su padre.",
      ],
      languageMove: [
        "Comparing with 'Both ___ and ___ have ___, but ___.'",
        "Comparar con «Both ___ and ___ have ___, but ___».",
      ],
      question: [
        "What is one way a duckling is like a grown duck, and one way it is different?",
        "¿En qué se parece un patito a un pato grande y en qué es diferente?",
      ],
      offScreen: [
        "Look at two pets, birds, or pictures of animals together and name one thing both share and one difference.",
        "Observen juntos dos mascotas, aves o dibujos de animales y nombren algo que comparten y una diferencia.",
      ],
    },
  },

  // ── 3. Busy Neighborhood (Listening + Speaking · ELD-SI · Inform) ──────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g1-busy-neighborhood",
    band: "1",
    grades: ["1"],
    experienceMode: "discovery-adventure",
    topicTags: ["community", "helpers", "neighborhood", "jobs"],
    title: ["Busy Neighborhood", "Vecindario ocupado"],
    topicTitle: ["Busy Neighborhood", "Vecindario ocupado"],
    tagline: [
      "Walk down Main Street, listen to three neighborhood helpers, and tell who helps with each job.",
      "Camina por la calle principal, escucha a tres ayudantes del vecindario y di quién ayuda en cada trabajo.",
    ],
    curiosityChip: ["Who keeps our neighborhood safe, fed, and full of books?", "¿Quién mantiene nuestro vecindario seguro, alimentado y lleno de libros?"],
    audience: ["A new family moving onto Main Street", "Una familia nueva que se muda a la calle principal"],
    languageMove: [
      "Tell what community helpers do using 'A ___ works at the ___ to ___'",
      "Decir qué hacen los ayudantes de la comunidad usando «A ___ works at the ___ to ___»",
    ],
    keyUse: "Inform",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.supporting-details",
    priorSkillId: "listening.main-idea",
    nextSkillId: "speaking.clear-idea",
    skillRationale: [
      "Listening for who works where helps you give helpful directions and explain community roles.",
      "Escuchar quién trabaja en cada lugar te ayuda a dar indicaciones y explicar roles de la comunidad.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Community Clues", "Escuchar: Pistas de la comunidad"], href: "Listening" },
      next: { label: ["Speaking: Welcome a Neighbor", "Hablar: Da la bienvenida"], href: "speak" },
    },
    wida: {
      cluster: "1",
      standard: "ELD-SI",
      keyLanguageUse: "Inform",
      interpretiveId: "ELD-SI.K-3.Inform",
      expressiveId: "ELD-SI.K-3.Inform",
    },
    components: [
      "picture-scene",
      "source-listener",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "sentence-builder",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g1-neighborhood-v1",
    stateIds: [
      "g1-nb-start",
      "g1-nb-clues",
      "g1-nb-matched",
      "g1-nb-guided",
    ],
    scaffoldIds: [
      "g1-nb-audio",
      "g1-nb-frames",
      "g1-nb-word-bank",
      "g1-nb-es-bridge",
    ],
    textAlternative: [
      "Audio street tour with read-along text, helper-to-place matching, and speaking frames.",
      "Recorrido en audio con texto, tablero de ayudantes y lugares, y marcos para hablar.",
    ],
    transferTaskId: "cur-g1-neighborhood-transfer-v1",
    audienceStates: {
      start: [
        "New Family: Hello! Can you show us who helps on this street?",
        "Familia nueva: ¡Hola! ¿Nos muestras quién ayuda en esta calle?",
      ],
      clues: [
        "New Family: A library, a bakery, and a fire station — right nearby!",
        "Familia nueva: ¡Una biblioteca, una panadería y una estación de bomberos cerca!",
      ],
      decide: [
        "New Family: Great! We will visit Ms. Park at the library!",
        "Familia nueva: ¡Genial! ¡Visitaremos a la Sra. Park en la biblioteca!",
      ],
      build: [
        "New Family: Now we know where every helper works!",
        "Familia nueva: ¡Ahora sabemos dónde trabaja cada ayudante!",
      ],
      explain: [
        "New Family: Thank you for such a warm neighborhood tour!",
        "Familia nueva: ¡Gracias por un recorrido tan amable del vecindario!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "neighborhood",
      heading: ["Walk Down Main Street", "Paseo por la calle principal"],
      intro: [
        "Listen to the neighborhood walk and tap all three buildings on Main Street.",
        "Escucha el paseo por el vecindario y toca los tres edificios en la calle principal.",
      ],
      audioScript:
        "Main Street is busy today! At the library, Librarian Ms. Park helps kids borrow picture books. Next door at the bakery, Baker Luis bakes warm bread every morning. Across the street at the fire station, Firefighter Cora checks the shiny red truck so she can keep everyone safe.",
      clues: [
        {
          id: "g1-nb-c1",
          label: "Library",
          detail: "Ms. Park is a librarian who helps families borrow books.",
          kind: "place",
        },
        {
          id: "g1-nb-c2",
          label: "Bakery",
          detail: "Luis is a baker who bakes warm bread and muffins.",
          kind: "place",
        },
        {
          id: "g1-nb-c3",
          label: "Fire station",
          detail: "Cora is a firefighter who keeps the neighborhood safe.",
          kind: "place",
        },
      ],
    },
    decide: {
      prompt: [
        "The new family wants to borrow bedtime storybooks. Who should they visit?",
        "La familia nueva quiere pedir prestados cuentos. ¿A quién deben visitar?",
      ],
      options: [
        { id: "opt-librarian", text: "Ms. Park at the library." },
        { id: "opt-baker", text: "Luis at the bakery." },
        { id: "opt-firefighter", text: "Cora at the fire station." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-librarian"],
        misconceptions: {
          "opt-baker": {
            thinking: [
              "Luis bakes warm bread at the bakery, not storybooks.",
              "Luis hornea pan calientito en la panadería, no presta cuentos.",
            ],
          },
          "opt-firefighter": {
            thinking: [
              "Cora checks the fire truck to keep people safe. Who helps with books?",
              "Cora revisa el camión de bomberos para cuidar a la gente. ¿Quién ayuda con libros?",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap the Library clue. Who works there?",
          "Toca la pista de la Biblioteca. ¿Quién trabaja ahí?",
        ],
        hint: [
          "A librarian helps kids borrow books.",
          "Una bibliotecaria ayuda a los niños a pedir libros.",
        ],
        scaffold: [
          "Books -> Library (Ms. Park). Bread -> Bakery (Luis). Safety -> Fire station (Cora).",
          "Libros -> Biblioteca. Pan -> Panadería. Seguridad -> Estación de bomberos.",
        ],
        workedContrast: [
          "Bakers make food at the bakery; librarians share books at the library.",
          "Los panaderos hacen comida; las bibliotecarias prestan libros.",
        ],
      },
    },
    build: {
      prompt: [
        "Match each neighborhood helper to their workplace!",
        "¡Une cada ayudante del vecindario con su lugar de trabajo!",
      ],
      slots: [
        { id: "library", label: ["Library", "Biblioteca"] },
        { id: "bakery", label: ["Bakery", "Panadería"] },
        { id: "fire-station", label: ["Fire Station", "Estación de bomberos"] },
      ],
      items: [
        { id: "g1-nb-b1", text: "Librarian Ms. Park" },
        { id: "g1-nb-b2", text: "Baker Luis" },
        { id: "g1-nb-b3", text: "Firefighter Cora" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g1-nb-b1": ["library"],
          "g1-nb-b2": ["bakery"],
          "g1-nb-b3": ["fire-station"],
        },
      },
      coach: {
        noticePrompt: [
          "Listen to each job name: Librarian, Baker, Firefighter.",
          "Escucha cada nombre de trabajo: Bibliotecaria, Panadero, Bombera.",
        ],
        hint: [
          "Librarian -> Library, Baker -> Bakery, Firefighter -> Fire Station.",
          "Bibliotecaria -> Biblioteca, Panadero -> Panadería, Bombera -> Estación de bomberos.",
        ],
        scaffold: [
          "Each helper's job title gives a big clue about their building!",
          "¡El título de cada ayudante da una gran pista sobre su edificio!",
        ],
        workedContrast: [
          "A baker works in a bakery, while a firefighter works at a fire station.",
          "Un panadero trabaja en una panadería, mientras una bombera trabaja en la estación de bomberos.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Welcome the new family! Tell them about ONE helper on Main Street, where they work, and how they help.",
        "¡Da la bienvenida a la familia nueva! Cuéntales sobre UN ayudante, dónde trabaja y cómo ayuda.",
      ],
      connectors: ["at", "to", "and"],
      evidenceTerms: ["librarian", "library", "books", "baker", "bakery", "bread", "firefighter", "safe"],
      checklist: [
        ["I named a neighborhood helper.", "Nombré a un ayudante del vecindario."],
        ["I named the building where they work.", "Nombré el edificio donde trabaja."],
        ["I told how that person helps our community.", "Dije cómo esa persona ayuda a nuestra comunidad."],
      ],
      scaffolds: {
        frames: [
          "A ___ works at the ___ to help people ___.",
          "You can visit ___ at the ___ when you need ___.",
        ],
        framesEs: [
          "Un/Una ___ trabaja en ___ para ayudar a ___.",
          "Puedes visitar a ___ en ___ cuando necesites ___.",
        ],
        wordBank: ["librarian", "library", "books", "baker", "bakery", "bread", "firefighter", "fire station", "safe"],
      },
    },
    revise: {
      prompt: [
        "Listen to your welcome message! Add one specific detail about what the helper does each day.",
        "¡Escucha tu mensaje de bienvenida! Agrega un detalle específico sobre lo que hace el ayudante cada día.",
      ],
    },
    transfer: {
      id: "cur-g1-neighborhood-transfer-v1",
      title: ["Who Helps a Sick Puppy?", "¿Quién ayuda a un perrito enfermo?"],
      passage:
        "Down the block, Dr. Patel works at the animal clinic. She checks sore paws and helps pets feel healthy again.",
      prompt: [
        "Where should a family go if their dog hurts its paw?",
        "¿Adónde debe ir una familia si su perro se lastima una pata?",
      ],
      options: [
        { id: "tr-g1-nb-a", text: "To the animal clinic to see Dr. Patel." },
        { id: "tr-g1-nb-b", text: "To the bakery to buy bread." },
        { id: "tr-g1-nb-c", text: "To the library to borrow a book." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g1-nb-a"],
        misconceptions: {
          "tr-g1-nb-b": {
            thinking: [
              "A bakery sells bread, not medical care for pets.",
              "Una panadería vende pan, no atención médica para mascotas.",
            ],
          },
          "tr-g1-nb-c": {
            thinking: [
              "Libraries lend books, while Dr. Patel at the animal clinic cares for sore paws.",
              "Las bibliotecas prestan libros, mientras la Dra. Patel cuida patas lastimadas.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Who checks sore paws in the new passage?",
          "¿Quién revisa las patas lastimadas en el texto nuevo?",
        ],
        hint: [
          "Dr. Patel works at the animal clinic to help pets.",
          "La Dra. Patel trabaja en la clínica veterinaria para ayudar a las mascotas.",
        ],
        scaffold: [
          "Sore paw -> animal clinic -> Dr. Patel.",
          "Pata lastimada -> clínica veterinaria -> Dra. Patel.",
        ],
        workedContrast: [
          "Books come from a library; pet care comes from an animal clinic.",
          "Los libros vienen de la biblioteca; el cuidado de mascotas viene de la clínica veterinaria.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced naming community helpers, their workplaces, and how they help in Busy Neighborhood.",
        "Practicó nombrar ayudantes de la comunidad, sus lugares de trabajo y cómo ayudan en Vecindario ocupado.",
      ],
      revised: [
        "Added a specific action detail to explain what a neighborhood helper does.",
        "Agregó una acción específica para explicar qué hace un ayudante del vecindario.",
      ],
      languageMove: [
        "Using 'A ___ works at the ___ to ___' to describe community roles.",
        "Usar «A ___ works at the ___ to ___» para describir roles de la comunidad.",
      ],
      question: [
        "Which neighborhood helper would you most like to meet, and what would you ask them?",
        "¿A qué ayudante del vecindario te gustaría conocer y qué le preguntarías?",
      ],
      offScreen: [
        "On your next walk or ride, spot two community buildings and say who works inside and how they help.",
        "En su próximo paseo, ubiquen dos edificios de la comunidad y digan quién trabaja ahí y cómo ayuda.",
      ],
    },
  },

  // ── 4. Plant Helpers (Reading + Writing · ELD-SI · Explain) ────────────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g1-plant-helpers",
    band: "1",
    grades: ["1"],
    experienceMode: "discovery-adventure",
    topicTags: ["plants", "science", "roots-stem-leaves", "diagram"],
    title: ["Plant Helpers", "Partes ayudantes de la planta"],
    topicTitle: ["Plant Helpers", "Partes ayudantes de la planta"],
    tagline: [
      "Explore a sunflower diagram, match roots, stem, and leaves to their jobs, and write a plant sign.",
      "Explora un diagrama de girasol, une raíces, tallo y hojas con su función y escribe un letrero.",
    ],
    curiosityChip: ["How does each part of a plant help it stay alive?", "¿Cómo ayuda cada parte de la planta a mantenerla viva?"],
    audience: ["Visitors to our class window garden", "Visitantes de nuestro jardín de la ventana"],
    languageMove: [
      "Explain a plant part's job using 'The ___ helps the plant ___'",
      "Explicar la función de una parte usando «The ___ helps the plant ___»",
    ],
    keyUse: "Explain",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "reading.cause-effect",
    priorSkillId: "reading.literal-retrieval",
    nextSkillId: "writing.central-idea",
    skillRationale: [
      "Reading a labeled plant diagram helps you write clear science signs explaining how parts work.",
      "Leer un diagrama de planta etiquetado te ayuda a escribir letreros claros de ciencias.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Plant Diagram", "Lectura: Diagrama de planta"], href: "Reading" },
      next: { label: ["Writing: Science Sign", "Escritura: Letrero de ciencias"], href: "write" },
    },
    wida: {
      cluster: "1",
      standard: "ELD-SI",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SI.K-3.Explain",
      expressiveId: "ELD-SI.K-3.Explain",
    },
    components: [
      "picture-scene",
      "source-reader",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "sentence-builder",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g1-plant-helpers-v1",
    stateIds: [
      "g1-ph-start",
      "g1-ph-diagram",
      "g1-ph-matched",
      "g1-ph-written",
    ],
    scaffoldIds: [
      "g1-ph-audio",
      "g1-ph-frames",
      "g1-ph-word-bank",
      "g1-ph-es-bridge",
    ],
    textAlternative: [
      "Labeled plant diagram with audio read-aloud, part-to-job board, and sentence frames.",
      "Diagrama de planta con audio, tablero de partes y funciones, y marcos de oración.",
    ],
    transferTaskId: "cur-g1-plant-helpers-transfer-v1",
    audienceStates: {
      start: [
        "Window Garden: Our sunflower needs clear science labels!",
        "Jardín de la ventana: ¡Nuestro girasol necesita letreros claros de ciencias!",
      ],
      clues: [
        "Window Garden: Roots, stem, and leaves — every part has a job!",
        "Jardín de la ventana: ¡Raíces, tallo y hojas — cada parte tiene una función!",
      ],
      decide: [
        "Window Garden: Right! Roots drink water from the soil!",
        "Jardín de la ventana: ¡Exacto! ¡Las raíces beben agua de la tierra!",
      ],
      build: [
        "Window Garden: All three plant parts are matched to their jobs!",
        "Jardín de la ventana: ¡Las tres partes están unidas con su función!",
      ],
      explain: [
        "Window Garden: Your plant sign is ready for visitors to read!",
        "Jardín de la ventana: ¡Tu letrero está listo para los visitantes!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "plant-helpers",
      heading: ["Parts of a Sunflower", "Partes de un girasol"],
      intro: [
        "Read or listen to the sunflower diagram and tap the roots, stem, and leaves.",
        "Lee o escucha el diagrama del girasol y toca las raíces, el tallo y las hojas.",
      ],
      audioScript:
        "Every part of a sunflower has a special job! Under the soil, the roots drink water and hold the plant in place. The tall green stem carries water up and holds the plant upright. The wide leaves catch sunlight to make food for the plant.",
      clues: [
        {
          id: "g1-ph-c1",
          label: "Roots",
          detail: "Roots grow under the soil to drink water and hold the plant steady.",
          kind: "part",
        },
        {
          id: "g1-ph-c2",
          label: "Stem",
          detail: "The tall stem carries water up and holds the leaves and flower upright.",
          kind: "part",
        },
        {
          id: "g1-ph-c3",
          label: "Leaves",
          detail: "Green leaves catch sunlight to make food for the plant.",
          kind: "part",
        },
      ],
    },
    decide: {
      prompt: [
        "Which part of the sunflower drinks water from the soil?",
        "¿Qué parte del girasol bebe agua de la tierra?",
      ],
      options: [
        { id: "opt-roots", text: "The roots under the soil." },
        { id: "opt-leaves", text: "The wide green leaves." },
        { id: "opt-petals", text: "The yellow petals at the top." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-roots"],
        misconceptions: {
          "opt-leaves": {
            thinking: [
              "Leaves catch sunlight to make food. Which part is under the soil?",
              "Las hojas atrapan luz solar para hacer alimento. ¿Qué parte está bajo la tierra?",
            ],
          },
          "opt-petals": {
            thinking: [
              "Petals are at the top of the plant, far above the soil.",
              "Los pétalos están arriba de la planta, lejos de la tierra.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap the Roots clue under the soil. What is their job?",
          "Toca la pista de las Raíces bajo la tierra. ¿Cuál es su función?",
        ],
        hint: [
          "Roots drink water from the soil.",
          "Las raíces beben agua de la tierra.",
        ],
        scaffold: [
          "Roots -> drink water. Stem -> carries water up. Leaves -> catch sunlight.",
          "Raíces -> beben agua. Tallo -> lleva agua arriba. Hojas -> atrapan luz.",
        ],
        workedContrast: [
          "Leaves catch light in the air, while roots drink water in the soil.",
          "Las hojas atrapan luz en el aire, mientras las raíces beben agua en la tierra.",
        ],
      },
    },
    build: {
      prompt: [
        "Match each plant part to its special job!",
        "¡Une cada parte de la planta con su función especial!",
      ],
      slots: [
        { id: "roots", label: ["Roots", "Raíces"] },
        { id: "stem", label: ["Stem", "Tallo"] },
        { id: "leaves", label: ["Leaves", "Hojas"] },
      ],
      items: [
        { id: "g1-ph-b1", text: "Drink water from the soil" },
        { id: "g1-ph-b2", text: "Carry water up and hold the plant tall" },
        { id: "g1-ph-b3", text: "Catch sunlight to make food" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g1-ph-b1": ["roots"],
          "g1-ph-b2": ["stem"],
          "g1-ph-b3": ["leaves"],
        },
      },
      coach: {
        noticePrompt: [
          "Which part is underground, which is tall in the middle, and which catches sunlight?",
          "¿Qué parte está bajo tierra, cuál es alta en el medio y cuál atrapa la luz?",
        ],
        hint: [
          "Roots drink, stem carries, leaves catch sunlight.",
          "Raíces beben, tallo lleva agua, hojas atrapan luz del sol.",
        ],
        scaffold: [
          "Drink water -> Roots. Carry water -> Stem. Catch sunlight -> Leaves.",
          "Beber agua -> Raíces. Llevar agua -> Tallo. Atrapar luz -> Hojas.",
        ],
        workedContrast: [
          "The stem carries water like a straw, while leaves catch sunlight.",
          "El tallo lleva agua como un popote, mientras las hojas atrapan la luz del sol.",
        ],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a short science sign for our window garden! Pick one plant part and explain how it helps the plant.",
        "¡Escribe un letrero corto de ciencias para nuestro jardín! Elige una parte de la planta y explica cómo ayuda.",
      ],
      connectors: ["helps", "to", "because"],
      evidenceTerms: ["roots", "stem", "leaves", "water", "soil", "sunlight", "food"],
      checklist: [
        ["I named one plant part (roots, stem, or leaves).", "Nombré una parte de la planta (raíces, tallo u hojas)."],
        ["I explained its job clearly.", "Expliqué su función con claridad."],
        ["I used a science word from the diagram (water, soil, or sunlight).", "Usé una palabra de ciencias del diagrama (agua, tierra o luz del sol)."],
      ],
      scaffolds: {
        frames: [
          "The ___ helps the plant ___.",
          "The ___ is important because it ___.",
        ],
        framesEs: [
          "El/La ___ ayuda a la planta a ___.",
          "El/La ___ es importante porque ___.",
        ],
        wordBank: ["roots", "stem", "leaves", "water", "soil", "sunlight", "food", "helps"],
      },
    },
    revise: {
      prompt: [
        "Read your science sign! Can you add one more plant part so visitors learn two jobs?",
        "¡Lee tu letrero de ciencias! ¿Puedes agregar una parte más para que los visitantes aprendan dos funciones?",
      ],
    },
    transfer: {
      id: "cur-g1-plant-helpers-transfer-v1",
      title: ["Check the Bean Sprout", "Revisa el brote de frijol"],
      passage:
        "If a strong wind pushes a bean plant, one part under the dirt keeps it from tipping over.",
      prompt: [
        "Which plant part holds the bean plant steady in the dirt?",
        "¿Qué parte de la planta mantiene firme al frijol en la tierra?",
      ],
      options: [
        { id: "tr-g1-ph-a", text: "The roots." },
        { id: "tr-g1-ph-b", text: "The leaves." },
        { id: "tr-g1-ph-c", text: "The flower petals." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g1-ph-a"],
        misconceptions: {
          "tr-g1-ph-b": {
            thinking: [
              "Leaves grow in the air, not under the dirt.",
              "Las hojas crecen en el aire, no debajo de la tierra.",
            ],
          },
          "tr-g1-ph-c": {
            thinking: [
              "Petals are at the top of the plant, not holding it in the soil.",
              "Los pétalos están arriba, no sujetando la planta en la tierra.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Where does the clue say this part lives? Under the dirt!",
          "¿Dónde dice la pista que vive esta parte? ¡Bajo la tierra!",
        ],
        hint: [
          "Roots grow underground and anchor the plant.",
          "Las raíces crecen bajo tierra y sostienen la planta.",
        ],
        scaffold: [
          "Under the dirt + holds steady = roots.",
          "Bajo la tierra + mantiene firme = raíces.",
        ],
        workedContrast: [
          "Leaves catch sun up high; roots anchor the plant down low.",
          "Las hojas atrapan sol arriba; las raíces anclan la planta abajo.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced reading a plant diagram and explaining what roots, stems, and leaves do in Plant Helpers.",
        "Practicó leer un diagrama de planta y explicar qué hacen las raíces, el tallo y las hojas en Partes ayudantes de la planta.",
      ],
      revised: [
        "Expanded a science sign to explain more than one plant part.",
        "Amplió un letrero de ciencias para explicar más de una parte de la planta.",
      ],
      languageMove: [
        "Using 'The ___ helps the plant ___' to explain science functions.",
        "Usar «The ___ helps the plant ___» para explicar funciones científicas.",
      ],
      question: [
        "What does a stem do that is a little bit like a drinking straw?",
        "¿Qué hace un tallo que se parece un poco a un popote?",
      ],
      offScreen: [
        "When eating a vegetable like celery, carrots, or spinach, guess together whether it is a root, a stem, or a leaf!",
        "Al comer verduras como apio, zanahoria o espinaca, adivinen juntos si es raíz, tallo u hoja.",
      ],
    },
  },

  // ── 5. Classroom Museum (Reading + Writing · ELD-SI · Inform) ──────────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g1-classroom-museum",
    band: "1",
    grades: ["1"],
    experienceMode: "discovery-adventure",
    topicTags: ["materials", "sorting", "museum", "properties"],
    title: ["Classroom Museum", "Museo del salón"],
    topicTitle: ["Classroom Museum", "Museo del salón"],
    tagline: [
      "Sort objects for our class museum by what they are made of, and write a clear museum label.",
      "Clasifica objetos para el museo del salón según su material y escribe una etiqueta clara.",
    ],
    curiosityChip: ["Is it made of wood, metal, or cloth?", "¿Está hecho de madera, metal o tela?"],
    audience: ["Guests visiting our classroom museum", "Invitados que visitan nuestro museo del salón"],
    languageMove: [
      "Describe objects by material and texture using 'This ___ is made of ___ and feels ___'",
      "Describir objetos por material y textura usando «This ___ is made of ___ and feels ___»",
    ],
    keyUse: "Inform",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "reading.vocabulary-context",
    priorSkillId: "reading.literal-retrieval",
    nextSkillId: "writing.vocabulary",
    skillRationale: [
      "Sorting objects by material and texture builds exact describing words for informative writing.",
      "Clasificar objetos por material y textura desarrolla palabras precisas para escribir.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Material Cards", "Lectura: Tarjetas de materiales"], href: "Reading" },
      next: { label: ["Writing: Museum Label", "Escritura: Etiqueta de museo"], href: "write" },
    },
    wida: {
      cluster: "1",
      standard: "ELD-SI",
      keyLanguageUse: "Inform",
      interpretiveId: "ELD-SI.K-3.Inform",
      expressiveId: "ELD-SI.K-3.Inform",
    },
    components: [
      "picture-scene",
      "source-reader",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "sentence-builder",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g1-museum-v1",
    stateIds: [
      "g1-cm-start",
      "g1-cm-clues",
      "g1-cm-sorted",
      "g1-cm-labeled",
    ],
    scaffoldIds: [
      "g1-cm-audio",
      "g1-cm-frames",
      "g1-cm-word-bank",
      "g1-cm-es-bridge",
    ],
    textAlternative: [
      "Museum object cards with read-aloud audio, material sorting board, and label writing frames.",
      "Tarjetas del museo con audio, tablero de materiales y marcos para escribir etiquetas.",
    ],
    transferTaskId: "cur-g1-museum-transfer-v1",
    audienceStates: {
      start: [
        "Museum Guests: We can't wait to explore your classroom museum!",
        "Invitados del museo: ¡Queremos explorar su museo del salón!",
      ],
      clues: [
        "Museum Guests: Wood, metal, and soft cloth — neat collection!",
        "Invitados del museo: ¡Madera, metal y tela suave — gran colección!",
      ],
      decide: [
        "Museum Guests: That shiny spoon belongs on the Metal shelf!",
        "Invitados del museo: ¡Esa cuchara brillante va en el estante de Metal!",
      ],
      build: [
        "Museum Guests: Every museum table is neatly sorted!",
        "Invitados del museo: ¡Cada mesa del museo está bien ordenada!",
      ],
      explain: [
        "Museum Guests: Your label helped us learn all about this object!",
        "Invitados del museo: ¡Tu etiqueta nos ayudó a conocer este objeto!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "classroom-museum",
      heading: ["Our Classroom Museum Table", "Nuestra mesa del museo del salón"],
      intro: [
        "Read or listen to the three museum cards and tap each object to inspect it.",
        "Lee o escucha las tres tarjetas del museo y toca cada objeto para inspeccionarlo.",
      ],
      audioScript:
        "Our class built a materials museum! Item one is a wooden block — it is made of wood and feels hard and smooth. Item two is a silver spoon — it is made of metal and feels cool and shiny. Item three is a red scarf — it is made of cloth and feels soft and bendy.",
      clues: [
        {
          id: "g1-cm-c1",
          label: "Wooden block",
          detail: "Made of wood; feels hard and smooth.",
          kind: "object",
        },
        {
          id: "g1-cm-c2",
          label: "Silver spoon",
          detail: "Made of metal; feels cool, hard, and shiny.",
          kind: "object",
        },
        {
          id: "g1-cm-c3",
          label: "Red scarf",
          detail: "Made of cloth; feels soft and bendy.",
          kind: "object",
        },
      ],
    },
    decide: {
      prompt: [
        "Which museum object feels soft and bendy?",
        "¿Qué objeto del museo se siente suave y flexible?",
      ],
      options: [
        { id: "opt-scarf", text: "The red cloth scarf." },
        { id: "opt-block", text: "The wooden block." },
        { id: "opt-spoon", text: "The silver metal spoon." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-scarf"],
        misconceptions: {
          "opt-block": {
            thinking: [
              "Wood feels hard, not soft and bendy.",
              "La madera se siente dura, no suave y flexible.",
            ],
          },
          "opt-spoon": {
            thinking: [
              "Metal feels cool and hard. Tap the scarf clue to check cloth!",
              "El metal se siente frío y duro. ¡Toca la pista de la bufanda!",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap the Red scarf card. What two feeling words describe it?",
          "Toca la tarjeta de la Bufanda roja. ¿Qué dos palabras la describen?",
        ],
        hint: [
          "Cloth is soft and bendy.",
          "La tela es suave y flexible.",
        ],
        scaffold: [
          "Wood -> hard. Metal -> shiny and cool. Cloth -> soft and bendy.",
          "Madera -> dura. Metal -> brillante y frío. Tela -> suave y flexible.",
        ],
        workedContrast: [
          "A metal spoon cannot bend easily, while a cloth scarf folds softly.",
          "Una cuchara de metal no se dobla fácil, mientras una bufanda de tela sí.",
        ],
      },
    },
    build: {
      prompt: [
        "Sort each museum object onto the right material shelf!",
        "¡Clasifica cada objeto en el estante del material correcto!",
      ],
      slots: [
        { id: "wood", label: ["Wood", "Madera"] },
        { id: "metal", label: ["Metal", "Metal"] },
        { id: "cloth", label: ["Cloth", "Tela"] },
      ],
      items: [
        { id: "g1-cm-b1", text: "Building block" },
        { id: "g1-cm-b2", text: "Silver spoon" },
        { id: "g1-cm-b3", text: "Red scarf" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g1-cm-b1": ["wood"],
          "g1-cm-b2": ["metal"],
          "g1-cm-b3": ["cloth"],
        },
      },
      coach: {
        noticePrompt: [
          "Check what each object is made of: wood, metal, or cloth.",
          "Revisa de qué está hecho cada objeto: madera, metal o tela.",
        ],
        hint: [
          "Block -> Wood, Spoon -> Metal, Scarf -> Cloth.",
          "Bloque -> Madera, Cuchara -> Metal, Bufanda -> Tela.",
        ],
        scaffold: [
          "Wooden block -> Wood. Silver spoon -> Metal. Red scarf -> Cloth.",
          "Bloque -> Madera. Cuchara -> Metal. Bufanda -> Tela.",
        ],
        workedContrast: [
          "A wooden block belongs on Wood, not on the soft Cloth shelf.",
          "Un bloque de madera va en Madera, no en el estante de Tela.",
        ],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a museum label for ONE object. Tell what it is made of and how it feels!",
        "Escribe una etiqueta de museo para UN objeto. ¡Di de qué está hecho y cómo se siente!",
      ],
      connectors: ["and", "is"],
      evidenceTerms: ["wood", "metal", "cloth", "hard", "smooth", "shiny", "soft", "bendy"],
      checklist: [
        ["I named the museum object.", "Nombré el objeto del museo."],
        ["I told what material it is made of.", "Dije de qué material está hecho."],
        ["I used at least one describing word (hard, shiny, soft, or smooth).", "Usé al menos una palabra descriptiva (duro, brillante, suave o liso)."],
      ],
      scaffolds: {
        frames: [
          "This ___ is made of ___.",
          "This ___ is made of ___ and feels ___.",
        ],
        framesEs: [
          "Este/Esta ___ está hecho/a de ___.",
          "Este/Esta ___ está hecho/a de ___ y se siente ___.",
        ],
        wordBank: ["block", "spoon", "scarf", "wood", "metal", "cloth", "hard", "shiny", "soft", "smooth"],
      },
    },
    revise: {
      prompt: [
        "Check your museum label! Add a second describing word (like color or shape) so guests can picture it.",
        "¡Revisa tu etiqueta! Agrega una segunda palabra descriptiva (como color o forma) para que los invitados la imaginen.",
      ],
    },
    transfer: {
      id: "cur-g1-museum-transfer-v1",
      title: ["New Museum Donation!", "¡Nueva donación al museo!"],
      passage:
        "Sam brings a brass key from home. The key is shiny, cool to touch, and makes a clinking sound.",
      prompt: [
        "Which shelf should the brass key go on?",
        "¿En qué estante debe ir la llave de latón?",
      ],
      options: [
        { id: "tr-g1-cm-a", text: "The Metal shelf." },
        { id: "tr-g1-cm-b", text: "The Cloth shelf." },
        { id: "tr-g1-cm-c", text: "The Paper shelf." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g1-cm-a"],
        misconceptions: {
          "tr-g1-cm-b": {
            thinking: [
              "Cloth is soft and quiet; a shiny, cool, clinking key is metal.",
              "La tela es suave y silenciosa; una llave brillante y fría es de metal.",
            ],
          },
          "tr-g1-cm-c": {
            thinking: [
              "Paper tears easily and does not clink like a metal key.",
              "El papel se rasga fácil y no suena como una llave de metal.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What clues tell you what the key is made of? Shiny, cool, clinking!",
          "¿Qué pistas te dicen de qué está hecha la llave? ¡Brillante, fría, tintineante!",
        ],
        hint: [
          "Just like the silver spoon, the shiny key is made of metal.",
          "Igual que la cuchara plateada, la llave brillante es de metal.",
        ],
        scaffold: [
          "Shiny + cool + clinks = Metal shelf.",
          "Brillante + frío + suena = Estante de metal.",
        ],
        workedContrast: [
          "Soft cloth folds quietly, while hard metal is cool and shiny.",
          "La tela suave se dobla en silencio, mientras el metal duro es frío y brillante.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced sorting objects by material (wood, metal, cloth) and writing labels in Classroom Museum.",
        "Practicó clasificar objetos por material (madera, metal, tela) y escribir etiquetas en Museo del salón.",
      ],
      revised: [
        "Added a second describing word to make a museum label clearer.",
        "Agregó una segunda palabra descriptiva para hacer la etiqueta más clara.",
      ],
      languageMove: [
        "Describing objects with 'This ___ is made of ___ and feels ___.'",
        "Describir objetos con «This ___ is made of ___ and feels ___».",
      ],
      question: [
        "Can you find one thing made of wood and one thing made of metal right here?",
        "¿Puedes encontrar algo hecho de madera y algo hecho de metal aquí mismo?",
      ],
      offScreen: [
        "Pick three everyday items at home and make a mini table museum with spoken labels telling what each is made of.",
        "Elijan tres objetos cotidianos en casa y hagan un mini museo diciendo de qué está hecho cada uno.",
      ],
    },
  },

  // ── 6. Lost and Found (Listening + Writing · ELD-SI · Inform) ──────────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g1-lost-and-found",
    band: "1",
    grades: ["1"],
    experienceMode: "discovery-adventure",
    topicTags: ["describing", "attributes", "school", "clues"],
    title: ["Lost and Found", "Objetos perdidos"],
    topicTitle: ["Lost and Found", "Objetos perdidos"],
    tagline: [
      "Listen to three students describe their missing things, match each item, and write a lost-item note.",
      "Escucha a tres estudiantes describir sus cosas perdidas, une cada objeto y escribe una nota.",
    ],
    curiosityChip: ["Which mitten, bottle, and hat belong to each student?", "¿Qué guante, botella y gorro son de cada estudiante?"],
    audience: ["Mr. Gomez at the school Lost and Found", "El Sr. Gómez en Objetos Perdidos"],
    languageMove: [
      "Describe an object with two clues (color + pattern or size) using 'It is ___ with ___'",
      "Describir un objeto con dos pistas (color + patrón o tamaño) usando «It is ___ with ___»",
    ],
    keyUse: "Inform",
    domains: ["Listening", "Writing"],
    primaryMode: "write",
    skillId: "listening.supporting-details",
    priorSkillId: "listening.vocabulary-context",
    nextSkillId: "writing.evidence",
    skillRationale: [
      "Catching exact color and pattern details when listening helps you write clear descriptions.",
      "Captar detalles exactos de color y patrón al escuchar te ayuda a escribir descripciones claras.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Exact Details", "Escuchar: Detalles exactos"], href: "Listening" },
      next: { label: ["Writing: Describe It", "Escritura: Descríbelo"], href: "write" },
    },
    wida: {
      cluster: "1",
      standard: "ELD-SI",
      keyLanguageUse: "Inform",
      interpretiveId: "ELD-SI.K-3.Inform",
      expressiveId: "ELD-SI.K-3.Inform",
    },
    components: [
      "picture-scene",
      "source-listener",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "sentence-builder",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g1-lost-found-v1",
    stateIds: [
      "g1-lf-start",
      "g1-lf-clues",
      "g1-lf-matched",
      "g1-lf-note",
    ],
    scaffoldIds: [
      "g1-lf-audio",
      "g1-lf-frames",
      "g1-lf-word-bank",
      "g1-lf-es-bridge",
    ],
    textAlternative: [
      "Audio lost-item messages with transcript, matching board, and descriptive note frames.",
      "Mensajes en audio con texto, tablero para unir y marcos para escribir notas.",
    ],
    transferTaskId: "cur-g1-lost-found-transfer-v1",
    audienceStates: {
      start: [
        "Mr. Gomez: So many lost items in this bin! Let's match them!",
        "Sr. Gómez: ¡Cuántas cosas perdidas en la caja! ¡Vamos a unirlas!",
      ],
      clues: [
        "Mr. Gomez: Stripes, stars, and a red lid — great clues!",
        "Sr. Gómez: ¡Rayas, estrellas y tapa roja — excelentes pistas!",
      ],
      decide: [
        "Mr. Gomez: Found it! That striped hat belongs to Eli!",
        "Sr. Gómez: ¡Lo encontré! ¡Ese gorro de rayas es de Eli!",
      ],
      build: [
        "Mr. Gomez: All three students have their things back!",
        "Sr. Gómez: ¡Los tres estudiantes recuperaron sus cosas!",
      ],
      explain: [
        "Mr. Gomez: Your note makes it super easy to spot the right item!",
        "Sr. Gómez: ¡Tu nota hace muy fácil encontrar el objeto correcto!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "lost-and-found",
      heading: ["The School Lost and Found Bin", "La caja de Objetos Perdidos"],
      intro: [
        "Listen to the three student messages and tap each clue in the Lost and Found bin.",
        "Escucha los tres mensajes y toca cada pista en la caja de Objetos Perdidos.",
      ],
      audioScript:
        "Three kids lost things after recess! Eli says: 'My winter hat is green with yellow stripes.' Hana says: 'My water bottle is silver with a red lid.' Devon says: 'My mitten is blue with white stars.'",
      clues: [
        {
          id: "g1-lf-c1",
          label: "Eli's clue",
          detail: "Green winter hat with yellow stripes.",
          kind: "item",
        },
        {
          id: "g1-lf-c2",
          label: "Hana's clue",
          detail: "Silver water bottle with a red lid.",
          kind: "item",
        },
        {
          id: "g1-lf-c3",
          label: "Devon's clue",
          detail: "Blue mitten with white stars.",
          kind: "item",
        },
      ],
    },
    decide: {
      prompt: [
        "Mr. Gomez pulls out two green hats: one is plain green, and one has yellow stripes. Which one is Eli's?",
        "El Sr. Gómez saca dos gorros verdes: uno liso y uno con rayas amarillas. ¿Cuál es de Eli?",
      ],
      options: [
        { id: "opt-striped", text: "The green hat with yellow stripes." },
        { id: "opt-plain", text: "The plain green hat." },
        { id: "opt-stars", text: "The blue mitten with white stars." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-striped"],
        misconceptions: {
          "opt-plain": {
            thinking: [
              "Both hats are green, so check the second clue: yellow stripes!",
              "Ambos gorros son verdes, así que revisa la segunda pista: ¡rayas amarillas!",
            ],
          },
          "opt-stars": {
            thinking: [
              "The blue mitten with stars belongs to Devon, not Eli.",
              "El guante azul con estrellas es de Devon, no de Eli.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap Eli's clue. What pattern is on his green hat?",
          "Toca la pista de Eli. ¿Qué patrón tiene su gorro verde?",
        ],
        hint: [
          "Eli's hat has yellow stripes.",
          "El gorro de Eli tiene rayas amarillas.",
        ],
        scaffold: [
          "Color: green. Pattern: yellow stripes -> Eli's hat.",
          "Color: verde. Patrón: rayas amarillas -> Gorro de Eli.",
        ],
        workedContrast: [
          "Saying only 'green' matches two hats; adding 'with yellow stripes' picks the exact one.",
          "Decir solo «verde» coincide con dos gorros; agregar «con rayas amarillas» elige el exacto.",
        ],
      },
    },
    build: {
      prompt: [
        "Return each lost item to the right student!",
        "¡Devuelve cada objeto perdido al estudiante correcto!",
      ],
      slots: [
        { id: "eli", label: ["Eli", "Eli"] },
        { id: "hana", label: ["Hana", "Hana"] },
        { id: "devon", label: ["Devon", "Devon"] },
      ],
      items: [
        { id: "g1-lf-b1", text: "Green hat with yellow stripes" },
        { id: "g1-lf-b2", text: "Silver bottle with a red lid" },
        { id: "g1-lf-b3", text: "Blue mitten with white stars" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g1-lf-b1": ["eli"],
          "g1-lf-b2": ["hana"],
          "g1-lf-b3": ["devon"],
        },
      },
      coach: {
        noticePrompt: [
          "Match each student's name to the item they described.",
          "Une cada nombre de estudiante con el objeto que describió.",
        ],
        hint: [
          "Eli lost a hat, Hana lost a bottle, Devon lost a mitten.",
          "Eli perdió un gorro, Hana una botella y Devon un guante.",
        ],
        scaffold: [
          "Hat -> Eli. Bottle -> Hana. Mitten -> Devon.",
          "Gorro -> Eli. Botella -> Hana. Guante -> Devon.",
        ],
        workedContrast: [
          "Hana's item is a silver bottle, not a blue mitten.",
          "El objeto de Hana es una botella plateada, no un guante azul.",
        ],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a Lost and Found note for ONE of the items. Give TWO clues (like color and pattern) so Mr. Gomez finds the exact one!",
        "Escribe una nota de Objetos Perdidos para UNO de los objetos. ¡Da DOS pistas (como color y patrón) para encontrar el exacto!",
      ],
      connectors: ["with", "and"],
      evidenceTerms: ["green", "yellow stripes", "silver", "red lid", "blue", "white stars", "hat", "bottle", "mitten"],
      checklist: [
        ["I named the lost item.", "Nombré el objeto perdido."],
        ["I included its color.", "Incluí su color."],
        ["I added a second clue (stripes, stars, or lid color).", "Agregué una segunda pista (rayas, estrellas o color de la tapa)."],
      ],
      scaffolds: {
        frames: [
          "I lost my ___. It is ___ with ___.",
          "Please look for a ___ ___ with ___.",
        ],
        framesEs: [
          "Perdí mi ___. Es ___ con ___.",
          "Por favor busca un/una ___ ___ con ___.",
        ],
        wordBank: ["hat", "bottle", "mitten", "green", "silver", "blue", "with", "yellow stripes", "red lid", "white stars"],
      },
    },
    revise: {
      prompt: [
        "Check your Lost and Found note! If there are two items of the same color, does your second clue tell them apart?",
        "¡Revisa tu nota! Si hay dos objetos del mismo color, ¿tu segunda pista los distingue?",
      ],
    },
    transfer: {
      id: "cur-g1-lost-found-transfer-v1",
      title: ["Find the Right Lunchbox!", "¡Encuentra la lonchera correcta!"],
      passage:
        "There are three red lunchboxes on the bench. Sofia says, 'Mine is red with a yellow rocket sticker on the front.'",
      prompt: [
        "Which clue helps you pick Sofia's lunchbox from the three red ones?",
        "¿Qué pista te ayuda a elegir la lonchera de Sofía entre las tres rojas?",
      ],
      options: [
        { id: "tr-g1-lf-a", text: "The yellow rocket sticker on the front." },
        { id: "tr-g1-lf-b", text: "The fact that it is red." },
        { id: "tr-g1-lf-c", text: "The fact that it is on the bench." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g1-lf-a"],
        misconceptions: {
          "tr-g1-lf-b": {
            thinking: [
              "All three lunchboxes are red, so red alone cannot tell them apart.",
              "Las tres loncheras son rojas, así que solo «roja» no las distingue.",
            ],
          },
          "tr-g1-lf-c": {
            thinking: [
              "All three lunchboxes are on the bench. Look for the special sticker!",
              "Las tres están en la banca. ¡Busca la calcomanía especial!",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "All three lunchboxes are red. What is ONLY on Sofia's?",
          "Las tres loncheras son rojas. ¿Qué tiene SOLO la de Sofía?",
        ],
        hint: [
          "Look for the yellow rocket sticker.",
          "Busca la calcomanía de cohete amarillo.",
        ],
        scaffold: [
          "Same: red, on bench. Special clue: yellow rocket sticker.",
          "Igual: roja, en la banca. Pista especial: calcomanía de cohete amarillo.",
        ],
        workedContrast: [
          "A shared clue (red) matches all three; a unique clue (rocket sticker) finds the exact one.",
          "Una pista compartida (roja) coincide con las tres; una pista única (cohete) encuentra la exacta.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced giving two specific clues (color + pattern/detail) to describe objects in Lost and Found.",
        "Practicó dar dos pistas específicas (color + patrón/detalle) para describir objetos en Objetos perdidos.",
      ],
      revised: [
        "Checked that a description had enough detail to tell similar items apart.",
        "Verificó que una descripción tuviera suficientes detalles para distinguir objetos parecidos.",
      ],
      languageMove: [
        "Using 'It is ___ with ___' to give exact two-part descriptions.",
        "Usar «It is ___ with ___» para dar descripciones exactas de dos partes.",
      ],
      question: [
        "If you lost your favorite shirt or backpack, what two clues would help someone find it?",
        "Si perdieras tu camisa o mochila favorita, ¿qué dos pistas ayudarían a alguien a encontrarla?",
      ],
      offScreen: [
        "Pick one shoe or cup at home and practice giving two clues ('It is ___ with ___') so the other person guesses which one.",
        "Elijan un zapato o taza en casa y practiquen dar dos pistas («Es ___ con ___») para que la otra persona adivine.",
      ],
    },
  },

  // ── 7. Building a Bridge (Listening + Speaking · ELD-SI · Explain · Math) ──
  {
    schema: CURIOSITY_SCHEMA,
    id: "g1-building-a-bridge",
    band: "1",
    grades: ["1"],
    experienceMode: "discovery-adventure",
    topicTags: ["math-language", "length", "shapes", "engineering"],
    title: ["Building a Bridge", "Construyendo un puente"],
    topicTitle: ["Building a Bridge", "Construyendo un puente"],
    tagline: [
      "Compare block lengths and shapes to help two toy trucks cross a wide river gap.",
      "Compara longitudes y formas de bloques para ayudar a dos camiones de juguete a cruzar un río.",
    ],
    curiosityChip: ["Which block is long enough to cross the river?", "¿Qué bloque es lo bastante largo para cruzar el río?"],
    audience: ["Our classroom block-building team", "Nuestro equipo de construcción con bloques"],
    languageMove: [
      "Compare lengths and name shapes using 'longer than', 'shorter than', 'rectangle', and 'triangle'",
      "Comparar longitudes y nombrar formas usando «longer than», «shorter than», «rectangle» y «triangle»",
    ],
    keyUse: "Explain",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.comparisons",
    priorSkillId: "listening.visual-context",
    nextSkillId: "speaking.vocabulary",
    skillRationale: [
      "Using math comparison words like longer and shorter helps you explain why a shape fits a space.",
      "Usar palabras matemáticas como más largo y más corto te ayuda a explicar por qué una forma encaja.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Compare Lengths", "Escuchar: Comparar longitudes"], href: "Listening" },
      next: { label: ["Speaking: Explain Your Build", "Hablar: Explica tu construcción"], href: "speak" },
    },
    wida: {
      cluster: "1",
      standard: "ELD-SI",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SI.K-3.Explain",
      expressiveId: "ELD-SI.K-3.Explain",
    },
    components: [
      "picture-scene",
      "source-listener",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "sentence-builder",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g1-bridge-v1",
    stateIds: [
      "g1-br-start",
      "g1-br-measured",
      "g1-br-sorted",
      "g1-br-explained",
    ],
    scaffoldIds: [
      "g1-br-audio",
      "g1-br-frames",
      "g1-br-word-bank",
      "g1-br-es-bridge",
    ],
    textAlternative: [
      "Audio block-measurement clues, shape/length sorting board, and math-language speaking frames.",
      "Pistas de medición en audio, tablero de formas y longitudes, y marcos matemáticos para hablar.",
    ],
    transferTaskId: "cur-g1-bridge-transfer-v1",
    audienceStates: {
      start: [
        "Building Team: Our toy truck needs a bridge across the 6-cube river!",
        "Equipo de construcción: ¡Nuestro camión necesita un puente sobre el río de 6 cubos!",
      ],
      clues: [
        "Building Team: We measured all three wooden pieces with cubes!",
        "Equipo de construcción: ¡Medimos las tres piezas de madera con cubos!",
      ],
      decide: [
        "Building Team: The 8-cube rectangle spans both banks safely!",
        "Equipo de construcción: ¡El rectángulo de 8 cubos cruza ambas orillas con seguridad!",
      ],
      build: [
        "Building Team: Long pieces, short pieces, and triangle ramps are ready!",
        "Equipo de construcción: ¡Piezas largas, cortas y rampas triangulares listas!",
      ],
      explain: [
        "Building Team: Beep, beep! Our truck rolled right across your bridge!",
        "Equipo de construcción: ¡Bip, bip! ¡El camión cruzó por tu puente!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "bridge",
      heading: ["The Toy River Challenge", "El reto del río de juguete"],
      intro: [
        "Listen as the building team measures the blue river mat with snap cubes. Tap all three clues.",
        "Escucha mientras el equipo mide el río azul con cubos. Toca las tres pistas.",
      ],
      audioScript:
        "The blue river gap is 6 snap cubes wide. Board A is a short rectangle that is only 4 cubes long. Board B is a long rectangle that is 8 cubes long, so it is longer than the river! Block C is a triangle wedge that makes a smooth ramp up onto the bridge.",
      clues: [
        {
          id: "g1-br-c1",
          label: "Short Board A",
          detail: "Rectangle board that is 4 cubes long — shorter than the 6-cube river.",
          kind: "measure",
        },
        {
          id: "g1-br-c2",
          label: "Long Board B",
          detail: "Rectangle board that is 8 cubes long — longer than the 6-cube river.",
          kind: "measure",
        },
        {
          id: "g1-br-c3",
          label: "Triangle Ramp C",
          detail: "A triangle block with 3 sides that helps trucks drive up onto the board.",
          kind: "shape",
        },
      ],
    },
    decide: {
      prompt: [
        "The river is 6 cubes wide. Which board can cross from one bank to the other?",
        "El río mide 6 cubos de ancho. ¿Qué tabla puede cruzar de una orilla a la otra?",
      ],
      options: [
        { id: "opt-board-b", text: "Board B (8 cubes), because 8 is longer than 6." },
        { id: "opt-board-a", text: "Board A (4 cubes), because 4 is shorter than 6." },
        { id: "opt-ramp", text: "Only the small triangle ramp by itself." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-board-b"],
        misconceptions: {
          "opt-board-a": {
            thinking: [
              "Board A is only 4 cubes long, so it would fall into the 6-cube river!",
              "La Tabla A mide solo 4 cubos, ¡así que caería al río de 6 cubos!",
            ],
          },
          "opt-ramp": {
            thinking: [
              "The triangle ramp helps trucks climb up, but we need a long rectangle to span 6 cubes.",
              "La rampa triangular ayuda a subir, pero necesitamos un rectángulo largo para cruzar 6 cubos.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Compare 4 cubes and 8 cubes to the 6-cube river.",
          "Compara 4 cubos y 8 cubos con el río de 6 cubos.",
        ],
        hint: [
          "A bridge board must be LONGER than the 6-cube gap.",
          "Una tabla de puente debe ser MÁS LARGA que el espacio de 6 cubos.",
        ],
        scaffold: [
          "4 cubes < 6 cubes (too short). 8 cubes > 6 cubes (long enough!).",
          "4 cubos < 6 cubos (muy corta). 8 cubos > 6 cubos (¡suficiente!).",
        ],
        workedContrast: [
          "A shorter board falls in; a longer board rests safely on both sides.",
          "Una tabla más corta se cae; una más larga apoya bien en ambos lados.",
        ],
      },
    },
    build: {
      prompt: [
        "Sort the building blocks by their shape!",
        "¡Clasifica los bloques de construcción por su forma!",
      ],
      slots: [
        { id: "rectangle", label: ["Rectangle (4 sides)", "Rectángulo (4 lados)"] },
        { id: "triangle", label: ["Triangle (3 sides)", "Triángulo (3 lados)"] },
      ],
      items: [
        { id: "g1-br-b1", text: "Long Board B (8 cubes)" },
        { id: "g1-br-b2", text: "Short Board A (4 cubes)" },
        { id: "g1-br-b3", text: "Ramp Block C (3 sides)" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g1-br-b1": ["rectangle"],
          "g1-br-b2": ["rectangle"],
          "g1-br-b3": ["triangle"],
        },
      },
      coach: {
        noticePrompt: [
          "Which two blocks are flat rectangles, and which block has 3 sides?",
          "¿Qué dos bloques son rectángulos planos y cuál tiene 3 lados?",
        ],
        hint: [
          "Boards A and B are rectangles; Ramp C is a triangle.",
          "Las tablas A y B son rectángulos; la rampa C es un triángulo.",
        ],
        scaffold: [
          "Board A, Board B -> Rectangle. Ramp C -> Triangle.",
          "Tabla A, Tabla B -> Rectángulo. Rampa C -> Triángulo.",
        ],
        workedContrast: [
          "Rectangles have 4 sides for flat bridge decks; triangles have 3 sides for sloped ramps.",
          "Los rectángulos tienen 4 lados para puentes planos; los triángulos tienen 3 lados para rampas.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Explain to the building team why Board B works for the bridge. Use 'longer than' or 'shorter than'!",
        "Explica al equipo por qué la Tabla B sirve para el puente. ¡Usa «longer than» o «shorter than»!",
      ],
      connectors: ["because", "longer than", "shorter than"],
      evidenceTerms: ["Board B", "8 cubes", "6 cubes", "rectangle", "longer", "shorter", "triangle"],
      checklist: [
        ["I named the board that works (Board B).", "Nombré la tabla que funciona (Tabla B)."],
        ["I used a comparison word (longer than or shorter than).", "Usé una comparación (longer than o shorter than)."],
        ["I used cube measurements or a shape name (rectangle or triangle).", "Usé medidas en cubos o un nombre de forma (rectángulo o triángulo)."],
      ],
      scaffolds: {
        frames: [
          "Board B works because it is ___ than the river.",
          "We chose the ___ rectangle because ___ cubes is longer than ___ cubes.",
        ],
        framesEs: [
          "La Tabla B sirve porque es más ___ que el río.",
          "Elegimos el rectángulo ___ porque ___ cubos es más largo que ___ cubos.",
        ],
        wordBank: ["Board B", "rectangle", "triangle", "longer than", "shorter than", "8 cubes", "6 cubes", "because"],
      },
    },
    revise: {
      prompt: [
        "Say your bridge explanation again! Add why Board A would NOT work.",
        "¡Di tu explicación del puente otra vez! Agrega por qué la Tabla A NO funcionaría.",
      ],
    },
    transfer: {
      id: "cur-g1-bridge-transfer-v1",
      title: ["A Wider Stream!", "¡Un arroyo más ancho!"],
      passage:
        "Now the building team makes a wider stream that is 9 cubes across. They have a 7-cube stick and an 11-cube plank.",
      prompt: [
        "Which piece can cross the 9-cube stream?",
        "¿Qué pieza puede cruzar el arroyo de 9 cubos?",
      ],
      options: [
        { id: "tr-g1-br-a", text: "The 11-cube plank, because 11 is longer than 9." },
        { id: "tr-g1-br-b", text: "The 7-cube stick, because 7 is shorter than 9." },
        { id: "tr-g1-br-c", text: "Neither piece is needed." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g1-br-a"],
        misconceptions: {
          "tr-g1-br-b": {
            thinking: [
              "7 cubes is shorter than 9 cubes, so the stick cannot span the stream.",
              "7 cubos es más corto que 9 cubos, así que el palito no cruza el arroyo.",
            ],
          },
          "tr-g1-br-c": {
            thinking: [
              "To cross a 9-cube gap, we need a piece longer than 9 cubes.",
              "Para cruzar un espacio de 9 cubos, necesitamos una pieza más larga que 9 cubos.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Which number is bigger than 9: 7 or 11?",
          "¿Qué número es mayor que 9: 7 u 11?",
        ],
        hint: [
          "11 cubes is longer than 9 cubes.",
          "11 cubos es más largo que 9 cubos.",
        ],
        scaffold: [
          "7 < 9 (too short). 11 > 9 (long enough to cross!).",
          "7 < 9 (muy corto). 11 > 9 (¡suficiente para cruzar!).",
        ],
        workedContrast: [
          "7 cubes leaves a gap; 11 cubes rests on both sides of the 9-cube stream.",
          "7 cubos deja un hueco; 11 cubos apoya en ambos lados del arroyo de 9 cubos.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced comparing lengths (longer than / shorter than) and naming shapes (rectangle, triangle) in Building a Bridge.",
        "Practicó comparar longitudes (más largo / más corto) y nombrar formas (rectángulo, triángulo) en Construyendo un puente.",
      ],
      revised: [
        "Explained both why the long board worked and why the short board did not.",
        "Explicó por qué sirvió la tabla larga y por qué no sirvió la tabla corta.",
      ],
      languageMove: [
        "Using math comparison frames like '___ is longer than ___ because ___.'",
        "Usar marcos matemáticos de comparación como «___ is longer than ___ because ___».",
      ],
      question: [
        "Which is longer: your shoe or a kitchen spoon? How could you check?",
        "¿Qué es más largo: tu zapato o una cuchara de cocina? ¿Cómo podrías comprobarlo?",
      ],
      offScreen: [
        "Pick three household objects (a pencil, a book, a crayon) and line them up from shortest to longest together.",
        "Elijan tres objetos de casa (un lápiz, un libro, un crayón) y ordénenlos juntos del más corto al más largo.",
      ],
    },
  },

  // ── 8. The Picnic Plan (Reading + Writing · ELD-SI · Explain · Math) ───────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g1-the-picnic-plan",
    band: "1",
    grades: ["1"],
    experienceMode: "discovery-adventure",
    topicTags: ["math-language", "comparing-numbers", "more-fewer-equal", "picnic"],
    title: ["The Picnic Plan", "El plan de pícnic"],
    topicTitle: ["The Picnic Plan", "El plan de pícnic"],
    tagline: [
      "Check the picnic list for 6 friends using math words like more, fewer, and equal, then write a helper note.",
      "Revisa la lista del pícnic para 6 amigos usando más, menos e igual, y escribe una nota de ayuda.",
    ],
    curiosityChip: ["Do we have enough cups, apples, and napkins for 6 friends?", "¿Tenemos suficientes vasos, manzanas y servilletas para 6 amigos?"],
    audience: ["Our class picnic helpers", "Nuestros ayudantes del pícnic"],
    languageMove: [
      "Compare counts using math words: 'more than', 'fewer than', and 'equal to'",
      "Comparar cantidades usando palabras matemáticas: «more than», «fewer than» y «equal to»",
    ],
    keyUse: "Explain",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "reading.evidence",
    priorSkillId: "reading.literal-retrieval",
    nextSkillId: "writing.explain-evidence",
    skillRationale: [
      "Reading a count list and using more, fewer, and equal lets you explain math problems clearly in writing.",
      "Leer una lista de cantidades y usar más, menos e igual te permite explicar problemas matemáticos por escrito.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Picnic Counts", "Lectura: Cantidades del pícnic"], href: "Reading" },
      next: { label: ["Writing: Math Note", "Escritura: Nota de matemáticas"], href: "write" },
    },
    wida: {
      cluster: "1",
      standard: "ELD-SI",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SI.K-3.Explain",
      expressiveId: "ELD-SI.K-3.Explain",
    },
    components: [
      "picture-scene",
      "source-reader",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "sentence-builder",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g1-picnic-v1",
    stateIds: [
      "g1-pp-start",
      "g1-pp-counted",
      "g1-pp-sorted",
      "g1-pp-note",
    ],
    scaffoldIds: [
      "g1-pp-audio",
      "g1-pp-frames",
      "g1-pp-word-bank",
      "g1-pp-es-bridge",
    ],
    textAlternative: [
      "Readable picnic count list with audio, more/fewer/equal sorting board, and math writing frames.",
      "Lista legible de cantidades con audio, tablero de más/menos/igual y marcos de escritura matemática.",
    ],
    transferTaskId: "cur-g1-picnic-transfer-v1",
    audienceStates: {
      start: [
        "Picnic Helpers: 6 friends are coming! Help us check the basket!",
        "Ayudantes del pícnic: ¡Vienen 6 amigos! ¡Ayúdanos a revisar la canasta!",
      ],
      clues: [
        "Picnic Helpers: 6 apples, 4 cups, and 8 napkins — let's compare!",
        "Ayudantes del pícnic: ¡6 manzanas, 4 vasos y 8 servilletas — comparemos!",
      ],
      decide: [
        "Picnic Helpers: Good catch! We need 2 more cups!",
        "Ayudantes del pícnic: ¡Buen ojo! ¡Necesitamos 2 vasos más!",
      ],
      build: [
        "Picnic Helpers: Every item is sorted by Equal, Fewer, or More!",
        "Ayudantes del pícnic: ¡Cada artículo está clasificado en Igual, Menos o Más!",
      ],
      explain: [
        "Picnic Helpers: Thanks for your clear math note — picnic time!",
        "Ayudantes del pícnic: ¡Gracias por tu nota matemática — hora del pícnic!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "picnic",
      heading: ["Picnic Basket Count (6 Friends)", "Conteo de la canasta (6 amigos)"],
      intro: [
        "Read or listen to the picnic basket list for 6 friends, then tap all three clues.",
        "Lee o escucha la lista de la canasta para 6 amigos y toca las tres pistas.",
      ],
      audioScript:
        "Six friends are sitting on the picnic blanket. Let's check the basket! There are 6 red apples — equal to 6 friends. There are 4 blue cups — fewer than 6 friends! There are 8 paper napkins — more than 6 friends.",
      clues: [
        {
          id: "g1-pp-c1",
          label: "6 Red Apples",
          detail: "6 apples is equal to 6 friends — everyone gets one!",
          kind: "count",
        },
        {
          id: "g1-pp-c2",
          label: "4 Blue Cups",
          detail: "4 cups is fewer than 6 friends — 2 friends would have no cup.",
          kind: "count",
        },
        {
          id: "g1-pp-c3",
          label: "8 Napkins",
          detail: "8 napkins is more than 6 friends — there are 2 extra.",
          kind: "count",
        },
      ],
    },
    decide: {
      prompt: [
        "Which picnic item do we NOT have enough of for all 6 friends?",
        "¿De qué artículo del pícnic NO tenemos suficiente para los 6 amigos?",
      ],
      options: [
        { id: "opt-cups", text: "Blue cups, because 4 is fewer than 6." },
        { id: "opt-apples", text: "Red apples, because 6 is equal to 6." },
        { id: "opt-napkins", text: "Paper napkins, because 8 is more than 6." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-cups"],
        misconceptions: {
          "opt-apples": {
            thinking: [
              "6 apples matches 6 friends exactly — that is equal!",
              "6 manzanas coinciden exacto con 6 amigos — ¡es igual!",
            ],
          },
          "opt-napkins": {
            thinking: [
              "8 napkins is MORE than 6, so we even have extras.",
              "8 servilletas es MÁS que 6, así que hasta sobran.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Compare 6, 4, and 8 to the number 6. Which number is smaller?",
          "Compara 6, 4 y 8 con el número 6. ¿Qué número es menor?",
        ],
        hint: [
          "4 cups is fewer than 6 friends.",
          "4 vasos es menos que 6 amigos.",
        ],
        scaffold: [
          "6 = 6 (equal). 8 > 6 (more). 4 < 6 (fewer -> we need more cups!).",
          "6 = 6 (igual). 8 > 6 (más). 4 < 6 (menos -> ¡necesitamos más vasos!).",
        ],
        workedContrast: [
          "More means extras left over; fewer means not enough for everyone.",
          "Más significa que sobran; menos significa que no alcanza para todos.",
        ],
      },
    },
    build: {
      prompt: [
        "Compare each count to 6 friends: Equal to 6, Fewer than 6, or More than 6!",
        "¡Compara cada cantidad con 6 amigos: Igual a 6, Menos que 6 o Más que 6!",
      ],
      slots: [
        { id: "equal", label: ["Equal to 6", "Igual a 6"] },
        { id: "fewer", label: ["Fewer than 6", "Menos que 6"] },
        { id: "more", label: ["More than 6", "Más que 6"] },
      ],
      items: [
        { id: "g1-pp-b1", text: "6 red apples" },
        { id: "g1-pp-b2", text: "4 blue cups" },
        { id: "g1-pp-b3", text: "8 paper napkins" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g1-pp-b1": ["equal"],
          "g1-pp-b2": ["fewer"],
          "g1-pp-b3": ["more"],
        },
      },
      coach: {
        noticePrompt: [
          "Which count matches 6 exactly, which is less, and which is greater?",
          "¿Qué cantidad es exactamente 6, cuál es menor y cuál es mayor?",
        ],
        hint: [
          "6 apples -> Equal, 4 cups -> Fewer, 8 napkins -> More.",
          "6 manzanas -> Igual, 4 vasos -> Menos, 8 servilletas -> Más.",
        ],
        scaffold: [
          "6 = Equal to 6. 4 = Fewer than 6. 8 = More than 6.",
          "6 = Igual a 6. 4 = Menos que 6. 8 = Más que 6.",
        ],
        workedContrast: [
          "8 is greater than 6 (More), while 4 is less than 6 (Fewer).",
          "8 es mayor que 6 (Más), mientras 4 es menor que 6 (Menos).",
        ],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a short note to the picnic helpers telling what we need to pack. Use 'fewer than' or 'more than'!",
        "Escribe una nota corta a los ayudantes diciendo qué falta empacar. ¡Usa «fewer than» o «more than»!",
      ],
      connectors: ["because", "fewer than", "more than", "equal to"],
      evidenceTerms: ["4 cups", "6 friends", "2 more", "fewer", "equal", "apples", "napkins"],
      checklist: [
        ["I named the item we need (blue cups).", "Nombré el artículo que necesitamos (vasos azules)."],
        ["I used a math comparison word (fewer than, more than, or equal to).", "Usé una comparación matemática (fewer than, more than o equal to)."],
        ["I used numbers from the picnic list (4 and 6).", "Usé números de la lista del pícnic (4 y 6)."],
      ],
      scaffolds: {
        frames: [
          "We need more ___ because ___ is fewer than ___.",
          "We have ___ apples, which is equal to ___ friends, but we only have ___ cups.",
        ],
        framesEs: [
          "Necesitamos más ___ porque ___ es menos que ___.",
          "Tenemos ___ manzanas, que es igual a ___ amigos, pero solo tenemos ___ vasos.",
        ],
        wordBank: ["cups", "fewer than", "more than", "equal to", "4", "6", "8", "because"],
      },
    },
    revise: {
      prompt: [
        "Check your picnic note! Add HOW MANY more cups we need (count from 4 up to 6!).",
        "¡Revisa tu nota! Agrega CUÁNTOS vasos más necesitamos (¡cuenta de 4 hasta 6!).",
      ],
    },
    transfer: {
      id: "cur-g1-picnic-transfer-v1",
      title: ["Snack Table Check", "Revisión de la mesa de merienda"],
      passage:
        "At the snack table, there are 5 chairs and 5 kids. There are 7 juice boxes on the tray.",
      prompt: [
        "Which sentence is TRUE about the snack table?",
        "¿Qué oración es VERDADERA sobre la mesa de merienda?",
      ],
      options: [
        { id: "tr-g1-pp-a", text: "The number of chairs is equal to the number of kids, and there are more juice boxes than kids." },
        { id: "tr-g1-pp-b", text: "There are fewer juice boxes than kids." },
        { id: "tr-g1-pp-c", text: "There are more chairs than juice boxes." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g1-pp-a"],
        misconceptions: {
          "tr-g1-pp-b": {
            thinking: [
              "7 juice boxes is MORE than 5 kids, not fewer.",
              "7 jugos es MÁS que 5 niños, no menos.",
            ],
          },
          "tr-g1-pp-c": {
            thinking: [
              "There are 5 chairs and 7 juice boxes, so 5 is fewer than 7.",
              "Hay 5 sillas y 7 jugos, así que 5 es menos que 7.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Compare 5 chairs to 5 kids, and 7 juice boxes to 5 kids.",
          "Compara 5 sillas con 5 niños, y 7 jugos con 5 niños.",
        ],
        hint: [
          "5 equals 5, and 7 is more than 5.",
          "5 es igual a 5, y 7 es más que 5.",
        ],
        scaffold: [
          "Chairs (5) = Kids (5). Juice boxes (7) > Kids (5).",
          "Sillas (5) = Niños (5). Jugos (7) > Niños (5).",
        ],
        workedContrast: [
          "Equal means the exact same number (5 and 5); more means a bigger number (7 vs. 5).",
          "Igual significa el mismo número (5 y 5); más significa un número mayor (7 vs. 5).",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced comparing numbers with math words (more than, fewer than, equal to) in The Picnic Plan.",
        "Practicó comparar números con palabras matemáticas (más que, menos que, igual a) en El plan de pícnic.",
      ],
      revised: [
        "Added how many more cups were needed to make the counts equal.",
        "Agregó cuántos vasos más hacían falta para igualar las cantidades.",
      ],
      languageMove: [
        "Using '___ is fewer than / more than / equal to ___' to explain math comparisons.",
        "Usar «___ is fewer than / more than / equal to ___» para explicar comparaciones matemáticas.",
      ],
      question: [
        "If we have 5 forks and 7 people, do we have more or fewer forks than people?",
        "Si tenemos 5 tenedores y 7 personas, ¿tenemos más o menos tenedores que personas?",
      ],
      offScreen: [
        "While setting the table tonight, count plates and cups together and ask if they are equal, more, or fewer than the people eating.",
        "Al poner la mesa hoy, cuenten platos y vasos juntos y pregunten si son igual, más o menos que las personas.",
      ],
    },
  },

  // ── 9. Our Five Senses (Listening + Speaking · ELD-SI · Inform) ────────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g1-our-five-senses",
    band: "1",
    grades: ["1"],
    experienceMode: "discovery-adventure",
    topicTags: ["five-senses", "science", "observation", "popcorn"],
    title: ["Our Five Senses", "Nuestros cinco sentidos"],
    topicTitle: ["Our Five Senses", "Nuestros cinco sentidos"],
    tagline: [
      "Visit a warm kitchen making popcorn, match each observation to a sense, and share what you notice.",
      "Visita una cocina tibia haciendo palomitas, une cada observación con un sentido y comparte lo que notas.",
    ],
    curiosityChip: ["How do all five senses explore fresh popcorn?", "¿Cómo exploran los cinco sentidos las palomitas recién hechas?"],
    audience: ["Our science observation partners", "Nuestros compañeros de observación científica"],
    languageMove: [
      "Share sensory observations using 'I hear/smell/feel ___ with my ___'",
      "Compartir observaciones sensoriales usando «I hear/smell/feel ___ with my ___»",
    ],
    keyUse: "Inform",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.vocabulary-context",
    priorSkillId: "listening.supporting-details",
    nextSkillId: "speaking.details",
    skillRationale: [
      "Matching observations to the five senses builds rich science vocabulary for describing the world.",
      "Unir observaciones con los cinco sentidos desarrolla vocabulario científico para describir el mundo.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Sense Clues", "Escuchar: Pistas de sentidos"], href: "Listening" },
      next: { label: ["Speaking: Share Observations", "Hablar: Comparte observaciones"], href: "speak" },
    },
    wida: {
      cluster: "1",
      standard: "ELD-SI",
      keyLanguageUse: "Inform",
      interpretiveId: "ELD-SI.K-3.Inform",
      expressiveId: "ELD-SI.K-3.Inform",
    },
    components: [
      "picture-scene",
      "source-listener",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "sentence-builder",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g1-senses-v1",
    stateIds: [
      "g1-fs-start",
      "g1-fs-clues",
      "g1-fs-sorted",
      "g1-fs-shared",
    ],
    scaffoldIds: [
      "g1-fs-audio",
      "g1-fs-frames",
      "g1-fs-word-bank",
      "g1-fs-es-bridge",
    ],
    textAlternative: [
      "Audio popcorn kitchen scene with transcript, senses sorting board, and speaking frames.",
      "Escena en audio de cocina con palomitas, tablero de sentidos y marcos para hablar.",
    ],
    transferTaskId: "cur-g1-senses-transfer-v1",
    audienceStates: {
      start: [
        "Science Partner: Pop, pop, pop! Let's use our senses!",
        "Compañero de ciencias: ¡Pop, pop, pop! ¡Usemos nuestros sentidos!",
      ],
      clues: [
        "Science Partner: Ears, nose, and hands — so many clues!",
        "Compañero de ciencias: ¡Oídos, nariz y manos — cuántas pistas!",
      ],
      decide: [
        "Science Partner: Yes! Our ears hear the loud popping sound!",
        "Compañero de ciencias: ¡Sí! ¡Nuestros oídos escuchan el sonido fuerte!",
      ],
      build: [
        "Science Partner: Every popcorn clue is matched to its sense!",
        "Compañero de ciencias: ¡Cada pista está unida con su sentido!",
      ],
      explain: [
        "Science Partner: Your five-senses report sounds delicious!",
        "Compañero de ciencias: ¡Tu reporte de cinco sentidos suena delicioso!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "five-senses",
      heading: ["Popcorn Science Lab", "Laboratorio de palomitas"],
      intro: [
        "Listen to the popcorn scene and tap all three sensory clues.",
        "Escucha la escena de las palomitas y toca las tres pistas de los sentidos.",
      ],
      audioScript:
        "We are making warm popcorn! With our ears, we hear a loud 'pop, pop, pop!' inside the pot. With our noses, we smell warm buttery corn in the air. With our hands, we feel the fluffy, bumpy white pieces. With our eyes we see fluffy clouds, and with our tongues we taste salty crunch!",
      clues: [
        {
          id: "g1-fs-c1",
          label: "Loud pop-pop-pop",
          detail: "Our ears hear the loud popping sound inside the pot.",
          kind: "hearing",
        },
        {
          id: "g1-fs-c2",
          label: "Buttery smell",
          detail: "Our noses smell the warm butter scent in the kitchen.",
          kind: "smell",
        },
        {
          id: "g1-fs-c3",
          label: "Bumpy & fluffy",
          detail: "Our hands feel the warm, bumpy, fluffy popcorn pieces.",
          kind: "touch",
        },
      ],
    },
    decide: {
      prompt: [
        "Even with your eyes closed, which sense tells you the popcorn is popping inside the pot?",
        "Incluso con los ojos cerrados, ¿qué sentido te dice que las palomitas están tronando?",
      ],
      options: [
        { id: "opt-hearing", text: "Hearing, using our ears to hear 'pop, pop, pop!'" },
        { id: "opt-sight", text: "Sight, using our eyes." },
        { id: "opt-taste", text: "Taste, using our tongues before opening the pot." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-hearing"],
        misconceptions: {
          "opt-sight": {
            thinking: [
              "If your eyes are closed, you cannot use sight! Which sense hears sounds?",
              "Si tienes los ojos cerrados, no usas la vista. ¿Qué sentido escucha sonidos?",
            ],
          },
          "opt-taste": {
            thinking: [
              "You cannot taste popcorn while it is still inside the hot pot.",
              "No puedes probar las palomitas mientras siguen dentro de la olla caliente.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What body part listens to the 'pop, pop, pop' sound?",
          "¿Qué parte del cuerpo escucha el sonido «pop, pop, pop»?",
        ],
        hint: [
          "Ears use the sense of hearing.",
          "Los oídos usan el sentido del oído.",
        ],
        scaffold: [
          "Sound -> ears -> Hearing.",
          "Sonido -> oídos -> Oído (Hearing).",
        ],
        workedContrast: [
          "Eyes see colors and shapes; ears hear popping sounds.",
          "Los ojos ven colores y formas; los oídos escuchan sonidos.",
        ],
      },
    },
    build: {
      prompt: [
        "Match each popcorn observation to the right sense!",
        "¡Une cada observación de las palomitas con el sentido correcto!",
      ],
      slots: [
        { id: "hearing", label: ["Hearing (Ears)", "Oído (Oídos)"] },
        { id: "smell", label: ["Smell (Nose)", "Olfato (Nariz)"] },
        { id: "touch", label: ["Touch (Hands)", "Tacto (Manos)"] },
      ],
      items: [
        { id: "g1-fs-b1", text: "Loud 'pop, pop, pop!'" },
        { id: "g1-fs-b2", text: "Warm buttery scent" },
        { id: "g1-fs-b3", text: "Bumpy, fluffy texture" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g1-fs-b1": ["hearing"],
          "g1-fs-b2": ["smell"],
          "g1-fs-b3": ["touch"],
        },
      },
      coach: {
        noticePrompt: [
          "Which clue is a sound, which is a scent, and which is how it feels?",
          "¿Qué pista es un sonido, cuál es un olor y cuál es cómo se siente?",
        ],
        hint: [
          "Pop -> Hearing, Buttery scent -> Smell, Bumpy -> Touch.",
          "Pop -> Oído, Olor a mantequilla -> Olfato, Esponjoso -> Tacto.",
        ],
        scaffold: [
          "Ears -> sound. Nose -> scent. Hands -> texture.",
          "Oídos -> sonido. Nariz -> olor. Manos -> textura.",
        ],
        workedContrast: [
          "You smell a buttery scent with your nose, not with your ears.",
          "Hueles la mantequilla con tu nariz, no con tus oídos.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Share ONE popcorn observation with your science partner! Name what you noticed and which sense you used.",
        "¡Comparte UNA observación de palomitas con tu compañero! Nombra qué notaste y qué sentido usaste.",
      ],
      connectors: ["with", "and"],
      evidenceTerms: ["ears", "hear", "nose", "smell", "hands", "feel", "pop", "buttery", "bumpy", "salty"],
      checklist: [
        ["I named a sensory clue about the popcorn.", "Nombré una pista sensorial de las palomitas."],
        ["I named the sense or body part used.", "Nombré el sentido o la parte del cuerpo usada."],
        ["I used a clear describing word (loud, warm, buttery, or bumpy).", "Usé una palabra descriptiva clara (fuerte, tibio, mantecoso o esponjoso)."],
      ],
      scaffolds: {
        frames: [
          "I ___ the ___ popcorn with my ___.",
          "With my ___, I notice that the popcorn is ___.",
        ],
        framesEs: [
          "Yo ___ las palomitas ___ con mi/mis ___.",
          "Con mi/mis ___, noto que las palomitas son ___.",
        ],
        wordBank: ["hear", "smell", "feel", "see", "taste", "ears", "nose", "hands", "loud", "buttery", "bumpy", "warm"],
      },
    },
    revise: {
      prompt: [
        "Share your science report again! Add a SECOND sense so your partner gets two popcorn clues.",
        "¡Comparte tu reporte otra vez! Agrega un SEGUNDO sentido para dar dos pistas.",
      ],
    },
    transfer: {
      id: "cur-g1-senses-transfer-v1",
      title: ["Mystery Fruit Check!", "¡Revisión de fruta misteriosa!"],
      passage:
        "Kai holds a bright yellow lemon. When Kai squeezes a tiny drop on his tongue, it tastes very sour!",
      prompt: [
        "Which sense tells Kai that the lemon is sour?",
        "¿Qué sentido le dice a Kai que el limón es ácido?",
      ],
      options: [
        { id: "tr-g1-fs-a", text: "Taste, using his tongue." },
        { id: "tr-g1-fs-b", text: "Hearing, using his ears." },
        { id: "tr-g1-fs-c", text: "Sight, using his eyes." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g1-fs-a"],
        misconceptions: {
          "tr-g1-fs-b": {
            thinking: [
              "You cannot hear whether a fruit is sour or sweet!",
              "¡No puedes escuchar si una fruta es ácida o dulce!",
            ],
          },
          "tr-g1-fs-c": {
            thinking: [
              "Eyes see that the lemon is yellow, while the tongue tastes sour.",
              "Los ojos ven que el limón es amarillo, mientras la lengua saborea lo ácido.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What body part did Kai use to notice the sour flavor?",
          "¿Qué parte del cuerpo usó Kai para notar el sabor ácido?",
        ],
        hint: [
          "Our tongue uses the sense of taste.",
          "Nuestra lengua usa el sentido del gusto.",
        ],
        scaffold: [
          "Yellow -> sight. Sour on tongue -> taste.",
          "Amarillo -> vista. Ácido en la lengua -> gusto.",
        ],
        workedContrast: [
          "Sight notices color; taste notices sweet or sour flavor.",
          "La vista nota el color; el gusto nota lo dulce o ácido.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced matching observations to the five senses in Our Five Senses.",
        "Practicó unir observaciones con los cinco sentidos en Nuestros cinco sentidos.",
      ],
      revised: [
        "Expanded an observation to include two different senses.",
        "Amplió una observación para incluir dos sentidos diferentes.",
      ],
      languageMove: [
        "Using 'I hear/smell/feel ___ with my ___' to report sensory details.",
        "Usar «I hear/smell/feel ___ with my ___» para reportar detalles sensoriales.",
      ],
      question: [
        "What is one sound you can hear right now, and one texture you can feel?",
        "¿Qué sonido puedes escuchar ahora mismo y qué textura puedes sentir?",
      ],
      offScreen: [
        "During snack time, explore one food together using all five senses: look, touch, listen, smell, and taste.",
        "Durante la merienda, exploren un alimento juntos con los cinco sentidos: mirar, tocar, escuchar, oler y probar.",
      ],
    },
  },

  // ── 10. Story Sequence (Reading + Speaking · ELD-SI · Narrate) ─────────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g1-story-sequence",
    band: "1",
    grades: ["1"],
    experienceMode: "discovery-adventure",
    topicTags: ["story", "sequence", "beginning-middle-end", "retell"],
    title: ["Story Sequence", "Secuencia del cuento"],
    topicTitle: ["Story Sequence", "Secuencia del cuento"],
    tagline: [
      "Read a funny bakery story, put the beginning, middle, and end in order, and retell it with transition words.",
      "Lee un cuento divertido de panadería, ordena el principio, medio y final, y cuéntalo con conectores.",
    ],
    curiosityChip: ["What happened to the runaway muffin tin?", "¿Qué pasó con el molde de panquecitos?"],
    audience: ["Our reading buddy across the table", "Nuestro compañero de lectura"],
    languageMove: [
      "Retell a story in order using 'First ___, next ___, finally ___'",
      "Volver a contar un cuento en orden usando «First ___, next ___, finally ___»",
    ],
    keyUse: "Narrate",
    domains: ["Reading", "Speaking"],
    primaryMode: "speak",
    skillId: "reading.sequence",
    priorSkillId: "reading.literal-retrieval",
    nextSkillId: "speaking.organization",
    skillRationale: [
      "Putting events in Beginning, Middle, and End order helps your listener follow the whole story.",
      "Ordenar eventos en Principio, Medio y Final ayuda a que quien escucha siga todo el cuento.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Story Order", "Lectura: Orden del cuento"], href: "Reading" },
      next: { label: ["Speaking: Retell in Order", "Hablar: Relata en orden"], href: "speak" },
    },
    wida: {
      cluster: "1",
      standard: "ELD-SI",
      keyLanguageUse: "Narrate",
      interpretiveId: "ELD-SI.K-3.Narrate",
      expressiveId: "ELD-SI.K-3.Narrate",
    },
    components: [
      "picture-scene",
      "source-reader",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "sentence-builder",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g1-sequence-v1",
    stateIds: [
      "g1-sq-start",
      "g1-sq-read",
      "g1-sq-ordered",
      "g1-sq-retold",
    ],
    scaffoldIds: [
      "g1-sq-audio",
      "g1-sq-frames",
      "g1-sq-word-bank",
      "g1-sq-es-bridge",
    ],
    textAlternative: [
      "Three-part illustrated story with audio read-aloud, beginning/middle/end slots, and retell frames.",
      "Cuento ilustrado en tres partes con audio, espacios de principio/medio/final y marcos de relato.",
    ],
    transferTaskId: "cur-g1-sequence-transfer-v1",
    audienceStates: {
      start: [
        "Reading Buddy: Tell me what happened in the blueberry muffin story!",
        "Compañero de lectura: ¡Cuéntame qué pasó en el cuento de los panquecitos de moras!",
      ],
      clues: [
        "Reading Buddy: Batter, oven, and sharing — I see all three parts!",
        "Compañero de lectura: ¡Masa, horno y compartir — veo las tres partes!",
      ],
      decide: [
        "Reading Buddy: Aha! Mixing the blueberries came BEFORE baking!",
        "Compañero de lectura: ¡Ajá! ¡Mezclar las moras pasó ANTES de hornear!",
      ],
      build: [
        "Reading Buddy: Beginning, Middle, and End are in perfect order!",
        "Compañero de lectura: ¡Principio, Medio y Final están en orden perfecto!",
      ],
      explain: [
        "Reading Buddy: Awesome retell! I could picture every step!",
        "Compañero de lectura: ¡Excelente relato! ¡Pude imaginar cada paso!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "story-sequence",
      heading: ["Toby's Blueberry Muffins", "Los panquecitos de moras de Toby"],
      intro: [
        "Read or listen to Toby's baking story and tap the three story clues.",
        "Lee o escucha el cuento de cocina de Toby y toca las tres pistas.",
      ],
      audioScript:
        "First, Toby and Grandpa mixed flour, milk, and sweet blueberries in a big blue bowl. Next, Grandpa slid the muffin tin into the warm oven until the tops puffed up golden brown. Finally, Toby carried a basket of warm muffins next door to share with his neighbor.",
      clues: [
        {
          id: "g1-sq-c1",
          label: "Mixing bowl",
          detail: "First, Toby and Grandpa mixed flour, milk, and blueberries.",
          kind: "beginning",
        },
        {
          id: "g1-sq-c2",
          label: "Warm oven",
          detail: "Next, the muffins baked in the oven until golden brown.",
          kind: "middle",
        },
        {
          id: "g1-sq-c3",
          label: "Sharing basket",
          detail: "Finally, Toby shared warm muffins with his neighbor.",
          kind: "end",
        },
      ],
    },
    decide: {
      prompt: [
        "What happened RIGHT AFTER Toby and Grandpa mixed the batter?",
        "¿Qué pasó JUSTO DESPUÉS de que Toby y el abuelo mezclaron la masa?",
      ],
      options: [
        { id: "opt-baked", text: "Grandpa baked the muffins in the warm oven." },
        { id: "opt-shared", text: "Toby shared raw batter with the neighbor." },
        { id: "opt-picked", text: "They planted a blueberry bush." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-baked"],
        misconceptions: {
          "opt-shared": {
            thinking: [
              "Toby shared warm muffins at the END, after baking them!",
              "Toby compartió panquecitos tibios al FINAL, ¡después de hornearlos!",
            ],
          },
          "opt-picked": {
            thinking: [
              "The story starts with mixing blueberries in a bowl, not planting a bush.",
              "El cuento empieza mezclando moras en un tazón, no plantando un arbusto.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Look for the word 'Next' in the story.",
          "Busca la palabra «Next» (Después) en el cuento.",
        ],
        hint: [
          "First they mixed, NEXT Grandpa slid the tin into the oven.",
          "Primero mezclaron, DESPUÉS el abuelo metió el molde al horno.",
        ],
        scaffold: [
          "Beginning: mixed batter. Middle: baked in oven. End: shared muffins.",
          "Principio: mezclaron masa. Medio: hornearon. Final: compartieron panquecitos.",
        ],
        workedContrast: [
          "You have to bake muffins in the middle BEFORE you can share warm muffins at the end.",
          "Tienes que hornear los panquecitos en el medio ANTES de compartirlos al final.",
        ],
      },
    },
    build: {
      prompt: [
        "Put Toby's story in order: Beginning, Middle, End!",
        "¡Ordena el cuento de Toby: Principio, Medio, Final!",
      ],
      slots: [
        { id: "beginning", label: ["Beginning (First)", "Principio (Primero)"] },
        { id: "middle", label: ["Middle (Next)", "Medio (Después)"] },
        { id: "end", label: ["End (Finally)", "Final (Por último)"] },
      ],
      items: [
        { id: "g1-sq-b1", text: "Toby and Grandpa mix the blueberry batter." },
        { id: "g1-sq-b2", text: "The muffins bake golden brown in the oven." },
        { id: "g1-sq-b3", text: "Toby shares warm muffins with his neighbor." },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g1-sq-b1": ["beginning"],
          "g1-sq-b2": ["middle"],
          "g1-sq-b3": ["end"],
        },
      },
      coach: {
        noticePrompt: [
          "Which event uses 'First', which uses 'Next', and which uses 'Finally'?",
          "¿Qué evento usa «First», cuál usa «Next» y cuál usa «Finally»?",
        ],
        hint: [
          "Mix -> Beginning, Bake -> Middle, Share -> End.",
          "Mezclar -> Principio, Hornear -> Medio, Compartir -> Final.",
        ],
        scaffold: [
          "First mix, next bake, finally share!",
          "¡Primero mezclar, después hornear, por último compartir!",
        ],
        workedContrast: [
          "Sharing warm muffins only makes sense at the end after baking.",
          "Compartir panquecitos tibios solo tiene sentido al final después de hornear.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Retell Toby's muffin story to your reading buddy in order using First, Next, and Finally!",
        "¡Vuelve a contar el cuento de Toby en orden usando First, Next y Finally!",
      ],
      connectors: ["first", "next", "then", "finally"],
      evidenceTerms: ["Toby", "Grandpa", "mixed", "blueberries", "oven", "baked", "neighbor", "shared"],
      checklist: [
        ["I told the beginning using 'First'.", "Conté el principio usando «First»."],
        ["I told the middle using 'Next' or 'Then'.", "Conté el medio usando «Next» o «Then»."],
        ["I told the ending using 'Finally' or 'Last'.", "Conté el final usando «Finally» o «Last»."],
      ],
      scaffolds: {
        frames: [
          "First, ___. Next, ___. Finally, ___.",
          "In the beginning, ___. Then, ___. At the end, ___.",
        ],
        framesEs: [
          "Primero, ___. Después, ___. Por último, ___.",
          "Al principio, ___. Luego, ___. Al final, ___.",
        ],
        wordBank: ["First", "Next", "Finally", "Toby", "Grandpa", "mixed", "baked", "muffins", "shared", "neighbor"],
      },
    },
    revise: {
      prompt: [
        "Listen to your retell! Make sure you included all three parts in order and named who Toby shared with.",
        "¡Escucha tu relato! Asegúrate de incluir las tres partes en orden y nombrar con quién compartió Toby.",
      ],
    },
    transfer: {
      id: "cur-g1-sequence-transfer-v1",
      title: ["Order the Snowman Story!", "¡Ordena el cuento del muñeco de nieve!"],
      passage:
        "Three mixed-up steps: (A) Put a carrot nose on the snowman's face. (B) Roll three big snowballs. (C) Stack the snowballs from largest to smallest.",
      prompt: [
        "Which step MUST come FIRST?",
        "¿Qué paso DEBE ir PRIMERO?",
      ],
      options: [
        { id: "tr-g1-sq-a", text: "Roll three big snowballs." },
        { id: "tr-g1-sq-b", text: "Put a carrot nose on the face." },
        { id: "tr-g1-sq-c", text: "Stack the snowballs before rolling them." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g1-sq-a"],
        misconceptions: {
          "tr-g1-sq-b": {
            thinking: [
              "There is no snowman face yet until you roll and stack the snowballs!",
              "¡Todavía no hay cara del muñeco hasta que hagas y apiles las bolas de nieve!",
            ],
          },
          "tr-g1-sq-c": {
            thinking: [
              "You have to roll the snowballs first before you can stack them.",
              "Tienes que hacer las bolas de nieve primero antes de apilarlas.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What do you need to make BEFORE you can stack anything?",
          "¿Qué necesitas hacer ANTES de poder apilar algo?",
        ],
        hint: [
          "First roll the snowballs, next stack them, finally add the carrot nose.",
          "Primero haz las bolas, después apílalas, por último pon la nariz de zanahoria.",
        ],
        scaffold: [
          "First -> Roll snowballs. Next -> Stack them. Finally -> Add nose.",
          "Primero -> Hacer bolas. Después -> Apilarlas. Por último -> Poner nariz.",
        ],
        workedContrast: [
          "Decorating comes last; rolling the snowballs comes first.",
          "Decorar va al final; hacer las bolas de nieve va primero.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced putting story events in Beginning, Middle, and End order in Story Sequence.",
        "Practicó ordenar eventos en Principio, Medio y Final en Secuencia del cuento.",
      ],
      revised: [
        "Checked that all three sequence words (First, Next, Finally) were in the right order.",
        "Verificó que las tres palabras de secuencia (Primero, Después, Por último) estuvieran en orden.",
      ],
      languageMove: [
        "Retelling stories with 'First ___, Next ___, Finally ___.'",
        "Volver a contar cuentos con «First ___, Next ___, Finally ___».",
      ],
      question: [
        "What happened first, next, and finally when you got ready for dinner or school today?",
        "¿Qué pasó primero, después y por último cuando te preparaste para la escuela o la cena hoy?",
      ],
      offScreen: [
        "After a favorite cartoon or book, ask your child to retell it in just 3 sentences: First, Next, Finally.",
        "Después de un cuento o caricatura, pídele a tu hijo que lo cuente en 3 oraciones: Primero, Después, Por último.",
      ],
    },
  },
]);
