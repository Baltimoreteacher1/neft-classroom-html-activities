// Grades 6-8 publisher pass, Writing batch 4: Social Studies and Science writing for grades 7-8 (causation with evidence,
// civic argument, cell structure, a science narrative, claim-evidence-reasoning, economics). Original prompts and models;
// every table is made up for practice or paraphrased in the author's own words. Each wida carries a Key Language Use tag
// and a content-area tag.
export default [
  {
    id: "w-c-tea-party-cause-chain",
    level: "C",
    gw: "g8-stretch",
    strand: "Social Studies writing",
    title: "Explain: From the Stamp Act to the Tea Party",
    skill: "Writing an explanation of historical causes and effects with evidence from a table",
    dir: "Study the table of events. Study the model. Plan with the organizer. Then write an explanation.",
    q: "Use the table to explain how a chain of events led from the Stamp Act to the Boston Tea Party. Write two paragraphs: the causes that built up, then the effects of the protest. Use at least three events from the table.",
    table: {
      caption: "Events before and after the Boston Tea Party",
      headers: ["Year", "Event", "Reaction"],
      rows: [
        [
          "1765",
          "Britain passes the Stamp Act, a tax on printed paper.",
          "Colonists protest that they had no voice in Parliament.",
        ],
        ["1767", "Parliament taxes glass, paper and tea.", "Colonists boycott British goods."],
        [
          "1773",
          "The Tea Act gives one British company special tea-selling rights.",
          "Colonists fear it will force them to accept Parliament's taxes.",
        ],
        [
          "December 1773",
          "Colonists dump 342 chests of tea into Boston Harbor.",
          "Britain punishes Massachusetts and closes the harbor.",
        ],
      ],
    },
    focus: [
      "events in a chain of causes",
      "evidence from the table",
      "cause-and-effect words",
      "the result of the protest",
    ],
    plan: [
      "Paragraph 1: the causes (Stamp Act, taxes, Tea Act)",
      "Evidence: a year and a reaction from the table for each cause",
      "Paragraph 2: the Tea Party and Britain's response",
      "Link: one sentence connecting the chain",
    ],
    bank: [
      "as a result",
      "led to",
      "because",
      "in response",
      "boycott",
      "protest",
      "therefore",
      "consequently",
    ],
    frames: [
      "In ___, Britain ___, which led to ___.",
      "As a result, colonists ___.",
      "In response to ___, ___.",
      "Therefore, ___.",
    ],
    models: {
      A: "In 1765, Britain passed the Stamp Act. Colonists protested. Later, Britain taxed tea. In 1773, colonists dumped tea in the harbor. Britain punished Massachusetts.",
      B: "In 1765, Britain passed the Stamp Act, a tax on printed paper, and colonists protested because they had no voice in Parliament. In 1767, new taxes led to a boycott of British goods. In 1773, the Tea Act made colonists fear they would have to accept Parliament's taxes. In December 1773, colonists dumped 342 chests of tea into Boston Harbor. In response, Britain closed the harbor.",
      C: "The Boston Tea Party was the result of several years of growing anger. In 1765, Britain passed the Stamp Act, a tax on printed paper, and colonists protested because they had no voice in Parliament. Two years later, new taxes on glass, paper and tea led colonists to boycott British goods. By 1773, the Tea Act gave one British company special rights to sell tea, and colonists feared that buying it would mean accepting Parliament's power to tax them. Each step made the next one more likely.\n\nIn December 1773, colonists dumped 342 chests of tea into Boston Harbor to protest. In response, Britain punished Massachusetts and closed the harbor. Consequently, the dispute grew from a disagreement about taxes into a larger conflict about who had the right to govern the colonies.",
    },
    modelNotes: {
      C: "Frames the whole piece as a chain (several years of growing anger), uses time markers (Two years later, By 1773), evidence from the table in each sentence, and closes the second paragraph with Consequently to show the larger effect.",
    },
    criteria: [
      "I used at least three events from the table in order.",
      "I used cause-and-effect words such as because, led to or as a result.",
      "I explained the result of the Tea Party.",
    ],
    vocab: [
      [
        "boycott",
        "to refuse to buy something as a protest",
        "boicot: negarse a comprar algo como protesta",
      ],
      [
        "Parliament",
        "the group that made laws for Britain",
        "Parlamento: el grupo que hacía las leyes de Gran Bretaña",
      ],
      [
        "consequence",
        "a result of an action or event",
        "consecuencia: un resultado de una acción o un hecho",
      ],
    ],
    wida: [
      "Explain: write a chain of historical causes and effects",
      "Use evidence from a table",
      "Language for Social Studies",
    ],
    es: [
      "Escribir una explicación de causas y efectos históricos con evidencia de una tabla",
      "Estudia la tabla de hechos. Estudia el modelo. Planea con el organizador. Luego escribe una explicación.",
    ],
    correct:
      "A strong historical explanation. You linked events in a chain, used evidence from the table, and explained the result.",
    hint: "Ask what each event caused. The reaction column tells you what each event led to.",
  },
  {
    id: "w-c-online-public-comment",
    level: "C",
    gw: "g78-task",
    strand: "Social Studies writing",
    title: "Argue: Public Comment Online or Only in Person?",
    skill: "Writing a three-paragraph argument about a local civic decision",
    dir: "Study the model. Plan with the organizer. Then write three short paragraphs that argue your position.",
    q: "Should a city council let residents give public comments online as well as in person? Write three paragraphs: an introduction with your claim, a body with two reasons, and a conclusion that answers one opposing view.",
    focus: [
      "a clear claim",
      "two reasons about the community",
      "an opposing view and your response",
      "a conclusion that restates your position",
    ],
    plan: [
      "Paragraph 1: introduce the issue and state your claim",
      "Paragraph 2: reason 1 with detail, reason 2 with detail",
      "Paragraph 3: opposing view, your rebuttal, restated claim",
    ],
    bank: [
      "claim",
      "residents",
      "access",
      "participate",
      "opponents argue",
      "however",
      "for these reasons",
      "evidence",
    ],
    frames: [
      "I believe the council should ___.",
      "First, ___. For example, ___.",
      "Opponents argue that ___; however, ___.",
      "For these reasons, ___.",
    ],
    models: {
      A: "I think the council should allow online comments. Some people cannot go to meetings at night. Online comments help more people speak. Some people say in person is better. But online is fine too. The council should allow both.",
      B: "I believe a city council should let residents give public comments online as well as in person. First, many residents cannot attend evening meetings because of work or family duties. For example, a nurse on a night shift cannot be at town hall. Second, online comments help people who have trouble traveling. Opponents argue that speaking in person is more serious; however, a clear message is just as important online. For these reasons, the council should allow both.",
      C: "A city council makes decisions for everyone, so everyone should have a fair way to speak to it. For that reason, I believe the council should allow residents to give public comments online as well as in person.\n\nFirst, online comments increase access. Many residents work evenings, care for children, or have trouble traveling, so a requirement to appear at town hall excludes them. Second, more voices improve decisions. When more residents participate, council members hear a wider range of experiences before they vote.\n\nOpponents argue that in-person comments feel more serious and prevent fake accounts. That concern is fair; however, the council can ask online speakers to give a name and address, just as it does in person, and it can read online comments aloud at the meeting. For these reasons, allowing both options strengthens local government instead of weakening it.",
    },
    modelNotes: {
      C: "Opens by linking the issue to a principle (everyone should have a fair way to speak), orders reasons with First and Second, concedes a fair concern before answering it with however, and closes with For these reasons.",
    },
    criteria: [
      "I stated a clear claim in my introduction.",
      "I gave two reasons about the community with details.",
      "I answered an opposing view and restated my claim.",
    ],
    vocab: [
      [
        "public comment",
        "a time when residents can speak to a government body",
        "comentario público: un momento en que los residentes pueden hablar ante un cuerpo de gobierno",
      ],
      ["participate", "to take part in something", "participar: tomar parte en algo"],
      [
        "opposing view",
        "an idea that disagrees with yours",
        "punto de vista opuesto: una idea que no coincide con la tuya",
      ],
    ],
    wida: [
      "Argue: write a civic argument with a rebuttal",
      "Use however to answer an opposing view",
      "Language for Social Studies",
    ],
    es: [
      "Escribir un argumento de tres párrafos sobre una decisión cívica local",
      "Estudia el modelo. Planea con el organizador. Luego escribe tres párrafos cortos que defiendan tu postura.",
    ],
    correct:
      "A well-built civic argument. You made a claim, gave reasons about the community, and answered an opposing view.",
    hint: "Think about who cannot come to a meeting. Then ask what someone who disagrees would say and how you would answer.",
  },
  {
    id: "w-b-cell-city-explain",
    level: "B",
    gw: "g78-topic",
    strand: "Science writing",
    title: "Explain: A Cell Is Like a City",
    skill: "Explaining how three cell parts work using an analogy",
    dir: "Study the table and the model. Plan with the organizer. Then write one paragraph.",
    q: "Write one paragraph that explains how three parts of a cell are like three parts of a city. For each part, say what it does in the cell and what it does in the city.",
    table: {
      caption: "Cell parts and city parts",
      headers: ["Cell part", "Job in the cell", "Like this in a city"],
      rows: [
        ["Nucleus", "stores the instructions for the cell", "City hall, which holds the plans"],
        ["Mitochondria", "release energy from food", "A power plant"],
        ["Cell membrane", "controls what enters and leaves", "The city gates"],
      ],
    },
    focus: [
      "the job of each cell part",
      "the matching city part",
      "words that compare, such as like and just as",
      "a closing sentence about the whole cell",
    ],
    plan: [
      "Topic sentence: a cell works like a city",
      "Part 1: nucleus and city hall",
      "Part 2: mitochondria and power plant",
      "Part 3: membrane and city gates, then a closing sentence",
    ],
    bank: [
      "nucleus",
      "mitochondria",
      "membrane",
      "just as",
      "similarly",
      "instructions",
      "energy",
      "controls",
    ],
    frames: [
      "A cell works like a city because ___.",
      "The ___ is like ___ because it ___.",
      "Just as ___, the ___ ___.",
    ],
    models: {
      A: "A cell is like a city. The nucleus is like city hall because it has the plans. The mitochondria are like a power plant because they make energy. The membrane is like the gates.",
      B: "A cell works like a city because each part has an important job. The nucleus is like city hall because it stores the instructions for the cell. The mitochondria are like a power plant because they release energy from food. Similarly, the cell membrane is like the city gates because it controls what enters and leaves. Together, these parts keep the cell alive, just as city workers keep a city running.",
      C: "A cell works like a city because each part has a job that keeps the whole system running. The nucleus is like city hall because it stores the instructions the cell needs, just as city hall holds the plans for the city. The mitochondria are like a power plant because they release energy from food so that the cell can do its work. Similarly, the cell membrane acts like the city gates by controlling what enters and leaves. When all three parts do their jobs, the cell stays alive, just as a city runs smoothly when its services work together.",
    },
    criteria: [
      "I explained the job of three cell parts.",
      "I matched each cell part to a city part with a reason.",
      "I used comparing words such as like, just as or similarly.",
    ],
    vocab: [
      [
        "nucleus",
        "the part of a cell that holds its instructions",
        "núcleo: la parte de la célula que guarda sus instrucciones",
      ],
      [
        "mitochondria",
        "parts of a cell that release energy from food",
        "mitocondrias: partes de la célula que liberan energía de los alimentos",
      ],
      [
        "analogy",
        "a comparison that explains one thing by using another",
        "analogía: una comparación que explica una cosa usando otra",
      ],
    ],
    wida: ["Explain: use an analogy to explain how cell parts work", "Language for Science"],
    es: [
      "Explicar cómo funcionan tres partes de la célula usando una analogía",
      "Estudia la tabla y el modelo. Planea con el organizador. Luego escribe un párrafo.",
    ],
    correct:
      "Good explanation. You described each cell part's job and matched it to a city part with a reason.",
    hint: "For each cell part, write its job first. Then ask what part of a city does the same kind of job.",
  },
  {
    id: "w-c-carbon-atom-journey",
    level: "C",
    gw: "g78-task",
    strand: "Science writing",
    title: "Narrate: The Journey of a Carbon Atom",
    skill: "Writing a science narrative that follows matter through the carbon cycle",
    dir: "Study the model. Plan with the organizer. Then write a short story from the point of view of a carbon atom.",
    q: "Write a short story from the point of view of one carbon atom. Follow it from the air, into a leaf, through at least one animal, and back to the air. Use science words correctly, keep the events in order, and explain why the atom ends up back in the air.",
    focus: [
      "a beginning, middle and end",
      "each place the atom travels",
      "photosynthesis and respiration",
      "time words and sensory details",
    ],
    plan: [
      "Beginning: the atom in a carbon dioxide molecule in the air",
      "Middle 1: the leaf takes it in and builds sugar (photosynthesis)",
      "Middle 2: an animal eats the leaf and uses the sugar (respiration)",
      "End: the atom returns to the air",
    ],
    bank: [
      "photosynthesis",
      "respiration",
      "carbon dioxide",
      "glucose",
      "absorbed",
      "eventually",
      "meanwhile",
      "released",
    ],
    frames: [
      "At first, I was part of ___.",
      "Then a leaf ___ me and ___.",
      "Later, ___ ate the leaf, and I ___.",
      "Finally, ___.",
    ],
    models: {
      A: "I was a carbon atom in the air. A leaf took me in. I became part of sugar. A caterpillar ate the leaf. Then I went back into the air when it breathed out.",
      B: "At first, I was a carbon atom in a molecule of carbon dioxide drifting over a meadow. Then a leaf absorbed me through a tiny opening. During photosynthesis, I became part of a sugar molecule. Later, a caterpillar ate the leaf, and I traveled into its body. Finally, the caterpillar used the sugar during respiration and released me as carbon dioxide into the air again.",
      C: "I began as a carbon atom in a molecule of carbon dioxide, drifting above a sunny meadow. One morning, a leaf absorbed me through a tiny opening, and I felt myself pulled into a bright green factory. During photosynthesis, the leaf used sunlight to join me with other atoms, and I became part of a sugar molecule called glucose. For weeks, I stayed there, part of the plant.\n\nThen a caterpillar began to chew the leaf. I traveled into its body, where cells broke the sugar apart during respiration to release energy. Some of my neighbors became part of the caterpillar's growing body, but I was carried back out. With a quiet breath, the caterpillar released me into the air as carbon dioxide once more. The cycle was ready to begin again.",
    },
    modelNotes: {
      C: "Keeps a first-person atom narrator, orders events with One morning, For weeks and Then, uses sensory phrases alongside accurate terms (photosynthesis, glucose, respiration), and ends by closing the cycle.",
    },
    criteria: [
      "I followed the carbon atom through at least three places in order.",
      "I used the words photosynthesis and respiration correctly.",
      "I used time words and at least one sensory detail.",
    ],
    vocab: [
      [
        "carbon cycle",
        "the path carbon takes between air, living things and the ground",
        "ciclo del carbono: el camino que sigue el carbono entre el aire, los seres vivos y el suelo",
      ],
      [
        "photosynthesis",
        "the process plants use to make sugar from carbon dioxide, water and sunlight",
        "fotosíntesis: el proceso con el que las plantas fabrican azúcar con dióxido de carbono, agua y luz solar",
      ],
      [
        "respiration",
        "the process cells use to release energy from sugar",
        "respiración celular: el proceso con el que las células liberan energía del azúcar",
      ],
    ],
    wida: [
      "Narrate: tell a science story in order",
      "Use precise science vocabulary inside a story",
      "Language for Science",
    ],
    es: [
      "Escribir una narración científica que sigue la materia por el ciclo del carbono",
      "Estudia el modelo. Planea con el organizador. Luego escribe un cuento corto desde el punto de vista de un átomo de carbono.",
    ],
    correct:
      "A vivid science story. The atom moves in order through the cycle, and you used the science words correctly.",
    hint: "Plan the atom's trip as places: air, leaf, animal, air. Then add time words and one sense detail for each place.",
  },
  {
    id: "w-b-coast-inland-cer",
    level: "B",
    gw: "g78-load",
    strand: "Science writing",
    title: "Write a CER Paragraph: Coast or Inland?",
    skill: "Writing a claim, evidence and reasoning paragraph about how oceans affect temperature",
    dir: "Study the table of made-up data. Study the model. Plan with the organizer. Then write one CER paragraph.",
    q: "Which city has the smaller difference between its coldest and warmest months? Write one paragraph with a claim, two pieces of evidence from the table, and reasoning that uses a science idea about the ocean.",
    table: {
      caption: "Average monthly temperatures in two cities (degrees F)",
      headers: ["City", "Location", "Coldest month", "Warmest month", "Difference"],
      rows: [
        ["Harbor City", "On the coast", "41", "76", "35"],
        ["Plainsville", "Far inland", "24", "88", "64"],
      ],
    },
    focus: [
      "a claim that answers the question",
      "two numbers as evidence",
      "reasoning about the ocean",
      "a closing sentence",
    ],
    plan: [
      "Claim: which city has the smaller temperature range",
      "Evidence 1: the numbers for the coastal city",
      "Evidence 2: the numbers for the inland city",
      "Reasoning: how water holds and releases heat",
    ],
    bank: ["claim", "evidence", "reasoning", "range", "absorbs", "releases", "coast", "inland"],
    frames: [
      "My claim is that ___ has the smaller temperature range.",
      "The evidence is that ___ ranges ___ while ___ ranges ___.",
      "This happens because ___.",
    ],
    models: {
      A: "My claim is that Harbor City has the smaller range. Its range is 35 degrees. Plainsville has a range of 64 degrees. The ocean keeps the coast from getting too hot or cold.",
      B: "My claim is that Harbor City, the coastal city, has the smaller temperature range. The evidence is that Harbor City ranges from 41 to 76 degrees, a difference of 35, while Plainsville ranges from 24 to 88 degrees, a difference of 64. This happens because ocean water absorbs a lot of heat in summer and releases it slowly in winter, so the coast stays milder.",
      C: "My claim is that the coastal city, Harbor City, has the smaller temperature range. The evidence is that its temperatures run from 41 degrees in the coldest month to 76 in the warmest, a difference of 35 degrees, while inland Plainsville runs from 24 to 88, a difference of 64. My reasoning is that water takes a long time to heat up and a long time to cool down, so the ocean absorbs heat in summer and releases it in winter, which keeps the nearby air milder. Because Plainsville has no ocean nearby, its air temperature swings much more. Data from only two cities cannot prove this, so I would compare more cities.",
    },
    criteria: [
      "I made a claim that answers the question.",
      "I used two numbers from the table as evidence.",
      "I explained why with a science idea about water and heat.",
    ],
    vocab: [
      [
        "range",
        "the difference between the highest and lowest values",
        "rango: la diferencia entre el valor más alto y el más bajo",
      ],
      [
        "absorb",
        "to take in, such as heat or water",
        "absorber: tomar o recibir, como calor o agua",
      ],
      [
        "climate",
        "the typical weather of a place over many years",
        "clima: el tiempo típico de un lugar durante muchos años",
      ],
    ],
    wida: ["Argue: support a science claim with evidence and reasoning", "Language for Science"],
    es: [
      "Escribir un párrafo de afirmación, evidencia y razonamiento sobre cómo el océano afecta la temperatura",
      "Estudia la tabla de datos inventados. Estudia el modelo. Planea con el organizador. Luego escribe un párrafo de afirmación, evidencia y razonamiento.",
    ],
    correct:
      "A solid CER paragraph. You made a claim, backed it with two numbers, and explained it with a science idea about heat.",
    hint: "Subtract to find each city's range. Then think about how slowly ocean water heats up and cools down.",
  },
  {
    id: "w-b-lemonade-demand-inform",
    level: "B",
    gw: "g78-load",
    strand: "Social Studies writing",
    title: "Inform: How Demand Changed a Price",
    skill:
      "Writing an informational paragraph that describes how demand changed and what a seller did",
    dir: "Study the table of made-up sales. Study the model. Plan with the organizer. Then write one paragraph.",
    q: "Write one informational paragraph that tells how demand for lemonade changed from day to day and what happened to the price. Use at least three numbers from the table.",
    table: {
      caption: "A lemonade stand over three days",
      headers: ["Day", "Weather", "Cups sold", "Price per cup"],
      rows: [
        ["Friday", "Cool, 62 degrees", "30", "$2.00"],
        ["Saturday", "Hot, 94 degrees", "110", "$2.50"],
        ["Sunday", "Cloudy, 68 degrees", "40", "$1.50"],
      ],
    },
    focus: [
      "how many cups sold each day",
      "the price each day",
      "the word demand",
      "a reason for the change",
    ],
    plan: [
      "Topic sentence: demand changed with the weather",
      "Detail 1: Saturday, when demand was high",
      "Detail 2: Friday and Sunday, when demand was lower",
      "Closing: what the seller did with the price",
    ],
    bank: [
      "demand",
      "supply",
      "price",
      "increased",
      "decreased",
      "because",
      "as a result",
      "customers",
    ],
    frames: [
      "Demand for lemonade changed because ___.",
      "On ___, ___ cups were sold at ___.",
      "As a result, the seller ___.",
    ],
    models: {
      A: "Demand for lemonade changed with the weather. On Saturday it was hot, and 110 cups sold for $2.50. On Sunday it was cloudy, and only 40 cups sold for $1.50.",
      B: "Demand for lemonade changed with the weather. On Friday it was cool, and 30 cups sold at $2.00. On Saturday it was hot, so demand increased and 110 cups sold at $2.50. On Sunday it was cloudy, and only 40 cups sold, so the seller lowered the price to $1.50. As a result, the price followed the demand.",
      C: "Demand for lemonade changed with the weather. On Friday it was cool, and the stand sold only 30 cups at $2.00. On Saturday it was a hot 94 degrees, so more customers wanted a cold drink, and demand rose to 110 cups. The seller raised the price to $2.50, and customers still bought. On Sunday it was cloudy, and demand fell to 40 cups, so the seller lowered the price to $1.50 to attract customers. As a result, the price moved in the same direction as demand.",
    },
    criteria: [
      "I used at least three numbers from the table.",
      "I used the word demand to describe a change.",
      "I told what the seller did with the price and why.",
    ],
    vocab: [
      [
        "demand",
        "how much people want to buy something at a price",
        "demanda: cuánto quiere comprar la gente de algo a un precio",
      ],
      [
        "supply",
        "how much of something is available to sell",
        "oferta: cuánto de algo hay disponible para vender",
      ],
      [
        "customer",
        "a person who buys goods or services",
        "cliente: una persona que compra bienes o servicios",
      ],
    ],
    wida: ["Inform: describe how demand and price changed", "Language for Social Studies"],
    es: [
      "Escribir un párrafo informativo que cuenta cómo cambió la demanda y qué pasó con el precio",
      "Estudia la tabla de ventas inventadas. Estudia el modelo. Planea con el organizador. Luego escribe un párrafo.",
    ],
    correct:
      "A clear informational paragraph. You used numbers from the table and explained how demand and the price changed.",
    hint: "Compare the cups sold each day, then connect the weather to demand and demand to the price.",
  },
];
