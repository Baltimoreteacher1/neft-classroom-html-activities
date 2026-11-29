// Curiosity Practice Loop — Kindergarten Picture Discovery Missions (curiosity-mission/1).
// 10 audio-first, non-reader-friendly missions with large picture scenes, tap-to-explore clues,
// simple matching boards, and tap-to-speak sentence choices covering Listening, Speaking, Reading, and Writing.
import { CURIOSITY_SCHEMA } from "./schema.js";

export const MISSIONS_K = Object.freeze([
  // ── 1. My Classroom (Listening + Speaking · ELD-SI · Inform) ───────────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "k-my-classroom",
    band: "K",
    grades: ["K"],
    experienceMode: "picture-discovery",
    topicTags: ["classroom", "school", "objects", "naming"],
    title: ["My Classroom", "Mi salón de clases"],
    topicTitle: ["My Classroom", "Mi salón de clases"],
    tagline: [
      "Tap around the classroom picture, listen for clues, and tell a new friend where to find things.",
      "Toca el dibujo del salón, escucha las pistas y dile a un amigo nuevo dónde encontrar las cosas.",
    ],
    curiosityChip: ["Where do the crayons and books live?", "¿Dónde viven los crayones y los libros?"],
    audience: ["A new friend visiting our room", "Un amigo nuevo que visita nuestro salón"],
    languageMove: [
      "Name classroom objects and tell where they belong using 'I see ___' and 'It is ___'",
      "Nombrar objetos del salón y decir dónde van usando «I see ___» y «It is ___»",
    ],
    keyUse: "Inform",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.visual-context",
    priorSkillId: "listening.supporting-details",
    nextSkillId: "speaking.clear-idea",
    skillRationale: [
      "Listening with picture clues helps you name classroom tools and share clear ideas with friends.",
      "Escuchar con pistas visuales te ayuda a nombrar útiles del salón y compartir ideas claras con amigos.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Picture Clues", "Escuchar: Pistas en dibujos"], href: "Listening" },
      next: { label: ["Speaking: Tell a Friend", "Hablar: Cuéntale a un amigo"], href: "speak" },
    },
    wida: {
      cluster: "K",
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
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-k-classroom-v1",
    stateIds: [
      "k-cls-looking",
      "k-cls-clues-tapped",
      "k-cls-sorted",
      "k-cls-shared",
    ],
    scaffoldIds: [
      "k-cls-audio-replay",
      "k-cls-tap-sentences",
      "k-cls-es-bridge",
    ],
    textAlternative: [
      "Tap-to-hear picture labels, audio replay button, and tap-to-choose sentences.",
      "Etiquetas con audio en el dibujo, botón para repetir y oraciones para tocar y elegir.",
    ],
    transferTaskId: "cur-k-classroom-transfer-v1",
    audienceStates: {
      start: [
        "New Friend: I want to draw! Where are the crayons?",
        "Amigo nuevo: ¡Quiero dibujar! ¿Dónde están los crayones?",
      ],
      clues: [
        "New Friend: Ooh! You found the spots in our room!",
        "Amigo nuevo: ¡Oh! ¡Encontraste los lugares de nuestro salón!",
      ],
      decide: [
        "New Friend: Now I know where to go for art!",
        "Amigo nuevo: ¡Ahora sé adónde ir para arte!",
      ],
      build: [
        "New Friend: Everything is in its right spot!",
        "Amigo nuevo: ¡Todo está en su lugar correcto!",
      ],
      explain: [
        "New Friend: Thank you for showing me our classroom!",
        "Amigo nuevo: ¡Gracias por mostrarme nuestro salón!",
      ],
    },
    source: {
      kind: "picture-scene",
      sceneArt: "classroom",
      heading: ["Look Inside Our Classroom", "Mira dentro de nuestro salón"],
      intro: [
        "Tap play to listen, then tap the glowing spots in the classroom picture.",
        "Toca reproducir para escuchar y luego toca los puntos brillantes del salón.",
      ],
      audioScript:
        "Welcome to our classroom! The picture books sit on the low shelf by the rug. The crayons and paper live on the art table. Our backpacks hang on the hooks by the door.",
      clues: [
        {
          id: "k-cls-c1",
          label: "Book shelf",
          detail: "Picture books sit neatly on the low shelf next to the reading rug.",
          kind: "place",
        },
        {
          id: "k-cls-c2",
          label: "Art table",
          detail: "Bright crayons and drawing paper are ready on the art table.",
          kind: "place",
        },
        {
          id: "k-cls-c3",
          label: "Coat hooks",
          detail: "Backpacks and jackets hang on the hooks by the door.",
          kind: "place",
        },
      ],
    },
    decide: {
      prompt: [
        "Your friend wants to draw a picture. Where should they go?",
        "Tu amigo quiere hacer un dibujo. ¿Adónde debe ir?",
      ],
      options: [
        { id: "opt-art", text: "The art table with crayons and paper." },
        { id: "opt-hooks", text: "The coat hooks by the door." },
        { id: "opt-rug", text: "The reading rug with picture books." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-art"],
        misconceptions: {
          "opt-hooks": {
            thinking: [
              "Hooks hold backpacks and coats, not crayons for drawing.",
              "Los ganchos son para mochilas y abrigos, no para crayones.",
            ],
          },
          "opt-rug": {
            thinking: [
              "The rug is for reading books. Listen again for where the crayons live.",
              "La alfombra es para leer libros. Escucha otra vez dónde viven los crayones.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap the art table clue. What is sitting on that table?",
          "Toca la pista de la mesa de arte. ¿Qué hay sobre esa mesa?",
        ],
        hint: [
          "Look for the place that has crayons and paper.",
          "Busca el lugar que tiene crayones y papel.",
        ],
        scaffold: [
          "Books go on the shelf. Backpacks go on hooks. Crayons go on the art table.",
          "Los libros van en el estante. Las mochilas en los ganchos. Los crayones en la mesa de arte.",
        ],
        workedContrast: [
          "Reading a book uses the shelf, while drawing a picture uses the art table.",
          "Leer un libro usa el estante, mientras que dibujar usa la mesa de arte.",
        ],
      },
    },
    build: {
      prompt: [
        "Put each classroom item in the spot where it belongs!",
        "¡Pon cada objeto del salón en el lugar donde va!",
      ],
      slots: [
        { id: "art-table", label: ["Art Table", "Mesa de arte"] },
        { id: "book-shelf", label: ["Book Shelf", "Estante de libros"] },
      ],
      items: [
        { id: "k-cls-b1", text: "Box of crayons" },
        { id: "k-cls-b2", text: "Story book" },
        { id: "k-cls-b3", text: "Drawing paper" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "k-cls-b1": ["art-table"],
          "k-cls-b2": ["book-shelf"],
          "k-cls-b3": ["art-table"],
        },
      },
      coach: {
        noticePrompt: [
          "Which things do we use to draw, and which thing do we read?",
          "¿Qué cosas usamos para dibujar y cuál usamos para leer?",
        ],
        hint: [
          "Crayons and paper go together on the art table.",
          "Los crayones y el papel van juntos en la mesa de arte.",
        ],
        scaffold: [
          "Story book -> Book Shelf. Crayons and drawing paper -> Art Table.",
          "Libro de cuentos -> Estante de libros. Crayones y papel -> Mesa de arte.",
        ],
        workedContrast: [
          "A book is for reading on the shelf, not for drawing at the art table.",
          "Un libro es para leer en el estante, no para dibujar en la mesa de arte.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Tap a sentence to tell your new friend where to find the crayons, or say it out loud!",
        "¡Toca una oración para decirle a tu amigo dónde encontrar los crayones, o dila en voz alta!",
      ],
      tapChoices: [
        "I see crayons on the art table.",
        "I see books on the low shelf.",
        "It is a backpack on the hook.",
      ],
      connectors: ["on", "by", "in"],
      evidenceTerms: ["crayons", "art table", "books", "shelf", "backpack", "hook"],
      checklist: [
        ["I named one classroom object.", "Nombré un objeto del salón."],
        ["I told where the object is.", "Dije dónde está el objeto."],
      ],
      scaffolds: {
        frames: ["I see ___ on the ___.", "It is on the ___."],
        framesEs: ["Veo ___ en ___.", "Está en ___."],
        wordBank: ["crayons", "books", "art table", "shelf", "backpack"],
      },
    },
    revise: {
      prompt: [
        "Listen to your sentence! Can you add one more detail, like the color or the spot?",
        "¡Escucha tu oración! ¿Puedes agregar un detalle más, como el color o el lugar?",
      ],
    },
    transfer: {
      id: "cur-k-classroom-transfer-v1",
      title: ["Clean-Up Time!", "¡Hora de recoger!"],
      passage: "Clean-up song! Leo is holding a red paintbrush after painting.",
      prompt: [
        "Where should Leo put the paintbrush?",
        "¿Dónde debe poner Leo el pincel?",
      ],
      options: [
        { id: "tr-k-cls-a", text: "On the art table with the art tools." },
        { id: "tr-k-cls-b", text: "Inside a picture book." },
        { id: "tr-k-cls-c", text: "On the floor by the door." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-k-cls-a"],
        misconceptions: {
          "tr-k-cls-b": {
            thinking: [
              "Paintbrushes can make books messy! They belong with art tools.",
              "¡Los pinceles pueden manchar los libros! Van con los materiales de arte.",
            ],
          },
          "tr-k-cls-c": {
            thinking: [
              "Putting things on the floor makes people trip. Art tools go on the art table.",
              "Dejar cosas en el piso hace tropezar. Los útiles de arte van en la mesa de arte.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What kind of tool is a paintbrush?",
          "¿Qué tipo de herramienta es un pincel?",
        ],
        hint: [
          "A paintbrush is for art, just like crayons.",
          "Un pincel es para arte, igual que los crayones.",
        ],
        scaffold: [
          "Art tools like crayons and paintbrushes live at the art table.",
          "Los útiles de arte como crayones y pinceles van en la mesa de arte.",
        ],
        workedContrast: [
          "Books go on the shelf; art tools go on the art table.",
          "Los libros van en el estante; los útiles de arte van en la mesa de arte.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced naming classroom objects and telling where they belong in My Classroom.",
        "Practicó nombrar objetos del salón y decir dónde van en Mi salón de clases.",
      ],
      revised: [
        "Added a clearer location detail to help a friend find classroom supplies.",
        "Agregó un detalle de lugar más claro para ayudar a un amigo a encontrar útiles.",
      ],
      languageMove: [
        "Using simple complete sentences like 'I see ___ on the ___.'",
        "Usar oraciones completas simples como «I see ___ on the ___».",
      ],
      question: [
        "What is your favorite spot in your classroom, and what lives there?",
        "¿Cuál es tu lugar favorito en tu salón y qué hay ahí?",
      ],
      offScreen: [
        "Play a 1-minute I-Spy game at home: 'I see a ___ on the ___!'",
        "Jueguen 1 minuto a Veo-Veo en casa: «Veo un/una ___ en ___».",
      ],
    },
  },

  // ── 2. Colors Around Us (Listening + Speaking · ELD-SI · Inform) ───────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "k-colors-around-us",
    band: "K",
    grades: ["K"],
    experienceMode: "picture-discovery",
    topicTags: ["colors", "describing", "sorting", "park"],
    title: ["Colors Around Us", "Colores a nuestro alrededor"],
    topicTitle: ["Colors Around Us", "Colores a nuestro alrededor"],
    tagline: [
      "Spot bright colors in the park, sort objects by color, and tell what color you see.",
      "Encuentra colores brillantes en el parque, clasifica objetos por color y di qué color ves.",
    ],
    curiosityChip: ["What bright colors are hiding in the park?", "¿Qué colores brillantes se esconden en el parque?"],
    audience: ["Milo the park painter", "Milo, el pintor del parque"],
    languageMove: [
      "Describe everyday objects by color using 'It is ___' and 'I see a ___ ___'",
      "Describir objetos cotidianos por color usando «It is ___» y «I see a ___ ___»",
    ],
    keyUse: "Inform",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.vocabulary-context",
    priorSkillId: "listening.visual-context",
    nextSkillId: "speaking.vocabulary",
    skillRationale: [
      "Matching color words to pictures helps you describe things clearly when you speak.",
      "Unir palabras de colores con dibujos te ayuda a describir cosas con claridad al hablar.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Color Words", "Escuchar: Palabras de colores"], href: "Listening" },
      next: { label: ["Speaking: Describe It", "Hablar: Descríbelo"], href: "speak" },
    },
    wida: {
      cluster: "K",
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
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-k-colors-v1",
    stateIds: [
      "k-col-start",
      "k-col-spotted",
      "k-col-sorted",
      "k-col-told",
    ],
    scaffoldIds: [
      "k-col-audio",
      "k-col-tap-choices",
      "k-col-es-bridge",
    ],
    textAlternative: [
      "Audio descriptions of park colors with large tap clues and tap-to-speak color sentences.",
      "Descripciones en audio de colores del parque con pistas grandes y oraciones tocables.",
    ],
    transferTaskId: "cur-k-colors-transfer-v1",
    audienceStates: {
      start: [
        "Milo: I want to paint the park! Help me spot the colors.",
        "Milo: ¡Quiero pintar el parque! Ayúdame a encontrar los colores.",
      ],
      clues: [
        "Milo: Look at all those bright colors you found!",
        "Milo: ¡Mira todos esos colores brillantes que encontraste!",
      ],
      decide: [
        "Milo: Yellow paint is ready for my canvas!",
        "Milo: ¡La pintura amarilla está lista para mi lienzo!",
      ],
      build: [
        "Milo: My red and blue paint jars are sorted!",
        "Milo: ¡Mis frascos de pintura roja y azul están ordenados!",
      ],
      explain: [
        "Milo: Your color words made my painting shine!",
        "Milo: ¡Tus palabras de colores hicieron brillar mi pintura!",
      ],
    },
    source: {
      kind: "picture-scene",
      sceneArt: "colors",
      heading: ["Color Walk in the Park", "Paseo de colores en el parque"],
      intro: [
        "Listen to Milo, then tap each bright thing in the park picture.",
        "Escucha a Milo y luego toca cada cosa brillante en el dibujo del parque.",
      ],
      audioScript:
        "Look around the park! A big yellow sun shines in the blue sky. A red wagon rolls on the green grass. A blue bird sits on the brown bench.",
      clues: [
        {
          id: "k-col-c1",
          label: "Yellow sun",
          detail: "The big yellow sun shines high in the sky.",
          kind: "color",
        },
        {
          id: "k-col-c2",
          label: "Red wagon",
          detail: "A shiny red wagon rolls across the green grass.",
          kind: "color",
        },
        {
          id: "k-col-c3",
          label: "Blue bird",
          detail: "A little blue bird rests on the park bench.",
          kind: "color",
        },
      ],
    },
    decide: {
      prompt: [
        "Milo wants to paint the sun. Which color paint does Milo need?",
        "Milo quiere pintar el sol. ¿Qué color de pintura necesita Milo?",
      ],
      options: [
        { id: "opt-yellow", text: "Yellow paint, like the bright sun." },
        { id: "opt-brown", text: "Brown paint, like the park bench." },
        { id: "opt-green", text: "Green paint, like the grass." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-yellow"],
        misconceptions: {
          "opt-brown": {
            thinking: [
              "The bench is brown, not the sun. Tap the sun clue to hear its color.",
              "La banca es café, no el sol. Toca la pista del sol para escuchar su color.",
            ],
          },
          "opt-green": {
            thinking: [
              "The grass is green. Listen again for the color of the sun.",
              "El pasto es verde. Escucha otra vez el color del sol.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap the sun in the sky. What color word did you hear?",
          "Toca el sol en el cielo. ¿Qué palabra de color escuchaste?",
        ],
        hint: [
          "Listen to the first part: 'A big ___ sun shines.'",
          "Escucha la primera parte: «Un gran sol ___ brilla».",
        ],
        scaffold: [
          "Grass is green. The wagon is red. The sun is yellow.",
          "El pasto es verde. La carreta es roja. El sol es amarillo.",
        ],
        workedContrast: [
          "Green matches the grass on the ground, while yellow matches the sun in the sky.",
          "Verde combina con el pasto en el suelo, mientras que amarillo combina con el sol.",
        ],
      },
    },
    build: {
      prompt: [
        "Sort the park pictures into Red things and Blue things!",
        "¡Clasifica los dibujos del parque en cosas Rojas y cosas Azules!",
      ],
      slots: [
        { id: "red", label: ["Red", "Rojo"] },
        { id: "blue", label: ["Blue", "Azul"] },
      ],
      items: [
        { id: "k-col-b1", text: "Red wagon" },
        { id: "k-col-b2", text: "Blue bird" },
        { id: "k-col-b3", text: "Blue sky" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "k-col-b1": ["red"],
          "k-col-b2": ["blue"],
          "k-col-b3": ["blue"],
        },
      },
      coach: {
        noticePrompt: [
          "Look at each color word. Which two things are blue?",
          "Mira cada palabra de color. ¿Qué dos cosas son azules?",
        ],
        hint: [
          "The bird and the sky are both blue.",
          "El pájaro y el cielo son ambos azules.",
        ],
        scaffold: [
          "Red wagon -> Red. Blue bird and blue sky -> Blue.",
          "Carreta roja -> Rojo. Pájaro azul y cielo azul -> Azul.",
        ],
        workedContrast: [
          "A red wagon goes in Red; a blue bird goes in Blue.",
          "Una carreta roja va en Rojo; un pájaro azul va en Azul.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Tap a sentence to tell Milo one color you see in the park, or say it aloud!",
        "¡Toca una oración para decirle a Milo un color que ves en el parque, o dila en voz alta!",
      ],
      tapChoices: [
        "I see a red wagon.",
        "It is a yellow sun.",
        "I see a blue bird.",
      ],
      connectors: ["is", "a"],
      evidenceTerms: ["red", "yellow", "blue", "wagon", "sun", "bird"],
      checklist: [
        ["I said a color word.", "Dije una palabra de color."],
        ["I named what has that color.", "Nombré qué tiene ese color."],
      ],
      scaffolds: {
        frames: ["I see a ___ ___.", "It is ___."],
        framesEs: ["Veo un/una ___ ___.", "Es ___."],
        wordBank: ["red", "yellow", "blue", "green", "wagon", "sun", "bird"],
      },
    },
    revise: {
      prompt: [
        "Say your color sentence one more time! Can you name both the color AND the object?",
        "¡Di tu oración de color una vez más! ¿Puedes nombrar el color Y el objeto?",
      ],
    },
    transfer: {
      id: "cur-k-colors-transfer-v1",
      title: ["Paint the Frog!", "¡Pinta la rana!"],
      passage: "Milo sees a little frog sitting on a leaf by the pond. The frog is the same color as the grass.",
      prompt: [
        "Which color paint matches the frog?",
        "¿Qué color de pintura combina con la rana?",
      ],
      options: [
        { id: "tr-k-col-a", text: "Green, the same color as the grass." },
        { id: "tr-k-col-b", text: "Red, like the wagon." },
        { id: "tr-k-col-c", text: "Yellow, like the sun." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-k-col-a"],
        misconceptions: {
          "tr-k-col-b": {
            thinking: [
              "The clue says the frog matches the grass, not the wagon.",
              "La pista dice que la rana es del color del pasto, no de la carreta.",
            ],
          },
          "tr-k-col-c": {
            thinking: [
              "The sun is yellow, but the grass is green.",
              "El sol es amarillo, pero el pasto es verde.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What color is the grass in the park?",
          "¿De qué color es el pasto en el parque?",
        ],
        hint: [
          "The frog is the same color as the green grass.",
          "La rana es del mismo color que el pasto verde.",
        ],
        scaffold: [
          "Grass is green, so the frog is green too.",
          "El pasto es verde, así que la rana también es verde.",
        ],
        workedContrast: [
          "Red matches the wagon; green matches the grass and the frog.",
          "Rojo combina con la carreta; verde combina con el pasto y la rana.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced naming colors and describing park objects in Colors Around Us.",
        "Practicó nombrar colores y describir objetos del parque en Colores a nuestro alrededor.",
      ],
      revised: [
        "Combined a color word and an object word in one clear sentence.",
        "Combinó una palabra de color y un objeto en una oración clara.",
      ],
      languageMove: [
        "Describing with color words using 'I see a ___ ___' and 'It is ___.'",
        "Describir con palabras de colores usando «I see a ___ ___» y «It is ___».",
      ],
      question: [
        "What is something red and something blue you can spot in this room?",
        "¿Qué objeto rojo y qué objeto azul puedes encontrar en este cuarto?",
      ],
      offScreen: [
        "Go on a 2-minute color hunt together: find three things that are the same color.",
        "Hagan una búsqueda de colores de 2 minutos juntos: encuentren tres cosas del mismo color.",
      ],
    },
  },

  // ── 3. Animal Homes (Listening + Speaking · ELD-SI · Explain) ──────────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "k-animal-homes",
    band: "K",
    grades: ["K"],
    experienceMode: "picture-discovery",
    topicTags: ["animals", "homes", "habitats", "nature"],
    title: ["Animal Homes", "Casas de animales"],
    topicTitle: ["Animal Homes", "Casas de animales"],
    tagline: [
      "Peek into three animal homes, match each animal to its home, and tell where an animal lives.",
      "Asómate a tres casas de animales, une cada animal con su casa y di dónde vive un animal.",
    ],
    curiosityChip: ["Who lives in the nest, the pond, and the burrow?", "¿Quién vive en el nido, el estanque y la madriguera?"],
    audience: ["Ranger Rosa at the nature trail", "La guardaparques Rosa en el sendero"],
    languageMove: [
      "Tell where an animal lives using 'A ___ lives in a ___'",
      "Decir dónde vive un animal usando «A ___ lives in a ___»",
    ],
    keyUse: "Explain",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.supporting-details",
    priorSkillId: "listening.visual-context",
    nextSkillId: "speaking.details",
    skillRationale: [
      "Listening for clues about each animal helps you explain which home fits it best.",
      "Escuchar pistas sobre cada animal te ayuda a explicar qué casa le queda mejor.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Animal Clues", "Escuchar: Pistas de animales"], href: "Listening" },
      next: { label: ["Speaking: Tell Where It Lives", "Hablar: Di dónde vive"], href: "speak" },
    },
    wida: {
      cluster: "K",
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
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-k-animal-homes-v1",
    stateIds: [
      "k-ah-trail-start",
      "k-ah-homes-seen",
      "k-ah-matched",
      "k-ah-shared",
    ],
    scaffoldIds: [
      "k-ah-audio",
      "k-ah-tap-sentences",
      "k-ah-es-bridge",
    ],
    textAlternative: [
      "Audio clues for three animal homes, matching slots, and tap-to-speak sentences.",
      "Pistas en audio de tres casas de animales, espacios para unir y oraciones tocables.",
    ],
    transferTaskId: "cur-k-animal-homes-transfer-v1",
    audienceStates: {
      start: [
        "Ranger Rosa: Let's help these baby animals find their homes!",
        "Guardaparques Rosa: ¡Ayudemos a estos animalitos a encontrar sus casas!",
      ],
      clues: [
        "Ranger Rosa: You found the nest, the pond, and the burrow!",
        "Guardaparques Rosa: ¡Encontraste el nido, el estanque y la madriguera!",
      ],
      decide: [
        "Ranger Rosa: Great match! The little bird is safe up high.",
        "Guardaparques Rosa: ¡Gran acierto! El pajarito está seguro arriba.",
      ],
      build: [
        "Ranger Rosa: Every animal is cozy in its home!",
        "Guardaparques Rosa: ¡Cada animal está cómodo en su casa!",
      ],
      explain: [
        "Ranger Rosa: You sound like a real nature helper!",
        "Guardaparques Rosa: ¡Suenas como un verdadero ayudante de la naturaleza!",
      ],
    },
    source: {
      kind: "picture-scene",
      sceneArt: "animal-homes",
      heading: ["Who Lives Here?", "¿Quién vive aquí?"],
      intro: [
        "Listen to Ranger Rosa and tap each animal home in the picture.",
        "Escucha a Rosa y toca cada casa de animal en el dibujo.",
      ],
      audioScript:
        "Animals live in different homes. A little bird builds a soft nest high in a tree. A green frog splashes in a wet pond. A furry rabbit sleeps in a cozy burrow under the ground.",
      clues: [
        {
          id: "k-ah-c1",
          label: "Tree nest",
          detail: "A soft twig nest sits high in the tree for a bird.",
          kind: "home",
        },
        {
          id: "k-ah-c2",
          label: "Wet pond",
          detail: "Cool pond water with lily pads is home for a frog.",
          kind: "home",
        },
        {
          id: "k-ah-c3",
          label: "Underground burrow",
          detail: "A warm dirt burrow under the grass is home for a rabbit.",
          kind: "home",
        },
      ],
    },
    decide: {
      prompt: [
        "A little bird has wings and likes to sit high up. Which home belongs to the bird?",
        "Un pajarito tiene alas y le gusta estar alto. ¿Qué casa es del pájaro?",
      ],
      options: [
        { id: "opt-nest", text: "The soft nest high in the tree." },
        { id: "opt-pond", text: "The wet pond." },
        { id: "opt-burrow", text: "The dirt burrow under the ground." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-nest"],
        misconceptions: {
          "opt-pond": {
            thinking: [
              "The frog lives in the wet pond. Look high in the tree for the bird.",
              "La rana vive en el estanque. Mira alto en el árbol para el pájaro.",
            ],
          },
          "opt-burrow": {
            thinking: [
              "The rabbit sleeps in the burrow under the ground. Where does a bird fly?",
              "El conejo duerme en la madriguera bajo tierra. ¿Adónde vuela el pájaro?",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap the tree in the picture. Which home is up high?",
          "Toca el árbol en el dibujo. ¿Qué casa está arriba?",
        ],
        hint: [
          "Birds fly up to trees and build nests.",
          "Los pájaros vuelan a los árboles y hacen nidos.",
        ],
        scaffold: [
          "Frog -> pond. Rabbit -> burrow. Bird -> nest in a tree.",
          "Rana -> estanque. Conejo -> madriguera. Pájaro -> nido en un árbol.",
        ],
        workedContrast: [
          "A pond is for swimming frogs, while a tree nest is for flying birds.",
          "Un estanque es para ranas que nadan, mientras que un nido es para pájaros que vuelan.",
        ],
      },
    },
    build: {
      prompt: [
        "Match each animal to its home!",
        "¡Une cada animal con su casa!",
      ],
      slots: [
        { id: "nest", label: ["Nest", "Nido"] },
        { id: "pond", label: ["Pond", "Estanque"] },
        { id: "burrow", label: ["Burrow", "Madriguera"] },
      ],
      items: [
        { id: "k-ah-b1", text: "Bird" },
        { id: "k-ah-b2", text: "Frog" },
        { id: "k-ah-b3", text: "Rabbit" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "k-ah-b1": ["nest"],
          "k-ah-b2": ["pond"],
          "k-ah-b3": ["burrow"],
        },
      },
      coach: {
        noticePrompt: [
          "Which animal swims, which one hops underground, and which one flies?",
          "¿Qué animal nada, cuál salta bajo tierra y cuál vuela?",
        ],
        hint: [
          "Match frog to the wet pond and rabbit to the cozy burrow.",
          "Une la rana al estanque y el conejo a la madriguera.",
        ],
        scaffold: [
          "Bird -> Nest. Frog -> Pond. Rabbit -> Burrow.",
          "Pájaro -> Nido. Rana -> Estanque. Conejo -> Madriguera.",
        ],
        workedContrast: [
          "A rabbit sleeps in a dry burrow, not in a wet pond.",
          "Un conejo duerme en una madriguera seca, no en un estanque mojado.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Tap a sentence to tell Ranger Rosa where one animal lives, or say it aloud!",
        "¡Toca una oración para decirle a Rosa dónde vive un animal, o dila en voz alta!",
      ],
      tapChoices: [
        "A bird lives in a nest.",
        "A frog lives in a pond.",
        "A rabbit lives in a burrow.",
      ],
      connectors: ["in"],
      evidenceTerms: ["bird", "nest", "frog", "pond", "rabbit", "burrow"],
      checklist: [
        ["I named an animal.", "Nombré un animal."],
        ["I named its home.", "Nombré su casa."],
      ],
      scaffolds: {
        frames: ["A ___ lives in a ___.", "I see a ___ in the ___."],
        framesEs: ["Un/Una ___ vive en ___.", "Veo un/una ___ en ___."],
        wordBank: ["bird", "nest", "frog", "pond", "rabbit", "burrow"],
      },
    },
    revise: {
      prompt: [
        "Say your sentence again! Can you tell where the home is (like 'high in a tree' or 'under the ground')?",
        "¡Di tu oración otra vez! ¿Puedes decir dónde está la casa (como «alto en un árbol» o «bajo la tierra»)?",
      ],
    },
    transfer: {
      id: "cur-k-animal-homes-transfer-v1",
      title: ["Find the Fish's Home!", "¡Encuentra la casa del pez!"],
      passage: "A tiny orange fish swims with its fins and needs water all day.",
      prompt: [
        "Where does the orange fish live?",
        "¿Dónde vive el pez naranja?",
      ],
      options: [
        { id: "tr-k-ah-a", text: "In the pond water." },
        { id: "tr-k-ah-b", text: "In a tree nest." },
        { id: "tr-k-ah-c", text: "In a dirt burrow." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-k-ah-a"],
        misconceptions: {
          "tr-k-ah-b": {
            thinking: [
              "A tree nest has no water for a swimming fish.",
              "Un nido en un árbol no tiene agua para un pez que nada.",
            ],
          },
          "tr-k-ah-c": {
            thinking: [
              "A dirt burrow is dry. Remember the fish needs water all day.",
              "Una madriguera es seca. Recuerda que el pez necesita agua todo el día.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What does the fish need all day?",
          "¿Qué necesita el pez todo el día?",
        ],
        hint: [
          "Pick the home that has water.",
          "Elige la casa que tiene agua.",
        ],
        scaffold: [
          "Fish swim in water, so the pond is the best home.",
          "Los peces nadan en el agua, así que el estanque es la mejor casa.",
        ],
        workedContrast: [
          "A nest is dry in a tree; a pond is full of water for swimming.",
          "Un nido es seco en un árbol; un estanque tiene agua para nadar.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced matching animals to their homes and naming where they live in Animal Homes.",
        "Practicó unir animales con sus casas y decir dónde viven en Casas de animales.",
      ],
      revised: [
        "Practiced saying a full sentence about an animal and its home.",
        "Practicó decir una oración completa sobre un animal y su casa.",
      ],
      languageMove: [
        "Using 'A ___ lives in a ___' to connect an animal with its home.",
        "Usar «A ___ lives in a ___» para conectar un animal con su casa.",
      ],
      question: [
        "If you were a tiny animal, would you pick a nest, a pond, or a burrow? Why?",
        "Si fueras un animalito, ¿elegirías un nido, un estanque o una madriguera? ¿Por qué?",
      ],
      offScreen: [
        "Look out a window or on a walk and spot one place where an animal or bug could live.",
        "Miren por la ventana o en un paseo y busquen un lugar donde pueda vivir un animal o insecto.",
      ],
    },
  },

  // ── 4. Weather Window (Listening + Speaking · ELD-SI · Explain) ────────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "k-weather-window",
    band: "K",
    grades: ["K"],
    experienceMode: "picture-discovery",
    topicTags: ["weather", "seasons", "sky", "clothes"],
    title: ["Weather Window", "Ventana del clima"],
    topicTitle: ["Weather Window", "Ventana del clima"],
    tagline: [
      "Look out the weather window, listen to the sky clues, and tell what weather we have today.",
      "Mira por la ventana del clima, escucha las pistas del cielo y di qué clima tenemos hoy.",
    ],
    curiosityChip: ["Is it sunny, rainy, or snowy outside?", "¿Está soleado, lluvioso o nevado afuera?"],
    audience: ["Our classroom weather helper", "Nuestro ayudante del clima del salón"],
    languageMove: [
      "Tell today's weather and what to wear using 'It is ___' and 'I need ___'",
      "Decir el clima de hoy y qué usar con «It is ___» y «I need ___»",
    ],
    keyUse: "Explain",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.cause-effect",
    priorSkillId: "listening.visual-context",
    nextSkillId: "speaking.clear-idea",
    skillRationale: [
      "Noticing weather clues helps you explain what to wear before going outside.",
      "Notar pistas del clima te ayuda a explicar qué ponerte antes de salir.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Weather Clues", "Escuchar: Pistas del clima"], href: "Listening" },
      next: { label: ["Speaking: Weather Report", "Hablar: Reporte del clima"], href: "speak" },
    },
    wida: {
      cluster: "K",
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
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-k-weather-v1",
    stateIds: [
      "k-wth-window",
      "k-wth-clues",
      "k-wth-packed",
      "k-wth-reported",
    ],
    scaffoldIds: [
      "k-wth-audio",
      "k-wth-tap-choices",
      "k-wth-es-bridge",
    ],
    textAlternative: [
      "Audio weather clues, tap-to-match gear board, and tap-to-speak weather sentences.",
      "Pistas de clima en audio, tablero para unir ropa y oraciones tocables del clima.",
    ],
    transferTaskId: "cur-k-weather-transfer-v1",
    audienceStates: {
      start: [
        "Weather Helper: Look out the window! What is the sky doing?",
        "Ayudante del clima: ¡Mira por la ventana! ¿Qué está haciendo el cielo?",
      ],
      clues: [
        "Weather Helper: Drip, drop! Those clues tell us a lot!",
        "Ayudante del clima: ¡Plic, ploc! ¡Esas pistas nos dicen mucho!",
      ],
      decide: [
        "Weather Helper: Good call! Rain gear keeps us dry.",
        "Ayudante del clima: ¡Buena idea! La ropa de lluvia nos mantiene secos.",
      ],
      build: [
        "Weather Helper: Sunny and rainy gear are all sorted!",
        "Ayudante del clima: ¡La ropa de sol y de lluvia ya está ordenada!",
      ],
      explain: [
        "Weather Helper: Thanks for our class weather report!",
        "Ayudante del clima: ¡Gracias por el reporte del clima de la clase!",
      ],
    },
    source: {
      kind: "picture-scene",
      sceneArt: "weather",
      heading: ["Look Out the Window", "Mira por la ventana"],
      intro: [
        "Tap play and explore the three weather clues outside the window.",
        "Toca reproducir y explora las tres pistas del clima afuera de la ventana.",
      ],
      audioScript:
        "Let's check the weather window! Gray clouds fill the sky. Raindrops tap on the glass. Big puddles splash on the sidewalk outside.",
      clues: [
        {
          id: "k-wth-c1",
          label: "Gray clouds",
          detail: "Thick gray clouds cover the sky.",
          kind: "sky",
        },
        {
          id: "k-wth-c2",
          label: "Raindrops",
          detail: "Wet raindrops tap on the classroom window.",
          kind: "sky",
        },
        {
          id: "k-wth-c3",
          label: "Sidewalk puddles",
          detail: "Big puddles shine on the sidewalk outside.",
          kind: "ground",
        },
      ],
    },
    decide: {
      prompt: [
        "It is time to walk outside. What should we take for this weather?",
        "Es hora de salir a caminar. ¿Qué debemos llevar para este clima?",
      ],
      options: [
        { id: "opt-umbrella", text: "A raincoat and an umbrella." },
        { id: "opt-sunglasses", text: "Sunglasses for a bright sunny day." },
        { id: "opt-sled", text: "A snow sled." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-umbrella"],
        misconceptions: {
          "opt-sunglasses": {
            thinking: [
              "Sunglasses are for sunny days. Look at the raindrops on the glass!",
              "Los lentes de sol son para días soleados. ¡Mira las gotas en el vidrio!",
            ],
          },
          "opt-sled": {
            thinking: [
              "A sled is for snow, not rain puddles.",
              "Un trineo es para la nieve, no para charcos de lluvia.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What is tapping on the window glass?",
          "¿Qué está golpeando el vidrio de la ventana?",
        ],
        hint: [
          "Raindrops and puddles mean it is a rainy day.",
          "Las gotas y los charcos significan que es un día lluvioso.",
        ],
        scaffold: [
          "Gray clouds + raindrops + puddles = rainy weather. Raincoats keep us dry.",
          "Nubes grises + gotas + charcos = clima lluvioso. Los impermeables nos mantienen secos.",
        ],
        workedContrast: [
          "Sunglasses help in bright sun, while an umbrella helps in the rain.",
          "Los lentes ayudan con el sol fuerte, mientras que el paraguas ayuda con la lluvia.",
        ],
      },
    },
    build: {
      prompt: [
        "Sort each item for a Sunny Day or a Rainy Day!",
        "¡Clasifica cada cosa para un Día Soleado o un Día Lluvioso!",
      ],
      slots: [
        { id: "rainy", label: ["Rainy Day", "Día lluvioso"] },
        { id: "sunny", label: ["Sunny Day", "Día soleado"] },
      ],
      items: [
        { id: "k-wth-b1", text: "Umbrella" },
        { id: "k-wth-b2", text: "Sun hat" },
        { id: "k-wth-b3", text: "Rain boots" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "k-wth-b1": ["rainy"],
          "k-wth-b2": ["sunny"],
          "k-wth-b3": ["rainy"],
        },
      },
      coach: {
        noticePrompt: [
          "Which two things keep water off you?",
          "¿Qué dos cosas evitan que te mojes?",
        ],
        hint: [
          "An umbrella and rain boots are for rain.",
          "Un paraguas y botas de lluvia son para la lluvia.",
        ],
        scaffold: [
          "Umbrella and rain boots -> Rainy Day. Sun hat -> Sunny Day.",
          "Paraguas y botas de lluvia -> Día lluvioso. Sombrero de sol -> Día soleado.",
        ],
        workedContrast: [
          "A sun hat shades your eyes on sunny days; rain boots keep feet dry in puddles.",
          "Un sombrero da sombra en días soleados; las botas mantienen los pies secos en charcos.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Tap a sentence to give today's weather report, or say it out loud!",
        "¡Toca una oración para dar el reporte del clima de hoy, o dila en voz alta!",
      ],
      tapChoices: [
        "It is rainy today, so I need a raincoat.",
        "I see gray clouds and raindrops.",
        "It is wet outside, so I need rain boots.",
      ],
      connectors: ["so", "and"],
      evidenceTerms: ["rainy", "raindrops", "clouds", "raincoat", "boots", "wet"],
      checklist: [
        ["I named today's weather.", "Nombré el clima de hoy."],
        ["I named a clue or something to wear.", "Nombré una pista o algo para usar."],
      ],
      scaffolds: {
        frames: ["It is ___ today.", "It is ___, so I need ___."],
        framesEs: ["Hoy está ___.", "Está ___, así que necesito ___."],
        wordBank: ["rainy", "clouds", "raindrops", "raincoat", "umbrella", "boots"],
      },
    },
    revise: {
      prompt: [
        "Try your weather report again! Can you tell both the weather AND what to wear?",
        "¡Intenta tu reporte del clima otra vez! ¿Puedes decir el clima Y qué ponerse?",
      ],
    },
    transfer: {
      id: "cur-k-weather-transfer-v1",
      title: ["Snowy Morning!", "¡Mañana nevada!"],
      passage: "The next week, white snowflakes fall from the sky and cover the grass.",
      prompt: [
        "What weather is it now?",
        "¿Qué clima hace ahora?",
      ],
      options: [
        { id: "tr-k-wth-a", text: "It is snowy and cold." },
        { id: "tr-k-wth-b", text: "It is hot and sunny." },
        { id: "tr-k-wth-c", text: "It is windy with dry leaves." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-k-wth-a"],
        misconceptions: {
          "tr-k-wth-b": {
            thinking: [
              "Snowflakes only fall when it is cold, not hot and sunny.",
              "Los copos de nieve solo caen cuando hace frío, no cuando hace calor.",
            ],
          },
          "tr-k-wth-c": {
            thinking: [
              "Look at what fell from the sky: white snowflakes!",
              "Mira qué cayó del cielo: ¡copos de nieve blancos!",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What white things are falling onto the grass?",
          "¿Qué cosas blancas están cayendo sobre el pasto?",
        ],
        hint: [
          "Snowflakes tell us it is snowy.",
          "Los copos de nieve nos dicen que está nevado.",
        ],
        scaffold: [
          "Raindrops -> rainy. Snowflakes -> snowy and cold.",
          "Gotas de lluvia -> lluvioso. Copos de nieve -> nevado y frío.",
        ],
        workedContrast: [
          "Sun means sunny; white snowflakes mean snowy.",
          "El sol significa soleado; los copos blancos significan nevado.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced spotting weather clues and matching clothes to weather in Weather Window.",
        "Practicó notar pistas del clima y elegir ropa adecuada en Ventana del clima.",
      ],
      revised: [
        "Shared a complete weather sentence with both the sky clue and gear needed.",
        "Compartió una oración completa del clima con la pista del cielo y la ropa necesaria.",
      ],
      languageMove: [
        "Using 'It is ___' and 'so I need ___' to talk about weather.",
        "Usar «It is ___» y «so I need ___» para hablar del clima.",
      ],
      question: [
        "Look out the window right now! What weather do you see, and what would you wear?",
        "¡Mira por la ventana ahora mismo! ¿Qué clima ves y qué te pondrías?",
      ],
      offScreen: [
        "Let your child be the morning weather helper and announce today's sky before getting dressed.",
        "Deja que tu hijo sea el ayudante del clima por la mañana y anuncie cómo está el cielo antes de vestirse.",
      ],
    },
  },

  // ── 5. At the Playground (Reading + Speaking · ELD-SI · Narrate) ───────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "k-at-the-playground",
    band: "K",
    grades: ["K"],
    experienceMode: "picture-discovery",
    topicTags: ["playground", "actions", "verbs", "recess"],
    title: ["At the Playground", "En el patio de juegos"],
    topicTitle: ["At the Playground", "En el patio de juegos"],
    tagline: [
      "Read picture labels on the playground, listen to what friends do, and tell a play story.",
      "Lee etiquetas con dibujos en el patio, escucha qué hacen los amigos y cuenta una historia de juego.",
    ],
    curiosityChip: ["What are our friends doing at recess?", "¿Qué están haciendo nuestros amigos en el recreo?"],
    audience: ["Our classroom recess buddy", "Nuestro compañero de recreo"],
    languageMove: [
      "Tell what someone is doing using action words ('She swings', 'He slides')",
      "Decir qué está haciendo alguien usando palabras de acción («She swings», «He slides»)",
    ],
    keyUse: "Narrate",
    domains: ["Reading", "Speaking"],
    primaryMode: "speak",
    skillId: "reading.literal-retrieval",
    priorSkillId: "listening.visual-context",
    nextSkillId: "speaking.clear-idea",
    skillRationale: [
      "Matching short picture labels to actions builds early print awareness and clear storytelling.",
      "Unir etiquetas cortas con dibujos desarrolla la lectura inicial y el relato claro.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Picture Labels", "Lectura: Etiquetas con dibujos"], href: "Reading" },
      next: { label: ["Speaking: Tell the Action", "Hablar: Cuenta la acción"], href: "speak" },
    },
    wida: {
      cluster: "K",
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
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-k-playground-v1",
    stateIds: [
      "k-pg-start",
      "k-pg-labels-seen",
      "k-pg-matched",
      "k-pg-told",
    ],
    scaffoldIds: [
      "k-pg-audio-labels",
      "k-pg-tap-sentences",
      "k-pg-es-bridge",
    ],
    textAlternative: [
      "Large picture-and-word labels with audio read-aloud and tap-to-speak story sentences.",
      "Etiquetas grandes con dibujo y palabra, audio en voz alta y oraciones tocables.",
    ],
    transferTaskId: "cur-k-playground-transfer-v1",
    audienceStates: {
      start: [
        "Recess Buddy: Let's see what everyone is playing!",
        "Compañero de recreo: ¡Veamos a qué están jugando todos!",
      ],
      clues: [
        "Recess Buddy: Swing, slide, and climb! So much fun!",
        "Compañero de recreo: ¡Columpiarse, deslizarse y trepar! ¡Qué divertido!",
      ],
      decide: [
        "Recess Buddy: Whee! Down the slide we go!",
        "Compañero de recreo: ¡Yupi! ¡Abajo por la resbaladilla!",
      ],
      build: [
        "Recess Buddy: Every label matches the right play spot!",
        "Compañero de recreo: ¡Cada etiqueta coincide con el juego correcto!",
      ],
      explain: [
        "Recess Buddy: What a fun playground story!",
        "Compañero de recreo: ¡Qué historia tan divertida del patio!",
      ],
    },
    source: {
      kind: "picture-scene",
      sceneArt: "playground",
      heading: ["Recess Picture Walk", "Paseo de dibujos en el recreo"],
      intro: [
        "Listen and tap the three playground signs to hear each word.",
        "Escucha y toca los tres letreros del patio para oír cada palabra.",
      ],
      audioScript:
        "It is recess time! Mia pumps her legs on the swing. Sam zooms down the yellow slide. Nora climbs up the ladder to the fort.",
      clues: [
        {
          id: "k-pg-c1",
          label: "SWING",
          detail: "Mia goes up and down on the swing.",
          kind: "label",
        },
        {
          id: "k-pg-c2",
          label: "SLIDE",
          detail: "Sam zooms down the yellow slide.",
          kind: "label",
        },
        {
          id: "k-pg-c3",
          label: "CLIMB",
          detail: "Nora climbs up the wooden ladder.",
          kind: "label",
        },
      ],
    },
    decide: {
      prompt: [
        "Which sign matches Sam zooming down fast?",
        "¿Qué letrero coincide con Sam bajando rápido?",
      ],
      options: [
        { id: "opt-slide", text: "SLIDE" },
        { id: "opt-swing", text: "SWING" },
        { id: "opt-climb", text: "CLIMB" },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-slide"],
        misconceptions: {
          "opt-swing": {
            thinking: [
              "Mia is on the swing. Listen again for what Sam zooms down.",
              "Mia está en el columpio. Escucha otra vez por dónde baja Sam.",
            ],
          },
          "opt-climb": {
            thinking: [
              "Nora climbs up the ladder. Sam zooms down!",
              "Nora trepa por la escalera. ¡Sam baja rápido!",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap the yellow slide clue. Who is on it?",
          "Toca la pista de la resbaladilla amarilla. ¿Quién está ahí?",
        ],
        hint: [
          "Sam zooms down the slide.",
          "Sam baja por la resbaladilla (SLIDE).",
        ],
        scaffold: [
          "Mia -> SWING. Sam -> SLIDE. Nora -> CLIMB.",
          "Mia -> SWING. Sam -> SLIDE. Nora -> CLIMB.",
        ],
        workedContrast: [
          "Climbing goes up a ladder, while sliding zooms down.",
          "Trepar sube una escalera, mientras que deslizarse baja rápido.",
        ],
      },
    },
    build: {
      prompt: [
        "Match each friend to their playground action!",
        "¡Une cada amigo con su acción en el patio!",
      ],
      slots: [
        { id: "swing", label: ["Swing", "Columpio"] },
        { id: "slide", label: ["Slide", "Resbaladilla"] },
        { id: "climb", label: ["Climb", "Trepar"] },
      ],
      items: [
        { id: "k-pg-b1", text: "Mia" },
        { id: "k-pg-b2", text: "Sam" },
        { id: "k-pg-b3", text: "Nora" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "k-pg-b1": ["swing"],
          "k-pg-b2": ["slide"],
          "k-pg-b3": ["climb"],
        },
      },
      coach: {
        noticePrompt: [
          "Who pumps her legs, who zooms down, and who goes up the ladder?",
          "¿Quién mueve las piernas, quién baja rápido y quién sube la escalera?",
        ],
        hint: [
          "Mia swings, Sam slides, and Nora climbs.",
          "Mia se columpia, Sam se desliza y Nora trepa.",
        ],
        scaffold: [
          "Mia -> Swing. Sam -> Slide. Nora -> Climb.",
          "Mia -> Columpio. Sam -> Resbaladilla. Nora -> Trepar.",
        ],
        workedContrast: [
          "Nora climbs up the ladder, while Mia pumps her legs on the swing.",
          "Nora trepa la escalera, mientras Mia se impulsa en el columpio.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Tap a sentence to tell what a friend does at recess, or say it out loud!",
        "¡Toca una oración para contar qué hace un amigo en el recreo, o dila en voz alta!",
      ],
      tapChoices: [
        "Mia plays on the swing.",
        "Sam goes down the slide.",
        "Nora climbs up the ladder.",
      ],
      connectors: ["on", "down", "up"],
      evidenceTerms: ["Mia", "swing", "Sam", "slide", "Nora", "climbs"],
      checklist: [
        ["I named a friend.", "Nombré a un amigo."],
        ["I told what the friend is doing.", "Dije qué está haciendo el amigo."],
      ],
      scaffolds: {
        frames: ["___ plays on the ___.", "I see ___ on the ___."],
        framesEs: ["___ juega en ___.", "Veo a ___ en ___."],
        wordBank: ["Mia", "Sam", "Nora", "swing", "slide", "climb"],
      },
    },
    revise: {
      prompt: [
        "Tell your recess sentence again! Can you use a strong action word like 'swings', 'slides', or 'climbs'?",
        "¡Cuenta tu oración del recreo otra vez! ¿Puedes usar una palabra de acción como «swings», «slides» o «climbs»?",
      ],
    },
    transfer: {
      id: "cur-k-playground-transfer-v1",
      title: ["New Recess Game!", "¡Nuevo juego en el recreo!"],
      passage: "Omar kicks a round soccer ball across the field.",
      prompt: [
        "Which action word matches what Omar does?",
        "¿Qué palabra de acción coincide con lo que hace Omar?",
      ],
      options: [
        { id: "tr-k-pg-a", text: "KICK" },
        { id: "tr-k-pg-b", text: "SLEEP" },
        { id: "tr-k-pg-c", text: "READ" },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-k-pg-a"],
        misconceptions: {
          "tr-k-pg-b": {
            thinking: [
              "Omar is playing with a soccer ball, not taking a nap!",
              "Omar está jugando con un balón, ¡no tomando una siesta!",
            ],
          },
          "tr-k-pg-c": {
            thinking: [
              "We read books, not soccer balls. Listen to what Omar does with his foot.",
              "Leemos libros, no balones. Escucha qué hace Omar con el pie.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What does Omar do to the soccer ball?",
          "¿Qué le hace Omar al balón de fútbol?",
        ],
        hint: [
          "Listen to the action word: 'Omar kicks a ball.'",
          "Escucha la palabra de acción: «Omar patea (kicks) un balón».",
        ],
        scaffold: [
          "Soccer balls are kicked with feet, so KICK matches Omar.",
          "Los balones de fútbol se patean con los pies, así que KICK coincide con Omar.",
        ],
        workedContrast: [
          "Reading uses a book; kicking uses a ball.",
          "Leer usa un libro; patear usa un balón.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced reading simple playground labels and telling action stories in At the Playground.",
        "Practicó leer etiquetas simples del patio y contar acciones en En el patio de juegos.",
      ],
      revised: [
        "Used a clear action word to describe what a friend did at recess.",
        "Usó una palabra de acción clara para describir qué hizo un amigo en el recreo.",
      ],
      languageMove: [
        "Pairing a person with an action word ('Mia swings', 'Sam slides').",
        "Unir una persona con una palabra de acción («Mia swings», «Sam slides»).",
      ],
      question: [
        "What is your favorite thing to do on a playground?",
        "¿Qué es lo que más te gusta hacer en un patio de juegos?",
      ],
      offScreen: [
        "Act out three fun actions together (hop, spin, clap) and name each action word out loud.",
        "Representen juntos tres acciones divertidas (saltar, girar, aplaudir) y digan cada palabra en voz alta.",
      ],
    },
  },

  // ── 6. Getting Dressed (Listening + Writing · ELD-SI · Explain) ────────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "k-getting-dressed",
    band: "K",
    grades: ["K"],
    experienceMode: "picture-discovery",
    topicTags: ["clothes", "morning", "sequence", "routine"],
    title: ["Getting Dressed", "Hora de vestirse"],
    topicTitle: ["Getting Dressed", "Hora de vestirse"],
    tagline: [
      "Help Bear get dressed for a chilly morning, sort warm clothes, and choose a label for Bear's list.",
      "Ayuda a Oso a vestirse para una mañana fresca, ordena la ropa abrigada y elige una etiqueta para su lista.",
    ],
    curiosityChip: ["What goes on first: socks or boots?", "¿Qué va primero: los calcetines o las botas?"],
    audience: ["Sleepy Bear getting ready for school", "Oso dormilón preparándose para la escuela"],
    languageMove: [
      "Name clothes in order using 'First ___' and 'Then ___'",
      "Nombrar ropa en orden usando «First ___» y «Then ___»",
    ],
    keyUse: "Explain",
    domains: ["Listening", "Writing"],
    primaryMode: "speak",
    skillId: "listening.sequence",
    priorSkillId: "listening.directions",
    nextSkillId: "writing.organization",
    skillRationale: [
      "Hearing what comes first and next helps you put steps in order and label a simple list.",
      "Escuchar qué va primero y después te ayuda a ordenar pasos y etiquetar una lista sencilla.",
    ],
    activityLinks: {
      prior: { label: ["Listening: First and Next", "Escuchar: Primero y después"], href: "Listening" },
      next: { label: ["Writing: Label the Steps", "Escritura: Etiqueta los pasos"], href: "write" },
    },
    wida: {
      cluster: "K",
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
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-k-dressed-v1",
    stateIds: [
      "k-dr-start",
      "k-dr-clues",
      "k-dr-ordered",
      "k-dr-labeled",
    ],
    scaffoldIds: [
      "k-dr-audio",
      "k-dr-tap-labels",
      "k-dr-es-bridge",
    ],
    textAlternative: [
      "Audio getting-dressed steps, tap-to-order slots, and tap-to-choose sentence labels.",
      "Pasos en audio para vestirse, espacios para ordenar y oraciones tocables.",
    ],
    transferTaskId: "cur-k-dressed-transfer-v1",
    audienceStates: {
      start: [
        "Bear: Brrr! It is chilly! Help me put my clothes on in order.",
        "Oso: ¡Brrr! ¡Hace frío! Ayúdame a ponerme la ropa en orden.",
      ],
      clues: [
        "Bear: Socks, coat, and hat! I see them all.",
        "Oso: ¡Calcetines, abrigo y gorro! Los veo todos.",
      ],
      decide: [
        "Bear: Whew! Socks go on BEFORE boots!",
        "Oso: ¡Uf! ¡Los calcetines van ANTES de las botas!",
      ],
      build: [
        "Bear: Head, body, and feet are all cozy!",
        "Oso: ¡Cabeza, cuerpo y pies están abrigados!",
      ],
      explain: [
        "Bear: My morning checklist is ready!",
        "Oso: ¡Mi lista de la mañana está lista!",
      ],
    },
    source: {
      kind: "picture-scene",
      sceneArt: "clothes",
      heading: ["Bear's Chilly Morning", "La mañana fresca de Oso"],
      intro: [
        "Listen to Bear's morning steps and tap the three clothes clues.",
        "Escucha los pasos de Oso y toca las tres pistas de ropa.",
      ],
      audioScript:
        "It is a chilly morning! First, Bear puts warm socks on his feet, then he pulls on his boots. Next, Bear zips up his blue coat. Last, Bear puts a fuzzy hat on his head.",
      clues: [
        {
          id: "k-dr-c1",
          label: "Socks and boots",
          detail: "Warm socks go on first, then boots go over the socks.",
          kind: "step",
        },
        {
          id: "k-dr-c2",
          label: "Blue coat",
          detail: "The blue coat zips up to keep Bear's body warm.",
          kind: "step",
        },
        {
          id: "k-dr-c3",
          label: "Fuzzy hat",
          detail: "The fuzzy hat goes on top of Bear's head.",
          kind: "step",
        },
      ],
    },
    decide: {
      prompt: [
        "Bear is about to dress his feet. What must Bear put on FIRST?",
        "Oso va a vestir sus pies. ¿Qué debe ponerse Oso PRIMERO?",
      ],
      options: [
        { id: "opt-socks", text: "Warm socks first, before the boots." },
        { id: "opt-boots", text: "Boots first, then socks on top." },
        { id: "opt-hat", text: "A hat on his feet." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-socks"],
        misconceptions: {
          "opt-boots": {
            thinking: [
              "Socks cannot fit over boots! Socks go inside first.",
              "¡Los calcetines no caben encima de las botas! Van adentro primero.",
            ],
          },
          "opt-hat": {
            thinking: [
              "A hat goes on Bear's head, not his feet!",
              "¡Un gorro va en la cabeza de Oso, no en sus pies!",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap the socks and boots clue. Which one goes on first?",
          "Toca la pista de calcetines y botas. ¿Cuál va primero?",
        ],
        hint: [
          "Socks go on your feet before boots.",
          "Los calcetines van en tus pies antes que las botas.",
        ],
        scaffold: [
          "First: socks. Then: boots over the socks.",
          "Primero: calcetines. Luego: botas encima de los calcetines.",
        ],
        workedContrast: [
          "Putting boots on first leaves no room for socks; socks always go first.",
          "Poner las botas primero no deja espacio para calcetines; los calcetines van primero.",
        ],
      },
    },
    build: {
      prompt: [
        "Put each piece of clothing where it goes on Bear!",
        "¡Pon cada prenda donde va en Oso!",
      ],
      slots: [
        { id: "head", label: ["Head", "Cabeza"] },
        { id: "body", label: ["Body", "Cuerpo"] },
        { id: "feet", label: ["Feet", "Pies"] },
      ],
      items: [
        { id: "k-dr-b1", text: "Fuzzy hat" },
        { id: "k-dr-b2", text: "Blue coat" },
        { id: "k-dr-b3", text: "Warm socks" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "k-dr-b1": ["head"],
          "k-dr-b2": ["body"],
          "k-dr-b3": ["feet"],
        },
      },
      coach: {
        noticePrompt: [
          "Where do you wear a hat, a coat, and socks?",
          "¿Dónde usas un gorro, un abrigo y calcetines?",
        ],
        hint: [
          "Hat goes on the head, coat on the body, socks on the feet.",
          "El gorro va en la cabeza, el abrigo en el cuerpo y los calcetines en los pies.",
        ],
        scaffold: [
          "Fuzzy hat -> Head. Blue coat -> Body. Warm socks -> Feet.",
          "Gorro -> Cabeza. Abrigo -> Cuerpo. Calcetines -> Pies.",
        ],
        workedContrast: [
          "A hat warms your head, while socks warm your feet.",
          "Un gorro abriga la cabeza, mientras que los calcetines abrigan los pies.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Tap a sentence to make Bear's morning label, or say it out loud!",
        "¡Toca una oración para hacer la etiqueta de la mañana de Oso, o dila en voz alta!",
      ],
      tapChoices: [
        "First socks, then boots.",
        "I put a blue coat on my body.",
        "I put a fuzzy hat on my head.",
      ],
      connectors: ["first", "then", "on"],
      evidenceTerms: ["socks", "boots", "coat", "hat", "head", "feet"],
      checklist: [
        ["I named at least one piece of clothing.", "Nombré al menos una prenda de ropa."],
        ["I told the order or where it goes.", "Dije el orden o dónde va."],
      ],
      scaffolds: {
        frames: ["First ___, then ___.", "I put ___ on my ___."],
        framesEs: ["Primero ___, luego ___.", "Me pongo ___ en ___."],
        wordBank: ["socks", "boots", "coat", "hat", "first", "then"],
      },
    },
    revise: {
      prompt: [
        "Check Bear's label! Can you make sure the order makes sense (First socks, then boots)?",
        "¡Revisa la etiqueta de Oso! ¿Puedes asegurarte de que el orden tenga sentido (Primero calcetines, luego botas)?",
      ],
    },
    transfer: {
      id: "cur-k-dressed-transfer-v1",
      title: ["Time for Mittens!", "¡Hora de los guantes!"],
      passage: "Bear's hands feel cold in the chilly wind.",
      prompt: [
        "What should Bear put on his hands?",
        "¿Qué debe ponerse Oso en las manos?",
      ],
      options: [
        { id: "tr-k-dr-a", text: "Warm mittens." },
        { id: "tr-k-dr-b", text: "Rain boots." },
        { id: "tr-k-dr-c", text: "A sun hat." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-k-dr-a"],
        misconceptions: {
          "tr-k-dr-b": {
            thinking: [
              "Boots go on feet, not hands!",
              "¡Las botas van en los pies, no en las manos!",
            ],
          },
          "tr-k-dr-c": {
            thinking: [
              "A sun hat goes on the head. What warms cold hands?",
              "Un sombrero va en la cabeza. ¿Qué calienta las manos frías?",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Which part of Bear is cold right now?",
          "¿Qué parte de Oso tiene frío ahora?",
        ],
        hint: [
          "Mittens keep cold hands warm.",
          "Los guantes mantienen calientes las manos frías.",
        ],
        scaffold: [
          "Head -> hat. Feet -> boots. Hands -> mittens.",
          "Cabeza -> gorro. Pies -> botas. Manos -> guantes.",
        ],
        workedContrast: [
          "Boots warm feet, while mittens warm hands.",
          "Las botas abrigan los pies, mientras que los guantes abrigan las manos.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced putting getting-dressed steps in order and naming clothing in Getting Dressed.",
        "Practicó ordenar los pasos para vestirse y nombrar ropa en Hora de vestirse.",
      ],
      revised: [
        "Checked that the clothing order made sense using First and Then.",
        "Verificó que el orden de la ropa tuviera sentido usando Primero y Luego.",
      ],
      languageMove: [
        "Using order words ('First ___, then ___') for everyday routines.",
        "Usar palabras de orden («First ___, then ___») para rutinas diarias.",
      ],
      question: [
        "What do you put on first in the morning, and what do you put on last?",
        "¿Qué te pones primero en la mañana y qué te pones al final?",
      ],
      offScreen: [
        "Tomorrow morning, let your child narrate getting dressed using 'First ___, then ___!'",
        "Mañana en la mañana, deja que tu hijo narre cómo se viste usando «Primero ___, luego ___».",
      ],
    },
  },

  // ── 7. Food Detective (Reading + Writing · ELD-SI · Inform) ────────────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "k-food-detective",
    band: "K",
    grades: ["K"],
    experienceMode: "picture-discovery",
    topicTags: ["food", "fruits", "vegetables", "sorting"],
    title: ["Food Detective", "Detective de comida"],
    topicTitle: ["Food Detective", "Detective de comida"],
    tagline: [
      "Explore the snack table, sort fruits and vegetables, and pick a snack label for Chef Lin.",
      "Explora la mesa de meriendas, clasifica frutas y verduras y elige una etiqueta para la Chef Lin.",
    ],
    curiosityChip: ["Which snacks are fruits and which are vegetables?", "¿Qué meriendas son frutas y cuáles son verduras?"],
    audience: ["Chef Lin at the snack cart", "Chef Lin en el carrito de meriendas"],
    languageMove: [
      "Sort and label foods using 'An ___ is a fruit' and 'A ___ is a vegetable'",
      "Clasificar y etiquetar comidas usando «An ___ is a fruit» y «A ___ is a vegetable»",
    ],
    keyUse: "Inform",
    domains: ["Reading", "Writing"],
    primaryMode: "speak",
    skillId: "reading.vocabulary-context",
    priorSkillId: "reading.literal-retrieval",
    nextSkillId: "writing.vocabulary",
    skillRationale: [
      "Reading picture food cards and sorting them into groups builds everyday word categories.",
      "Leer tarjetas con dibujos de comida y clasificarlas fortalece las categorías de palabras.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Food Cards", "Lectura: Tarjetas de comida"], href: "Reading" },
      next: { label: ["Writing: Snack Labels", "Escritura: Etiquetas de merienda"], href: "write" },
    },
    wida: {
      cluster: "K",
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
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-k-food-v1",
    stateIds: [
      "k-fd-start",
      "k-fd-clues",
      "k-fd-sorted",
      "k-fd-labeled",
    ],
    scaffoldIds: [
      "k-fd-audio",
      "k-fd-tap-choices",
      "k-fd-es-bridge",
    ],
    textAlternative: [
      "Picture food labels with read-aloud audio, two-basket sorting, and tap-to-choose snack labels.",
      "Etiquetas de comida con audio, clasificación en dos canastas y etiquetas tocables.",
    ],
    transferTaskId: "cur-k-food-transfer-v1",
    audienceStates: {
      start: [
        "Chef Lin: Help me sort my snack baskets!",
        "Chef Lin: ¡Ayúdame a ordenar mis canastas de merienda!",
      ],
      clues: [
        "Chef Lin: Crunch! Sweet apples, bananas, and crisp carrots!",
        "Chef Lin: ¡Crac! ¡Manzanas dulces, plátanos y zanahorias crujientes!",
      ],
      decide: [
        "Chef Lin: Yes! That crunchy orange root is a vegetable!",
        "Chef Lin: ¡Sí! ¡Esa raíz naranja crujiente es una verdura!",
      ],
      build: [
        "Chef Lin: Both snack baskets are sorted and neat!",
        "Chef Lin: ¡Ambas canastas están ordenadas y listas!",
      ],
      explain: [
        "Chef Lin: Great snack sign! Everyone will know what to pick!",
        "Chef Lin: ¡Gran letrero! ¡Todos sabrán qué elegir!",
      ],
    },
    source: {
      kind: "picture-scene",
      sceneArt: "food",
      heading: ["Chef Lin's Snack Table", "La mesa de meriendas de Chef Lin"],
      intro: [
        "Tap play and explore the three snack cards on Chef Lin's table.",
        "Toca reproducir y explora las tres tarjetas de merienda en la mesa.",
      ],
      audioScript:
        "Welcome to the snack cart! Here is a sweet red apple — an apple is a fruit. Here is a yellow banana — a banana is a fruit too. Here is a crunchy orange carrot — a carrot is a vegetable.",
      clues: [
        {
          id: "k-fd-c1",
          label: "APPLE",
          detail: "A sweet red apple is a fruit with seeds inside.",
          kind: "food",
        },
        {
          id: "k-fd-c2",
          label: "BANANA",
          detail: "A soft yellow banana is a fruit you can peel.",
          kind: "food",
        },
        {
          id: "k-fd-c3",
          label: "CARROT",
          detail: "A crunchy orange carrot is a vegetable that grows in soil.",
          kind: "food",
        },
      ],
    },
    decide: {
      prompt: [
        "Chef Lin needs one vegetable for the soup pot. Which food should she pick?",
        "Chef Lin necesita una verdura para la sopa. ¿Qué comida debe elegir?",
      ],
      options: [
        { id: "opt-carrot", text: "The crunchy orange carrot." },
        { id: "opt-apple", text: "The sweet red apple." },
        { id: "opt-banana", text: "The yellow banana." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-carrot"],
        misconceptions: {
          "opt-apple": {
            thinking: [
              "An apple is a sweet fruit, not a vegetable.",
              "Una manzana es una fruta dulce, no una verdura.",
            ],
          },
          "opt-banana": {
            thinking: [
              "A banana is a fruit too. Tap the carrot card to hear what group it is in.",
              "Un plátano también es una fruta. Toca la tarjeta de la zanahoria.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap the three food cards. Which one says 'vegetable'?",
          "Toca las tres tarjetas de comida. ¿Cuál dice «verdura» (vegetable)?",
        ],
        hint: [
          "The crunchy orange carrot is a vegetable.",
          "La zanahoria naranja crujiente es una verdura.",
        ],
        scaffold: [
          "Apple = fruit. Banana = fruit. Carrot = vegetable.",
          "Manzana = fruta. Plátano = fruta. Zanahoria = verdura.",
        ],
        workedContrast: [
          "Apples and bananas are sweet fruits; carrots are crunchy vegetables.",
          "Las manzanas y plátanos son frutas dulces; las zanahorias son verduras crujientes.",
        ],
      },
    },
    build: {
      prompt: [
        "Sort the snack cards into the Fruit basket and the Vegetable basket!",
        "¡Clasifica las tarjetas en la canasta de Frutas y la canasta de Verduras!",
      ],
      slots: [
        { id: "fruit", label: ["Fruit", "Fruta"] },
        { id: "vegetable", label: ["Vegetable", "Verdura"] },
      ],
      items: [
        { id: "k-fd-b1", text: "Red apple" },
        { id: "k-fd-b2", text: "Yellow banana" },
        { id: "k-fd-b3", text: "Orange carrot" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "k-fd-b1": ["fruit"],
          "k-fd-b2": ["fruit"],
          "k-fd-b3": ["vegetable"],
        },
      },
      coach: {
        noticePrompt: [
          "Which two foods are sweet fruits?",
          "¿Qué dos comidas son frutas dulces?",
        ],
        hint: [
          "Put apple and banana in Fruit, and carrot in Vegetable.",
          "Pon manzana y plátano en Fruta, y zanahoria en Verdura.",
        ],
        scaffold: [
          "Red apple, Yellow banana -> Fruit. Orange carrot -> Vegetable.",
          "Manzana roja, Plátano amarillo -> Fruta. Zanahoria naranja -> Verdura.",
        ],
        workedContrast: [
          "A banana belongs in the fruit basket, while a carrot belongs in the vegetable basket.",
          "Un plátano va en la canasta de frutas, mientras que una zanahoria va en la de verduras.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Tap a snack label for Chef Lin's cart, or say it out loud!",
        "¡Toca una etiqueta para el carrito de Chef Lin, o dila en voz alta!",
      ],
      tapChoices: [
        "A red apple is a fruit.",
        "A yellow banana is a fruit.",
        "An orange carrot is a vegetable.",
      ],
      connectors: ["is", "a"],
      evidenceTerms: ["apple", "banana", "carrot", "fruit", "vegetable"],
      checklist: [
        ["I named a food.", "Nombré una comida."],
        ["I told if it is a fruit or a vegetable.", "Dije si es fruta o verdura."],
      ],
      scaffolds: {
        frames: ["A ___ is a ___.", "It is a ___."],
        framesEs: ["Un/Una ___ es ___.", "Es ___."],
        wordBank: ["apple", "banana", "carrot", "fruit", "vegetable"],
      },
    },
    revise: {
      prompt: [
        "Check your snack label! Can you include a describing word like 'sweet', 'red', or 'crunchy'?",
        "¡Revisa tu etiqueta! ¿Puedes incluir una palabra descriptiva como «sweet», «red» o «crunchy»?",
      ],
    },
    transfer: {
      id: "cur-k-food-transfer-v1",
      title: ["One More Snack!", "¡Una merienda más!"],
      passage: "Chef Lin pulls a green broccoli tree from the garden box. Broccoli is a vegetable.",
      prompt: [
        "Which basket does broccoli go into?",
        "¿En qué canasta va el brócoli?",
      ],
      options: [
        { id: "tr-k-fd-a", text: "The Vegetable basket." },
        { id: "tr-k-fd-b", text: "The Fruit basket." },
        { id: "tr-k-fd-c", text: "The Toy box." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-k-fd-a"],
        misconceptions: {
          "tr-k-fd-b": {
            thinking: [
              "Listen again: broccoli is a green vegetable, not a fruit.",
              "Escucha otra vez: el brócoli es una verdura verde, no una fruta.",
            ],
          },
          "tr-k-fd-c": {
            thinking: [
              "Broccoli is food for eating, not a toy!",
              "¡El brócoli es comida, no un juguete!",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What group did Chef Lin say broccoli belongs to?",
          "¿A qué grupo dijo Chef Lin que pertenece el brócoli?",
        ],
        hint: [
          "Broccoli is a vegetable, just like a carrot.",
          "El brócoli es una verdura, igual que la zanahoria.",
        ],
        scaffold: [
          "Carrot and broccoli -> Vegetable basket.",
          "Zanahoria y brócoli -> Canasta de verduras.",
        ],
        workedContrast: [
          "Sweet apples go in Fruit; green broccoli goes in Vegetable.",
          "Las manzanas dulces van en Fruta; el brócoli verde va en Verdura.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced sorting fruits and vegetables and choosing snack labels in Food Detective.",
        "Practicó clasificar frutas y verduras y elegir etiquetas en Detective de comida.",
      ],
      revised: [
        "Added a describing word to make a food label clearer.",
        "Agregó una palabra descriptiva para hacer la etiqueta más clara.",
      ],
      languageMove: [
        "Grouping foods with 'A ___ is a fruit/vegetable.'",
        "Agrupar comidas con «A ___ is a fruit/vegetable».",
      ],
      question: [
        "What is one fruit and one vegetable you like to eat?",
        "¿Cuál es una fruta y una verdura que te gusta comer?",
      ],
      offScreen: [
        "At snack or dinner time, let your child be the Food Detective and name whether each item is a fruit or a vegetable.",
        "En la merienda o la cena, deja que tu hijo sea el Detective de comida y diga si cada alimento es fruta o verdura.",
      ],
    },
  },

  // ── 8. Garden Helpers (Listening + Speaking · ELD-SI · Explain) ────────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "k-garden-helpers",
    band: "K",
    grades: ["K"],
    experienceMode: "picture-discovery",
    topicTags: ["garden", "plants", "needs", "science"],
    title: ["Garden Helpers", "Ayudantes del jardín"],
    topicTitle: ["Garden Helpers", "Ayudantes del jardín"],
    tagline: [
      "Visit the school garden, discover what little seeds need to grow, and tell how to help a plant.",
      "Visita el jardín escolar, descubre qué necesitan las semillas para crecer y di cómo ayudar a una planta.",
    ],
    curiosityChip: ["What helps a tiny seed grow tall?", "¿Qué ayuda a que una semilla pequeña crezca alta?"],
    audience: ["Tía Elena in the school garden", "Tía Elena en el jardín escolar"],
    languageMove: [
      "Tell what a plant needs using 'A plant needs ___'",
      "Decir qué necesita una planta usando «A plant needs ___»",
    ],
    keyUse: "Explain",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.main-idea",
    priorSkillId: "listening.visual-context",
    nextSkillId: "speaking.details",
    skillRationale: [
      "Finding the big idea from garden clues helps you explain how to care for living things.",
      "Encontrar la idea principal en pistas del jardín te ayuda a explicar cómo cuidar seres vivos.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Garden Clues", "Escuchar: Pistas del jardín"], href: "Listening" },
      next: { label: ["Speaking: Care for a Plant", "Hablar: Cuida una planta"], href: "speak" },
    },
    wida: {
      cluster: "K",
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
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-k-garden-v1",
    stateIds: [
      "k-gd-start",
      "k-gd-clues",
      "k-gd-sorted",
      "k-gd-shared",
    ],
    scaffoldIds: [
      "k-gd-audio",
      "k-gd-tap-choices",
      "k-gd-es-bridge",
    ],
    textAlternative: [
      "Audio garden guide, plant-needs sorting board, and tap-to-speak helper sentences.",
      "Guía de jardín en audio, tablero de necesidades de plantas y oraciones tocables.",
    ],
    transferTaskId: "cur-k-garden-transfer-v1",
    audienceStates: {
      start: [
        "Tía Elena: Our little sunflower seeds are ready to grow!",
        "Tía Elena: ¡Nuestras semillitas de girasol están listas para crecer!",
      ],
      clues: [
        "Tía Elena: Soil, water, and sun — three big helpers!",
        "Tía Elena: ¡Tierra, agua y sol — tres grandes ayudantes!",
      ],
      decide: [
        "Tía Elena: Yes! Water gives the thirsty seed a drink!",
        "Tía Elena: ¡Sí! ¡El agua le da de beber a la semilla sedienta!",
      ],
      build: [
        "Tía Elena: You know just what plants need!",
        "Tía Elena: ¡Sabes justo lo que necesitan las plantas!",
      ],
      explain: [
        "Tía Elena: You are a wonderful garden helper!",
        "Tía Elena: ¡Eres un ayudante del jardín maravilloso!",
      ],
    },
    source: {
      kind: "picture-scene",
      sceneArt: "garden",
      heading: ["In the School Garden", "En el jardín escolar"],
      intro: [
        "Listen to Tía Elena and tap the three garden helpers in the picture.",
        "Escucha a Tía Elena y toca los tres ayudantes del jardín en el dibujo.",
      ],
      audioScript:
        "How does a tiny seed grow into a tall plant? First, we tuck the seed into soft brown soil. Next, we pour cool water from the watering can. Then warm sunlight shines on the green leaves.",
      clues: [
        {
          id: "k-gd-c1",
          label: "Brown soil",
          detail: "Soft brown soil holds the seed and its roots.",
          kind: "need",
        },
        {
          id: "k-gd-c2",
          label: "Watering can",
          detail: "Cool water gives the plant a drink to grow.",
          kind: "need",
        },
        {
          id: "k-gd-c3",
          label: "Warm sun",
          detail: "Bright sunlight helps green leaves grow strong.",
          kind: "need",
        },
      ],
    },
    decide: {
      prompt: [
        "The soil in our flower pot feels very dry. What does the plant need right now?",
        "La tierra de nuestra maceta está muy seca. ¿Qué necesita la planta ahora?",
      ],
      options: [
        { id: "opt-water", text: "Cool water from the watering can." },
        { id: "opt-blocks", text: "Toy blocks on top of the pot." },
        { id: "opt-dark", text: "A dark closet with no light." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-water"],
        misconceptions: {
          "opt-blocks": {
            thinking: [
              "Toy blocks are for playing, not for helping a thirsty plant.",
              "Los bloques son para jugar, no para ayudar a una planta con sed.",
            ],
          },
          "opt-dark": {
            thinking: [
              "Plants need sunlight, not a dark closet, and dry soil needs water!",
              "Las plantas necesitan luz del sol, no oscuridad, ¡y la tierra seca necesita agua!",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "The soil is dry. Which garden helper makes dry soil wet?",
          "La tierra está seca. ¿Qué ayudante del jardín moja la tierra seca?",
        ],
        hint: [
          "Tap the watering can clue!",
          "¡Toca la pista de la regadera!",
        ],
        scaffold: [
          "Dry soil means the plant is thirsty and needs water.",
          "La tierra seca significa que la planta tiene sed y necesita agua.",
        ],
        workedContrast: [
          "Toys do not help plants grow, while water helps roots drink.",
          "Los juguetes no ayudan a crecer plantas, mientras que el agua ayuda a las raíces.",
        ],
      },
    },
    build: {
      prompt: [
        "Sort what a Plant Needs vs. Things for Play!",
        "¡Clasifica lo que Necesita una Planta vs. Cosas para Jugar!",
      ],
      slots: [
        { id: "plant-needs", label: ["Plant Needs", "Necesita la planta"] },
        { id: "play-things", label: ["Play Things", "Cosas de juego"] },
      ],
      items: [
        { id: "k-gd-b1", text: "Water" },
        { id: "k-gd-b2", text: "Sunlight" },
        { id: "k-gd-b3", text: "Teddy bear" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "k-gd-b1": ["plant-needs"],
          "k-gd-b2": ["plant-needs"],
          "k-gd-b3": ["play-things"],
        },
      },
      coach: {
        noticePrompt: [
          "Which two things help a seed grow in the garden?",
          "¿Qué dos cosas ayudan a que crezca una semilla en el jardín?",
        ],
        hint: [
          "Water and sunlight help plants grow; a teddy bear is a toy.",
          "El agua y la luz del sol ayudan a las plantas; un osito es un juguete.",
        ],
        scaffold: [
          "Water, Sunlight -> Plant Needs. Teddy bear -> Play Things.",
          "Agua, Luz del sol -> Necesita la planta. Osito -> Cosas de juego.",
        ],
        workedContrast: [
          "A teddy bear is for cuddling, while water and sunlight help plants grow.",
          "Un osito es para abrazar, mientras que el agua y el sol ayudan a crecer plantas.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Tap a sentence to tell Tía Elena how to help a plant grow, or say it aloud!",
        "¡Toca una oración para decirle a Tía Elena cómo ayudar a una planta, o dila en voz alta!",
      ],
      tapChoices: [
        "A plant needs water to grow.",
        "A plant needs warm sunlight.",
        "A seed grows in soft brown soil.",
      ],
      connectors: ["to", "in"],
      evidenceTerms: ["plant", "water", "sunlight", "seed", "soil", "grow"],
      checklist: [
        ["I named a plant or seed.", "Nombré una planta o semilla."],
        ["I told one thing it needs to grow.", "Dije una cosa que necesita para crecer."],
      ],
      scaffolds: {
        frames: ["A plant needs ___.", "A plant needs ___ and ___."],
        framesEs: ["Una planta necesita ___.", "Una planta necesita ___ y ___."],
        wordBank: ["plant", "water", "sunlight", "soil", "grow"],
      },
    },
    revise: {
      prompt: [
        "Say your garden tip again! Can you name TWO things a plant needs (like water and sunlight)?",
        "¡Di tu consejo del jardín otra vez! ¿Puedes nombrar DOS cosas que necesita una planta (como agua y sol)?",
      ],
    },
    transfer: {
      id: "cur-k-garden-transfer-v1",
      title: ["Sunny Window Spot!", "¡Lugar en la ventana soleada!"],
      passage: "Our class puts a little green bean plant inside a dark cupboard for a week.",
      prompt: [
        "Where should we move the plant so it can grow strong?",
        "¿Adónde debemos mover la planta para que crezca fuerte?",
      ],
      options: [
        { id: "tr-k-gd-a", text: "To the bright sunny window." },
        { id: "tr-k-gd-b", text: "Under a heavy blanket." },
        { id: "tr-k-gd-c", text: "Inside a backpack." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-k-gd-a"],
        misconceptions: {
          "tr-k-gd-b": {
            thinking: [
              "A blanket blocks the sun! Plants need light.",
              "¡Una cobija tapa el sol! Las plantas necesitan luz.",
            ],
          },
          "tr-k-gd-c": {
            thinking: [
              "Inside a backpack is dark just like a cupboard.",
              "Adentro de una mochila está oscuro igual que en un armario.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What is missing inside a dark cupboard?",
          "¿Qué falta dentro de un armario oscuro?",
        ],
        hint: [
          "Plants need warm sunlight on their leaves.",
          "Las plantas necesitan luz del sol en sus hojas.",
        ],
        scaffold: [
          "A sunny window gives the plant the light it needs.",
          "Una ventana soleada le da a la planta la luz que necesita.",
        ],
        workedContrast: [
          "A dark cupboard blocks light, while a sunny window lets sunlight in.",
          "Un armario oscuro bloquea la luz, mientras que una ventana soleada deja entrar el sol.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced naming what plants need to grow (soil, water, sunlight) in Garden Helpers.",
        "Practicó nombrar lo que necesitan las plantas para crecer (tierra, agua, sol) en Ayudantes del jardín.",
      ],
      revised: [
        "Expanded a garden sentence to name more than one plant need.",
        "Amplió una oración del jardín para nombrar más de una necesidad de la planta.",
      ],
      languageMove: [
        "Using 'A plant needs ___' to explain care steps.",
        "Usar «A plant needs ___» para explicar pasos de cuidado.",
      ],
      question: [
        "What three things help a tiny seed grow into a big plant?",
        "¿Qué tres cosas ayudan a que una semilla pequeña crezca en una planta grande?",
      ],
      offScreen: [
        "Water a houseplant or look at a tree outside together and point to its soil, sunlight, and leaves.",
        "Rieguen una planta o miren un árbol afuera juntos y señalen la tierra, el sol y las hojas.",
      ],
    },
  },

  // ── 9. Where Is It? (Listening + Speaking · ELD-SI · Inform · Spatial/Math) ─
  {
    schema: CURIOSITY_SCHEMA,
    id: "k-where-is-it",
    band: "K",
    grades: ["K"],
    experienceMode: "picture-discovery",
    topicTags: ["spatial", "position", "math-language", "hide-and-seek"],
    title: ["Where Is It?", "¿Dónde está?"],
    topicTitle: ["Where Is It?", "¿Dónde está?"],
    tagline: [
      "Play hide-and-seek with Pip the puppy using position words like on, under, and next to.",
      "Juega a las escondidas con Pip el perrito usando palabras de posición como encima, debajo y al lado.",
    ],
    curiosityChip: ["Is Pip on, under, or next to the box?", "¿Está Pip encima, debajo o al lado de la caja?"],
    audience: ["Pip the playful puppy", "Pip, el perrito juguetón"],
    languageMove: [
      "Tell exact positions using spatial math words: on, under, next to, behind",
      "Decir posiciones exactas usando palabras espaciales: on, under, next to, behind",
    ],
    keyUse: "Inform",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.directions",
    priorSkillId: "listening.visual-context",
    nextSkillId: "speaking.vocabulary",
    skillRationale: [
      "Using position words like on, under, and next to builds early geometry and clear directions.",
      "Usar palabras de posición como encima, debajo y al lado fortalece la geometría inicial y las indicaciones claras.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Position Words", "Escuchar: Palabras de posición"], href: "Listening" },
      next: { label: ["Speaking: Tell Where It Is", "Hablar: Di dónde está"], href: "speak" },
    },
    wida: {
      cluster: "K",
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
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-k-spatial-v1",
    stateIds: [
      "k-sp-start",
      "k-sp-clues",
      "k-sp-matched",
      "k-sp-found",
    ],
    scaffoldIds: [
      "k-sp-audio",
      "k-sp-tap-choices",
      "k-sp-es-bridge",
    ],
    textAlternative: [
      "Audio hide-and-seek clues with spatial position words, matching board, and tap-to-speak choices.",
      "Pistas de escondidas en audio con palabras espaciales, tablero para unir y oraciones tocables.",
    ],
    transferTaskId: "cur-k-spatial-transfer-v1",
    audienceStates: {
      start: [
        "Pip: Woof! Can you find my ball, my bone, and my bed?",
        "Pip: ¡Guau! ¿Puedes encontrar mi pelota, mi hueso y mi cama?",
      ],
      clues: [
        "Pip: On, under, and next to! You spotted them all!",
        "Pip: ¡Encima, debajo y al lado! ¡Los encontraste todos!",
      ],
      decide: [
        "Pip: Yay! You found my red ball under the chair!",
        "Pip: ¡Sí! ¡Encontraste mi pelota roja debajo de la silla!",
      ],
      build: [
        "Pip: Every toy is matched to its exact spot!",
        "Pip: ¡Cada juguete está unido con su lugar exacto!",
      ],
      explain: [
        "Pip: Woof! Thank you for telling me right where to look!",
        "Pip: ¡Guau! ¡Gracias por decirme justo dónde mirar!",
      ],
    },
    source: {
      kind: "picture-scene",
      sceneArt: "spatial",
      heading: ["Pip's Playroom", "El cuarto de juegos de Pip"],
      intro: [
        "Listen carefully for position words and tap the three clues in Pip's room.",
        "Escucha con atención las palabras de posición y toca las tres pistas en el cuarto de Pip.",
      ],
      audioScript:
        "Let's find Pip's favorite things! The red ball rolled under the chair. The yellow bone sits on top of the table. Pip's soft blue bed is next to the toy box.",
      clues: [
        {
          id: "k-sp-c1",
          label: "Under the chair",
          detail: "The red ball is under the wooden chair.",
          kind: "position",
        },
        {
          id: "k-sp-c2",
          label: "On the table",
          detail: "The yellow bone sits on top of the table.",
          kind: "position",
        },
        {
          id: "k-sp-c3",
          label: "Next to the box",
          detail: "Pip's blue bed is right next to the toy box.",
          kind: "position",
        },
      ],
    },
    decide: {
      prompt: [
        "Pip wants to play fetch! Where is the red ball?",
        "¡Pip quiere jugar a atrapar! ¿Dónde está la pelota roja?",
      ],
      options: [
        { id: "opt-under", text: "Under the chair." },
        { id: "opt-on", text: "On top of the table." },
        { id: "opt-next", text: "Next to the toy box." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-under"],
        misconceptions: {
          "opt-on": {
            thinking: [
              "The yellow bone is on the table, not the red ball.",
              "El hueso amarillo está sobre la mesa, no la pelota roja.",
            ],
          },
          "opt-next": {
            thinking: [
              "Pip's blue bed is next to the toy box. Look under the chair!",
              "La cama azul de Pip está al lado de la caja. ¡Mira debajo de la silla!",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap the chair clue. Is the ball ON the chair or UNDER the chair?",
          "Toca la pista de la silla. ¿La pelota está ENCIMA o DEBAJO de la silla?",
        ],
        hint: [
          "The red ball rolled under the chair.",
          "La pelota roja rodó debajo de la silla.",
        ],
        scaffold: [
          "Ball -> under the chair. Bone -> on the table. Bed -> next to the box.",
          "Pelota -> debajo de la silla. Hueso -> sobre la mesa. Cama -> al lado de la caja.",
        ],
        workedContrast: [
          "On means on top; under means below.",
          "«On» significa encima; «under» significa debajo.",
        ],
      },
    },
    build: {
      prompt: [
        "Match each of Pip's things to its position word!",
        "¡Une cada cosa de Pip con su palabra de posición!",
      ],
      slots: [
        { id: "under", label: ["Under", "Debajo"] },
        { id: "on", label: ["On", "Encima"] },
        { id: "next-to", label: ["Next to", "Al lado"] },
      ],
      items: [
        { id: "k-sp-b1", text: "Red ball (chair)" },
        { id: "k-sp-b2", text: "Yellow bone (table)" },
        { id: "k-sp-b3", text: "Blue bed (toy box)" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "k-sp-b1": ["under"],
          "k-sp-b2": ["on"],
          "k-sp-b3": ["next-to"],
        },
      },
      coach: {
        noticePrompt: [
          "Which item is on top, which is below, and which is beside?",
          "¿Qué objeto está arriba, cuál abajo y cuál al lado?",
        ],
        hint: [
          "Ball is under, bone is on, and bed is next to.",
          "La pelota está debajo, el hueso encima y la cama al lado.",
        ],
        scaffold: [
          "Red ball -> Under. Yellow bone -> On. Blue bed -> Next to.",
          "Pelota roja -> Debajo. Hueso amarillo -> Encima. Cama azul -> Al lado.",
        ],
        workedContrast: [
          "On the table is above it; under the chair is below it.",
          "Encima de la mesa es arriba; debajo de la silla es abajo.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Tap a sentence to tell Pip where to look, or say it out loud!",
        "¡Toca una oración para decirle a Pip dónde mirar, o dila en voz alta!",
      ],
      tapChoices: [
        "The ball is under the chair.",
        "The bone is on the table.",
        "The bed is next to the box.",
      ],
      connectors: ["under", "on", "next to"],
      evidenceTerms: ["ball", "under", "chair", "bone", "on", "table", "bed", "next to", "box"],
      checklist: [
        ["I named one of Pip's things.", "Nombré una de las cosas de Pip."],
        ["I used a position word (on, under, or next to).", "Usé una palabra de posición (on, under o next to)."],
      ],
      scaffolds: {
        frames: ["The ___ is ___ the ___.", "It is ___ the ___."],
        framesEs: ["El/La ___ está ___ de ___.", "Está ___ de ___."],
        wordBank: ["on", "under", "next to", "ball", "bone", "bed", "chair", "table"],
      },
    },
    revise: {
      prompt: [
        "Say your position sentence again! Make sure your position word (on, under, next to) is super clear.",
        "¡Di tu oración de posición otra vez! Asegúrate de que tu palabra de posición (on, under, next to) sea muy clara.",
      ],
    },
    transfer: {
      id: "cur-k-spatial-transfer-v1",
      title: ["Find the Cat!", "¡Encuentra al gato!"],
      passage: "Now a striped cat is hiding behind the big flower pot.",
      prompt: [
        "Where is the striped cat?",
        "¿Dónde está el gato rayado?",
      ],
      options: [
        { id: "tr-k-sp-a", text: "Behind the flower pot." },
        { id: "tr-k-sp-b", text: "Inside the flower pot." },
        { id: "tr-k-sp-c", text: "On top of the ceiling." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-k-sp-a"],
        misconceptions: {
          "tr-k-sp-b": {
            thinking: [
              "The clue says behind the pot, not inside the dirt.",
              "La pista dice detrás de la maceta, no adentro de la tierra.",
            ],
          },
          "tr-k-sp-c": {
            thinking: [
              "Cats cannot stand on the ceiling! Listen for the position word.",
              "¡Los gatos no pueden pararse en el techo! Escucha la palabra de posición.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What position word tells where the cat is hiding?",
          "¿Qué palabra de posición dice dónde se esconde el gato?",
        ],
        hint: [
          "Listen to the clue: 'hiding behind the big flower pot.'",
          "Escucha la pista: «escondido detrás (behind) de la maceta grande».",
        ],
        scaffold: [
          "Behind means in back of the pot.",
          "«Behind» significa en la parte de atrás de la maceta.",
        ],
        workedContrast: [
          "In front of means we see it first; behind means it hides in back.",
          "Enfrente significa que se ve primero; detrás significa que se esconde atrás.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced using spatial math words (on, under, next to, behind) in Where Is It?.",
        "Practicó usar palabras espaciales de matemáticas (encima, debajo, al lado, detrás) en ¿Dónde está?.",
      ],
      revised: [
        "Practiced saying an exact location sentence clearly.",
        "Practicó decir una oración de ubicación exacta con claridad.",
      ],
      languageMove: [
        "Using position words ('The ___ is on/under/next to the ___').",
        "Usar palabras de posición («The ___ is on/under/next to the ___»).",
      ],
      question: [
        "Can you put your hand on your head, under your chin, and next to your ear?",
        "¿Puedes poner tu mano encima de tu cabeza, debajo de tu barbilla y al lado de tu oreja?",
      ],
      offScreen: [
        "Hide a favorite toy in one room and give position clues ('It is under the ___!' or 'It is next to the ___!').",
        "Escondan un juguete favorito y den pistas de posición («¡Está debajo de ___!» o «¡Está al lado de ___!»).",
      ],
    },
  },

  // ── 10. Story Picture Walk (Reading + Speaking · ELD-SI · Narrate) ─────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "k-story-picture-walk",
    band: "K",
    grades: ["K"],
    experienceMode: "picture-discovery",
    topicTags: ["story", "sequence", "beginning-end", "picture-book"],
    title: ["Story Picture Walk", "Paseo por las imágenes del cuento"],
    topicTitle: ["Story Picture Walk", "Paseo por las imágenes del cuento"],
    tagline: [
      "Walk through three story pictures about a lost kite, put them in order, and retell what happened.",
      "Recorre tres dibujos de un cuento sobre una cometa perdida, ordénalos y vuelve a contar qué pasó.",
    ],
    curiosityChip: ["How did the little duck save the kite?", "¿Cómo salvó el patito la cometa?"],
    audience: ["Our story-time circle", "Nuestro círculo de cuentos"],
    languageMove: [
      "Retell a picture story using 'First ___' and 'Then ___'",
      "Volver a contar un cuento con dibujos usando «First ___» y «Then ___»",
    ],
    keyUse: "Narrate",
    domains: ["Reading", "Speaking"],
    primaryMode: "speak",
    skillId: "reading.sequence",
    priorSkillId: "reading.literal-retrieval",
    nextSkillId: "speaking.organization",
    skillRationale: [
      "Walking through pictures from first to last helps you understand and retell stories in order.",
      "Recorrer dibujos de principio a fin te ayuda a comprender y contar cuentos en orden.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Story Pictures", "Lectura: Dibujos del cuento"], href: "Reading" },
      next: { label: ["Speaking: Retell a Story", "Hablar: Vuelve a contar un cuento"], href: "speak" },
    },
    wida: {
      cluster: "K",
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
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-k-story-walk-v1",
    stateIds: [
      "k-st-cover",
      "k-st-pages-seen",
      "k-st-ordered",
      "k-st-retold",
    ],
    scaffoldIds: [
      "k-st-audio",
      "k-st-tap-choices",
      "k-st-es-bridge",
    ],
    textAlternative: [
      "Three illustrated story pages with audio read-aloud, beginning/middle/end slots, and tap-to-speak retell.",
      "Tres páginas ilustradas con audio, espacios de inicio/medio/final y relato tocable.",
    ],
    transferTaskId: "cur-k-story-walk-transfer-v1",
    audienceStates: {
      start: [
        "Story Circle: Let's look at the pictures before we tell the story!",
        "Círculo de cuentos: ¡Miremos los dibujos antes de contar el cuento!",
      ],
      clues: [
        "Story Circle: Oh! We see the wind, the tree, and the happy duck!",
        "Círculo de cuentos: ¡Oh! ¡Vemos el viento, el árbol y el patito feliz!",
      ],
      decide: [
        "Story Circle: That's right — the kite got stuck in the tree!",
        "Círculo de cuentos: ¡Así es — la cometa se atoró en el árbol!",
      ],
      build: [
        "Story Circle: First, Next, Last — the pages are in order!",
        "Círculo de cuentos: Primero, Luego, Al final — ¡las páginas están en orden!",
      ],
      explain: [
        "Story Circle: Clap, clap! What a great story retell!",
        "Círculo de cuentos: ¡Bravo! ¡Qué gran relato del cuento!",
      ],
    },
    source: {
      kind: "picture-scene",
      sceneArt: "story",
      heading: ["The Little Duck's Kite", "La cometa del patito"],
      intro: [
        "Tap play and explore the three story pictures from first to last.",
        "Toca reproducir y explora los tres dibujos del cuento de principio a fin.",
      ],
      audioScript:
        "Picture one: Little Duck flies a bright red kite on a windy hill. Picture two: Whoosh! The kite gets stuck in a low branch. Picture three: Tall Giraffe gently lifts the kite down, and both friends smile.",
      clues: [
        {
          id: "k-st-c1",
          label: "Page 1: Flying",
          detail: "Little Duck flies a bright red kite on a windy hill.",
          kind: "beginning",
        },
        {
          id: "k-st-c2",
          label: "Page 2: Stuck",
          detail: "The wind blows the red kite into a low tree branch.",
          kind: "middle",
        },
        {
          id: "k-st-c3",
          label: "Page 3: Helped",
          detail: "Tall Giraffe gently hands the kite back to Little Duck.",
          kind: "end",
        },
      ],
    },
    decide: {
      prompt: [
        "What problem happens in the middle of the story?",
        "¿Qué problema pasa en el medio del cuento?",
      ],
      options: [
        { id: "opt-stuck", text: "The red kite gets stuck in a tree branch." },
        { id: "opt-rain", text: "It starts to snow on the hill." },
        { id: "opt-nap", text: "Little Duck takes a nap in a boat." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-stuck"],
        misconceptions: {
          "opt-rain": {
            thinking: [
              "There is wind in the story, not snow. Tap Page 2 to see what happened.",
              "Hay viento en el cuento, no nieve. Toca la Página 2 para ver qué pasó.",
            ],
          },
          "opt-nap": {
            thinking: [
              "Little Duck is flying a kite, not napping. Look at Page 2!",
              "El patito está volando una cometa, no durmiendo. ¡Mira la Página 2!",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap Page 2. Where is the red kite now?",
          "Toca la Página 2. ¿Dónde está la cometa roja ahora?",
        ],
        hint: [
          "The wind blew the kite into a tree branch.",
          "El viento llevó la cometa a una rama del árbol.",
        ],
        scaffold: [
          "Page 1: flying. Page 2: stuck in the tree. Page 3: Giraffe helps.",
          "Página 1: volando. Página 2: atorada en el árbol. Página 3: Jirafa ayuda.",
        ],
        workedContrast: [
          "Flying the kite is fun; getting stuck in a branch is the story problem.",
          "Volar la cometa es divertido; atorarse en una rama es el problema del cuento.",
        ],
      },
    },
    build: {
      prompt: [
        "Put the three story pictures in order: First, Next, Last!",
        "¡Pon los tres dibujos del cuento en orden: Primero, Luego, Al final!",
      ],
      slots: [
        { id: "first", label: ["First", "Primero"] },
        { id: "next", label: ["Next", "Luego"] },
        { id: "last", label: ["Last", "Al final"] },
      ],
      items: [
        { id: "k-st-b1", text: "Duck flies the kite." },
        { id: "k-st-b2", text: "Kite gets stuck in a tree." },
        { id: "k-st-b3", text: "Giraffe lifts the kite down." },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "k-st-b1": ["first"],
          "k-st-b2": ["next"],
          "k-st-b3": ["last"],
        },
      },
      coach: {
        noticePrompt: [
          "Which picture happens at the very end when everyone smiles?",
          "¿Qué dibujo pasa al mero final cuando todos sonríen?",
        ],
        hint: [
          "First Duck flies it, next it gets stuck, last Giraffe helps.",
          "Primero el pato la vuela, luego se atora, al final la jirafa ayuda.",
        ],
        scaffold: [
          "First -> flies kite. Next -> stuck in tree. Last -> Giraffe helps.",
          "Primero -> vuela cometa. Luego -> atorada en árbol. Al final -> Jirafa ayuda.",
        ],
        workedContrast: [
          "Giraffe can only lift the kite down AFTER it gets stuck in the tree.",
          "La jirafa solo puede bajar la cometa DESPUÉS de que se atora en el árbol.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Tap a sentence to retell part of the story for Story Circle, or say it out loud!",
        "¡Toca una oración para volver a contar parte del cuento, o dila en voz alta!",
      ],
      tapChoices: [
        "First, Little Duck flies a red kite.",
        "Next, the kite gets stuck in a tree.",
        "Last, Tall Giraffe helps Little Duck.",
      ],
      connectors: ["first", "next", "last"],
      evidenceTerms: ["Duck", "kite", "tree", "Giraffe", "helps"],
      checklist: [
        ["I used a story order word (First, Next, or Last).", "Usé una palabra de orden (First, Next o Last)."],
        ["I told what happened in the picture.", "Conté lo que pasó en el dibujo."],
      ],
      scaffolds: {
        frames: ["First, ___.", "Last, ___ helped ___."],
        framesEs: ["Primero, ___.", "Al final, ___ ayudó a ___."],
        wordBank: ["First", "Next", "Last", "Duck", "kite", "tree", "Giraffe"],
      },
    },
    revise: {
      prompt: [
        "Tell the story circle one more time! Can you name BOTH who had the problem AND who helped?",
        "¡Cuéntale al círculo una vez más! ¿Puedes nombrar QUIÉN tuvo el problema Y QUIÉN ayudó?",
      ],
    },
    transfer: {
      id: "cur-k-story-walk-transfer-v1",
      title: ["What Happens Last?", "¿Qué pasa al final?"],
      passage: "New mini-story: First, Puppy drops his bone in the mud. Next, Puppy washes it in a clean tub.",
      prompt: [
        "What is the best ending for this story?",
        "¿Cuál es el mejor final para este cuento?",
      ],
      options: [
        { id: "tr-k-st-a", text: "Last, Puppy chews his clean bone happily." },
        { id: "tr-k-st-b", text: "Last, Puppy flies a plane to the moon." },
        { id: "tr-k-st-c", text: "Last, a fish drives a red bus." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-k-st-a"],
        misconceptions: {
          "tr-k-st-b": {
            thinking: [
              "That is a silly surprise, but our story is about Puppy and his bone.",
              "Esa es una sorpresa chistosa, pero nuestro cuento trata de Perrito y su hueso.",
            ],
          },
          "tr-k-st-c": {
            thinking: [
              "A fish on a bus is a different story! Stay with Puppy and his clean bone.",
              "¡Un pez en un autobús es otro cuento! Quédate con Perrito y su hueso limpio.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Puppy just washed the mud off his bone. What can Puppy do now?",
          "Perrito acaba de lavar el lodo de su hueso. ¿Qué puede hacer Perrito ahora?",
        ],
        hint: [
          "Pick the ending about Puppy and his clean bone.",
          "Elige el final sobre Perrito y su hueso limpio.",
        ],
        scaffold: [
          "First dirty -> Next washed -> Last clean and happy!",
          "Primero sucio -> Luego lavado -> ¡Al final limpio y feliz!",
        ],
        workedContrast: [
          "A good ending finishes the story's problem instead of jumping to a random character.",
          "Un buen final resuelve el problema del cuento en lugar de saltar a otro personaje.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced putting story pictures in order (First, Next, Last) in Story Picture Walk.",
        "Practicó ordenar dibujos de un cuento (Primero, Luego, Al final) en Paseo por las imágenes del cuento.",
      ],
      revised: [
        "Retold the story clearly by naming the characters and what happened.",
        "Volvió a contar el cuento con claridad nombrando a los personajes y lo que pasó.",
      ],
      languageMove: [
        "Retelling events in order using 'First ___, Next ___, Last ___.'",
        "Volver a contar eventos en orden usando «First ___, Next ___, Last ___».",
      ],
      question: [
        "What happened first, next, and last in the kite story?",
        "¿Qué pasó primero, luego y al final en el cuento de la cometa?",
      ],
      offScreen: [
        "Before reading a bedtime book, flip through the pictures together and guess what happens first, next, and last.",
        "Antes de leer un cuento antes de dormir, hojeen los dibujos juntos y adivinen qué pasa primero, luego y al final.",
      ],
    },
  },
]);
