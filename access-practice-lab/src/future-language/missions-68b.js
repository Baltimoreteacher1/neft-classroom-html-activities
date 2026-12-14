// Future Language Lab — Grades 6–8 Language Director Studio, set B (two more Narrate missions).
// Story craft: a point of view, a turning point, and sentence craft that carries both.

export const MISSIONS_68B = [
  {
    id: "d68b-blackout-night",
    version: "1.0.0",
    system: "director",
    gradeBand: "6-8",
    widaCluster: "Grades 6–8",
    widaStandard: "ELD-LA.6-8.Narrate.Expressive",
    keyLanguageUse: "Narrate",
    languageExpectation: "Narrate a first-person story with sensory detail and a clear turning point, using time clauses to show the shift.",
    title: { en: "The Night the Power Went Out", es: "La Noche en que Se Fue la Luz" },
    intro: {
      en: "A storm knocks out the power in your building. Direct three scenes told in the first person: set the mood with what you hear and feel, then build to one moment that changes how the narrator sees the night.",
      es: "Una tormenta deja sin luz tu edificio. Dirige tres escenas contadas en primera persona: crea el ambiente con lo que oyes y sientes, y llega a un momento que cambia cómo el narrador ve la noche.",
    },
    purpose: {
      en: "Direct a first-person story whose turning point changes what the narrator believes or decides.",
      es: "Dirige un cuento en primera persona cuyo punto de giro cambia lo que el narrador cree o decide.",
    },
    contentObjective: {
      en: "Show a turning point: the moment a character's understanding or choice changes the direction of the story.",
      es: "Mostrar un punto de giro: el momento en que el entendimiento o la decisión de un personaje cambia el rumbo del cuento.",
    },
    languageObjective: {
      en: "Use time clauses (when, until, after, before) and sensory details to sequence the story and mark the turning point.",
      es: "Usar cláusulas de tiempo (when, until, after, before) y detalles sensoriales para ordenar el cuento y marcar el punto de giro.",
    },
    settings: ["Apartment Stairwell", "Rooftop at Night", "Corner Store"],
    moods: ["stormy", "sunset", "bright"],
    twrFocus: {
      en: "TWR Strategy: Tell it in FIRST PERSON ('I') and mark the TURNING POINT with a time clause: When / Until / After.",
      es: "Estrategia TWR: Cuéntalo en PRIMERA PERSONA ('I') y marca el PUNTO DE GIRO con una cláusula de tiempo: When / Until / After.",
    },
    starterBeats: [
      "When the lights cut out, I stood frozen on the stairs and listened to...",
      "Until Mrs. Alvarez knocked on my door, I had assumed that...",
      "After that night, I understood that...",
    ],
    vocabulary: [
      { word: "turning point", aliases: ["suddenly", "changed", "realized", "shift", "decided"], def: { en: "The moment in a story when something changes the direction of events or a character's choice.", es: "El momento de un cuento en que algo cambia el rumbo de los hechos o la decisión de un personaje." }, example: { en: "The turning point came when a knock broke the silence.", es: "El punto de giro llegó cuando un golpe rompió el silencio." }, cognate: "punto de giro" },
      { word: "narrator", aliases: ["first person", "my", "voice", "teller"], def: { en: "The voice that tells the story. In first person, the narrator says 'I'.", es: "La voz que cuenta el cuento. En primera persona, el narrador dice 'yo'." }, example: { en: "The narrator admitted he had been afraid of the dark.", es: "El narrador admitió que le había dado miedo la oscuridad." }, cognate: "narrador" },
      { word: "sensory detail", aliases: ["heard", "smell", "smelled", "felt", "silence", "dark"], def: { en: "A detail that shows what a character sees, hears, smells, tastes, or feels.", es: "Un detalle que muestra lo que un personaje ve, oye, huele, saborea o siente." }, example: { en: "The stairwell smelled like candle wax and wet coats.", es: "La escalera olía a cera de vela y abrigos mojados." }, cognate: "detalle sensorial" },
    ],
    scaffolds: {
      tier1: { en: "When ___, I felt ___. Until ___, I had thought ___. After ___, I ___.", es: "Cuando ___, sentí ___. Hasta que ___, yo había pensado ___. Después de ___, yo ___." },
      tier2: { en: "Include: two sensory details, one time clause, and a turning point that changes what 'I' believe or do.", es: "Incluye: dos detalles sensoriales, una cláusula de tiempo y un punto de giro que cambie lo que 'yo' creo o hago." },
      tier3: { en: "Direct and revise all three beats so the turning point is clear and the narrator's voice stays consistent.", es: "Dirige y revisa las tres escenas para que el punto de giro sea claro y la voz del narrador sea constante." },
    },
    rubric: {
      contentConcepts: [
        { id: "voice-detail", label: { en: "First-person voice with sensory detail", es: "Voz en primera persona con detalles sensoriales" }, keywords: ["heard", "smell", "smelled", "felt", "dark", "silence", "flashlight", "candle", "stairs", "stairwell", "thunder"], hint: { en: "Add what the narrator hears, smells, or feels in the dark.", es: "Agrega lo que el narrador oye, huele o siente en la oscuridad." } },
        { id: "turning-point", label: { en: "A turning point that changes the narrator", es: "Un punto de giro que cambia al narrador" }, keywords: ["knocked", "suddenly", "realized", "understood", "until", "decided", "changed", "neighbor", "door", "opened"], hint: { en: "Show the moment in Beat 2 or 3 that changes what the narrator thinks or does.", es: "Muestra el momento de la escena 2 o 3 que cambia lo que el narrador piensa o hace." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "time-clauses", label: { en: "Time clauses to mark the shift", es: "Cláusulas de tiempo para marcar el cambio" }, markers: ["when", "until", "after", "before", "as soon as", "while"], modelCue: { en: "Start one sentence with 'When', 'Until', or 'After' to show the moment things change.", es: "Empieza una oración con 'When', 'Until' o 'After' para mostrar el momento del cambio." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: Rewrite in first person and add a time clause to show a turning point: 'The girl waited alone. Then her brother called.'",
        es: "Nuevo escenario: Reescribe en primera persona y agrega una cláusula de tiempo para mostrar un punto de giro: 'The girl waited alone. Then her brother called.'",
      },
      expectedKeywords: ["when", "until", "waited", "called", "brother", "my"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards + TWR" },
  },

  {
    id: "d68b-wrong-stop",
    version: "1.0.0",
    system: "director",
    gradeBand: "6-8",
    widaCluster: "Grades 6–8",
    widaStandard: "ELD-LA.6-8.Narrate.Expressive",
    keyLanguageUse: "Narrate",
    languageExpectation: "Narrate a third-person limited story that reveals one character's inner thoughts and uses a concession clause at the turning point.",
    title: { en: "The Wrong Stop", es: "La Parada Equivocada" },
    intro: {
      en: "Dani falls asleep on the city bus and wakes up far from home. Direct three scenes that stay inside Dani's thoughts, and use a concession clause to show the moment fear turns into a plan.",
      es: "Dani se duerme en el autobús y despierta lejos de casa. Dirige tres escenas que se quedan dentro de los pensamientos de Dani y usa una cláusula de concesión para mostrar el momento en que el miedo se convierte en un plan.",
    },
    purpose: {
      en: "Direct a story told close to one character's thoughts, with a turning point where she chooses to act.",
      es: "Dirige un cuento narrado muy cerca de los pensamientos de un solo personaje, con un punto de giro donde ella decide actuar.",
    },
    contentObjective: {
      en: "Use a limited point of view to show what one character thinks and feels, and build to a decision at the turning point.",
      es: "Usar un punto de vista limitado para mostrar lo que piensa y siente un personaje, y llegar a una decisión en el punto de giro.",
    },
    languageObjective: {
      en: "Use concession clauses (although, even though) and thought verbs (wondered, worried, decided) to show a character's inner conflict.",
      es: "Usar cláusulas de concesión (although, even though) y verbos de pensamiento (wondered, worried, decided) para mostrar el conflicto interno de un personaje.",
    },
    settings: ["City Bus", "Unfamiliar Bus Stop", "Night Market"],
    moods: ["sunset", "stormy", "bright"],
    twrFocus: {
      en: "TWR Strategy: Stay close to ONE character's thoughts, and use ALTHOUGH or EVEN THOUGH to show fear and courage in the same sentence.",
      es: "Estrategia TWR: Mantente cerca de los pensamientos de UN personaje y usa ALTHOUGH o EVEN THOUGH para mostrar miedo y valentía en la misma oración.",
    },
    starterBeats: [
      "Dani checked her phone twice, but the bus kept passing streets she did not know.",
      "Although her stomach tightened, she...",
      "By the time she stepped off the bus, she understood that...",
    ],
    vocabulary: [
      { word: "point of view", aliases: ["thought", "wondered", "inside", "limited", "perspective"], def: { en: "Who tells the story and what they can know. In third-person limited, we only know one character's thoughts.", es: "Quién cuenta el cuento y lo que puede saber. En tercera persona limitada, solo conocemos los pensamientos de un personaje." }, example: { en: "Dani wondered whether anyone would notice she was missing.", es: "Dani se preguntó si alguien notaría que no estaba." }, cognate: "punto de vista" },
      { word: "hesitate", aliases: ["paused", "doubt", "unsure", "worried", "afraid", "nervous"], def: { en: "To pause because you are unsure or afraid.", es: "Detenerse porque no estás segura o tienes miedo." }, example: { en: "She hesitated at the door, unsure who to ask.", es: "Dudó en la puerta, sin saber a quién preguntar." }, cognate: "dudar" },
      { word: "resolve", aliases: ["decided", "determined", "courage", "brave", "plan"], def: { en: "A firm decision to act, even when you are afraid.", es: "Una decisión firme de actuar, aun con miedo." }, example: { en: "With new resolve, she walked up to the driver and asked for help.", es: "Con nueva determinación, se acercó al conductor y pidió ayuda." }, cognate: "determinación" },
    ],
    scaffolds: {
      tier1: { en: "Dani wondered ___. Although she felt ___, she decided to ___. By the end, she knew ___.", es: "Dani se preguntó ___. Aunque sentía ___, decidió ___. Al final, supo ___." },
      tier2: { en: "Include: one inner thought, one 'although' or 'even though' clause, and the action that solves her problem.", es: "Incluye: un pensamiento interno, una cláusula con 'although' o 'even though' y la acción que resuelve su problema." },
      tier3: { en: "Direct and revise all three beats so we only know Dani's thoughts and the turning point is a choice she makes.", es: "Dirige y revisa las tres escenas para que solo conozcamos los pensamientos de Dani y el punto de giro sea una decisión suya." },
    },
    rubric: {
      contentConcepts: [
        { id: "inner-thought", label: { en: "Dani's inner thoughts", es: "Los pensamientos internos de Dani" }, keywords: ["thought", "wondered", "worried", "afraid", "nervous", "panic", "doubt", "unsure", "hesitated", "scared"], hint: { en: "Show what Dani thinks or fears, not what other people think.", es: "Muestra lo que Dani piensa o teme, no lo que piensan los demás." } },
        { id: "turning-choice", label: { en: "A turning point where she acts", es: "Un punto de giro donde ella actúa" }, keywords: ["decided", "asked", "realized", "courage", "brave", "helped", "driver", "map", "call", "calm", "plan"], hint: { en: "Show the choice Dani makes in Beat 2 or 3 that starts to fix the problem.", es: "Muestra la decisión que toma Dani en la escena 2 o 3 y que empieza a resolver el problema." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "concession", label: { en: "Concession clause (although / even though)", es: "Cláusula de concesión (although / even though)" }, markers: ["although", "even though", "while", "though", "despite", "yet"], modelCue: { en: "Use 'Although' or 'Even though' to put fear and action in one sentence.", es: "Usa 'Although' o 'Even though' para poner el miedo y la acción en una oración." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: Add one inner thought using 'although' to this plain sentence: 'Dani stood at the stop. A stranger walked up to her.'",
        es: "Nuevo escenario: Agrega un pensamiento interno usando 'although' a esta oración: 'Dani stood at the stop. A stranger walked up to her.'",
      },
      expectedKeywords: ["although", "dani", "thought", "wondered", "stranger", "nervous", "safe"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards + TWR" },
  },
];
