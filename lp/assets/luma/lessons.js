// Luma Canvas lesson bank. Pure data: every lesson satisfies validateLesson in contract.js.
// Pattern: model (scene/ladder/domains) -> guided attempt (choose/build) -> feedback (option `why`) -> transfer.

export const LESSONS = [
  {
    id: "plural-nouns",
    title: { en: "One or more than one", es: "Uno o más de uno" },
    goal: {
      en: "Add -s to a noun to show more than one.",
      es: "Agregar -s a un sustantivo para mostrar que hay más de uno.",
    },
    steps: [
      {
        kind: "scene",
        say: {
          en: "One apple is singular. Three apples is plural. In English, we usually add -s to show more than one.",
          es: "Una manzana es singular. Tres manzanas es plural. En inglés, casi siempre agregamos -s para mostrar que hay más de uno.",
        },
        items: [
          { pic: "apple", label: { en: "one apple", es: "una manzana" }, count: 1 },
          { pic: "apple", label: { en: "three apples", es: "tres manzanas" }, count: 3 },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Your turn. Look at the idea: three apples on a table.",
          es: "Ahora le toca a usted. Piense en tres manzanas sobre una mesa.",
        },
        prompt: {
          en: "There are three apples on the table. Which words are right?",
          es: "Hay tres manzanas sobre la mesa. ¿Cuáles palabras son correctas?",
        },
        options: [
          {
            text: "three apples",
            correct: true,
            why: {
              en: "Yes. There is more than one, so apple gets an -s: apples.",
              es: "Sí. Hay más de una, así que apple lleva -s: apples.",
            },
          },
          {
            text: "three apple",
            why: {
              en: "Close. Apple means one. With three, add -s: three apples.",
              es: "Casi. Apple significa una sola. Con tres, se agrega -s: three apples.",
            },
          },
          {
            text: "three applees",
            why: {
              en: "No extra letters needed. Just add -s: apple becomes apples.",
              es: "No hacen falta más letras. Solo se agrega -s: apple pasa a apples.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Now check the other side: one thing, no -s.",
          es: "Ahora revise el otro lado: una sola cosa, sin -s.",
        },
        prompt: { en: "Which sentence is correct?", es: "¿Cuál oración es correcta?" },
        options: [
          {
            text: "I have one book.",
            correct: true,
            why: {
              en: "Right. One means a single thing, so book has no -s.",
              es: "Correcto. One significa una sola cosa, así que book no lleva -s.",
            },
          },
          {
            text: "I have one books.",
            why: {
              en: "One means a single thing. Keep it as book, with no -s.",
              es: "One significa una sola cosa. Se queda como book, sin -s.",
            },
          },
          {
            text: "I have two book.",
            why: {
              en: "Two is more than one, so the word needs -s: two books.",
              es: "Two es más de uno, así que la palabra necesita -s: two books.",
            },
          },
        ],
      },
      {
        kind: "build",
        say: {
          en: "Build a full sentence. Tap the words in order.",
          es: "Arme una oración completa. Toque las palabras en orden.",
        },
        prompt: { en: "Build: I have three apples.", es: "Arme: I have three apples." },
        tiles: ["apples.", "three", "have", "I"],
        answer: ["I", "have", "three", "apples."],
        hint: {
          en: "Start with I. The thing you count comes last, with the -s and the period.",
          es: "Empiece con I. La cosa que cuenta va al final, con la -s y el punto.",
        },
      },
      {
        kind: "scene",
        say: {
          en: "The same rule works for other words. One cup, two cups. One book, four books.",
          es: "La misma regla sirve para otras palabras. One cup, two cups. One book, four books.",
        },
        items: [
          { pic: "cup", label: { en: "two cups", es: "dos tazas" }, count: 2 },
          { pic: "book", label: { en: "four books", es: "cuatro libros" }, count: 4 },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Try it with books.",
          es: "Pruebe con libros.",
        },
        prompt: {
          en: "You see four books. What do you say?",
          es: "Usted ve cuatro libros. ¿Qué dice?",
        },
        options: [
          {
            text: "four books",
            correct: true,
            why: {
              en: "Yes. Four is more than one, so books has an -s.",
              es: "Sí. Four es más de uno, así que books lleva -s.",
            },
          },
          {
            text: "four book",
            why: {
              en: "Four is more than one. Add -s: four books.",
              es: "Four es más de uno. Agregue -s: four books.",
            },
          },
          {
            text: "four bookes",
            why: {
              en: "Book only needs -s, not -es: books.",
              es: "Book solo necesita -s, no -es: books.",
            },
          },
        ],
      },
      {
        kind: "build",
        say: {
          en: "One more sentence, with cups this time.",
          es: "Una oración más, ahora con tazas.",
        },
        prompt: { en: "Build: We have two cups.", es: "Arme: We have two cups." },
        tiles: ["cups.", "two", "We", "have"],
        answer: ["We", "have", "two", "cups."],
        hint: {
          en: "Say who first, then have, then how many, then the thing.",
          es: "Primero quién, luego have, luego cuántas y al final la cosa.",
        },
      },
    ],
  },

  {
    id: "kitchen-words",
    title: { en: "Words in the kitchen", es: "Palabras de la cocina" },
    goal: {
      en: "Name five things in a home and use them in a sentence.",
      es: "Nombrar cinco cosas de la casa y usarlas en una oración.",
    },
    steps: [
      {
        kind: "scene",
        say: {
          en: "Here is a kitchen table. Say each word with me: cup, plate, spoon, table, chair.",
          es: "Esta es una mesa de cocina. Diga cada palabra conmigo: cup, plate, spoon, table, chair.",
        },
        items: [
          { pic: "cup", label: { en: "cup", es: "taza" } },
          { pic: "plate", label: { en: "plate", es: "plato" } },
          { pic: "spoon", label: { en: "spoon", es: "cuchara" } },
          { pic: "table", label: { en: "table", es: "mesa" } },
          { pic: "chair", label: { en: "chair", es: "silla" } },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Think of the picture, then choose the word.",
          es: "Piense en la imagen y elija la palabra.",
        },
        prompt: {
          en: "You pour milk in it and drink from it. What is it?",
          es: "Usted le echa leche y toma de ahí. ¿Qué es?",
        },
        options: [
          {
            text: "cup",
            correct: true,
            why: {
              en: "Yes. A cup holds a drink. Cup, taza.",
              es: "Sí. Una cup guarda una bebida. Cup, taza.",
            },
          },
          {
            text: "plate",
            why: {
              en: "A plate is flat. It holds food, not a drink.",
              es: "Un plate es plano. Sirve para la comida, no para una bebida.",
            },
          },
          {
            text: "chair",
            why: {
              en: "A chair is for sitting. A drink goes in a cup.",
              es: "Una chair es para sentarse. La bebida va en una cup.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Next picture.",
          es: "Siguiente imagen.",
        },
        prompt: {
          en: "You use it to eat soup. What is it?",
          es: "Se usa para comer sopa. ¿Qué es?",
        },
        options: [
          {
            text: "table",
            why: {
              en: "A table holds the dishes. You do not put it in your mouth.",
              es: "Una table sostiene los platos. No se lleva a la boca.",
            },
          },
          {
            text: "spoon",
            correct: true,
            why: {
              en: "Yes. A spoon is for soup and cereal. Spoon, cuchara.",
              es: "Sí. Una spoon sirve para sopa y cereal. Spoon, cuchara.",
            },
          },
          {
            text: "plate",
            why: {
              en: "A plate holds food. The tool for soup is a spoon.",
              es: "Un plate sostiene la comida. La herramienta para la sopa es la spoon.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "One more word.",
          es: "Una palabra más.",
        },
        prompt: {
          en: "You sit on it at dinner. What is it?",
          es: "Usted se sienta en ella a la hora de la cena. ¿Qué es?",
        },
        options: [
          {
            text: "chair",
            correct: true,
            why: {
              en: "Yes. You sit on a chair. Chair, silla.",
              es: "Sí. Uno se sienta en una chair. Chair, silla.",
            },
          },
          {
            text: "cup",
            why: {
              en: "A cup is for drinking. You sit on a chair.",
              es: "Una cup es para tomar. Uno se sienta en una chair.",
            },
          },
          {
            text: "spoon",
            why: {
              en: "A spoon is for eating. You sit on a chair.",
              es: "Una spoon es para comer. Uno se sienta en una chair.",
            },
          },
        ],
      },
      {
        kind: "build",
        say: {
          en: "Now put words together to say where something is.",
          es: "Ahora junte palabras para decir dónde está algo.",
        },
        prompt: { en: "Build: The cup is on the table.", es: "Arme: The cup is on the table." },
        tiles: ["table.", "is", "the", "The", "cup", "on"],
        answer: ["The", "cup", "is", "on", "the", "table."],
        hint: {
          en: "Start with The cup. Then is on. The table comes last.",
          es: "Empiece con The cup. Luego is on. The table va al final.",
        },
      },
      {
        kind: "scene",
        say: {
          en: "A plate and a spoon on the table. You can use the same sentence shape with new words.",
          es: "Un plato y una cuchara sobre la mesa. Puede usar la misma forma de oración con palabras nuevas.",
        },
        items: [
          { pic: "plate", label: { en: "plate", es: "plato" } },
          { pic: "spoon", label: { en: "spoon", es: "cuchara" } },
          { pic: "table", label: { en: "table", es: "mesa" } },
        ],
      },
      {
        kind: "build",
        say: {
          en: "Same pattern, new words.",
          es: "El mismo patrón, palabras nuevas.",
        },
        prompt: { en: "Build: The spoon is on the plate.", es: "Arme: The spoon is on the plate." },
        tiles: ["plate.", "spoon", "on", "The", "the", "is"],
        answer: ["The", "spoon", "is", "on", "the", "plate."],
        hint: {
          en: "The thing comes first. Then is on. The place comes last.",
          es: "Primero va la cosa. Luego is on. El lugar va al final.",
        },
      },
    ],
  },

  {
    id: "sentence-expand",
    title: { en: "Make a sentence grow", es: "Haga crecer una oración" },
    goal: {
      en: "Add who, how and where to a short sentence.",
      es: "Agregar quién, cómo y dónde a una oración corta.",
    },
    steps: [
      {
        kind: "scene",
        say: {
          en: "Start small: The dog runs. We can add details. Which dog? Runs how? Runs where?",
          es: "Empecemos con algo corto: The dog runs. Podemos agregar detalles. ¿Cuál perro? ¿Corre cómo? ¿Corre dónde?",
        },
        items: [{ pic: "dog", label: { en: "The dog runs.", es: "El perro corre." } }],
      },
      {
        kind: "choose",
        say: {
          en: "First, tell more about the dog. This is the WHO part.",
          es: "Primero, diga más del perro. Esta es la parte del QUIÉN.",
        },
        prompt: {
          en: "Which sentence tells more about the dog?",
          es: "¿Cuál oración dice más sobre el perro?",
        },
        options: [
          {
            text: "The big dog runs.",
            correct: true,
            why: {
              en: "Yes. Big describes the dog, and it goes before the word dog.",
              es: "Sí. Big describe al perro y va antes de la palabra dog.",
            },
          },
          {
            text: "The dog runs.",
            why: {
              en: "This is correct, but it has no new detail yet.",
              es: "Esta oración está bien, pero todavía no tiene un detalle nuevo.",
            },
          },
          {
            text: "Dog big the runs.",
            why: {
              en: "The words are out of order. In English: The big dog runs.",
              es: "Las palabras están fuera de orden. En inglés: The big dog runs.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Next, say HOW the dog runs.",
          es: "Ahora diga CÓMO corre el perro.",
        },
        prompt: {
          en: "Which sentence tells how the dog runs?",
          es: "¿Cuál oración dice cómo corre el perro?",
        },
        options: [
          {
            text: "The dog runs fast.",
            correct: true,
            why: {
              en: "Yes. Fast tells how. It goes after the action word.",
              es: "Sí. Fast dice cómo. Va después de la palabra de acción.",
            },
          },
          {
            text: "The dog runs big.",
            why: {
              en: "Big tells size, not how. Use a word like fast or slowly.",
              es: "Big dice el tamaño, no cómo. Use una palabra como fast o slowly.",
            },
          },
          {
            text: "The dog fast.",
            why: {
              en: "This has no action word. Keep runs: The dog runs fast.",
              es: "Falta la palabra de acción. Conserve runs: The dog runs fast.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Last detail: WHERE.",
          es: "Último detalle: DÓNDE.",
        },
        prompt: {
          en: "Which sentence tells where the dog runs?",
          es: "¿Cuál oración dice dónde corre el perro?",
        },
        options: [
          {
            text: "The dog runs in the park.",
            correct: true,
            why: {
              en: "Yes. In the park tells where, and it goes at the end.",
              es: "Sí. In the park dice dónde y va al final.",
            },
          },
          {
            text: "The dog runs the park in.",
            why: {
              en: "Close. Put in first: in the park.",
              es: "Casi. Ponga in primero: in the park.",
            },
          },
          {
            text: "The dog runs on park the.",
            why: {
              en: "The words are out of order. The goes before park.",
              es: "Las palabras están fuera de orden. The va antes de park.",
            },
          },
        ],
      },
      {
        kind: "build",
        say: {
          en: "Now put it all together: who, what, how, where.",
          es: "Ahora júntelo todo: quién, qué, cómo, dónde.",
        },
        prompt: {
          en: "Build: The big dog runs fast in the park.",
          es: "Arme: The big dog runs fast in the park.",
        },
        tiles: ["runs", "the", "park.", "The", "fast", "dog", "in", "big"],
        answer: ["The", "big", "dog", "runs", "fast", "in", "the", "park."],
        hint: {
          en: "The big dog first. Then runs, then fast, then in the park.",
          es: "Primero The big dog. Luego runs, luego fast y al final in the park.",
        },
      },
      {
        kind: "scene",
        say: {
          en: "Try it with a cat. Short: The cat sleeps. Longer: My small cat sleeps on the bed.",
          es: "Pruebe con un gato. Corta: The cat sleeps. Más larga: My small cat sleeps on the bed.",
        },
        items: [
          { pic: "cat", label: { en: "My small cat", es: "Mi gato pequeño" } },
          { pic: "bed", label: { en: "on the bed", es: "en la cama" } },
        ],
      },
      {
        kind: "build",
        say: {
          en: "Build the longer sentence.",
          es: "Arme la oración más larga.",
        },
        prompt: {
          en: "Build: My small cat sleeps on the bed.",
          es: "Arme: My small cat sleeps on the bed.",
        },
        tiles: ["on", "bed.", "cat", "My", "the", "sleeps", "small"],
        answer: ["My", "small", "cat", "sleeps", "on", "the", "bed."],
        hint: {
          en: "Start with My small cat. Then sleeps. The place comes last.",
          es: "Empiece con My small cat. Luego sleeps. El lugar va al final.",
        },
      },
    ],
  },

  {
    id: "because-so",
    title: { en: "Because, so, but", es: "Because, so, but" },
    goal: {
      en: "Join two short sentences with because, so or but.",
      es: "Unir dos oraciones cortas con because, so o but.",
    },
    steps: [
      {
        kind: "scene",
        say: {
          en: "Small words join ideas. Because gives the reason. So gives the result. But shows a difference. It is raining, so I take a coat.",
          es: "Las palabras pequeñas unen ideas. Because da la razón. So da el resultado. But muestra una diferencia. It is raining, so I take a coat: está lloviendo, así que llevo un abrigo.",
        },
        items: [
          { pic: "cloud", label: { en: "reason", es: "razón" } },
          { pic: "rain", label: { en: "result", es: "resultado" } },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Which small word gives the result?",
          es: "¿Cuál palabra pequeña da el resultado?",
        },
        prompt: {
          en: "It was raining, ___ I wore a coat.",
          es: "It was raining, ___ I wore a coat.",
        },
        options: [
          {
            text: "so",
            correct: true,
            why: {
              en: "Yes. The rain came first. Wearing a coat is the result, so we use so.",
              es: "Sí. Primero vino la lluvia. Ponerse un abrigo es el resultado, por eso se usa so.",
            },
          },
          {
            text: "because",
            why: {
              en: "Because gives a reason. Here the coat is the result, not the reason.",
              es: "Because da una razón. Aquí el abrigo es el resultado, no la razón.",
            },
          },
          {
            text: "but",
            why: {
              en: "But shows a difference. These two ideas go together, not against each other.",
              es: "But muestra una diferencia. Estas dos ideas van juntas, no se oponen.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Now find the reason.",
          es: "Ahora busque la razón.",
        },
        prompt: {
          en: "I wore a coat ___ it was cold.",
          es: "I wore a coat ___ it was cold.",
        },
        options: [
          {
            text: "because",
            correct: true,
            why: {
              en: "Yes. Being cold is the reason for the coat. Because introduces the reason.",
              es: "Sí. Tener frío es la razón del abrigo. Because introduce la razón.",
            },
          },
          {
            text: "so",
            why: {
              en: "So would come before the result. Here, it was cold is the reason.",
              es: "So va antes del resultado. Aquí, it was cold es la razón.",
            },
          },
          {
            text: "but",
            why: {
              en: "But shows a difference. A coat and cold weather fit together.",
              es: "But muestra una diferencia. El abrigo y el frío van juntos.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Now a difference.",
          es: "Ahora una diferencia.",
        },
        prompt: {
          en: "I like milk, ___ I do not like bread.",
          es: "I like milk, ___ I do not like bread.",
        },
        options: [
          {
            text: "but",
            correct: true,
            why: {
              en: "Yes. Liking one thing and not another is a difference. But fits.",
              es: "Sí. Que le guste una cosa y la otra no es una diferencia. But encaja.",
            },
          },
          {
            text: "because",
            why: {
              en: "Not liking bread is not the reason for liking milk.",
              es: "No gustar del pan no es la razón por la que gusta la leche.",
            },
          },
          {
            text: "so",
            why: {
              en: "Liking milk does not cause you to dislike bread, so we do not use so.",
              es: "Que le guste la leche no causa que no le guste el pan, por eso no se usa so.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Be careful with the order of reason and result.",
          es: "Cuidado con el orden de la razón y el resultado.",
        },
        prompt: {
          en: "Which sentence is right?",
          es: "¿Cuál oración es correcta?",
        },
        options: [
          {
            text: "The child was tired, so he went to bed.",
            correct: true,
            why: {
              en: "Yes. Tired came first. Going to bed is the result, so we use so.",
              es: "Sí. Primero vino el cansancio. Ir a la cama es el resultado, por eso se usa so.",
            },
          },
          {
            text: "The child was tired, because he went to bed.",
            why: {
              en: "This turns it around. Going to bed did not make him tired.",
              es: "Esto lo pone al revés. Ir a la cama no lo cansó.",
            },
          },
          {
            text: "The child was tired, but he went to bed.",
            why: {
              en: "But suggests a surprise. Going to bed when tired is no surprise.",
              es: "But sugiere una sorpresa. Ir a la cama cuando uno está cansado no es una sorpresa.",
            },
          },
        ],
      },
      {
        kind: "build",
        say: {
          en: "Build a sentence with because. The reason comes after the word because.",
          es: "Arme una oración con because. La razón va después de because.",
        },
        prompt: {
          en: "Build: I went to bed because I was tired.",
          es: "Arme: I went to bed because I was tired.",
        },
        tiles: ["tired.", "I", "because", "went", "was", "to", "bed", "I"],
        answer: ["I", "went", "to", "bed", "because", "I", "was", "tired."],
        hint: {
          en: "What you did comes first. Then because. Then the reason.",
          es: "Primero lo que hizo. Luego because. Luego la razón.",
        },
      },
      {
        kind: "build",
        say: {
          en: "Now a sentence with so. The reason comes first, then so, then the result.",
          es: "Ahora una oración con so. Primero la razón, luego so y luego el resultado.",
        },
        prompt: {
          en: "Build: It was cold, so I wore a coat.",
          es: "Arme: It was cold, so I wore a coat.",
        },
        tiles: ["coat.", "so", "wore", "It", "cold,", "a", "I", "was"],
        answer: ["It", "was", "cold,", "so", "I", "wore", "a", "coat."],
        hint: {
          en: "It was cold, with a comma. Then so. Then what you did.",
          es: "It was cold, con coma. Luego so. Luego lo que hizo.",
        },
      },
    ],
  },

  {
    id: "language-ladder",
    title: { en: "The language ladder", es: "La escalera del lenguaje" },
    goal: {
      en: "See how language grows from one word to a reasoned argument.",
      es: "Ver cómo el lenguaje crece, de una palabra a un argumento con razones.",
    },
    steps: [
      {
        kind: "ladder",
        say: {
          en: "Language grows in steps. Here is one topic, rain, on seven rungs. Each rung says more than the one below.",
          es: "El lenguaje crece por escalones. Aquí hay un tema, la lluvia, en siete peldaños. Cada peldaño dice más que el de abajo.",
        },
        rungs: [
          { label: { en: "Word", es: "Palabra" }, example: "rain" },
          { label: { en: "Phrase", es: "Frase" }, example: "heavy rain" },
          { label: { en: "Simple sentence", es: "Oración sencilla" }, example: "It is raining." },
          {
            label: { en: "Connected sentences", es: "Oraciones conectadas" },
            example: "It is raining. The street is wet, so I walk slowly.",
          },
          {
            label: { en: "Detailed description", es: "Descripción con detalles" },
            example:
              "Heavy gray rain taps on the window. The street is wet and shiny, and people hurry by with umbrellas.",
          },
          {
            label: { en: "Explanation", es: "Explicación" },
            example: "It rains because water in the clouds gets heavy and falls to the ground.",
          },
          {
            label: { en: "Argument with evidence", es: "Opinión con evidencia" },
            example:
              "I think rain is good for plants. After it rained last week, our tomato plant grew taller and greener.",
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Now try a new topic, plants. Which rung is this?",
          es: "Ahora un tema nuevo, las plantas. ¿Qué peldaño es este?",
        },
        prompt: { en: "a green plant", es: "a green plant" },
        options: [
          {
            text: "Word",
            why: {
              en: "A word is one idea alone, like plant. This has three words that work together.",
              es: "Una palabra es una sola idea, como plant. Aquí hay tres palabras que van juntas.",
            },
          },
          {
            text: "Phrase",
            correct: true,
            why: {
              en: "Yes. A phrase is a few words together, with no complete action yet.",
              es: "Sí. Una frase son unas pocas palabras juntas, todavía sin una acción completa.",
            },
          },
          {
            text: "Explanation",
            why: {
              en: "An explanation says why or how something happens. This only names a thing.",
              es: "Una explicación dice por qué o cómo pasa algo. Esto solo nombra una cosa.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Next one.",
          es: "El siguiente.",
        },
        prompt: {
          en: "The tall plant has wide green leaves, and small white flowers open near the window.",
          es: "The tall plant has wide green leaves, and small white flowers open near the window.",
        },
        options: [
          {
            text: "Simple sentence",
            why: {
              en: "A simple sentence has one short idea. This one has many details about how the plant looks.",
              es: "Una oración sencilla tiene una idea corta. Esta tiene muchos detalles de cómo se ve la planta.",
            },
          },
          {
            text: "Detailed description",
            correct: true,
            why: {
              en: "Yes. It paints a picture with size, color and place.",
              es: "Sí. Pinta una imagen con tamaño, color y lugar.",
            },
          },
          {
            text: "Explanation",
            why: {
              en: "An explanation gives a reason. This one only describes what we see.",
              es: "Una explicación da una razón. Esta solo describe lo que se ve.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Another one.",
          es: "Otro más.",
        },
        prompt: {
          en: "The plant grows because it gets water and sun.",
          es: "The plant grows because it gets water and sun.",
        },
        options: [
          {
            text: "Phrase",
            why: {
              en: "A phrase has no full action. This has an action and a reason.",
              es: "Una frase no tiene una acción completa. Esta tiene una acción y una razón.",
            },
          },
          {
            text: "Detailed description",
            why: {
              en: "A description tells how something looks. This tells why it happens.",
              es: "Una descripción dice cómo se ve algo. Esto dice por qué pasa.",
            },
          },
          {
            text: "Explanation",
            correct: true,
            why: {
              en: "Yes. Because gives the reason the plant grows. That is an explanation.",
              es: "Sí. Because da la razón por la que crece la planta. Eso es una explicación.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "The top rung: an opinion with proof.",
          es: "El peldaño más alto: una opinión con prueba.",
        },
        prompt: {
          en: "I think we should water the plant every week. Last month we forgot, and the leaves turned yellow.",
          es: "I think we should water the plant every week. Last month we forgot, and the leaves turned yellow.",
        },
        options: [
          {
            text: "Connected sentences",
            why: {
              en: "The sentences are connected, but this one also gives an opinion and proof. That is higher.",
              es: "Las oraciones están conectadas, pero esta además da una opinión y una prueba. Eso es más alto.",
            },
          },
          {
            text: "Explanation",
            why: {
              en: "An explanation says how or why something happens. This one says what we should do.",
              es: "Una explicación dice cómo o por qué pasa algo. Esta dice qué debemos hacer.",
            },
          },
          {
            text: "Argument with evidence",
            correct: true,
            why: {
              en: "Yes. I think states the opinion. The yellow leaves are the evidence.",
              es: "Sí. I think da la opinión. Las hojas amarillas son la evidencia.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Now think about helping at home. Your child says one word: plant.",
          es: "Ahora piense en cómo ayudar en casa. Su hijo o hija dice una sola palabra: plant.",
        },
        prompt: {
          en: "How can you help your child climb one rung?",
          es: "¿Cómo puede ayudar a subir un peldaño?",
        },
        options: [
          {
            text: "Say 'A green plant' and invite your child to say it with you.",
            correct: true,
            why: {
              en: "Yes. You add a little, they repeat, and they move from a word to a phrase.",
              es: "Sí. Usted agrega un poco, su hijo repite y pasa de una palabra a una frase.",
            },
          },
          {
            text: "Ask for a full paragraph about plants.",
            why: {
              en: "That jumps too many rungs. Climb one step at a time.",
              es: "Eso salta demasiados peldaños. Se sube un escalón a la vez.",
            },
          },
          {
            text: "Say 'No, use a sentence' and wait.",
            why: {
              en: "This can make a child go quiet. Model the next step instead of correcting.",
              es: "Esto puede hacer que el niño se calle. Mejor muestre el siguiente paso en vez de corregir.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "One last question about the home language.",
          es: "Una última pregunta sobre el idioma de la casa.",
        },
        prompt: {
          en: "Your child explains something in Spanish. Does that count as climbing the ladder?",
          es: "Su hijo explica algo en español. ¿Eso cuenta como subir la escalera?",
        },
        options: [
          {
            text: "Yes. Ideas and reasoning carry over to English.",
            correct: true,
            why: {
              en: "Yes. Explaining and giving reasons are skills, not one language. They help English grow too.",
              es: "Sí. Explicar y dar razones son habilidades que no dependen de un solo idioma. También ayudan a que crezca el inglés.",
            },
          },
          {
            text: "No. Only English counts.",
            why: {
              en: "The ladder is about thinking and speaking. A strong idea in any language is a strong base.",
              es: "La escalera trata de pensar y hablar. Una buena idea en cualquier idioma es una buena base.",
            },
          },
          {
            text: "Only if the child also translates every word.",
            why: {
              en: "Translating every word is not needed. Let the ideas flow first.",
              es: "No hace falta traducir cada palabra. Primero deje que fluyan las ideas.",
            },
          },
        ],
      },
    ],
  },

  {
    id: "access-domains",
    title: { en: "The four ACCESS domains", es: "Los cuatro dominios de ACCESS" },
    goal: {
      en: "Know what the four areas are and what the test result does not mean.",
      es: "Conocer las cuatro áreas y lo que el resultado de la prueba no significa.",
    },
    steps: [
      {
        kind: "domains",
        say: {
          en: "Many schools give a yearly English language test called ACCESS. It looks at four areas, called domains: listening, speaking, reading and writing.",
          es: "Muchas escuelas dan cada año una prueba de inglés llamada ACCESS. Mira cuatro áreas, llamadas dominios: escuchar, hablar, leer y escribir.",
        },
      },
      {
        kind: "scene",
        say: {
          en: "This is not a grade. It does not decide if a child passes to the next grade. It shows what English a child can use in each area, so school and family can help. This guide is independent and has no connection to the test makers.",
          es: "Esto no es una calificación. No decide si un niño pasa al siguiente grado. Muestra cuánto inglés puede usar un niño en cada área, para que la escuela y la familia puedan ayudar. Esta guía es independiente y no tiene relación con quienes hacen la prueba.",
        },
        items: [
          { pic: "child", label: { en: "your child", es: "su hijo o hija" } },
          { pic: "teacher", label: { en: "teacher", es: "maestro o maestra" } },
          { pic: "family", label: { en: "family", es: "familia" } },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Check the four areas.",
          es: "Repase las cuatro áreas.",
        },
        prompt: {
          en: "Which list shows the four domains?",
          es: "¿Cuál lista muestra los cuatro dominios?",
        },
        options: [
          {
            text: "Listening, speaking, reading, writing",
            correct: true,
            why: {
              en: "Yes. Two are about understanding and two about producing language: listening and reading, speaking and writing.",
              es: "Sí. Escuchar y leer son para entender; hablar y escribir son para expresarse.",
            },
          },
          {
            text: "Math, science, art, music",
            why: {
              en: "Those are school subjects. The domains are about how a child uses English.",
              es: "Esas son materias de la escuela. Los dominios son sobre cómo un niño usa el inglés.",
            },
          },
          {
            text: "Spelling, grammar, handwriting, vocabulary",
            why: {
              en: "Those are parts of language. The four domains are bigger: listening, speaking, reading and writing.",
              es: "Esas son partes del lenguaje. Los cuatro dominios son más amplios: escuchar, hablar, leer y escribir.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Match a home activity to a domain.",
          es: "Relacione una actividad en casa con un dominio.",
        },
        prompt: {
          en: "Your child tells you a story out loud. Which domain is this?",
          es: "Su hijo le cuenta un cuento en voz alta. ¿Qué dominio es?",
        },
        options: [
          {
            text: "Speaking",
            correct: true,
            why: {
              en: "Yes. Telling a story out loud is speaking.",
              es: "Sí. Contar un cuento en voz alta es hablar.",
            },
          },
          {
            text: "Listening",
            why: {
              en: "Listening is when your child hears and understands. Here your child is the one talking.",
              es: "Escuchar es cuando su hijo oye y entiende. Aquí su hijo es quien habla.",
            },
          },
          {
            text: "Writing",
            why: {
              en: "Writing is putting words on paper. This story is spoken.",
              es: "Escribir es poner palabras en el papel. Este cuento es hablado.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Now think about what the result means.",
          es: "Ahora piense en lo que significa el resultado.",
        },
        prompt: {
          en: "What is true about the ACCESS result?",
          es: "¿Qué es cierto sobre el resultado de ACCESS?",
        },
        options: [
          {
            text: "It is not a class grade and does not decide passing.",
            correct: true,
            why: {
              en: "Yes. It describes English use in four areas. It is one piece of information, not a pass or fail.",
              es: "Sí. Describe el uso del inglés en cuatro áreas. Es un dato más, no aprobar ni reprobar.",
            },
          },
          {
            text: "It is a grade like an A or a B.",
            why: {
              en: "No. Class grades come from classwork. This is a different kind of information.",
              es: "No. Las calificaciones salen del trabajo en clase. Esto es otro tipo de información.",
            },
          },
          {
            text: "It decides if a child repeats the grade.",
            why: {
              en: "No. It does not decide passing. If you worry, ask the teacher what the school uses it for.",
              es: "No. No decide si se aprueba. Si le preocupa, pregunte a la maestra para qué lo usa la escuela.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "One more idea about the home language.",
          es: "Una idea más sobre el idioma de la casa.",
        },
        prompt: {
          en: "You talk with your child in Spanish about the day. Does that help?",
          es: "Usted conversa con su hijo en español sobre el día. ¿Eso ayuda?",
        },
        options: [
          {
            text: "Yes. Listening and speaking in any language build skills that carry over.",
            correct: true,
            why: {
              en: "Yes. Talking, listening and telling about events grow thinking skills that help in English too.",
              es: "Sí. Conversar, escuchar y contar lo que pasó desarrolla habilidades de pensamiento que también ayudan en inglés.",
            },
          },
          {
            text: "No. Only English talk helps.",
            why: {
              en: "Home language builds ideas and vocabulary. Those ideas can be moved into English.",
              es: "El idioma de la casa construye ideas y vocabulario. Esas ideas se pueden llevar al inglés.",
            },
          },
          {
            text: "Only if you correct every mistake.",
            why: {
              en: "Constant correcting can make a child stop talking. Listen first, then add a little.",
              es: "Corregir todo el tiempo puede hacer que el niño deje de hablar. Primero escuche y luego agregue un poco.",
            },
          },
        ],
      },
    ],
  },

  {
    id: "key-language-uses",
    title: { en: "Four ways we use language", es: "Cuatro usos del lenguaje" },
    goal: {
      en: "Tell narrate, inform, explain and argue apart, using everyday examples.",
      es: "Distinguir entre narrar, informar, explicar y argumentar, con ejemplos de todos los días.",
    },
    steps: [
      {
        kind: "scene",
        say: {
          en: "At school, children use language in four main ways. Narrate: tell what happened. Inform: describe something. Explain: say why or how. Argue: give an opinion with a reason. You already do all four at home.",
          es: "En la escuela, los niños usan el lenguaje de cuatro maneras principales. Narrar: contar qué pasó. Informar: describir algo. Explicar: decir por qué o cómo. Argumentar: dar una opinión con una razón. Usted ya hace las cuatro en casa.",
        },
        items: [
          {
            pic: "store",
            label: {
              en: "Narrate: what happened at the store",
              es: "Narrar: qué pasó en la tienda",
            },
          },
          {
            pic: "apple",
            label: { en: "Inform: describe a fruit", es: "Informar: describir una fruta" },
          },
          {
            pic: "ice",
            label: { en: "Explain: why ice melts", es: "Explicar: por qué se derrite el hielo" },
          },
          {
            pic: "child",
            label: { en: "Argue: my opinion and why", es: "Argumentar: mi opinión y por qué" },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Listen for the use.",
          es: "Escuche el uso.",
        },
        prompt: {
          en: "Yesterday we went to the store and bought milk.",
          es: "Yesterday we went to the store and bought milk.",
        },
        options: [
          {
            text: "Narrate",
            correct: true,
            why: {
              en: "Yes. It tells what happened, in order, in the past.",
              es: "Sí. Cuenta lo que pasó, en orden, en el pasado.",
            },
          },
          {
            text: "Inform",
            why: {
              en: "Informing describes how something is. This one tells events, so it narrates.",
              es: "Informar es describir cómo es algo. Esta cuenta sucesos, así que narra.",
            },
          },
          {
            text: "Argue",
            why: {
              en: "There is no opinion or reason here. It only tells what happened.",
              es: "Aquí no hay opinión ni razón. Solo cuenta lo que pasó.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Another one.",
          es: "Otro.",
        },
        prompt: {
          en: "An apple is round and red. It is sweet and crunchy.",
          es: "An apple is round and red. It is sweet and crunchy.",
        },
        options: [
          {
            text: "Inform",
            correct: true,
            why: {
              en: "Yes. It tells facts about what an apple is like.",
              es: "Sí. Da datos de cómo es una manzana.",
            },
          },
          {
            text: "Narrate",
            why: {
              en: "Narrating tells events in order. Nothing happens in this one.",
              es: "Narrar es contar sucesos en orden. Aquí no pasa nada.",
            },
          },
          {
            text: "Explain",
            why: {
              en: "Explaining says why or how. This only says what the apple is like.",
              es: "Explicar dice por qué o cómo. Esto solo dice cómo es la manzana.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Listen for a reason.",
          es: "Escuche si hay una razón.",
        },
        prompt: {
          en: "Ice melts because the air is warm.",
          es: "Ice melts because the air is warm.",
        },
        options: [
          {
            text: "Explain",
            correct: true,
            why: {
              en: "Yes. It tells why something happens.",
              es: "Sí. Dice por qué pasa algo.",
            },
          },
          {
            text: "Narrate",
            why: {
              en: "Narrating tells one event that happened. This gives a reason that is always true.",
              es: "Narrar cuenta un suceso. Esto da una razón que siempre es cierta.",
            },
          },
          {
            text: "Argue",
            why: {
              en: "Arguing gives an opinion. This is a fact about how ice works.",
              es: "Argumentar es dar una opinión. Esto es un hecho sobre el hielo.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Last one. Listen for an opinion.",
          es: "La última. Escuche si hay una opinión.",
        },
        prompt: {
          en: "I think we should walk to school because it is good exercise.",
          es: "I think we should walk to school because it is good exercise.",
        },
        options: [
          {
            text: "Argue",
            correct: true,
            why: {
              en: "Yes. I think shows an opinion, and because gives a reason for it.",
              es: "Sí. I think muestra una opinión y because da una razón para ella.",
            },
          },
          {
            text: "Inform",
            why: {
              en: "Informing gives facts. This one says what the speaker thinks should happen.",
              es: "Informar da datos. Esta dice lo que quien habla cree que debería pasar.",
            },
          },
          {
            text: "Narrate",
            why: {
              en: "Nothing is being told as a story. It is an opinion.",
              es: "No se está contando una historia. Es una opinión.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Now use it at home. Which question helps your child explain?",
          es: "Ahora úselo en casa. ¿Cuál pregunta ayuda a su hijo a explicar?",
        },
        prompt: {
          en: "Your child says: the plant died. What do you ask?",
          es: "Su hijo dice: la planta se murió. ¿Qué pregunta?",
        },
        options: [
          {
            text: "Why do you think that happened?",
            correct: true,
            why: {
              en: "Yes. Why invites a reason, so your child has to explain.",
              es: "Sí. Por qué invita a dar una razón, así que su hijo tiene que explicar.",
            },
          },
          {
            text: "Was it sad?",
            why: {
              en: "A yes or no question gets a very short answer.",
              es: "Una pregunta de sí o no da una respuesta muy corta.",
            },
          },
          {
            text: "What color was it?",
            why: {
              en: "That asks for a description. It does not ask for a reason.",
              es: "Eso pide una descripción. No pide una razón.",
            },
          },
        ],
      },
      {
        kind: "build",
        say: {
          en: "Build an opinion with a reason.",
          es: "Arme una opinión con una razón.",
        },
        prompt: {
          en: "Build: I think the park is fun because we play.",
          es: "Arme: I think the park is fun because we play.",
        },
        tiles: ["fun", "because", "the", "play.", "I", "park", "we", "is", "think"],
        answer: ["I", "think", "the", "park", "is", "fun", "because", "we", "play."],
        hint: {
          en: "Start with I think. Then the opinion. Then because and the reason.",
          es: "Empiece con I think. Luego la opinión. Luego because y la razón.",
        },
      },
    ],
  },

  {
    id: "cognates",
    title: { en: "Words that look alike", es: "Palabras que se parecen" },
    goal: {
      en: "Use Spanish-English cognates and watch out for false friends.",
      es: "Usar cognados entre español e inglés y cuidarse de los falsos amigos.",
    },
    steps: [
      {
        kind: "scene",
        say: {
          en: "Spanish and English share thousands of words that look and mean almost the same. They are called cognates. Family is familia. Telephone is teléfono. You already know many English words.",
          es: "El español y el inglés comparten miles de palabras que se parecen y significan casi lo mismo. Se llaman cognados. Family es familia. Telephone es teléfono. Usted ya conoce muchas palabras en inglés.",
        },
        items: [
          { pic: "family", label: { en: "family", es: "familia" } },
          { pic: "phone", label: { en: "telephone", es: "teléfono" } },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Find the Spanish word for music.",
          es: "Busque la palabra en español para music.",
        },
        prompt: {
          en: "In Spanish, music is...",
          es: "En español, music es...",
        },
        options: [
          {
            text: "música",
            correct: true,
            why: {
              en: "Yes. Música is a cognate: same word, one accent mark.",
              es: "Sí. Música es un cognado: casi la misma palabra, con acento.",
            },
          },
          {
            text: "museo",
            why: {
              en: "Museo means museum. It looks similar, but it is a different place.",
              es: "Museo significa museum. Se parece, pero es otro lugar.",
            },
          },
          {
            text: "mucho",
            why: {
              en: "Mucho means a lot. It starts the same way but has a different meaning.",
              es: "Mucho significa a lot. Empieza igual, pero tiene otro significado.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Another cognate.",
          es: "Otro cognado.",
        },
        prompt: {
          en: "What is the Spanish word for important?",
          es: "¿Cuál es la palabra en español para important?",
        },
        options: [
          {
            text: "importante",
            correct: true,
            why: {
              en: "Yes. Many English words ending in -ant match Spanish words ending in -ante.",
              es: "Sí. Muchas palabras en inglés que terminan en -ant coinciden con español -ante.",
            },
          },
          {
            text: "imposible",
            why: {
              en: "Imposible means impossible, another cognate, but a different word.",
              es: "Imposible significa impossible. También es un cognado, pero es otra palabra.",
            },
          },
          {
            text: "interesante",
            why: {
              en: "Interesante means interesting. A good cognate, but it is not important.",
              es: "Interesante significa interesting. Es un buen cognado, pero no es important.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Now go the other way, from Spanish to English.",
          es: "Ahora al revés, de español a inglés.",
        },
        prompt: {
          en: "What does the Spanish word problema mean in English?",
          es: "¿Qué significa en inglés la palabra problema?",
        },
        options: [
          {
            text: "problem",
            correct: true,
            why: {
              en: "Yes. Problema and problem match. The final -a drops off.",
              es: "Sí. Problema y problem coinciden. La -a final se cae.",
            },
          },
          {
            text: "program",
            why: {
              en: "Program is programa in Spanish. It is close, so check the letters.",
              es: "Program es programa en español. Se parece mucho, así que revise las letras.",
            },
          },
          {
            text: "probable",
            why: {
              en: "Probable means likely. It looks a bit like problema, but it is a different idea.",
              es: "Probable significa likely, que puede pasar. Se parece a problema, pero es otra idea.",
            },
          },
        ],
      },
      {
        kind: "scene",
        say: {
          en: "Careful: some words look alike but mean different things. They are false friends. A librería is a store where you buy books. A library, where you borrow books, is a biblioteca.",
          es: "Cuidado: algunas palabras se parecen, pero significan cosas distintas. Son falsos amigos. Una librería es una tienda donde se compran libros. Una library, donde se piden libros prestados, es una biblioteca.",
        },
        items: [
          {
            pic: "store",
            label: { en: "librería = bookstore", es: "librería = tienda de libros" },
          },
          { pic: "book", label: { en: "library = biblioteca", es: "library = biblioteca" } },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Here is a gentle one. It happens to many learners.",
          es: "Aquí hay uno delicado. Les pasa a muchas personas que aprenden.",
        },
        prompt: {
          en: "In English, embarrassed means you feel shy or ashamed. Which Spanish word is closest?",
          es: "En inglés, embarrassed significa sentir vergüenza. ¿Qué palabra en español se acerca más?",
        },
        options: [
          {
            text: "avergonzado",
            correct: true,
            why: {
              en: "Yes. Avergonzado or avergonzada is the feeling of embarrassment.",
              es: "Sí. Avergonzado o avergonzada es sentir vergüenza.",
            },
          },
          {
            text: "embarazada",
            why: {
              en: "Embarazada means pregnant, not embarrassed. This false friend surprises many people. Do not worry, it happens to everyone.",
              es: "Embarazada significa pregnant, no embarrassed. Este falso amigo sorprende a muchos. No se preocupe, nos pasa a todos.",
            },
          },
          {
            text: "emocionado",
            why: {
              en: "Emocionado means excited or moved. It is a feeling, but not shame.",
              es: "Emocionado significa excited o conmovido. Es un sentimiento, pero no es vergüenza.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "One more false friend, with a plan.",
          es: "Un falso amigo más, con un plan.",
        },
        prompt: {
          en: "You want to borrow a book for free. Where do you go?",
          es: "Usted quiere pedir prestado un libro sin pagar. ¿A dónde va?",
        },
        options: [
          {
            text: "the library",
            correct: true,
            why: {
              en: "Yes. A library lends books for free. In Spanish, that is a biblioteca.",
              es: "Sí. Una library presta libros gratis. En español, eso es una biblioteca.",
            },
          },
          {
            text: "the bookstore",
            why: {
              en: "A bookstore sells books. You pay there. In Spanish, a bookstore is a librería.",
              es: "Una bookstore vende libros. Allí se paga. En español, una bookstore es una librería.",
            },
          },
          {
            text: "the librería",
            why: {
              en: "Librería is a Spanish word. In English, say bookstore, and use library for borrowing.",
              es: "Librería es una palabra en español. En inglés se dice bookstore, y library es para pedir prestado.",
            },
          },
        ],
      },
    ],
  },

  {
    id: "word-order",
    title: { en: "Describing words go first", es: "Las palabras que describen van primero" },
    goal: {
      en: "Put the describing word before the noun in English.",
      es: "Poner la palabra que describe antes del sustantivo en inglés.",
    },
    steps: [
      {
        kind: "scene",
        say: {
          en: "In Spanish, the describing word usually comes after: el carro rojo. In English, it comes before: the red car.",
          es: "En español, la palabra que describe suele ir después: el carro rojo. En inglés va antes: the red car.",
        },
        items: [
          { pic: "car", label: { en: "the red car", es: "el carro rojo" } },
          { pic: "shirt", label: { en: "the blue shirt", es: "la camisa azul" } },
          { pic: "ball", label: { en: "the big ball", es: "la pelota grande" } },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Try Spanish to English.",
          es: "Pruebe de español a inglés.",
        },
        prompt: {
          en: "How do you say el carro rojo in English?",
          es: "¿Cómo se dice el carro rojo en inglés?",
        },
        options: [
          {
            text: "the red car",
            correct: true,
            why: {
              en: "Yes. Red goes before car, so the order is the, red, car.",
              es: "Sí. Red va antes de car, así que el orden es the, red, car.",
            },
          },
          {
            text: "the car red",
            why: {
              en: "This copies Spanish order. In English, put red before car.",
              es: "Esto copia el orden del español. En inglés, ponga red antes de car.",
            },
          },
          {
            text: "red the car",
            why: {
              en: "The word the comes first. Then the describing word: the red car.",
              es: "La palabra the va primero. Luego la que describe: the red car.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Again.",
          es: "Otra vez.",
        },
        prompt: {
          en: "How do you say el perro grande in English?",
          es: "¿Cómo se dice el perro grande en inglés?",
        },
        options: [
          {
            text: "the dog big",
            why: {
              en: "This is the Spanish order. In English, big comes before dog.",
              es: "Este es el orden del español. En inglés, big va antes de dog.",
            },
          },
          {
            text: "big dog the",
            why: {
              en: "The goes first. Then big, then dog.",
              es: "The va primero. Luego big y luego dog.",
            },
          },
          {
            text: "the big dog",
            correct: true,
            why: {
              en: "Yes. The, then big, then dog.",
              es: "Sí. The, luego big y luego dog.",
            },
          },
        ],
      },
      {
        kind: "build",
        say: {
          en: "Build a sentence with a describing word.",
          es: "Arme una oración con una palabra que describe.",
        },
        prompt: { en: "Build: I have a red car.", es: "Arme: I have a red car." },
        tiles: ["car.", "a", "have", "red", "I"],
        answer: ["I", "have", "a", "red", "car."],
        hint: {
          en: "Put red right before car.",
          es: "Ponga red justo antes de car.",
        },
      },
      {
        kind: "build",
        say: {
          en: "Another one, with a shirt.",
          es: "Otra más, con una camisa.",
        },
        prompt: { en: "Build: She wears a blue shirt.", es: "Arme: She wears a blue shirt." },
        tiles: ["shirt.", "blue", "a", "She", "wears"],
        answer: ["She", "wears", "a", "blue", "shirt."],
        hint: {
          en: "The color goes before the thing: blue, then shirt.",
          es: "El color va antes de la cosa: blue y luego shirt.",
        },
      },
      {
        kind: "choose",
        say: {
          en: "When there are two describing words, size usually comes before color.",
          es: "Cuando hay dos palabras que describen, el tamaño suele ir antes del color.",
        },
        prompt: {
          en: "Which sentence sounds right in English?",
          es: "¿Cuál oración suena bien en inglés?",
        },
        options: [
          {
            text: "I have a big red ball.",
            correct: true,
            why: {
              en: "Yes. Size comes first, then color, then the thing.",
              es: "Sí. Primero el tamaño, luego el color y luego la cosa.",
            },
          },
          {
            text: "I have a red big ball.",
            why: {
              en: "Both words are before ball, which is good. But size usually goes before color.",
              es: "Las dos palabras van antes de ball, y eso está bien. Pero el tamaño suele ir antes del color.",
            },
          },
          {
            text: "I have a ball big red.",
            why: {
              en: "The describing words are after the thing. Move them before ball.",
              es: "Las palabras que describen van después de la cosa. Muévalas antes de ball.",
            },
          },
        ],
      },
      {
        kind: "build",
        say: {
          en: "Try size, then color.",
          es: "Pruebe tamaño y luego color.",
        },
        prompt: {
          en: "Build: He kicks a big white ball.",
          es: "Arme: He kicks a big white ball.",
        },
        tiles: ["ball.", "big", "He", "white", "a", "kicks"],
        answer: ["He", "kicks", "a", "big", "white", "ball."],
        hint: {
          en: "After a, put big, then white, then ball.",
          es: "Después de a, ponga big, luego white y luego ball.",
        },
      },
    ],
  },

  {
    id: "past-tense",
    title: { en: "Talking about yesterday", es: "Hablar de ayer" },
    goal: {
      en: "Use past tense verbs, like walked, played and went.",
      es: "Usar verbos en pasado, como walked, played y went.",
    },
    steps: [
      {
        kind: "scene",
        say: {
          en: "To talk about yesterday, most verbs add -ed. Walk becomes walked. Play becomes played. Some verbs change completely. Go becomes went.",
          es: "Para hablar de ayer, la mayoría de los verbos agrega -ed. Walk pasa a walked. Play pasa a played. Algunos verbos cambian por completo. Go pasa a went.",
        },
        items: [
          { pic: "park", label: { en: "walk, walked", es: "caminar, caminé" } },
          { pic: "ball", label: { en: "play, played", es: "jugar, jugué" } },
          { pic: "school", label: { en: "go, went", es: "ir, fui" } },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Pick the right form.",
          es: "Elija la forma correcta.",
        },
        prompt: {
          en: "Yesterday I ___ to the park.",
          es: "Yesterday I ___ to the park.",
        },
        options: [
          {
            text: "walked",
            correct: true,
            why: {
              en: "Yes. Yesterday is in the past, so walk becomes walked.",
              es: "Sí. Yesterday es pasado, así que walk pasa a walked.",
            },
          },
          {
            text: "walk",
            why: {
              en: "Walk is for now. Yesterday is past, so add -ed: walked.",
              es: "Walk es para el presente. Yesterday es pasado, así que agregue -ed: walked.",
            },
          },
          {
            text: "walking",
            why: {
              en: "Walking is for something in progress. For a finished action, use walked.",
              es: "Walking es para algo que está pasando. Para una acción terminada, use walked.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Another regular verb.",
          es: "Otro verbo regular.",
        },
        prompt: {
          en: "Yesterday we ___ with the ball.",
          es: "Yesterday we ___ with the ball.",
        },
        options: [
          {
            text: "play",
            why: {
              en: "Play is for now. Yesterday is past, so add -ed.",
              es: "Play es para el presente. Yesterday es pasado, así que agregue -ed.",
            },
          },
          {
            text: "played",
            correct: true,
            why: {
              en: "Yes. Play plus -ed makes played.",
              es: "Sí. Play más -ed da played.",
            },
          },
          {
            text: "plays",
            why: {
              en: "Plays is for now, with he or she. For yesterday, say played.",
              es: "Plays es para el presente, con he o she. Para ayer, diga played.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Now an irregular verb. It does not follow the -ed rule.",
          es: "Ahora un verbo irregular. No sigue la regla de -ed.",
        },
        prompt: {
          en: "Yesterday I ___ to school.",
          es: "Yesterday I ___ to school.",
        },
        options: [
          {
            text: "went",
            correct: true,
            why: {
              en: "Yes. Went is the past of go. Irregular verbs have to be learned one by one.",
              es: "Sí. Went es el pasado de go. Los verbos irregulares se aprenden uno por uno.",
            },
          },
          {
            text: "goed",
            why: {
              en: "Many children say goed, and it is a normal step. But go is irregular. The past is went.",
              es: "Muchos niños dicen goed, y es un paso normal. Pero go es irregular. El pasado es went.",
            },
          },
          {
            text: "go",
            why: {
              en: "Go is for now. For yesterday, use went.",
              es: "Go es para el presente. Para ayer, use went.",
            },
          },
        ],
      },
      {
        kind: "build",
        say: {
          en: "Build a sentence about yesterday.",
          es: "Arme una oración sobre ayer.",
        },
        prompt: {
          en: "Build: Yesterday I walked to the park.",
          es: "Arme: Yesterday I walked to the park.",
        },
        tiles: ["the", "park.", "I", "Yesterday", "to", "walked"],
        answer: ["Yesterday", "I", "walked", "to", "the", "park."],
        hint: {
          en: "Start with Yesterday. Then who, then walked, then where.",
          es: "Empiece con Yesterday. Luego quién, luego walked y luego dónde.",
        },
      },
      {
        kind: "build",
        say: {
          en: "Now with played.",
          es: "Ahora con played.",
        },
        prompt: {
          en: "Build: Yesterday we played with the ball.",
          es: "Arme: Yesterday we played with the ball.",
        },
        tiles: ["with", "ball.", "the", "we", "Yesterday", "played"],
        answer: ["Yesterday", "we", "played", "with", "the", "ball."],
        hint: {
          en: "Yesterday first, then we played, then with the ball.",
          es: "Primero Yesterday, luego we played y luego with the ball.",
        },
      },
      {
        kind: "build",
        say: {
          en: "Last one, with went. Yesterday can go at the end too.",
          es: "La última, con went. Yesterday también puede ir al final.",
        },
        prompt: {
          en: "Build: I went to school yesterday.",
          es: "Arme: I went to school yesterday.",
        },
        tiles: ["yesterday.", "went", "school", "I", "to"],
        answer: ["I", "went", "to", "school", "yesterday."],
        hint: {
          en: "Who, then went, then where, then when.",
          es: "Quién, luego went, luego dónde y luego cuándo.",
        },
      },
    ],
  },

  {
    id: "question-words",
    title: { en: "Ask better questions about school", es: "Mejores preguntas sobre la escuela" },
    goal: {
      en: "Use who, what, where, when and why to get your child talking.",
      es: "Usar who, what, where, when y why para que su hijo hable más.",
    },
    steps: [
      {
        kind: "scene",
        say: {
          en: "Five question words open a conversation. Who asks about people. What asks about things. Where asks about places. When asks about time. Why asks for a reason.",
          es: "Cinco palabras de pregunta abren una conversación. Who pregunta por personas. What pregunta por cosas. Where pregunta por lugares. When pregunta por el tiempo. Why pide una razón.",
        },
        items: [
          { pic: "teacher", label: { en: "Who? the teacher", es: "¿Quién? la maestra" } },
          { pic: "book", label: { en: "What? a book", es: "¿Qué? un libro" } },
          { pic: "school", label: { en: "Where? at school", es: "¿Dónde? en la escuela" } },
          { pic: "clock", label: { en: "When? at lunch", es: "¿Cuándo? a la hora del almuerzo" } },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Pick the right question word.",
          es: "Elija la palabra de pregunta correcta.",
        },
        prompt: {
          en: "You want to know about a person. Which word do you use?",
          es: "Usted quiere saber de una persona. ¿Qué palabra usa?",
        },
        options: [
          {
            text: "Who",
            correct: true,
            why: {
              en: "Yes. Who asks about people: Who sat with you?",
              es: "Sí. Who pregunta por personas: Who sat with you?",
            },
          },
          {
            text: "Where",
            why: {
              en: "Where asks about a place, not a person.",
              es: "Where pregunta por un lugar, no por una persona.",
            },
          },
          {
            text: "When",
            why: {
              en: "When asks about time, not a person.",
              es: "When pregunta por el tiempo, no por una persona.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Now think about time.",
          es: "Ahora piense en el tiempo.",
        },
        prompt: {
          en: "Which question asks about time?",
          es: "¿Cuál pregunta es sobre el tiempo?",
        },
        options: [
          {
            text: "When did you eat lunch?",
            correct: true,
            why: {
              en: "Yes. When asks about time. The answer could be at noon.",
              es: "Sí. When pregunta por el tiempo. La respuesta podría ser at noon.",
            },
          },
          {
            text: "Where did you eat lunch?",
            why: {
              en: "Where asks about a place. The answer would be in the cafeteria.",
              es: "Where pregunta por un lugar. La respuesta sería in the cafeteria.",
            },
          },
          {
            text: "Who ate lunch?",
            why: {
              en: "Who asks about people. The answer would be a name.",
              es: "Who pregunta por personas. La respuesta sería un nombre.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Some questions get short answers. Others get your child talking.",
          es: "Algunas preguntas tienen respuestas cortas. Otras hacen que su hijo hable.",
        },
        prompt: {
          en: "Which question makes your child say more than yes or no?",
          es: "¿Cuál pregunta hace que su hijo diga más que sí o no?",
        },
        options: [
          {
            text: "What did you learn today?",
            correct: true,
            why: {
              en: "Yes. What starts an open answer. Your child has to tell something.",
              es: "Sí. What abre una respuesta amplia. Su hijo tiene que contar algo.",
            },
          },
          {
            text: "Did you have a good day?",
            why: {
              en: "This can be answered with just yes or no.",
              es: "Esto se puede contestar solo con sí o no.",
            },
          },
          {
            text: "Was school fun?",
            why: {
              en: "This is also a yes or no question. Start with a question word instead.",
              es: "Esta también es de sí o no. Mejor empiece con una palabra de pregunta.",
            },
          },
        ],
      },
      {
        kind: "build",
        say: {
          en: "Build the question. Question word first, then did you, then the action.",
          es: "Arme la pregunta. Primero la palabra de pregunta, luego did you y luego la acción.",
        },
        prompt: {
          en: "Build: What did you learn today?",
          es: "Arme: What did you learn today?",
        },
        tiles: ["today?", "you", "What", "learn", "did"],
        answer: ["What", "did", "you", "learn", "today?"],
        hint: {
          en: "Start with What. Then did you. The question mark goes on the last word.",
          es: "Empiece con What. Luego did you. El signo de pregunta va en la última palabra.",
        },
      },
      {
        kind: "choose",
        say: {
          en: "Now go deeper.",
          es: "Ahora profundice.",
        },
        prompt: {
          en: "You want your child to explain a reason. Which word do you start with?",
          es: "Usted quiere que su hijo explique una razón. ¿Con qué palabra empieza?",
        },
        options: [
          {
            text: "Why",
            correct: true,
            why: {
              en: "Yes. Why asks for a reason: Why did you like it?",
              es: "Sí. Why pide una razón: Why did you like it?",
            },
          },
          {
            text: "Who",
            why: {
              en: "Who asks for a person. For a reason, use why.",
              es: "Who pide una persona. Para una razón, use why.",
            },
          },
          {
            text: "Where",
            why: {
              en: "Where asks for a place. For a reason, use why.",
              es: "Where pide un lugar. Para una razón, use why.",
            },
          },
        ],
      },
      {
        kind: "build",
        say: {
          en: "One more question to try tonight. You can ask it in Spanish too.",
          es: "Una pregunta más para probar esta noche. También puede hacerla en español.",
        },
        prompt: {
          en: "Build: Where did you sit at lunch?",
          es: "Arme: Where did you sit at lunch?",
        },
        tiles: ["lunch?", "sit", "did", "Where", "at", "you"],
        answer: ["Where", "did", "you", "sit", "at", "lunch?"],
        hint: {
          en: "Where first, then did you, then sit, then at lunch.",
          es: "Primero Where, luego did you, luego sit y luego at lunch.",
        },
      },
    ],
  },

  {
    id: "math-talk",
    title: { en: "Math words at home", es: "Palabras de matemáticas en casa" },
    goal: {
      en: "Use more, less, equal, half, add and take away with real things.",
      es: "Usar more, less, equal, half, add y take away con cosas reales.",
    },
    steps: [
      {
        kind: "scene",
        say: {
          en: "Count what you see. There are 5 apples and 3 bananas. Five is more than three. Three is less than five.",
          es: "Cuente lo que ve. Hay 5 manzanas y 3 bananas. Cinco es más que tres. Tres es menos que cinco.",
        },
        items: [
          { pic: "apple", label: { en: "5 apples", es: "5 manzanas" }, count: 5 },
          { pic: "banana", label: { en: "3 bananas", es: "3 bananas" }, count: 3 },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Compare the apples and bananas.",
          es: "Compare las manzanas y las bananas.",
        },
        prompt: {
          en: "There are 5 apples and 3 bananas. Which sentence is true?",
          es: "Hay 5 manzanas y 3 bananas. ¿Cuál oración es verdadera?",
        },
        options: [
          {
            text: "There are more apples than bananas.",
            correct: true,
            why: {
              en: "Yes. 5 is more than 3, so there are more apples.",
              es: "Sí. 5 es más que 3, así que hay más manzanas.",
            },
          },
          {
            text: "There are more bananas than apples.",
            why: {
              en: "Check the counts: 3 bananas and 5 apples. Bananas are less, not more.",
              es: "Revise los números: 3 bananas y 5 manzanas. Las bananas son menos, no más.",
            },
          },
          {
            text: "There are the same number of apples and bananas.",
            why: {
              en: "The same number is called equal. Here 5 and 3 are not equal.",
              es: "Igual cantidad se dice equal. Aquí 5 y 3 no son iguales.",
            },
          },
        ],
      },
      {
        kind: "scene",
        say: {
          en: "Now 4 cups and 4 plates. When two amounts are the same, we say they are equal.",
          es: "Ahora 4 tazas y 4 platos. Cuando dos cantidades son iguales, decimos equal.",
        },
        items: [
          { pic: "cup", label: { en: "4 cups", es: "4 tazas" }, count: 4 },
          { pic: "plate", label: { en: "4 plates", es: "4 platos" }, count: 4 },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Say it with the math word.",
          es: "Dígalo con la palabra de matemáticas.",
        },
        prompt: {
          en: "There are 4 cups and 4 plates. Which sentence is true?",
          es: "Hay 4 tazas y 4 platos. ¿Cuál oración es verdadera?",
        },
        options: [
          {
            text: "The number of cups is equal to the number of plates.",
            correct: true,
            why: {
              en: "Yes. 4 and 4 are the same, so they are equal.",
              es: "Sí. 4 y 4 son lo mismo, así que son equal.",
            },
          },
          {
            text: "There are more cups than plates.",
            why: {
              en: "Count again: 4 cups and 4 plates. Neither is more.",
              es: "Cuente otra vez: 4 tazas y 4 platos. Ninguno es más.",
            },
          },
          {
            text: "There are fewer cups than plates.",
            why: {
              en: "Count again: 4 and 4. Neither has fewer.",
              es: "Cuente otra vez: 4 y 4. Ninguno tiene menos.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Add means put together. 3 plus 2.",
          es: "Add significa juntar. 3 más 2.",
        },
        prompt: {
          en: "You have 3 apples. Someone gives you 2 more. You add them. How many apples do you have?",
          es: "Usted tiene 3 manzanas. Alguien le da 2 más. Las suma. ¿Cuántas manzanas tiene?",
        },
        options: [
          {
            text: "5 apples",
            correct: true,
            why: {
              en: "Yes. 3 + 2 = 5. Add means put together.",
              es: "Sí. 3 + 2 = 5. Add significa juntar.",
            },
          },
          {
            text: "1 apple",
            why: {
              en: "1 comes from 3 - 2. That is take away. Here you add: 3 + 2 = 5.",
              es: "1 sale de 3 - 2. Eso es take away. Aquí se suma: 3 + 2 = 5.",
            },
          },
          {
            text: "6 apples",
            why: {
              en: "Count again: 3, then 4, 5. Two more makes 5, not 6.",
              es: "Cuente otra vez: 3, luego 4, 5. Dos más da 5, no 6.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Take away means remove some. Then we ask how many are left.",
          es: "Take away significa quitar. Luego preguntamos cuántos quedan.",
        },
        prompt: {
          en: "You have 7 carrots. You eat 3. You take away 3. How many carrots are left?",
          es: "Usted tiene 7 zanahorias. Se come 3. Quita 3. ¿Cuántas zanahorias quedan?",
        },
        options: [
          {
            text: "4 carrots",
            correct: true,
            why: {
              en: "Yes. 7 - 3 = 4. Take away means you have fewer.",
              es: "Sí. 7 - 3 = 4. Take away significa que quedan menos.",
            },
          },
          {
            text: "10 carrots",
            why: {
              en: "10 comes from 7 + 3. That is add. Here you take away: 7 - 3 = 4.",
              es: "10 sale de 7 + 3. Eso es add. Aquí se quita: 7 - 3 = 4.",
            },
          },
          {
            text: "3 carrots",
            why: {
              en: "3 is how many you ate. The question asks how many are left: 7 - 3 = 4.",
              es: "3 es cuántas se comió. La pregunta es cuántas quedan: 7 - 3 = 4.",
            },
          },
        ],
      },
      {
        kind: "choose",
        say: {
          en: "Half means two equal parts. One of the two parts is a half.",
          es: "Half significa dos partes iguales. Una de las dos partes es la mitad.",
        },
        prompt: {
          en: "A plate has 6 slices of bread. You eat half. How many slices do you eat?",
          es: "Un plato tiene 6 rebanadas de pan. Usted se come la mitad. ¿Cuántas rebanadas se come?",
        },
        options: [
          {
            text: "3 slices",
            correct: true,
            why: {
              en: "Yes. 6 split into 2 equal parts is 3 and 3. Half of 6 is 3.",
              es: "Sí. 6 dividido en 2 partes iguales es 3 y 3. La mitad de 6 es 3.",
            },
          },
          {
            text: "2 slices",
            why: {
              en: "2 would be one of 3 equal parts. Half means 2 equal parts: 3 and 3.",
              es: "2 sería una de 3 partes iguales. Half es en 2 partes iguales: 3 y 3.",
            },
          },
          {
            text: "12 slices",
            why: {
              en: "12 is double 6. Half is smaller than the whole: 3.",
              es: "12 es el doble de 6. La mitad es menos que el total: 3.",
            },
          },
        ],
      },
      {
        kind: "build",
        say: {
          en: "Say a comparison out loud. Build it first.",
          es: "Diga una comparación en voz alta. Primero arme la oración.",
        },
        prompt: { en: "Build: Five is more than three.", es: "Arme: Five is more than three." },
        tiles: ["than", "three.", "Five", "more", "is"],
        answer: ["Five", "is", "more", "than", "three."],
        hint: {
          en: "Say the bigger number first. Then is more than. The smaller number is last.",
          es: "Diga primero el número mayor. Luego is more than. El número menor va al final.",
        },
      },
    ],
  },
];
