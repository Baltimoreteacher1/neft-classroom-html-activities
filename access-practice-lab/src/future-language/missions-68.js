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
      en: "Downtown surface temperatures spike 9°F higher than nearby suburbs during heat waves. Inspect the urban thermal clues, propose a two-part redesign, and watch the city district respond.",
      es: "Las temperaturas del centro suben 9°F más que en zonas cercanas durante olas de calor. Inspecciona las pistas, propón un rediseño de dos partes y observa la respuesta de la ciudad.",
    },
    purpose: {
      en: "Explain how urban canopy and permeable/reflective infrastructure reduce heat and stormwater runoff.",
      es: "Explica cómo la arborización y las superficies permeables reducen el calor y las inundaciones.",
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
      { id: "asphalt", labelEn: "Dark Asphalt Corridor", labelEs: "Corredor de asfalto oscuro", clueEn: "Absorbs 85% of solar radiation and radiates stored heat past midnight.", clueEs: "Absorbe el 85% de la radiación solar y libera calor hasta la medianoche." },
      { id: "canopy", labelEn: "Tree-Canopy Deficit", labelEs: "Déficit de árboles", clueEn: "Blocks with fewer than 15% trees measure 7–9°F hotter and lack shade for transit riders.", clueEs: "Las cuadras con menos de 15% de árboles son 7–9°F más calientes." },
      { id: "storm", labelEn: "Stormwater Drain", labelEs: "Desagüe pluvial", clueEn: "Permeable bioswales cool the air through evapotranspiration AND prevent street flooding.", clueEs: "Los jardines pluviales enfrían el aire y evitan inundaciones." },
    ],
    vocabulary: [
      { word: "mitigate", aliases: ["reduce", "lower", "cool", "decrease"], def: { en: "To make a severe problem like extreme heat less harmful.", es: "Hacer menos grave un problema como el calor extremo." }, example: { en: "Expanding tree canopy mitigates afternoon heat spikes.", es: "Ampliar la sombra de árboles mitiga los picos de calor." }, cognate: "mitigar" },
      { word: "permeable", aliases: ["bioswale", "drainage", "absorb", "flood", "rain"], def: { en: "Allowing rainwater to soak into the ground instead of pooling.", es: "Que permite que el agua de lluvia se filtre al suelo." }, example: { en: "Permeable pavement reduces street flooding.", es: "El pavimento permeable reduce las inundaciones." }, cognate: "permeable" },
      { word: "radiation", aliases: ["heat", "asphalt", "reflect", "reflective", "albedo"], def: { en: "Energy from sunlight absorbed or reflected by surfaces.", es: "Energía solar absorbida o reflejada por las superficies." }, example: { en: "Reflective roofs bounce solar radiation away.", es: "Los techos reflectantes rebotan la radiación solar." }, cognate: "radiación" },
    ],
    scaffolds: {
      tier1: { en: "Because dark asphalt absorbs ___, the district should install ___ to mitigate heat. In addition, ___ will address stormwater because ___.", es: "Debido a que el asfalto oscuro absorbe ___, el distrito debe instalar ___ para mitigar el calor. Además, ___." },
      tier2: { en: "Address both mechanisms: (1) heat absorption/canopy cooling and (2) permeable stormwater drainage, using subordinating connectors.", es: "Aborda ambos mecanismos: (1) calor/árboles y (2) drenaje permeable." },
      tier3: { en: "Construct a multi-causal explanation for Engineer Priya detailing how your redesign lowers heat and manages runoff.", es: "Construye una explicación multicausal para la ingeniera Priya." },
    },
    rubric: {
      contentConcepts: [
        { id: "cooling", label: { en: "Heat-island cooling mechanism", es: "Mecanismo de enfriamiento urbano" }, keywords: ["tree", "canopy", "shade", "reflect", "reflective", "roof", "mitigate", "asphalt", "cool"], concernPrompt: { en: "Priya asks: How does your plan directly reduce the 85% solar heat absorption on the corridor?", es: "Priya pregunta: ¿Cómo reduce tu plan el 85% de calor absorbido?" }, hint: { en: "Combine tree canopy or reflective surfaces to reduce solar heat.", es: "Combina árboles o superficies reflectantes." } },
        { id: "runoff", label: { en: "Stormwater / co-benefit", es: "Drenaje pluvial o cobeneficio" }, keywords: ["permeable", "bioswale", "flood", "rain", "stormwater", "drain", "water", "soak"], concernPrompt: { en: "Priya notes: Heat dropped, but heavy storms still flood this avenue. Revise your explanation to address stormwater too.", es: "Priya señala: El calor bajó, pero las tormentas aún inundan la avenida. Revisa tu explicación." }, hint: { en: "Check the Stormwater Drain clue about permeable bioswales.", es: "Revisa la pista del desagüe pluvial." } },
      ],
      misconceptions: [
        { id: "more-asphalt", label: { en: "Adding dark pavement cools cities", es: "Más asfalto enfría" }, triggers: ["more asphalt cools", "remove trees for cooling"], modelCounterEvidence: { en: "Dark asphalt absorbs 85% of solar radiation, increasing urban heat rather than lowering it.", es: "El asfalto oscuro absorbe 85% de la radiación solar, aumentando el calor." }, repairPrompt: { en: "Use the canopy and reflective surface clues to revise your causal explanation.", es: "Usa las pistas de árboles y superficies claras para revisar." } },
      ],
      languageFeatures: [
        { id: "academic-causal", label: { en: "Academic causal/subordinating clauses", es: "Cláusulas causales académicas" }, markers: ["because", "whereas", "consequently", "therefore", "although", "in addition", "mitigate", "reduces"], modelCue: { en: "Connect causes and co-benefits using 'whereas', 'therefore', or 'in addition'.", es: "Conecta causas y beneficios con 'whereas', 'therefore' o 'in addition'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: A coastal town faces both rising summer heat and salt-water street flooding. Explain one nature-based infrastructure change that addresses both risks.",
        es: "Nuevo escenario: Un pueblo costero enfrenta calor extremo e inundaciones. Explica un cambio de infraestructura basado en la naturaleza que atienda ambos riesgos.",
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
      en: "Mission Control needs a technical brief on where to anchor the Lunar South Pole base. Investigate sunlight craters, ice deposits, and radiation shielding so the habitat activates.",
      es: "Control de Misión necesita un informe técnico sobre dónde ubicar la base lunar. Investiga cráteres con luz, hielo y escudo contra radiación.",
    },
    purpose: {
      en: "Inform Mission Control how site selection balances solar power, water ice, and radiation safety.",
      es: "Informa a Control de Misión cómo equilibrar energía solar, hielo de agua y protección contra radiación.",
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
      { id: "rim", labelEn: "Crater Rim", labelEs: "Borde del cráter", clueEn: "Receives near-continuous sunlight (86% of the lunar year) for solar arrays.", clueEs: "Recibe luz solar casi continua (86% del año lunar) para paneles solares." },
      { id: "ice", labelEn: "Shadowed Basin", labelEs: "Cuenca en sombra", clueEn: "Contains frozen water ice that can be converted into drinking water and oxygen.", clueEs: "Contiene hielo de agua convertible en agua potable y oxígeno." },
      { id: "regolith", labelEn: "Regolith Layer", labelEs: "Capa de regolito", clueEn: "Covering the dome with 2 meters of lunar soil (regolith) shields astronauts from solar radiation.", clueEs: "Cubrir el domo con 2 metros de regolito protege contra la radiación solar." },
    ],
    vocabulary: [
      { word: "constraint", aliases: ["limit", "challenge", "factor"], def: { en: "A strict requirement or limit an engineering design must satisfy.", es: "Un requisito o límite estricto que un diseño debe cumplir." }, example: { en: "Radiation exposure is a critical safety constraint.", es: "La radiación es una restricción crítica de seguridad." }, cognate: "restricción" },
      { word: "regolith", aliases: ["soil", "shield", "radiation", "dome"], def: { en: "Loose rock and dust covering the moon's surface, useful for shielding.", es: "Polvo y roca lunar útil como escudo protector." }, example: { en: "Two meters of regolith shields the crew from radiation.", es: "Dos metros de regolito protegen a la tripulación." }, cognate: "regolito" },
      { word: "synthesize", aliases: ["combine", "balance", "evidence", "both"], def: { en: "To combine facts from multiple sources into one clear brief.", es: "Combinar datos de varias fuentes en un informe claro." }, example: { en: "The rim location balances solar power with ice access.", es: "El borde equilibra energía solar y acceso al hielo." }, cognate: "sintetizar" },
    ],
    scaffolds: {
      tier1: { en: "Based on the site data, the habitat should anchor near the ___ because ___. Furthermore, the crew must shield the base with ___ to ___.", es: "Según los datos, el hábitat debe ubicarse cerca de ___ porque ___. Además, la tripulación debe proteger la base con ___." },
      tier2: { en: "Synthesize at least two mission constraints (solar rim + water ice OR regolith radiation shielding) with technical connectors.", es: "Sintetiza al menos dos restricciones de la misión con conectores técnicos." },
      tier3: { en: "Deliver a concise technical brief for Commander Vance synthesizing site power, water, and radiation protection.", es: "Entrega un informe técnico conciso para el Comandante Vance." },
    },
    rubric: {
      contentConcepts: [
        { id: "power-water", label: { en: "Solar rim & water-ice access", es: "Energía solar y acceso a hielo" }, keywords: ["rim", "solar", "sunlight", "86%", "ice", "water", "oxygen", "crater"], concernPrompt: { en: "Commander Vance asks: How will the habitat generate reliable power and access water ice?", es: "Vance pregunta: ¿Cómo generará energía y accederá al hielo?" }, hint: { en: "Connect the Crater Rim sunlight (86%) with the nearby Shadowed Basin ice.", es: "Conecta la luz del borde con el hielo cercano." } },
        { id: "shielding", label: { en: "Regolith radiation shielding", es: "Escudo de regolito contra radiación" }, keywords: ["regolith", "radiation", "shield", "soil", "protect", "dome", "2 meters"], concernPrompt: { en: "Commander Vance asks: Power and water look solid, but how will astronauts stay safe from solar radiation?", es: "Vance pregunta: ¿Cómo protegeremos a los astronautas de la radiación?" }, hint: { en: "Check the Regolith Layer clue.", es: "Revisa la pista de la capa de regolito." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "cohesion", label: { en: "Technical cohesion (based on / furthermore / consequently)", es: "Cohesión técnica" }, markers: ["based on", "furthermore", "consequently", "in addition", "because", "therefore", "however"], modelCue: { en: "Link your engineering points using 'Based on...', 'Furthermore', or 'Consequently'.", es: "Conecta tus puntos técnicos usando 'Based on...', 'Furthermore' o 'Consequently'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: Scientists are placing a remote weather station in Antarctica. Briefly inform them of two critical environmental constraints they must plan for.",
        es: "Nuevo escenario: Científicos instalarán una estación meteorológica en la Antártida. Infórmales dos restricciones críticas que deben prever.",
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
      en: "Agricultural runoff is dropping dissolved oxygen in the bay, threatening the fish population. Manipulate wetland marsh restoration and runoff controls, examine the data, and explain the ecological cascade.",
      es: "La escorrentía agrícola reduce el oxígeno disuelto en la bahía y amenaza a los peces. Ajusta la restauración del humedal y el control de escorrentía, analiza los datos y explica la cascada ecológica.",
    },
    purpose: {
      en: "Stabilize oxygen (≥65%) and fish population (≥110) and explain the underlying ecological relationship.",
      es: "Estabiliza el oxígeno (≥65%) y la población de peces (≥110) y explica la relación ecológica.",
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
    predictionPrompt: { en: "Predict what happens to dissolved oxygen if wetland marshes increase while runoff stays high (75%).", es: "Predice qué pasa con el oxígeno disuelto si aumentan los humedales pero la escorrentía sigue alta (75%)." },
    vocabulary: [
      { word: "runoff", aliases: ["pollution", "nutrients", "fertilizer"], def: { en: "Rainwater carrying fertilizer or pollutants from land into waterways.", es: "Agua de lluvia que arrastra fertilizantes o contaminantes hacia el agua." }, example: { en: "Reducing runoff prevents oxygen depletion.", es: "Reducir la escorrentía evita la pérdida de oxígeno." }, cognate: "escorrentía" },
      { word: "dissolved oxygen", aliases: ["oxygen", "o2"], def: { en: "Oxygen gas mixed into water that fish and aquatic organisms need to breathe.", es: "Oxígeno en el agua que los peces necesitan para respirar." }, example: { en: "As dissolved oxygen rose above 70%, fish populations recovered.", es: "Al subir el oxígeno sobre 70%, los peces se recuperaron." }, cognate: "oxígeno disuelto" },
      { word: "interdependent", aliases: ["cascade", "balance", "stable", "ecosystem", "food web"], def: { en: "Depending on one another inside a shared system.", es: "Que dependen unos de otros dentro de un sistema." }, example: { en: "Wetlands and fish populations are interdependent.", es: "Los humedales y los peces son interdependientes." }, cognate: "interdependiente" },
    ],
    scaffolds: {
      tier1: { en: "As restored wetlands increased to ___% and runoff decreased to ___%, dissolved oxygen rose to ___%. Consequently, the fish population reached ___ because ___.", es: "Al aumentar los humedales a ___% y bajar la escorrentía a ___%, el oxígeno subió a ___%. En consecuencia, ___." },
      tier2: { en: "Cite specific numbers from your model run, explain the inverse effect of runoff, and link oxygen to fish stability.", es: "Cita números de tu prueba, explica el efecto inverso de la escorrentía y vincula oxígeno con peces." },
      tier3: { en: "Explain the causal ecological cascade demonstrated by your simulation data.", es: "Explica la cascada ecológica demostrada por los datos de tu simulación." },
    },
    rubric: {
      contentConcepts: [
        { id: "runoff-wetland", label: { en: "Interaction of wetlands & runoff", es: "Interacción entre humedales y escorrentía" }, keywords: ["wetland", "marsh", "runoff", "filter", "pollution", "reduce", "restore"], hint: { en: "Explain how changing wetlands and runoff altered water quality.", es: "Explica cómo los humedales y la escorrentía cambiaron el agua." } },
        { id: "oxygen-fish", label: { en: "Oxygen-to-fish causal link", es: "Vínculo entre oxígeno y peces" }, keywords: ["oxygen", "fish", "population", "stable", "survive", "breathe", "food web", "65"], hint: { en: "Connect the dissolved oxygen percentage directly to the fish population.", es: "Conecta el porcentaje de oxígeno disuelto con la población de peces." } },
      ],
      misconceptions: [
        { id: "more-runoff-good", label: { en: "Higher runoff increases oxygen", es: "Más escorrentía aumenta oxígeno" }, triggers: ["more runoff increases oxygen", "higher runoff helps fish"], modelCounterEvidence: { en: "Check the live model: raising runoff drops dissolved oxygen sharply and crashes the fish index.", es: "Revisa el modelo: subir la escorrentía desploma el oxígeno y los peces." }, repairPrompt: { en: "Lower runoff below 30% in the simulator and revise your explanation.", es: "Baja la escorrentía por debajo de 30% y revisa tu explicación." } },
      ],
      languageFeatures: [
        { id: "quant-causal", label: { en: "Quantitative causal phrasing", es: "Fraseo causal cuantitativo" }, markers: ["as ", "consequently", "therefore", "because", "increased", "decreased", "%", "resulted"], modelCue: { en: "Use 'As... increased/decreased' or 'Consequently' with specific numbers.", es: "Usa 'As... increased/decreased' o 'Consequently' con datos específicos." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: A river downstream from a factory warms up by 6°C, which reduces how much oxygen water can hold. Explain the likely effect on native trout populations.",
        es: "Nuevo escenario: Un río cerca de una fábrica se calienta 6°C, reduciendo el oxígeno del agua. Explica el efecto probable en las truchas nativas.",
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
      en: "Your city has a strict $95M budget to cut emissions by at least 45% while keeping grid reliability at 85% or higher. Test solar and battery storage trade-offs, then explain why your ratio works.",
      es: "Tu ciudad tiene un presupuesto máximo de $95M para reducir emisiones al menos 45% manteniendo 85% de confiabilidad. Prueba energía solar y baterías, y explica tu proporción.",
    },
    purpose: {
      en: "Optimize solar vs. battery storage within budget and explain the engineering trade-off.",
      es: "Optimiza energía solar y baterías dentro del presupuesto y explica la compensación.",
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
    predictionPrompt: { en: "Why might setting Solar to 100% and Storage to 10% fail the reliability target?", es: "¿Por qué poner Solar en 100% y Baterías en 10% podría fallar en confiabilidad?" },
    vocabulary: [
      { word: "trade-off", aliases: ["balance", "constraint", "budget"], def: { en: "Giving up some of one benefit in order to gain another within a limit.", es: "Ceder parte de un beneficio para lograr otro dentro de un límite." }, example: { en: "The key trade-off is balancing solar panels with battery storage.", es: "La compensación clave es equilibrar paneles y baterías." }, cognate: "compensación" },
      { word: "reliability", aliases: ["reliable", "night", "steady", "85%"], def: { en: "How consistently the power grid delivers electricity day and night.", es: "Qué tan constante entrega electricidad la red día y noche." }, example: { en: "Battery storage protects reliability after sunset.", es: "Las baterías protegen la confiabilidad de noche." }, cognate: "confiabilidad" },
      { word: "emissions", aliases: ["carbon", "clean", "solar", "45%"], def: { en: "Greenhouse gases released by burning fossil fuels.", es: "Gases de efecto invernadero liberados por combustibles fósiles." }, example: { en: "Increasing solar to 60% cut emissions by 51%.", es: "Subir solar a 60% redujo emisiones en 51%." }, cognate: "emisiones" },
    ],
    scaffolds: {
      tier1: { en: "Although high solar cuts emissions, the grid also requires ___% battery storage to keep reliability at ___%. At $___M, this ratio stays under budget because ___.", es: "Aunque mucha energía solar reduce emisiones, la red también requiere ___% de baterías para mantener ___% de confiabilidad." },
      tier2: { en: "Explain the trade-off across all three metrics: emissions cut (≥45%), reliability (≥85%), and cost (≤$95M).", es: "Explica la compensación entre las tres métricas: emisiones, confiabilidad y costo." },
      tier3: { en: "Justify your optimal solar-to-storage ratio with quantitative evidence and contrastive reasoning.", es: "Justifica tu proporción óptima de energía solar y baterías con datos." },
    },
    rubric: {
      contentConcepts: [
        { id: "solar-storage", label: { en: "Solar & battery storage interaction", es: "Relación solar y baterías" }, keywords: ["solar", "battery", "storage", "night", "reliability", "85"], hint: { en: "Explain why solar needs battery storage to keep reliability ≥85%.", es: "Explica por qué la energía solar necesita baterías para la confiabilidad." } },
        { id: "budget-emissions", label: { en: "Budget & emissions constraint", es: "Límite de presupuesto y emisiones" }, keywords: ["budget", "cost", "95", "emissions", "45", "trade-off", "balance", "million", "$"], hint: { en: "Cite the budget limit ($95M) or emissions reduction target (45%).", es: "Cita el límite de presupuesto ($95M) o la meta de emisiones (45%)." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "contrastive", label: { en: "Contrastive trade-off connectors (although / whereas / while)", es: "Conectores de contraste" }, markers: ["although", "whereas", "while", "however", "but", "even though", "trade-off"], modelCue: { en: "Highlight the trade-off using 'Although...', 'Whereas...', or 'However'.", es: "Destaca la compensación usando 'Although...', 'Whereas...' o 'However'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: A school district has a fixed tech budget and must choose between faster Wi-Fi routers and more replacement batteries. Explain how to balance that trade-off using 'although' or 'whereas'.",
        es: "Nuevo escenario: Un distrito escolar debe equilibrar su presupuesto entre mejor Wi-Fi y más baterías de repuesto. Explica la compensación usando 'although' o 'whereas'.",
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
      en: "Student editor Jordan drafted a headline claiming 'New Bike Lanes Caused Local Shop Sales to Drop' based on just one rainy Tuesday! Challenge the claim with evidence so Jordan revises the headline.",
      es: "El editor Jordan redactó un titular afirmando que las ciclovías bajaron las ventas basándose solo en un martes lluvioso. Cuestiona la afirmación con evidencia para que Jordan la corrija.",
    },
    purpose: {
      en: "Identify flawed evidence (sample size/confounding weather) and persuade Jordan to revise the headline.",
      es: "Identifica evidencia débil (muestra pequeña y lluvia) y convence a Jordan de corregir el titular.",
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
      tier2: { en: "Challenge the small sample / weather factor respectfully, then recommend what broader evidence Jordan should collect.", es: "Cuestiona la muestra pequeña y el clima con respeto, y recomienda qué evidencia reunir." },
      tier3: { en: "Negotiate a headline revision with Jordan by critiquing the evidence quality and proposing a fairer reporting plan.", es: "Negocia con Jordan un cambio de titular criticando la evidencia." },
    },
    rubric: {
      contentConcepts: [
        { id: "flaw", label: { en: "Identifies weak evidence / confounding factor", es: "Identifica evidencia débil o factor externo" }, keywords: ["one day", "one shop", "rain", "weather", "sample", "small", "enough", "prove", "correlation"], concernPrompt: { en: "Jordan asks: Why isn't one shop owner's Tuesday report strong enough to prove the bike lane caused the drop?", es: "Jordan pregunta: ¿Por qué el reporte de un martes no basta para probar la causa?" }, hint: { en: "Point out that one shop on one rainy day is too small a sample and weather could explain the drop.", es: "Señala que un solo día lluvioso es una muestra muy pequeña." } },
        { id: "better-data", label: { en: "Proposes stronger verification", es: "Propone mejor verificación" }, keywords: ["more shops", "week", "month", "survey", "compare", "verify", "data", "multiple", "revise", "wait"], concernPrompt: { en: "Jordan asks: Okay, I'll hold the article—what specific evidence should we gather instead?", es: "Jordan pregunta: Bien, detendré el artículo; ¿qué evidencia deberíamos reunir?" }, hint: { en: "Suggest interviewing multiple shops over several weeks or comparing weather.", es: "Sugiere encuestar varias tiendas durante semanas." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "academic-disagree", label: { en: "Respectful academic counter-move", es: "Desacuerdo académico respetuoso" }, markers: ["while", "however", "although", "before", "instead", "point", "evidence", "actually"], modelCue: { en: "Frame your critique diplomatically with 'While...', 'However...', or 'Before publishing...'.", es: "Usa un tono académico con 'While...', 'However...' o 'Before publishing...'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: A social media post claims a new energy drink improves test scores because two students who drank it got A's. Write a two-sentence critique of the evidence.",
        es: "Nuevo escenario: Una publicación afirma que una bebida mejora las notas porque dos estudiantes sacaron A. Escribe una crítica de dos oraciones sobre esa evidencia.",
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
      en: "Museum archivist Elena wants to display only a factory owner's 1905 pamphlet to explain early industrial working conditions. Negotiate with her to include workers' diaries for a balanced exhibit.",
      es: "La archivista Elena quiere mostrar solo el folleto de un dueño de fábrica de 1905 sobre el trabajo industrial. Negocia con ella para incluir diarios de trabajadores y lograr equilibrio.",
    },
    purpose: {
      en: "Explain primary-source perspective/bias and persuade Elena to pair contrasting accounts.",
      es: "Explica la perspectiva de las fuentes primarias y convence a Elena de mostrar ambas voces.",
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
      tier2: { en: "Explain why the pamphlet alone is one-sided (bias/purpose) and propose a second primary source to compare.", es: "Explica por qué el folleto es parcial y propón una segunda fuente para comparar." },
      tier3: { en: "Persuade Elena to balance the exhibit by analyzing source purpose and proposing corroborating sources.", es: "Convence a Elena de equilibrar la exhibición analizando el propósito de las fuentes." },
    },
    rubric: {
      contentConcepts: [
        { id: "bias", label: { en: "Identifies source bias/purpose", es: "Identifica sesgo o propósito" }, keywords: ["bias", "one-sided", "owner", "perspective", "investor", "promote", "incomplete", "only one"], concernPrompt: { en: "Elena asks: The pamphlet is from 1905—why wouldn't it be enough by itself?", es: "Elena pregunta: El folleto es de 1905, ¿por qué no basta por sí solo?" }, hint: { en: "Explain that the owner had a reason to make the factory look good.", es: "Explica que el dueño quería mostrar una buena imagen." } },
        { id: "second-source", label: { en: "Proposes corroborating source", es: "Propone fuente complementaria" }, keywords: ["worker", "diary", "diaries", "letter", "inspector", "compare", "both", "corroborate", "multiple"], concernPrompt: { en: "Elena asks: What other source should we place beside the pamphlet?", es: "Elena pregunta: ¿Qué otra fuente deberíamos colocar al lado?" }, hint: { en: "Suggest workers' diaries, letters, or inspection records.", es: "Sugiere diarios de trabajadores, cartas o registros." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "compare-persp", label: { en: "Perspective-comparison connectors", es: "Conectores de comparación" }, markers: ["although", "on the other hand", "whereas", "however", "side by side", "compare", "perspective"], modelCue: { en: "Use 'Although...', 'Whereas...', or 'On the other hand' to contrast the two sources.", es: "Usa 'Although...', 'Whereas...' u 'On the other hand'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: You are researching a school dress-code change and only have the principal's memo. Name one other perspective you should gather and explain why.",
        es: "Nuevo escenario: Investiga un cambio de código de vestimenta y solo tienes el memorando del director. Nombra otra perspectiva que debes incluir y explica por qué.",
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
      en: "Listen to two distinct middle-school policy pitches. Rehearse privately, record your own 60-second pitch for a school or neighborhood improvement, and revise to address a possible objection.",
      es: "Escucha dos propuestas orales distintas. Ensaya en privado, graba tu propuesta de 60 segundos para mejorar tu escuela o comunidad y revísala para responder a una objeción.",
    },
    purpose: {
      en: "Speak persuasively with a claim, specific evidence, and a respectful response to a counterargument.",
      es: "Habla con persuasión usando afirmación, evidencia específica y respuesta a un contraargumento.",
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
      tier2: { en: "Include: (1) clear proposal, (2) concrete evidence, (3) one counterargument + response.", es: "Incluye: (1) propuesta clara, (2) evidencia concreta, (3) contraargumento y respuesta." },
      tier3: { en: "Deliver your 60-second pitch with clear transitions, evidence, and a balanced counterargument.", es: "Presenta tu propuesta de 60 segundos con evidencia y contraargumento." },
    },
    rubric: {
      contentConcepts: [
        { id: "claim-ev", label: { en: "Clear proposal + supporting evidence", es: "Propuesta clara con evidencia" }, keywords: ["propose", "recommend", "need", "should", "evidence", "survey", "students", "because", "data", "shows"], hint: { en: "State your specific proposal and one concrete piece of evidence.", es: "Presenta tu propuesta y una evidencia concreta." } },
        { id: "counter", label: { en: "Addresses a counterargument", es: "Responde a un contraargumento" }, keywords: ["although", "however", "some may", "some might", "cost", "concern", "worry", "while", "even though"], hint: { en: "Acknowledge one possible concern (like cost or time) and answer it.", es: "Reconoce una posible preocupación (costo o tiempo) y respóndela." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "signposts", label: { en: "Oral discourse signposts", es: "Marcadores del discurso oral" }, markers: ["propose", "according", "although", "however", "therefore", "finally", "because"], modelCue: { en: "Use signposts like 'Although... however...' so listeners follow your logic.", es: "Usa marcadores como 'Although... however...' para guiar al oyente." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: Deliver a two-sentence oral or written response answering this objection to longer recess: 'Won't longer recess take away instructional time?'",
        es: "Nuevo escenario: Responde en dos oraciones a esta objeción sobre un recreo más largo: '¿No quitará tiempo de clase?'",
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
      en: "You are hosting a 1-minute science podcast explaining why cities feel hotter at night than forests. Listen to two models, record your explanation, and revise to clarify the mechanism.",
      es: "Conduces un podcast científico de 1 minuto explicando por qué las ciudades son más calientes de noche que los bosques. Escucha dos modelos, graba tu explicación y mejórala.",
    },
    purpose: {
      en: "Explain thermal energy storage and release clearly for everyday listeners.",
      es: "Explica el almacenamiento y liberación de calor con claridad para el público.",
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
      tier2: { en: "Explain both halves: (1) how city materials store/release heat and (2) how forests behave differently.", es: "Explica ambas partes: cómo retiene calor la ciudad y cómo se enfría el bosque." },
      tier3: { en: "Record a clear, engaging 1-minute science explanation contrasting urban and forest nighttime cooling.", es: "Graba una explicación científica clara contrastando ciudades y bosques." },
    },
    rubric: {
      contentConcepts: [
        { id: "urban-store", label: { en: "Urban heat storage & release", es: "Almacenamiento y liberación urbana" }, keywords: ["asphalt", "concrete", "building", "road", "absorb", "store", "trap", "release", "radiate", "heat"], hint: { en: "Explain what concrete/asphalt does with daytime heat after sunset.", es: "Explica qué hace el concreto o asfalto con el calor." } },
        { id: "forest-contrast", label: { en: "Forest cooling contrast", es: "Contraste de enfriamiento del bosque" }, keywords: ["forest", "tree", "shade", "cool", "evaporat", "soil", "woods", "plant"], hint: { en: "Contrast the city with how trees and soil cool down in a forest.", es: "Contrasta la ciudad con cómo se enfrían los árboles." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "contrast-link", label: { en: "Contrast & causal connectors", es: "Conectores de contraste y causa" }, markers: ["in contrast", "whereas", "unlike", "consequently", "as a result", "because"], modelCue: { en: "Use 'In contrast' or 'Whereas' to compare cities and forests.", es: "Usa 'In contrast' o 'Whereas' para comparar." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: Explain to a younger sibling why sand at the beach feels burning hot at noon while ocean water feels cool.",
        es: "Nuevo escenario: Explica a un hermano menor por qué la arena de la playa quema al mediodía mientras el agua del mar está fresca.",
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
      en: "A mysterious mural appears on the old train bridge overnight. Direct three scenes that reveal characterization through action and dialogue—and craft an appositive and subordinating clause inside your script.",
      es: "Un mural misterioso aparece en el viejo puente del tren. Dirige tres escenas revelando personajes mediante acciones y diálogo, usando aposiciones y cláusulas subordinadas.",
    },
    purpose: {
      en: "Direct a nuanced narrative contrasting two characters' interpretations of the same event.",
      es: "Dirige una narrativa que contraste las interpretaciones de dos personajes sobre el mismo hecho.",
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
    twrFocus: { en: "TWR Strategy: Include an APPOSITIVE (e.g., 'Elena, a retired rail worker,') and a SUBORDINATING CLAUSE (Although / While / Before).", es: "Estrategia TWR: Incluye una APOSICIÓN (ej. 'Elena, a retired rail worker,') y una CLÁUSULA SUBORDINADA." },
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
      tier2: { en: "Include: two contrasting viewpoints, one appositive phrase set off by commas, and one subordinating clause.", es: "Incluye: dos puntos de vista contrastantes, una aposición y una cláusula subordinada." },
      tier3: { en: "Direct and revise all three beats with purposeful characterization, perspective shift, and TWR sentence craft.", es: "Dirige y revisa las tres escenas con caracterización y cambio de perspectiva." },
    },
    rubric: {
      contentConcepts: [
        { id: "two-views", label: { en: "Contrasting character perspectives", es: "Perspectivas contrastantes" }, keywords: ["elena", "marcus", "thought", "argued", "saw", "believed", "perspective", "different", "noticed"], hint: { en: "Show how the two characters interpret the mural differently.", es: "Muestra cómo los dos personajes interpretan el mural de forma distinta." } },
        { id: "shift", label: { en: "Insight or resolution", es: "Revelación o resolución" }, keywords: ["realized", "understood", "together", "artist", "history", "community", "protect", "saved", "agreed"], hint: { en: "Show what shifts between the characters in Beat 3.", es: "Muestra qué cambia entre los personajes en la escena 3." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "twr-sub-app", label: { en: "Subordinating clause / TWR craft", es: "Cláusula subordinada / estructura TWR" }, markers: ["although", "while", "before", "because", "even though", "whereas", ","], modelCue: { en: "Start one sentence with 'Although' or 'While' and include an appositive phrase between commas.", es: "Empieza una oración con 'Although' o 'While' e incluye una aposición entre comas." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: Rewrite this plain sentence using an appositive and 'although': 'Sam opened the gate. It was raining.'",
        es: "Nuevo escenario: Reescribe esta oración usando una aposición y 'although': 'Sam opened the gate. It was raining.'",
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
      en: "Direct a three-scene mini-documentary about a language or cultural tradition in your community. Structure the hook, evidence scene, and closing reflection for a school film festival.",
      es: "Dirige un mini-documental de tres escenas sobre una tradición cultural o lingüística de tu comunidad. Estructura el gancho, la evidencia y la reflexión final.",
    },
    purpose: {
      en: "Craft a cohesive documentary script with purposeful audience tone and combined clauses.",
      es: "Crea un guion de documental cohesivo con tono claro para la audiencia.",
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
    twrFocus: { en: "TWR Strategy: Combine your hook and significance using SINCE, WHILE, or ALTHOUGH.", es: "Estrategia TWR: Combina tu gancho y significado usando SINCE, WHILE o ALTHOUGH." },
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
      tier2: { en: "Direct all three beats: sensory opening, specific cultural detail/voice, and why it matters today.", es: "Dirige las tres escenas: apertura sensorial, detalle cultural y por qué importa hoy." },
      tier3: { en: "Write and revise your mini-documentary narration with strong cohesion and audience impact.", es: "Escribe y revisa tu narración de documental con cohesión." },
    },
    rubric: {
      contentConcepts: [
        { id: "scene-detail", label: { en: "Specific cultural/community detail", es: "Detalle cultural específico" }, keywords: ["language", "music", "food", "story", "stories", "plaza", "family", "elders", "tradition", "heritage"], hint: { en: "Include a concrete sensory detail or community voice in Beat 1–2.", es: "Incluye un detalle sensorial concreto en las escenas 1–2." } },
        { id: "takeaway", label: { en: "Broader significance", es: "Importancia profunda" }, keywords: ["matters", "connects", "identity", "remember", "preserve", "future", "community", "generation", "because"], hint: { en: "Explain why this tradition matters to the audience in Beat 3.", es: "Explica por qué importa esta tradición en la escena 3." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "doc-combine", label: { en: "Subordinating cohesion (when / although / since / because)", es: "Cohesión subordinada" }, markers: ["when", "although", "since", "while", "because", "therefore"], modelCue: { en: "Connect scenes using 'When...', 'Although...', or 'Since...'.", es: "Conecta escenas usando 'When...', 'Although...' o 'Since...'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: Write a two-sentence closing voice-over for a documentary about a community garden, using 'although' and 'because'.",
        es: "Nuevo escenario: Escribe un cierre de dos oraciones para un documental sobre un jardín comunitario usando 'although' y 'because'.",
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
      en: "The city has $2M to protect residents before summer heat waves hit. Three strong proposals compete. Each one helps some people sooner than others. Defend your allocation, answer a counterargument, and revise when a new equity report arrives.",
      es: "La ciudad tiene $2M para proteger a los residentes ante olas de calor. Tres propuestas sólidas compiten con ventajas y costos. Defiende tu decisión, responde un contraargumento y ajústala ante un nuevo informe.",
    },
    purpose: {
      en: "Construct and revise a defensible, evidence-based budget recommendation under real constraints.",
      es: "Construye y revisa una recomendación presupuestaria con evidencia y límites reales.",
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
      { id: "trees", labelEn: "Urban Tree Corridors ($2M)", labelEs: "Corredores de árboles ($2M)", detailEn: "Plants 1,500 trees; lowers heat 8°F in 5 years, slower relief this summer.", detailEs: "Planta 1,500 árboles; baja 8°F en 5 años, alivio más lento este verano." },
      { id: "centers", labelEn: "24/7 Cooling Centers & Transit ($2M)", labelEs: "Centros de enfriamiento 24/7 ($2M)", detailEn: "Immediate life-saving relief this summer, but requires yearly operating funds.", detailEs: "Alivio inmediato este verano, pero requiere fondos anuales." },
      { id: "hybrid", labelEn: "Split Hybrid Plan ($1M Cooling + $1M Cool Roofs/Trees)", labelEs: "Plan Híbrido ($1M Centros + $1M Techos/Árboles)", detailEn: "Combines immediate cooling stations with targeted cool roofs in hottest blocks.", detailEs: "Combina centros inmediatos con techos frescos en las cuadras más calientes." },
    ],
    stakeholders: [
      { name: "Dr. Patel (Public Health)", concernEn: "Seniors without AC need immediate relief during July heat waves.", concernEs: "Los adultos mayores sin aire acondicionado necesitan alivio inmediato en julio.", keywords: ["immediate", "senior", "cooling", "center", "health", "july", "summer", "hybrid", "safe"] },
      { name: "Youth Climate Coalition", concernEn: "Wants permanent heat reduction so future summers aren't just as dangerous.", concernEs: "Quiere reducción permanente del calor para futuros veranos.", keywords: ["trees", "roof", "long-term", "permanent", "future", "hybrid", "shade", "canopy", "years"] },
    ],
    twistEvidence: {
      en: "NEW EVIDENCE ARRIVED: An equity map shows three low-income blocks are 11°F hotter than the city average and have the fewest bus stops! Revise your recommendation to prioritize those highest-risk blocks.",
      es: "NUEVA EVIDENCIA: Un mapa de equidad muestra tres zonas 11°F más calientes y con menos transporte. Revisa tu plan para priorizar esas zonas de mayor riesgo.",
    },
    twistKeywords: ["priority", "prioritize", "highest", "11", "low-income", "equity", "bus", "transit", "blocks", "hottest"],
    vocabulary: [
      { word: "allocation", aliases: ["budget", "funding", "split", "invest"], def: { en: "How limited money or resources are divided among priorities.", es: "Cómo se divide un presupuesto limitado entre prioridades." }, example: { en: "A split allocation addresses both urgent and long-term risk.", es: "Una asignación dividida atiende riesgos urgentes y futuros." }, cognate: "asignación" },
      { word: "equity", aliases: ["fair", "highest-risk", "low-income", "prioritize", "hottest"], def: { en: "Directing resources first to the communities facing the greatest risk.", es: "Dirigir recursos primero a las comunidades con mayor riesgo." }, example: { en: "Equity requires prioritizing the blocks that are 11°F hotter.", es: "La equidad exige priorizar las zonas 11°F más calientes." }, cognate: "equidad" },
      { word: "trade-off", aliases: ["although", "however", "whereas", "short-term", "long-term"], def: { en: "A balance between two competing advantages.", es: "Un equilibrio entre dos ventajas que compiten." }, example: { en: "While trees take years to mature, cool roofs act immediately.", es: "Aunque los árboles tardan años, los techos frescos actúan ya." }, cognate: "compensación" },
    ],
    scaffolds: {
      tier1: { en: "I recommend the ___ plan because ___. Although critics may point out ___, however ___. Based on the new equity map, we must prioritize ___.", es: "Recomiendo el plan ___ porque ___. Aunque algunos señalen ___, sin embargo ___. Según el mapa de equidad, debemos priorizar ___." },
      tier2: { en: "Defend your allocation with data, address one stakeholder trade-off, and incorporate the 11°F equity map.", es: "Defiende tu plan con datos, responde una compensación e integra el mapa de equidad." },
      tier3: { en: "Write a nuanced council argument weighing short-term relief, long-term cooling, counterarguments, and equity.", es: "Escribe un argumento matizado integrando alivio inmediato, futuro, contraargumento y equidad." },
    },
    rubric: {
      contentConcepts: [
        { id: "allocation", label: { en: "Defensible budget recommendation", es: "Recomendación presupuestaria defendible" }, keywords: ["tree", "center", "cooling", "hybrid", "split", "roof", "recommend", "allocate", "plan"], hint: { en: "State clearly how you recommend allocating the $2M budget.", es: "Di claramente cómo asignas los $2M." } },
        { id: "equity-tradeoff", label: { en: "Weighs trade-offs or equity data", es: "Evalúa compensaciones o equidad" }, keywords: ["immediate", "long-term", "senior", "future", "equity", "11", "hottest", "prioritize", "bus", "blocks", "trade-off"], hint: { en: "Address the short-term vs. long-term trade-off or the 11°F equity map.", es: "Aborda la compensación inmediato vs. largo plazo o el mapa de 11°F." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "counter-arg", label: { en: "Counterargument & evidence connectors", es: "Conectores de contraargumento y evidencia" }, markers: ["although", "however", "while", "whereas", "evidence", "according", "therefore", "prioritize"], modelCue: { en: "Strengthen your argument with 'Although... however...' and cite the equity map.", es: "Fortalece tu argumento con 'Although... however...'." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: A library has limited funding for either 50 new laptops or extending evening hours. Argue for one choice (or a split) and acknowledge the main trade-off.",
        es: "Nuevo escenario: Una biblioteca tiene fondos para 50 laptops o abrir más horas por la tarde. Argumenta una opción (o una mezcla) reconociendo la compensación.",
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
      en: "A marine research vessel can carry only 1,200 kg of gear for a 10-day voyage. Three science teams need cargo space. Propose a fair allocation ratio, defend it with math, and adapt when a storm cuts capacity!",
      es: "Un barco de investigación solo puede llevar 1,200 kg de equipo por 10 días. Tres equipos científicos necesitan espacio. Propón una distribución justa con matemáticas y ajústala ante una tormenta.",
    },
    purpose: {
      en: "Justify a proportional resource split and revise when payload capacity drops by 20%.",
      es: "Justifica una distribución proporcional y ajústala cuando la capacidad baja 20%.",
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
      { id: "equal", labelEn: "Equal 3-Way Split (400 kg each)", labelEs: "División igual (400 kg c/u)", detailEn: "Every team gets 33% of cargo space regardless of equipment weight.", detailEs: "Cada equipo recibe 33% sin importar el peso de su equipo." },
      { id: "weighted", labelEn: "Mission-Weighted Ratio (50% Water / 30% Coral / 20% Drone)", labelEs: "Proporción ponderada (50% / 30% / 20%)", detailEn: "Prioritizes heavy core water-testing equipment while keeping all three teams active.", detailEs: "Prioriza el equipo pesado de agua manteniendo activos a los tres equipos." },
      { id: "shared", labelEn: "Shared Modular Gear + Safety Reserve", labelEs: "Equipo compartido + reserva de seguridad", detailEn: "Teams share power packs to save 180 kg and keep a safety margin.", detailEs: "Los equipos comparten baterías para ahorrar 180 kg." },
    ],
    stakeholders: [
      { name: "Water Chemistry Team", concernEn: "Needs at least 450 kg for core deep-water samplers or the mission fails.", concernEs: "Necesita al menos 450 kg para muestreadores profundos.", keywords: ["water", "450", "50%", "600", "core", "weighted", "priority", "shared"] },
      { name: "Ship Safety Officer", concernEn: "Insists on keeping weight under the safe limit and preserving emergency gear.", concernEs: "Exige respetar el límite de peso y mantener equipo de emergencia.", keywords: ["safety", "limit", "weight", "reserve", "margin", "960", "storm", "reduce", "20%"] },
    ],
    twistEvidence: {
      en: "NEW EVIDENCE ARRIVED: Rough seas reduce safe cargo capacity by 20% (from 1,200 kg down to 960 kg)! Revise your plan to show how the teams stay within 960 kg without cancelling core science.",
      es: "NUEVA EVIDENCIA: El oleaje reduce la capacidad segura un 20% (de 1,200 kg a 960 kg). Revisa tu plan para mantenerse en 960 kg sin cancelar la investigación clave.",
    },
    twistKeywords: ["960", "20%", "reduce", "cut", "share", "shared", "storm", "safety", "kg"],
    vocabulary: [
      { word: "proportion", aliases: ["ratio", "percent", "%", "split"], def: { en: "A part or share compared to the whole amount.", es: "Una parte o porción comparada con el total." }, example: { en: "Allocating 50% gives the water team 480 kg out of 960 kg.", es: "Asignar 50% da 480 kg de 960 kg." }, cognate: "proporción" },
      { word: "criterion", aliases: ["priority", "essential", "core", "criteria"], def: { en: "A clear rule used to decide what matters most.", es: "Una regla clara para decidir qué es más importante." }, example: { en: "Our main criterion is protecting core safety and data.", es: "Nuestro criterio principal es proteger la seguridad." }, cognate: "criterio" },
      { word: "constraint", aliases: ["limit", "960", "1200", "capacity"], def: { en: "A numerical limit that cannot be exceeded.", es: "Un límite numérico que no se puede superar." }, example: { en: "The storm tightened our weight constraint to 960 kg.", es: "La tormenta redujo el límite a 960 kg." }, cognate: "restricción" },
    ],
    scaffolds: {
      tier1: { en: "I recommend ___ because ___. Even after the 20% storm cut to 960 kg, this ratio works because ___. Whereas an equal split ___, our plan ___.", es: "Recomiendo ___ porque ___. Incluso tras el recorte del 20% a 960 kg, esta proporción funciona porque ___." },
      tier2: { en: "Defend your allocation with numbers (kg or %), compare against another option, and adapt to the 960 kg limit.", es: "Defiende tu asignación con números (kg o %), compara opciones y adapta al límite de 960 kg." },
      tier3: { en: "Present a mathematically justified allocation that satisfies both science priorities and the 960 kg storm limit.", es: "Presenta una asignación justificada matemáticamente para el límite de 960 kg." },
    },
    rubric: {
      contentConcepts: [
        { id: "ratio-plan", label: { en: "Clear resource ratio or sharing plan", es: "Proporción o plan claro" }, keywords: ["weighted", "shared", "equal", "ratio", "50%", "proportion", "kg", "recommend", "split"], hint: { en: "Name your allocation strategy and include a ratio or weight.", es: "Nombra tu estrategia e incluye una proporción o peso." } },
        { id: "constraint-adapt", label: { en: "Satisfies core science & 960 kg safety limit", es: "Cumple ciencia clave y límite de 960 kg" }, keywords: ["450", "960", "safety", "water", "storm", "20%", "share", "limit", "core"], hint: { en: "Show how your plan protects the 450 kg water requirement or stays under 960 kg.", es: "Muestra cómo cumple los 450 kg de agua o el límite de 960 kg." } },
      ],
      misconceptions: [],
      languageFeatures: [
        { id: "math-justify", label: { en: "Quantitative justification connectors", es: "Conectores de justificación cuantitativa" }, markers: ["because", "whereas", "therefore", "although", "ratio", "%", "kg", "however"], modelCue: { en: "Use 'Whereas...' or 'Therefore...' alongside specific kg or % figures.", es: "Usa 'Whereas...' o 'Therefore...' con cifras en kg o %." } },
      ],
    },
    transferTask: {
      prompt: {
        en: "New Scenario: A school club has 60 minutes for a meeting and 3 agenda topics, but one topic needs half the time. Propose a time split and explain why it is fair.",
        es: "Nuevo escenario: Un club escolar tiene 60 minutos y 3 temas, pero un tema necesita la mitad del tiempo. Propón cómo dividir los minutos y explica por qué.",
      },
      expectedKeywords: ["30", "15", "half", "minutes", "because", "fair", "ratio"],
    },
    provenance: { author: "Future Language Lab Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
  },
];
