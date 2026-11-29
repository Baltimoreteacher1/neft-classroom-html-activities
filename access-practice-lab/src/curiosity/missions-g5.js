// Curiosity Practice Loop — Grade 5 Investigation Studio Missions (curiosity-mission/1).
// Ten original, human-reviewed scenarios covering Listening, Reading, Speaking, and Writing.
// Progression: construct arguments -> synthesize information -> revise and transfer learning.
import { CURIOSITY_SCHEMA } from "./schema.js";

export const MISSIONS_G5 = Object.freeze([
  // ── 1. Environmental Solutions (Reading + Writing · Science · ELD-SC · Argue)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g5-environmental-solutions",
    band: "3-5",
    grades: ["5"],
    experienceMode: "investigation-studio",
    topicTags: ["science", "environment", "heat-island", "argue", "synthesis"],
    title: ["Environmental Solutions: Cooling the Block", "Soluciones ambientales: Enfriar la cuadra"],
    topicTitle: ["Environmental Solutions", "Soluciones ambientales"],
    tagline: [
      "Evaluate two heat-reduction strategies for a paved schoolyard, weigh immediate vs. long-term impact, and construct an evidence-based proposal.",
      "Evalúa dos estrategias contra el calor en un patio pavimentado, sopesa impacto inmediato y a largo plazo y redacta una propuesta con evidencia.",
    ],
    curiosityChip: ["Should the school paint a cool roof, plant shade trees, or combine both?", "¿Debe la escuela pintar un techo reflectante, plantar árboles o combinar ambos?"],
    audience: ["The District Sustainability Committee", "El Comité de Sostenibilidad del Distrito"],
    languageMove: [
      "Construct a nuanced environmental argument with claim, evidence, counterclaim, and synthesis",
      "Construir un argumento ambiental matizado con tesis, evidencia, contraargumento y síntesis",
    ],
    keyUse: "Argue",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "writing.explain-evidence",
    priorSkillId: "reading.compare-sources",
    nextSkillId: "writing.transitions",
    skillRationale: [
      "Compare two environmental briefs quantitatively, explain how evidence supports a combined strategy, and link claim and counterclaim cleanly.",
      "Compara dos informes ambientales con datos, explica cómo la evidencia respalda una estrategia combinada y enlaza tesis y contraargumento.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Compare Sources", "Leer: Comparar fuentes"], href: "reading-room" },
      next: { label: ["Writing Studio: Transitions", "Estudio de escritura: Transiciones"], href: "write" },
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
    promptId: "cur-g5-env-v1",
    stateIds: ["g5-env-start", "g5-env-clues", "g5-env-decide", "g5-env-board", "g5-env-brief"],
    scaffoldIds: ["g5-env-frames", "g5-env-bank"],
    textAlternative: [
      "Side-by-side cooling briefs, temperature/cost table, button-based argument board, and typed proposal.",
      "Informes de enfriamiento lado a lado, tabla de temperatura y costo, tablero con botones y propuesta escrita.",
    ],
    transferTaskId: "cur-g5-env-transfer-v1",
    audienceStates: {
      start: ["Sustainability Committee: Comparing two heat-island remedies.", "Comité de Sostenibilidad: Comparando dos soluciones contra el calor."],
      clues: ["Sustainability Committee: Cooling speed and co-benefits logged.", "Comité de Sostenibilidad: Velocidad de enfriamiento y beneficios registrados."],
      decide: ["Sustainability Committee: Strongest argument stance selected.", "Comité de Sostenibilidad: Postura argumentativa más sólida elegida."],
      build: ["Sustainability Committee: Claim, evidence, and trade-offs sorted.", "Comité de Sostenibilidad: Tesis, evidencia y límites ordenados."],
      explain: ["Sustainability Committee: Proposal draft ready for revision.", "Comité de Sostenibilidad: Borrador de propuesta listo para revisar."],
    },
    source: {
      kind: "two-summaries",
      sceneArt: "ecosystem",
      heading: ["Engineering & Ecology Briefs: Maple Schoolyard Heat", "Informes de ingeniería y ecología: Calor en el patio Maple"],
      intro: [
        "Read both heat-reduction briefs and inspect the data table to see how each solution performs now and five years from now.",
        "Lee ambos informes y revisa la tabla de datos para ver cómo funciona cada solución hoy y dentro de cinco años.",
      ],
      passages: [
        {
          title: "Brief A: Reflective Cool-Surface Coating",
          text: "Painting the asphalt courtyard with light-colored reflective coating lowers surface temperature by 12°F on Day 1. It costs $6,000, requires repainting every 5 years, and does not absorb stormwater or shelter birds.",
        },
        {
          title: "Brief B: Native Shade-Tree Perimeter",
          text: "Planting 18 native oak and redbud trees along the yard edge costs $7,500 and takes 4 years to cast wide shade. Once mature, trees cool the air by 14°F, absorb 9,000 gallons of storm runoff per year, and last 50+ years.",
        },
      ],
      dataTable: {
        caption: "Schoolyard Cooling Comparison ($14,000 Grant Available)",
        headers: ["Strategy", "Cost", "Time to Cool", "Cooling & Co-Benefits"],
        rows: [
          ["Reflective Coating", "$6,000", "Immediate (Day 1)", "-12°F surface; repaint every 5 yrs"],
          ["18 Native Shade Trees", "$7,500", "4 years to wide shade", "-14°F air; absorbs 9,000 gal runoff; 50+ yrs"],
        ],
      },
      clues: [
        { id: "g5-ev1", label: "Immediate relief", detail: "Reflective coating cools asphalt by 12°F on Day 1 for $6,000.", kind: "evidence" },
        { id: "g5-ev2", label: "Long-term benefits", detail: "18 native trees ($7,500) cool by 14°F for 50+ years and absorb 9,000 gallons of runoff yearly.", kind: "evidence" },
        { id: "g5-ev3", label: "Grant budget match", detail: "Together, both strategies cost $13,500—fitting inside the $14,000 grant.", kind: "synthesis" },
      ],
    },
    decide: {
      prompt: ["Looking closely at the $14,000 grant and both time horizons, which proposal is strongest?", "Mirando de cerca la subvención de $14,000 y ambos plazos, ¿qué propuesta es la más sólida?"],
      options: [
        { id: "opt-combo", text: "Fund BOTH ($13,500 total) so reflective coating cools students immediately while native trees grow to provide 50+ years of shade and runoff control." },
        { id: "opt-coat", text: "Only paint the coating and return $8,000, ignoring stormwater runoff and long-term shade." },
        { id: "opt-wait", text: "Do nothing for 4 years because trees take time to grow." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-combo"],
        misconceptions: {
          "opt-coat": { thinking: ["Check the budget: $6,000 + $7,500 = $13,500, which fits inside the $14,000 grant and solves both short-term and long-term needs.", "Revisa el presupuesto: $6,000 + $7,500 = $13,500, lo que cabe en los $14,000 y resuelve el corto y largo plazo."] },
          "opt-wait": { thinking: ["Doing nothing leaves students on scorching asphalt now and never starts tree growth.", "No hacer nada deja a los estudiantes en el asfalto caliente hoy y nunca inicia el crecimiento de árboles."] },
        },
      },
      coach: {
        noticePrompt: ["Add the two costs ($6,000 + $7,500) and compare the sum to the $14,000 grant.", "Suma los dos costos ($6,000 + $7,500) y compáralos con la subvención de $14,000."],
        hint: ["$13,500 is under $14,000—so the school does not have to choose only short-term OR long-term cooling!", "$13,500 es menor que $14,000, ¡así que no hay que elegir solo corto O largo plazo!"],
        scaffold: ["Coating ($6,000) = Day 1 relief (-12°F). Trees ($7,500) = 50+ yrs (-14°F + 9,000 gal runoff). Combined = $13,500 < $14,000.", "Pintura ($6,000) = alivio Día 1. Árboles ($7,500) = 50+ años y drenaje. Juntos = $13,500 < $14,000."],
        workedContrast: ["Contrast: A simple argument picks one side; a synthesized fifth-grade argument combines both strengths within the exact budget.", "Contraste: Un argumento simple elige un lado; una síntesis de quinto grado combina ambas fortalezas dentro del presupuesto."],
      },
    },
    build: {
      prompt: ["Sort each piece of your argument into Claim / Synthesis, Quantitative Evidence, or Counterclaim / Limit.", "Clasifica cada parte de tu argumento en Tesis / Síntesis, Evidencia cuantitativa o Límite / Contraargumento."],
      slots: [
        { id: "claim", label: ["Claim / Synthesis", "Tesis / Síntesis"] },
        { id: "ev", label: ["Quantitative Evidence", "Evidencia cuantitativa"] },
        { id: "limit", label: ["Counterclaim / Limit", "Límite / Contraargumento"] },
      ],
      items: [
        { id: "g5-evb1", text: "The district should pair reflective coating with 18 native trees for $13,500 total." },
        { id: "g5-evb2", text: "Coating cuts surface heat 12°F on Day 1, while mature trees cut air heat 14°F and absorb 9,000 gal of runoff." },
        { id: "g5-evb3", text: "Trees take 4 years to cast wide shade, and reflective paint must be redone every 5 years." },
      ],
      checkRule: { kind: "slots", accepted: { "g5-evb1": ["claim"], "g5-evb2": ["ev"], "g5-evb3": ["limit"] } },
      coach: {
        noticePrompt: ["Which card states your recommendation, which gives measured cooling data, and which names each option's limit?", "¿Qué tarjeta da tu recomendación, cuál da cifras medidas y cuál nombra el límite de cada opción?"],
        hint: ["Wait time (4 years) and repainting (5 years) are the limits/counterclaims.", "El tiempo de espera (4 años) y repintar (5 años) son los límites."],
        scaffold: ["Pair both for $13,500 = Claim. -12°F / -14°F / 9,000 gal = Evidence. 4-yr wait & 5-yr repaint = Limit.", "Combinar por $13,500 = Tesis. -12°F / -14°F / 9,000 gal = Evidencia. 4 años / 5 años = Límite."],
        workedContrast: ["Contrast: Naming both limits shows why combining the two fixes each strategy's weak spot.", "Contraste: Nombrar ambos límites demuestra por qué combinar ambas opciones corrige el punto débil de cada una."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a 3-4 sentence proposal to the Sustainability Committee arguing for the combined $13,500 plan. Include a clear claim, quantitative evidence from BOTH briefs, and a counterclaim using although or while.",
        "Escribe una propuesta de 3 o 4 oraciones al Comité de Sostenibilidad defendiendo el plan combinado de $13,500. Incluye tesis clara, evidencia numérica de AMBOS informes y un contraargumento con although o while.",
      ],
      connectors: ["although", "while", "because", "therefore", "however", "whereas"],
      evidenceTerms: ["$13,500", "$14,000", "12°F", "14°F", "9,000", "4 years", "50", "reflective", "native trees"],
      checklist: [
        ["I stated a clear claim recommending the combined $13,500 plan within the $14,000 grant.", "Indiqué una tesis clara recomendando el plan combinado de $13,500 dentro de los $14,000."],
        ["I cited quantitative evidence from BOTH Brief A and Brief B.", "Cité evidencia cuantitativa de AMBOS informes (A y B)."],
        ["I addressed a trade-off (4-year tree growth or 5-year repainting) using although or however.", "Abordé un límite (4 años de crecimiento o repintado cada 5 años) usando although o however."],
      ],
      scaffolds: {
        frames: [
          "Although native trees take ___ years to cast wide shade, the district should fund both strategies for ___ because ___.",
          "Reflective coating lowers asphalt heat by ___ on Day 1, whereas mature trees cool the air by ___ and absorb ___. Therefore, ___.",
        ],
        framesEs: [
          "Aunque los árboles nativos tardan ___ años en dar sombra amplia, el distrito debe financiar ambas estrategias por ___ porque ___.",
          "La pintura reflectante baja el calor en ___ desde el Día 1, mientras que los árboles maduros enfrían ___ y absorben ___. Por lo tanto, ___.",
        ],
        wordBank: ["synthesize", "although", "whereas", "immediate relief", "long-term", "storm runoff", "therefore"],
      },
    },
    revise: {
      prompt: [
        "Revise your proposal to sharpen cohesion: make sure one sentence explicitly shows how the reflective coating covers the exact 4-year gap while the trees grow.",
        "Revisa tu propuesta para mejorar la cohesión: asegúrate de que una oración muestre cómo la pintura reflectante cubre exactamente los 4 años mientras crecen los árboles.",
      ],
    },
    transfer: {
      id: "cur-g5-env-transfer-v1",
      title: ["New Grant Check: Coastal Dune Protection", "Nueva subvención: Protección de dunas costeras"],
      passage:
        "A $20,000 town grant can pay for temporary wooden sand fences ($5,000; trap sand immediately this winter, last 3 years) and/or native beach grass planting ($12,000; takes 2 years to root deeply, stabilizes dunes for decades).",
      prompt: ["Which argument best transfers the synthesis strategy to the coastal dune grant?", "¿Qué argumento transfiere mejor la estrategia de síntesis a la subvención de dunas?"],
      options: [
        { id: "tr-env-a", text: "Fund both for $17,000 so wooden fences trap sand immediately this winter while native beach grass takes root to protect dunes for decades." },
        { id: "tr-env-b", text: "Only buy wooden fences and replace them forever without planting grass." },
        { id: "tr-env-c", text: "Skip fences and grass because $17,000 is more than $20,000." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-env-a"],
        misconceptions: {
          "tr-env-b": { thinking: ["Wooden fences only last 3 years; combining them with beach grass fits inside $20,000 and builds lasting stability.", "Las cercas de madera solo duran 3 años; combinarlas con pasto de playa cabe en $20,000 y da estabilidad duradera."] },
          "tr-env-c": { thinking: ["Check the math: $5,000 + $12,000 = $17,000, which is under the $20,000 grant.", "Revisa la suma: $5,000 + $12,000 = $17,000, que es menos de $20,000."] },
        },
      },
      coach: {
        noticePrompt: ["Check the combined cost ($5,000 + $12,000) and how immediate vs. long-term protection complement each other.", "Revisa el costo combinado ($5,000 + $12,000) y cómo se complementan la protección inmediata y la duradera."],
        hint: ["$17,000 fits inside $20,000 and solves both this winter and future decades.", "$17,000 cabe en $20,000 y resuelve tanto este invierno como las próximas décadas."],
        scaffold: ["Fences ($5,000) = immediate winter sand trap. Beach grass ($12,000) = decades of root stability. Total = $17,000.", "Cercas ($5,000) = trampa inmediata este invierno. Pasto ($12,000) = estabilidad por décadas. Total = $17,000."],
        workedContrast: ["Contrast: Pairing a short-term bridge with a long-term ecological fix solves both time horizons.", "Contraste: Combinar un apoyo inmediato con una solución ecológica duradera resuelve ambos plazos."],
      },
    },
    familyCopy: {
      practiced: ["Synthesized two environmental briefs and budget data into a nuanced proposal.", "Sintetizó dos informes ambientales y datos de presupuesto en una propuesta matizada."],
      revised: ["Tightened cohesion to show how short-term cooling covers the 4-year tree-growth window.", "Mejoró la cohesión para mostrar cómo el enfriamiento inmediato cubre los 4 años de crecimiento de árboles."],
      languageMove: ["Constructing a claim-evidence-counterclaim argument with although, whereas, and therefore.", "Construir un argumento de tesis, evidencia y contraargumento con although, whereas y therefore."],
      question: ["Why was combining both strategies better than picking just one?", "¿Por qué combinar ambas estrategias fue mejor que elegir solo una?"],
      offScreen: ["Notice one spot in your neighborhood that gets hot in summer and discuss one quick fix and one long-term green fix.", "Observen un lugar de su vecindario que se caliente mucho en verano y hablen de una solución rápida y una solución verde a largo plazo."],
    },
  },

  // ── 2. Student Newsroom (Listening + Writing · Language Arts · ELD-LA · Inform)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g5-student-newsroom",
    band: "3-5",
    grades: ["5"],
    experienceMode: "investigation-studio",
    topicTags: ["language-arts", "journalism", "synthesis", "inform"],
    title: ["Student Newsroom: Synthesis Desk", "Redacción estudiantil: Mesa de síntesis"],
    topicTitle: ["Student Newsroom", "Redacción estudiantil"],
    tagline: [
      "Listen to two school interviews and read a budget memo on the new Makerspace, then synthesize all three sources into a balanced article.",
      "Escucha dos entrevistas escolares y lee un memo de presupuesto sobre el nuevo Makerspace, luego sintetiza las tres fuentes en un artículo equilibrado.",
    ],
    curiosityChip: ["How do reporters weave two viewpoints and hard numbers into one fair story?", "¿Cómo tejen los reporteros dos puntos de vista y cifras reales en una sola nota justa?"],
    audience: ["Students, teachers, and families reading The Fifth-Grade Chronicle", "Estudiantes, docentes y familias lectoras de La Crónica de Quinto"],
    languageMove: [
      "Synthesize spoken interviews and written records objectively using according to, while, and however",
      "Sintetizar entrevistas habladas y registros escritos con objetividad usando according to, while y however",
    ],
    keyUse: "Inform",
    domains: ["Listening", "Writing"],
    primaryMode: "write",
    skillId: "reading.synthesis",
    priorSkillId: "listening.comparisons",
    nextSkillId: "writing.clarity",
    skillRationale: [
      "Combine spoken quotes with a written budget record, attribute each fact accurately, and revise for balanced journalistic clarity.",
      "Combina citas habladas con un registro de presupuesto escrito, atribuye cada dato con precisión y revisa para lograr claridad periodística.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Comparisons", "Escuchar: Comparaciones"], href: "Listening" },
      next: { label: ["Writing Studio: Revise for Clarity", "Estudio de escritura: Revisar claridad"], href: "write" },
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
    promptId: "cur-g5-news-v1",
    stateIds: ["g5-news-start", "g5-news-clues", "g5-news-decide", "g5-news-board", "g5-news-draft"],
    scaffoldIds: ["g5-news-transcript", "g5-news-frames", "g5-news-bank"],
    textAlternative: [
      "Full readable audio interview transcript, budget memo, button-based synthesis board, and typed article editor.",
      "Transcripción completa de entrevistas, memo de presupuesto, tablero con botones y editor escrito.",
    ],
    transferTaskId: "cur-g5-news-transfer-v1",
    audienceStates: {
      start: ["Chronicle Desk: Synthesizing 3 sources on the Makerspace launch.", "Mesa de Crónica: Sintetizando 3 fuentes sobre el Makerspace."],
      clues: ["Chronicle Desk: Quotes and budget figures cross-checked.", "Mesa de Crónica: Citas y cifras de presupuesto verificadas."],
      decide: ["Chronicle Desk: Balanced lead angle approved.", "Mesa de Crónica: Enfoque equilibrado aprobado."],
      build: ["Chronicle Desk: Source facts grouped by speaker and record.", "Mesa de Crónica: Datos agrupados por fuente y registro."],
      explain: ["Chronicle Desk: Article draft ready for editor review.", "Mesa de Crónica: Borrador de artículo listo para edición."],
    },
    source: {
      kind: "audio-notes",
      sceneArt: "newsroom",
      heading: ["Audio Interviews + Budget Memo: Room 12 Makerspace", "Entrevistas en audio + Memo: Makerspace del Salón 12"],
      intro: [
        "Listen to librarian Ms. Cho and fifth grader Leo, read the budget memo below, and inspect at least two clues.",
        "Escucha a la bibliotecaria Sra. Cho y al estudiante Leo, lee el memo de presupuesto abajo e inspecciona al menos dos pistas.",
      ],
      audioScript:
        "Ms. Cho: Turning the back half of the library into a Makerspace lets classes build circuits and cardboard prototypes, though we need acoustic panels so power drills do not disturb quiet readers. Leo: My science partner and I loved testing our wind-car gears there, and we hope the Makerspace stays open two afternoons a week after school.",
      passages: [
        {
          title: "District Grant Memo — Room 12",
          text: "A $3,200 local foundation grant funded 4 workbenches, hand tools, and 6 acoustic sound-absorbing panels. After-school hours will begin in April once two parent volunteers complete tool-safety training.",
        },
      ],
      clues: [
        { id: "g5-n1", label: "Noise concern & fix", detail: "Ms. Cho noted quiet readers need protection from tool noise; the grant already funded 6 acoustic panels.", kind: "synthesis" },
        { id: "g5-n2", label: "Student demand", detail: "Leo praised hands-on wind-car testing and asked for two after-school afternoons.", kind: "perspective" },
        { id: "g5-n3", label: "April launch condition", detail: "The $3,200 grant memo confirms after-school hours start in April once two parent volunteers finish safety training.", kind: "record" },
      ],
    },
    decide: {
      prompt: ["Which lead paragraph best synthesizes ALL THREE sources accurately and objectively?", "¿Qué párrafo inicial sintetiza mejor LAS TRES fuentes con precisión y objetividad?"],
      options: [
        { id: "opt-synth", text: "Funded by a $3,200 grant, the new library Makerspace is already drawing excited builders like Leo, while six sound-absorbing panels address noise concerns and after-school hours await two trained parent volunteers in April." },
        { id: "opt-bias", text: "The noisy Makerspace ruined the entire library and will never open after school." },
        { id: "opt-one", text: "Leo built a wind car in Room 12." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-synth"],
        misconceptions: {
          "opt-bias": { thinking: ["That uses emotional bias and ignores the 6 acoustic panels and the April volunteer plan.", "Eso usa sesgo emocional e ignora los 6 paneles acústicos y el plan de voluntarios de abril."] },
          "opt-one": { thinking: ["That only captures one tiny detail from one source, missing the grant memo and Ms. Cho's concern.", "Eso solo capta un pequeño detalle de una fuente y omite el memo y la inquietud de la Sra. Cho."] },
        },
      },
      coach: {
        noticePrompt: ["Notice how the budget memo directly answers BOTH Ms. Cho's noise concern AND Leo's after-school hope.", "Nota cómo el memo responde directamente TANTO a la inquietud de ruido de la Sra. Cho COMO al deseo de Leo."],
        hint: ["Synthesis connects how one source answers a question raised by another source.", "La síntesis conecta cómo una fuente responde a una pregunta planteada por otra."],
        scaffold: ["Ms. Cho's noise concern <-> 6 acoustic panels. Leo's after-school hope <-> April launch with 2 trained parent volunteers.", "Ruido (Sra. Cho) <-> 6 paneles acústicos. Tarde (Leo) <-> abril con 2 padres capacitados."],
        workedContrast: ["Contrast: Summarizing each source separately feels choppy; synthesizing shows how all three pieces connect.", "Contraste: Resumir cada fuente aparte suena cortado; sintetizar muestra cómo encajan las tres piezas."],
      },
    },
    build: {
      prompt: ["Sort each detail into Stakeholder Question / Hope or Grant Memo Answer.", "Clasifica cada detalle en Inquietud / Deseo o Respuesta del memo."],
      slots: [
        { id: "stakeholder", label: ["Stakeholder Question / Hope", "Inquietud / Deseo"] },
        { id: "memo", label: ["Grant Memo Answer", "Respuesta del memo"] },
      ],
      items: [
        { id: "g5-nb1", text: "Ms. Cho wants to protect quiet library readers from tool noise." },
        { id: "g5-nb2", text: "Leo hopes the Makerspace opens two afternoons a week after school." },
        { id: "g5-nb3", text: "The $3,200 grant funds 6 acoustic sound-absorbing panels." },
        { id: "g5-nb4", text: "After-school hours start in April once two parent volunteers finish safety training." },
      ],
      checkRule: { kind: "slots", accepted: { "g5-nb1": ["stakeholder"], "g5-nb2": ["stakeholder"], "g5-nb3": ["memo"], "g5-nb4": ["memo"] } },
      coach: {
        noticePrompt: ["Match each spoken concern or hope to the written grant fact that answers it.", "Empareja cada inquietud o deseo hablado con el dato escrito del memo que le responde."],
        hint: ["Interviews = hopes/concerns; Grant Memo = concrete answers (panels & April training).", "Entrevistas = deseos/inquietudes; Memo = respuestas concretas (paneles y capacitación en abril)."],
        scaffold: ["Noise concern & after-school hope = Stakeholder. 6 panels & April launch = Grant Memo.", "Ruido y horario vespertino = Inquietud/Deseo. 6 paneles y abril = Memo."],
        workedContrast: ["Contrast: Pairing a stakeholder concern with the official solution produces balanced, informative journalism.", "Contraste: Emparejar una inquietud con la solución oficial produce periodismo equilibrado e informativo."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a 3-4 sentence Chronicle news brief synthesizing Ms. Cho's interview, Leo's interview, and the $3,200 grant memo. Use attribution phrases (according to, while, however).",
        "Escribe una nota de 3 o 4 oraciones para La Crónica sintetizando las entrevistas de la Sra. Cho y Leo junto con el memo de $3,200. Usa frases de atribución (according to, while, however).",
      ],
      connectors: ["according to", "while", "however", "although", "in addition"],
      evidenceTerms: ["$3,200", "Makerspace", "Ms. Cho", "acoustic panels", "Leo", "wind-car", "April", "parent volunteers"],
      checklist: [
        ["I synthesized all three sources (Ms. Cho, Leo, and the $3,200 grant memo).", "Sinteticé las tres fuentes (Sra. Cho, Leo y el memo de $3,200)."],
        ["I showed how the grant memo addresses both noise (6 acoustic panels) and after-school hours (April).", "Mostré cómo el memo responde tanto al ruido (6 paneles) como al horario vespertino (abril)."],
        ["I used objective attribution phrases such as according to, while, or however.", "Usé frases objetivas de atribución como according to, while o however."],
      ],
      scaffolds: {
        frames: [
          "According to the $3,200 grant memo, the new Makerspace includes ___, which addresses Ms. Cho's concern about ___.",
          "While fifth grader Leo hopes for ___, the memo explains that after-school hours will begin in ___ once ___.",
        ],
        framesEs: [
          "Según el memo de $3,200, el nuevo Makerspace incluye ___, lo que atiende la inquietud de la Sra. Cho sobre ___.",
          "Mientras Leo espera ___, el memo explica que el horario vespertino empezará en ___ una vez que ___.",
        ],
        wordBank: ["according to", "synthesizes", "acoustic panels", "quiet readers", "parent volunteers", "while", "however"],
      },
    },
    revise: {
      prompt: [
        "Copy-edit your article for objectivity and attribution. Check that every fact names its source (Ms. Cho, Leo, or the grant memo) and remove any personal opinion words.",
        "Edita tu artículo para objetividad y atribución. Verifica que cada dato nombre su fuente y elimina palabras de opinión personal.",
      ],
    },
    transfer: {
      id: "cur-g5-news-transfer-v1",
      title: ["New Synthesis Check: School Orchestra Storage", "Nueva síntesis: Almacén de orquesta"],
      passage:
        "Interview 1 (Music Teacher): 'Cellos are crowded in the hallway closet.' Interview 2 (Student): 'Our practice starts late because finding instruments takes 10 minutes.' Facilities Memo: 'Wall racks arrive Friday to hold 24 cellos cleanly.'",
      prompt: ["Which sentence best synthesizes all three sources?", "¿Qué oración sintetiza mejor las tres fuentes?"],
      options: [
        { id: "tr-nw-a", text: "New wall racks arriving Friday will hold 24 cellos cleanly, solving the hallway crowding and 10-minute practice delays reported by teachers and students." },
        { id: "tr-nw-b", text: "Students should stop playing the cello because closets are small." },
        { id: "tr-nw-c", text: "Wall racks are arriving on Friday." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-nw-a"],
        misconceptions: {
          "tr-nw-b": { thinking: ["That inserts an opinion and ignores the Friday wall-rack solution.", "Eso inserta una opinión e ignora la solución de los soportes del viernes."] },
          "tr-nw-c": { thinking: ["That only mentions the memo and leaves out why the racks matter to teachers and students.", "Eso solo menciona el memo y omite por qué importan los soportes a docentes y estudiantes."] },
        },
      },
      coach: {
        noticePrompt: ["How do the Friday wall racks solve BOTH the teacher's and student's issues?", "¿Cómo resuelven los soportes del viernes los problemas de la maestra y del estudiante?"],
        hint: ["Connect 24-cello wall racks -> ends crowding AND cuts 10-minute delays.", "Conecta soportes para 24 chelos -> acaba el amontonamiento Y quita retrasos de 10 minutos."],
        scaffold: ["Crowded closet + 10-min delay + Friday 24-cello racks = complete 3-source synthesis.", "Armario lleno + retraso de 10 min + soportes el viernes = síntesis completa."],
        workedContrast: ["Contrast: Synthesis weaves problem and solution across all sources in one tight sentence.", "Contraste: La síntesis teje problema y solución entre todas las fuentes en una oración precisa."],
      },
    },
    familyCopy: {
      practiced: ["Synthesized two audio interviews and a written budget memo into an objective school news brief.", "Sintetizó dos entrevistas en audio y un memo de presupuesto en una nota periodística objetiva."],
      revised: ["Copy-edited for clear source attribution and removed personal opinion wording.", "Editó para atribución clara de fuentes y eliminó frases de opinión personal."],
      languageMove: ["Weaving multiple sources together objectively with according to, while, and however.", "Tejer varias fuentes con objetividad usando according to, while y however."],
      question: ["How did the grant memo answer both Ms. Cho's concern and Leo's hope?", "¿Cómo respondió el memo de subvención tanto a la inquietud de la Sra. Cho como al deseo de Leo?"],
      offScreen: ["After reading or hearing two family opinions on a topic, practice a 2-sentence 'news summary' that represents both fairly.", "Tras escuchar dos opiniones en casa sobre un tema, practiquen un «resumen periodístico» de 2 oraciones que represente a ambos con justicia."],
    },
  },

  // ── 3. Community Design (Reading + Speaking · Social Studies · ELD-SS · Argue)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g5-community-design",
    band: "3-5",
    grades: ["5"],
    experienceMode: "investigation-studio",
    topicTags: ["civics", "urban-design", "accessibility", "argue"],
    title: ["Community Design: Safe Routes Studio", "Diseño comunitario: Rutas seguras"],
    topicTitle: ["Community Design", "Diseño comunitario"],
    tagline: [
      "Analyze a neighborhood traffic audit and two street-redesign blueprints, then deliver a persuasive spoken argument for safer crossings.",
      "Analiza una auditoría de tráfico vecinal y dos planos de rediseño vial, luego presenta un argumento oral persuasivo por cruces seguros.",
    ],
    curiosityChip: ["How do curb extensions and raised crosswalks protect walkers?", "¿Cómo protegen a los peatones las extensiones de acera y los cruces elevados?"],
    audience: ["The City Transportation Design Review Board", "La Junta de Revisión de Diseño de Transporte"],
    languageMove: [
      "Construct a persuasive civic argument citing safety data and addressing driver concerns",
      "Construir un argumento cívico persuasivo citando datos de seguridad y respondiendo inquietudes",
    ],
    keyUse: "Argue",
    domains: ["Reading", "Speaking"],
    primaryMode: "speak",
    skillId: "speaking.cohesion",
    priorSkillId: "speaking.evidence",
    nextSkillId: "writing.transitions",
    skillRationale: [
      "Back a street-design proposal with traffic-audit numbers, respond calmly to a driver counterclaim, and deliver a cohesive spoken argument.",
      "Respalda una propuesta de diseño vial con datos de auditoría, responde con calma a una objeción y ofrece un argumento oral coherente.",
    ],
    activityLinks: {
      prior: { label: ["Speaking: Use Evidence", "Hablar: Usar evidencia"], href: "speak" },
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
    promptId: "cur-g5-des-v1",
    stateIds: ["g5-des-start", "g5-des-clues", "g5-des-decide", "g5-des-board", "g5-des-pitch"],
    scaffoldIds: ["g5-des-frames", "g5-des-bank"],
    textAlternative: [
      "Readable redesign briefs, traffic-audit table, button-based board, and typed speaking option.",
      "Informes de rediseño legibles, tabla de auditoría de tráfico, tablero con botones y opción escrita.",
    ],
    transferTaskId: "cur-g5-des-transfer-v1",
    audienceStates: {
      start: ["Design Board: Reviewing two plans for Lincoln & 4th Ave.", "Junta de Diseño: Revisando dos planes para Lincoln y 4ta Ave."],
      clues: ["Design Board: Speed, distance, and delay figures logged.", "Junta de Diseño: Velocidad, distancia y demora registradas."],
      decide: ["Design Board: Evidence-backed street plan selected.", "Junta de Diseño: Plan vial con evidencia elegido."],
      build: ["Design Board: Safety gains and driver trade-offs sorted.", "Junta de Diseño: Beneficios de seguridad y límites ordenados."],
      explain: ["Design Board: Spoken testimony ready to refine.", "Junta de Diseño: Testimonio oral listo para refinar."],
    },
    source: {
      kind: "two-summaries",
      sceneArt: "map",
      heading: ["Traffic Audit: Lincoln & 4th Avenue School Crossing", "Auditoría de tráfico: Cruce escolar Lincoln y 4ta Ave."],
      intro: [
        "Read both redesign options for the busy crossing outside Lincoln Elementary and inspect the traffic audit table.",
        "Lee ambas opciones de rediseño para el cruce frente a la escuela Lincoln y revisa la tabla de auditoría.",
      ],
      passages: [
        {
          title: "Option 1: Fresh Paint Only",
          text: "Repaints faded white crosswalk stripes and adds a yellow sign for $3,000. City studies show paint alone cuts average car speed from 34 mph to 32 mph, leaving walkers crossing 42 feet of exposed asphalt.",
        },
        {
          title: "Option 2: Curb Extensions & Raised Crosswalk",
          text: "Widens sidewalk corners (shortening crossing distance from 42 feet to 26 feet) and raises the crosswalk to sidewalk level so cars naturally slow to 18 mph. Costs $26,000 and adds only 9 seconds to a driver's commute.",
        },
      ],
      dataTable: {
        caption: "Lincoln & 4th Ave. Redesign Metrics",
        headers: ["Design Option", "Avg Car Speed", "Crossing Distance", "Driver Delay"],
        rows: [
          ["Fresh Paint Only", "32 mph", "42 feet", "0 seconds"],
          ["Curb Extensions + Raised Crosswalk", "18 mph", "26 feet", "9 seconds"],
        ],
      },
      clues: [
        { id: "g5-ds1", label: "Speed drop", detail: "The raised crosswalk slows average car speeds from 34 mph down to 18 mph, versus 32 mph with paint alone.", kind: "evidence" },
        { id: "g5-ds2", label: "Shorter crossing", detail: "Curb extensions cut exposed walking distance from 42 feet to 26 feet and improve sightlines.", kind: "evidence" },
        { id: "g5-ds3", label: "Minimal driver impact", detail: "Some drivers worry about traffic, yet the audit measures only a 9-second commute delay.", kind: "counterclaim" },
      ],
    },
    decide: {
      prompt: ["Which argument best justifies Option 2 while fairly answering drivers' main worry?", "¿Qué argumento justifica mejor la Opción 2 respondiendo con justicia a la principal inquietud de los conductores?"],
      options: [
        { id: "opt-curb", text: "Although Option 2 adds 9 seconds for drivers, it slows cars from 34 to 18 mph and cuts crossing distance from 42 to 26 feet." },
        { id: "opt-paint", text: "Fresh paint slows cars to 18 mph and shortens the street to 26 feet." },
        { id: "opt-ban", text: "Close Lincoln Avenue to all ambulances and buses permanently." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-curb"],
        misconceptions: {
          "opt-paint": { thinking: ["Check the table: paint only lowers speed to 32 mph and leaves the crossing 42 feet wide.", "Revisa la tabla: la pintura solo baja la velocidad a 32 mph y deja el cruce de 42 pies."] },
          "opt-ban": { thinking: ["Closing the street to emergency vehicles was not proposed and is unnecessary when a raised crosswalk works.", "Cerrar la calle a vehículos de emergencia no se propuso ni es necesario."] },
        },
      },
      coach: {
        noticePrompt: ["Compare the 9-second driver delay with the 16-foot shorter crossing and 18 mph speed.", "Compara la demora de 9 segundos con el cruce 16 pies más corto y la velocidad de 18 mph."],
        hint: ["Use 'Although...' to put the tiny 9-second delay next to the huge safety gains.", "Usa «Although...» para poner la pequeña demora de 9 segundos junto a las grandes ganancias de seguridad."],
        scaffold: ["Trade-off: 9 seconds for drivers. Safety gain: speed 34 -> 18 mph, distance 42 -> 26 ft.", "Límite: 9 segundos para conductores. Ganancia: velocidad 34 -> 18 mph, distancia 42 -> 26 pies."],
        workedContrast: ["Contrast: Naming the exact 9-second delay directly neutralizes fears of 'terrible traffic jams.'", "Contraste: Nombrar los 9 segundos exactos neutraliza el miedo a «atascos terribles»."],
      },
    },
    build: {
      prompt: ["Sort each design card into Safety Evidence (Option 2), Limit of Paint Alone (Option 1), or Counterclaim Rebuttal.", "Clasifica cada tarjeta en Evidencia de seguridad (Opción 2), Límite de pintura (Opción 1) o Respuesta a contraargumento."],
      slots: [
        { id: "safety", label: ["Safety Evidence (Option 2)", "Evidencia de seguridad"] },
        { id: "paint-lim", label: ["Limit of Paint (Option 1)", "Límite de pintura"] },
        { id: "rebut", label: ["Counterclaim Rebuttal", "Respuesta a objeción"] },
      ],
      items: [
        { id: "g5-dsb1", text: "Slows cars to 18 mph and cuts crossing distance from 42 feet to 26 feet." },
        { id: "g5-dsb2", text: "Paint alone leaves average car speed at 32 mph across 42 feet of open asphalt." },
        { id: "g5-dsb3", text: "Audit measurements show Option 2 adds only 9 seconds to a driver's trip." },
      ],
      checkRule: { kind: "slots", accepted: { "g5-dsb1": ["safety"], "g5-dsb2": ["paint-lim"], "g5-dsb3": ["rebut"] } },
      coach: {
        noticePrompt: ["Which card directly answers drivers who worry about long traffic delays?", "¿Qué tarjeta responde directamente a conductores que temen grandes retrasos?"],
        hint: ["'Adds only 9 seconds' is your counterclaim rebuttal.", "«Agrega solo 9 segundos» es tu respuesta al contraargumento."],
        scaffold: ["18 mph & 26 ft = Safety Evidence. 32 mph & 42 ft = Limit of Paint. 9 seconds = Rebuttal.", "18 mph y 26 pies = Seguridad. 32 mph y 42 pies = Límite de pintura. 9 segundos = Respuesta."],
        workedContrast: ["Contrast: Organizing claim -> evidence -> rebuttal gives spoken testimony a crisp, persuasive arc.", "Contraste: Organizar tesis -> evidencia -> respuesta da al testimonio oral un arco persuasivo claro."],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Deliver a 45-second spoken argument to the Design Review Board. Recommend Option 2, compare its speed and crossing-distance numbers against paint alone, and rebut the driver-delay concern.",
        "Presenta un argumento oral de 45 segundos ante la Junta de Diseño. Recomienda la Opción 2, compara velocidad y distancia frente a solo pintura y responde a la inquietud de demora.",
      ],
      connectors: ["although", "whereas", "because", "therefore", "however"],
      evidenceTerms: ["18 mph", "32 mph", "26 feet", "42 feet", "9 seconds", "curb extensions", "raised crosswalk"],
      checklist: [
        ["I clearly recommended Option 2 (curb extensions and raised crosswalk).", "Recomendé claramente la Opción 2 (extensiones de acera y cruce elevado)."],
        ["I contrasted Option 2's speed (18 mph) and distance (26 ft) with Option 1 (32 mph, 42 ft).", "Contrasté la velocidad (18 mph) y distancia (26 pies) con la Opción 1 (32 mph, 42 pies)."],
        ["I answered driver delay worries using the 9-second audit measurement.", "Respondí a la inquietud de demora usando la medición de 9 segundos."],
      ],
      scaffolds: {
        frames: [
          "Whereas fresh paint leaves cars at ___ mph across ___ feet, Option 2 slows traffic to ___ mph and shortens the walk to ___ feet.",
          "Although some drivers worry about delays, the audit shows Option 2 adds only ___. Therefore, ___.",
        ],
        framesEs: [
          "Mientras la pintura deja los autos a ___ mph en ___ pies, la Opción 2 baja la velocidad a ___ mph y acorta el cruce a ___ pies.",
          "Aunque algunos conductores temen demoras, la auditoría muestra que solo agrega ___. Por lo tanto, ___.",
        ],
        wordBank: ["curb extensions", "raised crosswalk", "whereas", "although", "9 seconds", "sightlines", "therefore"],
      },
    },
    revise: {
      prompt: [
        "Review your spoken testimony. Tighten your opening sentence so the Design Board hears your claim immediately, and verify every audit number.",
        "Revisa tu testimonio oral. Ajusta tu oración inicial para que la Junta escuche tu tesis de inmediato y verifica cada cifra.",
      ],
    },
    transfer: {
      id: "cur-g5-des-transfer-v1",
      title: ["New Design Check: Wheelchair Ramp Slope", "Nuevo diseño: Pendiente de rampa"],
      passage:
        "Design X builds a short steep ramp at the library steps ($4,000, too steep for manual wheelchairs to climb solo). Design Y adds a gentle switchback ramp ($9,500, meets accessibility standards for independent use by wheelchairs and strollers).",
      prompt: ["Which civic argument best justifies Design Y?", "¿Qué argumento cívico justifica mejor el Diseño Y?"],
      options: [
        { id: "tr-ds-a", text: "Although Design Y costs more up front, it lets wheelchair users and strollers use the library independently, whereas Design X fails accessibility standards." },
        { id: "tr-ds-b", text: "Design X is better because a steep ramp is faster to walk down." },
        { id: "tr-ds-c", text: "Both ramps allow independent wheelchair access." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-ds-a"],
        misconceptions: {
          "tr-ds-b": { thinking: ["A ramp too steep for manual wheelchairs defeats the entire purpose of building an accessible entrance.", "Una rampa demasiado empinada para sillas de ruedas derrota el propósito de hacer la entrada accesible."] },
          "tr-ds-c": { thinking: ["The passage explicitly states Design X is too steep for solo wheelchair use.", "El texto indica explícitamente que el Diseño X es demasiado empinado para uso independiente."] },
        },
      },
      coach: {
        noticePrompt: ["Compare upfront cost against whether the ramp actually works for everyone.", "Compara el costo inicial con si la rampa realmente funciona para todos."],
        hint: ["Acknowledge Design Y's higher cost with 'Although...' and prove why Design X falls short.", "Reconoce el mayor costo del Diseño Y con «Although...» y demuestra por qué el X se queda corto."],
        scaffold: ["Higher cost ($9,500 vs. $4,000) outweighed by meeting standards for independent wheelchair & stroller use.", "Mayor costo ($9,500 vs. $4,000) superado por cumplir normas de uso independiente."],
        workedContrast: ["Contrast: Spending less on a design that fails its core safety/access goal is false economy.", "Contraste: Gastar menos en un diseño que falla su meta central de seguridad o acceso es un falso ahorro."],
      },
    },
    familyCopy: {
      practiced: ["Constructed a spoken civic argument for safer school crossings using speed and distance audit data.", "Construyó un argumento cívico oral por cruces escolares seguros usando datos de velocidad y distancia."],
      revised: ["Sharpened the opening claim and verified all traffic-audit figures and the 9-second rebuttal.", "Precisó la tesis inicial y verificó todas las cifras de auditoría y la respuesta de 9 segundos."],
      languageMove: ["Using whereas, although, and therefore to pair quantitative safety evidence with a calm rebuttal.", "Usar whereas, although y therefore para unir evidencia de seguridad con una respuesta serena."],
      question: ["How did the 9-second delay statistic help you answer drivers' concerns?", "¿Cómo te ayudó el dato de 9 segundos de demora para responder a los conductores?"],
      offScreen: ["On your next walk near a busy street, point out one design feature (crosswalk, curb ramp, or signal) that helps pedestrians stay safe.", "En su próxima caminata cerca de una calle transitada, señalen un detalle de diseño (cruce, rampa o semáforo) que proteja a peatones."],
    },
  },

  // ── 4. Space Investigation (Listening + Speaking · Science · ELD-SC · Explain)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g5-space-investigation",
    band: "3-5",
    grades: ["5"],
    experienceMode: "investigation-studio",
    topicTags: ["science", "space", "mars", "synthesis", "explain"],
    title: ["Space Investigation: Ancient Mars Delta", "Investigación espacial: Delta antiguo de Marte"],
    topicTitle: ["Space Investigation", "Investigación espacial"],
    tagline: [
      "Listen to mission control telemetry, synthesize rover camera and mineral readings, and explain how three independent clues point to ancient flowing water.",
      "Escucha telemetría de control de misión, sintetiza lecturas de cámara y minerales del rover y explica cómo tres pistas apuntan a agua antigua.",
    ],
    curiosityChip: ["How do scientists prove water once flowed on dry Mars?", "¿Cómo demuestran los científicos que antes corrió agua en el Marte seco?"],
    audience: ["Students dialing into the Planetary Science Live Q&A", "Estudiantes conectados a la sesión de Ciencia Planetaria en vivo"],
    languageMove: [
      "Synthesize multiple lines of scientific evidence using corroborates, indicates, and together",
      "Sintetizar varias líneas de evidencia científica usando corroborates, indicates y together",
    ],
    keyUse: "Explain",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "speaking.reasoning",
    priorSkillId: "listening.visual-context",
    nextSkillId: "speaking.cohesion",
    skillRationale: [
      "Combine audio telemetry with a rover sensor table, then synthesize all three lines of evidence into a cohesive scientific explanation.",
      "Combina telemetría en audio con una tabla de sensores del rover y sintetiza las tres líneas de evidencia en una explicación científica coherente.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Visual Context", "Escuchar: Contexto visual"], href: "Listening" },
      next: { label: ["Speaking Studio: Cohesion", "Estudio oral: Cohesión"], href: "speak" },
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
    promptId: "cur-g5-spa-v1",
    stateIds: ["g5-spa-start", "g5-spa-clues", "g5-spa-decide", "g5-spa-board", "g5-spa-qa"],
    scaffoldIds: ["g5-spa-transcript", "g5-spa-frames", "g5-spa-bank"],
    textAlternative: [
      "Full readable telemetry transcript, rover instrument table, button-based synthesis board, and typed Q&A option.",
      "Transcripción completa de telemetría, tabla de instrumentos del rover, tablero con botones y opción escrita.",
    ],
    transferTaskId: "cur-g5-spa-transfer-v1",
    audienceStates: {
      start: ["Mission Control: Three rover instruments just sent data from Crater Rim 7.", "Control de Misión: Tres instrumentos del rover enviaron datos del Borde 7."],
      clues: ["Mission Control: Pebble, clay, and delta clues verified.", "Control de Misión: Pistas de guijarros, arcilla y delta verificadas."],
      decide: ["Mission Control: Multi-instrument conclusion confirmed.", "Control de Misión: Conclusión multi-instrumento confirmada."],
      build: ["Mission Control: Evidence table organized by sensor.", "Control de Misión: Tabla de evidencia organizada por sensor."],
      explain: ["Mission Control: Live Q&A explanation ready to polish.", "Control de Misión: Explicación para la sesión lista para pulir."],
    },
    source: {
      kind: "audio-notes",
      sceneArt: "space",
      heading: ["Mission Audio & Rover Sensor Log: Jezero-Style Crater", "Audio de misión y sensores del rover: Cráter antiguo"],
      intro: [
        "Listen to planetary geologist Dr. Morales and inspect the three rover instrument readings below.",
        "Escucha a la geóloga planetaria Dra. Morales y revisa las lecturas de los tres instrumentos del rover.",
      ],
      audioScript:
        "Mission update from Crater Rim 7. Today's Mars surface is bone-dry and freezing, yet three separate rover instruments point to an ancient river. First, the overhead orbiter mapped a fan-shaped sediment delta where a winding channel meets the crater floor. Second, the wheel camera photographed smooth, rounded pebbles—the kind tumbled by steady flowing currents rather than sharp wind-blasted rocks. Third, the laser spectrometer detected clay minerals that only form when rock sits in liquid water for long periods.",
      dataTable: {
        caption: "Rover Multi-Instrument Evidence Log",
        headers: ["Instrument", "What It Detected", "Why It Matters"],
        rows: [
          ["Orbiter Map", "Fan-shaped sediment delta", "Matches where rivers slow into lakes"],
          ["Wheel Camera", "Smooth, rounded pebbles", "Tumbled by flowing currents, not sharp wind"],
          ["Laser Spectrometer", "Clay minerals in rock layers", "Form only in long-lasting liquid water"],
        ],
      },
      clues: [
        { id: "g5-s1", label: "Fan-shaped delta", detail: "The orbiter mapped a winding channel feeding a fan-shaped sediment delta on the crater floor.", kind: "evidence" },
        { id: "g5-s2", label: "Rounded pebbles", detail: "Wheel cameras captured smooth, rounded pebbles tumbled by flowing currents.", kind: "evidence" },
        { id: "g5-s3", label: "Water-formed clays", detail: "The laser spectrometer found clay minerals that only form in long-lasting liquid water.", kind: "evidence" },
      ],
    },
    decide: {
      prompt: ["Why are scientists confident ancient liquid water flowed here even though Mars is dry today?", "¿Por qué confían los científicos en que corrió agua líquida antigua aquí aunque Marte hoy esté seco?"],
      options: [
        { id: "opt-three", text: "Three independent instruments—the delta map, rounded pebbles, and clay minerals—all corroborate long-lasting flowing water." },
        { id: "opt-rain", text: "The wheel camera photographed rain falling on the rover today." },
        { id: "opt-wind", text: "Wind alone created clay minerals and smooth river deltas." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-three"],
        misconceptions: {
          "opt-rain": { thinking: ["Dr. Morales stated today's Mars surface is bone-dry and freezing; the clues are from ancient water.", "La Dra. Morales indicó que Marte hoy está seco y helado; las pistas son de agua antigua."] },
          "opt-wind": { thinking: ["Wind makes sharp blasted rocks and cannot form water-dependent clay minerals.", "El viento deja rocas filosas y no forma minerales de arcilla que requieren agua líquida."] },
        },
      },
      coach: {
        noticePrompt: ["How do the orbiter, camera, and laser spectrometer back each other up?", "¿Cómo se respaldan entre sí el orbitador, la cámara y el espectrómetro láser?"],
        hint: ["One clue could be questioned, yet three independent instruments all point to liquid water.", "Una sola pista podría dudarse, pero tres instrumentos independientes apuntan al agua líquida."],
        scaffold: ["Fan delta (shape) + rounded pebbles (tumbling current) + clay minerals (chemistry) -> strong synthesis for ancient water.", "Delta en abanico (forma) + guijarros lisos (corriente) + arcillas (química) -> fuerte síntesis."],
        workedContrast: ["Contrast: Citing multiple independent instruments is far more convincing than relying on a single photo.", "Contraste: Citar varios instrumentos independientes es mucho más convincente que depender de una sola foto."],
      },
    },
    build: {
      prompt: ["Match each piece of Mars evidence to the instrument that gathered it.", "Empareja cada evidencia de Marte con el instrumento que la obtuvo."],
      slots: [
        { id: "orbiter", label: ["Orbiter Map", "Mapa del orbitador"] },
        { id: "camera", label: ["Wheel Camera", "Cámara de rueda"] },
        { id: "laser", label: ["Laser Spectrometer", "Espectrómetro láser"] },
      ],
      items: [
        { id: "g5-sb1", text: "Winding channel emptying into a fan-shaped sediment delta." },
        { id: "g5-sb2", text: "Smooth, rounded pebbles tumbled by steady flowing currents." },
        { id: "g5-sb3", text: "Clay minerals that only form in long-lasting liquid water." },
      ],
      checkRule: { kind: "slots", accepted: { "g5-sb1": ["orbiter"], "g5-sb2": ["camera"], "g5-sb3": ["laser"] } },
      coach: {
        noticePrompt: ["Match landform scale (delta), close-up rock shape (pebbles), and chemical composition (clays) to each tool.", "Empareja la escala del terreno (delta), forma de roca (guijarros) y química (arcillas) con cada herramienta."],
        hint: ["Orbiter sees huge landforms; camera sees pebbles; laser tests mineral chemistry.", "El orbitador ve terrenos grandes; la cámara ve guijarros; el láser analiza química mineral."],
        scaffold: ["Delta -> Orbiter. Rounded pebbles -> Camera. Clay minerals -> Laser Spectrometer.", "Delta -> Orbitador. Guijarros -> Cámara. Arcillas -> Espectrómetro láser."],
        workedContrast: ["Contrast: Linking each finding to its instrument shows you understand HOW scientists verify claims from millions of miles away.", "Contraste: Conectar cada hallazgo con su instrumento muestra CÓMO verifican los científicos desde millones de millas."],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Answer the Live Q&A question: 'How do scientists know water once flowed on Mars?' Synthesize all three rover instruments using although, indicates, and together.",
        "Responde la pregunta en vivo: «¿Cómo saben los científicos que antes corrió agua en Marte?» Sintetiza los tres instrumentos usando although, indicates y together.",
      ],
      connectors: ["although", "indicates", "together", "because", "therefore", "furthermore"],
      evidenceTerms: ["delta", "orbiter", "rounded pebbles", "camera", "clay minerals", "spectrometer", "liquid water"],
      checklist: [
        ["I acknowledged that Mars is dry today using although.", "Reconocí que Marte está seco hoy usando although."],
        ["I synthesized all three instruments (orbiter delta, camera pebbles, laser clay minerals).", "Sinteticé los tres instrumentos (delta, guijarros y minerales de arcilla)."],
        ["I explained how each clue specifically points to flowing or lasting water.", "Expliqué cómo cada pista apunta específicamente a agua corriente o duradera."],
      ],
      scaffolds: {
        frames: [
          "Although Mars is dry and freezing today, three rover instruments indicate ancient water once flowed there.",
          "The orbiter mapped ___, the wheel camera showed ___, and the laser spectrometer detected ___. Together, these clues prove ___.",
        ],
        framesEs: [
          "Aunque Marte hoy está seco y helado, tres instrumentos del rover indican que antes corrió agua antigua allí.",
          "El orbitador mapeó ___, la cámara mostró ___ y el espectrómetro láser detectó ___. Juntas, estas pistas demuestran ___.",
        ],
        wordBank: ["although", "corroborates", "indicates", "sediment delta", "rounded pebbles", "clay minerals", "together"],
      },
    },
    revise: {
      prompt: [
        "Review your Q&A explanation. Add the contrast explaining why rounded pebbles could not be shaped by wind alone, making your scientific synthesis even sharper.",
        "Revisa tu explicación. Agrega el contraste que explica por qué el viento solo no formaría guijarros redondeados, afinando tu síntesis científica.",
      ],
    },
    transfer: {
      id: "cur-g5-spa-transfer-v1",
      title: ["New Planetary Check: Icy Moon Europa", "Nueva revisión planetaria: Luna helada Europa"],
      passage:
        "Even though Europa's surface is solid ice, spacecraft detected (1) cracked ice plates that shift like rafts, (2) plumes of salty water vapor shooting into space, and (3) a magnetic signature matching a conductive salty layer underneath.",
      prompt: ["Which synthesis statement best mirrors how planetary scientists evaluate Europa?", "¿Qué síntesis refleja mejor cómo evalúan Europa los científicos planetarios?"],
      options: [
        { id: "tr-sp-a", text: "Although Europa's crust is frozen solid, shifting ice plates, salty vapor plumes, and magnetic readings together indicate a liquid ocean beneath the ice." },
        { id: "tr-sp-b", text: "Europa must be completely dry rock because its surface is frozen." },
        { id: "tr-sp-c", text: "Magnetic readings alone prove Europa has sandy beaches." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-sp-a"],
        misconceptions: {
          "tr-sp-b": { thinking: ["That ignores all three spacecraft clues pointing to liquid salty water below the crust.", "Eso ignora las tres pistas de la nave que apuntan a agua salada líquida bajo la corteza."] },
          "tr-sp-c": { thinking: ["Nothing in the passage mentions sandy beaches, and scientists combine all three clues.", "Nada en el texto menciona playas de arena, y los científicos combinan las tres pistas."] },
        },
      },
      coach: {
        noticePrompt: ["How do the three Europa clues corroborate each other, just like the Mars rover clues?", "¿Cómo se corroboran entre sí las tres pistas de Europa, igual que las de Marte?"],
        hint: ["Shifting ice rafts + salty plumes + magnetic layer -> subsurface liquid ocean.", "Placas móviles + chorros salados + firma magnética -> océano líquido subterráneo."],
        scaffold: ["Contrast frozen crust with 3 independent spacecraft readings pointing to a buried salty ocean.", "Contrasta la corteza helada con 3 lecturas independientes que apuntan a un océano salado."],
        workedContrast: ["Contrast: Synthesizing 3 independent sensors turns an exciting hypothesis into strong scientific evidence.", "Contraste: Sintetizar 3 sensores independientes convierte una hipótesis en evidencia científica sólida."],
      },
    },
    familyCopy: {
      practiced: ["Synthesized three Mars rover instruments (orbiter, camera, spectrometer) to explain ancient water.", "Sintetizó tres instrumentos de un rover en Marte para explicar la presencia de agua antigua."],
      revised: ["Added the contrast between water-tumbled rounded pebbles and wind-blasted rocks.", "Agregó el contraste entre guijarros redondeados por agua y rocas erosionadas por viento."],
      languageMove: ["Synthesizing multiple lines of scientific evidence with although, indicates, and together.", "Sintetizar varias líneas de evidencia científica con although, indicates y together."],
      question: ["Why did scientists need all three rover clues instead of just one photo?", "¿Por qué necesitaron los científicos las tres pistas del rover en vez de una sola foto?"],
      offScreen: ["Look at a smooth creek stone or cracked mud puddle outside and talk about what clues it leaves about water after the water is gone.", "Observen una piedra lisa o un charco seco afuera y hablen sobre qué pistas deja el agua después de desaparecer."],
    },
  },

  // ── 5. Scientific Evidence (Reading + Writing · Science · ELD-SC · Argue)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g5-scientific-evidence",
    band: "3-5",
    grades: ["5"],
    experienceMode: "investigation-studio",
    topicTags: ["science", "fair-test", "evidence", "variables", "argue"],
    title: ["Scientific Evidence: Compost Trial Audit", "Evidencia científica: Auditoría de composta"],
    topicTitle: ["Scientific Evidence", "Evidencia científica"],
    tagline: [
      "Audit two fifth-grade plant-growth experiments, spot uncontrolled variables and tiny sample sizes, and argue which study produces trustworthy evidence.",
      "Audita dos experimentos de crecimiento vegetal, detecta variables sin controlar y muestras pequeñas y argumenta cuál estudio ofrece evidencia confiable.",
    ],
    curiosityChip: ["Why can a bigger plant growth number still come from a flawed test?", "¿Por qué un número más grande de crecimiento puede venir de una prueba fallida?"],
    audience: ["The Science Fair Judging Panel", "El Jurado de la Feria de Ciencias"],
    languageMove: [
      "Evaluate experimental validity using academic science terms (controlled variables, sample size, reliable)",
      "Evaluar la validez experimental usando términos científicos (variables controladas, tamaño de muestra, confiable)",
    ],
    keyUse: "Argue",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "reading.evidence-selection-strategy",
    priorSkillId: "reading.compare-sources",
    nextSkillId: "writing.explain-evidence",
    skillRationale: [
      "Critique experimental design across two lab summaries, select valid methodological criteria, and write a rigorous evidence audit.",
      "Evalúa el diseño experimental entre dos informes de laboratorio, selecciona criterios válidos y escribe una auditoría rigurosa.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Compare Sources", "Leer: Comparar fuentes"], href: "reading-room" },
      next: { label: ["Writing Studio: Explain Evidence", "Estudio de escritura: Explicar evidencia"], href: "write" },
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
    promptId: "cur-g5-sci-v1",
    stateIds: ["g5-sci-start", "g5-sci-clues", "g5-sci-decide", "g5-sci-board", "g5-sci-audit"],
    scaffoldIds: ["g5-sci-frames", "g5-sci-bank"],
    textAlternative: [
      "Side-by-side experiment summaries, design-audit table, button-based board, and typed critique.",
      "Resúmenes de experimentos lado a lado, tabla de auditoría, tablero con botones y crítica escrita.",
    ],
    transferTaskId: "cur-g5-sci-transfer-v1",
    audienceStates: {
      start: ["Judging Panel: Auditing Trial A vs. Trial B for reliability.", "Jurado: Auditando la confiabilidad de la Prueba A vs. Prueba B."],
      clues: ["Judging Panel: Sample size and variable controls flagged.", "Jurado: Tamaño de muestra y control de variables marcados."],
      decide: ["Judging Panel: More trustworthy study identified.", "Jurado: Estudio más confiable identificado."],
      build: ["Judging Panel: Valid practices separated from design flaws.", "Jurado: Prácticas válidas separadas de fallas de diseño."],
      explain: ["Judging Panel: Your evidence critique is ready to revise.", "Jurado: Tu crítica de evidencia está lista para revisar."],
    },
    source: {
      kind: "two-summaries",
      sceneArt: "ecosystem",
      heading: ["Science Fair Audit: Does Compost Boost Bean Growth?", "Auditoría científica: ¿La composta acelera el crecimiento de frijoles?"],
      intro: [
        "Both teams tested whether adding compost helps bean sprouts grow taller. Read both lab summaries and inspect the audit table.",
        "Ambos equipos probaron si agregar composta hace crecer más altos los brotes de frijol. Lee ambos informes y revisa la tabla.",
      ],
      passages: [
        {
          title: "Trial A — Sunny Sill Test (2 Plants)",
          text: "Team A put 1 compost plant on a bright south windowsill with daily water, and 1 plain-soil plant on a dim back shelf watered twice a week. The compost plant grew 11 cm taller, so Team A claimed compost always triples growth.",
        },
        {
          title: "Trial B — Controlled Greenhouse Test (20 Plants)",
          text: "Team B planted 10 bean seeds in compost soil and 10 identical seeds in plain soil on the same grow-light table with equal water (50 mL/day). After 3 weeks, compost plants averaged 4.5 cm taller than plain-soil plants.",
        },
      ],
      dataTable: {
        caption: "Experimental Design Comparison",
        headers: ["Feature", "Trial A", "Trial B"],
        rows: [
          ["Sample Size", "2 plants total (1 vs. 1)", "20 plants total (10 vs. 10)"],
          ["Light & Water", "Different (sun+daily vs. dim+2x/wk)", "Identical (same grow light, 50 mL/day)"],
          ["Measured Difference", "+11 cm (unreliable)", "+4.5 cm average (reliable)"],
        ],
      },
      clues: [
        { id: "g5-sc1", label: "Mixed variables (Trial A)", detail: "Team A changed soil, sunlight, AND watering schedule all at once, so nobody knows what caused the +11 cm.", kind: "flaw" },
        { id: "g5-sc2", label: "Tiny sample (Trial A)", detail: "Testing only 1 plant per group is too small—one weak seed can skew the whole result.", kind: "flaw" },
        { id: "g5-sc3", label: "Fair controls (Trial B)", detail: "Team B tested 20 plants under identical light and 50 mL/day water, making the +4.5 cm average trustworthy.", kind: "strength" },
      ],
    },
    decide: {
      prompt: ["Which study gives scientists more trustworthy evidence about compost, and why?", "¿Qué estudio da a los científicos evidencia más confiable sobre la composta y por qué?"],
      options: [
        { id: "opt-b", text: "Trial B, because it used 20 plants and kept light and water identical so only soil type varied." },
        { id: "opt-a", text: "Trial A, because +11 cm is a bigger number than +4.5 cm." },
        { id: "opt-neither", text: "Both studies are equally reliable because both used bean seeds." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-b"],
        misconceptions: {
          "opt-a": { thinking: ["A bigger number means nothing if the compost plant also got extra sunlight and extra water!", "¡Un número mayor no prueba nada si la planta con composta también recibió más sol y más agua!"] },
          "opt-neither": { thinking: ["Changing three variables at once in Trial A makes it impossible to isolate compost's effect.", "Cambiar tres variables a la vez en la Prueba A impide aislar el efecto de la composta."] },
        },
      },
      coach: {
        noticePrompt: ["In Trial A, could the +11 cm growth have come from extra sunlight and daily water instead of compost?", "En la Prueba A, ¿pudo el crecimiento de +11 cm venir de más sol y agua diaria en vez de la composta?"],
        hint: ["A fair test changes ONLY ONE variable (soil) and tests multiple plants.", "Una prueba justa cambia SOLO UNA variable (tierra) y prueba varias plantas."],
        scaffold: ["Trial A = 2 plants + mixed sun/water (flawed). Trial B = 20 plants + controlled light/water (reliable).", "Prueba A = 2 plantas + sol/agua distintos (fallida). Prueba B = 20 plantas + luz/agua iguales (confiable)."],
        workedContrast: ["Contrast: A modest +4.5 cm average from a controlled 20-plant test beats a dramatic +11 cm from a flawed test.", "Contraste: Un promedio modesto de +4.5 cm de una prueba controlada de 20 plantas supera un +11 cm de una prueba fallida."],
      },
    },
    build: {
      prompt: ["Sort each experimental detail into Reliable Evidence Practice (Trial B) or Experimental Design Flaw (Trial A).", "Clasifica cada detalle en Práctica confiable (Prueba B) o Falla de diseño (Prueba A)."],
      slots: [
        { id: "valid", label: ["Reliable Practice (Trial B)", "Práctica confiable (Prueba B)"] },
        { id: "flaw", label: ["Design Flaw (Trial A)", "Falla de diseño (Prueba A)"] },
      ],
      items: [
        { id: "g5-scb1", text: "Testing 10 plants in compost and 10 in plain soil under identical grow lights." },
        { id: "g5-scb2", text: "Giving every plant the exact same 50 mL of water per day." },
        { id: "g5-scb3", text: "Putting the compost plant in bright sun while leaving the plain-soil plant on a dim shelf." },
        { id: "g5-scb4", text: "Drawing a broad claim from only 1 plant per group." },
      ],
      checkRule: { kind: "slots", accepted: { "g5-scb1": ["valid"], "g5-scb2": ["valid"], "g5-scb3": ["flaw"], "g5-scb4": ["flaw"] } },
      coach: {
        noticePrompt: ["Which two cards keep conditions fair and use a solid sample size?", "¿Qué dos tarjetas mantienen condiciones justas y un buen tamaño de muestra?"],
        hint: ["Equal light/water and 20 total plants = Reliable Practice.", "Luz/agua iguales y 20 plantas = Práctica confiable."],
        scaffold: ["10 vs. 10 + 50 mL/day = Reliable. Bright vs. dim + 1 plant per group = Design Flaw.", "10 vs. 10 + 50 mL/día = Confiable. Sol vs. sombra + 1 planta = Falla."],
        workedContrast: ["Contrast: Identifying exact flaws (sample size and mixed variables) lets judges give specific, helpful feedback.", "Contraste: Identificar fallas exactas (muestra y variables mezcladas) permite dar retroalimentación útil."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a 3-4 sentence Science Fair judge's review arguing why Trial B's +4.5 cm result is far more reliable than Trial A's +11 cm result. Use the terms controlled variables and sample size.",
        "Escribe una reseña de 3 o 4 oraciones del jurado argumentando por qué el +4.5 cm de la Prueba B es más confiable que el +11 cm de la Prueba A. Usa los términos controlled variables y sample size.",
      ],
      connectors: ["although", "because", "whereas", "therefore", "however"],
      evidenceTerms: ["controlled variables", "sample size", "20 plants", "2 plants", "50 mL", "4.5 cm", "11 cm", "sunlight", "reliable"],
      checklist: [
        ["I acknowledged Trial A's larger +11 cm number using although.", "Reconocí la cifra mayor de +11 cm de la Prueba A usando although."],
        ["I critiqued Trial A's uncontrolled variables (sunlight and water) and tiny sample size (2 plants).", "Critiqué las variables sin controlar y la muestra pequeña (2 plantas) de la Prueba A."],
        ["I defended Trial B using controlled variables, 20-plant sample size, and the +4.5 cm average.", "Defendí la Prueba B usando variables controladas, muestra de 20 plantas y promedio de +4.5 cm."],
      ],
      scaffolds: {
        frames: [
          "Although Trial A reported a larger ___ cm gain, Trial B provides far more reliable evidence because it controlled variables such as ___.",
          "Whereas Trial A tested a sample size of only ___ plants with uneven sunlight and water, Trial B tested ___ plants identically. Therefore, ___.",
        ],
        framesEs: [
          "Aunque la Prueba A reportó un aumento mayor de ___ cm, la Prueba B ofrece evidencia más confiable porque controló variables como ___.",
          "Mientras la Prueba A usó una muestra de solo ___ plantas con sol y agua desiguales, la Prueba B probó ___ plantas por igual. Por lo tanto, ___.",
        ],
        wordBank: ["controlled variables", "sample size", "reliable", "although", "whereas", "isolate", "therefore"],
      },
    },
    revise: {
      prompt: [
        "Revise your judge's review to include one concrete suggestion for how Team A could fix their experiment next time (such as equal light/water and more plants).",
        "Revisa tu reseña del jurado para incluir una sugerencia concreta de cómo el Equipo A puede corregir su experimento la próxima vez.",
      ],
    },
    transfer: {
      id: "cur-g5-sci-transfer-v1",
      title: ["New Audit Check: Paper Towel Absorbency", "Nueva auditoría: Absorción de toallas de papel"],
      passage:
        "Test 1 dipped Brand X into warm water for 10 seconds and Brand Y into cold water for 3 seconds (1 sheet each). Test 2 dipped 10 sheets of each brand into room-temperature water for exactly 5 seconds.",
      prompt: ["Why is Test 2's conclusion more scientifically valid than Test 1's?", "¿Por qué es más válida científicamente la conclusión de la Prueba 2 que la de la Prueba 1?"],
      options: [
        { id: "tr-sc-a", text: "Test 2 controlled water temperature and dip time while using a 10-sheet sample size per brand." },
        { id: "tr-sc-b", text: "Test 1 is better because 10 seconds is longer than 5 seconds." },
        { id: "tr-sc-c", text: "Water temperature and time never affect paper absorption." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-sc-a"],
        misconceptions: {
          "tr-sc-b": { thinking: ["Giving Brand X 10 seconds while Brand Y only got 3 seconds makes the test completely unfair.", "Dar 10 segundos a la Marca X y solo 3 a la Marca Y hace que la prueba sea totalmente injusta."] },
          "tr-sc-c": { thinking: ["Soaking time directly changes how much water a towel absorbs, so it must be controlled.", "El tiempo de remojo cambia directamente cuánta agua absorbe, así que debe controlarse."] },
        },
      },
      coach: {
        noticePrompt: ["Spot the two controlled variables and the larger sample size in Test 2.", "Ubica las dos variables controladas y la muestra más grande en la Prueba 2."],
        hint: ["Same water temperature + same 5-second dip time + 10 sheets per brand.", "Misma temperatura + mismo tiempo de 5 segundos + 10 hojas por marca."],
        scaffold: ["Test 1 mixed time, temperature, and 1-sheet samples; Test 2 kept temperature & time equal across 10 sheets.", "Prueba 1 mezcló tiempo, temperatura y 1 hoja; Prueba 2 mantuvo todo igual en 10 hojas."],
        workedContrast: ["Contrast: Evaluating how data was collected is just as important as reading the final numbers.", "Contraste: Evaluar cómo se obtuvieron los datos es tan importante como leer los números finales."],
      },
    },
    familyCopy: {
      practiced: ["Audited two plant-growth experiments for controlled variables and sample size.", "Auditó dos experimentos de crecimiento vegetal buscando variables controladas y tamaño de muestra."],
      revised: ["Added constructive feedback showing how the flawed team could redesign a fair test.", "Agregó retroalimentación constructiva sobre cómo rediseñar una prueba justa."],
      languageMove: ["Using academic science terms (controlled variables, sample size, reliable) with although and whereas.", "Usar términos científicos (variables controladas, muestra, confiable) con although y whereas."],
      question: ["Why wasn't Trial A's +11 cm result trustworthy even though it looked bigger than +4.5 cm?", "¿Por qué no era confiable el +11 cm de la Prueba A aunque pareciera mayor que +4.5 cm?"],
      offScreen: ["Next time you see a 'before and after' ad for a product, ask together: 'Was it a fair test with controlled variables and a real sample size?'", "La próxima vez que vean un anuncio de «antes y después», pregunten juntos: «¿Fue una prueba justa con variables controladas y una muestra real?»"],
    },
  },

  // ── 6. Historical Perspectives (Reading + Writing · Social Studies · ELD-SS · Explain)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g5-historical-perspectives",
    band: "3-5",
    grades: ["5"],
    experienceMode: "investigation-studio",
    topicTags: ["history", "perspectives", "synthesis", "explain"],
    title: ["Historical Perspectives: The 1852 Canal", "Perspectivas históricas: El canal de 1852"],
    topicTitle: ["Historical Perspectives", "Perspectivas históricas"],
    tagline: [
      "Compare two primary-style 1852 accounts of a new shipping canal—a town grain merchant and a riverside ferry family—and synthesize how one event affected groups differently.",
      "Compara dos relatos de 1852 sobre un nuevo canal de carga—un comerciante de granos y una familia barquera—y sintetiza cómo un mismo evento afectó distinto a cada grupo.",
    ],
    curiosityChip: ["Why did the same 1852 canal bring opportunity to one family and hardship to another?", "¿Por qué el mismo canal de 1852 trajo oportunidades a una familia y dificultades a otra?"],
    audience: ["Readers of the fifth-grade Museum Voices Anthology", "Lectores de la Antología Voces del Museo de quinto grado"],
    languageMove: [
      "Synthesize contrasting historical perspectives using from the perspective of, whereas, and both accounts show",
      "Sintetizar perspectivas históricas opuestas usando from the perspective of, whereas y both accounts show",
    ],
    keyUse: "Explain",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "reading.synthesis",
    priorSkillId: "reading.compare-sources",
    nextSkillId: "writing.transitions",
    skillRationale: [
      "Analyze two contrasting historical viewpoints without flattening either voice, and synthesize how economic change creates mixed outcomes.",
      "Analiza dos puntos de vista históricos opuestos sin borrar ninguna voz y sintetiza cómo el cambio económico produce resultados mixtos.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Compare Sources", "Leer: Comparar fuentes"], href: "reading-room" },
      next: { label: ["Writing Studio: Transitions", "Estudio de escritura: Transiciones"], href: "write" },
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
    promptId: "cur-g5-his-v1",
    stateIds: ["g5-his-start", "g5-his-clues", "g5-his-decide", "g5-his-board", "g5-his-essay"],
    scaffoldIds: ["g5-his-frames", "g5-his-bank"],
    textAlternative: [
      "Side-by-side 1852 historical accounts, button-based perspective board, and typed anthology entry.",
      "Relatos históricos de 1852 lado a lado, tablero de perspectivas con botones y texto escrito.",
    ],
    transferTaskId: "cur-g5-his-transfer-v1",
    audienceStates: {
      start: ["Museum Anthology: Comparing two 1852 canal-town voices.", "Antología del Museo: Comparando dos voces de 1852."],
      clues: ["Museum Anthology: Economic gains and losses highlighted.", "Antología del Museo: Ganancias y pérdidas económicas destacadas."],
      decide: ["Museum Anthology: Balanced historical synthesis selected.", "Antología del Museo: Síntesis histórica equilibrada elegida."],
      build: ["Museum Anthology: Merchant and ferry perspectives sorted.", "Antología del Museo: Perspectivas de comerciante y barqueros ordenadas."],
      explain: ["Museum Anthology: Your historical synthesis is ready to revise.", "Antología del Museo: Tu síntesis histórica está lista para revisar."],
    },
    source: {
      kind: "two-summaries",
      sceneArt: "artifact",
      heading: ["1852 Town Voices: Opening of the Millbrook Shipping Canal", "Voces de 1852: Apertura del Canal de Carga Millbrook"],
      intro: [
        "Read both 1852 diary excerpts and inspect at least two clues to understand why residents viewed the new canal so differently.",
        "Lee ambos fragmentos de diario de 1852 e inspecciona al menos dos pistas para entender por qué los vecinos vieron el canal tan distinto.",
      ],
      passages: [
        {
          title: "Diary 1 — Hannah Brooks, Grain & Flour Merchant",
          text: "October 1852: Before the canal opened, muddy wagons took four days to haul our flour sacks to port, and rain ruined half a load. Today a canal barge carried 300 sacks in one day at half the shipping cost, letting us hire two new mill hands.",
        },
        {
          title: "Diary 2 — Tomas Morales, River Ferry & Wagon Family",
          text: "October 1852: For twenty years, our family earned a living poling the river ferry and repairing freight wagons on the old turnpike. Now barges bypass our ferry landing completely, and our shop sits quiet while we search for new work.",
        },
      ],
      clues: [
        { id: "g5-h1", label: "Merchant gain", detail: "Canal barges cut Hannah's flour shipping time from 4 days to 1 day at half the cost, adding 2 mill jobs.", kind: "perspective-a" },
        { id: "g5-h2", label: "Ferry family loss", detail: "Barges bypassed Tomas's ferry landing and old wagon turnpike, leaving their family shop without customers.", kind: "perspective-b" },
        { id: "g5-h3", label: "Shared turning point", detail: "Both diaries show the 1852 canal rapidly transformed how goods moved through Millbrook.", kind: "synthesis" },
      ],
    },
    decide: {
      prompt: ["Which historical synthesis best captures BOTH 1852 perspectives?", "¿Qué síntesis histórica capta mejor AMBAS perspectivas de 1852?"],
      options: [
        { id: "opt-both", text: "The 1852 canal lowered shipping costs and created mill jobs for merchants like Hannah, while displacing traditional ferry and wagon livelihoods like Tomas's family." },
        { id: "opt-good", text: "The 1852 canal helped every single family in Millbrook equally." },
        { id: "opt-bad", text: "The 1852 canal failed to carry any flour to port." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-both"],
        misconceptions: {
          "opt-good": { thinking: ["That erases Tomas's diary, which shows his family lost their 20-year ferry and wagon livelihood.", "Eso borra el diario de Tomas, que muestra que su familia perdió su sustento de 20 años."] },
          "opt-bad": { thinking: ["Hannah's diary notes a barge carried 300 sacks in one day at half the shipping cost.", "El diario de Hannah indica que una barcaza llevó 300 sacos en un día a mitad de costo."] },
        },
      },
      coach: {
        noticePrompt: ["How did the exact same canal create a gain for Hannah and a hardship for Tomas?", "¿Cómo creó exactamente el mismo canal una ganancia para Hannah y una dificultad para Tomas?"],
        hint: ["Fast barges replaced slow wagons and river ferries.", "Las barcazas rápidas reemplazaron las carretas lentas y el transbordador."],
        scaffold: ["Hannah: 4 days -> 1 day, half cost, +2 jobs. Tomas: barges bypass ferry landing & wagon shop.", "Hannah: 4 días -> 1 día, mitad de costo, +2 empleos. Tomas: barcazas evitan su muelle y taller."],
        workedContrast: ["Contrast: Good historians never tell only the 'winner's' story—they synthesize both sides of a major change.", "Contraste: Los buenos historiadores nunca cuentan solo un lado; sintetizan ambos lados de un gran cambio."],
      },
    },
    build: {
      prompt: ["Sort each 1852 detail into Merchant Perspective (Hannah), Ferry Family Perspective (Tomas), or Shared Historical Change.", "Clasifica cada detalle de 1852 en Perspectiva de Hannah, Perspectiva de Tomas o Cambio histórico compartido."],
      slots: [
        { id: "hannah", label: ["Merchant (Hannah)", "Comerciante (Hannah)"] },
        { id: "tomas", label: ["Ferry Family (Tomas)", "Familia barquera (Tomas)"] },
        { id: "shared", label: ["Shared Change", "Cambio compartido"] },
      ],
      items: [
        { id: "g5-hb1", text: "Shipping 300 flour sacks dropped from 4 days to 1 day at half the cost." },
        { id: "g5-hb2", text: "Barges bypassed the ferry landing, leaving the 20-year family wagon shop quiet." },
        { id: "g5-hb3", text: "The 1852 canal rapidly reshaped how goods and workers moved through Millbrook." },
      ],
      checkRule: { kind: "slots", accepted: { "g5-hb1": ["hannah"], "g5-hb2": ["tomas"], "g5-hb3": ["shared"] } },
      coach: {
        noticePrompt: ["Which card describes the overarching 1852 shift experienced by the whole town?", "¿Qué tarjeta describe el cambio general de 1852 vivido por todo el pueblo?"],
        hint: ["Reshaping how goods moved through Millbrook is the shared change connecting both diaries.", "Transformar cómo se movían las mercancías es el cambio compartido que conecta ambos diarios."],
        scaffold: ["300 sacks in 1 day = Hannah. Bypassed ferry/wagon shop = Tomas. Reshaped town transport = Shared.", "300 sacos en 1 día = Hannah. Muelle vacío = Tomas. Transformó el transporte = Compartido."],
        workedContrast: ["Contrast: Naming the shared turning point first gives readers a frame before contrasting both lives.", "Contraste: Nombrar primero el punto de cambio compartido da contexto antes de contrastar ambas vidas."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a 3-4 sentence Museum Anthology synthesis explaining how the 1852 Millbrook Canal affected town residents differently. Use specific details from BOTH Hannah's and Tomas's diaries.",
        "Escribe una síntesis de 3 o 4 oraciones para la Antología del Museo explicando cómo el Canal de 1852 afectó distinto a los habitantes. Usa detalles específicos de AMBOS diarios.",
      ],
      connectors: ["whereas", "however", "from the perspective of", "while", "both"],
      evidenceTerms: ["1852", "300 sacks", "four days", "one day", "half the cost", "ferry", "wagon", "bypass", "mill hands"],
      checklist: [
        ["I explained Hannah's perspective using exact evidence (4 days to 1 day, half cost, or 2 mill hands).", "Expliqué la perspectiva de Hannah con evidencia exacta (de 4 días a 1 día, mitad de costo o 2 trabajadores)."],
        ["I explained Tomas's perspective using exact evidence (bypassed ferry landing, quiet wagon shop).", "Expliqué la perspectiva de Tomas con evidencia exacta (muelle evitado, taller vacío)."],
        ["I synthesized both viewpoints using transitions such as whereas, while, or from the perspective of.", "Sinteticé ambos puntos de vista usando transiciones como whereas, while o from the perspective of."],
      ],
      scaffolds: {
        frames: [
          "Both 1852 diaries show the Millbrook Canal transformed town trade, yet residents experienced it very differently.",
          "From Hannah's perspective, barges cut shipping from ___ to ___, whereas from Tomas's perspective, barges ___.",
        ],
        framesEs: [
          "Ambos diarios de 1852 muestran que el Canal Millbrook transformó el comercio, pero los vecinos lo vivieron de formas muy distintas.",
          "Desde la perspectiva de Hannah, las barcazas bajaron el envío de ___ a ___, mientras que desde la de Tomas, ___.",
        ],
        wordBank: ["from the perspective of", "whereas", "transformed", "livelihood", "bypassed", "opportunity", "hardship"],
      },
    },
    revise: {
      prompt: [
        "Reread your synthesis to check balance: make sure you gave equal respect and concrete evidence to BOTH Hannah and Tomas.",
        "Relee tu síntesis para revisar equilibrio: asegúrate de dar igual respeto y evidencia concreta a TANTO Hannah COMO Tomas.",
      ],
    },
    transfer: {
      id: "cur-g5-his-transfer-v1",
      title: ["New Perspective Check: 1920 Highway Bypass", "Nueva perspectiva: Autopista de 1920"],
      passage:
        "Account 1 (Dairy Farmer): 'The new paved highway lets our milk trucks reach the city in 40 minutes before milk spoils.' Account 2 (Main Street Diner Owner): 'Travelers zoom past town on the bypass now, cutting our lunch tables in half.'",
      prompt: ["Which sentence best synthesizes both 1920 perspectives?", "¿Qué oración sintetiza mejor ambas perspectivas de 1920?"],
      options: [
        { id: "tr-hi-a", text: "While the 1920 highway helped dairy farmers deliver fresh milk in 40 minutes, it diverted travelers away from Main Street diners." },
        { id: "tr-hi-b", text: "The 1920 highway was a total disaster for everyone in the county." },
        { id: "tr-hi-c", text: "Main Street diners gained twice as many travelers after the bypass opened." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-hi-a"],
        misconceptions: {
          "tr-hi-b": { thinking: ["Dairy farmers benefited greatly by delivering milk before it spoiled.", "Los granjeros lecheros se beneficiaron mucho al entregar leche antes de que se estropeara."] },
          "tr-hi-c": { thinking: ["The diner owner reported lunch tables were cut in half, not doubled.", "El dueño del restaurante informó que sus mesas se redujeron a la mitad, no se duplicaron."] },
        },
      },
      coach: {
        noticePrompt: ["Pair the dairy farmer's 40-minute gain with the diner owner's loss of travelers.", "Empareja la ganancia de 40 minutos del granjero con la pérdida de viajeros del restaurante."],
        hint: ["Look for 'While...' linking both exact impacts.", "Busca «While...» conectando ambos impactos exactos."],
        scaffold: ["Farmer: 40-min fresh milk delivery. Diner: bypass cut lunch tables in half.", "Granjero: entrega en 40 min. Restaurante: circunvalación bajó mesas a la mitad."],
        workedContrast: ["Contrast: Recognizing mixed outcomes is a core skill of historical thinking.", "Contraste: Reconocer resultados mixtos es una habilidad esencial del pensamiento histórico."],
      },
    },
    familyCopy: {
      practiced: ["Synthesized two contrasting 1852 historical perspectives into a balanced museum anthology entry.", "Sintetizó dos perspectivas históricas opuestas de 1852 en un texto equilibrado."],
      revised: ["Checked that both historical voices received equal respect and concrete evidence.", "Verificó que ambas voces históricas recibieran igual respeto y evidencia concreta."],
      languageMove: ["Using from the perspective of, whereas, and both accounts show to synthesize viewpoints.", "Usar from the perspective of, whereas y both accounts show para sintetizar puntos de vista."],
      question: ["Why did the exact same canal mean new jobs for Hannah and lost work for Tomas?", "¿Por qué exactamente el mismo canal significó nuevos empleos para Hannah y pérdida de trabajo para Tomas?"],
      offScreen: ["Think of a modern technology change (like online shopping or self-checkout) and talk about one group it helps and one group it challenges.", "Piensen en un cambio tecnológico actual (como compras en línea) y hablen de un grupo al que ayuda y otro al que desafía."],
    },
  },

  // ── 7. Energy Choices (Listening + Speaking · Science · ELD-SC · Argue)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g5-energy-choices",
    band: "3-5",
    grades: ["5"],
    experienceMode: "investigation-studio",
    topicTags: ["science", "energy", "grid", "synthesis", "argue"],
    title: ["Energy Choices: 24-Hour Town Grid", "Decisiones energéticas: Red de 24 horas"],
    topicTitle: ["Energy Choices", "Decisiones energéticas"],
    tagline: [
      "Listen to a town grid engineer explain day-and-night electricity demand, inspect hourly output data, and argue for a balanced clean-energy mix.",
      "Escucha a una ingeniera de red explicar la demanda diurna y nocturna, revisa datos por hora y argumenta a favor de una mezcla limpia equilibrada.",
    ],
    curiosityChip: ["Why can't solar panels alone power a town at 8:00 p.m.?", "¿Por qué los paneles solares solos no pueden alimentar un pueblo a las 8:00 p.m.?"],
    audience: ["The Town Clean Energy Task Force", "El Grupo de Trabajo de Energía Limpia del Pueblo"],
    languageMove: [
      "Synthesize hourly data to argue for a complementary system using however, paired with, and therefore",
      "Sintetizar datos por hora para defender un sistema complementario usando however, paired with y therefore",
    ],
    keyUse: "Argue",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "speaking.cohesion",
    priorSkillId: "listening.visual-context",
    nextSkillId: "speaking.vocabulary",
    skillRationale: [
      "Connect spoken grid engineering notes with an hourly output table, then argue smoothly for a paired solar-wind-battery solution.",
      "Conecta notas habladas de ingeniería eléctrica con una tabla horaria y argumenta con fluidez por una solución combinada de solar, viento y baterías.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Visual Context", "Escuchar: Contexto visual"], href: "Listening" },
      next: { label: ["Speaking Studio: Precise Vocabulary", "Estudio oral: Vocabulario preciso"], href: "speak" },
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
    promptId: "cur-g5-eng-v1",
    stateIds: ["g5-eng-start", "g5-eng-clues", "g5-eng-decide", "g5-eng-board", "g5-eng-pitch"],
    scaffoldIds: ["g5-eng-transcript", "g5-eng-frames", "g5-eng-bank"],
    textAlternative: [
      "Full readable engineer briefing, 24-hour output table, button-based grid board, and typed speaking option.",
      "Informe legible de ingeniería, tabla de 24 horas, tablero con botones y opción escrita.",
    ],
    transferTaskId: "cur-g5-eng-transfer-v1",
    audienceStates: {
      start: ["Energy Task Force: Solving the 8:00 p.m. electricity gap.", "Grupo de Energía: Resolviendo el vacío eléctrico de las 8:00 p.m."],
      clues: ["Energy Task Force: Midday vs. evening output logged.", "Grupo de Energía: Producción diurna vs. nocturna registrada."],
      decide: ["Energy Task Force: Balanced clean-energy mix confirmed.", "Grupo de Energía: Mezcla limpia equilibrada confirmada."],
      build: ["Energy Task Force: Each power source assigned to its peak role.", "Grupo de Energía: Cada fuente asignada a su rol principal."],
      explain: ["Energy Task Force: Spoken recommendation ready to refine.", "Grupo de Energía: Recomendación oral lista para refinar."],
    },
    source: {
      kind: "audio-notes",
      sceneArt: "energy",
      heading: ["Grid Engineer Audio: Midday Surplus & Evening Peak", "Audio de ingeniería: Excedente al mediodía y pico nocturno"],
      intro: [
        "Listen to engineer Ms. Park and inspect the town's hourly electricity table to see how solar, wind, and batteries fit together.",
        "Escucha a la ingeniera Sra. Park y revisa la tabla horaria para ver cómo se complementan solar, viento y baterías.",
      ],
      audioScript:
        "Hello Task Force, this is Ms. Park. Our town needs 100 units of power at noon and 90 units at 8 p.m. when families cook and turn on lights. Solar arrays produce 115 units at noon—creating a 15-unit surplus—but drop to 0 units after sunset. Meanwhile, coastal ridge wind turbines peak in the evening at 65 units, and battery storage can save midday solar surplus to release 25 units at 8 p.m. Together, wind plus battery storage meets all 90 evening units cleanly.",
      dataTable: {
        caption: "Town Clean-Energy Output (Units of Power)",
        headers: ["Source", "Noon (Need: 100)", "8:00 p.m. (Need: 90)", "Key Role"],
        rows: [
          ["Solar Arrays", "115 units (+15 surplus)", "0 units", "Powers daytime & charges batteries"],
          ["Ridge Wind Turbines", "20 units", "65 units", "Strong evening power after sunset"],
          ["Battery Storage", "Charges from surplus", "25 units released", "Covers remaining evening gap (65+25=90)"],
        ],
      },
      clues: [
        { id: "g5-en1", label: "Midday solar surplus", detail: "Solar generates 115 units at noon (15 extra units), yet drops to 0 units at 8:00 p.m.", kind: "evidence" },
        { id: "g5-en2", label: "Evening wind peak", detail: "Ridge wind turbines peak at 65 units at 8:00 p.m., covering most of the 90-unit evening demand.", kind: "evidence" },
        { id: "g5-en3", label: "Battery bridge", detail: "Batteries store daytime surplus and release 25 units at 8:00 p.m. so 65 + 25 = 90 units.", kind: "synthesis" },
      ],
    },
    decide: {
      prompt: ["Which clean-energy plan reliably powers the town at BOTH noon (100 units) and 8:00 p.m. (90 units)?", "¿Qué plan limpio alimenta de forma confiable al pueblo TANTO al mediodía (100) COMO a las 8:00 p.m. (90)?"],
      options: [
        { id: "opt-mix", text: "Pair solar arrays for daytime power with evening ridge wind (65 units) and battery storage (25 units) to hit all 90 evening units." },
        { id: "opt-solar", text: "Use solar arrays alone, because 115 units at noon automatically lights homes at 8:00 p.m." },
        { id: "opt-wind", text: "Use ridge wind alone, because 20 units at noon meets the 100-unit daytime need." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-mix"],
        misconceptions: {
          "opt-solar": { thinking: ["Without battery storage, midday surplus cannot be saved for 8:00 p.m. when solar drops to 0.", "Sin baterías, el excedente del mediodía no se guarda para las 8:00 p.m. cuando la solar cae a 0."] },
          "opt-wind": { thinking: ["20 units at noon is 80 units short of the 100-unit daytime demand.", "20 unidades al mediodía quedan 80 unidades por debajo de la demanda diurna de 100."] },
        },
      },
      coach: {
        noticePrompt: ["Check the math at 8:00 p.m.: 65 (wind) + 25 (batteries) = 90 units needed.", "Revisa la suma a las 8:00 p.m.: 65 (viento) + 25 (baterías) = 90 unidades necesarias."],
        hint: ["Neither solar alone nor wind alone covers all 24 hours; combining them with batteries does.", "Ni solar sola ni viento solo cubren 24 horas; combinarlos con baterías sí."],
        scaffold: ["Noon: Solar 115 -> meets 100 + charges batteries. 8 p.m.: Wind 65 + Batteries 25 = 90.", "Mediodía: Solar 115 -> cubre 100 + carga baterías. 8 p.m.: Viento 65 + Baterías 25 = 90."],
        workedContrast: ["Contrast: Arguing for a complementary mix shows real systems thinking rather than picking a single favorite.", "Contraste: Defender una mezcla complementaria demuestra pensamiento sistémico real."],
      },
    },
    build: {
      prompt: ["Match each clean-energy component to its exact role in the 24-hour grid.", "Empareja cada componente limpio con su rol exacto en la red de 24 horas."],
      slots: [
        { id: "solar", label: ["Solar Arrays", "Paneles solares"] },
        { id: "wind", label: ["Ridge Wind Turbines", "Turbinas eólicas"] },
        { id: "battery", label: ["Battery Storage", "Almacenamiento en baterías"] },
      ],
      items: [
        { id: "g5-enb1", text: "Produces 115 units at noon to power daytime needs and create a surplus." },
        { id: "g5-enb2", text: "Peaks at 65 units at 8:00 p.m. after the sun sets." },
        { id: "g5-enb3", text: "Saves midday surplus and releases 25 units at 8:00 p.m. to finish the 90-unit goal." },
      ],
      checkRule: { kind: "slots", accepted: { "g5-enb1": ["solar"], "g5-enb2": ["wind"], "g5-enb3": ["battery"] } },
      coach: {
        noticePrompt: ["Which piece handles noon, which surges at night, and which saves extra power for later?", "¿Qué pieza cubre el mediodía, cuál sube en la noche y cuál guarda energía extra?"],
        hint: ["Solar = 115 noon; Wind = 65 evening; Battery = 25 evening release.", "Solar = 115 mediodía; Viento = 65 noche; Batería = 25 en la noche."],
        scaffold: ["115 noon -> Solar. 65 at 8 p.m. -> Wind. 25 released from surplus -> Battery.", "115 mediodía -> Solar. 65 a las 8 p.m. -> Viento. 25 de excedente -> Batería."],
        workedContrast: ["Contrast: Each part fills the exact hour where another source drops.", "Contraste: Cada parte cubre justo la hora en que otra fuente baja."],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Present your clean-energy recommendation to the Task Force. Explain why solar alone falls short at 8:00 p.m., and show with exact unit numbers how solar, wind, and batteries work together.",
        "Presenta tu recomendación de energía limpia al Grupo de Trabajo. Explica por qué solar sola no alcanza a las 8:00 p.m. y muestra con números exactos cómo funcionan juntos solar, viento y baterías.",
      ],
      connectors: ["although", "however", "paired with", "therefore", "whereas"],
      evidenceTerms: ["115", "100", "0", "65", "25", "90", "surplus", "battery storage", "ridge wind"],
      checklist: [
        ["I explained solar's daytime strength (115 units) and nighttime limit (0 units at 8 p.m.).", "Expliqué la fortaleza diurna solar (115) y su límite nocturno (0 a las 8 p.m.)."],
        ["I showed how wind (65) plus batteries (25) meets the full 90-unit evening demand.", "Mostré cómo viento (65) más baterías (25) cubren la demanda nocturna de 90."],
        ["I used precise connectors such as although, however, or therefore.", "Usé conectores precisos como although, however o therefore."],
      ],
      scaffolds: {
        frames: [
          "Although solar arrays generate ___ units at noon, they drop to ___ units at 8:00 p.m. However, paired with ridge wind (___) and battery storage (___), our town meets all ___ evening units.",
          "Therefore, I recommend a balanced mix because ___.",
        ],
        framesEs: [
          "Aunque los paneles solares generan ___ unidades al mediodía, bajan a ___ a las 8:00 p.m. Sin embargo, combinados con viento (___) y baterías (___), cubrimos las ___ unidades nocturnas.",
          "Por lo tanto, recomiendo una mezcla equilibrada porque ___.",
        ],
        wordBank: ["surplus", "evening peak", "battery storage", "paired with", "although", "however", "therefore"],
      },
    },
    revise: {
      prompt: [
        "Review your spoken recommendation. Check that you explicitly mentioned how batteries get charged (from the 15-unit midday solar surplus).",
        "Revisa tu recomendación oral. Verifica que mencionaste explícitamente cómo se cargan las baterías (con el excedente solar de 15 unidades al mediodía).",
      ],
    },
    transfer: {
      id: "cur-g5-eng-transfer-v1",
      title: ["New Grid Check: Seasonal Hydro & Solar", "Nueva red: Hidroeléctrica y solar estacional"],
      passage:
        "A mountain town needs 50 units of power year-round. Snowmelt hydropower produces 55 units in wet spring but only 20 units in dry summer. Solar panels produce 15 units in cloudy spring and 35 units in sunny summer.",
      prompt: ["Which synthesis best applies the complementary-mix principle?", "¿Qué síntesis aplica mejor el principio de mezcla complementaria?"],
      options: [
        { id: "tr-en-a", text: "Pairing hydropower with solar meets the 50-unit target in both seasons because summer solar (35) covers dry-season hydro's drop to 20 (35 + 20 = 55)." },
        { id: "tr-en-b", text: "Hydropower alone easily meets 50 units in dry summer." },
        { id: "tr-en-c", text: "Solar alone meets 50 units in cloudy spring." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-en-a"],
        misconceptions: {
          "tr-en-b": { thinking: ["In dry summer, hydropower drops to 20 units—30 units short of 50.", "En verano seco la hidroeléctrica baja a 20 unidades, 30 por debajo de 50."] },
          "tr-en-c": { thinking: ["In cloudy spring, solar produces only 15 units, well short of 50.", "En primavera nublada la solar produce solo 15 unidades, muy lejos de 50."] },
        },
      },
      coach: {
        noticePrompt: ["Add hydro + solar in spring (55 + 15) and in summer (20 + 35).", "Suma hidro + solar en primavera (55 + 15) y en verano (20 + 35)."],
        hint: ["Together they produce 70 in spring and 55 in summer—above 50 all year!", "¡Juntas producen 70 en primavera y 55 en verano, sobre 50 todo el año!"],
        scaffold: ["Hydro peaks in spring (55); solar peaks in summer (35). Paired together -> above 50 year-round.", "Hidro sube en primavera (55); solar sube en verano (35). Juntas -> sobre 50 todo el año."],
        workedContrast: ["Contrast: Whether day vs. night or spring vs. summer, complementary sources cover each other's lows.", "Contraste: Sea día vs. noche o primavera vs. verano, las fuentes complementarias cubren sus bajas mutuas."],
      },
    },
    familyCopy: {
      practiced: ["Synthesized hourly clean-energy data to argue for a complementary solar-wind-battery grid.", "Sintetizó datos horarios de energía limpia para defender una red combinada solar-viento-batería."],
      revised: ["Added the charging link (midday solar surplus) to make the 24-hour system explanation complete.", "Agregó el enlace de carga (excedente solar del mediodía) para completar la explicación de 24 horas."],
      languageMove: ["Using although, however, paired with, and therefore to defend a systems solution.", "Usar although, however, paired with y therefore para defender una solución sistémica."],
      question: ["How do solar panels, wind turbines, and batteries cover each other's weak hours?", "¿Cómo se cubren mutuamente las horas bajas los paneles solares, las turbinas y las baterías?"],
      offScreen: ["Notice what time of day your home uses the most electricity (lights, cooking, charging) and talk about where that power comes from.", "Observen a qué hora del día usa más electricidad su hogar (luces, cocina, cargas) y hablen sobre de dónde viene esa energía."],
    },
  },

  // ── 8. Responsible Technology (Reading + Writing · Language Arts · ELD-LA · Argue)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g5-responsible-technology",
    band: "3-5",
    grades: ["5"],
    experienceMode: "investigation-studio",
    topicTags: ["language-arts", "technology", "digital-citizenship", "argue", "revise"],
    title: ["Responsible Technology Charter", "Carta de tecnología responsable"],
    topicTitle: ["Responsible Technology", "Tecnología responsable"],
    tagline: [
      "Read a classroom survey and two viewpoints on using digital lookup tools during research, then draft and revise a balanced student policy argument.",
      "Lee una encuesta de aula y dos puntos de vista sobre herramientas digitales de consulta, luego redacta y revisa un argumento equilibrado de política escolar.",
    ],
    curiosityChip: ["When does a digital helper boost learning—and when does it replace thinking?", "¿Cuándo potencia el aprendizaje una herramienta digital y cuándo reemplaza el pensamiento?"],
    audience: ["The Fifth-Grade Student Council and Teachers", "El Consejo Estudiantil y docentes de quinto grado"],
    languageMove: [
      "Construct and revise a nuanced policy argument with clear boundaries using provided that, however, and therefore",
      "Construir y revisar un argumento matizado con límites claros usando provided that, however y therefore",
    ],
    keyUse: "Argue",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "writing.clarity",
    priorSkillId: "writing.explain-evidence",
    nextSkillId: "writing.independent-production",
    skillRationale: [
      "Weigh survey evidence and two policy stances, draft clear guardrails, and revise for precision and independent voice.",
      "Sopesa datos de encuesta y dos posturas, redacta reglas claras y revisa para lograr precisión y voz propia.",
    ],
    activityLinks: {
      prior: { label: ["Writing: Explain Evidence", "Escribir: Explicar evidencia"], href: "write" },
      next: { label: ["Writing Studio: Independent Production", "Estudio de escritura: Producción independiente"], href: "write" },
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
    promptId: "cur-g5-tec-v1",
    stateIds: ["g5-tec-start", "g5-tec-clues", "g5-tec-decide", "g5-tec-board", "g5-tec-charter"],
    scaffoldIds: ["g5-tec-frames", "g5-tec-bank"],
    textAlternative: [
      "Side-by-side policy viewpoints, classroom survey table, button-based board, and typed policy editor.",
      "Posturas de política lado a lado, tabla de encuesta, tablero con botones y editor escrito.",
    ],
    transferTaskId: "cur-g5-tec-transfer-v1",
    audienceStates: {
      start: ["Student Council: Drafting a fair digital-tool guideline.", "Consejo Estudiantil: Redactando una guía justa de herramientas digitales."],
      clues: ["Student Council: Survey data and guardrail clues logged.", "Consejo Estudiantil: Datos de encuesta y reglas registrados."],
      decide: ["Student Council: Nuanced policy stance selected.", "Consejo Estudiantil: Postura matizada elegida."],
      build: ["Student Council: Helpful uses separated from learning shortcuts.", "Consejo Estudiantil: Usos útiles separados de atajos."],
      explain: ["Student Council: Charter argument ready for final revision.", "Consejo Estudiantil: Argumento listo para revisión final."],
    },
    source: {
      kind: "two-summaries",
      sceneArt: "newsroom",
      heading: ["Classroom Survey & Viewpoints: Digital Research Helpers", "Encuesta y posturas: Herramientas digitales de investigación"],
      intro: [
        "Read both viewpoints and inspect the 50-student classroom pilot table before proposing a responsible guideline.",
        "Lee ambas posturas y revisa la tabla del piloto con 50 estudiantes antes de proponer una guía responsable.",
      ],
      passages: [
        {
          title: "Viewpoint A: Ban All Digital Lookup Tools",
          text: "Some worry that instant summary apps let students copy paragraphs without reading sources or verifying facts. In the pilot, students who copied instant summaries scored only 45% on follow-up oral explanation checks.",
        },
        {
          title: "Viewpoint B: Guided Use With Source Verification",
          text: "Others point out that digital tools help students define tough vocabulary, check spelling, and find primary sources faster. Pilot students who used tools ONLY to define words and verify sources—while writing in their own words—scored 88% on oral checks.",
        },
      ],
      dataTable: {
        caption: "Fifth-Grade Research Pilot (50 Students)",
        headers: ["How Digital Tools Were Used", "Oral Check Score", "Fact Errors Found"],
        rows: [
          ["Copied instant summaries", "45%", "High (many unverified claims)"],
          ["No digital tools at all", "74%", "Low (slower source search)"],
          ["Guided lookup + own-words writing", "88%", "Very low (verified sources)"],
        ],
      },
      clues: [
        { id: "g5-t1", label: "Copying risk", detail: "Students who copied instant summaries scored only 45% on oral checks and had high fact errors.", kind: "risk" },
        { id: "g5-t2", label: "Guided-use gain", detail: "Students who used tools for vocabulary and source lookup—while writing in their own words—scored 88%.", kind: "evidence" },
        { id: "g5-t3", label: "Middle ground", detail: "Guided use outperformed both copying (45%) and a total ban (74%).", kind: "synthesis" },
      ],
    },
    decide: {
      prompt: ["Based on the 50-student pilot table, which classroom policy is best supported by evidence?", "Según la tabla piloto de 50 estudiantes, ¿qué política de aula está mejor respaldada por la evidencia?"],
      options: [
        { id: "opt-guard", text: "Allow digital tools for vocabulary and source checking, provided that students verify facts and write in their own words (88% oral check)." },
        { id: "opt-copy", text: "Let students copy instant summaries because it is the fastest way to finish." },
        { id: "opt-ban", text: "Ban all digital tools permanently because guided use scored lower than no tools." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-guard"],
        misconceptions: {
          "opt-copy": { thinking: ["Copying instant summaries led to a 45% oral check score and high fact errors.", "Copiar resúmenes instantáneos llevó a un 45% en la revisión oral y muchos errores de datos."] },
          "opt-ban": { thinking: ["Check the table: guided use scored 88%, which is higher than no digital tools (74%).", "Revisa la tabla: el uso guiado logró 88%, más alto que sin herramientas (74%)."] },
        },
      },
      coach: {
        noticePrompt: ["Compare all three rows in the pilot table: 45% vs. 74% vs. 88%.", "Compara las tres filas de la tabla piloto: 45% vs. 74% vs. 88%."],
        hint: ["The highest score (88%) came from clear guardrails, not from copying OR from a total ban.", "El puntaje más alto (88%) vino de reglas claras, no de copiar NI de prohibir todo."],
        scaffold: ["Copying = 45% (weak). Total ban = 74% (solid). Guided lookup + own words = 88% (strongest).", "Copiar = 45%. Prohibir todo = 74%. Consulta guiada + palabras propias = 88% (más fuerte)."],
        workedContrast: ["Contrast: Setting clear guardrails ('provided that...') beats all-or-nothing rules.", "Contraste: Fijar límites claros («siempre que...») supera las reglas de todo o nada."],
      },
    },
    build: {
      prompt: ["Sort each student habit into Responsible Learning Use (Keep) or Shortcut That Hurts Learning (Avoid).", "Clasifica cada hábito en Uso responsable (Mantener) o Atajo que daña el aprendizaje (Evitar)."],
      slots: [
        { id: "keep", label: ["Responsible Use (Keep)", "Uso responsable (Mantener)"] },
        { id: "avoid", label: ["Learning Shortcut (Avoid)", "Atajo a evitar"] },
      ],
      items: [
        { id: "g5-tb1", text: "Look up unfamiliar science vocabulary and check spelling before revising." },
        { id: "g5-tb2", text: "Check original sources to verify every fact and write explanations in your own words." },
        { id: "g5-tb3", text: "Copy an instant summary paragraph without reading or verifying the source." },
      ],
      checkRule: { kind: "slots", accepted: { "g5-tb1": ["keep"], "g5-tb2": ["keep"], "g5-tb3": ["avoid"] } },
      coach: {
        noticePrompt: ["Which two habits keep the student doing the real thinking and fact-checking?", "¿Qué dos hábitos mantienen al estudiante pensando y verificando hechos?"],
        hint: ["Looking up vocabulary and verifying sources support thinking; copying replaces it.", "Buscar vocabulario y verificar fuentes apoyan el pensamiento; copiar lo reemplaza."],
        scaffold: ["Vocab/spelling + verify & own words = Keep. Copy unverified summary = Avoid.", "Vocabulario/ortografía + verificar y palabras propias = Mantener. Copiar = Evitar."],
        workedContrast: ["Contrast: Defining concrete 'do' and 'avoid' habits turns a vague rule into a real classroom charter.", "Contraste: Definir hábitos concretos de «hacer» y «evitar» convierte una regla vaga en una carta útil."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a 3-4 sentence policy argument for the Student Council. Compare all three pilot scores (45%, 74%, 88%), address the risk of copying, and state two clear guardrails using provided that or however.",
        "Escribe un argumento de política de 3 o 4 oraciones para el Consejo Estudiantil. Compara los tres puntajes (45%, 74%, 88%), aborda el riesgo de copiar y fija dos reglas claras usando provided that o however.",
      ],
      connectors: ["although", "however", "provided that", "whereas", "therefore"],
      evidenceTerms: ["45%", "74%", "88%", "verify", "own words", "vocabulary", "fact errors", "guardrails"],
      checklist: [
        ["I acknowledged the risk of copying instant summaries (45% score and high fact errors).", "Reconocí el riesgo de copiar resúmenes instantáneos (45% y muchos errores)."],
        ["I cited the 88% guided-use score compared to 74% with no tools.", "Cité el 88% del uso guiado comparado con el 74% sin herramientas."],
        ["I stated clear guardrails (verify sources and write in your own words) using provided that or however.", "Establecí reglas claras (verificar fuentes y escribir con palabras propias) usando provided that o however."],
      ],
      scaffolds: {
        frames: [
          "Although copying instant summaries drops oral understanding to ___, banning tools altogether scored ___ compared to ___ for guided use.",
          "Therefore, our charter should allow digital lookup tools provided that students ___ and ___.",
        ],
        framesEs: [
          "Aunque copiar resúmenes instantáneos baja la comprensión oral a ___, prohibir herramientas logró ___ frente a ___ con uso guiado.",
          "Por lo tanto, nuestra carta debe permitir herramientas digitales siempre que los estudiantes ___ y ___.",
        ],
        wordBank: ["provided that", "verify sources", "own words", "88 percent", "45 percent", "however", "therefore"],
      },
    },
    revise: {
      prompt: [
        "Revise your charter argument for crispness: tighten any wordy sentence and make sure a classmate could immediately tell what IS allowed and what is NOT allowed.",
        "Revisa tu argumento para mayor precisión: recorta oraciones largas y verifica que un compañero entienda de inmediato qué SÍ está permitido y qué NO.",
      ],
    },
    transfer: {
      id: "cur-g5-tec-transfer-v1",
      title: ["New Policy Check: Classroom Calculator Rule", "Nueva política: Regla de calculadoras"],
      passage:
        "In a fifth-grade math pilot, students who typed problems into calculators without estimating first missed 40% of word-problem errors. Students who estimated by hand first and used calculators only to verify final steps scored 91%.",
      prompt: ["Which policy best applies the guardrail-based reasoning from the tech charter?", "¿Qué política aplica mejor el razonamiento de reglas claras de la carta tecnológica?"],
      options: [
        { id: "tr-tc-a", text: "Allow calculators to check final calculations, provided that students estimate and set up the strategy by hand first." },
        { id: "tr-tc-b", text: "Skip estimating completely so calculators do every step." },
        { id: "tr-tc-c", text: "Never check math work with any tool." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-tc-a"],
        misconceptions: {
          "tr-tc-b": { thinking: ["Skipping estimation led to missing 40% of word-problem errors.", "Omitir la estimación llevó a pasar por alto el 40% de errores en problemas."] },
          "tr-tc-c": { thinking: ["Estimating first plus verifying with a calculator produced a 91% score.", "Estimar primero y verificar con calculadora produjo un 91%."] },
        },
      },
      coach: {
        noticePrompt: ["What guardrail separated the 40% error rate from the 91% success rate?", "¿Qué regla separó el 40% de errores del 91% de aciertos?"],
        hint: ["Estimating and setting up by hand first, then checking with the tool.", "Estimar y plantear a mano primero, luego comprobar con la herramienta."],
        scaffold: ["Guardrail: estimate by hand first -> verify final step with calculator (91%).", "Regla: estimar a mano primero -> verificar paso final con calculadora (91%)."],
        workedContrast: ["Contrast: Responsible tech rules keep human thinking in charge and use tools to check and extend work.", "Contraste: Las reglas tecnológicas responsables mantienen al pensamiento humano al mando."],
      },
    },
    familyCopy: {
      practiced: ["Used 50-student pilot data to draft and revise a nuanced Responsible Technology Charter.", "Usó datos de un piloto con 50 estudiantes para redactar y revisar una Carta de Tecnología Responsable."],
      revised: ["Tightened wording so allowed uses and clear guardrails stand out immediately.", "Afinó la redacción para que los usos permitidos y los límites claros destaquen de inmediato."],
      languageMove: ["Using provided that, although, and however to build nuanced, guardrail-based arguments.", "Usar provided that, although y however para construir argumentos matizados con reglas claras."],
      question: ["Why did guided digital use (88%) beat both copying (45%) and a total ban (74%)?", "¿Por qué el uso digital guiado (88%) superó tanto a copiar (45%) como a prohibirlo todo (74%)?"],
      offScreen: ["Agree on one family guardrail for a shared screen or study tool (for example, 'explain it in your own words after looking it up').", "Acuerden en casa una regla clara para una pantalla o herramienta de estudio (por ejemplo, «explícalo con tus propias palabras tras buscarlo»)."],
    },
  },

  // ── 9. Mathematical Reasoning (Reading + Writing · Math · ELD-MA · Argue)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g5-mathematical-reasoning",
    band: "3-5",
    grades: ["5"],
    experienceMode: "investigation-studio",
    topicTags: ["math", "unit-rate", "profit", "reasoning", "argue"],
    title: ["Mathematical Reasoning: Fundraiser Strategy", "Razonamiento matemático: Estrategia de recaudación"],
    topicTitle: ["Mathematical Reasoning", "Razonamiento matemático"],
    tagline: [
      "Compare two fifth-grade fundraiser pricing models using unit cost, revenue, and net profit, then write a clear mathematical justification.",
      "Compara dos modelos de precios para una recaudación usando costo unitario, ingresos y ganancia neta, y escribe una justificación matemática clara.",
    ],
    curiosityChip: ["Does the higher price per item always earn more net profit?", "¿El precio más alto por artículo siempre deja más ganancia neta?"],
    audience: ["The Fifth-Grade Field Trip Fundraising Committee", "El Comité de Recaudación para la Excursión de Quinto"],
    languageMove: [
      "Explain a multi-step mathematical strategy and defend a conclusion using unit cost, net profit, and therefore",
      "Explicar una estrategia matemática de varios pasos y defender una conclusión usando costo unitario, ganancia neta y therefore",
    ],
    keyUse: "Argue",
    domains: ["Reading", "Writing"],
    primaryMode: "write",
    skillId: "writing.explain-evidence",
    priorSkillId: "reading.evidence",
    nextSkillId: "writing.independent-production",
    skillRationale: [
      "Verify multi-step multiplication and subtraction in a math table, explain the strategy step by step, and defend the stronger option.",
      "Verifica multiplicaciones y restas de varios pasos en una tabla matemática, explica la estrategia paso a paso y defiende la mejor opción.",
    ],
    activityLinks: {
      prior: { label: ["Reading: Locate Evidence", "Leer: Ubicar evidencia"], href: "reading-room" },
      next: { label: ["Writing Studio: Independent Production", "Estudio de escritura: Producción independiente"], href: "write" },
    },
    wida: {
      cluster: "4-5",
      standard: "ELD-MA",
      keyLanguageUse: "Argue",
      interpretiveId: "ELD-MA.4-5.Argue.Interpretive",
      expressiveId: "ELD-MA.4-5.Argue.Expressive",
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
    promptId: "cur-g5-mat-v1",
    stateIds: ["g5-mat-start", "g5-mat-clues", "g5-mat-decide", "g5-mat-board", "g5-mat-proof"],
    scaffoldIds: ["g5-mat-frames", "g5-mat-bank"],
    textAlternative: [
      "Readable fundraiser pricing briefs, profit calculation table, button-based strategy board, and typed math argument.",
      "Informes legibles de precios, tabla de ganancias, tablero con botones y argumento matemático escrito.",
    ],
    transferTaskId: "cur-g5-mat-transfer-v1",
    audienceStates: {
      start: ["Trip Committee: Comparing Plan A (Tote Bags) vs. Plan B (Seed Packets).", "Comité de Excursión: Comparando Plan A (Bolsas) vs. Plan B (Semillas)."],
      clues: ["Trip Committee: Profit per item and total net profit verified.", "Comité de Excursión: Ganancia por unidad y ganancia neta verificadas."],
      decide: ["Trip Committee: Higher net-profit plan confirmed.", "Comité de Excursión: Plan de mayor ganancia neta confirmado."],
      build: ["Trip Committee: Step-by-step math strategy ordered.", "Comité de Excursión: Estrategia matemática ordenada paso a paso."],
      explain: ["Trip Committee: Mathematical justification ready to revise.", "Comité de Excursión: Justificación matemática lista para revisar."],
    },
    source: {
      kind: "two-summaries",
      sceneArt: "math-model",
      heading: ["Fundraiser Math Brief: Science Museum Trip ($300 Goal)", "Informe matemático: Excursión al Museo de Ciencias (Meta: $300)"],
      intro: [
        "Fifth graders need $300 in net profit (selling price minus supply cost) for bus tickets. Inspect both plans and the math table.",
        "Quinto grado necesita $300 de ganancia neta (precio de venta menos costo de insumos) para autobuses. Revisa ambos planes y la tabla.",
      ],
      passages: [
        {
          title: "Plan A: Printed Canvas Tote Bags",
          text: "Each tote bag sells for $12 and costs $7 to print, earning $5 profit per bag. Based on last year's orders, the class expects to sell 40 bags (40 × $5 = $200 net profit).",
        },
        {
          title: "Plan B: Native Wildflower Seed Packets",
          text: "Each seed packet sells for $4 and costs $1.50 to pack, earning $2.50 profit per packet. Because $4 is affordable for every family, the class expects to sell 140 packets (140 × $2.50 = $350 net profit).",
        },
      ],
      dataTable: {
        caption: "Fundraiser Unit Profit & Total Net Profit",
        headers: ["Plan", "Sell Price", "Unit Cost", "Profit / Item", "Expected Sales", "Total Net Profit"],
        rows: [
          ["Plan A (Tote Bags)", "$12.00", "$7.00", "$5.00", "40 bags", "$200.00"],
          ["Plan B (Seed Packets)", "$4.00", "$1.50", "$2.50", "140 packets", "$350.00"],
        ],
      },
      clues: [
        { id: "g5-m1", label: "Unit profit trap", detail: "Tote bags earn $5 per item (double the $2.50 per seed packet), yet only 40 bags sell.", kind: "evidence" },
        { id: "g5-m2", label: "Plan A total", detail: "40 bags × $5.00 profit = $200.00, which falls $100 short of the $300 bus goal.", kind: "evidence" },
        { id: "g5-m3", label: "Plan B total", detail: "140 packets × $2.50 profit = $350.00, beating the $300 goal by $50.", kind: "evidence" },
      ],
    },
    decide: {
      prompt: ["Which mathematical conclusion accurately defends the better fundraiser for the $300 bus goal?", "¿Qué conclusión matemática defiende con precisión la mejor recaudación para la meta de $300?"],
      options: [
        { id: "opt-seeds", text: "Plan B is stronger because 140 × $2.50 = $350 net profit (exceeding the $300 goal by $50), whereas Plan A's 40 × $5 = $200 falls $100 short." },
        { id: "opt-totes", text: "Plan A is stronger because $12 is a higher selling price than $4." },
        { id: "opt-gross", text: "Plan A earns $480 net profit because 40 × $12 = $480." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-seeds"],
        misconceptions: {
          "opt-totes": { thinking: ["Higher price per item does not guarantee higher total profit when far fewer items sell.", "Un precio más alto por unidad no garantiza más ganancia total si se venden muchas menos unidades."] },
          "opt-gross": { thinking: ["$480 is total revenue before subtracting the $7-per-bag printing cost ($280); net profit is $200.", "$480 es ingreso bruto antes de restar los $7 por bolsa ($280); la ganancia neta es $200."] },
        },
      },
      coach: {
        noticePrompt: ["Follow the two-step strategy: (1) Subtract unit cost from selling price, then (2) multiply profit per item by expected sales.", "Sigue la estrategia de dos pasos: (1) Resta el costo al precio de venta, y (2) multiplica la ganancia unitaria por las ventas esperadas."],
        hint: ["Plan A: ($12 − $7) × 40 = $200. Plan B: ($4 − $1.50) × 140 = $350.", "Plan A: ($12 − $7) × 40 = $200. Plan B: ($4 − $1.50) × 140 = $350."],
        scaffold: ["Plan A = $200 ($100 short of $300). Plan B = $350 ($50 above $300).", "Plan A = $200 (faltan $100). Plan B = $350 (sobran $50)."],
        workedContrast: ["Contrast: Confusing revenue ($480) with net profit ($200) is a classic math mistake—always subtract unit cost first!", "Contraste: Confundir ingresos ($480) con ganancia neta ($200) es un error clásico; ¡siempre resta el costo unitario primero!"],
      },
    },
    build: {
      prompt: ["Order the mathematical reasoning into Step 1 (Unit Profit), Step 2 (Total Net Profit), and Step 3 (Compare to $300 Goal).", "Ordena el razonamiento matemático en Paso 1 (Ganancia unitaria), Paso 2 (Ganancia neta total) y Paso 3 (Comparar con meta de $300)."],
      slots: [
        { id: "s1", label: ["Step 1: Unit Profit", "Paso 1: Ganancia unitaria"] },
        { id: "s2", label: ["Step 2: Total Net Profit", "Paso 2: Ganancia neta total"] },
        { id: "s3", label: ["Step 3: Compare to Goal", "Paso 3: Comparar con meta"] },
      ],
      items: [
        { id: "g5-mb1", text: "Subtract unit cost from sell price: $12 − $7 = $5/bag; $4 − $1.50 = $2.50/packet." },
        { id: "g5-mb2", text: "Multiply unit profit by expected sales: 40 × $5 = $200; 140 × $2.50 = $350." },
        { id: "g5-mb3", text: "Plan B ($350) beats the $300 bus goal by $50, while Plan A ($200) falls $100 short." },
      ],
      checkRule: { kind: "slots", accepted: { "g5-mb1": ["s1"], "g5-mb2": ["s2"], "g5-mb3": ["s3"] } },
      coach: {
        noticePrompt: ["Which calculation must happen FIRST before multiplying by total items sold?", "¿Qué cálculo debe hacerse PRIMERO antes de multiplicar por el total vendido?"],
        hint: ["Subtract unit cost first to find profit per item, then multiply by expected sales, then compare to $300.", "Resta el costo unitario primero, luego multiplica por ventas esperadas y al final compara con $300."],
        scaffold: ["Subtract cost -> Multiply by sales -> Compare to $300 goal.", "Restar costo -> Multiplicar por ventas -> Comparar con meta de $300."],
        workedContrast: ["Contrast: Explaining your calculation steps in order lets anyone verify your mathematical conclusion.", "Contraste: Explicar tus pasos de cálculo en orden permite que cualquiera verifique tu conclusión matemática."],
      },
    },
    explain: {
      mode: "write",
      prompt: [
        "Write a 3-4 sentence mathematical argument for the Field Trip Committee. Explain your two-step strategy (unit profit, then total net profit), contrast Plan A ($200) and Plan B ($350), and explain why a higher selling price did not win.",
        "Escribe un argumento matemático de 3 o 4 oraciones para el Comité. Explica tu estrategia de dos pasos (ganancia unitaria y luego neta total), contrasta el Plan A ($200) y el Plan B ($350) y explica por qué no ganó el precio más alto.",
      ],
      connectors: ["although", "first", "then", "whereas", "therefore"],
      evidenceTerms: ["$5", "$2.50", "unit cost", "net profit", "$200", "$350", "$300", "$100 short", "$50"],
      checklist: [
        ["I explained how to find unit profit by subtracting unit cost from selling price.", "Expliqué cómo hallar la ganancia unitaria restando el costo al precio de venta."],
        ["I showed both total net profits (40 × $5 = $200 vs. 140 × $2.50 = $350).", "Mostré ambas ganancias netas totales (40 × $5 = $200 vs. 140 × $2.50 = $350)."],
        ["I compared both totals to the $300 goal and explained why higher unit price did not win.", "Comparé ambos totales con la meta de $300 y expliqué por qué no ganó el precio unitario mayor."],
      ],
      scaffolds: {
        frames: [
          "Although Plan A earns a higher unit profit ($___ vs. $___), Plan B earns more total net profit because ___.",
          "First, I subtracted unit cost to find profit per item; then I multiplied by expected sales: Plan B totals ___ ($___ above the $300 goal), whereas Plan A totals ___.",
        ],
        framesEs: [
          "Aunque el Plan A gana más por unidad ($___ vs. $___), el Plan B obtiene mayor ganancia neta total porque ___.",
          "Primero resté el costo unitario para hallar la ganancia por artículo; luego multipliqué por las ventas: el Plan B suma ___ ($___ sobre la meta de $300), mientras el Plan A suma ___.",
        ],
        wordBank: ["unit cost", "unit profit", "net profit", "expected sales", "although", "whereas", "therefore"],
      },
    },
    revise: {
      prompt: [
        "Verify every equation in your math explanation and make sure you clearly distinguished revenue from net profit so no committee member misreads the numbers.",
        "Verifica cada ecuación en tu explicación matemática y asegúrate de distinguir claramente ingresos de ganancia neta para evitar confusiones.",
      ],
    },
    transfer: {
      id: "cur-g5-mat-transfer-v1",
      title: ["New Math Check: Bookmark vs. Mug Sale", "Nueva prueba matemática: Marcapáginas vs. Tazas"],
      passage:
        "Mugs sell for $10 (cost $6 -> $4 profit each) with 30 expected buyers. Bookmarks sell for $3 (cost $1 -> $2 profit each) with 95 expected buyers.",
      prompt: ["Which mathematical conclusion correctly compares both options?", "¿Qué conclusión matemática compara correctamente ambas opciones?"],
      options: [
        { id: "tr-mt-a", text: "Bookmarks earn $70 more net profit ($190 vs. $120) because 95 × $2 = $190 while 30 × $4 = $120." },
        { id: "tr-mt-b", text: "Mugs earn more because $4 profit per mug is double $2 per bookmark." },
        { id: "tr-mt-c", text: "Mugs earn $300 net profit because 30 × $10 = $300." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-mt-a"],
        misconceptions: {
          "tr-mt-b": { thinking: ["Multiply by expected buyers: 30 × $4 = $120, which is less than 95 × $2 = $190.", "Multiplica por compradores esperados: 30 × $4 = $120, que es menos que 95 × $2 = $190."] },
          "tr-mt-c": { thinking: ["$300 is gross revenue before subtracting the $6-per-mug cost ($180); net profit is $120.", "$300 son ingresos brutos antes de restar el costo de $6 por taza ($180); la ganancia neta es $120."] },
        },
      },
      coach: {
        noticePrompt: ["Compute both net profits: 30 × $4 and 95 × $2, then find the difference.", "Calcula ambas ganancias netas: 30 × $4 y 95 × $2, y halla la diferencia."],
        hint: ["Mugs = $120; Bookmarks = $190; Difference = $70 more for bookmarks.", "Tazas = $120; Marcapáginas = $190; Diferencia = $70 más para marcapáginas."],
        scaffold: ["30 × $4 = $120 vs. 95 × $2 = $190 -> Bookmarks win by $70.", "30 × $4 = $120 vs. 95 × $2 = $190 -> Marcapáginas ganan por $70."],
        workedContrast: ["Contrast: Multiplying unit profit by volume transfers directly to any pricing comparison.", "Contraste: Multiplicar ganancia unitaria por volumen se transfiere directo a cualquier comparación de precios."],
      },
    },
    familyCopy: {
      practiced: ["Defended a fundraiser choice by calculating unit profit and total net profit step by step.", "Defendió una opción de recaudación calculando ganancia unitaria y ganancia neta paso a paso."],
      revised: ["Verified every equation and clearly separated gross revenue from net profit.", "Verificó cada ecuación y separó con claridad ingresos brutos de ganancia neta."],
      languageMove: ["Explaining a multi-step math strategy with first, then, whereas, and therefore.", "Explicar una estrategia matemática en varios pasos con first, then, whereas y therefore."],
      question: ["Why did $4 seed packets earn $150 more net profit than $12 tote bags?", "¿Por qué los paquetes de semillas de $4 dejaron $150 más de ganancia neta que las bolsas de $12?"],
      offScreen: ["At a grocery store, compare a small box and a family box by checking unit price and talking about which fits your household better.", "En el supermercado, comparen una caja pequeña y una familiar revisando el precio unitario y hablen sobre cuál conviene más."],
    },
  },

  // ── 10. Council Debate (Listening + Speaking · Social Studies · ELD-SS · Argue)
  {
    schema: CURIOSITY_SCHEMA,
    id: "g5-council-debate",
    band: "3-5",
    grades: ["5"],
    experienceMode: "investigation-studio",
    topicTags: ["civics", "debate", "synthesis", "argue", "transfer"],
    title: ["Council Debate: Park Hours Compromise", "Debate del concejo: Acuerdo de horarios del parque"],
    topicTitle: ["Council Debate", "Debate del concejo"],
    tagline: [
      "Listen to three neighbors debate evening park lighting and hours, synthesize all three concerns into a workable compromise, and deliver revised council testimony.",
      "Escucha a tres vecinos debatir la iluminación y horario nocturno del parque, sintetiza las tres inquietudes en un acuerdo viable y presenta tu testimonio revisado.",
    ],
    curiosityChip: ["Can one smart compromise serve youth sports, sleeping neighbors, and wildlife?", "¿Puede un buen acuerdo servir al deporte juvenil, a los vecinos y a la fauna?"],
    audience: ["The City Council Evening Public Hearing", "La Audiencia Pública Nocturna del Concejo Municipal"],
    languageMove: [
      "Synthesize three stakeholder perspectives into a revised, persuasive compromise testimony",
      "Sintetizar tres perspectivas vecinales en un testimonio de acuerdo revisado y persuasivo",
    ],
    keyUse: "Argue",
    domains: ["Listening", "Speaking"],
    primaryMode: "speak",
    skillId: "speaking.cohesion",
    priorSkillId: "listening.comparisons",
    nextSkillId: "speaking.understandable-delivery",
    skillRationale: [
      "Listen carefully to three competing community voices, synthesize a practical compromise backed by evidence, and polish your spoken testimony.",
      "Escucha con atención tres voces comunitarias distintas, sintetiza un acuerdo práctico respaldado por evidencia y pule tu testimonio oral.",
    ],
    activityLinks: {
      prior: { label: ["Listening: Comparisons", "Escuchar: Comparaciones"], href: "Listening" },
      next: { label: ["Speaking Studio: Clear Delivery", "Estudio oral: Entrega clara"], href: "speak" },
    },
    wida: {
      cluster: "4-5",
      standard: "ELD-SS",
      keyLanguageUse: "Argue",
      interpretiveId: "ELD-SS.4-5.Argue.Interpretive",
      expressiveId: "ELD-SS.4-5.Argue.Expressive",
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
    promptId: "cur-g5-cou-v1",
    stateIds: ["g5-cou-start", "g5-cou-clues", "g5-cou-decide", "g5-cou-board", "g5-cou-speech"],
    scaffoldIds: ["g5-cou-transcript", "g5-cou-frames", "g5-cou-bank"],
    textAlternative: [
      "Full readable three-speaker hearing transcript, compromise matrix table, button-based board, and typed testimony option.",
      "Transcripción completa de los tres oradores, tabla de acuerdos, tablero con botones y opción escrita.",
    ],
    transferTaskId: "cur-g5-cou-transfer-v1",
    audienceStates: {
      start: ["City Council: Three residents just testified on Pine Park hours.", "Concejo Municipal: Tres vecinos acaban de testificar sobre el Parque Pine."],
      clues: ["City Council: Sports, sleep, and wildlife needs mapped.", "Concejo Municipal: Necesidades de deporte, descanso y fauna mapeadas."],
      decide: ["City Council: Balanced compromise proposal selected.", "Concejo Municipal: Propuesta de acuerdo equilibrado elegida."],
      build: ["City Council: Each compromise feature linked to a resident concern.", "Concejo Municipal: Cada medida vinculada a una inquietud vecinal."],
      explain: ["City Council: Your closing testimony is ready for final polish.", "Concejo Municipal: Tu testimonio final está listo para pulir."],
    },
    source: {
      kind: "audio-notes",
      sceneArt: "council",
      heading: ["Public Hearing Audio: Pine Park Evening Lights", "Audio de audiencia: Luces nocturnas del Parque Pine"],
      intro: [
        "Listen to Coach Diaz, neighbor Ms. Kim, and park naturalist Mr. Okafor, then inspect the compromise table.",
        "Escucha al entrenador Diaz, a la vecina Sra. Kim y al naturalista Sr. Okafor, y revisa la tabla de acuerdos.",
      ],
      audioScript:
        "Coach Diaz: Working parents cannot get kids to soccer until 6:00 p.m., so keeping field lights on until 8:30 p.m. lets families play safely in fall. Ms. Kim: Bright glare from tall floodlights shines straight into our bedroom windows until 10:00 p.m., keeping nurses and young kids awake. Mr. Okafor: Unshielded blue-white floodlights disorient migrating songbirds over the creek, whereas downward-shielded warm amber LEDs cut glare by 75% and protect wildlife.",
      dataTable: {
        caption: "Pine Park Evening Lighting Options",
        headers: ["Plan", "Lights-Off Time", "Light Fixtures", "Who It Satisfies"],
        rows: [
          ["Keep Old 10 p.m. Floodlights", "10:00 p.m.", "Unshielded bright glare", "Sports only; hurts sleep & birds"],
          ["Close Park at Sunset (6 p.m.)", "6:00 p.m.", "None", "Sleep & birds; blocks working families"],
          ["Shielded Amber 8:30 p.m. Plan", "8:30 p.m.", "Downward-shielded warm LEDs (-75% glare)", "Sports, sleeping neighbors, & wildlife"],
        ],
      },
      clues: [
        { id: "g5-co1", label: "Working families' need", detail: "Coach Diaz needs field lights until 8:30 p.m. so working parents can bring kids after 6:00 p.m.", kind: "perspective" },
        { id: "g5-co2", label: "Neighbor sleep concern", detail: "Ms. Kim's block suffers bedroom glare from unshielded floodlights staying on until 10:00 p.m.", kind: "perspective" },
        { id: "g5-co3", label: "Wildlife & glare fix", detail: "Mr. Okafor notes downward-shielded warm amber LEDs cut glare by 75% and protect migrating birds.", kind: "solution" },
      ],
    },
    decide: {
      prompt: ["Which council policy best synthesizes all three residents' evidence into a fair compromise?", "¿Qué política del concejo sintetiza mejor la evidencia de los tres vecinos en un acuerdo justo?"],
      options: [
        { id: "opt-comp", text: "Install downward-shielded warm amber LEDs (-75% glare) with an 8:30 p.m. shutoff so youth soccer finishes safely while neighbors sleep and birds stay protected." },
        { id: "opt-10pm", text: "Keep unshielded bright floodlights on until 10:00 p.m. every night." },
        { id: "opt-6pm", text: "Lock the park gates at 6:00 p.m. so no working family can use the fields." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["opt-comp"],
        misconceptions: {
          "opt-10pm": { thinking: ["Keeping bright 10 p.m. floodlights ignores both Ms. Kim's sleep loss and migrating songbirds.", "Mantener reflectores brillantes hasta las 10 p.m. ignora el sueño de la Sra. Kim y a las aves migratorias."] },
          "opt-6pm": { thinking: ["Closing at 6 p.m. shuts out working families when an 8:30 p.m. shielded-LED plan solves the glare.", "Cerrar a las 6 p.m. excluye a familias trabajadoras cuando las luces LED protegidas hasta las 8:30 p.m. resuelven el brillo."] },
        },
      },
      coach: {
        noticePrompt: ["Check how ONE compromise plan answers Coach Diaz, Ms. Kim, AND Mr. Okafor at the same time.", "Revisa cómo UN solo acuerdo responde al entrenador Diaz, a la Sra. Kim Y al Sr. Okafor a la vez."],
        hint: ["8:30 p.m. shutoff + downward-shielded warm amber LEDs (-75% glare).", "Apagado a las 8:30 p.m. + LED ámbar cálidos dirigidos hacia abajo (-75% brillo)."],
        scaffold: ["8:30 p.m. = youth soccer finishes. Shielded warm LEDs = -75% window glare & safer skies for birds.", "8:30 p.m. = termina el fútbol. LED ámbar protegidos = -75% brillo en ventanas y cielos seguros para aves."],
        workedContrast: ["Contrast: Extreme all-or-nothing choices leave two groups angry; a data-backed compromise solves all three needs.", "Contraste: Las opciones extremas dejan molestos a dos grupos; un acuerdo con datos resuelve las tres necesidades."],
      },
    },
    build: {
      prompt: ["Match each piece of the compromise plan to the resident concern it directly solves.", "Empareja cada parte del acuerdo con la inquietud vecinal que resuelve directamente."],
      slots: [
        { id: "diaz", label: ["Coach Diaz (Youth Sports)", "Entrenador Diaz (Deporte)"] },
        { id: "kim", label: ["Ms. Kim (Neighbor Sleep)", "Sra. Kim (Descanso)"] },
        { id: "okafor", label: ["Mr. Okafor (Migrating Birds)", "Sr. Okafor (Aves)"] },
      ],
      items: [
        { id: "g5-cob1", text: "Keep field lights on until 8:30 p.m. so working parents can bring kids after 6:00 p.m." },
        { id: "g5-cob2", text: "Move lights-off from 10:00 p.m. to 8:30 p.m. and cut window glare by 75%." },
        { id: "g5-cob3", text: "Switch from unshielded blue-white floodlights to downward-shielded warm amber LEDs." },
      ],
      checkRule: { kind: "slots", accepted: { "g5-cob1": ["diaz"], "g5-cob2": ["kim"], "g5-cob3": ["okafor"] } },
      coach: {
        noticePrompt: ["Connect each speaker's core need to the exact design feature in the compromise.", "Conecta la necesidad central de cada orador con el detalle exacto del acuerdo."],
        hint: ["8:30 p.m. soccer window = Coach Diaz; earlier shutoff & less glare = Ms. Kim; warm downward LEDs = Mr. Okafor.", "Fútbol hasta 8:30 = Diaz; apagado temprano y menos brillo = Kim; LED ámbar hacia abajo = Okafor."],
        scaffold: ["Sports window -> Diaz. Earlier shutoff & -75% glare -> Kim. Warm shielded LEDs -> Okafor.", "Horario deportivo -> Diaz. Apagado temprano y -75% brillo -> Kim. LED ámbar protegidos -> Okafor."],
        workedContrast: ["Contrast: Naming every speaker in your testimony proves the council listened to the entire neighborhood.", "Contraste: Nombrar a cada orador en tu testimonio demuestra que el concejo escuchó a todo el vecindario."],
      },
    },
    explain: {
      mode: "speak",
      prompt: [
        "Deliver your 45-second closing testimony to the City Council. Propose the Shielded Amber 8:30 p.m. Plan and explicitly explain how it answers Coach Diaz, Ms. Kim, and Mr. Okafor.",
        "Presenta tu testimonio final de 45 segundos ante el Concejo. Propón el Plan Ámbar Protegido hasta las 8:30 p.m. y explica cómo responde al entrenador Diaz, la Sra. Kim y el Sr. Okafor.",
      ],
      connectors: ["although", "while", "by", "therefore", "in addition"],
      evidenceTerms: ["8:30 p.m.", "10:00 p.m.", "75%", "shielded", "warm amber", "Coach Diaz", "Ms. Kim", "Mr. Okafor", "songbirds"],
      checklist: [
        ["I clearly proposed the Shielded Amber 8:30 p.m. compromise.", "Propuse claramente el acuerdo Ámbar Protegido hasta las 8:30 p.m."],
        ["I addressed all three residents (Coach Diaz, Ms. Kim, and Mr. Okafor).", "Atendí a los tres vecinos (Diaz, Kim y Okafor)."],
        ["I cited specific evidence (8:30 p.m. shutoff and 75% glare reduction with warm amber LEDs).", "Cité evidencia específica (apagado 8:30 p.m. y 75% menos brillo con LED ámbar)."],
      ],
      scaffolds: {
        frames: [
          "Council members, I urge you to adopt the Shielded Amber 8:30 p.m. Plan because it meets all three community needs.",
          "While keeping lights until 8:30 p.m. lets Coach Diaz's families play after work, switching to downward-shielded warm amber LEDs cuts glare by ___ for Ms. Kim's block and protects ___.",
        ],
        framesEs: [
          "Miembros del concejo, les pido aprobar el Plan Ámbar Protegido hasta las 8:30 p.m. porque atiende las tres necesidades comunitarias.",
          "Mientras las luces hasta las 8:30 p.m. permiten jugar a las familias del entrenador Diaz, los LED ámbar protegidos reducen el brillo en ___ para la cuadra de la Sra. Kim y protegen ___.",
        ],
        wordBank: ["compromise", "downward-shielded", "warm amber LEDs", "75 percent", "while", "therefore", "migrating songbirds"],
      },
    },
    revise: {
      prompt: [
        "Polish your closing testimony as if stepping up to the microphone: make your opening call-to-action unmistakable and check that all three residents' concerns are honored clearly.",
        "Pule tu testimonio final como si pasaras al micrófono: haz inconfundible tu propuesta inicial y verifica que las inquietudes de los tres vecinos queden honradas.",
      ],
    },
    transfer: {
      id: "cur-g5-cou-transfer-v1",
      title: ["New Hearing Check: Library Plaza Music Series", "Nueva audiencia: Serie musical en la plaza"],
      passage:
        "Musicians want Friday concerts from 6–8 p.m. Nearby apartment residents dislike loud bass shaking windows past 9 p.m. Local cafes love the extra foot traffic.",
      prompt: ["Which compromise transfers the Pine Park synthesis strategy to the plaza?", "¿Qué acuerdo transfiere la estrategia de síntesis del Parque Pine a la plaza?"],
      options: [
        { id: "tr-co-a", text: "Approve Friday concerts ending promptly at 8:00 p.m. with speakers aimed away from apartments so musicians and cafes thrive while residents sleep peacefully." },
        { id: "tr-co-b", text: "Allow unmonitored concerts until midnight every night." },
        { id: "tr-co-c", text: "Ban all music and close the plaza permanently." },
      ],
      checkRule: {
        kind: "choice",
        accepted: ["tr-co-a"],
        misconceptions: {
          "tr-co-b": { thinking: ["Midnight concerts ignore residents' sleep concerns completely.", "Los conciertos hasta medianoche ignoran por completo el descanso de los residentes."] },
          "tr-co-c": { thinking: ["Banning all music hurts local musicians and cafes when an 8 p.m. directional-speaker rule solves the noise.", "Prohibir toda la música daña a músicos y cafés cuando terminar a las 8 p.m. con altavoces dirigidos resuelve el ruido."] },
        },
      },
      coach: {
        noticePrompt: ["Look for the option that satisfies musicians, cafes, AND apartment residents together.", "Busca la opción que satisface a músicos, cafés Y residentes a la vez."],
        hint: ["8:00 p.m. cutoff + speakers aimed away from apartments.", "Cierre a las 8:00 p.m. + altavoces dirigidos lejos de los apartamentos."],
        scaffold: ["6–8 p.m. = musicians & cafes thrive. Prompt 8 p.m. end + aimed speakers = quiet apartments.", "6–8 p.m. = prosperan músicos y cafés. Fin puntual a las 8 p.m. + altavoces dirigidos = calma en apartamentos."],
        workedContrast: ["Contrast: Great civic leadership turns a three-way clash into a practical, evidence-based compromise.", "Contraste: El gran liderazgo cívico convierte un choque de tres lados en un acuerdo práctico basado en evidencia."],
      },
    },
    familyCopy: {
      practiced: ["Synthesized three conflicting resident testimonies into a polished City Council compromise speech.", "Sintetizó tres testimonios vecinales opuestos en un discurso de acuerdo para el Concejo Municipal."],
      revised: ["Polished the opening call-to-action and verified all three community voices were honored.", "Pulió la propuesta inicial y verificó que las tres voces comunitarias fueran honradas."],
      languageMove: ["Synthesizing three stakeholder viewpoints into a persuasive compromise with while, although, and therefore.", "Sintetizar tres puntos de vista en un acuerdo persuasivo con while, although y therefore."],
      question: ["How did the Shielded Amber 8:30 p.m. Plan answer Coach Diaz, Ms. Kim, and Mr. Okafor all at once?", "¿Cómo respondió el Plan Ámbar Protegido de las 8:30 p.m. a Diaz, Kim y Okafor al mismo tiempo?"],
      offScreen: ["When two or three people at home want different things (dinner, movie, or outing), practice inventing a compromise that honors each person's main priority.", "Cuando dos o tres personas en casa quieran algo distinto (cena, película o salida), practiquen inventar un acuerdo que honre la prioridad de cada uno."],
    },
  },
]);
