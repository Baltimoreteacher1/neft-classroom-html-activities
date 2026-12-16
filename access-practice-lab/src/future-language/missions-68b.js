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
      en: "A storm turns off the power in your building. Tell the story with 'I' in three scenes. Start with what you hear and feel. Then show one moment that changes how you see the night.",
      es: "Una tormenta deja tu edificio sin luz. Cuenta la historia con 'I' en tres escenas. Empieza con lo que oyes y sientes. Luego muestra un momento que cambia cómo ves la noche.",
    },
    purpose: {
      en: "Tell a story with 'I'. Show one moment that changes what the person telling the story thinks or does.",
      es: "Cuenta una historia con 'I'. Muestra un momento que cambia lo que piensa o hace quien la cuenta.",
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
      en: "Try this: Tell the story with 'I'. Show the moment things change. Start that sentence with When, Until or After.",
      es: "Prueba esto: Cuenta la historia con 'I'. Muestra el momento en que algo cambia. Empieza esa oración con When, Until o After.",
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
      tier2: { en: "Write three things: two details you hear, smell or feel, one sentence with When, Until or After and the moment that changes what 'I' think or do.", es: "Escribe tres cosas: dos detalles que oyes, hueles o sientes, una oración con When, Until o After y el momento que cambia lo que 'I' piensa o hace." },
      tier3: { en: "Write all three scenes. Then make them better. Keep using 'I', and make the big change clear.", es: "Escribe las tres escenas. Luego mejóralas. Sigue usando 'I' y haz claro el gran cambio." },
    },
    rubric: {
      contentConcepts: [
        { id: "voice-detail", label: { en: "Told with 'I', with details you hear or feel", es: "Contada con 'I', con detalles que oyes o sientes" }, keywords: ["heard", "smell", "smelled", "felt", "dark", "silence", "flashlight", "candle", "stairs", "stairwell", "thunder"], hint: { en: "Tell what 'I' hear, smell or feel in the dark.", es: "Di qué oye, huele o siente 'I' en la oscuridad." } },
        { id: "turning-point", label: { en: "The moment things change", es: "El momento en que algo cambia" }, keywords: ["knocked", "suddenly", "realized", "understood", "until", "decided", "changed", "neighbor", "door", "opened"], hint: { en: "In Scene 2 or 3, show the moment that changes what 'I' think or do.", es: "En la escena 2 o 3, muestra el momento que cambia lo que 'I' piensa o hace." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "time-clauses", label: { en: "Time words (when / until / after)", es: "Palabras de tiempo (when / until / after)" }, markers: ["when", "until", "after", "before", "as soon as", "while"], modelCue: { en: "Show the moment things change. Start one sentence with 'When', 'Until' or 'After'.", es: "Muestra el momento en que algo cambia. Empieza una oración con 'When', 'Until' o 'After'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New sentence: Tell this with 'I': 'The girl waited alone. Then her brother called.' Use When, Until or After to show the moment things change.",
        es: "Nueva oración: Cuenta esto con 'I': 'The girl waited alone. Then her brother called.' Usa When, Until o After para mostrar el momento en que algo cambia.",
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
      en: "Dani falls asleep on the city bus and wakes up far from home. Write three scenes. Tell only what Dani thinks. Show the moment when she is afraid but makes a plan.",
      es: "Dani se duerme en el autobús y despierta lejos de casa. Escribe tres escenas. Cuenta solo lo que piensa Dani. Muestra el momento en que tiene miedo pero hace un plan.",
    },
    purpose: {
      en: "Tell the story through one character's thoughts. Show the moment when she chooses what to do.",
      es: "Cuenta la historia con los pensamientos de un personaje. Muestra el momento en que ella elige qué hacer.",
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
      en: "Try this: Tell only what ONE character thinks. Use ALTHOUGH or EVEN THOUGH to show that she is afraid and brave in the same sentence.",
      es: "Prueba esto: Cuenta solo lo que piensa UN personaje. Usa ALTHOUGH o EVEN THOUGH para mostrar que tiene miedo y es valiente en la misma oración.",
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
      tier2: { en: "Write three things: one thought Dani has, one sentence with 'although' or 'even though' and what she does to fix the problem.", es: "Escribe tres cosas: un pensamiento de Dani, una oración con 'although' o 'even though' y qué hace para resolver el problema." },
      tier3: { en: "Write all three scenes. Then make them better. Tell only Dani's thoughts, and make the big change a choice she makes.", es: "Escribe las tres escenas. Luego mejóralas. Cuenta solo los pensamientos de Dani y haz que el gran cambio sea una decisión suya." },
    },
    rubric: {
      contentConcepts: [
        { id: "inner-thought", label: { en: "What Dani thinks", es: "Lo que piensa Dani" }, keywords: ["thought", "wondered", "worried", "afraid", "nervous", "panic", "doubt", "unsure", "hesitated", "scared"], hint: { en: "Tell what Dani thinks or fears. Leave out what other people think.", es: "Di qué piensa o teme Dani. No cuentes lo que piensan otras personas." } },
        { id: "turning-choice", label: { en: "The moment Dani chooses to act", es: "El momento en que Dani decide actuar" }, keywords: ["decided", "asked", "realized", "courage", "brave", "helped", "driver", "map", "call", "calm", "plan"], hint: { en: "In Scene 2 or 3, show the choice Dani makes to start fixing the problem.", es: "En la escena 2 o 3, muestra la decisión de Dani para empezar a resolver el problema." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "concession", label: { en: "A sentence with although or even though", es: "Una oración con although o even though" }, markers: ["although", "even though", "while", "though", "despite", "yet"], modelCue: { en: "Put fear and action in one sentence. Use 'Although' or 'Even though'.", es: "Pon el miedo y la acción en una oración. Usa 'Although' o 'Even though'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New sentence: Read this: 'Dani stood at the stop. A stranger walked up to her.' Add one thought Dani has. Use 'although'.",
        es: "Nueva oración: Lee esto: 'Dani stood at the stop. A stranger walked up to her.' Agrega un pensamiento de Dani. Usa 'although'.",
      },
      expectedKeywords: ["although", "dani", "thought", "wondered", "stranger", "nervous", "safe"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards + TWR" },
  },
];
