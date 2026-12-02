// Copy for the Document Studio, pure data. Family-facing text exists in English and Spanish; every key used by a
// family section must exist in both (tools/access-predict-docs.test.mjs checks this). The level names and the
// family sentences repeat the Toolkit and Reports strings (view-toolkit.js LEVELS, view-reports.js FAMILY); those
// two files keep them private, so a later change should move them into one shared module.
// Spanish here is a draft and needs a bilingual teacher's review before family use.

export const LEVEL_TEXT = Object.freeze({
  1: {
    en: [
      "Entering",
      "Uses pictures, gestures and single words; understands with lots of visual support.",
    ],
    es: ["Entrada", "Usa imágenes, gestos y palabras sueltas; entiende con mucho apoyo visual."],
  },
  2: {
    en: ["Emerging", "Uses short phrases and simple sentences about familiar topics."],
    es: ["Emergente", "Usa frases cortas y oraciones simples sobre temas conocidos."],
  },
  3: {
    en: ["Developing", "Describes, sequences and gives reasons in connected sentences."],
    es: ["En desarrollo", "Describe, ordena y da razones con oraciones conectadas."],
  },
  4: {
    en: ["Expanding", "Explains and uses evidence with more detail and academic words."],
    es: ["En expansión", "Explica y usa evidencia con más detalle y palabras académicas."],
  },
  5: {
    en: ["Bridging", "Uses academic English close to grade-level peers in most tasks."],
    es: [
      "Puente",
      "Usa inglés académico cercano al de sus compañeros en la mayoría de las tareas.",
    ],
  },
  6: {
    en: ["Reaching", "Uses English across content areas like grade-level peers."],
    es: ["Alcance", "Usa el inglés en todas las materias como sus compañeros de grado."],
  },
});
export const levelText = (level, lang) =>
  level == null ? null : LEVEL_TEXT[Math.min(6, Math.max(1, Math.floor(level)))][lang];

export const DOMAIN_NAME = Object.freeze({
  en: { Listening: "listening", Speaking: "speaking", Reading: "reading", Writing: "writing" },
  es: { Listening: "escuchar", Speaking: "hablar", Reading: "leer", Writing: "escribir" },
});
export const domainLabel = (d, lang) =>
  lang === "es" ? DOMAIN_NAME.es[d][0].toUpperCase() + DOMAIN_NAME.es[d].slice(1) : d;

/** Strings that apply to every document (header, footer, banners). */
export const COMMON = Object.freeze({
  en: {
    planning: "Teacher-prepared planning document, not an official district form.",
    confStaff: "Confidential student information. Share only with people authorized to see it.",
    confFamily:
      "Confidential student information. Share only with the student's family and authorized school staff.",
    confAggregate:
      "Aggregate data only. No student names are shown, and groups under 10 students are suppressed.",
    process:
      "This document supports a meeting. It does not replace any process, form or decision your school, district or state requires.",
    demo: "SAMPLE CLASS: fictional students and results for practice.",
    prepared: "Prepared",
    student: "Student",
    group: "Group",
    page: "Page",
    of: "of",
    source: "Source",
    fieldHint: "Edit this text before you share it.",
  },
  es: {
    planning:
      "Documento preparado por el maestro o la maestra; no es un formulario oficial del distrito.",
    confStaff: "Información confidencial del estudiante. Compártala solo con personas autorizadas.",
    confFamily:
      "Información confidencial del estudiante. Compártanla solo con la familia del estudiante y el personal escolar autorizado.",
    confAggregate: "",
    process: "",
    demo: "CLASE DE EJEMPLO: estudiantes y resultados ficticios para practicar.",
    prepared: "Preparado el",
    student: "Estudiante",
    group: "Grupo",
    page: "Página",
    of: "de",
    source: "Fuente",
    fieldHint: "Edite este texto antes de compartirlo.",
  },
});

/** Family-facing sections. Both languages carry the same keys. */
export const FAMILY = Object.freeze({
  en: {
    aboutTitle: "About this assessment",
    intro:
      "This test looks at how your child uses English for listening, speaking, reading and writing. These results are one part of your child's learning story.",
    context:
      "The test measures English language development. It does not measure your child's intelligence, potential, or all academic learning. Your home language is a strength. Keep talking, reading and telling stories in the language your family knows best.",
    note: "Scores are one piece of information. Teachers also look at your child's work in class.",
    levelsTitle: "Where your child is right now",
    levelsCaption: "Language levels by skill",
    colSkill: "Skill",
    colLevel: "Level",
    colMeaning: "What this can look like",
    colTerm: "Word",
    colDefinition: "What it means",
    strengthField: "Add a strength you have seen in class (optional)",
    nextField: "Add a next step (optional)",
    level: "Level",
    levelsNone: "No verified results are on file yet, so no levels are shown.",
    strengthsTitle: "Strengths",
    strong: (d) => `A strength right now: ${d}.`,
    strongFallback: "Your child's strengths will be added after we look at classwork together.",
    nextTitle: "What we are working on next",
    next: (d) => `What we are working on next: ${d}.`,
    nextFallback: "We will choose a next step together after looking at classwork.",
    goal: "Our goal",
    homeTitle: "Ideas for home (optional)",
    ideas: [
      "Talk together every day in the language you know best. Strong talk at home helps English grow.",
      "Ask your child to explain how to do something, step by step.",
      "Read together, or retell a story or a video in your own words.",
    ],
    moreIdeas: [
      "Cook, shop or play a game together and talk about what you are doing, in any language.",
      "Ask your child to teach you a word or a song from school.",
      "Write a short note, list or message together.",
      "Listen to a story, song or podcast in any language and talk about it.",
    ],
    domainIdea: {
      Listening:
        "Follow a simple recipe or play a listening game together, then ask what each step was.",
      Speaking:
        "Ask for a two-minute explanation of something your child knows well. Listen and ask one question.",
      Reading: 'Read a short text, sign or label together and ask, "What was it about?"',
      Writing: "Write a shopping list, a postcard or a short message together.",
    },
    practiceTitle: "Practice together on The Language Page (free, no account)",
    practiceLine: (d) => `Practice ${d} on The Language Page`,
    practiceWords: "words",
    practiceVocab: "Practice words on The Language Page",
    messageLabel: "A message for the family (optional)",
    messageText: "",
    glossaryTitle: "Words to know",
    glossary: [
      ["Skill", "One of the four ways we use language: listening, speaking, reading and writing."],
      [
        "Level",
        "A number from 1.0 to 6.0 that shows where English is right now. It grows over time.",
      ],
      [
        "Overall",
        "One number that summarizes all four skills. We read it together with each skill.",
      ],
    ],
    confTitle: "Conference summary",
    confFields: [
      ["What we talked about", ""],
      ["Next steps at school", ""],
      ["Ideas we agreed on for home", ""],
      ["Questions from the family", ""],
    ],
    followUp: "We will talk again on",
    optionalPracticeIntro:
      "These activities are optional. A few minutes a few times a week is enough. Any language is welcome for talking about what you read or hear.",
  },
  es: {
    aboutTitle: "Sobre esta evaluación",
    intro:
      "Esta prueba observa cómo su hijo o hija usa el inglés para escuchar, hablar, leer y escribir. Estos resultados son una parte de su aprendizaje.",
    context:
      "La prueba mide el desarrollo del inglés. No mide la inteligencia, el potencial ni todo el aprendizaje académico de su hijo o hija. La lengua de su hogar es una fortaleza. Sigan conversando, leyendo y contando historias en la lengua que mejor conoce su familia.",
    note: "Los puntajes son solo una parte de la información. Los maestros también miran el trabajo de su hijo o hija en clase.",
    levelsTitle: "Dónde está su hijo o hija ahora",
    levelsCaption: "Niveles de lenguaje por destreza",
    colSkill: "Destreza",
    colLevel: "Nivel",
    colMeaning: "Cómo puede verse",
    colTerm: "Palabra",
    colDefinition: "Qué significa",
    strengthField: "Agregue una fortaleza que haya visto en clase (opcional)",
    nextField: "Agregue un próximo paso (opcional)",
    level: "Nivel",
    levelsNone: "Todavía no hay resultados verificados, por eso no se muestran niveles.",
    strengthsTitle: "Fortalezas",
    strong: (d) => `Una fortaleza ahora: ${d}.`,
    strongFallback:
      "Agregaremos las fortalezas de su hijo o hija después de revisar juntos su trabajo en clase.",
    nextTitle: "Lo que vamos a trabajar ahora",
    next: (d) => `Lo que vamos a trabajar ahora: ${d}.`,
    nextFallback: "Elegiremos juntos un próximo paso después de revisar el trabajo en clase.",
    goal: "Nuestra meta",
    homeTitle: "Ideas para la casa (opcional)",
    ideas: [
      "Conversen todos los días en el idioma que mejor conocen. Hablar mucho en casa ayuda a crecer en inglés.",
      "Pídanle a su hijo o hija que explique cómo hacer algo, paso a paso.",
      "Lean juntos, o vuelvan a contar un cuento o un video con sus propias palabras.",
    ],
    moreIdeas: [
      "Cocinen, hagan compras o jueguen juntos y conversen sobre lo que están haciendo, en el idioma que prefieran.",
      "Pídanle a su hijo o hija que les enseñe una palabra o una canción de la escuela.",
      "Escriban juntos una nota corta, una lista o un mensaje.",
      "Escuchen un cuento, una canción o un pódcast en cualquier idioma y conversen sobre lo que oyeron.",
    ],
    domainIdea: {
      Listening:
        "Sigan juntos una receta sencilla o jueguen a escuchar, y luego pregunten cuál fue cada paso.",
      Speaking:
        "Pídanle una explicación de dos minutos sobre algo que conoce bien. Escuchen y háganle una pregunta.",
      Reading:
        "Lean juntos un texto corto, un letrero o una etiqueta y pregunten: «¿De qué se trataba?»",
      Writing: "Escriban juntos una lista de compras, una postal o un mensaje corto.",
    },
    practiceTitle: "Practiquen juntos en The Language Page (gratis, sin cuenta)",
    practiceLine: (d) => `Practicar ${d} en The Language Page`,
    practiceWords: "palabras",
    practiceVocab: "Practicar palabras en The Language Page",
    messageLabel: "Un mensaje para la familia (opcional)",
    messageText: "",
    glossaryTitle: "Palabras que conviene conocer",
    glossary: [
      [
        "Destreza",
        "Una de las cuatro formas en que usamos el idioma: escuchar, hablar, leer y escribir.",
      ],
      [
        "Nivel",
        "Un número de 1.0 a 6.0 que muestra dónde está el inglés ahora. Crece con el tiempo.",
      ],
      ["General", "Un número que resume las cuatro destrezas. Lo leemos junto con cada destreza."],
    ],
    confTitle: "Resumen de la reunión",
    confFields: [
      ["De qué conversamos", ""],
      ["Próximos pasos en la escuela", ""],
      ["Ideas acordadas para la casa", ""],
      ["Preguntas de la familia", ""],
    ],
    followUp: "Volveremos a conversar el",
    optionalPracticeIntro:
      "Estas actividades son opcionales. Unos minutos varias veces por semana es suficiente. Pueden conversar en cualquier idioma sobre lo que lean o escuchen.",
  },
});

export const TERMS = Object.freeze({
  Overall: { en: "Overall", es: "General" },
});
