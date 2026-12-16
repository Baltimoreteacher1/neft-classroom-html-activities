// Four-Domain Quests for Grades 6-8. Same shapes as quests-35.js; longer texts and more academic language.
//   main-street-lot  Social Studies (civics) · Argue   (a city council weighs a park against a parking lot)
//   lunch-survey     Math (statistics, ratios) · Inform (survey counts, percents and comparisons)
// Math check: 54 + 42 + 24 = 120; 54/120 = 45%, 42/120 = 35%, 24/120 = 20%; 54 − 42 = 12; half of 120 is 60.
export default [
  {
    id: "main-street-lot",
    band: "6-8",
    area: "Social Studies",
    areaEs: "Estudios sociales",
    klu: "Argue",
    title: "The Empty Lot: Park or Parking?",
    titleEs: "El terreno vacío: ¿parque o estacionamiento?",
    situation:
      "The city council will decide what to build on an empty lot near your school. Listen to the public meeting, debate a classmate, read the news report and write an argument.",
    situationEs:
      "El concejo municipal decidirá qué construir en un terreno vacío cerca de tu escuela. Escucha la reunión pública, debate con un compañero, lee la noticia y escribe un argumento.",
    goal: "Argue for one plan with a claim, evidence and an answer to the other side.",
    goalEs:
      "Argumenta a favor de un plan con una afirmación, evidencia y una respuesta al otro lado.",
    scene: "council",
    listen: {
      speaker: [
        "Council member Ortiz at a public meeting",
        "La concejala Ortiz en una reunión pública",
      ],
      script: [
        "Good evening. This is a public meeting of the Riverside City Council. Tonight we discuss the empty lot on Main Street.",
        "Option one is a small park with trees, benches and a playground. Supporters say the neighborhood has no green space within a ten-minute walk.",
        "Option two is a parking lot with eighty spaces. Supporters say shoppers cannot find parking, and some stores are losing customers.",
        "The park would cost about four hundred thousand dollars. The parking lot would cost about three hundred thousand dollars, and it would earn money from parking fees.",
        "Residents may speak for two minutes each. The council will vote next Tuesday.",
      ],
      question: [
        "What main reason do supporters give for the parking lot?",
        "¿Qué razón principal dan los partidarios del estacionamiento?",
      ],
      options: [
        {
          id: "shoppers",
          text: "Shoppers cannot find parking, so stores lose customers.",
          es: "Los compradores no encuentran estacionamiento, así que las tiendas pierden clientes.",
        },
        {
          id: "green",
          text: "The neighborhood has no green space nearby.",
          es: "El vecindario no tiene un área verde cerca.",
          feedback: [
            "That is the reason for the park, not the parking lot. Listen again to option two.",
            "Esa es la razón del parque, no del estacionamiento. Escucha otra vez la opción dos.",
          ],
        },
        {
          id: "costs",
          text: "It costs more than the park.",
          es: "Cuesta más que el parque.",
          feedback: [
            "Check the numbers: the parking lot costs less, about three hundred thousand dollars.",
            "Revisa los números: el estacionamiento cuesta menos, unos trescientos mil dólares.",
          ],
        },
        {
          id: "speak",
          text: "Residents can speak for two minutes.",
          es: "Los residentes pueden hablar dos minutos.",
          feedback: [
            "That is a meeting rule, not a reason. Listen for what supporters of option two say.",
            "Esa es una regla de la reunión, no una razón. Escucha lo que dicen los partidarios de la opción dos.",
          ],
        },
      ],
      answer: "shoppers",
      hints: [
        [
          "There are two options. Which one is the parking lot?",
          "Hay dos opciones. ¿Cuál es el estacionamiento?",
        ],
        [
          'Listen for "Supporters say" right after option two.',
          'Escucha "Supporters say" justo después de la opción dos.',
        ],
        [
          "The reason is about shoppers and stores.",
          "La razón tiene que ver con compradores y tiendas.",
        ],
      ],
      minCatch: 4,
      catch: [
        {
          w: "council",
          said: true,
          meaning: "a group of leaders who make decisions for a city",
          es: "concejo (cognado)",
        },
        { w: "taxes", said: false },
        {
          w: "supporters",
          said: true,
          meaning: "people who are for an idea",
          es: "partidarios",
          alt: ["support", "supporter"],
        },
        {
          w: "residents",
          said: true,
          meaning: "people who live in a place",
          es: "residentes (cognado)",
          alt: ["resident"],
        },
        { w: "mayor", said: false },
        { w: "green space", said: true, meaning: "land with grass and trees", es: "área verde" },
        {
          w: "cost",
          said: true,
          meaning: "the price you pay",
          es: "costo (cognado)",
          alt: ["costs"],
        },
        { w: "election", said: false },
        { w: "vote", said: true, meaning: "choose as a group", es: "votar (cognado)" },
      ],
    },
    speak: {
      partner: {
        name: "Jordan",
        role: ["your debate partner", "tu compañero de debate"],
        accent: "#C8553D",
      },
      setting: [
        "Social studies class, a practice debate",
        "Clase de estudios sociales, un debate de práctica",
      ],
      turns: [
        {
          ask: [
            "Which option do you support, the park or the parking lot?",
            "¿Qué opción apoyas, el parque o el estacionamiento?",
          ],
          frames: [
            { text: "I support the ___ because ___.", move: "claim" },
            { text: "In my opinion, the city should build ___.", move: "claim" },
          ],
          model: "I support the park because the neighborhood has no green space.",
          modelEs: "Apoyo el parque porque el vecindario no tiene área verde.",
          targets: ["park", "parking", "green space", "customers", "stores"],
          reply: {
            strong: ["Okay, that is a clear position.", "Bien, esa es una postura clara."],
            some: [
              "So which one do you choose? Say park or parking lot.",
              "Entonces, ¿cuál eliges? Di park o parking lot.",
            ],
          },
          wordReplies: {
            "green space": [
              "Green space. Kids need somewhere to play.",
              "Área verde. Los niños necesitan un lugar para jugar.",
            ],
            customers: [
              "Customers matter. Stores need them to stay open.",
              "Los clientes importan. Las tiendas los necesitan para seguir abiertas.",
            ],
          },
        },
        {
          ask: ["What evidence supports your claim?", "¿Qué evidencia apoya tu afirmación?"],
          frames: [
            { text: "One reason is that ___.", move: "evidence" },
            { text: "According to the meeting, ___.", move: "evidence" },
          ],
          model: "According to the meeting, the parking lot would cost less and earn money.",
          modelEs: "Según la reunión, el estacionamiento costaría menos y ganaría dinero.",
          targets: [
            "cost",
            "dollars",
            "customers",
            "green space",
            "walk",
            "spaces",
            "money",
            "residents",
          ],
          reply: {
            strong: [
              "That is evidence, not just an opinion.",
              "Eso es evidencia, no solo una opinión.",
            ],
            some: [
              "That sounds like an opinion. What fact from the meeting shows it?",
              "Eso suena a opinión. ¿Qué dato de la reunión lo muestra?",
            ],
          },
          wordReplies: {
            cost: [
              "Cost is a strong point. The council has a budget.",
              "El costo es un buen punto. El concejo tiene un presupuesto.",
            ],
            walk: [
              "A ten-minute walk is far for small kids.",
              "Una caminata de diez minutos es lejos para los niños pequeños.",
            ],
          },
        },
        {
          ask: [
            "Someone disagrees with you. What would you say to them?",
            "Alguien no está de acuerdo contigo. ¿Qué le dirías?",
          ],
          frames: [
            { text: "Some people think ___, but ___.", move: "counter" },
            { text: "Although ___, I still believe ___.", move: "counter" },
          ],
          model: "Some people think the park costs too much, but children need green space.",
          modelEs:
            "Algunas personas piensan que el parque cuesta demasiado, pero los niños necesitan áreas verdes.",
          targets: ["but", "although", "however", "cost", "green space", "customers"],
          reply: {
            strong: [
              "You answered my idea. You kept your own claim too. Nice.",
              "Respondiste a mi idea. También mantuviste tu afirmación. Bien.",
            ],
            some: [
              "Tell me what the other side thinks first, then use but.",
              "Primero dime qué piensa el otro lado y luego usa but.",
            ],
          },
          wordReplies: {
            although: [
              "Although is a strong way to answer the other side.",
              "Although es una buena manera de responder al otro lado.",
            ],
            however: [
              "However shows you are turning to your side.",
              "However muestra que vuelves a tu postura.",
            ],
          },
        },
      ],
    },
    read: {
      title: [
        "News report: Council Weighs Two Plans for Main Street Lot",
        "Noticia: El concejo evalúa dos planes para el terreno de Main Street",
      ],
      question: [
        "Find one fact that supports the park. Then find one fact that supports the parking lot. Tap each one to pin it.",
        "Busca un dato que apoye el parque. Luego busca un dato que apoye el estacionamiento. Toca cada uno para fijarlo.",
      ],
      text: [
        {
          id: "s1",
          s: "The Riverside City Council will vote on Tuesday on the future of the empty lot on Main Street.",
          feedback: [
            "This tells when the vote is. It is not a reason for either side.",
            "Esto dice cuándo es la votación. No es una razón para ningún lado.",
          ],
        },
        {
          id: "s2",
          s: "A city study found that 1,200 children live within half a mile of the lot, and the nearest park is 1.5 miles away.",
          keys: ["1,200", "children", "nearest park", "1.5 miles", "study"],
        },
        {
          id: "s3",
          s: "Store owners reported that sales fell 15 percent last year, and many blamed the lack of parking.",
          keys: ["15 percent", "sales", "store owners", "lack of parking"],
        },
        {
          id: "s4",
          s: "The meeting will begin at 7 p.m. in City Hall.",
          feedback: [
            "This tells about the meeting. Look for facts about the plans.",
            "Esto habla de la reunión. Busca datos sobre los planes.",
          ],
        },
        {
          id: "s5",
          s: '"I just think parks are nicer," said one resident.',
          feedback: [
            "This is an opinion with no facts. Strong arguments use evidence, like numbers from a study.",
            "Es una opinión sin datos. Los argumentos fuertes usan evidencia, como números de un estudio.",
          ],
        },
        {
          id: "s6",
          s: "Both plans would take about one year to build.",
          feedback: [
            "This is true for both plans, so it does not support one side over the other.",
            "Esto es cierto para los dos planes, así que no apoya a un lado más que al otro.",
          ],
        },
      ],
      need: ["s2", "s3"],
      hints: [
        [
          "Facts often have numbers. Which sentences have numbers about the plans?",
          "Los datos suelen tener números. ¿Qué oraciones tienen números sobre los planes?",
        ],
        [
          "One fact is about children and parks. One fact is about stores and sales.",
          "Un dato es sobre los niños y los parques. Otro es sobre las tiendas y las ventas.",
        ],
      ],
      glossary: [
        { w: "weighs", def: "thinks carefully about", es: "evalúa, sopesa" },
        { w: "study", def: "a careful look at facts", es: "estudio (cognado)" },
        { w: "blamed", def: "said something caused a problem", es: "culparon" },
        { w: "lack", def: "not having enough", es: "falta" },
        { w: "percent", def: "out of 100", es: "por ciento" },
      ],
    },
    write: {
      move: "bbs",
      stem: "The council has to choose between a park and a parking lot",
      prompts: {
        because: ["Why does this choice matter?", "¿Por qué importa esta decisión?"],
        but: ["What makes the choice hard?", "¿Qué hace difícil la decisión?"],
        so: ["What should the council do?", "¿Qué debe hacer el concejo?"],
      },
      prompt: [
        "Write an argument to the city council. First, say your claim. Next, give evidence. Then answer someone who does not agree. End with what the council should do.",
        "Escribe un argumento para el concejo municipal. Primero, di tu afirmación. Luego, da evidencia. Después, responde a alguien que no está de acuerdo. Termina con lo que debe hacer el concejo.",
      ],
      frames: [
        "The council should build ___.",
        "One reason is that ___.",
        "The news report says that ___.",
        "Some people think ___, but ___.",
        "For these reasons, ___.",
      ],
      model:
        "Our school should start the day at 8:30 instead of 7:45. One reason is that students need sleep to focus. Sleep experts say that teenagers need 8 to 10 hours of sleep each night. Some people think a later start would make bus schedules harder, but other districts have solved that problem. For these reasons, a later start would help students learn.",
      minWords: 45,
      minSentences: 4,
      checks: [
        {
          id: "claim",
          en: 'Say your claim with "should".',
          es: 'Di tu afirmación con "should".',
          any: ["should"],
        },
        {
          id: "counter",
          en: "Answer the other side (but, however, although).",
          es: "Responde al otro lado (but, however, although).",
          any: ["but", "however", "although", "some people"],
        },
      ],
    },
  },
  {
    id: "lunch-survey",
    band: "6-8",
    area: "Math",
    areaEs: "Matemáticas",
    klu: "Inform",
    title: "What Does the Lunch Survey Show?",
    titleEs: "¿Qué muestra la encuesta del almuerzo?",
    situation:
      "The student council surveyed seventh graders about a new lunch station. Listen to the results, talk through the numbers, read the report and inform the principal.",
    situationEs:
      "El consejo estudiantil hizo una encuesta a los estudiantes de séptimo grado sobre una nueva estación de almuerzo. Escucha los resultados, comenta los números, lee el informe e informa a la directora.",
    goal: "Inform others about data using exact numbers, percents and comparisons.",
    goalEs: "Informa a otros sobre datos con números exactos, porcentajes y comparaciones.",
    scene: "cafeteria",
    listen: {
      speaker: [
        "Student council president at the morning meeting",
        "La presidenta del consejo estudiantil en la reunión de la mañana",
      ],
      script: [
        "Good morning! The student council has the results of our lunch survey.",
        "We asked 120 seventh graders one question: which new lunch station do you want?",
        "Fifty-four students chose a salad bar. Forty-two students chose a pasta station. Twenty-four students chose a soup station.",
        "That means the salad bar got the most votes, but it did not get more than half of the votes.",
        "We will share a full report with the principal on Friday.",
      ],
      question: [
        "How many students chose the pasta station?",
        "¿Cuántos estudiantes eligieron la estación de pasta?",
      ],
      options: [
        {
          id: "n54",
          text: "54",
          es: "54",
          feedback: [
            "Fifty-four is the number for the salad bar. Listen for the pasta number.",
            "Cincuenta y cuatro es el número de la barra de ensaladas. Escucha el número de la pasta.",
          ],
        },
        { id: "n42", text: "42", es: "42" },
        {
          id: "n24",
          text: "24",
          es: "24",
          feedback: [
            "Twenty-four students chose the soup station. Listen for pasta.",
            "Veinticuatro estudiantes eligieron la sopa. Escucha la pasta.",
          ],
        },
        {
          id: "n120",
          text: "120",
          es: "120",
          feedback: [
            "One hundred twenty is how many students answered in all.",
            "Ciento veinte es el total de estudiantes que respondieron.",
          ],
        },
      ],
      answer: "n42",
      hints: [
        ["Three numbers go with three stations.", "Tres números van con tres estaciones."],
        [
          "The pasta number comes right after the salad bar number.",
          "El número de la pasta viene justo después del número de la barra de ensaladas.",
        ],
        ["It is less than 54 and more than 24.", "Es menos de 54 y más de 24."],
      ],
      minCatch: 4,
      catch: [
        {
          w: "survey",
          said: true,
          meaning: "a set of questions you ask many people",
          es: "encuesta",
          alt: ["surveyed"],
        },
        { w: "average", said: false },
        {
          w: "results",
          said: true,
          meaning: "what you find out at the end",
          es: "resultados (cognado)",
          alt: ["result"],
        },
        {
          w: "votes",
          said: true,
          meaning: "choices people make",
          es: "votos (cognado)",
          alt: ["vote", "voted"],
        },
        { w: "graph", said: false },
        {
          w: "station",
          said: true,
          meaning: "a counter for one kind of food",
          es: "estación (cognado)",
        },
        { w: "half", said: true, meaning: "one of two equal parts; 50%", es: "la mitad" },
        { w: "percent", said: false },
        {
          w: "report",
          said: true,
          meaning: "a paper that shares information",
          es: "informe, reporte",
        },
      ],
    },
    speak: {
      partner: {
        name: "Priya",
        role: ["a student council member", "una miembro del consejo estudiantil"],
        accent: "#C8553D",
      },
      setting: [
        "Council table, checking the numbers",
        "La mesa del consejo, revisando los números",
      ],
      turns: [
        {
          ask: [
            "Which lunch station got the most votes?",
            "¿Qué estación de almuerzo recibió más votos?",
          ],
          frames: [
            { text: "The ___ got the most votes, with ___ students.", move: "data" },
            { text: "Most students chose the ___.", move: "data" },
          ],
          model: "The salad bar got the most votes, with 54 students.",
          modelEs: "La barra de ensaladas recibió más votos, con 54 estudiantes.",
          targets: ["salad", "54", "fifty-four", "votes"],
          reply: {
            strong: [
              "Right, the salad bar came first.",
              "Así es, la barra de ensaladas quedó primera.",
            ],
            some: [
              "Which station is it? Say its name and the number of votes.",
              "¿Qué estación es? Di su nombre y el número de votos.",
            ],
          },
          wordReplies: {
            54: ["54 votes. That is the biggest number.", "54 votos. Es el número más grande."],
            salad: ["The salad bar, yes.", "La barra de ensaladas, sí."],
          },
        },
        {
          ask: [
            "How does the salad bar compare with the pasta station?",
            "¿Cómo se compara la barra de ensaladas con la estación de pasta?",
          ],
          frames: [
            { text: "The salad bar got ___ more votes than the pasta station.", move: "compare" },
            {
              text: "The salad bar got ___ votes, and the pasta station got ___.",
              move: "compare",
            },
          ],
          model: "The salad bar got 12 more votes than the pasta station.",
          modelEs: "La barra de ensaladas recibió 12 votos más que la estación de pasta.",
          targets: ["12", "twelve", "more", "54", "42"],
          reply: {
            strong: [
              "That comparison helps the principal.",
              "Esa comparación le sirve a la directora.",
            ],
            some: [
              "Use the numbers. How many more votes did the salad bar get?",
              "Usa los números. ¿Cuántos votos más recibió la barra de ensaladas?",
            ],
          },
          wordReplies: {
            12: ["Twelve more, yes: 54 minus 42 is 12.", "Doce más, sí: 54 menos 42 es 12."],
            42: [
              "42 for pasta. Close, but not first.",
              "42 para la pasta. Cerca, pero no primera.",
            ],
          },
        },
        {
          ask: [
            "Did more than half of the students choose the salad bar? How do you know?",
            "¿Más de la mitad de los estudiantes eligió la barra de ensaladas? ¿Cómo lo sabes?",
          ],
          frames: [
            { text: "No, because half of 120 is ___, and ___ is less than that.", move: "reason" },
            { text: "The salad bar did not get half because ___.", move: "reason" },
          ],
          model: "No, because half of 120 is 60, and 54 is less than that.",
          modelEs: "No, porque la mitad de 120 es 60, y 54 es menos que eso.",
          targets: ["half", "60", "sixty", "less"],
          reply: {
            strong: ["So it won, but not by a majority.", "Entonces ganó, pero no por mayoría."],
            some: [
              "What is half of 120? Compare 54 with that number.",
              "¿Cuánto es la mitad de 120? Compara 54 con ese número.",
            ],
          },
          wordReplies: {
            60: [
              "60 is half. 54 is less, so it is not a majority.",
              "60 es la mitad. 54 es menos, así que no es mayoría.",
            ],
            half: ["Half is the key word here.", "La mitad es la palabra clave aquí."],
          },
        },
      ],
    },
    read: {
      title: [
        "Student Council Report: New Lunch Station Survey",
        "Informe del consejo estudiantil: encuesta sobre la nueva estación de almuerzo",
      ],
      question: [
        "Find the sentence that gives the salad bar's share of the votes. Then find the sentence that compares it with the next most popular choice. Tap each one to pin it.",
        "Busca la oración que da la parte de los votos de la barra de ensaladas. Luego busca la oración que la compara con la siguiente opción más popular. Toca cada una para fijarla.",
      ],
      text: [
        {
          id: "s1",
          s: "The student council surveyed 120 seventh graders in October.",
          feedback: [
            "This tells who answered. It does not show how the salad bar did.",
            "Esto dice quiénes respondieron. No muestra cómo le fue a la barra de ensaladas.",
          ],
        },
        {
          id: "s2",
          s: "The salad bar received 54 votes, or 45 percent of the total.",
          keys: ["45 percent", "54 votes", "54"],
        },
        {
          id: "s3",
          s: "The pasta station received 42 votes (35 percent), and the soup station received 24 votes (20 percent).",
          feedback: [
            "This sentence is about the pasta and soup stations. Find the sentences about the salad bar.",
            "Esta oración habla de la pasta y la sopa. Busca las oraciones sobre la barra de ensaladas.",
          ],
        },
        {
          id: "s4",
          s: "The salad bar received 12 more votes than the pasta station, the second most popular choice.",
          keys: ["12 more", "twelve more", "more votes than", "12"],
        },
        {
          id: "s5",
          s: "More than half of the students did not choose the salad bar.",
          feedback: [
            "This is true: 66 students chose something else. But it shows the salad bar did not win a majority. It does not give its share or compare it.",
            "Es cierto: 66 estudiantes eligieron otra cosa. Pero muestra que la barra de ensaladas no ganó la mayoría. No da su parte ni la compara.",
          ],
        },
        {
          id: "s6",
          s: "Some students said the pasta would be cheaper.",
          feedback: [
            "This is an opinion some students gave. It is not a number from the survey.",
            "Es una opinión de algunos estudiantes. No es un número de la encuesta.",
          ],
        },
        {
          id: "s7",
          s: "The council will meet with the principal on Friday.",
          feedback: [
            "This tells what happens next, not what the data shows.",
            "Esto dice lo que pasará después, no lo que muestran los datos.",
          ],
        },
      ],
      need: ["s2", "s4"],
      hints: [
        [
          '"Share" means a percent of the total. Which sentence has the salad bar\'s percent?',
          '"Share" significa un porcentaje del total. ¿Qué oración tiene el porcentaje de la barra de ensaladas?',
        ],
        [
          'To compare, look for the words "more than".',
          'Para comparar, busca las palabras "more than".',
        ],
      ],
      glossary: [
        { w: "received", def: "got", es: "recibió" },
        { w: "total", def: "all of them added together", es: "total (cognado)" },
        { w: "percent", def: "out of 100", es: "por ciento" },
        { w: "popular", def: "liked by many people", es: "popular (cognado)" },
      ],
    },
    write: {
      move: "bbs",
      stem: "The salad bar got the most votes",
      prompts: {
        because: ["What numbers show it?", "¿Qué números lo muestran?"],
        but: [
          "What is surprising or limited about the result?",
          "¿Qué es sorprendente o limitado del resultado?",
        ],
        so: [
          "What should the council tell the principal?",
          "¿Qué debe decirle el consejo a la directora?",
        ],
      },
      prompt: [
        "Write a short report to the principal. Tell what the survey asked. Tell the results. Then tell what the numbers show. Use two or more numbers.",
        "Escribe un informe corto para la directora. Di qué preguntó la encuesta. Di los resultados. Luego di qué muestran los números. Usa dos números o más.",
      ],
      frames: [
        "The student council asked ___.",
        "The results show that ___.",
        "For example, ___.",
        "However, ___.",
        "So the council recommends ___.",
      ],
      model:
        "The art club asked 80 students which mural theme they liked best. The results show that nature was the top choice, with 36 votes. That is 45 percent of the students. However, 44 students chose other themes, so nature did not win a majority. So the club recommends a nature mural with space for other ideas.",
      minWords: 45,
      minSentences: 4,
      checks: [
        {
          id: "numbers",
          en: "Use two or more numbers from the survey.",
          es: "Usa dos números o más de la encuesta.",
          numbers: 2,
        },
        {
          id: "compare",
          en: "Compare results (more than, less than, half).",
          es: "Compara resultados (more than, less than, half).",
          any: ["more than", "less than", "fewer", "half", "most"],
        },
      ],
    },
  },
];
