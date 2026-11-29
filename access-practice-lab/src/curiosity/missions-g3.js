// Curiosity Practice Loop — Grade 3 Investigation Studio Missions (curiosity-mission/1).
// Ten original, human-reviewed scenarios covering Listening, Reading, Speaking, and Writing.
// Progression: summarize -> compare information -> explain cause and effect.
import { CURIOSITY_SCHEMA } from "./schema.js";

export const MISSIONS_G3 = Object.freeze([
  // ── 1. Pollinator Investigation (Listening + Speaking · Science · ELD-SC · Explain)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g3-pollinator-investigation",
    band: "3-5",
    grades: ["3"],
    experienceMode: "investigation-studio",
    topicTags: ["science", "pollinators", "ecology", "summarize", "cause-effect"],
    title: ["Pollinator Investigation Log", "Bitácora de investigación: Polinizadores"],
    topicTitle: ["Pollinator Investigation", "Investigación de polinizadores"],
    tagline: [
      "Listen to garden field notes, inspect bee visit counts, and summarize why native flowers attract more pollinators.",
      "Escucha notas de campo del jardín, revisa el conteo de visitas de abejas y resume por qué las flores nativas atraen más polinizadores.",
    ],
    curiosityChip: ["Why did bees visit Bed B twice as often?", "¿Por qué las abejas visitaron el cantero B el doble de veces?"],
    audience: ["The third-grade school garden team", "El equipo de jardín escolar de tercer grado"],
    languageMove: [
      "Summarize key observations and link a clear cause using because and so",
      "Resumir observaciones clave y conectar una causa clara usando because y so",
    ],
    keyUse: "Explain",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.supporting-details",
    priorSkillId: "listening.main-idea",
    nextSkillId: "speaking.details",
    skillRationale: [
      "Start by catching main ideas in field audio, gather exact details, and share a clear spoken summary with your garden team.",
      "Empieza captando la idea principal del audio de campo, reúne detalles exactos y comparte un resumen oral claro con tu equipo.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Main Idea", "Escuchar: Idea principal"], href: "Listening" },
      next: { label: ["Speaking Studio: Share Details", "Estudio oral: Compartir detalles"], href: "speak" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-SC",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SC.2-3.Explain.Interpretive",
      expressiveId: "ELD-SC.2-3.Explain.Expressive",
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
    promptId: "cur-g3-poll-v1",
    stateIds: ["g3-poll-start", "g3-poll-clues", "g3-poll-decide", "g3-poll-board", "g3-poll-brief"],
    scaffoldIds: ["g3-poll-transcript", "g3-poll-frames", "g3-poll-bank"],
    textAlternative: [
      "Full readable audio transcript, data table, button-based evidence board, and typed speaking option.",
      "Transcripción completa legible, tabla de datos, tablero de evidencia con botones y opción escrita.",
    ],
    transferTaskId: "cur-g3-poll-transfer-v1",
    audienceStates: {
      start: ["Garden Team: Waiting for your bee-count notes.", "Equipo del jardín: Esperando tus notas de conteo de abejas."],
      clues: ["Garden Team: Flower clues logged on the clipboard.", "Equipo del jardín: Pistas de flores registradas en la libreta."],
      decide: ["Garden Team: Main reason for bee visits selected.", "Equipo del jardín: Razón principal de las visitas elegida."],
      build: ["Garden Team: Evidence board sorted for planting day.", "Equipo del jardín: Tablero de evidencia listo para sembrar."],
      explain: ["Garden Team: Your spoken summary is ready to polish.", "Equipo del jardín: Tu resumen oral está listo para pulir."],
    },
    source: {
      kind: "audio-notes",
      sceneArt: "pollinator",
      heading: ["Garden Audio Log: Morning Bee Count", "Audio de campo: Conteo matutino de abejas"],
      intro: [
        "Listen to Ranger Ortiz report on two sunny flower beds, check the visit table, and inspect at least two clues.",
        "Escucha el informe del guardaparque Ortiz sobre dos canteros soleados, revisa la tabla de visitas e inspecciona al menos dos pistas.",
      ],
      audioScript:
        "Good morning, garden team. We counted bees for twenty minutes in two sunny beds. Bed A had bright red hybrid tulips with almost no pollen or nectar, and only 6 bees stopped there. Bed B had purple coneflowers and yellow goldenrod with open pollen centers and sweet nectar, and 19 bees visited Bed B. Both beds got the same morning sun and water.",
      dataTable: {
        caption: "20-Minute Pollinator Visit Count",
        headers: ["Garden Bed", "Plant Type", "Nectar & Pollen", "Bee Visits"],
        rows: [
          ["Bed A", "Hybrid tulips", "Very little", "6"],
          ["Bed B", "Coneflowers & goldenrod", "Plentiful", "19"],
        ],
      },
      clues: [
        { id: "g3-p1", label: "Visit count gap", detail: "19 bees visited Bed B, while only 6 bees visited Bed A in 20 minutes.", kind: "observation" },
        { id: "g3-p2", label: "Food reward", detail: "Bed B flowers had open pollen centers and sweet nectar; Bed A tulips had almost none.", kind: "evidence" },
        { id: "g3-p3", label: "Same sun and water", detail: "Both garden beds received the same amount of morning sunlight and water.", kind: "control" },
      ],
    },
    decide: {
      prompt: [
        "Which summary best explains why more bees visited Bed B?",
        "¿Qué resumen explica mejor por qué más abejas visitaron el cantero B?",
      ],
      options: [
        { id: "opt-food", text: "More bees visited Bed B because its native flowers offered open pollen and sweet nectar." },
        { id: "opt-sun", text: "More bees visited Bed B because it received much more sunlight than Bed A." },
        { id: "opt-size", text: "More bees visited Bed B because tulips are too tall for bees to land on." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-food"],
        misconceptions: {
          "opt-sun": {
            thinking: [
              "The audio notes clearly stated that both beds got the exact same morning sun and water.",
              "Las notas de audio indicaron claramente que ambos canteros recibieron el mismo sol y agua.",
            ],
          },
          "opt-size": {
            thinking: [
              "Flower height was not mentioned; focus on what bees eat: pollen and nectar.",
              "No se mencionó la altura de la flor; enfócate en lo que comen las abejas: polen y néctar.",
            ],
          },
        },
      },
      coach: {
        noticePrompt: ["Look at the table: what was different between Bed A and Bed B besides the bee count?", "Mira la tabla: ¿qué cambió entre el cantero A y el B aparte del conteo?"],
        hint: ["Check the column labeled Nectar & Pollen.", "Revisa la columna llamada Nectar & Pollen."],
        scaffold: ["Bed B had plentiful nectar and pollen, and 19 bees visited. Bed A had very little, and only 6 visited.", "El cantero B tenía abundante néctar y polen, y llegaron 19 abejas. El cantero A tenía muy poco, y solo llegaron 6."],
        workedContrast: ["Contrast: 'More sun' contradicts the notes. 'Plentiful nectar and pollen' matches both the table and the audio.", "Contraste: «Más sol» contradice las notas. «Abundante néctar y polen» coincide con la tabla y el audio."],
      },
    },
    build: {
      prompt: [
        "Sort each card into What We Counted (Observation) or Why It Happened (Evidence).",
        "Clasifica cada tarjeta en Lo que contamos (Observación) o Por qué ocurrió (Evidencia).",
      ],
      slots: [
        { id: "obs", label: ["What We Counted", "Lo que contamos"] },
        { id: "ev", label: ["Why It Happened", "Por qué ocurrió"] },
      ],
      items: [
        { id: "g3-pb1", text: "19 bees visited Bed B and only 6 bees visited Bed A." },
        { id: "g3-pb2", text: "Coneflowers and goldenrod offered plentiful nectar and open pollen." },
        { id: "g3-pb3", text: "Hybrid tulips in Bed A had almost no nectar or pollen." },
      ],
      checkRule: { kind: "slots", accepted: { "g3-pb1": ["obs"], "g3-pb2": ["ev"], "g3-pb3": ["ev"] } },
      coach: {
        noticePrompt: ["Which card gives the bee count, and which cards describe the flower food?", "¿Qué tarjeta da el conteo de abejas y cuáles describen el alimento de las flores?"],
        hint: ["Numbers of bee visits belong in What We Counted.", "Los números de visitas de abejas van en Lo que contamos."],
        scaffold: ["19 vs. 6 bees = What We Counted. Nectar and pollen details = Why It Happened.", "19 contra 6 abejas = Lo que contamos. Detalles de néctar y polen = Por qué ocurrió."],
        workedContrast: ["Contrast: Counting butterflies is an observation; noting sweet nectar is evidence for why they stayed.", "Contraste: Contar mariposas es una observación; notar néctar dulce es evidencia de por qué se quedaron."],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Tell the garden team your short summary. Name the bee counts for both beds and explain why Bed B attracted more bees using because or so.",
        "Cuenta al equipo del jardín tu resumen breve. Nombra el conteo de abejas de ambos canteros y explica por qué el cantero B atrajo más abejas usando because o so.",
      ],
      connectors: ["because", "so", "while", "since"],
      evidenceTerms: ["19", "6", "nectar", "pollen", "coneflowers", "goldenrod", "tulips", "Bed B"],
      checklist: [
        ["I summarized the bee count for Bed A and Bed B.", "Resumí el conteo de abejas del cantero A y del cantero B."],
        ["I named nectar or pollen from the table or audio.", "Nombré el néctar o el polen de la tabla o el audio."],
        ["I connected the idea using because or so.", "Conecté la idea usando because o so."],
      ],
      scaffolds: {
        frames: [
          "The evidence suggests bees prefer Bed B because ___.",
          "Bed B had ___ bees while Bed A had ___, so the garden team should plant ___.",
        ],
        framesEs: [
          "La evidencia sugiere que las abejas prefieren el cantero B porque ___.",
          "El cantero B tuvo ___ abejas mientras que el A tuvo ___, así que el equipo debe plantar ___.",
        ],
        wordBank: ["pollinators", "nectar", "pollen", "native flowers", "because", "so", "evidence"],
      },
    },
    revise: {
      prompt: [
        "Listen back or reread your summary. Add one exact number or flower name from the table to make your advice stronger.",
        "Vuelve a escuchar o leer tu resumen. Agrega un número exacto o nombre de flor de la tabla para fortalecer tu consejo.",
      ],
    },
    transfer: {
      id: "cur-g3-poll-transfer-v1",
      title: ["New Site Check: Butterfly Fence", "Nueva revisión: Cerca de mariposas"],
      passage:
        "Along the east fence, milkweed plants bloomed with flat flower clusters and lots of nectar, attracting 14 monarch butterflies. Along the west fence, clipped green shrubs had no flowers and attracted 0 butterflies.",
      prompt: ["Which detail best explains why monarchs gathered on the east fence?", "¿Qué detalle explica mejor por qué las monarcas se reunieron en la cerca este?"],
      options: [
        { id: "tr-p-a", text: "Milkweed plants had flat flower clusters with plentiful nectar." },
        { id: "tr-p-b", text: "The east fence is painted brown wood." },
        { id: "tr-p-c", text: "The west fence had green shrubs." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-p-a"],
        misconceptions: {
          "tr-p-b": { thinking: ["Fence color is not in the passage and does not feed butterflies.", "El color de la cerca no está en el texto ni alimenta a las mariposas."] },
          "tr-p-c": { thinking: ["Green shrubs without flowers explain why butterflies skipped the west fence, not what drew them to the east fence.", "Los arbustos sin flores explican por qué evitaron el oeste, no qué las atrajo al este."] },
        },
      },
      coach: {
        noticePrompt: ["What did the east fence plants offer that butterflies need?", "¿Qué ofrecían las plantas de la cerca este que las mariposas necesitan?"],
        hint: ["Look for the food source mentioned for milkweed.", "Busca la fuente de alimento mencionada en el algodoncillo."],
        scaffold: ["Milkweed had flat flower clusters and lots of nectar, which fed 14 monarchs.", "El algodoncillo tenía flores planas y mucho néctar, lo que alimentó a 14 monarcas."],
        workedContrast: ["Contrast: Naming the fence side only tells where; naming nectar tells why.", "Contraste: Nombrar el lado de la cerca solo dice dónde; nombrar el néctar dice por qué."],
      },
    },
    familyCopy: {
      practiced: ["Summarized science field notes and a bee-count table in Pollinator Investigation.", "Resumió notas de campo de ciencias y una tabla de abejas en Investigación de polinizadores."],
      revised: ["Added exact numbers and plant names to make the spoken summary clearer.", "Agregó números exactos y nombres de plantas para aclarar el resumen oral."],
      languageMove: ["Summarizing observations and linking causes with because and so.", "Resumir observaciones y conectar causas con because y so."],
      question: ["What clue in the table helped you explain why bees picked Bed B?", "¿Qué pista de la tabla te ayudó a explicar por qué las abejas eligieron el cantero B?"],
      offScreen: ["Look at two flowering plants on a walk and talk about which one might feed more bees and why.", "Observen dos plantas con flores en una caminata y hablen sobre cuál podría alimentar a más abejas y por qué."],
    },
  },

  // ── 2. Neighborhood Helpers (Reading + Writing · Social Studies · ELD-SS · Explain)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g3-neighborhood-helpers",
    band: "3-5",
    grades: ["3"],
    experienceMode: "investigation-studio",
    topicTags: ["civics", "community", "helpers", "summarize"],
    title: ["Neighborhood Helpers Directory", "Directorio de ayudantes del vecindario"],
    topicTitle: ["Neighborhood Helpers", "Ayudantes del vecindario"],
    tagline: [
      "Read two short profiles of community workers, sort their daily jobs, and write a clear summary for new neighbors.",
      "Lee dos perfiles cortos de trabajadores comunitarios, clasifica sus tareas diarias y escribe un resumen claro para nuevos vecinos.",
    ],
    curiosityChip: ["How do local helpers keep our street safe and clean?", "¿Cómo mantienen nuestra calle segura y limpia los ayudantes locales?"],
    audience: ["New families moving onto Maple Street", "Nuevas familias que se mudan a la calle Maple"],
    languageMove: [
      "Summarize main roles from an informational text using clear topic sentences",
      "Resumir funciones principales de un texto informativo con oraciones temáticas claras",
    ],
    keyUse: "Explain",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "reading.summarization",
    priorSkillId: "reading.main-idea",
    nextSkillId: "writing.central-idea",
    skillRationale: [
      "First find the main idea in each worker profile, summarize the essential jobs, and write a clear central idea for new neighbors.",
      "Primero encuentra la idea principal de cada perfil, resume las tareas esenciales y escribe una idea central clara para los nuevos vecinos.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Main Idea", "Leer: Idea principal"], href: "reading-room" },
      next: { label: ["Writing Studio: Central Idea", "Estudio de escritura: Idea central"], href: "write" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-SS",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SS.2-3.Explain.Interpretive",
      expressiveId: "ELD-SS.2-3.Explain.Expressive",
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
    promptId: "cur-g3-help-v1",
    stateIds: ["g3-help-start", "g3-help-clues", "g3-help-decide", "g3-help-board", "g3-help-draft"],
    scaffoldIds: ["g3-help-frames", "g3-help-bank"],
    textAlternative: [
      "Side-by-side worker profiles, button-based role board, and typed summary box.",
      "Perfiles de trabajadores lado a lado, tablero de roles con botones y cuadro de resumen escrito.",
    ],
    transferTaskId: "cur-g3-help-transfer-v1",
    audienceStates: {
      start: ["Welcome Guide: Needs a short page on street helpers.", "Guía de bienvenida: Necesita una página corta sobre ayudantes."],
      clues: ["Welcome Guide: Key worker duties highlighted.", "Guía de bienvenida: Tareas clave destacadas."],
      decide: ["Welcome Guide: Best summary statement chosen.", "Guía de bienvenida: Mejor oración resumen elegida."],
      build: ["Welcome Guide: Worker duties organized by helper.", "Guía de bienvenida: Tareas organizadas por ayudante."],
      explain: ["Welcome Guide: Your draft is ready for a quick polish.", "Guía de bienvenida: Tu borrador está listo para pulir."],
    },
    source: {
      kind: "two-summaries",
      sceneArt: "council",
      heading: ["Maple Street Helper Profiles", "Perfiles de ayudantes de la calle Maple"],
      intro: [
        "Read both short profiles and inspect at least two clues to learn how each helper supports the block.",
        "Lee ambos perfiles cortos e inspecciona al menos dos pistas para aprender cómo cada ayudante apoya la cuadra.",
      ],
      passages: [
        {
          title: "Ms. Alvarez — Crossing Guard",
          text: "Every weekday at 7:45 a.m. and 3:00 p.m., Ms. Alvarez wears a neon vest and holds a bright stop sign at Maple and Oak. She watches turning cars and signals when families can walk across safely.",
        },
        {
          title: "Mr. Chen — Sanitation Crew Lead",
          text: "Every Tuesday morning, Mr. Chen and his crew empty recycling bins and sweep broken glass or wet leaves from storm drains. Keeping drains clear prevents puddles from flooding the sidewalk.",
        },
      ],
      clues: [
        { id: "g3-h1", label: "Safe crossing times", detail: "Ms. Alvarez guides families across Maple and Oak at 7:45 a.m. and 3:00 p.m.", kind: "detail" },
        { id: "g3-h2", label: "Clear storm drains", detail: "Mr. Chen's crew empties recycling and clears leaves and glass from storm drains.", kind: "detail" },
        { id: "g3-h3", label: "Flood prevention", detail: "Clearing storm drains stops deep puddles from flooding the sidewalk.", kind: "effect" },
      ],
    },
    decide: {
      prompt: [
        "Which sentence best summarizes BOTH profiles for the Welcome Guide?",
        "¿Qué oración resume mejor AMBOS perfiles para la Guía de bienvenida?",
      ],
      options: [
        { id: "opt-both", text: "Local helpers keep Maple Street safe and clean by guiding walkers and keeping storm drains clear." },
        { id: "opt-one", text: "Ms. Alvarez wears a bright neon vest at 7:45 in the morning." },
        { id: "opt-guess", text: "Neighbors should buy umbrellas because Maple Street always floods." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-both"],
        misconceptions: {
          "opt-one": { thinking: ["That only mentions one small detail about one helper, not the big idea of both profiles.", "Eso solo menciona un pequeño detalle de una ayudante, no la idea general de ambos perfiles."] },
          "opt-guess": { thinking: ["The passage says clearing drains prevents flooding; it does not advise buying umbrellas.", "El texto dice que limpiar desagües evita inundaciones; no aconseja comprar paraguas."] },
        },
      },
      coach: {
        noticePrompt: ["What big goal do Ms. Alvarez and Mr. Chen share?", "¿Qué gran meta comparten la Sra. Alvarez y el Sr. Chen?"],
        hint: ["Look for the choice that covers BOTH street safety and clean sidewalks.", "Busca la opción que cubre TANTO la seguridad vial COMO las aceras limpias."],
        scaffold: ["Ms. Alvarez = safe crossing. Mr. Chen = clean drains and sidewalks. Together = keeping Maple Street safe and clean.", "Sra. Alvarez = cruce seguro. Sr. Chen = desagües y aceras limpias. Juntos = mantener la calle segura y limpia."],
        workedContrast: ["Contrast: Naming a vest is a tiny detail; naming how both helpers protect the block is a true summary.", "Contraste: Nombrar un chaleco es un detalle pequeño; nombrar cómo ambos protegen la cuadra es un verdadero resumen."],
      },
    },
    build: {
      prompt: [
        "Match each task to the neighborhood helper who does it.",
        "Relaciona cada tarea con el ayudante del vecindario que la realiza.",
      ],
      slots: [
        { id: "guard", label: ["Crossing Guard", "Guardia de cruce"] },
        { id: "sanitation", label: ["Sanitation Crew", "Cuadrilla de limpieza"] },
      ],
      items: [
        { id: "g3-hb1", text: "Holds a stop sign and watches turning cars for walking families." },
        { id: "g3-hb2", text: "Sweeps wet leaves and glass off storm drains to prevent puddles." },
        { id: "g3-hb3", text: "Empties neighborhood recycling bins every Tuesday morning." },
      ],
      checkRule: { kind: "slots", accepted: { "g3-hb1": ["guard"], "g3-hb2": ["sanitation"], "g3-hb3": ["sanitation"] } },
      coach: {
        noticePrompt: ["Which tasks keep the street clean, and which task helps people cross?", "¿Qué tareas mantienen la calle limpia y cuál ayuda a cruzar?"],
        hint: ["Look for words like stop sign vs. recycling and drains.", "Busca palabras como señal de alto frente a reciclaje y desagües."],
        scaffold: ["Stop sign + turning cars = Crossing Guard. Recycling + storm drains = Sanitation Crew.", "Señal de alto + autos = Guardia de cruce. Reciclaje + desagües = Cuadrilla de limpieza."],
        workedContrast: ["Contrast: Sorting by who does the job helps readers know whom to thank or contact.", "Contraste: Clasificar por quién hace el trabajo ayuda a saber a quién agradecer o contactar."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a 2-3 sentence summary for new families on Maple Street explaining how Ms. Alvarez and Mr. Chen help the block.",
        "Escribe un resumen de 2 o 3 oraciones para las familias nuevas de la calle Maple explicando cómo ayudan la Sra. Alvarez y el Sr. Chen.",
      ],
      connectors: ["because", "so", "also", "while"],
      evidenceTerms: ["crossing guard", "stop sign", "safe", "sanitation", "storm drains", "recycling", "puddles"],
      checklist: [
        ["I summarized the jobs of both helpers.", "Resumí los trabajos de ambos ayudantes."],
        ["I explained how each job helps neighbors stay safe or clean.", "Expliqué cómo cada trabajo ayuda a mantener el vecindario seguro o limpio."],
        ["I used a connecting word such as also, while, or because.", "Usé un conector como also, while o because."],
      ],
      scaffolds: {
        frames: [
          "Neighborhood helpers keep Maple Street ___ because Ms. Alvarez ___ and Mr. Chen ___.",
          "Ms. Alvarez helps families ___, while Mr. Chen keeps the block clean by ___.",
        ],
        framesEs: [
          "Los ayudantes mantienen la calle Maple ___ porque la Sra. Alvarez ___ y el Sr. Chen ___.",
          "La Sra. Alvarez ayuda a las familias ___, mientras que el Sr. Chen mantiene limpia la cuadra al ___.",
        ],
        wordBank: ["crossing guard", "sanitation crew", "storm drains", "safely", "while", "because", "community"],
      },
    },
    revise: {
      prompt: [
        "Reread your welcome summary. Check that you included BOTH helpers and add one specific action (such as clearing storm drains or signaling walkers).",
        "Relee tu resumen de bienvenida. Verifica que incluiste a AMBOS ayudantes y agrega una acción específica (como limpiar desagües o dar señal a peatones).",
      ],
    },
    transfer: {
      id: "cur-g3-help-transfer-v1",
      title: ["New Profile Check: Mobile Librarian", "Nuevo perfil: Bibliotecaria móvil"],
      passage:
        "Every Thursday afternoon, Ms. Patel parks the Book Van beside the senior center. She checks out large-print books, helps kids pick science readers, and returns borrowed books to the main branch.",
      prompt: ["Which sentence best summarizes Ms. Patel's role?", "¿Qué oración resume mejor el rol de la Sra. Patel?"],
      options: [
        { id: "tr-h-a", text: "Ms. Patel brings books directly to neighbors of all ages using the Book Van." },
        { id: "tr-h-b", text: "The Book Van parks beside the senior center on Thursdays." },
        { id: "tr-h-c", text: "Kids like reading science books more than storybooks." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-h-a"],
        misconceptions: {
          "tr-h-b": { thinking: ["That only tells when and where the van parks, not what Ms. Patel does to help.", "Eso solo dice cuándo y dónde se estaciona, no cómo ayuda la Sra. Patel."] },
          "tr-h-c": { thinking: ["The passage does not compare which books kids like more.", "El texto no compara qué libros prefieren los niños."] },
        },
      },
      coach: {
        noticePrompt: ["What is the big idea of all three actions Ms. Patel does?", "¿Cuál es la idea principal de las tres acciones de la Sra. Patel?"],
        hint: ["Look for the option that includes both older neighbors and kids.", "Busca la opción que incluye tanto a vecinos mayores como a niños."],
        scaffold: ["Large-print books + kids' science readers + returning books = bringing books to neighbors of all ages.", "Libros de letra grande + libros de ciencias + devoluciones = llevar libros a vecinos de todas las edades."],
        workedContrast: ["Contrast: Parking time is a detail; bringing books to everyone is the summary.", "Contraste: La hora de estacionarse es un detalle; llevar libros a todos es el resumen."],
      },
    },
    familyCopy: {
      practiced: ["Summarized two community helper profiles for a neighborhood welcome guide.", "Resumió dos perfiles de ayudantes comunitarios para una guía de bienvenida."],
      revised: ["Added specific helper actions so new neighbors can picture each job clearly.", "Agregó acciones específicas para que los nuevos vecinos entiendan bien cada trabajo."],
      languageMove: ["Writing a central-idea summary that covers two sources together.", "Escribir un resumen con idea central que cubra dos fuentes juntas."],
      question: ["How did you combine both helpers into one clear summary?", "¿Cómo combinaste a ambos ayudantes en un solo resumen claro?"],
      offScreen: ["Name two helpers you see in your neighborhood this week and summarize what each person keeps running.", "Nombren a dos ayudantes que vean esta semana en su vecindario y resuman qué mantiene funcionando cada uno."],
    },
  },

  // ── 3. Healthy Habitats (Reading + Speaking · Science · ELD-SC · Explain)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g3-healthy-habitats",
    band: "3-5",
    grades: ["3"],
    experienceMode: "investigation-studio",
    topicTags: ["science", "habitats", "compare", "ecology"],
    title: ["Healthy Habitats Comparison", "Comparación de hábitats saludables"],
    topicTitle: ["Healthy Habitats", "Hábitats saludables"],
    tagline: [
      "Compare a shady pond and a sunny meadow, sort what each habitat provides, and explain how they meet animal needs differently.",
      "Compara un estanque sombreado y una pradera soleada, clasifica lo que ofrece cada hábitat y explica cómo cubren necesidades distintas.",
    ],
    curiosityChip: ["How do a pond and a meadow both shelter wildlife?", "¿Cómo refugian fauna tanto un estanque como una pradera?"],
    audience: ["Visitors at the nature center kiosk", "Visitantes del quiosco del centro natural"],
    languageMove: [
      "Compare two habitats using both, while, and however",
      "Comparar dos hábitats usando both, while y however",
    ],
    keyUse: "Explain",
    domains: ["Reading", "Speaking"],
    primaryMode: "speak",
    skillId: "reading.compare-sources",
    priorSkillId: "reading.evidence",
    nextSkillId: "speaking.organization",
    skillRationale: [
      "Use text evidence to compare two habitats side by side, then organize a clear spoken comparison for nature center visitors.",
      "Usa evidencia del texto para comparar dos hábitats lado a lado y luego organiza una comparación oral clara para los visitantes.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Locate Evidence", "Leer: Ubicar evidencia"], href: "reading-room" },
      next: { label: ["Speaking Studio: Organize Ideas", "Estudio oral: Organizar ideas"], href: "speak" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-SC",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SC.2-3.Explain.Interpretive",
      expressiveId: "ELD-SC.2-3.Explain.Expressive",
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
    promptId: "cur-g3-hab-v1",
    stateIds: ["g3-hab-start", "g3-hab-clues", "g3-hab-decide", "g3-hab-board", "g3-hab-talk"],
    scaffoldIds: ["g3-hab-frames", "g3-hab-bank"],
    textAlternative: [
      "Side-by-side habitat notes, comparison table, button-based board, and typed speaking option.",
      "Notas de hábitat lado a lado, tabla comparativa, tablero con botones y opción escrita.",
    ],
    transferTaskId: "cur-g3-hab-transfer-v1",
    audienceStates: {
      start: ["Nature Kiosk: Visitors want to compare the pond and meadow.", "Quiosco natural: Los visitantes quieren comparar el estanque y la pradera."],
      clues: ["Nature Kiosk: Shelter and food clues recorded.", "Quiosco natural: Pistas de refugio y alimento registradas."],
      decide: ["Nature Kiosk: Best habitat comparison selected.", "Quiosco natural: Mejor comparación de hábitats elegida."],
      build: ["Nature Kiosk: Comparison chart sorted cleanly.", "Quiosco natural: Tabla comparativa ordenada."],
      explain: ["Nature Kiosk: Your spoken guide is ready for review.", "Quiosco natural: Tu guía oral está lista para revisar."],
    },
    source: {
      kind: "two-summaries",
      sceneArt: "habitat",
      heading: ["Field Cards: Willow Pond vs. Clover Meadow", "Fichas de campo: Estanque Willow vs. Pradera Clover"],
      intro: [
        "Read both habitat cards and inspect the comparison table to see what is shared and what differs.",
        "Lee ambas fichas de hábitat e inspecciona la tabla comparativa para ver qué comparten y en qué se diferencian.",
      ],
      passages: [
        {
          title: "Willow Pond",
          text: "Willow Pond stays cool under leafy willow branches. Cattails and floating lily pads give frogs and dragonflies places to hide from hawks, while pond water supplies insects and algae for food.",
        },
        {
          title: "Clover Meadow",
          text: "Clover Meadow sits in open sunlight with tall native grasses and wildflowers. Rabbits and meadowlarks hide among dense grass clumps and eat seeds, clover leaves, and beetles.",
        },
      ],
      dataTable: {
        caption: "Habitat Needs Snapshot",
        headers: ["Habitat", "Main Shelter", "Food Sources", "Sunlight"],
        rows: [
          ["Willow Pond", "Cattails & lily pads", "Water insects & algae", "Shady"],
          ["Clover Meadow", "Dense tall grass", "Seeds, clover, beetles", "Sunny"],
        ],
      },
      clues: [
        { id: "g3-ha1", label: "Shared need", detail: "Both habitats give animals food and hiding places from predators.", kind: "shared" },
        { id: "g3-ha2", label: "Pond shelter", detail: "Willow Pond stays shady and uses cattails and lily pads to hide frogs.", kind: "difference" },
        { id: "g3-ha3", label: "Meadow shelter", detail: "Clover Meadow is sunny and uses dense tall grasses to shelter rabbits and birds.", kind: "difference" },
      ],
    },
    decide: {
      prompt: ["Which comparison statement is accurately supported by both field cards?", "¿Qué comparación está apoyada con precisión por ambas fichas de campo?"],
      options: [
        { id: "opt-comp", text: "Both habitats offer food and shelter, but Willow Pond is shady and watery while Clover Meadow is sunny and grassy." },
        { id: "opt-same", text: "Willow Pond and Clover Meadow have the exact same animals and plants." },
        { id: "opt-nohide", text: "Animals can only hide in Willow Pond because meadows have no trees." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-comp"],
        misconceptions: {
          "opt-same": { thinking: ["Check the table: frogs and cattails are in the pond, while rabbits and tall grass are in the meadow.", "Revisa la tabla: las ranas y totoras están en el estanque, mientras que los conejos y pastos altos están en la pradera."] },
          "opt-nohide": { thinking: ["The meadow card explains that rabbits and meadowlarks hide among dense grass clumps.", "La ficha de la pradera explica que los conejos y alondras se esconden entre matas de pasto denso."] },
        },
      },
      coach: {
        noticePrompt: ["What do BOTH habitats provide, and what is ONE big difference between them?", "¿Qué ofrecen AMBOS hábitats y cuál es UNA gran diferencia entre ellos?"],
        hint: ["Look for a choice that names both a similarity and a difference.", "Busca una opción que nombre tanto una similitud como una diferencia."],
        scaffold: ["Shared: food and shelter. Different: shady water/cattails vs. sunny tall grass.", "Compartido: alimento y refugio. Diferente: agua sombreada/totoras vs. pasto alto soleado."],
        workedContrast: ["Contrast: Saying 'only the pond hides animals' ignores the tall grass shelter in the meadow.", "Contraste: Decir «solo el estanque esconde animales» ignora el refugio de pasto alto en la pradera."],
      },
    },
    build: {
      prompt: ["Sort each habitat clue into Willow Pond, Clover Meadow, or Both Habitats.", "Clasifica cada pista en Estanque Willow, Pradera Clover o Ambos hábitats."],
      slots: [
        { id: "pond", label: ["Willow Pond", "Estanque Willow"] },
        { id: "meadow", label: ["Clover Meadow", "Pradera Clover"] },
        { id: "both", label: ["Both Habitats", "Ambos hábitats"] },
      ],
      items: [
        { id: "g3-hab1", text: "Provides food and safe hiding spots from predators." },
        { id: "g3-hab2", text: "Stays cool and shady with lily pads and cattails." },
        { id: "g3-hab3", text: "Sits in open sunlight with clover leaves and dense tall grasses." },
      ],
      checkRule: { kind: "slots", accepted: { "g3-hab1": ["both"], "g3-hab2": ["pond"], "g3-hab3": ["meadow"] } },
      coach: {
        noticePrompt: ["Which card is true for BOTH places?", "¿Qué tarjeta es verdadera para AMBOS lugares?"],
        hint: ["Every healthy habitat provides food and shelter.", "Todo hábitat saludable brinda alimento y refugio."],
        scaffold: ["Food + shelter = Both. Lily pads = Pond. Clover + tall grasses = Meadow.", "Alimento + refugio = Ambos. Nenúfares = Estanque. Trébol + pastos altos = Pradera."],
        workedContrast: ["Contrast: Putting 'lily pads' in Both mixes up water plants with dry meadow plants.", "Contraste: Poner «nenúfares» en Ambos confunde plantas acuáticas con plantas de pradera."],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Record or type a short kiosk explanation comparing Willow Pond and Clover Meadow. Name one thing both share and one way they differ.",
        "Graba o escribe una explicación breve para el quiosco comparando el estanque Willow y la pradera Clover. Nombra algo que comparten y una diferencia.",
      ],
      connectors: ["both", "but", "while", "however", "similarly"],
      evidenceTerms: ["shelter", "food", "shady", "sunny", "cattails", "lily pads", "tall grass", "frogs", "rabbits"],
      checklist: [
        ["I named one feature that both habitats share.", "Nombré una característica que ambos hábitats comparten."],
        ["I explained one clear difference using details from the table.", "Expliqué una diferencia clara usando detalles de la tabla."],
        ["I used a comparison word such as both, while, or however.", "Usé una palabra de comparación como both, while o however."],
      ],
      scaffolds: {
        frames: [
          "Both sources explain that ___ and ___ provide ___, but they differ in ___.",
          "Willow Pond offers ___, while Clover Meadow provides ___.",
        ],
        framesEs: [
          "Ambas fuentes explican que ___ y ___ ofrecen ___, pero se diferencian en ___.",
          "El estanque Willow ofrece ___, mientras que la pradera Clover brinda ___.",
        ],
        wordBank: ["both", "while", "however", "shelter", "predators", "shady", "sunny", "dense grass"],
      },
    },
    revise: {
      prompt: [
        "Review your comparison. Make sure a visitor hears BOTH a similarity and a specific plant or animal detail from each habitat.",
        "Revisa tu comparación. Asegúrate de que el visitante escuche TANTO una similitud COMO un detalle específico de planta o animal de cada hábitat.",
      ],
    },
    transfer: {
      id: "cur-g3-hab-transfer-v1",
      title: ["New Comparison: Desert Wash vs. Pine Forest", "Nueva comparación: Arroyo desértico vs. Bosque de pinos"],
      passage:
        "A desert wash stays dry most of the year, so kangaroo rats dig cool burrows in sand and eat dry seeds. A pine forest stays damp and shaded, so squirrels build leafy nests in high branches and eat pinecones.",
      prompt: ["Which comparison best fits the two new habitats?", "¿Qué comparación encaja mejor con los dos nuevos hábitats?"],
      options: [
        { id: "tr-ha-a", text: "Both habitats shelter small mammals, while desert burrows stay cool underground and forest nests sit high in trees." },
        { id: "tr-ha-b", text: "Both habitats are damp and filled with tall pine trees." },
        { id: "tr-ha-c", text: "Kangaroo rats and squirrels eat the exact same pinecones." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-ha-a"],
        misconceptions: {
          "tr-ha-b": { thinking: ["Only the pine forest is damp; the desert wash stays dry most of the year.", "Solo el bosque de pinos es húmedo; el arroyo desértico permanece seco casi todo el año."] },
          "tr-ha-c": { thinking: ["Kangaroo rats eat dry seeds, while squirrels eat pinecones.", "Las ratas canguro comen semillas secas, mientras que las ardillas comen piñas."] },
        },
      },
      coach: {
        noticePrompt: ["How are the shelters in the desert and pine forest alike and different?", "¿En qué se parecen y se diferencian los refugios del desierto y del bosque?"],
        hint: ["Compare underground burrows with high branch nests.", "Compara madrigueras subterráneas con nidos en ramas altas."],
        scaffold: ["Alike: both shelter small mammals. Different: underground burrows in sand vs. leafy nests in high branches.", "Parecido: ambos refugian mamíferos pequeños. Diferente: madrigueras en arena vs. nidos en ramas altas."],
        workedContrast: ["Contrast: Checking each habitat's exact food and shelter prevents mixing them up.", "Contraste: Revisar el alimento y refugio exactos de cada hábitat evita confundirlos."],
      },
    },
    familyCopy: {
      practiced: ["Compared a pond habitat and a meadow habitat using field cards and a data table.", "Comparó un hábitat de estanque y uno de pradera usando fichas y una tabla de datos."],
      revised: ["Sharpened the spoken comparison by naming exact plants and shelters from each habitat.", "Precisó la comparación oral nombrando plantas y refugios exactos de cada hábitat."],
      languageMove: ["Comparing two informational sources with both, while, and however.", "Comparar dos fuentes informativas con both, while y however."],
      question: ["What did Willow Pond and Clover Meadow have in common, and how were they different?", "¿Qué tenían en común el estanque Willow y la pradera Clover, y en qué se diferenciaban?"],
      offScreen: ["Compare two spots near home (like a shady porch and a sunny lawn) and name what insects or birds might use each.", "Comparen dos lugares cerca de casa (como un porche sombreado y un patio soleado) y nombren qué insectos o aves usarían cada uno."],
    },
  },

  // ── 4. Museum Curator (Reading + Writing · Language Arts · ELD-LA · Inform)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g3-museum-curator",
    band: "3-5",
    grades: ["3"],
    experienceMode: "investigation-studio",
    topicTags: ["language-arts", "museum", "inform", "summarize"],
    title: ["Museum Curator Plaque Studio", "Estudio de placas para curadores de museo"],
    topicTitle: ["Museum Curator", "Curador de museo"],
    tagline: [
      "Read curator notes on a woven cedar basket, separate essential facts from fun extras, and write a clear display plaque.",
      "Lee notas de curaduría sobre una cesta tejida de cedro, separa datos esenciales de detalles extra y escribe una placa clara.",
    ],
    curiosityChip: ["What belongs on a 3-sentence museum label?", "¿Qué debe ir en una etiqueta de museo de 3 oraciones?"],
    audience: ["Families visiting the Local History Gallery", "Familias que visitan la Galería de Historia Local"],
    languageMove: [
      "Inform an audience by selecting essential details and expanding sentences clearly",
      "Informar a una audiencia seleccionando detalles esenciales y expandiendo oraciones con claridad",
    ],
    keyUse: "Inform",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "reading.main-detail",
    priorSkillId: "reading.literal-retrieval",
    nextSkillId: "writing.organization",
    skillRationale: [
      "Locate explicit artifact facts, separate essential details from minor ones, and organize a crisp museum plaque.",
      "Ubica datos explícitos del objeto, separa detalles esenciales de los secundarios y organiza una placa de museo clara.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Explicit Details", "Leer: Detalles explícitos"], href: "reading-room" },
      next: { label: ["Writing Studio: Organize Information", "Estudio de escritura: Organizar información"], href: "write" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-LA",
      keyLanguageUse: "Inform",
      interpretiveId: "ELD-LA.2-3.Inform.Interpretive",
      expressiveId: "ELD-LA.2-3.Inform.Expressive",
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
    promptId: "cur-g3-mus-v1",
    stateIds: ["g3-mus-start", "g3-mus-clues", "g3-mus-decide", "g3-mus-board", "g3-mus-plaque"],
    scaffoldIds: ["g3-mus-frames", "g3-mus-bank"],
    textAlternative: [
      "Readable curator dossier, button-based priority board, and typed plaque editor.",
      "Expediente legible del curador, tablero de prioridades con botones y editor escrito de placa.",
    ],
    transferTaskId: "cur-g3-mus-transfer-v1",
    audienceStates: {
      start: ["Gallery Case 4: Waiting for a concise visitor plaque.", "Vitrina 4: Esperando una placa concisa para visitantes."],
      clues: ["Gallery Case 4: Material and purpose facts flagged.", "Vitrina 4: Datos de material y uso marcados."],
      decide: ["Gallery Case 4: Strongest main fact selected.", "Vitrina 4: Dato principal más sólido elegido."],
      build: ["Gallery Case 4: Essential facts separated from extras.", "Vitrina 4: Datos esenciales separados de extras."],
      explain: ["Gallery Case 4: Plaque draft ready for proofreading.", "Vitrina 4: Borrador de placa listo para revisar."],
    },
    source: {
      kind: "informational-brief",
      sceneArt: "artifact",
      heading: ["Curator Dossier: Woven Cedar Berry Basket", "Expediente del curador: Cesta tejida de cedro"],
      intro: [
        "Read the curator notes below. Inspect at least two clues to decide which facts visitors need most on a short plaque.",
        "Lee las notas del curador abajo. Inspecciona al menos dos pistas para decidir qué datos necesitan más los visitantes en una placa corta.",
      ],
      passages: [
        {
          title: "Artifact Notes — Case 4",
          text: "This tightly woven basket was made from inner cedar bark over 120 years ago along the Pacific coast. Artisans soaked thin strips of bark in water so the strips would bend without snapping. Families used the lightweight basket to gather berries and carry them home without crushing the fruit. Last Tuesday, a museum intern dusted the glass shelf twice.",
        },
      ],
      clues: [
        { id: "g3-m1", label: "Material & age", detail: "Woven from soaked inner cedar bark over 120 years ago along the Pacific coast.", kind: "essential" },
        { id: "g3-m2", label: "Purpose", detail: "Used to gather and carry berries safely without crushing the fruit.", kind: "essential" },
        { id: "g3-m3", label: "Shelf dusting", detail: "A museum intern dusted the glass shelf twice last Tuesday.", kind: "extra" },
      ],
    },
    decide: {
      prompt: ["Which detail should a curator LEAVE OFF the artifact plaque because it is not about the basket itself?", "¿Qué detalle debe DEJAR FUERA un curador porque no trata sobre la cesta misma?"],
      options: [
        { id: "opt-dust", text: "A museum intern dusted the glass shelf twice last Tuesday." },
        { id: "opt-bark", text: "Artisans soaked thin strips of cedar bark so they would bend without snapping." },
        { id: "opt-berry", text: "Families used the lightweight basket to gather berries without crushing them." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-dust"],
        misconceptions: {
          "opt-bark": { thinking: ["How the basket was crafted is an essential fact visitors want to know.", "Cómo se fabricó la cesta es un dato esencial que los visitantes quieren conocer."] },
          "opt-berry": { thinking: ["What families used the basket for is a key fact for the plaque.", "Para qué usaban la cesta las familias es un dato clave para la placa."] },
        },
      },
      coach: {
        noticePrompt: ["Which sentence tells about museum chores instead of the basket?", "¿Qué oración habla de tareas del museo en lugar de la cesta?"],
        hint: ["Visitors want to learn how the basket was made and used, not who cleaned the glass.", "Los visitantes quieren saber cómo se hizo y usó la cesta, no quién limpió el vidrio."],
        scaffold: ["Soaked cedar bark = how it was made. Carrying berries = how it was used. Dusting the shelf = museum chore (leave off).", "Corteza remojada = cómo se hizo. Cargar bayas = cómo se usó. Limpiar el estante = tarea del museo (dejar fuera)."],
        workedContrast: ["Contrast: Essential facts teach about the artifact; extra notes distract from the main topic.", "Contraste: Los datos esenciales enseñan sobre el objeto; las notas extra distraen del tema principal."],
      },
    },
    build: {
      prompt: ["Sort each note into Essential Plaque Fact or Minor Extra Detail.", "Clasifica cada nota en Dato esencial de la placa o Detalle menor extra."],
      slots: [
        { id: "essential", label: ["Essential Plaque Fact", "Dato esencial de la placa"] },
        { id: "extra", label: ["Minor Extra Detail", "Detalle menor extra"] },
      ],
      items: [
        { id: "g3-mb1", text: "Made from soaked inner cedar bark over 120 years ago." },
        { id: "g3-mb2", text: "Carried berries without crushing the fruit." },
        { id: "g3-mb3", text: "The glass shelf was dusted twice last Tuesday." },
      ],
      checkRule: { kind: "slots", accepted: { "g3-mb1": ["essential"], "g3-mb2": ["essential"], "g3-mb3": ["extra"] } },
      coach: {
        noticePrompt: ["Ask yourself: does this card teach visitors about the cedar basket?", "Pregúntate: ¿esta tarjeta enseña a los visitantes sobre la cesta de cedro?"],
        hint: ["Two cards describe the basket; one card describes cleaning the shelf.", "Dos tarjetas describen la cesta; una describe limpiar el estante."],
        scaffold: ["Cedar bark + carrying berries = Essential. Dusting shelf = Minor Extra.", "Corteza de cedro + cargar bayas = Esencial. Limpiar estante = Detalle menor."],
        workedContrast: ["Contrast: Good summaries keep material and purpose and drop unrelated side notes.", "Contraste: Los buenos resúmenes conservan material y propósito y descartan notas ajenas."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a clear 2-3 sentence museum plaque for Case 4. Tell what the basket is made of, how artisans shaped the bark, and what families used it for.",
        "Escribe una placa clara de 2 o 3 oraciones para la Vitrina 4. Di de qué está hecha la cesta, cómo moldearon la corteza los artesanos y para qué la usaban las familias.",
      ],
      connectors: ["so", "because", "although", "and"],
      evidenceTerms: ["cedar", "bark", "soaked", "120 years", "berries", "lightweight", "crushing"],
      checklist: [
        ["I named what the basket was made from (inner cedar bark).", "Nombré de qué estaba hecha la cesta (corteza interna de cedro)."],
        ["I explained why artisans soaked the bark or how families used the basket.", "Expliqué por qué remojaron la corteza o cómo la usaban las familias."],
        ["I left out the unrelated shelf-dusting detail.", "Dejé fuera el detalle no relacionado sobre limpiar el estante."],
      ],
      scaffolds: {
        frames: [
          "Over 120 years ago, artisans wove this basket from ___ because ___.",
          "Although the basket is lightweight, it helped families ___ so that ___.",
        ],
        framesEs: [
          "Hace más de 120 años, los artesanos tejieron esta cesta de ___ porque ___.",
          "Aunque la cesta es liviana, ayudaba a las familias a ___ para que ___.",
        ],
        wordBank: ["cedar bark", "artisans", "soaked", "lightweight", "berries", "so", "although"],
      },
    },
    revise: {
      prompt: [
        "Read your plaque like a museum visitor. Combine two short ideas into one smoother sentence or add a precise word like soaked or lightweight.",
        "Lee tu placa como un visitante del museo. Combina dos ideas cortas en una oración más fluida o agrega una palabra precisa como soaked o lightweight.",
      ],
    },
    transfer: {
      id: "cur-g3-mus-transfer-v1",
      title: ["New Plaque Check: Clay Oil Lamp", "Nueva placa: Lámpara de barro"],
      passage:
        "This palm-sized clay lamp was fired 900 years ago. A linen wick sat in olive oil inside the spout to light evening rooms. The museum gift shop sells postcards of this lamp for two dollars.",
      prompt: ["Which detail belongs on the exhibit plaque?", "¿Qué detalle pertenece a la placa de exhibición?"],
      options: [
        { id: "tr-m-a", text: "A linen wick burned olive oil inside the spout to light evening rooms." },
        { id: "tr-m-b", text: "Postcards of the lamp cost two dollars in the gift shop." },
        { id: "tr-m-c", text: "The museum closes at five o'clock." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-m-a"],
        misconceptions: {
          "tr-m-b": { thinking: ["Gift shop prices are extra info, not a fact about how the ancient lamp worked.", "El precio de postales es información extra, no un dato de cómo funcionaba la lámpara."] },
          "tr-m-c": { thinking: ["Closing hours are not even in the passage and do not explain the artifact.", "El horario de cierre ni siquiera está en el texto ni explica el objeto."] },
        },
      },
      coach: {
        noticePrompt: ["Which sentence explains how the clay lamp actually worked?", "¿Qué oración explica cómo funcionaba realmente la lámpara de barro?"],
        hint: ["Skip the gift shop price and focus on the lamp's purpose.", "Omite el precio de la tienda y enfócate en el propósito de la lámpara."],
        scaffold: ["Linen wick + olive oil = how the lamp gave light (essential fact).", "Mecha de lino + aceite de oliva = cómo daba luz la lámpara (dato esencial)."],
        workedContrast: ["Contrast: Artifact purpose informs visitors; gift-shop pricing belongs on a store sign.", "Contraste: El propósito del objeto informa al visitante; el precio va en un letrero de tienda."],
      },
    },
    familyCopy: {
      practiced: ["Separated essential artifact facts from extra details to write a museum plaque.", "Separó datos esenciales de detalles extra para escribir una placa de museo."],
      revised: ["Improved sentence flow and added precise descriptive words for museum visitors.", "Mejoró la fluidez de las oraciones y agregó palabras descriptivas precisas."],
      languageMove: ["Selecting essential informational details and expanding sentences clearly.", "Seleccionar detalles informativos esenciales y expandir oraciones con claridad."],
      question: ["Why did you leave out the detail about dusting the shelf?", "¿Por qué dejaste fuera el detalle sobre limpiar el estante?"],
      offScreen: ["Pick one everyday object at home (like a teapot or tool) and invent a 2-sentence museum plaque explaining how it is made and used.", "Elijan un objeto cotidiano en casa (como una tetera o herramienta) e inventen una placa de museo de 2 oraciones explicando cómo está hecho y cómo se usa."],
    },
  },

  // ── 5. Water Conservation (Listening + Writing · Science · ELD-SC · Argue)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g3-water-conservation",
    band: "3-5",
    grades: ["3"],
    experienceMode: "investigation-studio",
    topicTags: ["science", "water", "conservation", "compare", "argue"],
    title: ["Water Conservation Audit", "Auditoría de conservación de agua"],
    topicTitle: ["Water Conservation", "Conservación del agua"],
    tagline: [
      "Listen to a school custodian's water check, compare two habits in a data table, and write a recommendation for your class.",
      "Escucha la revisión de agua del conserje escolar, compara dos hábitos en una tabla y escribe una recomendación para tu clase.",
    ],
    curiosityChip: ["Which daily habit saves the most gallons at school?", "¿Qué hábito diario ahorra más galones en la escuela?"],
    audience: ["Third-grade classmates and the school green club", "Compañeros de tercer grado y el club ecológico escolar"],
    languageMove: [
      "Compare numerical evidence and recommend a practical action using because and so",
      "Comparar evidencia numérica y recomendar una acción práctica usando because y so",
    ],
    keyUse: "Argue",
    domains: ["Listening", "Writing"],
    primaryMode: "write",
    skillId: "listening.comparisons",
    priorSkillId: "listening.supporting-details",
    nextSkillId: "writing.evidence",
    skillRationale: [
      "Catch exact gallon numbers while listening, compare two water-saving options, and back up your written recommendation with data.",
      "Capta cifras exactas de galones al escuchar, compara dos opciones de ahorro y respalda tu recomendación escrita con datos.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Supporting Details", "Escuchar: Detalles de apoyo"], href: "Listening" },
      next: { label: ["Writing Studio: Use Evidence", "Estudio de escritura: Usar evidencia"], href: "write" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-SC",
      keyLanguageUse: "Argue",
      interpretiveId: "ELD-SC.2-3.Argue.Interpretive",
      expressiveId: "ELD-SC.2-3.Argue.Expressive",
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
    promptId: "cur-g3-wat-v1",
    stateIds: ["g3-wat-start", "g3-wat-clues", "g3-wat-decide", "g3-wat-board", "g3-wat-note"],
    scaffoldIds: ["g3-wat-transcript", "g3-wat-frames", "g3-wat-bank"],
    textAlternative: [
      "Full readable audio script, water savings table, button-based board, and typed recommendation box.",
      "Transcripción completa legible, tabla de ahorro de agua, tablero con botones y cuadro escrito.",
    ],
    transferTaskId: "cur-g3-wat-transfer-v1",
    audienceStates: {
      start: ["Green Club: Comparing two water-saving ideas.", "Club ecológico: Comparando dos ideas de ahorro de agua."],
      clues: ["Green Club: Gallon savings logged from the audit.", "Club ecológico: Ahorro de galones registrado."],
      decide: ["Green Club: Strongest habit chosen with data.", "Club ecológico: Mejor hábito elegido con datos."],
      build: ["Green Club: Evidence board ready for class posters.", "Club ecológico: Tablero de evidencia listo para carteles."],
      explain: ["Green Club: Your class note is ready to revise.", "Club ecológico: Tu nota para la clase está lista para revisar."],
    },
    source: {
      kind: "audio-notes",
      sceneArt: "water",
      heading: ["Custodian Audio Check: Hallway Sinks & Refill Station", "Audio del conserje: Lavabos y estación de llenado"],
      intro: [
        "Listen to Mr. Brooks share two water checks from last week and inspect the gallon table below.",
        "Escucha al Sr. Brooks compartir dos mediciones de agua de la semana pasada y revisa la tabla de galones.",
      ],
      audioScript:
        "Hi third graders, this is Mr. Brooks. Last week we tested two ways to save water. First, when students turned off the tap while soaping their hands, our hallway sinks saved 45 gallons in one week. Second, fixing one dripping classroom faucet saved 110 gallons in that same week because a steady drip runs all night and all weekend.",
      dataTable: {
        caption: "Weekly School Water Audit",
        headers: ["Action Tested", "Gallons Saved / Week", "Why It Matters"],
        rows: [
          ["Turn off tap while soaping", "45 gallons", "Saves water during school hours"],
          ["Report & fix dripping faucet", "110 gallons", "Stops nonstop day-and-night waste"],
        ],
      },
      clues: [
        { id: "g3-w1", label: "Tap-off habit", detail: "Turning off the tap while soaping saved 45 gallons in one week.", kind: "evidence" },
        { id: "g3-w2", label: "Fixed drip", detail: "Fixing one dripping faucet saved 110 gallons in one week.", kind: "evidence" },
        { id: "g3-w3", label: "Why drips waste more", detail: "A dripping faucet runs all night and all weekend nonstop.", kind: "cause" },
      ],
    },
    decide: {
      prompt: ["Based on the weekly audit, which action should the Green Club make its TOP priority first?", "Según la auditoría semanal, ¿qué acción debe ser la PRIMERA prioridad del Club ecológico?"],
      options: [
        { id: "opt-drip", text: "Spotting and reporting dripping faucets first, because fixing one saved 110 gallons compared to 45." },
        { id: "opt-soap", text: "Stopping handwashing so no one uses the hallway sinks." },
        { id: "opt-same", text: "Both actions saved the exact same amount of water." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-drip"],
        misconceptions: {
          "opt-soap": { thinking: ["Skipping handwashing is unhealthy and was never suggested in the audit.", "Dejar de lavarse las manos no es saludable y nunca se sugirió en la auditoría."] },
          "opt-same": { thinking: ["Compare the two numbers in the table: 110 gallons is more than double 45 gallons.", "Compara los dos números de la tabla: 110 galones es más del doble que 45 galones."] },
        },
      },
      coach: {
        noticePrompt: ["Compare the two gallon numbers in the table. Which one is larger, and why?", "Compara los dos números de galones en la tabla. ¿Cuál es mayor y por qué?"],
        hint: ["110 gallons is much larger than 45 gallons.", "110 galones es mucho mayor que 45 galones."],
        scaffold: ["Fixing a drip saved 110 gallons because it runs all night and weekend. Tap-off saved 45 gallons.", "Arreglar una gotera ahorró 110 galones porque gotea toda la noche y el fin de semana. Cerrar la llave ahorró 45."],
        workedContrast: ["Contrast: Both habits help, so we should still turn off taps, yet fixing drips saves more than twice as much water.", "Contraste: Ambos hábitos ayudan, así que igual cerramos la llave, pero arreglar goteras ahorra más del doble."],
      },
    },
    build: {
      prompt: ["Sort each card into Larger Water Savings (110 gal) or Helpful Daily Habit (45 gal).", "Clasifica cada tarjeta en Mayor ahorro de agua (110 gal) o Hábito diario útil (45 gal)."],
      slots: [
        { id: "big", label: ["Larger Savings (110 gal)", "Mayor ahorro (110 gal)"] },
        { id: "daily", label: ["Helpful Daily Habit (45 gal)", "Hábito diario útil (45 gal)"] },
      ],
      items: [
        { id: "g3-wb1", text: "Report a dripping classroom faucet right away." },
        { id: "g3-wb2", text: "Stops water from wasting all night and all weekend." },
        { id: "g3-wb3", text: "Turn off the sink tap while lathering soap." },
      ],
      checkRule: { kind: "slots", accepted: { "g3-wb1": ["big"], "g3-wb2": ["big"], "g3-wb3": ["daily"] } },
      coach: {
        noticePrompt: ["Which two cards go with fixing a dripping faucet?", "¿Qué dos tarjetas corresponden a arreglar un grifo que gotea?"],
        hint: ["Drips run all night and weekend, which is why they save 110 gallons.", "Las goteras corren toda la noche y el fin de semana, por eso ahorran 110 galones."],
        scaffold: ["Report drip + runs all night = Larger Savings. Turn off tap while soaping = Helpful Daily Habit.", "Reportar gotera + corre toda la noche = Mayor ahorro. Cerrar llave con jabón = Hábito diario útil."],
        workedContrast: ["Contrast: Grouping evidence under each action makes your recommendation easy to compare.", "Contraste: Agrupar la evidencia bajo cada acción facilita comparar tu recomendación."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a short recommendation for your class Green Club. Compare the two gallon totals and explain why reporting drips should come first (even while we still turn off taps).",
        "Escribe una recomendación corta para el Club ecológico de tu clase. Compara los dos totales de galones y explica por qué reportar goteras va primero (aunque sigamos cerrando las llaves).",
      ],
      connectors: ["because", "although", "while", "so"],
      evidenceTerms: ["110", "45", "gallons", "dripping", "faucet", "night", "weekend", "tap"],
      checklist: [
        ["I stated a clear recommendation for the Green Club.", "Indiqué una recomendación clara para el Club ecológico."],
        ["I compared both gallon numbers (110 and 45) from the audit.", "Comparé ambas cifras de galones (110 y 45) de la auditoría."],
        ["I used a connector such as because, although, or while.", "Usé un conector como because, although o while."],
      ],
      scaffolds: {
        frames: [
          "Although turning off the tap saves ___ gallons, the evidence shows we should report drips first because ___.",
          "The evidence suggests fixing drips is our top step because it saves ___ gallons while ___.",
        ],
        framesEs: [
          "Aunque cerrar la llave ahorra ___ galones, la evidencia muestra que debemos reportar goteras primero porque ___.",
          "La evidencia sugiere que arreglar goteras es nuestro primer paso porque ahorra ___ galones mientras que ___.",
        ],
        wordBank: ["although", "because", "110 gallons", "45 gallons", "dripping faucet", "nonstop", "recommend"],
      },
    },
    revise: {
      prompt: [
        "Check your recommendation. Add the reason drips waste so much water (all night and all weekend) to strengthen your argument.",
        "Revisa tu recomendación. Agrega la razón por la que las goteras desperdician tanta agua (toda la noche y el fin de semana) para fortalecer tu argumento.",
      ],
    },
    transfer: {
      id: "cur-g3-wat-transfer-v1",
      title: ["New Audit Check: School Garden Hose", "Nueva auditoría: Manguera del jardín"],
      passage:
        "Watering the garden at noon lost 30 gallons to hot-sun evaporation. Watering at 7:30 a.m. with a mulch cover lost only 5 gallons, saving 25 gallons each session.",
      prompt: ["Which recommendation is best supported by the garden water check?", "¿Qué recomendación está mejor respaldada por la medición del jardín?"],
      options: [
        { id: "tr-w-a", text: "Water at 7:30 a.m. with mulch because it saves 25 gallons compared to noon watering." },
        { id: "tr-w-b", text: "Water at noon because plants prefer hot sunshine." },
        { id: "tr-w-c", text: "Stop watering the garden completely." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-w-a"],
        misconceptions: {
          "tr-w-b": { thinking: ["Noon watering lost 30 gallons to evaporation, wasting the most water.", "Regar al mediodía perdió 30 galones por evaporación, desperdiciando más agua."] },
          "tr-w-c": { thinking: ["Stopping watering would harm the plants; the goal is saving water while keeping plants healthy.", "Dejar de regar dañaría las plantas; la meta es ahorrar agua manteniéndolas sanas."] },
        },
      },
      coach: {
        noticePrompt: ["Compare the water lost at noon (30 gallons) with 7:30 a.m. (5 gallons).", "Compara el agua perdida al mediodía (30 galones) con las 7:30 a.m. (5 galones)."],
        hint: ["Pick the option that cites the 25-gallon savings.", "Elige la opción que cita el ahorro de 25 galones."],
        scaffold: ["30 gallons lost at noon vs. 5 gallons at 7:30 a.m. = 25 gallons saved each session.", "30 galones perdidos al mediodía vs. 5 a las 7:30 a.m. = 25 galones ahorrados por sesión."],
        workedContrast: ["Contrast: Using exact audit numbers turns an opinion into an evidence-based recommendation.", "Contraste: Usar cifras exactas de la auditoría convierte una opinión en una recomendación con evidencia."],
      },
    },
    familyCopy: {
      practiced: ["Compared water-audit numbers from an audio report and wrote a class recommendation.", "Comparó cifras de una auditoría de agua y escribió una recomendación para la clase."],
      revised: ["Added the nonstop night-and-weekend cause to strengthen the written argument.", "Agregó la causa continua de noche y fin de semana para fortalecer el argumento escrito."],
      languageMove: ["Using although and because to compare two options and recommend the stronger one.", "Usar although y because para comparar dos opciones y recomendar la más sólida."],
      question: ["Why did fixing one dripping faucet save more water than turning off taps?", "¿Por qué arreglar un solo grifo que gotea ahorró más agua que cerrar las llaves?"],
      offScreen: ["Check sinks or outdoor spigots at home together and talk about one water-saving habit your family can try.", "Revisen juntos los grifos de casa y hablen sobre un hábito de ahorro de agua que puedan probar."],
    },
  },

  // ── 6. Map Detectives (Reading + Speaking · Social Studies · ELD-SS · Explain)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g3-map-detectives",
    band: "3-5",
    grades: ["3"],
    experienceMode: "investigation-studio",
    topicTags: ["social-studies", "maps", "routes", "compare", "explain"],
    title: ["Map Detectives Route Brief", "Informe de rutas: Detectives de mapas"],
    topicTitle: ["Map Detectives", "Detectives de mapas"],
    tagline: [
      "Compare two walking routes on a town map key, sort route features, and explain the safest path to the library.",
      "Compara dos rutas a pie en la leyenda de un mapa, clasifica sus rasgos y explica el camino más seguro a la biblioteca.",
    ],
    curiosityChip: ["Is the shorter path always the safest path?", "¿El camino más corto siempre es el más seguro?"],
    audience: ["A visiting class walking to the public library", "Una clase visitante que camina a la biblioteca pública"],
    languageMove: [
      "Compare two routes using map evidence and explain trade-offs with although and because",
      "Comparar dos rutas con evidencia de mapa y explicar ventajas usando although y because",
    ],
    keyUse: "Explain",
    domains: ["Reading", "Speaking"],
    primaryMode: "speak",
    skillId: "reading.compare-sources",
    priorSkillId: "reading.literal-retrieval",
    nextSkillId: "speaking.reasoning",
    skillRationale: [
      "Read map-key details accurately, compare two walking routes, and explain your reasoning aloud to visiting students.",
      "Lee los detalles de la leyenda con precisión, compara dos rutas a pie y explica tu razonamiento en voz alta a estudiantes visitantes.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Explicit Details", "Leer: Detalles explícitos"], href: "reading-room" },
      next: { label: ["Speaking Studio: Explain Reasoning", "Estudio oral: Explicar razonamiento"], href: "speak" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-SS",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SS.2-3.Explain.Interpretive",
      expressiveId: "ELD-SS.2-3.Explain.Expressive",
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
    promptId: "cur-g3-map-v1",
    stateIds: ["g3-map-start", "g3-map-clues", "g3-map-decide", "g3-map-board", "g3-map-brief"],
    scaffoldIds: ["g3-map-frames", "g3-map-bank"],
    textAlternative: [
      "Readable route descriptions, map comparison table, button-based board, and typed speaking option.",
      "Descripciones legibles de rutas, tabla comparativa del mapa, tablero con botones y opción escrita.",
    ],
    transferTaskId: "cur-g3-map-transfer-v1",
    audienceStates: {
      start: ["Walking Group: Comparing Cedar Path and Pine Street.", "Grupo caminante: Comparando el Sendero Cedar y la calle Pine."],
      clues: ["Walking Group: Map symbols and crossings checked.", "Grupo caminante: Símbolos y cruces revisados."],
      decide: ["Walking Group: Safest library route selected.", "Grupo caminante: Ruta más segura a la biblioteca elegida."],
      build: ["Walking Group: Route trade-offs organized.", "Grupo caminante: Ventajas y límites de rutas organizados."],
      explain: ["Walking Group: Spoken directions ready to polish.", "Grupo caminante: Indicaciones orales listas para pulir."],
    },
    source: {
      kind: "two-summaries",
      sceneArt: "map",
      heading: ["Town Map Notes: School to Public Library", "Notas del mapa: De la escuela a la biblioteca"],
      intro: [
        "Read both route descriptions from the town map key and inspect the comparison table.",
        "Lee ambas descripciones de ruta de la leyenda del mapa y revisa la tabla comparativa.",
      ],
      passages: [
        {
          title: "Route 1: Pine Street Shortcut",
          text: "Pine Street is 3 blocks long (6 minutes). The map key shows a broken sidewalk on the east side and an unmarked highway crossing with no traffic light.",
        },
        {
          title: "Route 2: Cedar Park Path",
          text: "Cedar Park Path is 4 blocks long (8 minutes). The map key shows a wide paved trail, a footbridge over the creek, and a marked crosswalk with a walk signal.",
        },
      ],
      dataTable: {
        caption: "Map Key Route Comparison",
        headers: ["Route", "Walk Time", "Sidewalk / Path", "Crossing"],
        rows: [
          ["Pine Street", "6 minutes", "Broken sidewalk", "No light or crosswalk"],
          ["Cedar Park Path", "8 minutes", "Wide paved trail", "Marked crosswalk + signal"],
        ],
      },
      clues: [
        { id: "g3-mp1", label: "Time difference", detail: "Cedar Park Path takes only 2 minutes longer than Pine Street (8 min vs. 6 min).", kind: "comparison" },
        { id: "g3-mp2", label: "Pine Street hazard", detail: "Pine Street has a broken sidewalk and an unmarked crossing without a traffic light.", kind: "risk" },
        { id: "g3-mp3", label: "Cedar Path safety", detail: "Cedar Park Path has a wide paved trail and a marked crosswalk with a walk signal.", kind: "benefit" },
      ],
    },
    decide: {
      prompt: ["Which route best fits a class of 24 third graders walking to the library?", "¿Qué ruta conviene mejor a una clase de 24 estudiantes de tercer grado que caminan a la biblioteca?"],
      options: [
        { id: "opt-cedar", text: "Cedar Park Path, because it has a wide trail and a marked walk signal for only 2 extra minutes." },
        { id: "opt-pine", text: "Pine Street, because saving 2 minutes is more important than having a crosswalk." },
        { id: "opt-bus", text: "Take a ferry across the creek because there is no bridge." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-cedar"],
        misconceptions: {
          "opt-pine": { thinking: ["Crossing a highway with no light or crosswalk puts 24 students at risk.", "Cruzar una carretera sin semáforo ni paso peatonal pone en riesgo a 24 estudiantes."] },
          "opt-bus": { thinking: ["Check the Cedar Park Path note: there is already a footbridge over the creek.", "Revisa la nota del Sendero Cedar: ya existe un puente peatonal sobre el arroyo."] },
        },
      },
      coach: {
        noticePrompt: ["Compare the 2-minute time difference with the safety features in the map key.", "Compara la diferencia de 2 minutos con las medidas de seguridad de la leyenda."],
        hint: ["Look at the Crossing column in the table.", "Mira la columna Crossing en la tabla."],
        scaffold: ["Pine Street = broken sidewalk + no crosswalk. Cedar Park Path = wide trail + walk signal (+2 min).", "Calle Pine = acera rota + sin cruce. Sendero Cedar = sendero ancho + señal peatonal (+2 min)."],
        workedContrast: ["Contrast: A shorter distance is not better if the map key warns of an unmarked crossing.", "Contraste: Una distancia más corta no es mejor si la leyenda advierte un cruce sin señal."],
      },
    },
    build: {
      prompt: ["Sort each map clue into Pine Street Risk or Cedar Park Safety Feature.", "Clasifica cada pista del mapa en Riesgo de calle Pine o Seguridad de Sendero Cedar."],
      slots: [
        { id: "risk", label: ["Pine Street Risk", "Riesgo de calle Pine"] },
        { id: "safe", label: ["Cedar Park Safety", "Seguridad de Sendero Cedar"] },
      ],
      items: [
        { id: "g3-mpb1", text: "Unmarked highway crossing with no traffic light." },
        { id: "g3-mpb2", text: "Wide paved trail with a footbridge over the creek." },
        { id: "g3-mpb3", text: "Marked crosswalk with a walk signal." },
      ],
      checkRule: { kind: "slots", accepted: { "g3-mpb1": ["risk"], "g3-mpb2": ["safe"], "g3-mpb3": ["safe"] } },
      coach: {
        noticePrompt: ["Which card describes a hazard on Pine Street?", "¿Qué tarjeta describe un peligro en la calle Pine?"],
        hint: ["Unmarked highway crossing with no light is a safety risk.", "Un cruce sin marcar ni semáforo es un riesgo de seguridad."],
        scaffold: ["No traffic light = Pine Street Risk. Wide trail + marked crosswalk = Cedar Park Safety.", "Sin semáforo = Riesgo calle Pine. Sendero ancho + cruce marcado = Seguridad Sendero Cedar."],
        workedContrast: ["Contrast: Naming both the risk you avoid and the safety feature you gain makes directions persuasive.", "Contraste: Nombrar tanto el riesgo que evitas como la seguridad que ganas hace más convincentes las indicaciones."],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Explain to the visiting class which route to walk to the library. Mention the walk time trade-off and cite at least two map-key features.",
        "Explica a la clase visitante qué ruta caminar a la biblioteca. Menciona la diferencia de tiempo y cita al menos dos datos de la leyenda del mapa.",
      ],
      connectors: ["although", "because", "while", "so"],
      evidenceTerms: ["Cedar Park", "Pine Street", "8 minutes", "6 minutes", "crosswalk", "signal", "wide trail", "broken sidewalk"],
      checklist: [
        ["I named Cedar Park Path as the safer route.", "Nombré el Sendero Cedar Park como la ruta más segura."],
        ["I acknowledged that it takes 2 minutes longer using although or while.", "Reconocí que toma 2 minutos más usando although o while."],
        ["I cited two map-key features (such as crosswalk, walk signal, or broken sidewalk).", "Cité dos rasgos de la leyenda (como cruce, señal peatonal o acera rota)."],
      ],
      scaffolds: {
        frames: [
          "Although Cedar Park Path takes ___, the map shows it is safer because ___.",
          "Both routes go to the library, but Cedar Park Path has ___ while Pine Street has ___.",
        ],
        framesEs: [
          "Aunque el Sendero Cedar Park toma ___, el mapa muestra que es más seguro porque ___.",
          "Ambas rutas van a la biblioteca, pero el Sendero Cedar Park tiene ___ mientras que la calle Pine tiene ___.",
        ],
        wordBank: ["although", "because", "map key", "crosswalk", "walk signal", "broken sidewalk", "safer"],
      },
    },
    revise: {
      prompt: [
        "Check your spoken directions. Add one detail from the map key that explains why the class should avoid Pine Street.",
        "Revisa tus indicaciones orales. Agrega un detalle de la leyenda que explique por qué la clase debe evitar la calle Pine.",
      ],
    },
    transfer: {
      id: "cur-g3-map-transfer-v1",
      title: ["New Map Check: Bike Trail to the Park", "Nuevo mapa: Ciclovía al parque"],
      passage:
        "Oak Bike Lane is 1 mile long, runs along a flat parkway, and has painted barriers separating bikes from cars. Hill Road is 0.8 miles long, has a steep blind curve, and has no bike lane.",
      prompt: ["Which detail best justifies choosing Oak Bike Lane for young riders?", "¿Qué detalle justifica mejor elegir la ciclovía Oak para ciclistas jóvenes?"],
      options: [
        { id: "tr-mp-a", text: "Oak Bike Lane is flat and has painted barriers separating bikes from cars." },
        { id: "tr-mp-b", text: "Hill Road is 0.2 miles shorter." },
        { id: "tr-mp-c", text: "Both streets start near the park." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-mp-a"],
        misconceptions: {
          "tr-mp-b": { thinking: ["Being slightly shorter does not make a steep blind curve without a bike lane safe.", "Ser un poco más corta no hace segura una curva ciega sin ciclovía."] },
          "tr-mp-c": { thinking: ["Starting near the park is shared by both routes and does not show which is safer.", "Empezar cerca del parque es igual en ambas rutas y no muestra cuál es más segura."] },
        },
      },
      coach: {
        noticePrompt: ["What map feature protects young riders from cars?", "¿Qué rasgo del mapa protege a los ciclistas jóvenes de los autos?"],
        hint: ["Look for the detail about painted barriers and a flat road.", "Busca el detalle sobre barreras pintadas y camino plano."],
        scaffold: ["Flat parkway + painted barriers = safer route for young riders.", "Avenida plana + barreras pintadas = ruta más segura para ciclistas jóvenes."],
        workedContrast: ["Contrast: Safety features outweigh a tiny distance difference for group travel.", "Contraste: Las medidas de seguridad pesan más que una pequeña diferencia de distancia."],
      },
    },
    familyCopy: {
      practiced: ["Compared two walking routes using a map key and explained the safest choice.", "Comparó dos rutas a pie usando la leyenda de un mapa y explicó la opción más segura."],
      revised: ["Added a specific map-key hazard from the rejected route to make the explanation stronger.", "Agregó un peligro específico de la ruta descartada para fortalecer la explicación."],
      languageMove: ["Using although and because to explain a practical trade-off.", "Usar although y because para explicar una ventaja frente a un límite."],
      question: ["Why was the 8-minute path better than the 6-minute shortcut?", "¿Por qué el camino de 8 minutos fue mejor que el atajo de 6 minutos?"],
      offScreen: ["Look at a local park map or neighborhood walk together and point out two safety clues (crosswalks, ramps, or shade).", "Miren un mapa del parque o caminen por el vecindario y señalen dos pistas de seguridad (cruces, rampas o sombra)."],
    },
  },

  // ── 7. Community Garden (Reading + Writing · Math · ELD-MA · Explain)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g3-community-garden",
    band: "3-5",
    grades: ["3"],
    experienceMode: "investigation-studio",
    topicTags: ["math", "garden", "area", "compare", "explain"],
    title: ["Community Garden Bed Planner", "Planificador de canteros del jardín comunitario"],
    topicTitle: ["Community Garden", "Jardín comunitario"],
    tagline: [
      "Compare two rectangular garden bed plans using area and perimeter data, then explain which bed fits more vegetable squares.",
      "Compara dos planos rectangulares de canteros usando datos de área y perímetro, y explica cuál aloja más cuadros de verduras.",
    ],
    curiosityChip: ["Can two beds use the same wood border but hold different plant space?", "¿Pueden dos canteros usar el mismo borde de madera pero tener distinto espacio de siembra?"],
    audience: ["The weekend community garden volunteers", "Los voluntarios del jardín comunitario de fin de semana"],
    languageMove: [
      "Explain a mathematical comparison using precise measurement words (area, perimeter, square feet)",
      "Explicar una comparación matemática usando palabras precisas de medida (área, perímetro, pies cuadrados)",
    ],
    keyUse: "Explain",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "writing.explain-evidence",
    priorSkillId: "reading.evidence",
    nextSkillId: "writing.vocabulary",
    skillRationale: [
      "Pull exact measurements from a math table, explain how the area proves which bed holds more plants, and use precise math words.",
      "Extrae medidas exactas de una tabla matemática, explica cómo el área demuestra qué cantero alberga más plantas y usa vocabulario matemático preciso.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Locate Evidence", "Leer: Ubicar evidencia"], href: "reading-room" },
      next: { label: ["Writing Studio: Academic Vocabulary", "Estudio de escritura: Vocabulario académico"], href: "write" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-MA",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-MA.2-3.Explain.Interpretive",
      expressiveId: "ELD-MA.2-3.Explain.Expressive",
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
    promptId: "cur-g3-gar-v1",
    stateIds: ["g3-gar-start", "g3-gar-clues", "g3-gar-decide", "g3-gar-board", "g3-gar-plan"],
    scaffoldIds: ["g3-gar-frames", "g3-gar-bank"],
    textAlternative: [
      "Readable garden blueprint notes, measurement table, button-based board, and typed explanation box.",
      "Notas legibles de planos de jardín, tabla de medidas, tablero con botones y cuadro escrito.",
    ],
    transferTaskId: "cur-g3-gar-transfer-v1",
    audienceStates: {
      start: ["Garden Crew: Has 20 feet of wood border for one new bed.", "Equipo del jardín: Tiene 20 pies de madera para un cantero nuevo."],
      clues: ["Garden Crew: Perimeter and area measurements checked.", "Equipo del jardín: Medidas de perímetro y área revisadas."],
      decide: ["Garden Crew: Best bed shape selected with math proof.", "Equipo del jardín: Mejor forma elegida con prueba matemática."],
      build: ["Garden Crew: Math clues sorted by perimeter vs. area.", "Equipo del jardín: Pistas ordenadas por perímetro vs. área."],
      explain: ["Garden Crew: Your blueprint note is ready for revision.", "Equipo del jardín: Tu nota de plano está lista para revisar."],
    },
    source: {
      kind: "informational-brief",
      sceneArt: "pollinator",
      heading: ["Blueprint Notes: Two 20-Foot Border Designs", "Notas de plano: Dos diseños con borde de 20 pies"],
      intro: [
        "Volunteers have 20 feet of cedar boards to build one rectangular raised bed. Each tomato plant needs 1 square foot of soil.",
        "Los voluntarios tienen 20 pies de tablas de cedro para construir un cantero rectangular. Cada planta de tomate necesita 1 pie cuadrado de tierra.",
      ],
      passages: [
        {
          title: "Design A (Long & Narrow) vs. Design B (Wide & Square-Like)",
          text: "Design A measures 2 feet wide by 8 feet long. Its perimeter is 2 + 8 + 2 + 8 = 20 feet, and its planting area is 2 × 8 = 16 square feet. Design B measures 4 feet wide by 6 feet long. Its perimeter is 4 + 6 + 4 + 6 = 20 feet, and its planting area is 4 × 6 = 24 square feet.",
        },
      ],
      dataTable: {
        caption: "Raised Bed Measurement Comparison",
        headers: ["Design", "Dimensions", "Perimeter (Border)", "Area (Planting Space)"],
        rows: [
          ["Design A", "2 ft × 8 ft", "20 feet", "16 square feet"],
          ["Design B", "4 ft × 6 ft", "20 feet", "24 square feet"],
        ],
      },
      clues: [
        { id: "g3-g1", label: "Same wood border", detail: "Both Design A and Design B have a perimeter of 20 feet.", kind: "shared" },
        { id: "g3-g2", label: "Design A area", detail: "Design A (2 ft × 8 ft) gives 16 square feet of planting space.", kind: "evidence" },
        { id: "g3-g3", label: "Design B area", detail: "Design B (4 ft × 6 ft) gives 24 square feet — 8 more plant squares than Design A.", kind: "evidence" },
      ],
    },
    decide: {
      prompt: ["Which design gives volunteers more room for tomato plants using the exact same 20 feet of wood?", "¿Qué diseño da más espacio para plantas de tomate usando exactamente los mismos 20 pies de madera?"],
      options: [
        { id: "opt-b", text: "Design B (4 ft × 6 ft), because its area is 24 square feet instead of 16 square feet." },
        { id: "opt-a", text: "Design A (2 ft × 8 ft), because 8 feet is longer than 6 feet." },
        { id: "opt-eq", text: "Both designs hold the same number of plants because both have a 20-foot perimeter." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-b"],
        misconceptions: {
          "opt-a": { thinking: ["Looking only at the longest side ignores how narrow the bed is; multiply length × width for area.", "Mirar solo el lado más largo ignora qué tan angosto es; multiplica largo × ancho para el área."] },
          "opt-eq": { thinking: ["Equal perimeters do not mean equal areas! Compare 16 square feet and 24 square feet.", "¡Perímetros iguales no significan áreas iguales! Compara 16 pies cuadrados y 24 pies cuadrados."] },
        },
      },
      coach: {
        noticePrompt: ["Which measurement tells how many 1-square-foot tomato plants fit inside: perimeter or area?", "¿Qué medida indica cuántas plantas de 1 pie cuadrado caben adentro: perímetro o área?"],
        hint: ["Check the Area column: 24 square feet vs. 16 square feet.", "Revisa la columna Area: 24 pies cuadrados vs. 16 pies cuadrados."],
        scaffold: ["Both use 20 ft of wood (perimeter), but Design B has 24 sq ft of soil while Design A has 16 sq ft.", "Ambos usan 20 pies de madera (perímetro), pero el Diseño B tiene 24 pies cuadrados y el A tiene 16."],
        workedContrast: ["Contrast: Perimeter measures the outside wood border; area measures the inside soil space.", "Contraste: El perímetro mide el borde exterior de madera; el área mide el espacio interior de tierra."],
      },
    },
    build: {
      prompt: ["Sort each math fact into Perimeter (Outside Border) or Area (Inside Planting Space).", "Clasifica cada dato matemático en Perímetro (Borde exterior) o Área (Espacio interior)."],
      slots: [
        { id: "perim", label: ["Perimeter (Border)", "Perímetro (Borde)"] },
        { id: "area", label: ["Area (Planting Space)", "Área (Espacio de siembra)"] },
      ],
      items: [
        { id: "g3-gb1", text: "Both beds use 20 feet of cedar boards around the outside." },
        { id: "g3-gb2", text: "Design A holds 16 square feet of soil (2 × 8)." },
        { id: "g3-gb3", text: "Design B holds 24 square feet of soil (4 × 6)." },
      ],
      checkRule: { kind: "slots", accepted: { "g3-gb1": ["perim"], "g3-gb2": ["area"], "g3-gb3": ["area"] } },
      coach: {
        noticePrompt: ["Which card measures around the outside, and which cards measure the space inside?", "¿Qué tarjeta mide alrededor del exterior y cuáles miden el espacio interior?"],
        hint: ["Square feet always measures area.", "Los pies cuadrados siempre miden el área."],
        scaffold: ["20 feet around outside = Perimeter. 16 sq ft and 24 sq ft = Area.", "20 pies alrededor = Perímetro. 16 pies² y 24 pies² = Área."],
        workedContrast: ["Contrast: Confusing feet (border) with square feet (soil space) leads to picking the wrong bed.", "Contraste: Confundir pies (borde) con pies cuadrados (tierra) lleva a elegir el cantero equivocado."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a clear 2-3 sentence note to the garden volunteers explaining why Design B is the better choice. Use the words perimeter, area, and square feet.",
        "Escribe una nota clara de 2 o 3 oraciones para los voluntarios explicando por qué el Diseño B es la mejor opción. Usa las palabras perimeter, area y square feet.",
      ],
      connectors: ["although", "because", "while", "so"],
      evidenceTerms: ["perimeter", "area", "20", "24", "16", "square feet", "Design B", "8 more"],
      checklist: [
        ["I stated that both designs have the same 20-foot perimeter.", "Indiqué que ambos diseños tienen el mismo perímetro de 20 pies."],
        ["I compared the two areas (24 square feet vs. 16 square feet).", "Comparé las dos áreas (24 pies cuadrados vs. 16 pies cuadrados)."],
        ["I explained why Design B fits more tomato plants using because or although.", "Expliqué por qué el Diseño B aloja más plantas usando because o although."],
      ],
      scaffolds: {
        frames: [
          "Although both designs have a perimeter of ___, Design B is better because its area is ___ square feet.",
          "Design B gives ___ more square feet of planting space than Design A, so volunteers can plant ___.",
        ],
        framesEs: [
          "Aunque ambos diseños tienen un perímetro de ___, el Diseño B es mejor porque su área es de ___ pies cuadrados.",
          "El Diseño B ofrece ___ pies cuadrados más que el Diseño A, así que los voluntarios pueden sembrar ___.",
        ],
        wordBank: ["perimeter", "area", "square feet", "although", "because", "24", "16", "more space"],
      },
    },
    revise: {
      prompt: [
        "Reread your math explanation. Add the exact difference (8 more square feet) to show volunteers how much extra planting room Design B adds.",
        "Relee tu explicación matemática. Agrega la diferencia exacta (8 pies cuadrados más) para mostrar cuánto espacio extra da el Diseño B.",
      ],
    },
    transfer: {
      id: "cur-g3-gar-transfer-v1",
      title: ["New Blueprint Check: Herb Box", "Nuevo plano: Caja de hierbas"],
      passage:
        "Two herb boxes each use 16 feet of border wood. Box 1 is 2 ft × 6 ft (area 12 sq ft). Box 2 is 4 ft × 4 ft (area 16 sq ft).",
      prompt: ["Which math explanation correctly compares the two herb boxes?", "¿Qué explicación matemática compara correctamente ambas cajas de hierbas?"],
      options: [
        { id: "tr-g-a", text: "Both boxes have a 16-foot perimeter, but Box 2 has a larger area of 16 square feet." },
        { id: "tr-g-b", text: "Box 1 has a larger area because 6 feet is longer than 4 feet." },
        { id: "tr-g-c", text: "Box 2 uses more wood because its area is larger." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-g-a"],
        misconceptions: {
          "tr-g-b": { thinking: ["Check the product: 2 × 6 = 12 square feet, which is smaller than 4 × 4 = 16 square feet.", "Revisa el producto: 2 × 6 = 12 pies cuadrados, que es menor que 4 × 4 = 16 pies cuadrados."] },
          "tr-g-c": { thinking: ["Both boxes use the exact same 16 feet of border wood.", "Ambas cajas usan exactamente los mismos 16 pies de madera."] },
        },
      },
      coach: {
        noticePrompt: ["Compare the areas of Box 1 (12 sq ft) and Box 2 (16 sq ft).", "Compara las áreas de la Caja 1 (12 pies²) y la Caja 2 (16 pies²)."],
        hint: ["Both use 16 feet of border, so look for the box with the larger square-foot area.", "Ambas usan 16 pies de borde, así que busca la caja con mayor área en pies cuadrados."],
        scaffold: ["Box 1 = 12 sq ft. Box 2 = 16 sq ft. Box 2 fits 4 more square feet of herbs.", "Caja 1 = 12 pies². Caja 2 = 16 pies². La Caja 2 tiene 4 pies cuadrados más."],
        workedContrast: ["Contrast: Same border wood (perimeter) can surround very different soil spaces (area).", "Contraste: La misma madera de borde (perímetro) puede rodear espacios de tierra (área) muy distintos."],
      },
    },
    familyCopy: {
      practiced: ["Used area and perimeter measurements to compare two community garden bed designs.", "Usó medidas de área y perímetro para comparar dos diseños de canteros comunitarios."],
      revised: ["Added the exact 8-square-foot difference to make the math explanation clearer.", "Agregó la diferencia exacta de 8 pies cuadrados para aclarar la explicación matemática."],
      languageMove: ["Using math vocabulary (perimeter, area, square feet) with although and because.", "Usar vocabulario matemático (perímetro, área, pies cuadrados) con although y because."],
      question: ["How can two rectangles use the same 20 feet of wood but hold different numbers of plants?", "¿Cómo pueden dos rectángulos usar los mismos 20 pies de madera pero alojar distinto número de plantas?"],
      offScreen: ["Use a loop of string on a table to make a skinny rectangle and a square-like rectangle; notice which shape holds more coins inside.", "Usen un lazo de hilo sobre la mesa para formar un rectángulo angosto y uno casi cuadrado; observen cuál guarda más monedas adentro."],
    },
  },

  // ── 8. Forces and Motion (Listening + Speaking · Science · ELD-SC · Explain)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g3-forces-and-motion",
    band: "3-5",
    grades: ["3"],
    experienceMode: "investigation-studio",
    topicTags: ["science", "forces", "motion", "friction", "cause-effect"],
    title: ["Forces and Motion Ramp Lab", "Laboratorio de rampas: Fuerzas y movimiento"],
    topicTitle: ["Forces and Motion", "Fuerzas y movimiento"],
    tagline: [
      "Listen to a ramp-test recording, check how far the toy cart rolled on three surfaces, and explain how friction caused the change.",
      "Escucha una grabación de prueba en rampa, revisa qué tan lejos rodó el carrito en tres superficies y explica cómo la fricción causó el cambio.",
    ],
    curiosityChip: ["Why did the cart stop so quickly on the carpet strip?", "¿Por qué se detuvo tan rápido el carrito sobre la alfombra?"],
    audience: ["Lab partners preparing for the science showcase", "Compañeros de laboratorio preparando la feria de ciencias"],
    languageMove: [
      "Explain a scientific cause-and-effect relationship using because, as a result, and caused",
      "Explicar una relación científica de causa y efecto usando because, as a result y caused",
    ],
    keyUse: "Explain",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "listening.cause-effect",
    priorSkillId: "listening.supporting-details",
    nextSkillId: "speaking.reasoning",
    skillRationale: [
      "Catch exact distance measurements in lab audio, link surface texture to friction, and explain cause and effect clearly aloud.",
      "Capta distancias exactas en el audio del laboratorio, relaciona la textura con la fricción y explica causa y efecto claramente en voz alta.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Supporting Details", "Escuchar: Detalles de apoyo"], href: "Listening" },
      next: { label: ["Speaking Studio: Explain Reasoning", "Estudio oral: Explicar razonamiento"], href: "speak" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-SC",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SC.2-3.Explain.Interpretive",
      expressiveId: "ELD-SC.2-3.Explain.Expressive",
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
    promptId: "cur-g3-for-v1",
    stateIds: ["g3-for-start", "g3-for-clues", "g3-for-decide", "g3-for-board", "g3-for-brief"],
    scaffoldIds: ["g3-for-transcript", "g3-for-frames", "g3-for-bank"],
    textAlternative: [
      "Full readable lab audio transcript, distance table, button-based board, and typed speaking option.",
      "Transcripción completa del laboratorio, tabla de distancias, tablero con botones y opción escrita.",
    ],
    transferTaskId: "cur-g3-for-transfer-v1",
    audienceStates: {
      start: ["Lab Table 2: Reviewing three ramp trials.", "Mesa de laboratorio 2: Revisando tres pruebas de rampa."],
      clues: ["Lab Table 2: Distance and surface clues recorded.", "Mesa de laboratorio 2: Pistas de distancia y superficie registradas."],
      decide: ["Lab Table 2: Cause of stopping distance confirmed.", "Mesa de laboratorio 2: Causa de la distancia confirmada."],
      build: ["Lab Table 2: Cause-and-effect cards matched.", "Mesa de laboratorio 2: Tarjetas de causa y efecto emparejadas."],
      explain: ["Lab Table 2: Showcase explanation ready to polish.", "Mesa de laboratorio 2: Explicación lista para pulir."],
    },
    source: {
      kind: "audio-notes",
      sceneArt: "forces",
      heading: ["Ramp Lab Audio: Same Ramp, Three Surfaces", "Audio del laboratorio: Misma rampa, tres superficies"],
      intro: [
        "Listen to Devon and Priya report their ramp test, check the distance table, and inspect at least two clues.",
        "Escucha a Devon y Priya reportar su prueba de rampa, revisa la tabla de distancias e inspecciona al menos dos pistas.",
      ],
      audioScript:
        "Lab report from Table 2. We kept the ramp height at 3 books for every trial and let the same toy cart roll without pushing it. On smooth tile, the cart rolled 90 centimeters. On painted wood, it rolled 62 centimeters. On rough carpet, the bumpy fibers pushed back against the wheels with strong friction, so the cart stopped after only 24 centimeters.",
      dataTable: {
        caption: "Toy Cart Roll Distance (Same 3-Book Ramp)",
        headers: ["Floor Surface", "Texture", "Distance Rolled"],
        rows: [
          ["Smooth tile", "Very smooth", "90 cm"],
          ["Painted wood", "Slightly textured", "62 cm"],
          ["Rough carpet", "Bumpy fibers", "24 cm"],
        ],
      },
      clues: [
        { id: "g3-f1", label: "Fair test control", detail: "The team kept the ramp at 3 books high and used the same cart without pushing.", kind: "control" },
        { id: "g3-f2", label: "Smooth tile roll", detail: "On smooth tile, low friction let the cart roll 90 centimeters.", kind: "evidence" },
        { id: "g3-f3", label: "Rough carpet stop", detail: "Bumpy carpet fibers created strong friction, stopping the cart at 24 centimeters.", kind: "cause" },
      ],
    },
    decide: {
      prompt: ["What caused the cart to travel only 24 centimeters on the carpet?", "¿Qué causó que el carrito avanzara solo 24 centímetros sobre la alfombra?"],
      options: [
        { id: "opt-fric", text: "The bumpy carpet fibers created strong friction that pushed back against the wheels." },
        { id: "opt-ramp", text: "The team lowered the ramp to 1 book for the carpet trial." },
        { id: "opt-cart", text: "The cart grew heavier on the carpet trial." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-fric"],
        misconceptions: {
          "opt-ramp": { thinking: ["The lab report states they kept the ramp at 3 books for every trial.", "El informe indica que mantuvieron la rampa a 3 libros en todas las pruebas."] },
          "opt-cart": { thinking: ["The cart stayed the same; only the floor surface changed.", "El carrito fue el mismo; solo cambió la superficie del piso."] },
        },
      },
      coach: {
        noticePrompt: ["Since the ramp and cart stayed the same, what ONE thing changed between trials?", "Como la rampa y el carrito siguieron iguales, ¿qué ÚNICA cosa cambió entre pruebas?"],
        hint: ["Look at the Texture column and the force named in the audio.", "Mira la columna Texture y la fuerza nombrada en el audio."],
        scaffold: ["Rough carpet fibers -> strong friction pushing back -> shorter roll (24 cm).", "Fibras ásperas de alfombra -> fuerte fricción que empuja en contra -> recorrido más corto (24 cm)."],
        workedContrast: ["Contrast: Keeping the ramp height constant proves the surface friction caused the difference.", "Contraste: Mantener constante la altura de la rampa demuestra que la fricción de la superficie causó la diferencia."],
      },
    },
    build: {
      prompt: ["Sort each lab card into Cause (Surface Force) or Effect (Cart Distance).", "Clasifica cada tarjeta en Causa (Fuerza de la superficie) o Efecto (Distancia del carrito)."],
      slots: [
        { id: "cause", label: ["Cause (Force)", "Causa (Fuerza)"] },
        { id: "effect", label: ["Effect (Distance)", "Efecto (Distancia)"] },
      ],
      items: [
        { id: "g3-fb1", text: "Bumpy carpet fibers push back against the wheels with strong friction." },
        { id: "g3-fb2", text: "The toy cart stops after rolling only 24 centimeters." },
        { id: "g3-fb3", text: "The toy cart rolls 90 centimeters across the smooth tile." },
      ],
      checkRule: { kind: "slots", accepted: { "g3-fb1": ["cause"], "g3-fb2": ["effect"], "g3-fb3": ["effect"] } },
      coach: {
        noticePrompt: ["Which card describes the force pushing on the wheels, and which cards describe how far the cart rolled?", "¿Qué tarjeta describe la fuerza sobre las ruedas y cuáles describen qué tan lejos rodó el carrito?"],
        hint: ["Distance in centimeters is the measured effect.", "La distancia en centímetros es el efecto medido."],
        scaffold: ["Friction from bumpy fibers = Cause. 24 cm and 90 cm = Effect.", "Fricción de fibras ásperas = Causa. 24 cm y 90 cm = Efecto."],
        workedContrast: ["Contrast: Friction is the push that slows motion (cause); stopping at 24 cm is the result (effect).", "Contraste: La fricción es el empuje que frena (causa); detenerse a los 24 cm es el resultado (efecto)."],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Explain the ramp lab results to your showcase visitors. Compare smooth tile and rough carpet distances, and explain how friction caused the difference.",
        "Explica los resultados del laboratorio a los visitantes de la feria. Compara las distancias en azulejo liso y alfombra áspera, y explica cómo la fricción causó la diferencia.",
      ],
      connectors: ["because", "as a result", "so", "caused"],
      evidenceTerms: ["friction", "90", "24", "centimeters", "smooth tile", "rough carpet", "3 books", "fibers"],
      checklist: [
        ["I named the roll distances on smooth tile (90 cm) and rough carpet (24 cm).", "Nombré las distancias en azulejo liso (90 cm) y alfombra áspera (24 cm)."],
        ["I explained how friction from rough fibers slowed the cart.", "Expliqué cómo la fricción de las fibras ásperas frenó el carrito."],
        ["I used a cause-and-effect connector (because, as a result, or so).", "Usé un conector de causa y efecto (because, as a result o so)."],
      ],
      scaffolds: {
        frames: [
          "The evidence suggests the cart stopped at ___ cm on carpet because ___.",
          "Smooth tile had less friction than rough carpet. As a result, ___.",
        ],
        framesEs: [
          "La evidencia sugiere que el carrito se detuvo a los ___ cm en la alfombra porque ___.",
          "El azulejo liso tuvo menos fricción que la alfombra áspera. Como resultado, ___.",
        ],
        wordBank: ["friction", "smooth tile", "rough carpet", "90 cm", "24 cm", "as a result", "because"],
      },
    },
    revise: {
      prompt: [
        "Review your lab explanation. Mention that the ramp stayed at 3 books high so visitors know it was a fair test.",
        "Revisa tu explicación del laboratorio. Menciona que la rampa se mantuvo a 3 libros de altura para que los visitantes sepan que fue una prueba justa.",
      ],
    },
    transfer: {
      id: "cur-g3-for-transfer-v1",
      title: ["New Lab Check: Sledding Hill", "Nueva prueba: Colina de trineo"],
      passage:
        "A plastic sled slid 40 meters down a packed icy snow hill. On the same hill after fresh gravel was sprinkled at the bottom, the sled slowed down and stopped in 5 meters.",
      prompt: ["Which explanation best uses cause and effect for the sled?", "¿Qué explicación usa mejor causa y efecto para el trineo?"],
      options: [
        { id: "tr-f-a", text: "Sprinkling rough gravel increased friction against the sled, so it stopped in 5 meters." },
        { id: "tr-f-b", text: "The hill became flat after gravel was sprinkled." },
        { id: "tr-f-c", text: "Plastic sleds always stop after 5 meters." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-f-a"],
        misconceptions: {
          "tr-f-b": { thinking: ["The passage says it was the same hill; only the surface changed from ice to gravel.", "El texto dice que fue la misma colina; solo cambió la superficie de hielo a grava."] },
          "tr-f-c": { thinking: ["On icy snow the same sled slid 40 meters, so it does not always stop at 5 meters.", "En nieve helada el mismo trineo avanzó 40 metros, así que no siempre se detiene a los 5 metros."] },
        },
      },
      coach: {
        noticePrompt: ["What changed at the bottom of the hill to slow the sled?", "¿Qué cambió al pie de la colina para frenar el trineo?"],
        hint: ["Rough gravel adds friction, just like rough carpet.", "La grava áspera aumenta la fricción, igual que la alfombra áspera."],
        scaffold: ["Rough gravel = more friction (cause) -> sled stops in 5 meters (effect).", "Grava áspera = más fricción (causa) -> trineo se detiene en 5 metros (efecto)."],
        workedContrast: ["Contrast: Naming friction connects the new gravel surface directly to the shorter stopping distance.", "Contraste: Nombrar la fricción conecta la superficie de grava directamente con la menor distancia de frenado."],
      },
    },
    familyCopy: {
      practiced: ["Explained how surface friction changed toy cart roll distances in a ramp lab.", "Explicó cómo la fricción de la superficie cambió la distancia de un carrito en una rampa."],
      revised: ["Added the fair-test control (same 3-book ramp) to strengthen the science explanation.", "Agregó el control de prueba justa (misma rampa de 3 libros) para fortalecer la explicación."],
      languageMove: ["Using because and as a result to link a physical force (friction) to a measured effect.", "Usar because y as a result para conectar una fuerza física (fricción) con un efecto medido."],
      question: ["Why did keeping the ramp at 3 books matter in your explanation?", "¿Por qué importó mantener la rampa a 3 libros en tu explicación?"],
      offScreen: ["Roll a ball across a smooth floor and then across a rug or grass; explain why it slows down faster on the rough surface.", "Hagan rodar una pelota sobre un piso liso y luego sobre una alfombra o pasto; expliquen por qué se frena más rápido en la superficie áspera."],
    },
  },

  // ── 9. Animal Survival (Reading + Writing · Science · ELD-SC · Explain)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g3-animal-survival",
    band: "3-5",
    grades: ["3"],
    experienceMode: "investigation-studio",
    topicTags: ["science", "animals", "adaptations", "cause-effect"],
    title: ["Animal Survival Field Guide", "Guía de campo: Supervivencia animal"],
    topicTitle: ["Animal Survival", "Supervivencia animal"],
    tagline: [
      "Read field notes on the snowshoe hare, connect body traits to winter survival effects, and write a cause-and-effect guide entry.",
      "Lee notas de campo sobre la liebre americana, conecta rasgos físicos con efectos de supervivencia invernal y escribe una ficha de causa y efecto.",
    ],
    curiosityChip: ["How do wide paws and white fur help a hare survive winter?", "¿Cómo ayudan las patas anchas y el pelaje blanco a sobrevivir el invierno?"],
    audience: ["Readers of the class Winter Wildlife Guide", "Lectores de la Guía de Fauna Invernal de la clase"],
    languageMove: [
      "Explain how animal traits cause survival advantages using because, so that, and therefore",
      "Explicar cómo los rasgos animales causan ventajas de supervivencia usando because, so that y therefore",
    ],
    keyUse: "Explain",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "reading.cause-effect",
    priorSkillId: "reading.evidence",
    nextSkillId: "writing.explain-evidence",
    skillRationale: [
      "Identify exact trait details in science reading, trace each trait to its survival effect, and write a clear cause-and-effect paragraph.",
      "Identifica rasgos exactos en la lectura científica, conecta cada rasgo con su efecto de supervivencia y escribe un párrafo claro de causa y efecto.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Locate Evidence", "Leer: Ubicar evidencia"], href: "reading-room" },
      next: { label: ["Writing Studio: Explain Evidence", "Estudio de escritura: Explicar evidencia"], href: "write" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-SC",
      keyLanguageUse: "Explain",
      interpretiveId: "ELD-SC.2-3.Explain.Interpretive",
      expressiveId: "ELD-SC.2-3.Explain.Expressive",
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
    promptId: "cur-g3-ani-v1",
    stateIds: ["g3-ani-start", "g3-ani-clues", "g3-ani-decide", "g3-ani-board", "g3-ani-guide"],
    scaffoldIds: ["g3-ani-frames", "g3-ani-bank"],
    textAlternative: [
      "Readable science field note, button-based trait-effect board, and typed guide entry.",
      "Nota científica legible, tablero de rasgos y efectos con botones y entrada escrita.",
    ],
    transferTaskId: "cur-g3-ani-transfer-v1",
    audienceStates: {
      start: ["Wildlife Guide: Page for the snowshoe hare is open.", "Guía de fauna: La página de la liebre americana está abierta."],
      clues: ["Wildlife Guide: Winter trait clues highlighted.", "Guía de fauna: Pistas de rasgos invernales destacadas."],
      decide: ["Wildlife Guide: Trait-to-survival link confirmed.", "Guía de fauna: Conexión entre rasgo y supervivencia confirmada."],
      build: ["Wildlife Guide: Trait and survival cards paired.", "Guía de fauna: Tarjetas de rasgo y supervivencia emparejadas."],
      explain: ["Wildlife Guide: Your entry is ready for final polish.", "Guía de fauna: Tu ficha está lista para el toque final."],
    },
    source: {
      kind: "informational-brief",
      sceneArt: "habitat",
      heading: ["Field Note: The Snowshoe Hare in Deep Winter", "Nota de campo: La liebre americana en invierno"],
      intro: [
        "Read the winter field note and inspect at least two clues to trace how each trait helps the hare survive.",
        "Lee la nota de campo invernal e inspecciona al menos dos pistas para rastrear cómo cada rasgo ayuda a sobrevivir a la liebre.",
      ],
      passages: [
        {
          title: "Snowshoe Hare Adaptations",
          text: "When snow blankets northern forests, the snowshoe hare's brown summer coat molts into thick white fur. This white coat blends into snowbanks, making it much harder for hungry foxes and owls to spot the hare. The hare also has oversized, furry back paws that spread its weight across soft snow like snowshoes, so it can bound quickly away without sinking.",
        },
      ],
      clues: [
        { id: "g3-a1", label: "Seasonal white coat", detail: "Thick white winter fur blends into snowbanks so foxes and owls struggle to spot the hare.", kind: "cause-effect" },
        { id: "g3-a2", label: "Wide furry paws", detail: "Oversized back paws spread the hare's weight across soft snow so it does not sink.", kind: "cause-effect" },
        { id: "g3-a3", label: "Fast escape", detail: "Staying on top of the snow lets the hare bound quickly away from predators.", kind: "effect" },
      ],
    },
    decide: {
      prompt: ["How do the snowshoe hare's wide back paws help it survive winter?", "¿Cómo ayudan las patas traseras anchas de la liebre a sobrevivir en invierno?"],
      options: [
        { id: "opt-spread", text: "They spread its weight on soft snow so it can bound away without sinking." },
        { id: "opt-dig", text: "They help the hare swim across frozen lakes." },
        { id: "opt-color", text: "They change the hare's fur from brown to white." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-spread"],
        misconceptions: {
          "opt-dig": { thinking: ["The passage does not mention swimming; check what the paws do on soft snow.", "El texto no menciona nadar; revisa qué hacen las patas sobre la nieve blanda."] },
          "opt-color": { thinking: ["Molting changes the fur color; wide paws help with moving across deep snow.", "La muda cambia el color del pelaje; las patas anchas ayudan a moverse sobre nieve profunda."] },
        },
      },
      coach: {
        noticePrompt: ["Look at the last sentence of the passage: what do the oversized paws act like?", "Mira la última oración del texto: ¿a qué se parecen las patas grandes?"],
        hint: ["They work like snowshoes to spread weight.", "Funcionan como raquetas de nieve para repartir el peso."],
        scaffold: ["Wide furry paws (trait) -> spread weight on soft snow -> hare runs without sinking (survival effect).", "Patas anchas peludas (rasgo) -> reparten el peso en nieve blanda -> corre sin hundirse (efecto)."],
        workedContrast: ["Contrast: White fur helps with hiding (camouflage); wide paws help with running on snow.", "Contraste: El pelaje blanco ayuda a esconderse (camuflaje); las patas anchas ayudan a correr en la nieve."],
      },
    },
    build: {
      prompt: ["Sort each card into Body Trait (Cause) or Survival Advantage (Effect).", "Clasifica cada tarjeta en Rasgo físico (Causa) o Ventaja de supervivencia (Efecto)."],
      slots: [
        { id: "trait", label: ["Body Trait (Cause)", "Rasgo físico (Causa)"] },
        { id: "effect", label: ["Survival Advantage (Effect)", "Ventaja de supervivencia (Efecto)"] },
      ],
      items: [
        { id: "g3-ab1", text: "Brown fur molts into thick white winter fur." },
        { id: "g3-ab2", text: "Oversized, furry back paws spread the hare's weight." },
        { id: "g3-ab3", text: "Foxes and owls have a harder time spotting the hare in snowbanks." },
        { id: "g3-ab4", text: "The hare bounds across soft snow without sinking." },
      ],
      checkRule: { kind: "slots", accepted: { "g3-ab1": ["trait"], "g3-ab2": ["trait"], "g3-ab3": ["effect"], "g3-ab4": ["effect"] } },
      coach: {
        noticePrompt: ["Which two cards describe parts of the hare's body, and which two describe what happens as a result?", "¿Qué dos tarjetas describen partes del cuerpo de la liebre y cuáles describen lo que pasa como resultado?"],
        hint: ["Fur and paws are body traits; hiding and not sinking are survival effects.", "Pelaje y patas son rasgos físicos; esconderse y no hundirse son efectos."],
        scaffold: ["White fur + wide paws = Body Traits. Harder to spot + bounds without sinking = Survival Advantages.", "Pelaje blanco + patas anchas = Rasgos físicos. Difícil de ver + salta sin hundirse = Ventajas."],
        workedContrast: ["Contrast: Naming a body part alone is incomplete until you explain the survival effect it causes.", "Contraste: Nombrar una parte del cuerpo sola queda incompleto hasta explicar el efecto que causa."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a 2-3 sentence Wildlife Guide entry explaining how BOTH white fur and wide paws help the snowshoe hare survive winter. Use because, so, or therefore.",
        "Escribe una entrada de 2 o 3 oraciones para la Guía de Fauna explicando cómo TANTO el pelaje blanco COMO las patas anchas ayudan a la liebre en invierno. Usa because, so o therefore.",
      ],
      connectors: ["because", "so", "so that", "therefore", "as a result"],
      evidenceTerms: ["white fur", "blend", "snowbanks", "predators", "wide paws", "spread", "weight", "sinking"],
      checklist: [
        ["I explained how white fur helps the hare hide from predators.", "Expliqué cómo el pelaje blanco ayuda a esconderse de depredadores."],
        ["I explained how wide paws prevent sinking in soft snow.", "Expliqué cómo las patas anchas evitan hundirse en nieve blanda."],
        ["I used a cause-and-effect connector (because, so, or therefore).", "Usé un conector de causa y efecto (because, so o therefore)."],
      ],
      scaffolds: {
        frames: [
          "The snowshoe hare survives winter because its white fur ___ so that predators ___.",
          "In addition, its oversized back paws ___. Therefore, the hare can ___.",
        ],
        framesEs: [
          "La liebre americana sobrevive el invierno porque su pelaje blanco ___ para que los depredadores ___.",
          "Además, sus patas traseras grandes ___. Por lo tanto, la liebre puede ___.",
        ],
        wordBank: ["white fur", "blends in", "predators", "wide paws", "spread weight", "therefore", "so that"],
      },
    },
    revise: {
      prompt: [
        "Check your Wildlife Guide entry. Make sure each trait is directly paired with its survival effect using a clear connector.",
        "Revisa tu entrada de la Guía de Fauna. Asegúrate de que cada rasgo esté unido directamente a su efecto de supervivencia con un conector claro.",
      ],
    },
    transfer: {
      id: "cur-g3-ani-transfer-v1",
      title: ["New Animal Check: Desert Fennec Fox", "Nuevo animal: Zorro fénec del desierto"],
      passage:
        "The fennec fox lives in hot desert dunes. Its giant ears release extra body heat into the air, and thick fur on the bottoms of its paws shields its feet from burning sand.",
      prompt: ["Which cause-and-effect pair matches the fennec fox passage?", "¿Qué par de causa y efecto coincide con el texto del zorro fénec?"],
      options: [
        { id: "tr-a-a", text: "Thick paw fur shields the fox's feet so it can walk across burning desert sand." },
        { id: "tr-a-b", text: "Giant ears help the fox hide in white snowbanks." },
        { id: "tr-a-c", text: "Burning sand makes the fox's ears grow shorter." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-a-a"],
        misconceptions: {
          "tr-a-b": { thinking: ["Fennec foxes live in hot deserts, not snowbanks, and their ears release heat.", "Los zorros fénec viven en desiertos calurosos, no en nieve, y sus orejas liberan calor."] },
          "tr-a-c": { thinking: ["Sand does not shrink the fox's ears; check how paw fur protects its feet.", "La arena no encoge las orejas; revisa cómo el pelaje en las patas protege sus pies."] },
        },
      },
      coach: {
        noticePrompt: ["Match one fennec fox body trait to the desert problem it solves.", "Empareja un rasgo físico del zorro fénec con el problema del desierto que resuelve."],
        hint: ["Look at what thick fur on its paws protects against.", "Mira contra qué protege el pelaje grueso de sus patas."],
        scaffold: ["Thick paw fur (trait) -> shields feet from burning sand (survival effect).", "Pelaje grueso en patas (rasgo) -> protege los pies de la arena ardiente (efecto)."],
        workedContrast: ["Contrast: Every adaptation links a specific body part to a specific habitat challenge.", "Contraste: Cada adaptación conecta una parte específica del cuerpo con un reto específico del hábitat."],
      },
    },
    familyCopy: {
      practiced: ["Connected animal body traits to winter survival effects in a science guide entry.", "Conectó rasgos físicos animales con efectos de supervivencia invernal en una guía."],
      revised: ["Paired each trait directly with its survival advantage using clear connectors.", "Unió cada rasgo directamente con su ventaja de supervivencia usando conectores claros."],
      languageMove: ["Writing cause-and-effect explanations with because, so that, and therefore.", "Escribir explicaciones de causa y efecto con because, so that y therefore."],
      question: ["How do wide paws and white fur solve two different winter problems for the hare?", "¿Cómo resuelven dos problemas invernales distintos las patas anchas y el pelaje blanco?"],
      offScreen: ["Pick a pet or backyard bird and name one body trait (beak, claws, fur, or wings) and the job it helps the animal do.", "Elijan una mascota o un ave del patio y nombren un rasgo físico (pico, garras, pelaje o alas) y la tarea que le ayuda a hacer."],
    },
  },

  // ── 10. Newsroom Junior (Listening + Writing · Language Arts · ELD-LA · Inform)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g3-newsroom-junior",
    band: "3-5",
    grades: ["3"],
    experienceMode: "investigation-studio",
    topicTags: ["language-arts", "newsroom", "summarize", "cause-effect", "inform"],
    title: ["Newsroom Junior Morning Desk", "Redacción Junior: Edición matutina"],
    topicTitle: ["Newsroom Junior", "Redacción Junior"],
    tagline: [
      "Listen to a school reporter's voice memo, verify who/what/why clues, and write a crisp front-page news brief.",
      "Escucha el memo de voz de un reportero escolar, verifica pistas de quién/qué/por qué y escribe una nota clara de portada.",
    ],
    curiosityChip: ["Why did the bike-to-school count double this month?", "¿Por qué se duplicó el conteo de bicicletas a la escuela este mes?"],
    audience: ["Readers of the Oakview Elementary Weekly Newsletter", "Lectores del Boletín Semanal de la Escuela Oakview"],
    languageMove: [
      "Inform readers by summarizing a school event and explaining its cause with clear transitions",
      "Informar a los lectores resumiendo un evento escolar y explicando su causa con transiciones claras",
    ],
    keyUse: "Inform",
    domains: ["Listening", "Writing"],
    primaryMode: "write",
    skillId: "writing.organization",
    priorSkillId: "listening.cause-effect",
    nextSkillId: "writing.clarity",
    skillRationale: [
      "Catch the key event and cause from a spoken memo, organize the news facts logically, and revise your brief for reader clarity.",
      "Capta el evento clave y su causa en un memo hablado, organiza los datos en orden lógico y revisa tu nota para mayor claridad.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Cause and Effect", "Escuchar: Causa y efecto"], href: "Listening" },
      next: { label: ["Writing Studio: Revise for Clarity", "Estudio de escritura: Revisar claridad"], href: "write" },
    },
    wida: {
      cluster: "2-3",
      standard: "ELD-LA",
      keyLanguageUse: "Inform",
      interpretiveId: "ELD-LA.2-3.Inform.Interpretive",
      expressiveId: "ELD-LA.2-3.Inform.Expressive",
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
    promptId: "cur-g3-news-v1",
    stateIds: ["g3-news-start", "g3-news-clues", "g3-news-decide", "g3-news-board", "g3-news-draft"],
    scaffoldIds: ["g3-news-transcript", "g3-news-frames", "g3-news-bank"],
    textAlternative: [
      "Full readable reporter memo, button-based newsroom board, and typed newsletter editor.",
      "Memo legible completo del reportero, tablero de redacción con botones y editor escrito.",
    ],
    transferTaskId: "cur-g3-news-transfer-v1",
    audienceStates: {
      start: ["Newsroom Desk: Waiting for your front-page brief.", "Mesa de redacción: Esperando tu nota de portada."],
      clues: ["Newsroom Desk: Verified facts logged on the copy sheet.", "Mesa de redacción: Datos verificados en la hoja de copia."],
      decide: ["Newsroom Desk: Accurate headline chosen.", "Mesa de redacción: Titular preciso elegido."],
      build: ["Newsroom Desk: What Happened and Why sorted.", "Mesa de redacción: Qué pasó y Por qué ordenados."],
      explain: ["Newsroom Desk: Draft ready for copy-editing.", "Mesa de redacción: Borrador listo para revisión editorial."],
    },
    source: {
      kind: "audio-notes",
      sceneArt: "newsroom",
      heading: ["Reporter Voice Memo: Bike Rack Surge", "Memo de voz: Aumento en el estacionamiento de bicis"],
      intro: [
        "Listen to student reporter Sam's voice memo from the front courtyard and inspect at least two verified clues.",
        "Escucha el memo de voz del reportero estudiantil Sam desde el patio frontal e inspecciona al menos dos pistas verificadas.",
      ],
      audioScript:
        "This is Sam reporting from the Oakview front courtyard. Last month, about 18 students rode bikes to school each Friday. This month, the count jumped to 39 bikes! Principal Rivera explained why: parents started a guided Bike Bus group that rides together with safety vests, and the PTA added a second covered bike rack near the gym.",
      clues: [
        { id: "g3-n1", label: "Bike count jump", detail: "Friday riders jumped from 18 bikes last month to 39 bikes this month.", kind: "event" },
        { id: "g3-n2", label: "Guided Bike Bus", detail: "Parents started a guided Bike Bus group riding together with safety vests.", kind: "cause" },
        { id: "g3-n3", label: "Covered bike rack", detail: "The PTA added a second covered bike rack near the gym.", kind: "cause" },
      ],
    },
    decide: {
      prompt: ["Which headline is accurate and informative for the school newsletter?", "¿Qué titular es preciso e informativo para el boletín escolar?"],
      options: [
        { id: "opt-head", text: "Bike Bus and New Covered Rack Double Oakview Friday Riders" },
        { id: "opt-exag", text: "Every Single Student at Oakview Bought a Brand-New Bike" },
        { id: "opt-vague", text: "Something Fun Happened Near the Gym" },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-head"],
        misconceptions: {
          "opt-exag": { thinking: ["39 riders is a big jump, not every student in the school, and nobody said they bought new bikes.", "39 ciclistas es un gran aumento, no toda la escuela, y nadie dijo que compraron bicicletas nuevas."] },
          "opt-vague": { thinking: ["A news headline needs specific facts so readers know what happened.", "Un titular necesita datos específicos para que el lector sepa qué pasó."] },
        },
      },
      coach: {
        noticePrompt: ["Which headline tells BOTH what happened and what caused it without exaggerating?", "¿Qué titular dice TANTO qué ocurrió COMO qué lo causó sin exagerar?"],
        hint: ["39 is a little more than double 18, and the Bike Bus + covered rack caused the jump.", "39 es un poco más del doble de 18, y el Bike Bus + el estacionamiento cubierto causaron el aumento."],
        scaffold: ["Event: Friday riders doubled (18 to 39). Causes: Bike Bus + second covered rack.", "Evento: Ciclistas del viernes se duplicaron (18 a 39). Causas: Bike Bus + segundo estacionamiento cubierto."],
        workedContrast: ["Contrast: Good reporting sticks to verified numbers instead of exaggerating 'every student.'", "Contraste: El buen periodismo se apega a cifras verificadas en lugar de exagerar con «todos los estudiantes»."],
      },
    },
    build: {
      prompt: ["Sort each reporter note into What Happened (Event) or Why It Happened (Cause).", "Clasifica cada nota del reportero en Qué pasó (Evento) o Por qué pasó (Causa)."],
      slots: [
        { id: "event", label: ["What Happened (Event)", "Qué pasó (Evento)"] },
        { id: "cause", label: ["Why It Happened (Cause)", "Por qué pasó (Causa)"] },
      ],
      items: [
        { id: "g3-nb1", text: "Friday bike riders jumped from 18 to 39 students." },
        { id: "g3-nb2", text: "Parents organized a guided Bike Bus group with safety vests." },
        { id: "g3-nb3", text: "The PTA installed a second covered bike rack near the gym." },
      ],
      checkRule: { kind: "slots", accepted: { "g3-nb1": ["event"], "g3-nb2": ["cause"], "g3-nb3": ["cause"] } },
      coach: {
        noticePrompt: ["Which card gives the jump in bike numbers, and which two cards explain why more kids rode?", "¿Qué tarjeta da el aumento en el número de bicicletas y cuáles explican por qué viajaron más niños?"],
        hint: ["18 to 39 riders is the event; Bike Bus and covered rack are the causes.", "18 a 39 ciclistas es el evento; Bike Bus y estacionamiento cubierto son las causas."],
        scaffold: ["18 -> 39 bikes = Event. Bike Bus + covered rack = Causes.", "18 -> 39 bicis = Evento. Bike Bus + estacionamiento cubierto = Causas."],
        workedContrast: ["Contrast: Putting the event first and the causes second creates a clear news lead.", "Contraste: Poner el evento primero y las causas después crea una entrada periodística clara."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a 2-3 sentence newsletter brief about the Oakview bike jump. Start with what happened (18 to 39 riders), then explain BOTH causes clearly.",
        "Escribe una nota de 2 o 3 oraciones para el boletín sobre el aumento de bicicletas en Oakview. Empieza con qué pasó (de 18 a 39 ciclistas) y luego explica AMBAS causas.",
      ],
      connectors: ["because", "as a result", "also", "so"],
      evidenceTerms: ["18", "39", "Friday", "Bike Bus", "parents", "safety vests", "covered", "bike rack", "PTA"],
      checklist: [
        ["I reported the exact jump from 18 to 39 Friday riders.", "Informé el aumento exacto de 18 a 39 ciclistas los viernes."],
        ["I explained both causes (the parent Bike Bus and the new covered rack).", "Expliqué ambas causas (el Bike Bus de padres y el nuevo estacionamiento cubierto)."],
        ["I used a clear connecting word (because, also, or as a result).", "Usé un conector claro (because, also o as a result)."],
      ],
      scaffolds: {
        frames: [
          "This month, Oakview Friday bike riders jumped from ___ to ___ because ___.",
          "Parents launched ___, and the PTA also added ___. As a result, ___.",
        ],
        framesEs: [
          "Este mes, los ciclistas del viernes en Oakview subieron de ___ a ___ porque ___.",
          "Los padres lanzaron ___ y la PTA también agregó ___. Como resultado, ___.",
        ],
        wordBank: ["jumped", "Bike Bus", "covered bike rack", "because", "as a result", "also", "Friday"],
      },
    },
    revise: {
      prompt: [
        "Copy-edit your news brief. Check that every number is accurate (18 and 39) and tighten any repeated words so it reads like a real newspaper.",
        "Edita tu nota periodística. Verifica que cada número sea exacto (18 y 39) y recorta palabras repetidas para que se lea como un periódico real.",
      ],
    },
    transfer: {
      id: "cur-g3-news-transfer-v1",
      title: ["New Desk Check: Chess Club Growth", "Nueva nota: Crecimiento del Club de Ajedrez"],
      passage:
        "Attendance at the library Chess Club grew from 10 students in October to 24 students in November after fifth-grade mentors offered free beginner lessons and snacks.",
      prompt: ["Which lead sentence accurately reports the Chess Club news?", "¿Qué oración inicial informa con precisión la noticia del Club de Ajedrez?"],
      options: [
        { id: "tr-n-a", text: "Library Chess Club attendance grew from 10 to 24 students after fifth-grade mentors began free beginner lessons." },
        { id: "tr-n-b", text: "Chess Club is the oldest club in the entire city." },
        { id: "tr-n-c", text: "Students only came to the library in November for snacks." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-n-a"],
        misconceptions: {
          "tr-n-b": { thinking: ["The passage never calls it the oldest club in the city.", "El texto nunca lo llama el club más antiguo de la ciudad."] },
          "tr-n-c": { thinking: ["That ignores the beginner lessons offered by fifth-grade mentors.", "Eso ignora las clases para principiantes de los mentores de quinto grado."] },
        },
      },
      coach: {
        noticePrompt: ["Which option reports the verified numbers AND the real cause?", "¿Qué opción informa las cifras verificadas Y la causa real?"],
        hint: ["Look for 10 to 24 students plus fifth-grade mentor lessons.", "Busca de 10 a 24 estudiantes más las clases de mentores de quinto grado."],
        scaffold: ["Event: 10 -> 24 students. Cause: fifth-grade mentors offered free beginner lessons.", "Evento: 10 -> 24 estudiantes. Causa: mentores de quinto ofrecieron clases gratuitas."],
        workedContrast: ["Contrast: Accurate news reporting sticks to the source's exact numbers and causes.", "Contraste: El periodismo preciso se apega a las cifras y causas exactas de la fuente."],
      },
    },
    familyCopy: {
      practiced: ["Turned a spoken reporter memo into a clear, accurate school newsletter brief.", "Convirtió un memo de voz de reportero en una nota clara y precisa para el boletín."],
      revised: ["Copy-edited the brief to verify numbers and tighten wording for readers.", "Editó la nota para verificar números y hacer el lenguaje más conciso."],
      languageMove: ["Organizing an informative news summary with verified event facts and causes.", "Organizar un resumen informativo con hechos verificados y causas."],
      question: ["What made your headline accurate instead of exaggerated?", "¿Qué hizo que tu titular fuera preciso en lugar de exagerado?"],
      offScreen: ["Share one piece of good news from your week as a 2-sentence 'news brief' stating what happened and why.", "Compartan una buena noticia de la semana como una «nota breve» de 2 oraciones diciendo qué pasó y por qué."],
    },
  },
]);
