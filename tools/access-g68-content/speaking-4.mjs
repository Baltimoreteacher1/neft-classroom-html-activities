// Grades 6-8 publisher pass, Speaking batch 4: Social Studies and Science speaking tasks for grades 7-8. Original prompts;
// every family, town and data set is made up for practice. Each wida carries a Key Language Use tag and a content-area tag.
export default [
  {
    id: "s-b-family-move-timeline",
    level: "B",
    gw: "g78-topic",
    strand: "Social Studies speaking",
    title: "Tell the Story of a Family's Move",
    skill: "Narrating a migration story in order with time words and push and pull reasons",
    dir: "Look at the timeline of a made-up family's move. Plan your retelling, then record yourself.",
    q: "Tell the story of the Silva family's move in order. Say why they left, why they chose the city, and how the family may have felt.",
    table: {
      caption: "The Silva family's move",
      headers: ["Year", "What happened"],
      rows: [
        ["2012", "A long drought makes farming hard in the Silvas' village."],
        ["2013", "Mr. Silva finds a job at a port in a big city and moves first."],
        ["2014", "Mrs. Silva and the two children join him."],
        ["2015", "The children start at a new school and learn a new language."],
      ],
    },
    focus: [
      "events in the order they happened",
      "a reason the family left",
      "a reason the city attracted them",
      "how the family may have felt",
    ],
    models: {
      A: "First, there was a drought, so the farm was hard. Then Mr. Silva went to the city for a job. Later, the family joined him.",
      B: "In 2012, a long drought made farming hard in the Silvas' village, so the family needed a new plan. In 2013, Mr. Silva found a job at a port in the city and moved first. A year later, his wife and children joined him. In 2015, the children started a new school. They probably felt nervous but hopeful.",
      C: "The Silva family left their village because a long drought in 2012 made it hard to earn a living from farming. That was a push factor. The city pulled them in because Mr. Silva found steady work at a port in 2013, so he moved first. A year later, his wife and children joined him, and by 2015 the children were learning a new language at school. Although the move must have been stressful, the family likely felt hopeful because the job gave them security.",
    },
    modelNotes: {
      C: "Names the push factor and the pull factor, moves through time with In 2013, A year later and by 2015, and uses Although to hold a mixed feeling and a reason together.",
    },
    criteria: [
      "I told the events in the order they happened.",
      "I gave a reason the family left and a reason they chose the city.",
      "I used time words such as first, then, later or by.",
    ],
    vocab: [
      [
        "migrate",
        "to move from one place to live in another",
        "migrar: mudarse de un lugar para vivir en otro",
      ],
      [
        "drought",
        "a long time with very little rain",
        "sequía: un periodo largo con muy poca lluvia",
      ],
      [
        "push factor",
        "a reason that makes people leave a place",
        "factor de expulsión: una razón que hace que la gente deje un lugar",
      ],
    ],
    frames: [
      "In ___, the family ___ because ___.",
      "A year later, ___.",
      "They probably felt ___ because ___.",
    ],
    wida: [
      "Narrate: retell a migration story in order",
      "Language for Social Studies",
    ],
    es: [
      "Narrar en orden la historia de la mudanza de una familia, con palabras de tiempo y razones",
      "Mira la línea de tiempo de la mudanza de una familia inventada. Planea cómo vas a contarla y luego grábate.",
    ],
    correct:
      "Good retelling. You put the events in order, gave a reason for leaving and for choosing the city, and thought about feelings.",
    hint: "Start with the problem at home, then follow the years in the table, and end with how the family may have felt.",
  },
  {
    id: "s-c-bike-lane-hearing",
    level: "C",
    gw: "g78-task",
    strand: "Social Studies speaking",
    title: "Speak at a City Council Hearing",
    skill: "Arguing a position with survey data and answering a concern respectfully",
    dir: "Look at the survey chart. Plan your statement for a made-up public hearing, then record your role-play.",
    q: "Role-play: You are speaking at a city council public hearing about a bike lane on Main Street. Your partner is a council member who asks, Why should the council vote this way? Argue for or against the bike lane, use the survey numbers, and answer one concern.",
    chart: {
      kind: "bar",
      title: "Survey of 240 residents: Should Main Street get a bike lane?",
      unit: "residents",
      data: [
        { label: "Yes", value: 140 },
        { label: "No", value: 60 },
        { label: "Not sure", value: 40 },
      ],
    },
    focus: [
      "a clear position",
      "a number from the survey",
      "a reason that is about the community",
      "an answer to a concern",
    ],
    models: {
      A: "I support the bike lane. One hundred forty residents said yes. It is safer for students. Please vote yes.",
      B: "Council members, I support the bike lane on Main Street. In the survey, one hundred forty of two hundred forty residents said yes. A lane would make the street safer for students who ride to school. Some people worry about parking. However, we can move a few spaces to a side street.",
      C: "Good evening, council members. I urge you to approve the bike lane on Main Street. The survey shows that one hundred forty of two hundred forty residents, more than half, support it, while only sixty are opposed. A protected lane would make the street safer for students and seniors who do not drive. Some neighbors are concerned that the lane will remove parking. That is a fair worry; however, the council could add parking on the side streets, so the community gains safety without losing access. For these reasons, I ask you to vote yes.",
    },
    modelNotes: {
      C: "Opens with a formal address, supports the claim with a number and a comparison (more than half), names the concern fairly (That is a fair worry) and answers it with however before closing with For these reasons.",
    },
    criteria: [
      "I stated my position clearly.",
      "I used a number from the survey as evidence.",
      "I answered a concern in a respectful way.",
    ],
    vocab: [
      [
        "council",
        "a group of people chosen to make decisions for a town or city",
        "concejo: un grupo de personas elegidas para tomar decisiones por un pueblo o una ciudad",
      ],
      [
        "resident",
        "a person who lives in a place",
        "residente: una persona que vive en un lugar",
      ],
      [
        "concern",
        "a worry about something",
        "preocupación: una inquietud sobre algo",
      ],
    ],
    frames: [
      "I urge the council to ___ because ___.",
      "The survey shows that ___ of ___ residents ___.",
      "Some people are concerned that ___; however, ___.",
    ],
    wida: [
      "Argue: speak for a position at a public meeting",
      "Respond to a concern with however",
      "Language for Social Studies",
    ],
    es: [
      "Argumentar una postura con datos de una encuesta y responder una preocupación con respeto",
      "Mira la gráfica de la encuesta. Planea tu declaración para una audiencia pública inventada y luego graba tu juego de roles.",
    ],
    correct:
      "Strong statement. You took a position, used survey numbers, and answered a concern respectfully.",
    hint: "Say your position first. Then use a number from the chart, and finish by answering what someone might worry about.",
  },
  {
    id: "s-b-rivertown-july-highs",
    level: "B",
    gw: "g78-load",
    strand: "Science speaking",
    title: "Explain a Warming Trend",
    skill: "Describing a trend in data and linking it to a science explanation",
    dir: "Look at the chart of made-up data from a town. Plan your explanation, then record yourself.",
    q: "Explain what the chart shows about July temperatures in Rivertown. Say how the highs changed and why heat-trapping gases in the air could be one reason.",
    chart: {
      kind: "bar",
      title: "Average July high temperature in Rivertown, by decade",
      unit: "degrees F",
      data: [
        { label: "1980s", value: 84 },
        { label: "1990s", value: 85 },
        { label: "2000s", value: 87 },
        { label: "2010s", value: 89 },
        { label: "2020s", value: 91 },
      ],
    },
    focus: [
      "the direction of the change",
      "two numbers from the chart",
      "how much it changed",
      "how gases that trap heat can explain it",
    ],
    models: {
      A: "The temperature went up. In the 1980s it was eighty-four degrees. In the 2020s it was ninety-one degrees.",
      B: "The chart shows that July highs in Rivertown rose in every decade. In the 1980s the average was eighty-four degrees, and in the 2020s it was ninety-one, so it went up seven degrees. Gases such as carbon dioxide trap heat in the air, so more of them can make Earth warmer.",
      C: "The chart shows a steady warming trend: the average July high in Rivertown climbed from eighty-four degrees in the 1980s to ninety-one degrees in the 2020s, an increase of seven degrees over four decades. One possible explanation is that gases such as carbon dioxide trap heat in the atmosphere, so when people release more of them, more heat stays near Earth's surface. However, one town's data cannot prove the cause, so scientists compare many places and many years.",
    },
    modelNotes: {
      C: "Describes the trend with a verb of change and exact numbers, gives a science explanation with so when, and uses However to name the limits of one data set.",
    },
    criteria: [
      "I said whether the numbers went up or down.",
      "I used at least two numbers from the chart.",
      "I connected the trend to a science idea.",
    ],
    vocab: [
      ["trend", "a pattern of change over time", "tendencia: un patrón de cambio con el tiempo"],
      [
        "atmosphere",
        "the layer of gases around Earth",
        "atmósfera: la capa de gases que rodea la Tierra",
      ],
      [
        "average",
        "the typical value found by adding and dividing",
        "promedio: el valor típico que se halla sumando y dividiendo",
      ],
    ],
    frames: [
      "The chart shows that ___ rose from ___ to ___.",
      "That is an increase of ___.",
      "Gases such as ___ trap heat, so ___.",
    ],
    wida: [
      "Explain: describe a trend and give a science reason",
      "Language for Science",
    ],
    es: [
      "Describir una tendencia en datos y relacionarla con una explicación científica",
      "Mira la gráfica de datos inventados de un pueblo. Planea tu explicación y luego grábate.",
    ],
    correct:
      "Clear explanation. You described the change with numbers and linked it to a science idea.",
    hint: "Compare the first bar to the last bar, subtract to find the change, then say what the air has to do with heat.",
  },
  {
    id: "s-c-run-body-systems",
    level: "C",
    gw: "g8-stretch",
    strand: "Science speaking",
    title: "Why Does Your Heart Beat Faster?",
    skill: "Explaining how body systems work together using cause and effect",
    dir: "Study the table about three body systems. Plan your explanation, then record your role-play.",
    q: "Role-play: Your younger cousin asks, Why does my heart beat faster when I run? Explain how the muscular, respiratory and circulatory systems work together, in words a younger student can follow.",
    table: {
      caption: "Three body systems during a run",
      headers: ["Body system", "Job", "During a run"],
      rows: [
        ["Muscular", "moves the body", "Muscle cells use much more energy."],
        ["Respiratory", "takes in oxygen and removes carbon dioxide", "Breathing gets faster and deeper."],
        ["Circulatory", "carries blood with oxygen to every cell", "The heart pumps faster."],
      ],
    },
    focus: [
      "what the muscles need",
      "how breathing helps",
      "what the heart delivers",
      "words that show cause and effect",
    ],
    models: {
      A: "When you run, your muscles need more energy. So you breathe faster to get oxygen. Your heart beats faster to carry it.",
      B: "When you run, your muscle cells use more energy, so they need more oxygen. Your lungs take in more oxygen when you breathe faster. Then your heart pumps faster, so your blood can carry the oxygen to your muscles.",
      C: "When you run, your muscle cells use much more energy, and they need oxygen to release it. Because of that, your respiratory system works harder: you breathe faster and deeper to bring in extra oxygen and to remove carbon dioxide. The oxygen then enters your blood, and your circulatory system delivers it. That is why your heart beats faster, since a faster pump moves more oxygen-rich blood to your muscles every minute. The three systems work as a team.",
    },
    modelNotes: {
      C: "Builds a chain of causes with Because of that, then, That is why and since, names each system, and ends with a summary sentence a younger listener can remember.",
    },
    criteria: [
      "I explained what the muscles need and why.",
      "I named the respiratory and circulatory systems and their jobs.",
      "I used cause-and-effect words such as so, because or that is why.",
    ],
    vocab: [
      [
        "circulatory system",
        "the heart, blood and blood vessels that move blood around the body",
        "sistema circulatorio: el corazón, la sangre y los vasos que mueven la sangre por el cuerpo",
      ],
      [
        "respiratory system",
        "the parts of the body that take in oxygen and remove carbon dioxide",
        "sistema respiratorio: las partes del cuerpo que toman oxígeno y sacan dióxido de carbono",
      ],
      [
        "oxygen",
        "a gas that body cells need to release energy",
        "oxígeno: un gas que las células del cuerpo necesitan para liberar energía",
      ],
    ],
    frames: [
      "When you run, your muscles ___, so ___.",
      "Your lungs ___ because ___.",
      "That is why your heart ___.",
    ],
    wida: [
      "Explain: link body systems with cause and effect",
      "Explain science in simple words for a younger listener",
      "Language for Science",
    ],
    es: [
      "Explicar cómo trabajan juntos los sistemas del cuerpo usando causa y efecto",
      "Estudia la tabla sobre tres sistemas del cuerpo. Planea tu explicación y luego graba tu juego de roles.",
    ],
    correct:
      "Excellent explanation. You linked the muscles, lungs and heart in a chain of causes a younger student could follow.",
    hint: "Begin with what the muscles need. Then follow the oxygen from the lungs to the blood to the heart.",
  },
  {
    id: "s-c-potato-osmosis-cer",
    level: "C",
    gw: "g8-stretch",
    strand: "Science speaking",
    title: "Present a CER: Potato Slices in Water",
    skill: "Presenting a claim, evidence and reasoning about how water moves in and out of cells",
    dir: "Study the table of made-up lab results. Plan a claim, evidence and reasoning, then record your short science talk.",
    q: "Role-play: You are presenting to a partner who is a lab reviewer. Use the table to make a claim about what happened to the potato cells in each solution, give two pieces of evidence, and explain your reasoning.",
    table: {
      caption: "Mass of potato slices after 30 minutes",
      headers: ["Solution", "Start mass (g)", "End mass (g)", "Change (g)"],
      rows: [
        ["Pure water", "10.0", "11.1", "+1.1"],
        ["Mild salt water", "10.0", "10.0", "0.0"],
        ["Very salty water", "10.0", "8.6", "-1.4"],
      ],
    },
    focus: [
      "a claim about water moving",
      "two numbers as evidence",
      "reasoning about cells",
      "a limitation or next step",
    ],
    models: {
      A: "My claim is that water moves into the potato in pure water. The mass went up by 1.1 grams. In very salty water the mass went down.",
      B: "My claim is that water moves into potato cells in pure water and out of them in very salty water. The slice in pure water gained 1.1 grams, and the slice in very salty water lost 1.4 grams. This is because water moves toward the side with more dissolved salt.",
      C: "My claim is that water moved into the potato cells in pure water and out of the cells in very salty water. The evidence is that the slice in pure water gained 1.1 grams, while the slice in very salty water lost 1.4 grams. In mild salt water, the mass did not change. My reasoning is that water moves across the cell membrane toward the side with more dissolved salt, a process called osmosis. A limitation is that I tested only one slice per solution, so repeating the test would make the results more reliable.",
    },
    modelNotes: {
      C: "Labels each part (My claim, The evidence, My reasoning), compares with while, names the science term osmosis, and ends with a limitation and a next step.",
    },
    criteria: [
      "I stated a claim that matches the data.",
      "I used at least two numbers from the table as evidence.",
      "I explained why with a science idea such as osmosis.",
    ],
    vocab: [
      [
        "osmosis",
        "the movement of water across a membrane",
        "ósmosis: el movimiento del agua a través de una membrana",
      ],
      [
        "cell membrane",
        "the thin outer layer that controls what enters and leaves a cell",
        "membrana celular: la capa externa delgada que controla lo que entra y sale de una célula",
      ],
      [
        "limitation",
        "something that may make results less reliable",
        "limitación: algo que puede hacer los resultados menos confiables",
      ],
    ],
    frames: [
      "My claim is that ___.",
      "The evidence is that ___ gained ___, while ___ lost ___.",
      "My reasoning is that ___. A limitation is ___.",
    ],
    wida: [
      "Argue: present a claim, evidence and reasoning",
      "Compare results with while",
      "Language for Science",
    ],
    es: [
      "Presentar una afirmación, evidencia y razonamiento sobre cómo se mueve el agua dentro y fuera de las células",
      "Estudia la tabla de resultados de laboratorio inventados. Planea una afirmación, evidencia y razonamiento, y luego graba tu charla científica corta.",
    ],
    correct:
      "Strong science talk. You made a claim, used data as evidence, and explained the result with a science idea.",
    hint: "Look at the change column. Say which solution gained mass and which lost mass, then explain which way the water moved.",
  },
  {
    id: "s-b-class-budget-choice",
    level: "B",
    gw: "g78-topic",
    strand: "Social Studies speaking",
    title: "What Is the Opportunity Cost?",
    skill: "Explaining opportunity cost by comparing choices and recommending one",
    dir: "Look at the table of three choices for a made-up class budget. Plan your explanation, then record yourself.",
    q: "Your class has 120 dollars to spend on only one thing. Explain the opportunity cost of each choice, then say which one you recommend and why.",
    table: {
      caption: "Three ways to spend 120 dollars",
      headers: ["Choice", "Cost", "What the class gets"],
      rows: [
        ["Museum trip", "$120", "Everyone sees live exhibits for one day"],
        ["New books", "$120", "Fifty books the class can read all year"],
        ["Class garden", "$120", "Plants and tools for the spring"],
      ],
    },
    focus: [
      "what each choice gives",
      "what is given up",
      "the words opportunity cost",
      "a recommendation with a reason",
    ],
    models: {
      A: "If we pick the books, we cannot pick the trip. The trip is the opportunity cost. I choose the books because we read all year.",
      B: "Each choice costs 120 dollars, so the class can only choose one. If we choose the museum trip, the opportunity cost is the books and the garden. If we choose the books, we give up the trip and the garden. I recommend the books because the class can use them all year.",
      C: "Because the class has only 120 dollars, every choice has an opportunity cost, which is the next best thing we give up. If we choose the museum trip, we give up the books and the garden. If we choose the garden, we lose the trip and the new books. I recommend the books, even though the trip would be exciting, because fifty books benefit every student for the whole year, while the trip lasts only one day.",
    },
    modelNotes: {
      C: "Defines opportunity cost in the speaker's own words, applies it to more than one choice with If we choose, and justifies the recommendation with even though and while.",
    },
    criteria: [
      "I said what the class gives up for at least two choices.",
      "I used the words opportunity cost correctly.",
      "I recommended one choice and gave a reason.",
    ],
    vocab: [
      [
        "opportunity cost",
        "the next best thing you give up when you make a choice",
        "costo de oportunidad: lo mejor que dejas de lado cuando tomas una decisión",
      ],
      [
        "scarcity",
        "not having enough of something to meet every want",
        "escasez: no tener suficiente de algo para cubrir todos los deseos",
      ],
      [
        "budget",
        "a plan for how to spend money",
        "presupuesto: un plan de cómo gastar dinero",
      ],
    ],
    frames: [
      "If we choose ___, the opportunity cost is ___.",
      "Because we have only ___, we must ___.",
      "I recommend ___ because ___.",
    ],
    wida: [
      "Inform: explain a trade-off in economics",
      "Language for Social Studies",
    ],
    es: [
      "Explicar el costo de oportunidad comparando opciones y recomendando una",
      "Mira la tabla con tres opciones para un presupuesto de clase inventado. Planea tu explicación y luego grábate.",
    ],
    correct:
      "Clear economic thinking. You named what is given up for each choice and recommended one with a reason.",
    hint: "Pick one choice. What are the other two things the class cannot have if it picks that one?",
  },
];
