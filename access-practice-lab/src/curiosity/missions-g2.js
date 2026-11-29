// Curiosity Practice Loop — Grade 2 Discovery Adventures (curiosity-mission/1).
// 10 richer illustrated story and problem-solving missions covering Listening, Speaking, Reading, and Writing
// with valid WIDA 2-3 Language Expectation catalog IDs, visual word banks, frames, revision, and transfer.
import { CURIOSITY_SCHEMA } from "./schema.js";

export const MISSIONS_G2 = Object.freeze([
  // ── 1. Habitat Helpers (Listening + Speaking · ELD-SC.2-3 · Explain) ───────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g2-habitat-helpers",
    band: "2-3",
    grades: ["2"],
    experienceMode: "discovery-adventure",
    topicTags: ["habitats", "ecosystems", "science", "needs"],
    title: ["Habitat Helpers", "Ayudantes del hábitat"],
    topicTitle: ["Habitat Helpers", "Ayudantes del hábitat"],
    tagline: [
      "Listen to ranger notes about a desert tortoise and a pond turtle, organize what each habitat gives, and explain why each animal belongs there.",
      "Escucha las notas sobre una tortuga del desierto y una del estanque, organiza qué ofrece cada hábitat y explica por qué cada animal pertenece ahí.",
    ],
    curiosityChip: ["Why can't a pond turtle trade homes with a desert tortoise?", "¿Por qué una tortuga de estanque no puede cambiar casa con una del desierto?"],
    audience: ["Junior naturalists at the nature center", "Pequeños naturalistas en el centro natural"],
    languageMove: [
      "Explain habitat relationships using '___ belongs in the ___ because it needs ___'",
      "Explicar relaciones de hábitat usando «___ belongs in the ___ because it needs ___»",
    ],
    keyUse: "Explain",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.cause-effect",
    priorSkillId: "listening.supporting-details",
    nextSkillId: "speaking.reasoning",
    skillRationale: [
      "Connecting an animal's needs to what a habitat provides lets you explain science relationships clearly.",
      "Conectar las necesidades de un animal con su hábitat te permite explicar relaciones científicas con claridad.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Habitat Notes", "Escuchar: Notas de hábitat"], href: "Listening" },
      next: { label: ["Speaking: Explain Why", "Hablar: Explica por qué"], href: "speak" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-SC",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SC.2-3.Explain.Interpretive",
      expressiveId: "ELD-SC.2-3.Explain.Expressive",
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
    promptId: "cur-g2-habitat-v1",
    stateIds: [
      "g2-hh-start",
      "g2-hh-clues",
      "g2-hh-sorted",
      "g2-hh-explained",
    ],
    scaffoldIds: [
      "g2-hh-audio",
      "g2-hh-frames",
      "g2-hh-word-bank",
      "g2-hh-es-bridge",
    ],
    textAlternative: [
      "Audio ranger notes with readable transcript, habitat sorting board, and explanation frames.",
      "Notas de guardaparques en audio con texto, tablero de hábitats y marcos de explicación.",
    ],
    transferTaskId: "cur-g2-habitat-transfer-v1",
    audienceStates: {
      start: [
        "Nature Center: Help us check the signs for our desert and pond habitats!",
        "Centro natural: ¡Ayúdanos a revisar los letreros del desierto y del estanque!",
      ],
      clues: [
        "Nature Center: Sand burrows, cactus fruit, and sunny lily pads — all logged!",
        "Centro natural: ¡Madrigueras de arena, frutos de cactus y nenúfares — registrados!",
      ],
      decide: [
        "Nature Center: Exactly! The pond turtle needs water to swim and hunt.",
        "Centro natural: ¡Exacto! La tortuga de estanque necesita agua para nadar y cazar.",
      ],
      build: [
        "Nature Center: Both habitats have the right food and shelter matched!",
        "Centro natural: ¡Ambos hábitats tienen la comida y refugio correctos!",
      ],
      explain: [
        "Nature Center: Great science explanation for our visitors!",
        "Centro natural: ¡Excelente explicación científica para nuestros visitantes!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "habitat",
      heading: ["Desert vs. Pond Field Notes", "Notas de campo: Desierto vs. Estanque"],
      intro: [
        "Listen to Ranger Malik compare two habitats and tap all three habitat clues.",
        "Escucha al guardaparques Malik comparar dos hábitats y toca las tres pistas.",
      ],
      audioScript:
        "A desert tortoise and a pond turtle look similar, but they need very different habitats. In the dry desert, the tortoise digs cool sand burrows with its sturdy front legs and gets moisture from cactus fruit and wildflowers. In the wet pond, the painted turtle uses webbed feet to swim, eats water plants and tadpoles, and warms up on sunny logs.",
      clues: [
        {
          id: "g2-hh-c1",
          label: "Desert tortoise",
          detail: "Uses sturdy legs to dig cool sand burrows and eats cactus fruit for moisture.",
          kind: "desert",
        },
        {
          id: "g2-hh-c2",
          label: "Pond turtle",
          detail: "Uses webbed feet to swim in water and eats water plants and tadpoles.",
          kind: "pond",
        },
        {
          id: "g2-hh-c3",
          label: "Habitat match",
          detail: "Each habitat gives the exact food, water, and shelter that animal needs.",
          kind: "relationship",
        },
      ],
    },
    decide: {
      prompt: [
        "Why would a pond turtle struggle to live in the dry desert?",
        "¿Por qué le costaría vivir en el desierto seco a una tortuga de estanque?",
      ],
      options: [
        { id: "opt-water", text: "Because it needs pond water to swim and water plants or tadpoles to eat." },
        { id: "opt-shell", text: "Because desert tortoises do not have shells." },
        { id: "opt-logs", text: "Because the desert never has any sunlight." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-water"],
        misconceptions: {
          "opt-shell": {
            thinking: [
              "Both tortoises and turtles have shells. Focus on what the pond provides!",
              "Tanto las tortugas de tierra como las de agua tienen caparazón. ¡Fíjate en lo que da el estanque!",
            ],
          },
          "opt-logs": {
            thinking: [
              "The desert has plenty of sun, but it lacks the pond water and water food the turtle needs.",
              "El desierto tiene mucho sol, pero le falta el agua y la comida del estanque.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap the Pond turtle clue. What does the pond give the turtle?",
          "Toca la pista de la Tortuga de estanque. ¿Qué le da el estanque?",
        ],
        hint: [
          "Think about swimming with webbed feet and eating water plants.",
          "Piensa en nadar con patas palmeadas y comer plantas acuáticas.",
        ],
        scaffold: [
          "Pond turtle needs water + water plants + tadpoles -> dry desert cannot supply these.",
          "La tortuga de estanque necesita agua + plantas acuáticas -> el desierto seco no tiene eso.",
        ],
        workedContrast: [
          "A desert tortoise gets moisture from cactus fruit; a pond turtle depends on open water.",
          "La tortuga del desierto obtiene humedad de frutos de cactus; la del estanque depende del agua.",
        ],
      },
    },
    build: {
      prompt: [
        "Sort each need into the Desert Habitat or the Pond Habitat!",
        "¡Clasifica cada necesidad en Hábitat del Desierto o Hábitat del Estanque!",
      ],
      slots: [
        { id: "desert", label: ["Desert Habitat", "Hábitat del desierto"] },
        { id: "pond", label: ["Pond Habitat", "Hábitat del estanque"] },
      ],
      items: [
        { id: "g2-hh-b1", text: "Cool sand burrows and cactus fruit" },
        { id: "g2-hh-b2", text: "Water for swimming with webbed feet" },
        { id: "g2-hh-b3", text: "Water plants and tadpoles" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g2-hh-b1": ["desert"],
          "g2-hh-b2": ["pond"],
          "g2-hh-b3": ["pond"],
        },
      },
      coach: {
        noticePrompt: [
          "Which card belongs to dry sand and cactus, and which two belong to water?",
          "¿Qué tarjeta corresponde a arena seca y cactus, y cuáles dos al agua?",
        ],
        hint: [
          "Sand burrows and cactus fruit go in Desert; swimming water and tadpoles go in Pond.",
          "Madrigueras y cactus van en Desierto; agua para nadar y renacuajos van en Estanque.",
        ],
        scaffold: [
          "Sand burrows -> Desert. Swimming water & tadpoles -> Pond.",
          "Madrigueras -> Desierto. Agua y renacuajos -> Estanque.",
        ],
        workedContrast: [
          "Cactus fruit grows in dry deserts, while tadpoles live in wet ponds.",
          "Los frutos de cactus crecen en desiertos secos, mientras los renacuajos viven en estanques.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Explain to the nature center visitors why ONE animal belongs in its habitat. Use 'because' and name two habitat details!",
        "Explica a los visitantes por qué UN animal pertenece a su hábitat. ¡Usa «because» y nombra dos detalles del hábitat!",
      ],
      connectors: ["because", "so", "and"],
      evidenceTerms: ["desert", "tortoise", "burrows", "cactus", "pond", "turtle", "webbed feet", "water", "shelter"],
      checklist: [
        ["I named the animal and its habitat.", "Nombré el animal y su hábitat."],
        ["I used 'because' to connect the animal to its needs.", "Usé «because» para conectar al animal con sus necesidades."],
        ["I cited at least two details from Ranger Malik's notes.", "Cité al menos dos detalles de las notas de Malik."],
      ],
      scaffolds: {
        frames: [
          "The ___ belongs in the ___ because it needs ___ and ___.",
          "The ___ habitat helps the ___ survive because it provides ___.",
        ],
        framesEs: [
          "La ___ pertenece al ___ porque necesita ___ y ___.",
          "El hábitat del ___ ayuda a la ___ a sobrevivir porque le da ___.",
        ],
        wordBank: ["desert tortoise", "pond turtle", "habitat", "because", "burrows", "cactus fruit", "webbed feet", "water plants", "shelter"],
      },
    },
    revise: {
      prompt: [
        "Review your explanation! Add a contrast showing why the OTHER habitat would not meet this animal's needs.",
        "¡Revisa tu explicación! Agrega un contraste mostrando por qué el OTRO hábitat no cubriría sus necesidades.",
      ],
    },
    transfer: {
      id: "cur-g2-habitat-transfer-v1",
      title: ["New Animal Check: Polar Bear", "Revisión de nuevo animal: Oso polar"],
      passage:
        "A polar bear has thick white fur, a warm layer of fat, and wide paws for walking on sea ice to hunt seals.",
      prompt: [
        "Which habitat best fits the polar bear and why?",
        "¿Qué hábitat le queda mejor al oso polar y por qué?",
      ],
      options: [
        { id: "tr-g2-hh-a", text: "The icy Arctic, because thick fur and wide paws help it stay warm and walk on ice." },
        { id: "tr-g2-hh-b", text: "A hot sandy desert, because white fur keeps it cool." },
        { id: "tr-g2-hh-c", text: "A warm rainforest, because it climbs tall jungle vines." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g2-hh-a"],
        misconceptions: {
          "tr-g2-hh-b": {
            thinking: [
              "Thick fur and a warm fat layer are built for freezing cold, not a hot desert.",
              "El pelaje grueso y la capa de grasa son para el frío helado, no para un desierto caluroso.",
            ],
          },
          "tr-g2-hh-c": {
            thinking: [
              "The passage says wide paws are for walking on sea ice, not climbing vines.",
              "El texto dice que sus patas anchas son para caminar en hielo marino, no trepar lianas.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What clues in the passage tell you about the polar bear's temperature and ground?",
          "¿Qué pistas del texto te hablan de la temperatura y el suelo del oso polar?",
        ],
        hint: [
          "Look at 'thick fur', 'warm layer of fat', and 'sea ice'.",
          "Mira «pelaje grueso», «capa tibia de grasa» y «hielo marino».",
        ],
        scaffold: [
          "Warm fat + thick fur + sea ice -> icy Arctic habitat.",
          "Grasa + pelaje grueso + hielo marino -> hábitat ártico helado.",
        ],
        workedContrast: [
          "Desert animals stay cool in sand; Arctic animals stay warm on sea ice.",
          "Los animales del desierto se refrescan en la arena; los del Ártico se abrigan sobre el hielo.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced explaining why animals belong in specific habitats using 'because' in Habitat Helpers.",
        "Practicó explicar por qué los animales pertenecen a hábitats específicos usando «because» en Ayudantes del hábitat.",
      ],
      revised: [
        "Added a contrast to explain why another habitat would not fit the animal.",
        "Agregó un contraste para explicar por qué otro hábitat no le serviría al animal.",
      ],
      languageMove: [
        "Explaining habitat relationships with '___ belongs in the ___ because it needs ___.'",
        "Explicar relaciones de hábitat con «___ belongs in the ___ because it needs ___».",
      ],
      question: [
        "Why does a desert tortoise need a very different home from a pond turtle?",
        "¿Por qué una tortuga del desierto necesita una casa muy distinta a la de una tortuga de estanque?",
      ],
      offScreen: [
        "Pick your child's favorite animal and name three things its habitat gives it: food, water, and shelter.",
        "Elijan el animal favorito de tu hijo y nombren tres cosas que le da su hábitat: comida, agua y refugio.",
      ],
    },
  },

  // ── 2. The Missing Map (Reading + Speaking · ELD-SS.2-3 · Explain · Spatial)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g2-the-missing-map",
    band: "2-3",
    grades: ["2"],
    experienceMode: "discovery-adventure",
    topicTags: ["maps", "compass", "directions", "spatial"],
    title: ["The Missing Map", "El mapa perdido"],
    topicTitle: ["The Missing Map", "El mapa perdido"],
    tagline: [
      "Use a park map key and compass rose (north, south, east, west) to guide hikers to the hidden picnic oak.",
      "Usa la leyenda de un mapa y la rosa de los vientos (norte, sur, este, oeste) para guiar caminantes al roble del pícnic.",
    ],
    curiosityChip: ["Which direction leads from the duck pond to the picnic oak?", "¿Qué dirección lleva del estanque de patos al roble del pícnic?"],
    audience: ["A group of second-grade park explorers", "Un grupo de exploradores de segundo grado"],
    languageMove: [
      "Give clear map directions using 'First go ___, next turn ___, finally ___' with north, south, east, west",
      "Dar indicaciones de mapa usando «First go ___, next turn ___, finally ___» con norte, sur, este y oeste",
    ],
    keyUse: "Explain",
    domains: ["Reading", "Speaking"],
    primaryMode: "speak",
    skillId: "reading.sequence",
    priorSkillId: "reading.literal-retrieval",
    nextSkillId: "speaking.organization",
    skillRationale: [
      "Reading map symbols and compass directions lets you organize clear step-by-step route explanations.",
      "Leer símbolos de mapa y puntos cardinales te permite organizar indicaciones paso a paso.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Map Symbols", "Lectura: Símbolos del mapa"], href: "Reading" },
      next: { label: ["Speaking: Give Directions", "Hablar: Da indicaciones"], href: "speak" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-SS",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SS.2-3.Explain.Interpretive",
      expressiveId: "ELD-SS.2-3.Explain.Expressive",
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
    promptId: "cur-g2-map-v1",
    stateIds: [
      "g2-mp-start",
      "g2-mp-key-read",
      "g2-mp-route-built",
      "g2-mp-guided",
    ],
    scaffoldIds: [
      "g2-mp-audio",
      "g2-mp-frames",
      "g2-mp-word-bank",
      "g2-mp-es-bridge",
    ],
    textAlternative: [
      "Readable park map key and compass clues with audio, route-order slots, and direction frames.",
      "Leyenda de mapa y brújula legibles con audio, espacios de ruta y marcos de indicaciones.",
    ],
    transferTaskId: "cur-g2-map-transfer-v1",
    audienceStates: {
      start: [
        "Park Explorers: We are at the Park Gate! How do we find the Picnic Oak?",
        "Exploradores: ¡Estamos en la entrada del parque! ¿Cómo llegamos al Roble del Pícnic?",
      ],
      clues: [
        "Park Explorers: Compass rose, map key, and landmarks — we see them!",
        "Exploradores: ¡Rosa de los vientos, leyenda y puntos de referencia — los vemos!",
      ],
      decide: [
        "Park Explorers: North takes us straight to the Duck Pond!",
        "Exploradores: ¡Al norte vamos directo al Estanque de Patos!",
      ],
      build: [
        "Park Explorers: First, Next, Finally — our trail route is ready!",
        "Exploradores: ¡Primero, Después, Por último — nuestra ruta está lista!",
      ],
      explain: [
        "Park Explorers: We found the Picnic Oak! Thank you, map guide!",
        "Exploradores: ¡Encontramos el Roble del Pícnic! ¡Gracias, guía de mapas!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "missing-map",
      heading: ["Oak Park Trail Map", "Mapa de senderos del Parque Roble"],
      intro: [
        "Read or listen to the map key and compass clues, then tap all three map landmarks.",
        "Lee o escucha la leyenda del mapa y la brújula, y toca los tres puntos del mapa.",
      ],
      audioScript:
        "Use the compass rose: North is up, South is down, East is right, and West is left. Start at the Park Gate at the bottom. First, walk North to the blue Duck Pond. Next, turn East past the wooden Footbridge. Finally, walk North one more block to the big green star on the map key — the Picnic Oak!",
      clues: [
        {
          id: "g2-mp-c1",
          label: "Compass Rose",
          detail: "North is up, South is down, East is right, and West is left.",
          kind: "compass",
        },
        {
          id: "g2-mp-c2",
          label: "Map Key Symbols",
          detail: "Blue oval = Duck Pond; brown lines = Footbridge; green star = Picnic Oak.",
          kind: "key",
        },
        {
          id: "g2-mp-c3",
          label: "Trail Path",
          detail: "Gate -> North to Duck Pond -> East past Footbridge -> North to Picnic Oak.",
          kind: "route",
        },
      ],
    },
    decide: {
      prompt: [
        "The explorers just arrived at the Duck Pond. Which direction should they turn NEXT to cross the Footbridge?",
        "Los exploradores acaban de llegar al Estanque de Patos. ¿Hacia dónde deben girar DESPUÉS para cruzar el puente?",
      ],
      options: [
        { id: "opt-east", text: "Turn East (to the right) past the Footbridge." },
        { id: "opt-south", text: "Go South (back down) to the Park Gate." },
        { id: "opt-west", text: "Turn West (to the left) away from the bridge." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-east"],
        misconceptions: {
          "opt-south": {
            thinking: [
              "Going South takes you backward to the Park Gate where you started.",
              "Ir al Sur te devuelve a la entrada del parque donde empezaste.",
            ],
          },
          "opt-west": {
            thinking: [
              "West is to the left. Check the Trail Path clue for the Footbridge!",
              "El Oeste es a la izquierda. ¡Revisa la pista de la ruta para el puente!",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap the Trail Path clue. What direction comes right after Duck Pond?",
          "Toca la pista de la Ruta. ¿Qué dirección viene justo después del Estanque de Patos?",
        ],
        hint: [
          "Look for the word 'Next, turn ___ past the wooden Footbridge.'",
          "Busca «Después, gira al ___ pasando el puente de madera».",
        ],
        scaffold: [
          "First: North to Pond. Next: East past Footbridge. Finally: North to Oak.",
          "Primero: Norte al Estanque. Después: Este pasando el Puente. Por último: Norte al Roble.",
        ],
        workedContrast: [
          "East goes right toward the Footbridge; West goes left in the opposite direction.",
          "El Este va a la derecha hacia el puente; el Oeste va a la izquierda en sentido contrario.",
        ],
      },
    },
    build: {
      prompt: [
        "Put the three map directions in order from the Park Gate to the Picnic Oak!",
        "¡Ordena las tres indicaciones del mapa desde la Entrada hasta el Roble del Pícnic!",
      ],
      slots: [
        { id: "first", label: ["First", "Primero"] },
        { id: "next", label: ["Next", "Después"] },
        { id: "finally", label: ["Finally", "Por último"] },
      ],
      items: [
        { id: "g2-mp-b1", text: "Walk North to the Duck Pond." },
        { id: "g2-mp-b2", text: "Turn East past the Footbridge." },
        { id: "g2-mp-b3", text: "Walk North to the Picnic Oak." },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g2-mp-b1": ["first"],
          "g2-mp-b2": ["next"],
          "g2-mp-b3": ["finally"],
        },
      },
      coach: {
        noticePrompt: [
          "Which landmark is first after the gate, which is in the middle, and which is the final stop?",
          "¿Qué punto va primero después de la entrada, cuál en medio y cuál al final?",
        ],
        hint: [
          "Duck Pond -> First, Footbridge -> Next, Picnic Oak -> Finally.",
          "Estanque -> Primero, Puente -> Después, Roble -> Por último.",
        ],
        scaffold: [
          "First: North to Pond. Next: East past Footbridge. Finally: North to Picnic Oak.",
          "Primero: Norte al Estanque. Después: Este pasando el Puente. Por último: Norte al Roble.",
        ],
        workedContrast: [
          "The Picnic Oak is the final destination, not the first step.",
          "El Roble del Pícnic es el destino final, no el primer paso.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Guide the park explorers from the Park Gate to the Picnic Oak! Use First, Next, Finally AND compass words (North, East).",
        "¡Guía a los exploradores desde la Entrada hasta el Roble! Usa First, Next, Finally Y puntos cardinales (North, East).",
      ],
      connectors: ["first", "next", "finally"],
      evidenceTerms: ["North", "East", "Park Gate", "Duck Pond", "Footbridge", "Picnic Oak", "green star"],
      checklist: [
        ["I used sequence words (First, Next, Finally).", "Usé palabras de secuencia (First, Next, Finally)."],
        ["I used compass directions (North and East).", "Usé puntos cardinales (North y East)."],
        ["I named the map landmarks along the route.", "Nombré los puntos de referencia del mapa en la ruta."],
      ],
      scaffolds: {
        frames: [
          "First, walk ___ to the ___. Next, turn ___ past the ___. Finally, go ___ to the ___.",
          "Start at the ___. Follow the map key to find the ___.",
        ],
        framesEs: [
          "Primero, camina al ___ hacia ___. Después, gira al ___ pasando ___. Por último, ve al ___ hasta ___.",
          "Empieza en ___. Sigue la leyenda del mapa para encontrar ___.",
        ],
        wordBank: ["First", "Next", "Finally", "North", "East", "Park Gate", "Duck Pond", "Footbridge", "Picnic Oak"],
      },
    },
    revise: {
      prompt: [
        "Listen to your map directions! Add the map key symbol (like 'the green star') so explorers can spot the Picnic Oak fast.",
        "¡Escucha tus indicaciones! Agrega el símbolo de la leyenda (como «la estrella verde») para ubicar rápido el Roble.",
      ],
    },
    transfer: {
      id: "cur-g2-map-transfer-v1",
      title: ["Walk Back to the Gate!", "¡Vuelve a la entrada!"],
      passage:
        "If the library is directly North (up) from your school, you walk North to get to the library.",
      prompt: [
        "Which compass direction do you walk to go BACK from the library to your school?",
        "¿En qué dirección caminas para REGRESAR de la biblioteca a tu escuela?",
      ],
      options: [
        { id: "tr-g2-mp-a", text: "South (down), the opposite of North." },
        { id: "tr-g2-mp-b", text: "North (up) again." },
        { id: "tr-g2-mp-c", text: "East (right)." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g2-mp-a"],
        misconceptions: {
          "tr-g2-mp-b": {
            thinking: [
              "Walking North again moves you farther away from school!",
              "¡Caminar al Norte otra vez te aleja más de la escuela!",
            ],
          },
          "tr-g2-mp-c": {
            thinking: [
              "East is to the right, not the opposite of North.",
              "El Este es a la derecha, no lo opuesto al Norte.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "On a compass rose, what direction is opposite North?",
          "En la rosa de los vientos, ¿qué dirección es opuesta al Norte?",
        ],
        hint: [
          "North is up; South is down.",
          "Norte es arriba; Sur es abajo.",
        ],
        scaffold: [
          "Go up (North) to arrive -> go down (South) to return.",
          "Subir (Norte) para llegar -> bajar (Sur) para regresar.",
        ],
        workedContrast: [
          "East and West are opposites; North and South are opposites.",
          "Este y Oeste son opuestos; Norte y Sur son opuestos.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced reading a map key and giving compass directions (North, South, East, West) in The Missing Map.",
        "Practicó leer la leyenda de un mapa y dar direcciones cardinales en El mapa perdido.",
      ],
      revised: [
        "Added a map key symbol to make spoken directions easier to follow.",
        "Agregó un símbolo de la leyenda para hacer las indicaciones más claras.",
      ],
      languageMove: [
        "Giving sequenced directions with 'First go ___, Next turn ___, Finally ___.'",
        "Dar indicaciones en secuencia con «First go ___, Next turn ___, Finally ___».",
      ],
      question: [
        "How does a map key help someone read a map without guessing?",
        "¿Cómo ayuda la leyenda de un mapa a leerlo sin adivinar?",
      ],
      offScreen: [
        "Draw a quick 3-landmark map of your living room or block together, add a tiny key, and take turns giving directions.",
        "Dibujen juntos un mapa rápido de 3 lugares de la sala o la cuadra, agreguen una leyenda y túrnense para dar indicaciones.",
      ],
    },
  },

  // ── 3. Community Market (Reading + Writing · ELD-MA.2-3 · Explain · Math) ──
  {
    schema: CURIOSITY_SCHEMA,
    id: "g2-community-market",
    band: "2-3",
    grades: ["2"],
    experienceMode: "discovery-adventure",
    topicTags: ["math-language", "comparing-quantities", "data", "market"],
    title: ["Community Market", "Mercado comunitario"],
    topicTitle: ["Community Market", "Mercado comunitario"],
    tagline: [
      "Read a fruit stand tally chart, compare quantities, and write a clear math explanation for the market helper.",
      "Lee una tabla de conteo del puesto de frutas, compara cantidades y escribe una explicación matemática.",
    ],
    curiosityChip: ["How many more peaches than pears did the market sell?", "¿Cuántos duraznos más que peras vendió el mercado?"],
    audience: ["Ms. Chen at the Saturday farm stand", "La Sra. Chen en el puesto del mercado"],
    languageMove: [
      "Compare quantities in writing using '___ more than ___', '___ fewer than ___', and 'in all'",
      "Comparar cantidades por escrito usando «___ more than ___», «___ fewer than ___» y «in all»",
    ],
    keyUse: "Explain",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "reading.evidence",
    priorSkillId: "reading.literal-retrieval",
    nextSkillId: "writing.explain-evidence",
    skillRationale: [
      "Reading numbers from a chart and explaining how you compared them builds strong math communication.",
      "Leer números de una tabla y explicar cómo los comparaste fortalece la comunicación matemática.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Chart Data", "Lectura: Datos en tabla"], href: "Reading" },
      next: { label: ["Writing: Explain Math", "Escritura: Explica matemáticas"], href: "write" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-MA",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-MA.2-3.Explain.Interpretive",
      expressiveId: "ELD-MA.2-3.Explain.Expressive",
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
    promptId: "cur-g2-market-v1",
    stateIds: [
      "g2-mk-start",
      "g2-mk-chart-read",
      "g2-mk-sorted",
      "g2-mk-written",
    ],
    scaffoldIds: [
      "g2-mk-audio",
      "g2-mk-frames",
      "g2-mk-word-bank",
      "g2-mk-es-bridge",
    ],
    textAlternative: [
      "Readable fruit-stand sales chart with audio, comparison sorting board, and math explanation frames.",
      "Tabla de ventas legible con audio, tablero de comparaciones y marcos de explicación matemática.",
    ],
    transferTaskId: "cur-g2-market-transfer-v1",
    audienceStates: {
      start: [
        "Ms. Chen: Help me read today's fruit chart so I know what to restock!",
        "Sra. Chen: ¡Ayúdame a leer la tabla de frutas para saber qué surtir!",
      ],
      clues: [
        "Ms. Chen: 18 peaches, 12 pears, and 15 plums — all counted!",
        "Sra. Chen: ¡18 duraznos, 12 peras y 15 ciruelas — todo contado!",
      ],
      decide: [
        "Ms. Chen: 6 more peaches than pears! Great subtraction!",
        "Sra. Chen: ¡6 duraznos más que peras! ¡Excelente resta!",
      ],
      build: [
        "Ms. Chen: Least, Middle, and Most sold are sorted cleanly!",
        "Sra. Chen: ¡Menor, Medio y Mayor están ordenados con claridad!",
      ],
      explain: [
        "Ms. Chen: Your market report tells me just what to bring next week!",
        "Sra. Chen: ¡Tu reporte me dice justo qué traer la próxima semana!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "market",
      heading: ["Saturday Fruit Stand Chart", "Tabla del puesto de frutas del sábado"],
      intro: [
        "Read or listen to the morning fruit sales chart and tap all three fruit totals.",
        "Lee o escucha la tabla de ventas de la mañana y toca los tres totales.",
      ],
      audioScript:
        "Ms. Chen recorded morning fruit baskets sold at the community market: 18 baskets of peaches, 12 baskets of pears, and 15 baskets of plums. Peaches sold the most, and pears sold the fewest.",
      clues: [
        {
          id: "g2-mk-c1",
          label: "Peaches: 18",
          detail: "18 baskets of peaches sold — the greatest number.",
          kind: "data",
        },
        {
          id: "g2-mk-c2",
          label: "Pears: 12",
          detail: "12 baskets of pears sold — the fewest baskets.",
          kind: "data",
        },
        {
          id: "g2-mk-c3",
          label: "Plums: 15",
          detail: "15 baskets of plums sold — 3 more than pears and 3 fewer than peaches.",
          kind: "data",
        },
      ],
    },
    decide: {
      prompt: [
        "How many MORE baskets of peaches (18) were sold than pears (12)?",
        "¿Cuántas canastas MÁS de duraznos (18) se vendieron que de peras (12)?",
      ],
      options: [
        { id: "opt-6", text: "6 more baskets of peaches, because 18 - 12 = 6." },
        { id: "opt-30", text: "30 more baskets, because 18 + 12 = 30." },
        { id: "opt-3", text: "3 more baskets, because 15 - 12 = 3." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-6"],
        misconceptions: {
          "opt-30": {
            thinking: [
              "Adding 18 + 12 gives the total of both fruits together, not how many MORE peaches.",
              "Sumar 18 + 12 da el total de ambas frutas juntas, no cuántos duraznos MÁS.",
            ],
          },
          "opt-3": {
            thinking: [
              "15 - 12 = 3 compares plums and pears. Check peaches (18) and pears (12)!",
              "15 - 12 = 3 compara ciruelas y peras. ¡Revisa duraznos (18) y peras (12)!",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Which two numbers are we comparing: peaches (18) and pears (12)?",
          "¿Qué dos números estamos comparando: duraznos (18) y peras (12)?",
        ],
        hint: [
          "To find 'how many more', find the difference between 18 and 12.",
          "Para hallar «cuántos más», encuentra la diferencia entre 18 y 12.",
        ],
        scaffold: [
          "Count up from 12 to 18: 13, 14, 15, 16, 17, 18 -> 6 more!",
          "Cuenta de 12 a 18: 13, 14, 15, 16, 17, 18 -> ¡6 más!",
        ],
        workedContrast: [
          "18 + 12 finds the total in all; 18 - 12 finds how many more peaches than pears.",
          "18 + 12 halla el total; 18 - 12 halla cuántos duraznos más que peras.",
        ],
      },
    },
    build: {
      prompt: [
        "Order the fruit totals from Fewest Sold to Most Sold!",
        "¡Ordena los totales de fruta de Menos vendida a Más vendida!",
      ],
      slots: [
        { id: "fewest", label: ["Fewest Sold", "Menos vendida"] },
        { id: "middle", label: ["In the Middle", "En el medio"] },
        { id: "most", label: ["Most Sold", "Más vendida"] },
      ],
      items: [
        { id: "g2-mk-b1", text: "Pears (12 baskets)" },
        { id: "g2-mk-b2", text: "Plums (15 baskets)" },
        { id: "g2-mk-b3", text: "Peaches (18 baskets)" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g2-mk-b1": ["fewest"],
          "g2-mk-b2": ["middle"],
          "g2-mk-b3": ["most"],
        },
      },
      coach: {
        noticePrompt: [
          "Compare 12, 15, and 18 from smallest to largest.",
          "Compara 12, 15 y 18 de menor a mayor.",
        ],
        hint: [
          "12 < 15 < 18.",
          "12 < 15 < 18.",
        ],
        scaffold: [
          "Fewest: Pears (12). Middle: Plums (15). Most: Peaches (18).",
          "Menos: Peras (12). Medio: Ciruelas (15). Más: Duraznos (18).",
        ],
        workedContrast: [
          "18 is the greatest number, so peaches go in Most Sold, not Fewest Sold.",
          "18 es el número mayor, así que duraznos va en Más vendida.",
        ],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a short restock note for Ms. Chen! Tell which fruit sold the most and explain how many more peaches than pears sold.",
        "¡Escribe una nota corta para la Sra. Chen! Di qué fruta se vendió más y explica cuántos duraznos más que peras se vendieron.",
      ],
      connectors: ["because", "more than", "fewer than"],
      evidenceTerms: ["18", "12", "6", "peaches", "pears", "plums", "more than"],
      checklist: [
        ["I named the fruit that sold the most (peaches).", "Nombré la fruta que más se vendió (duraznos)."],
        ["I used a comparison phrase (more than or fewer than).", "Usé una frase de comparación (more than o fewer than)."],
        ["I showed the math numbers (18, 12, and 6).", "Mostré los números matemáticos (18, 12 y 6)."],
      ],
      scaffolds: {
        frames: [
          "Ms. Chen should bring more ___ because ___ sold ___ more baskets than ___.",
          "We know ___ is ___ more than ___ because ___ - ___ = ___.",
        ],
        framesEs: [
          "La Sra. Chen debe traer más ___ porque se vendieron ___ canastas más de ___ que de ___.",
          "Sabemos que ___ es ___ más que ___ porque ___ - ___ = ___.",
        ],
        wordBank: ["peaches", "pears", "plums", "18", "12", "15", "6", "more than", "fewer than", "because"],
      },
    },
    revise: {
      prompt: [
        "Check your math note! Make sure your reader can see BOTH the numbers from the chart AND how you found the difference.",
        "¡Revisa tu nota matemática! Asegúrate de mostrar TANTO los números de la tabla COMO cómo hallaste la diferencia.",
      ],
    },
    transfer: {
      id: "cur-g2-market-transfer-v1",
      title: ["Flower Stall Check", "Revisión del puesto de flores"],
      passage:
        "Next door, the flower stall sold 14 bunches of daisies and 9 bunches of tulips.",
      prompt: [
        "Which math statement is TRUE?",
        "¿Qué enunciado matemático es VERDADERO?",
      ],
      options: [
        { id: "tr-g2-mk-a", text: "They sold 5 more bunches of daisies than tulips (14 - 9 = 5)." },
        { id: "tr-g2-mk-b", text: "They sold 5 more bunches of tulips than daisies." },
        { id: "tr-g2-mk-c", text: "They sold 23 more bunches of daisies than tulips." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g2-mk-a"],
        misconceptions: {
          "tr-g2-mk-b": {
            thinking: [
              "Check which flower has the bigger number: 14 daisies is greater than 9 tulips.",
              "Revisa qué flor tiene el número mayor: 14 margaritas es mayor que 9 tulipanes.",
            ],
          },
          "tr-g2-mk-c": {
            thinking: [
              "14 + 9 = 23 is the total bunches in all, not how many more daisies.",
              "14 + 9 = 23 es el total de ramos, no cuántas margaritas más.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Compare 14 daisies and 9 tulips. Which is greater, and by how much?",
          "Compara 14 margaritas y 9 tulipanes. ¿Cuál es mayor y por cuánto?",
        ],
        hint: [
          "Subtract 14 - 9 to find how many more daisies.",
          "Resta 14 - 9 para saber cuántas margaritas más.",
        ],
        scaffold: [
          "14 - 9 = 5 -> 5 more bunches of daisies than tulips.",
          "14 - 9 = 5 -> 5 ramos más de margaritas que de tulipanes.",
        ],
        workedContrast: [
          "Adding finds the total (23); subtracting finds the difference (5 more).",
          "Sumar halla el total (23); restar halla la diferencia (5 más).",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced comparing chart quantities and explaining 'how many more' in writing in Community Market.",
        "Practicó comparar cantidades de una tabla y explicar «cuántos más» por escrito en Mercado comunitario.",
      ],
      revised: [
        "Included both the chart numbers and the subtraction reasoning in the final note.",
        "Incluyó tanto los números de la tabla como la resta en la nota final.",
      ],
      languageMove: [
        "Explaining math comparisons with '___ more than ___ because ___ - ___ = ___.'",
        "Explicar comparaciones matemáticas con «___ more than ___ because ___ - ___ = ___».",
      ],
      question: [
        "How is finding 'how many more' different from finding 'how many in all'?",
        "¿En qué se diferencia hallar «cuántos más» de hallar «cuántos en total»?",
      ],
      offScreen: [
        "Count two kinds of snacks or toys (like 11 crackers and 7 grapes) and ask: 'How many more ___ than ___?'",
        "Cuenten dos tipos de meriendas o juguetes (como 11 galletas y 7 uvas) y pregunten: «¿Cuántos ___ más que ___?».",
      ],
    },
  },

  // ── 4. Water's Journey (Listening + Writing · ELD-SC.2-3 · Explain) ────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g2-waters-journey",
    band: "2-3",
    grades: ["2"],
    experienceMode: "discovery-adventure",
    topicTags: ["water-cycle", "science", "sequence", "earth"],
    title: ["Water's Journey", "El viaje del agua"],
    topicTitle: ["Water's Journey", "El viaje del agua"],
    tagline: [
      "Follow a drop of water from a sunny puddle up into a cloud and back as rain, then write a sequenced explanation.",
      "Sigue una gota de agua desde un charco soleado hasta una nube y de regreso como lluvia, y escribe una explicación en orden.",
    ],
    curiosityChip: ["Where does a puddle go after the sun comes out?", "¿Adónde va un charco cuando sale el sol?"],
    audience: ["First-graders curious about rain clouds", "Estudiantes de primer grado curiosos sobre las nubes"],
    languageMove: [
      "Explain a science cycle in order using 'First ___, next ___, finally ___' and 'because'",
      "Explicar un ciclo científico en orden usando «First ___, next ___, finally ___» y «because»",
    ],
    keyUse: "Explain",
    domains: ["Listening", "Writing"],
    primaryMode: "write",
    skillId: "listening.sequence",
    priorSkillId: "listening.cause-effect",
    nextSkillId: "writing.transitions",
    skillRationale: [
      "Listening for what happens first, next, and finally helps you write clear step-by-step science explanations.",
      "Escuchar qué pasa primero, después y por último te ayuda a escribir explicaciones científicas paso a paso.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Science Steps", "Escuchar: Pasos científicos"], href: "Listening" },
      next: { label: ["Writing: Cycle Transitions", "Escritura: Conectores de ciclo"], href: "write" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-SC",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SC.2-3.Explain.Interpretive",
      expressiveId: "ELD-SC.2-3.Explain.Expressive",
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
    promptId: "cur-g2-water-v1",
    stateIds: [
      "g2-wj-start",
      "g2-wj-clues",
      "g2-wj-ordered",
      "g2-wj-written",
    ],
    scaffoldIds: [
      "g2-wj-audio",
      "g2-wj-frames",
      "g2-wj-word-bank",
      "g2-wj-es-bridge",
    ],
    textAlternative: [
      "Audio water-cycle narration with transcript, 3-stage cycle board, and sequenced writing frames.",
      "Narración en audio del ciclo del agua con texto, tablero de 3 etapas y marcos de escritura.",
    ],
    transferTaskId: "cur-g2-water-transfer-v1",
    audienceStates: {
      start: [
        "Curious First-Graders: Our playground puddle vanished! Where did it go?",
        "Niños curiosos: ¡Nuestro charco del patio desapareció! ¿Adónde fue?",
      ],
      clues: [
        "Curious First-Graders: Sunlight, invisible vapor, and rain clouds — whoa!",
        "Niños curiosos: ¡Luz solar, vapor invisible y nubes de lluvia — guau!",
      ],
      decide: [
        "Curious First-Graders: Aha! Warm sunlight turns puddle water into vapor!",
        "Niños curiosos: ¡Ajá! ¡El sol tibio convierte el agua del charco en vapor!",
      ],
      build: [
        "Curious First-Graders: Step 1, Step 2, Step 3 — the whole cycle connects!",
        "Niños curiosos: ¡Paso 1, Paso 2, Paso 3 — todo el ciclo se conecta!",
      ],
      explain: [
        "Curious First-Graders: Now we understand where puddles go!",
        "Niños curiosos: ¡Ahora entendemos adónde van los charcos!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "water-journey",
      heading: ["From Puddle to Cloud and Back", "Del charco a la nube y de regreso"],
      intro: [
        "Listen to the water drop's journey and tap all three stages in the picture.",
        "Escucha el viaje de la gota de agua y toca las tres etapas en el dibujo.",
      ],
      audioScript:
        "Watch what happens to a sunny puddle! First, warm sunlight heats the puddle water so it evaporates into invisible water vapor and rises into the sky. Next, high in the cool air, the vapor cools down and forms tiny droplets that clump into a cloud. Finally, when the cloud gets heavy with droplets, water falls back to Earth as rain.",
      clues: [
        {
          id: "g2-wj-c1",
          label: "1. Sun warms puddle",
          detail: "Warm sunlight makes liquid water evaporate into invisible vapor that rises.",
          kind: "stage",
        },
        {
          id: "g2-wj-c2",
          label: "2. Cool air makes clouds",
          detail: "High up, cool air turns vapor back into tiny droplets that form a cloud.",
          kind: "stage",
        },
        {
          id: "g2-wj-c3",
          label: "3. Heavy cloud rains",
          detail: "When droplets get too heavy, they fall back to Earth as rain.",
          kind: "stage",
        },
      ],
    },
    decide: {
      prompt: [
        "What causes the puddle water to rise into the sky as invisible vapor?",
        "¿Qué hace que el agua del charco suba al cielo como vapor invisible?",
      ],
      options: [
        { id: "opt-sun", text: "Warm sunlight heats the water so it evaporates." },
        { id: "opt-birds", text: "Birds carry every drop of the puddle into the sky." },
        { id: "opt-snow", text: "Freezing snow pushes the puddle upward." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-sun"],
        misconceptions: {
          "opt-birds": {
            thinking: [
              "Birds do not carry puddles to clouds. Listen to Stage 1 for what warms the water.",
              "Los pájaros no llevan charcos a las nubes. Escucha la Etapa 1.",
            ],
          },
          "opt-snow": {
            thinking: [
              "Cold freezes water into ice; warm sunlight makes water evaporate.",
              "El frío congela el agua en hielo; el sol tibio hace que se evapore.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap Stage 1. What warms the puddle on the ground?",
          "Toca la Etapa 1. ¿Qué calienta el charco en el suelo?",
        ],
        hint: [
          "Warm sunlight makes water evaporate into vapor.",
          "La luz solar tibia hace que el agua se evapore en vapor.",
        ],
        scaffold: [
          "Sun heats puddle -> water evaporates -> rises as vapor.",
          "Sol calienta el charco -> agua se evapora -> sube como vapor.",
        ],
        workedContrast: [
          "Warmth causes water to evaporate upward; cool air high up turns vapor into clouds.",
          "El calor hace que el agua se evapore hacia arriba; el aire frío arriba forma nubes.",
        ],
      },
    },
    build: {
      prompt: [
        "Put Water's Journey in order from First to Finally!",
        "¡Ordena El viaje del agua de Primero a Por último!",
      ],
      slots: [
        { id: "first", label: ["First", "Primero"] },
        { id: "next", label: ["Next", "Después"] },
        { id: "finally", label: ["Finally", "Por último"] },
      ],
      items: [
        { id: "g2-wj-b1", text: "Sunlight warms the puddle and water evaporates." },
        { id: "g2-wj-b2", text: "Cool air turns vapor into cloud droplets." },
        { id: "g2-wj-b3", text: "Heavy droplets fall back down as rain." },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g2-wj-b1": ["first"],
          "g2-wj-b2": ["next"],
          "g2-wj-b3": ["finally"],
        },
      },
      coach: {
        noticePrompt: [
          "Which step starts on the ground, which happens in the cool sky, and which brings water back down?",
          "¿Qué paso empieza en el suelo, cuál pasa en el cielo frío y cuál trae el agua de regreso?",
        ],
        hint: [
          "Evaporates -> First, Cloud droplets -> Next, Rain falls -> Finally.",
          "Se evapora -> Primero, Gotitas de nube -> Después, Cae lluvia -> Por último.",
        ],
        scaffold: [
          "First: evaporate. Next: form a cloud. Finally: fall as rain.",
          "Primero: evaporarse. Después: formar nube. Por último: caer como lluvia.",
        ],
        workedContrast: [
          "A cloud must form from vapor BEFORE rain can fall from it.",
          "Una nube debe formarse del vapor ANTES de que pueda caer lluvia.",
        ],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a 3-step explanation of Water's Journey for first-graders! Use First, Next, Finally and science words like evaporate, vapor, or cloud.",
        "¡Escribe una explicación en 3 pasos de El viaje del agua! Usa First, Next, Finally y palabras científicas como evaporate, vapor o cloud.",
      ],
      connectors: ["first", "next", "finally", "because"],
      evidenceTerms: ["sunlight", "puddle", "evaporate", "vapor", "cool air", "cloud", "rain"],
      checklist: [
        ["I used transition words (First, Next, Finally).", "Usé conectores de orden (First, Next, Finally)."],
        ["I included at least two science words (evaporate, vapor, cloud, or droplets).", "Incluí al menos dos palabras científicas (evaporate, vapor, cloud o droplets)."],
        ["I explained what makes water change at least once (warm sunlight or cool air).", "Expliqué qué hace cambiar el agua al menos una vez (sol tibio o aire frío)."],
      ],
      scaffolds: {
        frames: [
          "First, warm sunlight makes puddle water ___. Next, cool air turns vapor into ___. Finally, heavy droplets fall as ___.",
          "Puddles disappear because ___. Then ___.",
        ],
        framesEs: [
          "Primero, el sol tibio hace que el agua del charco ___. Después, el aire frío convierte el vapor en ___. Por último, las gotas pesadas caen como ___.",
          "Los charcos desaparecen porque ___. Luego ___.",
        ],
        wordBank: ["First", "Next", "Finally", "sunlight", "evaporate", "vapor", "cool air", "cloud", "droplets", "rain"],
      },
    },
    revise: {
      prompt: [
        "Reread your water cycle explanation! Add the word 'because' in one sentence to show WHY a step happens.",
        "¡Vuelve a leer tu explicación del ciclo del agua! Agrega «because» en una oración para mostrar POR QUÉ ocurre un paso.",
      ],
    },
    transfer: {
      id: "cur-g2-water-transfer-v1",
      title: ["Wet Sidewalk Mystery", "Misterio de la acera mojada"],
      passage:
        "Mia washed her chalkboard outside and set it in the bright, warm sun. Twenty minutes later, the wet board was completely dry.",
      prompt: [
        "What happened to the water on Mia's chalkboard?",
        "¿Qué pasó con el agua en el pizarrón de Mia?",
      ],
      options: [
        { id: "tr-g2-wj-a", text: "Warm sunlight made the water evaporate into invisible vapor in the air." },
        { id: "tr-g2-wj-b", text: "The water turned into solid snow on the board." },
        { id: "tr-g2-wj-c", text: "The chalk drank all the water forever." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g2-wj-a"],
        misconceptions: {
          "tr-g2-wj-b": {
            thinking: [
              "Bright warm sun heats water instead of freezing it into snow.",
              "El sol tibio calienta el agua en lugar de congelarla en nieve.",
            ],
          },
          "tr-g2-wj-c": {
            thinking: [
              "Remember how puddles dry in the sun: the water evaporates into the air!",
              "Recuerda cómo se secan los charcos al sol: ¡el agua se evapora al aire!",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Where did Mia set her wet chalkboard? In the bright, warm sun!",
          "¿Dónde puso Mia su pizarrón mojado? ¡Bajo el sol brillante y tibio!",
        ],
        hint: [
          "Warm sunlight dries wet surfaces by making water evaporate.",
          "El sol tibio seca las superficies mojadas haciendo que el agua se evapore.",
        ],
        scaffold: [
          "Wet board + warm sun -> water evaporates into vapor.",
          "Pizarrón mojado + sol tibio -> el agua se evapora en vapor.",
        ],
        workedContrast: [
          "Water does not vanish into nothing; it changes into invisible vapor in the air.",
          "El agua no desaparece en la nada; cambia a vapor invisible en el aire.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced sequencing the water cycle (evaporate, cloud, rain) in writing in Water's Journey.",
        "Practicó secuenciar el ciclo del agua (evaporar, nube, lluvia) por escrito en El viaje del agua.",
      ],
      revised: [
        "Added a 'because' reason to explain why water changes stage.",
        "Agregó una razón con «because» para explicar por qué cambia el agua de etapa.",
      ],
      languageMove: [
        "Explaining science cycles with 'First ___, Next ___, Finally ___' and 'because'.",
        "Explicar ciclos científicos con «First ___, Next ___, Finally ___» y «because».",
      ],
      question: [
        "When wet clothes dry on a sunny clothesline, where does the water go?",
        "Cuando la ropa mojada se seca al sol, ¿adónde se va el agua?",
      ],
      offScreen: [
        "Put a tiny drop of water on a sunny windowsill or sidewalk and check it 10 minutes later to see evaporation in action.",
        "Pongan una gotita de agua en una ventana o acera soleada y revísenla 10 minutos después para ver la evaporación.",
      ],
    },
  },

  // ── 5. Playground Designers (Reading + Writing · ELD-SS.2-3 · Argue) ───────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g2-playground-designers",
    band: "2-3",
    grades: ["2"],
    experienceMode: "discovery-adventure",
    topicTags: ["community", "design", "opinion", "playground"],
    title: ["Playground Designers", "Diseñadores del patio"],
    topicTitle: ["Playground Designers", "Diseñadores del patio"],
    tagline: [
      "Compare two playground upgrade ideas, sort reasons for each plan, and write a supported recommendation for the principal.",
      "Compara dos ideas para mejorar el patio, clasifica las razones y escribe una recomendación fundamentada para la directora.",
    ],
    curiosityChip: ["Should our school add a shade canopy or a second slide?", "¿Debe nuestra escuela agregar un techo de sombra o una segunda resbaladilla?"],
    audience: ["Principal Ortiz and our school council", "La directora Ortiz y el consejo escolar"],
    languageMove: [
      "Support an opinion with reasons from a survey using 'I recommend ___ because ___'",
      "Apoyar una opinión con razones de una encuesta usando «I recommend ___ because ___»",
    ],
    keyUse: "Argue",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "reading.compare-sources",
    priorSkillId: "reading.evidence",
    nextSkillId: "writing.evidence",
    skillRationale: [
      "Comparing two plans using real survey clues helps you write a persuasive recommendation.",
      "Comparar dos planes usando pistas reales de encuesta te ayuda a escribir una recomendación convincente.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Compare Plans", "Lectura: Comparar planes"], href: "Reading" },
      next: { label: ["Writing: Support a Choice", "Escritura: Apoya una elección"], href: "write" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-SS",
      keyLanguageUse: "Argue",
      interpretiveId: "ELD-SS.2-3.Argue.Interpretive",
      expressiveId: "ELD-SS.2-3.Argue.Expressive",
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
    promptId: "cur-g2-playground-v1",
    stateIds: [
      "g2-pd-start",
      "g2-pd-survey-read",
      "g2-pd-sorted",
      "g2-pd-written",
    ],
    scaffoldIds: [
      "g2-pd-audio",
      "g2-pd-frames",
      "g2-pd-word-bank",
      "g2-pd-es-bridge",
    ],
    textAlternative: [
      "Readable playground survey and plan cards with audio, pros-sorting board, and opinion writing frames.",
      "Encuesta y tarjetas de planes legibles con audio, tablero de razones y marcos de opinión.",
    ],
    transferTaskId: "cur-g2-playground-transfer-v1",
    audienceStates: {
      start: [
        "Principal Ortiz: We have funds for ONE playground upgrade. Which helps more kids?",
        "Directora Ortiz: Tenemos fondos para UNA mejora del patio. ¿Cuál ayuda a más niños?",
      ],
      clues: [
        "Principal Ortiz: You checked the shade data, the benches, and the slide line!",
        "Directora Ortiz: ¡Revisaste los datos de sombra, las bancas y la fila de la resbaladilla!",
      ],
      decide: [
        "Principal Ortiz: That evidence clearly supports why the shade canopy helps everyone!",
        "Directora Ortiz: ¡Esa evidencia apoya claramente por qué el techo de sombra ayuda a todos!",
      ],
      build: [
        "Principal Ortiz: Both plans' reasons are organized side by side!",
        "Directora Ortiz: ¡Las razones de ambos planes están organizadas lado a lado!",
      ],
      explain: [
        "Principal Ortiz: Thank you for a thoughtful, evidence-backed letter!",
        "Directora Ortiz: ¡Gracias por una carta reflexiva y con evidencia!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "playground-design",
      heading: ["School Playground Survey", "Encuesta del patio escolar"],
      intro: [
        "Read or listen to the two playground plans and tap all three survey clues.",
        "Lee o escucha los dos planes del patio y toca las tres pistas de la encuesta.",
      ],
      audioScript:
        "Our school can build ONE upgrade this spring. Plan A is a wide Shade Canopy over the picnic benches and water fountain. In our survey, 38 students said the blacktop gets too hot in May and they need a cool place to rest, draw, and drink water. Plan B is a Second Tall Slide next to the current slide. 14 students said the slide line gets long on Fridays.",
      clues: [
        {
          id: "g2-pd-c1",
          label: "Plan A: Shade Canopy",
          detail: "38 students voted for cool shade over the benches and water fountain.",
          kind: "plan-a",
        },
        {
          id: "g2-pd-c2",
          label: "Plan B: Second Slide",
          detail: "14 students voted for a second slide to shorten Friday lines.",
          kind: "plan-b",
        },
        {
          id: "g2-pd-c3",
          label: "Who benefits",
          detail: "The shade canopy helps every grade — kids resting, drawing, or cooling down.",
          kind: "evidence",
        },
      ],
    },
    decide: {
      prompt: [
        "Which reason BEST supports choosing Plan A (the Shade Canopy) for the whole school?",
        "¿Qué razón APOYA MEJOR elegir el Plan A (el techo de sombra) para toda la escuela?",
      ],
      options: [
        { id: "opt-shade", text: "38 students voted for it, and cool shade helps every student rest and stay safe on hot days." },
        { id: "opt-paint", text: "Blue canopies look prettier than red slides." },
        { id: "opt-friday", text: "Only 14 students want shorter slide lines on Fridays." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-shade"],
        misconceptions: {
          "opt-paint": {
            thinking: [
              "Favorite color is just a personal guess; use the survey votes and hot-day safety clues!",
              "El color favorito es solo un gusto personal; ¡usa los votos de la encuesta y la seguridad!",
            ],
          },
          "opt-friday": {
            thinking: [
              "That detail is a reason for Plan B, not a reason supporting Plan A.",
              "Ese detalle es una razón para el Plan B, no para el Plan A.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Compare the survey numbers: 38 votes for Plan A vs. 14 votes for Plan B.",
          "Compara los votos: 38 votos para el Plan A vs. 14 para el Plan B.",
        ],
        hint: [
          "Strong recommendations use survey numbers and explain who is helped.",
          "Las buenas recomendaciones usan números de la encuesta y explican a quién ayudan.",
        ],
        scaffold: [
          "Plan A: 38 votes + helps everyone cool down -> strongest evidence.",
          "Plan A: 38 votos + ayuda a todos a refrescarse -> evidencia más fuerte.",
        ],
        workedContrast: [
          "A personal opinion ('pretty color') is weak; survey data ('38 students need cool shade') is strong evidence.",
          "Un gusto personal («color bonito») es débil; los datos («38 estudiantes necesitan sombra») son evidencia fuerte.",
        ],
      },
    },
    build: {
      prompt: [
        "Sort each survey clue under Plan A (Shade Canopy) or Plan B (Second Slide)!",
        "¡Clasifica cada pista bajo Plan A (Techo de sombra) o Plan B (Segunda resbaladilla)!",
      ],
      slots: [
        { id: "plan-a", label: ["Plan A: Shade Canopy", "Plan A: Techo de sombra"] },
        { id: "plan-b", label: ["Plan B: Second Slide", "Plan B: Segunda resbaladilla"] },
      ],
      items: [
        { id: "g2-pd-b1", text: "38 students want a cool spot on hot May days." },
        { id: "g2-pd-b2", text: "Covers benches for resting and drawing." },
        { id: "g2-pd-b3", text: "14 students want shorter Friday slide lines." },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g2-pd-b1": ["plan-a"],
          "g2-pd-b2": ["plan-a"],
          "g2-pd-b3": ["plan-b"],
        },
      },
      coach: {
        noticePrompt: [
          "Which two cards talk about staying cool and sitting on benches?",
          "¿Qué dos tarjetas hablan de mantenerse fresco y sentarse en bancas?",
        ],
        hint: [
          "Cool shade and benches belong to Plan A; Friday slide lines belong to Plan B.",
          "Sombra fresca y bancas son del Plan A; filas de resbaladilla son del Plan B.",
        ],
        scaffold: [
          "38 votes + benches -> Plan A. 14 votes + slide lines -> Plan B.",
          "38 votos + bancas -> Plan A. 14 votos + fila -> Plan B.",
        ],
        workedContrast: [
          "Keeping reasons sorted by plan helps you weigh which plan helps more people.",
          "Mantener las razones ordenadas por plan ayuda a ver cuál beneficia a más personas.",
        ],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a short recommendation to Principal Ortiz! State which plan you choose and support it with TWO reasons from the survey.",
        "¡Escribe una recomendación corta a la directora Ortiz! Di qué plan eliges y apóyalo con DOS razones de la encuesta.",
      ],
      connectors: ["because", "also", "so"],
      evidenceTerms: ["Plan A", "shade canopy", "38 students", "hot", "benches", "Plan B", "14 students", "slide"],
      checklist: [
        ["I clearly stated my recommendation (Plan A or Plan B).", "Expresé claramente mi recomendación (Plan A o Plan B)."],
        ["I used 'because' to connect my choice to survey evidence.", "Usé «because» para conectar mi elección con la encuesta."],
        ["I included at least one survey number (38 or 14) or who it helps.", "Incluí al menos un número de la encuesta (38 o 14) o a quién ayuda."],
      ],
      scaffolds: {
        frames: [
          "I recommend ___ because ___. Also, ___.",
          "Our school should build ___ because ___ students need ___.",
        ],
        framesEs: [
          "Recomiendo ___ porque ___. Además, ___.",
          "Nuestra escuela debe construir ___ porque ___ estudiantes necesitan ___.",
        ],
        wordBank: ["recommend", "Plan A", "shade canopy", "because", "38 students", "cool", "benches", "also", "everyone"],
      },
    },
    revise: {
      prompt: [
        "Check your letter to Principal Ortiz! Add a polite sentence noting the other plan (for example, 'Even though some kids want a slide...').",
        "¡Revisa tu carta! Agrega una oración amable mencionando el otro plan (por ejemplo, «Aunque algunos niños quieren una resbaladilla...»).",
      ],
    },
    transfer: {
      id: "cur-g2-playground-transfer-v1",
      title: ["Class Pet Vote", "Votación de mascota del salón"],
      passage:
        "A second-grade class wants a classroom pet. 19 students voted for a quiet goldfish that needs 2 minutes of feeding a day. 6 students voted for a hamster that stays awake at night.",
      prompt: [
        "Which choice has the strongest survey support?",
        "¿Qué elección tiene el apoyo más fuerte de la encuesta?",
      ],
      options: [
        { id: "tr-g2-pd-a", text: "The goldfish, because 19 students voted for it and it is quiet and easy to care for." },
        { id: "tr-g2-pd-b", text: "The hamster, because 6 is more than 19." },
        { id: "tr-g2-pd-c", text: "A pony, because ponies are fun." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g2-pd-a"],
        misconceptions: {
          "tr-g2-pd-b": {
            thinking: [
              "Check the numbers: 19 votes is much greater than 6 votes.",
              "Revisa los números: 19 votos es mucho mayor que 6 votos.",
            ],
          },
          "tr-g2-pd-c": {
            thinking: [
              "A pony was not one of the two class choices in the survey!",
              "¡Un poni no era una de las dos opciones de la encuesta!",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Compare 19 votes for goldfish vs. 6 votes for hamster.",
          "Compara 19 votos por el pez dorado vs. 6 por el hámster.",
        ],
        hint: [
          "Look at both the higher vote count and the easy care detail.",
          "Fíjate tanto en los votos más altos como en el cuidado sencillo.",
        ],
        scaffold: [
          "19 votes + quiet + 2 minutes of care -> goldfish has the strongest support.",
          "19 votos + silencioso + 2 minutos de cuidado -> el pez tiene el apoyo más fuerte.",
        ],
        workedContrast: [
          "A strong argument matches the survey facts instead of inventing outside wishes.",
          "Un buen argumento se apoya en los datos de la encuesta en vez de inventar deseos.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced comparing two community plans and writing an evidence-backed recommendation in Playground Designers.",
        "Practicó comparar dos planes comunitarios y escribir una recomendación con evidencia en Diseñadores del patio.",
      ],
      revised: [
        "Acknowledged the other option politely while keeping the main recommendation clear.",
        "Mencionó la otra opción con cortesía manteniendo clara su recomendación principal.",
      ],
      languageMove: [
        "Supporting an opinion with 'I recommend ___ because ___. Also, ___.'",
        "Apoyar una opinión con «I recommend ___ because ___. Also, ___».",
      ],
      question: [
        "If you could add one thing to a neighborhood park, what would you pick and what two reasons would you give?",
        "Si pudieras agregar algo a un parque del vecindario, ¿qué elegirías y qué dos razones darías?",
      ],
      offScreen: [
        "When choosing a weekend activity or dinner together, practice giving one recommendation plus two reasons using 'because'.",
        "Al elegir una actividad o cena juntos, practiquen dar una recomendación más dos razones usando «porque».",
      ],
    },
  },

  // ── 6. Animal Adaptations (Reading + Speaking · ELD-SC.2-3 · Explain) ──────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g2-animal-adaptations",
    band: "2-3",
    grades: ["2"],
    experienceMode: "discovery-adventure",
    topicTags: ["adaptations", "animals", "science", "structure-function"],
    title: ["Animal Adaptations", "Adaptaciones de los animales"],
    topicTitle: ["Animal Adaptations", "Adaptaciones de los animales"],
    tagline: [
      "Read three animal body-feature cards, match each feature to how it helps survival, and explain an adaptation aloud.",
      "Lee tres tarjetas de características animales, une cada parte con cómo ayuda a sobrevivir y explícalo en voz alta.",
    ],
    curiosityChip: ["How do beaks, spines, and camouflage help animals survive?", "¿Cómo ayudan los picos, espinas y el camuflaje a sobrevivir?"],
    audience: ["Visitors at the wildlife museum", "Visitantes del museo de vida silvestre"],
    languageMove: [
      "Explain structure and function using 'A ___ has ___ so it can ___'",
      "Explicar estructura y función usando «A ___ has ___ so it can ___»",
    ],
    keyUse: "Explain",
    domains: ["Reading", "Speaking"],
    primaryMode: "speak",
    skillId: "reading.cause-effect",
    priorSkillId: "reading.main-detail",
    nextSkillId: "speaking.reasoning",
    skillRationale: [
      "Connecting a body feature (structure) to its survival job (function) builds strong science explanations.",
      "Conectar una parte del cuerpo (estructura) con su función de supervivencia fortalece las explicaciones científicas.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Body Features", "Lectura: Partes del cuerpo"], href: "Reading" },
      next: { label: ["Speaking: Explain Adaptations", "Hablar: Explica adaptaciones"], href: "speak" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-SC",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SC.2-3.Explain.Interpretive",
      expressiveId: "ELD-SC.2-3.Explain.Expressive",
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
    promptId: "cur-g2-adaptations-v1",
    stateIds: [
      "g2-aa-start",
      "g2-aa-read",
      "g2-aa-matched",
      "g2-aa-shared",
    ],
    scaffoldIds: [
      "g2-aa-audio",
      "g2-aa-frames",
      "g2-aa-word-bank",
      "g2-aa-es-bridge",
    ],
    textAlternative: [
      "Readable adaptation fact cards with audio, feature-to-job board, and speaking frames.",
      "Tarjetas de adaptaciones con audio, tablero de parte y función, y marcos para hablar.",
    ],
    transferTaskId: "cur-g2-adaptations-transfer-v1",
    audienceStates: {
      start: [
        "Wildlife Museum: Tell our guests how these cool body features work!",
        "Museo de vida silvestre: ¡Cuéntales a los visitantes cómo funcionan estas partes!",
      ],
      clues: [
        "Wildlife Museum: Long beak, sharp quills, and leaf-green skin — awesome!",
        "Museo de vida silvestre: ¡Pico largo, púas filosas y piel verde hoja — genial!",
      ],
      decide: [
        "Wildlife Museum: Right! Camouflage helps the tree frog hide from predators!",
        "Museo de vida silvestre: ¡Exacto! ¡El camuflaje ayuda a la rana a esconderse!",
      ],
      build: [
        "Wildlife Museum: Every body feature is matched to its survival job!",
        "Museo de vida silvestre: ¡Cada característica está unida con su función!",
      ],
      explain: [
        "Wildlife Museum: You explained structure and function like a scientist!",
        "Museo de vida silvestre: ¡Explicaste estructura y función como un científico!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "adaptations",
      heading: ["Super Survival Features", "Características súper de supervivencia"],
      intro: [
        "Read or listen to the three wildlife cards and tap each animal adaptation.",
        "Lee o escucha las tres tarjetas de fauna y toca cada adaptación animal.",
      ],
      audioScript:
        "Animals have special body features called adaptations that help them survive. A hummingbird has a long, thin beak so it can sip sweet nectar deep inside flowers. A porcupine has sharp quills so predators stay away. A green tree frog has leaf-colored skin for camouflage so it blends in on branches.",
      clues: [
        {
          id: "g2-aa-c1",
          label: "Hummingbird beak",
          detail: "Long, thin beak lets the hummingbird sip nectar deep inside flowers.",
          kind: "feeding",
        },
        {
          id: "g2-aa-c2",
          label: "Porcupine quills",
          detail: "Sharp quills protect the porcupine by keeping predators away.",
          kind: "defense",
        },
        {
          id: "g2-aa-c3",
          label: "Tree frog camouflage",
          detail: "Leaf-green skin helps the tree frog blend in and hide from hungry birds.",
          kind: "hiding",
        },
      ],
    },
    decide: {
      prompt: [
        "How does the green tree frog's leaf-colored skin help it survive?",
        "¿Cómo ayuda la piel color hoja a la rana de árbol a sobrevivir?",
      ],
      options: [
        { id: "opt-blend", text: "It acts as camouflage so the frog blends in on leaves and hides from predators." },
        { id: "opt-nectar", text: "It helps the frog sip nectar deep inside flowers." },
        { id: "opt-quills", text: "It pokes predators with sharp quills." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-blend"],
        misconceptions: {
          "opt-nectar": {
            thinking: [
              "Sipping nectar is the hummingbird's long beak adaptation, not the tree frog's skin.",
              "Beber néctar es la adaptación del pico del colibrí, no de la piel de la rana.",
            ],
          },
          "opt-quills": {
            thinking: [
              "Sharp quills belong to the porcupine, not the smooth tree frog.",
              "Las púas filosas son del puercoespín, no de la rana de árbol.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap the Tree frog clue. What does 'camouflage' help the frog do?",
          "Toca la pista de la Rana de árbol. ¿Qué le ayuda a hacer el «camuflaje»?",
        ],
        hint: [
          "Leaf-green skin blends in with green leaves.",
          "La piel verde hoja se confunde con las hojas verdes.",
        ],
        scaffold: [
          "Green skin -> blends in on leaves -> hides from predators.",
          "Piel verde -> se mezcla con las hojas -> se esconde de depredadores.",
        ],
        workedContrast: [
          "Quills defend by poking; camouflage protects by hiding in plain sight.",
          "Las púas defienden picando; el camuflaje protege escondiéndose a simple vista.",
        ],
      },
    },
    build: {
      prompt: [
        "Match each animal adaptation to its survival job!",
        "¡Une cada adaptación animal con su función de supervivencia!",
      ],
      slots: [
        { id: "get-food", label: ["Get Food", "Conseguir comida"] },
        { id: "defend", label: ["Defend Against Danger", "Defenderse del peligro"] },
        { id: "hide", label: ["Hide (Camouflage)", "Esconderse (Camuflaje)"] },
      ],
      items: [
        { id: "g2-aa-b1", text: "Hummingbird's long, thin beak" },
        { id: "g2-aa-b2", text: "Porcupine's sharp quills" },
        { id: "g2-aa-b3", text: "Tree frog's leaf-green skin" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g2-aa-b1": ["get-food"],
          "g2-aa-b2": ["defend"],
          "g2-aa-b3": ["hide"],
        },
      },
      coach: {
        noticePrompt: [
          "Which feature gets nectar, which pokes danger away, and which blends in?",
          "¿Qué parte consigue néctar, cuál aleja el peligro y cuál se camufla?",
        ],
        hint: [
          "Beak -> Get Food, Quills -> Defend, Green skin -> Hide.",
          "Pico -> Conseguir comida, Púas -> Defenderse, Piel verde -> Esconderse.",
        ],
        scaffold: [
          "Hummingbird beak -> Get Food. Porcupine quills -> Defend. Tree frog skin -> Hide.",
          "Pico -> Comida. Púas -> Defensa. Piel verde -> Camuflaje.",
        ],
        workedContrast: [
          "A hummingbird's beak is for getting food, while a porcupine's quills are for defense.",
          "El pico del colibrí es para comer, mientras las púas del puercoespín son para defenderse.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Be our museum guide! Pick ONE animal and explain its adaptation and how it helps the animal survive.",
        "¡Sé nuestro guía del museo! Elige UN animal y explica su adaptación y cómo le ayuda a sobrevivir.",
      ],
      connectors: ["so", "because"],
      evidenceTerms: ["hummingbird", "beak", "nectar", "porcupine", "quills", "predators", "tree frog", "camouflage", "survive"],
      checklist: [
        ["I named the animal and its special body feature.", "Nombré el animal y su característica especial."],
        ["I used 'so' or 'because' to explain how the feature works.", "Usé «so» o «because» para explicar cómo funciona."],
        ["I used at least one science word (adaptation, nectar, predators, or camouflage).", "Usé al menos una palabra científica (adaptation, nectar, predators o camouflage)."],
      ],
      scaffolds: {
        frames: [
          "A ___ has ___ so it can ___.",
          "This adaptation helps the ___ survive because ___.",
        ],
        framesEs: [
          "Un/Una ___ tiene ___ para poder ___.",
          "Esta adaptación ayuda a ___ a sobrevivir porque ___.",
        ],
        wordBank: ["hummingbird", "long beak", "nectar", "porcupine", "sharp quills", "tree frog", "camouflage", "predators", "survive"],
      },
    },
    revise: {
      prompt: [
        "Try your museum guide explanation again! Add a describing word for the body feature (like 'long, thin' or 'leaf-green').",
        "¡Intenta tu explicación otra vez! Agrega una palabra descriptiva para la parte del cuerpo (como «largo y fino» o «verde hoja»).",
      ],
    },
    transfer: {
      id: "cur-g2-adaptations-transfer-v1",
      title: ["Check the Duck's Feet!", "¡Revisa las patas del pato!"],
      passage:
        "A mallard duck has wide, webbed feet with skin stretched between its toes, just like swimming paddles.",
      prompt: [
        "How do webbed feet help the duck survive?",
        "¿Cómo ayudan las patas palmeadas al pato a sobrevivir?",
      ],
      options: [
        { id: "tr-g2-aa-a", text: "They act like paddles so the duck can swim fast in water." },
        { id: "tr-g2-aa-b", text: "They help the duck dig deep tunnels in dry rocks." },
        { id: "tr-g2-aa-c", text: "They help the duck blend into tall green trees." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g2-aa-a"],
        misconceptions: {
          "tr-g2-aa-b": {
            thinking: [
              "Soft webbed skin is shaped like a paddle for water, not a claw for digging rocks.",
              "La piel palmeada tiene forma de remo para el agua, no de garra para cavar rocas.",
            ],
          },
          "tr-g2-aa-c": {
            thinking: [
              "Blending into trees is camouflage. Notice the clue: 'just like swimming paddles'!",
              "Mezclarse con árboles es camuflaje. ¡Fíjate en la pista: «como remos para nadar»!",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What does the passage compare webbed feet to?",
          "¿Con qué compara el texto las patas palmeadas?",
        ],
        hint: [
          "Swimming paddles push water so the duck glides quickly.",
          "Los remos empujan el agua para que el pato nade rápido.",
        ],
        scaffold: [
          "Webbed feet = swimming paddles -> swim fast in water.",
          "Patas palmeadas = remos -> nadar rápido en el agua.",
        ],
        workedContrast: [
          "Each body part matches its job: paddles for swimming, sharp claws for digging.",
          "Cada parte coincide con su función: remos para nadar, garras para cavar.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced explaining how animal body features (adaptations) help animals survive in Animal Adaptations.",
        "Practicó explicar cómo las características animales (adaptaciones) ayudan a sobrevivir en Adaptaciones de los animales.",
      ],
      revised: [
        "Added precise describing words to explain how a body feature works.",
        "Agregó palabras descriptivas precisas para explicar cómo funciona una característica.",
      ],
      languageMove: [
        "Explaining structure and function with 'A ___ has ___ so it can ___.'",
        "Explicar estructura y función con «A ___ has ___ so it can ___».",
      ],
      question: [
        "What is one cool adaptation a bird, bug, or pet has, and what job does it do?",
        "¿Qué adaptación genial tiene un ave, insecto o mascota, y qué función cumple?",
      ],
      offScreen: [
        "Spot an animal outside or in a picture book and guess together what one body part (beak, tail, ears, claws) helps it do.",
        "Observen un animal afuera o en un libro y adivinen juntos para qué le sirve una parte de su cuerpo.",
      ],
    },
  },

  // ── 7. Recycling Rescue (Listening + Writing · ELD-SC.2-3 · Argue) ─────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g2-recycling-rescue",
    band: "2-3",
    grades: ["2"],
    experienceMode: "discovery-adventure",
    topicTags: ["recycling", "environment", "sorting", "earth-helpers"],
    title: ["Recycling Rescue", "Rescate del reciclaje"],
    topicTitle: ["Recycling Rescue", "Rescate del reciclaje"],
    tagline: [
      "Listen to the cafeteria waste check, sort items into recycle, compost, and trash, and write a poster claim.",
      "Escucha la revisión de residuos de la cafetería, clasifica en reciclaje, composta y basura, y escribe un cartel.",
    ],
    curiosityChip: ["How can our cafeteria keep clean paper and apple cores out of the landfill?", "¿Cómo puede la cafetería evitar que papel limpio y corazones de manzana vayan al relleno?"],
    audience: ["Students eating in our school cafeteria", "Estudiantes que comen en la cafetería escolar"],
    languageMove: [
      "Give an environmental recommendation using 'We should ___ because ___'",
      "Dar una recomendación ambiental usando «We should ___ because ___»",
    ],
    keyUse: "Argue",
    domains: ["Listening", "Writing"],
    primaryMode: "write",
    skillId: "listening.main-idea",
    priorSkillId: "listening.supporting-details",
    nextSkillId: "writing.central-idea",
    skillRationale: [
      "Listening to waste-audit clues lets you sort materials accurately and write a persuasive poster.",
      "Escuchar pistas sobre residuos te permite clasificar materiales y escribir un cartel convincente.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Green Team Audit", "Escuchar: Revisión del Equipo Verde"], href: "Listening" },
      next: { label: ["Writing: Cafeteria Poster", "Escritura: Cartel de cafetería"], href: "write" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-SC",
      keyLanguageUse: "Argue",
      interpretiveId: "ELD-SC.2-3.Argue.Interpretive",
      expressiveId: "ELD-SC.2-3.Argue.Expressive",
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
    promptId: "cur-g2-recycling-v1",
    stateIds: [
      "g2-rc-start",
      "g2-rc-clues",
      "g2-rc-sorted",
      "g2-rc-poster",
    ],
    scaffoldIds: [
      "g2-rc-audio",
      "g2-rc-frames",
      "g2-rc-word-bank",
      "g2-rc-es-bridge",
    ],
    textAlternative: [
      "Audio cafeteria audit with transcript, three-bin sorting board, and poster writing frames.",
      "Revisión de cafetería en audio con texto, tablero de tres botes y marcos para cartel.",
    ],
    transferTaskId: "cur-g2-recycling-transfer-v1",
    audienceStates: {
      start: [
        "Green Team: Almost everything went into the trash bin today! Help us fix it!",
        "Equipo Verde: ¡Casi todo fue a la basura hoy! ¡Ayúdanos a arreglarlo!",
      ],
      clues: [
        "Green Team: Clean bottles, apple cores, and greasy foil — big difference!",
        "Equipo Verde: ¡Botellas limpias, corazones de manzana y papel grasoso — gran diferencia!",
      ],
      decide: [
        "Green Team: Yes! Empty plastic bottles go in Recycle, not Trash!",
        "Equipo Verde: ¡Sí! ¡Las botellas plásticas vacías van en Reciclaje, no en Basura!",
      ],
      build: [
        "Green Team: All three cafeteria bins are sorted right!",
        "Equipo Verde: ¡Los tres botes de la cafetería están bien clasificados!",
      ],
      explain: [
        "Green Team: Your poster will help the whole cafeteria recycle smarter!",
        "Equipo Verde: ¡Tu cartel ayudará a toda la cafetería a reciclar mejor!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "recycling",
      heading: ["Cafeteria Bin Check", "Revisión de botes de la cafetería"],
      intro: [
        "Listen to the Green Team's cafeteria check and tap all three bin clues.",
        "Escucha la revisión del Equipo Verde y toca las tres pistas de los botes.",
      ],
      audioScript:
        "Our school Green Team checked the lunch bins! Empty plastic water bottles and clean paper bags belong in the Blue Recycle Bin so they can be made into new items. Apple cores and banana peels belong in the Green Compost Bin so they turn into rich garden soil. Dirty, greasy snack wrappers belong in the Gray Trash Bin.",
      clues: [
        {
          id: "g2-rc-c1",
          label: "Blue Recycle Bin",
          detail: "Empty plastic bottles and clean paper can be remade into new products.",
          kind: "recycle",
        },
        {
          id: "g2-rc-c2",
          label: "Green Compost Bin",
          detail: "Fruit scraps like apple cores and banana peels break down into garden soil.",
          kind: "compost",
        },
        {
          id: "g2-rc-c3",
          label: "Gray Trash Bin",
          detail: "Dirty or greasy wrappers cannot be recycled or composted.",
          kind: "trash",
        },
      ],
    },
    decide: {
      prompt: [
        "Why should apple cores go into the Green Compost Bin instead of the Gray Trash Bin?",
        "¿Por qué deben ir los corazones de manzana en la Composta Verde en vez de la Basura Gris?",
      ],
      options: [
        { id: "opt-soil", text: "Because fruit scraps break down into rich soil for our school garden." },
        { id: "opt-bottles", text: "Because apple cores are melted into new plastic bottles." },
        { id: "opt-greasy", text: "Because apple cores are greasy plastic wrappers." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-soil"],
        misconceptions: {
          "opt-bottles": {
            thinking: [
              "Plastic bottles are recycled into new plastic; fruit scraps are composted into soil.",
              "Las botellas plásticas se reciclan en plástico nuevo; los restos de fruta se vuelven tierra.",
            ],
          },
          "opt-greasy": {
            thinking: [
              "Apple cores are natural food scraps, not plastic wrappers.",
              "Los corazones de manzana son restos naturales de comida, no envolturas plásticas.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap the Green Compost Bin clue. What do fruit scraps turn into?",
          "Toca la pista del Bote de Composta Verde. ¿En qué se convierten los restos de fruta?",
        ],
        hint: [
          "Compost turns fruit scraps into rich garden soil.",
          "La composta convierte los restos de fruta en tierra fértil para el jardín.",
        ],
        scaffold: [
          "Recycle -> new items. Compost -> garden soil. Trash -> greasy wrappers.",
          "Reciclaje -> objetos nuevos. Composta -> tierra de jardín. Basura -> envolturas grasosas.",
        ],
        workedContrast: [
          "Trash goes to a landfill, while compost feeds the school garden.",
          "La basura va al relleno sanitario, mientras la composta alimenta el jardín escolar.",
        ],
      },
    },
    build: {
      prompt: [
        "Sort each lunch item into the right cafeteria bin!",
        "¡Clasifica cada objeto del almuerzo en el bote correcto!",
      ],
      slots: [
        { id: "recycle", label: ["Blue Recycle", "Reciclaje azul"] },
        { id: "compost", label: ["Green Compost", "Composta verde"] },
        { id: "trash", label: ["Gray Trash", "Basura gris"] },
      ],
      items: [
        { id: "g2-rc-b1", text: "Empty plastic water bottle" },
        { id: "g2-rc-b2", text: "Apple core" },
        { id: "g2-rc-b3", text: "Greasy chip wrapper" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g2-rc-b1": ["recycle"],
          "g2-rc-b2": ["compost"],
          "g2-rc-b3": ["trash"],
        },
      },
      coach: {
        noticePrompt: [
          "Which item is clean plastic, which is a fruit scrap, and which is a greasy wrapper?",
          "¿Qué objeto es plástico limpio, cuál es resto de fruta y cuál es una envoltura grasosa?",
        ],
        hint: [
          "Bottle -> Recycle, Apple core -> Compost, Greasy wrapper -> Trash.",
          "Botella -> Reciclaje, Corazón de manzana -> Composta, Envoltura -> Basura.",
        ],
        scaffold: [
          "Empty plastic bottle -> Blue Recycle. Apple core -> Green Compost. Greasy wrapper -> Gray Trash.",
          "Botella -> Reciclaje. Manzana -> Composta. Envoltura -> Basura.",
        ],
        workedContrast: [
          "Clean plastic can be recycled, while greasy wrappers must go in trash.",
          "El plástico limpio se puede reciclar, mientras las envolturas grasosas van a la basura.",
        ],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a short cafeteria poster convincing students to sort their lunch bins! Use 'We should ___ because ___.'",
        "¡Escribe un cartel corto para la cafetería convenciendo a los estudiantes de separar sus botes! Usa «We should ___ because ___».",
      ],
      connectors: ["because", "so", "and"],
      evidenceTerms: ["recycle", "compost", "bottles", "paper", "apple cores", "soil", "landfill", "garden"],
      checklist: [
        ["I stated a clear action students should take.", "Expresé una acción clara que deben tomar los estudiantes."],
        ["I used 'because' to explain why sorting helps.", "Usé «because» para explicar por qué ayuda separar."],
        ["I gave at least one specific lunch example (bottle, paper, or fruit scrap).", "Di al menos un ejemplo específico (botella, papel o resto de fruta)."],
      ],
      scaffolds: {
        frames: [
          "We should put ___ in the ___ bin because ___.",
          "Please sort your lunch waste so ___.",
        ],
        framesEs: [
          "Debemos poner ___ en el bote de ___ porque ___.",
          "Por favor separa tus residuos del almuerzo para que ___.",
        ],
        wordBank: ["We should", "recycle", "compost", "because", "plastic bottles", "apple cores", "garden soil", "new items"],
      },
    },
    revise: {
      prompt: [
        "Check your cafeteria poster! Add a second bin tip so students know where BOTH bottles and fruit scraps go.",
        "¡Revisa tu cartel! Agrega un segundo consejo para que los estudiantes sepan adónde van TANTO botellas COMO restos de fruta.",
      ],
    },
    transfer: {
      id: "cur-g2-recycling-transfer-v1",
      title: ["Orange Peel Check!", "¡Revisión de cáscara de naranja!"],
      passage:
        "After lunch, Jay finishes a juicy orange and holds the bright orange peels in his hand.",
      prompt: [
        "Which bin should Jay choose for his orange peels?",
        "¿Qué bote debe elegir Jay para sus cáscaras de naranja?",
      ],
      options: [
        { id: "tr-g2-rc-a", text: "The Green Compost Bin, because orange peels are fruit scraps that turn into soil." },
        { id: "tr-g2-rc-b", text: "The Blue Recycle Bin, because orange peels are made of plastic." },
        { id: "tr-g2-rc-c", text: "On top of the lunch table." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g2-rc-a"],
        misconceptions: {
          "tr-g2-rc-b": {
            thinking: [
              "Orange peels are food scraps, not plastic or clean paper.",
              "Las cáscaras de naranja son restos de comida, no plástico ni papel limpio.",
            ],
          },
          "tr-g2-rc-c": {
            thinking: [
              "Leaving scraps on the table makes a mess; compost turns them into garden soil!",
              "Dejar restos en la mesa ensucia; ¡la composta los convierte en tierra de jardín!",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Are orange peels fruit scraps, clean plastic, or greasy wrappers?",
          "¿Las cáscaras de naranja son restos de fruta, plástico limpio o envolturas grasosas?",
        ],
        hint: [
          "Fruit scraps like apple cores, banana peels, and orange peels go in Compost.",
          "Restos de fruta como corazones de manzana y cáscaras van en Composta.",
        ],
        scaffold: [
          "Orange peels = fruit scraps -> Green Compost Bin.",
          "Cáscaras de naranja = restos de fruta -> Bote de Composta Verde.",
        ],
        workedContrast: [
          "Clean bottles go in Recycle; fruit peels go in Compost.",
          "Botellas limpias van en Reciclaje; cáscaras de fruta van en Composta.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced sorting recycle, compost, and trash items and writing a persuasive poster in Recycling Rescue.",
        "Practicó clasificar reciclaje, composta y basura y escribir un cartel persuasivo en Rescate del reciclaje.",
      ],
      revised: [
        "Added a second sorting example so classmates knew where both recyclables and fruit scraps belong.",
        "Agregó un segundo ejemplo para que los compañeros supieran dónde van reciclables y restos de fruta.",
      ],
      languageMove: [
        "Making a supported claim with 'We should ___ because ___.'",
        "Hacer una recomendación apoyada con «We should ___ because ___».",
      ],
      question: [
        "What is the difference between recycling a bottle and composting an apple core?",
        "¿Cuál es la diferencia entre reciclar una botella y hacer composta con un corazón de manzana?",
      ],
      offScreen: [
        "After dinner tonight, check three kitchen items together and decide if each belongs in recycle, compost, or trash.",
        "Después de la cena, revisen tres cosas de la cocina juntos y decidan si van en reciclaje, composta o basura.",
      ],
    },
  },

  // ── 8. A Better Lunchbox (Reading + Writing · ELD-MA.2-3 · Argue) ──────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g2-a-better-lunchbox",
    band: "2-3",
    grades: ["2"],
    experienceMode: "discovery-adventure",
    topicTags: ["design", "measurement", "data", "argument"],
    title: ["A Better Lunchbox", "Una mejor lonchera"],
    topicTitle: ["A Better Lunchbox", "Una mejor lonchera"],
    tagline: [
      "Test two lunchbox designs using a simple test table (cool hours + fit), and argue which design wins.",
      "Evalúa dos diseños de lonchera usando una tabla de pruebas (horas fría + tamaño) y argumenta cuál gana.",
    ],
    curiosityChip: ["Which lunchbox keeps yogurt cool AND fits inside a backpack?", "¿Qué lonchera mantiene el yogur frío Y cabe en la mochila?"],
    audience: ["Our classroom invention fair judges", "Los jueces de nuestra feria de inventos"],
    languageMove: [
      "Support a design choice with test data using 'Design ___ is better because ___'",
      "Apoyar una elección de diseño con datos de prueba usando «Design ___ is better because ___»",
    ],
    keyUse: "Argue",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "reading.explain-evidence",
    priorSkillId: "reading.evidence",
    nextSkillId: "writing.explain-evidence",
    skillRationale: [
      "Using measurement data from a test table lets you defend a design choice with clear proof.",
      "Usar datos de medición de una tabla te permite defender un diseño con pruebas claras.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Test Table", "Lectura: Tabla de pruebas"], href: "Reading" },
      next: { label: ["Writing: Defend a Design", "Escritura: Defiende un diseño"], href: "write" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-MA",
      keyLanguageUse: "Argue",
      interpretiveId: "ELD-MA.2-3.Argue.Interpretive",
      expressiveId: "ELD-MA.2-3.Argue.Expressive",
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
    promptId: "cur-g2-lunchbox-v1",
    stateIds: [
      "g2-lb-start",
      "g2-lb-tested",
      "g2-lb-sorted",
      "g2-lb-argued",
    ],
    scaffoldIds: [
      "g2-lb-audio",
      "g2-lb-frames",
      "g2-lb-word-bank",
      "g2-lb-es-bridge",
    ],
    textAlternative: [
      "Readable lunchbox test chart with audio, pass/fail criteria board, and argument frames.",
      "Tabla de pruebas de loncheras con audio, tablero de criterios y marcos de argumento.",
    ],
    transferTaskId: "cur-g2-lunchbox-transfer-v1",
    audienceStates: {
      start: [
        "Invention Judges: A great lunchbox must stay cool for 4+ hours AND fit a 10-inch backpack!",
        "Jueces: ¡Una buena lonchera debe mantenerse fría 4+ horas Y caber en una mochila de 10 pulgadas!",
      ],
      clues: [
        "Invention Judges: We tested Box A and Box B on both rules!",
        "Jueces: ¡Probamos la Caja A y la Caja B con ambas reglas!",
      ],
      decide: [
        "Invention Judges: Yes! Box B passed BOTH the cool-time test and the size test!",
        "Jueces: ¡Sí! ¡La Caja B pasó TANTO la prueba de frío como la de tamaño!",
      ],
      build: [
        "Invention Judges: Every test result is sorted into Meets Goal vs. Misses Goal!",
        "Jueces: ¡Cada resultado está clasificado en Cumple la meta vs. No cumple!",
      ],
      explain: [
        "Invention Judges: Blue ribbon! Your argument used exact test numbers!",
        "Jueces: ¡Listón azul! ¡Tu argumento usó números exactos de prueba!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "lunchbox",
      heading: ["Lunchbox Test Results", "Resultados de prueba de loncheras"],
      intro: [
        "Read or listen to the invention test table and tap all three clues.",
        "Lee o escucha la tabla de pruebas de inventos y toca las tres pistas.",
      ],
      audioScript:
        "Our goal: a lunchbox must keep yogurt cool for at least 4 hours AND be 10 inches wide or less so it fits inside a backpack. Box A has thin cloth walls: it is 8 inches wide (fits!), but stays cool for only 2 hours. Box B has foam lining: it is 9 inches wide (fits!) and stays cool for 5 hours!",
      clues: [
        {
          id: "g2-lb-c1",
          label: "Our 2 Goals",
          detail: "Must stay cool 4+ hours AND be 10 inches wide or less.",
          kind: "criteria",
        },
        {
          id: "g2-lb-c2",
          label: "Box A (Cloth)",
          detail: "8 inches wide (fits backpack), but only stays cool for 2 hours.",
          kind: "test-a",
        },
        {
          id: "g2-lb-c3",
          label: "Box B (Foam-lined)",
          detail: "9 inches wide (fits backpack) AND stays cool for 5 hours!",
          kind: "test-b",
        },
      ],
    },
    decide: {
      prompt: [
        "Which lunchbox meets BOTH design goals?",
        "¿Qué lonchera cumple AMBAS metas de diseño?",
      ],
      options: [
        { id: "opt-box-b", text: "Box B, because 9 inches fits (<= 10) and 5 hours is longer than 4 hours." },
        { id: "opt-box-a", text: "Box A, because 8 inches is narrower even though it only stays cool 2 hours." },
        { id: "opt-neither", text: "Neither box fits inside a 10-inch backpack." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-box-b"],
        misconceptions: {
          "opt-box-a": {
            thinking: [
              "Box A fits, but 2 hours is shorter than our 4-hour cooling goal — yogurt would get warm!",
              "La Caja A cabe, pero 2 horas es menos que nuestra meta de 4 horas — ¡el yogur se calentaría!",
            ],
          },
          "opt-neither": {
            thinking: [
              "Check the widths: 8 inches and 9 inches are both less than 10 inches!",
              "Revisa los anchos: ¡8 pulgadas y 9 pulgadas son ambos menores que 10 pulgadas!",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Check both rules for Box B: Is 9 <= 10? Is 5 >= 4?",
          "Revisa ambas reglas para la Caja B: ¿9 <= 10? ¿5 >= 4?",
        ],
        hint: [
          "Box B is 9 inches wide and stays cool 5 hours — it passes both!",
          "La Caja B mide 9 pulgadas y dura 5 horas fría — ¡pasa ambas!",
        ],
        scaffold: [
          "Box A: fits (8 in), fails cool time (2 hr < 4 hr). Box B: fits (9 in), passes cool time (5 hr > 4 hr).",
          "Caja A: cabe (8 in), falla frío (2 h < 4 h). Caja B: cabe (9 in), pasa frío (5 h > 4 h).",
        ],
        workedContrast: [
          "Meeting one goal is not enough when a second goal fails; Box B meets both.",
          "Cumplir una sola meta no basta si falla la otra; la Caja B cumple ambas.",
        ],
      },
    },
    build: {
      prompt: [
        "Sort each test result into Meets Our Goal vs. Misses Our Goal!",
        "¡Clasifica cada resultado en Cumple la meta vs. No cumple la meta!",
      ],
      slots: [
        { id: "meets", label: ["Meets Our Goal", "Cumple la meta"] },
        { id: "misses", label: ["Misses Our Goal", "No cumple la meta"] },
      ],
      items: [
        { id: "g2-lb-b1", text: "Box B stays cool for 5 hours (goal: 4+)." },
        { id: "g2-lb-b2", text: "Box B is 9 inches wide (goal: 10 or less)." },
        { id: "g2-lb-b3", text: "Box A stays cool for 2 hours (goal: 4+)." },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g2-lb-b1": ["meets"],
          "g2-lb-b2": ["meets"],
          "g2-lb-b3": ["misses"],
        },
      },
      coach: {
        noticePrompt: [
          "Compare each measurement to the goal: 4+ hours and 10 inches or less.",
          "Compara cada medida con la meta: 4+ horas y 10 pulgadas o menos.",
        ],
        hint: [
          "5 hours and 9 inches meet the goals; 2 hours misses the 4-hour goal.",
          "5 horas y 9 pulgadas cumplen; 2 horas no cumple la meta de 4 horas.",
        ],
        scaffold: [
          "5 hr, 9 in -> Meets Our Goal. 2 hr -> Misses Our Goal.",
          "5 h, 9 in -> Cumple la meta. 2 h -> No cumple la meta.",
        ],
        workedContrast: [
          "5 hours is greater than 4 (meets goal), while 2 hours is less than 4 (misses goal).",
          "5 horas es mayor que 4 (cumple), mientras 2 horas es menor que 4 (no cumple).",
        ],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write your judge's report! Argue why Box B is the better lunchbox using BOTH test numbers (inches and hours).",
        "¡Escribe tu reporte para los jueces! Argumenta por qué la Caja B es mejor usando AMBOS números de prueba (pulgadas y horas).",
      ],
      connectors: ["because", "and", "but"],
      evidenceTerms: ["Box B", "9 inches", "5 hours", "4 hours", "10 inches", "Box A", "2 hours", "foam"],
      checklist: [
        ["I clearly named Box B as the winning design.", "Nombré claramente la Caja B como el diseño ganador."],
        ["I used 'because' to connect my claim to test numbers.", "Usé «because» para conectar mi afirmación con los números."],
        ["I included BOTH measurements (9 inches wide and 5 hours cool).", "Incluí AMBAS medidas (9 pulgadas de ancho y 5 horas fría)."],
      ],
      scaffolds: {
        frames: [
          "Box B is the better lunchbox because it is ___ inches wide and stays cool for ___ hours.",
          "Box B meets both goals, but Box A only stays cool for ___ hours.",
        ],
        framesEs: [
          "La Caja B es mejor lonchera porque mide ___ pulgadas de ancho y se mantiene fría ___ horas.",
          "La Caja B cumple ambas metas, pero la Caja A solo se mantiene fría ___ horas.",
        ],
        wordBank: ["Box B", "better", "because", "9 inches", "5 hours", "foam", "fits", "but", "Box A", "2 hours"],
      },
    },
    revise: {
      prompt: [
        "Check your judge's report! Add a 'but' comparison showing why Box A did not win.",
        "¡Revisa tu reporte! Agrega una comparación con «but» mostrando por qué la Caja A no ganó.",
      ],
    },
    transfer: {
      id: "cur-g2-lunchbox-transfer-v1",
      title: ["Test Box C!", "¡Prueba la Caja C!"],
      passage:
        "A third design, Box C, has thick metal walls that stay cool for 6 hours, but it is 13 inches wide (wider than a 10-inch backpack).",
      prompt: [
        "Does Box C meet BOTH of our goals?",
        "¿Cumple la Caja C AMBAS metas?",
      ],
      options: [
        { id: "tr-g2-lb-a", text: "No, because 13 inches is wider than 10 inches, so it will not fit in the backpack." },
        { id: "tr-g2-lb-b", text: "Yes, because 6 hours is longer than 4 hours." },
        { id: "tr-g2-lb-c", text: "No, because 6 hours is shorter than 4 hours." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g2-lb-a"],
        misconceptions: {
          "tr-g2-lb-b": {
            thinking: [
              "6 hours passes the cooling goal, but check the width goal: 13 inches is bigger than 10!",
              "6 horas pasa la meta de frío, pero revisa el ancho: ¡13 pulgadas es mayor que 10!",
            ],
          },
          "tr-g2-lb-c": {
            thinking: [
              "6 hours is actually longer than 4 hours; the problem with Box C is its 13-inch width.",
              "6 horas sí es más que 4 horas; el problema de la Caja C es su ancho de 13 pulgadas.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Compare 13 inches to the 10-inch backpack limit.",
          "Compara 13 pulgadas con el límite de 10 pulgadas de la mochila.",
        ],
        hint: [
          "13 is greater than 10, so Box C is too wide to fit.",
          "13 es mayor que 10, así que la Caja C es demasiado ancha.",
        ],
        scaffold: [
          "Cool time: 6 hr (passes). Width: 13 in > 10 in (fails) -> does NOT meet both goals.",
          "Frío: 6 h (pasa). Ancho: 13 in > 10 in (falla) -> NO cumple ambas metas.",
        ],
        workedContrast: [
          "Box B passed both tests; Box C passed cooling but failed size.",
          "La Caja B pasó ambas pruebas; la Caja C pasó frío pero falló tamaño.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced using measurement data to argue for a winning design in A Better Lunchbox.",
        "Practicó usar datos de medición para argumentar por un diseño ganador en Una mejor lonchera.",
      ],
      revised: [
        "Added a 'but' contrast explaining why the other design missed a goal.",
        "Agregó un contraste con «but» explicando por qué el otro diseño falló una meta.",
      ],
      languageMove: [
        "Defending a choice with numbers: 'Design ___ is better because ___, but ___.'",
        "Defender una elección con números: «Design ___ is better because ___, but ___».",
      ],
      question: [
        "Why was it important to check BOTH cooling time and width before picking a winner?",
        "¿Por qué era importante revisar TANTO el tiempo de frío como el ancho antes de elegir?",
      ],
      offScreen: [
        "Compare two cups or water bottles at home on two simple rules (does it have a lid? does it fit in a backpack pocket?) and defend the winner.",
        "Comparen dos vasos o botellas en casa con dos reglas simples (¿tiene tapa? ¿cabe en la mochila?) y defiendan cuál gana.",
      ],
    },
  },

  // ── 9. Character Choices (Reading + Speaking · ELD-LA.2-3 · Narrate) ───────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g2-character-choices",
    band: "2-3",
    grades: ["2"],
    experienceMode: "discovery-adventure",
    topicTags: ["story", "character", "choices", "evidence"],
    title: ["Character Choices", "Decisiones de los personajes"],
    topicTitle: ["Character Choices", "Decisiones de los personajes"],
    tagline: [
      "Read a story about Mateo's big race choice, connect his actions to his character traits, and explain his choice aloud.",
      "Lee un cuento sobre la gran decisión de Mateo en la carrera, conecta sus acciones con sus rasgos y explícala en voz alta.",
    ],
    curiosityChip: ["Why did Mateo stop right before the finish line?", "¿Por qué se detuvo Mateo justo antes de la meta?"],
    audience: ["Our second-grade book club", "Nuestro club de lectura de segundo grado"],
    languageMove: [
      "Explain a character's choice and trait using '___ is ___ because in the story he ___'",
      "Explicar la decisión y rasgo de un personaje usando «___ is ___ because in the story he ___»",
    ],
    keyUse: "Narrate",
    domains: ["Reading", "Speaking"],
    primaryMode: "speak",
    skillId: "reading.inference-strategy",
    priorSkillId: "reading.evidence",
    nextSkillId: "speaking.evidence",
    skillRationale: [
      "Using a character's actions as clues helps you explain what kind of person they are with story evidence.",
      "Usar las acciones de un personaje como pistas te ayuda a explicar cómo es con evidencia del cuento.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Character Clues", "Lectura: Pistas del personaje"], href: "Reading" },
      next: { label: ["Speaking: Book Club Talk", "Hablar: Charla de club de lectura"], href: "speak" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-LA",
      keyLanguageUse: "Narrate",
      interpretiveId: "ELD-LA.2-3.Narrate.Interpretive",
      expressiveId: "ELD-LA.2-3.Narrate.Expressive",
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
    promptId: "cur-g2-character-v1",
    stateIds: [
      "g2-cc-start",
      "g2-cc-read",
      "g2-cc-sorted",
      "g2-cc-shared",
    ],
    scaffoldIds: [
      "g2-cc-audio",
      "g2-cc-frames",
      "g2-cc-word-bank",
      "g2-cc-es-bridge",
    ],
    textAlternative: [
      "Short story passage with audio read-aloud, action-to-trait board, and book-club speaking frames.",
      "Cuento corto con audio en voz alta, tablero de acciones y rasgos, y marcos para club de lectura.",
    ],
    transferTaskId: "cur-g2-character-transfer-v1",
    audienceStates: {
      start: [
        "Book Club: Let's talk about Mateo's surprising choice on Field Day!",
        "Club de lectura: ¡Hablemos de la decisión sorprendente de Mateo en el Día de Deportes!",
      ],
      clues: [
        "Book Club: The ribbon, Priya's tripped shoe, and crossing together — wow!",
        "Club de lectura: ¡El listón, el tropiezo de Priya y cruzar juntos — guau!",
      ],
      decide: [
        "Book Club: Yes! Stopping to help Priya shows Mateo is kind and caring!",
        "Club de lectura: ¡Sí! ¡Detenerse para ayudar a Priya muestra que Mateo es amable!",
      ],
      build: [
        "Book Club: Every story action is matched to what it shows about Mateo!",
        "Club de lectura: ¡Cada acción está unida con lo que muestra sobre Mateo!",
      ],
      explain: [
        "Book Club: You backed up your idea with real story evidence!",
        "Club de lectura: ¡Apoyaste tu idea con evidencia real del cuento!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "character-choices",
      heading: ["The Field Day Finish Line", "La meta del Día de Deportes"],
      intro: [
        "Read or listen to Mateo's Field Day story and tap all three story clues.",
        "Lee o escucha el cuento de Mateo y toca las tres pistas del cuento.",
      ],
      audioScript:
        "Mateo practiced all month for the Field Day relay race. Near the finish line, Mateo was in first place! Suddenly, his teammate Priya tripped on a loose shoelace and scraped her knee. Mateo slowed down, turned back, and offered Priya his hand. Together, they jogged across the finish line smiling while the crowd cheered.",
      clues: [
        {
          id: "g2-cc-c1",
          label: "Practiced all month",
          detail: "Mateo trained hard every week so he was ready for the relay race.",
          kind: "action",
        },
        {
          id: "g2-cc-c2",
          label: "Turned back to help",
          detail: "Mateo gave up first place to check on Priya and offer her his hand.",
          kind: "action",
        },
        {
          id: "g2-cc-c3",
          label: "Crossed together",
          detail: "Mateo and Priya finished side by side while the crowd cheered.",
          kind: "outcome",
        },
      ],
    },
    decide: {
      prompt: [
        "Which character trait BEST describes Mateo based on his choice in the race?",
        "¿Qué rasgo describe MEJOR a Mateo según su decisión en la carrera?",
      ],
      options: [
        { id: "opt-caring", text: "Caring and loyal, because he stopped to help Priya even when he was in first place." },
        { id: "opt-selfish", text: "Selfish, because he only cared about winning a trophy." },
        { id: "opt-lazy", text: "Lazy, because he never practiced for the race." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-caring"],
        misconceptions: {
          "opt-selfish": {
            thinking: [
              "A selfish runner would have kept running for first place instead of turning back for Priya.",
              "Un corredor egoísta habría seguido corriendo por el primer lugar en vez de ayudar a Priya.",
            ],
          },
          "opt-lazy": {
            thinking: [
              "Clue 1 says Mateo practiced all month! Look at what his actions show.",
              "¡La Pista 1 dice que Mateo practicó todo el mes! Fíjate en lo que muestran sus acciones.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What did Mateo do when Priya tripped?",
          "¿Qué hizo Mateo cuando Priya tropezó?",
        ],
        hint: [
          "He slowed down and offered his hand to help his teammate.",
          "Bajó la velocidad y le ofreció la mano a su compañera.",
        ],
        scaffold: [
          "Action: stopped in first place to help Priya -> Trait: caring and loyal.",
          "Acción: se detuvo estando primero para ayudar a Priya -> Rasgo: amable y leal.",
        ],
        workedContrast: [
          "Practicing all month shows hard work; stopping for a hurt friend shows kindness.",
          "Practicar todo el mes muestra esfuerzo; detenerse por una amiga muestra amabilidad.",
        ],
      },
    },
    build: {
      prompt: [
        "Match each of Mateo's actions to what it shows about him!",
        "¡Une cada acción de Mateo con lo que muestra sobre él!",
      ],
      slots: [
        { id: "hardworking", label: ["Hardworking", "Trabajador"] },
        { id: "caring", label: ["Caring Friend", "Amigo solidario"] },
      ],
      items: [
        { id: "g2-cc-b1", text: "Practiced all month for the relay race" },
        { id: "g2-cc-b2", text: "Turned back when Priya tripped" },
        { id: "g2-cc-b3", text: "Offered Priya his hand to finish together" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g2-cc-b1": ["hardworking"],
          "g2-cc-b2": ["caring"],
          "g2-cc-b3": ["caring"],
        },
      },
      coach: {
        noticePrompt: [
          "Which action shows Mateo works hard, and which two show he cares about Priya?",
          "¿Qué acción muestra que Mateo se esfuerza y cuáles dos muestran que cuida a Priya?",
        ],
        hint: [
          "Practicing all month -> Hardworking; turning back and offering a hand -> Caring Friend.",
          "Practicar todo el mes -> Trabajador; volver y dar la mano -> Amigo solidario.",
        ],
        scaffold: [
          "Practiced -> Hardworking. Turned back & offered hand -> Caring Friend.",
          "Practicó -> Trabajador. Volvió y dio la mano -> Amigo solidario.",
        ],
        workedContrast: [
          "Both traits are true of Mateo, and each one is proven by a different story action.",
          "Ambos rasgos son ciertos de Mateo, y cada uno se prueba con una acción distinta.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Share with Book Club! Name one trait that describes Mateo and prove it using what he did in the story.",
        "¡Comparte con el Club de Lectura! Nombra un rasgo de Mateo y pruébalo con lo que hizo en el cuento.",
      ],
      connectors: ["because", "when", "even though"],
      evidenceTerms: ["Mateo", "caring", "kind", "hardworking", "Priya", "tripped", "finish line", "hand"],
      checklist: [
        ["I named a character trait for Mateo (caring, kind, or hardworking).", "Nombré un rasgo de Mateo (amable, solidario o trabajador)."],
        ["I used 'because' to connect the trait to a story action.", "Usé «because» para conectar el rasgo con una acción del cuento."],
        ["I mentioned a specific story detail (Priya tripping, first place, or practicing).", "Mencioné un detalle específico del cuento (Priya, primer lugar o practicar)."],
      ],
      scaffolds: {
        frames: [
          "Mateo is ___ because in the story he ___.",
          "Even though Mateo was in first place, he ___ because ___.",
        ],
        framesEs: [
          "Mateo es ___ porque en el cuento él ___.",
          "Aunque Mateo iba en primer lugar, él ___ porque ___.",
        ],
        wordBank: ["Mateo", "caring", "loyal", "hardworking", "because", "Priya", "tripped", "offered his hand", "finish line"],
      },
    },
    revise: {
      prompt: [
        "Share your book club idea again! Make it even stronger by telling what Mateo gave up (first place) to help his friend.",
        "¡Comparte tu idea otra vez! Hazla aún más fuerte diciendo a qué renunció Mateo (el primer lugar) para ayudar a su amiga.",
      ],
    },
    transfer: {
      id: "cur-g2-character-transfer-v1",
      title: ["New Story Clue: Nora's Umbrella", "Nueva pista: El paraguas de Nora"],
      passage:
        "During a sudden downpour, Nora saw a younger student shivering without a coat. Nora handed over her dry umbrella and walked home in the rain herself.",
      prompt: [
        "Which trait best matches Nora's choice?",
        "¿Qué rasgo coincide mejor con la decisión de Nora?",
      ],
      options: [
        { id: "tr-g2-cc-a", text: "Generous, because she gave her umbrella to someone who needed it more." },
        { id: "tr-g2-cc-b", text: "Forgetful, because she lost her umbrella at school." },
        { id: "tr-g2-cc-c", text: "Impatient, because she ran ahead of everyone." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g2-cc-a"],
        misconceptions: {
          "tr-g2-cc-b": {
            thinking: [
              "Nora did not lose her umbrella — she chose to hand it to the shivering student.",
              "Nora no perdió su paraguas — eligió dárselo al estudiante que temblaba.",
            ],
          },
          "tr-g2-cc-c": {
            thinking: [
              "Nora paused to help someone else instead of rushing past.",
              "Nora se detuvo para ayudar a otra persona en lugar de pasar corriendo.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What did Nora give away even though it was raining?",
          "¿Qué regaló o prestó Nora aunque estaba lloviendo?",
        ],
        hint: [
          "Sharing what you need so someone else stays dry shows generosity.",
          "Compartir algo que necesitas para que otro esté seco muestra generosidad.",
        ],
        scaffold: [
          "Gave dry umbrella to shivering child -> Generous.",
          "Dio paraguas seco al niño con frío -> Generosa.",
        ],
        workedContrast: [
          "Losing an item is accidental; giving it to help someone is a generous choice.",
          "Perder algo es un accidente; darlo para ayudar es una decisión generosa.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced connecting a character's choices to traits using story evidence in Character Choices.",
        "Practicó conectar las decisiones de un personaje con sus rasgos usando evidencia en Decisiones de los personajes.",
      ],
      revised: [
        "Strengthened a book-club explanation by naming what the character gave up to help a friend.",
        "Fortaleció una explicación de lectura nombrando a qué renunció el personaje para ayudar.",
      ],
      languageMove: [
        "Explaining character traits with '___ is ___ because in the story he/she ___.'",
        "Explicar rasgos de personajes con «___ is ___ because in the story he/she ___».",
      ],
      question: [
        "Why do you think the crowd cheered even though Mateo didn't finish in first place alone?",
        "¿Por qué crees que el público aplaudió aunque Mateo no llegó solo en primer lugar?",
      ],
      offScreen: [
        "After reading a chapter or picture book tonight, pick one character and say: '___ is ___ because they ___.'",
        "Después de leer hoy, elijan un personaje y digan: «___ es ___ porque ___».",
      ],
    },
  },

  // ── 10. Weather Report (Listening + Speaking · ELD-LA.2-3 · Inform) ────────
  {
    schema: CURIOSITY_SCHEMA,
    id: "g2-weather-report",
    band: "2-3",
    grades: ["2"],
    experienceMode: "discovery-adventure",
    topicTags: ["weather", "forecast", "broadcast", "organizing"],
    title: ["Weather Report", "Reporte del clima"],
    topicTitle: ["Weather Report", "Reporte del clima"],
    tagline: [
      "Listen to a morning-to-evening weather forecast, organize the changing conditions, and deliver a clear TV weather report.",
      "Escucha un pronóstico de la mañana a la noche, organiza los cambios del clima y presenta un reporte claro.",
    ],
    curiosityChip: ["How will today's weather change from morning to evening?", "¿Cómo cambiará el clima de hoy de la mañana a la tarde?"],
    audience: ["Viewers watching our classroom news show", "Espectadores de nuestro noticiero escolar"],
    languageMove: [
      "Organize an informational report across time using 'In the morning ___, by afternoon ___, and tonight ___'",
      "Organizar un reporte informativo en el tiempo usando «In the morning ___, by afternoon ___, and tonight ___»",
    ],
    keyUse: "Inform",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.sequence",
    priorSkillId: "listening.supporting-details",
    nextSkillId: "speaking.organization",
    skillRationale: [
      "Organizing changing weather details by time of day helps your audience plan ahead easily.",
      "Organizar los cambios del clima por momento del día ayuda a tu audiencia a planear con facilidad.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Forecast Notes", "Escuchar: Notas del pronóstico"], href: "Listening" },
      next: { label: ["Speaking: News Broadcast", "Hablar: Noticiero"], href: "speak" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-LA",
      keyLanguageUse: "Inform",
      interpretiveId: "ELD-LA.2-3.Inform.Interpretive",
      expressiveId: "ELD-LA.2-3.Inform.Expressive",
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
    promptId: "cur-g2-weather-report-v1",
    stateIds: [
      "g2-wr-start",
      "g2-wr-clues",
      "g2-wr-organized",
      "g2-wr-broadcast",
    ],
    scaffoldIds: [
      "g2-wr-audio",
      "g2-wr-frames",
      "g2-wr-word-bank",
      "g2-wr-es-bridge",
    ],
    textAlternative: [
      "Audio weather forecast with transcript, morning/afternoon/evening board, and broadcast frames.",
      "Pronóstico en audio con texto, tablero de mañana/tarde/noche y marcos de noticiero.",
    ],
    transferTaskId: "cur-g2-weather-report-transfer-v1",
    audienceStates: {
      start: [
        "News Studio: Going live in 3, 2, 1! Help us organize today's forecast!",
        "Estudio de noticias: ¡Al aire en 3, 2, 1! ¡Ayúdanos a organizar el pronóstico!",
      ],
      clues: [
        "News Studio: Sunny morning, windy afternoon, rainy evening — got it!",
        "Estudio de noticias: ¡Mañana soleada, tarde ventosa, noche lluviosa — listo!",
      ],
      decide: [
        "News Studio: Smart advice! Families should pack raincoats for the evening game!",
        "Estudio de noticias: ¡Buen consejo! ¡Las familias deben llevar impermeables para la noche!",
      ],
      build: [
        "News Studio: Morning, Afternoon, and Evening graphics are in order!",
        "Estudio de noticias: ¡Los gráficos de Mañana, Tarde y Noche están en orden!",
      ],
      explain: [
        "News Studio: Cut! That was a super clear weather broadcast!",
        "Estudio de noticias: ¡Corte! ¡Ese fue un reporte del clima clarísimo!",
      ],
    },
    source: {
      kind: "story-scene",
      sceneArt: "weather-report",
      heading: ["Saturday Weather Forecast Desk", "Mesa de pronóstico del sábado"],
      intro: [
        "Listen to the meteorologist's notes and tap Morning, Afternoon, and Evening on the weather map.",
        "Escucha las notas del meteorólogo y toca Mañana, Tarde y Noche en el mapa del clima.",
      ],
      audioScript:
        "Here is Saturday's forecast! In the morning, skies will be bright and sunny at 68 degrees — great for riding bikes. By afternoon, cool gusts of wind will blow in and gray clouds will gather. Tonight, steady rain showers will fall, and temperatures will drop to 54 degrees.",
      clues: [
        {
          id: "g2-wr-c1",
          label: "Morning (68°F)",
          detail: "Bright and sunny at 68 degrees — calm weather for outdoor play.",
          kind: "morning",
        },
        {
          id: "g2-wr-c2",
          label: "Afternoon (Windy)",
          detail: "Cool gusts of wind blow in and gray clouds gather overhead.",
          kind: "afternoon",
        },
        {
          id: "g2-wr-c3",
          label: "Evening (54°F Rain)",
          detail: "Steady rain showers arrive and temperature cools down to 54 degrees.",
          kind: "evening",
        },
      ],
    },
    decide: {
      prompt: [
        "A family is planning to walk to an evening soccer game at 6:00 PM. What advice fits the forecast?",
        "Una familia planea caminar a un partido de fútbol a las 6:00 PM. ¿Qué consejo encaja con el pronóstico?",
      ],
      options: [
        { id: "opt-raincoat", text: "Bring raincoats and a warm layer because steady rain and cooler air (54°F) arrive tonight." },
        { id: "opt-shorts", text: "Wear only shorts and sunglasses because it will stay sunny all night." },
        { id: "opt-snow", text: "Bring snow boots for a blizzard." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-raincoat"],
        misconceptions: {
          "opt-shorts": {
            thinking: [
              "Sunny 68°F is in the MORNING, not in the evening! Check the Evening clue.",
              "El sol a 68°F es en la MAÑANA, ¡no en la noche! Revisa la pista de la Noche.",
            ],
          },
          "opt-snow": {
            thinking: [
              "54 degrees is cool rain, not freezing snow.",
              "54 grados es lluvia fresca, no nieve helada.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Tap the Evening clue. What happens to the sky and temperature tonight?",
          "Toca la pista de la Noche. ¿Qué pasa con el cielo y la temperatura esta noche?",
        ],
        hint: [
          "Steady rain showers and 54 degrees mean raincoats and warm layers.",
          "Lluvia constante y 54 grados significan impermeables y ropa abrigada.",
        ],
        scaffold: [
          "Morning = sunny. Afternoon = windy clouds. Evening = 54°F rain -> bring raincoats!",
          "Mañana = sol. Tarde = viento y nubes. Noche = lluvia 54°F -> ¡llevar impermeables!",
        ],
        workedContrast: [
          "Morning advice fits sunny play; evening advice must match the incoming rain.",
          "El consejo de la mañana es para sol; el de la noche debe corresponder a la lluvia.",
        ],
      },
    },
    build: {
      prompt: [
        "Place each forecast card into Morning, Afternoon, or Evening!",
        "¡Coloca cada tarjeta del pronóstico en Mañana, Tarde o Noche!",
      ],
      slots: [
        { id: "morning", label: ["Morning", "Mañana"] },
        { id: "afternoon", label: ["Afternoon", "Tarde"] },
        { id: "evening", label: ["Evening", "Noche"] },
      ],
      items: [
        { id: "g2-wr-b1", text: "Bright and sunny at 68°F" },
        { id: "g2-wr-b2", text: "Cool wind gusts and gray clouds" },
        { id: "g2-wr-b3", text: "Steady rain showers at 54°F" },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "g2-wr-b1": ["morning"],
          "g2-wr-b2": ["afternoon"],
          "g2-wr-b3": ["evening"],
        },
      },
      coach: {
        noticePrompt: [
          "Match the three sky changes in time order: sun -> wind & clouds -> rain.",
          "Une los tres cambios en orden: sol -> viento y nubes -> lluvia.",
        ],
        hint: [
          "Sunny -> Morning, Windy clouds -> Afternoon, Rain -> Evening.",
          "Soleado -> Mañana, Nubes con viento -> Tarde, Lluvia -> Noche.",
        ],
        scaffold: [
          "Morning: 68°F sun. Afternoon: wind + clouds. Evening: 54°F rain.",
          "Mañana: sol 68°F. Tarde: viento + nubes. Noche: lluvia 54°F.",
        ],
        workedContrast: [
          "Wind and clouds gather in the afternoon BEFORE the evening rain begins.",
          "El viento y las nubes llegan en la tarde ANTES de que empiece la lluvia nocturna.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Deliver your live TV weather report! Tell viewers what to expect in the morning, afternoon, and evening, plus one helpful tip.",
        "¡Presenta tu reporte del clima en vivo! Di a los espectadores qué esperar en la mañana, tarde y noche, más un consejo útil.",
      ],
      connectors: ["in the morning", "by afternoon", "tonight", "so"],
      evidenceTerms: ["sunny", "68", "wind", "clouds", "rain", "54", "raincoat", "umbrella"],
      checklist: [
        ["I organized my report across Morning, Afternoon, and Evening.", "Organicé mi reporte en Mañana, Tarde y Noche."],
        ["I included weather details or temperatures from the forecast.", "Incluí detalles del clima o temperaturas del pronóstico."],
        ["I gave viewers one helpful planning tip using 'so'.", "Di a los espectadores un consejo útil usando «so»."],
      ],
      scaffolds: {
        frames: [
          "In the morning, it will be ___. By afternoon, ___. Tonight, ___, so bring ___.",
          "Good morning! Today's weather changes from ___ to ___.",
        ],
        framesEs: [
          "En la mañana estará ___. Por la tarde, ___. Esta noche, ___, así que lleven ___.",
          "¡Buenos días! El clima de hoy cambia de ___ a ___.",
        ],
        wordBank: ["In the morning", "By afternoon", "Tonight", "sunny", "68 degrees", "windy", "gray clouds", "rain", "54 degrees", "raincoat"],
      },
    },
    revise: {
      prompt: [
        "Practice your broadcast one more time! Add a temperature number (68°F or 54°F) to sound like a real meteorologist.",
        "¡Practica tu reporte una vez más! Agrega una temperatura (68°F o 54°F) para sonar como un meteorólogo real.",
      ],
    },
    transfer: {
      id: "cur-g2-weather-report-transfer-v1",
      title: ["Sunday Picnic Timing", "Horario del pícnic del domingo"],
      passage:
        "Sunday's forecast: Cool and foggy at 8:00 AM, warm and sunny at 1:00 PM, and strong thunderstorms at 6:00 PM.",
      prompt: [
        "When is the BEST time for an outdoor family picnic on Sunday?",
        "¿Cuándo es el MEJOR momento para un pícnic familiar al aire libre el domingo?",
      ],
      options: [
        { id: "tr-g2-wr-a", text: "1:00 PM, because it is warm and sunny." },
        { id: "tr-g2-wr-b", text: "6:00 PM, because strong thunderstorms are great for picnics." },
        { id: "tr-g2-wr-c", text: "8:00 AM, because it is the warmest part of the day." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g2-wr-a"],
        misconceptions: {
          "tr-g2-wr-b": {
            thinking: [
              "Thunderstorms are unsafe outdoors! Look for warm, sunny weather.",
              "¡Las tormentas eléctricas no son seguras afuera! Busca clima cálido y soleado.",
            ],
          },
          "tr-g2-wr-c": {
            thinking: [
              "8:00 AM is cool and foggy, while 1:00 PM is warm and sunny.",
              "Las 8:00 AM son frescas y con niebla, mientras la 1:00 PM es cálida y soleada.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Compare all three times on Sunday: 8:00 AM, 1:00 PM, and 6:00 PM.",
          "Compara los tres horarios del domingo: 8:00 AM, 1:00 PM y 6:00 PM.",
        ],
        hint: [
          "1:00 PM is warm and sunny — safest and nicest for a picnic.",
          "La 1:00 PM es cálida y soleada — lo más seguro y agradable para un pícnic.",
        ],
        scaffold: [
          "8 AM = foggy. 1 PM = warm & sunny (best!). 6 PM = thunderstorms (stay inside).",
          "8 AM = niebla. 1 PM = sol cálido (¡mejor!). 6 PM = tormentas (quedarse adentro).",
        ],
        workedContrast: [
          "Reading the time-of-day forecast lets you pick the safest window for outdoor plans.",
          "Leer el pronóstico por hora te permite elegir el momento más seguro para planes afuera.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced organizing a changing weather forecast across Morning, Afternoon, and Evening in Weather Report.",
        "Practicó organizar un pronóstico cambiante en Mañana, Tarde y Noche en Reporte del clima.",
      ],
      revised: [
        "Added exact temperatures and a planning tip to make the weather broadcast more informative.",
        "Agregó temperaturas exactas y un consejo práctico para hacer el reporte más informativo.",
      ],
      languageMove: [
        "Organizing information over time with 'In the morning ___, By afternoon ___, Tonight ___.'",
        "Organizar información en el tiempo con «In the morning ___, By afternoon ___, Tonight ___».",
      ],
      question: [
        "Why is it helpful to know how the weather will change later in the day, not just right now?",
        "¿Por qué es útil saber cómo cambiará el clima más tarde y no solo ahora mismo?",
      ],
      offScreen: [
        "Check tomorrow's weather forecast together and let your child give a 20-second TV weather report for the family.",
        "Revisen juntos el pronóstico de mañana y deja que tu hijo dé un reporte del clima de 20 segundos para la familia.",
      ],
    },
  },
]);
