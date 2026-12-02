// Copy for the Reports family of the Document Studio (doc-sections-report.js). Family-facing text exists in English
// and Spanish with the same keys (tools/access-predict-reports.test.mjs checks this). Spanish is written for adults in
// the plural "ustedes" register of docs/family-homework-v3/es-style-guide.md. It is a draft: no native speaker has
// reviewed it, so every document that carries it is tagged ES_REVIEW (meta.esReview) and the Document Studio tells
// the teacher to have a bilingual colleague read it before it goes home.

export const ES_REVIEW = "needs_review";
export const ES_REVIEW_NOTE =
  "Spanish text is a draft. It has not been reviewed by a native speaker. Ask a bilingual colleague to read it before it goes home.";

/** Family-facing wording for the annual assessment a result came from. */
export const FAMILY_TEST_NAME = Object.freeze({
  en: { ACCESS: "WIDA ACCESS", KINDERGARTEN_ACCESS: "WIDA ACCESS for Kindergarten" },
  es: { ACCESS: "ACCESS de WIDA", KINDERGARTEN_ACCESS: "ACCESS para Kínder de WIDA" },
});

export const REPORT_FAMILY = Object.freeze({
  en: {
    sourceTitle: "Where these numbers come from",
    sourceIntro:
      "These numbers come from the score report the school received. Your child's teacher entered them. If something looks wrong, tell us and we will check it against the report.",
    sourceLine: (test, year, date) => `Test: ${test}, school year ${year}. Date: ${date}.`,
    dateNone: "date not recorded",
    sourceNone: "No results are on file yet, so there are no numbers to show.",
    growthTitle: "How your child has grown",
    growthNone:
      "To show growth we need two results from the same test at the same grade. When we have them, this page will show the change.",
    growthIntro: (from, to) => `We compared two results from the same test: ${from} and ${to}.`,
    growthNotComparable: (from, to) =>
      `The test changed between ${from} and ${to} (a new test version or a different grade), so the two sets of numbers cannot be compared directly. That is normal when a test changes.`,
    growthCaption: "Language levels, before and now",
    colBefore: "Before",
    colNow: "Now",
    colChange: "Change",
    growthCaution:
      "A test is not exact. A small change can be just chance, so we read it together with your child's classwork.",
    growthBeyond: "This change is bigger than the usual ups and downs of the test.",
    growthWithin: "This change is small enough that it could be chance.",
  },
  es: {
    sourceTitle: "De dónde vienen estos números",
    sourceIntro:
      "Estos números vienen del informe de resultados que recibió la escuela. El maestro o la maestra los anotó. Si algo les parece incorrecto, avísennos y lo revisaremos con el informe.",
    sourceLine: (test, year, date) => `Prueba: ${test}, año escolar ${year}. Fecha: ${date}.`,
    dateNone: "fecha sin registrar",
    sourceNone: "Todavía no hay resultados registrados, por eso no hay números que mostrar.",
    growthTitle: "Cómo ha avanzado su hijo o hija",
    growthNone:
      "Para mostrar el avance necesitamos dos resultados de la misma prueba y del mismo grado. Cuando los tengamos, esta página mostrará el cambio.",
    growthIntro: (from, to) => `Comparamos dos resultados de la misma prueba: ${from} y ${to}.`,
    growthNotComparable: (from, to) =>
      `La prueba cambió entre ${from} y ${to} (otra versión de la prueba u otro grado), así que los dos grupos de números no se pueden comparar directamente. Esto es normal cuando una prueba cambia.`,
    growthCaption: "Niveles de lenguaje, antes y ahora",
    colBefore: "Antes",
    colNow: "Ahora",
    colChange: "Cambio",
    growthCaution:
      "Una prueba no es exacta. Un cambio pequeño puede ser casualidad, por eso lo leemos junto con el trabajo de su hijo o hija en clase.",
    growthBeyond: "Este cambio es mayor que las variaciones normales de la prueba.",
    growthWithin: "Este cambio es tan pequeño que podría ser casualidad.",
  },
});
