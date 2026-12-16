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
      blurb: "See how a sentence works. Try it. Say or write your own idea. Then use it in another activity.",
      blurbEs: "Mira cómo funciona una oración. Pruébalo. Di o escribe tu propia idea. Luego úsala en otra actividad.",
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
        "Listen to three picture books. Answer questions out loud. Retell the story with cards. This is not a test.",
      blurbEs:
        "Escucha tres libros con dibujos. Contesta preguntas en voz alta. Cuenta la historia con tarjetas. Esto no es una prueba.",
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
        "Listen, read, speak and draw about science, math, community, arts and music.",
      blurbEs:
        "Escucha, lee, habla y dibuja sobre ciencias, matemáticas, comunidad, arte y música.",
    },
    {
      id: "phonics",
      icon: "sparkle",
      tag: "Phonics Game",
      tagEs: "Juego de fonética",
      title: "Sound Builder game",
      es: "Juego Construye con sonidos",
      blurb: "Hear the sounds. Build the word with tiles. Grow three gardens.",
      blurbEs: "Escucha los sonidos. Forma la palabra con fichas. Cultiva tres jardines.",
    },
    {
      id: "progression",
      icon: "level",
      tag: "Levels 1 to 3",
      tagEs: "Niveles 1 a 3",
      title: "Phonics Word-Builder",
      es: "Constructor de palabras",
      blurb: "Tap each sound. Put the sounds together. Build words, one level at a time.",
      blurbEs: "Toca cada sonido. Une los sonidos. Forma palabras, un nivel a la vez.",
    },
    {
      id: "swap",
      icon: "retry",
      tag: "Change one sound",
      tagEs: "Cambia un sonido",
      title: "Sound Swap",
      es: "Cambia el sonido",
      blurb: "Change hat to cat to cap. Hear the new word. Tap the sound that changes. Pick the block.",
      blurbEs: "Cambia hat a cat y a cap. Escucha la palabra nueva. Toca el sonido que cambia. Elige el bloque.",
    },
    {
      id: "rhyme",
      icon: "listening",
      tag: "Rhymes & Beats",
      tagEs: "Rimas y ritmo",
      title: "Rhyme & Rhythm Pond",
      es: "Estanque de rimas y ritmo",
      blurb: "Match pictures that rhyme and the frog hops. Or clap the beats in a word.",
      blurbEs: "Une dibujos que riman y la rana salta. O da palmadas por cada sílaba de una palabra.",
    },
    {
      id: "words",
      icon: "words",
      tag: "80 Picture Cards",
      tagEs: "80 Tarjetas",
      title: "Picture word cards",
      es: "Tarjetas de palabras con dibujos",
      blurb: "Tap a picture to hear the word. Or play Listen & Find. You can turn on Spanish.",
      blurbEs: "Toca un dibujo para oír la palabra. O juega a Escucha y encuentra. Puedes activar el español.",
    },
    {
      id: "sight-words",
      icon: "star",
      tag: "Words You See a Lot",
      tagEs: "Palabras que ves mucho",
      title: "Sight Word Treasures",
      es: "Tesoros de palabras",
      blurb: "Hear sight words in sentences. Play Treasure Hunt to get stars.",
      blurbEs: "Escucha palabras frecuentes en oraciones. Juega a la búsqueda del tesoro para ganar estrellas.",
    },
    {
      id: "sentences",
      icon: "writing",
      tag: "Build & Print",
      tagEs: "Crea e imprime",
      title: "Sentence & Story Maker",
      es: "Creador de oraciones e historias",
      blurb: "Tap pictures to build a sentence. Pepita reads it. Print a writing page.",
      blurbEs: "Toca dibujos para formar una oración. Pepita la lee. Imprime una hoja para escribir.",
    },
    {
      id: "picture-writing",
      icon: "writing",
      tag: "Say · Build · Write",
      tagEs: "Di · Construye · Escribe",
      title: "Picture to Sentence",
      es: "Del dibujo a la oración",
      blurb: "Say your idea. Build it with picture words. Then write it. Your work goes in your writing book.",
      blurbEs: "Di tu idea. Fórmala con palabras y dibujos. Luego escríbela. Tu trabajo va a tu libro de escritura.",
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
    blurb: "See how your mouth makes each sound. Put sounds together. Spin 3D word cubes. Read a story.",
    blurbEs: "Mira cómo tu boca hace cada sonido. Une los sonidos. Gira cubos de palabras en 3D. Lee un cuento.",
  });
  if (band !== "K")
    list.push({
      id: "phonics-path",
      href: "science-of-reading/path",
      icon: "reading",
      tag: "Sound Lessons",
      tagEs: "Lecciones de sonidos",
      title: "Phonics Path: Levels 1 to 3",
      es: "Ruta de fonética: niveles 1 a 3",
      blurb: "Short lessons. Learn one sound pattern at a time. Build, sort, spell and read.",
      blurbEs:
        "Lecciones cortas. Aprende un patrón de sonido a la vez. Forma, clasifica, deletrea y lee.",
    });
  list.push(
    {
      id: "twr",
      href: "twr",
      icon: "writing",
      tag: "Build Sentences",
      tagEs: "Forma oraciones",
      title: "TWR: Say and write sentences",
      es: "TWR: di y escribe oraciones",
      blurb: "Build a strong sentence, one step at a time. Pepita reads every word.",
      blurbEs: "Forma una buena oración, un paso a la vez. Pepita lee cada palabra.",
    },
    {
      id: "grammar",
      href: "grammar",
      icon: "writing",
      tag: "Grammar",
      tagEs: "Gramática",
      title: "Grammar lessons",
      es: "Lecciones de gramática",
      blurb: "Eight picture lessons for your grade. See it. Sort it. Build it. Write it.",
      blurbEs: "Ocho lecciones con dibujos para tu grado. Mira. Clasifica. Forma. Escribe.",
    },
    {
      id: "choice-boards",
      href: "choice-boards",
      icon: "grid",
      tag: "3-in-a-Row",
      tagEs: "3 en línea",
      title: "Choice Boards",
      es: "Tableros de opciones",
      blurb: "Pick three squares in a row. Listen, talk, draw and make things with a grown-up.",
      blurbEs: "Elige tres cuadros en línea. Escucha, habla, dibuja y crea con un adulto.",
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
    blurb: "For new English learners. Letters, sounds and first words, one step at a time.",
    blurbEs: "Para quienes empiezan a aprender inglés. Letras, sonidos y primeras palabras, un paso a la vez.",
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
      "Say your idea. Build a sentence. Then write it.",
      "Di tu idea. Forma una oración. Luego escríbela.",
    ],
    ids: ["sentences", "picture-writing", "twr", "grammar"],
  },
  {
    id: "subjects",
    icon: "worlds",
    tone: "listening",
    nav: ["Subjects", "Materias"],
    title: ["Talk about school subjects", "Habla de las materias de la escuela"],
    intro: [
      "Listen, read, speak and draw about science, math, community and arts.",
      "Escucha, lee, habla y dibuja sobre ciencias, matemáticas, comunidad y arte.",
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
