// Future Language Lab — Grades 6–8 world-simulation missions (part 2 of 2): precise technical vocabulary in
// orbit, and three claims defended with two pieces of evidence plus a rebuttal of the competing evidence.

import {
  b,
  concept,
  misconception,
  PROVENANCE,
  REBUTTAL_MARKERS,
  SEQUENCE_WORDS,
  vocab,
} from "./mission-kit.js";
import { ARGUE_68, argue68Concepts } from "./missions-sim-68.js";

const BASE = {
  version: "1.0.0",
  gradeBand: "6-8",
  widaCluster: "Grades 6–8",
  provenance: PROVENANCE,
};

const argue68Scaffolds = {
  tier1: b(
    "The council should ___ because ___. According to the evidence, ___. In addition, ___. Although ___, ___ because ___.",
    "El consejo debe ___ porque ___. Según la evidencia, ___. Además, ___. Aunque ___, ___ porque ___.",
  ),
  tier2: b(
    "Claim + two cited pieces of evidence from your side + 'Although/However' answering one competing card.",
    "Postura + dos evidencias citadas de tu lado + 'Although/However' respondiendo a una tarjeta contraria.",
  ),
  tier3: b(
    "Defend your claim with two pieces of evidence and rebut the strongest competing evidence.",
    "Defiende tu postura con dos evidencias y refuta la evidencia contraria más fuerte.",
  ),
};

const evidenceIa = (claims, evidence) => ({
  type: "evidence",
  minSupport: 2,
  requireRebuttal: true,
  rebuttalMarkers: REBUTTAL_MARKERS,
  claims,
  evidence,
});

export const MISSIONS_SIM_68B = [
  // 6. Space exploration station — four precise technical steps complete the docking.
  {
    ...BASE,
    id: "fw68-space-station",
    system: "worlds",
    keyLanguageUse: "Inform",
    widaStandard: "ELD-SC.6-8.Inform.Expressive",
    languageExpectation:
      "Inform with precise technical vocabulary and nominalizations in a logical sequence.",
    title: b("Orbital Docking Control", "Control de Acoplamiento Orbital"),
    intro: b(
      "A cargo vehicle approaches the orbital lab at 2 meters per second. Docking is only safe below 0.1 m/s. Radio the four-step procedure to Flight Director Osei. Each precise technical term completes one step; vague words stall the procedure.",
      "Un vehículo de carga se acerca al laboratorio orbital a 2 metros por segundo. Acoplar solo es seguro por debajo de 0,1 m/s. Transmite por radio el procedimiento de cuatro pasos a la directora de vuelo Osei. Cada término técnico preciso completa un paso; las palabras vagas detienen el procedimiento.",
    ),
    purpose: b(
      "Inform Flight Control of the four-step docking procedure with precise terms.",
      "Informa a Control de Vuelo el procedimiento de cuatro pasos con términos precisos.",
    ),
    contentObjective: b(
      "Describe the sequence and purpose of orbital docking steps, including velocity limits.",
      "Describir la secuencia y el propósito de los pasos de acoplamiento, incluidos los límites de velocidad.",
    ),
    languageObjective: b(
      "Inform with precise technical vocabulary (telemetry, align, velocity, pressurize) and sequence markers.",
      "Informar con vocabulario técnico preciso (telemetry, align, velocity, pressurize) y marcadores de secuencia.",
    ),
    sceneId: "space-station",
    character: {
      name: "Director Osei",
      roleEn: "Flight Director",
      roleEs: "Directora de vuelo",
      accent: "#15324a",
    },
    hotspots: [
      {
        id: "tel",
        labelEn: "Telemetry panel",
        labelEs: "Panel de telemetría",
        clueEn:
          "Before any maneuver, crews confirm telemetry: distance, velocity, and angle readings.",
        clueEs:
          "Antes de maniobrar, la tripulación confirma la telemetría: distancia, velocidad y ángulo.",
      },
      {
        id: "vel",
        labelEn: "Velocity limit",
        labelEs: "Límite de velocidad",
        clueEn: "Retro thrusters reduce velocity from 2 m/s to under 0.1 m/s for contact.",
        clueEs:
          "Los retropropulsores reducen la velocidad de 2 m/s a menos de 0,1 m/s para el contacto.",
      },
      {
        id: "air",
        labelEn: "Airlock",
        labelEs: "Esclusa",
        clueEn:
          "After the capture latches close, the airlock is pressurized before the hatch opens.",
        clueEs:
          "Después de cerrar los cierres de captura, se presuriza la esclusa antes de abrir la escotilla.",
      },
    ],
    interaction: { type: "steps", order: ["telemetry", "align68", "velocity", "pressurize"] },
    vocabulary: [
      vocab(
        "telemetry",
        ["readings", "data"],
        [
          "Measurements sent automatically from a distant vehicle.",
          "Mediciones enviadas automáticamente desde un vehículo lejano.",
        ],
        [
          "First, confirm telemetry on distance and angle.",
          "Primero, confirma la telemetría de distancia y ángulo.",
        ],
        "telemetría",
      ),
      vocab(
        "velocity",
        ["speed"],
        ["Speed in a specific direction.", "Rapidez en una dirección específica."],
        [
          "Reduce the velocity to under 0.1 meters per second.",
          "Reduce la velocidad a menos de 0,1 metros por segundo.",
        ],
        "velocidad",
      ),
      vocab(
        "pressurize",
        ["pressure", "airlock"],
        [
          "To fill a space with air at a safe pressure.",
          "Llenar un espacio de aire a una presión segura.",
        ],
        [
          "Pressurize the airlock before opening the hatch.",
          "Presuriza la esclusa antes de abrir la escotilla.",
        ],
        "presurizar",
      ),
    ],
    scaffolds: {
      tier1: b(
        "First, confirm ___ readings. Next, ___ the vehicle with the docking port. Then fire retro thrusters to reduce ___ below ___. Finally, close the capture latches and ___ the airlock.",
        "Primero, confirma las lecturas de ___. Luego, ___ el vehículo con el puerto. Después, enciende los retropropulsores para reducir ___ por debajo de ___. Finalmente, cierra los cierres y ___ la esclusa.",
      ),
      tier2: b(
        "Four steps in order, each with its precise term: telemetry → align → velocity under 0.1 m/s → pressurize.",
        "Cuatro pasos en orden, cada uno con su término preciso: telemetría → alinear → velocidad menor a 0,1 m/s → presurizar.",
      ),
      tier3: b(
        "Radio the full docking procedure with precise technical terms and the safety limit.",
        "Transmite el procedimiento completo con términos técnicos precisos y el límite de seguridad.",
      ),
    },
    rubric: {
      contentConcepts: [
        concept(
          "telemetry",
          ["Confirm telemetry", "Confirmar telemetría"],
          ["telemetry", "readings", "sensor data"],
          [
            "Step 1: telemetry confirmed, readings turn green.",
            "Paso 1: telemetría confirmada, las lecturas se ponen verdes.",
          ],
          ["Telemetry nominal. Proceed.", "Telemetría normal. Adelante."],
          [
            "Osei asks: What do we verify before any maneuver?",
            "Osei pregunta: ¿Qué verificamos antes de cualquier maniobra?",
          ],
          ["Tap the Telemetry panel clue.", "Toca la pista del panel de telemetría."],
        ),
        concept(
          "align68",
          ["Align with the docking port", "Alinear con el puerto"],
          ["align", "docking port", "approach axis"],
          [
            "Step 2: the vehicle locks onto the approach axis.",
            "Paso 2: el vehículo se fija en el eje de aproximación.",
          ],
          ["Alignment confirmed.", "Alineación confirmada."],
          [
            "Osei asks: How do we line up the vehicle before closing in?",
            "Osei pregunta: ¿Cómo alineamos el vehículo antes de acercarnos?",
          ],
          [
            "Use the precise verb for lining up with the port.",
            "Usa el verbo preciso para alinearse con el puerto.",
          ],
        ),
        concept(
          "velocity",
          ["Reduce velocity below the limit", "Reducir la velocidad bajo el límite"],
          ["velocity", "0.1", "retro", "decelerat", "reduce speed"],
          [
            "Step 3: retro thrusters fire; velocity drops under 0.1 m/s.",
            "Paso 3: los retropropulsores se encienden; la velocidad baja de 0,1 m/s.",
          ],
          ["Contact speed is safe.", "La velocidad de contacto es segura."],
          [
            "Osei asks: We are at 2 m/s. What must change, and to what value?",
            "Osei pregunta: Vamos a 2 m/s. ¿Qué debe cambiar y a qué valor?",
          ],
          ["Tap the Velocity limit clue.", "Toca la pista del límite de velocidad."],
        ),
        concept(
          "pressurize",
          ["Latch and pressurize", "Asegurar y presurizar"],
          ["pressuriz", "airlock", "capture latch", "seal"],
          [
            "Step 4: latches close and the airlock fills with air. Docked.",
            "Paso 4: los cierres se cierran y la esclusa se llena de aire. Acoplado.",
          ],
          [
            "Hatch safe to open. Excellent procedure.",
            "Escotilla segura. Excelente procedimiento.",
          ],
          [
            "Osei asks: After contact, what makes it safe to open the hatch?",
            "Osei pregunta: Después del contacto, ¿qué hace segura la apertura de la escotilla?",
          ],
          ["Tap the Airlock clue.", "Toca la pista de la esclusa."],
        ),
      ],
      misconceptions: [
        misconception(
          "speed-up",
          ["Approaching faster", "Acercarse más rápido"],
          ["speed up", "go faster", "full speed", "the thing", "the stuff"],
          [
            "At higher velocity the vehicle would strike the port. The procedure needs exact terms and a velocity under 0.1 m/s.",
            "A mayor velocidad el vehículo golpearía el puerto. El procedimiento necesita términos exactos y una velocidad menor a 0,1 m/s.",
          ],
          [
            "Replace vague or unsafe words with the precise term and the safety limit.",
            "Cambia las palabras vagas o inseguras por el término preciso y el límite de seguridad.",
          ],
        ),
      ],
      languageFeatures: [SEQUENCE_WORDS],
    },
    transferTask: {
      prompt: b(
        "New procedure: Inform a new lab partner how to use a microscope safely, in four steps, with precise terms (objective lens, focus, magnification, slide).",
        "Procedimiento nuevo: Informa a un compañero cómo usar un microscopio con seguridad, en cuatro pasos, con términos precisos (objective lens, focus, magnification, slide).",
      ),
      expectedKeywords: ["first", "slide", "focus", "magnification", "lens", "finally"],
    },
  },

  // 7. Sustainable city — solar canopy vs pocket forest, with rebuttal.
  {
    ...BASE,
    id: "fc68-green-city",
    system: "council",
    keyLanguageUse: "Argue",
    widaStandard: "ELD-SC.6-8.Argue.Expressive",
    languageExpectation: "Argue a position on a design trade-off using evidence and a rebuttal.",
    title: b("City Council: Lot 14 Redesign", "Consejo Municipal: Rediseño del Lote 14"),
    intro: b(
      "Lot 14 is a hot, flooded parking lot. The council can build a solar parking canopy or a pocket forest. Defend one with two pieces of evidence. The competing evidence then appears on the balance; rebut it.",
      "El Lote 14 es un estacionamiento caluroso que se inunda. El consejo puede construir un techo solar o un bosque de bolsillo. Defiende uno con dos evidencias. Luego aparece la evidencia contraria en la balanza; refútala.",
    ),
    purpose: b(
      "Defend a redesign for Lot 14 and rebut the competing evidence.",
      "Defiende un rediseño del Lote 14 y refuta la evidencia contraria.",
    ),
    contentObjective: b(
      "Evaluate energy, heat, and stormwater trade-offs in urban design.",
      "Evaluar ventajas y desventajas de energía, calor y agua de lluvia en el diseño urbano.",
    ),
    languageObjective: b(
      "Argue with a claim, two cited pieces of evidence, and a rebuttal (although, however).",
      "Argumentar con una postura, dos evidencias citadas y una refutación (although, however).",
    ),
    sceneId: "green-city",
    character: {
      name: "Councilmember Diaz",
      roleEn: "City Council",
      roleEs: "Concejal",
      accent: "#2a7f56",
    },
    interaction: evidenceIa(
      [
        {
          id: "solar",
          labelEn: "Build the solar canopy",
          labelEs: "Construir el techo solar",
          keywords: ["solar", "canopy"],
        },
        {
          id: "forest",
          labelEn: "Plant the pocket forest",
          labelEs: "Plantar el bosque de bolsillo",
          keywords: ["forest", "trees"],
        },
      ],
      [
        {
          id: "power",
          supports: ["solar"],
          labelEn: "Energy output",
          labelEs: "Energía producida",
          detailEn: "The canopy would generate 480 MWh a year, enough for about 45 homes.",
          detailEs: "El techo generaría 480 MWh al año, suficiente para unas 45 casas.",
          keywords: ["480", "45 homes", "electricity", "energy"],
        },
        {
          id: "parking",
          supports: ["solar"],
          labelEn: "Clinic parking",
          labelEs: "Estacionamiento de la clínica",
          detailEn: "It keeps all 200 parking spaces the health clinic needs.",
          detailEs: "Mantiene los 200 lugares que necesita la clínica.",
          keywords: ["200", "parking", "clinic"],
        },
        {
          id: "cooling",
          supports: ["forest"],
          labelEn: "Surface heat",
          labelEs: "Calor de la superficie",
          detailEn: "Dense planting lowers surface temperature by up to 12°F.",
          detailEs: "La plantación densa baja la temperatura de la superficie hasta 12°F.",
          keywords: ["12", "surface temperature", "cooler", "heat"],
        },
        {
          id: "storm",
          supports: ["forest"],
          labelEn: "Stormwater",
          labelEs: "Agua de lluvia",
          detailEn: "The forest would absorb 30% of the block's storm runoff.",
          detailEs: "El bosque absorbería el 30% del agua de lluvia de la cuadra.",
          keywords: ["30", "runoff", "flood", "absorb"],
        },
      ],
    ),
    vocabulary: [
      vocab(
        "trade-off",
        ["but", "cost"],
        ["Giving up one benefit to get another.", "Renunciar a un beneficio para obtener otro."],
        [
          "The trade-off is energy versus cooling.",
          "La disyuntiva es energía contra enfriamiento.",
        ],
        "compensación / disyuntiva",
      ),
      vocab(
        "rebut",
        ["however", "although"],
        [
          "To answer an opposing argument and show why it is weaker.",
          "Responder a un argumento contrario y mostrar por qué es más débil.",
        ],
        [
          "I rebut the energy argument: although it powers homes, the forest prevents floods.",
          "Refuto el argumento de la energía: aunque da luz a casas, el bosque evita inundaciones.",
        ],
        "refutar",
      ),
      vocab(
        "runoff",
        ["stormwater"],
        [
          "Rainwater that flows over hard ground instead of soaking in.",
          "Agua de lluvia que corre sobre suelo duro en vez de absorberse.",
        ],
        [
          "Asphalt increases runoff during storms.",
          "El asfalto aumenta la escorrentía en las tormentas.",
        ],
        "escorrentía",
      ),
    ],
    scaffolds: argue68Scaffolds,
    rubric: {
      contentConcepts: argue68Concepts(
        ["solar", "canopy", "forest", "trees"],
        [
          "480",
          "45 homes",
          "energy",
          "200",
          "parking",
          "12",
          "surface temperature",
          "30",
          "runoff",
        ],
      ),
      misconceptions: [],
      languageFeatures: [ARGUE_68],
    },
    transferTask: {
      prompt: b(
        "New trade-off: A school roof can hold solar panels or a garden. Panels save $8,000 a year; a garden gives 6 classes outdoor science space. Argue with evidence and a rebuttal.",
        "Nueva disyuntiva: El techo de una escuela puede tener paneles solares o un jardín. Los paneles ahorran $8,000 al año; el jardín da espacio de ciencias a 6 clases. Argumenta con evidencia y refutación.",
      ),
      expectedKeywords: ["should", "8,000", "6 classes", "although", "however"],
    },
  },

  // 8. Digital museum — keep the original or return it and display a 3D scan.
  {
    ...BASE,
    id: "fc68-museum",
    system: "council",
    keyLanguageUse: "Argue",
    widaStandard: "ELD-SS.6-8.Argue.Expressive",
    languageExpectation:
      "Argue a position on a civic issue, weighing competing perspectives and evidence.",
    title: b("Digital Museum Ethics Board", "Junta de Ética del Museo Digital"),
    intro: b(
      "A museum holds a carved wooden canoe paddle from the Ashwood Nation. Should the museum return the original and display a 3D scan, or keep the original on display? Defend a claim with two pieces of evidence, then rebut the competing evidence.",
      "Un museo guarda un remo tallado de la Nación Ashwood. ¿Debe devolver el original y exhibir un escaneo 3D, o mantener el original? Defiende una postura con dos evidencias y luego refuta la evidencia contraria.",
    ),
    purpose: b(
      "Defend a decision about the artifact, weighing both perspectives.",
      "Defiende una decisión sobre el artefacto, considerando ambas perspectivas.",
    ),
    contentObjective: b(
      "Weigh cultural ownership, access, and preservation evidence about an artifact.",
      "Evaluar evidencia sobre propiedad cultural, acceso y conservación de un artefacto.",
    ),
    languageObjective: b(
      "Argue with a claim, two cited pieces of evidence, and a rebuttal that acknowledges another perspective.",
      "Argumentar con una postura, dos evidencias citadas y una refutación que reconozca otra perspectiva.",
    ),
    sceneId: "digital-museum",
    character: {
      name: "Director Amari",
      roleEn: "Museum Director",
      roleEs: "Director del museo",
      accent: "#c85a38",
    },
    interaction: evidenceIa(
      [
        {
          id: "return",
          labelEn: "Return it and display a 3D scan",
          labelEs: "Devolverlo y exhibir un escaneo 3D",
          keywords: ["return", "3d scan"],
        },
        {
          id: "keep",
          labelEn: "Keep the original on display",
          labelEs: "Mantener el original en exhibición",
          keywords: ["keep"],
        },
      ],
      [
        {
          id: "elders",
          supports: ["return"],
          labelEn: "Community request",
          labelEs: "Petición de la comunidad",
          detailEn:
            "Ashwood elders formally asked for the paddle's return in 2019 for use in ceremonies.",
          detailEs:
            "Los mayores de Ashwood pidieron formalmente la devolución del remo en 2019 para usarlo en ceremonias.",
          keywords: ["elders", "2019", "ceremon", "asked"],
        },
        {
          id: "online",
          supports: ["return"],
          labelEn: "Digital reach",
          labelEs: "Alcance digital",
          detailEn: "A 3D scan lets 50,000 online visitors a year explore every carving up close.",
          detailEs:
            "Un escaneo 3D permite que 50,000 visitantes en línea al año exploren cada tallado de cerca.",
          keywords: ["50,000", "50000", "online", "scan"],
        },
        {
          id: "visitors",
          supports: ["keep"],
          labelEn: "Gallery visits",
          labelEs: "Visitas a la galería",
          detailEn: "The original draws 120,000 in-person visitors a year.",
          detailEs: "El original atrae a 120,000 visitantes en persona al año.",
          keywords: ["120,000", "120000", "in-person", "visitors"],
        },
        {
          id: "fragile",
          supports: ["keep"],
          labelEn: "Preservation",
          labelEs: "Conservación",
          detailEn:
            "The museum's climate-controlled case keeps the 200-year-old wood from cracking.",
          detailEs: "La vitrina con clima controlado evita que la madera de 200 años se agriete.",
          keywords: ["climate", "fragile", "crack", "200-year"],
        },
      ],
    ),
    vocabulary: [
      vocab(
        "repatriation",
        ["return"],
        [
          "Returning an object to the people or country it came from.",
          "Devolver un objeto al pueblo o país de donde vino.",
        ],
        [
          "Repatriation would return the paddle to the Ashwood Nation.",
          "La repatriación devolvería el remo a la Nación Ashwood.",
        ],
        "repatriación",
      ),
      vocab(
        "perspective",
        ["point of view"],
        [
          "The way a person or group sees an issue.",
          "La forma en que una persona o grupo ve un tema.",
        ],
        [
          "From the elders' perspective, the paddle is part of living ceremonies.",
          "Desde la perspectiva de los mayores, el remo es parte de ceremonias vivas.",
        ],
        "perspectiva",
      ),
      vocab(
        "preservation",
        ["protect", "fragile"],
        ["Keeping something safe from damage over time.", "Proteger algo del daño con el tiempo."],
        ["Preservation requires steady humidity.", "La conservación requiere humedad estable."],
        "conservación",
      ),
    ],
    scaffolds: argue68Scaffolds,
    rubric: {
      contentConcepts: argue68Concepts(
        ["return", "3d scan", "keep"],
        [
          "elders",
          "2019",
          "ceremon",
          "50,000",
          "online",
          "120,000",
          "in-person",
          "visitors",
          "climate",
          "fragile",
        ],
      ),
      misconceptions: [
        misconception(
          "finders",
          ["'Finders keepers' reasoning", "Razonamiento de 'quien lo encuentra se lo queda'"],
          ["finders keepers", "they paid for it so", "because the museum owns it"],
          [
            "Who holds an object now does not settle who it belongs to. The evidence files show what each side values.",
            "Quién tiene un objeto ahora no decide a quién pertenece. Los archivos muestran qué valora cada lado.",
          ],
          [
            "Base your claim on evidence from the files, not on who has it now.",
            "Basa tu postura en evidencia de los archivos, no en quién lo tiene ahora.",
          ],
        ),
      ],
      languageFeatures: [ARGUE_68],
    },
    transferTask: {
      prompt: b(
        "New case: A city library holds a famous author's handwritten letters. Her hometown wants them back; the library has 30,000 researchers a year. Argue a position with evidence and a rebuttal.",
        "Caso nuevo: Una biblioteca guarda cartas escritas a mano por una autora famosa. Su pueblo natal las quiere; la biblioteca recibe 30,000 investigadores al año. Argumenta con evidencia y refutación.",
      ),
      expectedKeywords: ["should", "30,000", "hometown", "although", "however"],
    },
  },

  // 9. Emergency problem-solving center — heat-wave response with rebuttal.
  {
    ...BASE,
    id: "fc68-emergency",
    system: "council",
    keyLanguageUse: "Argue",
    widaStandard: "ELD-SC.6-8.Argue.Expressive",
    languageExpectation:
      "Argue for a solution to a public problem, using data and rebutting an alternative.",
    title: b("Heat Wave Command Center", "Centro de Mando de la Ola de Calor"),
    intro: b(
      "A five-day heat wave is coming. The city can open cooling centers in libraries or send mobile cooling vans door to door. Defend one plan with two pieces of evidence. The competing evidence will then appear; rebut it.",
      "Llega una ola de calor de cinco días. La ciudad puede abrir centros de enfriamiento en bibliotecas o enviar camionetas de enfriamiento casa por casa. Defiende un plan con dos evidencias. Luego aparecerá la evidencia contraria; refútala.",
    ),
    purpose: b(
      "Defend the city's heat-wave plan and rebut the alternative.",
      "Defiende el plan de la ciudad para la ola de calor y refuta la alternativa.",
    ),
    contentObjective: b(
      "Use public-health data to compare two emergency responses.",
      "Usar datos de salud pública para comparar dos respuestas de emergencia.",
    ),
    languageObjective: b(
      "Argue with a claim, two cited pieces of evidence, and a rebuttal (although, however).",
      "Argumentar con una postura, dos evidencias citadas y una refutación (although, however).",
    ),
    sceneId: "emergency-center",
    character: {
      name: "Commissioner Park",
      roleEn: "Health Commissioner",
      roleEs: "Comisionada de salud",
      accent: "#c85a38",
    },
    interaction: evidenceIa(
      [
        {
          id: "centers",
          labelEn: "Open cooling centers in libraries",
          labelEs: "Abrir centros de enfriamiento en bibliotecas",
          keywords: ["cooling center", "centers", "libraries", "library"],
        },
        {
          id: "vans",
          labelEn: "Send mobile cooling vans",
          labelEs: "Enviar camionetas de enfriamiento",
          keywords: ["van", "door to door", "mobile"],
        },
      ],
      [
        {
          id: "walk",
          supports: ["centers"],
          labelEn: "Distance",
          labelEs: "Distancia",
          detailEn: "Libraries are within a 10-minute walk for 80% of residents.",
          detailEs: "Las bibliotecas están a 10 minutos a pie para el 80% de los residentes.",
          keywords: ["80", "10-minute", "10 minute", "walk"],
        },
        {
          id: "nurses",
          supports: ["centers"],
          labelEn: "Capacity",
          labelEs: "Capacidad",
          detailEn: "Each center can hold 300 people at once, with a nurse on site.",
          detailEs: "Cada centro recibe a 300 personas a la vez, con una enfermera.",
          keywords: ["300", "nurse"],
        },
        {
          id: "alone",
          supports: ["vans"],
          labelEn: "Who was at risk",
          labelEs: "Quién estuvo en riesgo",
          detailEn:
            "Most heat deaths last summer were older adults living alone who did not leave home.",
          detailEs:
            "La mayoría de las muertes por calor del verano pasado fueron personas mayores que vivían solas y no salieron de casa.",
          keywords: ["older adults", "living alone", "did not leave", "elderly"],
        },
        {
          id: "pilot",
          supports: ["vans"],
          labelEn: "Pilot program",
          labelEs: "Programa piloto",
          detailEn: "In a pilot, vans reached 600 homes per day.",
          detailEs: "En un piloto, las camionetas llegaron a 600 casas por día.",
          keywords: ["600", "pilot", "homes per day"],
        },
      ],
    ),
    vocabulary: [
      vocab(
        "vulnerable",
        ["at risk"],
        ["More likely to be harmed.", "Con más probabilidad de sufrir daño."],
        [
          "Older adults living alone are the most vulnerable.",
          "Las personas mayores que viven solas son las más vulnerables.",
        ],
        "vulnerable",
      ),
      vocab(
        "capacity",
        ["hold", "space"],
        [
          "The largest number of people a place can hold.",
          "El mayor número de personas que cabe en un lugar.",
        ],
        [
          "Each center has a capacity of 300 people.",
          "Cada centro tiene capacidad para 300 personas.",
        ],
        "capacidad",
      ),
      vocab(
        "outreach",
        ["door to door"],
        [
          "Going out to bring help to people where they are.",
          "Salir a llevar ayuda a las personas donde están.",
        ],
        [
          "Van outreach reaches people who stay home.",
          "El alcance con camionetas llega a quienes se quedan en casa.",
        ],
        "alcance comunitario",
      ),
    ],
    scaffolds: argue68Scaffolds,
    rubric: {
      contentConcepts: argue68Concepts(
        ["cooling center", "centers", "libraries", "library", "van", "mobile"],
        ["80", "10-minute", "walk", "300", "nurse", "older adults", "living alone", "600", "pilot"],
      ),
      misconceptions: [
        misconception(
          "fans",
          ["Fans alone in extreme heat", "Solo ventiladores con calor extremo"],
          ["just use fans", "give everyone fans", "fans are enough"],
          [
            "Above about 95°F, a fan can blow hot air without cooling the body, so health agencies do not count fans as a cooling plan.",
            "Por encima de unos 95°F, un ventilador puede mover aire caliente sin enfriar el cuerpo, así que las agencias de salud no lo cuentan como plan de enfriamiento.",
          ],
          [
            "Choose one of the two plans and defend it with the evidence files.",
            "Elige uno de los dos planes y defiéndelo con los archivos de evidencia.",
          ],
        ),
      ],
      languageFeatures: [ARGUE_68],
    },
    transferTask: {
      prompt: b(
        "New problem: During a winter power outage, should the city open warming shelters or deliver space heaters? 70% of residents have no car. Argue with evidence and a rebuttal.",
        "Problema nuevo: Durante un apagón de invierno, ¿la ciudad debe abrir refugios con calefacción o repartir calentadores? El 70% de los residentes no tiene carro. Argumenta con evidencia y refutación.",
      ),
      expectedKeywords: ["should", "70%", "shelters", "although", "however"],
    },
  },
];
