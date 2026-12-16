// ACCESS Learning Journey: the route registry and the rule tables behind src/journey/resources.js.
// Pure data, no DOM, no storage. Every `path` here is a route the lab already answers (src/main.js parseRoute);
// tools/access-journey-resources.test.mjs checks that. Objectives are copied or shortened from the route's own page
// text (the view's lead line or the nav label), never invented.
// `steps` = the Journey steps the route supports (the RECOMMENDED mapping), `klus` = Key Language Uses the route
// serves (empty = all four), `supports` = what the route renders when the learner asks for help, `verifies` =
// how the route relates to independent verification (the Journey's `show` step is the only place a mission is
// marked as shown independently; everything here is practice around it).

/** @typedef {[string, string]} T */

export const STEP_ORDER = ["discover", "understand", "build", "communicate", "improve", "show"];
export const KLUS = ["Narrate", "Inform", "Explain", "Argue"];

/**
 * Language feature -> words in a skill or title that signal it. Used only to rank an activity for a mission
 * (the mission lists its `features`). Heuristic and visible: the activity bank has no strand tag in the index.
 */
export const FEATURE_PATTERNS = {
  sequence: /sequenc|in order|time order|first|next|retell|recount/,
  description: /describ|picture|observ|detail/,
  cohesion: /connect|transition|link|signal|because|combine/,
  reference: /pronoun|refer|\bit\b|they/,
  perspective: /point of view|perspective|opinion|feeling|character/,
  classification: /sort|classif|categor|defin|kind of/,
  comparison: /compar|contrast|alike|differen/,
  "main-idea": /main idea|central idea|summar|topic/,
  process: /step|process|procedure|direction|how /,
  "cause-effect": /cause|effect|because|reason|why /,
  evidence: /evidence|support|fact|source|cite/,
  clarification: /clarif|ask for|question|repeat/,
  claim: /claim|argu|persua|position|opinion/,
  counterclaim: /counter|other view|disagree|however/,
  revision: /revis|improve|edit|fix|correct|strengthen/,
};

const R = (id, path, kind, domain, klus, steps, label, objective, supports, verifies) => ({
  id,
  path,
  kind,
  domain,
  klus,
  steps,
  label,
  objective,
  supports,
  verifies,
});

const SUP_STUDIO = "Support levels A/B/C; help panels are opt-in";
const SUP_NONE = "No scaffolds to add: the page is the tool";

/** Student studios, rooms, games and utilities (hub pages; individual tasks are reached from them or by id). */
export const ROUTES = [
  R(
    "exhibition",
    "exhibition",
    "studio",
    "All",
    ["Explain", "Inform", "Argue"],
    ["discover"],
    ["Language World: Science Exhibition", "Mundo del lenguaje: Feria de ciencias"],
    [
      "One science story and four tasks. Then try a new task on your own.",
      "Una historia de ciencias y cuatro tareas. Luego prueba una tarea nueva por tu cuenta.",
    ],
    "Help per step; levels A/B/C; every help closed at level C",
    "Ends with an independent attempt",
  ),
  R(
    "worlds",
    "worlds",
    "studio",
    "All",
    [],
    ["discover"],
    ["Language Worlds", "Mundos lingüísticos"],
    [
      "Do missions in each world. Then try a new one on your own.",
      "Haz misiones en cada mundo. Luego prueba una nueva por tu cuenta.",
    ],
    SUP_STUDIO,
    "Independent transfer inside each world",
  ),
  R(
    "reality",
    "reality",
    "studio",
    "All",
    [],
    ["discover"],
    ["Language Reality Engine", "Motor de Realidad Lingüística"],
    [
      "Be part of a story. Say and write what you need.",
      "Sé parte de una historia. Di y escribe lo que necesitas.",
    ],
    SUP_STUDIO,
    "Practice only",
  ),
  R(
    "stories",
    "stories",
    "studio",
    "All",
    [],
    ["discover"],
    ["Neighborhood Notes stories", "Historias del cuaderno del vecindario"],
    [
      "Read short stories. Learn new words.",
      "Lee cuentos cortos. Aprende palabras nuevas.",
    ],
    SUP_STUDIO,
    "Practice only",
  ),
  R(
    "reading-room",
    "reading-room",
    "studio",
    "Reading",
    [],
    ["discover", "understand"],
    ["Reading Room", "Sala de lectura"],
    [
      "Read together. Learn school words. Keep a list of what you read.",
      "Lean juntos. Aprendan palabras de la escuela. Hagan una lista de lo que leen.",
    ],
    "Read-aloud, word help; all optional",
    "Practice only",
  ),
  R(
    "ladder",
    "ladder",
    "studio",
    "Reading",
    [],
    ["understand"],
    ["Reading Ladder", "Escalera de lectura"],
    [
      "Read one short text. Answer three questions. Then climb to the next text.",
      "Lee un texto corto. Responde tres preguntas. Luego sube al siguiente texto.",
    ],
    SUP_STUDIO,
    "Practice steps on this device, not a level",
  ),
  R(
    "construction",
    "construction",
    "studio",
    "Writing",
    [],
    ["build"],
    ["Construction Lab", "Laboratorio de construcción"],
    [
      "Move words, make sentences longer and join ideas. Make them sound right for school.",
      "Mueve palabras, alarga oraciones y une ideas. Haz que suenen bien para la escuela.",
    ],
    SUP_STUDIO,
    "Practice only",
  ),
  R(
    "vocabulary",
    "vocabulary",
    "studio",
    "All",
    [],
    ["build"],
    ["Word Builder", "Constructor de palabras"],
    [
      "Build and use school words from your activities.",
      "Arma y usa palabras de la escuela de tus actividades.",
    ],
    SUP_STUDIO,
    "Practice only",
  ),
  R(
    "flashcards",
    "flashcards",
    "studio",
    "All",
    [],
    ["build"],
    ["Word cards and partner talk", "Tarjetas de palabras y conversación en pareja"],
    [
      "Practice words with cards. Then use them with a partner.",
      "Practica palabras con tarjetas. Luego úsalas con un compañero.",
    ],
    SUP_STUDIO,
    "Practice only",
  ),
  R(
    "detective",
    "detective",
    "studio",
    "Writing",
    [],
    ["build", "improve"],
    ["Error Detective", "Detective de errores"],
    [
      "Read a short case. Find the mistake. Then fix it.",
      "Lee un caso corto. Encuentra el error. Luego corrígelo.",
    ],
    "Hints and a peek are opt-in and recorded as help",
    "Practice only",
  ),
  R(
    "evidence",
    "evidence",
    "studio",
    "Writing",
    ["Explain", "Argue"],
    ["improve"],
    ["Evidence Studio", "Estudio de evidencia"],
    [
      "Find facts in a text. Use them in your answer.",
      "Busca datos en un texto. Úsalos en tu respuesta.",
    ],
    SUP_STUDIO,
    "Practice only",
  ),
  R(
    "speak",
    "speak",
    "studio",
    "Speaking",
    [],
    ["communicate"],
    ["Speaking Studio", "Estudio de expresión oral"],
    [
      "Say your answer. Type what you said. Get feedback. Then check your own work.",
      "Di tu respuesta. Escribe lo que dijiste. Recibe comentarios. Luego revisa tu trabajo.",
    ],
    "Frames, word bank and model are opt-in; on my own shows none",
    "Independent attempts are recorded separately from supported ones",
  ),
  R(
    "write",
    "write",
    "studio",
    "Writing",
    [],
    ["communicate", "improve"],
    ["Writing Studio", "Estudio de escritura"],
    [
      "Plan your writing. Write it. Make it better. See what changed.",
      "Planea tu texto. Escríbelo. Mejóralo. Mira qué cambió.",
    ],
    "Frames, word bank and model are opt-in; on my own shows none",
    "Independent attempts are recorded separately from supported ones",
  ),
  R(
    "conversation",
    "conversation",
    "studio",
    "Speaking",
    ["Argue", "Explain"],
    ["communicate"],
    ["Conversation Simulator", "Simulador de conversación"],
    [
      "Practice talking in class. Say what you think. Ask questions. Give reasons.",
      "Practica cómo hablar en clase. Di lo que piensas. Haz preguntas. Da razones.",
    ],
    SUP_STUDIO,
    "Practice only",
  ),
  R(
    "games",
    "games",
    "game",
    "All",
    [],
    ["build", "improve"],
    ["Language Game Studio", "Estudio de juegos de lenguaje"],
    [
      "Play language games. In the last round, use your own words.",
      "Juega juegos de lenguaje. En la última ronda, usa tus propias palabras.",
    ],
    "Support mode chosen per session",
    "Transfer round in the learner's own words",
  ),
  R(
    "puzzles",
    "puzzles",
    "game",
    "All",
    [],
    ["build"],
    ["Puzzle Den", "Rincón de rompecabezas"],
    [
      "Solve word puzzles. Take your time.",
      "Resuelve rompecabezas de palabras. Tómate tu tiempo.",
    ],
    SUP_STUDIO,
    "Practice only",
  ),
  R(
    "missions",
    "missions",
    "studio",
    "All",
    ["Explain", "Argue"],
    ["show"],
    ["Academic missions", "Misiones académicas"],
    [
      "Listen, read and compare. Then write what you think should happen.",
      "Escucha, lee y compara. Luego escribe lo que crees que debe pasar.",
    ],
    "Supports are opt-in",
    "Ends with a written recommendation",
  ),
  R(
    "learn",
    "learn",
    "studio",
    "All",
    [],
    ["understand"],
    ["Interactive Learn Hub", "Centro interactivo de aprendizaje"],
    ["Learn a skill by trying it.", "Aprende una destreza practicándola."],
    SUP_STUDIO,
    "Practice only",
  ),
  R(
    "library",
    "library",
    "room",
    "All",
    [],
    ["understand", "build"],
    ["Find an activity", "Buscar una actividad"],
    [
      "Search and filter every activity by skill, level and status.",
      "Busca y filtra todas las actividades por destreza, nivel y estado.",
    ],
    SUP_NONE,
    "Practice only",
  ),
  R(
    "tests",
    "tests",
    "test",
    "All",
    [],
    ["show"],
    ["Practice tests", "Pruebas de práctica"],
    [
      "Practice all four skills, or pick one. There are short sets too.",
      "Practica las cuatro destrezas o elige una. También hay conjuntos cortos.",
    ],
    "Guided mode shows supports; Independent Rehearsal shows none",
    "Independent Rehearsal is the on-your-own mode",
  ),
  R(
    "assess",
    "assess",
    "test",
    "All",
    [],
    ["show"],
    ["Assessment simulator", "Simulador de evaluación"],
    [
      "Read, listen, speak and write like on a test.",
      "Lee, escucha, habla y escribe como en una prueba.",
    ],
    "None: test-style conditions",
    "Independent by design",
  ),
  R(
    "diagnostic",
    "diagnostic",
    "test",
    "All",
    [],
    ["discover"],
    ["Skill check-in", "Chequeo de destrezas"],
    [
      "Do a few short tasks. Find a good place to start. This is not a test or a level.",
      "Haz unas tareas cortas. Encuentra un buen lugar para empezar. No es una prueba ni un nivel.",
    ],
    SUP_NONE,
    "Suggests practice only",
  ),
  R(
    "road",
    "road",
    "studio",
    "All",
    [],
    ["show"],
    ["Road to ACCESS", "Camino a ACCESS"],
    ["Practice a little each week, step by step.", "Practica un poco cada semana, paso a paso."],
    SUP_NONE,
    "Practice only",
  ),
  R(
    "growth",
    "growth",
    "studio",
    "All",
    [],
    ["improve"],
    ["My growth", "Mi progreso"],
    ["See your practice work and how it changed.", "Mira tu trabajo de práctica y cómo cambió."],
    SUP_NONE,
    "Shows supported and independent work separately",
  ),
  R(
    "passport",
    "passport",
    "family",
    "All",
    [],
    ["show"],
    ["My Passport", "Pasaporte"],
    ["Keep and share a record of your practice.", "Guarda y comparte un registro de tu práctica."],
    SUP_NONE,
    "Records supported and independent work separately",
  ),
  R(
    "family",
    "family",
    "family",
    "All",
    [],
    ["improve"],
    ["Families", "Familias"],
    [
      "Short family conversations and activities in any language you share.",
      "Conversaciones y actividades familiares breves en cualquier idioma que compartan.",
    ],
    SUP_NONE,
    "Practice only",
  ),
  R(
    "tools",
    "tools",
    "room",
    "All",
    [],
    [],
    ["Help and device check", "Ayuda y revisión del dispositivo"],
    ["Check your device and find help.", "Revisa tu dispositivo y encuentra ayuda."],
    SUP_NONE,
    "Not practice",
  ),
  R(
    "classroom",
    "classroom",
    "teacher",
    "All",
    [],
    [],
    ["Whole-Class Studio", "Estudio para toda la clase"],
    ["Run an activity with the whole class.", "Realiza una actividad con toda la clase."],
    SUP_NONE,
    "Teacher-led",
  ),
  R(
    "launch-studio",
    "launch-studio",
    "teacher",
    "All",
    [],
    [],
    ["Launch Studio", "Estudio de lanzamiento"],
    [
      "Build a focused, direct classroom link in a few steps.",
      "Crea un enlace de clase directo y enfocado en pocos pasos.",
    ],
    SUP_NONE,
    "Teacher-led",
  ),
  R(
    "journey-map",
    "journey/map",
    "journey",
    "All",
    [],
    [],
    ["My Journey Map", "Mi mapa del viaje"],
    [
      "Four units, twelve missions, six steps each.",
      "Cuatro unidades, doce misiones, seis pasos cada una.",
    ],
    SUP_NONE,
    "Shows independent and supported steps separately",
  ),
  R(
    "journey-guide",
    "journey/guide",
    "teacher",
    "All",
    [],
    [],
    ["Journey teacher guide", "Guía docente del viaje"],
    [
      "Unit and mission overview, WIDA references, evidence and direct links.",
      "Resumen de unidades y misiones, referencias de WIDA, evidencia y enlaces directos.",
    ],
    SUP_NONE,
    "Teacher-led",
  ),
];

/** Standalone pages outside the lab app that students or families open (absolute paths, no `?grades`). */
export const EXTERNAL = [
  {
    id: "teacher-hub",
    path: "/access-teacher/",
    kind: "teacher",
    label: ["Teacher Hub", "Centro docente"],
  },
  {
    id: "teacher-expedition",
    path: "/access-expedition/",
    kind: "teacher",
    label: ["Teacher Expedition", "Expedición docente"],
  },
  {
    id: "family-adventure",
    path: "/access-family-expedition/",
    kind: "family",
    label: ["Family Adventure", "Aventura familiar"],
  },
  {
    id: "family-expedition",
    path: "/access-family-tour/",
    kind: "family",
    label: ["Family Expedition", "Expedición familiar"],
  },
];

/**
 * Practice games and which Journey step each one supports. Ids are the files in content/games (the test checks
 * that every id still has a file with both grade bands). `klus` empty = all four.
 */
export const GAMES = [
  {
    id: "sentence-factory",
    domain: "Writing",
    klus: [],
    steps: ["build"],
    label: ["Sentence Factory", "Fábrica de oraciones"],
    objective: ["Build sentences station by station.", "Arma oraciones estación por estación."],
  },
  {
    id: "spelling-expedition",
    domain: "Writing",
    klus: [],
    steps: ["build"],
    label: ["Spelling Expedition", "Expedición de ortografía"],
    objective: ["Build words from word parts.", "Arma palabras con partes de palabras."],
  },
  {
    id: "sound-word-studio",
    domain: "Speaking",
    klus: [],
    steps: ["build"],
    label: ["Sound and Word Studio", "Estudio de sonidos y palabras"],
    objective: [
      "Mix sounds and words to say them clearly.",
      "Mezcla sonidos y palabras para decirlos con claridad.",
    ],
  },
  {
    id: "sentence-strategy",
    domain: "Writing",
    klus: ["Explain", "Argue"],
    steps: ["build"],
    label: ["Sentence Strategy", "Estrategia de oraciones"],
    objective: [
      "Choose the strongest sentence for the job.",
      "Elige la oración más fuerte para la tarea.",
    ],
  },
  {
    id: "grammar-jungle",
    domain: "Writing",
    klus: [],
    steps: ["improve"],
    label: ["Grammar Jungle", "Selva de gramática"],
    objective: [
      "Read sentences. Fix what is wrong.",
      "Lee oraciones. Corrige lo que está mal.",
    ],
  },
  {
    id: "story-detective",
    domain: "Reading",
    klus: ["Narrate", "Explain"],
    steps: ["understand"],
    label: ["Story Detective", "Detective de cuentos"],
    objective: [
      "Find clues in a story. Use them to answer a question.",
      "Busca pistas en un cuento. Úsalas para responder una pregunta.",
    ],
  },
  {
    id: "read-along-theater",
    domain: "Reading",
    klus: ["Narrate"],
    steps: ["understand"],
    label: ["Read-Along Theater", "Teatro de lectura"],
    objective: [
      "Read along page by page and answer as you go.",
      "Lee página por página y responde mientras avanzas.",
    ],
  },
  {
    id: "fluency-echo",
    domain: "Speaking",
    klus: [],
    steps: ["communicate"],
    label: ["Fluency Echo", "Eco de fluidez"],
    objective: ["Practice a phrase. Then say it smoothly.", "Practica una frase. Luego dila con fluidez."],
  },
  {
    id: "story-creator",
    domain: "Writing",
    klus: ["Narrate"],
    steps: ["communicate"],
    label: ["Story Creator", "Creador de cuentos"],
    objective: [
      "Plan your own story with pictures. Then tell it.",
      "Planea tu propio cuento con dibujos. Luego cuéntalo.",
    ],
  },
  {
    id: "escape-room",
    domain: "All",
    klus: ["Explain", "Inform"],
    steps: ["understand"],
    label: ["Escape Room", "Sala de escape"],
    objective: [
      "Use word clues to open four locks.",
      "Usa pistas de palabras para abrir cuatro cerraduras.",
    ],
  },
  {
    id: "language-arcade",
    domain: "All",
    klus: [],
    steps: ["build"],
    label: ["Language Arcade", "Arcade de lenguaje"],
    objective: [
      "Answer questions to open gates and move along the path.",
      "Responde preguntas para abrir puertas y avanzar por el camino.",
    ],
  },
];

/** Printable the student can use on paper (committed PDFs, src/paper-passport.js). */
export const PRINTABLES = [
  {
    id: "paper-passport",
    path: "/access-practice-lab/paper-passport/language-passport-booklet-print.pdf",
    steps: ["show"],
    domain: "All",
    label: ["Passport booklet (print)", "Librito del pasaporte (imprimir)"],
    objective: [
      "Print a passport your teacher can stamp.",
      "Imprime un pasaporte que tu docente pueda sellar.",
    ],
  },
];

/**
 * Unit n -> which tests close it: for each domain, `pick` is the position in that domain's tests (short practice
 * sets first, then the rest, by id), so units 1 and 2 use the first test and units 3 and 4 the second when there is
 * one; `fulls` adds a full form. Used by checkpointsFor in resources.js.
 */
export const CHECKPOINT_PLAN = {
  1: { domains: ["Listening", "Reading"], pick: 0, fulls: 0 },
  2: { domains: ["Speaking", "Writing"], pick: 0, fulls: 0 },
  3: { domains: ["Listening", "Reading"], pick: 1, fulls: 1 },
  4: { domains: ["Speaking", "Writing"], pick: 1, fulls: 2 },
};

/**
 * What each Journey step practices, by domain (the step's skill, not the mission's). `levels` is the support
 * preference order for bank activities; the `show` step prefers level C (least support) and never shows supports.
 */
export const STEP_PLAN = {
  discover: { domains: ["Reading"], levels: ["A", "B", "C"] },
  understand: { domains: ["Listening", "Reading"], levels: ["A", "B", "C"] },
  build: { domains: ["Writing"], levels: ["A", "B", "C"] },
  communicate: { domains: ["Speaking", "Writing"], levels: ["A", "B", "C"] },
  improve: { domains: ["Writing"], levels: ["B", "A", "C"] },
  show: { domains: ["Speaking", "Writing"], levels: ["C", "B", "A"] },
};
