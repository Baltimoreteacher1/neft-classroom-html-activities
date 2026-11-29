// Curiosity Practice Loop — Grade 4 Investigation Studio Missions (curiosity-mission/1).
// Ten original, human-reviewed scenarios covering Listening, Reading, Speaking, and Writing.
// Progression: build explanations -> use evidence -> compare perspectives.
import { CURIOSITY_SCHEMA } from "./schema.js";

export const MISSIONS_G4 = Object.freeze([
  // ── 1. Ecosystem Investigation (Listening + Speaking · Science · ELD-SC · Explain)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g4-ecosystem-investigation",
    band: "3-5",
    grades: ["4"],
    experienceMode: "investigation-studio",
    topicTags: ["science", "ecosystem", "food-web", "explain"],
    title: ["Ecosystem Investigation: Kelp Cove", "Investigación de ecosistemas: Cala de algas"],
    topicTitle: ["Ecosystem Investigation", "Investigación de ecosistemas"],
    tagline: [
      "Listen to marine biologist field notes, inspect a 3-year kelp survey table, and explain how one species shapes an entire food web.",
      "Escucha notas de campo de una bióloga marina, revisa una tabla de 3 años y explica cómo una especie moldea toda una red trófica.",
    ],
    curiosityChip: ["Why did the kelp forest rebound when sea otters returned?", "¿Por qué se recuperó el bosque de algas al volver las nutrias marinas?"],
    audience: ["Aquarium visitors at the Pacific Coast exhibit", "Visitantes del acuario en la exhibición de la Costa Pacífica"],
    languageMove: [
      "Build a multi-step scientific explanation using causal connectors (because, therefore, as a result)",
      "Construir una explicación científica de varios pasos usando conectores causales (because, therefore, as a result)",
    ],
    keyUse: "Explain",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.cause-effect",
    priorSkillId: "listening.supporting-details",
    nextSkillId: "speaking.reasoning",
    skillRationale: [
      "Track multi-step ecological causes in spoken field notes and explain the full chain aloud to aquarium visitors.",
      "Rastrea causas ecológicas de varios pasos en notas habladas y explica la cadena completa en voz alta a los visitantes.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Supporting Details", "Escuchar: Detalles de apoyo"], href: "Listening" },
      next: { label: ["Speaking Studio: Explain Reasoning", "Estudio oral: Explicar razonamiento"], href: "speak" },
    },
    wida: {
      cluster: "4-5",
      standard: "ELD-SC",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SC.4-5.Explain.Interpretive",
      expressiveId: "ELD-SC.4-5.Explain.Expressive",
    },
    components: [
      "source-listener",
      "investigation-visual",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g4-eco-v1",
    stateIds: ["g4-eco-start", "g4-eco-clues", "g4-eco-decide", "g4-eco-board", "g4-eco-brief"],
    scaffoldIds: ["g4-eco-transcript", "g4-eco-frames", "g4-eco-bank"],
    textAlternative: [
      "Full readable audio transcript, 3-year survey table, button-based chain board, and typed speaking option.",
      "Transcripción completa, tabla de 3 años, tablero en cadena con botones y opción escrita.",
    ],
    transferTaskId: "cur-g4-eco-transfer-v1",
    audienceStates: {
      start: ["Aquarium Desk: Visitors are asking why kelp grew back.", "Mesa del acuario: Los visitantes preguntan por qué volvió el alga."],
      clues: ["Aquarium Desk: Otter, urchin, and kelp clues logged.", "Mesa del acuario: Pistas de nutrias, erizos y algas registradas."],
      decide: ["Aquarium Desk: Food-web chain verified.", "Mesa del acuario: Cadena alimentaria verificada."],
      build: ["Aquarium Desk: Three-step causal sequence built.", "Mesa del acuario: Secuencia causal de tres pasos armada."],
      explain: ["Aquarium Desk: Exhibit explanation ready for revision.", "Mesa del acuario: Explicación lista para revisar."],
    },
    source: {
      kind: "audio-notes",
      sceneArt: "ecosystem",
      heading: ["Marine Survey Audio: Kelp Cove Three-Year Log", "Audio marino: Bitácora de tres años en Cala de Algas"],
      intro: [
        "Listen to Dr. Lin's dive log, inspect the survey table, and check at least two clues to trace the food-web chain.",
        "Escucha la bitácora de buceo de la Dra. Lin, revisa la tabla y examina al menos dos pistas para seguir la red trófica.",
      ],
      audioScript:
        "Dive log from Kelp Cove. In Year 1, sea otters were absent, so purple sea urchins multiplied to 48 per plot and chewed through the kelp stalks until kelp cover fell to 15 percent. In Year 2, a small group of 12 sea otters returned and began feeding on urchins. By Year 3, urchin counts dropped to 14 per plot, and tall kelp fronds regrew to 78 percent cover, sheltering rockfish and crabs.",
      dataTable: {
        caption: "Kelp Cove Annual Survey",
        headers: ["Year", "Sea Otters", "Urchins / Plot", "Kelp Cover"],
        rows: [
          ["Year 1", "0", "48", "15%"],
          ["Year 2", "12", "29", "44%"],
          ["Year 3", "18", "14", "78%"],
        ],
      },
      clues: [
        { id: "g4-e1", label: "Urchin surge", detail: "Without otters in Year 1, 48 urchins per plot chewed kelp down to 15% cover.", kind: "cause" },
        { id: "g4-e2", label: "Otter return", detail: "When 12 to 18 otters returned, they ate urchins, cutting urchin counts to 14 per plot.", kind: "cause" },
        { id: "g4-e3", label: "Kelp rebound", detail: "With fewer urchins eating stalks, kelp cover rose to 78% and sheltered rockfish and crabs.", kind: "effect" },
      ],
    },
    decide: {
      prompt: ["Which chain of events accurately explains why kelp cover jumped from 15% to 78%?", "¿Qué cadena de eventos explica con precisión por qué las algas subieron de 15% a 78%?"],
      options: [
        { id: "opt-chain", text: "Returning sea otters ate sea urchins, so fewer urchins chewed the kelp and the kelp forest regrew." },
        { id: "opt-plant", text: "Sea otters planted new kelp seeds along the ocean floor." },
        { id: "opt-fish", text: "Rockfish chased away all the sea otters in Year 3." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-chain"],
        misconceptions: {
          "opt-plant": { thinking: ["Otters do not plant kelp; they protect kelp indirectly by eating kelp-grazing urchins.", "Las nutrias no plantan algas; las protegen indirectamente al comer erizos."] },
          "opt-fish": { thinking: ["The survey shows otters increased to 18 in Year 3 and kelp sheltered the rockfish.", "La encuesta muestra que las nutrias subieron a 18 en el Año 3 y las algas refugiaron a los peces."] },
        },
      },
      coach: {
        noticePrompt: ["Follow the numbers from Year 1 to Year 3: as otters go UP, what happens to urchins and kelp?", "Sigue los números del Año 1 al Año 3: cuando suben las nutrias, ¿qué pasa con los erizos y las algas?"],
        hint: ["Otters eat urchins, and urchins eat kelp.", "Las nutrias comen erizos y los erizos comen algas."],
        scaffold: ["More otters (0 -> 18) -> fewer urchins (48 -> 14) -> more kelp (15% -> 78%).", "Más nutrias (0 -> 18) -> menos erizos (48 -> 14) -> más algas (15% -> 78%)."],
        workedContrast: ["Contrast: A food-web explanation traces the middle step (urchins) instead of jumping straight from otters to kelp.", "Contraste: Una explicación de red trófica incluye el paso intermedio (erizos) en lugar de saltar directo de nutrias a algas."],
      },
    },
    build: {
      prompt: ["Order the food-web chain into Step 1 (Trigger), Step 2 (Middle Change), and Step 3 (Ecosystem Result).", "Ordena la cadena alimentaria en Paso 1 (Inicio), Paso 2 (Cambio intermedio) y Paso 3 (Resultado)."],
      slots: [
        { id: "step1", label: ["Step 1: Trigger", "Paso 1: Inicio"] },
        { id: "step2", label: ["Step 2: Middle Change", "Paso 2: Cambio intermedio"] },
        { id: "step3", label: ["Step 3: Ecosystem Result", "Paso 3: Resultado"] },
      ],
      items: [
        { id: "g4-eb1", text: "Sea otters returned to Kelp Cove (rising from 0 to 18)." },
        { id: "g4-eb2", text: "Otters fed on urchins, cutting urchin counts from 48 to 14 per plot." },
        { id: "g4-eb3", text: "Kelp cover regrew from 15% to 78%, sheltering rockfish and crabs." },
      ],
      checkRule: { kind: "slots", accepted: { "g4-eb1": ["step1"], "g4-eb2": ["step2"], "g4-eb3": ["step3"] } },
      coach: {
        noticePrompt: ["Which event happened first, which happened because of it, and what was the final result for kelp?", "¿Qué ocurrió primero, qué ocurrió por eso y cuál fue el resultado final para las algas?"],
        hint: ["Otters returning triggers the drop in urchins, which lets kelp regrow.", "El regreso de las nutrias reduce los erizos, lo que deja crecer las algas."],
        scaffold: ["Step 1: Otters return. Step 2: Urchins drop. Step 3: Kelp regrows to 78%.", "Paso 1: Vuelven nutrias. Paso 2: Bajan erizos. Paso 3: Algas suben a 78%."],
        workedContrast: ["Contrast: Putting kelp regrowth before urchin decline reverses the cause-and-effect order.", "Contraste: Poner la recuperación de algas antes de la caída de erizos invierte la causa y el efecto."],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Explain to aquarium visitors how sea otters helped Kelp Cove recover. Include the middle step (urchins) and cite numbers from the survey table.",
        "Explica a los visitantes del acuario cómo las nutrias ayudaron a recuperar Cala de Algas. Incluye el paso intermedio (erizos) y cita cifras de la tabla.",
      ],
      connectors: ["because", "therefore", "as a result", "so", "consequently"],
      evidenceTerms: ["sea otters", "urchins", "48", "14", "kelp", "15%", "78%", "rockfish", "crabs"],
      checklist: [
        ["I explained all three links in the chain (otters -> urchins -> kelp).", "Expliqué los tres eslabones de la cadena (nutrias -> erizos -> algas)."],
        ["I cited specific numbers from the 3-year table.", "Cité cifras específicas de la tabla de 3 años."],
        ["I used causal connectors such as because, therefore, or as a result.", "Usé conectores causales como because, therefore o as a result."],
      ],
      scaffolds: {
        frames: [
          "The evidence suggests kelp recovered because returning sea otters ___. As a result, urchin counts dropped from ___ to ___.",
          "With fewer urchins chewing the stalks, kelp cover rose from ___ to ___. Therefore, ___.",
        ],
        framesEs: [
          "La evidencia sugiere que las algas se recuperaron porque las nutrias ___. Como resultado, los erizos bajaron de ___ a ___.",
          "Con menos erizos masticando los tallos, las algas subieron de ___ a ___. Por lo tanto, ___.",
        ],
        wordBank: ["food web", "sea otters", "urchins", "kelp cover", "as a result", "therefore", "sheltered"],
      },
    },
    revise: {
      prompt: [
        "Review your explanation. Make sure you named the exact urchin drop (48 to 14) and mentioned how rockfish and crabs benefited.",
        "Revisa tu explicación. Asegúrate de nombrar la caída exacta de erizos (de 48 a 14) y mencionar cómo se beneficiaron los peces y cangrejos.",
      ],
    },
    transfer: {
      id: "cur-g4-eco-transfer-v1",
      title: ["New Ecosystem Check: Meadow Hawks & Clover", "Nuevo ecosistema: Halcones y trébol"],
      passage:
        "When nesting platforms brought hawks back to Pine Meadow, meadow vole numbers dropped from 60 to 20 per acre. Because fewer voles chewed young roots, wildflower cover doubled in two summers.",
      prompt: ["Which explanation accurately traces the meadow food-web chain?", "¿Qué explicación sigue con precisión la cadena alimentaria de la pradera?"],
      options: [
        { id: "tr-e-a", text: "Hawks reduced the vole population, so fewer voles chewed roots and wildflowers doubled." },
        { id: "tr-e-b", text: "Hawks watered the wildflowers from their nesting platforms." },
        { id: "tr-e-c", text: "Wildflowers drove the voles out of Pine Meadow." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-e-a"],
        misconceptions: {
          "tr-e-b": { thinking: ["Hawks help plants indirectly by controlling plant-eating voles.", "Los halcones ayudan a las plantas indirectamente al controlar a los topillos."] },
          "tr-e-c": { thinking: ["Check the order: hawks reduced voles first, which then allowed wildflowers to double.", "Revisa el orden: los halcones redujeron topillos primero y eso permitió que las flores se duplicaran."] },
        },
      },
      coach: {
        noticePrompt: ["What is the middle species linking hawks to wildflowers?", "¿Cuál es la especie intermedia que conecta a los halcones con las flores silvestres?"],
        hint: ["Hawks -> fewer voles -> more wildflowers.", "Halcones -> menos topillos -> más flores silvestres."],
        scaffold: ["Hawks cut voles from 60 to 20, so fewer roots were chewed and wildflowers doubled.", "Los halcones bajaron los topillos de 60 a 20, así se comieron menos raíces y las flores se duplicaron."],
        workedContrast: ["Contrast: Naming the middle species (voles) explains HOW the top predator affects plants.", "Contraste: Nombrar la especie intermedia (topillos) explica CÓMO el depredador afecta a las plantas."],
      },
    },
    familyCopy: {
      practiced: ["Explained a 3-step ocean food-web chain using audio field notes and a 3-year survey table.", "Explicó una cadena alimentaria marina de 3 pasos usando audio y una tabla de 3 años."],
      revised: ["Added exact survey counts and the habitat benefit for rockfish and crabs.", "Agregó conteos exactos y el beneficio de hábitat para peces y cangrejos."],
      languageMove: ["Building multi-step causal explanations with because, as a result, and therefore.", "Construir explicaciones causales de varios pasos con because, as a result y therefore."],
      question: ["Why did you need to mention sea urchins to explain how otters helped the kelp?", "¿Por qué necesitaste mencionar los erizos para explicar cómo las nutrias ayudaron a las algas?"],
      offScreen: ["Pick a backyard or park food chain (such as ladybugs, aphids, and garden leaves) and trace what happens if one link changes.", "Elijan una cadena alimentaria del jardín (como mariquitas, pulgones y hojas) y expliquen qué pasa si cambia un eslabón."],
    },
  },

  // ── 2. Historical Artifacts (Reading + Writing · Social Studies · ELD-SS · Explain)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g4-historical-artifacts",
    band: "3-5",
    grades: ["4"],
    experienceMode: "investigation-studio",
    topicTags: ["history", "artifacts", "primary-source", "evidence", "explain"],
    title: ["Historical Artifacts Case File", "Expediente de artefactos históricos"],
    topicTitle: ["Historical Artifacts", "Artefactos históricos"],
    tagline: [
      "Examine two 1894 one-room schoolhouse primary sources, separate direct observation from inference, and explain daily student life.",
      "Examina dos fuentes primarias de una escuela de 1894, separa observación directa de inferencia y explica la vida estudiantil diaria.",
    ],
    curiosityChip: ["What can a worn slate board and a stove log reveal about 1894?", "¿Qué revelan una pizarra gastada y un registro de estufa sobre 1894?"],
    audience: ["Visitors reading the County Historical Society online gallery", "Visitantes de la galería digital de la Sociedad Histórica"],
    languageMove: [
      "Support historical inferences with direct artifact evidence using suggests, indicates, and because",
      "Respaldar inferencias históricas con evidencia directa usando suggests, indicates y because",
    ],
    keyUse: "Explain",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "reading.inference-strategy",
    priorSkillId: "reading.evidence",
    nextSkillId: "writing.explain-evidence",
    skillRationale: [
      "Start with explicit artifact details, make careful evidence-based inferences, and write a clear historical explanation.",
      "Empieza con detalles explícitos del artefacto, haz inferencias cuidadosas basadas en evidencia y escribe una explicación histórica clara.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Locate Evidence", "Leer: Ubicar evidencia"], href: "reading-room" },
      next: { label: ["Writing Studio: Explain Evidence", "Estudio de escritura: Explicar evidencia"], href: "write" },
    },
    wida: {
      cluster: "4-5",
      standard: "ELD-SS",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SS.4-5.Explain.Interpretive",
      expressiveId: "ELD-SS.4-5.Explain.Expressive",
    },
    components: [
      "source-reader",
      "investigation-visual",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g4-art-v1",
    stateIds: ["g4-art-start", "g4-art-clues", "g4-art-decide", "g4-art-board", "g4-art-entry"],
    scaffoldIds: ["g4-art-frames", "g4-art-bank"],
    textAlternative: [
      "Side-by-side primary source descriptions, button-based observation/inference board, and typed gallery entry.",
      "Descripciones de fuentes primarias lado a lado, tablero con botones y entrada escrita.",
    ],
    transferTaskId: "cur-g4-art-transfer-v1",
    audienceStates: {
      start: ["History Gallery: Two 1894 artifacts need an evidence note.", "Galería histórica: Dos artefactos de 1894 necesitan una nota con evidencia."],
      clues: ["History Gallery: Primary-source clues recorded.", "Galería histórica: Pistas de fuentes primarias registradas."],
      decide: ["History Gallery: Supported inference verified.", "Galería histórica: Inferencia respaldada verificada."],
      build: ["History Gallery: Direct clues separated from inferences.", "Galería histórica: Pistas directas separadas de inferencias."],
      explain: ["History Gallery: Exhibit caption ready to revise.", "Galería histórica: Texto de exhibición listo para revisar."],
    },
    source: {
      kind: "two-summaries",
      sceneArt: "artifact",
      heading: ["Primary Sources: Cedar Creek Schoolhouse (1894)", "Fuentes primarias: Escuela Cedar Creek (1894)"],
      intro: [
        "Read both artifact records from an 1894 rural schoolhouse and inspect at least two clues.",
        "Lee ambos registros de artefactos de una escuela rural de 1894 e inspecciona al menos dos pistas.",
      ],
      passages: [
        {
          title: "Artifact A: Felt-Trimmed Writing Slate",
          text: "A small dark stone slate framed in pine wood with stitched wool felt along the edge. A damp cloth is tied to the corner with twine, and faint chalk lines show practiced multiplication tables.",
        },
        {
          title: "Artifact B: Winter Chore Ledger (January 1894)",
          text: "A handwritten notebook listing student duties: 'Older boys stack split oak beside the iron stove at 7:30 a.m. Younger students fill the tin water bucket at the well before lessons begin.'",
        },
      ],
      clues: [
        { id: "g4-a1", label: "Reusable slate & cloth", detail: "The slate had a tied cloth for wiping chalk math problems so students could reuse it.", kind: "observation" },
        { id: "g4-a2", label: "Wool felt trim", detail: "Stitched wool felt around the wood frame muffled clattering noise on desks.", kind: "observation" },
        { id: "g4-a3", label: "Shared heating & water chores", detail: "Students stacked oak firewood for the stove and carried well water before class.", kind: "observation" },
      ],
    },
    decide: {
      prompt: ["Which historical inference is BEST supported by both artifacts?", "¿Qué inferencia histórica está MEJOR respaldada por ambos artefactos?"],
      options: [
        { id: "opt-inf", text: "Students reused slates instead of abundant paper and shared practical chores like heating and carrying water." },
        { id: "opt-elec", text: "The schoolhouse had electric heaters and indoor drinking fountains." },
        { id: "opt-quiet", text: "Students in 1894 never studied mathematics." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-inf"],
        misconceptions: {
          "opt-elec": { thinking: ["Stacking split oak for an iron stove and carrying well water shows there was no electric heat or indoor plumbing.", "Apilar leña para una estufa de hierro y cargar agua del pozo muestra que no había calefacción eléctrica ni tuberías."] },
          "opt-quiet": { thinking: ["Artifact A shows faint chalk lines of practiced multiplication tables.", "El Artefacto A muestra líneas tenues de tiza con tablas de multiplicar."] },
        },
      },
      coach: {
        noticePrompt: ["What do the tied wiping cloth and the firewood/well-water chores tell you about daily life in 1894?", "¿Qué te dicen el paño atado y las tareas de leña y agua de pozo sobre la vida diaria en 1894?"],
        hint: ["Match your inference to what is physically present in BOTH artifacts.", "Ajusta tu inferencia a lo que aparece físicamente en AMBOS artefactos."],
        scaffold: ["Slate + wiping cloth -> reusable writing tool. Firewood + well bucket -> students helped heat and supply the room.", "Pizarra + paño -> herramienta reutilizable. Leña + cubeta de pozo -> estudiantes ayudaban con calefacción y agua."],
        workedContrast: ["Contrast: Guessing 'electric heat' contradicts the iron stove; inferring 'reusable slates and shared chores' matches both sources.", "Contraste: Suponer «calefacción eléctrica» contradice la estufa de hierro; inferir «pizarras reutilizables y tareas compartidas» coincide con ambas fuentes."],
      },
    },
    build: {
      prompt: ["Sort each card into Direct Artifact Clue (What We See) or Historical Inference (What It Suggests).", "Clasifica cada tarjeta en Pista directa del artefacto (Lo que vemos) o Inferencia histórica (Lo que sugiere)."],
      slots: [
        { id: "clue", label: ["Direct Artifact Clue", "Pista directa"] },
        { id: "infer", label: ["Historical Inference", "Inferencia histórica"] },
      ],
      items: [
        { id: "g4-ab1", text: "A damp cloth is tied to the wooden slate frame with twine." },
        { id: "g4-ab2", text: "The ledger assigns older students to stack split oak by the iron stove." },
        { id: "g4-ab3", text: "Paper was likely scarce, so students wiped and reused slates for math practice." },
        { id: "g4-ab4", text: "The schoolhouse depended on student teamwork rather than indoor plumbing or electric heat." },
      ],
      checkRule: { kind: "slots", accepted: { "g4-ab1": ["clue"], "g4-ab2": ["clue"], "g4-ab3": ["infer"], "g4-ab4": ["infer"] } },
      coach: {
        noticePrompt: ["Which cards describe physical objects or exact ledger lines, and which cards explain what historians conclude from them?", "¿Qué tarjetas describen objetos físicos o líneas exactas, y cuáles explican lo que concluyen los historiadores?"],
        hint: ["Words like 'likely' or 'depended on' signal an inference.", "Palabras como «probablemente» o «dependía de» señalan una inferencia."],
        scaffold: ["Tied cloth + oak chore line = Direct Clues. Scarce paper + teamwork without plumbing = Inferences.", "Paño atado + línea de leña = Pistas directas. Papel escaso + trabajo en equipo = Inferencias."],
        workedContrast: ["Contrast: Historians state the artifact clue first and then explain the inference using 'suggests' or 'indicates.'", "Contraste: Los historiadores indican primero la pista y luego la inferencia usando «suggests» o «indicates»."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a 3-sentence gallery explanation about daily life at Cedar Creek Schoolhouse in 1894. Cite one detail from Artifact A and one detail from Artifact B to support your inferences.",
        "Escribe una explicación de 3 oraciones sobre la vida diaria en la escuela Cedar Creek en 1894. Cita un detalle del Artefacto A y uno del Artefacto B para respaldar tus inferencias.",
      ],
      connectors: ["because", "suggests", "indicates", "also", "although"],
      evidenceTerms: ["slate", "cloth", "multiplication", "felt", "ledger", "oak", "iron stove", "well", "water bucket"],
      checklist: [
        ["I cited a specific physical detail from the 1894 slate.", "Cité un detalle físico específico de la pizarra de 1894."],
        ["I cited a specific chore from the Winter Chore Ledger.", "Cité una tarea específica del Registro de Tareas de Invierno."],
        ["I connected evidence to an inference using suggests, indicates, or because.", "Conecté la evidencia con una inferencia usando suggests, indicates o because."],
      ],
      scaffolds: {
        frames: [
          "The evidence suggests students reused writing tools because the slate has ___.",
          "In addition, the Winter Chore Ledger indicates that ___ because students had to ___.",
        ],
        framesEs: [
          "La evidencia sugiere que los estudiantes reutilizaban herramientas porque la pizarra tiene ___.",
          "Además, el Registro de Tareas indica que ___ porque los estudiantes debían ___.",
        ],
        wordBank: ["primary source", "evidence suggests", "indicates", "slate", "iron stove", "well water", "reusable"],
      },
    },
    revise: {
      prompt: [
        "Reread your gallery entry. Replace any vague phrase like 'it shows old stuff' with an exact artifact detail and the verb 'suggests' or 'indicates.'",
        "Relee tu texto de galería. Reemplaza cualquier frase vaga por un detalle exacto del artefacto y el verbo «suggests» o «indicates».",
      ],
    },
    transfer: {
      id: "cur-g4-art-transfer-v1",
      title: ["New Artifact Check: 1910 Tin Lunch Pail", "Nuevo artefacto: Lonchera de lata de 1910"],
      passage:
        "A dented tin pail with a tight lid has a small upper tray for pie and a deep bottom cup for soup. Inside the lid, a scratched name reads 'Clara M. — 3 miles north.'",
      prompt: ["Which inference is best supported by the 1910 lunch pail?", "¿Qué inferencia está mejor respaldada por la lonchera de 1910?"],
      options: [
        { id: "tr-art-a", text: "Clara likely traveled several miles from home and carried a full reusable meal with her." },
        { id: "tr-art-b", text: "Clara bought hot pizza in a school cafeteria every day." },
        { id: "tr-art-c", text: "Tin pails were only used during summer vacations." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-art-a"],
        misconceptions: {
          "tr-art-b": { thinking: ["Carrying soup and pie in a metal pail suggests she brought lunch from home, not a cafeteria.", "Llevar sopa y pastel en una lonchera metálica sugiere que traía almuerzo de casa."] },
          "tr-art-c": { thinking: ["A deep cup for hot soup and a scratched name do not suggest summer-only use.", "Una taza honda para sopa y un nombre grabado no sugieren uso solo en verano."] },
        },
      },
      coach: {
        noticePrompt: ["Look at the two clues: '3 miles north' and the trays for soup and pie.", "Mira las dos pistas: «3 millas al norte» y las bandejas para sopa y pastel."],
        hint: ["Combine travel distance with carrying a full meal in a reusable tin.", "Combina la distancia recorrida con llevar una comida completa en lata reutilizable."],
        scaffold: ["'3 miles north' + soup/pie compartments -> Clara traveled miles and carried a reusable home lunch.", "«3 millas al norte» + compartimentos de sopa/pastel -> Clara recorría millas y traía almuerzo de casa."],
        workedContrast: ["Contrast: Good historical inferences stay tightly tied to physical marks on the object.", "Contraste: Las buenas inferencias históricas se mantienen atadas a las marcas físicas del objeto."],
      },
    },
    familyCopy: {
      practiced: ["Analyzed two 1894 primary sources and separated direct observations from historical inferences.", "Analizó dos fuentes primarias de 1894 y separó observaciones directas de inferencias históricas."],
      revised: ["Sharpened vague wording into precise evidence-backed historical language using suggests and indicates.", "Precisó frases vagas convirtiéndolas en lenguaje histórico respaldado por evidencia."],
      languageMove: ["Using suggests, indicates, and because to connect artifact details to inferences.", "Usar suggests, indicates y because para conectar detalles de artefactos con inferencias."],
      question: ["What clue on the slate or ledger surprised you most about school in 1894?", "¿Qué pista de la pizarra o del registro te sorprendió más sobre la escuela en 1894?"],
      offScreen: ["Look at an old family photo or kitchen tool together and name one thing you directly see and one inference you can make.", "Miren juntos una foto antigua o utensilio familiar y nombren algo que ven directamente y una inferencia que puedan hacer."],
    },
  },

  // ── 3. Community Planning (Reading + Writing · Social Studies · ELD-SS · Argue)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g4-community-planning",
    band: "3-5",
    grades: ["4"],
    experienceMode: "investigation-studio",
    topicTags: ["civics", "community-planning", "perspectives", "argue"],
    title: ["Community Planning Hearing", "Audiencia de planificación comunitaria"],
    topicTitle: ["Community Planning", "Planificación comunitaria"],
    tagline: [
      "Compare two resident proposals for an empty corner lot, weigh cost and year-round use, and write a balanced recommendation.",
      "Compara dos propuestas vecinales para un terreno vacío, evalúa costo y uso anual y escribe una recomendación equilibrada.",
    ],
    curiosityChip: ["Should the empty lot become a splash pad or a shaded pocket park?", "¿Debe el terreno vacío ser un parque acuático o un parque de bolsillo con sombra?"],
    audience: ["The City Parks & Neighborhood Board", "La Junta de Parques y Vecindario de la Ciudad"],
    languageMove: [
      "Compare competing community perspectives and justify a choice with although, however, and because",
      "Comparar perspectivas comunitarias distintas y justificar una elección con although, however y because",
    ],
    keyUse: "Argue",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "writing.explain-evidence",
    priorSkillId: "reading.compare-sources",
    nextSkillId: "writing.transitions",
    skillRationale: [
      "Compare two resident viewpoints fairly, explain why your evidence outweighs the trade-off, and connect ideas with smooth transitions.",
      "Compara dos puntos de vista vecinales con justicia, explica por qué tu evidencia pesa más y conecta ideas con transiciones fluidas.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Compare Sources", "Leer: Comparar fuentes"], href: "reading-room" },
      next: { label: ["Writing Studio: Transitions", "Estudio de escritura: Transiciones"], href: "write" },
    },
    wida: {
      cluster: "4-5",
      standard: "ELD-SS",
      keyLanguageUse: "Argue",
      interpretiveId: "ELD-SS.4-5.Argue.Interpretive",
      expressiveId: "ELD-SS.4-5.Argue.Expressive",
    },
    components: [
      "source-reader",
      "investigation-visual",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g4-plan-v1",
    stateIds: ["g4-plan-start", "g4-plan-clues", "g4-plan-decide", "g4-plan-board", "g4-plan-brief"],
    scaffoldIds: ["g4-plan-frames", "g4-plan-bank"],
    textAlternative: [
      "Side-by-side proposal cards, comparison table, button-based board, and typed hearing letter.",
      "Tarjetas de propuestas lado a lado, tabla comparativa, tablero con botones y carta escrita.",
    ],
    transferTaskId: "cur-g4-plan-transfer-v1",
    audienceStates: {
      start: ["Parks Board: Two neighborhood proposals are on the table.", "Junta de Parques: Dos propuestas vecinales están en debate."],
      clues: ["Parks Board: Cost, season, and access facts logged.", "Junta de Parques: Costo, temporada y acceso registrados."],
      decide: ["Parks Board: Evidence-backed recommendation selected.", "Junta de Parques: Recomendación con evidencia elegida."],
      build: ["Parks Board: Strengths and trade-offs sorted cleanly.", "Junta de Parques: Fortalezas y límites ordenados."],
      explain: ["Parks Board: Your public comment is ready to revise.", "Junta de Parques: Tu comentario público está listo para revisar."],
    },
    source: {
      kind: "two-summaries",
      sceneArt: "council",
      heading: ["Public Hearing Packet: Riverview Corner Lot", "Carpeta de audiencia: Terreno de esquina Riverview"],
      intro: [
        "Read both resident proposals and inspect the comparison table before writing your public recommendation.",
        "Lee ambas propuestas vecinales y revisa la tabla comparativa antes de escribir tu recomendación pública.",
      ],
      passages: [
        {
          title: "Proposal 1: Summer Splash Pad",
          text: "Parents of young children propose a concrete splash pad with water jets. It gives kids a cool place to play during July and August, costs $85,000 to build, uses 1,200 gallons of water on hot days, and stays closed from October through May.",
        },
        {
          title: "Proposal 2: Shaded Pocket Park & Reading Bench Loop",
          text: "Seniors, students, and local teachers propose 16 shade trees, a smooth wheelchair-friendly walking loop, picnic tables, and a Little Free Library. It costs $42,000, stays open all 12 months, and serves toddlers, kids, and older adults.",
        },
      ],
      dataTable: {
        caption: "Riverview Lot Proposal Comparison",
        headers: ["Feature", "Summer Splash Pad", "Shaded Pocket Park"],
        rows: [
          ["Build Cost", "$85,000", "$42,000"],
          ["Months Open", "3 months / year", "12 months / year"],
          ["Who Benefits", "Mainly young kids in summer", "All ages year-round"],
        ],
      },
      clues: [
        { id: "g4-pl1", label: "Splash pad appeal", detail: "The splash pad cools young children during hot July and August afternoons.", kind: "perspective" },
        { id: "g4-pl2", label: "Year-round access", detail: "The Shaded Pocket Park stays open 12 months a year with a wheelchair-friendly loop for all ages.", kind: "evidence" },
        { id: "g4-pl3", label: "Budget gap", detail: "The Pocket Park costs $42,000—less than half the $85,000 splash pad cost.", kind: "evidence" },
      ],
    },
    decide: {
      prompt: ["If the Parks Board wants year-round access for all ages within a $50,000 budget, which proposal fits best?", "Si la Junta de Parques busca acceso todo el año para todas las edades con un presupuesto de $50,000, ¿qué propuesta encaja mejor?"],
      options: [
        { id: "opt-park", text: "The Shaded Pocket Park, because it costs $42,000, stays open 12 months, and serves all ages." },
        { id: "opt-splash", text: "The Summer Splash Pad, because water jets stay open all winter." },
        { id: "opt-none", text: "Leave the corner lot empty so nobody spends money." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-park"],
        misconceptions: {
          "opt-splash": { thinking: ["Check the table: the splash pad costs $85,000 (over budget) and closes October through May.", "Revisa la tabla: el parque acuático cuesta $85,000 (sobre presupuesto) y cierra de octubre a mayo."] },
          "opt-none": { thinking: ["The board is choosing between the two community plans that stay within budget and serve neighbors.", "La junta está eligiendo entre los dos planes comunitarios que caben en el presupuesto."] },
        },
      },
      coach: {
        noticePrompt: ["Check the budget ($50,000) and the 'Months Open' row in the table.", "Revisa el presupuesto ($50,000) y la fila «Months Open» en la tabla."],
        hint: ["Compare $42,000 (12 months) with $85,000 (3 months).", "Compara $42,000 (12 meses) con $85,000 (3 meses)."],
        scaffold: ["Pocket Park = $42,000 (under $50,000), open 12 months, accessible for all ages.", "Parque de bolsillo = $42,000 (bajo $50,000), abierto 12 meses, accesible para todas las edades."],
        workedContrast: ["Contrast: A strong civic argument respects why parents like the splash pad while showing how the pocket park meets more criteria.", "Contraste: Un buen argumento cívico respeta por qué gusta el parque acuático mientras muestra cómo el parque de bolsillo cumple más criterios."],
      },
    },
    build: {
      prompt: ["Sort each hearing note into Splash Pad Perspective or Pocket Park Evidence.", "Clasifica cada nota en Perspectiva del parque acuático o Evidencia del parque de bolsillo."],
      slots: [
        { id: "splash", label: ["Splash Pad Perspective", "Perspectiva parque acuático"] },
        { id: "park", label: ["Pocket Park Evidence", "Evidencia parque de bolsillo"] },
      ],
      items: [
        { id: "g4-plb1", text: "Gives young kids a fun way to cool off in July and August." },
        { id: "g4-plb2", text: "Costs $42,000, staying well under the $50,000 city budget." },
        { id: "g4-plb3", text: "Stays open 12 months a year with a wheelchair-friendly loop for seniors and kids." },
      ],
      checkRule: { kind: "slots", accepted: { "g4-plb1": ["splash"], "g4-plb2": ["park"], "g4-plb3": ["park"] } },
      coach: {
        noticePrompt: ["Which card shows why some parents want the splash pad, and which two support the pocket park?", "¿Qué tarjeta muestra por qué algunos padres quieren el parque acuático y cuáles apoyan el parque de bolsillo?"],
        hint: ["Cooling off in July/August is the splash pad benefit; $42,000 and 12 months support the pocket park.", "Refrescarse en julio/agosto es beneficio del parque acuático; $42,000 y 12 meses apoyan el parque de bolsillo."],
        scaffold: ["Cool off in summer = Splash Pad. $42,000 + open 12 months = Pocket Park.", "Refrescarse en verano = Parque acuático. $42,000 + 12 meses = Parque de bolsillo."],
        workedContrast: ["Contrast: Acknowledging the other side's good point makes your recommendation sound fair and thoughtful.", "Contraste: Reconocer el punto positivo del otro lado hace que tu recomendación suene justa y reflexiva."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a 3-sentence public comment to the Parks Board. Acknowledge why parents like the splash pad using although, then justify the Shaded Pocket Park with two facts from the table.",
        "Escribe un comentario público de 3 oraciones para la Junta de Parques. Reconoce por qué les gusta el parque acuático usando although y luego justifica el Parque de bolsillo con dos datos de la tabla.",
      ],
      connectors: ["although", "however", "because", "therefore", "while"],
      evidenceTerms: ["$42,000", "$85,000", "12 months", "3 months", "wheelchair", "all ages", "shade trees", "splash pad"],
      checklist: [
        ["I fairly acknowledged the splash pad perspective using although or while.", "Reconocí con justicia la perspectiva del parque acuático usando although o while."],
        ["I stated a clear recommendation for the Shaded Pocket Park.", "Indiqué una recomendación clara a favor del Parque de bolsillo."],
        ["I cited at least two facts from the table (cost, months open, or all-ages access).", "Cité al menos dos datos de la tabla (costo, meses abierto o acceso para todas las edades)."],
      ],
      scaffolds: {
        frames: [
          "Although a splash pad would help kids cool off in summer, the evidence shows the Shaded Pocket Park is stronger because ___.",
          "In addition, it costs ___ compared to ___, and stays open ___ for ___.",
        ],
        framesEs: [
          "Aunque un parque acuático ayudaría a refrescarse en verano, la evidencia muestra que el Parque de bolsillo es más sólido porque ___.",
          "Además, cuesta ___ frente a ___ y permanece abierto ___ para ___.",
        ],
        wordBank: ["although", "however", "because", "year-round", "budget", "accessible", "all ages"],
      },
    },
    revise: {
      prompt: [
        "Review your public comment. Check that you included BOTH a fair nod to the splash pad AND exact numbers ($42,000 and 12 months) for the pocket park.",
        "Revisa tu comentario público. Verifica que incluiste TANTO un reconocimiento justo al parque acuático COMO cifras exactas ($42,000 y 12 meses).",
      ],
    },
    transfer: {
      id: "cur-g4-plan-transfer-v1",
      title: ["New Hearing Check: School Courtyard Grant", "Nueva audiencia: Subvención del patio escolar"],
      passage:
        "A $10,000 school grant can fund either a giant inflatable movie screen used twice a year ($9,500) or six outdoor wooden worktables with shade umbrellas used daily by all classes ($8,200).",
      prompt: ["Which sentence best balances both perspectives while recommending the stronger choice?", "¿Qué oración equilibra mejor ambas perspectivas y recomienda la opción más sólida?"],
      options: [
        { id: "tr-pl-a", text: "Although a giant movie screen sounds exciting twice a year, the shaded worktables cost less and serve every class daily." },
        { id: "tr-pl-b", text: "Movie screens are terrible and nobody likes movies." },
        { id: "tr-pl-c", text: "The movie screen is cheaper and used every single day." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-pl-a"],
        misconceptions: {
          "tr-pl-b": { thinking: ["Insulting the other option is not an evidence-based civic argument.", "Descalificar la otra opción no es un argumento cívico basado en evidencia."] },
          "tr-pl-c": { thinking: ["Check the facts: the movie screen costs $9,500 (more) and is only used twice a year.", "Revisa los datos: la pantalla cuesta $9,500 (más) y solo se usa dos veces al año."] },
        },
      },
      coach: {
        noticePrompt: ["Which option respectfully names the appeal of the movie screen and then cites cost and daily use?", "¿Qué opción nombra con respeto el atractivo de la pantalla y luego cita el costo y el uso diario?"],
        hint: ["Look for 'Although...' followed by exact evidence.", "Busca «Although...» seguido de evidencia exacta."],
        scaffold: ["Acknowledge movie screen fun -> weigh against $8,200 cost and daily use for all classes.", "Reconocer diversión de pantalla -> comparar con $8,200 y uso diario para todas las clases."],
        workedContrast: ["Contrast: Respectful 'although' framing persuades a council far better than dismissing neighbors.", "Contraste: Usar un «although» respetuoso convence mucho más que descalificar a otros vecinos."],
      },
    },
    familyCopy: {
      practiced: ["Weighed two neighborhood park proposals using cost, seasonal, and accessibility data.", "Evaluó dos propuestas de parques usando datos de costo, temporada y accesibilidad."],
      revised: ["Added exact budget and year-round figures alongside a respectful acknowledgment of the other plan.", "Agregó cifras exactas de presupuesto y uso anual junto con un reconocimiento respetuoso del otro plan."],
      languageMove: ["Using although and however to compare perspectives fairly in a persuasive recommendation.", "Usar although y however para comparar perspectivas con justicia en una recomendación."],
      question: ["Why did acknowledging the splash pad's strength make your pocket park letter more convincing?", "¿Por qué reconocer la fortaleza del parque acuático hizo más convincente tu carta?"],
      offScreen: ["When choosing a family weekend activity, practice one sentence starting with 'Although...' that honors two preferences before deciding.", "Al elegir una actividad familiar de fin de semana, practiquen una oración que empiece con «Aunque...» y considere dos preferencias."],
    },
  },

  // ── 4. Weather Forecasting (Listening + Speaking · Science · ELD-SC · Explain)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g4-weather-forecasting",
    band: "3-5",
    grades: ["4"],
    experienceMode: "investigation-studio",
    topicTags: ["science", "weather", "data", "forecast", "explain"],
    title: ["Weather Forecasting Desk", "Mesa de pronóstico del tiempo"],
    topicTitle: ["Weather Forecasting", "Pronóstico del tiempo"],
    tagline: [
      "Listen to a meteorologist's noon briefing, read a 6-hour instrument table, and explain why a cold front is arriving by evening.",
      "Escucha el informe de mediodía de un meteorólogo, lee una tabla de instrumentos de 6 horas y explica por qué llega un frente frío al anochecer.",
    ],
    curiosityChip: ["How do air pressure and wind shifts warn of an evening storm?", "¿Cómo advierten una tormenta nocturna la presión del aire y el cambio de viento?"],
    audience: ["The after-school soccer coaches and families", "Los entrenadores de fútbol vespertino y las familias"],
    languageMove: [
      "Explain weather evidence from multiple instruments using indicates, because, and therefore",
      "Explicar evidencia meteorológica de varios instrumentos usando indicates, because y therefore",
    ],
    keyUse: "Explain",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.visual-context",
    priorSkillId: "listening.supporting-details",
    nextSkillId: "speaking.evidence",
    skillRationale: [
      "Combine spoken weather readings with an instrument table, then cite multiple evidence clues aloud to guide an outdoor safety decision.",
      "Combina lecturas meteorológicas habladas con una tabla de instrumentos y luego cita varias pistas en voz alta para guiar una decisión segura.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Supporting Details", "Escuchar: Detalles de apoyo"], href: "Listening" },
      next: { label: ["Speaking Studio: Use Evidence", "Estudio oral: Usar evidencia"], href: "speak" },
    },
    wida: {
      cluster: "4-5",
      standard: "ELD-SC",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SC.4-5.Explain.Interpretive",
      expressiveId: "ELD-SC.4-5.Explain.Expressive",
    },
    components: [
      "source-listener",
      "investigation-visual",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g4-wea-v1",
    stateIds: ["g4-wea-start", "g4-wea-clues", "g4-wea-decide", "g4-wea-board", "g4-wea-alert"],
    scaffoldIds: ["g4-wea-transcript", "g4-wea-frames", "g4-wea-bank"],
    textAlternative: [
      "Full readable weather briefing, 6-hour instrument table, button-based board, and typed speaking option.",
      "Informe meteorológico legible, tabla de instrumentos de 6 horas, tablero con botones y opción escrita.",
    ],
    transferTaskId: "cur-g4-wea-transfer-v1",
    audienceStates: {
      start: ["Soccer Field: Coaches want to know if 4 p.m. practice is safe.", "Cancha de fútbol: Los entrenadores preguntan si la práctica de las 4 p.m. es segura."],
      clues: ["Soccer Field: Pressure, wind, and cloud trends logged.", "Cancha de fútbol: Tendencias de presión, viento y nubes registradas."],
      decide: ["Soccer Field: Cold-front forecast confirmed.", "Cancha de fútbol: Pronóstico de frente frío confirmado."],
      build: ["Soccer Field: Morning vs. afternoon instrument clues sorted.", "Cancha de fútbol: Pistas matutinas vs. vespertinas ordenadas."],
      explain: ["Soccer Field: Spoken weather alert ready to polish.", "Cancha de fútbol: Alerta meteorológica oral lista para pulir."],
    },
    source: {
      kind: "audio-notes",
      sceneArt: "weather-data",
      heading: ["Weather Station Briefing: 9 a.m. to 3 p.m. Readings", "Informe de estación: Lecturas de 9 a.m. a 3 p.m."],
      intro: [
        "Listen to meteorologist Mr. Vega and inspect the 6-hour station log to spot the three signs of an incoming cold front.",
        "Escucha al meteorólogo Sr. Vega y revisa el registro de 6 horas para detectar las tres señales de un frente frío.",
      ],
      audioScript:
        "Station 4 update at 3 p.m. At 9 a.m., skies were clear, wind blew gently from the south, and the barometer read 1018 millibars. By 3 p.m., air pressure dropped sharply to 1004 millibars, wind shifted to gusty northwest gusts, and tall dark cumulonimbus clouds built along the western ridge. Falling pressure plus shifting northwest winds and towering dark clouds indicate a fast-moving cold front with thunderstorms by 4:30 p.m.",
      dataTable: {
        caption: "Station 4 Instrument Log",
        headers: ["Time", "Air Pressure", "Wind Direction", "Cloud Cover"],
        rows: [
          ["9:00 a.m.", "1018 mb (steady)", "South (light)", "Clear skies"],
          ["12:00 p.m.", "1011 mb (falling)", "West (moderate)", "Thickening clouds"],
          ["3:00 p.m.", "1004 mb (low)", "Northwest (gusty)", "Tall dark storm clouds"],
        ],
      },
      clues: [
        { id: "g4-w1", label: "Barometer drop", detail: "Air pressure fell sharply from 1018 mb at 9 a.m. to 1004 mb at 3 p.m.", kind: "evidence" },
        { id: "g4-w2", label: "Wind shift", detail: "Wind shifted from a light south breeze to gusty northwest winds.", kind: "evidence" },
        { id: "g4-w3", label: "Storm clouds", detail: "Tall dark cumulonimbus clouds built on the western ridge ahead of 4:30 p.m. storms.", kind: "evidence" },
      ],
    },
    decide: {
      prompt: ["Based on all three instrument readings, what should the soccer coaches do at 4:00 p.m.?", "Según las tres lecturas de instrumentos, ¿qué deben hacer los entrenadores de fútbol a las 4:00 p.m.?"],
      options: [
        { id: "opt-indoor", text: "Move practice indoors, because falling pressure, northwest gusts, and tall dark clouds indicate thunderstorms by 4:30 p.m." },
        { id: "opt-stay", text: "Stay on the open field, because 9:00 a.m. skies were clear." },
        { id: "opt-heat", text: "Cancel water breaks because air pressure rose all afternoon." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-indoor"],
        misconceptions: {
          "opt-stay": { thinking: ["Using only the 9 a.m. reading ignores the sharp 3 p.m. drop in pressure and storm clouds.", "Usar solo la lectura de las 9 a.m. ignora la caída brusca de presión y las nubes de tormenta a las 3 p.m."] },
          "opt-heat": { thinking: ["Check the table: air pressure fell from 1018 mb down to 1004 mb, it did not rise.", "Revisa la tabla: la presión bajó de 1018 mb a 1004 mb, no subió."] },
        },
      },
      coach: {
        noticePrompt: ["Look down each column from 9 a.m. to 3 p.m. What pattern do all three instruments show?", "Mira cada columna de 9 a.m. a 3 p.m. ¿Qué patrón muestran los tres instrumentos?"],
        hint: ["Pressure fell, wind shifted to gusty northwest, and tall dark clouds formed.", "La presión bajó, el viento giró al noroeste con ráfagas y se formaron nubes oscuras altas."],
        scaffold: ["1018 -> 1004 mb + northwest gusts + cumulonimbus clouds = approaching cold front & thunderstorms.", "1018 -> 1004 mb + ráfagas del noroeste + cumulonimbus = frente frío y tormentas."],
        workedContrast: ["Contrast: Forecasting relies on the trend across hours, not a single sunny morning reading.", "Contraste: El pronóstico se basa en la tendencia de varias horas, no en una sola lectura soleada."],
      },
    },
    build: {
      prompt: ["Sort each weather reading into Calm Morning (9 a.m.) or Incoming Storm Front (3 p.m.).", "Clasifica cada lectura en Mañana tranquila (9 a.m.) o Frente de tormenta (3 p.m.)."],
      slots: [
        { id: "calm", label: ["Calm Morning (9 a.m.)", "Mañana tranquila (9 a.m.)"] },
        { id: "front", label: ["Incoming Storm Front (3 p.m.)", "Frente de tormenta (3 p.m.)"] },
      ],
      items: [
        { id: "g4-wb1", text: "Steady 1018 mb air pressure with clear skies and light south wind." },
        { id: "g4-wb2", text: "Air pressure dropped sharply to 1004 mb." },
        { id: "g4-wb3", text: "Gusty northwest winds and tall dark cumulonimbus clouds." },
      ],
      checkRule: { kind: "slots", accepted: { "g4-wb1": ["calm"], "g4-wb2": ["front"], "g4-wb3": ["front"] } },
      coach: {
        noticePrompt: ["Which two readings warn that a cold front is about to hit?", "¿Qué dos lecturas advierten que un frente frío está por llegar?"],
        hint: ["Low 1004 mb pressure and dark storm clouds belong in Incoming Storm Front.", "Presión baja de 1004 mb y nubes oscuras van en Frente de tormenta."],
        scaffold: ["1018 mb + clear = Calm Morning. 1004 mb + dark clouds/northwest gusts = Incoming Storm Front.", "1018 mb + despejado = Mañana tranquila. 1004 mb + nubes oscuras/ráfagas = Frente de tormenta."],
        workedContrast: ["Contrast: Comparing morning and afternoon readings makes the rapid weather change unmistakable.", "Contraste: Comparar lecturas de la mañana y la tarde hace inconfundible el cambio rápido del clima."],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Record or type a 30-second weather alert for the soccer coaches. Cite at least two instrument changes from 9 a.m. to 3 p.m. and explain why practice should move indoors.",
        "Graba o escribe una alerta meteorológica de 30 segundos para los entrenadores. Cita al menos dos cambios de instrumentos de 9 a.m. a 3 p.m. y explica por qué mover la práctica adentro.",
      ],
      connectors: ["because", "therefore", "indicates", "while", "as a result"],
      evidenceTerms: ["1018", "1004", "air pressure", "barometer", "northwest", "cumulonimbus", "cold front", "4:30"],
      checklist: [
        ["I cited the drop in air pressure from 1018 mb to 1004 mb.", "Cité la caída de presión de 1018 mb a 1004 mb."],
        ["I cited the wind shift or tall dark storm clouds.", "Cité el cambio de viento o las nubes altas y oscuras."],
        ["I connected the evidence to moving practice indoors using indicates or therefore.", "Conecté la evidencia con mover la práctica adentro usando indicates o therefore."],
      ],
      scaffolds: {
        frames: [
          "The weather station data indicates a cold front is arriving because air pressure dropped from ___ to ___ and ___.",
          "Although skies were clear at 9 a.m., ___. Therefore, coaches should ___.",
        ],
        framesEs: [
          "Los datos de la estación indican que llega un frente frío porque la presión bajó de ___ a ___ y ___.",
          "Aunque el cielo estaba despejado a las 9 a.m., ___. Por lo tanto, los entrenadores deben ___.",
        ],
        wordBank: ["air pressure", "millibars", "cold front", "northwest gusts", "cumulonimbus", "indicates", "therefore"],
      },
    },
    revise: {
      prompt: [
        "Review your alert. Add the expected storm time (4:30 p.m.) and a second instrument clue so coaches have complete evidence.",
        "Revisa tu alerta. Agrega la hora esperada de la tormenta (4:30 p.m.) y una segunda pista de instrumento para dar evidencia completa.",
      ],
    },
    transfer: {
      id: "cur-g4-wea-transfer-v1",
      title: ["New Forecast Check: Coastal Fog Watch", "Nuevo pronóstico: Alerta de niebla costera"],
      passage:
        "At 6 p.m., coastal air temperature fell from 66°F to 54°F while humidity climbed to 98% and visibility dropped from 10 miles to 0.3 miles.",
      prompt: ["Which forecast explanation accurately uses the station evidence?", "¿Qué explicación de pronóstico usa con precisión la evidencia de la estación?"],
      options: [
        { id: "tr-wea-a", text: "Falling temperature, 98% humidity, and 0.3-mile visibility indicate thick fog, so ferry crews should use foghorns." },
        { id: "tr-wea-b", text: "Visibility dropped to 0.3 miles because the afternoon stayed hot and dry." },
        { id: "tr-wea-c", text: "High humidity means sunny, clear skies for miles." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-wea-a"],
        misconceptions: {
          "tr-wea-b": { thinking: ["98% humidity and a drop to 54°F is cool and damp, not hot and dry.", "98% de humedad y bajada a 54°F es fresco y húmedo, no cálido y seco."] },
          "tr-wea-c": { thinking: ["Visibility fell to 0.3 miles, which is dense fog, not clear skies.", "La visibilidad bajó a 0.3 millas, lo que es niebla densa, no cielo despejado."] },
        },
      },
      coach: {
        noticePrompt: ["Put the three clues together: 54°F, 98% humidity, and 0.3-mile visibility.", "Une las tres pistas: 54°F, 98% de humedad y visibilidad de 0.3 millas."],
        hint: ["Cool, nearly 100% humid air with low visibility signals dense fog.", "Aire fresco, casi 100% húmedo y baja visibilidad indican niebla densa."],
        scaffold: ["Cooler air + 98% humidity + 0.3-mile visibility = dense fog -> ferry crews use foghorns.", "Aire más frío + 98% humedad + 0.3 millas de visibilidad = niebla densa -> bocinas de niebla."],
        workedContrast: ["Contrast: Combining multiple readings prevents misreading a single number.", "Contraste: Combinar varias lecturas evita malinterpretar un solo número."],
      },
    },
    familyCopy: {
      practiced: ["Interpreted a 6-hour weather station table and audio briefing to explain an incoming cold front.", "Interpretó una tabla meteorológica de 6 horas y un audio para explicar un frente frío."],
      revised: ["Added exact storm timing and a second instrument trend to strengthen the spoken alert.", "Agregó la hora exacta de la tormenta y una segunda tendencia de instrumento a la alerta oral."],
      languageMove: ["Using indicates, because, and therefore to synthesize multi-instrument evidence.", "Usar indicates, because y therefore para sintetizar evidencia de varios instrumentos."],
      question: ["Which three weather clues warned that storms would arrive by 4:30 p.m.?", "¿Qué tres pistas meteorológicas advirtieron que llegarían tormentas a las 4:30 p.m.?"],
      offScreen: ["Check tomorrow's local forecast together and notice how wind, clouds, and temperature clues help you plan what to wear.", "Revisen juntos el pronóstico local de mañana y observen cómo el viento, las nubes y la temperatura ayudan a planear qué ropa usar."],
    },
  },

  // ── 5. Engineering Challenge (Reading + Writing · Science · ELD-SC · Explain)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g4-engineering-challenge",
    band: "3-5",
    grades: ["4"],
    experienceMode: "investigation-studio",
    topicTags: ["engineering", "structures", "evidence", "explain"],
    title: ["Engineering Challenge: Span Test", "Reto de ingeniería: Prueba de puente"],
    topicTitle: ["Engineering Challenge", "Reto de ingeniería"],
    tagline: [
      "Analyze three craft-stick model bridge trials, use load-test data to explain why triangles beat squares, and write a lab design brief.",
      "Analiza tres pruebas de puentes de palitos, usa datos de carga para explicar por qué los triángulos superan a los cuadrados y escribe un informe.",
    ],
    curiosityChip: ["Why did adding diagonal braces triple the bridge load?", "¿Por qué agregar refuerzos diagonales triplicó la carga del puente?"],
    audience: ["Fourth-grade engineering teams starting Round 2 builds", "Equipos de ingeniería de cuarto grado empezando la Ronda 2"],
    languageMove: [
      "Explain design performance using quantitative test evidence and causal language",
      "Explicar el desempeño de un diseño usando evidencia cuantitativa y lenguaje causal",
    ],
    keyUse: "Explain",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "writing.explain-evidence",
    priorSkillId: "reading.evidence",
    nextSkillId: "writing.clarity",
    skillRationale: [
      "Select quantitative test results from an engineering table, explain why the geometry worked, and revise for crisp technical clarity.",
      "Selecciona resultados cuantitativos de una tabla de ingeniería, explica por qué funcionó la geometría y revisa para lograr claridad técnica.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Locate Evidence", "Leer: Ubicar evidencia"], href: "reading-room" },
      next: { label: ["Writing Studio: Revise for Clarity", "Estudio de escritura: Revisar claridad"], href: "write" },
    },
    wida: {
      cluster: "4-5",
      standard: "ELD-SC",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SC.4-5.Explain.Interpretive",
      expressiveId: "ELD-SC.4-5.Explain.Expressive",
    },
    components: [
      "source-reader",
      "investigation-visual",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g4-eng-v1",
    stateIds: ["g4-eng-start", "g4-eng-clues", "g4-eng-decide", "g4-eng-board", "g4-eng-brief"],
    scaffoldIds: ["g4-eng-frames", "g4-eng-bank"],
    textAlternative: [
      "Readable engineering test notes, load table, button-based board, and typed design brief.",
      "Notas legibles de pruebas de ingeniería, tabla de carga, tablero con botones e informe escrito.",
    ],
    transferTaskId: "cur-g4-eng-transfer-v1",
    audienceStates: {
      start: ["Build Lab: Teams are comparing 3 model bridge frames.", "Laboratorio: Los equipos comparan 3 marcos de puente."],
      clues: ["Build Lab: Weight-test and failure clues logged.", "Laboratorio: Pistas de peso y falla registradas."],
      decide: ["Build Lab: Winning truss geometry verified.", "Laboratorio: Geometría ganadora verificada."],
      build: ["Build Lab: Design features matched to test results.", "Laboratorio: Rasgos del diseño emparejados con resultados."],
      explain: ["Build Lab: Round 2 design brief ready to revise.", "Laboratorio: Informe para la Ronda 2 listo para revisar."],
    },
    source: {
      kind: "informational-brief",
      sceneArt: "forces",
      heading: ["Engineering Test Log: Craft-Stick Span Models", "Bitácora de ingeniería: Modelos de puente de palitos"],
      intro: [
        "Read the test summary and inspect the load table. Every model spanned the exact same 30-centimeter gap using 24 craft sticks.",
        "Lee el resumen de pruebas y revisa la tabla de carga. Cada modelo cubrió el mismo espacio de 30 centímetros usando 24 palitos.",
      ],
      passages: [
        {
          title: "Round 1 Load Test Summary",
          text: "Model 1 (Flat Beam) sagged in the center and snapped at 400 grams. Model 2 (Square Frame) leaned sideways at the corners and collapsed at 700 grams. Model 3 (Triangle Truss) used diagonal braces to lock every joint into triangles, spreading the downward weight evenly to the supports and holding 1,500 grams before bending.",
        },
      ],
      dataTable: {
        caption: "30-cm Model Span Load Test (24 Sticks Each)",
        headers: ["Model", "Frame Shape", "Max Load Held", "Failure Point"],
        rows: [
          ["Model 1", "Flat beam", "400 g", "Center sagged & snapped"],
          ["Model 2", "Square frame", "700 g", "Corners leaned sideways"],
          ["Model 3", "Triangle truss", "1,500 g", "Held firm; slight bend at 1,500 g"],
        ],
      },
      clues: [
        { id: "g4-en1", label: "Fair constraint", detail: "All three models spanned 30 cm and used the exact same 24 craft sticks.", kind: "control" },
        { id: "g4-en2", label: "Square frame weakness", detail: "Model 2's square corners leaned sideways and collapsed at 700 grams.", kind: "evidence" },
        { id: "g4-en3", label: "Triangle truss strength", detail: "Diagonal braces locked joints into triangles, spreading weight and holding 1,500 grams.", kind: "evidence" },
      ],
    },
    decide: {
      prompt: ["Why did Model 3 hold more than twice as much weight as Model 2 using the same 24 sticks?", "¿Por qué el Modelo 3 sostuvo más del doble de peso que el Modelo 2 usando los mismos 24 palitos?"],
      options: [
        { id: "opt-tri", text: "Diagonal braces formed triangles that locked the joints and spread the downward weight to the supports." },
        { id: "opt-more", text: "Model 3 used twice as many craft sticks as Model 2." },
        { id: "opt-short", text: "Model 3 covered a shorter gap than Model 1 and Model 2." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-tri"],
        misconceptions: {
          "opt-more": { thinking: ["Check the table title: every model used the exact same 24 sticks.", "Revisa el título de la tabla: cada modelo usó exactamente los mismos 24 palitos."] },
          "opt-short": { thinking: ["Every model spanned the exact same 30-centimeter gap.", "Todos los modelos cubrieron el mismo espacio de 30 centímetros."] },
        },
      },
      coach: {
        noticePrompt: ["Look at what happened to the square corners vs. the braced triangles.", "Mira qué pasó con las esquinas cuadradas frente a los triángulos reforzados."],
        hint: ["Squares can lean sideways; diagonal braces lock triangles rigid.", "Los cuadrados se inclinan de lado; los refuerzos diagonales fijan los triángulos."],
        scaffold: ["Diagonal braces -> locked triangles -> weight spread to supports -> held 1,500 g.", "Refuerzos diagonales -> triángulos fijos -> peso repartido a soportes -> sostuvo 1,500 g."],
        workedContrast: ["Contrast: Naming the exact mechanism (spreading weight via triangles) explains engineering data far better than 'it was stronger.'", "Contraste: Nombrar el mecanismo exacto (repartir peso con triángulos) explica los datos mucho mejor que decir «era más fuerte»."],
      },
    },
    build: {
      prompt: ["Match each structural observation to the model it explains.", "Relaciona cada observación estructural con el modelo que explica."],
      slots: [
        { id: "m1", label: ["Model 1 (Flat)", "Modelo 1 (Plano)"] },
        { id: "m2", label: ["Model 2 (Square)", "Modelo 2 (Cuadrado)"] },
        { id: "m3", label: ["Model 3 (Triangle)", "Modelo 3 (Triángulo)"] },
      ],
      items: [
        { id: "g4-enb1", text: "Center sagged and snapped at 400 grams." },
        { id: "g4-enb2", text: "Open corners leaned sideways and collapsed at 700 grams." },
        { id: "g4-enb3", text: "Diagonal braces spread the load evenly and held 1,500 grams." },
      ],
      checkRule: { kind: "slots", accepted: { "g4-enb1": ["m1"], "g4-enb2": ["m2"], "g4-enb3": ["m3"] } },
      coach: {
        noticePrompt: ["Match the failure point and gram number to each model row in the table.", "Empareja el punto de falla y los gramos con cada fila de la tabla."],
        hint: ["400 g = Flat, 700 g = Square, 1,500 g = Triangle.", "400 g = Plano, 700 g = Cuadrado, 1,500 g = Triángulo."],
        scaffold: ["Sagged (400 g) -> Model 1. Leaned sideways (700 g) -> Model 2. Braced triangles (1,500 g) -> Model 3.", "Se hundió (400 g) -> Modelo 1. Se inclinó (700 g) -> Modelo 2. Triángulos (1,500 g) -> Modelo 3."],
        workedContrast: ["Contrast: Connecting each failure mode to its shape helps Round 2 teams avoid weak joints.", "Contraste: Conectar cada tipo de falla con su forma ayuda a los equipos a evitar uniones débiles."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a 3-sentence Round 2 design brief for other engineering teams. Compare Model 3 (1,500 g) to Model 2 (700 g) and explain how diagonal triangle braces prevented collapse.",
        "Escribe un informe de diseño de 3 oraciones para la Ronda 2. Compara el Modelo 3 (1,500 g) con el Modelo 2 (700 g) y explica cómo los refuerzos diagonales triangulares evitaron el colapso.",
      ],
      connectors: ["because", "whereas", "while", "therefore", "as a result"],
      evidenceTerms: ["1,500", "700", "400", "24 sticks", "diagonal", "triangles", "spread", "weight", "leaned sideways"],
      checklist: [
        ["I cited the load results (1,500 g vs. 700 g or 400 g) from the test table.", "Cité los resultados de carga (1,500 g frente a 700 g o 400 g) de la tabla."],
        ["I explained how diagonal braces lock joints and spread downward weight.", "Expliqué cómo los refuerzos diagonales fijan uniones y reparten el peso."],
        ["I used a comparison or causal connector (whereas, while, because, or therefore).", "Usé un conector de comparación o causa (whereas, while, because o therefore)."],
      ],
      scaffolds: {
        frames: [
          "The test data shows Model 3 held ___ grams, whereas Model 2 collapsed at ___ grams because ___.",
          "Diagonal braces locked the joints into triangles. As a result, ___.",
        ],
        framesEs: [
          "Los datos muestran que el Modelo 3 sostuvo ___ gramos, mientras que el Modelo 2 colapsó a los ___ gramos porque ___.",
          "Los refuerzos diagonales fijaron las uniones en triángulos. Como resultado, ___.",
        ],
        wordBank: ["triangle truss", "diagonal braces", "spread weight", "whereas", "as a result", "1,500 grams", "collapsed"],
      },
    },
    revise: {
      prompt: [
        "Review your design brief. Add the fair-test detail (all models used 24 sticks across 30 cm) so teams know shape—not extra materials—made the difference.",
        "Revisa tu informe de diseño. Agrega el detalle de prueba justa (todos usaron 24 palitos en 30 cm) para mostrar que la forma, y no más material, marcó la diferencia.",
      ],
    },
    transfer: {
      id: "cur-g4-eng-transfer-v1",
      title: ["New Test Check: Cardboard Bookshelf", "Nueva prueba: Estante de cartón"],
      passage:
        "Two cardboard shelves each used 4 sheets of corrugated board. Shelf A had open rectangular sides and wobbled sideways under 3 books. Shelf B added diagonal corner triangles and held 9 books steady.",
      prompt: ["Which engineering explanation best accounts for Shelf B's performance?", "¿Qué explicación de ingeniería justifica mejor el desempeño del Estante B?"],
      options: [
        { id: "tr-en-a", text: "Using the same 4 sheets, Shelf B's diagonal corner triangles stopped sideways wobble and tripled the book load." },
        { id: "tr-en-b", text: "Shelf B held 9 books because it used heavier metal screws." },
        { id: "tr-en-c", text: "Open rectangles are always steadier than triangles." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-en-a"],
        misconceptions: {
          "tr-en-b": { thinking: ["Metal screws were never mentioned; both shelves used 4 cardboard sheets.", "Nunca se mencionaron tornillos metálicos; ambos estantes usaron 4 hojas de cartón."] },
          "tr-en-c": { thinking: ["Shelf A's open rectangles wobbled at 3 books, while Shelf B's triangles held 9.", "Los rectángulos abiertos se tambalearon con 3 libros, mientras los triángulos sostuvieron 9."] },
        },
      },
      coach: {
        noticePrompt: ["Compare the shape change between Shelf A (3 books) and Shelf B (9 books).", "Compara el cambio de forma entre el Estante A (3 libros) y el Estante B (9 libros)."],
        hint: ["Diagonal corner triangles stopped the sideways wobble.", "Los triángulos diagonales en las esquinas detuvieron el tambaleo lateral."],
        scaffold: ["Same 4 sheets + diagonal triangles -> stopped wobble -> held 9 books instead of 3.", "Mismas 4 hojas + triángulos diagonales -> sin tambaleo -> sostuvo 9 libros en vez de 3."],
        workedContrast: ["Contrast: Citing both the controlled material (4 sheets) and the shape change proves why the design improved.", "Contraste: Citar tanto el material controlado (4 hojas) como el cambio de forma demuestra por qué mejoró el diseño."],
      },
    },
    familyCopy: {
      practiced: ["Used quantitative load-test data to explain why triangle trusses outperform square frames.", "Usó datos cuantitativos de prueba de carga para explicar por qué los triángulos superan a los cuadrados."],
      revised: ["Added the controlled-material fact (24 sticks) to make the engineering explanation airtight.", "Agregó el dato de material controlado (24 palitos) para hacer más sólida la explicación."],
      languageMove: ["Using whereas, because, and as a result to explain quantitative engineering evidence.", "Usar whereas, because y as a result para explicar evidencia cuantitativa de ingeniería."],
      question: ["Why did squares collapse at 700 grams while triangles held 1,500 grams with the same sticks?", "¿Por qué los cuadrados colapsaron a los 700 gramos mientras los triángulos sostuvieron 1,500 con los mismos palitos?"],
      offScreen: ["Look at a real bridge, roof beam, or folding chair together and spot where engineers placed triangles to stop wobbling.", "Observen juntos un puente real, una viga o una silla plegable y busquen dónde pusieron triángulos los ingenieros para evitar tambaleo."],
    },
  },

  // ── 6. Renewable Resources (Reading + Speaking · Science · ELD-SC · Argue)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g4-renewable-resources",
    band: "3-5",
    grades: ["4"],
    experienceMode: "investigation-studio",
    topicTags: ["science", "energy", "renewable", "compare", "argue"],
    title: ["Renewable Resources Pitch", "Propuesta de recursos renovables"],
    topicTitle: ["Renewable Resources", "Recursos renovables"],
    tagline: [
      "Compare solar canopy panels and a small rooftop wind turbine using local weather data, then present an evidence-based pitch.",
      "Compara paneles solares y una pequeña turbina eólica usando datos climáticos locales, y presenta una propuesta con evidencia.",
    ],
    curiosityChip: ["Does our sunny, calm schoolyard fit solar panels or wind turbines better?", "¿Nuestro patio soleado y calmo conviene más a paneles solares o a turbinas eólicas?"],
    audience: ["The School District Energy Committee", "El Comité de Energía del Distrito Escolar"],
    languageMove: [
      "Argue for a site-specific energy choice by comparing local data with although and because",
      "Argumentar a favor de una fuente energética comparando datos locales con although y because",
    ],
    keyUse: "Argue",
    domains: ["Reading", "Speaking"],
    primaryMode: "speak",
    skillId: "speaking.evidence",
    priorSkillId: "reading.compare-sources",
    nextSkillId: "speaking.cohesion",
    skillRationale: [
      "Compare two renewable options against real site conditions, back your spoken pitch with numbers, and link ideas smoothly.",
      "Compara dos opciones renovables con las condiciones reales del sitio, respalda tu presentación oral con datos y enlaza ideas con fluidez.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Compare Sources", "Leer: Comparar fuentes"], href: "reading-room" },
      next: { label: ["Speaking Studio: Cohesion", "Estudio oral: Cohesión"], href: "speak" },
    },
    wida: {
      cluster: "4-5",
      standard: "ELD-SC",
      keyLanguageUse: "Argue",
      interpretiveId: "ELD-SC.4-5.Argue.Interpretive",
      expressiveId: "ELD-SC.4-5.Argue.Expressive",
    },
    components: [
      "source-reader",
      "investigation-visual",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g4-ren-v1",
    stateIds: ["g4-ren-start", "g4-ren-clues", "g4-ren-decide", "g4-ren-board", "g4-ren-pitch"],
    scaffoldIds: ["g4-ren-frames", "g4-ren-bank"],
    textAlternative: [
      "Side-by-side renewable fact sheets, site data table, button-based board, and typed pitch option.",
      "Hojas de datos lado a lado, tabla del sitio, tablero con botones y opción escrita.",
    ],
    transferTaskId: "cur-g4-ren-transfer-v1",
    audienceStates: {
      start: ["Energy Committee: Reviewing solar vs. wind for Sunridge School.", "Comité de Energía: Evaluando solar vs. eólica para la escuela Sunridge."],
      clues: ["Energy Committee: Sunlight and wind-speed data logged.", "Comité de Energía: Datos de sol y viento registrados."],
      decide: ["Energy Committee: Best local energy match selected.", "Comité de Energía: Mejor opción energética local elegida."],
      build: ["Energy Committee: Site conditions matched to power sources.", "Comité de Energía: Condiciones del sitio emparejadas con fuentes."],
      explain: ["Energy Committee: Your spoken pitch is ready to refine.", "Comité de Energía: Tu presentación oral está lista para refinar."],
    },
    source: {
      kind: "two-summaries",
      sceneArt: "energy",
      heading: ["Site Report: Sunridge Elementary Renewable Options", "Informe del sitio: Opciones renovables en Sunridge"],
      intro: [
        "Read both renewable energy summaries and check Sunridge School's local climate data table.",
        "Lee ambos resúmenes de energía renovable y revisa la tabla climática local de la escuela Sunridge.",
      ],
      passages: [
        {
          title: "Option A: Parking-Lot Solar Canopy",
          text: "Solar panels convert sunlight directly into electricity with no moving parts and quiet operation. They also shade the school bus lane. Sunridge averages 265 sunny days per year and produces peak power during school hours.",
        },
        {
          title: "Option B: Small Rooftop Wind Turbine",
          text: "Wind turbines spin blades to generate electricity day and night when steady winds blow above 10 mph. However, Sunridge sits in a sheltered valley where average wind speed is only 4 mph.",
        },
      ],
      dataTable: {
        caption: "Sunridge School Site Match",
        headers: ["Energy Option", "What It Needs", "Sunridge Site Data", "Extra Benefit / Limit"],
        rows: [
          ["Solar Canopy", "Open sunlight", "265 sunny days / year", "Quiet; shades bus lane"],
          ["Wind Turbine", "Winds above 10 mph", "4 mph valley average", "Too calm for steady power"],
        ],
      },
      clues: [
        { id: "g4-r1", label: "Sunny valley", detail: "Sunridge averages 265 sunny days per year, peaking right during school hours.", kind: "evidence" },
        { id: "g4-r2", label: "Calm winds", detail: "Wind turbines need 10+ mph winds, but Sunridge's sheltered valley averages only 4 mph.", kind: "tradeoff" },
        { id: "g4-r3", label: "Quiet shade bonus", detail: "Solar panels have no moving parts, run quietly, and shade the bus lane.", kind: "benefit" },
      ],
    },
    decide: {
      prompt: ["Which renewable choice fits Sunridge Elementary's actual site data?", "¿Qué opción renovable encaja con los datos reales de la escuela Sunridge?"],
      options: [
        { id: "opt-solar", text: "The Solar Canopy, because Sunridge gets 265 sunny days per year while its 4 mph winds are too calm for a turbine." },
        { id: "opt-wind", text: "The Wind Turbine, because 4 mph is faster than 10 mph." },
        { id: "opt-both-bad", text: "Neither works because renewable energy cannot power schools." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-solar"],
        misconceptions: {
          "opt-wind": { thinking: ["Check the numbers: 4 mph is well below the 10 mph wind speed a turbine needs.", "Revisa los números: 4 mph está muy por debajo de las 10 mph que necesita una turbina."] },
          "opt-both-bad": { thinking: ["Solar panels fit Sunridge's 265 sunny days very well and generate power right during school hours.", "Los paneles solares encajan muy bien con los 265 días soleados de Sunridge."] },
        },
      },
      coach: {
        noticePrompt: ["Compare what each option NEEDS with what Sunridge actually HAS in the table.", "Compara lo que NECESITA cada opción con lo que realmente TIENE Sunridge en la tabla."],
        hint: ["265 sunny days matches solar; 4 mph vs. 10 mph does not match wind.", "265 días soleados encaja con solar; 4 mph vs. 10 mph no encaja con eólica."],
        scaffold: ["Solar needs sun -> Sunridge has 265 sunny days. Wind needs 10+ mph -> Sunridge has only 4 mph.", "Solar necesita sol -> 265 días soleados. Eólica necesita 10+ mph -> solo 4 mph."],
        workedContrast: ["Contrast: Both solar and wind are clean renewables, yet local geography decides which one works at a specific school.", "Contraste: Tanto solar como eólica son limpias, pero la geografía local decide cuál funciona en una escuela específica."],
      },
    },
    build: {
      prompt: ["Sort each site clue into Supports Solar Canopy or Limits Wind Turbine.", "Clasifica cada pista en Apoya el techo solar o Limita la turbina eólica."],
      slots: [
        { id: "solar", label: ["Supports Solar Canopy", "Apoya techo solar"] },
        { id: "wind-limit", label: ["Limits Wind Turbine", "Limita turbina eólica"] },
      ],
      items: [
        { id: "g4-rb1", text: "Sunridge averages 265 sunny days per year during school hours." },
        { id: "g4-rb2", text: "Panels operate quietly and shade the school bus lane." },
        { id: "g4-rb3", text: "Sheltered valley winds average only 4 mph, below the 10 mph threshold." },
      ],
      checkRule: { kind: "slots", accepted: { "g4-rb1": ["solar"], "g4-rb2": ["solar"], "g4-rb3": ["wind-limit"] } },
      coach: {
        noticePrompt: ["Which card explains why wind power falls short at Sunridge?", "¿Qué tarjeta explica por qué la energía eólica se queda corta en Sunridge?"],
        hint: ["4 mph average wind in a sheltered valley limits the wind turbine.", "Viento promedio de 4 mph en un valle protegido limita la turbina eólica."],
        scaffold: ["265 sunny days + quiet shade = Supports Solar. 4 mph vs. 10 mph = Limits Wind.", "265 días soleados + sombra silenciosa = Apoya Solar. 4 mph vs. 10 mph = Limita Eólica."],
        workedContrast: ["Contrast: Explaining why you rejected wind (4 mph vs. 10 mph) makes your solar pitch far stronger.", "Contraste: Explicar por qué descartaste la eólica (4 mph vs. 10 mph) fortalece mucho tu propuesta solar."],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Present a short spoken pitch to the District Energy Committee. Recommend the Solar Canopy, cite both Sunridge's sunny days and calm wind speed, and note one benefit of wind power fairly.",
        "Presenta una propuesta oral breve al Comité de Energía. Recomienda el techo solar, cita los días soleados y el viento calmo de Sunridge y reconoce con justicia una ventaja eólica.",
      ],
      connectors: ["although", "however", "because", "therefore", "while"],
      evidenceTerms: ["265", "sunny days", "4 mph", "10 mph", "solar canopy", "wind turbine", "quiet", "shade"],
      checklist: [
        ["I clearly recommended the Solar Canopy for Sunridge Elementary.", "Recomendé claramente el techo solar para la escuela Sunridge."],
        ["I cited both site measurements (265 sunny days and 4 mph vs. 10 mph).", "Cité ambas mediciones del sitio (265 días soleados y 4 mph frente a 10 mph)."],
        ["I used although or however to compare both renewable options fairly.", "Usé although o however para comparar ambas opciones con justicia."],
      ],
      scaffolds: {
        frames: [
          "Although wind turbines can run day and night in breezy areas, our site data shows Sunridge should choose ___ because ___.",
          "Our valley averages only ___ mph wind, whereas we receive ___ sunny days per year. Therefore, ___.",
        ],
        framesEs: [
          "Aunque las turbinas eólicas pueden funcionar día y noche en zonas ventosas, nuestros datos muestran que Sunridge debe elegir ___ porque ___.",
          "Nuestro valle promedia solo ___ mph de viento, mientras recibimos ___ días soleados al año. Por lo tanto, ___.",
        ],
        wordBank: ["renewable", "although", "whereas", "265 sunny days", "4 mph", "10 mph", "therefore"],
      },
    },
    revise: {
      prompt: [
        "Review your pitch. Add the bonus benefit of the Solar Canopy (quiet operation and bus-lane shade) to seal your recommendation.",
        "Revisa tu propuesta. Agrega el beneficio adicional del techo solar (operación silenciosa y sombra en la zona de autobuses).",
      ],
    },
    transfer: {
      id: "cur-g4-ren-transfer-v1",
      title: ["New Site Check: Windy Island Lighthouse", "Nuevo sitio: Faro en isla ventosa"],
      passage:
        "North Rock Island is foggy 220 days a year, limiting sunlight, yet steady ocean winds blow at 19 mph day and night.",
      prompt: ["Which renewable recommendation best fits North Rock Island?", "¿Qué recomendación renovable encaja mejor con la Isla North Rock?"],
      options: [
        { id: "tr-ren-a", text: "A wind turbine fits best because steady 19 mph winds blow day and night while 220 foggy days limit solar panels." },
        { id: "tr-ren-b", text: "Solar panels fit best because fog boosts sunlight." },
        { id: "tr-ren-c", text: "Neither works because 19 mph is too slow for wind." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-ren-a"],
        misconceptions: {
          "tr-ren-b": { thinking: ["220 foggy days block sunlight, reducing solar output.", "220 días de niebla bloquean la luz solar y reducen la producción solar."] },
          "tr-ren-c": { thinking: ["19 mph is well above the 10 mph needed for a wind turbine.", "19 mph está muy por encima de las 10 mph que necesita una turbina."] },
        },
      },
      coach: {
        noticePrompt: ["Notice how this site is the opposite of Sunridge: foggy skies, strong 19 mph wind.", "Nota cómo este sitio es lo opuesto a Sunridge: cielo con niebla y viento fuerte de 19 mph."],
        hint: ["Match the strong 19 mph wind to the right renewable source.", "Empareja el viento fuerte de 19 mph con la fuente renovable correcta."],
        scaffold: ["220 foggy days (weak solar) + 19 mph steady wind (strong wind) -> Wind turbine.", "220 días de niebla (poco sol) + viento constante de 19 mph -> Turbina eólica."],
        workedContrast: ["Contrast: The best renewable choice always depends on matching the technology to local climate evidence.", "Contraste: La mejor opción renovable siempre depende de ajustar la tecnología a la evidencia climática local."],
      },
    },
    familyCopy: {
      practiced: ["Compared solar and wind energy options against local school climate data in a spoken pitch.", "Comparó opciones de energía solar y eólica con datos climáticos locales en una presentación oral."],
      revised: ["Added practical co-benefits (quiet operation and shade) alongside exact wind and sun numbers.", "Agregó beneficios prácticos (silencio y sombra) junto con cifras exactas de viento y sol."],
      languageMove: ["Using although, whereas, and therefore to argue for a data-matched solution.", "Usar although, whereas y therefore para defender una solución ajustada a los datos."],
      question: ["Why was wind power a weak match for Sunridge but a great match for North Rock Island?", "¿Por qué la energía eólica no convenía en Sunridge pero sí en la Isla North Rock?"],
      offScreen: ["Look around your own town—is it mostly sunny, windy, or near flowing water? Talk about which renewable source would fit best.", "Observen su propia ciudad: ¿es más soleada, ventosa o cercana a ríos? Hablen sobre qué fuente renovable encajaría mejor."],
    },
  },

  // ── 7. Cultural Traditions (Listening + Writing · Language Arts · ELD-LA · Inform)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g4-cultural-traditions",
    band: "3-5",
    grades: ["4"],
    experienceMode: "investigation-studio",
    topicTags: ["language-arts", "culture", "traditions", "compare", "inform"],
    title: ["Cultural Traditions Story Desk", "Mesa de historias: Tradiciones culturales"],
    topicTitle: ["Cultural Traditions", "Tradiciones culturales"],
    tagline: [
      "Listen to two fourth graders describe their families' autumn light traditions, compare shared themes and unique details, and write an exhibit panel.",
      "Escucha a dos estudiantes describir las tradiciones familiares de luz en otoño, compara temas compartidos y detalles únicos y escribe un panel.",
    ],
    curiosityChip: ["How do two different lantern celebrations share a similar meaning?", "¿Cómo comparten un significado similar dos celebraciones distintas de linternas?"],
    audience: ["Families visiting the School Heritage Night showcase", "Familias que visitan la Noche de Herencia Cultural"],
    languageMove: [
      "Inform readers by comparing two cultural perspectives respectfully with both, similarly, and while",
      "Informar a los lectores comparando dos perspectivas culturales con respeto usando both, similarly y while",
    ],
    keyUse: "Inform",
    domains: ["Listening", "Writing"],
    primaryMode: "write",
    skillId: "listening.comparisons",
    priorSkillId: "listening.main-idea",
    nextSkillId: "writing.organization",
    skillRationale: [
      "Catch key cultural details while listening to two student voices, organize shared themes and unique traditions, and write a respectful comparison.",
      "Capta detalles culturales clave al escuchar dos voces estudiantiles, organiza temas compartidos y tradiciones únicas y escribe una comparación respetuosa.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Main Idea", "Escuchar: Idea principal"], href: "Listening" },
      next: { label: ["Writing Studio: Organize Information", "Estudio de escritura: Organizar información"], href: "write" },
    },
    wida: {
      cluster: "4-5",
      standard: "ELD-LA",
      keyLanguageUse: "Inform",
      interpretiveId: "ELD-LA.4-5.Inform.Interpretive",
      expressiveId: "ELD-LA.4-5.Inform.Expressive",
    },
    components: [
      "source-listener",
      "investigation-visual",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g4-cul-v1",
    stateIds: ["g4-cul-start", "g4-cul-clues", "g4-cul-decide", "g4-cul-board", "g4-cul-panel"],
    scaffoldIds: ["g4-cul-transcript", "g4-cul-frames", "g4-cul-bank"],
    textAlternative: [
      "Full readable audio interview transcript, button-based comparison board, and typed panel editor.",
      "Transcripción completa de las entrevistas, tablero comparativo con botones y editor escrito.",
    ],
    transferTaskId: "cur-g4-cul-transfer-v1",
    audienceStates: {
      start: ["Heritage Night: Two student interviews ready to compare.", "Noche de Herencia: Dos entrevistas estudiantiles listas para comparar."],
      clues: ["Heritage Night: Shared themes and unique details noted.", "Noche de Herencia: Temas compartidos y detalles únicos anotados."],
      decide: ["Heritage Night: Accurate comparison thesis selected.", "Noche de Herencia: Idea comparativa precisa elegida."],
      build: ["Heritage Night: Traditions sorted cleanly by shared vs. unique.", "Noche de Herencia: Tradiciones ordenadas en compartidas vs. únicas."],
      explain: ["Heritage Night: Exhibit panel draft ready to polish.", "Noche de Herencia: Borrador del panel listo para pulir."],
    },
    source: {
      kind: "audio-notes",
      sceneArt: "artifact",
      heading: ["Student Interviews: Autumn Lights Around the World", "Entrevistas estudiantiles: Luces de otoño en el mundo"],
      intro: [
        "Listen to Mei and Ananya share their family celebrations, then inspect at least two clues to compare both traditions.",
        "Escucha a Mei y Ananya compartir sus celebraciones familiares e inspecciona al menos dos pistas para comparar ambas tradiciones.",
      ],
      audioScript:
        "Mei: Every autumn for the Mid-Autumn Festival, my family gathers on our porch to admire the full moon, share sweet lotus-paste mooncakes, and hang painted paper lanterns for family unity and gratitude. Ananya: Every autumn for Diwali, my family paints small clay lamps called diyas, lights them along our front steps to welcome warmth and good wishes, and shares cardamom sweets with our neighbors.",
      clues: [
        { id: "g4-c1", label: "Shared light & sweets", detail: "Both families celebrate in autumn by lighting lanterns or lamps and sharing sweet treats with loved ones.", kind: "shared" },
        { id: "g4-c2", label: "Mei's tradition", detail: "For the Mid-Autumn Festival, Mei's family admires the full moon, shares mooncakes, and hangs paper lanterns.", kind: "unique" },
        { id: "g4-c3", label: "Ananya's tradition", detail: "For Diwali, Ananya's family paints clay diyas for the front steps and shares cardamom sweets with neighbors.", kind: "unique" },
      ],
    },
    decide: {
      prompt: ["Which comparison statement accurately honors BOTH Mei's and Ananya's family traditions?", "¿Qué comparación honra con precisión TANTO la tradición de Mei COMO la de Ananya?"],
      options: [
        { id: "opt-both", text: "Both families celebrate autumn with light and sweets, while Mei hangs paper lanterns for the full moon and Ananya lights clay diyas on her steps." },
        { id: "opt-same", text: "Mid-Autumn Festival and Diwali are the exact same holiday with identical foods." },
        { id: "opt-one", text: "Only Diwali uses light as a symbol of warmth and good wishes." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-both"],
        misconceptions: {
          "opt-same": { thinking: ["Each celebration has its own name, symbols, and foods (mooncakes vs. cardamom sweets).", "Cada celebración tiene su propio nombre, símbolos y comidas (pasteles de luna vs. dulces de cardamomo)."] },
          "opt-one": { thinking: ["Mei's family also uses painted paper lanterns for family unity and gratitude.", "La familia de Mei también usa linternas de papel pintadas para la unidad familiar y gratitud."] },
        },
      },
      coach: {
        noticePrompt: ["What do BOTH celebrations share, and what specific details make each one unique?", "¿Qué comparten AMBAS celebraciones y qué detalles específicos hacen única a cada una?"],
        hint: ["Shared: autumn, lights, sweet foods, community. Unique: mooncakes/paper lanterns vs. diyas/cardamom sweets.", "Compartido: otoño, luces, dulces, comunidad. Único: pasteles de luna/linternas vs. diyas/dulces de cardamomo."],
        scaffold: ["Both celebrate autumn with light and sweets, while each uses distinct lamps and treats.", "Ambas celebran el otoño con luz y dulces, pero cada una usa lámparas y postres propios."],
        workedContrast: ["Contrast: Naming both the shared theme and each family's specific words (mooncakes, diyas) shows accurate respect.", "Contraste: Nombrar tanto el tema compartido como las palabras propias de cada familia muestra respeto y precisión."],
      },
    },
    build: {
      prompt: ["Sort each interview detail into Both Traditions, Mid-Autumn Festival (Mei), or Diwali (Ananya).", "Clasifica cada detalle en Ambas tradiciones, Festival de Medio Otoño (Mei) o Diwali (Ananya)."],
      slots: [
        { id: "both", label: ["Both Traditions", "Ambas tradiciones"] },
        { id: "mei", label: ["Mid-Autumn (Mei)", "Medio Otoño (Mei)"] },
        { id: "ananya", label: ["Diwali (Ananya)", "Diwali (Ananya)"] },
      ],
      items: [
        { id: "g4-cb1", text: "Celebrated in autumn with glowing lights and shared sweet treats." },
        { id: "g4-cb2", text: "Admiring the full moon, hanging paper lanterns, and sharing mooncakes." },
        { id: "g4-cb3", text: "Painting clay diyas for the front steps and sharing cardamom sweets." },
      ],
      checkRule: { kind: "slots", accepted: { "g4-cb1": ["both"], "g4-cb2": ["mei"], "g4-cb3": ["ananya"] } },
      coach: {
        noticePrompt: ["Which card describes what Mei and Ananya have in common?", "¿Qué tarjeta describe lo que Mei y Ananya tienen en común?"],
        hint: ["Autumn + glowing lights + sweet treats appears in both interviews.", "Otoño + luces + dulces aparece en ambas entrevistas."],
        scaffold: ["Autumn lights & sweets = Both. Mooncakes & paper lanterns = Mei. Clay diyas & cardamom sweets = Ananya.", "Luces y dulces de otoño = Ambas. Pasteles de luna y linternas = Mei. Diyas y cardamomo = Ananya."],
        workedContrast: ["Contrast: Keeping each celebration's exact terms in its own column avoids blending distinct cultures.", "Contraste: Mantener los términos exactos de cada celebración en su columna evita mezclar culturas distintas."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a 3-sentence Heritage Night exhibit panel comparing the Mid-Autumn Festival and Diwali. Explain one shared theme and one unique detail from each family.",
        "Escribe un panel de 3 oraciones para la Noche de Herencia comparando el Festival de Medio Otoño y Diwali. Explica un tema compartido y un detalle único de cada familia.",
      ],
      connectors: ["both", "similarly", "while", "however", "whereas"],
      evidenceTerms: ["autumn", "lights", "sweets", "Mid-Autumn", "mooncakes", "paper lanterns", "Diwali", "diyas", "cardamom"],
      checklist: [
        ["I explained one shared theme (autumn, lights, or sharing sweets).", "Expliqué un tema compartido (otoño, luces o compartir dulces)."],
        ["I named specific details from Mei's Mid-Autumn Festival (mooncakes or paper lanterns).", "Nombré detalles específicos del Festival de Medio Otoño de Mei."],
        ["I named specific details from Ananya's Diwali (clay diyas or cardamom sweets) using while or whereas.", "Nombré detalles específicos del Diwali de Ananya usando while o whereas."],
      ],
      scaffolds: {
        frames: [
          "Both the Mid-Autumn Festival and Diwali celebrate autumn with ___, but they differ in ___.",
          "Mei's family honors family unity by ___, whereas Ananya's family welcomes warmth by ___.",
        ],
        framesEs: [
          "Tanto el Festival de Medio Otoño como Diwali celebran el otoño con ___, pero se diferencian en ___.",
          "La familia de Mei honra la unidad familiar al ___, mientras que la de Ananya da la bienvenida a la calidez al ___.",
        ],
        wordBank: ["both", "similarly", "whereas", "paper lanterns", "mooncakes", "clay diyas", "gratitude", "neighbors"],
      },
    },
    revise: {
      prompt: [
        "Reread your exhibit panel. Check that both families' exact tradition words (mooncakes, paper lanterns, diyas) are spelled accurately and compared smoothly.",
        "Relee tu panel de exhibición. Verifica que las palabras propias de ambas tradiciones (mooncakes, paper lanterns, diyas) estén bien escritas y comparadas con fluidez.",
      ],
    },
    transfer: {
      id: "cur-g4-cul-transfer-v1",
      title: ["New Comparison: Bread-Baking Traditions", "Nueva comparación: Tradiciones de hornear pan"],
      passage:
        "On Friday evenings, Mateo's grandfather braids sweet challah bread to share around the family table. Every November, Sofia's aunt shapes round pan de muerto topped with sugar to honor loved ones.",
      prompt: ["Which sentence best compares both family bread traditions?", "¿Qué oración compara mejor ambas tradiciones familiares de pan?"],
      options: [
        { id: "tr-cul-a", text: "Both families bake special shaped breads to gather and honor loved ones, while Mateo's family braids challah on Fridays and Sofia's shapes pan de muerto in November." },
        { id: "tr-cul-b", text: "Both families bake the exact same bread every November." },
        { id: "tr-cul-c", text: "Only Mateo's family shares bread with loved ones." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-cul-a"],
        misconceptions: {
          "tr-cul-b": { thinking: ["Challah is braided on Friday evenings, while pan de muerto is baked in November.", "La jalá se trenza los viernes, mientras que el pan de muerto se hornea en noviembre."] },
          "tr-cul-c": { thinking: ["Both families use special bread to gather and honor loved ones.", "Ambas familias usan pan especial para reunirse y honrar a sus seres queridos."] },
        },
      },
      coach: {
        noticePrompt: ["Name one shared purpose and one specific difference (shape, name, or timing).", "Nombra un propósito compartido y una diferencia específica (forma, nombre o momento)."],
        hint: ["Shared: special shaped bread for family/loved ones. Different: braided challah on Fridays vs. round pan de muerto in November.", "Compartido: pan especial para la familia. Diferente: jalá trenzada los viernes vs. pan de muerto en noviembre."],
        scaffold: ["Both bake meaningful breads; each has its own name, shape, and season.", "Ambas hornean panes significativos; cada uno tiene su nombre, forma y momento."],
        workedContrast: ["Contrast: Naming exact cultural terms keeps both traditions vivid and accurate.", "Contraste: Nombrar los términos culturales exactos mantiene ambas tradiciones vivas y precisas."],
      },
    },
    familyCopy: {
      practiced: ["Compared two autumn light traditions from student interviews and wrote a Heritage Night panel.", "Comparó dos tradiciones otoñales de luz a partir de entrevistas y escribió un panel cultural."],
      revised: ["Checked exact cultural terms and smoothed comparison connectors (both, whereas, while).", "Verificó términos culturales exactos y afinó conectores de comparación (both, whereas, while)."],
      languageMove: ["Comparing two perspectives respectfully with both, similarly, and whereas.", "Comparar dos perspectivas con respeto usando both, similarly y whereas."],
      question: ["What did the Mid-Autumn Festival and Diwali share, and what made each one special?", "¿Qué compartían el Festival de Medio Otoño y Diwali, y qué hacía especial a cada uno?"],
      offScreen: ["Talk about one food, song, or light tradition your family enjoys and what it means to your household.", "Hablen sobre una tradición de comida, canción o luz que disfrute su familia y qué significa para ustedes."],
    },
  },

  // ── 8. Data Detectives (Reading + Writing · Math · ELD-MA · Explain)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g4-data-detectives",
    band: "3-5",
    grades: ["4"],
    experienceMode: "investigation-studio",
    topicTags: ["math", "data", "graphs", "evidence", "explain"],
    title: ["Data Detectives: Cafeteria Chart", "Detectives de datos: Gráfica de la cafetería"],
    topicTitle: ["Data Detectives", "Detectives de datos"],
    tagline: [
      "Interpret a 4-week cafeteria food-waste data table, verify exact math differences, and explain what the trend proves.",
      "Interpreta una tabla de desperdicio de comida de 4 semanas, verifica diferencias matemáticas exactas y explica qué demuestra la tendencia.",
    ],
    curiosityChip: ["Did moving recess before lunch really cut cafeteria waste?", "¿Pasar el recreo antes del almuerzo redujo de verdad el desperdicio?"],
    audience: ["The Principal and Cafeteria Advisory Team", "La directora y el Equipo Asesor de la Cafetería"],
    languageMove: [
      "Interpret numerical data trends and explain mathematical conclusions with exact comparisons",
      "Interpretar tendencias numéricas y explicar conclusiones matemáticas con comparaciones exactas",
    ],
    keyUse: "Explain",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "writing.explain-evidence",
    priorSkillId: "reading.evidence",
    nextSkillId: "writing.vocabulary",
    skillRationale: [
      "Read exact values from a math data table, compute the difference across weeks, and explain the conclusion in clear mathematical language.",
      "Lee valores exactos de una tabla de datos, calcula la diferencia entre semanas y explica la conclusión en lenguaje matemático claro.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Locate Evidence", "Leer: Ubicar evidencia"], href: "reading-room" },
      next: { label: ["Writing Studio: Academic Vocabulary", "Estudio de escritura: Vocabulario académico"], href: "write" },
    },
    wida: {
      cluster: "4-5",
      standard: "ELD-MA",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-MA.4-5.Explain.Interpretive",
      expressiveId: "ELD-MA.4-5.Explain.Expressive",
    },
    components: [
      "source-reader",
      "investigation-visual",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g4-dat-v1",
    stateIds: ["g4-dat-start", "g4-dat-clues", "g4-dat-decide", "g4-dat-board", "g4-dat-report"],
    scaffoldIds: ["g4-dat-frames", "g4-dat-bank"],
    textAlternative: [
      "Readable study summary, 4-week pound table, button-based math board, and typed data report.",
      "Resumen legible del estudio, tabla de libras de 4 semanas, tablero con botones e informe escrito.",
    ],
    transferTaskId: "cur-g4-dat-transfer-v1",
    audienceStates: {
      start: ["Advisory Team: Reviewing the 4-week lunch-waste study.", "Equipo Asesor: Revisando el estudio de 4 semanas."],
      clues: ["Advisory Team: Before-and-after pound totals verified.", "Equipo Asesor: Totales en libras verificados."],
      decide: ["Advisory Team: Accurate math conclusion selected.", "Equipo Asesor: Conclusión matemática precisa elegida."],
      build: ["Advisory Team: Data facts sorted by schedule phase.", "Equipo Asesor: Datos ordenados por fase de horario."],
      explain: ["Advisory Team: Your data report is ready to revise.", "Equipo Asesor: Tu informe de datos está listo para revisar."],
    },
    source: {
      kind: "informational-brief",
      sceneArt: "math-model",
      heading: ["Cafeteria Study: Lunch-Before-Recess vs. Recess-Before-Lunch", "Estudio de cafetería: Almuerzo antes vs. Recreo antes"],
      intro: [
        "Fourth graders weighed leftover cafeteria food each week for 4 weeks. Read the schedule note and inspect the data table.",
        "Estudiantes de cuarto pesaron las sobras de comida cada semana durante 4 semanas. Lee la nota y revisa la tabla.",
      ],
      passages: [
        {
          title: "Schedule Trial Note",
          text: "During Weeks 1 and 2, students ate lunch first and hurried to get outside for recess. During Weeks 3 and 4, the school flipped the schedule so students played at recess first and then ate lunch calmly. Student lunch counts stayed steady at 320 students per day all four weeks.",
        },
      ],
      dataTable: {
        caption: "Weekly Leftover Food Weight (Pounds)",
        headers: ["Week", "Schedule", "Food Waste (lbs)", "2-Week Total"],
        rows: [
          ["Week 1", "Lunch first", "84 lbs", "—"],
          ["Week 2", "Lunch first", "80 lbs", "164 lbs"],
          ["Week 3", "Recess first", "52 lbs", "—"],
          ["Week 4", "Recess first", "48 lbs", "100 lbs"],
        ],
      },
      clues: [
        { id: "g4-d1", label: "Lunch-first total", detail: "Weeks 1–2 (lunch first) totaled 84 + 80 = 164 pounds of food waste.", kind: "evidence" },
        { id: "g4-d2", label: "Recess-first total", detail: "Weeks 3–4 (recess first) totaled 52 + 48 = 100 pounds — 64 pounds less waste.", kind: "evidence" },
        { id: "g4-d3", label: "Steady lunch count", detail: "About 320 students ate lunch each day during all four weeks.", kind: "control" },
      ],
    },
    decide: {
      prompt: ["Which mathematical conclusion is accurately proved by the 4-week data table?", "¿Qué conclusión matemática queda demostrada con precisión por la tabla de 4 semanas?"],
      options: [
        { id: "opt-drop", text: "Switching to recess before lunch reduced 2-week food waste by 64 pounds (from 164 lbs down to 100 lbs)." },
        { id: "opt-more", text: "Food waste increased after the school switched to recess before lunch." },
        { id: "opt-zero", text: "Recess before lunch eliminated 100% of all cafeteria food waste." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-drop"],
        misconceptions: {
          "opt-more": { thinking: ["Compare 164 lbs (Weeks 1–2) to 100 lbs (Weeks 3–4): waste dropped sharply, it did not increase.", "Compara 164 lbs (Semanas 1–2) con 100 lbs (Semanas 3–4): el desperdicio bajó, no subió."] },
          "opt-zero": { thinking: ["Weeks 3–4 still had 100 pounds of leftovers, so waste was reduced—not eliminated to zero.", "Las Semanas 3–4 todavía tuvieron 100 libras, así que se redujo, no llegó a cero."] },
        },
      },
      coach: {
        noticePrompt: ["Subtract the Weeks 3–4 total (100 lbs) from the Weeks 1–2 total (164 lbs).", "Resta el total de las Semanas 3–4 (100 lbs) del total de las Semanas 1–2 (164 lbs)."],
        hint: ["164 − 100 = 64 pounds less food waste.", "164 − 100 = 64 libras menos de desperdicio."],
        scaffold: ["Weeks 1–2 = 164 lbs. Weeks 3–4 = 100 lbs. Difference = 64 fewer pounds with the same 320 students.", "Semanas 1–2 = 164 lbs. Semanas 3–4 = 100 lbs. Diferencia = 64 libras menos con los mismos 320 estudiantes."],
        workedContrast: ["Contrast: Saying 'eliminated all waste' overstates the data; saying 'dropped by 64 pounds' is exact.", "Contraste: Decir «eliminó todo el desperdicio» exagera los datos; decir «bajó en 64 libras» es exacto."],
      },
    },
    build: {
      prompt: ["Sort each data card into Before Change (Weeks 1–2), After Change (Weeks 3–4), or Fair-Test Control.", "Clasifica cada tarjeta en Antes del cambio (Semanas 1–2), Después del cambio (Semanas 3–4) o Control de prueba justa."],
      slots: [
        { id: "before", label: ["Before (Weeks 1–2)", "Antes (Semanas 1–2)"] },
        { id: "after", label: ["After (Weeks 3–4)", "Después (Semanas 3–4)"] },
        { id: "control", label: ["Fair-Test Control", "Control justo"] },
      ],
      items: [
        { id: "g4-db1", text: "Lunch first produced 84 lbs + 80 lbs = 164 pounds of leftovers." },
        { id: "g4-db2", text: "Recess first produced 52 lbs + 48 lbs = 100 pounds (64 lbs less)." },
        { id: "g4-db3", text: "320 students ate lunch each day during all four weeks." },
      ],
      checkRule: { kind: "slots", accepted: { "g4-db1": ["before"], "g4-db2": ["after"], "g4-db3": ["control"] } },
      coach: {
        noticePrompt: ["Which fact stayed the same across all four weeks so the comparison was fair?", "¿Qué dato se mantuvo igual las cuatro semanas para que la comparación fuera justa?"],
        hint: ["320 students per day stayed constant across both schedules.", "320 estudiantes por día se mantuvo constante en ambos horarios."],
        scaffold: ["164 lbs = Before. 100 lbs = After. 320 students/day = Fair-Test Control.", "164 lbs = Antes. 100 lbs = Después. 320 estudiantes/día = Control justo."],
        workedContrast: ["Contrast: Without noting that student count stayed steady at 320, someone might guess fewer kids ate lunch.", "Contraste: Sin notar que el número de estudiantes siguió en 320, alguien podría pensar que comieron menos niños."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a 3-sentence math report for the Principal explaining what the 4-week table proves. Include both 2-week totals, the 64-pound difference, and why the steady count of 320 students matters.",
        "Escribe un informe matemático de 3 oraciones para la directora explicando qué demuestra la tabla de 4 semanas. Incluye ambos totales, la diferencia de 64 libras y por qué importa el conteo estable de 320 estudiantes.",
      ],
      connectors: ["because", "whereas", "therefore", "as a result", "although"],
      evidenceTerms: ["164", "100", "64", "pounds", "320", "recess", "dropped", "reduced"],
      checklist: [
        ["I cited both 2-week totals (164 lbs and 100 lbs).", "Cité ambos totales de 2 semanas (164 lbs y 100 lbs)."],
        ["I stated the exact difference (64 fewer pounds of waste).", "Indiqué la diferencia exacta (64 libras menos de desperdicio)."],
        ["I explained why the steady 320-student count makes the conclusion trustworthy.", "Expliqué por qué el conteo estable de 320 estudiantes hace confiable la conclusión."],
      ],
      scaffolds: {
        frames: [
          "The data table shows food waste dropped from ___ pounds to ___ pounds—a difference of ___ pounds—after the school moved recess before lunch.",
          "Because the lunch count stayed steady at ___ students per day, the evidence suggests ___.",
        ],
        framesEs: [
          "La tabla de datos muestra que el desperdicio bajó de ___ libras a ___ libras—una diferencia de ___ libras—al poner el recreo antes del almuerzo.",
          "Como el conteo se mantuvo estable en ___ estudiantes al día, la evidencia sugiere ___.",
        ],
        wordBank: ["data table", "difference", "64 pounds", "reduced", "steady", "therefore", "conclusion"],
      },
    },
    revise: {
      prompt: [
        "Reread your math report. Check that you avoided exaggerating (do not say 'zero waste') and used exact math words like difference, total, or reduced.",
        "Relee tu informe matemático. Verifica que evitaste exagerar (no digas «cero desperdicio») y usaste palabras matemáticas precisas como difference, total o reduced.",
      ],
    },
    transfer: {
      id: "cur-g4-dat-transfer-v1",
      title: ["New Data Check: Library Checkout Graph", "Nuevos datos: Gráfica de préstamos"],
      passage:
        "Before adding comic books, the school library checked out 210 books in September and 215 in October (425 total). After adding a graphic-novel shelf, checkouts rose to 275 in November and 290 in December (565 total), with enrollment unchanged.",
      prompt: ["Which mathematical statement accurately summarizes the checkout data?", "¿Qué enunciado matemático resume con precisión los datos de préstamos?"],
      options: [
        { id: "tr-dat-a", text: "With enrollment unchanged, 2-month book checkouts increased by 140 books (from 425 to 565) after adding graphic novels." },
        { id: "tr-dat-b", text: "Checkouts doubled from 425 to 850 after adding graphic novels." },
        { id: "tr-dat-c", text: "Checkouts rose only because 200 new students joined the school." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-dat-a"],
        misconceptions: {
          "tr-dat-b": { thinking: ["Check the subtraction: 565 − 425 = 140 more books, not 850.", "Revisa la resta: 565 − 425 = 140 libros más, no 850."] },
          "tr-dat-c": { thinking: ["The passage explicitly states enrollment was unchanged.", "El texto indica explícitamente que la matrícula no cambió."] },
        },
      },
      coach: {
        noticePrompt: ["Subtract 425 from 565 and check whether student enrollment changed.", "Resta 425 de 565 y verifica si cambió la matrícula escolar."],
        hint: ["565 − 425 = 140 more checkouts with the same enrollment.", "565 − 425 = 140 préstamos más con la misma matrícula."],
        scaffold: ["Before = 425. After = 565. Increase = 140 books, enrollment unchanged.", "Antes = 425. Después = 565. Aumento = 140 libros, matrícula igual."],
        workedContrast: ["Contrast: Calculating the exact difference (140) prevents inaccurate guesses like 'doubled.'", "Contraste: Calcular la diferencia exacta (140) evita suposiciones inexactas como «se duplicó»."],
      },
    },
    familyCopy: {
      practiced: ["Interpreted a 4-week cafeteria data table and explained exact mathematical differences.", "Interpretó una tabla de datos de 4 semanas y explicó diferencias matemáticas exactas."],
      revised: ["Checked math precision (total, difference, reduced) and avoided overstating the trend.", "Verificó precisión matemática (total, diferencia, reducción) y evitó exagerar la tendencia."],
      languageMove: ["Using math comparison terms (difference, total, steady) with because and therefore.", "Usar términos matemáticos de comparación (diferencia, total, estable) con because y therefore."],
      question: ["Why did knowing that 320 students ate lunch every day matter for your math conclusion?", "¿Por qué importó saber que 320 estudiantes almorzaron cada día para tu conclusión matemática?"],
      offScreen: ["Track one simple number at home for 4 days (like minutes reading or steps walked) and explain the difference between Days 1–2 and Days 3–4.", "Registren un número simple en casa por 4 días (minutos de lectura o pasos) y expliquen la diferencia entre los días 1–2 y 3–4."],
    },
  },

  // ── 9. River Rescue (Listening + Speaking · Science · ELD-SC · Argue)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g4-river-rescue",
    band: "3-5",
    grades: ["4"],
    experienceMode: "investigation-studio",
    topicTags: ["science", "watershed", "perspectives", "argue"],
    title: ["River Rescue Action Panel", "Panel de acción: Rescate del río"],
    topicTitle: ["River Rescue", "Rescate del río"],
    tagline: [
      "Listen to two watershed volunteers debate trash booms vs. storm-drain filters, weigh the data, and speak to the town panel.",
      "Escucha a dos voluntarios debatir barreras flotantes vs. filtros de desagüe, evalúa los datos y habla ante el panel municipal.",
    ],
    curiosityChip: ["Should the town catch river litter downstream or stop it at street drains?", "¿Debe el pueblo atrapar basura río abajo o detenerla en los desagües callejeros?"],
    audience: ["The Clear Creek Watershed Action Panel", "El Panel de Acción de la Cuenca Clear Creek"],
    languageMove: [
      "Compare two environmental perspectives and defend a combined or prioritized plan aloud",
      "Comparar dos perspectivas ambientales y defender un plan priorizado en voz alta",
    ],
    keyUse: "Argue",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "speaking.reasoning",
    priorSkillId: "listening.comparisons",
    nextSkillId: "speaking.cohesion",
    skillRationale: [
      "Compare two spoken volunteer viewpoints against cleanup data, then deliver a cohesive spoken recommendation to the panel.",
      "Compara dos puntos de vista hablados con datos de limpieza y luego presenta una recomendación oral coherente ante el panel.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Comparisons", "Escuchar: Comparaciones"], href: "Listening" },
      next: { label: ["Speaking Studio: Cohesion", "Estudio oral: Cohesión"], href: "speak" },
    },
    wida: {
      cluster: "4-5",
      standard: "ELD-SC",
      keyLanguageUse: "Argue",
      interpretiveId: "ELD-SC.4-5.Argue.Interpretive",
      expressiveId: "ELD-SC.4-5.Argue.Expressive",
    },
    components: [
      "source-listener",
      "investigation-visual",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g4-riv-v1",
    stateIds: ["g4-riv-start", "g4-riv-clues", "g4-riv-decide", "g4-riv-board", "g4-riv-talk"],
    scaffoldIds: ["g4-riv-transcript", "g4-riv-frames", "g4-riv-bank"],
    textAlternative: [
      "Full readable debate audio script, cleanup comparison table, button-based board, and typed speaking option.",
      "Transcripción completa del debate, tabla comparativa, tablero con botones y opción escrita.",
    ],
    transferTaskId: "cur-g4-riv-transfer-v1",
    audienceStates: {
      start: ["Watershed Panel: Hearing two cleanup perspectives.", "Panel de Cuenca: Escuchando dos perspectivas de limpieza."],
      clues: ["Watershed Panel: Cost and trash-type clues logged.", "Panel de Cuenca: Pistas de costo y tipo de basura registradas."],
      decide: ["Watershed Panel: Strongest prevention choice confirmed.", "Panel de Cuenca: Mejor opción de prevención confirmada."],
      build: ["Watershed Panel: Upstream vs. downstream clues sorted.", "Panel de Cuenca: Pistas río arriba vs. río abajo ordenadas."],
      explain: ["Watershed Panel: Your spoken statement is ready to refine.", "Panel de Cuenca: Tu declaración oral está lista para refinar."],
    },
    source: {
      kind: "audio-notes",
      sceneArt: "water",
      heading: ["Volunteer Audio Debate: Clear Creek Litter Solutions", "Debate en audio: Soluciones contra basura en Clear Creek"],
      intro: [
        "Listen to volunteers Elena and Marcus explain two ways to protect Clear Creek, and inspect the comparison table.",
        "Escucha a los voluntarios Elena y Marcus explicar dos formas de proteger Clear Creek y revisa la tabla comparativa.",
      ],
      audioScript:
        "Elena: I recommend installing mesh baskets inside 20 downtown storm drains. Most creek litter washes off streets during storms. Drain baskets catch bottles, wrappers, and tiny foam bits before they ever hit the water, stopping 75 percent of creek trash. Marcus: I recommend a floating river boom near the park dock. It is cheaper up front and catches floating bottles already in the creek, though sinking trash and tiny foam pieces still slip underneath.",
      dataTable: {
        caption: "Clear Creek Cleanup Options",
        headers: ["Solution", "Where It Works", "Trash Stopped", "Main Limit"],
        rows: [
          ["20 Storm-Drain Baskets", "Street drains (upstream)", "75% (bottles, wrappers, foam)", "Must be emptied after storms"],
          ["Floating River Boom", "Park dock (downstream)", "40% (floating bottles only)", "Misses sinking trash & tiny foam"],
        ],
      },
      clues: [
        { id: "g4-rv1", label: "Upstream prevention", detail: "Storm-drain baskets stop 75% of creek trash—including tiny foam—before it touches the water.", kind: "evidence" },
        { id: "g4-rv2", label: "Boom limit", detail: "The floating boom catches 40% (floating bottles), but sinking trash and tiny foam slip underneath.", kind: "tradeoff" },
        { id: "g4-rv3", label: "Maintenance trade-off", detail: "Storm-drain baskets cost more up front and must be emptied after heavy storms.", kind: "tradeoff" },
      ],
    },
    decide: {
      prompt: ["Which solution better protects Clear Creek wildlife from BOTH floating bottles and tiny foam pieces?", "¿Qué solución protege mejor la fauna de Clear Creek contra TANTO botellas flotantes COMO pequeños trozos de espuma?"],
      options: [
        { id: "opt-drain", text: "Storm-drain baskets, because they stop 75% of trash—including tiny foam—before it reaches the creek." },
        { id: "opt-boom", text: "A floating river boom, because it stops 100% of sinking trash." },
        { id: "opt-wait", text: "Wait for storms to wash all trash out to the ocean." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-drain"],
        misconceptions: {
          "opt-boom": { thinking: ["Marcus noted that sinking trash and tiny foam pieces slip underneath the floating boom.", "Marcus señaló que la basura que se hunde y la espuma pequeña pasan por debajo de la barrera."] },
          "opt-wait": { thinking: ["Washing plastic and foam downstream harms ocean and river wildlife.", "Dejar que el plástico baje al océano daña la fauna del río y del mar."] },
        },
      },
      coach: {
        noticePrompt: ["Compare the 'Trash Stopped' column (75% vs. 40%) and what slips past the boom.", "Compara la columna «Trash Stopped» (75% vs. 40%) y lo que escapa de la barrera."],
        hint: ["Stopping trash at street drains prevents foam and sinking litter from getting into the creek at all.", "Detener la basura en desagües evita que la espuma y basura que se hunde lleguen al arroyo."],
        scaffold: ["Drain baskets = 75% stopped upstream (including foam). River boom = 40% downstream (misses sinking & foam).", "Canastas de desagüe = 75% río arriba (incluye espuma). Barrera = 40% río abajo (pierde espuma)."],
        workedContrast: ["Contrast: Prevention upstream solves the root source, whereas a downstream boom only catches floating items already in the river.", "Contraste: Prevenir río arriba ataca el origen, mientras la barrera solo atrapa lo que ya flota en el río."],
      },
    },
    build: {
      prompt: ["Sort each clue into Storm-Drain Baskets (Elena) or Floating River Boom (Marcus).", "Clasifica cada pista en Canastas de desagüe (Elena) o Barrera flotante (Marcus)."],
      slots: [
        { id: "baskets", label: ["Storm-Drain Baskets", "Canastas de desagüe"] },
        { id: "boom", label: ["Floating River Boom", "Barrera flotante"] },
      ],
      items: [
        { id: "g4-rvb1", text: "Stops 75% of litter—including tiny foam—before it hits the creek." },
        { id: "g4-rvb2", text: "Cheaper up front and catches floating bottles near the park dock." },
        { id: "g4-rvb3", text: "Sinking trash and tiny foam pieces slip underneath." },
      ],
      checkRule: { kind: "slots", accepted: { "g4-rvb1": ["baskets"], "g4-rvb2": ["boom"], "g4-rvb3": ["boom"] } },
      coach: {
        noticePrompt: ["Which two cards describe the floating river boom's strength and limit?", "¿Qué dos tarjetas describen la ventaja y el límite de la barrera flotante?"],
        hint: ["Cheaper up front + misses sinking trash both describe Marcus's river boom.", "Más barata al inicio + pierde basura que se hunde describen la barrera de Marcus."],
        scaffold: ["75% upstream = Baskets. Cheaper up front + misses sinking/foam = Boom.", "75% río arriba = Canastas. Más barata + pierde espuma = Barrera."],
        workedContrast: ["Contrast: Knowing both sides' strengths and limits prepares you for tough panel questions.", "Contraste: Conocer fortalezas y límites de ambos lados te prepara para preguntas del panel."],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Speak to the Clear Creek Watershed Panel. Compare Elena's storm-drain baskets and Marcus's floating boom using although and because, and defend which plan should come first.",
        "Habla ante el Panel de la Cuenca Clear Creek. Compara las canastas de Elena y la barrera de Marcus usando although y because, y defiende qué plan va primero.",
      ],
      connectors: ["although", "however", "because", "therefore", "while"],
      evidenceTerms: ["75%", "40%", "storm drains", "floating boom", "foam", "sinking", "upstream", "emptied"],
      checklist: [
        ["I fairly noted one strength of the floating boom (lower upfront cost or catching bottles).", "Reconocí una ventaja de la barrera flotante (menor costo inicial o atrapar botellas)."],
        ["I defended storm-drain baskets using the 75% vs. 40% comparison.", "Defendí las canastas de desagüe usando la comparación de 75% vs. 40%."],
        ["I explained the wildlife risk of tiny foam or sinking trash using because or therefore.", "Expliqué el riesgo de espuma o basura que se hunde usando because o therefore."],
      ],
      scaffolds: {
        frames: [
          "Although a floating boom costs less up front, I recommend storm-drain baskets first because they stop ___ of trash compared to ___.",
          "Whereas the boom misses ___, drain baskets catch litter before ___.",
        ],
        framesEs: [
          "Aunque una barrera flotante cuesta menos al principio, recomiendo canastas de desagüe primero porque detienen ___ de basura frente a ___.",
          "Mientras la barrera deja pasar ___, las canastas atrapan la basura antes de ___.",
        ],
        wordBank: ["upstream", "although", "whereas", "75 percent", "40 percent", "tiny foam", "therefore"],
      },
    },
    revise: {
      prompt: [
        "Review your panel statement. Mention one honest trade-off of your choice (crews must empty the baskets after storms) so the panel sees you thought it through.",
        "Revisa tu declaración. Menciona un límite honesto de tu opción (las cuadrillas deben vaciar las canastas tras tormentas) para mostrar análisis completo.",
      ],
    },
    transfer: {
      id: "cur-g4-riv-transfer-v1",
      title: ["New Panel Check: Muddy Trail Runoff", "Nuevo panel: Escorrentía en sendero"],
      passage:
        "Plan 1 sweeps mud off the park sidewalk after every rain (low upfront cost, repeats weekly). Plan 2 plants deep-rooted native grass strips along the hillside, cutting mud runoff by 80% before it hits the sidewalk.",
      prompt: ["Which panel argument best applies the upstream-prevention idea?", "¿Qué argumento aplica mejor la idea de prevención en el origen?"],
      options: [
        { id: "tr-rv-a", text: "Although sweeping costs less up front, planting hillside native grass cuts 80% of mud runoff at its source." },
        { id: "tr-rv-b", text: "Sweeping mud every week stops erosion on the hillside." },
        { id: "tr-rv-c", text: "Native grass makes the sidewalk muddier." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-rv-a"],
        misconceptions: {
          "tr-rv-b": { thinking: ["Sweeping only cleans up mud after it has already washed off the hill.", "Barrer solo limpia el lodo después de que ya se desprendió de la colina."] },
          "tr-rv-c": { thinking: ["Deep roots hold soil in place and cut mud runoff by 80%.", "Las raíces profundas sujetan el suelo y reducen la escorrentía de lodo en 80%."] },
        },
      },
      coach: {
        noticePrompt: ["Which plan stops the mud BEFORE it reaches the sidewalk?", "¿Qué plan detiene el lodo ANTES de que llegue a la acera?"],
        hint: ["Native grass strips cut runoff by 80% at the hillside source.", "Las franjas de pasto nativo reducen la escorrentía en 80% desde la colina."],
        scaffold: ["Acknowledge low cost of sweeping -> defend 80% reduction from deep-rooted native grass.", "Reconocer bajo costo de barrer -> defender reducción del 80% con pasto nativo."],
        workedContrast: ["Contrast: Naming the 80% source reduction transfers the same reasoning from river drains to hillside soil.", "Contraste: Nombrar la reducción del 80% en el origen transfiere el mismo razonamiento del río a la colina."],
      },
    },
    familyCopy: {
      practiced: ["Compared two watershed cleanup perspectives in a spoken statement for a town panel.", "Comparó dos perspectivas de limpieza de cuenca en una declaración oral ante un panel."],
      revised: ["Included an honest maintenance trade-off alongside exact 75% vs. 40% cleanup evidence.", "Incluyó un límite honesto de mantenimiento junto con evidencia exacta de 75% vs. 40%."],
      languageMove: ["Using although, whereas, and therefore to weigh perspectives and defend a priority.", "Usar although, whereas y therefore para sopesar perspectivas y defender una prioridad."],
      question: ["Why did stopping litter at street drains beat catching it downstream with a floating boom?", "¿Por qué detener la basura en los desagües superó a atraparla río abajo con una barrera?"],
      offScreen: ["After a rain, notice where street water flows near your block and talk about one way neighbors can keep litter out of storm drains.", "Después de llover, observen hacia dónde corre el agua de la calle y hablen de una forma de mantener basura fuera de los desagües."],
    },
  },

  // ── 10. Evidence Detectives (Reading + Writing · Language Arts · ELD-LA · Argue)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g4-evidence-detectives",
    band: "3-5",
    grades: ["4"],
    experienceMode: "investigation-studio",
    topicTags: ["language-arts", "evidence", "perspectives", "argue"],
    title: ["Evidence Detectives: The Missing Banner", "Detectives de evidencia: El cartel desaparecido"],
    topicTitle: ["Evidence Detectives", "Detectives de evidencia"],
    tagline: [
      "Read two student accounts of how the Art Fair banner went missing, separate verifiable evidence from rumor, and write a fair report.",
      "Lee dos relatos estudiantiles sobre el cartel desaparecido de la Feria de Arte, separa evidencia verificable de rumores y escribe un informe justo.",
    ],
    curiosityChip: ["What separates solid evidence from a hasty rumor?", "¿Qué separa la evidencia sólida de un rumor apresurado?"],
    audience: ["The Art Fair Student Committee", "El Comité Estudiantil de la Feria de Arte"],
    languageMove: [
      "Evaluate evidence quality and compare perspectives fairly using according to, however, and verified",
      "Evaluar la calidad de la evidencia y comparar perspectivas con justicia usando according to, however y verified",
    ],
    keyUse: "Argue",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "reading.evidence-selection-strategy",
    priorSkillId: "reading.compare-sources",
    nextSkillId: "writing.clarity",
    skillRationale: [
      "Distinguish verifiable evidence from rumor across two conflicting accounts, then write a fair, well-supported committee report.",
      "Distingue evidencia verificable de rumores entre dos relatos opuestos y escribe un informe justo y bien respaldado.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Compare Sources", "Leer: Comparar fuentes"], href: "reading-room" },
      next: { label: ["Writing Studio: Revise for Clarity", "Estudio de escritura: Revisar claridad"], href: "write" },
    },
    wida: {
      cluster: "4-5",
      standard: "ELD-LA",
      keyLanguageUse: "Argue",
      interpretiveId: "ELD-LA.4-5.Argue.Interpretive",
      expressiveId: "ELD-LA.4-5.Argue.Expressive",
    },
    components: [
      "source-reader",
      "investigation-visual",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-g4-evd-v1",
    stateIds: ["g4-evd-start", "g4-evd-clues", "g4-evd-decide", "g4-evd-board", "g4-evd-report"],
    scaffoldIds: ["g4-evd-frames", "g4-evd-bank"],
    textAlternative: [
      "Side-by-side witness statements, button-based evidence/rumor board, and typed committee report.",
      "Declaraciones lado a lado, tablero de evidencia/rumor con botones e informe escrito.",
    ],
    transferTaskId: "cur-g4-evd-transfer-v1",
    audienceStates: {
      start: ["Art Committee: Sorting two accounts about the missing banner.", "Comité de Arte: Analizando dos relatos sobre el cartel."],
      clues: ["Art Committee: Verifiable facts separated from rumors.", "Comité de Arte: Hechos verificables separados de rumores."],
      decide: ["Art Committee: Strongest evidence clue confirmed.", "Comité de Arte: Pista más sólida confirmada."],
      build: ["Art Committee: Evidence board verified cleanly.", "Comité de Arte: Tablero de evidencia verificado."],
      explain: ["Art Committee: Your fair report is ready to polish.", "Comité de Arte: Tu informe justo está listo para pulir."],
    },
    source: {
      kind: "two-summaries",
      sceneArt: "newsroom",
      heading: ["Committee Notes: Two Accounts of the Art Fair Banner", "Notas del comité: Dos relatos sobre el cartel"],
      intro: [
        "Read both student notes carefully and inspect at least two clues to judge which details can actually be verified.",
        "Lee ambas notas estudiantiles con atención e inspecciona al menos dos pistas para juzgar qué detalles pueden verificarse.",
      ],
      passages: [
        {
          title: "Account A — Jordan's Hallway Note",
          text: "I heard from someone in the lunch line that the fifth-grade robotics team hid our Art Fair banner as a prank. Nobody saw them take it, though I am pretty sure they wanted the main bulletin board.",
        },
        {
          title: "Account B — Tessa's Custodian Log Check",
          text: "At 3:15 p.m., the hallway ceiling leaked right above the Art Fair banner. Ms. Gomez signed the Supply Room Log at 3:25 p.m. showing she rolled up the damp banner and set it on Rack 3 to dry safely.",
        },
      ],
      clues: [
        { id: "g4-ev1", label: "Unverified rumor", detail: "Jordan's note relies on 'I heard in the lunch line' with zero eyewitnesses.", kind: "weak" },
        { id: "g4-ev2", label: "Signed Supply Log", detail: "Ms. Gomez signed the Supply Room Log at 3:25 p.m. after moving the damp banner to Rack 3.", kind: "strong" },
        { id: "g4-ev3", label: "Physical cause", detail: "A ceiling leak at 3:15 p.m. explains why the banner had to be moved quickly to dry.", kind: "strong" },
      ],
    },
    decide: {
      prompt: ["Which conclusion should the Art Fair Committee accept based on verifiable evidence?", "¿Qué conclusión debe aceptar el Comité de la Feria de Arte según evidencia verificable?"],
      options: [
        { id: "opt-log", text: "Ms. Gomez moved the banner to Rack 3 to protect it from the 3:15 p.m. ceiling leak, as verified by the signed log." },
        { id: "opt-prank", text: "The robotics team definitely stole the banner because Jordan heard a lunch-line rumor." },
        { id: "opt-both", text: "Both accounts have equal proof, so we should blame the robotics team anyway." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-log"],
        misconceptions: {
          "opt-prank": { thinking: ["A lunch-line rumor with no eyewitnesses is not verifiable evidence.", "Un rumor en la fila del almuerzo sin testigos no es evidencia verificable."] },
          "opt-both": { thinking: ["A signed time-stamped log and a physical leak are much stronger proof than an unverified rumor.", "Un registro firmado con hora y una gotera real son pruebas mucho más sólidas que un rumor."] },
        },
      },
      coach: {
        noticePrompt: ["Compare the source of Account A ('heard in the lunch line') with Account B (signed 3:25 p.m. Supply Room Log).", "Compara la fuente del Relato A («escuché en la fila») con el Relato B (registro firmado a las 3:25 p.m.)."],
        hint: ["Strong evidence can be checked in a record or observed directly.", "La evidencia sólida puede verificarse en un registro u observarse directamente."],
        scaffold: ["Account A = rumor, no witness. Account B = ceiling leak + signed 3:25 p.m. log + Rack 3 location.", "Relato A = rumor sin testigos. Relato B = gotera + registro firmado + Estante 3."],
        workedContrast: ["Contrast: Checking a signed log resolves the mystery fairly and prevents blaming innocent classmates.", "Contraste: Revisar un registro firmado resuelve el misterio con justicia y evita culpar a compañeros inocentes."],
      },
    },
    build: {
      prompt: ["Sort each statement into Verifiable Evidence or Unverified Rumor / Guess.", "Clasifica cada enunciado en Evidencia verificable o Rumor / Suposición no verificada."],
      slots: [
        { id: "strong", label: ["Verifiable Evidence", "Evidencia verificable"] },
        { id: "weak", label: ["Unverified Rumor / Guess", "Rumor / Suposición"] },
      ],
      items: [
        { id: "g4-evb1", text: "Ms. Gomez signed the Supply Room Log at 3:25 p.m. listing the banner on Rack 3." },
        { id: "g4-evb2", text: "A ceiling leak dripped above the banner at 3:15 p.m." },
        { id: "g4-evb3", text: "Someone in the lunch line guessed the robotics team played a prank." },
      ],
      checkRule: { kind: "slots", accepted: { "g4-evb1": ["strong"], "g4-evb2": ["strong"], "g4-evb3": ["weak"] } },
      coach: {
        noticePrompt: ["Which two statements can the committee physically check right now?", "¿Qué dos enunciados puede comprobar físicamente el comité ahora mismo?"],
        hint: ["The signed log and Rack 3 can be checked; a lunch-line guess cannot.", "El registro firmado y el Estante 3 pueden comprobarse; una suposición en la fila no."],
        scaffold: ["Signed log + ceiling leak = Verifiable Evidence. Lunch-line guess = Unverified Rumor.", "Registro firmado + gotera = Evidencia verificable. Suposición en la fila = Rumor."],
        workedContrast: ["Contrast: Sorting verifiable records from secondhand rumors is the first rule of fair reporting.", "Contraste: Separar registros verificables de rumores es la primera regla de un informe justo."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a 3-sentence report for the Art Fair Committee. Explain why Tessa's account is stronger than Jordan's, cite the signed log and leak, and explain why the robotics team should not be blamed.",
        "Escribe un informe de 3 oraciones para el Comité de la Feria de Arte. Explica por qué el relato de Tessa es más sólido que el de Jordan, cita el registro firmado y la gotera y explica por qué no culpar al equipo de robótica.",
      ],
      connectors: ["according to", "however", "because", "therefore", "whereas"],
      evidenceTerms: ["Supply Room Log", "3:25", "Rack 3", "ceiling leak", "Ms. Gomez", "rumor", "verified", "robotics"],
      checklist: [
        ["I explained why Jordan's account is weak (secondhand rumor with no witnesses).", "Expliqué por qué el relato de Jordan es débil (rumor sin testigos)."],
        ["I cited Tessa's verifiable evidence (3:15 leak and signed 3:25 Supply Room Log).", "Cité la evidencia verificable de Tessa (gotera de las 3:15 y registro firmado de las 3:25)."],
        ["I used transitions such as according to, however, or therefore.", "Usé transiciones como according to, however o therefore."],
      ],
      scaffolds: {
        frames: [
          "Although Jordan heard a rumor that ___, his note has no witnesses. However, according to the signed Supply Room Log, ___.",
          "Because Ms. Gomez moved the banner after ___, the committee should ___.",
        ],
        framesEs: [
          "Aunque Jordan escuchó un rumor de que ___, su nota no tiene testigos. Sin embargo, según el Registro del Cuarto de Suministros, ___.",
          "Como la Sra. Gomez movió el cartel después de ___, el comité debe ___.",
        ],
        wordBank: ["according to", "however", "verified", "Supply Room Log", "rumor", "eyewitness", "therefore"],
      },
    },
    revise: {
      prompt: [
        "Reread your report to check tone and accuracy. Make sure you stay fair to everyone and include the exact location (Rack 3) so the committee can retrieve the dry banner.",
        "Relee tu informe para revisar tono y precisión. Asegúrate de ser justo con todos e incluir la ubicación exacta (Estante 3) para recoger el cartel.",
      ],
    },
    transfer: {
      id: "cur-g4-evd-transfer-v1",
      title: ["New Evidence Check: Broken Greenhouse Pane", "Nueva evidencia: Vidrio roto del invernadero"],
      passage:
        "Note 1: 'My cousin thinks a stray soccer ball broke the greenhouse glass, though nobody played soccer today.' Note 2: 'A snapped oak branch lies inside the greenhouse right beside the shattered roof pane after last night's 45 mph windstorm.'",
      prompt: ["Which note provides stronger verifiable evidence, and why?", "¿Qué nota ofrece evidencia verificable más sólida y por qué?"],
      options: [
        { id: "tr-ev-a", text: "Note 2, because the snapped oak branch inside the greenhouse and last night's windstorm are physical, verifiable clues." },
        { id: "tr-ev-b", text: "Note 1, because guesses from cousins are always accurate." },
        { id: "tr-ev-c", text: "Neither note contains any clues at all." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-ev-a"],
        misconceptions: {
          "tr-ev-b": { thinking: ["Note 1 admits nobody played soccer today, so the guess lacks evidence.", "La Nota 1 admite que nadie jugó fútbol hoy, así que la suposición carece de evidencia."] },
          "tr-ev-c": { thinking: ["Note 2 gives two concrete physical clues: the snapped branch beside the glass and the 45 mph storm.", "La Nota 2 da dos pistas físicas concretas: la rama rota junto al vidrio y la tormenta de 45 mph."] },
        },
      },
      coach: {
        noticePrompt: ["Which note points to physical evidence you can actually inspect?", "¿Qué nota señala evidencia física que realmente puedes inspeccionar?"],
        hint: ["The snapped oak branch beside the shattered pane is direct physical evidence.", "La rama de roble rota junto al vidrio es evidencia física directa."],
        scaffold: ["Note 1 = guess with no soccer game. Note 2 = physical snapped branch + 45 mph storm.", "Nota 1 = suposición sin partido. Nota 2 = rama física rota + tormenta de 45 mph."],
        workedContrast: ["Contrast: Physical evidence you can observe beats secondhand speculation every time.", "Contraste: La evidencia física observable siempre supera la especulación de oídas."],
      },
    },
    familyCopy: {
      practiced: ["Separated verifiable records from secondhand rumors to write a fair committee report.", "Separó registros verificables de rumores para escribir un informe justo del comité."],
      revised: ["Checked for fair, respectful tone and included exact log times and locations.", "Verificó un tono justo y respetuoso e incluyó horas y ubicaciones exactas del registro."],
      languageMove: ["Using according to, however, and verified to weigh conflicting accounts.", "Usar according to, however y verified para evaluar relatos opuestos."],
      question: ["What made Tessa's account so much more trustworthy than Jordan's?", "¿Qué hizo que el relato de Tessa fuera mucho más confiable que el de Jordan?"],
      offScreen: ["When you hear a surprising claim this week, ask together: 'What direct evidence or record could verify that?'", "Cuando escuchen una afirmación sorprendente esta semana, pregunten juntos: «¿Qué evidencia directa o registro podría verificar eso?»"],
    },
  },
]);
