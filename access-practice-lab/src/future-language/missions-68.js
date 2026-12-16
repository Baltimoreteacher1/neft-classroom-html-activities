// Future Language Lab — Grades 6–8 Flagship Mission Catalog (12 complete missions: 2 per flagship system)
// Substantively distinct middle-school rigor: complex systems, data trade-offs, counterarguments,
// perspective-taking, appositives, subordinating conjunctions, and evidence evaluation.
// Aligned to WIDA 2020 Grades 6–8 ELD Standards Framework.

export const MISSIONS_68 = [
  // ── 1. LIVING LANGUAGE WORLDS (6–8) ───────────────────────────────────────────────────────
  {
    id: "w68-sustainable-city",
    version: "1.0.0",
    system: "worlds",
    gradeBand: "6-8",
    widaCluster: "Grades 6–8",
    widaStandard: "ELD-SC.6-8.Explain.Expressive",
    keyLanguageUse: "Explain",
    languageExpectation: "Construct multi-causal scientific explanations connecting urban infrastructure trade-offs to environmental outcomes.",
    title: { en: "Sustainable City Heat-Island Lab", es: "Laboratorio Urbano de Isla de Calor" },
    intro: {
      en: "On very hot days, downtown is 9°F hotter than the suburbs nearby. Read the clues. Plan two changes and watch the city respond.",
      es: "En los días de mucho calor, el centro está 9°F más caliente que los suburbios cercanos. Lee las pistas. Planea dos cambios y mira cómo responde la ciudad.",
    },
    purpose: {
      en: "Explain how trees and better ground surfaces can cool the city and stop floods.",
      es: "Explica cómo los árboles y mejores superficies pueden enfriar la ciudad y evitar inundaciones.",
    },
    contentObjective: {
      en: "Analyze urban heat-island mechanisms and multi-benefit infrastructure solutions.",
      es: "Analizar los mecanismos de isla de calor urbana y soluciones de infraestructura.",
    },
    languageObjective: {
      en: "Explain complex cause-effect chains using academic verbs (mitigates, absorbs, reduces) and subordinating clauses.",
      es: "Explicar cadenas de causa y efecto usando verbos académicos y cláusulas subordinadas.",
    },
    sceneId: "city",
    character: { name: "Engineer Priya", roleEn: "Urban Climate Architect", roleEs: "Arquitecta climática urbana", accent: "#0d7a74" },
    hotspots: [
      { id: "asphalt", labelEn: "Dark Asphalt Corridor", labelEs: "Corredor de asfalto oscuro", clueEn: "This dark road takes in 85% of the sun's heat. It gives off that heat until after midnight.", clueEs: "Esta calle oscura absorbe el 85% del calor del sol. Suelta ese calor hasta después de la medianoche." },
      { id: "canopy", labelEn: "Tree-Canopy Deficit", labelEs: "Déficit de árboles", clueEn: "On some blocks, trees cover less than 15%. Those blocks are 7–9°F hotter, and bus riders have no shade.", clueEs: "En algunas cuadras, los árboles cubren menos del 15%. Esas cuadras están 7–9°F más calientes y no hay sombra para quienes esperan el autobús." },
      { id: "storm", labelEn: "Stormwater Drain", labelEs: "Desagüe pluvial", clueEn: "Bioswales are planted ditches that soak up rain. They cool the air AND stop street floods.", clueEs: "Los bioswales son zanjas con plantas que absorben la lluvia. Enfrían el aire Y evitan inundaciones en la calle." },
    ],
    vocabulary: [
      { word: "mitigate", aliases: ["reduce", "lower", "cool", "decrease"], def: { en: "To make a severe problem like extreme heat less harmful.", es: "Hacer menos grave un problema como el calor extremo." }, example: { en: "Expanding tree canopy mitigates afternoon heat spikes.", es: "Ampliar la sombra de árboles mitiga los picos de calor." }, cognate: "mitigar" },
      { word: "permeable", aliases: ["bioswale", "drainage", "absorb", "flood", "rain"], def: { en: "Allowing rainwater to soak into the ground instead of pooling.", es: "Que permite que el agua de lluvia se filtre al suelo." }, example: { en: "Permeable pavement reduces street flooding.", es: "El pavimento permeable reduce las inundaciones." }, cognate: "permeable" },
      { word: "radiation", aliases: ["heat", "asphalt", "reflect", "reflective", "albedo"], def: { en: "Energy from sunlight absorbed or reflected by surfaces.", es: "Energía solar absorbida o reflejada por las superficies." }, example: { en: "Reflective roofs bounce solar radiation away.", es: "Los techos reflectantes rebotan la radiación solar." }, cognate: "radiación" },
    ],
    scaffolds: {
      tier1: { en: "Because dark asphalt absorbs ___, the district should install ___ to mitigate heat. In addition, ___ will address stormwater because ___.", es: "Debido a que el asfalto oscuro absorbe ___, el distrito debe instalar ___ para mitigar el calor. Además, ___." },
      tier2: { en: "Explain both parts: (1) how trees or light surfaces cool the street and (2) how the ground soaks up rain. Use joining words.", es: "Explica las dos partes: (1) cómo los árboles o las superficies claras enfrían la calle y (2) cómo el suelo absorbe la lluvia. Usa palabras para unir ideas." },
      tier3: { en: "Explain your plan to Engineer Priya. Tell how it lowers heat and handles rainwater. Give more than one cause.", es: "Explica tu plan a la ingeniera Priya. Di cómo baja el calor y controla el agua de lluvia. Da más de una causa." },
    },
    rubric: {
      contentConcepts: [
        { id: "cooling", label: { en: "How the street gets cooler", es: "Cómo se enfría la calle" }, keywords: ["tree", "canopy", "shade", "reflect", "reflective", "roof", "mitigate", "asphalt", "cool"], concernPrompt: { en: "Priya asks: The dark road takes in 85% of the sun's heat. How will your plan lower that?", es: "Priya pregunta: La calle oscura absorbe el 85% del calor del sol. ¿Cómo lo bajará tu plan?" }, hint: { en: "Use trees or light-colored surfaces to cut the sun's heat.", es: "Usa árboles o superficies claras para reducir el calor del sol." } },
        { id: "runoff", label: { en: "How the plan stops floods", es: "Cómo el plan evita inundaciones" }, keywords: ["permeable", "bioswale", "flood", "rain", "stormwater", "drain", "water", "soak"], concernPrompt: { en: "Priya asks: It is cooler now, but big storms still flood this street. What can you add to stop the floods?", es: "Priya pregunta: Ya está más fresco, pero las tormentas todavía inundan esta calle. ¿Qué puedes agregar para evitarlo?" }, hint: { en: "Read the Stormwater Drain clue about bioswales.", es: "Lee la pista del drenaje sobre los bioswales." } },
      ],
      misconceptions: [
        { id: "more-asphalt", label: { en: "Adding dark pavement cools cities", es: "Más asfalto enfría" }, triggers: ["more asphalt cools", "remove trees for cooling"], modelCounterEvidence: { en: "Dark asphalt takes in 85% of the sun's heat. It makes the city hotter.", es: "El asfalto oscuro absorbe el 85% del calor del sol. Hace la ciudad más caliente." }, repairPrompt: { en: "Read the clues about trees and light surfaces again. Then change your explanation.", es: "Lee otra vez las pistas sobre árboles y superficies claras. Luego cambia tu explicación." } },
      ],
      languageFeatures: [
        { id: "academic-causal", label: { en: "Joining words for causes and results", es: "Palabras para unir causas y resultados" }, markers: ["because", "whereas", "consequently", "therefore", "although", "in addition", "mitigate", "reduces"], modelCue: { en: "Show how one thing leads to another. Use 'whereas', 'therefore' or 'in addition'.", es: "Muestra cómo una cosa lleva a otra. Usa 'whereas', 'therefore' o 'in addition'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New place: A town by the sea has hot summers, and salt water floods its streets. Name one change that uses nature and helps with both problems. Explain how.",
        es: "Nuevo lugar: Un pueblo junto al mar tiene veranos calientes y el agua salada inunda sus calles. Nombra un cambio que use la naturaleza y ayude con los dos problemas. Explica cómo.",
      },
      expectedKeywords: ["wetland", "trees", "permeable", "absorb", "cool", "flood", "because", "therefore"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  {
    id: "w68-lunar-habitat",
    version: "1.0.0",
    system: "worlds",
    gradeBand: "6-8",
    widaCluster: "Grades 6–8",
    widaStandard: "ELD-SC.6-8.Inform.Expressive",
    keyLanguageUse: "Inform",
    languageExpectation: "Synthesize technical evidence from multiple sources to inform mission-critical engineering decisions.",
    title: { en: "Lunar South Pole Research Habitat", es: "Hábitat de Investigación Lunar" },
    intro: {
      en: "Mission Control must choose a place for a base at the Moon's South Pole. Read the clues about sunlight, ice and radiation. Then write a report that tells where to build.",
      es: "El Control de Misión debe elegir un lugar para una base en el Polo Sur de la Luna. Lee las pistas sobre luz solar, hielo y radiación. Luego escribe un informe que diga dónde construir.",
    },
    purpose: {
      en: "Tell Mission Control how your place gives the base power, water and safety from radiation.",
      es: "Di al Control de Misión cómo tu lugar da energía, agua y protección contra la radiación.",
    },
    contentObjective: {
      en: "Synthesize multiple engineering constraints for an off-world habitat.",
      es: "Sintetizar múltiples restricciones de ingeniería para un hábitat lunar.",
    },
    languageObjective: {
      en: "Inform using technical precision, cohesion (furthermore, consequently), and evidence citations.",
      es: "Informar con precisión técnica, cohesión y citas de evidencia.",
    },
    sceneId: "lunar",
    character: { name: "Commander Vance", roleEn: "Mission Systems Lead", roleEs: "Jefe de sistemas", accent: "#17324d" },
    hotspots: [
      { id: "rim", labelEn: "Crater Rim", labelEs: "Borde del cráter", clueEn: "This spot has sunlight for 86% of the lunar year. Solar panels can make power here.", clueEs: "Este lugar tiene luz solar el 86% del año lunar. Los paneles solares pueden producir energía aquí." },
      { id: "ice", labelEn: "Shadowed Basin", labelEs: "Cuenca en sombra", clueEn: "There is frozen water here. It can be made into drinking water and oxygen.", clueEs: "Aquí hay agua congelada. Se puede convertir en agua para beber y oxígeno." },
      { id: "regolith", labelEn: "Regolith Layer", labelEs: "Capa de regolito", clueEn: "Regolith is Moon soil. A cover 2 meters thick protects astronauts from the sun's radiation.", clueEs: "El regolito es el suelo de la Luna. Una capa de 2 metros protege a los astronautas de la radiación del sol." },
    ],
    vocabulary: [
      { word: "constraint", aliases: ["limit", "challenge", "factor"], def: { en: "A strict requirement or limit an engineering design must satisfy.", es: "Un requisito o límite estricto que un diseño debe cumplir." }, example: { en: "Radiation exposure is a critical safety constraint.", es: "La radiación es una restricción crítica de seguridad." }, cognate: "restricción" },
      { word: "regolith", aliases: ["soil", "shield", "radiation", "dome"], def: { en: "Loose rock and dust covering the moon's surface, useful for shielding.", es: "Polvo y roca lunar útil como escudo protector." }, example: { en: "Two meters of regolith shields the crew from radiation.", es: "Dos metros de regolito protegen a la tripulación." }, cognate: "regolito" },
      { word: "synthesize", aliases: ["combine", "balance", "evidence", "both"], def: { en: "To combine facts from multiple sources into one clear brief.", es: "Combinar datos de varias fuentes en un informe claro." }, example: { en: "The rim location balances solar power with ice access.", es: "El borde equilibra energía solar y acceso al hielo." }, cognate: "sintetizar" },
    ],
    scaffolds: {
      tier1: { en: "Based on the site data, the habitat should anchor near the ___ because ___. Furthermore, the crew must shield the base with ___ to ___.", es: "Según los datos, el hábitat debe ubicarse cerca de ___ porque ___. Además, la tripulación debe proteger la base con ___." },
      tier2: { en: "Put two needs together: sunlight and water ice, or safety from radiation. Join them with words like 'furthermore'.", es: "Junta dos necesidades: luz solar y hielo de agua, o protección contra la radiación. Únelas con palabras como 'furthermore'." },
      tier3: { en: "Write a short report for Commander Vance. Put together power, water and safety from radiation.", es: "Escribe un informe corto para el Comandante Vance. Junta energía, agua y protección contra la radiación." },
    },
    rubric: {
      contentConcepts: [
        { id: "power-water", label: { en: "Power and water", es: "Energía y agua" }, keywords: ["rim", "solar", "sunlight", "86%", "ice", "water", "oxygen", "crater"], concernPrompt: { en: "Commander Vance asks: How will the base get power and water?", es: "Comandante Vance pregunta: ¿Cómo tendrá la base energía y agua?" }, hint: { en: "Use two clues: the sunlight on the Crater Rim (86%) and the ice in the Shadowed Basin nearby.", es: "Usa dos pistas: la luz solar en el borde del cráter (86%) y el hielo en la cuenca con sombra cercana." } },
        { id: "shielding", label: { en: "Safety from radiation", es: "Protección contra la radiación" }, keywords: ["regolith", "radiation", "shield", "soil", "protect", "dome", "2 meters"], concernPrompt: { en: "Commander Vance asks: Power and water look good. How will astronauts stay safe from the sun's radiation?", es: "Comandante Vance pregunta: La energía y el agua están bien. ¿Cómo se protegerán los astronautas de la radiación del sol?" }, hint: { en: "Read the Regolith Layer clue.", es: "Lee la pista de la capa de regolito." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "cohesion", label: { en: "Joining words (based on / furthermore / consequently)", es: "Palabras para unir ideas (based on / furthermore / consequently)" }, markers: ["based on", "furthermore", "consequently", "in addition", "because", "therefore", "however"], modelCue: { en: "Join your points. Use 'Based on...', 'Furthermore' or 'Consequently'.", es: "Une tus puntos. Usa 'Based on...', 'Furthermore' o 'Consequently'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New place: Scientists will put a weather station in Antarctica. Tell them two things about the place that they must plan for.",
        es: "Nuevo lugar: Unos científicos pondrán una estación del clima en la Antártida. Diles dos cosas del lugar para las que deben prepararse.",
      },
      expectedKeywords: ["cold", "power", "wind", "battery", "insulation", "because", "furthermore"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  // ── 2. LANGUAGE-POWERED SIMULATIONS (6–8) ─────────────────────────────────────────────────
  {
    id: "s68-wetland-ecosystem",
    version: "1.0.0",
    system: "simulations",
    gradeBand: "6-8",
    widaCluster: "Grades 6–8",
    widaStandard: "ELD-SC.6-8.Explain.Expressive",
    keyLanguageUse: "Explain",
    languageExpectation: "Explain complex cause-and-effect relationships in an ecological system using quantitative evidence.",
    title: { en: "Chesapeake Wetland Trophic Simulator", es: "Simulador de Ecosistema de Humedal" },
    intro: {
      en: "Water from farms carries nutrients into the bay. The water is losing oxygen, and the fish are in danger. Change the wetlands and the runoff. Read the data. Then explain what happened.",
      es: "El agua de las granjas lleva nutrientes a la bahía. El agua pierde oxígeno y los peces están en peligro. Cambia los humedales y la escorrentía. Lee los datos. Luego explica qué pasó.",
    },
    purpose: {
      en: "Get oxygen to 65% or more and fish to 110 or more. Then explain how one change leads to the next.",
      es: "Sube el oxígeno a 65% o más y los peces a 110 o más. Luego explica cómo un cambio lleva al otro.",
    },
    contentObjective: {
      en: "Explain how marsh filtration and runoff reduction interact to restore dissolved oxygen and trophic stability.",
      es: "Explicar cómo la filtración del humedal y la reducción de escorrentía restauran el oxígeno.",
    },
    languageObjective: {
      en: "Construct data-backed causal explanations using 'as... increases/decreases', 'consequently', and quantitative evidence.",
      es: "Construir explicaciones causales con datos usando 'as... increases/decreases' y evidencia numérica.",
    },
    modelId: "ecosystem-balance",
    controls: [
      { id: "wetland", labelEn: "Restored Marsh Wetlands (%)", labelEs: "Humedales restaurados (%)", min: 0, max: 100, step: 5, defaultVal: 25 },
      { id: "runoff", labelEn: "Nutrient Runoff Level (%)", labelEs: "Nivel de escorrentía (%)", min: 0, max: 100, step: 5, defaultVal: 75 },
    ],
    predictionPrompt: { en: "Make a guess: The wetlands grow, but runoff stays high (75%). What happens to the oxygen in the water?", es: "Haz una predicción: Los humedales crecen, pero la escorrentía sigue alta (75%). ¿Qué pasa con el oxígeno del agua?" },
    vocabulary: [
      { word: "runoff", aliases: ["pollution", "nutrients", "fertilizer"], def: { en: "Rainwater carrying fertilizer or pollutants from land into waterways.", es: "Agua de lluvia que arrastra fertilizantes o contaminantes hacia el agua." }, example: { en: "Reducing runoff prevents oxygen depletion.", es: "Reducir la escorrentía evita la pérdida de oxígeno." }, cognate: "escorrentía" },
      { word: "dissolved oxygen", aliases: ["oxygen", "o2"], def: { en: "Oxygen gas mixed into water that fish and aquatic organisms need to breathe.", es: "Oxígeno en el agua que los peces necesitan para respirar." }, example: { en: "As dissolved oxygen rose above 70%, fish populations recovered.", es: "Al subir el oxígeno sobre 70%, los peces se recuperaron." }, cognate: "oxígeno disuelto" },
      { word: "interdependent", aliases: ["cascade", "balance", "stable", "ecosystem", "food web"], def: { en: "Depending on one another inside a shared system.", es: "Que dependen unos de otros dentro de un sistema." }, example: { en: "Wetlands and fish populations are interdependent.", es: "Los humedales y los peces son interdependientes." }, cognate: "interdependiente" },
    ],
    scaffolds: {
      tier1: { en: "As restored wetlands increased to ___% and runoff decreased to ___%, dissolved oxygen rose to ___%. Consequently, the fish population reached ___ because ___.", es: "Al aumentar los humedales a ___% y bajar la escorrentía a ___%, el oxígeno subió a ___%. En consecuencia, ___." },
      tier2: { en: "Use numbers from your test. Tell what happens to oxygen when runoff goes up. Then tell how oxygen affects the fish.", es: "Usa números de tu prueba. Di qué pasa con el oxígeno cuando sube la escorrentía. Luego di cómo el oxígeno afecta a los peces." },
      tier3: { en: "Explain the chain of causes: runoff, wetlands, oxygen, fish. Use your data.", es: "Explica la cadena de causas: escorrentía, humedales, oxígeno, peces. Usa tus datos." },
    },
    rubric: {
      contentConcepts: [
        { id: "runoff-wetland", label: { en: "What wetlands and runoff do", es: "Qué hacen los humedales y la escorrentía" }, keywords: ["wetland", "marsh", "runoff", "filter", "pollution", "reduce", "restore"], hint: { en: "Tell how the water changed when you changed the wetlands and the runoff.", es: "Di cómo cambió el agua cuando cambiaste los humedales y la escorrentía." } },
        { id: "oxygen-fish", label: { en: "How oxygen affects fish", es: "Cómo el oxígeno afecta a los peces" }, keywords: ["oxygen", "fish", "population", "stable", "survive", "breathe", "food web", "65"], hint: { en: "Tell how the oxygen level changed the number of fish.", es: "Di cómo el nivel de oxígeno cambió el número de peces." } },
      ],
      misconceptions: [
        { id: "more-runoff-good", label: { en: "Higher runoff increases oxygen", es: "Más escorrentía aumenta oxígeno" }, triggers: ["more runoff increases oxygen", "higher runoff helps fish"], modelCounterEvidence: { en: "Look at the test. When runoff goes up, oxygen drops fast and the number of fish falls.", es: "Mira la prueba. Cuando sube la escorrentía, el oxígeno baja rápido y hay menos peces." }, repairPrompt: { en: "Set runoff below 30%. Look at the oxygen. Then change your explanation.", es: "Baja la escorrentía a menos de 30%. Mira el oxígeno. Luego cambia tu explicación." } },
      ],
      languageFeatures: [
        { id: "quant-causal", label: { en: "Cause words with numbers", es: "Palabras de causa con números" }, markers: ["as ", "consequently", "therefore", "because", "increased", "decreased", "%", "resulted"], modelCue: { en: "Use 'As... increased/decreased' or 'Consequently'. Add numbers from your test.", es: "Usa 'As... increased/decreased' o 'Consequently'. Agrega números de tu prueba." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New place: Water from a factory makes a river 6°C warmer. Warm water holds less oxygen. What will probably happen to the trout? Explain why.",
        es: "Nuevo lugar: El agua de una fábrica calienta un río 6°C. El agua caliente tiene menos oxígeno. ¿Qué pasará probablemente con las truchas? Explica por qué.",
      },
      expectedKeywords: ["oxygen", "decrease", "trout", "population", "consequently", "because", "warmer"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  {
    id: "s68-energy-tradeoffs",
    version: "1.0.0",
    system: "simulations",
    gradeBand: "6-8",
    widaCluster: "Grades 6–8",
    widaStandard: "ELD-MA.6-8.Explain.Expressive",
    keyLanguageUse: "Explain",
    languageExpectation: "Explain mathematical and engineering trade-offs involving ratios, budgets, and system reliability.",
    title: { en: "Clean Energy Grid Trade-Off Model", es: "Modelo de Compensaciones de Energía Limpia" },
    intro: {
      en: "Your city has $95M to spend. It must cut emissions by 45% or more and keep the power working at 85% or more. Test solar power and batteries. Then explain why your mix works.",
      es: "Tu ciudad tiene $95M para gastar. Debe bajar las emisiones 45% o más y mantener la electricidad al 85% o más. Prueba energía solar y baterías. Luego explica por qué funciona tu mezcla.",
    },
    purpose: {
      en: "Find the best mix of solar power and batteries for the money. Explain what you gain and what you give up.",
      es: "Encuentra la mejor mezcla de energía solar y baterías para el presupuesto. Explica qué ganas y qué pierdes.",
    },
    contentObjective: {
      en: "Analyze multi-variable constraints (cost, emissions, reliability) using ratios and quantitative evidence.",
      es: "Analizar restricciones de costo, emisiones y confiabilidad usando proporciones y datos.",
    },
    languageObjective: {
      en: "Explain trade-offs using contrastive connectors (although, whereas, while) and numerical evidence.",
      es: "Explicar compensaciones usando conectores de contraste (although, whereas, while) y cifras.",
    },
    modelId: "urban-energy",
    controls: [
      { id: "solar", labelEn: "Solar Generation Share (%)", labelEs: "Participación solar (%)", min: 10, max: 100, step: 5, defaultVal: 30 },
      { id: "storage", labelEn: "Battery Storage Capacity (%)", labelEs: "Almacenamiento en baterías (%)", min: 10, max: 100, step: 5, defaultVal: 20 },
    ],
    predictionPrompt: { en: "Make a guess: You set solar to 100% and batteries to 10%. Why might the power not be reliable?", es: "Haz una predicción: Pones la energía solar al 100% y las baterías al 10%. ¿Por qué podría fallar la electricidad?" },
    vocabulary: [
      { word: "trade-off", aliases: ["balance", "constraint", "budget"], def: { en: "Giving up some of one benefit in order to gain another within a limit.", es: "Ceder parte de un beneficio para lograr otro dentro de un límite." }, example: { en: "The key trade-off is balancing solar panels with battery storage.", es: "La compensación clave es equilibrar paneles y baterías." }, cognate: "compensación" },
      { word: "reliability", aliases: ["reliable", "night", "steady", "85%"], def: { en: "How consistently the power grid delivers electricity day and night.", es: "Qué tan constante entrega electricidad la red día y noche." }, example: { en: "Battery storage protects reliability after sunset.", es: "Las baterías protegen la confiabilidad de noche." }, cognate: "confiabilidad" },
      { word: "emissions", aliases: ["carbon", "clean", "solar", "45%"], def: { en: "Greenhouse gases released by burning fossil fuels.", es: "Gases de efecto invernadero liberados por combustibles fósiles." }, example: { en: "Increasing solar to 60% cut emissions by 51%.", es: "Subir solar a 60% redujo emisiones en 51%." }, cognate: "emisiones" },
    ],
    scaffolds: {
      tier1: { en: "Although high solar cuts emissions, the grid also requires ___% battery storage to keep reliability at ___%. At $___M, this ratio stays under budget because ___.", es: "Aunque mucha energía solar reduce emisiones, la red también requiere ___% de baterías para mantener ___% de confiabilidad." },
      tier2: { en: "Tell about all three numbers: emissions cut (45% or more), reliability (85% or more) and cost ($95M or less).", es: "Habla de los tres números: reducción de emisiones (45% o más), confiabilidad (85% o más) y costo ($95M o menos)." },
      tier3: { en: "Explain why your mix of solar and batteries is best. Use numbers, and compare it with another mix.", es: "Explica por qué tu mezcla de energía solar y baterías es la mejor. Usa números y compárala con otra mezcla." },
    },
    rubric: {
      contentConcepts: [
        { id: "solar-storage", label: { en: "How solar and batteries work together", es: "Cómo trabajan juntas la energía solar y las baterías" }, keywords: ["solar", "battery", "storage", "night", "reliability", "85"], hint: { en: "Tell why solar power needs batteries to keep the power at 85% or more.", es: "Di por qué la energía solar necesita baterías para mantener la electricidad al 85% o más." } },
        { id: "budget-emissions", label: { en: "The money limit or the emissions goal", es: "El límite de dinero o la meta de emisiones" }, keywords: ["budget", "cost", "95", "emissions", "45", "trade-off", "balance", "million", "$"], hint: { en: "Use one number: the budget ($95M) or the emissions goal (45%).", es: "Usa un número: el presupuesto ($95M) o la meta de emisiones (45%)." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "contrastive", label: { en: "Words that compare (although / whereas / while)", es: "Palabras que comparan (although / whereas / while)" }, markers: ["although", "whereas", "while", "however", "but", "even though", "trade-off"], modelCue: { en: "Show what you gain and what you give up. Use 'Although...', 'Whereas...' or 'However'.", es: "Muestra qué ganas y qué pierdes. Usa 'Although...', 'Whereas...' o 'However'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New choice: A school district can buy faster Wi-Fi or new batteries. It cannot pay for all of both. How should it use the money? Use 'although' or 'whereas'.",
        es: "Nueva elección: Un distrito escolar puede comprar Wi-Fi más rápido o baterías nuevas. No puede pagar todo. ¿Cómo debe usar el dinero? Usa 'although' o 'whereas'.",
      },
      expectedKeywords: ["although", "whereas", "budget", "balance", "both", "reliable", "trade-off"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  // ── 3. INTELLIGENT CHARACTER ENCOUNTERS (6–8) ─────────────────────────────────────────────
  {
    id: "e68-journalist-factcheck",
    version: "1.0.0",
    system: "encounters",
    gradeBand: "6-8",
    widaCluster: "Grades 6–8",
    widaStandard: "ELD-LA.6-8.Argue.Expressive",
    keyLanguageUse: "Argue",
    languageExpectation: "Challenge unsupported claims politely, cite counter-evidence, and negotiate a revision in dialogue.",
    title: { en: "Newsroom Editorial Fact-Check", es: "Verificación Editorial en la Redacción" },
    intro: {
      en: "Jordan edits the school news. Jordan wrote this headline: 'New Bike Lanes Caused Local Shop Sales to Drop'. But the only evidence is one rainy Tuesday! Use evidence to get Jordan to change the headline.",
      es: "Jordan edita las noticias de la escuela. Escribió este titular: 'New Bike Lanes Caused Local Shop Sales to Drop'. ¡Pero la única evidencia es un martes lluvioso! Usa evidencia para que Jordan cambie el titular.",
    },
    purpose: {
      en: "Tell Jordan why the evidence is weak. Ask Jordan to change the headline.",
      es: "Di a Jordan por qué la evidencia es débil. Pídele que cambie el titular.",
    },
    contentObjective: {
      en: "Distinguish correlation from causation and evaluate sample-size validity.",
      es: "Distinguir correlación de causalidad y evaluar el tamaño de la muestra.",
    },
    languageObjective: {
      en: "Use academic disagreement and evidence-checking moves ('While I see your point...', 'The sample size...').",
      es: "Usar desacuerdo académico respetuoso y verificación de evidencia.",
    },
    character: {
      name: "Jordan",
      roleEn: "Student News Editor",
      roleEs: "Editor escolar",
      accent: "#c95d3c",
      openingEn: "I'm ready to publish! One shop owner told me sales dipped last Tuesday right after the bike lane opened, so my headline says 'Bike Lanes Hurt Local Business.' Good to print?",
      openingEs: "¡Listo para publicar! Un dueño me dijo que las ventas bajaron el martes pasado tras abrir la ciclovía, así que mi titular dice 'Las ciclovías dañan los negocios'. ¿Lo publicamos?",
      followUpEn: "Wait—fair point about it being only one rainy day. What kind of evidence should we collect before we publish a fair headline?",
      followUpEs: "Es un buen punto que solo fue un día lluvioso. ¿Qué evidencia deberíamos reunir antes de publicar un titular justo?",
      resolvedEn: "You convinced me—I'm pulling that headline! We'll survey at least 10 shops over a full month and compare sunny vs. rainy days before publishing.",
      resolvedEs: "¡Me convenciste, cambiaré el titular! Encuestaremos al menos a 10 tiendas durante un mes entero antes de publicar.",
    },
    vocabulary: [
      { word: "sample size", aliases: ["one day", "one shop", "more shops", "month", "data"], def: { en: "How many people, places, or days are included in a study.", es: "Cuántas personas, lugares o días incluye un estudio." }, example: { en: "One shop on one day is too small a sample size.", es: "Una tienda en un día es una muestra muy pequeña." }, cognate: "tamaño de muestra" },
      { word: "correlation", aliases: ["cause", "causation", "rain", "weather", "factor"], def: { en: "When two events happen near each other without proving one caused the other.", es: "Cuando dos hechos coinciden sin probar que uno causó el otro." }, example: { en: "Rain was another factor, so we cannot assume causation.", es: "La lluvia fue otro factor; no podemos asumir causalidad." }, cognate: "correlación" },
      { word: "verify", aliases: ["evidence", "survey", "compare", "revise", "headline"], def: { en: "To check whether a claim is supported by reliable facts.", es: "Comprobar si una afirmación tiene hechos confiables." }, example: { en: "We should verify sales across multiple weeks first.", es: "Debemos verificar las ventas durante varias semanas." }, cognate: "verificar" },
    ],
    scaffolds: {
      tier1: { en: "While I understand why you interviewed that owner, one rainy day is not enough evidence because ___. Before publishing, we should verify ___.", es: "Aunque entiendo por qué entrevistaste al dueño, un día lluvioso no es suficiente evidencia porque ___. Antes de publicar, debemos verificar ___." },
      tier2: { en: "Be polite. Tell Jordan why one rainy day is not enough. Then tell what other evidence to collect.", es: "Sé amable. Di a Jordan por qué un día lluvioso no es suficiente. Luego di qué otra evidencia debe reunir." },
      tier3: { en: "Work with Jordan on a fair headline. Explain what is weak about the evidence, and give a better plan for the story.", es: "Trabaja con Jordan en un titular justo. Explica qué es débil en la evidencia y da un mejor plan para el artículo." },
    },
    rubric: {
      contentConcepts: [
        { id: "flaw", label: { en: "Why the evidence is weak", es: "Por qué la evidencia es débil" }, keywords: ["one day", "one shop", "rain", "weather", "sample", "small", "enough", "prove", "correlation"], concernPrompt: { en: "Jordan asks: One shop owner told me about Tuesday. Why is that not enough to prove the bike lane caused the drop?", es: "Jordan pregunta: El dueño de una tienda me contó del martes. ¿Por qué no basta para probar que el carril causó la baja?" }, hint: { en: "Tell Jordan that one shop on one day is too small a sample. The rain could be the reason.", es: "Di a Jordan que una tienda en un día es una muestra muy pequeña. La lluvia podría ser la razón." } },
        { id: "better-data", label: { en: "What evidence to get next", es: "Qué evidencia buscar después" }, keywords: ["more shops", "week", "month", "survey", "compare", "verify", "data", "multiple", "revise", "wait"], concernPrompt: { en: "Jordan asks: Okay, I will wait. What evidence should we collect?", es: "Jordan pregunta: Está bien, voy a esperar. ¿Qué evidencia debemos reunir?" }, hint: { en: "Talk to many shops over several weeks, or compare rainy days with dry days.", es: "Hablen con muchas tiendas durante varias semanas o comparen días lluviosos con días secos." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "academic-disagree", label: { en: "Polite words for disagreeing", es: "Palabras amables para no estar de acuerdo" }, markers: ["while", "however", "although", "before", "instead", "point", "evidence", "actually"], modelCue: { en: "Disagree politely. Use 'While...', 'However...' or 'Before publishing...'.", es: "No estés de acuerdo, pero con amabilidad. Usa 'While...', 'However...' o 'Before publishing...'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New claim: A post says an energy drink gives you better test scores. The proof is two students who drank it and got A's. What is weak about this evidence? Write two sentences.",
        es: "Nueva afirmación: Una publicación dice que una bebida energética mejora las notas. La prueba son dos estudiantes que la bebieron y sacaron A. ¿Qué es débil en esta evidencia? Escribe dos oraciones.",
      },
      expectedKeywords: ["two", "sample", "small", "prove", "study", "however", "because"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  {
    id: "e68-historical-perspective",
    version: "1.0.0",
    system: "encounters",
    gradeBand: "6-8",
    widaCluster: "Grades 6–8",
    widaStandard: "ELD-SS.6-8.Argue.Expressive",
    keyLanguageUse: "Argue",
    languageExpectation: "Compare multiple historical perspectives and clarify bias in primary sources.",
    title: { en: "Archive Curator Source Debate", es: "Debate de Fuentes en el Archivo" },
    intro: {
      en: "Elena works at a museum. She wants to show what factory work was like in 1905. She has only one source: a pamphlet by the factory owner. Talk with her. Ask her to add the workers' diaries too.",
      es: "Elena trabaja en un museo. Quiere mostrar cómo era el trabajo en las fábricas en 1905. Solo tiene una fuente: un folleto del dueño de la fábrica. Habla con ella. Pídele que agregue también los diarios de los trabajadores.",
    },
    purpose: {
      en: "Explain why one source shows only one side. Ask Elena to show two different accounts together.",
      es: "Explica por qué una fuente muestra un solo lado. Pide a Elena que muestre juntos dos relatos distintos.",
    },
    contentObjective: {
      en: "Evaluate primary-source reliability, purpose, and missing perspectives.",
      es: "Evaluar la confiabilidad, propósito y perspectivas faltantes en fuentes primarias.",
    },
    languageObjective: {
      en: "Compare perspectives using 'on the other hand', 'whereas', and 'perspective'.",
      es: "Comparar perspectivas usando 'on the other hand', 'whereas' y 'perspective'.",
    },
    character: {
      name: "Elena",
      roleEn: "History Archivist",
      roleEs: "Archivista histórica",
      accent: "#17324d",
      openingEn: "This 1905 factory pamphlet is beautifully printed and says workers were thriving! Should we make it the sole primary source for our Industrial Era display?",
      openingEs: "¡Este folleto de 1905 está muy bien impreso y dice que los trabajadores prosperaban! ¿Deberíamos usarlo como única fuente primaria?",
      followUpEn: "Good catch—the owner wrote it to attract investors. Which additional source would help visitors see the fuller historical picture?",
      followUpEs: "Buena observación: el dueño lo escribió para atraer inversionistas. ¿Qué otra fuente ayudaría a ver el panorama completo?",
      resolvedEn: "Agreed! I'll display the owner's pamphlet side by side with worker diaries and inspector logs so visitors can compare perspectives.",
      resolvedEs: "¡De acuerdo! Pondré el folleto junto a diarios de trabajadores e informes de inspección para comparar perspectivas.",
    },
    vocabulary: [
      { word: "perspective", aliases: ["viewpoint", "side", "voice", "voices"], def: { en: "The particular way a person experiences and describes an event.", es: "La forma particular en que alguien vive y describe un hecho." }, example: { en: "Adding workers' diaries brings a missing perspective.", es: "Agregar diarios aporta una perspectiva faltante." }, cognate: "perspectiva" },
      { word: "bias", aliases: ["one-sided", "investor", "purpose", "incomplete"], def: { en: "A slant in a source caused by the author's goals or position.", es: "Inclinación en una fuente causada por los intereses del autor." }, example: { en: "A company pamphlet has bias because it promotes the factory.", es: "Un folleto de la empresa tiene sesgo." }, cognate: "sesgo" },
      { word: "corroborate", aliases: ["compare", "diary", "diaries", "multiple", "both"], def: { en: "To check one source against other independent sources.", es: "Contrastar una fuente con otras fuentes independientes." }, example: { en: "Historians corroborate claims using diaries and logs.", es: "Los historiadores corroboran con diarios e informes." }, cognate: "corroborar" },
    ],
    scaffolds: {
      tier1: { en: "Although the pamphlet is a real primary source, it only shows the owner's perspective because ___. On the other hand, adding ___ allows visitors to ___.", es: "Aunque el folleto es una fuente primaria, solo muestra la perspectiva del dueño porque ___. Por otro lado, agregar ___ permite ___." },
      tier2: { en: "Tell why the pamphlet shows only one side. Then name a second source from that time to compare.", es: "Di por qué el folleto muestra un solo lado. Luego nombra una segunda fuente de esa época para comparar." },
      tier3: { en: "Ask Elena to make the display fair. Explain why the owner wrote the pamphlet, and name sources to check it against.", es: "Pide a Elena que la exhibición sea justa. Explica por qué el dueño escribió el folleto y nombra fuentes para compararlo." },
    },
    rubric: {
      contentConcepts: [
        { id: "bias", label: { en: "Why the source shows one side", es: "Por qué la fuente muestra un solo lado" }, keywords: ["bias", "one-sided", "owner", "perspective", "investor", "promote", "incomplete", "only one"], concernPrompt: { en: "Elena asks: The pamphlet is from 1905. Why is it not enough by itself?", es: "Elena pregunta: El folleto es de 1905. ¿Por qué no basta por sí solo?" }, hint: { en: "Tell Elena that the owner wanted the factory to look good.", es: "Di a Elena que el dueño quería que la fábrica se viera bien." } },
        { id: "second-source", label: { en: "A second source to check", es: "Una segunda fuente para comparar" }, keywords: ["worker", "diary", "diaries", "letter", "inspector", "compare", "both", "corroborate", "multiple"], concernPrompt: { en: "Elena asks: What other source should we put next to the pamphlet?", es: "Elena pregunta: ¿Qué otra fuente debemos poner junto al folleto?" }, hint: { en: "Suggest workers' diaries, letters, or inspection records.", es: "Sugiere diarios de trabajadores, cartas o registros." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "compare-persp", label: { en: "Words that compare two sides", es: "Palabras que comparan dos lados" }, markers: ["although", "on the other hand", "whereas", "however", "side by side", "compare", "perspective"], modelCue: { en: "Compare the two sources. Use 'Although...', 'Whereas...' or 'On the other hand'.", es: "Compara las dos fuentes. Usa 'Although...', 'Whereas...' o 'On the other hand'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New topic: Your school changed its dress code. You have only the principal's memo. Who else should you ask? Explain why.",
        es: "Nuevo tema: Tu escuela cambió el código de vestimenta. Solo tienes la nota del director. ¿A quién más debes preguntar? Explica por qué.",
      },
      expectedKeywords: ["student", "family", "perspective", "compare", "whereas", "because"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  // ── 4. VOICE-TO-MEANING LABORATORY (6–8) ──────────────────────────────────────────────────
  {
    id: "v68-policy-pitch",
    version: "1.0.0",
    system: "voice",
    gradeBand: "6-8",
    widaCluster: "Grades 6–8",
    widaStandard: "ELD-SS.6-8.Argue.Expressive",
    keyLanguageUse: "Argue",
    languageExpectation: "Deliver a concise oral argument with claim, evidence, counterargument acknowledgment, and clear conclusion.",
    title: { en: "Youth Council 60-Second Pitch", es: "Propuesta Oral de 60 Segundos" },
    intro: {
      en: "Listen to two student pitches. Practice by yourself. Then record a 60-second pitch for one change at your school or in your neighborhood. Listen again, and answer one worry people may have.",
      es: "Escucha dos propuestas de estudiantes. Practica a solas. Luego graba una propuesta de 60 segundos para un cambio en tu escuela o vecindario. Escúchala otra vez y responde a una preocupación que la gente pueda tener.",
    },
    purpose: {
      en: "Get people to agree with your idea. Give facts, and answer a worry with respect.",
      es: "Haz que la gente apoye tu idea. Da datos y responde a una preocupación con respeto.",
    },
    contentObjective: {
      en: "Structure a persuasive public speech that anticipates an opposing concern.",
      es: "Estructurar un discurso persuasivo que anticipe una objeción.",
    },
    languageObjective: {
      en: "Use discourse signposts ('My proposal is...', 'Some may argue... however...').",
      es: "Usar marcadores del discurso ('My proposal is...', 'Some may argue... however...').",
    },
    models: [
      {
        labelEn: "Model A (Data-Driven Pitch)",
        labelEs: "Modelo A (Propuesta con datos)",
        text: "I propose extending our school library hours by 45 minutes after dismissal. According to our student survey, 62% of eighth graders need a quiet place with Wi-Fi for homework. Although staffing costs are a valid concern, rotating teacher volunteers and student interns makes this affordable.",
      },
      {
        labelEn: "Model B (Community-Impact Pitch)",
        labelEs: "Modelo B (Propuesta comunitaria)",
        text: "Our neighborhood needs clearer crosswalk signals near the middle school. Last month, three near-misses happened during morning drop-off. Some might say signals take too long to install; however, painted high-visibility crosswalks can protect students immediately while permanent lights are built.",
      },
    ],
    vocabulary: [
      { word: "counterargument", aliases: ["although", "some may", "concern", "however", "objection"], def: { en: "A reasonable concern someone who disagrees might raise.", es: "Una preocupación razonable que alguien con otra opinión podría plantear." }, example: { en: "Addressing a counterargument makes your speech stronger.", es: "Responder un contraargumento fortalece tu discurso." }, cognate: "contraargumento" },
      { word: "proposal", aliases: ["propose", "recommend", "plan", "solution"], def: { en: "A clear, actionable plan presented to decision-makers.", es: "Un plan claro presentado ante quienes deciden." }, example: { en: "My proposal adds shaded seating to the courtyard.", es: "Mi propuesta agrega asientos con sombra." }, cognate: "propuesta" },
      { word: "evidence", aliases: ["survey", "data", "percent", "shows", "according"], def: { en: "Facts or observations that back up your claim.", es: "Datos u observaciones que respaldan tu afirmación." }, example: { en: "According to student feedback, more quiet space is needed.", es: "Según los comentarios, se necesita más espacio tranquilo." }, cognate: "evidencia" },
    ],
    scaffolds: {
      tier1: { en: "I propose ___ because ___. Evidence shows ___. Although some may worry about ___, however ___.", es: "Propongo ___ porque ___. La evidencia muestra ___. Aunque algunos se preocupen por ___, sin embargo ___." },
      tier2: { en: "Say three things: (1) your idea, (2) a fact and (3) one worry people may have and your answer.", es: "Di tres cosas: (1) tu idea, (2) un dato y (3) una preocupación que la gente pueda tener y tu respuesta." },
      tier3: { en: "Give your 60-second pitch. Join your ideas, use evidence and answer the other side fairly.", es: "Da tu propuesta de 60 segundos. Une tus ideas, usa evidencia y responde al otro lado de forma justa." },
    },
    rubric: {
      contentConcepts: [
        { id: "claim-ev", label: { en: "Your idea and a fact", es: "Tu idea y un dato" }, keywords: ["propose", "recommend", "need", "should", "evidence", "survey", "students", "because", "data", "shows"], hint: { en: "Tell your idea. Give one fact that supports it.", es: "Di tu idea. Da un dato que la apoye." } },
        { id: "counter", label: { en: "Answers the other side", es: "Responde al otro lado" }, keywords: ["although", "however", "some may", "some might", "cost", "concern", "worry", "while", "even though"], hint: { en: "Name one worry people may have, like cost or time. Then answer it.", es: "Nombra una preocupación que la gente pueda tener, como el costo o el tiempo. Luego respóndela." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "signposts", label: { en: "Words that guide your listener", es: "Palabras que guían a quien escucha" }, markers: ["propose", "according", "although", "however", "therefore", "finally", "because"], modelCue: { en: "Help your listener follow you. Use 'Although... however...'.", es: "Ayuda a quien te escucha. Usa 'Although... however...'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New question: You want a longer recess. Someone asks, 'Won't longer recess take away instructional time?' Answer in two sentences.",
        es: "Nueva pregunta: Quieres un recreo más largo. Alguien pregunta: 'Won't longer recess take away instructional time?' Responde en dos oraciones.",
      },
      expectedKeywords: ["although", "however", "focus", "learn", "attention", "break", "because"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  {
    id: "v68-science-explainer",
    version: "1.0.0",
    system: "voice",
    gradeBand: "6-8",
    widaCluster: "Grades 6–8",
    widaStandard: "ELD-SC.6-8.Explain.Expressive",
    keyLanguageUse: "Explain",
    languageExpectation: "Present a clear spoken scientific explanation translating complex processes for a general audience.",
    title: { en: "Podcast Science Explainer", es: "Explicador Científico de Podcast" },
    intro: {
      en: "You have a 1-minute science podcast. Today's question: Why are cities hotter than forests at night? Listen to two examples. Record your answer. Then make it clearer.",
      es: "Tienes un pódcast de ciencias de 1 minuto. La pregunta de hoy: ¿Por qué las ciudades son más calientes que los bosques de noche? Escucha dos ejemplos. Graba tu respuesta. Luego hazla más clara.",
    },
    purpose: {
      en: "Explain how things take in heat and let it go. Make it clear for any listener.",
      es: "Explica cómo las cosas absorben el calor y lo sueltan. Que sea claro para cualquier persona.",
    },
    contentObjective: {
      en: "Explain why concrete/asphalt retains and re-radiates heat compared to vegetated soil.",
      es: "Explicar por qué el concreto y el asfalto retienen calor frente a la vegetación.",
    },
    languageObjective: {
      en: "Use audience-friendly analogies and precise causal transitions ('As a result...', 'In contrast...').",
      es: "Usar comparaciones claras y conectores causales ('As a result...', 'In contrast...').",
    },
    models: [
      {
        labelEn: "Model A (Analogy-Driven)",
        labelEs: "Modelo A (Con analogía)",
        text: "Have you noticed how downtown stays warm after sunset? Dark asphalt and concrete act like giant heat batteries, absorbing sunlight all afternoon and releasing it slowly at night. In contrast, forest trees shade the ground and cool the air as moisture evaporates.",
      },
      {
        labelEn: "Model B (Mechanism-Focused)",
        labelEs: "Modelo B (Enfocado en mecanismo)",
        text: "Cities stay warmer at night because dense buildings and roads trap thermal energy during the day. After sunset, those surfaces re-radiate stored heat into the air. Consequently, urban neighborhoods can remain several degrees warmer than nearby woods.",
      },
    ],
    vocabulary: [
      { word: "absorb", aliases: ["absorbs", "trap", "store", "stores"], def: { en: "To take in and hold energy such as heat.", es: "Tomar y retener energía como el calor." }, example: { en: "Concrete absorbs solar energy all day.", es: "El concreto absorbe energía solar todo el día." }, cognate: "absorber" },
      { word: "release", aliases: ["radiate", "re-radiate", "give off"], def: { en: "To let stored heat flow back into the surrounding air.", es: "Liberar el calor guardado de vuelta al aire." }, example: { en: "Streets release heat slowly after sunset.", es: "Las calles liberan calor tras el atardecer." }, cognate: "liberar" },
      { word: "in contrast", aliases: ["whereas", "unlike", "forest", "trees"], def: { en: "A transition showing a clear difference between two things.", es: "Un conector que muestra una diferencia clara." }, example: { en: "In contrast, shaded forests cool down rapidly.", es: "En contraste, los bosques se enfrían rápido." }, cognate: "en contraste" },
    ],
    scaffolds: {
      tier1: { en: "Cities stay warm at night because ___ absorbs ___ during the day and releases it ___. In contrast, forests ___.", es: "Las ciudades siguen calientes de noche porque ___ absorbe ___ de día y lo libera ___. En contraste, los bosques ___." },
      tier2: { en: "Explain two parts: (1) how streets and buildings hold heat and let it go and (2) what is different in a forest.", es: "Explica dos partes: (1) cómo las calles y los edificios guardan y sueltan calor y (2) qué es diferente en un bosque." },
      tier3: { en: "Record a clear 1-minute answer. Compare how a city and a forest cool down at night.", es: "Graba una respuesta clara de 1 minuto. Compara cómo se enfrían de noche una ciudad y un bosque." },
    },
    rubric: {
      contentConcepts: [
        { id: "urban-store", label: { en: "How the city holds heat", es: "Cómo la ciudad guarda el calor" }, keywords: ["asphalt", "concrete", "building", "road", "absorb", "store", "trap", "release", "radiate", "heat"], hint: { en: "Concrete and asphalt get hot in the day. Tell what happens to that heat after sunset.", es: "El concreto y el asfalto se calientan de día. Di qué pasa con ese calor después de la puesta del sol." } },
        { id: "forest-contrast", label: { en: "How the forest cools down", es: "Cómo se enfría el bosque" }, keywords: ["forest", "tree", "shade", "cool", "evaporat", "soil", "woods", "plant"], hint: { en: "Tell how trees and soil cool down. How is that different from the city?", es: "Di cómo se enfrían los árboles y la tierra. ¿En qué es diferente de la ciudad?" } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "contrast-link", label: { en: "Words that compare and tell why", es: "Palabras que comparan y dicen por qué" }, markers: ["in contrast", "whereas", "unlike", "consequently", "as a result", "because"], modelCue: { en: "Compare the city and the forest. Use 'In contrast' or 'Whereas'.", es: "Compara la ciudad y el bosque. Usa 'In contrast' o 'Whereas'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New question: At noon, beach sand is burning hot, but the ocean feels cool. Why? Explain it to a younger child.",
        es: "Nueva pregunta: Al mediodía, la arena de la playa quema, pero el mar se siente fresco. ¿Por qué? Explícalo a un niño menor.",
      },
      expectedKeywords: ["sand", "water", "heat", "faster", "contrast", "whereas", "because"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  // ── 5. LANGUAGE DIRECTOR STUDIO (6–8) ─────────────────────────────────────────────────────
  {
    id: "d68-two-perspectives",
    version: "1.0.0",
    system: "director",
    gradeBand: "6-8",
    widaCluster: "Grades 6–8",
    widaStandard: "ELD-LA.6-8.Narrate.Expressive",
    keyLanguageUse: "Narrate",
    languageExpectation: "Craft a multi-perspective narrative using appositives, subordinating conjunctions, and implied characterization.",
    title: { en: "The Midnight Mural: Two Perspectives", es: "El Mural de Medianoche: Dos Perspectivas" },
    intro: {
      en: "A mural appears on the old train bridge overnight. Nobody knows who painted it. Write three scenes. Use action and dialogue to show what two characters think about it.",
      es: "Un mural aparece de noche en el viejo puente del tren. Nadie sabe quién lo pintó. Escribe tres escenas. Usa acción y diálogo para mostrar qué piensan dos personajes.",
    },
    purpose: {
      en: "Tell one event in three scenes. Show how two characters see it in different ways.",
      es: "Cuenta un evento en tres escenas. Muestra cómo dos personajes lo ven de forma distinta.",
    },
    contentObjective: {
      en: "Use perspective, implied meaning, and characterization to develop narrative tension.",
      es: "Usar perspectiva, significado implícito y caracterización para crear tensión narrativa.",
    },
    languageObjective: {
      en: "Apply TWR appositives and subordinating conjunctions (although, while, before) inside original fiction.",
      es: "Aplicar aposiciones y conjunciones subordinadas (although, while, before) en ficción original.",
    },
    settings: ["Old Train Bridge", "Harbor Overpass", "Brick Alleyway"],
    moods: ["sunset", "stormy", "bright"],
    twrFocus: { en: "Try this: After a name, add words that tell who the person is ('Elena, a retired rail worker,'). This is an APPOSITIVE. Then start one sentence with Although, While or Before.", es: "Prueba esto: Después de un nombre, agrega palabras que digan quién es ('Elena, a retired rail worker,'). Esto es una APOSICIÓN. Luego empieza una oración con Although, While o Before." },
    starterBeats: [
      "Although the morning fog still hung low, Elena, a retired rail worker, stopped beneath the bridge.",
      "Across the street, Marcus noticed the painted details and argued that...",
      "Before the city crew arrived, both realized...",
    ],
    vocabulary: [
      { word: "perspective", aliases: ["view", "interpret", "assumed", "believed"], def: { en: "A character's personal way of seeing an event.", es: "La forma personal en que un personaje ve un hecho." }, example: { en: "From Marcus's perspective, the mural honored the neighborhood.", es: "Desde la perspectiva de Marcus, el mural honraba al barrio." }, cognate: "perspectiva" },
      { word: "implied", aliases: ["showed", "hinted", "detail", "expression", "paused"], def: { en: "Suggested through actions or details without stating it directly.", es: "Sugerido con acciones o detalles sin decirlo directamente." }, example: { en: "Her quiet smile implied that she recognized the artist.", es: "Su sonrisa tranquila sugería que reconocía al artista." }, cognate: "implícito" },
      { word: "appositive", aliases: ["worker", "artist", "neighbor", "student"], def: { en: "A descriptive phrase set off by commas that renames a noun.", es: "Una frase entre comas que describe o aclara a un sustantivo." }, example: { en: "Elena, a retired rail worker, traced the painted date.", es: "Elena, una trabajadora ferroviaria jubilada, miró la fecha." }, cognate: "aposición" },
    ],
    scaffolds: {
      tier1: { en: "Although ___, [Name], a ___, noticed ___. While [Second Character] saw ___, finally they realized ___.", es: "Aunque ___, [Nombre], un ___, notó ___. Mientras [Segundo personaje] veía ___, finalmente comprendieron ___." },
      tier2: { en: "Write three things: what each character thinks, one appositive between commas and one sentence with Although, While or Before.", es: "Escribe tres cosas: qué piensa cada personaje, una aposición entre comas y una oración con Although, While o Before." },
      tier3: { en: "Write all three scenes. Then make them better. Show what each character is like and how their ideas change.", es: "Escribe las tres escenas. Luego mejóralas. Muestra cómo es cada personaje y cómo cambian sus ideas." },
    },
    rubric: {
      contentConcepts: [
        { id: "two-views", label: { en: "Two characters see it differently", es: "Dos personajes lo ven de forma distinta" }, keywords: ["elena", "marcus", "thought", "argued", "saw", "believed", "perspective", "different", "noticed"], hint: { en: "Show what each character thinks about the mural.", es: "Muestra qué piensa cada personaje del mural." } },
        { id: "shift", label: { en: "What changes at the end", es: "Qué cambia al final" }, keywords: ["realized", "understood", "together", "artist", "history", "community", "protect", "saved", "agreed"], hint: { en: "In Scene 3, show what changes between the characters.", es: "En la escena 3, muestra qué cambia entre los personajes." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "twr-sub-app", label: { en: "A sentence with although, while or before", es: "Una oración con although, while o before" }, markers: ["although", "while", "before", "because", "even though", "whereas", ","], modelCue: { en: "Start one sentence with 'Although' or 'While'. After a name, add words between commas that tell who the person is.", es: "Empieza una oración con 'Although' o 'While'. Después de un nombre, agrega palabras entre comas que digan quién es." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New sentence: Join and improve these two sentences: 'Sam opened the gate. It was raining.' Use 'although', and add words that tell who Sam is.",
        es: "Nueva oración: Une y mejora estas dos oraciones: 'Sam opened the gate. It was raining.' Usa 'although' y agrega palabras que digan quién es Sam.",
      },
      expectedKeywords: ["although", "sam", "rain", "gate"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards + TWR" },
  },

  {
    id: "d68-documentary-script",
    version: "1.0.0",
    system: "director",
    gradeBand: "6-8",
    widaCluster: "Grades 6–8",
    widaStandard: "ELD-LA.6-8.Inform.Expressive",
    keyLanguageUse: "Inform",
    languageExpectation: "Outline and narrate a cohesive mini-documentary script connecting cause, evidence, and audience takeaway.",
    title: { en: "Mini-Documentary Director's Cut", es: "Guion de Mini-Documental" },
    intro: {
      en: "Make a short film about a language or a tradition in your community. Write three scenes: a strong beginning, real details and an ending that tells why it matters.",
      es: "Haz una película corta sobre un idioma o una tradición de tu comunidad. Escribe tres escenas: un comienzo fuerte, detalles reales y un final que diga por qué importa.",
    },
    purpose: {
      en: "Write the words for your film. Think about who will watch it, and join your ideas.",
      es: "Escribe las palabras de tu película. Piensa en quién la verá y une tus ideas.",
    },
    contentObjective: {
      en: "Organize an informative multimedia script from hook to evidence to broader significance.",
      es: "Organizar un guion informativo desde el inicio hasta la evidencia y el significado.",
    },
    languageObjective: {
      en: "Combine ideas using subordinating conjunctions and audience-aware descriptive language.",
      es: "Combinar ideas con conjunciones subordinadas y lenguaje descriptivo.",
    },
    settings: ["Neighborhood Kitchen", "Community Plaza", "School Auditorium"],
    moods: ["bright", "sunset", "stormy"],
    twrFocus: { en: "Try this: Join your beginning and why it matters in one sentence. Use SINCE, WHILE or ALTHOUGH.", es: "Prueba esto: Une tu comienzo y por qué importa en una oración. Usa SINCE, WHILE o ALTHOUGH." },
    starterBeats: [
      "Every weekend, music and two languages fill our neighborhood plaza.",
      "When elders share stories with younger neighbors, ...",
      "Although neighborhoods change over time, this tradition matters because...",
    ],
    vocabulary: [
      { word: "heritage", aliases: ["tradition", "culture", "language", "roots"], def: { en: "Traditions, languages, and stories passed across generations.", es: "Tradiciones, idiomas e historias transmitidas entre generaciones." }, example: { en: "Shared recipes preserve family heritage.", es: "Las recetas compartidas preservan el patrimonio." }, cognate: "herencia" },
      { word: "generation", aliases: ["elders", "grandparents", "youth", "younger"], def: { en: "People born and living around the same time period.", es: "Personas nacidas en una misma época." }, example: { en: "Each generation adds its own voice.", es: "Cada generación aporta su propia voz." }, cognate: "generación" },
      { word: "significance", aliases: ["matters", "meaning", "connects", "identity"], def: { en: "The deeper importance of an event or tradition.", es: "La importancia profunda de una tradición." }, example: { en: "The final scene explains the tradition's significance.", es: "La escena final explica su importancia." }, cognate: "significado" },
    ],
    scaffolds: {
      tier1: { en: "Every ___, our community ___. When ___, people learn ___. Although ___, this tradition matters because ___.", es: "Cada ___, nuestra comunidad ___. Cuando ___, la gente aprende ___. Aunque ___, esta tradición importa porque ___." },
      tier2: { en: "Write all three scenes: what we see or hear first, one real detail or voice and why it matters today.", es: "Escribe las tres escenas: qué vemos u oímos primero, un detalle o una voz real y por qué importa hoy." },
      tier3: { en: "Write the words for your film. Then make them better. Help each idea lead to the next one.", es: "Escribe las palabras de tu película. Luego mejóralas. Haz que cada idea lleve a la siguiente." },
    },
    rubric: {
      contentConcepts: [
        { id: "scene-detail", label: { en: "A real detail about the tradition", es: "Un detalle real de la tradición" }, keywords: ["language", "music", "food", "story", "stories", "plaza", "family", "elders", "tradition", "heritage"], hint: { en: "In Scene 1 or 2, add something people see, hear, smell or say.", es: "En la escena 1 o 2, agrega algo que la gente ve, oye, huele o dice." } },
        { id: "takeaway", label: { en: "Why it matters", es: "Por qué importa" }, keywords: ["matters", "connects", "identity", "remember", "preserve", "future", "community", "generation", "because"], hint: { en: "In Scene 3, tell why this tradition matters.", es: "En la escena 3, di por qué importa esta tradición." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "doc-combine", label: { en: "Joining words (when / although / since / because)", es: "Palabras para unir ideas (when / although / since / because)" }, markers: ["when", "although", "since", "while", "because", "therefore"], modelCue: { en: "Join your scenes. Use 'When...', 'Although...' or 'Since...'.", es: "Une tus escenas. Usa 'When...', 'Although...' o 'Since...'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New film: Your film is about a community garden. Write the last two sentences. Use 'although' and 'because'.",
        es: "Nueva película: Tu película trata de un jardín comunitario. Escribe las dos últimas oraciones. Usa 'although' y 'because'.",
      },
      expectedKeywords: ["although", "because", "garden", "community", "grow", "together"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards + TWR" },
  },

  // ── 6. FUTURE PROBLEM-SOLVING COUNCIL (6–8) ───────────────────────────────────────────────
  {
    id: "c68-heat-action-council",
    version: "1.0.0",
    system: "council",
    gradeBand: "6-8",
    widaCluster: "Grades 6–8",
    widaStandard: "ELD-SS.6-8.Argue.Expressive",
    keyLanguageUse: "Argue",
    languageExpectation: "Construct a nuanced policy argument weighing data, stakeholder trade-offs, counterarguments, and new evidence.",
    title: { en: "City Extreme-Heat Budget Council", es: "Consejo de Presupuesto contra Calor Extremo" },
    intro: {
      en: "The city has $2M to keep people safe in the summer heat. There are three good plans. Some help people sooner than others. Pick a plan and tell why. Answer someone who disagrees. Then a new report will come.",
      es: "La ciudad tiene $2M para proteger a la gente del calor del verano. Hay tres buenos planes. Algunos ayudan antes que otros. Elige un plan y di por qué. Responde a alguien que no está de acuerdo. Luego llegará un informe nuevo.",
    },
    purpose: {
      en: "Decide how to spend the money. Use evidence. Change your plan if new facts come.",
      es: "Decide cómo gastar el dinero. Usa evidencia. Cambia tu plan si llegan datos nuevos.",
    },
    contentObjective: {
      en: "Evaluate competing public-policy trade-offs (short-term relief vs. long-term cooling and equity).",
      es: "Evaluar compensaciones de política pública (alivio inmediato vs. enfriamiento a largo plazo).",
    },
    languageObjective: {
      en: "Argue with claim, data citation, counterargument ('While critics note...'), and revision.",
      es: "Argumentar con afirmación, datos, contraargumento y revisión.",
    },
    options: [
      { id: "trees", labelEn: "Urban Tree Corridors ($2M)", labelEs: "Corredores de árboles ($2M)", detailEn: "Plants 1,500 trees. They lower the heat by 8°F in 5 years. They help less this summer.", detailEs: "Planta 1,500 árboles. Bajan el calor 8°F en 5 años. Ayudan menos este verano." },
      { id: "centers", labelEn: "24/7 Cooling Centers & Transit ($2M)", labelEs: "Centros de enfriamiento 24/7 ($2M)", detailEn: "Can save lives this summer. The city must pay to run them every year.", detailEs: "Puede salvar vidas este verano. La ciudad debe pagar cada año para mantenerlos." },
      { id: "hybrid", labelEn: "Split Hybrid Plan ($1M Cooling + $1M Cool Roofs/Trees)", labelEs: "Plan Híbrido ($1M Centros + $1M Techos/Árboles)", detailEn: "Opens cooling centers now and adds cool roofs on the hottest blocks.", detailEs: "Abre centros frescos ahora y pone techos frescos en las cuadras más calientes." },
    ],
    stakeholders: [
      { name: "Dr. Patel (Public Health)", concernEn: "Older people with no air conditioner need help right away in July.", concernEs: "Las personas mayores sin aire acondicionado necesitan ayuda de inmediato en julio.", keywords: ["immediate", "senior", "cooling", "center", "health", "july", "summer", "hybrid", "safe"] },
      { name: "Youth Climate Coalition", concernEn: "Wants the city to be cooler for many summers.", concernEs: "Quiere que la ciudad sea más fresca por muchos veranos.", keywords: ["trees", "roof", "long-term", "permanent", "future", "hybrid", "shade", "canopy", "years"] },
    ],
    twistEvidence: {
      en: "NEW FACT: A new map shows three low-income blocks. They are 11°F hotter than the city average and have the fewest bus stops! Change your plan to help those blocks first.",
      es: "NUEVO DATO: Un mapa nuevo muestra tres cuadras de bajos ingresos. Están 11°F más calientes que el promedio de la ciudad y tienen menos paradas de autobús. Cambia tu plan para ayudar primero a esas cuadras.",
    },
    twistKeywords: ["priority", "prioritize", "highest", "11", "low-income", "equity", "bus", "transit", "blocks", "hottest"],
    vocabulary: [
      { word: "allocation", aliases: ["budget", "funding", "split", "invest"], def: { en: "How limited money or resources are divided among priorities.", es: "Cómo se divide un presupuesto limitado entre prioridades." }, example: { en: "A split allocation addresses both urgent and long-term risk.", es: "Una asignación dividida atiende riesgos urgentes y futuros." }, cognate: "asignación" },
      { word: "equity", aliases: ["fair", "highest-risk", "low-income", "prioritize", "hottest"], def: { en: "Directing resources first to the communities facing the greatest risk.", es: "Dirigir recursos primero a las comunidades con mayor riesgo." }, example: { en: "Equity requires prioritizing the blocks that are 11°F hotter.", es: "La equidad exige priorizar las zonas 11°F más calientes." }, cognate: "equidad" },
      { word: "trade-off", aliases: ["although", "however", "whereas", "short-term", "long-term"], def: { en: "A balance between two competing advantages.", es: "Un equilibrio entre dos ventajas que compiten." }, example: { en: "While trees take years to mature, cool roofs act immediately.", es: "Aunque los árboles tardan años, los techos frescos actúan ya." }, cognate: "compensación" },
    ],
    scaffolds: {
      tier1: { en: "I recommend the ___ plan because ___. Although critics may point out ___, however ___. Based on the new equity map, we must prioritize ___.", es: "Recomiendo el plan ___ porque ___. Aunque algunos señalen ___, sin embargo ___. Según el mapa de equidad, debemos priorizar ___." },
      tier2: { en: "Tell how you will spend the money and why. Say who has to wait. Use the new map (11°F hotter).", es: "Di cómo gastarás el dinero y por qué. Di quién tiene que esperar. Usa el mapa nuevo (11°F más)." },
      tier3: { en: "Write to the council. Compare help this summer with cooling that lasts. Answer the other side, and tell how your plan is fair to the hottest blocks.", es: "Escribe al consejo. Compara la ayuda de este verano con el enfriamiento que dura. Responde al otro lado y di cómo tu plan es justo con las cuadras más calientes." },
    },
    rubric: {
      contentConcepts: [
        { id: "allocation", label: { en: "A clear plan for the money", es: "Un plan claro para el dinero" }, keywords: ["tree", "center", "cooling", "hybrid", "split", "roof", "recommend", "allocate", "plan"], hint: { en: "Tell how you will spend the $2M.", es: "Di cómo gastarás los $2M." } },
        { id: "equity-tradeoff", label: { en: "What you give up, or the new map", es: "Lo que pierdes, o el mapa nuevo" }, keywords: ["immediate", "long-term", "senior", "future", "equity", "11", "hottest", "prioritize", "bus", "blocks", "trade-off"], hint: { en: "Compare help now with help later, or use the new map (11°F hotter).", es: "Compara la ayuda de ahora con la de después, o usa el mapa nuevo (11°F más)." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "counter-arg", label: { en: "Words that answer the other side", es: "Palabras que responden al otro lado" }, markers: ["although", "however", "while", "whereas", "evidence", "according", "therefore", "prioritize"], modelCue: { en: "Answer the other side. Use 'Although... however...' and a fact from the map.", es: "Responde al otro lado. Usa 'Although... however...' y un dato del mapa." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New choice: A library can buy 50 new laptops or stay open in the evening. It cannot pay for all of both. Pick one, or split the money. Tell what you give up.",
        es: "Nueva elección: Una biblioteca puede comprar 50 computadoras o abrir por la noche. No puede pagar todo. Elige una o divide el dinero. Di qué pierdes.",
      },
      expectedKeywords: ["although", "however", "laptop", "hours", "recommend", "trade-off", "because"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },

  {
    id: "c68-research-supply-council",
    version: "1.0.0",
    system: "council",
    gradeBand: "6-8",
    widaCluster: "Grades 6–8",
    widaStandard: "ELD-MA.6-8.Argue.Expressive",
    keyLanguageUse: "Argue",
    languageExpectation: "Justify resource-distribution ratios using mathematical evidence and respond to changing constraints.",
    title: { en: "Expedition Resource Allocation Council", es: "Consejo de Distribución de Recursos" },
    intro: {
      en: "A science ship can carry only 1,200 kg for a 10-day trip. Three teams need space. Make a fair plan and use math to explain it. Then a storm will change the limit!",
      es: "Un barco de ciencias solo puede llevar 1,200 kg en un viaje de 10 días. Tres equipos necesitan espacio. Haz un plan justo y explícalo con matemáticas. ¡Luego una tormenta cambiará el límite!",
    },
    purpose: {
      en: "Share the space between the teams and tell why it is fair. Change your plan when the ship can carry 20% less.",
      es: "Reparte el espacio entre los equipos y di por qué es justo. Cambia tu plan cuando el barco pueda llevar 20% menos.",
    },
    contentObjective: {
      en: "Use ratios, percentages, and priority criteria to solve a resource-allocation problem.",
      es: "Usar proporciones, porcentajes y prioridades para distribuir recursos.",
    },
    languageObjective: {
      en: "Justify quantitative reasoning using 'proportion', 'whereas', 'therefore', and explicit math evidence.",
      es: "Justificar razonamiento cuantitativo usando proporciones y conectores lógicos.",
    },
    options: [
      { id: "equal", labelEn: "Equal 3-Way Split (400 kg each)", labelEs: "División igual (400 kg c/u)", detailEn: "Every team gets about 33% of the space. It does not matter how heavy their gear is.", detailEs: "Cada equipo recibe alrededor del 33% del espacio. No importa cuánto pese su equipo." },
      { id: "weighted", labelEn: "Mission-Weighted Ratio (50% Water / 30% Coral / 20% Drone)", labelEs: "Proporción ponderada (50% / 30% / 20%)", detailEn: "The heavy water-testing gear gets the most space. All three teams can still work.", detailEs: "El equipo pesado para probar el agua recibe más espacio. Los tres equipos pueden trabajar." },
      { id: "shared", labelEn: "Shared Modular Gear + Safety Reserve", labelEs: "Equipo compartido + reserva de seguridad", detailEn: "Teams share power packs. This saves 180 kg, so there is extra room to stay safe.", detailEs: "Los equipos comparten baterías. Esto ahorra 180 kg y deja espacio extra para estar seguros." },
    ],
    stakeholders: [
      { name: "Water Chemistry Team", concernEn: "Needs at least 450 kg for the deep-water tools. With less, the mission fails.", concernEs: "Necesita al menos 450 kg para las herramientas de agua profunda. Con menos, la misión falla.", keywords: ["water", "450", "50%", "600", "core", "weighted", "priority", "shared"] },
      { name: "Ship Safety Officer", concernEn: "Wants the ship to stay under the safe weight and keep the emergency gear.", concernEs: "Quiere que el barco no pase el peso seguro y que lleve el equipo de emergencia.", keywords: ["safety", "limit", "weight", "reserve", "margin", "960", "storm", "reduce", "20%"] },
    ],
    twistEvidence: {
      en: "NEW FACT: The sea is rough. The ship can carry 20% less (from 1,200 kg down to 960 kg)! Change your plan. Show how the teams stay under 960 kg and still do the most important science.",
      es: "NUEVO DATO: El mar está agitado. El barco puede llevar 20% menos (de 1,200 kg a 960 kg). Cambia tu plan. Muestra cómo los equipos no pasan de 960 kg y aún hacen la ciencia más importante.",
    },
    twistKeywords: ["960", "20%", "reduce", "cut", "share", "shared", "storm", "safety", "kg"],
    vocabulary: [
      { word: "proportion", aliases: ["ratio", "percent", "%", "split"], def: { en: "A part or share compared to the whole amount.", es: "Una parte o porción comparada con el total." }, example: { en: "Allocating 50% gives the water team 480 kg out of 960 kg.", es: "Asignar 50% da 480 kg de 960 kg." }, cognate: "proporción" },
      { word: "criterion", aliases: ["priority", "essential", "core", "criteria"], def: { en: "A clear rule used to decide what matters most.", es: "Una regla clara para decidir qué es más importante." }, example: { en: "Our main criterion is protecting core safety and data.", es: "Nuestro criterio principal es proteger la seguridad." }, cognate: "criterio" },
      { word: "constraint", aliases: ["limit", "960", "1200", "capacity"], def: { en: "A numerical limit that cannot be exceeded.", es: "Un límite numérico que no se puede superar." }, example: { en: "The storm tightened our weight constraint to 960 kg.", es: "La tormenta redujo el límite a 960 kg." }, cognate: "restricción" },
    ],
    scaffolds: {
      tier1: { en: "I recommend ___ because ___. Even after the 20% storm cut to 960 kg, this ratio works because ___. Whereas an equal split ___, our plan ___.", es: "Recomiendo ___ porque ___. Incluso tras el recorte del 20% a 960 kg, esta proporción funciona porque ___." },
      tier2: { en: "Use numbers (kg or %) to explain your plan. Compare it with another plan. Then make it fit the 960 kg limit.", es: "Usa números (kg o %) para explicar tu plan. Compáralo con otro plan. Luego ajústalo al límite de 960 kg." },
      tier3: { en: "Use math to show that your plan is fair. It must help the science teams and stay under 960 kg.", es: "Usa matemáticas para mostrar que tu plan es justo. Debe ayudar a los equipos y no pasar de 960 kg." },
    },
    rubric: {
      contentConcepts: [
        { id: "ratio-plan", label: { en: "A clear plan to share the space", es: "Un plan claro para repartir el espacio" }, keywords: ["weighted", "shared", "equal", "ratio", "50%", "proportion", "kg", "recommend", "split"], hint: { en: "Tell how you will share the space. Use a ratio or a weight.", es: "Di cómo repartirás el espacio. Usa una razón o un peso." } },
        { id: "constraint-adapt", label: { en: "Enough for the science, and under 960 kg", es: "Suficiente para la ciencia y menos de 960 kg" }, keywords: ["450", "960", "safety", "water", "storm", "20%", "share", "limit", "core"], hint: { en: "Show that the water team gets 450 kg, or that the total is under 960 kg.", es: "Muestra que el equipo del agua recibe 450 kg o que el total es menos de 960 kg." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "math-justify", label: { en: "Reason words with numbers", es: "Palabras de razón con números" }, markers: ["because", "whereas", "therefore", "although", "ratio", "%", "kg", "however"], modelCue: { en: "Use 'Whereas...' or 'Therefore...'. Add numbers in kg or %.", es: "Usa 'Whereas...' o 'Therefore...'. Agrega números en kg o %." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New plan: A school club meets for 60 minutes and has 3 topics. One topic needs half the time. How will you share the time? Tell why it is fair.",
        es: "Nuevo plan: Un club se reúne 60 minutos y tiene 3 temas. Un tema necesita la mitad del tiempo. ¿Cómo repartirás el tiempo? Di por qué es justo.",
      },
      expectedKeywords: ["30", "15", "half", "minutes", "because", "fair", "ratio"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },
];
