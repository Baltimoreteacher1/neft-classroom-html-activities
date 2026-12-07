// Future Language Lab — Grades 6–8 world-simulation missions (part 1 of 2). Same five world models as 3–5, with
// evidence-based, multistep tasks: closures and constraints, more readouts, counterevidence, longer processes.

import {
  b,
  CAUSE_WORDS,
  concept,
  feature,
  misconception,
  PROVENANCE,
  REBUTTAL_MARKERS,
  SEQUENCE_WORDS,
  vocab,
} from "./mission-kit.js";

const BASE = {
  version: "1.0.0",
  gradeBand: "6-8",
  widaCluster: "Grades 6–8",
  provenance: PROVENANCE,
};

export const ARGUE_68 = feature(
  "argue68",
  [
    "Argument moves (claim, evidence, counterclaim)",
    "Movimientos de argumento (postura, evidencia, contraargumento)",
  ],
  ["should", "the evidence", "according to", "this shows", "however", "although", "therefore"],
  [
    "Name the opposing evidence, then answer it: 'Although ..., ...' or 'However, ...'.",
    "Nombra la evidencia contraria y respóndela: 'Although ..., ...' o 'However, ...'.",
  ],
);

/** Claim / two pieces of evidence / counterclaim concepts for the 6–8 Argue missions. */
export const argue68Concepts = (claimWords, evidenceWords) => [
  concept(
    "claim",
    ["A precise claim", "Una postura precisa"],
    claimWords,
    ["Your claim appears on the council screen.", "Tu postura aparece en la pantalla del consejo."],
    ["I understand your position.", "Entiendo tu posición."],
    [
      "Which option do you defend? State it as a claim.",
      "¿Qué opción defiendes? Exprésala como postura.",
    ],
    ["Begin: The council should ... because ...", "Empieza: The council should ... because ..."],
  ),
  concept(
    "evidence",
    ["Evidence from the files", "Evidencia de los archivos"],
    evidenceWords,
    [
      "Your evidence lands on your side of the balance.",
      "Tu evidencia cae en tu lado de la balanza.",
    ],
    ["Those numbers are persuasive.", "Esos números convencen."],
    [
      "Which data from the evidence files supports your claim? Cite it.",
      "¿Qué datos de los archivos apoyan tu postura? Cítalos.",
    ],
    ["Quote a number and explain what it shows.", "Cita un número y explica qué muestra."],
  ),
  concept(
    "counter",
    ["Answer the other side", "Responder al otro lado"],
    REBUTTAL_MARKERS,
    [
      "The competing evidence is answered and loses weight.",
      "La evidencia contraria recibe respuesta y pierde peso.",
    ],
    [
      "You took the other side seriously. That convinces me.",
      "Tomaste en serio al otro lado. Eso me convence.",
    ],
    [
      "Competing evidence is on the screen. How do you answer it?",
      "Hay evidencia contraria en la pantalla. ¿Cómo la respondes?",
    ],
    [
      "Use 'Although ...' or 'However, ...' with one card from the other side.",
      "Usa 'Although ...' o 'However, ...' con una tarjeta del otro lado.",
    ],
  ),
];

export const MISSIONS_SIM_68 = [
  // 1. Future transportation hub — multistep route with a closure and an access constraint.
  {
    ...BASE,
    id: "fw68-transit-hub",
    system: "worlds",
    keyLanguageUse: "Inform",
    widaStandard: "ELD-SI.6-8.Inform.Expressive",
    languageExpectation:
      "Inform with precise, sequenced procedural language that accounts for constraints.",
    title: b("Maglev Interchange", "Intercambiador del Tren Maglev"),
    intro: b(
      "Dev uses a wheelchair and must catch the maglev at Platform 3 in eight minutes. Tunnel B is closed for repairs, and only some routes are step-free. Write precise directions. Dev's route follows your words exactly.",
      "Dev usa silla de ruedas y debe tomar el tren maglev en el Andén 3 en ocho minutos. El Túnel B está cerrado por reparaciones y solo algunas rutas no tienen escalones. Escribe indicaciones precisas. La ruta de Dev sigue tus palabras exactamente.",
    ),
    purpose: b(
      "Give precise, step-free directions to Platform 3 that avoid the closure.",
      "Da indicaciones precisas y sin escalones al Andén 3 que eviten la zona cerrada.",
    ),
    contentObjective: b(
      "Plan an accessible route through a network, accounting for a closure.",
      "Planear una ruta accesible en una red, considerando un cierre.",
    ),
    languageObjective: b(
      "Inform with sequence markers, spatial prepositions (across, past, toward), and a reason for the detour.",
      "Informar con marcadores de secuencia, preposiciones de lugar (across, past, toward) y una razón para el desvío.",
    ),
    sceneId: "transit-hub",
    character: { name: "Dev", roleEn: "Commuter", roleEs: "Pasajero", accent: "#0d7a74" },
    hotspots: [
      {
        id: "tunnel",
        labelEn: "Tunnel B notice",
        labelEs: "Aviso del Túnel B",
        clueEn: "CLOSED for repairs until Friday. Use another route.",
        clueEs: "CERRADO por reparaciones hasta el viernes. Usa otra ruta.",
      },
      {
        id: "access",
        labelEn: "Access map",
        labelEs: "Mapa de accesibilidad",
        clueEn:
          "Step-free: the skybridge, the north concourse, and Elevator C. The east stairs have no ramp.",
        clueEs:
          "Sin escalones: el puente aéreo, el vestíbulo norte y el Elevador C. Las escaleras del este no tienen rampa.",
      },
    ],
    interaction: {
      type: "route",
      traveler: b("Dev", "Dev"),
      start: "gate",
      goal: "platform3",
      closed: ["tunnel", "stairs"],
      nodes: [
        { id: "gate", labelEn: "Main gate", labelEs: "Entrada principal", x: 60, y: 290 },
        {
          id: "security",
          labelEn: "Security",
          labelEs: "Seguridad",
          x: 190,
          y: 290,
          keywords: ["security", "scanner"],
        },
        {
          id: "tunnel",
          labelEn: "Tunnel B (closed)",
          labelEs: "Túnel B (cerrado)",
          x: 380,
          y: 310,
          keywords: ["tunnel"],
          closedEn: "Tunnel B is closed for repairs today.",
          closedEs: "el Túnel B está cerrado por reparaciones hoy.",
        },
        {
          id: "skybridge",
          labelEn: "Skybridge",
          labelEs: "Puente aéreo",
          x: 270,
          y: 150,
          keywords: ["skybridge", "bridge"],
        },
        {
          id: "concourse",
          labelEn: "North concourse",
          labelEs: "Vestíbulo norte",
          x: 420,
          y: 130,
          keywords: ["concourse"],
        },
        {
          id: "stairs",
          labelEn: "East stairs",
          labelEs: "Escaleras del este",
          x: 540,
          y: 250,
          keywords: ["stairs", "staircase"],
        closedEn: "the east stairs have no ramp for a wheelchair.", closedEs: "las escaleras del este no tienen rampa para una silla de ruedas." },
        {
          id: "elevatorC",
          labelEn: "Elevator C",
          labelEs: "Elevador C",
          x: 540,
          y: 120,
          keywords: ["elevator"],
        },
        {
          id: "platform3",
          labelEn: "Platform 3",
          labelEs: "Andén 3",
          x: 620,
          y: 190,
          keywords: ["platform", "maglev"],
        },
      ],
      edges: [
        ["gate", "security"],
        ["security", "tunnel"],
        ["tunnel", "platform3"],
        ["security", "skybridge"],
        ["skybridge", "concourse"],
        ["concourse", "elevatorC"],
        ["concourse", "stairs"],
        ["elevatorC", "platform3"],
        ["stairs", "platform3"],
      ],
    },
    vocabulary: [
      vocab(
        "detour",
        ["instead", "avoid"],
        [
          "A different route used when the usual way is blocked.",
          "Una ruta distinta que se usa cuando el camino normal está bloqueado.",
        ],
        [
          "Take a detour across the skybridge because Tunnel B is closed.",
          "Toma un desvío por el puente aéreo porque el Túnel B está cerrado.",
        ],
        "desvío",
      ),
      vocab(
        "accessible",
        ["step-free"],
        [
          "Usable by everyone, including people who use wheelchairs.",
          "Que todos pueden usar, incluidas las personas en silla de ruedas.",
        ],
        [
          "Elevator C is the accessible way down to the platform.",
          "El Elevador C es la forma accesible de bajar al andén.",
        ],
        "accesible",
      ),
      vocab(
        "concourse",
        ["hall"],
        [
          "A large open hall where people walk in a station.",
          "Un gran pasillo abierto por donde camina la gente en una estación.",
        ],
        [
          "Continue through the north concourse toward Elevator C.",
          "Sigue por el vestíbulo norte hacia el Elevador C.",
        ],
        "vestíbulo",
      ),
    ],
    scaffolds: {
      tier1: b(
        "First, pass through ___. Because Tunnel B is ___, take the ___ instead. Next, continue across the ___ toward ___. Finally, ride ___ to Platform 3.",
        "Primero, pasa por ___. Como el Túnel B está ___, toma ___. Luego, sigue por ___ hacia ___. Finalmente, usa ___ hasta el Andén 3.",
      ),
      tier2: b(
        "Name each checkpoint in order, explain the detour (because), and keep the route step-free.",
        "Nombra cada punto en orden, explica el desvío (because) y mantén la ruta sin escalones.",
      ),
      tier3: b(
        "Write precise, step-free directions to Platform 3 that explain how Dev avoids the closure.",
        "Escribe indicaciones precisas y sin escalones al Andén 3 que expliquen cómo Dev evita el cierre.",
      ),
    },
    rubric: {
      contentConcepts: [
        concept(
          "detour",
          ["Detour around the closure", "Desvío alrededor del cierre"],
          ["skybridge", "bridge", "detour", "instead", "avoid"],
          [
            "The route bends away from Tunnel B onto the skybridge.",
            "La ruta se aleja del Túnel B hacia el puente aéreo.",
          ],
          [
            "Good. I would have been stuck at the tunnel.",
            "Bien. Me habría quedado atrapado en el túnel.",
          ],
          [
            "Dev asks: Tunnel B is closed. Which way do I go instead, and why?",
            "Dev pregunta: El Túnel B está cerrado. ¿Por dónde voy y por qué?",
          ],
          [
            "Read the Tunnel B notice, then trace a route around it.",
            "Lee el aviso del Túnel B y traza una ruta que lo rodee.",
          ],
        ),
        concept(
          "checkpoints",
          ["Checkpoints in order", "Puntos de control en orden"],
          ["security", "concourse"],
          [
            "Each checkpoint you name lights up on the route.",
            "Cada punto que nombras se enciende en la ruta.",
          ],
          ["I know exactly where I am.", "Sé exactamente dónde estoy."],
          [
            "Dev asks: Which checkpoints do I pass between the gate and the elevator?",
            "Dev pregunta: ¿Por qué puntos paso entre la entrada y el elevador?",
          ],
          [
            "Name every checkpoint in order. Do not skip one.",
            "Nombra cada punto en orden. No te saltes ninguno.",
          ],
        ),
        concept(
          "access",
          ["Step-free access", "Acceso sin escalones"],
          ["elevator", "step-free", "ramp", "accessible"],
          ["Elevator C opens for Dev's wheelchair.", "El Elevador C se abre para la silla de Dev."],
          [
            "Thanks for keeping the whole route accessible.",
            "Gracias por mantener toda la ruta accesible.",
          ],
          [
            "Dev asks: How do I get down to the platform without stairs?",
            "Dev pregunta: ¿Cómo bajo al andén sin escaleras?",
          ],
          ["Check the Access map clue.", "Revisa la pista del mapa de accesibilidad."],
        ),
        concept(
          "destination",
          ["Platform 3", "Andén 3"],
          ["platform", "maglev"],
          [
            "The maglev doors open at Platform 3.",
            "Las puertas del maglev se abren en el Andén 3.",
          ],
          ["Made it with time to spare!", "¡Llegué con tiempo de sobra!"],
          [
            "Dev asks: Where do your directions end?",
            "Dev pregunta: ¿Dónde terminan tus indicaciones?",
          ],
          ["End at the platform Dev needs.", "Termina en el andén que necesita Dev."],
        ),
      ],
      misconceptions: [
        misconception(
          "stairs68",
          ["Route uses stairs", "La ruta usa escaleras"],
          ["take the stairs", "use the stairs", "down the stairs", "up the stairs", "escalator"],
          [
            "The east stairs have no ramp, so Dev's wheelchair cannot use them.",
            "Las escaleras del este no tienen rampa, así que la silla de Dev no puede usarlas.",
          ],
          [
            "Check the Access map and choose a step-free way down.",
            "Revisa el mapa de accesibilidad y elige una forma sin escalones.",
          ],
        ),
      ],
      languageFeatures: [
        SEQUENCE_WORDS,
        feature(
          "spatial",
          [
            "Precise spatial language (across, past, toward)",
            "Lenguaje espacial preciso (across, past, toward)",
          ],
          ["across", "past", "toward", "through", "until", "on your left", "on your right"],
          [
            "Add a precise spatial word: across the skybridge, toward Elevator C.",
            "Agrega una palabra espacial precisa: across the skybridge, toward Elevator C.",
          ],
        ),
        CAUSE_WORDS,
      ],
    },
    transferTask: {
      prompt: b(
        "New route: The school's main hallway is blocked by a spill. Write step-free directions from the gym to the nurse's office using a detour, with a reason.",
        "Ruta nueva: El pasillo principal está bloqueado por un derrame. Escribe indicaciones sin escalones del gimnasio a la enfermería con un desvío y una razón.",
      ),
      expectedKeywords: ["detour", "instead", "because", "past", "toward", "elevator"],
    },
  },

  // 2. Robotics laboratory — diagnose from multiple readouts; the robot runs the chosen repair.
  {
    ...BASE,
    id: "fs68-robot-lab",
    system: "simulations",
    keyLanguageUse: "Explain",
    widaStandard: "ELD-SC.6-8.Explain.Expressive",
    languageExpectation:
      "Construct a causal explanation that links multiple pieces of evidence to a mechanism.",
    title: b("Assembly Robot Diagnostics", "Diagnóstico del Robot de Ensamblaje"),
    intro: b(
      "ARC-7, a factory robot arm, shuts itself down after about ten minutes of work. Study the diagnostic log. Select the cause, then explain the mechanism with evidence. ARC-7 will run the repair you choose.",
      "ARC-7, un brazo robótico de fábrica, se apaga solo después de unos diez minutos de trabajo. Estudia el registro de diagnóstico. Elige la causa y explica el mecanismo con evidencia. ARC-7 hará la reparación que elijas.",
    ),
    purpose: b(
      "Explain the cause of ARC-7's shutdowns, with evidence and a mechanism.",
      "Explica la causa de los apagados de ARC-7 con evidencia y un mecanismo.",
    ),
    contentObjective: b(
      "Use multiple data sources to identify a cause and explain how it produces the effect.",
      "Usar varias fuentes de datos para identificar una causa y explicar cómo produce el efecto.",
    ),
    languageObjective: b(
      "Explain a causal chain with connectors (because, as a result, which causes) and cited data.",
      "Explicar una cadena causal con conectores (because, as a result, which causes) y datos citados.",
    ),
    sceneId: "robot-lab",
    character: {
      name: "Engineer Petrov",
      roleEn: "Robotics Engineer",
      roleEs: "Ingeniero de robótica",
      accent: "#15324a",
    },
    interaction: {
      type: "choice",
      promptEn: "What is causing the shutdowns?",
      promptEs: "¿Qué causa los apagados?",
      chart: {
        xLabels: ["0 min", "2", "4", "6", "8", "10"],
        xLabelsEs: ["0 min", "2", "4", "6", "8", "10"],
        series: [
          {
            labelEn: "Motor temperature (°C)",
            labelEs: "Temperatura del motor (°C)",
            values: [40, 48, 57, 65, 72, 78],
          },
        ],
      },
      readouts: [
        {
          labelEn: "Cooling fan",
          labelEs: "Ventilador",
          value: "0 RPM (error FAN_STALL)",
          valueEs: "0 RPM (error FAN_STALL)",
        },
        {
          labelEn: "Current draw",
          labelEs: "Consumo de corriente",
          value: "2.1 A (normal)",
          valueEs: "2,1 A (normal)",
        },
        {
          labelEn: "Safety cutoff",
          labelEs: "Corte de seguridad",
          value: "Shuts down at 78°C",
          valueEs: "Se apaga a 78°C",
        },
        {
          labelEn: "Last software update",
          labelEs: "Última actualización",
          value: "6 months ago, no errors",
          valueEs: "Hace 6 meses, sin errores",
        },
      ],
      options: [
        {
          id: "motor",
          labelEn: "The motor is worn out",
          labelEs: "El motor está gastado",
          keywords: ["motor is worn", "new motor", "replace the motor"],
          failEn:
            "ARC-7 got a new motor, but it reached 78°C again after ten minutes, and the fan still reads 0 RPM.",
          failEs:
            "ARC-7 recibió un motor nuevo, pero volvió a llegar a 78°C a los diez minutos, y el ventilador sigue en 0 RPM.",
        },
        {
          id: "fan",
          correct: true,
          labelEn: "The cooling fan has stalled",
          labelEs: "El ventilador se detuvo",
          keywords: ["fan", "cooling"],
          effectEn:
            "The cleared fan spins again and moves heat away, so the motor levels off below the cutoff.",
          effectEs:
            "El ventilador limpio gira otra vez y saca el calor, así que el motor se estabiliza bajo el límite.",
        },
        {
          id: "software",
          labelEn: "The software has a bug",
          labelEs: "El software tiene un error",
          keywords: ["software", "update", "bug"],
          failEn:
            "ARC-7 reinstalled its software. Ten minutes later the temperature hit 78°C and it shut down again.",
          failEs:
            "ARC-7 reinstaló su software. Diez minutos después la temperatura llegó a 78°C y se apagó otra vez.",
        },
        {
          id: "load",
          labelEn: "The loads are too heavy",
          labelEs: "Las cargas son muy pesadas",
          keywords: ["heavy", "load", "lighter"],
          failEn:
            "With lighter loads, ARC-7 took 14 minutes instead of 10, but it still overheated. The current was already normal at 2.1 A.",
          failEs:
            "Con cargas más ligeras, ARC-7 tardó 14 minutos en lugar de 10, pero igual se sobrecalentó. La corriente ya era normal: 2,1 A.",
        },
      ],
    },
    vocabulary: [
      vocab(
        "mechanism",
        ["how it works"],
        [
          "The step-by-step way a cause produces an effect.",
          "La forma paso a paso en que una causa produce un efecto.",
        ],
        [
          "The mechanism is that heat builds up when nothing removes it.",
          "El mecanismo es que el calor se acumula cuando nada lo saca.",
        ],
        "mecanismo",
      ),
      vocab(
        "overheat",
        ["overheats", "temperature"],
        ["To become hotter than is safe.", "Calentarse más de lo seguro."],
        [
          "The motor overheats and reaches the 78°C cutoff.",
          "El motor se sobrecalienta y llega al límite de 78°C.",
        ],
        "sobrecalentarse",
      ),
      vocab(
        "dissipate",
        ["remove heat", "airflow"],
        [
          "To spread out and go away, like heat moving into the air.",
          "Dispersarse y desaparecer, como el calor que pasa al aire.",
        ],
        ["The fan helps heat dissipate.", "El ventilador ayuda a que el calor se disipe."],
        "disipar",
      ),
    ],
    scaffolds: {
      tier1: b(
        "ARC-7 shuts down because the ___ is not ___. The log shows the fan at ___ while the temperature rises from ___ to ___. As a result, heat ___, which causes ___.",
        "ARC-7 se apaga porque ___ no ___. El registro muestra el ventilador en ___ mientras la temperatura sube de ___ a ___. Como resultado, el calor ___, lo que causa ___.",
      ),
      tier2: b(
        "Cause + two pieces of data (temperature trend, fan reading) + the mechanism (why heat builds) + the fix.",
        "Causa + dos datos (tendencia de temperatura, lectura del ventilador) + el mecanismo (por qué se acumula el calor) + el arreglo.",
      ),
      tier3: b(
        "Explain what causes the shutdowns, cite the data, and describe the mechanism.",
        "Explica qué causa los apagados, cita los datos y describe el mecanismo.",
      ),
    },
    rubric: {
      contentConcepts: [
        concept(
          "data",
          ["Temperature data", "Datos de temperatura"],
          ["78", "temperature", "overheat", "degrees", "40 to 78", "rises"],
          [
            "The temperature graph highlights the climb to 78°C.",
            "La gráfica resalta la subida hasta 78°C.",
          ],
          [
            "Right, the numbers climb every two minutes.",
            "Correcto, los números suben cada dos minutos.",
          ],
          [
            "Petrov asks: What does the temperature data show?",
            "Petrov pregunta: ¿Qué muestran los datos de temperatura?",
          ],
          [
            "Describe the temperature trend with numbers.",
            "Describe la tendencia de la temperatura con números.",
          ],
        ),
        concept(
          "cause68",
          ["The stalled fan", "El ventilador detenido"],
          ["fan", "rpm", "fan_stall", "stall", "cooling"],
          [
            "The stalled fan blinks on the robot's back panel.",
            "El ventilador detenido parpadea en el panel trasero.",
          ],
          ["The fan reading is the key clue.", "La lectura del ventilador es la pista clave."],
          [
            "Petrov asks: Which reading explains why the heat is not controlled?",
            "Petrov pregunta: ¿Qué lectura explica por qué no se controla el calor?",
          ],
          [
            "Compare the four readouts. Which one is not normal?",
            "Compara las cuatro lecturas. ¿Cuál no es normal?",
          ],
        ),
        concept(
          "mechanism",
          ["The mechanism", "El mecanismo"],
          [
            "builds up",
            "trapped",
            "cannot escape",
            "removes heat",
            "airflow",
            "dissipat",
            "heat stays",
          ],
          [
            "Heat arrows appear and show where the heat is trapped.",
            "Aparecen flechas de calor que muestran dónde queda atrapado.",
          ],
          ["Now I see the whole chain.", "Ahora veo toda la cadena."],
          [
            "Petrov asks: How does a stopped fan lead to a shutdown? Explain the chain.",
            "Petrov pregunta: ¿Cómo lleva un ventilador detenido a un apagado? Explica la cadena.",
          ],
          [
            "Explain what happens to the heat when no air moves.",
            "Explica qué pasa con el calor cuando no se mueve el aire.",
          ],
        ),
      ],
      misconceptions: [
        misconception(
          "current",
          ["Blaming electrical current", "Culpar a la corriente eléctrica"],
          ["too much electricity", "current is too high", "power surge"],
          [
            "The current draw is 2.1 A, which the log marks as normal.",
            "El consumo es 2,1 A, que el registro marca como normal.",
          ],
          [
            "Find the reading that is not normal and rebuild your causal chain.",
            "Busca la lectura que no es normal y rehaz tu cadena causal.",
          ],
        ),
      ],
      languageFeatures: [
        feature(
          "causal68",
          ["Causal chain connectors", "Conectores de cadena causal"],
          ["because", "as a result", "which causes", "therefore", "leads to", "consequently"],
          [
            "Link each step: '..., which causes ...' or 'As a result, ...'.",
            "Une cada paso: '..., which causes ...' o 'As a result, ...'.",
          ],
        ),
        feature(
          "cite",
          ["Cited data", "Datos citados"],
          ["the log", "the data", "shows", "reading", "according to"],
          ["Cite the data directly: 'The log shows ...'.", "Cita los datos: 'The log shows ...'."],
        ),
      ],
    },
    transferTask: {
      prompt: b(
        "New case: A laptop slows down after 20 minutes of gaming. Its fan is clogged with dust, and its chip reaches 95°C. Explain the cause and the mechanism.",
        "Caso nuevo: Una computadora se pone lenta tras 20 minutos de juego. Su ventilador está tapado de polvo y el chip llega a 95°C. Explica la causa y el mecanismo.",
      ),
      expectedKeywords: ["fan", "dust", "heat", "because", "as a result"],
    },
  },

  // 3. Environmental research station — interpret two variables, choose a solution, the bay responds.
  {
    ...BASE,
    id: "fs68-eco-station",
    system: "simulations",
    keyLanguageUse: "Explain",
    widaStandard: "ELD-SC.6-8.Explain.Expressive",
    languageExpectation:
      "Explain a relationship between variables in data and justify a solution with evidence.",
    title: b("Bay Monitoring Station", "Estación de Monitoreo de la Bahía"),
    intro: b(
      "Fish are dying in Ridge Bay after storms. The station measured nitrogen and dissolved oxygen for six months. Interpret the data, choose a solution, and explain why it addresses the cause. The bay will respond.",
      "Mueren peces en la bahía Ridge después de las tormentas. La estación midió nitrógeno y oxígeno disuelto durante seis meses. Interpreta los datos, elige una solución y explica por qué ataca la causa. La bahía responderá.",
    ),
    purpose: b(
      "Explain the relationship in the data and justify a solution.",
      "Explica la relación en los datos y justifica una solución.",
    ),
    contentObjective: b(
      "Interpret an inverse relationship between nitrogen runoff and dissolved oxygen.",
      "Interpretar una relación inversa entre el nitrógeno de escorrentía y el oxígeno disuelto.",
    ),
    languageObjective: b(
      "Explain with comparative data language (as ... increases, ... decreases) and causal connectors.",
      "Explicar con lenguaje comparativo de datos (as ... increases, ... decreases) y conectores causales.",
    ),
    sceneId: "eco-station",
    character: {
      name: "Dr. Haddad",
      roleEn: "Estuary Scientist",
      roleEs: "Científica del estuario",
      accent: "#2a7f56",
    },
    interaction: {
      type: "choice",
      pollutant: "runoff",
      promptEn: "Which solution addresses the cause in the data?",
      promptEs: "¿Qué solución ataca la causa que muestran los datos?",
      chart: {
        xLabels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
        xLabelsEs: ["ene", "feb", "mar", "abr", "may", "jun"],
        series: [
          {
            labelEn: "Nitrogen (mg/L)",
            labelEs: "Nitrógeno (mg/L)",
            values: [1.1, 1.3, 3.8, 1.6, 4.2, 1.4],
          },
          {
            labelEn: "Dissolved oxygen (mg/L)",
            labelEs: "Oxígeno disuelto (mg/L)",
            values: [8.2, 7.9, 4.1, 7.2, 3.6, 7.5],
          },
        ],
      },
      readouts: [
        {
          labelEn: "Storms",
          labelEs: "Tormentas",
          value: "March and May",
          valueEs: "marzo y mayo",
        },
        {
          labelEn: "Fish need",
          labelEs: "Los peces necesitan",
          value: "at least 5 mg/L of oxygen",
          valueEs: "al menos 5 mg/L de oxígeno",
        },
        {
          labelEn: "Upstream land",
          labelEs: "Tierra río arriba",
          value: "Fertilized farm fields",
          valueEs: "Campos de cultivo fertilizados",
        },
      ],
      options: [
        {
          id: "buffer",
          correct: true,
          labelEn: "Plant buffer strips along the streams and time fertilizer before dry weeks",
          labelEs:
            "Plantar franjas de vegetación junto a los arroyos y aplicar fertilizante antes de semanas secas",
          keywords: ["buffer", "strips", "plants along"],
          effectEn:
            "Buffer plants soak up nitrogen before it reaches the bay, so oxygen stays above 5 mg/L after storms.",
          effectEs:
            "Las plantas absorben el nitrógeno antes de que llegue a la bahía, así que el oxígeno se mantiene sobre 5 mg/L después de las tormentas.",
        },
        {
          id: "stock",
          labelEn: "Stock the bay with more fish",
          labelEs: "Poner más peces en la bahía",
          keywords: ["more fish", "stock"],
          failEn:
            "The new fish died after the next storm too. Oxygen fell to 3.6 mg/L again because nitrogen still washed in.",
          failEs:
            "Los peces nuevos también murieron tras la siguiente tormenta. El oxígeno bajó otra vez a 3,6 mg/L porque el nitrógeno siguió entrando.",
        },
        {
          id: "pump",
          labelEn: "Pump air into the bay",
          labelEs: "Bombear aire a la bahía",
          keywords: ["pump", "aerat", "bubbl"],
          failEn:
            "Oxygen rose for two days near the pump, then fell after the next storm. The nitrogen kept arriving, and the pump covers only a small area.",
          failEs:
            "El oxígeno subió dos días cerca de la bomba y luego bajó tras la siguiente tormenta. El nitrógeno siguió llegando y la bomba cubre un área pequeña.",
        },
        {
          id: "boats",
          labelEn: "Ban boats from the bay",
          labelEs: "Prohibir los barcos en la bahía",
          keywords: ["boat"],
          failEn:
            "Boats left, but oxygen still crashed in the storm months. Nothing in the data links boats to the drops.",
          failEs:
            "Los barcos se fueron, pero el oxígeno igual cayó en los meses de tormenta. Nada en los datos relaciona los barcos con las bajas.",
        },
      ],
    },
    vocabulary: [
      vocab(
        "runoff",
        ["washes", "storm"],
        [
          "Rainwater that flows over land into streams, carrying what it picks up.",
          "Agua de lluvia que corre sobre la tierra hacia los arroyos y arrastra lo que recoge.",
        ],
        [
          "Storm runoff carries fertilizer into the bay.",
          "La escorrentía de las tormentas lleva fertilizante a la bahía.",
        ],
        "escorrentía",
      ),
      vocab(
        "dissolved oxygen",
        ["oxygen"],
        [
          "Oxygen gas mixed into water that fish breathe.",
          "Oxígeno mezclado en el agua que respiran los peces.",
        ],
        [
          "Dissolved oxygen fell to 3.6 mg/L in May.",
          "El oxígeno disuelto bajó a 3,6 mg/L en mayo.",
        ],
        "oxígeno disuelto",
      ),
      vocab(
        "inverse relationship",
        ["as one increases", "the other decreases"],
        ["When one value goes up, the other goes down.", "Cuando un valor sube, el otro baja."],
        [
          "Nitrogen and oxygen show an inverse relationship.",
          "El nitrógeno y el oxígeno muestran una relación inversa.",
        ],
        "relación inversa",
      ),
    ],
    scaffolds: {
      tier1: b(
        "According to the data, when nitrogen increased to ___ in ___, dissolved oxygen decreased to ___. This happens after storms because ___. We should ___, which will ___.",
        "Según los datos, cuando el nitrógeno subió a ___ en ___, el oxígeno bajó a ___. Pasa después de las tormentas porque ___. Debemos ___, lo que ___.",
      ),
      tier2: b(
        "Relationship (as nitrogen rises, oxygen falls) + specific values + storm/runoff cause + a solution that targets the cause.",
        "Relación (cuando sube el nitrógeno, baja el oxígeno) + valores específicos + causa de tormenta/escorrentía + solución que ataque la causa.",
      ),
      tier3: b(
        "Interpret the relationship in the data and justify a solution that addresses its cause.",
        "Interpreta la relación en los datos y justifica una solución que ataque su causa.",
      ),
    },
    rubric: {
      contentConcepts: [
        concept(
          "relationship",
          ["Inverse relationship", "Relación inversa"],
          [
            "inverse",
            "as nitrogen",
            "when nitrogen",
            "nitrogen increase",
            "nitrogen rise",
            "nitrogen went up",
            "oxygen decrease",
            "oxygen drop",
            "oxygen fell",
          ],
          [
            "The two lines on the chart cross and glow.",
            "Las dos líneas de la gráfica se cruzan y brillan.",
          ],
          [
            "Exactly: they move in opposite directions.",
            "Exacto: se mueven en direcciones opuestas.",
          ],
          [
            "Dr. Haddad asks: How do nitrogen and oxygen change compared to each other?",
            "La Dra. Haddad pregunta: ¿Cómo cambian el nitrógeno y el oxígeno uno respecto al otro?",
          ],
          [
            "Compare March and May with the other months.",
            "Compara marzo y mayo con los otros meses.",
          ],
        ),
        concept(
          "values",
          ["Specific values", "Valores específicos"],
          ["3.6", "4.1", "3.8", "4.2", "5 mg", "below 5"],
          [
            "Your cited values appear as labels on the chart.",
            "Tus valores citados aparecen como etiquetas en la gráfica.",
          ],
          ["Precise numbers, thank you.", "Números precisos, gracias."],
          [
            "Dr. Haddad asks: Which exact values show the problem?",
            "La Dra. Haddad pregunta: ¿Qué valores exactos muestran el problema?",
          ],
          [
            "Quote the oxygen values in the storm months and compare them to 5 mg/L.",
            "Cita el oxígeno en los meses de tormenta y compáralo con 5 mg/L.",
          ],
        ),
        concept(
          "source",
          ["Storm runoff as the cause", "La escorrentía como causa"],
          ["runoff", "storm", "rain", "fertilizer", "farm"],
          [
            "Runoff arrows flow from the farm fields to the bay.",
            "Flechas de escorrentía van de los campos a la bahía.",
          ],
          ["Yes, the storms carry it in.", "Sí, las tormentas lo traen."],
          [
            "Dr. Haddad asks: Where does the nitrogen come from, and when?",
            "La Dra. Haddad pregunta: ¿De dónde viene el nitrógeno y cuándo?",
          ],
          [
            "Check the Storms and Upstream land readouts.",
            "Revisa las lecturas de tormentas y tierra río arriba.",
          ],
        ),
        concept(
          "solution68",
          ["A solution that targets the cause", "Una solución que ataque la causa"],
          ["buffer", "strips", "plants along", "wetland", "timing", "before dry"],
          [
            "Green buffer strips grow along the streams.",
            "Crecen franjas verdes junto a los arroyos.",
          ],
          ["That stops the problem at its source.", "Eso detiene el problema en su origen."],
          [
            "Dr. Haddad asks: What solution stops the nitrogen before it reaches the bay?",
            "La Dra. Haddad pregunta: ¿Qué solución detiene el nitrógeno antes de que llegue a la bahía?",
          ],
          [
            "Choose a solution that changes where the nitrogen comes from.",
            "Elige una solución que cambie de dónde viene el nitrógeno.",
          ],
        ),
      ],
      misconceptions: [
        misconception(
          "temp68",
          ["Blaming temperature without data", "Culpar a la temperatura sin datos"],
          ["water is too warm", "temperature caused", "global warming caused"],
          [
            "The station did not record a temperature change. The two variables in the data are nitrogen and oxygen.",
            "La estación no registró cambio de temperatura. Las dos variables de los datos son nitrógeno y oxígeno.",
          ],
          [
            "Build your explanation from the two variables that were measured.",
            "Construye tu explicación con las dos variables que se midieron.",
          ],
        ),
      ],
      languageFeatures: [
        feature(
          "data68",
          ["Comparative data language", "Lenguaje comparativo de datos"],
          ["according to", "the data", "increased", "decreased", "compared", "while", "peak"],
          [
            "Describe the change: 'According to the data, nitrogen increased while oxygen decreased.'",
            "Describe el cambio: 'According to the data, nitrogen increased while oxygen decreased.'",
          ],
        ),
        CAUSE_WORDS,
      ],
    },
    transferTask: {
      prompt: b(
        "New data: A city lake's algae doubled each summer while lawn fertilizer sales rose. Oxygen fell to 4 mg/L. Explain the relationship and justify one solution.",
        "Datos nuevos: Las algas de un lago se duplicaron cada verano mientras subían las ventas de fertilizante. El oxígeno bajó a 4 mg/L. Explica la relación y justifica una solución.",
      ),
      expectedKeywords: ["fertilizer", "algae", "oxygen", "because", "decreased", "increased"],
    },
  },

  // 4. Community marketplace — argue with two pieces of evidence and answer the competing evidence.
  {
    ...BASE,
    id: "fc68-market",
    system: "council",
    keyLanguageUse: "Argue",
    widaStandard: "ELD-SS.6-8.Argue.Expressive",
    languageExpectation:
      "Construct an argument with a claim, multiple pieces of evidence, and a rebuttal of a counterclaim.",
    title: b("Market Council: The Last Stall", "Consejo del Mercado: El Último Puesto"),
    intro: b(
      "The community market has one stall left. The council must choose between a repair café and a lunch food truck. Argue for one with at least two pieces of evidence. After your first draft, the strongest evidence for the other side appears. Answer it.",
      "Al mercado comunitario le queda un puesto. El consejo debe elegir entre un café de reparaciones y un camión de comida. Argumenta por uno con al menos dos evidencias. Después del primer borrador, aparece la evidencia más fuerte del otro lado. Respóndela.",
    ),
    purpose: b(
      "Argue which business should get the last stall, and answer the other side.",
      "Argumenta qué negocio debe recibir el último puesto y responde al otro lado.",
    ),
    contentObjective: b(
      "Compare economic and community benefits using quantitative evidence.",
      "Comparar beneficios económicos y comunitarios con evidencia cuantitativa.",
    ),
    languageObjective: b(
      "Argue with a claim, two cited pieces of evidence, and a rebuttal (although, however).",
      "Argumentar con una postura, dos evidencias citadas y una refutación (although, however).",
    ),
    sceneId: "market",
    character: {
      name: "Councilor Abebe",
      roleEn: "Market Council Chair",
      roleEs: "Presidente del consejo",
      accent: "#c85a38",
    },
    interaction: {
      type: "evidence",
      minSupport: 2,
      requireRebuttal: true,
      rebuttalMarkers: REBUTTAL_MARKERS,
      claims: [
        {
          id: "repair",
          labelEn: "Give the stall to the repair café",
          labelEs: "Dar el puesto al café de reparaciones",
          keywords: ["repair"],
        },
        {
          id: "truck",
          labelEn: "Give the stall to the food truck",
          labelEs: "Dar el puesto al camión de comida",
          keywords: ["food truck", "truck"],
        },
      ],
      evidence: [
        {
          id: "landfill",
          supports: ["repair"],
          labelEn: "Pilot results",
          labelEs: "Resultados de la prueba",
          detailEn:
            "A pop-up repair café fixed 340 items in one year, keeping 1.2 tons out of the landfill.",
          detailEs:
            "Un café de reparaciones temporal arregló 340 objetos en un año y evitó 1,2 toneladas de basura.",
          keywords: ["340", "landfill", "1.2 tons", "fixed"],
        },
        {
          id: "survey",
          supports: ["repair"],
          labelEn: "Resident survey",
          labelEs: "Encuesta a vecinos",
          detailEn: "62% of surveyed residents said they would bring broken items.",
          detailEs: "El 62% de los vecinos encuestados dijo que traería objetos rotos.",
          keywords: ["62", "survey", "residents"],
        },
        {
          id: "rent",
          supports: ["truck"],
          labelEn: "Rent offer",
          labelEs: "Oferta de alquiler",
          detailEn: "The food truck would pay $400 a month in rent, twice the café's offer.",
          detailEs: "El camión pagaría $400 al mes de alquiler, el doble que el café.",
          keywords: ["400", "rent", "twice"],
        },
        {
          id: "lines",
          supports: ["truck"],
          labelEn: "Lunch lines",
          labelEs: "Filas del almuerzo",
          detailEn: "Lunch lines at the market average 25 minutes.",
          detailEs: "Las filas del almuerzo en el mercado duran 25 minutos en promedio.",
          keywords: ["25 minutes", "lines", "wait"],
        },
      ],
    },
    vocabulary: [
      vocab(
        "counterclaim",
        ["other side", "opposing"],
        ["An argument against your claim.", "Un argumento en contra de tu postura."],
        [
          "The counterclaim is that the truck pays more rent.",
          "El contraargumento es que el camión paga más alquiler.",
        ],
        "contraargumento",
      ),
      vocab(
        "rebuttal",
        ["however", "although"],
        [
          "Your answer to a counterclaim that shows why your claim still holds.",
          "Tu respuesta a un contraargumento que muestra por qué tu postura sigue en pie.",
        ],
        [
          "My rebuttal: although the rent is higher, the café cuts landfill waste.",
          "Mi refutación: aunque el alquiler es mayor, el café reduce la basura.",
        ],
        "refutación",
      ),
      vocab(
        "benefit",
        ["advantage"],
        ["Something good that a choice brings.", "Algo bueno que trae una decisión."],
        ["One benefit of the café is less waste.", "Un beneficio del café es menos basura."],
        "beneficio",
      ),
    ],
    scaffolds: {
      tier1: b(
        "The council should give the stall to ___ because ___. According to the evidence, ___. In addition, ___. Although ___, ___.",
        "El consejo debe dar el puesto a ___ porque ___. Según la evidencia, ___. Además, ___. Aunque ___, ___.",
      ),
      tier2: b(
        "Claim + two cited numbers from your side + 'Although/However' answering one card from the other side.",
        "Postura + dos números citados de tu lado + 'Although/However' respondiendo a una tarjeta del otro lado.",
      ),
      tier3: b(
        "Argue for one business with two pieces of evidence and a rebuttal.",
        "Argumenta por un negocio con dos evidencias y una refutación.",
      ),
    },
    rubric: {
      contentConcepts: argue68Concepts(
        ["repair", "food truck", "truck"],
        ["340", "landfill", "62", "survey", "400", "rent", "25 minutes", "lines"],
      ),
      misconceptions: [],
      languageFeatures: [ARGUE_68],
    },
    transferTask: {
      prompt: b(
        "New decision: Should the library spend its grant on 3D printers or on longer weekend hours? 400 students visit on weekends; 90 joined a 3D-printing waitlist. Argue with evidence and a rebuttal.",
        "Decisión nueva: ¿La biblioteca debe gastar su beca en impresoras 3D o en más horas los fines de semana? 400 estudiantes van los fines de semana; 90 se apuntaron a una lista de espera de impresión 3D. Argumenta con evidencia y refutación.",
      ),
      expectedKeywords: ["should", "400", "90", "although", "however", "evidence"],
    },
  },

  // 5. International communication center — explain a five-step process; it runs in the student's order.
  {
    ...BASE,
    id: "fs68-comms-center",
    system: "simulations",
    keyLanguageUse: "Explain",
    widaStandard: "ELD-SC.6-8.Explain.Expressive",
    languageExpectation:
      "Explain a multistep process in a logical sequence, with the reason for each step.",
    title: b("Multilingual Alert Network", "Red de Alertas Multilingüe"),
    intro: b(
      "A city sends a storm alert to families who speak 12 languages. Explain how the alert travels from the emergency office to a family's phone, in its own language. The network runs the five steps in exactly the order you write.",
      "Una ciudad envía una alerta de tormenta a familias que hablan 12 idiomas. Explica cómo viaja la alerta desde la oficina de emergencias hasta el teléfono de una familia, en su idioma. La red hace los cinco pasos en el orden exacto que escribas.",
    ),
    purpose: b(
      "Explain the five-step process that delivers a translated alert, in order.",
      "Explica el proceso de cinco pasos que entrega una alerta traducida, en orden.",
    ),
    contentObjective: b(
      "Sequence how information is written, translated, encoded, transmitted, and decoded.",
      "Ordenar cómo se escribe, traduce, codifica, transmite y decodifica la información.",
    ),
    languageObjective: b(
      "Explain a process with sequence markers and a purpose for each step (so that, in order to).",
      "Explicar un proceso con marcadores de secuencia y el propósito de cada paso (so that, in order to).",
    ),
    sceneId: "comms-center",
    character: {
      name: "Officer Nguyen",
      roleEn: "Alert Coordinator",
      roleEs: "Coordinadora de alertas",
      accent: "#0d7a74",
    },
    hotspots: [
      {
        id: "tr",
        labelEn: "Translation desk",
        labelEs: "Mesa de traducción",
        clueEn: "Translators check every language version before anything is sent.",
        clueEs: "Los traductores revisan cada versión antes de enviar nada.",
      },
      {
        id: "pk",
        labelEn: "Encoder",
        labelEs: "Codificador",
        clueEn: "Text must become digital packets before a tower can transmit it.",
        clueEs:
          "El texto debe convertirse en paquetes digitales antes de que una torre lo transmita.",
      },
    ],
    interaction: {
      type: "sequence",
      order: ["draft", "translate", "encode", "transmit", "decode"],
    },
    vocabulary: [
      vocab(
        "encode",
        ["packets"],
        [
          "To change information into a code a machine can send.",
          "Convertir información en un código que una máquina puede enviar.",
        ],
        [
          "The system encodes each message into data packets.",
          "El sistema codifica cada mensaje en paquetes de datos.",
        ],
        "codificar",
      ),
      vocab(
        "transmit",
        ["tower", "broadcast"],
        ["To send a signal from one place to another.", "Enviar una señal de un lugar a otro."],
        [
          "Cell towers transmit the packets to phones.",
          "Las torres transmiten los paquetes a los teléfonos.",
        ],
        "transmitir",
      ),
      vocab(
        "decode",
        ["display"],
        [
          "To change a code back into words people can read.",
          "Convertir un código otra vez en palabras legibles.",
        ],
        [
          "The phone decodes the packets and displays the alert.",
          "El teléfono decodifica los paquetes y muestra la alerta.",
        ],
        "decodificar",
      ),
    ],
    scaffolds: {
      tier1: b(
        "First, the office ___ the alert. Next, translators ___ it so that ___. Then the system ___ it into packets. After that, towers ___ the packets. Finally, each phone ___ the alert in the family's language.",
        "Primero, la oficina ___ la alerta. Luego, los traductores la ___ para que ___. Después, el sistema la ___ en paquetes. Más tarde, las torres ___ los paquetes. Finalmente, cada teléfono ___ la alerta en el idioma de la familia.",
      ),
      tier2: b(
        "Five steps, each with a purpose: draft → translate → encode → transmit → decode. Use so that / in order to.",
        "Cinco pasos, cada uno con propósito: redactar → traducir → codificar → transmitir → decodificar. Usa so that / in order to.",
      ),
      tier3: b(
        "Explain, in order, how a translated alert reaches a family's phone and why each step is needed.",
        "Explica en orden cómo llega una alerta traducida al teléfono de una familia y por qué se necesita cada paso.",
      ),
    },
    rubric: {
      contentConcepts: [
        concept(
          "draft",
          ["Draft the alert", "Redactar la alerta"],
          ["draft", "writes", "types", "write the alert"],
          [
            "Node 1: the alert is drafted at the office.",
            "Nodo 1: la alerta se redacta en la oficina.",
          ],
          ["The message exists. Now what?", "El mensaje existe. ¿Y ahora?"],
          [
            "Nguyen asks: Where does the process start?",
            "Nguyen pregunta: ¿Dónde empieza el proceso?",
          ],
          ["Start at the emergency office.", "Empieza en la oficina de emergencias."],
        ),
        concept(
          "translate",
          ["Translate and check", "Traducir y revisar"],
          ["translat", "interpreter", "languages"],
          [
            "Node 2: twelve language versions appear.",
            "Nodo 2: aparecen doce versiones en distintos idiomas.",
          ],
          ["Now every family can understand it.", "Ahora cada familia puede entenderla."],
          [
            "Nguyen asks: How do families who speak other languages understand it?",
            "Nguyen pregunta: ¿Cómo la entienden las familias que hablan otros idiomas?",
          ],
          ["Tap the Translation desk clue.", "Toca la pista de la mesa de traducción."],
        ),
        concept(
          "encode",
          ["Encode into packets", "Codificar en paquetes"],
          ["encode", "packet", "digital", "data"],
          [
            "Node 3: the text breaks into glowing packets.",
            "Nodo 3: el texto se divide en paquetes brillantes.",
          ],
          ["Ready for the network.", "Listo para la red."],
          [
            "Nguyen asks: What must happen to the text before a tower can send it?",
            "Nguyen pregunta: ¿Qué debe pasarle al texto antes de que una torre lo envíe?",
          ],
          ["Tap the Encoder clue.", "Toca la pista del codificador."],
        ),
        concept(
          "transmit",
          ["Transmit through towers", "Transmitir por torres"],
          ["transmit", "tower", "satellite", "broadcast", "antenna"],
          ["Node 4: towers pulse and send the packets.", "Nodo 4: las torres envían los paquetes."],
          ["Signal is out across the city.", "La señal salió por toda la ciudad."],
          [
            "Nguyen asks: How do the packets reach phones across the city?",
            "Nguyen pregunta: ¿Cómo llegan los paquetes a los teléfonos de la ciudad?",
          ],
          [
            "Name the network part that sends signals.",
            "Nombra la parte de la red que envía señales.",
          ],
        ),
        concept(
          "decode",
          ["Decode and display", "Decodificar y mostrar"],
          ["decode", "display", "screen", "phone shows", "appears on"],
          [
            "Node 5: a phone lights up with the alert in Spanish.",
            "Nodo 5: un teléfono muestra la alerta en español.",
          ],
          ["The family is warned in time.", "La familia recibe el aviso a tiempo."],
          [
            "Nguyen asks: What does the phone do at the end?",
            "Nguyen pregunta: ¿Qué hace el teléfono al final?",
          ],
          [
            "Finish on the family's phone screen.",
            "Termina en la pantalla del teléfono de la familia.",
          ],
        ),
      ],
      misconceptions: [
        misconception(
          "auto-language",
          ["Phones translate by themselves", "Los teléfonos traducen solos"],
          ["phone translates it", "phones translate", "automatically in every language"],
          [
            "In this network the translation desk checks each version, because a machine error in a storm alert could put a family in danger.",
            "En esta red la mesa de traducción revisa cada versión, porque un error en una alerta de tormenta podría poner en peligro a una familia.",
          ],
          [
            "Where in the process does translation happen? Revise that step.",
            "¿En qué parte del proceso ocurre la traducción? Revisa ese paso.",
          ],
        ),
      ],
      languageFeatures: [
        SEQUENCE_WORDS,
        feature(
          "purpose",
          [
            "Purpose clauses (so that, in order to)",
            "Cláusulas de propósito (so that, in order to)",
          ],
          ["so that", "in order to", "so the", "which allows"],
          [
            "Give each step a purpose: '..., so that ...'.",
            "Da a cada paso un propósito: '..., so that ...'.",
          ],
        ),
      ],
    },
    transferTask: {
      prompt: b(
        "New process: Explain how a video you record reaches a friend's tablet in another country. Use at least four steps in order, each with a purpose.",
        "Proceso nuevo: Explica cómo llega un video que grabas a la tableta de un amigo en otro país. Usa al menos cuatro pasos en orden, cada uno con propósito.",
      ),
      expectedKeywords: ["first", "encode", "upload", "transmit", "so that", "finally"],
    },
  },
];
