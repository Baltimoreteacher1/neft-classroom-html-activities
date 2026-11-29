// WIDA ELD Standards Framework 2020 Skill Graph (~320 nodes).
// Mapped to: 5 Standards × 4 Key Language Uses × 4 Domains × 4 PLD bands (covering PLD 1–6).
// Original content only; every node carries a kid-friendly bilingual "I can…" / "Yo puedo…"
// statement with `needs_review: true` on Spanish for educator verification.

export const WIDA_STANDARDS = [
  {
    id: "ELD-SI",
    code: "Standard 1",
    name: "Social & Instructional Language",
    nameEs: "Lenguaje social e instructivo",
    short: "School & Friends",
    shortEs: "Escuela y amigos",
    planetColor: "#0e7490",
  },
  {
    id: "ELD-LA",
    code: "Standard 2",
    name: "Language for Language Arts",
    nameEs: "Lenguaje para Artes del Lenguaje",
    short: "Stories & Ideas",
    shortEs: "Historias e ideas",
    planetColor: "#1d4ed8",
  },
  {
    id: "ELD-MA",
    code: "Standard 3",
    name: "Language for Mathematics",
    nameEs: "Lenguaje para Matemáticas",
    short: "Math Talk",
    shortEs: "Hablar de matemáticas",
    planetColor: "#047857",
  },
  {
    id: "ELD-SC",
    code: "Standard 4",
    name: "Language for Science",
    nameEs: "Lenguaje para Ciencias",
    short: "Science Lab",
    shortEs: "Laboratorio de ciencias",
    planetColor: "#b45309",
  },
  {
    id: "ELD-SS",
    code: "Standard 5",
    name: "Language for Social Studies",
    nameEs: "Lenguaje para Estudios Sociales",
    short: "People & Places",
    shortEs: "Personas y lugares",
    planetColor: "#be123c",
  },
];

export const KEY_LANGUAGE_USES = [
  {
    id: "Narrate",
    name: "Narrate",
    nameEs: "Narrar",
    guide: "Luna the Storyteller",
    guideEs: "Luna la Narradora",
    color: "#0f766e",
  },
  {
    id: "Inform",
    name: "Inform",
    nameEs: "Informar",
    guide: "Mateo the Explorer",
    guideEs: "Mateo el Explorador",
    color: "#1d4ed8",
  },
  {
    id: "Explain",
    name: "Explain",
    nameEs: "Explicar",
    guide: "Sofia the Inventor",
    guideEs: "Sofía la Inventora",
    color: "#b45309",
  },
  {
    id: "Argue",
    name: "Argue",
    nameEs: "Argumentar",
    guide: "Diego the Builder",
    guideEs: "Diego el Constructor",
    color: "#be123c",
  },
];

export const DOMAINS = ["Listening", "Speaking", "Reading", "Writing"];

export const DOMAIN_LABELS = {
  Listening: { en: "Listening", es: "Escuchar" },
  Speaking: { en: "Speaking", es: "Hablar" },
  Reading: { en: "Reading", es: "Leer" },
  Writing: { en: "Writing", es: "Escribir" },
};

// 4 progressive PLD tiers spanning WIDA PLD Levels 1–6 (5 * 4 * 4 * 4 = 320 nodes)
const PLD_TIERS = [
  {
    tier: 1,
    pldMin: 1,
    pldMax: 2,
    label: "Entering–Emerging (PLD 1–2)",
    labelEs: "Inicial–Emergente (PLD 1–2)",
    band: "K-5",
  },
  {
    tier: 2,
    pldMin: 2,
    pldMax: 3,
    label: "Emerging–Developing (PLD 2–3)",
    labelEs: "Emergente–En desarrollo (PLD 2–3)",
    band: "K-5",
  },
  {
    tier: 3,
    pldMin: 4,
    pldMax: 5,
    label: "Expanding–Bridging (PLD 4–5)",
    labelEs: "En expansión–Puente (PLD 4–5)",
    band: "6-8",
  },
  {
    tier: 4,
    pldMin: 5,
    pldMax: 6,
    label: "Bridging–Reaching (PLD 5–6)",
    labelEs: "Puente–Avanzado (PLD 5–6)",
    band: "6-8",
  },
];

const CONTEXT_PHRASES = {
  "ELD-SI": {
    en: "in classroom routines and partner talks",
    es: "en rutinas de clase y charlas en pareja",
  },
  "ELD-LA": {
    en: "about stories, characters, and texts",
    es: "sobre historias, personajes y textos",
  },
  "ELD-MA": {
    en: "about numbers, shapes, and math strategies",
    es: "sobre números, figuras y estrategias de matemáticas",
  },
  "ELD-SC": {
    en: "about experiments, nature, and observations",
    es: "sobre experimentos, la naturaleza y observaciones",
  },
  "ELD-SS": {
    en: "about communities, maps, and history",
    es: "sobre comunidades, mapas e historia",
  },
};

const KLU_VERBS = {
  Narrate: {
    Listening: [
      [
        "follow who and what happened in a short story",
        "seguir quién y qué pasó en una historia corta",
      ],
      [
        "track the order of events with time words",
        "seguir el orden de los eventos con palabras de tiempo",
      ],
      [
        "notice how characters change across a story",
        "notar cómo cambian los personajes en una historia",
      ],
      [
        "analyze narrator perspective and turning points",
        "analizar la perspectiva del narrador y los puntos de giro",
      ],
    ],
    Speaking: [
      [
        "tell what happened first and next using pictures",
        "contar qué pasó primero y después usando imágenes",
      ],
      [
        "retell an event using time words like first, then, finally",
        "volver a contar un evento usando primero, luego y al final",
      ],
      [
        "share a connected story with clear details and dialogue",
        "compartir una historia conectada con detalles claros y diálogo",
      ],
      [
        "narrate multi-part events with precise pacing and voice",
        "narrar eventos de varias partes con ritmo y voz precisos",
      ],
    ],
    Reading: [
      [
        "identify characters and settings in short sentences",
        "identificar personajes y lugares en oraciones cortas",
      ],
      ["sequence main events in a paragraph", "ordenar los eventos principales en un párrafo"],
      [
        "connect cause, reaction, and character feelings in a text",
        "conectar causa, reacción y sentimientos de personajes en un texto",
      ],
      [
        "interpret theme and nuanced narrative structure",
        "interpretar el tema y la estructura narrativa detallada",
      ],
    ],
    Writing: [
      [
        "label and write short sentences about an event",
        "etiquetar y escribir oraciones cortas sobre un evento",
      ],
      [
        "write a beginning, middle, and end with time words",
        "escribir un principio, medio y final con palabras de tiempo",
      ],
      [
        "draft a detailed narrative with transitions and sensory words",
        "redactar una narración detallada con transiciones y palabras sensoriales",
      ],
      [
        "compose a cohesive narrative with varied sentence structures",
        "redactar una narración coherente con estructuras variadas",
      ],
    ],
  },
  Inform: {
    Listening: [
      [
        "recognize key topic words and facts spoken slowly",
        "reconocer palabras clave del tema y datos dichos despacio",
      ],
      [
        "identify main ideas and supporting details when listening",
        "identificar ideas principales y detalles de apoyo al escuchar",
      ],
      [
        "compare two spoken descriptions of a topic",
        "comparar dos descripciones habladas sobre un tema",
      ],
      [
        "synthesize spoken information from multiple viewpoints",
        "sintetizar información hablada desde varios puntos de vista",
      ],
    ],
    Speaking: [
      [
        "name objects, facts, and categories clearly",
        "nombrar objetos, datos y categorías con claridad",
      ],
      ["describe a topic with 2–3 connected facts", "describir un tema con 2 o 3 datos conectados"],
      [
        "present organized facts using academic vocabulary",
        "presentar datos organizados usando vocabulario académico",
      ],
      [
        "deliver a clear, precise summary with domain terms",
        "presentar un resumen claro y preciso con términos del tema",
      ],
    ],
    Reading: [
      [
        "find key facts using headings and pictures",
        "encontrar datos clave usando títulos e imágenes",
      ],
      [
        "locate main ideas and definitions in short informational text",
        "ubicar ideas principales y definiciones en un texto informativo corto",
      ],
      [
        "compare facts across charts, diagrams, and paragraphs",
        "comparar datos entre tablas, diagramas y párrafos",
      ],
      [
        "evaluate dense informational texts and academic references",
        "evaluar textos informativos densos y referencias académicas",
      ],
    ],
    Writing: [
      [
        "write simple fact labels and short sentences",
        "escribir etiquetas de datos simples y oraciones cortas",
      ],
      [
        "group related facts into a short informational paragraph",
        "agrupar datos relacionados en un párrafo informativo corto",
      ],
      [
        "write an organized report with headings and linking words",
        "escribir un informe organizado con subtítulos y conectores",
      ],
      [
        "compose a precise informational piece with domain vocabulary",
        "redactar un texto informativo preciso con vocabulario del área",
      ],
    ],
  },
  Explain: {
    Listening: [
      [
        "follow simple step-by-step directions with visuals",
        "seguir instrucciones paso a paso sencillas con apoyo visual",
      ],
      [
        "hear why something happens using because and so",
        "escuchar por qué pasa algo usando porque y así que",
      ],
      [
        "track multi-step processes and cause-effect chains",
        "seguir procesos de varios pasos y cadenas de causa y efecto",
      ],
      [
        "follow complex spoken explanations and mechanisms",
        "seguir explicaciones habladas complejas y mecanismos",
      ],
    ],
    Speaking: [
      [
        "tell one step or reason with a sentence frame",
        "decir un paso o una razón con un marco de oración",
      ],
      [
        "explain how or why something happens using because",
        "explicar cómo o por qué pasa algo usando porque",
      ],
      [
        "explain a multi-step process with sequence and cause words",
        "explicar un proceso de varios pasos con palabras de secuencia y causa",
      ],
      [
        "give a thorough explanation connecting evidence and concepts",
        "dar una explicación completa conectando evidencia y conceptos",
      ],
    ],
    Reading: [
      [
        "match diagrams to simple cause-and-effect sentences",
        "relacionar diagramas con oraciones simples de causa y efecto",
      ],
      [
        "identify how steps connect in an explanation text",
        "identificar cómo se conectan los pasos en un texto explicativo",
      ],
      [
        "trace causes, effects, and conditions in complex sentences",
        "rastrear causas, efectos y condiciones en oraciones complejas",
      ],
      [
        "analyze technical explanations and conditional relationships",
        "analizar explicaciones técnicas y relaciones condicionales",
      ],
    ],
    Writing: [
      [
        "complete a simple cause-or-step sentence",
        "completar una oración sencilla de causa o paso",
      ],
      [
        "write a short explanation using first, next, and because",
        "escribir una explicación corta usando primero, luego y porque",
      ],
      [
        "explain a process with precise verbs and cause-effect links",
        "explicar un proceso con verbos precisos y enlaces de causa y efecto",
      ],
      [
        "write an academic explanation linking evidence and reasoning",
        "escribir una explicación académica que conecte evidencia y razonamiento",
      ],
    ],
  },
  Argue: {
    Listening: [
      [
        "recognize whether a speaker agrees or chooses an option",
        "reconocer si quien habla está de acuerdo o elige una opción",
      ],
      [
        "identify a speaker's opinion and one supporting reason",
        "identificar la opinión de quien habla y una razón de apoyo",
      ],
      [
        "evaluate claims and evidence in a class discussion",
        "evaluar afirmaciones y evidencia en una discusión de clase",
      ],
      [
        "weigh counterarguments and reasoning in spoken debates",
        "sopesar contraargumentos y razonamiento en debates hablados",
      ],
    ],
    Speaking: [
      [
        "state a preference using I think or I choose",
        "expresar una preferencia usando creo o elijo",
      ],
      [
        "give an opinion and back it up with one clear reason",
        "dar una opinión y respaldarla con una razón clara",
      ],
      [
        "support a claim with evidence and respond to a partner",
        "apoyar una afirmación con evidencia y responder a un compañero",
      ],
      [
        "present a balanced argument addressing another viewpoint",
        "presentar un argumento equilibrado considerando otro punto de vista",
      ],
    ],
    Reading: [
      [
        "spot opinion words and choices in short texts",
        "identificar palabras de opinión y elecciones en textos cortos",
      ],
      [
        "find a claim and its supporting reason in a paragraph",
        "encontrar una afirmación y su razón de apoyo en un párrafo",
      ],
      [
        "distinguish strong evidence from weak reasons in an argument",
        "distinguir evidencia sólida de razones débiles en un argumento",
      ],
      [
        "analyze persuasive structure, nuance, and counterclaims",
        "analizar la estructura persuasiva, matices y contraargumentos",
      ],
    ],
    Writing: [
      [
        "write a short choice sentence with a frame",
        "escribir una oración corta de elección con un marco",
      ],
      [
        "write an opinion sentence plus one reason with because",
        "escribir una oración de opinión más una razón con porque",
      ],
      [
        "draft a structured argument with claim, evidence, and transitions",
        "redactar un argumento estructurado con afirmación, evidencia y transiciones",
      ],
      [
        "compose a persuasive essay addressing a counterclaim",
        "redactar un ensayo persuasivo que responda a un contraargumento",
      ],
    ],
  },
};

function buildSkillGraph() {
  const nodes = [];
  for (const std of WIDA_STANDARDS) {
    for (const klu of KEY_LANGUAGE_USES) {
      for (const domain of DOMAINS) {
        for (let i = 0; i < PLD_TIERS.length; i++) {
          const tier = PLD_TIERS[i];
          const [verbEn, verbEs] = KLU_VERBS[klu.id][domain][i];
          const ctxPhrase = CONTEXT_PHRASES[std.id];
          const id = `${std.id}.${klu.id.slice(0, 3).toUpperCase()}.${domain.slice(0, 1)}.T${tier.tier}`;
          const prevId =
            i > 0
              ? `${std.id}.${klu.id.slice(0, 3).toUpperCase()}.${domain.slice(0, 1)}.T${tier.tier - 1}`
              : null;
          nodes.push({
            id,
            standard: std.id,
            klu: klu.id,
            domain,
            pldMin: tier.pldMin,
            pldMax: tier.pldMax,
            pldTier: tier.tier,
            gradeBand: tier.band,
            canDoEn: `I can ${verbEn} ${ctxPhrase.en}.`,
            canDoEs: `Yo puedo ${verbEs} ${ctxPhrase.es}.`,
            needs_review: true,
            prerequisites: prevId ? [prevId] : [],
          });
        }
      }
    }
  }
  return nodes;
}

export const SKILL_GRAPH = Object.freeze(buildSkillGraph());
export const SKILL_BY_ID = new Map(SKILL_GRAPH.map((n) => [n.id, n]));

export function querySkills({ standard, klu, domain, pld, gradeBand } = {}) {
  return SKILL_GRAPH.filter((n) => {
    if (standard && n.standard !== standard) return false;
    if (klu && n.klu !== klu) return false;
    if (domain && n.domain !== domain) return false;
    if (typeof pld === "number" && (pld < n.pldMin || pld > n.pldMax)) return false;
    if (gradeBand && n.gradeBand !== gradeBand) return false;
    return true;
  });
}

export function getSkill(id) {
  return SKILL_BY_ID.get(id) || null;
}
