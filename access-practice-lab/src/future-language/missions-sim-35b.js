// Future Language Lab — Grades 3–5 world-simulation missions (part 2 of 2): precise vocabulary in space, and
// three "defend a claim" missions where competing evidence appears after the first draft.

import {
  ARGUE_WORDS,
  b,
  concept,
  evidenceConcepts,
  misconception,
  PROVENANCE,
  SEQUENCE_WORDS,
  vocab,
} from "./mission-kit.js";

const BASE = {
  version: "1.0.0",
  gradeBand: "3-5",
  widaCluster: "Grade 3 / Grades 4–5",
  provenance: PROVENANCE,
};

const argueScaffolds = (topicEn, topicEs) => ({
  tier1: b(
    `I think we should ___ because ___. The evidence card says ___. ${topicEn}`,
    `Creo que debemos ___ porque ___. La tarjeta de evidencia dice ___. ${topicEs}`,
  ),
  tier2: b(
    "Include: your claim (should) + a reason (because) + one fact with a number from a card.",
    "Incluye: tu postura (should) + una razón (because) + un dato con número de una tarjeta.",
  ),
  tier3: b(
    "Defend your claim with evidence from the cards.",
    "Defiende tu postura con evidencia de las tarjetas.",
  ),
});

export const MISSIONS_SIM_35B = [
  // 6. Space exploration station — precise vocabulary completes each docking step.
  {
    ...BASE,
    id: "fw35-space-station",
    system: "worlds",
    keyLanguageUse: "Inform",
    widaStandard: "ELD-SC.4-5.Inform.Expressive",
    languageExpectation: "Inform using precise, topic-specific words in a clear order.",
    title: b("Space Station Docking", "Acoplamiento en la Estación Espacial"),
    intro: b(
      "A supply capsule is coming to the space station. Commander Ade needs clear radio instructions to dock it. Each exact science word you use completes one step of the docking.",
      "Una cápsula de suministros llega a la estación espacial. La comandante Ade necesita instrucciones claras por radio para acoplarla. Cada palabra científica exacta que uses completa un paso.",
    ),
    purpose: b(
      "Inform the commander how to dock the capsule, step by step, with exact words.",
      "Informa a la comandante cómo acoplar la cápsula, paso a paso, con palabras exactas.",
    ),
    contentObjective: b(
      "Describe the three steps of docking a spacecraft in order.",
      "Describir en orden los tres pasos para acoplar una nave.",
    ),
    languageObjective: b(
      "Inform with precise words (align, thrusters, latch) instead of general words (thing, stuff).",
      "Informar con palabras precisas (align, thrusters, latch) en lugar de palabras generales (thing, stuff).",
    ),
    sceneId: "space-station",
    character: {
      name: "Commander Ade",
      roleEn: "Station Commander",
      roleEs: "Comandante de la estación",
      accent: "#15324a",
    },
    hotspots: [
      {
        id: "port",
        labelEn: "Docking port",
        labelEs: "Puerto de acoplamiento",
        clueEn: "The capsule must align with the round docking port before it moves closer.",
        clueEs: "La cápsula debe alinearse con el puerto redondo antes de acercarse.",
      },
      {
        id: "thr",
        labelEn: "Thrusters",
        labelEs: "Propulsores",
        clueEn: "Small thrusters fire to slow the capsule down so it does not bump hard.",
        clueEs: "Pequeños propulsores se encienden para frenar la cápsula y que no choque fuerte.",
      },
      {
        id: "latch",
        labelEn: "Latches",
        labelEs: "Cierres",
        clueEn: "Metal latches close to lock the capsule to the station.",
        clueEs: "Cierres de metal se cierran para unir la cápsula a la estación.",
      },
    ],
    interaction: { type: "steps", order: ["align", "thrusters", "latch"] },
    vocabulary: [
      vocab(
        "align",
        ["line up"],
        [
          "To put things in a straight line with each other.",
          "Poner cosas en línea recta una con otra.",
        ],
        [
          "First, align the capsule with the docking port.",
          "Primero, alinea la cápsula con el puerto.",
        ],
        "alinear",
      ),
      vocab(
        "thrusters",
        ["thruster"],
        [
          "Small rocket engines that push or slow a spacecraft.",
          "Pequeños motores que empujan o frenan una nave.",
        ],
        ["Next, fire the thrusters to slow down.", "Luego, enciende los propulsores para frenar."],
        "propulsores",
      ),
      vocab(
        "latch",
        ["latches", "lock"],
        ["A metal hook that locks two things together.", "Un gancho de metal que une dos cosas."],
        [
          "Finally, close the latches to lock the capsule.",
          "Finalmente, cierra los cierres para asegurar la cápsula.",
        ],
        "cierre / pestillo",
      ),
    ],
    scaffolds: {
      tier1: b(
        "First, ___ the capsule with the docking port. Next, fire the ___ to slow down. Finally, close the ___.",
        "Primero, ___ la cápsula con el puerto. Luego, enciende los ___ para frenar. Finalmente, cierra los ___.",
      ),
      tier2: b(
        "Three steps in order. Use the exact words: align, thrusters, latches.",
        "Tres pasos en orden. Usa las palabras exactas: align, thrusters, latches.",
      ),
      tier3: b(
        "Give the commander exact docking instructions in order.",
        "Da a la comandante instrucciones exactas de acoplamiento en orden.",
      ),
    },
    rubric: {
      contentConcepts: [
        concept(
          "align",
          ["Align with the port", "Alinear con el puerto"],
          ["align", "line up", "lined up", "straight with"],
          [
            "Step 1 complete: the capsule lines up with the port.",
            "Paso 1 listo: la cápsula se alinea con el puerto.",
          ],
          ["Aligned. Ready for the next step.", "Alineada. Lista para el siguiente paso."],
          [
            "Commander Ade asks: Before we move closer, what must the capsule do with the port?",
            "La comandante Ade pregunta: Antes de acercarnos, ¿qué debe hacer la cápsula con el puerto?",
          ],
          ["Tap the Docking port clue.", "Toca la pista del puerto de acoplamiento."],
        ),
        concept(
          "thrusters",
          ["Slow down with thrusters", "Frenar con propulsores"],
          ["thruster", "slow down", "slows", "brake"],
          [
            "Step 2 complete: thrusters puff and the capsule slows.",
            "Paso 2 listo: los propulsores se encienden y la cápsula frena.",
          ],
          ["Nice and slow. No bump.", "Lento y suave. Sin choque."],
          [
            "Commander Ade asks: We are coming in fast. What slows us down?",
            "La comandante Ade pregunta: Vamos rápido. ¿Qué nos frena?",
          ],
          ["Tap the Thrusters clue.", "Toca la pista de los propulsores."],
        ),
        concept(
          "latch",
          ["Lock with latches", "Asegurar con cierres"],
          ["latch", "lock", "hook"],
          [
            "Step 3 complete: the latches click shut. Docked!",
            "Paso 3 listo: los cierres hacen clic. ¡Acoplada!",
          ],
          [
            "Docking complete. Great radio work!",
            "Acoplamiento completo. ¡Buen trabajo por radio!",
          ],
          [
            "Commander Ade asks: How do we keep the capsule attached?",
            "La comandante Ade pregunta: ¿Cómo mantenemos unida la cápsula?",
          ],
          ["Tap the Latches clue.", "Toca la pista de los cierres."],
        ),
      ],
      misconceptions: [
        misconception(
          "vague",
          ["Vague words", "Palabras vagas"],
          ["the thing", "that thing", "the stuff", "push it", "the button"],
          [
            "Commander Ade cannot tell which part you mean. 'Thing' could be any part of the capsule.",
            "La comandante Ade no sabe qué parte quieres decir. 'Thing' puede ser cualquier parte de la cápsula.",
          ],
          [
            "Replace the general word with the exact science word from the word bank.",
            "Cambia la palabra general por la palabra científica exacta del banco de palabras.",
          ],
        ),
      ],
      languageFeatures: [SEQUENCE_WORDS],
    },
    transferTask: {
      prompt: b(
        "New mission: Tell a younger student how to plant a seed. Use three steps in order and exact words like soil, seed, and water.",
        "Misión nueva: Explica a un estudiante menor cómo plantar una semilla. Usa tres pasos en orden y palabras exactas como soil, seed y water.",
      ),
      expectedKeywords: ["first", "soil", "seed", "water", "then"],
    },
  },

  // 7. Sustainable city — defend a claim; competing evidence appears.
  {
    ...BASE,
    id: "fc35-green-city",
    system: "council",
    keyLanguageUse: "Argue",
    widaStandard: "ELD-SS.4-5.Argue.Expressive",
    languageExpectation: "Construct an argument with a claim, a reason, and evidence.",
    title: b("Green City Lot", "El Terreno de la Ciudad Verde"),
    intro: b(
      "An empty lot on Maple Street can become a shady park or a covered bus stop. Read the evidence cards. Pick a claim and defend it. After your first try, evidence for the other side appears.",
      "Un terreno vacío en la calle Maple puede ser un parque con sombra o una parada de autobús techada. Lee las tarjetas. Elige una postura y defiéndela. Después del primer intento, aparece evidencia del otro lado.",
    ),
    purpose: b(
      "Defend what the empty lot should become, using evidence.",
      "Defiende en qué debe convertirse el terreno, con evidencia.",
    ),
    contentObjective: b(
      "Use facts about heat, play space, and riders to support a city plan.",
      "Usar datos de calor, espacio de juego y pasajeros para apoyar un plan.",
    ),
    languageObjective: b(
      "Argue with a claim, because, and a number from the evidence.",
      "Argumentar con una postura, because y un número de la evidencia.",
    ),
    sceneId: "green-city",
    character: { name: "Mayor Lin", roleEn: "City Mayor", roleEs: "Alcaldesa", accent: "#2a7f56" },
    interaction: {
      type: "evidence",
      minSupport: 1,
      claims: [
        {
          id: "park",
          labelEn: "Build a shady park",
          labelEs: "Construir un parque con sombra",
          keywords: ["park", "trees"],
        },
        {
          id: "bus",
          labelEn: "Build a covered bus stop",
          labelEs: "Construir una parada techada",
          keywords: ["bus stop", "shelter"],
        },
      ],
      evidence: [
        {
          id: "heat",
          supports: ["park"],
          labelEn: "Heat map",
          labelEs: "Mapa de calor",
          detailEn: "Maple Street is 9°F hotter than streets with trees.",
          detailEs: "La calle Maple está 9°F más caliente que las calles con árboles.",
          keywords: ["hotter", "heat", "9", "cool"],
        },
        {
          id: "play",
          supports: ["park"],
          labelEn: "Play space",
          labelEs: "Lugar para jugar",
          detailEn: "Kids here have no playground within 10 blocks.",
          detailEs: "Los niños de aquí no tienen parque infantil a menos de 10 cuadras.",
          keywords: ["playground", "play", "10 blocks"],
        },
        {
          id: "riders",
          supports: ["bus"],
          labelEn: "Morning riders",
          labelEs: "Pasajeros de la mañana",
          detailEn: "120 people wait at this corner every morning.",
          detailEs: "120 personas esperan en esta esquina cada mañana.",
          keywords: ["120", "people wait", "riders", "morning"],
        },
        {
          id: "rain",
          supports: ["bus"],
          labelEn: "Rainy days",
          labelEs: "Días de lluvia",
          detailEn: "Riders stand in the rain because there is no roof.",
          detailEs: "Los pasajeros esperan bajo la lluvia porque no hay techo.",
          keywords: ["rain", "wet", "roof"],
        },
      ],
    },
    vocabulary: [
      vocab(
        "claim",
        ["i think"],
        [
          "What you believe and want others to agree with.",
          "Lo que crees y quieres que otros acepten.",
        ],
        [
          "My claim is that the lot should be a park.",
          "Mi postura es que el terreno debe ser un parque.",
        ],
        "afirmación / postura",
      ),
      vocab(
        "shade",
        ["shady"],
        ["A cooler place out of the sun.", "Un lugar más fresco, fuera del sol."],
        ["Trees give shade and cool the street.", "Los árboles dan sombra y refrescan la calle."],
        "sombra",
      ),
      vocab(
        "shelter",
        ["roof"],
        [
          "A place that keeps people safe from rain or sun.",
          "Un lugar que protege de la lluvia o el sol.",
        ],
        ["A shelter keeps bus riders dry.", "Un refugio mantiene secos a los pasajeros."],
        "refugio",
      ),
    ],
    scaffolds: argueScaffolds(
      "The lot will help people because ___.",
      "El terreno ayudará a la gente porque ___.",
    ),
    rubric: {
      contentConcepts: evidenceConcepts(
        ["park", "trees", "bus stop", "shelter"],
        [
          "hotter",
          "heat",
          "cool",
          "playground",
          "play",
          "riders",
          "people wait",
          "rain",
          "wet",
          "roof",
        ],
        ["9", "10 blocks", "120"],
      ),
      misconceptions: [],
      languageFeatures: [ARGUE_WORDS],
    },
    transferTask: {
      prompt: b(
        "New choice: Should the school spend money on new library books or new lunch tables? 60 students wait for a seat at lunch. Argue for one with evidence.",
        "Nueva elección: ¿La escuela debe gastar en libros nuevos o mesas nuevas para el almuerzo? 60 estudiantes esperan asiento. Argumenta con evidencia.",
      ),
      expectedKeywords: ["should", "because", "60", "tables", "books"],
    },
  },

  // 8. Digital museum — defend what an artifact was used for.
  {
    ...BASE,
    id: "fc35-museum",
    system: "council",
    keyLanguageUse: "Argue",
    widaStandard: "ELD-SS.4-5.Argue.Expressive",
    languageExpectation: "Support a claim about the past with evidence from sources.",
    title: b("Digital Museum Mystery", "El Misterio del Museo Digital"),
    intro: b(
      "The digital museum has a 3D scan of an old clay object. Was it a whistle or an oil lamp? Study the evidence cards. Defend your claim. The museum screen shows which evidence agrees with you, and which does not.",
      "El museo digital tiene un escaneo 3D de un objeto antiguo de barro. ¿Era un silbato o una lámpara de aceite? Estudia las tarjetas. Defiende tu postura. La pantalla muestra qué evidencia te apoya y cuál no.",
    ),
    purpose: b(
      "Defend what the clay object was used for, with evidence.",
      "Defiende para qué se usaba el objeto de barro, con evidencia.",
    ),
    contentObjective: b(
      "Use clues from an artifact to make a claim about how people lived.",
      "Usar pistas de un artefacto para afirmar cómo vivía la gente.",
    ),
    languageObjective: b(
      "Argue with a claim and evidence words (the evidence shows, because).",
      "Argumentar con una postura y palabras de evidencia (the evidence shows, because).",
    ),
    sceneId: "digital-museum",
    character: {
      name: "Curator Sami",
      roleEn: "Museum Curator",
      roleEs: "Curador del museo",
      accent: "#c85a38",
    },
    interaction: {
      type: "evidence",
      minSupport: 1,
      claims: [
        {
          id: "whistle",
          labelEn: "It was a whistle",
          labelEs: "Era un silbato",
          keywords: ["whistle", "toy", "music"],
        },
        {
          id: "lamp",
          labelEn: "It was an oil lamp",
          labelEs: "Era una lámpara de aceite",
          keywords: ["lamp", "light"],
        },
      ],
      evidence: [
        {
          id: "holes",
          supports: ["whistle"],
          labelEn: "Small holes",
          labelEs: "Agujeros pequeños",
          detailEn: "It has 2 finger-sized holes, like a flute.",
          detailEs: "Tiene 2 agujeros del tamaño de un dedo, como una flauta.",
          keywords: ["holes", "flute", "finger"],
        },
        {
          id: "toys",
          supports: ["whistle"],
          labelEn: "Where it was found",
          labelEs: "Dónde se encontró",
          detailEn: "It was found next to clay toy animals.",
          detailEs: "Se encontró junto a animalitos de barro.",
          keywords: ["toy animals", "found next", "found near"],
        },
        {
          id: "soot",
          supports: ["lamp"],
          labelEn: "Black marks",
          labelEs: "Marcas negras",
          detailEn: "There is black soot inside the bowl.",
          detailEs: "Hay hollín negro dentro del recipiente.",
          keywords: ["soot", "black", "burn"],
        },
        {
          id: "spout",
          supports: ["lamp"],
          labelEn: "Shape",
          labelEs: "Forma",
          detailEn: "It is shaped like a bowl with a spout for a wick.",
          detailEs: "Tiene forma de recipiente con un pico para la mecha.",
          keywords: ["spout", "wick", "bowl"],
        },
      ],
    },
    vocabulary: [
      vocab(
        "artifact",
        ["object"],
        ["An object made by people long ago.", "Un objeto hecho por personas hace mucho tiempo."],
        ["This artifact is made of clay.", "Este artefacto está hecho de barro."],
        "artefacto",
      ),
      vocab(
        "evidence",
        ["clue"],
        [
          "Facts or clues that show something is true.",
          "Datos o pistas que muestran que algo es verdad.",
        ],
        ["The soot is evidence that it held fire.", "El hollín es evidencia de que tuvo fuego."],
        "evidencia",
      ),
      vocab(
        "soot",
        ["black marks"],
        [
          "Black powder left after something burns.",
          "Polvo negro que queda después de que algo se quema.",
        ],
        [
          "Soot inside the bowl shows a flame burned there.",
          "El hollín dentro muestra que ahí ardió una llama.",
        ],
        "hollín",
      ),
    ],
    scaffolds: argueScaffolds("This clue matters because ___.", "Esta pista importa porque ___."),
    rubric: {
      contentConcepts: evidenceConcepts(
        ["whistle", "toy", "lamp", "light"],
        ["holes", "flute", "toy animals", "found next", "soot", "black", "spout", "wick"],
        ["two holes", "2 holes", "inside the bowl", "next to"],
      ),
      misconceptions: [
        misconception(
          "looks-old",
          ["'It looks old' is not evidence", "'Parece viejo' no es evidencia"],
          ["because it looks old", "because it is old", "it looks cool"],
          [
            "Every artifact in the museum is old, so 'old' does not tell us how it was used.",
            "Todos los artefactos del museo son viejos, así que 'viejo' no dice cómo se usaba.",
          ],
          [
            "Choose a clue about its shape, marks, or where it was found.",
            "Elige una pista sobre su forma, sus marcas o dónde se encontró.",
          ],
        ),
      ],
      languageFeatures: [ARGUE_WORDS],
    },
    transferTask: {
      prompt: b(
        "New artifact: An old metal tool has sharp teeth on one edge and wood dust stuck in the teeth. Was it a saw or a comb? Defend your claim with evidence.",
        "Artefacto nuevo: Una herramienta vieja de metal tiene dientes afilados y polvo de madera entre ellos. ¿Era una sierra o un peine? Defiende tu postura con evidencia.",
      ),
      expectedKeywords: ["saw", "wood", "dust", "because", "evidence"],
    },
  },

  // 9. Emergency problem-solving center — defend a safety plan.
  {
    ...BASE,
    id: "fc35-emergency",
    system: "council",
    keyLanguageUse: "Argue",
    widaStandard: "ELD-SC.4-5.Argue.Expressive",
    languageExpectation:
      "Support a claim with reasons and evidence and respond to new information.",
    title: b("Flood Alert Center", "Centro de Alerta de Inundación"),
    intro: b(
      "Heavy rain is flooding the streets near Harbor School. Should students go up to the second floor, or ride buses to the community center? Defend your plan with evidence. Competing evidence will appear.",
      "Una lluvia fuerte inunda las calles cerca de la escuela Harbor. ¿Los estudiantes deben subir al segundo piso o ir en autobús al centro comunitario? Defiende tu plan con evidencia. Aparecerá evidencia en contra.",
    ),
    purpose: b(
      "Defend the safest plan for students during the flood.",
      "Defiende el plan más seguro para los estudiantes durante la inundación.",
    ),
    contentObjective: b(
      "Weigh safety facts to choose an emergency plan.",
      "Evaluar datos de seguridad para elegir un plan de emergencia.",
    ),
    languageObjective: b(
      "Argue with should, because, and a fact from the evidence.",
      "Argumentar con should, because y un dato de la evidencia.",
    ),
    sceneId: "emergency-center",
    character: {
      name: "Chief Morales",
      roleEn: "Emergency Chief",
      roleEs: "Jefa de emergencias",
      accent: "#c85a38",
    },
    interaction: {
      type: "evidence",
      minSupport: 1,
      claims: [
        {
          id: "upstairs",
          labelEn: "Move up to the second floor",
          labelEs: "Subir al segundo piso",
          keywords: ["second floor", "upstairs", "stay"],
        },
        {
          id: "buses",
          labelEn: "Bus to the community center",
          labelEs: "Ir en autobús al centro comunitario",
          keywords: ["bus", "community center"],
        },
      ],
      evidence: [
        {
          id: "road",
          supports: ["upstairs"],
          labelEn: "Road report",
          labelEs: "Informe de la carretera",
          detailEn: "The road to the community center is under water.",
          detailEs: "La carretera al centro comunitario está bajo el agua.",
          keywords: ["road", "under water", "flooded road"],
        },
        {
          id: "height",
          supports: ["upstairs"],
          labelEn: "Building plan",
          labelEs: "Plano del edificio",
          detailEn: "The second floor is 4 meters above the street.",
          detailEs: "El segundo piso está 4 metros sobre la calle.",
          keywords: ["4 meters", "above the street", "high"],
        },
        {
          id: "supplies",
          supports: ["buses"],
          labelEn: "Supplies",
          labelEs: "Suministros",
          detailEn: "The community center has food, cots, and power.",
          detailEs: "El centro comunitario tiene comida, catres y electricidad.",
          keywords: ["food", "cots", "supplies"],
        },
        {
          id: "power",
          supports: ["buses"],
          labelEn: "Power warning",
          labelEs: "Aviso de electricidad",
          detailEn: "The school's power may go out tonight.",
          detailEs: "La electricidad de la escuela puede cortarse esta noche.",
          keywords: ["power", "electricity", "lights"],
        },
      ],
    },
    vocabulary: [
      vocab(
        "flood",
        ["flooding", "water"],
        [
          "When water covers land that is usually dry.",
          "Cuando el agua cubre tierra que suele estar seca.",
        ],
        ["The flood covered the road.", "La inundación cubrió la carretera."],
        "inundación",
      ),
      vocab(
        "safe",
        ["safest", "safety"],
        ["Not in danger.", "Fuera de peligro."],
        ["The second floor is the safest place.", "El segundo piso es el lugar más seguro."],
        "seguro",
      ),
      vocab(
        "evacuate",
        ["leave"],
        [
          "To leave a place to get away from danger.",
          "Salir de un lugar para alejarse del peligro.",
        ],
        [
          "Buses can evacuate students if the road is open.",
          "Los autobuses pueden evacuar a los estudiantes si la carretera está abierta.",
        ],
        "evacuar",
      ),
    ],
    scaffolds: argueScaffolds(
      "This plan keeps students safe because ___.",
      "Este plan protege a los estudiantes porque ___.",
    ),
    rubric: {
      contentConcepts: evidenceConcepts(
        ["second floor", "upstairs", "bus", "community center"],
        [
          "road",
          "under water",
          "4 meters",
          "above the street",
          "food",
          "cots",
          "supplies",
          "power",
          "electricity",
        ],
        ["4 meters", "four meters", "tonight"],
      ),
      misconceptions: [
        misconception(
          "go-outside",
          ["Walking through flood water", "Caminar por el agua"],
          ["walk home", "walk through the water", "go outside and wait"],
          [
            "Flood water can be deep and fast. No plan should send students walking through it.",
            "El agua de una inundación puede ser profunda y rápida. Ningún plan debe hacer caminar a los estudiantes por ella.",
          ],
          [
            "Choose one of the two plans and defend it with a card.",
            "Elige uno de los dos planes y defiéndelo con una tarjeta.",
          ],
        ),
      ],
      languageFeatures: [ARGUE_WORDS],
    },
    transferTask: {
      prompt: b(
        "New alert: A snowstorm is coming at 2 p.m. Should school close early at noon or stay open until 3 p.m.? Argue with evidence.",
        "Alerta nueva: Una tormenta de nieve llega a las 2 p.m. ¿La escuela debe cerrar al mediodía o quedarse abierta hasta las 3 p.m.? Argumenta con evidencia.",
      ),
      expectedKeywords: ["should", "because", "snow", "noon", "safe"],
    },
  },
];
