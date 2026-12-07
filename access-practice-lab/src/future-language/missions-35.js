// Future Language Lab — Grades 3–5 Flagship Mission Catalog (12 complete missions: 2 per flagship system)
// Explicitly aligned to WIDA 2020 Grade 3 and Grades 4–5 Language Expectations.

export const MISSIONS_35 = [
  // ── 1. LIVING LANGUAGE WORLDS (3–5) ───────────────────────────────────────────────────────
  {
    id: "w35-neighborhood-garden",
    version: "1.0.0",
    system: "worlds",
    gradeBand: "3-5",
    widaCluster: "Grade 3 / Grades 4–5",
    widaStandard: "ELD-SC.4-5.Explain.Expressive",
    keyLanguageUse: "Explain",
    languageExpectation: "Construct scientific explanations that describe observations and causal relationships for a design choice.",
    title: { en: "Future Neighborhood Garden", es: "Jardín del Vecindario del Futuro" },
    intro: {
      en: "Neighbors want to build a new community garden, but they disagree about where it should go. Inspect the clues, then explain your plan so the neighborhood transforms.",
      es: "Los vecinos quieren construir un jardín comunitario, pero no coinciden en dónde ponerlo. Explora las pistas y explica tu plan para que el vecindario cambie.",
    },
    purpose: {
      en: "Explain where to place the garden and how everyone can reach it safely.",
      es: "Explica dónde colocar el jardín y cómo todos pueden llegar con seguridad.",
    },
    contentObjective: {
      en: "Use sunlight and accessibility evidence to justify a garden location.",
      es: "Usar evidencia de luz solar y accesibilidad para justificar la ubicación del jardín.",
    },
    languageObjective: {
      en: "Explain a design choice using causal connectors (because, so) and location details.",
      es: "Explicar una decisión de diseño usando conectores causales (because, so) y detalles de lugar.",
    },
    sceneId: "garden",
    character: { name: "Mateo", roleEn: "Neighborhood Planner", roleEs: "Planificador comunitario", accent: "#0d7a74" },
    hotspots: [
      { id: "sun", labelEn: "South Clearing", labelEs: "Claro del sur", clueEn: "Gets 7 hours of direct sunlight every day—ideal for vegetables.", clueEs: "Recibe 7 horas de sol directo al día, ideal para vegetales." },
      { id: "wall", labelEn: "North Wall", labelEs: "Muro norte", clueEn: "Blocked by a tall brick building; only 2 hours of sun.", clueEs: "Bloqueado por un edificio alto; solo 2 horas de sol." },
      { id: "curb", labelEn: "Sidewalk Curb", labelEs: "Borde de la acera", clueEn: "Ms. Rivera uses a wheelchair. A wide ramp or smooth path is needed to reach the south clearing.", clueEs: "La Sra. Rivera usa silla de ruedas. Se necesita una rampa o camino ancho." },
    ],
    vocabulary: [
      { word: "sunlight", aliases: ["sun", "sunny"], def: { en: "Light from the sun that helps plants make food.", es: "Luz del sol que ayuda a las plantas a producir alimento." }, example: { en: "The south side receives seven hours of sunlight.", es: "El lado sur recibe siete horas de luz solar." }, cognate: "luz solar" },
      { word: "accessible", aliases: ["ramp", "wheelchair", "path"], def: { en: "Easy and safe for every person to enter and use.", es: "Fácil y seguro para que todas las personas puedan entrar y usarlo." }, example: { en: "A wide ramp makes the garden accessible for wheelchairs.", es: "Una rampa ancha hace que el jardín sea accesible." }, cognate: "accesible" },
      { word: "location", aliases: ["place", "spot", "south"], def: { en: "The exact place where something is built.", es: "El lugar exacto donde se construye algo." }, example: { en: "The sunny clearing is the best location for beds.", es: "El claro soleado es la mejor ubicación." }, cognate: "ubicación" },
    ],
    scaffolds: {
      tier1: { en: "We should place the garden in the ___ because ___. To make it accessible for everyone, we need ___ so that ___.", es: "Debemos poner el jardín en ___ porque ___. Para que sea accesible, necesitamos ___." },
      tier2: { en: "Key parts to include: best location + sunlight reason (because) + how wheelchairs reach it (ramp/path).", es: "Partes clave: mejor ubicación + razón del sol (because) + cómo llegan las sillas de ruedas." },
      tier3: { en: "Explain your garden location and accessibility plan clearly using evidence from the clues.", es: "Explica tu ubicación y plan de accesibilidad usando evidencia de las pistas." },
    },
    rubric: {
      contentConcepts: [
        {
          id: "sunlight",
          label: { en: "Sunny south location", es: "Ubicación soleada al sur" },
          keywords: ["sun", "sunny", "sunlight", "south", "clearing", "7 hours", "seven hours"],
          worldEffect: { en: "Garden beds sprout in the sunny south clearing!", es: "¡Las camas del jardín brotan en el claro soleado!" },
          concernPrompt: { en: "Where should the garden go so the plants get enough sunlight?", es: "¿Dónde debe ir el jardín para que las plantas reciban suficiente sol?" },
          hint: { en: "Check the sunlight clue on the South Clearing vs. North Wall.", es: "Revisa la pista del sol entre el claro sur y el muro norte." },
        },
        {
          id: "accessibility",
          label: { en: "Accessible path or ramp", es: "Camino o rampa accesible" },
          keywords: ["ramp", "path", "wheelchair", "accessible", "wide", "smooth", "everyone"],
          worldEffect: { en: "A wide accessible ramp connects the sidewalk to the garden!", es: "¡Una rampa ancha conecta la acera con el jardín!" },
          concernPrompt: { en: "Mateo asks: The plants have sun, but how will Ms. Rivera's wheelchair reach the beds? Revise your plan to add access.", es: "Mateo pregunta: Las plantas tienen sol, pero ¿cómo llegará la silla de ruedas de la Sra. Rivera? Revisa tu plan." },
          hint: { en: "Explain how to fix the steep curb so everyone can enter.", es: "Explica cómo resolver el borde alto para que todos puedan entrar." },
        },
      ],
      misconceptions: [
        {
          id: "shaded-wall",
          label: { en: "Placing garden in deep shade", es: "Poner el jardín en sombra" },
          triggers: ["north wall", "put it in the shade", "shaded wall is best"],
          modelCounterEvidence: { en: "The North Wall only gets 2 hours of sun, so vegetable plants cannot grow well there.", es: "El muro norte solo recibe 2 horas de sol, así que las plantas no crecerán bien allí." },
          repairPrompt: { en: "Compare the North Wall and South Clearing clues and revise where the garden should go.", es: "Compara las pistas del muro norte y el claro sur y revisa dónde debe ir." },
        },
      ],
      languageFeatures: [
        {
          id: "causal",
          label: { en: "Causal connectors (because / so)", es: "Conectores de causa (because / so)" },
          markers: ["because", "so", "since", "therefore", "helps", "allows"],
          modelCue: { en: "Connect your choice to your reason using 'because' or 'so that'.", es: "Conecta tu elección con tu razón usando 'because' o 'so that'." },
        },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: Your school wants to add a reading bench outside. One corner is noisy by the bus lane, and another is quiet under a tree with a paved path. Explain where to put the bench and why.",
        es: "Nuevo escenario: Tu escuela quiere poner un banco de lectura afuera. Una esquina es ruidosa junto a los autobuses y otra es tranquila bajo un árbol con camino pavimentado. Explica dónde ponerlo y por qué.",
      },
      expectedKeywords: ["quiet", "tree", "paved", "path", "because", "so"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  {
    id: "w35-ocean-station",
    version: "1.0.0",
    system: "worlds",
    gradeBand: "3-5",
    widaCluster: "Grades 4–5",
    widaStandard: "ELD-SC.4-5.Inform.Expressive",
    keyLanguageUse: "Inform",
    languageExpectation: "Construct informational reports describing how tools and actions protect living habitats.",
    title: { en: "Ocean Discovery Station", es: "Estación de Descubrimiento Oceánico" },
    intro: {
      en: "Coral colors are fading near the research station. Explore the reef clues and send clear instructions to deploy the sensor and protect the coral.",
      es: "Los colores del coral se están apagando cerca de la estación. Explora las pistas y envía instrucciones claras para activar el sensor y proteger el coral.",
    },
    purpose: {
      en: "Inform the crew which tool to deploy and how to protect the warming reef.",
      es: "Informa a la tripulación qué herramienta usar y cómo proteger el arrecife.",
    },
    contentObjective: {
      en: "Connect ocean temperature monitoring to coral habitat protection.",
      es: "Conectar el monitoreo de temperatura del océano con la protección del coral.",
    },
    languageObjective: {
      en: "Inform using precise science terms (sensor, temperature, protect) and sequence words.",
      es: "Informar usando términos científicos (sensor, temperature, protect) y palabras de secuencia.",
    },
    sceneId: "ocean",
    character: { name: "Dr. Lin", roleEn: "Marine Biologist", roleEs: "Bióloga marina", accent: "#0d7a74" },
    hotspots: [
      { id: "reef", labelEn: "Pale Coral", labelEs: "Coral pálido", clueEn: "Warm water stresses coral and makes it lose its color.", clueEs: "El agua caliente estresa al coral y hace que pierda su color." },
      { id: "buoy", labelEn: "Sensor Buoy", labelEs: "Boya con sensor", clueEn: "A temperature sensor tracks sudden heat spikes underwater.", clueEs: "Un sensor de temperatura detecta aumentos rápidos de calor." },
      { id: "boats", labelEn: "Boat Zone", labelEs: "Zona de barcos", clueEn: "A protected no-anchor zone stops boats from damaging recovering coral.", clueEs: "Una zona protegida sin anclas evita que los barcos dañen el coral." },
    ],
    vocabulary: [
      { word: "sensor", aliases: ["buoy", "measure"], def: { en: "A tool that measures changes like heat or light.", es: "Una herramienta que mide cambios como calor o luz." }, example: { en: "First, deploy the temperature sensor near the reef.", es: "Primero, coloca el sensor de temperatura." }, cognate: "sensor" },
      { word: "temperature", aliases: ["warm", "heat", "hot"], def: { en: "How hot or cold the water is.", es: "Qué tan caliente o fría está el agua." }, example: { en: "High water temperature harms the coral.", es: "La temperatura alta daña el coral." }, cognate: "temperatura" },
      { word: "protect", aliases: ["safe", "zone", "no-anchor", "shade"], def: { en: "To keep a living habitat safe from harm.", es: "Mantener un hábitat vivo a salvo de daños." }, example: { en: "Next, create a protected zone so boats stay away.", es: "Luego, crea una zona protegida." }, cognate: "proteger" },
    ],
    scaffolds: {
      tier1: { en: "First, the crew should deploy a ___ to measure ___. Next, we must protect the coral by ___.", es: "Primero, la tripulación debe colocar un ___ para medir ___. Luego, debemos proteger el coral ___." },
      tier2: { en: "Include: (1) what the sensor measures and (2) how the protected zone keeps coral safe.", es: "Incluye: (1) qué mide el sensor y (2) cómo protege la zona al coral." },
      tier3: { en: "Write a clear two-step report for Dr. Lin explaining how to monitor and protect the reef.", es: "Escribe un informe claro de dos pasos para la Dra. Lin." },
    },
    rubric: {
      contentConcepts: [
        {
          id: "sensor",
          label: { en: "Temperature sensor monitoring", es: "Monitoreo con sensor de temperatura" },
          keywords: ["sensor", "temperature", "measure", "track", "warm", "heat", "buoy"],
          worldEffect: { en: "The underwater temperature sensor drops into place and begins streaming readings!", es: "¡El sensor submarino se activa y mide la temperatura!" },
          concernPrompt: { en: "Dr. Lin asks: How will our crew know when the water gets too warm?", es: "La Dra. Lin pregunta: ¿Cómo sabremos cuándo sube demasiado la temperatura del agua?" },
          hint: { en: "Name the tool that measures water temperature.", es: "Nombra la herramienta que mide la temperatura del agua." },
        },
        {
          id: "protect",
          label: { en: "Coral protection action", es: "Acción para proteger el coral" },
          keywords: ["protect", "zone", "anchor", "boat", "safe", "shield", "damage"],
          worldEffect: { en: "The protected reef zone activates and coral colors begin recovering!", es: "¡La zona protegida se activa y el coral empieza a recuperarse!" },
          concernPrompt: { en: "Dr. Lin asks: Now we can measure the heat, but how do we stop boats from damaging the reef?", es: "La Dra. Lin pregunta: Ya medimos el calor, pero ¿cómo evitamos que los barcos dañen el coral?" },
          hint: { en: "Check the Boat Zone clue for how to keep recovering coral safe.", es: "Revisa la pista de la zona de barcos." },
        },
      ],
      misconceptions: [],
      languageFeatures: [
        {
          id: "sequence",
          label: { en: "Sequence transitions (first, next, then)", es: "Conectores de secuencia (first, next, then)" },
          markers: ["first", "next", "then", "also", "finally", "second"],
          modelCue: { en: "Organize your two steps using sequence words like 'First' and 'Next'.", es: "Organiza tus dos pasos usando palabras como 'First' y 'Next'." },
        },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: A local pond has too much trash and muddy water. Inform a park ranger of two steps: one tool to test the water and one way to protect the pond.",
        es: "Nuevo escenario: Un estanque local tiene basura y agua turbia. Informa al guardaparques dos pasos: cómo analizar el agua y cómo proteger el estanque.",
      },
      expectedKeywords: ["test", "water", "clean", "protect", "trash", "first", "next"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  // ── 2. LANGUAGE-POWERED SIMULATIONS (3–5) ─────────────────────────────────────────────────
  {
    id: "s35-plant-lab",
    version: "1.0.0",
    system: "simulations",
    gradeBand: "3-5",
    widaCluster: "Grade 3 / Grades 4–5",
    widaStandard: "ELD-SC.4-5.Explain.Expressive",
    keyLanguageUse: "Explain",
    languageExpectation: "Explain how changing variables causes observable effects in a living system.",
    title: { en: "Greenhouse Plant Growth Lab", es: "Laboratorio de Crecimiento de Plantas" },
    intro: {
      en: "Adjust water and sunlight in the greenhouse, watch the plant respond, then explain what caused the healthiest growth.",
      es: "Ajusta el agua y la luz solar en el invernadero, observa la planta y explica qué causó el mejor crecimiento.",
    },
    purpose: {
      en: "Test water and sunlight levels and explain the cause-and-effect relationship.",
      es: "Prueba niveles de agua y sol y explica la relación de causa y efecto.",
    },
    contentObjective: {
      en: "Identify how balanced water and sunlight support plant growth while extremes harm it.",
      es: "Identificar cómo el agua y la luz solar equilibradas ayudan a crecer a la planta.",
    },
    languageObjective: {
      en: "Explain cause and effect using 'when', 'because', and 'if... then'.",
      es: "Explicar causa y efecto usando 'when', 'because' y 'if... then'.",
    },
    modelId: "plant-growth",
    controls: [
      { id: "water", labelEn: "Water (%)", labelEs: "Agua (%)", min: 0, max: 100, step: 5, defaultVal: 25 },
      { id: "sun", labelEn: "Sunlight (%)", labelEs: "Luz solar (%)", min: 0, max: 100, step: 5, defaultVal: 30 },
    ],
    predictionPrompt: { en: "Before sliding, what do you predict will happen if you give the plant balanced water (~65%) and strong sunlight (~75%)?", es: "Antes de mover los controles, ¿qué predices que pasará con agua equilibrada (~65%) y buena luz (~75%)?" },
    vocabulary: [
      { word: "evidence", aliases: ["data", "cm", "height", "show"], def: { en: "Numbers or observations from your test that prove an idea.", es: "Números u observaciones de tu prueba que apoyan una idea." }, example: { en: "My evidence is that the plant reached 29 cm.", es: "Mi evidencia es que la planta alcanzó 29 cm." }, cognate: "evidencia" },
      { word: "balanced", aliases: ["enough", "right amount", "middle"], def: { en: "Not too little and not too much.", es: "Ni muy poco ni demasiado." }, example: { en: "Plants grow tallest with balanced water.", es: "Las plantas crecen más con agua equilibrada." }, cognate: "equilibrado" },
      { word: "cause", aliases: ["caused", "makes", "leads to"], def: { en: "The reason something happens.", es: "La razón por la que sucede algo." }, example: { en: "Too much water can cause the roots to drown.", es: "Demasiada agua puede dañar las raíces." }, cognate: "causa" },
    ],
    scaffolds: {
      tier1: { en: "When I changed water to ___% and sunlight to ___%, the plant grew to ___ cm because ___.", es: "Cuando cambié el agua a ___% y la luz a ___%, la planta creció a ___ cm porque ___." },
      tier2: { en: "State what happened to plant height, name both variables (water + sunlight), and explain why.", es: "Di qué pasó con la altura, nombra ambas variables (agua + luz) y explica por qué." },
      tier3: { en: "Explain the causal relationship between water, sunlight, and plant height using numbers from your test.", es: "Explica la relación entre agua, luz y altura usando datos de tu experimento." },
    },
    rubric: {
      contentConcepts: [
        {
          id: "water-effect",
          label: { en: "Role of water", es: "Efecto del agua" },
          keywords: ["water", "roots", "moisture", "overwater", "dry"],
          hint: { en: "Explain what happened when you changed the water slider.", es: "Explica qué pasó cuando cambiaste el agua." },
        },
        {
          id: "sun-effect",
          label: { en: "Role of sunlight", es: "Efecto de la luz solar" },
          keywords: ["sun", "sunlight", "light", "energy", "leaves"],
          hint: { en: "Explain how sunlight affected the plant's height.", es: "Explica cómo la luz solar afectó la altura de la planta." },
        },
      ],
      misconceptions: [
        {
          id: "no-sun",
          label: { en: "Plants grow better without sunlight", es: "Las plantas crecen mejor sin sol" },
          triggers: ["no sunlight helps", "less sun makes it taller", "zero water grows"],
          modelCounterEvidence: { en: "Check the model: lowering sunlight toward 0% drops plant height below 10 cm.", es: "Revisa el modelo: bajar la luz hacia 0% reduce la altura por debajo de 10 cm." },
          repairPrompt: { en: "Test higher sunlight (70–80%) and revise your explanation.", es: "Prueba más luz solar (70–80%) y revisa tu explicación." },
        },
      ],
      languageFeatures: [
        {
          id: "causal-sim",
          label: { en: "Cause-and-effect wording (when / because / so)", es: "Causa y efecto (when / because / so)" },
          markers: ["because", "when", "if", "causes", "so", "therefore"],
          modelCue: { en: "Use 'when' or 'because' to connect the sliders to the plant height.", es: "Usa 'when' o 'because' para conectar los controles con la altura." },
        },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: A classroom fern is sitting in a dark closet with soggy soil. Explain to a classmate why it is wilting and two changes to help it recover.",
        es: "Nuevo escenario: Un helecho está en un armario oscuro con tierra empapada. Explica a un compañero por qué se marchita y dos cambios para ayudarlo.",
      },
      expectedKeywords: ["light", "sun", "water", "less", "because", "grow"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  {
    id: "s35-cool-playground",
    version: "1.0.0",
    system: "simulations",
    gradeBand: "3-5",
    widaCluster: "Grades 4–5",
    widaStandard: "ELD-SC.4-5.Explain.Expressive",
    keyLanguageUse: "Explain",
    languageExpectation: "Explain how design variables reduce surface heat using quantitative evidence.",
    title: { en: "Cooler Playground Thermal Lab", es: "Laboratorio de Patio Más Fresco" },
    intro: {
      en: "The blacktop reaches 110°F at recess! Test shade canopies and light-colored reflective surfaces until the surface is safe (88°F or cooler), then explain your results.",
      es: "¡El patio alcanza 110°F en el recreo! Prueba techos de sombra y superficies claras hasta bajar a 88°F o menos, y explica tus resultados.",
    },
    purpose: {
      en: "Lower playground temperature safely and explain which design changes worked best.",
      es: "Baja la temperatura del patio y explica qué cambios funcionaron mejor.",
    },
    contentObjective: {
      en: "Compare how shade and surface reflectivity reduce heat absorption.",
      es: "Comparar cómo la sombra y las superficies claras reducen el calor.",
    },
    languageObjective: {
      en: "Compare effects using comparative language (cooler than, lowers, reduces) and data.",
      es: "Comparar efectos usando lenguaje comparativo (cooler than, lowers, reduces) y datos.",
    },
    modelId: "playground-shade",
    controls: [
      { id: "shade", labelEn: "Tree & Canopy Shade (%)", labelEs: "Sombra de árboles y techos (%)", min: 0, max: 100, step: 10, defaultVal: 10 },
      { id: "reflect", labelEn: "Light Reflective Surface (%)", labelEs: "Superficie clara reflectante (%)", min: 0, max: 100, step: 10, defaultVal: 10 },
    ],
    predictionPrompt: { en: "Which change do you predict will drop the temperature more: adding shade or painting the surface lighter?", es: "¿Qué cambio predices que bajará más la temperatura: agregar sombra o aclarar la superficie?" },
    vocabulary: [
      { word: "shade", aliases: ["canopy", "trees", "cover"], def: { en: "A cooler area where direct sunlight is blocked.", es: "Un área más fresca donde se bloquea el sol directo." }, example: { en: "Adding 70% shade lowered the playground heat.", es: "Agregar 70% de sombra bajó el calor." }, cognate: "sombra" },
      { word: "reflect", aliases: ["reflective", "light color", "lighter", "paint"], def: { en: "To bounce sunlight away instead of soaking up heat.", es: "Rebotar la luz del sol en lugar de absorber calor." }, example: { en: "Light surfaces reflect sunlight away.", es: "Las superficies claras reflejan el sol." }, cognate: "reflejar" },
      { word: "temperature", aliases: ["degrees", "cooler", "heat", "hot"], def: { en: "A measure of how hot or cool a surface is.", es: "Medida de qué tan caliente o fresca está una superficie." }, example: { en: "The temperature dropped to 84 degrees.", es: "La temperatura bajó a 84 grados." }, cognate: "temperatura" },
    ],
    scaffolds: {
      tier1: { en: "Adding ___% shade and ___% light surface lowered the temperature to ___°F because ___.", es: "Agregar ___% de sombra y ___% de superficie clara bajó la temperatura a ___°F porque ___." },
      tier2: { en: "Include: both variables (shade + reflective surface), the new temperature, and why heat dropped.", es: "Incluye: ambas variables (sombra + superficie clara), la temperatura nueva y por qué bajó." },
      tier3: { en: "Explain how your simulation settings cooled the playground below 88°F using data.", es: "Explica cómo tus ajustes enfriaron el patio por debajo de 88°F usando datos." },
    },
    rubric: {
      contentConcepts: [
        { id: "shade", label: { en: "Shade blocks sun", es: "La sombra bloquea el sol" }, keywords: ["shade", "canopy", "tree", "block", "cover"], hint: { en: "Explain how shade changed the temperature.", es: "Explica cómo la sombra cambió la temperatura." } },
        { id: "surface", label: { en: "Light surface reflects heat", es: "La superficie clara refleja calor" }, keywords: ["reflect", "light", "surface", "paint", "lighter", "cooler", "degrees", "88"], hint: { en: "Explain how the reflective surface or temperature number changed.", es: "Explica cómo cambió la superficie clara o la temperatura." } },
      ],
      misconceptions: [
        {
          id: "dark-cools",
          label: { en: "Dark pavement cools surfaces", es: "El pavimento oscuro enfría" },
          triggers: ["dark asphalt is cooler", "black pavement reflects"],
          modelCounterEvidence: { en: "In the simulation, dark asphalt absorbs heat and stays above 105°F.", es: "En la simulación, el asfalto oscuro absorbe calor y supera los 105°F." },
          repairPrompt: { en: "Slide Light Reflective Surface up to 60% and revise your explanation.", es: "Sube la superficie reflectante a 60% y revisa tu explicación." },
        },
      ],
      languageFeatures: [
        { id: "compare", label: { en: "Comparative & causal language", es: "Lenguaje comparativo y causal" }, markers: ["cooler", "lower", "reduces", "because", "less", "drops", "dropped"], modelCue: { en: "Use a comparative or causal word like 'cooler', 'lowered', or 'because'.", es: "Usa una palabra comparativa o causal como 'cooler', 'lowered' o 'because'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: A city bus stop has a dark metal bench in direct sun. Recommend two improvements to make waiting safer on hot afternoons.",
        es: "Nuevo escenario: Una parada de autobús tiene un banco metálico oscuro al sol. Recomienda dos mejoras para hacerlo más fresco.",
      },
      expectedKeywords: ["shade", "roof", "tree", "light", "cool", "because"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  // ── 3. INTELLIGENT CHARACTER ENCOUNTERS (3–5) ─────────────────────────────────────────────
  {
    id: "e35-science-fair-repair",
    version: "1.0.0",
    system: "encounters",
    gradeBand: "3-5",
    widaCluster: "Grade 3 / Grades 4–5",
    widaStandard: "ELD-SI.4-12.Explain.Expressive",
    keyLanguageUse: "Explain",
    languageExpectation: "Clarify misunderstandings, provide missing details, and confirm shared understanding in dialogue.",
    title: { en: "Clarify the Bridge Blueprint", es: "Aclarar el Plano del Puente" },
    intro: {
      en: "Your partner Sam misheard your paper-bridge design and is about to build it with flat unfolded paper! Clarify your design so Sam changes the build.",
      es: "Tu compañero Sam entendió mal tu diseño del puente de papel y va a usar papel plano. ¡Aclara tu diseño para que Sam cambie la construcción!",
    },
    purpose: {
      en: "Repair a partner's misunderstanding and explain why folded triangles hold more weight.",
      es: "Corrige el malentendido de un compañero y explica por qué los dobleces triangulares sostienen más peso.",
    },
    contentObjective: {
      en: "Explain how folding paper into accordion/triangle shapes increases bridge strength.",
      es: "Explicar cómo doblar el papel en triángulos aumenta la resistencia del puente.",
    },
    languageObjective: {
      en: "Repair misunderstandings politely ('Actually, I meant...', 'Let me clarify...').",
      es: "Aclarar malentendidos con respeto ('Actually, I meant...', 'Let me clarify...').",
    },
    character: {
      name: "Sam",
      roleEn: "Engineering Partner",
      roleEs: "Compañero de ingeniería",
      accent: "#e8a838",
      openingEn: "Okay, I'm laying one flat sheet of paper across the two books! That's what you meant, right?",
      openingEs: "Bien, voy a poner una hoja plana sobre los dos libros. Eso era lo que querías decir, ¿verdad?",
      followUpEn: "Oh! Folding it like an accordion makes sense—but why does folding hold more coins than flat paper?",
      followUpEs: "¡Ah! Doblarlo en acordeón tiene sentido, pero ¿por qué sostiene más monedas que el papel plano?",
      resolvedEn: "Got it! I'm folding the paper into triangle ridges right now. Thanks for clarifying—it held 18 coins!",
      resolvedEs: "¡Entendido! Ahora mismo lo doblo en triángulos. Gracias por aclarar: ¡sostuvo 18 monedas!",
    },
    vocabulary: [
      { word: "clarify", aliases: ["meant", "actually", "mean"], def: { en: "To explain something more clearly so someone understands.", es: "Explicar algo con más claridad para que otra persona entienda." }, example: { en: "Let me clarify: we should fold the paper first.", es: "Déjame aclarar: debemos doblar el papel primero." }, cognate: "aclarar" },
      { word: "fold", aliases: ["folded", "accordion", "triangle", "ridges"], def: { en: "To bend paper into strong creases or shapes.", es: "Doblar papel en pliegues o formas fuertes." }, example: { en: "Fold the paper into an accordion shape.", es: "Dobla el papel en forma de acordeón." }, cognate: "doblar" },
      { word: "support", aliases: ["strong", "stronger", "weight", "hold", "coins"], def: { en: "To hold up weight without bending.", es: "Sostener peso sin doblarse." }, example: { en: "The folds support more weight.", es: "Los pliegues sostienen más peso." }, cognate: "soportar" },
    ],
    scaffolds: {
      tier1: { en: "Actually, I meant we should ___ the paper instead of leaving it flat, because ___.", es: "En realidad, quise decir que debemos ___ el papel en vez de dejarlo plano, porque ___." },
      tier2: { en: "Politely correct Sam's flat-paper idea, say how to fold it, and explain how it holds weight.", es: "Corrige con amabilidad a Sam, di cómo doblarlo y explica cómo sostiene el peso." },
      tier3: { en: "Clarify your bridge design for Sam and explain the engineering reason behind it.", es: "Aclara tu diseño de puente para Sam y explica la razón de ingeniería." },
    },
    rubric: {
      contentConcepts: [
        { id: "fold", label: { en: "Folded/triangle structure", es: "Estructura doblada o en triángulos" }, keywords: ["fold", "folded", "accordion", "triangle", "ridge", "bend", "zig"], concernPrompt: { en: "Sam is still holding flat paper! Tell Sam specifically how to shape the paper.", es: "¡Sam sigue sosteniendo papel plano! Dile exactamente cómo doblarlo." }, hint: { en: "Tell Sam to fold the paper into an accordion or triangles.", es: "Dile a Sam que doble el papel en acordeón o triángulos." } },
        { id: "strength", label: { en: "Holds more weight", es: "Sostiene más peso" }, keywords: ["weight", "strong", "stronger", "hold", "support", "coins", "bend", "spread"], concernPrompt: { en: "Sam asks: Why will folding help the bridge work better than flat paper?", es: "Sam pregunta: ¿Por qué doblarlo ayudará más que el papel plano?" }, hint: { en: "Explain that folds make the bridge stronger and support more weight.", es: "Explica que los dobleces sostienen más peso." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "repair", label: { en: "Clarification phrase", es: "Frase de aclaración" }, markers: ["actually", "meant", "clarify", "instead", "not flat", "wait", "mean"], modelCue: { en: "Start with a polite repair phrase like 'Actually, I meant...' or 'Let me clarify...'.", es: "Empieza con una frase amable como 'Actually, I meant...' o 'Let me clarify...'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: Your friend thinks your art poster should use light yellow letters on white paper. Politely clarify what colors to use so everyone can read it from across the room.",
        es: "Nuevo escenario: Tu amigo quiere usar letras amarillo claro sobre papel blanco. Aclara con amabilidad qué colores usar para que todos puedan leerlo.",
      },
      expectedKeywords: ["actually", "clarify", "dark", "contrast", "read", "because"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  {
    id: "e35-library-helper",
    version: "1.0.0",
    system: "encounters",
    gradeBand: "3-5",
    widaCluster: "Grades 4–5",
    widaStandard: "ELD-SI.4-12.Inform.Expressive",
    keyLanguageUse: "Inform",
    languageExpectation: "Ask for and give specific details to solve a real-world information gap.",
    title: { en: "The Missing Exhibit Label", es: "La Etiqueta Perdida del Museo" },
    intro: {
      en: "Curator Maya lost the description card for a butterfly migration display. Give her the missing facts so she can print the right label for visitors.",
      es: "La curadora Maya perdió la ficha de la exhibición sobre la migración de mariposas. Dale los datos que faltan para imprimir la etiqueta correcta.",
    },
    purpose: {
      en: "Communicate accurate details about monarch migration (where they travel and why).",
      es: "Comunicar detalles precisos sobre la migración de la mariposa monarca (adónde viajan y por qué).",
    },
    contentObjective: {
      en: "Describe seasonal animal migration using habitat and weather evidence.",
      es: "Describir la migración estacional usando evidencia de hábitat y clima.",
    },
    languageObjective: {
      en: "Provide specific descriptive details and transition words in a partner conversation.",
      es: "Dar detalles descriptivos específicos y conectores en una conversación.",
    },
    character: {
      name: "Maya",
      roleEn: "Museum Curator",
      roleEs: "Curadora del museo",
      accent: "#0d7a74",
      openingEn: "Hi! Visitors arrive in five minutes and my monarch butterfly card is blank. Where do monarchs fly in autumn, and why do they leave?",
      openingEs: "¡Hola! Los visitantes llegan en cinco minutos y mi tarjeta de la mariposa monarca está vacía. ¿Adónde vuelan en otoño y por qué se van?",
      followUpEn: "Thanks! I wrote down their destination. Can you also explain why they cannot stay in the cold north?",
      followUpEs: "¡Gracias! Ya anoté su destino. ¿Puedes explicar también por qué no pueden quedarse en el norte frío?",
      resolvedEn: "Perfect—I just printed the exhibit label! Visitors will understand both the journey south to Mexico and why warmth matters.",
      resolvedEs: "¡Perfecto, acabo de imprimir la etiqueta! Los visitantes entenderán el viaje al sur hacia México y por qué importa el calor.",
    },
    vocabulary: [
      { word: "migrate", aliases: ["migration", "fly", "travel", "journey"], def: { en: "To travel to a different region when seasons change.", es: "Viajar a otra región cuando cambian las estaciones." }, example: { en: "Monarch butterflies migrate south in autumn.", es: "Las mariposas monarca migran al sur en otoño." }, cognate: "migrar" },
      { word: "winter", aliases: ["cold", "warm", "warmer", "freezing"], def: { en: "The coldest season of the year.", es: "La estación más fría del año." }, example: { en: "They leave before freezing winter weather arrives.", es: "Se van antes del invierno frío." }, cognate: "invierno" },
      { word: "survive", aliases: ["safe", "food", "nectar", "shelter"], def: { en: "To stay alive and healthy.", es: "Mantenerse vivo y saludable." }, example: { en: "Warm forests in Mexico help them survive.", es: "Los bosques templados de México las ayudan a sobrevivir." }, cognate: "sobrevivir" },
    ],
    scaffolds: {
      tier1: { en: "In autumn, monarch butterflies migrate ___ to ___ because ___.", es: "En otoño, las mariposas monarca migran ___ hacia ___ porque ___." },
      tier2: { en: "Give Maya two facts: (1) where they fly (south / Mexico) and (2) why (escape cold winter / survive).", es: "Dale a Maya dos datos: (1) adónde vuelan y (2) por qué." },
      tier3: { en: "Explain the monarch migration details Maya needs for the museum label.", es: "Explica los detalles de la migración para la etiqueta de Maya." },
    },
    rubric: {
      contentConcepts: [
        { id: "destination", label: { en: "Migration direction/place", es: "Dirección o destino" }, keywords: ["south", "mexico", "migrate", "warmer", "forest"], concernPrompt: { en: "Maya asks: Which direction or country should I put on the map?", es: "Maya pregunta: ¿Qué dirección o país debo poner en el mapa?" }, hint: { en: "Tell Maya they travel south to warmer forests in Mexico.", es: "Dile que viajan al sur hacia México." } },
        { id: "reason", label: { en: "Survival/temperature reason", es: "Razón de temperatura o supervivencia" }, keywords: ["cold", "winter", "warm", "survive", "freeze", "food"], concernPrompt: { en: "Maya asks: Why can't the butterflies stay where they spent the summer?", es: "Maya pregunta: ¿Por qué no pueden quedarse donde pasaron el verano?" }, hint: { en: "Explain that cold winter weather would keep them from surviving.", es: "Explica que el invierno frío no las dejaría sobrevivir." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "detail-connector", label: { en: "Informative connector", es: "Conector informativo" }, markers: ["because", "in autumn", "during", "so", "to survive", "in order"], modelCue: { en: "Connect where they fly and why using 'because' or 'in order to'.", es: "Conecta adónde vuelan y por qué usando 'because' o 'in order to'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: Write a two-sentence museum label explaining why some bears hibernate in winter.",
        es: "Nuevo escenario: Escribe una etiqueta de dos oraciones explicando por qué algunos osos hibernan en invierno.",
      },
      expectedKeywords: ["winter", "cold", "food", "sleep", "energy", "because"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  // ── 4. VOICE-TO-MEANING LABORATORY (3–5) ──────────────────────────────────────────────────
  {
    id: "v35-neighborhood-audio-guide",
    version: "1.0.0",
    system: "voice",
    gradeBand: "3-5",
    widaCluster: "Grade 3 / Grades 4–5",
    widaStandard: "ELD-LA.4-5.Inform.Expressive",
    keyLanguageUse: "Inform",
    languageExpectation: "Deliver a clear spoken description with a main idea, two details, and a helpful closing.",
    title: { en: "Neighborhood Audio Guide", es: "Guía de Audio del Vecindario" },
    intro: {
      en: "Listen to two different student audio guides. Rehearse privately, record your own guide to a favorite place at school or in your neighborhood, and revise to add a missing detail.",
      es: "Escucha dos guías de audio diferentes. Ensaya en privado, graba tu propia guía de un lugar favorito y revísala para agregar un detalle.",
    },
    purpose: {
      en: "Speak clearly so a visitor understands what the place is, what happens there, and why it matters.",
      es: "Habla con claridad para que un visitante entienda qué lugar es, qué pasa allí y por qué importa.",
    },
    contentObjective: {
      en: "Organize an oral informational guide with topic, two concrete details, and closing.",
      es: "Organizar una guía oral con tema, dos detalles concretos y cierre.",
    },
    languageObjective: {
      en: "Use clear speaking pacing, descriptive details, and listener-friendly transitions.",
      es: "Usar buen ritmo al hablar, detalles descriptivos y transiciones claras.",
    },
    models: [
      {
        labelEn: "Model A (Concise & Welcoming)",
        labelEs: "Modelo A (Breve y cordial)",
        text: "Welcome to our school library! First, you can borrow books in English and Spanish. Second, there is a quiet reading corner by the sunny window. Visit us whenever you want to explore a new story.",
      },
      {
        labelEn: "Model B (Descriptive & Detailed)",
        labelEs: "Modelo B (Descriptivo y detallado)",
        text: "Today I want to introduce you to our community park. It has a wide walking trail and tall shade trees where families gather. I recommend this park because everyone can play, rest, and enjoy nature together.",
      },
    ],
    vocabulary: [
      { word: "welcome", aliases: ["visit", "introduce"], def: { en: "A friendly greeting that invites a listener in.", es: "Un saludo amable para invitar a quien escucha." }, example: { en: "Welcome to our neighborhood library!", es: "¡Bienvenidos a nuestra biblioteca!" }, cognate: "bienvenida" },
      { word: "detail", aliases: ["feature", "favorite", "see", "hear"], def: { en: "A specific fact that helps listeners picture a place.", es: "Un dato específico que ayuda a imaginar un lugar." }, example: { en: "One detail visitors notice is the bright mural.", es: "Un detalle es el mural colorido." }, cognate: "detalle" },
      { word: "recommend", aliases: ["important", "matters", "love", "enjoy"], def: { en: "To suggest a place because it is helpful or enjoyable.", es: "Sugerir un lugar porque es útil o agradable." }, example: { en: "I recommend the park because it has shade.", es: "Recomiendo el parque porque tiene sombra." }, cognate: "recomendar" },
    ],
    scaffolds: {
      tier1: { en: "Welcome to ___. First, you can see ___. Also, people come here to ___. I recommend it because ___.", es: "Bienvenidos a ___. Primero, puedes ver ___. También, la gente viene a ___. Lo recomiendo porque ___." },
      tier2: { en: "Include: (1) name of place, (2) two specific details, (3) why a visitor should come.", es: "Incluye: (1) nombre del lugar, (2) dos detalles específicos, (3) por qué visitarlo." },
      tier3: { en: "Record or write your spoken audio guide with a clear opening, concrete details, and closing.", es: "Graba o escribe tu guía oral con inicio claro, detalles concretos y cierre." },
    },
    rubric: {
      contentConcepts: [
        { id: "place-id", label: { en: "Names the place clearly", es: "Nombra el lugar con claridad" }, keywords: ["welcome", "library", "park", "school", "garden", "gym", "room", "museum", "place", "center", "playground"], hint: { en: "Tell your listener the name of the place at the start.", es: "Di el nombre del lugar al principio." } },
        { id: "why-matters", label: { en: "Explains why it matters", es: "Explica por qué importa" }, keywords: ["because", "recommend", "enjoy", "learn", "play", "read", "together", "helpful", "important", "visit"], hint: { en: "Tell your listener why this place is special or worth visiting.", es: "Explica por qué vale la pena visitar este lugar." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "transitions", label: { en: "Listener-friendly transitions", es: "Transiciones claras" }, markers: ["first", "second", "also", "next", "welcome", "finally", "because"], modelCue: { en: "Use a signpost word like 'Welcome', 'First', or 'Also' to guide your listener.", es: "Usa palabras guía como 'Welcome', 'First' o 'Also'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: A new student just joined your class! Share a short spoken or written welcome explaining one important place in your school and how to use it.",
        es: "Nuevo escenario: ¡Un estudiante nuevo llegó a tu clase! Comparte una bienvenida breve explicando un lugar importante de tu escuela.",
      },
      expectedKeywords: ["welcome", "school", "can", "because", "help", "first"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  {
    id: "v35-weather-reporter",
    version: "1.0.0",
    system: "voice",
    gradeBand: "3-5",
    widaCluster: "Grades 4–5",
    widaStandard: "ELD-SC.4-5.Inform.Expressive",
    keyLanguageUse: "Inform",
    languageExpectation: "Present a clear weather advisory connecting forecast data to practical advice.",
    title: { en: "Junior Weather Broadcaster", es: "Presentador del Clima" },
    intro: {
      en: "Heavy rain and gusty wind are moving in before dismissal! Listen to the model forecasts, record your advisory, and revise for clarity.",
      es: "¡Se acerca lluvia fuerte y viento antes de la salida! Escucha los modelos, graba tu aviso y revísalo para mayor claridad.",
    },
    purpose: {
      en: "Report the weather conditions and advise families how to stay prepared.",
      es: "Informa las condiciones del clima y aconseja a las familias cómo prepararse.",
    },
    contentObjective: {
      en: "Connect weather observations (rain, wind, temperature) to safety preparation.",
      es: "Conectar observaciones del clima con medidas de preparación.",
    },
    languageObjective: {
      en: "Use modal advice verbs (should, bring, wear) and clear cause-effect links.",
      es: "Usar verbos de recomendación (should, bring, wear) y enlaces causa-efecto.",
    },
    models: [
      {
        labelEn: "Model A (Direct Advisory)",
        labelEs: "Modelo A (Aviso directo)",
        text: "Good afternoon! Rain and strong winds will arrive at 3:00 PM. Because sidewalks will be slippery, students should wear raincoats and walk carefully.",
      },
      {
        labelEn: "Model B (Step-by-Step)",
        labelEs: "Modelo B (Paso a paso)",
        text: "Here is today's dismissal forecast. First, temperatures will drop as dark clouds bring heavy rain. Therefore, families should bring umbrellas and allow extra travel time.",
      },
    ],
    vocabulary: [
      { word: "forecast", aliases: ["weather", "report"], def: { en: "A prediction of what the weather will be like.", es: "Predicción de cómo estará el clima." }, example: { en: "The afternoon forecast shows heavy rain.", es: "El pronóstico muestra lluvia fuerte." }, cognate: "pronóstico" },
      { word: "prepare", aliases: ["should", "bring", "wear", "umbrella", "coat"], def: { en: "To get ready ahead of time.", es: "Prepararse con anticipación." }, example: { en: "Bring a raincoat to prepare for the storm.", es: "Trae impermeable para prepararte." }, cognate: "preparar" },
      { word: "slippery", aliases: ["wind", "rain", "storm", "careful", "safe"], def: { en: "Wet and easy to slip on.", es: "Mojado y fácil de resbalar." }, example: { en: "Walk slowly on slippery sidewalks.", es: "Camina despacio en aceras resbalosas." }, cognate: "resbaloso" },
    ],
    scaffolds: {
      tier1: { en: "Today's forecast shows ___. Because ___, students and families should ___.", es: "El pronóstico de hoy muestra ___. Porque ___, los estudiantes y familias deben ___." },
      tier2: { en: "Include: (1) weather condition (rain/wind) and (2) clear safety advice (should/bring/wear).", es: "Incluye: (1) condición del clima y (2) consejo de seguridad." },
      tier3: { en: "Deliver a clear weather report linking the forecast to practical preparation.", es: "Presenta un informe claro conectando el pronóstico con la preparación." },
    },
    rubric: {
      contentConcepts: [
        { id: "condition", label: { en: "Weather condition named", es: "Condición del clima" }, keywords: ["rain", "wind", "storm", "cloud", "wet", "forecast", "cold"], hint: { en: "Name the weather that is arriving (rain, wind).", es: "Nombra el clima que llega (lluvia, viento)." } },
        { id: "advice", label: { en: "Actionable preparation advice", es: "Consejo práctico" }, keywords: ["should", "bring", "wear", "umbrella", "coat", "jacket", "careful", "safe", "prepare"], hint: { en: "Tell listeners what to bring or do to stay safe.", es: "Di a los oyentes qué traer o hacer para estar seguros." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "advisory-link", label: { en: "Cause-effect advisory connector", es: "Conector de causa y efecto" }, markers: ["because", "so", "therefore", "since", "should"], modelCue: { en: "Link the weather to your advice with 'because' or 'so'.", es: "Conecta el clima con tu consejo usando 'because' o 'so'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: Tomorrow will be 95°F and sunny during Field Day. Give a quick safety announcement with two tips.",
        es: "Nuevo escenario: Mañana hará 95°F y mucho sol en el Día de Campo. Da un aviso breve con dos consejos.",
      },
      expectedKeywords: ["hot", "sun", "water", "shade", "should", "drink"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  // ── 5. LANGUAGE DIRECTOR STUDIO (3–5) ─────────────────────────────────────────────────────
  {
    id: "d35-lost-compass",
    version: "1.0.0",
    system: "director",
    gradeBand: "3-5",
    widaCluster: "Grade 3 / Grades 4–5",
    widaStandard: "ELD-LA.4-5.Narrate.Expressive",
    keyLanguageUse: "Narrate",
    languageExpectation: "Develop an original narrative sequence using cause-and-effect expansions (because, but, so) and vivid description.",
    title: { en: "The Mystery of the Broken Compass", es: "El Misterio de la Brújula Rota" },
    intro: {
      en: "Direct a three-beat adventure story! Choose the setting and mood, sequence the scenes, and use Because / But / So to bring the story to life on stage.",
      es: "¡Dirige una historia de aventura en tres escenas! Elige el escenario y el ambiente, ordena las escenas y usa Because / But / So para darle vida.",
    },
    purpose: {
      en: "Direct a complete 3-beat story with a clear turning point and resolution.",
      es: "Dirige una historia completa de 3 escenas con giro y resolución.",
    },
    contentObjective: {
      en: "Structure a coherent narrative with opening, problem/turning point, and resolution.",
      es: "Estructurar una narrativa coherente con inicio, problema y resolución.",
    },
    languageObjective: {
      en: "Expand narrative sentences using TWR Because / But / So and sequence transitions.",
      es: "Ampliar oraciones narrativas usando Because / But / So y conectores de secuencia.",
    },
    settings: ["Misty Pine Trail", "Harbor Lighthouse", "Rooftop Observatory"],
    moods: ["bright", "sunset", "stormy"],
    twrFocus: { en: "TWR Strategy: Expand your turning point with BECAUSE, BUT, or SO.", es: "Estrategia TWR: Amplía el giro usando BECAUSE, BUT o SO." },
    starterBeats: [
      "First, Leo and Ava followed the trail toward the lighthouse.",
      "Suddenly, the compass needle spun wildly, but...",
      "Finally, they found their way back so...",
    ],
    vocabulary: [
      { word: "suddenly", aliases: ["then", "next", "unexpectedly"], def: { en: "Happening quickly without warning.", es: "Que sucede rápido y sin aviso." }, example: { en: "Suddenly, fog covered the trail.", es: "De repente, la niebla cubrió el sendero." }, cognate: "repentinamente" },
      { word: "noticed", aliases: ["saw", "discovered", "spotted"], def: { en: "Saw or paid close attention to a clue.", es: "Vio o prestó atención a una pista." }, example: { en: "Ava noticed the bright lighthouse beam.", es: "Ava notó la luz del faro." }, cognate: "notó" },
      { word: "resolved", aliases: ["solved", "finally", "safe", "found"], def: { en: "Found an ending that solved the problem.", es: "Encontró un final que resolvió el problema." }, example: { en: "Finally, they resolved the mystery together.", es: "Finalmente, resolvieron el misterio." }, cognate: "resolver" },
    ],
    scaffolds: {
      tier1: { en: "First, ___. Suddenly, ___ because ___, but ___. Finally, ___ so ___.", es: "Primero, ___. De repente, ___ porque ___, pero ___. Finalmente, ___ así que ___." },
      tier2: { en: "Include all 3 beats (opening, problem, ending) and use at least two of: because, but, so.", es: "Incluye las 3 escenas y usa al menos dos de: because, but, so." },
      tier3: { en: "Direct and revise your three-beat story with vivid verbs and cause-effect transitions.", es: "Dirige y revisa tu historia de tres escenas con verbos vívidos." },
    },
    rubric: {
      contentConcepts: [
        { id: "problem", label: { en: "Clear problem or turning point", es: "Problema o giro claro" }, keywords: ["compass", "lost", "fog", "spun", "broke", "problem", "storm", "dark", "stuck", "noticed"], hint: { en: "Make sure Beat 2 clearly shows the problem the characters face.", es: "Asegúrate de que la escena 2 muestre el problema." } },
        { id: "resolution", label: { en: "Clear story resolution", es: "Resolución clara" }, keywords: ["found", "solved", "safe", "home", "back", "light", "helped", "finally", "reached"], hint: { en: "Show how the characters solved the problem in Beat 3.", es: "Muestra cómo resolvieron el problema en la escena 3." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "twr-bbs", label: { en: "TWR Because / But / So expansion", es: "Expansión Because / But / So" }, markers: ["because", "but", "so"], modelCue: { en: "Expand one beat using 'because', 'but', or 'so' to connect cause and effect.", es: "Amplía una escena usando 'because', 'but' o 'so'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: Write a quick two-sentence mini-story about a robot that forgets a recipe, using 'but' and 'so'.",
        es: "Nuevo escenario: Escribe una mini historia de dos oraciones sobre un robot que olvida una receta, usando 'but' y 'so'.",
      },
      expectedKeywords: ["but", "so", "robot", "recipe", "made", "helped"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards + TWR" },
  },

  {
    id: "d35-time-capsule-story",
    version: "1.0.0",
    system: "director",
    gradeBand: "3-5",
    widaCluster: "Grades 4–5",
    widaStandard: "ELD-LA.4-5.Narrate.Expressive",
    keyLanguageUse: "Narrate",
    languageExpectation: "Combine related ideas and add sensory description to narrate a discovery.",
    title: { en: "The Schoolyard Time Capsule", es: "La Cápsula del Tiempo Escolar" },
    intro: {
      en: "Students digging a new flowerbed uncover a metal box from 1995! Direct the three scenes and combine ideas to show how the discovery connects past and present.",
      es: "¡Estudiantes descubren una caja de metal de 1995 en el patio! Dirige las tres escenas y combina ideas para conectar el pasado y el presente.",
    },
    purpose: {
      en: "Narrate the discovery with vivid details and combined sentences.",
      es: "Narra el descubrimiento con detalles vívidos y oraciones combinadas.",
    },
    contentObjective: {
      en: "Connect a historical artifact to the people who left it behind.",
      es: "Conectar un objeto histórico con las personas que lo dejaron.",
    },
    languageObjective: {
      en: "Combine related ideas using conjunctions (when, while, because, so) and descriptive words.",
      es: "Combinar ideas usando conjunciones (when, while, because, so) y adjetivos.",
    },
    settings: ["School Garden", "Old Gymnasium", "Community Library"],
    moods: ["bright", "sunset", "stormy"],
    twrFocus: { en: "TWR Strategy: Combine two short ideas using WHEN, WHILE, or BECAUSE.", es: "Estrategia TWR: Combina dos ideas cortas usando WHEN, WHILE o BECAUSE." },
    starterBeats: [
      "While digging near the oak tree, Maya's shovel hit something metal.",
      "Inside the rusty box, they found...",
      "Finally, the class decided to...",
    ],
    vocabulary: [
      { word: "artifact", aliases: ["photo", "letter", "note", "object", "box"], def: { en: "An object made or saved by people in the past.", es: "Un objeto hecho o guardado por personas del pasado." }, example: { en: "Each artifact told a story about 1995.", es: "Cada objeto contaba una historia de 1995." }, cognate: "artefacto" },
      { word: "curious", aliases: ["amazed", "excited", "surprised"], def: { en: "Eager to learn or discover more.", es: "Con ganas de aprender o descubrir más." }, example: { en: "The curious students opened the lid carefully.", es: "Los estudiantes curiosos abrieron la tapa." }, cognate: "curioso" },
      { word: "decade", aliases: ["past", "years", "future", "1995"], def: { en: "A period of ten years.", es: "Un período de diez años." }, example: { en: "The letter waited for three decades.", es: "La carta esperó tres décadas." }, cognate: "década" },
    ],
    scaffolds: {
      tier1: { en: "While ___, the students found ___. Inside, they saw ___ because ___. Finally, they ___.", es: "Mientras ___, encontraron ___. Adentro vieron ___ porque ___. Finalmente, ___." },
      tier2: { en: "Show what was inside the capsule, how students felt, and what they added for the future.", es: "Muestra qué había adentro, cómo se sintieron y qué agregaron para el futuro." },
      tier3: { en: "Direct all three beats with combined sentences and clear sensory details.", es: "Dirige las tres escenas con oraciones combinadas y detalles claros." },
    },
    rubric: {
      contentConcepts: [
        { id: "discovery", label: { en: "Artifact inside capsule", es: "Objeto dentro de la cápsula" }, keywords: ["letter", "photo", "map", "note", "artifact", "box", "found", "1995", "capsule"], hint: { en: "Describe what the students discovered inside the time capsule.", es: "Describe qué descubrieron dentro de la cápsula." } },
        { id: "future-action", label: { en: "Class response or ending", es: "Respuesta de la clase o cierre" }, keywords: ["shared", "museum", "display", "future", "new", "added", "wrote", "buried", "decided"], hint: { en: "Show what the class decided to do with the discovery.", es: "Muestra qué decidió hacer la clase." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "subordinate", label: { en: "Combined ideas (while / when / because)", es: "Ideas combinadas (while / when / because)" }, markers: ["while", "when", "because", "although", "so", "after"], modelCue: { en: "Combine two ideas using 'while', 'when', or 'because'.", es: "Combina dos ideas usando 'while', 'when' o 'because'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: If your class made a time capsule today, write two sentences using 'when' or 'because' describing one item you would include.",
        es: "Nuevo escenario: Si tu clase hiciera una cápsula del tiempo hoy, escribe dos oraciones usando 'when' o 'because' sobre un objeto que incluirías.",
      },
      expectedKeywords: ["when", "because", "future", "remember", "item", "photo", "letter", "school"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards + TWR" },
  },

  // ── 6. FUTURE PROBLEM-SOLVING COUNCIL (3–5) ───────────────────────────────────────────────
  {
    id: "c35-vacant-lot-council",
    version: "1.0.0",
    system: "council",
    gradeBand: "3-5",
    widaCluster: "Grade 3 / Grades 4–5",
    widaStandard: "ELD-SS.4-5.Argue.Expressive",
    keyLanguageUse: "Argue",
    languageExpectation: "Construct a supported recommendation weighing community evidence and revising after new information.",
    title: { en: "The Vacant Lot Decision Council", es: "Consejo del Terreno Vacío" },
    intro: {
      en: "Your neighborhood has one open corner lot. Three neighbors have different ideas—all of them are reasonable! Weigh the evidence, make your recommendation, then revise when a new fact arrives.",
      es: "Tu vecindario tiene un terreno vacío. Tres vecinos tienen ideas distintas y todas son válidas. Evalúa la evidencia, haz tu recomendación y ajústala cuando llegue un nuevo dato.",
    },
    purpose: {
      en: "Defend a community design choice with evidence and adapt when new information appears.",
      es: "Defiende una propuesta comunitaria con evidencia y ajústala ante nuevos datos.",
    },
    contentObjective: {
      en: "Evaluate competing community needs using evidence and compromise.",
      es: "Evaluar necesidades comunitarias usando evidencia y compromiso.",
    },
    languageObjective: {
      en: "State a claim, support it with evidence ('According to...', 'For example...'), and revise.",
      es: "Presentar una afirmación, apoyarla con evidencia y revisar.",
    },
    options: [
      { id: "park", labelEn: "Shaded Pocket Park", labelEs: "Parque con sombra", detailEn: "Adds 8 trees, benches, and a cool play path.", detailEs: "Agrega 8 árboles, bancos y un camino fresco." },
      { id: "garden", labelEn: "Food & Pollinator Garden", labelEs: "Jardín de alimentos y polinizadores", detailEn: "Grows fresh vegetables and flowers for bees.", detailEs: "Cultiva vegetales frescos y flores para abejas." },
      { id: "market", labelEn: "Weekend Book & Farm Stand", labelEs: "Puesto de libros y mercado", detailEn: "Gives families fresh produce and free books on Saturdays.", detailEs: "Ofrece frutas frescas y libros gratis los sábados." },
    ],
    stakeholders: [
      { name: "Ms. Ortiz (Elder)", concernEn: "Needs shady benches to rest during hot walks.", concernEs: "Necesita bancos con sombra para descansar.", keywords: ["shade", "bench", "rest", "tree", "cool", "elder", "sit"] },
      { name: "Coach Devon", concernEn: "Wants a safe, welcoming space where kids can gather after school.", concernEs: "Quiere un espacio seguro para los niños después de la escuela.", keywords: ["kids", "safe", "play", "families", "gather", "community", "books", "garden"] },
    ],
    twistEvidence: {
      en: "NEW EVIDENCE ARRIVED: The city engineer reports that heavy rain puddles in the center of the lot! Revise your plan to include drainage, rain gardens, or raised paths so your chosen design still works.",
      es: "NUEVA EVIDENCIA: ¡La ingeniera informa que la lluvia forma charcos en el centro del terreno! Revisa tu plan para incluir drenaje, jardines de lluvia o caminos elevados.",
    },
    twistKeywords: ["rain", "drain", "puddle", "raised", "water", "flood", "garden", "path"],
    vocabulary: [
      { word: "evidence", aliases: ["fact", "shows", "report"], def: { en: "Facts that help prove why a plan is smart.", es: "Datos que ayudan a demostrar por qué un plan funciona." }, example: { en: "One piece of evidence is that seniors need shade.", es: "Una evidencia es que los adultos mayores necesitan sombra." }, cognate: "evidencia" },
      { word: "community", aliases: ["neighbors", "everyone", "families"], def: { en: "All the people who live and work in a neighborhood.", es: "Todas las personas que viven en un vecindario." }, example: { en: "This plan helps the whole community.", es: "Este plan ayuda a toda la comunidad." }, cognate: "comunidad" },
      { word: "compromise", aliases: ["combine", "both", "also", "add"], def: { en: "A solution that includes ideas from more than one group.", es: "Una solución que incluye ideas de varios grupos." }, example: { en: "We can compromise by adding benches next to the garden.", es: "Podemos llegar a un compromiso agregando bancos." }, cognate: "compromiso" },
    ],
    scaffolds: {
      tier1: { en: "I recommend the ___ because ___. This helps neighbors like ___ by ___. To handle the rain puddles, we can add ___.", es: "Recomiendo ___ porque ___. Esto ayuda a vecinos como ___ al ___. Para la lluvia, podemos agregar ___." },
      tier2: { en: "State your choice, support it with evidence for at least one neighbor, and adapt for the rain twist.", es: "Di tu elección, apóyala con evidencia para un vecino y adapta el plan para la lluvia." },
      tier3: { en: "Write a persuasive council recommendation that addresses community needs and the drainage update.", es: "Escribe una recomendación persuasiva que responda a los vecinos y al drenaje." },
    },
    rubric: {
      contentConcepts: [
        { id: "claim", label: { en: "Clear recommendation", es: "Recomendación clara" }, keywords: ["park", "garden", "market", "stand", "recommend", "choose", "best", "plan"], hint: { en: "State which option (or combination) you recommend.", es: "Di qué opción recomiendas." } },
        { id: "stakeholder", label: { en: "Addresses neighbor needs/evidence", es: "Responde a necesidades de vecinos" }, keywords: ["shade", "bench", "kids", "safe", "families", "fresh", "books", "trees", "rain", "drain", "raised", "community"], hint: { en: "Connect your choice to a neighbor's need or the new rain evidence.", es: "Conecta tu elección con la necesidad de un vecino o la lluvia." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "claim-evidence", label: { en: "Argumentative evidence markers", es: "Marcadores de argumento" }, markers: ["recommend", "because", "evidence", "for example", "helps", "shows", "however", "also"], modelCue: { en: "Support your claim with 'because' or 'for example'.", es: "Apoya tu afirmación con 'because' o 'for example'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: Your class won $100 for either new board games or classroom plants. Make a recommendation with one piece of evidence and one way to include everyone.",
        es: "Nuevo escenario: Tu clase ganó $100 para juegos de mesa o plantas. Haz una recomendación con una evidencia y una idea para incluir a todos.",
      },
      expectedKeywords: ["recommend", "because", "games", "plants", "class", "everyone"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  {
    id: "c35-school-cafeteria",
    version: "1.0.0",
    system: "council",
    gradeBand: "3-5",
    widaCluster: "Grades 4–5",
    widaStandard: "ELD-SS.4-5.Argue.Expressive",
    keyLanguageUse: "Argue",
    languageExpectation: "Defend a practical school improvement using evidence and revising for resource limits.",
    title: { en: "Zero-Waste Cafeteria Council", es: "Consejo de Cafetería Cero Desperdicio" },
    intro: {
      en: "Too much untouched food and plastic ends up in the cafeteria trash. Review the options, persuade the school council, and adjust when a new schedule fact arrives.",
      es: "Demasiada comida y plástico termina en la basura de la cafetería. Revisa las opciones, convence al consejo y ajusta tu plan ante un nuevo dato.",
    },
    purpose: {
      en: "Recommend a waste-reduction plan backed by evidence.",
      es: "Recomienda un plan para reducir residuos apoyado en evidencia.",
    },
    contentObjective: {
      en: "Compare practical sustainability solutions under school constraints.",
      es: "Comparar soluciones sostenibles con límites reales de la escuela.",
    },
    languageObjective: {
      en: "Use persuasive claim and reason frames ('I propose...', 'One reason is...').",
      es: "Usar estructuras de propuesta y razón ('I propose...', 'One reason is...').",
    },
    options: [
      { id: "share", labelEn: "Share Table", labelEs: "Mesa para compartir", detailEn: "Students place sealed fruit or milk they won't eat for others.", detailEs: "Estudiantes dejan fruta o leche sellada para otros." },
      { id: "compost", labelEn: "Compost Bins", labelEs: "Contenedores de composta", detailEn: "Food scraps turn into soil for the school garden.", detailEs: "Los restos de comida se vuelven tierra para el jardín." },
      { id: "reusable", labelEn: "Reusable Trays", labelEs: "Bandejas reutilizables", detailEn: "Replaces 400 foam trays every single day.", detailEs: "Reemplaza 400 bandejas desechables cada día." },
    ],
    stakeholders: [
      { name: "Chef Marcus", concernEn: "Needs a simple routine that stays clean and fast during lunch.", concernEs: "Necesita una rutina limpia y rápida durante el almuerzo.", keywords: ["clean", "fast", "simple", "easy", "sealed", "bins", "routine", "helpers"] },
      { name: "Green Club", concernEn: "Wants to cut daily landfill trash by at least half.", concernEs: "Quiere reducir la basura diaria al menos a la mitad.", keywords: ["trash", "waste", "garden", "soil", "trays", "plastic", "foam", "less", "food"] },
    ],
    twistEvidence: {
      en: "NEW EVIDENCE ARRIVED: Lunch periods are only 22 minutes long! Revise your recommendation to explain how students can sort or share quickly without causing a long line.",
      es: "NUEVA EVIDENCIA: ¡El almuerzo dura solo 22 minutos! Revisa tu plan para explicar cómo ordenar o compartir rápido sin hacer filas largas.",
    },
    twistKeywords: ["quick", "fast", "sign", "helper", "line", "minute", "label", "color", "easy"],
    vocabulary: [
      { word: "reduce", aliases: ["less", "cut", "lower"], def: { en: "To make the amount of waste smaller.", es: "Hacer más pequeña la cantidad de basura." }, example: { en: "Reusable trays reduce daily trash.", es: "Las bandejas reutilizables reducen la basura." }, cognate: "reducir" },
      { word: "propose", aliases: ["recommend", "suggest", "plan"], def: { en: "To offer a clear plan for a group to consider.", es: "Ofrecer un plan claro a un grupo." }, example: { en: "I propose starting a share table.", es: "Propongo empezar una mesa para compartir." }, cognate: "proponer" },
      { word: "routine", aliases: ["simple", "fast", "signs", "helpers"], def: { en: "Clear steps everyone follows the same way.", es: "Pasos claros que todos siguen igual." }, example: { en: "Color-coded signs make the routine fast.", es: "Los carteles de colores hacen rápida la rutina." }, cognate: "rutina" },
    ],
    scaffolds: {
      tier1: { en: "I propose ___ because it reduces ___. To keep the 22-minute lunch fast, we can ___.", es: "Propongo ___ porque reduce ___. Para mantener rápido el almuerzo de 22 minutos, podemos ___." },
      tier2: { en: "Include: your chosen plan, how it cuts waste, and how it stays fast during lunch.", es: "Incluye: tu plan, cómo reduce basura y cómo funciona rápido." },
      tier3: { en: "Persuade the council with evidence addressing both waste reduction and lunch speed.", es: "Convence al consejo con evidencia sobre residuos y rapidez." },
    },
    rubric: {
      contentConcepts: [
        { id: "solution", label: { en: "Clear waste-reduction plan", es: "Plan claro contra desperdicio" }, keywords: ["share", "compost", "reusable", "tray", "bins", "table", "propose", "recommend"], hint: { en: "Name which cafeteria plan you propose.", es: "Nombra qué plan de cafetería propones." } },
        { id: "impact", label: { en: "Waste or speed evidence", es: "Evidencia de basura o rapidez" }, keywords: ["waste", "trash", "food", "garden", "400", "fast", "quick", "clean", "sign", "line", "helper"], hint: { en: "Explain how your plan cuts waste or keeps the lunch line moving.", es: "Explica cómo reduce la basura o agiliza la fila." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "persuade", label: { en: "Persuasive claim + reason", es: "Afirmación y razón persuasiva" }, markers: ["propose", "recommend", "because", "reduces", "one reason", "for example"], modelCue: { en: "Use 'I propose...' or 'because' to connect your plan to its benefit.", es: "Usa 'I propose...' o 'because'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: Your classroom goes through too much scrap paper. Propose one easy routine to reuse paper and explain why it works.",
        es: "Nuevo escenario: Tu salón gasta demasiado papel. Propón una rutina sencilla para reutilizarlo y explica por qué funciona.",
      },
      expectedKeywords: ["propose", "reuse", "bin", "paper", "because", "easy"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },
];
