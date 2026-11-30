// Grades 6-8 publisher pass, Listening batch 4: Social Studies and Science talks for grades 7-8 (civics, causation,
// migration, ecosystems, forces, claim-evidence-reasoning). Original EduWonderLab scripts; every speaker, town and
// data point is fictional. Each wida carries a Key Language Use tag and a content-area tag.
export default [
  {
    id: "l-b-ordinance-steps",
    level: "B",
    gw: "g78-topic",
    strand: "Social Studies talks",
    type: "order",
    title: "How a Town Ordinance Becomes Law",
    skill: "Following the order of steps in a clerk's explanation of local government",
    dir: "Listen to a made-up town clerk explain how a local law is made. Then put the steps in the order the clerk describes.",
    q: "Put the five steps in the order the clerk describes.",
    script:
      "Clerk: Welcome to Maple Ridge Town Hall. People ask me how a local law, called an ordinance, gets made. It starts when a council member writes a proposal and brings it to the council. Next, I post the proposal online and at the library so every resident can read it. After that, a committee holds a public hearing. Residents may speak for or against the idea, and the committee listens. Then the full council debates the proposal and votes. If most council members vote yes, the proposal goes to the mayor. When the mayor signs it, the ordinance becomes law. Remember, a proposal is not a law until that last step happens.",
    items: [
      "A council member brings a written proposal to the council.",
      "The clerk posts the proposal so residents can read it.",
      "A committee holds a public hearing.",
      "The full council debates and votes.",
      "The mayor signs it, and it becomes law.",
    ],
    itemFeedback: {
      s1: "Listen for what happens when the idea is first written down. Nothing else can happen until the proposal exists.",
      s2: "The clerk says residents must be able to read the proposal before the committee meets to hear them.",
      s3: "The hearing comes after the proposal is posted and before the whole council votes.",
      s4: "The vote happens after residents have been heard. Listen for the word then.",
      s5: "The clerk says a proposal is not a law until this last step happens.",
    },
    vocab: [
      [
        "ordinance",
        "a law made by a town or city government",
        "ordenanza: una ley hecha por el gobierno de un pueblo o una ciudad",
      ],
      [
        "public hearing",
        "a meeting where residents can speak about a proposal",
        "audiencia pública: una reunión donde los residentes pueden opinar sobre una propuesta",
      ],
      [
        "resident",
        "a person who lives in a place",
        "residente: una persona que vive en un lugar",
      ],
    ],
    frames: ["The first step is ___.", "After the hearing, the council ___."],
    focus: ["the order words", "who does each step", "the last step that makes it law"],
    correct:
      "Yes. The proposal is written, posted, heard in a public hearing, voted on by the council, and then signed by the mayor.",
    hint: "Listen for order words such as starts, next, after that, then, and last. Each one points to a new step.",
    wida: [
      "Inform: follow the steps of a government process",
      "Language for Social Studies",
    ],
    es: [
      "Seguir el orden de los pasos en la explicación de un secretario municipal sobre el gobierno local",
      "Escucha a un secretario municipal inventado explicar cómo se hace una ley local. Luego pon los pasos en el orden que describe.",
    ],
    teacher: {
      use: "Civics warm-up for a local-government unit. The town and clerk are made up for practice; compare with your own town's process.",
      prompt: "Which step gives residents a voice, and why does it come before the vote?",
    },
  },
  {
    id: "l-c-dust-bowl-causes",
    level: "C",
    gw: "g8-stretch",
    strand: "Social Studies talks",
    type: "multiSelect",
    title: "Museum Talk: Why Families Left the Plains",
    skill: "Separating the causes of a historical event from its effects",
    dir: "Listen to a made-up museum guide talk about the Dust Bowl of the 1930s. Then choose the THREE statements that name causes of the dust storms and the farm crisis.",
    q: "Which THREE statements name causes, not effects?",
    script:
      "Guide: Look at this photograph of a farm buried in dust. Why did this happen on the southern plains in the 1930s? There were several causes. First, in the years before, farmers plowed up millions of acres of prairie grass to plant wheat. The roots of that grass had held the soil in place, so the plowed soil was loose. Second, a long drought began in 1931, and the loose soil dried out completely. Third, wheat prices fell, so many farmers were deep in debt and could not afford to protect their land. Then strong winds lifted the dry soil into huge dust storms. Many families lost their farms, and hundreds of thousands of people moved away, many of them to California. Notice that the move west was a result of the crisis, not a cause.",
    opts: [
      "Plowing up prairie grass left the soil loose.",
      "A long drought dried the soil completely.",
      "Falling wheat prices left farmers in debt.",
      "Families moving west caused the dust storms.",
      "Heavy floods washed the topsoil off the plains.",
      "A new law banned wheat farming on the plains.",
    ],
    ans: 3,
    why: [
      "The guide says the move west was a result of the crisis, so it cannot be one of its causes.",
      "The talk describes a drought, which is a lack of water, and never mentions floods on the plains.",
      "The guide never mentions a law against farming; the farmers plowed up the grass themselves.",
    ],
    vocab: [
      [
        "cause",
        "something that makes another thing happen",
        "causa: algo que hace que otra cosa ocurra",
      ],
      ["effect", "what happens because of a cause", "efecto: lo que ocurre a causa de una causa"],
      [
        "drought",
        "a long time with very little rain",
        "sequía: un periodo largo con muy poca lluvia",
      ],
    ],
    frames: ["One cause was ___.", "This led to ___.", "___ was an effect, not a cause, because ___."],
    focus: ["the three causes the guide lists", "the word effect or result", "what happened last"],
    correct:
      "Right. Loose soil from plowing, the drought, and falling prices were causes. The move west came afterward, so it was an effect.",
    hint: "Listen for order words such as first, second, third, and then. Causes come before the dust storms, and effects come after.",
    wida: [
      "Explain: separate causes from effects",
      "Notice the words result and because",
      "Language for Social Studies",
    ],
    es: [
      "Separar las causas de un hecho histórico de sus efectos",
      "Escucha a una guía de museo inventada hablar sobre el Dust Bowl de la década de 1930. Luego elige las TRES afirmaciones que nombran causas de las tormentas de polvo y de la crisis agrícola.",
    ],
    teacher: {
      use: "History lesson on causation. Pause after the guide names each cause and ask students to predict what comes next. Verify dates and numbers against your class text.",
      prompt: "Why does it matter that the move west was an effect and not a cause?",
    },
  },
  {
    id: "l-b-energy-pyramid-ranger",
    level: "B",
    gw: "g78-load",
    strand: "Science talks",
    type: "cloze",
    title: "Meadow Rangers: Where Does the Energy Go?",
    skill: "Completing a summary of how energy moves through a food chain",
    dir: "Listen to a made-up park ranger explain an energy pyramid. Then complete the summary by choosing the best word or phrase for each blank.",
    q: "Choose the best word or phrase for each blank.",
    script:
      "Ranger: Let us follow the energy in this meadow. The grass is a producer. It captures energy from sunlight and stores it in its leaves. A grasshopper eats the grass, but the grasshopper gets only about ten percent of the grass's energy. The rest was used by the grass to live and grow, or it escaped as heat. Next, a frog eats the grasshopper, and again only about ten percent of that energy moves up. A hawk eating the frog gets about ten percent once more. So an energy pyramid gets narrower at each level. That is why a meadow can support thousands of blades of grass, many grasshoppers, a few frogs, and only one or two hawks.",
    cloze: [
      "Grass is a producer because it captures energy from ",
      ["sunlight", "soil", "grasshoppers"],
      ". At each level of the food chain, about ",
      ["ten percent", "ninety percent", "half"],
      " of the energy moves to the next level, and the rest is used or lost as ",
      ["heat", "light", "sound"],
      ". Because the pyramid gets narrower, a meadow supports ",
      ["only a few hawks", "more hawks than grass", "no frogs at all"],
      ".",
    ],
    itemFeedback: {
      b1: "Listen for where the grass gets the energy it stores in its leaves.",
      b2: "The ranger repeats the same small amount each time energy moves up one level.",
      b3: "The ranger says the rest of the energy escapes. Think about what warm living things give off.",
      b4: "Think about the pyramid shape: each level up gets narrower, so it holds fewer organisms.",
    },
    vocab: [
      [
        "producer",
        "a living thing that makes its own food from sunlight",
        "productor: un ser vivo que fabrica su propio alimento con la luz del sol",
      ],
      [
        "energy pyramid",
        "a diagram that shows how much energy each level of a food chain holds",
        "pirámide de energía: un diagrama que muestra cuánta energía tiene cada nivel de una cadena alimentaria",
      ],
      [
        "predator",
        "an animal that hunts other animals for food",
        "depredador: un animal que caza a otros animales para alimentarse",
      ],
    ],
    frames: ["Energy moves from ___ to ___.", "Each level gets only about ___ of the energy."],
    focus: ["where the energy starts", "how much moves up each level", "why there are few hawks"],
    correct:
      "Yes. The grass captures sunlight, about ten percent moves up each level, the rest is lost as heat, and the narrow top supports only a few hawks.",
    hint: "Listen for the repeated amount that moves up at each step, and for why the top of the pyramid is so narrow.",
    wida: [
      "Explain: describe how energy moves through an ecosystem",
      "Language for Science",
    ],
    es: [
      "Completar un resumen de cómo se mueve la energía en una cadena alimentaria",
      "Escucha a un guardabosques inventado explicar una pirámide de energía. Luego completa el resumen eligiendo la mejor palabra o frase para cada espacio.",
    ],
    teacher: {
      use: "Ecosystems unit. The ten percent figure is a common rule of thumb; real transfers vary by ecosystem. Follow with a drawing of the pyramid.",
      prompt: "If the grass held 10,000 units of energy, how much would reach the hawk?",
    },
  },
  {
    id: "l-c-seat-belt-inertia",
    level: "C",
    gw: "g78-task",
    strand: "Science talks",
    title: "Crash Lab: Why a Seat Belt Matters",
    skill: "Choosing the explanation of a force-and-motion idea that a speaker gives",
    dir: "Listen to a made-up crash-lab guide explain inertia to visitors. Then choose the best answer.",
    q: "According to the guide, why does a seat belt protect a passenger in a sudden stop?",
    script:
      "Guide: Here is a test car with a crash dummy. Say the car is moving at forty kilometers per hour and hits a wall. The wall exerts a large force on the car, and the car stops quickly. But what about the dummy? No wall touched the dummy. Because of inertia, the dummy keeps moving forward at the same speed until an unbalanced force acts on it. Without a belt, that force might come from the dashboard or the windshield, and that is dangerous. A seat belt gives a gentler force. It holds the dummy to the seat, so the dummy slows down together with the car. Notice that the belt does not remove inertia. Inertia is a property of the dummy's mass. The belt simply supplies the force that changes the dummy's motion in a safer way.",
    opts: [
      "It supplies a force that slows the passenger along with the car.",
      "It removes the passenger's inertia so the body stops moving.",
      "It keeps the passenger from having any speed during the crash.",
      "It pushes the car's brakes harder against the road surface.",
    ],
    why: [
      "The guide says the belt does not remove inertia, because inertia belongs to the passenger's mass.",
      "The passenger is moving at the same speed as the car until the crash, so the belt cannot stop that speed from existing.",
      "The guide never says the belt touches the brakes; it only talks about the force on the passenger.",
    ],
    vocab: [
      [
        "inertia",
        "the tendency of an object to keep its motion unless a force changes it",
        "inercia: la tendencia de un objeto a mantener su movimiento a menos que una fuerza lo cambie",
      ],
      [
        "unbalanced force",
        "a force that is not canceled by another force and so changes motion",
        "fuerza no equilibrada: una fuerza que otra fuerza no cancela y por eso cambia el movimiento",
      ],
      ["passenger", "a person who rides in a vehicle", "pasajero: una persona que viaja en un vehículo"],
    ],
    frames: ["Because of inertia, ___.", "The belt supplies a ___ that ___."],
    focus: ["what happens to the car", "what happens to the dummy", "what the belt does"],
    correct:
      "Right. The dummy keeps moving because of inertia, and the belt supplies a gentler force that slows the dummy along with the car.",
    hint: "Listen for what keeps the dummy moving and for the word the guide uses to describe what the belt gives the dummy.",
    wida: [
      "Inform: explain how a force changes motion",
      "Language for Science",
    ],
    es: [
      "Elegir la explicación de una idea de fuerza y movimiento que da un hablante",
      "Escucha a un guía de laboratorio de choques inventado explicar la inercia a los visitantes. Luego elige la mejor respuesta.",
    ],
    teacher: {
      use: "Forces and motion, Newton's first law. The car, speed and dummy are made up for practice; pair with a cart-and-clay demonstration.",
      prompt: "What would happen to the dummy if the belt were not there? Use the word inertia.",
    },
  },
  {
    id: "l-c-fish-kill-cer-sort",
    level: "C",
    gw: "g8-stretch",
    strand: "Science talks",
    type: "sort",
    title: "Science Fair Talk: Claim, Evidence, Reasoning",
    skill: "Sorting parts of a spoken science argument into claim, evidence and reasoning",
    dir: "Listen to a made-up student present at a science fair. Then sort each statement into claim, evidence, or reasoning.",
    q: "Sort each statement from the talk: is it the claim, a piece of evidence, or the reasoning?",
    script:
      "Student: My claim is that fertilizer running off the farm field caused the fish die-off in Mill Pond. Here is my evidence. First, my test strips showed that nitrate in the pond was three times higher than in the creek upstream. Second, in June the water turned green, and under the microscope I saw a thick layer of algae. Third, I measured dissolved oxygen, and it dropped from eight to two milligrams per liter. Now here is my reasoning. Fertilizer contains nutrients that make algae grow very fast. When the algae die, bacteria break them down and use up oxygen in the water. Fish cannot live when the oxygen level falls that low, so the fish died. A limitation is that I only tested one pond, so more ponds should be tested.",
    cats: ["Claim", "Evidence", "Reasoning"],
    sortItems: [
      ["Fertilizer runoff caused the fish die-off in Mill Pond.", 0],
      ["Nitrate in the pond was three times higher than in the creek upstream.", 1],
      ["Dissolved oxygen fell from eight to two milligrams per liter.", 1],
      ["The water turned green and a microscope showed thick algae.", 1],
      ["Fertilizer feeds algae, and bacteria that break down dead algae use up oxygen.", 2],
      ["Fish cannot live when the oxygen in the water falls that low.", 2],
    ],
    itemFeedback: {
      s1: "This is the answer to the question the student investigated, so it is the main statement being argued.",
      s2: "This is a measurement the student made with test strips, so it is data collected in the pond.",
      s3: "This is another measurement the student made, so it is data and not an explanation.",
      s4: "This is something the student saw and recorded, so it is an observation rather than an explanation.",
      s5: "This explains why the data matter by using a science idea about how algae and oxygen are linked.",
      s6: "This connects the low oxygen number to the fish dying by using a science idea about what fish need.",
    },
    vocab: [
      ["claim", "a statement that answers a question", "afirmación: una declaración que responde una pregunta"],
      [
        "evidence",
        "data or observations that support a claim",
        "evidencia: datos u observaciones que apoyan una afirmación",
      ],
      [
        "reasoning",
        "an explanation that links the evidence to the claim",
        "razonamiento: una explicación que une la evidencia con la afirmación",
      ],
    ],
    frames: ["My claim is that ___.", "The evidence is ___.", "This supports the claim because ___."],
    focus: ["the claim in the first sentence", "the three measurements", "the science idea that connects them"],
    correct:
      "Yes. The claim answers the question, the measurements and observations are evidence, and the science ideas that link them to the claim are reasoning.",
    hint: "Ask yourself: is it the answer, something the student measured or saw, or an explanation of why the data matter?",
    wida: [
      "Argue: sort a claim, evidence and reasoning",
      "Notice words that introduce each part",
      "Language for Science",
    ],
    es: [
      "Clasificar las partes de un argumento científico hablado en afirmación, evidencia y razonamiento",
      "Escucha a un estudiante inventado presentar en una feria de ciencias. Luego clasifica cada afirmación como afirmación, evidencia o razonamiento.",
    ],
    teacher: {
      use: "Claim-evidence-reasoning practice. The pond and all measurements are made up. Ask students to underline the signal words in the script after the sort.",
      prompt: "What is the difference between evidence and reasoning in this talk?",
    },
  },
  {
    id: "l-b-oral-history-move",
    level: "B",
    gw: "g78-topic",
    strand: "Social Studies talks",
    title: "An Oral History: Moving to the City",
    skill: "Understanding the order of a personal narrative about migration",
    dir: "Listen to a made-up oral-history interview about a family's move. Then choose the best answer.",
    q: "Why did the family move to the city?",
    script:
      "Interviewer: Mr. Ortega, tell me about the year your family moved. Mr. Ortega: I was twelve. We lived on a small farm in the hills. That year the harvest failed because there was too little rain, and my father could not pay our bills. Then he heard that a factory in the city was hiring. He went first, and for three months we waited at home. Finally, he sent a letter and bus tickets, and my mother, my sister and I traveled to join him. Interviewer: How did it feel? Mr. Ortega: Everything was new. The streets were loud, and the school was ten times bigger than my old one. I missed the quiet hills. But I found a library, and that helped me feel at home.",
    opts: [
      "The harvest failed, and the father found factory work.",
      "The children wanted to attend a much larger school in the city.",
      "A storm destroyed the family's house up in the hills.",
      "A relative asked the family to help run a business there.",
    ],
    why: [
      "The school was a surprise after the move; Mr. Ortega does not say anyone chose the city for school.",
      "Mr. Ortega never mentions a storm; he says the problem was too little rain for the harvest.",
      "No relative or business is mentioned; the father heard about a factory that was hiring.",
    ],
    vocab: [
      ["harvest", "the crops gathered from a farm", "cosecha: los cultivos que se recogen en una granja"],
      [
        "migrate",
        "to move from one place to live in another",
        "migrar: mudarse de un lugar para vivir en otro",
      ],
      [
        "oral history",
        "a story of the past told by a person who lived it",
        "historia oral: un relato del pasado contado por una persona que lo vivió",
      ],
    ],
    frames: ["The family moved because ___.", "First ___. Then ___. Finally ___."],
    focus: ["the problem at the farm", "the father's job news", "the order of events"],
    correct:
      "Yes. The harvest failed for lack of rain, and the father heard about factory work, so the family moved to the city.",
    hint: "Listen for the problem on the farm and for what the father heard about next. Those two events explain the move.",
    wida: [
      "Narrate: follow a personal story told in order",
      "Language for Social Studies",
    ],
    es: [
      "Comprender el orden de un relato personal sobre una migración",
      "Escucha una entrevista de historia oral inventada sobre la mudanza de una familia. Luego elige la mejor respuesta.",
    ],
    teacher: {
      use: "Geography and migration. The interview is made up for practice. Invite students to interview an adult about a move and compare push and pull reasons.",
      prompt: "Which words showed you the order of events in the story?",
    },
  },
  {
    id: "l-b-lake-water-cycle",
    level: "B",
    gw: "g78-load",
    strand: "Science talks",
    title: "Weather Report: Water on the Move",
    skill: "Explaining how water changes state as it moves through the water cycle",
    dir: "Look at the picture of a lake. Then listen to a made-up weather reporter explain what is happening and choose the best answer.",
    q: "According to the reporter, how does a cloud form over the lake?",
    picture: {
      src: "pictures/68-water-cycle.svg",
      alt: "The sun shines on a lake. Arrows show water rising, a cloud forming, and rain falling back to the lake.",
    },
    script:
      "Reporter: Good morning from Clear Lake. Look at how the sun shines on the water. The sun's heat makes some liquid water evaporate, which means it changes into a gas called water vapor. The vapor is invisible, and it rises into the sky. High up, the air is much colder. When the vapor cools, it condenses, which means it turns back into tiny drops of liquid water. Millions of those drops gather together and form a cloud. When the drops in the cloud grow heavy enough, they fall as rain, and the rain refills the lake. Then the whole cycle starts again. Remember, the water is not used up. It simply keeps changing its form and moving from place to place.",
    opts: [
      "Water vapor rises, cools, and condenses into tiny drops.",
      "The sun breaks the lake water apart into air and dust.",
      "The wind pushes lake water straight up into the sky.",
      "Rain falls upward from the lake and becomes a cloud.",
    ],
    why: [
      "The reporter says the sun makes water evaporate into a gas, not that it breaks water into air or dust.",
      "The reporter never says wind lifts liquid water; the water rises as an invisible gas.",
      "The rain falls down into the lake. The reporter does not say that rain moves upward.",
    ],
    vocab: [
      [
        "evaporate",
        "to change from a liquid into a gas",
        "evaporar: cambiar de líquido a gas",
      ],
      [
        "condense",
        "to change from a gas into a liquid",
        "condensar: cambiar de gas a líquido",
      ],
      [
        "water vapor",
        "water in the form of a gas",
        "vapor de agua: agua en forma de gas",
      ],
    ],
    frames: ["The sun makes water ___.", "When water vapor cools, it ___."],
    focus: ["what the sun does", "what happens high in the air", "how a cloud forms"],
    correct:
      "Yes. The vapor rises into cold air, cools and condenses into tiny drops, and many drops together make a cloud.",
    hint: "Follow the water in order: first the lake, then the sky, then the cloud. Listen for what happens to the vapor when it cools.",
    wida: [
      "Explain: describe how water changes state in a cycle",
      "Language for Science",
    ],
    es: [
      "Explicar cómo cambia de estado el agua al moverse por el ciclo del agua",
      "Mira la imagen de un lago. Luego escucha a un reportero del tiempo inventado explicar lo que sucede y elige la mejor respuesta.",
    ],
    teacher: {
      use: "Earth systems, water cycle. The reporter is made up. Ask students to point to each part of the picture as they hear it.",
      prompt: "Where in the picture does water change from a gas back to a liquid?",
    },
  },
];
