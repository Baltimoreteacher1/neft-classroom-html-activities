// Curiosity Practice Loop — K-8 Mission Registry (63 complete, validated missions).
// Grades K-5 (60 missions: 10 per individual grade) + Grades 6-8 (3 pilot missions).
import { CURIOSITY_SCHEMA } from "./schema.js";
import { MISSIONS_K } from "./missions-k.js";
import { MISSIONS_G1 } from "./missions-g1.js";
import { MISSIONS_G2 } from "./missions-g2.js";
import { MISSIONS_G3 } from "./missions-g3.js";
import { MISSIONS_G4 } from "./missions-g4.js";
import { MISSIONS_G5 } from "./missions-g5.js";

export const MISSIONS_6_8 = Object.freeze([
  // ── 1. River Garden (Listening + Speaking · Science · ELD-SC · Explain) ─────
  {
    schema: CURIOSITY_SCHEMA,
    id: "river-garden",
    band: "6-8",
    grades: ["6", "7", "8"],
    experienceMode: "curiosity-loop",
    sceneArt: "river-garden",
    topicTags: ["science", "ecology", "river", "cause-effect"],
    title: ["River Garden Field Report", "Informe de campo: Jardín del río"],
    topicTitle: ["River Garden", "Jardín del río"],
    tagline: [
      "Listen to field notes from the riverbank, match what changed to real evidence, and explain a plausible cause for the field crew.",
      "Escucha las notas de campo de la orilla del río, relaciona lo que cambió con evidencia real y explica una causa probable para la cuadrilla.",
    ],
    curiosityChip: ["Why did the willow shoots stop growing?", "¿Por qué dejaron de crecer los brotes de sauce?"],
    audience: ["The river restoration field crew", "La cuadrilla de restauración del río"],
    languageMove: [
      "Explain a plausible cause using causal connectors while keeping observation separate from cause",
      "Explicar una causa probable usando conectores causales y separando la observación de la causa",
    ],
    keyUse: "Explain",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.cause-effect",
    priorSkillId: "listening.supporting-details",
    nextSkillId: "speaking.reasoning",
    skillRationale: [
      "First catch exact details in spoken field notes, then connect cause and effect, and next explain your reasoning aloud to a real crew.",
      "Primero capta detalles exactos en las notas habladas, luego conecta causa y efecto, y después explica tu razonamiento en voz alta a una cuadrilla real.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Supporting Details", "Escuchar: Detalles de apoyo"], href: "Listening" },
      next: { label: ["Speaking Studio: Explain with Evidence", "Estudio de expresión oral: Explicar con evidencia"], href: "speak" },
    },
    wida: {
      cluster: "6-8",
      standard: "ELD-SC",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SC.6-8.Explain.Interpretive",
      expressiveId: "ELD-SC.6-8.Explain.Expressive",
    },
    components: [
      "source-listener",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-rg-explain-v1",
    stateIds: [
      "rg-state-crew-waiting",
      "rg-state-clues-logged",
      "rg-state-cause-tested",
      "rg-state-board-ready",
      "rg-state-brief-shared",
    ],
    scaffoldIds: [
      "rg-scaf-transcript",
      "rg-scaf-causal-frames",
      "rg-scaf-word-bank",
      "rg-scaf-es-bridge",
    ],
    textAlternative: [
      "Full readable transcript of the field notes plus button-based slot placement and typed explanation option.",
      "Transcripción completa legible de las notas de campo, colocación por botones y opción de explicación escrita.",
    ],
    transferTaskId: "cur-rg-transfer-pond-v1",
    audienceStates: {
      start: [
        "Field Crew Status: Waiting for clues from the lower terrace.",
        "Estado de la cuadrilla: Esperando pistas de la terraza baja.",
      ],
      clues: [
        "Field Crew Status: Field clues logged in the site notebook.",
        "Estado de la cuadrilla: Pistas registradas en la libreta del sitio.",
      ],
      decide: [
        "Field Crew Status: Crew has a testable cause to check before replanting.",
        "Estado de la cuadrilla: La cuadrilla tiene una causa comprobable antes de replantar.",
      ],
      build: [
        "Field Crew Status: Observation and evidence are separated on the field board.",
        "Estado de la cuadrilla: La observación y la evidencia están separadas en el tablero.",
      ],
      explain: [
        "Field Crew Status: Your crew brief is ready for review and revision.",
        "Estado de la cuadrilla: Tu informe para la cuadrilla está listo para revisar.",
      ],
    },
    source: {
      kind: "audio-notes",
      heading: ["Field Note Recording: Lower River Terrace", "Grabación de notas de campo: Terraza baja del río"],
      intro: [
        "Play the field notes from Maya on the riverbank, or open the transcript if you want to read along. Inspect at least two clues to update the crew log.",
        "Reproduce las notas de campo de Maya desde la orilla del río o abre la transcripción si quieres leer al mismo tiempo. Inspecciona al menos dos pistas para actualizar la bitácora.",
      ],
      audioScript:
        "Maya's field note, Tuesday morning. On the upper terrace, the young willow shoots grew four inches since May. On the lower terrace near the gravel path, the shoots turned yellow and stopped growing. After last week's storm, a drainage pipe sent gray runoff water across the lower terrace, and the soil stayed soggy for five days. Our soil probe showed salt and road grit in the lower terrace, while the upper terrace stayed clean and drained in one day.",
      clues: [
        {
          id: "rg-c1",
          label: "Upper vs. lower growth",
          detail: "Upper terrace willow shoots grew 4 inches; lower terrace shoots turned yellow and stopped growing.",
          kind: "observation",
        },
        {
          id: "rg-c2",
          label: "Storm pipe runoff",
          detail: "After last week's storm, a drainage pipe sent gray runoff across the lower terrace for five days.",
          kind: "evidence",
        },
        {
          id: "rg-c3",
          label: "Soil probe reading",
          detail: "The soil probe found salt and road grit on the lower terrace, while the upper terrace stayed clean.",
          kind: "evidence",
        },
      ],
    },
    decide: {
      prompt: [
        "Before the crew replants, which plausible cause best fits the field notes?",
        "Antes de que la cuadrilla replante, ¿qué causa probable encaja mejor con las notas de campo?",
      ],
      options: [
        {
          id: "opt-runoff",
          text: "Soggy soil with salt and road grit from the storm drainage pipe stressed the lower willow shoots.",
        },
        {
          id: "opt-sun",
          text: "The lower terrace received less sunlight than the upper terrace during May.",
        },
        {
          id: "opt-birds",
          text: "River birds pulled up the willow shoots along the gravel path.",
        },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-runoff"],
        misconceptions: {
          "opt-sun": {
            thinking: [
              "That assumes a light problem that the field notes never measured.",
              "Eso supone un problema de luz que las notas de campo nunca midieron.",
            ],
          },
          "opt-birds": {
            thinking: [
              "That introduces an outside guess instead of using the soil probe and drainage pipe clues.",
              "Eso introduce una suposición externa en lugar de usar las pistas del sensor de suelo y la tubería.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What specific detail in Maya's field notes differed between the upper and lower terraces?",
          "¿Qué detalle específico en las notas de Maya fue diferente entre la terraza alta y la baja?",
        ],
        hint: [
          "Check what the drainage pipe carried onto the lower terrace after the storm.",
          "Revisa qué llevó la tubería de drenaje hacia la terraza baja después de la tormenta.",
        ],
        scaffold: [
          "Look at Clue 2 and Clue 3 together: five days of soggy runoff plus salt and road grit only on the lower terrace.",
          "Mira la Pista 2 y la Pista 3 juntas: cinco días de escorrentía empapada más sal y arenilla solo en la terraza baja.",
        ],
        workedContrast: [
          "Contrast: Saying 'lack of sunlight' adds a guess not in the notes. Saying 'storm runoff left salt in soggy soil' links directly to the probe reading.",
          "Contraste: Decir «falta de luz» agrega una suposición que no está en las notas. Decir «la escorrentía dejó sal en el suelo empapado» conecta directo con la medición.",
        ],
      },
    },
    build: {
      prompt: [
        "Sort each field note into what the crew OBSERVED happening vs. the EVIDENCE pointing to a cause. Click an item, then choose its slot (or use the dropdown).",
        "Clasifica cada nota entre lo que la cuadrilla OBSERVÓ que pasó y la EVIDENCIA que apunta a una causa. Haz clic en una tarjeta y luego elige su espacio (o usa el menú).",
      ],
      slots: [
        { id: "observation", label: ["Observed Change", "Cambio observado"] },
        { id: "evidence", label: ["Causal Evidence", "Evidencia causal"] },
      ],
      items: [
        { id: "rg-b1", text: "Lower willow shoots turned yellow and stopped growing." },
        { id: "rg-b2", text: "A storm pipe sent gray runoff across the lower terrace for five days." },
        { id: "rg-b3", text: "The soil probe detected salt and road grit only in the lower soil." },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "rg-b1": ["observation"],
          "rg-b2": ["evidence"],
          "rg-b3": ["evidence"],
        },
      },
      coach: {
        noticePrompt: [
          "Which card describes the plant change itself, and which cards describe the conditions that could explain why it happened?",
          "¿Qué tarjeta describe el cambio en la planta y cuáles describen las condiciones que podrían explicar por qué ocurrió?",
        ],
        hint: [
          "Ask: 'What changed in the willows?' That belongs in Observed Change.",
          "Pregunta: «¿Qué cambió en los sauces?» Eso va en Cambio observado.",
        ],
        scaffold: [
          "Yellow shoots = what we saw happen (Observation). Runoff and salt probe = why it may have happened (Causal Evidence).",
          "Brotes amarillos = lo que vimos pasar (Observación). Escorrentía y sensor de sal = por qué pudo pasar (Evidencia causal).",
        ],
        workedContrast: [
          "Contrast: 'Leaves wilted' is an observation; 'the valve was shut for 3 days' is evidence of a plausible cause.",
          "Contraste: «Las hojas se marchitaron» es una observación; «la válvula estuvo cerrada 3 días» es evidencia de una causa probable.",
        ],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Record or type a short field brief for the river crew. State what was observed, then explain the plausible cause using a causal connector (because, as a result, therefore).",
        "Graba o escribe un informe corto para la cuadrilla del río. Indica qué se observó y luego explica la causa probable usando un conector causal (because, as a result, therefore).",
      ],
      connectors: ["because", "as a result", "therefore", "due to", "led to", "since"],
      evidenceTerms: ["yellow", "lower terrace", "runoff", "drainage", "salt", "soggy", "grit", "five days"],
      checklist: [
        ["I named what was observed in the lower terrace willows.", "Nombré lo que se observó en los sauces de la terraza baja."],
        ["I kept the observation separate from my proposed cause.", "Separé la observación de mi causa propuesta."],
        ["I used a causal connector (such as because, as a result, or therefore).", "Usé un conector causal (como because, as a result o therefore)."],
        ["I cited at least one detail from the field notes (runoff, soggy soil, or salt).", "Cité al menos un detalle de las notas de campo (escorrentía, suelo empapado o sal)."],
      ],
      scaffolds: {
        frames: [
          "We observed that the lower terrace willow shoots ___. A plausible cause is ___ because the field notes show ___.",
          "After the storm, ___. As a result, ___.",
        ],
        framesEs: [
          "Observamos que los brotes de sauce ___. Una causa probable es ___ porque las notas muestran ___.",
          "Después de la tormenta, ___. Como resultado, ___.",
        ],
        wordBank: ["observed", "plausible cause", "runoff", "drainage pipe", "soggy soil", "as a result", "therefore"],
      },
    },
    revise: {
      prompt: [
        "Review your brief for the field crew. Make one clear improvement: sharpen the difference between what was observed and the cause, or add a more precise field-note detail.",
        "Revisa tu informe para la cuadrilla. Haz una mejora clara: precisa la diferencia entre lo observado y la causa, o agrega un detalle más exacto de las notas.",
      ],
    },
    transfer: {
      id: "cur-rg-transfer-pond-v1",
      title: ["New Site Check: Cedar Pond", "Verificación en nuevo sitio: Estanque Cedar"],
      passage:
        "Fresh field note: At Cedar Pond, frogs disappeared from the north cove this week. Water temperature stayed at 68°F in both coves. On Monday, lawn crews sprayed weed killer along the north bank before a heavy rain washed the bank into the cove. South cove frogs stayed active.",
      prompt: [
        "Which source detail best supports a plausible cause for the frogs leaving the north cove?",
        "¿Qué detalle de la fuente apoya mejor una causa probable de que las ranas se fueran de la cala norte?",
      ],
      options: [
        {
          id: "tr-rg-a",
          text: "Weed killer was sprayed along the north bank right before heavy rain washed into the cove.",
        },
        {
          id: "tr-rg-b",
          text: "Water temperature stayed at 68°F in both coves.",
        },
        {
          id: "tr-rg-c",
          text: "Frogs were still active in the south cove.",
        },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-rg-a"],
        misconceptions: {
          "tr-rg-b": {
            thinking: [
              "That detail was the same in both coves, so it cannot explain why only the north cove changed.",
              "Ese detalle fue igual en ambas calas, así que no explica por qué solo cambió la cala norte.",
            ],
          },
          "tr-rg-c": {
            thinking: [
              "That is an observation of where frogs stayed, not the cause that drove them from the north cove.",
              "Esa es una observación de dónde siguieron las ranas, no la causa que las alejó de la cala norte.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What happened ONLY on the north bank right before the frogs disappeared?",
          "¿Qué ocurrió SOLO en la orilla norte justo antes de que desaparecieran las ranas?",
        ],
        hint: [
          "Look for an event that changed the north cove water, not a measurement that stayed the same in both coves.",
          "Busca un evento que cambió el agua de la cala norte, no una medición que quedó igual en ambas calas.",
        ],
        scaffold: [
          "Both coves had 68°F water. Only the north cove got rain runoff after weed killer was sprayed.",
          "Ambas calas tenían agua a 68°F. Solo la cala norte recibió escorrentía después de rociar herbicida.",
        ],
        workedContrast: [
          "Contrast: A constant condition (same temperature) rules out a cause; a localized runoff event supports a plausible cause.",
          "Contraste: Una condición constante (misma temperatura) descarta una causa; un evento local de escorrentía apoya una causa probable.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced explaining a plausible cause from science field notes in the River Garden mission.",
        "Practicó explicar una causa probable a partir de notas de campo de ciencias en la misión Jardín del río.",
      ],
      revised: [
        "Revised the explanation to make the evidence and causal wording clearer for a field crew.",
        "Revisó la explicación para hacer más clara la evidencia y el lenguaje causal para una cuadrilla.",
      ],
      languageMove: [
        "Using causal connectors (because, as a result, therefore) while keeping observations separate from proposed causes.",
        "Usar conectores causales (because, as a result, therefore) manteniendo separadas las observaciones de las causas propuestas.",
      ],
      question: [
        "What detail in the field notes made you change or sharpen your explanation?",
        "¿Qué detalle de las notas de campo te hizo cambiar o precisar tu explicación?",
      ],
      offScreen: [
        "Notice one everyday change at home or outside (like a puddle drying or a plant leaning) and take turns naming one observation and one plausible cause.",
        "Observen un cambio cotidiano en casa o afuera (como un charco que se seca o una planta inclinada) y túrnense para nombrar una observación y una causa probable.",
      ],
    },
  },

  // ── 2. Neighborhood Plan (Reading + Writing · Social Studies · ELD-SS · Argue)
  {
    schema: CURIOSITY_SCHEMA,
    id: "neighborhood-plan",
    band: "6-8",
    grades: ["6", "7", "8"],
    experienceMode: "curiosity-loop",
    sceneArt: "council",
    topicTags: ["civics", "community", "argument", "because-but-so"],
    title: ["Neighborhood Plan Council Brief", "Propuesta vecinal para el concejo"],
    topicTitle: ["Neighborhood Plan", "Plan vecinal"],
    tagline: [
      "Compare two short block plans, build a claim-and-evidence board, and write a revised recommendation for neighbors or the council.",
      "Compara dos planes cortos para la cuadra, arma un tablero de afirmación y evidencia y escribe una recomendación revisada para vecinos o el concejo.",
    ],
    curiosityChip: ["Which block plan helps more people safely?", "¿Qué plan de cuadra ayuda con más seguridad a más personas?"],
    audience: ["The neighborhood council and block residents", "El concejo vecinal y los vecinos de la cuadra"],
    languageMove: [
      "Support a recommendation with comparative evidence using because / but / so reasoning",
      "Apoyar una recomendación con evidencia comparativa usando razonamiento con because / but / so",
    ],
    keyUse: "Argue",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "writing.explain-evidence",
    priorSkillId: "writing.evidence",
    nextSkillId: "speaking.cohesion",
    skillRationale: [
      "Start by selecting relevant evidence for a claim, then explain how that evidence justifies a recommendation, and transfer that cohesion into spoken discussion.",
      "Empieza seleccionando evidencia relevante para una afirmación, luego explica cómo esa evidencia justifica una recomendación y transfiere esa cohesión al debate oral.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Compare Sources", "Leer: Comparar fuentes"], href: "reading-room" },
      next: { label: ["Writing Studio: Argue with Evidence", "Estudio de escritura: Argumentar con evidencia"], href: "write" },
    },
    wida: {
      cluster: "6-8",
      standard: "ELD-SS",
      keyLanguageUse: "Argue",
      interpretiveId: "ELD-SS.6-8.Argue.Interpretive",
      expressiveId: "ELD-SS.6-8.Argue.Expressive",
    },
    components: [
      "source-reader",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-np-write-v1",
    stateIds: [
      "np-state-council-open",
      "np-state-plans-compared",
      "np-state-stance-chosen",
      "np-state-board-built",
      "np-state-brief-revised",
    ],
    scaffoldIds: [
      "np-scaf-twr-bbs",
      "np-scaf-word-bank",
      "np-scaf-es-bridge",
    ],
    textAlternative: [
      "Side-by-side readable plan summaries, button/dropdown claim-evidence board, and typed council brief.",
      "Resúmenes legibles lado a lado, tablero de afirmación y evidencia con botones/menús y texto escrito para el concejo.",
    ],
    transferTaskId: "cur-np-transfer-library-v1",
    audienceStates: {
      start: [
        "Council Docket: Two block proposals are waiting for resident evidence.",
        "Agenda del concejo: Dos propuestas de cuadra esperan evidencia vecinal.",
      ],
      clues: [
        "Council Docket: Key trade-offs from Plan A and Plan B are highlighted.",
        "Agenda del concejo: Se destacaron las ventajas y límites del Plan A y del Plan B.",
      ],
      decide: [
        "Council Docket: Your defensible recommendation is logged for review.",
        "Agenda del concejo: Tu recomendación defendible quedó registrada.",
      ],
      build: [
        "Council Docket: Claim-and-evidence board is organized for the meeting.",
        "Agenda del concejo: El tablero de afirmación y evidencia está listo para la reunión.",
      ],
      explain: [
        "Council Docket: Your recommendation draft is ready for revision.",
        "Agenda del concejo: Tu borrador de recomendación está listo para revisar.",
      ],
    },
    source: {
      kind: "two-summaries",
      heading: ["Compare Two Summaries for Oak Street", "Compara dos resúmenes para la calle Oak"],
      intro: [
        "Read both short proposals for the empty corner lot on Oak Street. Inspect at least two clues to compare safety, access, and trade-offs.",
        "Lee ambas propuestas cortas para el terreno vacío en la calle Oak. Inspecciona al menos dos pistas para comparar seguridad, acceso y límites.",
      ],
      passages: [
        {
          title: "Plan A: Shade Plaza & Safe Crosswalk",
          text: "Adds 14 shade trees, benches, a painted school crosswalk, and a wheelchair ramp connecting the bus stop to the clinic. Costs $28,000 and keeps 4 delivery parking spaces on the side street.",
        },
        {
          title: "Plan B: 18-Space Express Parking Lot",
          text: "Paves the whole corner for 18 quick-stop parking spaces. Costs $22,000, removes all grass and shade, and adds a second driveway right next to the elementary bus stop.",
        },
      ],
      clues: [
        {
          id: "np-c1",
          label: "Access & safety (Plan A)",
          detail: "Plan A adds a painted crosswalk and a wheelchair ramp linking the bus stop to the clinic.",
          kind: "support",
        },
        {
          id: "np-c2",
          label: "Traffic risk (Plan B)",
          detail: "Plan B adds a driveway right next to the elementary bus stop and removes all shade.",
          kind: "tradeoff",
        },
        {
          id: "np-c3",
          label: "Budget comparison",
          detail: "Plan A costs $6,000 more than Plan B, while keeping 4 side-street delivery spaces.",
          kind: "tradeoff",
        },
      ],
    },
    decide: {
      prompt: [
        "Which recommendation is strongest if your audience cares about student safety and clinic access?",
        "¿Qué recomendación es más sólida si tu audiencia valora la seguridad estudiantil y el acceso a la clínica?",
      ],
      options: [
        {
          id: "opt-plan-a",
          text: "Recommend Plan A because it adds a safe crosswalk and clinic ramp, even though it costs $6,000 more.",
        },
        {
          id: "opt-plan-b-cheap",
          text: "Recommend Plan B only because $22,000 is the lower number.",
        },
        {
          id: "opt-neither",
          text: "Recommend Plan B because it adds shade trees near the bus stop.",
        },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-plan-a"],
        misconceptions: {
          "opt-plan-b-cheap": {
            thinking: [
              "That focuses only on the lower price and ignores the safety and access needs of the audience.",
              "Eso se enfoca solo en el menor costo e ignora las necesidades de seguridad y acceso de la audiencia.",
            ],
          },
          "opt-neither": {
            thinking: [
              "That reverses a fact from the text — Plan B removes shade rather than adding trees.",
              "Eso invierte un dato del texto: el Plan B quita la sombra en lugar de agregar árboles.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Which details in the two summaries directly affect student walkers and clinic visitors?",
          "¿Qué detalles de los dos resúmenes afectan directamente a estudiantes que caminan y visitantes de la clínica?",
        ],
        hint: [
          "Compare what each plan places next to the bus stop and clinic.",
          "Compara lo que cada plan coloca junto a la parada de autobús y la clínica.",
        ],
        scaffold: [
          "Plan A adds a crosswalk and wheelchair ramp; Plan B adds a driveway next to the bus stop.",
          "El Plan A agrega cruce peatonal y rampa; el Plan B agrega una entrada de autos junto a la parada.",
        ],
        workedContrast: [
          "Contrast: Choosing only the cheapest option skips trade-offs; a strong council recommendation names the benefit and acknowledges the $6,000 difference.",
          "Contraste: Elegir solo lo más barato omite los límites; una buena recomendación nombra el beneficio y reconoce la diferencia de $6,000.",
        ],
      },
    },
    build: {
      prompt: [
        "Build your Claim-and-Evidence Board for the council. Place each card in Claim, Supporting Evidence, or Trade-off to Address.",
        "Arma tu Tablero de Afirmación y Evidencia para el concejo. Coloca cada tarjeta en Afirmación, Evidencia de apoyo o Límite a considerar.",
      ],
      slots: [
        { id: "claim", label: ["Claim", "Afirmación"] },
        { id: "evidence", label: ["Supporting Evidence", "Evidencia de apoyo"] },
        { id: "tradeoff", label: ["Trade-off to Address", "Límite a considerar"] },
      ],
      items: [
        { id: "np-b1", text: "The council should approve Plan A for the Oak Street corner." },
        { id: "np-b2", text: "Plan A builds a crosswalk and wheelchair ramp from the bus stop to the clinic." },
        { id: "np-b3", text: "Plan A costs $6,000 more than Plan B, so the city must budget carefully." },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "np-b1": ["claim"],
          "np-b2": ["evidence"],
          "np-b3": ["tradeoff"],
        },
      },
      coach: {
        noticePrompt: [
          "Which statement says what the council should do, which gives a reason from the plan, and which names a cost or limit?",
          "¿Qué enunciado dice lo que debe hacer el concejo, cuál da una razón del plan y cuál nombra un costo o límite?",
        ],
        hint: [
          "Look for 'should approve' to spot the Claim, and '$6,000 more' to spot the Trade-off.",
          "Busca «should approve» para ubicar la Afirmación y «$6,000 more» para el Límite.",
        ],
        scaffold: [
          "Claim = the decision. Supporting Evidence = crosswalk & ramp. Trade-off = higher cost.",
          "Afirmación = la decisión. Evidencia = cruce y rampa. Límite = mayor costo.",
        ],
        workedContrast: [
          "Contrast: A claim states a position ('Approve Plan A'); evidence gives verifiable facts from the summary ('adds a wheelchair ramp').",
          "Contraste: Una afirmación plantea una postura («Aprobar el Plan A»); la evidencia da datos verificables del resumen («agrega una rampa»).",
        ],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a short recommendation for the neighborhood council. Use your board to state your claim, cite evidence, and address the trade-off. Optional TWR because / but / so frames are available if you want them.",
        "Escribe una recomendación corta para el concejo vecinal. Usa tu tablero para plantear tu afirmación, citar evidencia y responder al límite. Hay marcos opcionales de TWR (because / but / so) si los quieres.",
      ],
      connectors: ["because", "but", "so", "however", "therefore", "although"],
      evidenceTerms: ["plan a", "crosswalk", "ramp", "clinic", "bus stop", "shade", "6,000", "28,000", "delivery"],
      checklist: [
        ["I stated a clear recommendation for the council.", "Planteé una recomendación clara para el concejo."],
        ["I cited specific evidence from the Oak Street summaries.", "Cité evidencia específica de los resúmenes de la calle Oak."],
        ["I used a connector such as because, but, or so to link ideas.", "Usé un conector como because, but o so para enlazar ideas."],
        ["I acknowledged one trade-off (such as cost or parking).", "Reconocí un límite (como el costo o el estacionamiento)."],
      ],
      scaffolds: {
        frames: [
          "The council should choose Plan A because ___.",
          "Plan A costs more than Plan B, but ___.",
          "Plan B puts a driveway near the bus stop, so ___.",
        ],
        framesEs: [
          "El concejo debería elegir el Plan A porque ___.",
          "El Plan A cuesta más que el Plan B, pero ___.",
          "El Plan B pone una entrada de autos cerca de la parada, así que ___.",
        ],
        wordBank: ["recommend", "crosswalk", "wheelchair ramp", "because", "but", "so", "trade-off", "safe access"],
      },
    },
    revise: {
      prompt: [
        "Revise your council recommendation to make it stronger for a neighbor who worries about budget or parking. Keep your evidence accurate.",
        "Revisa tu recomendación para hacerla más convincente para un vecino preocupado por el presupuesto o el estacionamiento. Mantén tu evidencia exacta.",
      ],
    },
    transfer: {
      id: "cur-np-transfer-library-v1",
      title: ["New Proposal Check: Evening Library Hours", "Verificación de nueva propuesta: Horario de la biblioteca"],
      passage:
        "Proposal 1 keeps the community library open until 8:00 PM on Tuesdays and Thursdays so working families and students can use computers after dinner; utility costs rise by $400 per month. Proposal 2 closes at 5:00 PM every day and buys two new display cases.",
      prompt: [
        "Which piece of evidence best defends Proposal 1 to a budget-minded community board?",
        "¿Qué dato defiende mejor la Propuesta 1 ante una junta comunitaria preocupada por el presupuesto?",
      ],
      options: [
        {
          id: "tr-np-a",
          text: "Staying open until 8:00 PM twice a week gives working families and students computer access after dinner for a modest $400 monthly utility cost.",
        },
        {
          id: "tr-np-b",
          text: "Display cases look nice in the front hallway.",
        },
        {
          id: "tr-np-c",
          text: "The library is already open on Monday mornings.",
        },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-np-a"],
        misconceptions: {
          "tr-np-b": {
            thinking: [
              "That supports Proposal 2's aesthetic item rather than defending Proposal 1's access benefit.",
              "Eso apoya un elemento estético de la Propuesta 2 en lugar de defender el acceso de la Propuesta 1.",
            ],
          },
          "tr-np-c": {
            thinking: [
              "That detail is not in the proposal and does not explain why evening hours help families.",
              "Ese detalle no está en la propuesta ni explica por qué el horario nocturno ayuda a las familias.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "What concrete community need does Proposal 1 meet, and what exact cost does it name?",
          "¿Qué necesidad concreta de la comunidad cubre la Propuesta 1 y qué costo exacto menciona?",
        ],
        hint: [
          "Choose the option that connects who benefits (working families and students) with the exact monthly cost.",
          "Elige la opción que conecta a quienes se benefician (familias trabajadoras y estudiantes) con el costo mensual exacto.",
        ],
        scaffold: [
          "Look for '8:00 PM', 'working families and students', and '$400' in the same defensible statement.",
          "Busca «8:00 PM», «familias trabajadoras y estudiantes» y «$400» en el mismo enunciado defendible.",
        ],
        workedContrast: [
          "Contrast: Mentioning an unrelated day adds no proof; pairing the exact user benefit with the exact cost makes a defensible recommendation.",
          "Contraste: Mencionar un día sin relación no prueba nada; unir el beneficio exacto con el costo exacto crea una recomendación defendible.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced comparing two neighborhood proposals and building a claim-and-evidence recommendation.",
        "Practicó comparar dos propuestas vecinales y construir una recomendación con afirmación y evidencia.",
      ],
      revised: [
        "Revised the recommendation to answer a neighbor's concern with clear evidence.",
        "Revisó la recomendación para responder a una preocupación vecinal con evidencia clara.",
      ],
      languageMove: [
        "Connecting a claim, evidence, and trade-off with because / but / so reasoning.",
        "Conectar una afirmación, evidencia y un límite con razonamiento because / but / so.",
      ],
      question: [
        "What detail made you revise your recommendation so a neighbor would trust it?",
        "¿Qué detalle te hizo revisar tu recomendación para que un vecino confíe en ella?",
      ],
      offScreen: [
        "Pick a small family decision (like a weekend errand or dinner plan) and practice one because sentence, one but sentence, and one so sentence.",
        "Elijan una pequeña decisión familiar (como un plan de fin de semana o la cena) y practiquen una oración con porque (because), una con pero (but) y una con así que (so).",
      ],
    },
  },

  // ── 3. Headline Check (Reading + Speaking/Writing · ELA · ELD-LA · Inform) ─
  {
    schema: CURIOSITY_SCHEMA,
    id: "headline-check",
    band: "6-8",
    grades: ["6", "7", "8"],
    experienceMode: "curiosity-loop",
    sceneArt: "headline",
    topicTags: ["media-literacy", "headline", "observation-inference", "ela"],
    title: ["Headline Check News Desk", "Mesa de verificación de titulares"],
    topicTitle: ["Headline Check", "Verificación de titulares"],
    tagline: [
      "Inspect a disputed headline and its source, separate observation from inference, and rewrite or speak a supportable headline.",
      "Inspecciona un titular discutido y su fuente, separa la observación de la inferencia y reescribe o di un titular respaldado.",
    ],
    curiosityChip: ["Does this headline actually match the source?", "¿Este titular realmente coincide con la fuente?"],
    audience: ["School newspaper editors and student readers", "Editores del periódico escolar y lectores estudiantiles"],
    languageMove: [
      "Distinguish direct observation from inference and justify a supportable headline",
      "Distinguir la observación directa de la inferencia y justificar un titular respaldado",
    ],
    keyUse: "Inform",
    domains: ["Reading", "Speaking", "Writing"],
    primaryMode: "both",
    skillId: "reading.inference-strategy",
    priorSkillId: "reading.evidence",
    nextSkillId: "writing.explain-evidence",
    skillRationale: [
      "First locate exact evidence sentences in the source, then distinguish observation from inference, and next justify your revised headline for readers.",
      "Primero ubica oraciones exactas de evidencia en la fuente, luego distingue observación de inferencia y después justifica tu titular revisado para los lectores.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Locate Evidence", "Leer: Ubicar evidencia"], href: "Reading" },
      next: { label: ["Misconception Detective", "Detective de afirmaciones"], href: "claim-check" },
    },
    wida: {
      cluster: "6-8",
      standard: "ELD-LA",
      keyLanguageUse: "Inform",
      interpretiveId: "ELD-LA.6-8.Inform.Interpretive",
      expressiveId: "ELD-LA.6-8.Inform.Expressive",
    },
    components: [
      "source-reader",
      "clue-buttons",
      "decision-check",
      "slot-board",
      "explain-composer",
      "revision-compare",
      "transfer-check",
    ],
    promptId: "cur-hc-rewrite-v1",
    stateIds: [
      "hc-state-draft-flagged",
      "hc-state-source-checked",
      "hc-state-gap-named",
      "hc-state-slots-sorted",
      "hc-state-headline-fixed",
    ],
    scaffoldIds: [
      "hc-scaf-obs-inf-frames",
      "hc-scaf-word-bank",
      "hc-scaf-es-bridge",
    ],
    textAlternative: [
      "Accessible headline and source text with clue buttons, non-drag Observation/Inference sorter, and choice of speaking or typing.",
      "Titular y fuente accesibles con botones de pistas, clasificador sin arrastre de Observación/Inferencia y opción de hablar o escribir.",
    ],
    transferTaskId: "cur-hc-transfer-bus-v1",
    audienceStates: {
      start: [
        "Editor Desk: Draft headline 'Students Quit Reading Forever' is held before print.",
        "Mesa de edición: El borrador «Los estudiantes dejan de leer para siempre» está detenido antes de imprimirse.",
      ],
      clues: [
        "Editor Desk: Source facts checked against the draft headline.",
        "Mesa de edición: Datos de la fuente comparados con el titular borrador.",
      ],
      decide: [
        "Editor Desk: Overstatement identified; ready to sort observation vs. inference.",
        "Mesa de edición: Exageración identificada; listo para separar observación e inferencia.",
      ],
      build: [
        "Editor Desk: Observation and inference are separated in the fact-check log.",
        "Mesa de edición: La observación y la inferencia quedaron separadas en el registro.",
      ],
      explain: [
        "Editor Desk: Replacement headline drafted and ready for final polish.",
        "Mesa de edición: Titular de reemplazo listo para revisión final.",
      ],
    },
    source: {
      kind: "headline-source",
      heading: ["Draft Headline vs. Library Checkout Report", "Titular borrador vs. Informe de préstamos"],
      intro: [
        "Compare the draft headline with the real library report. Inspect at least two clues to check what the report actually proves.",
        "Compara el titular borrador con el informe real de la biblioteca. Inspecciona al menos dos pistas para ver qué prueba realmente el informe.",
      ],
      headline: "DRAFT HEADLINE: 'Middle School Students Quit Reading Forever!'",
      passages: [
        {
          title: "School Library Checkout Report (October)",
          text: "Paperback checkouts fell by 18% during October while the library's main shelves were closed for carpet replacement. During the same month, digital e-book checkouts rose by 24%, and total books borrowed increased by 6%.",
        },
      ],
      clues: [
        {
          id: "hc-c1",
          label: "Paperback drop reason",
          detail: "Paperback checkouts fell 18% while the main shelves were closed for carpet replacement.",
          kind: "observation",
        },
        {
          id: "hc-c2",
          label: "E-book increase",
          detail: "Digital e-book checkouts rose 24% during October.",
          kind: "observation",
        },
        {
          id: "hc-c3",
          label: "Total books borrowed",
          detail: "Total books borrowed actually went up by 6%.",
          kind: "observation",
        },
      ],
    },
    decide: {
      prompt: [
        "Why does the draft headline fail the news desk fact check?",
        "¿Por qué el titular borrador no pasa la verificación de la mesa de noticias?",
      ],
      options: [
        {
          id: "opt-overstates",
          text: "It turns a temporary paperback drop during shelf repairs into a false claim that students stopped reading altogether.",
        },
        {
          id: "opt-too-short",
          text: "It is too short to fit at the top of a school newspaper.",
        },
        {
          id: "opt-no-date",
          text: "It forgets to list the color of the new library carpet.",
        },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-overstates"],
        misconceptions: {
          "opt-too-short": {
            thinking: [
              "Headline accuracy is about matching the evidence, not word length.",
              "La precisión de un titular depende de coincidir con la evidencia, no de su largo.",
            ],
          },
          "opt-no-date": {
            thinking: [
              "That detail is trivial and misses the core distortion between the source numbers and the headline.",
              "Ese detalle es secundario y no señala la distorsión entre los datos de la fuente y el titular.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "Compare the words 'Quit Reading Forever' with the total checkout number in the report.",
          "Compara las palabras «Dejan de leer para siempre» con el total de préstamos del informe.",
        ],
        hint: [
          "Check what happened to e-books and total books borrowed in October.",
          "Revisa qué pasó con los libros digitales y el total de libros prestados en octubre.",
        ],
        scaffold: [
          "Only paperbacks dropped (during repairs). E-books rose 24% and total checkouts rose 6%, so students did not quit reading.",
          "Solo bajaron los libros impresos (por reparaciones). Los digitales subieron 24% y el total subió 6%, así que no dejaron de leer.",
        ],
        workedContrast: [
          "Contrast: 'Paperbacks dropped 18% during shelf repairs' matches the source; 'Quit Reading Forever' exaggerates beyond the evidence.",
          "Contraste: «Los impresos bajaron 18% durante reparaciones» coincide con la fuente; «Dejan de leer para siempre» exagera más allá de la evidencia.",
        ],
      },
    },
    build: {
      prompt: [
        "Place each statement in Observation (directly stated in the report) or Inference (an interpretation or leap beyond the numbers).",
        "Coloca cada enunciado en Observación (dicho directamente en el informe) o Inferencia (interpretación o salto más allá de los datos).",
      ],
      slots: [
        { id: "observation", label: ["Observation (In Source)", "Observación (En la fuente)"] },
        { id: "inference", label: ["Inference (Interpretation)", "Inferencia (Interpretación)"] },
      ],
      items: [
        { id: "hc-b1", text: "Digital e-book checkouts rose by 24% in October." },
        { id: "hc-b2", text: "Students switched to e-books because they could not reach the closed shelves." },
        { id: "hc-b3", text: "Total books borrowed increased by 6%." },
      ],
      checkRule: {
        kind: "slots",
        accepted: {
          "hc-b1": ["observation"],
          "hc-b2": ["inference"],
          "hc-b3": ["observation"],
        },
      },
      coach: {
        noticePrompt: [
          "Which statements can you point to word-for-word in the October report, and which one explains a motive the report didn't directly state?",
          "¿Qué enunciados puedes señalar palabra por palabra en el informe de octubre y cuál explica un motivo que el informe no dijo directamente?",
        ],
        hint: [
          "The two statements with exact percentages (24% and 6%) are direct observations.",
          "Los dos enunciados con porcentajes exactos (24% y 6%) son observaciones directas.",
        ],
        scaffold: [
          "24% rise and 6% total increase = Observations. Saying students switched 'because' of closed shelves = reasonable Inference.",
          "Aumento de 24% y total de 6% = Observaciones. Decir que cambiaron «porque» los estantes estaban cerrados = Inferencia razonable.",
        ],
        workedContrast: [
          "Contrast: 'E-books rose 24%' is an observation from the report; 'Students prefer tablets now' is an inference.",
          "Contraste: «Los e-books subieron 24%» es una observación del informe; «Los estudiantes prefieren tabletas» es una inferencia.",
        ],
      },
    },
    explain: {
      mode: "both",
      prompt: [
        "Write or speak a supportable replacement headline for the school newspaper, and add 1-2 sentences explaining what you changed using source evidence.",
        "Escribe o di un titular de reemplazo respaldado para el periódico escolar y agrega 1 o 2 oraciones explicando qué cambiaste usando evidencia de la fuente.",
      ],
      connectors: ["because", "while", "instead", "although", "since", "so"],
      evidenceTerms: ["e-book", "digital", "24%", "6%", "paperback", "shelves", "carpet", "october", "total"],
      checklist: [
        ["My new headline accurately reflects the October library report.", "Mi nuevo titular refleja con precisión el informe de octubre."],
        ["I explained why I changed the old headline.", "Expliqué por qué cambié el titular anterior."],
        ["I separated a direct observation from an inference or exaggeration.", "Separé una observación directa de una inferencia o exageración."],
        ["I cited at least one exact fact (such as 24% e-book rise or 6% total increase).", "Cité al menos un dato exacto (como 24% más en e-books o 6% más en total)."],
      ],
      scaffolds: {
        frames: [
          "New headline: ___. I changed the draft headline because the source directly observes ___, rather than ___.",
          "While paperback checkouts fell during repairs, ___.",
        ],
        framesEs: [
          "Nuevo titular: ___. Cambié el titular borrador porque la fuente observa directamente ___, en lugar de ___.",
          "Mientras los libros impresos bajaron durante las reparaciones, ___.",
        ],
        wordBank: ["headline", "source observes", "inference", "e-books", "total checkouts", "while", "instead of"],
      },
    },
    revise: {
      prompt: [
        "Tighten your replacement headline and explanation so an editor can verify every claim directly from the October report.",
        "Ajusta tu titular de reemplazo y tu explicación para que un editor pueda verificar cada afirmación directo en el informe de octubre.",
      ],
    },
    transfer: {
      id: "cur-hc-transfer-bus-v1",
      title: ["New Headline Check: Bus Route 12", "Nueva verificación de titular: Ruta de autobús 12"],
      passage:
        "Draft headline: 'Route 12 Bus Always Late All Year!' Source log: Route 12 arrived 9 minutes late on Tuesday and Wednesday during bridge repaving. On the other 18 school days this month, Route 12 arrived on time.",
      prompt: [
        "Which replacement headline is accurately supported by the source log?",
        "¿Qué titular de reemplazo está respaldado con precisión por el registro de la fuente?",
      ],
      options: [
        {
          id: "tr-hc-a",
          text: "Bridge Repaving Delays Route 12 Twice This Month; On Time 18 of 20 Days",
        },
        {
          id: "tr-hc-b",
          text: "Route 12 Drivers Refuse to Follow the Schedule",
        },
        {
          id: "tr-hc-c",
          text: "Route 12 Arrived Early Every Day This Month",
        },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-hc-a"],
        misconceptions: {
          "tr-hc-b": {
            thinking: [
              "That invents an unsupported motive about drivers instead of citing the bridge repaving log.",
              "Eso inventa un motivo sin respaldo sobre los conductores en lugar de citar el repavimentado del puente.",
            ],
          },
          "tr-hc-c": {
            thinking: [
              "That contradicts the log, which shows two 9-minute delays and 18 on-time days (not early).",
              "Eso contradice el registro, que muestra dos retrasos de 9 minutos y 18 días a tiempo.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: [
          "How many days was Route 12 late, and how many days was it on time?",
          "¿Cuántos días llegó tarde la Ruta 12 y cuántos días llegó a tiempo?",
        ],
        hint: [
          "Pick the headline that matches both the 2 repaving delays and the 18 on-time days.",
          "Elige el titular que coincide con los 2 retrasos por repavimentado y los 18 días a tiempo.",
        ],
        scaffold: [
          "Two days late during bridge repaving + 18 of 20 days on time = accurate summary.",
          "Dos días tarde por el puente + 18 de 20 días a tiempo = resumen exacto.",
        ],
        workedContrast: [
          "Contrast: 'Always Late' and 'Drivers Refuse' jump past the log; stating '2 delays during repaving, 18 on-time days' sticks to the evidence.",
          "Contraste: «Siempre tarde» y «Los conductores se niegan» saltan más allá del registro; indicar «2 retrasos por repavimentado y 18 días a tiempo» se apega a la evidencia.",
        ],
      },
    },
    familyCopy: {
      practiced: [
        "Practiced checking a disputed headline against its source and separating observation from inference.",
        "Practicó verificar un titular discutido contra su fuente y separar la observación de la inferencia.",
      ],
      revised: [
        "Revised a replacement headline so every claim matches verifiable source facts.",
        "Revisó un titular de reemplazo para que cada afirmación coincida con datos verificables de la fuente.",
      ],
      languageMove: [
        "Distinguishing direct observation from inference and explaining a revision with source evidence.",
        "Distinguir la observación directa de la inferencia y explicar una revisión con evidencia de la fuente.",
      ],
      question: [
        "What detail in the source showed the first headline went too far?",
        "¿Qué detalle de la fuente mostró que el primer titular exageró?",
      ],
      offScreen: [
        "Read one real headline together from a school flyer or news page and ask: what is directly observed here, and what is an inference?",
        "Lean juntos un titular real de un volante escolar o noticia y pregunten: ¿qué se observa directamente aquí y qué es una inferencia?",
      ],
    },
  },
]);

export { MISSIONS_K, MISSIONS_G1, MISSIONS_G2, MISSIONS_G3, MISSIONS_G4, MISSIONS_G5 };

export const CURIOSITY_MISSIONS = Object.freeze([
  ...MISSIONS_K,
  ...MISSIONS_G1,
  ...MISSIONS_G2,
  ...MISSIONS_G3,
  ...MISSIONS_G4,
  ...MISSIONS_G5,
  ...MISSIONS_6_8,
]);

export const CURIOSITY_MISSION_BY_ID = Object.freeze(
  Object.fromEntries(CURIOSITY_MISSIONS.map((m) => [m.id, m])),
);

export const curiosityMissionById = (id) => CURIOSITY_MISSION_BY_ID[id] || null;

/** Return missions matching an individual grade ("K", "1".."5", "6-8") or a lab band ("K", "1", "2-3", "3-5", "6-8"). */
export function curiosityMissionsFor(band = "6-8", grade = "") {
  const g = String(grade || "").trim();
  if (g && g !== "all") {
    if (g === "6-8") return MISSIONS_6_8;
    const byGrade = CURIOSITY_MISSIONS.filter((m) => m.grades.includes(g));
    if (byGrade.length) return byGrade;
  }
  if (band === "K") return MISSIONS_K;
  if (band === "1") return MISSIONS_G1;
  if (band === "2-3") return [...MISSIONS_G2, ...MISSIONS_G3];
  if (band === "3-5") return [...MISSIONS_G3, ...MISSIONS_G4, ...MISSIONS_G5];
  return MISSIONS_6_8;
}
