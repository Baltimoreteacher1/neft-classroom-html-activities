// Builds the family kits (blocks) from tools/lp/data/family-resources.json and family-toolkits.json.
// Each kit becomes <id>.pdf and <id>.docx in lp/assets/downloads/.
const pair = (o) => ({ en: o.en, es: o.es });

const DOMAINS = [
  {
    title: { en: "Listening", es: "Escuchar" },
    en: "Understanding spoken English in school: teacher directions, class talk, and stories.",
    es: "Entender el inglés hablado en la escuela: instrucciones, conversaciones de clase y cuentos.",
  },
  {
    title: { en: "Speaking", es: "Hablar" },
    en: "Sharing ideas out loud in English: answering, explaining, and talking with classmates.",
    es: "Compartir ideas en voz alta en inglés: responder, explicar y conversar con compañeros.",
  },
  {
    title: { en: "Reading", es: "Leer" },
    en: "Understanding school texts: stories, articles, directions, and word problems.",
    es: "Entender textos escolares: cuentos, artículos, instrucciones y problemas verbales.",
  },
  {
    title: { en: "Writing", es: "Escribir" },
    en: "Putting ideas on paper or screen: words, sentences, paragraphs, and essays.",
    es: "Poner ideas en papel o en pantalla: palabras, oraciones, párrafos y ensayos.",
  },
];

export function buildKits(fr, tk) {
  const kits = [];

  kits.push({
    id: "score-decoder",
    title: "WIDA ACCESS Score Decoder",
    description:
      "A plain-language, bilingual guide to the six proficiency levels and the questions to ask about a score report.",
    blocks: [
      {
        t: "masthead",
        kicker: "The Language Page · Family Resources",
        title: "WIDA ACCESS Score Decoder",
        titleEs: "Decodificador de puntajes WIDA ACCESS",
        sub: "What each level looks like, what to try at home, and what to ask. Keep this next to your child's score report.",
      },
      {
        t: "callout",
        tone: "amber",
        title: "Read this first · Lea esto primero",
        en: "The ACCESS score shows English growth for school. It is not a report-card grade and does not decide if your child passes. These level descriptions are original summaries written for families, not WIDA's official wording.",
        es: "El puntaje ACCESS muestra el crecimiento en inglés escolar. No es una calificación de boleta ni decide si su hijo o hija pasa de grado. Estas descripciones son resúmenes originales para familias, no el texto oficial de WIDA.",
      },
      { t: "h", en: "The four skills", es: "Las cuatro destrezas" },
      { t: "cards", items: DOMAINS.map((d) => ({ title: d.title, en: d.en, es: d.es })) },
      {
        t: "callout",
        tone: "teal",
        title: "Combined scores · Puntajes combinados",
        en: "Oral language = Listening + Speaking. Literacy = Reading + Writing. Overall counts all four, with Reading and Writing counting the most. Look first at the lowest skill: that is usually the best place to focus.",
        es: "Lenguaje oral = Escuchar + Hablar. Lectoescritura = Leer + Escribir. El general cuenta las cuatro, con más peso en Leer y Escribir. Mire primero la destreza más baja: suele ser el mejor lugar para enfocarse.",
      },
      { t: "h", en: "What each level looks like", es: "Cómo se ve cada nivel" },
      {
        t: "cards",
        cols: 1,
        items: tk.widaDecoder.map((l) => ({
          title: l.name,
          en: l.looksLike.en,
          es: l.looksLike.es,
          bullets: l.homeTips.map((x) => ({
            en: `Try at home: ${x.en}`,
            es: `Pruebe en casa: ${x.es}`,
          })),
        })),
      },
      {
        t: "h",
        en: "Questions to ask about the score report",
        es: "Preguntas sobre el reporte de puntajes",
      },
      {
        t: "checks",
        items: [
          {
            en: "Which skill is highest and which is lowest right now?",
            es: "¿Qué destreza está más alta y cuál más baja ahora?",
          },
          {
            en: "How much has my child grown since last year?",
            es: "¿Cuánto ha crecido mi hijo o hija desde el año pasado?",
          },
          {
            en: "What supports does my child use in class today?",
            es: "¿Qué apoyos usa mi hijo o hija hoy en clase?",
          },
          {
            en: "How close is my child to the exit criteria (Overall 4.5 in Maryland), and what is the timeline?",
            es: "¿Qué tan cerca está de los criterios de salida (4.5 general en Maryland) y cuál es el calendario?",
          },
          {
            en: "What is one thing we can practice at home for 10 minutes a day?",
            es: "¿Qué podemos practicar en casa 10 minutos al día?",
          },
        ],
      },
      { t: "lines", en: "Our notes", es: "Nuestras notas", n: 4 },
    ],
  });

  kits.push({
    id: "teacher-letters",
    title: "Letters & Messages to Your Child's School",
    description:
      "Seven ready-to-send bilingual letters: interpreter, conference, extra support, evaluation, homework, well-being, absence and thank-you.",
    blocks: [
      {
        t: "masthead",
        kicker: "The Language Page · Family Resources",
        title: "Letters & Messages to Your School",
        titleEs: "Cartas y mensajes para la escuela",
        sub: "Fill in the [brackets], then send by app, text, or email. Each letter is in English and Spanish.",
      },
      {
        t: "callout",
        tone: "teal",
        title: "Tips · Consejos",
        en: "Short and kind works best. Keep a copy. For formal requests (evaluation, interpreter), send in writing and ask for the answer in writing.",
        es: "Lo breve y amable funciona mejor. Guarde una copia. Para solicitudes formales (evaluación, intérprete), envíelas por escrito y pida la respuesta por escrito.",
      },
      ...tk.letters.map((l) => ({ t: "letter", tag: l.tag, title: l.title, en: l.en, es: l.es })),
    ],
  });

  kits.push({
    id: "school-terms-rights",
    title: "School Terms & Family Rights",
    description: "Plain-language glossary of school terms and the rights of multilingual families.",
    blocks: [
      {
        t: "masthead",
        kicker: "The Language Page · Family Resources",
        title: "School Terms & Family Rights",
        titleEs: "Términos escolares y derechos de la familia",
        sub: "No one should have to guess what a school abbreviation means.",
      },
      { t: "h", en: "Your rights", es: "Sus derechos" },
      {
        t: "cards",
        cols: 1,
        items: fr.familyRights.map((r) => ({ title: r.title, en: r.en, es: r.es })),
      },
      { t: "h", en: "Terms in plain language", es: "Términos en palabras sencillas" },
      {
        t: "cards",
        items: [...fr.schoolTerms, ...tk.extraTerms].map((x) => ({
          title: { en: x.term, es: x.term },
          en: x.en,
          es: x.es,
        })),
      },
      {
        t: "lines",
        en: "Words I want explained",
        es: "Palabras que quiero que me expliquen",
        n: 3,
      },
    ],
  });

  for (const g of fr.grades) {
    const ref = tk.gradeReferences[g.id];

    kits.push({
      id: `home-routine-${g.id}`,
      title: `Calm Home Routine Kit (${g.short})`,
      description: `Tonight's routine, a weekly plan, dinner-table questions and homework helpers for ${g.label.en}.`,
      blocks: [
        {
          t: "masthead",
          kicker: "The Language Page · Family Resources",
          title: "Calm Home Routine Kit",
          titleEs: "Kit de rutinas tranquilas en casa",
          sub: `${g.label.en} · ${g.label.es}. Short, steady habits. No timers, no pressure, and every language counts.`,
          badge: g.short,
        },
        { t: "h", en: g.homeRoutine.title.en, es: g.homeRoutine.title.es },
        {
          t: "checks",
          items: g.homeRoutine.steps.map((s) => ({ lead: s.minutes, en: s.en, es: s.es })),
        },
        { t: "h", en: "Reading together in any language", es: "Leer juntos en cualquier idioma" },
        {
          t: "bullets",
          items: g.readingPrompts.map((r) => ({ lead: r.phase.en, en: r.en, es: r.es })),
        },
        { t: "h", en: "A calm week at a glance", es: "Una semana tranquila de un vistazo" },
        {
          t: "cards",
          items: tk.weeklyPlan.map((d) => ({ tag: d.day.en, title: d.theme, en: d.en, es: d.es })),
        },
        { t: "pagebreak" },
        { t: "h", en: "Dinner-table questions", es: "Preguntas para la mesa" },
        {
          t: "bullets",
          items: tk.dinnerPrompts.map((d) => ({
            en: `${d.en}  (${d.why.en})`,
            es: `${d.es}  (${d.why.es})`,
          })),
        },
        { t: "h", en: "Mornings and evenings", es: "Mañanas y noches" },
        {
          t: "cards",
          items: [
            {
              title: { en: "Morning", es: "Mañana" },
              en: "Calm starts help the whole day.",
              es: "Empezar con calma ayuda todo el día.",
              bullets: tk.dailyRoutines.morning.map(pair),
            },
            {
              title: { en: "Evening", es: "Noche" },
              en: "Small steps, steady sleep.",
              es: "Pasos pequeños y sueño constante.",
              bullets: tk.dailyRoutines.evening.map(pair),
            },
          ],
        },
        { t: "h", en: "Homework helper questions", es: "Preguntas para ayudar con la tarea" },
        {
          t: "cards",
          items: fr.homeworkCoaching.map((h) => ({
            title: pair(h.question),
            en: h.why.en,
            es: h.why.es,
          })),
        },
        { t: "lines", en: "Our family's favorite routine", es: "Nuestra rutina favorita", n: 3 },
      ],
    });

    kits.push({
      id: `grade-guide-${g.id}`,
      title: `Grade Guide for Families (${g.short})`,
      description: `What ${g.label.en} learns, how to help at home, cognates and sentence starters.`,
      blocks: [
        {
          t: "masthead",
          kicker: "The Language Page · Family Resources",
          title: "Grade Guide for Families",
          titleEs: "Guía del grado para familias",
          sub: `${g.label.en} · ${g.label.es}. ${g.summary.en}`,
          badge: g.short,
        },
        { t: "h", en: "Subjects at a glance", es: "Las materias de un vistazo" },
        {
          t: "cards",
          items: g.subjects.map((s) => ({
            title: s.name,
            en: `In class: ${s.focus.en}  At home: ${s.atHome.en}`,
            es: `En clase: ${s.focus.es}  En casa: ${s.atHome.es}`,
          })),
        },
        { t: "h", en: "Math moves you may see", es: "Estrategias de matemáticas que verá" },
        { t: "cards", items: ref.mathTips.map((m) => ({ title: m.title, en: m.en, es: m.es })) },
        {
          t: "h",
          en: "Words that match in both languages (cognates)",
          es: "Palabras que se parecen en ambos idiomas (cognados)",
        },
        {
          t: "bullets",
          items: ref.cognates.map((c) => ({
            lead: `${c.en} = ${c.es}`,
            en: c.tip,
            es: "Dígala en ambos idiomas y úsela en una oración.",
          })),
        },
        {
          t: "h",
          en: "Sentence starters your child can use",
          es: "Inicios de oración que su hijo o hija puede usar",
        },
        { t: "bullets", items: ref.starters.map(pair) },
        {
          t: "lines",
          en: "Words we practiced this week",
          es: "Palabras que practicamos esta semana",
          n: 3,
        },
      ],
    });
  }

  return kits;
}
