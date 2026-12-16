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
      en: "Neighbors want a new garden. They do not agree on where to put it. Find the clues. Then write your plan and watch the neighborhood change.",
      es: "Los vecinos quieren un jardín nuevo. No están de acuerdo sobre dónde ponerlo. Busca las pistas. Luego escribe tu plan y mira cómo cambia el vecindario.",
    },
    purpose: {
      en: "Tell where to put the garden. Tell how everyone can get there safely.",
      es: "Di dónde poner el jardín. Di cómo todos pueden llegar de forma segura.",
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
      { id: "sun", labelEn: "South Clearing", labelEs: "Claro del sur", clueEn: "This spot gets 7 hours of sun every day. That is great for vegetables.", clueEs: "Este lugar recibe 7 horas de sol al día. Es muy bueno para las verduras." },
      { id: "wall", labelEn: "North Wall", labelEs: "Muro norte", clueEn: "A tall brick building blocks the sun. This spot gets only 2 hours of sun.", clueEs: "Un edificio alto de ladrillo tapa el sol. Este lugar recibe solo 2 horas de sol." },
      { id: "curb", labelEn: "Sidewalk Curb", labelEs: "Borde de la acera", clueEn: "Ms. Rivera uses a wheelchair. She needs a wide ramp or a smooth path to get to the south clearing.", clueEs: "La Sra. Rivera usa silla de ruedas. Necesita una rampa ancha o un camino liso para llegar al claro del sur." },
    ],
    vocabulary: [
      { word: "sunlight", aliases: ["sun", "sunny"], def: { en: "Light from the sun that helps plants make food.", es: "Luz del sol que ayuda a las plantas a producir alimento." }, example: { en: "The south side receives seven hours of sunlight.", es: "El lado sur recibe siete horas de luz solar." }, cognate: "luz solar" },
      { word: "accessible", aliases: ["ramp", "wheelchair", "path"], def: { en: "Easy and safe for every person to enter and use.", es: "Fácil y seguro para que todas las personas puedan entrar y usarlo." }, example: { en: "A wide ramp makes the garden accessible for wheelchairs.", es: "Una rampa ancha hace que el jardín sea accesible." }, cognate: "accesible" },
      { word: "location", aliases: ["place", "spot", "south"], def: { en: "The exact place where something is built.", es: "El lugar exacto donde se construye algo." }, example: { en: "The sunny clearing is the best location for beds.", es: "El claro soleado es la mejor ubicación." }, cognate: "ubicación" },
    ],
    scaffolds: {
      tier1: { en: "We should place the garden in the ___ because ___. To make it accessible for everyone, we need ___ so that ___.", es: "Debemos poner el jardín en ___ porque ___. Para que sea accesible, necesitamos ___." },
      tier2: { en: "Tell three things: the best place, why (because of the sun) and how a wheelchair gets there (ramp or path).", es: "Di tres cosas: el mejor lugar, por qué (por el sol) y cómo llega una silla de ruedas (rampa o camino)." },
      tier3: { en: "Explain where the garden goes and how everyone gets there. Use the clues.", es: "Explica dónde va el jardín y cómo llegan todos. Usa las pistas." },
    },
    rubric: {
      contentConcepts: [
        {
          id: "sunlight",
          label: { en: "Sunny south location", es: "Ubicación soleada al sur" },
          keywords: ["sun", "sunny", "sunlight", "south", "clearing", "7 hours", "seven hours"],
          worldEffect: { en: "Garden beds sprout in the sunny south clearing!", es: "¡Las camas del jardín brotan en el claro soleado!" },
          concernPrompt: { en: "Where should the garden go so the plants get enough sunlight?", es: "¿Dónde debe ir el jardín para que las plantas reciban suficiente sol?" },
          hint: { en: "Look at two clues: South Clearing and North Wall. Which one gets more sun?", es: "Mira dos pistas: Claro del sur y Muro norte. ¿Cuál recibe más sol?" },
        },
        {
          id: "accessibility",
          label: { en: "Accessible path or ramp", es: "Camino o rampa accesible" },
          keywords: ["ramp", "path", "wheelchair", "accessible", "wide", "smooth", "everyone"],
          worldEffect: { en: "A wide accessible ramp connects the sidewalk to the garden!", es: "¡Una rampa ancha conecta la acera con el jardín!" },
          concernPrompt: { en: "Mateo asks: The plants have sun. How will Ms. Rivera get there in her wheelchair? Add that to your plan.", es: "Mateo pregunta: Las plantas tienen sol. ¿Cómo llegará la Sra. Rivera en su silla de ruedas? Agrégalo a tu plan." },
          hint: { en: "The curb is too high. Tell how to fix it so everyone can get in.", es: "El borde de la acera es muy alto. Di cómo arreglarlo para que todos puedan entrar." },
        },
      ],
      misconceptions: [
        {
          id: "shaded-wall",
          label: { en: "Placing garden in deep shade", es: "Poner el jardín en sombra" },
          triggers: ["north wall", "put it in the shade", "shaded wall is best"],
          modelCounterEvidence: { en: "The North Wall gets only 2 hours of sun. Vegetables cannot grow well there.", es: "El muro norte recibe solo 2 horas de sol. Las verduras no crecen bien allí." },
          repairPrompt: { en: "Read the North Wall and South Clearing clues again. Then change where the garden goes.", es: "Lee otra vez las pistas del muro norte y del claro del sur. Luego cambia el lugar del jardín." },
        },
      ],
      languageFeatures: [
        {
          id: "causal",
          label: { en: "Joining words (because / so)", es: "Palabras para unir ideas (because / so)" },
          markers: ["because", "so", "since", "therefore", "helps", "allows"],
          modelCue: { en: "Give your reason. Use 'because' or 'so that'.", es: "Da tu razón. Usa 'because' o 'so that'." },
        },
      ],
    },
    transferTask: {
      prompt: {
        en: "New place: Your school wants a reading bench outside. One corner is noisy because of the buses. The other corner is quiet, under a tree, with a paved path. Where should the bench go? Tell why.",
        es: "Nuevo lugar: Tu escuela quiere un banco de lectura afuera. Una esquina es ruidosa por los autobuses. La otra es tranquila, bajo un árbol, con un camino pavimentado. ¿Dónde debe ir el banco? Di por qué.",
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
      en: "The coral is losing its color. Read the reef clues. Then tell the crew how to use the sensor and keep the coral safe.",
      es: "El coral está perdiendo su color. Lee las pistas del arrecife. Luego dile a la tripulación cómo usar el sensor y proteger el coral.",
    },
    purpose: {
      en: "Tell the crew which tool to use and how to protect the warm reef.",
      es: "Di a la tripulación qué herramienta usar y cómo proteger el arrecife caliente.",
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
      { id: "reef", labelEn: "Pale Coral", labelEs: "Coral pálido", clueEn: "Warm water hurts coral. The coral loses its color.", clueEs: "El agua caliente le hace daño al coral. El coral pierde su color." },
      { id: "buoy", labelEn: "Sensor Buoy", labelEs: "Boya con sensor", clueEn: "A temperature sensor shows when the water gets hot fast.", clueEs: "Un sensor de temperatura muestra cuándo el agua se calienta rápido." },
      { id: "boats", labelEn: "Boat Zone", labelEs: "Zona de barcos", clueEn: "Boats cannot drop anchors in this zone. That keeps the coral safe while it gets better.", clueEs: "Los barcos no pueden echar anclas en esta zona. Así el coral está a salvo mientras se recupera." },
    ],
    vocabulary: [
      { word: "sensor", aliases: ["buoy", "measure"], def: { en: "A tool that measures changes like heat or light.", es: "Una herramienta que mide cambios como calor o luz." }, example: { en: "First, deploy the temperature sensor near the reef.", es: "Primero, coloca el sensor de temperatura." }, cognate: "sensor" },
      { word: "temperature", aliases: ["warm", "heat", "hot"], def: { en: "How hot or cold the water is.", es: "Qué tan caliente o fría está el agua." }, example: { en: "High water temperature harms the coral.", es: "La temperatura alta daña el coral." }, cognate: "temperatura" },
      { word: "protect", aliases: ["safe", "zone", "no-anchor", "shade"], def: { en: "To keep a living habitat safe from harm.", es: "Mantener un hábitat vivo a salvo de daños." }, example: { en: "Next, create a protected zone so boats stay away.", es: "Luego, crea una zona protegida." }, cognate: "proteger" },
    ],
    scaffolds: {
      tier1: { en: "First, the crew should deploy a ___ to measure ___. Next, we must protect the coral by ___.", es: "Primero, la tripulación debe colocar un ___ para medir ___. Luego, debemos proteger el coral ___." },
      tier2: { en: "Tell two things: (1) what the sensor measures and (2) how the safe zone helps the coral.", es: "Di dos cosas: (1) qué mide el sensor y (2) cómo ayuda al coral la zona protegida." },
      tier3: { en: "Write a report for Dr. Lin with two steps. Tell how to check the water and how to protect the reef.", es: "Escribe un informe de dos pasos para la Dra. Lin. Di cómo revisar el agua y cómo proteger el arrecife." },
    },
    rubric: {
      contentConcepts: [
        {
          id: "sensor",
          label: { en: "Temperature sensor monitoring", es: "Monitoreo con sensor de temperatura" },
          keywords: ["sensor", "temperature", "measure", "track", "warm", "heat", "buoy"],
          worldEffect: { en: "The underwater temperature sensor drops into place and begins streaming readings!", es: "¡El sensor submarino se activa y mide la temperatura!" },
          concernPrompt: { en: "Dr. Lin asks: How will we know when the water is too warm?", es: "Dra. Lin pregunta: ¿Cómo sabremos cuándo el agua está demasiado caliente?" },
          hint: { en: "Name the tool that measures water temperature.", es: "Nombra la herramienta que mide la temperatura del agua." },
        },
        {
          id: "protect",
          label: { en: "Coral protection action", es: "Acción para proteger el coral" },
          keywords: ["protect", "zone", "anchor", "boat", "safe", "shield", "damage"],
          worldEffect: { en: "The protected reef zone activates and coral colors begin recovering!", es: "¡La zona protegida se activa y el coral empieza a recuperarse!" },
          concernPrompt: { en: "Dr. Lin asks: Now we can measure the heat. How do we stop boats from hurting the reef?", es: "Dra. Lin pregunta: Ya podemos medir el calor. ¿Cómo evitamos que los barcos dañen el arrecife?" },
          hint: { en: "Read the Boat Zone clue. How does it keep the coral safe?", es: "Lee la pista de la zona de barcos. ¿Cómo protege el coral?" },
        },
      ],
      misconceptions: [],
      languageFeatures: [
        {
          id: "sequence",
          label: { en: "Order words (first, next, then)", es: "Palabras de orden (first, next, then)" },
          markers: ["first", "next", "then", "also", "finally", "second"],
          modelCue: { en: "Put your two steps in order. Use 'First' and 'Next'.", es: "Pon tus dos pasos en orden. Usa 'First' y 'Next'." },
        },
      ],
    },
    transferTask: {
      prompt: {
        en: "New place: A pond has trash and muddy water. Tell a park ranger two steps: one tool to test the water and one way to protect the pond.",
        es: "Nuevo lugar: Un estanque tiene basura y agua con lodo. Di a un guardaparque dos pasos: una herramienta para probar el agua y una forma de proteger el estanque.",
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
      en: "Change the water and the sunlight. Watch the plant. Then tell what helped it grow best.",
      es: "Cambia el agua y la luz del sol. Mira la planta. Luego di qué la ayudó a crecer mejor.",
    },
    purpose: {
      en: "Test the water and the sunlight. Tell what happened and why.",
      es: "Prueba el agua y la luz del sol. Di qué pasó y por qué.",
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
      tier2: { en: "Tell how the plant's height changed. Name the water and the sunlight. Then tell why.", es: "Di cómo cambió la altura de la planta. Nombra el agua y la luz del sol. Luego di por qué." },
      tier3: { en: "Explain how water and sunlight changed the plant's height. Use numbers from your test.", es: "Explica cómo el agua y la luz del sol cambiaron la altura de la planta. Usa números de tu prueba." },
    },
    rubric: {
      contentConcepts: [
        {
          id: "water-effect",
          label: { en: "What water did", es: "Qué hizo el agua" },
          keywords: ["water", "roots", "moisture", "overwater", "dry"],
          hint: { en: "Tell what happened when you moved the water slider.", es: "Di qué pasó cuando moviste el control del agua." },
        },
        {
          id: "sun-effect",
          label: { en: "What sunlight did", es: "Qué hizo la luz del sol" },
          keywords: ["sun", "sunlight", "light", "energy", "leaves"],
          hint: { en: "Tell how sunlight changed the plant's height.", es: "Di cómo la luz del sol cambió la altura de la planta." },
        },
      ],
      misconceptions: [
        {
          id: "no-sun",
          label: { en: "Plants grow better without sunlight", es: "Las plantas crecen mejor sin sol" },
          triggers: ["no sunlight helps", "less sun makes it taller", "zero water grows"],
          modelCounterEvidence: { en: "Look at the plant. When sunlight goes near 0%, the plant is shorter than 10 cm.", es: "Mira la planta. Cuando la luz del sol baja casi a 0%, la planta mide menos de 10 cm." },
          repairPrompt: { en: "Test more sunlight (70–80%). Then change your answer.", es: "Prueba más luz del sol (70–80%). Luego cambia tu respuesta." },
        },
      ],
      languageFeatures: [
        {
          id: "causal-sim",
          label: { en: "Words that tell why (when / because / so)", es: "Palabras que dicen por qué (when / because / so)" },
          markers: ["because", "when", "if", "causes", "so", "therefore"],
          modelCue: { en: "Tell how the sliders changed the plant. Use 'when' or 'because'.", es: "Di cómo los controles cambiaron la planta. Usa 'when' o 'because'." },
        },
      ],
    },
    transferTask: {
      prompt: {
        en: "New plant: A fern is in a dark closet. Its soil is too wet. Tell a classmate why it is drooping. Then give two changes that can help it.",
        es: "Nueva planta: Un helecho está en un armario oscuro. Su tierra está demasiado mojada. Di a un compañero por qué está caído. Luego da dos cambios que pueden ayudarlo.",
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
      en: "The playground gets to 110°F at recess! Test shade and light-colored ground until it is safe (88°F or cooler). Then tell what worked.",
      es: "¡El patio llega a 110°F en el recreo! Prueba sombra y suelo de color claro hasta que sea seguro (88°F o menos). Luego di qué funcionó.",
    },
    purpose: {
      en: "Make the playground cooler. Tell which changes worked best.",
      es: "Enfría el patio. Di qué cambios funcionaron mejor.",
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
    predictionPrompt: { en: "Which do you think will cool the playground more: more shade or lighter ground?", es: "¿Qué crees que enfriará más el patio: más sombra o un suelo más claro?" },
    vocabulary: [
      { word: "shade", aliases: ["canopy", "trees", "cover"], def: { en: "A cooler area where direct sunlight is blocked.", es: "Un área más fresca donde se bloquea el sol directo." }, example: { en: "Adding 70% shade lowered the playground heat.", es: "Agregar 70% de sombra bajó el calor." }, cognate: "sombra" },
      { word: "reflect", aliases: ["reflective", "light color", "lighter", "paint"], def: { en: "To bounce sunlight away instead of soaking up heat.", es: "Rebotar la luz del sol en lugar de absorber calor." }, example: { en: "Light surfaces reflect sunlight away.", es: "Las superficies claras reflejan el sol." }, cognate: "reflejar" },
      { word: "temperature", aliases: ["degrees", "cooler", "heat", "hot"], def: { en: "A measure of how hot or cool a surface is.", es: "Medida de qué tan caliente o fresca está una superficie." }, example: { en: "The temperature dropped to 84 degrees.", es: "La temperatura bajó a 84 grados." }, cognate: "temperatura" },
    ],
    scaffolds: {
      tier1: { en: "Adding ___% shade and ___% light surface lowered the temperature to ___°F because ___.", es: "Agregar ___% de sombra y ___% de superficie clara bajó la temperatura a ___°F porque ___." },
      tier2: { en: "Tell three things: what you changed (shade and light ground), the new temperature and why it got cooler.", es: "Di tres cosas: qué cambiaste (sombra y suelo claro), la nueva temperatura y por qué se enfrió." },
      tier3: { en: "Explain how your choices cooled the playground below 88°F. Use numbers.", es: "Explica cómo tus decisiones enfriaron el patio a menos de 88°F. Usa números." },
    },
    rubric: {
      contentConcepts: [
        { id: "shade", label: { en: "Shade blocks sun", es: "La sombra bloquea el sol" }, keywords: ["shade", "canopy", "tree", "block", "cover"], hint: { en: "Tell how shade changed the temperature.", es: "Di cómo la sombra cambió la temperatura." } },
        { id: "surface", label: { en: "Light surface reflects heat", es: "La superficie clara refleja calor" }, keywords: ["reflect", "light", "surface", "paint", "lighter", "cooler", "degrees", "88"], hint: { en: "Tell what the light-colored ground did to the temperature.", es: "Di qué le hizo el suelo claro a la temperatura." } },
      ],
      misconceptions: [
        {
          id: "dark-cools",
          label: { en: "Dark pavement cools surfaces", es: "El pavimento oscuro enfría" },
          triggers: ["dark asphalt is cooler", "black pavement reflects"],
          modelCounterEvidence: { en: "Look at the test. Dark ground takes in heat and stays above 105°F.", es: "Mira la prueba. El suelo oscuro absorbe el calor y se queda a más de 105°F." },
          repairPrompt: { en: "Move Light Reflective Surface up to 60%. Then change your answer.", es: "Sube la superficie clara reflectante a 60%. Luego cambia tu respuesta." },
        },
      ],
      languageFeatures: [
        { id: "compare", label: { en: "Words that compare or tell why", es: "Palabras que comparan o dicen por qué" }, markers: ["cooler", "lower", "reduces", "because", "less", "drops", "dropped"], modelCue: { en: "Use a word like 'cooler', 'lowered' or 'because'.", es: "Usa una palabra como 'cooler', 'lowered' o 'because'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New place: A bus stop has a dark metal bench in the hot sun. Tell two ways to make it safer on hot days.",
        es: "Nuevo lugar: Una parada de autobús tiene un banco de metal oscuro al sol. Di dos formas de hacerla más segura en días de calor.",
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
      en: "Sam did not hear your bridge plan right. Sam is about to build it with flat paper! Tell Sam what you meant so the bridge will work.",
      es: "Sam no oyó bien tu plan del puente. ¡Va a construirlo con papel plano! Dile lo que quisiste decir para que el puente funcione.",
    },
    purpose: {
      en: "Help Sam understand. Tell why folded paper holds more weight.",
      es: "Ayuda a Sam a entender. Di por qué el papel doblado sostiene más peso.",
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
      tier2: { en: "Be polite. Tell Sam not to use flat paper, how to fold it and why folds hold more weight.", es: "Sé amable. Dile a Sam que no use papel plano, cómo doblarlo y por qué los dobleces sostienen más peso." },
      tier3: { en: "Make your bridge plan clear for Sam. Explain why it works.", es: "Haz que tu plan sea claro para Sam. Explica por qué funciona." },
    },
    rubric: {
      contentConcepts: [
        { id: "fold", label: { en: "Folded/triangle structure", es: "Estructura doblada o en triángulos" }, keywords: ["fold", "folded", "accordion", "triangle", "ridge", "bend", "zig"], concernPrompt: { en: "Sam is still holding flat paper! Tell Sam what shape to make.", es: "¡Sam todavía tiene papel plano! Dile qué forma debe hacer." }, hint: { en: "Tell Sam to fold the paper into an accordion or triangles.", es: "Dile a Sam que doble el papel en acordeón o triángulos." } },
        { id: "strength", label: { en: "Holds more weight", es: "Sostiene más peso" }, keywords: ["weight", "strong", "stronger", "hold", "support", "coins", "bend", "spread"], concernPrompt: { en: "Sam asks: Why is folded paper better than flat paper?", es: "Sam pregunta: ¿Por qué el papel doblado es mejor que el papel plano?" }, hint: { en: "Tell Sam that folds make the bridge stronger, so it holds more weight.", es: "Dile a Sam que los dobleces hacen el puente más fuerte y sostiene más peso." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "repair", label: { en: "Polite words that make your idea clear", es: "Palabras amables para aclarar tu idea" }, markers: ["actually", "meant", "clarify", "instead", "not flat", "wait", "mean"], modelCue: { en: "Start with polite words like 'Actually, I meant...' or 'Let me clarify...'.", es: "Empieza con palabras amables como 'Actually, I meant...' o 'Let me clarify...'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New problem: Your friend wants to write light yellow letters on white paper. Nobody across the room can read that. Politely tell your friend which colors to use and why.",
        es: "Nuevo problema: Tu amigo quiere escribir letras amarillas claras en papel blanco. Nadie las puede leer desde lejos. Dile con amabilidad qué colores usar y por qué.",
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
      en: "Maya works at the museum. She lost the card for the butterfly display. Give her the facts so she can print a new one.",
      es: "Maya trabaja en el museo. Perdió la tarjeta de la exhibición de mariposas. Dale los datos para que imprima una nueva.",
    },
    purpose: {
      en: "Tell Maya where monarch butterflies travel and why.",
      es: "Di a Maya adónde viajan las mariposas monarca y por qué.",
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
      tier2: { en: "Give Maya two facts: (1) where they fly (south, to Mexico) and (2) why (to live through the cold winter).", es: "Da a Maya dos datos: (1) adónde vuelan (al sur, a México) y (2) por qué (para sobrevivir al invierno frío)." },
      tier3: { en: "Explain where the monarchs go and why. Maya will put your words on the museum card.", es: "Explica adónde van las monarcas y por qué. Maya pondrá tus palabras en la tarjeta del museo." },
    },
    rubric: {
      contentConcepts: [
        { id: "destination", label: { en: "Where they fly", es: "Adónde vuelan" }, keywords: ["south", "mexico", "migrate", "warmer", "forest"], concernPrompt: { en: "Maya asks: Where do the butterflies go? Which country should I put on the map?", es: "Maya pregunta: ¿Adónde van las mariposas? ¿Qué país pongo en el mapa?" }, hint: { en: "Tell Maya they travel south to warmer forests in Mexico.", es: "Dile que viajan al sur hacia México." } },
        { id: "reason", label: { en: "Why they fly there", es: "Por qué vuelan allí" }, keywords: ["cold", "winter", "warm", "survive", "freeze", "food"], concernPrompt: { en: "Maya asks: Why do the butterflies leave their summer home?", es: "Maya pregunta: ¿Por qué las mariposas dejan su hogar de verano?" }, hint: { en: "Tell Maya the butterflies cannot live through the cold winter.", es: "Di a Maya que las mariposas no pueden sobrevivir al invierno frío." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "detail-connector", label: { en: "Joining words (because / in order to)", es: "Palabras para unir ideas (because / in order to)" }, markers: ["because", "in autumn", "during", "so", "to survive", "in order"], modelCue: { en: "Tell where they fly and why. Use 'because' or 'in order to'.", es: "Di adónde vuelan y por qué. Usa 'because' o 'in order to'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New card: Write two sentences for a museum card. Tell why some bears sleep (hibernate) in winter.",
        es: "Nueva tarjeta: Escribe dos oraciones para una tarjeta del museo. Di por qué algunos osos duermen (hibernan) en invierno.",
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
      en: "Listen to two student guides. Practice by yourself. Then record your own guide to a place you like. Listen again and add one more detail.",
      es: "Escucha dos guías de estudiantes. Practica a solas. Luego graba tu propia guía de un lugar que te guste. Escúchala otra vez y agrega un detalle más.",
    },
    purpose: {
      en: "Help a visitor understand. Tell what the place is, what happens there and why it matters.",
      es: "Ayuda a un visitante a entender. Di qué es el lugar, qué pasa allí y por qué importa.",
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
      tier2: { en: "Tell three things: (1) the name of the place, (2) two details and (3) why people should come.", es: "Di tres cosas: (1) el nombre del lugar, (2) dos detalles y (3) por qué la gente debe venir." },
      tier3: { en: "Say or write your guide. Give it a clear beginning, real details and an ending.", es: "Di o escribe tu guía. Ponle un comienzo claro, detalles reales y un final." },
    },
    rubric: {
      contentConcepts: [
        { id: "place-id", label: { en: "Names the place clearly", es: "Nombra el lugar con claridad" }, keywords: ["welcome", "library", "park", "school", "garden", "gym", "room", "museum", "place", "center", "playground"], hint: { en: "Tell your listener the name of the place at the start.", es: "Di el nombre del lugar al principio." } },
        { id: "why-matters", label: { en: "Explains why it matters", es: "Explica por qué importa" }, keywords: ["because", "recommend", "enjoy", "learn", "play", "read", "together", "helpful", "important", "visit"], hint: { en: "Tell your listener why this place is special or worth visiting.", es: "Explica por qué vale la pena visitar este lugar." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "transitions", label: { en: "Words that guide your listener", es: "Palabras que guían a quien escucha" }, markers: ["first", "second", "also", "next", "welcome", "finally", "because"], modelCue: { en: "Help your listener follow you. Use a word like 'Welcome', 'First' or 'Also'.", es: "Ayuda a quien te escucha. Usa una palabra como 'Welcome', 'First' o 'Also'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New listener: A new student is in your class! Say or write a short welcome. Name one important place in your school and tell how to use it.",
        es: "Nueva persona: ¡Hay un estudiante nuevo en tu clase! Di o escribe una bienvenida corta. Nombra un lugar importante de tu escuela y di cómo usarlo.",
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
      en: "Rain and strong wind are coming before school ends! Listen to the two reports. Record your own. Then make it clearer.",
      es: "¡Vienen lluvia y viento fuerte antes de que termine la escuela! Escucha los dos informes. Graba el tuyo. Luego hazlo más claro.",
    },
    purpose: {
      en: "Tell families what the weather will be and how to get ready.",
      es: "Di a las familias cómo estará el clima y cómo prepararse.",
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
      tier2: { en: "Tell two things: (1) the weather (rain or wind) and (2) how to stay safe (should, bring, wear).", es: "Di dos cosas: (1) el clima (lluvia o viento) y (2) cómo estar seguros (should, bring, wear)." },
      tier3: { en: "Give a clear weather report. Tell what is coming and what people should do to get ready.", es: "Da un informe claro del clima. Di qué viene y qué debe hacer la gente para prepararse." },
    },
    rubric: {
      contentConcepts: [
        { id: "condition", label: { en: "Names the weather", es: "Nombra el clima" }, keywords: ["rain", "wind", "storm", "cloud", "wet", "forecast", "cold"], hint: { en: "Name the weather that is arriving (rain, wind).", es: "Nombra el clima que llega (lluvia, viento)." } },
        { id: "advice", label: { en: "Tells people what to do", es: "Dice qué debe hacer la gente" }, keywords: ["should", "bring", "wear", "umbrella", "coat", "jacket", "careful", "safe", "prepare"], hint: { en: "Tell listeners what to bring or do to stay safe.", es: "Di a los oyentes qué traer o hacer para estar seguros." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "advisory-link", label: { en: "Joining words (because / so)", es: "Palabras para unir ideas (because / so)" }, markers: ["because", "so", "therefore", "since", "should"], modelCue: { en: "Tell people what to do and why. Use 'because' or 'so'.", es: "Di a la gente qué hacer y por qué. Usa 'because' o 'so'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New weather: Tomorrow is Field Day. It will be 95°F and sunny. Give two safety tips.",
        es: "Nuevo clima: Mañana es el Día de Campo. Hará 95°F y mucho sol. Da dos consejos de seguridad.",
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
      en: "Make an adventure story with three scenes! Pick the place and the mood. Put the scenes in order. Use because, but and so.",
      es: "¡Haz una historia de aventuras con tres escenas! Elige el lugar y el ambiente. Pon las escenas en orden. Usa because, but y so.",
    },
    purpose: {
      en: "Tell a whole story in 3 scenes. Show a problem and how it ends.",
      es: "Cuenta una historia completa en 3 escenas. Muestra un problema y cómo termina.",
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
    twrFocus: { en: "Try this: Make the problem scene longer. Use BECAUSE, BUT or SO.", es: "Prueba esto: Haz más larga la escena del problema. Usa BECAUSE, BUT o SO." },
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
      tier2: { en: "Write all 3 scenes: the beginning, the problem and the ending. Use two of these words: because, but, so.", es: "Escribe las 3 escenas: el comienzo, el problema y el final. Usa dos de estas palabras: because, but, so." },
      tier3: { en: "Write your three scenes. Then make them better. Use strong action words and show what caused each thing.", es: "Escribe tus tres escenas. Luego mejóralas. Usa verbos fuertes y muestra qué causó cada cosa." },
    },
    rubric: {
      contentConcepts: [
        { id: "problem", label: { en: "A clear problem", es: "Un problema claro" }, keywords: ["compass", "lost", "fog", "spun", "broke", "problem", "storm", "dark", "stuck", "noticed"], hint: { en: "Look at Scene 2. Does it show the problem?", es: "Mira la escena 2. ¿Muestra el problema?" } },
        { id: "resolution", label: { en: "A clear ending", es: "Un final claro" }, keywords: ["found", "solved", "safe", "home", "back", "light", "helped", "finally", "reached"], hint: { en: "In Scene 3, show how the characters fixed the problem.", es: "En la escena 3, muestra cómo los personajes resolvieron el problema." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "twr-bbs", label: { en: "Joining words (because / but / so)", es: "Palabras para unir ideas (because / but / so)" }, markers: ["because", "but", "so"], modelCue: { en: "Make one scene longer. Use 'because', 'but' or 'so' to tell why.", es: "Haz más larga una escena. Usa 'because', 'but' o 'so' para decir por qué." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New story: A robot forgets a recipe. Write two sentences. Use 'but' and 'so'.",
        es: "Nueva historia: Un robot olvida una receta. Escribe dos oraciones. Usa 'but' y 'so'.",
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
      en: "Students are digging a flower bed. They find a metal box from 1995! Tell the story in three scenes. Show how the past and today connect.",
      es: "Unos estudiantes cavan para plantar flores. ¡Encuentran una caja de metal de 1995! Cuenta la historia en tres escenas. Muestra cómo se conectan el pasado y el presente.",
    },
    purpose: {
      en: "Tell how they found the box. Use details, and join short sentences.",
      es: "Cuenta cómo encontraron la caja. Usa detalles y une oraciones cortas.",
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
    twrFocus: { en: "Try this: Join two short ideas. Use WHEN, WHILE or BECAUSE.", es: "Prueba esto: Une dos ideas cortas. Usa WHEN, WHILE o BECAUSE." },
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
      tier2: { en: "Tell what was in the box, how the students felt and what they added for the future.", es: "Di qué había en la caja, cómo se sintieron los estudiantes y qué agregaron para el futuro." },
      tier3: { en: "Write all three scenes. Join short ideas. Tell what people see, hear or feel.", es: "Escribe las tres escenas. Une ideas cortas. Di qué ven, oyen o sienten las personas." },
    },
    rubric: {
      contentConcepts: [
        { id: "discovery", label: { en: "What is in the box", es: "Qué hay en la caja" }, keywords: ["letter", "photo", "map", "note", "artifact", "box", "found", "1995", "capsule"], hint: { en: "Tell what the students found in the time capsule.", es: "Di qué encontraron los estudiantes en la cápsula del tiempo." } },
        { id: "future-action", label: { en: "What the class does", es: "Qué hace la clase" }, keywords: ["shared", "museum", "display", "future", "new", "added", "wrote", "buried", "decided"], hint: { en: "Tell what the class did with the box.", es: "Di qué hizo la clase con la caja." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "subordinate", label: { en: "Joining words (while / when / because)", es: "Palabras para unir ideas (while / when / because)" }, markers: ["while", "when", "because", "although", "so", "after"], modelCue: { en: "Join two ideas. Use 'while', 'when' or 'because'.", es: "Une dos ideas. Usa 'while', 'when' o 'because'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New box: Your class makes a time capsule today. What will you put in it? Write two sentences. Use 'when' or 'because'.",
        es: "Nueva caja: Tu clase hace una cápsula del tiempo hoy. ¿Qué pondrás en ella? Escribe dos oraciones. Usa 'when' o 'because'.",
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
      en: "Your neighborhood has one empty lot. Three neighbors have different ideas, and all of them are good! Read the facts. Pick a plan and tell why. Then a new fact will come.",
      es: "Tu vecindario tiene un terreno vacío. Tres vecinos tienen ideas distintas, ¡y todas son buenas! Lee los datos. Elige un plan y di por qué. Luego llegará un dato nuevo.",
    },
    purpose: {
      en: "Pick a plan for the lot. Give facts to support it. Change it when you learn something new.",
      es: "Elige un plan para el terreno. Da datos para apoyarlo. Cámbialo cuando aprendas algo nuevo.",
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
      en: "NEW FACT: When it rains hard, water fills the middle of the lot! Change your plan. Add drains, a rain garden or high paths so your idea still works.",
      es: "NUEVO DATO: ¡Cuando llueve mucho, el agua llena el centro del terreno! Cambia tu plan. Agrega drenajes, un jardín de lluvia o caminos elevados para que tu idea funcione.",
    },
    twistKeywords: ["rain", "drain", "puddle", "raised", "water", "flood", "garden", "path"],
    vocabulary: [
      { word: "evidence", aliases: ["fact", "shows", "report"], def: { en: "Facts that help prove why a plan is smart.", es: "Datos que ayudan a demostrar por qué un plan funciona." }, example: { en: "One piece of evidence is that seniors need shade.", es: "Una evidencia es que los adultos mayores necesitan sombra." }, cognate: "evidencia" },
      { word: "community", aliases: ["neighbors", "everyone", "families"], def: { en: "All the people who live and work in a neighborhood.", es: "Todas las personas que viven en un vecindario." }, example: { en: "This plan helps the whole community.", es: "Este plan ayuda a toda la comunidad." }, cognate: "comunidad" },
      { word: "compromise", aliases: ["combine", "both", "also", "add"], def: { en: "A solution that includes ideas from more than one group.", es: "Una solución que incluye ideas de varios grupos." }, example: { en: "We can compromise by adding benches next to the garden.", es: "Podemos llegar a un compromiso agregando bancos." }, cognate: "compromiso" },
    ],
    scaffolds: {
      tier1: { en: "I recommend the ___ because ___. This helps neighbors like ___ by ___. To handle the rain puddles, we can add ___.", es: "Recomiendo ___ porque ___. Esto ayuda a vecinos como ___ al ___. Para la lluvia, podemos agregar ___." },
      tier2: { en: "Tell your choice. Give a fact that helps one neighbor. Then tell what you will do about the rain.", es: "Di tu elección. Da un dato que ayude a un vecino. Luego di qué harás con la lluvia." },
      tier3: { en: "Write to the council. Tell what people need, why your plan is best and how it handles the rain.", es: "Escribe al consejo. Di qué necesita la gente, por qué tu plan es el mejor y cómo resuelve el problema de la lluvia." },
    },
    rubric: {
      contentConcepts: [
        { id: "claim", label: { en: "A clear choice", es: "Una elección clara" }, keywords: ["park", "garden", "market", "stand", "recommend", "choose", "best", "plan"], hint: { en: "Tell which plan you pick. You can mix two plans.", es: "Di qué plan eliges. Puedes combinar dos planes." } },
        { id: "stakeholder", label: { en: "What a neighbor needs, or a fact", es: "Lo que necesita un vecino, o un dato" }, keywords: ["shade", "bench", "kids", "safe", "families", "fresh", "books", "trees", "rain", "drain", "raised", "community"], hint: { en: "Tell how your plan helps a neighbor, or what you will do about the rain.", es: "Di cómo tu plan ayuda a un vecino, o qué harás con la lluvia." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "claim-evidence", label: { en: "Words that give a reason (because / for example)", es: "Palabras que dan una razón (because / for example)" }, markers: ["recommend", "because", "evidence", "for example", "helps", "shows", "however", "also"], modelCue: { en: "Give a reason or a fact. Use 'because' or 'for example'.", es: "Da una razón o un dato. Usa 'because' o 'for example'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New choice: Your class won $100. You can buy board games or plants. Which one? Give one fact and one way to include everyone.",
        es: "Nueva elección: Tu clase ganó $100. Pueden comprar juegos de mesa o plantas. ¿Cuál eliges? Da un dato y una forma de incluir a todos.",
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
      en: "Too much good food and plastic goes in the cafeteria trash. Look at the plans. Pick one and tell the school council why. Then a new fact will come.",
      es: "Demasiada comida buena y plástico van a la basura de la cafetería. Mira los planes. Elige uno y di al consejo escolar por qué. Luego llegará un dato nuevo.",
    },
    purpose: {
      en: "Pick a plan to make less trash. Use facts to support it.",
      es: "Elige un plan para hacer menos basura. Usa datos para apoyarlo.",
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
      en: "NEW FACT: Lunch is only 22 minutes long! Change your plan. Tell how students can sort or share fast without a long line.",
      es: "NUEVO DATO: ¡El almuerzo dura solo 22 minutos! Cambia tu plan. Di cómo los estudiantes pueden separar o compartir rápido sin una fila larga.",
    },
    twistKeywords: ["quick", "fast", "sign", "helper", "line", "minute", "label", "color", "easy"],
    vocabulary: [
      { word: "reduce", aliases: ["less", "cut", "lower"], def: { en: "To make the amount of waste smaller.", es: "Hacer más pequeña la cantidad de basura." }, example: { en: "Reusable trays reduce daily trash.", es: "Las bandejas reutilizables reducen la basura." }, cognate: "reducir" },
      { word: "propose", aliases: ["recommend", "suggest", "plan"], def: { en: "To offer a clear plan for a group to consider.", es: "Ofrecer un plan claro a un grupo." }, example: { en: "I propose starting a share table.", es: "Propongo empezar una mesa para compartir." }, cognate: "proponer" },
      { word: "routine", aliases: ["simple", "fast", "signs", "helpers"], def: { en: "Clear steps everyone follows the same way.", es: "Pasos claros que todos siguen igual." }, example: { en: "Color-coded signs make the routine fast.", es: "Los carteles de colores hacen rápida la rutina." }, cognate: "rutina" },
    ],
    scaffolds: {
      tier1: { en: "I propose ___ because it reduces ___. To keep the 22-minute lunch fast, we can ___.", es: "Propongo ___ porque reduce ___. Para mantener rápido el almuerzo de 22 minutos, podemos ___." },
      tier2: { en: "Tell three things: your plan, how it makes less trash and how it stays fast at lunch.", es: "Di tres cosas: tu plan, cómo hace menos basura y cómo es rápido en el almuerzo." },
      tier3: { en: "Write to the council. Use facts to show that your plan makes less trash and keeps lunch fast.", es: "Escribe al consejo. Usa datos para mostrar que tu plan hace menos basura y es rápido." },
    },
    rubric: {
      contentConcepts: [
        { id: "solution", label: { en: "A clear plan", es: "Un plan claro" }, keywords: ["share", "compost", "reusable", "tray", "bins", "table", "propose", "recommend"], hint: { en: "Tell which plan you pick.", es: "Di qué plan eliges." } },
        { id: "impact", label: { en: "A fact about trash or time", es: "Un dato sobre la basura o el tiempo" }, keywords: ["waste", "trash", "food", "garden", "400", "fast", "quick", "clean", "sign", "line", "helper"], hint: { en: "Tell how your plan makes less trash or keeps the line moving.", es: "Di cómo tu plan hace menos basura o mantiene la fila en movimiento." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "persuade", label: { en: "Words that give your idea and a reason", es: "Palabras que dan tu idea y una razón" }, markers: ["propose", "recommend", "because", "reduces", "one reason", "for example"], modelCue: { en: "Tell your plan and why it helps. Use 'I propose...' or 'because'.", es: "Di tu plan y por qué ayuda. Usa 'I propose...' o 'because'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New problem: Your class throws away too much paper. Give one easy way to use paper again. Tell why it works.",
        es: "Nuevo problema: Tu clase tira demasiado papel. Da una forma fácil de usar el papel otra vez. Di por qué funciona.",
      },
      expectedKeywords: ["propose", "reuse", "bin", "paper", "because", "easy"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },
];
