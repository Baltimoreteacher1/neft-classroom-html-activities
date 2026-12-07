// Future Language Lab — Grades 3–5 world-simulation missions (part 1 of 2). Each one declares an `interaction` that
// world-sim.js runs on the student's own words: concrete settings, short tasks, strong cues, clear cause → effect.

import {
  b,
  CAUSE_WORDS,
  concept,
  ARGUE_WORDS,
  evidenceConcepts,
  feature,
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

const DIRECTION_WORDS = feature(
  "direction",
  [
    "Direction words (left, right, straight, past)",
    "Palabras de dirección (left, right, straight, past)",
  ],
  ["left", "right", "straight", "past", "turn", "toward", "across", "up", "down"],
  [
    "Tell which way to move: turn left, go straight, walk past.",
    "Di hacia dónde moverse: turn left, go straight, walk past.",
  ],
);


export const MISSIONS_SIM_35 = [
  // 1. Future transportation hub — directions become the route a traveler walks.
  {
    ...BASE,
    id: "fw35-transit-hub",
    system: "worlds",
    keyLanguageUse: "Inform",
    widaStandard: "ELD-SI.4-5.Inform.Expressive",
    languageExpectation:
      "Give step-by-step directions with sequence and direction words so a listener can follow them.",
    title: b("Sky Train Transit Hub", "Estación del Tren del Cielo"),
    intro: b(
      "Grandma Rosa is visiting the new transit hub. She needs to reach the Sky Train platform. She walks with a cane, so she cannot use stairs. Write directions. Pip the guide robot walks her along the exact route you describe.",
      "La abuela Rosa visita la nueva estación. Necesita llegar al andén del Tren del Cielo. Camina con bastón, así que no puede usar escaleras. Escribe indicaciones. Pip, el robot guía, la lleva por la ruta exacta que describes.",
    ),
    purpose: b(
      "Give clear directions from the entrance to the Sky Train platform.",
      "Da indicaciones claras desde la entrada hasta el andén del Tren del Cielo.",
    ),
    contentObjective: b(
      "Plan a safe, connected route on a map using landmarks.",
      "Planear una ruta segura y conectada en un mapa usando puntos de referencia.",
    ),
    languageObjective: b(
      "Inform with sequence words (first, next, finally) and direction words (left, right, past).",
      "Informar con palabras de secuencia (first, next, finally) y de dirección (left, right, past).",
    ),
    sceneId: "transit-hub",
    character: { name: "Pip", roleEn: "Guide Robot", roleEs: "Robot guía", accent: "#0d7a74" },
    hotspots: [
      {
        id: "cane",
        labelEn: "Grandma Rosa",
        labelEs: "Abuela Rosa",
        clueEn: "She walks with a cane today. Stairs are not safe for her.",
        clueEs: "Hoy camina con bastón. Las escaleras no son seguras para ella.",
      },
      {
        id: "lift",
        labelEn: "Elevator sign",
        labelEs: "Letrero del elevador",
        clueEn: "The only step-free way up to the platform is the glass elevator.",
        clueEs: "La única forma sin escalones de subir al andén es el elevador de vidrio.",
      },
    ],
    interaction: {
      type: "route",
      traveler: b("Pip and Grandma Rosa", "Pip y la abuela Rosa"),
      start: "entrance",
      goal: "platform",
      nodes: [
        { id: "entrance", labelEn: "Entrance", labelEs: "Entrada", x: 70, y: 300 },
        {
          id: "ticket",
          labelEn: "Ticket booth",
          labelEs: "Taquilla",
          x: 230,
          y: 300,
          keywords: ["ticket", "booth"],
        },
        {
          id: "bikes",
          labelEn: "Bike station",
          labelEs: "Estación de bicis",
          x: 200,
          y: 170,
          keywords: ["bike", "bicycle"],
        },
        {
          id: "fountain",
          labelEn: "Fountain",
          labelEs: "Fuente",
          x: 390,
          y: 250,
          keywords: ["fountain"],
        },
        {
          id: "food",
          labelEn: "Food court",
          labelEs: "Zona de comida",
          x: 360,
          y: 120,
          keywords: ["food court", "food"],
        },
        {
          id: "elevator",
          labelEn: "Elevator",
          labelEs: "Elevador",
          x: 530,
          y: 250,
          keywords: ["elevator", "lift"],
        },
        {
          id: "platform",
          labelEn: "Sky Train platform",
          labelEs: "Andén del Tren del Cielo",
          x: 600,
          y: 110,
          keywords: ["platform", "sky train", "train"],
        },
      ],
      edges: [
        ["entrance", "ticket"],
        ["entrance", "bikes"],
        ["ticket", "fountain"],
        ["bikes", "food"],
        ["food", "fountain"],
        ["fountain", "elevator"],
        ["elevator", "platform"],
      ],
    },
    vocabulary: [
      vocab(
        "landmark",
        ["fountain", "booth"],
        [
          "A place that is easy to see and helps you find your way.",
          "Un lugar fácil de ver que te ayuda a orientarte.",
        ],
        [
          "Turn left at the fountain. It is a landmark.",
          "Dobla a la izquierda en la fuente. Es un punto de referencia.",
        ],
        "punto de referencia",
      ),
      vocab(
        "elevator",
        ["lift"],
        [
          "A small room that carries people up and down.",
          "Un cuarto pequeño que sube y baja a las personas.",
        ],
        ["Take the elevator up to the platform.", "Toma el elevador para subir al andén."],
        "elevador",
      ),
      vocab(
        "platform",
        ["sky train"],
        [
          "The place where people wait to get on a train.",
          "El lugar donde la gente espera para subir al tren.",
        ],
        [
          "Finally, walk to the Sky Train platform.",
          "Finalmente, camina al andén del Tren del Cielo.",
        ],
        "plataforma / andén",
      ),
    ],
    scaffolds: {
      tier1: b(
        "First, go straight to the ___. Next, turn ___ at the ___. Then take the ___ up. Finally, walk to the ___.",
        "Primero, ve derecho a ___. Luego, dobla a ___ en ___. Después toma ___. Finalmente, camina a ___.",
      ),
      tier2: b(
        "Name every place Pip passes, in order. Use First / Next / Then / Finally. Remember: no stairs.",
        "Nombra cada lugar por donde pasa Pip, en orden. Usa First / Next / Then / Finally. Recuerda: sin escaleras.",
      ),
      tier3: b(
        "Write directions from the entrance to the Sky Train platform that Grandma Rosa can follow safely.",
        "Escribe indicaciones desde la entrada hasta el andén que la abuela Rosa pueda seguir con seguridad.",
      ),
    },
    rubric: {
      contentConcepts: [
        concept(
          "landmarks",
          ["Landmarks along the way", "Puntos de referencia en el camino"],
          ["ticket", "booth", "fountain", "food court", "bike"],
          [
            "Pip spots the landmark and keeps walking.",
            "Pip ve el punto de referencia y sigue caminando.",
          ],
          ["I see it! Where do we go from here?", "¡Lo veo! ¿A dónde vamos desde aquí?"],
          [
            "Pip asks: Which places do we pass on the way? Name them in order.",
            "Pip pregunta: ¿Por qué lugares pasamos? Nómbralos en orden.",
          ],
          [
            "Look at the map. Name the places between the entrance and the train.",
            "Mira el mapa. Nombra los lugares entre la entrada y el tren.",
          ],
        ),
        concept(
          "elevator",
          ["Step-free elevator", "Elevador sin escalones"],
          ["elevator", "lift"],
          [
            "The glass elevator opens for Grandma Rosa.",
            "El elevador de vidrio se abre para la abuela Rosa.",
          ],
          [
            "Good thinking. No stairs for Grandma Rosa!",
            "¡Bien pensado! ¡Sin escaleras para la abuela Rosa!",
          ],
          [
            "Pip asks: The platform is upstairs. How does Grandma Rosa get up without stairs?",
            "Pip pregunta: El andén está arriba. ¿Cómo sube la abuela Rosa sin escaleras?",
          ],
          ["Check the Elevator sign clue.", "Revisa la pista del letrero del elevador."],
        ),
        concept(
          "destination",
          ["The destination", "El destino"],
          ["platform", "sky train", "train"],
          [
            "The Sky Train doors open. Grandma Rosa made it!",
            "Las puertas del Tren del Cielo se abren. ¡La abuela Rosa llegó!",
          ],
          [
            "We are here! Thank you for the clear directions.",
            "¡Llegamos! Gracias por las indicaciones claras.",
          ],
          ["Pip asks: Where does the route end?", "Pip pregunta: ¿Dónde termina la ruta?"],
          [
            "Finish your directions at the place Grandma Rosa needs to go.",
            "Termina tus indicaciones en el lugar a donde va la abuela Rosa.",
          ],
        ),
      ],
      misconceptions: [
        misconception(
          "stairs",
          ["Route uses stairs", "La ruta usa escaleras"],
          ["take the stairs", "use the stairs", "up the stairs", "climb the stairs", "escalator"],
          [
            "Grandma Rosa walks with a cane today, so stairs and escalators are not safe for her.",
            "La abuela Rosa camina con bastón hoy, así que las escaleras no son seguras para ella.",
          ],
          [
            "Find a way up with no steps and revise your directions.",
            "Busca una forma de subir sin escalones y revisa tus indicaciones.",
          ],
        ),
      ],
      languageFeatures: [SEQUENCE_WORDS, DIRECTION_WORDS],
    },
    transferTask: {
      prompt: b(
        "New place: A new student needs to get from the classroom to the library. Write directions with at least three steps and one landmark.",
        "Lugar nuevo: Un estudiante nuevo necesita ir del salón a la biblioteca. Escribe indicaciones con al menos tres pasos y un punto de referencia.",
      ),
      expectedKeywords: ["first", "then", "left", "right", "past", "library"],
    },
  },

  // 2. Robotics laboratory — the robot tries the cause the student selects.
  {
    ...BASE,
    id: "fs35-robot-lab",
    system: "simulations",
    keyLanguageUse: "Explain",
    widaStandard: "ELD-SC.4-5.Explain.Expressive",
    languageExpectation: "Explain a cause-and-effect relationship using observations as evidence.",
    title: b("Robot Repair Lab", "Laboratorio de Reparación de Robots"),
    intro: b(
      "Bolt the recycling robot keeps dropping cans. Read the robot's readouts. Choose what is wrong, then explain why. Bolt will try the fix you choose.",
      "Bolt, el robot de reciclaje, deja caer las latas. Lee los datos del robot. Elige qué está mal y explica por qué. Bolt probará el arreglo que elijas.",
    ),
    purpose: b(
      "Explain what is making Bolt drop the cans and how to fix it.",
      "Explica qué hace que Bolt deje caer las latas y cómo arreglarlo.",
    ),
    contentObjective: b(
      "Use sensor readouts as evidence to find the cause of a malfunction.",
      "Usar los datos de los sensores como evidencia para encontrar la causa de una falla.",
    ),
    languageObjective: b(
      "Explain cause and effect with because and so, naming the evidence.",
      "Explicar causa y efecto con because y so, nombrando la evidencia.",
    ),
    sceneId: "robot-lab",
    character: {
      name: "Dr. Okafor",
      roleEn: "Robot Engineer",
      roleEs: "Ingeniera de robots",
      accent: "#15324a",
    },
    interaction: {
      type: "choice",
      promptEn: "What is making Bolt drop the cans?",
      promptEs: "¿Qué hace que Bolt deje caer las latas?",
      readouts: [
        { labelEn: "Battery", labelEs: "Batería", value: "92%" },
        {
          labelEn: "Claw grip sensor",
          labelEs: "Sensor de agarre",
          value: "0 (covered in mud)",
          valueEs: "0 (cubierto de lodo)",
        },
        {
          labelEn: "Wheels",
          labelEs: "Ruedas",
          value: "Normal speed",
          valueEs: "Velocidad normal",
        },
        { labelEn: "Camera", labelEs: "Cámara", value: "Sees the can ✓", valueEs: "Ve la lata ✓" },
      ],
      options: [
        {
          id: "battery",
          labelEn: "The battery is low",
          labelEs: "La batería está baja",
          keywords: ["battery", "power"],
          failEn:
            "Bolt got a new battery, but it still dropped the can. The old battery was already at 92%.",
          failEs:
            "Bolt recibió una batería nueva, pero igual dejó caer la lata. La batería ya estaba al 92%.",
        },
        {
          id: "sensor",
          correct: true,
          labelEn: "The grip sensor is dirty",
          labelEs: "El sensor de agarre está sucio",
          keywords: ["sensor", "grip"],
          effectEn: "The clean sensor feels the can, so the claw squeezes and holds it.",
          effectEs: "El sensor limpio siente la lata, así que la garra la aprieta y la sostiene.",
        },
        {
          id: "wheels",
          labelEn: "The wheels are broken",
          labelEs: "Las ruedas están rotas",
          keywords: ["wheel"],
          failEn:
            "Bolt got new wheels and drove to the can, but the claw still opened and dropped it.",
          failEs:
            "Bolt recibió ruedas nuevas y llegó a la lata, pero la garra se abrió y la dejó caer.",
        },
      ],
    },
    vocabulary: [
      vocab(
        "sensor",
        ["grip sensor"],
        [
          "A part that notices things like touch, light, or heat.",
          "Una parte que nota cosas como el tacto, la luz o el calor.",
        ],
        [
          "The grip sensor tells the claw it is holding a can.",
          "El sensor de agarre le dice a la garra que sostiene una lata.",
        ],
        "sensor",
      ),
      vocab(
        "cause",
        ["because"],
        ["The reason something happens.", "La razón por la que algo pasa."],
        [
          "The cause of the problem is the muddy sensor.",
          "La causa del problema es el sensor con lodo.",
        ],
        "causa",
      ),
      vocab(
        "evidence",
        ["readout", "data"],
        ["Facts that show something is true.", "Datos que muestran que algo es verdad."],
        [
          "The readout of 0 is evidence that the sensor is not working.",
          "El dato de 0 es evidencia de que el sensor no funciona.",
        ],
        "evidencia",
      ),
    ],
    scaffolds: {
      tier1: b(
        "Bolt drops the cans because the ___ is ___. The readout shows ___. If we ___ it, the claw will ___.",
        "Bolt deja caer las latas porque ___ está ___. El dato muestra ___. Si lo ___, la garra ___.",
      ),
      tier2: b(
        "Include: what Bolt does wrong + the cause + one readout as evidence + the fix (because / so).",
        "Incluye: qué hace mal Bolt + la causa + un dato como evidencia + el arreglo (because / so).",
      ),
      tier3: b(
        "Explain the cause of Bolt's problem, the evidence for it, and how to fix it.",
        "Explica la causa del problema de Bolt, la evidencia y cómo arreglarlo.",
      ),
    },
    rubric: {
      contentConcepts: [
        concept(
          "symptom",
          ["What goes wrong", "Qué sale mal"],
          ["drop", "drops", "falls", "slips", "lets go"],
          [
            "The lab screen marks the problem: the claw lets go.",
            "La pantalla marca el problema: la garra suelta la lata.",
          ],
          ["Yes, that is what we see.", "Sí, eso es lo que vemos."],
          [
            "Dr. Okafor asks: What exactly does Bolt do wrong?",
            "La Dra. Okafor pregunta: ¿Qué hace mal Bolt exactamente?",
          ],
          ["Describe what happens to the can.", "Describe qué le pasa a la lata."],
        ),
        concept(
          "cause",
          ["The cause, with evidence", "La causa, con evidencia"],
          ["sensor", "grip", "mud", "dirty", "0", "zero"],
          [
            "The muddy grip sensor glows on Bolt's arm.",
            "El sensor con lodo brilla en el brazo de Bolt.",
          ],
          ["The readout backs you up.", "El dato te da la razón."],
          [
            "Dr. Okafor asks: Which readout looks wrong? What does it tell you?",
            "La Dra. Okafor pregunta: ¿Qué dato se ve mal? ¿Qué te dice?",
          ],
          [
            "Compare the four readouts. Which one is not normal?",
            "Compara los cuatro datos. ¿Cuál no es normal?",
          ],
        ),
        concept(
          "fix",
          ["The fix", "El arreglo"],
          ["clean", "wipe", "wash", "fix", "replace"],
          ["A cleaning brush sweeps across the sensor.", "Un cepillo limpia el sensor."],
          ["That fix matches the cause.", "Ese arreglo coincide con la causa."],
          [
            "Dr. Okafor asks: What should we do to fix it?",
            "La Dra. Okafor pregunta: ¿Qué debemos hacer para arreglarlo?",
          ],
          ["Tell what to do to the broken part.", "Di qué hacer con la parte que falla."],
        ),
      ],
      misconceptions: [
        misconception(
          "battery-low",
          ["Blaming the battery", "Culpar a la batería"],
          ["battery is low", "battery is dead", "needs a new battery", "out of power"],
          [
            "The battery readout is 92%, so Bolt has plenty of power.",
            "La batería marca 92%, así que Bolt tiene mucha energía.",
          ],
          [
            "Look for the readout that is NOT normal and revise your cause.",
            "Busca el dato que NO es normal y revisa la causa.",
          ],
        ),
      ],
      languageFeatures: [CAUSE_WORDS],
    },
    transferTask: {
      prompt: b(
        "New problem: A smart lamp will not turn on, but its bulb is new and the plug is in. Its light sensor is covered by a sticker. Explain the cause and the fix.",
        "Problema nuevo: Una lámpara inteligente no se enciende, pero el foco es nuevo y está enchufada. Su sensor de luz está tapado por una calcomanía. Explica la causa y el arreglo.",
      ),
      expectedKeywords: ["sensor", "sticker", "because", "remove", "covered"],
    },
  },

  // 3. Environmental research station — interpret data, choose a solution, watch the pond change.
  {
    ...BASE,
    id: "fs35-eco-station",
    system: "simulations",
    keyLanguageUse: "Explain",
    widaStandard: "ELD-SC.4-5.Explain.Expressive",
    languageExpectation: "Explain a pattern in data and connect it to a solution.",
    title: b("Pond Research Station", "Estación de Investigación del Estanque"),
    intro: b(
      "Scientists counted frogs in Willow Pond for four weeks. Read the data table. Choose a solution, then explain what the data shows and why your solution helps. The pond will change.",
      "Los científicos contaron ranas en el estanque Willow durante cuatro semanas. Lee la tabla. Elige una solución y explica qué muestran los datos y por qué tu solución ayuda. El estanque cambiará.",
    ),
    purpose: b(
      "Explain the pattern in the pond data and choose a solution.",
      "Explica el patrón de los datos del estanque y elige una solución.",
    ),
    contentObjective: b(
      "Read a data table to find a pattern and a likely cause.",
      "Leer una tabla de datos para encontrar un patrón y una causa probable.",
    ),
    languageObjective: b(
      "Explain a pattern with data words (went down, went up, week) and because.",
      "Explicar un patrón con palabras de datos (went down, went up, week) y because.",
    ),
    sceneId: "eco-station",
    character: {
      name: "Ms. Tran",
      roleEn: "Pond Scientist",
      roleEs: "Científica del estanque",
      accent: "#2a7f56",
    },
    interaction: {
      type: "choice",
      promptEn: "Which solution fits the data?",
      promptEs: "¿Qué solución encaja con los datos?",
      chart: {
        xLabels: ["Week 1", "Week 2", "Week 3", "Week 4"],
        xLabelsEs: ["Semana 1", "Semana 2", "Semana 3", "Semana 4"],
        series: [
          { labelEn: "Frogs counted", labelEs: "Ranas contadas", values: [40, 31, 22, 14] },
          { labelEn: "Pieces of trash", labelEs: "Piezas de basura", values: [3, 9, 15, 24] },
          {
            labelEn: "Water temperature (°C)",
            labelEs: "Temperatura del agua (°C)",
            values: [20, 20, 21, 20],
          },
        ],
      },
      readouts: [
        {
          labelEn: "Station note",
          labelEs: "Nota de la estación",
          value: "Trash flows in from the street drain.",
          valueEs: "La basura entra por el desagüe de la calle.",
        },
      ],
      options: [
        {
          id: "fish",
          labelEn: "Add more fish",
          labelEs: "Agregar más peces",
          keywords: ["fish"],
          failEn:
            "More fish swam in, but the frog count kept falling and trash kept piling up by the drain.",
          failEs:
            "Llegaron más peces, pero las ranas siguieron bajando y la basura siguió juntándose junto al desagüe.",
        },
        {
          id: "trash",
          correct: true,
          labelEn: "Clean up trash and put a net on the drain",
          labelEs: "Limpiar la basura y poner una red en el desagüe",
          keywords: ["net", "clean", "pick up"],
          effectEn: "The net catches trash at the drain, so the water clears and frogs come back.",
          effectEs:
            "La red atrapa la basura en el desagüe, así que el agua se aclara y las ranas regresan.",
        },
        {
          id: "cool",
          labelEn: "Cool the water with ice",
          labelEs: "Enfriar el agua con hielo",
          keywords: ["ice", "cool"],
          failEn:
            "The ice melted. The water was already about 20°C every week, and the frogs kept disappearing.",
          failEs:
            "El hielo se derritió. El agua ya estaba a unos 20°C cada semana y las ranas siguieron desapareciendo.",
        },
      ],
    },
    vocabulary: [
      vocab(
        "pattern",
        ["trend"],
        [
          "Something that changes the same way again and again.",
          "Algo que cambia de la misma forma una y otra vez.",
        ],
        [
          "The pattern is that frogs went down every week.",
          "El patrón es que las ranas bajaron cada semana.",
        ],
        "patrón",
      ),
      vocab(
        "decrease",
        ["went down", "fewer"],
        ["To become smaller in number.", "Hacerse menor en número."],
        ["The frogs decreased from 40 to 14.", "Las ranas disminuyeron de 40 a 14."],
        "disminuir",
      ),
      vocab(
        "increase",
        ["went up", "more"],
        ["To become bigger in number.", "Hacerse mayor en número."],
        ["The trash increased from 3 to 24 pieces.", "La basura aumentó de 3 a 24 piezas."],
        "incrementar / aumentar",
      ),
    ],
    scaffolds: {
      tier1: b(
        "The data shows the frogs went ___ from ___ to ___. At the same time, the trash went ___. We should ___ because ___.",
        "Los datos muestran que las ranas ___ de ___ a ___. Al mismo tiempo, la basura ___. Debemos ___ porque ___.",
      ),
      tier2: b(
        "Include: how the frogs changed + how the trash changed (use numbers) + your solution + because.",
        "Incluye: cómo cambiaron las ranas + cómo cambió la basura (con números) + tu solución + because.",
      ),
      tier3: b(
        "Explain the pattern in the data and why your solution will help the frogs.",
        "Explica el patrón de los datos y por qué tu solución ayudará a las ranas.",
      ),
    },
    rubric: {
      contentConcepts: [
        concept(
          "frogs-trend",
          ["Frogs went down", "Las ranas bajaron"],
          ["went down", "decreas", "fewer", "dropped", "less frogs", "fewer frogs", "40 to 14"],
          [
            "The frog line on the station screen glows.",
            "La línea de ranas brilla en la pantalla.",
          ],
          ["Yes, the frogs are disappearing.", "Sí, las ranas están desapareciendo."],
          [
            "Ms. Tran asks: What happened to the number of frogs?",
            "La Sra. Tran pregunta: ¿Qué pasó con el número de ranas?",
          ],
          [
            "Read the Frogs row from Week 1 to Week 4.",
            "Lee la fila de ranas de la semana 1 a la 4.",
          ],
        ),
        concept(
          "trash-trend",
          ["Trash went up", "La basura subió"],
          ["trash", "garbage", "litter", "plastic"],
          [
            "The trash line glows next to the frog line.",
            "La línea de basura brilla junto a la de ranas.",
          ],
          ["You found the second pattern.", "Encontraste el segundo patrón."],
          [
            "Ms. Tran asks: What else changed while the frogs went down?",
            "La Sra. Tran pregunta: ¿Qué más cambió mientras bajaban las ranas?",
          ],
          [
            "Compare the other rows. Which one changed a lot?",
            "Compara las otras filas. ¿Cuál cambió mucho?",
          ],
        ),
        concept(
          "solution",
          ["A solution that fits", "Una solución que encaja"],
          ["net", "clean", "pick up", "remove", "stop the trash"],
          [
            "Volunteers and a drain net appear at the pond.",
            "Aparecen voluntarios y una red en el desagüe.",
          ],
          ["That solution matches the data.", "Esa solución coincide con los datos."],
          [
            "Ms. Tran asks: What should we do, and why does it fit the data?",
            "La Sra. Tran pregunta: ¿Qué debemos hacer y por qué encaja con los datos?",
          ],
          [
            "Choose the solution that changes the row that went up.",
            "Elige la solución que cambia la fila que subió.",
          ],
        ),
      ],
      misconceptions: [
        misconception(
          "hot-water",
          ["Blaming water temperature", "Culpar a la temperatura del agua"],
          ["water got hotter", "too hot", "temperature went up", "water is hot"],
          [
            "The water stayed about 20°C every week, so temperature did not change much.",
            "El agua se mantuvo en unos 20°C cada semana, así que la temperatura casi no cambió.",
          ],
          [
            "Find the row that changed the most and revise your explanation.",
            "Busca la fila que más cambió y revisa tu explicación.",
          ],
        ),
      ],
      languageFeatures: [
        feature(
          "data",
          [
            "Data words (the data shows, week, from ... to)",
            "Palabras de datos (the data shows, week, from ... to)",
          ],
          ["data", "table", "week", "shows", "from"],
          [
            "Point to the data: The data shows ... from Week 1 to Week 4.",
            "Señala los datos: The data shows ... from Week 1 to Week 4.",
          ],
        ),
        CAUSE_WORDS,
      ],
    },
    transferTask: {
      prompt: b(
        "New data: A school garden had 30 bees in May and 8 bees in June. The garden got new bug spray in June. Explain the pattern and one solution.",
        "Datos nuevos: Un jardín escolar tenía 30 abejas en mayo y 8 en junio. En junio usaron un insecticida nuevo. Explica el patrón y una solución.",
      ),
      expectedKeywords: ["bees", "spray", "went down", "because", "stop"],
    },
  },

  // 4. Community marketplace — compare two choices and argue with evidence.
  {
    ...BASE,
    id: "fc35-market",
    system: "council",
    keyLanguageUse: "Argue",
    widaStandard: "ELD-MA.4-5.Argue.Expressive",
    languageExpectation: "State an opinion and support it with a reason and evidence.",
    title: b("Community Market Stall", "Puesto del Mercado Comunitario"),
    intro: b(
      "Your class has one stall at the Saturday market. Should you sell water bottles or veggie snack cups? Read the evidence cards. Choose, then argue with evidence. The evidence lands on the balance.",
      "Tu clase tiene un puesto en el mercado del sábado. ¿Deben vender botellas de agua o vasitos de verduras? Lee las tarjetas de evidencia. Elige y argumenta con evidencia. La evidencia cae en la balanza.",
    ),
    purpose: b(
      "Argue which item your stall should sell, using evidence.",
      "Argumenta qué debe vender tu puesto usando evidencia.",
    ),
    contentObjective: b(
      "Compare two options using facts and numbers.",
      "Comparar dos opciones usando datos y números.",
    ),
    languageObjective: b(
      "Argue with should + because + a fact from the evidence.",
      "Argumentar con should + because + un dato de la evidencia.",
    ),
    sceneId: "market",
    character: {
      name: "Mr. Reyes",
      roleEn: "Market Manager",
      roleEs: "Gerente del mercado",
      accent: "#c85a38",
    },
    interaction: {
      type: "evidence",
      minSupport: 1,
      claims: [
        {
          id: "bottles",
          labelEn: "Sell water bottles",
          labelEs: "Vender botellas de agua",
          keywords: ["bottle"],
        },
        {
          id: "snacks",
          labelEn: "Sell veggie snack cups",
          labelEs: "Vender vasitos de verduras",
          keywords: ["snack", "veggie"],
        },
      ],
      evidence: [
        {
          id: "thirsty",
          supports: ["bottles"],
          labelEn: "Hot Saturdays",
          labelEs: "Sábados calurosos",
          detailEn: "28 of 40 shoppers said they forgot water on hot days.",
          detailEs: "28 de 40 compradores dijeron que olvidaron el agua en días calurosos.",
          keywords: ["forgot", "thirsty", "hot day", "28"],
        },
        {
          id: "plastic",
          supports: ["bottles"],
          labelEn: "Less plastic",
          labelEs: "Menos plástico",
          detailEn: "One refillable bottle replaces about 100 plastic cups.",
          detailEs: "Una botella recargable reemplaza unos 100 vasos de plástico.",
          keywords: ["plastic", "100", "refill", "waste"],
        },
        {
          id: "soldout",
          supports: ["snacks"],
          labelEn: "Last year's sales",
          labelEs: "Ventas del año pasado",
          detailEn: "Snack cups sold out in 1 hour last year.",
          detailEs: "Los vasitos se agotaron en 1 hora el año pasado.",
          keywords: ["sold out", "last year", "1 hour", "one hour"],
        },
        {
          id: "cheap",
          supports: ["snacks"],
          labelEn: "Low cost",
          labelEs: "Bajo costo",
          detailEn: "Each snack cup costs only $1 to make.",
          detailEs: "Cada vasito cuesta solo $1 de preparar.",
          keywords: ["cheap", "costs only", "1 dollar", "one dollar", "only 1"],
        },
        {
          id: "fridge",
          supports: ["bottles"],
          labelEn: "No fridge",
          labelEs: "Sin refrigerador",
          detailEn: "The stall has no fridge, and cut veggies wilt by noon in the heat.",
          detailEs:
            "El puesto no tiene refrigerador y las verduras cortadas se marchitan al mediodía con el calor.",
          keywords: ["fridge", "wilt", "spoil", "noon"],
        },
      ],
    },
    vocabulary: [
      vocab(
        "evidence",
        ["fact"],
        ["Facts that show your idea is true.", "Datos que muestran que tu idea es verdad."],
        [
          "My evidence is that 28 of 40 shoppers forgot water.",
          "Mi evidencia es que 28 de 40 compradores olvidaron el agua.",
        ],
        "evidencia",
      ),
      vocab(
        "compare",
        ["better than"],
        [
          "To look at how two things are the same and different.",
          "Mirar en qué se parecen y se diferencian dos cosas.",
        ],
        [
          "Compare the two choices before you decide.",
          "Compara las dos opciones antes de decidir.",
        ],
        "comparar",
      ),
      vocab(
        "customer",
        ["shopper", "shoppers"],
        ["A person who buys something.", "Una persona que compra algo."],
        [
          "Customers want cold water on hot days.",
          "Los clientes quieren agua fría en días calurosos.",
        ],
        "cliente",
      ),
    ],
    scaffolds: {
      tier1: b(
        "Our stall should sell ___ because ___. The evidence shows ___.",
        "Nuestro puesto debe vender ___ porque ___. La evidencia muestra ___.",
      ),
      tier2: b(
        "Include: your choice (should) + a reason (because) + one fact with a number from a card.",
        "Incluye: tu elección (should) + una razón (because) + un dato con número de una tarjeta.",
      ),
      tier3: b(
        "Argue for one choice and support it with evidence from the cards.",
        "Argumenta a favor de una opción y apóyala con evidencia de las tarjetas.",
      ),
    },
    rubric: {
      contentConcepts: evidenceConcepts(
        ["bottle", "snack", "veggie"],
        [
          "forgot",
          "thirsty",
          "hot day",
          "plastic",
          "refill",
          "waste",
          "sold out",
          "last year",
          "cheap",
          "costs only",
          "fridge",
          "wilt",
          "spoil",
        ],
        ["28", "40", "100", "1 hour", "one hour", "1 dollar", "one dollar", "noon"],
      ),
      misconceptions: [],
      languageFeatures: [ARGUE_WORDS],
    },
    transferTask: {
      prompt: b(
        "New choice: The class can buy one thing for recess: a jump rope set or a soccer ball. 20 students like soccer, and 12 like jump rope. Argue for one with evidence.",
        "Nueva elección: La clase puede comprar una cosa para el recreo: cuerdas para saltar o un balón. A 20 estudiantes les gusta el fútbol y a 12 saltar la cuerda. Argumenta con evidencia.",
      ),
      expectedKeywords: ["should", "because", "20", "12", "students"],
    },
  },

  // 5. International communication center — narrate a sequence; the process plays in the student's order.
  {
    ...BASE,
    id: "fs35-comms-center",
    system: "simulations",
    keyLanguageUse: "Narrate",
    widaStandard: "ELD-SC.4-5.Narrate.Expressive",
    languageExpectation: "Narrate a sequence of events in order using time and sequence words.",
    title: b("Global Message Center", "Centro Mundial de Mensajes"),
    intro: b(
      "Amara in Baltimore sends a voice message to her cousin Tobi in Lagos. Tell the story of how her voice travels, step by step. The message center plays the steps in the order you write them.",
      "Amara, en Baltimore, envía un mensaje de voz a su primo Tobi en Lagos. Cuenta cómo viaja su voz, paso a paso. El centro de mensajes reproduce los pasos en el orden que los escribas.",
    ),
    purpose: b(
      "Narrate how a voice message travels across the world, in order.",
      "Narra cómo viaja un mensaje de voz por el mundo, en orden.",
    ),
    contentObjective: b(
      "Describe the steps that carry a voice message from one phone to another.",
      "Describir los pasos que llevan un mensaje de voz de un teléfono a otro.",
    ),
    languageObjective: b(
      "Narrate events in order with first, next, then, and finally.",
      "Narrar hechos en orden con first, next, then y finally.",
    ),
    sceneId: "comms-center",
    character: {
      name: "Tobi",
      roleEn: "Cousin in Lagos",
      roleEs: "Primo en Lagos",
      accent: "#0d7a74",
    },
    hotspots: [
      {
        id: "mic",
        labelEn: "Microphone",
        labelEs: "Micrófono",
        clueEn: "The microphone turns Amara's voice into a digital signal.",
        clueEs: "El micrófono convierte la voz de Amara en una señal digital.",
      },
      {
        id: "sat",
        labelEn: "Satellite",
        labelEs: "Satélite",
        clueEn: "The signal goes up to a satellite, which sends it down near Lagos.",
        clueEs: "La señal sube a un satélite, que la envía cerca de Lagos.",
      },
    ],
    interaction: { type: "sequence", order: ["record", "signal", "satellite", "speaker"] },
    vocabulary: [
      vocab(
        "signal",
        ["digital signal"],
        [
          "A message sent as electric or radio waves.",
          "Un mensaje enviado como ondas eléctricas o de radio.",
        ],
        ["The voice becomes a digital signal.", "La voz se convierte en una señal digital."],
        "señal",
      ),
      vocab(
        "satellite",
        ["space"],
        [
          "A machine in space that sends signals around Earth.",
          "Una máquina en el espacio que envía señales alrededor de la Tierra.",
        ],
        ["Next, the signal goes up to a satellite.", "Luego, la señal sube a un satélite."],
        "satélite",
      ),
      vocab(
        "speaker",
        ["plays"],
        ["The part of a phone that makes sound.", "La parte del teléfono que hace sonido."],
        [
          "Finally, Tobi's speaker plays the message.",
          "Finalmente, el altavoz de Tobi reproduce el mensaje.",
        ],
        "altavoz",
      ),
    ],
    scaffolds: {
      tier1: b(
        "First, Amara speaks into the ___. Next, her voice becomes a ___. Then the signal goes up to a ___. Finally, Tobi's ___ plays her voice.",
        "Primero, Amara habla al ___. Luego, su voz se convierte en ___. Después, la señal sube a ___. Finalmente, ___ de Tobi reproduce su voz.",
      ),
      tier2: b(
        "Four steps, in order: the microphone → the signal → the satellite → the speaker. Use First, Next, Then, Finally.",
        "Cuatro pasos, en orden: micrófono → señal → satélite → altavoz. Usa First, Next, Then, Finally.",
      ),
      tier3: b(
        "Narrate the journey of Amara's voice message from Baltimore to Lagos.",
        "Narra el viaje del mensaje de voz de Amara desde Baltimore hasta Lagos.",
      ),
    },
    rubric: {
      contentConcepts: [
        concept(
          "record",
          ["Amara records her voice", "Amara graba su voz"],
          ["microphone", "mic", "records", "speaks", "talks into"],
          [
            "Station 1 lights up: the microphone hears Amara.",
            "Se enciende la estación 1: el micrófono oye a Amara.",
          ],
          ["The story starts with Amara's voice.", "La historia empieza con la voz de Amara."],
          ["Tobi asks: How does the message begin?", "Tobi pregunta: ¿Cómo empieza el mensaje?"],
          ["Start with what Amara does.", "Empieza con lo que hace Amara."],
        ),
        concept(
          "signal",
          ["The voice becomes a signal", "La voz se convierte en señal"],
          ["signal", "digital", "code", "data"],
          [
            "Station 2 lights up: sound turns into a signal.",
            "Se enciende la estación 2: el sonido se vuelve señal.",
          ],
          ["A signal can travel far!", "¡Una señal puede viajar lejos!"],
          [
            "Tobi asks: What does her voice turn into so it can travel?",
            "Tobi pregunta: ¿En qué se convierte su voz para poder viajar?",
          ],
          ["Tap the Microphone clue.", "Toca la pista del micrófono."],
        ),
        concept(
          "satellite",
          ["The signal goes through space", "La señal pasa por el espacio"],
          ["satellite", "space", "tower", "antenna"],
          [
            "Station 3 lights up: the satellite beams the signal down.",
            "Se enciende la estación 3: el satélite envía la señal hacia abajo.",
          ],
          ["Across the ocean in seconds!", "¡Cruza el océano en segundos!"],
          [
            "Tobi asks: How does the signal cross the ocean?",
            "Tobi pregunta: ¿Cómo cruza la señal el océano?",
          ],
          ["Tap the Satellite clue.", "Toca la pista del satélite."],
        ),
        concept(
          "speaker",
          ["Tobi hears the message", "Tobi oye el mensaje"],
          ["speaker", "tobi hears", "plays", "hears her"],
          [
            "Station 4 lights up: Tobi's speaker plays Amara's voice.",
            "Se enciende la estación 4: el altavoz de Tobi reproduce la voz de Amara.",
          ],
          ["I can hear my cousin!", "¡Puedo oír a mi prima!"],
          ["Tobi asks: How does the story end?", "Tobi pregunta: ¿Cómo termina la historia?"],
          [
            "Finish with what happens on Tobi's phone.",
            "Termina con lo que pasa en el teléfono de Tobi.",
          ],
        ),
      ],
      misconceptions: [
        misconception(
          "shout",
          ["Sound travels the whole way", "El sonido viaja todo el camino"],
          ["voice flies", "sound travels all the way", "shouts across"],
          [
            "Sound cannot travel across an ocean. The voice has to change into a signal first.",
            "El sonido no puede cruzar un océano. La voz primero tiene que convertirse en señal.",
          ],
          [
            "What does the microphone change her voice into? Revise that step.",
            "¿En qué convierte el micrófono su voz? Revisa ese paso.",
          ],
        ),
      ],
      languageFeatures: [SEQUENCE_WORDS],
    },
    transferTask: {
      prompt: b(
        "New story: Narrate how a letter gets from your home to a friend in another city. Use at least three steps in order.",
        "Historia nueva: Narra cómo llega una carta de tu casa a un amigo en otra ciudad. Usa al menos tres pasos en orden.",
      ),
      expectedKeywords: ["first", "next", "then", "finally", "mail", "letter"],
    },
  },
];
