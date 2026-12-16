// Four-Domain Quests for Grades 3-5. Content is English-first (it is English practice); every direction, question
// gloss, feedback line and partner reply has authored Spanish. Shapes are checked by validateQuest() in model.js.
//   pale-plants      Science · Explain   (plants need light to make food; leaves grown in the dark turn pale)
//   ant-grasshopper  ELA · Narrate       (retelling an Aesop fable in order, with its lesson)
export default [
  {
    id: "pale-plants",
    band: "3-5",
    area: "Science",
    areaEs: "Ciencias",
    klu: "Explain",
    title: "The Mystery of the Pale Plants",
    titleEs: "El misterio de las plantas pálidas",
    situation:
      "Your class grew bean plants in three places. Some plants look sick. Find out why, then explain it.",
    situationEs:
      "Tu clase sembró frijoles en tres lugares. Algunas plantas se ven enfermas. Descubre por qué y luego explícalo.",
    goal: "Explain what plants need to grow, using words you heard and evidence you read.",
    goalEs:
      "Explica lo que necesitan las plantas para crecer, con palabras que escuchaste y evidencia que leíste.",
    scene: "garden",
    listen: {
      speaker: ["Ms. Rivera, science teacher", "La maestra Rivera, de ciencias"],
      script: [
        "Good morning, scientists. Two weeks ago, we planted bean seeds in three places.",
        "We put the first pots by the sunny window and gave them water every day. Those plants are tall and green, with healthy leaves.",
        "We put the second pots in the dark closet. We gave them water too. Those plants are tall and thin, but their leaves are pale yellow.",
        "We did not water the third pots by the window. Those plants wilted and fell over.",
        "Here is the big idea. Leaves use sunlight to make food for the plant. Without light, a plant cannot make enough food.",
      ],
      question: [
        "Why are the leaves in the closet pale yellow?",
        "¿Por qué las hojas del clóset son de color amarillo pálido?",
      ],
      options: [
        {
          id: "water",
          text: "They did not get any water.",
          es: "No recibieron agua.",
          feedback: [
            "Listen again: Ms. Rivera says the closet plants got water too. The plants with no water wilted.",
            "Escucha otra vez: la maestra Rivera dice que las plantas del clóset también recibieron agua. Las plantas sin agua se marchitaron.",
          ],
        },
        {
          id: "light",
          text: "They did not get sunlight to make food.",
          es: "No recibieron luz del sol para hacer alimento.",
        },
        {
          id: "late",
          text: "They were planted too late.",
          es: "Se sembraron muy tarde.",
          feedback: [
            "All the seeds were planted at the same time, two weeks ago. Listen for what was different about the closet.",
            "Todas las semillas se sembraron al mismo tiempo, hace dos semanas. Escucha qué era diferente en el clóset.",
          ],
        },
        {
          id: "cold",
          text: "The closet was too cold.",
          es: "El clóset estaba muy frío.",
          feedback: [
            "Ms. Rivera never talks about how warm or cold it was. Listen for what the closet does not have.",
            "La maestra Rivera nunca habla de la temperatura. Escucha qué es lo que no hay en el clóset.",
          ],
        },
      ],
      answer: "light",
      hints: [
        [
          "Three places, three results. Which place is the closet?",
          "Tres lugares, tres resultados. ¿Cuál lugar es el clóset?",
        ],
        [
          "The closet plants got water too, so water is not the reason.",
          "Las plantas del clóset también recibieron agua, así que el agua no es la razón.",
        ],
        [
          "Listen to the big idea at the end: what do leaves use to make food?",
          "Escucha la idea principal al final: ¿qué usan las hojas para hacer alimento?",
        ],
      ],
      minCatch: 4,
      catch: [
        { w: "sunlight", said: true, meaning: "light that comes from the sun", es: "luz del sol" },
        {
          w: "leaves",
          said: true,
          meaning: "the flat green parts of a plant",
          es: "hojas",
          alt: ["leaf"],
        },
        { w: "soil", said: false },
        { w: "healthy", said: true, meaning: "strong and well, not sick", es: "sano, saludable" },
        { w: "pale", said: true, meaning: "light in color, not bright", es: "pálido (cognado)" },
        { w: "flower", said: false },
        {
          w: "wilted",
          said: true,
          meaning: "got soft and bent over from no water",
          es: "se marchitó",
          alt: ["wilt"],
        },
        {
          w: "food",
          said: true,
          meaning: "what a living thing uses for energy",
          es: "alimento, comida",
        },
        { w: "cold", said: false },
      ],
    },
    speak: {
      partner: {
        name: "Amir",
        role: ["your lab partner", "tu compañero de laboratorio"],
        accent: "#C8553D",
      },
      setting: [
        "At the science table, planning your lab report",
        "En la mesa de ciencias, planeando su informe",
      ],
      turns: [
        {
          ask: [
            "What happened to the plants in the closet?",
            "¿Qué les pasó a las plantas del clóset?",
          ],
          frames: [
            { text: "The plants in the closet have ___ leaves.", move: "describe" },
            { text: "In the closet, the leaves turned ___.", move: "describe" },
          ],
          model: "In the closet, the leaves turned pale yellow.",
          modelEs: "En el clóset, las hojas se pusieron de color amarillo pálido.",
          targets: ["pale", "leaves", "yellow"],
          reply: {
            strong: [
              "That matches what Ms. Rivera said.",
              "Eso coincide con lo que dijo la maestra Rivera.",
            ],
            some: [
              "I think so too. Can you say it with one of our words, like pale or leaves?",
              "Yo también lo creo. ¿Puedes decirlo con una de nuestras palabras, como pale o leaves?",
            ],
          },
          wordReplies: {
            pale: [
              "Pale, yes. Light yellow, not bright green.",
              "Pale, sí. Amarillo claro, no verde brillante.",
            ],
            leaves: ["Right, the leaves show it first.", "Así es, las hojas lo muestran primero."],
          },
        },
        {
          ask: ["Why do you think that happened?", "¿Por qué crees que pasó eso?"],
          frames: [
            { text: "I think it happened because ___.", move: "reason" },
            { text: "The leaves were pale because they did not get ___.", move: "reason" },
          ],
          model: "The leaves were pale because they did not get sunlight.",
          modelEs: "Las hojas estaban pálidas porque no recibieron luz del sol.",
          targets: ["sunlight", "light", "food", "dark"],
          reply: {
            strong: [
              "That is the big idea from the lesson.",
              "Esa es la idea principal de la clase.",
            ],
            some: [
              "Hmm. What did the closet NOT have? Try the word sunlight.",
              "Mmm. ¿Qué NO tenía el clóset? Prueba la palabra sunlight.",
            ],
          },
          wordReplies: {
            sunlight: [
              "Sunlight! Leaves need it to make food.",
              "¡Sunlight! Las hojas la necesitan para hacer alimento.",
            ],
            food: [
              "Yes, no light means not enough food for the plant.",
              "Sí, sin luz no hay suficiente alimento para la planta.",
            ],
          },
        },
        {
          ask: [
            "What should we do with the closet plants now?",
            "¿Qué debemos hacer ahora con las plantas del clóset?",
          ],
          frames: [
            { text: "We should move them to ___ so they can ___.", move: "suggest" },
            { text: "First we can ___, and then ___.", move: "sequence" },
          ],
          model: "We should move them to the sunny window so they can make food.",
          modelEs: "Debemos moverlas a la ventana soleada para que puedan hacer alimento.",
          targets: ["sunlight", "window", "sun", "food", "healthy"],
          reply: {
            strong: [
              "Good plan. Let's write that in our report.",
              "Buen plan. Escribámoslo en nuestro informe.",
            ],
            some: [
              "Where can they get light? Say where we should put them.",
              "¿Dónde pueden recibir luz? Di dónde debemos ponerlas.",
            ],
          },
          wordReplies: {
            window: [
              "The window has the most sun. Let's try it.",
              "La ventana tiene más sol. Probemos.",
            ],
            healthy: [
              "I hope they get healthy and green again.",
              "Ojalá vuelvan a estar sanas y verdes.",
            ],
          },
        },
      ],
    },
    read: {
      title: ["What Plants Need", "Lo que necesitan las plantas"],
      question: [
        "Find the two sentences that tell why the closet plants turned pale. Tap each one to pin it.",
        "Busca las dos oraciones que dicen por qué las plantas del clóset se pusieron pálidas. Toca cada una para fijarla.",
      ],
      text: [
        {
          id: "s1",
          s: "Plants are living things, so they need some things to stay alive.",
          feedback: [
            "This is true for every plant. But it does not say what the closet did not have.",
            "Esto es cierto para todas las plantas. Pero no dice qué no había en el clóset.",
          ],
        },
        {
          id: "s2",
          s: "Roots take in water from the soil.",
          feedback: [
            "This is about water. The closet plants got water, so look for a sentence about light.",
            "Esto habla del agua. Las plantas del clóset recibieron agua; busca una oración sobre la luz.",
          ],
        },
        {
          id: "s3",
          s: "Water moves up the stem to the leaves.",
          feedback: [
            "This tells how water travels. Water was not the problem in the closet.",
            "Esto dice cómo viaja el agua. El agua no era el problema en el clóset.",
          ],
        },
        {
          id: "s4",
          s: "Green leaves use sunlight, water and air to make food for the plant.",
          keys: ["sunlight", "make food", "air"],
        },
        {
          id: "s5",
          s: "This food gives the plant energy to grow.",
          feedback: [
            "Close. This tells what the food does, but not what the plant needs to make it. Look for light.",
            "Casi. Dice para qué sirve el alimento, pero no qué necesita la planta para hacerlo. Busca la luz.",
          ],
        },
        {
          id: "s6",
          s: "A plant kept in the dark uses up its stored food, and its leaves turn pale.",
          keys: ["dark", "pale", "stored food"],
        },
        {
          id: "s7",
          s: "Many plants also make flowers and seeds.",
          feedback: [
            "This is an interesting fact, but it is not about pale leaves.",
            "Es un dato interesante, pero no habla de hojas pálidas.",
          ],
        },
      ],
      need: ["s4", "s6"],
      hints: [
        [
          "Which sentences talk about light or the dark?",
          "¿Qué oraciones hablan de la luz o de la oscuridad?",
        ],
        [
          "One sentence says what leaves use to make food. Another says what happens in the dark.",
          "Una oración dice qué usan las hojas para hacer alimento. Otra dice qué pasa en la oscuridad.",
        ],
      ],
      glossary: [
        { w: "stem", def: "the part of a plant that holds it up", es: "tallo" },
        { w: "energy", def: "the power to move and grow", es: "energía (cognado)" },
        { w: "roots", def: "plant parts under the ground that take in water", es: "raíces" },
        { w: "stored", def: "saved to use later", es: "almacenado, guardado" },
      ],
    },
    write: {
      move: "bbs",
      stem: "The closet plants turned pale",
      prompts: {
        because: ["Why? Give the reason from the text.", "¿Por qué? Da la razón del texto."],
        but: [
          "What is surprising? (Did they get water?)",
          "¿Qué es sorprendente? (¿Recibieron agua?)",
        ],
        so: ["What should the class do now?", "¿Qué debe hacer la clase ahora?"],
      },
      prompt: [
        "Write to Ms. Rivera. Explain why the closet plants turned pale. Then say what your class should do. Use words from your satchel. Use the sentences you pinned.",
        "Escríbele a la maestra Rivera. Explica por qué las plantas del clóset se pusieron pálidas. Luego di qué debe hacer tu clase. Usa palabras de tu bolsa. Usa las oraciones que fijaste.",
      ],
      frames: [
        "The plants in the closet ___.",
        "This happened because ___.",
        "The text says that ___.",
        "So our class should ___.",
      ],
      model:
        "The ice in our cup melted fast. This happened because we left the cup in the sun. Our science book says that heat from the sun makes ice melt. So next time, we should keep the cup in the shade.",
      minWords: 25,
      minSentences: 3,
      checks: [
        {
          id: "explain",
          en: 'Explain with "because" or "so".',
          es: 'Explica con "because" o "so".',
          any: ["because", "so"],
        },
      ],
    },
  },
  {
    id: "ant-grasshopper",
    band: "3-5",
    area: "ELA",
    areaEs: "Lectura y escritura",
    klu: "Narrate",
    title: "Story Time: The Ant and the Grasshopper",
    titleEs: "Hora del cuento: La hormiga y el saltamontes",
    situation:
      "The librarian is telling a fable at story time. Listen to the beginning, retell it to a friend, read the ending and write your own retelling.",
    situationEs:
      "El bibliotecario cuenta una fábula en la hora del cuento. Escucha el comienzo, vuelve a contarlo a un amigo, lee el final y escribe tu propia versión.",
    goal: "Retell a story in order and tell its lesson.",
    goalEs: "Vuelve a contar un cuento en orden y di su lección.",
    scene: "library",
    listen: {
      speaker: ["Mr. Chen, school librarian", "El señor Chen, bibliotecario de la escuela"],
      script: [
        "Today's story is a fable. A fable is a short story that teaches a lesson.",
        "Once upon a time, on a hot summer day, a grasshopper was singing and playing in a field.",
        "He saw an ant walking by. The ant was carrying a heavy piece of corn to her nest.",
        "Why are you working so hard? asked the grasshopper. Come and sing with me!",
        "I am storing food for the winter, said the ant. You should do the same.",
        "But the grasshopper laughed. Winter is far away, he said, and he kept on playing.",
        "What do you think will happen when winter comes? We will find out when we read the ending.",
      ],
      question: ["What was the ant doing in the summer?", "¿Qué hacía la hormiga en el verano?"],
      options: [
        {
          id: "sing",
          text: "Singing and playing in the field",
          es: "Cantaba y jugaba en el campo",
          feedback: [
            "That was the grasshopper. Listen for what the ant was carrying.",
            "Ese era el saltamontes. Escucha qué llevaba la hormiga.",
          ],
        },
        {
          id: "store",
          text: "Storing food for the winter",
          es: "Guardaba comida para el invierno",
        },
        {
          id: "sleep",
          text: "Sleeping in her nest",
          es: "Dormía en su nido",
          feedback: [
            "The ant was not sleeping. She was walking by with something heavy.",
            "La hormiga no dormía. Pasaba caminando con algo pesado.",
          ],
        },
        {
          id: "look",
          text: "Looking for the grasshopper",
          es: "Buscaba al saltamontes",
          feedback: [
            "The grasshopper saw the ant, but she was not looking for him. Listen for why she was working.",
            "El saltamontes vio a la hormiga, pero ella no lo buscaba. Escucha por qué trabajaba.",
          ],
        },
      ],
      answer: "store",
      hints: [
        ["There are two characters. Who was singing?", "Hay dos personajes. ¿Quién cantaba?"],
        [
          'Listen to what the ant says after "I am…"',
          'Escucha lo que dice la hormiga después de "I am…"',
        ],
        [
          "The ant tells the grasshopper what she is saving the corn for.",
          "La hormiga le dice al saltamontes para qué guarda el maíz.",
        ],
      ],
      minCatch: 4,
      catch: [
        {
          w: "fable",
          said: true,
          meaning: "a short story that teaches a lesson",
          es: "fábula (cognado)",
        },
        { w: "snow", said: false },
        { w: "summer", said: true, meaning: "the hot season of the year", es: "verano" },
        {
          w: "carrying",
          said: true,
          meaning: "holding something while moving",
          es: "llevando, cargando",
          alt: ["carry", "carried", "carries"],
        },
        { w: "rabbit", said: false },
        {
          w: "storing",
          said: true,
          meaning: "saving something to use later",
          es: "guardando, almacenando",
          alt: ["store", "stored", "stores"],
        },
        { w: "winter", said: true, meaning: "the cold season of the year", es: "invierno" },
        {
          w: "lesson",
          said: true,
          meaning: "something a story teaches you",
          es: "lección (cognado)",
        },
        { w: "river", said: false },
      ],
    },
    speak: {
      partner: {
        name: "Lucía",
        role: ["your reading buddy", "tu compañera de lectura"],
        accent: "#C8553D",
      },
      setting: [
        "On the library rug, retelling the story",
        "En la alfombra de la biblioteca, volviendo a contar el cuento",
      ],
      turns: [
        {
          ask: ["Who are the characters in the story?", "¿Quiénes son los personajes del cuento?"],
          frames: [
            { text: "The characters are ___ and ___.", move: "name" },
            { text: "This fable is about ___ and ___.", move: "name" },
          ],
          model: "The characters are an ant and a grasshopper.",
          modelEs: "Los personajes son una hormiga y un saltamontes.",
          targets: ["ant", "grasshopper", "fable"],
          reply: {
            strong: ["Yes, two very different bugs!", "¡Sí, dos insectos muy diferentes!"],
            some: [
              "Which two animals were in the story? Name them.",
              "¿Qué dos animales había en el cuento? Nómbralos.",
            ],
          },
          wordReplies: {
            fable: [
              "A fable, so it will teach a lesson.",
              "Una fábula, así que enseñará una lección.",
            ],
            grasshopper: [
              "The grasshopper who loved to sing.",
              "El saltamontes al que le encantaba cantar.",
            ],
          },
        },
        {
          ask: ["What happened at the beginning?", "¿Qué pasó al comienzo?"],
          frames: [
            { text: "At the beginning, the grasshopper was ___.", move: "sequence" },
            { text: "First, the ant was ___, but the grasshopper ___.", move: "sequence" },
          ],
          model: "First, the ant was storing food, but the grasshopper kept playing.",
          modelEs: "Primero, la hormiga guardaba comida, pero el saltamontes seguía jugando.",
          targets: ["summer", "carrying", "storing", "playing", "singing", "corn"],
          reply: {
            strong: ["That is how it starts.", "Así empieza."],
            some: [
              "What were they doing? Try a word like storing or carrying.",
              "¿Qué hacían? Prueba una palabra como storing o carrying.",
            ],
          },
          wordReplies: {
            storing: [
              "Storing food. She was thinking about later!",
              "Guardando comida. ¡Ella pensaba en el futuro!",
            ],
            carrying: [
              "Carrying that heavy corn was hard work.",
              "Cargar ese maíz pesado era un trabajo duro.",
            ],
          },
        },
        {
          ask: [
            "What do you think will happen in the winter?",
            "¿Qué crees que pasará en el invierno?",
          ],
          frames: [
            { text: "I predict that ___ because ___.", move: "predict" },
            { text: "When winter comes, the grasshopper will ___.", move: "predict" },
          ],
          model: "When winter comes, the grasshopper will be hungry because he has no food.",
          modelEs:
            "Cuando llegue el invierno, el saltamontes tendrá hambre porque no tiene comida.",
          targets: ["winter", "food", "hungry", "lesson", "cold"],
          reply: {
            strong: ["Let's read the ending and check.", "Leamos el final para comprobarlo."],
            some: [
              "Think about winter. Will the grasshopper have food?",
              "Piensa en el invierno. ¿Tendrá comida el saltamontes?",
            ],
          },
          wordReplies: {
            hungry: ["Hungry... that sounds like trouble.", "Con hambre... eso suena a problema."],
            winter: [
              "Winter is when food is hard to find.",
              "En el invierno es difícil encontrar comida.",
            ],
          },
        },
      ],
    },
    read: {
      title: [
        "The Ending (a retelling of an Aesop fable)",
        "El final (una versión de una fábula de Esopo)",
      ],
      question: [
        "Find one sentence that shows the ant's plan worked. Then find the sentence that tells the lesson. Tap each one to pin it.",
        "Busca una oración que muestre que el plan de la hormiga funcionó. Luego busca la oración que dice la lección. Toca cada una para fijarla.",
      ],
      text: [
        {
          id: "s1",
          s: "Summer ended, and the days grew short and cold.",
          feedback: [
            "This tells when it happens. It does not show the ant's plan working.",
            "Esto dice cuándo pasa. No muestra que el plan de la hormiga funcionó.",
          ],
        },
        {
          id: "s2",
          s: "Soon snow covered the field, and there was no food to find.",
          feedback: [
            "This shows the problem in winter. Find the sentence that shows the ant was ready.",
            "Esto muestra el problema del invierno. Busca la oración que muestra que la hormiga estaba lista.",
          ],
        },
        {
          id: "s3",
          s: "The hungry grasshopper knocked on the ant's door.",
          feedback: [
            "This is about the grasshopper's problem, not the ant's plan.",
            "Esto habla del problema del saltamontes, no del plan de la hormiga.",
          ],
        },
        {
          id: "s4",
          s: "The ant had plenty of food, because she had worked all summer.",
          keys: ["plenty", "worked all summer", "worked"],
        },
        {
          id: "s5",
          s: "She shared a little corn with the grasshopper, and he thanked her.",
          feedback: [
            "This shows the ant was kind. Look for the sentence that says why she had food to share.",
            "Esto muestra que la hormiga era amable. Busca la oración que dice por qué tenía comida para compartir.",
          ],
        },
        {
          id: "s6",
          s: "From then on, the grasshopper got ready for winter, too.",
          feedback: [
            "Good detail. The grasshopper changed. Now find the sentence that tells the lesson.",
            "Buen detalle. El saltamontes cambió. Ahora busca la oración que dice la lección.",
          ],
        },
        {
          id: "s7",
          s: "Lesson: It is wise to prepare today for what you will need tomorrow.",
          keys: ["prepare", "wise", "lesson"],
        },
      ],
      need: ["s4", "s7"],
      hints: [
        [
          'Look for a sentence with the word "because" about the ant.',
          'Busca una oración sobre la hormiga con la palabra "because".',
        ],
        [
          "The lesson is usually at the very end of a fable.",
          "La lección suele estar al final de una fábula.",
        ],
      ],
      glossary: [
        { w: "plenty", def: "more than enough", es: "de sobra, mucho" },
        { w: "wise", def: "smart; making good choices", es: "sabio, prudente" },
        { w: "prepare", def: "get ready", es: "preparar (cognado)" },
        { w: "knocked", def: "hit a door to ask to come in", es: "tocó la puerta" },
      ],
    },
    write: {
      move: "appositive",
      sentence: "The ant worked hard all summer.",
      noun: "The ant",
      facts: [
        ["She carried corn to her nest.", "Llevó maíz a su nido."],
        ["She stored food for the winter.", "Guardó comida para el invierno."],
        ["She planned ahead.", "Planeó con anticipación."],
      ],
      example: ["The ant, a hard worker, ...", "The ant, a hard worker, ..."],
      prompt: [
        "Tell the fable in your own words. Tell the beginning, the middle and the end. Then tell the lesson.",
        "Cuenta la fábula con tus palabras. Cuenta el comienzo, el medio y el final. Luego di la lección.",
      ],
      frames: [
        "At the beginning, ___.",
        "Next, ___.",
        "Then, when winter came, ___.",
        "In the end, ___. The lesson is ___.",
      ],
      model:
        "At the beginning, a fast hare laughed at a slow tortoise. Next, they agreed to run a race. Then the hare took a nap because he was sure he would win. In the end, the tortoise kept going and won the race. The lesson is that slow and steady can win.",
      minWords: 30,
      minSentences: 3,
      checks: [
        {
          id: "time",
          en: "Use time words to tell the order (first, next, then, in the end).",
          es: "Usa palabras de tiempo para contar el orden (first, next, then, in the end).",
          any: [
            "first",
            "next",
            "then",
            "after",
            "finally",
            "in the end",
            "at the beginning",
            "later",
            "soon",
          ],
        },
        {
          id: "lesson",
          en: "Tell the lesson of the fable.",
          es: "Di la lección de la fábula.",
          any: ["lesson", "learn", "learned", "moral"],
        },
      ],
    },
  },
];
