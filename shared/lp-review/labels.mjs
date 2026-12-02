// Label text only (no validation, no imports): what a review mark says. Split from status.mjs so the lab's first paint,
// which shows the footer line, does not pull in the role list and the claim rules. status.mjs re-exports everything here.

export const TARGET_LABEL = Object.freeze({
  translation: { en: "Spanish", es: "Español" },
  language_qa: { en: "Language check", es: "Revisión de lenguaje" },
  pedagogy: { en: "Content and teaching", es: "Contenido y enseñanza" },
  math_science_accuracy: { en: "Content accuracy", es: "Exactitud del contenido" },
});
export const ROLE_LABEL = Object.freeze({
  language: { en: "language reviewer", es: "revisor de lenguaje" },
  pedagogy: { en: "pedagogy reviewer", es: "revisor de pedagogía" },
  accessibility: { en: "accessibility reviewer", es: "revisor de accesibilidad" },
  author: { en: "author", es: "autor" },
  admin: { en: "site administrator", es: "administrador del sitio" },
});

const PENDING = {
  en: (l) => `${l}: pending review`,
  es: (l) => `${l}: revisión pendiente`,
};
const STALE = {
  en: (l) => `${l}: pending review (the text changed after it was reviewed)`,
  es: (l) => `${l}: revisión pendiente (el texto cambió después de revisarse)`,
};
const REVIEWED = {
  en: (l, r, d) => `${l}: reviewed by ${r}, ${d}`,
  es: (l, r, d) => `${l}: revisado por ${r}, ${d}`,
};

/** The label as language-tagged parts: [{ lang, text }]. Mode is "en", "es" or "bi" (both, English first). */
export function markParts(dimension, claim, mode = "en") {
  const label = TARGET_LABEL[dimension] || TARGET_LABEL.translation;
  const part = (lang) => ({
    lang,
    text: claim.reviewed
      ? REVIEWED[lang](label[lang], ROLE_LABEL[claim.role][lang], claim.date)
      : (claim.stale ? STALE : PENDING)[lang](label[lang]),
  });
  return mode === "es" ? [part("es")] : mode === "bi" ? [part("en"), part("es")] : [part("en")];
}

/** The same label as one string. */
export const markText = (dimension, claim, mode = "en") =>
  markParts(dimension, claim, mode)
    .map((p) => p.text)
    .join(" · ");

/** The footer line for the whole lab, as language-tagged parts. */
export function footerParts({ total, reviewed }, mode = "en") {
  const en =
    reviewed === 0
      ? "Spanish in this lab: pending review. It is machine-drafted until a person marks a set as reviewed."
      : `Spanish in this lab: ${reviewed} of ${total} sets reviewed by a person; the rest are pending review.`;
  const es =
    reviewed === 0
      ? "Español en este laboratorio: revisión pendiente. Es un borrador automático hasta que una persona marque un conjunto como revisado."
      : `Español en este laboratorio: ${reviewed} de ${total} conjuntos revisados por una persona; el resto está pendiente de revisión.`;
  const parts = { en: { lang: "en", text: en }, es: { lang: "es", text: es } };
  return mode === "es" ? [parts.es] : mode === "bi" ? [parts.en, parts.es] : [parts.en];
}
