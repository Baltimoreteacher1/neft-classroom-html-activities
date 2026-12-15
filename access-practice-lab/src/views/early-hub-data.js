// The extra pages a K–3 band offers beside the four skills (src/views/early-hub.js lists them).
// Each row: { id, href?, icon, tag, tagEs, title, es, blurb, blurbEs }. A row with no `href` opens /early/<id>.

/** Extra pages for a band: [{ id, title, es, blurb, blurbEs, icon, tag, tagEs }] in the order the home lists them. */
export function extrasFor(band) {
  const list = [];
  if (band === "2-3")
    list.push({
      id: "learn",
      href: "learn",
      icon: "bulb",
      tag: "6 Guided Lessons",
      tagEs: "6 lecciones guiadas",
      title: "Interactive Learn Hub",
      es: "Centro interactivo de aprendizaje",
      blurb: "Notice a language move, try it, write or say your own idea, and take it into another activity.",
      blurbEs: "Observa un recurso del lenguaje, pruébalo, escribe o di tu idea y úsala en otra actividad.",
    });
  if (band === "K")
    list.push({
      id: "story",
      icon: "reading",
      tag: "3 Picture Books",
      tagEs: "3 Libros ilustrados",
      title: "Story Time Library",
      es: "Biblioteca Hora del cuento",
      blurb:
        "Three read-aloud picture books with spoken questions and retell cards. Not a computer test.",
      blurbEs:
        "Tres libros ilustrados para leer en voz alta con preguntas y tarjetas para volver a contar. No es un examen.",
    });
  list.push(
    {
      id: "discover",
      icon: "worlds",
      tag: "Science · Math · Arts",
      tagEs: "Ciencias · Mate · Arte",
      title: "Wonder Worlds: Subjects",
      es: "Mundos de asombro: Materias",
      blurb:
        "Listen, read, speak, and draw across Science, Math, Community, and Arts & Music.",
      blurbEs:
        "Escucha, lee, habla y dibuja en Ciencias, Matemáticas, Comunidad y Arte y Música.",
    },
    {
      id: "phonics",
      icon: "sparkle",
      tag: "Phonics Game",
      tagEs: "Juego de fonética",
      title: "Sound Builder game",
      es: "Juego Construye con sonidos",
      blurb: "Hear the sounds, build the word with tiles, and grow three themed gardens.",
      blurbEs: "Escucha los sonidos, forma la palabra con fichas y haz crecer tres huertos.",
    },
    {
      id: "progression",
      icon: "level",
      tag: "Levels 1 to 3",
      tagEs: "Niveles 1 a 3",
      title: "Phonics Word-Builder",
      es: "Constructor de palabras",
      blurb: "Tap each sound, blend the sounds, and build words one level at a time.",
      blurbEs: "Toca cada sonido, únelos y forma palabras, un nivel a la vez.",
    },
    {
      id: "swap",
      icon: "retry",
      tag: "Change one sound",
      tagEs: "Cambia un sonido",
      title: "Sound Swap",
      es: "Cambia el sonido",
      blurb: "Turn hat into cat into cap: hear the new word, tap the sound that changes, pick the block.",
      blurbEs: "Convierte hat en cat y cat en cap: escucha la palabra nueva, toca el sonido que cambia y elige la ficha.",
    },
    {
      id: "rhyme",
      icon: "listening",
      tag: "Rhymes & Beats",
      tagEs: "Rimas y ritmo",
      title: "Rhyme & Rhythm Pond",
      es: "Estanque de rimas y ritmo",
      blurb: "Match rhyming pictures to hop the frog, or clap the syllables in a word.",
      blurbEs: "Empareja dibujos que riman para hacer saltar a la rana, o aplaude las sílabas.",
    },
    {
      id: "words",
      icon: "words",
      tag: "80 Picture Cards",
      tagEs: "80 Tarjetas",
      title: "Picture word cards",
      es: "Tarjetas de palabras con dibujos",
      blurb: "Tap a picture to hear the word, or play Listen & Find. Spanish word optional.",
      blurbEs: "Toca un dibujo para escuchar la palabra, o juega Escucha y busca. Español opcional.",
    },
    {
      id: "sight-words",
      icon: "star",
      tag: "High-Frequency",
      tagEs: "Uso frecuente",
      title: "Sight Word Treasures",
      es: "Tesoros de palabras",
      blurb: "Hear sight words in real sentences and play Treasure Hunt to collect stars.",
      blurbEs: "Escucha palabras frecuentes en oraciones reales y juega Búsqueda del tesoro.",
    },
    {
      id: "sentences",
      icon: "writing",
      tag: "Build & Print",
      tagEs: "Crea e imprime",
      title: "Sentence & Story Maker",
      es: "Creador de oraciones e historias",
      blurb: "Tap picture tiles to build a sentence, hear Pepita read it, and print a writing sheet.",
      blurbEs: "Toca fichas con dibujos para formar una oración, escúchala e imprime tu hoja.",
    },
    {
      id: "picture-writing",
      icon: "writing",
      tag: "Say · Build · Write",
      tagEs: "Di · Construye · Escribe",
      title: "Picture to Sentence",
      es: "Del dibujo a la oración",
      blurb: "Say your idea, build it with picture words, then write it. Finished pieces go in your writing book.",
      blurbEs: "Di tu idea, constrúyela con palabras con dibujos y escríbela. Lo terminado va a tu libro de escritura.",
    },
  );
  list.push({
    id: "sor-k2-studio",
    href: band === "K" ? "science-of-reading/k" : band === "1" ? "science-of-reading/1" : "science-of-reading/2",
    icon: "sparkle",
    tag: "3D + Mouth Coach",
    tagEs: "3D + sonidos vivos",
    title:
      band === "K"
        ? "Science of Reading: Kindergarten Studio"
        : band === "1"
          ? "Science of Reading: Grade 1 Studio"
          : "Science of Reading: Grade 2 Studio",
    es:
      band === "K"
        ? "Ciencia de la lectura: estudio de Kínder"
        : band === "1"
          ? "Ciencia de la lectura: estudio de 1.º grado"
          : "Ciencia de la lectura: estudio de 2.º grado",
    blurb: "See how your mouth makes each sound, slide sounds together, spin 3D word cubes, and read a story.",
    blurbEs: "Mira cómo tu boca forma cada sonido, une sonidos, gira cubos 3D de palabras y lee un cuento.",
  });
  if (band !== "K")
    list.push({
      id: "phonics-path",
      href: "science-of-reading/path",
      icon: "reading",
      tag: "Structured Phonics",
      tagEs: "Fonética guiada",
      title: "Phonics Path: Levels 1 to 3",
      es: "Ruta de fonética: niveles 1 a 3",
      blurb: "Short lessons that teach one sound pattern at a time: build, sort, spell and read.",
      blurbEs:
        "Lecciones cortas que enseñan un patrón de sonidos a la vez: construye, clasifica, deletrea y lee.",
    });
  list.push(
    {
      id: "twr",
      href: "twr",
      icon: "writing",
      tag: "Sentence Craft",
      tagEs: "Oraciones",
      title: "TWR: Say and write sentences",
      es: "TWR: di y escribe oraciones",
      blurb: "Short activities that build a strong sentence, one skill at a time. Pepita reads every word.",
      blurbEs: "Actividades cortas que construyen una oración fuerte, una destreza a la vez. Pepita lee cada palabra.",
    },
    {
      id: "grammar",
      href: "grammar",
      icon: "writing",
      tag: "Grammar",
      tagEs: "Gramática",
      title: "Grammar lessons",
      es: "Lecciones de gramática",
      blurb: "Eight picture lessons for your grade. See it, sort it, build it, then write it.",
      blurbEs: "Ocho lecciones con dibujos para tu grado. Míralo, clasifícalo, ármalo y escríbelo.",
    },
    {
      id: "choice-boards",
      href: "choice-boards",
      icon: "grid",
      tag: "3-in-a-Row",
      tagEs: "3 en línea",
      title: "Choice Boards",
      es: "Tableros de opciones",
      blurb: "Pick three squares in a row: listen, talk, draw and make, with a grown-up.",
      blurbEs: "Elige tres casillas en línea: escucha, habla, dibuja y crea, con un adulto.",
    },
    {
      id: "talk-table",
      href: "talk-table",
      icon: "conversation",
      tag: "Daily Prompt",
      tagEs: "Pregunta diaria",
      title: "Talk Table",
      es: "Mesa de conversación",
      blurb: "One question a night in English and Spanish to talk about together.",
      blurbEs: "Una pregunta cada noche en inglés y español para conversar juntos.",
    },
    {
      id: "family",
      icon: "families",
      tag: "No Screen Needed",
      tagEs: "Sin pantalla",
      title: "Family time",
      es: "Tiempo en familia",
      blurb: "12 short talk-and-play activities for home in English and Spanish.",
      blurbEs: "12 actividades cortas para hablar y jugar en casa en inglés y español.",
    },
  );
  list.push({
    id: "city-simulation",
    href: "simulations/city-that-stopped-talking",
    icon: "worlds",
    tag: "Look · Choose · Tell",
    tagEs: "Mira · Elige · Cuenta",
    title: "The City That Stopped Talking",
    es: "La ciudad que dejó de hablar",
    blurb: band === "K"
      ? "Explore the square with a grown-up, find two clues, and tell how neighbors can share news."
      : "Find two clues in City Square, choose how to help, and explain your idea.",
    blurbEs: band === "K"
      ? "Explora la plaza con un adulto, encuentra dos pistas y cuenta cómo pueden compartir noticias los vecinos."
      : "Encuentra dos pistas en la plaza, elige cómo ayudar y explica tu idea.",
  });
  list.push({
    id: "essentials",
    href: "essentials",
    icon: "star",
    tag: "18 short lessons",
    tagEs: "18 lecciones cortas",
    title: "English Essentials",
    es: "Inglés esencial",
    blurb: "For new English learners: letters, sounds and first words, one step at a time.",
    blurbEs: "Para quienes empiezan inglés: letras, sonidos y primeras palabras, paso a paso.",
  });
  return list;
}

/**
 * How the band home groups its pages. Every id `extrasFor(band)` can return belongs to exactly one group (a test
 * pins that), so regrouping never hides a destination. `lead` is the one big card of a featured group.
 */
export const HOME_GROUPS = [
  {
    id: "phonics",
    icon: "sparkle",
    tone: "teal",
    nav: ["Phonics", "Fonética"],
    title: ["Phonics: sounds and words", "Fonética: sonidos y palabras"],
    intro: [
      "Hear the sounds, build words, and play with rhymes.",
      "Escucha los sonidos, forma palabras y juega con rimas.",
    ],
    lead: "phonics",
    ids: ["phonics", "sor-k2-studio", "progression", "swap", "phonics-path", "words", "sight-words", "rhyme", "essentials"],
  },
  {
    id: "read",
    icon: "reading",
    tone: "reading",
    nav: ["Read", "Lee"],
    title: ["Read and listen", "Lee y escucha"],
    intro: [
      "Stories to hear, read, and talk about.",
      "Cuentos para escuchar, leer y conversar.",
    ],
    ids: ["story", "learn", "city-simulation"],
  },
  {
    id: "write",
    icon: "writing",
    tone: "writing",
    nav: ["Write", "Escribe"],
    title: ["Talk and write", "Habla y escribe"],
    intro: [
      "Say your idea, build a sentence, then write it.",
      "Di tu idea, forma una oración y escríbela.",
    ],
    ids: ["sentences", "picture-writing", "twr", "grammar"],
  },
  {
    id: "subjects",
    icon: "worlds",
    tone: "listening",
    nav: ["Subjects", "Materias"],
    title: ["Language across school subjects", "Lenguaje en todas las materias"],
    intro: [
      "Connect listening, reading, speaking, and drawing to Science, Math, Community, and Arts.",
      "Conecta escuchar, leer, hablar y dibujar con Ciencias, Matemáticas, Comunidad y Arte.",
    ],
    ids: ["discover"],
  },
  {
    id: "together",
    icon: "families",
    tone: "gold",
    nav: ["Together", "En familia"],
    title: ["Play and talk together", "Jueguen y conversen juntos"],
    intro: [
      "Games and questions to share with a grown-up.",
      "Juegos y preguntas para compartir con un adulto.",
    ],
    ids: ["choice-boards", "talk-table", "family"],
  },
];
