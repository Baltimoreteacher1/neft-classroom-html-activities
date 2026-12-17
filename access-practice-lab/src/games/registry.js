// The games of the Language Game Studio. Each row is what the hub, the Passport, pathways and the
// teacher view need to know without loading the game: its language objective, skill, WIDA 2020 Key
// Language Use, grade-band objectives and which module and content file drive it.
//
// Honesty rules (PLATFORM.md): A/B/C are classroom SUPPORT modes (Starting, Growing, Expanding), never
// WIDA proficiency levels; "klu" names the Key Language Use the task asks for, not a standards
// alignment claim; nothing here predicts an ACCESS score.
export const SKILLS = ["Listening", "Reading", "Speaking", "Writing", "Integrated"];
export const KLUS = ["Narrate", "Inform", "Explain", "Argue"];

/** [en, es] pairs. `obj` holds the explicit language objective for each grade band. */
export const GAMES = [
  {
    id: "grammar-jungle", n: 1, inspired: "funbrain", skill: "Writing", skills: ["Writing", "Reading"], klu: ["Inform", "Explain"],
    title: ["Grammar Jungle", "Selva de la gramática"], tag: ["Swing through the rainforest by finding and fixing the mistake in real sentences.", "Cruza la selva tropical encontrando y corrigiendo el error en oraciones reales."],
    obj: { "3-5": ["I can find the word that breaks a grammar rule in a sentence and fix it.", "Puedo encontrar la palabra que rompe una regla gramatical en una oración y corregirla."], "6-8": ["I can use precise parts of speech and edit sentences for agreement, tense and clarity.", "Puedo usar categorías gramaticales precisas y editar oraciones para la concordancia, el tiempo y la claridad."] },
    minutes: 8, difficulty: 2, home: true, art: "jungle", module: "grammar-jungle", mechanic: "tag-and-fix",
  },
  {
    id: "vocab-quest", n: 2, inspired: "funbrain", flagship: true, skill: "Reading", skills: ["Reading", "Writing"], klu: ["Inform", "Explain"],
    title: ["Vocabulary Quest", "Misión del vocabulario"], tag: ["Journey across a map: match pictures, meanings and sentences for academic words.", "Recorre un mapa: une imágenes, significados y oraciones con palabras académicas."],
    obj: { K: ["I can match a picture and its word.", "Puedo unir una imagen y su palabra."], 1: ["I can tell what a word means.", "Puedo decir qué significa una palabra."], "2-3": ["I can use a word in a sentence that makes sense.", "Puedo usar una palabra en una oración con sentido."], "3-5": ["I can match a school word to its picture, meaning and a sentence that uses it.", "Puedo unir una palabra escolar con su imagen, su significado y una oración que la use."], "6-8": ["I can connect academic words to precise meanings and choose the word that fits a context.", "Puedo conectar palabras académicas con significados precisos y elegir la palabra que encaja en un contexto."] },
    minutes: 8, difficulty: 1, home: true, art: "quest", module: "vocab-quest", mechanic: "map-match",
  },
  {
    id: "story-detective", n: 3, inspired: "funbrain", skill: "Reading", skills: ["Reading", "Speaking"], klu: ["Narrate", "Explain", "Argue"],
    title: ["Story Detective", "Detective de cuentos"], tag: ["Search an illustrated scene for clues, then prove your inference with the text.", "Busca pistas en una escena ilustrada y prueba tu inferencia con el texto."],
    obj: { "3-5": ["I can find clues in a story and say what they tell me, using “because”.", "Puedo encontrar pistas en un cuento y decir qué me indican, usando “porque”."], "6-8": ["I can make an inference and justify it with specific textual evidence.", "Puedo hacer una inferencia y justificarla con evidencia textual específica."] },
    minutes: 10, difficulty: 3, home: true, art: "detective", module: "story-detective", mechanic: "clue-hunt",
  },
  {
    id: "sentence-strategy", n: 4, inspired: "funbrain", skill: "Writing", skills: ["Writing", "Reading"], klu: ["Explain", "Argue"],
    title: ["Sentence Strategy", "Estrategia de oraciones"], tag: ["Claim squares on a strategy board by building and editing strong sentences.", "Reclama casillas en un tablero de estrategia construyendo y editando oraciones sólidas."],
    obj: { "3-5": ["I can join ideas and fix a sentence so my meaning is clear.", "Puedo unir ideas y corregir una oración para que mi significado sea claro."], "6-8": ["I can combine, expand and edit sentences to state a precise claim and reason.", "Puedo combinar, ampliar y editar oraciones para expresar una afirmación y una razón precisas."] },
    minutes: 10, difficulty: 3, home: false, art: "strategy", module: "sentence-strategy", mechanic: "tic-tac-toe",
  },
  {
    id: "sound-word-studio", n: 5, inspired: "starfall", skill: "Reading", skills: ["Reading", "Listening"], klu: ["Inform"],
    title: ["Sound & Word Studio", "Estudio de sonidos y palabras"], tag: ["Hear a word, build it syllable by syllable on mixer tracks, find the strong beat and read it aloud.", "Escucha una palabra, fórmala sílaba por sílaba en las pistas del mezclador, encuentra el golpe fuerte y léela en voz alta."],
    obj: { K: ["I can put two small words together to make a big word.", "Puedo juntar dos palabras pequeñas para formar una grande."], 1: ["I can hear the parts of a word and put them in order.", "Puedo oír las partes de una palabra y ponerlas en orden."], "2-3": ["I can build a word from its syllables.", "Puedo formar una palabra con sus sílabas."], "3-5": ["I can split long words into syllables, find the stressed syllable and read the word aloud.", "Puedo dividir palabras largas en sílabas, encontrar la sílaba acentuada y leer la palabra en voz alta."], "6-8": ["I can decode multisyllable academic words using syllable patterns and stress.", "Puedo decodificar palabras académicas de varias sílabas usando patrones de sílabas y el acento."] },
    minutes: 8, difficulty: 1, home: true, art: "studio", module: "sound-word-studio", mechanic: "build-word",
  },
  {
    id: "read-along-theater", n: 6, inspired: "starfall", flagship: true, skill: "Reading", skills: ["Reading", "Listening"], klu: ["Narrate"],
    title: ["Read-Along Theater", "Teatro de lectura compartida"], tag: ["Follow illustrated story pages with word-by-word highlighting, then check your understanding.", "Sigue páginas ilustradas con las palabras resaltadas y comprueba tu comprensión."],
    obj: { "3-5": ["I can follow a story as I hear it, tap words I do not know and tell what happened.", "Puedo seguir un cuento mientras lo oigo, tocar palabras que no conozco y contar lo que pasó."], "6-8": ["I can follow a narrative, track how events connect and explain character choices.", "Puedo seguir una narración, ver cómo se conectan los hechos y explicar las decisiones de los personajes."] },
    minutes: 10, difficulty: 1, home: true, art: "theater", module: "read-along-theater", mechanic: "karaoke-pages",
  },
  {
    id: "fluency-echo", n: 7, inspired: "starfall", skill: "Speaking", skills: ["Speaking", "Reading", "Listening"], klu: ["Narrate", "Inform"],
    title: ["Fluency Echo", "Eco de fluidez"], tag: ["Listen to a model, scoop the phrases, echo and record yourself, then check how it sounded.", "Escucha un modelo, marca las frases, haz eco, grábate y revisa cómo sonó."],
    obj: { "3-5": ["I can read a short text aloud in phrases and notice how my reading changes.", "Puedo leer en voz alta un texto corto por frases y notar cómo cambia mi lectura."], "6-8": ["I can read aloud with phrasing and expression, then compare my reading to a model.", "Puedo leer en voz alta con fraseo y expresión y luego comparar mi lectura con un modelo."] },
    minutes: 8, difficulty: 2, home: true, art: "echo", module: "fluency-echo", mechanic: "echo-record",
  },
  {
    id: "story-world", n: 8, inspired: "starfall", skill: "Integrated", skills: ["Reading", "Listening", "Speaking"], klu: ["Narrate", "Explain"],
    title: ["Interactive Story World", "Mundo de cuentos interactivo"], tag: ["Tap through a living story scene, order events and link causes to effects.", "Toca una escena de cuento viva, ordena los hechos y une causas con efectos."],
    obj: { "3-5": ["I can order story events and tell what happened first, next and last.", "Puedo ordenar los hechos de un cuento y decir qué pasó primero, después y al final."], "6-8": ["I can sequence events and explain how one event caused another.", "Puedo ordenar los hechos y explicar cómo un hecho causó otro."] },
    minutes: 10, difficulty: 2, home: true, art: "world", module: "story-world", mechanic: "scene-sequence",
  },
  {
    id: "word-bingo", n: 9, inspired: "abcya", skill: "Listening", skills: ["Listening", "Reading"], klu: ["Inform"],
    title: ["Word Bingo", "Bingo de palabras"], tag: ["Listen to the caller, read the clue and mark the word that fits.", "Escucha al locutor, lee la pista y marca la palabra que encaja."],
    obj: { K: ["I can listen to a clue and find the word.", "Puedo escuchar una pista y encontrar la palabra."], 1: ["I can listen to a clue and find the word.", "Puedo escuchar una pista y encontrar la palabra."], "2-3": ["I can use details in a clue to find the word.", "Puedo usar los detalles de una pista para encontrar la palabra."], "3-5": ["I can listen to a clue and find the matching word on my card.", "Puedo escuchar una pista y encontrar la palabra que corresponde en mi tarjeta."], "6-8": ["I can match words to definitions, synonyms and context clues.", "Puedo unir palabras con definiciones, sinónimos y pistas de contexto."] },
    minutes: 8, difficulty: 1, home: true, art: "bingo", module: "word-bingo", mechanic: "bingo-caller",
  },
  {
    id: "sentence-factory", n: 10, inspired: "abcya", flagship: true, skill: "Writing", skills: ["Writing"], klu: ["Explain", "Narrate", "Inform"],
    title: ["Sentence Factory", "Fábrica de oraciones"], tag: ["Drag word blocks through factory stations to build sentences and paragraphs.", "Arrastra bloques de palabras por las estaciones de la fábrica para construir oraciones y párrafos."],
    obj: { "3-5": ["I can put words in order, match the verb and add punctuation to make a sentence.", "Puedo ordenar palabras, concordar el verbo y añadir puntuación para formar una oración."], "6-8": ["I can build complex sentences and organize them into a clear paragraph.", "Puedo construir oraciones complejas y organizarlas en un párrafo claro."] },
    minutes: 10, difficulty: 2, home: false, art: "factory", module: "sentence-factory", mechanic: "drag-assembly",
  },
  {
    id: "spelling-expedition", n: 11, inspired: "abcya", skill: "Writing", skills: ["Writing", "Reading"], klu: ["Inform"],
    title: ["Spelling Expedition", "Expedición de ortografía"], tag: ["Climb the mountain by building words from prefixes, roots and suffixes.", "Escala la montaña formando palabras con prefijos, raíces y sufijos."],
    obj: { "3-5": ["I can build words with prefixes, base words and suffixes and tell what each part means.", "Puedo formar palabras con prefijos, palabras base y sufijos y decir qué significa cada parte."], "6-8": ["I can form academic words from roots, prefixes and suffixes and explain their meaning.", "Puedo formar palabras académicas con raíces, prefijos y sufijos y explicar su significado."] },
    minutes: 8, difficulty: 2, home: true, art: "expedition", module: "spelling-expedition", mechanic: "word-parts",
  },
  {
    id: "word-search-adventure", n: 12, inspired: "abcya", skill: "Reading", skills: ["Reading"], klu: ["Inform"],
    title: ["Word Search Adventure", "Aventura de sopa de letras"], tag: ["Read a clue, find the hidden academic word in a letter grid and uncover a themed scene.", "Lee una pista, encuentra la palabra académica escondida en la sopa de letras y descubre una escena temática."],
    obj: { K: ["I can find a word I see and say what it is.", "Puedo encontrar una palabra que veo y decir qué es."], 1: ["I can find a word and read it.", "Puedo encontrar una palabra y leerla."], "2-3": ["I can read a clue and find the word it tells about.", "Puedo leer una pista y encontrar la palabra que describe."], "3-5": ["I can read a clue, find the word in the letters and use it in a sentence.", "Puedo leer una pista, encontrar la palabra entre las letras y usarla en una oración."], "6-8": ["I can use definition and context clues to find academic words in science, social studies and argument.", "Puedo usar pistas de definición y de contexto para encontrar palabras académicas de ciencias, estudios sociales y argumentación."] },
    minutes: 8, difficulty: 2, home: true, art: "search", module: "word-search-adventure", mechanic: "grid-search",
  },
  {
    id: "story-creator", n: 13, inspired: "abcya", skill: "Writing", skills: ["Writing", "Speaking"], klu: ["Narrate"],
    title: ["Story Creator", "Creador de cuentos"], tag: ["Compose an illustrated story: scenes, characters, dialogue, narration and revision.", "Compón un cuento ilustrado: escenas, personajes, diálogo, narración y revisión."],
    obj: { "3-5": ["I can tell a story with a beginning, middle and end and add what characters say.", "Puedo contar un cuento con inicio, desarrollo y final y añadir lo que dicen los personajes."], "6-8": ["I can write a narrative with a clear problem, events and a resolution, using dialogue.", "Puedo escribir una narración con un problema claro, hechos y una resolución, usando diálogo."] },
    minutes: 10, difficulty: 3, home: true, art: "creator", module: "story-creator", mechanic: "storyboard",
  },
  {
    id: "language-arcade", n: 14, inspired: "abcya", skill: "Integrated", skills: ["Reading", "Listening", "Writing"], klu: ["Inform", "Explain"],
    title: ["Language Arcade", "Arcade del lenguaje"], tag: ["Steer through mazes where solving a language gate opens the way.", "Avanza por laberintos donde resolver un reto de lenguaje abre el camino."],
    obj: { "3-5": ["I can choose the right word or word form to move through each gate.", "Puedo elegir la palabra o la forma correcta para pasar cada puerta."], "6-8": ["I can choose precise words, forms and connectors so each sentence works in its context.", "Puedo elegir palabras, formas y conectores precisos para que cada oración funcione en su contexto."] },
    minutes: 8, difficulty: 2, home: false, art: "arcade", module: "language-arcade", mechanic: "maze-gates",
  },
  {
    id: "escape-room", n: 15, inspired: "original", flagship: true, skill: "Integrated", skills: ["Listening", "Reading", "Speaking", "Writing"], klu: ["Narrate", "Inform", "Explain", "Argue"],
    title: ["Academic Language Escape Room", "Sala de escape de lenguaje académico"], tag: ["Four rooms, four subjects: listen, read evidence, explain aloud and write to unlock each door.", "Cuatro salas, cuatro materias: escucha, lee evidencia, explica en voz alta y escribe para abrir cada puerta."],
    obj: { "3-5": ["I can listen, read for evidence, talk and write to solve a science or social studies mission.", "Puedo escuchar, leer para buscar evidencia, hablar y escribir para resolver una misión de ciencias o estudios sociales."], "6-8": ["I can combine listening, reading evidence, spoken explanation and written argument to complete a multi-step academic mission.", "Puedo combinar la escucha, la lectura de evidencia, la explicación oral y el argumento escrito para completar una misión académica de varios pasos."] },
    minutes: 10, difficulty: 3, home: false, art: "escape", module: "escape-room", mechanic: "locked-rooms",
  },
  {
    id: "word-jeopardy", n: 16, inspired: "jeopardy", flagship: true, skill: "Integrated", skills: ["Reading", "Listening", "Speaking"], klu: ["Inform", "Explain"],
    title: ["Word Jeopardy", "Jeopardy de palabras"], tag: ["Pick a category and a point value, answer the clue and risk a wager on the Daily Double.", "Elige una categoría y un valor, responde la pista y apuesta en el Doble Diario."],
    obj: { "3-5": ["I can read a clue, choose the word or answer that fits, and tell why.", "Puedo leer una pista, elegir la palabra o respuesta que encaja y decir por qué."], "6-8": ["I can use academic vocabulary, grammar and text clues to answer across categories and justify my answer.", "Puedo usar vocabulario académico, gramática y pistas del texto para responder en distintas categorías y justificar mi respuesta."] },
    minutes: 12, difficulty: 2, home: true, art: "jeopardy", module: "word-jeopardy", mechanic: "quiz-board",
  },
  {
    id: "match-mania", n: 17, inspired: "abcya", skill: "Reading", skills: ["Reading", "Listening"], klu: ["Inform"],
    title: ["Match Mania", "Manía de parejas"], tag: ["Flip cards to find pairs: word and picture, word and meaning, word and sentence.", "Voltea tarjetas para hallar parejas: palabra e imagen, palabra y significado, palabra y oración."],
    obj: { K: ["I can match a word and its picture.", "Puedo unir una palabra y su imagen."], 1: ["I can match a word and what it means.", "Puedo unir una palabra y lo que significa."], "2-3": ["I can match words with meanings and sentences.", "Puedo unir palabras con significados y oraciones."], "3-5": ["I can match a word to its picture or meaning and say the pair out loud.", "Puedo unir una palabra con su imagen o su significado y decir la pareja en voz alta."], "6-8": ["I can match academic words to definitions, synonyms and context sentences.", "Puedo unir palabras académicas con definiciones, sinónimos y oraciones de contexto."] },
    minutes: 8, difficulty: 1, home: true, art: "memory", module: "match-mania", mechanic: "memory-pairs",
  },
  {
    id: "mystery-word", n: 18, inspired: "wordle", skill: "Writing", skills: ["Writing", "Reading"], klu: ["Inform"],
    title: ["Mystery Word", "Palabra misteriosa"], tag: ["Use clues and letter feedback to crack the mystery word in six guesses.", "Usa pistas y las señales de las letras para descubrir la palabra misteriosa en seis intentos."],
    obj: { "3-5": ["I can use a meaning clue and letter patterns to spell a school word.", "Puedo usar una pista de significado y patrones de letras para deletrear una palabra escolar."], "6-8": ["I can use morphology, spelling patterns and context to work out an academic word.", "Puedo usar la morfología, los patrones de ortografía y el contexto para descubrir una palabra académica."] },
    minutes: 8, difficulty: 2, home: true, art: "mystery", module: "mystery-word", mechanic: "letter-feedback",
  },
  {
    id: "connector-climb",
    n: 19,
    inspired: "original",
    skill: "Writing",
    skills: ["Writing", "Speaking"],
    klu: ["Explain", "Argue", "Narrate"],
    title: ["Connector Climb", "Escalada de conectores"],
    tag: [
      "Scale the cliff by joining ideas with the connector and punctuation that fit.",
      "Escala el acantilado uniendo ideas con el conector y la puntuación que encajan.",
    ],
    obj: {
      "3-5": [
        "I can join two ideas with because, so, but, and then, first or also to show how they connect.",
        "Puedo unir dos ideas con because, so, but, and then, first o also para mostrar cómo se relacionan.",
      ],
      "6-8": [
        "I can choose connectors such as however, although, therefore and for example to show cause, contrast, sequence and examples, and punctuate them correctly.",
        "Puedo elegir conectores como however, although, therefore y for example para mostrar causa, contraste, secuencia y ejemplos, y puntuarlos correctamente.",
      ],
    },
    minutes: 7,
    difficulty: 2,
    home: false,
    art: "expedition",
    module: "connector-climb",
    mechanic: "cliff-connectors",
  },
  {
    id: "direction-dash",
    n: 20,
    inspired: "original",
    skill: "Listening",
    skills: ["Listening", "Reading"],
    klu: ["Inform"],
    title: ["Direction Dash", "Carrera de instrucciones"],
    tag: [
      "Hear a direction, then act it out: move lab tools and classroom objects to exactly where it says.",
      "Escucha una instrucción y represéntala: mueve materiales del laboratorio y objetos del salón justo adonde dice.",
    ],
    obj: { K: ["I can follow a direction with next to, above and under.", "Puedo seguir una instrucción con next to, above y under."], 1: ["I can follow a direction with left, right and between.", "Puedo seguir una instrucción con left, right y between."], "2-3": ["I can listen to a direction and put things in the right place.", "Puedo escuchar una instrucción y poner las cosas en su lugar."],
      "3-5": [
        "I can listen to a one-step direction and put an object where it says, using next to, under, above and between.",
        "Puedo escuchar una instrucción de un paso y poner un objeto donde dice, usando al lado de, debajo de, encima de y entre.",
      ],
      "6-8": [
        "I can follow two-step and conditional spoken directions that use academic verbs such as place, position and transfer.",
        "Puedo seguir instrucciones orales de dos pasos y condicionales que usan verbos académicos como colocar, ubicar y trasladar.",
      ],
    },
    minutes: 6,
    difficulty: 2,
    home: false,
    art: "quest",
    module: "direction-dash",
    mechanic: "listen-and-place",
  },
  {
    id: "evidence-hunt",
    n: 21,
    inspired: "original",
    skill: "Reading",
    skills: ["Reading", "Writing"],
    klu: ["Argue", "Explain"],
    title: ["Evidence Hunt", "Cacería de evidencia"],
    tag: [
      "Open a case file, find the one sentence that proves the claim and explain how it proves it.",
      "Abre un expediente, encuentra la oración que prueba la afirmación y explica cómo la prueba.",
    ],
    obj: {
      "3-5": [
        "I can find the sentence that proves a claim and tell why, using “This shows … because …”.",
        "Puedo encontrar la oración que prueba una afirmación y decir por qué, usando “This shows … because …”.",
      ],
      "6-8": [
        "I can cite the most relevant text evidence for a claim and explain how it supports the claim in writing.",
        "Puedo citar la evidencia del texto más pertinente para una afirmación y explicar por escrito cómo la apoya.",
      ],
    },
    minutes: 8,
    difficulty: 3,
    home: false,
    art: "detective",
    module: "evidence-hunt",
    mechanic: "evidence-case-file",
  },
  {
    id: "language-expeditions",
    n: 22,
    inspired: "original",
    flagship: true,
    skill: "Integrated",
    skills: ["Listening", "Reading", "Speaking", "Writing"],
    klu: ["Narrate", "Inform", "Explain", "Argue"],
    title: ["Language Expeditions", "Expediciones de lenguaje"],
    tag: [
      "Walk a painted trail through four lands and practice listening, reading, speaking and writing at each stop.",
      "Recorre un sendero ilustrado por cuatro tierras y practica escuchar, leer, hablar y escribir en cada parada.",
    ],
    obj: {
      "3-5": [
        "I can listen for where things are and the main idea, read a sign and a short story in order, tell what I see and how to do something using where words and first, next, last, and write sentences that use because.",
        "Puedo escuchar dónde están las cosas y la idea principal, leer un letrero y un cuento corto en orden, decir lo que veo y cómo hacer algo con palabras de lugar y first, next, last, y escribir oraciones que usen because.",
      ],
      "6-8": [
        "I can follow multi-step spoken directions, use text details and time words to choose evidence and order events, state and explain a choice out loud with reasons, and write a sequenced report and a claim with a reason and evidence.",
        "Puedo seguir indicaciones orales de varios pasos, usar detalles del texto y palabras de tiempo para elegir evidencia y ordenar hechos, decir y explicar una decisión en voz alta con razones, y escribir un informe en secuencia y una afirmación con razón y evidencia.",
      ],
    },
    minutes: 15,
    difficulty: 2,
    home: true,
    art: "expedition",
    module: "language-expeditions",
    mechanic: "four-land-expedition",
  },
  {
    id: "conversation-crossroads", n: 23, inspired: "original", flagship: true,
    skill: "Speaking", skills: ["Speaking", "Reading", "Writing"], klu: ["Explain", "Argue"],
    title: ["Conversation Crossroads", "Encrucijadas de conversación"],
    tag: ["Navigate a real group conversation: understand a partner, choose a useful reply, then create your own.", "Participa en una conversación de grupo: comprende a un compañero, elige una respuesta útil y luego crea la tuya."],
    obj: {
      "3-5": ["I can ask for clarification, build on an idea, and explain a different view politely.", "Puedo pedir aclaraciones, ampliar una idea y explicar otra opinión con respeto."],
      "6-8": ["I can interpret a partner's point and respond with clarification, evidence, or a respectful challenge.", "Puedo interpretar la idea de un compañero y responder con aclaración, evidencia o una objeción respetuosa."],
    },
    minutes: 12, difficulty: 2, home: true, art: "strategy", module: "conversation-crossroads", mechanic: "dialogue-branches",
  },
  {
    // A full-3D flagship for Kindergarten to Grade 3 (also open to 3-5 and 6-8 with more look-alikes). The words of
    // the call decide what Pip's crane lifts, so swapping in trivia breaks the game. Spanish is an unreviewed draft.
    id: "lantern-harbor", n: 24, inspired: "original", flagship: true,
    skill: "Speaking", skills: ["Speaking", "Reading"], klu: ["Inform"],
    title: ["Lantern Harbor", "Puerto de los faroles"],
    tag: ["Guide the crane with exact words: size, color, thing and place. A vague call lifts the wrong cargo.", "Guía la grúa con palabras exactas: tamaño, color, cosa y lugar. Una llamada vaga levanta la carga equivocada."],
    obj: {
      K: ["I can name a color or a thing so my friend finds the right one.", "Puedo decir un color o una cosa para que mi amigo encuentre la correcta."],
      1: ["I can use a size, color or place word to tell which one.", "Puedo usar una palabra de tamaño, color o lugar para decir cuál es."],
      "2-3": ["I can describe one thing with size, color, “with…” and place words so it can't be mixed up.", "Puedo describir una cosa con palabras de tamaño, color, “con…” y lugar para que no se confunda."],
      "3-5": ["I can use just enough describing words, in English order, to pick out one thing.", "Puedo usar las palabras descriptivas justas, en el orden del inglés, para señalar una sola cosa."],
      "6-8": ["I can build a precise noun phrase with modifiers and a place phrase so only one thing fits.", "Puedo construir una frase nominal precisa con modificadores y una frase de lugar para que solo encaje una cosa."],
    },
    levels: {
      A: { name: ["Starter", "Inicial"], blurb: ["Picture tiles, Spanish help and Pip's voice are on. Things that fit your call glow. Three hints a night.", "Fichas con imágenes, ayuda en español y la voz de Pip. Las cosas que encajan con tu llamada brillan. Tres pistas por noche."] },
      B: { name: ["Core", "Base"], blurb: ["Word tiles with small pictures. You see how many things fit your call. Two hints a night.", "Fichas de palabras con imágenes pequeñas. Ves cuántas cosas encajan con tu llamada. Dos pistas por noche."] },
      C: { name: ["Stretch", "Reto"], blurb: ["Word tiles only, in the order you tap them, and English word order counts. A call that fits several things costs a spark. One hint a night.", "Solo fichas de palabras, en el orden en que las tocas, y cuenta el orden del inglés. Una llamada que encaja con varias cosas cuesta una chispa. Una pista por noche."] },
    },
    minutes: 12, difficulty: 1, home: true, art: "harbor", module: "lantern-harbor", mechanic: "describe-to-deliver",
  },
  {
    // A full-3D flagship for every band. The truth of the comparison sentence decides what happens (a true sentence that
    // tells the twins apart sends them home, a false one lets a wave in), so the language IS the mechanic. Spanish is an
    // unreviewed draft.
    id: "tidepool-twins", n: 25, inspired: "original", flagship: true,
    skill: "Reading", skills: ["Reading", "Writing"], klu: ["Explain"],
    title: ["Tidepool Twins", "Gemelos de la poza"],
    tag: ["The gull keeps mixing up look-alike sea animals. Build a true comparison sentence to send each one home. A false one lets a wave in.", "La gaviota confunde animales marinos parecidos. Arma una comparación verdadera para mandar a cada uno a casa. Una falsa deja entrar una ola."],
    obj: {
      K: ["I can say which one is bigger or smaller.", "Puedo decir cuál es más grande o más pequeño."],
      1: ["I can compare two animals with bigger, smaller, faster, slower, more legs or fewer legs.", "Puedo comparar dos animales con más grande, más pequeño, más rápido, más lento, más patas o menos patas."],
      "2-3": ["I can compare with -er words and with more (more colorful), and use both … but to say what is the same and what is different.", "Puedo comparar con palabras con -er y con more (more colorful), y usar both … but para decir qué es igual y qué es diferente."],
      "3-5": ["I can use comparatives, superlatives (the biggest, the most arms) and whereas or however to tell things apart.", "Puedo usar comparativos, superlativos (el más grande, la mayor cantidad de brazos) y whereas o however para distinguir cosas."],
      "6-8": ["I can choose precise comparatives and superlatives (fewer, less, the most) and contrast two ideas with whereas or however.", "Puedo elegir comparativos y superlativos precisos (fewer, less, the most) y contrastar dos ideas con whereas o however."],
    },
    levels: {
      A: { name: ["Starter", "Inicial"], blurb: ["Picture tiles, Spanish help and the gull's voice are on. The sentence frame is built for you and tiles that could make a true sentence glow. Three free hints a round.", "Fichas con imágenes, ayuda en español y la voz de la gaviota. La estructura de la oración ya está armada y brillan las fichas que pueden formar una oración verdadera. Tres pistas gratis por ronda."] },
      B: { name: ["Core", "Base"], blurb: ["Word tiles in the same sentence frames. Only the comparing words glow, after both names are in. Two free hints a round.", "Fichas de palabras en las mismas estructuras. Solo brillan las palabras para comparar, después de poner los dos nombres. Dos pistas gratis por ronda."] },
      C: { name: ["Stretch", "Reto"], blurb: ["Build the whole sentence yourself in any order: you place than, is and but too, and some tiles are not real English. No glow. A hint costs a shell.", "Arma toda la oración tú solo en cualquier orden: también pones than, is y but, y algunas fichas no son inglés correcto. Nada brilla. Una pista cuesta una concha."] },
    },
    minutes: 14, difficulty: 1, home: true, art: "tidepool", module: "tidepool-twins", mechanic: "compare-to-sort",
  },
  {
    // A full-3D Narrate game for Kindergarten up. Mabel the owl baker does the steps in the order the student's time
    // words say, so a wrong time word bakes a flat loaf: the language is the mechanic. Spanish is an unreviewed draft.
    id: "moonlight-bakery", n: 26, inspired: "original", flagship: true,
    skill: "Speaking", skills: ["Speaking", "Writing", "Listening"], klu: ["Narrate"],
    title: ["Moonlight Bakery", "La panadería de la luna"],
    tag: ["Tell a sleepy owl baker the steps with time words. Mabel does exactly what your words say, in that order.", "Dile los pasos a una búho panadera con sueño usando palabras de tiempo. Mabel hace exactamente lo que dicen tus palabras, en ese orden."],
    obj: {
      K: ["I can tell the steps in order with first, next and last.", "Puedo decir los pasos en orden con primero, después y por último."],
      1: ["I can tell four steps in order with first, next, then and last.", "Puedo decir cuatro pasos en orden con primero, después, luego y por último."],
      "2-3": ["I can tell steps in order with after that and finally, and retell what happened in the past.", "Puedo decir pasos en orden con después de eso y finalmente, y contar en pasado lo que pasó."],
      "3-5": ["I can tell steps in order, show two steps at the same time with meanwhile or while, and retell with before and after.", "Puedo decir pasos en orden, mostrar dos pasos al mismo tiempo con mientras tanto o mientras, y contarlo con antes y después."],
      "6-8": ["I can sequence a process with transitions, show steps that happen at the same time, and write a retell with before and after + -ing clauses.", "Puedo ordenar un proceso con transiciones, mostrar pasos simultáneos y escribir un relato con antes de y después de + -ing."],
    },
    levels: {
      A: { name: ["Starter", "Inicial"], blurb: ["Picture steps, Spanish help and Mabel's voice are on. The time word that fits glows softly. Three recipe peeks a night.", "Pasos con imágenes, ayuda en español y la voz de Mabel. La palabra de tiempo que encaja brilla suavemente. Tres miradas a la receta por noche."] },
      B: { name: ["Core", "Base"], blurb: ["Word tiles only. Only First glows at the start. Two recipe peeks a night.", "Solo fichas de palabras. Solo Primero brilla al empezar. Dos miradas a la receta por noche."] },
      C: { name: ["Stretch", "Reto"], blurb: ["Word tiles only, no glow. Move sentences anywhere: Mabel follows the time words, not the list. One peek costs two.", "Solo fichas de palabras, sin brillo. Mueve las oraciones a cualquier lugar: Mabel sigue las palabras de tiempo, no la lista. Una mirada cuesta dos."] },
    },
    minutes: 14, difficulty: 1, home: true, art: "bakery", module: "moonlight-bakery", mechanic: "narrate-to-bake",
  },
];

export const GAME = Object.fromEntries(GAMES.map((g) => [g.id, g]));
export const FLAGSHIPS = GAMES.filter((g) => g.flagship).map((g) => g.id);

/** Multi-game learning pathways: a sequence that moves from word to sentence to text to transfer. */
export const PATHWAYS = [
  { id: "academic-words", title: ["Academic words week", "Semana de palabras académicas"], blurb: ["Learn the words, hear them, then spell and find them.", "Aprende las palabras, escúchalas y luego deletréalas y encuéntralas."], ids: ["vocab-quest", "word-bingo", "spelling-expedition", "word-search-adventure"] },
  { id: "sentence-builders", title: ["Sentence builders", "Constructores de oraciones"], blurb: ["Sort the parts, fix the errors, then build whole sentences.", "Clasifica las partes, corrige los errores y construye oraciones completas."], ids: ["grammar-jungle", "sentence-factory", "sentence-strategy"] },
  { id: "story-explorers", title: ["Story explorers", "Exploradores de cuentos"], blurb: ["Hear a story, find the clues, retell it and make your own.", "Escucha un cuento, busca las pistas, vuelve a contarlo y crea el tuyo."], ids: ["read-along-theater", "story-detective", "story-world", "story-creator"] },
  { id: "speak-up", title: ["Speak-up studio", "Estudio para hablar"], blurb: ["Hear the sounds, echo a model and explain out loud.", "Oye los sonidos, haz eco de un modelo y explica en voz alta."], ids: ["sound-word-studio", "fluency-echo", "escape-room"] },
  { id: "conversation-builders", title: ["Conversation builders", "Constructores de conversación"], blurb: ["Practice a response, support it with evidence, then use it in a new conversation.", "Practica una respuesta, apóyala con evidencia y úsala en otra conversación."], ids: ["fluency-echo", "conversation-crossroads", "evidence-hunt"] },
];

/** Achievements that mean something: each names the language behavior it recognizes. */
export const ACHIEVEMENTS = [
  { id: "first-game", icon: "star", name: ["First game finished", "Primer juego completado"], means: ["You finished a whole language game.", "Terminaste un juego de lenguaje completo."] },
  { id: "evidence-finder", icon: "detective", name: ["Evidence finder", "Buscador de evidencia"], means: ["You backed an inference with evidence from the text.", "Respaldaste una inferencia con evidencia del texto."] },
  { id: "careful-reviser", icon: "writing", name: ["Careful reviser", "Revisor cuidadoso"], means: ["You fixed your work after feedback in three different rounds.", "Corregiste tu trabajo después de recibir comentarios en tres rondas distintas."] },
  { id: "independent-builder", icon: "sparkle", name: ["Independent builder", "Constructor independiente"], means: ["You finished a game in Expanding mode with no help opened.", "Terminaste un juego en modo Ampliando sin abrir ayuda."] },
  { id: "transfer-writer", icon: "reading", name: ["Transfer writer", "Escritor que transfiere"], means: ["You used a game's language on your own in a short written transfer task.", "Usaste el lenguaje de un juego por tu cuenta en una tarea escrita de transferencia."] },
  { id: "four-skills", icon: "growth", name: ["Four-skill explorer", "Explorador de cuatro destrezas"], means: ["You played games in Listening, Reading, Speaking and Writing.", "Jugaste en Escuchar, Leer, Hablar y Escribir."] },
  { id: "pathway-complete", icon: "road", name: ["Pathway finisher", "Quien termina recorridos"], means: ["You finished every game in a pathway.", "Terminaste todos los juegos de un recorrido."] },
];
