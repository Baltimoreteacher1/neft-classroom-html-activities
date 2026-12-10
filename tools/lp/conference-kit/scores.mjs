// "Scores and grades" for the Family–Teacher Conference Kit: i-Ready Diagnostic placements, what they mean,
// simple questions to ask, and the child's current grade in class. One source for the web page
// (tools/lp/site/conference-page.mjs), the blank PDF (pdf.mjs) and the blank Word file (docx.mjs).
// The placement names and colours follow the family reports i-Ready sends home.

export const SCORE_SUBJECTS = [
  { id: "Reading", en: "i-Ready Reading", es: "i-Ready Lectura" },
  { id: "Math", en: "i-Ready Math", es: "i-Ready Matemáticas" },
];

// Tone: green = at or above grade level, amber = one level below, coral = two or more below.
export const PLACEMENTS = [
  {
    id: "mid",
    tone: "green",
    en: "Mid or Above Grade Level",
    es: "A mitad del grado o más arriba",
    mean: { en: "On track. Keep it up.", es: "Va bien. Sigan así." },
  },
  {
    id: "early",
    tone: "green",
    en: "Early On Grade Level",
    es: "Al inicio del grado",
    mean: {
      en: "On grade level, still learning this year's skills.",
      es: "En su grado; todavía aprende lo de este año.",
    },
  },
  {
    id: "below1",
    tone: "amber",
    en: "1 Grade Level Below",
    es: "1 grado por debajo",
    mean: {
      en: "Working on last year's skills. Extra practice helps.",
      es: "Trabaja en lo del año pasado. Practicar más ayuda.",
    },
  },
  {
    id: "below2",
    tone: "coral",
    en: "2 Grade Levels Below",
    es: "2 grados por debajo",
    mean: {
      en: "Needs extra support. Ask what the school is doing.",
      es: "Necesita más apoyo. Pregunte qué hace la escuela.",
    },
  },
  {
    id: "below3",
    tone: "coral",
    en: "3 or More Grade Levels Below",
    es: "3 o más grados por debajo",
    mean: {
      en: "Needs strong extra support. Ask for a plan.",
      es: "Necesita mucho apoyo. Pida un plan.",
    },
  },
];

export const NOT_SURE = { en: "Not sure yet", es: "Todavía no sé" };

export const SCORE_COPY = {
  title: { en: "Scores and grades", es: "Puntajes y calificaciones" },
  hint: {
    en: "Look in the school app or report card, or ask the teacher. Leave blank what you do not know.",
    es: "Búsquelos en la app de la escuela o la libreta de calificaciones, o pregunte al maestro. Deje en blanco lo que no sepa.",
  },
  placement: { en: "Placement", es: "Nivel" },
  score: { en: "Score (optional)", es: "Puntaje (opcional)" },
  classGrade: { en: "Current grade in class", es: "Calificación actual en la clase" },
  classGradeHint: {
    en: "For example: Math B, Reading 85%",
    es: "Por ejemplo: Matemáticas B, Lectura 85%",
  },
  meaningTitle: { en: "What i-Ready scores mean", es: "Qué significan los puntajes de i-Ready" },
  facts: [
    {
      en: "i-Ready is a short computer test in reading and math. Most schools give it 3 times a year: fall, winter and spring.",
      es: "i-Ready es una prueba corta en la computadora de lectura y matemáticas. La mayoría de las escuelas la dan 3 veces al año: otoño, invierno y primavera.",
    },
    {
      en: "The placement shows where your child is working now compared with their grade.",
      es: "El nivel muestra dónde trabaja su hijo(a) ahora comparado con su grado.",
    },
    {
      en: "Growth matters most. i-Ready sets a growth goal for the year (“Typical Growth”). Ask if your child is on the way.",
      es: "Lo más importante es crecer. i-Ready pone una meta de crecimiento para el año (“Typical Growth”). Pregunte si su hijo(a) va bien.",
    },
    {
      en: "It is one test on one day. Classwork and the class grade show more.",
      es: "Es una prueba de un día. El trabajo en clase y la calificación muestran más.",
    },
  ],
  // Short colour key for the printed page (the web page lists every placement with its meaning).
  legend: [
    { tone: "green", en: "On grade level", es: "En su grado" },
    {
      tone: "amber",
      en: "1 grade level below: extra practice helps",
      es: "1 grado por debajo: practicar más ayuda",
    },
    {
      tone: "coral",
      en: "2 or more below: ask about extra support",
      es: "2 o más por debajo: pregunte por más apoyo",
    },
  ],
  questionsTitle: {
    en: "Questions about scores and grades",
    es: "Preguntas sobre puntajes y calificaciones",
  },
  questions: [
    {
      id: "sq-strong",
      en: "What do the i-Ready scores show my child does well?",
      es: "¿Qué muestran los puntajes de i-Ready que mi hijo(a) hace bien?",
    },
    {
      id: "sq-growth",
      en: "Is my child growing toward their i-Ready goal this year?",
      es: "¿Mi hijo(a) está creciendo hacia su meta de i-Ready este año?",
    },
    {
      id: "sq-skill",
      en: "Which skill should we practice at home, and how?",
      es: "¿Qué destreza debemos practicar en casa y cómo?",
    },
    {
      id: "sq-match",
      en: "Does the class grade match the i-Ready score? If not, why?",
      es: "¿La calificación de la clase va con el puntaje de i-Ready? Si no, ¿por qué?",
    },
    {
      id: "sq-raise",
      en: "What counts in the class grade, and how can my child raise it?",
      es: "¿Qué cuenta en la calificación y cómo puede mi hijo(a) subirla?",
    },
  ],
  teacherSaid: {
    en: "What the teacher said about scores and grades",
    es: "Lo que dijo el maestro sobre puntajes y calificaciones",
  },
};

/** The draft field keys the page saves (and the summary reads), one place so they never drift. */
export const SCORE_FIELDS = {
  placement: (s) => `iready${s.id}Placement`,
  score: (s) => `iready${s.id}Score`,
  classGrade: "classGrade",
  teacherSaid: "scoreNotes",
};
