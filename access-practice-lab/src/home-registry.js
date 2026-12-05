// The lab home's link registry: every card the home shows outside its own panels, grouped by where it appears.
// Adding a feature to the home is one entry here (tools/access-home-start.test.mjs checks each entry: unique id,
// English and Spanish, a known icon, a route the lab or the site really answers).
//
//   group "start"    quick links under the Continue card (students)
//   group "explore"  "More ways to practice" (students); `featured` cards show first, the rest behind "Show all"
//   group "teach"    the Teachers section
//   group "family"   the Families section
//
// `href` is a lab route ("speak", "worlds/science-lab", a route may carry its own query such as "?case=ramp-roll")
// or a site path ("/access-teacher/#printables").
// `bands` (optional) limits a card to the content bands it has material for; leave it out for every band.
//
// Planned entries from parallel work go in the group where people will look for them, for example:
//   speaking practice pack → explore · literacy tools → explore · join a class by code → start · live class quiz → teach

export const HOME_GROUPS = ["start", "explore", "teach", "family"];

export const LEARNING_AREAS = Object.freeze([
  { id: "reading", label: ["Reading", "Lectura"] },
  { id: "phonics", label: ["Phonics and decoding", "Fonética y decodificación"] },
  { id: "vocabulary", label: ["Vocabulary", "Vocabulario"] },
  { id: "content-reading", label: ["Reading across subjects", "Lectura en distintas materias"] },
]);

export const HOME_CARDS = [
  {
    id: "daily-discovery", group: "explore", featured: true, href: "daily-discovery", icon: "sparkle",
    title: ["Daily Discovery", "Descubrimiento del día"],
    text: ["Link words, discover a short story, and keep new vocabulary for another visit.", "Relaciona palabras, descubre un cuento corto y guarda vocabulario para otra visita."],
  },
  {
    id: "language-museum", group: "explore", featured: true, href: "museum", icon: "worlds",
    title: ["The Language Museum", "El Museo del Lenguaje"],
    text: ["Investigate clues, build sentences, listen for details, and experiment with word parts.", "Investiga pistas, construye oraciones, escucha detalles y experimenta con partes de palabras."],
  },
  // ── start: next to the Continue card ───────────────────────────────────────
  {
    id: "path",
    group: "start",
    href: "path",
    icon: "growth",
    title: ["My Language Path", "Mi camino del lenguaje"],
    text: [
      "My next mission and how my skills connect.",
      "Mi próxima misión y cómo se conectan mis destrezas.",
    ],
  },
  {
    id: "pathways",
    group: "start",
    href: "pathways",
    icon: "road",
    title: ["My Pathways", "Mis rutas"],
    text: [
      "One language goal across reading, speaking, a simulation and a book.",
      "Una meta de lenguaje en la lectura, el habla, una simulación y un libro.",
    ],
  },
  {
    id: "time-machine",
    group: "start",
    href: "time-machine",
    icon: "growth",
    title: ["Language Time Machine", "Máquina del tiempo del lenguaje"],
    text: [
      "Compare earlier and later work and see what changed.",
      "Compara un trabajo anterior con uno posterior y mira qué cambió.",
    ],
  },
  {
    id: "journey-map",
    group: "start",
    href: "journey/map",
    icon: "road",
    title: ["My Journey Map", "Mi mapa del viaje"],
    text: ["All 12 missions and where I am.", "Las 12 misiones y dónde estoy."],
  },
  {
    id: "goals",
    group: "start",
    href: "goals",
    icon: "flag",
    title: ["My language goals", "Mis metas de lenguaje"],
    text: [
      "Pick a goal and the steps to reach it. Print it or save it as a Word file.",
      "Elige una meta y los pasos para lograrla. Imprímela o guárdala como archivo de Word.",
    ],
  },
  {
    id: "checkin",
    group: "start",
    href: "diagnostic",
    icon: "checkin",
    title: ["Skill check-in", "Chequeo de destrezas"],
    text: ["An optional 4-minute starting point.", "Un punto de partida opcional de 4 minutos."],
  },

  {
    id: "my-books",
    group: "start",
    href: "book-studio",
    icon: "writing",
    title: ["My books", "Mis libros"],
    text: ["Create a book, or keep working on one.", "Crea un libro o sigue con uno."],
  },
  {
    id: "language-labs",
    group: "explore",
    href: "language-labs",
    icon: "construction",
    title: ["Language Labs", "Laboratorios de lenguaje"],
    text: [
      "See how English works: verbs in time, connectors, paragraphs.",
      "Mira cómo funciona el inglés: verbos en el tiempo, conectores, párrafos.",
    ],
  },
  {
    id: "adventure-worlds",
    group: "explore",
    featured: true,
    href: "adventures",
    icon: "worlds",
    title: ["Adventure Worlds", "Mundos de aventura"],
    text: [
      "Solve a museum mystery or explore a science island, one mission at a time.",
      "Resuelve un misterio en un museo o explora una isla científica, misión por misión.",
    ],
  },
  {
    id: "curiosity-loop",
    group: "explore",
    featured: true,
    href: "curiosity",
    icon: "sparkle",
    title: ["Curiosity Practice Loop", "Práctica por curiosidad"],
    text: [
      "Follow a question you pick: explore clues, build evidence, explain and try a new context (K–8).",
      "Sigue una pregunta que elijas: explora pistas, arma evidencia, explica y prueba un nuevo contexto (K–8).",
    ],
  },
  {
    id: "twr",
    group: "explore",
    featured: true,
    href: "twr",
    icon: "writing",
    title: ["TWR", "TWR"],
    text: [
      "Write strong sentences, then paragraphs: short activities that build one skill at a time.",
      "Escribe oraciones fuertes y luego párrafos: actividades cortas que desarrollan una destreza a la vez.",
    ],
  },
  {
    id: "join-class",
    group: "start",
    href: "class",
    icon: "classroom",
    title: ["Join my class", "Unirme a mi clase"],
    text: ["Enter the class code from my teacher.", "Escribe el código de clase de mi maestro."],
  },

  {
    id: "daily-warmup",
    group: "start",
    href: "warmup",
    icon: "sparkle",
    title: ["Daily Language Warm-Up", "Calentamiento diario de lenguaje"],
    text: [
      "A new word, a short listen, one sentence and one rehearsal.",
      "Una palabra nueva, una escucha corta, una oración y un ensayo.",
    ],
  },
  {
    id: "search-lab",
    group: "start",
    href: "search",
    icon: "search",
    title: ["Search the lab", "Buscar en el laboratorio"],
    text: [
      "Find activities, lessons and learning tools.",
      "Encuentra actividades, lecciones y herramientas de aprendizaje.",
    ],
  },
  {
    id: "portfolio",
    group: "start",
    href: "portfolio",
    icon: "passport",
    title: ["My portfolio and showcase", "Mi portafolio y muestra"],
    text: [
      "Save and revisit the work I want to keep.",
      "Guarda y vuelve a ver el trabajo que quiero conservar.",
    ],
  },

  // ── explore: more ways to practice ─────────────────────────────────────────
  {
    id: "choice-boards",
    group: "explore",
    featured: true,
    href: "choice-boards",
    icon: "grid",
    title: ["Language Choice Boards", "Tableros de opciones de lenguaje"],
    text: [
      "Pick three in a row. Short Listen, Read, Speak, Write and Create tasks for each WIDA Key Language Use.",
      "Elige tres en línea. Tareas cortas para escuchar, leer, hablar, escribir y crear en cada uso clave del lenguaje WIDA.",
    ],
  },
  {
    id: "talk-table",
    group: "family",
    featured: true,
    href: "talk-table",
    icon: "conversation",
    title: ["Talk Table", "Mesa de conversación"],
    text: [
      "One question a night in English and Spanish, with a sentence start and a follow-up.",
      "Una pregunta cada noche en inglés y español, con un inicio de oración y una pregunta más.",
    ],
  },
  {
    id: "wida-access-prep",
    group: "explore",
    featured: true,
    href: "access-prep",
    icon: "tests",
    title: ["WIDA ACCESS Prep · K–8", "Preparación WIDA ACCESS · K–8"],
    text: [
      "Original Listening, Reading, Speaking, and Writing practice for every grade band from Kindergarten to Grade 8.",
      "Práctica original de comprensión auditiva, lectura, expresión oral y escritura para cada banda de kínder a 8.º grado.",
    ],
  },
  {
    id: "daily-drill",
    group: "explore",
    featured: true,
    bands: ["3-5", "6-8"],
    href: "access-prep/daily-drill",
    icon: "sparkle",
    title: ["Language Path & Micro-Drills", "Ruta y microejercicios"],
    text: [
      "Five bite-sized steps per set: match academic words, listen at normal or slow speed, fill context clues, and forge sentences.",
      "Cinco pasos cortos por conjunto: une palabras académicas, escucha a velocidad normal o lenta, usa pistas de contexto y forja oraciones.",
    ],
  },
  {
    id: "extempore-speak",
    group: "explore",
    featured: true,
    bands: ["3-5", "6-8"],
    href: "access-prep/extempore-speak",
    icon: "speaking",
    title: ["Speaking Lab", "Laboratorio oral"],
    text: [
      "Hear a teacher prompt and a model student, then speak across Tier A, Tier B, and Tier C turns with a live self-check.",
      "Escucha la consigna docente y a un estudiante modelo, y habla en turnos de Nivel A, Nivel B y Nivel C con autoevaluación en vivo.",
    ],
  },
  {
    id: "language-quest",
    group: "explore",
    featured: true,
    href: "quest",
    icon: "worlds",
    title: ["Language Quest", "Misión del lenguaje"],
    text: [
      "Nine worlds. Investigate a mystery, debate, forge words or tell a story. Your words change what happens.",
      "Nueve mundos. Investiga un misterio, debate, forja palabras o cuenta una historia. Tus palabras cambian lo que pasa.",
    ],
  },
  {
    id: "simulations",
    group: "explore",
    featured: true,
    href: "simulations",
    icon: "worlds",
    title: ["Living Simulations", "Simulaciones vivas"],
    text: [
      "The City That Stopped Talking: interview people, weigh evidence and decide. Your words change the ending.",
      "La ciudad que dejó de hablar: entrevista a personas, compara la evidencia y decide. Tus palabras cambian el final.",
    ],
  },
  {
    id: "language-games",
    group: "explore",
    featured: true,
    href: "language-games",
    icon: "lock",
    title: ["Language Games", "Juegos de lenguaje"],
    text: [
      "Escape rooms, detective cases, real conversations and a newsroom: explain your thinking to unlock the story.",
      "Salas de escape, casos de detective, conversaciones reales y una redacción: explica lo que piensas para abrir la historia.",
    ],
  },
  {
    id: "language-city",
    group: "explore",
    featured: true,
    href: "city",
    icon: "worlds",
    title: ["Language City", "Ciudad del lenguaje"],
    text: [
      "Walk into a café, library or clinic, meet someone, and finish a mission.",
      "Entra a un café, una biblioteca o una clínica, conoce a alguien y termina una misión.",
    ],
  },
  {
    id: "language-adventures",
    group: "explore",
    featured: true,
    href: "/language-adventures/",
    icon: "worlds",
    title: ["Language Adventures · 9 Worlds", "Aventuras del lenguaje · 9 mundos"],
    text: [
      "Nine illustrated worlds, 11 branching stories, and 16 five-minute domain sprints.",
      "Nueve mundos ilustrados, 11 historias interactivas y 16 prácticas de cinco minutos.",
    ],
  },
  {
    id: "language-adventures-arcade",
    group: "explore",
    featured: true,
    href: "/language-adventures/arcade/",
    icon: "sparkle",
    title: ["Language Arcade · Discourse Games", "Arcade del lenguaje · Juegos de discurso"],
    text: [
      "Four logic and discourse games: Connector Bridge, Courtroom, Sequence Stage, and Detective.",
      "Cuatro juegos de lógica y discurso: conectores, tribunal, secuencia y detective.",
    ],
  },
  {
    id: "language-adventures-studios",
    group: "explore",
    featured: true,
    href: "/language-adventures/studios/",
    icon: "classroom",
    title: ["12 Language & Classroom Studios", "12 estudios de lenguaje y clase"],
    text: [
      "Word Matrix, Register Polisher, Data Evidence, Cohesion X-Ray, Counterpoint, and more.",
      "Matriz de palabras, registro, evidencia, cohesión, contrapunto y más.",
    ],
  },
  {
    id: "language-studio",
    group: "explore",
    featured: true,
    href: "/language-studio/",
    icon: "worlds",
    title: ["Language Studio · 18 Cases", "Estudio del lenguaje · 18 casos"],
    text: [
      "Nine worlds with two cases each, six untimed arcade games, twelve studios, and a daily four-move dispatch.",
      "Nueve mundos con dos casos cada uno, seis juegos sin cronómetro, doce estudios y un despacho diario de cuatro movimientos.",
    ],
  },
  {
    id: "learning-studios",
    group: "explore",
    featured: true,
    href: "/learning-studios/",
    icon: "worlds",
    title: [
      "Learning Studios · Language and Math",
      "Estudios de aprendizaje · lenguaje y matemáticas",
    ],
    text: [
      "Speaking, writing, WordLab, reading, word study, and games for grades 3–8, plus Grade 6 math studios.",
      "Hablar, escribir, WordLab, lectura, palabras y juegos para los grados 3 a 8, más estudios de matemáticas de 6.º grado.",
    ],
  },
  {
    id: "exhibition",
    group: "explore",
    featured: true,
    href: "exhibition",
    icon: "worlds",
    title: ["Language World", "Mundo del lenguaje"],
    text: ["One exhibition, four linked tasks.", "Una exposición, cuatro tareas unidas."],
  },
  {
    id: "science-lab",
    group: "explore",
    featured: true,
    href: "worlds/science-lab",
    icon: "evidence",
    title: ["Science Investigation Lab", "Laboratorio de investigación científica"],
    text: [
      "Notice, question, test and argue from evidence.",
      "Observa, pregunta, prueba y argumenta con evidencia.",
    ],
  },
  {
    id: "science-lab-ramp",
    group: "explore",
    bands: ["3-5"],
    href: "worlds/science-lab?case=ramp-roll",
    icon: "evidence",
    title: ["Science Lab: toy car ramp", "Laboratorio de ciencias: rampa de carritos"],
    text: [
      "Test floors and ramps, then argue from data.",
      "Prueba pisos y rampas, y luego argumenta con datos.",
    ],
  },
  {
    id: "games",
    group: "explore",
    featured: true,
    href: "games",
    icon: "sparkle",
    title: ["Language Game Studio", "Estudio de juegos de lenguaje"],
    text: ["Fifteen games for all four skills.", "Quince juegos para las cuatro habilidades."],
  },
  {
    id: "speak",
    group: "explore",
    featured: true,
    href: "speak",
    icon: "speaking",
    title: ["Speaking Studio", "Estudio de expresión oral"],
    text: [
      "Plan, record, listen back, say it better.",
      "Planea, graba, escucha y mejora lo que dices.",
    ],
  },
  {
    id: "write",
    group: "explore",
    featured: true,
    href: "write/start",
    icon: "writing",
    title: ["Writing options", "Opciones de escritura"],
    text: [
      "Use sources, draft, get feedback, revise.",
      "Usa fuentes, escribe, recibe comentarios y revisa.",
    ],
  },
  {
    id: "reader",
    group: "explore",
    featured: true,
    learningArea: "reading",
    href: "reader",
    icon: "reading",
    title: ["Immersive Reader", "Lector inmersivo"],
    text: [
      "Guided read-aloud, spoken practice, dictionary and word bank.",
      "Lectura guiada, práctica oral, diccionario y banco de palabras.",
    ],
  },
  {
    id: "reading-room",
    group: "explore",
    featured: true,
    learningArea: "reading",
    href: "reading-room",
    icon: "reading",
    title: ["Reading Room", "Sala de lectura"],
    text: ["Choose a text, annotate evidence.", "Elige un texto y anota la evidencia."],
  },
  {
    id: "science-of-reading-path",
    group: "explore",
    featured: true,
    learningArea: "phonics",
    href: "science-of-reading",
    icon: "reading",
    title: ["Science of Reading Studio", "Estudio de la ciencia de la lectura"],
    text: [
      "Teacher-ready lessons, a phonics path, and practice tools for word reading and comprehension.",
      "Lecciones para docentes, una ruta de fonética y herramientas para practicar la lectura y la comprensión.",
    ],
  },
  {
    id: "vocabulary-investigations",
    group: "explore",
    learningArea: "vocabulary",
    href: "vocab-curriculum",
    icon: "words",
    title: ["Vocabulary investigations", "Investigaciones de vocabulario"],
    text: [
      "Explore word meaning, relationships, context, and use.",
      "Explora el significado, las relaciones, el contexto y el uso de las palabras.",
    ],
  },
  {
    id: "vocabulary-academy",
    group: "explore",
    featured: true,
    learningArea: "vocabulary",
    href: "vocabulary-academy",
    icon: "words",
    title: ["Vocabulary Academy", "Academia de Vocabulario"],
    text: [
      "Learn words a few minutes at a time, from kindergarten to grade 8.",
      "Aprende palabras unos minutos a la vez, desde kínder hasta 8.º grado.",
    ],
  },
  {
    id: "subject-reading",
    group: "explore",
    learningArea: "content-reading",
    bands: ["3-5", "6-8"],
    href: "subject-reading",
    icon: "evidence",
    title: ["Read across subjects", "Lee sobre distintas materias"],
    text: [
      "Use vocabulary and evidence to explain ideas in science and more.",
      "Usa vocabulario y evidencia para explicar ideas de ciencias y otras materias.",
    ],
  },
  {
    id: "worlds",
    group: "explore",
    href: "worlds",
    icon: "worlds",
    title: ["Language Worlds", "Mundos lingüísticos"],
    text: [
      "Four worlds of missions with real choices.",
      "Cuatro mundos de misiones con decisiones reales.",
    ],
  },
  {
    id: "reality",
    group: "explore",
    href: "reality",
    icon: "worlds",
    title: ["Language Reality Engine", "Motor de Realidad Lingüística"],
    text: [
      "Mystery Academy, Future City, Science Expedition.",
      "Academia de Misterios, Ciudad del Futuro, Expedición Científica.",
    ],
  },
  {
    id: "learn",
    group: "explore",
    href: "learn",
    icon: "bulb",
    title: ["Interactive Learn Hub", "Centro interactivo de aprendizaje"],
    text: [
      "Notice a language move, predict, respond, apply.",
      "Observa un recurso del lenguaje, predice, responde y aplica.",
    ],
  },
  {
    id: "missions",
    group: "explore",
    href: "missions",
    icon: "mission",
    title: ["Academic missions", "Misiones académicas"],
    text: ["Listen, read, decide, speak and write.", "Escucha, lee, decide, habla y escribe."],
  },
  {
    id: "scaffold",
    group: "explore",
    href: "scaffold",
    icon: "writing",
    title: ["Language builders", "Constructores de lenguaje"],
    text: [
      "Build sentences, use evidence, upgrade words.",
      "Forma oraciones, usa evidencia y mejora palabras.",
    ],
  },
  {
    id: "detective",
    group: "explore",
    href: "detective",
    icon: "detective",
    title: ["Error Detective", "Detective de errores"],
    text: [
      "Find a pattern in your work and fix it.",
      "Encuentra un patrón en tu trabajo y corrígelo.",
    ],
  },
  {
    id: "vocabulary",
    group: "explore",
    href: "vocabulary",
    icon: "words",
    title: ["Word Builder", "Constructor de palabras"],
    text: ["Prefixes, roots and academic words.", "Prefijos, raíces y palabras académicas."],
  },
  {
    id: "lingua",
    group: "explore",
    href: "lingua",
    icon: "conversation",
    title: ["Everyday English", "Inglés cotidiano"],
    text: [
      "Nine short tasks: words, listening, speaking, reading, writing, grammar.",
      "Nueve tareas cortas: palabras, escucha, conversación, lectura, escritura, gramática.",
    ],
  },
  {
    id: "ladder",
    group: "explore",
    href: "ladder",
    icon: "reading",
    title: ["Reading Ladder", "Escalera de lectura"],
    text: ["Texts that step up or down as you read.", "Textos que suben o bajan según tu lectura."],
  },
  {
    id: "puzzles",
    group: "explore",
    href: "puzzles",
    icon: "grid",
    title: ["Puzzle Den", "Rincón de rompecabezas"],
    text: ["Build sentences, solve clues.", "Forma oraciones y resuelve pistas."],
  },
  {
    id: "stories",
    group: "explore",
    href: "stories",
    icon: "worlds",
    title: ["Neighborhood Notes", "Notas del vecindario"],
    text: [
      "Short stories to read, hear and talk about.",
      "Cuentos cortos para leer, escuchar y comentar.",
    ],
  },
  // The publisher demo (/publisher-demo) is a pitch for publishers, not student practice: the route stays, the home
  // card does not.
  {
    id: "road",
    group: "explore",
    href: "road",
    icon: "road",
    title: ["Road to ACCESS", "Camino a ACCESS"],
    text: ["A 12-week plan, one stop a week.", "Un plan de 12 semanas, una parada por semana."],
  },
  {
    id: "studios",
    group: "explore",
    href: "library#studios",
    icon: "classroom",
    title: ["WIDA practice studios", "Estudios de práctica WIDA"],
    text: [
      "Listening, reading, speaking and writing studios.",
      "Estudios para escuchar, leer, hablar y escribir.",
    ],
  },

  {
    id: "units",
    group: "explore",
    featured: true,
    href: "units",
    icon: "road",
    title: ["Thematic Units", "Unidades temáticas"],
    text: [
      "Big themes with five lessons and a project.",
      "Grandes temas con cinco lecciones y un proyecto.",
    ],
  },
  {
    id: "argument-arena",
    group: "explore",
    featured: true,
    href: "arena",
    icon: "conversation",
    title: ["Argument Arena", "Arena de argumentos"],
    text: [
      "Read evidence, build an argument and answer another point of view.",
      "Lee evidencia, construye un argumento y responde a otro punto de vista.",
    ],
  },
  {
    id: "mentor-texts",
    group: "explore",
    href: "mentor",
    icon: "reading",
    title: ["Mentor Text Explorer", "Explorador de textos modelo"],
    text: [
      "Find the moves authors make, keep them in a toolbox, then try them.",
      "Encuentra los recursos de los autores, guárdalos y luego pruébalos.",
    ],
  },
  {
    id: "sentence-lab",
    group: "explore",
    href: "sentences",
    icon: "writing",
    title: ["Sentence Lab", "Laboratorio de oraciones"],
    text: [
      "Build, join and fix sentences with a live sentence machine.",
      "Construye, une y corrige oraciones con una máquina de oraciones.",
    ],
  },
  {
    id: "word-lab",
    group: "explore",
    href: "wordlab",
    icon: "words",
    title: ["Word Lab", "Laboratorio de palabras"],
    text: [
      "Build words from parts, find Spanish twins and grow your word garden.",
      "Construye palabras con sus partes, encuentra gemelas en español y haz crecer tu jardín de palabras.",
    ],
  },
  {
    id: "real-life-scenarios",
    group: "explore",
    href: "scenarios",
    icon: "conversation",
    title: ["Real-Life Scenarios", "Escenas de la vida real"],
    text: [
      "Choose what to say in everyday conversations.",
      "Elige qué decir en conversaciones cotidianas.",
    ],
  },
  {
    id: "newsroom",
    group: "explore",
    href: "newsroom",
    icon: "launch",
    title: ["Newsroom", "Sala de redacción"],
    text: [
      "Plan, write, record and print your own front page.",
      "Planea, escribe, graba e imprime tu propia portada.",
    ],
  },
  {
    id: "collection",
    group: "explore",
    href: "collection",
    icon: "medal",
    title: ["My collection book", "Mi libro de colección"],
    text: [
      "Revisit the milestones and keepsakes from my practice.",
      "Vuelve a ver los logros y recuerdos de mi práctica.",
    ],
  },

  // ── teach ──────────────────────────────────────────────────────────────────
  {
    id: "math-literacy-studio",
    group: "teach",
    featured: true,
    href: "math-literacy",
    icon: "reading",
    title: ["Math Literacy Studio", "Estudio de lectoescritura matemática"],
    text: [
      "Grades 1 to 8: teach a skill, create a resource or support a learner.",
      "Grados 1 a 8: enseña una destreza, crea un recurso o apoya a un estudiante.",
    ],
  },
  {
    id: "teacher-hub",
    group: "teach",
    featured: true,
    href: "/access-teacher/",
    icon: "teacher",
    title: ["Teacher Hub", "Centro docente"],
    text: ["Class evidence, rubrics and review.", "Evidencia de la clase, rúbricas y revisión."],
  },
  {
    id: "activity-studio",
    group: "teach",
    featured: true,
    href: "activity-studio",
    icon: "teacher",
    title: ["Activity Studio", "Estudio de actividades"],
    text: [
      "Make an interactive activity, worksheet, game or quick check from your lesson. Preview it, edit it and share it.",
      "Cree una actividad interactiva, hoja de trabajo, juego o revisión rápida a partir de su lección. Véala, edítela y compártala.",
    ],
  },
  {
    id: "experience-builder",
    group: "teach",
    featured: true,
    href: "experience-builder",
    icon: "teacher",
    title: ["Experience Builder", "Creador de experiencias"],
    text: [
      "Turn your own text into a playable investigation, edit it, preview it and assign it.",
      "Conviertan su propio texto en una investigación jugable, edítenla, véanla y asígnenla.",
    ],
  },
  {
    id: "pathways-build",
    group: "teach",
    href: "pathways/build",
    icon: "road",
    title: ["Connected pathways", "Rutas conectadas"],
    text: [
      "Assign one language goal across ACCESS, speaking, a simulation and Book Studio.",
      "Asignen una meta de lenguaje en ACCESS, el habla, una simulación y Book Studio.",
    ],
  },
  {
    id: "book-studio-teach",
    group: "teach",
    href: "book-studio/templates",
    icon: "library",
    title: ["Book Studio for classes", "Book Studio para la clase"],
    text: [
      "26 book templates with language goals; students send books to your review queue.",
      "26 plantillas con metas de lenguaje; los estudiantes envían libros a su cola de revisión.",
    ],
  },
  {
    id: "units-plan",
    group: "teach",
    href: "units",
    icon: "calendar",
    title: ["Unit pacing and packets", "Ritmo y paquetes de unidades"],
    text: [
      "Pacing guides, printable packets and class assignments.",
      "Guías de ritmo, paquetes imprimibles y tareas de clase.",
    ],
  },
  {
    id: "assign",
    group: "teach",
    href: "/access-teacher/#accAssign",
    icon: "launch",
    title: ["Assign practice", "Asignar práctica"],
    text: [
      "Build a practice set and share it as a link.",
      "Crea un conjunto de práctica y compártelo con un enlace.",
    ],
  },
  {
    id: "launch-studio",
    group: "teach",
    href: "launch-studio",
    icon: "launch",
    title: ["Launch Studio", "Estudio de lanzamiento"],
    text: [
      "QR codes and direct links for any activity.",
      "Códigos QR y enlaces directos para cualquier actividad.",
    ],
  },
  {
    id: "demand",
    group: "teach",
    href: "demand",
    icon: "search",
    title: ["Language Demand Analyzer", "Analizador de demanda lingüística"],
    text: [
      "Paste a task. See where the language may slow students down and what supports help.",
      "Pega una tarea. Mira dónde el lenguaje puede frenar a los estudiantes y qué apoyos ayudan.",
    ],
  },
  {
    id: "classroom",
    group: "teach",
    href: "classroom",
    icon: "classroom",
    title: ["Whole-Class Studio", "Estudio para toda la clase"],
    text: [
      "Projector-ready routines for the whole class.",
      "Rutinas listas para proyectar a toda la clase.",
    ],
  },
  {
    id: "class-evidence",
    group: "teach",
    href: "/access-teacher/#classEvidence",
    icon: "evidence",
    title: ["My class", "Mi clase"],
    text: [
      "What your students practiced and where they need help.",
      "Lo que practicaron tus estudiantes y dónde necesitan ayuda.",
    ],
  },
  {
    id: "printables",
    group: "teach",
    href: "/access-teacher/#printables",
    icon: "print",
    title: ["Printable packets", "Paquetes imprimibles"],
    text: [
      "Student packets, and teacher packets with keys.",
      "Paquetes para estudiantes y paquetes docentes con respuestas.",
    ],
  },
  {
    id: "exhibition-teacher",
    group: "teach",
    href: "exhibition/teacher",
    icon: "worlds",
    title: ["Language World teacher notes", "Notas docentes del Mundo del lenguaje"],
    text: [
      "Objectives, Key Language Uses, supports.",
      "Objetivos, usos clave del lenguaje y apoyos.",
    ],
  },
  {
    id: "journey-guide",
    group: "teach",
    href: "journey/guide",
    icon: "teacher",
    title: ["Journey teacher guide", "Guía docente del viaje"],
    text: ["How the 12 missions work in class.", "Cómo funcionan las 12 misiones en clase."],
  },
  {
    id: "teacher-expedition",
    group: "teach",
    href: "/access-expedition/",
    icon: "flag",
    title: ["Teacher Expedition", "Expedición docente"],
    text: [
      "A guided tour of the lab for teachers.",
      "Un recorrido guiado del laboratorio para docentes.",
    ],
  },

  {
    id: "live-class",
    group: "teach",
    featured: true,
    href: "/access-teacher/#liveClass",
    icon: "classroom",
    title: ["Live class", "Clase en vivo"],
    text: [
      "Create a class, send assignments and run a quiz.",
      "Crea una clase, envía tareas y dirige un cuestionario.",
    ],
  },
  {
    id: "class-teacher",
    group: "teach",
    href: "class/teacher",
    icon: "teacher",
    title: ["Class roster and voice notes", "Lista de la clase y notas de voz"],
    text: [
      "See who needs help and answer with a voice note.",
      "Mira quién necesita ayuda y responde con una nota de voz.",
    ],
  },
  {
    id: "vocabulary-academy-teacher",
    group: "teach",
    href: "vocabulary-academy/teacher",
    icon: "words",
    title: ["Vocabulary Academy for teachers", "Academia de Vocabulario para docentes"],
    text: [
      "Choose a unit, assign it, and turn its words into worksheets, books and plans.",
      "Elige una unidad, asígnala y convierte sus palabras en hojas, libros y planes.",
    ],
  },
  {
    id: "voice-lab",
    group: "explore",
    featured: true,
    bands: ["3-5", "6-8"],
    href: "voice",
    icon: "speaking",
    title: ["Voice Lab", "Laboratorio de voz"],
    text: [
      "Listen to a model, then speak, shadow and retell.",
      "Escucha un modelo y luego habla, repite y vuelve a contar.",
    ],
  },
  {
    id: "voice-sounds",
    group: "explore",
    bands: ["3-5", "6-8"],
    href: "voice#voice-sounds",
    icon: "words",
    title: ["Sound Bridge", "Puente de sonidos"],
    text: [
      "A listening game for sounds that sound alike.",
      "Un juego de escucha para sonidos parecidos.",
    ],
  },
  {
    id: "grammar",
    group: "explore",
    featured: true,
    bands: ["3-5", "6-8"],
    href: "grammar",
    icon: "writing",
    title: ["Grammar check-in", "Chequeo de gramática"],
    text: [
      "Find what to practice next, then use a numbered pack.",
      "Descubre qué practicar y usa un paquete numerado.",
    ],
  },
  {
    id: "benchmarks",
    group: "explore",
    bands: ["3-5", "6-8"],
    href: "tests#benchmarks",
    icon: "grid",
    title: ["Fall, winter and spring check", "Chequeo de otoño, invierno y primavera"],
    text: [
      "See growth in each skill across the year.",
      "Mira el crecimiento en cada destreza durante el año.",
    ],
  },
  {
    id: "growth",
    group: "explore",
    href: "growth",
    icon: "growth",
    title: ["My growth shields", "Mis escudos de crecimiento"],
    text: [
      "See skill shields with words and pictures.",
      "Mira los escudos de cada destreza con palabras e imágenes.",
    ],
  },
  {
    id: "early-home",
    group: "explore",
    featured: true,
    bands: ["K", "1", "2-3"],
    href: "early",
    icon: "sparkle",
    title: ["Little Learners", "Pequeños aprendices"],
    text: [
      "Listen, tap and play: Kindergarten to Grade 3.",
      "Escucha, toca y juega: de kínder a tercer grado.",
    ],
  },
  {
    id: "early-story",
    group: "explore",
    bands: ["K"],
    href: "early/story?grades=K",
    icon: "reading",
    title: [
      "Story Time: Our Neighborhood Garden",
      "Hora del cuento: Nuestro jardín del vecindario",
    ],
    text: [
      "A story an adult reads aloud together with a child.",
      "Un cuento que un adulto lee en voz alta con el niño.",
    ],
  },
  {
    id: "class-quiz",
    group: "explore",
    bands: ["3-5", "6-8"],
    href: "class/quiz",
    icon: "flag",
    title: ["Class quiz", "Cuestionario de la clase"],
    text: [
      "Join my teacher's live quiz with a code.",
      "Únete al cuestionario en vivo de mi maestro con un código.",
    ],
  },

  // ── family ─────────────────────────────────────────────────────────────────
  {
    id: "family-corner",
    group: "family",
    featured: true,
    href: "family",
    icon: "families",
    title: ["Family Corner", "Rincón de la familia"],
    text: [
      "A plain-language guide, in English and Spanish.",
      "Una guía en lenguaje sencillo, en inglés y español.",
    ],
  },
  {
    id: "family-book",
    group: "family",
    href: "book-studio/templates",
    icon: "families",
    title: ["Create a family book", "Hagan un libro en familia"],
    text: [
      "Family stories, traditions and recipes, in your languages. Private on your device.",
      "Historias, tradiciones y recetas de la familia, en sus idiomas. Privado en su dispositivo.",
    ],
  },
  {
    id: "family-units",
    group: "family",
    href: "units",
    icon: "families",
    title: ["Unit letters for families", "Cartas de unidad para las familias"],
    text: [
      "See what your child is learning, in English and Spanish.",
      "Mira lo que aprende tu hijo, en inglés y español.",
    ],
  },
  {
    id: "family-portfolio",
    group: "family",
    href: "portfolio?view=family",
    icon: "families",
    title: ["Share my portfolio with family", "Compartir mi portafolio con la familia"],
    text: [
      "Show selected work in a family-friendly view.",
      "Muestra el trabajo elegido en una vista para la familia.",
    ],
  },
  {
    id: "family-understand",
    group: "family",
    href: "family/understand",
    icon: "info",
    title: ["What is ACCESS?", "¿Qué es ACCESS?"],
    text: [
      "What the test is and what practice can do.",
      "Qué es la prueba y qué puede hacer la práctica.",
    ],
  },
  {
    id: "family-adventure",
    group: "family",
    href: "/access-family-expedition/",
    icon: "sparkle",
    title: ["Family Adventure", "Aventura familiar"],
    text: ["A guided tour to do together.", "Un recorrido guiado para hacer juntos."],
  },
  {
    id: "family-tour",
    group: "family",
    href: "/access-family-tour/",
    icon: "road",
    title: ["Family Expedition", "Expedición familiar"],
    text: [
      "See how the lab works, step by step.",
      "Mira cómo funciona el laboratorio, paso a paso.",
    ],
  },
  {
    id: "vocabulary-academy-family",
    group: "family",
    href: "vocabulary-academy/family",
    icon: "words",
    title: ["Words to talk about at home", "Palabras para conversar en casa"],
    text: [
      "This unit's words, how they sound, and a few things to talk about together.",
      "Las palabras de esta unidad, cómo suenan y algo para conversar juntos.",
    ],
  },
  {
    id: "flashcards",
    group: "family",
    href: "flashcards",
    icon: "words",
    title: ["Word cards and partner talk", "Tarjetas de palabras y conversación en pareja"],
    text: [
      "Practice words together, a few minutes at a time.",
      "Practiquen palabras juntos, unos minutos a la vez.",
    ],
  },
];

/** Cards for one group and band, in registry order. */
export const cardsFor = (group, band) =>
  HOME_CARDS.filter((c) => c.group === group && (!c.bands || c.bands.includes(band)));

/** Existing learning destinations with reviewed area metadata, shared by home and activity discovery. */
export const learningAreaCards = (band) =>
  HOME_CARDS.filter(
    (card) =>
      card.group === "explore" && card.learningArea && (!card.bands || card.bands.includes(band)),
  );
